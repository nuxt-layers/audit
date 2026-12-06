<script setup lang="ts">
import {AuditOperator} from '#components'
import type {OperatorRequest,OperatorResult} from '@nuxt-layers/audit/operator-server'
const sources=[{id:'minimal-host',label:'Independent Audit consumer'}]
const invoke=(body:OperatorRequest)=>$fetch<OperatorResult>('/api/audit',{method:'POST',body,retry:0,cache:'no-store'})
</script>
<template><main class="min-w-0 p-step-md bg-fill-floor-default text-pen-floor-default"><AuditOperator :sources="sources" purpose="acceptance" :invoke="invoke" allow-commands/></main></template>
