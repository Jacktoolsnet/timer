import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newInvaders,stepInvaders,beginWave,aimDirection,stationHealth,damageStation,segmentHit,dot,len,v,basis,norm,sub,mul,YAW_LIMIT,PITCH_LIMIT,STATION_RADIUS,ORBIT_RADIUS,TRANSIT_SECONDS,ENEMY_ENTRY_SECONDS,enemyArrival,spherical,transitDirection} from '../src/lib/invaders-engine.ts';
import {orbitRotation} from '../src/lib/invaders-scene.ts';
import {Vector3} from 'three';
const neutral={x:0,y:0,fire:false,assist:true};
function advance(s:ReturnType<typeof newInvaders>,seconds:number,input=neutral){for(let i=0;i<Math.ceil(seconds*60);i++)stepInvaders(s,input,1/60);}
function combat(){const s=newInvaders();s.turrets=[];beginWave(s);advance(s,TRANSIT_SECONDS+.1);assert.equal(s.phase,'combat');return s;}
test('JackInvaders has deterministic persistent spherical cover and an automatic inter-wave orbit',()=>{
 const s=newInvaders();assert.deepEqual(s,newInvaders());assert.equal(s.rocks.length,100);for(const r of s.rocks)assert.ok(len(r.p)-r.r>ORBIT_RADIUS+5);
 beginWave(s);const position={...s.n};advance(s,1);assert.notDeepEqual(s.n,position);assert.equal(s.shotCount,0);advance(s,TRANSIT_SECONDS-.8);assert.equal(s.phase,'combat');assert.equal(s.enemies.length,7);assert.ok(Math.abs(len(s.n)-1)<1e-9);
 const rocks=s.rocks;s.rocks[0].hp=0;s.enemies=[];stepInvaders(s,neutral,1/60);assert.equal(s.wave,2);assert.equal(s.phase,'transit');assert.equal(s.rocks,rocks);assert.equal(s.rocks[0].hp,0);assert.equal(s.shots.length,0);
});
test('turret travel stays within bounded outward aim and invalid axes/time never corrupt state',()=>{
 const s=combat();advance(s,2,{...neutral,x:1,y:1});assert.equal(s.yaw,YAW_LIMIT);assert.equal(s.pitch,PITCH_LIMIT);assert.ok(dot(aimDirection(s.n,s.yaw,s.pitch),s.n)>.6);
 advance(s,2,{...neutral,x:-1,y:-1});assert.equal(s.yaw,-YAW_LIMIT);assert.equal(s.pitch,-PITCH_LIMIT);const old=s.time;stepInvaders(s,neutral,NaN);stepInvaders(s,neutral,-1);assert.equal(s.time,old);stepInvaders(s,{...neutral,x:Infinity,y:NaN},1/60);assert.ok(Number.isFinite(s.yaw)&&Number.isFinite(s.pitch));
});
test('continuous collisions choose the first hit and either side can destroy asteroid cover',()=>{
 assert.equal(segmentHit(v(0,0,10),v(0,0,-10),v(),1),.45);assert.equal(segmentHit(v(3,0,10),v(3,0,-10),v(),1),null);
 const s=combat();s.n=v(0,0,1);s.rocks=[{id:1,p:v(0,0,ORBIT_RADIUS+7),r:2,hp:40,spin:0}];
 s.shots=[{id:8,p:v(0,0,ORBIT_RADIUS+4),d:v(0,0,1),age:0,friendly:true}];stepInvaders(s,neutral,.05);assert.equal(s.rocks[0].hp,32);assert.equal(s.shots.some(a=>a.id===8),false);
 for(let i=0;i<2;i++){s.shots=[{id:9,p:v(0,0,ORBIT_RADIUS+10),d:v(0,0,-1),age:0,friendly:false}];stepInvaders(s,neutral,.05);}assert.ok(s.rocks[0].hp<=0);assert.equal(stationHealth(s),100);
});
test('enemy hits consume shield before hull, station sector damage spills over destroyed sectors',()=>{
 const s=combat();s.n=v(0,0,1);s.rocks=[];
 for(let i=0;i<3;i++){s.shots=[{id:50,p:v(0,0,ORBIT_RADIUS+1),d:v(0,0,-1),age:0,friendly:false}];stepInvaders(s,neutral,.05);}
 assert.equal(s.shield,0);assert.equal(s.hull,75);assert.equal(stationHealth(s),100);
 damageStation(s,v(0,0,STATION_RADIUS),8);assert.equal(stationHealth(s),92);for(let i=0;i<13;i++)damageStation(s,v(0,0,STATION_RADIUS),8);assert.equal(stationHealth(s),0);stepInvaders(s,neutral,.01);assert.equal(s.phase,'gameover');assert.equal(s.reason,'station');
});
test('original laser cooldown is bounded, target hits score, aim assist is gentle and local',()=>{
 const s=combat();s.n=v(0,0,1);s.rocks=[];s.enemies=[{id:1,p:v(0,0,100),hp:99,heavy:false,u:0,w:0,fire:99}];
 advance(s,1,{...neutral,fire:true});assert.ok(s.shotCount>=5&&s.shotCount<=7);s.enemies[0].hp=2;advance(s,1,{...neutral,fire:true});assert.ok(s.kills>=1);assert.ok(s.score>=100);
 const a=combat();a.rocks=[];a.yaw=YAW_LIMIT;a.pitch=PITCH_LIMIT;stepInvaders(a,{...neutral,fire:true},1/60);assert.equal(a.yaw,YAW_LIMIT);assert.equal(a.pitch,PITCH_LIMIT);
});
test('unopposed waves eventually end, while shot and debris memory stay bounded',()=>{
 const s=combat();advance(s,180);assert.equal(s.phase,'gameover');assert.ok(s.shots.length<=220);assert.ok(s.sparks.length<=180);assert.ok(s.station.every(h=>h>=0&&h<=100));
});

