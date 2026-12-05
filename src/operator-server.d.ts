import type {Audit,AnchorRequest,DefinitionChange,ExchangeRequest,EvidenceQuery,LifecycleRequest,Query} from './index.js'
export type Scope={source:string;purpose:string}
export type OperatorRequest=
 | {operation:'health'|'verify'|'coverage';input:{source:string}}
 | {operation:'query';input:EvidenceQuery}
 | {operation:'detail';input:Scope&{evidenceId:string}}
 | {operation:'catalogue'|'attest'|'verifyAnchor';input:Scope}
 | {operation:'review';input:Query}
 | {operation:'exchanges';input:Scope&{limit?:number}}
 | {operation:'record';input:LifecycleRequest}
 | {operation:'exportEvidence'|'retention';input:Query&Scope}
 | {operation:'changeDefinition';input:DefinitionChange}
 | {operation:'anchor';input:AnchorRequest}
 | {operation:'exchange';input:ExchangeRequest}
 | {operation:'importEvidence';input:Omit<ExchangeRequest,'direction'>}
export type OperatorResult=Awaited<ReturnType<Audit<unknown>[OperatorRequest['operation']]>>
export function createAuditOperator<E>(input:{audit:Audit<E>;allow(event:E,request:OperatorRequest&{mode:'read'|'command'}):boolean|Promise<boolean>}):(event:E,request:OperatorRequest)=>Promise<OperatorResult>
