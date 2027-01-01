import {hostname} from 'node:os';
import cron from 'node-cron';
import sites from './indexnow-sites.json' with {type:'json'};
import type {Env} from './config.js';
export type IndexNowSite=typeof sites[number];
export function indexNowConfig(env:Env,runtimeHostname=hostname()){
 const invalid=(name:string):never=>{throw new Error('Invalid configuration: '+name);};
 const bool=(name:string,fallback:boolean)=>env[name]===undefined||env[name]===''?fallback:['true','false'].includes(env[name]!)?env[name]==='true':invalid(name);
 const schedule=env.INDEXNOW_CRON||'20 3 * * *',timezone=env.INDEXNOW_TIMEZONE||'Europe/Berlin';
 if(schedule.length>100||!cron.validate(schedule))invalid('INDEXNOW_CRON');
 try{new Intl.DateTimeFormat('en',{timeZone:timezone});}catch{invalid('INDEXNOW_TIMEZONE');}
 const projects=env.INDEXNOW_PROJECTS?.split(',').map(p=>p.trim());
 if(projects&&(!projects.length||new Set(projects).size!==projects.length||projects.some(p=>!sites.some(s=>s.project===p))))invalid('INDEXNOW_PROJECTS');
 // Fail closed: production mode alone is not authorization. Pin to the real
 // server so copying its .env onto a laptop still cannot enable notifications.
 const requested=bool('INDEXNOW_ENABLED',false);
 const serverHostname=(env.INDEXNOW_SERVER_HOSTNAME||'').trim().toLowerCase();
 if(serverHostname&&!/^[a-z0-9._-]{1,253}$/.test(serverHostname))invalid('INDEXNOW_SERVER_HOSTNAME');
 let productionBackend=false;
 try{productionBackend=new URL(env.PUBLIC_BASE_URL||'https://backend.jacktools.net').origin==='https://backend.jacktools.net';}catch{/* Disabled for invalid/local backend identities. */}
 const serverAuthorized=env.NODE_ENV==='production'&&productionBackend&&!!serverHostname&&serverHostname===runtimeHostname.toLowerCase();
 return {enabled:requested&&serverAuthorized,scheduler:bool('INDEXNOW_SCHEDULER_ENABLED',true),checkOnStart:bool('INDEXNOW_CHECK_ON_START',true),schedule,timezone,sites:sites.filter(s=>!projects||projects.includes(s.project))};
}
export type IndexNowConfig=ReturnType<typeof indexNowConfig>;