test('aim basis agrees with a first-person camera: forward cross up is screen-right',()=>{
 for(const n of [v(0,0,1),v(1,0,0),v(0,1,0),v(0,-1,0)]){
  const b=basis(n),right=v(n.y*b.up.z-n.z*b.up.y,n.z*b.up.x-n.x*b.up.z,n.x*b.up.y-n.y*b.up.x);
  assert.ok(dot(right,b.right)>.999);assert.ok(dot(aimDirection(n,.1,0),b.right)>0);assert.ok(dot(aimDirection(n,0,.1),b.up)>0);
 }
});
test('three waves can be defended with ordinary bounded aiming and firing, not instant targeting',()=>{
 const s=newInvaders();beginWave(s);
 for(let i=0;i<60*90&&s.wave<4&&s.phase!=='gameover';i++){
  let input={...neutral};
  if(s.phase==='combat'&&s.enemies.length){const e=s.enemies[0],b=basis(s.n),d=norm(sub(e.p,mul(s.n,ORBIT_RADIUS))),yaw=Math.atan2(dot(d,b.right),dot(d,s.n)),pitch=Math.asin(dot(d,b.up));input={x:Math.max(-1,Math.min(1,(yaw-s.yaw)*6)),y:Math.max(-1,Math.min(1,(pitch-s.pitch)*6)),fire:true,assist:true};}
  stepInvaders(s,input,1/60);
 }
 assert.equal(s.wave,4);assert.ok(s.kills+s.supportKills>=27);assert.ok(s.kills>=18);assert.ok(s.hull>0);assert.ok(stationHealth(s)>0);
});

test('orbital transfer follows a smooth great circle and preserves departure/arrival camera bearings',()=>{
 for(const target of [v(0,0,1),v(0,0,-1),norm(v(1,.4,-.8))]){
  let previous=v(0,0,1);
  for(let i=0;i<=100;i++){const n=spherical(v(0,0,1),target,i/100);assert.ok(Math.abs(len(n)-1)<1e-9);assert.ok(dot(previous,n)>.999);previous=n;}
  assert.ok(dot(previous,target)>.999999);
 }
 const s=combat();s.yaw=.4;s.pitch=-.2;const previous=aimDirection(s.n,s.yaw,s.pitch);beginWave(s);
 assert.ok(dot(transitDirection(s),previous)>.999999);
 let last=transitDirection(s);
 for(let i=0;i<TRANSIT_SECONDS*60-1;i++){stepInvaders(s,neutral,1/60);const d=transitDirection(s);assert.ok(Number.isFinite(len(d)));assert.ok(dot(last,d)>.99);last=d;}
 assert.ok(dot(last,s.target)>.999);stepInvaders(s,neutral,1/60);stepInvaders(s,neutral,1/60);assert.equal(s.phase,'combat');assert.ok(dot(last,aimDirection(s.n,s.yaw,s.pitch))>.999);
});

