# JackTools CalcuFighter

## Vereinbarter Rahmen

- Mathematik-Lernspiel für Grundschulkinder; Ziel ist ein vollständig ausgearbeitetes Spiel. Keine Kennzeichnung als „Prototyp“ in der Spieloberfläche oder Vermarktung.
- Zwei 2D-Strichmännchen kämpfen mit Martial-Arts-Bewegungen auf einer Bühne.
- Unter der Bühne stehen eine Mathematikaufgabe und mehrere auswählbare Antworten.
- Richtige Antwort: Die eigene Figur greift den Computergegner an.
- Falsche Antwort oder Ablauf der Antwortzeit: Der Computergegner greift an.
- Zehn Aufgaben pro Duell, anschließend ein besonderer Abschluss-Move des Gewinners.
- Tagesliste und globale Bestenliste von Anfang an mitplanen, orientiert an den anderen JackTools-Spielen und dem vorhandenen Company-Backend.

## Freigegebene visuelle Richtung

- Warme, detailliert illustrierte Dojo-Bühne mit einfachem, klar erkennbarem 2D-Strichmännchen-Design.
- Cyan und Orange unterscheiden die beiden Figuren; freundliche, nicht drastische Kampfanimationen.
- Dunkler Petrolrahmen, große kontrastreiche Aufgaben und vier große Antwortflächen.
- Rundenanzeige, Antwortzeit und Statusanzeigen direkt im Spiel.
- Bestenlisten über einen Pokal-Zugang erreichbar; keine dominante Ranglistentabelle während des Duells.
- Einstellungen, Pause, Vollbild und Verlassen im Kopfbereich wie bei den vorhandenen Spielen.

## Ursprüngliche Planungsfragen

- Wertung und Umgang mit einem Unentschieden nach zehn Aufgaben.
- Zahlenräume, Rechenarten, Schwierigkeitsstufen und Antwortzeiten.
- Vergleichbare Ranglisten für die unterschiedlichen Einstellungen; Zeiträume und Veröffentlichung wie bei den anderen Spielen berücksichtigen.
- Eine gemeinsame Tagesaufgabe ist zusätzlich zur Tagesbestenliste noch nicht vereinbart.
- Menü-, Touch-, Ton- und Ergebnisabläufe bis zur Veröffentlichung ausarbeiten, nicht nur den gezeigten Bildschirm.

## Implementierter Stand

- Spielroute: `/de/jacktools-calcu-fighter/` (auch en/es/fr).
- Eigener Zwei-Knochen-Rig für Ellbogen und Knie mit festen Segmentlängen. Während der Denkzeit: Fußarbeit, Gewichtswechsel, Atmen und bewegliche Deckung. Pause und reduzierte Bewegung frieren die Bewegung ein.
- 24 gemischte Sparring-Bewegungen: Lead Straight, Rear Cross, Hook, Uppercut, Double Jab, Jab–Cross, Body–Head, Cross–Hook, Front Kick, Side Kick, Roundhouse, Low Sweep, Spinning Back Kick, Crescent Kick, Jump Front Kick, Jump Side Kick, Tornado Kick, Duck Counter, Jab–Kick, Flying Double Kick, Body Straight, Lead Backfist, stilisierter Hüftwurf und Fußfeger mit anschließendem Fall. Normale Runden verwenden eine pro Duell gemischte Auswahl ohne Wiederholung; das Finale hat eine eigene Choreografie. Die Darstellung beeinflusst Aufgaben und Wertung nicht.
- Eindeutiger Duellausgang: Die zehnte Runde geht unmittelbar in einen 3,6-sekündigen Abschluss über. Greift der Gewinner zuletzt an, führt er eine Dreierkombination aus. Greift der Verlierer zuletzt an, blockt der Gewinner zuerst und kontert mit der Dreierkombination. Der Verlierer sinkt stilisiert auf die Matte und bleibt auch hinter der Ergebnisansicht dort liegen; keine zusätzlichen Punkte. Abwehr, Kontakte und Landung haben eigene Ton-/Lichteffekte. Pause/Fortsetzen erhält Choreografie und Klangfortschritt. Bei 5:5 bleibt der normale letzte Angriff mit anschließender gemeinsamer Verbeugung erhalten.
- Kontaktgebundene Luft-/Handschuh-/Mattenklänge, kurze Lichtbögen, Impulsringe, Funken und Landestaub. Keine Blut-, Knochenbruch-, Schmerzens- oder bildschirmfüllenden Blitz-Effekte. Mehrfachkombinationen vergeben weiterhin nur einen Rundenpunkt.
- Grafische Rundenankündigung direkt in der Arena über dem Start-/Fortsetzen-Countdown; bei jeder neuen Aufgabe kurz eingeblendet. Der obere Bereich enthält nur die beiden Punktebalken. Die Arena-Anzeige passt sich ihrer verfügbaren Höhe an und berücksichtigt reduzierte Bewegung.
- Die beiden Balken zeigen gewonnene Rundenpunkte statt abnehmender Lebensenergie: Start bei 0:0, richtige Antwort +1 für den Spieler, falsche Antwort/Zeitablauf +1 für den Computer. Bereits erreichte Rundenpunkte bleiben erhalten; ein neues Duell setzt beide Balken zurück.
- Zehn Fragen; 6–10 richtige Antworten gewinnen, 5:5 endet mit gemeinsamer Verbeugung, bei 0–4 richtigen Antworten gewinnt der Computergegner. Kein unbegrenzter Entscheidungsmodus.
- Weißer Gürtel: Plus/Minus bis 20, 20 s; blauer Gürtel: bis 100 und Einmaleins, 16 s; schwarzer Gürtel: vier Rechenarten und Tabellen bis 12, 12 s.
- Genauigkeit entscheidet zuerst, bei gleicher Anzahl richtiger Antworten die aufsummierte Antwortzeit. Animationen, Countdown und Pausen zählen nicht zur Antwortzeit.
- Das Training ohne Zeitdruck wird nicht veröffentlicht und verändert die lokalen Duell-Bestwerte nicht.
- Company-Backend `/api/v1/games/calcu-fighter`: kurzlebige gehashte Tickets, erneute Berechnung anhand des originalen Startwerts, idempotente Veröffentlichung, periodische Bestenlisten und letzte zehn Duelle.
- Migration `011_calcu_fighter.sql` wird beim normalen Backend-Start durch das vorhandene Migrationssystem angewendet. Keine neue `.env`-Variable.
- Kein Anspruch auf manipulationssichere Online-Prüfung: Aufgaben und Lösungslogik laufen im Browser. Der Server validiert Konsistenz und Zeitgrenzen, nicht menschliches Lernen.
- Veröffentlichung freiwillig, ohne Namenseingabe; zwei erforderliche Dokumentbestätigungen wie bei den vorhandenen Spielen, keine Altersabfrage.
- Eine gemeinsame Tagesaufgabe ist nicht enthalten; „Heute“ ist ein Kalenderzeitraum der Rangliste (Europe/Berlin).

