/** Stateless seeded layout: one narrow pad per 450 m cell, no ever-growing list. */
export const BOOST_LENGTH=30,BOOST_WIDTH=4.6;
export type BoostPad={id:number;distance:number;offset:number};
function hash(seed:number,index:number){
 let x=(seed^Math.imul(index+1,0x9e3779b9))>>>0;
 x=Math.imul(x^(x>>>16),0x21f0aaad);x=Math.imul(x^(x>>>15),0x735a2d97);
 return (x^(x>>>15))>>>0;
}
export function boostPadsBetween(seed:number,start:number,end:number):BoostPad[]{
 const pads:BoostPad[]=[];
 for(let id=Math.max(0,Math.floor((start-450)/450));id<=Math.floor(end/450);id++){
  const value=hash(seed,id),distance=id*450+280+(value%161);
  if(distance+BOOST_LENGTH>=start&&distance<=end)pads.push({id,distance,offset:[-6,0,6][hash(seed^0x51ed,id)%3]});
 }
 return pads;
}
/** Swept centre contact: crossing a complete pad in one step cannot miss the boost. */
export function crossesBoost(pad:BoostPad,s0:number,x0:number,s1:number,x1:number){
 let enter=0,exit=1;
 for(const [p,delta,min,max] of [[s0,s1-s0,pad.distance,pad.distance+BOOST_LENGTH],[x0,x1-x0,pad.offset-BOOST_WIDTH/2,pad.offset+BOOST_WIDTH/2]]){
  if(Math.abs(delta)<1e-10){if(p<min||p>max)return false;continue;}
  let a=(min-p)/delta,b=(max-p)/delta;if(a>b)[a,b]=[b,a];
  enter=Math.max(enter,a);exit=Math.min(exit,b);
 }
 return enter<=exit;
}
