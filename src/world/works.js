import {config} from '../config.js'
import {centre,local,sector,workZone,dirtPath} from './route.js'

// Retain through-traffic on the opposite carriageway. Both outbound lanes
// follow the unsealed bypass before merging at the second taper.
export function roadworks(u,{base,box,fragile,boxes,group,sign,barriers,trunks,bulbs,strip}){
  const zone=workZone(u)
  if(!zone)return
  const t=local(u),[from,to]=zone,z=centre(u),d=t-from
  if(d===-120||d===20){
    const board=sign('DIVERSION',d<0?'WORKS 120 m':'ROAD CLOSED',true)
    board.position.set(base-u,3.2,z-8.3);board.rotation.y=Math.PI/2;group.add(board)
    box(0x59564e,u,1.2,z-8.3,.15,2.5,.15)
  }
  if(d<0||t>=to)return
  strip(dirtPath,u,u+4,3.3,6.4,-.018,0xb58b5e)
  for(const offset of [2.8,4.8])strip(dirtPath,u,u+4,offset-.26,offset+.26,-.012,0xa0784e)
  if(d%12===0)strip(dirtPath,u,u+4,1.83,1.97,.015,0xffc352)
  if(d>=152&&t<=to-152){
    if(t%16===0){
      for(const side of [-3,6]){
        trunks.push([0xf36620,u,.37,z+side,.35,.76,.35],[0xffffff,u,.54,z+side,.38,.15,.38])
        box(0x343634,u,.055,z+side,.54,.1,.54)
        fragile?.('Cone',u,z+side,.4,.35,[trunks.at(-2),trunks.at(-1),boxes.at(-1)])
      }
    }
    strip(centre,u,u+4,-2.8,5.8,.018,0x796c56)
    if(d%104===0){
      box(0xc69941,u,.55,z,5,1.1,2.3)
      box(0x364652,u,1.74,z,2.6,1.35,2)
      box(0xf1ac28,u,2.49,z,3,.2,2.25)
      for(const x of [-1.8,1.8])for(const v of [-1,1])box(0x222525,u+x,.56,z+v,1.21,1.15,.56)
      barriers?.add('Road roller',u,z,5,2.6)
    }
  }
  if(d===152||t===to-152){
    barriers?.add('Diversion',u,z+1.5,.78,11)
    for(let k=-5;k<=5;k++){
      box(k%2?0xe35024:0xf7edcf,u,.59,z+1.5+k,.75,1.18,1)
      if(k%2===0)bulbs.push([0xffac26,u,1.33,z+1.5+k,.19,.23,.17])
    }
  }
}

export function tunnel(u,{base,group,box,sign,hills,barriers,bulbs}){
  const span=config.route.tunnels[sector(u)]
  if(!span)return false
  const [a,b]=span,t=local(u),z=centre(u)
  if(t===a-48){
    const board=sign('TUNNEL','50 km/h',false)
    board.position.set(base-u,3.4,z+21.7);board.rotation.y=Math.PI/2;group.add(board)
    box(0x46505a,u,1.4,z+21.7,.19,2.8,.19)
  }
  if(t<a||t>=b)return false
  const dz=centre(u+4)-z,angle=Math.atan2(dz,4),width=Math.hypot(4,dz)+.23
  const spanBox=(color,y,v,h,w)=>box(color,u+2,y,z+dz*.5+v,width,h,w,angle)
  spanBox(0x434850,8.9,7.5,1.8,26)
  spanBox(0x615b51,13,7.5,6.5,31)
  for(const side of [-1,1]){
    const edge=7.5+side*12
    spanBox(0x686d70,4,edge,8,.92)
    spanBox(0x323839,1.08,edge-side*.49,2.15,.13)
    spanBox(0xf9a943,1.25,edge-side*.58,.16,.08)
    spanBox(0xb0aba1,7.36,edge-side*.87,1.34,2.18)
    barriers?.add('Tunnel wall',u+2,z+dz*.5+edge,width,1.08,angle)
    if(t%16===0){
      const lane=z+7.5+side*5.7
      bulbs.push([0xffe7b0,u,7.82,lane,3.2,.19,.7,angle])
      box(0xa8aba7,u,4,z+edge-side*.59,.46,8,.28)
      box(0xf3e9c1,u,1.66,z+edge-side*.76,.33,.52,.11)
    }
    if(t%40===0)hills.push([0x666b4b,u,-4,z+7.5+side*96,98,74+23*Math.sin(u*.03),121])
  }
  if(t%16===0){
    spanBox(0x626361,4,7.5,8,.61)
    barriers?.add('Tunnel pier',u+2,z+dz*.5+7.5,width,.61,angle)
  }
  if(t===a||t===b-4){
    // Twin elliptical concrete arch ribs with a clear 5.3 m shoulder.
    const theta=Math.atan2(dz,4)
    for(const side of [-1,1]){
      for(let j=0;j<18;j++){
        const a=j*Math.PI/18,b=(j+1)*Math.PI/18
        const off=side*5.95+7.5+5.85*(Math.cos(a)+Math.cos(b))*.5
        const y=5.55+2.37*(Math.sin(a)+Math.sin(b))*.5
        const dy=2.37*(Math.sin(b)-Math.sin(a)),dv=5.85*(Math.cos(b)-Math.cos(a))
        box(j%2?0xbeb7a4:0xd2cdbc,u+2-off*Math.sin(theta),y,z+dz*.5+off*Math.cos(theta),5.3,.48,Math.hypot(dy,dv)+.08,theta,0,-Math.atan2(dy,dv))
      }
      for(let j=0;j<5;j++)hills.push([0x595754,u+2,3+j*1.6,z+7.5+side*(19+j*.8),12+j,9,11,j*.7])
    }
    box(0xb6b2a4,u+2,9.12,z+7.5,4.65,2.5,28,angle)
    for(const v of [0,3.8,11.2,15])bulbs.push([0x42ef95,u,7.8,z+v,.48,.3,.81])
  }
  if(t%32===0&&t>=a+56&&t<=b-56)hills.push([0x6c7953,u,31,z+7.5,91,22,92])
  return true
}

// Alternating shop houses, workshops and apartments, using the same box batch.
export function streets(u,i,{box,barriers,bulbs,rand,wall,roof}){
  const t=local(u),v=centre(u)+35
  const floors=1+Math.floor(rand()*(i===1?4:6)),width=11+rand()*6
  const plaster=[wall,0xe6caaa,0xb5c9ba,0xd3b9a7,0xece0bc][Math.floor(rand()*5)]
  const accent=[roof,0x9d3d21,0x1b6b72,0xde9b37][Math.floor(rand()*4)]
  const h=3.4*floors,shop=t%60!==0
  box(plaster,u,h/2,v,width,h,12)
  barriers?.add('Street front',u,v,width,12)
  box(roof,u,h+.17,v,width+.6,.38,12.45)
  for(let j=0;j<floors;j++){
    const y=1.61+3.4*j
    for(const k of [-1,0,1]){
      const x=u+k*width*.29
      box(j||!shop?0x344b57:0x534c47,x,y,v-6.06,width*.228,j?1.6:2.77,.22)
      if(j>0)box(0xd8d4c5,x,y,v-6.2,.14,1.6,.08)
    }
    if(j===0&&shop){
      box(accent,u,3.12,v-6.8,width,.48,1.86)
      bulbs.push([0xffcb89,u,2.8,v-6.76,width*.62,.082,.14])
    }else if((j+i)%2===1)box(plaster,u,y-.96,v-6.37,width,.32,1.14)
  }
  if(floors>2)box(0x394951,u+3,h+1,v,2,2,2)
}
