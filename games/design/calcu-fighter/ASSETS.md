# CalcuFighter — Assets und Herkunft

## Visuelles Ziel

- Freigegebener Entwurf: `gameplay-design-v1.png` in diesem Ordner.
- Umsetzung: `games/public/images/calcu-fighter/dojo.webp` (leere Dojo-Bühne), `mark.svg` (eigene skalierbare Grafik), `preview.webp` (Illustration für die Übersicht).
- Dojo mit dem integrierten Bildgenerator erstellt. Aus dem freigegebenen Bild wurden die UI, Figuren und Effekte durch Bildbearbeitung entfernt; als eigenständige Hintergrundgrafik neu ausgearbeitet.
- Hintergrund-Prompt: "Create a production game BACKGROUND ASSET using the provided approved game screenshot as the exact visual reference. Preserve the illustrated dojo scene's art style, colors, warm sunset lighting, bamboo, paper lanterns, wooden beams, distant Japanese-inspired mountain landscape, math-symbol hanging scroll at left, decorative scroll at right, and padded terracotta-red training platform. REMOVE BOTH fighters and ALL their shadows, motion effects and flying particles. REMOVE ALL user interface completely: no title, no logo, no health bars, no text header, no maths question panel, no answer buttons, no timer or icons. The final image is ONLY the uninterrupted empty dojo stage and scenery, filling the entire wide image edge-to-edge. Wide approximately 2.7:1 composition. Upper 75% shows the background windows, mountains and wooden architecture; lower 25% shows the large clean padded training platform viewed at the same side-on stage angle as the reference. Keep a wide open central performance area for two separately rendered stickmen. No people, no characters, no silhouettes, no weapons, no interface borders, no random letters. The scroll at left may preserve the four simple math symbols + − × ÷ as painted decoration. Beautiful detailed hand-painted 2D game environment matching this reference very closely, not photorealistic and not voxel/pixel art."
- Spielfiguren: eigene animierte 2D-Zeichnungen in `calcu-fighter-renderer.ts` mit prozeduralem Gelenk-Rig und 28 gemeinsamen Bewegungsprofilen (24 Duellprofile und 18 Dojo-Sequenzen mit vier Dojo-exklusiven Ergänzungen) in `calcu-fighter-motion.ts`, keine fremden Charaktere oder Sprite-Pakete.

## Ton

- Musik mit dem Sound-Plugin generiert, keine bestehende fremde Melodie angefordert oder nachgebaut.
- Prompt: "Original instrumental background loop for a friendly children's mathematics martial-arts game called CalcuFighter. Warm sunlit Japanese-inspired dojo, playful confident training energy, not aggressive or tense. Around 104 BPM, light taiko and hand percussion groove, warm marimba, plucked koto-like strings and bamboo flute accents, restrained rounded bass and soft electronic sparkle. A fresh original cheerful melodic identity with two contrasting sections, returning to the opening groove near the end. Clear steady pulse, soft dynamics leaving room for thinking and small game sound effects, no vocals, no speech, no recognizable existing music. Short natural lead-in and a clean musical loop-compatible ending."
- Export: 80 Sekunden, `games/public/audio/calcu-fighter/dojo.mp3`. Original-WAV und private Fortsetzungsdatei werden außerhalb des öffentlichen Repositorys im lokalen Codex-Audioarchiv aufbewahrt.
- Export vollständig dekodiert und auf Pegel geprüft: mittlerer Pegel −23,4 dB, Spitze −5,2 dB vor der zusätzlichen Lautstärkeabsenkung im Spiel. Keine Behauptung einer vollständigen auditiven Abnahme.
- Geräusche: eigene kurze Web-Audio-Effekte für Antippen, Countdown, Go, Wind-/Trefferbewegung und Ergebnis. Keine Geräusche, Musikdownloads oder AudioContext-Erzeugung vor einer Start-Interaktion.

### Erweiterte Sparring-Geräusche

