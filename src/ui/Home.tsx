import { useEffect, useRef, useState } from 'react'
import type { Lang, Project } from '../engine/model'
import { defaultFor, findGood, type DefaultGood } from '../engine/defaults'
import { YEARS } from '../engine/factors'
import { CnPicker } from './CnPicker'
import { DataSheet, SOURCES } from './DataSheet'
import { demoProject } from './demo'
import { fmt } from './format'
import { openProjectFile } from './files'

const COPY = {
  en: {
    title: 'Your EU buyer pays for the CO2 in your steel and aluminium. Show them the real number.',
    body: 'Since 1 January 2026, EU importers pay for the emissions embedded in iron, steel and aluminium. Without data from you, they must use the EU default for Türkiye, raised by 10% this year, 20% in 2027 and 30% from 2028. CarbonReady works out your own figure per product, with the EU method, and gives you a data sheet to send.',
    start: 'Start with my factory',
    resume: 'Continue where I left off',
    demo: 'See the demo factory',
    open: 'Open a saved file',
    openErr: 'That file is not a CarbonReady file. Choose the .json file you saved from CarbonReady.',
    free: 'Free. No account. Your data stays on your computer.',
    checkTitle: 'Check your product',
    checkHint: 'Type a CN or GTİP code, or a word like bolt or profile.',
    checkCaption: 'EU default for this product from Türkiye, t CO2 per tonne',
    checkNote: 'Your buyer uses this figure unless you send your own.',
    needTitle: 'What you need',
    need: [
      ['Your products and the tonnes you made', 'From production records for the period, usually the last calendar year.'],
      ['The metal you bought for each product', 'Tonnes used, country of origin, and the supplier’s CO2 figure if they gave you a verified one.'],
      ['Your fuel bills', 'Natural gas, diesel, LPG or other fuels burned on site. You can paste a bill and the assistant reads it.'],
    ],
    needNote: 'With these at hand, most of the work fits in one sitting.',
    getTitle: 'What you get',
    get: [
      'Your figure per product next to the EU default for 2026, 2027 and 2028.',
      'Estimated emissions difference against defaults for the reporting period.',
      'A data sheet in English for your EU buyer, as PDF or CSV, with the method and sources on it.',
    ],
    getNote: 'Figures are estimates until an accredited CBAM verifier checks them. The sheet says so.',
    howTitle: 'How the figure is made',
    how: 'CarbonReady follows the EU rules step by step. Your fuels are turned into CO2 with the EU standard factors. That CO2 is shared between your products by output. Then the CO2 of the metal you bought is added: a verified supplier figure if you have one, otherwise the EU default for its country of origin. Metal made in the EU counts as zero. Electricity does not count for steel and aluminium.',
    faqTitle: 'Questions',
    faq: [
      ['Is it free?', 'Yes. There is no account and no payment.'],
      ['Where is my data kept?', 'Only in your browser on this computer. Use “Save a copy” to keep a file, and open it later or on another computer. When you use the assistant, the text you give it is sent to the AI model to be read, and is not stored.'],
      ['Will my buyer accept the figure?', 'Your buyer can use your own figure once an accredited CBAM verifier has checked it. CarbonReady gets the numbers and the method ready for that check, and shows you whether it is worth doing.'],
      ['Which products does it cover?', 'Iron, steel and aluminium goods covered by CBAM (CN chapters 72, 73 and 76), with the EU default values for Türkiye and ten common origins for the metal you buy.'],
      ['Is it in Turkish?', 'Yes. Switch to TR at the top. The data sheet stays in English, because it is for your EU buyer.'],
    ],
    sources: 'Sources',
    disclaimer: 'CarbonReady prepares estimates. Figures your buyer can declare need a check by an accredited CBAM verifier.',
    code: 'Source code',
    install: 'Install on this device',
  },
  tr: {
    title: 'AB’li alıcınız çelik ve alüminyumunuzdaki CO2 için ödeme yapıyor. Ona gerçek rakamı gösterin.',
    body: '1 Ocak 2026’dan beri AB’li ithalatçılar demir, çelik ve alüminyumdaki gömülü emisyonlar için ödeme yapıyor. Sizden veri gelmezse Türkiye için AB varsayılanını kullanmak zorundalar; bu değer bu yıl %10, 2027’de %20, 2028’den itibaren %30 artırılıyor. CarbonReady her ürün için kendi rakamınızı AB yöntemiyle hesaplar ve alıcınıza göndereceğiniz bir veri sayfası hazırlar.',
    start: 'Kendi fabrikamla başla',
    resume: 'Kaldığım yerden devam et',
    demo: 'Örnek fabrikayı gör',
    open: 'Kayıtlı dosyayı aç',
    openErr: 'Bu bir CarbonReady dosyası değil. CarbonReady’den kaydettiğiniz .json dosyasını seçin.',
    free: 'Ücretsiz. Hesap gerekmez. Verileriniz bilgisayarınızda kalır.',
    checkTitle: 'Ürününüzü kontrol edin',
    checkHint: 'GTİP veya CN kodu ya da cıvata, profil gibi bir kelime yazın.',
    checkCaption: 'Bu ürün için Türkiye’ye ait AB varsayılanı, t CO2 / t',
    checkNote: 'Kendi rakamınızı göndermezseniz alıcınız bu değeri kullanır.',
    needTitle: 'Neler gerekli',
    need: [
      ['Ürünleriniz ve ürettiğiniz tonaj', 'Dönemin üretim kayıtlarından, genellikle geçen takvim yılı.'],
      ['Her ürün için aldığınız metal', 'Kullanılan ton, menşe ülke ve varsa tedarikçinin doğrulanmış CO2 rakamı.'],
      ['Yakıt faturalarınız', 'Tesiste yakılan doğal gaz, motorin, LPG veya diğer yakıtlar. Faturayı yapıştırırsanız asistan okur.'],
    ],
    needNote: 'Bunlar elinizdeyse işin çoğu tek oturumda biter.',
    getTitle: 'Ne elde edersiniz',
    get: [
      'Her ürün için rakamınız, 2026, 2027 ve 2028 AB varsayılanlarının yanında.',
      'Raporlama dönemi için varsayılanlara göre tahmini emisyon farkı.',
      'AB’li alıcınız için İngilizce bir veri sayfası, PDF veya CSV olarak, yöntem ve kaynaklarıyla.',
    ],
    getNote: 'Rakamlar, akredite bir CBAM doğrulayıcısı kontrol edene kadar tahmindir. Sayfada bu yazar.',
    howTitle: 'Rakam nasıl hesaplanır',
    how: 'CarbonReady AB kurallarını adım adım izler. Yakıtlarınız AB standart faktörleriyle CO2’ye çevrilir. Bu CO2 ürünleriniz arasında üretime göre paylaştırılır. Sonra aldığınız metalin CO2’si eklenir: varsa doğrulanmış tedarikçi rakamı, yoksa menşe ülkesinin AB varsayılanı. AB’de üretilen metal sıfır sayılır. Elektrik, çelik ve alüminyum için sayılmaz.',
    faqTitle: 'Sorular',
    faq: [
      ['Ücretli mi?', 'Hayır. Hesap ve ödeme yok.'],
      ['Verilerim nerede tutuluyor?', 'Yalnızca bu bilgisayardaki tarayıcınızda. Dosya olarak saklamak için “Kopya kaydet”i kullanın, sonra açın veya başka bilgisayarda açın. Asistanı kullandığınızda verdiğiniz metin okunmak üzere yapay zekâ modeline gönderilir ve saklanmaz.'],
      ['Alıcım bu rakamı kabul eder mi?', 'Akredite bir CBAM doğrulayıcısı kontrol ettikten sonra alıcınız kendi rakamınızı kullanabilir. CarbonReady rakamları ve yöntemi bu kontrole hazırlar ve buna değip değmeyeceğini gösterir.'],
      ['Hangi ürünleri kapsıyor?', 'CBAM kapsamındaki demir, çelik ve alüminyum ürünleri (GTİP fasıl 72, 73 ve 76); Türkiye ve aldığınız metal için on yaygın menşenin AB varsayılanlarıyla.'],
      ['Türkçe mi?', 'Evet. Üstten TR’yi seçin. Veri sayfası AB’li alıcınız için olduğundan İngilizce kalır.'],
    ],
    sources: 'Kaynaklar',
    disclaimer: 'CarbonReady tahmin hazırlar. Alıcınızın beyan edebileceği rakamlar akredite bir CBAM doğrulayıcısının kontrolünü gerektirir.',
    code: 'Kaynak kodu',
    install: 'Bu cihaza yükle',
  },
}

