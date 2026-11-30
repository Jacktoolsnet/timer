import type {Race,Traffic} from './race-engine.ts';
import {roadBend} from './race-course.ts';
export type TrafficTactics={home:number;lane:number;cooldown:number;wanderIn:number;seed:number;passing:number|'player'|null;intent:'cruise'|'overtake'|'return'|'position';age:number};
const lanes=[-6,0,6];
const laneOf=(x:number)=>Math.max(-6,Math.min(6,Math.round(x/6)*6));
function random(t:TrafficTactics){t.seed=(Math.imul(t.seed,1664525)+1013904223)>>>0;return t.seed/4294967296;}
export function createTrafficTactics(car:Traffic,seed:number):TrafficTactics{
 const t:TrafficTactics={home:laneOf(car.offset),lane:laneOf(car.offset),cooldown:0,wanderIn:0,seed:(seed^Math.imul(car.id+1,0x85ebca6b))>>>0,passing:null,intent:'cruise',age:0};
 t.wanderIn=6+random(t)*8;return t;
}
export const laneChangeSpeed=(car:Traffic)=>car.driver?.style==='fast'?2.5:car.driver?.style==='sporty'?2.1:1.7;
/** Check the complete manoeuvre, including the lane crossed and other drivers' reserved targets. */
export function safeTrafficLane(r:Race,car:Traffic,lane:number,pace:number){
 if(!lanes.includes(lane)||Math.abs(lane-laneOf(car.offset))>6)return false;
 const duration=Math.abs(lane-car.offset)/laneChangeSpeed(car),horizon=duration+.8;
 const futureX=(x:number,target:number,rate:number,t:number)=>x+Math.sign(target-x)*Math.min(Math.abs(target-x),rate*t);
 for(const other of r.traffic){
  if(other===car)continue;
  const gap=other.distance-car.distance,relative=other.speed-pace;
  if(Math.abs(other.offset-lane)<2.9||Math.abs(other.target-lane)<2.9){
   if(Math.abs(gap)<24+(gap<0?Math.max(0,relative):Math.max(0,-relative))*1.3)return false;
  }
  for(let t=0;t<=horizon;t+=.3){
   if(Math.abs(gap+relative*t)<13&&Math.abs(futureX(car.offset,lane,laneChangeSpeed(car),t)-futureX(other.offset,other.target,laneChangeSpeed(other),t))<2.9)return false;
  }
 }
 // Wider player margin: no last-second cuts into their lane, even before physical overlap.
 const direction=r.reversing?-1:1;
 const gap=r.distance-car.distance,relative=direction*r.speed*Math.cos(r.heading)-pace;
 if(Math.abs(r.offset-lane)<2.95&&Math.abs(gap)<65+Math.max(0,gap<0?relative:-relative)*2.5)return false;
 for(let t=0;t<=horizon;t+=.25){
  const playerX=r.offset+Math.max(-2.5,Math.min(2.5,direction*r.speed*Math.sin(r.heading)))*Math.min(t,1);
  if(Math.abs(gap+relative*t)<16&&Math.abs(futureX(car.offset,lane,laneChangeSpeed(car),t)-playerX)<3)return false;
 }
 return true;
}
/** Seeded decisions only: no teleporting, random per-frame weaving or intentional blocking. */
export function stepTrafficTactics(r:Race,car:Traffic,desired:number,dt:number){
 if(!car.driver)return; // Passive obstacles/test fixtures retain their explicit path.
 const playerSpeed=(r.reversing?-1:1)*r.speed*Math.cos(r.heading);
 const t=car.tactics??=createTrafficTactics(car,r.courseSeed);
 t.cooldown=Math.max(0,t.cooldown-dt);t.wanderIn-=dt;t.age+=dt;
 const settled=Math.abs(car.offset-t.lane)<.65;
 if(!settled)return;
 const lookAhead=Math.min(190,Math.max(65,desired*1.6));
 const blockers=r.traffic.filter(o=>o!==car&&Math.abs(o.offset-car.offset)<2.9&&o.distance>car.distance&&o.distance-car.distance<lookAhead&&desired-o.speed>2)
  .map(o=>({id:o.id as number|'player',gap:o.distance-car.distance,speed:o.speed}));
 if(Math.abs(r.offset-car.offset)<2.9&&r.distance>car.distance&&r.distance-car.distance<lookAhead&&desired-playerSpeed>2)blockers.push({id:'player',gap:r.distance-car.distance,speed:playerSpeed});
 blockers.sort((a,b)=>a.gap-b.gap);
 const blocker=blockers[0];
 if(t.cooldown<=0&&blocker){
  // Consider BOTH sides; avoid passing at the last moment with insufficient clearance.
  const options=lanes.filter(l=>Math.abs(l-t.lane)===6&&safeTrafficLane(r,car,l,desired));
  options.sort((a,b)=>{
   const clearance=(lane:number)=>Math.min(250,...r.traffic.filter(o=>o!==car&&Math.abs(o.offset-lane)<2.9&&o.distance>car.distance).map(o=>o.distance-car.distance));
   return clearance(b)-clearance(a)||Math.abs(a-t.home)-Math.abs(b-t.home)||a-b;
  });
  if(options.length){t.lane=options[0];t.passing=blocker.id;t.intent='overtake';t.age=0;t.cooldown=3.5;}
 }else if(t.cooldown<=0&&!blocker){
  const passed=t.passing==='player'?r.distance: r.traffic.find(o=>o.id===t.passing)?.distance;
  if(t.passing!==null&&(passed===undefined||car.distance-passed>45||t.age>12)){
   const home=t.lane+Math.sign(t.home-t.lane)*6;
   if(t.lane===t.home){t.passing=null;t.intent='cruise';}
   else if(safeTrafficLane(r,car,home,desired)){t.lane=home;t.intent='return';t.cooldown=4;t.age=0;}
  }else if(t.passing===null&&t.wanderIn<=0){
   const options=lanes.filter(l=>Math.abs(l-t.lane)===6&&safeTrafficLane(r,car,l,desired));
   if(options.length&&random(t)<(car.driver.style==='steady'?.35:.7)){
    t.lane=options[Math.floor(random(t)*options.length)];t.home=t.lane;t.intent='position';t.cooldown=5;
   }
   t.wanderIn=8+random(t)*10;
  }
 }
 // A small, smooth cornering line within the chosen lane; never a full-car-width wobble.
 const bias=Math.max(-.4,Math.min(.4,roadBend(car.distance+45,r.courseSeed)*100));
 car.target=Math.max(-6,Math.min(6,t.lane+bias));
}
