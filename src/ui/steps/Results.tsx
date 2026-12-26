import type { Lang, Project } from '../../engine/model'
import { compute } from '../../engine/compute'
import { YEARS, type Year } from '../../engine/factors'
import { defaultFor, ORIGINS } from '../../engine/defaults'
import { Gauge } from '../Gauge'
import { t } from '../i18n'
import { fmt, fmtInt } from '../format'
import type { Issue } from '../readiness'

export function Results({ lang, project, year, setYear, issues, toStep, onAsk }: { lang: Lang; project: Project; year: Year; setYear: (y: Year) => void; issues: Issue[]; toStep: (i: number) => void; onAsk: (productId: string) => void }) {
  const r = compute(project, year)
  const originName = (c: string) => ORIGINS.find((o) => o.code === c)?.[lang] ?? c
  return (
    <section className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <p className="max-w-prose text-graphite">{t(lang, 'resultsIntro')}</p>
        <div role="radiogroup" aria-label={t(lang, 'year')} className="flex overflow-hidden rounded-md border border-ink">
          {YEARS.map((y) => (
            <button key={y} type="button" role="radio" aria-checked={y === year} onClick={() => setYear(y)} className={`num px-4 py-2 font-semibold ${y === year ? 'bg-ink text-white' : 'bg-transparent'}`}>
              {y}
            </button>
          ))}
        </div>
      </div>

      {r.products.length > 1 && r.products.every((p) => p.gapT !== null) && (
        <div className="flex flex-wrap items-baseline justify-between gap-3 rounded-lg bg-ink px-5 py-4 text-white">
          <span>{t(lang, r.products.reduce((s, p) => s + (p.gapT ?? 0), 0) >= 0 ? 'totalBelow' : 'totalAbove')}</span>
          <span className="num wide text-3xl font-bold">{fmtInt(lang, Math.abs(r.products.reduce((s, p) => s + (p.gapT ?? 0), 0)))} t CO2</span>
        </div>
      )}

      <Checks lang={lang} issues={issues} toStep={toStep} />

      {r.products.map((p) => {
        const below = p.gapPerT !== null && p.gapPerT >= 0
        const defaults = Object.fromEntries(YEARS.map((y) => [y, defaultFor('TR', p.cn, y)])) as Record<Year, number | null>
        return (
          <article key={p.id} className="rounded-lg border border-rule bg-plate">
            <header className="flex flex-wrap items-baseline justify-between gap-2 border-b border-rule px-5 py-3">
              <h3 className="text-lg font-semibold">
                <span className="num condensed mr-2 text-graphite">{p.cn}</span>
                {p.label}
              </h3>
              <span className="num text-sm text-graphite">{fmtInt(lang, p.outputT)} t</span>
            </header>
            <div className="grid gap-6 p-5 lg:grid-cols-[15rem_1fr]">
              <div>
                <div className="text-sm text-graphite">{t(lang, 'yourFigure')}</div>
                <div className="num wide text-5xl font-bold leading-tight">{fmt(lang, p.totalSEE, 2)}</div>
                <div className="text-sm text-graphite">t CO2 / t</div>
                {p.gapPerT !== null && (
                  <div className={`mt-3 text-sm font-semibold ${below ? 'text-own' : 'text-alert'}`}>
                    {fmt(lang, Math.abs(p.gapPerT), 2)} {t(lang, below ? 'belowDefault' : 'aboveDefault')} ({year}: {fmt(lang, p.defaultForYear, 3)})
                  </div>
                )}
              </div>
              <div>
                {p.totalSEE === null ? (
                  <p className="rounded-md border border-dashed border-rule p-5 text-sm text-graphite">{t(lang, 'noFigureYet')}</p>
                ) : (
                  <Gauge lang={lang} own={p.ownSEE} prec={p.precursorSEE ?? 0} defaults={defaults} year={year} />
                )}
                {p.totalSEE !== null && <div className="mt-1 flex flex-wrap gap-x-5 gap-y-1 text-sm">
                  <span className="flex items-center gap-2"><i className="inline-block h-3 w-3 rounded-sm bg-ink" />{t(lang, 'ownProcess')} <b className="num">{fmt(lang, p.ownSEE, 3)}</b></span>
                  <span className="flex items-center gap-2"><i className="inline-block h-3 w-3 rounded-sm bg-own" />{t(lang, 'precursors')} <b className="num">{fmt(lang, p.precursorSEE, 3)}</b></span>
                  <span className="flex items-center gap-2"><i className="inline-block h-3 w-1 bg-dflt" />{t(lang, 'euDefault')}</span>
                </div>}
              </div>
            </div>
            <div className="border-t border-rule px-5 py-4">
              <table className="w-full text-sm">
                <tbody>
                  {p.precursors.map((m) => (
                    <tr key={m.id} className="align-top">
                      <td className="py-1 pr-3">
                        <span className="num condensed mr-2 font-semibold">{m.cn}</span>
                        {m.label} <span className="text-graphite">· {originName(m.origin)}</span>
                        {m.unverifiedSupplierSEE !== undefined && (
                          <div className="text-xs text-dflt">{t(lang, 'notVerifiedNote', { v: fmt(lang, m.unverifiedSupplierSEE, 2) })}</div>
                        )}
                      </td>
                      <td className="num py-1 pr-3 text-right text-graphite">
                        {fmt(lang, m.perTonneProduct, 3)} t × {fmt(lang, m.seeUsed, 3)}
                      </td>
                      <td className="py-1 pr-3 text-graphite">
                        {t(lang, m.basis === 'verified' ? 'basisVerified' : m.basis === 'default' ? 'basisDefault' : m.basis === 'eu-zero' ? 'basisEu' : 'basisMissing')}
                      </td>
                      <td className="num py-1 text-right font-semibold">{fmt(lang, m.contribution, 3)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                {p.gapT !== null && (
                  <p className="text-sm">
                    {t(lang, p.gapT >= 0 ? 'perYear' : 'moreYear')}: <b className="num text-base">{fmtInt(lang, Math.abs(p.gapT))} t CO2</b>
                  </p>
                )}
                {p.totalSEE !== null && <button type="button" className="btn btn-ghost no-print" onClick={() => onAsk(p.id)}>
                  {t(lang, 'why')}
                </button>}
              </div>
            </div>
          </article>
        )
      })}

      <p className="num text-sm text-graphite">
        {t(lang, 'installTotal')}: {fmt(lang, r.fuels.some(f => f.error) || !Number.isFinite(r.installationT) ? null : r.installationT, 1)} t CO2 · {lang === 'tr' ? 'ek oran' : 'mark-up'} {lang === 'tr' ? '%' : ''}{Math.round(r.markup * 100)}{lang === 'tr' ? '' : '%'}
      </p>
    </section>
  )
}

const STEP_KEYS = ['stepProducts', 'stepMaterials', 'stepEnergy'] as const

function Checks({ lang, issues, toStep }: { lang: Lang; issues: Issue[]; toStep: (i: number) => void }) {
  if (!issues.length) return <p className="rounded-md bg-own-soft px-4 py-2 text-sm">{t(lang, 'allGood')}</p>
  const sorted = [...issues].sort((a, b) => (a.level === b.level ? a.step - b.step : a.level === 'fix' ? -1 : 1))
  return (
    <div className="rounded-lg border border-dflt/40 bg-dflt-soft/60 p-4">
      <h2 className="font-semibold">{t(lang, 'checksTitle')}</h2>
      <ul className="mt-2 space-y-2">
        {sorted.map((i) => (
          <li key={i.text} className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1 text-sm">
            <span className="flex gap-2">
              <span aria-hidden className={`mt-1.5 inline-block h-2 w-2 shrink-0 rounded-full ${i.level === 'fix' ? 'bg-alert' : 'bg-dflt'}`} />
              {i.text}
            </span>
            <button type="button" className="btn btn-quiet no-print shrink-0 py-0 underline underline-offset-4" onClick={() => toStep(i.step)}>
              {t(lang, 'goTo', { step: t(lang, STEP_KEYS[i.step]) })}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
