import {robbyPushTerrainAllows,robbyTransportTarget,type RobbySnapshot} from './robby-engine.ts';
import {robbyPairedSupplyPossible} from './robby-paired-supply.ts';
import {robbySupplyChoices,robbySupplyMatches} from './robby-supply-matching.ts';

/** Additional lower bound for a sealed, terminal lock corridor. The ordinary
 * route relaxation can spend the same weight independently on I, II and III.
 * Count irreversible deliveries as well as a possible cargo holding each door.
 * This is deliberately NOT a general solver or a requirement to power every
 * circuit at once: open rooms, switches, autonomous transfers and doors already
 * held by cargo retain the optimistic answer. */
export function robbyTerminalSupplyPossible(g:RobbySnapshot,possible:readonly ReadonlySet<number>[]):boolean{
 if(g.objects.some(o=>o.kind==='bomb'||o.kind==='balloon')||g.mowers?.length||g.magnets?.length)return true;
 const key=(x:number,y:number)=>y*g.width+x,coords=(id:number)=>({x:id%g.width,y:Math.floor(id/g.width)});
 // A load permanently stranded outside every plate/door is no longer supply,
 // even though it still exists in the snapshot. Keep the route relaxation's
 // deliberately generous future positions; never require a particular solution.
 const controls=(g.circuits??[]).filter(c=>!c.switches?.length);
 const usefulLoads=(targets:ReadonlySet<number>)=>possible.filter(cells=>[...cells].some(id=>targets.has(id))).length;
 const canSupply=(i:number,id:number)=>possible[i].has(id);
 const paired=g.objects.some((o,i)=>o.kind==='crate'&&g.objects.some((p,j)=>j>i&&p.kind==='crate'&&p.y===o.y&&Math.abs(p.x-o.x)===1));
 if(!paired&&robbySupplyMatches([controls.flatMap(c=>c.plates.map(p=>key(p.x,p.y)))],possible.length,canSupply))return true;
 const neighbors=(id:number)=>{const {x,y}=coords(id);return [[x-1,y],[x+1,y],[x,y-1],[x,y+1]].filter(([x,y])=>x>=0&&y>=0&&x<g.width&&y<g.height).map(([x,y])=>key(x,y));};
 const solid=(id:number)=>id<0||id>=g.tiles.length||['wall','brick','magnet'].includes(g.tiles[id]);
 const walk=(start:number,blocked:(id:number)=>boolean)=>{
  const seen=new Set<number>(),q=[start];for(let i=0;i<q.length;i++){
   const id=q[i];if(seen.has(id)||blocked(id))continue;seen.add(id);q.push(...neighbors(id));
   const p=coords(id),to=robbyTransportTarget(g,p.x,p.y);if(to)q.push(key(to.x,to.y));
  }return seen;
 };
 const player=key(g.player.x,g.player.y);
 for(let goal=0;goal<g.tiles.length;goal++){
  if(g.tiles[goal]!=='exit'&&g.tiles[goal]!=='heart')continue;
  const corridor=new Set<number>(),q=[goal];
  for(let i=0;i<q.length;i++){
   const id=q[i],tile=g.tiles[id];if(corridor.has(id)||!['empty','moss','heart','exit','gate'].includes(tile))continue;
   if(id!==goal&&tile!=='gate'&&neighbors(id).filter(n=>!solid(n)).length>2)continue;
   corridor.add(id);q.push(...neighbors(id));
  }
  const circuits=(g.circuits??[]).filter(c=>c.plates.length&&!c.switches?.length&&c.gates.some(p=>corridor.has(key(p.x,p.y)))&&
   !walk(player,id=>solid(id)||id!==player&&c.gates.some(p=>key(p.x,p.y)===id)).has(goal));
  if(circuits.length<2)continue;
  // Robby may step directly from a plate into its adjacent door, leave that
  // door behind and finish without supplying this input with cargo. Neither
  // a static load count nor the joint cargo proof may reject that alternative.
  if(circuits.some(c=>c.plates.some(p=>c.gates.some(g=>Math.abs(p.x-g.x)+Math.abs(p.y-g.y)===1))))continue;
  const relevant=new Set(circuits.flatMap(c=>[...c.plates,...c.gates].map(p=>key(p.x,p.y))));
  const loads=usefulLoads(relevant);
  if(!paired&&robbySupplyMatches([circuits.flatMap(c=>c.plates.map(p=>key(p.x,p.y)))],possible.length,canSupply))continue;
  const entrances=new Set([...corridor].flatMap(id=>neighbors(id).filter(n=>!solid(n)&&!corridor.has(n))));
  const gates=new Set(circuits.flatMap(c=>c.gates.filter(p=>corridor.has(key(p.x,p.y))).map(p=>key(p.x,p.y))));
  const plates=new Set(circuits.flatMap(c=>c.plates.map(p=>key(p.x,p.y))));
  const belts=(id:number)=>{
   const {x,y}=coords(id),tile=g.tiles[id];if(!tile?.startsWith('belt-'))return [];
   const controlled=g.circuits?.some(c=>c.switches?.length&&c.belts?.some(b=>b.x===x&&b.y===y));
   return controlled?[-1,1]:[tile==='belt-left'?-1:1];
  };
  // Optimistically clear moss/supports, ignore cargo and open every gate. A
  // possible unattended transfer of power makes a joint static count unsafe.
  const cargoReach=(start:number,manual:boolean,crate:boolean,allowRoll:(id:number,d:number)=>boolean=()=>true)=>{
   const seen=new Set<number>(),queue=[start];
   for(let i=0;i<queue.length;i++){
    const id=queue[i];if(seen.has(id)||solid(id)||g.tiles[id]==='exit')continue;seen.add(id);
    const {x,y}=coords(id),to=robbyTransportTarget(g,x,y);if(to)queue.push(key(to.x,to.y));
    if(y+1<g.height)queue.push(id+g.width);
    for(const d of belts(id))if(x+d>=0&&x+d<g.width)queue.push(id+d);
    for(const d of [-1,1]){
     if(x+d<0||x+d>=g.width)continue;
     if(!crate&&y+1<g.height&&!solid(id+d+g.width)&&allowRoll(id,d))queue.push(id+d);
     if(manual&&x-d>=0&&x-d<g.width&&!solid(id-d)&&robbyPushTerrainAllows(g,crate?'crate':'rock',x+d,y))queue.push(id+d);
    }
    // A one-tick ordinary lift cannot be followed by a manual sideways push.
    // A belt or pad above can genuinely catch/transport it and must be retained.
    if(manual&&crate&&y>0&&y+1<g.height&&!solid(id+g.width)&&(belts(id-g.width).length||robbyTransportTarget(g,x,y-1)))queue.push(id-g.width);
   }return seen;
  };
  // If a second load could arrive automatically under an ordinary lifted
  // crate, avoid reasoning about static commitments altogether.
  const liftSupport=[...plates].some(id=>[-1,1].some(d=>{
   const {x,y}=coords(id);if(y+1>=g.height||solid(id+g.width)||x+d<0||x+d>=g.width)return false;
   return g.objects.some((o,i)=>possible[i]?.has(id+d)&&(o.kind==='rock'&&!solid(id+g.width)||belts(id+d).includes(-d)));
  }));
  if(liftSupport)continue;
  // Follow the strictly one-cell exit throat, stopping BEFORE a junction even
  // when that junction is another service gate (60's III relay). A crate in
  // this dead-end path cannot hold a door usefully: Robby cannot pass it or
  // push it onto the exit. A falling weight that moves from a LATER circuit
  // back to an EARLIER one also cannot replace the missing delivery: Robby
  // crosses these locks in the opposite order, without remote manual access.
  if(g.tiles[goal]==='exit'&&neighbors(goal).filter(n=>!solid(n)).length===1){
   const path:number[]=[];let id=goal,previous=-1;
   while(!path.includes(id)&&['empty','moss','heart','exit','gate'].includes(g.tiles[id])){
    const adjacent=neighbors(id).filter(n=>!solid(n));
    if(adjacent.length>2){
     const outside=adjacent.filter(n=>n!==previous);
     // A corner-entry gate can have two service approaches, yet a crate on
     // it still cannot be pushed OUT of the throat from either approach.
     // Do not extend through a true storage junction or an outside drop.
     if(g.tiles[id]==='gate'&&g.objects.every(o=>o.kind==='crate')&&!outside.some(n=>outside.includes(2*id-n))&&(!adjacent.includes(id+g.width)||path.includes(id+g.width)))path.push(id);
     break;
    }
    path.push(id);const next=adjacent.find(n=>n!==previous);if(next===undefined)break;
    previous=id;id=next;
   }
   const cells=new Set(path),ordered=[...path].reverse();
   const locks=circuits.filter(c=>c.gates.some(p=>cells.has(key(p.x,p.y))));
   if(locks.length>1&&!cells.has(player)&&!g.objects.some(o=>cells.has(key(o.x,o.y)))){
    const rank=(channel:number)=>ordered.flatMap((id,i)=>locks.find(c=>c.channel===channel)?.gates.some(p=>key(p.x,p.y)===id)?[i]:[]);
    const futureReuse=locks.some(source=>source.plates.some(p=>g.objects.some((o,i)=>possible[i]?.has(key(p.x,p.y))&&
     [...cargoReach(key(p.x,p.y),false,o.kind==='crate')].some(to=>to!==key(p.x,p.y)&&locks.some(target=>
      target.plates.some(t=>key(t.x,t.y)===to)&&Math.min(...rank(source.channel))<=Math.max(...rank(target.channel)))))));
    if(!futureReuse&&!robbySupplyMatches([locks.flatMap(c=>c.plates.map(p=>key(p.x,p.y)))],possible.length,canSupply))return false;
   }
  }
  if(entrances.size!==1)continue;
  if([...plates].some(id=>corridor.has(id))||g.objects.some(o=>gates.has(key(o.x,o.y))))continue;
  const targets=new Set([...plates,...gates]);
  // A sphere cannot supply a high plate and later roll into the sealed socket
  // that was indispensable as its delivery bridge. Once filled, that socket's
  // weight can never leave. Do not invent an automatic reuse of its occupant.
  // Retain every other possible arrival (above, another side, portal or belt),
  // and a sphere ALREADY on the plate: its history may have freed the socket.
  const arrivals=new Map<number,Set<number>>();
  const canArriveWithoutSocket=(index:number,plate:number,socket:number)=>{
   const o=g.objects[index];if(key(o.x,o.y)===plate)return true;
   let reach=arrivals.get(index);
   if(!reach){reach=cargoReach(key(o.x,o.y),true,false);arrivals.set(index,reach);}
   const {x,y}=coords(plate),portal=robbyTransportTarget(g,x,y);
   if(y>0&&reach.has(plate-g.width)||portal&&reach.has(key(portal.x,portal.y)))return true;
   return [-1,1].some(d=>{
    const from=plate+d;if(x+d<0||x+d>=g.width||!reach!.has(from))return false;
    if(belts(from).includes(-d))return true;
    return from+g.width!==socket&&x+2*d>=0&&x+2*d<g.width&&!solid(plate+2*d);
   });
  };
  const automaticReuse=[...plates].some(plate=>g.objects.some((o,i)=>possible[i]?.has(plate)&&
   [...cargoReach(plate,false,o.kind==='crate',(id,d)=>{
    const {x,y}=coords(id),socket=id+d+g.width;
    if(x+d<0||x+d>=g.width||y+1>=g.height||!plates.has(socket)||!solid(id+g.width))return true;
    const sealed=solid(socket-1)&&solid(socket+1)&&solid(socket+g.width);
    return !sealed||canArriveWithoutSocket(i,id,socket);
   })].some(n=>n!==plate&&targets.has(n))));
  if(automaticReuse)continue;
  // Merely counting usable cargo misses regional shortages: six weights may
  // be useful somewhere while only two can still reach three upper inputs.
  // This joint test also runs with belts elsewhere in the level; automatic
  // transfers between these particular inputs were already retained above.
  const requirements=circuits.map(c=>[
   c.plates.map(p=>key(p.x,p.y)),...c.gates.filter(p=>corridor.has(key(p.x,p.y))).map(p=>[key(p.x,p.y)]),
  ]);
  if(!robbySupplyMatches(robbySupplyChoices(requirements),possible.length,canSupply))return false;
  let minimum=0;
  for(const c of circuits){
   const permanent=c.plates.filter(p=>{
    const id=key(p.x,p.y);
    return ![...cargoReach(id,true,true),...cargoReach(id,true,false)].some(n=>n!==id&&targets.has(n));
   }).length;
   // Either all inputs remain supplied, OR a separate load holds the door
   // after its irreversible input deliveries. Permit the cheaper alternative.
   minimum+=Math.min(c.plates.length,permanent+1);
  }
  if(loads<minimum)return false;
  if(paired&&!robbyPairedSupplyPossible(g,possible,requirements))return false;
 }
 return true;
}
