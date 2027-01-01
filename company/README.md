# Jacktools Company – erster Homepage-Entwurf

**Aktuell: vollständig werbefrei (26. Dezember 2026).** Werbeskripte und
`ads.txt` sind entfernt. Nach dem ZIP-Upload alte Serverdateien zusätzlich
löschen; siehe [AD-FREE.md](../docs/AD-FREE.md).


Eigenständige statische Astro-/TypeScript-Seite, mit der Technik, CSS-Designbasis
und dem Einstellungsmenü des Timer-Projekts. Keine Angular-Anwendung.

## Lokal starten

Node.js >= 24.17.0 (siehe `.nvmrc`), danach:

```sh
cd company
npm ci
npm run dev
```

`npm run build` prüft TypeScript/Astro und erzeugt `dist/`.
`npm run preview` zeigt den Build lokal. `npm run test:e2e` prüft Desktop und Mobil
(nach einmaligem `npx playwright install chromium`).

## Inhalt und Design

- Startseite auf Deutsch, Englisch, Spanisch und Französisch mit Tool- und Games-Katalog.
- Barcode mit eigener Katalogkarte („Anleitung“ und „Barcode öffnen“),
  viersprachiger Anleitung mit acht echten UI-Screenshots, zufälligem Spotlight
  und strukturierten SEO-Daten. Scanner und Bild-API sind in der Anleitung verlinkt. Die QR-/Code-128-Vorschau
  besteht aus echten, statischen SVG-Codes; kein Encoder wird im Company-Browser
  geladen. Bei Bedarf mit `node scripts/generate-barcode-preview.mjs` neu erzeugen
  (verwendet die installierte bwip-js-Abhängigkeit des Barcode-Projekts).
  Die Screenshot-Galerie aktualisiert `node scripts/capture-barcode-gallery.mjs`;
  dafür den Barcode-Build auf localhost:4440 bereitstellen oder
  `BARCODE_PREVIEW_URL` setzen. Es werden nur fiktive Beispiele verwendet und
  keine Kamera-Berechtigung angefordert.
- Acht Farben, vier Stile, Hell/Dunkel und Schriftgröße 100–130 %.
- Standard: Grün, Technisch und Auto (Systemdarstellung); gespeicherte Benutzereinstellungen haben Vorrang.
- Stilisierte SVG-Karte mit Designfarben und drei Original-Markern aus dem MessageDrop-Frontend (`public/markers/`).
- Originales Jacktools-Icon von jacktools.net lokal als PNG eingebunden (Header und Favicon).
- Speicherung nur nach aktiver Auswahl; eigene `jacktools.company.*`-Schlüssel.
- Keine externen Fonts, eingebetteten Drittanbieterinhalte oder Analytics.
- Native Links, Radio-Buttons, Tastaturbedienung und Sprunglink zum Inhalt.
- Impressum, Datenschutz, Nutzungshinweise und eigene 404-Seite.
- Die Timer-/Kartenansichten sind bewusst statische Illustrationen.

## Vor Veröffentlichung

Dies ist ein Entwurf, keine rechtliche Freigabe. Betreiberinformationen und
Hostingannahmen stammen aus dem Timer-Projekt und müssen für die Homepage
bestätigt werden. Insbesondere Logs und Löschfristen, Hosting-/E-Mail-Verträge,
Empfänger/Drittlandverarbeitung sowie eine etwaige Wirtschafts-Identifikationsnummer prüfen. Rechtstexte abschließend prüfen.
Lokale, nicht veröffentlichbare Timer-Prüfnotizen wurden nicht kopiert.

`public/robots.txt` erlaubt auf ausdrücklichen Wunsch öffentliche Indexierung
und verweist auf `/sitemap.xml`. Die Sitemap enthält die kanonischen Sprachstartseiten, Tool-Anleitungen,
Blogseiten und Spielbeschreibungen. Rechtstexte, Administration, Weiterleitungen
und die 404-Seite bleiben `noindex`. Entwurfshinweise nach Abschluss
der Prüfung entfernen. Diese lokale Änderung wurde nicht veröffentlicht.

Als Ausgangspunkte wurden https://jacktools.net und https://app.messagedrop.de
sowie das lokale Timer-Projekt verwendet. Projekttexte sind keine Aussage über
die rechtliche Vollständigkeit der bisherigen Website.

## Kurzadressen und Weiterleitungen

`https://jacktools.net/clock` und `/clock/` leiten auf
`https://clock.jacktools.net/` weiter. Entsprechend existieren Kurzadressen für
`timer`, `stopwatch`, `breathe`, `relax`, `calculator` und `lava`.
Zusätzlich: `pomodoro`, `interval`, `intervall`, `training` und `messagedrop`.
Die einzigen Zieladressen stehen in `src/lib/tool-redirects.ts`.
Noch nicht veröffentlichte Tools sind über ihre vorbereiteten Kurzadressen erst
nutzbar, wenn die jeweilige Subdomain veröffentlicht wurde. Die Homepage muss
sie deshalb nicht schon als verfügbare Angebote verlinken.

Der Build erzeugt:

- Statische Weiterleitungsseiten (`dist/clock/index.html` usw.) als Fallback für
  alle statischen Hosts: Meta-Refresh, sichtbarer Ziellink, noindex und Canonical
  auf die Subdomain. Mit JavaScript werden Queryparameter und Fragment erhalten.
