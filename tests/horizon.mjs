import {Scene} from '../vendor/three.module.min.js'
import {highway} from '../src/world/highway.js'
import {config} from '../src/config.js'
import assert from 'node:assert/strict'
const ctx=new Proxy({createImageData:(w,h)=>({data:new Uint8Array(w*h*4)})},{get:(o,k)=>o[k]||(()=>{})})
globalThis.document={createElement:()=>({getContext:()=>ctx})}
const scene=new Scene(),move=highway(scene)
move(0,0)
assert.equal(scene.fog.near,345)
assert.equal(scene.fog.far,600)
const group=scene.children.find(o=>o.isGroup&&o.position.x===-400)
const mesh=group.getObjectByName('Distant district')
assert.ok(group.visible&&mesh.visible)
const attr=mesh.geometry.attributes.position
let skyline=0
for(let i=0;i<attr.count;i++){
  if(attr.getX(i)>-80&&attr.getY(i)>7)skyline++
}
assert.ok(skyline>0)
assert.equal(group.children.filter(o=>o.visible).length,1)
move(-300,0)
assert.ok(!mesh.visible&&group.children.some(o=>o.visible&&o.material.name==='Shopfront'))
move(0,0)
assert.ok(mesh.visible)
assert.ok(config.world.trafficRange<=config.traffic.range)
console.log('Distant buildings and full-detail handoff passed')
