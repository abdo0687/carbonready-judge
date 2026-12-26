import type { Lang, Project } from '../../engine/model'
import { defaultFor } from '../../engine/defaults'
import { CnPicker } from '../CnPicker'
import { t } from '../i18n'
import { NumberInput } from '../NumberInput'
import { fmt } from '../format'
import { uid } from '../store'

export function Products({ lang, project, set }: { lang: Lang; project: Project; set: (p: Project) => void }) {
  const inst = project.installation
  const setInst = (k: keyof typeof inst, v: string) => set({ ...project, installation: { ...inst, [k]: v } })
  return (
    <section className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-4">
        <div className="sm:col-span-2">
          <label htmlFor="fname">{t(lang, 'factoryName')}</label>
          <input id="fname" value={inst.name} onChange={(e) => setInst('name', e.target.value)} />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="city">{t(lang, 'city')}</label>
          <input id="city" value={inst.city} onChange={(e) => setInst('city', e.target.value)} />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="ps">{t(lang, 'periodStart')}</label>
          <input id="ps" type="date" value={inst.periodStart} onChange={(e) => setInst('periodStart', e.target.value)} />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="pe">{t(lang, 'periodEnd')}</label>
          <input id="pe" type="date" value={inst.periodEnd} onChange={(e) => setInst('periodEnd', e.target.value)} />
        </div>
      </div>

      <div>
        <p className="max-w-prose text-graphite">{t(lang, 'productsIntro')}</p>
        <p className="mb-3 mt-1 max-w-prose text-sm text-graphite">{t(lang, 'cnHelp')}</p>
        <CnPicker
          lang={lang}
          onPick={(g) => set({ ...project, products: [...project.products, { id: uid(), cn: g.cn, label: g.desc.split(',')[0].slice(0, 60), outputT: 0 }] })}
        />
      </div>

      {project.products.length === 0 ? (
        <p className="rounded-md border border-dashed border-rule p-6 text-center text-graphite">{t(lang, 'noProducts')}</p>
      ) : (
        <ul className="divide-y divide-rule rounded-lg border border-rule bg-plate">
          {project.products.map((p) => (
            <li key={p.id} className="grid items-end gap-3 p-4 sm:grid-cols-[7rem_1fr_9rem_8rem_auto]">
              <div>
                <label>CN</label>
                <div className="num condensed py-2 text-lg font-semibold">{p.cn}</div>
              </div>
              <div>
                <label htmlFor={`pl-${p.id}`}>{t(lang, 'yourName')}</label>
                <input id={`pl-${p.id}`} value={p.label} onChange={(e) => set({ ...project, products: project.products.map((x) => (x.id === p.id ? { ...x, label: e.target.value } : x)) })} />
              </div>
              <div>
                <label htmlFor={`po-${p.id}`}>{t(lang, 'output')}</label>
                <NumberInput id={`po-${p.id}`} className="num" blankZero value={p.outputT} onValue={v => set({ ...project, products: project.products.map(x => x.id === p.id ? { ...x, outputT: v ?? 0 } : x) })} />
              </div>
              <div className="text-sm">
                <label>{t(lang, 'defaultTR')} 2026</label>
                <div className="num py-2 font-semibold text-dflt">{fmt(lang, defaultFor('TR', p.cn, 2026), 3)}</div>
              </div>
              <button
                type="button"
                className="btn btn-quiet"
                onClick={() => set({ ...project, products: project.products.filter((x) => x.id !== p.id), precursors: project.precursors.filter((m) => m.productId !== p.id) })}
              >
                {t(lang, 'remove')}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