### Vor dem öffentlichen Start

- Echte Testläufe mit Grundschulkindern und Eltern/Lehrkräften; insbesondere Aufgabenmix, Lesbarkeit, Antwortzeiten und Umgang mit Fehlern prüfen.
- Rechts-/Datenschutzprüfung der neuen Zielgruppe und Ergebnisveröffentlichung; die übernommenen Hinweise sind keine individuelle Rechtsfreigabe.
- Tonmischung auf echten Mobilgeräten und Browsern hören und Lautstärke/Loop bei Bedarf abnehmen.
- Deployment und Migration gegen eine gesonderte Staging-Datenbank prüfen; reguläre Tests ersetzen keinen vollständigen Betriebscheck.

## Technische Abnahme dieses Stands

- 40 bestandene Playwright-Prüfungen (Desktop und Touch-Smartphone), inklusive vollständiger Duelle, Unentschieden, Zeitablauf, Pausen/Countdown, Bestätigungen, Veröffentlichung, Offline-Verhalten und aller vier Sprachen.
- 28 bestandene Engine-/Bewegungs-/Ton-/Portal-Regressionsprüfungen, 88 bestandene Backend-Tests.
- Neue Migration und echte SQL-Abfragen zusätzlich gegen einen isolierten, anschließend entfernten PostgreSQL-15-Cluster geprüft: Rangvorschau ohne Speichern, gleichzeitige idempotente Veröffentlichung, periodische Ranglisten, 100er-Anzeigegrenze, letzte zehn Duelle.
- Games- und Backend-Produktionsbuild einschließlich Upload-ZIPs erfolgreich. Keine Produktionsdatenbank verändert und nichts veröffentlicht.

## Dojotraining: fünf getrennte Lernwege

