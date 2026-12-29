import * as T from '../../vendor/three.module.min.js'
import {config} from '../config.js'
import {bayName,jobRoad,bayWidth} from './jobs.js'
export function bay(scene){
  const rules=config.delivery
  const group=new T.Group()
  scene.add(group)
  const mat=new T.MeshBasicMaterial({color:0xffbf33,transparent:true,opacity:.29,depthWrite:false,side:T.DoubleSide})
  const line=mat.clone();line.opacity=.93
  const canvas=document.createElement('canvas')
  canvas.width=512;canvas.height=128
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  const label=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false}))
  label.scale.set(10,2.5,1)
  group.add(label)
  let jobStation=0,current
  function ribbon(start,end,left,right,material){
    const positions=[]
    for(let i=start;i<end;i+=1){
      const j=Math.min(i+1,end)
      for(const [u,z] of [[i,left],[j,left],[j,right],[j,right],[i,right],[i,left]])positions.push(jobStation-u,.052,jobRoad(current,u)+z)
    }
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    const mesh=new T.Mesh(geometry,material)
    mesh.renderOrder=4
    mesh.position.x=-jobStation
    group.add(mesh)
  }
  let last=null
  return job=>{
    group.visible=job.phase!=='free'
    if(!group.visible){last=null;return}
    const u=job.target
    if(last===u)return
    last=u;jobStation=u;current=job
    while(group.children.length>1){
      const mesh=group.children[1]
      group.remove(mesh);mesh.geometry.dispose()
    }
    const a=u-rules.halfLength,b=u+rules.halfLength,w=bayWidth(job)
    ribbon(a,b,-w,w,mat)
    for(const z of [-w,w])ribbon(a,b,z-.1,z+.1,line)
    for(const p of [a,b])ribbon(p,p+.25,-w,w,line)
    const pick=job.phase==='pickup'
    mat.color.setHex(pick?0xffbb22:0x33faca);line.color.copy(mat.color)
    const hitch=pick&&job.order
    label.scale.set(hitch?4.2:10,hitch?1.05:2.5,1)
    label.position.set(hitch?-u+6:-b,hitch?5.1:4.7,jobRoad(job,b))
    const c=canvas.getContext('2d')
    c.fillStyle='#0d2131';c.fillRect(0,0,512,128)
    c.textAlign='center';c.fillStyle=pick?'#ffbc35':'#47ffd5';c.font='bold 34px Arial'
    c.fillText(pick?(job.order?'REVERSE · K':'PICKUP'):'DELIVERY',256,45)
    c.fillStyle='white';c.font='bold 50px Arial';c.fillText(bayName(job),256,102)
    map.needsUpdate=true
  }
}