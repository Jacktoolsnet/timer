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

`RaceTouchpad.astro` bietet in beiden Modi und auf beiden Rundkursen eine
vergrößerte, unten mittig angeordnete Daumenfläche als Alternative zu Pfeiltasten. Horizontale Bewegung lenkt,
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
Touch-Gesten abgefangen. Die reine Pad-Eingabe benötigt keine Speicherpräferenz; die nachfolgend
beschriebene Auswahl der Steuerungsart ist davon getrennt. Vier Sprachen. Regressionen: `touchpad.test.ts` (Achsen, Diagonalen,
Totzone, analoge Zusammenführung) und `touchpad.spec.ts` (echte Touch-Ereignisse,
Mehrfinger/Abbruch sowie Fahrt und Pause mit Auto/Motorrad auf allen Strecken).

### Einheitliche rote Rück- und Bremslichter

Auto und Motorrad verwenden `REAR_LIGHT_COLOR` und dieselbe Helligkeitskurve
in `traffic-brakes.ts`: sichtbares rotes Dauerlicht (0,3), stärkeres Licht beim
Bremsen (1,1), bei starkem Bremsen zwei Pulse pro Sekunde (1,1 ↔ 0,3). Die rote
Grundbeleuchtung bleibt auch in der dunkleren Blinkphase sichtbar. Reduzierte
Bewegung ersetzt das Blinken durch gleichmäßiges Bremslicht. Die bestehende
Auswertung der tatsächlichen Verzögerung und ihre kurze Haltezeit bleiben gleich.

Die vorher cyan/weiß überstrahlende Motorrad-Heckkontur gehört jetzt zum roten
Signal und wird mit den V-Linsen synchronisiert. Beim Auto gilt dasselbe für
oberen Heckstreifen und zentrale LED-Matrix. Materialien sind pro Fahrzeug
getrennt, unbeleuchtet, ohne Tonemapping/Fog; Karosserie, Akzentlinien und die
bisherigen Render-/Flacker-Schutzmaßnahmen bleiben unverändert. Garage,
Endlosfahrt und beide Rundkurse verwenden dieselben Modelle und Signalupdates.
Regressionen: `rear-lights.test.ts` (beide Typen, alle Zustände, Instanztrennung),
`rear-lights.spec.ts` (rote Signale mit echtem HDR/Bloom in 8/30/70 m Entfernung),
aktualisierte Modell-, Motorrad-Sichtbarkeits- und Garagenprüfungen.

Die Signalradiance ist bewusst begrenzt: Zu hohe HDR-Werte würden durch die
ACES-Ausgabe Rot zu Orange/Weiß entsättigen. Der Rotanteil des gerenderten
Bremslichts wird deshalb zusätzlich mit echtem Bloom im Browser geprüft.

### Wahl zwischen Touchpad und Pfeiltasten

`RaceControlChoice.astro` bietet im Start-/Pausenmenü beider Fahrmodi eine
lokalisierte Zwei-Knopf-Auswahl. Ohne eigene Auswahl gilt unter 768 CSS-Pixeln
Breite das Touchpad, auf größeren Ansichten die Tastatur; auf Touch-Geräten mit
weniger als 500 Pixeln Höhe bleibt das Touchpad auch im Telefon-Querformat aktiv.
Eine ausdrücklich gewählte Steuerungsart wird unter
`jacktools-racer-driving-mode-v1` gespeichert, gilt auch für die anderen Strecken
und überschreibt die automatische Vorgabe. Ohne Speicher funktioniert die Wahl
weiterhin auf der geöffneten Seite. Es werden nur `keys` oder `touchpad` gespeichert.

Die Tastatur einschließlich individueller Belegung und Gamepads funktionieren
weiterhin. Im Pfeiltasten-Modus werden auf Touch-Geräten zusätzlich vier mindestens
64 × 64 CSS-Pixel große, neonformatierte Bildschirmtasten angezeigt: links die
beiden Lenktasten, rechts Gas und Bremse/Rückwärtsgang. Touch-Fähigkeit wird über
Pointer-Mediaquery und `maxTouchPoints` erkannt; Webbrowser stellen keine verlässliche
Abfrage für eine tatsächlich angeschlossene physische Tastatur bereit. Das
Touchpad kann auch auf einem Desktop ausdrücklich ausgewählt und bedient werden.

`race-driving-input.ts` verwaltet Auswahl und gemeinsame Zurücksetzung. Die
Bildschirmtasten erfassen mehrere Finger getrennt und geben dieselben vollen
Ausschläge wie die physischen Pfeiltasten ab. Loslassen, Pointer-Abbruch bzw.
Capture-Verlust, Pause, Ausblenden, Fensterwechsel, Größenänderung und Wechsel der
Steuerungsart lösen gehaltene Eingaben. Außerhalb laufender Rennen/Countdowns
werden beide Bildschirmvarianten ausgeblendet. Regressionen: `driving-mode.test.ts`,
`driving-mode.spec.ts` und die bestehenden Touchpad-Fahrtprüfungen.

