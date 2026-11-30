import {test} from 'node:test';
import assert from 'node:assert/strict';
import {MAX_SPEED} from '../src/lib/race-engine.ts';
import {RaceAudio,electricMotor,reverseThrust,MOTOR_PARTIALS,CHECKPOINT_CHIME,BOOST_WHOOSH} from '../src/lib/race-audio.ts';
import {musicStep,MUSIC_BPM,SIXTEENTH} from '../src/lib/arcade-music.ts';

test('synthetic propulsion stays warm and low across the full 350 km/h range',()=>{
 let last=0;
 for(let speed=0;speed<=MAX_SPEED;speed+=.1){
  const motor=electricMotor(speed,true,false);
  assert.ok(motor.pitch>last);last=motor.pitch;
  assert.ok(motor.volume>=0&&motor.volume<.1);
  assert.ok(motor.cutoff<=580);
  for(const partial of MOTOR_PARTIALS)assert.ok(motor.pitch*partial.ratio<=360);
  assert.equal(motor.pitch,electricMotor(speed,false,true).pitch);
 }
 for(const boundary of [17,34,51,68])assert.ok(Math.abs(electricMotor(boundary+.001,true,false).pitch-electricMotor(boundary-.001,true,false).pitch)<.1);
 assert.equal(electricMotor(MAX_SPEED,true,false).pitch,180);
 assert.ok(electricMotor(50,false,false).volume<electricMotor(50,true,false).volume*.25);
 assert.equal(electricMotor(0,true,false).volume,0);
 assert.equal(electricMotor(0,false,true).regen,0);
 assert.ok(electricMotor(50,false,true).regen>0);
 assert.ok(electricMotor(50,true,false).volume>electricMotor(50,false,false).volume);
});
test('original arcade arrangement has a steady beat and a seamless 16-bar loop',()=>{
 assert.equal(MUSIC_BPM,128);assert.equal(SIXTEENTH*4*MUSIC_BPM,60);
 let kicks=0,snares=0,lead=0;
 for(let step=0;step<256;step++){
  const note=musicStep(step);assert.deepEqual(musicStep(step+256),note);
  if(note.kick)kicks++;if(note.snare)snares++;if(note.lead!==null)lead++;
  if(step<128)assert.equal(note.lead,null);
  for(const pitch of [note.bass,note.arp,note.lead])if(pitch!==null)assert.ok(pitch>=29&&pitch<=84);
 }
 assert.equal(kicks,64);assert.equal(snares,32);assert.equal(lead,64);
 assert.deepEqual([0,32,64,96].map(step=>musicStep(step).root),[45,41,48,43]);
});

test('checkpoint reward rises into a short resolving chord with a bounded soft envelope',()=>{
 const melody=CHECKPOINT_CHIME.slice(0,4);
 for(let i=1;i<melody.length;i++){assert.ok(melody[i].midi>melody[i-1].midi);assert.ok(melody[i].at>melody[i-1].at);}
 assert.ok(CHECKPOINT_CHIME.filter(note=>note.at===.32).length>=4);
 for(const note of CHECKPOINT_CHIME){assert.ok(note.level>0&&note.level<=.24);assert.ok(note.duration>=.25);assert.ok(note.at+note.duration<=1.2);}
 assert.ok(CHECKPOINT_CHIME.some(note=>note.midi<=60));
});

test('boost whoosh is a short, soft broadband sweep rather than a sustained whistle',()=>{
 assert.ok(BOOST_WHOOSH.duration>=.6&&BOOST_WHOOSH.duration<=1);
 assert.ok(BOOST_WHOOSH.attack>.02);
 assert.ok(BOOST_WHOOSH.peak<.6);
 assert.ok(BOOST_WHOOSH.low<BOOST_WHOOSH.high&&BOOST_WHOOSH.high<=2800);
});

test('counter-thrust braking is warm, speed-dependent, proportional to pedal pressure and silent at rest',()=>{
 let pitch=0,cutoff=0;
 for(const speed of [1,10,30,MAX_SPEED,MAX_SPEED*1.3]){
  const full=reverseThrust(speed,1),half=reverseThrust(speed,.5),off=reverseThrust(speed,0);
  assert.ok(full.air>0&&full.air<.4&&full.body>0&&full.body<.1);
  assert.equal(half.air,full.air/2);assert.equal(half.body,full.body/2);
  assert.equal(off.air,0);assert.equal(off.body,0);
  assert.ok(full.pitch>pitch&&full.pitch<150);pitch=full.pitch;
  assert.ok(full.cutoff>cutoff&&full.cutoff<1300);cutoff=full.cutoff;
 }
 for(const speed of [0,-1,NaN,Infinity]){
  const quiet=reverseThrust(speed,1);assert.equal(quiet.air,0);assert.equal(quiet.body,0);
  assert.ok(Object.values(quiet).every(Number.isFinite));
 }
 assert.equal(reverseThrust(60,NaN).air,0);
 assert.deepEqual(reverseThrust(60,2),reverseThrust(60,1));
});

test('audio channel defaults are configurable without creating an AudioContext on page load',()=>{
 const selected=new RaceAudio({sound:true,music:true});
 assert.deepEqual(selected.channels,{sound:true,music:true});
 const muted=new RaceAudio();assert.deepEqual(muted.channels,{sound:false,music:false});
 selected.dispose();muted.dispose();
});


test('low-time warning beeps once per remaining second, resets at checkpoints and never catches up skipped ticks',()=>{
 const audio=new RaceAudio(),cues:string[]=[];audio.cue=kind=>{cues.push(kind);};
 for(const t of [45,11,10.01])audio.timeWarning(t,true);assert.equal(cues.length,0);
 for(const t of [10,9.99,9.5,9.01])audio.timeWarning(t,true);assert.equal(cues.length,1);
 audio.timeWarning(9,true);assert.equal(cues.length,2);audio.timeWarning(5,true);assert.equal(cues.length,3);
 audio.timeWarning(5,false);assert.equal(cues.length,3);audio.timeWarning(5,true);assert.equal(cues.length,4);
 audio.timeWarning(20,true);audio.timeWarning(9,true);assert.equal(cues.length,5);
 for(const t of [0,-1,NaN])audio.timeWarning(t,true);assert.equal(cues.length,5);
 assert.ok(cues.every(c=>c==='warning'));audio.dispose();
});
