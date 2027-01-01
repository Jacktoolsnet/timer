import {randomUUID} from 'node:crypto';
import type {Database} from './database.js';
import type {Config} from './config.js';
import {hashPassword,verifyPassword} from './security.js';
/** The environment is authoritative for root credentials at every startup.
 * Preserve root identity/profile and all ordinary accounts. Unchanged starts
 * keep the existing salted hash and sessions; auth changes revoke root sessions.
 */
export async function bootstrapRoot(db:Database,config:Pick<Config,'rootUsername'|'rootPassword'|'rootEmail'>,reset=false){
 return db.transaction(async client=>{
  await client.query('SELECT pg_advisory_xact_lock(173620,2)');
  const row=await client.query("SELECT id,username,password_hash,active,must_change_password FROM jt_users WHERE role='root' FOR UPDATE");
  const root=row.rows[0];
  const passwordMatches=root?await verifyPassword(config.rootPassword,root.password_hash):false;
  if(root&&!reset&&root.username===config.rootUsername&&passwordMatches&&root.active&&!root.must_change_password)return false;
  // Never take over/promote an administrator just because its name appears in ENV.
  const collision=await client.query('SELECT id FROM jt_users WHERE username=$1 AND ($2::uuid IS NULL OR id<>$2::uuid)',[config.rootUsername,root?.id||null]);
  if(collision.rowCount)throw new Error('Invalid ROOT_USERNAME: already assigned to another account');
  const hash=root&&passwordMatches&&!reset?root.password_hash:await hashPassword(config.rootPassword);
  if(root){
   await client.query('UPDATE jt_users SET username=$1,password_hash=$2,active=true,must_change_password=false,updated_at=now() WHERE id=$3',[config.rootUsername,hash,root.id]);
   await client.query('DELETE FROM jt_admin_sessions WHERE user_id=$1',[root.id]);
   await client.query('INSERT INTO jt_audit_events(actor_id,target_id,action) VALUES($1,$1,$2)',[root.id,reset?'root_recovered':'root_synced']);
   return true;
  }
  const id=randomUUID();
  await client.query("INSERT INTO jt_users(id,username,email,display_name,role,password_hash) VALUES($1,$2,$3,$2,'root',$4)",[id,config.rootUsername,config.rootEmail,hash]);
  await client.query("INSERT INTO jt_audit_events(actor_id,target_id,action) VALUES($1,$1,'root_bootstrapped')",[id]);
  return true;
 });
}