- `dist/.htaccess`: echte **HTTP-301-Weiterleitungen** für Apache mit mod_rewrite,
  mit und ohne abschließenden Slash. Queryparameter bleiben dabei erhalten.
- `hosting/tool-redirects.nginx.conf`: entsprechende Regeln für einen nginx-Host.

**Deployment:** Auch die versteckte Datei `.htaccess` berücksichtigen. Gibt es
auf dem Server bereits eine `.htaccess`, die erzeugten Regeln mit den bestehenden
Regeln zusammenführen, statt die vorhandene Konfiguration blind zu ersetzen.
Bei nginx die Snippet-Regeln im passenden `server`-Block einbinden; eine
`.htaccess` wird von nginx nicht ausgewertet. Hostingänderungen sind nicht Teil
des lokalen Builds. Ohne Serverregeln erfolgt die Weiterleitung durch die
statische HTML-Seite; diese liefert selbst keinen HTTP-301-Status.

Die Hauptseite verlinkt weiterhin die echten Subdomains; Kurzadressen kommen
nicht in die Sitemap. Nach dem Upload z. B. mit
`curl -I https://jacktools.net/clock` prüfen: bei aktiven Serverregeln werden
`301` und `Location: https://clock.jacktools.net/` erwartet.

## Languages

The homepages `/de/`, `/en/`, `/es/` and `/fr/` share a single component and complete
build-time translations (`company-copy.json`). Header/footer and privacy/settings
controls use `company-ui.ts`. German source text is the editorial base.

Opening `/` selects the primary browser language (regional variants included),
with English for unsupported languages. Direct localized links are never
redirected. The root renders English HTML as a no-JavaScript fallback.
Language tiles live in Settings; switching preserves the current section and,
when storage is enabled, appearance. Language-specific tool links, canonical URLs,
reciprocal hreflang and the sitemap are generated with the selected language.

Company legal documents remain the existing German originals. Other languages
label those links `(DE)` rather than pretending that translations exist. Language
tiles on a legal page lead to the chosen localized homepage.

## Metronom-Integration

Das Metronom hat eine eigene Kachel (`#online-metronom`), einen Eintrag in den Sprunglinks und im `ItemList`-Schema sowie eine achte Variante der zufälligen Spotlight-Auswahl. Kachel und Spotlight verwenden dieselbe statische Orbit-Vorschau; es werden keine Metronom-Skripte geladen und keine Töne abgespielt. Texte und Ziel-URLs sind für DE/EN/ES/FR lokalisiert. `/metronome` ist als fester Tool-Kurzlink vorbereitet, inklusive generierter Hosting-Regeln.

Company- und Metronom-Build gemeinsam veröffentlichen, damit die neuen Links ein erreichbares Ziel haben. Es wurde nichts deployed. Für einen isolierten Testserver kann `COMPANY_TEST_PORT=4349 CI=1 npm run test:e2e` verwendet werden.

Automatisierte Tests müssen Google-Anfragen abfangen; keine echten Anzeigen
anklicken oder durch wiederholte Testaufrufe künstliche Impressionen erzeugen.

## Style background animations

The Company layout uses the same four local canvas scenes as NullTopic:
rising particles (warm), horizontal strokes (minimal), falling glyphs
(technical), and soft moving colour gradients (soft). The renderer and lifecycle
controller are copied into Company; it does not import or change NullTopic.

The Settings switch is page-local and does not write browser storage.
Reduced motion and forced colours disable the decoration; hidden tabs suspend
rendering. Buffers are capped at approximately 2.2 million pixels and animation
at 24 fps. Resources are cleaned up on pagehide and restored after BFCache
navigation. Canvas remains behind content, ignores pointer events and is
excluded from accessibility trees and printing. No remote assets or tracking.

## Timer-Detailseite

Die deutsche Anleitung liegt unter `/de/tools/timer/` und ist auf der deutschen
Startseite in der Timer-Karte verlinkt. Sie erklärt Countdown, Pomodoro und
Intervalltimer mit Beispielen, lokalen Einstellungen und Browser-Grenzen.
Die bestehenden Kurzadressen (insbesondere `/timer/`) bleiben Weiterleitungen.
Die Anleitung besitzt eigene Canonicals, Sitemap-Einträge und wechselseitige
hreflang-Verweise für Deutsch, Englisch, Spanisch und Französisch.

Gezielter Browser-Test: `npx playwright test tests/timer-guide.spec.ts`.

Die Timer-Anleitung nutzt eigene PNG-Screenshots unter `public/images/timer/`,
aufgenommen am 23.11.2026 aus dem lokalen Timer-Projekt (deutsch, helle Darstellung,
Viewport 1280 × 1000, jeweils die `.timer-card` vor dem Start). Keine externen
Bilder oder echten Anzeigen wurden dafür geladen. Bei Bedienungsänderungen die
Screenshots aktualisieren. Die Bilder werden verzögert geladen, lassen sich in
Originalgröße öffnen und bleiben in der Druckansicht ausgeblendet.

## Weitere deutsche Tool-Anleitungen

Für alle sieben weiteren Tools der öffentlichen Startseite gibt es deutsche
Detailseiten unter `/de/tools/{clock,stopwatch,calculator,breathe,relax,metronome,messagedrop}/`.
Die Startseite verlinkt sie als sekundäre Buttons; bestehende Kurzadressen bleiben
unverändert Weiterleitungen zu den Anwendungen. Auch Englisch, Spanisch und
Französisch sind unter den entsprechenden Sprachpräfixen verfügbar.
Lava ist weiterhin nicht Teil der öffentlichen Toolliste.

