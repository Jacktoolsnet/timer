export const VISIT_IDLE_MS=30*60*1000;
export const ACTIVITY_WRITE_MS=60*1000;
export const SUPPORT_STEP=100;
export type VisitState={version:1;disabled:false;year:number;visits:number;lastActivity:number;shown:number};
export type SupportState=VisitState|{version:1;disabled:true};
export const freshSupportState=(now:number):VisitState=>({version:1,disabled:false,year:new Date(now).getFullYear(),visits:0,lastActivity:0,shown:0});

/** Invalid or future-dated data never inherits a milestone. */
export function readSupportState(raw:string|null,now:number):SupportState{
 try{
  const s=JSON.parse(raw||'null');
  if(s?.version===1&&s.disabled===true)return {version:1,disabled:true};
  if(s?.version===1&&s.disabled===false&&s.year===new Date(now).getFullYear()
   &&Number.isSafeInteger(s.visits)&&s.visits>=0&&Number.isSafeInteger(s.shown)&&s.shown>=0
   &&s.shown%SUPPORT_STEP===0&&s.shown<=s.visits&&Number.isFinite(s.lastActivity)
   &&s.lastActivity>0&&s.lastActivity<=now)return s;
 }catch{/* Treat corrupt storage like a fresh, uncounted browser. */}
 return freshSupportState(now);
}
export function visitActivity(state:SupportState,now:number):SupportState{
 if(state.disabled)return state;
 const next=state.year===new Date(now).getFullYear()&&state.lastActivity<=now?{...state}:freshSupportState(now);
 if(!next.lastActivity||now-next.lastActivity>=VISIT_IDLE_MS)next.visits=Math.min(Number.MAX_SAFE_INTEGER,next.visits+1);
 next.lastActivity=now;return next;
}
export function pendingSupportMilestone(state:SupportState):number{
 if(state.disabled)return 0;
 const latest=Math.floor(state.visits/SUPPORT_STEP)*SUPPORT_STEP;
 return latest>state.shown?latest:0;
}
