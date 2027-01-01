# IndexNow deployment notifications

## Scope and operation

The shared JackTools backend checks the **published** static frontend builds,
not the source repository and not local builds. Each registered host has its
own persistent public verification key and a generated `indexnow-manifest.json`.
Registry: `backend/src/indexnow-sites.json`. Keys are public ownership files,
not session credentials; do not generate new keys on each build.

Registered: Company, Timer, Clock, Metronome, Stopwatch, Breathe, Relax,
Calculator, Lava, Games, Barcode, Sound and NullTopic. The backend itself stays
`noindex` and is not submitted. MessageDrop is a separate neighboring repository,
not a managed frontend here.

No scripts, cookies, browser requests or tracking are added for visitors.
Only public canonical URLs are sent to `https://api.indexnow.org/indexnow`.
Search-engine acceptance (200/202) **does not prove crawling or indexing**.
IndexNow does not replace sitemaps or Search Console.

## Build and deploy

Every frontend's normal `npm run build` ends with the offline Python 3 standard
library script `scripts/generate-indexnow.py PROJECT`. Source builds require
this repository layout (including the registry); production hosting does not
need Python. The generator never calls a search engine. It writes:

- `{key}.txt`: copied from the frontend `public/` directory.
- `indexnow-manifest.json`: schema version 1, exact host, and URL/content hash/raw
  HTML hash entries. No wall-clock build timestamp or visitor data.

The manifest is generated **after** a successful Astro build (and after Company's
redirect generation). Packaging checks that a current manifest/key exist and
match the actual build, then includes both at the ZIP root. Usual upload/extract
workflow remains unchanged. Sound and NullTopic retain their existing separate
build/package commands; they are not silently added to the default full build.
Never extract a new release over obsolete pages without removing obsolete HTML:
removed URLs must actually return 404 or 410 before a deletion is notified.

The first successful online check of each host saves a baseline without sending
old URLs. Every later check diffs against the last acknowledged content. A
missing/invalid manifest or key never counts as site deletion and never erases
the baseline. Baselines live in PostgreSQL and survive process restarts.

## Change detection and safety

Fingerprints include static visible text, headings, language, description metadata,
link destinations and image alt text. Script/style/SVG/template/hidden content,
asset filenames and timestamps do not create false notifications on every build.
Pure CSS or JS-only changes without changed crawlable content are intentionally
not considered indexing changes. Product behavior changes should be reflected
in the visible product descriptions/guides as appropriate.

Only same-host canonical HTML without `noindex`, redirects or robots exclusion
is included. NullTopic deliberately includes only an explicit allowlist of public
static information/legal documents and the landing page. No posts, agents,
conversations, operator/moderator/account shells, query strings, API data or private
records are read or submitted; dynamic multilingual UI is not turned into invented
static URLs.

Before submitting added/updated pages, the backend fetches live HTML and checks
its exact SHA-256 against the deployed manifest (and rejects `X-Robots-Tag:
noindex`). This prevents partially extracted ZIPs from being acknowledged.
Removed URLs require an actual 404/410, not a redirect or server failure. A host
that rewrites/minifies HTML at delivery time must disable that rewriting for
these pages or adapt/verify the delivery fingerprint deliberately; mismatches
are visible as deployment errors, never silently accepted.

Requests have public-only pinned DNS, HTTPS certificate validation, no redirects,
no arbitrary caller-supplied hosts/URLs, response size limits and a 15-second
end-to-end timeout. Each host can notify at most 50 verified URLs per run, with
four concurrent verification requests; remaining changes wait for the next run.
A complete run has an 8-minute deadline inside a 15-minute database lease.
Multiple backend processes/manual clicks cannot run overlapping checks. A
60-second start cooldown also prevents repeated clicking.

Only accepted URL batches advance the baseline; errors retry on future checks.
429/503 responses respect Retry-After (default one hour; bounded one minute to
seven days). Accepted batches may be repeated after an exceptional database
failure immediately after sending; delivery is at-least-once, not exactly-once.
No stored `latest` result means the host has not been checked yet. A missing
manifest on a not-yet-deployed/unused host is an explicit error, not success.

