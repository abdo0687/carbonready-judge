import type { Lang, Project } from '../engine/model'
import { compute } from '../engine/compute'
import { findGood, ORIGINS } from '../engine/defaults'
import { fuelById, type Year } from '../engine/factors'
import { fuelEmissions } from '../engine/compute'
import { t } from './i18n'
import { fmt, fmtInt } from './format'

export const SOURCES = [
  ['Implementing Regulation (EU) 2025/2621, default values, corrected by (EU) 2026/1740', 'https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=OJ:L_202502621'],
  ['Implementing Regulation (EU) 2025/2547, calculation methods and standard factors', 'https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=OJ:L_202502547'],
  ['European Commission, CBAM Guidance No. 3', 'https://taxation-customs.ec.europa.eu/carbon-border-adjustment-mechanism/cbam-legislation-and-guidance_en'],
]

export function toCsv(project: Project, year: Year): string {
  const r = compute(project, year)
  const rows = [['installation', 'period_start', 'period_end', 'cn_code', 'product', 'output_t', 'see_own_tco2_per_t', 'see_precursors_tco2_per_t', 'see_total_tco2_per_t', `eu_default_tr_${year}`, 'gap_tco2_per_t', 'status']]
  for (const p of r.products)
    rows.push([project.installation.name, project.installation.periodStart, project.installation.periodEnd, p.cn, p.label, String(p.outputT), p.totalSEE === null ? '' : p.ownSEE.toFixed(4), p.precursorSEE?.toFixed(4) ?? '', p.totalSEE?.toFixed(4) ?? '', p.defaultForYear?.toFixed(3) ?? '', p.gapPerT?.toFixed(4) ?? '', p.totalSEE === null ? 'incomplete, not verified' : 'estimate, not verified'])
  return rows.map(row => row.map((c, col) => {
    // Spreadsheet programs execute formula prefixes in untrusted text cells.
    const safe = [0, 1, 2, 3, 4, 11].includes(col) && /^[\s]*[=+@-]/.test(c) ? "'" + c : c
    return /[",;\r\n]/.test(safe) ? '"' + safe.replace(/"/g, '""') + '"' : safe
  }).join(',')).join('\n')
}

export function downloadCsv(project: Project, year: Year) {
  const blob = new Blob(['\ufeff' + toCsv(project, year)], { type: 'text/csv;charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `carbonready-${year}.csv`
  a.click()
  URL.revokeObjectURL(a.href)
}

export function DataSheet({ lang, project, year, onClose, preview = false }: { lang: Lang; project: Project; year: Year; onClose: () => void; preview?: boolean }) {
  const r = compute(project, year)
  const today = new Date().toISOString().slice(0, 10)
  const originName = (c: string) => ORIGINS.find((o) => o.code === c)?.en ?? c
  return (
    <div className="space-y-6">
      {!preview && <div className="no-print flex flex-wrap items-center gap-3">
        <button type="button" className="btn btn-primary" onClick={() => window.print()}>
          {t(lang, 'print')}
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => downloadCsv(project, year)}>
          {t(lang, 'csv')}
        </button>
        <button type="button" className="btn btn-quiet" onClick={onClose}>
          {t(lang, 'back')}
        </button>
        <span className="text-sm text-graphite">{t(lang, 'sheetLangNote')}</span>
      </div>}
      {(preview ? r.products.slice(0, 1) : r.products).map((p) => (
        <article key={p.id} className="sheet relative rounded-lg border border-rule bg-white p-8 text-[13px] leading-relaxed shadow-sm">
          <div className="mb-4 inline-block rotate-[-2deg] sm:absolute sm:right-8 sm:top-8 sm:mb-0 sm:rotate-[-4deg] rounded border-2 border-dflt px-3 py-1 text-xs font-bold text-dflt">{p.totalSEE === null ? 'Incomplete estimate — do not use' : 'Estimate, not yet verified'}</div>
          <p className="text-xs text-graphite">Supplier emissions data sheet · prepared with CarbonReady on {today}</p>
          <h2 className="mt-1 text-2xl font-bold">{project.installation.name || 'Installation'}</h2>
          <p className="text-graphite">
            {project.installation.city}, Türkiye · reporting period {project.installation.periodStart} to {project.installation.periodEnd}
          </p>
          <dl className="mt-6 grid grid-cols-2 gap-x-8 gap-y-2 sm:grid-cols-4">
            <div><dt className="text-xs text-graphite">CN code</dt><dd className="num font-semibold">{p.cn}</dd></div>
            <div className="col-span-1 sm:col-span-3"><dt className="text-xs text-graphite">Good</dt><dd>{p.label}. {findGood('TR', p.cn)?.desc}</dd></div>
            <div><dt className="text-xs text-graphite">Saleable output</dt><dd className="num font-semibold">{fmtInt('en', p.outputT)} t</dd></div>
            <div><dt className="text-xs text-graphite">Specific direct embedded emissions</dt><dd className="num text-xl font-bold">{fmt('en', p.totalSEE, 3)} t CO2e / t</dd></div>
            <div><dt className="text-xs text-graphite">of which own process</dt><dd className="num">{fmt('en', p.ownSEE, 3)}</dd></div>
            <div><dt className="text-xs text-graphite">of which precursors</dt><dd className="num">{fmt('en', p.precursorSEE, 3)}</dd></div>
            <div><dt className="text-xs text-graphite">EU default for Türkiye, {year}, mark-up included</dt><dd className="num">{fmt('en', p.defaultForYear, 3)}</dd></div>
            <div><dt className="text-xs text-graphite">Indirect emissions</dt><dd>Not applicable to this good</dd></div>
          </dl>
          <h3 className="mt-6 font-semibold">Precursors</h3>
          <table className="mt-2 w-full border-collapse">
            <thead><tr className="border-b border-rule text-left text-xs text-graphite"><th className="py-1">CN</th><th>Material</th><th>Origin</th><th className="text-right">t used</th><th className="pr-4 text-right">SEE used</th><th>Basis</th></tr></thead>
            <tbody>
              {p.precursors.map((m) => (
                <tr key={m.id} className="border-b border-rule/60">
                  <td className="num py-1">{m.cn}</td><td>{m.label}</td><td>{originName(m.origin)}</td>
                  <td className="num text-right">{fmtInt('en', m.consumedT)}</td><td className="num pr-4 text-right">{fmt('en', m.seeUsed, 3)}</td>
                  <td>{m.basis === 'verified' ? 'Verified supplier value' : m.basis === 'eu-zero' ? 'EU origin, zero' : m.basis === 'default' ? `EU default, ${year}` : 'Missing'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <h3 className="mt-6 font-semibold">Site fuels and process emissions for the period</h3>
          <p>
            {project.fuels.map((f) => `${fuelById(f.fuelId)?.name.en} ${fmtInt('en', f.quantity)} ${f.unit} (${fmt('en', fuelEmissions(f).tCO2, 1)} t CO2)`).join('; ') || 'None'}
            {project.process.length ? `; other process emissions ${fmt('en', r.processT, 1)} t CO2` : ''}. Site total {fmt('en', r.installationT, 1)} t CO2, allocated {project.allocation === 'mass' ? 'by output mass' : 'by stated shares'}; this good {Math.round(p.share * 100)}%.
          </p>
          <h3 className="mt-6 font-semibold">Method</h3>
          <p>
            Combustion emissions = fuel quantity × NCV × emission factor × oxidation factor, using standard factors (Regulation (EU) 2025/2547, Annex, equations 5 and 6). Specific embedded emissions = attributed emissions ÷ saleable output + Σ (precursor tonnes ÷ output × precursor SEE) (CBAM Guidance No. 3, equation 62). Precursor values are verified supplier data where marked, otherwise EU default values for the country of origin with the {Math.round(r.markup * 100)}% mark-up for {year}. This sheet has not been checked by an accredited verifier.
          </p>
          <h3 className="mt-4 font-semibold">Sources</h3>
          <ul className="list-disc pl-5 text-xs">
            {SOURCES.map(([n, u]) => (
              <li key={u}>{n}: {u}</li>
            ))}
          </ul>
        </article>
      ))}
    </div>
  )
}
