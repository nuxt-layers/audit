import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import pg from 'pg'
export function pool(kind='runtime'){
 if(!['runtime','migration'].includes(kind)||!process.env.LOCALAPPDATA)throw Error('Audit owner connection unavailable')
 const c=JSON.parse(readFileSync(join(process.env.LOCALAPPDATA,'NuxtLayers','development','owners','audit',kind+'.json'),'utf8'))
 if(c.schema!=='audit'||c.user!=='nl_audit_'+kind||c.host!=='127.0.0.1'||c.port!==5432||c.database!=='nuxt_layers'||!/^[a-f0-9]{64}$/.test(c.password))throw Error('Invalid Audit owner connection')
 return new pg.Pool({host:c.host,port:c.port,database:c.database,user:c.user,password:c.password,connectionTimeoutMillis:5000,max:4})
}