test('orbital camera keeps the station below the cockpit and never flips between frames',()=>{
 const s=newInvaders();
 for(let wave=0;wave<12;wave++){
  beginWave(s);let q=orbitRotation(s);
  for(let i=0;i<TRANSIT_SECONDS*60-1;i++){
   stepInvaders(s,neutral,1/60);const next=orbitRotation(s);assert.ok(Math.abs(q.dot(next))>.995);q=next;
   if(s.transit>2&&s.transit<4){const up=new Vector3(0,1,0).applyQuaternion(q);assert.ok(up.dot(new Vector3(s.n.x,s.n.y,s.n.z))>.7);}
  }
  advance(s,.05);assert.equal(s.phase,'combat');const forward=new Vector3(0,0,-1).applyQuaternion(q);assert.ok(forward.dot(new Vector3(s.n.x,s.n.y,s.n.z))>.999);s.yaw=.3;s.pitch=-.1;
 }
});

test('enemies arrive staggered and do not shoot before materialization finishes',()=>{
 const s=newInvaders();beginWave(s);advance(s,TRANSIT_SECONDS+.02);assert.equal(s.phase,'combat');
 const first=s.enemies[0],last=s.enemies.at(-1)!;assert.ok(enemyArrival(s,first)<.1);assert.equal(enemyArrival(s,last),0);
 for(const e of s.enemies)e.fire=0;
 advance(s,.5);assert.equal(s.incomingCount,0);assert.ok(enemyArrival(s,first)>enemyArrival(s,last));
 advance(s,ENEMY_ENTRY_SECONDS+.5);assert.ok(s.enemies.every(e=>enemyArrival(s,e)===1));assert.ok(s.incomingCount>0);
 const a=combat();a.n=v(0,0,1);a.waveTime=0;a.enemies=[{id:200,p:v(-2,0,100),hp:2,heavy:false,u:2,w:0,fire:99,arrival:0}];
 stepInvaders(a,{...neutral,fire:true},.05);assert.equal(a.yaw,0,'aim assist must not pull toward a still invisible arrival');
});

test('enlarged inhabited station leaves safe flight clearance and only two support guns can fire',()=>{
 const s=newInvaders();assert.ok(STATION_RADIUS>=45);assert.ok(ORBIT_RADIUS>STATION_RADIUS+7);assert.equal(s.turrets.length,16);assert.ok(s.turrets.every(t=>len(t.p)>STATION_RADIUS&&len(t.p)<ORBIT_RADIUS-3));
 beginWave(s);advance(s,TRANSIT_SECONDS+.1);s.rocks=[];s.n={...s.turrets[0].n};for(const t of s.turrets)t.cooldown=0;
 s.enemies=[{id:501,p:mul(s.n,ORBIT_RADIUS+79),hp:99,heavy:false,u:0,w:0,fire:99}];stepInvaders(s,neutral,.05);
 assert.ok(s.supportShots>0&&s.supportShots<=2);assert.equal(s.shotCount,0);assert.ok(s.shots.some(a=>a.support));
 const count=s.supportShots;advance(s,1);assert.equal(s.supportShots,count);
 const blocked=newInvaders();beginWave(blocked);advance(blocked,TRANSIT_SECONDS+.1);blocked.station.fill(0);blocked.rocks=[];for(const t of blocked.turrets)t.cooldown=0;stepInvaders(blocked,neutral,.05);assert.equal(blocked.supportShots,0);
});
test('station support respects cover and does not award player kills or score',()=>{
 const s=combat();s.n=v(0,0,1);s.rocks=[];s.enemies=[{id:1,p:v(0,0,137),hp:.3,heavy:false,u:0,w:0,fire:99},{id:2,p:v(30,0,137),hp:99,heavy:false,u:30,w:0,fire:99}];stepInvaders(s,neutral,.01);
 const p=s.enemies[0].p;s.shots=[{support:true,id:99,p:v(p.x,p.y,p.z-4),d:v(0,0,1),age:0,friendly:true}];stepInvaders(s,neutral,.05);
 assert.equal(s.supportKills,1);assert.equal(s.kills,0);assert.equal(s.score,0);
 const a=newInvaders();beginWave(a);advance(a,TRANSIT_SECONDS+.1);a.n={...a.turrets[0].n};a.rocks=[];a.enemies=[{id:10,p:mul(a.n,140),hp:99,heavy:false,u:0,w:0,fire:99}];for(const t of a.turrets)t.cooldown=0;
 // A complete protective rock shell around the guns blocks every line of fire.
 a.rocks=a.turrets.map(t=>({id:t.id,p:mul(t.n,STATION_RADIUS+7),r:8,hp:40,spin:0}));stepInvaders(a,neutral,.05);assert.equal(a.supportShots,0);
});
test('automatic guns cannot defend an unattended station on their own',()=>{
 const s=newInvaders();beginWave(s);advance(s,180);assert.equal(s.phase,'gameover');assert.ok(s.wave<=2);assert.ok(s.supportShots>0);assert.equal(s.shotCount,0);
});
