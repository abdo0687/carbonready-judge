import { fuelById, MARKUP, YEARS, type Year } from './factors'
import { baseDefault, defaultFor, round, EU_ORIGIN } from './defaults'
import type { FuelLine, Project, Precursor } from './model'

export interface FuelResult {
  id: string
  fuelId: string
  massT: number | null
  energyTJ: number | null
  tCO2: number | null
  error?: string
}

export interface PrecursorResult {
  id: string
  cn: string
  label: string
  origin: string
  consumedT: number
  perTonneProduct: number // m_i = M_i / AL
  seeUsed: number | null // t CO2e / t precursor used in the calculation
  basis: 'verified' | 'default' | 'eu-zero' | 'missing'
  unverifiedSupplierSEE?: number // a supplier figure that cannot count yet
  contribution: number | null // m_i × SEE_i, t CO2e / t product
}

export interface ProductResult {
  id: string
  cn: string
  label: string
  outputT: number
  share: number // 0..1 of installation direct emissions
  attributedT: number // t CO2 from fuels and process lines
  ownSEE: number // AttrEm / AL
  precursorSEE: number | null
  totalSEE: number | null
  totalEmbeddedT: number | null
  defaultBase: number | null
  defaultForYear: number | null
  gapPerT: number | null // default - estimate (positive = below default)
  gapT: number | null // gap × output
  precursors: PrecursorResult[]
  warnings: string[]
}

export interface Result {
  year: Year
  markup: number
  fuels: FuelResult[]
  directT: number
  processT: number
  installationT: number
  products: ProductResult[]
  warnings: string[]
}

// Regulation (EU) 2025/2547, Annex, equations 5 and 6:
// Em = AD × EF × OF, AD [TJ] = FQ [t] × NCV [TJ/t]. NCV in TJ/Gg equals GJ/t, so TJ/t = NCV / 1000.
const finiteNonnegative = (x: number) => Number.isFinite(x) && x >= 0
const positive = (x: number) => Number.isFinite(x) && x > 0
export function fuelEmissions(line: FuelLine): FuelResult {
  const invalid = (error: string): FuelResult => ({ id: line.id, fuelId: line.fuelId, massT: null, energyTJ: null, tCO2: null, error })
  const fuel = fuelById(line.fuelId)
  if (!fuel) return invalid('Unknown fuel')
  if (!finiteNonnegative(line.quantity)) return invalid('Quantity must be a finite number, zero or more')
  if (!fuel.units.includes(line.unit) && line.unit !== 'kg' && line.unit !== 't') return invalid('Invalid unit for this fuel')
  let massT: number
  switch (line.unit) {
    case 't':
      massT = line.quantity
      break
    case 'kg':
      massT = line.quantity / 1000
      break
    case 'Sm3':
    case 'L': {
      const dens = line.kgPerUnit ?? (fuel.density?.unit === line.unit ? fuel.density.kgPerUnit : undefined)
      if (dens === undefined || !positive(dens)) return invalid(`Enter a positive density for ${line.unit}`)
      massT = (line.quantity * dens) / 1000
      break
    }
  }
  const ncv = line.ncvOverride ?? fuel.ncv
  const ef = line.efOverride ?? fuel.ef
  const of = line.oxidation ?? 1
  if (!positive(ncv) || !finiteNonnegative(ef) || !finiteNonnegative(of) || of > 1) return invalid('Invalid emission factors')
  const energyTJ = (massT * ncv) / 1000
  const tCO2 = energyTJ * ef * of
  if (![massT, energyTJ, tCO2].every(finiteNonnegative)) return invalid('Fuel calculation exceeds numeric range')
  return { id: line.id, fuelId: line.fuelId, massT, energyTJ, tCO2 }
}

function resolvePrecursorSEE(p: Precursor, year: Year): Pick<PrecursorResult, 'seeUsed' | 'basis' | 'unverifiedSupplierSEE'> {
  if (p.origin === EU_ORIGIN) return { seeUsed: 0, basis: 'eu-zero' }
  if (p.verified && (p.supplierSEE == null || !finiteNonnegative(p.supplierSEE))) return { seeUsed: null, basis: 'missing' }
  if (p.supplierSEE != null && p.verified) return { seeUsed: p.supplierSEE, basis: 'verified' }
  const extra = p.supplierSEE != null && finiteNonnegative(p.supplierSEE) ? { unverifiedSupplierSEE: p.supplierSEE } : {}
  const d = defaultFor(p.origin, p.cn, year)
  if (d === null) return { seeUsed: null, basis: 'missing', ...extra }
  return { seeUsed: d, basis: 'default', ...extra }
}

