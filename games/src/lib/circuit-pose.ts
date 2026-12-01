import {coursePoint} from './circuit-course.ts';
import type {RoadCourse} from './road-frame.ts';
type Vec={x:number;y:number;z:number};
const unit=(v:Vec)=>{const l=Math.hypot(v.x,v.y,v.z)||1;return {x:v.x/l,y:v.y/l,z:v.z/l};};
const cross=(a:Vec,b:Vec)=>({x:a.y*b.z-a.z*b.y,y:a.z*b.x-a.x*b.z,z:a.x*b.y-a.y*b.x});
/** Same sampled surface for car bodies, the driver's eye and rear-view cameras.
 * Includes grade on banking transitions; not merely a roll applied to an image. */
export function circuitPose(course:RoadCourse,s:number,offset:number,heading=course.sample(s).heading){
 const p=coursePoint(course,s,offset),a=coursePoint(course,s-.5,offset),b=coursePoint(course,s+.5,offset),l=coursePoint(course,s,offset-.5),r=coursePoint(course,s,offset+.5);
 const tangent={x:a.x-b.x,y:b.y-a.y,z:b.z-a.z},across={x:l.x-r.x,y:r.y-l.y,z:r.z-l.z};
 const up=unit(cross(across,tangent));
 const fx=-Math.sin(heading),fz=Math.cos(heading),forward=unit({x:fx,y:-(up.x*fx+up.z*fz)/Math.max(.3,up.y),z:fz});
 return {position:{x:-p.x,y:p.y,z:p.z},up,forward,right:unit(cross(up,forward))};
}
