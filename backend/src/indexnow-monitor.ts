import {randomUUID} from 'node:crypto';
import cron from 'node-cron';
import type {Database} from './database.js';
import type {IndexNowConfig,IndexNowSite} from './indexnow-config.js';
import {indexNowRequest} from './indexnow-http.js';
import {contentHash,parseIndexNowManifest,indexNowChanges,type IndexNowChange} from './indexnow-manifest.js';
import {ApiError} from './http.js';
const endpoint=new URL('https://api.indexnow.org/indexnow');
export type IndexNowLatest={status:'baseline'|'unchanged'|'sent'|'partial'|'error'|'deferred';checkedAt:string;detected:number;pending:number;changes:IndexNowChange[];error?:string;httpStatus?:number};
export function retryAfterDate(raw:string|undefined,now=Date.now()){
 const parsed=raw&&/^\d+$/.test(raw)?now+Number(raw)*1000:Date.parse(raw||'');
 return new Date(Math.min(now+7*86400000,Math.max(now+60000,Number.isFinite(parsed)?parsed:now+3600000))).toISOString();
}
export function createIndexNowMonitor(config:IndexNowConfig,db:Database,dependencies:{request?:typeof indexNowRequest}={}){
 const request=dependencies.request||indexNowRequest,shutdown=new AbortController();
 const pending=new Set<Promise<unknown>>();let task:ReturnType<typeof cron.schedule>|undefined,closing=false;
 const track=<T>(promise:Promise<T>)=>{pending.add(promise);void promise.finally(()=>pending.delete(promise)).catch(()=>{});return promise;};
 async function overview(){
  const rows=(await db.query('SELECT host,latest,last_notified_at,retry_after FROM jt_indexnow_sites')).rows;
  const state=(await db.query('SELECT *,lock_until>now() AS running FROM jt_indexnow_monitor WHERE id=true')).rows[0];
  return {configuration:{enabled:config.enabled,cron:config.scheduler?config.schedule:null,timezone:config.timezone},
   monitor:{running:!!state.running,lastStartedAt:state.last_started_at,lastFinishedAt:state.last_finished_at,reason:state.reason,lastError:state.last_error||(!state.running&&state.owner?'check_interrupted':null),nextRunAt:task?.getNextRun()?.toISOString()||null},
   sites:config.sites.map(site=>{const row=rows.find(r=>r.host===site.host);return {host:site.host,project:site.project,latest:row?.latest||null,lastNotifiedAt:row?.last_notified_at||null,retryAfter:row?.retry_after||null};})};
 }
 async function claim(reason:string){
  if(!config.enabled||closing)throw new ApiError(409,'indexnow_disabled');
  const owner=randomUUID();
  const row=await db.query(`UPDATE jt_indexnow_monitor SET owner=$1,lock_until=now()+interval '15 minutes',last_started_at=now(),last_error=NULL,reason=$2
   WHERE id=true AND (lock_until IS NULL OR lock_until<=now()) AND (last_started_at IS NULL OR last_started_at<=now()-interval '60 seconds') RETURNING id`,[owner,reason]);
  if(!row.rowCount)throw new ApiError(409,'indexnow_busy');
  return owner;
 }
 async function siteCheck(site:IndexNowSite,owner:string,signal:AbortSignal){
  const stored=(await db.query('SELECT * FROM jt_indexnow_sites WHERE host=$1',[site.host])).rows[0];
  let acknowledged:Record<string,string>|null=stored?.acknowledged??null;
  let retryAfter:string|null=stored?.retry_after?new Date(stored.retry_after).toISOString():null;
  const latest:IndexNowLatest={status:'error',checkedAt:new Date().toISOString(),detected:stored?.latest?.pending||0,pending:stored?.latest?.pending||0,changes:[]};
  let notified=false;
  const origin='https://'+site.host;
  const get=(path:string,maxBytes?:number)=>request(new URL(path,origin),{signal,maxBytes});
  try{
   if(retryAfter&&Date.parse(retryAfter)>Date.now()){latest.status='deferred';latest.error='retry_later';latest.pending=stored?.latest?.pending||0;latest.detected=stored?.latest?.detected||0;}
   else{
    retryAfter=null;
    const response=await get('/indexnow-manifest.json');
    if(response.status!==200)throw Error('manifest_unavailable');
    let entries;try{entries=parseIndexNowManifest(response.body,site.host);}catch{throw Error('invalid_manifest');}
    const key=await get('/'+site.key+'.txt',1024);
    if(key.status!==200||key.body.trim()!==site.key)throw Error('key_unavailable');
    const current=Object.fromEntries(entries.map(row=>[row.url,row.hash]));
    if(acknowledged===null){acknowledged=current;latest.status='baseline';}
    else{
     const changes=indexNowChanges(acknowledged,entries);latest.detected=changes.length;latest.pending=changes.length;
     if(!changes.length)latest.status='unchanged';
     else{
      // Bound work per host/run. Remaining URLs are detected again next day.
      const candidates=changes.slice(0,50),verified:IndexNowChange[]=[];let index=0;
      await Promise.all(Array.from({length:Math.min(4,candidates.length)},async()=>{
       while(index<candidates.length&&!signal.aborted){
        const change=candidates[index++];
        try{
         const live=await get(change.url);
         const valid=change.kind==='removed'?[404,410].includes(live.status):live.status===200&&!/(?:noindex|none)/i.test(live.robots||'')&&contentHash(live.body)===entries.find(e=>e.url===change.url)!.htmlHash;
         if(valid)verified.push(change);else latest.error='deployment_incomplete';
        }catch{latest.error='deployment_incomplete';}
       }
      }));
      if(signal.aborted)throw Error('check_interrupted');
      if(verified.length){
       // A stale/expired worker must never send or acknowledge a newer run.
       const lease=await db.query('SELECT 1 FROM jt_indexnow_monitor WHERE id=true AND owner=$1 AND lock_until>now()',[owner]);
       if(!lease.rowCount)throw Error('check_interrupted');
       const sent=await request(endpoint,{method:'POST',signal,body:JSON.stringify({host:site.host,key:site.key,keyLocation:origin+'/'+site.key+'.txt',urlList:verified.map(c=>c.url)}),maxBytes:65536});
       latest.httpStatus=sent.status;
       if(![200,202].includes(sent.status)){
        if([429,503].includes(sent.status))retryAfter=retryAfterDate(sent.retryAfter);
        throw Error(sent.status===429?'rate_limited':'submission_failed');
       }
       for(const change of verified){if(change.kind==='removed')delete acknowledged[change.url];else acknowledged[change.url]=current[change.url];}
       latest.changes=verified.sort((a,b)=>a.url.localeCompare(b.url));latest.pending-=verified.length;notified=true;
      }
      latest.status=latest.pending?(notified?'partial':'error'):'sent';
     }
    }
   }
  }catch(error){
   const code=error instanceof Error?error.message:'';
   latest.status=latest.changes.length?'partial':'error';
   latest.error=['manifest_unavailable','invalid_manifest','key_unavailable','deployment_incomplete','check_interrupted','rate_limited','submission_failed'].includes(code)?code:'request_failed';
  }
  // Only current state is kept; repeated successful runs do not accumulate a history.
  await db.query(`INSERT INTO jt_indexnow_sites(host,acknowledged,latest,last_notified_at,retry_after)
   SELECT $1,$2::jsonb,$3::jsonb,CASE WHEN $4::boolean THEN now() END,$5::timestamptz
   WHERE EXISTS(SELECT 1 FROM jt_indexnow_monitor WHERE id=true AND owner=$6 AND lock_until>now())
   ON CONFLICT(host) DO UPDATE SET acknowledged=EXCLUDED.acknowledged,latest=EXCLUDED.latest,
   last_notified_at=COALESCE(EXCLUDED.last_notified_at,jt_indexnow_sites.last_notified_at),retry_after=EXCLUDED.retry_after`,
   [site.host,acknowledged===null?null:JSON.stringify(acknowledged),JSON.stringify(latest),notified,retryAfter,owner]);
  return latest.status==='error'||latest.status==='partial';
 }
 async function execute(owner:string){
  // Total deadline is shorter than the DB lease. All network requests observe it.
  const signal=AbortSignal.any([shutdown.signal,AbortSignal.timeout(8*60000)]);
  try{
   let errors=false;
   for(const site of config.sites){if(signal.aborted)throw Error('check_interrupted');errors=await siteCheck(site,owner,signal)||errors;}
   await db.query('UPDATE jt_indexnow_monitor SET last_finished_at=now(),last_error=$2,owner=NULL,lock_until=NULL WHERE id=true AND owner=$1',[owner,errors?'site_errors':null]);
  }catch(error){
   await db.query("UPDATE jt_indexnow_monitor SET last_finished_at=now(),last_error='check_interrupted',owner=NULL,lock_until=NULL WHERE id=true AND owner=$1",[owner]);throw error;
  }
 }
 async function run(reason='manual'){const owner=await claim(reason);await track(execute(owner));}
 async function launch(reason='manual'){const owner=await claim(reason);void track(execute(owner)).catch(()=>console.error(JSON.stringify({event:'indexnow_check_failed'})));}
 function startScheduler(){
  if(task||!config.enabled||!config.scheduler)return;
  const scheduled=async(reason:string)=>{try{await run(reason);}catch(error){if(!(error instanceof ApiError&&error.code==='indexnow_busy'))console.error(JSON.stringify({event:'indexnow_check_failed'}));}};
  task=cron.schedule(config.schedule,()=>scheduled('cron'),{timezone:config.timezone,noOverlap:true});
  if(config.checkOnStart)void scheduled('startup');
 }
 async function close(){closing=true;shutdown.abort();await task?.destroy();await Promise.allSettled([...pending]);}
 return {overview,run,launch,startScheduler,close};
}
export type IndexNowMonitor=ReturnType<typeof createIndexNowMonitor>;
