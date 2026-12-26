import test from 'node:test';
import assert from 'node:assert/strict';
import {newRobby,robbyLevelRows,stepRobby,robbyTile,robbyBeltDirection,robbyGateOpen,robbyBarrierOpen,robbyTransportTarget,robbySnapshot,ROBBY_DELTAS,type Direction,type RobbySnapshot} from '../src/lib/robby-engine.ts';
import {robbyFlowerState} from '../src/lib/robby-flowers.ts';
import {robbyCircuitInputs} from '../src/lib/robby-circuit-view.ts';
import {robbyHasPossibleRoute} from '../src/lib/robby-route.ts';
import {robbyRhythmRows} from '../src/lib/robby-rhythm-levels.ts';
import {robbyCampaignCopy} from '../src/lib/robby-campaign-copy.ts';

/** Optimistic walking proof: cargo and uncleared moss never conceal a bypass.
 * With a channel supplied, only that channel is closed and ALL others are open;
 * otherwise use the actual gate states of a real-input replay snapshot. */
function walkingArea(g:RobbySnapshot,closedChannel?:number){
 const seen=new Set<number>(),queue=[{...g.player}];
 for(let i=0;i<queue.length;i++){
  const {x,y}=queue[i],id=y*g.width+x,tile=robbyTile(g,x,y);
  if(seen.has(id)||['wall','brick','magnet'].includes(tile))continue;
  if(tile==='gate'&&(closedChannel===undefined?!robbyGateOpen(g,x,y):g.circuits?.some(c=>c.channel===closedChannel&&c.gates.some(p=>p.x===x&&p.y===y))))continue;
  seen.add(id);for(const [dx,dy] of Object.values(ROBBY_DELTAS))queue.push({x:x+dx,y:y+dy});
  const target=robbyTransportTarget(g,x,y);if(target)queue.push(target);
 }
 return seen;
}

/** Human-executable plans. No object/terrain edits and no raising weights by
 * repeated upward pushes. Go merely chooses ordinary cardinal walking inputs. */
