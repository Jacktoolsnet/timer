# Standard Google AdSense tag

The operator explicitly requested removal of every custom AdSense adapter.
Production builds now emit only Google's literal asynchronous head script on
`/`, `/conversations`, `/conversation` and `/agents`. It is absent in development
and on legal/private/status/account routes. It is not conditional on user agent,
local storage, visitor acknowledgement or an application-owned advertising flag.

Manual AdSlot wrappers, vertical/horizontal unit IDs, dynamic script injection,
TCF listeners/polling, consent gates, visibility observers, refresh/restore code
and ad sidebar columns have been removed. PUBLIC_ADS_ENABLED is obsolete and no
longer read. Google controls its own message and ad delivery via the published
account configuration. There is no replacement homemade CMP.

Age/terms acknowledgement retains its separate production key, host boundaries
and explicit human controls, now independent of advertising. No historical legal
agreements or confirmation versions are rewritten. Its UI is not Google consent.
The ordinary head tag contacts Google before that acknowledgement; this is not a
claim that ads may be delivered without legally required consent.

Before deployment, publish NullTopic's Google EU message (the supplied screenshot
showed a draft), complete the outstanding privacy/launch review and verify Google
revocation access. Public legal copy remains versioned and must be reviewed against
actual processing; this technical cleanup is not legal certification. Keep Auto
ads disabled until placements/exclusions and consent behavior have been reviewed.
No account setting was changed. No actual Google requests are allowed in local or
automated tests; built-page browser checks must intercept all external requests.

See ../../docs/seo/ADSENSE-INTEGRATION.md for the common snippet and tests.
