import {gearLabel} from '../sim/drive.js'
import {coach} from './coach.js'
import {config} from '../config.js'
import {roadHeight,rural} from '../world/route.js'
import * as T from '../../vendor/three.module.min.js'
import {GLTFLoader} from '../../vendor/GLTFLoader.js'


function panel(parent,x,y,z,w,h){
  const canvas=document.createElement('canvas')
  canvas.width=512;canvas.height=192
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.generateMipmaps=false;map.minFilter=T.LinearFilter
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}))
  mesh.rotation.y=Math.PI/2
  mesh.position.set(x,y,z)
  parent.add(mesh)
  return draw=>{draw(canvas.getContext('2d'));map.needsUpdate=true}
}
// Grip points move in the tilted steering plane. Limit wrist travel at
// large lock so the rim can feed through the palms without crossing arms.
function driver(cab,wheel){
  // Flatten the pads and round the ends, retaining a single instanced draw.
  const shape=new T.SphereGeometry(.5,14,10)
  const pos=shape.attributes.position
  for(let i=0;i<pos.count;i++){
    const t=pos.getY(i)*2
    const r=Math.sqrt(1+.76*t*t)
    pos.setXYZ(i,pos.getX(i)*r,t*.5,pos.getZ(i)*r)
  }
  shape.computeVertexNormals()
  const material=new T.MeshStandardMaterial({roughness:.67})
  material.name='Driving leather'
  const mesh=new T.InstancedMesh(shape,material,88)
  mesh.renderOrder=-12
  mesh.name='FPP gloves'
  mesh.frustumCulled=false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  cab.add(mesh)
  const up=new T.Vector3(0,1,0),part=new T.Object3D(),ink=new T.Color()
  const a=new T.Vector3(),b=new T.Vector3(),axis=new T.Vector3(),wrist=new T.Vector3()
  let index=0
  function link(from,to,w,d,color){
    part.position.lerpVectors(from,to,.5)
    axis.subVectors(to,from)
    part.scale.set(w,axis.length()*1.22,d)
    part.quaternion.setFromUnitVectors(up,axis.normalize())
    part.updateMatrix()
    mesh.setMatrixAt(index,part.matrix)
    if(!mesh.instanceColor||!painted)mesh.setColorAt(index,ink.setHex(color))
    index++
  }
  let painted=false
  const orientation=new T.Quaternion(),poseEuler=new T.Euler(),knobPose=new T.Quaternion().setFromEuler(new T.Euler(0,0,.15))
  const gripCentre=new T.Vector3()
  return (inside,rotation,state,knob)=>{
    const t=state.shift>0?1-state.shift/(state.shiftDuration||config.truck.shiftTime):1
    const reach=T.MathUtils.smoothstep(t,0,.31)*(1-T.MathUtils.smoothstep(t,.69,1))
    const arc=reach*(1-reach)*4
    mesh.visible=inside
    if(!inside)return
    index=0
    for(const side of [-1,1]){
      const angle=.245-side*.81*Math.tanh(rotation/.81)
      const c=Math.cos(angle),s=Math.sin(angle)
      const blend=side<0?reach:0
      const liftOff=side<0?arc:0
      gripCentre.set(-.231*s*.5227,.231*s*.8525,side*.231*c).add(wheel.position)
      orientation.setFromEuler(poseEuler.set(-side*angle,0,.55,'ZXY'))
      if(blend){
        gripCentre.lerp(knob,blend)
        gripCentre.x+=.097*liftOff
        gripCentre.y+=.037*liftOff
        orientation.slerp(knobPose,blend)
      }
      function at(p,x,y,z){
        return p.set(x,y,side*z).applyQuaternion(orientation).add(gripCentre)
      }
      const leather=0x67422e,edge=0x492e25,skin=0xc78560
      at(wrist,.079,-.042,.015)
      a.set(-3.48,2.32+.086*s-.09*blend,.57+side*(.272+.049*c+.082*blend))
      link(a,wrist,.124,.124,0x26394a)
      link(at(a,.103,-.066,.027),at(b,.07,-.03,.014),.103,.093,0x182732)
      link(wrist,at(b,.035,.04,0),.057,.077,leather)
      link(at(a,.05,-.035,.013),at(b,.052,.021,.017),.056,.074,edge)
      // Cuff, stitched welt and knuckles. Each finger wraps around
      // the rim in three segments and the thumb opposes the fingers.
      link(at(a,.098,-.069,.029),at(b,.088,-.058,.022),.108,.102,0x27394e)
      link(at(a,.068,-.054,.012),at(b,.049,.032,.015),.034,.066,leather)
      link(at(a,.108,-.034,.013),at(b,.084,.022,.012),.017,.059,0x493628)
      link(at(a,.136,-.05,.043),at(b,.137,-.05,-.006),.008,.008,0x293f56)
      link(at(a,.12,-.041,.044),at(b,.115,-.041,-.004),.014,.019,0x171f2a)
      for(let j=0;j<4;j++){
        const h=.032-j*.0215,r=j===3?.84:1
        const lift=(j===1?.004:0)-j*.001+.007*liftOff
        link(at(a,.066,h-.004,.022),at(b,.045,h+lift,.035),.021*r,.026*r,0xa56640)
        const z=.011+(1.5-j)*.013
        link(at(a,.096,h*.52+.005,z),at(b,.114,-.032,z+.009),.013,.012,0x80543c)
        link(at(a,.103,h*.52+.005,z),at(b,.121,-.032,z+.009),.002,.002,0xdbac70)
        link(at(a,.083,h*.8+.007,.009),at(b,.07,h*.8+.008,.029),.013,.016,0x925533)
        link(at(a,.046,h,.006),at(b,.019,h+lift,.027),.025*r,.028*r,edge)
        link(at(a,.025,h+lift,.025),at(b,-.012,h+lift,.029),.023*r,.024*r,skin)
        link(at(a,-.009,h+lift,.029),at(b,-.032-.018*liftOff,h,.006+.022*liftOff),.022*r,.021*r,0xba7b55)
        link(at(a,-.032-.018*liftOff,h,.008+.022*liftOff),at(b,-.023-.04*liftOff,h,-.022*r+.056*liftOff),.02*r,.019*r,skin)
      }
      link(at(a,.051,-.032,-.008),at(b,.037,.006,-.033),.035,.033,edge)
      link(at(a,.039,.003,-.034),at(b,.021,.039,-.032),.027,.027,skin)
      link(at(a,.023,.037,-.032),at(b,.003,.049,-.019),.022,.021,0xc98b68)
    }
    mesh.count=index;painted=true
    mesh.instanceMatrix.needsUpdate=true
  }
}
export async function truck(){
  const {scene:model}=await new GLTFLoader().loadAsync('./assets/models/longhaul.glb')
  const scene=new T.Scene(),cab=new T.Group(),van=new T.Group()
  const parts=Object.fromEntries(model.children[0].children.map(m=>[m.name,m]))
  scene.add(cab,van,new T.HemisphereLight(0xe7f4ff,0xd5c2b6,1.75))
  const sun=new T.DirectionalLight(0xffeedb,2.2)
  sun.position.set(-6,9,-4);scene.add(sun)
  const {Tractor,Windows,Headlamps,Trailer,Brake,Reverse,Wheel,Cabin,Steering}=parts
  for(const [part,roughness,metalness] of [[Tractor,.33,.31],[Windows,.105,.65],[Trailer,.54,.16],[Wheel,.62,.22],[Cabin,.85,.02],[Steering,.72,.04]]){
    part.material=part.material.clone()
    part.material.roughness=roughness
    part.material.metalness=metalness
  }
  Steering.renderOrder=-11;Cabin.renderOrder=-10
  cab.add(Tractor,Windows,Headlamps,Cabin,Steering)
  van.add(Trailer,Brake,Reverse)
  for(const m of [Brake,Reverse,Headlamps])m.material=new T.MeshBasicMaterial()
  const wheels=new T.InstancedMesh(Wheel.geometry,Wheel.material,12)
  wheels.frustumCulled=false
  wheels.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(wheels)
  const detail=coach(cab,van,Windows,wheels)
  const texture=document.createElement('canvas')
  texture.width=texture.height=128
  const ctx=texture.getContext('2d')
  const falloff=ctx.createRadialGradient(64,64,0,64,64,64)
  falloff.addColorStop(0,'#fff5c7');falloff.addColorStop(1,'#fff5c700')
  ctx.fillStyle=falloff;ctx.fillRect(0,0,128,128)
  const pool=new T.Mesh(new T.PlaneGeometry(6,11),new T.MeshBasicMaterial({
    map:new T.CanvasTexture(texture),transparent:true,depthWrite:false,opacity:.21,blending:T.AdditiveBlending}))
  pool.rotation.set(-Math.PI/2,0,Math.PI/2)
  pool.position.set(-9,.032,0)
  pool.renderOrder=3
  cab.add(pool)
  // Soft contact shading follows both articulated bodies without shadow maps.
  const mask=document.createElement('canvas')
  mask.width=mask.height=128
  const brush=mask.getContext('2d')
  brush.filter='blur(7px)'
  brush.fillStyle='#000'
  brush.fillRect(10,18,108,92)
  const ao=new T.MeshBasicMaterial({map:new T.CanvasTexture(mask),transparent:true,opacity:.73,depthWrite:false})
  for(const [body,x,length] of [[cab,-2,7.9],[van,5.24,15.3]]){
    const patch=new T.Mesh(new T.PlaneGeometry(length,3.65),ao)
    patch.rotation.x=-Math.PI/2
    patch.position.set(x,.019,0)
    patch.renderOrder=2
    body.add(patch)
  }
  const hub=new T.Object3D()
  Steering.position.set(-3.94,2.573,.57)
  const hands=driver(cab,Steering)
  const cluster=panel(Cabin,-4.324,2.492,.57,.526,.208)
  const trim=[parts.Trim0,parts.Trim1,parts.Trim2]
  cab.add(...trim)
  const colors=Tractor.geometry.attributes.color,paint=[]
  const orange=new T.Color(0xef5916)
  for(let i=0;i<colors.count;i++)if(Math.abs(colors.getX(i)-orange.r)<.001&&Math.abs(colors.getY(i)-orange.g)<.001)paint.push(i)
  const badge=panel(Steering,.059,0,0,.126,.048)
  const emblem=panel(Tractor,-5.228,1.69,0,.53,.199)
  Tractor.children.at(-1).rotation.y=-Math.PI/2
  let accent
  function styleRig(i){
    const spec=config.rigs[i],color=new T.Color(spec.paint)
    for(const id of paint)colors.setXYZ(id,color.r,color.g,color.b)
    colors.needsUpdate=true
    trim.forEach((part,j)=>part.visible=i===j)
    detail.select(i)
    accent=['#ffab49','#55dbeb','#d1e4ff','#ff7261','#6ac5ff','#f1c887','#68ffe2'][i]
    for(const draw of [badge,emblem])draw(c=>{
      c.fillStyle='#151f29';c.fillRect(0,0,512,192)
      c.fillStyle=accent
      c.beginPath()
      for(const [x,y] of [[156,41],[196,41],[165,123],[221,123],[211,152],[115,152]])c.lineTo(x,y)
      c.fill()
      c.beginPath()
      for(const [x,y] of [[263,41],[302,41],[287,81],[343,81],[358,41],[397,41],[356,152],[317,152],[333,109],[277,109],[261,152],[222,152]])c.lineTo(x,y)
      c.fill()
    })
    stamp='';mass=0
  }
  const face=document.createElement('canvas')
  face.width=512;face.height=192
  const dial=face.getContext('2d')
  dial.fillStyle='#080e14';dial.fillRect(0,0,512,192)
  for(const x of [100,412]){
    const ring=dial.createRadialGradient(x,96,0,x,96,94)
    for(const [t,col] of [[0,'#253547'],[.84,'#090f17'],[.94,'#24384c'],[.95,'#c1ced6'],[1,'#313942']])ring.addColorStop(t,col)
    dial.fillStyle=ring;dial.beginPath();dial.arc(x,96,94,0,7);dial.fill()
    for(let k=0;k<=60;k++){
      const a=2.32+4.78*k/60,c=Math.cos(a),d=Math.sin(a),r=k%5?80:72
      dial.strokeStyle=x>300&&k>=44?'#ff4937':x>300&&k>=20&&k<=34?'#62edac':'#dceafb'
      dial.lineWidth=k%5?1:3;dial.beginPath();dial.moveTo(x+85*c,96+85*d);dial.lineTo(x+r*c,96+r*d);dial.stroke()
      if(k%10===0){
        dial.textAlign='center';dial.fillStyle='white';dial.font='bold 18px Arial'
        dial.fillText(k*(x===100?2:.5),x+57*c,102+57*d)
      }
    }
    dial.font='bold 14px Arial';dial.fillStyle='#b7d7e4'
    dial.fillText(x===100?'km/h':'x100 rpm',x,145)
  }
  const consolePanel=panel(Cabin,-4.181,2.403,-.1,.4,.195)
  let stamp='',mass=0
  function gauges(s,lights){
    const speed=Math.round(3.6*Math.abs(s.speed)),rpm=Math.round(s.rpm/25)*25
    const gear=gearLabel(s)
    const key=[speed,rpm,Math.ceil(s.fuel),gear,s.signal,s.flash,s.off,s.mass,lights,Math.round(s.distance/100),rural].join()
    if(stamp===key)return
    stamp=key
    cluster(c=>{
      c.drawImage(face,0,0)
      for(const [x,v] of [[100,speed/120],[412,rpm/3000]]){
        c.save();c.translate(x,96);c.rotate(2.32+4.78*Math.min(1,v))
        c.fillStyle='#ff4632';c.beginPath();c.moveTo(-16,-4);c.lineTo(81,0);c.lineTo(-16,4);c.fill()
        c.fillStyle='#8797a4';c.beginPath();c.arc(0,0,10,0,7);c.fill()
        c.fillStyle='#192536';c.beginPath();c.arc(0,0,7,0,7);c.fill();c.restore()
      }
      c.textAlign='center';c.fillStyle=accent;c.font='bold 26px Arial';c.fillText(s.off?'OFF':gear,256,36)
      if(s.flash){c.fillStyle='#61ffa0';c.fillText(s.signal>0?'◀':'▶',s.signal>0?189:323,39)}
      c.font='bold 55px Arial';c.fillStyle='white';c.fillText(speed,256,94)
      c.font='15px Arial';c.fillText('km/h',256,113)
      c.font='bold 17px monospace';c.fillStyle=lights?'#69f6a6':accent
      c.fillText(Number.isFinite(s.fuel)?Math.ceil(s.fuel)+' L':lights?'LIGHTS':'TRIP',256,142)
      c.fillText((s.distance/1000).toFixed(1)+' km',256,165)
    })
    if(mass===s.mass)return
    mass=s.mass
    consolePanel(c=>{
      c.fillStyle='#132634';c.fillRect(0,0,512,192)
      c.fillStyle=accent;c.font='bold italic 38px Arial';c.fillText('///  LONGHAUL',24,52)
      c.fillStyle='white';c.font='32px Arial';c.fillText('Gross mass    '+s.mass/1000+' t',24,115)
      c.font='22px Arial';c.fillText(config.truck.name.toUpperCase()+'   /   '+config.truck.torque+' Nm',24,160)
    })
  }
  function pose(x,z,yaw,tail,steer,roll,s,braking,lights,inside,body,wheelAngle){
    cab.position.set(x,body.heave,z);van.position.copy(cab.position)
    cab.rotation.set(body.lean,yaw,body.pitch,'YZX')
    van.rotation.set(0,tail,(body.trail-body.heave)/9.6,'YXZ')
    if(s.parked){
      van.position.set(s.parked.x,0,s.parked.z)
      van.rotation.set(0,s.parked.yaw,0)
    }
    cab.updateMatrix();van.updateMatrix()
    let i=0
    for(const ax of [-config.truck.wheelbase,-.66,.66,8.34,9.6,10.86])for(const side of [-1,1]){
      hub.position.set(ax,.552,side*1.055)
      hub.rotation.set(0,(ax< -2?Math.atan2(config.truck.wheelbase*Math.sin(steer),config.truck.wheelbase*Math.cos(steer)-side*1.055*Math.sin(steer)):0)+(side<0?Math.PI:0),s.parked&&ax>2?0:roll*side,'YXZ')
      hub.updateMatrix()
      hub.matrix.premultiply(ax>2?van.matrix:cab.matrix)
      const m=hub.matrix.elements
      m[13]=.552+roadHeight(-m[12],m[14])
      wheels.setMatrixAt(i++,hub.matrix)
    }
    wheels.instanceMatrix.needsUpdate=true
    pool.visible=lights
    Windows.visible=!inside
    Cabin.visible=Steering.visible=true
    const knob=detail.animate(s,inside)
    hands(true,wheelAngle,s,knob)
    Steering.rotation.set(wheelAngle,0,.55,'ZXY')
    Brake.material.color.setHex(braking?0xff3830:lights?0xd62520:0x88131b)
    Reverse.material.color.setHex(s.gear<0?0xffffff:0x5e6977)
    Headlamps.material.color.setHex(lights?0xfffadb:0x71818a)
    if(inside)gauges(s,lights)
  }
  return {scene,cab,pose,styleRig}
}