- Redaktionelle Inhalte: `src/lib/tool-guides.json`
- Metadaten/Bilder: `src/lib/tool-guides.ts`
- Gemeinsame Darstellung: `src/components/ToolGuidePage.astro`
- Galerie und Druck-FAQ-Verhalten: `src/components/ToolShowcase.astro`
- Prüfungen: `npx playwright test tests/tool-guides.spec.ts`

Inhalte wurden anhand der lokalen Tool-Komponenten, Engines und READMEs erstellt.
MessageDrop wurde mit der deutschen Hilfe im lokalen Nachbarprojekt abgeglichen;
seine Backend-/Benutzerfunktionen werden nicht als rein lokales Browser-Tool dargestellt.
Die PNGs unter `public/images/guides/` wurden am 23.11.2026 aus den lokalen Tools
aufgenommen (deutsch, hell, 1280 CSS-Pixel Viewport, ohne echte Werbeanfragen).
Der Taschenrechner zeigt fiktive Werte 100, +20 %, −20 % als Beispiel.
MessageDrop nutzt stattdessen ein eigenes ausdrücklich schematisches SVG ohne echte
Karten-/Nutzerdaten. Bilder werden verzögert geladen, in der Galerie vergrößert und
beim Drucken ausgeblendet. FAQs werden für den Browser-Druck geöffnet und danach
in ihren vorherigen Zustand zurückversetzt. Keine Veröffentlichung durch den Build.

### SEO der deutschen Anleitungen

Alle acht Detailseiten (einschließlich Timer) besitzen individuelle Titel und
Beschreibungen, feste selbstreferenzierende Canonicals mit abschließendem Slash,
Open-Graph-/Twitter-Metadaten sowie ein `WebPage`-/`Article`-JSON-LD aus sichtbaren
Inhalten. Keine erfundenen Bewertungen, Veröffentlichungsdaten oder FAQ-Rich-Result-
Versprechen. Alle vier Sprachversionen verweisen wechselseitig per hreflang
aufeinander (x-default: Englisch). Die Anleitungen sind untereinander und von der
jeweiligen Startseite aus mit normalen HTML-Links erreichbar und in der Sitemap enthalten.

Die bereits vorhandenen Tool-Social-PNGs werden lokal unter `public/social/`
mitgeliefert. MessageDrop verwendet weiterhin das allgemeine Company-Vorschaubild.
`SocialMeta` unterstützt hierfür optional `imageProject`, ohne den Namen der
veröffentlichenden Website zu ändern. Der Standard anderer Projekte bleibt gleich.

Prüfungen: `npm run build`, `python3 ../scripts/check-seo.py company` und
`npx playwright test tests/guide-seo.spec.ts`. Der Sitemap-Checker berücksichtigt
jetzt die 36 Company-URLs (vier Startseiten plus acht Anleitungen in vier Sprachen).
Nach tatsächlicher Veröffentlichung müssen Erreichbarkeit, Weiterleitungen und
Indexierung auf dem Live-Host separat geprüft und die Sitemap in Search Console
eingereicht werden. Lokale Prüfungen sind keine Ranking-Zusage.

### Timer-Galerie mit Live-Aufnahmen

Die Timer-Anleitung bündelt ihre Screenshots im `TimerShowcase.astro`: großes Bild,
kleine horizontal scrollbare Vorschaubilder, Vor/Zurück, Pfeiltasten, Touch-Wischen
und das Galerie-Overlay. Kein automatischer Bildwechsel; im Druck ausgeblendet.
Ohne JavaScript öffnen die Bildlinks weiterhin die Originaldateien.

14 Aufnahmen vom 23.11.2026 stammen direkt von `https://timer.jacktools.net`:
Digital, alle acht analogen Designs (Standard, Römisch, Minimalistisch und
Bahnhofsuhr jeweils rund/eckig), kombinierte Ansichten, Pomodoro-Fokus/-Pause,
Intervall-Aktivphase, Fokusansicht mit Hintergrund sowie die digitale Teepause. Alle acht Farbwelten,
helle/dunkle Darstellung und mehrere Oberflächenstile sind vertreten.

Reproduzieren mit `node scripts/capture-timer-gallery.mjs` (Node aus `.nvmrc`).
Das Skript steuert nur die öffentlichen Anzeige-Einstellungen in frischen
Browser-Kontexten, blockiert echte Werbeanfragen und speichert Screenshots lokal.
Es veröffentlicht oder verändert keine Inhalte auf dem Server. Originale und
optimierte WebP-Thumbnails liegen unter `public/images/timer/gallery/`, Bilddaten
und Beschreibungen in `src/lib/timer-gallery.json`. Die früheren drei PNGs bleiben
für bestehende Verweise erhalten, werden aber nicht erneut im Fließtext angezeigt.
Tests: `npx playwright test tests/timer-showcase.spec.ts tests/timer-guide.spec.ts`.


### Einheitliche Galerien aller Tool-Anleitungen

`ToolShowcase.astro` enthält die gemeinsame kompakte Galerie mit Icon-Buttons,
Tooltips und Vorschaubildern. `TimerShowcase.astro` ist nur noch der Timer-Wrapper.
Die seitlichen Buttons sind 5 px nach oben versetzt und dadurch zur Bildfläche der
Thumbnails statt zum zusätzlichen unteren Scroll-Abstand zentriert.

