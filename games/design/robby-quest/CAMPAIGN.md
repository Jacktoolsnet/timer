# Robby Quest – Reise zu 100 Werkstätten

Stand: 27. Dezember 2026.

**Ziel erreicht: 100 handgebaute Level sind spielbar (01–100).**
Alle zehn Kapitel sind umgesetzt. Die Erweiterungen wurden als getestete
Pakete gebaut, nicht als zufällige Fülllevel.

> **Aktuelle Qualitätsrunde:** Kapitel 1–10 wurden als zusammenhängender Lernpfad neu aufgebaut.
> Der verbindliche neue Lernpfad und die Kapitel-Abnahme stehen in
> [LEARNING-PATH.md](./LEARNING-PATH.md). Kapitel 9 erhielt positives menschliches Feedback; die neue Schlussfassung
> von Kapitel 10 wartet nun auf den Spieltest. Die folgenden Paketnachweise dokumentieren überwiegend den
> ursprünglichen Ausbau, nicht eine bereits abgenommene Schwierigkeitskurve.

Die detaillierten früheren Paketbeschreibungen und Leveltitel weiter unten sind
historische Entwicklungsnachweise. Für die neu gebauten Level 01–100 gilt
ausschließlich der oben verlinkte Lernpfad.

## Dramaturgie

Zehn Kapitel mit je zehn Werkstätten. Reise und Levelbestenliste zeigen nur
tatsächlich spielbare Werkstätten; alle zehn Kapitel sind vollständig.
Alle spielbaren Level bleiben frei anwählbar.

| Kapitel | Level | Leitidee / Stand |
| --- | --- | --- |
| 1 – Die ersten Funken | 01–10 | Neu: sicherer Einstieg, Schwerkraft, Rollen, Kisten und ein Stromkreis. Positives Spieltest-Feedback. |
| 2 – Maschinen in Bewegung | 11–20 | Neu: Kisten und Platten festigen, feste Förderbänder, vorbereitete Landungen und zwei Lieferaufgaben. Positives Spieltest-Feedback. |
| 3 – Neue Wege durch die Werkstatt | 21–30 | Nach Spieltest erneut neu: zehn eigene Raumarchitekturen, Terrassen, Innenhof, Seitenflügel, Zwischenparken und abhängige Lieferungen statt derselben Fördervorlage. Niveau von Level 20 bleibt die Basis; erneuter Spieltest offen. |
| 4 – Die vernetzte Fabrik | 31–40 | Neu: zehn eigene Raumpläne, ein Portalpaar, drei nötige Gewichte, Wartungswege, Rückfracht, geteilte Ankunft und vierfache Versorgung als Finale. Technisch geprüft; nach Korrekturen positives Spieltest-Feedback bis 40. |
| 5 – Zerbrechliches Gleichgewicht | 41–50 | Erneut verschärft nach Feedback „41 leichter als 40“: fünf, ab 46 sechs notwendige Gewichte; gemeinsame Ladeplätze, echte Zugangsabhängigkeiten, Kiste als Brücke, Rettung vor Sprengung, gekoppelter Gegenverkehr und wartende B-Fracht. Mäher 45/48 bleiben. Neue Fassung noch menschlich prüfen. |
| 6 – Wege durch den Raum | 51–60 | Neu: sechs bis acht Gewichte, geschaltete Entladung, tragende Ankünfte, doppelte Umladung, kontrollierter Mäher und Rettung vor Sprengung. Anschluss an den neuen 50er gebaut; menschliche Abnahme offen. |
| 7 – Energie im Takt | 61–70 | Neu gebaut: acht bis zehn gekoppelte Eingaben, Mäher auf jeder Karte, 2–5 gezielt eingesetzte Laserfelder. Menschliche Abnahme offen. |
| 8 – Die autonomen Gärten | 71–80 | Neu: elf bis zwölf gekoppelte Eingaben, tragende Rücklieferungen und Vierfracht-Relay. Technisch geprüft; menschliche Abnahme offen. |
| 9 – Kettenreaktionen | 81–90 | Neu: Dachlieferungen, Empfänger mit vertauschten Rollen, Riss-Schubplätze und Übergabe des besetzten Startpuffers. Positives menschliches Feedback. |
| 10 – Das Herz der Werkstatt | 91–100 | Neu: Gegenverkehr, vertauschte Fundamente, höhere Entladung, Vierfracht-Depot und finale Inspektionsfracht. Technisch geprüft; menschliche Abnahme offen. |

