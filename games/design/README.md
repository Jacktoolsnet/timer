# JackTools Future Racer – Entwurf 1

`jacktools-future-racer-v1.png` ist die freigegebene visuelle Entwurfsreferenz
(Seiten-, Vorder- und Draufsicht), kein Laufzeit-Asset und keine Fahrzeugtextur.

Die prozedurale Umsetzung liegt in `src/lib/race-car.ts` und wird in Endloslauf,
Neon Ring und JackTools Speedway gemeinsam verwendet. Erkennungsmerkmale:

- satinierte Titan-Silber-Karosserie mit breiter Kielnase und cyanfarbener Y-Signatur;
- zwei niedrige, sichelförmig geschwungene Frontflügelhälften mit gewölbtem Profil und schmal auslaufenden, leicht angehobenen Spitzen;
- steile aerodynamische Nasenstützen statt flacher Zusatz-Flaps; Cyan-Licht ausschließlich bündig entlang der Vorderkante;
- fließende Schulterverkleidungen und farbige Außenkonturen;
- seitliche Cockpitbögen ohne zentralen Sichtpfosten und ein nach hinten geneigter Überrollbügel mit echter Öffnung, dunkler Frontauflage und Cyan-Markierung;
- fließendes Heckdeck mit zentral auslaufender Rückenverkleidung vom Kopfstützenbereich bis zur Heckbrücke;
- tiefere geschwungene Heckbrücke, direkt seitlich in die hochgezogenen Schulterverkleidungen eingebunden statt über separate dünne Streben getragen;
- Lenkrad mit Nabe und geneigter Metall-Lenksäule in einer geschlossenen Carbon-Cockpitaufnahme;
- Rücklicht bündig in einer nach vorne zur Heckstruktur auslaufenden Karosserieverkleidung;
- seitliche Lichtlinien als dünne, flächengebundene Einlagen auf gemeinsam geglätteten Schulterprofilen, nicht als frei verlaufende Röhren;
- bewusst unbesetzter Sitz ohne isolierten Helm; Handschuhe nur im separaten Fahrerperspektiv-Modell;
- sichtbare Slicks mit statischen Speichen und cyanfarbenen Felgenringen;
- keine Schriftzüge, Sponsorenaufkleber oder Markenembleme.

Die Gegner unterscheiden sich durch Konturfarben; Rück-/Bremslicht und Sichtbarkeit
haben weiterhin Vorrang. Cockpit und Handschuhe sind für die Fahrerperspektive
angepasst, damit Instrumente, Spiegel und Straße erkennbar bleiben. Die vorhandenen
Kollisionsabmessungen und die Fahrphysik ändern sich nicht.

Das Modell ist bewusst geometrisch vereinfacht, keine pixelgenaue Reproduktion
des gerenderten Entwurfs. Die eigene Gestaltung ersetzt keine rechtliche Prüfung.

Prüfungen: `tests/car.test.ts` (Geometrie, Sichtlinien, Kollisionshülle),
`tests/future-racer.spec.ts` (Drei-Ansichten-Studio mit echtem Modell),
`tests/front-wing.spec.ts`, `tests/opponent-wing.spec.ts` und `tests/mirrors.spec.ts`.
