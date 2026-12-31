# JackDoku · Klang

- **Musik:** eigens für JackDoku mit Sound erzeugtes instrumentales Ambient-Stück,
  90 Sekunden Ausgangsmaterial: ruhiges Filzklavier, weiche Glas-/Mallet-Akzente,
  warme Flächen und dezenter Bass. Keine fremden Aufnahmen oder Musikvorlagen.
- **Spielfassung:** `public/audio/jackdoku-calm.mp3`, ca. 1,2 MB. Die letzten drei
  Sekunden werden mit den ersten drei Sekunden linear überblendet; der daraus
  entstehende 87-Sekunden-Loop startet bei Sekunde drei des Originals. MP3-VBR,
  Stereo. Original-WAV und zugehörige Fortsetzungsdatei bleiben außerhalb des
  Deployment-Verzeichnisses aufbewahrt.
- **Effekte:** kurze, weich ein- und ausgeblendete Web-Audio-Signale für Auswahl,
  Eintragen, Notizen, Radieren, Rückgängig, Hinweis, Prüfung/Konflikt und Abschluss.
  Normales Eintragen verrät keine versteckte Lösung; nur bereits sichtbare
  Konflikte erhalten ein anderes Signal.
- **Bedienung:** getrennte Geräusch-/Musikschalter im Einstellungsdialog, beide anfänglich
  an. Speicherung mit der Darstellung in `jacktools.jackdoku.settings.v1`.
  Keine Wiedergabe und kein Musikdownload beim Laden der Seite oder vor der
  ersten Nutzerinteraktion. Musik läuft nur während des aktiven Rätselns.
- **Lebenszyklus:** Musik fadet beim Pausieren aus und setzt beim Fortsetzen an
  derselben Position ein. Tabwechsel und Bestätigungswiderruf pausieren ebenfalls.
  Klangquellen werden beendet und getrennt, der Audiokontext wird bei Inaktivität
  suspendiert. Verlassen der Seite beendet auch offene Downloads und den Kontext.
  Fehlende Audio-Unterstützung oder eine nicht ladbare Musikdatei blockieren das
  Rätsel nicht. Keine externen Audio-Anfragen oder zusätzlichen Bibliotheken.
- **Prüfung:** Original 90 s, Peak −5,39 dBFS, RMS −25,05 dBFS, keine digitale
  Stille. Loop und MP3 werden auf Dekodierbarkeit, Pegel und Übergang geprüft.
  Die dekodierte MP3 hat 87 s, Peak −6,60 dBFS und RMS −25,83 dBFS; der
  Pegelsprung am Loop-Übergang liegt bei 0,001862 der Vollaussteuerung.
  Automatisierte Tests prüfen Kanäle, Autoplay-Schutz, Schleife/Fortsetzen,
  verspätete Downloads, Fehlerfälle und Aufräumen.

## Zwölf Bild-Musiken

Der Zen-Garten verwendet weiterhin das unveränderte Original. Elf mit Sound
erzeugte instrumentale Fortsetzungsvarianten derselben Originalaufnahme bleiben
bei Filzklavier, weichen Flächen und zurückhaltenden Mallet-Akzenten. Die
unterschiedlichen Klangfarben sind bewusst dezent; keine Stimmen, Schlagzeug,
lauten Naturgeräusche oder dramatischen Steigerungen sind beabsichtigt.

| Bild | Klangrichtung |
| --- | --- |
| Zen-Garten | Ursprüngliches warmes Filzklavier und weiche Glasakzente |
| Bambuswald | Luftige, holzige Mallet- und Marimba-Farben |
| Sanfte Dünen | Warme tiefe Klaviernoten und runde Zupfklänge |
| Bergsee | Klare, kühle Glasakzente und weite ruhige Flächen |
| Mondküste | Langsam an- und abschwellende Flächen, sanftes E-Piano |
| Sternenruhe | Vereinzelte ferne Glockenfarben und schwebende Akkorde |
| Wolkenmeer | Helle, schwerelose Flächen und absteigende Klavierphrasen |
| Kirschblüten | Zarte Klavierphrasen mit weichen gezupften Akzenten |
| Goldener Herbst | Erdige, warme Akkorde und zurückhaltende Saitenfarben |
| Regen am Fenster | Gedämpfte Klaviertropfen und verhangene Flächen, ohne Regenaufnahme |
| Schwebende Inseln | Luftige Flächen und vereinzelte aufsteigende Glasakzente |
| Glühwürmchenwiese | Kleine warme Mallet-/Glockenlichter über ruhigen Pads |