Auch die beiden dünnen, oberen Motorrad-Heckstreifen (`tail-light-±1`) gehören
zum roten Signalmaterial der unteren Bremslichtlinsen. Sie behalten ihre Form,
verwenden aber nicht mehr das verstärkte magentafarbene Dekormaterial, das mit
Bloom weißlich erscheinen konnte. Das gilt für Garage und Verkehrsmodell;
die seitlichen Design-Akzente bleiben unverändert.

Die Bildschirmsteuerung folgt zusätzlich der zuletzt aktiv genutzten Eingabe:
gebundene Tastatur-Steuertasten oder ein freigegebener Controller blenden sie in
beiden Rennmodi aus. Eine Berührung der Spielfläche (bzw. ausdrückliche Auswahl
im Menü) zeigt die gewählte Variante wieder; die gespeicherte Layout-Auswahl
bleibt unverändert. Controller-Verbindung, neutrale Eingaben, gehaltene Trigger
und minimale Analogschwankungen schalten nicht ständig zurück. Beim Wechsel
werden gehaltene Bildschirm-Eingaben gelöst; Controller-Trennung gibt die
Bildschirmsteuerung wieder frei. Die aktive Eingabequelle wird nicht gespeichert.

## JackInvaders — first playable prototype (2026-12-04) — archived orbital prototype

Route `/[lang]/jackinvaders/`, catalogue entry and game-specific privacy, terms
and usage pages in DE/EN/ES/FR. Shared portal themes remain outside the canvas;
inside is the independent dark orbital cockpit. The catalogue concept image is
AI-generated art direction, not a gameplay screenshot. Original icon is SVG.

`invaders-engine.ts` is a deterministic, DOM/Three-independent fixed-step model:
station radius 15, orbital platform radius 23, persistent 100-rock protective
shell, bounded yaw/pitch, spatial waves, segment/sphere projectile collisions
and nearest-hit occlusion for both sides. Shields absorb damage before hull;
station damage is applied to six sectors and spills beyond exhausted sectors.
The platform automatically travels between sectors for six seconds; aiming
and firing are locked during transit. Combat faces outward with the station
behind the turret. Aim assist only gently follows a target within about five
degrees while firing. No auto-orbit during an active wave. Run ends on station
or turret loss; clearing waves grants small turret repairs. No leaderboard,
backend gameplay calls, game advertising, purchases or persisted scores.

`invaders-scene.ts` uses bounded materials without HDR/post-processing, pooled
lasers/enemies/particles and an explicit clear-depth cockpit pass. Rock noise
is a function of vertex position, preserving coincident vertices without cracks.
Resize redraws the last state; pagehide disposes renderer, geometry, material
and texture resources. Reduced motion skips animated orbit-camera travel and
limits particles. `invaders.ts` owns keyboard/touch controls, menus, pause on
blur/hidden/focus exit, pointer capture cleanup, local synthesized sound and
live spherical radar/sector health panels. P pauses, arrows aim, Space fires;
mobile has an independent aim pad and large hold-to-fire button. Touch aim
remains captured beyond pad bounds; optional auto-fire and aim assist are in
the pause menu. Physical driving keys hide the touch controls; touching restores.

Start confirmations are independently scoped to `jacktools-invaders-entry-v1`.
No acknowledgement of Racer documents is reused. Missing/revoked confirmations
cannot be dismissed with Escape; an explicit overview link remains available.
Complete confirmations survive reload; blocked storage falls back to this visit.
Portal deletion removes the key even when performed on another game page.
Legal pages reuse the shared print layout. No production publishing was done.

Regression coverage: `invaders.test.ts`, `invaders.spec.ts`, existing portal,
SEO and Racer suites. Tests exercise actual WebGL desktop/mobile play, required
confirmations, mechanical aim stops, projectiles, independent multi-touch,
capture cancellation, pause/resume and revocation. Screenshots are test artifacts,
not replacements for the concept illustration.

### Visual/orbit refinement (2026-12-04)

Six-second great-circle transfers now ease out of the previous gun bearing, fly
along the station horizon with a radial-up camera, and ease into the next outward
combat bearing. Quaternion interpolation prevents roll flips; reduced-motion mode
keeps its stationary target-sector view. The camera never shakes when firing.

