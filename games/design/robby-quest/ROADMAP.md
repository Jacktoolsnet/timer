# JackTools Robby Quest – Gameplay-Roadmap

Stand: 28. Dezember 2026. Die folgenden Ideen wurden vom Nutzer ausdrücklich
begrüßt und sollen bei der Weiterentwicklung erhalten bleiben. Geplant bedeutet
nicht, dass ein Element bereits im Spiel verfügbar ist.

## Energiezellen statt Herzen

Die Pflicht-Sammelobjekte sind jetzt kompakte metallische 3D-Batterien mit drei
cyan leuchtenden Ladungssegmenten und einem Boden-Lichtschein. Ein deutliches
Lauflicht wandert mit weichen Übergängen von unten über die Mitte nach oben
(0,65 Sekunden je Segment); inaktive Segmente sind dunkler. Die Batterien laufen
leicht zeitversetzt statt synchron zu blinken. Bei Pause/reduzierter Bewegung
leuchten alle drei Segmente gleichmäßig.
Beim Einsammeln wandern kurz Energiepartikel zu Robby; bei reduzierter Bewegung
bleiben die Zellen ruhig und die Partikel entfallen. HUD, Ergebnis, Roboter-SVGs,
Hinweise, Anleitung sowie Games-/Company-Beschreibungen sind in DE/EN/ES/FR angepasst.
Ältere Herz-Bezeichnungen in dieser Entwicklungshistorie meinen dasselbe Sammelobjekt.
Die acht Pflichtobjekte, 100 Punkte je Zelle, Stützfunktion und Portalfreigabe bleiben
unverändert. Intern bleiben `h`, `heart` und die bisherigen Zähler-/Ereignisnamen
absichtlich kompatibel; Level, Lösungswege und Backend-Regeln ändern sich nicht.
Prüfung: 130 gezielte Unit-Tests, vier Desktop-/Smartphone-Browserprüfungen
(Renderer und UI; UI in allen vier Sprachen) sowie Games- und Company-Build erfolgreich.

## Aktuell: Dramaturgie statt weiterer Level

Die 100 Level sind vorhanden. Nach menschlichen Spieltests wird die Kampagne
kapitelweise neu abgestimmt: [Lernpfad und Abnahme](./LEARNING-PATH.md).
**Kapitel 1 (01–10) ist neu aufgebaut**, ohne frühe Bomben, Bänder, Rissplatten
oder mehrere Stromkreise. Das Feedback zum Einstieg ist positiv.
**Kapitel 2 (11–20) ist ebenfalls neu aufgebaut:** Kisten und Platten festigen,
Förderbänder einführen, eine Ruhepause und zwei überschaubare Lieferaufgaben als
Abschluss. Nach der Zugangskorrektur in Level 19 ist das Spieltest-Feedback
auch für Kapitel 2 positiv.
**Kapitel 3 (21–30) wurde nach erneutem Spieltest räumlich neu entworfen:**
Die gemeinsame Fördervorlage mit immer mehr Rissstützen ist verworfen.
Zehn eigene Grundrisse: aufeinanderfolgende Werkstätten, versetzte Terrassen,
zentraler Innenhof, zwei Seitenflügel, drei Werkhallen, Sprengdecke, Bombenbahn,
Kiste auf Durchreise, zwei Ebenen und Rundgang durch vier Räume. Bekannte
Frachtaufgaben bleiben die Basis aus Level 20; Schwierigkeit entsteht aus
Zugängen, Vorbereitung und Wiederverwendung, nicht bloß zusätzlichen Steinen.
Technische Lösungsprüfung vorhanden; nach weiteren Korrekturen positives Feedback bis 30.
Level 28 besitzt nach weiterem Spieltest eine feste Zwischenablage für die obere
Lieferung: Früh auslösen bleibt sicher, erst gezieltes Weiterschieben versorgt
die frei gewordene Platte I. Keine gestapelten Kisten über dem Rangierweg nötig.
**Kapitel 4 (31–40) ist jetzt ebenfalls neu aufgebaut:** Ein Portalpaar pro Karte,
drei notwendige Gewichte ab 31, ruhige Rotunde in 35 und vier Gewichte im Finale.
Inspektion → Fracht → Rücklieferung → geteilte Ankunft → ferne Sprengung.
Eigenständige Räume und sichere Ablagen bleiben wichtiger als mehr Objekte.
Kapitel 1–4 (01–40) sind nach den jüngsten Korrekturen menschlich positiv abgenommen.
**Kapitel 5 (41–50) wurde erneut überarbeitet:** Der frühere Einstieg war laut
Spieltest leichter als Level 40. Jetzt fünf Gewichte ab 41, sechs ab 46, aber vor
allem gekoppelte Entscheidungen statt unabhängiger Zusatzaufträge: Empfang
freimachen, Zugangskreise in der Reihenfolge I → III → II, tragende Kistenbrücke,
gefährdete Fracht vor der Sprengung retten, beladene Querung vor der Rückfracht
und automatische Weiterlieferung erst nach II. 41 nutzt bereits zwei Portalpaare
und eine nötige Bomben-Rückroute. 45 bleibt bei der Rätseltiefe, ohne Bombe oder
Rissstütze zu verlangen. Mäher in 45/48 bleiben erhalten; keine knappere Pflichtzeit.
Alle zehn Level brauchen nach dieser Verschärfung wieder einen menschlichen
Durchlauf, besonders der Anschluss 40 → 41. Die frühere Abnahme gilt nicht als
Nachweis für die neue Fassung. Details und Abhängigkeiten im Lernpfad.
Alle zehn Kapitel sind jetzt überarbeitet; die unten genannten ursprünglichen
Levelnummern dokumentieren die Entwicklung der Mechaniken, nicht den neuen Lernpfad.
Keine neue Board-Version vor Erstveröffentlichung nötig (Betreiberentscheidung).

