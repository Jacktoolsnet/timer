import {roadAt,roadBend,cornerSpeed} from './race-course.ts';
const curves=new Map<string,number>(),targets=new Map<string,number>();
function remember(map:Map<string,number>,key:string,value:number){if(map.size>=1024)map.delete(map.keys().next().value!);map.set(key,value);return value;}
/** Advisory only: no steering or automatic braking. 22 m/s² leaves margin below the full brake. */
export function recommendedSpeed(distance:number,seed:number){
 distance=Math.floor(distance/5)*5;const key=seed+':'+distance,cached=targets.get(key);if(cached!==undefined)return cached;
 let limit=350/3.6;
 for(let ahead=0;ahead<=300;ahead+=15){const k=seed+':'+(distance+ahead);const curve=curves.get(k)??remember(curves,k,cornerSpeed(distance+ahead,seed));limit=Math.min(limit,Math.sqrt(curve*curve+2*22*Math.max(0,ahead-15)));}
 return remember(targets,key,limit);
}
export function idealOffset(distance:number,seed:number){
 const bend=(s:number)=>(roadBend(s-12,seed)+2*roadBend(s,seed)+roadBend(s+12,seed))/4;
 return Math.max(-3.4,Math.min(3.4,bend(distance)*800-bend(distance+70)*450));
}
export const paceRatio=(speed:number,target:number)=>target>=350/3.6-.001&&speed>target?1:speed/target;
export function guideSample(distance:number,speed:number,seed:number){
 const p=roadAt(distance,seed),target=recommendedSpeed(distance,seed),ratio=paceRatio(speed,target);
 return {x:-p.x-idealOffset(distance,seed),y:p.y+.12,target,state:ratio>1.07?'brake' as const:ratio<.85?'accelerate' as const:'perfect' as const,ratio};
}
