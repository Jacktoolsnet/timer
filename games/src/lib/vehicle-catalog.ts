import type {Language} from './i18n';
/** Both vehicles share the race modes and leaderboard. */
export const VEHICLES=[{id:'future-racer',name:'JackTools Future Racer',model:'jacktools-future-v1'},{id:'future-bike',name:'JackTools Future Bike',model:'jacktools-future-bike-v1'}] as const;
export const DEFAULT_VEHICLE=VEHICLES[0];
export const GARAGE_VEHICLES=VEHICLES.map(vehicle=>({...vehicle,previewOnly:false}));
export type GarageVehicleId=typeof GARAGE_VEHICLES[number]['id'];
export const vehicleCopy:Record<Language,{choose:string;description:string;selected:string;confirm:string;close:string;help:string;front:string;side:string;top:string;reset:string;loading:string;error:string;left:string;right:string;up:string;down:string}>= {
 de:{choose:'Fahrzeug wählen',description:'Elektrischer Zukunftsrennwagen mit geteiltem Frontflügel, breiter Kielnase und leuchtender Y-Signatur.',selected:'Ausgewählt',confirm:'Mit diesem Fahrzeug fahren',close:'Zurück',help:'Pfeiltasten zum Drehen und Neigen · mit Maus oder Finger ziehen',front:'Vorne',side:'Seite',top:'Oben',reset:'Ansicht zurücksetzen',loading:'Fahrzeug wird geladen …',error:'Die 3D-Vorschau ist auf diesem Gerät nicht verfügbar. Dein Fahrzeug ist trotzdem ausgewählt.',left:'Nach links drehen',right:'Nach rechts drehen',up:'Ansicht anheben',down:'Ansicht absenken'},
 en:{choose:'Choose vehicle',description:'Electric future racer with a split front wing, broad keel nose and glowing Y signature.',selected:'Selected',confirm:'Drive this vehicle',close:'Back',help:'Arrow keys to rotate and tilt · drag with mouse or touch',front:'Front',side:'Side',top:'Top',reset:'Reset view',loading:'Loading vehicle …',error:'The 3D preview is unavailable on this device. Your vehicle is still selected.',left:'Rotate left',right:'Rotate right',up:'Raise view',down:'Lower view'},
 es:{choose:'Elegir vehículo',description:'Bólido eléctrico futurista con alerón delantero dividido, morro ancho y firma luminosa en Y.',selected:'Seleccionado',confirm:'Conducir este vehículo',close:'Volver',help:'Flechas para girar e inclinar · arrastra con el ratón o el dedo',front:'Frente',side:'Lateral',top:'Arriba',reset:'Restablecer vista',loading:'Cargando vehículo …',error:'La vista 3D no está disponible en este dispositivo. Tu vehículo sigue seleccionado.',left:'Girar a la izquierda',right:'Girar a la derecha',up:'Elevar vista',down:'Bajar vista'},
 fr:{choose:'Choisir un véhicule',description:'Bolide électrique futuriste avec aileron avant divisé, nez large et signature lumineuse en Y.',selected:'Sélectionné',confirm:'Conduire ce véhicule',close:'Retour',help:'Flèches pour tourner et incliner · glisser avec la souris ou le doigt',front:'Avant',side:'Côté',top:'Dessus',reset:'Réinitialiser la vue',loading:'Chargement du véhicule …',error:'La vue 3D est indisponible sur cet appareil. Votre véhicule reste sélectionné.',left:'Tourner à gauche',right:'Tourner à droite',up:'Relever la vue',down:'Abaisser la vue'}
};

/** Motorcycle description and showroom controls, in all supported languages. */
export const bikePreviewCopy:Record<Language,{description:string;view:string;brakeTest:string}>={
 de:{description:'Elektrisches Rennmotorrad mit geschlossener Jet-Glaskuppel, skulptierter Titanverkleidung und leuchtenden Felgenringen.',view:'Ansehen',brakeTest:'Bremslicht testen'},
 en:{description:'Electric racing motorcycle with a closed jet-style glass canopy, sculpted titanium fairings and glowing wheel rings.',view:'View',brakeTest:'Test brake light'},
 es:{description:'Moto de carreras eléctrica con cúpula de cristal cerrada de estilo jet, carenado de titanio esculpido y aros luminosos.',view:'Ver',brakeTest:'Probar luz de freno'},
 fr:{description:'Moto de course électrique avec verrière fermée de style jet, carénage sculpté en titane et anneaux lumineux sur les roues.',view:'Voir',brakeTest:'Tester le feu stop'}
};
