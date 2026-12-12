# Build und Upload-Archive

VS Code → **Ausführen und Debuggen → Build: Alle Seiten** baut alle zehn Projekte
nacheinander über `scripts/build-all.mjs`. Nur nach erfolgreichen Builds erzeugt `scripts/package-dist.py`
für jedes Projekt ein ZIP direkt im jeweiligen `dist/`-Ordner, zum Beispiel
`metronome/dist/metronome-deploy.zip` oder `company/dist/company-deploy.zip`.

Voraussetzungen: Node.js >=24.17.0, installierte Projektabhängigkeiten und Python 3
(`python3`). Keine zusätzlichen Python-Pakete und kein ZIP-Programm nötig.
Einzelne „Build: …“-Einträge bleiben unverändert.

## Auf den Server übertragen

Das passende ZIP hochladen und **im Document Root der Domain/Subdomain entpacken**.
Die Dateien liegen direkt auf Archivebene, ohne Projekt- oder `dist/`-Unterordner.
Nach dem Entpacken kann das ZIP vom Server gelöscht werden.

Enthalten ist der komplette statische Build, einschließlich versteckter Dateien
wie Companys `.htaccess`, Sprachverzeichnissen, Assets, `robots.txt` und
`sitemap.xml`. Dateien außerhalb von `dist/` werden nicht hinzugefügt; symbolische
Links werden abgelehnt. Das Archiv packt sich nicht selbst ein und wird beim
erneuten Verpacken atomar ersetzt. Andere ZIP-Dateien aus dem eigentlichen Build
bleiben als normale Assets enthalten.

DNS, HTTPS, Nginx/Plesk-Einstellungen und das Entfernen alter Serverdateien werden
nicht automatisiert. Companys zusätzliche Nginx-Regeln unter `company/hosting/`
sind Serverkonfiguration, kein Inhalt für den Document Root. Es wird nichts
hochgeladen oder veröffentlicht.

## Vorhandene Builds erneut verpacken

```sh
python3 scripts/package-dist.py             # alle Projekte
python3 scripts/package-dist.py metronome   # nur Metronom
```

Dabei wird nicht neu gebaut. Tests für den Packer:

```sh
python3 -B -m unittest discover -s scripts -p 'test_package_dist.py'
```

## Fortschritt und Abschluss

Der Gesamtbuild läuft in VS Code als eigener Node-Prozess statt als dauerhaft
offene Debug-Terminal-Sitzung. Die Ausgabe bleibt als Protokoll im Terminal stehen;
der Build-Prozess und seine Debug-Sitzung können regulär enden.

- `[1/11] START Build: company` und danach `OK` zeigen den aktuellen Schritt.
- Bei 15 Sekunden ohne Ausgabe erscheint `[AKTIV] … läuft weiterhin …`.
- Erst nach allen Builds und ZIPs erscheint deutlich `[FERTIG]` mit Dauer und Exit-Code 0.
- Fehler führen zu `[FEHLER]`, einem Exit-Code ungleich 0 und sofortigem Abbruch;
  es wird keine Erfolgsmeldung ausgegeben.

Auch direkt im Terminal nutzbar:

```sh
node scripts/build-all.mjs
node --test scripts/build-all.test.mjs
```

## MessageDrop einzeln bauen

**Build: MessageDrop** baut die benachbarte öffentliche Astro-Website unter
`../messagedrop/platform/messagedrop/` und erstellt danach
`../messagedrop/platform/messagedrop/dist/messagedrop-deploy.zip`.
Die Angular-App wird nicht gebaut. Der Gesamtbuild der zehn Jacktools-Seiten
bleibt unverändert. Auch dieser Einzelbuild meldet `[FERTIG]` oder `[FEHLER]`.

```sh
node scripts/build-messagedrop.mjs
python3 scripts/package-dist.py messagedrop  # nur vorhandenen Build verpacken
```

## ads.txt auf allen Websites

Alle statischen Websites dieses Repositories liefern dieselbe `public/ads.txt`
mit Publisher `pub-5182500947872057` aus. Astro übernimmt die Datei unverändert
nach `dist/ads.txt`; der ZIP-Packer nimmt sie an der Archivwurzel mit auf.
Damit genügt wie bisher das Entpacken des passenden Deployment-ZIPs.
Die Datei auf der Hauptdomain bleibt maßgeblich; zusätzliche identische Dateien
auf den Subdomains erfordern keine `subdomain=`-Einträge.

