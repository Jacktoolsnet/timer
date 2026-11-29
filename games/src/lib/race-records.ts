export const RECORDS_KEY='jacktools.neon-racer.records.v1';
export type Bests={distance:number;points:number;nearMisses:number;combo:number;maxSpeed:number;missions:number};
export const emptyBests=():Bests=>({distance:0,points:0,nearMisses:0,combo:1,maxSpeed:0,missions:0});
type Store=Pick<Storage,'getItem'|'setItem'|'removeItem'>;
function parse(raw:string|null){
 if(!raw||raw.length>=2048)return null;
 try{const data=JSON.parse(raw);if(data?.version!==1||data.enabled!==true||!data.best)return null;
  const best=emptyBests();for(const key of Object.keys(best) as (keyof Bests)[]){const v=data.best[key];if(typeof v!=='number'||!Number.isFinite(v)||v<0||v>1e12)return null;best[key]=v;}
  if(best.combo<1||best.combo>5||best.maxSpeed>1000)return null;
  return {best,runs:Number.isSafeInteger(data.runs)&&data.runs>=0?Math.min(1e9,data.runs):0};
 }catch{return null;}
}
/** Explicit, independent opt-in; no identifiers, route seed, dates or online upload. */
export function createRecords(storage:Store|null){
 let enabled=false,best=emptyBests(),runs=0,available=!!storage;
 function read(){try{return parse(storage?.getItem(RECORDS_KEY)??null);}catch{available=false;return null;}}
 const initial=read();if(initial){enabled=true;best=initial.best;runs=initial.runs;}
 function save(){try{storage!.setItem(RECORDS_KEY,JSON.stringify({version:1,enabled:true,best,runs}));available=true;return true;}catch{available=false;enabled=false;return false;}}
 return {
  get state(){return {enabled,best:{...best},runs,available};},
  enable(value:boolean){if(value){if(!storage){available=false;return false;}enabled=true;return save();}enabled=false;best=emptyBests();runs=0;try{storage?.removeItem(RECORDS_KEY);return true;}catch{available=false;return false;}},
  clear(){best=emptyBests();runs=0;if(!enabled)return true;if(!read()){enabled=false;return available;}return save();},
  finish(result:Bests){
   if(!enabled)return false;
   // Re-check live consent and merge other tabs before writing. Revocation must never be resurrected.
   const live=read();if(!live){enabled=false;best=emptyBests();runs=0;return false;}
   for(const key of Object.keys(best) as (keyof Bests)[]){best[key]=Math.max(best[key],live.best[key]);if(Number.isFinite(result[key])&&result[key]>=0)best[key]=Math.min(1e12,Math.max(best[key],result[key]));}
   best.combo=Math.max(1,Math.min(5,best.combo));best.maxSpeed=Math.min(1000,best.maxSpeed);runs=Math.max(runs,live.runs)+1;return save();
  },
  forget(){enabled=false;best=emptyBests();runs=0;},
 };
}
