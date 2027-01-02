# JackTools Games

**Aktuell: vollständig werbefrei (26. Dezember 2026).** Werbeskripte und
`ads.txt` sind entfernt. Nach dem ZIP-Upload alte Serverdateien zusätzlich
löschen; siehe [AD-FREE.md](../docs/AD-FREE.md).


Eigenständige statische Astro-Seite für **https://games.jacktools.net**. Übernimmt
JackTools-Header, acht Farbpaletten (Terrakotta, Blau, Grün, Orange, Rot, Violett, Türkis, Rosé), vier Darstellungsstile,
automatische/helle/dunkle Darstellung, Schriftgröße, optionale lokale Einstellungen,
Seitenanimationen, stilabhängige Hintergrundanimationen und DE/EN/ES/FR. Impressum, Datenschutz und Nutzungsbedingungen
wie im bisherigen Muster in DE (Original) und EN. Optionale namenlose Bestenliste über das eigenständige JackTools-Backend.

## Spieleinstieg ohne pauschale Volljährigkeitssperre (31. Dezember 2026)

Alle vier Spiele und beide Racer-Rundkurse verlangen vor dem ersten Spielen zwei
separate Slide-Toggles: Datenschutzhinweise zur Kenntnis genommen und Nutzungsbedingungen
akzeptiert. Es gibt weiterhin **keine 18+-Selbstauskunft**. Die Datenschutz-Kenntnisnahme
ist keine Einwilligung in zusätzliche Datenverarbeitung. Speicherung, Veröffentlichung
und andere optionale Funktionen behalten ihre getrennten Entscheidungen.
`GameInformation.astro`, `game-information.ts`, `game-confirmations.ts` und
`game-information-copy.ts` werden von allen Spielen verwendet. Pro Spiel werden nur
die Hinweisversion und beide Bestätigungswerte lokal gemerkt; die Racer-Modi teilen
dieselbe Bestätigung. Neue/ungültige Versionen fragen erneut. Alte Altersmarker werden
entfernt, aber **nie** als neue Bestätigung übernommen. Andere lokale Spieldaten bleiben
unverändert. Ohne Browserspeicher gilt die Bestätigung nur für den aktuellen Besuch.
„Datenschutz & Daten“ öffnet den Dialog erneut. Das Ausschalten eines Schalters nimmt
die Bestätigung sofort zurück, pausiert das Spiel und sperrt den Start. Escape, native
Schließen-Aktionen und ein programmatisches `close()` umgehen fehlende Bestätigungen
nicht. Zur Spielbeschreibung und über X zur Games-Übersicht kann man jederzeit wechseln.
Nach erneutem Bestätigen geht es ins Menü, nicht automatisch zurück ins laufende Spiel.
Das Löschen aller lokalen Website-Daten und das Zurücknehmen in anderen Tabs werden
auch in der geöffneten Partie berücksichtigt.

Öffentliche Ergebnisveröffentlichung bleibt auf ausdrücklichen Wunsch des Betreibers
unverändert verfügbar, einschließlich Robbys ausdrücklich gewählter Sitzungsoption.
Die Dialoge enthalten zusätzlich Datenhinweise und einen Link zur Spiel-Datenschutzerklärung.
Spielen und Lesen vorhandener Bestenlisten sind unabhängig vom Veröffentlichen.
**Noch keine jugendschutz-/datenschutzrechtliche Freigabe für alle Altersgruppen:**
Alterseinstufungen/Kennzeichnung und Veröffentlichungen Minderjähriger müssen vor
öffentlicher Freigabe fachlich geprüft werden. Keine erfundenen USK-Siegel oder Altersstufen.
Offene Punkte und Primärquellen: [Freigabecheck](design/AGE-AND-PRIVACY-REVIEW.md).

## JackDoku – erster Prototyp (29. Dezember 2026)

`/{de,en,es,fr}/jackdoku/` ist das vierte Spiel. Der Katalog verlinkt auf das
fensterfüllende Spiel sowie eine eigene Infoseite. Zahlen, neun SVG-Symbole und
neun semantische Farben sind reine Darstellungen derselben Werte 1–9; ein Wechsel
ändert das Rätsel nicht. Standard sind **Farben, runde Steine und Marmor**; gültige
gespeicherte Einstellungen bleiben erhalten. Die optionale Keramikoptik zeigt eigene Mahjong-inspirierte
Keramiksteine mit elfenbeinfarbenem Körper, kräftig gefärbter glasierter Oberseite,
abgerundeten Kanten und niedriger plastischer Seitenkante – vollständig aus CSS,
ohne Bilder, Ziffern oder Schriftzeichen. Auch Elementtasten, Notizen und
Hinweisvorschau verwenden die Steine; neun Spielfarben und zugängliche Farbnamen
bleiben stabil. Gleiche Werte leuchten zusätzlich an der Steinoberfläche.
Im Einstellungsdialog erlaubt die zweite Icon-Reihe unabhängig von Zahlen/Symbolen/Farben
die Optiken **Flach**, **Keramiksteine** und **Runde Steine** (Standard). Alle neun
Kombinationen gelten für Spielfeld, Elementtasten, Notizen und Hinweisvorschau;
`pieceStyle` wird in den bestehenden lokalen Einstellungen gespeichert und validiert.
Fehlende oder ungültige Einstellungen verwenden runde Steine; „Lokale Spieldaten löschen“
setzt die Optik zurück. Der Wechsel ändert keine Rätselwerte, Hilfen oder Notizen.
Die dritte Icon-Reihe im Dialog wählt das Brettmaterial **Marmor** (Standard), **Holz** oder
**Glas**, unabhängig von Darstellung und Steinoptik (27 Kombinationen).
Marmoradern und Holzmaserung sind eigene, lokal ausgelieferte SVG-Texturen, die über
das ganze Brett laufen; Glas nutzt eine helle getönte Fläche, feste Glanzbänder und
eine dezente Unschärfe des gewählten Hintergrunds. Zell-/Blockgrenzen und tintierte
Markierungen bleiben über dem Material sichtbar. Die Hinweisvorschau übernimmt
dasselbe Material. `boardMaterial` wird lokal gespeichert und validiert, ältere
Einstellungen und das Löschen lokaler Daten verwenden Marmor. Keine neuen Requests
an Dritte, Canvas-Animationen oder Änderungen an Rätseln und Hilfezählern.
Ein identischer, transparenter
Leuchtrahmen markiert das gewählte Feld in allen drei Modi, auch über belegten
Feldern und Notizen. Er fängt keine Eingaben ab; der frühere Pinsel entfällt.
Markierungen, Gleichwert-Leuchten, Prüflicht, Hinweise und aktive Bedienelemente
folgen dem gespeicherten Portal-Farbschema (alle acht Paletten, hell/dunkel) auch
bei laufenden Änderungen. Die neun Spielfarben und rote Fehlersignale bleiben
unverändert; reduzierte Bewegung und Tastaturfokus werden weiter berücksichtigt.

- Das Zahnrad im Header öffnet einen nativen Einstellungsdialog mit Fokusbegrenzung,
  Escape, X und „Fertig“. Zahlen/Symbole/Farben, Steinoptik und Brettmaterial sind
  nur dort wählbar, nicht mehr über der Elementtastatur. Eine dekorative 3×3-Vorschau
  zeigt jede Kombination sofort. Auswahl, Notizen, Fehler und Hilfezähler bleiben
  erhalten, einschließlich eines bereits geöffneten logischen Hinweises.
- Die Elementtastatur deaktiviert einen Wert, sobald er mindestens neunmal auf
  dem Brett steht (Vorgaben eingeschlossen, Notizen ausgenommen). Löschen,
  Ersetzen, Rückgängig, Laden und neue Rätsel berechnen die Verfügbarkeit neu.
  Zahlen, Symbole und Farben teilen dieselben kanonischen Zähler; die Sperre
  betrifft die Schaltflächen, nicht die bestehende freie Tastatureingabe.
- Auch die zwölf Hintergrundmotive, „Ohne Hintergrund“ und die dezente Animation
  sind über eine Vorschaukachel im Einstellungsfenster erreichbar. Die bestehende
  Galerie wird als Unteransicht wiederverwendet, nicht dupliziert. Zurück/Escape
  kehrt zu den Einstellungen zurück; X oder Fertig schließt den ganzen Dialog.
  Vorschau, Speicherung und reduzierte Bewegung bleiben erhalten. Die Galerie liegt
  dauerhaft im Einstellungsdialog; im Pausenmenü gibt es keine zweite Ansicht mehr.
  Rätsel und aktive Spielzeit ändern sich während der Auswahl nicht.
- Die aktive Spielzeit und Musik pausieren während der Einstellungen. Schließen
  stellt exakt den vorigen Spiel-/Menü-/Hinweiszustand wieder her, ohne ein neues
  Rätsel oder zusätzliche Hilfe auszulösen. Fokus und Scrollposition werden
  wiederhergestellt. Widerruf, Verlassen und Seitenwechsel schließen den Dialog
  ohne automatisches Fortsetzen. Native Space-Aktivierung der Headerbuttons bleibt
  von der globalen Pause-Taste getrennt; Space auf dem Spielfeld pausiert weiter.
- Musik und Geräusche sind ausschließlich im Einstellungsdialog unabhängig schaltbar.
  Der Header-Zahnradbutton ist auch aus dem Pausenmenü erreichbar. Im Pausenmenü
  stehen Spielaktionen links sowie Schwierigkeit, Bestwerte und Datenaktionen rechts;
  auf schmalen Bildschirmen folgen die beiden Gruppen untereinander. Keine neuen
  Audiokanäle, Speicherwerte oder Audio-Instanzen.
- 9×9, drei logisch geprüfte Schwierigkeiten: einzelne Kandidaten, versteckte
  Einzelwerte sowie gebundene Kandidaten/Paare. Neun selbst erstellte Vorlagen
  werden durch Sudoku-erhaltende Zeilen-/Spalten-/Band-/Ziffernpermutationen und
  Transposition variiert. Jede Vorlage hat genau eine Lösung und benötigt kein
  Raten. Die Schwierigkeitsstufe ergibt sich aus dem logischen Solver.
- Manuelle Notizen, Radieren, Rückgängig (bis 60 Aktionen) und
  Markierungen von Zeile/Spalte/Block und gleichen Werten.
  Rückgängig und Radieren stehen als hervorgehobene primäre Aktionen zusammen
  in der ersten zweispaltigen Reihe – auch auf kleinen Bildschirmen mit Icons.
  Notizen und logischer Hinweis folgen darunter, Einträge prüfen bleibt breit. Fehler durch doppelte
  Werte sind sichtbar; erst „Einträge prüfen“ oder ein Hinweis vergleicht mit
  der Lösung. Erfolgreiches Prüfen meldet ein farbschemaabhängiger, nicht
  blockierender Toast mit Häkchen für drei Sekunden, auch im Vollbild.
  Pause, neue Prüfungen, Hinweise und Änderungen entfernen veraltete Meldungen.
  Logische Hinweise erklären die Schritte vor dem Anwenden.
  Direkte Einzelkandidaten nennen die bereits gesetzten Elemente in Zeile,
  Spalte und Block und den verbleibenden Wert. Nach vorgeschalteten Ausschlüssen
  wird ausdrücklich darauf verwiesen; versteckte Einzelwerte nennen ihre Einheit
  und eindeutige Position, nicht einen angeblich einzigen Kandidaten im Feld.
  Die Begründung wird aus dem sichtbaren Gitter und den genannten Schritten
  hergeleitet, nicht aus der Lösung. Das Zielfeld bleibt bis zum Übernehmen mit
  „?“ markiert; der vorgeschlagene Stein steht getrennt darunter.
- Logische Hinweise nutzen eine eigene Ansicht über die gesamte Spielfläche:
  schreibgeschützte Vorschau mit markiertem Zielfeld, nummerierte Begründungen,
  „Hinweis verwenden“ und direkt darunter „Abbrechen“ als gleich breiter,
  sekundärer Button. Der frühere Zurück-Button im Kopf entfällt. Abbrechen/Escape verändert
  keine Einträge; Verwenden setzt genau einen normalen, rückgängig machbaren Wert.
  Hilfe bleibt für die Bestzeit als Unterstützung gezählt. Während des Lesens
  pausieren Uhr und Musik; Header, Vollbild und X bleiben erreichbar.
- Gelöste Rätsel feiern mit einer kurzen, farbschemaabhängigen Lichtspirale von
  der Mitte bis zum Rand. Uhr und Eingaben sind dabei angehalten; reduzierte
  Bewegung überspringt die Animation. Anschließend bietet eine transparente
  Zwei-Icon-Ansicht wie bei Robby Quest „Nochmal“ (neuer Seed, gleiche Schwierigkeit)
  und das vollständige Pausenmenü. Statistik/Bestzeit werden vor der Feier einmal
  gespeichert; Neuladen und abgebrochene Animationen zählen nicht erneut.
- Automatischer lokaler Spielstand inkl. Notizen, Verlauf, aktiver Zeit und
  Hilfestatistik; Neuladen startet pausiert. Hilfezähler werden beim Rückgängig-
  machen nicht zurückgesetzt. Persönliche Bestzeiten gelten nur ohne Hinweise,
  Prüfungen. Frühere Spielstände mit automatischen Kandidaten bleiben als
  unterstützt markiert. Fertige Spielstände zählen nicht doppelt.
- Zwölf ruhige, lokal ausgelieferte Ambient-Musiken passend zu den zwölf Bildern
  und dezente Web-Audio-Effekte. Der Zen-Garten behält die ursprüngliche Musik;
  elf behutsame Variationen greifen Klangfarben und Stimmung der anderen Bilder auf.
  Ohne Hintergrund wird bei einem neuen Spiel bzw. dem ersten Fortsetzen nach
  einem Seitenaufruf zufällig aus allen zwölf Stücken gewählt. Normales Pausieren,
  Darstellungsänderungen oder der Animationsschalter würfeln nicht neu.
  Jeder bewusste Tap zur Feldauswahl wird mit einem kurzen Ton bestätigt, auch
  beim erneuten Antippen desselben Feldes. Der Geräusche-Schalter schaltet ihn stumm.
  Musik und Geräusche sind im Einstellungsdialog unabhängig schaltbar und werden
  gespeichert. Kein Autoplay vor einer Interaktion; Pause und Tabwechsel stoppen
  die Musik, Fortsetzen setzt an derselben Stelle an. Details: `design/jackdoku/AUDIO.md`.
- Zwölf optionale illustrierte Hintergründe, separat auswählbar in einer Galerie
  im Einstellungsdialog. „Ohne Hintergrund“ bleibt Standard. Sanfte CSS-Animationen sind
  unabhängig abschaltbar und respektieren reduzierte Bewegung sowie Tabwechsel.
  Auswahl und Bewegungseinstellung bleiben im vorhandenen Einstellungsschlüssel.
  Die Bildauswahl wird sofort übernommen und schließt die Galerie bzw. das
  Einstellungsfenster – auch beim erneut gewählten Bild oder „Ohne Hintergrund“.
  Ein zuvor laufendes Spiel geht weiter; vor dem Öffnen pausierte Spiele bleiben
  pausiert. Aus dem Pausenmenü geöffnete Einstellungen kehren dorthin zurück, ohne Spielstart.
  Bilder: `public/images/jackdoku/backgrounds/`, Prompts und Konzept:
  `design/jackdoku/background-prompts.json`, `design/jackdoku/BACKGROUNDS.md`.
- Touch mit großen Elementtasten, Tastatur 1–9/Pfeile/Entf, N, Strg/Cmd+Z und
  Leertaste/P für Pause; freiwilliger Browser-Vollbildmodus über den Header-Button
  (kein zusätzlicher Schalter im Pausenmenü), gemeinsames X,
  automatische Pause beim Verlassen des Tabs und frei zugängliche Datenschutzinformationen.
- Eigene Datenschutz-/Nutzungs-/Anleitungsseiten in vier Sprachen, Druckansicht,
  SEO/Schema, SVG-Markenzeichen und PNG-Vorschau aus der nativen SVG-Quelldatei
  `design/jackdoku/preview-source.svg` (kein generiertes Foto).

Schlüssel: `jacktools.jackdoku.run.v1`, `.settings.v1`, `.stats.v1`.
Der Pausenmenüpunkt „Lokale Spieldaten löschen“ entfernt Rätsel/Einstellungen/
Bestwerte. Der alte `.entry.v1`-Marker wird nur noch entfernt. Blockierter Speicher
verhindert das Spielen nicht; dann warnt das Menü und das X fragt vor dem Verlust
der Sitzung nach. Keine JackDoku-Backend-Anfragen, keine Werbung, kein Konto.
Tägliche Rätsel, globale Bestenliste und Company-Integration sind Folgeausbau,
nicht Teil dieses ersten Prototyps. Änderungen an Vorlagen brauchen künftig eine
Speicherformat-/Bank-Versionierung, damit Seeds alter Spielstände stabil bleiben.

Prüfungen: `tests/jackdoku.test.ts` (Eindeutigkeit, logische Schwierigkeit,
Transformationen, Hilfen, Notizen/Undo, beschädigte Spielstände, vier Sprachen),
`tests/jackdoku.spec.ts` (echte Desktop-/Touch-Bedienung, Vollbild/Widerruf,
Speicherfehler, Abschluss/Bestwerte, Layouts und Druckansichten),
`tests/jackdoku-touch.spec.ts` (Hybrid-Laptop und Smartphone, einzelne Touch-/Stift-
Taps, keine doppelten Notizen durch Kompatibilitätsklicks, Scrollgesten und Ton).
Felder und Eingabetasten verarbeiten Touch beim Loslassen statt erst per
nachgelagertem Klick. Scrollen/Pinch-Zoom bleiben erhalten. Unveränderte Steine
werden beim Markieren nicht neu aufgebaut; die Eingabeziele bleiben stabil.

## Fensterfüllender Spielmodus (gemeinsam)

Die eigentlichen Spielseiten von Racer (Endloslauf und beide Rundkurse),
JackInvaders, Robby Quest und JackDoku nutzen die gesamte Fensterbreite und `100dvh`.
Auch Racers Modus-/Streckenauswahl ist Teil dieser App-Ansicht. Der Website-Header,
Footer und die Hintergrundanimation sind dort ausgeblendet. Übersichten,
Spielbeschreibungen, Anleitungen und rechtliche Dokumente behalten das normale Layout.

Racers Modus- und Streckenauswahl verwenden dieselbe dunkle Neon-Konsole wie das
Pausenmenü (`RacerSelection.astro`, `racer-selection.css`). Beide Ansichten öffnen
die Fahrzeug-Garage im Spielstil; die Streckenansicht bietet außerdem einen
Zurück-Button zur Moduswahl. Auf schmalen Displays stehen die Karten untereinander.
Die gespeicherte Farb-/Stileinstellung der Games-Website wird dabei nicht verändert.

Ein gemeinsames, in DE/EN/ES/FR beschriftetes X führt zur jeweiligen Games-Startseite.
Bei laufender Partie fragt der echte Spielcontroller vor dem Pausieren seinen Zustand ab:
Die Rückfrage veröffentlicht oder löscht nichts; Abbrechen lässt das Spiel pausiert.
Der bestehende Browser-Vollbildmodus bleibt freiwillig. X und Rückfrage liegen innerhalb
seines Elements und sind deshalb auch dort verfügbar. Auch der Informationsdialog
„Datenschutz & Daten“ bietet ein X zur Navigation zurück zur Übersicht.
Auf kurzen Displays scrollt allein die Menüfläche, nicht zusätzlich die Website oder
jede einzelne Menükarte. Safe-Area-Abstände berücksichtigen Geräte-Aussparungen.
Zentrale Implementierung: `game-viewport.ts`, `game-viewport.css` und `GameExit.astro`.

### Freiwillige Unterstützung nach dem Spielen

`GameResultSupport.astro` ergänzt die beiden Abschlussaktionen von JackDoku und
Robby Quest sowie die Ergebnisansichten von JackInvaders und Racer (Endloslauf,
Neon-Ring und Speedway). Die Texte sind in DE/EN/ES/FR verfügbar. Im normalen
Start-/Pausenmenü und während des Spielens erscheint kein Unterstützungsaufruf.
Bei Robby Quest bleibt der Hinweis auch im aufgerufenen Verlust-/Sackgassenmenü
sichtbar; erfolgreiche Zwischenlevel wechseln weiterhin ohne Unterbrechung weiter.

Der gemeinsame `shared/SupportLink.astro` öffnet Buy Me a Coffee als gewöhnlichen,
freiwilligen externen Link in einem neuen Tab, ohne Referrer oder Prefetch.
Kein Widget, externes Bild oder Skript und keine Verbindung zum Anbieter vor dem
Anklicken. Neustart und Menü bleiben direkt verfügbar; der Link gehört bei Robby
zum Tastatur-Fokuszyklus. Kurze Displays können die Abschlussfläche scrollen.
Browserregressionen: `tests/game-result-support.spec.ts`.

### Schnelle Audio-Einstellungen im Spielheader

Racer (Endloslauf, Neon-Ring und Speedway), JackInvaders und Robby Quest haben
wie JackDoku ein Zahnrad im HUD. Das kompakte, in DE/EN/ES/FR übersetzte Fenster
enthält getrennte Slide-Toggles für Musik und Geräusche sowie gegebenenfalls
spielspezifische Optionen. Robby Quest bündelt hier zusätzlich die
Veröffentlichungspräferenz; seine Audio-Schalter liegen ausschließlich im Dialog.
`GameAudioSettings.astro` und `game-audio-settings.ts` verwenden die vorhandene
Audio-Engine und dieselben Kanalzustände. Die tatsächlichen Audio-Schalter aller
Arcade-Spiele stehen ausschließlich im Einstellungsdialog, nicht doppelt im Pausenmenü.

Öffnen während einer Partie pausiert den echten Controller und leert gehaltene
Eingaben. Fertig, X und Escape führen über den bestehenden **3–2–1-Countdown**
zur unveränderten Partie zurück. Öffnen aus Start-, Pausen- oder Ergebnisansichten
startet dagegen nichts. Fokusverlust/Tabwechsel, ein anderes offenes Dialogfenster, Spielende,
Fehler und Verlassen der Seite verhindern automatisches Fortsetzen. Tastaturfokus
bleibt im nativen Dialog; Fahr-/Pause-/Neustart-Tasten und Racer-Gamepads steuern
keine Partie hinter dem Fenster. JackDoku behält sein bewusst countdownfreies
Einstellungsfenster mit zusätzlichen Darstellungsoptionen.

Browserregression: `tests/game-audio-settings.spec.ts` (alle fünf Arcade-Routen,
Desktop/Touch, unabhängige Kanäle, Menü-/Partierückkehr, Countdown, Fokus und
kleine/kurze Viewports).

## Robby Quest: aktuelle Qualitätsrunde

Kapitel 1 (Level 01–10) ist nach Spieltests als echter Einstieg neu gestaltet:
Bewegung → Schwerkraft → Rollen → Kisten → eine Druckplatte und eine kleine
Abschlussaufgabe. Keine frühen Bomben/Bänder/Rissstützen und keine Bonus-Uhr.
Kapitel 2 (11–20) festigt Kisten/Platten und führt feste Förderbänder ein:
eine Ruhepause, vorbereitete Auffangschächte und zwei Lieferaufgaben als Finale.
Kapitel 3 (21–30) wurde nach weiterem Spieltest räumlich neu entworfen:
zehn eigene Grundrisse statt derselben Förderstrecke mit mehr Rissstützen.
Die ersten drei sind getrennte Werkstätten, versetzte Terrassen und ein Rundweg
um einen zentralen Tresor. Später folgen Seitenflügel, unterschiedliche
Sprengwege, Zwischenparken mit Wiederverwendung und eine Zweiebenen-Lieferkette.
Mindestens zwei Frachtaufgaben behalten das Niveau von Level 20 als Basis.
Reale Lösungsreplays, langsames Erkunden, Bandphasen, notwendige Sprengungen und
unterschiedliche Mauerpläne werden geprüft; menschliche Kapitel-Abnahme offen.
Titel, Hinweise und Vorschaubilder sind in vier Sprachen angepasst.
Level 28 hat nach Spieltest eine sichere obere Zwischenablage auf einem
Mauersockel. Auch bei früher Freigabe landet die Lieferung nicht auf der unteren
Kiste. Erst nach dem Umparken wird sie gezielt in den Schacht zu Platte I
geschoben; lange Pausen zwischen den Schüben bleiben sicher. Das Rangier- und
Wiederverwendungsrätsel, beide notwendigen Stromkreise und die normale
Schwerkraft bleiben erhalten. Hinweise sind in DE/EN/ES/FR angepasst.
Kapitel 4 (31–40) ist ebenfalls neu gebaut: ein Portalpaar pro Werkstatt,
Inspektionsgalerie, zentraler Tresor, Rückfracht, ruhige Rotunde, geteilte Ankunft,
freigeräumter Ladeplatz, ferne Sprengkammer und mehrstufiges Vier-Gewichte-Finale.
Drei notwendige Gewichte bleiben ab Level 31 die Basis. Unterschiedliche
Grundrisse, sichere Zwischenablagen und physische Wartungsrückwege statt
knapperer Zeitfenster; Level 35 ist eine bewusste Atempause. Hinweise und
Vorschaubilder sind in vier Sprachen angepasst.
Die Sackgassenprüfung erkennt auch eine zu frühe Frachtlieferung in Level 32:
Eine belegte Ankunft von Transporter A ist kein freier Zugang zu ihrem eigenen
Fallschacht. Robby landet dann ohne künstlichen Unfall im Sackgassenmenü.
Freier Fall, erreichbare Schiebepositionen, ein separater Wartungszugang und
später mögliche Toröffnungen bleiben als Rettungswege berücksichtigt.
In Level 36 liegt die Ankunft von A nach Spieltest höher als die feste
Empfangsablage. Beide Felder darunter beginnen wie die übrigen Laufwege mit
Moos. Ein unabhängig begehbarer unterer Wartungsgang erlaubt es, den Schacht
auch nach früher Lieferung von unten her freizuräumen. So ist ein belegtes A
keine Sackgasse. Gestapelte Fracht wird zuerst oben entladen. Beide Platten I
und die lokale Kiste für Tor III bleiben notwendig; Hinweise sind in
DE/EN/ES/FR angepasst. Die normalen Moos-/Schwerkraftregeln bleiben unverändert.
Tor III liegt im gemeinsamen Ausgangszugang direkt hinter Tor I, nicht mehr
seitlich daneben. Damit lässt es sich auch über das Herzfeld unterhalb nicht
umgehen. Regressionstests prüfen jeden Ausgangsstromkreis einzeln als Sperre,
während alle anderen Tore offen sind, sowie die vollständige Lieferfolge.
Kapitel 1–4 (01–40) sind nach den letzten Spieltests vom Nutzer positiv abgenommen.
Kapitel 5 (41–50) wurde nach erneutem Feedback zum zu leichten Anschluss an
Level 40 **nochmals verschärft**. Ab 41 werden fünf, ab 46 sechs notwendige
Gewichte verwendet. Entscheidend sind neue Abhängigkeiten: belegte Empfangsplätze
vor der nächsten Ankunft räumen, III als Zugang zur II-Werkstatt, Kiste als
tragende Brücke, Fracht aus dem Sprengbereich retten, gegenläufiger Versand nach
Freigabe einer beladenen Querung und eine B-Lieferung, die auf die Versorgung von
II wartet. 41 beginnt bereits mit zwei Portalpaaren und einer nötigen Bomben-Rücklieferung;
45 ist kein Rückfall zur Vier-Aufgaben-Pause mehr. Die Mäher bleiben in 45
(geschützter Portalhof) und 48 (I-Kiste als Gehegeverschluss vor II).
Keine veränderten Physikregeln, engeren Zeitfenster oder zufallsabhängige Pflichtlösung.
Alle zehn Grundrisse und Hinweise in DE/EN/ES/FR sind angepasst. Diese neue
Schwierigkeitskurve muss erneut menschlich gespielt werden; die frühere Abnahme
bezieht sich auf den vorherigen Entwurf. Technische Replays prüfen Lösbarkeit,
nicht Spielspaß.

