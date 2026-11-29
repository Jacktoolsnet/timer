import {Group} from 'three';

/** Steering only: tyres and light rings stay fixed; soft highlights suggest motion. */
export function createWheelRig(radius:number){
 const steering=new Group();
 const rolling=new Group();
 steering.add(rolling);
 return {steering,rolling,radius};
}
export type WheelRig=ReturnType<typeof createWheelRig>;
export function updateWheelRig(rig:WheelRig,_distance:number,steerAngle:number){
 rig.steering.rotation.y=steerAngle;
 rig.rolling.rotation.set(0,0,0);
}
