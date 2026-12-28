import assert from 'node:assert/strict';
import {newRobby,robbyLevelRows,stepRobby,robbyTile,robbyBeltDirection,robbyGateOpen,robbyBarrierOpen,robbyBarrierCycle,robbyTransportTarget,robbySnapshot,ROBBY_DELTAS,type Direction,type RobbySnapshot} from '../src/lib/robby-engine.ts';
import {robbyFlowerState} from '../src/lib/robby-flowers.ts';
import {robbyHasPossibleRoute} from '../src/lib/robby-route.ts';

/** Optimistic walking proof: cargo and uncleared moss never conceal a bypass.
 * With a channel supplied, only that channel is closed and ALL others are open;
 * otherwise use the actual gate states of a real-input replay snapshot. */
export function heartWalkingArea(g:RobbySnapshot,closedChannel?:number){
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

/** Final-chapter input plans; the index map names their familiar workshop motifs.
 * Human-executable plans. No object/terrain edits and no raising weights by
 * repeated upward pushes. Go merely chooses ordinary cardinal walking inputs. */
export function solveHeart(entry:number,delay=0,slow=false){
 const base=[89,81,82,83,84,85,86,87,88,89][entry-90];
 const index=[79,73,71,77,75,72,76,74,78,79][base-80];
 const level=[69,61,65,63,64,66,60,68,67,69][index-70];
 const g=newRobby(robbyLevelRows(entry)),inputs:(Direction|undefined)[]=[];
 const safeSupports=new Set(({60:['11,4'],61:['5,5'],62:[],64:['10,4','3,8'],65:['6,4','10,4','13,7'],66:['12,4','5,2'],67:['3,8'],68:['5,3']} as Record<number,string[]>)[level]??[]);
 if(index===71)safeSupports.add('11,5');
 if(index===73){safeSupports.add('6,7');safeSupports.add('9,8');safeSupports.add('1,8');}
 if(index===77)safeSupports.add('9,8');
 let cargoWarps=0,robotWarps=0,blasts=0,mowerStops=0,mown=0;const deliveries=new Set<number>();
 const freightTrips:{id:number;from:{x:number;y:number};to:{x:number;y:number}}[]=[];
 const assigned=new Map<string,number>();let reassigned=0;
 const plates=g.circuits!.flatMap(c=>c.plates),checkedRoutes=new Set<string>(),laserDeliveries=new Set<string>();
 const tick=(d?:Direction)=>{
  if(d){const [dx,dy]=ROBBY_DELTAS[d],o=g.objects.find(o=>o.x===g.player.x+dx&&o.y===g.player.y+dy);if(o&&robbyTile(g,o.x+dx,o.y+dy)==='barrier')laserDeliveries.add((o.x+dx)+','+(o.y+dy));}
  inputs.push(d);stepRobby(g,d);
  for(const w of g.warps??[])if(w.tick===g.tick){if(w.entity==='robot')robotWarps++;else{cargoWarps++;deliveries.add(w.entity);freightTrips.push({id:w.entity,from:{...w.from},to:{...w.to}});}}
  assert.equal(g.events.some(e=>e.kind==='crate-burn'),false,`burn at ${JSON.stringify(g.events)} objects ${JSON.stringify(g.objects)} circuits ${JSON.stringify(g.circuits)}`);
  mown+=g.events.filter(e=>e.kind==='mow').length;
  blasts+=g.events.filter(e=>e.kind==='explode').length;mowerStops+=g.events.filter(e=>e.kind==='mower-break').length;
  for(const p of plates){const key=p.x+','+p.y,o=g.objects.find(o=>o.x===p.x&&o.y===p.y);
   if(assigned.has(key)&&assigned.get(key)!==o?.id){reassigned++;assigned.delete(key);}
   if(o&&!assigned.has(key))assigned.set(key,o.id);
  }
  assert.notEqual(g.phase,'lost',`crushed in ${entry+1}, tick ${g.tick}: ${JSON.stringify({p:g.player,o:g.objects})}`);
  const routeKey=JSON.stringify([g.player,g.tiles,g.objects.map(o=>[o.id,o.x,o.y,o.moving]),g.mowers?.map(m=>[m.x,m.y]),g.circuits]);
  if(!checkedRoutes.has(routeKey))assert.equal(robbyHasPossibleRoute(g),true,`false dead end in ${entry+1}, tick ${g.tick}: ${JSON.stringify({p:g.player,o:g.objects,b:g.blasts,rows:g.tiles.map((t,i)=>t==='brick'?[i%16,Math.floor(i/16)]:null).filter(Boolean)})}`);
  checkedRoutes.add(routeKey);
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
     if(safeSupports.has(nx+','+ny)||['wall','brick','magnet'].includes(t)||!target&&(t==='fragile'||t==='switch'||g.flowers?.some(f=>f.x===nx&&f.y===ny&&!['collected','removed','gone'].includes(robbyFlowerState(f,g.tick).phase)))||t==='gate'&&!robbyGateOpen(g,nx,ny)||t==='exit'&&g.hearts!==g.total||g.objects.some(o=>o.x===nx&&o.y===ny)||g.mowers?.some(m=>m.x===nx&&m.y===ny)||!target&&g.objects.some(o=>o.x===nx&&o.y===ny-1))continue;
     const receiver=robbyTransportTarget(g,nx,ny);
     // A blocked receiver leaves the local platform walkable. This matters
     // when an inspection consignment is deliberately queued at the far end.
     const warp=receiver&&!g.objects.some(o=>o.x===receiver.x&&o.y===receiver.y)&&!g.mowers?.some(m=>m.x===receiver.x&&m.y===receiver.y)?receiver:undefined,to=warp??{x:nx,y:ny};
     if(warp&&g.objects.some(o=>o.x===to.x&&o.y===to.y-1))continue;
     queue.push({...to,path:[...p.path,d]});
    }
   }
   if(!path?.length){tick();continue;}
   const [dx,dy]=ROBBY_DELTAS[path[0]],nx=g.player.x+dx,ny=g.player.y+dy;
   if(robbyTile(g,nx,ny)==='barrier'&&!robbyBarrierOpen({...g,tick:g.tick+1},nx,ny)){tick();continue;}
   assert.ok(path?.length,`no route in ${entry+1} to ${x},${y} from ${g.player.x},${g.player.y}: ${JSON.stringify(g.objects)}`);
   tick(path[0]);if(slow&&settle&&!robbyBeltDirection(g,g.player.x,g.player.y))wait(12);
  }
  assert.fail(`navigation stalled to ${x},${y} from ${JSON.stringify(g.player)} objects ${JSON.stringify(g.objects)} circuits ${JSON.stringify(g.circuits)}`);
 };
 const shaft=(x:number,bottom:number,top:number)=>{for(let y=bottom;y>=top;y--)go(x,y,!(entry===98&&x===4&&y===7));};
 const push=(d:Direction,n=1,escape?:Direction)=>{for(let i=0;i<n;i++){
  const [dx,dy]=ROBBY_DELTAS[d],o=g.objects.find(o=>o.x===g.player.x+dx&&o.y===g.player.y+dy);
  assert.ok(o,`nothing to push ${d} from ${g.player.x},${g.player.y}: ${JSON.stringify({objects:g.objects,mowers:g.mowers,circuits:g.circuits})}`);
  for(let n=0;robbyTile(g,o.x+dx,o.y+dy)==='barrier'&&(!robbyBarrierOpen({...g,tick:g.tick+1},o.x+dx,o.y+dy)||!robbyBarrierOpen({...g,tick:g.tick+2},o.x+dx,o.y+dy))&&n<100;n++)tick();
  tick(d);assert.ok(g.events.some(e=>e.kind==='push'),`blocked push ${d} from ${g.player.x},${g.player.y}: ${JSON.stringify({objects:g.objects,events:g.events})}`);if(escape)tick(escape);wait(12);
 }};
 const release=(x:number,y:number,d:Direction,fragile=false)=>{go(x,y,false);tick(d);wait(fragile?50:35);};
 const extraSupports:Record<number,string[]>={80:['7,2'],81:['10,2'],82:['7,2'],84:['11,2'],85:['4,2','12,2'],86:['10,2'],87:['9,2','11,2'],88:['7,6'],89:['7,2','4,7']};
 for(const cell of extraSupports[base]??[])safeSupports.add(cell);
 if(entry===91){safeSupports.add('11,2');safeSupports.add('5,2');}
 if(entry===92){safeSupports.delete('11,5');safeSupports.add('5,2');safeSupports.add('11,6');}
 if(entry===93){safeSupports.add('7,2');safeSupports.add('9,2');}
 if(entry===94){safeSupports.add('4,2');safeSupports.add('8,2');safeSupports.add('8,3');safeSupports.add('5,4');}
 if(entry===95){safeSupports.add('8,5');safeSupports.add('12,5');safeSupports.add('13,7');}
 if(entry===96)safeSupports.add('12,2');
 if(entry===97)safeSupports.add('8,2');
 if(entry===98)safeSupports.add('4,7');
 if(entry===99)safeSupports.add('10,7');
 wait(delay);
 if(entry===98){shaft(12,9,7);go(10,9);go(10,8);go(10,7,false);tick('left');wait(35);go(10,7);push('right',1,'left');go(10,7);push('right',1,'left');go(10,7);push('right');safeSupports.delete('4,7');}
 if(entry===95){safeSupports.delete('8,5');release(8,5,'left',true);shaft(8,9,7);go(8,6,false);tick('down');tick('left');wait(35);}
 if(base===89){shaft(4,9,8);safeSupports.delete('4,7');release(4,7,'left',true);}
 switch(index){

 case 71:shaft(11,4,3);shaft(3,9,8);go(1,8);push('right');shaft(6,9,8);go(4,8);push('right');shaft(9,9,7);go(7,7);push('right',1,'left');break;
 case 72:shaft(6,9,8);shaft(11,9,8);break;
 case 73:go(10,7,false);tick('right');tick('left');tick('left');wait(35);shaft(7,9,7);safeSupports.delete('6,7');release(6,7,'left');push('right');go(5,4);push('left');break;
 }
 switch(level){
 case 69:
  shaft(5,6,5);go(7,5);push('left');wait(80);
  shaft(11,4,2);go(9,2);push('right',1,'left');
  shaft(7,5,3);if(entry===99){safeSupports.delete('10,7');release(10,7,'left',true);go(9,7);push('right');go(5,3);push('right');}
  go(9,3);push('left');shaft(9,5,3);go(8,3);
  for(const x of [3,4,5]){
   go(x,2,false);tick(x===5?'left':'down');go(10,7,false);wait(50);for(let n=0;!g.objects.some(o=>o.x===5&&o.y===3)&&n<1500;n++)tick();go(4,3);push('right');wait(15);go(10,7);push('right');wait(15);if((entry===90||entry===99)&&g.objects.some(o=>o.x===6&&o.y===8)&&robbyGateOpen(g,7,8)){go(7,8);push('left');}go(7,3);push('right');
  }
  if(index===79){release(6,2,'left',true);go(10,7);push('right');wait(35);}
  if(base===89)go(4,8);else shaft(4,9,8);go(3,8);go(1,8);push('right',2);wait(260);
  shaft(12,9,8);go(14,8);push('left');go(1,5);push('right');break;
 case 68:
  shaft(4,5,2);shaft(6,5,2);go(6,2);push('left');
  go(4,7);push('left');wait(25);go(4,2);push('right');
  safeSupports.delete('5,3');go(5,3);
  shaft(14,4,2);go(12,2);push('right',1,'left');wait(20);go(12,2);push('right');
  shaft(7,9,7);go(5,7);push('right');
  shaft(12,9,7);shaft(10,9,8);go(10,7,false);tick('right');tick('left');tick('left');wait(180);
  go(8,7,false);tick('left');wait(260);
  go(14,6);push('left');wait(25);go(4,7);push('left');wait(40);
  safeSupports.delete('9,8');shaft(9,9,8);go(7,8);push('right',1,'left');go(7,8);push('right');go(10,7);push('right',1,entry===93?'left':undefined);wait(300);if(entry===93){go(10,7);push('right');}
  break;
 case 67:
  shaft(2,9,7);if(entry===98){shaft(4,9,8);for(let n=0;n<100&&(!robbyBarrierOpen({...g,tick:g.tick+2},2,7)||!robbyBarrierOpen({...g,tick:g.tick+3},2,7));n++)tick();go(4,7,false);}else shaft(4,9,7);go(4,7,false);push('left');
  shaft(9,9,7);go(7,7);push('right',1,'left');wait(20);go(7,7);push('right',1,'left');go(7,7);push('right');
  if(entry!==98){shaft(12,9,7);go(10,7);push('right',1,'left');wait(20);go(10,7);push('right',1,'left');go(10,7);push('right');}wait(180);
  shaft(7,9,7);go(5,7);push('right',1,'left');wait(20);go(5,7);push('right',1,'left');wait(20);wait(260);safeSupports.delete('7,6');release(7,6,'left',true);assert.equal(robbyTile(g,12,2),'empty');
  go(11,2);tick('left');tick('right');wait(25);go(2,7);push('right');
  safeSupports.delete('3,8');shaft(3,9,8);go(11,2);push('left');wait(30);
  shaft(8,7,5);go(10,5);push('left');break;
 case 66:
  safeSupports.delete('11,2');release(11,2,'right',true);go(13,3);push('left');safeSupports.delete('12,4');shaft(12,5,4);
  shaft(5,6,5);if(entry===94){safeSupports.delete('5,4');release(5,4,'left',true);}else{go(3,4);push('right');}shaft(4,6,4);
  go(6,9);wait(260);go(1,8);if(entry===94){go(9,2);safeSupports.delete('8,2');release(8,2,'right',true);go(7,2);push('right');} // switch III: helper on, magnetic field off
  for(const x of [7,8,9])go(x,2);go(8,1);go(6,9);go(7,9);wait(60);
  if(index!==75){shaft(14,6,4);go(12,4,false);push('right');}
  shaft(10,9,7);go(8,7);push('right');
  go(6,9);go(5,9);go(5,8);shaft(4,9,8);go(6,9);go(7,9);go(2,8);push('right',1,'right');go(6,9);go(7,9);go(2,8);push('right');go(12,2);
  shaft(8,9,7);go(6,7);push('right',1,'left');go(6,7);push('right');
  shaft(13,9,7);go(11,7);push('right');break;
 case 65:
  shaft(5,5,4);shaft(7,5,4);go(7,3);push('left');
  go(4,6);push('left');wait(25);go(5,3);push('right');
  safeSupports.delete('6,4');shaft(6,5,4);
  go(12,6);push('right');safeSupports.delete('13,7');
  shaft(6,9,8);go(4,8);tick('right');tick('right');wait(15);push('left');
  shaft(11,9,7);go(13,7);push('left',1,'right');wait(25);go(9,8);push('right');if(entry===95){go(12,6);safeSupports.delete('12,5');release(12,5,'left',true);}
  shaft(12,6,3);safeSupports.delete('12,2');release(12,2,'left',true);go(13,entry===95?6:7);push('left');wait(260);
  if(index===72){go(3,8);go(2,8,false);tick('left');wait(15);go(1,8);push('right',4);}
  shaft(9,5,4);shaft(11,5,4);go(10,5);go(11,3);tick('left');tick('left');wait(25);push('right',1,'left');
  safeSupports.delete('10,4');go(10,4,false);tick('left');wait(260);break;
 case 64:
  shaft(9,5,4);shaft(11,5,4);go(11,3);push('left');
  shaft(4,9,7);go(2,7);push('right');safeSupports.delete('3,8');
  shaft(1,9,8);go(3,entry===97?9:8);push('left');
  if(index!==74){shaft(14,4,2);go(12,2);push('right');}
  shaft(13,9,7);go(11,7);push('right',1,'left');wait(20);go(11,7);push('right',1,'left');go(11,7);push('right');
  shaft(6,9,7);go(4,7);push('right',1,entry===96?'left':undefined);if(entry===96){go(4,7);push('right');}
  shaft(9,9,7);go(7,7);push('right');wait(260);assert.equal(robbyTile(g,3,2),'empty');
  go(4,2);tick('right');tick('left');wait(25);go(9,3);push('right');
  safeSupports.delete('10,4');shaft(10,5,4);go(4,2);push('right');wait(30);break;
 case 63:
  if(index!==73){go(5,4);push('left');}
  if(index!==73){shaft(14,6,4);go(12,4,false);push('right');}
  shaft(6,9,8);go(4,8);push('right');wait(180);
  shaft(3,8,7);go(1,7);push('right',1,'left');wait(20);go(3,7);push('left');
  safeSupports.delete('9,8');shaft(9,9,8);go(7,8);push('right',1,'left');go(7,8);push('right');wait(35);if(entry===91){
   safeSupports.delete('11,2');go(11,2,false);tick('left');tick('left');wait(50);go(5,3);safeSupports.delete('5,2');release(5,2,'right',true);go(12,6);
  }go(3,4);push('right');wait(25);go(10,entry===91?6:7);push('right');
  if(index!==73){shaft(10,8,7);go(8,7);push('right');}break;
 case 61:
  shaft(4,6,5);shaft(6,6,5);go(6,4);
  // Opposite laser phases: wait on the held field for the unloading cell
  // AND immediate escape to be green, never beneath queued incoming cargo.
  for(let n=0;n<100;n++){
   const escape=g.barriers!.find(b=>b.x===6&&b.y===4)!;
   if(robbyBarrierOpen({...g,tick:g.tick+1},4,4)&&robbyBarrierCycle(g.tick+2,escape.offset).open)break;
   tick();
  }
  push('left',1,'right');
  if(entry===92){shaft(11,9,7);safeSupports.delete('11,6');}
  go(11,6);push('right');wait(25);go(4,4);
  // Vacate both the receiver and its support immediately; the automatic
  // arrival may already be queued above the manually unloaded crate.
  for(let n=0;!robbyBarrierOpen({...g,tick:g.tick+1},6,4)&&n<100;n++)tick();
  tick('right');assert.ok(g.events.some(e=>e.kind==='push'));tick('down');tick('left');wait(15);safeSupports.delete('5,5');
  shaft(10,6,4);go(8,4);push('right');
  if(entry===92)go(11,8);else shaft(11,9,8);go(9,8);push('right');
  go(7,7);push('right',1,entry===92?'left':undefined);if(entry===92){go(7,7);push('right');shaft(13,9,7);safeSupports.delete('5,2');release(5,2,'right',true);}
  safeSupports.delete('7,2');release(7,2,'right',true);wait(260);go(2,4);push('right');break;
 case 60:
  shaft(10,5,4);shaft(12,5,4);go(12,3);push('left');safeSupports.delete('10,2');release(10,2,'left',true);
  go(1,6);push('right');wait(25);go(10,3);push('right');
  safeSupports.delete('11,4');shaft(11,5,4);
  shaft(1,9,8);go(3,8);push('left');
  shaft(9,4,2);go(7,2);push('right',1,entry===96?'left':undefined);if(entry===96){go(7,2);push('right');}
  if(index!==76){shaft(14,4,2);go(12,2);push('right');}
  shaft(6,9,7);go(4,7);push('right',1,'left');wait(20);go(4,7);push('right',1,entry===96?'left':undefined);if(entry===96){go(4,7);push('right');}
  shaft(9,9,7);go(7,7);push('right',1,'left');wait(20);go(7,7);push('right',1,'left');go(7,7);push('right');wait(260);
  release(6,3,'left',true);break;
 }
 if(index===71){go(1,8);push('right');wait(100);}
 if(index===74){shaft(11,9,7);go(9,7);push('right');}

 switch(base){
 case 80:case 89:
  go(11,2);push('left');if(entry!==90){safeSupports.delete('7,2');release(7,2,'left',true);}
  
  break;
 case 81:safeSupports.delete('10,2');release(10,2,entry===91?'left':'right',true);break;
 case 82:break;
 case 84:break;
 case 85:shaft(4,8,3);safeSupports.delete('4,2');release(4,2,'right',true);break;
 case 86:break;
 case 87:safeSupports.delete('9,2');release(9,2,entry===97?'right':'left',true);safeSupports.delete('11,2');release(11,2,'right',true);break;
 }
 if(entry===93){go(6,4);safeSupports.delete('7,2');release(7,2,'right',true);go(8,2);push('left');safeSupports.delete('9,2');release(9,2,'left',true);go(8,2);push('right');wait(300);}
 if(entry===94){go(10,3);safeSupports.delete('4,2');go(4,2,false);tick('down');tick('right');wait(50);safeSupports.delete('8,3');go(8,3,false);push('right');}
 if(entry===96){safeSupports.delete('12,2');release(12,2,'left',true);}
 if(entry===97){shaft(2,8,7);shaft(8,5,3);safeSupports.delete('8,2');go(8,2,false);push('left',1,'left');wait(80);go(8,2);push('left');wait(80);}
 for(const c of g.circuits??[])if(!(level===66&&c.channel===3))for(const gate of c.gates)assert.equal(robbyGateOpen(g,gate.x,gate.y),true,`closed gate ${gate.x},${gate.y}: ${JSON.stringify(g.objects)}`);
 for(let i=0;i<g.tiles.length;i++)if(g.tiles[i]==='heart')go(i%g.width,Math.floor(i/g.width));
 const exit=g.tiles.indexOf('exit');go(exit%g.width,Math.floor(exit/g.width));
 assert.equal(g.phase,'won');assert.equal(g.hearts,8);
 const replay=newRobby(robbyLevelRows(entry));for(const d of inputs)stepRobby(replay,d);assert.deepEqual(robbySnapshot(replay),robbySnapshot(g));
 return {g,inputs,cargoWarps,deliveries,robotWarps,blasts,mowerStops,mown,freightTrips,reassigned,laserDeliveries};
}
