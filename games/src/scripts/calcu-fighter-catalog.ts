import {fighterApi,fighterTime,type FighterLevel,type FighterPeriod} from '../lib/calcu-fighter-api';
import {fighterCopy} from '../lib/calcu-fighter-copy';
import {createStableResults} from '../lib/stable-results';
import type {Language} from '../lib/i18n';
for(const root of document.querySelectorAll<HTMLElement>('[data-fighter-catalog]')){
 const lang=root.dataset.lang as Language,c=fighterCopy[lang],api=fighterApi(root.dataset.apiBase),get=(s:string)=>root.querySelector<HTMLElement>(s)!;
 const content=get('[data-cf-content]'),status=get('[data-cf-status]'),list=get('[data-cf-list]'),empty=get('[data-fighter-empty]'),stable=createStableResults(get('[data-cf-results]'),content);
 let view='recent',level:FighterLevel='easy',period:FighterPeriod='today',request=0;
 async function refresh(){
  const id=++request,wait=stable.begin(),recent=view==='recent';
  root.querySelectorAll<HTMLButtonElement>('[data-cf-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.cfView===view)));
  root.querySelectorAll<HTMLButtonElement>('[data-cf-level]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.cfLevel===level)));
  root.querySelectorAll<HTMLButtonElement>('[data-cf-period]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.cfPeriod===period)));
  get('[data-cf-controls]').hidden=recent;root.querySelector('h4')!.textContent=recent?c.latest:c.best;
  const outcome=(recent?api.recent():api.list(level,period)).then(entries=>({entries}),()=>({error:true as const}));const [result]=await Promise.all([outcome,wait]);if(id!==request)return;
  list.replaceChildren();list.hidden=true;empty.hidden=true;status.textContent='';
  if('error' in result)status.textContent=c.unavailable;
  else{
   const entries=result.entries.slice(0,10);empty.hidden=!!entries.length;list.hidden=!entries.length;
   for(const entry of entries){const row=document.createElement('li'),rank=document.createElement('b'),info=document.createElement('span'),score=document.createElement('strong');rank.textContent=String(entry.rank);info.textContent=c[entry.difficulty??level];const time=document.createElement('small');time.textContent=entry.publishedAt?new Intl.DateTimeFormat(lang,{dateStyle:'short',timeStyle:'short'}).format(new Date(entry.publishedAt)):fighterTime(entry.responseMs,lang);info.append(time);score.textContent=entry.correct+' / 10';row.append(rank,info,score);list.append(row);}
  }stable.finish();
 }
 root.querySelectorAll<HTMLButtonElement>('[data-cf-view]').forEach(b=>b.addEventListener('click',()=>{view=b.dataset.cfView!;void refresh();}));
 root.querySelectorAll<HTMLButtonElement>('[data-cf-level]').forEach(b=>b.addEventListener('click',()=>{level=b.dataset.cfLevel as FighterLevel;void refresh();}));
 root.querySelectorAll<HTMLButtonElement>('[data-cf-period]').forEach(b=>b.addEventListener('click',()=>{period=b.dataset.cfPeriod as FighterPeriod;void refresh();}));
 void refresh();
}
