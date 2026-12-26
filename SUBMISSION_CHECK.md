# CarbonReady — submission qualification (2026-12-26)

Baseline private repo commit: `951e6583039bd6057f76f281034c2534a41dddd1`.

## Local qualification
- Reconstructed all 50 original tracked files from GitHub and verified each blob SHA.
- Baseline: 32/32 tests passed; production build passed.
- Candidate: 48/48 tests passed; production build passed; npm audit reported 0 known vulnerabilities.
- Local browser smoke: demo 2026 displayed 3.48 and 1.87 t CO2/t; 2028 switch; English data sheet and CSV download; invalid density withheld both estimates; process emission added; decimal entry 0.717; sample bill offline extraction; Turkish UI and reload persistence. No paid service was invoked.
- Live origin returned HTTP 200; independent live end-to-end browser test was not established here.

## Changes
Fails closed on incomplete/invalid fuel, material and allocation inputs; explicitly separates unverified supplier drafts and AI commentary from deterministic calculation; corrected 3-decimal supplier parsing; added project file validation and confirmation before replacing current project; safe spreadsheet text export; decimal-friendly numeric input; other direct process emissions input; bounded AI request body. Demo estimates unchanged. Results compare a reporting period, not automatically annual savings.

## Judge-facing checks
Before submitting:
1. Confirm the exact Devpost source link is readable by judges. The working repo is private. Use an authorized clean judge snapshot, not the private repository's full history, unless the organizer accepts another accessible artifact.
2. Verify the live demo and embedded YouTube video (3-minute limit) signed out; ensure the deployed demo corresponds to the reviewed source.
3. Healthcare & Environmental track, accurate synthetic-demo claims and disclosure of Claude / Workers AI. No certificate-cost estimate, verified compliance or real-world savings claimed.
4. Complete Devpost's final acceptance and submission yourself. Deadline Dec 26 22:00 UTC / Dec 27 01:00 Istanbul.

This prototype supports selected countries and goods; missing defaults are explicitly unresolved. Actual CBAM reporting requires the authoritative applicable defaults, process-specific allocation and accredited verification. Not a substitute for an accredited verifier.
