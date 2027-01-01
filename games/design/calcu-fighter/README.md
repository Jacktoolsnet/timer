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
- 20 gemischte Sparring-Bewegungen: Lead Straight, Rear Cross, Hook, Uppercut, Double Jab, Jab–Cross, Body–Head, Cross–Hook, Front Kick, Side Kick, Roundhouse, Low Sweep, Spinning Back Kick, Crescent Kick, Jump Front Kick, Jump Side Kick, Tornado Kick, Duck Counter, Jab–Kick, Flying Double Kick. Normale Runden verwenden eine pro Duell gemischte Auswahl ohne Wiederholung; das Finale hat eine eigene Choreografie. Die Darstellung beeinflusst Aufgaben und Wertung nicht.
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
- Jedes Dojo besitzt einen eigenen lokal gespeicherten Gürtel: Weiß → Gelb → Orange → Grün → Blau → Violett → Braun → Rot → Schwarz. Nur Weiß ist anfangs auswählbar. Jede bestandene Prüfung (mindestens 8 von 10 richtig) bestätigt diese Stufe und schaltet genau die nächste Farbe frei; zunächst also Weiß bestehen, danach Gelb wählen. Kein Gürtelverlust bei Fehlern.
- Üben ist auf bereits bestandenen Stufen und der nächsten freigeschalteten Stufe möglich, überspringt aber keine Prüfung. Gesperrte Farben sind weder auswählbar noch zum Üben startbar. Training und Prüfungen haben kein Zeitlimit. Antworten bleiben während der Kampfanimation gesperrt; Start und Fortsetzen erhalten den dreisekündigen Countdown.
- Zahlenräume bis 20 / 100 / 1000 mit sanfter Zwischenstufung: Weiß bis 10, Gelb/Orange bis 20, Grün bis 50, Blau/Violett bis 100, Braun bis 500, Rot/Schwarz bis 1000. Addition und Subtraktion beginnen ohne Zehnerübergang bzw. mit glatten Zehnern; Division bleibt ganzzahlig ohne Nullteiler.
- Bei Orange, Violett und Schwarz wird in fünf von zehn Fragen ein Operand vor dem Gleichheitszeichen gesucht (`x + 7 = 12`, `18 ÷ x = 3`); abwechselnd linker und rechter Operand. Die übrigen Fragen festigen die normalen Rechnungen. Antwortmöglichkeiten sind verschieden, liegen im Zahlenraum und enthalten genau eine Lösung.
- Ein detailliert gezeichneter, aufgehängter Sandsack ersetzt den Computergegner im Dojo. Nur richtige Antworten lösen genau einen geraden Faustschlag (Jab oder Cross) aus, mit kurzem Nachschwingen, dezentem Zielring und einem gedämpften Sandsack-Trefferklang. Bei Fehlern bleibt die Figur in ihrer normalen Wartehaltung: Lösung anzeigen, kein Gegentreffer, keine Rückstoßanimation und kein Kampfgeräusch. Der rechte Zähler heißt deshalb „Fehler“. Nach zehn Aufgaben folgt eine Verbeugung und gegebenenfalls die Gürtelverleihung, kein K.-o.-Finale. Der Duellmodus behält alle 20 Bewegungen und seine Abschlusskombinationen.
- Im Dojo sind Stirnband, Bindebänder und rückseitiger Knoten einfarbig in der tatsächlich erreichten Gürtelfarbe dieses Dojos, unabhängig von der ausgewählten Übungs-/Prüfungsstufe. Im Duell-/späteren Turnierkontext besteht das Stirnband aus fünf Farbsegmenten in der festen Reihenfolge Plus, Minus, Mal, Geteilt, Gemischt. Der Hüftgürtel im Training zeigt ebenfalls den erreichten Gürtel; die ausgewählte Übungs-/Prüfungsstufe steht separat im HUD.
- Speicherung unter dem bestehenden Schlüssel `jacktools.calcu-fighter.dojos.v1` mit Datenformat Version 2: `passed` hält die höchste bestandene Prüfung (−1 = noch keine, sonst 0–8), `belts` die sichtbare Gürtelfarbe (0–8). Alte tatsächlich erarbeitete Gürtel werden übernommen; der früher automatisch vergebene weiße Einstiegsgürtel zählt nicht als bestandene Prüfung. Fortschritte aus anderen Tabs werden monoton zusammengeführt. Bei blockiertem Speicher gilt der neue Gürtel nur für den laufenden Besuch; ein Toast weist darauf hin. Kein Konto, keine Übermittlung der Trainingsantworten oder Gürtel an das Backend, keine Trainingsveröffentlichung in der Duell-Bestenliste.
- Fünf eigene Kulissen und Musikstücke: Plus nutzt die vorhandenen Originalassets, vier weitere wurden neu erstellt. Musik und Geräusche bleiben getrennt einstellbar. Musik wird erst durch Spielstart geladen/gestartet und beim Pausieren angehalten. Assets/Prompts: `ASSETS.md`, `dojo-assets.json`.
- Menüs und Spielanleitung sind in Deutsch, Englisch, Spanisch und Französisch verfügbar. Desktop-Dashboard mit zwei Spalten und quadratischen Gürtelkacheln (Symbol, Farbname, Haken bzw. Schloss), ab 1100 px Bildschirmbreite größer in zwei zentrierten Reihen (5 + 4), darunter im kompakteren 3 × 3-Raster; auf kleinen Geräten gestapelt. Reduzierte Bewegung wird berücksichtigt. Die Dojo-Auswahl zeigt quadratische Bildkacheln in einem dreispaltigen Raster; darunter steht ausschließlich die Rechenart. Direkt im Bild zeigt ein kleines Abzeichen den tatsächlich erarbeiteten Gürtel als farbiges Gürtelsymbol und ausgeschriebenen Farbnamen (nicht die ausgewählte Übungsstufe). Die gewählte Kachel erhält einen leuchtenden Rahmen; der erreichte Gürtel steht direkt in der Dojo-Kachel, ohne zusätzlichen Fortschrittsbalken.

