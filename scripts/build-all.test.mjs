import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildAll,runCommand,BuildStepError,PROJECTS} from './build-all.mjs';

test('completes each project including its ZIP before starting the next',async()=>{
 const calls=[],logs=[];
 await buildAll({run:async(command,args)=>calls.push({command,args}),log:message=>logs.push(message)});
 assert.equal(calls.length,PROJECTS.length*2+1);
 assert.deepEqual(calls[0].args,['--prefix','backend','run','deploy:zip']);
 PROJECTS.forEach((project,index)=>{
  assert.deepEqual(calls[index*2+1].args,['--prefix',project,'run','build']);
  assert.deepEqual(calls[index*2+2].args,['-u','scripts/package-dist.py',project]);
 });
 assert.ok(logs.at(-1).includes('backend/releases/jacktools-backend.zip'));
 assert.ok(logs.at(-1).includes('[FERTIG]'));assert.ok(logs.at(-1).includes('Exit-Code 0'));
});
test('build and ZIP failures are isolated, summarized and return failure after all projects',async()=>{
 const calls=[],logs=[];
 await assert.rejects(buildAll({run:async(command,args)=>{
  calls.push(args);
  if(args[1]==='scenescript')throw new BuildStepError('Build: scenescript',127);
  if(command==='python3'&&args.at(-1)==='company')throw new BuildStepError('ZIP: company',2);
 },log:message=>logs.push(message)}),error=>error.exitCode===1);
 assert.equal(calls.length,PROJECTS.length*2);
 assert.ok(!calls.some(args=>args[1]==='scripts/package-dist.py'&&args.at(-1)==='scenescript'));
 assert.deepEqual(calls.at(-1),['-u','scripts/package-dist.py','barcode']);
 assert.ok(logs.some(message=>message.includes('[FEHLERÜBERSICHT] 2/'+(PROJECTS.length+1))&&message.includes('scenescript')&&message.includes('company')));
 assert.ok(!logs.some(message=>message.includes('[FERTIG]')));
});
test('subprocesses settle on success, exit error and missing executable',async()=>{
 await runCommand(process.execPath,['-e','process.exit(0)'],'test');
 await assert.rejects(runCommand(process.execPath,['-e','process.exit(3)'],'test'),error=>error.exitCode===3);
 await assert.rejects(runCommand('/nonexistent/jacktools-build-command',[],'missing'),/missing/);
});
test('cancellation stops an active subprocess',async()=>{
 const controller=new AbortController();
 const running=runCommand(process.execPath,['-e','setInterval(()=>{},1000)'],'cancel',{signal:controller.signal});
 setTimeout(()=>controller.abort(),100);
 await assert.rejects(running,error=>error.exitCode===130);
});
test('a quiet subprocess prints a running indication and then exits normally',async(t)=>{
 const logs=[];
 t.mock.method(console,'log',message=>logs.push(message));
 await runCommand(process.execPath,['-e','setTimeout(()=>{},150)'],'quiet',{quietMs:25});
 assert.ok(logs.some(message=>message.includes('[AKTIV] quiet läuft weiterhin')));
});
test('an already cancelled command never starts',async()=>{
 const controller=new AbortController();controller.abort();
 await assert.rejects(runCommand('/nonexistent/never-started',[],'cancel',{signal:controller.signal}),error=>error.exitCode===130);
});


test('backend failure does not block websites and propagates cancellation signal',async()=>{
 const calls=[],logs=[],controller=new AbortController();
 await assert.rejects(buildAll({signal:controller.signal,run:async(command,args,label,options)=>{
  calls.push(args);assert.equal(options.signal,controller.signal);
  if(args[1]==='backend')throw new BuildStepError(label,7);
 },log:message=>logs.push(message)}),error=>error.exitCode===1);
 assert.equal(calls.length,PROJECTS.length*2+1);
 assert.deepEqual(calls.at(-1),['-u','scripts/package-dist.py','barcode']);
 assert.ok(!logs.some(message=>message.includes('[FERTIG]')));
});
test('cancellation stops the entire build without packaging or starting further projects',async()=>{
 const calls=[],controller=new AbortController();
 await assert.rejects(buildAll({signal:controller.signal,run:async(command,args)=>{
  calls.push(args);
  if(args[1]==='company')controller.abort();
 },log:()=>{}}),error=>error.exitCode===130);
 assert.equal(calls.length,2);
});
test('already cancelled full build starts no commands',async()=>{
 const controller=new AbortController();controller.abort();
 await assert.rejects(buildAll({signal:controller.signal,run:async()=>assert.fail('must not start'),log:()=>{}}),error=>error.exitCode===130);
});
