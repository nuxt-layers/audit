import { createHash, randomUUID } from 'node:crypto'
const valid=x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/.test(x)
const instant=x=>typeof x==='string'&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString()===x
const sha=x=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x)
const positive=x=>Number.isSafeInteger(x)&&x>0
const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).every(k=>keys.includes(k))
const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
const fail=(code,status='rejected')=>({status,code})
const genesis='0'.repeat(64)
const usable=x=>x.status==='verified'||x.status==='incomplete'
const scopeRequest=r=>valid(r?.source)&&valid(r?.purpose)
const proofShape=p=>p&&valid(p.reference)&&sha(p.digest)&&instant(p.observedAt)

export function createAdvanced({tx,authorised,control,now,definitions,required,verifyEvidence,verifyControls,verifyJournal,append,record,options,summarise,importSubmit,resolveProducer}){
  async function qualifiedTime(){
    try{const r=await options.readTime?.();return r?.quality==='qualified'&&instant(r.time)&&valid(r.reference)?r:null}catch{return null}
  }
  async function approval(caller,request,event){
    try{const r=await options.approveGovernance?.({caller,request,event});return r?.allowed===true&&valid(r.reference)?r:null}catch{return null}
  }
  async function changeDefinition(event,r){
    if(!exact(r,['source','purpose','requestId','type','version','operation','effectiveAt'])||!scopeRequest(r)||!valid(r.requestId)||!valid(r.type)||!positive(r.version)||!['activate','retire'].includes(r.operation)||!instant(r.effectiveAt))return fail('AUDIT_INVALID_CONTROL')
    const key=JSON.stringify([r.source,r.type,r.version])
    if(!definitions.has(key)||r.operation==='retire'&&required.has(key))return fail('AUDIT_BASELINE_UNSATISFIED')
    const caller=await authorised(event,r.source,'audit.definition.change',r.purpose)
    if(!caller)return fail('AUDIT_DENIED')
    const time=await qualifiedTime(),approved=await approval(caller,r,event)
    if(!time)return fail('AUDIT_TIME_UNAVAILABLE','unavailable')
    if(!approved)return fail('AUDIT_APPROVAL_REQUIRED')
    try{return await tx(caller.tenantId,async db=>{
      await control(db,caller,r.source,'audit.definition.change')
      const previous=(await db.query("SELECT entry_id,recorded_at,subject_id,kind,body FROM audit.journal WHERE tenant_id=$1 AND source=$2 AND request_id=$3",[caller.tenantId,r.source,r.requestId])).rows[0]
      if(previous){
        const b=previous.body
        return previous.kind==='definition'&&previous.subject_id===caller.subjectId&&b[0]===r.type&&b[1]===r.version&&b[2]===r.operation&&b[3]===r.effectiveAt?{status:'accepted',entryId:previous.entry_id,recordedAt:previous.recorded_at,duplicate:true}:fail('AUDIT_IDEMPOTENCY_CONFLICT')
      }
      if(r.effectiveAt<time.time)return fail('AUDIT_EFFECTIVE_TIME_PAST')
      await db.query('INSERT INTO audit.streams (tenant_id,source) VALUES ($1,$2) ON CONFLICT DO NOTHING',[caller.tenantId,r.source])
      return append(db,caller,r.source,r.requestId,'definition',[r.type,r.version,r.operation,r.effectiveAt,approved.reference,time.reference])
    })}catch{return fail('AUDIT_CONTROL_UNCERTAIN','uncertain')}
  }
  async function resourceQuery(event,r){
    if(!exact(r,['source','purpose','targetType','targetId','after','limit'])||!scopeRequest(r)||!valid(r.targetType)||!valid(r.targetId)||!Number.isSafeInteger(r.after??0)||(r.after??0)<0||!positive(r.limit??100)||(r.limit??100)>500)return fail('AUDIT_INVALID_QUERY')
    const {source,purpose,targetType,targetId,after=0,limit=100}=r
    const caller=await authorised(event,source,'audit.resource.query',purpose,{targetType,targetId})
    if(!caller)return fail('AUDIT_DENIED')
    try{return await tx(caller.tenantId,async db=>{
      await control(db,caller,source,'audit.resource.query')
      const rows=(await db.query("SELECT sequence,evidence_id,received_at,assertion FROM audit.evidence WHERE tenant_id=$1 AND source=$2 AND sequence>$3 AND assertion->>8=$4 AND assertion->>9=$5 ORDER BY sequence LIMIT $6",[caller.tenantId,source,after,targetType,targetId,limit+1])).rows
      const records=rows.slice(0,limit).map(summarise)
      return {status:'ok',records,next:rows.length>limit?records.at(-1).sequence:null,disclosure:'minimised',limitation:'disposed content is not attributable to the resource'}
    })}catch{return fail('AUDIT_UNAVAILABLE','unavailable')}
  }
  async function retention(event,r){
    if(!exact(r,['source','purpose','after','limit'])||!scopeRequest(r)||!Number.isSafeInteger(r.after??0)||(r.after??0)<0||!positive(r.limit??25)||(r.limit??25)>100)return fail('AUDIT_INVALID_QUERY')
    const {source,purpose,after=0,limit=25}=r
    const caller=await authorised(event,source,'audit.retention.run',purpose)
    if(!caller)return fail('AUDIT_DENIED')
    const time=await qualifiedTime()
    if(!time)return fail('AUDIT_TIME_UNAVAILABLE','unavailable')
    let rows
    try{rows=await tx(caller.tenantId,async db=>{
      await control(db,caller,source,'audit.retention.run')
      return (await db.query("SELECT sequence,evidence_id FROM audit.evidence WHERE tenant_id=$1 AND source=$2 AND sequence>$3 AND assertion IS NOT NULL AND jsonb_array_length(assertion) IN (23,26,30) AND assertion->>19<=$4 ORDER BY sequence LIMIT $5",[caller.tenantId,source,after,time.time,limit+1])).rows
    })}catch{return fail('AUDIT_UNAVAILABLE','unavailable')}
    const results=[]
    for(const row of rows.slice(0,limit)){
      const result=await record(event,{source,requestId:'retention:'+row.evidence_id,kind:'dispose',reference:row.evidence_id,reason:'retention-expiry'})
      results.push({evidenceId:row.evidence_id,status:result.status,code:result.code??null})
    }
    return {status:'observed',asOf:time.time,results,next:rows.length>limit?Number(rows[limit-1].sequence):null}
  }
  async function snapshot(db,scope){
    // Lock all three heads in the same order as protected writes; no network call while locked.
    const evidence=await verifyEvidence(db,scope)
    const journal=await verifyJournal(db,scope)
    const controls=await verifyControls(db,scope)
    if(!usable(evidence)||!usable(controls)||!usable(journal)&&journal.reason!=='no-journal')return null
    const heads=[{kind:'evidence',sequence:evidence.checked,hash:evidence.headHash},{kind:'journal',sequence:journal.checked??0,hash:journal.headHash??genesis},{kind:'controls',sequence:controls.checked,hash:controls.headHash}]
    if(heads.some(h=>!Number.isSafeInteger(h.sequence)||h.sequence<0||!sha(h.hash)))return null
    return {heads,evidence:evidence.status}
  }
  async function anchor(event,r){
    if(!exact(r,['source','purpose','requestId'])||!scopeRequest(r)||!valid(r.requestId))return fail('AUDIT_INVALID_CONTROL')
    const caller=await authorised(event,r.source,'audit.anchor',r.purpose)
    if(!caller)return fail('AUDIT_DENIED')
    if(!options.witness?.publish||!options.witness?.latest)return fail('AUDIT_WITNESS_UNAVAILABLE','unavailable')
    const scope=[caller.tenantId,r.source]
    let intent
    try{intent=await tx(caller.tenantId,async db=>{
      await control(db,caller,r.source,'audit.anchor')
      const old=(await db.query("SELECT statement FROM audit.exchanges WHERE tenant_id=$1 AND source=$2 AND request_id=$3 AND kind='anchor'",[...scope,r.requestId])).rows[0]
      if(old)return old.statement.purpose===r.purpose&&old.statement.actor===caller.subjectId?old.statement:null
      const s=await snapshot(db,scope)
      if(!s)return null
      const statement={tenantId:scope[0],source:scope[1],requestId:r.requestId,purpose:r.purpose,actor:caller.subjectId,heads:s.heads,evidence:s.evidence}
      await db.query("INSERT INTO audit.exchanges (tenant_id,source,request_id,kind,statement) VALUES ($1,$2,$3,'anchor',$4::jsonb) ON CONFLICT DO NOTHING",[...scope,r.requestId,JSON.stringify(statement)])
      return (await db.query("SELECT statement FROM audit.exchanges WHERE tenant_id=$1 AND source=$2 AND request_id=$3 AND kind='anchor'",[...scope,r.requestId])).rows[0]?.statement??null
    })}catch{return fail('AUDIT_CONTROL_UNCERTAIN','uncertain')}
    if(!intent||intent.actor!==caller.subjectId||intent.purpose!==r.purpose)return fail('AUDIT_ANCHOR_INTENT_CONFLICT')
    const commitment=anchorDigest(intent)
    try{
      const receipt=await options.witness.publish({statement:intent,digest:commitment})
      if(!proofShape(receipt)||receipt.digest!==commitment)return fail('AUDIT_WITNESS_UNCERTAIN','uncertain')
      const latest=await options.witness.latest({tenantId:scope[0],source:scope[1]})
      if(!latest||latest.verified!==true||latest.reference!==receipt.reference||latest.digest!==commitment)return fail('AUDIT_WITNESS_UNCERTAIN','uncertain')
      const saved=await persistReceipt(scope,r.requestId,'anchor',receipt)
      return saved?{status:'witnessed',reference:receipt.reference,digest:commitment,heads:intent.heads}:fail('AUDIT_CONTROL_UNCERTAIN','uncertain')
    }catch{return fail('AUDIT_WITNESS_UNCERTAIN','uncertain')}
  }
  const anchorDigest=s=>digest([s.tenantId,s.source,s.requestId,s.purpose,s.actor,s.heads.map(h=>[h.kind,h.sequence,h.hash]),s.evidence])
  async function persistReceipt(scope,requestId,kind,receipt){
    return tx(scope[0],async db=>{
      await db.query('INSERT INTO audit.exchange_receipts (tenant_id,source,request_id,kind,reference,digest,observed_at) VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT DO NOTHING',[...scope,requestId,kind,receipt.reference,receipt.digest,receipt.observedAt])
      const row=(await db.query('SELECT reference,digest FROM audit.exchange_receipts WHERE tenant_id=$1 AND source=$2 AND request_id=$3 AND kind=$4',[...scope,requestId,kind])).rows[0]
      return row?.reference===receipt.reference&&row.digest===receipt.digest
    })
  }
  async function verifyAnchor(event,r){
    if(!exact(r,['source','purpose'])||!scopeRequest(r))return fail('AUDIT_INVALID_QUERY')
    const caller=await authorised(event,r.source,'audit.anchor.verify',r.purpose)
    if(!caller)return fail('AUDIT_DENIED')
    const scope=[caller.tenantId,r.source]
    let proof
    try{proof=await options.witness?.latest?.({tenantId:scope[0],source:scope[1]})}catch{return {status:'unknown',reason:'witness-unavailable'}}
    if(!proofShape(proof)||proof.verified!==true||!valid(proof.requestId))return {status:'unknown',reason:'witness-unavailable'}
    try{return await tx(caller.tenantId,async db=>{
      await control(db,caller,r.source,'audit.anchor.verify')
      const row=(await db.query("SELECT statement FROM audit.exchanges WHERE tenant_id=$1 AND source=$2 AND request_id=$3 AND kind='anchor'",[...scope,proof.requestId])).rows[0]
      if(!row||anchorDigest(row.statement)!==proof.digest)return {status:'failed',reason:'witness-commitment-mismatch'}
      const current=await snapshot(db,scope)
      if(!current){const head=(await db.query('SELECT head_sequence FROM audit.streams WHERE tenant_id=$1 AND source=$2',scope)).rows[0];return !head&&row.statement.heads.some(h=>h.kind==='evidence'&&h.sequence>0)?{status:'failed',reason:'rollback-detected'}:{status:'unknown',reason:'local-integrity-unavailable'}}
      const anchored=row.statement.heads
      for(const h of anchored){
        const head=current.heads.find(x=>x.kind===h.kind)
        if(!head||head.sequence<h.sequence)return {status:'failed',reason:'rollback-detected'}
        if(h.sequence===0){if(h.hash!==genesis)return {status:'failed',reason:'anchor-genesis-mismatch'};continue}
        const table={evidence:['evidence','record_hash'],journal:['journal','hash'],controls:['control_chain','hash']}[h.kind]
        if(!table)return {status:'failed',reason:'invalid-anchor'}
        const stored=(await db.query('SELECT '+table[1]+' AS hash FROM audit.'+table[0]+' WHERE tenant_id=$1 AND source=$2 AND sequence=$3',[...scope,h.sequence])).rows[0]
        if(stored?.hash!==h.hash)return {status:'failed',reason:'anchored-prefix-mismatch'}
      }
      return {status:'verified-prefix',reference:proof.reference,heads:anchored,evidence:current.evidence,limitation:'independently witnessed prefix only; subsequent records not independently witnessed'}
    })}catch{return {status:'unknown',reason:'local-integrity-unavailable'}}
  }
  async function exchange(event,r){
    if(!exact(r,['source','purpose','requestId','direction','provider','packageDigest','reference'])||!scopeRequest(r)||!valid(r.requestId)||!['import','export','transfer-proposal'].includes(r.direction)||!valid(r.provider)||!sha(r.packageDigest)||!valid(r.reference))return fail('AUDIT_INVALID_CONTROL')
    const caller=await authorised(event,r.source,'audit.exchange',r.purpose)
    if(!caller)return fail('AUDIT_DENIED')
    if(!options.externalCustody?.exchange)return fail('AUDIT_EXTERNAL_UNAVAILABLE','unavailable')
    const approved=await approval(caller,r,event)
    if(!approved)return fail('AUDIT_APPROVAL_REQUIRED')
    const scope=[caller.tenantId,r.source],kind=r.direction
    const statement={tenantId:scope[0],source:scope[1],requestId:r.requestId,purpose:r.purpose,direction:kind,provider:r.provider,packageDigest:r.packageDigest,reference:r.reference,actor:caller.subjectId,approval:approved.reference}
    const commitment=digest([statement.tenantId,statement.source,statement.requestId,statement.purpose,statement.direction,statement.provider,statement.packageDigest,statement.reference,statement.actor,statement.approval])
    try{
      const matched=await tx(caller.tenantId,async db=>{
        await control(db,caller,r.source,'audit.exchange')
        await db.query('INSERT INTO audit.exchanges (tenant_id,source,request_id,kind,statement) VALUES ($1,$2,$3,$4,$5::jsonb) ON CONFLICT DO NOTHING',[...scope,r.requestId,kind,JSON.stringify({...statement,commitment})])
        const row=(await db.query('SELECT statement FROM audit.exchanges WHERE tenant_id=$1 AND source=$2 AND request_id=$3 AND kind=$4',[...scope,r.requestId,kind])).rows[0]
        return row?.statement.commitment===commitment
      })
      if(!matched)return fail('AUDIT_IDEMPOTENCY_CONFLICT')
      const receipt=await options.externalCustody.exchange(statement)
      if(!proofShape(receipt)||receipt.verified!==true||receipt.digest!==r.packageDigest)return fail('AUDIT_EXTERNAL_UNCERTAIN','uncertain')
      if(!await persistReceipt(scope,r.requestId,kind,receipt))return fail('AUDIT_EXTERNAL_UNCERTAIN','uncertain')
      return {status:'receipt-verified',reference:receipt.reference,digest:receipt.digest,classification:kind==='import'?'external-assertion-reference':'external-custody-receipt',authority:'unchanged'}
    }catch{return fail('AUDIT_EXTERNAL_UNCERTAIN','uncertain')}
  }
  async function importEvidence(event,r){
    if(!exact(r,['source','purpose','requestId','provider','packageDigest','reference'])||!scopeRequest(r)||!valid(r.requestId)||!valid(r.provider)||!sha(r.packageDigest)||!valid(r.reference))return fail('AUDIT_INVALID_CONTROL')
    const caller=await authorised(event,r.source,'audit.import',r.purpose)
    if(!caller)return fail('AUDIT_DENIED')
    if(!options.externalCustody?.readAssertion)return fail('AUDIT_EXTERNAL_UNAVAILABLE','unavailable')
    // The exchange receipt is separately verified and durable before local intake.
    const receipt=await exchange(event,{...r,direction:'import'})
    if(receipt.status!=='receipt-verified')return receipt
    let imported,producer
    try{
      imported=await options.externalCustody.readAssertion({tenantId:caller.tenantId,source:r.source,provider:r.provider,reference:r.reference,packageDigest:r.packageDigest})
      producer=await resolveProducer(event)
    }catch{return fail('AUDIT_EXTERNAL_UNCERTAIN','uncertain')}
    if(imported?.verified!==true||imported.digest!==r.packageDigest||!imported.assertion||producer?.tenantId!==caller.tenantId||producer.source!==r.source)return fail('AUDIT_EXTERNAL_ASSERTION_UNTRUSTED')
    // A source-owned stable external event identity is required; never synthesise a new business event on retry.
    const a=imported.assertion
    if(!valid(a.sourceEventId))return fail('AUDIT_EXTERNAL_ASSERTION_UNTRUSTED')
    const scope=[caller.tenantId,r.source]
    const link=[r.requestId,r.packageDigest,r.provider,r.reference,a.sourceEventId]
    try{
      const matched=await tx(caller.tenantId,async db=>{
        await control(db,caller,r.source,'audit.import')
        await db.query('INSERT INTO audit.streams (tenant_id,source) VALUES ($1,$2) ON CONFLICT DO NOTHING',scope)
        await db.query('SELECT head_sequence FROM audit.streams WHERE tenant_id=$1 AND source=$2 FOR UPDATE',scope)
        const existing=(await db.query('SELECT 1 FROM audit.import_links WHERE tenant_id=$1 AND source=$2 AND request_id=$3',[...scope,r.requestId])).rows.length
        if(!existing){
          const native=(await db.query('SELECT 1 FROM audit.evidence WHERE tenant_id=$1 AND source=$2 AND source_event_id=$3',[...scope,a.sourceEventId])).rows.length
          if(native)return false
        }
        await db.query('INSERT INTO audit.import_links (tenant_id,source,request_id,package_digest,provider,external_reference,source_event_id) VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT DO NOTHING',[...scope,...link])
        const row=(await db.query('SELECT package_digest,provider,external_reference,source_event_id FROM audit.import_links WHERE tenant_id=$1 AND source=$2 AND request_id=$3',[...scope,r.requestId])).rows[0]
        return row?.package_digest===r.packageDigest&&row.provider===r.provider&&row.external_reference===r.reference&&row.source_event_id===a.sourceEventId
      })
      if(!matched)return fail('AUDIT_IDEMPOTENCY_CONFLICT')
    }catch{return fail('AUDIT_CONTROL_UNCERTAIN','uncertain')}
    const local=await importSubmit(event,a,{tenantId:caller.tenantId,source:r.source,provider:r.provider,reference:r.reference,packageDigest:r.packageDigest,requestId:r.requestId})
    return {status:'import-observed',externalReceipt:receipt,localReceipt:local,classification:'external-assertion',authority:'unchanged'}
  }
  async function exchanges(event,r){
    if(!exact(r,['source','purpose','limit'])||!scopeRequest(r)||!positive(r.limit??50)||(r.limit??50)>100)return fail('AUDIT_INVALID_QUERY')
    const caller=await authorised(event,r.source,'audit.exchange.read',r.purpose)
    if(!caller)return fail('AUDIT_DENIED')
    try{return await tx(caller.tenantId,async db=>{
      await control(db,caller,r.source,'audit.exchange.read')
      const rows=(await db.query('SELECT e.request_id,e.kind,r.reference,r.digest,r.observed_at FROM audit.exchanges e LEFT JOIN audit.exchange_receipts r USING (tenant_id,source,request_id,kind) WHERE e.tenant_id=$1 AND e.source=$2 ORDER BY e.request_id,e.kind LIMIT $3',[caller.tenantId,r.source,(r.limit??50)+1])).rows
      return {status:'ok',records:rows.slice(0,r.limit??50).map(x=>({requestId:x.request_id,kind:x.kind,status:x.reference?'receipt-recorded':'pending-or-uncertain',reference:x.reference,digest:x.digest,observedAt:x.observed_at})),truncated:rows.length>(r.limit??50)}
    })}catch{return fail('AUDIT_UNAVAILABLE','unavailable')}
  }
  return {changeDefinition,resourceQuery,retention,anchor,verifyAnchor,exchange,importEvidence,exchanges}
}
