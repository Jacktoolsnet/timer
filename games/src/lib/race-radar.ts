import {biomeAt,BIOME_STYLE} from './race-course.ts';
import {boostPadsBetween} from './boost-layout.ts';
import {roadAt} from './race-engine.ts';
import type {CheckpointRun} from './checkpoint-run.ts';

const SIZE=200,BEHIND=80,AHEAD=2000;
/** Shared projection keeps the road, checkpoint and traffic in the same coordinate system.
 * Horizontal bends are exaggerated intentionally: this is a preview, not a scale map.
 * Positive simulation offsets are to the driver's right (the 3D camera faces +Z).
 */
export function radarSnapshot(run:CheckpointRun){
 const origin=run.race.distance-BEHIND;
 const samples=Array.from({length:105},(_,i)=>origin+i*(AHEAD+BEHIND)/104);
 const xs=samples.map(s=>-roadAt(s,run.race.courseSeed).x),min=Math.min(...xs)-15,max=Math.max(...xs)+15;
 const scale=Math.min(1.5,170/(max-min)),center=(min+max)/2;
 const project=(s:number,offset=0)=>({
  x:100+(-roadAt(s,run.race.courseSeed).x-center+offset)*scale,
  y:184-(s-origin)/(AHEAD+BEHIND)*168,
 });
 const visible=(s:number)=>s>=origin&&s<=run.race.distance+AHEAD;
 return {
  road:samples.map(s=>({...project(s),biome:biomeAt(s,run.race.courseSeed)})),
  player:project(run.race.distance,run.race.offset),
  checkpoint:visible(run.nextDistance)?project(run.nextDistance):null,
  boosts:boostPadsBetween(run.race.courseSeed,origin,run.race.distance+AHEAD).filter(pad=>visible(pad.distance)).map(pad=>({...project(pad.distance,pad.offset),id:pad.id})),
  traffic:run.race.traffic.filter(car=>visible(car.distance)).map(car=>({...project(car.distance,car.offset),id:car.id})),
 };
}
export function createRaceRadar(canvas:HTMLCanvasElement){
 const ctx=canvas.getContext('2d');
 canvas.width=SIZE*2;canvas.height=SIZE*2;
 function update(run:CheckpointRun){
  if(!ctx)return;
  const map=radarSnapshot(run);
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
  for(const pad of map.boosts){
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
  const p=map.player;ctx.beginPath();ctx.moveTo(p.x,p.y-6);ctx.lineTo(p.x+4.5,p.y+4);ctx.lineTo(p.x,p.y+2);ctx.lineTo(p.x-4.5,p.y+4);ctx.closePath();ctx.fillStyle='#d7ffff';ctx.fill();ctx.shadowBlur=0;
  // Stable attributes make it possible to verify the live map without pixel matching.
  canvas.dataset.checkpoint=String(run.nextDistance);
  canvas.dataset.opponents=String(map.traffic.length);canvas.dataset.boosts=String(map.boosts.length);
  canvas.dataset.distance=String(run.race.distance);
 }
 return {update};
}
