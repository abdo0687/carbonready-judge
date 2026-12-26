import { describe, it, expect } from 'vitest'
import { parseNumber, ruleParse, reconcileDraft } from './parse'
import { DEMO_BILL } from '../ui/demo'
import { roundDeep } from '../ui/api'

describe('parseNumber', () => {
  it('reads Turkish and English formats', () => {
    expect(parseNumber('52.340')).toBe(52340)
    expect(parseNumber('1.245.310')).toBe(1245310)
    expect(parseNumber('549.570,00')).toBe(549570)
    expect(parseNumber('14,85')).toBe(14.85)
    expect(parseNumber('1,234,567.5')).toBe(1234567.5)
    expect(parseNumber('2.5')).toBe(2.5)
  })
})

describe('ruleParse', () => {
  it('finds the gas quantity on a Turkish bill and ignores kWh, price and meter readings', () => {
    const d = ruleParse(DEMO_BILL)
    expect(d).toHaveLength(1)
    expect(d[0]).toMatchObject({ kind: 'fuel', fuelId: 'natural_gas', quantity: 52340, unit: 'Sm3' })
  })
  it('finds diesel in litres', () => {
    const d = ruleParse('Ürün: Motorin   Miktar 3.200 Lt')
    expect(d[0]).toMatchObject({ fuelId: 'diesel', quantity: 3200, unit: 'L' })
  })
  it('reads a supplier figure', () => {
    const d = ruleParse('Specific embedded emissions: 1,45 t CO2e per tonne (verified by ABC Verification)')
    expect(d[0]).toMatchObject({ kind: 'precursor', see: 1.45, verified: false })
  })
})

describe('reconcileDraft', () => {
  it('corrects a model that misreads a Turkish thousands separator', () => {
    const d = reconcileDraft({ kind: 'fuel', fuelId: 'natural_gas', quantity: 52.34, unit: 'Sm3', sourceLine: 'Tüketim Miktarı (Sm3): 52.340' })
    expect(d).toMatchObject({ quantity: 52340 })
  })
  it('drops a number that is not on the line', () => {
    expect(reconcileDraft({ kind: 'fuel', fuelId: 'natural_gas', quantity: 99999, unit: 'Sm3', sourceLine: 'Tüketim Miktarı (Sm3): 52.340' })).toBeNull()
  })
  it('keeps a correct supplier figure', () => {
    expect(reconcileDraft({ kind: 'precursor', see: 1.45, sourceLine: 'Specific embedded emissions: 1,45 t CO2e/t' })).toMatchObject({ see: 1.45 })
  })
})

describe('roundDeep', () => {
  it('rounds nested numbers to 3 dp', () => {
    expect(roundDeep({ a: 0.34589838, b: [415.078056, { c: 1 }], d: 'x' })).toEqual({ a: 0.346, b: [415.078, { c: 1 }], d: 'x' })
  })
})

describe('supplier figure safety', () => {
  it('does not auto-verify a document and parses three decimal SEE values in English and Turkish', () => {
    for (const input of ['1.234', '1,234']) {
      expect(ruleParse('Specific embedded emissions: ' + input + ' t CO2e per tonne (not verified)')[0]).toMatchObject({kind:'precursor',see:1.234,verified:false})
    }
  })
  it('does not trust a model verification flag or misread three-decimal supplier figure', () => {
    expect(reconcileDraft({kind:'precursor',see:1234,verified:true,sourceLine:'Specific embedded emissions: 1.234 t CO2e per tonne'})).toMatchObject({see:1.234,verified:false})
  })
  it('does not confuse the unit digit with the printed consumption', () => {
    expect(reconcileDraft({kind:'fuel',fuelId:'natural_gas',quantity:3,unit:'Sm3',sourceLine:'Tüketim Miktarı (Sm3): 52.340'})).toBeNull()
  })
})
