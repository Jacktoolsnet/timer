import type {Language} from './i18n';

export type PageSeo={title:string;description:string};
type GameSeo={play:PageSeo;info:PageSeo;usage:PageSeo};
type SeoCopy={home:PageSeo;racer:GameSeo;invaders:GameSeo;robby:GameSeo;doku:GameSeo};

// Separate search intents: play now, discover a game, or learn its rules.
// These are build-time strings, shared by HTML, social metadata and game schemas.
export const seoCopy:Record<Language,SeoCopy>={
 de:{
  home:{title:'Kostenlose Browsergames – ohne Download und Konto',description:'Spiele kostenlos im Browser: Neon-Rennen, 3D-Arcade-Action, 100 Roboter-Rätsel und Sudoku mit Farben. Ohne Konto, Download, Werbung oder Tracking.'},
  racer:{
   play:{title:'JackTools Racer – kostenloses 3D-Rennspiel',description:'Starte ein Neon-Rennen mit Rennwagen oder Motorrad: Endlosfahrt mit Checkpoints oder Rundkurse gegen die KI. Kostenlos im Browser, ohne Konto oder Download.'},
   info:{title:'JackTools Racer – Rennwagen, Motorrad und Spielmodi',description:'Entdecke das 3D-Rennspiel JackTools Racer: zwei Fahrzeuge, Endlosfahrten durch zehn Landschaften, Neon-Ring, Speedway und freiwillige Bestenlisten.'},
   usage:{title:'JackTools Racer – Steuerung, Rennmodi und Spielregeln',description:'So spielst du JackTools Racer: Tastatur, Touchpad und Controller, Checkpoints, Bonusstreifen, Windschatten und Rundkurse. Alle wichtigen Regeln erklärt.'},
  },
  invaders:{
   play:{title:'JackInvaders – kostenloser 3D-Arcade-Shooter',description:'Sitze im Abwehrgeschütz, stoppe Alien-Wellen und nutze zerstörbare Deckung und Power-ups. Spiele JackInvaders kostenlos im Browser, ohne Konto oder Download.'},
   info:{title:'JackInvaders – Alien-Wellen, Power-ups und 3D-Cockpit',description:'Lerne JackInvaders kennen: ein 3D-Arcade-Shooter aus Cockpitsicht mit verschiedenen Gegnerrollen, besonderen Wellen, Power-ups und globaler Bestenliste.'},
   usage:{title:'JackInvaders – Steuerung, Gegner und Power-ups erklärt',description:'Die Spielanleitung für JackInvaders: bewegen, feuern, gegnerische Schüsse abfangen, Deckung nutzen und Power-ups sammeln. Mit Tastatur oder Touch spielen.'},
  },
  robby:{
   play:{title:'Robby Quest – Roboter-Rätsel mit 100 Leveln',description:'Hilf Robby durch 100 knifflige Werkstätten: sammle Energiezellen, verschiebe Kisten und löse Rätsel mit Portalen, Lasertoren und Förderbändern. Ohne Download.'},
   info:{title:'JackTools Robby Quest – 100 Level voller Roboter-Rätsel',description:'Entdecke Robby Quest: 100 handgebaute Level in zehn Kapiteln mit Energiezellen, fallenden Kugeln, Bomben, Schaltern, Transportern und autonomen Mährobotern.'},
   usage:{title:'Robby Quest – Spielanleitung und Rätselmechaniken',description:'So steuerst du Robby und nutzt Kisten, Druckplatten, Bomben, Transporter, Förderbänder, Magnetfelder und Lasertore. Die Regeln des Roboter-Rätselspiels.'},
  },
  doku:{
   play:{title:'JackDoku – kostenloses Sudoku mit Farben und Symbolen',description:'Spiele Sudoku mit Zahlen, Symbolen oder Farben. Drei Schwierigkeitsgrade, tägliches Rätsel und logische Hinweise. Kostenlos, ohne Konto, Werbung oder Download.'},
   info:{title:'JackDoku – Farben-Sudoku, Tagesaufgabe und Spielvarianten',description:'Entdecke JackDoku: klassisches 9×9-Sudoku mit Zahlen, Symbolen oder Farben, wählbaren Steinen und Hintergründen, Tagesaufgabe und freiwilliger Bestenliste.'},
   usage:{title:'JackDoku – Sudoku-Regeln, Notizen und Hinweise erklärt',description:'Lerne die Regeln und Steuerung von JackDoku: Werte setzen, Notizen nutzen, Einträge prüfen und logische Hinweise verstehen. Für freie Spiele und Tagesaufgaben.'},
  },
 },
 en:{
  home:{title:'Free browser games – no downloads or account',description:'Play free browser games: neon racing, 3D arcade action, 100 robot puzzles and Sudoku with colours. No account, downloads, advertising or tracking.'},
  racer:{
   play:{title:'JackTools Racer – free 3D racing game in your browser',description:'Race a futuristic car or motorcycle on endless checkpoint roads or circuits against AI rivals. Play JackTools Racer free in your browser, without an account.'},
   info:{title:'JackTools Racer – cars, motorcycles and racing modes',description:'Discover JackTools Racer: two vehicles, endless roads through ten landscapes, the Neon Ring, a banked Speedway and optional global leaderboards.'},
   usage:{title:'JackTools Racer – controls, racing modes and rules',description:'Learn JackTools Racer controls for keyboard, touchpad and controller, plus checkpoints, bonus pads, slipstream and circuit racing. Read the playing guide.'},
  },
  invaders:{
   play:{title:'JackInvaders – free 3D arcade shooter in your browser',description:'Sit in a defence turret, stop alien waves and use destructible cover and power-ups. Play JackInvaders free in your browser, with no account or download.'},
   info:{title:'JackInvaders – alien waves, power-ups and a 3D cockpit',description:'Discover JackInvaders: a cockpit-view 3D arcade shooter with distinct enemy roles, special formations, rare power-ups and an optional global leaderboard.'},
   usage:{title:'JackInvaders – controls, enemies and power-ups explained',description:'Learn how to move, fire, intercept enemy shots, use asteroid cover and collect power-ups in JackInvaders. A playing guide for keyboard and touch controls.'},
  },
  robby:{
   play:{title:'Robby Quest – free robot puzzle game with 100 levels',description:'Guide Robby through 100 tricky workshops: collect energy cells, push crates and solve puzzles with portals, laser gates and conveyor belts. No download needed.'},
   info:{title:'JackTools Robby Quest – 100 levels of robot puzzles',description:'Discover Robby Quest: 100 handcrafted levels in ten chapters with energy cells, falling spheres, bombs, switches, transporters and autonomous mower robots.'},
   usage:{title:'Robby Quest – playing guide and puzzle mechanics',description:'Learn to move Robby and use crates, pressure plates, bombs, transporters, conveyors, magnetic fields and laser gates. Read the robot puzzle game rules.'},
  },
  doku:{
   play:{title:'JackDoku – free Sudoku with colours and symbols',description:'Play Sudoku with numbers, symbols or colours. Three difficulty levels, a daily puzzle and logical hints. Free, with no account, ads or download needed.'},
   info:{title:'JackDoku – colour Sudoku, daily puzzles and game options',description:'Discover JackDoku: classic 9×9 Sudoku with numbers, symbols or colours, a choice of pieces and backgrounds, daily puzzles and an optional leaderboard.'},
   usage:{title:'JackDoku – Sudoku rules, notes and logical hints',description:'Learn JackDoku rules and controls: enter values, use notes, check entries and understand logical hints. A guide to free play and the shared daily puzzle.'},
  },
 },
 es:{
  home:{title:'Juegos de navegador gratis sin descargas',description:'Juega gratis en el navegador: carreras neón, acción arcade 3D, 100 puzles de robots y Sudoku con colores. Sin cuenta, descargas, publicidad ni rastreo.'},
  racer:{
   play:{title:'JackTools Racer – juego de carreras 3D gratis en línea',description:'Conduce un coche o una moto futurista en rutas infinitas con controles de paso o circuitos contra la IA. Juega gratis en el navegador, sin cuenta ni descarga.'},
   info:{title:'JackTools Racer – coches, motos y modos de carrera',description:'Descubre JackTools Racer: dos vehículos, rutas infinitas por diez paisajes, el Neon Ring, un Speedway con peraltes y clasificaciones globales opcionales.'},
   usage:{title:'JackTools Racer – controles, modos y reglas de carrera',description:'Aprende a jugar a JackTools Racer con teclado, panel táctil o mando: controles de paso, bonificaciones, rebufo y circuitos. Consulta la guía del juego.'},
  },
  invaders:{
   play:{title:'JackInvaders – juego de disparos arcade 3D gratis',description:'Defiende tu posición desde la cabina, detén oleadas alienígenas y usa coberturas destructibles y mejoras. Juega gratis en el navegador, sin cuenta ni descarga.'},
   info:{title:'JackInvaders – oleadas, mejoras y una cabina en 3D',description:'Descubre JackInvaders: acción arcade en 3D desde la cabina, enemigos con distintas funciones, formaciones especiales, mejoras y clasificación global opcional.'},
   usage:{title:'JackInvaders – controles, enemigos y mejoras explicados',description:'Aprende a moverte, disparar, interceptar proyectiles, usar los asteroides como cobertura y recoger mejoras en JackInvaders. Controles de teclado y táctiles.'},
  },
  robby:{
   play:{title:'Robby Quest – juego de puzles de robots con 100 niveles',description:'Guía a Robby por 100 talleres: recoge celdas de energía, empuja cajas y resuelve puzles con portales, barreras láser y cintas transportadoras. Sin descargas.'},
   info:{title:'JackTools Robby Quest – 100 niveles de puzles de robots',description:'Descubre Robby Quest: 100 niveles en diez capítulos con celdas de energía, esferas, bombas, interruptores, transportadores y robots cortacésped autónomos.'},
   usage:{title:'Robby Quest – guía del juego y mecánicas de los puzles',description:'Aprende a mover a Robby y usar cajas, placas de presión, bombas, transportadores, cintas, campos magnéticos y barreras láser. Consulta las reglas del juego.'},
  },
  doku:{
   play:{title:'JackDoku – Sudoku gratis con colores y símbolos',description:'Juega al Sudoku con números, símbolos o colores. Tres dificultades, reto diario y pistas lógicas. Gratis, sin cuenta, publicidad ni descargas.'},
   info:{title:'JackDoku – Sudoku de colores, reto diario y variantes',description:'Descubre JackDoku: Sudoku clásico 9×9 con números, símbolos o colores, fichas y fondos personalizables, reto diario y una clasificación global opcional.'},
   usage:{title:'JackDoku – reglas del Sudoku, notas y pistas lógicas',description:'Aprende las reglas y controles de JackDoku: introducir valores, tomar notas, comprobar entradas y entender pistas lógicas. Guía para juego libre y reto diario.'},
  },
 },
 fr:{
  home:{title:'Jeux de navigateur gratuits sans téléchargement',description:'Jouez gratuitement : courses néon, action arcade 3D, 100 puzzles de robots et Sudoku en couleurs. Sans compte, téléchargement, publicité ni suivi.'},
  racer:{
   play:{title:'JackTools Racer – jeu de course 3D gratuit en ligne',description:'Pilotez une voiture ou une moto futuriste sur des routes infinies à checkpoints ou des circuits face à l’IA. Gratuit dans le navigateur, sans téléchargement.'},
   info:{title:'JackTools Racer – voitures, motos et modes de course',description:'Découvrez JackTools Racer : deux véhicules, dix paysages en mode infini, le Neon Ring, un Speedway aux virages relevés et des classements facultatifs.'},
   usage:{title:'JackTools Racer – commandes, modes et règles de course',description:'Apprenez à jouer à JackTools Racer au clavier, au pavé tactile ou à la manette : checkpoints, bonus, aspiration et courses sur circuit. Consultez le guide.'},
  },
  invaders:{
   play:{title:'JackInvaders – jeu de tir arcade 3D gratuit en ligne',description:'Prenez place dans la tourelle, repoussez les vagues extraterrestres et utilisez abris destructibles et bonus. Gratuit dans le navigateur, sans compte.'},
   info:{title:'JackInvaders – vagues, bonus et cockpit en 3D',description:'Découvrez JackInvaders : un jeu de tir arcade 3D depuis le cockpit, avec rôles ennemis distincts, formations spéciales, bonus et classement mondial facultatif.'},
   usage:{title:'JackInvaders – commandes, ennemis et bonus expliqués',description:'Apprenez à vous déplacer, tirer, intercepter les tirs ennemis, utiliser les astéroïdes et collecter les bonus dans JackInvaders. Au clavier ou au tactile.'},
  },
  robby:{
   play:{title:'Robby Quest – jeu de puzzles de robots avec 100 niveaux',description:'Guidez Robby dans 100 ateliers : collectez des cellules d’énergie, poussez des caisses et résolvez des puzzles avec portails, lasers et tapis. Sans téléchargement.'},
   info:{title:'JackTools Robby Quest – 100 niveaux de puzzles de robots',description:'Découvrez Robby Quest : 100 niveaux en dix chapitres avec cellules d’énergie, sphères, bombes, interrupteurs, transporteurs et robots tondeuses autonomes.'},
   usage:{title:'Robby Quest – guide du jeu et mécanismes des puzzles',description:'Apprenez à diriger Robby et à utiliser caisses, plaques de pression, bombes, transporteurs, tapis, champs magnétiques et barrières laser. Les règles du jeu.'},
  },
  doku:{
   play:{title:'JackDoku – Sudoku gratuit avec couleurs et symboles',description:'Jouez au Sudoku avec chiffres, symboles ou couleurs. Trois difficultés, défi quotidien et indices logiques. Gratuit, sans compte, publicité ni téléchargement.'},
   info:{title:'JackDoku – Sudoku en couleurs, défi quotidien et variantes',description:'Découvrez JackDoku : Sudoku classique 9×9 avec chiffres, symboles ou couleurs, choix de pièces et de décors, défi quotidien et classement facultatif.'},
   usage:{title:'JackDoku – règles du Sudoku, notes et indices logiques',description:'Découvrez les règles et commandes de JackDoku : saisir des valeurs, prendre des notes, vérifier la grille et comprendre les indices. Jeu libre et défi quotidien.'},
  },
 },
};

