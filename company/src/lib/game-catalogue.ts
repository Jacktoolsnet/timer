import dokuCopy from './jackdoku-company.json' with { type: 'json' };
import robbyCopy from './robby-company.json' with { type: 'json' };
import type {Language} from './i18n';
export const gameIds=['jacktools-racer','jackinvaders','jacktools-robby-quest','jackdoku'] as const;
export type GameId=typeof gameIds[number];
const copy={
 de:{heading:'Dein nächstes Abenteuer.',discover:'Unsere Spiele entdecken',play:'Spiel öffnen',details:'Mehr über das Spiel',about:'Das erwartet dich',controls:'So spielst du',notice:'Gut zu wissen',noticeText:'Die Spiele laufen auf games.jacktools.net. Dort findest du die aktuellen Spielmodi, Steuerung sowie Datenschutz- und Nutzungshinweise. Die Spiele werden weiterentwickelt; Funktionen und Level können sich ändern.',back:'Alle Games',
 invaders:['Die Erde braucht deinen Highscore.','Steuere dein Raumschiff, weiche Angriffen aus und halte die gegnerischen Formationen auf. JackInvaders bringt das klassische Arcade-Prinzip direkt in deinen Browser.','Wähle auf der Spielseite zwischen der klassischen Variante und dem räumlichen Orbital-Modus. Schau auf Gegner und Geschosse, nutze freie Lücken und versuche, deine nächste Runde besser zu spielen.','Die Spielseite erklärt Tastatur- und Touch-Steuerung. Starte bewusst und pausiere, wenn du eine Unterbrechung brauchst.','Vorschau der klassischen JackInvaders-Variante.'],
 robby:[robbyCopy.de.pitch,robbyCopy.de.summary,robbyCopy.de.intro,robbyCopy.de.controls,robbyCopy.de.caption]},
 en:{heading:'Your next adventure.',discover:'Discover our games',play:'Open game',details:'More about the game',about:'What awaits you',controls:'How to play',notice:'Good to know',noticeText:'The games run on games.jacktools.net, where you will find current modes, controls, privacy and usage notices. Development continues, so features and levels may change.',back:'All games',
 invaders:['Earth needs your high score.','Pilot your spacecraft, dodge attacks and stop enemy formations. JackInvaders brings classic arcade action straight to your browser.','Choose the classic variant or the spatial Orbital mode on the game page. Watch enemies and projectiles, use gaps and try to improve with each round.','The game page explains keyboard and touch controls. Start when you are ready and pause when you need a break.','Preview of the classic JackInvaders variant.'],
 robby:[robbyCopy.en.pitch,robbyCopy.en.summary,robbyCopy.en.intro,robbyCopy.en.controls,robbyCopy.en.caption]},
 es:{heading:'Tu próxima aventura.',discover:'Descubre nuestros juegos',play:'Abrir juego',details:'Más sobre el juego',about:'Qué te espera',controls:'Cómo jugar',notice:'Información útil',noticeText:'Los juegos están en games.jacktools.net, con modos, controles y avisos de privacidad y uso actualizados. Siguen en desarrollo; funciones y niveles pueden cambiar.',back:'Todos los juegos',
 invaders:['La Tierra necesita tu récord.','Pilota tu nave, esquiva ataques y detén formaciones enemigas. JackInvaders lleva la acción arcade clásica a tu navegador.','Elige la variante clásica o el modo espacial Orbital en la página del juego. Observa enemigos y proyectiles, aprovecha los huecos e intenta mejorar en cada ronda.','La página explica los controles de teclado y táctiles. Empieza cuando estés preparado y pausa cuando necesites un descanso.','Vista previa de la variante clásica de JackInvaders.'],
 robby:[robbyCopy.es.pitch,robbyCopy.es.summary,robbyCopy.es.intro,robbyCopy.es.controls,robbyCopy.es.caption]},
 fr:{heading:'Votre prochaine aventure.',discover:'Découvrir nos jeux',play:'Ouvrir le jeu',details:'En savoir plus',about:'Ce qui vous attend',controls:'Comment jouer',notice:'Bon à savoir',noticeText:'Les jeux sont sur games.jacktools.net, avec les modes, commandes et notices de confidentialité et d’utilisation à jour. Leur développement continue ; fonctions et niveaux peuvent évoluer.',back:'Tous les jeux',
 invaders:['La Terre attend votre record.','Pilotez votre vaisseau, évitez les attaques et arrêtez les formations ennemies. JackInvaders apporte l’action arcade classique dans votre navigateur.','Choisissez la variante classique ou le mode spatial Orbital sur la page du jeu. Observez les ennemis et projectiles, profitez des ouvertures et progressez à chaque partie.','La page explique les commandes au clavier et tactiles. Commencez quand vous êtes prêt et faites une pause si nécessaire.','Aperçu de la variante classique de JackInvaders.'],
 robby:[robbyCopy.fr.pitch,robbyCopy.fr.summary,robbyCopy.fr.intro,robbyCopy.fr.controls,robbyCopy.fr.caption]}
};
export const catalogueCopy=(lang:Language)=>copy[lang];
export function gameCatalogue(lang:Language){
 const t=copy[lang],doku=dokuCopy[lang];
 return [
  {id:'jacktools-racer' as const,name:'JackTools Racer',image:'/images/games/jacktools-racer-concept.png',width:1672,height:941,play:`https://games.jacktools.net/${lang}/jacktools-racer-modes/`,content:null},
  {id:'jackinvaders' as const,name:'JackInvaders',image:'/images/games/jackinvaders-classic-preview.png',width:1150,height:780,play:`https://games.jacktools.net/${lang}/jackinvaders-info/`,content:t.invaders},
  {id:'jacktools-robby-quest' as const,name:'JackTools Robby Quest',image:'/images/games/robby-quest-chapter8-level76.png',width:1920,height:1200,play:`https://games.jacktools.net/${lang}/jacktools-robby-quest/`,content:t.robby},
  {id:'jackdoku' as const,name:'JackDoku',image:'/images/games/jackdoku-preview.png',width:1200,height:750,play:`https://games.jacktools.net/${lang}/jackdoku/`,content:[doku.pitch,doku.summary,doku.intro,doku.controls,doku.caption]},
 ];
}
