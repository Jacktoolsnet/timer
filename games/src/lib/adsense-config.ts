/** Same publisher/display unit as the shared Tool banner. Production is live
 * by default; local dev never contacts Google. Explicit false is an off switch. */
export const ADSENSE_CLIENT='ca-pub-5182500947872057';
export const DEFAULT_ADSENSE_SLOT='4560273012';
type Env={[key:string]:unknown;PUBLIC_ADSENSE_ENABLED?:string;PUBLIC_ADSENSE_SLOT?:string;PUBLIC_RANK_ADSENSE_ENABLED?:string;PUBLIC_RANK_ADSENSE_SLOT?:string};
export function adsensePlacement(env:Env,production:boolean,rank=false){
 const flag=rank?env.PUBLIC_RANK_ADSENSE_ENABLED:env.PUBLIC_ADSENSE_ENABLED;
 const slot=(rank?env.PUBLIC_RANK_ADSENSE_SLOT:env.PUBLIC_ADSENSE_SLOT)??DEFAULT_ADSENSE_SLOT;
 return {enabled:production&&flag!=='false'&&/^\d+$/.test(slot),slot};
}
