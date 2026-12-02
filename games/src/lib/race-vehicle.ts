/** Shared vehicle dimensions and handling. Pure: safe in simulation and tests. */
export type VehicleId='future-racer'|'future-bike';
export const vehicleProfile=(id?:VehicleId)=>id==='future-bike'
 ? {width:1.05,length:3.6,acceleration:1.12,steering:1.10,response:14}
 : {width:2.75,length:5.2,acceleration:1,steering:1,response:11};
export const trafficVehicle=(index:number):VehicleId=>index%3===1?'future-bike':'future-racer';
export const contactWidth=(a?:VehicleId,b?:VehicleId)=>(vehicleProfile(a).width+vehicleProfile(b).width)/2;
export const contactLength=(a?:VehicleId,b?:VehicleId)=>(vehicleProfile(a).length+vehicleProfile(b).length)/2;
/** Bank-relative lean, capped for readability. No cosmetic wobble at rest. */
export function bikeLean(speed:number,lateralG:number){
 if(!Number.isFinite(speed)||!Number.isFinite(lateralG)||!speed||!lateralG)return 0;
 return Math.max(-.64,Math.min(.64,Math.atan(lateralG)*Math.min(1,Math.abs(speed)/10)));
}
