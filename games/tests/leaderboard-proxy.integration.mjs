/** Real Astro proxy regression, with disposable upstream and frontend ports.
 * Never contacts the configured backend or a real database.
 */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {setTimeout as sleep} from 'node:timers/promises';
import {createLeaderboardApi} from '../src/lib/racer-leaderboard.ts';
const root=fileURLToPath(new URL('../',import.meta.url));
const listen=async(server)=>{await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));return server.address().port;};
test('real Astro dev server proxies list/start/submit with trailing slashes and preserves Origin and JSON bodies',{timeout:90000},async()=>{
 const calls=[];
 const upstream=createServer(async(req,res)=>{
  let raw='';for await(const part of req)raw+=part;
  const url=new URL(req.url,'http://upstream');
  calls.push({path:url.pathname,period:url.searchParams.get('period'),origin:req.headers.origin,method:req.method,body:raw?JSON.parse(raw):null});
  res.setHeader('Content-Type','application/json');
  if(url.pathname.endsWith('/tickets/')){res.statusCode=201;res.end(JSON.stringify({ticket:'b'.repeat(64)}));}
  else if(url.pathname.endsWith('/runs/')){res.statusCode=201;res.end(JSON.stringify({runId:'aaaaaaaa-0000-0000-0000-000000000001'}));}
  else if(url.pathname.endsWith('/preview/'))res.end(JSON.stringify({rank:1,entries:[{rank:1,points:0,distanceMm:0,isOwn:true}]}));
  else res.end(JSON.stringify({entries:[],ownRun:null}));
 });
 const upstreamPort=await listen(upstream);
 const reservation=createServer();const port=await listen(reservation);await new Promise(resolve=>reservation.close(resolve));
 const base='http://127.0.0.1:'+port;
 const child=spawn(process.execPath,['node_modules/astro/bin/astro.mjs','dev','--host','127.0.0.1','--port',String(port),'--ignore-lock'],{
  cwd:root,env:{...process.env,NODE_ENV:'development',PUBLIC_BACKEND_URL:'http://127.0.0.1:'+upstreamPort},stdio:['ignore','pipe','pipe'],
 });
 // Retain a bounded diagnostic without echoing environment variables.
 let log='';for(const stream of [child.stdout,child.stderr])stream.on('data',chunk=>{log=(log+chunk).slice(-4000);});
 try{
  let ready=false;
  for(let n=0;n<120;n++){
   if(child.exitCode!==null)throw Error('Astro exited before readiness: '+log);
   try{const r=await fetch(base+'/',{signal:AbortSignal.timeout(500)});if(r.ok){ready=true;break;}}catch{}
   await sleep(250);
  }
  assert.ok(ready,'Astro did not become ready: '+log);
  const request=(url,init)=>fetch(url,{...init,headers:{...init.headers,Origin:base}});
  const api=createLeaderboardApi(base,request);
  assert.deepEqual(await api.list('today'),{entries:[],ownRun:null});
  const ticket=await api.start(42);assert.equal(ticket,'b'.repeat(64));
  const result={points:0,distanceMm:0,checkpoints:0,elapsedMs:45000,overtakes:0,nearMisses:0,missions:0,collisions:0,maxSpeedKmh:0};
  assert.equal((await api.preview('today',result)).rank,1);
  assert.equal(await api.submit(ticket,result),'aaaaaaaa-0000-0000-0000-000000000001');
  assert.deepEqual(calls.map(c=>[c.path,c.method]),[
   ['/api/v1/games/racer/leaderboard/','GET'],['/api/v1/games/racer/tickets/','POST'],['/api/v1/games/racer/preview/','POST'],['/api/v1/games/racer/runs/','POST'],
  ]);
  assert.ok(calls.every(c=>c.origin===base));assert.equal(calls[0].period,'today');
  assert.equal(calls[1].body.seed,42);assert.deepEqual(calls[2].body,{board:{game:'jacktools-racer',mode:'endless',track:'procedural',ruleset:'endless-v1'},period:'today',points:0,distanceMm:0});assert.deepEqual(calls[3].body,{ticket,result});
 }finally{
  if(child.exitCode===null){
   const exited=new Promise(resolve=>child.once('exit',resolve));child.kill('SIGTERM');
   const timer=setTimeout(()=>child.kill('SIGKILL'),5000);timer.unref();await exited;clearTimeout(timer);
  }
  upstream.closeAllConnections();await new Promise(resolve=>upstream.close(resolve));
 }
});
