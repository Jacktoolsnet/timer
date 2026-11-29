import {test} from 'node:test';
import assert from 'node:assert/strict';
import {MAX_SPEED} from '../src/lib/race-engine.ts';
import {RaceAudio,electricMotor,MOTOR_PARTIALS,CHECKPOINT_CHIME,BOOST_WHOOSH} from '../src/lib/race-audio.ts';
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

test('audio channel defaults are configurable without creating an AudioContext on page load',()=>{
 const selected=new RaceAudio({sound:true,music:true});
 assert.deepEqual(selected.channels,{sound:true,music:true});
 const muted=new RaceAudio();assert.deepEqual(muted.channels,{sound:false,music:false});
 selected.dispose();muted.dispose();
});
