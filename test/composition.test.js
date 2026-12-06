import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createAudit } from '../server/core/index.js'

const opts = {
 pool:{async connect(){throw new Error('unavailable')}},
 resolveCaller:()=>({tenantId:'t1',subjectId:'s1',assurance:null}),
 resolveProducer:()=>({tenantId:'t1',subjectId:'s1',assurance:null,source:'orders',actorKind:'human'}),
 admit:()=>({allowed:true,reference:'policy',region:'test',retainUntil:'2099-01-01T00:00:00.000Z',requireQualifiedTime:false}),
 decide:()=>({allowed:true,reason:'fixture'}),
 requiredDefinitions:[{source:'orders',type:'order.changed',version:1,minimumTier:'critical'}],
 definitions:[{source:'orders',type:'order.changed',version:1,policyRevision:'p1',retentionClass:'r1',captureTier:'critical',family:5,purpose:'accountability',sensitivity:'restricted',allowedOutcomes:['committed'],allowedActors:['human']}]
}
const event = {sourceEventId:'e1',type:'order.changed',version:1,targetType:'order',targetId:'o1',outcome:'committed',occurrenceTime:'2026-11-28T00:00:00.000Z',observationTime:'2026-11-28T00:00:00.000Z'}
test('required persistence fails closed',()=>assert.throws(()=>createAudit({...opts,pool:null}),/AUDIT_INVALID_COMPOSITION/))
test('untrusted producer refused',async()=>assert.equal((await createAudit({...opts,resolveProducer:()=>null}).submit({},event)).code,'AUDIT_UNTRUSTED_PRODUCER'))
test('unregistered definition refused',async()=>assert.equal((await createAudit(opts).submit({}, {...event,type:'unknown'})).code,'AUDIT_UNSUPPORTED_DEFINITION'))
test('arbitrary fields refused',async()=>assert.equal((await createAudit(opts).submit({}, {...event,password:'forbidden'})).code,'AUDIT_INVALID_ASSERTION'))
test('decision exception fails closed',async()=>assert.equal((await createAudit({...opts,decide:()=>{throw Error()}}).query({}, {source:'orders',purpose:'review'})).code,'AUDIT_DENIED'))
test('failed storage is not custody',async()=>assert.equal((await createAudit(opts).submit({},event)).status,'uncertain'))
test('failed verification stays unknown',async()=>assert.equal((await createAudit(opts).verify({},'orders')).status,'unknown'))
