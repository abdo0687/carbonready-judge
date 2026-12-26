import { describe, it, expect } from 'vitest'
import { compute, fuelEmissions } from './compute'
import { defaultFor, baseDefault, searchGoods } from './defaults'
import { emptyProject, type Project } from './model'

const base = (): Project => ({
  ...emptyProject(),
  products: [{ id: 'p1', cn: '7318 15', label: 'M8 bolts', outputT: 1000 }],
  precursors: [{ id: 'r1', productId: 'p1', cn: '7213', label: 'Wire rod', origin: 'TR', consumedT: 1060, verified: false }],
  fuels: [{ id: 'f1', fuelId: 'natural_gas', quantity: 100000, unit: 'Sm3' }],
})

describe('default values', () => {
  it('reads the official Türkiye base values', () => {
    expect(baseDefault('TR', '7601')).toBe(1.7)
    expect(baseDefault('TR', '7604 10 90')).toBe(3.741)
    expect(baseDefault('TR', '7213')).toBe(2.31)
  })
  it('applies the 10/20/30% mark-up, matching the regulation table', () => {
    // Regulation 2025/2621 Annex I, Türkiye 7601: 1,870 / 2,040 / 2,210
    expect(defaultFor('TR', '7601', 2026)).toBe(1.87)
    expect(defaultFor('TR', '7601', 2027)).toBe(2.04)
    expect(defaultFor('TR', '7601', 2028)).toBe(2.21)
    // Türkiye 7606: 2,985 / 3,257 / 3,528
    expect(defaultFor('TR', '7606', 2026)).toBeCloseTo(2.985, 3)
    expect(defaultFor('TR', '7606', 2027)).toBeCloseTo(3.257, 3)
    expect(defaultFor('TR', '7606', 2028)).toBeCloseTo(3.528, 3)
  })
  it('treats EU-made precursors as zero', () => {
    expect(defaultFor('EU', '7213', 2026)).toBe(0)
  })
})

describe('fuel combustion', () => {
  it('natural gas in Sm3: 100,000 Sm3 × 0.717 kg/Sm3 × 48.0 GJ/t × 56.1 t/TJ', () => {
    const r = fuelEmissions({ id: 'f', fuelId: 'natural_gas', quantity: 100000, unit: 'Sm3' })
    expect(r.massT).toBeCloseTo(71.7, 6)
    expect(r.energyTJ).toBeCloseTo(3.4416, 6)
    expect(r.tCO2).toBeCloseTo(193.07376, 4)
  })
  it('diesel in litres', () => {
    const r = fuelEmissions({ id: 'f', fuelId: 'diesel', quantity: 10000, unit: 'L' })
    // 8.4 t × 43.0 GJ/t = 0.3612 TJ × 74.1 = 26.76492
    expect(r.tCO2).toBeCloseTo(26.76492, 4)
  })
  it('uses overrides and oxidation factor', () => {
    const r = fuelEmissions({ id: 'f', fuelId: 'coal', quantity: 10, unit: 't', ncvOverride: 25, efOverride: 95, oxidation: 0.99 })
    expect(r.tCO2).toBeCloseTo(10 * 0.025 * 95 * 0.99, 6)
  })
  it('rejects negative quantities', () => {
    expect(fuelEmissions({ id: 'f', fuelId: 'coal', quantity: -1, unit: 't' }).error).toBeTruthy()
  })
})

