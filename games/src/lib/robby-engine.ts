import {ROBBY_LEVEL_COUNT,robbyExpansionRows} from './robby-expansion-levels.ts';
export {ROBBY_LEVEL_COUNT} from './robby-expansion-levels.ts';
import {robbyFlowerState,ROBBY_FLOWER_BUD_TICKS,ROBBY_SEED_GROW_TICKS,ROBBY_FLOWER_GROUP_POINTS,type RobbyFlower} from './robby-flowers.ts';
import {robbyMowerNavigation} from './robby-mower-navigation.ts';
/** Integer-grid simulation. Rendering never decides collisions or puzzle rules. */
export type Direction='up'|'down'|'left'|'right';
export type Tile='wall'|'brick'|'moss'|'empty'|'heart'|'exit'|'plate'|'gate'|'belt-left'|'belt-right'|'fragile'|'switch'|'transport'|'barrier'|'magnet';
export type RobbyObject={id:number;kind:'rock'|'balloon'|'bomb'|'crate';x:number;y:number;moving:boolean;fuse?:number;portalLock?:{x:number;y:number}};
export type RobbyCircuit={channel:number;plates:{x:number;y:number}[];gates:{x:number;y:number}[];switches?:{x:number;y:number}[];belts?:{x:number;y:number}[];latched?:boolean};
export type RobbyFloor={x:number;y:number;breakAt?:number;brokenAt?:number};
export type RobbyTransport={channel:number;ends:{x:number;y:number}[]};
export type RobbyWarp={entity:number|'robot';from:{x:number;y:number};to:{x:number;y:number};tick:number};
export type RobbyMower={id:number;x:number;y:number;direction:Direction;rng?:number;actions?:number};
export type RobbyMowerWreck={id:number;x:number;y:number;tick:number};
export type RobbyMagnet={x:number;y:number;channel:number};
export type RobbyBarrier={x:number;y:number;offset:number};
export type RobbySnapshot={width:number;height:number;tiles:Tile[];player:{x:number;y:number};objects:RobbyObject[];phase:'playing'|'lost'|'won';hearts:number;total:number;moves:number;tick:number;score?:number;bonusGroups?:number[];flowers?:RobbyFlower[];blasts?:{x:number;y:number;tick:number}[];death?:'crush'|'blast';circuits?:RobbyCircuit[];floors?:RobbyFloor[];portals?:RobbyTransport[];portalLock?:{x:number;y:number};warps?:RobbyWarp[];mowers?:RobbyMower[];wrecks?:RobbyMowerWreck[];magnets?:RobbyMagnet[];barriers?:RobbyBarrier[]};
export type RobbyGame=RobbySnapshot&{events:{kind:'dig'|'heart'|'push'|'fall'|'lose'|'win'|'arm'|'explode'|'gate'|'convey'|'crack'|'crumble'|'switch'|'warp'|'barrier-open'|'barrier-close'|'barrier-warn'|'magnet'|'mow'|'mower-turn'|'mower-break'|'flower'|'flower-group';x:number;y:number}[]};
export const ROBBY_TICK=.18;
/** Slow enough to step off or countersteer; frozen whenever the simulation is paused. */
export const ROBBY_BELT_TICKS=3;
/** Twelve full ticks to leave a cracked plate: 2.16 seconds, never reset by re-entry. */
export const ROBBY_FRAGILE_TICKS=12;
/** One generous 8.64s cycle: closed 3.24s, open 5.4s, last 1.44s warn. */
export const ROBBY_BARRIER_CLOSED_TICKS=18;
export const ROBBY_BARRIER_OPEN_TICKS=30;
export const ROBBY_BARRIER_WARN_TICKS=8;
export const ROBBY_MAGNET_RANGE=4;
export const ROBBY_MAGNET_TICKS=3;
export const ROBBY_MOWER_TICKS=7;

