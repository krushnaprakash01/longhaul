import assert from 'node:assert/strict'
import {Scene} from '../vendor/three.module.min.js'
import {highway} from '../src/world/highway.js'
import {centre,branch,tangent,period,setRural,starts} from '../src/world/route.js'
import {box,obstacles,bodies} from '../src/sim/contact.js'
import {fleet,advance} from '../src/traffic/flow.js'
const text=[]
const ctx=new Proxy({fillText:v=>text.push(v),createImageData:(w,h)=>({data:new Uint8Array(w*h*4)})},{get:(o,k)=>o[k]||(()=>{})})
globalThis.document={createElement:()=>({getContext:()=>ctx})}
const walls=obstacles(),scene=new Scene(),move=highway(scene,walls)
move(0,0)
const count=()=>scene.children.filter(o=>o.isGroup).length
assert.equal(count(),7)
for(const name of ['शेगाव कचोरी','अमृत चहा','वाटिका चौक','शेगाव बस थांबा','विदर्भ टायर्स'])assert.ok(text.includes(name))
function inspect(){
  let calls=0,tris=0,boards=0
  scene.traverseVisible(m=>{
    if(!m.isMesh)return
    const g=m.geometry
    if(m.isInstancedMesh)assert.ok(m.instanceMatrix.array.every(Number.isFinite))
    for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite))
    if(m.material.name==='Shopfront')boards+=g.attributes.position.count/6
    const n=m.isInstancedMesh?m.count:1
    if(n)calls++
    tris+=n*(g.index?.count||g.attributes.position.count)/3
  })
  return {calls,tris,boards}
}
const before=inspect()
assert.ok(before.boards>15)
console.log('Visible world batches at spawn without frustum culling',before)
for(const fn of [branch,centre]){
  for(let u=0;u<=1090;u+=.5){
    if(u%40===0)move(-u,fn(u))
    const yaw=tangent(fn,u)
    const tail=Math.atan2(fn(u)-fn(u-9.6),9.6)
    for(const body of bodies({x:-u,z:fn(u),yaw,tail})){
      assert.equal(walls.find(body),undefined,'Rig obstructed at '+u)
    }
  }
}
for(const origin of [0,period,-period]){
  move(-origin,0)
  const u=origin+74
  for(let z=-30;z<34;z++)assert.equal(walls.find(box(u,z,Math.PI/2,6,2.6,'Cab')),undefined)
  assert.equal(walls.find(box(origin+96,centre(96)-6.25,0,1,1)).kind,'Bus')
}
const flow=fleet()
for(let i=0;i<240;i++)advance(flow,0,[])
for(const car of flow)if(car.u>=0&&car.u<175)assert.ok(car.speed<=11.12)
for(const u of [starts[1],starts.at(-2)]){
  move(-u,0)
  assert.equal(inspect().boards,0)
}
setRural(true);move(0,0)
assert.equal(inspect().boards,0)
setRural(false);move(0,0)
assert.deepEqual(inspect(),before)
assert.equal(count(),7)
console.log('Shegaon road, signs, traffic, streaming and trailer clearance passed')
