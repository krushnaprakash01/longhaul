import assert from 'node:assert/strict'
import {PerspectiveCamera,Scene} from '../vendor/three.module.min.js'
import {trafficModels} from '../src/traffic/models.js'
import {centre} from '../src/world/route.js'
const road=new Scene(),submit=trafficModels(road,2)
const eye=new PerspectiveCamera(70,16/9,.1,600)
const fleet=[950,1050].map(u=>({u,last:u,lane:0,dir:1,a:2,b:1,type:0}))
eye.position.set(-1000,2,centre(1000))
function count(view,rear=null){
  submit(fleet,1,false,-1000,centre(1000),view,rear)
  return road.children.reduce((n,o)=>n+o.count,0)
}
const both=count(null)
for(const car of fleet){
  eye.lookAt(-car.u,1,centre(car.u))
  eye.updateMatrixWorld()
  assert.equal(count(eye),both/2)
  const rear=eye.clone()
  rear.lookAt(-2000+car.u,1,centre(2000-car.u))
  rear.updateMatrixWorld()
  assert.equal(count(eye,rear),both)
  assert.equal(count(eye,eye),both/2)
  assert.ok(road.children.filter(o=>o.visible).every(o=>o.layers.mask===10))
  submit(fleet.slice(0,1),1,false,-1000,centre(1000),eye,rear)
  const expected=car===fleet[0]?2:8
  assert.ok(road.children.filter(o=>o.visible).every(o=>o.layers.mask===expected))
  assert.equal(count(null),both)
}
assert.ok(both>0)
console.log('Main view culls the opposite vehicle and mirror frames restore both')
