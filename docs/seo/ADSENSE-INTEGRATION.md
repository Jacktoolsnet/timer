# Standard AdSense integration

All 13 Astro frontends use the unmodified official asynchronous Google AdSense
script in the head of public content pages:

```html
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-5182500947872057" crossorigin="anonymous"></script>
```

Astro's `is:inline` directive preserves this literal HTML; it is not emitted.
The script is emitted in production builds, not development. Legal/license and
administrative pages remain untagged; NullTopic tags only its four public reader
routes, and Clock receiver/pairing views remain excluded. There is no user-agent
or crawler detection and no different ad implementation for bots.

Removed: manual units and slot IDs, custom placement wrappers/labels, visibility
observers and timeouts, responsive unit switching, TCF polling/adapters, ad-consent
storage, dynamic tag injection and ad refresh/restore code. Google alone handles
its published consent message and account-managed advertising. Local appearance
preferences and NullTopic's separate age/terms acknowledgement are not ad consent
and do not control the Google tag.

`ads.txt`, publisher verification metadata and truthful privacy disclosures remain.
The temporary noindex Company `/adsense-diagnostic.html` is unchanged. The source
regression test is `node --test scripts/adsense-standard.test.mjs`; built output is
validated by `python3 scripts/check-standard-adsense.py`. Browser tests must block
all external traffic; never generate real ad impressions or accept live consent.

## Account-side requirements

Publish the correct Google-certified CMP message, complete privacy information,
and verify revocation access on each live site. These are not established by a
successful build. NullTopic's message was a draft in the supplied account screenshot;
its production use still requires publication and privacy/launch review. Account
settings are not changed by this code. In particular, do not enable Auto ads over
gameplay, private workspaces or sensitive reading views without reviewing/excluding
those URLs in AdSense. With Auto ads off and no manual units, no ad slots are
requested by application code. The bootstrap still contacts Google.

This cleanup is not an AdSense approval guarantee, nor evidence that a specific
bot or CSS rule caused earlier rejections.

Sources: [Google code placement](https://support.google.com/adsense/answer/9274019),
[Google message setup](https://support.google.com/adsense/answer/10960768),
[Google message testing](https://support.google.com/adsense/answer/10924669).
