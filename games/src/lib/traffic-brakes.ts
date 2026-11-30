/** Observe actual simulated movement, not the driver's unconstrained target pace. */
export type TrafficBrake={level:0|1|2;hold:number};
export function stepTrafficBrake(previousSpeed:number,speed:number,dt:number,previous?:TrafficBrake):TrafficBrake{
 if(dt<=0)return previous??{level:0,hold:0};
 const deceleration=(previousSpeed-speed)/dt;
 const level:0|1|2=deceleration>=6.5?2:deceleration>=.6?1:0;
 const hold=Math.max(0,(previous?.hold??0)-dt);
 // A short release hold avoids one-frame warnings and flickering at thresholds.
 if(level===2)return {level:2,hold:.35};
 if(level===1)return previous?.level===2&&hold>0?{level:2,hold}:{level:1,hold:.35};
 return hold>0?{level:previous!.level,hold}:{level:0,hold:0};
}
/** Two pulses/second, simulation-clock based (frozen on pause). Reduced motion
 * keeps the warning steadily lit. A dim red baseline never vanishes entirely. */
export function trafficBrakeBrightness(brake:TrafficBrake|undefined,time:number,reducedMotion=false){
 if(!brake?.level)return .55;
 if(brake.level===1||reducedMotion)return 4;
 return ((time% .5)+.5)% .5<.25?5:.55;
}
