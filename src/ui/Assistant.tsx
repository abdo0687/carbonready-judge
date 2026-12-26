import { useEffect, useRef, useState } from 'react'
import type { Lang, Project } from '../engine/model'
import type { Draft } from '../engine/parse'
import { compute } from '../engine/compute'
import { explainProduct } from '../engine/explain'
import { fuelById, type Year } from '../engine/factors'
import { extract, explain } from './api'
import { t } from './i18n'
import { fmt } from './format'
import { uid } from './store'
import { DEMO_BILL } from './demo'

async function pdfText(file: File): Promise<string> {
  const pdfjs = await import('pdfjs-dist')
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString()
  const doc = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise
  const out: string[] = []
  for (let i = 1; i <= Math.min(doc.numPages, 5); i++) {
    const page = await doc.getPage(i)
    const c = await page.getTextContent()
    let line = ''
    let lastY: number | null = null
    for (const it of c.items as { str: string; transform: number[] }[]) {
      const y = it.transform[5]
      if (lastY !== null && Math.abs(y - lastY) > 2) {
        out.push(line.trim())
        line = ''
      }
      line += it.str + ' '
      lastY = y
    }
    out.push(line.trim())
  }
  return out.filter(Boolean).join('\n')
}

export function Assistant({ lang, project, set, year, focusProduct, onClose }: { lang: Lang; project: Project; set: (p: Project) => void; year: Year; focusProduct: string | null; onClose: () => void }) {
  const [text, setText] = useState('')
  const [drafts, setDrafts] = useState<Draft[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [asking, setAsking] = useState(false)
  const [aiAnswer, setAiAnswer] = useState(false)
  const [note, setNote] = useState('')
  const [target, setTarget] = useState<string>(project.precursors[0]?.id ?? '')
  const [q, setQ] = useState('')
  const [answer, setAnswer] = useState('')
  const [commentary, setCommentary] = useState('')
  const [prodId, setProdId] = useState<string>(focusProduct ?? project.products[0]?.id ?? '')
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => ref.current?.focus(), [])
  useEffect(() => {
    if (focusProduct) {
      setProdId(focusProduct)
      void ask(focusProduct, '')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusProduct])

  async function read() {
    setBusy(true)
    setNote('')
    const r = await extract(text)
    setDrafts(r.data)
    setNote(r.usedModel ? (lang === 'tr' ? 'Yapay zekâ satırı buldu; sayı o satırdan kodla okundu.' : 'The AI found the line; the number was read from that line by code.') : t(lang, 'aiOff'))
    setBusy(false)
  }

  async function ask(pid: string, question: string) {
    const res = compute(project, year)
    const p = res.products.find((x) => x.id === pid)
    if (!p) return
    const facts = explainProduct(res, p, lang)
    // Show the engine's explanation at once and keep it alongside unverified AI commentary.
    setAnswer(facts)
    setCommentary('')
    setAiAnswer(false)
    setAsking(true)
    const r = await explain(question || (lang === 'tr' ? 'Bu rakamı açıkla.' : 'Explain this figure.'), facts, p, lang)
    if (r.usedModel) {
      setCommentary(r.data)
      setAiAnswer(true)
    }
    setAsking(false)
  }

  function accept(d: Draft, i: number) {
    if (d.kind === 'fuel') {
      set({ ...project, fuels: [...project.fuels, { id: uid(), fuelId: d.fuelId, quantity: d.quantity, unit: d.unit, fromDocument: true, evidence: `${d.period ? d.period + ': ' : ''}“${d.sourceLine}”` }] })
    } else if (target) {
      set({ ...project, precursors: project.precursors.map((m) => (m.id === target ? { ...m, supplierSEE: d.see ?? m.supplierSEE, verified: false, fromDocument: true, evidence: `“${d.sourceLine}”` } : m)) })
    }
    setDrafts((ds) => ds?.filter((_, j) => j !== i) ?? null)
  }

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-ink/30 no-print" onClick={onClose}>
      <div ref={ref} tabIndex={-1} role="dialog" aria-label={t(lang, 'assistant')} className="h-full w-full max-w-xl overflow-y-auto bg-plate p-6 shadow-2xl outline-none" onClick={(e) => e.stopPropagation()}>
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-xl font-semibold">{t(lang, 'assistant')}</h2>
          <button type="button" className="btn btn-quiet" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        <section className="space-y-3">
          <p className="text-sm text-graphite">{t(lang, 'assistantIntro')}</p>
          <textarea rows={7} value={text} placeholder={t(lang, 'pasteHere')} onChange={(e) => setText(e.target.value)} className="num font-mono text-sm" aria-label={t(lang, 'pasteHere')} />
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className="btn btn-primary" disabled={!text.trim() || busy} onClick={read}>
              {busy ? t(lang, 'reading') : t(lang, 'readIt')}
            </button>
            <label className="btn btn-ghost m-0 text-base text-ink">
              PDF
              <input
                type="file"
                accept="application/pdf"
                className="sr-only"
                onChange={async (e) => {
                  const f = e.target.files?.[0]
                  if (f) {
                    try {
                      if (f.size > 10_000_000) throw new Error('PDF too large')
                      setText(await pdfText(f))
                    } catch {
                      setNote(lang === 'tr' ? 'PDF okunamadı. Metni yapıştırın veya daha küçük bir PDF deneyin.' : 'Could not read this PDF. Paste the text or try a smaller PDF.')
                    }
                  }
                }}
              />
            </label>
            <button type="button" className="btn btn-quiet" onClick={() => setText(DEMO_BILL)}>
              {lang === 'tr' ? 'Örnek faturayı kullan' : 'Use the sample bill'}
            </button>
          </div>
          {note && <p className="text-xs text-graphite">{note}</p>}
          {drafts && drafts.length === 0 && <p className="text-sm text-alert">{t(lang, 'nothingFound')}</p>}
          {drafts?.map((d, i) => (
            <div key={i} className="rounded-md border border-own bg-own-soft p-3 text-sm">
              <div className="font-semibold">
                {t(lang, 'found')}:{' '}
                {d.kind === 'fuel' ? `${fuelById(d.fuelId)?.name[lang]} ${fmt(lang, d.quantity, 0)} ${d.unit}` : `${d.see !== undefined ? fmt(lang, d.see, 3) + ' t CO2/t' : ''}${d.verified ? ` · ${t(lang, 'verified')}` : ''}`}
              </div>
              <div className="mt-1 text-xs text-graphite">“{d.sourceLine}”{d.kind === 'fuel' && d.period ? ` · ${d.period}` : ''}</div>
              {d.kind === 'precursor' && (
                <select className="mt-2" value={target} onChange={(e) => setTarget(e.target.value)} aria-label={t(lang, 'material')}>
                  {project.precursors.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.cn} {m.label}
                    </option>
                  ))}
                </select>
              )}
              <div className="mt-2 flex gap-2">
                <button type="button" className="btn btn-primary" disabled={d.kind === 'precursor' && (!target || !project.precursors.some(m => m.id === target))} onClick={() => accept(d, i)}>
                  {t(lang, 'confirm')}
                </button>
                <button type="button" className="btn btn-quiet" onClick={() => setDrafts((ds) => ds?.filter((_, j) => j !== i) ?? null)}>
                  {t(lang, 'discard')}
                </button>
              </div>
            </div>
          ))}
        </section>

        {project.products.length > 0 && (
          <section className="mt-10 space-y-3 border-t border-rule pt-6">
            <select value={prodId} onChange={(e) => setProdId(e.target.value)} aria-label={t(lang, 'stepProducts')}>
              {project.products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.cn} {p.label}
                </option>
              ))}
            </select>
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                void ask(prodId, q)
              }}
            >
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t(lang, 'askPlaceholder')} aria-label={t(lang, 'askPlaceholder')} />
              <button type="submit" className="btn btn-primary" disabled={asking}>
                {t(lang, 'send')}
              </button>
            </form>
            {answer && (
              <div className="rounded-md bg-white p-4">
                <p className="mb-2 text-xs text-graphite">
                  {asking ? (lang === 'tr' ? 'Hesaplamadan. Yapay zekâ yanıtı hazırlanıyor…' : 'From the calculation. The AI is writing its answer…') : lang === 'tr' ? 'Hesaplamadan' : 'From the calculation'}
                </p>
                <p className="whitespace-pre-line leading-relaxed">{answer}</p>
                {aiAnswer && <div className="mt-4 border-t border-rule pt-3"><p className="mb-2 text-xs text-graphite">{lang === 'tr' ? 'Yapay zekâ yorumu — hesaplanan rakamlarla karşılaştırın.' : 'AI commentary — check against the calculated figures above.'}</p><p className="whitespace-pre-line leading-relaxed">{commentary}</p></div>}
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  )
}
