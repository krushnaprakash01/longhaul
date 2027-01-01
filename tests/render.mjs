import assert from 'node:assert/strict'
import {grain} from '../src/render/grain.js'
import {trafficModels} from '../src/traffic/models.js'
import {Scene} from '../vendor/three.module.min.js'
import {fleet} from '../src/traffic/flow.js'

const packed=grain(true),plain=grain(false)
assert.equal(plain.image.data.length,256*256*4)
assert.equal(packed.mipmaps.length,9)
let bytes=0
for(const [i,mip] of packed.mipmaps.entries()){
  const side=256>>i
  assert.equal(mip.width,side)
  assert.equal(mip.height,side)
  assert.equal(mip.data.length,8*Math.ceil(side/4)**2)
  bytes+=mip.data.length
  for(let p=0;p<mip.data.length;p+=8){
    const lo=mip.data[p+2]+256*mip.data[p+3],hi=mip.data[p]+256*mip.data[p+1]
    assert.ok(hi>=lo)
    if(lo===hi)assert.deepEqual([...mip.data.slice(p+4,p+8)],[0,0,0,0])
  }
}
console.log('BC1 full mip chain',bytes,'bytes per texture')
const scene=new Scene(),draw=trafficModels(scene,1)
const car=fleet()[0]
function at(u,night=false){
  car.u=car.last=u
  draw([car],.5,night,0,0)
  return scene.children.filter(o=>o.visible).map(o=>o.count)
}
assert.deepEqual(at(25),[1,1,4,4])
assert.deepEqual(at(130),[1,1])
assert.deepEqual(at(130,true),[1,1,4])
assert.deepEqual(at(300),[])
assert.deepEqual(at(25),[1,1,4,4])
console.log('Traffic distance checks passed')
const all=fleet(),full=new Scene(),update=trafficModels(full,all.length)
assert.equal(new Set(all.map(c=>c.type)).size,7)
for(const c of all)c.last=c.u=10
update(all,1,false,0,0)
assert.equal(full.children.filter(o=>o.visible).length,12)
for(const o of full.children){
  assert.ok(o.count<=o.instanceMatrix.count)
  assert.ok(o.geometry.attributes.position.array.every(Number.isFinite))
  assert.ok(o.instanceMatrix.array.every(Number.isFinite))
}

const {waterPattern}=await import('../src/render/lighting.js')
const {RepeatWrapping,LinearMipmapLinearFilter}=await import('../vendor/three.module.min.js')
const wet=waterPattern()
assert.equal(wet.image.data.length,256*256)
assert.equal(wet.wrapS,RepeatWrapping)
assert.equal(wet.wrapT,RepeatWrapping)
assert.equal(wet.minFilter,LinearMipmapLinearFilter)
assert.equal(wet.generateMipmaps,true)
assert.deepEqual(wet.image.data,waterPattern().image.data)
for(let i=0;i<256;i++){
  const px=wet.image.data
  assert.ok(Math.abs(px[i*256]-px[i*256+255])<32)
  assert.ok(Math.abs(px[i]-px[i+255*256])<32)
}
wet.dispose()