export const ROBBY_BOMB_FUSE=Math.ceil(2.5/ROBBY_TICK);
export const ROBBY_DELTAS:Record<Direction,readonly[number,number]>={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
export const ROBBY_LEVEL_NAME='01 / REBOOT';
/** All dynamic objects begin supported. Eight cores and no timer: learn by exploring. */
export function robbyLevelRows(level=0){
 if(!Number.isInteger(level)||level<0||level>=ROBBY_LEVEL_COUNT)throw new Error('Unknown level');
 if(level>=24)return robbyExpansionRows(level);
 if(level>=2&&level<ROBBY_LEVEL_COUNT){
  const a:string[][]=Array.from({length:11},(_,y)=>Array.from({length:16},(_,x)=>x===0||x===15||y===0||y===10?'#':'m'));
  const put=(symbol:string,cells:number[][])=>{for(const [x,y] of cells)a[y][x]=symbol;};
  if(level===2){
   for(let y=1;y<10;y++)a[y][8]='#';
   put('I',[[8,5]]);put('1',[[6,5]]);put('C',[[4,5]]);
   put('h',[[2,2],[4,2],[2,8],[6,8],[10,2],[13,3],[10,7],[13,8]]);a[7][2]='R';
  }else if(level===3){
   for(let y=1;y<10;y++){a[y][5]='#';a[y][10]='#';}
   put('I',[[5,3]]);put('J',[[10,7]]);put('1',[[3,5]]);put('2',[[8,7]]);put('C',[[2,3],[7,6]]);
   put('h',[[2,2],[4,8],[7,2],[9,8],[6,8],[12,2],[13,6],[12,8]]);a[8][1]='R';
  }else if(level===4){
   for(let y=1;y<10;y++){a[y][7]='#';a[y][11]='#';}
   put('I',[[7,6]]);put('J',[[11,4]]);put('1',[[4,8]]);put('2',[[8,7]]);put('O',[[4,6]]);put('C',[[9,5]]);
   put('#',[[3,6],[5,6],[3,9],[4,9],[5,9]]);
   put('h',[[2,2],[5,2],[2,8],[9,2],[10,8],[13,2],[13,6],[13,8]]);a[7][2]='R';
  }
  if(level===5){
   for(let y=1;y<10;y++)a[y][9]='#';
   put('I',[[9,5]]);put('1',[[7,5]]);put('C',[[3,2]]);
   put('>',[[3,4],[4,4],[5,4],[6,4]]);put('<',[[11,7],[12,7],[13,7]]);
   put('#',[[2,4]]);
   put('h',[[2,2],[5,2],[2,8],[7,8],[11,2],[13,3],[11,6],[13,8]]);a[7][2]='R';
  }else if(level===6){
   for(let y=1;y<10;y++){a[y][5]='#';a[y][10]='#';}
   put('I',[[5,7]]);put('J',[[10,7]]);put('1',[[4,5]]);put('2',[[7,6]]);
   put('C',[[2,2],[9,3]]);put('>',[[2,4],[3,4]]);put('<',[[9,5],[8,5]]);
   put('#',[[1,4]]);
   put('h',[[1,2],[4,2],[2,8],[6,2],[8,8],[12,2],[13,6],[12,8]]);a[7][2]='R';
  }
  if(level===7){
   for(let y=1;y<10;y++)a[y][8]='#';
   put('I',[[8,5]]);put('1',[[6,6]]);put('C',[[6,3]]);put('F',[[3,7],[6,4],[11,4]]);
   put('h',[[2,2],[4,2],[2,8],[6,8],[10,2],[13,3],[10,7],[13,8]]);a[7][2]='R';
  }else if(level===8){
   for(let y=1;y<10;y++){a[y][5]='#';a[y][10]='#';}
   put('I',[[5,5]]);put('J',[[10,7]]);put('1',[[4,6]]);put('2',[[7,7]]);
   put('C',[[2,2],[9,3]]);put('F',[[2,3],[9,4],[6,8]]);
   put('>',[[2,4],[3,4]]);put('<',[[9,5],[8,5]]);put('#',[[1,4]]);
   put('h',[[1,2],[4,2],[2,8],[6,2],[8,8],[12,2],[13,6],[12,8]]);a[7][2]='R';
  }
  if(level===9){
   for(let y=1;y<10;y++)a[y][8]='#';
   put('I',[[8,5]]);put('a',[[4,5]]);
   put('h',[[2,2],[5,2],[2,8],[6,8],[10,2],[13,3],[10,7],[13,8]]);a[7][2]='R';
  }else if(level===10){
   for(let y=1;y<10;y++){a[y][10]='#';a[y][12]='#';}
   put('J',[[10,7]]);put('K',[[12,7]]);put('2',[[3,5]]);put('3',[[9,5]]);
   put('C',[[5,2],[7,2]]);put('(',[[4,4],[5,4],[6,4],[7,4],[8,4]]);put('a',[[6,7]]);
   put('h',[[1,2],[4,2],[2,8],[8,8],[11,2],[11,8],[13,6],[13,8]]);a[7][2]='R';
  }
  if(level===11){
   for(let y=1;y<10;y++)a[y][8]='#';
   put('p',[[4,5],[11,5]]);
   put('h',[[2,2],[5,2],[2,8],[6,8],[10,2],[13,3],[10,7],[13,8]]);a[7][2]='R';
  }else if(level===12){
   for(let y=1;y<10;y++){a[y][7]='#';a[y][12]='#';}
   put('p',[[3,4],[9,3]]);put('q',[[4,8],[10,8]]);
   put('I',[[12,7]]);put('1',[[9,5]]);put('C',[[2,2]]);put('>',[[2,4]]);put('#',[[1,4]]);
   put('h',[[1,2],[5,2],[2,8],[6,8],[8,2],[11,2],[13,6],[13,8]]);a[7][2]='R';
  }
  if(level===13){
   for(let y=1;y<10;y++)a[y][8]='#';
   put('Z',[[8,5]]);
   put('h',[[2,2],[5,2],[2,8],[6,8],[10,2],[13,3],[10,7],[13,8]]);a[7][2]='R';
  }else if(level===14){
   for(let y=1;y<10;y++){a[y][8]='#';a[y][11]='#';}
   put('I',[[8,5]]);put('Y',[[11,5]]);put('Z',[[6,5]]);put('1',[[6,7]]);
   put('C',[[3,2]]);put('>',[[3,4],[4,4],[5,4]]);put('#',[[2,4]]);
   put('h',[[2,2],[5,2],[2,8],[6,9],[10,2],[10,7],[13,3],[13,8]]);a[7][2]='R';
  }
  if(level===15){
   put('M',[[10,4]]);put('O',[[6,4]]);put('a',[[4,6]]);
   put('h',[[2,2],[5,2],[2,8],[6,8],[10,2],[13,3],[10,7],[13,8]]);a[7][2]='R';
  }else if(level===16){
   for(let y=1;y<10;y++)a[y][11]='#';
   put('#',[[8,5],[10,5]]);put('J',[[11,7]]);put('2',[[9,5]]);put('M',[[10,4]]);put('O',[[6,4]]);put('a',[[4,7]]);
   put('h',[[2,2],[5,2],[2,8],[6,8],[10,2],[10,8],[13,3],[13,8]]);a[7][2]='R';
  }
  if(level===17){
   for(let y=1;y<10;y++)a[y][8]='#';
   put('I',[[8,5]]);put('a',[[7,4]]);put('r',[[5,3]]);
   put('h',[[2,2],[4,2],[2,8],[6,8],[10,2],[13,3],[10,7],[13,8]]);a[7][2]='R';
  }else if(level===18){
   for(let y=1;y<10;y++)a[y][9]='#';
   put('I',[[9,5]]);put('W',[[7,5]]);put('O',[[6,4]]);put('r',[[2,6]]);
   put('h',[[2,2],[5,2],[3,8],[7,8],[11,2],[13,3],[11,7],[13,8]]);a[8][2]='R';
  }
  if(level===19){
   put('O',[[6,3],[11,4]]);put('f',[[2,6],[4,5],[10,2]]);put('g',[[7,7],[13,6],[12,8]]);
   put('h',[[2,2],[5,2],[2,8],[6,8],[10,1],[13,3],[10,7],[13,8]]);a[7][2]='R';
  }
  if(level>=20){
   put('h',[[2,2],[5,2],[2,8],[6,8],[10,1],[13,3],[10,7],[13,8]]);a[7][2]='R';
   if(level===20){put('i',[[3,6],[7,4],[12,6]]);put('#',[[6,3],[6,4],[6,5]]);}
   if(level===21){put('s',[[3,7],[5,3],[8,6],[12,4]]);put('r',[[3,3]]);}
   if(level===22){put('e',[[3,6],[5,5],[7,6]]);put('j',[[10,3],[12,5],[11,8]]);}
   if(level===23){put('#',[[10,3],[11,3],[12,3],[10,4],[10,5],[12,5]]);put('G',[[11,4]]);put('s',[[4,6]]);put('i',[[7,7]]);put('e',[[3,3],[5,4],[8,3]]);}
  }
  a[1][14]='E';return a.map(row=>row.join(''));
 }
 if(level===1){
  const a:string[][]=Array.from({length:11},(_,y)=>Array.from({length:16},(_,x)=>x===0||x===15||y===0||y===10?'#':'m'));
  for(let y=1;y<10;y++)a[y][7]='#';
  a[4][7]='X';a[3][6]='D';a[5][6]='#';
  for(const [x,y] of [[10,5],[11,5],[12,5],[9,7],[10,7]])a[y][x]='#';
  for(const [x,y] of [[2,2],[4,7],[2,8],[10,2],[12,4],[10,6],[13,8],[9,9]])a[y][x]='h';
  a[7][13]='B';a[8][3]='R';a[1][14]='E';return a.map(row=>row.join(''));
 }
 if(level!==0)throw new Error('Unknown level');
 const a:string[][]=Array.from({length:11},(_,y)=>Array.from({length:16},(_,x)=>x===0||x===15||y===0||y===10?'#':'m'));

 for(const [x,y] of [[2,4],[3,4],[4,4],[5,4],[9,4],[10,4],[11,4],[12,4],[6,4],[6,5],[6,6],[7,8],[8,8],[9,8],[10,8],[12,5]])a[y][x]='#';
 for(const [x,y] of [[2,2],[5,2],[9,2],[13,3],[3,6],[8,6],[12,7],[13,9]])a[y][x]='h';
 for(const [x,y] of [[4,2],[10,3],[11,6],[5,7]])a[y][x]='O';
 a[7][8]='B';a[8][2]='R';a[1][14]='E';a[8][3]='f';a[7][2]='g';a[3][7]='f';
 return a.map(row=>row.join(''));
}
export function newRobby(rows=robbyLevelRows()):RobbyGame{
 if(rows.length<3||rows[0].length<3||rows.some(row=>row.length!==rows[0].length))throw new Error('Invalid rectangular level');
 const game:RobbyGame={width:rows[0].length,height:rows.length,tiles:[],player:{x:0,y:0},objects:[],phase:'playing',hearts:0,total:0,moves:0,tick:0,score:0,flowers:[],blasts:[],circuits:[],floors:[],portals:[],warps:[],mowers:[],wrecks:[],magnets:[],barriers:[],events:[]};let players=0,exits=0;
 rows.forEach((row,y)=>[...row].forEach((ch,x)=>{
  const controlled='()[]{}'.includes(ch),switchChannel='abc'.includes(ch)?'abc'.indexOf(ch)+1:controlled?Math.floor('()[]{}'.indexOf(ch)/2)+1:0;
  const channel=switchChannel||(ch==='W'?1:'123'.includes(ch)?Number(ch):'IJK'.includes(ch)?'IJK'.indexOf(ch)+1:0);
  const tile:Tile=ch==='W'?'plate':'MNU'.includes(ch)?'magnet':'ZY'.includes(ch)?'barrier':'pqt'.includes(ch)?'transport':'abc'.includes(ch)?'switch':controlled?('([{'.includes(ch)?'belt-left':'belt-right'):ch==='F'?'fragile':ch==='<'?'belt-left':ch==='>'?'belt-right':'123'.includes(ch)?'plate':'IJK'.includes(ch)?'gate':ch==='#'?'wall':ch==='X'?'brick':'mfgisejG'.includes(ch)?'moss':ch==='h'?'heart':ch==='E'?'exit':'empty';
  if(!'#XmhE.ROBDC123IJK<>Fabc()[]{}pqtZYMNUWrvlufgisejG'.includes(ch))throw new Error('Unknown level symbol');
  if('fgisejG'.includes(ch))game.flowers!.push({id:game.flowers!.length,x,y,opensAt:ROBBY_FLOWER_BUD_TICKS*(ch==='g'?3:1),...('isG'.includes(ch)?{kind:ch==='i'?'mushroom':ch==='s'?'seed':'gold'} as const:{}),...('ej'.includes(ch)?{group:ch==='e'?1:2}:{})});
  game.tiles.push(tile);if(tile==='fragile')game.floors!.push({x,y});if(tile==='heart')game.total++;if(tile==='exit')exits++;
  if('rvlu'.includes(ch))game.mowers!.push({id:game.mowers!.length,x,y,direction:({r:'right',v:'down',l:'left',u:'up'} as const)[ch as 'r'|'v'|'l'|'u']});
  if(tile==='magnet')game.magnets!.push({x,y,channel:'MNU'.indexOf(ch)+1});
  if(tile==='barrier')game.barriers!.push({x,y,offset:ch==='Y'?24:0});
  if(tile==='transport'){const channel='pqt'.indexOf(ch)+1;let pair=game.portals!.find(p=>p.channel===channel);if(!pair){pair={channel,ends:[]};game.portals!.push(pair);}pair.ends.push({x,y});}
  if(channel){let circuit=game.circuits!.find(c=>c.channel===channel);if(!circuit){circuit={channel,plates:[],gates:[]};game.circuits!.push(circuit);}if(tile==='switch')(circuit.switches??=[]).push({x,y});else if(controlled)(circuit.belts??=[]).push({x,y});else circuit[tile==='plate'?'plates':'gates'].push({x,y});}
  if(ch==='R'){game.player={x,y};players++;}
  if(ch==='O'||ch==='B'||ch==='D'||ch==='C'||ch==='W')game.objects.push({id:game.objects.length,kind:ch==='C'||ch==='W'?'crate':ch==='O'?'rock':ch==='D'?'bomb':'balloon',x,y,moving:false});
 }));
 if(game.circuits!.some(c=>(!c.plates.length&&!c.switches?.length)||(!c.gates.length&&!c.belts?.length&&!game.magnets!.some(m=>m.channel===c.channel))))throw new Error('Each circuit requires a plate or switch and a gate, controlled belt or magnet');
 if(game.portals!.some(p=>p.ends.length!==2))throw new Error('Each transport channel requires exactly two pads');
 if(players!==1||exits!==1)throw new Error('One robot and one exit required');return game;
}
export function robbyTile(game:RobbySnapshot,x:number,y:number):Tile{return x<0||y<0||x>=game.width||y>=game.height?'wall':game.tiles[y*game.width+x];}
/** Both pads are bidirectional. Occupancy/arrival locks belong to the simulation. */
export function robbyTransportTarget(game:RobbySnapshot,x:number,y:number):{x:number;y:number}|undefined{
 if(robbyTile(game,x,y)!=='transport')return;
 const pair=game.portals?.find(p=>p.ends.some(e=>e.x===x&&e.y===y));
 return pair?.ends.find(e=>e.x!==x||e.y!==y);
}
/** Magnets are solid emitters. Switch I/II/III disables its matching field;
 * pressure plates do not change magnet power. Default on, restart restores it. */
export function robbyMagnetActive(game:RobbySnapshot,magnet:RobbyMagnet){return !game.circuits?.find(c=>c.channel===magnet.channel)?.latched;}
/** Nearest visible emitter wins; equal opposing forces cancel. Moss, hearts,
 * solid terrain, closed gates/lasers, cargo and Robby interrupt the field. */
export function robbyMagnetPull(game:RobbySnapshot,x:number,y:number){
 const candidates:{dx:number;distance:number}[]=[];
 for(const dx of [-1,1])for(let distance=1;distance<=ROBBY_MAGNET_RANGE;distance++){
  const nx=x+dx*distance,magnet=game.magnets?.find(m=>m.x===nx&&m.y===y);
  if(magnet){if(robbyMagnetActive(game,magnet))candidates.push({dx,distance});break;}
  if(!robbyObjectCell(game,nx,y)||game.mowers?.some(m=>m.x===nx&&m.y===y)||game.objects.some(o=>o.x===nx&&o.y===y)||game.player.x===nx&&game.player.y===y)break;
 }
 candidates.sort((a,b)=>a.distance-b.distance);
 return candidates.length&&!(candidates.length>1&&candidates[0].distance===candidates[1].distance)?candidates[0].dx:0;
}
export function robbyBarrierCycle(tick:number,offset=0){
 const period=ROBBY_BARRIER_CLOSED_TICKS+ROBBY_BARRIER_OPEN_TICKS,phase=((tick+offset)%period+period)%period;
 const open=phase>=ROBBY_BARRIER_CLOSED_TICKS,remaining=open?period-phase:ROBBY_BARRIER_CLOSED_TICKS-phase;
 return {open,remaining,warning:open&&remaining<=ROBBY_BARRIER_WARN_TICKS,progress:remaining/(open?ROBBY_BARRIER_OPEN_TICKS:ROBBY_BARRIER_CLOSED_TICKS)};
}
/** An occupied emitter never closes on Robby or cargo; no contact damage.
 * Its cycle keeps counting, so it can safely close once the cell is vacated. */
export function robbyBarrierState(game:RobbySnapshot,x:number,y:number){
 if(robbyTile(game,x,y)!=='barrier')return;
 const cycle=robbyBarrierCycle(game.tick,game.barriers?.find(b=>b.x===x&&b.y===y)?.offset??0);
 const occupied=!!game.mowers?.some(m=>m.x===x&&m.y===y)||game.player.x===x&&game.player.y===y||game.objects.some(o=>o.x===x&&o.y===y);
 const phase:'closed'|'open'|'warning'|'held'=cycle.open?(cycle.warning?'warning':'open'):occupied?'held':'closed';
 return {...cycle,open:cycle.open||occupied,phase};
}
export function robbyBarrierOpen(game:RobbySnapshot,x:number,y:number){return robbyBarrierState(game,x,y)?.open??false;}
export function robbyBeltDirection(game:RobbySnapshot,x:number,y:number):number{
 const tile=robbyTile(game,x,y),base=tile==='belt-left'?-1:tile==='belt-right'?1:0;
 const circuit=game.circuits?.find(c=>c.belts?.some(b=>b.x===x&&b.y===y));
 return base*(circuit?.latched?-1:1);
}
export function robbyPlatePressed(game:RobbySnapshot,x:number,y:number):boolean{
 return !!game.mowers?.some(m=>m.x===x&&m.y===y)||game.player.x===x&&game.player.y===y||game.objects.some(o=>o.kind!=='balloon'&&o.x===x&&o.y===y);
}
export function robbyCircuitPowered(game:RobbySnapshot,channel:number):boolean{
 const circuit=game.circuits?.find(c=>c.channel===channel);return !!circuit&&(!!circuit.latched||!!circuit.plates.length&&circuit.plates.every(p=>robbyPlatePressed(game,p.x,p.y)));
}
export function robbyGateOpen(game:RobbySnapshot,x:number,y:number):boolean{
 const circuit=game.circuits?.find(c=>c.gates.some(g=>g.x===x&&g.y===y));
 // A door never closes onto Robby or an object already inside it.
 return !!circuit&&(robbyCircuitPowered(game,circuit.channel)||game.mowers?.some(m=>m.x===x&&m.y===y)||game.player.x===x&&game.player.y===y||game.objects.some(o=>o.x===x&&o.y===y));
}
export function robbyObjectCell(game:RobbySnapshot,x:number,y:number):boolean{
 const tile=robbyTile(game,x,y);return tile==='empty'||tile==='plate'||tile==='switch'||tile==='transport'||tile==='belt-left'||tile==='belt-right'||tile==='gate'&&robbyGateOpen(game,x,y)||tile==='barrier'&&robbyBarrierOpen(game,x,y);
}
export function robbySnapshot(game:RobbySnapshot):RobbySnapshot{
 return {width:game.width,height:game.height,tiles:[...game.tiles],player:{...game.player},objects:game.objects.map(o=>({...o,...(o.portalLock?{portalLock:{...o.portalLock}}:{})})),phase:game.phase,hearts:game.hearts,total:game.total,moves:game.moves,tick:game.tick,score:game.score??0,bonusGroups:[...(game.bonusGroups??[])],flowers:game.flowers?.map(f=>({...f}))??[],blasts:game.blasts?.map(b=>({...b}))??[],death:game.death,mowers:game.mowers?.map(m=>({...m}))??[],wrecks:game.wrecks?.map(w=>({...w}))??[],magnets:game.magnets?.map(m=>({...m}))??[],barriers:game.barriers?.map(b=>({...b}))??[],portalLock:game.portalLock?{...game.portalLock}:undefined,portals:game.portals?.map(p=>({...p,ends:p.ends.map(e=>({...e}))}))??[],warps:game.warps?.map(w=>({...w,from:{...w.from},to:{...w.to}}))??[],floors:game.floors?.map(f=>({...f}))??[],circuits:game.circuits?.map(c=>({...c,plates:c.plates.map(p=>({...p})),gates:c.gates.map(g=>({...g})),switches:c.switches?.map(p=>({...p})),belts:c.belts?.map(p=>({...p}))}))??[]};
}
export function stepRobby(game:RobbyGame,direction?:Direction){
 game.events=[];if(game.phase!=='playing')return;
 const barrierBefore=(game.barriers??[]).map(b=>robbyBarrierState(game,b.x,b.y)!);game.tick++;game.blasts=(game.blasts??[]).filter(b=>game.tick-b.tick<6);
 game.wrecks=(game.wrecks??[]).filter(w=>game.tick-w.tick<8);
 game.warps=(game.warps??[]).filter(w=>game.tick-w.tick<4);
 const locked=(p:{x:number;y:number},lock?:{x:number;y:number})=>!!lock&&p.x===lock.x&&p.y===lock.y;
 if(!locked(game.player,game.portalLock))delete game.portalLock;
 for(const o of game.objects)if(!locked(o,o.portalLock))delete o.portalLock;
 const powered=(game.circuits??[]).map(c=>robbyCircuitPowered(game,c.channel));
 const objectAt=(x:number,y:number)=>game.objects.find(o=>o.x===x&&o.y===y);
 const mowerAt=(x:number,y:number)=>game.mowers?.find(m=>m.x===x&&m.y===y);
 const robotAt=(x:number,y:number)=>game.player.x===x&&game.player.y===y;
 const free=(x:number,y:number)=>robbyObjectCell(game,x,y)&&!objectAt(x,y)&&!robotAt(x,y)&&!mowerAt(x,y);
 const startPositions=new Map(game.objects.map(o=>[o.id,{x:o.x,y:o.y}]));
 const gravityArrivals=new Set<number>();
 const collectFlower=()=>{
  const flower=game.flowers?.find(f=>f.x===game.player.x&&f.y===game.player.y);if(!flower)return;
  const value=robbyFlowerState(flower,game.tick).points;if(!value)return;
  flower.collectedAt=game.tick;flower.points=value;game.score=(game.score??0)+value;
  if(flower.group&&!game.bonusGroups?.includes(flower.group)&&game.flowers!.filter(f=>f.group===flower.group).every(f=>f.collectedAt!==undefined)){
   (game.bonusGroups??=[]).push(flower.group);game.score+=ROBBY_FLOWER_GROUP_POINTS;
   game.events.push({kind:'flower-group',x:flower.x,y:flower.y});
  }
  game.events.push({kind:'flower',x:flower.x,y:flower.y});
 };
 const removeFlower=(x:number,y:number)=>{
  for(const f of game.flowers??[])if(f.x===x&&f.y===y&&f.collectedAt===undefined&&f.removedAt===undefined)f.removedAt=game.tick;
 };
 // Actual moss removal reveals discoveries; reading a snapshot never advances them.
 const reveal=(x:number,y:number)=>{
  for(const f of game.flowers??[]){
   if(f.revealedAt!==undefined||f.removedAt!==undefined)continue;
   if(f.kind==='seed'&&f.x===x&&f.y===y){f.revealedAt=game.tick;f.opensAt=game.tick+ROBBY_SEED_GROW_TICKS;}
   if(f.kind==='mushroom'&&Math.abs(f.x-x)+Math.abs(f.y-y)===1){f.revealedAt=game.tick;f.opensAt=game.tick;}
  }
 };
 let playerMoved=false;
 const enter=(x:number,y:number)=>{
  const tile=robbyTile(game,x,y);game.player={x,y};game.moves++;playerMoved=true;
  if(tile==='heart'){game.hearts++;game.score=(game.score??0)+100;game.events.push({kind:'heart',x,y});}
  else if(tile==='moss')game.events.push({kind:'dig',x,y});
  if(tile==='switch'){
   const circuit=game.circuits?.find(c=>c.switches?.some(p=>p.x===x&&p.y===y));
   if(circuit){circuit.latched=!circuit.latched;game.events.push({kind:'switch',x,y});}
  }
  if(tile==='fragile'){
   const floor=game.floors?.find(f=>f.x===x&&f.y===y);
   if(floor&&floor.breakAt===undefined){floor.breakAt=game.tick+ROBBY_FRAGILE_TICKS;game.events.push({kind:'crack',x,y});}
  }
  if(tile==='moss')reveal(x,y);
  if(tile==='moss'||tile==='heart')game.tiles[y*game.width+x]='empty';
  collectFlower();
  if(tile==='exit'){game.phase='won';game.events.push({kind:'win',x,y});return true;}
  return false;
 };
 if(direction){
  const [dx,dy]=ROBBY_DELTAS[direction],x=game.player.x+dx,y=game.player.y+dy,tile=robbyTile(game,x,y),obstacle=objectAt(x,y);
  const push=!!obstacle&&obstacle.kind!=='balloon'&&obstacle.fuse===undefined&&(dy===0||obstacle.kind==='crate')&&!obstacle.moving&&free(x+dx,y+dy);
  if(tile!=='wall'&&tile!=='brick'&&tile!=='magnet'&&(tile!=='gate'||robbyGateOpen(game,x,y))&&(tile!=='barrier'||robbyBarrierOpen(game,x,y))&&(tile!=='exit'||game.hearts===game.total)&&!mowerAt(x,y)&&(!obstacle||push)){
   if(push){obstacle!.x+=dx;obstacle!.y+=dy;game.events.push({kind:'push',x,y});}
   if(enter(x,y))return;
  }
 }
 const destroyMower=(id:number)=>{
  const mower=game.mowers?.find(m=>m.id===id);if(!mower)return;
  (game.wrecks??=[]).push({...mower,tick:game.tick});game.mowers=game.mowers!.filter(m=>m.id!==id);
  game.events.push({kind:'mower-break',x:mower.x,y:mower.y});
 };
 const enterMower=(m:RobbyMower,x:number,y:number)=>{
  m.x=x;m.y=y;const tile=robbyTile(game,x,y);
  // First pass exposes a seed. Later passes can mow its sprout or grown bloom.
  const seed=game.flowers?.find(f=>f.x===x&&f.y===y&&f.kind==='seed'&&f.revealedAt===undefined);
  if(!seed)removeFlower(x,y);if(tile==='moss')reveal(x,y);
  if(tile==='moss'){game.tiles[y*game.width+x]='empty';game.events.push({kind:'mow',x,y});}
  if(tile==='switch'){
   const c=game.circuits?.find(c=>c.switches?.some(p=>p.x===x&&p.y===y));
   if(c){c.latched=!c.latched;game.events.push({kind:'switch',x,y});}
  }
  if(tile==='fragile'){
   const f=game.floors?.find(f=>f.x===x&&f.y===y);if(f&&f.breakAt===undefined){f.breakAt=game.tick+ROBBY_FRAGILE_TICKS;game.events.push({kind:'crack',x,y});}
  }
 };
 const mowerCanEnter=(x:number,y:number)=>{
  const tile=robbyTile(game,x,y);
  return (tile==='moss'||tile==='fragile'||tile!=='transport'&&robbyObjectCell(game,x,y))&&!objectAt(x,y)&&!mowerAt(x,y)&&!robotAt(x,y);
 };
 // Saved pseudo-random wandering, with a slow turn-in-place action so the
 // arrow previews movement. Prefer fresh moss; no rerolls within a paused frame.
 const mowerStart=new Map((game.mowers??[]).map(m=>[m.id,{x:m.x,y:m.y}]));
 if(game.tick%ROBBY_MOWER_TICKS===0)for(const m of [...game.mowers??[]].sort((a,b)=>a.id-b.id)){
  const exits=(Object.entries(ROBBY_DELTAS) as [Direction,readonly[number,number]][]).flatMap(([direction,[dx,dy]])=>
   mowerCanEnter(m.x+dx,m.y+dy)?[{direction,moss:robbyTile(game,m.x+dx,m.y+dy)==='moss'}]:[]);
  const choice=robbyMowerNavigation(m.direction,exits,m.rng??((m.id+1)*0x9e3779b9^m.x*73856093^m.y*19349663^game.width*83492791),m.actions??0);
  m.rng=choice.rng;m.actions=(m.actions??0)+1;
  if(choice.direction!==m.direction){m.direction=choice.direction;game.events.push({kind:'mower-turn',x:m.x,y:m.y});}
  else {const [dx,dy]=ROBBY_DELTAS[m.direction];if(mowerCanEnter(m.x+dx,m.y+dy))enterMower(m,m.x+dx,m.y+dy);}
 }

 const crumble=(x:number,y:number)=>{
  const floor=game.floors?.find(f=>f.x===x&&f.y===y);
  if(floor)floor.brokenAt=game.tick;
  game.tiles[y*game.width+x]='empty';game.events.push({kind:'crumble',x,y});
 };
 // A started timer continues after stepping away and does not reset on re-entry.
 // Only simulation ticks count, so pause/countdown never consume escape time.
 for(const floor of game.floors??[])if(floor.breakAt!==undefined&&floor.breakAt<=game.tick&&robbyTile(game,floor.x,floor.y)==='fragile')crumble(floor.x,floor.y);
 // Timed and contact explosions share terrain protection and chain reactions.
 const detonate=(ready:number[])=>{
  const exploded=new Set<number>();
  while(ready.length){
   const id=ready.shift()!;if(exploded.has(id))continue;
   const bomb=game.objects.find(o=>o.id===id);if(!bomb)continue;exploded.add(id);
   game.blasts!.push({x:bomb.x,y:bomb.y,tick:game.tick});game.events.push({kind:'explode',x:bomb.x,y:bomb.y});
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
    const x=bomb.x+dx,y=bomb.y+dy;
    if(x<=0||y<=0||x>=game.width-1||y>=game.height-1)continue;
    removeFlower(x,y);const tile=robbyTile(game,x,y);if(tile==='moss')reveal(x,y);if(tile==='fragile')crumble(x,y);else if(tile==='brick'||tile==='moss')game.tiles[y*game.width+x]='empty';
   }
   for(const m of [...game.mowers??[]])if(Math.abs(m.x-bomb.x)<=1&&Math.abs(m.y-bomb.y)<=1)destroyMower(m.id);
   for(const o of game.objects)if(o.kind==='bomb'&&!exploded.has(o.id)&&Math.abs(o.x-bomb.x)<=1&&Math.abs(o.y-bomb.y)<=1)ready.push(o.id);
   if(Math.abs(game.player.x-bomb.x)<=1&&Math.abs(game.player.y-bomb.y)<=1){game.phase='lost';game.death='blast';game.events.push({kind:'lose',x:game.player.x,y:game.player.y});}
  }
  if(exploded.size){
   game.objects=game.objects.filter(o=>!exploded.has(o.id)&&(o.kind==='bomb'||!game.blasts!.some(b=>b.tick===game.tick&&Math.abs(o.x-b.x)<=1&&Math.abs(o.y-b.y)<=1)));
  }
  return game.phase==='lost';
 };
 // Countdown runs after the player's move: the last tick still permits escape.
 if(detonate(game.objects.filter(o=>o.kind==='bomb'&&o.fuse!==undefined&&--o.fuse<=0).map(o=>o.id)))return;
 const arm=(object:RobbyObject)=>{object.moving=false;if(object.fuse!==undefined)return;object.fuse=ROBBY_BOMB_FUSE;game.events.push({kind:'arm',x:object.x,y:object.y});};
 // Direction-specific order means a falling stack follows correctly, but each
 // object is processed exactly once. Stable objects give one tick to escape.
 const ordered=[...game.objects].sort((a,b)=>(Number(a.kind==='balloon')-Number(b.kind==='balloon'))||(a.kind==='balloon'?a.y-b.y:b.y-a.y)||a.id-b.id);
 for(const object of ordered){
  // An earlier bomb impact may have removed later objects in this ordered list.
  if(!game.objects.includes(object))continue;
  // An entry pad holds cargo while its output is blocked. Arrival pads do not:
  // on the next tick gravity resumes, with the usual initial escape warning.
  if(robbyTransportTarget(game,object.x,object.y)&&!locked(object,object.portalLock)){
   if(object.kind==='bomb'&&object.moving)arm(object);object.moving=false;continue;
  }
  // The belt itself carries heavy cargo even with an empty shaft below it.
  // Balloons are not attached and keep floating upwards. Landing bombs arm.
  if(object.kind!=='balloon'&&robbyBeltDirection(game,object.x,object.y)){
   if(object.kind==='bomb'&&object.moving)arm(object);
   object.moving=false;continue;
  }
  // A running fuse does not suspend gravity; opening another path lets it move
  // again, without resetting or extending the countdown.
  const dy=object.kind!=='balloon'?1:-1,x=object.x,y=object.y+dy;
  const targetMower=mowerAt(x,y);
  if(targetMower&&robbyObjectCell(game,x,y)&&object.kind!=='balloon'){
   if(object.moving){
    if(object.kind==='bomb'){object.y=y;if(detonate([object.id]))return;continue;}
    destroyMower(targetMower.id);object.y=y;object.moving=true;gravityArrivals.add(object.id);game.events.push({kind:'fall',x,y});
   }else object.moving=true;
   continue;
  }
  if(robotAt(x,y)&&robbyObjectCell(game,x,y)){
   if(object.kind==='bomb'&&object.moving){
    // Like a falling stone, direct contact is fatal after the initial escape tick.
    // Resolve the blast at the impact cell now, not after a ground-impact fuse.
    object.y=y;detonate([object.id]);return;
   }
   if((object.kind==='rock'||object.kind==='crate')&&object.moving){game.phase='lost';game.death='crush';game.events.push({kind:'lose',x,y});break;}
   object.moving=object.kind!=='balloon';continue;
  }
  if(free(x,y)){object.y=y;object.moving=true;gravityArrivals.add(object.id);game.events.push({kind:'fall',x,y});continue;}
  // Gravity has already had its chance. Only supported steel spheres respond;
  // never drag Robby/crates/bombs/capsules or crush sideways. Portal and belt
  // carriers above retain priority. A sideways move gets the usual fall grace.
  const pull=object.kind==='rock'?robbyMagnetPull(game,object.x,object.y):0;
  if(pull){
   if(game.tick%ROBBY_MAGNET_TICKS===0&&free(object.x+pull,object.y)){
    object.x+=pull;object.moving=false;game.events.push({kind:'magnet',x:object.x,y:object.y});
   }else object.moving=false;
   continue;
  }
  const support=objectAt(x,y);if(support?.kind==='bomb'&&support.fuse===undefined&&object.moving)arm(support);
  // Roll horizontally over an edge first; gravity acts on the following tick.
  // The side cell and diagonal destination must both be cleared, and a roll is not
  // yet a falling collision. Any support (including moss) may have a free edge.
  // Never tunnel diagonally through moss or hearts. Direct gravity takes priority.
  if(object.kind!=='balloon'&&object.kind!=='crate'){
   // A robot in the diagonal cell does not block the horizontal roll: the stone
   // remains above it this tick, then the normal falling warning allows escape.
   const side=[-1,1].find(dx=>free(x+dx,object.y)&&robbyObjectCell(game,x+dx,y)&&!objectAt(x+dx,y));
   if(side!==undefined){object.x+=side;object.moving=false;gravityArrivals.add(object.id);game.events.push({kind:'fall',x:object.x,y:object.y});continue;}
  }
  // Only a final resting place starts the fuse; a free edge still takes priority.
  if(object.kind==='bomb'&&object.moving){arm(object);continue;}
  object.moving=false;
 }
 // One belt step every 540 ms. Front cargo moves first; each entity moves
 // at most one cell per tick, never swaps, overlaps or pushes another entity.
 if(game.phase==='playing'&&game.tick%ROBBY_BELT_TICKS===0){
  const cargo=game.objects.filter(o=>o.kind!=='balloon'&&robbyBeltDirection(game,o.x,o.y)).sort((a,b)=>{
   const da=robbyBeltDirection(game,a.x,a.y),db=robbyBeltDirection(game,b.x,b.y);
   return a.y-b.y||da-db||(da>0?b.x-a.x:a.x-b.x)||a.id-b.id;
  });
  for(const object of cargo){
   const before=startPositions.get(object.id),dx=robbyBeltDirection(game,object.x,object.y);
   if(object.kind==='balloon'||!dx||!before||before.x!==object.x||before.y!==object.y)continue;
   if(free(object.x+dx,object.y)){object.x+=dx;object.moving=false;game.events.push({kind:'convey',x:object.x,y:object.y});}
  }
  for(const m of game.mowers??[]){
   const before=mowerStart.get(m.id),dx=robbyBeltDirection(game,m.x,m.y);
   if(dx&&before?.x===m.x&&before.y===m.y&&mowerCanEnter(m.x+dx,m.y))enterMower(m,m.x+dx,m.y);
  }
  const {x,y}=game.player,dx=robbyBeltDirection(game,x,y),tile=robbyTile(game,x+dx,y);
  if(!playerMoved&&dx&&!mowerAt(x+dx,y)&&!objectAt(x+dx,y)&&(robbyObjectCell(game,x+dx,y)||tile==='moss'||tile==='fragile'||tile==='heart'||tile==='exit'&&game.hearts===game.total)){
   enter(x+dx,y);game.events.push({kind:'convey',x:x+dx,y});
  }
 }
 // Resolve transport once, after normal movement, in stable cargo-ID order.
 // No swapping, remote pushing or retry loop. A blocked entry retries next tick;
 // an arrival stays locked until this entity leaves that pad, even across pauses.
 if(game.phase==='playing'){
  const transfer=(entity:number|'robot',p:{x:number;y:number},lock?:{x:number;y:number})=>{
   if(locked(p,lock))return;
   const to=robbyTransportTarget(game,p.x,p.y);if(!to||objectAt(to.x,to.y)||robotAt(to.x,to.y)||mowerAt(to.x,to.y))return;
   const from={x:p.x,y:p.y};p.x=to.x;p.y=to.y;
   game.warps!.push({entity,from,to:{...to},tick:game.tick});game.events.push({kind:'warp',x:to.x,y:to.y});return {...to};
  };
  for(const o of [...game.objects].sort((a,b)=>a.id-b.id)){
   // Rolling entry is a landing too, including a blocked partner. Do not lose
   // the landing fuse just because rolling deliberately clears `moving`.
   if(o.kind==='bomb'&&!locked(o,o.portalLock)&&robbyTransportTarget(game,o.x,o.y)&&(o.moving||gravityArrivals.has(o.id)))arm(o);
   const lock=transfer(o.id,o,o.portalLock);
   if(lock){o.portalLock=lock;if(o.kind==='bomb'&&o.moving)arm(o);o.moving=false;}
  }
  const lock=transfer('robot',game.player,game.portalLock);if(lock)game.portalLock=lock;
 }
 // Arrival by belt/transport can collect too; a fading flower never changes
 // its underlying moss or support. Cargo can crush an exposed bonus layer.
 if(game.phase==='playing')collectFlower();
 for(const o of game.objects)removeFlower(o.x,o.y);
 for(const [i,b] of (game.barriers??[]).entries()){
  const before=barrierBefore[i],after=robbyBarrierState(game,b.x,b.y)!;
  if(before.open!==after.open)game.events.push({kind:after.open?'barrier-open':'barrier-close',x:b.x,y:b.y});
  else if(after.phase==='warning'&&before.phase!=='warning')game.events.push({kind:'barrier-warn',x:b.x,y:b.y});
 }
 for(const [i,c] of (game.circuits??[]).entries())if(c.gates.length&&powered[i]!==robbyCircuitPowered(game,c.channel))game.events.push({kind:'gate',x:c.gates[0].x,y:c.gates[0].y});
}
