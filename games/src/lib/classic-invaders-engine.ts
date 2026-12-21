import {summarizeWave,WAVE_CLEAR_SECONDS,type WaveStats,type WaveSummary} from './invaders-wave-flow.ts';
import {powerRandom,choosePower,collectPower,POWER_SPEED,firingCooldown,type PowerPickup,type PowerKind} from './invaders-powerups.ts';
import {specialWave,COMMAND_HP,commandCoreHit} from './invaders-special-waves.ts';
import {invaderRole,GUNNER_CHARGE_SECONDS,HEAVY_BOLT_SPEED} from './invaders-roles.ts';

/** Original formation-shooter rules. Simulation is deterministic and independent of WebGL. */
export const FIELD_HALF=16,PLAYER_Z=17,PLAYER_LIMIT=14.7,INVASION_Z=15.4,BONUS_Z=-22;
export type Alien={id:number;col:number;row:number;x:number;z:number;hp:number;value:number;charge?:number;commander?:boolean};
export type ShieldCell={id:number;x:number;z:number;hp:number};
export type EnemyLaunch={alienId:number;alienX:number;alienZ:number;playerX:number;progress:number;muzzleX:number};
export type Bolt={id:number;x:number;z:number;friendly:boolean;split?:boolean;heavy?:boolean;launch?:EnemyLaunch};
export type Fragment={x:number;z:number;vx:number;vz:number;life:number;color:'cyan'|'pink'|'gold';surface?:'rock'};
export type ClassicRun={phase:'ready'|'playing'|'wave-clear'|'gameover';reason:''|'lives'|'invasion';time:number;wave:number;score:number;lives:number;x:number;vx:number;invulnerable:number;respawn:number;cooldown:number;waveDelay:number;direction:1|-1;formationOffset:number;march:number;beat:number;enemyFire:number;ufoDelay:number;ufo:{x:number;direction:1|-1}|null;aliens:Alien[];shields:ShieldCell[];bolts:Bolt[];fragments:Fragment[];coverImpacts:{x:number;z:number;life:number}[];seed:number;id:number;shots:number;kills:number;hits:number;shieldHits:number;ufoKills:number;drops:number;powerSeed:number;powerDropAt:number;powerDropMade:boolean;pickups:PowerPickup[];doubleTime:number;powerShield:boolean;shieldBlocks:number;shieldPulse:number;repairs:number;powerCollected:number;lastPower:PowerKind|null;powerNotice:number;waveStats:WaveStats;waveSummary:WaveSummary|null;rapidTime:number;laserTime:number;splitTime:number;laserActive:boolean;laserEnd:number;laserBlock:''|'rock'|'armour';splitLinks:{x:number;z:number;toX:number;toZ:number;life:number}[];clashImpacts:{x:number;z:number;life:number}[]};
export type ClassicInput={move:number;fire:boolean};
const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x));
function random(s:ClassicRun){s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return s.seed/4294967296;}
// Keep the full formation's opening pace, but give the early waves a much
// gentler endgame. Remaining opponents approach a wave-specific speed limit
// smoothly rather than all dropping onto the same rapid minimum interval.
export const MIN_FORMATION_INTERVAL=.24;
export function formationInterval(s:ClassicRun){
 const endInterval=.32-Math.min(4,Math.max(0,s.wave-1))*.02;
 const fullInterval=Math.max(endInterval,.575/(1+(s.wave-1)*.12));
 const remaining=clamp((s.aliens.length-1)/31,0,1);
 return endInterval+(fullInterval-endInterval)*remaining**.85;
}
function formation(s:ClassicRun){
 s.waveStats={shots:0,hits:0,intercepted:0,scoreStart:s.score};s.waveSummary=null;
 s.aliens=[];for(let row=0;row<4;row++)for(let col=0;col<8;col++)s.aliens.push({id:s.id++,col,row,x:(col-3.5)*3.4,z:-18+row*3.1,hp:s.wave>=3&&row===0?2:1,value:row===0?30:row===1?20:10});
 if(specialWave(s.wave)==='pincer')for(const a of s.aliens)a.x=a.col<4?-13+a.col*3:4+(a.col-4)*3;
 if(specialWave(s.wave)==='command'){const chief=s.aliens.find(a=>a.row===0&&a.col===3)!;chief.commander=true;chief.hp=COMMAND_HP;}
 s.formationOffset=0;
 s.powerDropAt=12+Math.floor(powerRandom(s)*13);s.powerDropMade=false;
 s.direction=s.wave%2?1:-1;s.march=.7;s.enemyFire=1.1;s.ufo=null;s.ufoDelay=17+random(s)*9;
}
export function newClassic(seed=0x1ac1a55):ClassicRun{
 const s:ClassicRun={phase:'ready',reason:'',time:0,wave:1,score:0,lives:3,x:0,vx:0,invulnerable:0,respawn:0,cooldown:0,waveDelay:0,direction:1,formationOffset:0,march:0,beat:0,enemyFire:1,ufoDelay:20,ufo:null,aliens:[],shields:[],bolts:[],fragments:[],coverImpacts:[],seed,id:0,shots:0,kills:0,hits:0,shieldHits:0,ufoKills:0,drops:0,powerSeed:(seed^0x6a09e667)>>>0,powerDropAt:0,powerDropMade:false,pickups:[],doubleTime:0,powerShield:false,shieldBlocks:0,shieldPulse:0,repairs:0,powerCollected:0,lastPower:null,powerNotice:0,waveStats:{shots:0,hits:0,intercepted:0,scoreStart:0},waveSummary:null,rapidTime:0,laserTime:0,splitTime:0,laserActive:false,laserEnd:-25,laserBlock:'',splitLinks:[],clashImpacts:[]};
 for(const center of [-10.5,-3.5,3.5,10.5])for(let row=0;row<6;row++)for(let col=0;col<9;col++){
  if(row===0&&(col===0||col===8)||row>=4&&col>=3&&col<=5)continue;
  s.shields.push({id:s.id++,x:center+(col-4)*.43,z:8.1+row*.43,hp:2});
 }formation(s);return s;
}
export function startClassic(s:ClassicRun){if(s.phase==='ready')s.phase='playing';}
function burst(s:ClassicRun,x:number,z:number,color:Fragment['color'],surface?:'rock'){
 for(let i=0;i<12;i++){if(s.fragments.length>=160)s.fragments.shift();s.fragments.push({x,z,vx:(random(s)-.5)*11,vz:(random(s)-.5)*11,life:.25+random(s)*.5,color,...(surface?{surface}:{})});}
}
/** Segment against a rectangle, including starts inside. Prevents fast bolts tunnelling through cover. */
export function rectHit(x0:number,z0:number,x1:number,z1:number,x:number,z:number,rx:number,rz:number){
 let near=0,far=1;for(const [origin,delta,center,radius] of [[x0,x1-x0,x,rx],[z0,z1-z0,z,rz]]){if(Math.abs(delta)<1e-10){if(Math.abs(origin-center)>radius)return null;}else{const a=(center-radius-origin)/delta,b=(center+radius-origin)/delta;near=Math.max(near,Math.min(a,b));far=Math.min(far,Math.max(a,b));if(near>far)return null;}}return near;
}
function hurt(s:ClassicRun){if(s.invulnerable>0)return;if(s.powerShield){s.powerShield=false;s.shieldBlocks++;s.shieldPulse=.5;s.invulnerable=.35;burst(s,s.x,PLAYER_Z,'cyan');return;}s.lives--;s.hits++;s.invulnerable=2.2;s.respawn=.7;burst(s,s.x,PLAYER_Z,'cyan');s.bolts=s.bolts.filter(b=>b.friendly||b.z<PLAYER_Z-5);if(!s.lives){s.phase='gameover';s.reason='lives';}}
// Read through a function because hurt() can change the phase during this step.
const classicGameOver=(s:ClassicRun)=>s.phase==='gameover';
export function stepClassic(s:ClassicRun,input:ClassicInput,dt:number){
 if(!Number.isFinite(dt)||dt<=0||s.phase==='ready'||s.phase==='gameover')return;dt=Math.min(.05,dt);s.time+=dt;
 for(const f of s.fragments){f.x+=f.vx*dt;f.z+=f.vz*dt;f.life-=dt;}s.fragments=s.fragments.filter(f=>f.life>0);
 for(const hit of s.coverImpacts)hit.life-=dt;s.coverImpacts=s.coverImpacts.filter(hit=>hit.life>0);
 for(const impact of s.clashImpacts)impact.life-=dt;s.clashImpacts=s.clashImpacts.filter(impact=>impact.life>0);
 s.invulnerable=Math.max(0,s.invulnerable-dt);s.respawn=Math.max(0,s.respawn-dt);s.cooldown=Math.max(0,s.cooldown-dt);
 s.powerNotice=Math.max(0,s.powerNotice-dt);s.shieldPulse=Math.max(0,s.shieldPulse-dt);
 s.laserActive=false;for(const link of s.splitLinks)link.life-=dt;s.splitLinks=s.splitLinks.filter(link=>link.life>0);
 if(s.phase==='playing'){s.doubleTime=Math.max(0,s.doubleTime-dt);s.rapidTime=Math.max(0,s.rapidTime-dt);s.laserTime=Math.max(0,s.laserTime-dt);s.splitTime=Math.max(0,s.splitTime-dt);}
 const move=Number.isFinite(input.move)?clamp(input.move,-1,1):0,oldX=s.x;s.vx=move*14;s.x=clamp(s.x+s.vx*dt,-PLAYER_LIMIT,PLAYER_LIMIT);
 const pickupStarts=new Map(s.pickups.map(pickup=>[pickup.id,pickup.z]));
 for(const pickup of s.pickups){const end=pickup.z+POWER_SPEED*dt;if(rectHit(pickup.x-oldX,pickup.z,pickup.x-s.x,end,0,PLAYER_Z,1.15,.85)!==null){collectPower(s,pickup.kind);pickup.z=99;}else pickup.z=end;}
 s.pickups=s.pickups.filter(p=>p.z<PLAYER_Z+1);
 if(s.phase==='wave-clear'){
  s.waveDelay-=dt;if(s.waveDelay<=0){s.wave++;formation(s);s.phase='playing';s.invulnerable=Math.max(s.invulnerable,1);s.bolts=[];}return;
 }
 // The normal three-projectile limit becomes three *pairs* during the bonus.
 const barrels=s.doubleTime>0?[-.46,.46]:[0],limit=s.doubleTime>0||s.rapidTime>0?6:3;
 if(s.laserTime>0&&input.fire&&s.respawn===0){s.laserActive=true;fireLaser(s,s.cooldown===0);s.aliens=s.aliens.filter(a=>a.hp>0);}
 if(s.laserTime<=0&&input.fire&&s.cooldown===0&&s.respawn===0&&s.bolts.filter(b=>b.friendly).length+barrels.length<=limit){for(const offset of barrels)s.bolts.push({id:s.id++,x:s.x+offset,z:PLAYER_Z-1.1,friendly:true,...(s.splitTime>0?{split:true}:{})});s.cooldown=firingCooldown(s);s.shots+=barrels.length;s.waveStats.shots+=barrels.length;}
 s.march-=dt;
 if(s.march<=0&&s.aliens.length){
  const stride=s.aliens.length<=6?.72:.9;
  if(specialWave(s.wave)==='pincer'){
   const next=s.formationOffset+s.direction*stride;
   // Fixed full-wing bounds: destroying outer ships cannot trap the wings.
   if(next>2.3||next< -1.9){
    s.direction=s.direction===1?-1:1;
    if(next< -1.9){s.drops++;for(const a of s.aliens)a.z+=1.35;}
   }else{s.formationOffset=next;for(const a of s.aliens)a.x+=(a.col<4?1:-1)*s.direction*stride;}
  }else{
   const touch=s.aliens.some(a=>Math.abs(a.x+s.direction*stride)>FIELD_HALF-1.1);
   if(touch){s.direction=s.direction===1?-1:1;s.drops++;for(const a of s.aliens)a.z+=1.35;}else for(const a of s.aliens)a.x+=s.direction*stride;
  }
  s.beat++;s.march+=formationInterval(s);
  for(const a of s.aliens)for(const cell of s.shields)if(cell.hp>0&&Math.abs(a.x-cell.x)<1.2&&Math.abs(a.z-cell.z)<1.1)cell.hp=0;
  if(s.aliens.some(a=>a.z>=INVASION_Z)){s.phase='gameover';s.reason='invasion';s.pickups=[];return;}
 }
 // Only exposed ships may attack. Heavy gunners advertise their paired
 // shot before firing; destroying a charging gunner cancels that attack.
 const bottom=new Map<number,Alien>();for(const a of s.aliens){if(a.hp<=0)continue;const old=bottom.get(a.col);if(!old||a.z>old.z)bottom.set(a.col,a);}
 const candidates=[...bottom.values()],exposed=new Set(candidates.map(a=>a.id));
 for(const a of s.aliens)if(a.charge!==undefined){
  if(!exposed.has(a.id)||a.hp<=0){delete a.charge;continue;}
  a.charge=Math.max(0,a.charge-dt);
  if(a.charge<=1e-8){delete a.charge;enemyVolley(s,a,true);}
 }
 s.enemyFire-=dt;
 if(s.enemyFire<=0&&candidates.length){
  const count=s.wave>=4?2:1;
  for(let i=0;i<count;i++){
   const a=candidates[Math.floor(random(s)*candidates.length)];
   if(a.commander||invaderRole(a,s.wave)==='gunner'){if(a.charge===undefined)a.charge=GUNNER_CHARGE_SECONDS;}
   else enemyVolley(s,a,false);
  }
  s.enemyFire=Math.max(.4,1.05-(s.wave-1)*.08)*(.8+random(s)*.45);
 }
 s.ufoDelay-=dt;if(!s.ufo&&s.ufoDelay<=0){const direction=random(s)>.5?1:-1;s.ufo={x:-direction*18,direction};s.ufoDelay=20+random(s)*12;}
 if(s.ufo){s.ufo.x+=s.ufo.direction*6*dt;if(Math.abs(s.ufo.x)>19)s.ufo=null;}
 advanceBolts(s,dt,pickupStarts);
 if(classicGameOver(s))s.pickups=[];
 s.aliens=s.aliens.filter(a=>a.hp>0);
 if(!classicGameOver(s)&&!s.aliens.length){s.phase='wave-clear';s.waveDelay=WAVE_CLEAR_SECONDS;s.bolts=[];s.ufo=null;s.score+=s.wave*100;s.waveSummary=summarizeWave(s.wave,s.score,s.waveStats);s.laserActive=false;}
}


