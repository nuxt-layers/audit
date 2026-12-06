import assert from 'node:assert/strict'
import {test} from 'node:test'
import {chromium} from 'playwright'
import AxeBuilder from '@axe-core/playwright'
const origin='http://127.0.0.1:3101',token=process.env.AUDIT_ACCEPTANCE_TOKEN
assert.match(token??'',/^[a-f0-9]{64}$/)
test('independent optional Nuxt consumer uses real Audit evidence and accessible responsive views',{timeout:180000},async()=>{
 const seeded=await fetch(origin+'/api/audit',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json','x-audit-test-token':token},body:JSON.stringify({operation:'fixture'})});assert.equal((await seeded.json()).status,'accepted')
 const denied=await fetch(origin+'/api/audit',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:'{"operation":"fixture"}'});assert.equal(denied.status,403)
 const browser=await chromium.launch({channel:'msedge'})
 try{for(const scheme of ['light','dark']){
  const ctx=await browser.newContext({colorScheme:scheme,viewport:{width:1280,height:900},extraHTTPHeaders:{'x-audit-test-token':token}})
  try{
   const page=await ctx.newPage();await page.goto(origin);await page.getByRole('heading',{name:'Audit',exact:true}).waitFor()
   await page.evaluate(mode=>document.documentElement.classList.toggle('dark',mode==='dark'),scheme)
   await page.getByRole('button',{name:'Evidence',exact:true}).click();await page.getByRole('button',{name:'Apply filters'}).click()
   await page.getByRole('table',{name:'Evidence'}).getByRole('cell',{name:'fixture.event',exact:true}).first().waitFor()
   const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze()
   assert.deepEqual(result.violations.filter(v=>['critical','serious'].includes(v.impact)).map(v=>v.id),[])
   for(const [width,height] of [[320,640],[390,844],[768,1024],[1024,768],[1440,900],[1920,1080]]){
    await page.setViewportSize({width,height});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1))
   }
  }finally{await ctx.close()}
 }}finally{await browser.close()}
})
