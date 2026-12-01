import type {RoadCourse,RoadFrame} from './road-frame.ts';
/** Closed, left-turning stadium oval. Curvature, banking and their first
 * derivatives meet smoothly at every straight/turn transition and lap seam. */
const STRAIGHT=500,RADIUS=400,TURN=Math.PI*RADIUS,RAMP=100;
export const SPEEDWAY_LENGTH=2*(STRAIGHT+TURN),SPEEDWAY_BANK=27*Math.PI/180;
const wrap=(s:number)=>((s%SPEEDWAY_LENGTH)+SPEEDWAY_LENGTH)%SPEEDWAY_LENGTH;
function turnAt(s:number){s=wrap(s+STRAIGHT/2);const local=s%(STRAIGHT+TURN);return local<STRAIGHT?-1:local-STRAIGHT;}
function envelope(s:number){const t=turnAt(s);if(t<0)return 0;const edge=Math.min(t,TURN-t);return edge>=RAMP?1:(1-Math.cos(Math.PI*edge/RAMP))/2;}
function curvature(s:number){return -Math.PI/(TURN-RAMP)*envelope(s);}
const COUNT=Math.ceil(SPEEDWAY_LENGTH/.5),STEP=SPEEDWAY_LENGTH/COUNT;
const table:RoadFrame[]=[{x:430,y:6,z:0,heading:0,curvature:0,bank:0}];
for(let i=1;i<=COUNT;i++){
 const s=(i-1)*STEP,a=table[i-1],yaw=curvature(s+STEP/2)*STEP,heading=a.heading+yaw;
 table.push({x:a.x+Math.sin(a.heading+yaw/2)*STEP,y:6,z:a.z+Math.cos(a.heading+yaw/2)*STEP,heading,curvature:curvature(i*STEP),bank:SPEEDWAY_BANK*envelope(i*STEP)});
}
function sample(distance:number):RoadFrame{
 const q=wrap(distance)/STEP,i=Math.floor(q),t=q-i,a=table[i],b=table[i+1];
 return {x:a.x+(b.x-a.x)*t,y:6,z:a.z+(b.z-a.z)*t,heading:a.heading+(b.heading-a.heading)*t,curvature:curvature(distance),bank:SPEEDWAY_BANK*envelope(distance)};
}
export const SPEEDWAY_COURSE:RoadCourse={id:'jacktools-speedway',version:1,length:SPEEDWAY_LENGTH,sample};
