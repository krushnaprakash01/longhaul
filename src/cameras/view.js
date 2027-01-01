import {surfaceLevel} from '../world/network.js'
import {rise,inTunnel,centre,onDirt,rural,local,sector,ghat} from '../world/route.js'
import * as T from '../../vendor/three.module.min.js'
import {config} from '../config.js'

// Exact critically damped step for a target held over a simulation tick.
// The camera never feeds back into the road wheels or the hitch.
function axis(rate){
  let before=0,position=0,velocity=0
  return {
    reset(value=0){position=before=value;velocity=0},
    advance(goal,dt){
      before=position
      const diff=position-goal,k=velocity+rate*diff,e=Math.exp(-rate*dt)
      position=goal+(diff+k*dt)*e
      velocity=(velocity-rate*k*dt)*e
    },
    at:a=>before+(position-before)*a
  }
}
export function driverMotion(){
  const c=config.view
  const wheel=axis(c.wheelResponse),look=axis(c.lookResponse),corner=axis(c.headResponse)
  const surge=axis(10),sway=axis(9),seat=axis(config.dynamics.seatRate),base=axis(6)
  const pitch=axis(c.headResponse),roll=axis(c.headResponse),nod=axis(10)
  const clip=(x,max)=>Math.max(-max,Math.min(max,x))
  const out={}
  return {
    reset(){
      surge.reset();sway.reset();wheel.reset();look.reset();corner.reset();pitch.reset();roll.reset();nod.reset();seat.reset();base.reset()
    },
    advance(s,manual=0,dt=config.step){
      const rate=s.yawRate??s.speed*Math.tan(s.steer)/config.truck.wheelbase
      // Seat velocity relative to sustained climbs. Filter brief chassis kicks.
      const vertical=(s.lift||0)-3.59*(s.nod||0)+.57*(s.sway||0)
      base.advance(vertical,dt)
      seat.advance(clip((base.at(1)-vertical)*.069,config.dynamics.seatTravel),dt)
      nod.advance(clip(-(s.accel||0)*.0026,.017),dt)
      surge.advance(clip((s.accel||0)*.007,.034),dt)
      sway.advance(clip(-rate*s.speed*.011,.038),dt)
      wheel.advance(s.steer*c.wheelRatio,dt)
      // Lead the bend by a fraction of a second and keep the horizon stable.
      corner.advance(clip(rate*.24,c.turnLook),dt)
      look.advance(clip(manual,c.lookLimit),dt)
      pitch.advance(s.pitch,dt)
      roll.advance(s.lean,dt)

    },
    frame(a,body){
      const p=pitch.at(a),r=roll.at(a)
      out.wheel=wheel.at(a)
      out.pan=look.at(a)+corner.at(a)
      out.pitch=p*c.pitchGain+nod.at(a)
      out.roll=r*c.rollGain
      out.y=seat.at(a)
      out.x=clip(-p*.55+surge.at(a),.041)
      out.z=clip(-r*.72+sway.at(a),.049)
      return out
    }
  }
}

