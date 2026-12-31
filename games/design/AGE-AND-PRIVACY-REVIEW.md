# Spielezugang und Veröffentlichung – Freigabecheck

Stand: 31. Dezember 2026. **Technische Änderung, keine rechtliche Freigabe.**

## Umgesetzt

- Alle vier Spiele und beide Racer-Rundkurse verlangen vor dem ersten Spielstart
  zwei separate Slide-Toggles: Kenntnisnahme der Datenschutzhinweise und Annahme
  der Nutzungsbedingungen. Kein gemeinsames Datenschutz-/Werbe-Einverständnis.
- Keine pauschale Volljährigkeitsvorgabe, kein Geburtsdatum und kein Ausweis.
- „Datenschutz & Daten“ erlaubt das Zurücknehmen. Fehlende Bestätigungen sperren
  den Start; Escape umgeht das nicht. Zurück führt zur Spielbeschreibung.
- Die Bestätigungen werden pro Spiel/Hinweisversion lokal gespeichert. Sie sind
  keine Einwilligung in zusätzliche Datenverarbeitung, optionale Speicherung oder
  Ergebnisveröffentlichung. Bei blockiertem Speicher gelten sie für den Besuch.
- Die vier früheren Alters-/Bestätigungsmarker werden ausschließlich entfernt,
  nicht in neue Bestätigungen migriert. Spielstände, lokale Bestwerte und
  getrennte Speicherentscheidungen bleiben unverändert.
- Ergebnisveröffentlichung bleibt auf ausdrücklichen Wunsch des Betreibers vom
  31.12.2026 verfügbar. Kein Lauf wird aufgrund einer alten Startbestätigung
  veröffentlicht. Robbys bereits bestehende ausdrückliche Sitzungsoption für
  weitere Level bleibt unverändert; beim Neuladen gilt wieder „Nachfragen“.
- Namenlose Ranglisten sind nicht automatisch anonyme Dienste: Verbindungsdaten,
  Prüftickets, API-Missbrauchsschutz und Hosting-Protokolle bleiben zu beachten.

## Vor öffentlicher Freigabe fachlich prüfen – noch offen

1. **Alterseinstufung und Kennzeichnung für jedes Spiel**, inklusive Racer,
   JackInvaders, Robby Quest und JackDoku: Inhalt, Intensität, Licht-/Toneffekte,
   Nutzungs- und Interaktionsrisiken. Die Pflicht nach § 5c JMStV gilt seit
   1. Juni 2026; das Entfernen der 18+-Checkbox ersetzt sie nicht.
   Es wurden bewusst keine erfundenen Einstufungen, USK-Logos, „USK 0“ oder
   uneingeschränkte Kindereignungszusagen eingetragen – auch nicht in SEO-Daten.
2. **Teilnahmebedingungen bei Minderjährigen:** Wirksamkeit und verständliche
   Darstellung prüfen; auch ein aktivierter Schalter ist keine pauschale rechtswirksame
   Zustimmung Minderjähriger zu beliebigen Vertragsbedingungen.
3. **Öffentliche Ergebnisse:** Rechtsgrundlagen für Tickets, Rangvorschau,
   Veröffentlichungen und Datenspeicherung besonders für Minderjährige prüfen.
   Wird Einwilligung für ein einem Kind direkt angebotenes Onlinedienst-Angebot
   genutzt, sind die Voraussetzungen von Art. 8 DSGVO zu beachten. Ein Satz
   „Frag deine Eltern“ oder eine selbst angeklickte Eltern-Checkbox ist kein
   überprüfter elterlicher Einwilligungsprozess. Der ist **nicht implementiert**.
   Entscheidung des Betreibers, bis zur Prüfung weiter zu veröffentlichen, ist
   keine Aussage über die rechtliche Zulässigkeit für alle Altersgruppen.
4. **Datensparsamkeit:** Technische Logs/Rate-Limit-Hashes, Löschfristen und
   Lösch-/Widerrufsverfahren mit dem tatsächlich eingesetzten Backend abgleichen.
   Erforderlichenfalls Berechtigungsprüfung serverseitig durchsetzen, nicht nur UI.
5. **Lokale Speicherung:** Bestehende freiwillige Portal-/Racer-Speicheroptionen
   bleiben separat. Funktionale JackDoku-Autosaves und Robbys Levelnummer wurden
   nicht zu neuen Einwilligungen umgebaut. Auch der lokale Bestätigungsmarker
   ist nach TDDDG und DSGVO einzuordnen. Einordnung aller Speicherzugriffe,
   inklusive kindgerechter Informationen, fachlich abgleichen.
6. **Internationale Veröffentlichung:** Vier Übersetzungen sind keine Prüfung
   sämtlicher weltweit geltender Vorschriften; tatsächliche Zielmärkte klären.

## Primärquellen

- KJM, Alterseinstufung / Kennzeichnung ab 01.06.2026:
  https://www.kjm-online.de/themen/technischer-jugendmedienschutz/alterseinstufung/
- KJM, Altersprüfung (Empfehlungen, keine pauschale Pflicht für jedes Spiel):
  https://www.kjm-online.de/themen/technischer-jugendmedienschutz/alterspruefung/
- EDSA, Leitlinien 05/2020, Abschnitt 7.1 / Art. 8:
  https://www.datenschutzkonferenz-online.de/media/dsgvo/Leitlinien%2005-2020%20zur%20Einwilligung%20gem%C3%A4%C3%9F%20Verordnung%202016-679.pdf

**Nicht als „jugendschutzrechtlich geprüft“ oder „für alle Altersgruppen freigegeben“
veröffentlichen, solange diese Prüfung fehlt.**
