import { createHash, randomUUID } from 'node:crypto'

const valid = x => typeof x === 'string' && /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/.test(x)
const number = x => Number.isSafeInteger(x) && x > 0
const exact = (x,keys) => x && typeof x === 'object' && !Array.isArray(x) && Object.keys(x).every(k=>keys.includes(k))
const digest = x => createHash('sha256').update(JSON.stringify(x)).digest('hex')
const genesis = '0'.repeat(64)
const fail = (code,status='rejected') => ({status,code})
const kinds = new Set(['checkpoint','annotation','dispute','finding','hold','release','dispose'])

export function createLifecycle({tx,authorised,control,now,definitions,approve}) {
  async function append(db,caller,source,requestId,kind,body) {
    const scope=[caller.tenantId,source]
    if(kind==='hold'||kind==='dispose'||kind==='definition')await db.query('SELECT head_sequence FROM audit.streams WHERE tenant_id=$1 AND source=$2 FOR UPDATE',scope)
    const fingerprint=digest([caller.subjectId,kind,body])
    await db.query('INSERT INTO audit.journal_heads (tenant_id,source) VALUES ($1,$2) ON CONFLICT DO NOTHING',scope)
    const head=(await db.query('SELECT sequence,hash FROM audit.journal_heads WHERE tenant_id=$1 AND source=$2 FOR UPDATE',scope)).rows[0]
    const prior=(await db.query('SELECT entry_id,fingerprint,recorded_at FROM audit.journal WHERE tenant_id=$1 AND source=$2 AND request_id=$3',[...scope,requestId])).rows[0]
    if(prior) return prior.fingerprint===fingerprint?{status:'accepted',entryId:prior.entry_id,recordedAt:prior.recorded_at,duplicate:true}:fail('AUDIT_IDEMPOTENCY_CONFLICT')
    if(kind==='hold'||kind==='dispose'){
      const evidence=(await db.query('SELECT assertion FROM audit.evidence WHERE tenant_id=$1 AND source=$2 AND evidence_id=$3::uuid FOR UPDATE',[...scope,body[0]])).rows[0]
      if(!evidence||evidence.assertion===null)return fail('AUDIT_EVIDENCE_DISPOSED')
      if(kind==='dispose'){
        const held=(await db.query("SELECT 1 FROM audit.journal h WHERE h.tenant_id=$1 AND h.source=$2 AND h.kind='hold' AND h.body->>0=$3 AND NOT EXISTS (SELECT 1 FROM audit.journal r WHERE r.tenant_id=h.tenant_id AND r.source=h.source AND r.kind='release' AND r.body->>0=h.entry_id::text)",[...scope,body[0]])).rows.length
        if(held)return fail('AUDIT_PRESERVATION_HOLD')
        if(![23,26,30].includes(evidence.assertion.length)||evidence.assertion[19]>body[3])return fail('AUDIT_RETENTION_NOT_ELIGIBLE')
      }
    }
    if(kind==='definition'){
      const previous=(await db.query("SELECT body FROM audit.journal WHERE tenant_id=$1 AND source=$2 AND kind='definition' AND body->>0=$3 AND body->>1=$4 ORDER BY sequence DESC LIMIT 1",[...scope,body[0],String(body[1])])).rows[0]
      if(previous&&previous.body[3]>=body[3])return fail('AUDIT_DEFINITION_REVISION_CONFLICT')
    }
    if(kind==='release'){
      const held=(await db.query("SELECT entry_id FROM audit.journal WHERE tenant_id=$1 AND source=$2 AND entry_id=$3::uuid AND kind='hold'",[...scope,body[0]])).rows[0]
      if(!held)return fail('AUDIT_HOLD_NOT_FOUND')
      const released=(await db.query("SELECT 1 FROM audit.journal WHERE tenant_id=$1 AND source=$2 AND kind='release' AND body->>0=$3",[...scope,body[0]])).rows.length
      if(released)return fail('AUDIT_HOLD_RELEASED')
    }
    const seq=Number(head.sequence)+1
    if(!number(seq))throw new Error('AUDIT_JOURNAL_EXHAUSTED')
    const entryId=randomUUID(), recordedAt=now().toISOString()
    const hash=digest([head.hash,seq,entryId,requestId,caller.subjectId,kind,body,recordedAt])
    await db.query('INSERT INTO audit.journal (tenant_id,source,sequence,entry_id,request_id,subject_id,kind,body,recorded_at,fingerprint,previous_hash,hash) VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9,$10,$11,$12)',[...scope,seq,entryId,requestId,caller.subjectId,kind,JSON.stringify(body),recordedAt,fingerprint,head.hash,hash])
    await db.query('UPDATE audit.journal_heads SET sequence=$3,hash=$4 WHERE tenant_id=$1 AND source=$2',[...scope,seq,hash])
    if(kind==='dispose')await db.query('UPDATE audit.evidence SET assertion=NULL WHERE tenant_id=$1 AND source=$2 AND evidence_id=$3::uuid',[...scope,body[0]])
    return {status:'accepted',entryId,recordedAt,duplicate:false}
  }
  const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(x)
  async function record(event,request) {
    if(!exact(request,['source','requestId','kind','reference','reason','first','last'])||!valid(request.source)||!valid(request.requestId)||!kinds.has(request.kind)||!valid(request.reason))return fail('AUDIT_INVALID_CONTROL')
    const {source,requestId,kind,reference,reason,first,last}=request
    if(kind==='checkpoint'?(!number(first)||!number(last)||last<first||last-first>=100000||reference!==undefined):(!uuid(reference)||first!==undefined||last!==undefined))return fail('AUDIT_INVALID_CONTROL')
    const action=kind==='checkpoint'?'audit.checkpoint':kind==='dispose'?'audit.dispose':kind==='hold'||kind==='release'?'audit.preserve':'audit.review'
    const caller=await authorised(event,source,action)
    if(!caller||caller.subjectId===null)return fail('AUDIT_DENIED')
    let approval=null
    if(action==='audit.preserve'||action==='audit.checkpoint'||action==='audit.dispose'){
      try{
        approval=await approve?.({event,caller,source,request:{source,requestId,kind,reference,reason,first,last}})
        if(!valid(approval?.reference)||approval.allowed!==true||kind==='dispose'&&(!valid(approval.dispositionReference)||approval.residualMetadataAllowed!==true||typeof approval.eligibleAt!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(approval.eligibleAt)||!Number.isFinite(Date.parse(approval.eligibleAt))||new Date(approval.eligibleAt).toISOString()!==approval.eligibleAt))return fail('AUDIT_APPROVAL_REQUIRED')
      }catch{return fail('AUDIT_APPROVAL_REQUIRED')}
    }
    const body=kind==='checkpoint'?[first,last,reason,approval.reference]:kind==='dispose'?[reference,reason,approval.reference,approval.eligibleAt,approval.dispositionReference]:[reference,reason,approval?.reference??null]
    try{return await tx(caller.tenantId,async db=>{
      if(kind!=='checkpoint'&&kind!=='release'){
        const found=(await db.query('SELECT 1 FROM audit.evidence WHERE tenant_id=$1 AND source=$2 AND evidence_id=$3::uuid',[caller.tenantId,source,reference])).rows.length
        if(!found)return fail('AUDIT_EVIDENCE_NOT_FOUND')
      }
      await control(db,caller,source,action)
      return append(db,caller,source,requestId,kind,body)
    })}catch{return fail('AUDIT_CONTROL_UNCERTAIN','uncertain')}
  }
  async function review(event,request){
    if(!exact(request,['source','after','limit'])||!valid(request.source)||!Number.isSafeInteger(request.after??0)||(request.after??0)<0||!number(request.limit??100)||(request.limit??100)>500)return fail('AUDIT_INVALID_QUERY')
    const {source,after=0,limit=100}=request
    const caller=await authorised(event,source,'audit.review.read')
    if(!caller)return fail('AUDIT_DENIED')
    try{return await tx(caller.tenantId,async db=>{
      await control(db,caller,source,'audit.review.read')
      const rows=(await db.query('SELECT sequence,entry_id,kind,body,recorded_at FROM audit.journal WHERE tenant_id=$1 AND source=$2 AND sequence>$3 ORDER BY sequence LIMIT $4',[caller.tenantId,source,after,limit+1])).rows
      const records=rows.slice(0,limit).map(r=>({sequence:Number(r.sequence),entryId:r.entry_id,kind:r.kind,body:r.body,recordedAt:r.recorded_at}))
      return {status:'ok',records,next:rows.length>limit?records.at(-1).sequence:null}
    })}catch{return fail('AUDIT_UNAVAILABLE','unavailable')}
  }
  async function verifyJournal(db,scope){
    const head=(await db.query('SELECT sequence,hash FROM audit.journal_heads WHERE tenant_id=$1 AND source=$2 FOR SHARE',scope)).rows[0]
    if(!head)return {status:'unknown',reason:'no-journal'}
    if(Number(head.sequence)>100000)return {status:'unknown',reason:'verification-bound'}
    let seq=0,hash=genesis
    for(;;){
      const rows=(await db.query('SELECT * FROM audit.journal WHERE tenant_id=$1 AND source=$2 AND sequence>$3 ORDER BY sequence LIMIT 500',[...scope,seq])).rows
      if(!rows.length)break
      for(const r of rows){
        const next=seq+1
        if(Number(r.sequence)!==next||r.previous_hash!==hash||r.fingerprint!==digest([r.subject_id,r.kind,r.body])||r.hash!==digest([hash,next,r.entry_id,r.request_id,r.subject_id,r.kind,r.body,r.recorded_at]))return {status:'failed',checked:seq}
        seq=next;hash=r.hash
        if(seq>100000)return {status:'unknown',reason:'verification-bound'}
      }
    }
    return {status:seq===Number(head.sequence)&&hash===head.hash?'verified':'failed',checked:seq,headHash:hash,assurance:'database-local-chain-only'}
  }
  async function coverage(event,source){
    const caller=await authorised(event,source,'audit.coverage')
    if(!caller)return fail('AUDIT_DENIED')
    try{return await tx(caller.tenantId,async db=>{
      await control(db,caller,source,'audit.coverage')
      const scope=[caller.tenantId,source]
      const journal=await verifyJournal(db,scope)
      if(journal.status!=='verified')return {status:'unknown',journal,reason:'checkpoint-unverified'}
      const cp=(await db.query("SELECT entry_id,body FROM audit.journal WHERE tenant_id=$1 AND source=$2 AND kind='checkpoint' ORDER BY sequence DESC LIMIT 1",scope)).rows[0]
      if(!cp)return {status:'unknown',journal,reason:'no-checkpoint'}
      const [first,last]=cp.body
      if(!number(first)||!number(last)||last<first||last-first>=100000)return {status:'unknown',journal,reason:'invalid-checkpoint'}
      const rows=(await db.query('SELECT source_sequence FROM audit.evidence WHERE tenant_id=$1 AND source=$2 AND source_sequence BETWEEN $3 AND $4 ORDER BY source_sequence',[...scope,first,last])).rows
      const gaps=[]
      let expected=first
      for(const r of rows){const n=Number(r.source_sequence);if(n>expected)gaps.push({first:expected,last:n-1});expected=n+1}
      if(expected<=last)gaps.push({first:expected,last})
      return {status:gaps.length?'incomplete':'covered',checkpointId:cp.entry_id,first,last,gaps,journal,limitation:'registered-source-sequence-presence-only; evidence integrity and source truth require separate verification'}
    })}catch{return {status:'unknown',reason:'unavailable'}}
  }
  async function health(event,source){
    const caller=await authorised(event,source,'audit.health')
    if(!caller)return fail('AUDIT_DENIED')
    try{return await tx(caller.tenantId,async db=>{
      await control(db,caller,source,'audit.health')
      const scope=[caller.tenantId,source]
      const head=(await db.query('SELECT head_sequence FROM audit.streams WHERE tenant_id=$1 AND source=$2',scope)).rows[0]
      const holds=(await db.query("SELECT count(*)::text AS count FROM audit.journal h WHERE h.tenant_id=$1 AND h.source=$2 AND h.kind='hold' AND NOT EXISTS (SELECT 1 FROM audit.journal r WHERE r.tenant_id=h.tenant_id AND r.source=h.source AND r.kind='release' AND r.body->>0=h.entry_id::text)",scope)).rows[0]
      return {status:'observed',accepted:Number(head?.head_sequence??0),activeHolds:Number(holds.count),definitions:[...definitions.values()].filter(d=>d.source===source).length,integrity:'not-checked',coverage:'not-checked'}
    })}catch{return fail('AUDIT_UNAVAILABLE','unavailable')}
  }
  return {record,review,coverage,health,append,verifyJournal}
}
