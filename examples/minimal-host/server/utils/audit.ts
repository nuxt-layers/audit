import {createAudit} from '@nuxt-layers/audit'
import type {Caller,Producer} from '@nuxt-layers/audit'
import {createAuditOperator} from '@nuxt-layers/audit/operator-server'
import {pool} from '../../scripts/pool.mjs'
const source='minimal-host',caller:Caller={tenantId:'audit-minimal-fixture',subjectId:'fixture-operator',assurance:{synthetic:true}}
const producer:Producer={...caller,source,actorKind:'human'}
const readers=new Set(['audit.health','audit.query','audit.detail','audit.verify','audit.coverage','audit.catalogue','audit.review.read','audit.attest','audit.export','audit.review','audit.preserve','audit.submit'])
let audit:ReturnType<typeof createAudit<Caller>>|undefined
export function service(){return audit??=createAudit<Caller>({pool:pool(),resolveCaller:e=>e,resolveProducer:e=>e===caller?producer:null,decide:(c,a,r)=>({allowed:(c===caller||c===producer)&&r.tenantId===caller.tenantId&&r.type==='audit.stream'&&r.id===source&&readers.has(a),reason:'synthetic-fixture'}),definitions:[{source,type:'fixture.event',version:1,policyRevision:'fixture',retentionClass:'fixture',captureTier:'controlled',family:13,purpose:'acceptance',sensitivity:'synthetic',allowedActors:['human'],allowedOutcomes:['committed']}],requiredDefinitions:[],admit:({receiptTime})=>({allowed:true,reference:'fixture',region:'local',retainUntil:new Date(Date.parse(receiptTime)+86400000).toISOString(),requireQualifiedTime:false}),approveLifecycle:({request})=>({allowed:request.kind==='hold',reference:'fixture-hold'})})}
export const operation=(request:Parameters<ReturnType<typeof createAuditOperator<Caller>>>[1])=>createAuditOperator({audit:service(),allow:(_,r)=>r.input.source===source})(caller,request)
export const seed=()=>{const time=new Date().toISOString(),id=crypto.randomUUID();return service().submit(caller,{sourceEventId:id,type:'fixture.event',version:1,targetType:'fixture',targetId:id,outcome:'committed',occurrenceTime:time,observationTime:time})}
