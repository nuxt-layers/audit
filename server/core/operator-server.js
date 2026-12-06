// Optional host-owned HTTP bridge. Authentication, CSRF, cache/framing controls
// and request body limits remain the host's responsibility. No routes are registered.
const reads=new Set(['health','query','detail','verify','coverage','catalogue','review','exchanges','verifyAnchor'])
const writes=new Set(['record','attest','exportEvidence','changeDefinition','anchor','exchange','importEvidence','retention'])
const valid=x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/.test(x)
const denied={status:'rejected',code:'AUDIT_INVALID_OPERATOR_REQUEST'}
export function createAuditOperator({audit,allow}){
  if(!audit||typeof allow!=='function')throw new TypeError('AUDIT_INVALID_OPERATOR')
  return async (event,request)=>{
    if(!request||typeof request!=='object'||Array.isArray(request)||Object.keys(request).some(k=>!['operation','input'].includes(k)))return denied
    const {operation,input}=request
    if(!reads.has(operation)&&!writes.has(operation)||!input||typeof input!=='object'||Array.isArray(input)||!valid(input.source))return denied
    // The host binds audience, operation, source and purpose before forwarding.
    try{if(await allow(event,{operation,input,mode:reads.has(operation)?'read':'command'})!==true)return {status:'rejected',code:'AUDIT_DENIED'}}catch{return {status:'rejected',code:'AUDIT_DENIED'}}
    if(typeof audit[operation]!=='function')return {status:'unavailable',code:'AUDIT_UNAVAILABLE'}
    try{return ['health','verify','coverage'].includes(operation)?await audit[operation](event,input.source):await audit[operation](event,input)}catch{return {status:'unavailable',code:'AUDIT_UNAVAILABLE'}}
  }
}
