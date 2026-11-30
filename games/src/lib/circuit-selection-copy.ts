import type {Language} from './i18n';

const en={change:'Change circuit',title:'Choose your circuit',intro:'Explore the track, then take your place on the grid.',description:'A flowing outer section, tight turns and a technical infield. Find your braking points and race for the podium.',laps:'Laps',cars:'Cars',grid:'Starting position',select:'Choose circuit',available:'Available circuit'};
type Copy={ [K in keyof typeof en]:string };
export const circuitSelectionCopy:Record<Language,Copy>={
 en,
 de:{change:'Strecke wechseln',title:'Wähle Deine Rundstrecke',intro:'Entdecke den Kurs und sichere Dir Deinen Platz in der Startaufstellung.',description:'Ein flüssiger Außenabschnitt, enge Kurven und ein technisches Infield. Finde Deine Bremspunkte und kämpfe ums Podium.',laps:'Runden',cars:'Fahrzeuge',grid:'Startplatz',select:'Rundstrecke wählen',available:'Verfügbare Rundstrecke'},
 es:{change:'Cambiar circuito',title:'Elige tu circuito',intro:'Descubre el trazado y ocupa tu lugar en la parrilla.',description:'Una sección exterior fluida, curvas cerradas y un sector interior técnico. Encuentra tus puntos de frenada y lucha por el podio.',laps:'Vueltas',cars:'Coches',grid:'Posición de salida',select:'Elegir circuito',available:'Circuito disponible'},
 fr:{change:'Changer de circuit',title:'Choisissez votre circuit',intro:'Découvrez le tracé, puis prenez votre place sur la grille.',description:'Une section extérieure fluide, des virages serrés et un secteur intérieur technique. Trouvez vos points de freinage et visez le podium.',laps:'Tours',cars:'Voitures',grid:'Position de départ',select:'Choisir un circuit',available:'Circuit disponible'},
};
