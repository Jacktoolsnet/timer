# JackDoku · Ruheorte

Zwölf eigenständige, neu mit dem eingebauten **image_gen**-Tool erzeugte Motive:
Zen-Garten, Bambuswald, sanfte Dünen, Bergsee, Mondküste, Sternenruhe, Wolkenmeer,
Kirschblüten, goldener Herbst, Regen am Fenster, schwebende Inseln und
Glühwürmchenwiese. Keine Stockbilder, Schriften oder vorgerenderten Spielelemente.

## Bilddateien und Prompts

- Alle finalen Assets liegen unter `public/images/jackdoku/backgrounds/`:
  `<id>.webp` (Desktop), `<id>-mobile.webp` (960×540) und
  `<id>-thumb.webp` (320×180). Die großen Bilder werden nicht hochskaliert.
- Die vollständige gemeinsame Promptvorlage und die zwölf Szenenbeschreibungen
  stehen in `background-prompts.json`. Methode: zwölf einzelne Aufrufe des
  eingebauten Bildwerkzeugs, kein CLI-/API-Fallback. Original-PNGs bleiben im
  lokalen Verzeichnis für generierte Bilder erhalten; das Deployment nutzt nur
  die komprimierten WebP-Fassungen.
- Erst das gewählte Motiv lädt als großes Bild. Kleine Geräte bekommen über
  `<picture>` die mobile Fassung; die Galerie lädt kleine, lazy Vorschaubilder.

## Bedienung und Darstellung

- Eigene Galerie aus dem Pausenmenü, mit zwölf Bildkarten und „Ohne Hintergrund“.
  Ein nativer Radiobutton pro Motiv unterstützt auch die Tastatur. Zurück bzw.
  Escape führen nur ins Pausenmenü, nicht direkt ins laufende Rätsel.
- Standard bleibt der bisherige schlichte Hintergrund. Die Auswahl und der
  separate Animationsschalter werden im bestehenden Schlüssel
  `jacktools.jackdoku.settings.v1` gespeichert, zusammen mit Darstellung und Ton.
- Zahlen, Symbole und Farben des Rätsels bleiben unverändert und undurchsichtig.
  Bei einem Bild erhält die Bedienleiste eine dunkle, gut lesbare Unterlage.
  Der Header und die Vollbildansicht behalten ihre gewohnten Bedienelemente.

## Dezente Bewegung

- Nebelschleier: Zen-Garten, Bergsee, Wolkenmeer, schwebende Inseln.
- Licht-/Staubpartikel: Bambus und Dünen; feines Schimmern an der Mondküste.
- Langsames Sternenleuchten, fallende Blüten/Herbstblätter, feine Regentropfen
  sowie warme, langsam schwebende Glühwürmchen für die übrigen Motive.
- Nur CSS-Transformationen und Deckkraft, kein Canvas oder JavaScript-Frame-Loop,
  kein Kameraschwenken, kein Zoom und keine hektischen Blitze. Maximal 24 kleine
  Partikel; auf schmalen Geräten maximal zwölf.
- „Bewegung reduzieren“ im Betriebssystem überschreibt die Animationen, ohne
  die gespeicherte Nutzerpräferenz zu löschen. Bei unsichtbarem Tab werden die
  Bewegungsebenen ausgeblendet. Der Animationsschalter ist bei „Ohne Hintergrund“
  bzw. systemweit reduzierter Bewegung deaktiviert. Standbilder bleiben sichtbar.
- Auswahlwechsel blenden kurz über. Spät eintreffende Bilder einer alten Auswahl
  werden verworfen. Ein defektes Bild verhindert weder Menü noch Rätsel; es gibt
  keine externen Bildanfragen oder zusätzlichen Laufzeitbibliotheken.