- Neuer Standardmodus: Plus (Sonne), Minus (Mond), Mal (Berge), Geteilt (Wasser), Gemischt (Laternen). Der bisherige Duellmodus bleibt unverändert erreichbar; ein eigener Turnierablauf ist noch nicht enthalten.
- Jedes Dojo besitzt einen eigenen lokal gespeicherten Gürtel: Weiß → Gelb → Orange → Grün → Blau → Violett → Braun → Rot → Schwarz. Nur Weiß ist anfangs auswählbar. Erst bei 100 % Lernfortschritt ist die Prüfung verfügbar. Jede bestandene Prüfung (mindestens 8 von 10 richtig) bestätigt diese Stufe und schaltet genau die nächste Farbe frei; zunächst also Weiß bestehen, danach Gelb wählen. Kein Gürtelverlust bei Fehlern.
- Üben ist auf bereits bestandenen Stufen und der nächsten freigeschalteten Stufe möglich, überspringt aber keine Prüfung. Gesperrte Farben sind weder auswählbar noch zum Üben startbar. Training und Prüfungen haben kein Zeitlimit. Antworten bleiben während der Kampfanimation gesperrt; Dojotraining startet unmittelbar; beim Fortsetzen nach einer Pause bleibt der dreisekündige Countdown erhalten, Prüfungen behalten ihre Ankündigung und Vorbereitung.
- Zahlenräume bis 20 / 100 / 1000 mit sanfter Zwischenstufung: Weiß bis 10, Gelb/Orange bis 20, Grün bis 50, Blau/Violett bis 100, Braun bis 500, Rot/Schwarz bis 1000. Die Pakete sind nach Zahlenraum und Rechenaufwand gestaffelt, inklusive Stellenübergängen; Division bleibt ganzzahlig ohne Nullteiler.
- Bei Orange, Violett und Schwarz wird in fünf von zehn Fragen ein Operand vor dem Gleichheitszeichen gesucht (`? + 7 = 12`, `18 ÷ ? = 3`); abwechselnd linker und rechter Operand. Die übrigen Fragen festigen die normalen Rechnungen. Antwortmöglichkeiten sind verschieden, liegen im Zahlenraum und enthalten genau eine Lösung.
- Ein detailliert gezeichneter, aufgehängter Sandsack ersetzt den Computergegner im Dojo. Richtige Antworten lösen eine kurze Technik oder Kombination am Sandsack aus, mit kontaktgebundenem Pendeln/Drehen und gedämpften Trefferklängen. Bei Fehlern lässt die Figur kurz Kopf und Arme sinken und kehrt in die Deckung zurück: Lösung anzeigen, kein Gegentreffer oder Rückstoß und keine Kampfklänge. Im Dojo ersetzt ein Lernfortschrittszähler die beiden Duell-Punktebalken. Trainingsblöcke (intern höchstens zehn Aufgaben) gehen ohne Menü oder neuen Countdown nahtlos ineinander über. Bei 100 % Vorbereitung folgt eine grafische Ankündigung und die Prüfung gegen einen Stickman-Gegner mit Schiedsrichter. Bestandene Prüfungen führen in eine Meister-/Stirnband-Zeremonie, kein K.-o.-Finale. Der Duellmodus verwendet 24 Bewegungen und seine Abschlusskombinationen.
- Im Dojo sind Stirnband, Bindebänder und rückseitiger Knoten einfarbig in der tatsächlich erreichten Gürtelfarbe dieses Dojos, unabhängig von der ausgewählten Übungs-/Prüfungsstufe. Im Duell-/späteren Turnierkontext besteht das Stirnband aus fünf Farbsegmenten in der festen Reihenfolge Plus, Minus, Mal, Geteilt, Gemischt. Der Hüftgürtel im Training zeigt ebenfalls den erreichten Gürtel; die ausgewählte Übungs-/Prüfungsstufe steht separat im HUD.
- Speicherung unter dem bestehenden Schlüssel `jacktools.calcu-fighter.dojos.v1` mit Datenformat Version 3: `passed` hält die höchste bestandene Prüfung (−1 = noch keine, sonst 0–8), `belts` die sichtbare Gürtelfarbe (0–8). `solved` speichert eindeutige Grundaufgaben pro Gürtel, `activity` die nächste Position und die zuletzt gestellten Aufgaben. Alte tatsächlich erarbeitete Gürtel werden übernommen; der früher automatisch vergebene weiße Einstiegsgürtel zählt nicht als bestandene Prüfung. Bestandene Gürtel werden aus anderen Tabs monoton zusammengeführt. Lernaufgaben werden innerhalb desselben Trainingsdurchlaufs vereinigt; der neuere ausdrückliche Neustart (`restarts` je Aufgabenbank) hat Vorrang vor älteren Zählerständen. Unter `jacktools.calcu-fighter.dojo-session.v1` werden Aufgabe, Antwortstand und aktuelle Trainings-/Prüfungsrunde gespeichert. Bei blockiertem Speicher gilt neuer Fortschritt nur für den laufenden Besuch; ein Toast weist darauf hin. Kein Konto, keine Übermittlung der Trainingsantworten oder Gürtel an das Backend, keine Trainingsveröffentlichung in der Duell-Bestenliste.
- Fünf eigene Kulissen und Musikstücke: Plus nutzt die vorhandenen Originalassets, vier weitere wurden neu erstellt. Musik und Geräusche bleiben getrennt einstellbar. Musik wird erst durch Spielstart geladen/gestartet und beim Pausieren angehalten. Assets/Prompts: `ASSETS.md`, `dojo-assets.json`.
- Menüs und Spielanleitung sind in Deutsch, Englisch, Spanisch und Französisch verfügbar. Desktop-Dashboard mit zwei Spalten und quadratischen Gürtelkacheln (Symbol, Farbname, Haken bzw. Schloss), ab 1100 px Bildschirmbreite größer in zwei zentrierten Reihen (5 + 4), darunter im kompakteren 3 × 3-Raster; auf kleinen Geräten gestapelt. Reduzierte Bewegung wird berücksichtigt. Die Dojo-Auswahl zeigt quadratische Bildkacheln in einem dreispaltigen Raster; darunter steht ausschließlich die Rechenart. Direkt im Bild zeigt ein kleines Abzeichen den tatsächlich erarbeiteten Gürtel als farbiges Gürtelsymbol und ausgeschriebenen Farbnamen (nicht die ausgewählte Übungsstufe). Die gewählte Kachel erhält einen leuchtenden Rahmen; der erreichte Gürtel steht direkt in der Dojo-Kachel, ohne zusätzlichen Fortschrittsbalken.

### Abnahme der Dojo-Erweiterung

- 52 Playwright-Prüfungen bestanden (Desktop und Touch-Smartphone), einschließlich der bisherigen Duell-/Veröffentlichungsabläufe und neuer Dojos, Prüfungen, Wiederladen, blockiertem Speicher, Holzfigur, fünfteiliger Farblegende und realer Audiodekodierung aller fünf Musikstücke.
- Anschließend vier erweiterte Sprach-/Layoutprüfungen bestanden: alle vier Sprachen und zusätzliche Laptop-Zwischenhöhen (801/820 px), ohne horizontalen Überlauf bzw. ohne Menüscrollen auf großen Bildschirmen.
- 35 Engine-/Bewegungs-/Ton-/Portal-Regressionsprüfungen bestanden. Dojo-Aufgaben zusätzlich für alle fünf Rechenarten und alle neun Gürtel über jeweils 60 Startwerte auf exakte Ganzzahlarithmetik, eindeutige Unbekannte, Zahlenräume und Antwortauswahl geprüft.
- Alle vier neuen Musikexporte vollständig dekodiert und im Browser gestartet/pausiert; Pegel angeglichen. Eigene Sichtprüfung von Desktop-/Mobilmenüs, Holzfigur, fünfteiliger Stirnbanddarstellung und Gürtelverleihung. Hörabnahme auf echten Geräten und pädagogische Testläufe bleiben wie oben offen.
- Keine Backend-, Datenbank- oder Umgebungsänderung für das lokale Dojotraining erforderlich.
- Produktionsbuild mit 0 Fehlern/0 Warnungen und Upload-ZIP erfolgreich. Gebauten Stand separat als statische Website geprüft: Training startet, Orange enthält `?`, alle acht neuen Bild-/Musikassets erreichbar, keine JavaScript-Laufzeitfehler. Es wurde nichts veröffentlicht und die laufende Entwicklungsinstanz auf Port 4321 nicht beendet.

### Quadratische Gürtelkacheln und Freischaltung