**Kapitel 6 (51–60) ist jetzt ebenfalls neu aufgebaut.** Sechs Gewichte bleiben
ab 51 die Grundlage, ab 57 sind es sieben, im Finale acht. Mehr Tiefe entsteht
vor allem durch belegte Empfangsplätze, circuit-abhängige Entladung, tragende
Kisten, zweifache Umladung und wieder benötigte Rangierflächen. 51 setzt die
Zentrale aus 50 mit einer vorab zu räumenden Ankunft und einer automatisch von II
freigegebenen Bombenlieferung fort. 55 enthält einen kontrolliert freigegebenen
Mäher, 58 eine vorhandene Magnetmechanik. 60 greift die Umladung aus 54 bewusst
als verschärfte Abschlussprüfung auf: III muss vor der späteren I-Belegung
versorgt werden; auch rechts hat die untere Fracht Vorrang vor der oberen.
Kein neuer Physiktyp, kein größeres Brett und keine kürzere Pflichtzeit.
Alle Level bleiben 16×11 mit acht Herzen. Titel und konkrete Hinweise in
DE/EN/ES/FR; bestehende thematische Vorschauillustrationen werden wiederverwendet.
Die frühere einfache Portal-Einführung 51–60 lebt ausschließlich als Test-Fixture
weiter. Echte Eingabelösungen, unabhängige Wiederholung, langsames Erkunden,
Bandphasen, notwendige Ausgangssperren und Verlustfälle werden geprüft.
Die tatsächliche Schwierigkeitskurve muss im menschlichen Test 50 → 51 → 60
bewertet werden; technische Lösbarkeit beweist keine nahtlose Steigerung.
**Kapitel 7 (61–70) ist ebenfalls neu gebaut.** Acht notwendige Eingaben setzen
60 fort, ab 65 sind es neun und in 70 zehn. Jede Karte nutzt einen Mäher, ab 66
überwiegend zwei: Fracht freilegen, selbst eine Platte halten, eine Sicherungskiste erwarten
oder eine gezielte Sprengung auslösen. Zwei bis fünf Laserfelder pro Karte sind
in Übergaben und Arbeitswege eingebunden, ohne verkürzte Phasen. Dreifachankunft,
tragende Rückfracht, zweifache Umladung, Magnet-/Mäher-Umschaltung und ein
Dreistock-Finale verlangen Planung statt schnellerer Eingaben. Normale Replays,
spätes Eintreffen und langsames Erkunden, verschiedene Phasen und notwendige
Ausgangssperren werden geprüft. Titel und Hinweise sind in DE/EN/ES/FR angepasst.
Die ursprünglichen 61–70 sind ausschließlich als Mechanik-Testkarten archiviert.
**Kapitel 8 (71–80) ist ebenfalls überarbeitet.** Elf benötigte Eingaben setzen
70 fort, in 79/80 sind es zwölf. Bekannte Werkstattmotive werden mit neuen
Lieferabhängigkeiten vertieft: tragende Unterbauten, mehrfache Entladung eines
Stapels in verschiedene Richtungen, späte Rückfracht, freizuhaltende Zugänge
und eine vierte A/B-Fracht im Finale. Mäher auf jeder Karte, überwiegend zwei;
vier bis fünf Laserfelder sichern tatsächliche Übergaben und Arbeitswege.
Keine neue Physik, engere Zeitfenster oder größeren Karten. Alle zehn besitzen
reproduzierbare Eingabelösungen mit Wegprüfung, langsame Durchläufe und
verschobene Startphasen. Titel/Hinweise und thematische Vorschauen in vier
Sprachen; historische 71–80 bleiben ausschließlich als Mechanik-Testkarten.
**Kapitel 9 (81–90) ist ebenfalls überarbeitet.** Bekannte Baugruppen werden
zu längeren Ketten verbunden: neue Dachlieferungen, Empfänge mit vertauschten
Lieferrollen, Rissflächen als Schubplätze, bewusst freizuhaltende Rückwege und
Übergabe eines anfangs besetzten Startpuffers. Alle Karten bleiben 16×11 mit
acht Herzen; Mäher auf jeder Karte, überwiegend zwei, und drei bis fünf Laser.
Neun Raumgerüste; 81/90 greifen das Vierfracht-Relay bewusst wieder auf.
Keine neue Physik, keine kürzeren Zeitfenster. Titel/Hinweise in vier Sprachen,
Konzeptvorschauen und Backend-Caps sind synchron. Die früheren 81–90 bleiben
nur als historische Mechanik-Testkarten erhalten.
Kapitel 9 wurde vom Nutzer positiv bewertet.
**Kapitel 10 (91–100) ist jetzt ebenfalls überarbeitet.** Gegenverkehr durch B,
wechselnde Fundamente, Kiste vor Kugel auf der Magnetbahn, erhöhte Entladung,
vier Depotfrachten und eine zusätzliche rückwärtige Inspektionsfracht im Finale.
15–17 nötige Platteneingaben, Mäher auf jeder Karte (überwiegend zwei), drei bis
fünf Laserfelder; keine neue Physik, kürzeren Zeitfenster oder größeren Karten.
91/100 sind eine bewusste Relay-Reprise; bekannte Werkstattbaugruppen werden
weiterentwickelt und nicht als zehn völlig neue Raumarchitekturen ausgegeben.
Titel/Hinweise in vier Sprachen, Konzeptvorschauen und Backend-Caps sind synchron.
Die alten 91–100 bleiben ausschließlich als historische Mechanik-Fixtures.
Menschlicher Test 90 → 91 → 100 steht aus: Mehr Eingaben oder längere Replays
beweisen keine nahtlose subjektive Steigerung. Details im
[Lernpfad](design/robby-quest/LEARNING-PATH.md).

Das Spiel ist noch nicht veröffentlicht: keine neue Ranglisten-Regelversion.
Backend-Punktegrenze für Level 01–100 liegt bei 800, nur Level 25, 35, 45 und 55
mit je zwei freiwilligen Blumen erlauben 1000 Punkte. Die Grenzen sind im
Company-Backend synchron angepasst: beim Deployment ebenfalls aktualisieren.
Keine Migration und keine neuen .env-Werte erforderlich.

Bei einem verlorenen oder als unlösbar erkannten Versuch erscheint zuerst eine
leicht transparente Schnellentscheidung über dem eingefrorenen Spielfeld:
zwei große Icon-Buttons für **aktuelles Level neu starten** (inklusive Countdown)
und **Spielmenü öffnen**. Das Menü behält den verlorenen/gesperrten Zustand;
es gibt dort kein Fortsetzen des kaputten Versuchs. Normale Pausen, Todesanimation,
Verlustton und automatische Levelübergänge bleiben erhalten. Die Icon-Beschriftungen
für Screenreader/Tooltips sind in DE/EN/ES/FR vorhanden, Tab bleibt bei den beiden
Aktionen; Escape öffnet das vollständige Menü.

Die Sackgassenprüfung erkennt nach dem Kistenverlust in 47 zusätzlich den
**gemeinsamen** Mindestbedarf eines abgeschlossenen Ausgangs-Torkorridors.
Die getrennte optimistische Prüfung von I/II/III durfte vorher dieselben fünf
Gewichte für sechs erforderliche Lieferungen mehrfach einplanen. Der zusätzliche
Test bleibt konservativ: wiederverwendbare Gewichte, bereits gehaltene Tore,
Schalter, Helfer und automatische Stromübergaben dürfen weiter Lösungen erlauben.
Er verändert weder die Siegbedingung noch die Physik und ist kein vollständiger
Rätsellöser. Regression: Bombe in 47 vor der Kistenrettung auslösen, Robby bleibt
am Leben, aber der Versuch stoppt direkt nach der tatsächlichen Sprengung.

Die historischen Karten 01–100 bleiben als reine Testfixtures erhalten; die
aktuellen Kapitel haben eigene vollständige Eingabelösungen und Qualitätsprüfungen.

## Entwicklung

Node **24.17.0+**, npm installieren/verwenden (z. B. über das vorhandene nvm).

```bash
cd games
npm ci
npm run dev -- --port 4438 --ignore-lock
# http://127.0.0.1:4438/de/
# http://127.0.0.1:4438/de/jacktools-racer/
```

`--ignore-lock` erlaubt den unabhängigen Server neben anderen Astro-Projekten.
VS Code: **Start: Games (Port 4438)**. Keine vorhandenen Dev-Server stoppen.

```bash
npm run build
npm test                       # Simulation und SEO des vorherigen Builds
npx playwright install chromium # einmalig, falls der Browser fehlt
npm run test:e2e                # Desktop und mobiles Layout / Eingaben
python3 ../scripts/package-dist.py games
```

Build-Ausgabe: `dist/`; Upload-Archiv: `dist/games-deploy.zip` (ZIP-Inhalt in das
Document Root der Subdomain entpacken, nicht als Unterordner `dist` hochladen).
Games ist außerdem im gemeinsamen Build-/ZIP-Runner registriert.

## JackTools Robby Quest — erster Puzzle-Prototyp

- Einstieg über die Games-Übersicht oder `/de/jacktools-robby-quest/`.
- Neun handgebaute 16 × 11-Level: Moos freiräumen, je acht Energiezellen sammeln,
  Kugeln horizontal schieben, fallenden/abrollenden Kugeln ausweichen und das Portal öffnen.
  Alle unbelegten begehbaren Felder starten mit Moos; es gibt keine vorab freigeräumten Gänge.
  Abrollen über eine Kante ist ein horizontaler Schritt, gefolgt von einem getrennten Fall-Schritt.
  Cyanfarbene Kapseln steigen durch freie Zellen nach oben. Energiebomben öffnen
  rissige Wände in der zweiten Werkstatt. Beide Level sind im Menü auswählbar.
- Frontaler 3D-Kammerschnitt mit lokal erzeugten Materialien, feiner Moos-Albedo/Bump-Textur,
  Studio-Reflexionen, leuchtenden Energiezellen und dekorativem Werkstatt-Hintergrundbild.
  Die Hintergrundillustration enthält keine Spielobjekte; die Spielfläche bleibt echtes 3D.
  Sie bildet allein die äußere Umrandung. Der äußere Kollisionsring wird nicht gezeichnet;
  innere Mauern bleiben sichtbar und behalten ihre Funktion.
  Robbys gesamtes Modell einschließlich Antenne und Händen passt in eine Rasterzelle.
- Deterministische Raster-Simulation (`robby-engine.ts`), Rendering separat (`robby-scene.ts`).
  Fester 180-ms-Takt, keine Rückgängig-Funktion; Fehler erfordern einen Neustart. Ein vollständiger Lösungsweg
  einschließlich Wartepausen nach jedem Schritt ist als Regressionstest hinterlegt.
- Pfeiltasten / WASD, R Neustart mit Bestätigung, Leertaste / P Pause;
  große Touch-Richtungstasten, 3-Sekunden-Countdown bei Start und Fortsetzen, Vollbild,
  Soundeffekte und ruhige, lokal synthetisierte Werkstattmusik getrennt abschaltbar.
  Musik startet erst nach dem Countdown, pausiert mit dem Spiel und benötigt keine
  externen Audiodateien. Fokusverlust pausiert das Spiel.
- Alle vier Sprachen, eigene Anleitung und Spielhinweise; frei zugängliche Dokumente
  im Menü „Datenschutz & Daten“. Vor dem Spielen sind Kenntnisnahme der Datenschutzhinweise und Annahme der Nutzungsbedingungen erforderlich.
- Fortschritt nur für den aktuellen Seitenaufruf. Noch keine Bestenliste, Spielstandspeicherung,
  Musik oder zusätzlichen Level. Das Vorschaubild ist ausdrücklich ein Konzeptbild.

## JackTools Racer — Prototyp 01

- Three.js / WebGL, lokal gebündelt; keine CDN-Laufzeitabhängigkeit.
- Echtes 3D-Cockpit mit Vorderreifen, endlose segmentierte Straße mit Kurven/Hügeln,
  Neon-Leitplanken, texturierter Asphalt, Richtungspfeile, facettierte Berge,
  vorbeiziehende Gebäude, prozeduraler Farbverlauf-Himmel, Neon-Sonne und Planet.
  Konische Karosseriepaneele, Frontflügel, Radfelgen und dezente Cockpitfederung.
  Reduzierte Bewegung deaktiviert zusätzlich Wackeln und Kontaktvibrationen.
- Neun Computerfahrzeuge, unterschiedliche Geschwindigkeiten und einfache
  ausweichende Spurwahl. Noch keine Renngegner-KI für Rundrennen.
- Eigene Arcade-Simulation in `src/lib/race-engine.ts`: feste Zeitschritte,
  weiche, zeitbasierte Lenkung, feste Fahrzeug-/Leitplankenkollisionen, laufende Strecke und Überholzählung.
  Geschwindigkeitsabhängige Lenkung: unten bis zu fünffache Lenkwirkung,
  weich auslaufend bis zur unveränderten Hochgeschwindigkeits-Abstimmung ab 180 km/h.
  Lenkrad, Handschuhe und Vorderräder zeigen bei langsamem Tempo mehr Einschlag;
  im Stand bleibt das Fahrzeug unverändert stehen.
  Ohne Gas verlangsamt sich das Auto standardmäßig sanft (4 m/s²). Optionales
  „Tempo halten“ im Rennmenü behält das erreichte Tempo ohne Gas bei; Bremsen hat bei
  gleichzeitiger Eingabe Vorrang. Leitplanken und Fahrzeugkontakte bremsen weiterhin.
  Die Fahrtrichtung ändert sich nur durch Lenken; ohne Eingabe fährt das Auto
  geradeaus statt automatisch der Kurve zu folgen. Leitplanken begrenzen die komplette Fahrzeugbreite und bremsen bei Kontakt.
  Gegner blockieren physisch auch während des Effekt-Cooldowns: zum Überholen
  muss man seitlich ausweichen. Rückwärtiger Verkehr bremst vor dem Spieler.
- ↑ Gas, ↓ Bremse, ←/→ lenken, Leertaste Pause (frei belegbar); Touch-Tasten mit
  Pointer-Capture. Vollbild, Neustart, Pause bei Fokus-/Tabwechsel.
- Fahrt startet nur bewusst; reduzierte Bewegung deaktiviert zusätzlich die
  Kameraneigung. Das eigentliche Fahrspiel bleibt naturgemäß bewegt.
- 350 km/h Höchstgeschwindigkeit (Simulation intern in m/s).
- Kräftigere Bremse mit 48 statt 38,6 m/s² Verzögerung (ca. 24 % mehr);
  analoger Bremsdruck bleibt proportional. Die Ideallinie behält ihre
  konservative Bremsvorschau von 22 m/s².
- Zuschaltbarer warmer, tief gefilterter Synth-Antrieb statt hohem Inverter-Pfeifen,
  mit sanftem Schubklang beim Gasgeben und leisem Ausrollen. Beim Bremsen erklingt
  ein tiefer, mit dem Tempo absinkender Gegen-Schub aus gefiltertem Luftrauschen
  und weichem Synth-Bass, proportional zum Bremsdruck – kein Brems-Quietschen.
  Im Stand, bei Pause und bei ausgeschalteten Fahrgeräuschen bleibt er still;
  Musik ist unabhängig. Wind, Kurven- und Kontaktgeräusche bleiben erhalten.
- Sechs eigene prozedurale Synthwave-/Arcade-Kompositionen: 128 BPM, je 32 Takte mit Kick,
  Snare, Hi-Hats, Synth-Bass, Akkorden, Arpeggio und Lead, mit Echo und viertaktigen Übergängen.
  Fahrgeräusche und Musik sind vollständig unabhängig schaltbar; auch Musik ohne
  Fahrgeräusche ist möglich. Beide sind standardmäßig an; AudioContext erst bei Losfahren oder bewusster Audio-Einstellung. Pause, Fokusverlust
  und Stummschaltung stoppen Audio; kein Zugriff auf Mikrofon und keine Downloads.
- Eigenständiger JackTools-Zukunftsrennwagen mit Titan-Silber, Magenta-Einfassung, Rennlenkrad mit echtem
  Tempo-Display und mitlenkenden Handschuhen. Der obere 9-LED-Balken zeigt jetzt
  Kurvenkräfte (±2 G) von der neutralen Mitte nach links/rechts. Ein senkrechter
  9-LED-Balken rechts neben dem Display zeigt Beschleunigen nach oben und Bremsen
  nach unten (±5 G), ebenfalls aus der Mitte. Beide signierten Werte stehen
  über der KM/H-Anzeige (↔ / ↕): Cyan bei niedriger, Amber bei mittlerer und Rot bei hoher
  Last. Gemessen werden tatsächliche Geschwindigkeits- und Richtungsänderungen
  inklusive Grip-Limit, Bremsen und Boosts, nicht nur Tastendrücke. Sanfte 100-ms-
  Glättung; Kollisionsspitzen sättigen bei 5 G. Im Stand bzw. bei gleichförmiger
  Geradeausfahrt 0 G (die Erdgravitation zählt hier nicht mit). Pause friert die
  Anzeige ein, Neustart setzt sie zurück. Zahlenwert zusätzlich im Screenreader-
  Bereich, keine neuen blinkenden Effekte. Gegner mit Flügeln, Aufhängung und
  kräftigem LED-Rücklicht, hellen Leuchtkonturen und weichem Unterboden-Lichtschein.
  Spieler und Gegner verwenden das neue Design aus `design/jacktools-future-racer-v1.png`:
  breite, flach zulaufende Kielnase mit cyanfarbener Y-Lichtsignatur, geschwungene
  Schulterverkleidungen, ein geneigter Überrollbügel und eine durchgehende Rücken-
  verkleidung bis zur niedrigen Heckbrücke. Die Schultern steigen seitlich direkt
  in den Heckflügel über; separate dünne Träger entfallen. Zwei getrennte,
  geschwungene Frontflügelhälften sitzen bodennah vor den Reifen; keine senkrechten
  Endplatten. Steile Nasenstützen verbinden die profilierten Flügel mit der
  angehobenen Nasenunterseite; Cyan-Licht liegt nur auf der Vorderkante. Bei
  Gegnern bleiben mindestens 15 cm Abstand vor den Vorderreifen.
  Der Flügel ist etwas breiter als die Reifen, das gesamte feste Fahrzeug bleibt
  aber in der unveränderten Kollisionshülle (2,75 m breit). Der Cockpitaufbau ist
  für die Fahrerperspektive angepasst, damit Straße, Instrumente und Spiegel frei
  sichtbar bleiben. Eine undurchsichtige Carbon-Cockpitwanne mit Seitenwänden,
  geschlossenem Fußraum/Boden und Lenksäule verdeckt die Straße hinter dem Lenkrad.
  Ein separater Cockpit-Tiefenpass verhindert, dass die Kameraneigung den niedrigen
  Flügel im Asphalt verschwinden lässt; innerhalb des Cockpits bleibt die Tiefenprüfung
  aktiv (Reifen/Nase verdecken ihn korrekt). Nur Reifen und Lenkrad lenken, keine
  lenkabhängige Chassis-/Flügelneigung. Die starren Flügel sind in je drei Material-
  Meshes gebündelt; Grip und Antriebsphysik bleiben unverändert.
  Leicht selbstleuchtende Karosserien heben Gegner von der Neon-Umgebung ab;
  alle Erkennungslichter bleiben konstant (kein Blinken). Statische Bauteile sind pro Material gebündelt. Slicks drehen
  nicht sichtbar, sondern zeigen weiche Lichtreflexe; die Lenkbewegung bleibt erhalten.
- Durchgehende prozedurale Hügellandschaft mit separaten Bergsilhouetten,
  Magenta-Gitter im Vordergrund und Cyan-Netz in der Ferne. Skyline mit verschieden
  gefärbten Lichtkanten, Fensterbändern und Antennen; Gelände und Gebäude bleiben
  in Weltkoordinaten verankert und verwenden feste Geometrie-/Instanzzahlen.
- Tastatur, Touch und Standard-Gamepad; noch keine auswählbaren Rundstrecken.
  Laufende Fahrten bleiben im Arbeitsspeicher. Persönliche Bestwerte nur mit separatem Opt-in.
- Ziel sind flüssige Frames auf geeigneter Hardware, keine garantierte Leistung.
  Pixelratio ist begrenzt, Straße und Verkehr verwenden feste Objektanzahlen.
  Auf echten Mobilgeräten noch Leistungs-/Bedienungsprüfung vor Veröffentlichung.

Die Gameplay-Grafik ist ein erster technischer Aufbau, **nicht identisch mit dem
Konzeptbild**. Die Kachel nutzt das vom Nutzer ausgewählte KI-Konzept, deutlich
als solches beschriftet: `public/images/jacktools-racer-concept.png`. Es wird nicht als
statischer Ersatz für die 3D-Fahransicht benutzt.

## Endlos-Checkpoint-Modus

3–2–1–Los vor jeder neuen Fahrt; Spieler, Gegner und Rennuhr bleiben bis Los stehen.
Erster Abschnitt: 1500 m in 45 s. Danach wachsen Abschnitte um jeweils 200 m bis
maximal 2500 m. Checkpoints addieren anfangs 30 s, alle zwei Checkpoints 1 s weniger,
minimal 25 s. Für Kurven im nächsten Abschnitt kommen abhängig von dessen tatsächlicher
Geometrie bis zu 8 s hinzu. Restzeit bleibt erhalten; die Obergrenze für neue Zeitboni
ist 45 s. Bereits vorhandene Zeit wird nie nachträglich gekürzt. Jede vom Spieler
verursachte Autokollision kostet einmalig 2 s, zusätzlich zum Tempoverlust. Anhaltender
Kontakt wird nicht wiederholt bestraft; klare Trennung erlaubt ein neues Kollisionsereignis.
Bande und ein von hinten auflaufender Gegner verursachen keine zusätzliche Zeitstrafe.
Die bestehende Uhr wird nach einer Strafe kurz rot, ohne neues Overlay.
Leuchtende Tore und eine karierte Querlinie zeigen das Ziel.
Links bündelt eine Tafel Reststrecke (m), Restzeit (s) und kleiner die Gesamtstrecke (km).
Rechts zeigt ein Live-Radar die nächsten 2 km mit Kurven, Gegnern, eigener Position
und nächstem Checkpoint (gold). Kein Fortschrittsbalken. Checkpoints,
Kollisionen und Bandenkontakt blenden keine Textbanner ein.
Checkpoints sind tiefe, doppelte Neon-Portale mit verstrebten Pylonen, goldener
Timing-Traverse, Schachbrett-Flügeln und beleuchteter Querlinie. Beim Durchfahren
spielt der Effektkanal eine kurze aufsteigende Glockenfolge mit warmem Schlussakkord
(ca. 1,1 s); Musik und Effekte bleiben getrennt schaltbar. Unter 10 s statische Farbwarnung und optionaler
Hinweiston. Keine Blinkwarnung. Bei Zeitablauf: eingefrorene Fahrt und Auswertung
für Distanz, Checkpoints und Überholmanöver; Neustart beginnt wieder mit Countdown.
Pause/Tabwechsel halten Countdown, Physik und Rennzeit vollständig an.
Laufende Fahrten bleiben im Arbeitsspeicher; persönliche Bestwerte nur nach gesondertem Opt-in. Öffentliche Bestenlisteneinträge werden separat und freiwillig über „Veröffentlichen“ gespeichert.

## SEO

Eigene Titel/Beschreibungen, Canonicals, hreflang und x-default, Open Graph/Twitter,
CollectionPage/ItemList sowie VideoGame-JSON-LD (ohne erfundene Bewertungen),
`robots.txt`, Sitemap mit **72 indexierbaren Sprachseiten** für die vier
veröffentlichten Spiele. Rechtsseiten noindex. CalcuFighter bleibt im normalen
Produktionsbuild ausgeblendet. `/` verhandelt nur dort die Browsersprache;
Sprachseiten werden nicht umgeleitet.

### Feinschliff vor dem Upload (2. Januar 2027)

- `src/lib/seo.ts` unterscheidet in DE/EN/ES/FR zwischen sofort spielen,
  Spiel kennenlernen und Anleitung. Layout und VideoGame-Daten nutzen dieselben
  Metadaten; die vier Spiele haben keine wiederholten Meta-Beschreibungen mehr.
- Die Racer-Beschreibung berücksichtigt Rennwagen, Motorrad, Endlosfahrt,
  Neon-Ring und Speedway. Der sichtbare Katalog-/Infotext ist ebenfalls aktualisiert.
- `GamePreview.astro` nutzt responsive WebP-Vorschauen für Katalog und alle vier
  Infoseiten, feste Bildmaße gegen Layoutsprünge und Lazy Loading unterhalb des
  ersten Katalogbilds. Das erste Bild und die Infoseiten-Cover haben hohe Priorität.
  Die unveränderten PNGs bleiben für bestehende Links und Social Sharing erhalten.
- Die WebP-Varianten liegen in `public/images/previews/`. Nach Austausch eines
  Originalbilds `npm run images:optimize` ausführen; `game-previews.ts` enthält
  Originalmaße und Zielbreiten. Der Befehl erzeugt ausschließlich lokale Ableitungen.
- Größte WebP-Varianten: Racer ca. 169 KiB statt 1,9 MiB, Robby ca. 448 KiB
  statt 2,6 MiB. Kleine Bildschirme laden passend kleinere Varianten.
- Buildtests prüfen Metadaten, Social Tags, strukturierte Daten, vier Sprachen,
  Bildformate und Bildbudgets. Browsertests prüfen die responsive Bildauswahl ohne
  JavaScript und das unveränderte Layout auf Desktop und Smartphone.

