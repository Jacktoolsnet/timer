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


## JackTools Future Bike – fahrbares Fahrzeug

`jacktools-future-bike-v1.png` ist die visuelle Entwurfsreferenz mit Seiten-,
Perspektiv- und Draufsicht. Das eigentliche prozedurale 3D-Modell steht in
`src/lib/future-bike.ts`, nicht als Bildersatz oder fremdes Fahrzeug-Asset.

- Zwei hintereinander angeordnete, gerundete Reifen mit statischen Split-Speichen,
  Cyan-Felgenringen, profilierten Laufflächen und gelochten Bremsscheiben.
- Silberne, taillierte Verkleidung mit Carbon-Unterwanne, seitlichen Lufteinlässen
  und flächengebundener Magenta-Lichtsignatur.
- Geschlossene, leicht getönte Jet-Kuppel; der transparente Glasüberzug gibt den
  Blick auf den unbesetzten Sitz, die befestigten Lenker und Instrumente frei.
- Keine separate Radabdeckung: die Nase legt sich im Reifenradius nach vorne
  unten an (ca. 3 cm radialer Abstand). Spitze und Frontverkleidung gehen direkt in
  die deutlich flachere, langgezogene Glaskuppel über.
- Durchgehende Schutzwanne unter dem Glas mit geschlossenem Boden, festen
  Seitenwänden und abgedichtetem Schott hinter dem Sitz; keine sichtbare Feder.
- Ausgeformtes, spitz auslaufendes Heck mit eingelassenen dunklen Flächen und
  integrierter Lichtkante statt einer offenen Technikmulde.
- Tiefe, nach vorne gezogene Unterverkleidung mit eng an die Reifen angepassten
  Radausschnitten; der integrierte vordere Unterverkleidungs-Rücklauf folgt dem
  hinteren/unteren Reifenbogen mit 2,5 cm radialem Abstand. Die Außenkante ist mit
  der Hauptkarosserie vernäht, nicht als separates Schutzblech aufgesetzt.
  Der untere Heck-Rücklauf schmiegt sich spiegelbildlich an die vordere/untere
  Hälfte des Hinterreifens an, ebenfalls mit 2,5 cm radialem Abstand und einer
  an den breiteren Hinterreifen angepassten seitlichen Freistellung.
  Zentrale Paneele liegen mit Abstand oberhalb der Laufflächen.
- Sichtbare Gabel, Schwinge und Fußrasten; keine isolierte Fahrerfigur.
- Rote, segmentierte V-Bremsleuchte in einem geschlossenen, direkt aus dem Heck
  auslaufenden Carbongehäuse; unabhängig von den dekorativen Magenta-Konturen.
  Gedimmtes Rücklicht und helles Bremslicht nutzen die gleiche Signalabstufung
  wie die Autos. `setFutureBikeBrake()` unterstützt zusätzlich starkes Bremsen
  mit spielzeitabhängigen Impulsen und ruhigem Licht bei reduzierter Bewegung.
- „Bremslicht testen“ schaltet in der Garage zwischen Rück- und Bremslicht um
  und zeigt beim Einschalten die Heck-Dreiviertelansicht. Keine automatische
  Blinkanimation und kein dauernder Render-Loop in der Garage.
- Dieselben Dreh-/Neige- und Ansichtssteuerungen wie beim Rennwagen; die Kamera
  passt den Abstand winkelabhängig an, damit Nase und Heck auch von oben passen.

**Rennintegration:** Beide Fahrzeuge sind in `VEHICLES` auswählbar. Die bestätigte
Auswahl wird lokal gespeichert; Abbrechen der Vorschau ändert sie nicht. Ein
Fahrzeugwechsel im Rennmenü setzt den Lauf zurück und startet ihn nicht von selbst.
Das Motorrad fährt im Endlosmodus und auf beiden Rundkursen mit exakt denselben
Fahrdynamikparametern wie das Auto: Beschleunigung, Lenkstärke und Lenkansprechen
sind identisch. Nur die modellgerechten Kollisionsabmessungen unterscheiden sich. Gemeinsame
Geschwindigkeits-, Schadens-, Windschatten- und Bonusregeln bleiben bestehen.
Die Bestenlisten bleiben gemeinsame Fahrzeug-Bestenlisten je Modus/Strecke.

