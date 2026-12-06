import type {Pool} from './index.js'
export function migrateAudit(input:{pool:Pool;runtimeRole:string}):Promise<{applied:string[];version:number}>
