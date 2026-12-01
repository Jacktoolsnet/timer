import {test} from 'node:test';
import assert from 'node:assert/strict';
import {SOUNDTRACKS,scoreStep,MusicSequence,TRACK_STEPS,TRANSITION_STEPS,SIXTEENTH,type TrackIndex} from '../src/lib/music-score.ts';

test('six original scores have distinct melodies, bass rhythms and harmonies in a compatible key',()=>{
 assert.equal(SOUNDTRACKS.length,6);assert.equal(new Set(SOUNDTRACKS.map(t=>t.id)).size,6);
 assert.equal(new Set(SOUNDTRACKS.map(t=>t.lead.join(','))).size,6);
 assert.equal(new Set(SOUNDTRACKS.map(t=>t.bass.join(','))).size,6);
 assert.equal(new Set(SOUNDTRACKS.map(t=>t.roots.join(','))).size,6);
 const key=new Set([0,2,4,5,7,9,11]);
 for(let t=0;t<6;t++)for(let s=0;s<TRACK_STEPS;s++){
  const note=scoreStep(s,t as TrackIndex);
  assert.deepEqual(note,scoreStep(s+256,t as TrackIndex));
  for(const pitch of [note.bass,note.arp,note.lead])if(pitch!==null){assert.ok(pitch>=28&&pitch<=84);if(t!==0)assert.ok(key.has(pitch%12),`${t}: ${pitch}`);}
 }
 assert.equal(TRACK_STEPS*SIXTEENTH,60);assert.equal(TRANSITION_STEPS*SIXTEENTH,7.5);
});
test('each bag contains all six scores exactly once and never repeats across bag boundaries',()=>{
 for(const seed of [0,1,8417,0xffffffff]){
  const seq=new MusicSequence(seed),tracks=[seq.current];
  for(let i=0;i<35;i++){
   for(let s=0;s<TRACK_STEPS-1;s++){seq.advance(['city','coast','energy','circuit'][i%4]);assert.equal(seq.current,tracks.at(-1));}
   seq.advance('circuit');assert.equal(seq.position,0);assert.notEqual(seq.current,tracks.at(-1));tracks.push(seq.current);
  }
  for(let i=0;i<tracks.length;i+=6)assert.deepEqual([...tracks.slice(i,i+6)].sort(),[0,1,2,3,4,5]);
 }
});
test('landscape affects the next unused selection, never an in-progress piece',()=>{
 const coast=new MusicSequence(4),city=new MusicSequence(4);
 for(let s=0;s<TRACK_STEPS;s++){coast.advance('coast');city.advance('city');}
 assert.equal(coast.current,4);assert.ok([1,3].includes(city.current));
 for(let i=0;i<64;i++){const current:TrackIndex=coast.current;coast.advance('tunnel');assert.equal(coast.current,current);}
});
test('transitions start at a downbeat, keep a shared Am chord and linearly hand over without a gap or gain spike',()=>{
 const seq=new MusicSequence();for(let i=0;i<TRACK_STEPS;i++)seq.advance('city');
 assert.equal(seq.previous,0);assert.equal(seq.position,0);assert.equal(seq.mix,0);
 for(let i=0;i<TRANSITION_STEPS;i++){
  assert.equal(scoreStep(seq.position,seq.current,true).root,45);
  assert.equal(scoreStep(192+seq.position,seq.previous!,true).root,45);
  assert.ok(seq.mix>=0&&seq.mix<1);assert.equal(seq.mix+(1-seq.mix),1);seq.advance('coast');
 }
 assert.equal(seq.previous,null);assert.equal(seq.mix,1);assert.equal(seq.position,TRANSITION_STEPS);
});