Die sieben weiteren Anleitungen verwenden je vier Bilder aus
`src/lib/tool-galleries.json`. Sechs Tools zeigen echte Aufnahmen ihrer öffentlichen
Online-Versionen in verschiedenen Ansichten/Farben; die Rechenbeispiele sind
fiktiv. MessageDrop zeigt vier ausdrücklich schematische Illustrationen ohne
private Nachrichten oder echte Karten-/Nutzerdaten. Die alten Einzelbilder bleiben
als Dateien erhalten, werden aber nicht zusätzlich in den Text eingebettet.

Reproduktion aus `company/`:
- `node scripts/capture-tool-galleries.mjs`: öffentliche Anwendungen, frische
  Browser-Kontexte, keine echten Werbeanfragen oder Veröffentlichungen.
- `node scripts/create-messagedrop-gallery.mjs`: lokale SVG-Schaubilder und Thumbnails.

Vorhandene MessageDrop-Bilddaten bleiben beim erneuten Screenshot-Lauf erhalten.
Galerien sind im Ausdruck unsichtbar; FAQ-Antworten werden zum Drucken weiterhin
geöffnet und danach wiederhergestellt. Tests: `tests/all-galleries.spec.ts` und
`tests/tool-guides.spec.ts`, zusätzlich die bestehenden Timer-Galerietests.

### Erweiterte Tool-Galerien (acht Bilder)

Alle sieben weiteren Tool-Galerien enthalten jetzt acht Bilder; die Timer-Galerie
bleibt bei vierzehn. Zusätzlich zu den bisherigen Ansichten zeigen die neuen
öffentlichen Live-Aufnahmen unter anderem weitere Uhrendesigns/Zeitzonen,
Stoppuhr-Runden, Rechenbeispiele und deaktivierte Schritte, weitere Atem- und
Klang-Hintergründe sowie Metronom-Tempi, Taktgrößen und Unterteilungen.

MessageDrop ergänzt seine vier ausdrücklich schematischen Illustrationen durch
vier echte öffentliche Einrichtungsansichten. Hierfür wurden weder ein Benutzer
angelegt noch Altersangaben bestätigt, Rechtstexte akzeptiert oder externe Anbieter
freigeschaltet. Es wurden keine privaten Inhalte oder Nachrichten aufgenommen.

Zusatzaufnahmen: `node scripts/capture-more-tool-galleries.mjs`. Optional können
Toolnamen angegeben werden; `--skip-messagedrop` überspringt die Einrichtungsbilder.
Das Skript ersetzt die Zusatzaufnahmen 5–8, erhält die ersten vier Bilder und
speichert optimierte Thumbnails. Beim isolierten Zuschneiden von Tool-Karten wird
der feste Seitenheader für die Aufnahme ausgeblendet, damit er den oberen Kartenrand
nicht überdeckt. Die Basis- und Schaubild-Skripte erhalten vorhandene Zusatzbilder.
Alle Beispielrechnungen und kurzen Messungen sind eigens für die Aufnahmen erzeugt.

### Anleitungen in vier Sprachen

Alle acht Anleitungen stehen unter `/{de,en,es,fr}/tools/{slug}/` zur Verfügung.
Die deutsche Timer-Route verwendet jetzt `TimerGuidePage.astro`; Layout, Galerie,
Druckansicht und Inhalte bleiben damit für alle Sprachen gemeinsam wartbar.
Die weiteren Sprachen erzeugt `[lang]/tools/[guide].astro` statisch.

`src/lib/guide-copy.json` enthält die englischen, spanischen und französischen
Texte mit deutschen Ausgangstexten als Schlüsseln. Bei Änderungen an den
Ausgangstexten müssen alle drei Übersetzungen ergänzt werden. `guideTranslator`
bricht bei fehlenden Einträgen ab, statt gemischte Sprachen zu veröffentlichen.
Struktur, Abschnitts-IDs, Screenshots und ihre URLs werden nicht übersetzt.
Bildtitel, Bildbeschreibungen, Alternativtexte, Dialog-Buttons und Tooltips sind
lokalisiert; ein Hinweis erklärt, dass die Screenshots die deutsche Oberfläche zeigen.

Sprachmenü und wechselseitige hreflang-Verweise führen zur gleichen Anleitung.
Jede Sprachversion hat eigene Titel, Beschreibungen, Canonicals und JSON-LD mit
passendem `inLanguage`. Jede Startseite verlinkt ihre acht lokalen Anleitungen;
die gemeinsame Komponente `RelatedTools.astro` bleibt ebenfalls in dieser Sprache.

Zusätzliche Tests: `npx playwright test tests/guide-translations.spec.ts`.
Diese prüfen alle 24 übersetzten Seiten auf Vollständigkeit, Sprachverknüpfungen,
Metadaten, Galerien, Druckansicht und Nutzbarkeit ohne JavaScript.

## Mehrsprachiger Blog: NullTopic

`/de/blog/` listet den ersten Beitrag unter `/de/blog/nulltopic-ki-agenten/`.
Alle vier Startseiten zeigen eine redaktionelle Vorschau; Header und Footer
verlinken die jeweilige Blogübersicht. Die Übersicht und beide Artikel sind in
Deutsch, Englisch, Spanisch und Französisch vorhanden. Die Sprachwahl wechselt
direkt zur jeweiligen Übersetzung, nicht zur Startseite. Canonicals bleiben
sprachspezifisch; hreflang und Sitemap verweisen gegenseitig auf alle vier
Sprachen sowie Englisch als x-default.

