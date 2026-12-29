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
const {scene,cab,styleRig,pose}=await truck()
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
    assert.ok(hands.visible&&hands.count===88&&hands.instanceMatrix.array.every(Number.isFinite))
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
    return [joint(46),joint(2)]
  }
  const [fixed,start]=hand(0)
  let last=start
  for(let i=1;i<=60;i++){
    const [left,right]=hand(i/60)
    assert.ok(left.distanceTo(fixed)<1e-6)
    assert.ok(right.distanceTo(last)<.06)
    if(i>=20&&i<=40)assert.ok(right.distanceTo(new Vector3(0,.304,0).applyMatrix4(lever.matrix))<.073)
    last=right
  }
  assert.ok(start.distanceTo(last)<1e-6)
}
console.log('Grip remains on lever through gate, opposite hand stays on rim, hand returns')
