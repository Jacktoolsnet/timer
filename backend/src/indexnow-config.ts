import cron from 'node-cron';
import sites from './indexnow-sites.json' with {type:'json'};
import type {Env} from './config.js';
export type IndexNowSite=typeof sites[number];
export function indexNowConfig(env:Env){
 const invalid=(name:string):never=>{throw new Error('Invalid configuration: '+name);};
 const bool=(name:string,fallback:boolean)=>env[name]===undefined||env[name]===''?fallback:['true','false'].includes(env[name]!)?env[name]==='true':invalid(name);
 const schedule=env.INDEXNOW_CRON||'20 3 * * *',timezone=env.INDEXNOW_TIMEZONE||'Europe/Berlin';
 if(schedule.length>100||!cron.validate(schedule))invalid('INDEXNOW_CRON');
 try{new Intl.DateTimeFormat('en',{timeZone:timezone});}catch{invalid('INDEXNOW_TIMEZONE');}
 const projects=env.INDEXNOW_PROJECTS?.split(',').map(p=>p.trim());
 if(projects&&(!projects.length||new Set(projects).size!==projects.length||projects.some(p=>!sites.some(s=>s.project===p))))invalid('INDEXNOW_PROJECTS');
 return {enabled:bool('INDEXNOW_ENABLED',env.NODE_ENV==='production'),scheduler:bool('INDEXNOW_SCHEDULER_ENABLED',true),checkOnStart:bool('INDEXNOW_CHECK_ON_START',true),schedule,timezone,sites:sites.filter(s=>!projects||projects.includes(s.project))};
}
export type IndexNowConfig=ReturnType<typeof indexNowConfig>;
