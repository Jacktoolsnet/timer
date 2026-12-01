import * as THREE from 'three';
import {endlessSurface,roadBank} from './race-course.ts';
/** Surface tangents include height changes as the banking rolls in and out.
 * Shared by camera, opponents and mirrors; no arbitrary camera-only tilt. */
export function endlessPose(distance:number,offset:number,heading:number,seed=8417){
 const q=-offset,p=endlessSurface(distance,q,0,seed),a=endlessSurface(distance-.5,q,0,seed),b=endlessSurface(distance+.5,q,0,seed),bank=roadBank(distance,seed);
 const across=new THREE.Vector3(Math.cos(bank),Math.sin(bank),0);
 const tangent=new THREE.Vector3(b.x-a.x,b.y-a.y,1).normalize();
 const up=new THREE.Vector3().crossVectors(tangent,across).normalize();
 const forward=new THREE.Vector3(-Math.sin(heading),0,Math.cos(heading));
 forward.y=-(up.x*forward.x+up.z*forward.z)/up.y;forward.normalize();
 const right=new THREE.Vector3().crossVectors(up,forward).normalize();
 return {position:new THREE.Vector3(p.x,p.y,0),up,forward,right};
}