## Kapitel 6: gekoppelte Rätselstufe umgesetzt

51–60 sind neu aufgebaut: sechs notwendige Gewichte ab 51, sieben ab 57 und
acht im Finale. Es zählen vor allem gekoppelte Entscheidungen: Bewohner vor
Ankunft entladen, Rangierplätze vor ihrer späteren Belegung benutzen, tragende
Lieferungen erhalten, Fracht durch zwei verschiedene Portalpaare umladen und
Folgen durch Stromkreise kontrollieren. 55 setzt einen Mäher funktional ein;
58 kombiniert die vorhandene Magnetmechanik mit einem geretteten Stützgewicht.
60 greift die Umladung aus 54 mit zwei zusätzlichen vorgelagerten Abhängigkeiten
und einem anderen Ausgangszugang bewusst als Kapitelprüfung auf.

Keine neue Physik, größeren Karten oder engeren Pflichtzeiten. Originale
51–60 bleiben als historische Regressionstests archiviert. Hinweise in vier
Sprachen und Backend-Punktegrenzen sind angepasst. Konkrete Liefergraphen und
Abnahme: [LEARNING-PATH.md](./LEARNING-PATH.md).

## Kapitel 7: autonome Arbeit und Laserübergaben umgesetzt

61–70 bauen auf den acht Gewichten aus 60 auf. Acht notwendige Eingaben bleiben
bis 64 die Basis, ab 65 sind es neun und in 70 zehn. Auf jeder Karte arbeiten
Mäher: zunächst einer, ab 66 überwiegend zwei. Sie räumen Fracht frei, versorgen selbst eine
Platte, werden mit einer nachgelieferten Kiste festgesetzt oder lösen eine gezielte
Sprengung aus. Keine zufällige Fahrt durch die ganze Karte entscheidet die Lösung.
Zwei bis fünf Laserfelder pro Karte schützen tatsächliche Arbeits- und Lieferwege.
Ihre unveränderten Phasen lassen Zeit für Vorbereitung und sichere Warteplätze.

Die Steigerung erfolgt über Dreifachankunft, tragende Rückfracht, mehrstufige
Umladung, Sicherung eines mobilen Helfers, Sprengvorrat, zwei gekoppelte Schächte,
Magnet-/Mäher-Umschaltung und eine dreistöckige Versorgung im Finale. Kein neuer
Physiktyp, keine engeren Laserphasen und keine Vergrößerung des Spielfelds.
Titel/Hinweise in DE/EN/ES/FR und Backend-Punktegrenzen sind aktualisiert.
Die alten 61–70 bleiben ausschließlich als historische Mechanik-Testkarten erhalten.

## Kapitel 8: rückgekoppelte Gartenlogistik umgesetzt

71–80 schließen mit elf benötigten Eingaben an die zehn aus 70 an; 79/80
benötigen zwölf. Wiederkehrende Werkstattmotive erhalten neue Abhängigkeiten,
statt wieder mit einer einfachen Mäher-Einführung anzufangen. Neun verschiedene
Raumgerüste; 80 greift den Eingangs-Relay bewusst als vierteilige Schlussprüfung
auf. Unterbauten werden später noch einmal als Träger benötigt, Stapel in
verschiedene Richtungen entladen, Arbeitswege erst nach Abschluss aufgegeben.
Auf jeder Karte arbeiten Mäher, auf acht Karten zwei. Vier bis fünf Laserfelder
sichern Übergaben und Arbeitswege bei unveränderten Phasen. Magnetumschaltung,
Sprengdepots und gesicherte mobile Plattenhelfer behalten echte Aufgaben.

Titel und Hinweise in DE/EN/ES/FR, thematische Vorschauzuordnung und Backend-Caps
sind angepasst. Alle Karten bleiben 16×11 mit acht Herzen/800 Punkten. Keine
neue Spielregel, neue Umgebungsvariable oder Migration. Die alten 71–80 werden
nur noch als historische Mechanik-Regressionen verwendet.

**Als Nächstes:** menschlicher Durchlauf 70 → 71 → 80; besonders die Übergänge
73 → 74, die eigene Rückkehr in 76 und der Dreierstapel in 79 prüfen. Technische
Lösungsreplays ersetzen die Bewertung von Lesbarkeit und gefühlter Steigerung
nicht. Kapitel 9 ist inzwischen ebenfalls angepasst; neue Regeln weiterhin zuerst gemeinsam besprechen.

