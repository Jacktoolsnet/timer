/** Shared arcade tyre budget. SI units: m/s², m/s and radians/second. */
export const LATERAL_GRIP=18;
// A green line leaves steering correction room. At +7% (red), grip is exceeded.
export const CORNER_GRIP_RESERVE=.9;
export const STEERING_CURVATURE=.0045;
export function steeringGain(speed:number){
 const lowSpeed=1-Math.max(0,Math.min(1,speed/(180/3.6)));
 return 1+4*lowSpeed*lowSpeed;
}
export function gripSpeed(curvature:number){
 return Math.sqrt(LATERAL_GRIP*CORNER_GRIP_RESERVE/Math.max(1e-10,Math.abs(curvature)));
}
/** Allow both tyre grip and the available steering lock, with correction room. */
export function corneringSpeed(curvature:number,steeringCurvature=STEERING_CURVATURE){
 const gain=Math.abs(curvature)/(steeringCurvature*CORNER_GRIP_RESERVE);
 const steeringLimit=gain<=1?Infinity:180/3.6*Math.max(0,1-Math.sqrt((gain-1)/4));
 return Math.min(gripSpeed(curvature),steeringLimit);
}
/** Steering cannot produce unlimited lateral acceleration at high speed.
 * No bend-dependent push: insufficient turning naturally runs wide in a bend,
 * but an early red braking warning never moves a car on a straight.
 */
export function gripLimitedYaw(requestedYaw:number,speed:number){
 if(speed<=0)return 0;
 const limit=LATERAL_GRIP/speed;
 return Math.max(-limit,Math.min(limit,requestedYaw));
}