Die Fahreransicht nutzt das echte Motorradmodell aus der Sitzposition unter der
flachen Glaskuppel (Modell-Augenpunkt y=1,23 m, z=−0,28 m), nicht von oberhalb der
Verkleidung. Native Lenksäule und Clip-ons bleiben sichtbar. Die funktionsfähigen
Instrumente ersetzen die statischen Platzhalter in einem befestigten, konturierten
Gehäuse. Rücksichtkameras sind als kleine Displays in die innere Verkleidung
integriert; der breite Querträger und die Auto-Spiegelgehäuse entfallen. Sicht von
innen bleiben die festen Cyan-Säume und die dezent getönte Glasfläche sichtbar.
Auch im Hochformat wird das Modell nicht unter den Augenpunkt verschoben.
Kurvenkräfte erzeugen eine geschwindigkeitsabhängige, begrenzte Schräglage,
zusätzlich zur Straßenüberhöhung. Schräglagenwechsel sind geglättet und auf
1,25 rad/s begrenzt. Der Kopf folgt 80 % der Neigung, während 20 % relativ
zum Motorrad ausgeglichen werden. Bei reduzierter Bewegung beträgt die sichtbare Neigung
nur 20 %. Pause friert den Blick ein;
im Stand pendelt das Motorrad weich zurück in die aufrechte Haltung.
Gemischte Gegnerfelder verwenden dieselben Modelle und Bremslichtsignale.
Kollisionsbreiten/-längen sowie der Abstand zur Bande berücksichtigen das gewählte
Fahrzeug; die KI hält beim Spurwechsel weiterhin konservative Sicherheitsabstände.

Prüfungen: `tests/future-bike.test.ts`, `tests/future-bike.spec.ts` und
`tests/vehicle-garage.spec.ts`, `tests/race-vehicle.test.ts` und
`tests/bike-racing.spec.ts` (beide Rundkurse, Endlosfahrt und WebGL-Fallback).

Die Glaskuppel ist auch in der Motorrad-Fahreransicht wieder vorhanden. Ihre
Geometrie entspricht der Außenansicht, innen mit dezenter, unbeleuchteter Tönung
und einem einzigen Transparenzdurchgang ohne dynamische Glanzreflexe. Zwei
schmale, feste Reflexstreifen rechts/links liegen direkt auf der Kuppelfläche
und werden in stabiler Reihenfolge über der Tönung gezeichnet. Die äußere
Beschichtung bleibt in der Fahrzeugwahl und bei Gegnern unverändert erhalten.
Die an das Auto angeglichene Fahrdynamik bleibt unverändert. Die Fahrer-Neigung
ist wieder aktiviert; die Kamera folgt jetzt 80 % der Neigung.
Regression: `tests/bike-render-stability.spec.ts`.

### Stabile Bildausgabe

Beide Rennrenderer behalten das fertig gezeichnete Canvas-Bild auch nach der
Browser-Komposition (`preserveDrawingBuffer`). Das ist eine Absicherung gegen
kurzzeitig leere Zeichenflächen bei Repaints, keine Änderung der Fahrphysik.
Gleich große ResizeObserver-Meldungen dürfen den Puffer nicht neu anlegen;
echte Größenänderungen zeichnen synchron ein vollständiges Bild nach, auch
bei laufender Fahrt bzw. pausiertem Rundkurs.
Browserregression: `tests/race-frame-retention.spec.ts` (Endlosmodus, beide
Rundkurse, Desktop und Mobil; Pixelvergleich vor/nach der Browser-Komposition).

Aktueller Vergleich gegen die Bildaussetzer: `BIKE_COCKPIT_BANKING=true` in
`bike-view.ts` aktiviert wieder die geglättete Fahrer-Neigung (maximal 1,25 rad/s).
Die Kamera folgt 80 % der geglätteten Neigung; das kamera-relative Cockpit
übernimmt die restlichen 20 %, damit keine doppelte Neigung entsteht. Die an
das Auto angeglichene Fahrdynamik, Glastönung und Reflexstreifen bleiben erhalten. Bei
reduzierter Bewegung wird die sichtbare Neigung auf 20 % abgeschwächt. Der
Vergleich muss auch am zuvor betroffenen Browser erfolgen.


### Diagnose: Neigung und Bloom

Beim erneuten Aktivieren der Fahrer-Neigung wurde das Flackern im betroffenen
Browser wieder gemeldet. Die Ursache ist noch nicht bestätigt. Als nächster
isolierter Vergleich wird das Motorrad-Cockpit **nach** dem Bloom der Landschaft,
aber vor dem gemeinsamen Output-/Tonemapping-Pass gezeichnet. Dadurch kann sein
HDR-Bild nicht mehr durch den bildweiten Bloom-Filter verteilt werden. Das Auto
behält seine bisherige Reihenfolge. Neigung, Glas, Reflexstreifen, Spiegel und
Fahrdynamik bleiben erhalten; lediglich der zusätzliche Bloom-Hof der eigenen
Motorrad-Leuchtstreifen entfällt. Implementierung: `cockpit-compositing.ts`.
Regressionen prüfen die Pass-Reihenfolge/Fahrzeugwechsel sowie links/rechts
gekipptes Cockpit mit Glas und aktivem Landschafts-Bloom. Ein erfolgreicher
Headless-Test ersetzt nicht die Prüfung auf der zuvor betroffenen GPU.

