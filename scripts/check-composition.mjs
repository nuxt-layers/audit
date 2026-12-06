import {readFile} from 'node:fs/promises'
const source=await readFile(new URL('../examples/minimal-consumer/index.ts',import.meta.url),'utf8')
if(source.split('\n').filter(x=>x.trim()&&!x.trim().startsWith('//')).length>50)throw Error('Composition budget exceeded')
