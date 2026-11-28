export type Caller = {tenantId:string; subjectId:string|null; assurance:unknown}
export type Producer = Caller & {source:string; actorKind:'human'|'service'|'delegated'|'automated'|'anonymous'|'unknown'; assuranceRef?:string}
export type Resource = {tenantId:string; type:'audit.stream'; id:string}
export type Action = 'audit.submit'|'audit.query'|'audit.verify'
export type CaptureTier = 'standard'|'controlled'|'critical'
export type Outcome = 'attempted'|'denied'|'authorised'|'committed'|'failed'|'compensated'|'reversed'|'cancelled'|'unconfirmed'|'pending'
export type Definition = {source:string;type:string;version:number;policyRevision:string;retentionClass:string;captureTier:CaptureTier}
export type Assertion = {sourceEventId:string;type:string;version:number;targetType:string;targetId:string;outcome:Outcome;occurrenceTime:string;observationTime:string;correlation?:string;sourceSequence?:number}
export interface Pool {connect():Promise<{query(text:string,values?:any[]):Promise<{rows:any[]}>;release():void}>}
export interface Options<E> {
 pool:Pool
 resolveCaller(event:E):Caller|null|Promise<Caller|null>
 resolveProducer(event:E):Producer|null|Promise<Producer|null>
 decide(caller:Caller,action:Action,resource:Resource):{allowed:boolean;reason:string}|Promise<{allowed:boolean;reason:string}>
 definitions:readonly Definition[]
 now?:()=>Date
}
export type Failure = {status:'rejected'|'uncertain'|'unavailable';code:string}
export type Receipt = Failure | {status:'accepted';code:'AUDIT_ACCEPTED'|'AUDIT_DUPLICATE';evidenceId:string;receivedAt:string;duplicate:boolean}
export type Query = {source:string;after?:number;limit?:number}
export type EvidenceSummary = {sequence:number;evidenceId:string;receivedAt:string;type:string;version:number;outcome:Outcome;occurrenceTime:string;captureTier:CaptureTier}
export type QueryResult = Failure | {status:'ok';records:EvidenceSummary[];next:number|null;disclosure:'minimised'}
export type Verification = Failure | {status:'verified'|'failed'|'unknown';coverage:'unknown';checked?:number;headHash?:string;assurance?:'database-local-chain-only';reason?:string}
export interface Audit<E> {
 submit(event:E,input:Assertion):Promise<Receipt>
 query(event:E,request:Query):Promise<QueryResult>
 verify(event:E,source:string):Promise<Verification>
}
export function createAudit<E>(options:Options<E>):Audit<E>