The station has procedural plated hull/window/emissive maps, maintenance rails,
hangars and antenna beacons. Shared cratered asteroid maps and continuous deformed
geometry add detail without cracks. Swept-wing drones, mechanical gun barrels,
armored gloves/forearms, instruments, soft particle sprites and a ringed planet
refine the scene. All textures are generated locally, disposed with the renderer;
no external assets, post-processing, HDR bloom or additional dependencies.

### Countdown, cockpit and enemy arrivals (2026-12-04)

Every start/resume has a three-second local count-in with optional sound cues.
Simulation, enemy fire and held inputs remain frozen; pausing, leaving focus,
opening confirmations or hiding the tab cancels it. Resuming starts a fresh count.
The prompt is localized in EN/DE/ES/FR and the pause button stays available.

Enemy formations materialize in staggered, short warp rings, approaching from
slightly farther away. They cannot fire until their entry finishes and become
targetable only once largely visible. Reduced-motion mode reveals them in place
without rings/scaling. Normal hit/cover logic remains unchanged afterwards.

The cockpit now uses chamfered layered armor, gimbal mounts, hydraulic braces,
cables, cooling fins, hexagonal pulse emitters and detailed joystick controls.
A live, symbol-based center screen shows station/shield/hull values. Static
geometry is baked per material, independently of moving recoil assemblies, to
keep mobile draw-call counts bounded. All generated resources are disposed.

### Inhabited city station (2026-12-04)

Station radius is now 48 instead of 15 (3.2× diameter). Orbit, enemy approach,
cover, collisions, radar and camera horizon use shared radii; the player flies
above the skyline with no geometry crossing the flight path. A seeded batched
city adds hundreds of window-lit towers, rooftop strips, curved road ribbons,
56 moving civilian vehicles, biodomes, parks, sports arenas and pools. Traffic
uses simulation time and remains still when paused/counting down.

Sixteen surface guns track enemies, with at most two active at once. Green
physical support shots have a slow 5.2-second cooldown and 0.4 damage compared
with the player's 1 damage. They check station/rock/player line of sight, wait
for enemy entry, and shut down in destroyed/heavily damaged sectors. Support
kills award no personal kill count or score. Unit tests verify cover, support
limits and that an unattended station still loses; players remain essential.

City geometry is instanced or merged per material and textures are generated
locally. No downloaded city assets, network services or new dependencies.

## JackInvaders — current cockpit game (2026-12-12)

`/[lang]/jackinvaders/` now launches the approved upward-facing cockpit game.
The former `/[lang]/jackinvaders-classic/` URLs are noindex redirects preserving
language, query string and hash. The orbital simulation, city, renderer, controller,
mode selector, old concept asset and their retired tests have been removed.
Earlier orbital sections above are historical design notes, not shipped features.
The catalog, legal guide, social image and sitemap reference only the current game
in all four languages. The confirmation key remains unchanged in
`invaders-storage.ts`, so existing confirmations and portal deletion still work.
No leaderboard, score upload or new persistent gameplay data was added.

Classic uses a rail-mounted cockpit camera with an orthographic tactical inset,
one horizontal movement axis,
32 attackers in four rows, synchronized march/reverse/descent, a faster cadence
as the formation thins, column-front enemy fire, four erodible voxel shelters,
three lives with temporary hit protection, an invasion loss condition, bonus
cruisers and escalating waves. Shelters remain damaged between waves. Fire is
rate-limited and capped at three allied bolts. Segment/rectangle intersections
handle fast shots and nearest-hit cover consistently. Scores count each kill once.

Arrow keys or A/D move; hold Space to fire; P pauses. Start/resume use a visible
3-second count-in while physics and held controls are frozen. Focus/tab loss and
confirmation withdrawal pause safely. Touch uses a captured horizontal pad and
an independent large hold-fire button; keyboard input hides touch controls.

Simulation (`classic-invaders-engine.ts`) is deterministic and DOM-free. Rendering
(`classic-invaders-scene.ts`) uses shared original 3D drone geometry, instanced
cover/bolts/fragments, bounded lights/materials, no bloom or camera shake, and
reduced-motion alternatives. The scene and inputs are disposed on navigation.
The browser controller owns fixed-step timing, local synthesized sound and menus.

### Classic cockpit + tactical view (2026-12-12)

Classic gameplay is unchanged. The gunner is reclined and looks exactly along
world +Y, straight upwards. The logical X/Z reference remains horizontal, not a
sloping ramp in front of the cockpit; the main scene now distributes actors
through a volume rather than placing them on that reference plane. The camera follows only lateral movement
beneath the centre of the arena. A proper Z-axis half-turn keeps screen left/right
and the original tactical overview consistent when viewing from underneath.
`classic-invaders-view.ts` holds the explicit orientation; unit tests verify the
90-degree view, horizontal plane and equal row spacing at every rail position.
Ships, destructible cover and shots share the same continuous depth profile;
no free aim axis or gameplay/collision change is introduced.
A separate camera-space cockpit pass contains one central cannon, its articulated cradle, cooling ribs,
armour, status LEDs and luminous canopy supports. The original fitted
orthographic view is rendered into the labelled right-hand tactical inset.
All three passes share one WebGL context, with explicit viewport/scissor/depth
resetting. No postprocessing, banking or camera shake is used. Portrait adjusts
field of view and cockpit width; the inset stays clear of the touch controls.

