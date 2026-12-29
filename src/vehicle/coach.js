import * as T from '../../vendor/three.module.min.js'
import {mergeGeometries} from '../../vendor/BufferGeometryUtils.js'
import {config} from '../config.js'

// One vertex-coloured batch for each rigid assembly. Cab local forward is -X.
function batch(parent,name,metalness=.18){
  const pieces=[]
  function add(g,c,x,y,z,rx=0,ry=0,rz=0){
    g=g.index?g.toNonIndexed():g
    g.deleteAttribute('uv')
    g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z)
    const col=new T.Color(c),a=new Float32Array(g.attributes.position.count*3)
    for(let j=0;j<a.length;j+=3)col.toArray(a,j)
    g.setAttribute('color',new T.BufferAttribute(a,3))
    pieces.push(g)
  }
  function box(c,x,y,z,l,h,w,r=0,rz=0,rx=0){
    const n=r?5:1,g=new T.BoxGeometry(l,h,w,n,n,n)
    if(r){
      r=Math.min(r,l*.49,h*.49,w*.49)
      const hi=new T.Vector3(l/2-r,h/2-r,w/2-r),lo=hi.clone().negate(),p=new T.Vector3(),q=p.clone()
      for(let i=0;i<g.attributes.position.count;i++){
        p.fromBufferAttribute(g.attributes.position,i)
        q.copy(p).clamp(lo,hi)
        p.sub(q).normalize()
        g.attributes.normal.setXYZ(i,p.x,p.y,p.z)
        q.addScaledVector(p,r)
        g.attributes.position.setXYZ(i,q.x,q.y,q.z)
      }
    }
    add(g,c,x,y,z,rx,0,rz)
  }
  function tube(c,x,y,z,r,h,rx=0,rz=0){add(new T.CylinderGeometry(r,r,h,20),c,x,y,z,rx,0,rz)}
  function oval(c,x,y,z,l,h,w){add(new T.SphereGeometry(1,16,12).scale(l,h,w),c,x,y,z)}
  function done(){
    const mesh=new T.Mesh(mergeGeometries(pieces),new T.MeshStandardMaterial({vertexColors:true,metalness,roughness:.52}))
    mesh.name=name;parent.add(mesh)
    return mesh
  }
  return {box,add,oval,tube,done}
}
const steel=0xb6bec7,black=0x171d23,cloth=0x334453,half=Math.PI/2
export function coach(cab,van,glass,wheels){
  glass.material.transparent=true;glass.material.opacity=.29;glass.material.depthWrite=false
  const frames=config.rigs.map((spec,i)=>{
    const {box,tube,add,done}=batch(cab,spec.name,.37)
    const color=spec.paint,hood=spec.nose||0,front=-5.18-hood,aero=i===4,ev=i===6
    const top=ev?4.34:aero?4.16:4.07
    box(color,-3.54,top-.26,0,2.48,.55,2.49,.24)
    for(let k=-2;k<=2;k++)box(0xffb039,-4.76,top-.21,k*.42,.058,.064,.14,.02)
    if(hood){
      box(color,-5.05-hood*.5,1.55,0,hood+.4,1.36,aero?1.85:1.47,aero?.38:.12,aero?.19:.04)
      box(black,front,1.49,0,.17,aero?1.03:1.47,1.38,.08)
      for(let n=-6;n<=6;n++)box(i===5?0x70757a:steel,front-.102,1.49,n*.093,.07,aero?.92:1.32,.035)
      box(steel,front-.13,.53,0,.27,.34,2.54,.08)
      for(const side of [-1,1]){
        const z=side*1.036
        add(new T.TorusGeometry(.65,.096,8,26,Math.PI).scale(1,1,2.72),color,-spec.wheelbase,.55,z)
        box(color,front+.39,1.13,z,.96,.75,.53,.18,aero?.15:0)
        box(black,front-.08,1.1,z,.11,.33,.49,.05)
        box(0xe4f5ff,front-.15,1.12,z,.04,aero?.092:.205,.37,.018)
        if(aero)box(color,-1.82,.77,z,1.57,.88,.49,.19)
      }
    }else{
      box(black,-5.217,1.32,0,.09,1.26,1.66,.042)
      for(let j=0;j<7;j++)box(ev?0x283640:steel,-5.27,.8+.16*j,0,.035,.042,1.58)
      if(ev){
        box(color,-5.29,1.5,0,.19,1.57,2.44,.09,.12)
        box(0xc1ffff,-5.42,1.23,0,.04,.055,2.28)
        box(color,-4.51,3.74,0,1.15,.58,2.5,.22,.39)
      }else{
        for(const side of [-1,1])tube(steel,-5.32,1.11,.64*side,.047,1.19)
        for(const y of [.64,1.06])tube(steel,-5.36,y,0,.052,2.12,half)
      }
    }
    for(const side of [-1,1]){
      const z=side*1.13
      if(!ev){
        const h=i===5?3.16:2.95
        tube(steel,-2.25,1.18+h*.5,z,.088,h)
        tube(black,-2.25,1.185+h,z,.076,.012)
        tube(0x69737e,-2.25,2,z,.13,1.21)
        for(const y of [1.46,2.55,3.43])tube(steel,-2.25,y,z,.145,.045)
      }
      if(!aero&&!ev){
        tube(steel,-1.8,.78,z*.89,.32,1.12,0,half)
        for(const x of [-2.18,-1.46])tube(black,x,.78,z*.89,.33,.043,0,half)
      }
    }
    tube(black,0,1.21,0,.49,.105)
    box(steel,0,1.25,0,.31,.038,.28)
    return done()
  })
  const tread=batch(cab,'Traction bands')
  for(let j=0;j<36;j++){
    const a=j*Math.PI/18
    tread.box(0x252629,.549*Math.cos(a),.549*Math.sin(a),0,.012,.074,.347,0,a)
  }
  tread.add(new T.TorusGeometry(.458,.014,6,48),0x333538,0,0,.182)
  const tyre=tread.done();cab.remove(tyre)
  const rubber=new T.InstancedMesh(tyre.geometry,tyre.material,12)
  rubber.instanceMatrix=wheels.instanceMatrix;rubber.frustumCulled=false;cab.parent.add(rubber)
  const seat=batch(cab,'Quilted sleeper')
  for(const z of [-.57,.57]){
    seat.box(cloth,-3.49,2.09,z,.57,.18,.51,.087)
    seat.box(cloth,-3.22,2.49,z,.18,.85,.52,.088,-.1)
    seat.box(black,-3.17,3,z,.18,.24,.38,.08)
    for(let j=0;j<6;j++)seat.box(0x4f5e70,-3.324,2.27+j*.094,z,.036,.073,.4,.017,-.1)
  }
  seat.box(0x233345,-2.84,2.27,0,.6,.21,2.22,.08)
  seat.box(0xb9c8c7,-2.85,2.41,-.79,.46,.14,.52,.069)
  for(let j=0;j<3;j++)seat.box(black,-4.14,1.975,.34+j*.2,.052,.195,.11,.016,-.32)
  const upholstery=seat.done()
  const lever=batch(cab,'Shift lever')
  lever.tube(steel,0,.148,0,.011,.296)
  lever.tube(black,0,.058,0,.034,.113)
  for(let j=0;j<5;j++)lever.tube(0x303941,0,.012+j*.019,0,.056-j*.005,.012)
  lever.oval(black,0,.304,0,.032,.047,.032)
  lever.tube(steel,0,.279,0,.03,.008)
  lever.tube(0xc3c9c9,0,.345,0,.017,.003)
  const stick=lever.done()
  stick.position.set(-3.975,2.075,-.012)
  const grip=new T.Vector3()
  const smooth=T.MathUtils.smoothstep
  const gate=g=>g<0?-.16:(Math.floor((g-1)/2)-1.5)*.081
  const row=g=>g%2===1?.15:-.15
  const person=batch(cab,'Seated driver')
  person.oval(0x253c50,-3.44,2.49,.57,.164,.37,.26)
  person.tube(0x955635,-3.47,2.81,.57,.087,.17)
  person.oval(0xb07450,-3.509,2.953,.57,.139,.18,.129)
  person.oval(0x2a201f,-3.483,3.045,.57,.15,.116,.14)
  person.oval(0xb07450,-3.648,2.94,.57,.034,.039,.022)
  for(const side of [-1,1]){
    person.oval(black,-3.638,2.984,.57+.05*side,.014,.01,.017)
    person.oval(0xa46d4b,-3.48,2.945,.57+.124*side,.031,.042,.021)
    person.oval(0x26394a,-3.464,2.49,.57+side*.275,.116,.224,.102)
    person.oval(0x1a2028,-3.658,2.216,.57+side*.14,.31,.095,.11)
  }
  const driver=person.done()
  const fan=batch(cab,'Dash fan')
  for(let j=0;j<5;j++){
    const a=j*2*Math.PI/5
    fan.box(0x627483,0,.054*Math.cos(a),.054*Math.sin(a),.015,.094,.031,.006,0,a)
  }
  fan.tube(black,0,0,0,.027,.04,0,half)
  const blades=fan.done();blades.position.set(-4.335,2.59,-.39)
  const cage=batch(cab,'Fan housing')
  cage.add(new T.TorusGeometry(.115,.009,6,32),steel,-4.335,2.59,-.39,0,half)
  cage.box(black,-4.335,2.449,-.39,.045,.088,.044)
  cage.done()
  const legs=batch(van,'Landing gear')
  for(const side of [-1,1]){
    legs.box(steel,2.45,-.52,side*.91,.15,1,.15)
    legs.box(black,2.45,-1.035,side*.91,.33,.066,.31)
  }
  const struts=legs.done();struts.position.y=1.08
  const cold=batch(van,'Reefer')
  cold.box(0xe2e7ec,-1.337,3.06,0,.25,1.35,1.78,.112)
  for(let i=0;i<7;i++)cold.box(black,-1.472,2.81+i*.083,0,.04,.041,1.32)
  const chiller=cold.done()
  const blink=[-1,1].map(side=>{
    const lamp=new T.Mesh(new T.BoxGeometry(.07,.089,.265),new T.MeshBasicMaterial({color:0xffac18,toneMapped:false}))
    lamp.position.set(-5.3,1.01,side*1.044)
    cab.add(lamp)
    return lamp
  })
  const origin=glass.position.clone()
  return {select(i){
    blink.forEach(l=>l.position.x=(i===6?-5.46:-5.38)-config.rigs[i].nose)
    upholstery.material.color.setHex([0xfffafa,0xcbe8ff,0xf0f3ff,0xffc0a1,0xacdaff,0xffdb97,0xbcffe9][i])
    frames.forEach((m,j)=>m.visible=i===j)
    glass.rotation.z=i===6?-.048:0
    glass.position.copy(origin)
    if(i===6){glass.position.x-=.13;glass.position.y-=.213}
  },animate(s,inside){
    blink[0].visible=!!s.flash&&s.signal<0;blink[1].visible=!!s.flash&&s.signal>0
    chiller.visible=!!s.cold
    struts.scale.y=s.parked?1:.45
    driver.visible=!inside
    rubber.visible=!inside;rubber.instanceMatrix=wheels.instanceMatrix
    blades.rotation.x=s.fanAngle||0
    const t=s.shift>0?1-s.shift/(s.shiftDuration||config.truck.shiftTime):1
    const from=s.fromGear||s.gear
    // Travel through neutral before crossing the gate.
    stick.rotation.set(T.MathUtils.lerp(gate(from),gate(s.gear),smooth(t,.445,.555)),0,
      row(from)*(1-smooth(t,.32,.45))+row(s.gear)*smooth(t,.55,.68))
    stick.updateMatrix()
    return grip.set(0,.304,0).applyMatrix4(stick.matrix)
  }}
}
