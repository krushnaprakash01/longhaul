import assert from 'node:assert/strict'
import {controls,reversePedal,wheelDelta} from '../src/input/controls.js'
import {spawn,step} from '../src/sim/drive.js'
import {obstacles,box,resolve} from '../src/sim/contact.js'
import {config} from '../src/config.js'
import {Scene} from '../vendor/three.module.min.js'
import {highway} from '../src/world/highway.js'
import {starts,centre} from '../src/world/route.js'

const dt=config.step
const brake={turn:0,pedal:true,brake:true,gas:false},idle={turn:0,gas:false,brake:false}
const pedal=reversePedal(),s={...spawn(),speed:7}
function tick(raw,blocked=false){step(s,pedal.tick(s,raw,dt,blocked))}
for(let i=0;i<400&&s.speed>0;i++){tick(brake);assert.ok(s.gear>0)}
assert.equal(s.speed,0)
for(let i=0;i<30;i++)tick(brake)
assert.ok(s.gear>0)
for(let i=0;i<120;i++)tick(brake)
assert.ok(s.gear<0&&s.speed<0)
const reverseSpeed=s.speed
for(let i=0;i<180;i++)tick(idle)
assert.equal(s.speed,0)
assert.equal(s.gear,1)
for(let i=0;i<90;i++)tick({...brake,pedal:false,otherBrake:true})
assert.equal(s.gear,1)
for(let i=0;i<90;i++)tick(brake,true)
assert.equal(s.gear,1)
console.log('Brake to zero, hold, reverse, release to D, keyboard and interlock passed',reverseSpeed)

const node=()=>({dataset:{},classList:{toggle(){},remove(){},add(){}},style:{setProperty(){}},setAttribute(){},setPointerCapture(){},getBoundingClientRect(){return {left:0,top:0,width:120,height:120}}})
const wheel=node(),gas=node(),cam=node(),nodes={steering:wheel,moreDrive:node(),driveTray:node()}
gas.dataset.key='gas';cam.dataset.key='view'
globalThis.document={getElementById:id=>nodes[id],querySelectorAll:()=>[gas,cam],addEventListener(){}}
globalThis.window={addEventListener(){}}
let command
const input=controls(k=>command=k)
wheel.onpointerdown({clientX:60,clientY:0,pointerId:1})
gas.onpointerdown({pointerId:2})
wheel.onpointermove({clientX:120,clientY:60,pointerId:1})
assert.equal(input.read().turn,-.5)
assert.ok(input.read().gas)
cam.onclick()
assert.equal(command,'view')
wheel.onpointercancel({pointerId:1})
assert.ok(input.read().gas&&input.read().turn===0)
gas.onlostpointercapture({pointerId:2})
assert.ok(!input.read().gas)
assert.ok(Math.abs(wheelDelta(3.13,-3.13))<.03)
console.log('Simultaneous steering, throttle, camera, cancellation and rim seam passed')

const ctx=new Proxy({createImageData:(w,h)=>({data:new Uint8Array(w*h*4)})},{get:(o,k)=>o[k]||(()=>{})})
document.createElement=()=>({getContext:()=>ctx})
const walls=obstacles(),scene=new Scene(),move=highway(scene,walls)
const region=config.route.works[0],u=starts[region]+Math.ceil((config.route.bypasses[region][0]+176)/16)*16
const z=centre(u)-3,probe=box(u,z,0,.1,.1)
move(-u,z)
assert.equal(walls.find(probe)?.kind,'Cone')
const truck={...spawn(),x:4-u,z,speed:4}
const hit=resolve(truck,{...truck},walls,[])
assert.ok(hit.broken)
assert.equal(walls.find(probe),undefined)
for(let i=0;i<60;i++)walls.animate(dt)
let changed=0
scene.traverse(m=>{if(m.isInstancedMesh&&m.instanceMatrix.version){assert.ok(m.instanceMatrix.array.every(Number.isFinite));changed++}})
assert.ok(changed>=2)
console.log('Roadworks cone collision, release, animated parts passed',changed)
