import assert from 'node:assert/strict'
import {driverMotion,views} from '../src/cameras/view.js'
import {spawn,step} from '../src/sim/drive.js'
import {config} from '../src/config.js'
import {Group,Scene} from '../vendor/three.module.min.js'
import {starts,centre,tangent} from '../src/world/route.js'
const s=spawn(),m=driverMotion()
s.speed=10
let raw=0,filtered=0,last=0,old=0,oldRaw=0,lastRaw=0
for(let i=0;i<260;i++){
  const turn=i<30?1:i<60?-1:0
  step(s,{turn})
  m.advance(s)
  const angle=m.frame(1,s).wheel,r=s.steer*config.view.wheelRatio
  filtered=Math.max(filtered,Math.abs(angle-2*last+old))
  raw=Math.max(raw,Math.abs(r-2*lastRaw+oldRaw))
  old=last;last=angle;oldRaw=lastRaw;lastRaw=r
}
assert.ok(filtered<raw*.5&&Math.abs(last)<.0001)
console.log('Steering peak second difference in rad/tick²',raw,filtered)
function response(hz){
  const v=driverMotion(),rig={...spawn(),speed:14,steer:.044,pitch:.014,lean:.027}
  for(let j=0;j<hz/2;j++)v.advance(rig,.6,1/hz)
  return v.frame(1,rig)
}
const low=response(30),high=response(120)
for(const key of Object.keys(low))assert.ok(Math.abs(low[key]-high[key])<1e-9)
assert.ok(low.pitch<.014&&low.roll<.027)
const scene=new Scene(),cab=new Group()
scene.add(cab)
const canvas={clientWidth:1280,clientHeight:720,setPointerCapture(){}}
let main
const renderer={shadowMap:{autoUpdate:true},setRenderTarget(){},render(scene,cam){main=cam}}
const cam=views(renderer,scene,cab,canvas)
cam.preview(false)
assert.equal(cam.toggle(),'FPP · Cockpit')
const atRest=spawn()
const draw=()=>{
  const h=cam.motion.frame(1,atRest)
  const pane=cam.draw(0,0,0,0,h)
  assert.equal(renderer.shadowMap.autoUpdate,true)
  assert.equal(scene.matrixWorldAutoUpdate,true)
  if(cam.inside){
    assert.ok(pane.every(v=>Number.isFinite(v.x)&&Number.isFinite(v.y)))
    // The right pillar is nearest the RHD eye. Check that the centre
    // sightline stays between both pillars and the dash stays low.
    if(Math.abs(h.pan)<.001){
      assert.ok(main.position.z<0)
      assert.ok(pane[0].x<.5&&pane[1].x>.5&&pane[1].x<.7)
      assert.ok(pane[2].x<.5&&pane[3].x>.5&&pane[3].x<.66&&pane[3].y<.52)
    }
  }
  assert.ok(main.matrix.elements.every(Number.isFinite))
  return h.pan
}
canvas.onpointerdown({pointerId:1,clientX:600})
canvas.onpointermove({pointerId:1,clientX:0})
for(let i=0;i<45;i++)cam.advance(atRest)
assert.ok(draw()>.76)
assert.ok(main.far>config.world.visibility)
canvas.onlostpointercapture({pointerId:1})
for(let i=0;i<60;i++)cam.advance(atRest)
assert.ok(Math.abs(draw())<.0001)
for(const label of ['Drone','Right','Left','Chase']){
  assert.equal(cam.toggle(),label)
  draw()
}
console.log('Cockpit response, drag, release and all views passed')
for(const id of config.india.ghats){
  for(const index of [0,3,4]){
    cam.toggle(index)
    for(let t=6040;t<8370;t+=10){
      const u=starts[id]+t,yaw=tangent(centre,u)
      cam.draw(-u,centre(u),yaw,yaw,cam.motion.frame(1,atRest))
      assert.ok(Math.abs(main.matrixWorld.elements[13]-main.position.y)<1e-6)
      const lateral=main.position.z-centre(-main.position.x)
      assert.ok(lateral>=-2.501&&lateral<=17.501)
    }
  }
}
