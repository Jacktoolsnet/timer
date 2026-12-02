/** Shared vehicle dimensions and handling. Pure: safe in simulation and tests. */
export type VehicleId='future-racer'|'future-bike';
// Both vehicles deliberately share the same driving dynamics. Only the physical
// envelope differs, so motorcycle collisions still match the visible model.
const SHARED_HANDLING={acceleration:1,steering:1,response:11};
export const vehicleProfile=(id?:VehicleId)=>({...SHARED_HANDLING,...(id==='future-bike'
 ? {width:1.05,length:3.6}
 : {width:2.75,length:5.2})});
export const trafficVehicle=(index:number):VehicleId=>index%3===1?'future-bike':'future-racer';
export const contactWidth=(a?:VehicleId,b?:VehicleId)=>(vehicleProfile(a).width+vehicleProfile(b).width)/2;
export const contactLength=(a?:VehicleId,b?:VehicleId)=>(vehicleProfile(a).length+vehicleProfile(b).length)/2;
/** Bank-relative lean, capped for readability. No cosmetic wobble at rest. */
export function bikeLean(speed:number,lateralG:number){
 if(!Number.isFinite(speed)||!Number.isFinite(lateralG)||!speed||!lateralG)return 0;
 return Math.max(-.64,Math.min(.64,Math.atan(lateralG)*Math.min(1,Math.abs(speed)/10)));
}
