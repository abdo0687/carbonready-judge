import raw from '../data/defaults.json'
import { MARKUP, type Year } from './factors'

// Base default values (before mark-up), tCO2e per tonne of good, from the Commission's
// informative file for Implementing Regulation (EU) 2026/1740 correcting (EU) 2025/2621.
export interface DefaultGood {
  cn: string
  desc: string
  sector: 'steel' | 'aluminium'
  direct: number | null
  total: number | null
  route: string
}

export interface CountryDefaults {
  name: string
  goods: DefaultGood[]
}

export const DEFAULTS = raw as Record<string, CountryDefaults>

// Precursors made in the EU (or excluded countries) count as zero embedded emissions
// (Guidance No. 3, table 2-1).
export const EU_ORIGIN = 'EU'

const TR_NAMES: Record<string, string> = { BH: 'Bahreyn', BR: 'Brezilya', CN: 'Çin', EG: 'Mısır', IN: 'Hindistan', KZ: 'Kazakistan', KR: 'Güney Kore', UA: 'Ukrayna', AE: 'Birleşik Arap Emirlikleri', VN: 'Vietnam' }

export const ORIGINS: { code: string; en: string; tr: string }[] = [
  { code: 'TR', en: 'Türkiye', tr: 'Türkiye' },
  { code: EU_ORIGIN, en: 'EU / EEA (counts as zero)', tr: 'AB / AEA (sıfır sayılır)' },
  ...Object.entries(DEFAULTS)
    .filter(([c]) => c !== 'TR')
    .map(([code, v]) => ({ code, en: v.name, tr: TR_NAMES[code] ?? v.name })),
]

export function findGood(country: string, cn: string): DefaultGood | undefined {
  return DEFAULTS[country]?.goods.find((g) => g.cn === cn)
}

export function baseDefault(country: string, cn: string): number | null {
  if (country === EU_ORIGIN) return 0
  const g = findGood(country, cn)
  return g?.total ?? null
}

export function defaultFor(country: string, cn: string, year: Year): number | null {
  const base = baseDefault(country, cn)
  if (base === null) return null
  return round(base * (1 + MARKUP[year]), 3)
}

export function round(x: number, dp = 3): number {
  const f = 10 ** dp
  return Math.round(x * f) / f
}

// Turkish words people use for common goods, mapped to CN prefixes, so "cıvata" or "profil" finds them.
const TR_WORDS: [string, string[]][] = [
  ['cıvata', ['7318']], ['civata', ['7318']], ['vida', ['7318']], ['somun', ['731816']], ['pul', ['731821', '731822']],
  ['profil', ['7604', '7216']], ['tel', ['7217', '7605', '7312']], ['halat', ['7312']], ['boru', ['7304', '7305', '7306', '7608']],
  ['sac', ['7208', '7209', '7210', '7211', '7212', '7606']], ['levha', ['7208', '7209', '7606']], ['rulo', ['7208', '7209']],
  ['inşaat demiri', ['7214']], ['nervürlü', ['7214']], ['çubuk', ['7214', '7215', '7604']], ['filmaşin', ['7213']], ['kütük', ['7207', '7601']],
  ['folyo', ['7607']], ['alüminyum', ['76']], ['aluminyum', ['76']], ['çelik', ['72', '73']], ['celik', ['72', '73']], ['döküm', ['7325', '7326']],
  ['zincir', ['7315']], ['yay', ['7320']], ['çivi', ['7317']], ['konstrüksiyon', ['7308', '7610']], ['kapı', ['7308', '7610']], ['pencere', ['7308', '7610']],
]

export function searchGoods(country: string, query: string, limit = 12): DefaultGood[] {
  const goods = DEFAULTS[country]?.goods ?? []
  const q = query.trim().toLocaleLowerCase('tr')
  if (!q) return goods.slice(0, limit)
  const digits = q.replace(/[\s.]/g, '')
  const isCode = /^\d+$/.test(digits)
  const trPrefixes = TR_WORDS.filter(([w]) => w.startsWith(q) || q.startsWith(w)).flatMap(([, c]) => c)
  return goods
    .filter((g) => {
      const code = g.cn.replace(/\s/g, '')
      // A 12-digit Turkish GTİP code starts with the 8-digit CN code.
      if (isCode) return code.startsWith(digits) || digits.startsWith(code)
      return g.desc.toLowerCase().includes(q) || trPrefixes.some((p) => code.startsWith(p))
    })
    .slice(0, limit)
}
