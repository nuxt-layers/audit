<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { OperatorRequest, OperatorResult } from '../src/operator-server.js'
import { auditMessages } from './messages.js'

const props=withDefaults(defineProps<{
 sources:readonly {id:string;label:string}[]
 purpose:string
 invoke:(request:OperatorRequest)=>Promise<OperatorResult>
 messages?:Partial<typeof auditMessages>
 locale?:string
 timeZone?:string
 allowCommands?:boolean
}>(),{locale:'en-GB',timeZone:'UTC',allowCommands:false})
const m=computed(()=>({...auditMessages,...props.messages}))
const source=ref('')
const tab=ref('dashboard')
const tabs=['dashboard','evidence','integrity','definitions','review','portability','controls'] as const
const busy=ref(false), failure=ref(false), result=ref<OperatorResult|null>(null), selected=ref('')
const after=ref(0), type=ref(''), targetType=ref(''),targetId=ref(''),actorId=ref('')
const operation=ref(''), reference=ref(''),reason=ref(''),requestId=ref(''),version=ref(1), effectiveAt=ref(''),first=ref(1),last=ref(1),provider=ref(''),packageDigest=ref(''),confirmed=ref(false)
let generation=0
const records=computed(()=>result.value&&'records' in result.value&&Array.isArray(result.value.records)?result.value.records:[])
const next=computed(()=>result.value&&'next' in result.value&&typeof result.value.next==='number'?result.value.next:null)
const status=computed(()=>result.value?.status??'')
const scope=()=>({source:source.value,purpose:props.purpose})
const actions=['annotation','dispute','finding','hold','release','dispose','checkpoint','activate','retire','anchor','retention','import','transfer-proposal'] as const
const actionKeys:Record<string,keyof typeof auditMessages>={annotation:'annotate',dispute:'dispute',finding:'finding',hold:'hold',release:'release',dispose:'dispose',checkpoint:'checkpoint',activate:'activate',retire:'retire',anchor:'anchor',retention:'retention',import:'import','transfer-proposal':'transfer'}
const data=computed(()=>result.value?Object.entries(result.value).filter(([key])=>key!=='records'&&key!=='status'):[])
const receiptResult=computed(()=>status.value==='ok'&&result.value&&'manifest' in result.value||status.value==='recorded'&&result.value&&'statement' in result.value)
const fmt=(value:unknown):string=>{
 if(value===null||value===undefined)return '—'
 if(typeof value==='string'){
  if(/^\d{4}-\d\d-\d\dT/.test(value)&&Number.isFinite(Date.parse(value)))try{return new Intl.DateTimeFormat(props.locale,{dateStyle:'medium',timeStyle:'medium',timeZone:props.timeZone}).format(new Date(value))+' ('+value+')'}catch{return value}
  return value
 }
 if(typeof value==='number')return new Intl.NumberFormat(props.locale).format(value)
 if(typeof value==='boolean')return String(value)
 if(Array.isArray(value))return value.map(fmt).join('; ')
 if(typeof value==='object')return Object.entries(value).map(([k,v])=>k+': '+fmt(v)).join(' · ')
 return '—'
}
function clear(){generation++;busy.value=false;failure.value=false;result.value=null;after.value=0;selected.value='';confirmed.value=false;operation.value='';requestId.value=''}
watch([source,tab,()=>props.purpose],clear)
watch(()=>props.sources,()=>{if(!props.sources.some(s=>s.id===source.value))source.value='';clear()},{deep:true})
async function invoke(request:OperatorRequest){
 if(!source.value||!props.sources.some(s=>s.id===source.value)||busy.value)return
 const token=++generation
 busy.value=true;failure.value=false;result.value=null
 try{const value=await props.invoke(request);if(token===generation)result.value=value}catch{if(token===generation)failure.value=true}
 finally{if(token===generation)busy.value=false}
}
const load=()=>invoke({operation:'query',input:{...scope(),after:after.value,limit:25,...(type.value?{type:type.value}:{}),...(targetType.value?{targetType:targetType.value}:{}),...(targetId.value?{targetId:targetId.value}:{}),...(actorId.value?{actorId:actorId.value}:{})}})
function page(cursor:number){after.value=cursor;void load()}
function showDetail(id:string){selected.value=id;void invoke({operation:'detail',input:{...scope(),evidenceId:id}})}
function choose(value:string){operation.value=value;confirmed.value=false;requestId.value=globalThis.crypto.randomUUID()}
async function command(){
 if(!props.allowCommands||!confirmed.value||!requestId.value||busy.value)return
 const s=scope(),id=requestId.value,k=operation.value
 confirmed.value=false
 if(k==='checkpoint')return invoke({operation:'record',input:{source:s.source,requestId:id,kind:k,reason:reason.value,first:first.value,last:last.value}})
 if(k==='activate'||k==='retire')return invoke({operation:'changeDefinition',input:{...s,requestId:id,type:type.value,version:version.value,operation:k,effectiveAt:effectiveAt.value}})
 if(k==='anchor')return invoke({operation:'anchor',input:{...s,requestId:id}})
 if(k==='retention')return invoke({operation:'retention',input:{...s,limit:25}})
 if(k==='import')return invoke({operation:'importEvidence',input:{...s,requestId:id,provider:provider.value,packageDigest:packageDigest.value,reference:reference.value}})
 if(k==='transfer-proposal')return invoke({operation:'exchange',input:{...s,requestId:id,direction:k,provider:provider.value,packageDigest:packageDigest.value,reference:reference.value}})
 if(k==='annotation'||k==='dispute'||k==='finding'||k==='hold'||k==='release'||k==='dispose')return invoke({operation:'record',input:{source:s.source,requestId:id,kind:k,reference:reference.value,reason:reason.value}})
}
function download(){
 if(!receiptResult.value||!result.value)return
 const url=URL.createObjectURL(new Blob([JSON.stringify(result.value,null,2)],{type:'application/json'}))
 const a=document.createElement('a');a.href=url;a.download='audit-result.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
}
</script>