### Abnahme der Dojo-Erweiterung

- 52 Playwright-Prüfungen bestanden (Desktop und Touch-Smartphone), einschließlich der bisherigen Duell-/Veröffentlichungsabläufe und neuer Dojos, Prüfungen, Wiederladen, blockiertem Speicher, Holzfigur, fünfteiliger Farblegende und realer Audiodekodierung aller fünf Musikstücke.
- Anschließend vier erweiterte Sprach-/Layoutprüfungen bestanden: alle vier Sprachen und zusätzliche Laptop-Zwischenhöhen (801/820 px), ohne horizontalen Überlauf bzw. ohne Menüscrollen auf großen Bildschirmen.
- 35 Engine-/Bewegungs-/Ton-/Portal-Regressionsprüfungen bestanden. Dojo-Aufgaben zusätzlich für alle fünf Rechenarten und alle neun Gürtel über jeweils 60 Startwerte auf exakte Ganzzahlarithmetik, eindeutige Unbekannte, Zahlenräume und Antwortauswahl geprüft.
- Alle vier neuen Musikexporte vollständig dekodiert und im Browser gestartet/pausiert; Pegel angeglichen. Eigene Sichtprüfung von Desktop-/Mobilmenüs, Holzfigur, fünfteiliger Stirnbanddarstellung und Gürtelverleihung. Hörabnahme auf echten Geräten und pädagogische Testläufe bleiben wie oben offen.
- Keine Backend-, Datenbank- oder Umgebungsänderung für das lokale Dojotraining erforderlich.
- Produktionsbuild mit 0 Fehlern/0 Warnungen und Upload-ZIP erfolgreich. Gebauten Stand separat als statische Website geprüft: Training startet, Orange enthält `x`, alle acht neuen Bild-/Musikassets erreichbar, keine JavaScript-Laufzeitfehler. Es wurde nichts veröffentlicht und die laufende Entwicklungsinstanz auf Port 4321 nicht beendet.

### Quadratische Gürtelkacheln und Freischaltung

- Neue Stufen bleiben mit Schloss gesperrt, bis die vorherige Prüfung bestanden wurde. Weiß ist der einzige Einstieg. Üben und eine nicht bestandene Prüfung schalten nichts frei; alle früher freigeschalteten Stufen bleiben zum Üben erreichbar. Die Sperre gilt zusätzlich in Auswahl- und Startlogik, nicht nur optisch.
- 54 Desktop-/Touch-Browsertests und 36 Logik-/Regressionsprüfungen bestanden, einschließlich Weiß → Gelb → Orange, getrennter Dojos, Wiederladen, blockiertem Speicher, Migration vorhandener Gürtel und einfarbigen Dojo-/fünfteiligen Duell-Stirnbändern.

### Sandsack statt Holzfigur

- Dojotraining verwendet ausschließlich einen einzelnen Jab oder Cross pro richtiger Antwort. Falsche Antworten zeigen nur die vollständige Rechnung; weder Figur noch Sandsack greifen an oder zeigen Rückstoß. Die Warteanimation bleibt erhalten. Der rechte Zähler erfasst Fehler statt Punkte für einen Gegner.
- Sandsack und Kette schwingen kontaktgebunden nach, frieren in Pausen ein und bleiben bei reduzierter Bewegung ruhig. Ein gedämpfter Polsterton ersetzt den früheren Holzklang; Pausen/Fortsetzen wiederholen keinen Treffer. Keine Änderung an Aufgaben, Gürtelständen, Duellbewegungen oder Veröffentlichungen.
- 54 Desktop-/Touch-Browsertests und 37 Logik-/Regressionsprüfungen bestanden. Zusätzlich geprüft: genau ein Faustkontakt/Trefferklang pro richtiger Antwort, keine Kampfklänge oder veränderte Ruhepose bei Fehlern, vollständige Lösungsanzeige und unveränderte Duellabschlüsse. Sandsack auf Desktop und Smartphone visuell geprüft.
