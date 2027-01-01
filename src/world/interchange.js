import {lightPost} from './avenue.js'
import {centre,local,city,next,tangent} from './route.js'
import {mountainAt,spur,widening,pavement,yardNames} from './network.js'
const line=0xf2ede2
const outer=u=>centre(u)-widening(u),opposite=u=>centre(u)+widening(u)
const leftEdge=u=>outer(u)-4.15,rightEdge=u=>opposite(u)+19.15
export function junction(u,r,site){
  const {base,group,box,bulbs,trunks,hills,bushes,strip,barriers,sign,rail,rand}=site
  const t=local(u),a=t-r.from,b=r.to-t,z=centre(u),road=spur(u),w=widening(u)
  const open=Math.min(a,b)<180
  const mud=pavement(u)==='mud',rough=pavement(u)==='rough'
  const signAt=(v,d,title,sub)=>{
    const board=sign(title,sub,sub.includes("↗")||sub.includes("120 m"))
    board.rotation.y=Math.PI/2;board.position.set(base-v,3.36,d);group.add(board)
    box(0x727979,v,1.2,d,.19,2.5,.19);barriers?.add('Sign post',v,d,.25,.25)
  }
  // Extra lane flares on the outsides, retaining the median and through lanes.
  if(r.express){
    strip(outer,u,u+4,-4,.05,-.014,0x4d5359)
    strip(opposite,u,u+4,14.95,19,-.014,0x4d5359)
    if(!open)strip(outer,u,u+4,-2.08,-1.92,.003,line)
    strip(opposite,u,u+4,16.92,17.08,.003,line)
  }
  rail(centre,u,7.5);rail(rightEdge,u,0)
  if(!open&&z-road>w+9)rail(leftEdge,u,0)
  if(r.express&&a===440){
    const board=sign('समृद्धी महामार्ग','Samruddhi Mahamarg',false)
    board.rotation.y=Math.PI/2;board.scale.setScalar(1.6)
    board.position.set(base-u,7.84,z+1.2);group.add(board)
    for(const v of [-8.7,7.5]){
      box(0x88939b,u,4.15,z+v,.29,8.3,.29)
      barriers?.add('Gantry',u,z+v,.33,.33)
    }
    box(0x77838b,u+.38,8.12,z-.6,.34,.38,16.45)
  }
  if(r.town){
    if(a===12||a===620)signAt(u,a===12?z+7.5:road-6,r.marathi,r.closed?'DIVERSION ↗':r.town+' ↗')
    if(a>=1496&&a<1904&&a%40===0){
      const v=road-13-rand()*4,theta=tangent(spur,u)
      const h=3+rand()*1.4
      box(a%80?0xc48b57:0xe5cc98,u,h*.5,v,12,h,7,theta)
      for(const s of [-1,1]){
        box(0x954f38,u,h+.49,v+s*1.86,13.1,.18,4.04,theta,0,s*.29)
        box(0x41656c,u+s*3,h*.51,v+3.6+s*3*Math.tan(theta),1.42,1.35,.22,theta)
      }
      box(0x5b3b2d,u,1.2,v+3.61,1.4,2.4,.21,theta)
      barriers?.add('Village house',u,v,12,7,theta)
    }
    if(r.closed&&a>=488&&b>=488){
      if(a%24===0){
        trunks.push([0xe16d20,u,.39,z+5.63,.44,.8,.44],[0xffffff,u,.52,z+5.63,.36,.17,.36])
        box(0x494746,u,.062,z+5.63,.6,.12,.6)
      }
      if(a===488||b===488){
        for(let k=-3;k<=6;k++)box(k%2?0xef7821:0xefe7d3,u,.67,z+k,.7,1.33,.99)
        barriers?.add('Roadworks',u,z+1.5,.74,10)
      }
      if(a===536){
        box(0xe4a22d,u,1.18,z,4.65,1.4,2.38)
        box(0x314553,u+1,2.51,z,2.14,1.5,2)
        for(const k of [-1,1])box(0x343635,u+k*1.64,.6,z,1.3,1.18,2.56)
        barriers?.add('Road roller',u,z,5,2.6)
      }
    }
  }
  if(!r.town&&(a===4||a===220||b===360)){
    const title=b===360?'सावधान':a===4?'औद्योगिक मार्ग':r.express?'समृद्धी महामार्ग':'राज्य मार्ग'
    signAt(u,z+7.5,title,b===360?'MERGE  360 m':a===4?yardNames[r.kind]+' ↗':city(next(u))+' ↑')
  }
  if(t%1000===0)signAt(u,z-w-5.6,city(next(u)),Math.round((next(u)-u)/1000)+' km')
  if(a===460||b===460)lightPost(u,z-w-5.2,site,'single')
  if(a===1260){
    // Grade-separated crossroad above the mainline and the freight spur.
    const far=road-18,near=z+36,mid=(near+far)/2
    box(0x888984,u,7,mid,10,.85,near-far)
    box(0x494c4c,u,7.48,mid,10,.12,near-far)
    for(const d of [far+2,road+12,z+7.5,near-2]){
      box(0x9f9a8d,u,3.26,d,6,6.62,.9)
      barriers?.add('Pier',u,d,6,.9)
    }
    for(const side of [-1,1]){
      box(0xaba99f,u+side*4.8,7.81,mid,.44,.59,near-far)
      box(0x7d8589,u+side*4.8,8.4,mid,.14,.12,near-far)
      box(0x535655,u+side*3.5,6.18,mid,.55,.81,near-far)
      for(let x=far+.3;x<near;x+=3.4)box(0x868884,u+side*4.8,8.23,x,.126,.43,.14)
      for(const d of [far+3,near-3])box(0x6c7379,u+side*3.22,3.37,d,.19,6.76,.19)
    }
    for(const d of [far,near])box(0x817869,u,3.5,d,11,7,5)
  }
  // Stepped field margins and shelter belts share the road tile's batches.
  const separated=z-road>46
  const field=(d,width,key)=>{
    const x=u+2,theta=tangent(spur,x)
    const dry=[0xa1814c,0xa78a59,0x879047,0xc19753],lush=[0x527532,0x8d9b40,0x637f37,0x9b8844]
    const crop=(r.dry?dry:lush)[(Math.floor(a/104)+r.phase+key)%4]
    strip(spur,u,u+4,d-width*.5,d+width*.5,-.026,crop,0,true)
    if(a%104===0)box(0x665334,u,.12,road+d,.62,.31,width,theta)
    if(a%12===0&&rand()>.52){
      const v=road+d-width*.4+rand()*2.5
      const height=(r.dry?3.8:5.4)+rand()*4
      trunks.push([0x6d513a,u,height*.32,v,.46,height*.66,.46])
      for(const sign of [-1,1])trunks.push([0x71533b,u,height*.5,v+sign*.102*height,.16,height*.36,.17,0,0,sign*.68])
      const tone=r.dry?0x7e8e49:0x476939
      hills.push([tone,u,height*.8,v,height*.98,height*.72,height*.92,u])
      hills.push([r.dry?0x8b9144:0x587436,u+height*.31,height*.7,v-.8,height*.57,height*.61,height*.65,u])
      bushes.push([0x484726,u,.083,v,height*.93,.1,height*.77])
    }
    if(a%8===0&&rand()>.29)bushes.push([r.dry?0x8b7a3b:0x58713b,x,.24,spur(x)+d+width*.49,3+rand()*4,.5+rand(),1.9])
  }
  if(separated&&a>480&&b>480){
    if(!mountainAt(u))field(17,19,1)
    if(!mountainAt(u)&&Math.abs(a%2400-1440)>120)field(-24,22,2)
    if(!r.town&&a%520===240&&!mountainAt(u)&&Math.abs(a%2400-1440)>155&&Math.abs(a-1260)>80){
      const yaw=tangent(spur,u),d=road-16
      box(0xe5c399,u,1.64,d,10,3.32,6,yaw)
      box(0x963d25,u,3.4,d,11,.32,7,yaw)
      box(0x584534,u,1.14,d+3.02,1.4,2.3,.17,yaw)
      box(0x293d43,u+3,1.69,d+3.08+3*Math.tan(yaw),1.3,1.25,.17,yaw)
      barriers?.add('Farmhouse',u,d,10,6,yaw)
    }
  }
  if(separated&&rand()<.32+.24*Math.sin(a*.046)){
    const h=1+rand()*1.3
    bushes.push([r.dry?0x9b884d:0x5a7234,u+rand()*3,h*.33,z-w-9.3+rand()*3,2+rand()*4,h,2.5])
  }
  for(let k=0;k<3;k++){
    const d=35+k*19
    const row=(Math.floor((a+52*k)/148)+r.phase+k)%3
    strip(centre,u,u+4,d,d+18.5,-.023,(r.dry?[0xbd9b65,0x9a8447,0x8f8d4d]:[0x7d9438,0x638046,0xa69c46])[row],0,true)
  }
  if(a%16===0&&rand()<.58){
    const h=r.dry?4.6:8.4,d=z+w+28+3*Math.cos(u*.023)
    trunks.push([0x624b36,u,h*.32,d,.38,h*.65,.38])
    hills.push([r.dry?0x798044:0x396838,u,h*.79,d,h,h*.72,h*.82,u])

  }
  if(!mountainAt(u)&&a%48===0&&z-road>36&&Math.abs(a%2400-1440)>76){
    const pole=road-8.5
    box(0x868073,u,4.2,pole,.24,8.4,.24)
    box(0x515356,u,7.84,pole,.24,.16,3.1)
    barriers?.add('Power pole',u,pole,.3,.3)
    if(!mountainAt(u+48)&&b>704&&a>=660&&Math.abs((a+48)%2400-1440)>76){
      const dz=spur(u+48)-road
      for(const n of [-1,1])box(0x393c39,u+24,7.96,pole+dz/2+n,Math.hypot(48,dz),.045,.045,Math.atan2(dz,48))
    }
  }
  // Paint the split below the trunk pavement, then lift markings only once clear.
  if(mud||rough){
    for(const d of [-4.36,3.4])strip(spur,u,u+4,d,d+.96,-.034,0x9b764b)
    site.broken(u,mud)
  }else{
    strip(spur,u,u+4,-4.36,4.36,-.033,0x9a825f)
    strip(spur,u,u+4,-3.4,3.4,-.019,0x55595b)
  }
  if(z-road<6+w)return
  if(!mud){
    for(const d of [-3.2,3.2])strip(spur,u,u+4,d-.07,d+.07,-.009,line)
    if(!rough&&a%12===0)strip(spur,u,u+3,-.065,.065,-.009,line)
  }
  if(mountainAt(u)){
    strip(spur,u,u+4,-20,-4.35,-.034,0x716049,-1)
    strip(spur,u,u+4,4.35,19,-.034,0x66703c,1)
    rail(spur,u,-3.92);rail(spur,u,3.92)
    return
  }
  if(r.town||a<820||b<820)return
  const p=a%2400
  if(p>=1376&&p<1504)strip(spur,u,u+4,-27,-3.3,-.024,0x827c71)
  if(p===1320)signAt(u,road-6,r.kind==='farm'?'शेतकरी संघ':r.kind==='mill'?'सूत गिरणी':'दगड खाण',yardNames[r.kind]+' 120 m')
  if(p===1400||p===1480)lightPost(u,road-13,site,'yard')
  if(p===1440){
    const angle=tangent(spur,u),coat=r.kind==='quarry'?0xaa7854:r.kind==='farm'?0x728452:0x667b90
    box(0xd6be98,u,3.6,road-26,34,7.2,13,angle)
    box(coat,u,7.3,road-26,36,.46,14,angle)
    for(const dx of [-10,0,10]){
      const d=road-19.35+dx*Math.tan(angle)
      box(0x3e4445,u+dx,2.55,d,6,5.1,.28,angle)
      bulbs.push([0xfcdc9b,u+dx,5.6,d,3.2,.19,.23,angle])
    }
    for(const x of [-16,-8,0,8,16]){
      box(0x4c5154,u+x,3.1,road-19.2+x*Math.tan(angle),.16,6.25,.16,angle)
    }
    for(const x of [-25,-18,18]){
      for(let k=0;k<(r.kind==='quarry'?1:3);k++)
        box(r.kind==='mill'?0xdfd6ba:r.kind==='farm'?0xa36c38:0x776654,u+x,.48+k*.94,road-15,3,.92,1.8)
      barriers?.add('Pallets',u+x,road-15,3,1.8)
    }
    barriers?.add('Warehouse',u,road-26,34,13,angle)
    for(const dx of [-27,-21])trunks.push([0xb1ada0,u+dx,5,road-22,4.7,10,4.7])
    signAt(u+26,spur(u+26)-14,'वजन काटा','WEIGHBRIDGE')
  }
  if(p>=1428&&p<1452){
    strip(spur,u,u+4,-10,-5,-.009,0x414849)
    for(const d of [-9.8,-5.2])strip(spur,u,u+4,d-.12,d+.12,.002,0xfbb53b)
  }
}