### Auswahl und Lebenszyklus

- `src/lib/jackdoku-music.ts` ordnet jedem Bild genau eine feste lokale MP3 zu.
  Es gibt keine zusätzlichen Einstellungen oder externen Player.
- Ohne Bild wählt `beginGame()` zufällig aus allen zwölf Stücken. Das gilt bei
  einem neuen freien Spiel/Tagesversuch sowie dem ersten Fortsetzen einer
  gespeicherten Partie nach einem Seitenaufruf. Ein normaler Pause-/Fortsetzen-
  Vorgang behält Stück und Position. Wiederholte Zufallsauswahl darf dasselbe Stück ergeben.
- Ein Bildwechsel übernimmt dessen Musik; die reine Änderung von Bewegung,
  Zahl/Symbol/Farbe, Brett oder Steinen ändert die Musikauswahl nicht.
- Nur aktive, musikfähige Partien laden das gewählte Stück. Eine stumme Partie,
  die Galerie und das Startmenü laden nicht vorsorglich alle Musiken.
- Einzelne Quell-Gains erlauben weiches Aus-/Einblenden, ohne ausklingende
  Quellen wieder lauter zu machen. Es bleibt nur ein aktueller dekodierter
  Puffer; maximal drei kurzzeitig überlappende Quellen begrenzen den Speicher.
  Veraltete Downloads und bereits laufende alte Decoder dürfen nach Bildwechsel
  keinen Puffer einsetzen. Ein nicht ladbares Bild-Stück fällt einmal auf das
  Original zurück; auch dessen Ausfall blockiert das Rätsel nicht.

### Dateien und Exportprüfung

- Neue MP3s: `public/audio/jackdoku/<bild-id>.mp3`, jeweils 57 Sekunden, Stereo,
  48 kHz, LAME VBR Qualitätsstufe 3, ungefähr 0,75–0,84 MB pro Stück.
  Die 48-kHz-Exporte vermeiden zusätzliche Resampling-Padding-Samples am Loop-Ende.
- Jeweils 60 Sekunden neues Ausgangsmaterial: Die letzten drei Sekunden werden
  samplegenau linear mit den ersten drei überblendet. Der 57-Sekunden-Loop
  beginnt bei Sekunde drei und endet mit dem überblendeten Anfang bis Sekunde drei.
- Pegelziel ist das bestehende Original (RMS ungefähr −25,83 dBFS), mit
  ausreichendem Peak-Headroom. Beim Bergsee begrenzt der Headroom den RMS-Wert
  auf etwa −26,67 dBFS. Keine Peak-Normalisierung auf maximale Lautstärke.
- Alle MP3s wurden dekodiert und auf Dauer, Pegel und Naht geprüft. Die neuen
  Loop-Nähte liegen zwischen 0,00015 und 0,00275 der Vollaussteuerung.
  Hörprüfung war in dieser Umgebung nicht verfügbar; Messungen ersetzen keine
  abschließende klangliche Beurteilung im Spiel.
- Unveränderte Original-WAVs und die jeweils passenden Fortsetzungsdateien
  bleiben außerhalb des Deployment-Verzeichnisses aufbewahrt. Öffentliche
  Exportdaten/Klangrichtungen: `music-themes.json`; keine Fortsetzungsdateien,
  temporären Downloadlinks oder internen Generierungskennungen im Deployment.
- Tests: `jackdoku-audio.test.ts`, `jackdoku-theme-music.spec.ts` und die
  bestehenden Audio-/Einstellungsprüfungen in `jackdoku.spec.ts`.
