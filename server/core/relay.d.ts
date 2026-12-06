import type {Audit,Assertion,Receipt} from './index.js'
export type Claim<E>={claimId:string;event:E;assertion:Assertion}
export interface SourceOutbox<E>{claim():Promise<Claim<E>|null>;checkpoint(claimId:string,receipt:Extract<Receipt,{status:'accepted'}>):Promise<{status:'recorded'|'unknown'}>}
export type RelayResult={status:'idle'}|{status:'unavailable'|'rejected'|'uncertain';code:string}|{status:'pending'|'checkpointed'|'checkpoint-uncertain';receipt:Receipt}
export function createAuditRelay<E>(options:{audit:Pick<Audit<E>,'submit'>;source:SourceOutbox<E>}):{runOne():Promise<RelayResult>}
export function createAuditIntake<E,C>(options:{audit:Pick<Audit<E>,'submit'>;resolveClaim(claim:C):Promise<{event:E;assertion:Assertion}|null>}):(claim:C)=>Promise<Receipt>
