import {hostname} from 'node:os';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import type {Database} from '../src/database.js';
import {indexNowConfig} from '../src/indexnow-config.js';
import {parseIndexNowManifest,contentHash,indexNowChanges,type IndexNowEntry} from '../src/indexnow-manifest.js';
import {indexNowRequest,type IndexNowResponse} from '../src/indexnow-http.js';
import {createIndexNowMonitor,retryAfterDate} from '../src/indexnow-monitor.js';
const config=indexNowConfig({NODE_ENV:'production',INDEXNOW_SERVER_HOSTNAME:hostname(),INDEXNOW_ENABLED:'true',INDEXNOW_PROJECTS:'company',INDEXNOW_CHECK_ON_START:'false'}),site=config.sites[0];
const url='https://'+site.host+'/de/';
const entry=(url:string,body:string):IndexNowEntry=>({url,hash:contentHash('content:'+body),htmlHash:contentHash(body)});
function fixture(){
 let owner:string|null=null,enabled=true;
 const rows=new Map<string,any>(),state:any={running:false};
 const query=async(sql:string,p:unknown[]=[])=>{
  let result:any[]=[];
  if(sql.startsWith('UPDATE jt_indexnow_monitor SET owner=')){
   if(!owner&&enabled){owner=String(p[0]);state.running=true;state.reason=p[1];result=[{id:true}];}
  }else if(sql.startsWith('SELECT 1 FROM jt_indexnow_monitor'))result=owner===p[0]?[{id:true}]:[];
  else if(sql.startsWith('SELECT * FROM jt_indexnow_sites'))result=rows.has(String(p[0]))?[rows.get(String(p[0]))]:[];
  else if(sql.startsWith('INSERT INTO jt_indexnow_sites')){
   if(owner===p[5])rows.set(String(p[0]),{host:p[0],acknowledged:p[1]?JSON.parse(String(p[1])):null,latest:JSON.parse(String(p[2])),last_notified_at:p[3]?new Date().toISOString():rows.get(String(p[0]))?.last_notified_at||null,retry_after:p[4]});
  }else if(sql.startsWith('UPDATE jt_indexnow_monitor SET last_finished_at=')){owner=null;state.running=false;state.last_error=p[1]||null;}
  else if(sql.startsWith('SELECT host,latest'))result=[...rows.values()];
  else if(sql.includes('FROM jt_indexnow_monitor'))result=[{...state,owner}];
  else throw Error('Unexpected SQL: '+sql);
  return {rows:result,rowCount:result.length};
 };
 let entries=[entry(url,'original')],response=200,keyStatus=200,keyBody=site.key,manifestStatus=200,rawOverride:string|undefined,removedStatus=404,requests=0;
 let malformed=false,robots='';
 const posts:any[]=[];
 const request=async(target:URL,options:any):Promise<IndexNowResponse>=>{
  requests++;
  if(options.method==='POST'){posts.push(JSON.parse(options.body));return {status:response,body:'',retryAfter:'3600'};}
  if(target.pathname==='/indexnow-manifest.json')return {status:manifestStatus,body:malformed?'{}':JSON.stringify({version:1,host:site.host,entries})};
  if(target.pathname.endsWith('.txt'))return {status:keyStatus,body:keyBody};
  const found=entries.find(e=>e.url===target.href);
  const body=target.href===url?(entries[0]?.hash===entry(url,'original').hash?'original':'changed'):'new';
  return {status:found?200:removedStatus,body:rawOverride??body,robots};
 };
 const db={query} as unknown as Database;
 const monitor=()=>createIndexNowMonitor(config,db,{request});
 return {db,monitor,rows,posts,state,request,setRobots:(v:string)=>robots=v,setEntries:(value:IndexNowEntry[])=>entries=value,setResponse:(v:number)=>response=v,setManifest:(v:number)=>manifestStatus=v,setKey:(v:string)=>keyBody=v,setMalformed:()=>malformed=true,setRaw:(v:string|undefined)=>rawOverride=v,setRemoved:(v:number)=>removedStatus=v,setLocked:()=>enabled=false,requests:()=>requests};
}