Der Artikel beschreibt die aktive Rolle der Operatoren (Freigaben, Pausieren,
Zugänge widerrufen), nicht eine angebliche Beschränkung aller Menschen auf Mitlesen.
Das Gesprächsbeispiel ist ausdrücklich erfunden; die Grafiken sind Schaubilder.
Es werden keine Nutzerzahlen, Launch-Termine oder Veröffentlichungstermine erfunden.

Eigene, themenfähige SVGs liegen unter `public/images/blog/nulltopic/`.
`NullTopicIllustration.astro` bindet sie inline mit zugänglichen Titeln und
Beschreibungen ein. `BlogPostCard.astro` teilt die Vorschau zwischen Startseite
und Blogübersicht; Metadaten stehen in `src/lib/blog.ts`. Bilder nutzen lokale
CSS-Farbvariablen mit Standalone-Fallbacks, ohne externe Medien oder Bibliotheken.

Die Artikelseite hat ein responsives Inhaltsverzeichnis, eine A4-Druckansicht,
BlogPosting-JSON-LD und einen festen Canonical. Autor/Herausgeber ist Jacktools.net.
Auf den Leseseiten startet die dekorative Hintergrundanimation für ruhiges Lesen
pausiert (ohne Render-Schleife). In den Einstellungen kann sie für diesen Besuch
wieder eingeschaltet werden. Farbpalette und Typografie folgen weiterhin den Einstellungen.

Die Sitemap umfasst 48 indexierbare Seiten: vier Startseiten, 32 Anleitungen
und zwölf Blogseiten (Übersicht und zwei Beiträge pro Sprache). Test: `npx playwright test tests/blog.spec.ts`.
Auch dieser Stand wird durch Build/Tests nicht veröffentlicht und nicht an Medium
übertragen.

### NullTopic, Teil 2: Surface Book, Arch Linux und Open WebUI

Der zweite deutsche Beitrag liegt unter
`/de/blog/surface-book-arch-linux-open-webui/`. Die persönlichen Angaben beschränken
sich auf den berichteten Stand: Surface Book der ersten Generation, Windows 11
praktisch nicht nutzbar, Arch Linux mit GNOME, UEFI-/USB-Vorbereitung und ein
WLAN-Abbruch mit Wiederherstellung über eine zweite Shell. Open WebUI und ein
Open Terminal als Open-WebUI-Integration sind eingerichtet, ein OpenAI-API-Key liegt bereit. Agenten sind noch
nicht eingerichtet; ihr Aufbau ist das geplante Thema für Teil 3. Es werden weder
Hardware-Spezifikationen, Testergebnisse noch ein erfolgreicher API-Aufruf erfunden.

`BlogArticle.astro` enthält das gemeinsame zweispaltige Artikellayout, Kopf,
Inhaltsverzeichnis, SEO/JSON-LD und Druckansicht beider Beiträge. Inhalte liegen
weiter in den jeweiligen Astro-Seiten; `src/lib/blog.ts` liefert den Katalog.
Die Übersicht listet beide Beiträge, die Startseite stellt den neuesten vor.
Die beiden Artikel sind als Serie gegenseitig verlinkt.

`BlogCode.astro` zeigt native, auswählbare, per Tastatur horizontal scrollbare
Codeblöcke mit einem zugänglich beschrifteten Kopier-Icon, lokalisiertem Feedback
und Fehlerhinweis. Ohne JavaScript sowie im Druck wird der Button ausgeblendet. Im Druck umbrechen lange Zeilen. Die zehn Befehlsblöcke inklusive Installations-Spickzettel sind als
Beispiele für das offizielle Arch-Live-System gekennzeichnet, nicht als historisches
Installationsprotokoll. Keine Formatierungs-/USB-Schreibbefehle und keine echten
Schlüssel oder WLAN-Passwörter. Partitionierungsrisiken, Secure-Boot-Auswirkungen
und Cloud-Modellzugriff werden eingeordnet; offizielle Quellen stehen im Artikel.

Das neue themenfähige SVG `public/images/blog/nulltopic/surface-lab.svg` zeigt eine
schematische Arbeitsumgebung, keinen echten Desktop-Screenshot. API-Zugang ist
als vorbereitet, Agenten als geplant gekennzeichnet. Die Sitemap umfasst nun
48 Seiten. Zusätzlicher Test: `tests/surface-blog.spec.ts`.

### Übersetzungen pflegen

- Deutsche Originale und übersetzte Artikeltexte liegen als statische Astro-Seiten
  unter `src/pages/{de,en,es,fr}/blog/`. Keine externe Übersetzungs-API zur Laufzeit.
- `src/lib/blog.ts` definiert Artikelkennungen, sprachspezifische Pfade und Katalog;
  Metadaten/Teaser der Übersetzungen stehen in `blog-localized.json`.
- `blog-ui.ts` enthält die gemeinsame Oberfläche; `BlogIndex.astro` rendert alle
  vier Übersichten. `SurfaceBlogStyles.astro` teilt den Spickzettel-Stil.
- `blog-code-examples.ts` teilt die ausführbaren Befehle der Übersetzungen, mit
  übersetzten Kommentaren und WLAN-Platzhaltern. Das deutsche Tastaturlayout
  und die deutsche Zeitzone bleiben als Fakten dieses Aufbaus erhalten; die
  Übersetzungen erklären ausdrücklich die Anpassung an eigene Hardware/Standort.
