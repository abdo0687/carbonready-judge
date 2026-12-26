import type { Lang } from '../engine/model'
export const fmt = (lang: Lang, x: number | null | undefined, dp = 2) =>
  x === null || x === undefined || !Number.isFinite(x) ? '–' : x.toLocaleString(lang === 'tr' ? 'tr-TR' : 'en-GB', { minimumFractionDigits: dp, maximumFractionDigits: dp })
export const fmtInt = (lang: Lang, x: number | null | undefined) => fmt(lang, x, 0)
export const num = (v: string) => {
  const n = Number(v.replace(',', '.'))
  return Number.isFinite(n) ? n : 0
}
