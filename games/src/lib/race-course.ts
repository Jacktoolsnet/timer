import {gripSpeed,corneringSpeed,STEERING_CURVATURE} from './race-handling.ts';
/** Seeded endless itinerary. Each shuffled bag contains all ten regions once. */
export const REGION_LENGTH=1200,TRANSITION=160;
export const BIOMES=['neon','city','mountains','tunnel','coast','desert','forest','harbor','canyon','energy'] as const;
export type Biome=typeof BIOMES[number];
export const BIOME_STYLE:Record<Biome,{near:string;far:string;edge:string;horizon:string;zenith:string;sun:string;fog:string}> = {
 neon:{near:'#e61bb4',far:'#00cce9',edge:'#00c3ef',horizon:'#241035',zenith:'#020617',sun:'#ff249f',fog:'#241736'},
 city:{near:'#a65cff',far:'#24dfff',edge:'#a978ff',horizon:'#191332',zenith:'#030718',sun:'#e737c6',fog:'#1c1937'},
 mountains:{near:'#80bbeb',far:'#c0e9ff',edge:'#81dfff',horizon:'#263d59',zenith:'#071124',sun:'#b7e4ff',fog:'#26364c'},
 tunnel:{near:'#335d91',far:'#437cbd',edge:'#ffac52',horizon:'#111c30',zenith:'#020611',sun:'#73dfff',fog:'#142132'},
 coast:{near:'#ec7cac',far:'#27d5d9',edge:'#39eeec',horizon:'#245574',zenith:'#08152f',sun:'#ff9a91',fog:'#254c69'},
 desert:{near:'#ee7b38',far:'#ffbf59',edge:'#ffc46c',horizon:'#69334e',zenith:'#21132e',sun:'#ffac3c',fog:'#553044'},
 forest:{near:'#23c297',far:'#80e78a',edge:'#63efb2',horizon:'#153d37',zenith:'#041720',sun:'#b6eb87',fog:'#183a38'},
 canyon:{near:'#ce46ff',far:'#35dcff',edge:'#e171ff',horizon:'#29143e',zenith:'#030617',sun:'#ff53bb',fog:'#261b40'},
 energy:{near:'#29e8bd',far:'#8e70ff',edge:'#67ffe1',horizon:'#123a3c',zenith:'#031121',sun:'#be8aff',fog:'#18323b'},
 harbor:{near:'#ff9a45',far:'#32badf',edge:'#ffb65e',horizon:'#243747',zenith:'#071021',sun:'#ee854b',fog:'#263545'},
};
const cache=new Map<string,Biome[]>();
function shuffled(seed:number,cycle:number){
 let rng=(seed^Math.imul(cycle+1,0x9e3779b9))>>>0;
 const values:Biome[]=[...BIOMES];
 for(let i=values.length-1;i>0;i--){rng=(Math.imul(rng,1664525)+1013904223)>>>0;const j=rng%(i+1);[values[i],values[j]]=[values[j],values[i]];}
 const hard=values.filter(v=>['city','mountains','forest','harbor','canyon'].includes(v)),rest=values.filter(v=>!hard.includes(v));
 return hard.flatMap((v,i)=>[v,rest[i]]);
}
function bag(seed:number,cycle:number){
 const key=seed+':'+cycle;let values=cache.get(key);
 if(!values){
  values=shuffled(seed,cycle);
  const previous=cycle===0?'neon':shuffled(seed,cycle-1)[BIOMES.length-1];
  if(values[0]===previous)[values[0],values[1]]=[values[1],values[0]];
  if(cache.size>=32)cache.delete(cache.keys().next().value!);
  cache.set(key,values);
 }
 return values;
}
export function biomeAt(distance:number,seed=8417):Biome{
 const region=Math.max(0,Math.floor(distance/REGION_LENGTH));
 if(!region)return 'neon';
 const index=region-1;return bag(seed,Math.floor(index/BIOMES.length))[index%BIOMES.length];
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
  canyon:[42,2.4,8,4],energy:[38,2.8,6,6],city:[30,3,2,2],mountains:[52,4,30,15],tunnel:[13,2,3,4],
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
/** Bank is measured in render cross-section space: positive raises the left
 * (outside of a right turn). The sin⁴ envelope flattens every region boundary. */
export function roadBank(s:number,seed=8417){
 const biome=biomeAt(s,seed);if(biome!=='canyon'&&biome!=='energy')return 0;
 const t=(s/REGION_LENGTH-Math.floor(s/REGION_LENGTH)),envelope=Math.sin(Math.PI*t)**4;
 return (biome==='canyon'?24:21)*Math.PI/180*envelope*Math.tanh(roadCurvature(s,seed)/.0024);
}
export function endlessCornerSpeed(curvature:number,bank=0){
 if(Math.abs(bank)<1e-8)return corneringSpeed(curvature);
 const grip=(18+Math.sign(curvature)*9.81*Math.sin(bank))/Math.cos(bank);
 const gain=Math.abs(curvature)/(STEERING_CURVATURE*.9),steering=gain<=1?Infinity:180/3.6*Math.max(0,1-Math.sqrt((gain-1)/4));
 return Math.min(steering,Math.sqrt(Math.max(0,grip)*.9/Math.max(1e-10,Math.abs(curvature))));
}
export function endlessGripYaw(requested:number,speed:number,bank=0){
 if(speed<=0)return 0;
 const bias=9.81*Math.sin(bank),cos=Math.cos(bank);
 return Math.max((-18+bias)/(cos*speed),Math.min((18+bias)/(cos*speed),requested));
}
export function cornerSpeed(s:number,seed=8417){
 return Math.min(350/3.6,...[0,25,55].map(a=>{const bank=roadBank(s+a,seed),curve=roadCurvature(s+a,seed);return Math.abs(bank)<1e-8?gripSpeed(curve):endlessCornerSpeed(curve,bank);} ));
}
/** Surface point in renderer coordinates. q is render-right, opposite player offset. */
export function endlessSurface(s:number,q=0,height=0,seed=8417){
 const p=roadAt(s,seed),bank=roadBank(s,seed),cos=Math.cos(bank),sin=Math.sin(bank);
 return {x:-p.x+q*cos-height*sin,y:p.y+q*sin+height*cos,z:s};
}

/** Shared spatial frame for future elevation/banking elements in both modes. */
export function endlessRoadFrame(distance:number,seed=8417){const p=roadAt(distance,seed);return {...p,z:distance,heading:roadHeading(distance,seed),curvature:roadCurvature(distance,seed),bank:-roadBank(distance,seed)};}
