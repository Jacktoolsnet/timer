import {test} from 'node:test';
import assert from 'node:assert/strict';
import type {AddressInfo} from 'node:net';
import {createApp} from '../src/app.js';
import {loadConfig} from '../src/config.js';
import type {Database} from '../src/database.js';
const config=loadConfig({ROOT_USERNAME:'root',ROOT_PASSWORD:'status-test-password!',SESSION_SECRET:'status-test-session-secret-over-32-characters',TV_ENABLED:'false'});
for(const connected of [true,false]){
 test('public HTML status page: database '+(connected?'connected':'unavailable'),async()=>{
  const db={query:async(sql:string)=>{
   assert.equal(sql,'SELECT 1');
   if(!connected)throw new Error('password=private-secret db-host=internal-host');
   return {rows:[{'?column?':1}]};
  }} as unknown as Database;
  const app=await createApp(config,db),server=app.listen(0,'127.0.0.1');
  await new Promise<void>(resolve=>server.once('listening',resolve));
  try{
   const origin='http://127.0.0.1:'+(server.address() as AddressInfo).port;
   const response=await fetch(origin+'/'),html=await response.text();
   assert.equal(response.status,connected?200:503);
   assert.match(response.headers.get('content-type')||'',/text\/html/);
   assert.equal(response.headers.get('cache-control'),'no-store');
   assert.equal(response.headers.get('x-robots-tag'),'noindex');
   const nonce=html.match(/<style nonce="([^"]+)"/)?.[1];assert.ok(nonce);
   assert.ok(response.headers.get('content-security-policy')?.includes("'nonce-"+nonce+"'"));
   assert.match(html,/Server is running/);
   assert.ok(html.includes('href="/en/licenses/"'));
   assert.ok(html.includes('Open source &amp; licenses'));
   assert.ok(html.includes('font-weight:650;text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:.2em'));
   assert.ok(html.includes('a:hover{text-decoration-thickness:2px}'));
   assert.ok(html.includes(connected?'Database connection established':'Database temporarily unavailable'));
   assert.match(html,/http-equiv="refresh" content="15"/);
   assert.ok(!html.includes('private-secret'));assert.ok(!html.includes('internal-host'));
   assert.ok(!html.includes(config.rootPassword));assert.ok(!html.includes(config.secret));
   assert.ok(!html.includes('<script'));assert.ok(!response.headers.has('set-cookie'));
   assert.equal((await fetch(origin+'/health/live')).status,200);
   assert.equal((await fetch(origin+'/health/ready')).status,connected?200:503);
  }finally{await new Promise<void>(resolve=>server.close(()=>resolve()));}
 });
}

test('local license pages and stylesheet are public, script-free and available without the database',async()=>{
 const {execFileSync}=await import('node:child_process');
 const {fileURLToPath}=await import('node:url');
 execFileSync(process.execPath,['--experimental-strip-types','scripts/generate-licenses.mjs'],{cwd:fileURLToPath(new URL('../',import.meta.url)),stdio:'pipe'});
 let databaseCalls=0;
 const db={query:async()=>{databaseCalls++;throw new Error('Database offline');}} as unknown as Database;
 const app=await createApp(config,db),server=app.listen(0,'127.0.0.1');
 await new Promise<void>(resolve=>server.once('listening',resolve));
 try{
  const origin='http://127.0.0.1:'+(server.address() as AddressInfo).port;
  const redirect=await fetch(origin+'/licenses/',{redirect:'manual'});
  assert.equal(redirect.status,302);assert.equal(redirect.headers.get('location'),'/en/licenses/');
  for(const [lang,title] of [['de','Open Source &amp; Lizenzen'],['en','Open source &amp; licenses'],['fr','Open source &amp; licences'],['es','Código abierto y licencias']]){
   const response=await fetch(origin+'/'+lang+'/licenses/'),html=await response.text();
   assert.equal(response.status,200);assert.match(response.headers.get('content-type')||'',/text\/html/);
   assert.ok(html.includes('<html lang="'+lang+'">'));assert.ok(html.includes(title));
   assert.ok(html.includes('express'));assert.ok(html.includes('nodemailer'));assert.ok(html.includes('Copyright'));
   assert.ok(html.includes('https://github.com/expressjs/express'));
   assert.ok(html.includes('href="/licenses/style.css"'));
   assert.ok(!html.includes('<script'));assert.ok(!html.includes('http-equiv="refresh"'));
   assert.ok(!html.includes(config.rootPassword));assert.ok(!html.includes(config.secret));
   assert.ok(response.headers.get('content-security-policy')?.includes("style-src 'self'"));
   assert.equal(response.headers.get('x-robots-tag'),'noindex');assert.ok(!response.headers.has('set-cookie'));
  }
  const style=await fetch(origin+'/licenses/style.css');assert.equal(style.status,200);
  assert.match(style.headers.get('content-type')||'',/text\/css/);
  assert.ok((await style.text()).includes('prefers-color-scheme:dark'));
  assert.equal((await fetch(origin+'/xx/licenses/')).status,404);
  assert.equal((await fetch(origin+'/en/licenses/.env')).status,404);
  assert.equal((await fetch(origin+'/licenses/package.json')).status,404);
  assert.equal(databaseCalls,0);
 }finally{await new Promise<void>(resolve=>server.close(()=>resolve()));}
});
