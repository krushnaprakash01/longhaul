import * as T from '../../vendor/three.module.min.js'
import {Reflector} from '../../vendor/Reflector.js'
import {rise,onDirt,rural,gravel,stretch,centre,branch,local} from '../world/route.js'

// A single reflected view shared across the carriageways and both ramps.
export function wetRoad(scene,size){
  const geometry=new T.BufferGeometry()
  const materialSource=Reflector.ReflectorShader
  const shader={...materialSource,
    vertexShader:'varying vec3 pavement;\n'+materialSource.vertexShader.replace('vUv =','pavement=(modelMatrix*vec4(position,1.)).xyz; vUv ='),
    fragmentShader:'varying vec3 pavement;\n'+materialSource.fragmentShader
      .replace('vec4 base = texture2DProj( tDiffuse, vUv );',`
        vec2 uv=vUv.xy/vUv.w;
        float ripple=sin(pavement.x*23.+sin(pavement.z*5.));
        vec2 d=vec2(.0015,.0025);
        uv.y+=.0017*ripple;
        vec3 reflected=(texture2D(tDiffuse,uv+d).rgb+texture2D(tDiffuse,uv-d).rgb+texture2D(tDiffuse,uv).rgb)*.3333;
        float dist=distance(cameraPosition,pavement);
        float grazing=1.-clamp(abs(cameraPosition.y)/max(.1,dist),0.,1.);
        float wetness=.68+.19*sin(pavement.z*1.8+.3*sin(pavement.x))+.1*ripple;
      `)
      .replace('vec4( blendOverlay( base.rgb, color ), 1.0 )','vec4(reflected,wetness*(.006+.045*grazing*grazing)*(1.-smoothstep(55.,87.,dist)))')
  }
  const plane=new Reflector(geometry,{textureWidth:size,textureHeight:Math.round(size*9/16),multisample:0,shader})
  plane.rotation.x=-Math.PI/2
  plane.position.y=-.003
  plane.layers.set(1)
  plane.material.transparent=true
  plane.material.depthWrite=false
  plane.frustumCulled=false
  plane.renderOrder=1
  scene.add(plane)
  let last=null,wasRural
  const buffer=new T.BufferAttribute(new Float32Array(72*3*6*3),3).setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('position',buffer)
  function update(x,z){
    plane.visible=!onDirt(-x,z)&&!gravel(-x)
    if(!plane.visible)return
    const mid=Math.round(-x/20)*20
    if(mid===last&&wasRural===rural)return
    last=mid;wasRural=rural
    let index=0
    function strip(u,fn,l,r){
      const a=fn(u),b=fn(u+4)
      for(const [p,z] of [[u,a+l],[u+4,b+l],[u+4,b+r],[u+4,b+r],[u,a+r],[u,a+l]])buffer.setXYZ(index++,-p,-z,rise(p))
    }
    for(let u=mid-144;u<mid+144;u+=4){
      if(rural){if(!gravel(u)&&stretch(u)!==44)strip(u,centre,-1.8,5.4);continue}
      strip(u,centre,-4,7);strip(u,centre,8,19)
      const t=local(u)
      if(t>=172&&t<508)strip(u,branch,-4,4)
    }
    geometry.setDrawRange(0,index)
    buffer.needsUpdate=true
  }
  update.dispose=()=>{scene.remove(plane);geometry.dispose();plane.dispose()}
  return update
}
