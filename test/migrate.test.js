import assert from 'node:assert/strict'
import {test} from 'node:test'
import {migrateAudit} from '../server/core/migrate.js'

test('scoped owner migrations use the existing schema without database-level CREATE',async()=>{
 const statements=[]
 const client={release(){},async query(sql){statements.push(sql);if(sql.includes('current_setting(\'server_version_num\')'))return {rows:[{role:'nl_audit_migration',version:180000,owns:true}]};if(sql.includes('rolcanlogin'))return {rows:[{rolcanlogin:true,rolsuper:false,rolbypassrls:false,rolcreaterole:false,rolcreatedb:false}]};return {rows:[]}}}
 const result=await migrateAudit({pool:{connect:async()=>client},runtimeRole:'nl_audit_runtime'})
 assert.equal(result.applied.length,8)
 assert.equal(statements.some(s=>/^\s*CREATE\s+SCHEMA\b/im.test(s)),false)
 assert.equal(statements.at(-1),'COMMIT')
})
test('missing or incorrectly owned pre-provisioned schema fails closed',async()=>{
 const statements=[]
 const client={release(){},async query(sql){statements.push(sql);return {rows:[{role:'nl_audit_migration',version:180000,owns:false}]}}}
 await assert.rejects(migrateAudit({pool:{connect:async()=>client},runtimeRole:'nl_audit_runtime'}),/AUDIT_INVALID_MIGRATION_ROLE/)
 assert.equal(statements.at(-1),'ROLLBACK')
 assert.equal(statements.some(s=>/CREATE TABLE/i.test(s)),false)
})
