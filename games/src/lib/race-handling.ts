/** Shared arcade tyre budget. SI units: m/s², m/s and radians/second. */
export const LATERAL_GRIP=18;
// A green line leaves steering correction room. At +7% (red), grip is exceeded.
export const CORNER_GRIP_RESERVE=.9;
export function gripSpeed(curvature:number){
 return Math.sqrt(LATERAL_GRIP*CORNER_GRIP_RESERVE/Math.max(1e-10,Math.abs(curvature)));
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
