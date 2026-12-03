# AdSense in den Tools (aktualisiert: 3. Dezember 2026)

Timer (Countdown/Pomodoro/Intervall), Uhr, Stoppuhr, Breathe, Relax,
Taschenrechner, Lava, Metronom und Sound verwenden den gemeinsamen
`shared/AdBanner.astro`: Publisher `ca-pub-5182500947872057`, Slot `4560273012`.
Das Format `horizontal` ist eine von Google unterstützte Anpassung des
responsiven Slots; auf Mobilgeräten bleibt die Darstellung responsiv.

Der Werbeplatz steht zwischen Toolansicht und Einstellungen, beim Taschenrechner
und Sound unter dem Arbeitsbereich (Einstellungen sind dort Dialoge/Overlays).
Er liegt nicht in Formularen, Dialogen oder den eigentlichen Bedienflächen.
In der Fokusansicht bleibt der Werbeplatz im Seitenfluss erreichbar; bei Bedarf
kann unter die Vollbild-Toolansicht gescrollt werden. Nur Druck blendet den Platz
aus. Keine zusätzlichen Anzeigenanforderungen beim Fokuswechsel.
Rechts-/Nutzungshinweisseiten und Fehlerseiten enthalten keinen Werbeplatz.
SceneScript erhält keinen neuen Werbeplatz. Company verwendet denselben Banner.
Games und NullTopic nutzen denselben Statusbeobachter, behalten aber ihre
zusätzlichen TCF-/Besucher-/Produktionssperren und bestehenden Platzierungen.

`shared/AdvertisingPrivacy.astro` ergänzt die Datenschutzseiten in Deutsch und
Englisch. Anzeigenfreie Versprechen in Dialogen, FAQs und Toolbeschreibungen
wurden entfernt. Die optionalen lokalen Einstellungen sind weiterhin unabhängig
von der Werbeeinwilligung; ihr Löschen ist kein Widerruf gegenüber Google.

## Vor Veröffentlichung prüfen

- Die bereits im AdSense-Konto veröffentlichten EU- und US-Nachrichten müssen
  auch auf den jeweiligen Tool-Subdomains tatsächlich erscheinen. Die lokale
  Codeänderung kann den Kontostatus und die regionale Auslieferung nicht prüfen.
- In der Google-Nachricht die Datenschutzerklärung richtig zuordnen; bei einer
  gemeinsamen Domain-Nachricht ggf. einen zentralen Hinweis auf die einzelnen
  Tool-Datenschutzerklärungen bereitstellen. Tatsächliche Werbepartner und
  Einstellungen mit den Hinweisen abgleichen; keine rechtliche Freigabe.
- Zustimmung, Ablehnung und erneutes Öffnen/Widerruf für die Subdomains testen.
  Lokaler „Einstellungen löschen“-Button ersetzt die Google-Links nicht.
- Auto Ads im Konto prüfen: Für die bewusst platzierten Slots und eine
  vorhersehbare Platzierung automatische zusätzliche/Overlay-Anzeigen deaktivieren.
  Der Fokuswechsel versteckt geladene Anzeigen nicht mehr.
- Hosting-Header dürfen Google-Nachrichten nicht blockieren (CSP, Referrer-Policy).
- Keine echten Anzeigen bei Entwicklung/Tests anklicken oder künstliche
  Impressionen erzeugen. Die automatisierten Tests blockieren externe Anfragen.

## Lokale Prüfung

Alle neun Projekte bauen, dann in `timer` mit Node 24:
`npm run test:e2e -- --config playwright.ads.config.ts`.
Die Testserver nutzen Ports 4380–4388; Desktop und Mobilgerät, vier Sprachen,
Platzierung vor Einstellungen, Fokuswechsel und Datenschutzseiten werden geprüft.
Google-/Werbeauslieferung wird nicht live getestet.

Quellen:
- https://support.google.com/adsense/answer/9183460?hl=de
- https://support.google.com/adsense/answer/10960768?hl=de
- https://support.google.com/adsense/answer/10960771?hl=de

## Gemeinsame Statuslogik (3. Dezember 2026)

`shared/ad-status.ts` beobachtet ausschließlich Googles `data-ad-status`:

- Kein/noch unbekannter Status: `pending`, normaler Seitenfluss ohne Clipping.
- `filled`: Anzeige und lokalisierte Beschriftung sichtbar.
- `unfilled`: `empty`, der Platz wird eingeklappt.
- `unfill-optimized`: `optimized`, Googles mögliche Ersatzinhalte bleiben sichtbar,
  ohne sie fälschlich als gefüllte Werbeanzeige zu beschriften.

Keine Ein-Pixel-Höhenbegrenzung, Transparenz, künstlich versteckte Ladeplätze oder
zeitgesteuerte No-fill-Annahme. Die Standardbanner reservieren mindestens 100 px
für das Laden; die Höhe ist nach oben nicht begrenzt. Ohne Googles No-fill-Signal
kann daher Leerraum bleiben (z. B. Adblocker, langsame Antwort, ausstehende CMP).
Eine späte Antwort wird weiterhin übernommen; der Beobachter fordert selbst
niemals Anzeigen an. Fokus-, Resize- und Statuswechsel erzeugen keinen Refresh.
Games/NullTopic dürfen Plätze zusätzlich bei fehlender oder widerrufener Freigabe
sperren; diese Schutzmechanismen wurden nicht durch Statussignale ersetzt.

Tests verwenden ausschließlich abgefangene Google-Anfragen und synthetische
Statussignale, einschließlich 600 px Ladehöhe, langer Ladefrist, No-fill,
optimierter Ersatzinhalte, später Füllung, Fokuswechsel und Einwilligungswiderruf.
Die tatsächliche Auslieferung und regionale Google-CMP sind separat live zu prüfen.

Quellen:
- https://support.google.com/adsense/answer/10762946?hl=de
- https://support.google.com/adsense/answer/9183362?hl=de
- https://support.google.com/adsense/answer/1354736?hl=de