- Neue Stufen bleiben mit Schloss gesperrt, bis die vorherige Prüfung bestanden wurde. Weiß ist der einzige Einstieg. Üben und eine nicht bestandene Prüfung schalten nichts frei; alle früher freigeschalteten Stufen bleiben zum Üben erreichbar. Die Sperre gilt zusätzlich in Auswahl- und Startlogik, nicht nur optisch.
- 54 Desktop-/Touch-Browsertests und 36 Logik-/Regressionsprüfungen bestanden, einschließlich Weiß → Gelb → Orange, getrennter Dojos, Wiederladen, blockiertem Speicher, Migration vorhandener Gürtel und einfarbigen Dojo-/fünfteiligen Duell-Stirnbändern.

### Sandsack statt Holzfigur

- Dojotraining verwendet eine kurze Technik oder Kombination pro richtiger Antwort. Falsche Antworten zeigen die vollständige Rechnung und eine kurze enttäuschte Haltung; weder Figur noch Sandsack greifen an oder zeigen Rückstoß. Anschließend kehrt die Figur in die Deckung zurück. Die früheren Gegnerpunkte sind im Dojo durch den Lernfortschritt ersetzt.
- Sandsack und Kette schwingen kontaktgebunden nach, frieren in Pausen ein und bleiben bei reduzierter Bewegung ruhig. Ein gedämpfter Polsterton ersetzt den früheren Holzklang; Pausen/Fortsetzen wiederholen keinen Treffer. Keine Änderung an Aufgaben, Gürtelständen, Duellbewegungen oder Veröffentlichungen.
- 54 Desktop-/Touch-Browsertests und 37 Logik-/Regressionsprüfungen bestanden. Zusätzlich geprüft: genau ein Faustkontakt/Trefferklang pro richtiger Antwort, keine Kampfklänge oder veränderte Ruhepose bei Fehlern, vollständige Lösungsanzeige und unveränderte Duellabschlüsse. Sandsack auf Desktop und Smartphone visuell geprüft.


## Feste Lernpakete und Fortsetzen

- Aufgabenbanken sind deterministisch und versioniert (`learning-v1`). Plus bis 20 enthält alle 100 positiven Grundaufgaben ohne doppelte Tauschaufgaben, auf Weiß/Gelb/Orange mit 20/35/45 Aufgaben verteilt. Minus enthält 40/70/100, Mal 10/11/14 und Geteilt 15/21/30 Grundaufgaben; die Anzahl steigt in jedem einzelnen Dojo auf jeder Stufe. Die unterschiedlichen Mengen folgen der Anzahl tatsächlich vorhandener Grundaufgaben, nicht aufgeblähten Wiederholungen.
- Plus/Gemischt ab Grün: 60/80/100 und 120/150/180. Minus: 110/130/150 und 170/190/210. Mal: 20/30/40 und 50/65/80. Geteilt: 40/55/70 und 85/100/120. Größere Zahlenräume verwenden feste, über Rechenaufwand und Größenordnung verteilte Auswahlen, keine hunderttausenden Aufgaben und keine neue Zufallsauswahl nach jedem Seitenaufruf. Gemischt kombiniert die vier Rechenarten.
- Jede erstmals richtig gelöste Grundaufgabe zählt einmal. Fehler werden mit Abstand erneut angeboten; bereits gelöste Aufgaben bleiben gelöst, auch bei späteren Wiederholungsfehlern. Falls nur eine zuletzt falsch beantwortete Aufgabe offen ist, liegen nach Möglichkeit drei Wiederholungsaufgaben dazwischen. Orange/Violett/Schwarz enthalten feste Lückenvarianten derselben mathematischen Grundaufgaben.
- Training läuft in Blöcken von höchstens zehn Fragen, zum Schluss gegebenenfalls kürzer. Der Zähler zeigt erledigte Aufgaben des gesamten Gürtels, nicht nur Punkte der aktuellen Runde. Kacheln zeigen Prozentwerte/Fortschrittsringe. Erst exakt vollständig gelöste Pakete erlauben die Prüfung; gerundete Prozentwerte können die Sperre nicht umgehen. Nicht bestandene Prüfungen behalten 100 % Vorbereitung.
- Speichern synchron nach jeder Antwort, beim Start und beim Pausieren; kein Verlassen-Event als einzige Sicherung. Ein gespeicherter Zwischenstand wird beim nächsten Aufruf pausiert angeboten, nie automatisch mit Ton gestartet. Fortsetzen beginnt mit drei Sekunden Countdown bei der nächsten unbeantworteten Frage. Bereits beantwortete Treffer werden nicht erneut abgespielt. Beim Verlassen nach der letzten Prüfungsantwort bleibt die Auswertung wiederaufnehmbar und vergibt keinen Gürtel doppelt.
- Vorhandene erarbeitete Gürtel aus Version 1/2 bleiben erhalten; ihre bereits bestandenen Lernpakete gelten als abgeschlossen. Löschen der Browserdaten entfernt den lokalen Fortschritt. Kein Konto, keine Übermittlung der Lernpakete, Fortschritte oder Trainingsantworten ans Backend. Für den Duellmodus bleiben bisherige Ablauf-/Veröffentlichungsregeln unverändert.

### Abnahme der Lernpakete