- Eigene prozedurale Wind-, Handschuh- und Mattenimpulse, keine zusätzlichen Musikstücke oder fremden Samples. Die bestehende Sound-Plugin-Musik bleibt unverändert.
- Je Bewegungsprofil werden kurze Windgeräusche vor den Kontaktpunkten und weich gedämpfte Trefferklänge an den Kontaktpunkten ausgelöst. Kombinationen haben mehrere Klangkontakte, aber nur eine Punktewertung.
- Ereignisse folgen der aktiven Animationszeit statt vorab geplanter Browser-Timeouts. Pause, Deaktivierung der Geräusche und Verlassen beenden aktive bzw. vorgemerkte Effektstimmen; beim Fortsetzen werden vergangene Treffer nicht wiederholt.
- Automatisiert auf Kanaltrennung, Abbruch, Kontakte und Wiederaufnahme geprüft; Hörabnahme auf echten Geräten bleibt sinnvoll.

### Duellabschluss

- Eigene prozedurale Abwehr-/Konterchoreografie, Dreierkombination und gegliederte Fall-/Mattenpose. Keine fremden Animationsclips, Fotos oder Motion-Capture-Daten verwendet.
- Kurzer gedämpfter Abwehrklang und weicher Mattenaufprall ebenfalls mit Web Audio erzeugt. Bestehende Musik bleibt unverändert. Kein Blut und keine Knochenbruch- oder Schmerzgeräusche.
- Klangkontakte folgen auch hier der aktiven Animationszeit. Eine Unterbrechung bzw. ein Fortsetzen wiederholt keine bereits abgespielten Kontakte und verändert die Wertung nicht.

## Fünf Dojos

- Plus verwendet weiterhin `games/public/images/calcu-fighter/dojo.webp` und `games/public/audio/calcu-fighter/dojo.mp3`.
- Vier neue, eigenständige leere Kulissen mit dem integrierten Bildgenerator erstellt; die vorhandene Kulisse diente als Referenz für Stil, Bildausschnitt und Bühnenperspektive. Keine fremden Figuren oder Marken. Export als WebP (Qualität 86):
  - `games/public/images/calcu-fighter/dojos/minus.webp` — mondhelle blaue Bühne.
  - `games/public/images/calcu-fighter/dojos/multiply.webp` — Berg-/Stein-/Holzdojo.
  - `games/public/images/calcu-fighter/dojos/divide.webp` — türkisfarbener Wassergarten.
  - `games/public/images/calcu-fighter/dojos/mixed.webp` — violett-korallenfarbenes Laternendojo.
- Vier neue originale Instrumentalstücke mit dem Sound-Plugin generiert, je 64 Sekunden. Keine bestimmte geschützte Komposition, Melodie oder Aufnahme angefordert. MP3-Exporte mit kurzen Ein-/Ausblendungen und angeglichener Lautstärke:
  - `games/public/audio/calcu-fighter/dojos/minus.mp3` — ruhig, 76 BPM, sanfte Zupfklänge/Flöte.
  - `games/public/audio/calcu-fighter/dojos/multiply.mp3` — zuversichtlich, 96 BPM, Holzperkussion/Marimba.
  - `games/public/audio/calcu-fighter/dojos/divide.mp3` — fließend, 78 BPM, E-Piano/Glasklänge.
  - `games/public/audio/calcu-fighter/dojos/mixed.mp3` — verspielt, 90 BPM, Marimba/Flöte/Handperkussion.
