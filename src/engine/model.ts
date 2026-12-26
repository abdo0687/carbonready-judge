import type { FuelUnit } from './factors'

export type Lang = 'en' | 'tr'

export interface Installation {
  name: string
  city: string
  periodStart: string // YYYY-MM-DD
  periodEnd: string
}

export interface Product {
  id: string
  cn: string // CN code as in the default table
  label: string // the factory's own name for it
  outputT: number // saleable output in tonnes for the period (AL)
  sharePct?: number // used only when allocation is 'manual'
}

export interface Precursor {
  id: string
  productId: string
  cn: string
  label: string
  origin: string // ISO code from ORIGINS, or 'EU'
  consumedT: number // M_i, tonnes consumed for this product, losses included
  supplierSEE?: number | null // t CO2e / t, from the supplier
  verified: boolean // supplier figure backed by an accredited verifier's report
  evidence?: string
  fromDocument?: boolean
}

export interface FuelLine {
  id: string
  fuelId: string
  quantity: number
  unit: FuelUnit
  kgPerUnit?: number // density override for volume units
  ncvOverride?: number | null // TJ/Gg, if the user has a measured value
  efOverride?: number | null // t CO2/TJ
  oxidation?: number // default 1
  evidence?: string
  fromDocument?: boolean
}

export interface ProcessLine {
  id: string
  label: string
  tCO2: number
}

export interface Project {
  version: 1
  installation: Installation
  products: Product[]
  precursors: Precursor[]
  fuels: FuelLine[]
  process: ProcessLine[]
  allocation: 'mass' | 'manual'
}

export const emptyProject = (): Project => ({
  version: 1,
  installation: { name: '', city: '', periodStart: '2026-01-01', periodEnd: '2026-12-31' },
  products: [],
  precursors: [],
  fuels: [],
  process: [],
  allocation: 'mass',
})
