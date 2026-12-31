import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JackDokuAudio,DOKU_MUSIC_URL} from '../src/lib/jackdoku-audio.ts';
import {DOKU_MUSIC_TRACKS,dokuMusicForBackground} from '../src/lib/jackdoku-music.ts';
import {DOKU_BACKGROUNDS} from '../src/lib/jackdoku-backgrounds.ts';

class Param {
 value=0;
 cancelScheduledValues(){}
 setValueAtTime(value:number){this.value=value;}
 setTargetAtTime(value:number){this.value=value;}
 linearRampToValueAtTime(value:number){this.value=value;}
 exponentialRampToValueAtTime(value:number){this.value=value;}
}
class Gain {gain=new Param();disconnected=false;connect(){}disconnect(){this.disconnected=true;}}
class Voice {
 frequency=new Param();type='';buffer:any=null;loop=false;onended:(()=>void)|null=null;
 starts:number[][]=[];stops:number[]=[];disconnected=false;ended=false;
 readonly ctx:Context;
 constructor(ctx:Context){this.ctx=ctx;}
 connect(){}disconnect(){this.disconnected=true;}
 start(...args:number[]){this.starts.push(args);}
 stop(when=this.ctx.currentTime){this.stops.push(when);if(when<=this.ctx.currentTime)this.finish();}
 finish(){if(!this.ended){this.ended=true;this.onended?.();}}
}
class Context {
 currentTime=0;state='running';destination={};sources:Voice[]=[];oscillators:Voice[]=[];gains:Gain[]=[];
 createGain(){const gain=new Gain();this.gains.push(gain);return gain;}
 createBufferSource(){const source=new Voice(this);this.sources.push(source);return source;}
 createOscillator(){const voice=new Voice(this);this.oscillators.push(voice);return voice;}
 async resume(){this.state='running';}
 async suspend(){this.state='suspended';}
 async close(){this.state='closed';}
 async decodeAudioData(){return {duration:87};}
 advance(seconds:number){this.currentTime+=seconds;for(const voice of [...this.sources,...this.oscillators])if(voice.stops.some(t=>t<=this.currentTime))voice.finish();}
}
const flush=()=>new Promise<void>(resolve=>setImmediate(resolve));
function fixture(t:any,fetcher?:typeof fetch){
 const contexts:Context[]=[],requests:string[]=[];
 const descriptor=Object.getOwnPropertyDescriptor(globalThis,'AudioContext');
 Object.defineProperty(globalThis,'AudioContext',{configurable:true,value:class extends Context {constructor(){super();contexts.push(this);}}});
 t.after(()=>{if(descriptor)Object.defineProperty(globalThis,'AudioContext',descriptor);else delete (globalThis as any).AudioContext;});
 t.mock.method(globalThis,'fetch',fetcher??(async(input:any)=>{requests.push(String(input));return new Response(new Uint8Array([1,2,3]));}));
 const create=(channels?:{sound:boolean;music:boolean})=>{const audio=new JackDokuAudio(channels);t.after(()=>audio.dispose());return audio;};
 return {contexts,requests,create};
}

test('JackDoku audio never creates a context or downloads music on page load or when fully muted',async t=>{
 const f=fixture(t),audio=f.create();assert.deepEqual(audio.channels,{sound:true,music:true});
 audio.setActive(false);assert.equal(f.contexts.length,0);assert.equal(f.requests.length,0);
 audio.setChannels({sound:false,music:false});audio.setActive(true);await audio.cue('place');await flush();
 assert.equal(f.contexts.length,0);assert.equal(f.requests.length,0);
});

test('effects work independently of music, stay bounded and disconnect when paused or muted',async t=>{
 const f=fixture(t),audio=f.create({sound:true,music:false});audio.setActive(true);await audio.cue('place',3);
 assert.equal(f.requests.length,0);assert.equal(f.contexts.length,1);
 const ctx=f.contexts[0];assert.equal(ctx.oscillators.length,2);
 for(let i=0;i<30;i++){ctx.currentTime+=.04;await audio.cue('place',i%9+1);}
 assert.ok(ctx.oscillators.filter(v=>!v.disconnected).length<=16);
 audio.setActive(false);assert.ok(ctx.oscillators.every(v=>v.disconnected));
 const count=ctx.oscillators.length;audio.setChannels({sound:false,music:false});await audio.cue('win');assert.equal(ctx.oscillators.length,count);
});

test('selection has a short distinct cue, repeats on another tap and stays silent when sound is off',async t=>{
 const f=fixture(t),audio=f.create({sound:true,music:false});audio.setActive(true);await audio.cue('select');
 const ctx=f.contexts[0],voice=ctx.oscillators[0];
 assert.equal(ctx.oscillators.length,1);assert.equal(voice.frequency.value,640);
 assert.ok(voice.stops[0]>=.08&&voice.stops[0]<.15);assert.equal(f.requests.length,0);
 // A slow/resuming audio clock must not swallow a distinct confirmed tap.
 await audio.cue('select');assert.equal(ctx.oscillators.length,2);
 audio.setChannels({sound:false,music:false});ctx.advance(.1);await audio.cue('select');assert.equal(ctx.oscillators.length,2);
});

