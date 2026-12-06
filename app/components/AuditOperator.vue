<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { UiSurface, UiWorkspace, UiButton, UiInput, UiSelectMenu, UiBadge, UiEmptyState, UiTable } from '#components'
import type { OperatorRequest, OperatorResult } from '../../shared/operator.js'
import { auditMessages } from '../messages/audit.js'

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
const source=ref(props.sources.length===1?props.sources[0]!.id:'')
const tabs=['dashboard','evidence','integrity','definitions','review','portability','controls'] as const
const tab=ref<typeof tabs[number]>('dashboard')
const busy=ref(false), failure=ref(false), result=ref<OperatorResult|null>(null), selected=ref('')
const after=ref(0), type=ref(''), targetType=ref(''),targetId=ref(''),actorId=ref('')
const operation=ref(''), reference=ref(''),reason=ref(''),requestId=ref(''),version=ref(1), effectiveAt=ref(''),first=ref(1),last=ref(1),provider=ref(''),packageDigest=ref(''),confirmed=ref(false)
let generation=0
const records=computed<Readonly<Record<string,unknown>>[]>(()=>result.value&&'records' in result.value&&Array.isArray(result.value.records)?result.value.records as Readonly<Record<string,unknown>>[]:[])
const next=computed(()=>result.value&&'next' in result.value&&typeof result.value.next==='number'?result.value.next:null)
const status=computed(()=>result.value?.status??'')
const scope=()=>({source:source.value,purpose:props.purpose})
const actions=['annotation','dispute','finding','hold','release','dispose','checkpoint','activate','retire','anchor','retention','import','transfer-proposal'] as const
const actionKeys:Record<string,keyof typeof auditMessages>={annotation:'annotate',dispute:'dispute',finding:'finding',hold:'hold',release:'release',dispose:'dispose',checkpoint:'checkpoint',activate:'activate',retire:'retire',anchor:'anchor',retention:'retention',import:'import','transfer-proposal':'transfer'}
const sectionDescription=computed(()=>({dashboard:m.value.overviewDescription,evidence:m.value.evidenceDescription,integrity:m.value.integrityDescription,definitions:m.value.definitionsDescription,review:m.value.reviewDescription,portability:m.value.portabilityDescription,controls:m.value.controlsDescription})[tab.value])
const actionDescriptions=computed(()=>({annotation:m.value.annotationDescription,dispute:m.value.disputeDescription,finding:m.value.findingDescription,hold:m.value.holdDescription,release:m.value.releaseDescription,dispose:m.value.disposeDescription,checkpoint:m.value.checkpointDescription,activate:m.value.activateDescription,retire:m.value.retireDescription,anchor:m.value.anchorDescription,retention:m.value.retentionDescription,import:m.value.importDescription,'transfer-proposal':m.value.transferDescription}) as Record<string,string>)
const actionLabels=computed(()=>Object.fromEntries(actions.map(a=>[a,m.value[actionKeys[a]!]])))
const health=computed(()=>result.value?.status==='observed'&&'activeHolds' in result.value&&'accepted' in result.value&&'definitions' in result.value?result.value:null)
const metrics=computed(()=>[{label:m.value.acceptedEvidence,value:health.value?fmt(health.value.accepted):'—'},{label:m.value.activeHolds,value:health.value?fmt(health.value.activeHolds):'—'},{label:m.value.registeredDefinitions,value:health.value?fmt(health.value.definitions):'—'}])
const statusLabel=computed(()=>{const labels:Record<string,string>={observed:m.value.observed,verified:m.value.verified,unknown:m.value.statusUnknown,failed:m.value.statusFailed,rejected:m.value.statusRejected,uncertain:m.value.statusUncertain,unavailable:m.value.statusUnavailable,accepted:m.value.statusAccepted,ok:m.value.statusOk,incomplete:m.value.statusIncomplete,covered:m.value.statusCovered,recorded:m.value.statusRecorded,witnessed:m.value.statusWitnessed,'verified-prefix':m.value.statusVerifiedPrefix,'receipt-verified':m.value.statusReceiptVerified,'import-observed':m.value.statusImportObserved};return labels[status.value]??status.value})
const sourceLabels=computed(()=>Object.fromEntries(props.sources.map(s=>[s.id,s.label])))
const tone=computed<'success'|'neutral'|'error'|'warning'>(()=>['failed','rejected'].includes(status.value)?'error':['unknown','incomplete','uncertain','unavailable'].includes(status.value)?'warning':['verified','verified-prefix','accepted','witnessed'].includes(status.value)?'success':'neutral')
const evidenceRows=computed(()=>records.value.flatMap(r=>'evidenceId' in r&&typeof r.evidenceId==='string'?[{...r,evidenceId:r.evidenceId,receipt:fmt('receivedAt' in r?r.receivedAt:null)}]:[]))
const evidenceColumns=computed(()=>[{accessorKey:'sequence',header:m.value.sequence},{accessorKey:'evidenceId',header:m.value.evidenceId},{accessorKey:'type',header:m.value.type},{accessorKey:'outcome',header:m.value.outcome},{accessorKey:'receipt',header:m.value.receivedAt},{accessorKey:'disposition',header:m.value.disposition}])
const navIcons:Record<string,string>={dashboard:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',evidence:'M6 3h9l4 4v14H6zM14 3v5h5M9 12h7M9 16h7',integrity:'M12 3l8 4v5c0 5-8 9-8 9s-8-4-8-9V7zM8 12l3 3 5-6',definitions:'M4 5h16M4 12h16M4 19h16M8 3v4M16 10v4M10 17v4',review:'M4 4h16v12H8l-4 4zM8 8h8M8 12h6',portability:'M12 3v12M7 10l5 5 5-5M4 17v4h16v-4',controls:'M12 3v4M12 17v4M3 12h4M17 12h4M8 8l-3-3M16 16l3 3M16 8l3-3M8 16l-3 3M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10'}
const data=computed(()=>result.value?Object.entries(result.value).filter(([key])=>key!=='records'&&key!=='status'):[])
const receiptResult=computed(()=>status.value==='ok'&&result.value&&'manifest' in result.value||status.value==='recorded'&&result.value&&'statement' in result.value)
function fmt(value:unknown):string{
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
function resetCommand(){confirmed.value=false;operation.value='';requestId.value='';reference.value='';reason.value='';version.value=1;effectiveAt.value='';first.value=1;last.value=1;provider.value='';packageDigest.value=''}
function clear(){generation++;busy.value=false;failure.value=false;result.value=null;after.value=0;selected.value='';resetCommand()}
let mounted=false
const refresh=()=>invoke({operation:'health',input:{source:source.value}})
function resetView(){clear();if(mounted&&tab.value==='dashboard'&&source.value)void refresh()}
watch([source,tab,()=>props.purpose],resetView)
watch(()=>props.sources,()=>{if(!props.sources.some(s=>s.id===source.value))source.value=props.sources.length===1?props.sources[0]!.id:'';else resetView()},{deep:true})
watch(()=>props.allowCommands,allowed=>{if(!allowed&&tab.value==='controls')clear()})
onMounted(()=>{mounted=true;if(tab.value==='dashboard'&&source.value)void refresh()})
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
function choose(value:string){resetCommand();if(!actions.some(a=>a===value))return;operation.value=value;requestId.value=globalThis.crypto.randomUUID()}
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
 <UiSurface as="section" :bordered="false" class="audit-panel gap-step-md" labelled-by="audit-title">
  <header class="space-y-step-xs"><h1 id="audit-title" class="text-title font-bold wrap-anywhere">{{m.title}}</h1><p class="text-body text-pen-muted-default audit-copy">{{m.scopeNote}}</p></header>
  <nav :aria-label="m.title" class="audit-nav flex flex-wrap gap-step-xs border-b border-edge-base-default">
   <UiButton v-for="t in tabs" :key="t" type="button" variant="quiet" touch-target :aria-pressed="tab===t" class="audit-tab gap-step-xs rounded-t-control" :class="tab===t?'border-b-2! border-edge-primary-default':''" @click="tab=t"><svg aria-hidden="true" focusable="false" class="size-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path :d="navIcons[t]"/></svg><span class="wrap-anywhere">{{m[t]}}</span></UiButton>
  </nav>
  <UiWorkspace>
   <template #toolbar><div class="audit-scope gap-step-md">
     <label class="gap-step-2xs">{{m.source}}<UiSelectMenu :aria-label="m.source" v-model="source" :items="sources.map(s=>s.id)" :item-labels="sourceLabels" :placeholder="m.select" :disabled="!sources.length" class="min-h-[44px] w-full"/></label>
     <div v-if="tab==='dashboard'" class="flex flex-wrap gap-step-sm"><UiButton touch-target variant="secondary" :disabled="busy||!source" @click="refresh">{{m.refresh}}</UiButton></div>
    </div><p v-if="!sources.length" role="status">{{m.unavailableSource}}</p></template>
  <p v-if="!source" role="status">{{m.noSource}}</p>
  <template v-else>
   <div class="space-y-step-xs"><h2 class="text-heading font-bold wrap-anywhere">{{m[tab]}}</h2><p class="text-body text-pen-muted-default audit-copy">{{sectionDescription}}</p></div>
   <div v-if="tab==='dashboard'" class="space-y-step-md">
    <dl class="audit-fields audit-metrics gap-step-md"><UiSurface v-for="metric in metrics" :key="metric.label" as="div" class="min-w-0"><dt class="text-caption text-pen-muted-default wrap-anywhere">{{metric.label}}</dt><dd class="text-title font-semibold tabular-nums wrap-anywhere">{{metric.value}}</dd></UiSurface></dl>
    <div class="audit-fields audit-metrics gap-step-md"><UiSurface as="div" class="space-y-step-sm"><h3 class="font-semibold">{{m.integrity}}</h3><p><UiBadge tone="neutral">{{m.notChecked}}</UiBadge></p><p class="text-body text-pen-muted-default">{{m.integrityHint}}</p><UiButton touch-target variant="secondary" @click="tab='integrity'">{{m.openIntegrity}}</UiButton></UiSurface><UiSurface as="div" class="space-y-step-sm"><h3 class="font-semibold">{{m.evidence}}</h3><p class="text-body text-pen-muted-default">{{m.evidenceHint}}</p><UiButton touch-target variant="secondary" @click="tab='evidence'">{{m.openEvidence}}</UiButton></UiSurface></div>
    <p class="text-body text-pen-muted-default audit-copy">{{m.healthLimit}}</p>
   </div>
   <div v-else-if="tab==='evidence'" class="space-y-step-md">
    <form class="audit-fields gap-step-md" @submit.prevent="page(0)">
     <label class="gap-step-2xs">{{m.type}}<UiInput v-model="type" type="search" maxlength="128" class="min-h-[44px] w-full" /></label>
     <label class="gap-step-2xs">{{m.targetType}}<UiInput v-model="targetType" type="search" maxlength="128" class="min-h-[44px] w-full" /></label>
     <label class="gap-step-2xs">{{m.targetId}}<UiInput v-model="targetId" type="search" maxlength="128" class="min-h-[44px] w-full" /></label>
     <label class="gap-step-2xs">{{m.actorId}}<UiInput v-model="actorId" type="search" maxlength="128" class="min-h-[44px] w-full" /></label>
     <UiButton touch-target type="submit" :disabled="busy">{{m.filter}}</UiButton>
    </form>
    <div class="flex flex-wrap gap-step-sm"><UiButton touch-target variant="secondary" :disabled="busy||after===0&&!selected" @click="page(0)">{{m.previous}}</UiButton><UiButton touch-target variant="secondary" :disabled="busy||next===null" @click="next!==null&&page(next)">{{m.next}}</UiButton><UiButton v-if="selected" touch-target variant="secondary" :disabled="busy" @click="selected='';load()">{{m.backToEvidence}}</UiButton></div><p v-if="!result&&!busy&&!failure" class="text-body text-pen-muted-default">{{m.queryPrompt}}</p>
   </div>
   <div v-else-if="tab==='integrity'" class="space-y-step-sm"><p>{{m.verificationUnknown}}</p><div class="flex flex-wrap gap-step-sm"><UiButton touch-target :disabled="busy" @click="invoke({operation:'verify',input:{source}})">{{m.verify}}</UiButton><UiButton touch-target :disabled="busy" @click="invoke({operation:'coverage',input:{source}})">{{m.coverage}}</UiButton><UiButton touch-target :disabled="busy" @click="invoke({operation:'verifyAnchor',input:scope()})">{{m.witness}}</UiButton></div></div>
   <div v-else-if="tab==='definitions'"><UiButton touch-target :disabled="busy" @click="invoke({operation:'catalogue',input:scope()})">{{m.catalogue}}</UiButton></div>
   <div v-else-if="tab==='review'"><div class="flex flex-wrap gap-step-sm"><UiButton touch-target :disabled="busy" @click="invoke({operation:'review',input:{source,limit:50}})">{{m.reviewHistory}}</UiButton><UiButton touch-target :disabled="busy||next===null" @click="next!==null&&invoke({operation:'review',input:{source,after:next,limit:50}})">{{m.next}}</UiButton></div></div>
   <div v-else-if="tab==='portability'" class="space-y-step-sm"><div class="flex flex-wrap gap-step-sm"><UiButton touch-target :disabled="busy" @click="invoke({operation:'exchanges',input:scope()})">{{m.exchanges}}</UiButton><UiButton touch-target v-if="allowCommands" :disabled="busy" @click="invoke({operation:'exportEvidence',input:{...scope(),limit:100}})">{{m.export}}</UiButton><UiButton touch-target v-if="allowCommands" :disabled="busy" @click="invoke({operation:'attest',input:scope()})">{{m.attest}}</UiButton><UiButton touch-target v-if="receiptResult" @click="download">{{m.exportFile}}</UiButton></div></div>
   <div v-else-if="tab==='controls'" class="space-y-step-md">
    <p v-if="!allowCommands" class="text-body">{{m.commandsUnavailable}}</p>
    <form v-else class="audit-command space-y-step-md" @submit.prevent="command">
     <label class="gap-step-2xs">{{m.action}}<UiSelectMenu :aria-label="m.action" :model-value="operation" :items="actions" :item-labels="actionLabels" :placeholder="m.notSelected" :disabled="busy" class="min-h-[44px] w-full" @update:model-value="choose"/></label>
     <p v-if="!operation" class="text-body text-pen-muted-default">{{m.chooseCommand}}</p>
     <fieldset v-else class="audit-fields gap-step-md rounded-panel border border-edge-base-default p-step-md" :disabled="busy">
      <legend class="px-step-xs text-heading font-semibold wrap-anywhere">{{actionLabels[operation]}}</legend>
      <p class="audit-wide text-body text-pen-muted-default">{{actionDescriptions[operation]}}</p>
      <label v-if="['annotation','dispute','finding','hold','release','dispose','import','transfer-proposal'].includes(operation)" class="block">{{m.reference}}<UiInput v-model="reference" required class="min-h-[44px] w-full" /></label>
      <label v-if="['annotation','dispute','finding','hold','release','dispose','checkpoint'].includes(operation)" class="block">{{m.reason}}<UiInput v-model="reason" required class="min-h-[44px] w-full" /></label>
      <template v-if="operation==='checkpoint'"><label>{{m.first}}<input v-model.number="first" type="number" min="1" required></label><label>{{m.last}}<input v-model.number="last" type="number" min="1" required></label></template>
      <template v-if="operation==='activate'||operation==='retire'"><label class="block">{{m.type}}<UiInput v-model="type" required class="min-h-[44px] w-full" /></label><label>{{m.version}}<input v-model.number="version" type="number" min="1" required></label><label class="block">{{m.effectiveAt}}<UiInput v-model="effectiveAt" required placeholder="2026-12-05T15:00:00.000Z" class="min-h-[44px] w-full" /></label></template>
      <template v-if="operation==='import'||operation==='transfer-proposal'"><label class="block">{{m.provider}}<UiInput v-model="provider" required class="min-h-[44px] w-full" /></label><label class="block">{{m.packageDigest}}<UiInput v-model="packageDigest" required pattern="[a-f0-9]{64}" class="min-h-[44px] w-full" /></label></template>
      <p class="audit-wide text-caption wrap-anywhere">{{m.requestId}}: {{requestId}}</p><label class="audit-wide audit-confirm gap-step-sm"><input v-model="confirmed" type="checkbox" required class="size-5 shrink-0 focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-edge-base-focus">{{m.confirm}}</label>
      <div class="audit-wide flex flex-wrap gap-step-sm"><UiButton touch-target type="submit" :variant="operation==='dispose'?'danger':'primary'" :disabled="busy||!confirmed">{{m.execute}}</UiButton><UiButton touch-target variant="secondary" :disabled="busy" @click="resetCommand">{{m.cancel}}</UiButton></div>
     </fieldset>
    </form>
   </div>
   <p v-if="busy" role="status" class="text-body">{{tab==='controls'?m.commandPending:m.loading}}</p><p v-if="failure" role="alert" class="text-body text-pen-error-default">{{m.unavailable}}</p>
   <UiSurface v-if="result" as="section" aria-live="polite" :aria-label="m.result" class="space-y-step-md min-w-0">
    <div class="flex flex-wrap items-center gap-step-sm"><h3 class="text-heading font-semibold">{{m.result}}</h3><UiBadge :tone="tone">{{statusLabel}}</UiBadge></div><p class="text-body text-pen-muted-default audit-copy">{{m.outcomeNote}}</p>
    <details v-if="data.length" :open="!!selected||tab==='integrity'||tab==='controls'" class="min-w-0"><summary class="min-h-[44px] cursor-pointer py-step-sm font-medium focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-edge-base-focus">{{m.technicalDetails}}</summary><dl class="audit-fields gap-step-md"><div v-for="[key,value] in data" :key="key" class="min-w-0 wrap-anywhere"><dt class="font-medium">{{key}}</dt><dd>{{fmt(value)}}</dd></div></dl></details>
    <UiEmptyState v-if="'records' in result&&!records.length&&status==='ok'" :title="m.empty"/>
    <UiTable v-if="tab==='evidence'&&evidenceRows.length" :data="evidenceRows" :columns="evidenceColumns" :label="m.evidence" row-key="evidenceId"><template #cell="{row,column,text}"><UiButton v-if="column.accessorKey==='evidenceId'" touch-target variant="link" @click="showDetail(row.evidenceId)">{{text}}</UiButton><UiBadge v-else-if="column.accessorKey==='disposition'">{{text}}</UiBadge><span v-else>{{text}}</span></template></UiTable>
    <ul v-if="records.length&&!(tab==='evidence'&&evidenceRows.length)" class="space-y-step-sm">
     <li v-for="(item,i) in records" :key="i" class="border border-edge-base-default rounded-panel p-step-md wrap-anywhere">
      <dl class="grid gap-1"><div v-for="(value,key) in item" :key="key"><dt class="font-medium">{{key}}</dt><dd>{{fmt(value)}}</dd></div></dl>
      <UiButton touch-target v-if="tab==='evidence'&&'evidenceId' in item&&typeof item.evidenceId==='string'" @click="showDetail(item.evidenceId)">{{m.detail}}</UiButton>
     </li>
    </ul>
   </UiSurface>
  </template>
  <p class="text-caption text-pen-muted-default">{{m.noCache}}</p>
  </UiWorkspace>
 </UiSurface>
</template>

<style scoped>
.audit-panel{display:grid;grid-template-columns:minmax(0,1fr);min-width:0;max-width:100%}
.audit-panel > *,.audit-fields > *,.audit-scope > *{min-width:0;max-width:100%}
.audit-copy{max-inline-size:75ch;overflow-wrap:anywhere}
.audit-scope{display:flex;flex-wrap:wrap;align-items:end}
.audit-scope > label{flex:0 1 24rem;inline-size:100%}
.audit-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,14rem),1fr));align-items:end;min-inline-size:0}
.audit-metrics{align-items:stretch}
.audit-tab{min-height:44px;min-width:44px;max-width:100%;overflow-wrap:anywhere}
.audit-command{max-inline-size:52rem}
.audit-wide{grid-column:1/-1}
label{display:grid;grid-template-columns:minmax(0,1fr);min-width:0;max-width:100%;overflow-wrap:anywhere}
.audit-confirm{display:flex;align-items:center;min-height:44px}
.audit-panel :deep(dd){overflow-wrap:anywhere;min-width:0}
.audit-panel :deep(td){overflow-wrap:anywhere}
.audit-panel input[type=number]{min-height:44px;inline-size:100%;max-inline-size:100%;font:inherit}
</style>