## Kapitel 9: vorbereitete Kettenreaktionen umgesetzt

81–90 setzen die späte Gartenlogistik fort, ohne neue Einführungslevel oder
leichte Bonuspause. Bekannte Baugruppen werden bewusst erneut kombiniert:
mehrfach benutzte Empfänge, zeitweise belegte Arbeitsplätze, tragende Lieferungen,
späte Dachgewichte und eine Übergabe des anfangs besetzten Startpuffers.
81 führt das Vierfracht-Relay aus 80 mit zwei weiteren nötigen Ankünften fort;
90 nimmt es mit vertauschten Lieferrollen im unteren Arbeitsraum wieder auf.
Dazwischen wechseln neun Raumgerüste, darunter eine neu verlegte senkrechte
Ausgangsschleuse in 87. 13–15 notwendige Platteneingaben, nicht eine bloße
Steigerung der Anzahl, beschreiben die Liefergraphen; 81 beginnt mit 14.

Mäher arbeiten auf allen Karten, auf acht davon zwei. Drei bis fünf Laserfelder
sichern Übergaben/Arbeitsplätze mit unveränderten Phasen. Magnetumschaltung,
Sprengdepots und durch Sperrkisten festgehaltene Plattenhelfer behalten echte
Aufgaben. Keine neue Physik, größeren Karten oder engeren Pflichtzeiten.
Titel/Hinweise in DE/EN/ES/FR, Konzeptvorschauen und Backend-Caps sind synchron;
16×11, acht Herzen, jeweils 800 Punkte, unveränderte Level-IDs/workshop-v1.
Die ehemaligen 81–90 sind ausschließlich historische Mechanik-Testkarten.

**Menschliches Feedback zu Kapitel 9:** Der Nutzer hat die Level ausdrücklich
positiv bewertet und die Arbeit am letzten Kapitel freigegeben. Technische
Replays bleiben von dieser menschlichen Bewertung getrennt.

## Kapitel 10: Das Herz der Werkstatt überarbeitet

91–100 setzen die akzeptierte späte Logistik fort. Neun vertraute Raumgerüste
werden gezielt weitergebaut, nicht als völlig neue Architektur ausgegeben.
91/100 bilden eine bewusste Relay-Klammer um das Kapitel. Neue Aufgaben sind
Gegenverkehr durch denselben Empfänger, wechselnde Fundament-/Obergeschossrollen,
Kiste vor Kugel auf der Magnetbahn, höhere Entladepositionen und ein Depot mit
vier B-Lieferungen. Das Finale benutzt eine zusätzliche rückwärtige A-Fracht,
bevor die vier bekannten A/B-Umladungen folgen. Die Schlusskrone belegt erst
zuletzt einen bis dahin notwendigen Schubplatz.

15–17 notwendige Platteneingaben je Karte, Mäher auf jeder Karte (überwiegend
zwei), drei bis fünf Laserfelder. Keine neuen Spielregeln, schnelleren Mäher,
kürzeren Laserphasen, größeren Karten oder Pflichtzeitlimits. Alle Karten bleiben
16×11 mit acht Herzen/800 Punkten. Titel/Hinweise in DE/EN/ES/FR, Konzeptvorschauen
und Company-Backend-Caps sind synchron. Historische 91–100 sind separat archiviert;
die bisherigen Kapitel 1–9 bleiben unverändert.

**Nächster Schritt:** menschlich 90 → 91 und danach das Finale testen,
besonders die Richtungswechsel in 92/95, den erhöhten Umschlag in 96, das
Vierfracht-Depot in 98 und die spät zu belegende Krone in 100. Anzahl der
Gewichte oder Eingaben beweist keine nahtlos steigende gefühlte Schwierigkeit.
Keine Veröffentlichung oder vollständige Abnahme allein aus Replays ableiten.
Liefergraph und technische Nachweise im [Lernpfad](./LEARNING-PATH.md).

### Neue Spielelemente – Vorschläge, noch nicht implementiert

1. **Einweg-Schleusen (Favorit für die nächste Abstimmung):** Sichtbarer Pfeil
   legt die Durchgangsrichtung für Robby und schwere Fracht fest. So muss ein
   Rückweg vor der Lieferung geplant werden; kein Timer oder Reflexzwang.
   Auf einer vertrauten Mehrschritt-Karte vorstellen, nicht als neues Tutorial.
2. **Versetzbare Brückensegmente:** Eine begrenzte Zahl beweglicher Stützen für
   Frachtrouten; der Spieler entscheidet, welcher Schacht offen bleibt. Vor Bau
   Regeln zu Schieben, Tragfähigkeit und Schwerkraft gemeinsam festlegen.
3. **Drehspiegel und Energieempfänger:** Eine sichtbare Lichtleitung über Spiegel
   zum Empfänger führen und damit eine Sperre versorgen. Eher eine spätere
   Energie-Erweiterung als alles gleichzeitig in Level 51 einzuführen.

Erst Regeln und die ersten konkreten Rätsel abstimmen, dann die neue Mechanik
bauen. Bestehende Level 01–60 dafür nicht nachträglich mit neuen Regeln überladen.

## Jetzt umgesetzt

