import {gearLabel} from '../sim/drive.js'
import {coach} from './coach.js'
import {config} from '../config.js'
import {roadHeight,rural} from '../world/route.js'
import * as T from '../../vendor/three.module.min.js'
import {GLTFLoader} from '../../vendor/GLTFLoader.js'

// Hub headings in cab coordinates. The +Z (left) tyre is inside a left turn.
export function hubAngle(steer,side,base=config.truck.wheelbase){
  return Math.atan2(base*Math.sin(steer),base*Math.cos(steer)-side*1.055*Math.sin(steer))
}
export function wheelMotion(){
  const limits=[0,2,6,12]
  const before=new Float64Array(12),after=before.slice(),display=before.slice()
  return {
    reset(phase=0,saved){
      after.fill(phase)
      if(Array.isArray(saved)&&saved.length===12&&saved.every(Number.isFinite))after.set(saved)
      before.set(after)
    },
    save:()=>Array.from(after),
    step(p,s){
      before.set(after)
      const dx=s.x-p.x,dz=s.z-p.z,base=config.truck.wheelbase
      if(Math.hypot(dx,dz)>config.truck.maxSpeed*config.step+0.1)return
      for(let pair=0;pair<3;pair++){
        const trailer=pair===2
        if(trailer&&(s.parked||p.parked))continue
        const h=trailer?'tail':'yaw',mid=(p[h]+s[h])*.5
        const turn=2*Math.sin((s[h]-p[h])*.5)
        const forward=-dx*Math.cos(mid)+dz*Math.sin(mid)
        const lateral=dx*Math.sin(mid)+dz*Math.cos(mid)+base*turn
        for(let side=-1;side<=1;side+=2){
          const angle=pair===0?hubAngle((p.steer+s.steer)*.5,side,base):0
          const ds=(forward-side*1.055*turn)*Math.cos(angle)+lateral*Math.sin(angle)
          for(let i=limits[pair]+(side+1)/2;i<limits[pair+1];i+=2)after[i]+=ds/config.truck.radius
        }
      }
    },
    sample(alpha){
      for(let i=0;i<12;i++)display[i]=before[i]+(after[i]-before[i])*alpha
      return display
    }
  }
}