- Vollständige Bild- und Musikprompts, lokale generierte Originalbildpfade und veröffentlichte Assetpfade stehen in [`dojo-assets.json`](./dojo-assets.json). Die Musik-Originale (WAV samt zugehöriger DAT-Fortsetzungsdatei) liegen privat außerhalb des Repositorys im lokalen Codex-Audioarchiv.
- Alle vier MP3-Dateien vollständig dekodiert: 64,032 s; mittlerer Pegel jeweils −23,4 dB, Spitzen zwischen −9,4 und −8,0 dB. Im Spiel zusätzlich auf 32 % abgesenkt. Echte Hörabnahme auf Mobilgeräten bleibt offen; die technische Prüfung ist keine Behauptung einer vollständigen auditiven Abnahme.
- Die anfängliche Holzfigur wurde durch einen eigenen prozeduralen Canvas-Sandsack ersetzt: Deckenhalterung, Kettenglieder, Tragegurte, schattierte Polsteroberfläche, Nähte, Nieten und ein dezenter Zielring. Das Pendeln/Drehen folgt ausschließlich den Kontakten richtiger Techniken/Kombinationen, wird beim Pausieren eingefroren und bei reduzierter Bewegung deaktiviert. Bei falschen Antworten gibt es keinen Gegenschlag. Gürtel, Stirnbänder und Verleihung bleiben eigene Canvas-Grafiken. Der gedämpfte Sandsack-Ton ist ein kurzer eigener Web-Audio-Effekt, kein fremdes Sample; die fünf Original-Musikstücke bleiben unverändert.


### Bewegungsreferenzen

- Vom Nutzer bereitgestellte Judo- und Karate-Übersichtsbilder (`judo.png`, `Poster-Karate-Techniken-9380001-30.webp`) dienen nur der visuellen Orientierung für Deckung, Gelenke und unterschiedliche Bewegungsfamilien. Keine Poster, Logos oder ausgeschnittenen Zeichnungen werden ins Spiel übernommen.
- Ergänzende offizielle Orientierung: [England Boxing Coaching Handbook, Teil 1, Grunddeckung](https://www.englandboxing.org/wp-content/uploads/2026/02/EB_Boxing-Coaching-Handbook-Part-1_09_02_26.pdf#page=67), [IJF: O-goshi](https://judo.ijf.org/techniques/o-goshi) und [IJF: De-ashi-harai](https://judo.ijf.org/techniques/de-ashi-harai). Die Wurfszenen sind vereinfachte, eigene Zweifiguren-Choreografien, keine originalgetreue Lehrdarstellung.
- Ausschließlich eigene prozedurale Schlüsselposen und Zwei-Knochen-Interpolation; keine fremden Animationsclips, Motion-Capture-Daten oder neuen Bild-/Audioassets. Sandsack bleibt unangreifender Trainingspartner; Würfe werden ausschließlich mit dem Duellgegner gezeigt.

- Erweiterung des Sandsacktrainings: zusätzliche eigene Schlüsselposen für Tiefkick, Kniestoß und zwei Faust-/Fußkombinationen; keine neuen Bild-, Musik- oder Fremdassets. Getrennte Pendel-/Dreh-/Polsterimpulse und eine freundliche Enttäuschungsanimation sind rein prozedural. Bestehende eigene Sandsackgeräusche erhalten für Fuß-/Knietreffer einen tieferen Klang.


### Schiedsrichter und Meister

- Eigene prozedurale Canvas-Figuren auf dem vorhandenen Zwei-Knochen-Rig: frontaler Schiedsrichter mit gestreiftem Oberteil, offenen Handgesten und farbiger +1-Plakette; Meister mit hellem Gi, schwarzem Stirnband, Bart, Geh-/Anlegebewegung und eigenem Abstand zum Spieler. Keine neuen fremden Bilder, Sprites oder Animationsdaten.
- Prüfungsankündigung als eigene inline-SVG-Stirnbandgrafik. Verleihungsband, Glanz und Konfetti werden direkt gezeichnet. Vorhandene originale Musik bleibt erhalten; Ankündigung und Belohnung verwenden die bestehenden eigenen Web-Audio-Klänge, keine neuen Musikassets.

- Vom Nutzer bereitgestellte Bewegungsreferenz `schiedsrichter.jpeg`: nur Orientierung für frontale Armgesten; das Bild selbst, seine Zeichnungen und Beschriftungen werden nicht als Spielasset übernommen. Die Figur und alle Posen sind eigene prozedurale Zeichnungen.
