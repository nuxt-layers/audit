// Optional host-owned HTTP bridge. Authentication, CSRF, cache/framing controls
// and request body limits remain the host's responsibility. No routes are registered.
const reads=new Set(['health','query','detail','verify','coverage','catalogue','review','exchanges','verifyAnchor'])
const writes=new Set(['record','attest','exportEvidence','changeDefinition','anchor','exchange','importEvidence','retention'])
const valid=x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/.test(x)
const denied=()=>({status:'rejected',code:'AUDIT_INVALID_OPERATOR_REQUEST'})
const scalarReads=new Set(['health','verify','coverage'])
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&(Object.getPrototypeOf(x)===Object.prototype||Object.getPrototypeOf(x)===null)
export function createAuditOperator({audit,allow}){
  if(!audit||typeof allow!=='function')throw new TypeError('AUDIT_INVALID_OPERATOR')
  return async (event,request)=>{
    if(!object(request)||Object.keys(request).length!==2||!Object.hasOwn(request,'operation')||!Object.hasOwn(request,'input'))return denied()
    const {operation,input}=request
    if((!reads.has(operation)&&!writes.has(operation))||!object(input)||!Object.hasOwn(input,'source')||!valid(input.source))return denied()
    // Scalar operations otherwise discard extra fields, including forged scope.
    if(scalarReads.has(operation)&&Object.keys(input).length!==1)return denied()
    // All public operator inputs are flat, scalar records. Snapshot before the
    // asynchronous policy decision so the executed command is the authorised one.
    if(Object.values(input).some(value=>!['string','number','boolean','undefined'].includes(typeof value)&&value!==null))return denied()
    const boundInput=Object.freeze({...input})
    // The host binds audience, operation, source and purpose before forwarding.
    try{if(await allow(event,{operation,input:boundInput,mode:reads.has(operation)?'read':'command'})!==true)return {status:'rejected',code:'AUDIT_DENIED'}}catch{return {status:'rejected',code:'AUDIT_DENIED'}}
    if(typeof audit[operation]!=='function')return {status:'unavailable',code:'AUDIT_UNAVAILABLE'}
    try{return scalarReads.has(operation)?await audit[operation](event,boundInput.source):await audit[operation](event,boundInput)}catch{return {status:'unavailable',code:'AUDIT_UNAVAILABLE'}}
  }
}

// Framework-neutral bounded JSON transport. The host owns its actual session,
// route policy and transport framing; its guard runs before any request body read.
export function createAuditOperatorHttp({operator,guard,getHeader,readRawBody}){
  if([operator,guard,getHeader,readRawBody].some(x=>typeof x!=='function'))throw new TypeError('AUDIT_INVALID_OPERATOR_HTTP')
  return async event=>{
    await guard(event)
    const reject=(statusCode,code)=>({statusCode,body:{status:'rejected',code}})
    if(!/^application\/json(?:\s*;|$)/i.test(getHeader(event,'content-type')??''))return reject(415,'AUDIT_JSON_REQUIRED')
    const length=getHeader(event,'content-length')
    if(typeof length!=='string'||!/^\d+$/.test(length)||!Number.isSafeInteger(Number(length))||Number(length)<1||Number(length)>16384)return reject(413,'AUDIT_BODY_LIMIT')
    let raw
    try{raw=await readRawBody(event,16384)}catch{return reject(400,'AUDIT_INVALID_BODY')}
    if(typeof raw!=='string'||Buffer.byteLength(raw)!==Number(length))return reject(413,'AUDIT_BODY_LIMIT')
    let request
    try{request=JSON.parse(raw)}catch{return reject(400,'AUDIT_INVALID_BODY')}
    try{return {statusCode:200,body:await operator(event,request)}}catch{return {statusCode:200,body:{status:'unavailable',code:'AUDIT_UNAVAILABLE'}}}
  }
}
