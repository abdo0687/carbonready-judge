// Rule-based reader for common bill and certificate wording, used when no model is
// connected and as a check on the model's output. Returns drafts only.

export interface FuelDraft {
  kind: 'fuel'
  fuelId: string
  quantity: number
  unit: 'Sm3' | 'L' | 't' | 'kg'
  period?: string
  sourceLine: string
}

export interface PrecursorDraft {
  kind: 'precursor'
  cn?: string
  tonnes?: number
  see?: number
  verified?: boolean
  sourceLine: string
}

export type Draft = FuelDraft | PrecursorDraft

// Accepts Turkish (1.234.567,89) and English (1,234,567.89) number styles.
export function parseNumber(s: string, decimalThree = false): number | null {
  const m = s.trim().match(/^[0-9][0-9.,\s]*$/)
  if (!m) return null
  let x = s.replace(/\s/g, '')
  const lastComma = x.lastIndexOf(',')
  const lastDot = x.lastIndexOf('.')
  if (lastComma > -1 && lastDot > -1) {
    if (lastComma > lastDot) x = x.replace(/\./g, '').replace(',', '.')
    else x = x.replace(/,/g, '')
  } else if (lastComma > -1) {
    const dec = x.length - lastComma - 1
    x = dec === 3 && (!decimalThree || x.split(',').length > 2) ? x.replace(/,/g, '') : x.replace(',', '.')
  } else if (lastDot > -1) {
    const groups = x.split('.')
    if (groups.length > 2 || (groups.length === 2 && groups[1].length === 3 && !decimalThree)) x = x.replace(/\./g, '')
  }
  const n = Number(x)
  return Number.isFinite(n) ? n : null
}

const NUM = '([0-9][0-9.,]*)'

export function ruleParse(text: string): Draft[] {
  const drafts: Draft[] = []
  const lines = text.split(/\r?\n/)
  const period = text.match(/(?:Dönem|Period|Fatura Dönemi)\s*:?\s*([^\n]{3,30})/i)?.[1]?.trim()
  for (const raw of lines) {
    const line = raw.trim()
    if (!line) continue
    if (/kwh|tl\/|birim fiyat|unit price|tutar|amount|endeks|index|katsay/i.test(line)) continue
    const gas = line.match(new RegExp(`(?:Sm3|Sm³|m3|m³)\\)?\\s*:?\\s*${NUM}`, 'i')) || line.match(new RegExp(`${NUM}\\s*(?:Sm3|Sm³)`, 'i'))
    if (gas && /(tüketim|consumption|miktar|quantity|doğal ?gaz|natural gas|sm3|sm³)/i.test(line)) {
      const q = parseNumber(gas[1])
      if (q) drafts.push({ kind: 'fuel', fuelId: 'natural_gas', quantity: q, unit: 'Sm3', period, sourceLine: line })
      continue
    }
    const diesel = line.match(new RegExp(`(?:motorin|diesel|gas ?oil)[^0-9]*${NUM}\\s*(?:lt|litre|liter|l)\\b`, 'i'))
    if (diesel) {
      const q = parseNumber(diesel[1])
      if (q) drafts.push({ kind: 'fuel', fuelId: 'diesel', quantity: q, unit: 'L', period, sourceLine: line })
      continue
    }
    const lpg = line.match(new RegExp(`lpg[^0-9]*${NUM}\\s*(kg|lt|litre|l)\\b`, 'i'))
    if (lpg) {
      const q = parseNumber(lpg[1])
      if (q) drafts.push({ kind: 'fuel', fuelId: 'lpg', quantity: q, unit: /kg/i.test(lpg[2]) ? 'kg' : 'L', period, sourceLine: line })
      continue
    }
    const see = line.match(new RegExp(`(?:embedded|specific|SEE|gömülü)[^0-9]*${NUM}\\s*t\\s*CO2`, 'i'))
    if (see) {
      const v = parseNumber(see[1], true)
      if (v !== null) drafts.push({ kind: 'precursor', see: v, verified: false, sourceLine: line })
    }
  }
  return drafts
}

// Numbers printed on a line, read with Turkish/English rules.
export function numbersIn(line: string, decimalThree = false): number[] {
  return (line.match(/(?<![\p{L}\d])[0-9][0-9.,]*[0-9](?![\p{L}\d])|(?<![\p{L}\d])[0-9](?![\p{L}\d])/gu) ?? []).map(n => parseNumber(n, decimalThree)).filter((n): n is number => n !== null)
}

const same = (a: number, b: number) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b))

// Keep a model draft only if its number is really on its source line. A model that misreads
// "52.340" as 52.34 is corrected to the value code reads from the line (52340).
export function reconcileDraft(d: Draft): Draft | null {
  const fix = (v: number | undefined, decimalThree = false): number | undefined | null => {
    const nums = numbersIn(d.sourceLine, decimalThree)
    if (v === undefined) return undefined
    const hit = nums.find((n) => same(n, v))
    if (hit !== undefined) return hit
    const scaled = nums.find((n) => same(n, v * 1000) || same(n, v / 1000))
    return scaled ?? null
  }
  if (d.kind === 'fuel') {
    const q = fix(d.quantity)
    return q == null || q <= 0 ? null : { ...d, quantity: q }
  }
  const see = fix(d.see, true)
  const tonnes = fix(d.tonnes)
  if (see === null || tonnes === null) return null
  return { ...d, see: see ?? undefined, tonnes: tonnes ?? undefined, verified: false }
}
