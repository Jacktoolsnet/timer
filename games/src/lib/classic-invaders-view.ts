import {Group,PerspectiveCamera,Vector3} from 'three';
import {PLAYER_Z,type Bolt,type EnemyLaunch} from './classic-invaders-engine.ts';

// The whole battle hangs above a reclined gunner. No horizon, pitch or tilted board.
export const CLASSIC_VIEW_CENTER_Z=-2.5-PLAYER_Z;
export const CLASSIC_EYE_Y=-35;
// Leave more room between the reclined gunner and protective boulders.
export const CLASSIC_ROCK_BASE_HEIGHT=29.2;
export const CLASSIC_ROCK_IMPACT_HEIGHT=31.6;
export function orientClassicBattle(battle:Group){
 // A proper half-turn (not a reflection) keeps logical left/right correct when
 // viewing the playfield from underneath, and preserves the original map view.
 battle.rotation.set(0,0,Math.PI);
}
export const CLASSIC_SPACE_LATERAL_SCALE=1.6;
export function positionClassicCockpit(camera:PerspectiveCamera,playerX:number,lateralScale=1){
 camera.up.set(0,0,-1); // Must not be parallel to the +Y viewing direction.
 camera.position.set(-playerX*lateralScale,CLASSIC_EYE_Y,CLASSIC_VIEW_CENTER_Z);
 camera.lookAt(-playerX*lateralScale,0,CLASSIC_VIEW_CENTER_Z);
 camera.updateMatrixWorld();
}

/** Continuous shot/ship path through a volume, not a second flat game board.
 * Positive local Y is closer to the reclined gunner after the battle half-turn. */
export function classicFlightHeight(z:number){
 if(z>=11)return 16+17*Math.min(1,(z-11)/6);
 if(z>=7)return 16;
 return Math.max(-13,16+(z-7)*.9);
}
/** Readable formation order with real perspective depth. Protective boulders
 * use classicRockPoint instead: they sit directly over the rail, much closer. */
export function classicSpacePoint(x:number,z:number,height=classicFlightHeight(z),target=new Vector3()){
 const distance=-CLASSIC_EYE_Y-height,ratio=distance/-CLASSIC_EYE_Y;
 return target.set(x,height,-2.5+(z+2.5)*ratio);
}

/** Protective boulders are directly over the gunner's rail, not parked below the
 * fleet on a distant presentation board. Their full solid volume occludes it. */
export function classicRockPoint(x:number,z:number,height:number,target=new Vector3()){
 return target.set(x,height,-2.5+(z-9.17)*2.1);
}

export function classicFormationProgress(aliens:ReadonlyArray<{z:number;row:number}>){
 const a=aliens[0];return a?a.z-(-18+a.row*3.1):0;
}
/** Each column is a depth stack. Rows differ in altitude, not screen height. */
export function classicStackHeight(z:number,progress:number){
 const frontZ=Math.min(PLAYER_Z-.1,-8.7+progress),frontHeight=classicFlightHeight(frontZ);
 return Math.min(33,z>=frontZ?frontHeight+(33-frontHeight)*(z-frontZ)/(PLAYER_Z-frontZ):frontHeight+(z-frontZ)*(6/3.1));
}
/** Align a column's layers along its upward sightline. Higher ships are farther
 * away and naturally hidden by the solid belly of the lowest surviving ship.
 * Preserve the initial central sightline as depth changes. A fixed eight-metre
 * offset would grow in screen space and push approaching ships off the top. */
export function classicStackPoint(x:number,z:number,playerX:number,progress:number,target=new Vector3()){
 const frontHeight=classicFlightHeight(Math.min(PLAYER_Z-.1,-8.7+progress)),height=classicStackHeight(z,progress),ratio=(-CLASSIC_EYE_Y-height)/(-CLASSIC_EYE_Y-frontHeight);
 const distance=-CLASSIC_EYE_Y-height,initialDistance=-CLASSIC_EYE_Y-classicFlightHeight(-8.7);
 return target.set(playerX+(x-playerX)*ratio,height,CLASSIC_VIEW_CENTER_Z+PLAYER_Z-8*distance/initialDistance);
}


/** Snapshot muzzle position for a projectile first seen after its shooter died. */
export function classicHostileMuzzle(launch:EnemyLaunch,heavy:boolean,target=new Vector3()){
 classicStackPoint(launch.alienX,launch.alienZ,launch.playerX,launch.progress,target);
 target.x+=launch.muzzleX;target.y+=heavy?1.56:1.18;target.z+=heavy?.68:.64;return target;
}
/** Fixed launch-to-impact ray, never re-aimed at the live player or formation.
 * The stacking perspective moves upper hulls away from their map X. Capturing
 * their muzzle once reconciles that projection with the unchanged impact column. */
export function classicHostileBoltPoint(b:Bolt,playerX:number,progress:number,target=new Vector3(),origin?:Vector3,z=b.z){
 if(b.launch){
  if(origin)target.copy(origin);else classicHostileMuzzle(b.launch,!!b.heavy,target);
  const t=(z-b.launch.alienZ-1)/Math.max(.01,PLAYER_Z-b.launch.alienZ-1),sx=target.x,sy=target.y,sz=target.z;
  const impactZ=CLASSIC_VIEW_CENTER_Z+PLAYER_Z-16/(-CLASSIC_EYE_Y-classicFlightHeight(-8.7))+2;
  return target.set(sx+(b.x-sx)*t,sy+(33-sy)*t,sz+(impactZ-sz)*t);
 }
 // Synthetic/legacy bolts without a launch snapshot keep the fixed-column view.
 classicStackPoint(b.x,z,playerX,progress,target);target.x=b.x;
 const frontDistance=-CLASSIC_EYE_Y-classicFlightHeight(Math.min(PLAYER_Z-.1,-8.7+progress));
 target.z+=2*(1-Math.max(0,Math.min(1,(-CLASSIC_EYE_Y-target.y-2)/Math.max(.1,frontDistance-2))));return target;
}
