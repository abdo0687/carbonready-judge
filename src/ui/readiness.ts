import type { Lang, Project } from '../engine/model'
import { fuelEmissions } from '../engine/compute'
import { defaultFor } from '../engine/defaults'
import type { Year } from '../engine/factors'

// What is missing or worth checking, per step, in the user's language.
// "fix" issues stop a product from getting a figure; "check" issues are advice.
export interface Issue {
  step: 0 | 1 | 2
  level: 'fix' | 'check'
  text: string
}

export function readiness(project: Project, lang: Lang, year: Year = 2026): Issue[] {
  const tr = lang === 'tr'
  const out: Issue[] = []
  const add = (step: Issue['step'], level: Issue['level'], en: string, t: string) => out.push({ step, level, text: tr ? t : en })

  if (!project.installation.name.trim()) add(0, 'check', 'Add your company name. It goes on the data sheet for your buyer.', 'Şirket adınızı ekleyin. Alıcınıza gidecek veri sayfasında yer alır.')
  if (!project.installation.periodStart || !project.installation.periodEnd || project.installation.periodEnd < project.installation.periodStart) add(0, 'check', 'Check the reporting dates before sharing the estimate.', 'Tahmini paylaşmadan önce raporlama tarihlerini kontrol edin.')
  if (project.products.length === 0) add(0, 'fix', 'Add at least one product you export to the EU.', 'AB’ye ihraç ettiğiniz en az bir ürün ekleyin.')
  for (const p of project.products) {
    const name = p.label || p.cn
    if (!Number.isFinite(p.outputT) || !(p.outputT > 0)) add(0, 'fix', `Enter the saleable output of ${name}.`, `${name} için satılabilir üretimi girin.`)
    const mats = project.precursors.filter((m) => m.productId === p.id)
    if (mats.length === 0)
      add(1, 'check', `Add the metal you bought for ${name}. For most processors it is the largest part of the figure.`, `${name} için aldığınız metali ekleyin. Çoğu işleyicide rakamın en büyük kısmı budur.`)
    for (const m of mats) {
      const mname = m.label || m.cn
      if (!Number.isFinite(m.consumedT) || !(m.consumedT > 0)) add(1, 'fix', `Enter the tonnes of ${mname} used for ${name}.`, `${name} için kullanılan ${mname} tonajını girin.`)
      const hasDefault = m.origin === 'EU' || defaultFor(m.origin, m.cn, year) !== null
      const usable = m.supplierSEE != null && Number.isFinite(m.supplierSEE) && m.supplierSEE >= 0 && m.verified
      if (m.origin !== 'EU' && m.verified && !usable) add(1, 'fix', `${mname}: enter a valid verified supplier figure or uncheck verification.`, `${mname}: geçerli doğrulanmış tedarikçi rakamı girin veya doğrulama işaretini kaldırın.`)
      if (!hasDefault && !usable)
        add(1, 'fix', `${mname}: this app has no default for the stated origin. Obtain the verified supplier figure or the official applicable default; do not change the true origin.`, `${mname}: bu uygulamada belirtilen menşenin varsayılanı yok. Doğrulanmış tedarikçi rakamını veya geçerli resmi varsayılanı edinin; gerçek menşeyi değiştirmeyin.`)
    }
    const used = mats.reduce((s, m) => s + (m.consumedT || 0), 0)
    if (p.outputT > 0 && mats.length && used > 0 && used < p.outputT)
      add(1, 'check', `${name}: the metal used (${Math.round(used)} t) is less than the output (${Math.round(p.outputT)} t). Check the tonnes, scrap included.`, `${name}: kullanılan metal (${Math.round(used)} t) üretimden (${Math.round(p.outputT)} t) az. Hurda dahil tonajları kontrol edin.`)
  }
  if (project.fuels.length === 0 && project.process.length === 0)
    add(2, 'check', 'No fuels entered. If you burn gas, diesel or other fuels on site, add them; otherwise your own process counts as zero.', 'Yakıt girilmedi. Tesiste gaz, motorin veya başka yakıt yakıyorsanız ekleyin; yoksa kendi prosesiniz sıfır sayılır.')
  for (const f of project.fuels) {
    const calc = fuelEmissions(f)
    if (calc.error || !(f.quantity > 0)) add(2, 'fix', 'A fuel line has invalid or missing quantity, unit or factors.', 'Bir yakıt satırında miktar, birim veya faktörler eksik ya da geçersiz.')
  }
  if (project.process.some(p => !Number.isFinite(p.tCO2) || p.tCO2 < 0))
    add(2, 'fix', 'Other process emissions must be finite and nonnegative.', 'Diğer proses emisyonları negatif olmayan sonlu bir sayı olmalıdır.')
  if (project.allocation === 'manual' && project.products.length) {
    const sum = project.products.reduce((s, p) => s + (p.sharePct ?? 0), 0)
    if (!Number.isFinite(sum) || sum <= 0 || project.products.some(p => (p.sharePct ?? 0) < 0 || ((p.sharePct ?? 0) > 0 && !(p.outputT > 0))))
      add(2, 'fix', 'Enter positive total shares and allocate only to products with output.', 'Pozitif toplam pay girin ve yalnızca üretimi olan ürünlere pay verin.')
    else if (Math.abs(sum - 100) > 0.01)
      add(2, 'check', `Your shares add up to ${Math.round(sum * 10) / 10}%, not 100%. They are scaled to 100%.`, `Paylarınızın toplamı %100 değil, %${Math.round(sum * 10) / 10}. %100’e ölçeklenir.`)
  }
  return out
}

export const stepState = (issues: Issue[], step: number): 'ok' | 'check' | 'fix' =>
  issues.some((i) => i.step === step && i.level === 'fix') ? 'fix' : issues.some((i) => i.step === step) ? 'check' : 'ok'
