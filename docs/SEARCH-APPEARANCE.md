# Function-first search appearance

Search copy leads with what the page lets the visitor do. Price, ad-free use,
privacy and project support remain truthful supplementary information; existing
privacy notices, payment/identifier limitations and storage controls are unchanged.
There is no keyword stuffing, fabricated rating/date or new crawl/index restriction.

## Copy ownership

- `calculator/src/lib/seo.ts`: localized title, H1 parts and visible introductory
  description. This is intentionally separate from `calculator-text.ts` document
  names, print defaults and calculation/editor/export controls.
- `barcode/src/lib/search-copy.ts` and `barcode-seo.ts`: action-first image creation
  copy; QR, EAN-13 and GiroCode have specific descriptions. Other formats combine
  a generation/download lead with existing format-specific use guidance. Full
  definitions and references remain in the format guide. No GTIN/ISBN issuance,
  postage, valid tickets or payment execution is promised.
- `company/src/components/CompanyPage.astro` and `company-copy.json`: user-oriented
  home heading, category introduction and site-level description in four languages.
  Random spotlights, compact cards, feedback and support placement are unchanged.
- `company/src/lib/tool-guides.json` and `guide-copy.json`: descriptive guide headings;
  earlier poetic titles remain as translated taglines. Tool pages focus on use;
  guides explain configuration, examples and limitations.
- `shared/seo.ts`: targeted Clock and Metronome search/intro improvements. Existing
  function-first copy for Timer/Pomodoro/intervals, Stopwatch, Breathe, Relax and
  Lava remains unchanged.
- JackTools `src/layouts/Layout.astro`: the same ` · JackTools.Net` suffix in document
  and Open Graph titles. NullTopic has its own identity and was not changed.

All affected copy supports German, English, Spanish and French. Calculator print
output and arithmetic, barcode encoding/scanning/API requests, routing, canonical,
hreflang, schema offers and account requirements are not changed.

## Verification and release

Build the affected frontends through their normal build commands. Brand suffixes
changed in all twelve JackTools frontends, so their ZIPs are rebuilt too. Existing
IndexNow manifests are generated offline and packaged as usual. No URL submission,
mail, external account action or production deployment is part of these checks.

```sh
npm --prefix calculator test
npm --prefix barcode test
python3 scripts/check-function-first.py
python3 scripts/package-dist.py company timer clock stopwatch calculator metronome breathe relax lava barcode sound games
python3 company/scripts/check-discovery.py
python3 scripts/check-indexnow-builds.py company timer clock stopwatch calculator metronome breathe relax lava barcode sound games
```

Browser regressions cover localized titles/descriptions, visible headings/leads,
JSON-LD consistency, print output and existing functionality. External requests
are blocked in the targeted suites. Barcode static tests distinguish its own
switch/icon controls from the existing shared support dialog's native opt-out
checkbox and plain-text Continue button; the support UI itself is unchanged.

## Evaluate after deployment

Record the deployment date and retain a Search Console export for the preceding
period. Compare clicks and CTR by **page and query**, with similar positions,
countries/devices and search types; do not judge only the domain-wide average.
A rewrite is not a controlled A/B test and is no guarantee of higher CTR/rankings.
Google can rewrite titles/snippets from visible page content and needs to recrawl
changes. Existing IndexNow submissions concern participating engines, not Google.
No fixed indexing deadline or expected percentage increase is asserted.
