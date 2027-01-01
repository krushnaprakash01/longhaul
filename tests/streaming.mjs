import assert from 'node:assert/strict'
import {Scene} from '../vendor/three.module.min.js'
import {highway} from '../src/world/highway.js'
import {starts,centre} from '../src/world/route.js'
const ctx=new Proxy({createImageData:(w,h)=>({data:new Uint8Array(w*h*4)})},{get:(o,k)=>o[k]||(()=>{})})
globalThis.document={createElement:()=>({getContext:()=>ctx})}
const callbacks=new Map()
let next=0,active=0,pending=null
globalThis.requestIdleCallback=fn=>{callbacks.set(++next,fn);return next}
globalThis.cancelIdleCallback=id=>callbacks.delete(id)
const barriers={
  begin(){assert.equal(pending,null);pending=0},
  add(){assert.notEqual(pending,null);pending++},
  end(){const n=pending;pending=null;active+=n;return ()=>{active-=n}}
}
const scene=new Scene(),move=highway(scene,barriers)
const base=starts[7]+6000
function go(u){move(-u,centre(u))}
function idle(){
  const [id,fn]=callbacks.entries().next().value
  callbacks.delete(id)
  let calls=0
  fn({timeRemaining:()=>++calls===1?9:0})
  assert.equal(pending,null)
}
go(base)
go(base+120)
const count=active
for(let i=0;i<6;i++)idle()
assert.equal(active,count)
go(base+1200)
assert.equal(callbacks.size,0)
go(base+1320)
let ticks=0
while(callbacks.size){idle();assert.ok(++ticks<500)}
assert.ok(ticks>10)
const nextTile=scene.children.find(o=>o.isGroup&&o.position.x===-base-2000)
assert.ok(nextTile&&!nextTile.visible)
go(base+1401)
assert.ok(scene.children.includes(nextTile))
assert.equal(nextTile.matrixWorld.elements[12],-base-2000)
go(base+1800)
assert.ok(nextTile.visible)
assert.ok(nextTile.getObjectByName('Deccan escarpment').visible)
console.log('Cancellation, barrier isolation, prefetch, transform and LOD handoff passed in',ticks,'steps')
