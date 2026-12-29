import * as T from '../vendor/three.module.min.js'

// Temporary scale study. X runs from nose to trailer doors.
export function studio(){
  const scene=new T.Scene()
  scene.add(new T.HemisphereLight(0xeef7ff,0xb0baca,1.65))
  const sun=new T.DirectionalLight(0xffecd7,2.35)
  sun.position.set(-6,10,4)
  scene.add(sun)
  const tractor=new T.Group(), trailer=new T.Group()
  scene.add(tractor,trailer)
  const boxes=[],wheels=[]
  const dark=0x18212b, paint=0xf67c15, trim=0x8898a6, white=0xe0e7eb
  const box=(color,x,y,z,w,h,d)=>boxes.push([color,x,y,z,w,h,d])
  box(0x090e15,-5.4,.045,0,5.9,.02,2.7)
  box(0x090e15,2,.045,0,12.8,.02,2.7)
  box(dark,-5.2,.89,0,6.2,.4,2.15)
  box(paint,-7,1.65,0,2.6,1.24,2.48)
  box(paint,-6.9,2.88,0,2.36,1.5,2.44)
  box(paint,-6.74,3.76,0,2,.3,2.25)
  box(0x193344,-8.1,2.74,0,.06,1,2.32)
  box(dark,-8.32,1.57,0,.08,1,1.48)
  for(let i=0;i<5;i++)box(trim,-8.374,1.21+i*.17,0,.04,.035,1.37)
  box(paint,-8.15,.77,0,.42,.49,2.46)
  box(dark,1.95,1.17,0,12.8,.29,2.35)
  box(white,1.95,2.68,0,12.8,2.74,2.52)
  for(const s of [-1,1]){
    box(0x193344,-7.23,2.74,s*1.23,1.45,.98,.04)
    box(0xfff7cc,-8.37,.86,s*.96,.05,.18,.45)
    box(trim,-5.06,.77,s*.98,1.04,.62,.49)
    box(trim,1.95,1.38,s*1.27,12.82,.14,.04)
    box(0x25394e,1.95,2.11,s*1.27,12.82,.34,.04)
    box(paint,1.95,2.38,s*1.27,12.82,.09,.04)
    for(const x of [-7.04,-4,-2.68,5,6.26,7.52]){
      wheels.push([0x101318,x,.56,s*1.09,1.1,.41,1.1])
      wheels.push([trim,x,.56,s*1.31,.65,.05,.65])
      wheels.push([dark,x,.56,s*1.35,.31,.05,.31])
    }
  }
  const fronts=[]
  for(const group of [tractor,trailer]){
  for(const [geo,all,angle] of [[new T.BoxGeometry(),boxes,0],[new T.CylinderGeometry(.5,.5,1,24),wheels,Math.PI/2]]){
    const items=all.filter(row=>(row[1]<-2.5)===(group===tractor))
    const mesh=new T.InstancedMesh(geo,new T.MeshLambertMaterial(),items.length)
    const obj=new T.Object3D()
    obj.rotation.x=angle
    items.forEach(([color,x,y,z,w,h,d],i)=>{
      obj.position.set(x+3.34,y,z)
      if(x===-7.04)fronts.push({mesh,i,y,z,w,h,d})
      obj.scale.set(w,h,d)
      obj.updateMatrix()
      mesh.setMatrixAt(i,obj.matrix)
      mesh.setColorAt(i,new T.Color(color))
    })
    group.add(mesh)
  }
  }
  const wheel=new T.Object3D()
  function pose(x,z,yaw,tail,steer){
    tractor.position.set(x,0,z)
    trailer.position.copy(tractor.position)
    tractor.rotation.y=yaw
    trailer.rotation.y=tail
    for(const {mesh,i,y,z,w,h,d} of fronts){
      const side=Math.sign(z)*1.09, off=z-side
      wheel.position.set(-3.7+off*Math.sin(steer),y,side+off*Math.cos(steer))
      wheel.rotation.set(Math.PI/2,steer,0,'YXZ')
      wheel.scale.set(w,h,d)
      wheel.updateMatrix()
      mesh.setMatrixAt(i,wheel.matrix)
      mesh.instanceMatrix.needsUpdate=true
    }
  }
  return {scene,pose}
}

