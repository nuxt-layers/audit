import {operation,seed} from '../utils/audit'
export default defineEventHandler(async event=>{
 setResponseHeader(event,'Cache-Control','private, no-store')
 const token=process.env.AUDIT_ACCEPTANCE_TOKEN,peer=getRequestIP(event,{xForwardedFor:false})
 if(process.env.NODE_ENV!=='development'||getRequestHeader(event,'host')!=='127.0.0.1:3101'||(peer&&!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(peer))||getRequestHeader(event,'origin')!=='http://127.0.0.1:3101'||!token||!/^[a-f0-9]{64}$/.test(token)||getRequestHeader(event,'x-audit-test-token')!==token)throw createError({statusCode:403})
 if(!/^application\/json(?:\s*;|$)/i.test(getRequestHeader(event,'content-type')??''))throw createError({statusCode:415});const length=Number(getRequestHeader(event,'content-length'));if(!Number.isSafeInteger(length)||length<1||length>16384)throw createError({statusCode:413})
 const raw=await readRawBody(event);if(!raw||Buffer.byteLength(raw)>16384)throw createError({statusCode:413})
 let body;try{body=JSON.parse(raw)}catch{throw createError({statusCode:400})}
 if(body?.operation==='fixture'&&Object.keys(body).length===1)return seed()
 return operation(body)
})
