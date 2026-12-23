import {robbyCopy} from './robby-copy.ts';
import {ROBBY_CHAPTER_SIZE,ROBBY_LEVEL_COUNT} from './robby-expansion-levels.ts';
import type {Language} from './i18n.ts';

const expansion:Record<Language,{chapters:string[];levels:[string,string][]}>={
 de:{
  chapters:['Die ersten Funken','Das Werkstattnetz','Gärten und Lieferungen','Die vernetzte Fabrik','Zerbrechliches Gleichgewicht','Wege durch den Raum','Energie im Takt','Die autonomen Gärten','Kettenreaktionen','Das Herz der Werkstatt'],
  levels:[
   ['Die vorbereitete Landung','Räume zuerst den Auffangschacht frei. Löse dann die Kugel aus ihrer Stütze, damit sie auf der Druckplatte landet.'],
   ['Zwei Etappen','Die erste Kiste öffnet den Weg zur zweiten. Bereite beide Auffangplätze vor und lasse ihre tragenden Böden stehen.'],
   ['Hinter der Bruchwand','Lass die Bombe neben der brüchigen Wand landen und bringe Robby in Sicherheit. Dahinter wartet der Schalter zur letzten Kammer.'],
   ['Der Fernschalter','Das Transportportal führt hinter die Trennwand. Finde dort den Schalter, um den kurzen Rückweg dauerhaft zu öffnen.'],
   ['Zeit zum Ausweichen','Bereite den Schacht vor, betrete die Rissplatte unter der Kiste und weiche seitlich aus. Die Kiste soll auf der Druckplatte landen.'],
   ['Die Gartenprüfung','Eine Kugellieferung, ein getakteter Durchgang und ein zweiter Stromkreis führen zur letzten Kammer. Die Blütengruppe ist freiwillig.'],
   ['Die Wendelinie','Liefere die erste Kiste mit dem Band nach links. Kehre dann seine Richtung um und liefere die zweite nach rechts. Beide Platten müssen belastet bleiben.'],
   ['Die Raumspedition','Erkunde zuerst den Empfangsraum über das Serviceportal. Räume den Fallschacht frei, bevor du die Kiste ins Frachtportal schickst.'],
   ['Die magnetische Schleuse','Bereite den Auffangschacht vor und lege dann den Zugweg zur Kugel frei. Der Schalter II unterbricht das Magnetfeld bei Bedarf.'],
   ['Die Fabrikprüfung','Öffne mit der Bombe die erste Kammer. Bereite danach die Lieferung per Förderband und Fallschacht vor, um das letzte Tor zu öffnen.'],
   ["Der Zwischenparkplatz", "Parke die Kiste zuerst auf dem festen Absatz. Durch den freigewordenen Gang erreichst du den Auffangschacht. Bereite ihn vor, bevor du die Kiste weiter nach rechts schiebst."],
   ["Getrennte Leitungen", "Schalter I kehrt nur das Förderband um. Erst die Kiste auf Druckplatte II öffnet das Tor. Räume den Empfangsschacht frei und stelle das Band vor der Lieferung richtig ein."],
   ["Der Rücktransport", "Erkunde den Empfangsraum über das Serviceportal B. Sammle die Herzen oberhalb des Fallschachts und öffne den Rückweg, bevor du die Kiste durch Frachtportal A schickst."],
   ["Die Blumenpause", "Schiebe die Kiste auf festem Untergrund zur Druckplatte. Die beiden Blütengruppen sind freiwillige Umwege für zusätzliche Punkte."],
   ["Drei Arbeitsplätze", "Liefere zuerst die Kiste zur ersten Druckplatte. Bereite dann im nächsten Raum den Auffangschacht vor und schicke die Kugel durch das Frachtportal zur zweiten Platte."],
   ["Die große Lieferung", "Öffne mit der Bombe den Zugang zur Fabrik. Bereite beide Auffangplätze vor und schalte das Förderband um. Erst Kugel und Kiste gemeinsam öffnen das letzte Tor."],
  ],
 },
 en:{
  chapters:['The first sparks','The workshop network','Gardens and deliveries','The connected factory','A fragile balance','Paths through space','Energy in rhythm','The autonomous gardens','Chain reactions','The workshop heart'],
  levels:[
   ['A prepared landing','Clear the receiving shaft first. Then release the sphere from its support so it lands on the pressure plate.'],
   ['Two stages','The first crate opens the way to the second. Prepare both landing spots and preserve their supporting floors.'],
   ['Behind the cracked wall','Let the bomb land beside the cracked wall and move Robby to safety. Beyond it lies the switch to the final chamber.'],
   ['The remote switch','The transport portal leads behind the dividing wall. Find the switch there to permanently open the short return route.'],
   ['Time to step aside','Prepare the shaft, step onto the cracked tile under the crate and move sideways. The crate should land on the pressure plate.'],
   ['The garden trial','A sphere delivery, a timed crossing and a second circuit lead to the final chamber. The flower group is optional.'],
   ['The reversing line','Send the first crate left on the belt. Then reverse it and deliver the second crate right. Both plates must remain weighted.'],
   ['The space freight depot','Explore the receiving room through the service portal first. Clear the drop shaft before sending the crate into the freight portal.'],
   ['The magnetic lock','Prepare the receiving shaft, then clear the attraction path to the sphere. Switch II can interrupt the magnetic field when needed.'],
   ['The factory trial','Use the bomb to open the first chamber. Then prepare the belt and drop-shaft delivery to open the final gate.'],
   ["The temporary parking bay", "Park the crate on the solid ledge first. The cleared passage leads to the receiving shaft. Prepare it before pushing the crate farther right."],
   ["Separate circuits", "Switch I only reverses the conveyor. The gate opens only when the crate reaches pressure plate II. Clear the receiving shaft and set the belt correctly before delivery."],
   ["The return journey", "Explore the receiving room through service portal B. Collect the hearts above the drop shaft and open the return route before sending the crate through freight portal A."],
   ["The flower break", "Push the crate along solid ground to the pressure plate. The two flower groups are optional detours for extra points."],
   ["Three workstations", "Deliver the crate to the first pressure plate. Then prepare the receiving shaft in the next room and send the sphere through the freight portal to the second plate."],
   ["The great delivery", "Use the bomb to open the factory entrance. Prepare both landing spots and reverse the conveyor. Only the sphere and crate together open the final gate."],
  ],
 },
 es:{
  chapters:['Las primeras chispas','La red de talleres','Jardines y entregas','La fábrica conectada','Un equilibrio frágil','Caminos por el espacio','Energía a ritmo','Los jardines autónomos','Reacciones en cadena','El corazón del taller'],
  levels:[
   ['Un aterrizaje preparado','Despeja primero el pozo receptor. Después libera la esfera de su apoyo para que caiga sobre la placa de presión.'],
   ['Dos etapas','La primera caja abre el camino hacia la segunda. Prepara ambos lugares de llegada y conserva sus suelos de apoyo.'],
   ['Tras el muro agrietado','Deja caer la bomba junto al muro agrietado y lleva a Robby a un lugar seguro. Detrás está el interruptor de la última cámara.'],
   ['El interruptor remoto','El portal de transporte lleva al otro lado del muro. Encuentra allí el interruptor para abrir permanentemente el regreso corto.'],
   ['Tiempo para apartarse','Prepara el pozo, pisa la baldosa agrietada bajo la caja y apártate. La caja debe caer sobre la placa de presión.'],
   ['La prueba del jardín','Una entrega de esfera, un paso rítmico y un segundo circuito llevan a la última cámara. El grupo de flores es opcional.'],
   ['La línea reversible','Envía la primera caja a la izquierda por la cinta. Invierte su dirección y entrega la segunda a la derecha. Ambas placas deben conservar su peso.'],
   ['La agencia espacial','Explora primero la sala receptora por el portal de servicio. Despeja el pozo antes de enviar la caja por el portal de carga.'],
   ['La esclusa magnética','Prepara el pozo receptor y después despeja el camino de atracción de la esfera. El interruptor II permite desactivar el campo magnético.'],
   ['La prueba de la fábrica','Abre la primera cámara con la bomba. Después prepara la entrega mediante cinta y pozo para abrir la última puerta.'],
   ["El aparcamiento provisional", "Aparca primero la caja sobre la repisa sólida. El paso despejado lleva al pozo receptor. Prepáralo antes de empujar la caja más a la derecha."],
   ["Circuitos separados", "El interruptor I solo invierte la cinta. La puerta se abre cuando la caja llega a la placa II. Despeja el pozo receptor y ajusta la cinta antes de la entrega."],
   ["El viaje de vuelta", "Explora la sala receptora por el portal de servicio B. Recoge los corazones sobre el pozo y abre el regreso antes de enviar la caja por el portal de carga A."],
   ["La pausa floral", "Empuja la caja por suelo firme hasta la placa de presión. Los dos grupos de flores son desvíos opcionales para conseguir puntos extra."],
   ["Tres puestos de trabajo", "Entrega primero la caja en la primera placa. Prepara después el pozo receptor de la siguiente sala y envía la esfera por el portal de carga a la segunda placa."],
   ["La gran entrega", "Abre la entrada de la fábrica con la bomba. Prepara ambas zonas de llegada e invierte la cinta. Solo la esfera y la caja juntas abren la última puerta."],
  ],
 },
 fr:{
  chapters:['Les premières étincelles','Le réseau des ateliers','Jardins et livraisons','La fabrique connectée','Un équilibre fragile','Chemins dans l’espace','Énergie en rythme','Les jardins autonomes','Réactions en chaîne','Le cœur de l’atelier'],
  levels:[
   ['Un atterrissage préparé','Dégagez d’abord le puits de réception. Libérez ensuite la sphère de son support pour qu’elle arrive sur la plaque de pression.'],
   ['Deux étapes','La première caisse ouvre le chemin vers la seconde. Préparez les deux réceptions et conservez leurs sols porteurs.'],
   ['Derrière le mur fissuré','Faites tomber la bombe près du mur fissuré et mettez Robby à l’abri. Derrière se trouve l’interrupteur de la dernière chambre.'],
   ['L’interrupteur distant','Le portail de transport mène derrière la cloison. Trouvez l’interrupteur pour ouvrir définitivement le chemin de retour court.'],
   ['Le temps de s’écarter','Préparez le puits, marchez sur la dalle fissurée sous la caisse puis écartez-vous. La caisse doit arriver sur la plaque de pression.'],
   ['L’épreuve du jardin','Une livraison de sphère, un passage rythmé et un second circuit mènent à la dernière chambre. Le groupe de fleurs reste facultatif.'],
   ['La ligne réversible','Envoyez la première caisse à gauche sur le tapis. Inversez ensuite son sens pour livrer la seconde à droite. Les deux plaques doivent rester chargées.'],
   ['Le dépôt spatial','Explorez d’abord la salle de réception par le portail de service. Dégagez le puits avant d’envoyer la caisse dans le portail de fret.'],
   ['L’écluse magnétique','Préparez le puits de réception, puis dégagez le trajet d’attraction de la sphère. L’interrupteur II permet de couper le champ magnétique.'],
   ['L’épreuve de la fabrique','Ouvrez la première chambre avec la bombe. Préparez ensuite la livraison par tapis et puits pour ouvrir la dernière porte.'],
   ["Le stationnement provisoire", "Garez d’abord la caisse sur la corniche solide. Le passage dégagé mène au puits de réception. Préparez-le avant de pousser la caisse plus loin à droite."],
   ["Circuits séparés", "L’interrupteur I inverse uniquement le tapis. La porte s’ouvre quand la caisse arrive sur la plaque II. Dégagez le puits de réception et réglez le tapis avant la livraison."],
   ["Le voyage de retour", "Explorez la salle de réception par le portail de service B. Récupérez les cœurs au-dessus du puits et ouvrez le retour avant d’envoyer la caisse par le portail de fret A."],
   ["La pause fleurie", "Poussez la caisse sur le sol ferme jusqu’à la plaque de pression. Les deux groupes de fleurs sont des détours facultatifs pour gagner des points."],
   ["Trois postes de travail", "Livrez d’abord la caisse sur la première plaque. Préparez ensuite le puits de la salle suivante et envoyez la sphère par le portail de fret vers la seconde plaque."],
   ["La grande livraison", "Ouvrez l’entrée de la fabrique avec la bombe. Préparez les deux réceptions et inversez le tapis. Seules la sphère et la caisse réunies ouvrent la dernière porte."],
  ],
 },
};
export function robbyCampaignCopy(lang:Language){
 const c=robbyCopy[lang],extra=expansion[lang];
 const originals=Array.from({length:24},(_,i)=>({
  title:c[(i===0?'level':'level'+(i+1)) as keyof typeof c],
  body:c[(i===0?'description':'level'+(i+1)+'Body') as keyof typeof c],
 }));
 return {
  titles:[...originals.map(l=>l.title),...extra.levels.map(l=>l[0])],
  bodies:[...originals.map(l=>l.body),...extra.levels.map(l=>l[1])],
  chapters:extra.chapters.slice(0,Math.ceil(ROBBY_LEVEL_COUNT/ROBBY_CHAPTER_SIZE)),
 };
}
/** Reuse the established concept vignettes for new combinations; never request missing assets. */
export function robbyPreviewIndex(index:number){
 return index<24?index:[4,3,1,11,7,14,10,12,16,8,2,10,12,22,4,8][index-24]??0;
}
