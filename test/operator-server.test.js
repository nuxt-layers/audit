import test from 'node:test'
import assert from 'node:assert/strict'
import {createAuditOperator,createAuditOperatorHttp} from '../server/core/operator-server.js'

test('scalar reads reject forged or surplus scope before policy or provider',async()=>{
  let calls=0
  const invoke=createAuditOperator({audit:{health:()=>{calls++;return {status:'observed'}}},allow:()=>{calls++;return true}})
  for(const input of [{source:'orders',tenantId:'other'},{source:'orders',subjectId:'forged'},{source:'orders',purpose:'unexpected'},Object.create({source:'orders'})]){
    assert.equal((await invoke({}, {operation:'health',input})).code,'AUDIT_INVALID_OPERATOR_REQUEST')
  }
  assert.equal(calls,0)
  assert.equal((await invoke({}, {operation:'health',input:{source:'orders'}})).status,'observed')
  assert.equal(calls,2)
})

test('policy decision and provider receive the same immutable snapshot',async()=>{
  const input={source:'orders',purpose:'review'}
  const invoke=createAuditOperator({audit:{query:(_,bound)=>{assert.deepEqual(bound,{source:'orders',purpose:'review'});return {status:'ok'}}},allow:async(_,request)=>{
    assert.equal(Object.isFrozen(request.input),true)
    await Promise.resolve()
    input.source='other'
    return request.input.source==='orders'
  }})
  assert.equal((await invoke({}, {operation:'query',input})).status,'ok')
})

test('operator refuses policy exceptions and never exposes submit',async()=>{
  let called=false
  const invoke=createAuditOperator({audit:{query:()=>{called=true},submit:()=>{called=true}},allow:()=>{throw Error('sensitive')}})
  assert.equal((await invoke({}, {operation:'query',input:{source:'orders',purpose:'review'}})).code,'AUDIT_DENIED')
  assert.equal((await invoke({}, {operation:'submit',input:{source:'orders'}})).code,'AUDIT_INVALID_OPERATOR_REQUEST')
  assert.equal(called,false)
})

test('HTTP guard runs before body read; malformed and oversized input never reaches operator',async()=>{
  let reads=0,operations=0
  const raw=JSON.stringify({operation:'health',input:{source:'orders'}})
  const http=createAuditOperatorHttp({operator:async()=>{operations++;return {status:'observed'}},guard:event=>{if(!event.authorised)throw Error('denied')},getHeader:(event,name)=>event.headers[name],readRawBody:(event,limit)=>{assert.equal(limit,16384);reads++;return event.raw}})
  const event={authorised:true,headers:{'content-type':'application/json','content-length':String(Buffer.byteLength(raw))},raw}
  await assert.rejects(http({...event,authorised:false}),/denied/)
  assert.equal(reads,0)
  assert.equal((await http({...event,headers:{...event.headers,'content-type':'text/plain'}})).statusCode,415)
  for(const length of [undefined,'0','16385','1e2','-1'])assert.equal((await http({...event,headers:{...event.headers,'content-length':length}})).statusCode,413)
  assert.equal(reads,0)
  assert.equal((await http({...event,raw:'x'})).statusCode,413)
  assert.equal((await http({...event,raw:'x',headers:{...event.headers,'content-length':'1'}})).statusCode,400)
  assert.equal(operations,0)
  assert.equal((await http(event)).body.status,'observed')
  assert.equal(operations,1)
})
