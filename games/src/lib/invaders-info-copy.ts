import type {Language} from './i18n';
const en={controls:'Controls & gameplay',sound:'Music & effects',soundBody:'Six adaptive electronic themes accompany the waves. Music and sound effects can be switched on or off separately in settings.',privacy:'Privacy & safety'};
type Copy=typeof en;
export const invadersInfoCopy:Record<Language,Copy>={
 en,
 de:{controls:'Steuerung & Spielablauf',sound:'Musik & Effekte',soundBody:'Sechs adaptive elektronische Musikthemen begleiten die Wellen. Musik und Soundeffekte lassen sich im Einstellungsmenü getrennt ein- und ausschalten.',privacy:'Datenschutz & Sicherheit'},
 es:{controls:'Controles y dinámica de juego',sound:'Música y efectos',soundBody:'Seis temas electrónicos adaptativos acompañan las oleadas. La música y los efectos de sonido se pueden activar o desactivar por separado en los ajustes.',privacy:'Privacidad y seguridad'},
 fr:{controls:'Commandes et déroulement',sound:'Musique et effets',soundBody:'Six thèmes électroniques adaptatifs accompagnent les vagues. La musique et les effets sonores peuvent être activés ou désactivés séparément dans les paramètres.',privacy:'Confidentialité et sécurité'},
};