- **Druckplatten und Energietore:** Gewicht hält den zugehörigen Stromkreis aktiv.
  Robby, Kisten, Metallkugeln und Bomben zählen; schwebende Kapseln nicht.
  Mehrere Platten eines Stromkreises müssen gleichzeitig gedrückt sein.
  Farbe plus I/II/III-Symbol kennzeichnen die Zuordnung; Tore schließen nicht auf
  belegte Felder. Platten und Tore sind explosionsfest.
- **Bewegliche Kisten:** in vier Richtungen auf freigeräumte Felder schieben;
  niemals ziehen oder seitlich rollen. Ohne Unterstützung fallen Kisten senkrecht
  nach unten (auf Nutzerwunsch ergänzt). Auch unter Druckplatten bleibt tragender
  Untergrund nötig; beim Entfernen fällt die Kiste ab und das Tor schließt. Explosionen können Kisten zerstören.
- Drei zusätzliche Werkstätten (03–05), alle mit acht Energieherzen:
  **Die Druckwerkstatt**, **Zwei Stromkreise**, **Gewichtstransfer**.
  Einführungsrätsel → Kisten durch Schächte führen → Kugeln und Kisten kombinieren.

- **Förderbänder:** feste Links-/Rechtsrichtung, ein Feld pro 0,54 Sekunden.
  Tragen Robby, Kisten, Kugeln und Bomben; Kapseln steigen weiter auf.
  Auf dem Band wird Fracht getragen, nach dem Ende fällt sie wieder.
  Hindernisse stoppen den Transport, Robby kann absteigen oder gegensteuern.
  Am Bandende räumt Robby beim Aufschieben auch ein dortiges Moosfeld frei;
  schwere Fracht wird weiterhin von Moos gestoppt.
  Bombenzünder werden nie zurückgesetzt. Pause und Countdown frieren Bänder ein.
- Werkstätten **06 Die Förderhalle** und **07 Gegenläufige Ströme**, jeweils mit
  acht Herzen, vorbereiteten Auffangschächten und vollständigem Lösungsweg.
  Das zweite Rätsel kombiniert gegenläufige Bänder mit zwei Stromkreisen.

- **Brüchige Bodenplatten:** begehbar für Robby, zunächst tragend/blockierend für
  schwere Objekte. Nach Robbys erstem Betreten zwölf Takte / 2,16 Sekunden bis
  zum Bruch, ohne Zurücksetzen durch Wiedereintritt. Risse und Lichtsegmente
  kündigen ihn an; das freie Feld bleibt begehbar. Fracht fällt nach den bekannten
  Regeln, Bomben können die Platte sofort sprengen. Pause/Countdown halten an.
- Werkstätten **08 Die Risskammer** und **09 Brüchige Übergabe**, je acht Herzen:
  sichere Einführung → Bruchstützen, Bänder und zwei Stromkreise kombinieren.
  Beide haben vollständige getestete Lösungen und vier Sprachfassungen.

- **Dauerhafte Schalter:** Robby schaltet beim Betreten einmal um, auch per Band.
  Weggehen erhält den Zustand; Stehenbleiben und Fracht schalten nicht um.
  Zugehörige Tore öffnen dauerhaft, markierte Bänder kehren ihre Richtung um.
  Mechanischer Hebel, Ring/Volllicht und I/II/III plus Farbe zeigen Zustand und
  Zuordnung; mehrere Schalter eines Kanals teilen den Zustand. Ein Kanal kann
  Tore und Bänder gemeinsam schalten. Bei zusätzlichen Druckplatten gilt für
  Tore Schalter ODER alle Platten; Bänder folgen nur dem Schalter. Unmarkierte
  Bänder bleiben unverändert. Schalter sind explosionsfest, Neustart setzt zurück.
- Werkstätten **10 Der Schaltraum** und **11 Zwei Lieferungen, ein Band**:
  erst ein dauerhaft geöffnetes Tor, dann zwei Kisten mit einem umkehrbaren Band
  auf zwei Druckplatten liefern. Je acht Herzen, vier Sprachen und vollständig
  getestete Lösungen; insgesamt elf Level. Konservative Wegprüfung berücksichtigt
  erreichbare Schalter und mögliche Bandumkehr, ohne unerreichbare Tore zu öffnen.

- **Transportportale:** bidirektionale Paare A/B/C mit Buchstaben und eigener Farbe,
  klar vom grünen Ausgang getrennt. Robby, Kisten, Kugeln, Bomben und Kapseln können
  reisen. Pro Objekt höchstens ein Transport pro Takt; erst Verlassen und erneutes
  Betreten des Ankunftsfelds erlaubt den Rückweg. Belegte Ziele blockieren ohne
  Tauschen, Fernschieben oder Überlappung; wartende Eingänge versuchen erneut und
  halten Fracht. Orange Leuchte zeigt ein belegtes Partnerfeld. Ab dem Folgetakt
  gelten wieder normale Schwerkraft und Fluchtchance. Bombenzünder werden nie
  zurückgesetzt, fallende/rollende Bomben starten beim Landen ihre normale Zündzeit.
  Portalfelder sind explosionsfest, Fracht bleibt verletzlich. Pause/Countdown
  frieren die Simulation ein. Sanfter Transportklang und dezente Ringimpulse;
  reduzierte Bewegung ohne Rotation/Puls. Kein Flug quer durch die Mauer beim Rendern.
