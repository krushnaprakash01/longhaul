import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {GLTFLoader} from '../vendor/GLTFLoader.js'
import {truck} from '../src/vehicle/truck.js'
import {driverMotion} from '../src/cameras/view.js'
import {spawn,step} from '../src/sim/drive.js'
import {config} from '../src/config.js'
import {setRural,centre,tangent} from '../src/world/route.js'
const ctx=new Proxy({createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})})
globalThis.document={createElement:()=>({getContext:()=>ctx})}
const glb=readFileSync(new URL('../assets/models/longhaul.glb',import.meta.url))
GLTFLoader.prototype.loadAsync=function(){return this.parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.byteLength),'')}
const {scene,cab,styleRig,pose,setTruckLow,writeWheels}=await truck()
const wheel=scene.getObjectByName('Steering')
for(const i of config.rigs.keys()){
  setRural(i===2)
  Object.assign(config.truck,config.rigs[i])
  styleRig(i)
  assert.equal(scene.getObjectByName(config.rigs[i].name).visible,true)
  const s=spawn(),pov=driverMotion()
  s.x=-38;s.speed=6;s.z=centre(38);s.yaw=s.tail=tangent(centre,38)
  let max=0
  for(let j=0;j<130;j++){
    step(s,{turn:j<8?1:0,gas:true})
    pov.advance(s)
    const h=pov.frame(1,s)
    pose(s.x,s.z,s.yaw,s.tail,s.steer,0,s,false,true,true,s,h.wheel)
    scene.updateMatrixWorld()
    assert.ok(wheel.visible&&wheel.matrixWorld.elements.every(Number.isFinite))
    assert.equal(wheel.rotation.x,h.wheel)
    const hands=scene.getObjectByName('FPP gloves')
    assert.ok(hands.visible&&hands.count===6&&hands.instanceMatrix.array.every(Number.isFinite))
    assert.ok(cab.matrix.elements.every(Number.isFinite))
    max=Math.max(max,Math.abs(s.pitch))
  }
  if(i===2)assert.ok(max>.003)
}
console.log('GLB cab, steering pose, suspension and gauges passed with a stub canvas')

const {Vector3,Matrix4}=await import('../vendor/three.module.min.js')
const lever=scene.getObjectByName('Shift lever'),hands=scene.getObjectByName('FPP gloves')
const joint=i=>{
  const m=new Matrix4()
  hands.getMatrixAt(i,m)
  return new Vector3().setFromMatrixPosition(m)
}
for(const gear of [2,3,5,8]){
  const s=Object.assign(spawn(),{gear,fromGear:gear-1,shiftDuration:.68})
  const hand=t=>{
    s.shift=.68*(1-t)
    pose(0,0,0,0,.05,0,s,false,true,true,s,.38)
    return [joint(2),joint(5)]
  }
  const [fixed,start]=hand(0)
  let last=start
  for(let i=1;i<=60;i++){
    const [right,left]=hand(i/60)
    assert.ok(right.distanceTo(fixed)<1e-6)
    assert.ok(left.distanceTo(last)<.06)
    if(i>=20&&i<=40)assert.ok(left.distanceTo(new Vector3(0,.304,0).applyMatrix4(lever.matrix))<.073)
    last=left
  }
  assert.ok(start.distanceTo(last)<1e-6)
}
console.log('Grip remains on lever through gate, opposite hand stays on rim, hand returns')

const sample=spawn()
const showCab=inside=>pose(0,0,0,0,0,0,sample,false,true,inside,sample,.31)
const palms=['Left grip','Right grip'].map(name=>scene.getObjectByName(name))
for(const palm of palms){
  assert.ok(palm.geometry.attributes.normal.array.every(Number.isFinite))
  assert.equal(palm.layers.mask,4)
}
const triangles=()=>hands.geometry.index.count/3*hands.count+2*palms[0].geometry.index.count/3
showCab(true)
const original=triangles(), grip=joint(2).clone()
assert.ok(original<22176)
setTruckLow(true)
showCab(true)
assert.ok(triangles()<10560)
const lowCost=triangles()
assert.ok(grip.distanceTo(joint(2))<1e-6)
assert.equal(hands.layers.mask,4)
assert.equal(wheel.layers.mask,4)
const updates=hands.instanceMatrix.version
showCab(false)
assert.equal(hands.visible,false)
assert.ok(palms.every(p=>!p.visible))
assert.equal(hands.instanceMatrix.version,updates)
assert.equal(scene.getObjectByName('Seated driver').visible,true)
setTruckLow(false)
showCab(true)
assert.equal(triangles(),original)
assert.equal(hands.visible,true)
assert.equal(scene.getObjectByName('Seated driver').visible,false)
console.log('Cockpit hand triangles',original,lowCost)

