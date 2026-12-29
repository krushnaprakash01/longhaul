import * as T from '../../vendor/three.module.min.js'
import {config} from '../config.js'
import {tracksAt,corridor,sector,centre,local,rural,dirtPath,forkAt,starts,period,wrap} from './route.js'

const {tracks,streams,villages,trackWidth}=config.vidarbha
export function settlement(t){
  return villages.find(v=>t>=v[0]&&t<v[1])
}
export function waterway(t){
  for(const [mid,r] of streams)if(t>=mid-r&&t<mid+r)return true
  return false
}
// Deform only the two edges of the existing ground sheet. A cross-river
// section is constant in Z, so 4 m sampling needs just two vertices per row.
export function riverBanks(land){
  const flat=land.geometry
  const valley=new T.PlaneGeometry(1200,1200,300,1)
  const p=valley.attributes.position
  let previous=null
  return x=>{
    const origin=Math.round(x/40)*40
    land.position.x=origin
    if(!rural&&origin===previous)return
    previous=rural?null:origin
    const station=wrap(-origin)-starts.at(-2)
    const river=!rural&&streams.find(([mid])=>Math.abs(station-mid)<620)
    land.geometry=river?valley:flat
    if(!river)return
    const [mid,r]=river
    for(let i=0;i<p.count;i++){
      const d=Math.abs(station-p.getX(i)-mid)
      p.setZ(i,-4.5*Math.min(1,Math.max(0,(r-d)/8)))
    }
    p.needsUpdate=true
    valley.computeVertexNormals()
    valley.computeBoundingSphere()
  }
}

