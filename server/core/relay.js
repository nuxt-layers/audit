// Worker-only adapter: producer owns the durable claim and checkpoint.
export function createAuditRelay({audit,source}){
  if(typeof audit?.submit!=='function'||typeof source?.claim!=='function'||typeof source?.checkpoint!=='function')throw new TypeError('AUDIT_INVALID_RELAY')
  return Object.freeze({
    async runOne(){
      let claim
      try{claim=await source.claim()}catch{return {status:'unavailable',code:'AUDIT_SOURCE_UNAVAILABLE'}}
      if(claim===null)return {status:'idle'}
      if(!claim||typeof claim.claimId!=='string'||!claim.claimId||!claim.assertion)return {status:'rejected',code:'AUDIT_INVALID_CLAIM'}
      let receipt
      try{receipt=await audit.submit(claim.event,claim.assertion)}catch{return {status:'uncertain',code:'AUDIT_CUSTODY_UNCERTAIN'}}
      if(receipt?.status!=='accepted'||receipt.disposition!=='retained')return {status:'pending',receipt}
      try{
        const result=await source.checkpoint(claim.claimId,receipt)
        return result?.status==='recorded'?{status:'checkpointed',receipt}:{status:'checkpoint-uncertain',receipt}
      }catch{return {status:'checkpoint-uncertain',receipt}}
    }
  })
}
// Maps an already authenticated transport claim through the host's trusted source projection.
// Transport acknowledgement must follow the accepted native receipt, never the reverse.
export function createAuditIntake({audit,resolveClaim}){
  if(typeof audit?.submit!=='function'||typeof resolveClaim!=='function')throw new TypeError('AUDIT_INVALID_RELAY')
  return async claim=>{
    let input
    try{input=await resolveClaim(claim)}catch{return {status:'rejected',code:'AUDIT_UNTRUSTED_CLAIM'}}
    if(!input||!input.assertion)return {status:'rejected',code:'AUDIT_UNTRUSTED_CLAIM'}
    return audit.submit(input.event,input.assertion)
  }
}
