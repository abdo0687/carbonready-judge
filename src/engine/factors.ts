// Standard fuel factors from Commission Implementing Regulation (EU) 2025/2547,
// Annex (section G, table 1), sourced there from IPCC 2006 Guidelines.
// EF in t CO2 per TJ; NCV in TJ per Gg (= GJ per tonne).

export type FuelUnit = 'Sm3' | 't' | 'kg' | 'L'

export interface FuelType {
  id: string
  name: { en: string; tr: string }
  ef: number // t CO2 / TJ
  ncv: number // TJ / Gg
  units: FuelUnit[]
  // density used to turn volume into mass; user can edit per line
  density?: { unit: 'Sm3' | 'L'; kgPerUnit: number; note: string }
}

export const FUELS: FuelType[] = [
  {
    id: 'natural_gas',
    name: { en: 'Natural gas', tr: 'Doğal gaz' },
    ef: 56.1,
    ncv: 48.0,
    units: ['Sm3', 'kg', 't'],
    density: { unit: 'Sm3', kgPerUnit: 0.717, note: 'Typical pipeline gas density; check your bill or supplier' },
  },
  {
    id: 'diesel',
    name: { en: 'Gas / diesel oil', tr: 'Motorin' },
    ef: 74.1,
    ncv: 43.0,
    units: ['L', 'kg', 't'],
    density: { unit: 'L', kgPerUnit: 0.84, note: 'Typical diesel density' },
  },
  {
    id: 'lpg',
    name: { en: 'Liquefied petroleum gas', tr: 'LPG' },
    ef: 63.1,
    ncv: 47.3,
    units: ['kg', 't', 'L'],
    density: { unit: 'L', kgPerUnit: 0.51, note: 'Typical LPG density' },
  },
  {
    id: 'fuel_oil',
    name: { en: 'Residual fuel oil', tr: 'Fuel oil' },
    ef: 77.4,
    ncv: 40.4,
    units: ['t', 'kg'],
  },
  {
    id: 'coal',
    name: { en: 'Other bituminous coal', tr: 'Taş kömürü' },
    ef: 94.6,
    ncv: 25.8,
    units: ['t', 'kg'],
  },
  {
    id: 'lignite',
    name: { en: 'Lignite', tr: 'Linyit' },
    ef: 101.0,
    ncv: 11.9,
    units: ['t', 'kg'],
  },
  {
    id: 'petcoke',
    name: { en: 'Petroleum coke', tr: 'Petrokok' },
    ef: 97.5,
    ncv: 32.5,
    units: ['t', 'kg'],
  },
]

export const fuelById = (id: string) => FUELS.find((f) => f.id === id)

// Mark-up on default values for iron, steel and aluminium goods,
// Implementing Regulation (EU) 2025/2621, Annex I column headers.
export const MARKUP: Record<number, number> = { 2026: 0.1, 2027: 0.2, 2028: 0.3 }
export const YEARS = [2026, 2027, 2028] as const
export type Year = (typeof YEARS)[number]