### Volumetric cockpit battle (2026-12-12)

The main view is no longer the tactical board rendered through another camera.
`classic-invaders-space.ts` constructs a separate, genuinely three-dimensional
battle volume: close fractured asteroid cover with mineral inclusions, detailed
solid hulls with raised reactors/engine nacelles, several fleet altitude layers,
an outer rock belt, a distant planet and stars. Near rocks exhibit stronger
lateral parallax than the fleet. Four baked shared geometry/material batches per
ship keep draw calls bounded; cover and projectiles are instanced.

The camera remains exactly vertical. Ships and plasma use a continuous
presentation depth profile. The protective boulders use a separate near-rail
placement so their actual geometry, rather than a screen-space mask, blocks
sight of the fleet when the player passes underneath. The logical formation order remains readable and physics, enemy
fire, hit tests, damage, scoring and controls are unchanged. The right-hand
tactical view still renders the original board independently. Both views use
one WebGL context, explicit render/depth/scissor passes and no postprocessing.
Geometry/height/parallax tests ensure this cannot regress into a flat billboard.

The protective asteroid clusters now sit only a few metres directly over the
horizontal gunner rail, rather than at their schematic tactical-map Z position.
Their local footprint follows the destructible cover cells, but their rough
solid mass spans the canopy; the gunner can really pass underneath. Lateral
world scale is shared by the camera and main scene. GPU depth testing hides
the distant fleet behind them without manually hiding enemies or drawing masks.
A geometry-raycast regression verifies all 32 ships are occluded beneath each
of the four intact boulders, and visible in the gap between them. The cockpit
was uniformly reduced in physical scale (same screen size) to leave clearance.

### Upward depth stacks and ship undersides

The fleet now occupies eight depth columns with four altitude layers each, not
four separate rows across the cockpit image. `classicStackPoint` aligns the
layers along each column's upward sightline; consecutive layers are six metres
apart. All surviving ships remain solid rendered meshes. The closer belly
naturally depth-occludes the higher layers; destroying it exposes the next one
without rearranging the remaining stack. The tactical board still shows all rows.

Main-view ship geometry is turned over: the raised canopy/reactor faces away
from the pilot, while a solid armoured belly, service panel and recessed engine
outlets face the gunner. Ships/plasma/impact fragments share the stack depth
mapping. Raycast tests verify actual nearest-hull occlusion and exposure of the
next layer, not just a visibility flag or a painted-on perspective trick.

### Centred approach (2026-12-12)

The fleet depth stacks remain on the initial central aiming sightline at every
approach step. The previous eight-metre longitudinal offset was divided by an
increasingly short eye distance, causing ships and the reticle to drift out of
the top of the viewport. Scaling the offset by absolute eye distance preserves
the initial vertical composition while
the unchanged solid models grow naturally with perspective. Lateral marching,
depth-layer occlusion, rock cover and gameplay are unchanged. A projection/raycast
regression checks seven approach steps on desktop and portrait aspect ratios,
including increasing apparent size and visibility near the defence line.

### Reachable bonus cruiser (2026-12-12)

The bonus cruiser now uses the same depth-stack projection as plasma and the
main formation, instead of the obsolete board-like mapping that placed it near
the top edge. It crosses the existing central firing sightline behind the fleet;
intact enemies and rocks still intercept shots first. Its original spawn timing,
flight speed and 100–200 point reward are unchanged. `BONUS_Z` is shared by the
collision engine, cockpit model, hit effects and tactical map. Regression tests
check model/plasma coincidence across rail positions, approach depths and screen
aspects, plus actual single-shot interception of a moving cruiser in both directions.

### Detailed ion-defence cockpit (2026-12-12)

`classic-invaders-cockpit.ts` replaces the basic turret with a chamfered armoured
tub, bolted canopy frame, recessed consoles, guarded switches, rotary selectors,
handgrips and a single magnetic-coil ion cannon with cooling rails and an inset
energy cell. Static hardware is merged into at most eighteen material batches;
32 status lamps share one instanced draw. No camera movement or gameplay rules
were added. Portrait layout keeps telemetry above the touch controls and fits
console edges without cropping; the main battlefield camera is unchanged.

