import type {Audit} from './index.js'
import type {OperatorRequest,OperatorResult} from '../../shared/operator.js'
export type {OperatorRequest,OperatorResult,Scope} from '../../shared/operator.js'
export function createAuditOperator<E>(input:{audit:Audit<E>;allow(event:E,request:OperatorRequest&{mode:'read'|'command'}):boolean|Promise<boolean>}):(event:E,request:OperatorRequest)=>Promise<OperatorResult>