test('music downloads once, loops, pauses and resumes at its former position independently of effects',async t=>{
 const f=fixture(t),audio=f.create({sound:false,music:true});audio.setActive(true);await flush();
 assert.deepEqual(f.requests,[DOKU_MUSIC_URL]);const ctx=f.contexts[0];assert.equal(ctx.sources.length,1);assert.equal(ctx.sources[0].loop,true);
 ctx.advance(4.5);audio.setActive(false);assert.equal(ctx.sources[0].stops.length,1);ctx.advance(.2);
 audio.setActive(true);await flush();assert.equal(ctx.sources.length,2);assert.equal(ctx.sources[1].starts[0][1],4.5);
 await audio.cue('place');assert.equal(ctx.oscillators.length,0);
 audio.setChannels({sound:true,music:false});ctx.advance(.2);await audio.cue('note');assert.equal(ctx.oscillators.length,1);assert.equal(f.requests.length,1);
});

test('a late music download cannot start after pause and is reused upon resuming',async t=>{
 let resolve!:(response:Response)=>void;
 const f=fixture(t,(()=>new Promise<Response>(r=>resolve=r)) as typeof fetch),audio=f.create();
 audio.setActive(true);await flush();audio.setActive(false);resolve(new Response(new Uint8Array([1])));await flush();
 assert.equal(f.contexts[0].sources.length,0);audio.setActive(true);await flush();assert.equal(f.contexts[0].sources.length,1);
});

test('failed music, denied autoplay and missing Web Audio never throw or block effects/gameplay',async t=>{
 const f=fixture(t,(async()=>{throw new Error('Offline');}) as typeof fetch),audio=f.create();
 audio.setActive(true);await flush();await audio.cue('hint');assert.equal(f.contexts[0].sources.length,0);assert.equal(f.contexts[0].oscillators.length,2);
 const denied=f.create();Object.defineProperty(globalThis,'AudioContext',{configurable:true,value:class extends Context {state='suspended';async resume(){throw new Error('Autoplay denied');}}});
 assert.equal(await denied.unlock(),false);await denied.cue('win');
 const missing=f.create();Object.defineProperty(globalThis,'AudioContext',{configurable:true,value:undefined});assert.equal(await missing.unlock(),false);await missing.cue('select');
});

test('disposing aborts a pending music fetch, closes the context and cannot create any late source',async t=>{
 let signal:AbortSignal|undefined,resolve!:(response:Response)=>void;
 const f=fixture(t,((_input:any,init:any)=>{signal=init.signal;return new Promise<Response>(r=>resolve=r);}) as typeof fetch),audio=f.create();
 audio.setActive(true);await flush();audio.dispose();assert.equal(signal!.aborted,true);assert.equal(f.contexts[0].state,'closed');
 resolve(new Response(new Uint8Array([1])));await flush();audio.setActive(true);await audio.cue('win');assert.equal(f.contexts[0].sources.length,0);assert.equal(f.contexts[0].oscillators.length,0);
});

test('the original music is a small same-origin MP3 asset, not a remote player or a WAV download',()=>{
 assert.equal(DOKU_MUSIC_URL,'/audio/jackdoku-calm.mp3');
 const bytes=readFileSync(new URL('../public/audio/jackdoku-calm.mp3',import.meta.url));
 assert.ok(bytes.length>10000&&bytes.length<2_000_000);assert.equal(bytes.subarray(0,3).toString(),'ID3');
});

test('all twelve backgrounds have a distinct local music asset and none draws from the complete catalogue',()=>{
 assert.deepEqual(DOKU_MUSIC_TRACKS.map(t=>t.id),DOKU_BACKGROUNDS.map(b=>b.id));
 assert.equal(new Set(DOKU_MUSIC_TRACKS.map(t=>t.url)).size,12);
 for(const [index,track] of DOKU_MUSIC_TRACKS.entries()){
  assert.equal(dokuMusicForBackground(track.id,()=>{throw new Error('Named backgrounds are not random');}),track);
  assert.equal(dokuMusicForBackground('none',()=>(index+.5)/12),track);
  const bytes=readFileSync(new URL('../public'+track.url,import.meta.url));assert.ok(bytes.length>10000&&bytes.length<2_000_000);assert.equal(bytes.subarray(0,3).toString(),'ID3');
 }
 assert.equal(dokuMusicForBackground('none',()=>NaN),DOKU_MUSIC_TRACKS[0]);
 assert.equal(dokuMusicForBackground('none',()=>1),DOKU_MUSIC_TRACKS.at(-1));
});

