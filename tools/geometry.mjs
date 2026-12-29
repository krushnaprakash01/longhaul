import {Scene,PerspectiveCamera,Frustum,Matrix4} from '../vendor/three.module.min.js'
const ctx=new Proxy({createImageData:(w,h)=>({data:new Uint8Array(w*h*4)})},{get:(o,k)=>o[k]||(()=>{})})
globalThis.document={createElement:()=>({getContext:()=>ctx})}
import {pathToFileURL} from 'node:url'
import {resolve,sep} from 'node:path'
for(const root of [...process.argv.slice(2).map(p=>pathToFileURL(resolve(p)+sep).href),'../']){
 const {highway}=await import(root+'src/world/highway.js')
 const {centre,tangent,setRural,starts}=await import(root+'src/world/route.js')
 const {config}=await import(root+'src/config.js')
 const scene=new Scene(),move=highway(scene),cam=new PerspectiveCamera(78,16/9,.04,config.world.visibility+65)
 for(const [name,base] of [['Shegaon',0],['Pune',starts[config.route.cities.indexOf('Pune')]],['MH',4000],['Khamgaon',starts.at(-2)],['Village',0]]){
 setRural(name==='Village')
 let calls=0,tris=0,n=0
 for(let u=base;u<base+(name==='Khamgaon'?18400:1000);u+=(name==='Khamgaon'?46:10)){
 const a=tangent(centre,u),z=centre(u)
 move(-u,z);scene.updateMatrixWorld()
 cam.position.set(-u,2.94,z);cam.lookAt(-u-Math.cos(a),2.54,z+Math.sin(a));cam.updateMatrixWorld()
 const f=new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
 scene.traverseVisible(m=>{
  if(!m.isMesh||!f.intersectsObject(m))return
  const g=m.geometry,count=m.isInstancedMesh?m.count:1
  if(count)calls++
  tris+=count*(g.index?.count||g.attributes.position.count)/3
 })
 n++
 }
 console.log(root,name, calls/n,Math.round(tris/n))
 }
}
