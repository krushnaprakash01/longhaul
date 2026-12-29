import * as T from '../../vendor/three.module.min.js'
import {config} from '../config.js'
import {station,toll} from '../services.js'
import {centre,tangent} from './route.js'
const teal=0x087e72,cream=0xf4ead9,orange=0xffad31,ink=0x203944
export function plaza(u,ctx){
  const {box,bulbs,barriers,base,group,strip}=ctx
  const p=station(u),gate=toll(u)
  function board(z,y,text,line,color,width){
    const canvas=document.createElement('canvas')
    canvas.width=512;canvas.height=160
    const g=canvas.getContext('2d')
    g.fillStyle=color;g.fillRect(0,0,512,160)
    g.strokeStyle='#fff';g.lineWidth=5;g.strokeRect(5,5,502,150)
    g.textAlign='center';g.fillStyle='#fff';g.font='bold 62px Arial';g.fillText(text,256,72,470)
    g.font='bold 42px Arial';g.fillStyle='#ffe3a5';g.fillText(line,256,130,464)
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
    const panel=new T.Mesh(new T.PlaneGeometry(width,width*.3125),new T.MeshBasicMaterial({map}))
    panel.rotation.y=Math.PI/2;panel.position.set(base-u,y,z);group.add(panel)
  }
  if(gate===u){
    const z=centre(u)
    const a=tangent(centre,u)
    box(ink,u-5.8,7.28,z+1.9,4.6,.18,.2)
    box(0x254659,u,7.14,z+7.5,8,.67,25,a)
    box(orange,u,7.53,z+7.5,8.18,.15,25.1,a)
    for(const v of [-3.1,7.5,18.1]){
      box(cream,u,3.36,z+v,.52,6.92,.55)
      box(0x263b45,u,.5,z+v,3.2,.98,.88)
      box(orange,u,.85,z+v,3.26,.14,.91)
      barriers?.add('Toll island',u,z+v,3.2,.88,a)
    }
    for(const v of [0,3.8,11.2,15]){
      box(0x111e2c,u,6.6,z+v,.9,.39,1.6)
      bulbs.push([0x36ef96,u-1,6.52,z+v,.24,.29,.96])
      box(cream,u+1,6.3,z+v,.55,.46,.47)
    }
    for(const v of [1.9,13.1])box(teal,u,1.59,z+v,2.15,3.2,.56,a)
    for(const v of [1.9,13.1]){
      box(ink,u,2.12,z+v,2.18,1.13,.59,a)
      box(orange,u,3.27,z+v,2.46,.21,.84,a)
      barriers?.add('Toll booth',u,z+v,2.25,.61,a)
    }
  }
  if(gate===u+8)board(centre(u+8)+1.9,7.55,'FASTag','₹'+config.services.fee+'  •  DRIVE THROUGH','#165745',7.6)
  if(gate>=u&&gate-u<=36&&(gate-u)%8===0)for(const v of [0,3.8])strip(centre,u,u+.36,v-1.38,v+1.38,.015,0xf3e8c6)
  if(!p)return false
  const d=u-p.u,road=p.road,v=p.offset
  const z=road(u)+v
  if(!p.depot&&d>=-84&&d<84)strip(road,u,u+4,v-17,-3.9,-.022,0x777878)
  if(d>=-12&&d<12){
    strip(road,u,u+4,v-2.9,v+2.9,.018,0x397e68)
    for(const delta of [-2.8,2.8])strip(road,u,u+4,v+delta-.09,v+delta+.09,.028,0xffda6a)
  }
  if(d===-36){
    const at=z-7
    box(ink,u,2.2,at,.28,4.4,.28)
    board(at,4.76,'DIESEL','₹'+config.services.price+' / L','#006e65',4.85)
    barriers?.add('Fuel sign',u,at,.36,.36)
  }
  if(d===-12)board(z-2,7.14,'LONGHAUL','DIESEL   •   STOP','#006e65',7.4)
  if(d===0){
    const a=tangent(road,u)
    box(cream,u,7,z-2,22,.72,12,a)
    box(teal,u,7.36,z-2,22.18,.44,12.16,a)
    box(orange,u,6.72,z-2,22.18,.11,12.16,a)
    for(const n of [-7,7]){
      const side=road(u+n)+v-4.7
      box(cream,u+n,3.38,side,.6,6.68,.59)
      box(teal,u+n,1.24,side,1.54,2.48,1.17)
      box(ink,u+n,1.79,side+.61,1.17,.79,.1)
      box(0xa0dbb7,u+n,1.89,side+.67,.86,.32,.03)
      for(const j of [-1,1])box(ink,u+n+j*.8,1.19,side+.38,.082,1.81,.086)
      bulbs.push([0xffeabb,u+n,6.57,side+3,1.45,.12,4.8])
      barriers?.add('Diesel pump',u+n,side,1.82,1.28,a)
    }
    box(cream,u,2,z-11,14,4,6,a)
    box(teal,u,4.14,z-11,15,.42,7,a)
    for(const n of [-4,0,4])box(ink,u+n,1.86,road(u+n)+v-7.91,3.44,2.37,.24,a)
    barriers?.add('Fuel shop',u,z-11,14,6,a)
  }
  return !p.depot&&Math.abs(d)<=88
}