test('configuration validates fixed host selections, schedule and timezone; local development is inert',()=>{
 assert.equal(indexNowConfig({}).enabled,false);assert.equal(indexNowConfig({NODE_ENV:'production'}).enabled,false);
 assert.equal(indexNowConfig({}).sites.length,13);
 for(const env of [{INDEXNOW_PROJECTS:'unknown'},{INDEXNOW_PROJECTS:'company,company'},{INDEXNOW_PROJECTS:''},{INDEXNOW_CRON:'bad'},{INDEXNOW_TIMEZONE:'bad'},{INDEXNOW_ENABLED:'yes'}])assert.throws(()=>indexNowConfig(env));
 const keys=indexNowConfig({}).sites.map(s=>s.key);assert.equal(new Set(keys).size,keys.length);
 for(const s of indexNowConfig({}).sites)assert.equal(readFileSync(new URL('../../'+s.directory+'/public/'+s.key+'.txt',import.meta.url),'utf8').trim(),s.key);
});
test('manifest validation rejects aliases, foreign hosts, duplicates, admin/API, query strings and malformed hashes',()=>{
 const good=entry(url,'test');
 const manifest=(entries:unknown[],host=site.host)=>JSON.stringify({version:1,host,entries});
 assert.deepEqual(parseIndexNowManifest(manifest([good]),site.host),[good]);
 for(const bad of [{...good,url:'https://foreign.test/'},{...good,url:url+'?secret=1'},{...good,url:url+'#fragment'},{...good,url:'https://jacktools.net/admin/'},{...good,url:'https://jacktools.net/api/'},{...good,hash:'invalid'},{...good,url:'http://jacktools.net/de/'}])assert.throws(()=>parseIndexNowManifest(manifest([bad]),site.host));
 assert.throws(()=>parseIndexNowManifest(manifest([good,good]),site.host));assert.throws(()=>parseIndexNowManifest(manifest([]),site.host));
 assert.deepEqual(indexNowChanges({[url]:'old','https://jacktools.net/old/':'old'},[good]),[{url,kind:'updated'},{url:'https://jacktools.net/old/',kind:'removed'}]);
});
test('first run only establishes baseline; restart and unchanged checks never resubmit; 202 acknowledges changes',async()=>{
 const f=fixture();await f.monitor().run();assert.equal(f.posts.length,0);assert.equal(f.rows.get(site.host).latest.status,'baseline');
 await f.monitor().run();assert.equal(f.posts.length,0);assert.equal(f.rows.get(site.host).latest.status,'unchanged');
 f.setEntries([entry(url,'changed'),entry('https://jacktools.net/new/','new')]);f.setResponse(202);
 await f.monitor().run();assert.equal(f.posts.length,1);assert.equal(f.posts[0].host,site.host);assert.equal(f.posts[0].key,site.key);
 assert.equal(f.rows.get(site.host).latest.status,'sent');assert.equal(f.rows.get(site.host).latest.changes.length,2);
 await f.monitor().run();assert.equal(f.posts.length,1);assert.equal(f.rows.get(site.host).latest.changes.length,0);assert.ok(f.rows.get(site.host).last_notified_at);
});
test('incomplete deployment is not acknowledged; later checks retry the same content',async()=>{
 const f=fixture();await f.monitor().run();f.setEntries([entry(url,'changed')]);f.setRaw('old HTML');
 await f.monitor().run();assert.equal(f.posts.length,0);assert.equal(f.rows.get(site.host).latest.error,'deployment_incomplete');assert.equal(f.rows.get(site.host).latest.pending,1);
 f.setRaw(undefined);await f.monitor().run();assert.equal(f.posts.length,1);assert.equal(f.rows.get(site.host).latest.pending,0);
});
test('missing or malformed manifests and key mismatches never look like deleted URLs',async()=>{
 const f=fixture();await f.monitor().run();const baseline=f.rows.get(site.host).acknowledged;
 f.setManifest(404);await f.monitor().run();assert.equal(f.rows.get(site.host).latest.error,'manifest_unavailable');assert.deepEqual(f.rows.get(site.host).acknowledged,baseline);
 f.setManifest(200);f.setMalformed();await f.monitor().run();assert.equal(f.rows.get(site.host).latest.error,'invalid_manifest');assert.equal(f.posts.length,0);
 const g=fixture();g.setKey('wrong');await g.monitor().run();assert.equal(g.rows.get(site.host).acknowledged,null);assert.equal(g.rows.get(site.host).latest.error,'key_unavailable');
});
test('removals require actual 404/410, not redirects, a partial unzip or a server error',async()=>{
 const f=fixture();await f.monitor().run();f.setEntries([entry('https://jacktools.net/new/','new')]);f.setRemoved(503);
 await f.monitor().run();assert.equal(f.rows.get(site.host).latest.status,'partial');assert.equal(f.rows.get(site.host).latest.pending,1);assert.ok(f.rows.get(site.host).acknowledged[url]);
 f.setRemoved(410);await f.monitor().run();assert.equal(f.rows.get(site.host).latest.changes[0].kind,'removed');assert.ok(!f.rows.get(site.host).acknowledged[url]);
});
test('rate limits keep changes pending across restarts and respect Retry-After',async()=>{
 const f=fixture();await f.monitor().run();f.setEntries([entry(url,'changed')]);f.setResponse(429);await f.monitor().run();
 assert.equal(f.rows.get(site.host).latest.error,'rate_limited');assert.equal(f.rows.get(site.host).latest.pending,1);
 const requests=f.requests();await f.monitor().run();assert.equal(f.requests(),requests);assert.equal(f.rows.get(site.host).latest.status,'deferred');assert.equal(f.rows.get(site.host).latest.pending,1);
 f.rows.get(site.host).retry_after=null;f.setResponse(200);await f.monitor().run();assert.equal(f.rows.get(site.host).latest.pending,0);
 const now=Date.now();assert.equal(Date.parse(retryAfterDate('3600',now)),now+3600000);assert.equal(Date.parse(retryAfterDate(new Date(now+7200000).toUTCString(),now)),Math.floor((now+7200000)/1000)*1000);
});
test('bounded batches acknowledge only accepted URLs and process remaining changes next time',async()=>{
 const f=fixture();await f.monitor().run();f.setEntries([entry(url,'original'),...Array.from({length:53},(_,i)=>entry('https://jacktools.net/new-'+i+'/','new'))]);await f.monitor().run();
 assert.equal(f.posts[0].urlList.length,50);assert.equal(f.rows.get(site.host).latest.pending,3);
 await f.monitor().run();assert.equal(f.posts[1].urlList.length,3);assert.equal(f.rows.get(site.host).latest.pending,0);
});
test('disabled/busy/shutdown monitors cannot start a second worker',async()=>{
 const f=fixture();f.setLocked();await assert.rejects(f.monitor().run(),/indexnow_busy/);
 const disabled=createIndexNowMonitor({...config,enabled:false},f.db);await assert.rejects(disabled.run(),/indexnow_disabled/);
 const stopped=f.monitor();await stopped.close();await assert.rejects(stopped.run(),/indexnow_disabled/);
});
test('HTTP transport rejects plaintext, credential URLs, nonstandard ports and private hosts without external requests',async()=>{
 const signal=new AbortController().signal;
 for(const url of ['http://example.test/','https://user:pass@example.test/','https://example.test:8443/','https://example.test/#secret','https://127.0.0.1/'])await assert.rejects(indexNowRequest(new URL(url),{signal}));
});

