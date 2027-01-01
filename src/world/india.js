import * as T from '../../vendor/three.module.min.js'
import {config} from '../config.js'
import {centre,rural,local,sector,start,ghat,grade,onDirt,gravel} from './route.js'
const {food,police,rail,cycle,fine,marks}=config.india
const eligible=u=>!rural&&sector(u)!==13
const kitchens=[
  ['शिवार ढाबा','झुणका भाकरी','Zunka bhakri'],
  ['सह्याद्री ढाबा','कांदा भजी','Kanda bhaji'],
  ['माऊली ढाबा','मिसळ पाव','Misal pav']
]
const kitchen=u=>kitchens[sector(u)%kitchens.length]
const cream=0xfbf0cf,brick=0xa53320,gold=0xf7ad25,ink=0x192c35,steel=0x74787c
export function roadside(u,{base,group,box,bulbs,trunks,barriers,strip}){
  if(!eligible(u))return false
  const t=local(u),z=centre(u)
  function board(title,line,y,d,w,color,front=false){
    const c=document.createElement('canvas');c.width=768;c.height=224
    const g=c.getContext('2d')
    g.fillStyle=color;g.fillRect(0,0,768,224);g.strokeStyle='#ffdc91';g.lineWidth=6;g.strokeRect(7,7,754,210)
    // Paint the kitchen's crest into the existing sign, once per tile.
    const localFood=t===food||t===food-36
    if(localFood){
      const mark=sector(u)%kitchens.length
      g.fillStyle='#ffcf65'
      for(const x of [79,689]){
        if(mark===1){
          // Sun behind the two ridges of the pass.
          g.beginPath();g.arc(x+24,57,17,0,Math.PI*2);g.fill()
          g.beginPath();g.moveTo(x-51,111);g.lineTo(x-17,49);g.lineTo(x+6,87);g.lineTo(x+23,75);g.lineTo(x+49,111);g.fill()
        }else if(mark===0){
          g.fillRect(x-3,45,6,72)
          for(const side of [-1,1])for(let j=0;j<3;j++){
            const y=40+j*19
            g.beginPath();g.moveTo(x,y+22);g.lineTo(x+side*30,y-2);g.lineTo(x+side*24,y+17);g.fill()
          }
        }else{
          for(const i of [-1,0,1])g.fillRect(x+i*16-3,36,6,21)
          g.beginPath();g.arc(x,68,41,0,Math.PI);g.fill()
          g.fillRect(x-44,114,88,6)
        }
      }
    }
    g.textAlign='center';g.fillStyle='#fff4d7';g.font='bold 92px Arial';g.fillText(title,384,112,localFood?488:720)
    g.font='bold 54px Arial';g.fillStyle='#ffd079';g.fillText(line,384,192,725)
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
    const m=new T.Mesh(new T.PlaneGeometry(w,w*224/768),new T.MeshBasicMaterial({map,toneMapped:false}))
    if(front)m.rotation.y=Math.PI/2
    m.position.set(base-u,y,z+d);group.add(m)
  }
  if(t===food-84||t===police-140||t===rail-124||t===food-36){
    const [a,b,c]=t===food-84?['ढाबा • HOTEL','TRUCK PARKING ↗',0x135140]:t===police-140?['वाहतूक पोलीस','40 km/h   •   SPEED CHECK',0x174368]:t===rail-124?['रेल्वे फाटक','LEVEL CROSSING  120 m',0x9b301e]:[kitchen(u)[1]+' + चहा','₹६०  •  DHABA  ↗',0xa7361e]
    board(a,b,3,-6.7,4.5,c,true);box(steel,u,1.2,z-6.7,.15,2.5,.15)
  }
  if(t>=food-56&&t<food+80){
    strip(centre,u,u+4,-34,-3.99,-.017,0x887865)
    if(t%12===0)strip(centre,u,u+.14,-15,-6,.01,cream)
    if(t===food){
      const [name,dish]=kitchen(u)
      box(cream,u,1.9,z-24,19,3.8,8)
      box(brick,u,4,z-22,20,.38,13,0,0,.08)
      box(0x412215,u,1.7,z-19.9,17,2.9,.28)
      board(name,'आज खास   •   '+dish+'  +  चहा   ₹६०',4.86,-16,10,0x962613)
      box(0xb95b2d,u,1.01,z-18.9,13,1.18,1.08)
      for(let i=-8;i<=8;i+=2){
        box(i%4?cream:brick,u+i,3.42,z-15.6,2,.54,.18)
        trunks.push([0x185447,u+i,1.65,z-16,.105,3.3,.105])
        bulbs.push([0xffcb68,u+i,3.03,z-16,.24,.28,.24])
        if(i%4)continue
        box(0x8b4c27,u+i,.76,z-14,2,.12,1)
        for(const k of [-1,1]){
          box(0x754529,u+i,.45,z-14+k*.86,1.8,.14,.43)
          for(const j of [-1,1])box(ink,u+i+j*.71,.32,z-14+k*.63,.1,.68,.57)
        }
        trunks.push([steel,u+i,1.79,z-18.8,.64,.45,.64])
      }
      barriers?.add('Dhaba',u,z-20,20,14)
    }
    if(t===food+28){
      box(0xe3b47d,u,5.1,z-25,21,10.2,10)
      box(0x784535,u,10.35,z-25,22,.4,11)
      board('हॉटेल विसावा','ROOMS  •  24 HOURS',10.65,-19.2,9,0x105854)
      for(const y of [1.6,4.9,8.2]){
        box(cream,u,y-1.5,z-19.2,21,.25,2.3)
        for(let j=-8;j<=8;j+=4){
          box(ink,u+j,y,z-19.95,2.28,2.36,.19)
          bulbs.push([j===4||y===4.9?0xf5a452:0x263441,u+j,y,z-19.81,1.8,1.9,.1])
          box(cream,u+j,y,z-19.68,.08,2.2,.1)
          box(cream,u+j-1.9,y,z-18.4,.33,3.4,.33)
        }
        for(const h of [.46,.94])box(ink,u,y-1.5+h,z-18.1,21,.065,.08)
      }
      for(const j of [-6,6])trunks.push([ink,u+j,11.57,z-25,2.2,2.2,2.2])
      barriers?.add('Hotel',u,z-24,21,12)
    }
    return true
  }
  if(t===police){
    box(cream,u,1.42,z-11,5,2.84,4);box(0x243a64,u,2.94,z-11,5.5,.27,4.6)
    box(ink,u,1.67,z-8.92,3.6,1,.19);board('पोलीस','HIGHWAY PATROL',3.51,-8.7,4,0x123468)
    const a=u-7,b=z-7.5
    box(cream,a,.7,b,4.8,.81,2)
    box(0x233949,a+.24,1.39,b,3.15,.79,1.82)
    box(cream,a+.24,1.83,b,3.35,.14,1.94)
    for(const k of [-1,1]){
      box(k<0?brick:0x194381,a,.82,b+k*1.01,4.78,.19,.03)
      bulbs.push([k<0?0xff1b12:0x137aff,a,2,b+k*.34,.22,.18,.6])
      for(const j of [-1,1])box(ink,a+j*1.5,.41,b+k*.94,.81,.8,.31)
    }
    barriers?.add('Patrol',a,b,5,2)
    barriers?.add('Police post',u,z-11,5,4)
  }
  if(t===rail){
    for(const j of [-1,1]){
      box(steel,u+j*.84,.022,z,.12,.052,245)
      box(cream,u+j*10,.015,z+7.5,.49,.025,23)
      const a=u+j*8,b=z+(j<0?-3.6:18.6)
      box(ink,a,1.75,b,.32,3.5,.32)
      box(gold,a,3.43,b,.22,1.4,1.4,0,0,.785)
      box(ink,a-.16,3.44,b,.12,.19,1.35)
      box(ink,a,2.34,b,.5,.52,1.26)
    }
    for(let j=-94;j<=94;j++)if(j< -5||j>20)box(0x725445,u,0,z+j,3.4,.08,.27)
    box(cream,u+7,1.58,z-10,4,3.2,4);box(brick,u+7,3.37,z-10,5,.42,5)
    box(ink,u+7,1.94,z-7.98,3,1.08,.11)
  }
  return false
}
export function amenity(s){
  const u=-s.x,d=s.z-centre(u),t=local(u)-food
  if(!eligible(u)||d> -4.4||d< -13||t< -28||t>49)return ''
  return t<14?'Dhaba':'Hotel'
}
export function stopHere(s,run,job){
  const place=amenity(s)
  if(!place||s.speed)return 'Park by the dhaba or hotel first'
  const hotel=place==='Hotel',cost=hotel?450:60
  if(run.wallet<cost)return 'Insufficient balance'
  const before=s.fatigue||0,minutes=hotel?30:3
  run.wallet-=cost;s.fatigue=Math.max(0,before-(hotel?100:20))
  if(job.order)job.order.seconds=Math.max(0,job.order.seconds-minutes*60)
  return place+' · −₹'+cost+(hotel?' · Rested':' · '+kitchen(-s.x)[2]+' + chai')+
    ' · '+minutes+' min · Fatigue '+Math.floor(before)+'% → '+Math.floor(s.fatigue)+'%'
}
export function patrol(s,prev,run){
  const u=-s.x,at=start(u)+police
  if(!eligible(u)||-prev.x>=at||u<at||run.lastPatrol===at||s.speed*3.6<=42)return ''
  run.lastPatrol=at
  const cost=Math.min(run.wallet,fine);run.wallet-=cost
  return 'Police · Speeding · −₹'+cost
}
export function crossing(s,dt,cars){
  const u=-s.x,at=start(u)+rail,d=at-u
  if(!eligible(u)||Math.abs(d)>300){s.railTime=0;return null}
  let time=s.railTime||0
  // Do not send a train into an occupied crossing.
  if(time<1&&time+dt>=1&&(d<13.3+(config.truck.nose||0)&&d> -21||cars.some(c=>Math.abs(c.u-at)<c.a+8)))time=.999
  else if(time<6&&time+dt>=6&&(d<8&&d> -16||cars.some(c=>Math.abs(c.u-at)<c.a+4)))time=5.99
  else time=(time+dt)%cycle
  s.railTime=time
  return {at,d,time,red:time<23}
}
export function railwayStop(s,cross){
  if(!cross?.red||s.gear<0)return s.railBrake=false
  const gap=cross.d-15.3-(config.truck.nose||0)
  // Hold one pneumatic application until the gate opens.
  if(gap>=-2&&gap<=1.6+s.speed*s.speed/4.2)s.railBrake=true
  return !!s.railBrake
}
export function guidance28(s){
  const u=-s.x,t=local(u)
  if(s.laneBusy)return 'Lane occupied · Check mirrors'
  if(ghat(u))return (s.ghatLine!=null?'Ghat assist · ':'Ghat · ')+(grade(u)>0?'Climb ':'Descent ')+Math.abs(grade(u)*100).toFixed(1)+'% · 40 km/h'
  if(!eligible(u))return ''
  const place=amenity(s)
  if(place)return place+' · '+(s.speed?'Stop':'Press O')+' · '+(place==='Hotel'?'₹450 · 30 min':kitchen(u)[2]+' · ₹60 · 3 min')
  if(t>food-175&&t<food+65)return 'Dhaba & hotel · Right shoulder ↗'
  if(t>police-140&&t<police+5)return 'Police speed check · 40 km/h'
  if(t>rail-200&&t<rail-7)return (s.railTime||0)<23?'Railway · Red · Brake assist':'Crossing open'
  return ''
}


