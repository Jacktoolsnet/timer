export const DEFAULT_ORBIT={yaw:.65,pitch:.3};
export type VehicleOrbit={yaw:number;pitch:number};
export function moveVehicleOrbit(view:VehicleOrbit,yaw:number,pitch:number):VehicleOrbit{
 return {yaw:((view.yaw+yaw)%(Math.PI*2)+Math.PI*2)%(Math.PI*2),pitch:Math.max(.06,Math.min(Math.PI/2-.015,view.pitch+pitch))};
}
export function vehicleView(view:string):VehicleOrbit{
 return view==='front'?{yaw:0,pitch:.12}:view==='side'?{yaw:Math.PI/2,pitch:.12}:view==='top'?{yaw:0,pitch:Math.PI/2-.015}:{...DEFAULT_ORBIT};
}
