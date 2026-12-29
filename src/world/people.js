import * as T from '../../vendor/three.module.min.js'
import {config} from '../config.js'
import {centre,branch,dirtPath,local,sector,rural,tangent} from './route.js'

const shirts=[0x227b84,0xf4ead6,0xb64134,0x748fc7,0x99385e,0xec9a35,0x345c49]
const pants=[0x27394d,0x795e44,0xe1d7bb,0x363138]
const skins=[0x975432,0xc18255,0x784126,0xb56a40]
const {limit,range,detail}=config.pedestrians
const dark=0x241d20
// One pooled mesh, with world coordinates rebased before conversion to float32.
export function pedestrians(scene){
  const shape=new T.LatheGeometry([
    new T.Vector2(0,-.5),new T.Vector2(.43,-.37),new T.Vector2(.5,.29),new T.Vector2(0,.5)
  ],7)
  const mesh=new T.InstancedMesh(shape,new T.MeshLambertMaterial(),limit*38)
  mesh.name='Pedestrians'
  mesh.frustumCulled=false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.count=0
  scene.add(mesh)
  const root=new T.Object3D(),part=new T.Object3D(),ink=new T.Color()
  const palette=new Map()
  let origin=0,sideZ=0,time=0,count=0,night=false
  function piece(hex,x,y,z,w,h,d,tilt=0){
    part.position.set(x,y,z)
    part.rotation.z=tilt
    part.scale.set(w,h,d)
    part.updateMatrix()
    mesh.setMatrixAt(mesh.count,part.matrix.premultiply(root.matrix))
    if(!palette.has(hex))palette.set(hex,ink.setHex(hex).clone())
    mesh.setColorAt(mesh.count++,palette.get(hex))
  }
  // Each walk is confined to the roadside verge. The eased turn also
  // changes stride length, so feet slow down with the walker's body.
  function walker(fn,station,offset,seed,ground=0,idle=false){
    if(count>=limit||Math.abs(station-origin)>range+7||night&&seed%3===1)return
    const phase=seed*2.395+time*(.19+.015*(seed%6))
    const travel=idle?0:5.1*Math.sin(phase)
    const u=station+travel
    const z=fn(u)+offset,dx=u-origin,dz=z-sideZ
    const dist=dx*dx+dz*dz
    if(dist>range*range)return
    count++
    const close=dist<detail*detail,turn=Math.cos(phase)
    const dir=turn>0?1:-1
    const gait=travel*4.85*dir
    const weight=idle?0:Math.min(1,Math.abs(turn)*2.4)
    const stride=Math.sin(gait)*weight
    const breath=Math.sin(time*2.72+seed)
    const glance=Math.sin(time*.87+seed*4)*Math.sin(time*1.29+seed)
    const bob=.023*stride*stride+.005*breath
    const sway=idle?.028*Math.sin(time*.95+seed):.023*stride
    const a=tangent(fn,u)
    root.position.set(-dx,ground,dz)
    root.rotation.x=sway
    root.rotation.y=a+(idle?-Math.sign(offset)*Math.PI/2:Math.PI*.5*(1-Math.max(-1,Math.min(1,turn*6))))
    root.scale.set(.96+(seed%5)*.029,.93+(seed%6)*.025,.87+(seed%7)*.042)
    root.updateMatrix()
    const skin=skins[seed%skins.length],shirt=seed===99?0xba995f:shirts[seed%shirts.length],leg=seed===99?0x947346:pants[(seed*3)%4]
    const scarf=seed%4===0
    piece(0x63533f,0,.022,0,.85,.035,.48)
    piece(shirt,0,1.16+bob,0,.325,.73,.51,.048+.02*stride)
    piece(scarf?shirt:leg,0,.91+bob,0,.315,.33,.425)
    piece(skin,-.036,1.614+bob,.023*glance,.233,.337,.241)
    piece(dark,-.018,1.706+bob,.023*glance,.248,.177,.258)
    if(seed===99){piece(0xad8d53,-.028,1.79+bob,0,.32,.12,.3);piece(dark,0,.94,0,.34,.08,.47)}
    if(close){
      piece(skin,-.025,1.465+bob,0,.15,.214,.161)
      piece(skin,-.143,1.608+bob,.061*glance,.055,.077,.057)
      for(const side of [-1,1]){
        piece(dark,-.137,1.64+bob,.048*side+.055*glance,.014,.02,.024)
        piece(skin,-.012,1.606+bob,.118*side+.023*glance,.045,.077,.032)
      }
      if(seed%5===1)piece(dark,.087,1.575+bob,.02*glance,.136,.266,.218)
      if(seed%4===2)piece(0x534239,.086,1.13+bob,-.26,.21,.38,.114)
      piece(shirt,-.019,1.407+bob,0,.265,.15,.373)
      if(seed%3===0)piece(0xfff3dd,-.026,1.76+bob,0,.278,.134,.26)
      if(scarf){
        piece(0xf3b63d,0,1.415+bob,0,.357,.163,.525)
        piece(0xeba12e,-.141,1.204+bob,.105,.095,.463,.128)
      }
      if(idle&&seed%2===0)piece(0x95673b,.172,1.16+bob,0,.204,.48,.4)
    }
    for(const sign of [-1,1]){
      const swing=sign*stride
      const raised=Math.max(0,sign*Math.cos(gait))*weight
      const hip=.91+bob,foot=.09+raised*.108
      const ankle=.255*swing
      const forward=.043+.131*raised
      const knee=ankle*.5-forward
      const legZ=sign*.105
      if(close){
        const mid=(hip+foot)*.5
        piece(leg,knee*.5,(hip+mid)/2,legZ,.182,.523,.195,Math.atan2(knee,hip-mid))
        piece(leg,(knee+ankle)*.5,(mid+foot)/2,legZ,.136,.503,.155,Math.atan2(ankle-knee,mid-foot))
        piece(dark,ankle-.046,foot-.018,legZ,.257,.14,.158)
      }else piece(leg,ankle*.5,.477+bob,legZ,.184,1.04,.184,Math.atan2(ankle,.85))
      const wave=idle&&sign===1?.5+.5*Math.sin(time*1.65+seed):0
      const elbow=-swing*.14+.035-.161*wave
      const hand=-swing*.24-.056-.298*wave
      const shoulder=sign*(.246+.024*wave)
      piece(shirt,elbow*.5,1.278+bob,shoulder,.16,.398,.164,Math.atan2(elbow,.31))
      piece(skin,(elbow+hand)*.5, .996+bob+.144*wave,shoulder,.114,.388,.124,Math.atan2(hand-elbow,.30-.32*wave))
      if(close)piece(skin,hand,.828+bob+.32*wave,shoulder,.096,.162,.105)
    }
  }
  return (u,z,seconds,period)=>{
    origin=u;sideZ=z;time=seconds;night=period==='Night'
    mesh.position.set(-u,0,z)
    mesh.count=0;count=0
    const t=local(u),base=u-t
    if(rural){
      const first=Math.floor((u-170)/600)*600
      for(let v=first;v<u+180;v+=600){
        for(let j=0;j<6;j++)walker(centre,v-51+j*23,j%2?-3.5:7.05,17+j)
      }
    }else{
      const area=sector(u)
      if(area===config.route.cities.length-1){
        config.vidarbha.villages.forEach(([a,b],i)=>{
          if(t<a-range||t>b+range)return
          for(let j=0;a+14+j*23<b-5;j++){
            const p=base+a+14+j*23,k=10+i*17+j
            walker(i===2?dirtPath:centre,p,-6.55,k,0,j%4===2)
            if(i===2)walker(dirtPath,p+5,4.95,k+21,0,j%3===2)
            walker(centre,p+3,21.05,k+11,0,j%3===1)
          }
        })
      }
      if(area!==13){
        const {food,police}=config.india
        walker(centre,base+police,-5.2,99,0,true)
        for(let j=0;j<4;j++)walker(centre,base+food-6+j*4,-12,21+j,0,true)
        walker(centre,base+food+26,-16,33)
      }
      if(area===0&&t<1140){
        for(const [p,d] of [[13,-8.47],[24,-8.48],[38,-8.68],[52,-8.37],[92,-8.21],[101,-8.39],[113,-8.26],
          [17,24.26],[36,24.33],[58,24.14],[91,24.25],[116,24.3]]){
          walker(centre,base+p,d,p,.155,p>80||p===24)
        }
        for(let j=0;j<18;j++)walker(centre,base+589+j*25,j%2?-8.55:24.2,61+j,.155,j%4===0)
      }else if(t<112){
        for(let j=0;j<4;j++)walker(centre,base+17+j*21,-6.3,41+j)
      }
      if(area<config.route.bypasses.length){
        const [a,b]=config.route.bypasses[area]
        if(t>a&&t<b)for(let j=0;j<5;j++)
          walker(dirtPath,base+a+365+j*17,-6.2,area*11+j+15,0,j%2===0)
      }
      if(t>180&&t<490){
        walker(branch,base+294,-10,47,0,true)
        for(let j=0;j<6;j++)walker(branch,base+294+j*16,-20,52+j,0,j%2===1)
      }
    }
    mesh.visible=count>0
    if(count){
      mesh.instanceMatrix.needsUpdate=true
      mesh.instanceColor.needsUpdate=true
    }
    return count
  }
}
