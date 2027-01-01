import type {Language} from './i18n.ts';
/** Only actual games and the Racer's in-app selection screens are edge-to-edge.
 * Descriptions, instructions and legal pages retain the normal website layout. */
export const GAME_VIEWPORT_ROUTES={
 'jacktools-racer':'play','jacktools-racer-circuit':'play','jacktools-racer-speedway':'play',
 'jackinvaders':'play','jacktools-robby-quest':'play','jackdoku':'play','jacktools-calcu-fighter':'play',
 'jacktools-racer-modes':'selection','jacktools-racer-circuits':'selection',
} as const;
export const gameViewportMode=(route:string):'play'|'selection'|undefined=>Object.hasOwn(GAME_VIEWPORT_ROUTES,route)?GAME_VIEWPORT_ROUTES[route as keyof typeof GAME_VIEWPORT_ROUTES]:undefined;
export const gameExitCopy:Record<Language,{close:string;title:string;body:string;stay:string;leave:string}>={
 de:{close:'Spiel schließen',title:'Spiel verlassen?',body:'Deine laufende Partie wird beendet. Nicht gespeicherter Fortschritt geht verloren.',stay:'Im Spiel bleiben',leave:'Zur Games-Übersicht'},
 en:{close:'Close game',title:'Leave the game?',body:'Your current game will end. Unsaved progress will be lost.',stay:'Stay in the game',leave:'Back to all games'},
 es:{close:'Cerrar juego',title:'¿Salir del juego?',body:'La partida actual terminará. Se perderá el progreso no guardado.',stay:'Seguir en el juego',leave:'Volver a todos los juegos'},
 fr:{close:'Fermer le jeu',title:'Quitter le jeu ?',body:'La partie en cours se terminera. La progression non enregistrée sera perdue.',stay:'Rester dans le jeu',leave:'Retour aux jeux'},
};
export const GAME_EXIT_REQUEST='jacktools:request-game-exit';
export type GameExitRequest={needsConfirmation:boolean};
/** Synchronous handshake: sample progress first, then pause via the real controller.
 * Opening/cancelling the dialog never publishes, resets or automatically resumes. */
export function connectGameExit(root:EventTarget,session:{hasProgress:()=>boolean;pause:()=>void}){
 const handle=(event:Event)=>{const request=(event as CustomEvent<GameExitRequest>).detail;if(!request)return;request.needsConfirmation=session.hasProgress();session.pause();};
 root.addEventListener(GAME_EXIT_REQUEST,handle);
 return ()=>root.removeEventListener(GAME_EXIT_REQUEST,handle);
}
export const gameExitOpen=()=>!!document.querySelector('#game-exit-dialog[open]');
