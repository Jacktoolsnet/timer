export const STANDARD_GRAVITY=9.80665,G_METER_MAX=5,G_METER_SEGMENTS=9;
export type GForces={longitudinal:number;lateral:number;total:number};
export const emptyGForces=():GForces=>({longitudinal:0,lateral:0,total:0});

/** Horizontal manoeuvre G, not the stationary 1 g of gravity. Measure changes
 * of the actual world-space velocity, not pedal/steering input. Project onto
 * the car's average heading, including the real grip-limited yaw. The display
 * saturates at 5 g so instantaneous arcade collisions cannot swamp it for ages.
 */
export function stepGForces(previous:GForces,oldSpeed:number,oldHeading:number,speed:number,heading:number,dt:number):GForces{
 if(!Number.isFinite(dt)||dt<=0)return previous;
 const finite=(n:number)=>Number.isFinite(n)?n:0;
 oldSpeed=finite(oldSpeed);speed=finite(speed);oldHeading=finite(oldHeading);heading=finite(heading);
 const x=(speed*Math.sin(heading)-oldSpeed*Math.sin(oldHeading))/dt/STANDARD_GRAVITY;
 const z=(speed*Math.cos(heading)-oldSpeed*Math.cos(oldHeading))/dt/STANDARD_GRAVITY;
 const angle=(oldHeading+heading)/2;
 let longitudinal=x*Math.sin(angle)+z*Math.cos(angle),lateral=x*Math.cos(angle)-z*Math.sin(angle);
 const blend=1-Math.exp(-dt/.1);
 longitudinal=previous.longitudinal+(longitudinal-previous.longitudinal)*blend;
 lateral=previous.lateral+(lateral-previous.lateral)*blend;
 const total=Math.hypot(longitudinal,lateral),scale=total>G_METER_MAX?G_METER_MAX/total:1;
 longitudinal*=scale;lateral*=scale;
 return {longitudinal,lateral,total:Math.hypot(longitudinal,lateral)};
}
export function gMeterReading(total:number){
 const value=Math.round(Math.max(0,Math.min(G_METER_MAX,Number.isFinite(total)?total:0))*10)/10;
 return {value,label:value.toFixed(1)+' G',segments:Math.min(G_METER_SEGMENTS,Math.ceil(value/G_METER_MAX*G_METER_SEGMENTS))};
}
export function gLedColor(index:number,segments:number){
 if(index>=segments)return '#142333';
 const level=(index+1)*G_METER_MAX/G_METER_SEGMENTS;
 return level<=2?'#13d8ed':level<=3.5?'#ffb957':'#ff3858';
}

/** Both axes grow outwards from LED 4. Positive is right/up; negative left/down.
 * Cornering has a 2 G scale (the grip limit is ~1.8 G), longitudinal a 5 G scale.
 */
export const LATERAL_G_MAX=2;
export function signedGReading(force:number){
 const value=Math.round(Math.max(-G_METER_MAX,Math.min(G_METER_MAX,Number.isFinite(force)?force:0))*10)/10;
 return Object.is(value,-0)?0:value;
}
export function centeredGColor(index:number,force:number,max=G_METER_MAX){
 if(index===4)return '#809aaa';
 const value=signedGReading(force),offset=index-4;
 const count=Math.min(4,Math.ceil(Math.abs(value)/max*4));
 if(!value||Math.sign(offset)!==Math.sign(value)||Math.abs(offset)>count)return '#142333';
 const level=Math.abs(offset)/4;
 return level<=.4?'#13d8ed':level<=.7?'#ffb957':'#ff3858';
}
