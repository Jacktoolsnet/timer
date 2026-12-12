/** JackInvaders: deterministic fixed-step simulation, independent of WebGL/DOM. */
export type V={x:number;y:number;z:number};
export const v=(x=0,y=0,z=0):V=>({x,y,z});
export const add=(a:V,b:V)=>v(a.x+b.x,a.y+b.y,a.z+b.z);
export const mul=(a:V,s:number)=>v(a.x*s,a.y*s,a.z*s);
export const sub=(a:V,b:V)=>add(a,mul(b,-1));
export const dot=(a:V,b:V)=>a.x*b.x+a.y*b.y+a.z*b.z;
export const len=(a:V)=>Math.sqrt(dot(a,a));
export const norm=(a:V)=>mul(a,1/(len(a)||1));
const cross=(a:V,b:V)=>v(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);
const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n));
export const STATION_RADIUS=48,ORBIT_RADIUS=58,YAW_LIMIT=.66,PITCH_LIMIT=.48;
export const TRANSIT_SECONDS=6;
const smooth=(t:number)=>{t=clamp(t,0,1);return t*t*(3-2*t);};
/** Constant-radius great-circle travel, including stable coincident/antipodal endpoints. */
export function spherical(a:V,b:V,t:number):V{
 const cosine=clamp(dot(a,b),-1,1),angle=Math.acos(cosine);
 if(angle<1e-6)return norm(add(mul(a,1-t),mul(b,t)));
 const tangent=cosine<-.999999?basis(a).right:norm(sub(b,mul(a,cosine)));
 return norm(add(mul(a,Math.cos(angle*t)),mul(tangent,Math.sin(angle*t))));
}
export function transitProgress(seconds:number){return smooth((seconds/TRANSIT_SECONDS-.13)/.72);}
export const ACK_KEY='jacktools-invaders-entry-v1';
export function basis(n:V){const right=norm(cross(n,Math.abs(n.y)>.9?v(0,0,1):v(0,1,0)));return {right,up:norm(cross(right,n))};}
export function aimDirection(n:V,yaw:number,pitch:number){const b=basis(n);return norm(add(mul(n,Math.cos(yaw)*Math.cos(pitch)),add(mul(b.right,Math.sin(yaw)*Math.cos(pitch)),mul(b.up,Math.sin(pitch)))));}
export function waveNormal(wave:number){const a=(wave-1)*2.399963+.3,y=Math.sin(wave*1.7)*.55,r=Math.sqrt(1-y*y);return v(Math.sin(a)*r,y,Math.cos(a)*r);}
export type Rock={id:number;p:V;r:number;hp:number;spin:number};
export const ENEMY_ENTRY_SECONDS=1.15;
export type Enemy={arrival?:number;id:number;p:V;hp:number;heavy:boolean;u:number;w:number;fire:number};
export type DefenseTurret={id:number;n:V;p:V;aim:V;cooldown:number;flash:number;target:number|null;shots:number};
export type Shot={support?:boolean;id:number;p:V;d:V;age:number;friendly:boolean};
export type Spark={p:V;d:V;life:number;friendly:boolean};
export type InvadersRun={phase:'ready'|'transit'|'combat'|'gameover';wave:number;time:number;waveTime:number;transit:number;from:V;fromAim:V;n:V;target:V;yaw:number;pitch:number;cooldown:number;shield:number;hull:number;station:number[];score:number;kills:number;turrets:DefenseTurret[];supportShots:number;supportKills:number;rocks:Rock[];enemies:Enemy[];shots:Shot[];sparks:Spark[];shotCount:number;hitCount:number;incomingCount:number;id:number;lastHit:number;reason:'station'|'turret'|'';seed:number};
export type InvadersInput={x:number;y:number;fire:boolean;assist:boolean};
function random(s:InvadersRun){s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return s.seed/4294967296;}
export const stationHealth=(s:InvadersRun)=>s.station.reduce((a,b)=>a+b,0)/6;
export function newInvaders(seed=0x1a4ade):InvadersRun{
 const s:InvadersRun={phase:'ready',wave:0,time:0,waveTime:0,transit:0,from:v(0,0,1),fromAim:v(0,-.6,-.8),n:v(0,0,1),target:v(0,0,1),yaw:0,pitch:0,cooldown:0,shield:50,hull:100,station:[100,100,100,100,100,100],score:0,kills:0,turrets:[],supportShots:0,supportKills:0,rocks:[],enemies:[],shots:[],sparks:[],shotCount:0,hitCount:0,incomingCount:0,id:0,lastHit:-10,reason:'',seed};
 // A persistent protective shell. More cover near each early attack sector;
 // openings always remain. The rocks are never recreated between waves.
 for(let i=0;i<100;i++){
  const y=random(s)*2-1,a=random(s)*Math.PI*2,r=Math.sqrt(1-y*y),n=v(Math.cos(a)*r,y,Math.sin(a)*r);
  s.rocks.push({id:s.id++,p:mul(n,ORBIT_RADIUS+12+random(s)*10),r:1.6+random(s)*1.8,hp:40,spin:random(s)*6});
 }
 for(let i=0;i<16;i++){const y=1-2*(i+.5)/16,a=i*2.399963,n=v(Math.cos(a)*Math.sqrt(1-y*y),y,Math.sin(a)*Math.sqrt(1-y*y));s.turrets.push({id:i,n,p:mul(n,STATION_RADIUS+2.4),aim:{...n},cooldown:1.6+i%3,flash:0,target:null,shots:0});}
 return s;
}
export function beginWave(s:InvadersRun){
 if(s.phase==='gameover')return;s.fromAim=s.phase==='ready'?add(mul(s.n,-.8),mul(basis(s.n).up,-.6)):aimDirection(s.n,s.yaw,s.pitch);s.wave++;s.phase='transit';s.from={...s.n};s.target=waveNormal(s.wave);s.transit=0;s.waveTime=0;s.yaw=s.pitch=0;s.shots=[];s.enemies=[];
 if(s.wave>1){s.hull=Math.min(100,s.hull+6);s.shield=Math.min(50,s.shield+15);}
}
/** Hand-authored/test enemies without an arrival delay are already materialized. */
export const enemyArrival=(s:InvadersRun,e:Enemy)=>e.arrival===undefined?1:clamp((s.waveTime-e.arrival)/ENEMY_ENTRY_SECONDS,0,1);
function spawn(s:InvadersRun){
 const count=Math.min(24,5+s.wave*2),cols=Math.min(6,count),b=basis(s.n);
 for(let i=0;i<count;i++){
  const u=(i%cols-(cols-1)/2)*10,w=(Math.floor(i/cols)-Math.floor((count-1)/cols)/2)*11,heavy=s.wave>=3&&i%7===0;
  s.enemies.push({id:s.id++,arrival:(i%6)*.055+Math.floor(i/6)*.12,p:add(mul(s.n,ORBIT_RADIUS+99),add(mul(b.right,u),mul(b.up,w))),hp:heavy?5:2,heavy,u,w,fire:2+random(s)*4});
 }
 s.phase='combat';
}
/** Continuous segment-sphere intersection: even fast shots cannot tunnel. */
export function segmentHit(a:V,b:V,center:V,r:number){const d=sub(b,a),m=sub(a,center),aa=dot(d,d),cc=dot(m,m)-r*r;if(cc<=0)return 0;if(aa<1e-12)return null;const bb=dot(m,d),disc=bb*bb-aa*cc;if(disc<0)return null;const t=(-bb-Math.sqrt(disc))/aa;return t>=0&&t<=1?t:null;}
function burst(s:InvadersRun,p:V,friendly:boolean){for(let i=0;i<9;i++){if(s.sparks.length>=180)s.sparks.shift();s.sparks.push({p:{...p},d:v((random(s)-.5)*12,(random(s)-.5)*12,(random(s)-.5)*12),life:.4+random(s)*.5,friendly});}}
export function damageStation(s:InvadersRun,p:V,damage:number){
 const first=stationSector(p);let remaining=damage*6;
 for(let j=0;j<6&&remaining>0;j++){const i=(first+j)%6,take=Math.min(s.station[i],remaining);s.station[i]-=take;remaining-=take;}
 s.hitCount++;burst(s,mul(norm(p),STATION_RADIUS),false);
}
export function stepInvaders(s:InvadersRun,input:InvadersInput,dt:number){
 if(!Number.isFinite(dt)||dt<=0||s.phase==='ready'||s.phase==='gameover')return;dt=Math.min(dt,.05);s.time+=dt;
 for(const turret of s.turrets)turret.flash=Math.max(0,turret.flash-dt);
 for(const a of s.sparks){a.p=add(a.p,mul(a.d,dt));a.life-=dt;}s.sparks=s.sparks.filter(a=>a.life>0);
 if(s.phase==='transit'){
  s.transit+=dt;const t=clamp(s.transit/TRANSIT_SECONDS,0,1);s.n=spherical(s.from,s.target,transitProgress(s.transit));
  if(t===1){s.n={...s.target};spawn(s);}return;
 }
 s.waveTime+=dt;s.cooldown=Math.max(0,s.cooldown-dt);
 const axis=(a:number)=>Number.isFinite(a)?clamp(a,-1,1):0;
 s.yaw=clamp(s.yaw+axis(input.x)*.85*dt,-YAW_LIMIT,YAW_LIMIT);s.pitch=clamp(s.pitch+axis(input.y)*.7*dt,-PITCH_LIMIT,PITCH_LIMIT);
 const player=mul(s.n,ORBIT_RADIUS),b=basis(s.n);
 if(input.assist&&input.fire){
  const aimed=aimDirection(s.n,s.yaw,s.pitch);let nearest:Enemy|undefined,best=Math.cos(.09);
  for(const e of s.enemies){if(enemyArrival(s,e)<.75)continue;const similarity=dot(norm(sub(e.p,player)),aimed);if(similarity>best){best=similarity;nearest=e;}}
  if(nearest){const d=norm(sub(nearest.p,player)),yaw=Math.atan2(dot(d,b.right),dot(d,s.n)),pitch=Math.asin(clamp(dot(d,b.up),-1,1));
   s.yaw=clamp(s.yaw+clamp(yaw-s.yaw,-dt*.7,dt*.7),-YAW_LIMIT,YAW_LIMIT);s.pitch=clamp(s.pitch+clamp(pitch-s.pitch,-dt*.7,dt*.7),-PITCH_LIMIT,PITCH_LIMIT);
  }
 }
 if(input.fire&&s.cooldown===0){const forward=aimDirection(s.n,s.yaw,s.pitch),origin=add(add(player,mul(forward,2)),add(mul(b.right,s.shotCount%2?.7:-.7),mul(b.up,-.35))),d=norm(sub(add(player,mul(forward,90)),origin));s.shots.push({id:s.id++,p:origin,d,age:0,friendly:true});s.cooldown=.15;s.shotCount++;}
 if(s.time-s.lastHit>4)s.shield=Math.min(50,s.shield+dt*6);
 const live:Enemy[]=[];
 for(const e of s.enemies){
  const arrival=enemyArrival(s,e),activeTime=Math.max(0,s.waveTime-ENEMY_ENTRY_SECONDS-.5),depth=ORBIT_RADIUS+79-activeTime*(1.15+s.wave*.09)+(1-arrival)**2*20,side=Math.sin(activeTime*.65+e.id*.21)*5;
  e.p=add(mul(s.n,Math.max(STATION_RADIUS-1,depth)),add(mul(b.right,e.u+side),mul(b.up,e.w+Math.sin(activeTime*.5+e.id)*2)));
  if(arrival>=1)e.fire-=dt;
  if(arrival>=1&&e.fire<=0){const target=random(s)<.38?add(player,mul(aimDirection(s.n,s.yaw,s.pitch),.2)):v();s.shots.push({id:s.id++,p:{...e.p},d:norm(sub(target,e.p)),age:0,friendly:false});s.incomingCount++;e.fire=Math.max(1.7,5-s.wave*.15)+random(s)*3;}
  if(s.waveTime>62||len(e.p)<STATION_RADIUS+3){damageStation(s,e.p,e.heavy?18:9);burst(s,e.p,false);}else live.push(e);
 }
 s.enemies=live;
 stationDefence(s,dt);
 const shots:Shot[]=[];
 for(const shot of s.shots){
  const end=add(shot.p,mul(shot.d,dt*(shot.friendly?(shot.support?160:220):28))),hits:{t:number;kind:'rock'|'enemy'|'station'|'player';item?:Rock|Enemy}[]=[];
  for(const r of s.rocks)if(r.hp>0){const t=segmentHit(shot.p,end,r.p,r.r);if(t!==null)hits.push({t,kind:'rock',item:r});}
  if(shot.friendly){for(const e of s.enemies)if(e.hp>0&&enemyArrival(s,e)>=.75){const t=segmentHit(shot.p,end,e.p,e.heavy?2.8:1.9);if(t!==null)hits.push({t,kind:'enemy',item:e});}}
  else{const station=segmentHit(shot.p,end,v(),STATION_RADIUS),pilot=segmentHit(shot.p,end,player,1.9);if(station!==null)hits.push({t:station,kind:'station'});if(pilot!==null)hits.push({t:pilot,kind:'player'});}
  const hit=hits.sort((a,b)=>a.t-b.t)[0];
  if(hit){const point=add(shot.p,mul(sub(end,shot.p),hit.t));
   if(hit.kind==='rock'){const rock=hit.item as Rock;rock.hp-=shot.friendly?(shot.support?3:8):20;burst(s,point,false);}
   if(hit.kind==='enemy'){const enemy=hit.item as Enemy;enemy.hp-=shot.support?.4:1;burst(s,point,true);if(enemy.hp<=0){if(shot.support)s.supportKills++;else{s.kills++;s.score+=enemy.heavy?250:100;}}}
   if(hit.kind==='station')damageStation(s,point,8);
   if(hit.kind==='player'){const damage=25,shield=Math.min(s.shield,damage);s.shield-=shield;s.hull=Math.max(0,s.hull-(damage-shield));s.lastHit=s.time;s.hitCount++;burst(s,point,false);}
  }else if(shot.age<6){shot.p=end;shot.age+=dt;shots.push(shot);}
 }
 s.shots=shots.slice(-220);s.enemies=s.enemies.filter(e=>e.hp>0);
 if(stationHealth(s)<=0||s.hull<=0){s.phase='gameover';s.reason=s.hull<=0?'turret':'station';return;}
 if(!s.enemies.length){s.score+=s.wave*100;beginWave(s);}
}