Alle ehemaligen Funktions-Testlevel 01–100 wurden durch den neuen Lernpfad ersetzt
und bleiben ausschließlich als historische Mechanik-Regressionen erhalten.
Das Spiel ist noch nicht veröffentlicht; bestehende Test-Boards erfordern keine
neue Wertungsversion. Der alte Lernpfad ist ausdrücklich nicht mehr verbindlich.

### Schwierigkeitskurve

- Einstieg: bekannte Idee in neuem Kontext, wenige Abhängigkeiten.
- Mitte: zwei bis drei zusammenhängende Aufgaben, dazwischen ein Erholungslevel.
- Schluss: Kapitelprüfung mit klar erkennbaren Teilzielen.
- Schwierigkeit durch Planung, Unterstützungen, Wege und Reihenfolge, nicht immer
  schnellere Mäher, knappe Zünder, größere Spielfelder oder unsichtbare Fallen.
- Blumen, Pilze, Samen und Sammelgruppen bleiben freiwillige Punkteziele.
- Kein Pflicht-Perfektlauf; kein allgemeines Zeitlimit. Fehler sollen verständlich sein.
- Kombinationen sind Entwürfe und dürfen nach Spieltests geändert werden.

## Neufassung Kapitel 7 (61–70)

Maßgeblich sind `robby-rhythm-levels.ts`, die vier Sprachfassungen in
`robby-rhythm-copy.ts` und der Liefergraph im [Lernpfad](./LEARNING-PATH.md#kapitel-7--energie-im-takt-neufassung-6170).
Acht Eingaben ab 61, neun ab 65, zehn im Finale; ein Mäher pro Karte, ab 66 überwiegend zwei.
Die Helfer bedienen Platten, öffnen Frachtstützen oder lösen gezielte Sprengungen
aus. Laserfelder sind echte Übergaben und Servicewege mit unverändertem Takt.
Der Schwerpunkt liegt auf Reihenfolge, Empfangsräumung, Sicherung und tragender
Rückfracht, nicht auf Reaktionsgeschwindigkeit. Alle zehn neuen Levels haben acht
Herzen und keine Bonusblumen; die Backend-Punktegrenzen betragen daher je 800.

Die **nachfolgenden Pakete dokumentieren die ursprüngliche Entwicklung**.
Ihre einfachen Laser-/Mäher-Einführungen in 61–70 sind inzwischen nur archivierte
Mechanikregressionen und beschreiben nicht mehr die spielbaren Karten.

## Paket 1 – neue Werkstätten 25–34 (umgesetzt)

Alle zehn haben acht Pflicht-Herzen, das bekannte 16×11-Raster und Namen sowie
Hinweise in DE/EN/ES/FR. Vorhandene Konzeptvignetten illustrieren die Hauptmechanik;
sie sind keine exakten Levelkarten.

| Nr. | Titel | Rätselkern / Spannungsrolle |
| --- | --- | --- |
| 25 | Die vorbereitete Landung | Auffangschacht vor Freigabe der Kugel räumen; Druckplatte öffnet die zweite Hälfte. Wiederankommen. |
| 26 | Zwei Etappen | Zwei Kisten mit verschiedenen Fallhöhen öffnen nacheinander zwei Räume. Reihenfolge. |
| 27 | Hinter der Bruchwand | Bombe öffnet Schalterkammer, Schalter öffnet die Zielkammer. Kurze Wirkungskette. |
| 28 | Der Fernschalter | Portalreise zum Schalter, dauerhafter kurzer Rückweg. Räumliches Erholungsrätsel. |
| 29 | Zeit zum Ausweichen | Rissstütze gezielt betreten, vorbereiteter Fallschacht, sicherer Seitenausgang. |
| 30 | Die Gartenprüfung | Kugellieferung, zwingender Takt-Durchgang und zweiter Stromkreis. Kapitelabschluss. |
| 31 | Die Wendelinie | Erst links liefern, Band umkehren, rechts liefern; beide Platten bleiben belastet. |
| 32 | Die Raumspedition | Serviceportal zuerst, Empfangsschacht vorbereiten, danach Frachtportal beliefern. |
| 33 | Die magnetische Schleuse | Auffangschacht und Magnetkorridor vorbereiten; Abschaltmöglichkeit am Schalter. |
| 34 | Die Fabrikprüfung | Bombendurchbruch, Förderband, Fallschacht und abschließendes Plattentor. Zwischenprüfung. |

### Nachweise

- games/tests/robby-campaign.test.ts: vollständige Lösungen ausschließlich aus
  Bewegungseingaben und Warte-Takten; keine versetzten Objekte, geschenkten Herzen
  oder manipulierten Schalterzustände.
- Nach jedem Takt bleibt die konservative Sackgassenerkennung positiv.
  Unabhängige Wiederholung desselben Eingabestroms liefert denselben Endzustand.
- Zweiter Durchlauf nach langer Wartezeit: das Pflichtziel bleibt ohne
  rechtzeitiges Einsammeln der Boni lösbar.
- games/tests/fixtures/robby-legacy-levels.json sichert die unveränderten
  ursprünglichen Layouts 11–24; 01–10 sind bewusst neu aufgebaut.
- Levelauswahl, Vorschaubilder, vier Sprachen und Backend-Wertungsgrenzen werden
  zusätzlich geprüft. Optimale Lösungen werden nicht behauptet.

## Historie: Paket 2 – ursprüngliches Kapitel 4 (35–40)

**Durch die neue Fassung 31–40 ersetzt.** Aktuelle Raumpläne, Aufgaben und
Freigabekriterien stehen in [Kapitel 4 des Lernpfads](./LEARNING-PATH.md#kapitel-4--die-vernetzte-fabrik-3140-neu-aufgebaut).
Die folgende Tabelle dokumentiert nur die alten Testkarten.

Alle sechs Werkstätten besitzen acht Pflicht-Herzen, vollständige Lösungen mit
echten Eingaben, Bonus-unabhängige Pflichtziele und vier Sprachfassungen.
Die Reise und Bestenliste enthalten nun vier vollständige Zehnerkapitel.

| Nr. | Titel | Rätselkern / Spannungsrolle |
| --- | --- | --- |
| 35 | Der Zwischenparkplatz | Die Kiste zunächst seitlich auf einer festen Ablage parken. Erst der frei gewordene Gang erlaubt die Vorbereitung des tieferen Auffangschachts. |
| 36 | Getrennte Leitungen | Schalter I steuert nur die Bandrichtung; Druckplatte II benötigt tatsächlich gelieferte Fracht. Ein Schalter öffnet das Zieltor nicht von selbst. |
| 37 | Der Rücktransport | Service- und Frachtportal, Vorerkundung, Schalter-Rückweg und vorbereitete Empfangsplatte. Herzen oberhalb der späteren Fracht zuerst bergen. |
| 38 | Die Blumenpause | Bewusst leichtes Zwischenlevel: gestützte Kiste seitlich liefern. Zwei vollständig sammelbare Blütengruppen als freiwillige Zusatzroute. |
| 39 | Drei Arbeitsplätze | Kistenlieferung öffnet den ersten Arbeitsraum, danach Vorbereitung eines entfernten Auffangschachts und Kugeltransport zum zweiten Stromkreis. |
| 40 | Die große Lieferung | Kapitelprüfung: Bombendurchbruch, Bandumkehr und zwei getrennte Lieferungen. Eine einzelne belastete Platte reicht nicht für das letzte Tor. |

Zusätzlich sichern Fingerabdrücke die veröffentlichten Layouts 25–34 unverändert.
In Level 39 liegt eine zweite Sperre desselben Kisten-Stromkreises vor dem Ziel,
damit Robby die Kistenaufgabe nicht über das Frachtportal umgehen kann.
Ein eigener Negativtest sichert diese notwendige Lieferung.
Die freiwillige volle Blütengruppen-Route in Level 38 hat einen eigenen Replay-Test.
Kapitel 4 ist damit vollständig.

## Paket 3 – Zerbrechliches Gleichgewicht (41–50, umgesetzt)

Zehn neue Werkstätten, fünf vollständige Zehnerkapitel. Alle besitzen acht
Pflicht-Herzen, vier Sprachfassungen und geprüfte Eingabe-Replays einschließlich
eines Durchlaufs nach langem Warten. Kein allgemeines Zeitlimit; schwieriger
werden Planung und Reihenfolge, nicht die Spielgeschwindigkeit.

| Nr. | Titel | Rätselkern / Spannungsrolle |
| --- | --- | --- |
| 41 | Die sichere Stütze | Rissstütze gezielt opfern, Moos unter der Empfangsplatte erhalten. Ein Fehlversuchs-Replay prüft den irreversiblen Verlust der Stütze. |
| 42 | Der letzte Steg | Obere Rissplatte brechen; untere Rissablage als Zwischenparkplatz erhalten, Kiste seitlich weiterliefern. |
| 43 | Abgestufte Landung | Erst auf fester Höhe landen, seitlich verschieben, dann erst die zweite Rissstütze für den tieferen Schacht auslösen. |
| 44 | Die geschützte Leitung | Tragendes Moos der ersten Platte erhalten, während der nächste Stromkreis per eigener Lieferung geöffnet wird. |
| 45 | Der leichte Rückweg | Kurzes Erholungsrätsel: Auffangschacht vorbereiten und eine Kugel über eine seitliche Kante rollen lassen. |
| 46 | Zwei Gewichte | Kugel mit seitlichem Rollweg und Kiste mit senkrechtem Fallweg; beide Platten werden gleichzeitig gebraucht. |
| 47 | Unter Spannung | Feld für die Vorbereitung abschalten, Rissboden im Empfangsschacht brechen, tragenden Plattenboden erhalten, Magnet wieder einschalten. |
| 48 | Der verborgene Garten | Sicheres Schalter-Pflichtziel, freiwillige Pilzkammer mit Kugel und zwei Öffnungen. Separat geprüfte vollständige Bonusroute. |
| 49 | Die Übergabe | Robby öffnet per Platte zunächst ein kleines Frachttor. Kiste im Tor abstellen, außen herumgehen und auf Robbys bisherige Platte schieben. |
| 50 | Das Gleichgewicht | Kapitelprüfung aus Zwischenablage, Bandumkehr, empfindlicher Stütze und eigener Kugellieferung. Beide Gewichte sind nötig. |

Die veröffentlichten Layouts 35–40 erhalten eine weitere Unverändert-Fixture.
Neue Kapitel erfordern keine Änderung an bestehenden Board-IDs, der Regelversion,
den Spielregeln oder dem Datenbankschema.
## Paket 4 – Wege durch den Raum (51–60, umgesetzt)

Sechs vollständige Zehnerkapitel, **60 spielbare Level**. Portalwege verbinden
Arbeitsräume, ersetzen aber nicht die notwendige Vorbereitung der Empfangsschächte.
Bekannte Physik, Portalpaare und Wertungsregeln bleiben unverändert.

| Nr. | Titel | Rätselkern / Spannungsrolle |
| --- | --- | --- |
| 51 | Die zweite Adresse | Zwei Portalpaare verbinden drei Räume; zwei Schalter öffnen die kurzen Rückwege. |
| 52 | Das belegte Ziel | Empfangskiste seitlich parken, Schacht räumen, nächste Kiste durch das Frachtportal liefern. |
| 53 | Hinweg und Rückweg | Serviceweg zum Rückwegschalter; eigener Frachtweg zur zwingenden zweiten Druckplatte. Herz über dem Empfang zuerst holen. |
| 54 | Die obere Kammer | Aufsteigende Kapsel reist durch das obere Portal und kann dessen Rückweg blockieren; zweiter Serviceweg bleibt verfügbar. |
| 55 | Der kurze Umweg | Ruhige Erkundung dreier Räume mit optionalem goldenem Seitengarten. |
| 56 | Fernbediente Weiche | Schalter hinter einem Portal kehrt das Band um; Plattentor liegt auf getrenntem Stromkreis und hinter allen Portalzielen. |
| 57 | Zwei Empfangshallen | Bandrichtung bestimmt die Portaladresse der Fracht; rechte Empfangshalle vor der Lieferung vorbereiten. |
| 58 | Die Sprenglieferung | Bombe durch das Frachtportal zur Bruchwand liefern, Abstand zum Empfang halten, danach zum Torschalter. |
| 59 | Die Rundreise | Drei Portalpaare, Rückwegschalter und eine lokale Rissstützen-Lieferung vor dem Ausgang. |
| 60 | Der Raumknoten | Kapitelprüfung aus Portal-zu-Band-Lieferung, eigener Rissstützen-Kiste und Service-Rückweg; beide Gewichte sind nötig. |

- Alle zehn Werkstätten haben acht Pflicht-Herzen, vollständige Eingabe-Replays,
  identische unabhängige Wiederholung und positive Wegprüfung nach jedem Takt.
- Zweite Lösung nach 1000 Warte-Takten: Pflichtziele bleiben ohne zeitabhängige Boni
  erreichbar. Die goldene Bonusroute in Level 55 ist separat vollständig getestet.
- Tests prüfen das seitliche Parken der Empfangskiste, den Portaltransport der
  Kapsel und den Bombendurchbruch. In Level 60 kann keines der beiden Gewichte
  durch die Serviceportale übersprungen werden.
- Layout-Fixtures schützen jetzt alle bisherigen Level 01–50. Vier Sprachfassungen,
  sechs Kapitel in Reise und Rangliste sowie passende vorhandene Konzeptvignetten.
- Neue Boards level-51 bis level-60, unverändertes workshop-v1, keine Migration
  und keine neuen Umgebungsvariablen. Games und Backend zusammen aktualisieren.

## Paket 5 – Energie im Takt (61–70, umgesetzt)

Sieben vollständige Zehnerkapitel, **70 spielbare Level**. Laserfelder verwenden
weiterhin ihre bekannten großzügigen Öffnungszeiten; weder Physik noch Takt
werden beschleunigt. Sichere Zwischenräume und vorbereitete Landungen zählen.

| Nr. | Titel | Rätselkern / Spannungsrolle |
| --- | --- | --- |
| 61 | Im richtigen Fenster | Takt-Durchgang mit Wartebucht, dahinter ein dauerhaft schaltbares Ausgangstor. |
| 62 | Die verzögerte Lieferung | Empfangsschacht vor Freigabe der Kiste räumen; geschlossener Laser hält Fracht bis zur Öffnung sicher zurück. |
| 63 | Gegentakt | Zwei versetzte Laserfelder mit großem sicheren Zwischenraum; dahinter der Schalter zur Zielkammer. |
| 64 | Der Puffer | Rissstütze und Band liefern eine Kiste auf ein Laserfeld. Dort parkt sie, bis Robby sie auf das ausgehende Band schiebt. |
| 65 | Ruhiger Strom | Erholungswerkstatt mit kurzem Schalterweg und freiwilligem goldenem Seitengarten. |
| 66 | Das Zeitfenster | Rissstützen-Lieferung durch ein Laserfeld, separater getakteter Serviceweg und vorbereiteter Seitenausgang. |
| 67 | Die wartende Kiste | Empfangskiste auf seitlicher Platte parken, Rissboden im Fallschacht öffnen, zweite Kiste durch Portal und Laser liefern. Beide Gewichte bleiben nötig. |
| 68 | Der Taktgarten | Sichere Gärten zwischen zwei Feldern, zwei optionale Blütengruppen und ein goldener Umweg. |
| 69 | Zwei Lieferfenster | Zwei unabhängige Empfangsschächte und versetzte Lieferfenster öffnen nacheinander zwei Räume. |
| 70 | Der Energietakt | Kapitelprüfung aus Puffer, Frachtportal, versetztem Empfang und zweiter Rissstützen-Lieferung; beide Gewichte sind zwingend. |

- Vollständige Eingabe-Lösungen und unabhängige deterministische Wiederholung
  für jedes Level, mit positiver Wegprüfung nach jedem Takt.
- Alle zehn bleiben nach Bonusverfall lösbar. Sechs Lieferwerkstätten werden
  zusätzlich mit acht verschiedenen Startphasen des Lasertakts gelöst.
- Vollständige freiwillige Bonusroute in Level 68: beide Gruppen und Gold.
  Puffer-Test prüft, dass Fracht ohne Robbys Übergabe nicht selbst weiterfährt;
  das Portal in Level 70 umgeht keines der beiden Pflichtgewichte.
- Zusätzliche Hash-Fixture schützt Layouts 51–60; alle bisherigen 60 Level,
  Boards und workshop-v1 bleiben unverändert. Vier Sprachfassungen und lokale
  Konzeptvignetten ergänzen Reise und Bestenliste bis level-70.
- Games und Backend zusammen aktualisieren. Keine neue Migration oder .env-Werte.

## Paket 6 – Die autonomen Gärten (71–80, umgesetzt)

Acht vollständige Zehnerkapitel, **80 spielbare Level**. Helfer räumen Moos,
pressen Platten und können mit kontrollierten Kugellieferungen gestoppt werden.
Ihre bestehende gespeicherte Navigation bleibt unverändert. Kein Pflichtziel
verlangt, einen gefährdeten Boden innerhalb einer versteckten Frist zu retten.

| Nr. | Titel | Rätselkern / Spannungsrolle |
| --- | --- | --- |
| 71 | Der Gartenauftrag | Helfer räumt den abgetrennten Portalgarten und kann dessen Platte bedienen; äußerer Schalter sichert den Ausgang dauerhaft. |
| 72 | Der falsche Rasen | Helfer räumt einen enthaltenen Fallschacht. Nach Vorbereitung der Portal-Landung gibt Robby die Kugel frei, die den Helfer stoppt und zur Zielplatte reist. |
| 73 | Die automatische Platte | Band führt Helfer zur Platte; eine fernfreigegebene Kiste hält ihn dort fest. Kein hektisches Dauerwarten auf einen offenen Durchgang. |
| 74 | Der Samenumweg | Sicherer Pflichttransport und optionaler Portalgarten mit Samen. Helfer kann Samen aufdecken, spätere Durchgänge können Blüten abmähen. |
| 75 | Der stille Garten | Erholung ohne Helfer: seitliche Kistenlieferung, freiwillige gemischte Sammelziele. |
| 76 | Die sichere Trennung | Feste Wände und ein für Mäher unpassierbares Portal schützen Rissstütze und Bandlieferung vor dem Bonusgarten. |
| 77 | Der Abfangstein | Band führt den Helfer wiederholt zum sichtbaren Abfangpunkt; Robby gibt die Kugel nach Vorbereitung des Portalempfangs frei. |
| 78 | Die goldene Route | Freiwillige Wertungswerkstatt mit Blütengruppe, Gold, Pilz und reifem Samen. Keine Mäher zerstören diese vollständige Bonusroute. |
| 79 | Zwei Helfer | Zwei räumlich getrennte Helfer bedienen eigene Platten; zwei folgende Kisten sichern ihre Arbeitspositionen. |
| 80 | Die Gartenmeisterei | Kugel stoppt den Schachthelfer und reist zur ersten Platte; getrennte Rissstützen-Kiste belädt die zweite. Beide Gewichte bleiben nötig. |

- Alle zehn haben echte vollständige Eingabe-Lösungen, unabhängige deterministische
  Wiederholung und positive Sackgassenprüfung nach jedem Takt, auch nach Bonusverfall.
- Acht Helferwerkstätten werden zusätzlich nach sechs verschiedenen Wartezeiten
  gelöst. Ein 2000-Takt-Test sichert die Trennung von Mähergarten und Pflichtfracht.
- Tests prüfen den tatsächlichen Helferstopp, festgehaltene Plattenhelfer und
  beide Kisten bei zwei Helfern. Die gesamte Goldroute in Level 78 ist sammelbar;
  keines der beiden Pflichtgewichte im Finale lässt sich per Portal umgehen.
- Pflichtziele bleiben unabhängig von optionalen Samen, die ein Mäher abmähen kann.
  Die geplante Bodenbedrohung in Level 72 ist bewusst als vorbereitbarer,
  eingeschlossener Abfangschacht statt als unbemerkt ablaufende Frist umgesetzt.
- Layout-Fixture schützt zusätzlich Level 61–70. Alle bisherigen 70 Level,
  Boards und workshop-v1 bleiben unverändert. Vier Sprachen, acht Kapitel,
  lokale Konzeptvignetten und passende Punkte-Caps bis level-80.
- Games und Backend zusammen aktualisieren. Keine neue Migration oder .env-Werte.

## Paket 7 – Kettenreaktionen (81–90, umgesetzt)

Neun vollständige Zehnerkapitel, **90 spielbare Level**. Bekannte Mechaniken
bilden vorbereitbare Wirkungsketten. Automatische Folgelieferungen bleiben bis
zur richtigen Auslösung gehalten; Auslöseplatten werden nicht bei der Vorbereitung
betreten. Spielregeln, Navigation, Schwerkraft und Zünder bleiben unverändert.

| Nr. | Titel | Rätselkern / Spannungsrolle |
| --- | --- | --- |
| 81 | Die erste Folge | Serviceportal für die Vorbereitung; Kugelplatte gibt die nächste Kiste frei, deren Portal-Landung das letzte Tor öffnet. |
| 82 | Die Sprengweiche | Remote-Bombe räumt den blockierten Bandausgang; Kiste bleibt auf ihrer Rissstütze sicher und wird erst danach übergeben. |
| 83 | Die Sicherung | Magnet für Vorbereitung abschalten, Empfang freiräumen, danach Kugel zuführen. Deren Platte startet die zweite Lieferung auf separatem Zielstromkreis. |
| 84 | Das Zwischengewicht | Dieselbe Kiste wird zweimal eingesetzt: Robby übernimmt kurz ihre erste Platte, Kiste besetzt das kleine Tor und erreicht danach die zweite Platte. |
| 85 | Die klare Linie | Ruhige Zwischenablage mit einem einzigen Schub auf das kurze Zielband; Gold bleibt freiwillig. |
| 86 | Die Doppellieferung | Gemeinsames umkehrbares Band, links ein Portalempfang, rechts ein direkter Schacht. Beide Platten werden unabhängig versorgt. |
| 87 | Die spätere Öffnung | Erst Empfang und Zuführung herrichten, dann Quelltor öffnen. Stabiler Puffer vor der bewussten Übergabe an das Frachtportal. |
| 88 | Die Bonuskonstellation | Sicherer Schalterweg; optionale komplette Route mit zwei Blütengruppen, zwei Samen, zwei Pilzen und Gold. |
| 89 | Die vorbereitete Folge | Drei Landungen vorbereiten: Kugel startet erste Kiste, deren Platte wiederum die letzte Kiste freigibt. |
| 90 | Die Kettenprüfung | Bandausgang sprengen, Kugel per Portal zur Freigabeplatte liefern, erst dann die weiterhin sicher gehaltene Kiste von ihrer Rissstütze übergeben. |

- Alle zehn haben echte vollständige Eingabe-Lösungen, deterministische Wiederholung
  und positive Sackgassenprüfung nach jedem Takt, auch nach Bonusverfall.
- Acht Transportwerkstätten werden zusätzlich nach fünf verschiedenen Wartezeiten
  gelöst. Vor der Kettenauslösung wird ausdrücklich geprüft, dass die automatischen
  Folgelieferungen noch an ihren Startpositionen stehen.
- Tests prüfen die weiterhin sichere Kiste nach dem Bombendurchbruch, die
  wiederverwendete Kiste im Tor, den stabilen Puffer und alle drei beladenen
  Empfangsstellen nach der vorbereiteten Folge.
- Vollständige Bonusroute in Level 88: beide Gruppen, zwei reife Samen, Pilze und
  Gold mit 2600 Punkten. Pflichtziele bleiben von sämtlichen Boni unabhängig.
- Layout-Fixture schützt zusätzlich Level 71–80. Alle bisherigen 80 Level,
  Boards und workshop-v1 bleiben unverändert. Vier Sprachen, neun Kapitel,
  lokale Konzeptvignetten und passende Punkte-Caps bis level-90.
- Games und Backend zusammen aktualisieren. Keine neue Migration oder .env-Werte.

## Paket 8 – Das Herz der Werkstatt (91–100, historischer Erstentwurf)

**100 spielbare Level in zehn vollständigen Kapiteln.** Das Finale kombiniert
bekannte Mechaniken in sicheren Vorbereitungsphasen und lesbaren Teilschritten.
Keine neue Sonderregel, keine veränderte Physik und kein Zeitlimit für Pflichtziele.

| Nr. | Titel | Rätselkern / Spannungsrolle |
| --- | --- | --- |
| 91 | Die Rückkehr | Vertraute Kugellandung plus Rücktransport einer fernen Kiste über Band und Portal zur zweiten Platte in der Ausgangswerkstatt. |
| 92 | Die Werkstattbrücke | Erste Kiste auf einer zu erhaltenden Moosstütze startet die ferne Portallieferung. Beide stabil versorgten Stromkreise bleiben für den Ausgang nötig. |
| 93 | Der letzte Magnet | Magnet II für Vorbereitung abschalten; Kugel per Portal zur Freigabeplatte liefern, die eine zweite Kiste startet. Feldsteuerung und Ausgangsversorgung sind getrennt. |
| 94 | Die Energiereserve | Zwei Kisten auf festen Ablagen zwischenparken; erst linke Übergabe, dann Bandnetz umkehren und rechts liefern. |
| 95 | Der lichte Garten | Ruhiger Schalterweg und vollständig sammelbare freiwillige Route mit zwei Blütengruppen, zwei Samen, Pilzen und Gold. |
| 96 | Die versiegelte Kammer | Gehaltene Bombe öffnet eine ferne Kammer; deren Kiste bleibt außerhalb der Explosion und wird erst danach über ihre Rissstütze geliefert. |
| 97 | Die große Weiche | Drei klar getrennte Stromkreise öffnen nacheinander drei Arbeitsbereiche: direkte Kiste, Bandlieferung, Kugel. |
| 98 | Das Werkstattnetz | Drei Portalpaare für Fracht, Service und Inspektion; erste Lieferung versorgt Brücke und startet zweite Fracht durch ein Laserfenster. |
| 99 | Vor dem Neustart | Vorbereitete Kugel-/Portalfolge plus unabhängig gehaltene zweite Rissstützen-Kiste; erst beide letzten Lieferungen öffnen den Ausgang. |
| 100 | Das Herz der Werkstatt | Feld ausschalten und Empfänger vorbereiten, Bandausgang fern sprengen, Magnet aktivieren. Portalkugel gibt letzte Kiste frei, deren Lieferung das Finale öffnet. |

### Abschlussnachweise

- Alle zehn neuen Level besitzen vollständige echte Eingabe-Lösungen, unabhängige
  deterministische Wiederholung und positive Sackgassenprüfung nach jedem Takt.
  Auch nach Bonusverfall bleiben alle Pflichtziele erreichbar.
- Neun finale Transportwerkstätten werden zusätzlich nach fünf verschiedenen
  Wartezeiten gelöst. Haltezustände vor Freigaben und sichere Kisten nach dem
  Bombenabschnitt werden ausdrücklich geprüft.
- Komplette Bonusroute in Level 95 mit 2600 Punkten; getrennte Prüfung der beiden
  erforderlichen Gewichte für die Werkstattbrücke. Zusatz-Fixture sichert Level 81–90.
- Alle bisherigen 90 Layouts und Board-Identitäten bleiben unverändert. Vier
  Sprachen, zehn Reise-/Ranglistenkapitel und vollständige lokale Konzeptvignetten.
- Level 100 verwendet den regulären Track **level-100** (nicht level-0100).
  Backend-Caps und Übersicht umfassen exakt 100 Level; außerhalb 01–100 liegende
  oder falsch formatierte Tracks bleiben ungültig. Keine Schema-/Regelversionänderung.
- UI-Grenztest: Nach dem letzten Level erscheint der lokalisierte Abschluss,
  kein Level 101. Das letzte Ergebnis bleibt freiwillig veröffentlichbar.
  Der Browser-Grenztest verwendet eine kurze Testkarte; die echte Schlusskarte
  wird unabhängig durch vollständige Engine-Replays geprüft.
- Games und Backend zusammen aktualisieren. Keine Migration oder neuen .env-Werte.

### Nach dem Ausbau

Das quantitative Ziel ist erreicht. Nächster sinnvoller Schritt sind Testspieler-
Durchläufe, Rückmeldungen zu Schwierigkeit und Verständlichkeit und gezielte
Verbesserungen. Echte neue Regeln oder Änderungen veröffentlichter Layouts brauchen
weiterhin passende Board-Versionierung; eine spätere Abenteuer-Gesamtwertung ist
nicht mit den vorhandenen Einzel-Level-Bestenlisten zu vermischen.

## Freigabe jedes weiteren Pakets

1. Handentwurf und konkrete Rätselidee, keine bloß gespiegelte Vorgängerkarte.
2. Pflichtlösung mit echten Eingaben, kontrollierte Unterstützungen und sichere Rückzüge.
3. Wiederholung nach Neustart; kein falsch positiver Sackgassenabbruch.
4. Pflichtziele bleiben unabhängig von optionalen zeitabhängigen Boni.
5. Titel/Hinweis in vier Sprachen und gültige lokale Vorschau.
6. Backend-Level-ID, maximale Bonuspunkte, Ranglistenübersicht und Client synchron
   erweitern. Bestehende Boards nicht umnummerieren oder still verändern.
7. Browserprüfung auf Smartphone und Desktop, Countdown, Pause und direkte Levelwahl.
8. Spieltest: nachvollziehbarer Fehler, lesbare Teilziele, angemessene Schwierigkeit.
   Automatische Lösungsnachweise ersetzen keine menschliche Bewertung der Rätselqualität.

Neue Mechaniken sind für 100 Level nicht zwingend nötig. Falls sie hinzukommen,
benötigen sie eigene Einführung, Regeln, Tests und gegebenenfalls eine neue Wertungsversion.