export function views(renderer,scene,cab,canvas,writeWheels){
  const c=config.view
  const camera=new T.PerspectiveCamera(48,1,.04,config.world.visibility+40)
  camera.layers.enable(1)
  const mirror=new T.PerspectiveCamera(48,.42,.1,140)
  mirror.layers.enable(3)
  // Cab displays are visible only to the driver's camera, never to the
  // rear cameras, road reflection or the directional shadow pass.
  camera.layers.enable(2)
  scene.add(camera)
  // The two opaque overlays are always on top. Put their exact screen
  // footprint at the near plane before PBR shading, not after the sky.
  function overlay(options){
    const material=new T.MeshBasicMaterial({...options,fog:false})
    material.onBeforeCompile=shader=>{
      shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',
        '#include <project_vertex>\n gl_Position.z=-gl_Position.w;')
    }
    return material
  }
  const displays=[1,-1].map(side=>{
    const target=new T.WebGLRenderTarget(c.mirrorWidth,c.mirrorHeight)
    target.texture.repeat.x=-1;target.texture.offset.x=1
    const screen=new T.Mesh(new T.PlaneGeometry(1,1),overlay({
      map:target.texture,toneMapped:true
    }))
    screen.name=side===1?'Left live mirror':'Right live mirror'
    screen.layers.set(2);screen.renderOrder=-19;screen.visible=false
    const frame=new T.Mesh(new T.PlaneGeometry(1.09,1.042),overlay({
      color:0x111923
    }))
    frame.layers.set(2);frame.renderOrder=-20;screen.add(frame)
    camera.add(screen)
    return {screen,target,side}
  })
  let turn=0,prime=true,mirrorUpdated=false
  const motion=driverMotion()
  let glance=0,heldPointer=null,vertical=0,dragY=0
  const names=['Chase','FPP · Cockpit','Drone','Right','Left']
  let index=0
  let previewing=true,inside=false,offset=c.angle,next=0,drag=null
  canvas.onpointerdown=e=>{
    if(index===2||drag!==null)return
    heldPointer=e.pointerId
    canvas.setPointerCapture(e.pointerId)
    drag=e.clientX;dragY=e.clientY||0
  }
  canvas.onpointermove=e=>{
    if(drag===null||e.pointerId!==heldPointer)return
    if(inside){vertical=T.MathUtils.clamp(((e.clientY||0)-dragY)/canvas.clientHeight,-.46,.55);glance=T.MathUtils.clamp((drag-e.clientX)*2/canvas.clientWidth,-c.lookLimit,c.lookLimit);return}
    offset+=(e.clientX-drag)*.009;drag=e.clientX
  }
  function release(){vertical=0;drag=null;glance=0;heldPointer=null}
  canvas.onlostpointercapture=e=>{if(e.pointerId===heldPointer)release()}
  canvas.ondblclick=()=>{offset=baseAngle()}
  function update(){
    camera.aspect=canvas.clientWidth/canvas.clientHeight
    camera.fov=inside?c.cockpitFov:c.chaseFov
    camera.near=inside?.04:.3
    camera.clearViewOffset()
    const span=2*Math.tan(camera.fov*Math.PI/360)*.12
    const h=span*Math.min(.285,camera.aspect*.33),w=h*c.mirrorWidth/c.mirrorHeight
    for(const {screen,side} of displays){
      screen.scale.set(w,h,1)
      screen.position.set(-side*(span*camera.aspect*.483-w/2),-span*.012,-.12)
    }
    if(previewing&&document.body.classList.contains?.('studio'))camera.setViewOffset(canvas.clientWidth,canvas.clientHeight,0,.036*canvas.clientHeight,canvas.clientWidth,canvas.clientHeight)
    else if(previewing&&camera.aspect>1.15)camera.setViewOffset(canvas.clientWidth,canvas.clientHeight,-.166*canvas.clientWidth,0,canvas.clientWidth,canvas.clientHeight)
    camera.updateProjectionMatrix()
  }
  function baseAngle(){
    return index===3?c.sideAngle:index===4?-c.sideAngle:c.angle
  }
  function toggle(value=(index+1)%names.length,angle){
    index=value;inside=index===1;offset=baseAngle();release();next=0;prime=true
    if(Number.isFinite(angle))offset=angle
    update()
    return names[index]
  }
  // Map the usable windscreen aperture from cab space into viewport UVs.
  const pane=Array.from({length:4},()=>new T.Vector3())
  const toEye=new T.Matrix4()
  function projectGlass(){
    toEye.multiplyMatrices(camera.matrixWorldInverse,cab.matrixWorld)
    for(let i=0;i<4;i++){
      const p=pane[i],top=i<2
      p.set(top?-4.844:-4.998,top?3.46:2.405,i%2?-1.06:1.055).applyMatrix4(toEye)
      p.z=Math.min(-.08,p.z)
      p.applyMatrix4(camera.projectionMatrix)
      p.set(.5+.5*p.x,.5-.5*p.y,0)
    }
  }
  function draw(x,z,yaw,tail,head,submitTraffic){
    // Submit visible traffic after posing the eye, before the shared scene update.
    const auto=scene.matrixWorldAutoUpdate
    scene.matrixWorldAutoUpdate=false
    try{return drawViews(x,z,yaw,tail,head,submitTraffic)}finally{scene.matrixWorldAutoUpdate=auto}
  }
  function aimMirror(side,x,z,cos,sin){
    const deck=rise(-x)+surfaceLevel(-x,z)
    mirror.position.set(x-4.62*cos+side*1.56*sin,2.89+deck,z+4.62*sin+side*1.56*cos)
    mirror.lookAt(mirror.position.x+cos+side*.105*sin,2.72+deck,mirror.position.z-sin+side*.105*cos)
    mirror.updateMatrixWorld()
  }
  function drawViews(x,z,yaw,tail,head,submitTraffic){
    mirrorUpdated=false
    for(const {screen} of displays)screen.visible=inside&&c.mirrorHz>0
    if(inside){
      const cos=Math.cos(yaw),sin=Math.sin(yaw)
      camera.position.set(-3.59+head.x,2.94+head.y,-.57+head.z).applyMatrix4(cab.matrix)
      const heading=yaw+head.pan
      camera.lookAt(camera.position.x-Math.cos(heading),camera.position.y-Math.tan(Math.atan(c.pitch)+head.pitch+vertical),camera.position.z+Math.sin(heading))
      camera.rotateZ(head.roll)
      const now=performance.now()
      camera.updateMatrixWorld()
      const rearPass=c.mirrorHz>0&&now>=next
      // The first frame primes both mirrors. Thereafter cull against the
      // union of the main view and the one mirror updated this frame.
      if(rearPass&&!prime)aimMirror(displays[turn].side,x,z,cos,sin)
      submitTraffic?.(rearPass&&prime?null:camera,rearPass&&!prime?mirror:null)
      scene.updateMatrixWorld()
      if(rearPass){
        mirrorUpdated=true
        const period=500/c.mirrorHz
        next=(now-next>period?now:next)+period
        const shadows=renderer.shadowMap,refresh=shadows.autoUpdate
        const previous=renderer.getRenderTarget?.()??null
        shadows.autoUpdate=false
        try{
          for(let j=0;j<(prime?2:1);j++){
            const {target,side}=displays[turn]
            turn=1-turn
            if(prime)aimMirror(side,x,z,cos,sin)
            writeWheels?.(mirror)
            renderer.setRenderTarget(target)
            renderer.render(scene,mirror)
          }
          prime=false
        }finally{
          shadows.autoUpdate=refresh
          renderer.setRenderTarget(previous)
        }
      }
    }else if(!previewing&&inTunnel(-x,27)){
      // Keep external views below the roof and in the current bore.
      const behind=index===2?9:16
      const mid=centre(-x-behind)
      camera.position.set(x+behind,index===2?7.22:6.3,mid+(z-centre(-x)>7.5?13.4:1.8))
      camera.lookAt(x-4,2.85,z)
     }else if(!previewing&&!rural&&index===0&&drag===null&&local(-x)>270&&local(-x)<430&&z<centre(-x)-5){
      camera.position.set(x+10,11,z+12)
      camera.lookAt(x+6,1.5,z)
    }else if(index===2&&!previewing){
      const heading=tail+(yaw-tail)*.6
      const tx=x+3.9*Math.cos(heading),tz=z-3.9*Math.sin(heading)
      camera.position.set(tx+6*Math.cos(heading),c.droneHeight,tz-6*Math.sin(heading))
      camera.lookAt(tx,0,tz)
    }else{
      const dirt=onDirt(-x,z)
      const angle=tail+(previewing?(rural||dirt?2.82:local(-x)===340?-2.5:2.46):offset),zoom=Math.max(1,1.22/camera.aspect)
      const cx=x+3.1*Math.cos(tail),cz=z-3.1*Math.sin(tail)
      const side=index>=3&&!previewing
      const r=(side?c.sideDistance:c.distance)*zoom
      camera.position.set(cx+r*Math.cos(angle),1.7+(previewing?3.05:side?5.4:c.height)*zoom,cz-r*Math.sin(angle))
      if(previewing&&(rural||sector(-x)===0&&local(-x)!==340))camera.position.z=Math.max(-6,camera.position.z)
      if(dirt&&previewing)camera.position.z=Math.max(z-5,camera.position.z)
      if((dirt||!rural&&sector(-x)===0&&local(-x)<1060)&&index!==2&&!previewing){
        const dz=camera.position.z-z
        if(Math.abs(dz)>7){
          // Pull side views inside the shop line and lift over street furniture.
          camera.position.z=z+Math.sign(dz)*7
          camera.position.y+=Math.min(4,(Math.abs(dz)-7)*.42)
        }
      }
      // Follow the road at the eye position. A long chase boom can cross
      // the cut rock even when the tractor stays centred on a hairpin.
      if(!previewing&&(ghat(-x)||ghat(-camera.position.x))){
        const road=centre(-camera.position.x)
        const safe=T.MathUtils.clamp(camera.position.z,road-2.5,road+17.5)
        const shift=Math.abs(safe-camera.position.z)
        camera.position.z=safe
        camera.position.y+=Math.min(4,shift*.35)
      }
      camera.lookAt(cx,c.focus,cz)
    }
    if(!inside){
      camera.position.y+=rise(-x)+surfaceLevel(-x,z)
      camera.updateMatrixWorld()
      submitTraffic?.(camera)
      scene.updateMatrixWorld()
    }
    renderer.render(scene,camera)
    if(inside){projectGlass();return pane}
  }
  return {motion,release,get mirrorUpdated(){return mirrorUpdated},get angle(){return offset},advance(s){motion.advance(s,inside?glance:0)},rebind(nextRenderer,nextCanvas){for(const d of displays)d.target.dispose();prime=true;renderer=nextRenderer;canvas=nextCanvas;next=0;release()},preview(value){previewing=value;update()},get index(){return index},get inside(){return inside},toggle,update,draw}
}