- 58 Desktop-/Touch-Browserfälle geprüft: Lernfortschritt und exakte 100-%-Prüfungssperre, Wiederholungen, voneinander unabhängige Dojos, bestehende Gürtel, Verlassen während Feedback, Neuladen und Fortsetzen, abgeschlossene Prüfungsantworten vor der Verleihung, blockierter Speicher und bisherige Duell-/Veröffentlichungsabläufe. Die alte Duell-Layoutprüfung zählt jetzt sichtbare statt aller HUD-Container.
- 45 Logik-/Regressionsprüfungen bestanden, einschließlich aller 45 Banken, vollständiger 100er-Plusabdeckung, streng wachsender Paketgrößen, exakter Arithmetik, eindeutiger Aufgaben, Fortschrittszusammenführung und Snapshotvalidierung.
- Produktionsbuild mit 0 Fehlern/0 Warnungen und Upload-ZIP erfolgreich. Gebauten Stand separat als statische Website geprüft: Prüfung anfangs gesperrt, Antwort sofort gespeichert, nach Reload pausiert fortsetzbar, Countdown und nächste unbeantwortete Aufgabe korrekt, keine JavaScript-Laufzeitfehler. Nichts veröffentlicht und keine Backend-/Datenbankänderung nötig.

### Antwortflächen

- Antworten zeigen nur den Zahlenwert, ohne kleine Tastennummern und ohne Häkchen-/Kreuzsymbole. Optional vorhandene Tastaturkürzel bleiben bedienbar und als `aria-keyshortcuts` hinterlegt, ohne sichtbare Zusatzbeschriftung.
- Richtig: grünes Leuchten und ein kurzer, leiser aufsteigender Bestätigungston. Falsch: rotes Leuchten und ein leiser absteigender Rückmeldungston. Auch die rote Antwort bleibt während der Rückmeldung voll sichtbar, statt durch den deaktivierten Zustand abzudunkeln. Die Lösungserklärung bei Fehlern und getrennte Ton-/Musikschalter bleiben erhalten.
- Für Dojo und Duell auf Desktop und Touch-Smartphone geprüft; keine Änderung an Wertung oder Lernfortschritt.


## Überarbeitete Kampfbewegungen

- Kompakte Deckung mit Händen vor Kinn/Wange, angewinkelten Ellbogen unter den Schultern und ruhiger, geerdeter Grundstellung statt breit abgespreizter Arme. Eigenständige Armsegmentlängen passen zur stilisierten Figur mit großem Kopf.
- Schläge haben Vorbereitung, schnelle Ausführung, Kontakt und Rückkehr in die Deckung; die andere Hand bleibt oben. Haken und Uppercut folgen eigenen Bögen. Tritte beginnen mit angezogenem Knie, strecken dann aus und ziehen kontrolliert zurück. Die Fußausrichtung ist vom Kniegelenk entkoppelt; Gewichtswechsel und Schrittphasen ersetzen das bisherige gleichförmige Gleiten.
- Dojo: zwölf Einzeltechniken und sechs kurze Kombinationen ohne direkte Wiederholung. Hände, Füße und Kombinationen wechseln bereits ab Weiß; fortgeschrittene Dreh- und Sprungtechniken kommen später hinzu. Keine Würfe oder Gegenangriffe am Sandsack; jede Antwort wird unabhängig von der Kontaktzahl nur einmal gewertet.
- Duell: 24 Profile, darunter zwei gemeinsam animierte Wurfszenen. Griff/Balanceverlust, Drehung bzw. Fußfeger, Flug, weiche Mattenlandung und Rückkehr sind gekoppelt. Eine Wurfszene erscheint vor dem Finale, aber nicht als Eröffnungsangriff. Griff-, Bewegungs- und Mattenklang folgen der aktiven Animationszeit; keine zusätzlichen Trefferpunkte. Finale, Aufgaben, Lernfortschritt und gespeicherte Spielstände bleiben unverändert.
- Darstellung ist eine freundliche, stilisierte Spielchoreografie, kein Kampfsportunterricht. Referenzen/Herkunft stehen in `ASSETS.md`. Reduzierte Bewegung bleibt statisch; Pause hält beide Figuren und die Geräuschfolge an.


### Abwechslungsreiches Sandsacktraining

- 18 Dojo-Sequenzen: zwölf Einzeltechniken (fünf Faustschläge, Front-/Seit-/Rund-/Tiefkick, Kniestoß, Drehkick und Sprung-Frontkick) sowie sechs kurze Zweierkombinationen (Doppeljab, Jab–Cross, Cross–Haken, Jab–Kick, Körperhaken–Rundkick, Cross–Seitkick).
- Weiß bietet bereits Hände, einfache Tritte und Jab–Cross. Ab Gelb kommen Uppercut/Rückhand/Rundkick/Doppeljab dazu; Orange ergänzt Kniestoß und weitere Kombinationen, Grün Körperhaken–Rundkick, Blau Drehkick/Cross–Seitkick, Violett den gelegentlichen Sprungkick. Die Auswahl folgt dem gewählten Trainingsgürtel, ohne Aufgaben oder Fortschritt zu beeinflussen. Die ersten drei erfolgreichen Antworten jedes Blocks lösen Hand, Fuß, Kombination aus; Fehler verbrauchen keine Technik. Bis zur Ausschöpfung des verfügbaren Vorrats keine Wiederholung.
- Alle Sequenzen dauern weiterhin 1,5 Sekunden. Jeder Kontakt erzeugt genau einen Bewegungs-/Polsterklang und einen höhenabhängigen Lichtimpuls. Stärkere Fuß-/Knietreffer klingen tiefer. Mehrfachkontakte überlagern die Pendelbewegung; seitliche Treffer drehen Nähte, Lichtreflex und Zielring des Sandsacks. Kontaktposition und Annäherung werden auf die echte Sackposition abgestimmt; beim Kniestoß trifft das Knie statt des Fußes.
- Fehler: kurz gesenkter Kopf, weichere Augenbrauen, gesenkter Blick und hängende Arme, anschließend zurück in die Deckung. Kein Verlust von Gleichgewicht, Schmerz- oder Gegentreffereffekt. Reduzierte Bewegung verwendet eine statische enttäuschte Pose; der Sandsack bleibt still.
- Animation und Geräuschereignisse folgen der pausierbaren aktiven Zeit. Fortsetzen startet weiter mit drei Sekunden Countdown und wiederholt keine Kontakte. Fortschritt, Prüfungen, gespeicherte Dojorunden und der unveränderte 24er-Duelldeck bleiben erhalten.