- Werkstätten **12 Die verbundenen Kammern** und **13 Lieferung durch den Raum**:
  erst Robby durch eine feste Trennwand bringen, dann Förderband, Frachtportal,
  separaten Rückweg und Druckplatte kombinieren. Je acht Herzen, vier Sprachen,
  vollständige Lösungswege mit Wegprüfung nach jedem Takt; insgesamt dreizehn Level.
  Wegprüfung berücksichtigt Portalkanten auch bei möglicher Fracht- und Bombenbewegung.

- **Rhythmische Energiebarrieren:** zwei Emittersäulen mit Signalleuchten,
  geraden Laserstrahlen und ohne Zahlenanzeige. Ein Zyklus
  umfasst 18 geschlossene und 30 offene Takte (3,24 / 5,4 Sekunden Spielzeit),
  davon acht Takte / 1,44 Sekunden klare Schließwarnung. Keine Kontaktstrafe und
  kein allgemeines Zeitlimit. Belegte Felder schließen nie auf Robby oder Fracht;
  der Rhythmus zählt weiter, nach Freigabe darf das Feld wieder schließen.
  Gehen, Schieben, Bänder, fallende und steigende Fracht nutzen dieselbe Prüfung.
  Barrieren bleiben explosionsfest; Bombenzünder laufen unverändert weiter.
  Getrennte Barrieren dürfen um einen halben Zyklus versetzt sein. Langsames
  Signalblinken; bei reduzierter Bewegung bleiben die Leuchten konstant.
  Sanfte, einzeln ausgelöste Öffnungs-/Schließ-/Warntöne beachten den Ton-Schalter.
- Gerade Tipp-Laufaufträge warten an einer geschlossenen Taktbarriere und setzen
  sich beim Öffnen fort. Gewöhnliche Hindernisse stoppen weiter; Tastatur, neuer
  Tipp und Pause löschen den Auftrag wie bisher. Pause/Countdown frieren den Takt ein.
- Werkstätten **14 Die Taktkammer** und **15 Fracht im Takt**:
  sicherer Laser-Durchgang → Förderband, getakteter Fallschacht, Druckplatte und
  ein weiterer zeitversetzter Durchgang. Je acht Herzen, vier Sprachen und vollständig
  getestete Lösungen mit Wegprüfung nach jedem Takt; insgesamt fünfzehn Level.
  Die konservative Wegprüfung behandelt zeitweises Schließen nicht als Sackgasse.

- **Schaltbare Magnetfelder:** feste, explosionsfeste, kreisrunde Induktionsgeneratoren I/II/III.
  Nur Metallkugeln werden waagerecht bis zu vier Felder weit angezogen, ein Feld
  pro drei Takte / 0,54 Sekunden. Schwerkraft geht vor, dann Magnetzug, dann
  normales Rollen; Förderbänder und wartende Transportportale haben Vorrang.
  Moos, Herzen, feste Hindernisse, geschlossene Tore/Laser, Robby und andere
  Fracht unterbrechen das Feld. Nächster sichtbarer aktiver Magnet gewinnt;
  gleich weit entfernte gegenläufige Magnete heben sich auf. Kein seitliches
  Zerquetschen oder Überlagern; anschließendes Fallen behält die normale Warnung.
  Kisten, Bomben und Kapseln sind nicht magnetisch. Schalter I/II/III schaltet
  beim Einrasten den passenden Magneten aus und beim nächsten Betreten wieder ein;
  Druckplatten steuern ihn nicht. Leuchtende Pole, Kanalmarkierung und nach innen
  gerichtete Bodenpfeile zeigen Aktivität, Richtung und maximale Reichweite.
- Werkstätten **16 Die Magnetwerkstatt** und **17 Magnetische Lieferung**:
  freizuräumende Zugstrecke und Schalter → seitliche Lieferung in einen
  Auffangschacht mit Druckplatte II und Tor II. Je acht Herzen, vier Sprachen,
  vollständige Lösungswege mit Wegprüfung nach jedem Takt; insgesamt siebzehn Level.
  Die konservative Wegprüfung berücksichtigt möglichen Magnetzug ohne
  unerreichbare Schiebepositionen zu verlangen. Emitter bleiben feste Hindernisse.

- **Autonomer Mähroboter:** kantiger langsamer Werkstatthelfer, ein Schritt alle
  sieben Takte / 1,26 Sekunden Spielzeit. Nach kurzem geradem Anlauf wechselt er
  gelegentlich die Richtung, bevorzugt zu frischem Moos; auch Hindernisse lösen
  eine neue freie Richtung aus. Jede Drehung erfolgt langsam auf der Stelle;
  ein großer Pfeil/Frontlicht kündigt die Fahrt an. Gespeicherter Zufallszustand
  macht Neustarts unter gleichen Bedingungen reproduzierbar.
  Er mäht Moos, schaltet beim Betreten, beschwert Platten und aktiviert brüchige
  Böden. Herzen, Ausgang und Transportportale bleiben geschützt. Kein Schieben,
  kein Überlagern und kein Angriff auf Robby; keine Gravitation oder Magnetwirkung.
  Förderbänder dürfen ihn tragen, aber nicht zusätzlich im eigenen Fahrtakt.
  Fallende Kugeln/Kisten zerquetschen ihn nach Warnung, fallende Bomben detonieren
  auf ihm; Explosionen zerstören ihn. Kurzes plattes Wrack und Funken, sanfte
  Mäh-/Zerstörungstöne; reduzierte Bewegung ohne Funken. Pause/Countdown halten an.
  Die konservative Wegprüfung berücksichtigt lebende Helfer an Schaltern/Platten.
