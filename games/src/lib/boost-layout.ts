import {roadCurvature} from './race-course.ts';
/** Stateless, bounded seeded layout shared by simulation, road markings and radar. */
export const BOOST_LENGTH=30,BOOST_WIDTH=4.6;
export type BoostPad={id:number;distance:number;offset:number};
export type PadKind='boost'|'time'|'repair';
export type RoadPad=BoostPad&{kind:PadKind;choice:0|1};
export const TIME_PAD_SECONDS=3,REPAIR_PAD_FRACTION=.05;
export const PAD_COLORS={boost:'#a8ff38',time:'#ffc247',repair:'#30e4f2'} as const;
function hash(seed:number,index:number){
 let x=(seed^Math.imul(index+1,0x9e3779b9))>>>0;
 x=Math.imul(x^(x>>>16),0x21f0aaad);x=Math.imul(x^(x>>>15),0x735a2d97);
 return (x^(x>>>15))>>>0;
}
const cache=new Map<string,readonly RoadPad[]>();
function cellPads(seed:number,id:number):readonly RoadPad[]{
 const key=seed+':'+id,cached=cache.get(key);if(cached)return cached;
 const value=hash(seed,id),original=id*450+280+(value%161);
 // Give drivers a visible approach and a chance to change lanes. Prefer the
 // original seeded location, move within its cell or omit an unsafe tight bend.
 const safe=(s:number)=>Math.max(...[-60,-30,0,15,30,60].map(d=>Math.abs(roadCurvature(s+d,seed))));
 let distance=original,bend=safe(original);
 if(bend>.0025)for(const d of [280,320,360,400,440]){const candidate=id*450+d,curve=safe(candidate);if(curve<bend){distance=candidate;bend=curve;}}
 const values:RoadPad[]=[];
 if(bend<=.004){
  const pattern:PadKind[]=['boost','boost','time','boost','repair','boost','time','boost','repair','boost'];
  const swap=hash(seed,Math.floor(id/10))%2===0;
  let kind=pattern[id%10];if(swap&&kind!=='boost')kind=kind==='time'?'repair':'time';
  const lane=hash(seed^0x51ed,id)%3,offset=[-6,0,6][lane];values.push({id,distance,offset,kind,choice:0});
  if(id>0&&hash(seed^0x93d1,id)%4===0){
   const alternate:PadKind=kind==='boost'?(hash(seed^0x184b,id)%2?'time':'repair'):(hash(seed^0x184b,id)%3===0?(kind==='time'?'repair':'time'):'boost');
   const other=(lane+(hash(seed^0x624a,id)%2?1:2))%3;
   values.push({id,distance,offset:[-6,0,6][other],kind:alternate,choice:1});
  }
 }
 if(cache.size>=128)cache.delete(cache.keys().next().value!);cache.set(key,values);return values;
}
export function roadPadsBetween(seed:number,start:number,end:number):RoadPad[]{
 const pads:RoadPad[]=[];
 for(let id=Math.max(0,Math.floor((start-450)/450));id<=Math.floor(end/450);id++)for(const pad of cellPads(seed,id))if(pad.distance+BOOST_LENGTH>=start&&pad.distance<=end)pads.push({...pad});
 return pads;
}
/** Compatibility: AI and the existing boost envelope see green pads only. */
export function boostPadsBetween(seed:number,start:number,end:number):BoostPad[]{return roadPadsBetween(seed,start,end).filter(pad=>pad.kind==='boost');}
/** Swept centre contact: crossing a complete pad in one step cannot miss the boost. */
export function padContactAt(pad:BoostPad,s0:number,x0:number,s1:number,x1:number):number|null{
 let enter=0,exit=1;
 for(const [p,delta,min,max] of [[s0,s1-s0,pad.distance,pad.distance+BOOST_LENGTH],[x0,x1-x0,pad.offset-BOOST_WIDTH/2,pad.offset+BOOST_WIDTH/2]]){
  if(Math.abs(delta)<1e-10){if(p<min||p>max)return null;continue;}
  let a=(min-p)/delta,b=(max-p)/delta;if(a>b)[a,b]=[b,a];
  enter=Math.max(enter,a);exit=Math.min(exit,b);
 }
 return enter<=exit?enter:null;
}

export const crossesBoost=(pad:BoostPad,s0:number,x0:number,s1:number,x1:number)=>padContactAt(pad,s0,x0,s1,x1)!==null;
