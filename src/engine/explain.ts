import type { ProductResult, Result } from './compute'
import type { Lang } from './model'

// Plain-language explanation built only from the engine's own breakdown.
// Used when no model is connected, and given to the model as the facts to quote.
export function explainProduct(r: Result, p: ProductResult, lang: Lang): string {
  if (p.totalSEE === null) return lang === 'tr' ? 'Eksik veya geçersiz verileri düzeltin; henüz güvenilir bir tahmin yok.' : 'Correct the missing or invalid inputs before calculating an estimate.'
  const n = (x: number | null, dp = 2) => (x === null ? '–' : x.toLocaleString(lang === 'tr' ? 'tr-TR' : 'en-GB', { maximumFractionDigits: dp, minimumFractionDigits: dp }))
  const biggest = [...p.precursors].sort((a, b) => (b.contribution ?? 0) - (a.contribution ?? 0))[0]
  const ownShare = p.totalSEE ? p.ownSEE / p.totalSEE : 0
  const ranked = p.precursors.filter((m) => m.seeUsed !== null).sort((a, b) => (a.seeUsed ?? 0) - (b.seeUsed ?? 0))
  const lo = ranked[0]
  const hi = ranked[ranked.length - 1]
  const twoKinds = ranked.length > 1 && lo.seeUsed !== hi.seeUsed
  if (lang === 'tr') {
    const parts = [
      `${p.label} için tahmini rakam ton başına ${n(p.totalSEE)} t CO2. ${r.year} için Türkiye AB varsayılanı ${n(p.defaultForYear, 3)}.`,
      `Kendi yakıtlarınız ton başına ${n(p.ownSEE, 3)} ekliyor; bu, rakamın %${Math.round(ownShare * 100)}’i. Tesisin ${n(r.installationT, 1)} t CO2’sinin %${Math.round(p.share * 100)}’i bu ürüne düşüyor.`,
    ]
    if (biggest) parts.push(`En büyük kalem ${biggest.label}: ürün tonu başına ${n(biggest.perTonneProduct, 3)} t × ${n(biggest.seeUsed, 3)} = ${n(biggest.contribution, 3)}.`)
    if (twoKinds) parts.push(`Aldığınız malzemeler içinde malzeme tonu başına en düşük rakam ${lo.label} (${n(lo.seeUsed, 3)}), en yüksek ${hi.label} (${n(hi.seeUsed, 3)}).`)
    const unv = p.precursors.find((m) => m.unverifiedSupplierSEE !== undefined)
    if (unv) parts.push(`${unv.label} için tedarikçi ${n(unv.unverifiedSupplierSEE!)} diyor; doğrulayıcı raporu gelirse bu rakam kullanılabilir ; sonucunuzu değiştirebilir.`)
    return parts.join(' ')
  }
  const parts = [
    `The estimate for ${p.label} is ${n(p.totalSEE)} t CO2 per tonne. The EU default for Türkiye in ${r.year} is ${n(p.defaultForYear, 3)}.`,
    `Your own fuels add ${n(p.ownSEE, 3)} per tonne, ${Math.round(ownShare * 100)}% of the figure. This product takes ${Math.round(p.share * 100)}% of the site's ${n(r.installationT, 1)} t CO2.`,
  ]
  if (biggest) parts.push(`The largest part is ${biggest.label}: ${n(biggest.perTonneProduct, 3)} t per tonne of product × ${n(biggest.seeUsed, 3)} = ${n(biggest.contribution, 3)}.`)
  if (twoKinds) parts.push(`Of the materials you buy, ${lo.label} has the lowest figure per tonne of material (${n(lo.seeUsed, 3)}) and ${hi.label} the highest (${n(hi.seeUsed, 3)}).`)
  const unv = p.precursors.find((m) => m.unverifiedSupplierSEE !== undefined)
  if (unv) parts.push(`Your supplier states ${n(unv.unverifiedSupplierSEE!)} for ${unv.label}; with a verifier's report that figure could be used and could change your result.`)
  return parts.join(' ')
}
