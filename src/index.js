import { createHash, randomUUID } from 'node:crypto'
import { createLifecycle } from './lifecycle.js'

const id = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/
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
const hashRow = (previous, sequence, evidenceId, receivedAt, assertion) => digest([previous,sequence,evidenceId,receivedAt,assertion])

export function createAudit(options) {
  if (!options || typeof options.pool?.connect !== 'function' || typeof options.resolveCaller !== 'function' || typeof options.resolveProducer !== 'function' || typeof options.decide !== 'function' || !Array.isArray(options.definitions)) throw new TypeError('AUDIT_INVALID_COMPOSITION')
  const {pool,resolveCaller,resolveProducer,decide} = options
  const now = options.now ?? (() => new Date())
  const definitions = new Map()
  for (const d of options.definitions) {
    if (!d || !valid(d.source) || !valid(d.type) || !Number.isSafeInteger(d.version) || d.version < 1 || !valid(d.policyRevision) || !valid(d.retentionClass) || !['standard','controlled','critical'].includes(d.captureTier)) throw new TypeError('AUDIT_INVALID_DEFINITION')
    const key = JSON.stringify([d.source,d.type,d.version])
    if (definitions.has(key)) throw new TypeError('AUDIT_DUPLICATE_DEFINITION')
    definitions.set(key,Object.freeze({...d}))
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
    if (!await permitted(p,'audit.submit',streamResource(producer.tenantId,producer.source))) return failure('AUDIT_DENIED')
    const assertion = projection(producer,e,d)
    const fingerprint = digest(assertion)
    try {
      return await tx(producer.tenantId,async db => {
        const scope = [producer.tenantId,producer.source]
        await db.query('INSERT INTO audit.streams (tenant_id,source) VALUES ($1,$2) ON CONFLICT DO NOTHING',scope)
        const head = (await db.query('SELECT head_sequence,head_hash FROM audit.streams WHERE tenant_id=$1 AND source=$2 FOR UPDATE',scope)).rows[0]
        const previous = (await db.query('SELECT evidence_id,received_at,fingerprint FROM audit.evidence WHERE tenant_id=$1 AND source=$2 AND source_event_id=$3',[...scope,e.sourceEventId])).rows[0]
        if (previous) return previous.fingerprint === fingerprint ? {status:'accepted',code:'AUDIT_DUPLICATE',evidenceId:previous.evidence_id,receivedAt:previous.received_at,duplicate:true} : failure('AUDIT_IDEMPOTENCY_CONFLICT')
        if (e.sourceSequence !== undefined) {
          const duplicateSequence = await db.query('SELECT 1 FROM audit.evidence WHERE tenant_id=$1 AND source=$2 AND source_sequence=$3',[...scope,e.sourceSequence])
          if (duplicateSequence.rows.length) return failure('AUDIT_SEQUENCE_CONFLICT')
        }
        const sequence = Number(head.head_sequence) + 1
        if (!Number.isSafeInteger(sequence)) throw new Error('AUDIT_SEQUENCE_EXHAUSTED')
        const evidenceId = randomUUID(), receivedAt = now().toISOString()
        const hash = hashRow(head.head_hash,sequence,evidenceId,receivedAt,assertion)
        await db.query('INSERT INTO audit.evidence (tenant_id,source,sequence,evidence_id,source_event_id,source_sequence,received_at,assertion,fingerprint,previous_hash,record_hash) VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9,$10,$11)',[...scope,sequence,evidenceId,e.sourceEventId,e.sourceSequence ?? null,receivedAt,JSON.stringify(assertion),fingerprint,head.head_hash,hash])
        await db.query('UPDATE audit.streams SET head_sequence=$3,head_hash=$4 WHERE tenant_id=$1 AND source=$2',[...scope,sequence,hash])
        return {status:'accepted',code:'AUDIT_ACCEPTED',evidenceId,receivedAt,duplicate:false}
      })
    } catch { return failure('AUDIT_CUSTODY_UNCERTAIN','uncertain') }
  }
  async function authorised(event,source,action) {
    if (!valid(source)) return null
    try {
      const caller = await resolveCaller(event)
      if (!asContext(caller) || !await permitted(caller,action,streamResource(caller.tenantId,source))) return null
      return {tenantId:caller.tenantId,subjectId:caller.subjectId}
    } catch { return null }
  }
  async function control(db,caller,source,action) {
    // Separate append-only control journal; internal writes never call public intake recursively.
    await db.query('INSERT INTO audit.control_events (id,tenant_id,source,subject_id,action,recorded_at) VALUES ($1,$2,$3,$4,$5,$6)',[randomUUID(),caller.tenantId,source,caller.subjectId,action,now().toISOString()])
  }
  async function query(event,request) {
    if (!exact(request,['source','after','limit']) || !valid(request.source) || !Number.isSafeInteger(request.after ?? 0) || (request.after ?? 0)<0 || !Number.isSafeInteger(request.limit ?? 100) || (request.limit ?? 100)<1 || (request.limit ?? 100)>500) return failure('AUDIT_INVALID_QUERY')
    const {source,after=0,limit=100} = request
    const caller = await authorised(event,source,'audit.query')
    if (!caller) return failure('AUDIT_DENIED')
    try {
      return await tx(caller.tenantId,async db => {
        await control(db,caller,source,'audit.query')
        const rows = (await db.query('SELECT sequence,evidence_id,received_at,assertion FROM audit.evidence WHERE tenant_id=$1 AND source=$2 AND sequence>$3 ORDER BY sequence LIMIT $4',[caller.tenantId,source,after,limit+1])).rows
        const page = rows.slice(0,limit).map(r => ({sequence:Number(r.sequence),evidenceId:r.evidence_id,receivedAt:r.received_at,type:r.assertion[6],version:r.assertion[7],outcome:r.assertion[10],occurrenceTime:r.assertion[11],captureTier:r.assertion[17]}))
        return {status:'ok',records:page,next:rows.length>limit?page.at(-1).sequence:null,disclosure:'minimised'}
      })
    } catch { return failure('AUDIT_UNAVAILABLE','unavailable') }
  }
  async function verify(event,source) {
    const caller = await authorised(event,source,'audit.verify')
    if (!caller) return failure('AUDIT_DENIED')
    try {
      return await tx(caller.tenantId,async db => {
        await control(db,caller,source,'audit.verify')
        const scope = [caller.tenantId,source]
        const head = (await db.query('SELECT head_sequence,head_hash FROM audit.streams WHERE tenant_id=$1 AND source=$2 FOR SHARE',scope)).rows[0]
        if (!head) return {status:'unknown',coverage:'unknown',reason:'no-stream'}
        let seq=0, hash=genesis
        const maximum=100000
        if (Number(head.head_sequence)>maximum) return {status:'unknown',coverage:'unknown',reason:'verification-bound'}
        for (;;) {
          const rows=(await db.query('SELECT sequence,evidence_id,received_at,assertion,fingerprint,previous_hash,record_hash,source_event_id,source_sequence FROM audit.evidence WHERE tenant_id=$1 AND source=$2 AND sequence>$3 ORDER BY sequence LIMIT 500',[...scope,seq])).rows
          if (!rows.length) break
          for (const row of rows) {
            const a=row.assertion, next=seq+1
            if (!Array.isArray(a) || a[0]!==scope[0] || a[1]!==scope[1] || a[5]!==row.source_event_id || (a[14]===null?null:String(a[14]))!==(row.source_sequence===null?null:String(row.source_sequence)) || Number(row.sequence)!==next || row.previous_hash!==hash || row.fingerprint!==digest(a) || row.record_hash!==hashRow(hash,next,row.evidence_id,row.received_at,a)) return {status:'failed',coverage:'unknown',checked:seq}
            seq=next; hash=row.record_hash
            if(seq>maximum) return {status:'unknown',coverage:'unknown',reason:'verification-bound'}
          }
        }
        return {status:seq===Number(head.head_sequence)&&hash===head.head_hash?'verified':'failed',coverage:'unknown',checked:seq,headHash:hash,assurance:'database-local-chain-only'}
      })
    } catch { return {status:'unknown',coverage:'unknown',reason:'unavailable'} }
  }
  return Object.freeze({submit,query,verify,...createLifecycle({tx,authorised,control,now,definitions,approve:options.approveLifecycle})})
}
