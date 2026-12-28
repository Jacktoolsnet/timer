# Robby Quest – Werkstattmaterialien, 22. Dezember 2026

## Aktuelles Titelbild: Kapitel 8, Level 76 – 28. Dezember 2026

`robby-quest-chapter8-level76.png` (1920 × 1200, PNG) ist ein echter Screenshot
von **Level 76 „Die magnetische Doppelschleuse“**, kein KI-Konzeptbild.
Games und Company verwenden identische Dateien in ihren öffentlichen Bilderordnern;
auch Spielbeschreibungen, Blog, Social- und Schema-Metadaten sind umgestellt.
Bildbeschreibungen und Blog-Bildunterschriften sind in DE/EN/ES/FR angepasst.
Die Games-Kachel zeigt das volle 8:5-Bild, ohne HUD oder untere Spielfeldzeile abzuschneiden.

Aufnahme im echten WebGL-Renderer mit Playwright/Chromium, 1920 × 1200 bei DPR 1.
Das Level wurde über die normale Reiseansicht gewählt und vor dem ersten Tick
pausiert; nur für die Aufnahme wurde das Menü ausgeblendet. Keine Änderung an
Level, Spiellogik, Beleuchtung oder Bildinhalt, keine KI-Nachbearbeitung.
Reproduzierbar mit laufendem Games-Devserver:
`node games/design/robby-quest/capture-chapter8.mjs` (Standardport 4321;
optional `ROBBY_CAPTURE_URL`). Das Skript aktualisiert beide öffentlichen Dateien.

## Vorheriger Batterie-Konzeptentwurf – 28. Dezember 2026

Der zwischenzeitliche KI-Entwurf mit Batterien bleibt als
`cover-energy-concept.png` (1585 × 992, PNG) ausschließlich hier bei den
Designmaterialien erhalten. Er wird nicht mehr auf den Websites verwendet.
Die ursprüngliche Herzen-Konzeptdatei bleibt als historische Stilreferenz erhalten.

Erstellt und bearbeitet mit dem integrierten **image_gen**-Werkzeug, ohne
CLI-/API-Fallback. Eingaben: bisheriges Cover `robby-quest-concept.png` als
Bearbeitungsziel und `exit-portal-source.png` als Portalreferenz. Alle acht Herzen
und das HUD-Herz wurden durch cyan leuchtende Batterien mit drei Ladebalken
ersetzt. Das Portal und die Pause-/Vollbildsymbole entsprechen dem aktuellen
Design. Es bleibt eine Konzeptillustration, kein Spiel-Screenshot.

Vollständiger Generierungsprompt: [cover-energy-prompt.txt](cover-energy-prompt.txt).

Erstellt mit dem integrierten **image_gen**-Werkzeug, nicht per API-/CLI-Fallback.
Stilreferenz für beide Generierungen: `public/images/robby-quest-concept.png`.
Die Bilder enthalten keine aus dem Originalspiel übernommenen Grafiken.

## Laufzeitdateien

- `public/images/robby-workshop-background.webp`: dekorative Werkstatt hinter der
  transparenten 3D-Spielfläche, ohne eingebrannte Spielobjekte oder Bedienoberfläche.
- `public/images/robby-moss.webp`: Albedo-Textur der entfernbaren Moosfelder.
  Geometrische Moospolster und eine prozedurale Bump-Textur ergänzen die Oberfläche.

Die zugehörigen unveränderten PNG-Quellen liegen hier als
`workshop-background-source.png` und `moss-source.png`. Für die Laufzeit wurden
sie mit dem bereits im Repository verwendeten Sharp/WebP-Verfahren bei Qualität
92 komprimiert; Komposition und Abmessungen blieben unverändert.

Das Spielfeld, Robby, Kugeln, Kapseln und Herzen werden weiterhin als
3D-Objekte gerendert. Das Portal verwendet eine transparente illustrierte Front
mit räumlichem Schloss und Freischaltleuchten; bei einem Ladefehler bleibt
die ursprüngliche 3D-Portalgeometrie sichtbar. Das Hintergrundbild hat keinen Einfluss auf Kollisionen.
Bei einem Textur-Ladefehler bleibt eine prozedurale Moosoberfläche verfügbar.

## Finaler Prompt – Werkstatt