const gameRoutes={'jacktools-racer':'racer','jackinvaders':'invaders','jacktools-robby-quest':'robby','jackdoku':'doku'} as const;
export function pageSeo(lang:Language,route:string):PageSeo|undefined{
 if(!route)return seoCopy[lang].home;
 for(const [prefix,key] of Object.entries(gameRoutes)){
  const kind=route===prefix?'play':route===prefix+'-info'?'info':route===prefix+'-usage'?'usage':null;
  if(kind)return seoCopy[lang][key][kind];
 }
 return undefined;
}

/** Visible copy, not a keyword-only paragraph hidden from players. */
export const racerOverview:Record<Language,{body:string;info:string}>={
 de:{body:'Fahre mit einem futuristischen Rennwagen oder Motorrad durch leuchtende Neon-Welten. Jage im Endlosmodus von Checkpoint zu Checkpoint oder tritt auf Neon-Ring und Speedway gegen sieben Computergegner an.',info:'JackTools Racer ist ein kostenloses 3D-Rennspiel im Browser. Wähle dein Fahrzeug und deinen Modus: Endlosfahrten verbinden zehn wechselnde Landschaften mit Checkpoints und Bonusstreifen. Auf dem Neon-Ring und dem überhöhten Speedway entscheidet dagegen die Reihenfolge im Ziel. Spiele mit Tastatur, Touchpad oder Controller – ohne Download und ohne Konto.'},
 en:{body:'Race a futuristic car or motorcycle through glowing neon worlds. Chase checkpoints on endless roads or compete against seven AI rivals on the Neon Ring and Speedway.',info:'JackTools Racer is a free 3D browser racing game. Choose your vehicle and mode: endless runs link ten changing landscapes with checkpoints and bonus pads. On the Neon Ring and banked Speedway, finishing order decides the winner instead. Play with keyboard, touchpad or controller, without a download or account.'},
 es:{body:'Conduce un coche o una moto futurista por mundos de neón. Persigue controles de paso en rutas infinitas o compite contra siete rivales de la IA en el Neon Ring y el Speedway.',info:'JackTools Racer es un juego de carreras 3D gratuito para el navegador. Elige vehículo y modo: las rutas infinitas combinan diez paisajes, controles de paso y bonificaciones. En el Neon Ring y el Speedway peraltado gana quien llega primero a la meta. Juega con teclado, panel táctil o mando, sin descargas ni cuenta.'},
 fr:{body:'Pilotez une voiture ou une moto futuriste dans des mondes néon. Enchaînez les checkpoints en mode infini ou affrontez sept adversaires IA sur le Neon Ring et le Speedway.',info:'JackTools Racer est un jeu de course 3D gratuit dans le navigateur. Choisissez véhicule et mode : les parcours infinis relient dix paysages avec checkpoints et bonus. Sur le Neon Ring et le Speedway aux virages relevés, l’ordre d’arrivée décide du vainqueur. Jouez au clavier, au pavé tactile ou à la manette, sans compte ni téléchargement.'},
};
