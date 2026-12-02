import {biomeAt,BIOME_STYLE} from './race-course.ts';
import {boostPadsBetween,roadPadsBetween,PAD_COLORS} from './boost-layout.ts';
import {roadAt} from './race-engine.ts';
import type {CheckpointRun} from './checkpoint-run.ts';

const SIZE=200,BEHIND=80,AHEAD=2000,Y_SCALE=168/(AHEAD+BEHIND),PLAYER_Y=184-BEHIND*Y_SCALE;
export type RadarOrientation='heading'|'north';
/** Project in world metres BEFORE exaggerating lateral bends. Rotating already
 * stretched canvas coordinates would skew navigation and reverse nearby turns.
 * Simulation +X is the driver's right; +distance is our fixed map north.
 */
export function radarSnapshot(run:CheckpointRun,orientation:RadarOrientation='heading'){
 const race=run.race,origin=race.distance-BEHIND;
 const samples=Array.from({length:105},(_,i)=>origin+i*(AHEAD+BEHIND)/104);
 const heading=orientation==='heading'?race.heading:0;
 const c=Math.cos(heading),s=Math.sin(heading);
 const originX=roadAt(race.distance,race.courseSeed).x+(orientation==='heading'?race.offset:0);
 const local=(distance:number,offset=0)=>{
  const dx=roadAt(distance,race.courseSeed).x+offset-originX,dz=distance-race.distance;
  return {right:dx*c-dz*s,forward:dx*s+dz*c};
 };
 const localRoad=samples.map(distance=>local(distance));
 const xs=localRoad.map(p=>p.right);
 const forward=Math.max(1,...localRoad.map(p=>p.forward)),behind=Math.max(1,...localRoad.map(p=>-p.forward));
 const yScale=Math.min(Y_SCALE,168/forward,14/behind);
 const min=Math.min(...xs)-15,max=Math.max(...xs)+15;
 const center=orientation==='heading'?0:(min+max)/2;
 const extent=orientation==='heading'?2*Math.max(Math.abs(min),Math.abs(max)):max-min;
 const scale=Math.min(1.5,170/extent);
 const project=(distance:number,offset=0)=>{
  const p=local(distance,offset);
  return {x:100+(p.right-center)*scale,y:PLAYER_Y-p.forward*yScale};
 };
 const visible=(distance:number)=>distance>=origin&&distance<=race.distance+AHEAD;
 const relativeHeading=race.heading-heading;
 return {
  orientation,playerAngle:Math.atan2(Math.sin(relativeHeading)*scale,Math.cos(relativeHeading)*yScale),
  road:samples.map(distance=>({...project(distance),biome:biomeAt(distance,race.courseSeed)})),
  player:project(race.distance,race.offset),
  checkpoint:visible(run.nextDistance)?project(run.nextDistance):null,
  pads:roadPadsBetween(race.courseSeed,origin,race.distance+AHEAD).filter(pad=>visible(pad.distance)&&pad.id>race.padLast).map(pad=>({...project(pad.distance,pad.offset),id:pad.id,kind:pad.kind})),
  boosts:boostPadsBetween(race.courseSeed,origin,race.distance+AHEAD).filter(pad=>visible(pad.distance)).map(pad=>({...project(pad.distance,pad.offset),id:pad.id})),
  traffic:race.traffic.filter(car=>visible(car.distance)).map(car=>({...project(car.distance,car.offset),id:car.id})),
 };
}
export function createRaceRadar(canvas:HTMLCanvasElement){
 const ctx=canvas.getContext('2d');
 canvas.width=SIZE*2;canvas.height=SIZE*2;
 function update(run:CheckpointRun,orientation:RadarOrientation='heading'){
  if(!ctx)return;
  const map=radarSnapshot(run,orientation);
  ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,SIZE,SIZE);
  ctx.lineJoin='round';ctx.lineCap='round';
  // Restrained grid, wide dark road, cyan edges and a fine centre line.
  ctx.strokeStyle='#9ee9ff0c';ctx.lineWidth=1;
  ctx.beginPath();for(let i=20;i<SIZE;i+=20){ctx.moveTo(i,10);ctx.lineTo(i,190);ctx.moveTo(10,i);ctx.lineTo(190,i);}ctx.stroke();
  const path=()=>{ctx.beginPath();map.road.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));};
  ctx.lineWidth=17;let biome=map.road[0].biome;ctx.strokeStyle=BIOME_STYLE[biome].edge;ctx.beginPath();ctx.moveTo(map.road[0].x,map.road[0].y);
  for(let i=1;i<map.road.length;i++){const p=map.road[i];if(p.biome!==biome){ctx.stroke();ctx.beginPath();ctx.moveTo(map.road[i-1].x,map.road[i-1].y);biome=p.biome;ctx.strokeStyle=BIOME_STYLE[biome].edge;}ctx.lineTo(p.x,p.y);}ctx.stroke();
  path();ctx.strokeStyle='#14283e';ctx.lineWidth=14;ctx.stroke();
  path();ctx.strokeStyle='#88b9c14a';ctx.lineWidth=1;ctx.setLineDash([2,5]);ctx.stroke();ctx.setLineDash([]);
  ctx.fillStyle='#b4ff52';
  for(const pad of map.pads){
   ctx.fillStyle=PAD_COLORS[pad.kind];
   if(pad.kind==='time'){ctx.beginPath();ctx.arc(pad.x,pad.y,3,0,Math.PI*2);ctx.strokeStyle=PAD_COLORS.time;ctx.lineWidth=1.3;ctx.stroke();ctx.beginPath();ctx.moveTo(pad.x,pad.y-2);ctx.lineTo(pad.x,pad.y);ctx.lineTo(pad.x+1.5,pad.y);ctx.stroke();continue;}
   if(pad.kind==='repair'){ctx.fillRect(pad.x-2,pad.y-3,4,6);ctx.fillStyle='#14283e';ctx.fillRect(pad.x-1,pad.y-3,2,2);continue;}
   ctx.beginPath();ctx.moveTo(pad.x,pad.y-3);ctx.lineTo(pad.x+3,pad.y);ctx.lineTo(pad.x,pad.y+3);ctx.lineTo(pad.x-3,pad.y);ctx.closePath();ctx.fill();
  }
  if(map.checkpoint){
   const {x,y}=map.checkpoint;
   ctx.shadowColor='#ffdb7a';ctx.shadowBlur=7;
   ctx.fillStyle='#ffdb7a';ctx.fillRect(x-12,y-3,24,6);ctx.shadowBlur=0;
   ctx.fillStyle='#263041';for(let i=0;i<8;i++)ctx.fillRect(x-12+i*3,y+(i%2?-3:0),3,3);
   ctx.fillStyle='#ffdb7a';ctx.font='bold 8px ui-monospace,monospace';ctx.fillText('CP',x+17,y+3);
  }
  ctx.shadowColor='#ff60ba';ctx.shadowBlur=5;
  for(const car of map.traffic){ctx.fillStyle='#ff60ba';ctx.fillRect(car.x-2.3,car.y-3,4.6,6);ctx.strokeStyle='#ffe1f4';ctx.lineWidth=.6;ctx.strokeRect(car.x-2.3,car.y-3,4.6,6);}
  ctx.shadowColor='#b7fbff';ctx.shadowBlur=7;
  const p=map.player;ctx.save();ctx.translate(p.x,p.y);ctx.rotate(map.playerAngle);ctx.beginPath();ctx.moveTo(0,-6);ctx.lineTo(4.5,4);ctx.lineTo(0,2);ctx.lineTo(-4.5,4);ctx.closePath();ctx.fillStyle='#d7ffff';ctx.fill();ctx.restore();ctx.shadowBlur=0;
  // Stable attributes make it possible to verify the live map without pixel matching.
  canvas.dataset.orientation=orientation;canvas.dataset.heading=String(run.race.heading);
  canvas.dataset.checkpoint=String(run.nextDistance);
  canvas.dataset.opponents=String(map.traffic.length);canvas.dataset.boosts=String(map.boosts.length);
  canvas.dataset.pads=String(map.pads.length);canvas.dataset.distance=String(run.race.distance);
 }
 return {update};
}
