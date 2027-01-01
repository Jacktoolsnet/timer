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
