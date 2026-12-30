# Occasional support reminders

Company, all ten Astro tools (Barcode, Breathe, Calculator, Clock, Lava,
Metronome, Relax, Sound, Stopwatch and Timer), and Games use the same small
implementation in `shared/SupportReminder.astro` and `support-reminder*.ts`.
NullTopic is a separate application and is deliberately outside this tool change.
No sibling repositories, backend endpoints or legal copy are changed.

## Local state and consent

The feature operates only when that website's existing
`jacktools.<project>.storage-consent.v1` is `yes`. No extra permission is inferred
from a game age confirmation or another website. It listens to `storage-enabled`,
`preferences-cleared` and cross-tab `storage` events. Withdrawal/deleting local
preferences removes this feature's keys and closes its presentation.

`jacktools.<project>.support-reminder.v1` contains version, local calendar year,
visit count, last activity and the last threshold actually presented. A visit
starts on visible entry or after at least 30 minutes without recorded activity.
Reloads, navigation and tabs in an ongoing visit share the count. Genuine visible
interaction updates storage at most once per minute; background tabs, animation
frames, clock ticks and tool playback never renew activity themselves. As with
any throttled activity record, session boundaries have up to one minute of
granularity. No identifiers are exchanged between websites, devices or origins.

The latest unshown 100-visit threshold remains pending. There is no queue. A local
year change discards pending thresholds and resets the count on the next activity.
An opt-out stores only `{version:1,disabled:true}` and stops further counting. It
survives year changes; explicit deletion of local preferences also clears it.
No precise visit count or assertion about previous payments is shown to users.

Web Locks serialize updates and presentations between tabs. Browsers without
Web Locks use a short-lived, verified localStorage lease as a best-effort
fallback; contention defers the prompt. Failures/corruption never block the tool.
Invalid data starts fresh; unreliable storage disables this optional feature.

## Presentation

After eight quiet seconds, an eligible Company/tool page may show a native modal.
Legal/help/private pages, Clock receivers, fullscreen/focus views, active inputs,
other dialogs and running central tool actions defer presentation. Real
Stopwatch/Timer/Breathe controllers expose their busy state via
`shared/support-activity.ts`; the other tools reuse their existing playback,
recording, scanning and busy states. The reminder never starts/stops/resets a tool.
Keyboard shortcuts cannot leak through the native dialog. Continue receives initial
focus, Escape and the close icon dismiss, and focus returns natively. No countdown
or enforced waiting period. The theme, palette and font follow the website.

Games never opens an extra reminder dialog. A due milestone uses the already
visible `GameResultSupport` area, with different copy and an optional opt-out.
The regular game-over support block alone does not consume any milestone. Active
play and other dialogs (including publication previews) defer the update. The two
existing game actions remain unchanged. The opt-out does not remove ordinary
footer/result support links. Every presentation is available in DE/EN/ES/FR.

Support links reuse `shared/SupportLink.astro`: no external script/widget/image,
no provider connection before a click, no prefetch or referrer, separate tab.
The existing legal notices are unchanged; review coverage of the additional
optional local visit state before release rather than silently amending legal copy.

## Checks

Use the repository's Node 24 installation, then:

```sh
node --experimental-strip-types --test scripts/support-reminder.test.ts scripts/support-links.test.mjs
# After building the twelve affected projects:
node --experimental-strip-types scripts/support-reminder-browser.mjs
```

Unit cases include thresholds, idle boundaries, session reuse, year changes,
opt-out, corrupt/future data, translations and shared integration. Browser cases
exercise built pages, permission/withdrawal, unavailable storage, lease fallback,
responsive localized dialogs, keyboard opt-out, running timers/stopwatches,
input/modal deferral, multiple tabs and Games result-only integration.
