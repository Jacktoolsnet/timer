import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JackDokuAudio,DOKU_MUSIC_URL} from '../src/lib/jackdoku-audio.ts';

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