function panel(parent,x,y,z,w,h){
  const canvas=document.createElement('canvas')
  canvas.width=512;canvas.height=192
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.generateMipmaps=false;map.minFilter=T.LinearFilter
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}))
  mesh.renderOrder=-14
  mesh.rotation.y=Math.PI/2
  mesh.position.set(x,y,z)
  parent.add(mesh)
  return draw=>{draw(canvas.getContext('2d'));map.needsUpdate=true}
}
// Grip points move in the tilted steering plane. Limit wrist travel at
// large lock so the rim can feed through the palms without crossing arms.
// Millimetre sections in the grip frame. X points back to the driver,
// Y follows the rim, Z points out. Sweep each digit around the 43 mm tube.
function gripGeometry(){
  const positions=[],colors=[],indices=[],tint=new T.Color()
  const axis=new T.Vector3(),p=new T.Vector3(),q=new T.Vector3()
  function sweep(rows,reference,segments=12){
    const centres=rows.map(([x,y,z])=>new T.Vector3(x,y,z))
    for(let j=0;j<rows.length;j++){
      const [x,y,z,a,b,color]=rows[j]
      axis.subVectors(centres[Math.min(j+1,rows.length-1)],centres[Math.max(0,j-1)]).normalize()
      p.copy(reference).addScaledVector(axis,-reference.dot(axis)).normalize()
      q.crossVectors(axis,p)
      const start=positions.length/3
      for(let k=0;k<segments;k++){
        const angle=k*2*Math.PI/segments,r=a*Math.cos(angle),s=b*Math.sin(angle)
        const lateral=y+p.y*r+q.y*s
        // Low ridges over the metacarpals, breaking up the smooth palm.
        const dorsal=segments===20?Math.max(0,-Math.sin(angle))*Math.exp(-((x-44)**2)/550):0
        const ridge=dorsal*Math.cos((lateral-10)*Math.PI/10)
        positions.push((x+p.x*r+q.x*s)*.001,lateral*.001,(z+p.z*r+q.z*s+1.6*ridge)*.001)
        tint.setHex(color).multiplyScalar(.91+.09*Math.sin(angle)+.08*ridge)
        colors.push(tint.r,tint.g,tint.b)
        if(j){
          const i=start+k,l=start+(k+1)%segments
          indices.push(i-segments,l-segments,i,i,l-segments,l)
        }
      }
    }
  }
  const up=new T.Vector3(0,1,0),out=new T.Vector3(0,0,1)
  const skin=0xb77450,shadow=0x975738,light=0xc98760,crease=0xa45d41
  sweep([[101,-28,10,22,23,shadow],[86,-21,10,27,28,skin],
    [72,-13,11,33,29,skin],[55,-5,11,39,27,skin],[43,0,12,43,25,skin],
    [33,1,14,42,21,light],[26,1,20,39,12,skin],[23,1,24,33,0,shadow]],up,20)
  for(let j=0;j<4;j++){
    const h=31-j*20.4,f=[1,1.04,.97,.83][j],offset=-h*h/462
    sweep([[49,h*.87-3,22,11,12,skin],[35,h,29,11,12,light],[26,h,32,10,11,skin],
      [17,h,33,9.6,10,skin],[10,h,33,10.2,10.6,light],[6,h,33,9.8,10,crease],
      [2,h,33,10,10,skin],[-12,h,30,9.5,10,skin],[-23,h,23,9.8,10.2,light],
      [-26,h,19,9,9.6,crease],[-30,h,11,9,9.5,skin],[-32,h,1,8.6,9,skin],
      [-31,h,-8*f,8,8,light],[-29,h,-14*f,5.6,6,skin],[-28,h,-17*f,0,0,shadow]]
      .map(([x,y,z,a,b,c])=>[x,y,z+offset,a*f,b*f,c]),up)
  }
  sweep([[60,-19,7,8,9,skin],[47,-9,-8,16,15,skin],[36,5,-20,16,14,skin],
    [28,18,-28,13,13,light],[23,24,-30,12,12,crease],[17,31,-32,12,12,skin],
    [10,37,-33,11,11,light],[1,42,-33,10,10,light],[-5,44,-32,8,8,skin],
    [-9,45,-32,0,0,skin]],out,16)
  sweep([[16,33,-43,0,0,skin],[13,35,-43,1,5,0xd89a7b],
    [4,40,-42,1.4,6,0xda9f82],[0,42,-41,1,4,0xe7b295],[-2,43,-40,0,0,skin]],out,10)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(indices);geo.computeVertexNormals()
  return geo
}