Neben den elf Standard-Builds sind Sound (`sound/public/ads.txt`) und das
NullTopic-Frontend (`nulltopic/frontend/public/ads.txt`) abgedeckt. Sound kann
separat gebaut und mit `python3 scripts/package-dist.py sound` verpackt werden.
NullTopic behält seinen separaten Frontend-/Backend-Deploymentablauf; es wird
kein vermeintlich vollständiges statisches NullTopic-Deployment-ZIP erzeugt.
Andere Repositories und die Backend-API werden dadurch nicht verändert.

Bei einem Publisherwechsel müssen alle Kopien gemeinsam angepasst werden.
Der Konsistenztest verhindert abweichende oder fehlende Einträge:

```sh
node --test scripts/ads-txt.test.mjs
python3 -B -m unittest discover -s scripts -p 'test_package_dist.py'
```

## Gemeinsamer Astro-Stand

Alle 13 Astro-Projekte im Repository verwenden Astro `^7.5.1` und
`@astrojs/check` `^0.9.12`, einschließlich Sound und NullTopic-Frontend.
Die zugehörigen npm-Lockdateien sind mit aktualisiert. Der Konsistenztest
`node --test scripts/astro-versions.test.mjs` prüft Manifeste und Auflösung.

Die Typechecker-Abhängigkeiten sind vorübergehend per npm `overrides` auf
`@astrojs/language-server` `2.17.3` und `@astrojs/astro2tsx` `0.1.4` festgelegt.
Bei `2.17.4` / `0.1.6` wurde nach frischer Auflösung ein Build-Abbruch durch
fehlende `convertToTsx`-/`AstroFrontmatterStatus`-Exporte reproduziert. Die Pins
umgehen keine Prüfungen: `astro check` bleibt Bestandteil der Builds.
Bei einem späteren Toolchain-Update diese Overrides erst nach erfolgreichem
Build und Konsistenztest entfernen beziehungsweise gemeinsam anpassen.
Für NullTopic stehen Overrides am Workspace-Root, nicht im Frontend-Workspace.

Mit dem neueren Vite benötigen die Entwicklungsserver außerdem expliziten
Lesezugriff auf die tatsächlich gemeinsam genutzten Quellverzeichnisse. Die
Astro-Konfigurationen erlauben das eigene Projekt und `shared/`; Company erlaubt
zusätzlich die eingebundene Games-Grafikquelle, NullTopic seine eigenen gemeinsamen
Module. Es wird nicht das gesamte Repository freigegeben. `fs.strict` und Vites
standardmäßige Sperren für `.env`, Zertifikate und Git-Dateien bleiben erhalten.
`node --test scripts/vite-shared-files.test.mjs` prüft diese Grenzen.

`npm audit` ist davon unabhängig: Die Registry meldet derzeit moderate
Befunde in Astros SVGO/CSS-Abhängigkeiten und zusätzliche bereits vorhandene
NullTopic-Backend-Befunde (unter anderem cross-spawn/minimatch). Es wurde kein
`npm audit fix --force` ausgeführt und Astro nicht zur vermeintlichen Behebung
auf eine ältere Hauptversion zurückgestuft. Diese Befunde erfordern eine
separate Bewertung; ein erfolgreicher Build ist keine Sicherheitsfreigabe.

### Standard AdSense deployment

All 13 frontends now emit only the official Google head script on eligible public
content pages in production builds. Manual placements and all application-owned
ad delivery/visibility/consent adapters have been removed. There is no crawler
or bot-specific code. ads.txt and publisher verification metadata are retained.
Account-side settings are not changed; with Auto ads off there are no manual units.
Google CMP publication, privacy review and gameplay URL exclusions remain separate
requirements, especially for NullTopic whose message was shown as a draft.
See `docs/seo/ADSENSE-INTEGRATION.md` and `nulltopic/docs/ADVERTISING.md`.

The temporary Company `/adsense-diagnostic.html` is copied into its ZIP; it has no
other scripts or author CSS and is noindex/nofollow and outside the sitemap. Remove
it explicitly from the server after investigation; ZIP extraction does not delete
old files. Old hashed assets may remain on the host but new pages no longer load
the retired advertising code. Never simulate live ad impressions in testing.