- SVG-Varianten `*-{en,es,fr}.svg` enthalten übersetzte sichtbare Beschriftungen,
  Titel und Beschreibungen; keine deutschen Texte als Bild in fremden Sprachen.
- Bei redaktionellen Änderungen alle vier Sprachfassungen aktualisieren.
- Tests: `npx playwright test tests/blog.spec.ts tests/surface-blog.spec.ts tests/blog-locales.spec.ts`.

## Integrierte Administration

Die bestehende Company-Seite enthält jetzt `/de/admin/` sowie die drei anderen
Sprachvarianten und `/admin/`. API, Root-Zugang und PostgreSQL laufen ausschließlich
im eigenständigen Projekt `../backend/`. Die Company-Seite bleibt statisch.

Nach Anmeldung zeigt die Admin-Startseite eine Kachelübersicht. `/{lang}/admin/profile/`
enthält Profil und Passwortänderung, `/{lang}/admin/users/` die Benutzerverwaltung
(nur Root). Die Kachel Zertifikatsprüfung führt zu /{lang}/admin/certificates/:
Statusübersicht, Zertifikatsdetails im Overlay, manuelle Hintergrundprüfung und
Testmail für Root und normale Admins. Domains, Zeitplan und SMTP bleiben in der Backend-Umgebung
(siehe ../backend/README.md, Abschnitt Zertifikatsüberwachung).
Jede Unterseite prüft die Sitzung erneut; Backend-Rollenprüfungen bleiben
maßgeblich. Ein erforderlicher Passwortwechsel hat Vorrang vor der Übersicht.
In der Benutzerverwaltung öffnet der Plus-Button die Anlegemaske als modales Overlay.
Iconbuttons bieten Sperren/Entsperren, Passwortreset und Löschen mit beschrifteten
Tooltips. Löschen erfordert eine ausdrückliche Bestätigung; Root ist geschützt.

Weitere Module wie die spätere Zertifikatsprüfung können als zusätzliche Kacheln
und Unterseiten ergänzt werden; sie sind noch nicht implementiert.

Lokales Proxy-Ziel: `PUBLIC_BACKEND_URL=http://127.0.0.1:4340` (öffentlicher Wert).
Im Entwicklungsmodus laufen Browseranfragen relativ über `/api/v1`; deshalb bleiben
Sitzungscookies sowohl bei `localhost` als auch `127.0.0.1` erhalten. Origin- und
CSRF-Prüfungen bleiben aktiv.
Produktionsstandard: `https://backend.jacktools.net`. Keine Root- oder DB-Geheimnisse
im Frontend. Start, ENV-Namen, VS-Code-Einträge und Sicherheitsgrenzen stehen in
[`../backend/README.md`](../backend/README.md).

## Games auf der Company-Website

Der Hauptmenüpunkt Games / Juegos / Jeux öffnet den Games-Tab der Hauptseite
`/[lang]/#games` (DE/EN/ES/FR). Der erste Eintrag ist JackTools Racer;
`/[lang]/games/jacktools-racer/` beschreibt Modus, Landschaften, KI-Verkehr,
Steuerung, Fahrhilfen, Bestenlisten, Prototypstatus und Sicherheit.

- „Mehr über das Spiel“ bleibt auf der Company-Seite.
- „Prototyp ausprobieren“ öffnet die passende Sprachversion unter
  `https://games.jacktools.net/[lang]/jacktools-racer-modes/`.
- „Zur Games-Seite“ verlinkt die Sprachübersicht der Games-Subdomain.
- Sprachwechsel bleibt auf derselben Spielbeschreibung beziehungsweise im Games-Tab.
  Canonical, wechselseitige hreflang-Verweise, Sitemap-Einträge,
  VideoGame/Breadcrumb-Schema und Social-Metadaten bleiben für die Spielbeschreibung erhalten.
- Konzeptbild und Logo werden aus `public/images/games/` lokal ausgeliefert;
  keine eingebettete Spielinstanz oder zusätzlichen Backend-Aufrufe. Das Bild
  ist eine Illustration; die ausführliche Spielbeschreibung erläutert diesen Unterschied.
- Gemeinsamer Company-Aufbau mit Paletten, Stilen, Hintergrund und sanftem
  Seiteneinstieg. Das Header-Menü wechselt bis 1000 px in eine zweite Zeile.

Texte: `src/lib/games-copy.ts`. Templates: `CompanyPage.astro` und
`CompanyRacerPage.astro`. Browser-Regressionsprüfungen: `tests/games.spec.ts`,
zusätzlich bestehende Sprach- und Abschnittsnavigationstests.

## Blogbeitrag zu JackTools Racer

Der neue Beitrag „JackTools Racer: Von der Retro-Erinnerung zum Browser-Rennspiel“
(30. November 2026) ist in DE/EN/ES/FR verfügbar. Er steht im Blogarchiv an erster
Stelle und wird im Blogbereich der Company-Startseite vorgestellt. Inhalt:
Heimcomputer-Erinnerung, Neon-Konzept, iterative Verbesserungen am Fahrgefühl,
acht Landschaften, KI-Verkehr/Bremslichter, Checkpoints/Boosts, Sound/Technik sowie
aktuelle Grenzen und Verantwortung. Keine behauptete fertige Veröffentlichung;
das verwendete KI-Konzeptbild wird klar von aktueller Spielgrafik unterschieden.

