# CarbonReady

**Live demo:** https://carbonready.pages.dev (press "See the demo factory")

Embedded CO2 per product for Turkish steel and aluminium exporters, worked out with the EU CBAM method, so the EU buyer can use real data instead of the penalised default.

Built for GenHacks 2026 (Healthcare & Environmental track).

## Why

The definitive CBAM regime applies to covered imports from 1 January 2026; certificate surrender and purchase obligations follow the applicable EU rules, thresholds and free-allocation adjustment. When the producer gives no verified data, the importer must use the EU default value for the country of origin, plus a mark-up of 10% in 2026, 20% in 2027 and 30% from 2028. Most Turkish exporters are small processors (bolts, wire, profiles, sheet) who buy their metal. CarbonReady lets them work out their own figure per product and send their buyer a data sheet.

## What it does

1. **Products:** pick goods from the official Türkiye default value table (CN 72, 73, 76) and enter saleable output.
2. **Materials bought:** wire rod, coil, billet or ingot used per product, with origin and the supplier's figure if verified. EU-made precursors count as zero.
3. **Fuels:** natural gas, diesel, LPG and others in the unit on the bill, with the EU's standard factors.
4. **Results:** each product's figure next to the 2026, 2027 and 2028 defaults, the estimated gap for the reporting period in tonnes of CO2, and a printable data sheet plus CSV.
5. **Assistant:** reads a pasted or PDF gas bill or supplier certificate into draft fields the user confirms, and explains any result. The model never calculates; a rule-based reader and built-in explanations take over when no model is connected. Imported supplier figures are drafts, never marked verified automatically. Text sent to a connected AI service should be redacted first.

Around those steps:

- **Product check on the home page:** type a CN code, a 12-digit GTİP code or a Turkish word like *cıvata* and see the EU default for 2026 to 2028.
- **Checks before sending:** the results page lists anything missing and links to the step that fixes it.
- **Keep your work:** data stays in the browser; *Save a copy* downloads a file you can open later or on another computer. No account, no server storage.
- **Installable:** it installs like an app on a phone or laptop, and the calculator works offline. Only the assistant needs a connection.
- **English and Turkish** throughout; the data sheet stays in English for the EU buyer.

## Method

- Combustion: fuel quantity × NCV × emission factor × oxidation factor, with standard factors from Commission Implementing Regulation (EU) 2025/2547, Annex, equations 5 and 6 and table 1.
- Specific embedded emissions: SEE = attributed emissions ÷ saleable output + Σ (precursor tonnes ÷ output × precursor SEE), CBAM Guidance No. 3, equation 62.
- Indirect emissions are not counted for iron, steel and aluminium goods.
- Default values: Implementing Regulation (EU) 2025/2621, corrected by (EU) 2026/1740, from the Commission's informative default value file. `scripts/parse_dv.py` turns that file into `src/data/defaults.json`.

Results are prototype estimates, not a compliance certificate, actual emissions report, or certificate-cost estimate. Actual figures require verification by an accredited CBAM verifier. This app contains selected countries only; missing country/product defaults must be resolved using the official applicable table (including the Other countries and territories table where applicable). Do not misstate origin. Mass allocation is an estimate and must be checked against actual production-process attribution.

## Run it

```bash
npm ci
npm run dev      # http://localhost:5173
npm test         # engine, reader, checks and worker tests
npm run build    # static app in dist/, plus dist/_worker.js for Cloudflare Pages
```

The assistant calls Workers AI through `worker/_worker.js` when deployed on Cloudflare Pages with an AI binding named `AI`. Without it the app still works fully.

## Stack

React, TypeScript, Vite, Tailwind CSS, pdf.js, Vitest, Cloudflare Pages and Workers AI (`@cf/meta/llama-4-scout-17b-16e-instruct`). Built with help from Claude.

## Sources

- [Implementing Regulation (EU) 2025/2621](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=OJ:L_202502621): default values and mark-ups
- [Implementing Regulation (EU) 2025/2547](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=OJ:L_202502547): calculation methods and standard factors
- [CBAM legislation and guidance](https://taxation-customs.ec.europa.eu/carbon-border-adjustment-mechanism/cbam-legislation-and-guidance_en): Guidance No. 3 and the default value file
- [CBAM definitive regime](https://taxation-customs.ec.europa.eu/carbon-border-adjustment-mechanism/cbam-definitive-regime_en)

Default value data © European Union, reused under the Commission's reuse policy.

## Licence

MIT