Use case: stylized-concept. Asset type: actual decorative background texture for a browser game's live 3D puzzle, NOT a mockup or screenshot. Reference image defines the visual style only: overgrown futuristic workshop with warm amber lamps, ivory industrial metal, cyan energy tubes and moss/ivy. Create a landscape background plate viewed straight-on, an elaborate cozy abandoned robot energy workshop wall. CRITICAL: the entire central 78 percent width and 84 percent height must be an EMPTY recessed dark navy-blue installation bay, an unobstructed plain dark softly textured backplate, because a live rectangular 16x11 game board will be overlaid there. No puzzle tiles, NO robot, NO hearts, NO spheres, NO collectibles, NO portals, NO interface, NO writing, NO central props, no floor-perspective grid, no watermark. Fine decorative machinery concentrated in the narrow LEFT and RIGHT borders and in a shallow top and bottom margin. Left edge: intricate copper and dark steel piping, cables, glass cylindrical cyan glowing power reservoir, gauges without numbers, bracket bolts, creeping small green leaves. Right edge: softly glowing warm circular ventilation window, layered metal access panels, amber light strips, tools hanging at extreme right edge, trailing ivy. Top edge mechanical beam with plants and soft amber lighting. Bottom edge brushed metal sill, small moss patches and tiny plants. High-quality stylized 3D render with rich physically based materials, believable wear, gentle atmospheric light, tactile machined details, attractive warm-cool contrast like the reference. The central empty bay must stay dark and visually quiet, with no bright light sources there. Perfectly frontal rectangular composition, no tilt. The result should work as a background behind separately rendered animated game objects, not depict a finished gameplay scene.

## Finaler Prompt – Moos

Use case: stylized-concept. Asset type: a seamless square tiling moss albedo texture for a real 3D game material. Reference defines the lush porous green moss style ONLY. Generate a square closeup surface texture filled edge-to-edge with a dense velvety mat of small rounded moss cushions and tiny fine leafy rosettes, with deep dark green crevices and lively olive/lime upper tips. Rich tactile organic microdetail, stylized high quality 3D rendering rather than a photograph. Entire image must be moss surface, viewed straight down, uniformly detailed at a small scale; no large identifiable objects, no bare patches, no dirt, no stones, no walls, no robots, no hearts, no grid, no tile border, no UI, no lettering. Fairly uniform diffuse lighting, subtle ambient occlusion, no strong directional shadow, no hard reflections. Make the pattern tile seamlessly on all edges; repeat-friendly with no conspicuous focal point. Balanced medium-dark natural moss greens, not neon or flat bright grass, closely matching the richly textured moss block faces of the reference. This will cover small square terrain cells in a browser puzzle game.

## Energieportal – 22. Dezember 2026

Mit dem integrierten **image_gen**-Werkzeug erstellt (kein CLI-Fallback).
Unveränderte Quelle: `exit-portal-source.png`. Laufzeitdatei:
`public/images/robby-exit-portal.webp` (512 × 512, WebP Qualität 92,
Alphatransparenz erhalten). Das Portal bleibt innerhalb einer Rasterzelle.
Gesperrt: gedimmte Energiefläche und oranges Schloss; nach allen Herzen:
volle Leuchtkraft, grüner Lichtschein, Schloss entfernt. Reduzierte Bewegung
unterbindet das dezente Pulsieren. Die Ausgangsregeln bleiben unverändert.

### Finaler Prompt – Portal

Create a production game asset, stylized-concept 3D rendered sprite for JackTools Robby Quest, a friendly robot puzzle in an overgrown energy workshop. One isolated square EXIT ENERGY PORTAL on a genuinely transparent background. Exact straight-on frontal orthographic view, no isometric tilt, no ground or surrounding scene. The object occupies 90% of a square composition, full silhouette visible with a small transparent margin. A richly detailed rounded octagonal dark gunmetal and weathered warm brass frame, recessed screws, short pipes, little amber power nodes and restrained tiny moss tufts on corners. Within it a luminous emerald and turquoise swirling energy doorway with depth, gentle concentric energy ripples and a clear simple upward chevron cut from light at its center, recognizable even at 48px. The portal interior is filled with dark teal energy, NOT a transparent hole. Strong readable silhouette, polished modern family-friendly game art, physically modeled metal, beautiful selective highlights, not photoreal horror, not neon cyberpunk. No lettering, no numbers, no text, no logos, no surrounding objects, no cast shadow outside silhouette, no large glow outside frame. Single asset only, not a spritesheet.

## Gameplay-Ideen

Die bestätigten weiteren Mechaniken und Gestaltungsprinzipien sind dauerhaft in
[ROADMAP.md](ROADMAP.md) festgehalten. Druckplatten, Energietore und Kisten bilden
mit den Werkstätten 03–05 den ersten umgesetzten Erweiterungsschritt.