```bash
python3 ../scripts/check-seo.py games
node --experimental-strip-types --test tests/seo.test.ts tests/game-previews.test.ts
```

Nach dem Upload HTTPS, echte HTTP-404-Antworten, Weiterleitungen alter Racer-URLs,
Komprimierung sowie den Sitemap-Content-Type prüfen. In Search Console die Property
der Subdomain verwenden (oder eine bestehende DNS-Domain-Property für jacktools.net)
und `https://games.jacktools.net/sitemap.xml` einreichen. Startseite und die vier
Infoseiten per URL-Prüfung kontrollieren. Für einen Vorher-/Nachher-Vergleich Datum
des Uploads notieren und Indexierung, Impressionen, Klicks und Suchanfragen über
mehrere Wochen beobachten. Ladezeiten separat mobil mit PageSpeed Insights prüfen;
lokale Buildtests ersetzen keine echten Core-Web-Vitals-Nutzerdaten.
Es wurde nichts hochgeladen und kein IndexNow-/Search-Console-Aufruf ausgeführt.

## Hintergrundanimationen

Wie auf der Company-Seite: Warm = aufsteigende Partikel, Minimal = gleitende
Linien, Technisch = Matrix-Zeichen, Soft = sanfte Farbflächen. Die Szenen reagieren
auf Farbschema und Hell-/Dunkelmodus. Der Schalter „Hintergrundanimation“ gilt
wie im bestehenden Vorbild für die aktuelle Seite, ohne zusätzliche Speicherung.
Reduzierte Bewegung, erzwungene Systemfarben und fehlendes Canvas werden
berücksichtigt; bei unsichtbarem Tab wird die Animationsschleife angehalten.


## Boost-Streifen
Pro 450-m-Zelle liegt ein 30 m langer, 4,6 m breiter neongrüner Streifen auf
genau einer der drei Spuren. Lage und Spur sind per Fahrt neu zufällig, innerhalb
einer Fahrt reproduzierbar und ohne anwachsende Listen. Auch im Radar sichtbar.
Einmaliges Überfahren erhöht das Eingangstempo um 30 % (z. B. 200 → 260,
350 → 455 km/h), danach 2,2 s Haltezeit und 2 s sanfter Abbau auf das
Eingangstempo. Dieselbe Logik gilt für Gegner; deren Hindernisvermeidung hat Vorrang. Bremsen, Bande und Gegnerkontakt unterbrechen den Boost;
kein erneutes Auslösen auf demselben Streifen, keine Wiederbeschleunigung nach
einer Kollision. Bei gehaltenem Gas übernimmt unter 350 km/h direkt nach dem Boost-Anschub wieder der normale Motor: kein Festhalten am niedrigeren Boostziel und kein erzwungenes Abbremsen. Oberhalb von 350 km/h bleibt die Boost-Halte-/Abklingphase erhalten. Ohne Gas bleibt das bisherige Boostprofil unverändert. Pause friert auch den Boost ein. Normales Arcade-Cruising bleibt.

## Rennmenü
Start/Weiterfahren, neue Fahrt, Vollbild sowie getrennte Ton-/Musikschalter
stehen gemeinsam im Neon-Overlay mit lokalen SVG-Icons. Während der Fahrt
bleibt nur der kompakte Pause-/Menüknopf sichtbar (Standard: Leertaste, frei belegbar).
Einstellungen im Pausenmenü lassen Uhr und Boost eingefroren; Weiterfahren
setzt die Fahrt fort. Das Menü ist auch auf kleinen/querformatigen Ansichten
intern scrollbar; Touch-Fahrknöpfe sind nur während der Fahrt sichtbar.


## Spielname und alte Links
Spielname: **JackTools Racer**. Der gemeinsame Wordmark zeigt JackTools klein
über Racer. Kanonische Spielseiten: `/{en,de,es,fr}/jacktools-racer/`.
Alte `/{lang}/neon-apex/`-Seiten sind nicht indexierbare Weiterleitungsseiten mit
neuem Canonical; JavaScript erhält Query/Hash, Meta-Refresh und Link dienen als
Fallback. Auf Apache liefert die mitgepackte `.htaccess` permanente 301-Redirects
(auch für die alte Konzeptbild-Adresse). Die Sitemap enthält nur neue URLs.

Das originale Rennwagen-Zeichen liegt als skalierbares SVG unter
`public/images/jacktools-racer-mark.svg`. Es erscheint neben dem Wordmark im Katalog,
auf der Spielseite und im Menü sowie als Favicon der Spielseite.


## Gegner-Tempo
Drei individuelle Fahrertypen starten mit ca. 110–165, 180–235 und 250–300 km/h,
auf alle Spuren gemischt. Jeder Fahrer wählt unabhängig alle 4–9 Simulationssekunden
ein neues Zieltempo um sein Grundtempo (±40 km/h, begrenzt auf 90–320 km/h).
Beschleunigen und Verzögern erfolgen sanft; während eines Boosts hat dessen
30-%-Profil Vorrang. Frühere Hinderniserkennung, das nächstgelegene Fahrzeug
und geschwindigkeitsabhängige Sicherheitsabstände beim Spurwechsel vermeiden
unfaire Ausweichmanöver. Neustart/Recycling erzeugen frische, gesetzte Profile;
Pause und Countdown frieren auch deren Timer ein.

Jeder Spieler-Boost löst einmal einen ca. 0,85 s langen, weich gefilterten
Luft-/Synth-Whoosh auf dem Effektkanal aus. Stumme oder pausierte Ereignisse
werden nicht später nachgespielt; Gegner-Boosts lösen keinen Spieler-Whoosh aus.

Ton und Musik sind im Spiel standardmäßig eingeschaltet. Ein AudioContext
wird erst durch Losfahren/Weiterfahren (oder eine bewusste Audio-Einstellung)
erzeugt; vor dem ersten Klick bleibt die Seite stumm. Beide Kanäle sind weiter
unabhängig abschaltbar. Ohne Audio-Unterstützung bleibt das Spiel fahrbar.

### Racer und JackInvaders: Spielaktionen statt Einstellungen im Pausenmenü

Start/Fortsetzen und Neustart sind große, nebeneinander angeordnete Kacheln mit
zentriertem Icon über dem Text (`GamePlayActions.astro`), analog zu JackDoku.
Dies gilt beim Racer für Endlosfahrt, Neon-Ring und Speedway sowie bei JackInvaders.
Nach einem Rundstreckenrennen stehen Veröffentlichung und neue Fahrt nebeneinander.
Bestenlisten, Rückblicke, Datenschutz sowie Fahrzeug-/Strecken-/Moduswahl bleiben
im Spielmenü erreichbar; sie sind keine versteckten Einstellungen.

`RacerSettings.astro` bündelt im Zahnrad-Overlay Geräusche, Musik, Ideallinie,
Tempohalten, Steuerungsart und Tastaturbelegung. In der Endlosfahrt kommen
Kartenausrichtung und die getrennte freiwillige Bestwertspeicherung samt Löschen
hinzu. JackInvaders bündelt dort Geräusche, Musik und automatisches Feuern.
Keine zusätzlichen Einstellungen oder versteckten Audio-Steuerungen im Pausenmenü.
Auf breiten Displays wird das Racer-Fenster zweispaltig, auf schmalen einspaltig;
Kopfzeile und Fertig bleiben erreichbar, nur der Inhalt scrollt bei Platzmangel.

Tasten werden innerhalb des Modals erfasst, bevor die allgemeinen Spielkürzel
unterdrückt werden: Duplikate/reservierte Tasten bleiben verboten, Escape bricht
zuerst nur die Erfassung ab, Tab/Fokuswechsel oder Schließen beenden sie ebenfalls.
Zurücksetzen stellt Pfeile/Leertaste wieder her. Dialogfokus schließt die aufklappbare
Tastaturgruppe ein; dahinter fahren/schießen weder Tastatur noch Gamepad weiter.
Schließen aus einer laufenden Partie setzt weiterhin über 3–2–1 fort; aus dem
Pausenmenü bleibt das Spiel pausiert. Alle Optionen und Aktionen in DE/EN/ES/FR.

Regressionen: `tests/arcade-menu-settings.spec.ts`, `tests/game-audio-settings.spec.ts`,
`tests/keyboard.spec.ts` und `tests/invaders-settings.spec.ts`.

### Spurwahl und Überholen
Gegner erkennen langsamere Fahrzeuge und den Spieler bis zu 190 m voraus und
prüfen beide Nachbarspuren. Sie überholen bei freiem Fahrweg, bleiben bei belegten
Lücken zunächst dahinter und kehren erst mit Sicherheitsabstand auf ihre vorige
Spur zurück. Alle Fahrertypen wechseln gelegentlich auch auf freier Strecke ihre
Position (vorsichtige Fahrer seltener); ein kleiner Kurvenversatz belebt die eigene
Fahrlinie. Spurwechsel erfolgen mit 1,7–2,5 m/s und sichtbarer Fahrzeugausrichtung.
Die Prüfung berücksichtigt den vollständigen Wechselweg, reservierte Zielspuren,
Annäherungsgeschwindigkeiten und einen größeren Abstand zum Spieler. Gegner
sind auch untereinander solide; Bremsen und seitliches Warten haben Vorrang vor
Durchfahren. Kein absichtliches Blockieren, Rammen oder zufälliges Zickzack pro Frame.
Entscheidungen sind gesetzt reproduzierbar und laufen nur in Simulationszeit;
Recycling setzt den Manöverzustand zurück.

## Zehn Landschaften / endlose Reiseroute
Nach der vertrauten 1,2-km-Neon-Ebene folgen zufällig gemischte 1,2-km-Abschnitte:
Neon-Ebene, Stadt, Gebirgspass, Lichttunnel, Küste, Wüste, Wald, Nachthafen, Neon-Schlucht und Energiehain.
Jeder Zehnerblock enthält alle Landschaften einmal, ohne direkte Wiederholung
an Blockgrenzen. Ein neuer Lauf erzeugt einen neuen Seed; Neustart erzeugt auch
eine neue Route. Die Streckengeometrie, Physik, Fahrzeuge, Boosts, Checkpoints und
Radar verwenden denselben unveränderlichen `courseSeed`.

`race-course.ts` liefert nahtlose Positionen, Tangenten und Krümmung (sin⁴-Hüllkurve)
sowie 320 m breite Landschafts-/Farbübergänge. Stadt und Wald erhalten andere
Kurvenrhythmen, Berge engere Kehren und Anstiege, Wüste schnellere Passagen,
Küste lange Schwünge, Hafen kurze Richtungswechsel. Keine automatische
Spieler-Kurvenfahrt und keine automatische Spieler-Bremse. KI reduziert vor
engen Kurven ihr Fahrtempo; auf schnellen Passagen bleiben Boosts möglich.

Instanzierte Bäume, Felsen, Container, Hafenkräne und Leuchttürme sowie animiertes
Meer und eine echte umschließende Tunnelschale ergänzen die neonbeleuchtete
Landschaft. Skyline, Himmel, Nebel und Streckenbeleuchtung wechseln passend.
Feste Geometrie-/Instanzpools begrenzen Speicher und Objekte bei endloser Fahrt;
Straße und Landschaft werden nur an kleinen Chunk-Grenzen neu aufgebaut.
Der Landschaftsname steht in der Instrumententafel, die Radar-Ränder zeigen
auch die Farben kommender Landschaften. Texte sind in allen vier Sprachen vorhanden.

## Arcade-Punkte / saubere Überholserien
Punkte sind ausschließlich für die aktuelle Fahrt: 1 pro 10 m, 100 pro Überholen,
500 pro Checkpoint. Ein sauberer Überholvorgang mit höchstens 1,4 m seitlichem
Karosserieabstand und mindestens 120 km/h ergibt 300 statt 100. Es zählen nur
vollständig abgeschlossene Überholmanöver; langsam vorbeiziehende KI, bereits
überholte/recycelte Autos und Kontakte erzeugen keine wiederholbaren Near-Miss-Boni.
Weitere Überholmanöver innerhalb von 6 Simulationssekunden erhöhen den Multiplikator
bis ×5. Bande/Kollision unterbricht die Combo, löscht aber keine verdienten Punkte.
Distanz und Checkpoints werden nicht multipliziert; das Zeitbudget bleibt unverändert.
HUD und Ergebnis zeigen Punkte/Combo, das Ergebnis zusätzlich knappe Vorbeifahrten
und Höchsttempo. Keine zusätzlichen Banner. Öffentliche Speicherung nur separat über „Veröffentlichen“; die Rangvorschau fragt zuvor Punkte/Strecke ab. Standardmäßig keine Speicherung; Bestwerte haben eine getrennte Opt-in-Option.

