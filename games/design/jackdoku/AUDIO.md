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
