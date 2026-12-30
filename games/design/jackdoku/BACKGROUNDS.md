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
- Im Pausenmenü regelt „Transparenz“ die Oberflächen von Spielfeld, Zahlentasten,
  Werkzeugen und HUD in 5-%-Schritten von 0 bis 70 %. Standard 0 % erhält die
  bisherige Ansicht; der Wert liegt als `transparency` im selben Einstellungsschlüssel.
  Die Änderung betrifft keine Rätselwerte, Hilfezähler oder Spielstände.
- Nur Hintergründe werden durchsichtig, nicht ganze Elemente: Zahlen und Symbole
  behalten kontrastreiche helle Unterlagen, Farben mindestens 65 % Deckkraft.
  Werkzeugbeschriftungen behalten eine dunkle Unterlage; Raster, Fokus, Auswahl,
  Prüfleuchten und Fehler bleiben deckend. Nur zwei gemeinsame Glasschichten
  nutzen einen dezenten Blur, nicht jede einzelne Kachel.
- Menü und Bestätigungsdialoge bleiben unverändert lesbar. Ohne Bild funktioniert
  der Regler ebenfalls; er verändert nicht die Motivwahl. Native Hochkontrastfarben
  deaktivieren den Glaseffekt. „Lokale Spieldaten löschen“ setzt auch Transparenz zurück.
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