## Gamepad
Unterstützt wird die [Standard-Belegung der Gamepad API](https://www.w3.org/TR/gamepad/#remapping):
linker Stick (14 % Totzone) oder Steuerkreuz lenken, RT/R2 gibt Gas, LT/L2 bremst.
Triggerdruck und Stickausschlag werden analog in die Physik übernommen; Bremse
hat Vorrang. Tastatur/Touch funktionieren weiterhin und übersteuern nur aktiv
bediente Achsen. Start/Menu pausiert/setzt fort, A/untere Aktionstaste setzt fort.
Zum ersten Start/Tonfreischalten ist weiterhin ein Klick auf Losfahren nötig.
Nach dem Verbinden erst neutral stellen; gehaltene Tasten starten niemals von selbst.
Controller-Verlust/Wechsel pausiert; Wiederverbinden setzt nicht automatisch fort.
Unbekannte Mappings, fehlende API und API-Fehler lassen Tastatur/Touch verfügbar.
Keine Gamepad-IDs werden gespeichert oder übertragen. Browser-Tests simulieren
einen Standard-Controller; ein echter Hardware-Controller war im Testsystem nicht verfügbar.


## Fahrhilfe, Aufgaben und Streckenregie
Die Ideallinie ist standardmäßig an, im Rennmenü unter „Fahrhilfen & lokale Bestwerte“
abschaltbar. In beiden Modi ist sie ein durchgängiges, 90 cm breites Band mit
gemeinsam genutzten Querschnitten und interpolierten Farben, keine losen oder
verdrehten Rechtecke. Die Breite folgt der tatsächlichen Fahrlinien-Tangente.
Im Endlosmodus zeichnet sie ca. 420 m voraus eine feste, recycelte Ribbon-Geometrie mit
einer angenäherten Minimum-Krümmungs-Linie innerhalb ±6 m. Sie nutzt außen–innen
(Scheitelpunkt)–außen statt nur schwach um die Mittellinie zu pendeln. Verbundene
Kurven werden gemeinsam geglättet, damit S-Kurven fließend ineinander übergehen.
Pro festem Weltfenster wird eine seitlich begrenzte Biegelinien-Optimierung mit
20-m-Stützstellen gelöst; gepolsterte 640-m-Fenster, kubische B-Splines und
quintische Überblendung vermeiden Sprünge in Position, Richtung und Krümmung.
Maximal 24 Fenster bleiben im Cache. Das ist eine geometrisch optimierte
Arcade-Fahrlinie, keine garantiert global rundenzeitoptimale Rennsimulation.
Tempoempfehlungen berücksichtigen die tatsächliche Krümmung dieser Fahrlinie,
bis zu 300 m Vorschau und eine Bremsreserve (22 statt 48 m/s² Vollbremse).
Lenkung und Tempoempfehlung teilen sich ein Reifenmodell: maximal 18 m/s²
Querbeschleunigung, die Empfehlung nutzt davon 90 % als Korrekturreserve.
Die Grip-Grenze folgt aus der tatsächlichen Fahrlinienkrümmung
(`v = √(0,9 · 18 / |Krümmung|)`); zusätzlich begrenzt der verfügbare
geschwindigkeitsabhängige Lenkeinschlag das Zieltempo, ebenfalls mit Reserve.
Die Empfehlung gilt für das Folgen dieser Linie, nicht für beliebige engere Radien. Bei hohem Tempo ist die mögliche Gierrate
auf `18 / v` begrenzt – auch mit Boost und „Tempo halten“. Zu schnelles Einlenken
führt dadurch zu Untersteuern und einer weiteren Linie Richtung Außenbande;
Bremsen ermöglicht wieder einen engeren Radius. Kein künstlicher Seitenschub
auf Geraden, kein automatisches Abbremsen. Die rote Bremsvorschau vor einer
Kurve erzeugt selbst keine Kräfte. Die starke langsame Lenkung bleibt erhalten.
Blau = langsamer als Zieltempo, Grün = passend, Rot = zu schnell. Der HUD-Hinweis
zeigt zusätzlich Text und Zieltempo. Kein Autopilot, keine Verkehrsvermeidung,
keine automatische Bremse. Temporäres Boosttempo verlangt auf geraden Passagen
keine unnötige Bremsung. Vorschau-Caches und Geometriepools bleiben begrenzt.

Gesetzte Landschaftsblöcke wechseln zwischen Stadt/Berge/Wald/Hafen/Neon-Schlucht und
Ebene/Küste/Wüste/Tunnel/Energiehain; alle zehn kommen pro Zehnerblock einmal vor.
Die Verkehrsregie verändert die Recycling-Entfernung allmählich über 14 km und
baut regelmäßige Erholung sowie mehr Platz im Gebirge/Tunnel ein. Gegner werden
nie direkt neben dem Spieler eingesetzt; Spurwechsel lassen zusätzliche Reserve.

Jede Landschaft erhält eine optionale 750-Punkte-Aufgabe: 600/500/800 m sauber
(Ebene/Berge/Küste), 3/2 saubere Überholmanöver (Stadt/Hafen), 600 m mit Ø 180 km/h
(Tunnel), 6 s über 280 km/h (Wüste), 1 knappe Vorbeifahrt (Wald). Keine Zeitstrafe,
keine Punktabzüge und keine Missions-Banner. Fortschritt steht am Radar und im
Pausenmenü. Fahrtstatistik zeigt Landschaften, Aufgaben, längste saubere Fahrt,
sauberste Landschaft und längste Überholserie.

## Windschatten, Wetter und Klang
Mit Gas, mehr als 100 km/h, 12–65 m Abstand und weniger als 1,6 m seitlicher
Abweichung lädt sich Windschatten in 2,5 s auf. Seitliches Ausscheren mit Gas
startet einen 8-%-Schub (höchstens 385 km/h), 1,4 s gehalten, 1,2 s Abbau.
Bremsen, Kontakt, Gaswegnehmen oder Streifen-Boost beendet ihn. Streifen übernehmen
weiterhin 30 % des tatsächlichen Eingangstempos; währenddessen lädt kein Draft.
Soundeffekte respektieren den getrennten Tonkanal und spielen keine stummen
oder pausierten Ereignisse nach. Coast-Ambiente, kurzer gedämpfter Tunnelhall,
weich veränderte Musikfilter/Arrangements und passende Nebel-/Nassstraßenoptik
ergänzen die Biome. Wetter verändert niemals Haftung oder Fahrphysik.

## Freiwillige persönliche Bestwerte
`jacktools.neon-racer.records.v1` ist ein eigener, standardmäßig nicht geschriebener
Local-Storage-Eintrag, unabhängig von Erscheinungsbild und Werbung. Aktivieren
im Rennmenü speichert nur Einwilligung, Anzahl gespeicherter beendeter Läufe und
Maxima für Distanz/Punkte/Near-Misses/Combo/Tempo/Aufgaben. Keine laufende Fahrt,
kein Datum, Seed, Name, Controller-ID oder Upload. Ausschalten entfernt den Eintrag;
„Bestwerte löschen“ leert die Ergebnisse und behält die aktivierte Wahl. Der globale
Dialog „Lokale Einstellungen“ entfernt auch den Rekordspeicher. Speicherfehler
und ungültige Daten verhindern keine Fahrt. Ein anderer Tab kann die Einwilligung
widerrufen; ohne ausdrückliches Aktivieren wird nie geschrieben.

## Funktionierende Außenspiegel
Die vorhandenen Cockpitspiegel zeigen zwei echte, horizontal gespiegelte Rückansichten
mit leicht nach außen versetzten Blickrichtungen. Zwei feste 256 × 112-Half-Float-
Renderziele werden maximal 15-mal je Simulationssekunde aktualisiert; ohne zusätzliche
Bloom-Pässe. Der eigene Cockpitaufbau wird bei diesen Aufnahmen ausgeblendet, um
Selbstverdeckung und rekursive Reflexionen zu vermeiden. Pause friert die Ansichten
ein; Neustart und Layoutänderungen aktualisieren sie sofort. Renderziel und Sichtbarkeit
werden auch bei einem Renderfehler wiederhergestellt; beim Verlassen werden die Ziele
und Spiegelmaterialien freigegeben.
Straße, Gelände, Küstenwasser und Tunnel reichen nun ca. 240 m nach hinten.
Überholte Gegner bleiben bis 300 m hinter dem Spieler aktiv, statt bereits nach 65 m
nach vorn versetzt zu werden. So bleiben sie in den Spiegeln sichtbar und können
auch wieder aufschließen. Die festen Geometriepools wurden entsprechend erweitert,
ohne die bisherige Sichtweite nach vorn zu verkürzen.

Unter bzw. bei 10 Sekunden Restzeit ertönt pro verbleibender Sekunde ein kurzer,
weicher Warnton (660 Hz, 120 ms). Er gehört ausschließlich zum Effektsound, nicht
zur Musik. Pause, Rennende und ein Checkpoint über 10 Sekunden stoppen ihn sofort.
Keine Echtzeit-Intervalle und keine nachgeholten Piepser nach ausgelassenen Frames
oder stumm geschalteten Abschnitten.

Die frei belegbare Pausentaste (Standard: Leertaste) öffnet die Pause ohne den Vollbildmodus zu verlassen.
ESC wird nicht mehr vom Spiel abgefangen. In Menüs behalten fokussierte Schaltflächen
und Links ihre native Leertastenfunktion. Jede Weiterfahrt (Tastatur, Button, Touch oder
Gamepad, auch nach Fokusverlust) startet einen neuen 3-Sekunden-Countdown. Physik,
Gegner, Rennuhr, Boosts und Aufgaben bleiben währenddessen vollständig eingefroren.
Auch eine während des Countdowns erneut pausierte Fahrt zählt beim Fortsetzen neu
von 3 herunter, ohne Tempo, Strecke, Zeitreserve oder Fortschritt zurückzusetzen.

Umbenennung zu **JackTools Racer**: kanonische Spieladresse ist
`/{en,de,es,fr}/jacktools-racer/`. Sowohl `/neon-apex/` als auch `/neon-racer/`
leiten direkt dorthin weiter, mit Queryparametern und Fragment. Beide alten Routen
sind noindex und nicht in der Sitemap. Der interne Schlüssel für bereits freiwillig
gespeicherte Bestwerte bleibt absichtlich `jacktools.neon-racer.records.v1`, damit
bestehende Bestwerte und die Löschfunktion unverändert funktionieren.

„Tempo halten“ ist unabhängig von der Ideallinie und standardmäßig ausgeschaltet.
Der Schalter unter „Fahrhilfen & lokale Bestwerte“ gilt für Tastatur, Touch und
Gamepad. Die Wahl bleibt während dieser Seitensitzung auch bei Neustarts erhalten,
wird aber nicht gespeichert. Bremsen, Bande und Kollisionen haben immer Vorrang;
Boosts behalten ihre bisherigen Halte- und Abklingphasen.

## Freie Tastaturbelegung
„Tastaturbelegung“ im Zahnrad-Overlay erlaubt eigene Tasten für Gas, Bremse,
Links, Rechts und Pause. Die Standardbelegung ist ↑ / ↓ / ← / → / Leertaste;
„Zurücksetzen“ stellt sie mit einem Klick wieder her. WASD/P sind keine versteckten
Zweitbelegungen mehr, können aber frei zugewiesen werden. Alle Anzeigen verwenden
Tastenkappen und zeigen die aktuelle Belegung. Doppelte Zuweisungen werden abgelehnt;
Escape bricht die Auswahl ab, Tab navigiert weiter. Browserkürzel und reservierte
Tasten bleiben dem Browser vorbehalten. Beim Zuweisen/Zurücksetzen werden gehaltene
Spieleingaben gelöscht, damit keine Taste hängenbleibt. Die Belegung gilt für diese
Seitensitzung einschließlich Neustarts; es wird nichts zusätzlich gespeichert.


## Öffentliche Bestenliste (Saison 1)

Im Start-/Pausen-/Ergebnismenü unter **Bestenliste**: Top 100 namenlose Läufe,
Filter Heute / Diese Woche / Diesen Monat / Gesamt. Kalendertage/-wochen/-monate
in Europe/Berlin, Wochenstart Montag. Punkte, Strecke, Checkpoints; Rangfolge
Punkte → Strecke → früherer Eintrag. Eigener zuletzt eingetragener Lauf wird
in dieser Seitensitzung hervorgehoben, mit Rang auch außerhalb der Top 100.

Starten fordert ein kurzlebiges Prüfticket an, **keine Ergebnisübermittlung**.
Nach Rennende erscheint eine **ungespeicherte Rangvorschau**, die nur Punkte
und Strecke anfragt. Erst **Veröffentlichen** sendet die weiteren
Plausibilitätswerte und speichert den öffentlichen Lauf. Keine Namen/Konten, Cookies, Geräte-IDs oder zusätzliche
Local-Storage-Einträge; lokale Bestwerte bleiben unabhängig. Fehlende Verbindung
oder deaktiviertes Backend blockiert niemals die Fahrt. Wiederholungen nach
verlorener Antwort benutzen dasselbe Ticket und erzeugen keinen doppelten Lauf.

Konfiguration: siehe `.env.example`. Produktion verwendet standardmäßig
`https://backend.jacktools.net`, Entwicklung einen relativen Astro-Proxy auf
`http://127.0.0.1:4340`; `PUBLIC_BACKEND_URL` überschreibt das Ziel.
Backend-Deployment und `GAMES_ENABLED=true` sind separat erforderlich
(siehe `../backend/README.md`). Games-Origin nicht für die Admin-API freigeben.

Board-Schlüssel `jacktools-racer/endless/procedural/endless-v1`.
Ideallinie und Tempo halten sind zulässig; zufällige Straßen sind nicht gleich
schwierig. Gemeinsame Tages-Challenge, Rundkurse und weitere Rennmodi sind noch
nicht freigeschaltet. Das Backend-Modell trennt Modi, Strecken und Saisons
bereits; starke Änderungen an Physik/Punkten benötigen einen neuen Ruleset-Key.
Der aktuelle Schutz ist Plausibilitätsprüfung, keine betrugssichere Replay-Prüfung.

Das Rennmenü nutzt ab 900 px verfügbarer Overlay-Breite zwei Spalten: links
Steuerung/Einstellungen, rechts Bestenliste, Fahrtrückblick und optionale lokale
Bestwerte. Auf schmalen Spielflächen werden die Bereiche untereinander angeordnet.
Die Bestenliste ist standardmäßig geöffnet und lädt direkt beim Aufruf.


### Vorschaukarte: Fahrtrichtung oder Norden oben

Standard ist **Fahrtrichtung oben**: Der Fahrzeugpfeil bleibt unten mittig,
Straße, Gegner, Boosts und Checkpoint werden gemeinsam relativ zur tatsächlichen
Fahrzeugrichtung projiziert. Drehung erfolgt in Weltkoordinaten vor der
absichtlichen Kurvenüberhöhung; dadurch bleiben Vorne/Rechts konsistent.
**Karte: Norden oben** unter Fahrhilfen hält die Kartenrichtung fest und dreht
den Fahrzeugpfeil. Eine kleine Anzeige im Kartenkopf zeigt den gewählten Modus.
Auswahl gilt nur für diese Seitensitzung, bleibt aber bei neuen Fahrten erhalten;
keine neue Speicherung oder Änderung der Punkte-/Leaderboard-Wertung.

### Lokaler API-Proxy: abschließender Schrägstrich

Die API-Aufrufe des Spiels verwenden `/tickets/`, `/runs/` und
`/leaderboard/?...`. Bei `trailingSlash: 'always'` verwirft Astro
Anfragen ohne abschließenden Schrägstrich bereits vor dem Vite-Proxy mit einer
HTML-404-Seite. Das Backend akzeptiert beide Varianten. Nicht durch eine Änderung
der kanonischen Seiten-URLs oder eine zusätzliche Admin-Origin-Freigabe umgehen.

`npm run test:proxy` prüft die echte Astro-Weiterleitung von Lesen, Startticket und
Eintragen samt Origin und JSON-Body gegen einen kurzlebigen Testserver. Verwendet
freie Ports und kontaktiert weder das konfigurierte Backend noch eine Datenbank.


### Rangvorschau nach Rennende

Ein natives modales Zusatzfenster öffnet sich nach dem Ende automatisch. Es zeigt
den vorläufigen Rang, den eigenen Lauf und bis zu zwei Rangnachbarn auf jeder
Seite – auch jenseits der Top 100. Die vier Zeitfilter gelten auch hier.
**Nicht jetzt** bzw. Escape speichert keinen Lauf; **Platzierung ansehen** im
Ergebnismenü öffnet die Vorschau erneut. Standardfokus liegt bewusst auf
„Nicht jetzt“, nicht auf der Veröffentlichung.

Die API `POST /api/v1/games/racer/preview/` erhält ausschließlich Board,
Zeitraum, Punkte und Strecke. Eine einzelne SQL-Abfrage fügt den Kandidaten nur
virtuell in die sortierte Liste ein. Kein neuer Lauf, kein verbrauchtes Ticket,
keine persistenten Vorschauergebnisse. Allgemeine Verbindungsdaten und
Anfragebegrenzung bleiben davon unberührt. Erst **Veröffentlichen** benutzt die
bisherige validierte, idempotente `/runs/`-Schnittstelle. Die endgültige Platzierung
kann sich durch zwischenzeitliche Einträge ändern.

### No manual advertising in the rank dialog

The former rank-dialog placement and its custom consent/status adapter have been
removed. The dialog's ranking and publication controls are unchanged. Only the
standard Google head script remains; account-managed placements require separate
review and gameplay exclusions.

## Portalhinweise und Spielinformationen

`/[lang]/usage/` enthält allgemeine Nutzungshinweise für Games. Ausführliche
Spielbeschreibungen, Dokumente und Hinweise sind vor dem Start erreichbar.
Die Racer-Dokumente bleiben in DE/EN mit klar gekennzeichneten Sprach-Fallbacks;
die anderen Spiele bieten Dokumente in allen vier Sprachen.

Der gemeinsame Dialog verlangt die oben beschriebenen zwei Bestätigungen, ohne
Altersabfrage. Solange eine Bestätigung fehlt, bleibt er offen; Zurück führt zur
Spielbeschreibung statt ins Spiel. Bei bereits bestätigten Hinweisen ist der
Dialog frei schließbar. Schließen oder Lesen aktiviert keine optionale Speicherung
oder Ergebnisveröffentlichung und setzt eine pausierte Partie nicht automatisch fort.

## Rundstrecke: Neon-Ring v1

- Einstieg über `/{lang}/jacktools-racer-modes/`: zwei Modus-Tiles; bisherige
  direkte Endlos-URLs bleiben bestehen. Neuer Kurs: `/{lang}/jacktools-racer-circuit/`.
- Echter geschlossener, bogenlängenparametrisierter 3D-Kurs (3506,231 m), keine
  Teleportation am Rundenwechsel. Ebene erste Version; Steilkurven, Spiralen,
  Überführungen und Qualifying sind ausdrücklich **noch nicht implementiert**.
- Gemeinsamer `RoadFrame`-Vertrag mit Position, Richtung, Krümmung und Bankwinkel,
  inklusive `pointOnRoad`; auch die Endlosstrecke bietet diesen Rahmen an. Die
  spätere räumliche Erweiterung muss Fahrphysik, Fahrzeuglage, Straße/Bande,
  Ideallinie und Kamera gemeinsam umstellen, nicht nur die Kamera kippen.
- Drei Runden, acht feste Fahrzeuge inklusive Spieler auf Startplatz 6, 3-s-Start
  und 3-s-Wiederaufnahme, keine Rennuhr-Begrenzung, keine Boosts und kein Recycling.
  Runden werden über vier geordnete Sektoren und die Start-/Ziellinie gezählt.
  Nahtlose Geometrie, Kollisionsabstände und Fahrzeugpositionen auch an der Naht.
- Derselbe Reifen-Grip (18 m/s²), Gas, Bremse und Höchsttempo wie Endlos. Für echte
  Haarnadeln mehr Lenkeinschlag (`CIRCUIT_STEERING_CURVATURE=.012`); die empfohlene
  Geschwindigkeit berücksichtigt Reifen **und** verfügbaren Einschlag. KI fährt
  dieselbe gripbegrenzte Physik, bremst, wechselt Linien und sucht freie Überholwege.
  Keine positionsabhängige Gummiband-Beschleunigung.
- Vollständige Kurskarte mit Start/Ziel und allen acht Autos; Position, Runde,
  Rundenzeit, beste Runde und Meter zum Vordermann. Ergebnis mit Rennposition,
  Gesamtzeit, schnellster Runde und Gegnerstatus. Noch nicht im Ziel befindliche
  Gegner stehen ausdrücklich als „Noch im Rennen“ mit vorläufiger Reihenfolge da.
- Gemeinsames Cockpit, G-Anzeigen, funktionsfähige Spiegel, elektrische Fahr-/Brems-
  geräusche und Musik. Getrennte Ton/Musik-Schalter, optionale Ideallinie und Tempo
  halten; anpassbare Tasten samt Zurücksetzen, Touch, Gamepad und Vollbild.
  Eingangsbestätigung und Widerruf verwenden dieselbe gespeicherte Bestätigung.
- Alle neuen Ansichten in DE/EN/ES/FR, kanonische URLs, Sprachalternativen, strukturierte
  Daten, Sitemap. Keine Werbeeinblendung im laufenden Rundstreckenrennen.
- Eigene namenlose Backend-Bestenliste: `circuit / neon-ring / neon-ring-v1`,
  heute/Woche/Monat/gesamt. Ausschließlich freiwilliges Veröffentlichen fertiger
  Drei-Runden-Rennen. Sortierung nach kleinster Gesamtzeit; intern wird dafür
  `21600000 - elapsedMs` im bestehenden Punktefeld verwendet, nie im UI als Punkte
  ausgegeben. Gesperrte v1-Distanz: `10518694 mm` (drei Runden). Änderungen an
  Geometrie/Regeln brauchen eine neue Board-/Streckenversion. Endlos bleibt getrennt.
- Backend mit aktualisieren/neustarten; keine neue DB-Migration oder `.env` nötig.
  Ohne Backend bleibt das Rennen spielbar. Einzelrunden/Bestwert dieses Besuchs
  bleiben nur im Arbeitsspeicher. Wie die vorhandene Endlosliste ist die API eine
  Plausibilitätsprüfung, keine serverautoritativ verifizierte Fahrwiederholung.


### Durchgängige Rundkurs-Ideallinie
Die Fahrlinie des Neon-Rings wird als ganzer geschlossener Bogen innerhalb ±5,5 m
optimiert (geometrische Krümmungsenergie, ca. 12-m-Stützstellen), anschließend mit
periodischen kubischen B-Splines C²-stetig interpoliert. Keine Wechsel der Linie
an willkürlichen Krümmungsschwellen, auch keine sichtbare Naht an Start/Ziel.
Das gemeinsame indexierte Band verbindet alle Querschnitte mit ca. 2-m-Auflösung;
benachbarte Dreiecke teilen ihre Eckpunkte, Breite und Farbe. Tempo-/Bremsfarben
berücksichtigen auch die Krümmung der tatsächlich angezeigten Linie, mit einer
konservativen Krümmungshülle zwischen den Abtastpunkten. Der Kurs, die Renndistanz,
die KI-Fahrweise und das Regelwerk `neon-ring-v1` bleiben dabei unverändert.
Die KI nutzt weiterhin ihre eigenen bisherigen Linien und darf die sichtbare
Fahrlinie zum Überholen verlassen. Die Straße wurde nicht nachträglich verschoben.

### Gleiche Bildsprache in Rundkurs und Endlosfahrt

Beide Modi verwenden jetzt denselben Straßenquerschnitt (`race-road-style.ts`):
Randsteine mit 2-m-Rot/Weiß-Muster, Metallfront/-rückseite und Deckel der Bande,
vertiefte Fuge, unteres/oberes Neonband, Fahrbahnkanten, violette Außenlinie,
weicher Licht-Wash, dreiteilige Leuchtpfosten und graue Fahrspurmarkierungen.
Materialfarben, Rauheit, Metallanteil, Leuchtintensität und Texturen stammen aus
**gemeinsamen** Material-Fabriken, nicht aus nachgebauten ungefähren Kopien.
Die geschlossene Straße folgt weiterhin exakt der bestehenden Kursgeometrie.

Der Rundkurs verwendet den gleichen Atmosphären-/Sonnen-Shader (gestreifte Sonne,
ringförmiger Mond, Sterne), dieselben Terrain- und Hochhausfassaden-Shader sowie
die runden Relief-Funktionen der Neon-Eröffnungslandschaft. Lediglich die Anordnung
ist auf eine feste, geschlossene Welt ausgelegt: Gelände in statischen, frustum-
gekürzten Chunks; Abstand zu **allen** Streckenästen hält Gelände und Skyline von
der Fahrbahn fern. Raycasts prüfen auch die interpolierten Geländedreiecke.
Keine Kegelberge und keine vereinfachten Neon-Quader mehr. Ein panoramisches
Sternenfeld deckt alle Fahrtrichtungen ab. Der bisherige Endlos-Himmel, seine
acht Landschaften und Biome-Übergänge bleiben erhalten. Kurslänge, Physik,
Rundenzählung, KI und Bestenlisten-Regelwerk bleiben unverändert.


### JackTools Speedway – zweiter Rundkurs

Die Streckenauswahl `/{lang}/jacktools-racer-circuits/` bietet Neon-Ring und
JackTools Speedway. Der neue Kurs unter `/{lang}/jacktools-racer-speedway/` hat
sechs Runden, acht Fahrzeuge, Startplatz 6, zwei lange Geraden und zwei nach links
führende Kurven mit sanften Übergängen zu 27° Überhöhung. Keine Booststreifen.

- `speedway-course.ts`: geschlossene, nach Bogenlänge abgetastete Geometrie;
  Bank und Krümmung sind auch am Rundenübergang glatt.
- `circuit-pose.ts`: gemeinsame Fahrbahn-Normale und Orientierung für Fahrzeuge,
  Cockpit/Kamera und Spiegel; die Überhöhung beeinflusst die echte Haftungsgrenze.
- `circuit-car-course.ts`: unveränderliche Kursfunktionen außerhalb der klonbaren
  Fahrzeugzustände. KI, Kollisionen, Befreiungsmanöver und Rundentore verwenden
  die gewählte Kurslänge. Pfad- und Tempo-Caches sind pro Kurs getrennt.
- `speedway-arena.ts`: instanzierte Tribünen und Zuschauer, Fangzäune, Flutlicht,
  Boxenanlage, Serviceflächen, Transporter, Solardächer und ein Positions-/Rundenturm.
  Die Boxengasse ist Kulisse, noch kein Boxenstopp-Spielmechanismus.
- Unterschiedliche KI-Spuren: innen kürzer, außen etwas höheres Kurventempo;
  keine Spielerpositions-basierten Aufholboni. Der vorhandene Temposchaden gilt weiter.

Vier Sprachen, gemeinsame Rennmenüs und getrennte Bestenliste
`circuit / jacktools-speedway / speedway-v1`. Nach dem Deployment auch das Backend
aktualisieren; keine neue Umgebungsvariable oder Datenbankmigration nötig.

Prüfungen: `npm test`, `npm run build`,
`npm run test:e2e -- speedway.spec.ts`. Die Browser-Renderansichten nutzen dieselbe
Produktionsszene wie das Spiel, ohne Testschalter im produktiven Rennzustand.


### Gemeinsamer Windschatten in beiden Modi

`race-draft.ts` berechnet die Aerodynamik für Spieler und KI in der Endlosfahrt,
auf dem Neon-Ring und auf dem Speedway. Über 100 km/h und mit Gas baut sich bei
12–65 m Abstand auf derselben Spur in 2,5 s eine Ladung auf: bis zu +4 % auf das
beschädigungsabhängige Motorlimit. Seitliches Ausscheren mit voller Ladung gibt
kurzzeitig bis zu +8 %; der Vorteil klingt über die letzten 1,2 s aus. Zusätzliche
Beschleunigung ist begrenzt, es gibt keine unmittelbare Geschwindigkeitszuweisung.

Bremsen, Rückwärtsfahrt, Kontakte und Booststreifen beenden den Effekt. Es gibt
kein Stapeln mit Streifenboosts; deren absolutes 400-km/h-Limit bleibt bestehen.
Rundkurse wickeln die Abstandsprüfung korrekt über die Ziellinie. Nachbarstrecken,
rückwärtsfahrende und stehende Fahrzeuge erzeugen keinen Windschatten. Der Wechsel
zu einem anderen vorausfahrenden Fahrzeug beginnt den Aufbau neu. Kurvenhaftung,
KI-Folgeabstand und Kollisionsvermeidung werden nicht aufgehoben.

Die Fahrtafel zeigt den aktuellen aerodynamischen Vorteil. Pause/Countdown frieren
Aufbau und Abklingzeit ein; ein neues Rennen setzt den Zustand zurück. Die
Rundkurs-API akzeptiert für legitime Windschattenläufe bis 385 km/h, statt bei
350 km/h abzulehnen. Deshalb Games **und** Backend gemeinsam aktualisieren.

### Zwei zusätzliche Endlos-Landschaften: Neon-Schlucht und Energiehain

Die Endlosfolge enthält zehn statt acht Landschaften. Jeder gesetzte Zufallsbeutel
enthält jede Region einmal; anspruchsvollere und ruhigere Abschnitte wechseln sich
ab. Die vertraute Neon-Ebene bleibt der Einstieg.

- **Neon-Schlucht:** dichte, leuchtende Glasfassaden, offene kleine Plätze und hohe
  Verbindungsbrücken; fließende Kurven mit bis zu 24° Überhöhung.
- **Energiehain:** schlanke Lichtsäulen mit langsam wandernden Farbverläufen und
  sanft versetztem Pulsieren, dazu schwebende Kronenringe und hohe Kabelbögen; wechselnde Kurven mit bis zu 21° Überhöhung.

Die Überhöhung läuft an den Regionsgrenzen weich auf null aus. Asphalt,
Randstreifen, Banden, Lampen, Boosts und Ideallinie teilen dieselbe Straßenfläche.
Cockpit, Gegner und Spiegel folgen der tatsächlichen Flächennormale; die
Kurvenhaftung und Tempoempfehlung berücksichtigen die Überhöhung. Es gibt keine
automatische Lenkung und auch im Stand kein seitliches Rutschen. Randgelände
bleibt unter der Straße; nahe Objekte berücksichtigen die Straßenhülle über ihre
ganze Grundstückstiefe. Alle neuen Kulissen verwenden begrenzte, recycelte
Instanzpools, ohne zusätzliche dynamische Lichtquellen oder Schattenkarten.
Namen, Beschreibungen, Landschaftsaufgaben und Besuchsstatistik sind in DE/EN/ES/FR
aktualisiert. Kein Backend- oder Umgebungsvariablen-Update erforderlich.

Die Lichtsäulen im Energiehain verwenden einen gemeinsamen instanzierten Shader:
Farben laufen weich von Türkis über Violett und Pink zu warmem Gold. Ein langsamer,
kleiner Helligkeitspuls ist je Grundstück versetzt; kein Stroboskop. Die Phase bleibt
beim Recycling ortsfest. Animation folgt der Simulationszeit (Pause friert ein),
bei reduzierter Bewegung wird Zeit null übergeben und der Farbverlauf bleibt statisch.
Keine zusätzlichen PointLights oder Schattenkarten.

### Sechs nahtlos verbundene Arcade-Kompositionen

Starting Grid, Neon Skyline, Midnight Current, High Voltage, Coastal Lights und
Final Circuit sind eigene synthetische Kompositionen mit unterschiedlichen
Melodien, Bassrhythmen, Arpeggios, Akkordfolgen und Klangfarben. Alle teilen
128 BPM und die A-Moll/C-Dur-Palette. Ein Stück dauert 32 Takte (60 Sekunden).
Vier Takte (7,5 Sekunden) verbinden zwei Stücke: gemeinsamer Am-Übergang,
durchgehender einzelner Drum-Groove und allmähliche Übergabe der Tonspuren.
Die ausgehende Melodie klingt früh aus; der gemeinsame Delay hält die Verbindung.

Ein Zufallsbeutel spielt alle sechs Stücke einmal, ohne direkte Wiederholung auch
an Beutelgrenzen. Die Landschaft gewichtet nur die nächste noch ungespielte
Auswahl, nie einen sofortigen Wechsel. Rundkurse verwenden dieselbe Sammlung
mit sportlicher Gewichtung, unabhängig von Rundenwechseln. Musik und Effekte
bleiben getrennt schaltbar. Pause/Mute stoppen auch vorausgeplante Stimmen;
verspätete Browser-Timer spielen keine Notenwarteschlange nach. Keine Downloads,
keine externen Musikdienste und kein AudioContext vor einer Nutzeraktion.

### Endloslauf: Bonusstreifen und Spurentscheidungen

Das gemeinsame gesetzte Layout liefert grüne Beschleunigung (+30 %, weiterhin
maximal 400 km/h), goldene Zeitstreifen (+3 s, Zeitvorrat maximal 45 s) und türkise
Reparaturstreifen (−5 Prozentpunkte Beschädigung, minimal null). Große Pfeile,
Uhren mit Plus bzw. Schraubenschlüssel unterscheiden die Typen zusätzlich zur
Farbe. Drei wiederholte geometrische Symbole pro Streifen benötigen keine externen
Texturen. Auch die Vorschaukarte zeigt Typ und Farbe.

Die 450-m-Zellen enthalten meist einen, gelegentlich zwei unterschiedliche
Streifen auf getrennten Spuren. Alle Kombinationen sind möglich. Beschleunigung
ist insgesamt häufiger; Zeit und Reparatur ersetzen einen Teil der bisherigen
Boosts, statt beliebig zusätzliche Boni zu stapeln. Enge Kurven werden bei der
Platzierung gemieden. Zwölf recycelte Straßenmeshes reichen für Vorder- und
Rückspiegelfenster; alle Markierungen folgen der banked surface.

Pro Zelle zählt genau eine getroffene Wahl. Ein monotoner Lauf-Marker verhindert
zweites Einsammeln durch Spurwechsel, Rückwärtsfahren oder Zurückfahren. Auch
bei vollem Zeitvorrat oder unbeschädigtem Auto wird die Wahl verbraucht: Es gibt
keine angesparten Boni. Pause, Countdown, Stillstand, Rückwärtsfahrt und Rennende
können keine Streifen einsammeln. Ein Neustart setzt den Marker zurück.
Zeit und Reparatur gelten nur für den Spieler; KI erhält weiterhin ausschließlich
grüne Beschleunigung. Reparatur erhöht nur das verfügbare Höchsttempo und springt
nicht auf eine höhere aktuelle Geschwindigkeit. Kollisionen verursachen weiter
normalen Schaden. Beide neuen Boni haben eigene kurze Effektsounds, keine neuen
Overlays. Die vier Sprachfassungen beschreiben die Regeln.

**Zusammen deployen:** `games/dist/games-deploy.zip` und
`backend/releases/jacktools-backend.zip`. Der Backend-Zeitkorridor berücksichtigt
konservativ höchstens einen Zeitbonus je erreichter Zelle. Ohne das Backend-Update
könnten längere, legitime Bonus-Läufe abgelehnt werden. Keine Migration und keine
neuen `.env`-Variablen nötig; Bestehende Ranglisten bleiben erhalten.

### Glas-Wegweiser über Bonusstreifen

Jede Bonuszelle erhält eine schlanke, beleuchtete Brücke am Beginn der Streifen.
Genau über den belegten Spuren hängen grüne Pfeile, eine goldene Uhr mit Plus oder
ein türkiser Schraubenschlüssel. Zwei Alternativen teilen sich dieselbe Brücke;
über leeren Spuren hängt kein Schild. Die transparenten, abgerundeten Glasscheiben
besitzen getönte Flächen, einen schrägen Glanzstreifen und leuchtende Doppelränder.
Symbole und Farbe stimmen mit Bodenmarkierung und Vorschaukarte überein. Nach
Verbrauch einer Auswahl werden beide zugehörigen Schilder abgedimmt.

Die Brücken folgen Fahrbahnhöhe und Überhöhung, nicht der Spielerlenkung. Stützen
stehen außerhalb der Banden; die Schilder beginnen mehr als 3,5 m über der Straße.
Sechs recycelte Brücken mit je höchstens zwei Schildern decken Vor- und Rücksicht
ab. Zusammengefasste Rahmenteile und geteilte Symbolgeometrien begrenzen Drawcalls;
Glas ist ein leichter Transparenz-Shader ohne Refraction-Renderpass, externe
Texturen oder neue Lichtquellen. Spiellogik und Backend bleiben unverändert.

### Blind-spot warning placement

Both driving modes use shared screen-space amber lamps at the left and right
stage edges, vertically centred (`blind-spot-warning.ts`). The lamps replace the
mirror-mounted LEDs so they remain in peripheral view while watching the road,
including mobile and fullscreen. Detection, independent left/right blinking
(simulation time) and steady illumination for reduced motion are unchanged.
Lamps do not intercept input and sit underneath the pause/start menus.

### Portal and game legal scopes

`/privacy/`, `/terms/` and `/usage/` describe the Games catalogue and information
pages only (including read-only leaderboard requests). Each game supplies its
own documents. JackTools Racer uses `/jacktools-racer-privacy/`,
`/jacktools-racer-terms/` (German original and English translation), and
`/jacktools-racer-usage/` (DE/EN/ES/FR). Entry dialog, detail page and game-page
footer link to these documents; the operator legal notice remains shared.
Both scopes reuse hosting, contact, rights and appearance-storage disclosures;
game confirmations, records, tickets and publication are game-only.
All documents retain the common print layout. Confirmation revisions were
updated on 26 December 2026 for the ad-free notices; earlier confirmations
require fresh explicit acknowledgement, without enabling optional storage.

Editorial separation follows the transparent, accessible-information principle
in GDPR Articles 12–13: https://eur-lex.europa.eu/eli/reg/2016/679/ . These texts are
an implementation draft, not a substitute for legal review before launch.

Empty public leaderboards share a code-native SVG starting-grid illustration
(`LeaderboardEmpty.astro`) and a short localized invitation (DE/EN/ES/FR).
The catalogue links to mode selection; in-game boards use a compact illustration
without navigation that could discard a current run. Empty states appear only
after a successful empty API response, never for connection errors. They share
the existing two-second minimum spinner/crossfade and are inert while loading;
reduced motion disables the content animation. Circuit boards use the same
loading presentation as endless/catalogue boards.

### Fahrzeug-Garage

„Fahrzeug wählen“ ist auf der Modusauswahl und im Start-/Pausenmenü beider Modi
verfügbar. Die Garage zeigt das echte vollständige 3D-Modell aus `race-car.ts`,
keine Konzeptgrafik. Pfeiltasten drehen/neigen kontinuierlich, Ziehen mit Maus
oder Touch und die vier Drehtasten funktionieren ebenfalls. Ansichten: vorne,
Seite, oben, zurücksetzen. Kamera-Neigung begrenzt, damit das Modell nicht kippt.

Der Katalog in `vehicle-catalog.ts` enthält derzeit genau einen fahrbaren Wagen;
keine Platzhalter für noch nicht implementierte Fahrzeuge. Die Auswahl ist damit
in allen Rennen derselbe Wagen. Neue Fahrzeugtypen benötigen zusätzlich eigene
Spielmodelle und Fahrphysik, nicht nur einen Katalogeintrag.

Three.js und das Vorschau-Modul werden erst beim Öffnen geladen. Ohne Eingabe
wird nur bei Größenänderungen gerendert; Schließen stoppt die Eingaben und gibt
GPU-Ressourcen frei. Escape/Zurück führt ins Menü zurück, ohne das Rennen zu
starten; Pfeiltasten und eigene Pausentasten lösen in der Garage keine Spielaktion
aus. Tastaturfokus bleibt im nativen Dialog und kehrt zum Öffnen-Button zurück.
WebGL-Ausfall zeigt einen übersetzten Hinweis statt einer blockierten Auswahl.
Keine neuen gespeicherten Browserdaten, Backendaufrufe oder externen Assets.

Robby Quest: Kugeln rollen auch von Moos-/Herzunterlagen ab, wenn das seitliche
und das schräg darunterliegende Feld freigeräumt sind. Rollen und Fallen erfolgen
in getrennten Takten; Robby darf unter der gerollten Kugel noch ausweichen.
Direktes Fallen hat Vorrang. Spiegelbildliche Regressionstests decken beide
Freiräum-Reihenfolgen sowie Flucht und Stehenbleiben ab.

Bei einem Kugeltreffer zeigt Robby Quest vor dem Ergebnisdialog eine kurze,
rein visuelle 1,3-Sekunden-Aufprallsequenz: fallende Kugel, cartoonhaft gestauchter
Roboter, kleine Funken und dezentes Rütteln. Der gestauchte Zustand bleibt bis
zum Neustart sichtbar. Reduzierte Bewegung zeigt denselben Endzustand ohne
Rütteln oder Partikel. Währenddessen läuft die Puzzle-Simulation nicht weiter;
Pause, Fokusverlust und ausgeblendete Seiten wechseln sicher zum Ergebnis.

Die Spiel-HUD und das untere Steuerpult von Robby Quest greifen das vorhandene
Werkstattbild auf: dunkle eingelassene Instrumentendisplays, Messingfassungen,
Metalltasten und eine kleine Statusleuchte verbinden sie optisch mit dem Rahmen.
Dies gilt ausschließlich innerhalb der Spielfläche; das äußere Seitenlayout
behält die gewählten Portal-Design- und Helligkeitseinstellungen bei.

Für breite und hohe Vollbildformate bleibt der präzise eingepasste Werkstattrahmen
vor einer flächendeckenden, gekachelten Ebene aus passenden Wartungspaneelen
(`public/images/robby-workshop-panels.svg`) erhalten.
So entstehen neben der quadratischen Spielfläche keine ungestalteten Farbbalken;
Die vollständige Bildhöhe einschließlich der unteren Einfassung wird eingepasst,
damit der Rahmen oberhalb des Bedienpults sichtbar bleibt. Raster und Spielobjekte
werden weder verzerrt noch abgeschnitten. Layouttests
berücksichtigen auch Ultrawide-Formate bis 3440 Pixel Breite.

### Zweite Werkstatt und Energiebomben

- Neun direkt auswählbare Level mit je acht Herzen. Das Portal startet die nächste
  Werkstatt ohne Zwischenmenü: Die alte 3D-Kammer blendet aus, die neue blendet
  während ihres eigenen 3-Sekunden-Countdowns ein. Erst nach dem letzten Level erscheint
  der Abschlussbildschirm; Neustart wiederholt das aktuell gewählte Level. Beim
  Übergang werden gehaltene Tasten und ausstehende Bewegungen zurückgesetzt.
- Level 02 „Die versiegelte Energiekammer“ hat eine zunächst vollständig geschlossene
  Trennwand. Nur ihr rissiges Segment kann mit der benachbarten Bombe geöffnet werden.
- Levelzeichen: `D` Energiebombe, `X` sprengbare Wand. Bomben fallen, rollen und sind
  ungezündet seitlich schiebbar. Wie bei Steinen bleibt nach dem Freiräumen direkt
  darunter ein Takt zum Ausweichen. Ein fallender Bombentreffer auf Robby explodiert
  sofort mit dem Energieeffekt, ohne zusätzliche Sicherungszeit. Erst wenn nach dem Fallen weder ein weiterer Fall noch ein
  seitliches Abrollen möglich ist, startet eine feste 14-Takt-Sicherung
  (2,52 s). Gezündete Bomben sind nicht mehr schiebbar. Wird ein weiterer Weg
  freigeräumt, fallen/rollen auch sie weiter, ohne ihre Sicherung zurückzusetzen.
- 3×3-Explosionen beseitigen Moos, rissige Wände und normale Objekte; Herzen,
  Ausgang, massive Mauern und Außenrand bleiben erhalten. Benachbarte Bomben
  reagieren unmittelbar in Kette. Robby muss den Bereich rechtzeitig verlassen.
- Anzeige mit orange-rotem Kern, Ziffern-Countdown, Flächenwarnung, lokalem
  Energieeffekt und getrennt abschaltbarem Sound. Pause und Start-Countdown frieren
  die Sicherungen ein. Reduzierte Bewegung unterdrückt Pulsieren und Trümmerflug.
- `robby-bombs.test.ts` enthält Schutz-, Kettenreaktions- und Fluchttests sowie einen
  vollständigen Lösungsweg durch Level 02, einschließlich aller Herzen. Das erste
  Level und sein bestehender Lösungsweg bleiben unverändert.

### Erkennbar versperrte Wege

`robby-route.ts` prüft nach jedem Spieltakt, ob das Portal und alle verbleibenden
Herzen zumindest noch potenziell erreichbar sind. Moos, verschiebbare/fallende
Objekte und noch mögliche Bombenexplosionen gelten dabei nicht voreilig als
Sackgasse. Eindeutig unverschiebbare Kugeln, festhängende Kapseln, massive Mauern
und nicht mehr sprengbare Trennwände werden berücksichtigt. Bei einem sicher
versperrten Weg stoppt das Spiel im gewohnten Menü mit Erklärung, Level-Neustart
und Levelauswahl; es wird kein Treffer oder Tod animiert.

Auch **gegenseitig verkeilte Fracht** zählt als dauerhafte Blockade: Zwei
nebeneinanderstehende Kisten oder Kugeln können weder als Zug geschoben noch
auseinandergezogen werden. Die Prüfung beginnt deshalb mit tatsächlich möglichen
Freigaben und berücksichtigt, welche Nachbarobjekte danach Platz machen können.
Fallwege, Förderbänder, Frachtportale, Magnetfelder, mögliche Explosionen und auf
Laserfeldern zerstörbare Kisten verhindern eine voreilige Einstufung als Sackgasse.
Ein festgeklemmtes Gewicht gilt auch nicht mehr als verfügbare Versorgung einer
entfernten Druckplatte. Der gemeldete Fehler in Level 28 ist mit echten Eingaben
nachgestellt; Browserprüfungen decken den Übergang ins Blockade-Menü ohne Tod und
den direkten Neustart ab.

Bei Energietoren genügt eine erreichbare Druckplatte nicht: Ein Gewicht muss sie
auch erreichen können, und mehrere Platten benötigen unterschiedliche Gewichte.
Die Prüfung verfolgt Fallrichtung und nötige Standpositionen zum Schieben; eine
Kiste am Schachtboden kann nicht ohne Platz darunter wieder hochgehoben werden.
Ein kurzes Hochschieben ist nur ein Warn-Takt auf Robbys Kopf, keine Treppe:
Die Prüfung darf daraus keine Kette von Aufwärtsschritten durch einen leeren
Schacht ableiten. Nur ein Förderband oder eine mögliche andere Stütze kann einen
solchen Hub dauerhaft tragen. Gewichte dürfen außerdem nicht ihr eigenes fernes
Tor offenhalten, während sie selbst hindurchgeschoben werden. Schiebeposition und
Plattenbelegung werden getrennt geprüft; bei automatischem Bandtransport kann
Robby dagegen tatsächlich eine entfernte Platte gedrückt halten. Mögliche
Torbelegung durch Fracht berücksichtigt weiterhin den Einklemmschutz.
Ein nur kurz hochgehobenes Gewicht zählt nicht als dauerhafte Versorgung eines
entfernten Tores; ein direkt neben Robby liegendes Tor kann er dagegen im nächsten
Schritt noch erreichen.
Der gemeldete Fehler in Werkstatt 07 (Kiste fällt eine oder zwei Zeilen an Platte II
vorbei) ist als vollständige Spielsequenz abgesichert; alle fünfzehn regulären Lösungswege bleiben
erlaubt. Der Browser prüft den Neustartdialog nach diesem Fehler ohne Robbys Tod.
Robby allein kann eine Platte nur für einen unmittelbar benachbarten Torübertritt
nutzen. Hinter dem eigenen geschlossenen Tor eingeschlossene Gewichte zählen
nicht als frei verfügbare Helfer. Diese Analyse ändert keine Bewegungsregel.

Die Prüfung ist bewusst konservativ und kein vollständiger Rätsel-Löser:
Komplizierte, nur durch eine bestimmte Zugfolge unlösbare Stellungen werden
möglicherweise nicht erkannt. Ein nur vorübergehend blockierter Weg soll das
Spiel nicht zu Unrecht beenden. Tests prüfen unter anderem beide vollständigen
Level-Lösungen und eine fehlgeschlagene Sprengung der Energiekammer.

### Elektronische Energieexplosion

`robby-explosion-audio.ts` synthetisiert den Bombenklang lokal: heller Energieknall,
absteigender Plasma-Sweep, tiefer Impuls und gefiltertes Entladungsrauschen
(ca. 0,8 s). Pro Kettenreaktions-Takt erklingt ein gemeinsamer Effekt; die Polyphonie
ist begrenzt. Der Soundeffekt-Schalter steuert ihn unabhängig von der Musik.
Pause, Stummschalten und Seitenende räumen aktive Audio-Knoten auf. Öffnet eine
fehlgeschlagene Sprengung sofort das Sackgassen-Menü, darf die Entladung zunächst
fertig klingen; erst danach wird der AudioContext angehalten.

### Druckplatten, Energietore und Kisten

Level 03–05 führen drei neue Rätsel ein: „Die Druckwerkstatt“, „Zwei Stromkreise“
und „Gewichtstransfer“. Alle fünf Werkstätten haben je acht Herzen und sind direkt
im Menü auswählbar; die Portale setzen das Abenteuer weiterhin ohne Zwischenmenü
fort. Die neuen Titel, Einführungen und Regeln sind in DE/EN/ES/FR verfügbar.

Levelzeichen: `C` Kiste, `1/2/3` Druckplatten, `I/J/K` zugehörige Energietore.
Kisten lassen sich auf freie Felder schieben und fallen ohne Unterstützung senkrecht
nach unten; anders als Kugeln rollen sie nicht seitlich. Auch unter einer Druckplatte
muss der Untergrund erhalten bleiben: Fällt ihre Kiste herunter, schließt das Tor.
Beim Freigraben direkt unter einer Kiste bleibt wie bei Kugeln ein Takt zum Ausweichen.
Alle Platten eines Stromkreises benötigen gleichzeitig Gewicht. Robby, Kisten,
Kugeln und Bomben zählen, Kapseln nicht. Tore schließen nicht auf belegte Felder;
Platten und Tore überstehen Explosionen, Kisten nicht. Gleiche Farben und römische
Ziffern verbinden die Geräte; die 3D-Tore fahren sichtbar auseinander und die
Platten senken sich unter Last. Ein kurzer elektronischer Ton meldet Änderungen.
Die Druckplatten besitzen ein abgerundetes Metallgehäuse mit eingelassener Mulde,
verschraubtem Rahmen und erhöhtem, geriffeltem Trittblech. Sichtbare Federpakete
werden beim Absenken zusammengedrückt und stellen sich nach dem Entlasten zurück.
Farblicht und Ziffer bleiben erhalten; die zusätzliche Tiefe ist rein optisch.

Robby, Kisten und Kugeln übernehmen beim Belegen einer Druckplatte deren Leuchtfarbe:
I cyan, II magenta, III gold. Ein ruhiger Lichtsaum und getönte Körper machen die
Zuordnung auch bei verdeckter Platte sichtbar. Die Rückmeldung gilt pro Gewicht,
auch wenn der Stromkreis noch unvollständig ist; beim Verlassen erlischt sie.
Gestapelte Gewichte erben nicht die Farbe ihrer Stütze, sondern zeigen nur ihre
eigene belegte Platte an. Bomben und Kapseln behalten ihre bisherigen Farben.
Bei Robby leuchten Gehäuse, Augen, Ohrlichter und Antenne passend zur Platte;
kräftig getönte Gehäuseteile, starkes Eigenleuchten und ein heller Farbhof
machen die Belegung auch auf kleinen Spielfeldern deutlich erkennbar.
Beim Verlassen kehren die LEDs zu Cyan und das Gehäuse zu seiner normalen Farbe zurück.
Sein dunkles Visier bleibt lesbar und die Figur weiterhin kleiner als eine Kachel.
Materialien sind pro Objekt getrennt; die Transport-Einblendung hält ihre
Farbkopien aktuell. Physik, Wertung und Bedienung bleiben unverändert.
Auch die großen Kistenpaneele, grauen Streben und Abschlussleisten sowie die
Kugeloberfläche leuchten jetzt vollflächig in der Druckplattenfarbe statt nur
am Rand. Robbys graue Gelenke und Arme übernehmen die Farbe ebenfalls; seine
Augen erhalten zusätzlich einen kleinen Lichtschein vor dem dunklen Visier.
Beim Entlasten werden sämtliche ursprünglichen Materialfarben wiederhergestellt.
`robby-circuit-view.test.ts` prüft Zuordnung, echte Schiebevorgänge und Rücksetzen;
`robby-cargo-view.spec.ts` prüft die tatsächlichen 3D-Materialien einschließlich
wiederverwendeter Transport-Fades auf Desktop und Smartphone.

`robby-circuits.test.ts` prüft die Regeln, die konservative Wegprüfung und die
vollständigen Lösungswege aller drei neuen Werkstätten. Die weiterhin gewünschten
Ideen (Förderbänder, brüchige Platten, Schalter, Transportportale, Energiebarrieren,
Magnetfelder) stehen dauerhaft in `design/robby-quest/ROADMAP.md`.

Die Werkstätten 04 und 05 nutzen nun die Kistenschwerkraft in ihren Lösungswegen:
freigeräumte Schächte führen Kisten auf Druckplatten. Die Lösungsprüfungen vermeiden
unbeabsichtigtes Freigraben unter bereits platzierten Gewichten. Zusätzliche Tests in
`robby-crate-gravity.test.ts` prüfen Schächte, Stapel, fehlenden Platten-Untergrund,
Torschluss, die Fluchtchance und Treffer durch fallende Kisten.


### Animierter Portalübergang

Die 3D-Elemente der alten Werkstatt werden ausgeblendet (0,32 s), danach wird die
neue Werkstatt im 3-Sekunden-Countdown eingeblendet (0,8 s). Die Rahmenillustration
und das Layout bleiben stehen. Reduzierte Bewegung verkürzt die weiche Überblendung
auf je 0,16 s; es gibt keine Flugbewegungen, Drehungen oder Blitze. Spielphysik,
Eingaben, Bombensicherungen und Musik warten bis zum Ende des Countdowns. Pause
oder Neustart während des Ausblendens übernimmt bereits die nächste Werkstatt
und setzt die Transparenz zurück; Fortsetzen startet erneut den Countdown.


### Förderbänder und Werkstätten 06–07

`<` / `>` sind dauerhafte Förderfelder, keine frei schwebenden Pfeile. Die
3D-Darstellung nutzt Metallrahmen, Rollen, ein dunkles Band und leuchtende,
richtungsweisende Chevrons. Bei reduzierter Bewegung bleiben die Details statisch;
Richtung und alle Spielregeln bleiben erkennbar. Keine neuen externen Assets.

Alle drei Simulationstakte (0,54 s) transportiert ein Band Robby sowie Kisten,
Kugeln und Bomben ein Feld in seine feste Richtung. Es trägt schwere Fracht
auch über einem freigeräumten Schacht; erst nach Verlassen greift die normale
Schwerkraft. Kapseln steigen unabhängig vom Band nach oben. Moos und Herzen (nur für
Fracht), belegte Felder, Mauern und geschlossene Tore stoppen den Transport.
Robby kann Herzen aufnehmen und das freigeschaltete Portal betreten. Am Bandende
wird er auch auf ein Moosfeld geschoben und räumt genau dieses Feld frei. Danach
bleibt er stehen, sofern er nicht selbst weiterläuft. Ein eigener Schritt hat Vorrang: kein zusätzlicher
automatischer Schritt im selben Takt. Kollisionen schieben niemanden weg, tauschen
keine Plätze und erzeugen keine Überlappungen. Fracht wird vorn beginnend verarbeitet;
neu geschobene oder gerade gelandete Objekte werden nicht im selben Takt weitergetragen.
Bomben starten beim Landen ihren normalen Zünder; das Band setzt ihn nie zurück.
Bandtechnik ist explosionsfest. Pause, Countdown und Levelwechsel führen keine
Physikschritte aus und frieren damit auch Förderbänder ein.

Werkstatt 06 **Die Förderhalle** führt Freigabe und Auffangschacht mit einem
Stromkreis ein; Werkstatt 07 **Gegenläufige Ströme** kombiniert zwei Transportrichtungen
und zwei Stromkreise. Jede hat acht Herzen. Kein Zeitlimit, kein erforderliches
Hochschieben von Kisten. Erst Empfangsschacht vorbereiten, dann Gewicht freigeben;
Moos unter den Platten als Unterstützung erhalten. Mit den folgenden Erweiterungen insgesamt fünfzehn Werkstätten,
mit Titel, Anleitung und Auswahl in DE/EN/ES/FR.

`robby-conveyors.test.ts` prüft Physik, Kollisionen, Zünder, beide Richtungen,
Robby-Steuerung, Belohnungen, Toraktivierung und beide vollständigen Lösungen.
Jeder Zug und jeder Wartetakt wird auch gegen die Sackgassenerkennung geprüft.
Die Weganalyse erlaubt Bandtransport ausdrücklich ohne Schiebeposition hinter
Fracht, damit neue Technik keine lösbaren Stellungen voreilig beendet.
Browserprüfungen decken Darstellung/Auswahl auf Desktop und Smartphone sowie
Transport, Toraktivierung, Pause und Neustart im echten Controller ab.


### Sanfter Abschluss einer verlorenen oder blockierten Runde

Die Versorgungsprüfung berücksichtigt auch die Reihenfolge der Tore in einem
einspurigen Ausgangskorridor. Ein Gewicht, das nur von einem später benötigten
Stromkreis auf einen früheren fallen könnte, ersetzt keine fehlende Lieferung.
Ebenso zählt eine Kiste nicht als hilfreicher Türhalter, wenn sie den einzigen
Weg zum Ausgang versperren würde. Echte automatische Übergaben in Laufrichtung,
Umgehungen, Abstellräume und bereits betretene Korridore bleiben konservativ
behandelt. Das benötigt keine vollständige Rätselsuche im Render-Thread.
`robby-60-jam.test.ts` stellt die festgefallene Kiste rechts unten ausschließlich
mit echten Eingaben nach und prüft auch den vollständigen richtigen Lösungsweg.
`robby-60-jam.spec.ts` prüft denselben Zustand im Spielcontroller auf Desktop und
Smartphone: Zwei-Icon-Entscheidung und Neustart von Level 60.

Die Physik stoppt sofort bei einer Sackgasse. Eine kurze lokale, absteigende
Dreitonfolge beginnt, nach 0,44 s blendet das Menü über 0,55 s weich über die
stehengebliebene Werkstatt. Bei einem Treffer läuft zuerst die vorhandene
Verlustanimation; danach folgt derselbe Abschluss. Musik stoppt dabei, der
Soundeffekt-Schalter steuert auch die Dreitonfolge. Explosionsausklang und
Abschlusston dürfen fertig spielen, bevor der Audiokontext pausiert wird.
Stummschalten, Neustart, Fehler und Verlassen der Seite räumen geplante Töne auf.

Bei reduzierter Bewegung: 0,12 s Vorlauf und 0,12 s reines Einblenden ohne
Verschieben. Normales Pausieren und die anfängliche Menüanzeige bleiben sofortig,
ohne Verlustton. Während des Vorlaufs werden Steuerung und Physik nicht fortgesetzt;
Pause kann den Abschluss unmittelbar ins richtige Neustartmenü überführen.
`robby-result.test.ts` prüft Tonfolge, Hüllkurve, Lebenszyklus und Zeitgrenzen;
Browserprüfungen decken Einblenden, Stummschaltung, Audiokontext und Pause ab.


### Brüchige Bodenplatten und Werkstätten 08–09

`F` markiert eine begehbare, sandfarbene Bruchplatte mit Fugen, bernsteinfarbenen
Markierungen und acht Lichtsegmenten. Für Objekte ist sie wie Moos zunächst ein
Hindernis bzw. Untergrund unter ihnen. Nur Robby löst beim Betreten den Bruch aus,
auch wenn ein Band ihn daraufträgt: drei Rissstufen, abnehmende Lichtsegmente und
nach zwölf vollen Takten **2,16 Sekunden Spielzeit** Zerfall. Erneutes Betreten
setzt keinen Timer zurück. Die Deadline gehört zur deterministischen Simulation,
nicht zu Renderframes oder Wandzeit: Pause, Start-/Fortsetzungs-Countdown und
Ergebnisübergänge verbrauchen keine verbleibende Zeit.

Die zerstörte Zelle wird `empty` und bleibt für Robby begehbar: kein neues Loch-
oder Absturzsystem. Darüber liegende Gewichte folgen den bestehenden Fall-,
Roll-, Bomben- und Kollisionsregeln, inklusive normalem Flucht-Warntakt.
Schwere Fracht aktiviert intakte Platten nicht und kann nicht auf sie geschoben
oder transportiert werden. Explosionen zerstören sie sofort. Snapshot und
Neustart kopieren bzw. initialisieren alle Deadlines und Bruchzustände sauber.

`robby-floor.ts` berechnet nur Darstellungsstufen. Vier separate Keramiksegmente,
sichtbare Risse und ein kurzer Zerfall in die Tiefe bilden die 3D-Ansicht.
Bei reduzierter Bewegung verschwindet die Platte ohne Partikelflug; die Risse
und Spielregeln bleiben eindeutig. Lokale Synthese vertont Anriss und Bruch.

Werkstatt 08 **Die Risskammer** beginnt mit einer gefahrlosen Platte neben dem
Start und lässt anschließend eine Kiste auf Platte I fallen. Werkstatt 09
**Brüchige Übergabe** kombiniert zwei Auslösepunkte, gegenläufige Bänder,
vorbereitete Empfangsschächte und zwei Stromkreise. Jede Werkstatt hat acht
Herzen und einen vollständig getesteten Lösungsweg. Titel, Auswahl, Detailseite
und Anleitung sind in DE/EN/ES/FR verfügbar. Kein erforderliches Hochschieben,
kein Zeitlimit für das gesamte Rätsel, kein unnötig knappes Fluchtfenster.

Die Sackgassenprüfung behandelt Bruchplatten nicht als dauerhafte Wände;
Freigabewege bleiben möglich. Tests prüfen auch eine nach Plattenbruch
unwiederbringlich verfehlte Druckplatte in Werkstatt 09. `robby-fragile.test.ts`
sichert Deadlines, Wiedereintritt, Objektunterstützung, Bänder, Bomben, Tod,
Darstellung und beide kompletten Lösungen ab. Browserchecks ergänzen Desktop/
Smartphone-Auswahl, echten Frachttransport, Pause/Countdown und Neustart.

### Kompaktes Robby-Menü auf Laptops

Bei mindestens 900 px Breite und höchstens 900 px Höhe nutzt das Menü zwei
Spalten: links Titel und Levelhinweis, rechts Start/Fortsetzen, Einstellungen und
Levelwahl. Hilfe und Navigation folgen darunter, Rechtslinks bleiben vollständig
sichtbar. Abstände und Schmuck werden bei höchstens 700 px Höhe zusätzlich
reduziert; interaktive Hauptflächen bleiben mindestens 48 px hoch. Der globale
klebrige Seitenkopf wird bei den Layouttests als benötigter Platz berücksichtigt.

Es entsteht kein eigener Menü-Scroller und keine abgeschnittene Maximalhöhe.
Die freiwillig aufgeklappte Anleitung kann weiterhin die Seite verlängern.
Auf Smartphones bleibt das großzügige einspaltige Layout mit normalem Seiten-
Scrollen erhalten. Die Umordnung gilt auch für Start-, Neustart- und Ergebnis-
Menüs; Einblenden und Spiellogik bleiben unverändert.
Browserregressionen prüfen 1366×768, 1280×720 und 1024×600 in DE/EN/ES/FR,
Vollbild ohne innere Scrollleiste sowie das Smartphone-Layout.


### Robby Quest: dauerhafte Schalter (Werkstätten 10–11)

- `a/b/c` sind Schalter der Kanäle I/II/III. Robbys Eintritt (auch per Band)
  kippt `circuit.latched` genau einmal. Warten, Weggehen oder Fracht ändern nichts.
- `(`/`)`, `[`/`]`, `{`/`}` sind steuerbare Links-/Rechtsbänder der Kanäle
  I/II/III. Bei eingeschaltetem Schalter wird ihre Basisrichtung umgekehrt.
  Die bisherigen `<`/`>` bleiben unverändert. Physik und Pfeile verwenden dieselbe
  `robbyBeltDirection`-Abfrage; kein eigenständiger Renderzustand entscheidet.
- Ein Kanal darf nur Tore, nur markierte Bänder oder beides versorgen. Sind auch
  Druckplatten vorhanden, öffnet Schalter ODER Plattengewicht seine Tore. Die
  Bandumkehr hängt ausschließlich am Schalter. Belegte Tore schließen weiterhin
  nie auf Robby oder Fracht. Explosionen zerstören keine Schalter.
- Schalter als eingelassenes Schaltpult mit beweglichem Hebel, I/II/III-Symbol
  und leerem Ring / gefüllter Lampe; passende Bänder tragen dasselbe Symbol.
  Ruhiger Zweiklang, über den vorhandenen Ton-Schalter stumm schaltbar.
- **10 Der Schaltraum:** Schalter I öffnet die Trennwand dauerhaft. Erneutes
  Betreten schließt wieder; Rückweg und erneutes Öffnen bleiben möglich.
- **11 Zwei Lieferungen, ein Band:** zuerst Auffangzellen (3,4) und (9,4)
  freiräumen. Kiste (5,2) durch Entfernen von (5,3) freigeben, sofort seitlich
  ausweichen und links auf Platte II (3,5) liefern. Schalter I (6,7) betreten,
  danach Kiste (7,2) über (7,3) freigeben und rechts auf Platte III (9,5) liefern.
  Moos unter (3,5) und (9,5) erhalten. Tore (10,7)/(12,7) führen zu den übrigen
  Herzen und zum Portal. Keine Kiste muss angehoben werden.
- Wegprüfung berücksichtigt erreichbare Schalter in ihrer monotonen Relaxation
  und lässt bei erreichbarer Umkehr beide Bandrichtungen zu. Ein Stromkreis ohne
  Druckplatten gilt nicht allein wegen einer leeren Plattenliste als eingeschaltet.
  Sie bleibt bewusst eine konservative Sackgassenprüfung, kein vollständiger Solver.
- Insgesamt elf Level und vier vollständige Sprachfassungen. Engine-Tests prüfen
  beide kompletten Lösungen mit Wegprüfung nach jedem Takt, gemeinsame Schalter,
  unabhängige Kanäle, Bandumkehr/Fracht, Explosionsfestigkeit und Snapshot-Isolation.
  Browserregression prüft tatsächliche Level 10/11, Touch-Bedienung, Pause,
  Countdown, Neustart und sichtbare Richtungszustände auf Desktop und Smartphone.


### Robby Quest: Transportportale (Werkstätten 12–13)

- `p/q/t` bilden Paare A/B/C mit exakt zwei Feldern je Symbol. Das Tile heißt
  `transport`; es ist nicht der grüne Levelausgang. Paare liegen in `portals`,
  die einzige gemeinsame Zielabfrage heißt `robbyTransportTarget`.
- Robby und sämtliche Frachtarten (Kiste, Kugel, Bombe, Kapsel) reisen. Transport
  wird nach normaler Bewegung einmal aufgelöst, Fracht nach stabiler Objekt-ID
  vor Robby. Keine Rekursion, kein Tauschen, keine Doppelbewegung oder Fernschub.
  Ein belegtes Ziel hält den Eingang und wird im nächsten Takt erneut geprüft.
  Der Spieler kann das wartende Feld verlassen oder Fracht beiseiteschieben.
- `portalLock` hält jedes angekommene Objekt auf seinem Zielfeld gegen erneutes
  automatisches Springen gesperrt. Verlassen und Wiedereintritt erlauben Rückreise.
  Keine Echtzeit-Timer; Pause und Countdown frieren auch diese Mechanik ein.
- Wartende Eingänge halten Fracht; nach Ankunft folgt sie ab dem nächsten Takt
  wieder ihrer Schwerkraft. Fallbewegung wird am Ziel zurückgesetzt, damit Robby
  unter einer Ankunft die normale Warn-/Fluchtchance bekommt. Bombenzünder werden
  weder verlängert noch zurückgesetzt. Fallende oder rollende Bomben zünden beim Landen normal;
  auch auf blockierten Eingängen laufen ihre Zünder und Explosionen weiter.
- Lokale 3D-Pads mit Metallrahmen, Buchstabe und blauem/violettem/amberfarbenem
  Ring; dezente Rotation auf Simulationszeit, kurzer Lichtimpuls beim Versetzen.
  Kleine orange Leuchte zeigt ein belegtes Ziel. Reduzierte Bewegung deaktiviert
  Rotation und Puls. Ankunftspositionen werden ohne Interpolation durch Wände
  gesetzt, Kugeln erhalten dabei keine irrsinnige Rollrotation. Gemeinsamer Ton-
  Schalter steuert auch den leisen dreiteiligen Transportklang.
- `robbySnapshot` kopiert Paare, Sperren und Transport-Endpunkte tief. Die
  konservative Wegprüfung folgt Portalverbindungen auch für Fracht/Bomben und
  friert ein gefangenes Objekt mit möglichem Portalausgang nicht fälschlich ein.
  Sie bleibt bewusst eine Relaxation und kein vollständiger Unlösbarkeitsbeweis.
- **12 Die verbundenen Kammern:** A verbindet (4,5) und (11,5) über die volle
  Trennwand x=8. Links sammeln, bei (3,5) rechts einsteigen, rechts sammeln.
  Beide Richtungen bleiben nutzbar; Ankunft blockiert automatisches Zurückspringen.
- **13 Lieferung durch den Raum:** B (4,8)/(10,8) ist Robbys Hin-/Rückweg.
  Rechts zuerst (9,4) unter A (9,3) freiräumen; Moos unter Platte I (9,5) bei
  (9,6) erhalten. Über B zurück, Kiste (2,2) durch Freiräumen von (2,3) freigeben
  und sofort zur Seite treten. Band (2,4) trägt sie auf A (3,4), das sie nach
  (9,3) versetzt; sie fällt auf Platte I und öffnet das Tor (12,7). Über B zu den
  übrigen Herzen und zum Ausgang. Kein Hochheben von Kisten erforderlich.
- Insgesamt dreizehn Werkstätten, jeweils acht Herzen, alle vier Sprachen inkl.
  Anleitung und Levelauswahl. Tests decken Pair-Validierung, belegte Ziele,
  Wiederholungs-/Rücksprungsperre, benachbarte Portale, Band-/Schub-Fracht,
  Schwerkraft/Fluchtchance, Bombenzünder/Explosionen, Kapseln und tiefe Kopien ab.
  Beide vollständigen Level-Lösungen prüfen nach jedem Simulationstakt den Weg.
  Browserregression prüft Desktop und Smartphone mit direktem Antippen des Bretts,
  Rückreise, Pause/Countdown, Neustart sowie die echte Kistenlieferung in Level 13.

### Robby Quest: schmales Pausenmenü

Overlay-Spalte, Menü und innere Grid-/Flex-Elemente dürfen unter ihre intrinsische
Textbreite schrumpfen (`minmax(0,1fr)` / `min-width:0`). Die native Levelauswahl
bleibt innerhalb ihrer Zeile, lange übersetzte Beschriftungen umbrechen. Icons,
Toggle-Schalter und mindestens 48 px hohe Bedienflächen werden nicht verkleinert.
Auf besonders schmalen Displays sind nur die seitlichen Abstände kompakter;
vertikales Seiten-Scrollen bleibt erlaubt, nichts wird seitlich abgeschnitten.
Browserregression: echtes Pausenmenü in DE/EN/ES/FR bei 320, 360, 390, 480, 600,
768 und 899 px, inkl. langer Levelauswahl, Hilfetext und Bedienflächenmaßen.

### Robby Quest: direktes Antippen statt unterem Steuerkreuz

- Kein unterer Tastenblock mehr, auch nicht auf Desktop oder im Vollbild. Der
  Status bleibt als Live-Region für Screenreader erhalten. Pfeiltasten/WASD,
  Pause und Neustart funktionieren unverändert; Mausklicks aufs Feld ebenfalls.
- `robby-tap.ts` rechnet CSS-Pixel mit exakt demselben `robbyBoardFrame` wie die
  orthografische Szene ins Raster um. DPR spielt keine Rolle, Rand/Illustration
  sind keine Ziele. Größenwechsel und Vollbild verwenden die aktuellen Maße.
- Gleichzeilige/-spaltige Ziele erzeugen einen geraden Laufauftrag bis zum Feld.
  Diagonale Ziele bedeuten genau EIN kardinales Nachbarfeld entlang der stärkeren
  Achse; bei Gleichstand waagrecht. Keine diagonalen Schritte, keine automatischen
  Kurven, kein Pathfinding um Hindernisse oder Gefahren herum.
- Ein Schritt pro normalem Simulationstakt. Kollisionen, Schieben und Fallen
  entscheidet weiterhin nur `stepRobby`. Bei blockiertem Schritt, Zielankunft
  oder unerwartetem Positionssprung (z.B. Transportportal) endet der Auftrag.
- Neuer Tipp ersetzt den Auftrag; Robby antippen stoppt. Tastatur übernimmt sofort.
  Pause, Countdown, Neustart, Levelwechsel, Fokusverlust und Zustimmungsdialog
  löschen alte Aufträge. Während dieser Zustände starten keine neuen Taps.
- Nur primärer Pointer, normale linke Taste und eine kurze Tippgeste gelten.
  Ziehen über zwölf CSS-Pixel, Pointer-Abbruch und zusätzliche Finger erzeugen
  keine Laufaufträge. Ein nicht-interaktiver Feldrahmen markiert das tatsächliche
  Ziel; keine blinkende Animation, kein zusätzlicher Platzbedarf außerhalb des Bretts.
- Anleitung DE/EN/ES/FR angepasst. Pure Tests decken sämtliche Rasterzellen auf
  Handy-/Desktop-/Vollbildmaßen, gerades Gehen, Diagonalen, Hindernisse, Schieben
  und Transportabbrüche ab. Browserchecks verwenden echte Canvas-Klicks bzw.
  Touch-Taps statt der entfernten Richtungstasten.


### Robby Quest: rhythmische Energiebarrieren (Werkstätten 14–15)

- `Z` und `Y` sind `barrier`-Felder mit Taktversatz 0 bzw. 24. `barriers`
  speichert ausschließlich Koordinaten und Offset; `robbyBarrierCycle` berechnet
  die Phase aus `game.tick`, niemals aus Echtzeit, Renderframes oder Timern.
  48 Takte / 8,64 Sekunden Zyklus: 18 geschlossen, 30 offen; die letzten acht
  offenen Takte warnen (3,24 / 5,4 / 1,44 Sekunden Spielzeit).
- `robbyBarrierState` / `robbyBarrierOpen` sind die gemeinsame Quelle für
  Kollisionen, Darstellung und Diagnose-HUD. Ein durch Robby oder andere Fracht
  belegtes Feld bleibt sicher offen; Kisten sind davon ausgenommen und werden
  beim Beginn der roten Phase vor allen Bewegungen zerstört. Andere Belegungen
  bleiben geschützt,
  auch während der rechnerisch geschlossenen Phase (`held`). Der Takt wird nicht
  zurückgesetzt; das Feld darf nach dem Verlassen sofort wieder schließen.
  Kein Kontaktschaden, kein allgemeines Level-Zeitlimit.
- Geschlossen blockiert es Spieler, Schieben, Förderbänder, fallende und steigende
  Fracht. Offen gelten normale Bewegung und Schwerkraft. Schließende Felder
  zerquetschen keine Figuren. Normaler Fallschaden anderer Objekte bleibt erhalten.
  Explosionsfeste Felder, unveränderte Bombenzünder – auch über geschlossenen Feldern.
- Einmalige Ereignisse (`barrier-open`, `barrier-close`, `barrier-warn`, `crate-burn`)
  steuern leise lokale Synth-Töne über den vorhandenen Ton-Schalter. Keine
  wiederholte Alarmfolge und keine zusätzlichen Audio- oder Netzwerkressourcen.
- Zwei 3D-Emittersäulen mit je drei Signalleuchten und vier geraden Laserstrahlen.
  Rot geschlossen, Grün offen, Orange bei Schließwarnung oder freigehaltenem Feld.
  Keine Zahlenanzeige. Ruhiger Ein-Sekunden-Puls aus Spielzeit; bei reduzierter
  Bewegung konstant. Sichtbare Laser bedeuten gesperrt, fehlende Laser offen.
- `robbyContinueWalk` darf mit aktuellem Board an einer geschlossenen Taktbarriere
  den geraden Tippauftrag behalten. Nur dieses vorhersehbare Hindernis wartet;
  normale Wände/Fracht stoppen den Auftrag weiterhin. Keine Umwege oder Kurven.
  Tastatur, neuer Tipp, Pause und Levelwechsel können wie bisher sofort abbrechen.
- **14 Die Taktkammer:** feste Trennwand x=8 mit Laserbarriere (8,5). Beide
  Kammern in Ruhe erkunden, das Öffnungsfenster nutzen; kein Wettlauf gegen die Uhr.
- **15 Fracht im Takt:** (6,4) und (6,6) vorbereiten, Moos (6,8) unter Platte I
  (6,7) erhalten. Kiste (3,2) über (3,3) freigeben, sofort nach (4,3) ausweichen.
  Band (3..5,4) liefert nach (6,4); Barriere (6,5) lässt die Kiste bei Öffnung
  auf Platte I fallen. Das öffnet (8,5). Eine zweite, versetzte Barriere (11,5)
  führt zu den letzten Herzen. Keine Kiste muss angehoben werden.
- Fünfzehn Werkstätten mit acht Herzen und vier vollständigen Sprachfassungen.
  Wegprüfung lässt garantiert spätere Öffnungen zu, prüft aber weiter permanente
  Hindernisse und irreversibel verpasste Empfangsplatten. Vollständige Lösungswege
  beider Level kontrollieren die Wegprüfung nach jedem Simulationstakt.
- Regressionen decken Phasengrenzen, Vorwarnung, Signalereignisse, sichere Belegung,
  Fracht-/Band-/Fall-/Kapsel-/Bombenregeln, Snapshot-Isolation, Tipp-Warten sowie
  Pause-/Countdown-/Neustart-Takt ab. Browserchecks prüfen die echten Werkstätten
  auf Desktop und Smartphone; der Laptop-Menütest verwendet jetzt Level 15.

### Laserbarrieren: überarbeitete Optik

Zwei seitliche Emittersäulen mit je drei Leuchten ersetzen Uhr, Zahlenanzeige und
Lichtsegmente. Vier gerade Laser mit weißem Kern und rotem Lichtsaum erscheinen
nur im geschlossenen Zustand. Die Lampen blinken langsam grün (offen), orange
(Vorwarnung/Belegtschutz) oder rot (geschlossen). `robby-barrier-view.ts` leitet
die Darstellung aus der bestehenden Phase und Spielzeit ab. Pause friert den
Puls ein; reduzierte Bewegung hält Lampen konstant. Keine Änderung der Physik.

### Robby Quest: schaltbare Magnetfelder und Werkstätten 16–17

- `M`/`N`/`U` sind feste, explosionsfeste Emitter auf Kanal I/II/III.
  `RobbySnapshot.magnets` wird tief kopiert. Ein passender eingerasteter Schalter
  deaktiviert den standardmäßig aktiven Magneten (`robbyMagnetActive`);
  Druckplatten ändern ihn nicht. Die Parserprüfung akzeptiert Magneten als
  Schalterverbraucher, normale unvollständige Stromkreise bleiben ungültig.
- `robbyMagnetPull` prüft bis vier Felder freie horizontale Sicht. Moos, Herzen,
  feste Hindernisse, geschlossene Tore/Laser, Robby und Fracht unterbrechen sie.
  Nächster aktiver Emitter gewinnt, gleiche Gegenkräfte ergeben null.
- Nur abgestützte Metallkugeln bewegen sich alle drei Simulationstakte / 0,54 s
  seitlich. Gravitation hat Vorrang; danach Magnetzug und normales Kantenrollen.
  Förderband und wartendes Transportportal behalten Vorrang. Kein seitlicher
  Treffer, keine Überlagerung, kein Schieben weiterer Objekte. Anschließendes
  Fallen erhält die vorhandene Warnchance. Bomben/Kisten/Kapseln bleiben unmagnetisch.
- Runder Induktionsgenerator mit konzentrischen Leuchtringen, radialen Kühlrippen,
  vertieftem Energiekern, Kanalmarkierung und
  nach innen zeigenden Bodenpfeilen über höchstens vier Felder pro Seite.
  Ausgeschaltete Emitter werden dunkel und blenden die Feldpfeile aus; keine
  Daueranimation oder neuen Netzwerkressourcen. Magnetbewegung hat einen leisen,
  vom bestehenden Ton-Schalter abhängigen Synth-Ton.
- **16 Die Magnetwerkstatt:** Kugel (6,4), Magnet I (10,4), Schalter I (4,6).
  Moos (7..9,4) von rechts nach links freiräumen, dann die Zuglinie verlassen.
  Die Kugel gleitet nach (9,4). Untergrund (6..9,5) zunächst erhalten.
- **17 Magnetische Lieferung:** Magnet (10,4), Kugel (6,4), Schalter I (4,7),
  Platte II (9,5), Tor II (11,7). Über die obere Reihe (2,3) → (9,3) den
  Fallschacht (9,4)/(9,5) freilegen, (9,6) als Moosstütze erhalten, dann (8,4)
  und (7,4) freiräumen und nach (7,3) ausweichen. Die Kugel wird angeliefert und
  fällt auf die Platte. Seitliche Wände verhindern versehentliches Herunterrollen.
- 17 Werkstätten in vier Sprachen. Beide vollständigen Acht-Herzen-Lösungswege
  werden simuliert und nach jedem Takt auf mögliche Wege geprüft. Die konservative
  Wegprüfung ergänzt magnetische Seitenkanten und behandelt Emitter als fest.
  Browsertests prüfen Schalter, eingefrorene Pause, echte Maus-/Touch-Tipps,
  Lieferung zur Platte und die Darstellung auf Desktop und Smartphone.

### Robby Quest: zweispaltiges Vollbild-Pausenmenü

Die bisherige 900-px-Höhenobergrenze der Desktop-Menüregel ist entfernt. Ab 900 px
Breite stehen Einführung und Bedienung jetzt auch auf hohen Desktop-Displays und
im Vollbild nebeneinander; kurze Displays behalten ihre kompakteren Abstände.
Schmale Geräte bleiben gestapelt. Keine abgeschnittenen Inhalte und kein neuer
innerer Scrollbereich; ausgeklappte Anleitungen dürfen weiterhin Platz beanspruchen.
Browserregression: echtes Vollbild in vier Sprachen bei 1920×1080, 1440×1000,
1280×720 und 1024×600 sowie unveränderte Smartphone-Menüs.

### Robby Quest: autonome Mähroboter und Werkstätten 18–19

- `r/v/l/u` markieren einen Mäher mit Richtung rechts/unten/links/oben.
  `RobbySnapshot.mowers` und `wrecks` werden tief kopiert. `ROBBY_MOWER_TICKS=7`
  ergibt 1,26 Sekunden Spielzeit je Fahrt oder Drehung auf der Stelle.
  Nach vier Anlaufaktionen kann der Mäher mit 34 % Wahrscheinlichkeit
  eine neue freie Richtung wählen. Frisches Moos wird bevorzugt; Hindernisse
  lösen sofort eine neue freie Richtungswahl aus. Eigener gespeicherter Xorshift-
  Zustand und Aktionszähler pro Mäher: reproduzierbar bei gleichen Eingaben und
  nach Snapshot/Neustart, ohne Echtzeit oder Math.random. Keine Verfolgung.
- Mäher räumen Moos, aktivieren Schalter beim Eintritt und brüchige Böden wie Robby,
  zählen als Gewicht für Platten und halten belegte Tore/Laser offen. Herzen,
  Ausgang und Transportportale blockieren. Sie sind weder schiebbar noch magnetisch,
  fallen nicht und greifen Robby nicht an. Förderbänder tragen sie nur, wenn sie
  in diesem Takt nicht bereits selbst gefahren sind. Kein Überlagern oder Tauschen.
- Fallende Kugeln/Kisten zerstören nach dem normalen ersten Warnschritt; fallende
  Bomben detonieren beim Kontakt. Explosionen zerstören alle Mäher im 3×3-Feld.
  Ein kurzzeitig flach dargestelltes Wrack mit Funken macht den Treffer sichtbar;
  reduzierte Bewegung unterdrückt die Funken. Mäh-/Zerstörungstöne nutzen den
  vorhandenen Ton-Schalter. Keine zusätzlichen Assets oder Netzwerkressourcen.
- Die Wegprüfung ergänzt lebende Mäher als mögliche Schalterbetätiger und
  Plattengewichte. Ihre Richtungen werden bewusst optimistisch entspannt, damit
  eine noch mögliche Helferlösung nicht vorschnell endet. Nach Zerstörung gibt es
  dieses Gewicht nicht mehr; feste Sackgassen bleiben erkannt. Kein voller Solver.
- **18 Der Gartenhelfer:** Mäher (5,3) nach rechts, Schalter I (7,4), Tor I (8,5).
  Erste langsame Fahrt räumt Moos; der Helfer erreicht selbst den Schalter. Robby
  kann ebenfalls schalten. Kein zusätzlicher Zeitdruck oder verlorene Herzen.
- **19 Ungebetene Hilfe:** Mäher (2,6) nach rechts, Kugel (6,4), belastete Platte I
  (7,5) mit Kiste (`W`), Tor I (9,5). Moos (7,6) erhalten. Über (5,8) nach (5,5),
  warten bis der Helfer (6,6) erreicht, dann (6,5) freiräumen und sofort nach (5,5)
  ausweichen. Die fallende Kugel stoppt den Helfer vor der tragenden Moosstütze.
  Ohne Eingriff mäht er die Stütze, die Kiste fällt und das Tor schließt.
- 19 Werkstätten mit acht Herzen in vier Sprachen. Beide Lösungen werden komplett
  simuliert und nach jedem Takt auf mögliche Wege geprüft. Tests decken Takt,
  Drehung, Schalter, Platten, Bänder, fragile Böden, Magnetblockierung, Stein- und
  Bombentreffer, Neustart und Sackgassen ab. Browsertests prüfen reales Rendering,
  eingefrorene Pause, automatisches Schalten und einen gezielten Kugeltreffer.

### Mähroboter: kantigeres Gehäuse

Flaches rechteckiges Chassis mit kleinen abgeschrägten Kanten, seitlichen
Profilrädern, schrägen Frontstoßfängern und hinteren Lüftungsschlitzen ersetzt
die runde Form. Segmentiertes Schneidlicht und großer Richtungspfeil bleiben
klar sichtbar. Nur die Darstellung ändert sich, nicht Fahrverhalten oder Kollision.

### Robby Quest: Bonusblumen, Punkte und Blütenwerkstatt

- `f`/`g` sind Moos mit einer separaten `RobbyFlower`-Bonusschicht. Sie ändern
  keine Terrain-/Kollisionsregeln. `robby-flowers.ts` berechnet die Phase nur aus
  `game.tick`: 28/84 Takte Knospe, 140 Takte volle Blüte, 56 Takte Welken, dann weg
  (5,04/15,12 s → 25,2 s → 10,08 s). Werte 25/100/25, danach null Punkte.
  IDs, Öffnung, Sammlung/Wert und Entfernung werden tief kopiert.
- Robby sammelt einmalig beim Betreten, per Förderband oder Portalankunft.
  Mäher, Explosionen und Fracht entfernen ohne Punkte. Ablauf oder Entfernung
  einer Blume allein entfernt niemals Moos, hebt keine Stütze auf und spielt
  keine Rolle für Pflicht-Herzen, Ausgang oder konservative Wegprüfung.
- Herzen geben 100 Punkte. `game.score` gilt für das aktuelle Level, die HUD-Zahl
  summiert die abgeschlossenen Level dazu. Neustart setzt nur aktuelle Levelpunkte
  zurück; freie Wahl eines anderen Levels löscht die Serie. Kein Score-Farming
  durch wiederholtes Neustarten, keine Speicherung oder Backend-Übertragung.
- Der automatische direkte Portalwechsel übernimmt einmalig das Ergebnis. Im
  nächsten 3-Sekunden-Countdown stehen Levelnummer, gesammelte Blumen und Punkte
  des vorigen Levels; kein neues Menü und kein zusätzlicher Klick. Resume zeigt
  die Bilanz nicht erneut. Letztes Ergebnis-/Verlustmenü ergänzt Blumen und Punkte.
- Volumetrische Blüten mit Stiel, Blättern, sechs Petalen und gelbem Kern. Knospen
  sind geschlossen, volle Blüten geöffnet, Welken lässt Blätter verblassen,
  absinken und verschwinden. Kein Blinken oder Dauerwackeln; reduzierte Bewegung
  unterdrückt die kurze Sammel-Partikelbewegung. Sanfter Zweiklang über Ton-Schalter.
- Erste Werkstatt: drei optionale Blumen auf bisherigem Moos. **20 Die
  Blütenwerkstatt:** sechs Blumen (früh/spät) und acht Herzen; beide vollständigen
  Lösungen mit/ohne sämtliche Boni sind simuliert, mit Wegprüfung nach jedem Schritt.
  Mit diesem ersten Blumen-Ausbauschritt 20 Werkstätten in vier Sprachen
  (aktuell 24, siehe nachfolgenden Abschnitt). Smartphone-HUD bündelt Punkte/Schritte.
- Weitere vom Nutzer gewünschte Sammelmechaniken bleiben ausdrücklich geplant:
  Leuchtpilze, Energiesamen, Gruppenbonus, seltene goldene Blüte und Samenfreilegung
  durch den Mäher; Details stehen in `design/robby-quest/ROADMAP.md`.


### Robby Quest: Entdeckungsboni und Werkstätten 21–24

Zusätzlich zu den normalen Bonusblumen gibt es jetzt Leuchtpilze, Energiesamen,
Blütengruppen und eine seltene goldene Sternblüte. Alles bleibt freiwillig:
Acht Herzen öffnen weiterhin das Portal; Boni ändern keine Kollisionen, Stützen
oder Lösbarkeitsregeln. Die bestehenden 20 Werkstätten bleiben erhalten.

- `i`: Leuchtpilz; tatsächliches Entfernen benachbarten Mooses enthüllt ihn.
  150 Punkte bei voller Reife, gepunkteter leuchtender Hut.
- `s`: Samen auf Moos; Freilegen durch Robby oder Mäher startet 10,08 Sekunden
  Wachstum. Keimling noch nicht sammelbar, danach normale Bonusblume. Ein erster
  Mäherdurchgang enthüllt, ein späterer kann die Pflanze abmähen.
- `e` / `j`: Blütengruppe I / II, als Ringmarkierung sichtbar. Pro vollständiger
  Gruppe einmalig 200 Punkte zusätzlich zu den einzelnen Blumen, eigener Klang.
- `G`: achtzackige goldene Blüte; 75/300/75 Punkte, volle Blüte 75,6 Sekunden.
  Ihre Sternform unterscheidet sie unabhängig von der Farbe.

Werkstätten 21–24 führen Entdeckungen, Samen/Mäher, Gruppen und den goldenen Umweg
nacheinander ein. Die vier Übersetzungen sind vollständig. Score/Bilanz zählen
Pilze und Blumen gemeinsam als Boni. Kein Bonus wird gespeichert oder publiziert.
Pausen und Countdowns halten sämtliche Wachstums-/Verwelkzeiten an. Explosionen
und Fracht können auch verborgene Samen entfernen; Entfernen gibt keine Punkte.

Tests: `tests/robby-discoveries.test.ts` prüft Lebenszyklen, Gruppenbonus ohne
Mehrfachauszahlung, Snapshot-Isolation, Mäher-/Explosions-/Frachtwechselwirkungen
und vollständige Lösungen jedes neuen Levels mit allen sowie ohne jegliche Boni.
`tests/robby.spec.ts` prüft die vier neuen Auswahloptionen und 3D-Darstellung auf
Desktop und Smartphone; bestehende Punkte-/Bilanz-/HUD-Regressionsprüfungen bleiben.

### Robby Quest: elegante Werkstatt-Timeline statt Dropdown

„Level wählen“ öffnet eine eigene Reiseansicht mit 24 direkt anwählbaren
Werkstätten in vier Kapiteln. Statt einer Kachelmatrix: kleine runde Illustrationen
am dezenten grünen Reisepfad, rechts daneben Levelnummer und Titel. Die gesamte
Zeile ist anklickbar. Warmes Messing, ruhige Waldgrüntöne und der zurückhaltende
Werkstatt-Hintergrund folgen dem bestätigten Timeline-Entwurf.

Die 24 lokalen WebP-Vignetten unter `public/images/robby-levels/` illustrieren die
zentrale Mechanik des jeweiligen Levels. Es sind **Konzeptillustrationen, keine
Screenshots oder maßstabsgetreuen Karten**. Die Quelldatei und Zuordnung liegen in
`design/robby-quest/assets/`. Keine zusätzlichen WebGL-Szenen, externen Bilddienste,
Sterne oder erfundenen Fortschritts-Sperren. Das aktuelle Level ist mit grünem
Bildrand, dezentem Hintergrund und Text markiert, nicht allein durch Farbe.

- Hauptbutton „Abenteuer starten“ beginnt immer eine neue Serie bei Level 1.
- Auswahl einer Zeile startet dieses Level direkt mit drei Sekunden Countdown;
  kein zusätzliches Startmenü. Die freie Levelwahl beginnt eine neue Punkteserie.
- „Fortsetzen“ führt dagegen die pausierte Partie unverändert weiter.
- Zurück/Escape aus der Reise verändert weder Level noch Punktestand/Spielzeit.
- Auf allen Bildschirmgrößen eine elegante vertikale Timeline; Bilder und
  Abstände werden auf kleinen Geräten kompakter, lange Titel dürfen umbrechen.
  Scrollen erfolgt über die Seite bzw. die Vollbildfläche, ohne inneren Scroller.
- Vier Sprachen, sichtbarer Tastaturfokus, native Buttons und reduzierte Bewegung.
  Der pausierte 3D-Hintergrund bleibt während der Reise verborgen und in seiner
  Rendergröße begrenzt, auch wenn die Levelübersicht weit über den Bildschirm reicht.
- Beim Start eines weit unten ausgewählten Levels wird die Spielfläche wieder
  sichtbar in den Bildschirm geholt; im Vollbild wird die Scrollposition zurückgesetzt.

Browserregressionen prüfen direkte Auswahl/Countdown, Rückkehr ohne Fortschritts-
verlust, runde Bilder neben Text, aktuelle Markierung und das Layout bei 320–1100 px
in allen Sprachen. Eine zusätzliche Prüfung deckt Auswahl im Vollbild und den
Neustart bei Level 1 ab. Bestehende Leveltests wählen jetzt über die Zeilen und
pausieren für ihre Spielbrett-Prüfungen den ersten Countdown-Frame über den echten HUD.

### Robby Quest: aufgeräumtes Start-/Pausenmenü

„Abenteuer starten“ bzw. „Fortsetzen“ und „Level neu starten“ sind zwei große,
nebeneinander angeordnete Kacheln mit zentriertem Icon über dem Text – analog
zu JackDoku. Darunter liegt die Levelwahl; Bestenliste und Datenschutz bleiben
separat zugänglich. Die Kacheln behalten auch auf schmalen Geräten zwei Spalten,
während ihre Beschriftungen umbrechen dürfen. Ein Neustart aus dem Pausenmenü
setzt das aktuelle Level direkt zurück und beginnt mit drei Sekunden Countdown.
Die bestehende abbrechbare Rückfrage bei der R-Taste während des Spielens bleibt.

Sound, Musik und „Ergebnisse veröffentlichen“ stehen ausschließlich im
Zahnrad-Overlay, nicht zusätzlich im Pausenmenü oder in der Bestenliste. Die
Audio-Schalter sind die tatsächlichen Spielsteuerungen, keine versteckten Kopien.
Die Veröffentlichungspräferenz gilt weiterhin nur für die offene Spielsitzung,
startet mit „Nach jedem Level fragen“ und ist jederzeit im Einstellungsmenü änderbar.
Ein Fehler bei automatischer Veröffentlichung bleibt im Pausenmenü sichtbar.
Schließen der Einstellungen während einer Partie setzt diese erst nach dem
Drei-Sekunden-Countdown fort; aus einem pausierten Menü bleibt das Spiel pausiert.
Vollbild wird unverändert über den Header-Button gesteuert. Alle vier Sprachen,
Tastaturfokus und responsive Layouts werden berücksichtigt.

### Robby Quest: Kopfzeile der Levelreise

Zurück liegt neben dem Titel in einer kompakten Kopfzeile. Im Vollbild bleibt
sie beim Scrollen der gesamten Levelreise oben sichtbar; es gibt weiterhin
keinen zusätzlichen inneren Scrollbereich. Auf schmalen Geräten wird Zurück
als beschriftetes Pfeil-Icon mit zugänglichem Namen angezeigt. Der erklärende
Text scrollt mit den Leveln, damit die feste Kopfzeile wenig Platz benötigt.
Responsive Sprachtests und ein Vollbildtest prüfen Anordnung, Mindestgröße,
sichtbare/klickbare Navigation nach längerem Scrollen und die direkte Levelwahl.

### Robby Quest: freiwillige Level-Bestenlisten (Company-Backend)

- Eigene Boards für alle 24 Level, `game=robby-quest`, `mode=level`,
  `track=level-01` … `level-24`, `ruleset=workshop-v1`.
- Reihenfolge: Punkte absteigend, eigene Schritte aufsteigend, aktive
  Simulationszeit aufsteigend, danach früherer Eintrag/ID. Keine versteckte Formel.
- Schritte zählen echte eigene Rasterbewegungen; blockierte Eingaben, Förderband-
  und Transportbewegungen erzeugen keine zusätzlichen eigenen Schritte. Das
  bestehende Engine-Feld `moves` bleibt für Spiel-/Animationsregressionen unverändert.
  HUD, Bilanz und Bestenliste zeigen dagegen einheitlich die eigenen Schritte.
  Zeit = Simulationsticks × 180 ms; Pause, Countdown, Menüs und Übergänge zählen nicht.
- Beim ersten Countdown eines neuen Versuchs wird ein 24-Stunden-Ticket beantragt.
  Fortsetzen nutzt dasselbe Ticket; Neustart/Levelwahl/neues Level ein neues.
  Offline bleibt das Puzzle spielbar. Keine automatische Veröffentlichung.
- Erfolge werden vor dem Portalübergang eingefroren. Der letzte abgeschlossene
  Versuch pro Level bleibt in dieser geöffneten Seite vorgemerkt, auch bei Neustart
  oder Levelwechsel. Kein LocalStorage für Laufdaten. Nach Schließen/Neuladen weg.
- Bestenliste im Pausenmenü sowie über das Pokal-Icon der Levelreise. Levelauswahl,
  Heute/Woche/Monat/Gesamt, Top 100, Medaillen und eigener veröffentlichter Lauf auch
  außerhalb der Top 100. Vorschau mit zwei Nachbarn davor/danach, Veröffentlichung
  nur per Button. Fehlversuche werden nicht gewertet. Freie Levelwahl ist erlaubt.
- Gemeinsamer stabiler Spinner/Überblendung; weiterhin nur ein Scrollbereich.
  UI, Spielanleitung und Datenschutz in DE/EN/ES/FR. Bestätigungsrevision siehe `GAME_CONFIRMATION_REVISION`.
- `backend/migrations/006_robby_leaderboard.sql` wird beim Backendstart automatisch
  angewendet. Bestehende `GAMES_ENABLED`, `GAMES_ALLOWED_ORIGINS` und
  `PUBLIC_BACKEND_URL` gelten unverändert, keine neuen .env-Schlüssel. Lokal läuft
  `/api/v1/games/robby/` über denselben Astro-Proxy wie Racer/Invaders.
- Backend: strikte Felder, Level-/Versionsbindung des Tickets, score-/zeitbezogene
  Plausibilitätsgrenzen, idempotente transaktionale Speicherung und getrennte
  Rate-Limits. Keine Namen/Konten/öffentliche Spielerkennung, keine IP an Läufen.
  Wie bei den anderen Prototypen kein autoritativer Replay-/Manipulationsschutz.
- Gespeichert werden alle bestätigten Veröffentlichungen; nur die ersten 100
  werden regulär angezeigt. Jede Änderung an Layout, Boni oder Wertungsregeln
  benötigt eine neue Boardversion und aktualisierte Score-Caps. Clienttests
  vergleichen die Caps gegen die tatsächlichen 24 Leveldefinitionen.
- Noch offen: getrennte Abenteuerwertung für einen zusammenhängenden Durchlauf.

### Robby Quest: kompakte Datenschutzinformationen

Der gemeinsame Bestätigungsdialog zeigt zwei getrennte Slide-Toggles. Zusätzliche
Datenhinweise sind bei Bedarf aufklappbar, damit die Bestätigung auch auf breiten,
kurzen Bildschirmen ohne Scrollen passt. Auf schmalen Bildschirmen oder bei starkem
Zoom bleibt Scrollen als Fallback möglich. Fehlt eine Bestätigung, ist Escape gesperrt
und Zurück führt zur Spielbeschreibung. Beide Bestätigungen werden pro Hinweisversion
lokal gemerkt und können durch Ausschalten der Schalter zurückgenommen werden.

### Robby Quest: Veröffentlichung direkt nach Levelabschluss

Der bisherige alleinige Weg über das Pausenmenü wird durch einen kompakten nativen
Dialog nach jedem erfolgreichen Level ergänzt. Er zeigt Level, Punkte, eigene
Schritte, aktive Spielzeit und die vorläufige Platzierung. „Ergebnis
veröffentlichen“ speichert, „Ohne Veröffentlichung weiter“ lässt den Lauf nur
vorgemerkt. Währenddessen stehen Simulation und Wertungszeit still. Danach folgt
wie bisher der Portalübergang mit neuem Drei-Sekunden-Countdown; beim letzten
Level die Abschlussansicht. Fehlgeschlagene Level lösen die Abfrage nicht aus.
Bei fehlendem Ticket oder nicht erreichbarer Rangvorschau erscheint keine
Veröffentlichungsabfrage: Der Übergang läuft automatisch weiter. Ein Ticket vom
Levelstart allein genügt nicht; vor dem Dialog wird die aktuelle Erreichbarkeit
über die ohnehin benötigte, nicht speichernde Rangvorschau geprüft. Das lokale
Ergebnis bleibt vorgemerkt und die Sitzungspräferenz unverändert.

- „Für weitere Level merken“ ist standardmäßig aus. Nur die ausdrücklich gewählte
  Antwort wird übernommen: Ja = weitere Erfolge automatisch veröffentlichen,
  Nein = ohne Abfrage weiterspielen. Ohne Merken wird beim nächsten Erfolg erneut
  gefragt. Escape überspringt nur diesen Lauf und merkt keine Antwort.
- Auswahl gilt ausschließlich in dieser geöffneten Spielsitzung, nicht im
  LocalStorage; Neuladen beginnt wieder mit Nachfragen. Sie ist unabhängig von
  den Bestätigungen zu Datenschutzhinweisen und Nutzungsbedingungen; diese erteilen keine Veröffentlichungserlaubnis.
- Im Zahnrad-Overlay lässt sich die Präferenz ändern: Nachfragen / automatisch /
  nicht veröffentlichen. Die Auswahl im Ergebnisdialog bleibt damit synchron.
- Automatische Veröffentlichung läuft im Hintergrund, ohne den nächsten Level
  auf ein Netzwerk warten zu lassen. Bei Fehler bleibt das Ergebnis vorgemerkt,
  die Auswahl fällt auf Nachfragen zurück (sofern inzwischen nicht geändert),
  und ein Hinweis steht im Pausenmenü. Bei einer einzelnen Veröffentlichung kann
  man nach Netzwerkfehler erneut versuchen oder ohne Veröffentlichung fortfahren.
- Bestehende Tickets/Backend-Endpunkte und idempotente Speicherung bleiben gleich.
  Es gibt keine Server-/Datenbankänderung und keine neue Umgebungsvariable.
- Dialog, Einstellungen und Datenschutzhinweise in allen vier Sprachen. Browser-
  Tests prüfen Ja/Nein mit Merken, spätere Änderung, Zurücksetzen nach Neuladen,
  eingefrorene Zeit, Fehler/Retry, automatische Fehlerbehandlung und Touch-Ansicht.

### Robby Quest: Bestenlisten als Werkstatt-Reise

Die Level-Bestenliste beginnt jetzt mit derselben bebilderten Timeline wie die
Levelwahl: vier Kapitel, 24 runde Levelbilder und pro Werkstatt die besten drei
Läufe des ausgewählten Zeitraums. Medaillen, Punkte, eigene Schritte und Spielzeit
sind direkt sichtbar; leere Level werden klar gekennzeichnet. Die Buttons Heute,
Woche, Monat und Gesamt gelten für die gesamte Übersicht.

Ein Klick auf eine Werkstatt öffnet ihre vollständige Top-100-Liste samt eigenem
veröffentlichten Lauf (auch jenseits der Top 100), vorgemerktem Ergebnis und
Veröffentlichungsmöglichkeit. Das startet oder wechselt **kein Spiellevel**.
Zurück/Escape führt erst zur Timeline mit erhaltener Position, danach ins zuvor
geöffnete Menü bzw. die Levelwahl. Header bleibt im Vollbild sichtbar. Weiterhin
nur eine Scrollfläche, kein mit der langen Liste wachsender Hintergrundrenderer.

- Keine Level-Dropdownbox mehr. Auch die sitzungsbezogene Veröffentlichungswahl
  nutzt synchronisierte Auswahlbuttons (Nachfragen / automatisch / nicht).
- Übersicht lädt maximal 72 Läufe über einen gemeinsamen Backend-Endpunkt, nicht
  24 Top-100-Abfragen. Kurzer 30-Sekunden-Cache beim Zurückgehen, Invalidierung nach
  eigener Veröffentlichung und ein Aktualisieren-Button in der Kopfzeile.
- Ladeanzeige mindestens zwei Sekunden, sanftes Einblenden, Fehler/Erneut laden und
  Schutz vor verspäteten Antworten beim Wechsel von Zeitraum oder Ansicht.
- Backend und Games müssen gemeinsam aktualisiert werden; keine .env-/Schemaänderung.
  Alle vier Sprachen verwenden vorhandene Levelnamen und übersetzte Statistiktexte.

### Robby Quest: Kampagnenausbau auf 100 Level (erste Etappe)

Aktuell **34 spielbare Level**. design/robby-quest/CAMPAIGN.md enthält den
Zehn-Kapitel-Plan, konkrete Entwürfe für 35–100 und Freigabekriterien.
Die zehn neuen Werkstätten 25–34 kombinieren Kugeln, Kisten, Bomben,
Rissböden, Bandumkehr, Portallieferungen, Taktbarrieren und Magnete.

- robby-expansion-levels.ts: handgebaute Zusatzlayouts, aktueller Umfang und
  Zehnerkapitel-Konstante. robby-campaign-copy.ts: vier Sprachfassungen sowie
  gemeinsame Titel/Hinweise und Kapitel für Servermarkup und Spielcontroller.
- Reise und Ranglisten-Reise zeigen **10/10/10/4** Level. Geplante Level werden
  nicht angezeigt; alle veröffentlichten bleiben direkt anwählbar.
- Passende bestehende Konzeptvignetten werden wiederverwendet; keine fehlenden
  Bild-URLs oder automatisch erzeugten Fülllevel.
- tests/robby-campaign.test.ts spielt für jedes neue Level einen vollständigen
  Lösungsweg mit echten Eingaben ab, prüft nach jedem Takt die Wegerkennung und
  wiederholt deterministisch. Ein zweiter Lauf nach langer Wartezeit prüft,
  dass Bonusverfall das Pflichtziel nicht verhindert.
- Fixture-Fingerabdrücke sichern unveränderte Layouts 01–24. Backend-Caps werden
  gegen alle tatsächlichen Levelboni geprüft.
- Backend akzeptiert jetzt level-01 bis level-34; Regelversion und bestehende
  Ergebnisse bleiben erhalten. Übersicht enthält 34 Level in einer Abfrage.
  **Games und Company-Backend gemeinsam aktualisieren bzw. das laufende Backend
  neu starten.** Keine neue Umgebungsvariable oder Datenbankmigration nötig.

### Robby Quest: Kapitel 4 abgeschlossen – Werkstätten 35–40

Aktueller Umfang: **40 spielbare Level**, vier vollständige Zehnerkapitel.
Neu: Der Zwischenparkplatz, Getrennte Leitungen, Der Rücktransport,
Die Blumenpause, Drei Arbeitsplätze und Die große Lieferung.

- Schwierigkeit durch Zwischenlagern, getrennte Stromkreise und vorbereitete
  Transportwege. Die Blumenpause ist ein bewusst ruhigeres Zwischenlevel mit
  zwei optionalen Blütengruppen, beide nachweislich in voller Blüte sammelbar.
- Level 40 verbindet Bombendurchbruch, Bandumkehr und zwei notwendige Gewichte.
  Band-Schalter und Plattentor liegen auf getrennten Stromkreisen.
- Alle sechs Layouts haben acht Herzen, vier Sprachfassungen, vollständige
  Eingabe-Replays mit Wegprüfung nach jedem Takt und einen Durchlauf nach
  Bonusverfall. Bestehende Regeln und Level 01–34 bleiben unverändert.
- Eine zusätzliche Fixture sichert die veröffentlichten Layouts 25–34.
- Bestenlisten und Backend-Caps reichen bis level-40, ohne Änderungen an den
  vorhandenen Board-IDs, der Regelversion oder dem Datenbankschema.
  Games und Backend zusammen aktualisieren bzw. Backend neu starten.
- Nächster geplanter Abschnitt: Level 41–50, Zerbrechliches Gleichgewicht.

### Robby Quest: Kapitel 5 – Zerbrechliches Gleichgewicht (41–50)

Aktueller Umfang: **50 spielbare Level**, fünf vollständige Zehnerkapitel.
Die sichere Stütze, Der letzte Steg, Abgestufte Landung, Die geschützte Leitung,
Der leichte Rückweg, Zwei Gewichte, Unter Spannung, Der verborgene Garten,
Die Übergabe und Das Gleichgewicht erweitern die Kampagne.

- Schwierigkeit durch Stützen und Reihenfolge, nicht durch schnellere Physik.
  Acht Pflicht-Herzen bleiben unabhängig von optionalen zeitabhängigen Boni.
- Alle neuen Level besitzen vollständige reproduzierbare Eingabe-Lösungen und
  einen Durchlauf nach langer Wartezeit, jeweils mit Wegprüfung nach jedem Takt.
- Vollständige Bonusroute für die freiwillige Pilzkammer; ein echter Fehlversuchs-
  Ablauf prüft, dass verlorene tragende Stütze korrekt als Sackgasse erkannt wird.
- In der Übergabe hält Robby zunächst eine Platte, lässt Fracht ein Tor belegen,
  geht außen herum und schiebt die wartende Kiste als dauerhaften Ersatz auf die Platte.
- Bestehende Layouts 01–40 bleiben unverändert; weitere Fixture für 35–40.
  Neue Titel/Hinweise, Levelauswahl und Ranglisten sind in vier Sprachen verfügbar.
- Backend akzeptiert level-01 bis level-50 mit angepassten Punktegrenzen, ohne
  Migration oder neue Umgebungsvariablen. Games und Backend zusammen aktualisieren
  bzw. Backend neu starten.
- Nächste geplante Etappe: Kapitel 6 / Level 51–60, Wege durch den Raum.


### Robby Quest: Kapitel 6 – Wege durch den Raum (51–60)

Aktueller Umfang: **60 spielbare Level**, sechs vollständige Zehnerkapitel.
Zwei bis drei Portalpaare verbinden getrennte Werkstatträume. Empfangsschächte,
Rückwege und die richtige Bandrichtung werden vor dem Versand vorbereitet.

- Zehn handgebaute Werkstätten, alle mit acht Pflicht-Herzen. Neue Kombinationen
  aus Service-/Frachtwegen, schwebender Kapsel, Bombenportal und Rissstützen.
- Level 55 ist eine ruhige Erkundung mit optionaler goldener Blüte; Level 60
  verlangt zwei unabhängige Lieferungen trotz vorhandener Serviceportale.
- Vollständige reproduzierbare Eingabe-Lösungen und ein Durchlauf nach Bonusverfall
  für jedes Level, mit Wegprüfung nach jedem Takt. Separat getestete Goldroute,
  Empfangskiste, Kapseltransport und Anti-Portalabkürzung am letzten Tor.
- Alle bisherigen Layouts 01–50 unverändert, zusätzliche Hash-Fixture für 41–50.
  Titel/Hinweise, Levelauswahl und Ranglisten in DE/EN/ES/FR; vorhandene lokale
  Konzeptvignetten dienen als Illustrationen, nicht als exakte Karten.
- Bestenlisten bis level-60 und passende Backend-Punktegrenzen. Bestehende Boards,
  workshop-v1 und Datenbankschema unverändert. **Games und Backend gemeinsam
  aktualisieren bzw. Backend neu starten**; keine neue .env-Konfiguration.
- Nächste geplante Etappe: Kapitel 7 / Level 61–70, Energie im Takt.


### Robby Quest: Kapitel 7 – Energie im Takt (61–70)

Aktueller Umfang: **70 spielbare Level**, sieben vollständige Zehnerkapitel.
Zehn handgebaute Werkstätten kombinieren die bestehenden großzügigen Laserfenster
mit sicheren Warteplätzen, Rissstützen und vorbereiteten Lieferungen.

- Der Puffer hält Fracht vor der bewussten Übergabe an ein zweites Band zurück.
  Versetzte Laserfelder haben sichere Zwischenräume statt Reaktionsfallen.
- Empfangskiste und Portalfracht belasten in Level 67 zwei getrennte Platten;
  die Prüfung in Level 70 verbindet Puffer, Portal und zweite Rissstützen-Lieferung.
- Alle neuen Level haben acht Pflicht-Herzen, echte reproduzierbare Eingabe-
  Lösungen und Durchläufe nach Bonusverfall, mit Wegprüfung nach jedem Takt.
  Sechs Lieferlevel werden auch bei acht verschiedenen Startphasen gelöst.
- Der Taktgarten bietet zwei komplett sammelbare Blütengruppen und Gold;
  Bonusroute und zwingende zwei Gewichte im Finale sind separat getestet.
- Layouts 01–60 unverändert, zusätzliche Hash-Fixture für 51–60. Vier Sprachen,
  lokale Konzeptvignetten, Levelauswahl und Ranglisten bis level-70.
- **Games und Backend gemeinsam aktualisieren bzw. Backend neu starten**.
  Passende neue Punkte-Caps, unveränderte alte Boards und workshop-v1;
  keine Migration und keine neuen Umgebungsvariablen.
- Nächste geplante Etappe: Kapitel 8 / Level 71–80, Die autonomen Gärten.


### Robby Quest: Kapitel 8 – Die autonomen Gärten (71–80), historischer Erstentwurf

**Durch die Neufassung vom 27. Dezember ersetzt; aktuelle Aufgaben und Abnahme
im [Lernpfad](design/robby-quest/LEARNING-PATH.md).** Die folgenden Angaben
dokumentieren den damaligen Ausbau auf 80 Level, nicht die heutige Kampagne.

Aktueller Umfang: **80 spielbare Level**, acht vollständige Zehnerkapitel.
Acht neue Helferwerkstätten und zwei ruhige Sammelgärten kombinieren die
bestehenden Mäher mit kontrollierter Fracht und freiwilligen Wertungswegen.

- Helfer räumen Arbeitswege, bedienen Platten und können durch eine folgende
  Kiste an ihrem Arbeitsplatz gehalten werden. Kugellieferungen stoppen Helfer
  und reisen durch Portale weiter zum vorbereiteten Empfang.
- Mähergärten sind von empfindlichen Pflichtstützen getrennt. Keine versteckte
  Frist bedroht den Pflichtweg, solange Robby die Freigabe noch nicht betätigt.
  Optionale Samen können aufgedeckt und bei späteren Durchgängen abgemäht werden.
- Alle zehn haben acht Pflicht-Herzen, echte reproduzierbare Eingabe-Lösungen
  und Durchläufe nach Bonusverfall, mit Wegprüfung nach jedem Takt.
  Acht Helferlevel werden zusätzlich nach sechs verschiedenen Wartezeiten gelöst.
- Lange Trennungsprüfung über 2000 Takte, vollständige Bonusroute für Level 78
  und Anti-Portalabkürzung bei beiden Gewichten im Finale sind separat getestet.
- Layouts 01–70 unverändert, zusätzliche Hash-Fixture für 61–70. Vier Sprachen,
  bestehende lokale Konzeptvignetten, Levelauswahl und Ranglisten bis level-80.
- **Games und Backend gemeinsam aktualisieren bzw. Backend neu starten**.
  Passende neue Punkte-Caps, unveränderte alte Boards und workshop-v1;
  keine Migration und keine neuen Umgebungsvariablen.
- Nächste geplante Etappe: Kapitel 9 / Level 81–90, Kettenreaktionen.


### Robby Quest: Kapitel 9 – Kettenreaktionen (81–90), historischer Erstentwurf

Aktueller Umfang: **90 spielbare Level**, neun vollständige Zehnerkapitel.
Zehn neue Werkstätten verbinden bestehende Regeln zu vorbereitbaren Wirkungsketten.

- Kugeln starten weitere Lieferungen, eine Bombe räumt den Bandausgang,
  die Magnetsicherung trennt Feldsteuerung und Zieltor. Eine Kiste kann durch
  Robbys kurzzeitige Plattenübernahme für zwei aufeinanderfolgende Ziele dienen.
- Geteiltes Band mit zwei Empfängern, sicherer Puffer und drei vorbereitete
  Empfangsstellen. Im Finale bleiben Bombenphase, Kugelfreigabe und Kistenübergabe
  kontrollierte Etappen statt eines hektischen Reaktionstests.
- Alle zehn haben acht Pflicht-Herzen, echte reproduzierbare Eingabe-Lösungen
  und Durchläufe nach Bonusverfall mit Wegprüfung nach jedem Takt.
  Acht Transportlevel werden zusätzlich nach fünf verschiedenen Wartezeiten gelöst.
- Ausdrückliche Zustandsprüfungen verhindern versehentlich während der Test-
  Vorbereitung ausgelöste Lieferungen. Komplette Bonusroute für Level 88 mit
  zwei Gruppen, zwei reifen Samen, zwei Pilzen und Gold ist getestet (2600 Punkte).
- Layouts 01–80 unverändert, zusätzliche Hash-Fixture für 71–80. Vier Sprachen,
  bestehende lokale Konzeptvignetten, Levelauswahl und Ranglisten bis level-90.
- **Games und Backend gemeinsam aktualisieren bzw. Backend neu starten**.
  Neue Punkte-Caps, unveränderte alte Boards und workshop-v1;
  keine Migration und keine neuen Umgebungsvariablen.
- Letzte geplante Etappe: Kapitel 10 / Level 91–100, Das Herz der Werkstatt.


### Robby Quest: Kapitel 10 – Das Herz der Werkstatt (91–100), historischer Erstentwurf

**Ziel erreicht: 100 spielbare Level in zehn vollständigen Kapiteln.**
Die letzten zehn Werkstätten kombinieren bekannte Regeln in lesbaren Etappen.

- Rücktransport, stabile Portalbrücke, Magnetsicherung, Zwischenlager und Bandumkehr,
  versiegelte Kammer, drei Stromkreise und drei Portalpaare. Ein ruhiger Bonusgarten
  unterbricht die Abschlussprüfungen. Das Finale verbindet Sprengung, Magnet,
  Portalgewicht und letzte Kistenlieferung, ohne neue Überraschungsmechanik.
- Acht Pflicht-Herzen pro Level; vollständige reale Eingabe-Lösungen mit unabhängigen
  Replays, Wegprüfung nach jedem Takt und Durchläufen nach Bonusverfall.
  Neun finale Transportlevel werden auch nach fünf verschiedenen Wartezeiten gelöst.
- Komplette optionale Bonusroute in Level 95 (2600 Punkte), erforderliche Gewichte
  der Werkstattbrücke und Haltezustände vor der finalen Freigabe sind geprüft.
- Layouts 01–90 unverändert, weitere Hash-Fixture für 81–90. Vier Sprachen,
  vorhandene lokale Konzeptvignetten und alle zehn Kapitel in Reise und Rangliste.
- Track level-100 ist vollständig unterstützt. Kein level-101 oder level-0100;
  nach Level 100 bleibt der Abschlussdialog mit erneutem Spielen und freiwilliger
  Veröffentlichung erreichbar. UI-Grenztest mit Testkarte, echte Schlusskarte
  separat durch vollständige Lösungsreplays geprüft.
- **Games und Backend gemeinsam aktualisieren bzw. Backend neu starten**.
  Neue Punkte-Caps, unveränderte alte Boards und workshop-v1;
  keine Migration und keine neuen Umgebungsvariablen.
- Danach: menschliche Testdurchläufe und Rückmeldungen zur Schwierigkeit.
  Eine mögliche Abenteuer-Gesamtwertung bleibt getrennt von Einzel-Level-Boards.

### Kontrolliertes Schieben

Ein Tipp/Laufauftrag oder gehaltener Tastendruck schiebt Fracht genau einmal.
Nach einem erfolgreichen Schub endet der Laufauftrag; zum Weiterschieben erneut
antippen bzw. die Taste loslassen und neu drücken. Das gilt für Kugeln, Kisten
und schiebbare Bomben. Ein Schub bekommt im selben Takt keinen zusätzlichen
seitlichen Roll-/Magnet-Schritt. Schwerkraft, späteres Kantenrollen, Bänder und
Portale funktionieren weiterhin nach ihren normalen Regeln.

Kisten lassen sich nicht direkt auf Förderbänder schieben. Beladung durch Fallen
von oben, Bandtransport und Schieben auf gewöhnlichen Boden bleiben erlaubt.
Sackgassenprüfung und Spielanleitung berücksichtigen die Regel. Die Übergaben
in Level 50, 64, 85 und 94 sind dafür auf tiefer liegende Bänder angepasst;
Pflichtlösungen, Wartevarianten, Übersetzungen und Prüfsummen sind nachgeführt.
Keine Änderung an Backend, Punktegrenzen oder Regelversion vor Veröffentlichung.

Förderband-Kollision: Trifft eine transportierte Kiste Robby seitlich, wird er
zerquetscht. Die Simulation stoppt sofort; die Aufprallanimation folgt der
Transportrichtung. Vor dem Bandimpuls kann Robby noch ausweichen. Andere Ladung
behält ihre bisherigen seitlichen Kollisionsregeln.

Laser und Kisten: Die Zerstörung wirkt nur auf die Kiste im Laserfeld, nicht
auf Nachbarfelder, Herzen oder Bombenzünder. Ein lokaler Energieblitz und ein
kurzer Ton zeigen den Verlust. Fehlt danach ein notwendiges Gewicht für ein
Tor, führt die vorhandene Sackgassenprüfung ins Neustartmenü. Noch lösbare
Level mit Ersatzgewichten werden nicht fälschlich beendet.

Die unveröffentlichten Werkstätten 64, 70 und 87 besitzen nun sichere Puffer
hinter dem Laser statt im Laserfeld. Die Taktbarriere sitzt davor im
Zuführungsschacht. In Werkstatt 64 erfolgt die Rissstützen-Freigabe früh
in einer grünen Phase; verspätete Freigabe kann die Kiste kosten.

### Transportplattformen: Beam-Animation

- Die Übertragung bleibt ein atomarer Physikschritt mit den bisherigen
  Sperr- und Belegungsregeln. Danach hält die Simulation für 0,72 Sekunden an:
  Robby/Fracht lösen sich am Start auf und setzen sich am Ziel wieder zusammen.
- Ein sanfter Lichtscan, farbige Energiesäulen und aufsteigende Partikel passen
  sich der Farbe des Portalpaars an. Es gibt keine Kamerafahrt und kein Blitzen.
- Nur private Materialkopien der transportierten Figur werden ausgeblendet.
  Nach der Animation sowie beim Pausieren werden die Originalmaterialien
  wiederhergestellt; die Umgebung bleibt unverändert. Neustart setzt den Effekt
  zurück. Während des Beams laufen Bombenzünder, Laser, Mäher und Wertungszeit
  nicht weiter; die Figur kann nicht unsichtbar weiterlaufen.
- Reduzierte Bewegung überspringt Effekt und Zusatzwartezeit vollständig.
  Der bestehende Transportton und Ton-Schalter bleiben unverändert.

### Kapitel 2 – neuer Lernpfad (11–20)

`robby-logistics-levels.ts` und `robby-logistics-copy.ts` ersetzen die früheren
Funktionskarten 11–20. Die Reihe bleibt bei Kisten, Platten und festen Bändern;
keine vorweggenommenen Portale, Schalter, Rissplatten, Laser oder Bonusfristen.
Die alten Karten sind nun zusammen mit 01–10 als Mechanik-Testdaten archiviert.
Normale Produktionszugriffe bekommen ausschließlich die neue Kampagne.

- Alle Karten: 16×11, acht Herzen, 800 Punkte, maximal zwei Kisten.
- Echte Lösungsreplays, sichere Warteplätze, drei Bandphasen, keine falsch
  positive Sackgasse und sinnvolle Tore ohne Umgehung automatisiert geprüft.
- Level 20 verlangt beide Platten I. Fehlende Moosstütze unter der linken
  Platte führt nach dem Kistenverlust korrekt zum blockierten Level.
- Backend und Games teilen die neue Maximalpunktzahl von 800 für 01–20;
  keine neue Regelversion, da das Spiel noch nicht veröffentlicht ist.
- Kapitel 2 wurde positiv getestet. Kapitel 3 ist inzwischen als Fortsetzung
  dieser Schwierigkeit neu aufgebaut; der aktuelle Stand steht oben im Lernpfad.

### Ausgangsportal: eigener Abschluss-Beam

Das Betreten des freigeschalteten Ausgangs löst einen 0,88-sekündigen grünen/
goldenen Iris-Beam aus: Robby schrumpft und löst sich nach innen auf, während
Lichtringe und Partikel zum Portalzentrum ziehen. Der Effekt unterscheidet sich
vom vertikalen Scan der Transportplattformen. Erst danach erscheint die
Veröffentlichungsabfrage; anschließend folgen der bestehende Levelwechsel und
Countdown. Auch Level 100 zeigt den Beam vor dem Abschlussmenü.

Währenddessen stehen Physik, Punkte und Schritt-/Zeitwertung still. Pause oder
Datenschutzdialog frieren den Effekt ein; Fortsetzen zeigt den üblichen
Countdown und setzt den Beam fort. Neustart und Levelwahl verwerfen den alten
Effekt. Reduzierte Bewegung nutzt nur eine kurze 0,16-sekündige Ausblendung,
ohne Schrumpfen, Drehung oder Partikel. Der vorhandene Abschlussklang bleibt
über den Ton-Schalter steuerbar. Keine neuen Netzwerk- oder Audioressourcen.

### Robby Quest: letztes Level merken (27. Dezember 2026)

- Beim Start eines Levels (auch beim automatischen Weitergehen) merkt sich der
  Browser ausschließlich dessen Nummer unter `jacktools.robby-quest.last-level.v1`.
- Beim nächsten Besuch auf derselben Domain und im selben Browserprofil wird
  dieses Level sprachunabhängig vorausgewählt, nicht automatisch gestartet.
  Ein gestarteter Versuch beginnt neu: Partie, Punkte und Laufdaten werden nicht
  wiederhergestellt.
- Fehlende, ungültige oder nicht mehr vorhandene Levelnummern ergeben Level 1.
  Gesperrter Speicher bzw. Schreibfehler verhindern das Spielen nicht.
- „Lokale Einstellungen“ löscht auch diese Levelauswahl. Design-Speicherung und
  Veröffentlichungswahl bleiben davon getrennt. Datenschutzhinweise und Anleitung
  beschreiben den Speicherwert; die Hinweisversion wurde aktualisiert.

### JackDoku: globale Bestenliste (Company-Backend)

- Eigene versionierte Boards `jackdoku/random/easy|medium|hard/sudoku-v1`.
- Reihenfolge: ohne Hilfe, mit Prüfungen, mit Hinweisen; danach aktive Millisekunden,
  Hinweise, Prüfungen, Veröffentlichungszeit und UUID für stabile Gleichstände.
- Heute, Woche (Montag), Monat, Gesamt nach `Europe/Berlin`. Top 100 im Spiel,
  Top 10 im Katalog; alle ausdrücklich veröffentlichten Ergebnisse bleiben gespeichert.
- Neue Spiele fordern ein anonymes, sieben Tage gültiges Ticket an. Es wird mit
  dem laufenden Rätsel in `jacktools.jackdoku.run.v1` gespeichert, überlebt also
  Neuladen und Pausen. Alte Spielstände ohne Ticket und offline gestartete Spiele
  bleiben lokal spielbar, werden aber nicht nachträglich als neue Ranglistenversuche ausgegeben.
- Jede Prüfung zählt; logische Hinweise zählen schon beim Aufrufen, auch ohne
  Übernahme. Ihre Lesezeit zählt mit. Notizen/Rückgängig/Darstellung sind keine
  Hilfe; normale Pausen, Einstellungen und unsichtbare Tabs zählen nicht zur Zeit.
- Nach dem Lösen zeigt eine nicht-speichernde Vorschau den eigenen Platz sowie
  bis zu zwei Ergebnisse davor/danach. Veröffentlichen/Überspringen bleibt freiwillig.
  Ohne Ticket oder bei fehlgeschlagener Vorschau erscheint keine Frage.
  Übersprungene Ergebnisse können im Bestenlisten-Dialog nochmals angeboten werden.
- Nur `POST /api/v1/games/doku/runs/` speichert ein Ergebnis. Das Backend prüft
  das fertige Sudoku gegen die konkreten Vorgaben von Schwierigkeit/Seed, Grenzen
  und Ticketalter. Ein Ticket kann nur einen Lauf veröffentlichen (idempotente Wiederholung).
  Dies ist kein autoritativer Replay und kein vollständiger Manipulationsschutz.
- Browser/Backend-Bank und Transformation sind für `sudoku-v1` festgeschrieben;
  `tests/doku-leaderboard.test.ts` prüft ihre Gleichheit. Änderungen benötigen ein
  neues Ruleset. Die Tagesaufgaben-Erweiterung ist im folgenden Abschnitt beschrieben.
- Backendstart installiert `007_doku_leaderboard.sql` automatisch. Keine neue
  `.env`-Option nötig: bestehende `GAMES_ENABLED`/Origins/Backend-URL gelten weiter.
- Neue Tests: `tests/doku-leaderboard.test.ts`, `tests/doku-leaderboard.spec.ts`,
  Backend `test/doku.test.ts` und JackDoku-Integrationstest mit echter Wegwerf-PostgreSQL-Datenbank.

### JackDoku: gemeinsame Tagesaufgabe

- Start-/Pausenmenü: **Freies Spiel / Tagesaufgabe**, optionaler Direktlink
  `/<lang>/jackdoku/?mode=daily`. Zahlen/Symbole/Farben, Stein/Brett, Hintergrund
  und Audio bleiben frei; nur Rätsel und Schwierigkeit sind im Tagesmodus fix.
- `GET /api/v1/games/doku/daily/` liefert die kanonische Definition. Die erste
  Anfrage eines Berlin-Tages legt einen zufälligen Seed dauerhaft in der Datenbank
  an; konkurrierende Anfragen einigen sich über den eindeutigen Datumsschlüssel.
  Schwierigkeit rotiert Leicht → Mittel → Schwer, ohne clientseitige Datumsberechnung.
- Tagesfortschritt hat einen separaten Save `jacktools.jackdoku.daily.v1` und
  überschreibt den freien Save nie. Beide sind über die Modusbuttons fortsetzbar.
  Gespeicherte Tagesversuche behalten nach Mitternacht ihr ursprüngliches Datum.
- „Neu versuchen“/„Heutige Aufgabe starten“ lädt im Menü die aktuelle Serveraufgabe;
  bei laufendem Versuch gilt die vorhandene Ersetzen-Rückfrage. Das Nochmal-Icon
  nach einem Erfolg wiederholt genau dieselbe Aufgabe mit neuem Ticket und frischer Zeit.
  Auch ältere gespeicherte Aufgaben sind wiederholbar; jede Veröffentlichung ist ein eigener Versuch.
- Tagesergebnisse zählen nicht in die persönlichen Freispiel-Bestzeiten hinein.
  Ihre Bestenliste ist nach Aufgabendatum isoliert, immer ohne Veröffentlichungszeitraum-
  Filter (`period=all`). Damit bleiben nach Mitternacht veröffentlichte Ergebnisse richtig zugeordnet.
- Ohne Backend wird keine neue Tagesaufgabe erfunden. Freies Spiel und bereits
  gespeicherte Tagesrätsel funktionieren weiter. Späte Antworten dürfen nach
  Moduswechsel, Verlassen, Fokusverlust oder bei offenem Dialog kein Spiel starten.
- Datenbankmigration `008_doku_daily.sql`, keine neue `.env`-Option.


### JackDoku: Tages-Top-10 direkt im Menü

Im Tagesmodus ersetzt eine kompakte Top-10-Vorschau den bisherigen Datums-/
Schwierigkeits-Infoblock. Sie verwendet ausschließlich die aktuelle Tagesdefinition
vom Backend, ohne Zeitraum- oder Schwierigkeitsfilter. Der Pokal öffnet die volle
Liste des angezeigten Tages; Neu laden aktualisiert auch die Server-Tagesdefinition.
Beim Zurückkehren aus einer Partie wird diese still erneut geprüft, damit auch
über Mitternacht gespeicherte Versuche nicht versehentlich das heutige Board auswählen.
Der gespeicherte Versuch und seine Ergebnisveröffentlichung behalten ihr ursprüngliches Datum.

Die ersten drei Plätze tragen Medaillen; bei leerer Liste erscheint dieselbe
paletteabhängige Sudoku-SVG-Illustration wie im Games-Katalog. Backendfehler werden
nicht als leere Liste ausgegeben. Ein mindestens zwei Sekunden sichtbarer Spinner
und lokale Überblendungen halten die Vorschau ruhig. Es werden nur die ersten zehn
Ergebnisse dargestellt; der vollständige Dialog behält seine bestehenden 100 Plätze.
Das reine Lesen der Vorschau startet kein Spiel und veröffentlicht kein Ergebnis.

Auch **Freies Spiel** zeigt eine Top-10-Vorschau (Gesamt) für die links gewählte
Schwierigkeit. Die Schwierigkeitswahl steht zwischen Modus- und Startkacheln; rechts
folgen auf die Liste die ausklappbaren persönlichen Bestwerte und Datenaktionen.
Pokal und Neu laden sind in beiden Modi gleich große Icon-Buttons. Der Pokal
übernimmt Schwierigkeit und Zeitraum in den vollständigen Dialog. Die Vorschau
ändert niemals die Schwierigkeit eines bereits gespeicherten Spiels: Fortsetzen
lädt weiterhin dessen eigenes Rätsel. Beide Vorschauen teilen Komponente, Loader,
Leerdarstellung und Controller mit Versionsschutz bei schnellen Auswahlwechseln.

### JackDoku: Tagesaufgabe in der optionalen Katalog-Bestenliste

Die JackDoku-Statistik auf der Startseite hat eigene Buttons für Tagesaufgabe und
freies Spiel. In der Bestenlistenansicht ist zunächst die Tagesaufgabe aktiv: Datum und feste
Schwierigkeit kommen aus `/doku/daily/`, anschließend werden die ersten zehn
Ergebnisse genau dieses Tages abgerufen (`period=all`, ohne weitere Tagesfilter).
Zeitraum- und Schwierigkeitsbuttons erscheinen nur im freien Spiel und behalten
beim Moduswechsel ihre Auswahl. Leere Listen nutzen die gemeinsame Illustration;
der Startlink öffnet den gewählten Modus. Fehler der Tagesdefinition sind keine
leere Rangliste und werden nicht still durch freie Ergebnisse ersetzt. Die
Versionsprüfung ignoriert auch verspätete Tagesdefinitionen nach einem Wechsel.
Alle Katalogabfragen bleiben lesend, ohne Tickets oder Veröffentlichung.

### Veröffentlichung: kurze Bestätigung statt dauerhaftem Status

Racer (Endlos, Neon-Ring und Speedway), JackInvaders, Robby Quest und JackDoku
zeigen erfolgreiche Veröffentlichungen über `createGameToast` für drei Sekunden.
Die Meldung ist lokalisiert, passiv (`role=status`, kein Fokuswechsel), an den
Spielstil angepasst und verschwindet ohne Layoutverschiebung. Erledigte
Veröffentlichen-Buttons werden ausgeblendet; erneutes Senden bleibt gesperrt.
Ladezustände und wiederholbare Fehler bleiben an der jeweiligen Aktion sichtbar.
JackDoku behält die veröffentlichte Ergebnis-ID als sachliche Information für
Löschanfragen, nicht als wiederkehrende Erfolgsmeldung. Seine vorhandenen
Prüfungs-/Hinweis-Toasts bleiben davon unabhängig.

Ein manueller Popover hält die Bestätigung über nativen Dialogen und im echten
Vollbild sichtbar. Ohne Popover API wird sie innerhalb des aktuellen Dialogs
fixiert; sie blockiert keine Eingaben. Timer werden bei erneuter Meldung,
Schließen des zugehörigen Dialogs, Seitenwechsel und Entsorgung bereinigt.
Robby bestätigt auch automatisch veröffentlichte Ergebnisse nach der nächsten
Levelübergabe. Verspätete native Close-Events einer vorherigen Frage dürfen eine
inzwischen gestartete neue Veröffentlichungsfrage nicht abbrechen.

Robby Quests Start-/Pausenmenü verzichtet auf Begrüßungsüberschrift,
Level-Erklärtext und separaten Sicherheitshinweis. Marke und aktueller Leveltitel
bleiben zur Orientierung sichtbar. Auf großen Bildschirmen stehen Spielstart,
Neustart, Levelauswahl und Datenschutz links, der Zugang zur Level-Bestenliste
rechts; auf schmalen Geräten folgen sie untereinander. Bestätigungen für einen
Neustart per Tastenkürzel, Fehler-/Verlustgründe und Levelergebnisse bleiben
sichtbar. Beim normalen Pausieren erhält der Fortsetzen-Button den Fokus, nicht
die ausgeblendete Überschrift.

### Startseite: letzte veröffentlichte Partien

Jedes Spiel-Tile startet in „Letzte Partien“. Ein einziges anonymes `GET` auf
`/api/v1/games/{racer|invaders|robby|doku}/recent/` liefert maximal zehn
Veröffentlichungen über alle aktuellen Modi/Strecken/Level/Schwierigkeiten,
neueste zuerst. Es ist keine Vorauswahl nötig. Zeilen enthalten Kontext, Ergebnis,
Veröffentlichungszeit und die **aktuelle** Platzierung in der passenden Gesamtwertung
(bzw. dem jeweiligen Tagesrätsel). Die Reihenfolge ist nicht die Rangfolge; Medaillen
beziehen sich auf den Rang, auch wenn dieser erst in einer späteren Zeile erscheint.

„Bestenliste“ öffnet die bisherigen Filter und Tabellen; deren Auswahl bleibt beim
Wechsel erhalten. Nur die angefragte Ansicht darf nachladen; verspätete Antworten
werden ignoriert. Mindestens zwei Sekunden Spinner und lokale Überblendungen bleiben
erhalten. Bei leerer Liste erscheinen die vorhandenen Illustrationen; ein fehlendes
Backend wird nie als leere Aktivität dargestellt. Keine neuen Tickets, Konten,
Spielerkennungen oder automatischen Ergebnisübertragungen. Datenschutztexte nennen
die zusätzlichen öffentlichen Kontext-/Zeitangaben.

**Backend mit ausliefern/neustarten:** Die vier neuen Endpunkte verwenden bestehende
Run-Tabellen; Migration `010_recent_game_runs.sql` ergänzt nur Leseindizes. Die
Datenbankinitialisierung spielt sie beim Start ein. Zuerst werden zehn aktuelle
Veröffentlichungen gewählt; nur deren Platzierungen werden mit exakt den bisherigen
Sortier-/Gleichstandsregeln berechnet, ohne Begrenzung auf Top 100. Tagesrätsel,
Level, Strecken und Wertungsstände werden dabei strikt getrennt.

## JackTools CalcuFighter

### Noch nicht veröffentlichen / später freischalten

- `npm run dev`: CalcuFighter bleibt lokal in allen vier Sprachen sichtbar und spielbar.
- `npm run build`: Standardmäßig **nicht veröffentlicht**. Kachel, Bestenlistenkomponente und SEO-Spieleliste enthalten nur die vier veröffentlichten Spiele. Spiel, Info, Anleitung, Datenschutz und Nutzungsbedingungen von CalcuFighter werden nicht als HTML erzeugt; Sitemap und IndexNow enthalten diese URLs ebenfalls nicht. CalcuFighter-Bild-/Musikordner werden nur aus `dist` entfernt, nie aus den Quelldateien.
- Zum späteren Freischalten `PUBLIC_CALCU_FIGHTER_ENABLED=true` in `games/.env.production` setzen (oder als Build-Umgebungsvariable), anschließend neu bauen und das neue `games/dist/games-deploy.zip` hochladen. Der Schalter wirkt beim Bauen, nicht nachträglich auf dem Server. Ohne Schalter bzw. mit `false` bleibt es im Produktionsbuild verborgen.
- Bereits hochgeladene alte Dateien: Die mitgepackte `.htaccess` enthält im verborgenen Build zusätzliche Apache-404-Regeln für alte Spiel-/Dokument- und Asset-URLs. Bei der Freigabe verschwinden diese Regeln aus dem neuen Archiv wieder. Auf anderen Webservern müssen alte `/en|de|es|fr/jacktools-calcu-fighter*/`-Ordner sowie `images/calcu-fighter/` und `audio/calcu-fighter/` beim Deployment entfernt bzw. entsprechende 404-Regeln eingerichtet werden. Das Archiv einschließlich `.htaccess` ins Document Root entpacken.
- Dies ist eine Veröffentlichungssteuerung, kein Passwortschutz. Bereits heruntergeladene Kopien und bestehende Backend-Endpunkte werden dadurch nicht gesperrt.
- Geprüft: 63 Logik-/Build-/SEO-Prüfungen sowie 18 Desktop-/Touch-Browsertests für Entwicklung, ausgeblendeten Produktionsbuild und explizite Freigabe. Der abschließende Build und das Upload-ZIP sind wieder ausgeblendet (vier Spiele, 124 Seiten, 72 IndexNow-URLs). Es wurde nichts auf einen Server hochgeladen.


- Route: `/de/jacktools-calcu-fighter/` (EN/ES/FR ebenfalls enthalten).
- Design/Assets und noch erforderliche Veröffentlichungsabnahme: `design/calcu-fighter/README.md` und `ASSETS.md`.
- Fünf Dojos (Plus, Minus, Mal, Geteilt, Gemischt), je neun unabhängig erarbeitbare Gürtel. Üben ohne Zeitdruck auf freigeschalteten Stufen und aufeinander aufbauende Gürtelprüfungen (8/10); Weiß ist der Einstieg, jede bestandene Prüfung schaltet die nächste Farbe frei. Quadratische Gürtelkacheln zeigen gesperrte Farben mit Schloss; unbekannte Operanden bei Orange, Violett und Schwarz. Aufgehängter Sandsack mit zwölf Einzeltechniken und sechs kurzen Kombinationen, bei Fehlern Lösung und eine kurze enttäuschte Haltung statt Gegentreffer; einfarbiges Stirnband im Dojo bzw. fünfteiliger Fortschritts-Stirnbandstreifen im Duell, eigene Kulissen/Musik und lokale Speicherung ohne Konto.
- Feste Lernpakete mit Prozentfortschritt pro Gürtel; Prüfung erst ab 100 %. Plus bis 20 deckt 100 Grundaufgaben ab (20/35/45). Höhere Zahlenräume verwenden wachsende, ausgewogene Pakete. Jede Antwort, der Lernstand und die laufende Dojorunde werden lokal gespeichert; nach Verlassen/Neuladen kann man pausiert fortsetzen. Bereits erarbeitete Gürtel bleiben erhalten.
- Lernplan `learning-v2`: Frühe Mal-/Geteilt-Stufen sind zwischen einfachen Identitäten und echten Rechnungen gemischt. Prüfungen verwenden ausschließlich in dieser Stufe gelöste Aufgaben in derselben Frageform. Vorhandene Gürtel bleiben beim Aktualisieren erhalten; passende alte Lernschritte werden angerechnet, neue Aufgaben müssen vor der Prüfung trainiert werden.
- Bisheriger Duellmodus: 10 Aufgaben, drei Schwierigkeitsstufen, optional ohne Zeitlimit. Unabhängige Musik-/Geräuschschalter. Ein eigener Turnierablauf folgt gesondert.
- Anonyme Bestenlisten über das Company-Backend, getrennt nach Gürtel, mit Heute/Woche/Monat/Gesamt und letzten zehn veröffentlichten Duellen auf der Übersicht.
- Backend-Neustart wendet Migration `011_calcu_fighter.sql` automatisch an. Bestehende `games`-Konfiguration und Proxy werden weiterverwendet.

- Bewegungen: kompakte hohe Deckung, geerdete Fußarbeit, vorbereitete Schläge und Kniekammer bei Tritten. Hände, Tritte und kurze Kombinationen wechseln am Sandsack bereits ab Weiß; Dreh-/Sprungtechniken kommen später hinzu. Pendeln, Drehung und Klänge folgen jedem Kontakt; gesenkter Kopf/Arme geben freundliche Fehler-Rückmeldung. 24 Duellprofile inklusive zweier gemeinsam animierter, stilisierter Würfe. Pause und reduzierte Bewegung werden berücksichtigt; Wertung, Fortschritt und Spielstand bleiben unabhängig von der Choreografie.

- Durchgehendes Dojotraining: interne Aufgabenpakete wechseln ohne Menü weiter; bei vollständiger Vorbereitung kündigt eine Grafik automatisch die Gürtelprüfung an. In der Prüfung stehen sich zwei Stickmen gegenüber, ein Schiedsrichter zeigt gewonnene Punkte an. Nach 8/10 richtigen Antworten legt ein Meister in einer kleinen Zeremonie das neue Stirnband an. Prüfungseinleitung und Verleihung lassen sich pausieren und nach Wiederladen fortsetzen, ohne Gürtel doppelt zu vergeben. Dojoprüfungen bleiben lokal und ohne Zeitlimit; die globale Duellwertung bleibt unverändert.
