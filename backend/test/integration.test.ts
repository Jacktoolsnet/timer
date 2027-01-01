import {digest} from '../src/security.js';
import {fighterQuestions,FIGHTER_RULESET} from '../src/calcu-fighter-engine.js';
import {randomUUID} from 'node:crypto';
import {createCertificateMonitor} from '../src/certificate-monitor.js';
import {parseCertificateTarget} from '../src/certificate-config.js';
import {emptyCertificate,type CertificateStatus} from '../src/certificate-probe.js';
import type {CertificateMail} from '../src/certificate-mail.js';
import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import type {Server} from 'node:http';
import {loadConfig} from '../src/config.js';
import {Database,BusyError} from '../src/database.js';
import {initializeDatabase} from '../src/initialize-database.js';
import {bootstrapRoot} from '../src/bootstrap.js';
import {createApp} from '../src/app.js';
const url=process.env.TEST_DATABASE_URL;
if(!url||!new URL(url).pathname.endsWith('_test'))throw new Error('TEST_DATABASE_URL must point to a dedicated empty *_test database. Use npm run test:local for an isolated database.');
const origin='http://127.0.0.1:4321';
const config=loadConfig({DATABASE_URL:url,ROOT_USERNAME:'root',ROOT_PASSWORD:'test-only-root-password!',SESSION_SECRET:'test-only-integration-session-secret-12345',ADMIN_ALLOWED_ORIGINS:origin,GAMES_ALLOWED_ORIGINS:'https://games.jacktools.net',LOGIN_LIMIT:'100'});
const db=new Database(config);let server:Server,base:string;
let certificateStatus:CertificateStatus='warning',mailFails=false,probeGate:Promise<void>|undefined;
const mailMessages:CertificateMail[]=[];
const certificates=createCertificateMonitor(config.certificates,db,{
 inspect:async target=>{await probeGate;return {...emptyCertificate(target),status:certificateStatus,lastCheckedAt:new Date().toISOString(),validFrom:'2026-01-01T00:00:00Z',validTo:'2027-01-01T00:00:00Z',daysRemaining:20};},
 send:async(_config,message)=>{if(mailFails)throw Error('test SMTP failure');mailMessages.push(message);}
});
type Identity={user:{id:string;username:string;role:string;mustChangePassword:boolean};csrfToken:string};
type Login={cookie:string;data:Identity};
async function request(path:string,method='GET',body?:unknown,login?:Login,headers:Record<string,string>={}){
 return fetch(base+'/api/v1/'+path,{method,headers:{Origin:origin,...(method==='GET'?{}:{'Content-Type':'application/json'}),...(login?{Cookie:login.cookie,'X-CSRF-Token':login.data.csrfToken}:{}),...headers},...(body===undefined?{}:{body:JSON.stringify(body)})});
}
async function login(username='root',password=config.rootPassword){
 const response=await request('auth/login','POST',{username,password});assert.equal(response.status,200);
 const cookie=response.headers.get('set-cookie')!.split(';')[0];return {cookie,data:await response.json() as Identity};
}
before(async()=>{
 // Never erase an existing database. The runner creates a new private cluster.
 const existing=await db.query("SELECT to_regclass('public.jt_users') AS name");
 if(existing.rows[0].name)throw new Error('Refusing to run integration tests against existing JackTools tables');
 const created=await Promise.all([initializeDatabase(db,config),initializeDatabase(db,config)]);assert.equal(created.filter(Boolean).length,1);
 const app=await createApp(config,db,certificates);server=app.listen(0,'127.0.0.1');await new Promise<void>(resolve=>server.once('listening',resolve));
 const address=server.address();if(!address||typeof address==='string')throw new Error('Missing test listener');base=`http://127.0.0.1:${address.port}`;
});
after(async()=>{await certificates.close();if(server)await new Promise<void>(resolve=>server.close(()=>resolve()));await db.close();});
test('startup installs schema and indexes, preserves data on restart and rejects modified migrations',async()=>{
 for(const table of ['jt_users','jt_tv_sessions','jt_certificate_results']){
  const row=await db.query('SELECT to_regclass($1) AS name',['public.'+table]);assert.ok(row.rows[0].name);
 }
 const indexes=await db.query("SELECT indexname FROM pg_indexes WHERE schemaname='public' AND tablename LIKE 'jt_%'");assert.ok(indexes.rows.length>3);
 const users=await db.query('SELECT id,password_hash FROM jt_users ORDER BY id');
 const migrations=await db.query('SELECT name,checksum,applied_at FROM jt_schema_migrations ORDER BY name');assert.ok(migrations.rows.length>=3);
 assert.deepEqual(await Promise.all([initializeDatabase(db,config),initializeDatabase(db,config)]),[false,false]);
 assert.deepEqual((await db.query('SELECT id,password_hash FROM jt_users ORDER BY id')).rows,users.rows);
 assert.deepEqual((await db.query('SELECT name,checksum,applied_at FROM jt_schema_migrations ORDER BY name')).rows,migrations.rows);
 const first=migrations.rows[0];
 try{
  await db.query('UPDATE jt_schema_migrations SET checksum=$1 WHERE name=$2',['invalid-test-checksum',first.name]);
  await assert.rejects(initializeDatabase(db,config),/Invalid migration checksum/);
  assert.deepEqual((await db.query('SELECT id,password_hash FROM jt_users ORDER BY id')).rows,users.rows);
 }finally{await db.query('UPDATE jt_schema_migrations SET checksum=$1 WHERE name=$2',[first.checksum,first.name]);}
});
test('root authentication, origins, CSRF, sessions and reset',async()=>{
 assert.equal((await fetch(base+'/health/live')).status,200);assert.equal((await fetch(base+'/health/ready')).status,200);
 assert.equal((await request('admin/users')).status,401);
 assert.equal((await request('auth/login','POST',{username:'root',password:'wrong'})).status,401);
 assert.equal((await request('auth/login','POST',{username:'root',password:config.rootPassword},undefined,{Origin:'https://evil.test'})).status,403);
 const root=await login();assert.equal(root.data.user.role,'root');assert.ok(root.cookie.startsWith('jt_admin_dev='));
 assert.equal((await request('auth/me','GET',undefined,root)).status,200);
 assert.equal((await request('admin/users','POST',{},root,{'X-CSRF-Token':''})).status,403);
 assert.equal(await initializeDatabase(db,{...config,rootPassword:'different-test-password!'}),true);
 assert.equal((await request('auth/me','GET',undefined,root)).status,401);
 assert.equal((await request('auth/login','POST',{username:config.rootUsername,password:config.rootPassword})).status,401);
 const changed=await login(config.rootUsername,'different-test-password!');
 assert.equal(await initializeDatabase(db,config),true);
 assert.equal((await request('auth/me','GET',undefined,changed)).status,401);
 await login();
 await bootstrapRoot(db,config,true);assert.equal((await request('auth/me','GET',undefined,root)).status,401);
});
test('startup sync renames the existing root without touching ordinary admins, and refuses account collisions',async()=>{
 const root=await login();
 const created=await request('admin/users','POST',{username:'sync_fixture',password:'test-sync-admin-password!'},root);
 assert.equal(created.status,201);const admin=await created.json();
 const ordinaryBefore=(await db.query('SELECT * FROM jt_users WHERE id=$1',[admin.user.id])).rows[0];
 const rootBefore=(await db.query("SELECT id,password_hash FROM jt_users WHERE role='root'")).rows[0];
 try{
  await assert.rejects(bootstrapRoot(db,{...config,rootUsername:'sync_fixture'}),/Invalid ROOT_USERNAME/);
  assert.equal((await request('auth/me','GET',undefined,root)).status,200);
  assert.deepEqual((await db.query("SELECT id,password_hash FROM jt_users WHERE role='root'")).rows[0],rootBefore);
  assert.equal(await initializeDatabase(db,{...config,rootUsername:'renamed_root'}),true);
  assert.equal((await request('auth/me','GET',undefined,root)).status,401);
  assert.equal((await request('auth/login','POST',{username:config.rootUsername,password:config.rootPassword})).status,401);
  const renamed=await login('renamed_root');
  const sameHash=(await db.query("SELECT id,password_hash FROM jt_users WHERE role='root'")).rows[0];
  assert.deepEqual(sameHash,rootBefore);
  assert.equal(await bootstrapRoot(db,{...config,rootUsername:'renamed_root'}),false);
  assert.equal((await request('auth/me','GET',undefined,renamed)).status,200);
  assert.deepEqual((await db.query('SELECT * FROM jt_users WHERE id=$1',[admin.user.id])).rows[0],ordinaryBefore);
 }finally{
  await bootstrapRoot(db,config);
  await db.query('DELETE FROM jt_users WHERE id=$1',[admin.user.id]);
 }
});
test('admin lifecycle, forced password change, suspension and password reset',async()=>{
 const root=await login();
 const created=await request('admin/users','POST',{username:'alice',password:'temp-alice-password!',displayName:'Alice',email:'alice@example.test'},root);
 assert.equal(created.status,201);const value=await created.json();const id=value.user.id;
 assert.equal(value.user.role,'admin');assert.equal(value.user.mustChangePassword,true);assert.equal(value.user.password_hash,undefined);
 assert.equal((await request('admin/users','POST',{username:'alice',password:'temp-alice-password!'},root)).status,409);
 assert.equal((await request('admin/users','POST',{username:'evil',password:'temp-password!',role:'root'},root)).status,400);
 let alice=await login('alice','temp-alice-password!');
 assert.equal((await request('admin/users','GET',undefined,alice)).status,403);
 assert.equal((await request('auth/profile','PATCH',{displayName:'changed',email:''},alice)).status,403);
 assert.equal((await request('auth/password','PUT',{currentPassword:'temp-alice-password!',newPassword:'new-alice-password!'},alice)).status,204);
 assert.equal((await request('auth/me','GET',undefined,alice)).status,401);
 alice=await login('alice','new-alice-password!');assert.equal(alice.data.user.mustChangePassword,false);
 assert.equal((await request('auth/profile','PATCH',{displayName:'Alice Updated',email:''},alice)).status,200);
 assert.equal((await request('admin/users','GET',undefined,alice)).status,403);
 assert.equal((await request('admin/users/'+root.data.user.id,'PATCH',{active:false},root)).status,403);
 assert.equal((await request('admin/users/'+id,'PATCH',{active:false},root)).status,200);
 assert.equal((await request('auth/me','GET',undefined,alice)).status,401);
 assert.equal((await request('auth/login','POST',{username:'alice',password:'new-alice-password!'})).status,401);
 assert.equal((await request('admin/users/'+id,'PATCH',{active:true},root)).status,200);
 alice=await login('alice','new-alice-password!');
 assert.equal((await request('admin/users/'+id+'/password','POST',{password:'reset-alice-password!'},root)).status,204);
 assert.equal((await request('auth/me','GET',undefined,alice)).status,401);
 alice=await login('alice','reset-alice-password!');assert.equal(alice.data.user.mustChangePassword,true);
 assert.equal((await request('auth/logout','POST',{},alice)).status,204);
 assert.equal((await request('auth/me','GET',undefined,alice)).status,401);
 const audit=await db.query('SELECT action FROM jt_audit_events');assert.ok(audit.rows.some(row=>row.action==='admin_password_reset'));
});
test('only root can delete an admin, with CSRF; root stays protected and sessions are revoked',async()=>{
 const root=await login();
 const created=await request('admin/users','POST',{username:'delete-test',password:'delete-test-password!'},root);
 assert.equal(created.status,201);const target=(await created.json()).user.id;
 let admin=await login('delete-test','delete-test-password!');
 await request('auth/password','PUT',{currentPassword:'delete-test-password!',newPassword:'delete-test-updated!'},admin);
 admin=await login('delete-test','delete-test-updated!');
 const path='admin/users/'+target;
 assert.equal((await request(path,'DELETE',{})).status,401);
 assert.equal((await request(path,'DELETE',{},admin)).status,403);
 assert.equal((await request(path,'DELETE',{},root,{'X-CSRF-Token':''})).status,403);
 assert.equal((await request(path,'DELETE',{},root,{Origin:'https://clock.jacktools.net'})).status,403);
 assert.equal((await request('admin/users/'+root.data.user.id,'DELETE',{},root)).status,403);
 assert.equal((await request('admin/users/invalid','DELETE',{},root)).status,400);
 assert.equal((await request(path,'DELETE',{unexpected:true},root)).status,400);
 assert.equal((await request('auth/me','GET',undefined,admin)).status,200);
 assert.equal((await request(path,'DELETE',{},root)).status,204);
 assert.equal((await request('auth/me','GET',undefined,admin)).status,401);
 assert.equal((await request('auth/login','POST',{username:'delete-test',password:'delete-test-updated!'})).status,401);
 assert.equal((await request(path,'DELETE',{},root)).status,404);
 assert.equal((await db.query('SELECT 1 FROM jt_users WHERE id=$1',[target])).rowCount,0);
 assert.equal((await db.query('SELECT 1 FROM jt_admin_sessions WHERE user_id=$1',[target])).rowCount,0);
 const audit=await db.query("SELECT target_id FROM jt_audit_events WHERE action='admin_deleted' AND actor_id=$1",[root.data.user.id]);
 assert.equal(audit.rowCount,1);assert.equal(audit.rows[0].target_id,null);
});
test('CORS preflight, payload validation and production session flags',async()=>{
 const pre=await fetch(base+'/api/v1/auth/me',{method:'OPTIONS',headers:{Origin:origin,'Access-Control-Request-Method':'GET'}});
 assert.equal(pre.status,204);assert.equal(pre.headers.get('access-control-allow-origin'),origin);assert.equal(pre.headers.get('access-control-allow-credentials'),'true');
 const root=await login();assert.equal((await request('admin/users/invalid','PATCH',{active:false},root)).status,400);
 assert.equal((await request('auth/logout','POST',{},root,{Origin:''})).status,403);
 const response=await fetch(base+'/api/v1/auth/login',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:'invalid json'});assert.equal(response.status,400);
 // Exercise the real production configuration and exact Company origin. HTTP is
 // only the private test transport; the deployment terminates TLS at its proxy.
 const productionConfig=loadConfig({NODE_ENV:'production',DATABASE_URL:url,
  ROOT_USERNAME:config.rootUsername,ROOT_PASSWORD:config.rootPassword,SESSION_SECRET:config.secret,LOGIN_LIMIT:'100'});
 const productionOrigin='https://jacktools.net';
 assert.equal(productionConfig.baseUrl,'https://backend.jacktools.net');
 const production=await createApp(productionConfig,db);const secured=production.listen(0,'127.0.0.1');await new Promise<void>(r=>secured.once('listening',r));
 try{
  const address=secured.address() as {port:number};const endpoint=`http://127.0.0.1:${address.port}/api/v1/`;
  const headers={Origin:productionOrigin,'Content-Type':'application/json'};
  const preflight=await fetch(endpoint+'auth/login',{method:'OPTIONS',headers:{Origin:productionOrigin,'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'content-type,x-csrf-token'}});
  assert.equal(preflight.status,204);assert.match(preflight.headers.get('access-control-allow-methods')!,/DELETE/);assert.equal(preflight.headers.get('access-control-allow-origin'),productionOrigin);
  assert.equal(preflight.headers.get('access-control-allow-credentials'),'true');
  const result=await fetch(endpoint+'auth/login',{method:'POST',headers,body:JSON.stringify({username:'root',password:config.rootPassword})});
  assert.equal(result.status,200);assert.equal(result.headers.get('access-control-allow-origin'),productionOrigin);
  const cookie=result.headers.get('set-cookie')!;assert.match(cookie,/__Host-jt_admin=/);assert.match(cookie,/HttpOnly/);assert.match(cookie,/Secure/);assert.match(cookie,/SameSite=Lax/);assert.match(cookie,/Path=\//);assert.doesNotMatch(cookie,/Domain=/);
  const identity=await result.json() as Identity;
  const sessionHeaders={...headers,Cookie:cookie.split(';')[0]};
  assert.equal((await fetch(endpoint+'auth/me',{headers:sessionHeaders})).status,200);
  for(const deniedOrigin of ['http://localhost:4321','https://clock.jacktools.net','https://jacktools.net.evil.test']){
   const denied=await fetch(endpoint+'auth/me',{headers:{...sessionHeaders,Origin:deniedOrigin}});
   assert.equal(denied.status,403);assert.equal(denied.headers.get('access-control-allow-origin'),null);
  }
  assert.equal((await fetch(endpoint+'auth/logout',{method:'POST',headers:sessionHeaders,body:'{}'})).status,403);
  assert.equal((await fetch(endpoint+'auth/logout',{method:'POST',headers:{...sessionHeaders,'X-CSRF-Token':identity.csrfToken},body:'{}'})).status,204);
  assert.equal((await fetch(endpoint+'auth/me',{headers:sessionHeaders})).status,401);
 }finally{await new Promise<void>(r=>secured.close(()=>r()));}
});
test('rate limit shared in PostgreSQL and returns retry guidance',async()=>{
 for(let i=0;i<101;i++){
  const response=await request('auth/login','POST',{username:'missing-user',password:'x'});
  if(i===100){assert.equal(response.status,429);assert.equal(response.headers.get('retry-after'),'900');}
 }
});

test('database queue is bounded and releases a failed transaction connection',async()=>{
 const limited=new Database({...config,limits:{maxPending:1,retryAfter:2}});
 try{
  const pending=limited.query('SELECT pg_sleep(0.05)');
  await assert.rejects(limited.query('SELECT 1'),BusyError);await pending;
  await assert.rejects(limited.transaction(async client=>{await client.query('SELECT 1');throw new Error('rollback-test');}),/rollback-test/);
  assert.equal((await limited.query('SELECT 1 AS ok')).rows[0].ok,1);
 }finally{await limited.close();}
});

const tvSnapshot={version:1,language:'de',settings:{view:'orbit',analogReadout:'off',binaryReadout:'off',orbitReadout:'flip',sundialReadout:'flip',analogDesign:'square-roman',background:'mountains',animateBackground:true,hemisphere:'north',transparency:35,date:'long',dateView:'calendarDate',format:'medium',hourCycle:'24',zone:'Europe/Berlin',seconds:true,numbers:true,smooth:true},appearance:{palette:'blue',style:'technical',theme:'dark',fontSize:'1'}};
test('TV pairing is receiver-approved, scoped, encrypted, revisioned, expiring and independent of admin cookies',async()=>{
 const tvOrigin='http://127.0.0.1:4322';
 const tvRequest=(path:string,method='GET',body?:unknown,bearer?:string,from=tvOrigin)=>fetch(base+'/api/v1/tv/'+path,{method,headers:{Origin:from,...(method==='GET'?{}:{'Content-Type':'application/json'}),...(bearer?{Authorization:'Bearer '+bearer}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});
 const create=async()=>{const response=await tvRequest('receivers','POST',{});assert.equal(response.status,201);assert.equal(response.headers.get('set-cookie'),null);return response.json() as Promise<{id:string;receiverToken:string;pairToken:string;code:string}>;};
 const pre=await tvRequest('claim','OPTIONS');assert.equal(pre.status,204);assert.match(pre.headers.get('access-control-allow-headers')!,/Authorization/);
 assert.equal((await fetch(base+'/api/v1/admin/users',{headers:{Origin:tvOrigin}})).status,403);
 assert.equal((await tvRequest('receivers','POST',{},undefined,'https://evil.test')).status,403);
 const receiver=await create();const other=await create();
 assert.match(receiver.code,/^\d{8}$/);assert.match(receiver.receiverToken,/^[a-f0-9]{64}$/);
 const claim=await tvRequest('claim','POST',{code:receiver.code,snapshot:tvSnapshot});assert.equal(claim.status,200);const sender=await claim.json() as {id:string;senderToken:string};
 assert.equal((await tvRequest('claim','POST',{code:receiver.code,snapshot:tvSnapshot})).status,404);
 assert.equal((await tvRequest('claim','POST',{pairToken:receiver.pairToken,snapshot:tvSnapshot})).status,404);
 assert.equal((await tvRequest(receiver.id+'/receiver','GET',undefined,sender.senderToken)).status,401);
 assert.equal((await tvRequest(receiver.id+'/sender','GET',undefined,receiver.receiverToken)).status,401);
 assert.equal((await tvRequest(other.id+'/receiver','GET',undefined,receiver.receiverToken)).status,401);
 assert.equal((await tvRequest(receiver.id+'/settings','PUT',{revision:1,snapshot:tvSnapshot},sender.senderToken)).status,409);
 assert.equal((await tvRequest(receiver.id+'/approve','POST',{},sender.senderToken)).status,401);
 const pending=await tvRequest(receiver.id+'/receiver','GET',undefined,receiver.receiverToken);assert.equal((await pending.json()).state,'pending');
 const stored=await db.query('SELECT * FROM jt_tv_sessions WHERE id=$1',[receiver.id]);assert.notEqual(stored.rows[0].receiver_hash,receiver.receiverToken);assert.equal(stored.rows[0].code_hash,null);assert.ok(!stored.rows[0].snapshot.includes('Europe/Berlin'));
 assert.equal((await tvRequest(receiver.id+'/approve','POST',{},receiver.receiverToken)).status,204);
 assert.equal((await tvRequest(receiver.id+'/ack','POST',{revision:1},receiver.receiverToken)).status,204);
 const updated={...tvSnapshot,settings:{...tvSnapshot.settings,view:'binary'}};
 assert.equal((await tvRequest(receiver.id+'/settings','PUT',{revision:1,snapshot:updated},sender.senderToken)).status,200);
 assert.equal((await tvRequest(receiver.id+'/settings','PUT',{revision:1,snapshot:tvSnapshot},sender.senderToken)).status,409);
 const current=await (await tvRequest(receiver.id+'/receiver','GET',undefined,receiver.receiverToken)).json();assert.equal(current.revision,2);assert.equal(current.snapshot.settings.view,'binary');
 assert.equal((await tvRequest(receiver.id+'/settings','PUT',{revision:2,snapshot:{...tvSnapshot,coordinates:{latitude:52}}},sender.senderToken)).status,400);
 assert.equal((await tvRequest(receiver.id+'/settings','PUT',{revision:2,snapshot:{...tvSnapshot,settings:{...tvSnapshot.settings,background:'https://evil.test/pixel'}}},sender.senderToken)).status,400);
 assert.equal((await tvRequest(receiver.id+'/settings','PUT',{revision:2,snapshot:{...tvSnapshot,coordinates:{latitude:52.520007,longitude:13.404954}}},sender.senderToken)).status,200);
 const located=await (await tvRequest(receiver.id+'/receiver','GET',undefined,receiver.receiverToken)).json();assert.deepEqual(located.snapshot.coordinates,{latitude:52.52,longitude:13.405});
 const encrypted=await db.query('SELECT snapshot FROM jt_tv_sessions WHERE id=$1',[receiver.id]);assert.ok(!encrypted.rows[0].snapshot.includes('52.52'));
 assert.equal((await tvRequest(receiver.id+'/settings','PUT',{revision:3,snapshot:tvSnapshot},sender.senderToken)).status,200);
 const revoked=await (await tvRequest(receiver.id+'/receiver','GET',undefined,receiver.receiverToken)).json();assert.equal(revoked.snapshot.coordinates,undefined);
 assert.equal((await tvRequest(receiver.id+'/detach','POST',{},sender.senderToken)).status,204);
 assert.equal((await tvRequest(receiver.id+'/sender','GET',undefined,sender.senderToken)).status,401);
 assert.equal((await (await tvRequest(receiver.id+'/receiver','GET',undefined,receiver.receiverToken)).json()).state,'detached');
 assert.equal((await tvRequest(receiver.id+'/stop','POST',{},receiver.receiverToken)).status,204);
 assert.equal((await tvRequest(receiver.id+'/receiver','GET',undefined,receiver.receiverToken)).status,401);
 // A cancelled pending controller must never bypass receiver approval.
 const qr=await tvRequest('claim','POST',{pairToken:other.pairToken,snapshot:tvSnapshot});assert.equal(qr.status,200);const qrSender=await qr.json();
 await tvRequest(other.id+'/detach','POST',{},qrSender.senderToken);assert.equal((await tvRequest(other.id+'/receiver','GET',undefined,other.receiverToken)).status,401);
 // Explicit sender-side stop removes the snapshot and leaves a receiver-only stop signal.
 const ended=await create();const endSender=await (await tvRequest('claim','POST',{code:ended.code,snapshot:{...tvSnapshot,displayScale:80}})).json();
 assert.equal((await tvRequest(ended.id+'/end','POST',{},receiver.receiverToken)).status,401);
 assert.equal((await tvRequest(ended.id+'/approve','POST',{},ended.receiverToken)).status,204);
 const scaled=await (await tvRequest(ended.id+'/receiver','GET',undefined,ended.receiverToken)).json();assert.equal(scaled.snapshot.displayScale,80);
 assert.equal((await tvRequest(ended.id+'/end','POST',{},endSender.senderToken)).status,204);
 const endSignal=await (await tvRequest(ended.id+'/receiver','GET',undefined,ended.receiverToken)).json();assert.equal(endSignal.state,'detached');assert.equal(endSignal.snapshot,undefined);
 assert.equal((await tvRequest(ended.id+'/sender','GET',undefined,endSender.senderToken)).status,401);
 assert.equal((await tvRequest(ended.id+'/stop','POST',{},ended.receiverToken)).status,204);
 const expired=await create();await db.query("UPDATE jt_tv_sessions SET pair_expires_at=now()-interval '1 second' WHERE id=$1",[expired.id]);
 assert.equal((await tvRequest('claim','POST',{code:expired.code,snapshot:tvSnapshot})).status,404);
 const active=await create();const activeSender=await (await tvRequest('claim','POST',{code:active.code,snapshot:tvSnapshot})).json();await tvRequest(active.id+'/approve','POST',{},active.receiverToken);
 await db.query("UPDATE jt_tv_sessions SET expires_at=now()-interval '1 second' WHERE id=$1",[active.id]);
 assert.equal((await tvRequest(active.id+'/sender','GET',undefined,activeSender.senderToken)).status,401);
});

test('real TV browsers pair, confirm, synchronize and keep ticking without the phone', {skip:process.env.TV_BROWSER_TESTS!=='1',timeout:120000},async()=>{
 const {tvBrowserTest}=await import('./tv-browser.js');await tvBrowserTest(base,config);
});

test('certificate admin is authenticated, CSRF protected and independent; leases, mail retries and recoveries persist',async()=>{
 assert.equal((await request('admin/certificates')).status,401);
 assert.equal((await request('admin/certificates/test-email','POST',{})).status,401);
 const root=await login();
 let response=await request('admin/certificates','GET',undefined,root);
 assert.equal(response.status,200);assert.equal((await response.json()).configuration.enabled,false);
 assert.equal((await request('admin/certificates/check','POST',{},root)).status,409);
 assert.equal((await request('admin/certificates/check','POST',{url:'https://evil.example.test'},root)).status,400);
 config.certificates.enabled=true;config.certificates.targets=[parseCertificateTarget('JackTools|cert.example.test')];
 config.certificates.mail={host:'smtp.example.test',port:465,secure:true,user:'support@example.test',pass:'test-SMTP-secret-must-never-leak',from:'support@example.test'};
 config.certificates.recipient='alerts@example.test';
 assert.equal((await request('admin/certificates/check','POST',{},root,{'X-CSRF-Token':''})).status,403);
 const created=await request('admin/users','POST',{username:'certadmin',password:'test-cert-temp-password!'},root);assert.equal(created.status,201);
 let admin=await login('certadmin','test-cert-temp-password!');
 assert.equal((await request('admin/certificates','GET',undefined,admin)).status,403);
 assert.equal((await request('admin/certificates/test-email','POST',{},admin)).status,403);
 await request('auth/password','PUT',{currentPassword:'test-cert-temp-password!',newPassword:'test-cert-new-password!'},admin);
 admin=await login('certadmin','test-cert-new-password!');
 assert.equal((await request('admin/certificates/test-email','POST',{},admin,{'X-CSRF-Token':''})).status,403);
 assert.equal((await request('admin/certificates/test-email','POST',{to:'evil@example.test'},admin)).status,400);
 let release!:()=>void;probeGate=new Promise(resolve=>{release=resolve;});
 assert.equal((await request('admin/certificates/check','POST',{},admin)).status,202);
 assert.equal((await request('admin/certificates/check','POST',{},root)).status,409);
 const other=createCertificateMonitor(config.certificates,db);
 await assert.rejects(other.launch(),/certificates_running/);await other.close();
 release();probeGate=undefined;
 async function done(){for(let i=0;i<100;i++){if(!(await certificates.overview()).monitor.running)return;await new Promise(resolve=>setTimeout(resolve,20));}assert.fail('monitor did not finish');}
 async function next(){await db.query("UPDATE jt_certificate_monitor SET last_started_at=now()-interval '2 minutes' WHERE id=true");await certificates.run('test');}
 await done();assert.equal(mailMessages.length,1);
 assert.equal((await request('admin/certificates/check','POST',{},root)).status,429);
 await next();assert.equal(mailMessages.length,1,'unchanged status must not resend');
 certificateStatus='critical';mailFails=true;await next();
 assert.equal((await certificates.overview()).monitor.lastMailError,'mail_failed');assert.equal(mailMessages.length,1);
 mailFails=false;await next();assert.equal(mailMessages.length,2,'failed mail retries on the next check');
 certificateStatus='ok';await next();assert.equal(mailMessages.length,3,'recovery mail');
 await next();assert.equal(mailMessages.length,3);
 response=await request('admin/certificates','GET',undefined,root);const text=await response.text();
 assert.ok(!text.includes('test-SMTP-secret'));assert.ok(!text.includes('password'));assert.ok(!text.includes('smtp.example.test'));
 assert.equal((await request('admin/certificates/test-email','POST',{to:'evil@example.test'},root)).status,400);
 assert.equal((await request('admin/certificates/test-email','POST',{},admin)).status,204);assert.equal(mailMessages.length,4);
 assert.equal((await request('admin/certificates/test-email','POST',{},root)).status,429);
 assert.equal((await db.query("SELECT count(*) AS n FROM jt_audit_events WHERE action='certificate_test_email_sent'")).rows[0].n,'1');
 assert.equal((await db.query("SELECT actor_id FROM jt_audit_events WHERE action='certificate_test_email_sent'")).rows[0].actor_id,admin.data.user.id);
 await db.query("UPDATE jt_certificate_monitor SET last_test_at=now()-interval '2 minutes' WHERE id=true");
 mailFails=true;assert.equal((await request('admin/certificates/test-email','POST',{},root)).status,502);assert.equal((await certificates.overview()).monitor.lastMailError,'mail_failed');mailFails=false;
 await db.query("UPDATE jt_certificate_monitor SET last_started_at=now()-interval '2 minutes' WHERE id=true");
 certificateStatus='warning';config.certificates.schedule='0 0 1 1 *';certificates.startScheduler();certificates.startScheduler();
 for(let i=0;i<100&&mailMessages.length<5;i++)await new Promise(resolve=>setTimeout(resolve,20));
 await done();assert.equal(mailMessages.length,5,'startup check runs without a public HTTP cron endpoint');
 assert.ok((await certificates.overview()).monitor.nextRunAt);
});

test('anonymous racer tickets, opt-in submissions, idempotence, rankings and Berlin calendar filters',async()=>{
 const gamesOrigin='https://games.jacktools.net';
 const call=(path:string,method='GET',body?:unknown)=>request('games/racer/'+path,method,body,undefined,{Origin:gamesOrigin});
 const selected={game:'jacktools-racer',mode:'endless',track:'procedural',ruleset:'endless-v1'};
 const query=new URLSearchParams({...selected,period:'all'});
 const idle={points:0,distanceMm:0,checkpoints:0,elapsedMs:45000,overtakes:0,nearMisses:0,missions:0,collisions:0,maxSpeedKmh:0};
 assert.equal((await request('games/racer/leaderboard?'+query)).status,403);
 assert.equal((await request('admin/users','GET',undefined,undefined,{Origin:gamesOrigin})).status,403);
 assert.equal((await fetch(base+'/api/v1/games/racer/tickets',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})).status,403);
 assert.equal((await call('tickets','POST',{board:{...selected,mode:'circuit'},seed:42})).status,400);
 assert.equal((await call('tickets','POST',{board:selected,seed:'42'})).status,400);
 const previewBody={board:selected,period:'today',points:52,distanceMm:500};
 const emptyPreview=await call('preview/','POST',previewBody);assert.equal(emptyPreview.status,200);
 const emptyRank=await emptyPreview.json();assert.equal(emptyRank.rank,1);assert.equal(emptyRank.entries.length,1);assert.equal(emptyRank.entries[0].isOwn,true);
 assert.equal((await db.query('SELECT count(*)::int AS count FROM jt_racer_runs')).rows[0].count,0);
 assert.equal((await call('preview/','POST',{...previewBody,name:'Alice'})).status,400);
 assert.equal((await call('preview/','POST',{...previewBody,points:-1})).status,400);
 const started=await call('tickets','POST',{board:selected,seed:42});assert.equal(started.status,201);
 const {ticket}=await started.json();assert.match(ticket,/^[a-f0-9]{64}$/);
 assert.equal((await db.query('SELECT count(*)::int AS count FROM jt_racer_runs')).rows[0].count,0);
 assert.equal((await call('runs','POST',{ticket,result:idle})).status,400); // Cannot claim 45 s instantly.
 await db.query("UPDATE jt_racer_tickets SET started_at=now()-interval '60 seconds'");
 assert.equal((await call('runs','POST',{ticket,result:{...idle,points:999999}})).status,400);
 const submissions=await Promise.all([call('runs','POST',{ticket,result:idle}),call('runs','POST',{ticket,result:idle})]);
 for(const response of submissions)assert.equal(response.status,201);
 const values=await Promise.all(submissions.map(r=>r.json()));assert.equal(values[0].runId,values[1].runId);
 const ownId=values[0].runId;
 assert.equal((await db.query('SELECT count(*)::int AS count FROM jt_racer_runs')).rows[0].count,1);
 const list=await call('leaderboard?'+query+'&ownRun='+ownId);assert.equal(list.status,200);
 const data=await list.json();assert.equal(data.entries.length,1);assert.equal(data.ownRun.rank,1);assert.equal(data.entries[0].isOwn,true);
 assert.deepEqual(Object.keys(data.entries[0]).sort(),['rank','points','distanceMm','checkpoints','elapsedMs','isOwn'].sort());
 assert.equal(data.timezone,'Europe/Berlin');assert.equal(list.headers.get('access-control-allow-origin'),gamesOrigin);
 assert.equal((await call('leaderboard?'+query+'&name=Alice')).status,400);
 assert.equal((await call('leaderboard?'+query.toString().replace('period=all','period=rolling'))).status,400);
 // Insert fixtures directly; none of these bypasses are available through the HTTP API.
 await db.query(`INSERT INTO jt_racer_runs(id,game,mode,track,ruleset,seed,points,distance_mm,checkpoints,elapsed_ms,completed_at)
  SELECT md5('rank-fixture-'||n)::uuid,'jacktools-racer','endless','procedural','endless-v1',1,n,1000,0,45000,
   now()-interval '1 minute' FROM generate_series(1,105) n`);
 const top=await (await call('leaderboard?'+query+'&ownRun='+ownId)).json();
 const countBeforePreview=(await db.query('SELECT count(*)::int AS count FROM jt_racer_runs')).rows[0].count;
 const preview=await (await call('preview/','POST',{...previewBody,period:'all'})).json();
 assert.equal(preview.rank,55);assert.deepEqual(preview.entries.map((r:{rank:number})=>r.rank),[53,54,55,56,57]);
 assert.deepEqual(preview.entries.map((r:{points:number})=>r.points),[53,52,52,51,50]);assert.equal(preview.entries.filter((r:{isOwn:boolean})=>r.isOwn).length,1);
 const tailPreview=await (await call('preview/','POST',{...previewBody,period:'all',points:0,distanceMm:0})).json();
 assert.equal(tailPreview.rank,107);assert.deepEqual(tailPreview.entries.map((r:{rank:number})=>r.rank),[105,106,107]);
 assert.equal((await db.query('SELECT count(*)::int AS count FROM jt_racer_runs')).rows[0].count,countBeforePreview);
 assert.equal(top.entries.length,100);assert.equal(top.entries[0].points,105);assert.equal(top.ownRun.rank,106);assert.equal(top.entries.some((r:{isOwn:boolean})=>r.isOwn),false);
 // Ties are distance, then first submission, then stable UUID order.
 await db.query(`INSERT INTO jt_racer_runs(id,game,mode,track,ruleset,seed,points,distance_mm,checkpoints,elapsed_ms,completed_at)
  VALUES('aaaaaaaa-0000-0000-0000-000000000001','jacktools-racer','endless','procedural','endless-v1',1,999,2000,0,45000,now()-interval '3 seconds'),
        ('aaaaaaaa-0000-0000-0000-000000000002','jacktools-racer','endless','procedural','endless-v1',1,999,1000,0,45000,now()-interval '4 seconds'),
        ('aaaaaaaa-0000-0000-0000-000000000003','jacktools-racer','endless','procedural','endless-v1',1,999,2000,0,45000,now()-interval '2 seconds')`);
 const tied=await (await call('leaderboard?'+query+'&ownRun=aaaaaaaa-0000-0000-0000-000000000003')).json();
 assert.equal(tied.ownRun.rank,2);assert.deepEqual(tied.entries.slice(0,3).map((r:{distanceMm:number})=>r.distanceMm),[2000,2000,1000]);
 // A different track/mode/ruleset must never leak into today's current board.
 await db.query("UPDATE jt_racer_runs SET ruleset='old-season' WHERE id='aaaaaaaa-0000-0000-0000-000000000002'");
 assert.equal((await (await call('leaderboard?'+query)).json()).entries[2].points,105);
 for(const [period,unit] of [['today','day'],['week','week'],['month','month']]){
  await db.query(`UPDATE jt_racer_runs SET completed_at=(date_trunc($1,now() AT TIME ZONE 'Europe/Berlin') AT TIME ZONE 'Europe/Berlin')-interval '1 millisecond' WHERE id=$2`,[unit,ownId]);
  const before=await (await call('leaderboard?'+new URLSearchParams({...selected,period,ownRun:ownId}))).json();assert.equal(before.ownRun,null);
  await db.query(`UPDATE jt_racer_runs SET completed_at=(date_trunc($1,now() AT TIME ZONE 'Europe/Berlin') AT TIME ZONE 'Europe/Berlin') WHERE id=$2`,[unit,ownId]);
  const at=await (await call('leaderboard?'+new URLSearchParams({...selected,period,ownRun:ownId}))).json();assert.ok(at.ownRun);
 }
 // Expired tickets cannot publish even otherwise plausible results.
 const exp=await (await call('tickets','POST',{board:selected,seed:43})).json();
 await db.query("UPDATE jt_racer_tickets SET expires_at=now()-interval '1 second'");
 assert.equal((await call('runs','POST',{ticket:exp.ticket,result:idle})).status,409);
 const columns=await db.query("SELECT column_name FROM information_schema.columns WHERE table_name='jt_racer_runs'");
 assert.equal(columns.rows.some(r=>/name|user|ip|device/.test(r.column_name)),false);
 const original=config.games.enabled;config.games.enabled=false;
 try{assert.equal((await call('leaderboard?'+query)).status,503);}finally{config.games.enabled=original;}
 await db.query('UPDATE jt_rate_limits SET hits=600 WHERE key_hash=$1',[digest(config.secret,'racer:rate:requests:127.0.0.1')]);
 const limited=await call('leaderboard?'+query);assert.equal(limited.status,429);assert.equal(limited.headers.get('retry-after'),'900');

});

test('circuit results use their ticket board, reject endless payloads and rank lower lap-race times first',async()=>{
 await db.query('DELETE FROM jt_rate_limits');
 const selected={game:'jacktools-racer',mode:'circuit',track:'neon-ring',ruleset:'neon-ring-v1'};
 const call=(path:string,method='GET',body?:unknown)=>request('games/racer/'+path,method,body,undefined,{Origin:'https://games.jacktools.net'});
 const ids:string[]=[];
 for(const elapsedMs of [200000,180000]){
  const start=await call('tickets','POST',{board:selected,seed:0});assert.equal(start.status,201);const {ticket}=await start.json();
  await db.query("UPDATE jt_racer_tickets SET started_at=now()-interval '300 seconds' WHERE game=$1 AND mode=$2",[selected.game,selected.mode]);
  const result={points:21600000-elapsedMs,distanceMm:10518694,checkpoints:3,elapsedMs,overtakes:0,nearMisses:0,missions:0,collisions:2,maxSpeedKmh:350};
  assert.equal((await call('runs','POST',{ticket,result:{...result,checkpoints:2}})).status,400);
  const submit=await call('runs','POST',{ticket,result});assert.equal(submit.status,201);const {runId}=await submit.json();ids.push(runId);
  const retry=await call('runs','POST',{ticket,result});assert.equal((await retry.json()).runId,runId);
 }
 const query=new URLSearchParams({...selected,period:'all',ownRun:ids[1]});
 const list=await call('leaderboard?'+query);assert.equal(list.status,200);const data=await list.json();
 assert.equal(data.entries.length,2);assert.equal(data.entries[0].elapsedMs,180000);assert.equal(data.entries[1].elapsedMs,200000);assert.equal(data.ownRun.rank,1);
 const endlessQuery=new URLSearchParams({...selected,mode:'endless',track:'procedural',ruleset:'endless-v1',period:'all'});
 const endless=await (await call('leaderboard?'+endlessQuery)).json();assert.ok(endless.entries.every((r:{distanceMm:number})=>r.distanceMm!==10518694));
});

test('Invaders leaderboard: separate anonymous boards, preview, idempotent publication, calendar periods and expiry',async()=>{
 await db.query('DELETE FROM jt_rate_limits');
 const selected={game:'jackinvaders',mode:'classic',track:'formation',ruleset:'classic3d-v3'},origin='https://games.jacktools.net';
 const call=(path:string,method='GET',body?:unknown)=>request('games/invaders/'+path,method,body,undefined,{Origin:origin});
 const query=new URLSearchParams({...selected,period:'all'});
 assert.equal((await request('games/invaders/leaderboard?'+query)).status,403);
 assert.equal((await call('tickets','POST',{board:{...selected,game:'jacktools-racer'},seed:42})).status,400);
 const result={points:80,wave:1,kills:4,elapsedMs:50000,shots:20,ufoKills:0,hits:3,reason:'lives'};
 const previewBody={board:selected,period:'today',points:80,wave:1,kills:4};
 const preview=await (await call('preview/','POST',previewBody)).json();assert.equal(preview.rank,1);assert.equal(preview.entries[0].isOwn,true);
 assert.equal((await db.query('SELECT count(*)::int AS n FROM jt_invaders_runs')).rows[0].n,0);
 const started=await call('tickets/','POST',{board:selected,seed:42});assert.equal(started.status,201);const {ticket}=await started.json();
 assert.match(ticket,/^[a-f0-9]{64}$/);assert.equal(started.headers.get('set-cookie'),null);
 assert.equal((await call('runs/','POST',{ticket,result})).status,400);
 await db.query("UPDATE jt_invaders_tickets SET started_at=now()-interval '60 seconds'");
 assert.equal((await call('runs/','POST',{ticket,result:{...result,points:999999}})).status,400);
 const submitted=await Promise.all([call('runs/','POST',{ticket,result}),call('runs/','POST',{ticket,result})]);
 for(const r of submitted)assert.equal(r.status,201);
 const ids=await Promise.all(submitted.map(r=>r.json()));assert.equal(ids[0].runId,ids[1].runId);const ownId=ids[0].runId;
 assert.equal((await db.query('SELECT count(*)::int AS n FROM jt_invaders_runs')).rows[0].n,1);
 const list=await call('leaderboard/?'+query+'&ownRun='+ownId);assert.equal(list.status,200);assert.equal(list.headers.get('access-control-allow-origin'),origin);
 const data=await list.json();assert.equal(data.ownRun.rank,1);assert.deepEqual(Object.keys(data.entries[0]).sort(),['rank','points','wave','kills','elapsedMs','isOwn'].sort());
 assert.equal((await call('preview/','POST',{...previewBody,name:'Alice'})).status,400);
 assert.equal((await call('leaderboard/?'+query+'&name=Alice')).status,400);
 assert.equal((await call('leaderboard/?'+query.toString().replace('period=all','period=rolling'))).status,400);
 await db.query(`INSERT INTO jt_invaders_runs(id,game,mode,track,ruleset,seed,points,wave,kills,elapsed_ms,completed_at)
  SELECT md5('invaders-fixture-'||n)::uuid,'jackinvaders','classic','formation','classic3d-v3',1,100+n,1,1,50000,now()-interval '1 minute' FROM generate_series(1,105) n`);
 const top=await (await call('leaderboard/?'+query+'&ownRun='+ownId)).json();assert.equal(top.entries.length,100);assert.equal(top.ownRun.rank,106);assert.equal(top.entries[0].points,205);
 const middle=await (await call('preview/','POST',{...previewBody,period:'all',points:153})).json();assert.equal(middle.rank,53);assert.deepEqual(middle.entries.map((r:{rank:number})=>r.rank),[51,52,53,54,55]);
 assert.equal((await db.query('SELECT count(*)::int AS n FROM jt_invaders_runs')).rows[0].n,106);
 // Ties use wave, then kills, then the earliest submission.
 await db.query(`INSERT INTO jt_invaders_runs(id,game,mode,track,ruleset,seed,points,wave,kills,elapsed_ms,completed_at)
  VALUES('bbbbbbbb-0000-0000-0000-000000000001','jackinvaders','classic','formation','classic3d-v3',1,999,3,70,100000,now()-interval '5 seconds'),
  ('bbbbbbbb-0000-0000-0000-000000000002','jackinvaders','classic','formation','classic3d-v3',1,999,2,70,100000,now()-interval '6 seconds'),
  ('bbbbbbbb-0000-0000-0000-000000000003','jackinvaders','classic','formation','classic3d-v3',1,999,3,71,100000,now()-interval '4 seconds')`);
 const tie=await (await call('leaderboard/?'+query)).json();assert.deepEqual(tie.entries.slice(0,3).map((r:{wave:number;kills:number})=>[r.wave,r.kills]),[[3,71],[3,70],[2,70]]);
 await db.query("UPDATE jt_invaders_runs SET ruleset='old-season' WHERE id='bbbbbbbb-0000-0000-0000-000000000003'");
 assert.equal((await (await call('leaderboard/?'+query)).json()).entries[0].kills,70);
 for(const [period,unit] of [['today','day'],['week','week'],['month','month']]){
  await db.query(`UPDATE jt_invaders_runs SET completed_at=(date_trunc($1,now() AT TIME ZONE 'Europe/Berlin') AT TIME ZONE 'Europe/Berlin')-interval '1 millisecond' WHERE id=$2`,[unit,ownId]);
  assert.equal((await (await call('leaderboard/?'+new URLSearchParams({...selected,period,ownRun:ownId}))).json()).ownRun,null);
  await db.query(`UPDATE jt_invaders_runs SET completed_at=(date_trunc($1,now() AT TIME ZONE 'Europe/Berlin') AT TIME ZONE 'Europe/Berlin') WHERE id=$2`,[unit,ownId]);
  assert.ok((await (await call('leaderboard/?'+new URLSearchParams({...selected,period,ownRun:ownId}))).json()).ownRun);
 }
 const exp=await (await call('tickets/','POST',{board:selected,seed:43})).json();await db.query("UPDATE jt_invaders_tickets SET expires_at=now()-interval '1 second'");
 assert.equal((await call('runs/','POST',{ticket:exp.ticket,result})).status,409);
 const columns=await db.query("SELECT column_name FROM information_schema.columns WHERE table_name='jt_invaders_runs'");assert.equal(columns.rows.some(r=>/name|user|ip|device/.test(r.column_name)),false);
 const original=config.games.enabled;config.games.enabled=false;try{assert.equal((await call('leaderboard/?'+query)).status,503);}finally{config.games.enabled=original;}
 await db.query('UPDATE jt_rate_limits SET hits=600 WHERE key_hash=$1',[digest(config.secret,'invaders:rate:requests:127.0.0.1')]);const limited=await call('leaderboard/?'+query);assert.equal(limited.status,429);assert.equal(limited.headers.get('retry-after'),'900');
});

test('Robby level boards: voluntary publication, ranking ties, top100, period boundaries and ticket isolation',async()=>{
 await db.query('DELETE FROM jt_rate_limits');
 const selected={game:'robby-quest',mode:'level',track:'level-20',ruleset:'workshop-v1'},origin='https://games.jacktools.net';
 const call=(path:string,method='GET',body?:unknown)=>request('games/robby/'+path,method,body,undefined,{Origin:origin});
 const query=new URLSearchParams({...selected,period:'all'});
 assert.equal((await request('games/robby/leaderboard?'+query)).status,403);
 assert.equal((await call('tickets/','POST',{board:{...selected,track:'level-101'}})).status,400);
 const result={points:1000,steps:80,elapsedMs:18000};
 const previewBody={board:selected,period:'all',...result};
 const overviewQuery=new URLSearchParams({game:selected.game,mode:selected.mode,ruleset:selected.ruleset,period:'all'});
 const initial=await (await call('overview/?'+overviewQuery)).json();assert.equal(initial.levels.length,100);assert.ok(initial.levels.every((l:{level:number;entries:unknown[]},i:number)=>l.level===i&&l.entries.length===0));
 assert.equal((await call('overview/?'+overviewQuery+'&track=level-20')).status,400);
 const preview=await (await call('preview/','POST',previewBody)).json();assert.equal(preview.rank,1);assert.equal(preview.entries[0].isOwn,true);
 assert.equal((await db.query('SELECT count(*)::int AS n FROM jt_robby_runs')).rows[0].n,0);
 const started=await call('tickets/','POST',{board:selected});assert.equal(started.status,201);const {ticket}=await started.json();assert.equal(started.headers.get('set-cookie'),null);
 assert.equal((await call('runs/','POST',{ticket,result})).status,400);
 await db.query("UPDATE jt_robby_tickets SET started_at=now()-interval '30 seconds'");
 assert.equal((await call('runs/','POST',{ticket,result:{...result,points:1425}})).status,400);
 const published=await Promise.all([call('runs/','POST',{ticket,result}),call('runs/','POST',{ticket,result})]);for(const r of published)assert.equal(r.status,201);
 const ids=await Promise.all(published.map(r=>r.json()));assert.equal(ids[0].runId,ids[1].runId);const ownId=ids[0].runId;
 assert.equal((await db.query('SELECT count(*)::int AS n FROM jt_robby_runs')).rows[0].n,1);
 assert.equal((await request('games/invaders/runs/','POST',{ticket,result},undefined,{Origin:origin})).status,409);
 assert.equal((await call('preview/','POST',{...previewBody,name:'Alice'})).status,400);
 assert.equal((await call('leaderboard/?'+query+'&name=Alice')).status,400);
 assert.equal((await call('leaderboard/?'+query.toString().replace('period=all','period=rolling'))).status,400);
 await db.query(`INSERT INTO jt_robby_runs(id,game,mode,track,ruleset,points,steps,elapsed_ms,completed_at)
 SELECT md5('robby-fixture-'||n)::uuid,'robby-quest','level','level-20','workshop-v1',1100,10+n,18000,now()-interval '1 minute' FROM generate_series(1,105) n`);
 const top=await (await call('leaderboard/?'+query+'&ownRun='+ownId)).json();assert.equal(top.entries.length,100);assert.equal(top.ownRun.rank,106);
 assert.deepEqual(Object.keys(top.entries[0]).sort(),['rank','points','steps','elapsedMs','isOwn'].sort());
 const middle=await (await call('preview/','POST',{...previewBody,points:1100,steps:63,elapsedMs:18000})).json();assert.equal(middle.rank,54);assert.deepEqual(middle.entries.map((r:{rank:number})=>r.rank),[52,53,54,55,56]);
 assert.equal((await db.query('SELECT count(*)::int AS n FROM jt_robby_runs')).rows[0].n,106);
 // Equal points: fewer own steps, shorter active simulation, earlier publication.
 await db.query(`INSERT INTO jt_robby_runs(id,game,mode,track,ruleset,points,steps,elapsed_ms,completed_at)
 VALUES ('cccccccc-0000-0000-0000-000000000001','robby-quest','level','level-20','workshop-v1',1400,50,18000,now()-interval '10 seconds'),
 ('cccccccc-0000-0000-0000-000000000002','robby-quest','level','level-20','workshop-v1',1400,49,18180,now()-interval '9 seconds'),
 ('cccccccc-0000-0000-0000-000000000003','robby-quest','level','level-20','workshop-v1',1400,49,18000,now()-interval '8 seconds')`);
 const ties=await (await call('leaderboard/?'+query)).json();assert.deepEqual(ties.entries.slice(0,3).map((r:{steps:number;elapsedMs:number})=>[r.steps,r.elapsedMs]),[[49,18000],[49,18180],[50,18000]]);
 await db.query("UPDATE jt_robby_runs SET ruleset='old' WHERE id='cccccccc-0000-0000-0000-000000000003'");assert.equal((await (await call('leaderboard/?'+query)).json()).entries[0].elapsedMs,18180);
 assert.equal((await (await call('leaderboard/?'+query.toString().replace('level-20','level-01'))).json()).entries.length,0);
 for(const [period,unit] of [['today','day'],['week','week'],['month','month']]){
  await db.query(`UPDATE jt_robby_runs SET completed_at=(date_trunc($1,now() AT TIME ZONE 'Europe/Berlin') AT TIME ZONE 'Europe/Berlin')-interval '1 millisecond' WHERE id=$2`,[unit,ownId]);
  assert.equal((await (await call('leaderboard/?'+new URLSearchParams({...selected,period,ownRun:ownId}))).json()).ownRun,null);
  await db.query(`UPDATE jt_robby_runs SET completed_at=(date_trunc($1,now() AT TIME ZONE 'Europe/Berlin') AT TIME ZONE 'Europe/Berlin') WHERE id=$2`,[unit,ownId]);
  assert.ok((await (await call('leaderboard/?'+new URLSearchParams({...selected,period,ownRun:ownId}))).json()).ownRun);
 }
 for(const period of ['today','week','month','all']){
  const overview=await (await call('overview/?'+new URLSearchParams({game:selected.game,mode:selected.mode,ruleset:selected.ruleset,period}))).json();
  const detail=await (await call('leaderboard/?'+new URLSearchParams({...selected,period}))).json();
  assert.deepEqual(overview.levels[19].entries,detail.entries.slice(0,3));assert.equal(overview.levels[0].entries.length,0);
 }
 const exp=await (await call('tickets/','POST',{board:selected})).json();await db.query("UPDATE jt_robby_tickets SET expires_at=now()-interval '1 second'");assert.equal((await call('runs/','POST',{ticket:exp.ticket,result})).status,409);
 const columns=await db.query("SELECT column_name FROM information_schema.columns WHERE table_name='jt_robby_runs'");assert.equal(columns.rows.some(r=>/name|user|ip|device/.test(r.column_name)),false);
 const original=config.games.enabled;config.games.enabled=false;try{assert.equal((await call('leaderboard/?'+query)).status,503);}finally{config.games.enabled=original;}
 await db.query('UPDATE jt_rate_limits SET hits=600 WHERE key_hash=$1',[digest(config.secret,'robby:rate:requests:127.0.0.1')]);const limited=await call('leaderboard/?'+query);assert.equal(limited.status,429);assert.equal(limited.headers.get('retry-after'),'900');
});

test('Robby expansion accepts level 100, keeps original boards and rejects invalid tracks',async()=>{
 await db.query('DELETE FROM jt_rate_limits');
 const origin='https://games.jacktools.net',selected={game:'robby-quest',mode:'level',track:'level-100',ruleset:'workshop-v1'};
 const call=(path:string,method='GET',body?:unknown)=>request('games/robby/'+path,method,body,undefined,{Origin:origin});
 const original=await db.query("SELECT count(*)::int AS n FROM jt_robby_runs WHERE track='level-20'");
 for(const track of ['level-101','level-000','level-0100'])assert.equal((await call('tickets/','POST',{board:{...selected,track}})).status,400);
 const started=await call('tickets/','POST',{board:selected});assert.equal(started.status,201);const {ticket}=await started.json();
 await db.query("UPDATE jt_robby_tickets SET started_at=now()-interval '1 hour' WHERE track='level-100'");
 const result={points:1850,steps:100,elapsedMs:36000};
 assert.equal((await call('preview/','POST',{board:selected,period:'all',...result,points:1875})).status,400);
 const published=await call('runs/','POST',{ticket,result});assert.equal(published.status,201);
 const {runId}=await published.json();
 try{
  const overview=await (await call('overview/?'+new URLSearchParams({game:selected.game,mode:selected.mode,ruleset:selected.ruleset,period:'all'}))).json();
  assert.equal(overview.levels.length,100);assert.equal(overview.levels[99].level,99);assert.equal(overview.levels[99].entries[0].points,1850);
  assert.equal((await db.query("SELECT count(*)::int AS n FROM jt_robby_runs WHERE track='level-20'")).rows[0].n,original.rows[0].n);
 }finally{await db.query('DELETE FROM jt_robby_tickets WHERE submitted_run_id=$1',[runId]);await db.query('DELETE FROM jt_robby_runs WHERE id=$1',[runId]);}
});

test('JackDoku global ranking validates exact puzzles, is anonymous, idempotent and isolates assistance/difficulties/calendar periods',async()=>{
 const {dokuSolution}=await import('./doku-fixture.js');
 const origin='https://games.jacktools.net',board={game:'jackdoku',mode:'random',track:'easy',ruleset:'sudoku-v1'};
 const call=(path:string,method='GET',body?:unknown)=>request('games/doku/'+path,method,body,undefined,{Origin:origin});
 const query=new URLSearchParams({...board,period:'all'});
 assert.equal((await call('leaderboard/?'+query)).status,200);
 assert.deepEqual((await (await call('leaderboard/?'+query)).json()).entries,[]);
 assert.equal((await request('games/doku/tickets/','POST',{board,seed:42},undefined,{Origin:'https://evil.test'})).status,403);
 assert.equal((await call('tickets/','POST',{board,seed:-1})).status,400);
 assert.equal((await call('tickets/','POST',{board:{...board,track:'daily'},seed:42})).status,400);
 const ticketReply=await call('tickets/','POST',{board,seed:42});assert.equal(ticketReply.status,201);
 const {ticket}=await ticketReply.json();assert.match(ticket,/^[a-f0-9]{64}$/);
 const metrics={elapsedMs:240000,checks:0,hints:0},result={...metrics,solution:dokuSolution('easy',42)};
 const before=(await db.query('SELECT count(*)::int AS n FROM jt_doku_runs')).rows[0].n;
 const preview=await (await call('preview/','POST',{board,period:'all',...metrics})).json();assert.equal(preview.rank,1);assert.equal(preview.entries[0].isOwn,true);
 assert.equal((await db.query('SELECT count(*)::int AS n FROM jt_doku_runs')).rows[0].n,before);
 assert.equal((await call('runs/','POST',{ticket,result:{...result,solution:'1'.repeat(81)}})).status,400);
 assert.equal((await call('runs/','POST',{ticket,result})).status,400); // Cannot claim more active time than the ticket's age.
 await db.query("UPDATE jt_doku_tickets SET started_at=now()-interval '1 hour'");
 const [submit,retry]=await Promise.all([call('runs/','POST',{ticket,result}),call('runs/','POST',{ticket,result})]);assert.equal(submit.status,201);assert.equal(retry.status,201);const {runId}=await submit.json();assert.equal((await retry.json()).runId,runId);
 assert.equal((await (await call('runs/','POST',{ticket,result})).json()).runId,runId);
 assert.equal((await db.query('SELECT count(*)::int AS n FROM jt_doku_runs')).rows[0].n,before+1);
 // Tier is more important than speed; time is more important than assistance count within a tier.
 await db.query(`INSERT INTO jt_doku_runs(id,game,mode,track,ruleset,elapsed_ms,checks,hints) VALUES
 ('dddddddd-0000-0000-0000-000000000001','jackdoku','random','easy','sudoku-v1',300000,0,0),
 ('dddddddd-0000-0000-0000-000000000002','jackdoku','random','easy','sudoku-v1',20000,8,0),
 ('dddddddd-0000-0000-0000-000000000003','jackdoku','random','easy','sudoku-v1',20000,2,0),
 ('dddddddd-0000-0000-0000-000000000004','jackdoku','random','easy','sudoku-v1',40000,1,0),
 ('dddddddd-0000-0000-0000-000000000005','jackdoku','random','easy','sudoku-v1',10000,0,1),
 ('dddddddd-0000-0000-0000-000000000006','jackdoku','random','easy','sudoku-v1',10000,2,2),
 ('dddddddd-0000-0000-0000-000000000007','jackdoku','random','hard','sudoku-v1',1000,0,0),
 ('dddddddd-0000-0000-0000-000000000008','jackdoku','random','easy','old',1000,0,0)`);
 let data=await (await call('leaderboard/?'+query+'&ownRun='+runId)).json();
 assert.deepEqual(data.entries.map((r:{tier:number})=>r.tier),[0,0,1,1,1,2,2]);
 assert.deepEqual(data.entries.map((r:{checks:number})=>r.checks),[0,0,2,8,1,0,2]);assert.equal(data.ownRun.rank,1);
 assert.deepEqual(Object.keys(data.entries[0]).sort(),['checks','elapsedMs','hints','isOwn','rank','tier']);
 const neighbors=await (await call('preview/','POST',{board,period:'all',elapsedMs:30000,checks:1,hints:0})).json();
 assert.equal(neighbors.rank,5);assert.equal(neighbors.entries.length,5);assert.equal(neighbors.entries.filter((r:{isOwn:boolean})=>r.isOwn).length,1);
 for(const [period,unit] of [['today','day'],['week','week'],['month','month']]){
  await db.query(`UPDATE jt_doku_runs SET completed_at=(date_trunc($1,now() AT TIME ZONE 'Europe/Berlin') AT TIME ZONE 'Europe/Berlin')-interval '1 millisecond' WHERE id=$2`,[unit,runId]);
  const q=new URLSearchParams({...board,period,ownRun:runId});assert.equal((await (await call('leaderboard/?'+q)).json()).ownRun,null);
  await db.query(`UPDATE jt_doku_runs SET completed_at=(date_trunc($1,now() AT TIME ZONE 'Europe/Berlin') AT TIME ZONE 'Europe/Berlin') WHERE id=$2`,[unit,runId]);
  assert.ok((await (await call('leaderboard/?'+q)).json()).ownRun);
 }
 await db.query(`INSERT INTO jt_doku_runs(id,game,mode,track,ruleset,elapsed_ms,checks,hints)
 SELECT md5('doku-fixture-'||n)::uuid,'jackdoku','random','easy','sudoku-v1',1000+n,0,0 FROM generate_series(1,105) n`);
 data=await (await call('leaderboard/?'+query+'&ownRun='+runId)).json();assert.equal(data.entries.length,100);assert.equal(data.ownRun.rank,106);
 assert.equal((await db.query('SELECT count(*)::int AS n FROM jt_doku_runs')).rows[0].n,114);
 assert.equal((await call('leaderboard/?'+new URLSearchParams({...board,period:'yesterday'}))).status,400);
 const expired=await (await call('tickets/','POST',{board,seed:42})).json();await db.query("UPDATE jt_doku_tickets SET expires_at=now()-interval '1 second'");
 assert.equal((await call('runs/','POST',{ticket:expired.ticket,result})).status,409);
 const enabled=config.games.enabled;config.games.enabled=false;try{assert.equal((await call('leaderboard/?'+query)).status,503);}finally{config.games.enabled=enabled;}
 const columns=await db.query("SELECT column_name FROM information_schema.columns WHERE table_name='jt_doku_runs'");assert.equal(columns.rows.some(r=>/name|user|ip|device|solution/.test(r.column_name)),false);
 await db.query('UPDATE jt_rate_limits SET hits=600 WHERE key_hash=$1',[digest(config.secret,'doku:rate:requests:127.0.0.1')]);const limited=await call('leaderboard/?'+query);assert.equal(limited.status,429);assert.equal(limited.headers.get('retry-after'),'900');
});

test('JackDoku daily definitions persist across concurrent reads, bind exact puzzles and isolate repeat attempts and midnight results',async()=>{
 await db.query('DELETE FROM jt_rate_limits');
 const {dokuSolution}=await import('./doku-fixture.js');const {dokuDay}=await import('../src/doku-calendar.js');
 const call=(path:string,method='GET',body?:unknown)=>request('games/doku/'+path,method,body,undefined,{Origin:'https://games.jacktools.net'});
 const definitions=await Promise.all(Array.from({length:6},async()=>{const r=await call('daily/');assert.equal(r.status,200);return r.json();}));
 const task=definitions[0];for(const other of definitions)assert.deepEqual(other,task);
 assert.equal(task.day,dokuDay());assert.equal(task.timezone,'Europe/Berlin');assert.equal((await db.query('SELECT count(*)::int AS n FROM jt_doku_daily')).rows[0].n,1);
 assert.equal((await call('daily/?day=2099-12-31')).status,400);
 const board={game:'jackdoku',mode:'daily',track:task.difficulty,ruleset:task.ruleset,day:task.day};
 assert.equal((await call('tickets/','POST',{board,seed:(task.seed+1)>>>0})).status,400);
 assert.equal((await call('tickets/','POST',{board:{...board,track:task.difficulty==='easy'?'hard':'easy'},seed:task.seed})).status,400);
 const runs=(await db.query('SELECT count(*)::int AS n FROM jt_doku_runs')).rows[0].n;
 const result={elapsedMs:240000,checks:1,hints:0,solution:dokuSolution(task.difficulty,task.seed)};
 const preview=await (await call('preview/','POST',{board,period:'all',elapsedMs:result.elapsedMs,checks:result.checks,hints:result.hints})).json();assert.equal(preview.rank,1);
 assert.equal((await db.query('SELECT count(*)::int AS n FROM jt_doku_runs')).rows[0].n,runs);
 const ids:string[]=[];
 for(let attempt=0;attempt<2;attempt++){
  const started=await call('tickets/','POST',{board,seed:task.seed});assert.equal(started.status,201);const {ticket}=await started.json();
  await db.query("UPDATE jt_doku_tickets SET started_at=now()-interval '1 hour' WHERE mode='daily'");
  const submitted=await call('runs/','POST',{ticket,result});assert.equal(submitted.status,201);const {runId}=await submitted.json();ids.push(runId);
  assert.equal((await (await call('runs/','POST',{ticket,result})).json()).runId,runId);
 }
 assert.notEqual(ids[0],ids[1]);
 const query=new URLSearchParams({...board,period:'all',ownRun:ids[1]});const daily=await (await call('leaderboard/?'+query)).json();assert.equal(daily.entries.length,2);assert.equal(daily.ownRun.rank,2);
 const random=await (await call('leaderboard/?'+new URLSearchParams({game:'jackdoku',mode:'random',track:task.difficulty,ruleset:task.ruleset,period:'all'}))).json();assert.ok(random.entries.every((e:{isOwn:boolean;checks:number;elapsedMs:number})=>!(e.checks===1&&e.elapsedMs===240000)));
 assert.equal((await call('leaderboard/?'+new URLSearchParams({...board,period:'today'}))).status,400);
 // A saved older challenge can finish or be retried later, but never changes its own date or seed.
 const oldDay=task.day==='2026-01-01'?'2025-12-30':'2026-01-01';
 await db.query('INSERT INTO jt_doku_daily(day,difficulty,seed,ruleset) VALUES($1,$2,$3,$4)',[oldDay,'easy',42,'sudoku-v1']);
 const oldBoard={...board,day:oldDay,track:'easy'},oldTicket=await (await call('tickets/','POST',{board:oldBoard,seed:42})).json();
 await db.query("UPDATE jt_doku_tickets SET started_at=now()-interval '1 day' WHERE mode='daily'");
 const old=await call('runs/','POST',{ticket:oldTicket.ticket,result:{...result,solution:dokuSolution('easy',42)}});assert.equal(old.status,201);
 const oldList=await (await call('leaderboard/?'+new URLSearchParams({...oldBoard,period:'all'}))).json();assert.equal(oldList.entries.length,1);
 assert.equal((await (await call('leaderboard/?'+query)).json()).entries.length,2);
 assert.deepEqual(await (await call('daily/')).json(),task);
});

test('CalcuFighter PostgreSQL migration, replay, concurrent publication, calendar boards and anonymous recent feed',async()=>{
 const send=(path:string,method='GET',body?:unknown)=>request('games/calcu-fighter/'+path,method,body,undefined,{Origin:config.games.origins[0]});
 assert.ok((await db.query("SELECT name FROM jt_schema_migrations WHERE name='011_calcu_fighter.sql'")).rowCount);
 const seed=42,answers=fighterQuestions(seed,'easy').map(q=>({choice:q.value,ms:1234}));
 const started=await send('tickets','POST',{difficulty:'easy',seed});assert.equal(started.status,201);
 const ticket=(await started.json()).ticket;
 const stored=(await db.query('SELECT * FROM jt_calcu_tickets')).rows;assert.equal(stored.length,1);assert.notEqual(stored[0].token_hash,ticket);
 assert.equal((await send('runs','POST',{ticket,answers})).status,400,'an instant invented elapsed time is rejected');
 await db.query("UPDATE jt_calcu_tickets SET started_at=now()-interval '5 minutes'");
 const submissions=await Promise.all([send('runs','POST',{ticket,answers}),send('runs','POST',{ticket,answers})]);
 assert.ok(submissions.every(r=>r.status===201));const ids=await Promise.all(submissions.map(r=>r.json()));assert.equal(ids[0].runId,ids[1].runId);
 assert.equal((await db.query('SELECT * FROM jt_calcu_runs')).rowCount,1);
 assert.deepEqual((await db.query('SELECT correct,response_ms FROM jt_calcu_runs')).rows,[{correct:10,response_ms:12340}]);
 const before=(await db.query('SELECT count(*) FROM jt_calcu_runs')).rows[0].count;
 const preview=await send('preview','POST',{difficulty:'easy',correct:9,responseMs:10000});assert.equal(preview.status,200);
 const proposed=await preview.json();assert.equal(proposed.rank,2);assert.equal(proposed.entries.find((r:any)=>r.isOwn).rank,2);
 assert.equal((await db.query('SELECT count(*) FROM jt_calcu_runs')).rows[0].count,before,'preview never persists');
 for(const difficulty of ['easy','medium','hard'])for(const period of ['today','week','month','all']){
  const response=await send('leaderboard?'+new URLSearchParams({difficulty,period}));assert.equal(response.status,200);
  const body=await response.json();assert.equal(body.entries.length,difficulty==='easy'?1:0);
 }
 // Enough results to exercise the display cap, stable ties, period boundaries,
 // recent mixed belts and exclusion of obsolete/future results on real SQL.
 for(let i=0;i<105;i++)await db.query("INSERT INTO jt_calcu_runs(id,difficulty,ruleset,correct,response_ms,completed_at) VALUES($1,'easy',$2,9,$3,now()-interval '1 minute')",[randomUUID(),FIGHTER_RULESET,10000+i]);
 await db.query("INSERT INTO jt_calcu_runs(id,difficulty,ruleset,correct,response_ms,completed_at) VALUES($1,'easy',$2,10,10,date_trunc('month',now() AT TIME ZONE 'Europe/Berlin') AT TIME ZONE 'Europe/Berlin'-interval '1 second')",[randomUUID(),FIGHTER_RULESET]);
 for(const [ruleset,age] of [[FIGHTER_RULESET,'1 day'],['old-v0','-1 second']])await db.query("INSERT INTO jt_calcu_runs(id,difficulty,ruleset,correct,response_ms,completed_at) VALUES($1,'easy',$2,10,10,now()+$3::interval)",[randomUUID(),ruleset,age]);
 await db.query("INSERT INTO jt_calcu_runs(id,difficulty,ruleset,correct,response_ms) VALUES($1,'hard',$2,8,40000)",[randomUUID(),FIGHTER_RULESET]);
 const all=await (await send('leaderboard?difficulty=easy&period=all')).json();assert.equal(all.entries.length,100);assert.equal(all.entries[0].responseMs,10);assert.equal(all.entries[1].responseMs,12340);
 const today=await (await send('leaderboard?difficulty=easy&period=today')).json();assert.equal(today.entries[0].responseMs,12340);
 const recent=await (await send('recent')).json();assert.equal(recent.entries.length,10);assert.equal(recent.entries[0].difficulty,'hard');assert.equal(recent.entries[0].rank,1);
 for(const entry of recent.entries){for(const forbidden of ['id','ticket','seed','ip','username'])assert.equal(entry[forbidden],undefined);assert.ok(Date.parse(entry.publishedAt)<=Date.now());}
 const invalid=await send('runs','POST',{ticket,answers:answers.map(a=>({...a,choice:9999}))});assert.equal(invalid.status,400);
});

test('public recent feeds mix boards chronologically, use exact all-time ranks and expose only ten voluntary publications',async()=>{
 const getGame=(path:string)=>request(path,'GET',undefined,undefined,{Origin:config.games.origins[0]});
 const configs=[
  {key:'racer',table:'jt_racer_runs',boards:[['jacktools-racer','endless','procedural','endless-v1'],['jacktools-racer','circuit','neon-ring','neon-ring-v1'],['jacktools-racer','circuit','jacktools-speedway','speedway-v1']],columns:['seed','points','distance_mm','checkpoints'],values:(i:number)=>[42,10000+i,1000000+i,1]},
  {key:'invaders',table:'jt_invaders_runs',boards:[['jackinvaders','classic','formation','classic3d-v3']],columns:['seed','points','wave','kills'],values:(i:number)=>[42,10000+i,2,40]},
  {key:'robby',table:'jt_robby_runs',boards:[['robby-quest','level','level-01','workshop-v1'],['robby-quest','level','level-60','workshop-v1']],columns:['points','steps'],values:(i:number)=>[800,100-i%12]},
  {key:'doku',table:'jt_doku_runs',boards:[['jackdoku','random','easy','sudoku-v1'],['jackdoku','random','hard','sudoku-v1'],['jackdoku','daily','medium','sudoku-v1']],columns:['checks','hints','challenge_day'],values:(i:number)=>[i%2,0,i%3===2?'2024-12-30':null]},
 ];
 await db.query("INSERT INTO jt_doku_daily(day,difficulty,seed,ruleset) VALUES('2024-12-30','medium',42,'sudoku-v1') ON CONFLICT DO NOTHING");
 for(const c of configs){
  // The integration runner refuses existing databases and owns this temporary cluster.
  await db.query(`DELETE FROM ${c.table.replace('_runs','_tickets')}`);await db.query(`DELETE FROM ${c.table}`);
  async function insert(i:number,age:number,selected=c.boards[i%c.boards.length],ruleset=selected[3]){
   const id=randomUUID();const columns=['id','game','mode','track','ruleset','elapsed_ms','completed_at',...c.columns];
   const params=[id,...selected.slice(0,3),ruleset,10000+i,...c.values(i)];
   const slots=['$1','$2','$3','$4','$5','$6',`now()-interval '${age} seconds'`,...c.columns.map((_,n)=>'$'+(7+n))];
   await db.query(`INSERT INTO ${c.table}(${columns.join(',')}) VALUES(${slots.join(',')})`,params);return id;
  }
  // Older stronger performances may place a recent run far below Top 100.
  if(c.key==='racer')for(let i=100;i<210;i++)await insert(i,7200+i,c.boards[0]);
  for(let i=11;i>=0;i--)await insert(i,10+i);
  await insert(300,-86400,c.boards[0]);await insert(301,1,c.boards[0],'obsolete-v0');
  const response=await getGame('games/'+c.key+'/recent/');assert.equal(response.status,200);assert.equal(response.headers.get('set-cookie'),null);
  const feed=await response.json();assert.equal(feed.entries.length,10);assert.ok(feed.entries.every((e:any,i:number)=>e.elapsedMs===10000+i));
  for(const entry of feed.entries){
   assert.equal(typeof entry.publishedAt,'string');assert.ok(Number.isFinite(Date.parse(entry.publishedAt)));assert.ok(entry.rank>=1);
   for(const forbidden of ['id','seed','ticket','token_hash','ip','username'])assert.equal(entry[forbidden],undefined);
   const stored=(await db.query(`SELECT id FROM ${c.table} WHERE elapsed_ms=$1 AND ruleset=$2`,[entry.elapsedMs,entry.board.ruleset])).rows[0];
   const query=new URLSearchParams({...entry.board,period:'all',ownRun:stored.id});
   const board=await (await getGame('games/'+c.key+'/leaderboard/?'+query)).json();assert.equal(entry.rank,board.ownRun.rank);
  }
  if(c.key==='racer'){assert.ok(feed.entries[0].rank>100);assert.equal(new Set(feed.entries.map((e:any)=>e.board.track)).size,3);}
  if(c.key==='robby')assert.equal(new Set(feed.entries.map((e:any)=>e.board.track)).size,2);
  if(c.key==='doku'){assert.equal(new Set(feed.entries.map((e:any)=>e.board.mode)).size,2);assert.equal(feed.entries[2].board.day,'2024-12-30');}
  assert.equal((await getGame('games/'+c.key+'/recent/?track=anything')).status,400);
 }
 const original=config.games.enabled;config.games.enabled=false;try{for(const c of configs)assert.equal((await getGame('games/'+c.key+'/recent/')).status,503);}finally{config.games.enabled=original;}
});
