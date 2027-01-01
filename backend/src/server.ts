import {createIndexNowMonitor,type IndexNowMonitor} from './indexnow-monitor.js';
import {createCertificateMonitor,type CertificateMonitor} from './certificate-monitor.js';
import {loadEnvironment,loadConfig} from './config.js';
import {Database,databaseErrorHint} from './database.js';
import {initializeDatabase} from './initialize-database.js';
import {createApp} from './app.js';
loadEnvironment();
let db:Database|undefined,certificates:CertificateMonitor|undefined,indexnow:IndexNowMonitor|undefined;
try{
 const config=loadConfig(process.env);db=new Database(config);
 console.log(JSON.stringify({event:'startup_phase',phase:'database_initialization'}));
 await initializeDatabase(db,config);
 console.log(JSON.stringify({event:'database_initialized'}));
 certificates=createCertificateMonitor(config.certificates,db);
 console.log(JSON.stringify({event:'startup_phase',phase:'http_application'}));
 indexnow=createIndexNowMonitor(config.indexnow,db);
 const app=await createApp(config,db,certificates,indexnow);
 const server=app.listen(config.port,config.host,()=>console.log(JSON.stringify({event:'listening',host:config.host,port:config.port})));
 server.on('error',()=>{console.error('HTTP listener failed');void indexnow?.close().finally(()=>certificates?.close()).finally(()=>db?.close()).finally(()=>process.exit(1));});
 certificates.startScheduler();indexnow.startScheduler();
 const cleanup=setInterval(()=>{
  void db!.query("DELETE FROM jt_tv_sessions WHERE expires_at<=now() OR (state IN ('waiting','pending') AND pair_expires_at<=now())").catch(()=>{});
  void db!.query('DELETE FROM jt_admin_sessions WHERE expires_at<=now() OR last_seen_at<now()-($1*interval \'1 second\')',[config.sessionIdle]).catch(()=>{});
  void db!.query('DELETE FROM jt_rate_limits WHERE expires_at<=now()').catch(()=>{});
  void db!.query("DELETE FROM jt_audit_events WHERE created_at<now()-interval '90 days'").catch(()=>{});
 },60000);cleanup.unref();
 let stopping=false;
 const shutdown=()=>{
  if(stopping)return;stopping=true;clearInterval(cleanup);
  const force=setTimeout(()=>process.exit(1),10000);force.unref();
  server.close(()=>{void indexnow!.close().finally(()=>certificates!.close()).finally(()=>db!.close()).finally(()=>{clearTimeout(force);process.exit(0);});});
 };
 process.on('SIGTERM',shutdown);process.on('SIGINT',shutdown);
}catch(error){
 // Configuration errors contain variable names only, never supplied values/connection URLs.
 console.error(JSON.stringify({event:'startup_failed',message:databaseErrorHint(error)||(error instanceof Error&&/^(Invalid|Set |Run |Pending)/.test(error.message)?error.message:'Check database connection, schema and root configuration')}));
 await indexnow?.close();await certificates?.close();await db?.close();
 // Passenger keeps stdin open: exitCode alone leaves failed starts hanging.
 process.exit(1);
}
