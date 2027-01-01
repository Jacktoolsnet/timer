# CalcuFighter — Assets und Herkunft

## Visuelles Ziel

- Freigegebener Entwurf: `gameplay-design-v1.png` in diesem Ordner.
- Umsetzung: `games/public/images/calcu-fighter/dojo.webp` (leere Dojo-Bühne), `mark.svg` (eigene skalierbare Grafik), `preview.webp` (Illustration für die Übersicht).
- Dojo mit dem integrierten Bildgenerator erstellt. Aus dem freigegebenen Bild wurden die UI, Figuren und Effekte durch Bildbearbeitung entfernt; als eigenständige Hintergrundgrafik neu ausgearbeitet.
- Hintergrund-Prompt: "Create a production game BACKGROUND ASSET using the provided approved game screenshot as the exact visual reference. Preserve the illustrated dojo scene's art style, colors, warm sunset lighting, bamboo, paper lanterns, wooden beams, distant Japanese-inspired mountain landscape, math-symbol hanging scroll at left, decorative scroll at right, and padded terracotta-red training platform. REMOVE BOTH fighters and ALL their shadows, motion effects and flying particles. REMOVE ALL user interface completely: no title, no logo, no health bars, no text header, no maths question panel, no answer buttons, no timer or icons. The final image is ONLY the uninterrupted empty dojo stage and scenery, filling the entire wide image edge-to-edge. Wide approximately 2.7:1 composition. Upper 75% shows the background windows, mountains and wooden architecture; lower 25% shows the large clean padded training platform viewed at the same side-on stage angle as the reference. Keep a wide open central performance area for two separately rendered stickmen. No people, no characters, no silhouettes, no weapons, no interface borders, no random letters. The scroll at left may preserve the four simple math symbols + − × ÷ as painted decoration. Beautiful detailed hand-painted 2D game environment matching this reference very closely, not photorealistic and not voxel/pixel art."
- Spielfiguren: eigene animierte 2D-Zeichnungen in `calcu-fighter-renderer.ts` mit prozeduralem Gelenk-Rig und 20 Bewegungsprofilen in `calcu-fighter-motion.ts`, keine fremden Charaktere oder Sprite-Pakete.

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
