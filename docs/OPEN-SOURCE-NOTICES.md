# Open-source notices

Every Astro site (Company, Timer, Clock, Metronome, Stopwatch, Breathe, Relax,
Calculator, SceneScript, Lava, Games and Sound) and NullTopic has four static
`/{de,en,fr,es}/licenses/` pages and footer access. Company also includes the
independent JackTools backend's package notices. NullTopic's inventory covers its
workspace dependencies, including its backend. These pages are informational,
not an assertion that all products, assets or uploaded files have one license.

## Build and update

`shared/license-inventory.ts` executes only during development/static prerender.
It reads package-lock.json and installed package metadata/notice files, not .env,
credentials, database state, private application files or remote services.
Run `npm ci` in the affected project before building. Missing required packages
or versions differing from the lockfile fail the build; unavailable optional
platform dependencies are excluded. The inventory includes development/build
packages and does not claim that all these packages are shipped to browsers.
Normal individual builds and the full build regenerate the HTML automatically.
No external license scanning service or new runtime request is involved.

Original LICENSE/LICENCE, COPYING, COPYRIGHT, NOTICE, AUTHORS and LICENSES-folder
texts are included without translation; complete license sections in READMEs are
also retained. Packages are deduplicated by name and version. Original public
`licenses/` and font-license files (including Clock stars and SceneScript fonts)
are embedded and remain directly downloadable. Own/generated background artwork
is not arbitrarily assigned a third-party license.

Some publishers omit license files from their npm distributions. Supplemental
upstream snapshots are in `shared/license-notices/`, with original source URL and
SHA-256 in `sources.json`. `packages.json` explicitly pins the reviewed package
versions using those snapshots. Builds never fetch updates from those URLs.
The sharp-libvips build-time binaries include the wrapper's Apache text and the
GNU LGPL/GPL texts separately; the wrapper's license is not substituted for the
binary library's declared LGPL license.

## Publisher omissions and review limits

Do not invent copyright holders, change original notices, or silently treat a
missing license file as public domain. The UI explicitly flags packages whose
npm archive supplies no full original text and for which no upstream snapshot
has been added. Currently these include `am-i-vibing`, `piccolore`,
`process-ancestry` and, in NullTopic, `@epic-web/invariant` and `abstract-logging`.
Their declared license and project link remain visible. Review upstream rights
and notices before redistributing those packages themselves. A license name or
link alone is not represented as a complete notice.

On upgrades, check new/changed licenses and any missing-notice warnings manually;
add version-specific supplemental notices with source and checksum where needed.
Review bundled/vendored code and new fonts, audio, models and datasets separately.
This inventory is not a legal compliance certification or a source-offer service.

## Verification

- `node --experimental-strip-types --test scripts/license-inventory.test.ts`
- Build the sites, then `python3 scripts/check-license-pages.py`.
- Browser tests: `cd clock && npm run test:e2e -- tests/licenses.spec.ts`.
- Backend package notices are also published by Company. The backend now builds
  its own four-language static notices under public/ and links them from its status
  page. See backend/README.md; no runtime metadata scan or database is needed.
