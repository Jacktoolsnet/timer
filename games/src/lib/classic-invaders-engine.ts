/** Original formation-shooter rules. Simulation is deterministic and independent of WebGL. */
export const FIELD_HALF=16,PLAYER_Z=17,PLAYER_LIMIT=14.7,INVASION_Z=15.4,BONUS_Z=-22;
export type Alien={id:number;col:number;row:number;x:number;z:number;hp:number;value:number};
export type ShieldCell={id:number;x:number;z:number;hp:number};
export type Bolt={id:number;x:number;z:number;friendly:boolean};
export type Fragment={x:number;z:number;vx:number;vz:number;life:number;color:'cyan'|'pink'|'gold'};
export type ClassicRun={phase:'ready'|'playing'|'wave-clear'|'gameover';reason:''|'lives'|'invasion';time:number;wave:number;score:number;lives:number;x:number;vx:number;invulnerable:number;respawn:number;cooldown:number;waveDelay:number;direction:1|-1;march:number;beat:number;enemyFire:number;ufoDelay:number;ufo:{x:number;direction:1|-1}|null;aliens:Alien[];shields:ShieldCell[];bolts:Bolt[];fragments:Fragment[];seed:number;id:number;shots:number;kills:number;hits:number;shieldHits:number;ufoKills:number;drops:number};
export type ClassicInput={move:number;fire:boolean};
const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x));
function random(s:ClassicRun){s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return s.seed/4294967296;}
export function formationInterval(s:ClassicRun){return Math.max(.075,(.085+.49*(s.aliens.length/32)**.85)/(1+(s.wave-1)*.12));}
function formation(s:ClassicRun){
 s.aliens=[];for(let row=0;row<4;row++)for(let col=0;col<8;col++)s.aliens.push({id:s.id++,col,row,x:(col-3.5)*3.4,z:-18+row*3.1,hp:s.wave>=3&&row===0?2:1,value:row===0?30:row===1?20:10});
 s.direction=s.wave%2?1:-1;s.march=.7;s.enemyFire=1.1;s.ufo=null;s.ufoDelay=17+random(s)*9;
}
export function newClassic(seed=0x1ac1a55):ClassicRun{
 const s:ClassicRun={phase:'ready',reason:'',time:0,wave:1,score:0,lives:3,x:0,vx:0,invulnerable:0,respawn:0,cooldown:0,waveDelay:0,direction:1,march:0,beat:0,enemyFire:1,ufoDelay:20,ufo:null,aliens:[],shields:[],bolts:[],fragments:[],seed,id:0,shots:0,kills:0,hits:0,shieldHits:0,ufoKills:0,drops:0};
 for(const center of [-10.5,-3.5,3.5,10.5])for(let row=0;row<6;row++)for(let col=0;col<9;col++){
  if(row===0&&(col===0||col===8)||row>=4&&col>=3&&col<=5)continue;
  s.shields.push({id:s.id++,x:center+(col-4)*.43,z:8.1+row*.43,hp:2});
 }formation(s);return s;
}
export function startClassic(s:ClassicRun){if(s.phase==='ready')s.phase='playing';}
function burst(s:ClassicRun,x:number,z:number,color:Fragment['color']){
 for(let i=0;i<12;i++){if(s.fragments.length>=160)s.fragments.shift();s.fragments.push({x,z,vx:(random(s)-.5)*11,vz:(random(s)-.5)*11,life:.25+random(s)*.5,color});}
}
/** Segment against a rectangle, including starts inside. Prevents fast bolts tunnelling through cover. */
export function rectHit(x0:number,z0:number,x1:number,z1:number,x:number,z:number,rx:number,rz:number){
 let near=0,far=1;for(const [origin,delta,center,radius] of [[x0,x1-x0,x,rx],[z0,z1-z0,z,rz]]){if(Math.abs(delta)<1e-10){if(Math.abs(origin-center)>radius)return null;}else{const a=(center-radius-origin)/delta,b=(center+radius-origin)/delta;near=Math.max(near,Math.min(a,b));far=Math.min(far,Math.max(a,b));if(near>far)return null;}}return near;
}
function hurt(s:ClassicRun){if(s.invulnerable>0)return;s.lives--;s.hits++;s.invulnerable=2.2;s.respawn=.7;burst(s,s.x,PLAYER_Z,'cyan');s.bolts=s.bolts.filter(b=>b.friendly||b.z<PLAYER_Z-5);if(!s.lives){s.phase='gameover';s.reason='lives';}}
// Read through a function because hurt() can change the phase during this step.
const classicGameOver=(s:ClassicRun)=>s.phase==='gameover';
export function stepClassic(s:ClassicRun,input:ClassicInput,dt:number){
 if(!Number.isFinite(dt)||dt<=0||s.phase==='ready'||s.phase==='gameover')return;dt=Math.min(.05,dt);s.time+=dt;
 for(const f of s.fragments){f.x+=f.vx*dt;f.z+=f.vz*dt;f.life-=dt;}s.fragments=s.fragments.filter(f=>f.life>0);
 s.invulnerable=Math.max(0,s.invulnerable-dt);s.respawn=Math.max(0,s.respawn-dt);s.cooldown=Math.max(0,s.cooldown-dt);
 if(s.phase==='wave-clear'){
  s.vx=0;s.waveDelay-=dt;if(s.waveDelay<=0){s.wave++;formation(s);s.phase='playing';s.invulnerable=Math.max(s.invulnerable,1);s.bolts=[];}return;
 }
 const move=Number.isFinite(input.move)?clamp(input.move,-1,1):0;s.vx=move*14;s.x=clamp(s.x+s.vx*dt,-PLAYER_LIMIT,PLAYER_LIMIT);
 if(input.fire&&s.cooldown===0&&s.respawn===0&&s.bolts.filter(b=>b.friendly).length<3){s.bolts.push({id:s.id++,x:s.x,z:PLAYER_Z-1.1,friendly:true});s.cooldown=.22;s.shots++;}
 s.march-=dt;
 if(s.march<=0&&s.aliens.length){
  const stride=s.aliens.length<5?1.05:.9,touch=s.aliens.some(a=>Math.abs(a.x+s.direction*stride)>FIELD_HALF-1.1);
  if(touch){s.direction=s.direction===1?-1:1;s.drops++;for(const a of s.aliens)a.z+=1.35;}else for(const a of s.aliens)a.x+=s.direction*stride;
  s.beat++;s.march+=formationInterval(s);
  for(const a of s.aliens)for(const cell of s.shields)if(cell.hp>0&&Math.abs(a.x-cell.x)<1.2&&Math.abs(a.z-cell.z)<1.1)cell.hp=0;
  if(s.aliens.some(a=>a.z>=INVASION_Z)){s.phase='gameover';s.reason='invasion';return;}
 }
 s.enemyFire-=dt;
 if(s.enemyFire<=0&&s.aliens.length){
  const bottom=new Map<number,Alien>();for(const a of s.aliens){const old=bottom.get(a.col);if(!old||a.z>old.z)bottom.set(a.col,a);}const candidates=[...bottom.values()];
  const count=s.wave>=4?2:1;for(let i=0;i<count&&s.bolts.filter(b=>!b.friendly).length<Math.min(12,5+s.wave);i++){const a=candidates[Math.floor(random(s)*candidates.length)];s.bolts.push({id:s.id++,x:a.x,z:a.z+1,friendly:false});}
  s.enemyFire=Math.max(.4,1.05-(s.wave-1)*.08)*(.8+random(s)*.45);
 }
 s.ufoDelay-=dt;if(!s.ufo&&s.ufoDelay<=0){const direction=random(s)>.5?1:-1;s.ufo={x:-direction*18,direction};s.ufoDelay=20+random(s)*12;}
 if(s.ufo){s.ufo.x+=s.ufo.direction*6*dt;if(Math.abs(s.ufo.x)>19)s.ufo=null;}
 const remaining:Bolt[]=[];
 for(const b of [...s.bolts]){
  if(classicGameOver(s))break;
  const end=b.z+dt*(b.friendly?-42:Math.min(13,8+s.wave*.6));let best=Infinity;const collision:{kind:'shield'|'alien'|'player'|'ufo'|'';target?:ShieldCell|Alien}={kind:''};
  function candidate(t:number|null,k:typeof collision.kind,item?:ShieldCell|Alien){if(t!==null&&t<best){best=t;collision.kind=k;collision.target=item;}}
  for(const cell of s.shields)if(cell.hp>0)candidate(rectHit(b.x,b.z,b.x,end,cell.x,cell.z,.24,.24),'shield',cell);
  if(b.friendly){for(const a of s.aliens)if(a.hp>0)candidate(rectHit(b.x,b.z,b.x,end,a.x,a.z,1.05,.82),'alien',a);if(s.ufo)candidate(rectHit(b.x,b.z,b.x,end,s.ufo.x,BONUS_Z,1.5,.75),'ufo');}
  else if(s.invulnerable===0)candidate(rectHit(b.x,b.z,b.x,end,s.x,PLAYER_Z,.8,.8),'player');
  if(collision.kind==='shield'){
   const cell=collision.target as ShieldCell;cell.hp-=b.friendly?1:2;s.shieldHits++;const z=b.z+(end-b.z)*best;
   if(!b.friendly)for(const neighbor of s.shields)if(neighbor!==cell&&neighbor.hp>0&&Math.hypot(neighbor.x-b.x,neighbor.z-z)<.64)neighbor.hp=Math.max(0,neighbor.hp-1);
   burst(s,b.x,z,'gold');
  }else if(collision.kind==='alien'){
   const a=collision.target as Alien;a.hp--;burst(s,a.x,a.z,'pink');if(a.hp<=0){s.kills++;s.score+=a.value;}
  }else if(collision.kind==='ufo'&&s.ufo){burst(s,s.ufo.x,BONUS_Z,'gold');s.score+=100+50*Math.floor(random(s)*3);s.ufoKills++;s.ufo=null;}
  else if(collision.kind==='player')hurt(s);
  else if(end>-25&&end<22){b.z=end;remaining.push(b);}
 }
 s.bolts=remaining.filter(b=>s.respawn===0||b.friendly||b.z<PLAYER_Z-5).slice(-20);s.aliens=s.aliens.filter(a=>a.hp>0);
 if(!classicGameOver(s)&&!s.aliens.length){s.phase='wave-clear';s.waveDelay=2.2;s.bolts=[];s.ufo=null;s.score+=s.wave*100;}
}
