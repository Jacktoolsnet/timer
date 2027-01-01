/** Descriptive search metadata and visible headings for the published tools. */
type Language = 'de' | 'en' | 'es' | 'fr';
type Tool = 'metronome' | 'countdown' | 'pomodoro' | 'interval' | 'clock' | 'stopwatch' | 'breathe' | 'relax' | 'lava';
type Copy = { title: string; heading: string; description: string };
export const toolSeo: Record<Tool, Record<Language, Copy>> = {
 metronome: {
  de:{"title":"Online-Metronom mit Tap Tempo & Lückenmodus","heading":"Online-Metronom mit Tap Tempo und Lückenmodus","description":"Übe mit 20–300 BPM, eigenen Akzenten und Unterteilungen. Tippe dein Tempo ein und trainiere mit dem Lückenmodus dein Taktgefühl. Direkt im Browser."},
  en:{"title":"Online metronome with tap tempo & gap practice","heading":"Online metronome with tap tempo and gap practice","description":"Practice at 20–300 BPM with custom accents and subdivisions. Tap your tempo and train your timing with gap practice, directly in your browser."},
  es:{"title":"Metrónomo online con tap tempo y silencios","heading":"Metrónomo online con tap tempo y práctica con silencios","description":"Practica entre 20 y 300 BPM con acentos y subdivisiones. Marca tu tempo y entrena el pulso con silencios, directamente en el navegador."},
  fr:{"title":"Métronome en ligne avec tap tempo et silences","heading":"Métronome en ligne avec tap tempo et silences","description":"Travaillez de 20 à 300 BPM avec accents et subdivisions. Tapez votre tempo et entraînez votre régularité avec des silences, dans votre navigateur."},
 },

 lava: {
  de:{"title": "Lavalampe online – animierte Lava", "heading": "Online-Lavalampe zum Entspannen", "description": "Beobachte weich fließende Lava in neun Farbwelten inklusive Regenbogen und Metallen. Passe Tempo und Helligkeit an und nutze die Fokusansicht. Kostenlos im Browser, ohne Anmeldung."},
  en:{"title": "Online lava lamp – flowing animation", "heading": "Online lava lamp for a quiet break", "description": "Watch softly flowing lava in nine colour palettes including rainbow and metals. Adjust speed and brightness or switch to focus view. Free in your browser, with no sign-up."},
  es:{"title": "Lámpara de lava online – animación", "heading": "Lámpara de lava online para desconectar", "description": "Observa lava en movimiento suave con nueve paletas con arcoíris, metales y brillo de aceite. Ajusta velocidad y brillo y activa la vista de enfoque. Gratis en el navegador, sin registro."},
  fr:{"title": "Lampe à lave en ligne – animation", "heading": "Lampe à lave en ligne pour une pause", "description": "Regardez la lave évoluer doucement dans neuf palettes avec arc-en-ciel, métaux et reflets d’huile. Réglez vitesse et luminosité et activez la vue concentration. Gratuit dans le navigateur, sans inscription."},
 },
 countdown: {
  de:{title:'Online-Countdown-Timer',heading:'Online-Countdown-Timer',description:'Stelle deinen Countdown frei ein: mit Signalton, analoger oder digitaler Anzeige und Fokusansicht. Kostenlos im Browser, ohne Anmeldung.'},
  en:{title:'Online countdown timer',heading:'Online countdown timer',description:'Set your own countdown with sound alerts, analog or digital display and focus view. Free in your browser, with no sign-up.'},
  es:{title:'Temporizador de cuenta atrás online',heading:'Temporizador de cuenta atrás online',description:'Configura tu cuenta atrás con avisos sonoros, vista analógica o digital y modo de concentración. Gratis en el navegador y sin registro.'},
  fr:{title:'Minuteur en ligne – compte à rebours',heading:'Minuteur et compte à rebours en ligne',description:'Réglez votre compte à rebours avec un signal sonore, un affichage analogique ou numérique et une vue concentration. Gratuit, sans inscription.'},
 },
 pomodoro: {
  de:{title:'Pomodoro-Timer online – Fokus & Pausen',heading:'Pomodoro-Timer für Fokus und Pausen',description:'Plane Fokuszeiten, kurze und lange Pausen mit deinem Pomodoro-Timer. Ruhige Minutenanzeige, optionale Sekunden und Fokusansicht. Kostenlos ohne Anmeldung.'},
  en:{title:'Online Pomodoro timer – focus & breaks',heading:'Pomodoro timer for focus and breaks',description:'Plan focus sessions, short breaks and long breaks. A calm minutes-only display, optional seconds and focus view. Free Pomodoro timer, no sign-up.'},
  es:{title:'Temporizador Pomodoro online – enfoque y descansos',heading:'Temporizador Pomodoro para concentrarte',description:'Organiza sesiones de concentración y descansos cortos y largos. Vista tranquila en minutos, segundos opcionales y modo de concentración. Gratis, sin registro.'},
  fr:{title:'Minuteur Pomodoro en ligne – concentration et pauses',heading:'Minuteur Pomodoro pour travailler et faire des pauses',description:'Organisez vos séances de concentration et vos pauses courtes ou longues. Affichage en minutes, secondes en option et vue concentration. Gratuit, sans inscription.'},
 },
 interval: {
  de:{title:'Intervalltimer online – Aktivphasen & Pausen',heading:'Intervalltimer für Aktivphasen und Pausen',description:'Stelle Vorbereitung, Aktivzeit, Pausen und Runden ein. Dein Intervalltimer wechselt die Phasen automatisch – mit Signaltönen und Fokusansicht. Kostenlos.'},
  en:{title:'Online interval timer – activity & breaks',heading:'Interval timer for activities and breaks',description:'Set preparation, active time, breaks and rounds. Your interval timer advances automatically, with sound alerts and focus view. Free, no sign-up.'},
  es:{title:'Temporizador de intervalos online',heading:'Temporizador de intervalos y pausas',description:'Ajusta preparación, actividad, pausas y rondas. Las fases avanzan automáticamente, con señales sonoras y modo de concentración. Gratis y sin registro.'},
  fr:{title:'Minuteur par intervalles en ligne',heading:'Minuteur pour activités et pauses par intervalles',description:'Réglez la préparation, les phases actives, les pauses et les tours. Les phases changent automatiquement, avec signaux sonores et vue concentration. Gratuit.'},
 },
 clock: {
  de:{"title":"Online-Uhr mit Datum und Zeitzonen","heading":"Online-Uhr mit Datum und Zeitzonen","description":"Zeige Uhrzeit und Datum analog, digital oder mit Klappzahlen an. Wähle eine Zeitzone, passe die Ansicht an oder übertrage die Uhr auf einen anderen Browser-Bildschirm."},
  en:{"title":"Online clock with date and time zones","heading":"Online clock with date and time zones","description":"Display the time and date with analog, digital or flip-clock views. Choose a time zone, customise the display or stream the clock to another browser screen."},
  es:{"title":"Reloj online con fecha y zonas horarias","heading":"Reloj online con fecha y zonas horarias","description":"Muestra la hora y la fecha con vistas analógica, digital o de láminas. Elige la zona horaria, personaliza la vista o transmite el reloj a otra pantalla con navegador."},
  fr:{"title":"Horloge en ligne avec date et fuseaux horaires","heading":"Horloge en ligne avec date et fuseaux horaires","description":"Affichez heure et date avec des vues analogique, numérique ou à palettes. Choisissez un fuseau, personnalisez l’affichage ou diffusez vers un autre écran avec navigateur."},
 },
 stopwatch: {
  de:{title:'Online-Stoppuhr mit Rundenzeiten & CSV-Export',heading:'Online-Stoppuhr mit Rundenzeiten',description:'Miss deine Zeit, halte Runden- und Gesamtzeiten fest und exportiere sie als CSV. Analoge oder digitale Ansicht und Fokusmodus. Kostenlos ohne Anmeldung.'},
  en:{title:'Online stopwatch with lap times & CSV export',heading:'Online stopwatch with lap times',description:'Measure elapsed time, record laps and totals, and export them as CSV. Choose analog or digital display and focus view. Free, no sign-up.'},
  es:{title:'Cronómetro online con vueltas y exportación CSV',heading:'Cronómetro online con tiempos por vuelta',description:'Mide el tiempo, registra vueltas y totales y expórtalos en CSV. Vista analógica o digital y modo de concentración. Gratis y sin registro.'},
  fr:{title:'Chronomètre en ligne avec tours et export CSV',heading:'Chronomètre en ligne avec temps par tour',description:'Mesurez le temps écoulé, enregistrez les tours et les totaux et exportez-les en CSV. Vue analogique ou numérique et mode concentration. Gratuit.'},
 },
 breathe: {
  de:{title:'Atemübungen online – Box Breathing & 4–7–8',heading:'Atemübungen online mit Breathe',description:'Kostenlose Atemhilfe mit Animation: Box Breathing, 4–7–8 und eigene Rhythmen. Dauer und Tempo anpassen, direkt im Browser ohne Anmeldung.'},
  en:{title:'Online breathing exercises – box breathing & 4–7–8',heading:'Online breathing exercises with Breathe',description:'A free animated breathing guide with box breathing, 4–7–8 and custom rhythms. Adjust duration and pace, directly in your browser with no sign-up.'},
  es:{title:'Ejercicios de respiración online – cuadrada y 4–7–8',heading:'Ejercicios de respiración online con Breathe',description:'Guía de respiración animada y gratuita: respiración cuadrada, 4–7–8 y ritmos propios. Ajusta la duración y el ritmo en tu navegador, sin registro.'},
  fr:{title:'Exercices de respiration en ligne – carrée et 4–7–8',heading:'Exercices de respiration en ligne avec Breathe',description:'Guide animé gratuit : respiration carrée, 4–7–8 et rythmes personnalisés. Réglez la durée et la cadence dans votre navigateur, sans inscription.'},
 },
 relax: {
  de:{title:'Naturgeräusche & Entspannungsklänge online',heading:'Naturgeräusche und sanfte Klänge mit Relax',description:'Mische Regen, Meeresrauschen und sanfte Instrumente zu deiner Klanglandschaft. Mit eigenen Lautstärken, Animationen und Schlafmodus. Kostenlos ohne Anmeldung.'},
  en:{title:'Nature sounds & relaxing soundscapes online',heading:'Nature sounds and gentle soundscapes with Relax',description:'Mix rain, ocean sounds and gentle instruments into your own soundscape. Adjust volumes, animations and sleep mode. Free in your browser, no sign-up.'},
  es:{title:'Sonidos de la naturaleza y relajación online',heading:'Sonidos de la naturaleza con Relax',description:'Combina lluvia, olas e instrumentos suaves en tu paisaje sonoro. Ajusta volúmenes, animaciones y modo de sueño. Gratis en tu navegador, sin registro.'},
  fr:{title:'Sons de la nature et ambiances relaxantes en ligne',heading:'Sons de la nature et ambiances douces avec Relax',description:'Mélangez pluie, vagues et instruments doux. Réglez les volumes, les animations et le mode sommeil pour votre ambiance sonore. Gratuit, sans inscription.'},
 },
};
