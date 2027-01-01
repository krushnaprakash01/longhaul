import {closure,spur} from '../world/network.js'
import {laneShift} from './flow.js'
import {indian,coachwork,wheelGeometry} from './coachwork.js'
import {config} from '../config.js'
import * as T from '../../vendor/three.module.min.js'
import {ghat,dirtPath,rural,roadHeight,centre,tangent} from '../world/route.js'

export function trafficModels(scene,count){
  const paint=[0x2977aa,0xa43b33,0xd1c3a4,0x34445a,0xe4e4de,0x458274,0xc88930]
  const batches=[]
  function batch(geometry,material,n=count){
    const mesh=new T.InstancedMesh(geometry,material,n)
    mesh.frustumCulled=false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    scene.add(mesh);batches.push(mesh)
    return mesh
  }
  const enamel=new T.MeshStandardMaterial({vertexColors:true,roughness:.32,metalness:.34})
  const fittings=new T.MeshStandardMaterial({vertexColors:true,roughness:.45,metalness:.23})
  const types=[0,1,2].map(type=>[false,true].map(near=>{
    const [painted,fixed]=coachwork(type,near)
    return [batch(painted,enamel),batch(fixed,fittings)]
  }))
  const indianFleet=[3,4,5,6].map(type=>[false,true].map(near=>batch(indian(type,near),fittings)))
  const simple=batch(new T.CylinderGeometry(.34,.34,.21,7).rotateX(Math.PI/2),new T.MeshLambertMaterial({color:0x1d2023}),count*4)
  const sides=[-1,1]
  const axles=[
    [[-1.02,.237,0,.15],[.85,.237,.59,.17]],
    [[-.76,.299,0,.115],[.745,.299,0,.13]],
    [[-1.29,.44,.75,.24],[.99,.696,.748,.41]],
    [[-3.42,.517,1.09,.31],[3.48,.517,1.09,.31]]]
  const tires=batch(wheelGeometry(),fittings,count*4)
  const lamps=batch(new T.BoxGeometry(),new T.MeshBasicMaterial(),count*4)
  const root=new T.Object3D(),part=new T.Object3D(),color=new T.Color()
  let visibleTo=1
  function add(mesh,hex,x,y,z,w,h,d,rotation=0){
    mesh.layers.mask|=visibleTo
    part.position.set(x,y,z);part.rotation.z=rotation
    part.scale.set(w,h,d);part.updateMatrix()
    mesh.setMatrixAt(mesh.count,part.matrix.premultiply(root.matrix))
    if(hex!==null)mesh.setColorAt(mesh.count,color.setHex(hex))
    mesh.count++
  }
  const rearView=new T.Frustum(),frustum=new T.Frustum(),clip=new T.Matrix4(),bounds=new T.Sphere()
  return (cars,a,night,x,z,eye=null,rearEye=null)=>{
    if(eye&&rearEye)rearView.setFromProjectionMatrix(clip.multiplyMatrices(rearEye.projectionMatrix,rearEye.matrixWorldInverse))
    // Simulation, contact checks, lights and navigation retain the full fleet.
    if(eye)frustum.setFromProjectionMatrix(clip.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse))
    for(const batch of batches){
      batch.count=0
      batch.layers.mask=0
      batch.position.set(x,0,z)
    }
    for(let i=0;i<cars.length;i++){
      const car=cars[i],u=car.last+(car.u-car.last)*a
      const road=car.dir===1&&closure(u)?spur:car.farm?dirtPath:centre
      const lateral=road(u)+car.lane+laneShift(car,u)
      const dist2=(u+x)**2+(lateral-z)**2
      if(dist2>config.world.trafficRange**2)continue
      const van=car.van
      root.position.set(-u-x,0,lateral-z)
      if(rural||car.farm||ghat(u)){
        const nose=roadHeight(u+car.dir*1.4,lateral+1),rear=roadHeight(u-car.dir*1.4,lateral+1)
        root.position.y=(nose+rear)*.5
        root.rotation.z=(rear-nose)/2.8
      }else root.rotation.z=0
      visibleTo=1
      if(eye){
        bounds.center.set(-u,root.position.y+1.8,lateral)
        bounds.radius=Math.max(10,(car.a||0)+4)
        // Main and rear cameras use layers 1 and 3 respectively.
        // A batch that belongs to only one view need not be drawn twice.
        visibleTo=(frustum.intersectsSphere(bounds)?2:0)|(rearEye&&rearView.intersectsSphere(bounds)?8:0)
        if(!visibleTo)continue
        if(!rearEye)visibleTo=1
      }
      root.rotation.y=(car.outer?Math.atan2(car.s,car.c):tangent(road,u))+(car.dir<0?Math.PI:0)
      root.updateMatrix()
      const near=dist2<=config.performance.trafficDetail**2
      if(car.type>=3){
        const model=indianFleet[car.type-3][+near]
        model.layers.mask|=visibleTo
        model.setMatrixAt(model.count++,root.matrix)
        const bus=car.type===6,moto=car.type===4,tractor=car.type===5
        for(const [ax,r,track,width] of axles[car.type-3]){
          for(const sign of sides){
            if(!track&&sign===1)continue
            add(near?tires:simple,null,ax,r,sign*track,r/.34,r/.34,width/.21,near?car.dir*u/r:0)
          }
        }
        if(near||night||car.braking)for(const sign of sides){
          if(moto&&sign===1)continue
          const side=moto?0:sign*(car.b-.24)
          add(lamps,night?0xffffd9:0xd7e4df,moto?-.779:tractor?-1.813:-car.a,bus?.99:moto?.99:tractor?1.31:.64,side,.083,.14,bus?.34:.15)
          add(lamps,car.braking?0xff4221:night?0xff2617:0x9e1515,moto?.953:tractor?1.75:car.a,bus?1.12:tractor?1.49:.77,side,.07,bus?.32:.13,.18)
        }
        continue
      }
      const [body,trim]=types[car.type??(van?2:i%2)][+near]
      body.layers.mask|=visibleTo;trim.layers.mask|=visibleTo
      body.setColorAt(body.count,color.setHex(paint[i%paint.length]))
      body.setMatrixAt(body.count++,root.matrix)
      trim.setMatrixAt(trim.count++,root.matrix)
      for(const side of [-1,1]){
        if(near)for(const ax of [-1,1])add(tires,null,ax*car.a*.64,.34,side*(car.b-.064),1,1,1,car.dir*u/.34)
        if(near||night||car.braking){
          add(lamps,night?0xffffdc:0xc2d1d7,-car.a+.014,van?.92:.76,side*.65,.104,.113,.38)
          add(lamps,car.braking?0xff4a28:night?0xff2516:0x9b191b,car.a-.014,van?1.04:.872,side*.692,.101,van?.53:.136,van?.15:.39)
        }
      }
    }
    for(const mesh of batches){
      mesh.visible=mesh.count>0
      if(!mesh.visible)continue
      // Only upload the active prefix. The backing arrays cover peak traffic.
      mesh.instanceMatrix.clearUpdateRanges()
      mesh.instanceMatrix.addUpdateRange(0,mesh.count*16)
      mesh.instanceMatrix.needsUpdate=true
      if(mesh.instanceColor){
        mesh.instanceColor.clearUpdateRanges()
        mesh.instanceColor.addUpdateRange(0,mesh.count*3)
        mesh.instanceColor.needsUpdate=true
      }
    }
  }
}