/** Shared kill/drop path: multi-target weapons never duplicate awards or supplies. */
function damageAlien(s:ClassicRun,a:Alien,x:number){
 if(a.hp<=0)return;
 if(a.commander&&!commandCoreHit(x,a.x)){burst(s,x,a.z,'gold');return;}
 s.waveStats.hits++;a.hp--;burst(s,x,a.z,'pink');
 if(a.hp<=0){s.kills++;s.score+=a.value;if(!s.powerDropMade&&(s.kills-1)%32+1>=s.powerDropAt){s.powerDropMade=true;if(s.pickups.length<1)s.pickups.push({id:s.id++,kind:choosePower(s),x:a.x,z:a.z});}}
}
function splitHit(s:ClassicRun,source:Alien){
 const hits=s.waveStats.hits;
 for(const side of [-1,1]){
  const target=s.aliens.filter(a=>a!==source&&a.hp>0&&a.row===source.row&&(a.x-source.x)*side>0).sort((a,b)=>Math.abs(a.x-source.x)-Math.abs(b.x-source.x))[0];
  if(!target||s.shields.some(c=>c.hp>0&&rectHit(source.x,source.z,target.x,target.z,c.x,c.z,.24,.24)!==null))continue;
  if(s.splitLinks.length>=12)s.splitLinks.shift();s.splitLinks.push({x:source.x,z:source.z,toX:target.x,toZ:target.z,life:.2});damageAlien(s,target,target.x);
 }
 s.waveStats.hits=hits; // One successful original beam, not three accuracy hits.
}
function fireLaser(s:ClassicRun,damage:boolean){
 // Cover and a command ship's central armour stop the ray; ordinary hulls
 // are pierced. No homing, recursion or extra projectile pool is needed.
 const blockers=[...s.shields.filter(c=>c.hp>0&&Math.abs(c.x-s.x)<=.42).map(c=>({z:c.z,cell:c})),...s.aliens.filter(a=>a.hp>0&&a.commander&&Math.abs(a.x-s.x)<=1.57&&!commandCoreHit(s.x,a.x)).map(a=>({z:a.z,cell:null}))].sort((a,b)=>b.z-a.z);
 const block=blockers[0];s.laserEnd=block?.z??-25;s.laserBlock=block?.cell?'rock':block?'armour':'';
 if(!damage)return;
 const hits=s.waveStats.hits;s.cooldown=.12;s.shots++;s.waveStats.shots++;
 if(block?.cell){block.cell.hp--;s.shieldHits++;burst(s,s.x,block.z,'gold','rock');s.coverImpacts.push({x:s.x,z:block.z,life:.32});if(s.coverImpacts.length>16)s.coverImpacts.shift();}
 else if(block)burst(s,s.x,block.z,'gold');
 for(const a of s.aliens)if(a.hp>0&&a.z>s.laserEnd&&Math.abs(a.x-s.x)<=(a.commander?1.57:1.05))damageAlien(s,a,s.x);
 if(s.ufo&&BONUS_Z>s.laserEnd&&Math.abs(s.ufo.x-s.x)<=1.5){s.waveStats.hits++;burst(s,s.ufo.x,BONUS_Z,'gold');s.score+=100+50*Math.floor(random(s)*3);s.ufoKills++;s.ufo=null;}
 s.waveStats.hits=hits+Number(s.waveStats.hits>hits);
 for(const p of [...s.pickups])if(p.z>s.laserEnd&&Math.abs(p.x-s.x)<=.8){collectPower(s,p.kind);s.pickups=s.pickups.filter(other=>other!==p);}
}