export function movingDetails(scene){
  const cube=new T.BoxGeometry(),o=new T.Object3D(),color=new T.Color()
  function batch(n,name,lit=false){
    const m=new T.InstancedMesh(cube,lit?new T.MeshBasicMaterial():new T.MeshLambertMaterial(),n)
    m.name=name;m.count=0;m.frustumCulled=false;m.visible=false;scene.add(m)
    return m
  }
  const train=batch(340,'Deccan passenger'),arms=batch(42,'Crossing arms'),lights=batch(4,'Crossing lamps',true)
  const tracks=batch(marks,'Mud imprints')
  function add(m,c,x,y,z,w,h,d,roll=0,yaw=0){
    o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(roll,yaw,0,'YXZ');o.updateMatrix()
    m.setMatrixAt(m.count,o.matrix);m.setColorAt(m.count++,color.setHex(c))
  }
  function commit(m){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}
  for(let i=0;i<7;i++){
    const a=-i*15,c=i?0xad3026:0xe3c087
    add(train,c,0,2.1,a,3.14,2.94,14.62)
    add(train,steel,0,3.64,a,3.22,.26,14.4)
    add(train,ink,0,.59,a,2.68,.61,13.7)
    for(const k of [-1,1]){
      add(train,cream,k*1.58,1.46,a,.05,.32,14.6)
      for(let j=-5;j<=5;j++)add(train,i?0x293b4e:0x424544,k*1.58,2.55,a+j*1.11,.064,i?1:1.25,i?.88:.6)
      for(const j of [-1,1]){
        add(train,ink,k*1.22,.49,a+j*4.76,.56,.95,2.9)
        add(train,0x284e6b,k*1.59,2.05,a+j*6.41,.07,2.45,.94)
      }
    }
  }
  add(train,ink,0,2.65,7.37,2.64,.97,.19)
  for(const k of [-1,1])add(train,0xffeeaa,k*.91,1.34,7.4,.41,.35,.2)
  commit(train)
  let head=0,lastX=Infinity,lastZ=0,lastDistance=0
  return (s,seconds)=>{
    const u=-s.x,at=start(u)+rail,time=s.railTime||0,near=eligible(u)&&Math.abs(at-u)<285
    train.visible=near&&time>=6&&time<22
    lights.visible=arms.visible=near
    if(near){
      const z=centre(at),angle=1.47*(1-T.MathUtils.smoothstep(time,1,4)+T.MathUtils.smoothstep(time,20,23))
      train.position.set(-at,0,z-60+(time-6)*16)
      lights.count=arms.count=0
      for(const k of [-1,1]){
        const x=-at-8*k,b=z+(k<0?-3.6:18.6)
        for(let j=0;j<18;j++){
          const l=.61*(j+.5)
          add(arms,j%2?cream:brick,x,1.13+l*Math.sin(angle),b-k*l*Math.cos(angle),.18,.19,.62,k*angle)
        }
        for(const j of [-1,1])add(lights,time>=23?0x42ef85:Math.sin(seconds*9)*j>0?0xff1906:0x640700,x-.32,2.34,b+j*.33,.3,.34,.34)
      }
      commit(arms);commit(lights)
    }
    const mud=onDirt(u,s.z)||gravel(u)
    if(s.distance<lastDistance||Math.abs(s.x-lastX)>180||s.distance===0&&tracks.count){head=tracks.count=0;lastX=s.x;lastZ=s.z}
    lastDistance=s.distance
    tracks.visible=tracks.count>0
    if(Math.hypot(lastX-s.x,lastZ-s.z)<.37)return
    lastX=s.x;lastZ=s.z
    if(!mud)return
    let count=tracks.count
    for(const ax of s.parked?[0]:[0,9.6]){
      const a=ax?s.tail:s.yaw
      for(const k of [-1,1]){
        const x=s.x+ax*Math.cos(a)+k*1.055*Math.sin(a),z=s.z-ax*Math.sin(a)+k*1.055*Math.cos(a)
        if(!onDirt(-x,z)&&!gravel(-x))continue
        for(const j of [-1,1]){
          tracks.count=head
          add(tracks,ax?0x533321:0x70442c,x+j*.085*Math.sin(a),.028,z+j*.085*Math.cos(a),.35,.014,.19,0,a+j*.32)
          head=(head+1)%marks;count=Math.min(marks,count+1)
        }
      }
    }
    tracks.count=count
    if(count){tracks.visible=true;commit(tracks)}
  }
}