- Werkstätten **18 Der Gartenhelfer** und **19 Ungebetene Hilfe**:
  Schalter und autonomes Mähen kennenlernen → Helfer gezielt unter einer Kugel
  stoppen, bevor er das tragende Moos einer belasteten Platte entfernt.
  Je acht Herzen, vier Sprachen und vollständig getestete Lösungen mit Wegprüfung
  nach jedem Takt; insgesamt neunzehn Level.

- **Freiwillige Bonusblumen:** von der Kollision getrennte Schicht auf Moos.
  Knospe 25 Punkte → volle Blüte 100 Punkte für 25,2 Sekunden → Welken 25 Punkte
  für 10,08 Sekunden → verschwunden. Frühe/späte Knospen öffnen nach 5,04/15,12 s
  Spielzeit. Öffnung und abfallende Blätter statt Zahlen-Countdown; Pause hält an.
  Verwelken verändert niemals Moos, Stützen, Herzen, Wege oder die Lösbarkeit.
  Mäher, Explosionen und Fracht können Blumen ohne Punkte entfernen.
- **Punkte und Bilanz:** Herzen geben je 100 Punkte. HUD summiert laufende Serie;
  direkte Levelwechsel übernehmen abgeschlossene Punkte und zeigen während des
  nächsten Countdowns eine kurze Bilanz, ohne zusätzlichen Bestätigungsbutton.
  Neustart löscht nur aktuelle Levelpunkte, freie Levelwahl startet eine neue Serie.
  Keine Speicherung, keine Veröffentlichung/Bestenliste für diese Punkte.
- Werkstatt **20 Die Blütenwerkstatt**, sechs optionale Blumen und acht Herzen,
  vier Sprachen. Vollständige Lösung mit allen Blumen und separate Lösung nach
  komplettem Verwelken ohne Besuch einer Blumenposition. Erste Werkstatt erhält
  ebenfalls drei optionale Blumen, ohne ihre bisherigen Moos-/Fallregeln zu ändern.

## Weitere Sammelideen – umgesetzt

Alle fünf ausdrücklich gewünschten Erweiterungen sind jetzt spielbar:

1. **Leuchtpilze (`i`):** versteckt, bis tatsächlich benachbartes Moos entfernt
   wird (auch durch den Mäher oder eine Explosion). Eigene Kachel freilegen allein
   reicht nicht. Leuchtender türkisfarbener Hut mit Punkten statt Blumenblättern;
   150 Punkte, 50,4 Sekunden volle Reife, anschließend 10,08 Sekunden Verwelken.
2. **Energiesamen (`s`):** zunächst im Moos verborgen. Freilegen startet 56 Ticks
   (10,08 Sekunden) Wachstum; Keimlinge geben noch keine Punkte. Danach normale
   Bonusblume (100 Punkte in voller Blüte). Wer auf dem Feld wartet, sammelt sie
   bei Reife. Zeit läuft ausschließlich mit der Simulation.
3. **Blütengruppen (`e`/`j`):** Ringmarkierungen I/II und unterschiedliche
   Blütenfarben. Alle Mitglieder sammeln gibt einmalig 200 Zusatzpunkte samt
   eigener Klangfolge. Eine verlorene oder verwelkte Blume verhindert nur diesen
   Bonus, niemals das Levelziel. Gruppenstatus wird im Snapshot tief kopiert.
4. **Goldene Blüte (`G`):** achtzackige Sternform, 75/300/75 Punkte als
   Knospe/volle Blüte/verwelkend. Volle Blüte 420 Ticks (75,6 Sekunden), dreimal
   so lange wie normale Blumen. Freiwilliger Umweg statt Pflichtziel.
5. **Mäher-Zusammenspiel:** erster Durchgang legt einen Samen frei, statt ihn
   abzumähen. Bei späterer Rückkehr kann der Mäher die Pflanze entfernen.
   Fracht und Explosionen zerstören auch verborgene Samen ohne Punkte; entfernte
   Pflanzen können nicht wiederbelebt werden.

Neue Werkstätten **21 Die leuchtende Entdeckung**, **22 Der Samengarten**,
**23 Die Blütenkonstellationen**, **24 Der goldene Umweg** führen die Elemente
nacheinander ein. Alle besitzen acht Pflicht-Herzen. Vollständige Lösungswege mit
allen Boni und getrennte Lösungen ohne Betreten einer einzigen Bonuskachel nach
langem Warten sind durch Engine-Tests abgesichert. Alle vier Sprachen enthalten
Levelnamen, Erklärungen und ausführliche Bonusregeln. HUD/Bilanz nennen nun
„Boni“, da auch Pilze mitgezählt werden. Bestehende Level bleiben unverändert.

