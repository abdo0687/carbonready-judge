import type { Lang, Project, FuelLine } from '../../engine/model'
import { FUELS, fuelById, type FuelUnit } from '../../engine/factors'
import { fuelEmissions } from '../../engine/compute'
import { t } from '../i18n'
import { NumberInput } from '../NumberInput'
import { fmt } from '../format'
import { uid } from '../store'

export function Fuels({ lang, project, set, openAssistant }: { lang: Lang; project: Project; set: (p: Project) => void; openAssistant: () => void }) {
  const upd = (id: string, patch: Partial<FuelLine>) => set({ ...project, fuels: project.fuels.map((f) => (f.id === id ? { ...f, ...patch } : f)) })
  const fuelResults = project.fuels.map(fuelEmissions)
  const total = fuelResults.some(f => f.error) ? null : fuelResults.reduce((s, f) => s + (f.tCO2 ?? 0), 0)
  return (
    <section className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <p className="max-w-prose text-graphite">{t(lang, 'energyIntro')}</p>
        <button type="button" className="btn btn-ghost" onClick={openAssistant}>
          {t(lang, 'readBill')}
        </button>
      </div>
      <ul className="space-y-3">
        {project.fuels.map((f) => {
          const fuel = fuelById(f.fuelId)!
          const r = fuelEmissions(f)
          const needsDensity = f.unit === 'Sm3' || f.unit === 'L'
          return (
            <li key={f.id} className="grid items-end gap-3 rounded-md border border-rule bg-plate p-3 sm:grid-cols-[1.4fr_1fr_6rem_6rem_7rem_auto]">
              <div>
                <label htmlFor={`fu-${f.id}`}>{t(lang, 'fuel')}</label>
                <select id={`fu-${f.id}`} value={f.fuelId} onChange={(e) => upd(f.id, { fuelId: e.target.value, unit: fuelById(e.target.value)!.units[0], kgPerUnit: undefined, ncvOverride: undefined, efOverride: undefined, oxidation: undefined })}>
                  {FUELS.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.name[lang]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor={`q-${f.id}`}>{t(lang, 'quantity')}</label>
                <NumberInput id={`q-${f.id}`} className="num" blankZero value={f.quantity} onValue={v => upd(f.id, { quantity: v ?? 0 })} />
              </div>
              <div>
                <label htmlFor={`u-${f.id}`}>{t(lang, 'unit')}</label>
                <select id={`u-${f.id}`} value={f.unit} onChange={(e) => upd(f.id, { unit: e.target.value as FuelUnit })}>
                  {fuel.units.map((u) => (
                    <option key={u}>{u}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor={`d-${f.id}`} title={fuel.density?.note}>
                  {t(lang, 'density')}
                </label>
                <NumberInput
                  id={`d-${f.id}`}
                  className="num"
                  disabled={!needsDensity}
                  value={needsDensity ? (f.kgPerUnit ?? fuel.density?.kgPerUnit) : undefined}
                  onValue={v => upd(f.id, { kgPerUnit: v ?? undefined })}
                />
              </div>
              <div className="text-right">
                <label>t CO2</label>
                <div className="num py-2 text-lg font-semibold">{r.error ? <span className="text-sm text-alert">{r.error}</span> : fmt(lang, r.tCO2, 1)}</div>
              </div>
              <button type="button" className="btn btn-quiet" onClick={() => set({ ...project, fuels: project.fuels.filter((x) => x.id !== f.id) })}>
                {t(lang, 'remove')}
              </button>
              {(f.evidence || f.fromDocument) && <p className="text-xs text-graphite sm:col-span-6">{f.fromDocument ? 'From a document, confirmed by you. ' : ''}{f.evidence}</p>}
            </li>
          )
        })}
      </ul>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button type="button" className="btn btn-ghost" onClick={() => set({ ...project, fuels: [...project.fuels, { id: uid(), fuelId: 'natural_gas', quantity: 0, unit: 'Sm3' }] })}>
          {t(lang, 'addFuel')}
        </button>
        <p className="num text-graphite">
          {t(lang, 'installTotal')}: <span className="font-semibold text-ink">{fmt(lang, total, 1)} t CO2</span>
        </p>
      </div>

      <section className="space-y-3 rounded-md border border-rule bg-plate p-4">
        <h2 className="text-sm font-semibold">{t(lang, 'processLines')}</h2>
        {project.process.map(line => (
          <div key={line.id} className="flex flex-wrap items-end gap-3">
            <div className="min-w-40 flex-1">
              <label htmlFor={`process-label-${line.id}`}>{lang === 'tr' ? 'Proses' : 'Process'}</label>
              <input id={`process-label-${line.id}`} value={line.label} onChange={e => set({ ...project, process: project.process.map(p => p.id === line.id ? { ...p, label: e.target.value } : p) })} />
            </div>
            <div>
              <label htmlFor={`process-co2-${line.id}`}>t CO2</label>
              <NumberInput id={`process-co2-${line.id}`} blankZero value={line.tCO2} className="num" onValue={v => set({ ...project, process: project.process.map(p => p.id === line.id ? { ...p, tCO2: v ?? 0 } : p) })} />
            </div>
            <button type="button" className="btn btn-quiet" onClick={() => set({ ...project, process: project.process.filter(p => p.id !== line.id) })}>{t(lang, 'remove')}</button>
          </div>
        ))}
        <button type="button" className="btn btn-ghost" onClick={() => set({ ...project, process: [...project.process, { id: uid(), label: '', tCO2: 0 }] })}>{lang === 'tr' ? 'Proses emisyonu ekle' : 'Add process emission'}</button>
      </section>
      <fieldset className="rounded-md border border-rule p-4">
        <legend className="px-1 text-sm font-semibold">{t(lang, 'allocation')}</legend>
        <div className="flex flex-wrap gap-6">
          {(['mass', 'manual'] as const).map((a) => (
            <label key={a} className="flex items-center gap-2 text-base text-ink">
              <input type="radio" className="w-auto" name="alloc" checked={project.allocation === a} onChange={() => set({ ...project, allocation: a })} />
              {t(lang, a === 'mass' ? 'byMass' : 'manual')}
            </label>
          ))}
        </div>
        {project.allocation === 'manual' && (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {project.products.map((p) => (
              <div key={p.id}>
                <label htmlFor={`sh-${p.id}`}>
                  {p.label} · {t(lang, 'share')}
                </label>
                <NumberInput id={`sh-${p.id}`} className="num" value={p.sharePct} onValue={v => set({ ...project, products: project.products.map(x => x.id === p.id ? { ...x, sharePct: v ?? undefined } : x) })} />
              </div>
            ))}
          </div>
        )}
      </fieldset>
    </section>
  )
}
