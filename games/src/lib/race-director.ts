import {biomeAt,biomeBlend} from './race-course.ts';
const hash=(n:number)=>{const v=Math.sin(n*73.19+41.7)*43871.35;return v-Math.floor(v);};
export function trafficPressure(distance:number,seed:number){
 const phase=((distance%2400)+2400)%2400,breather=Math.max(0,Math.sin(phase/2400*Math.PI*2));
 const growth=Math.min(1,Math.max(0,distance/14000));
 const habitat=biomeAt(distance,seed),relief=habitat==='mountains'?.2:habitat==='tunnel'?.12:0;
 return Math.max(.15,Math.min(.85,.35+growth*.45-breather*.22-relief));
}
export function weatherAt(distance:number,seed:number){
 let wet=0,mist=0;
 for(const p of biomeBlend(distance,seed)){
  const chance=hash(seed+['neon','city','mountains','tunnel','coast','desert','forest','harbor'].indexOf(p.biome)*37);
  const humid=['city','coast','forest','harbor'].includes(p.biome);
  wet+=p.weight*(humid&&chance>.38?.8:0);
  mist+=p.weight*(p.biome==='forest'?.0007:p.biome==='mountains'?.0003:0);
 }
 return {wet,mist};
}
