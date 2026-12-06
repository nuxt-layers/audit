import {readFile} from 'node:fs/promises'
const nonblank=s=>s.split('\n').filter(x=>x.trim()&&!x.trim().startsWith('//')).length
const root=new URL('../',import.meta.url)
const headless=nonblank(await readFile(new URL('examples/minimal-consumer/index.ts',root),'utf8'))
console.log('Headless composition lines:',headless)
if(headless>50)throw Error('Composition budget exceeded')
