import {gripSpeed} from './race-handling.ts';
/** Seeded endless itinerary. Each shuffled bag contains all eight regions once. */
export const REGION_LENGTH=1200,TRANSITION=160;
export const BIOMES=['neon','city','mountains','tunnel','coast','desert','forest','harbor'] as const;
export type Biome=typeof BIOMES[number];
export const BIOME_STYLE:Record<Biome,{near:string;far:string;edge:string;horizon:string;zenith:string;sun:string;fog:string}> = {
 neon:{near:'#e61bb4',far:'#00cce9',edge:'#00c3ef',horizon:'#241035',zenith:'#020617',sun:'#ff249f',fog:'#241736'},
 city:{near:'#a65cff',far:'#24dfff',edge:'#a978ff',horizon:'#191332',zenith:'#030718',sun:'#e737c6',fog:'#1c1937'},
 mountains:{near:'#80bbeb',far:'#c0e9ff',edge:'#81dfff',horizon:'#263d59',zenith:'#071124',sun:'#b7e4ff',fog:'#26364c'},
 tunnel:{near:'#335d91',far:'#437cbd',edge:'#ffac52',horizon:'#111c30',zenith:'#020611',sun:'#73dfff',fog:'#142132'},
 coast:{near:'#ec7cac',far:'#27d5d9',edge:'#39eeec',horizon:'#245574',zenith:'#08152f',sun:'#ff9a91',fog:'#254c69'},
 desert:{near:'#ee7b38',far:'#ffbf59',edge:'#ffc46c',horizon:'#69334e',zenith:'#21132e',sun:'#ffac3c',fog:'#553044'},
 forest:{near:'#23c297',far:'#80e78a',edge:'#63efb2',horizon:'#153d37',zenith:'#041720',sun:'#b6eb87',fog:'#183a38'},
 harbor:{near:'#ff9a45',far:'#32badf',edge:'#ffb65e',horizon:'#243747',zenith:'#071021',sun:'#ee854b',fog:'#263545'},
};
const cache=new Map<string,Biome[]>();
function shuffled(seed:number,cycle:number){
 let rng=(seed^Math.imul(cycle+1,0x9e3779b9))>>>0;
 const values:Biome[]=[...BIOMES];
 for(let i=7;i>0;i--){rng=(Math.imul(rng,1664525)+1013904223)>>>0;const j=rng%(i+1);[values[i],values[j]]=[values[j],values[i]];}
 const hard=values.filter(v=>['city','mountains','forest','harbor'].includes(v)),rest=values.filter(v=>!hard.includes(v));
 return hard.flatMap((v,i)=>[v,rest[i]]);
}
function bag(seed:number,cycle:number){
 const key=seed+':'+cycle;let values=cache.get(key);
 if(!values){
  values=shuffled(seed,cycle);
  const previous=cycle===0?'neon':shuffled(seed,cycle-1)[7];
  if(values[0]===previous)[values[0],values[1]]=[values[1],values[0]];
  if(cache.size>=32)cache.delete(cache.keys().next().value!);
  cache.set(key,values);
 }
 return values;
}
export function biomeAt(distance:number,seed=8417):Biome{
 const region=Math.max(0,Math.floor(distance/REGION_LENGTH));
 if(!region)return 'neon';
 const index=region-1;return bag(seed,Math.floor(index/8))[index%8];
}
const smooth=(t:number)=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
export function biomeBlend(distance:number,seed=8417):{biome:Biome;weight:number}[]{
 const index=Math.floor(Math.max(0,distance)/REGION_LENGTH),local=distance-index*REGION_LENGTH,current=biomeAt(distance,seed);
 if(index>0&&local<TRANSITION){
  const t=smooth((local+TRANSITION)/(2*TRANSITION));
  return [{biome:biomeAt(index*REGION_LENGTH-1,seed),weight:1-t},{biome:current,weight:t}];
 }
 if(local>REGION_LENGTH-TRANSITION){
  const t=smooth((local-REGION_LENGTH+TRANSITION)/(2*TRANSITION));
  return [{biome:current,weight:1-t},{biome:biomeAt((index+1)*REGION_LENGTH,seed),weight:t}];
 }
 return [{biome:current,weight:1}];
}
const settings:Record<Exclude<Biome,'neon'>,[amplitude:number,turns:number,height:number,rise:number]> = {
  city:[30,3,2,2],mountains:[52,4,30,15],tunnel:[13,2,3,4],
  coast:[46,1.6,5,2],desert:[12,1,2,6],forest:[34,3.2,4,9],harbor:[22,2.4,1,1],
 };

/** The old opening road remains familiar. Other chunks share position, slope
 * and curvature at their joins (sin^4 envelope), without accumulated drift.
 */
export function roadAt(s:number,seed=8417){
 const x=32*Math.sin(s/230)+16*Math.sin(s/103),y=4*Math.sin(s/145)+1.5*Math.sin(s/67);
 const biome=biomeAt(s,seed);if(biome==='neon'||s<0)return {x,y};
 const t=(s-Math.floor(s/REGION_LENGTH)*REGION_LENGTH)/REGION_LENGTH,w=Math.sin(Math.PI*t)**4;
 const [amplitude,turns,height,rise]=settings[biome];
 const localX=amplitude*Math.sin(t*Math.PI*turns),localY=height+rise*Math.sin(t*Math.PI*2);
 return {x:x+(localX-x)*w,y:y+(localY-y)*w};
}
export function roadHeading(s:number,seed=8417){return Math.atan((roadAt(s+.5,seed).x-roadAt(s-.5,seed).x));}
export function roadBend(s:number,seed=8417){
 return (roadAt(s+1,seed).x-2*roadAt(s,seed).x+roadAt(s-1,seed).x);
}
/** Curvature per travelled metre, rather than per forward-axis metre. */
export function roadCurvature(s:number,seed=8417){
 return roadBend(s,seed)*Math.cos(roadHeading(s,seed))**3;
}
/** Same tyre budget as player steering, with correction reserve and short preview.
 * Advisory only for the player; AI uses it to respect hairpins.
 */
export function cornerSpeed(s:number,seed=8417){
 const bend=Math.max(...[0,25,55].map(a=>Math.abs(roadCurvature(s+a,seed))));
 return Math.min(350/3.6,gripSpeed(bend));
}

/** Shared spatial frame for future elevation/banking elements in both modes. */
export function endlessRoadFrame(distance:number,seed=8417){const p=roadAt(distance,seed);return {...p,z:distance,heading:roadHeading(distance,seed),curvature:roadCurvature(distance,seed),bank:0};}