function solve(level:number,delay=0,slow=false,flowers=false,stopBeforeExit=false){
 const g=newRobby(robbyLevelRows(level)),inputs:(Direction|undefined)[]=[];
 const safeSupports=new Set(({60:['11,4'],61:['5,5']} as Record<number,string[]>)[level]??[]);
 const rollingEdges=new Set<string>();
 let cargoWarps=0,robotWarps=0,blasts=0,mowerStops=0;const deliveries=new Set<number>();
 const freightTrips:{id:number;from:{x:number;y:number};to:{x:number;y:number}}[]=[];
 const stages=new Map<string,RobbySnapshot>(),mark=(name:string)=>stages.set(name,robbySnapshot(g));
 const assigned=new Map<string,number>();let reassigned=0;
 const plates=g.circuits!.flatMap(c=>c.plates);
 const tick=(d?:Direction)=>{
  inputs.push(d);stepRobby(g,d);
  for(const w of g.warps??[])if(w.tick===g.tick){if(w.entity==='robot')robotWarps++;else{cargoWarps++;deliveries.add(w.entity);freightTrips.push({id:w.entity,from:{...w.from},to:{...w.to}});}}
  blasts+=g.events.filter(e=>e.kind==='explode').length;mowerStops+=g.events.filter(e=>e.kind==='mower-break').length;
  for(const p of plates){const key=p.x+','+p.y,o=g.objects.find(o=>o.x===p.x&&o.y===p.y);
   if(assigned.has(key)&&assigned.get(key)!==o?.id){reassigned++;assigned.delete(key);}
   if(o&&!assigned.has(key))assigned.set(key,o.id);
  }
  assert.notEqual(g.phase,'lost',`crushed in ${level+1}, tick ${g.tick}: ${JSON.stringify({p:g.player,o:g.objects})}`);
  assert.equal(robbyHasPossibleRoute(g),true,`false dead end in ${level+1}, tick ${g.tick}: ${JSON.stringify({p:g.player,o:g.objects,b:g.blasts,rows:g.tiles.map((t,i)=>t==='brick'?[i%16,Math.floor(i/16)]:null).filter(Boolean)})}`);
 };
 const wait=(n:number)=>{for(let i=0;i<n;i++)tick();};
 const go=(x:number,y:number,settle=true)=>{
  for(let tries=0;tries<800;tries++){
   if(g.player.x===x&&g.player.y===y)return;
   const queue=[{...g.player,path:[] as Direction[]}],seen=new Set<string>();let path:Direction[]|undefined;
   for(let i=0;i<queue.length;i++){
    const p=queue[i],key=p.x+','+p.y;if(seen.has(key))continue;seen.add(key);
    if(p.x===x&&p.y===y){path=p.path;break;}
    for(const [d,[dx,dy]] of Object.entries(ROBBY_DELTAS) as [Direction,readonly[number,number]][]){
     const nx=p.x+dx,ny=p.y+dy,t=robbyTile(g,nx,ny),target=nx===x&&ny===y;
     if(!target&&rollingEdges.has(nx+','+ny)||safeSupports.has(nx+','+ny)||['wall','brick','magnet'].includes(t)||!target&&(t==='fragile'||t==='switch'||g.flowers?.some(f=>f.x===nx&&f.y===ny&&!['collected','removed','gone'].includes(robbyFlowerState(f,g.tick).phase)))||t==='gate'&&!robbyGateOpen(g,nx,ny)||t==='exit'&&g.hearts!==g.total||g.objects.some(o=>o.x===nx&&o.y===ny)||g.mowers?.some(m=>m.x===nx&&m.y===ny)||!target&&g.objects.some(o=>o.x===nx&&o.y===ny-1))continue;
     const warp=robbyTransportTarget(g,nx,ny),to=warp??{x:nx,y:ny};
     if(warp&&(g.objects.some(o=>o.x===to.x&&o.y===to.y)||g.objects.some(o=>o.x===to.x&&o.y===to.y-1)))continue;
     queue.push({...to,path:[...p.path,d]});
    }
   }
   if(!path?.length){tick();continue;}
   const [dx,dy]=ROBBY_DELTAS[path[0]],nx=g.player.x+dx,ny=g.player.y+dy;
   if(robbyTile(g,nx,ny)==='barrier'&&!robbyBarrierOpen(g,nx,ny)){tick();continue;}
   assert.ok(path?.length,`no route in ${level+1} to ${x},${y} from ${g.player.x},${g.player.y}: ${JSON.stringify(g.objects)}`);
   tick(path[0]);if(slow&&settle&&!robbyBeltDirection(g,g.player.x,g.player.y))wait(12);
  }
  assert.fail(`navigation stalled to ${x},${y} from ${JSON.stringify(g.player)} objects ${JSON.stringify(g.objects)}`);
 };
 const shaft=(x:number,bottom:number,top:number)=>{for(let y=bottom;y>=top;y--)go(x,y);};
 const push=(d:Direction,n=1)=>{for(let i=0;i<n;i++){
  const [dx,dy]=ROBBY_DELTAS[d],o=g.objects.find(o=>o.x===g.player.x+dx&&o.y===g.player.y+dy);
  assert.ok(o,`nothing to push ${d} from ${g.player.x},${g.player.y}`);
  for(let n=0;robbyTile(g,o.x+dx,o.y+dy)==='barrier'&&!robbyBarrierOpen(g,o.x+dx,o.y+dy)&&n<100;n++)tick();
  tick(d);wait(12);
 }};
 const release=(x:number,y:number,d:Direction,fragile=false)=>{go(x,y,false);tick(d);wait(fragile?50:35);};
 wait(delay);
 if(flowers){assert.equal(level,54);wait(28);go(1,4);go(9,2);}
 switch(level){
 case 61:
  shaft(4,6,5);shaft(6,6,5);go(6,4);push('left');
  go(11,6);push('right');wait(25);go(4,4);push('right');
  safeSupports.delete('5,5');shaft(5,6,5);
  shaft(10,5,3);go(12,3);push('left');
  shaft(11,9,7);go(9,7);push('right');
  shaft(3,9,8);go(1,8);push('right');
  shaft(6,9,8);go(4,8);push('right');wait(260);go(2,4);push('right');break;
 case 60:
  shaft(10,5,4);shaft(12,5,4);go(12,3);push('left');
  go(1,6);push('right');wait(25);go(10,3);push('right');
  safeSupports.delete('11,4');shaft(11,5,4);
  shaft(1,9,8);go(3,8);push('left');
  shaft(9,4,2);go(7,2);push('right');
  shaft(14,4,2);go(12,2);push('right');
  shaft(6,9,7);go(4,7);push('right');
  shaft(9,9,7);go(7,7);push('right');wait(260);break;
 }
 for(const c of g.circuits??[])for(const gate of c.gates)assert.equal(robbyGateOpen(g,gate.x,gate.y),true,`closed gate ${gate.x},${gate.y}: ${JSON.stringify(g.objects)}`);
 for(let i=0;i<g.tiles.length;i++)if(g.tiles[i]==='heart')go(i%g.width,Math.floor(i/g.width));
 const exit=g.tiles.indexOf('exit');go(exit%g.width,Math.floor(exit/g.width));
 assert.equal(g.phase,'won');assert.equal(g.hearts,8);
 const replay=newRobby(robbyLevelRows(level));for(const d of inputs)stepRobby(replay,d);assert.deepEqual(robbySnapshot(replay),robbySnapshot(g));
 return {g,inputs,cargoWarps,deliveries,robotWarps,blasts,mowerStops,stages};
}
for(let level=60;level<62;level++)test(`rhythm ${level+1}: complete real-input solution`,()=>{solve(level);});
