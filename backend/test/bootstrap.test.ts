import {test} from 'node:test';
import assert from 'node:assert/strict';
import type {Database} from '../src/database.js';
import {bootstrapRoot} from '../src/bootstrap.js';
import {verifyPassword} from '../src/security.js';
type User={id:string;username:string;password_hash:string;active:boolean;must_change_password:boolean;role:'root'|'admin';display_name:string;email:string};
const config={rootUsername:'root',rootPassword:'test-only-env-root-password!',rootEmail:'root@example.test'};
function fixture(){
 const state={users:[] as User[],sessions:[] as {user_id:string;token:string}[],events:[] as {id:string;action:string}[]};
 let failAudit=false;
 const query=async(sql:string,p:unknown[]=[])=>{
  let rows:unknown[]=[];
  if(sql.includes('pg_advisory_xact_lock'))return {rows,rowCount:1};
  if(sql.startsWith('SELECT id,username,password_hash'))rows=state.users.filter(u=>u.role==='root').map(u=>({...u}));
  else if(sql.startsWith('SELECT id FROM jt_users WHERE username='))rows=state.users.filter(u=>u.username===p[0]&&u.id!==p[1]).map(u=>({id:u.id}));
  else if(sql.startsWith('UPDATE jt_users SET username=')){
   const u=state.users.find(u=>u.id===p[2])!;u.username=String(p[0]);u.password_hash=String(p[1]);u.active=true;u.must_change_password=false;
  }else if(sql.startsWith('DELETE FROM jt_admin_sessions'))state.sessions=state.sessions.filter(s=>s.user_id!==p[0]);
  else if(sql.startsWith('INSERT INTO jt_users'))state.users.push({id:String(p[0]),username:String(p[1]),email:String(p[2]),display_name:String(p[1]),password_hash:String(p[3]),role:'root',active:true,must_change_password:false});
  else if(sql.startsWith('INSERT INTO jt_audit_events')){
   if(failAudit)throw Error('test transaction failure');
   state.events.push({id:String(p[0]),action:sql.includes('root_bootstrapped')?'root_bootstrapped':String(p[1])});
  }else throw Error('Unexpected SQL');
  return {rows,rowCount:rows.length};
 };
 const db={transaction:async(work:(client:{query:typeof query})=>Promise<unknown>)=>{
  const before=structuredClone(state);
  try{return await work({query});}catch(error){Object.assign(state,before);throw error;}
 }} as unknown as Database;
 const admin=():User=>({id:'10000000-0000-4000-8000-000000000001',username:'administrator',password_hash:'unchanged-admin-hash',active:true,must_change_password:true,role:'admin',display_name:'Administrator',email:'admin@example.test'});
 return {state,db,admin,failAudit:()=>failAudit=true};
}

test('first startup creates a salted root credential from ENV; unchanged startup preserves hash, identity and sessions',async()=>{
 const f=fixture();assert.equal(await bootstrapRoot(f.db,config),true);
 const root=f.state.users[0];assert.notEqual(root.password_hash,config.rootPassword);assert.ok(await verifyPassword(config.rootPassword,root.password_hash));
 assert.equal(root.username,config.rootUsername);assert.equal(root.email,config.rootEmail);
 f.state.sessions.push({user_id:root.id,token:'root-session'});const before=structuredClone(f.state);
 assert.equal(await bootstrapRoot(f.db,config),false);assert.deepEqual(f.state,before);
});
test('ENV password rotation synchronizes the existing root and revokes only its sessions, preserving profiles/admins',async()=>{
 const f=fixture();await bootstrapRoot(f.db,config);const root=f.state.users[0],id=root.id;
 root.display_name='Custom profile';root.email='profile@example.test';f.state.users.push(f.admin());
 f.state.sessions.push({user_id:id,token:'root-session'},{user_id:f.state.users[1].id,token:'admin-session'});
 const admin=structuredClone(f.state.users[1]);
 const changed={...config,rootPassword:'test-only-changed-env-password!'};
 assert.equal(await bootstrapRoot(f.db,changed),true);
 assert.equal(root.id,id);assert.ok(await verifyPassword(changed.rootPassword,root.password_hash));assert.equal(await verifyPassword(config.rootPassword,root.password_hash),false);
 assert.equal(root.display_name,'Custom profile');assert.equal(root.email,'profile@example.test');assert.deepEqual(f.state.users[1],admin);
 assert.deepEqual(f.state.sessions,[{user_id:admin.id,token:'admin-session'}]);assert.equal(f.state.events.at(-1)?.action,'root_synced');
 assert.equal(await bootstrapRoot(f.db,changed),false);
});
test('ENV username changes preserve the singleton root and password hash but revoke old sessions',async()=>{
 const f=fixture();await bootstrapRoot(f.db,config);const root=f.state.users[0],id=root.id,hash=root.password_hash;
 f.state.sessions.push({user_id:id,token:'old'});
 assert.equal(await bootstrapRoot(f.db,{...config,rootUsername:'renamed_root'}),true);
 assert.equal(f.state.users.length,1);assert.equal(root.id,id);assert.equal(root.username,'renamed_root');assert.equal(root.password_hash,hash);assert.deepEqual(f.state.sessions,[]);
});
test('username collisions fail without taking over an administrator or modifying any account/session',async()=>{
 const f=fixture();await bootstrapRoot(f.db,config);f.state.users.push(f.admin());f.state.sessions.push({user_id:f.state.users[0].id,token:'root-session'});
 const before=structuredClone(f.state);
 await assert.rejects(bootstrapRoot(f.db,{...config,rootUsername:'administrator',rootPassword:'test-only-new-password!'}),/Invalid ROOT_USERNAME/);assert.deepEqual(f.state,before);
 const fresh=fixture();fresh.state.users.push(fresh.admin());const initial=structuredClone(fresh.state);
 await assert.rejects(bootstrapRoot(fresh.db,{...config,rootUsername:'administrator'}),/Invalid ROOT_USERNAME/);assert.deepEqual(fresh.state,initial);
});
test('startup restores a disabled/forced-password root without changing its matching password',async()=>{
 const f=fixture();await bootstrapRoot(f.db,config);const root=f.state.users[0],hash=root.password_hash;
 root.active=false;root.must_change_password=true;f.state.sessions.push({user_id:root.id,token:'old'});
 assert.equal(await bootstrapRoot(f.db,config),true);assert.equal(root.active,true);assert.equal(root.must_change_password,false);assert.equal(root.password_hash,hash);assert.deepEqual(f.state.sessions,[]);
});
test('explicit reset still forces a fresh hash and session revocation with unchanged ENV credentials',async()=>{
 const f=fixture();await bootstrapRoot(f.db,config);const root=f.state.users[0],hash=root.password_hash;
 f.state.sessions.push({user_id:root.id,token:'old'});
 assert.equal(await bootstrapRoot(f.db,config,true),true);assert.notEqual(root.password_hash,hash);assert.ok(await verifyPassword(config.rootPassword,root.password_hash));assert.deepEqual(f.state.sessions,[]);assert.equal(f.state.events.at(-1)?.action,'root_recovered');
});
test('a transaction failure cannot leave only part of the root credentials/session state synchronized',async()=>{
 const f=fixture();await bootstrapRoot(f.db,config);f.state.sessions.push({user_id:f.state.users[0].id,token:'old'});const before=structuredClone(f.state);
 f.failAudit();await assert.rejects(bootstrapRoot(f.db,{...config,rootPassword:'test-only-changed-password!'}),/test transaction failure/);assert.deepEqual(f.state,before);
});