A local canvas texture shows real wave/contacts/lives and weapon recharge in
DE/EN/ES/FR. It updates at most ten times per second while idle, immediately on
state changes, and is disposed with the renderer. Selectors and capacitor lamps
track actual movement, remaining lives and cooldown, not a fictional heat penalty.
Reduced motion disables muzzle flashes, recoil and decorative blinking.

Plasma now has an opaque pale core, a depth-tested low-opacity additive halo and
two magnetic pulse rings. All three use identical pooled transforms and respect
solid rock/ship occlusion; cyan player shots and magenta hostile shots stay
visually distinct. A small muzzle flash lights only the cockpit. There is no
bloom, HDR shader or full-scene flash; the existing clear-depth render passes and
finite, bounded instance pools remain intact. Geometry, telemetry, viewport,
reduced-motion and laser-compositing regressions accompany desktop/mobile tests.

### Biomechanical invader castes (2026-12-12)

`classic-invader-models.ts` replaces the smooth generic drones with five original
shared designs: overseer, manta, crab, scarab and a bonus harvester. Their visible
undersides have interlocking carapace plates, serrated vents, slanted luminous
sensor sockets, jointed limbs, split mandibles, inset hex reactors and integrated
energy channels. The four formation castes differ in geometry as well as colour;
there are no human canopies or flat sprite replacements. Small energy surfaces
breathe gently, with steady illumination in reduced-motion mode.

Each design uses four opaque baked material batches, about 5,500–8,700 vertices,
and the original visual envelope. The convex solid belly preserves real depth
occlusion: only the lowest surviving ship in each column is visible. Camera,
projection, hitboxes, enemy speed, firing and scores are unchanged. The tactical
map and cockpit reuse the same cached geometry/materials instead of constructing
a separate detailed model per ship. Cache resources join the renderer's deduped
disposal sets, including currently inactive castes. Regression tests cover distinct
castes, cache reuse, bounded geometry, visible underside sensors, reduced motion,
original occlusion and continued bonus-target alignment with the shot path.

### Adaptive JackInvaders score (2026-12-12)

Six original D-minor space-action motifs run at 124 BPM, independently from
sound effects. A 16-bar harmonic clock and two-bar melodic crossfades keep the
bass, restrained synth hooks and one percussion section continuous. All six
motifs play before one repeats. Fewer/closer invaders, later waves and the last
life increase rhythmic density and filter brightness, not overall tempo;
wave-clear releases drums and resolves to a softer sustained chord.

The local Web Audio synth has no downloaded assets or external music requests.
A user gesture unlocks one shared context, music begins after the countdown,
and both switches default on in all four languages. Pause, hidden tabs,
confirmation withdrawal, game-over and page exit cancel queued notes; muting
music also mutes echo tails without stopping effects. A 25 ms look-ahead timer
is independent of render FPS and never catches up a background backlog. Nodes
are disconnected on completion and disposal. Unit tests cover composition,
harmonic handovers, adaptive density, suspended contexts and cleanup; browser
tests cover gesture unlock and independent effects/music lifecycle.

### Cockpit damage and defeat presentation (2026-12-13)

Life loss triggers one soft red edge-to-centre pulse, not a repeating flash or
camera shake. Two hand-drawn SVG fracture stages remain attached to the viewport
through pauses and waves, leaving the firing sightline clear. A final fracture
network and six translucent, drifting pieces mark defeat. The result menu and
ranking preview wait 1.15 seconds so they do not obscure this moment. Gameplay
and audio stop immediately; no time, score, hit count or leaderboard result is
changed by the presentation. Invasion defeats use the same final canopy break.
New missions reset the glass, pending timers and transient animations.

Reduced motion suppresses the red pulse and moving pieces and uses a short
260 ms transition with static fractures instead. Pause, hidden tabs, failed
WebGL contexts and page disposal cancel transient work safely; acknowledgement
withdrawal also prevents a queued ranking preview. SVG overlays never intercept
pointer input and do not add transparent WebGL surfaces or postprocessing.
Close-up impact particles have bounded angular size to avoid opaque cyan blobs.
Pure-model, lifecycle, projection and normal/reduced-motion desktop/mobile tests
cover these effects and their reset, alongside game/ranking regressions.

### JackInvaders enemy roles (2026-12-21)

