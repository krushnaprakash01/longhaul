// Node 24. Read the same files the browser requests and run the simulation
// tests against those exact module bodies. No WebGL or audio device involved.
import {readFileSync} from 'node:fs'
import {registerHooks} from 'node:module'
import assert from 'node:assert/strict'
const root=new URL('../',import.meta.url)
const port=Number(process.argv[2]||4267)
const origin='http://127.0.0.1:'+port+'/'
const paths=readFileSync(new URL('server.mjs',root),'utf8').split('const files = [')[1].split(']')[0].replaceAll("'","").split(',').map(x=>x.trim())
const modules=new Map()
for(const path of paths){
  const file=new URL(path,root)
  const r=await fetch(origin+path,{signal:AbortSignal.timeout(9000)})
  assert.equal(r.status,200,path)
  const data=Buffer.from(await r.arrayBuffer())
  assert.ok(data.equals(readFileSync(file)),path)
  if(path.endsWith('.js'))modules.set(file.href,data.toString())
  if(path==='index.html')assert.match(data.toString(),/V30 · 14 depots/)
}
console.log(paths.length,'localhost responses verified at',origin)
registerHooks({load(url,ctx,next){
  if(modules.has(url))return {source:modules.get(url),format:'module',shortCircuit:true}
  return next(url,ctx)
}})
await import('../tests/v27.mjs')
await import('../tests/cab.mjs')
await import('../tests/village-drive.mjs')

await import('../tests/v28.mjs')
await import('../tests/v29.mjs')
await import('../tests/v30.mjs')
