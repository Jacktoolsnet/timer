# JackTools Barcode

Erste Version für **https://barcode.jacktools.net**: statische Astro-Seiten auf
Deutsch, Englisch, Französisch und Spanisch, mit den gemeinsamen JackTools-
Paletten, Stilen, Schriftgrößen und Auto/Hell/Dunkel. Standard: grün / technisch /
Auto / 100 %. Nur Darstellungseinstellungen werden auf ausdrücklichen Wunsch
lokal gespeichert. Barcode- und Bankdaten speichert die Anwendung nicht.

## Enthalten

- Permanente Header-Navigation „Generieren“ (Formatauswahl) / „Scannen“
  (Bildleser), mit aktivem Bereich und sichtbaren Beschriftungen auch mobil.
- Fehler beim Generieren, Bildlesen und Kopieren erscheinen als lokalisierte,
  stilabhängige Toasts mit Warnsymbol und Schließen-Button. Längere Hinweise
  bleiben bis zum Schließen oder zur nächsten Aktion lesbar; kein Layoutsprung
  und kein automatischer Fokuswechsel.
- Stilabhängige Hintergrundanimationen wie auf der Hauptseite: Funken (Warm),
  gleitende Linien (Minimal), Zeichenregen (Technisch), Farbnebel (Soft).
  Über einen Slide-Toggle abschaltbar; bei reduzierter Bewegung, erzwungenen
  Systemfarben und im Druck ausgeblendet. Canvas und Animationen werden lokal
  aus `../shared/background*` erzeugt und gehören nie zum exportierten Codebild.
- 108 bwip-js-Formate mit jeweils eigener lokalisierter Seite, Suche und Kategorien.
- QR, Data Matrix, Aztec, PDF417, Code 128, EAN/UPC, GS1, HIBC und Postformate.
- Beispiele und geprüfte Encoder-Vorgaben für Spezialformate; automatische Vorschau.
- PNG-/SVG-Downloads, Modulskalierung 1–4 und optionale Beschriftung für **alle**
  Formate, auch QR. Die Modulskalierung ist ein nativer Schieberegler (1×–4×)
  unter dem Beschriftungs-Toggle, mit Tastatur- und Touch-Bedienung. Formatgetreue Codes auf weißem Hintergrund (Ultracode mit
  farbigen Modulen), feste Sicherheitsränder.
- QR-Assistenten unter `/{lang}/wifi/`, `/vcard/`, `/email/` und `/phone/`:
  zweckbezogene Formulare, UTF-8/Sonderzeichen-Maskierung, Beispieldaten,
  PNG-/SVG-Downloads und Bild-URLs über denselben `qrcode`-API-Endpunkt.
  WLAN: WPA/WPA2 Personal oder offen, optional versteckte SSID.
  Kontakte: vCard 3.0 mit UTF-8-sicherer Zeilenfaltung. E-Mail: ein Empfänger,
  optional Betreff/Nachricht. Telefon: internationale Nummer mit Ländervorwahl.
- Lokaler Bildleser unter `/{lang}/read/`: Dateiauswahl/Drag-and-drop für PNG,
  JPEG oder WebP bis 10 MiB, 16 Megapixel und 8192 Pixel pro Seite. Skalierung
  auf höchstens 2048 Pixel pro Seite, ZXing WASM (Reader, vollständig selbst
  gehostet) in einem abbrechbaren Worker mit
  12-Sekunden-Zeitlimit. Bis zu 32 Codes pro Bild, auch gemischte Formate und
  invertierte/gedrehte Symbole. Gleiche Inhalte an verschiedenen Positionen
  bleiben getrennte Ergebnisse. Pro Code kopieren/TXT herunterladen oder alle
  Ergebnisse zusammen exportieren. Optionaler Kamera-Scan nach explizitem Start
  und Browser-Freigabe (HTTPS/localhost), bevorzugte Rückkamera und Kameraauswahl.
  Ein erfolgreicher Frame liefert bis zu 32 Codes und stoppt die Kamera. Stopp,
  Bildauswahl, Tabwechsel und Verlassen beenden alle Tracks und den Worker;
  verspätete Freigaben werden ebenfalls sofort beendet. Kein Ton, keine
  Videoaufzeichnung, Uploads, automatischen Linkaufrufe oder Speicherung von
  Inhalten. PDFs werden nicht angenommen.