- `invaders-roles.ts` is shared by simulation, cockpit and tactical map: scouts from wave 1, charging heavy gunners from wave 2, armoured opponents from wave 3.
- The 32-ship formation, row scores (560 points per full wave), two-hit top row from wave 3, and recently tuned formation speed remain unchanged. Roles do not add movement multipliers.
- Exposed gunners signal their attack for 0.85 seconds, then fire two slower, straight gold shots from fixed barrel columns. Killing a charging gunner cancels its attack. Existing hostile-shot caps, invulnerability and beam interception still apply.
- Role silhouettes use the existing four opaque mesh batches: scouts keep their light wings and legs, heavy gunners have broad rectangular twin weapon pods with large muzzle rings, and armoured ships have a solid tapered tower-shield body with layered side guards instead of insect limbs. Outline-only ray tests verify that these roles remain distinct without colour. Charge and broken-armour states use cached materials, not per-frame allocations or whole-screen flashes.
- The role guide is localized in all four languages and available in the menu, information page and usage guide. Published result fields and leaderboard scoring are unchanged.
- Unit coverage verifies staged introduction, telegraph timing, firing columns, pool caps, interception, one-life protection, hit counts, rendering state isolation and ordinary score awards; desktop/mobile browser tests cover role presentation and the real charged volley.

### Rare supply capsules (2026-12-21)

- At most one capsule per wave, after a seeded kill threshold from 12 to 24. A separate deterministic supply RNG preserves the existing formation / firing randomness. Only a destroyed ship releases it; armour hits do not.
- Gold twin arrows: eight combat seconds of parallel double fire, three pairs maximum, 220 ms cooldown. Each beam is counted in shot statistics. Duration refreshes rather than stacks, freezes between waves and during pauses/countdowns, and restores the normal three-shot limit on expiry.
- Blue shield: one absorbed impact, no hull damage or cracks, short 350 ms safety window against a paired volley. Never prevents invasion. Green plus: one missing life and one crack stage repaired, maximum three lives; cumulative hits are not erased. Drops prefer bonuses that can be used, avoiding repairs at full health.
- Capsules descend at a fixed 7.5 units/s and must meet the turret's swept horizontal path. They phase through cover and hostile projectiles, and expire when missed. Friendly beams now activate them immediately at any distance; intact cover still blocks those beams. Existing score awards are unchanged. Movement and catching remain possible in the short wave transition; firing does not.
- Main volume and tactical map use opaque cached 3D supply capsules: thick rear caps, open curved metal cages, luminous reactors and bevelled raised symbols. Four mesh batches per kind and a shallow, bounded rocking pose preserve legibility on phones; reduced motion holds the pose static. No transparent shells or per-frame geometry allocations. Localized status badges, remaining seconds and a small confirmation melody identify collection; shield absorption has its own sound. No extra controls, homing, full-screen flashes or postprocessing. Four-language menu/info/usage guides explain the rules.
- Leaderboards switch together in frontend/backend to `classic3d-v2`; previous rows stay stored under v1, not merged into the new rules. Result envelopes allow double-shot projectile counts and the bounded repaired-life total. No DB migration, new personal data or consent changes. Deploy both packages / restart the backend together.
- Pure tests cover rare deterministic drops, useful selection, swept catches, missed capsules, cover passage, bounded firing/expiry, absorption, repairs, invasion, wave persistence and restart; desktop/mobile browser fixtures exercise each supply through collection, pause, countdown and reset without accessing a real backend.

The lives HUD uses three fixed SVG heart slots with bevel-like facets, pink energy
colour and restrained highlights. Lost hearts remain dim outlines, keeping the
header stable. An active one-hit shield encloses only the current (rightmost
remaining) heart in a blue shield contour; it is never displayed as a fourth life.
Absorption removes the contour without losing a heart. Damage and repair update
the same slots; repairing while protected moves the contour to the current heart.
The SVGs are decorative within one localized accessible image label (four
languages). DOM updates are keyed by life count and protected slot; no new
animations, gameplay rules, result fields or backend changes are involved.

### Enemy plasma launch alignment (2026-12-21)

Hostile projectiles now retain their actual living shooter's ID, formation pose
and launch viewpoint as transient simulation metadata. Exposed-candidate selection
and final volley emission both reject dead ships. A charging gunner destroyed
before completion cannot emit a later volley, including when another ship survives.

The cockpit's stacked perspective previously displaced upper-row hulls but kept
hostile plasma at the unprojected map X, visibly detaching shots from a lone upper
invader. The volume renderer now captures the shooter's drawn muzzle (including
its short march interpolation and the gunner's two visible barrel offsets) once
per projectile. Each ray then follows a fixed straight launch-to-impact trajectory,
ending on its unchanged simulation collision column. Player movement, later
formation steps and shooter removal never re-aim or teleport an existing shot.
A launch snapshot provides a fallback if a ship dies before the first render.
Origins are bounded by the live bolt pool and clear on run reset / bolt removal.

Already-fired shots can remain in flight after their shooter dies; no new shot
is emitted by that destroyed ship. Tactical-map columns, collision/interception
rules, firing frequency, speed, score and leaderboard version remain unchanged.
Unit tests cover all rows, a single surviving upper enemy, dead/charging ships,
fixed launch snapshots, interpolated normal/heavy muzzles and straight rays that
remain independent of current player/formation poses. Desktop/mobile browser
fixtures capture the previously problematic single-invader case.