Nach der Trennung vom Landschafts-Bloom meldete der Nutzer kein Flackern mehr.
Anschließend wurde das sanfte Kopfneigen wieder aktiviert (80 % Mitneigung,
20 % Ausgleich), weiterhin mit derselben zeitbasierten Glättung. Kamera und
Cockpit werden bei reduzierter Bewegung gemeinsam auf 20 % abgeschwächt;
Pause/Resize frieren beide Winkel ein. Die Bloom-Trennung bleibt erhalten.

Bei seltenem Rest-Flackern nach dem Kopfneigen folgt als weitere Absicherung ein
eigener transparenter HDR-Farb-/Tiefenpuffer für das Motorrad-Cockpit, ohne MSAA.
`BikeCockpitPass` löscht nur diesen eigenen Puffer und legt die fertige Ebene
nach dem Landschafts-Bloom darüber (vorm gemeinsamen OutputPass). So entfallen
Tiefen-Resets und erneutes Cockpit-Zeichnen im mehrfach verwendeten Welt-MSAA-
Puffer. Vormultipliziertes Alpha verhindert doppelt abgedunkeltes Glas. Größe
und Freigabe folgen dem Composer, Renderer-Zustand wird auch bei Fehlern
wiederhergestellt. Neigung, Kopfneigung und Modell bleiben unverändert. Auch
dies ist eine gezielte Absicherung, keine abschließend bewiesene Fehlerursache.

### Portal und Spielfläche

Außerhalb der Spielfläche verwenden Katalog, Spielbeschreibung, Modus- und
Streckenauswahl sowie die externe Garage die gemeinsamen Erscheinungsvariablen.
`portal.css` ergänzt die vier Stile; Illustrationen und Fahrzeugskizzen sind
inline SVGs mit live geerbten Palettenfarben (`portal-artwork.ts`). Die Geometrie
stammt weiterhin aus den freigegebenen Fahrzeugmarken. Das ursprüngliche Racer-Konzeptbild bleibt auf Nutzerwunsch auf der Übersicht
und Spielbeschreibung sowie für Social-Media-Vorschauen erhalten. Die übrigen
Illustrationen (Modi, Strecken und Fahrzeugskizzen) sind weiterhin anpassbar. Innerhalb des Spiels bleiben Overlays,
HUD, Garage und Originalmarken unverändert (`RacerBrand game`, Garage `menu`).
Regression: `portal-theme.spec.ts` (acht Paletten × zwei Helligkeiten × vier
Stile, Desktop/Mobil, unveränderte Arcade-Overlays und externe Garage),
`portal-artwork.test.ts` (unveränderte Pfadgeometrie).

### Erkennbarkeit der Motorrad-Gegner

Gegner-Motorräder erhalten über `createFutureBike({traffic:true})` eine kräftige,
ständig leuchtende cyanweiße Kontur am oberen Rand des Hecklichtgehäuses und
breitere, hellere Magenta-Schulterlinien. Die Karosserie hat eine dezente eigene
Grundhelligkeit. Die Kontur bleibt auch beim Bremsblinken konstant; das rote
Bremslicht arbeitet weiterhin unabhängig. Verwendet werden solide HDR-Materialien
und das bestehende Landschafts-Bloom, keine zusätzlichen Echtzeit-Lichtquellen
oder transparenten Halos. Garage und Fahrer-Cockpit bleiben unverändert. Die
zentrale Gegner-Fabrik nutzt das in beiden Modi und auf allen Rundkursen.
Regression: `bike-visibility.spec.ts` (Pixelvergleich zur normalen Modellansicht
von hinten bei 30/60/120 m, Desktop/Mobil) sowie `future-bike.test.ts`.

### Bildaussetzer beim engen Überholen

Nach dem Nutzerhinweis auf schwarze Gesamtbilder bei nahem Mischverkehr wurden
Nullnormalen an kollabierten Geometriespitzen gefunden (unter anderem am
Motorrad). `geometry-safety.ts` ersetzt ausschließlich ungültige Normalen durch
eine gültige benachbarte Flächennormale; Positionen, Indizes und semantische
Teilbereiche bleiben unverändert. Auch die Auto-Gegner und beide Cockpits
werden bei der Erstellung geprüft, nicht pro Frame.

