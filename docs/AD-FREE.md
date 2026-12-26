# Werbefreier Betrieb — 26. Dezember 2026

Alle 13 Astro-Frontends im Repository sind werbefrei. Es gibt keine Google-
Werbeskripte, Publisher-Metadaten, Anzeigenplätze, CMP-Integration oder `ads.txt`.
AdSense-Diagnoseseite und gemeinsame Werbe-Datenschutzerklärung sind entfernt.
Datenschutz-, Nutzungs- und Einstellungstexte beschreiben weiterhin Hosting,
Kontofunktionen, optionale lokale Speicherung und freiwillige Bestenlisten.
Das Entfernen der Werbung ist keine allgemeine rechtliche Zertifizierung.

## Prüfen

```sh
node --test scripts/no-advertising.test.mjs
python3 -B -m unittest discover -s scripts -p 'test_package_dist.py'
# Nach Build und Verpackung aller 13 Frontends:
python3 scripts/check-no-advertising.py
# Neun statische Tool-Builds im echten Browser ohne externe Verbindungen:
cd timer && npx playwright test -c playwright.ad-free.config.ts
```

Der ZIP-Packer verweigert alte Builds, die noch `ads.txt` oder die Diagnose-Seite
enthalten. Vor dem Verpacken neu bauen. Sound und NullTopic gehören nicht zum
Standard-Gesamtbuild: separat bauen. `python3 scripts/package-dist.py nulltopic`
erstellt **nur** das statische Frontend-ZIP unter `nulltopic/frontend/dist/`;
das ersetzt weder NullTopics Backend-Build noch dessen Deployment-/Migrationsablauf.
Für die neuen Operator-Dokumentversionen muss ein späteres NullTopic-Deployment
Frontend und Backend auf denselben Repository-Stand bringen. Alte Nachweise werden
nicht geändert, Konten nicht automatisch bestätigt und Daten nicht zurückgesetzt.

## Wichtig beim Entpacken auf dem Server

ZIP-Entpacken überschreibt vorhandene Dateien, löscht aber keine alten Dateien.
Auf **jeder** Domain/Subdomain nach dem Upload zusätzlich entfernen:

- `/ads.txt`
- `/adsense-diagnostic.html` (frühere Company-Diagnose)
- gegebenenfalls alte, nicht mehr referenzierte JavaScript-Bundles; nie noch
  verwendete Assets anderer Releases oder Anwendungen löschen.

Anschließend CDN-/Hosting-Caches leeren und im privaten Browser prüfen, dass
`ads.txt`/Diagnose nicht mehr ausgeliefert werden und keine Google-Werbeanfragen
entstehen. Bereits früher im Browser gesetzte Drittanbieter-Cookies werden nicht
serverseitig entfernt. Dafür kann die betroffene Person Browserdaten löschen.
Es werden keine bestehenden Einwilligungen automatisch umgedeutet.

Historische NullTopic-Rechtsfassungen unter `nulltopic/docs/legal-archive/`
bleiben als unveränderliche Nachweise erhalten; sie sind keine aktuellen
Datenschutzhinweise und werden nicht als öffentliche Website gebaut.

## Optional support links

Every frontend footer uses `shared/SupportLink.astro`: a static, four-language
Buy Me a Coffee link with a local inline SVG, new tab, `noopener noreferrer`,
`no-referrer`, and prefetch disabled. On the JackTools sites the button replaces the former footer brand/tagline;
legal links and the credit line remain unchanged. NullTopic retains its own
identity and resource navigation. Company additionally explains voluntary
support in its motivation section. NullTopic translates its trusted English
footer literals through its own dictionaries. No remote widget, image, script,
preconnect, storage or click telemetry is added. Existing focus/fullscreen
footer hiding stays unchanged. Privacy notices explain the external destination.
Use `node --test scripts/support-links.test.mjs` and
`python3 scripts/check-support-builds.py` after all builds and ZIP packaging.
For a real-browser production check of all 13 frontends in four languages at
1440px and 320px, run `node scripts/support-browser.mjs` with Node 24 and the
Company Playwright/browser dependencies installed. It serves only local `dist`
files, aborts every external request and verifies hover/focus does not contact
Buy Me a Coffee. Screenshots are written under `/tmp`, not the repository.
