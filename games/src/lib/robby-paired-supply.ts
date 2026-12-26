import {robbyTransportTarget,type RobbySnapshot} from './robby-engine.ts';

const cache=new Map<string,boolean>();

/** A bounded, optimistic two-crate proof for a terminal lock corridor. Unlike
 * independent cargo floods, both neighbours must coexist: clearing a pushing
 * position by dropping one crate must not leave that same crate at its former
 * height. All other cargo, moss and gate obstructions are deliberately ignored.
 * Exhausting the budget means "unknown", never "lost". */
export function robbyPairedSupplyPossible(g:RobbySnapshot,possible:readonly ReadonlySet<number>[],requirements:readonly (readonly number[][])[]):boolean{
 if(g.objects.some(o=>o.kind!=='crate'||o.moving)||g.mowers?.length||g.magnets?.length||g.tiles.some(t=>t==='fragile'||t==='barrier'||t.startsWith('belt-')))return true;
 const width=g.width,key=(x:number,y:number)=>y*width+x;
 const solid=(id:number)=>id<0||id>=g.tiles.length||['wall','brick','magnet','exit'].includes(g.tiles[id]);
 const next=(id:number,d:number)=>{
  const to=id+d;
  return solid(to)||Math.abs(d)===1&&Math.floor(to/width)!==Math.floor(id/width)?undefined:to;
 };
 const portals=new Map<number,number>();
 for(let id=0;id<g.tiles.length;id++){
  const to=robbyTransportTarget(g,id%width,Math.floor(id/width));if(to)portals.set(id,key(to.x,to.y));
 }
 const cargo=g.objects.map(o=>key(o.x,o.y));
 const pairs=cargo.flatMap((id,i)=>cargo.flatMap((other,j)=>i<j&&Math.floor(id/width)===Math.floor(other/width)&&Math.abs(id-other)===1?[[i,j]]:[]));
 const terrain=g.tiles.map((_,id)=>solid(id)?'1':'0').join('');
 // Choose either every input plate of a circuit or cargo holding one of its
 // terminal gates. Other weights retain their generous independent positions.
 const choices:number[][]=[[]];
 for(const options of requirements){
  const previous=choices.splice(0);for(const before of previous)for(const option of options)choices.push([...before,...option]);
 }
 const supplied=(a:number,b:number,left:number,right:number)=>{
  return choices.some(targets=>{
   const assigned=new Map<number,number>();
   const match=(target:number,seen:Set<number>):boolean=>{
    for(let i=0;i<possible.length;i++){
     if(seen.has(i)||!(i===a?left===targets[target]:i===b?right===targets[target]:possible[i].has(targets[target])))continue;
     seen.add(i);const old=assigned.get(i);
     if(old===undefined||match(old,seen)){assigned.set(i,target);return true;}
    }return false;
   };
   return targets.every((_,i)=>match(i,new Set()));
  });
 };
 for(const [a,b] of pairs){
  if(supplied(a,b,cargo[a],cargo[b]))continue;
  const areas=new Map<number,Set<number>[]>();
  const area=(player:number,left:number,right:number)=>{
   const configuration=left*g.tiles.length+right,known=areas.get(configuration)??[];
   const cached=known.find(cells=>cells.has(player));if(cached)return cached;
   const seen=new Set<number>(),q=[player];
   for(let i=0;i<q.length;i++){
    const id=q[i];if(solid(id)||id===left||id===right||seen.has(id))continue;
    seen.add(id);for(const d of [-1,1,-width,width]){const to=next(id,d);if(to!==undefined)q.push(to);}
    const to=portals.get(id);if(to!==undefined)q.push(to);
   }
   known.push(seen);areas.set(configuration,known);return seen;
  };
  const root=area(key(g.player.x,g.player.y),cargo[a],cargo[b]);
  if(!root.size)continue;
  const rootPlayer=Math.min(...root);
  const signature=JSON.stringify([width,terrain,[...portals],a,b,cargo,rootPlayer,[a,b].map(i=>key(g.player.x,g.player.y)===cargo[i]+width),requirements,possible.map(cells=>[...cells].filter(id=>requirements.some(options=>options.some(option=>option.includes(id)))).sort((a,b)=>a-b))]);
  const cached=cache.get(signature);if(cached!==undefined){if(!cached)return false;continue;}
  type State={left:number;right:number;player:number;lifted:number};
  const queue:State[]=[{left:cargo[a],right:cargo[b],player:rootPlayer,lifted:0}],seen=new Set<string>();
  let success=false,unknown=false;
  for(let n=0;n<queue.length;n++){
   if(seen.size>=2048){unknown=true;break;}
   const s=queue[n],walk=area(s.player,s.left,s.right),player=Math.min(...walk);
   const id=[s.left,s.right,player,s.lifted].join(',');if(seen.has(id))continue;seen.add(id);
   if(supplied(a,b,s.left,s.right)){success=true;break;}
   for(const side of [0,1]){
    const from=side?s.right:s.left,other=side?s.left:s.right,bit=1<<side;
    const add=(to:number|undefined,p=player,lift=false)=>{
     if(to===undefined||to===other)return;
     queue.push({left:side?s.left:to,right:side?to:s.right,player:p,lifted:s.lifted&~bit|(lift?bit:0)});
    };
    // Transport/gravity are optional, even on a bare floor; this intentionally
    // overestimates support and timing. Arrival locks may also be ignored.
    add(portals.get(from));add(next(from,width));
    const supported=!(s.lifted&bit)||next(from,width)===other;
    if(!supported)continue;
    for(const d of [-1,1,width,-width]){
     // Digging/walking underneath arms the falling warning BEFORE the next
     // input; a moving crate cannot then be lifted. A genuine initial lift,
     // a carrier pad or a robot arriving underneath by transport is different.
     const initial=from===cargo[side?b:a]&&key(g.player.x,g.player.y)===from+width;
     if(d===-width&&!initial&&!portals.has(from)&&!portals.has(from+width))continue;
     const standing=next(from,-d);if(standing!==undefined&&walk.has(standing))add(next(from,d),from,d===-width);
    }
   }
  }
  const result=success||unknown;
  if(cache.size>=64)cache.delete(cache.keys().next().value!);cache.set(signature,result);
  if(!result)return false;
 }
 return true;
}
