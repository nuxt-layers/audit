import type {Audit} from './index.js'
import type {OperatorRequest,OperatorResult} from '../../shared/operator.js'
export type {OperatorRequest,OperatorResult,Scope} from '../../shared/operator.js'
export function createAuditOperator<E>(input:{audit:Audit<E>;allow(event:E,request:OperatorRequest&{mode:'read'|'command'}):boolean|Promise<boolean>}):(event:E,request:OperatorRequest)=>Promise<OperatorResult>

/** Host guard throws on denied session/origin; readRawBody must enforce maxBytes during transport reading. */
export function createAuditOperatorHttp<E>(input:{operator(event:E,request:OperatorRequest):Promise<OperatorResult>;guard(event:E):void|Promise<void>;getHeader(event:E,name:string):string|undefined;readRawBody(event:E,maxBytes:number):string|undefined|Promise<string|undefined>}):(event:E)=>Promise<{statusCode:200|400|413|415;body:OperatorResult}>
