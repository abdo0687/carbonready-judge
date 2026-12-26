import { useState, type InputHTMLAttributes } from 'react'

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type' | 'inputMode'> & {
  value: number | null | undefined
  onValue: (value: number | null) => void
  blankZero?: boolean
}

/** Keep the in-progress decimal string, including a trailing comma/dot, while entering a number. */
export function NumberInput({ value, onValue, blankZero = false, onBlur, onFocus, ...props }: Props) {
  const [draft, setDraft] = useState<string | null>(null)
  const display = value == null || (blankZero && value === 0) ? '' : String(value)
  const parse = (text: string) => /^-?(?:\d+(?:[.,]\d*)?|[.,]\d+)$/.test(text) ? Number(text.replace(',', '.')) : NaN
  const invalid = draft !== null && draft !== '' && !Number.isFinite(parse(draft))
  return <input {...props} type="text" inputMode="decimal" value={draft ?? display} aria-invalid={invalid || undefined}
    onFocus={(e) => { setDraft(display); onFocus?.(e) }}
    onChange={(e) => {
      const text = e.target.value
      setDraft(text)
      if (text === '') onValue(null)
      else { const n = parse(text); if (Number.isFinite(n)) onValue(n) }
    }}
    onBlur={(e) => { setDraft(null); onBlur?.(e) }} />
}