- Abnahme dieses Ausbaus: 55 Logik-/Regressionsprüfungen, 68 Desktop-/Touch-Browsertests sowie zwölf zusätzliche Prüfungen nach der Anpassung der Erfolgs-/Technikreihenfolge bestanden. Sichtprüfung der Einzeltechniken, Kombinationen, Kniestreffer, Sandsackreaktionen und Fehlerpose; lokale Fortschritte, Prüfungen und Fortsetzen bleiben abgedeckt.


## Durchgehender Lernweg und Prüfungszeremonie

- Kein automatisches Pausen-/Ergebnismenü zwischen den internen Lernpaketen: Nach dem letzten Antwortfeedback wird unmittelbar das nächste, auf den gespeicherten Fortschritt abgestimmte Paket geladen. Fehler werden weiter mit Abstand erneut angeboten. Die Lernanzeige zeigt den gesamten Gürtel-Fortschritt; normales Pausieren/Verlassen bleibt jederzeit möglich.
- Sobald alle Aufgaben einer noch ungeprüften Stufe gelöst sind, folgt eine 2,6-sekündige grafische Prüfungsankündigung mit Gürtelfarbe und 8-von-10-Regel, danach der bekannte Drei-Sekunden-Countdown. Vollständig vorbereitete Stufen können auch direkt über den Prüfungsbutton starten. Bereits bestandene Stufen bleiben als durchgehende Wiederholung verfügbar.
- Prüfung: zehn Aufgaben ohne Zeitlimit, kein Sandsack. Spieler und Prüfungspartner verwenden den unveränderten Duell-Bewegungsdeck; richtige Antworten gewinnen einen Spielerpunkt, falsche einen Gegnerpunkt. Ein frontal zur Kamera stehender, gestreifter Schiedsrichter zeigt nach der Technik mit offener Hand auf den Gewinner; eine kleine farbige +1-Plakette bestätigt den Punkt. Kombinationen/Würfe bleiben ein Punkt pro Antwort. Dojoprüfungen werden weiterhin nicht veröffentlicht.
- Ab acht richtigen Antworten: Der Meister kommt im hellen Gi mit schwarzem Stirnband auf die Matte, der Spieler kniet sich hin, der Meister legt in einer 5,6-sekündigen Zeremonie das neue Stirnband an. Die bereits erarbeitete Farbe bleibt bis zum Anlegen sichtbar; vor der allerersten bestandenen Prüfung trägt der Spieler weder Stirnband noch Hüftgürtel, danach erscheinen sanfter Glanz, Konfetti und ein Belohnungsklang. Danach beginnt unmittelbar das Training der nächsten Stufe – ohne Ergebnis-/Pausenmenü oder zusätzlichen Countdown. Nach Schwarz geht es als Wiederholung auf Schwarz weiter. Bei nicht bestandener Prüfung bleiben Vorbereitung und bisherige Gürtel erhalten; Wiederholen ist möglich.
- Der erreichte Gürtel wird beim Beginn der Verleihung gespeichert, idempotent über die vorhandenen Fortschrittsregeln. Der rückwärtskompatible Sitzungssnapshot ergänzt optional `stage: exam-intro | judging | round-gap | ceremony`. Pause, Einstellungen und Wiederladen erhalten diese Stationen; nach Wiederladen wird niemals automatisch mit Ton gestartet. Vollständig beantwortete ältere Snapshots werden ebenfalls weitergeführt. Ein unterbrochener Meisterbesuch vergibt keinen weiteren Gürtel und überspringt keine Farbe.
- Reduzierte Bewegung: statische Schiedsrichter-/Meisterposen und fertig angelegtes Stirnband statt Bewegungen/Partikel; die grafische Ankündigung und das Prüfungsergebnis bleiben verständlich. Neue UI-Texte und Erklärung sind in DE/EN/ES/FR enthalten.

- Abnahme des durchgehenden Lernwegs: 57 Logik-/Regressionsprüfungen und 72 Desktop-/Touch-Browsertests bestanden, inklusive Weiß → Gelb, Prüfungsfehlern, blockiertem Speicher, kleinen Quer-/Hochformaten, Schiedsrichterpunkten und unterbrochener Verleihung. Die Live-Ankündigung wird nicht pro Frame neu geschrieben.


### Frontaler Schiedsrichter

- Eigenständige Frontalansicht statt einer seitlich ausgerichteten Kämpferfigur: mittige Augen/Schultern, aufrechter symmetrischer Stand, Position genau in der horizontalen Mitte hinter den Kämpfern, gestreiftes Oberteil mit Kragen und Pfeife, offene Hände statt Boxhandschuhen.
- Vom Nutzer bereitgestellte Armpositions-Referenz dient als Orientierung: erst kurz vor Brust/Taille vorbereiten, dann den Arm zum entsprechenden Kämpfer ausstrecken – tief, waagerecht oder angehoben. Spielerpunkte werden nach links, Gegnerpunkte nach rechts angezeigt. Die Varianten sind ausschließlich grafisch; jede Antwort gibt weiterhin genau einen Punkt, keine neue Zwei-/Dreipunktwertung.
- Punktplakette sitzt oberhalb der Hand und lässt die Geste frei sichtbar. Reduzierte Bewegung verwendet weiterhin eine statische Anzeige; Pause, Prüfungsablauf und Fortschritt bleiben unverändert.

- Geprüft: 58 Logik-/Regressionsprüfungen, Desktop-/Touch-Prüfungen für Frontalansicht, Stirnbänder und Verleihung. Linke/rechte Armgesten, Vorbereitung und alle drei Winkel bleiben symmetrisch und haben feste Knochenlängen.


