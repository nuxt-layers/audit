import {createAudit} from '@nuxt-layers/audit'
import type {Options,Audit,Assertion} from '@nuxt-layers/audit'
import {createAuditRelay} from '@nuxt-layers/audit/relay'
import type {SourceOutbox} from '@nuxt-layers/audit/relay'
import {createAuditOperator} from '@nuxt-layers/audit/operator-server'
export function compose<E>(options:Options<E>,source:SourceOutbox<E>){
 const audit:Audit<E>=createAudit(options)
 const relay=createAuditRelay({audit,source})
 return {audit,relay}
}
export async function intake<E>(audit:Audit<E>,event:E,assertion:Assertion){
 return audit.submit(event,assertion)
}
export function operator<E>(audit:Audit<E>,allow:Parameters<typeof createAuditOperator<E>>[0]['allow']){
 return createAuditOperator({audit,allow})
}