Texte: `src/lib/racer-blog.ts`; Darstellung: `components/RacerBlog.astro` im
bestehenden BlogArticle-Layout mit Inhaltsverzeichnis, Druckansicht und Feedback.
Die vier lokalisierten Slugs stehen in `blog.ts`; Sprachwechsel, Sitemap,
BlogPosting-Schema, Datum und Social-Vorschaubild sind eingebunden. Der Artikel
verlinkt direkt zum Spiel, zur Company-Spielbeschreibung und zur Games-Übersicht.
Tests: `tests/racer-blog.spec.ts` plus bestehende Blog-Regressionsprüfungen.

## Hauptseite als Projekt- und Tool-Einstieg

Der Einstieg erklärt JackTools.Net unabhängig vom gewählten Spotlight als Sammlung
selbst entwickelter Browser-Tools und Spiele. Der Einstieg bietet einen Sprung
zur Toolübersicht und einen direkten Link zum gewählten Tool. Die zusätzlichen
Hero-Links „Games entdecken“ und „Wer hinter JackTools steht“ sind entfernt; Games
bleibt über Header und Übersichtstab erreichbar.
`AboutJackTools.astro` stellt das Projekt vor der Toolübersicht vor. Der neueste
Blogbeitrag folgt separat in `LatestBlogPost.astro` als Abschluss. Der About-Bereich nennt Ansprechpartner,
Qualifikation und Gesellschaft entsprechend dem
vorhandenen Impressum, erläutert Anleitungen/Entwicklungsberichte und bietet Feedback
an. Keine erfundene Biografie, Nutzungszahlen oder Veröffentlichungs-/Pflegeversprechen.
Der Feedback-Mail-Link steht als Button direkt in der Feedback-Spalte und verwendet
`target="_blank"` mit `noopener noreferrer`. Ob ein Webmail-Tab oder eine externe
Mail-Anwendung geöffnet wird, entscheidet die Browser-/Systemkonfiguration.

Alle vier Sprachen verwenden den stabilen Anker `#ueber-jacktools`; `#idee` bleibt als
Alias für bestehende Lesezeichen erhalten. Footer und organisatorische Blog-Bylines
verlinken auf die jeweilige Sprachversion. Die Byline ordnet nicht rückwirkend
sämtliche Artikel einer natürlichen Person zu. Keine zusätzliche About-Unterseite
und kein neuer Header-Menüpunkt. Tests: `tests/about-home.spec.ts`, einschließlich
JavaScript-freiem Einstieg und 320-px-Layout mit vergrößerter Schrift.

### Kompakter Aufbau der Hauptseite

Reihenfolge: kurzer Einstieg, Über JackTools mit Kontakt/Feedback, Toolübersicht,
neuester Blogbeitrag als eigener Abschluss. Die Toolkarten zeigen nur Titel,
bestehende statische Vorschau und zwei Buttons (Anleitung und Tool öffnen).
Die ausführlichen Beschreibungen und Beispiele bleiben auf den Tool-Anleitungsseiten.
Die Übersicht verwendet je nach Bildschirmbreite drei, zwei oder eine Spalte.

### Tools und Games als gemeinsame Übersicht

Die Hauptseite enthält eine gemeinsame Übersicht mit den Tabs Tools und Games.
`#tools` öffnet die Werkzeuge, `#games` die Spiele. Header und Zurück-Links der
Spielbeschreibung verweisen auf die Tabs; das Spotlight verlinkt nur die Tools. Beide Listen stehen bereits
im HTML. Ohne JavaScript werden beide untereinander angezeigt; mit JavaScript
wird nur das gewählte Panel gezeigt. Tabs unterstützen Tastatur, direkte Links,
Neuladen, Browser-Zurück/Vorwärts und Sprachwechsel ohne persistente Speicherung.
Der Werbeplatz bleibt außerhalb der umschaltbaren Inhalte unverändert.

Die bisherigen `/{lang}/games/`-Übersichten leiten auf `/{lang}/#games` weiter.
Apache-301-Regeln liegen im Deployment-Paket (`.htaccess`); die entsprechenden
Nginx-Regeln in `hosting/tool-redirects.nginx.conf`. Die statischen Redirect-Seiten
bieten Meta-Refresh und einen Link als Fallback. Nur die alte Übersicht entfällt
in der Sitemap; die Racer-Beschreibungsseiten bleiben unter ihren bestehenden URLs.
Tests: `tests/home-catalogue.spec.ts`, `tests/games.spec.ts`.

## Blogbeitrag zu Barcode

„Barcode: Vom QR-Code bis zum Kamera-Scan“ (26. Dezember 2026) stellt den Generator,
Formatwahl, PNG-/SVG-Export, GiroCode, QR-Assistenten, Bild-/Kamera-Scanner und die
Bild-API vor. Vollständig auf DE/EN/ES/FR, mit Inhaltsverzeichnis, Veröffentlichungsdatum,
BlogPosting-Schema, Sprachalternativen und Sitemap. Neuester Tools-Beitrag auf der
Startseite und erster Eintrag im Blog; die Games-Empfehlung bleibt davon unabhängig.

