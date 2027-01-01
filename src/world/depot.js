import * as T from '../../vendor/three.module.min.js'
import {branch,city,tangent,starts} from './route.js'
import {lightPost} from './avenue.js'
export function parkRig(s,i){
  const u=starts[i]+340
  s.x=-u;s.z=branch(u)-3;s.yaw=s.tail=tangent(branch,u)
  s.speed=0;s.off=true;s.gear=1
}
export function depot(u,site){
  const {base,group,box,strip,barriers,bulbs}=site,z=branch(u)
  function nameplate(station,y,d,w,label,line,front=true){
    const canvas=document.createElement('canvas')
    canvas.width=1024;canvas.height=192
    const g=canvas.getContext('2d')
    g.fillStyle='#10344a';g.fillRect(0,0,1024,192)
    g.fillStyle='#f6ae46';g.fillRect(0,0,16,192)
    g.font='900 76px Arial';g.textAlign='center';g.fillStyle='#fff7e9';g.fillText(label,512,82,970)
    g.fillStyle='#ffbc50';g.font='bold 56px Arial';g.fillText(line,512,156,970)
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
    const mesh=new T.Mesh(new T.PlaneGeometry(w,w*192/1024),new T.MeshBasicMaterial({map,toneMapped:false}))
    if(front)mesh.rotation.y=Math.PI/2
    mesh.position.set(base-station,y,z+d);group.add(mesh)
  }
  // Two-sided compound with a continuous truck path around the main shed.
  const floor=()=>z
  for(let j=-84;j<84;j+=4)strip(floor,u+j,u+j+4,-106,-13,-.032,0x948f83)
  for(const d of [-62,-6.6])for(let j=-72;j<72;j+=8)strip(floor,u+j,u+j+3,d,d+.15,.005,0xf2e8bf)
  for(let j=-80;j<84;j+=8){
    box(0x8a918b,u+j,.86,z-105,.11,1.8,.11)
    for(const y of [.49,1.46])box(0x616b65,u+j+4,y,z-105,8,.085,.09)
  }
  barriers?.add('Rear fence',u,z-105,166,.2)
  for(const side of [-1,1]){
    const bay=u+side*43
    box(0xacc0c6,bay,4.6,z-90,62,9.2,22)
    barriers?.add('Distribution hall',bay,z-90,62,22)
    for(const h of [-1,1]){
      box(0x527180,bay,10,z-90+h*5.7,64,.23,11.74,0,0,h*.139)
      box(0xdee0d6,bay,9.1,z-90+h*11.4,64,.23,.3)
    }
    for(let j=-30;j<=30;j+=10){
      box(0x384950,bay+j,4.5,z-78.89,.24,9,.28)
      if(j===30)continue
      box(0x34404a,bay+j+5,3,z-78.74,5.3,6,.26)
      box(0x87999d,bay+j+5,3,z-78.53,4.6,5.2,.19)
      box(0x3b5c6e,bay+j+5,6.5,z-77.2,9.8,.21,3.8,0,0,.09)
      for(const x of [-2.6,2.6]){
        const post=bay+j+5+x
        box(0xffb13d,post,.68,z-77.8,.17,1.35,.18)
        box(0x252933,post,1.1,z-77.8,.18,.18,.19)
        site.fragile?.('Dock bollard',post,z-77.8,.19,2.8,site.boxes.slice(-2))
      }
      strip(floor,bay+j,bay+j+.15,-77,-66,.009,0xf7dab0)
    }
    nameplate(bay,7.9,-78.4,12,side<0?'SERVICE BAY':'OUTBOUND','KRISHNA TRANSPORT')
    for(const d of [-22,-56])lightPost(u+side*76,z+d,site,'yard')
    for(const d of [-99,-80,-45,-19]){
      trunksAt(u+side*82,z+d)
    }
  }
  function trunksAt(x,y){
    site.trunks.push([0x756248,x,2.6,y,.36,5.2,.36])
    site.hills.push([0x55723c,x,6,y,7,6,7,x])
  }
  // Ridge caps, profiled metal sheets, daylight strips and loading shelters.
  for(const side of [-1,1]){
    box(0x82999e,u,8.98,z-41+side*4.25,78,.16,8.65,0,0,side*.137)
    for(let j=-36;j<=36;j+=2){
      const skylight=j%14===0
      box(skylight?0xc1d3d3:0x526775,u+j,9.07,z-41+side*4.25,skylight?1.5:.085,.08,8.63,0,0,side*.137)
    }
    box(0x2b5362,u,7.6,z-41+side*8.33,77,.86,.24)
  }
  for(let k=-3;k<=3;k++){
    const x=u+k*10
    box(0x3f5b64,x,5.7,z-31.38,8.1,.17,3.6,0,0,.1)
    for(let j=1;j<8;j++)box(0x53646b,x,j*.54,z-32.75,5.48,.04,.06)
    for(const side of [-1,1])box(0xf2af3d,x+side*3.15,.55,z-32.4,.17,1.1,.17)
    bulbs.push([0xffecca,x,5.42,z-30.42,2.2,.08,.31])
  }
  // Staff parking uses the same coachwork as moving traffic.
  for(let j=0;j<5;j++){
    const x=u-29-j*4
    site.parked.push([[0x2c607c,0xe2ded1,0xb04b36,0xd6cbb1,0x4d6962][j],x,0,z-57,1,1,1,Math.PI/2])
    barriers?.add('Parked van',x,z-57,2.1,5.3)
    strip(floor,x-1.9,x-1.75,-60,-54,.008,0xefe5c4)
  }
  nameplate(u,8,-32,21,'KRISHNA TRANSPORT','कृष्णा ट्रान्सपोर्ट  •  '+city(u),false)
  for(const s of [-1,1])box(0x43515a,u+s*8,7.35,z-32.22,.14,5,.18)
  const out=u+47
  for(const d of [-10,2.5]){
    box(0x253944,out,3.49,z+d,.42,7,.42)
    barriers?.add('Exit gantry',out,z+d,.42,.42)
    for(let k=0;k<5;k++)box(k%2?0xe8a92d:0x222830,out-.23,.27+k*.37,z+d,.08,.34,.46)
  }
  box(0x253944,out,7.17,z-3.75,.5,.39,13)
  nameplate(out-.28,7.3,-3.75,11,'KRISHNA TRANSPORT','बाहेर  •  EXIT   ↑   20 km/h')
  for(const d of [-8,-1])bulbs.push([0x54ee90,out-.32,6.14,z+d,.11,.16,.45])
  const office=u+39
  box(0xdcc8a4,office,1.8,z-15,8,3.6,5)
  box(0x125774,office,3.73,z-15,9,.33,6)
  box(0x314654,office,2,z-12.46,6.6,1.42,.1)
  for(const d of [-3,-1,1,3])box(0xeee1c5,office+d,2,z-12.39,.12,1.54,.12)
  barriers?.add('Dispatch office',office,z-15,8,5)
  box(0xf4e6ce,office,5.38,z-15,8,3.36,5)
  box(0x13526a,office,7.19,z-15,8.8,.34,5.8)
  for(const h of [1.9,5.53]){
    box(0x395563,office-4.06,h,z-15,.11,1.44,4.2)
    box(0x395563,office,h,z-12.44,6.7,1.44,.1)
    for(const x of [-3,-1,1,3])box(0xece1c6,office+x,h,z-12.33,.11,1.59,.17)
  }
  nameplate(office-4.13,3,-15,4.6,'DISPATCH','कार्यालय')
  lightPost(u-24,z-17,site,'yard')
  for(const d of [-5.6,-.4]){
    strip(branch,u-15,u+8,d-.075,d+.075,.028,0xffbd43)
    strip(branch,u-43,u-20,d-.075,d+.075,.026,0xf1edda)
  }
  for(const at of [u-43,u-20,u-15,u+8])strip(branch,at,at+.15,-5.6,-.4,.028,0xffba42)
  for(let k=-4;k<=4;k++)box(0xf0bf58,u+24+k*.76,.026,z-3,.32,.034,3.5)
  for(const d of [-4.6,-1.4])box(0xf6f2db,u+33,.03,z+d,3.9,.04,.19,d< -3?.68:-.68)
  box(0xf6f2db,u+30,.03,z-3,8,.04,.22)
}