### Klare Abfolge zwischen Prüfungsrunden

- Der Schiedsrichter steht wieder genau in der Arena-Mitte. Die Kämpfer führen ihre Technik aus und kehren vollständig auf ihre Ausgangsplätze zurück; anschließend folgt seine separate 1,2-sekündige Bewertung. Dadurch ist seine Frontalansicht beim Anzeigen des Punkts nicht von den Kämpfern verdeckt.
- Nach Ende der Geste bleiben Eingaben und Rundenankündigung für **1.000 ms aktive Spielzeit** gesperrt. Erst danach erscheint die nächste Runde direkt oberhalb seines Kopfes. Nach der letzten Runde folgt statt „Runde 11“ die Verleihung bzw. das Prüfungsergebnis.
- Zeichenposition und Canvas-Projektion teilen sich dieselbe Geometrie, auch beim Drehen/Vergrößern des Bildschirms. Die kompakte Anzeige bleibt auf kurzen Bildschirmen innerhalb der Arena. Während eines Prüfungs-Countdowns werden nur die Countdown-Zahlen eingeblendet; die Rundenkarte folgt danach über dem Schiedsrichter.
- Bewertung und Ruhepause sind eigenständige pausierbare Phasen. Der Sitzungssnapshot speichert beide rückwärtskompatibel; Wiederladen startet pausiert und wiederholt keine bereits beantwortete Frage oder Punktewertung. Die Wiederaufnahme enthält weiterhin ihren eigenen Countdown. Training und freier Duellmodus behalten ihren bisherigen Ablauf.

- Abnahme der Rundenfolge: 60 Logik-/Regressionsprüfungen und 78 Desktop-/Touch-Browsertests bestanden. Gemessen: mindestens 1.000 ms zwischen Ende der Bewertung und nächster Runde; geprüft bei Pause/Wiederladen und mit über dem Schiedsrichter verankerter Anzeige in Hoch-/Querformat und kurzen Viewports.


### Erster Gürtel und nahtloses Weiterüben

- „Ohne Gürtel“ ist ein eigener Darstellungszustand (`activeBelt: null`), kein bereits erarbeiteter weißer Gürtel. Grundlage bleibt das vorhandene `passed: -1`; gespeicherte Fortschritte und ältere Speicherformate werden nicht zurückgesetzt. Stirnband, Knoten, Bänder und Hüftmarkierung fehlen im Anfänger-Dojo, bis der Meister Weiß tatsächlich anlegt. Die fünfteilige Duell-Darstellung bleibt unverändert.
- Bei der Verleihung senkt der Spieler die Hüfte, kniet mit einem Knie auf der Matte und stellt den anderen Fuß auf. Alle Gliedmaßen behalten ihre festen Längen. Die Meisterhände folgen dem abgesenkten Kopf. Erst nach dem Anlegen steht der Spieler wieder auf; reduzierte Bewegung zeigt die ruhige Endpose.
- Der erreichte Gürtel ist weiterhin vor Beginn der Animation gespeichert. Nach der Zeremonie wird der Sitzungssnapshot unmittelbar durch die nächste Lernstufe ersetzt. Ein Neuladen bleibt pausiert; es wiederholt weder die Prüfung noch eine weitere Beförderung. Bei Schwarz folgt Wiederholung statt einer erneuten Prüfungsschleife. Nicht bestandene Prüfungen behalten ihre bisherige Wiederholungsansicht.

- Geprüft: 61 Logik-/Regressionsprüfungen und 82 Desktop-/Touch-Browsertests bestanden, einschließlich Weiß → Gelb → Orange ohne Menü, erster Verleihung im Knien, unterbrochener Zeremonie und Schwarz-Wiederholung. Build ohne Fehler; vorhandene Fortschritte bleiben erhalten.


### Gürteltraining bewusst neu beginnen

- „Üben“ aus der Auswahl und „Training neu starten“ im Pausenmenü beginnen den ausgewählten Lernzähler bei 0, auch bei bereits erarbeiteten Gürteln. Nur diese eine Aufgabenbank wird zurückgesetzt; bestandene Prüfungen, freigeschaltete Farben, Stirnband und andere Dojos/Gürtel bleiben erhalten.
- Fortsetzen, Wiederladen und der nahtlose Wechsel zwischen Aufgabenpaketen setzen nichts zurück. Nur ein Trainingsneustart setzt den Lernzähler zurück; bei einer Wiederholung der Prüfung bleibt die abgeschlossene Vorbereitung erhalten. Bereits bestandene Gürtel werden beim Üben nicht erneut als Prüfung angeboten.
- Der vorhandene Version-3-Speicher ergänzt rückwärtskompatibel `restarts`: eine monotone Startmarke je Dojo/Gürtel. Alte Speicherstände ohne Startmarke behalten ihre bisherigen Werte. Nach einem Neustart können ältere vollständig gelöste Stände den neuen Zähler nicht durch das Zusammenführen wieder auf 100 % setzen. Der laufende Versuch samt Antworten bleibt mit dem vorhandenen Sitzungssnapshot wiederaufnehmbar.

- Abnahme der Neustarts: 65 Logik-/Regressionsprüfungen und 86 Desktop-/Touch-Browsertests bestanden. Geprüft sind 0 % bei erneutem Weiß-Start, erhaltene Gürtel/andere Lernstufen, Weiterzählen über Aufgabenpakete hinweg, normale Wiederaufnahme, ausdrücklicher Trainingsneustart, Wiederladen und alte Speicherstände. Build und Upload-ZIP erfolgreich.

### Kompakte Dojo-Pause

