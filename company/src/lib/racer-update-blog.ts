import type {Language} from './i18n';
interface RacerUpdateCopy {title:string;description:string;lead:string;category:string;byline:string;coverCaption:string;action:string;guide:string;portal:string;series:string;previous:string;next:string;history:string;sections:[string,string,...string[]][]}
export const racerUpdateBlogCopy={
  "de": {
    "title": "JackTools Racer, Teil 2: Rundkurse, Motorrad und die Suche nach dem Flackern",
    "description": "JackTools Racer wächst: zwei Rundkurse, ein Motorrad mit Glaskuppel und echte Rennergebnisse. Ein Entwicklungsbericht über Fahrgefühl, KI und hartnäckige Bildaussetzer.",
    "lead": "Aus der endlosen Neon-Straße ist ein Spiel mit zwei Rennmodi und zwei Fahrzeugen geworden. Der Weg zu Rundkursen, Steilkurven und einem fahrbaren Motorrad brachte neue Ideen – und ein Flackern, das sich nicht mit der ersten Vermutung erklären ließ.",
    "category": "Games & Entwicklung",
    "byline": "Entwicklungsbericht · JackTools Racer, Teil 2",
    "coverCaption": "Rennwagen und Motorrad in der Neon-Welt von JackTools Racer. Illustration, kein Spiel-Screenshot.",
    "action": "Prototyp ausprobieren",
    "guide": "Aktuelle Spielbeschreibung",
    "portal": "Alle Games",
    "series": "Die Entwicklung von JackTools Racer",
    "previous": "Teil 1: Von der Retro-Erinnerung zum Browser-Rennspiel",
    "next": "Teil 2: Rundkurse, Motorrad und die Suche nach dem Flackern",
    "history": "Dieser erste Beitrag beschreibt die Anfänge des Prototyps. Wie es mit Rundkursen und Motorrad weiterging, erzählen wir im zweiten Entwicklungsbericht.",
    "sections": [
      [
        "racing",
        "Nicht mehr nur gegen die Uhr",
        "Die Endlosfahrt hat ihren eigenen Reiz: noch ein Checkpoint, noch eine Landschaft, vielleicht reichen die Sekunden doch. Ein Rundrennen stellt eine andere Frage: Kann ich mich über mehrere Runden gegen dieselben Gegner behaupten? Dafür reicht es nicht, eine endlose Straße einfach am Anfang wieder anzukleben.",
        "Es braucht eine geschlossene Strecke, nachvollziehbare Runden und eine feste Startaufstellung. Neben Punkten und verbleibender Zeit zählen jetzt Position, Rundenzeit und die Reihenfolge im Ziel. Beide Modi haben ihren Platz – deshalb beginnt der Einstieg inzwischen mit einer Moduswahl."
      ],
      [
        "circuits",
        "Neon-Ring und Speedway: zwei unterschiedliche Rhythmen",
        "Auf dem Neon-Ring geht es über drei Runden durch einen kurvenreichen Kurs. Der JackTools Speedway ist das Gegenstück: sechs Runden auf einem schnellen Oval mit überhöhten Kurven. Tribünen, Innenraum und Beleuchtung machen daraus eine eigene Arena, nicht nur eine anders gebogene Fahrbahn.",
        "In beiden Rennen starten acht Fahrzeuge, der Spieler von Platz sechs. Ein Zeitlimit und Belohnungsstreifen gibt es hier nicht. Dafür wird der Windschatten wichtig: hinter einem Fahrzeug Tempo aufbauen und im passenden Moment ausscheren. Die Steilkurven haben außerdem ihren Weg in die Endlosfahrt gefunden – zwischen leuchtenden Fassaden und pulsierenden Lichtsäulen."
      ],
      [
        "opponents",
        "Eine KI, die auch aus schwierigen Situationen herausfinden muss",
        "Beim ersten Start wollten die Gegner zu schnell auf dieselbe Ideallinie. Das Ergebnis war keine spannende erste Kurve, sondern ein Knäuel von Fahrzeugen. Später zeigten Testfahrten ein weiteres Problem: Mehrere Gegner konnten gemeinsam an der Leitplanke festhängen.",
        "Startphase, Spurwahl, Abstand und Erholung aus solchen Situationen mussten zusammenpassen. Die Gegner berücksichtigen freie Korridore, bremsen vor Hindernissen und können sich beim Festfahren auch rückwärts lösen. Sie sind weiterhin keine perfekten Rennfahrer. Aber sie sollen ein Rennen bestreiten, statt nur ihre Wunschlinie abzufahren."
      ],
      [
        "motorcycle",
        "Vom Entwurf zum Motorrad mit Glaskuppel",
        "Das zweite Fahrzeug sollte nicht einfach ein schmaleres Auto werden. Die Idee war ein futuristisches Rennmotorrad mit einer flachen, geschlossenen Glaskuppel – ein wenig wie ein kleiner Jet auf zwei Rädern. Vor der ersten Rennrunde stand deshalb die Fahrzeugansicht: das echte 3D-Modell drehen, die Silhouette ansehen und Details überarbeiten.",
        "Spitze, Verkleidung und Heck wurden Schritt für Schritt näher an den Entwurf gebracht. Dazu kamen ein geschlossen wirkender Innenraum und ein gut sichtbares Bremslicht. Heute ist das Motorrad in beiden Modi fahrbar; in der Endlosfahrt begegnen sich Autos und Motorräder im selben Verkehr."
      ],
      [
        "lean",
        "Mit dem Motorrad muss sich auch die Perspektive bewegen",
        "Ein Motorrad, das sichtbar in die Kurve kippt, während der Blick starr bleibt, fühlt sich merkwürdig an. Zu schnelle Wechsel von links nach rechts waren aber ebenfalls unangenehm. Die Neigung sollte weich einsetzen, und die Kamera einen großen Teil davon mitgehen, ohne jede Bewegung ungedämpft zu übernehmen.",
        "Dabei half die Trennung von Fahrdynamik und Darstellung. Die zugrunde liegende Bewegung wurde zunächst an das Auto angeglichen; sichtbare Neigung und Kopfbewegung kamen kontrolliert wieder hinzu. Die Glaskuppel bekam dezente angedeutete Reflexstreifen statt einer aufwendigen echten Umgebungsreflexion."
      ],
      [
        "flicker",
        "Wenn plötzlich die ganze Szene schwarz wird",
        "Dann kam der Fehler, der diesen Entwicklungsschritt besonders geprägt hat: Beim Motorrad wurde gelegentlich das komplette Bild kurz schwarz. Zunächst schien es an der Glaskuppel zu liegen. Doch auch ohne Glas trat es auf. Kamera-Schwenken abzuschalten reichte ebenfalls nicht. Erst längere Testfahrten zeigten den Zusammenhang mit wechselnder Neigung deutlicher.",
        "Statt immer mehr Effekte gleichzeitig zu verändern, wurden Unterschiede zum Auto einzeln geprüft. Das Motorrad-Cockpit wird inzwischen in einem eigenen Farb- und Tiefenpuffer gezeichnet und erst nach dem Leuchteffekt der Landschaft darübergelegt. Neigung, Kopfbewegung und Kuppel können so erhalten bleiben. Das ist eine gezielte technische Absicherung, kein Beweis, dass jede frühere Vermutung die Ursache getroffen hat."
      ],
      [
        "testing",
        "Ein besseres Bild ist noch kein Beweis für jede Grafikkarte",
        "Nach deutlichen Verbesserungen wurden bei dichtem Verkehr nochmals seltene schwarze Bilder gemeldet. Die weitere Prüfung fand ungültige Flächennormalen an einzelnen Geometriespitzen. Diese werden bei der Modellerstellung korrigiert. Zusätzlich werden ungültige oder extreme Farbwerte vor dem mehrstufigen Leuchteffekt abgefangen, damit ein lokaler Bildfehler sich nicht über die ganze Szene verteilen kann.",
        "Automatisierte Prüfungen decken inzwischen unter anderem Neigung, Spiegel, gemischten Nahverkehr und gezielt fehlerhafte Farbwerte ab. Solche Tests helfen, echte Schwachstellen zu finden und Rückfälle zu vermeiden. Sie ersetzen aber nicht die Rückmeldung aus dem Browser und von der Grafikkarte, auf der ein Aussetzer tatsächlich aufgetreten ist. Die letzte Ursache aller gemeldeten Fälle ist damit nicht abschließend bewiesen."
      ],
      [
        "next",
        "Die kleinen Regeln machen aus einer Strecke ein Rennen",
        "Auch abseits der Grafik wurde weitergebaut. An der Leitplanke entlangzurutschen soll keine Abkürzung zum Sieg sein: Kontakte senken je nach Stärke das Höchsttempo für das laufende Rennen. In der Endlosfahrt sorgen Boost-, Zeitbonus- und Reparaturstreifen für neue Entscheidungen. Zehn Landschaften und sechs ineinander übergehende Musikstücke bringen Abwechslung.",
        "Und ein Rennen endet nicht für alle, sobald man selbst die Ziellinie erreicht. Die übrigen Gegner fahren weiter; ihre tatsächlichen Zeiten und Rückstände erscheinen nach und nach im Ergebnis. Genau solche Rückmeldungen aus echten Spielrunden treiben den Prototyp voran. Er bleibt ein Arcade-Spiel in Entwicklung – mit noch offenen Baustellen, aber inzwischen deutlich mehr als einer endlosen Straße."
      ]
    ]
  },
  "en": {
    "title": "JackTools Racer, part 2: circuits, a motorcycle and the hunt for the flicker",
    "description": "JackTools Racer grows: two circuits, a glass-canopied motorcycle and real race results. A development story about handling, AI and persistent black frames.",
    "lead": "The endless neon road has grown into a game with two race modes and two vehicles. Building circuits, banked turns and a rideable motorcycle brought new ideas – and a flicker that the first explanation could not account for.",
    "category": "Games & development",
    "byline": "Development diary · JackTools Racer, part 2",
    "coverCaption": "Racing car and motorcycle in the neon world of JackTools Racer. Illustration, not a game screenshot.",
    "action": "Try the prototype",
    "guide": "Current game overview",
    "portal": "All games",
    "series": "Developing JackTools Racer",
    "previous": "Part 1: From a retro memory to a browser racing game",
    "next": "Part 2: Circuits, a motorcycle and the hunt for the flicker",
    "history": "This first article records the prototype’s beginnings. The second development diary follows the arrival of circuits and the motorcycle.",
    "sections": [
      [
        "racing",
        "No longer just against the clock",
        "Endless driving has its own appeal: one more checkpoint, one more landscape, perhaps those seconds will be enough. A circuit race asks something different: can I hold my own against the same opponents over several laps? Simply joining the ends of an endless road is not enough.",
        "It takes a closed course, reliable laps and a fixed grid. Alongside scores and remaining time, position, lap times and finishing order now matter. Both modes have a place, so entering the game now begins with a mode choice."
      ],
      [
        "circuits",
        "Neon Ring and Speedway: two different rhythms",
        "Neon Ring offers three laps on a winding course. JackTools Speedway is its counterpart: six laps on a fast oval with banked turns. Grandstands, the infield and lighting make it an arena, not just a differently bent road.",
        "Both races have eight vehicles, with the player starting sixth. There is no time limit or reward strip. Slipstream becomes important instead: build pace behind a vehicle and pull out at the right moment. Banked turns have also reached endless mode, between glowing façades and pulsing light columns."
      ],
      [
        "opponents",
        "AI must also escape difficult situations",
        "At the first start, opponents tried to reach the same racing line too quickly. The result was a tangle of vehicles rather than an exciting first corner. Later tests exposed another problem: several rivals could become stuck together against a barrier.",
        "Launch behaviour, lane choice, spacing and recovery had to work together. Rivals check available corridors, brake for obstacles and can reverse out when stuck. They are still not perfect racing drivers, but they should contest a race rather than merely follow their preferred line."
      ],
      [
        "motorcycle",
        "From a sketch to a glass-canopied motorcycle",
        "The second vehicle was not meant to be a narrower car. The idea was a futuristic racing motorcycle with a low, enclosed glass canopy – a little like a small jet on two wheels. Before its first race came the vehicle viewer: rotate the actual 3D model, inspect the silhouette and refine the details.",
        "The nose, bodywork and tail moved closer to the design step by step. An enclosed-looking interior and a clearly visible brake light followed. The motorcycle is now rideable in both modes; endless traffic mixes cars and motorcycles."
      ],
      [
        "lean",
        "The view needs to move with the motorcycle",
        "A motorcycle leaning visibly into a bend while the view stays rigid feels odd. Rapid left-to-right swings were uncomfortable too. Lean needed to build smoothly, with the camera following much of it without passing every movement through unfiltered.",
        "Separating handling from presentation helped. Underlying movement was first aligned with the car, then visible lean and head movement were reintroduced in controlled steps. The canopy received subtle suggested reflection strips instead of elaborate live environment reflections."
      ],
      [
        "flicker",
        "When the whole scene suddenly turns black",
        "Then came the bug that shaped this stage: occasionally, the entire motorcycle view briefly went black. At first the glass canopy looked responsible, but it happened without glass too. Disabling camera movement was not enough either. Longer drives made the connection with changing lean clearer.",
        "Instead of changing more effects at once, differences from the car were tested individually. The motorcycle cockpit now renders into its own colour and depth buffer, composited after the landscape’s glow effect. Lean, head movement and canopy can remain. This is a targeted safeguard, not proof that every earlier hypothesis identified the cause."
      ],
      [
        "testing",
        "A better picture is not proof for every graphics card",
        "After substantial improvements, rare black frames were reported again in dense traffic. Further inspection found invalid surface normals at some collapsed geometry tips. These are repaired when models are created. Invalid or extreme colour values are also caught before the multi-stage glow effect, limiting the spread of a local image error across the scene.",
        "Automated checks now cover lean, mirrors, close mixed traffic and deliberately invalid colour values, among other cases. They help find real weaknesses and prevent regressions, but cannot replace feedback from the browser and graphics card where a dropout occurred. The final cause of every reported case has not been conclusively established."
      ],
      [
        "next",
        "Small rules turn a road into a race",
        "Work continued beyond graphics. Riding a barrier should not be a shortcut to victory: impacts reduce top speed for the current race according to their strength. In endless mode, boost, time-bonus and repair strips add new choices. Ten landscapes and six transitioning music tracks keep things varied.",
        "A race does not end for everyone as soon as you cross the line. Remaining rivals keep driving, with actual times and gaps appearing progressively in the results. Feedback from real play sessions drives these details forward. It remains an arcade game in development, with work still to do – but now much more than an endless road."
      ]
    ]
  },
  "es": {
    "title": "JackTools Racer, parte 2: circuitos, una moto y la búsqueda del parpadeo",
    "description": "JackTools Racer crece: dos circuitos, una moto con cúpula y resultados reales. Un diario sobre conducción, IA y los persistentes destellos negros.",
    "lead": "La carretera infinita de neón se ha convertido en un juego con dos modos y dos vehículos. Crear circuitos, curvas peraltadas y una moto jugable trajo nuevas ideas y un parpadeo que la primera explicación no resolvía.",
    "category": "Juegos y desarrollo",
    "byline": "Diario de desarrollo · JackTools Racer, parte 2",
    "coverCaption": "Coche y moto en el mundo de neón de JackTools Racer. Ilustración, no captura del juego.",
    "action": "Probar el prototipo",
    "guide": "Descripción actual del juego",
    "portal": "Todos los juegos",
    "series": "El desarrollo de JackTools Racer",
    "previous": "Parte 1: de un recuerdo retro a las carreras en el navegador",
    "next": "Parte 2: circuitos, una moto y la búsqueda del parpadeo",
    "history": "Este primer artículo recoge los comienzos del prototipo. El segundo diario cuenta la llegada de los circuitos y la moto.",
    "sections": [
      [
        "racing",
        "Ya no solo contra el reloj",
        "La carrera infinita tiene su encanto: otro control, otro paisaje, quizá basten esos segundos. Un circuito plantea otra pregunta: ¿puedo competir varias vueltas contra los mismos rivales? No basta con unir los extremos de una carretera infinita.",
        "Hace falta una pista cerrada, vueltas fiables y una parrilla fija. Además de puntos y tiempo restante, cuentan la posición, los tiempos por vuelta y el orden de llegada. Ambos modos tienen su sitio; por eso ahora se empieza eligiendo uno."
      ],
      [
        "circuits",
        "Anillo Neón y Speedway: dos ritmos distintos",
        "El Anillo Neón ofrece tres vueltas en un trazado sinuoso. JackTools Speedway es su contrapunto: seis vueltas en un óvalo rápido con curvas peraltadas. Gradas, interior e iluminación crean una arena, no solo una carretera con otra forma.",
        "En ambos compiten ocho vehículos y el jugador sale sexto. No hay límite de tiempo ni franjas de recompensa. El rebufo cobra importancia: ganar velocidad detrás de otro vehículo y salir en el momento oportuno. Las curvas peraltadas también han llegado al modo infinito, entre fachadas luminosas y columnas de luz pulsante."
      ],
      [
        "opponents",
        "La IA también debe salir de situaciones difíciles",
        "En las primeras salidas, los rivales querían ocupar demasiado pronto la misma línea ideal. En lugar de una primera curva emocionante, se formaba un atasco. Después apareció otro problema: varios rivales podían quedar atrapados juntos contra la barrera.",
        "La salida, la elección de carril, las distancias y la recuperación debían funcionar en conjunto. Los rivales comprueban pasillos libres, frenan ante obstáculos y pueden retroceder para liberarse. No son pilotos perfectos, pero deben disputar una carrera, no limitarse a seguir su línea preferida."
      ],
      [
        "motorcycle",
        "Del boceto a una moto con cúpula de cristal",
        "El segundo vehículo no debía ser un coche más estrecho. La idea era una moto de carreras futurista con una cúpula de cristal baja y cerrada, como un pequeño avión a reacción sobre dos ruedas. Antes de competir llegó el visor de vehículos: girar el modelo 3D real, observar su silueta y retocar detalles.",
        "La punta, el carenado y la cola se acercaron al diseño paso a paso. Se añadieron un interior cerrado y una luz de freno bien visible. Hoy la moto se puede conducir en ambos modos; el tráfico infinito mezcla coches y motos."
      ],
      [
        "lean",
        "La perspectiva también debe acompañar a la moto",
        "Una moto que se inclina mientras la vista permanece rígida resulta extraña. Pero los cambios rápidos de izquierda a derecha también eran incómodos. La inclinación debía ser suave y la cámara seguir buena parte del movimiento sin transmitirlo todo sin filtro.",
        "Ayudó separar la conducción de la representación. Primero se igualó el movimiento de base al del coche; después volvieron la inclinación visible y el movimiento de cabeza, de forma controlada. La cúpula recibió unas franjas de reflejo sugerido en vez de reflejos reales complejos del entorno."
      ],
      [
        "flicker",
        "Cuando toda la escena se queda negra",
        "Entonces llegó el fallo que marcó esta etapa: con la moto, la imagen completa se volvía negra brevemente en ocasiones. Al principio parecía culpa de la cúpula, pero ocurría también sin cristal. Desactivar el movimiento de cámara tampoco bastó. Las pruebas largas mostraron mejor la relación con los cambios de inclinación.",
        "En vez de modificar más efectos a la vez, se compararon diferencias con el coche por separado. Ahora la cabina de la moto se dibuja en un búfer propio de color y profundidad y se compone después del resplandor del paisaje. Así se conservan inclinación, movimiento de cabeza y cúpula. Es una protección concreta, no una prueba de que cada hipótesis anterior acertara con la causa."
      ],
      [
        "testing",
        "Una imagen mejor no demuestra que funcione en todas las tarjetas",
        "Tras mejoras claras, se notificaron de nuevo algunos cuadros negros entre tráfico denso. La inspección encontró normales de superficie inválidas en ciertas puntas de geometría colapsada. Se corrigen al crear los modelos. También se interceptan colores inválidos o extremos antes del resplandor en varias etapas para limitar la propagación de un error local a toda la escena.",
        "Las comprobaciones automáticas cubren, entre otros casos, inclinación, espejos, tráfico mixto cercano y colores inválidos introducidos a propósito. Ayudan a detectar debilidades reales y evitar regresiones, pero no sustituyen la prueba en el navegador y la tarjeta donde ocurrió el fallo. La causa final de todos los casos notificados no está demostrada de forma concluyente."
      ],
      [
        "next",
        "Las pequeñas reglas convierten una carretera en una carrera",
        "También hubo avances fuera de los gráficos. Apoyarse en la barrera no debe dar la victoria: los impactos reducen la velocidad máxima de esa carrera según su fuerza. En el modo infinito, franjas de impulso, tiempo y reparación añaden decisiones. Diez paisajes y seis temas musicales enlazados aportan variedad.",
        "La carrera no termina para todos cuando tú cruzas la meta. Los demás rivales siguen y sus tiempos reales y diferencias aparecen progresivamente. Los comentarios de partidas reales impulsan estos detalles. Sigue siendo un juego arcade en desarrollo, con trabajo pendiente, pero ya mucho más que una carretera infinita."
      ]
    ]
  },
  "fr": {
    "title": "JackTools Racer, partie 2 : circuits, moto et chasse au scintillement",
    "description": "JackTools Racer grandit : deux circuits, une moto à verrière et de vrais résultats. Un récit de développement sur la conduite, l’IA et les images noires.",
    "lead": "La route néon infinie est devenue un jeu à deux modes et deux véhicules. Circuits, virages relevés et moto jouable ont apporté de nouvelles idées, mais aussi un scintillement que la première hypothèse n’expliquait pas.",
    "category": "Jeux et développement",
    "byline": "Carnet de développement · JackTools Racer, partie 2",
    "coverCaption": "Voiture et moto dans l’univers néon de JackTools Racer. Illustration, pas une capture du jeu.",
    "action": "Essayer le prototype",
    "guide": "Présentation actuelle du jeu",
    "portal": "Tous les jeux",
    "series": "Le développement de JackTools Racer",
    "previous": "Partie 1 : d’un souvenir rétro à la course sur navigateur",
    "next": "Partie 2 : circuits, moto et chasse au scintillement",
    "history": "Ce premier article raconte les débuts du prototype. Le deuxième carnet suit l’arrivée des circuits et de la moto.",
    "sections": [
      [
        "racing",
        "Plus seulement contre la montre",
        "La course infinie a son charme : encore un checkpoint, encore un paysage, peut-être assez de secondes. Un circuit pose une autre question : puis-je tenir tête aux mêmes adversaires pendant plusieurs tours ? Il ne suffit pas de raccorder les extrémités d’une route infinie.",
        "Il faut un tracé fermé, des tours fiables et une grille fixe. Aux points et au temps restant s’ajoutent position, chronos et ordre d’arrivée. Les deux modes ont leur place ; l’entrée dans le jeu commence donc désormais par un choix."
      ],
      [
        "circuits",
        "Anneau Néon et Speedway : deux rythmes différents",
        "L’Anneau Néon propose trois tours sur un tracé sinueux. JackTools Speedway en est le pendant : six tours sur un ovale rapide aux virages relevés. Tribunes, espace intérieur et éclairage forment une arène, pas simplement une route courbée autrement.",
        "Les deux courses réunissent huit véhicules, le joueur partant sixième. Pas de limite de temps ni de bandes de récompense. L’aspiration prend le relais : gagner de la vitesse derrière un véhicule et déboîter au bon moment. Les virages relevés ont aussi rejoint le mode infini, entre façades lumineuses et colonnes aux pulsations douces."
      ],
      [
        "opponents",
        "L’IA doit aussi sortir des situations difficiles",
        "Aux premiers départs, les adversaires voulaient rejoindre trop vite la même trajectoire idéale. Le résultat était un amas de véhicules plutôt qu’un premier virage passionnant. Plus tard, les essais ont révélé un autre problème : plusieurs rivaux pouvaient rester coincés ensemble contre la glissière.",
        "Départ, choix de voie, distances et récupération devaient fonctionner ensemble. Les adversaires vérifient les couloirs libres, freinent devant les obstacles et peuvent reculer pour se dégager. Ils ne sont pas parfaits, mais doivent disputer une course plutôt que simplement suivre leur ligne favorite."
      ],
      [
        "motorcycle",
        "Du dessin à la moto à verrière",
        "Le deuxième véhicule ne devait pas être une voiture plus étroite. L’idée : une moto de course futuriste avec une verrière basse et fermée, un peu comme un petit avion à réaction sur deux roues. Avant la première course est venue la vue véhicule : tourner le vrai modèle 3D, examiner la silhouette et affiner les détails.",
        "La pointe, le carénage et l’arrière se sont rapprochés du dessin par étapes. Un intérieur fermé et un feu stop bien visible ont suivi. La moto est désormais jouable dans les deux modes ; le trafic infini mélange voitures et motos."
      ],
      [
        "lean",
        "La perspective doit accompagner la moto",
        "Une moto qui s’incline alors que la vue reste rigide paraît étrange. Mais des bascules rapides de gauche à droite étaient elles aussi inconfortables. L’inclinaison devait arriver en douceur, avec une caméra suivant une grande partie du mouvement sans tout transmettre directement.",
        "Séparer conduite et présentation a aidé. Le mouvement de base a d’abord été aligné sur celui de la voiture, puis l’inclinaison visible et le mouvement de tête ont été réintroduits progressivement. La verrière a reçu de discrètes bandes suggérant des reflets, plutôt que des réflexions complexes de l’environnement en temps réel."
      ],
      [
        "flicker",
        "Quand toute la scène devient noire",
        "Puis est arrivé le défaut marquant de cette étape : à moto, l’image entière devenait parfois noire un bref instant. La verrière semblait d’abord responsable, mais le problème existait aussi sans verre. Désactiver le mouvement de caméra ne suffisait pas non plus. Les longs essais ont mieux montré le lien avec les changements d’inclinaison.",
        "Plutôt que modifier davantage d’effets à la fois, les différences avec la voiture ont été examinées séparément. Le cockpit moto est désormais dessiné dans ses propres tampons de couleur et de profondeur, puis composé après le halo lumineux du paysage. Inclinaison, mouvement de tête et verrière peuvent rester. C’est une protection ciblée, pas la preuve que chaque hypothèse précédente avait trouvé la cause."
      ],
      [
        "testing",
        "Une meilleure image ne prouve pas tout pour chaque carte graphique",
        "Après de nettes améliorations, de rares images noires ont encore été signalées dans le trafic dense. L’inspection a trouvé des normales de surface invalides à certaines pointes de géométrie écrasée. Elles sont corrigées lors de la création des modèles. Les couleurs invalides ou extrêmes sont aussi interceptées avant le halo à plusieurs étapes, afin de limiter la propagation d’un défaut local à toute la scène.",
        "Les vérifications automatiques couvrent notamment inclinaison, rétroviseurs, trafic mixte rapproché et couleurs volontairement invalides. Elles aident à trouver de vraies faiblesses et à prévenir les régressions, mais ne remplacent pas le retour du navigateur et de la carte où le défaut est apparu. La cause finale de tous les cas signalés n’est donc pas établie définitivement."
      ],
      [
        "next",
        "Les petites règles transforment une route en course",
        "Les graphismes ne sont pas le seul chantier. S’appuyer sur la glissière ne doit pas mener à la victoire : les contacts réduisent la vitesse maximale de la course selon leur violence. En mode infini, bandes de boost, de temps et de réparation ajoutent des choix. Dix paysages et six morceaux musicaux enchaînés apportent de la variété.",
        "La course ne se termine pas pour tous dès que vous franchissez la ligne. Les autres continuent ; leurs temps réels et écarts apparaissent progressivement dans les résultats. Ces retours de vraies parties font avancer le prototype. Il reste un jeu arcade en développement, avec du travail à faire, mais désormais bien plus qu’une route infinie."
      ]
    ]
  }
} satisfies Record<Language,RacerUpdateCopy>;
