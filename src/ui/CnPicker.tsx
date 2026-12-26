import { useState } from 'react'
import { searchGoods, type DefaultGood } from '../engine/defaults'
import type { Lang } from '../engine/model'
import { t } from './i18n'

export function CnPicker({ lang, country = 'TR', onPick, placeholder }: { lang: Lang; country?: string; onPick: (g: DefaultGood) => void; placeholder?: string }) {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const results = searchGoods(country, q, 10)
  return (
    <div className="relative">
      <input
        value={q}
        placeholder={placeholder ?? t(lang, 'searchCn')}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onChange={(e) => {
          setQ(e.target.value)
          setOpen(true)
        }}
        aria-label={placeholder ?? t(lang, 'searchCn')}
      />
      {open && q.trim() && (
        <ul className="absolute z-20 mt-1 max-h-72 w-full overflow-auto rounded-md border border-rule bg-white shadow-lg" role="listbox">
          {results.length === 0 && <li className="p-3 text-sm text-graphite">–</li>}
          {results.map((g) => (
            <li key={g.cn}>
              <button
                type="button"
                className="flex w-full gap-3 px-3 py-2 text-left text-sm hover:bg-zinc-page"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onPick(g)
                  setQ('')
                  setOpen(false)
                }}
              >
                <span className="num condensed w-24 shrink-0 font-semibold">{g.cn}</span>
                <span className="line-clamp-2">{g.desc}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