## Backend and administration

Deploy the backend ZIP as well as the frontend ZIPs and restart the Node app.
Startup automatically applies additive migration `009_indexnow.sql`. Existing
records/migrations are untouched. No real `.env` or credentials are packaged.

Server-only authorization (disabled by default everywhere):

Run `node -p "require('node:os').hostname()"` **on the actual production server**
and configure the following in that server's environment, not the laptop:

```dotenv
NODE_ENV=production
PUBLIC_BASE_URL=https://backend.jacktools.net
INDEXNOW_ENABLED=true
INDEXNOW_SERVER_HOSTNAME=the-actual-production-machine-hostname
INDEXNOW_SCHEDULER_ENABLED=true
INDEXNOW_CRON=20 3 * * *
INDEXNOW_TIMEZONE=Europe/Berlin
INDEXNOW_CHECK_ON_START=true
```

Optional `INDEXNOW_PROJECTS=company,timer,...` restricts the registry to actually
hosted sites; omitted means all 13. Invalid names, cron/timezone and boolean
values fail startup explicitly. Existing `.env` values need not be overwritten.
All four conditions are required: production mode, production backend origin,
explicit enable flag and a matching **actual OS hostname**. Neither production
mode nor the enable flag alone is sufficient. Copying the production `.env` to a
differently named laptop stays blocked; missing/mismatched authorization fails
closed without disrupting other backend features. Local launch helpers additionally
force `INDEXNOW_ENABLED=false` and clear the hostname authorization. These guards
apply equally to startup, cron, the manual button and CLI. The disabled CLI rejects
before schema/database queries. Tests inject HTTP and never submit externally.

This is an operational safety guard, not a cryptographic identity/attestation:
anyone who deliberately changes the configured hostname to the laptop's actual
hostname (and supplies all other production settings) can authorize that machine.
Keep the authorization in the production hosting environment rather than copying
it around. Use a stable server hostname; a hosting/container hostname change
intentionally disables notifications until the operator updates the setting.

Protected UI: `/{de,en,es,fr}/admin/indexnow/`, linked on the existing admin overview.
Ordinary active admins and root can read/run it after any required password change.
Uses existing sessions, Origin checks and CSRF; the manual POST accepts only `{}`.
The UI polls during a running check and offers **Check now** and **Refresh status**.
It shows the latest per-host result, URLs actually reported in that check, errors,
pending count, last accepted notification and the next scheduled check. Baseline
and unchanged checks explicitly say nothing was submitted. Only the current
per-host state and latest overall run are stored, **not a run history**.

**Passenger/idle hosting:** an in-process scheduler cannot run while the Node
process is asleep or stopped. Keep the application running or configure the
hoster's scheduled task (not installed automatically):

```sh
# Same authorized production environment, including INDEXNOW_SERVER_HOSTNAME,
# INDEXNOW_SCHEDULER_ENABLED=false. Use the same DB/env as the web process.
/path/to/node /path/to/backend/dist/cli.js indexnow:check
```

Example host crontab: `20 3 * * * ...` (host timezone applies). The CLI loads the
backend `.env` as other existing commands do; do not put secrets in command
arguments or cron logs. Development CLI: `npm --prefix backend run indexnow:check`.
Failed/partial checks give nonzero exit status. Manual UI still works with the
internal scheduler disabled. The UI cannot know the next external cron time.

## Offline verification

```sh
python3 -m unittest discover -s scripts -p 'test_indexnow.py'
npm --prefix backend run check
npm --prefix backend test
COMPANY_TEST_PORT=48263 npm --prefix company run test:e2e -- '/(indexnow|certificates|admin)\.spec\.ts$' --workers=2
python3 scripts/check-indexnow-builds.py
```

The browser suite mocks the API and blocks external network requests. Backend
unit tests simulate durable state, API acceptance/rejection, unchanged/baseline,
restart/retries, incomplete uploads, deletions, batching, CSRF/authorization and
private-address rejection; they do not connect to a real application database.
