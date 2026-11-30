/** Rendering/physics contract for both road modes. Bank is radians; +offset is
 * the driver's right. Future elevation/banked sections must use this same frame,
 * never a visual-only roll disconnected from car/rail coordinates. */
export type RoadFrame={x:number;y:number;z:number;heading:number;curvature:number;bank:number};
export type RoadCourse={id:string;version:number;length:number;sample:(distance:number)=>RoadFrame};
export function pointOnRoad(p:RoadFrame,offset=0,height=0){
 const right=offset*Math.cos(p.bank)-height*Math.sin(p.bank),up=offset*Math.sin(p.bank)+height*Math.cos(p.bank);
 return {x:p.x+Math.cos(p.heading)*right,y:p.y+up,z:p.z-Math.sin(p.heading)*right};
}