## Gestaltungsprinzipien

- Jedes neue Element zuerst in einem kleinen Lernlevel einführen, dann kombinieren.
- Schwierigkeit durch clevere Zusammenhänge und Zugreihenfolgen, nicht durch
  versteckte Regeln oder extrem knappe Reaktionen.
- Farbe nie als einziges Unterscheidungsmerkmal; Symbole ergänzen.
- Kein Rückgängig: Neustart bleibt möglich. Eindeutige Sackgassen fair erklären;
  die konservative Wegprüfung darf lösbare neue Mechaniken nicht abbrechen.
- Für jedes veröffentlichte Level einen vollständigen getesteten Lösungsweg pflegen.
- Bestehende Regeln, Musik/Sound-Schalter, Touch-Steuerung, direkte Portalübergänge
  sowie alle vier Sprachen bei jeder Erweiterung berücksichtigen.

### Überarbeitete Laserbarrieren

- Zwei seitliche Metallsäulen mit je drei Signalleuchten, vier gerade Laserstrahlen
  mit hellem Kern und rotem Lichtsaum; keine Zahlenanzeige mehr.
- Offen grün blinkend, vor dem Schließen orange, geschlossen rot. Ruhiger
  Ein-Sekunden-Puls aus Spielzeit; in Pause/Countdown eingefroren und bei
  reduzierter Bewegung dauerhaft leuchtend. Belegtschutz und Takt unverändert.

### Werkstatt-Reise (umgesetzt)

- Dropdown ersetzt durch „Level wählen“ und eine eigene Reiseansicht mit vier
  Kapiteln, 24 Timeline-Zeilen und Markierung des aktuellen Levels.
- Bestätigter Timeline-Entwurf: kleine runde Levelillustrationen, Titel daneben,
  dezent verbundener Reisepfad. Lokale optimierte WebP-Konzeptvignetten statt
  großer Kachelmatrix oder weiterer 3D-Renderer; keine maßstabsgetreuen Levelkarten.
- „Abenteuer starten“ startet immer Level 1. Zeilenwahl startet das gewählte Level
  unmittelbar mit Countdown. „Fortsetzen“ bleibt Fortsetzen.
- Zurück/Escape verändert die pausierte Partie nicht. Alle Level frei zugänglich;
  keine unbegründeten Sperren oder nur vorgetäuschten abgeschlossenen Level.
- Responsive Reise, vier Sprachen und tastaturbedienbare Zeilen. Kein zusätzlicher
  innerer Scrollbereich; der Hintergrundrenderer wächst nicht mit der langen Liste.

### Globale Level-Bestenlisten (umgesetzt)

Company-Backend wie Racer/Invaders, getrennt nach Level und Regelversion.
Punkte → weniger eigene Schritte → kürzere aktive Simulationszeit. Freiwillige,
namenlose Veröffentlichung, Platzierungsvorschau, Heute/Woche/Monat/Gesamt.
Portalübergänge bleiben automatisch; abgeschlossene Ergebnisse sind später im
Pausenmenü abrufbar. Offline ist das Spiel weiterhin nutzbar. Keine Rangliste für
abgebrochene/fehlgeschlagene Versuche und keine Vermischung von Leveln.

**Später:** eigene Abenteuerwertung ab Level 1, mit klaren Regeln für Neustarts
und Serienabschluss; nicht mit den bestehenden Level-Boards zusammenlegen.

### Veröffentlichung nach Levelabschluss (umgesetzt)

Nach jedem gelösten Level ein kurzer Veröffentlichungsdialog mit Wertungsdaten
und vorläufigem Platz. Optional die Ja-/Nein-Antwort für weitere Level dieser
geöffneten Sitzung merken. Im Pausenmenü/der Bestenliste wieder änderbar;
Neuladen stellt Nachfragen wieder her. Simulation pausiert während der Abfrage,
danach Portalübergang und Countdown. Automatische Veröffentlichungen blockieren
nicht die nächste Werkstatt; Fehler behalten das Ergebnis und aktivieren wieder
Nachfragen. Vier Sprachen, native Tastatur-/Touch-Bedienung, unveränderte Backend-Datenfelder.

### Bebilderte Ranglisten-Reise (umgesetzt)

24 Werkstätten wie in der Levelauswahl, je bis zu drei Läufe für den gewählten
Zeitraum. Klick öffnet Top 100 und eigene/vorgemerkte Ergebnisse; Zurück führt
mit erhaltener Scrollposition zur Übersicht. Zeiträume und Veröffentlichungsauswahl
als Buttons statt Dropdowns. Ein gemeinsamer Top-3-Endpunkt, kein Abfragefächer pro
Level; bestehende Wertung, Versionen und Datenschutz-Datenfelder bleiben erhalten.

## Ausbau auf 100 Level – umgesetzt

Siehe **[CAMPAIGN.md](CAMPAIGN.md)** für Kapitelbogen, Entwürfe bis Level 100 und
Freigabekriterien. Aktuell **100 spielbare Werkstätten** – das Ausbauziel ist erreicht.

