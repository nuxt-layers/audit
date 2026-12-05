import { createHash, randomUUID } from 'node:crypto'
import { createLifecycle } from './lifecycle.js'

const id = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/
const actorKinds = ['human','service','delegated','automated','anonymous','unknown']
const tiers=['standard','controlled','critical']
const outcomes = new Set(['attempted','denied','authorised','committed','failed','compensated','reversed','cancelled','unconfirmed','pending'])
const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex')
const genesis = '0'.repeat(64)
const valid = value => typeof value === 'string' && id.test(value)
const instant = value => typeof value === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString() === value
const failure = (code, status = 'rejected') => ({status, code})
const own = (o,k) => Object.hasOwn(o,k)
const exact = (o, keys) => o !== null && typeof o === 'object' && !Array.isArray(o) && Object.keys(o).every(k => keys.includes(k))
const recordKeys = ['sourceEventId','type','version','targetType','targetId','outcome','occurrenceTime','observationTime','correlation','sourceSequence']
const contextKeys = ['tenantId','subjectId','source','actorKind','assuranceRef']
const asContext = c => c && valid(c.tenantId) && (c.subjectId === null || valid(c.subjectId))
const streamResource = (tenantId,source) => ({tenantId,type:'audit.stream',id:source})
const inputValid = e => exact(e,recordKeys) && valid(e.sourceEventId) && valid(e.type) && Number.isSafeInteger(e.version) && e.version > 0 && valid(e.targetType) && valid(e.targetId) && outcomes.has(e.outcome) && instant(e.occurrenceTime) && instant(e.observationTime) && (!own(e,'correlation') || valid(e.correlation)) && (!own(e,'sourceSequence') || Number.isSafeInteger(e.sourceSequence) && e.sourceSequence > 0)
const projection = (p,e,d) => [p.tenantId,p.source,p.subjectId,p.actorKind,p.assuranceRef ?? null,e.sourceEventId,e.type,e.version,e.targetType,e.targetId,e.outcome,e.occurrenceTime,e.observationTime,e.correlation ?? null,e.sourceSequence ?? null,d.policyRevision,d.retentionClass,d.captureTier]
const summarise = r => ({sequence:Number(r.sequence),evidenceId:r.evidence_id,receivedAt:r.received_at,...(r.assertion===null?{disposition:'disposed'}:{disposition:'retained',type:r.assertion[6],version:r.assertion[7],outcome:r.assertion[10],occurrenceTime:r.assertion[11],captureTier:r.assertion[17],receiptTimeQuality:r.assertion[21]??'unknown'})})
const hashRow = (previous, sequence, evidenceId, receivedAt, assertion) => digest([previous,sequence,evidenceId,receivedAt,assertion])