### Double-shot weapon selector (2026-12-21)

The cockpit now has a cached cyan single-barrel receiver and a wider gold-channel
twin receiver with two separate magnetic barrels and muzzle effects. A motorised
hinge folds the current weapon below the cradle before raising the other, over
0.55 simulation seconds; expiry reverses the sequence. The fixed hinge merges
into the console batches, and only one weapon module is visible at a time.
No geometry is constructed during play, and telemetry remains unobstructed in
both desktop and portrait views. The instrument identifies ION-01 / ION-02.

This is presentation only: double-shot collection/expiry and the eight combat
seconds still take effect immediately, with unchanged collision, scoring and
projectile limits. Switching never blocks input. Local recoil/muzzle flashes are
suppressed while the weapon is folding; twin mode flashes at both actual barrels.
Pauses/countdowns freeze the hinge with simulation time; run reset and clock rewind
restore the correct pose without residual animations. Reduced motion swaps weapons
instantly and retains the existing no-flash/no-recoil treatment. The four-language
power-up guide mentions the automatic module change. Unit tests cover sequence,
reverse/rewind/reset, caching, finite poses, display visibility and reduced motion;
desktop/mobile browser tests cover pickup, both weapons, pause and real expiry.

### Remote capsule collection by shooting (2026-12-21)

Friendly beams can now activate a supply capsule anywhere along its approach,
in addition to catching it on the player rail. The moving capsule and beam use
relative swept collision in the existing chronological hit queue. A successful
hit consumes that beam and the capsule, awards its existing effect immediately,
and reuses the normal collection melody/status/module switch. It adds no score.
Only one reward is possible for a twin volley or simultaneous contact/shot.
Cover and opponents still intercept earlier hits; hostile-shot interceptions
also take priority over a reward on exact ties. Hostile beams never collect or
destroy supplies. Fatal earlier events cannot award a later repair. The spare
beam of a twin volley may continue after another beam collected the capsule.
All four menu/info/usage translations explain both collection methods and cover.
Tests cover each bonus at range, moving crossings, real fired shots, blocking
obstacles, interception, one-shot consumption, one-time collection and defeat;
desktop/mobile browser tests fire the actual turret at distant capsules.

### Special formations and command encounters (2026-12-21)

Waves 1–3 remain unchanged. Every fourth wave uses a pincer: two four-column
wings march in opposite directions, closing and reopening a central corridor.
Only the outer turnaround descends. Bounds use the full virtual wings, so lost
outer ships cannot freeze or strand a remaining column. Depth-stack alignment,
column spacing and the existing capped formation cadence remain intact.

Every sixth wave takes priority over the pincer schedule. One rear armoured
invader becomes a six-hit command carrier, with a larger forked silhouette,
central armoured spine and two exposed cyan reactor wells. Either well accepts
damage; hits on the central armour consume the shot and throw gold sparks.
Lower ships and rocks still intercept shots first. The carrier uses the existing
telegraphed, slow, straight paired shot, with the same living/exposed checks and
projectile cap. Destroying a charging carrier cancels its attack.

The encounter retains 32 ships, 560 ordinary formation points and one kill for
the commander: no extra target, bonus score or leaderboard schema change.
A sixth cached opaque four-batch model is shared by cockpit and map; no runtime
geometry allocation or camera changes are introduced. The compact HUD identifies
the formation and counts remaining reactor hits. Menu, info and usage guides
explain the encounters in all four languages. Unit tests cover scheduling,
spacing/turnarounds, depleted wings, weak spots, blockers, attacks and visible
reactor geometry. Desktop/mobile browser tests cover both encounters and firing
six real turret hits into the command ship.

### Automatic wave recap and atmosphere (2026-12-21)

The automatic intermission now lasts 3.6 combat-clock seconds and shows a compact
three-column recap: points earned in that wave (including its usual clear bonus),
enemy hit rate and hostile shots intercepted. No extra confirmation or score is
introduced. Shot counts include each double-shot beam; enemy hits include armour
damage and bonus ships, but exclude rocks, supplies and deflected command armour.
Interceptions count hostile beams once, not volleys. Zero shots produce 0%.
Counters reset at formation creation; an immutable completed-wave snapshot stays
stable during the intermission, supply collection and pauses. The recap's polite
live region is updated once per summary rather than once per rendered frame.
All recap labels and accuracy tooltips are translated into four languages.