export function compute(project: Project, year: Year): Result {
  const fuels = project.fuels.map(fuelEmissions)
  const directT = fuels.reduce((s, f) => s + (f.tCO2 ?? 0), 0)
  const processT = project.process.reduce((s, p) => s + (p.tCO2 > 0 ? p.tCO2 : 0), 0)
  const installationT = directT + processT
  const warnings: string[] = []
  const invalidFuel = fuels.some((f) => f.error) || project.fuels.some((f) => !positive(f.quantity))
  const invalidProcess = project.process.some((p) => !finiteNonnegative(p.tCO2))
  if (invalidFuel) warnings.push('Some fuel lines could not be calculated or are incomplete.')
  if (invalidProcess) warnings.push('Some process emissions are invalid.')
  let invalidAllocation = false

  const totalOutput = project.products.reduce((s, p) => s + (positive(p.outputT) ? p.outputT : 0), 0)
  let shares: number[]
  if (project.allocation === 'manual') {
    const raw = project.products.map((p) => finiteNonnegative(p.sharePct ?? 0) ? (p.sharePct ?? 0) : 0)
    const sum = raw.reduce((a, b) => a + b, 0)
    invalidAllocation = !positive(sum) || project.products.some((p) => !finiteNonnegative(p.sharePct ?? 0) || ((p.sharePct ?? 0) > 0 && !positive(p.outputT)))
    if (invalidAllocation) warnings.push('Manual allocation must have positive total shares and no share assigned to a product without output.')
    else if (Math.abs(sum - 100) > 0.01 && project.products.length) warnings.push(`Manual shares add up to ${round(sum, 1)}%, not 100%; they were scaled to 100%.`)
    shares = raw.map((r) => (sum > 0 ? r / sum : 0))
  } else {
    shares = project.products.map((p) => (totalOutput > 0 ? (positive(p.outputT) ? p.outputT : 0) / totalOutput : 0))
  }

  const products: ProductResult[] = project.products.map((prod, idx) => {
    const w: string[] = []
    const share = shares[idx]
    const attributedT = installationT * share
    const AL = prod.outputT
    const hasOutput = positive(AL)
    if (!hasOutput) w.push('Enter the saleable output to get a figure.')
    const ownSEE = hasOutput ? attributedT / AL : 0
    const precs: PrecursorResult[] = project.precursors
      .filter((p) => p.productId === prod.id)
      .map((p) => {
        const s = resolvePrecursorSEE(p, year)
        const m = hasOutput && positive(p.consumedT) ? p.consumedT / AL : 0
        return {
          id: p.id,
          cn: p.cn,
          label: p.label,
          origin: p.origin,
          consumedT: p.consumedT,
          perTonneProduct: m,
          ...s,
          contribution: s.seeUsed === null || !positive(p.consumedT) ? null : m * s.seeUsed,
        }
      })
    if (precs.some((p) => p.basis === 'missing')) w.push('A material has no default value for its origin; add the supplier figure.')
    if (hasOutput && precs.length && precs.reduce((s, p) => s + p.consumedT, 0) < AL) w.push('Materials consumed are less than the output; check the tonnes.')
    const precursorSEE = precs.some((p) => p.contribution === null) ? null : precs.reduce((s, p) => s + (p.contribution ?? 0), 0)
    if (invalidFuel || invalidProcess || invalidAllocation) w.push('Fix incomplete or invalid site emissions/allocation before calculating.')
    const validTotal = hasOutput && precursorSEE !== null && !invalidFuel && !invalidProcess && !invalidAllocation && Number.isFinite(ownSEE + precursorSEE)
    const totalSEE = validTotal ? ownSEE + precursorSEE! : null
    const defaultBase = baseDefault('TR', prod.cn)
    const defaultForYear = defaultFor('TR', prod.cn, year)
    const gapPerT = totalSEE !== null && defaultForYear !== null ? defaultForYear - totalSEE : null
    return {
      id: prod.id,
      cn: prod.cn,
      label: prod.label,
      outputT: AL,
      share,
      attributedT,
      ownSEE,
      precursorSEE,
      totalSEE,
      totalEmbeddedT: totalSEE === null ? null : totalSEE * AL,
      defaultBase,
      defaultForYear,
      gapPerT,
      gapT: gapPerT === null ? null : gapPerT * AL,
      precursors: precs,
      warnings: w,
    }
  })

  return { year, markup: MARKUP[year], fuels, directT, processT, installationT, products, warnings }
}

export const computeAllYears = (p: Project) => YEARS.map((y) => compute(p, y))
