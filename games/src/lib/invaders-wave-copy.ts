import type {Language} from './i18n';
const en={summary:'Wave recap',points:'Wave points',accuracy:'Hit rate',intercepted:'Intercepted',bonus:'Wave bonus',next:'Next wave',accuracyHelp:'Enemy hits per fired beam, including armour and bonus ships. Interceptions, supplies and rocks do not count as enemy hits.'};
export const invadersWaveCopy:Record<Language,typeof en>={en,
 de:{summary:'Wellenbilanz',points:'Wellenpunkte',accuracy:'Trefferquote',intercepted:'Abgefangen',bonus:'Wellenbonus',next:'Nächste Welle',accuracyHelp:'Gegnertreffer pro abgefeuertem Strahl, einschließlich Panzerung und Bonusschiffen. Abgefangene Schüsse, Versorgung und Felsen zählen nicht als Gegnertreffer.'},
 es:{summary:'Balance de oleada',points:'Puntos de la oleada',accuracy:'Precisión',intercepted:'Interceptados',bonus:'Bonificación de oleada',next:'Siguiente oleada',accuracyHelp:'Impactos enemigos por rayo disparado, incluidos blindaje y naves de bonificación. Intercepciones, suministros y rocas no cuentan como aciertos al enemigo.'},
 fr:{summary:'Bilan de vague',points:'Points de la vague',accuracy:'Précision',intercepted:'Interceptés',bonus:'Bonus de vague',next:'Vague suivante',accuracyHelp:'Impacts ennemis par rayon tiré, blindage et vaisseaux bonus compris. Interceptions, ravitaillement et rochers ne comptent pas comme impacts ennemis.'}
};