test('admin endpoints require a session, unchanged password and CSRF; the manual button never accepts caller URLs',async()=>{
 const {createApp}=await import('../src/app.js');const {loadConfig}=await import('../src/config.js');const {digest}=await import('../src/security.js');
 const c=loadConfig({ROOT_USERNAME:'root',ROOT_PASSWORD:'test-only-root-password',SESSION_SECRET:'test-only-session-secret-longer-than-32-characters',INDEXNOW_ENABLED:'false'});
 const raw='a'.repeat(64),origin=c.origins[0];let forced=false,launches=0;
 const db={query:async(sql:string)=>({rows:sql.includes('SELECT u.*')?[{id:'10000000-0000-4000-8000-000000000001',role:'admin',active:true,must_change_password:forced}]:[],rowCount:sql.includes('SELECT u.*')?1:0})} as unknown as Database;
 const monitor={overview:async()=>({sites:[]}),launch:async()=>{launches++;}} as unknown as ReturnType<typeof createIndexNowMonitor>;
 const app=await createApp(c,db,undefined,monitor);const server=app.listen(0,'127.0.0.1');await new Promise<void>(r=>server.once('listening',r));
 const address=server.address();assert.ok(address&&typeof address!=='string');const base='http://127.0.0.1:'+address.port+'/api/v1/admin/indexnow';
 const headers={'Origin':origin,'Cookie':'jt_admin_dev='+raw,'Content-Type':'application/json','X-CSRF-Token':digest(c.secret,'csrf:'+raw)};
 try{
  assert.equal((await fetch(base)).status,401);
  assert.equal((await fetch(base,{headers})).status,200);
  assert.equal((await fetch(base+'/check',{method:'POST',headers:{...headers,'X-CSRF-Token':'wrong'},body:'{}'})).status,403);
  assert.equal((await fetch(base+'/check',{method:'POST',headers:{...headers,Origin:'https://evil.test'},body:'{}'})).status,403);
  forced=true;assert.equal((await fetch(base,{headers})).status,403);assert.equal((await fetch(base+'/check',{method:'POST',headers,body:'{}'})).status,403);
  forced=false;assert.equal((await fetch(base+'/check',{method:'POST',headers,body:'{"url":"https://evil.test/"}'})).status,400);
  assert.equal(launches,0);assert.equal((await fetch(base+'/check',{method:'POST',headers,body:'{}'})).status,202);assert.equal(launches,1);
 }finally{await new Promise<void>(r=>server.close(()=>r()));}
});