- Erstes Erweiterungspaket **25–34**: zehn handgebaute Kombinationsrätsel mit acht
  Herzen, vier Sprachen, echten Lösungsreplays und Bonus-unabhängigen Pflichtzielen.
- Reise und Bestenliste gruppieren jetzt in zehn vollständige Zehnerkapitel (je 10 Level).
  Unfertige Werkstätten werden nicht als scheinbar spielbare Einträge angezeigt.
- Ursprüngliche 24 Layouts und workshop-v1-Boards bleiben unverändert;
  zusätzliche Boards bis level-100, keine Datenbankmigration.
- Neue Werkstätten verwenden passende vorhandene Konzeptvignetten.
- Zweites Paket **35–40** schließt Kapitel 4 ab: Zwischenparken, getrennte
  Stromkreise, Rücktransport, Blumenpause, drei Arbeitsplätze und große Lieferung.
  Auch die veröffentlichten Layouts 25–34 bleiben unverändert.
- Drittes Paket **41–50**, Zerbrechliches Gleichgewicht, ist umgesetzt:
  Stützen erhalten, Rissböden gezielt opfern, gestufte Lieferungen,
  freiwilliger Pilzgarten und die Übergabe von Robbys Platte an eine Kiste.
  Vollständige Lösungen, Bonusroute und ein erkannter Fehlversuch sind getestet.
  Auch die veröffentlichten Layouts 35–40 bleiben unverändert.
- Viertes Paket **51–60**, Wege durch den Raum, ist umgesetzt:
  getrennte Fracht-/Servicewege, vorbereitete Empfangsräume, Kapseltransport,
  ferngesteuerte Bandrichtung, Bombenlieferung und ein Knoten mit zwei Pflichtgewichten.
  Auch die veröffentlichten Layouts 41–50 bleiben unverändert.
  Echte Lösungen, Bonusverfall-Durchläufe, goldene Bonusroute und Anti-Abkürzungs-
  Test sichern die Werkstätten; vier Sprachen und Backend-Caps sind erweitert.
- Fünftes Paket **61–70**, Energie im Takt, ist umgesetzt:
  sichere Warteplätze, versetzte Laserfelder, gepufferte Bandübergabe,
  Portalempfang mit zwei Gewichten, Taktgarten und zweistufige Lieferungen.
  Die bisherigen Layouts 51–60 bleiben unverändert. Lösungsreplays mit Bonusverfall
  und unterschiedlichen Startphasen, komplette Garten-Bonusroute sowie eine
  Anti-Portalabkürzungsprüfung sichern den neuen Abschnitt.
- Sechstes Paket **71–80**, Die autonomen Gärten, ist umgesetzt:
  abgetrennte Arbeitsgärten, kontrollierter Helferstopp, per Kiste gesicherte
  Plattenhelfer, optionale Samen und die komplette gemischte Goldroute.
  Zwei Helfer bedienen getrennte Platten; die Gartenmeisterei kombiniert eine
  ferntransportierte Kugel mit einer zweiten Rissstützen-Lieferung.
  Lösungen nach verschiedenen Wartezeiten und langer Untätigkeit, sichere
  Trennung der Pflichtfracht sowie Portal-Abkürzungsprüfung sind getestet.
  Die bisherigen Layouts 61–70 bleiben unverändert.
- Siebtes Paket **81–90**, Kettenreaktionen, historischer Erstentwurf
  (durch die oben dokumentierte Neufassung ersetzt):
  vorbereitete automatische Folgelieferungen, Bombenweiche, Magnetsicherung,
  wiederverwendete Kiste, geteiltes Band und stabiler Puffer vor dem Frachtportal.
  Eine dreistufige Folge und die Kombination aus Sprengen, Kugelfreigabe und
  bewusster Kistenübergabe schließen das Kapitel ab. Die Bonuskonstellation
  bietet eine vollständig getestete optionale Wertungsroute.
  Lösungen nach verschiedenen Wartezeiten und nach Bonusverfall prüfen auch,
  dass keine Folgelieferung während der Vorbereitung ungewollt startet.
  Die bisherigen Layouts 71–80 bleiben unverändert.
- Achtes Paket **91–100**, Das Herz der Werkstatt, ist umgesetzt:
  Rückfracht, tragfähige Portalbrücke, letzter Magnet, zwei Zwischenlager,
  lichter Bonusgarten, versiegelte Kammer, drei Stromkreise und Portalnetz.
  Generalprobe und dreistufiges Finale schließen die Reise ab.
  Replays nach verschiedenen Wartezeiten und nach Bonusverfall, vollständige
  Bonusroute, Zwei-Gewichte-Prüfung sowie Abschluss-/API-Grenzen für level-100
  sind getestet. Die bisherigen Layouts 81–90 bleiben unverändert.
- **Alle 100 Level sind spielbar.** Danach: echte Testspieler-Rückmeldungen zu
  Schwierigkeit und Lesbarkeit, gezielte Qualitätssicherung statt Fülllevel.
  Spätere Gesamt-Abenteuerwertung bleibt ein separates Vorhaben.
