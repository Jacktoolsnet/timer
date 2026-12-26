import {ROBBY_MAGNET_RANGE,robbyBeltDirection,robbyPushTerrainAllows,robbyTile,robbyTransportTarget,type RobbySnapshot} from './robby-engine.ts';
import {robbyTerminalSupplyPossible} from './robby-terminal-supply.ts';

/** A conservative impossibility check, not an exhaustive puzzle solver.
 * Relax future cargo/bomb positions, but do not assume access THROUGH current
 * cargo to clear its own support or pushing position. Only stop a run when
 * even this relaxed world has no route to the exit or a required heart. */
export function robbyHasPossibleRoute(game:RobbySnapshot):boolean{
 const key=(x:number,y:number)=>y*game.width+x;
 const inside=(x:number,y:number)=>x>=0&&y>=0&&x<game.width&&y<game.height;
 const neighbors=[[0,-1],[0,1],[-1,0],[1,0]] as const;
 const bombs=game.objects.filter(o=>o.kind==='bomb');
 const blastable=new Set<number>();
 const flood=(x:number,y:number,blocked:(x:number,y:number)=>boolean)=>{
  const seen=new Set<number>(),queue=[{x,y}];
  for(let i=0;i<queue.length;i++){
   const p=queue[i],id=key(p.x,p.y);if(!inside(p.x,p.y)||seen.has(id)||blocked(p.x,p.y))continue;
   seen.add(id);for(const [dx,dy] of neighbors)queue.push({x:p.x+dx,y:p.y+dy});
   const target=robbyTransportTarget(game,p.x,p.y);if(target)queue.push(target);
  }
  return seen;
 };
 // A remaining bomb may still open a cracked gate. Propagate possible blast
 // areas through such gates until stable; walls themselves remain impassable.
 let changed=true;
 while(changed){
  changed=false;
  for(const bomb of bombs){
   const positions=flood(bomb.x,bomb.y,(x,y)=>{
    const t=robbyTile(game,x,y);return t==='wall'||t==='magnet'||(t==='brick'&&!blastable.has(key(x,y)));
   });
   for(const id of positions){
    const x=id%game.width,y=Math.floor(id/game.width);
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
     if(!inside(x+dx,y+dy))continue;const target=key(x+dx,y+dy);
     if(!blastable.has(target)){blastable.add(target);changed=true;}
    }
   }
  }
 }
 // Fragile floor is walkable and can break after a visit (or a blast).
 // Never treat it as a permanent wall while proving impossibility.
 // Rhythmic barriers also have a guaranteed future opening: retain that edge
 // for Robby and cargo instead of falsely ending a level during a closed phase.
 const fixed=new Set<number>();
 for(let y=0;y<game.height;y++)for(let x=0;x<game.width;x++){
  const t=robbyTile(game,x,y);if(t==='wall'||t==='magnet'||(t==='brick'&&!blastable.has(key(x,y))))fixed.add(key(x,y));
 }
 const hard=(x:number,y:number)=>!inside(x,y)||fixed.has(key(x,y));
 // Optimistic future magnetic motion: switches and cleared moss can expose a
 // field later. Retain possible lateral edges even without push access behind.
 const magnetic=(x:number,y:number)=>[-1,1].filter(dx=>(game.magnets??[]).some(m=>
  m.y===y&&Math.sign(m.x-x)===dx&&Math.abs(m.x-x)<=ROBBY_MAGNET_RANGE&&
  Array.from({length:Math.abs(m.x-x)-1},(_,i)=>x+dx*(i+1)).every(nx=>!hard(nx,y))));
 const objectBlocked=(x:number,y:number)=>hard(x,y)||robbyTile(game,x,y)==='exit';
 // Find which objects could vacate their CURRENT cell, starting with moves
 // that do not depend on another stationary object disappearing first. Growing
 // this set (rather than freezing isolated objects one by one) also proves
 // mutual jams: adjacent crates cannot push/pull each other out of a corridor.
 // Terrain, gate power and Robby's access remain deliberately optimistic here.
 const objectAt=new Map(game.objects.map(o=>[key(o.x,o.y),o]));
 const vacatable=new Set(game.objects.filter(o=>o.kind==='bomb'||o.moving||blastable.has(key(o.x,o.y))||o.kind==='crate'&&robbyTile(game,o.x,o.y)==='barrier').map(o=>o.id));
 const occupied=(x:number,y:number)=>{const o=objectAt.get(key(x,y));return !!o&&!vacatable.has(o.id);};
 const cargoBlocked=(x:number,y:number)=>objectBlocked(x,y)||occupied(x,y);
 const standingBlocked=(x:number,y:number)=>hard(x,y)||occupied(x,y);
 changed=true;
 while(changed){
  changed=false;
  for(const o of game.objects){
   if(vacatable.has(o.id)||fixed.has(key(o.x,o.y)))continue;
   const {x,y}=o;
   const vertical=!cargoBlocked(x,y+(o.kind==='balloon'?-1:1));
   const roll=o.kind!=='balloon'&&o.kind!=='crate'&&[-1,1].some(dx=>!cargoBlocked(x+dx,y)&&!cargoBlocked(x+dx,y+1));
   const push=o.kind!=='balloon'&&(o.kind==='crate'?neighbors.some(([dx,dy])=>!cargoBlocked(x+dx,y+dy)&&robbyPushTerrainAllows(game,o.kind,x+dx,y+dy)&&!standingBlocked(x-dx,y-dy)):[-1,1].some(dx=>!cargoBlocked(x+dx,y)&&!standingBlocked(x-dx,y)));
   const belt=o.kind!=='balloon'&&robbyBeltDirection(game,x,y);
   const reversible=game.circuits?.some(c=>c.switches?.length&&c.belts?.some(b=>b.x===x&&b.y===y));
   const carried=!!belt&&(!cargoBlocked(x+belt,y)||reversible&&!cargoBlocked(x-belt,y));
   const target=robbyTransportTarget(game,x,y),transported=!!target&&!cargoBlocked(target.x,target.y);
   if(vertical||roll||push||carried||transported||o.kind==='rock'&&magnetic(x,y).some(dx=>!cargoBlocked(x+dx,y))){vacatable.add(o.id);changed=true;}
  }
 }
 for(const o of game.objects)if(!vacatable.has(o.id))fixed.add(key(o.x,o.y));
 // A reachable plate is not enough: Robby cannot stand on a remote plate
 // and walk through its gate simultaneously. Track where each actual weight
 // could get instead of treating weights as freely flying flood-fill seeds.
 const switchable=new Set<number>((game.circuits??[]).filter(c=>c.latched).map(c=>c.channel));
 const beltDirections=(x:number,y:number)=>{
  const d=robbyBeltDirection(game,x,y);if(!d)return [];
  const c=game.circuits?.find(c=>c.belts?.some(b=>b.x===x&&b.y===y));
  return c&&switchable.has(c.channel)&&c.switches?.length?[d,-d]:[d];
 };
 const occupiedGates=new Set<number>();
 const closed=new Set<number>();
 for(const c of game.circuits??[])for(const g of c.gates){
  const id=key(g.x,g.y);
  if(game.mowers?.some(m=>m.x===g.x&&m.y===g.y)||game.player.x===g.x&&game.player.y===g.y||game.objects.some(o=>o.x===g.x&&o.y===g.y))occupiedGates.add(id);
  else closed.add(id);
 }
 const blocked=(x:number,y:number)=>hard(x,y)||closed.has(key(x,y));
 const weights=[...game.objects.filter(o=>o.kind!=='balloon'),...(game.mowers??[]).map(m=>({...m,kind:'mower' as const}))];
 const positions=weights.map(o=>new Set([key(o.x,o.y)]));
 const stablePositions=weights.map(o=>new Set([key(o.x,o.y)]));
 // No stationary cargo is a walking edge until there is an independently
 // possible way to clear it. Otherwise a crate above inaccessible moss could
 // grant the very access needed to dig its support or stand behind it.
 const heldCargo=new Set(game.objects.map(o=>key(o.x,o.y)));
 const walkBlocked=(x:number,y:number)=>blocked(x,y)||heldCargo.has(key(x,y))&&!(game.player.x===x&&game.player.y===y);
 // The broad blast relaxation above keeps future cracked passages possible.
 // It must not also free current cargo THROUGH a still-unpowered gate: that
 // can invent a circular rescue by the bomb whose release needs this cargo.
 const accessBlast=new Set<number>();
 // Bipartite matching: a weight cannot press two plates simultaneously.
 const canPower=(plates:{x:number;y:number}[],robotPlate:(x:number,y:number)=>boolean,excluded=-1,transientPlate:(x:number,y:number)=>boolean=()=>false,origin?:{x:number;y:number})=>{
  if(!plates.length)return false;
  const candidates=plates.map(p=>{
   const result=positions.flatMap((cells,i)=>{
    const leavingOwnPlate=i===excluded&&origin?.x===p.x&&origin.y===p.y;
    return (i!==excluded||leavingOwnPlate)&&cells.has(key(p.x,p.y))&&(leavingOwnPlate||stablePositions[i].has(key(p.x,p.y))||transientPlate(p.x,p.y))?[i]:[];
   });
   if(robotPlate(p.x,p.y))result.push(weights.length);
   return result;
  });
  const assigned=new Map<number,number>();
  const match=(plate:number,seen:Set<number>):boolean=>{
   for(const weight of candidates[plate]){
    if(seen.has(weight))continue;seen.add(weight);
    const previous=assigned.get(weight);
    if(previous===undefined||match(previous,seen)){assigned.set(weight,plate);return true;}
   }
   return false;
  };
  return candidates.every((_,i)=>match(i,new Set()));
 };
 changed=true;
 while(changed){
  changed=false;
  const accessible=flood(game.player.x,game.player.y,walkBlocked);
  // A mower can clear a remote support even when Robby cannot reach that room.
  // It cannot use transport pads, but its possible ordinary routes still count.
  const mowerReach=(game.mowers??[]).map(m=>flood(m.x,m.y,(x,y)=>walkBlocked(x,y)||['heart','exit','transport'].includes(robbyTile(game,x,y))));
  for(const bomb of bombs)for(const id of flood(bomb.x,bomb.y,(x,y)=>{
   const t=robbyTile(game,x,y);if(!inside(x,y)||t==='wall'||t==='magnet'||t==='brick'&&!accessBlast.has(key(x,y)))return true;
   if(!closed.has(key(x,y)))return false;
   const c=game.circuits?.find(c=>c.gates.some(g=>g.x===x&&g.y===y));
   // Robby may hold a remote plate while a bomb moves automatically. Do not
   // require that he can walk through that gate after leaving the plate.
   const index=weights.findIndex(w=>w.id===bomb.id&&w.kind==='bomb');
   return !c||!switchable.has(c.channel)&&!canPower(c.plates,(px,py)=>accessible.has(key(px,py)),index,()=>false,bomb);
  })){
   const x=id%game.width,y=Math.floor(id/game.width);
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(inside(x+dx,y+dy)&&!accessBlast.has(key(x+dx,y+dy))){accessBlast.add(key(x+dx,y+dy));changed=true;}
  }
  for(const o of game.objects){
   const {x,y}=o,id=key(x,y);if(!heldCargo.has(id))continue;
   // Cleared floors allow automatic motion without Robby. Moss/hearts and
   // fragile supports, however, cannot be removed from an inaccessible room.
   // Gate power, independent cargo moves and remote helpers grow together;
   // none may justify the access needed for its own first move.
   const free=(nx:number,ny:number,standing?:{x:number;y:number})=>{
    if(objectBlocked(nx,ny)||heldCargo.has(key(nx,ny)))return false;
    if(closed.has(key(nx,ny))){
     const c=game.circuits?.find(c=>c.gates.some(g=>g.x===nx&&g.y===ny));
     const index=weights.findIndex(w=>w.id===o.id&&w.kind===o.kind);
     if(!c||!switchable.has(c.channel)&&!canPower(c.plates,(px,py)=>accessible.has(key(px,py))&&(!standing||standing.x===px&&standing.y===py),index,()=>false,{x,y}))return false;
    }
    return !['moss','heart','fragile'].includes(robbyTile(game,nx,ny))||accessible.has(key(nx,ny))||mowerReach.some(cells=>cells.has(key(nx,ny)))||accessBlast.has(key(nx,ny))||game.floors?.some(f=>f.x===nx&&f.y===ny&&f.breakAt!==undefined);
   };
   const target=robbyTransportTarget(game,x,y);
   const arrival=o.portalLock?.x===x&&o.portalLock.y===y;
   const transfer=!!target&&!arrival&&free(target.x,target.y);
   const automatic=!target||arrival;
   const fall=automatic&&free(x,y+(o.kind==='balloon'?-1:1));
   const roll=automatic&&o.kind!=='crate'&&o.kind!=='balloon'&&[-1,1].some(dx=>free(x+dx,y)&&free(x+dx,y+1));
   const push=o.kind!=='balloon'&&(o.kind==='crate'?neighbors:[[-1,0],[1,0]]).some(([dx,dy])=>
    accessible.has(key(x-dx,y-dy))&&free(x+dx,y+dy,{x:x-dx,y:y-dy})&&robbyPushTerrainAllows(game,o.kind,x+dx,y+dy));
   const pulled=automatic&&o.kind==='rock'&&magnetic(x,y).some(dx=>free(x+dx,y));
   const carried=o.kind!=='balloon'&&beltDirections(x,y).some(dx=>free(x+dx,y));
   if(o.moving||accessBlast.has(id)||o.kind==='crate'&&robbyTile(game,x,y)==='barrier'||transfer||fall||roll||push||pulled||carried){heldCargo.delete(id);changed=true;}
  }
  // Mowers can still reach switches/plates when Robby is cut off. Deliberately
  // relax their deterministic headings (never assume a potential helper dead).
  for(const c of game.circuits??[])if(!switchable.has(c.channel)&&c.switches?.some(p=>accessible.has(key(p.x,p.y))||mowerReach.some(cells=>cells.has(key(p.x,p.y))))){switchable.add(c.channel);changed=true;}
  for(const [index,o] of weights.entries()){
   if(o.kind!=='mower'&&fixed.has(key(o.x,o.y)))continue;
   if(heldCargo.has(key(o.x,o.y)))continue;
   if(o.kind==='mower'){
    const cells=mowerReach[(game.mowers??[]).findIndex(m=>m.id===o.id)];
    for(const id of cells??[])if(!positions[index].has(id)){positions[index].add(id);stablePositions[index].add(id);changed=true;}
    continue;
   }
   if(o.kind==='bomb'){
    // Keep the existing deliberately optimistic bomb relaxation.
    for(const id of flood(o.x,o.y,blocked))if(!positions[index].has(id)){positions[index].add(id);stablePositions[index].add(id);changed=true;}
    continue;
   }
   // A gate cannot be held open by the same weight that we are transporting
   // through it. For a push, Robby must actually stand behind the cargo, not
   // simultaneously on a remote plate. Automatic motion may use Robby as weight.
   // Moving directly from a plate into its adjacent gate is legal: the gate
   // is powered before the move and remains open once occupied by the cargo.
   const canEnter=(x:number,y:number,standing?:{x:number;y:number},origin?:{x:number;y:number})=>{
    if(!inside(x,y)||hard(x,y)||heldCargo.has(key(x,y))||robbyTile(game,x,y)==='exit')return false;
    if(standing&&!robbyPushTerrainAllows(game,o.kind,x,y))return false;
    if(robbyTile(game,x,y)!=='gate'||occupiedGates.has(key(x,y)))return true;
    const circuit=game.circuits?.find(c=>c.gates.some(g=>g.x===x&&g.y===y));
    return !!circuit&&(switchable.has(circuit.channel)||canPower(circuit.plates,(px,py)=>accessible.has(key(px,py))&&(!standing||standing.x===px&&standing.y===py),index,(px,py)=>!standing||standing.x===px&&standing.y===py+1,origin));
   };
   // A crate pushed upwards rests on Robby for just the warning tick, then
   // falls back. It cannot climb a cleared shaft by chaining imaginary lifts.
   // A belt or another potential supporting weight can make the lift stable.
   const seen=new Set<string>(),queue=[{x:o.x,y:o.y,lifted:false}];
   for(let i=0;i<queue.length;i++){
    const {x,y,lifted}=queue[i],stateKey=key(x,y)+':'+Number(lifted);
    if(seen.has(stateKey))continue;seen.add(stateKey);
    const id=key(x,y);if(!positions[index].has(id)){positions[index].add(id);changed=true;}
    // Another crate cannot be teleported underneath: Robby is standing there
    // during the lift. Only automatic lateral delivery can replace him before
    // gravity acts (or a floating capsule, retained as an optimistic exception).
    const automaticSupport=positions.some((cells,j)=>j!==index&&[-1,1].some(dx=>{
     const sx=x-dx,sy=y+1;
     return cells.has(key(sx,sy))&&(beltDirections(sx,sy).includes(dx)||weights[j].kind!=='crate'&&!hard(x,y+2));
    }));
    const supported=!lifted||!!robbyBeltDirection(game,x,y)||automaticSupport||game.objects.some(o=>o.kind==='balloon');
    if(supported&&!stablePositions[index].has(id)){stablePositions[index].add(id);changed=true;}
    const add=(nx:number,ny:number,nextLifted=false,standing?:{x:number;y:number})=>{
     if(canEnter(nx,ny,standing,{x,y}))queue.push({x:nx,y:ny,lifted:nextLifted});
    };
    const target=robbyTransportTarget(game,x,y);if(target)add(target.x,target.y);
    for(const belt of beltDirections(x,y))add(x+belt,y);
    if(o.kind==='rock')for(const dx of magnetic(x,y))add(x+dx,y);
    add(x,y+1); // Gravity can never recover lost height.
    if(!supported)continue;
    for(const dx of [-1,1]){
     if(accessible.has(key(x-dx,y)))add(x+dx,y,false,{x:x-dx,y});
     if(o.kind!=='crate'&&canEnter(x+dx,y,undefined,{x,y}))add(x+dx,y+1);
    }
    if(o.kind==='crate'&&accessible.has(key(x,y+1)))add(x,y-1,true,{x,y:y+1});
   }
  }
  for(const c of game.circuits??[]){
   const powered=switchable.has(c.channel)||canPower(c.plates,(x,y)=>accessible.has(key(x,y))&&c.gates.some(g=>Math.abs(g.x-x)+Math.abs(g.y-y)===1),-1,(x,y)=>c.gates.some(g=>Math.abs(g.x-x)+Math.abs(g.y-(y+1))===1));
   for(const g of c.gates){
    // Automatic cargo can occupy a gate while Robby holds a remote plate.
    // An occupied gate then stays open for Robby to push that cargo onward.
    if((powered||positions.some(cells=>cells.has(key(g.x,g.y))))&&closed.delete(key(g.x,g.y)))changed=true;
   }
  }
 }
 const reachable=flood(game.player.x,game.player.y,walkBlocked);
 return game.tiles.every((tile,id)=>(tile!=='exit'&&tile!=='heart')||reachable.has(id))&&robbyTerminalSupplyPossible(game,positions);
}
