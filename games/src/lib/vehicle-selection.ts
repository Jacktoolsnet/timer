import type {VehicleId} from './race-vehicle.ts';
export const VEHICLE_STORAGE_KEY='jacktools-racer-vehicle-v1';
let memory:VehicleId|undefined;
export function validVehicle(value:unknown):VehicleId{return value==='future-bike'?'future-bike':'future-racer';}
export function selectedVehicle():VehicleId{
 if(memory)return memory;
 try{return validVehicle(localStorage.getItem(VEHICLE_STORAGE_KEY));}catch{return 'future-racer';}
}
export function selectVehicle(id:VehicleId){
 memory=validVehicle(id);
 try{localStorage.setItem(VEHICLE_STORAGE_KEY,memory);}catch{/* Session selection still works without storage. */}
 window.dispatchEvent(new CustomEvent('racer:vehicle',{detail:memory}));
}
