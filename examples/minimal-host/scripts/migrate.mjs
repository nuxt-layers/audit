import {migrateAudit} from '@nuxt-layers/audit/migrate'
import {pool} from './pool.mjs'
const db=pool('migration');try{console.log(await migrateAudit({pool:db,runtimeRole:'nl_audit_runtime'}))}finally{await db.end()}