test('a background selects only its matching track; pauses, motion and sound switches never reroll it',async t=>{
 const f=fixture(t),audio=f.create();audio.setBackground('bamboo');assert.equal(f.contexts.length,0);assert.equal(f.requests.length,0);
 audio.beginGame('bamboo');audio.setActive(true);await flush();assert.deepEqual(f.requests,['/audio/jackdoku/bamboo.mp3']);
 const ctx=f.contexts[0];ctx.advance(6);audio.setActive(false);ctx.advance(.2);audio.setBackground('bamboo');audio.setActive(true);await flush();
 assert.equal(audio.musicTrack,'bamboo');assert.equal(ctx.sources.at(-1)!.starts[0][1],6);assert.equal(f.requests.length,1);
 audio.setChannels({sound:false,music:true});await flush();assert.equal(audio.musicTrack,'bamboo');assert.equal(f.requests.length,1);
 audio.setBackground('rain-window');await flush();assert.equal(audio.musicTrack,'rain-window');assert.equal(f.requests.length,2);assert.equal(ctx.sources.at(-1)!.starts[0][1],0);
});

test('without an image each new game chooses randomly, while continuing the same game keeps the track and offset',async t=>{
 const f=fixture(t),audio=f.create();let random=.01;t.mock.method(Math,'random',()=>random);
 audio.beginGame('none');audio.setActive(true);await flush();assert.equal(audio.musicTrack,'zen-garden');
 const ctx=f.contexts[0];ctx.advance(5);audio.setActive(false);ctx.advance(.2);random=.99;audio.setActive(true);await flush();assert.equal(audio.musicTrack,'zen-garden');assert.equal(ctx.sources.at(-1)!.starts[0][1],5);
 audio.beginGame('none');await flush();assert.equal(audio.musicTrack,'firefly-meadow');assert.equal(ctx.sources.at(-1)!.starts[0][1],0);
 audio.setActive(false);random=.26;audio.beginGame('none');assert.equal(audio.musicTrack,'alpine-lake');assert.equal(f.requests.length,2);audio.setActive(true);await flush();assert.equal(f.requests.length,3);
});

test('switching backgrounds aborts the old request and a late old response cannot overwrite the selected track',async t=>{
 let finishOld!:(response:Response)=>void;const requests:{url:string;signal:AbortSignal}[]=[];
 const f=fixture(t,(async(url:any,init:any)=>{requests.push({url:String(url),signal:init.signal});if(String(url).includes('bamboo'))return new Promise<Response>(resolve=>finishOld=resolve);return new Response(new Uint8Array([9]));}) as typeof fetch),audio=f.create();
 audio.setBackground('bamboo');audio.setActive(true);await flush();audio.setBackground('clouds');await flush();
 assert.equal(requests[0].signal.aborted,true);assert.equal(audio.musicTrack,'clouds');assert.equal(f.contexts[0].sources.length,1);
 finishOld(new Response(new Uint8Array([1])));await flush();assert.equal(f.contexts[0].sources.length,1);assert.equal(audio.musicTrack,'clouds');
 audio.setActive(false);audio.setBackground('dunes');assert.equal(requests.length,2);audio.setActive(true);await flush();assert.equal(requests.length,3);
});

test('a decoder already processing the previous theme cannot install its stale buffer after a switch',async t=>{
 let finishOld!:(buffer:{duration:number})=>void,decodes=0;
 t.mock.method(Context.prototype,'decodeAudioData',()=>++decodes===1?new Promise<{duration:number}>(resolve=>finishOld=resolve):Promise.resolve({duration:57}));
 const f=fixture(t),audio=f.create();audio.setBackground('bamboo');audio.setActive(true);await flush();assert.equal(decodes,1);
 audio.setBackground('clouds');await flush();assert.equal(decodes,2);assert.equal(f.contexts[0].sources.length,1);assert.equal(f.contexts[0].sources[0].buffer.duration,57);
 finishOld({duration:60});await flush();assert.equal(f.contexts[0].sources.length,1);
 audio.setActive(false);f.contexts[0].advance(.2);audio.setActive(true);await flush();assert.equal(f.contexts[0].sources.at(-1)!.buffer.duration,57);
});

test('theme download failure falls back to the original once; muted games never download a theme',async t=>{
 const requests:string[]=[];const f=fixture(t,(async(url:any)=>{requests.push(String(url));return new Response(new Uint8Array([1]),{status:String(url)===DOKU_MUSIC_URL?200:404});}) as typeof fetch),audio=f.create({sound:false,music:false});
 audio.beginGame('starlight');audio.setActive(true);await flush();assert.equal(requests.length,0);audio.setChannels({sound:false,music:true});await flush();
 assert.deepEqual(requests,['/audio/jackdoku/starlight.mp3',DOKU_MUSIC_URL]);assert.equal(f.contexts[0].sources.length,1);
});

test('rapid theme switches keep fading sources bounded, and muting/disposal disconnects every source gain',async t=>{
 const f=fixture(t),audio=f.create();audio.setActive(true);await flush();
 for(const track of DOKU_MUSIC_TRACKS){audio.setBackground(track.id);await flush();assert.ok(f.contexts[0].sources.filter(source=>!source.disconnected).length<=3);}
 const ctx=f.contexts[0];audio.setChannels({sound:false,music:false});ctx.advance(1);assert.ok(ctx.sources.every(source=>source.disconnected));audio.dispose();assert.ok(ctx.gains.every(gain=>gain.disconnected));
});