describe('specific embedded emissions (Guidance No. 3, eq. 62)', () => {
  it('worked example: bolts from Turkish wire rod, 2026', () => {
    const r = compute(base(), 2026)
    const p = r.products[0]
    expect(p.ownSEE).toBeCloseTo(0.19307376, 6)
    expect(p.precursors[0].seeUsed).toBeCloseTo(2.541, 6)
    expect(p.precursorSEE).toBeCloseTo(1.06 * 2.541, 6)
    expect(p.totalSEE).toBeCloseTo(0.19307376 + 2.69346, 5)
    expect(p.defaultForYear).toBeCloseTo(5.973, 3)
    expect(p.gapPerT).toBeCloseTo(5.973 - 2.88653376, 5)
    expect(p.gapT).toBeCloseTo((5.973 - 2.88653376) * 1000, 2)
  })
  it('uses a verified supplier figure', () => {
    const pr = base()
    pr.precursors[0] = { ...pr.precursors[0], supplierSEE: 1.2, verified: true }
    const p = compute(pr, 2026).products[0]
    expect(p.precursors[0].basis).toBe('verified')
    expect(p.precursorSEE).toBeCloseTo(1.272, 6)
  })
  it('falls back to the default when the supplier figure is not verified', () => {
    const pr = base()
    pr.precursors[0] = { ...pr.precursors[0], supplierSEE: 1.2, verified: false }
    const p = compute(pr, 2026).products[0]
    expect(p.precursors[0].basis).toBe('default')
    expect(p.precursors[0].unverifiedSupplierSEE).toBe(1.2)
  })
  it('mark-up on precursor defaults rises with the year', () => {
    const p28 = compute(base(), 2028).products[0]
    expect(p28.precursors[0].seeUsed).toBeCloseTo(3.003, 6)
  })
  it('splits fuel emissions by mass across products', () => {
    const pr = base()
    pr.products.push({ id: 'p2', cn: '7604 10 90', label: 'Profiles', outputT: 3000 })
    const r = compute(pr, 2026)
    expect(r.products[0].share).toBeCloseTo(0.25, 9)
    expect(r.products[1].attributedT).toBeCloseTo(193.07376 * 0.75, 4)
    expect(r.products[1].precursorSEE).toBe(0)
  })
  it('scales manual shares that do not add to 100', () => {
    const pr = base()
    pr.allocation = 'manual'
    pr.products[0].sharePct = 40
    pr.products.push({ id: 'p2', cn: '7604 10 90', label: 'Profiles', outputT: 3000, sharePct: 40 })
    const r = compute(pr, 2026)
    expect(r.products[0].share).toBeCloseTo(0.5, 9)
    expect(r.warnings.join(' ')).toMatch(/80%/)
  })
  it('flags a missing default for the origin', () => {
    const pr = base()
    pr.precursors[0] = { ...pr.precursors[0], origin: 'AE', cn: '7213' }
    const p = compute(pr, 2026).products[0]
    expect(p.precursors[0].basis).toBe('missing')
    expect(p.totalSEE).toBeNull()
  })
  it('returns no figure without output', () => {
    const pr = base()
    pr.products[0].outputT = 0
    expect(compute(pr, 2026).products[0].totalSEE).toBeNull()
  })
})

describe('searchGoods', () => {
  it('finds goods from a 12-digit GTİP code', () => {
    expect(searchGoods('TR', '7318.15.90.00.00')[0]?.cn.replace(/\s/g, '')).toMatch(/^731815/)
  })
  it('finds goods from Turkish words', () => {
    expect(searchGoods('TR', 'cıvata').some((g) => g.cn.startsWith('7318'))).toBe(true)
    expect(searchGoods('TR', 'profil').some((g) => g.cn.startsWith('7604'))).toBe(true)
  })
})

describe('submission hardening: incomplete inputs must not create a misleading estimate', () => {
  it('rejects negative density, nonfinite quantity and invalid oxidation', () => {
    expect(fuelEmissions({ id: 'f', fuelId: 'natural_gas', quantity: 1, unit: 'Sm3', kgPerUnit: -1 }).tCO2).toBeNull()
    expect(fuelEmissions({ id: 'f', fuelId: 'natural_gas', quantity: Infinity, unit: 'Sm3' }).tCO2).toBeNull()
    expect(fuelEmissions({ id: 'f', fuelId: 'natural_gas', quantity: 1, unit: 'Sm3', oxidation: 1.5 }).tCO2).toBeNull()
  })
  it('refuses to publish a total when a fuel line is invalid', () => {
    const pr = base(); pr.fuels.push({ id: 'f2', fuelId: 'natural_gas', quantity: 100, unit: 'Sm3', kgPerUnit: -1 })
    expect(compute(pr, 2026).products[0].totalSEE).toBeNull()
  })
  it('rejects a missing fuel quantity rather than silently treating it as zero', () => {
    const pr = base(); pr.fuels[0].quantity = 0
    expect(compute(pr, 2026).products[0].gapT).toBeNull()
  })
  it('rejects negative other process emissions', () => {
    const pr = base(); pr.process = [{ id:'p', label:'process', tCO2:-100 }]
    expect(compute(pr, 2026).products[0].totalSEE).toBeNull()
  })
  it('rejects zero manual allocation or allocation to a product with no output', () => {
    const pr = base(); pr.allocation = 'manual'
    expect(compute(pr, 2026).products[0].totalSEE).toBeNull()
    pr.products.push({ id:'p2', cn:'7601', label:'no output', outputT:0, sharePct:100 })
    expect(compute(pr, 2026).products[0].totalSEE).toBeNull()
  })
  it('withholds results for zero or negative precursor tonnes', () => {
    const pr = base()
    for (const consumedT of [0, -1]) {
      pr.precursors[0].consumedT = consumedT
      expect(compute(pr, 2026).products[0].totalSEE).toBeNull()
    }
  })
  it('never uses a negative verified supplier figure', () => {
    const pr = base(); Object.assign(pr.precursors[0], { verified:true, supplierSEE:-1 })
    expect(compute(pr, 2026).products[0].totalSEE).toBeNull()
  })
  it('EU-origin zero takes precedence over a supplied value', () => {
    const pr = base(); Object.assign(pr.precursors[0], { origin:'EU', verified:true, supplierSEE:1.2 })
    expect(compute(pr, 2026).products[0].precursors[0]).toMatchObject({basis:'eu-zero', seeUsed:0})
  })
})