function enemyVolley(s:ClassicRun,a:Alien,heavy:boolean){
 if(a.hp<=0||!s.aliens.includes(a))return;
 const available=Math.min(12,5+s.wave)-s.bolts.filter(b=>!b.friendly).length;
 if(available<(heavy?2:1))return;
 for(const offset of heavy?[-.34,.34]:[0])s.bolts.push({id:s.id++,x:a.x+offset,z:a.z+1,friendly:false,launch:{alienId:a.id,alienX:a.x,alienZ:a.z,playerX:s.x,progress:a.z-(-18+a.row*3.1),muzzleX:heavy?Math.sign(offset)*1.055:0},...(heavy?{heavy:true}:{})});
}

// Forgiving lateral interception; swept depth and cover still determine order.
export const BOLT_CLASH_RADIUS=.85,HEAVY_CLASH_RADIUS=1, BOLT_CLASH_LENGTH=1.35;
type BoltHit={time:number;bolt:Bolt;kind:'shield'|'alien'|'player'|'ufo'|'clash'|'pickup';target?:ShieldCell|Alien|PowerPickup;other?:Bolt};
function clashBurst(s:ClassicRun,x:number,z:number){
 if(s.clashImpacts.length>=16)s.clashImpacts.shift();s.clashImpacts.push({x,z,life:.42});
 for(let i=0;i<8;i++){
  if(s.fragments.length>=160)s.fragments.shift();
  const angle=i*Math.PI/4;
  s.fragments.push({x,z,vx:Math.cos(angle)*4.5,vz:Math.sin(angle)*4.5,life:.16+random(s)*.12,color:i%2?'cyan':'pink'});
 }
}
function advanceBolts(s:ClassicRun,dt:number,pickupStarts:ReadonlyMap<number,number>){
 const bolts=[...s.bolts],ends=new Map(bolts.map(b=>[b,b.z+dt*(b.friendly?-42:b.heavy?HEAVY_BOLT_SPEED:Math.min(13,8+s.wave*.6))]));
 const events:BoltHit[]=[],consumed=new Set<Bolt>();
 if(s.laserActive)for(const b of bolts)if(!b.friendly&&Math.abs(b.x-s.x)<=.5&&Math.max(b.z,ends.get(b)!)>=s.laserEnd&&Math.min(b.z,ends.get(b)!)<=PLAYER_Z-1.1){consumed.add(b);s.waveStats.intercepted++;clashBurst(s,b.x,b.z);}

 function candidate(time:number|null,bolt:Bolt,kind:BoltHit['kind'],target?:ShieldCell|Alien|PowerPickup){if(time!==null)events.push({time,bolt,kind,target});}
 for(const b of bolts){
  const end=ends.get(b)!;
  for(const cell of s.shields)if(cell.hp>0)candidate(rectHit(b.x,b.z,b.x,end,cell.x,cell.z,.24,.24),b,'shield',cell);
  if(b.friendly){
   // Both the beam and capsule move during this step. Relative swept motion
   // catches distant capsules without tunnelling or collecting through cover.
   for(const pickup of s.pickups){const start=pickupStarts.get(pickup.id);if(start!==undefined)candidate(rectHit(b.x-pickup.x,b.z-start,b.x-pickup.x,end-pickup.z,0,0,.8,.75),b,'pickup',pickup);}
   for(const a of s.aliens)if(a.hp>0)candidate(rectHit(b.x,b.z,b.x,end,a.x,a.z,a.commander?1.57:1.05,.82),b,'alien',a);
   if(s.ufo)candidate(rectHit(b.x,b.z,b.x,end,s.ufo.x,BONUS_Z,1.5,.75),b,'ufo');
   for(const other of bolts)if(!other.friendly){
    // Relative swept motion catches fast beams even if their centres cross
    // between frames. Same-side shots never cancel each other.
    const time=rectHit(b.x-other.x,b.z-other.z,b.x-other.x,end-ends.get(other)!,0,0,other.heavy?HEAVY_CLASH_RADIUS:BOLT_CLASH_RADIUS,BOLT_CLASH_LENGTH);
    if(time!==null)events.push({time,bolt:b,kind:'clash',other});
   }
  }else if(s.invulnerable===0)candidate(rectHit(b.x,b.z,b.x,end,s.x,PLAYER_Z,.8,.8),b,'player');
 }
 // Obstacles, then interception, win exact ties over a supply reward.
 const priority=(kind:BoltHit['kind'])=>kind==='pickup'?2:kind==='clash'?1:0;
 events.sort((a,b)=>a.time-b.time||priority(a.kind)-priority(b.kind)||a.bolt.id-b.bolt.id||(a.other?.id??0)-(b.other?.id??0));
 for(const event of events){
  if(classicGameOver(s))break;
  const {bolt:b,kind,target,other,time}=event;
  if(consumed.has(b))continue;
  const z=b.z+(ends.get(b)!-b.z)*time;
  if(kind==='pickup'){
   const pickup=target as PowerPickup;if(!s.pickups.includes(pickup))continue;
   collectPower(s,pickup.kind);s.pickups=s.pickups.filter(p=>p!==pickup);
  }else if(kind==='clash'){
   if(!other||consumed.has(other))continue;
   const otherZ=other.z+(ends.get(other)!-other.z)*time;
   // Long visible beams must not cancel through a still-intact rock.
   if(s.shields.some(cell=>cell.hp>0&&rectHit(b.x,z,other.x,otherZ,cell.x,cell.z,.24,.24)!==null))continue;
   s.waveStats.intercepted++;consumed.add(other);clashBurst(s,(b.x+other.x)/2,(z+otherZ)/2);
  }else if(kind==='shield'){
   const cell=target as ShieldCell;if(cell.hp<=0)continue;
   cell.hp-=b.friendly?1:2;s.shieldHits++;
   if(!b.friendly)for(const neighbor of s.shields)if(neighbor!==cell&&neighbor.hp>0&&Math.hypot(neighbor.x-b.x,neighbor.z-z)<.64)neighbor.hp=Math.max(0,neighbor.hp-1);
   burst(s,b.x,z,'gold','rock');
   s.coverImpacts.push({x:b.x,z,life:.32});if(s.coverImpacts.length>16)s.coverImpacts.shift();
  }else if(kind==='alien'){
   const a=target as Alien;if(a.hp<=0)continue;
   if(a.commander&&!commandCoreHit(b.x,a.x)){burst(s,b.x,z,'gold');consumed.add(b);continue;}
   damageAlien(s,a,b.x);if(b.split)splitHit(s,a);
  }else if(kind==='ufo'){
   if(!s.ufo)continue;
   s.waveStats.hits++;burst(s,s.ufo.x,BONUS_Z,'gold');s.score+=100+50*Math.floor(random(s)*3);s.ufoKills++;s.ufo=null;
  }else if(kind==='player'){
   if(s.invulnerable>0)continue;
   hurt(s);
  }
  consumed.add(b);
 }
 s.bolts=bolts.filter(b=>!consumed.has(b)).map(b=>{b.z=ends.get(b)!;return b;}).filter(b=>b.z>-25&&b.z<22&&(s.respawn===0||b.friendly||b.z<PLAYER_Z-5)).slice(-20);
}
