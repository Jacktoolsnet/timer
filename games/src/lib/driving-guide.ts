import {endlessSurface,roadBank,endlessCornerSpeed} from './race-course.ts';
import {idealOffset,racingPathCurvature} from './racing-path.ts';
export {idealOffset} from './racing-path.ts';
const curves=new Map<string,number>(),targets=new Map<string,number>();
function remember(map:Map<string,number>,key:string,value:number){if(map.size>=1024)map.delete(map.keys().next().value!);map.set(key,value);return value;}
/** Advisory only: no steering or automatic braking. 22 m/s² leaves margin below the full brake. */
export function recommendedSpeed(distance:number,seed:number){
 distance=Math.floor(distance/5)*5;const key=seed+':'+distance,cached=targets.get(key);if(cached!==undefined)return cached;
 let limit=350/3.6;
 for(let ahead=0;ahead<=300;ahead+=15){
  const sample=distance+ahead,k=seed+':'+sample;
  const curve=curves.get(k)??remember(curves,k,Math.min(350/3.6,...[0,25,55].map(a=>endlessCornerSpeed(racingPathCurvature(sample+a,seed),roadBank(sample+a,seed)))));
  limit=Math.min(limit,Math.sqrt(curve*curve+2*22*Math.max(0,ahead-15)));
 }
 return remember(targets,key,limit);
}
export const paceRatio=(speed:number,target:number)=>target>=350/3.6-.001&&speed>target?1:speed/target;
export function guideSample(distance:number,speed:number,seed:number){
 const p=endlessSurface(distance,-idealOffset(distance,seed),.12,seed),target=recommendedSpeed(distance,seed),ratio=paceRatio(speed,target);
 return {x:p.x,y:p.y,target,state:ratio>1.07?'brake' as const:ratio<.85?'accelerate' as const:'perfect' as const,ratio};
}
