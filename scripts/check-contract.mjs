import {readFile} from 'node:fs/promises'
const c=await readFile(new URL('../CONTRACT.md',import.meta.url),'utf8')
for(const h of ['Install','Settings','Host passes','Client and server functions','Permissions','Screens','Headless surface','You will hit this'])if(!c.includes('## '+h))throw Error('Missing contract section: '+h)