- EPC/GiroCode unter `/{lang}/epc/`: Empfänger, IBAN, BIC, optional EUR-Betrag,
  Verwendungszweck oder RF-Referenz. Keine Zahlungsausführung, keine Bankanbindung.
  Kein Werbeskript auf dieser Seite. Banking-App-Kompatibilität praktisch testen.
- Öffentliche Bild-API im vorhandenen Backend, ohne Datenbankzugriffe/Anmeldung.
- Sitemap, hreflang, Social Preview, Favicon, Nutzungshinweise und Lizenzinventar.

Katalog und browserfähige Validierungs-/Renderinglogik liegen in
`../backend/src/barcode-catalog.ts` bzw. `barcode-core.ts`. Frontend und API nutzen
sie gemeinsam. Das Backend kann weiterhin eigenständig gebaut/verpackt werden;
der statische Frontend-Build braucht diese beiden Quelldateien.

### Bewusste Grenzen

Die niedrigstufigen Encoder `raw` und `symbol` sind keine normalen Datenformate
und werden nicht angeboten. Schweizer QR-Rechnungen benötigen eine eigene
fachliche Validierung und sind noch nicht enthalten. WLAN-Enterprise-/WPA3-only-
Konfigurationen, Telefon-Durchwahlen und Empfängerlisten werden von den QR-
Assistenten nicht angeboten; freier QR-Inhalt ist weiterhin möglich. Der Bildleser
unterstützt nicht alle 109 Generatorformate und ersetzt keine Sicherheitsprüfung.
Spezialformate verwenden die dokumentierten Beispiele/Encoder-Vorgaben von
bwip-js 4.11.4. Produktnummern werden nicht vergeben. Nicht jedes Format ist mit
jedem Scanner lesbar. Für produktive Druckanwendungen sind fachliche Prüfung,
passende physische Abmessungen und Scantests erforderlich. Beschriftungen nutzen
eingebettete Inconsolata-Glyphen; nicht alle Unicode-Zeichen sind darstellbar.

