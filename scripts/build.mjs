import { readdir, readFile } from 'node:fs/promises'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
const root=new URL('../',import.meta.url)
const manifest=JSON.parse(await readFile(new URL('package.json',root),'utf8'))
for(const value of Object.values(manifest.exports)){
 const paths=typeof value==='string'?[value]:Object.values(value)
 for(const path of paths)await readFile(new URL(path,root))
}
for(const folder of ['server/core','app/messages']){
 for(const name of await readdir(new URL(folder+'/',root))){
  if(!name.endsWith('.js'))continue
  const result=spawnSync(process.execPath,['--check',fileURLToPath(new URL(folder+'/'+name,root))],{stdio:'inherit'})
  if(result.status!==0)process.exit(result.status??1)
 }
}