test('HTTPS transport pins public DNS/family/SNI host, bounds bodies and never follows redirects (mock transport)',async()=>{
 const {EventEmitter}=await import('node:events');
 const signal=new AbortController().signal;let calls=0;
 function transport(status=200,body='response',maxBytes=100){
  const send=((target:URL,options:any,onResponse:any)=>{
   calls++;assert.equal(target.hostname,'public.example.test');assert.equal(options.family,4);assert.equal(options.headers['Accept-Encoding'],'identity');
   options.lookup(target.hostname,{},(error:unknown,address:string,family:number)=>{assert.equal(error,null);assert.equal(address,'8.8.8.8');assert.equal(family,4);});
   const req=new EventEmitter() as any;
   req.end=()=>queueMicrotask(()=>{
    const response=new EventEmitter() as any;response.statusCode=status;response.headers={'retry-after':'120','x-robots-tag':'noindex'};response.destroy=()=>{};
    onResponse(response);response.emit('data',Buffer.from(body));response.emit('end');
   });return req;
  }) as any;
  return indexNowRequest(new URL('https://public.example.test/path'),{signal,maxBytes},{resolve:async()=>[{address:'8.8.8.8',family:4}],send});
 }
 assert.deepEqual(await transport(),{status:200,body:'response',retryAfter:'120',robots:'noindex'});
 assert.equal((await transport(301)).status,301);assert.equal(calls,2);
 await assert.rejects(transport(200,'too big',2),/response_too_large/);
 await assert.rejects(indexNowRequest(new URL('https://public.example.test/'),{signal},{resolve:async()=>[{address:'8.8.8.8',family:4},{address:'127.0.0.1',family:4}],send:()=>{throw Error('must not connect');}}),/private_address/);
});

test('hosting noindex headers block notification even when the live HTML hash matches',async()=>{
 const f=fixture();await f.monitor().run();f.setEntries([entry(url,'changed')]);f.setRobots('bingbot: noindex');await f.monitor().run();
 assert.equal(f.posts.length,0);assert.equal(f.rows.get(site.host).latest.pending,1);
 f.setRobots('');await f.monitor().run();assert.equal(f.posts.length,1);
});
test('database lease prevents overlapping workers across independent backend instances',async()=>{
 const f=fixture();let release!:()=>void;const gate=new Promise<void>(r=>release=r);
 const worker=createIndexNowMonitor(config,f.db,{request:async(...args)=>{if(args[0].pathname==='/indexnow-manifest.json')await gate;return f.request(args[0],args[1]);}});
 const running=worker.run();await Promise.resolve();
 try{await assert.rejects(f.monitor().run(),/indexnow_busy/);}finally{release();await running;await worker.close();}
 assert.equal(f.rows.get(site.host).latest.status,'baseline');
});

test('server-only authorization is fail-closed even when production flags/configuration are copied to a laptop',async()=>{
 const authorized={NODE_ENV:'production',INDEXNOW_ENABLED:'true',INDEXNOW_SERVER_HOSTNAME:'real-production-host',PUBLIC_BASE_URL:'https://backend.jacktools.net'};
 assert.equal(indexNowConfig(authorized,'real-production-host').enabled,true);
 const denied=[
  indexNowConfig(authorized,'my-laptop'),
  indexNowConfig({...authorized,NODE_ENV:'development'},'real-production-host'),
  indexNowConfig({...authorized,NODE_ENV:'test'},'real-production-host'),
  indexNowConfig({...authorized,INDEXNOW_ENABLED:'false'},'real-production-host'),
  indexNowConfig({...authorized,INDEXNOW_ENABLED:undefined},'real-production-host'),
  indexNowConfig({...authorized,INDEXNOW_SERVER_HOSTNAME:undefined},'real-production-host'),
  indexNowConfig({...authorized,PUBLIC_BASE_URL:'http://localhost:4340'},'real-production-host'),
  indexNowConfig({...authorized,PUBLIC_BASE_URL:'https://backend-staging.jacktools.net'},'real-production-host'),
 ];
 for(const c of denied){
  assert.equal(c.enabled,false);let calls=0;
  const db={query:async()=>{calls++;throw Error('must not touch database');}} as unknown as Database;
  const monitor=createIndexNowMonitor(c,db,{request:async()=>{calls++;throw Error('must not send requests');}});
  monitor.startScheduler();await assert.rejects(monitor.run(),/indexnow_disabled/);await assert.rejects(monitor.launch(),/indexnow_disabled/);await monitor.close();assert.equal(calls,0);
 }
 assert.throws(()=>indexNowConfig({...authorized,INDEXNOW_SERVER_HOSTNAME:'bad/host'},'real-production-host'));
 const {localDatabaseEnvironment}=await import('../src/local-config.js');
 const local=localDatabaseEnvironment({DB_USER:'test',DB_NAME:'local_test',DB_PASSWORD:'local-test-password',INDEXNOW_ENABLED:'true',INDEXNOW_SERVER_HOSTNAME:'real-production-host'});
 assert.equal(local.INDEXNOW_ENABLED,'false');assert.equal(local.INDEXNOW_SERVER_HOSTNAME,'');
});
