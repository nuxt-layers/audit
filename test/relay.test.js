import assert from 'node:assert/strict'
import {test} from 'node:test'
import {createAuditRelay} from '../server/core/relay.js'
const claim={claimId:'one',event:{},assertion:{sourceEventId:'event'}}
test('only retained acceptance checkpoints source',async()=>{let calls=0;const source={claim:async()=>claim,checkpoint:async()=>{calls++;return {status:'recorded'}}};for(const receipt of [{status:'uncertain'},{status:'accepted',disposition:'disposed'},{status:'accepted',disposition:'retained'}]){const result=await createAuditRelay({audit:{submit:async()=>receipt},source}).runOne();assert.equal(result.status,receipt.disposition==='retained'?'checkpointed':'pending')}assert.equal(calls,1)})