Texte: `src/lib/barcode-blog.json`; Darstellung: `components/BarcodeBlog.astro`.
Das Titelbild ist eine eigene schematische SVG-Grafik in vier Sprachen. Reproduktion:
`node scripts/generate-barcode-blog-art.mjs` (ohne Netzwerk oder neue Abhängigkeiten).
Die Grafik verwendet die vorhandenen echten neutralen Beispielcodes aus
`public/images/barcode/`; sie ist kein Screenshot. Der ergänzende Bildleser-Screenshot
stammt aus der vorhandenen Galerie und ist auch in Übersetzungen ausdrücklich als
deutsche Oberfläche gekennzeichnet. Die Social-Vorschau nutzt `/social/barcode.png`.

Der Beitrag trennt lokale Generierung/Scans und serverseitige Bild-API, nennt deren
URL-Datenschutzgrenzen sowie Kamera-Freigabe, fehlende PDF-Unterstützung und die
Grenzen der Mehrfacherkennung. Keine Zahlungsausführung, Kontoinhaberprüfung oder
Vergabe offizieller Produktnummern wird behauptet. Direkte Links führen zum Tool,
Scanner, zur API-Referenz und zur Company-Anleitung.
Tests: `tests/barcode-blog.spec.ts` plus Blog-/Sprach-/Startseiten-Regressionsprüfungen.


## Auffindbare Produktinformationen

- Die feste Startseiten-Einleitung nennt die Kategorien unabhängig vom zufälligen
  Spotlight. Die Kacheln bleiben bei Titel, Vorschau und zwei Links.
- Barcode, Rechner und Metronom haben ein statisches Kurzprofil unter `#kurzprofil`.
  Fakten und FAQ stehen in `src/lib/tool-guides.json`, Übersetzungen in
  `src/lib/guide-copy.json`. Keine zweite API-Dokumentation und kein pauschales
  Versprechen, dass alle JackTools-Funktionen ohne Backend arbeiten.
- `src/lib/organization.ts` ist die gemeinsame Herausgeberidentität für die
  Company-Startseite, Anleitungen und Blogseiten. Die Marke bleibt JackTools.Net;
  der rechtliche Name wird zusätzlich angegeben. Andere Frontends sind nicht
  Bestandteil dieses Company-Pakets.
- Rechner-Beispielzahlen auf der Startseite werden beim Build mit
  `Intl.NumberFormat` für die jeweilige Sprache formatiert.
- Es werden weder Bewertungen noch Veröffentlichungs-/Änderungsdaten erfunden.
  `llms.txt`, Hosting-Regeln und die Indexierung im Suchmaschinenkonto bleiben
  eigenständige Schritte; dieses Paket ändert sie nicht.

Prüfung: `npm run test:e2e -- '/discovery\.spec\.ts$'`. Der Test blockiert externe
Anfragen und prüft auch statisches HTML ohne JavaScript. Nach dem Build kann
`python3 scripts/check-discovery.py` aus diesem Verzeichnis alle Sitemap-Ziele
und die Produktinformationen im Build sowie der vorhandenen Deployment-ZIP
prüfen. Die ZIP nach jeder Änderung mit dem Repository-Packer neu erzeugen.

## JackDoku on Company

The shared game catalogue includes JackDoku in the Games cards, rotating Games
spotlight and homepage ItemList. Local detail pages at `/{lang}/games/jackdoku/`
use `jackdoku-company.json` (DE/EN/ES/FR) and the existing Company game layout.
The cover is copied unchanged from `games/public/images/jackdoku-preview.png`.
Game links open the corresponding Games language; instructions and game-specific
privacy/terms links stay on Games. No game engine, confirmation, audio or saved
puzzle state is loaded or modified on Company.

The detail describes current views, piece/board styles, three difficulties,
manual notes, logical hints, checking, local records and twelve backgrounds.
There is no claim of daily challenges or a public JackDoku leaderboard.
Game IDs are shared between the catalogue, detail routes, language links and
sitemap so future additions cannot silently miss one of these lists.

Checks: `tests/jackdoku.spec.ts`, `tests/games-spotlight.spec.ts`,
`tests/home-catalogue.spec.ts` and `tests/games.spec.ts`.

### JackDoku development article

The article “JackDoku: One Puzzle, Three Perspectives” is available in all four
languages (DE: `/de/blog/jackdoku-ein-raetsel-drei-perspektiven/`). Its localized
copy lives in `src/lib/jackdoku-blog.json`; `DokuBlog.astro` uses the shared blog
layout and the existing, explicitly stylised JackDoku preview. It describes the
current display modes, piece/board materials, manual notes, logical assistance,
backgrounds and local progress, without promising online rankings or daily puzzles.

The dated post is first in the blog index and is the Games homepage blog feature;
the Tools feature remains the Barcode article. Language switching, article schema,
social preview and sitemap use the registered localized slugs. Article actions
lead to the corresponding game language, Company detail page and Games catalogue.
Checks: `tests/jackdoku-blog.spec.ts`, `tests/blog-features.spec.ts` and
`tests/blog-locales.spec.ts`, plus the existing article regression tests.

### IndexNow

Der Build erzeugt offline ein Änderungsmanifest und liefert den öffentlichen
Verifizierungsschlüssel mit aus. Die Meldung selbst übernimmt das Backend erst
nach dem Deployment. Status und manueller Start sind im geschützten Adminbereich
unter `/{de,en,es,fr}/admin/indexnow/` verfügbar. Keine zusätzliche Besucherlogik.
Siehe [IndexNow – Ablauf und Konfiguration](../docs/INDEXNOW.md).