Ein zusätzlicher `FiniteColorPass` liegt in beiden Rennrenderern vor dem
mehrstufigen Landschafts-Bloom. NaN/Infinity werden abgefangen, isolierte defekte
Pixel aus gültigen Nachbarn rekonstruiert und extreme HDR-Werte auf 64 begrenzt.
Normale Neonwerte (z. B. 4,5) bleiben erhalten. Die Motorrad-Cockpit-Komposition
prüft ebenfalls ihre HDR-/Alpha-Werte, einschließlich der Spiegelbilder. Keine
CPU-Pixelauslese und kein History-Puffer im Spiel; Neigung und Kopfneigung
bleiben aktiviert. Das beseitigt einen tatsächlichen numerischen Schwachpunkt
und begrenzt dessen bildweite Folgen, beweist aber nicht abschließend die
Ursache des zuvor nur auf der Nutzer-GPU beobachteten Flackerns.

Regressionen: `render-safety.test.ts` (alle Fahrzeugnormalen, unveränderte
Geometrie), `render-safety.spec.ts` (gezielte ungültige GPU-Texturwerte und enges
Überholen mit Auto/Motorrad, beiden Cockpits, Neigung, drei Gegnern, aktiven
Spiegeln und Bloom; Ausgabe-/HDR-Pixelprüfung auf Desktop und Mobil).

### Rundkurs-Ergebnisse nach dem eigenen Zieleinlauf

Der eigene Zieleinlauf beendet nur die Steuerung des Spielers. Hinter der
Zielflaggen-Ansicht fährt `stepCircuitFinishers` die übrigen Gegner mit derselben
KI, Physik und Rundenzählung weiter. Die Tabelle übernimmt tatsächliche
Zielzeiten, Abstände und schnellste Runden fortlaufend; bis dahin bleibt
„Noch im Rennen“ stehen. Es werden keine Zeiten hochgerechnet. Bereits
klassifizierte Fahrzeuge bleiben unverändert und nehmen nicht mehr am
Verkehr teil (auch nicht als Hindernis, Windschattengeber oder Spiegelwarnung).

Spielerzeit, Schäden und Kollisionszähler bleiben eingefroren; Veröffentlichen
ist schon während des Wartens möglich. Ein Neustart ersetzt das gesamte Feld,
ohne verzögerte Updates aus dem alten Lauf. Nach dem letzten Zieleinlauf stoppt
auch die Rennuhr. Countdown und Pause bleiben von dieser Nachlaufphase getrennt.
Regressionen: `circuit-finishers.test.ts` (beide Strecken, gemischte Fahrzeuge,
schrittweise echte Zeiten, unveränderliche Ergebnisse) und
`circuit-finishers.spec.ts` (echte Spielseite/Overlay, Desktop/Mobil, Neustart).

### Analoges Smartphone-Touchpad

`RaceTouchpad.astro` ersetzt die vier kleinen Fahrtasten in beiden Modi und auf
beiden Rundkursen durch dieselbe vergrößerte, unten mittig angeordnete Daumenfläche. Horizontale Bewegung lenkt,
oben gibt Gas, unten bremst bzw. aktiviert den vorhandenen Rückwärtsgang. Beide
Achsen sind unabhängig: Diagonal sind volle Lenkung und volles Gas/Bremsen
möglich. Eine kleine neutrale Mitte und eine direkte lineare Lenkkennlinie erleichtern
Korrekturen. Der volle Ausschlag ist nach höchstens 60 CSS-Pixeln erreicht –
unabhängig von der sichtbaren Padgröße. Die Fläche dient nur als Orientierung;
der Daumen darf darüber hinaus gleiten und behält dann 100 % Eingabe. Die
Daumenmarkierung folgt auch außerhalb der Fläche. Voller Ausschlag ist physikalisch
identisch zu den Pfeiltasten. Die Eingabe erfolgt analog über `Controls.steer/throttle/braking`,
nicht durch simuliertes Tastendrücken; die Fahrphysik bleibt unverändert.

Nur ein erfasster Zeiger steuert. Loslassen, Abbruch, verlorene Pointer-Capture,
Fensterwechsel, Größenänderung und Menü/Pause setzen sofort neutral zurück.
Die aktive Touch-Eingabe ersetzt den Gamepad-Analogwert; tatsächlich gedrückte
Tastaturachsen behalten ihre Priorität. Außerhalb der Spielfläche werden keine
Touch-Gesten abgefangen. Darstellung auf Geräten mit Touch-Zeiger, vier Sprachen,
keine neue Speicherpräferenz. Regressionen: `touchpad.test.ts` (Achsen, Diagonalen,
Totzone, analoge Zusammenführung) und `touchpad.spec.ts` (echte Touch-Ereignisse,
Mehrfinger/Abbruch sowie Fahrt und Pause mit Auto/Motorrad auf allen Strecken).