/** Ease from the previous gun bearing into orbital flight, then dock looking outward. */
export function transitCruise(s:InvadersRun):V{
 const b=basis(s.n);
 const ahead=spherical(s.from,s.target,Math.min(1,transitProgress(s.transit)+.015));
 let tangent=sub(ahead,mul(s.n,dot(ahead,s.n)));
 if(len(tangent)<1e-5){const behind=spherical(s.from,s.target,Math.max(0,transitProgress(s.transit)-.015));tangent=sub(mul(s.n,dot(behind,s.n)),behind);}
 if(len(tangent)<1e-5)tangent=b.up;
 // A shallow inward look puts the curved, illuminated hull below the flight path.
 return norm(add(mul(norm(tangent),.9),mul(s.n,-.435)));
}
export function transitDirection(s:InvadersRun):V{
 const t=clamp(s.transit/TRANSIT_SECONDS,0,1),cruise=transitCruise(s);
 if(t<.25)return spherical(s.fromAim,cruise,smooth(t/.25));
 if(t>.72)return spherical(cruise,s.n,smooth((t-.72)/.28));
 return cruise;
}

export function stationSector(p:V){const a=[p.x,-p.x,p.y,-p.y,p.z,-p.z];return a.indexOf(Math.max(...a));}
function stationDefence(s:InvadersRun,dt:number){
 const player=mul(s.n,ORBIT_RADIUS),active=s.turrets.filter(t=>s.station[stationSector(t.n)]>15&&dot(t.n,s.n)>.25).sort((a,b)=>dot(b.n,s.n)-dot(a.n,s.n)).slice(0,2);
 for(const turret of s.turrets){turret.cooldown=Math.max(0,turret.cooldown-dt);turret.target=null;if(!active.includes(turret))continue;
  let target:Enemy|undefined,closest=Infinity;
  for(const e of s.enemies){if(e.hp<=0||enemyArrival(s,e)<1)continue;const d=sub(e.p,turret.p),distance=len(d);if(dot(norm(d),turret.n)<.3||distance>=closest)continue;
   if(segmentHit(turret.p,e.p,v(),STATION_RADIUS+.1)!==null||segmentHit(turret.p,e.p,player,2.5)!==null)continue;
   if(s.rocks.some(r=>r.hp>0&&segmentHit(turret.p,e.p,r.p,r.r+.15)!==null))continue;
   closest=distance;target=e;
  }
  if(!target)continue;turret.target=target.id;turret.aim=norm(sub(target.p,turret.p));
  if(turret.cooldown>0)continue;
  const origin=add(turret.p,mul(turret.aim,1.5));s.shots.push({support:true,id:s.id++,p:origin,d:{...turret.aim},age:0,friendly:true});turret.cooldown=5.2;turret.flash=.12;turret.shots++;s.supportShots++;
 }
}
