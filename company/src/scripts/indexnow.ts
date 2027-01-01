import type {indexNowText} from '../lib/indexnow-text';
type Copy=typeof indexNowText.en;
type Change={url:string;kind:keyof Copy['kinds']};
type Latest={status:keyof Copy['statuses'];checkedAt:string;detected:number;pending:number;changes:Change[];error?:string;httpStatus?:number};
type Overview={configuration:{enabled:boolean;cron:string|null;timezone:string};monitor:{running:boolean;lastStartedAt:string|null;lastFinishedAt:string|null;reason:'manual'|'cron'|'startup'|null;lastError:string|null;nextRunAt:string|null};sites:{host:string;project:string;latest:Latest|null;lastNotifiedAt:string|null;retryAfter:string|null}[]};
export function createIndexNowAdmin(options:{api:<T>(path:string,method?:string,body?:unknown)=>Promise<T>;perform:(work:()=>Promise<void>)=>Promise<void>;status:(text:string,error?:boolean)=>void;failure:(error:unknown)=>string}){
 const $=(id:string)=>document.getElementById(id)!;
 const panel=$('admin-indexnow-panel'),t=JSON.parse(panel.dataset.text!) as Copy;
 let data:Overview|undefined,timer:number|undefined,generation=0;
 const date=(v:string|null)=>v?new Intl.DateTimeFormat(document.documentElement.lang,{dateStyle:'medium',timeStyle:'short'}).format(new Date(v)):'—';
 const error=(v:string)=>t.errors[v as keyof Copy['errors']]||t.errors.request_failed;
 function definition(dl:HTMLElement,label:string,value:string){const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=label;dd.textContent=value;dl.append(dt,dd);}
 function refreshButtons(){($('indexnow-check') as HTMLButtonElement).disabled=!data?.configuration.enabled||!!data?.monitor.running;}
 function render(value:Overview){
  data=value;$('indexnow-disabled').hidden=value.configuration.enabled;$('indexnow-running').hidden=!value.monitor.running;
  const summary=$('indexnow-summary');summary.replaceChildren();
  definition(summary,t.configuration,(value.configuration.cron||t.external)+' · '+value.configuration.timezone);
  definition(summary,t.lastCheck,date(value.monitor.lastFinishedAt));definition(summary,t.nextCheck,date(value.monitor.nextRunAt));
  if(value.monitor.reason)definition(summary,t.reason,t[value.monitor.reason]);
  if(value.monitor.lastError)definition(summary,t.status,error(value.monitor.lastError));
  const sites=$('indexnow-sites');const expanded=new Set([...sites.querySelectorAll<HTMLDetailsElement>('.indexnow-site[open]')].map(card=>card.dataset.host));sites.replaceChildren();
  for(const site of value.sites){
   const card=document.createElement('details');card.className='admin-card indexnow-site';card.dataset.host=site.host;card.open=expanded.has(site.host);
   const siteHeading=document.createElement('summary');siteHeading.className='indexnow-site-heading';
   const heading=document.createElement('h3');heading.textContent=site.host;
   const state=document.createElement('p');state.className='indexnow-result';state.dataset.status=site.latest?.status||'unchecked';state.textContent=site.latest?t.statuses[site.latest.status]:t.never;
   const dl=document.createElement('dl');dl.className='indexnow-definitions';
   definition(dl,t.lastCheck,date(site.latest?.checkedAt||null));definition(dl,t.lastNotification,date(site.lastNotifiedAt));
   if(site.latest){definition(dl,t.detected,String(site.latest.detected));definition(dl,t.pending,String(site.latest.pending));}
   if(site.latest?.httpStatus)definition(dl,t.http,String(site.latest.httpStatus));
   if(site.retryAfter)definition(dl,t.retry,date(site.retryAfter));
   if(site.latest?.error)definition(dl,t.status,error(site.latest.error));
   siteHeading.append(heading,state);card.append(siteHeading,dl);
   if(site.latest?.changes.length){
    const details=document.createElement('details'),caption=document.createElement('summary');caption.textContent=t.reported+' ('+site.latest.changes.length+')';
    const list=document.createElement('ul');list.className='indexnow-urls';
    for(const change of site.latest.changes){const row=document.createElement('li');row.textContent=t.kinds[change.kind]+' · '+change.url;list.append(row);}
    details.append(caption,list);card.append(details);
   }else{const empty=document.createElement('p');empty.className='admin-hint';empty.textContent=t.empty;card.append(empty);}
   sites.append(card);
  }
  refreshButtons();
 }
 async function load(){
  window.clearTimeout(timer);if(panel.hidden)return;const epoch=++generation;
  const value=await options.api<Overview>('admin/indexnow');if(epoch!==generation||panel.hidden)return;
  render(value);
  if(value.monitor.running)timer=window.setTimeout(()=>void load().catch(e=>{if(!panel.hidden)options.status(options.failure(e),true);}),2000);
 }
 $('indexnow-check').addEventListener('click',()=>void options.perform(async()=>{await options.api('admin/indexnow/check','POST',{});options.status(t.started);await load();}));
 $('indexnow-refresh').addEventListener('click',()=>void options.perform(load));
 window.addEventListener('pagehide',()=>{generation++;window.clearTimeout(timer);});
 return {load,refreshButtons,reset(){generation++;window.clearTimeout(timer);data=undefined;panel.hidden=true;$('indexnow-sites').replaceChildren();$('indexnow-summary').replaceChildren();}};
}
