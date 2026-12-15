# PDF Receipt Spike (11.1)

Date: 2026-12-15 (re-baseline)
Owner: Mirna

## Question

How do we produce bilingual (AR/EN) payment receipts with correct Arabic shaping
and RTL layout, using the project's local IBM Plex Sans Arabic fonts?

## Options considered

| Option | Arabic shaping / RTL | Local font | New deps / infra | Result |
| --- | --- | --- | --- | --- |
| `@react-pdf/renderer` | Poor without HarfBuzz; Arabic joining/shaping is unreliable | Possible (woff/ttf) | npm dependency | Rejected |
| `pdfmake` | Poor for Arabic shaping/RTL | Possible (ttf/vfs) | npm dependency + font build step | Rejected |
| `pdf-lib` | No text shaping / layout engine | Possible | npm dependency | Rejected |
| Server-side Chromium/Playwright print | Correct (browser engine) | Yes | Heavy runtime dependency (browser binary), hosting impact | Fallback only if server PDF required |
| **HTML receipt + print stylesheet + browser "Save as PDF"** | Correct (browser engine) | Yes (already loaded) | None | **Chosen** |

## Decision

Use an **HTML receipt view** styled for print (`@media print`) and trigger the
browser print dialog (`window.print()` / user Save as PDF). This uses the same
local IBM Plex Sans Arabic fonts and browser layout engine, so Arabic shaping,
RTL, mixed AR/EN text, and numbers render correctly.

This matches the plan's pre-agreed fallback ("print-to-PDF HTML receipt") and
avoids a PDF library that would break Arabic.

## Implementation notes for 11.2

- Add a receipt route/view (e.g. `/payments/receipts/[id]/print`) that renders
  the receipt data (center name/logo placeholder, receipt number, date, student,
  payment amount/currency/rate/USD value, method, notes, void state).
- Use a dedicated print layout: A5/A4 friendly width, no admin nav, high-contrast
  text, `dir`/`lang` set correctly, bilingual labels where useful.
- Add `@media print` rules to hide navigation/actions and size the page.
- Provide a "Print / Save PDF" button that calls `window.print()`.
- Keep receipt numbering/display consistent with the ledger (payments only).
- Verify manually: Arabic-only, English-only, mixed AR/EN names, long notes,
  LBP/USD amounts, 375px screen (print still works), and Chrome/Edge print.

## Risks / follow-up

- "Save as PDF" depends on the user's browser print dialog (acceptable for the
  internal admin). If a one-click downloaded PDF file becomes required, revisit
  server-side Chromium print on the container fallback host (not Vercel
  serverless).
- The plan's cut list allows dropping bilingual PDF receipt in favor of print
  fallback; this spike confirms the fallback is the safest primary path.