<template>
 <section class="space-y-5 text-pen-base-default" :aria-label="m.title">
  <header><h1 class="text-2xl font-semibold">{{m.title}}</h1><p class="text-sm">{{m.scopeNote}}</p></header>
  <label class="block">{{m.source}}
   <select v-model="source" class="block w-full border border-edge-input-default bg-fill-input-default text-pen-input-default rounded-md p-2">
    <option value="">{{m.select}}</option><option v-for="s in sources" :key="s.id" :value="s.id">{{s.label}}</option>
   </select>
  </label>
  <p v-if="!sources.length">{{m.unavailableSource}}</p>
  <nav :aria-label="m.title" class="flex flex-wrap gap-2">
   <button v-for="t in tabs" :key="t" type="button" :aria-pressed="tab===t" class="rounded-md border border-edge-base-default px-3 py-2 hover:bg-fill-secondary-hover focus-visible:outline-2" :class="tab===t?'bg-fill-secondary-selected text-pen-secondary-selected':'bg-fill-base-default text-pen-base-default'" @click="tab=t">{{m[t]}}</button>
  </nav>
  <p v-if="!source">{{m.noSource}}</p>
  <template v-else>
   <div v-if="tab==='dashboard'" class="space-y-2"><h2 class="font-semibold">{{m.dashboard}}</h2><button type="button" :disabled="busy" @click="invoke({operation:'health',input:{source}})">{{m.load}}</button></div>
   <div v-else-if="tab==='evidence'" class="space-y-3">
    <h2 class="font-semibold">{{m.evidence}}</h2>
    <form class="grid gap-2 sm:grid-cols-2" @submit.prevent="page(0)">
     <label>{{m.type}}<input v-model="type" class="block w-full border border-edge-input-default bg-fill-input-default rounded-md p-2"></label>
     <label>{{m.targetType}}<input v-model="targetType" class="block w-full border border-edge-input-default bg-fill-input-default rounded-md p-2"></label>
     <label>{{m.targetId}}<input v-model="targetId" class="block w-full border border-edge-input-default bg-fill-input-default rounded-md p-2"></label>
     <label>{{m.actorId}}<input v-model="actorId" class="block w-full border border-edge-input-default bg-fill-input-default rounded-md p-2"></label>
     <button type="submit" :disabled="busy">{{m.filter}}</button>
    </form>
    <div class="flex gap-3"><button type="button" :disabled="busy" @click="page(0)">{{m.previous}}</button><button type="button" :disabled="busy||next===null" @click="next!==null&&page(next)">{{m.next}}</button></div>
   </div>
   <div v-else-if="tab==='integrity'" class="space-y-2"><h2 class="font-semibold">{{m.integrity}}</h2><p>{{m.verificationUnknown}}</p><div class="flex flex-wrap gap-3"><button :disabled="busy" @click="invoke({operation:'verify',input:{source}})">{{m.verify}}</button><button :disabled="busy" @click="invoke({operation:'coverage',input:{source}})">{{m.coverage}}</button><button :disabled="busy" @click="invoke({operation:'verifyAnchor',input:scope()})">{{m.witness}}</button></div></div>
   <div v-else-if="tab==='definitions'"><h2 class="font-semibold">{{m.definitions}}</h2><button :disabled="busy" @click="invoke({operation:'catalogue',input:scope()})">{{m.catalogue}}</button></div>
   <div v-else-if="tab==='review'"><h2 class="font-semibold">{{m.review}}</h2><div class="flex gap-3"><button :disabled="busy" @click="invoke({operation:'review',input:{source,limit:50}})">{{m.reviewHistory}}</button><button :disabled="busy||next===null" @click="next!==null&&invoke({operation:'review',input:{source,after:next,limit:50}})">{{m.next}}</button></div></div>
   <div v-else-if="tab==='portability'" class="space-y-2"><h2 class="font-semibold">{{m.portability}}</h2><div class="flex flex-wrap gap-3"><button :disabled="busy" @click="invoke({operation:'exchanges',input:scope()})">{{m.exchanges}}</button><button v-if="allowCommands" :disabled="busy" @click="invoke({operation:'exportEvidence',input:{...scope(),limit:100}})">{{m.export}}</button><button v-if="allowCommands" :disabled="busy" @click="invoke({operation:'attest',input:scope()})">{{m.attest}}</button><button v-if="receiptResult" @click="download">{{m.exportFile}}</button></div></div>
   <div v-else-if="tab==='controls'" class="space-y-3">
    <h2 class="font-semibold">{{m.controls}}</h2>
    <p v-if="!allowCommands">{{m.notSelected}}</p>
    <form v-else class="space-y-3" @submit.prevent="command">
     <label>{{m.action}}<select :value="operation" class="block w-full border border-edge-input-default bg-fill-input-default rounded-md p-2" @change="choose(($event.target as HTMLSelectElement).value)"><option value="">{{m.notSelected}}</option><option v-for="a in actions" :key="a" :value="a">{{m[actionKeys[a]!]}}</option></select></label>
     <template v-if="operation">
      <label v-if="['annotation','dispute','finding','hold','release','dispose','import','transfer-proposal'].includes(operation)" class="block">{{m.reference}}<input v-model="reference" required class="block border border-edge-input-default bg-fill-input-default rounded-md p-2 w-full"></label>
      <label v-if="['annotation','dispute','finding','hold','release','dispose','checkpoint'].includes(operation)" class="block">{{m.reason}}<input v-model="reason" required class="block border border-edge-input-default bg-fill-input-default rounded-md p-2 w-full"></label>
      <template v-if="operation==='checkpoint'"><label>{{m.first}}<input v-model.number="first" type="number" min="1" required></label><label>{{m.last}}<input v-model.number="last" type="number" min="1" required></label></template>
      <template v-if="operation==='activate'||operation==='retire'"><label class="block">{{m.type}}<input v-model="type" required></label><label>{{m.version}}<input v-model.number="version" type="number" min="1" required></label><label class="block">{{m.effectiveAt}}<input v-model="effectiveAt" required placeholder="2026-12-05T15:00:00.000Z"></label></template>
      <template v-if="operation==='import'||operation==='transfer-proposal'"><label class="block">{{m.provider}}<input v-model="provider" required></label><label class="block">{{m.packageDigest}}<input v-model="packageDigest" required pattern="[a-f0-9]{64}"></label></template>
      <p>{{m.requestId}}: {{requestId}}</p><label class="flex gap-2"><input v-model="confirmed" type="checkbox" required>{{m.confirm}}</label>
      <button type="submit" :disabled="busy||!confirmed">{{m.execute}}</button>
     </template>
    </form>
   </div>
   <p v-if="busy" role="status">{{m.loading}}</p><p v-if="failure" role="alert">{{m.unavailable}}</p>
   <section v-if="result" aria-live="polite" :aria-label="m.result" class="space-y-3 border border-edge-base-default rounded-lg p-3">
    <h2 class="font-semibold">{{m.result}}</h2><p>{{m.status}}: <strong>{{status}}</strong></p><p>{{m.outcomeNote}}</p>
    <dl class="space-y-2"><div v-for="[key,value] in data" :key="key" class="break-all"><dt class="font-medium">{{key}}</dt><dd>{{fmt(value)}}</dd></div></dl>
    <p v-if="'records' in result&&!records.length">{{m.empty}}</p>
    <ul v-if="records.length" class="space-y-2">
     <li v-for="(item,i) in records" :key="i" class="border border-edge-base-default rounded-md p-3 break-all">
      <dl class="grid gap-1"><div v-for="(value,key) in item" :key="key"><dt class="font-medium">{{key}}</dt><dd>{{fmt(value)}}</dd></div></dl>
      <button v-if="tab==='evidence'&&'evidenceId' in item&&typeof item.evidenceId==='string'" @click="showDetail(item.evidenceId)">{{m.detail}}</button>
     </li>
    </ul>
   </section>
  </template>
  <p class="text-sm">{{m.noCache}}</p>
 </section>
</template>
