import { emptyProject, type Project } from './model'
import { fuelById } from './factors'

const obj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
const str = (v: unknown): v is string => typeof v === 'string'
const id = (v: unknown): v is string => str(v) && v.length > 0
const number = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const optionalNumber = (v: unknown) => v == null || number(v)
const optionalText = (v: unknown) => v === undefined || str(v)
const optionalBoolean = (v: unknown) => v === undefined || typeof v === 'boolean'
const validDate = (v: unknown) => str(v) && (v === '' || (/^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v))))

/** Validate saved or imported projects before rendering. Older v1 exports may omit process. */
export function parseProject(raw: unknown): Project | null {
  if (!obj(raw) || raw.version !== 1 || !Array.isArray(raw.products) || !Array.isArray(raw.precursors) || !Array.isArray(raw.fuels)) return null
  if (raw.process !== undefined && !Array.isArray(raw.process)) return null
  const base = emptyProject()
  const installation = raw.installation === undefined ? base.installation : raw.installation
  if (!obj(installation)) return null
  const merged = { ...base.installation, ...installation }
  if (!str(merged.name) || !str(merged.city) || !validDate(merged.periodStart) || !validDate(merged.periodEnd)) return null
  if (raw.allocation !== undefined && raw.allocation !== 'mass' && raw.allocation !== 'manual') return null
  const products = new Set<string>()
  const unique = (set: Set<string>, value: unknown) => id(value) && !set.has(value) && !!set.add(value)
  for (const p of raw.products) {
    if (!obj(p) || !unique(products, p.id) || !id(p.cn) || !str(p.label) || !number(p.outputT) || !optionalNumber(p.sharePct)) return null
  }
  const materialIds = new Set<string>()
  for (const m of raw.precursors) {
    if (!obj(m) || !unique(materialIds, m.id) || !id(m.productId) || !products.has(m.productId) || !id(m.cn) || !str(m.label) || !id(m.origin) || !number(m.consumedT) || !optionalNumber(m.supplierSEE) || typeof m.verified !== 'boolean' || !optionalText(m.evidence) || !optionalBoolean(m.fromDocument)) return null
  }
  const fuelIds = new Set<string>()
  for (const f of raw.fuels) {
    if (!obj(f) || !unique(fuelIds, f.id) || !str(f.fuelId) || !fuelById(f.fuelId) || !number(f.quantity) || !str(f.unit) || !['Sm3', 'L', 't', 'kg'].includes(f.unit) || !optionalNumber(f.kgPerUnit) || !optionalNumber(f.ncvOverride) || !optionalNumber(f.efOverride) || !optionalNumber(f.oxidation) || !optionalText(f.evidence) || !optionalBoolean(f.fromDocument)) return null
  }
  const processIds = new Set<string>()
  for (const p of (raw.process ?? []) as unknown[]) {
    if (!obj(p) || !unique(processIds, p.id) || !str(p.label) || !number(p.tCO2)) return null
  }
  return { ...base, ...raw, installation: merged } as Project
}