export function Home({ lang, hasSaved, onOwn, onDemo, onOpened }: { lang: Lang; hasSaved: boolean; onOwn: () => void; onDemo: () => void; onOpened: (p: Project) => void }) {
  const c = COPY[lang]
  const fileRef = useRef<HTMLInputElement>(null)
  const [err, setErr] = useState('')
  const preview = demoProject(lang)
  // Chrome and Edge offer to install the site as an app; show the button only when they do.
  const [installEvt, setInstallEvt] = useState<(Event & { prompt: () => Promise<void> }) | null>(null)
  useEffect(() => {
    const on = (e: Event) => {
      e.preventDefault()
      setInstallEvt(e as Event & { prompt: () => Promise<void> })
    }
    window.addEventListener('beforeinstallprompt', on)
    return () => window.removeEventListener('beforeinstallprompt', on)
  }, [])
  return (
    <main>
      <section className="mx-auto max-w-5xl px-5 pb-16 pt-12 sm:pt-20">
        <div className="grid gap-12 lg:grid-cols-[1.2fr_1fr] lg:items-start">
          <div>
            <h1 className="wide text-4xl font-bold leading-[1.08] sm:text-5xl">{c.title}</h1>
            <p className="mt-6 max-w-[62ch] text-lg leading-relaxed text-graphite">{c.body}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button type="button" className="btn btn-primary text-base" onClick={onOwn}>
                {hasSaved ? c.resume : c.start}
              </button>
              <button type="button" className="btn btn-ghost text-base" onClick={onDemo}>
                {c.demo}
              </button>
              <button type="button" className="btn btn-quiet text-base underline underline-offset-4" onClick={() => fileRef.current?.click()}>
                {c.open}
              </button>
              <input
                ref={fileRef}
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0]
                  e.target.value = ''
                  if (!f) return
                  try {
                    setErr('')
                    onOpened(await openProjectFile(f))
                  } catch {
                    setErr(c.openErr)
                  }
                }}
              />
            </div>
            {err && <p role="alert" className="mt-3 text-sm font-semibold text-alert">{err}</p>}
            <p className="mt-4 text-sm text-graphite">
              {c.free}
              {installEvt && (
                <button type="button" className="ml-2 font-semibold underline underline-offset-4" onClick={() => installEvt.prompt().finally(() => setInstallEvt(null))}>
                  {c.install}
                </button>
              )}
            </p>
          </div>
          <Lookup lang={lang} />
        </div>
      </section>

      <section className="border-y border-rule bg-plate">
        <div className="mx-auto grid max-w-5xl gap-12 px-5 py-14 lg:grid-cols-2">
          <div>
            <h2 className="wide text-2xl font-bold">{c.needTitle}</h2>
            <ul className="mt-6 space-y-5">
              {c.need.map(([h, d]) => (
                <li key={h} className="grid grid-cols-[1.5rem_1fr] gap-3">
                  <svg viewBox="0 0 20 20" className="mt-1 h-5 w-5" aria-hidden>
                    <rect x="1.5" y="1.5" width="17" height="17" rx="3" fill="none" stroke="var(--color-ink)" strokeWidth="1.5" />
                    <path d="M5.5 10.5 8.5 13.5 14.5 6.5" fill="none" stroke="var(--color-own)" strokeWidth="2" />
                  </svg>
                  <div>
                    <div className="font-semibold">{h}</div>
                    <div className="text-graphite">{d}</div>
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-6 text-sm text-graphite">{c.needNote}</p>
          </div>
          <div>
            <h2 className="wide text-2xl font-bold">{c.getTitle}</h2>
            <ul className="mt-6 list-disc space-y-3 pl-5 marker:text-own">
              {c.get.map((g) => (
                <li key={g}>{g}</li>
              ))}
            </ul>
            <p className="mt-4 text-sm text-graphite">{c.getNote}</p>
            <div className="relative mt-6 h-72 overflow-hidden rounded-lg border border-rule bg-zinc-page" aria-hidden>
              <div className="pointer-events-none absolute left-4 top-4 w-[720px] origin-top-left scale-[0.62] select-none">
                <DataSheet lang={lang} project={preview} year={2026} onClose={() => {}} preview />
              </div>
              <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-zinc-page to-transparent" />
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-5 py-14">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.2fr]">
          <div>
            <h2 className="wide text-2xl font-bold">{c.howTitle}</h2>
            <p className="mt-4 max-w-[62ch] leading-relaxed text-graphite">{c.how}</p>
          </div>
          <div>
            <h2 className="wide text-2xl font-bold">{c.faqTitle}</h2>
            <div className="mt-4 divide-y divide-rule border-y border-rule">
              {c.faq.map(([q, a]) => (
                <details key={q} className="group py-3">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">
                    {q}
                    <span aria-hidden className="text-graphite transition-transform group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-2 max-w-[62ch] text-graphite">{a}</p>
                </details>
              ))}
            </div>
          </div>
        </div>
      </section>

      <footer className="mx-auto max-w-5xl border-t border-rule px-5 py-8 text-xs text-graphite">
        <p className="mb-2">{c.sources}:</p>
        <ul className="space-y-1">
          {SOURCES.map(([n, u]) => (
            <li key={u}>
              <a className="underline" href={u} target="_blank" rel="noreferrer">{n}</a>
            </li>
          ))}
        </ul>
        <p className="mt-4">{c.disclaimer}</p>
        <p className="mt-2">
          Default value data © European Union. <a className="underline" href="https://github.com/abdo0687/carbonready" target="_blank" rel="noreferrer">{c.code}</a>
        </p>
      </footer>
    </main>
  )
}

// The signature moment: pick a product and its EU defaults drop onto a steel rule.
function Lookup({ lang }: { lang: Lang }) {
  const c = COPY[lang]
  const [good, setGood] = useState<DefaultGood | undefined>(() => findGood('TR', '7604 10 90'))
  const vals = YEARS.map((y) => ({ y, v: good ? defaultFor('TR', good.cn, y) : null }))
  // The rule shows a window around the three values, so markers a few tenths apart stay readable.
  const nums = vals.map((x) => x.v).filter((v): v is number => v !== null)
  let lo = Math.max(0, Math.floor((Math.min(...nums, 1) - 0.5) * 2) / 2)
  let hi = Math.ceil((Math.max(...nums, 1) + 0.5) * 2) / 2
  if (hi - lo < 2) hi = lo + 2
  if (hi - lo > 4) lo = hi - 4
  const W = 420, L = 14, R = 14
  const X = (v: number) => L + ((v - lo) / (hi - lo)) * (W - L - R)
  return (
    <div className="rounded-lg border border-rule bg-plate p-5">
      <h2 className="text-lg font-semibold">{c.checkTitle}</h2>
      <p className="mb-3 text-sm text-graphite">{c.checkHint}</p>
      <CnPicker lang={lang} onPick={setGood} placeholder={c.checkHint} />
      {good && (
        <div className="mt-5">
          <p className="text-sm">
            <span className="num condensed mr-2 font-semibold">{good.cn}</span>
            <span className="text-graphite line-clamp-2">{good.desc}</span>
          </p>
          <svg key={good.cn} viewBox={`0 0 ${W} 96`} className="mt-3 w-full" role="img" aria-label={vals.map((x) => `${x.y}: ${fmt(lang, x.v, 2)}`).join(', ')}>
            {vals.map(({ y, v }, i) =>
              v === null ? null : (
                <g key={y} className="marker-in" style={{ animationDelay: `${i * 120}ms`, ['--from' as string]: '-24px' }}>
                  <line x1={X(v)} x2={X(v)} y1={22} y2={60} stroke="var(--color-dflt)" strokeWidth={i === 0 ? 2 : 1} strokeDasharray={i === 0 ? undefined : '3 3'} />
                  <path d={`M${X(v) - 5} 15 L${X(v) + 5} 15 L${X(v)} 22 Z`} fill="var(--color-dflt)" opacity={i === 0 ? 1 : 0.5} />
                  <text x={X(v)} y={10} textAnchor="middle" fontSize="10" fill="var(--color-dflt)" fontWeight={i === 0 ? 700 : 400} className="num">{y}</text>
                </g>
              ),
            )}
            <line x1={L} x2={W - R} y1={60} y2={60} stroke="var(--color-ink)" strokeWidth="1.25" />
            {Array.from({ length: Math.round((hi - lo) * 10) + 1 }, (_, i) => Math.round((lo + i / 10) * 10) / 10).map((v) => {
              const major = Math.round(v * 10) % 5 === 0
              return (
                <g key={v}>
                  <line x1={X(v)} x2={X(v)} y1={60} y2={major ? 71 : 65} stroke="var(--color-ink)" strokeWidth={major ? 1.25 : 0.6} />
                  {major && <text x={X(v)} y={86} textAnchor="middle" fontSize="10" fill="var(--color-graphite)" className="num">{fmt(lang, v, 1)}</text>}
                </g>
              )
            })}
          </svg>
          <p className="mt-1 text-xs text-graphite">{c.checkCaption}</p>
          <dl className="mt-3 grid grid-cols-3 gap-2">
            {vals.map(({ y, v }, i) => (
              <div key={y}>
                <dt className="num text-xs text-graphite">{y} · +{(i + 1) * 10}%</dt>
                <dd className="num wide text-2xl font-bold text-dflt">{fmt(lang, v, 2)}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-sm text-graphite">{c.checkNote}</p>
        </div>
      )}
    </div>
  )
}
