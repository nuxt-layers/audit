export type Caller = {tenantId:string; subjectId:string|null; assurance:unknown}
export type Producer = Caller & {source:string; actorKind:'human'|'service'|'delegated'|'automated'|'anonymous'|'unknown'; assuranceRef?:string}
export type Resource = {tenantId:string; type:'audit.stream'; id:string; purpose?:string}
export type Action = 'audit.submit'|'audit.query'|'audit.verify'|'audit.checkpoint'|'audit.preserve'|'audit.review'|'audit.review.read'|'audit.coverage'|'audit.health'|'audit.attest'|'audit.export'|'audit.dispose'|'audit.catalogue'|'audit.detail'
export type CaptureTier = 'standard'|'controlled'|'critical'
export type Outcome = 'attempted'|'denied'|'authorised'|'committed'|'failed'|'compensated'|'reversed'|'cancelled'|'unconfirmed'|'pending'
export type Definition = {source:string;type:string;version:number;policyRevision:string;retentionClass:string;captureTier:CaptureTier;family:number;purpose:string;sensitivity:string;allowedOutcomes:readonly Outcome[];allowedActors:readonly Producer['actorKind'][]}
export type Assertion = {sourceEventId:string;type:string;version:number;targetType:string;targetId:string;outcome:Outcome;occurrenceTime:string;observationTime:string;correlation?:string;sourceSequence?:number}
export interface Pool {connect():Promise<{query(text:string,values?:any[]):Promise<{rows:any[]}>;release():void}>}
export interface Options<E> {
 pool:Pool
 resolveCaller(event:E):Caller|null|Promise<Caller|null>
 resolveProducer(event:E):Producer|null|Promise<Producer|null>
 decide(caller:Caller,action:Action,resource:Resource):{allowed:boolean;reason:string}|Promise<{allowed:boolean;reason:string}>
 definitions:readonly Definition[]
 requiredDefinitions:readonly {source:string;type:string;version:number;minimumTier:CaptureTier}[]
 admit(input:{producer:Producer;definition:Definition;assertion:Assertion;receiptTime:string}):{allowed:boolean;reference:string;region:string;retainUntil:string;requireQualifiedTime:boolean}|Promise<{allowed:boolean;reference:string;region:string;retainUntil:string;requireQualifiedTime:boolean}>
 readTime?:()=>{time:string;quality:'qualified'|'degraded'|'unknown';reference?:string}|Promise<{time:string;quality:'qualified'|'degraded'|'unknown';reference?:string}>
 now?:()=>Date
 approveLifecycle?:(input:{event:E;caller:Caller;source:string;request:LifecycleRequest})=>Promise<{allowed:boolean;reference:string;eligibleAt?:string;dispositionReference?:string;residualMetadataAllowed?:boolean}>|{allowed:boolean;reference:string;eligibleAt?:string;dispositionReference?:string;residualMetadataAllowed?:boolean}
}
export type Failure = {status:'rejected'|'uncertain'|'unavailable';code:string}
export type Receipt = Failure | {status:'accepted';code:'AUDIT_ACCEPTED'|'AUDIT_DUPLICATE';evidenceId:string;receivedAt:string;duplicate:boolean;disposition:'retained'|'disposed'}
export type Query = {source:string;after?:number;limit?:number}
export type EvidenceSummary = {sequence:number;evidenceId:string;receivedAt:string} & ({disposition:'disposed'}|{disposition:'retained';type:string;version:number;outcome:Outcome;occurrenceTime:string;captureTier:CaptureTier;receiptTimeQuality:'qualified'|'degraded'|'unknown'})
export type QueryResult = Failure | {status:'ok';records:EvidenceSummary[];next:number|null;disclosure:'minimised'}
export type Verification = Failure | {status:'verified'|'failed'|'unknown'|'incomplete';disposed?:number;coverage:'unknown';checked?:number;headHash?:string;assurance?:'database-local-chain-only';reason?:string}
export interface Audit<E> {
 submit(event:E,input:Assertion):Promise<Receipt>
 query(event:E,request:EvidenceQuery):Promise<QueryResult>
 verify(event:E,source:string):Promise<Verification>
 record(event:E,request:LifecycleRequest):Promise<LifecycleReceipt>
 review(event:E,request:Query):Promise<ReviewResult>
 coverage(event:E,source:string):Promise<CoverageResult>
 health(event:E,source:string):Promise<HealthResult>
 attest(event:E,request:{source:string;purpose:string}):Promise<AttestationResult>
 exportEvidence(event:E,request:Query&{purpose:string}):Promise<ExportResult>
 catalogue(event:E,request:{source:string;purpose:string}):Promise<CatalogueResult>
 detail(event:E,request:{source:string;purpose:string;evidenceId:string}):Promise<DetailResult>
}
export function createAudit<E>(options:Options<E>):Audit<E>

export type LifecycleRequest = {source:string;requestId:string;reason:string} & ({kind:'checkpoint';first:number;last:number;reference?:never}|{kind:'annotation'|'dispute'|'finding'|'hold'|'release'|'dispose';reference:string;first?:never;last?:never})
export type LifecycleReceipt = Failure | {status:'accepted';entryId:string;recordedAt:string;duplicate:boolean}
export type ReviewResult = Failure | {status:'ok';records:{sequence:number;entryId:string;kind:LifecycleRequest['kind'];body:(string|number|null)[];recordedAt:string}[];next:number|null}
export type JournalVerification = {status:'verified'|'failed'|'unknown';checked?:number;headHash?:string;assurance?:'database-local-chain-only';reason?:string}
export type CoverageResult = Failure | {status:'unknown';reason:string;journal?:JournalVerification} | {status:'covered'|'incomplete';checkpointId:string;first:number;last:number;gaps:{first:number;last:number}[];journal:JournalVerification;limitation:string}
export type HealthResult = Failure | {status:'observed';accepted:number;activeHolds:number;definitions:number;integrity:'not-checked';coverage:'not-checked'}

export type AttestationResult = Failure | {status:'recorded';statement:{id:string;source:string;purpose:string;recordedAt:string;evidence:Verification;controls:JournalVerification;assurance:'database-local-chain-only';limitations:string[]};hash:string}
export type ExportResult = Failure | {status:'ok';manifest:{schemaVersion:1;source:string;purpose:string;recordedAt:string;after:number;cutoff:number;headHash:string|null;next:number|null;disclosure:'minimised';limitation:string};records:(EvidenceSummary&{recordHash:string})[];digest:string}

export type EvidenceQuery = Query & {purpose:string;type?:string;outcome?:Outcome;targetType?:string;targetId?:string;actorId?:string;from?:string;to?:string}
export type CatalogueResult = Failure | {status:'ok';records:(Definition&{baseline:CaptureTier|null})[];limitation:string}
export type DetailResult = Failure | {status:'ok';evidence:EvidenceSummary&{recordHash:string};provenance: null | {source:string;subjectId:string|null;actorKind:Producer['actorKind'];assuranceRef:string|null;sourceEventId:string;targetType:string;targetId:string;observationTime:string;correlation:string|null;sourceSequence:number|null;policyRevision:string;retentionClass:string;retentionPolicyRef:string|null;retainUntil:string|null;regionRef:string|null;timeReference:string|null;family:number|null;purpose:string|null;sensitivity:string|null}}