- Während eines laufenden Dojotrainings erscheint statt des großen Auswahlmenüs nur eine transparente, zentrierte Dreiergruppe: Fortsetzen (Play), neu starten (Kreispfeil), beenden/zur Auswahl (Türpfeil). Sichtbar sind nur Icons; zugängliche Namen und Tooltips verwenden die vorhandenen DE/EN/ES/FR-Texte. Die Tasten bleiben auch auf kurzen Touch-Bildschirmen groß und ohne verschachtelten Scrollbereich erreichbar.
- Fortsetzen behält Aufgabe, Antworten, Animation und Lernstand und nutzt den bekannten Drei-Sekunden-Countdown. Trainingsneustart beginnt den Lernzähler dieser Stufe bei 0, ohne erarbeitete Gürtel zu entfernen. Das Beenden entfernt nur den aktiven Sitzungssnapshot und öffnet die vollständige Auswahl; bereits gelöste Aufgaben bleiben gespeichert. Bloßes Pausieren, Browser-Verlassen und Wiederladen erhalten dagegen weiterhin die laufende Sitzung.
- Dieselbe kompakte Pause gilt bei Prüfungen und Verleihungen: Ein Prüfungsneustart löscht nur die Prüfungsantworten, nicht die Vorbereitung. Bei einer Verleihung spielt „neu starten“ ausschließlich die Zeremonie erneut ab; der schon gespeicherte Gürtel wird nicht doppelt vergeben. Das große Duell-Pausenmenü bleibt unverändert. Einstellungen/Vollbild/Verlassen im Header bleiben verfügbar; Einstellungen aus einer bestehenden Pause starten nicht ungewollt das Spiel.

- Geprüft: 65 Logik-/Regressionsprüfungen und 92 Desktop-/Touch-Browsertests bestanden, inklusive drei zentrierten Icon-Buttons in Hoch-/Querformat (bis 320 px Breite), Fortsetzen mit Countdown, Trainings-/Prüfungsneustart, Wiederaufnahme der Verleihung, Einstellungen und Beenden mit erhaltenem Lernstand. Build und Upload-ZIP erfolgreich.

- Im normalen Dojotraining gibt es keine sichtbare Rundenkarte, auch nicht beim Starten, Fortsetzen oder Neustarten. Ein neues Training startet unmittelbar; nur beim Fortsetzen bleibt der zentrierte Countdown sichtbar. Prüfungsrunden und die bestehende Duellanzeige bleiben erhalten.


### Abwechslungsreiche Grundlagen und ausschließlich geübte Prüfungsaufgaben

- Lernplan `learning-v2`: Weiß/Gelb/Orange in Mal, Geteilt und den entsprechenden Anteilen von Gemischt verteilen Identitätsaufgaben (mal/geteilt durch eins usw.) und echte Rechnungen über das ganze Aufgabenpaket. Weiß in Mal enthält weiterhin zehn Aufgaben, jetzt fünf einfache Einseraufgaben und fünf Aufgaben aus Zweier-/Dreierzusammenhängen statt neun Einseraufgaben und einem späten Ausreißer. Zahlenräume und Aufgabenzahlen bleiben gleich. Plus/Minus und sämtliche Stufen ab Grün behalten ihre bisherigen Aufgaben/Formen.
- Prüfungserstellung im Spielfluss erfolgt über `dojoPreparedExamQuestions`: Vorbereitung muss vollständig sein, jede Aufgaben-ID muss tatsächlich gelöst sein, und Aufgabe einschließlich Rechenart, Zahlen, Ergebnis und gesuchter Position muss exakt mit der aktuellen Trainingsdefinition übereinstimmen. Andere Reihen, bloße Tauschaufgaben oder eine noch nicht trainierte Fragezeichenposition werden nicht neu erfunden. Falsche Trainingsantworten schalten die Prüfung nicht frei; Fehler kommen wie bisher später erneut.
- Die vorhandenen lokalen Schlüssel und Fortschrittsversion 3 bleiben erhalten; ein `curriculum`-Merkmal kennzeichnet den Lernplan. Die vorherigen Bankdefinitionen dienen nur der Migration: erarbeitete Gürtel bleiben erhalten; bei noch laufender Vorbereitung werden ausschließlich weiterhin identische Aufgaben/Formen angerechnet. Neu hinzugekommene oder anders gestellte Aufgaben müssen zuerst geübt werden. Ein identischer bereits gelöster Rechenschritt geht nicht verloren.
- Kompatible alte Sitzungen behalten Aufgabe, Auswahlmöglichkeiten und Antwortstand. Bei geänderten Banken wird sicher als pausiertes Training mit übernommenem passenden Lernstand fortgesetzt, nicht als alte Prüfung mit neuen, ungeübten Aufgaben. Eine bereits gespeicherte Beförderung wird nicht erneut vergeben. Beim ersten Wiederaufnehmen wird der neue Snapshot gespeichert. Duellwertung und Produktions-Veröffentlichungsschalter bleiben unverändert.

- Abnahme: 84 Logik-/Regressions-/Buildprüfungen erfolgreich; 101 Desktop-/Touch-Fälle im Gesamtlauf plus erfolgreicher Nachlauf des langen Desktop-Lernpfads (zusammen alle 102 Browserfälle). Dieser Integrationsfall überschritt unter Last sein altes 90-Sekunden-Budget; mit 150 Sekunden und unveränderten fachlichen Assertions bestand er. Dazu sieben erneute Prüfungen des ausgeblendeten Produktionsbuilds. Build ohne Fehler, Upload-ZIP weiterhin ohne veröffentlichte CalcuFighter-Seiten/Assets.

- Trainingsbeginn ohne Wartezeit: „Üben“ und „Training neu starten“ zeigen sofort die erste Aufgabe und geben die Antworten frei. Keine Start-/Los-Pieptöne. Musik und Geräusche werden weiterhin durch die bewusste Startgeste freigeschaltet. Fortsetzen, Einstellungen-Rückkehr, Prüfungen und Duelle behalten ihre bisherigen Countdowns.