Six restrained space moods cycle through blue, violet, emerald, amber, azure and
rose. During the intermission the sky, key/rim lights, stars, distant planet and
orbital arcs crossfade toward the next palette. There is no colour discontinuity
at the next formation, no camera movement or screen flash, and enemy energy/role
colours stay unchanged. Two shared-geometry distant orbital arcs add depth outside
the firing volume. All assets/colours are cached, and reduced motion disables
animated palette transitions and orbital rotation. Simulation time freezes the
presentation while paused.

A quiet three-note ascending launch signature varies with the mood and plays once
per wave, including the first after its countdown. Pause/resume never replays it;
restart resets that marker. Existing sound mute, audio unlock and pause/disposal
cleanup apply, independently of music. Existing adaptive music still relaxes
between waves. Unit tests cover counters, summaries, blockers, resets, palettes,
transition continuity, resource reuse, reduced motion and cue bounds. Browser
tests cover automatic recap/resume/advance and one cue per wave on desktop and
mobile, including reduced motion. Leaderboard payloads and publication stay
unchanged; no new personal data is saved.

### Three additional weapon supplies (2026-12-21)

The existing one-capsule-per-wave system now also chooses rapid fire (8 combat
seconds), continuous laser (4 seconds) and split shot (8 seconds). Active bonuses
are avoided while useful alternatives exist; laser weight is .35 versus 1 for
other useful choices. Formation/enemy RNG is still independent. Timers refresh,
never stack, and freeze in menus/countdowns and between waves. Repair and shield
remain unchanged. Each type has its own colour, SVG icon, cached four-batch solid
3D relief and four-language menu/info/usage guide plus timed HUD badge.

Rapid fire lowers cooldown from .22 to .08 seconds and allows six single beams
(or the existing three twin pairs), within the existing projectile/render caps.
Split beams retain their flag after bonus expiry. A damaging hit jumps once to
the nearest living ship on either side in that formation row, applying one hit
to each. No recursion, repeat award, hit through cover or commander-armour bypass;
rocks/supplies/interceptions do not trigger it. Up to twelve brief cached 3D links
show the lateral path.

The laser replaces projectile fire while available and the fire control is held
(or auto-fire enabled). A continuous cached magenta core/halo follows the real
player column, with .12-second damage pulses independent of rapid/double/split.
It pierces normal formation layers, melts the nearest blocking cover cell first,
stops at a command carrier's non-reactor armour, and intercepts hostile beams
only along its visible segment. Releasing fire, expiry, respawn or wave completion
stops it. The miniature map shares the actual endpoint. Existing single cannon
is selected during laser priority; ordinary recoil is suppressed. A quiet energy
tone follows damage pulses and respects sound mute/pause cleanup. Other timed
bonuses continue counting down during laser priority. All paths share the normal
kill/drop logic; no extra points or capsules. Wave accuracy counts successful
original beams/pulses, not every secondary victim, so it remains at most 100%.

These materially stronger weapons use leaderboard ruleset classic3d-v3 in both
client and backend. Older v1/v2 rows remain stored separately. Plausibility checks
allow at most two fired beams per 80 ms and up to five victims per original laser
pulse (four formation layers plus bonus ship), still enforcing the existing
score, wave, life, origin and ticket bounds. This is not authoritative anti-cheat.
Deploy the updated Games AND company backend artifacts together; restart the
backend. No environment or database schema changes are required.

Tests exercise rates, caps, timer expiry/pause/reset, multi-target awards,
interception, cover, commander weak spots, bounded non-recursive branches,
weighted drops, all six 3D symbols and localized guides. Desktop/mobile browser
fixtures collect the actual supplies, fire the weapons, display countdown badges
and verify laser expiry. Backend checks include the new weapon envelope and
rejection of the previous board identifier; database integration fixtures were
updated, but require a configured test database to run.

### More forgiving shot neutralisation (2026-12-21)

Opposing projectile sweeps now accept .85 lateral units (1 for heavy plasma),
up from .4/.5, without increasing the 1.35 depth envelope. Chronological obstacle
hits and intact-rock separation still take precedence; a friendly bolt removes
only one hostile bolt. Both are consumed, with no score or enemy-accuracy bonus.
The existing interception recap counter increments once. A bounded .42-second
impact adds two expanding cyan/violet hexagonal energy rings, a small luminous
core and the existing sparks, plus a quiet two-tone discharge using sound mute
and pause cleanup. Two cached instanced batches suffice for up to sixteen
simultaneous pulses. Near-eye size is capped, and reduced motion keeps the
pulse compact/static. Simulation time freezes effects during pauses; they clear
on restart. Tests cover glancing hits, genuine misses, obstacles, chronology,
one-time consumption, expiry/caps, geometry reuse and near-camera safety;
desktop/mobile browsers exercise the previously missed .7-unit grazing hit.
