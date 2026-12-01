/** Six original compositions in the shared A-minor / C-major palette. */
export const MUSIC_BPM=128,SIXTEENTH=60/MUSIC_BPM/4,TRACK_STEPS=32*16,TRANSITION_STEPS=4*16;
export const SOUNDTRACKS=[
 {id:'starting-grid',title:'Starting Grid',roots:[45,41,48,43],lead:[76,79,81,79,76,72,74,76,79,76,74,72,71,74,76,79],bass:[0,3,6,8,10,14],arp:[12,19,24,19,15,19,24,26],voice:'sawtooth',cutoff:1900,level:1,energy:1},
 {id:'neon-skyline',title:'Neon Skyline',roots:[48,43,45,41],lead:[84,83,79,76,79,83,81,79,76,74,72,76,79,81,83,79],bass:[0,2,5,8,11,14],arp:[24,19,16,19,28,24,19,16],voice:'triangle',cutoff:3400,level:1.05,energy:1},
 {id:'midnight-current',title:'Midnight Current',roots:[45,40,41,43],lead:[69,76,74,71,72,69,67,71,64,67,71,74,72,71,67,64],bass:[0,6,8,14],arp:[12,19,15,22,12,24,19,15],voice:'sine',cutoff:1600,level:.95,energy:.72},
 {id:'high-voltage',title:'High Voltage',roots:[45,43,41,43],lead:[81,76,79,81,84,83,79,76,74,79,83,81,79,76,74,72],bass:[0,2,3,6,8,10,11,14],arp:[12,24,19,27,24,19,31,24],voice:'sawtooth',cutoff:2600,level:.95,energy:1.15},
 {id:'coastal-lights',title:'Coastal Lights',roots:[41,48,43,45],lead:[72,76,79,76,74,72,69,67,69,72,76,79,81,79,76,72],bass:[0,5,8,13],arp:[12,16,19,24,28,24,19,16],voice:'triangle',cutoff:2400,level:1,energy:.78},
 {id:'final-circuit',title:'Final Circuit',roots:[48,43,41,45],lead:[79,84,83,79,81,84,83,81,76,79,81,84,83,79,76,81],bass:[0,3,4,8,10,12,14],arp:[12,19,24,28,24,19,16,19],voice:'square',cutoff:1500,level:.85,energy:1.05},
] as const;
export type TrackIndex=0|1|2|3|4|5;
const MINOR=new Set([0,2,3,5,7,8,10]);
/** All arpeggio offsets are snapped into the common key, preserving chord thirds. */
function diatonic(note:number){while(!MINOR.has(((note-45)%12+12)%12))note--;return note;}
export function scoreStep(step:number,index:TrackIndex=0,bridge=false){
 const track=SOUNDTRACKS[index],bar=Math.floor(step/16)%16,beat=step%16,root=bridge?45:track.roots[Math.floor(bar/2)%4];
 const original=index===0;
 return {bar,beat,root,kick:beat%4===0,snare:beat===4||beat===12,
  hat:track.energy<.8?beat%4===2:beat%2===0||bar%4===3,
  bass:(track.bass as readonly number[]).includes(beat)?root-12:null,
  arp:beat%2===0?(original&&!bridge?root+[12,19,24,19,root===45?15:16,19,24,26][beat/2]:diatonic(root+track.arp[beat/2])):null,
  lead:bar>=8&&beat%2===0?track.lead[((bar-8)*8+beat/2)%track.lead.length]:null};
}
const preferences:Record<string,readonly TrackIndex[]>={neon:[0,5],city:[1,3],canyon:[1,3],mountains:[2,5],tunnel:[2,3],coast:[4],desert:[3,4],forest:[2,4],energy:[3,1],harbor:[2,1],circuit:[5,3,1]};
/** Selection only at a 32-bar boundary. Every bag visits all six tracks once;
 * landscape is a preference among the unplayed tracks, never an interruption. */
export class MusicSequence{
 current:TrackIndex=0;previous:TrackIndex|null=null;position=0;
 private remaining:TrackIndex[]=[1,2,3,4,5];private rng:number;
 constructor(seed=0x5a17){this.rng=seed>>>0;}
 advance(landscape:string){
  this.position++;
  if(this.position===TRANSITION_STEPS)this.previous=null;
  if(this.position<TRACK_STEPS)return;
  if(!this.remaining.length)this.remaining=[0,1,2,3,4,5];
  const preferred=preferences[landscape]??preferences.neon;
  let candidates=this.remaining.filter(t=>t!==this.current&&preferred.includes(t));
  if(!candidates.length)candidates=this.remaining.filter(t=>t!==this.current);
  this.rng=(Math.imul(this.rng,1664525)+1013904223)>>>0;
  const next=candidates[this.rng%candidates.length];this.remaining=this.remaining.filter(t=>t!==next);
  this.previous=this.current;this.current=next;this.position=0;
 }
 get mix(){return this.previous===null?1:Math.min(1,this.position/TRANSITION_STEPS);}
}