// Validate Deccan attachment points in cab coordinates before fitting new bodywork.
Object.assign(config.truck,config.rigs[0])
setRural(false)
styleRig(0)
const deccan=spawn()
pose(0,0,0,0,0,0,deccan,false,false,true,deccan,0)
scene.updateMatrixWorld()
function mounted(object,xyz){
  assert.ok(object.position.distanceTo(new Vector3(...xyz))<1e-5,object.name+' mount moved')
}
mounted(wheel,[-3.94,2.573,-.57])
mounted(lever,[-3.975,2.075,.012])
const displays=scene.getObjectByName('Cabin').children.filter(m=>m.material?.map?.isCanvasTexture)
assert.equal(displays.length,2)
mounted(displays[0],[-4.324,2.492,-.57])
mounted(displays[1],[-4.181,2.403,.1])
const axleSet=scene.children.find(m=>m.isInstancedMesh&&m.count===12)
assert.ok(axleSet)
for(const [axle,x] of [-3.7,-.66,.66].entries()){
  for(const side of [-1,1]){
    const matrix=new Matrix4()
    axleSet.getMatrixAt(axle*2+(side+1)/2,matrix)
    assert.ok(matrix.elements[10]*side>0,'Wheel rim must face outward')
    const p=new Vector3().setFromMatrixPosition(matrix)
    assert.ok(Math.abs(p.x-x)<1e-5&&Math.abs(p.z-side*1.055)<1e-5)
  }
}
console.log('Deccan 6x4 axle centres, RHD wheel, shifter and both dashboard mounts passed')
// Sample sub-pixel motion at distant city coordinates. Compare the former
// absolute float32 instance translation with the new relative transform.
let absolute=0,relative=0
for(const base of [1268400,2170000])for(let frame=0;frame<160;frame++){
  const x=-base-frame*.01
  pose(x,2,0,0,0,frame*.01/.55,deccan,false,false,false,deccan,0)
  for(const [i,offset] of [-3.7,-.66,.66,8.34,9.6,10.86].entries()){
    const m=new Matrix4()
    axleSet.getMatrixAt(i*2,m)
    absolute=Math.max(absolute,Math.abs(Math.fround(x+offset)-x-offset))
    relative=Math.max(relative,Math.abs(axleSet.position.x+m.elements[12]-x-offset))
  }
}
assert.ok(relative<1e-6&&absolute>.06)
console.log('Worst hub translation error in metres, absolute vs relative',absolute,relative)
// First phalanx centres must stay just outside the rim throughout lock.
for(let i=-45;i<=45;i++){
  pose(0,0,0,0,i/100,0,deccan,false,false,true,deccan,i/10)
  for(const hand of palms)for(let finger=0;finger<4;finger++){
    hand.updateMatrix()
    // Centroid of the first phalanx section, following the palm loft.
    const p=new Vector3(),vertex=new Vector3()
    const first=8*20+(finger*15+6)*12
    for(let j=0;j<12;j++)p.add(vertex.fromBufferAttribute(hand.geometry.attributes.position,first+j))
    p.divideScalar(12).applyMatrix4(hand.matrix).sub(wheel.position)
    const planeY=-Math.sin(.55)*p.x+Math.cos(.55)*p.y
    const depth=Math.cos(.55)*p.x+Math.sin(.55)*p.y
    const clearance=Math.hypot(Math.hypot(planeY,p.z)-.231,depth)-.0215
    assert.ok(clearance>.008&&clearance<.0125,'finger to rim clearance '+clearance)
  }
}

const hardware=scene.getObjectByName('Rotating wheel hardware')
assert.ok(hardware)
function rollingPose(spin){
  pose(0,0,0,0,.1,spin,deccan,false,false,false,deccan,0)
  const tire=new Matrix4(),bolts=new Matrix4()
  axleSet.getMatrixAt(0,tire)
  hardware.getMatrixAt(0,bolts)
  return {tire,bolts}
}
const startRoll=rollingPose(0),endRoll=rollingPose(.47)
assert.ok(startRoll.tire.equals(endRoll.tire))
assert.ok(!startRoll.bolts.equals(endRoll.bolts))
assert.deepEqual(startRoll.tire.elements.slice(12),endRoll.bolts.elements.slice(12))
const {PerspectiveCamera}=await import('../vendor/three.module.min.js')
const rearEye=new PerspectiveCamera(48,.42,.1,140)
setTruckLow(true)
showCab(true)
for(const side of [1,-1]){
  rearEye.position.set(-4.62,2.89,side*1.56)
  rearEye.lookAt(-3.62,2.72,side*1.665)
  rearEye.updateMatrixWorld()
  writeWheels(rearEye)
  assert.ok(axleSet.count<12)
  assert.equal(axleSet.count,hardware.count)
  console.log('Mirror side and visible wheel count',side,axleSet.count)
}
showCab(false)
assert.equal(axleSet.count,12)
assert.equal(hardware.count,12)
