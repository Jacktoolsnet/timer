import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newClassic,startClassic,stepClassic,BOLT_CLASH_RADIUS,PLAYER_Z,type Bolt} from '../src/lib/classic-invaders-engine.ts';
const neutral={move:0,fire:false};
function game(bolts:Bolt[]){const s=newClassic();startClassic(s);s.shields=[];s.march=s.enemyFire=s.ufoDelay=99;s.aliens=[{...s.aliens[0],x:12,z:-18}];s.bolts=bolts;return s;}
const pair=()=>[{id:1000,x:0,z:.6,friendly:true},{id:1001,x:0,z:-1.6,friendly:false}];
test('opposing beams neutralise along swept paths even when they cross between frames',()=>{
 for(const reverse of [false,true]){
  const bolts=pair(),s=game(reverse?bolts.reverse():bolts);stepClassic(s,neutral,.05);
  assert.equal(s.bolts.length,0);assert.equal(s.fragments.length,8);
  assert.ok(s.fragments.some(f=>f.color==='cyan'));assert.ok(s.fragments.some(f=>f.color==='pink'));
  assert.ok(s.fragments.every(f=>f.life<=.28&&Math.abs(f.vx)<=4.5&&Math.abs(f.vz)<=4.5));
  assert.equal(s.lives,3);assert.equal(s.score,0);assert.equal(s.kills,0);assert.equal(s.shieldHits,0);assert.equal(s.hits,0);
 }
});
test('near misses and same-side shots do not cancel',()=>{
 const s=game(pair());s.bolts[1].x=BOLT_CLASH_RADIUS+.01;stepClassic(s,neutral,.05);assert.equal(s.bolts.length,2);assert.equal(s.fragments.length,0);
 for(const friendly of [true,false]){const s=game(pair().map(b=>({...b,friendly})));stepClassic(s,neutral,.05);assert.equal(s.bolts.length,2);}
});
test('one friendly beam can neutralise only one hostile beam at a time',()=>{
 const bolts=pair(),s=game([...bolts,{...bolts[1],id:1002}]);stepClassic(s,neutral,.05);
 assert.equal(s.bolts.length,1);assert.equal(s.bolts[0].friendly,false);assert.equal(s.bolts[0].id,1002);assert.equal(s.fragments.length,8);
});
test('interception before a player impact prevents life loss without giving points',()=>{
 const s=game([{id:1000,x:0,z:PLAYER_Z-.2,friendly:true},{id:1001,x:0,z:PLAYER_Z-1.1,friendly:false}]);
 stepClassic(s,neutral,.05);assert.equal(s.lives,3);assert.equal(s.hits,0);assert.equal(s.bolts.length,0);assert.equal(s.score,0);
});
test('beams cannot cancel across an intact rock, and earlier obstacle hits consume a shot',()=>{
 const s=game([{id:1000,x:0,z:1,friendly:true},{id:1001,x:0,z:-1,friendly:false}]);
 s.shields=[{id:2000,x:0,z:0,hp:2}];stepClassic(s,neutral,.05);
 assert.equal(s.shields[0].hp,1);assert.equal(s.shieldHits,1);assert.equal(s.bolts.length,1);assert.equal(s.bolts[0].friendly,false);
 assert.ok(s.fragments.every(f=>f.color==='gold'));
 const alien=game([{id:1000,x:0,z:1,friendly:true},{id:1001,x:0,z:-1.5,friendly:false}]);
 alien.aliens=[{...alien.aliens[0],x:0,z:0,hp:2}];stepClassic(alien,neutral,.05);
 assert.equal(alien.aliens[0].hp,1);assert.equal(alien.bolts.length,1);assert.ok(alien.fragments.every(f=>f.color==='pink'));
});
test('chronological clashes are independent of array order and of timestep partition',()=>{
 const a=game(pair()),b=game(pair().reverse());stepClassic(a,neutral,.05);stepClassic(b,neutral,.05);assert.deepEqual(a.fragments,b.fragments);
 const c=game(pair());for(let i=0;i<5;i++)stepClassic(c,neutral,.01);assert.equal(c.bolts.length,0);assert.equal(c.hits,0);assert.equal(c.score,0);
});
test('repeated clashes keep particle pools bounded and particles expire',()=>{
 const s=game([]);
 for(let i=0;i<40;i++){s.bolts=pair().map(b=>({...b,z:0}));stepClassic(s,neutral,.001);assert.ok(s.fragments.length<=160);}
 s.bolts=[];for(let i=0;i<30;i++)stepClassic(s,neutral,1/60);assert.equal(s.fragments.length,0);
});

test('generous lateral tolerance catches glancing regular and heavy shots without deleting wide misses',()=>{
 for(const heavy of [false,true])for(const x of [.65,heavy?.98:.83]){const s=game([{id:1000,x:0,z:.6,friendly:true},{id:1001,x,z:-1.6,friendly:false,heavy}]);stepClassic(s,neutral,.05);assert.equal(s.bolts.length,0);assert.equal(s.waveStats.intercepted,1);assert.equal(s.clashImpacts.length,1);assert.equal(s.clashImpacts[0].life,.42);}
 const s=game([{id:1000,x:0,z:.6,friendly:true},{id:1001,x:1.02,z:-1.6,friendly:false,heavy:true}]);stepClassic(s,neutral,.05);assert.equal(s.bolts.length,2);
});
test('neutralisation pulses are bounded, expire, freeze outside play and reset with a new run',()=>{
 const s=game([]);for(let i=0;i<60;i++){s.bolts=pair();stepClassic(s,neutral,.01);assert.ok(s.clashImpacts.length<=16);}
 s.phase='ready';const before=JSON.stringify(s.clashImpacts);stepClassic(s,neutral,.05);assert.equal(JSON.stringify(s.clashImpacts),before);
 s.phase='playing';s.bolts=[];for(let i=0;i<50;i++)stepClassic(s,neutral,.01);assert.equal(s.clashImpacts.length,0);assert.equal(newClassic().clashImpacts.length,0);
});