const palette=[0xb99753,0x809247,0x8a683d,0xaa814e,0x587140,0xb8a850,0x857849]
const plaster=[0xe4ca97,0xbba588,0xb6c8c2,0xd6c8ad,0xd6956b,0xabbbb8]
const iron=0x515656,cream=0xe5dfc4,wood=0x754327,glass=0x273d44
export function countryside(ctx){
  const {base,group,box,boxes,bulbs,hills,trunks,bushes,barriers,strip,sign,rand,detail}=ctx
  const ks=corridor(base),tracks=tracksAt(base),region=sector(base)
  const {villages,streams}=ks?config.vidarbha:{villages:[],streams:[]}
  const begin=local(base),origin=base-begin
  const drawSign=(t,offset,title,line,right=false,fn=centre)=>{
    if(t<begin||t>=begin+200)return
    const u=origin+t,z=fn(u)+offset
    const board=sign(title,line,right)
    board.scale.setScalar(.83)
    board.rotation.y=Math.PI/2
    board.position.set(base-u+.11,2.85,z)
    group.add(board)
    for(const d of [-1.46,1.46]){
      box(iron,u,1.43,z+d,.11,2.94,.11)
      barriers.add('Road sign',u,z+d,.15,.15)
    }
  }
  for(const [i,[a,b]] of tracks.entries()){
    drawSign(a+12,-9.3,'कच्चा रस्ता','DIRT  ↗',true)
    drawSign(a-60,-7.6,['शेत रस्ता','सोनवाडी','बाग मार्ग'][i],'DIRT  60 m',true)
    drawSign(b-162,-5.8,'मुख्य रस्ता','MERGE',false,dirtPath)
  }
  for(const [a,,name,label] of villages)drawSign(a-36,a===560?23.3:-7.8,name,label)
  for(const [i,[mid,r]] of streams.entries()){
    drawSign(mid-r-68,-7.4,['ओढा','लहान पूल','कालवा'][i],'BRIDGE')
    if(mid>=begin&&mid<begin+200){
      const u=origin+mid,z=centre(u)
      const water=[0x507f79,0x477482,0x586e63][i]
      box(water,u,-2.54,z,r*2-.06,.24,820)
      for(let k=0;k<44;k++){
        box(k%3?0x668987:0x91aca1,u+(rand()-.5)*(r*2-10),-2.408,z+rand()*220-110,.1+rand()*.23,.014,1+rand()*7)
      }
      // Clumps on the banks break the long straight waterline.
      for(const bank of [-1,1])for(const side of [-1,1]){
        for(let j=0;j<8;j++){
          const at=z+7.5+side*(17+rand()*90)
          const p=u+bank*(r-3-rand()*2)
          bushes.push([0x687b39,p,-1.81,at,3+rand()*2,2.3+rand()*2,5+rand()*6])
        }
      }
      for(let k=-r+8;k<r;k+=12){
        const p=u+k
        for(const d of [-2,7.5,17])box(0x80776b,p,-2.5,centre(p)+d,1.17,4.62,1.34)
        box(0x847f74,p,-.94,centre(p)+7.5,1.47,.76,23.6)
      }
    }
  }
  // Deciduous roadside trees share existing trunk and low-poly canopy batches.
  function neem(u,z,h){
    trunks.push([0x735135,u,h*.29,z,.44,h*.62,.44])
    barriers.add('Tree',u,z,.51,.51)
    bushes.push([0x444a28,u,.002,z,h*.94,.022,h*.68])
    const tone=[0x486637,0x61733a,0x3e6237,0x70813e][Math.floor(rand()*4)]
    // Stable groves across tile boundaries, independent of the village RNG.
    const kind=Math.floor(local(u)/173+Math.sin(u*.021)*1.7)%5
    if(kind===0||kind===2){
      const bloom=kind===2
      hills.push([bloom?0x536e33:0x637137,u,h*.65,z,h*1.22,h*.38,h*1.08])
      hills.push([bloom?0xab4527:0x829045,u-h*.19,h*.78,z+.42,h*.86,h*.32,h*.82])
      if(bloom)for(let i=0;i<5;i++){
        const a=i*2.4
        bushes.push([i%2?0xe16a30:0xc74221,u+h*.34*Math.cos(a),h*(.81+.04*Math.sin(a*3)),z+h*.32*Math.sin(a),h*.39,h*.19,h*.33])
      }
      return
    }
    hills.push([tone,u,h*.76,z,h*.91,h*.61,h*.86])
    hills.push([0x596f39,u+h*.23,h*.61,z-.91,h*.56,h*.44,h*.68])
    if(h>6)hills.push([0x667b40,u-h*.26,h*.65,z+.76,h*.63,h*.48,h*.59])
  }
  function pond(u,z){
    // Low relief water and an irregular earthen rim share the shrub batch.
    bushes.push([0x90794e,u,.01,z,24,.18,13],[0x43797a,u,.096,z,22,.042,11.6],
      [0x558e88,u+1,.115,z,16,.018,9])
    barriers.add('Pond bank',u,z,16,9)
    for(let i=0;i<13;i++){
      const a=i*2.4,p=u+11*Math.cos(a),v=z+5.9*Math.sin(a)
      if(i%3===0)bushes.push([0x807462,p,.19,v,1.6,.9,.93])
      else for(let j=0;j<3;j++){
        const h=.48+.23*Math.sin(i+j)
        box(j===0?0x899344:0x647436,p+j*.17,h*.5,v+.16*Math.cos(i*j),.11,h,.16,a)
      }
    }
  }
  function house(u,z,side,n){
    const w=7+rand()*4,h=rand()<.32?5.9:3.31,tone=plaster[Math.floor(rand()*6)]
    const face=z-side*3.6
    box(tone,u,h*.5,z,w,h,7.2)
    barriers.add('Village house',u,z,w,7.2)
    box(0x89634d,u,.26,z,w+.09,.57,7.3)
    box(0xb59d7c,u,.15,face-side*1.45,w,.34,3)
    const style=Math.floor(rand()*5)
    if(style<3){
      for(const s of [-1,1])boxes.push([[0x9c4f32,0x74463a,0x847870][style],u+w*.26*s,h+.58,z,w*.59,.18,8.58,0,s*.29])
      for(let k=0;k<4;k++)box(0xb98e70,u,h+.13+k*.31,z,w*(1-k*.23),.33,7.19)
    }else{
      box(0x787675,u,h+.09,z,w+.58,.22,7.85)
      box(tone,u,h+.36,face,w,.61,.2)
      if(style===4)box(0xb8b1a8,u-1.4,h+1.06,z,3.91,2.24,3.25)
      trunks.push([0x252e36,u+1.6,h+.95,z,1.6,1.58,1.6])
    }
    box(wood,u,1.26,face-side*.06,1.43,2.31,.17)
    for(const s of [-1,1]){
      for(let j=1.77;j<h;j+=2.75){
        box(0x705641,u+s*w*.29,j,face-side*.1,1.56,1.45,.22)
        box(glass,u+s*w*.29,j,face-side*.23,1.34,1.24,.08)
        detail.push([cream,u+s*w*.29,j,face-side*.32,.062,1.27,.03])
        box(glass,u+w*.5+.06,j,z+s*1.69,.14,1.35,1.19)
      }
      box(iron,u+s*(w/2-.36),1.49,face-side*2.33,.095,2.88,.095)
    }
    box([0x4b7475,0xb15d3f,0x7b7873][n%3],u,2.99,face-side*1.28,w,.15,2.85)
    bulbs.push([0xffe0ac,u,2.85,face-side*.81,1.15,.057,.094])
    if(h>5){
      box(0x958272,u,3.11,face-side*.99,w+.08,.22,2.36)
      for(const y of [3.62,4.12])box(iron,u,y,face-side*2.07,w,.062,.071)
      for(let j=-4;j<=4;j++)detail.push([iron,u+j*w*.12,3.56,face-side*2.07,.052,1.09,.052])
    }
    if(style===1||style===4){
      for(const x of [-1,1]){
        box(0x94684b,u+x*w*.34,.54,face-side*4.61,w*.35,1.12,.23)
        box(cream,u+x*w*.17,.74,face-side*4.61,.3,1.49,.32)
        barriers.add('Compound wall',u+x*w*.34,face-side*4.61,w*.35,.27)
      }
    }
    if(n===2||n===4){
      for(let j=-2;j<=2;j++)box(0xb99051,u+j*1.08,.65,face-side*2,.94,.62,.71)
    }
  }
  function tank(u,z){
    for(const i of [-1,1])for(const j of [-1,1])box(0xada894,u+i*1.86,5.55,z+j*1.86,.46,11,.46)
    for(const y of [3,7,10.8])box(0xb0ac97,u,y,z,4.56,.29,4.56)
    trunks.push([0xc1bca3,u,12.4,z,6.6,3.59,6.6])
    trunks.push([0x587b8a,u,14.26,z,7.18,.22,7.18])
    box(iron,u+1,7,z+2.47,.23,14,.23)
    barriers.add('Water tower',u,z,4.6,4.6)
  }
  function farm(u,z,n){
    if(n===0){
      box(0xd7c190,u,2.14,z,17,4.38,10)
      box(0x758b8d,u,4.42,z,18,.41,11.5)
      for(const dx of [-5,0,5])box(0x524337,u+dx,1.85,z-5.07,3.78,3.76,.15)
      barriers.add('Barn',u,z,17,10)
    }else if(n===1){
      for(let k=-2;k<=2;k++){
        const y=2+rand()*1.9
        trunks.push([0xcfaa56,u+k*3,y*.5,z,3.03,y,3.03])
        hills.push([0xc8a054,u+k*3,y,z,3.21,1.55,3.21])
      }
      barriers.add('Haystack',u,z,15.3,3.2)
    }else if(n===2){
      // A pump house with a covered irrigation well.
      box(0xa6815f,u,1.5,z,4,3,4)
      box(0x777a6a,u,3.08,z,4.6,.2,4.6)
      trunks.push([0xb3a999,u+4,.53,z,3.8,1.16,3.8],[0x233939,u+4,1.13,z,3.17,.08,3.17])
      barriers.add('Pump house',u+2,z,8,4.2)
    }else{
      for(let i=-2;i<=2;i++){
        boxes.push([0x2a465e,u+i*5.4,1.79,z,5.24,.14,3.64,0,.31])
        box(iron,u+i*5.4,.86,z,.17,1.77,.17)
      }
      barriers.add('Solar panels',u,z,27,3.7)
    }
  }
  function landmark(u,z,id){
    if(id===0||id===4){
      tank(u,z)
      if(id===4)farm(u+17,z+6,0)
    }else if(id===1){
      // Grain elevator and loading machinery.
      for(const x of [-6,0,6]){
        trunks.push([0xadb2ad,u+x,6,z,5.7,12,5.7],[0x597787,u+x,12.2,z,6.3,.38,6.3])
        for(const y of [2,5,8,11])trunks.push([0x7d8989,u+x,y,z,5.9,.11,5.9])
      }
      box(iron,u,13.4,z,23,.63,1.26)
      box(0xb7a483,u+10,7.31,z,3.6,14.62,4.6)
      barriers.add('Silos',u,z,24,6)
    }else if(id===2){
      // Limewashed shrine with stepped spire, in a walled courtyard.
      box(cream,u,1.82,z,9,3.76,8)
      for(let j=0;j<8;j++){
        const w=6.9-j*.85
        box(j%2?0xe48740:0xf1c581,u,4+j*.73,z,w,.78,w)
      }
      box(iron,u,10.8,z,.08,3.4,.08)
      box(0xee7619,u-.89,11.98,z,1.81,.91,.055)
      box(wood,u,1.49,z-4.08,1.96,3,.22)
      box(0xb06631,u,3.67,z-4.7,9.26,.23,2.61)
      for(const a of [-1,1])box(cream,u+3.71*a,1.88,z-5.65,.35,3.76,.35)
      barriers.add('Courtyard',u,z,10,12)
    }else if(id===3){
      for(const dx of [-8,8])farm(u+dx,z,1)
      for(const dx of [-14,-7,0,7,14])for(const k of [-4,4])box(iron,u+dx,2.87,z+k,.23,5.74,.23)
      box(0x53727c,u,5.84,z,31,.36,12)
      box(cream,u,6.35,z-5.9,9,1,.25)
      barriers.add('Hay market',u,z,31,12)
    }else{
      farm(u,z,0)
      for(const dx of [-4,4])trunks.push([0xbcbfbb,u+dx,4.8,z+8,5.8,9.64,5.8])
      box(0x4f7890,u,9.72,z+8,15,.32,6)
      barriers.add('Dairy',u,z+8,16,6)
    }
  }
  function shelter(u,z){
    box(0xc1b598,u,.18,z,8.71,.38,3.96)
    box(0xaf9d84,u,1.71,z-1.76,8.28,3.14,.25)
    box(0x9d3926,u,3.33,z,8.95,.32,4.19)
    for(const x of [-3.8,3.8])box(iron,u+x,1.7,z+1.51,.17,3.34,.17)
    box(0x53676d,u,.82,z-.85,6.51,.15,.7)
    for(const x of [-2.8,2.8])box(iron,u+x,.57,z-.85,.18,.48,.56)
    bulbs.push([0xf8d397,u,3.1,z,3.3,.068,.11])
    barriers.add('Shelter',u,z,8.8,4)
  }
  return (u,t,z)=>{
    const river=streams.find(([mid,r])=>t>=mid-r&&t<mid+r)
    const dz=centre(u+4)-z,angle=Math.atan(dz/4),len=Math.hypot(4,dz)
    if(river){
      const mid=river[0],r=river[1],code=streams.indexOf(river)
      box(0x888577,u+2,-.41,z+dz/2+7.5,len+.04,.77,23.85,angle)
      for(const side of [-1,1]){
        const at=z+dz/2+7.5+side*11.7
        barriers.add('Bridge rail',u+2,at,len+.1,.41,angle)
        box(t%8?0xd4ab40:0x343332,u+2,.18,at,len+.04,.44,.48,angle)
        box(cream,u,.7,at-dz/2,.37,1.28,.38)
        for(const y of [.69,1.14])box(code===1?0x668790:cream,u+2,y,at,len+.03,.16,.24,angle)
        if(t===mid-r||t===mid+r-4){
          box(0x343331,u+2,1.05,at,1.3,2.18,.91)
          for(let j=0;j<4;j++)box(0xffc539,u+2, .35+.47*j,at,1.34,.21,.95)
        }
      }
      return
    }
    const fork=forkAt(t,tracks),line=dirtPath(u)
    if(fork>=0&&t<tracks[fork][1]){
      const w=trackWidth/2
      const offset=t-tracks[fork][0]
      // A visible amber taper continues across the asphalt until dirt is exposed.
      if(offset<72){
        const r=offset/72
        const mark=-.7-4.9*r*r
        if(offset%12===0){
          const c=centre(u)+mark
          for(const sign of [-1,1]){
            const a=Math.atan((centre(u+4)-z)/4)-.24+sign*.58
            box(0xffbd36,u,.014,c,.99,.017,.23,a)
            const last=boxes.at(-1)
            last[1]-=.47*Math.cos(a);last[3]-=.47*Math.sin(a)
          }
        }
        if(offset%8===0)strip(dirtPath,u,u+2.6,-2.31,-2.08,.011,0xfcb94a)
      }
      strip(dirtPath,u,u+4,-w-.53,w+.53,-.029,0x99815c)
      strip(dirtPath,u,u+4,-w,w,-.019,[0xb98959,0xae8159,0xc49c69][ks?fork:region%3])
      for(const d of [-1.02,1.02]){
        strip(dirtPath,u,u+4,d-.36,d+.36,-.013,rand()<.5?0x956946:0x996f4e)
      }
      if(t%12===0&&line<z-8)for(let k=0;k<3;k++)bushes.push([0x846047,u+rand()*3,.004,line+rand()*5-2.5,.1+rand()*.21,.041,.13])
      if(z-line>24){
        // Orchard between the two roads, clear of the exits and merge.
        if(t===7248||t===14248)pond(u,line+15)
        if(t%28===0)neem(u,line+(z-line)*.49,4+rand()*3)
        if(ks&&t%44===0&&z-line>36){
          const edge=line+7+2*Math.sin(t*.1)
          bushes.push([0x758338,u,.24,edge,4.4,.84,1.8])
          for(let k=-2;k<=2;k++)bushes.push([fork===0?0xf0e8ce:fork===1?0xf2ba44:0xca6691,u+k*.72,.55+.09*Math.cos(k),edge+.45*Math.sin(k),.5,.26,.51])
        }
        if(t%132===0&&z-line>45&&ks)farm(u,(line+z)/2,fork+1)
      }
    }
    const v=ks&&settlement(t),idx=v?villages.indexOf(v):-1
    const lot=Math.floor(t/320)+region*13
    if(t>=560){
      for(const side of [-1,1]){
        const fn=side<0?dirtPath:centre,edge=side<0?-4:19
        const roadside=side<0?line-4:z+19
        const field=(lot*5+Math.floor(t/784)+(side<0?3:0)+Math.floor(t/1260))%palette.length
        const occupied=v&&(side>0||fork<0||idx===2)
        const ribbon=(a,b,h,color)=>strip(fn,u,u+4,edge+side*(side<0?b:a),edge+side*(side<0?a:b),h,color)
        ribbon(0,occupied?16:2.4,-.034,occupied?0xb59d79:0x9d8e65)
        if(t%16===0||t===begin){
          const stop=Math.min(u+16-(t%16),origin+begin+200)
          let last=stop
          for(const [mid,r] of streams)if(t<mid-r&&last>origin+mid-r)last=origin+mid-r
          const first=occupied?17:4
          const plot=(a,b,h,color)=>strip(fn,u,last,edge+side*(side<0?b:a),edge+side*(side<0?a:b),h,color)
          plot(first,69,-.029,palette[field])
          plot(70,126,-.032,palette[(field+3)%7])
          plot(69,70,-.022,0x63563b)
          if(!occupied){
            for(let j=0;j<9;j++)plot(5+j*3.6,6.9+j*3.6,-.017,[0xcbaf61,0x62763d,0x704e32,0x946834,0x416033,0xd8bf61,0x747236][field])
            if(field===4||field===1){
              for(let k=0;k<3;k++){
                const h=1.1+rand()*.35
                bushes.push([0x59692e,u+6,h*.48,roadside+side*(6+k*3.6),13,h,2.56,angle])
              }
            }
          }
        }
        if(occupied&&t%20===(side>0?0:8))ribbon(.3,11,-.025,0x9d865f)
        if(occupied){
          if(t%20===(side>0?0:8)){
            if(t===v[0]+(20-v[0]%20)%20+40&&side>0)landmark(u,roadside+15,idx)
            else if(side<0&&idx%2===1&&t===v[0]+((28-v[0]%20)%20)+80)shelter(u,roadside-10)
            else house(u,roadside+side*(12+rand()*4),side,idx)
          }
          if(t%40===16)neem(u,roadside+side*6,5.2+rand()*3)
        }else{
          if(t%64===(side<0?12:44)&&rand()<.78)neem(u,roadside+side*(5+rand()*6),5+rand()*5)
          if(field===0&&t%16===0)neem(u,roadside+side*18,3.6+rand())
          if(t%320===(side<0?92:196))farm(u,roadside+side*(18+rand()*14),(lot+(side>0?1:0))%4)
        }
        if(!occupied&&field===5&&t%8===0){
          // Light cotton bolls in low rows along the field boundary.
          for(let j=0;j<4;j++){
            const at=roadside+side*(5.72+3.6*j)
            box(0x68713c,u,.31,at,8.23,.61,1.39,angle)
            for(const dx of [-2.4,.3,2.55])detail.push([0xede5c4,u+dx,.66,at+dx*Math.sin(angle)+rand()*.42,.51,.32,.49,angle])
          }
        }
        if(t%40===0){
          box(cream,u,.42,roadside+side*.84,.17,.88,.17)
          box(0x272b31,u,.7,roadside+side*.84,.18,.24,.18)
        }
        if(t%120===0&&rand()<.73)hills.push([0x687844,u,-6,roadside+side*(174+rand()*52),176,38+rand()*72,112])
      }
      if(t%44===0){
        const az=z+22.34
        box(0x817a6b,u,4.16,az,.19,8.41,.19)
        box(iron,u,7.87,az,.13,.14,2.61)
        barriers.add('Power pole',u,az,.22,.22)
        const skip=streams.some(([mid,r])=>t+44>=mid-r&&t<mid+r)
        if(!skip&&t+44<starts[region+1]-starts[region]){
          const z1=centre(u+44)+22.34
          for(const offset of [-.95,.95]){
            for(let k=0;k<4;k++){
              const dz=(z1-az)/4
              const h0=7.98-.7*Math.sin(k*Math.PI/4),h1=7.98-.7*Math.sin((k+1)*Math.PI/4)
              detail.push([iron,u+5.5+k*11,(h0+h1)/2,az+offset+dz*(k+.5),Math.hypot(11,dz,h1-h0),.038,.038,Math.atan(dz/11),Math.atan2(h0-h1,Math.hypot(11,dz))])
            }
          }
        }
      }
    }else{
      // Cotton trading yards and machinery sheds on the Khamgaon approach.
      if(t===24)landmark(u,z+39,1)
      if(t===92||t===140||t===396)farm(u,z+34,0)
      if(t===212||t===320)farm(u,z+26,1)
      if(t===268||t===444)farm(u,z+34,3)
      if(t===356||t===508)farm(u,z+27,2)
      if(t%24===0&&t!==24)neem(u,z+23,6+rand()*2)
      if(t<112&&t%24===12)house(u,z-18,-1,3)
      if(t>=152&&t<=488&&t%64===0)neem(u+1,z-10,6)
    }
  }
}