EPC verwendet UTF-8, Version 002, Fehlerkorrektur M und die kleinstmögliche QR-Version (höchstens 13); die
Nutzdaten sind auf 331 Bytes begrenzt. IBAN-Länder-/Längen-/MOD97-Prüfung, BIC-
Syntax, Betrag, RF-Prüfziffern und Textgrenzen werden geprüft. Die IBAN-Prüfung
weist keine Kontoinhaberschaft oder Erreichbarkeit nach. Zahlungsdaten zusätzlich
im Klartext auf der Rechnung angeben und vor Freigabe in der Banking-App prüfen.
Referenz: [EPC069-12](https://www.europeanpaymentscouncil.eu/document-library/guidance-documents/quick-response-code-guidelines-enable-data-capture-initiation).

## Lokal starten und prüfen

Node.js >=24.17.0, npm und Python 3 für Deployment-ZIPs. Browserprüfungen benötigen
Playwright Chromium (`npx playwright install chromium`, falls noch nicht vorhanden).

```sh
cd barcode
npm ci
npm run dev -- --port 4439
npm run build
npm test                         # prüft die gebauten Seiten
npm run test:e2e                 # Desktop/Mobil, tatsächliche ZXing-Scan-Roundtrips
```

In VS Code: **Run: Barcode (Port 4439)**. Die Bild-URLs verweisen dort auf das
lokale Backend an Port 4340; ohne Backend funktionieren Vorschau und Downloads.

Vom Repository-Hauptverzeichnis:

```sh
npm --prefix backend run check
npm --prefix backend test
node --test scripts/build-all.test.mjs scripts/launch-config.test.mjs
node scripts/build-all.mjs       # Backend + 12 Websites, jeweils inklusive ZIP
python3 scripts/package-dist.py barcode
```

Das ZIP liegt unter `barcode/dist/barcode-deploy.zip`. Es enthält nur statische
Dateien; die Bild-API wird separat mit `backend/releases/jacktools-backend.zip`
ausgeliefert. Keine automatischen DNS-, Server- oder Deployment-Änderungen.

## Bild-API

Standardbasis: `https://backend.jacktools.net/api/v1/barcode`.
Die Oberfläche erstellt URLs, ruft sie jedoch nicht automatisch ab.

```text
GET /api/v1/barcode/qrcode.png?text=https%3A%2F%2Fjacktools.net&scale=3&label=1
GET /api/v1/barcode/code128.svg?text=ABC123&label=0
GET /api/v1/barcode/epc.png?name=Erika%20Muster&iban=DE89370400440532013000&amount=12.50&message=Rechnung%2042&label=1
```

- `{type}` entspricht den Seiten-IDs/Katalogeinträgen oder `epc`.
- Endung `.png` oder `.svg`. Parameter `scale=1..4` (Standard 3) und
  `label=0|1` (API-Standard 0).
- Normale Codes: `text`. EPC: `name`, `iban`, optional `bic`, `amount`, `message`
  **oder** `reference`. Dezimalkomma oder Dezimalpunkt; keine Tausendertrennzeichen.
- Alle Parameterwerte URL-codieren. Unbekannte/doppelte Parameter werden abgelehnt.
  Keine frei übergebbaren Encoder-Optionen, Farben, Schriften oder Bildabmessungen.
- Grenzen: 2048 UTF-8-Bytes Eingabe, 4096 Pixel je Seite, 4 Mio. Pixel Fläche,
  12.000 Zeichen Anfrage-URL; zusätzlich Grenzen des jeweiligen Encoders.
- Pro Backendprozess 60 Abrufe/IP/Minute, insgesamt 240/Minute, höchstens zwei
  gleichzeitig laufende Ausgaben. Für mehrere Prozesse zusätzlich am Proxy begrenzen.
- HTTP 400 bei Eingabefehlern (JSON `{error: "…"}`), 414 bei überlanger URL,
  429 bei Abrufbegrenzung, 503 bei Überlastung. Niemals Rohfehler mit Eingabedaten.
- `Cache-Control: no-store`, `X-Robots-Tag: noindex, nofollow`,
  `Cross-Origin-Resource-Policy: cross-origin`; keine Cookies und keine
  Anwendungsprotokollierung der Inhalte. Die API greift keine externen URLs ab.

### Word und Datenschutz

Direkte PNG-URLs sind für verknüpfte Bilder gedacht. Ob Word sie lädt/aktualisiert,
hängt von Version, Plattform und Sicherheitseinstellungen ab. PNG herunterladen
und als eingebettete Datei einsetzen ist die verlässlichere Alternative.

**Bild-URLs enthalten die Daten im Klartext.** Abrufe senden sie an den Server;
URL-Verlauf, Dokumente, Proxy-/Hosting-/Fehlerprotokolle können sie speichern.
`no-store` verhindert weder diese Protokolle noch die Speicherung in Word.
Für Bankdaten den lokalen Download bevorzugen. Vor Veröffentlichung Access-Logs
für die API an **allen** beteiligten Proxy-/Hostingebenen deaktivieren bzw.
Querystrings entfernen. Die Anwendung selbst schreibt keine Nutzdatenprotokolle.
Die IP-basierten Abrufzähler liegen nur temporär im Arbeitsspeicher.

## Hosting

1. Statischen Build im Document Root von `barcode.jacktools.net` entpacken; DNS/HTTPS
   wie bei den anderen Tools einrichten.
2. Aktualisiertes Backend separat installieren/deployen. Die Standard-Bild-URLs
   funktionieren dann über `backend.jacktools.net`.
3. Optional für Bild-URLs unter **derselben Barcode-Domain** die Serverweiterleitung
   aus `hosting/nginx.conf.example` konfigurieren und vor dem Frontend-Build setzen:

   ```sh
   PUBLIC_BARCODE_API_URL=https://barcode.jacktools.net/api/v1/barcode npm run build
   ```

4. API-Logging auch auf dem Backend-VHost prüfen. Die Beispieldatei ist nur eine
   Servervorlage und wird nicht automatisch installiert oder ins ZIP kopiert.

## Abhängigkeiten/Lizenzen

bwip-js (MIT), BWIPP (MIT) und eingebettete Schriften/Drittbestandteile stehen im
lokalen, buildgenerierten Lizenzinventar unter `/{lang}/licenses/`. ZXing wird nur
als Entwicklungsabhängigkeit für Scanprüfungen genutzt und nicht im Generator
gebündelt. Die Toolchain entspricht den anderen Astro-Tools; bestehende transitive
npm-Audit-Hinweise der Toolchain werden nicht mit einem erzwungenen Downgrade oder
ungeprüften Major-Upgrade behoben.

## Startseite und Formatauswahl

Die Startseiten (`/` und `/{lang}/`) enthalten ausschließlich die Formatauswahl
und sichtbare, lokalisierte Orientierungstexte, keinen voreingestellten Generator
und keine Bild-URL-Eingaben. Sechs häufig benötigte Formate sind direkt sichtbar;
weitere Codetypen lassen sich auch ohne JavaScript über eine native Aufklappliste
erreichen. Die Suche findet Namen und typische Einsatzzwecke (z. B. „Lager“ oder
„Rechnung“), unabhängig von Großschreibung, Akzenten und Bindestrichen.
Sie liest keine hochgeladenen Codes und ist kein Scanner.

Die Generatoren bleiben unter `/{lang}/{type}/`. Jeder Typ hat eine kurze
Einsatzbeschreibung und eigene Metadaten. Fachlich verwandte Spezialformate
werden über redaktionelle Profile in `src/lib/format-information.ts` eingeordnet;
GS1-, HIBC- und Composite-Varianten bleiben ausdrücklich von generischen Codes
getrennt. Die Startseite lädt das Encoder-/Download-JavaScript nicht.

## Formatspezifische Inhalte und SEO

Jede Generatorseite besitzt einen serverseitig gerenderten Beschreibungstext zu
Eigenschaften und Verwendung statt des allgemeinen Anleitung-/Werbetextblocks.
`src/lib/format-descriptions.ts` pflegt die Texte und technischen Referenzen in
allen vier Sprachen. Composite- und HIBC-Varianten kombinieren die Erklärung
ihres konkreten Datenträgers mit den jeweiligen strukturierten Datenanforderungen.
Neue Katalogeinträge brauchen ebenfalls vollständige Beschreibungen; fehlende
Texte brechen den Build ab, statt eine allgemeine SEO-Ersatzbeschreibung auszugeben.

`src/lib/barcode-seo.ts` bildet daraus individuelle Titel und Meta-Beschreibungen.
H1, Social-Metadaten und WebApplication-Daten verwenden dieselben Angaben;
zusätzlich gibt es BreadcrumbList-Daten. Canonicals, Sprachalternativen und die
Sitemap bleiben erhalten. Rechtliche Seiten und Lizenzen bleiben `noindex`.
Tests prüfen alle 109 Formate × vier Sprachen auf Vollständigkeit, eindeutige
Texte/Metadaten und den Verzicht auf den entfernten Standardtext. Suchrankings
oder bestimmte Suchergebnis-Darstellungen werden dadurch nicht garantiert.
