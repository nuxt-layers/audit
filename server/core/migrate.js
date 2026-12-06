import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
const migrations=['001-initial','002-lifecycle','003-control-integrity','004-governed-disposition','005-taxonomy','006-governance','007-import-links','008-import-provenance']
export async function migrateAudit({pool,runtimeRole}){
 if(!/^nl_[a-z][a-z0-9_]{0,30}_runtime$/.test(runtimeRole))throw Error('AUDIT_INVALID_RUNTIME_ROLE')
 const db=await pool.connect()
 try{
  await db.query('BEGIN')
  await db.query("SELECT pg_advisory_xact_lock(hashtextextended('audit:migrations:v1',0))")
  const identity=(await db.query("SELECT current_user AS role, current_setting('server_version_num')::int AS version, EXISTS (SELECT 1 FROM pg_namespace WHERE nspname='audit' AND nspowner=(SELECT oid FROM pg_roles WHERE rolname=current_user)) AS owns")).rows[0]
  if(identity.version<180000||identity.role!==runtimeRole.replace(/_runtime$/,'_migration')||!identity.owns)throw Error('AUDIT_INVALID_MIGRATION_ROLE')
  const runtime=(await db.query('SELECT rolcanlogin,rolsuper,rolbypassrls,rolcreaterole,rolcreatedb FROM pg_roles WHERE rolname=$1',[runtimeRole])).rows[0]
  if(!runtime?.rolcanlogin||runtime.rolsuper||runtime.rolbypassrls||runtime.rolcreaterole||runtime.rolcreatedb)throw Error('AUDIT_INVALID_RUNTIME_ROLE')
  await db.query('CREATE TABLE IF NOT EXISTS audit.schema_migrations (name text PRIMARY KEY, digest text NOT NULL)')
  const applied=[]
  for(const name of migrations){
   const sql=await readFile(new URL('../../migrations/'+name+'.sql',import.meta.url),'utf8')
   const digest=createHash('sha256').update(sql).digest('hex')
   const old=(await db.query('SELECT digest FROM audit.schema_migrations WHERE name=$1',[name])).rows[0]
   if(old){if(old.digest!==digest)throw Error('AUDIT_MIGRATION_DIGEST_MISMATCH');continue}
   const body=sql.replace(/^\s*BEGIN;\s*/i,'').replace(/\s*COMMIT;\s*$/i,'')
   try{await db.query(body)}catch(error){throw new Error('AUDIT_MIGRATION_FAILED: '+name+' ('+(typeof error?.code==='string'&&/^[0-9A-Z]{5}$/.test(error.code)?error.code:'unknown')+')',{cause:error})}
   await db.query('INSERT INTO audit.schema_migrations(name,digest) VALUES ($1,$2)',[name,digest])
   applied.push(name)
  }
  const role='"'+runtimeRole+'"'
  await db.query('REVOKE ALL ON SCHEMA audit FROM '+role)
  await db.query('REVOKE ALL ON ALL TABLES IN SCHEMA audit FROM '+role)
  await db.query('GRANT USAGE ON SCHEMA audit TO '+role)
  await db.query('GRANT SELECT,INSERT,UPDATE ON audit.streams,audit.journal_heads,audit.control_heads TO '+role)
  await db.query('GRANT SELECT,INSERT ON audit.evidence,audit.journal,audit.control_chain,audit.exchanges,audit.exchange_receipts,audit.import_links TO '+role)
  await db.query('GRANT INSERT ON audit.attestations TO '+role)
  await db.query('GRANT UPDATE(assertion) ON audit.evidence TO '+role)
  await db.query('COMMIT')
  return {applied,version:migrations.length}
 }catch(e){try{await db.query('ROLLBACK')}catch{}throw e}finally{db.release()}
}
