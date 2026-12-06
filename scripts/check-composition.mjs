import {readFile} from 'node:fs/promises'
const nonblank=s=>s.split('\n').filter(x=>x.trim()&&!x.trim().startsWith('//')).length
const root=new URL('../',import.meta.url)
const headless=nonblank(await readFile(new URL('examples/minimal-consumer/index.ts',root),'utf8'))
const paths=['nuxt.config.ts','app/app.vue','app/assets/css/acceptance.css','scripts/pool.mjs','server/utils/audit.ts','server/api/audit.post.ts']
let nuxt=0
for(const path of paths)nuxt+=nonblank(await readFile(new URL('examples/minimal-host/'+path,root),'utf8'))
console.log('Capability-specific composition lines:',{headless,nuxt})
if(headless>50||nuxt>50)throw Error('Composition budget exceeded')
