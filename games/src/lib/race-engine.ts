/** Pure arcade simulation. Distances are metres, time is seconds. No DOM/render dependencies. */
export const ROAD_HALF_WIDTH = 10;
export const MAX_SPEED = 80;
export const FIXED_STEP = 1 / 60;
export type Controls = {gas:boolean;brake:boolean;left:boolean;right:boolean};
export type Traffic = {id:number;distance:number;offset:number;target:number;speed:number;passed:boolean;contact:boolean};
export type Race = {distance:number;speed:number;offset:number;elapsed:number;overtakes:number;cooldown:number;feedback:'hit'|'offroad'|'';traffic:Traffic[];seed:number};
export const emptyControls=():Controls=>({gas:false,brake:false,left:false,right:false});
export function roadAt(s:number){return {x:32*Math.sin(s/230)+16*Math.sin(s/103),y:4*Math.sin(s/145)+1.5*Math.sin(s/67)};}
export function roadBend(s:number){return -32/(230*230)*Math.sin(s/230)-16/(103*103)*Math.sin(s/103);}
function random(r:Race){r.seed=(Math.imul(1664525,r.seed)+1013904223)>>>0;return r.seed/4294967296;}
export function createRace(seed=8417):Race{
 const r:Race={distance:0,speed:0,offset:0,elapsed:0,overtakes:0,cooldown:0,feedback:'',traffic:[],seed:seed>>>0};
 for(let i=0;i<9;i++)r.traffic.push({id:i,distance:100+i*65,offset:[-6,0,6][i%3],target:[-6,0,6][i%3],speed:23+random(r)*15,passed:false,contact:false});
 return r;
}
/** Caller uses fixed timesteps. Clamp defensively so tab stalls cannot teleport through traffic. */
export function stepRace(r:Race,input:Controls,dt:number){
 dt=Math.max(0,Math.min(dt,.05));
 if(!dt)return;
 r.elapsed+=dt;r.cooldown=Math.max(0,r.cooldown-dt);if(r.cooldown===0)r.feedback='';
 const offroad=Math.abs(r.offset)>ROAD_HALF_WIDTH-1;
 r.speed=Math.max(0,Math.min(MAX_SPEED,r.speed+((input.gas?18:0)-(input.brake?36:0)-2.6-(offroad?18:0))*dt));
 const steer=Number(input.right)-Number(input.left);
 r.offset+=steer*(3+r.speed*.075)*dt - roadBend(r.distance)*r.speed*r.speed*.23*dt;
 r.offset=Math.max(-ROAD_HALF_WIDTH-3,Math.min(ROAD_HALF_WIDTH+3,r.offset));
 if(offroad&&r.cooldown===0)r.feedback='offroad';
 const previous=r.distance;r.distance+=r.speed*dt;
 for(const car of r.traffic){
  const before=car.distance-previous;
  // Gentle lane choice, with lookahead checks. No sudden teleporting into the player.
  if(Math.abs(car.offset-car.target)<.05){
   const blocked=r.traffic.some(other=>other!==car&&Math.abs(other.offset-car.offset)<2.3&&other.distance>car.distance&&other.distance-car.distance<28);
   if(blocked){
    const next=car.offset<=0?car.offset+6:car.offset-6;
    const clear=Math.abs(next)<=6&&!r.traffic.some(other=>other!==car&&Math.abs(other.offset-next)<2.5&&Math.abs(other.distance-car.distance)<35)&&!(Math.abs(r.offset-next)<2.5&&Math.abs(car.distance-r.distance)<35);
    if(clear)car.target=next;
   }
  }
  const ahead=r.traffic.find(other=>other!==car&&Math.abs(other.offset-car.offset)<2.3&&other.distance>car.distance&&other.distance-car.distance<22);
  const pace=ahead?Math.min(car.speed,Math.max(10,ahead.speed-3)):car.speed;
  car.distance+=pace*dt;
  car.offset+=Math.sign(car.target-car.offset)*Math.min(Math.abs(car.target-car.offset),dt*1.3);
  const after=car.distance-r.distance;
  const overlaps=(Math.abs(after)<4||(before>0&&after<0))&&Math.abs(car.offset-r.offset)<1.65;
  if(overlaps&&!car.contact&&r.cooldown===0){r.speed*=.48;r.cooldown=1.4;r.feedback='hit';}
  car.contact=overlaps;
  if(after< -4&&!car.passed){car.passed=true;r.overtakes++;}
  if(after< -65||after>1100){
   // Spread recycled traffic out longitudinally; always leave usable lane gaps.
   car.distance=Math.max(r.distance+650,...r.traffic.filter(other=>other!==car).map(other=>other.distance))+55+random(r)*45;
   car.offset=car.target=[-6,0,6][Math.floor(random(r)*3)];car.passed=false;car.contact=false;car.speed=23+random(r)*15;
  }
 }
}
