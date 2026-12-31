import type {Language} from './i18n.ts';

export const ROBBY_GUIDE_TOPICS=['goal','objects','circuits','transport','hazards','barriers','magnets','mowers','bonuses','menu'] as const;
type Topic=typeof ROBBY_GUIDE_TOPICS[number];
type Section={title:string;items:string[]};
type GuideCopy={contents:string;campaign:string;campaignBody:string;controls:string;requirements:string;sections:Record<Topic,Section>};

/** Player-facing reference for the current campaign, separate from the pause menu. */
export const robbyGuideCopy:Record<Language,GuideCopy>={
 de:{
  contents:'In dieser Anleitung',campaign:'Die Werkstatt-Reise',campaignBody:'{levels} Level in {chapters} Kapiteln mit jeweils {size} Werkstätten. Alle Level sind über die Levelwahl frei erreichbar. Die ersten Kapitel führen die Mechaniken ein; spätere Werkstätten kombinieren sie zu Lieferketten und Rätseln.',controls:'Steuerung',requirements:"Zum Spielen brauchst Du JavaScript und einen Browser mit WebGL. Es gibt keine Altersabfrage. Vor dem Spielen musst Du die Datenschutzhinweise zur Kenntnis nehmen und die Nutzungsbedingungen akzeptieren. Spiel- und Datenschutzhinweise stehen vor dem Start und unter „Datenschutz & Daten“ bereit. Eltern sollten Inhalte und Hinweise gemeinsam mit Kindern ansehen. Die Anleitung selbst ist auch ohne JavaScript lesbar.",
  sections:{
   goal:{title:'Ziel und Grundregeln',items:[
    'Sammle in jeder Werkstatt alle acht Energiezellen und betrete danach den grünen Ausgang. Jede Energiezelle zählt 100 Punkte. Blumen und andere Boni sind freiwillig; verpasste Boni verhindern den Abschluss nicht.',
    'Robby bewegt sich auf einem zweidimensionalen Raster und räumt beim Betreten Moos frei. Er fällt nicht durch offene Schächte. Bewegliche Objekte folgen dagegen der Schwerkraft. Es gibt kein allgemeines Zeitlimit, aber Maschinen und Pflanzen laufen weiter, solange das Spiel nicht pausiert ist.',
    'Bereite zuerst Auffangschächte, Schiebewege und einen sicheren Rückweg vor. Räume tragendes Moos erst danach weg. Es gibt kein Rückgängigmachen; bei einem Fehler kannst Du das Level neu starten.',
   ]},
   objects:{title:'Kugeln, Kisten und schwebende Kapseln',items:[
    'Metallkugeln fallen nach unten. An einer freien Kante rollen sie zunächst ein Feld seitlich und fallen anschließend. Ruhende Kugeln lassen sich seitlich auf ein freies Feld schieben.',
    'Kisten lassen sich schieben und fallen ohne Stütze gerade nach unten; sie rollen nicht seitlich. Schiebe sie nicht direkt auf Förderbänder, sondern lass sie von oben darauf fallen. Fallende oder vom Band herangeführte Kisten können Robby zerquetschen.',
    'Cyanfarbene Kapseln steigen bei freiem Weg nach oben. Moos und Energiezellen können schwere Objekte abstützen, bis Du sie entfernst. Gehe nach dem Freilegen einer Stütze rechtzeitig zur Seite.',
   ]},
   circuits:{title:'Druckplatten, Schalter und Energietore',items:[
    'Farben und I/II/III kennzeichnen zusammengehörige Stromkreise. Alle Druckplatten eines Kreises müssen belastet sein, damit seine Tore offen bleiben. Robby, Kisten, Kugeln, Bomben und Mäher drücken Platten; schwebende Kapseln nicht.',
    'Eine Druckplatte ist keine feste Stütze: Entfernst Du das Moos darunter, kann ihre Last weiterfallen und das Tor schließt. Ein Tor schließt nicht auf Robby oder ein Objekt in seinem Durchgang.',
    'Jedes Betreten eines Schalters durch Robby oder einen Mäher schaltet einmal um. Die Stellung bleibt beim Weggehen erhalten. Je nach Zuordnung öffnet sie Tore, kehrt markierte Bänder um oder schaltet Magnete aus. Bei einem Kreis mit Schalter und Platten reicht der eingeschaltete Schalter oder die Belastung aller Platten. Bereite Lieferungen vor, bevor Du Auslöseplatten oder Schalter betätigst.',
   ]},
   transport:{title:'Förderbänder und Transportportale',items:[
    'Leuchtende Pfeile zeigen die aktuelle Bandrichtung. Alle 0,54 Sekunden transportiert ein Band Robby und schwere Fracht ein Feld. Hindernisse stoppen den Transport. Bänder tragen Lasten auch über Schächte; nach dem Verlassen gilt wieder die Schwerkraft. Steuere gegen oder verlasse das Band, um auszusteigen.',
    'Transportfelder mit gleicher Farbe und gleichem Buchstaben A/B/C gehören paarweise zusammen. Robby und Fracht können hindurchreisen. Verlasse das Ankunftsfeld, bevor Du zurückkehrst; Stehenbleiben löst keinen sofortigen Rücktransport aus.',
    'Ist das Ziel belegt, wartet der Transport, statt Objekte zu tauschen oder zu verdrängen. Räume Empfang und Landung vor der Lieferung frei. Bombenzünder laufen beim Transport weiter. Der grüne Ausgang ist kein Transportportal.',
   ]},
   hazards:{title:'Bomben und brüchige Stützen',items:[
    'Orange Bomben lassen sich schieben, fallen und rollen. Erst wenn eine Bombe nach einem Fall zur Ruhe kommt, beginnt ihr Zünder von ungefähr 2,5 Sekunden. Trifft eine fallende Bombe Robby, explodiert sie sofort. Verlasse den markierten 3×3-Bereich.',
    'Explosionen zerstören Moos, rissige Wände und nahe Objekte; weitere Bomben können Kettenreaktionen auslösen. Feste Wände, Energiezellen, Ausgang und äußere Begrenzung bleiben bestehen. Auch die festen Maschinenfelder überstehen Explosionen, ihre Fracht nicht.',
    'Sandfarbene Platten mit Rissen tragen Fracht zunächst wie Moos. Sobald Robby oder ein Mäher sie betritt, brechen sie nach 2,16 Sekunden Spielzeit. Weggehen setzt die Frist nicht zurück; schwere Fracht löst sie allein nicht aus. Bereite die Landung vor und weiche rechtzeitig aus. Robby fällt nach dem Bruch nicht in eine Grube. Explosionen brechen solche Platten sofort.',
   ]},
   barriers:{title:'Laserbarrieren und sichere Zeitfenster',items:[
    'Grün bedeutet offen, Orange warnt vor dem Schließen, Rot bedeutet gesperrt. Der normale Zyklus ist 3,24 Sekunden geschlossen und 5,4 Sekunden offen; die letzten 1,44 Sekunden warnen vor dem Schließen. Verschiedene Barrieren können versetzt laufen.',
    'Geschlossene Laser blockieren Wege und Fracht, verursachen bei bloßem Kontakt aber keinen Schaden. Robby und andere Fracht halten ein belegtes Feld offen – Kisten nicht: Eine Kiste im Feld wird beim Schließen zerstört. Plane deshalb auch den Weitertransport aus dem Laser heraus.',
    'Ein gerader Tippbefehl wartet an einem geschlossenen Laser und läuft beim Öffnen weiter. Ein neuer Tipp, Tastatureingabe oder Pause verwirft den Auftrag. Pause und Start-Countdown frieren die Rhythmen ein. Bei reduzierter Bewegung leuchten die Lampen ruhig; auch die Laserstrahlen zeigen die Sperre an.',
   ]},
   magnets:{title:'Magnete',items:[
    'Magnete ziehen nur abgestützte Metallkugeln waagrecht an, bis zu vier Felder weit, mit einem Schritt alle 0,54 Sekunden. Hindernisse und Robby unterbrechen das Feld. Schwerkraft hat Vorrang; danach folgen Magnetzug und normales seitliches Rollen. Gleich weit entfernte gegenläufige Magnete heben sich auf.',
    'Schalter I/II/III schalten das jeweils zugeordnete Magnetfeld aus und wieder ein; Druckplatten steuern es nicht. Kisten, Bomben, Kapseln und Robby sind nicht magnetisch. Schalte das Feld für die Vorbereitung aus und sichere die spätere Landung.',
   ]},
   mowers:{title:'Autonome Gartenhelfer',items:[
    'Mäher handeln alle 1,26 Sekunden, räumen Moos und wählen gelegentlich eine neue Richtung, bevorzugt zu frischem Moos. Eine Drehung braucht eine eigene Aktion; der Pfeil kündigt die nächste Fahrtrichtung an. Sie können Schalter, Druckplatten und brüchige Böden betätigen und von Bändern getragen werden.',
    'Mäher sammeln keine Energiezellen, nutzen weder Ausgang noch Transportportale und schieben keine Fracht. Robby kann sie nicht wegschieben. Durch Mähen können Stützen verschwinden: Plane ihre Wege ein. Fallende Kugeln und Kisten können sie zerdrücken, Bomben sie zerstören. Pause hält sie an; ein Neustart setzt sie zurück.',
   ]},
   bonuses:{title:'Blumen, Entdeckungen und Punkte',items:[
    'Normale Blumen geben 25 Punkte als Knospe, 100 in voller Blüte und 25 beim Verwelken. Sie öffnen nach 5,04 Sekunden, späte Blumen nach 15,12 Sekunden, blühen 25,2 Sekunden und welken danach 10,08 Sekunden. Anschließend verschwinden sie; das Moos darunter bleibt.',
    'Wachstum zählt nur aktive Spielzeit. Pause und Countdown frieren es ein. Mäher, Explosionen und Fracht können Boni ohne Punkte zerstören. Der Pflichtweg mit acht Energiezellen bleibt unabhängig von der Bonusjagd lösbar.',
    'Punkte aus abgeschlossenen Leveln werden beim Weiterspielen mitgenommen. Ein Neustart entfernt die Punkte des aktuellen Versuchs; die Wahl eines anderen Levels startet eine neue Gesamtwertung. Die Bestenliste bewertet jedes abgeschlossene Level einzeln.',
   ]},
   menu:{title:'Pause, Levelwahl und Neustart',items:[
    'Leertaste, P, Escape oder die Pausentaste halten das laufende Spiel an. Ein Wechsel zu einem anderen Tab pausiert ebenfalls. Im Pausenmenü setzt Du fort, wählst ein Level oder startest neu. Die Levelwahl startet das gewählte Level direkt mit Countdown; es muss nicht freigeschaltet werden.',
    'R öffnet während des Spiels die Neustart-Bestätigung. Die Neustarttaste im Menü und die schnelle Neustarttaste nach einem Fehlschlag beginnen dagegen sofort einen neuen Versuch. Nicht jeder Fehler wird automatisch erkannt; bei einer Sackgasse kannst Du jederzeit neu beginnen.',
    'Effekte und Musik haben getrennte Schalter. Vollbild ist verfügbar, wenn der Browser es unterstützt. Unter Datenschutz & Daten erreichst Du auch die Links zu dieser Anleitung, Nutzungsbedingungen und Datenschutzerklärung. Der Browser merkt sich die Nummer des zuletzt gestarteten Levels und wählt es beim nächsten Besuch wieder aus. Die laufende Partie wird nicht gespeichert; das Level beginnt nach dem Start neu. „Lokale Einstellungen“ löscht auch die gemerkte Levelnummer. Bei blockiertem Speicher kannst Du weiterhin spielen, die Auswahl wird dann möglicherweise nicht gemerkt.',
   ]},
  },
 },
 en:{
  contents:'In this guide',campaign:'The workshop journey',campaignBody:'{levels} levels in {chapters} chapters of {size} workshops each. Every level is freely available in the level selector. Early chapters introduce the mechanics; later workshops combine them into delivery chains and puzzles.',controls:'Controls',requirements:"Playing requires JavaScript and a browser with WebGL. There is no age declaration. Before playing, acknowledge the privacy notice and accept the terms. Game and privacy notices are available before starting and under “Privacy & data”. Parents should review content and notices with children. This guide is also readable without JavaScript.",
  sections:{
   goal:{title:'Goal and basic rules',items:[
    'Collect all eight energy cells in each workshop, then enter the green exit. Each cell gives 100 points. Flowers and other bonuses are optional; missing them never prevents completion.',
    'Robby moves on a two-dimensional grid and clears moss on entry. He does not fall down open shafts, but movable objects obey gravity. There is no overall time limit; machines and plants keep running while the game is not paused.',
    'Prepare receiving shafts, pushing routes and a safe escape first. Only then remove supporting moss. There is no undo; restart the level if a plan goes wrong.',
   ]},
   objects:{title:'Spheres, crates and floating capsules',items:[
    'Steel spheres fall down. At a free edge they roll one cell sideways before falling. Resting spheres can be pushed sideways into an empty cell.',
    'Crates can be pushed and fall straight down without support; they never roll sideways. Do not push them directly onto conveyors: drop them onto a belt from above. Falling crates and crates carried into Robby can crush him.',
    'Cyan capsules float upwards along a clear path. Moss and cells can support heavy objects until removed. Step aside promptly after clearing a support.',
   ]},
   circuits:{title:'Pressure plates, switches and energy gates',items:[
    'Colors and I/II/III identify matching circuits. Every plate of a circuit must be weighted to keep its gates open. Robby, crates, spheres, bombs and mowers press plates; floating capsules do not.',
    'A pressure plate is not solid support: removing the moss below it can drop its load and close the gate. Gates never close onto Robby or an object already inside.',
    'Each entry by Robby or a mower toggles a switch once; leaving keeps the setting. Depending on its connections, it opens gates, reverses marked belts or disables magnets. When a circuit has switches and plates, either an enabled switch or all its weighted plates can power the gates. Prepare deliveries before stepping on trigger plates or switches.',
   ]},
   transport:{title:'Conveyors and transport portals',items:[
    'Illuminated arrows show the current belt direction. Every 0.54 seconds a belt carries Robby and heavy cargo one cell; obstacles stop transport. Belts support loads over shafts; gravity resumes on leaving. Countersteer or step off to leave a belt.',
    'Pads with the same color and letter A/B/C form pairs. Robby and cargo can travel through them. Leave the arrival pad before returning; standing still never immediately sends you back.',
    'An occupied destination makes transport wait, rather than swap or displace entities. Prepare the receiver and landing before dispatch. Bomb fuses keep running during transport. The green exit is not a transport portal.',
   ]},
   hazards:{title:'Bombs and fragile supports',items:[
    'Orange bombs can be pushed, fall and roll. Only coming to rest after a fall starts the roughly 2.5-second fuse. A falling bomb hitting Robby explodes immediately. Leave the marked 3×3 area.',
    'Blasts destroy moss, cracked walls and nearby objects; other bombs can start chain reactions. Solid walls, cells, the exit and outer boundary remain intact. Fixed machine tiles also survive, but their cargo does not.',
    'Sand-colored cracked tiles initially support cargo like moss. Once Robby or a mower enters, they break after 2.16 seconds of play. Leaving never resets the timer; heavy cargo alone does not trigger it. Prepare the landing and step aside. Robby does not fall into a pit when the tile breaks. Blasts break these tiles immediately.',
   ]},
   barriers:{title:'Laser barriers and safe timing',items:[
    'Green means open, orange warns of closure, red means blocked. A normal cycle is closed for 3.24 seconds and open for 5.4 seconds, with a warning during the final 1.44 seconds. Different barriers may run out of phase.',
    'Closed lasers block routes and cargo but do not damage Robby merely on contact. Robby and other cargo hold an occupied field open; crates do not. A crate inside is destroyed when the field closes, so prepare its onward route too.',
    'A straight tap command waits at a closed laser and continues when it opens. A new tap, keyboard input or pause cancels it. Pause and the start countdown freeze the rhythm. With reduced motion, lamps stay steady; visible laser beams also indicate a blocked passage.',
   ]},
   magnets:{title:'Magnets',items:[
    'Magnets pull only supported steel spheres horizontally, up to four cells away, one step every 0.54 seconds. Obstacles and Robby interrupt the field. Gravity comes first, then magnetic pull and ordinary edge rolling. Equally distant opposing magnets cancel.',
    'Switch I/II/III disables and re-enables its matching field; plates do not control it. Crates, bombs, capsules and Robby are not magnetic. Turn the field off while preparing and secure the eventual landing.',
   ]},
   mowers:{title:'Autonomous garden helpers',items:[
    'Mowers act every 1.26 seconds, clear moss and occasionally choose a new heading, preferring fresh moss. Turning takes a separate action; their arrows announce the next direction. They can operate switches, plates and fragile floors, and conveyors carry them.',
    'Mowers never collect cells, use exits or transport pads, or push cargo. Robby cannot push them aside. Mowing can remove supports, so account for their routes. Falling spheres and crates can crush them; bombs destroy them. Pause freezes them; restart restores them.',
   ]},
   bonuses:{title:'Flowers, discoveries and points',items:[
    'Ordinary flowers give 25 points as buds, 100 in full bloom and 25 while wilting. They open after 5.04 seconds, or 15.12 seconds for late flowers, bloom for 25.2 seconds and wilt for 10.08 seconds. Then they disappear, leaving the moss below intact.',
    'Growth counts active play time only. Pause and countdown freeze it. Mowers, blasts and cargo can destroy bonuses without points. The required eight-cell route remains independent of bonus hunting.',
    'Points from completed levels carry over as you continue. Restarting removes the current attempt’s points; selecting a different level starts a fresh total score. The leaderboard ranks each completed level separately.',
   ]},
   menu:{title:'Pause, level selection and restart',items:[
    'Space, P, Escape or the pause button freezes the running game. Switching tabs also pauses it. In the pause menu, continue, choose a level or restart. Level selection starts the chosen workshop immediately with a countdown; no unlocking is required.',
    'R opens a restart confirmation during play. The menu restart button and the quick restart button after failure instead start a new attempt immediately. Not every mistake is detected automatically; restart whenever you reach a dead end.',
    'Effects and music have separate switches. Fullscreen is available when supported by your browser. Privacy & data also contains links to this guide, the terms and privacy notice. The browser remembers the number of the last started level and selects it on your next visit. Live gameplay is not saved; starting begins the level afresh. “Local settings” also clears the remembered level number. With blocked storage, play remains available but the selection may not be remembered.',
   ]},
  },
 },
 es:{
  contents:'En esta guía',campaign:'El viaje por los talleres',campaignBody:'{levels} niveles en {chapters} capítulos de {size} talleres cada uno. Todos están disponibles en el selector. Los primeros capítulos presentan las mecánicas; los posteriores las combinan en cadenas de entregas y puzles.',controls:'Controles',requirements:"Para jugar necesitas JavaScript y un navegador con WebGL. No se solicita una declaración de edad. Antes de jugar, confirma haber tomado conocimiento de la privacidad y acepta las condiciones. Los avisos están disponibles antes de empezar y en «Privacidad y datos». Las familias deberían revisarlos con los menores. Esta guía se puede leer sin JavaScript.",
  sections:{
   goal:{title:'Objetivo y reglas básicas',items:[
    'Recoge las ocho celdas de energía de cada taller y entra en la salida verde. Cada celda de energía da 100 puntos. Las flores y otros bonos son opcionales; perderlos nunca impide terminar.',
    'Robby se mueve en una cuadrícula bidimensional y retira el musgo al pisarlo. No cae por los pozos abiertos; los objetos móviles sí obedecen a la gravedad. No hay un límite de tiempo general, pero las máquinas y plantas siguen funcionando mientras no pauses.',
    'Prepara primero pozos de recepción, rutas de empuje y una salida segura. Solo después retira el musgo que sostiene cargas. No se pueden deshacer movimientos; reinicia si algo sale mal.',
   ]},
   objects:{title:'Esferas, cajas y cápsulas flotantes',items:[
    'Las esferas metálicas caen. En un borde libre ruedan primero una casilla de lado y después caen. Las esferas en reposo se pueden empujar lateralmente a una casilla vacía.',
    'Las cajas se empujan y caen rectas sin apoyo; no ruedan de lado. No las empujes directamente a una cinta: déjalas caer encima desde arriba. Las cajas que caen o que una cinta lleva contra Robby pueden aplastarlo.',
    'Las cápsulas cian suben si el camino está libre. El musgo y las celdas de energía pueden sostener objetos pesados hasta que los retires. Apártate a tiempo tras quitar un apoyo.',
   ]},
   circuits:{title:'Placas, interruptores y puertas de energía',items:[
    'Los colores y símbolos I/II/III identifican los circuitos. Todas las placas de un circuito deben estar pulsadas para mantener sus puertas abiertas. Robby, cajas, esferas, bombas y cortacéspedes pulsan placas; las cápsulas no.',
    'Una placa no es un apoyo sólido: retirar el musgo inferior puede hacer caer su carga y cerrar la puerta. Las puertas no se cierran sobre Robby ni sobre un objeto situado dentro.',
    'Cada entrada de Robby o un cortacésped conmuta el interruptor una vez; el estado permanece al salir. Según sus conexiones, abre puertas, invierte cintas marcadas o desactiva imanes. Si hay interruptor y placas, basta el interruptor encendido o todas las placas pulsadas. Prepara las entregas antes de pisar placas de activación o interruptores.',
   ]},
   transport:{title:'Cintas y portales de transporte',items:[
    'Las flechas luminosas indican el sentido actual. Cada 0,54 segundos una cinta lleva a Robby y las cargas pesadas una casilla; los obstáculos detienen el transporte. Las cintas sostienen cargas sobre pozos; al salir vuelve a actuar la gravedad. Muévete en contra o sal de la cinta para abandonarla.',
    'Los portales con el mismo color y letra A/B/C forman parejas. Transportan a Robby y la carga. Sal de la casilla de llegada antes de regresar; quedarse quieto no provoca una vuelta inmediata.',
    'Si el destino está ocupado, el transporte espera sin intercambiar ni desplazar entidades. Prepara el receptor y la caída antes del envío. Las mechas de bombas siguen avanzando. La salida verde no es un portal de transporte.',
   ]},
   hazards:{title:'Bombas y apoyos frágiles',items:[
    'Las bombas naranjas se empujan, caen y ruedan. La mecha de unos 2,5 segundos comienza solo al quedar en reposo tras caer. Si una bomba cae sobre Robby explota inmediatamente. Sal del área marcada de 3×3.',
    'Las explosiones destruyen musgo, muros agrietados y objetos cercanos; otras bombas pueden causar reacciones en cadena. Permanecen los muros sólidos, celdas de energía, salida y borde exterior. Las casillas fijas de máquinas también resisten, pero su carga no.',
    'Las losas de color arena con grietas sostienen cargas como el musgo. Al entrar Robby o un cortacésped se rompen tras 2,16 segundos de juego. Salir no reinicia el plazo; una carga pesada sola no las activa. Prepara la caída y apártate. Robby no cae a un pozo al romperse. Las explosiones las rompen inmediatamente.',
   ]},
   barriers:{title:'Láseres y ventanas seguras',items:[
    'Verde significa abierto, naranja avisa del cierre y rojo indica bloqueo. Un ciclo normal permanece cerrado 3,24 segundos y abierto 5,4; los últimos 1,44 segundos avisan del cierre. Los campos pueden estar desfasados.',
    'Un láser cerrado bloquea rutas y carga, pero el mero contacto no daña a Robby. Robby y otras cargas mantienen abierto un campo ocupado; las cajas no: se destruyen al cerrarse. Prepara también la ruta de salida de la caja.',
    'Una orden táctil recta espera ante un láser cerrado y continúa cuando se abre. Otro toque, el teclado o la pausa la cancelan. La pausa y la cuenta atrás congelan el ritmo. Con movimiento reducido las luces permanecen fijas; los rayos visibles también indican el bloqueo.',
   ]},
   magnets:{title:'Imanes',items:[
    'Solo atraen esferas metálicas apoyadas, horizontalmente hasta cuatro casillas, un paso cada 0,54 segundos. Los obstáculos y Robby interrumpen el campo. Primero actúa la gravedad, después la atracción y el rodamiento normal. Dos imanes opuestos a igual distancia se anulan.',
    'Los interruptores I/II/III apagan y encienden su campo correspondiente; las placas no lo controlan. Cajas, bombas, cápsulas y Robby no son magnéticos. Apaga el campo durante la preparación y asegura la recepción final.',
   ]},
   mowers:{title:'Ayudantes autónomos del jardín',items:[
    'Los cortacéspedes actúan cada 1,26 segundos, retiran musgo y a veces cambian de dirección, prefiriendo musgo fresco. Girar requiere una acción propia; la flecha anuncia el próximo sentido. Accionan interruptores, placas y suelos frágiles y pueden viajar en cintas.',
    'No recogen celdas de energía, usan salidas ni portales o empujan cargas. Robby no puede apartarlos empujando. Al cortar pueden eliminar apoyos: ten en cuenta sus rutas. Las esferas y cajas que caen los aplastan; las bombas los destruyen. La pausa los detiene y el reinicio los restaura.',
   ]},
   bonuses:{title:'Flores, descubrimientos y puntos',items:[
    'Las flores normales dan 25 puntos como capullo, 100 abiertas y 25 al marchitarse. Se abren a los 5,04 segundos, o 15,12 si son tardías, florecen durante 25,2 y se marchitan durante 10,08. Después desaparecen sin quitar el musgo inferior.',
    'El crecimiento solo cuenta tiempo activo. La pausa y la cuenta atrás lo congelan. Cortacéspedes, explosiones y carga pueden destruir bonos sin puntos. El recorrido obligatorio de ocho celdas de energía no depende de los bonos.',
    'Los puntos de niveles completados se acumulan al continuar. Reiniciar elimina los puntos del intento actual; elegir otro nivel inicia un total nuevo. La clasificación valora cada nivel completado por separado.',
   ]},
   menu:{title:'Pausa, selección de nivel y reinicio',items:[
    'Espacio, P, Escape o el botón de pausa detienen la partida. Cambiar de pestaña también pausa. En el menú puedes continuar, elegir nivel o reiniciar. Elegir un nivel lo inicia directamente con cuenta atrás; no hace falta desbloquearlo.',
    'R abre una confirmación de reinicio durante la partida. El botón del menú y el reinicio rápido tras un fallo empiezan otro intento inmediatamente. No todos los errores se detectan automáticamente; reinicia si quedas bloqueado.',
    'Los efectos y la música tienen controles separados. La pantalla completa depende del navegador. Privacidad y datos contiene enlaces a esta guía, las condiciones y el aviso de privacidad. El navegador recuerda el número del último nivel iniciado y lo selecciona en la próxima visita. La partida en curso no se guarda; el nivel empieza de nuevo al iniciarlo. «Ajustes locales» también borra el número recordado. Con almacenamiento bloqueado puedes jugar, pero la selección podría no recordarse.',
   ]},
  },
 },
 fr:{
  contents:'Dans ce guide',campaign:'Le voyage dans les ateliers',campaignBody:'{levels} niveaux répartis en {chapters} chapitres de {size} ateliers. Tous sont accessibles librement dans le sélecteur. Les premiers chapitres présentent les mécaniques ; les suivants les combinent en chaînes de livraison et énigmes.',controls:'Commandes',requirements:"Pour jouer, activez JavaScript dans un navigateur compatible WebGL. Aucune déclaration d’âge. Avant de jouer, confirmez avoir pris connaissance de la notice de confidentialité et acceptez les conditions. Les notices sont disponibles avant de jouer et dans « Confidentialité et données ». Les parents devraient les consulter avec les enfants. Ce guide reste lisible sans JavaScript.",
  sections:{
   goal:{title:'Objectif et règles de base',items:[
    'Récupérez les huit cellules d’énergie de chaque atelier, puis entrez dans la sortie verte. Chaque cellule rapporte 100 points. Les fleurs et autres bonus sont facultatifs ; les manquer n’empêche jamais de terminer.',
    'Robby se déplace sur une grille bidimensionnelle et retire la mousse en entrant sur une case. Il ne tombe pas dans les puits ouverts ; les objets mobiles suivent la gravité. Aucun temps limite global, mais les machines et plantes continuent tant que le jeu n’est pas en pause.',
    'Préparez d’abord les puits de réception, trajets de poussée et une sortie sûre. Retirez seulement ensuite la mousse porteuse. Aucun retour en arrière : recommencez si votre plan échoue.',
   ]},
   objects:{title:'Sphères, caisses et capsules flottantes',items:[
    'Les sphères métalliques tombent. Au bord libre, elles roulent d’abord d’une case de côté avant de chuter. Une sphère au repos peut être poussée latéralement vers une case vide.',
    'Les caisses se poussent et tombent verticalement sans support ; elles ne roulent pas. Ne les poussez pas directement sur un tapis : faites-les tomber dessus depuis le haut. Les caisses qui chutent ou arrivent sur Robby par tapis peuvent l’écraser.',
    'Les capsules cyan montent si le chemin est libre. Mousse et cellules peuvent soutenir des objets lourds jusqu’à leur retrait. Écartez-vous rapidement après avoir dégagé un support.',
   ]},
   circuits:{title:'Plaques, interrupteurs et portes d’énergie',items:[
    'Les couleurs et I/II/III identifient les circuits. Toutes les plaques d’un circuit doivent être chargées pour maintenir ses portes ouvertes. Robby, caisses, sphères, bombes et tondeuses appuient sur les plaques ; les capsules ne le font pas.',
    'Une plaque n’est pas un support solide : retirer la mousse dessous peut faire tomber sa charge et fermer la porte. Une porte ne se ferme jamais sur Robby ou un objet déjà à l’intérieur.',
    'Chaque entrée de Robby ou d’une tondeuse bascule l’interrupteur une fois ; le réglage reste en quittant la case. Selon ses connexions, il ouvre des portes, inverse les tapis marqués ou désactive des aimants. Avec interrupteur et plaques, l’interrupteur allumé ou toutes les plaques chargées alimentent les portes. Préparez les livraisons avant de déclencher plaques ou interrupteurs.',
   ]},
   transport:{title:'Tapis et portails de transport',items:[
    'Les flèches lumineuses montrent le sens actuel. Toutes les 0,54 seconde, un tapis déplace Robby et les charges lourdes d’une case ; les obstacles arrêtent le transport. Les tapis soutiennent les charges au-dessus des puits ; la gravité reprend à la sortie. Contre-braquez ou quittez le tapis pour descendre.',
    'Les cases de même couleur et lettre A/B/C forment des paires. Robby et les charges peuvent les traverser. Quittez la case d’arrivée avant de revenir ; rester dessus ne renvoie pas immédiatement au départ.',
    'Si la destination est occupée, le transport attend sans échanger ni déplacer les entités. Préparez réception et chute avant l’envoi. Les mèches des bombes continuent pendant le transport. La sortie verte n’est pas un portail de transport.',
   ]},
   hazards:{title:'Bombes et supports fragiles',items:[
    'Les bombes orange se poussent, tombent et roulent. La mèche d’environ 2,5 secondes démarre uniquement à l’arrêt après une chute. Une bombe tombant sur Robby explose immédiatement. Quittez la zone marquée de 3×3.',
    'Les explosions détruisent mousse, murs fissurés et objets voisins ; les autres bombes peuvent provoquer des réactions en chaîne. Murs solides, cellules, sortie et bordure restent intacts. Les cases fixes des machines résistent aussi, mais pas leur chargement.',
    'Les dalles sable fissurées soutiennent d’abord les charges comme la mousse. Après l’entrée de Robby ou d’une tondeuse, elles cassent au bout de 2,16 secondes de jeu. Partir ne réinitialise pas le délai ; une charge seule ne les déclenche pas. Préparez la réception et écartez-vous. Robby ne tombe pas dans un trou après la rupture. Les explosions les cassent immédiatement.',
   ]},
   barriers:{title:'Lasers et fenêtres de passage',items:[
    'Vert signifie ouvert, orange annonce la fermeture, rouge signifie bloqué. Le cycle normal dure 3,24 secondes fermé puis 5,4 ouvert, avec avertissement pendant les dernières 1,44 secondes. Plusieurs champs peuvent être décalés.',
    'Les lasers fermés bloquent trajets et charges, sans blesser Robby au simple contact. Robby et les autres charges maintiennent ouvert un champ occupé ; les caisses non : elles sont détruites à la fermeture. Préparez aussi leur sortie du champ.',
    'Une commande tactile droite attend devant un laser fermé et reprend à l’ouverture. Un autre toucher, le clavier ou la pause l’annule. Pause et compte à rebours figent le rythme. En mouvement réduit, les lampes restent fixes ; les rayons visibles indiquent aussi le blocage.',
   ]},
   magnets:{title:'Aimants',items:[
    'Ils attirent uniquement les sphères métalliques soutenues, horizontalement jusqu’à quatre cases, d’un pas toutes les 0,54 seconde. Obstacles et Robby interrompent le champ. La gravité précède l’attraction puis le roulement normal. Deux aimants opposés à même distance s’annulent.',
    'Les interrupteurs I/II/III désactivent et réactivent le champ associé ; les plaques ne le contrôlent pas. Caisses, bombes, capsules et Robby ne sont pas magnétiques. Coupez le champ pendant la préparation et sécurisez la réception finale.',
   ]},
   mowers:{title:'Assistants autonomes du jardin',items:[
    'Les tondeuses agissent toutes les 1,26 seconde, retirent la mousse et changent parfois de direction en préférant la mousse fraîche. Tourner prend une action entière ; la flèche annonce la prochaine direction. Elles actionnent interrupteurs, plaques et dalles fragiles et peuvent être transportées par tapis.',
    'Elles ne récoltent pas les cellules, n’utilisent ni sorties ni portails et ne poussent pas les charges. Robby ne peut pas les repousser. La tonte peut supprimer des supports : prévoyez leurs trajets. Les sphères et caisses qui tombent les écrasent ; les bombes les détruisent. La pause les fige et le redémarrage les restaure.',
   ]},
   bonuses:{title:'Fleurs, découvertes et points',items:[
    'Les fleurs normales valent 25 points en bouton, 100 épanouies et 25 en fanant. Elles s’ouvrent après 5,04 secondes, ou 15,12 pour les tardives, fleurissent durant 25,2 puis fanent durant 10,08. Elles disparaissent ensuite sans retirer la mousse dessous.',
    'La croissance compte seulement le temps actif. Pause et compte à rebours la figent. Tondeuses, explosions et charges peuvent détruire les bonus sans points. Le trajet obligatoire des huit cellules ne dépend pas des bonus.',
    'Les points des niveaux terminés s’accumulent en continuant. Recommencer supprime les points de la tentative actuelle ; choisir un autre niveau démarre un nouveau total. Le classement évalue chaque niveau terminé séparément.',
   ]},
   menu:{title:'Pause, choix du niveau et redémarrage',items:[
    'Espace, P, Échap ou le bouton pause arrêtent la partie. Changer d’onglet met aussi en pause. Le menu permet de continuer, choisir un niveau ou recommencer. Le choix lance directement l’atelier avec compte à rebours ; aucun déblocage nécessaire.',
    'R ouvre une confirmation de redémarrage pendant la partie. Le bouton du menu et le redémarrage rapide après un échec relancent immédiatement. Toutes les erreurs ne sont pas détectées automatiquement ; recommencez en cas d’impasse.',
    'Effets et musique ont des réglages séparés. Le plein écran dépend du navigateur. Confidentialité et données contient les liens vers ce guide, les conditions et la notice de confidentialité. Le navigateur mémorise le numéro du dernier niveau lancé et le sélectionne à la prochaine visite. La partie en cours n’est pas sauvegardée ; le niveau recommence au lancement. « Réglages locaux » efface aussi le numéro mémorisé. Si le stockage est bloqué, le jeu reste possible mais la sélection peut ne pas être mémorisée.',
   ]},
  },
 },
};
