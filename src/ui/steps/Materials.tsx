import { useState } from 'react'
import type { Lang, Precursor, Project } from '../../engine/model'
import { ORIGINS, defaultFor } from '../../engine/defaults'
import { CnPicker } from '../CnPicker'
import { t } from '../i18n'
import { NumberInput } from '../NumberInput'
import { fmt } from '../format'
import { uid } from '../store'

export function Materials({ lang, project, set, goProducts }: { lang: Lang; project: Project; set: (p: Project) => void; goProducts: () => void }) {
  const upd = (id: string, patch: Partial<Precursor>) => set({ ...project, precursors: project.precursors.map((m) => (m.id === id ? { ...m, ...patch } : m)) })
  return (
    <section className="space-y-8">
      <p className="max-w-prose text-graphite">{t(lang, 'materialsIntro')}</p>
      {project.products.length === 0 && (
        <div className="rounded-md border border-dashed border-rule p-6 text-center">
          <p className="text-graphite">{t(lang, 'addProductFirst')}</p>
          <button type="button" className="btn btn-ghost mt-3" onClick={goProducts}>{t(lang, 'goProducts')}</button>
        </div>
      )}
      {project.products.map((prod) => {
        const mats = project.precursors.filter((m) => m.productId === prod.id)
        return (
          <div key={prod.id} className="rounded-lg border border-rule bg-plate">
            <header className="flex flex-wrap items-baseline justify-between gap-2 border-b border-rule px-4 py-3">
              <h3 className="text-lg font-semibold">
                <span className="num condensed mr-2 text-graphite">{prod.cn}</span>
                {prod.label}
              </h3>
              <span className="num text-sm text-graphite">{fmt(lang, prod.outputT, 0)} t</span>
            </header>
            <div className="space-y-4 p-4">
              {mats.length === 0 && <p className="text-sm text-graphite">{t(lang, 'noMaterials')}</p>}
              {mats.map((m) => (
                <MaterialRow key={m.id} lang={lang} m={m} outputT={prod.outputT} upd={upd} remove={() => set({ ...project, precursors: project.precursors.filter((x) => x.id !== m.id) })} />
              ))}
              <div>
                <label>{t(lang, 'addMaterial')}</label>
                <CnPicker
                  lang={lang}
                  onPick={(g) =>
                    set({
                      ...project,
                      precursors: [...project.precursors, { id: uid(), productId: prod.id, cn: g.cn, label: g.desc.split(',')[0].slice(0, 50), origin: 'TR', consumedT: 0, verified: false }],
                    })
                  }
                />
              </div>
            </div>
          </div>
        )
      })}
    </section>
  )
}

function MaterialRow({ lang, m, outputT, upd, remove }: { lang: Lang; m: Precursor; outputT: number; upd: (id: string, p: Partial<Precursor>) => void; remove: () => void }) {
  const [helper, setHelper] = useState(false)
  const [scrap, setScrap] = useState(5)
  const dflt = defaultFor(m.origin, m.cn, 2026)
  return (
    <div className="grid gap-3 rounded-md border border-rule bg-white p-3 sm:grid-cols-6">
      <div className="sm:col-span-2">
        <label>{t(lang, 'material')}</label>
        <div className="flex items-baseline gap-2">
          <span className="num condensed font-semibold">{m.cn}</span>
          <input aria-label={t(lang, 'material')} value={m.label} onChange={(e) => upd(m.id, { label: e.target.value })} />
        </div>
      </div>
      <div>
        <label htmlFor={`o-${m.id}`}>{t(lang, 'origin')}</label>
        <select id={`o-${m.id}`} value={m.origin} onChange={(e) => upd(m.id, { origin: e.target.value, verified: false, supplierSEE: null, fromDocument: false, evidence: undefined })}>
          {ORIGINS.map((o) => (
            <option key={o.code} value={o.code}>
              {o[lang]}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor={`c-${m.id}`}>{t(lang, 'consumed')}</label>
        <NumberInput id={`c-${m.id}`} className="num" blankZero value={m.consumedT} onValue={v => upd(m.id, { consumedT: v ?? 0 })} />
        <button type="button" className="btn btn-quiet mt-1 text-xs" onClick={() => setHelper((h) => !h)}>
          {t(lang, 'yieldHelper')}
        </button>
      </div>
      <div>
        <label htmlFor={`s-${m.id}`}>{t(lang, 'supplierFigure')}</label>
        <NumberInput id={`s-${m.id}`} className="num" value={m.supplierSEE} onValue={v => upd(m.id, { supplierSEE: v, verified: false })} />
        <label className="mt-1 flex items-center gap-2 text-xs">
          <input type="checkbox" className="w-auto" checked={m.verified} disabled={m.supplierSEE == null || m.supplierSEE < 0 || m.origin === 'EU'} onChange={(e) => upd(m.id, { verified: e.target.checked })} />
          {t(lang, 'verified')}
        </label>
      </div>
      <div className="flex flex-col items-end justify-between text-right">
        <div className="text-xs text-graphite">
          {t(lang, 'euDefault')} 2026
          <div className="num text-base font-semibold text-dflt">{fmt(lang, dflt, 3)}</div>
        </div>
        <button type="button" className="btn btn-quiet" onClick={remove}>
          {t(lang, 'remove')}
        </button>
      </div>
      {m.fromDocument && <p className="text-xs text-own sm:col-span-6">From a document, confirmed by you</p>}
      {helper && (
        <div className="flex flex-wrap items-end gap-3 rounded-md bg-zinc-page p-3 text-sm sm:col-span-6">
          <span>{t(lang, 'yieldText')}:</span>
          <span className="num font-semibold">{fmt(lang, outputT, 0)} t</span>
          <NumberInput aria-label="scrap %" className="num w-20" value={scrap} onValue={v => setScrap(v ?? 0)} />
          <span>%</span>
          <button type="button" className="btn btn-ghost" onClick={() => upd(m.id, { consumedT: Math.round((outputT / (1 - Math.max(0, Math.min(scrap, 90)) / 100)) * 10) / 10 })}>
            = {fmt(lang, outputT / (1 - Math.max(0, Math.min(scrap, 90)) / 100), 1)} t
          </button>
        </div>
      )}
    </div>
  )
}