function driver(cab,wheel){
  // Flatten the pads and round the ends, retaining a single instanced draw.
  function pad(low){
    const shape=new T.SphereGeometry(.5,low?10:14,low?7:10)
    const pos=shape.attributes.position
    for(let i=0;i<pos.count;i++){
      const t=pos.getY(i)*2
      const r=Math.sqrt(1+.88*t*t)*(1-.065*t)
      pos.setXYZ(i,pos.getX(i)*r,t*.5,pos.getZ(i)*r)
    }
    shape.computeVertexNormals()
    return shape
  }
  const shape=pad(false),lightShape=pad(true)
  const material=new T.MeshStandardMaterial({roughness:.67})
  material.name='Driving leather'
  const skin=new T.MeshStandardMaterial({vertexColors:true,roughness:.63})
  skin.name='Driving leather'
  const handGeo=gripGeometry()
  const grips=[-1,1].map(side=>{
    const hand=new T.Mesh(handGeo,skin)
    hand.name=side===1?'Left grip':'Right grip'
    hand.layers.set(2);hand.scale.z=side;hand.renderOrder=-12
    cab.add(hand)
    return hand
  })
  const mesh=new T.InstancedMesh(shape,material,6)
  mesh.renderOrder=-12
  mesh.name='FPP gloves'
  mesh.layers.set(2)
  mesh.frustumCulled=false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  cab.add(mesh)
  const up=new T.Vector3(0,1,0),part=new T.Object3D(),ink=new T.Color()
  const a=new T.Vector3(),b=new T.Vector3(),axis=new T.Vector3(),wrist=new T.Vector3()
  let index=0
  function link(from,to,w,d,color,overlap=1.22){
    part.position.lerpVectors(from,to,.5)
    axis.subVectors(to,from)
    part.scale.set(w,axis.length()*overlap,d)
    part.quaternion.setFromUnitVectors(up,axis.normalize())
    part.updateMatrix()
    mesh.setMatrixAt(index,part.matrix)
    if(!mesh.instanceColor||!painted)mesh.setColorAt(index,ink.setHex(color))
    index++
  }
  let painted=false
  const orientation=new T.Quaternion(),poseEuler=new T.Euler(),knobPose=new T.Quaternion().setFromEuler(new T.Euler(0,0,.15))
  const gripCentre=new T.Vector3()
  function animate(inside,rotation,state,knob){
    mesh.visible=inside
    grips[0].visible=grips[1].visible=inside
    if(!inside)return
    // Reuse the local pose on straight roads. The cab still moves every frame.
    if(painted&&animate.angle===rotation&&animate.shift===0&&!state.shift)return
    animate.angle=rotation
    animate.shift=state.shift||0
    const t=state.shift>0?1-state.shift/(state.shiftDuration||config.truck.shiftTime):1
    const reach=T.MathUtils.smoothstep(t,0,.31)*(1-T.MathUtils.smoothstep(t,.69,1))
    const arc=reach*(1-reach)*4
    index=0
    for(const side of [-1,1]){
      // Keep contact at the exact wheel angle inside the comfortable arc.
      const excess=Math.max(0,Math.abs(rotation)-.52)
      const angle=.245-side*(excess?Math.sign(rotation)*(.52+.34*Math.tanh(excess/.34)):rotation)
      const c=Math.cos(angle),s=Math.sin(angle)
      const blend=side>0?reach:0
      const liftOff=side>0?arc:0
      gripCentre.set(-.231*s*Math.sin(.55),.231*s*Math.cos(.55),side*.231*c).add(wheel.position)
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
      at(wrist,.091,-.024,.008)
      a.set(-3.43,2.258+.064*s-.082*blend,-.57+side*(.307+.043*c+.048*blend))
      link(a,wrist,.092,.098,0x26394a,1.09)
      // The cuff and exposed wrist follow the elbow instead of the rim.
      b.lerpVectors(wrist,a,.16)
      link(wrist,b,.088,.088,0x1c2c3b,1.6)
      link(wrist,at(b,.041,.013,.008),.056,.069,0xad6947)
      const hand=grips[side===1?1:0]
      hand.position.copy(gripCentre)
      hand.quaternion.copy(orientation)
    }
    mesh.count=index;painted=true
    mesh.instanceMatrix.needsUpdate=true
  }
  animate.setLow=low=>{
    const next=low?lightShape:shape
    if(mesh.geometry!==next){
      mesh.geometry.dispose()
      mesh.geometry=next
    }
  }
  return animate
}
// The hardware and the sidewall meet at high-contrast subpixel edges.
// Reconstruct those edges from the native framebuffer only within the
// depth-tested wheel envelopes. No readback, history, or global blur.
function wheelResolve(edge,wheels){
  const size=new T.Vector2(),offset=new T.Vector2(),position=new T.Vector3()
  const view=new T.Matrix4(),hub=new T.Matrix4()
  const uniforms={frame:{value:null},origin:{value:offset},stepUV:{value:new T.Vector2()}}
  const filter=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,blending:T.NoBlending,
    vertexShader:`
      void main(){
        vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      uniform sampler2D frame;
      uniform vec2 origin,stepUV;
      float luma(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
      void main(){
        vec2 uv=(gl_FragCoord.xy-origin)*stepUV;
        if(uv.y<stepUV.y||uv.y>1.-stepUV.y)discard;
        vec2 dx=vec2(stepUV.x,0.),dy=vec2(0.,stepUV.y);
        vec3 c=texture2D(frame,uv).rgb;
        vec3 n=texture2D(frame,uv+dy).rgb,s=texture2D(frame,uv-dy).rgb;
        vec3 e=texture2D(frame,uv+dx).rgb,w=texture2D(frame,uv-dx).rgb;
        float mid=luma(c);
        vec4 l=vec4(luma(n),luma(s),luma(e),luma(w));
        float lo=min(mid,min(min(l.x,l.y),min(l.z,l.w)));
        float hi=max(mid,max(max(l.x,l.y),max(l.z,l.w)));
        float range=hi-lo;
        if(range<max(.036,.08*hi))discard;
        // Prefer the tangent. Keep genuine detail on both sides of an edge.
        vec2 tangent=vec2(l.x-l.y,l.w-l.z);
        float mag=length(tangent);
        vec2 d=stepUV*tangent/max(mag,.001);
        vec3 along=(texture2D(frame,uv+d).rgb+texture2D(frame,uv-d).rgb)*.5;
        vec3 mean=.25*(n+s+e+w);
        float stair=clamp(abs(luma(mean)-mid)/range,0.,1.);
        vec3 result=mix(c,along,.48*smoothstep(.03,.22,mag));
        gl_FragColor=vec4(mix(result,mean,.55*smoothstep(.12,.66,stair)),1.);
      }`
  })
  const envelope=new T.CylinderGeometry(.56,.56,.56,48).rotateX(Math.PI/2)
  const pass=new T.InstancedMesh(envelope,filter,12)
  pass.instanceMatrix=wheels.instanceMatrix
  pass.name='Rim edge resolve'
  pass.frustumCulled=false
  pass.renderOrder=9
  edge.renderOrder=8
  edge.add(pass)
  pass.onBeforeRender=(renderer,scene,camera)=>{
    renderer.getDrawingBufferSize(size)
    view.multiplyMatrices(camera.matrixWorldInverse,edge.matrixWorld)
    const focal=camera.projectionMatrix.elements[5]
    let bottom=size.y,top=0
    for(let i=0;i<wheels.count;i++){
      wheels.getMatrixAt(i,hub)
      position.setFromMatrixPosition(hub).applyMatrix4(view)
      const depth=-position.z
      if(depth<.01)continue
      const y=(1+position.y*focal/depth)*size.y*.5
      const radius=.64*focal*size.y*.5*(1+Math.abs(position.y)/depth)/Math.max(.01,depth-.64)
      bottom=Math.min(bottom,y-radius)
      top=Math.max(top,y+radius)
    }
    const height=Math.ceil(size.y/2)
    let tex=uniforms.frame.value
    if(!tex||tex.image.width!==size.x||tex.image.height!==height){
      tex?.dispose()
      tex=uniforms.frame.value=new T.FramebufferTexture(size.x,height)
      tex.minFilter=tex.magFilter=T.LinearFilter
      uniforms.stepUV.value.set(1/size.x,1/height)
    }
    offset.y=Math.max(0,Math.min(size.y-height,Math.floor((bottom+top-height)*.5)))
    renderer.copyFramebufferToTexture(tex,offset)
  }
  filter.addEventListener('dispose',()=>uniforms.frame.value?.dispose())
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
  // Fine textured vinyl grain uses local coordinates, stable at long distances.
  const flecks=new Uint8Array(128*128*4)
  for(let i=0;i<flecks.length;i+=4){
    const v=209+((Math.imul(i+293,1580030173)>>>25)%46)
    flecks.set([v,v,v,255],i)
  }
  const vinyl=new T.DataTexture(flecks,128,128)
  vinyl.generateMipmaps=true;vinyl.minFilter=T.LinearMipmapLinearFilter
  vinyl.wrapS=vinyl.wrapT=T.RepeatWrapping;vinyl.needsUpdate=true
  if(!Cabin.geometry.attributes.uv){
    const points=Cabin.geometry.attributes.position,coords=[]
    for(let i=0;i<points.count;i++)coords.push((points.getX(i)+points.getZ(i))*.84,(points.getY(i)-points.getX(i))*.84)
    Cabin.geometry.setAttribute('uv',new T.Float32BufferAttribute(coords,2))
  }
  if(!Cabin.material.map)Cabin.material.map=vinyl
  Cabin.material.roughnessMap=vinyl
  Steering.renderOrder=-11;Cabin.renderOrder=-10
  cab.add(Tractor,Windows,Headlamps,Cabin,Steering)
  van.add(Trailer,Brake,Reverse)
  for(const m of [Brake,Reverse,Headlamps])m.material=new T.MeshBasicMaterial()
  const wheels=new T.InstancedMesh(Wheel.geometry,Wheel.material,12)
  // Axisymmetric surfaces have no rotating features. Keep their polygon
  // silhouettes stable and rotate only the valve, vents and bolts.
  const hardware=new T.InstancedMesh(parts.WheelDetails.geometry,Wheel.material,12)
  hardware.name='Rotating wheel hardware'
  hardware.frustumCulled=false
  hardware.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const spinMatrix=new T.Matrix4()
  wheels.name='Wheel shells'
  let low=false
  wheels.frustumCulled=false
  wheels.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(wheels,hardware)
  // Trace the projected silhouette of the convex tread shoulders. At
  // each screen angle, choose the tangent ring on the 3D tyre, then
  // interpolate coverage across a narrow strip measured in pixels.
  const contour=new T.PlaneGeometry(1,1,160,1)
  const px=new T.Vector2()
  const band=new T.ShaderMaterial({
    transparent:true,side:T.DoubleSide,depthWrite:false,
    uniforms:{pixel:{value:px}},
    vertexShader:`
      uniform vec2 pixel;
      varying float coverage;
      void main(){
        float angle=uv.x*6.28318530718;
        vec2 dir=vec2(cos(angle),sin(angle));
        mat4 mv=modelViewMatrix*instanceMatrix;
        vec3 centre=mv[3].xyz;
        vec3 at=centre;
        // Perspective support plane, corrected for depth along the ray.
        for(int j=0;j<3;j++){
          vec3 plane=vec3(dir,-dot(dir,at.xy)/min(-.001,at.z));
          vec3 local=plane*mat3(mv);
          vec2 slope=vec2(length(local.xy),abs(local.z));
          vec2 profile=vec2(.55,.133);
          if(dot(slope,vec2(-.02,.03))>0.)profile=vec2(.53,.163);
          if(dot(slope,vec2(-.04,.017))>0.)profile=vec2(.49,.18);
          vec3 point=vec3(profile.x*local.xy/max(slope.x,.00001),profile.y*sign(local.z));
          at=centre+mat3(mv)*point;
        }
        gl_Position=projectionMatrix*vec4(at,1.);
        gl_Position.xy+=dir*pixel*(uv.y*1.65-.18)*gl_Position.w;
        coverage=1.-uv.y;
      }`,
    fragmentShader:`
      varying float coverage;
      void main(){
        gl_FragColor=vec4(.0015,.002,.0025,smoothstep(0.,1.,coverage));
        #include <colorspace_fragment>
      }`
  })
  band.forceSinglePass=true
  const edge=new T.InstancedMesh(contour,band,12)
  edge.instanceMatrix=wheels.instanceMatrix
  edge.frustumCulled=false
  edge.name='Tyre coverage'
  edge.onBeforeRender=renderer=>{
    renderer.getDrawingBufferSize(px)
    px.set(2/px.x,2/px.y)
  }
  wheelResolve(edge,wheels)
  scene.add(edge)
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
  Steering.position.set(-3.94,2.573,-.57)
  const hands=driver(cab,Steering)
  // The instrument housing and tightly overlapping finger pads are expensive
  // to shade. Resolve the nearest opaque surface before PBR lighting in FPP.
  const depthOnly=new T.MeshBasicMaterial({colorWrite:false})
  const glove=cab.getObjectByName('FPP gloves')
  const blockers=[glove,Steering,Cabin].map(source=>{
    const mask=source.isInstancedMesh?new T.InstancedMesh(source.geometry,depthOnly,source.count):new T.Mesh(source.geometry,depthOnly)
    if(source.isInstancedMesh)mask.instanceMatrix=source.instanceMatrix
    mask.frustumCulled=source.frustumCulled
    mask.layers.set(2)
    mask.renderOrder=-16
    mask.visible=false
    mask.matrixAutoUpdate=false
    source.add(mask)
    return mask
  })
  const cluster=panel(Cabin,-4.324,2.492,-.57,.526,.208)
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
  const consolePanel=panel(Cabin,-4.181,2.403,.1,.4,.195)
  // Keep instruments and the steering assembly out of the rear mirror passes.
  Steering.traverse(o=>o.layers.set(2))
  for(const screen of Cabin.children)screen.layers.set(2)
  let stamp='',mass=0
  function gauges(s,lights){
    const speed=Math.round(3.6*Math.abs(s.speed)),rpm=Math.round(s.rpm/25)*25
    const gear=gearLabel(s)
    const trip=(s.distance/1000).toFixed(1)
    const key=[speed,rpm,Math.ceil(s.fuel),gear,s.signal,s.flash,s.off,s.mass,lights,trip,rural].join()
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
      c.fillText(trip+' km',256,165)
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
  // Low has no shadow or reflection pass. In the cab only mirror draws
  // consume wheels. Test the complete 0.55 m tyre plus hub depth against
  // the actual rear camera, keeping the full geometry of every visible wheel.
  const wheelClip=new T.Matrix4(),wheelFrustum=new T.Frustum(),wheelBall=new T.Sphere()
  wheelBall.radius=.64
  let wheelRoll=0,wheelSteer=0
  function writeWheels(eye){
    if(eye){
      if(!low)return
      wheelFrustum.setFromProjectionMatrix(wheelClip.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse))
    }
    const {x,z}=wheels.position,roll=wheelRoll,steer=wheelSteer
    let submitted=0
    let i=0
    for(const ax of [-config.truck.wheelbase,-.66,.66,8.34,9.6,10.86])for(const side of [-1,1]){
      hub.position.set(ax,.552,side*1.055)
      const spin=typeof roll==='number'?roll:roll[i]
      hub.rotation.set(0,(ax< -2?hubAngle(steer,side):0)+(side<0?Math.PI:0),0,'YXZ')
      hub.updateMatrix()
      hub.matrix.premultiply(ax>2?van.matrix:cab.matrix)
      const m=hub.matrix.elements
      m[13]=.552+roadHeight(-m[12],m[14])
      i++
      if(eye){
        wheelBall.center.set(m[12],m[13],m[14])
        if(!wheelFrustum.intersectsSphere(wheelBall))continue
      }
      m[12]-=x
      m[14]-=z
      wheels.setMatrixAt(submitted,hub.matrix)
      hardware.setMatrixAt(submitted++,hub.matrix.multiply(spinMatrix.makeRotationZ(spin*side)))
    }
    wheels.instanceMatrix.needsUpdate=true
    hardware.instanceMatrix.needsUpdate=true

    wheels.count=hardware.count=submitted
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
    // At Pune a Float32 absolute X jumps by 125 mm. Keep the common
    // translation in the model-view matrix, composed in double precision.
    wheels.position.set(x,0,z)
    edge.visible=low&&!inside
    if(edge.visible)edge.position.copy(wheels.position)
    // The floor hides the wheels from the driver's eye. Rear cameras
    // still render them. Keep shadow and reflection passes on other tiers.
    wheels.layers.set(inside&&low?3:0)
    hardware.position.copy(wheels.position)
    hardware.layers.mask=wheels.layers.mask
    wheelSteer=steer;wheelRoll=roll
    if(!inside||!low)writeWheels(null)
    pool.visible=lights
    Windows.visible=!inside
    Cabin.visible=Steering.visible=true
    const knob=detail.animate(s,inside)
    hands(inside,wheelAngle,s,knob)
    for(const mask of blockers)mask.visible=inside&&low
    blockers[0].geometry=glove.geometry
    blockers[0].count=glove.count
    Steering.rotation.set(wheelAngle,0,.55,'ZXY')
    Brake.material.color.setHex(braking?0xff3830:lights?0xd62520:0x88131b)
    Reverse.material.color.setHex(s.gear<0?0xffffff:0x5e6977)
    Headlamps.material.color.setHex(lights?0xfffadb:0x71818a)
    if(inside)gauges(s,lights)
  }
  return {scene,cab,pose,writeWheels,styleRig,setTruckLow(value){low=value;hands.setLow(value)}}
}

