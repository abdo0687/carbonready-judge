import type { Draft } from '../engine/parse'
import { fuelById } from '../engine/factors'
import { ruleParse, reconcileDraft } from '../engine/parse'

export interface AssistReply<T> {
  ok: boolean
  data: T
  usedModel: boolean
}

async function post<T>(body: unknown): Promise<T | null> {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 15000)
  try {
    const res = await fetch('/api/assist', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: ctrl.signal })
    if (!res.ok) return null
    return (await res.json()) as T
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

const isDraft = (d: unknown): d is Draft => {
  if (!d || typeof d !== 'object') return false
  const x = d as Record<string, unknown>
  if (x.kind === 'fuel') return typeof x.fuelId === 'string' && !!fuelById(x.fuelId) && typeof x.quantity === 'number' && Number.isFinite(x.quantity) && x.quantity > 0 && ['Sm3', 'L', 't', 'kg'].includes(x.unit as string) && typeof x.sourceLine === 'string'
  if (x.kind === 'precursor') return typeof x.sourceLine === 'string' && typeof x.see === 'number' && Number.isFinite(x.see) && x.see >= 0 && (x.tonnes === undefined || (typeof x.tonnes === 'number' && Number.isFinite(x.tonnes) && x.tonnes > 0))
  return false
}

// The model only drafts; every draft must also point to a line that is really in the text.
export async function extract(text: string): Promise<AssistReply<Draft[]>> {
  const r = await post<{ drafts: unknown[] }>({ mode: 'extract', text })
  if (r && Array.isArray(r.drafts)) {
    // The model only finds the line; the number is read from that line by code, in Turkish or English format.
    const lines = new Set(text.split(/\r?\n/).map(line => line.trim()).filter(Boolean))
    const valid = r.drafts
      .filter(isDraft)
      .filter((d) => lines.has(d.sourceLine.trim()))
      .map(reconcileDraft)
      .filter((d): d is Draft => d !== null)
    if (valid.length) return { ok: true, data: valid, usedModel: true }
  }
  return { ok: true, data: ruleParse(text), usedModel: false }
}

/** Rounds every number in a value so the model quotes 3.484, not 3.48398172. */
export function roundDeep(v: unknown, dp = 3): unknown {
  if (typeof v === 'number') return Number.isFinite(v) ? Math.round(v * 10 ** dp) / 10 ** dp : v
  if (Array.isArray(v)) return v.map((x) => roundDeep(x, dp))
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, roundDeep(x, dp)]))
  return v
}

export async function explain(question: string, facts: string, breakdown: unknown, lang: string): Promise<AssistReply<string>> {
  const r = await post<{ answer: string }>({ mode: 'explain', question, facts, breakdown: JSON.parse(JSON.stringify(roundDeep(breakdown)).replaceAll('"seeUsed"', '"co2PerTonneOfMaterial"')), lang })
  if (r && typeof r.answer === 'string' && r.answer.trim()) return { ok: true, data: r.answer.trim(), usedModel: true }
  return { ok: true, data: facts, usedModel: false }
}
