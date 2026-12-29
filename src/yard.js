import * as T from '../vendor/three.module.min.js'
export function yard(scene){
  scene.background=new T.Color(0xc3d9e2)
  scene.fog=new T.Fog(0xc3d9e2,70,245)
  const ground=new T.Mesh(new T.PlaneGeometry(800,800),new T.MeshLambertMaterial({color:0x515c63}))
  ground.rotation.x=-Math.PI/2
  scene.add(ground)
  const marks=new T.Group()
  scene.add(marks)
  const obj=new T.Object3D()
  function batch(geo,rows){
    const mesh=new T.InstancedMesh(geo,new T.MeshLambertMaterial(),rows.length)
    rows.forEach(([color,x,y,z,w,h,d],i)=>{
      obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.updateMatrix()
      mesh.setMatrixAt(i,obj.matrix);mesh.setColorAt(i,new T.Color(color))
    })
    marks.add(mesh)
  }
  const boxes=[],cones=[]
  for(let i=-14;i<=14;i++){
    const x=i*20
    for(const sign of [-1,1]){
      boxes.push([0xffc450,x,.012,sign*5,.001+20,.02,.13])
      boxes.push([0xe2e6e5,x,.012,sign*2,5,.02,.1])
      boxes.push([0xe2e6e5,x,.012,sign*4,.24,.02,2])
      for(const offset of [6,32]){
        const z=sign*offset
        boxes.push([0x252d34,x,.06,z,.65,.12,.65])
        cones.push([0xff5412,x,.54,z,1,.9,1])
        cones.push([0xfff8de,x,.55,z,.62,.16,.62])
      }
    }
    boxes.push([0x626d71,x,.004,0,.06,.006,560])
    boxes.push([0x626d71,0,.004,x,560,.006,.06])
  }
  batch(new T.BoxGeometry(),boxes)
  batch(new T.CylinderGeometry(.045,.3,1,12),cones)
  return (x,z)=>{
    ground.position.set(x,0,z)
    marks.position.set(Math.round(x/20)*20,0,Math.round(z/560)*560)
  }
}