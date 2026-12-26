import type { Lang } from '../engine/model'
import type { Year } from '../engine/factors'
import { fmt } from './format'

// A steel rule: your figure runs along it as a bar (own process + materials bought);
// the EU defaults for each year sit above it as brass markers.
export function Gauge({ lang, own, prec, defaults, year }: { lang: Lang; own: number; prec: number; defaults: Record<Year, number | null>; year: Year }) {
  const total = own + prec
  const vals = [total, ...Object.values(defaults).filter((v): v is number => v !== null)]
  const max = Math.max(1, Math.ceil((Math.max(...vals) * 1.08) / 0.5) * 0.5)
  const W = 640, L = 16, R = 16, inner = W - L - R
  const X = (v: number) => L + (v / max) * inner
  const ticks = Array.from({ length: Math.round(max / 0.1) + 1 }, (_, i) => i / 10)
  const sel = defaults[year]
  return (
    <svg viewBox={`0 0 ${W} 132`} className="w-full" role="img" aria-label={lang === 'tr' ? `Sizin rakamınız ${fmt(lang, total, 2)}, AB varsayılanı ${fmt(lang, sel, 2)} t CO2/t` : `Your figure ${fmt(lang, total, 2)} against EU default ${fmt(lang, sel, 2)} t CO2 per tonne`}>
      <defs>
        <pattern id="gap-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="6" stroke="var(--color-dflt)" strokeWidth="1.5" opacity="0.5" />
        </pattern>
      </defs>
      {(Object.entries(defaults) as [string, number | null][]).map(([y, v]) =>
        v === null ? null : (
          <g key={y} className="marker-in" style={{ ['--from' as string]: '0px' }}>
            <line x1={X(v)} x2={X(v)} y1={30} y2={92} stroke="var(--color-dflt)" strokeWidth={Number(y) === year ? 2 : 1} strokeDasharray={Number(y) === year ? undefined : '3 3'} />
            <path d={`M${X(v) - 6} 22 L${X(v) + 6} 22 L${X(v)} 30 Z`} fill="var(--color-dflt)" opacity={Number(y) === year ? 1 : 0.45} />
            <text x={X(v)} y={14} textAnchor="middle" fontSize="11" fontWeight={Number(y) === year ? 700 : 400} fill="var(--color-dflt)" className="num">
              {y}
            </text>
          </g>
        ),
      )}
      {sel !== null && sel > total && <rect x={X(total)} y={48} width={X(sel) - X(total)} height={28} fill="url(#gap-hatch)" />}
      <g className="marker-in">
        <rect x={X(0)} y={48} width={Math.max(0, X(own) - X(0))} height={28} rx="3" fill="var(--color-ink)" />
        <rect x={X(own)} y={48} width={Math.max(0, X(total) - X(own))} height={28} fill="var(--color-own)" />
        <text x={X(total) - 6} y={67} textAnchor="end" fontSize="13" fontWeight="700" fill="white" className="num">
          {fmt(lang, total, 2)}
        </text>
      </g>
      <line x1={L} x2={W - R} y1={92} y2={92} stroke="var(--color-ink)" strokeWidth="1.25" />
      {ticks.map((v) => {
        const major = Math.round(v * 10) % 5 === 0
        const half = false
        return (
          <g key={v}>
            <line x1={X(v)} x2={X(v)} y1={92} y2={major ? 104 : half ? 100 : 97} stroke="var(--color-ink)" strokeWidth={major ? 1.25 : 0.75} />
            {major && (
              <text x={X(v)} y={120} textAnchor="middle" fontSize="11" fill="var(--color-graphite)" className="num">
                {fmt(lang, v, 1)}
              </text>
            )}
          </g>
        )
      })}
    </svg>
  )
}