export function createAudit(options) {
  if (!options || typeof options.pool?.connect !== 'function' || typeof options.resolveCaller !== 'function' || typeof options.resolveProducer !== 'function' || typeof options.decide !== 'function' || typeof options.admit !== 'function' || !Array.isArray(options.definitions) || !Array.isArray(options.requiredDefinitions)) throw new TypeError('AUDIT_INVALID_COMPOSITION')
  const {pool,resolveCaller,resolveProducer,decide,admit} = options
  const now = options.now ?? (() => new Date())
  const definitions = new Map()
  for (const d of options.definitions) {
    if (!d || !valid(d.source) || !valid(d.type) || !Number.isSafeInteger(d.version) || d.version < 1 || !valid(d.policyRevision) || !valid(d.retentionClass) || !tiers.includes(d.captureTier) || !Number.isSafeInteger(d.family) || d.family<1 || d.family>14 || !valid(d.purpose) || !valid(d.sensitivity) || !Array.isArray(d.allowedOutcomes) || !d.allowedOutcomes.length || !d.allowedOutcomes.every(x=>outcomes.has(x)) || !Array.isArray(d.allowedActors) || !d.allowedActors.length || !d.allowedActors.every(x=>actorKinds.includes(x))) throw new TypeError('AUDIT_INVALID_DEFINITION')
    const key = JSON.stringify([d.source,d.type,d.version])
    if (definitions.has(key)) throw new TypeError('AUDIT_DUPLICATE_DEFINITION')
    definitions.set(key,Object.freeze({...d,allowedOutcomes:Object.freeze([...d.allowedOutcomes]),allowedActors:Object.freeze([...d.allowedActors])}))
  }
  const required = new Map()
  for(const r of options.requiredDefinitions){
    if(!r||!valid(r.source)||!valid(r.type)||!Number.isSafeInteger(r.version)||r.version<1||!tiers.includes(r.minimumTier))throw new TypeError('AUDIT_INVALID_BASELINE')
    const key=JSON.stringify([r.source,r.type,r.version]),d=definitions.get(key)
    if(required.has(key)||!d||tiers.indexOf(d.captureTier)<tiers.indexOf(r.minimumTier))throw new TypeError('AUDIT_BASELINE_UNSATISFIED')
    required.set(key,Object.freeze({...r}))
  }
  async function tx(tenantId,work) {
    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      await client.query("SELECT set_config('audit.tenant_id',$1,true)",[tenantId])
      const result = await work(client)
      await client.query('COMMIT')
      return result
    } catch (error) {
      try { await client.query('ROLLBACK') } catch { /* original outcome remains uncertain */ }
      throw error
    } finally { client.release() }
  }
  async function permitted(caller,action,resource) {
    try { return asContext(caller) && (await decide(caller,action,resource))?.allowed === true } catch { return false }
  }
  async function submit(event,input) {
    let p
    try { p = await resolveProducer(event) } catch { return failure('AUDIT_UNTRUSTED_PRODUCER') }
    if (!asContext(p) || !valid(p.source) || !['human','service','delegated','automated','anonymous','unknown'].includes(p.actorKind) || (p.assuranceRef != null && !valid(p.assuranceRef)) || (p.actorKind === 'human' && p.subjectId === null)) return failure('AUDIT_UNTRUSTED_PRODUCER')
    if (!inputValid(input)) return failure('AUDIT_INVALID_ASSERTION')
    // Copy only validated, fixed fields before awaiting another provider.
    const e = Object.freeze(Object.fromEntries(recordKeys.filter(k => own(input,k)).map(k => [k,input[k]])))
    const producer = Object.freeze(Object.fromEntries(contextKeys.filter(k => own(p,k)).map(k => [k,p[k]])))
    const d = definitions.get(JSON.stringify([producer.source,e.type,e.version]))
    if (!d) return failure('AUDIT_UNSUPPORTED_DEFINITION')
    if(!d.allowedOutcomes.includes(e.outcome)||!d.allowedActors.includes(producer.actorKind))return failure('AUDIT_DEFINITION_CONSTRAINT')
    if (!await permitted(p,'audit.submit',streamResource(producer.tenantId,producer.source))) return failure('AUDIT_DENIED')
    const original = projection(producer,e,d)
    const fingerprint = digest([...original,d.family,d.purpose,d.sensitivity])
    try {
      return await tx(producer.tenantId,async db => {
        const scope = [producer.tenantId,producer.source]
        await db.query('INSERT INTO audit.streams (tenant_id,source) VALUES ($1,$2) ON CONFLICT DO NOTHING',scope)
        const head = (await db.query('SELECT head_sequence,head_hash FROM audit.streams WHERE tenant_id=$1 AND source=$2 FOR UPDATE',scope)).rows[0]
        const previous = (await db.query('SELECT evidence_id,received_at,fingerprint,assertion IS NULL AS disposed FROM audit.evidence WHERE tenant_id=$1 AND source=$2 AND source_event_id=$3',[...scope,e.sourceEventId])).rows[0]
        if (previous) return (previous.fingerprint === fingerprint || previous.fingerprint === digest(original)) ? {status:'accepted',code:'AUDIT_DUPLICATE',evidenceId:previous.evidence_id,receivedAt:previous.received_at,duplicate:true,disposition:previous.disposed?'disposed':'retained'} : failure('AUDIT_IDEMPOTENCY_CONFLICT')
        if (e.sourceSequence !== undefined) {
          const duplicateSequence = await db.query('SELECT 1 FROM audit.evidence WHERE tenant_id=$1 AND source=$2 AND source_sequence=$3',[...scope,e.sourceSequence])
          if (duplicateSequence.rows.length) return failure('AUDIT_SEQUENCE_CONFLICT')
        }
        const sequence = Number(head.head_sequence) + 1
        if (!Number.isSafeInteger(sequence)) throw new Error('AUDIT_SEQUENCE_EXHAUSTED')
        let reading, policy
        try {
          reading=options.readTime ? await options.readTime() : {time:now().toISOString(),quality:'unknown'}
          if(!instant(reading?.time)||!['qualified','degraded','unknown'].includes(reading.quality)||reading.quality==='qualified'&&!valid(reading.reference)||reading.reference!=null&&!valid(reading.reference))return failure('AUDIT_TIME_UNAVAILABLE','unavailable')
          policy=await admit({producer:Object.freeze({...producer,assurance:p.assurance}),definition:d,assertion:e,receiptTime:reading.time})
        } catch { return failure('AUDIT_POLICY_UNAVAILABLE','unavailable') }
        if(policy?.allowed!==true||!valid(policy.reference)||!valid(policy.region)||!instant(policy.retainUntil)||policy.retainUntil<=reading.time||typeof policy.requireQualifiedTime!=='boolean')return failure('AUDIT_POLICY_REQUIRED')
        if(policy.requireQualifiedTime&&reading.quality!=='qualified')return failure('AUDIT_TIME_UNAVAILABLE','unavailable')
        const assertion=[...original,policy.reference,policy.retainUntil,policy.region,reading.quality,reading.reference??null,d.family,d.purpose,d.sensitivity]
        const evidenceId = randomUUID(), receivedAt = reading.time
        const hash = hashRow(head.head_hash,sequence,evidenceId,receivedAt,assertion)
        await db.query('INSERT INTO audit.evidence (tenant_id,source,sequence,evidence_id,source_event_id,source_sequence,received_at,assertion,fingerprint,previous_hash,record_hash) VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9,$10,$11)',[...scope,sequence,evidenceId,e.sourceEventId,e.sourceSequence ?? null,receivedAt,JSON.stringify(assertion),fingerprint,head.head_hash,hash])
        await db.query('UPDATE audit.streams SET head_sequence=$3,head_hash=$4 WHERE tenant_id=$1 AND source=$2',[...scope,sequence,hash])
        return {status:'accepted',code:'AUDIT_ACCEPTED',evidenceId,receivedAt,duplicate:false,disposition:'retained'}
      })
    } catch { return failure('AUDIT_CUSTODY_UNCERTAIN','uncertain') }
  }
  async function authorised(event,source,action,purpose) {
    if (!valid(source)) return null
    try {
      const caller = await resolveCaller(event)
      if (!asContext(caller) || caller.subjectId === null || !await permitted(caller,action,{...streamResource(caller.tenantId,source),...(purpose?{purpose}:{})})) return null
      return Object.freeze({tenantId:caller.tenantId,subjectId:caller.subjectId,assurance:caller.assurance})
    } catch { return null }
  }
  async function control(db,caller,source,action) {
    const scope=[caller.tenantId,source]
    await db.query('INSERT INTO audit.control_heads (tenant_id,source) VALUES ($1,$2) ON CONFLICT DO NOTHING',scope)
    const head=(await db.query('SELECT sequence,hash FROM audit.control_heads WHERE tenant_id=$1 AND source=$2 FOR UPDATE',scope)).rows[0]
    const sequence=Number(head.sequence)+1
    if(!Number.isSafeInteger(sequence))throw new Error('AUDIT_CONTROL_EXHAUSTED')
    const id=randomUUID(),recordedAt=now().toISOString()
    const hash=digest([head.hash,sequence,id,caller.subjectId,action,recordedAt])
    await db.query('INSERT INTO audit.control_chain (tenant_id,source,sequence,id,subject_id,action,recorded_at,previous_hash,hash) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)',[...scope,sequence,id,caller.subjectId,action,recordedAt,head.hash,hash])
    await db.query('UPDATE audit.control_heads SET sequence=$3,hash=$4 WHERE tenant_id=$1 AND source=$2',[...scope,sequence,hash])
  }
  async function verifyControls(db,scope) {
    const head=(await db.query('SELECT sequence,hash FROM audit.control_heads WHERE tenant_id=$1 AND source=$2 FOR SHARE',scope)).rows[0]
    if(!head)return {status:'unknown',reason:'no-control-chain'}
    if(Number(head.sequence)>100000)return {status:'unknown',reason:'verification-bound'}
    let seq=0,hash=genesis
    for(;;){
      const rows=(await db.query('SELECT sequence,id,subject_id,action,recorded_at,previous_hash,hash FROM audit.control_chain WHERE tenant_id=$1 AND source=$2 AND sequence>$3 ORDER BY sequence LIMIT 500',[...scope,seq])).rows
      if(!rows.length)break
      for(const r of rows){
        const next=seq+1
        if(Number(r.sequence)!==next||r.previous_hash!==hash||r.hash!==digest([hash,next,r.id,r.subject_id,r.action,r.recorded_at]))return {status:'failed',checked:seq}
        seq=next;hash=r.hash
        if(seq>100000)return {status:'unknown',reason:'verification-bound'}
      }
    }
    return {status:seq===Number(head.sequence)&&hash===head.hash?'verified':'failed',checked:seq,headHash:hash,assurance:'database-local-chain-only'}
  }
  async function query(event,request) {
    if (!exact(request,['source','after','limit','type','outcome','targetType','targetId','actorId','from','to','purpose']) || !valid(request.source) || !Number.isSafeInteger(request.after ?? 0) || (request.after ?? 0)<0 || !Number.isSafeInteger(request.limit ?? 100) || (request.limit ?? 100)<1 || (request.limit ?? 100)>500) return failure('AUDIT_INVALID_QUERY')
    const {source,after=0,limit=100,type,outcome,targetType,targetId,actorId,from,to,purpose}=request
    if(!valid(purpose)||[type,targetType,targetId,actorId].some(x=>x!==undefined&&!valid(x))||outcome!==undefined&&!outcomes.has(outcome)||from!==undefined&&!instant(from)||to!==undefined&&!instant(to)||from!==undefined&&to!==undefined&&from>to)return failure('AUDIT_INVALID_QUERY')
    const caller = await authorised(event,source,'audit.query',purpose)
    if (!caller) return failure('AUDIT_DENIED')
    try {
      return await tx(caller.tenantId,async db => {
        await control(db,caller,source,'audit.query')
        const params=[caller.tenantId,source,after,limit+1]
        const filters=[]
        for(const [index,value,op] of [[6,type,'='],[10,outcome,'='],[8,targetType,'='],[9,targetId,'='],[2,actorId,'='],[11,from,'>='],[11,to,'<=']]){
          if(value!==undefined){params.push(value);filters.push('assertion->>'+index+' '+op+' 
        const page = rows.slice(0,limit).map(r => summarise(r))
        return {status:'ok',records:page,next:rows.length>limit?page.at(-1).sequence:null,disclosure:'minimised'}
      })
    } catch { return failure('AUDIT_UNAVAILABLE','unavailable') }
  }
  async function verifyEvidence(db,scope) {
    const head = (await db.query('SELECT head_sequence,head_hash FROM audit.streams WHERE tenant_id=$1 AND source=$2 FOR SHARE',scope)).rows[0]
    if (!head) return {status:'unknown',coverage:'unknown',reason:'no-stream'}
    let seq=0, hash=genesis, disposed=0
    const maximum=100000
    if (Number(head.head_sequence)>maximum) return {status:'unknown',coverage:'unknown',reason:'verification-bound'}
    for (;;) {
      const rows=(await db.query('SELECT sequence,evidence_id,received_at,assertion,fingerprint,previous_hash,record_hash,source_event_id,source_sequence FROM audit.evidence WHERE tenant_id=$1 AND source=$2 AND sequence>$3 ORDER BY sequence LIMIT 500',[...scope,seq])).rows
      if (!rows.length) break
      for (const row of rows) {
        const a=row.assertion, next=seq+1
        if(a===null){
          const disposition=(await db.query("SELECT 1 FROM audit.journal WHERE tenant_id=$1 AND source=$2 AND kind='dispose' AND body->>0=$3",[...scope,row.evidence_id])).rows.length
          if(!disposition||Number(row.sequence)!==next||row.previous_hash!==hash)return {status:'failed',coverage:'unknown',checked:seq}
          seq=next;hash=row.record_hash;disposed++;if(seq>maximum)return {status:'unknown',coverage:'unknown',reason:'verification-bound'};continue
        }
        if (!Array.isArray(a) || a[0]!==scope[0] || a[1]!==scope[1] || a[5]!==row.source_event_id || (a[14]===null?null:String(a[14]))!==(row.source_sequence===null?null:String(row.source_sequence)) || Number(row.sequence)!==next || row.previous_hash!==hash || row.fingerprint!==digest(a.length===26?[...a.slice(0,18),...a.slice(23,26)]:a.slice(0,18)) || row.record_hash!==hashRow(hash,next,row.evidence_id,row.received_at,a)) return {status:'failed',coverage:'unknown',checked:seq}
        seq=next; hash=row.record_hash
        if(seq>maximum) return {status:'unknown',coverage:'unknown',reason:'verification-bound'}
      }
    }
    return {status:seq===Number(head.head_sequence)&&hash===head.head_hash?(disposed?'incomplete':'verified'):'failed',coverage:'unknown',checked:seq,disposed,headHash:hash,assurance:'database-local-chain-only'}
  }
  async function verify(event,source) {
    const caller=await authorised(event,source,'audit.verify')
    if(!caller)return failure('AUDIT_DENIED')
    try{return await tx(caller.tenantId,async db=>{
      await control(db,caller,source,'audit.verify')
      return verifyEvidence(db,[caller.tenantId,source])
    })}catch{return {status:'unknown',coverage:'unknown',reason:'unavailable'}}
  }
  async function attest(event,request) {
    if(!exact(request,['source','purpose'])||!valid(request.source)||!valid(request.purpose))return failure('AUDIT_INVALID_QUERY')
    const {source,purpose}=request
    const caller=await authorised(event,source,'audit.attest',purpose)
    if(!caller)return failure('AUDIT_DENIED')
    try{return await tx(caller.tenantId,async db=>{
      await control(db,caller,source,'audit.attest')
      const scope=[caller.tenantId,source]
      const evidence=await verifyEvidence(db,scope)
      const controls=await verifyControls(db,scope)
      const id=randomUUID(),recordedAt=now().toISOString()
      const statement={id,source,purpose,recordedAt,evidence,controls,assurance:'database-local-chain-only',limitations:['no independent witness','no claim of source truth or complete emission','no qualified time claim','lifecycle journal separately verified by coverage']}
      const hash=digest(statement)
      await db.query('INSERT INTO audit.attestations (tenant_id,source,id,subject_id,statement,hash) VALUES ($1,$2,$3,$4,$5::jsonb,$6)',[...scope,id,caller.subjectId,JSON.stringify(statement),hash])
      return {status:'recorded',statement,hash}
    })}catch{return failure('AUDIT_CONTROL_UNCERTAIN','uncertain')}
  }
  async function exportEvidence(event,request) {
    if(!exact(request,['source','purpose','after','limit'])||!valid(request.source)||!valid(request.purpose)||!Number.isSafeInteger(request.after??0)||(request.after??0)<0||!Number.isSafeInteger(request.limit??100)||(request.limit??100)<1||(request.limit??100)>500)return failure('AUDIT_INVALID_QUERY')
    const {source,purpose,after=0,limit=100}=request
    const caller=await authorised(event,source,'audit.export',purpose)
    if(!caller)return failure('AUDIT_DENIED')
    try{return await tx(caller.tenantId,async db=>{
      await control(db,caller,source,'audit.export')
      const scope=[caller.tenantId,source]
      const head=(await db.query('SELECT head_sequence,head_hash FROM audit.streams WHERE tenant_id=$1 AND source=$2 FOR SHARE',scope)).rows[0]
      const rows=(await db.query('SELECT sequence,evidence_id,received_at,assertion,record_hash FROM audit.evidence WHERE tenant_id=$1 AND source=$2 AND sequence>$3 ORDER BY sequence LIMIT $4',[...scope,after,limit+1])).rows
      const records=rows.slice(0,limit).map(r=>({...summarise(r),recordHash:r.record_hash}))
      const manifest={schemaVersion:1,source,purpose,recordedAt:now().toISOString(),after,cutoff:Number(head?.head_sequence??0),headHash:head?.head_hash??null,next:rows.length>limit?records.at(-1).sequence:null,disclosure:'minimised',limitation:'unsigned redacted projection; hashes do not independently prove underlying assertions or source truth'}
      return {status:'ok',manifest,records,digest:digest([manifest,records])}
    })}catch{return failure('AUDIT_UNAVAILABLE','unavailable')}
  }
  async function catalogue(event,request) {
    if(!exact(request,['source','purpose'])||!valid(request.source)||!valid(request.purpose))return failure('AUDIT_INVALID_QUERY')
    const caller=await authorised(event,request.source,'audit.catalogue',request.purpose)
    if(!caller)return failure('AUDIT_DENIED')
    try{return await tx(caller.tenantId,async db=>{
      await control(db,caller,request.source,'audit.catalogue')
      const records=[...definitions.entries()].filter(([,d])=>d.source===request.source).map(([k,d])=>({...d,baseline:required.get(k)?.minimumTier??null}))
      return {status:'ok',records,limitation:'deployment declarations only; no assertion of actual producer instrumentation or coverage'}
    })}catch{return failure('AUDIT_UNAVAILABLE','unavailable')}
  }
  async function detail(event,request) {
    if(!exact(request,['source','purpose','evidenceId'])||!valid(request.source)||!valid(request.purpose)||typeof request.evidenceId!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(request.evidenceId))return failure('AUDIT_INVALID_QUERY')
    const {source,purpose,evidenceId}=request
    const caller=await authorised(event,source,'audit.detail',purpose)
    if(!caller)return failure('AUDIT_DENIED')
    try{return await tx(caller.tenantId,async db=>{
      await control(db,caller,source,'audit.detail')
      const row=(await db.query('SELECT sequence,evidence_id,received_at,assertion,record_hash FROM audit.evidence WHERE tenant_id=$1 AND source=$2 AND evidence_id=$3::uuid',[caller.tenantId,source,evidenceId])).rows[0]
      if(!row)return failure('AUDIT_EVIDENCE_NOT_FOUND')
      const a=row.assertion
      const evidence={...summarise(row),recordHash:row.record_hash}
      if(a===null)return {status:'ok',evidence,provenance:null}
      return {status:'ok',evidence,provenance:{source:a[1],subjectId:a[2],actorKind:a[3],assuranceRef:a[4],sourceEventId:a[5],targetType:a[8],targetId:a[9],observationTime:a[12],correlation:a[13],sourceSequence:a[14],policyRevision:a[15],retentionClass:a[16],retentionPolicyRef:a[18]??null,retainUntil:a[19]??null,regionRef:a[20]??null,timeReference:a[22]??null,family:a[23]??null,purpose:a[24]??null,sensitivity:a[25]??null}}
    })}catch{return failure('AUDIT_UNAVAILABLE','unavailable')}
  }
  return Object.freeze({submit,query,verify,attest,exportEvidence,catalogue,detail,...createLifecycle({tx,authorised,control,now,definitions,approve:options.approveLifecycle})})
}
+params.length)}
        }
        const rows = (await db.query('SELECT sequence,evidence_id,received_at,assertion FROM audit.evidence WHERE tenant_id=$1 AND source=$2 AND sequence>$3'+filters.map(x=>' AND '+x).join('')+' ORDER BY sequence LIMIT $4',params)).rows
        const page = rows.slice(0,limit).map(r => summarise(r))
        return {status:'ok',records:page,next:rows.length>limit?page.at(-1).sequence:null,disclosure:'minimised'}
      })
    } catch { return failure('AUDIT_UNAVAILABLE','unavailable') }
  }
  async function verifyEvidence(db,scope) {
    const head = (await db.query('SELECT head_sequence,head_hash FROM audit.streams WHERE tenant_id=$1 AND source=$2 FOR SHARE',scope)).rows[0]
    if (!head) return {status:'unknown',coverage:'unknown',reason:'no-stream'}
    let seq=0, hash=genesis, disposed=0
    const maximum=100000
    if (Number(head.head_sequence)>maximum) return {status:'unknown',coverage:'unknown',reason:'verification-bound'}
    for (;;) {
      const rows=(await db.query('SELECT sequence,evidence_id,received_at,assertion,fingerprint,previous_hash,record_hash,source_event_id,source_sequence FROM audit.evidence WHERE tenant_id=$1 AND source=$2 AND sequence>$3 ORDER BY sequence LIMIT 500',[...scope,seq])).rows
      if (!rows.length) break
      for (const row of rows) {
        const a=row.assertion, next=seq+1
        if(a===null){
          const disposition=(await db.query("SELECT 1 FROM audit.journal WHERE tenant_id=$1 AND source=$2 AND kind='dispose' AND body->>0=$3",[...scope,row.evidence_id])).rows.length
          if(!disposition||Number(row.sequence)!==next||row.previous_hash!==hash)return {status:'failed',coverage:'unknown',checked:seq}
          seq=next;hash=row.record_hash;disposed++;if(seq>maximum)return {status:'unknown',coverage:'unknown',reason:'verification-bound'};continue
        }
        if (!Array.isArray(a) || a[0]!==scope[0] || a[1]!==scope[1] || a[5]!==row.source_event_id || (a[14]===null?null:String(a[14]))!==(row.source_sequence===null?null:String(row.source_sequence)) || Number(row.sequence)!==next || row.previous_hash!==hash || row.fingerprint!==digest(a.length===26?[...a.slice(0,18),...a.slice(23,26)]:a.slice(0,18)) || row.record_hash!==hashRow(hash,next,row.evidence_id,row.received_at,a)) return {status:'failed',coverage:'unknown',checked:seq}
        seq=next; hash=row.record_hash
        if(seq>maximum) return {status:'unknown',coverage:'unknown',reason:'verification-bound'}
      }
    }
    return {status:seq===Number(head.head_sequence)&&hash===head.head_hash?(disposed?'incomplete':'verified'):'failed',coverage:'unknown',checked:seq,disposed,headHash:hash,assurance:'database-local-chain-only'}
  }
  async function verify(event,source) {
    const caller=await authorised(event,source,'audit.verify')
    if(!caller)return failure('AUDIT_DENIED')
    try{return await tx(caller.tenantId,async db=>{
      await control(db,caller,source,'audit.verify')
      return verifyEvidence(db,[caller.tenantId,source])
    })}catch{return {status:'unknown',coverage:'unknown',reason:'unavailable'}}
  }
  async function attest(event,request) {
    if(!exact(request,['source','purpose'])||!valid(request.source)||!valid(request.purpose))return failure('AUDIT_INVALID_QUERY')
    const {source,purpose}=request
    const caller=await authorised(event,source,'audit.attest')
    if(!caller)return failure('AUDIT_DENIED')
    try{return await tx(caller.tenantId,async db=>{
      await control(db,caller,source,'audit.attest')
      const scope=[caller.tenantId,source]
      const evidence=await verifyEvidence(db,scope)
      const controls=await verifyControls(db,scope)
      const id=randomUUID(),recordedAt=now().toISOString()
      const statement={id,source,purpose,recordedAt,evidence,controls,assurance:'database-local-chain-only',limitations:['no independent witness','no claim of source truth or complete emission','no qualified time claim','lifecycle journal separately verified by coverage']}
      const hash=digest(statement)
      await db.query('INSERT INTO audit.attestations (tenant_id,source,id,subject_id,statement,hash) VALUES ($1,$2,$3,$4,$5::jsonb,$6)',[...scope,id,caller.subjectId,JSON.stringify(statement),hash])
      return {status:'recorded',statement,hash}
    })}catch{return failure('AUDIT_CONTROL_UNCERTAIN','uncertain')}
  }
  async function exportEvidence(event,request) {
    if(!exact(request,['source','purpose','after','limit'])||!valid(request.source)||!valid(request.purpose)||!Number.isSafeInteger(request.after??0)||(request.after??0)<0||!Number.isSafeInteger(request.limit??100)||(request.limit??100)<1||(request.limit??100)>500)return failure('AUDIT_INVALID_QUERY')
    const {source,purpose,after=0,limit=100}=request
    const caller=await authorised(event,source,'audit.export')
    if(!caller)return failure('AUDIT_DENIED')
    try{return await tx(caller.tenantId,async db=>{
      await control(db,caller,source,'audit.export')
      const scope=[caller.tenantId,source]
      const head=(await db.query('SELECT head_sequence,head_hash FROM audit.streams WHERE tenant_id=$1 AND source=$2 FOR SHARE',scope)).rows[0]
      const rows=(await db.query('SELECT sequence,evidence_id,received_at,assertion,record_hash FROM audit.evidence WHERE tenant_id=$1 AND source=$2 AND sequence>$3 ORDER BY sequence LIMIT $4',[...scope,after,limit+1])).rows
      const records=rows.slice(0,limit).map(r=>({...summarise(r),recordHash:r.record_hash}))
      const manifest={schemaVersion:1,source,purpose,recordedAt:now().toISOString(),after,cutoff:Number(head?.head_sequence??0),headHash:head?.head_hash??null,next:rows.length>limit?records.at(-1).sequence:null,disclosure:'minimised',limitation:'unsigned redacted projection; hashes do not independently prove underlying assertions or source truth'}
      return {status:'ok',manifest,records,digest:digest([manifest,records])}
    })}catch{return failure('AUDIT_UNAVAILABLE','unavailable')}
  }
  return Object.freeze({submit,query,verify,attest,exportEvidence,...createLifecycle({tx,authorised,control,now,definitions,approve:options.approveLifecycle})})
}
