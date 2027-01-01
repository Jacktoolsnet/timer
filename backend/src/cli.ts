import {createIndexNowMonitor,type IndexNowMonitor} from './indexnow-monitor.js';
import {ApiError} from './http.js';
import {createCertificateMonitor,type CertificateMonitor} from './certificate-monitor.js';
import {loadEnvironment,loadConfig} from './config.js';
import {Database,databaseErrorHint} from './database.js';
import {migrate,requireSchema} from './migrate.js';
import {bootstrapRoot} from './bootstrap.js';
loadEnvironment();
const action=process.argv[2];
let db:Database|undefined,certificates:CertificateMonitor|undefined,indexnow:IndexNowMonitor|undefined;
try{
 if(!['migrate','root:reset','certificates:check','indexnow:check'].includes(action))throw new Error('Unknown command');
 if(action==='root:reset'&&!process.argv.includes('--confirm'))throw new Error('Root reset requires --confirm (revokes all root sessions)');
 const config=loadConfig(process.env);db=new Database(config);
 if(action==='migrate')await migrate(db);
 else if(action==='root:reset'){await requireSchema(db);await bootstrapRoot(db,config,true);}
 else if(action==='indexnow:check'){
  if(!config.indexnow.enabled)throw new ApiError(409,'indexnow_disabled');
  await requireSchema(db);indexnow=createIndexNowMonitor(config.indexnow,db);await indexnow.run('manual');
  const result=await indexnow.overview();console.log(JSON.stringify({sites:result.sites.map(s=>({host:s.host,latest:s.latest})),error:result.monitor.lastError}));
  if(result.monitor.lastError)process.exitCode=1;
 }
 else{
  await requireSchema(db);certificates=createCertificateMonitor(config.certificates,db);await certificates.run('cli');
  const overview=await certificates.overview();console.log(JSON.stringify({summary:overview.summary,mailError:overview.monitor.lastMailError}));
  if(overview.monitor.lastMailError==='mail_failed')process.exitCode=1;
 }
 console.log(`${action}: complete`);
}catch(error){
 const monitorErrors:Record<string,string>={indexnow_disabled:'IndexNow is disabled: production mode, production backend URL, INDEXNOW_ENABLED=true and the matching INDEXNOW_SERVER_HOSTNAME are required',indexnow_busy:'An IndexNow check is running or was started less than a minute ago',certificates_disabled:'Certificate monitor is disabled; set CERT_MONITOR_ENABLED=true',certificates_no_targets:'Certificate monitor has no configured domains',certificates_running:'Certificate check is already running; try again later',certificates_limited:'Certificate check was started less than one minute ago'};
 console.error(error instanceof ApiError&&monitorErrors[error.code]||databaseErrorHint(error)||(error instanceof Error&&/^(Invalid|Set |Root|Unknown|Run |Pending)/.test(error.message)?error.message:'Command failed; check database connection and migration state'));process.exitCode=1;}
finally{await indexnow?.close();await certificates?.close();await db?.close();}
