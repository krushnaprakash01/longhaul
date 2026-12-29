import {inTunnel,local,sector} from '../world/route.js'
import * as T from '../../vendor/three.module.min.js'
import {config} from '../config.js'
import {panorama} from './sky.js'
import {wetRoad} from './wet.js'

function shade(material,quality,night,water){
  const glove=material.name==='Driving leather'
  const road=material.name==='Pavement'
  const lamps=material.name==='Lanterns'
  const samples=quality.mist
  material.onBeforeCompile=T.Material.prototype.onBeforeCompile
  material.customProgramCacheKey=T.Material.prototype.customProgramCacheKey
  material.needsUpdate=true
  const shop=material.name==='Shopfront'
  if(!glove&&!road&&!lamps&&!samples&&!shop)return
  material.customProgramCacheKey=()=>[material.name,samples].join('-')
  material.onBeforeCompile=shader=>{
    shader.uniforms.dusk=night;shader.uniforms.wetLevel=water
    shader.vertexShader='varying vec3 site;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      vec4 location4=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        location4=instanceMatrix*location4;
      #endif
      site=(modelMatrix*location4).xyz;
      #include <project_vertex>`)
    shader.fragmentShader='uniform float wetLevel; uniform float dusk; varying vec3 site;\n'+shader.fragmentShader
    if(glove)shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      // Soft instrument bounce on the backs of the hands.
      float facing=.37+.63*max(0.,dot(normal,normalize(vec3(-.26,.62,.74))));
      outgoingLight+=diffuseColor.rgb*(.12+.76*dusk)*facing*vec3(.84,.95,1.1);
      #include <opaque_fragment>`)
    if(road){
      shader.vertexShader='attribute float covered; varying float enclosed; attribute float lateralOffset; varying float lateralRoad;\n'+shader.vertexShader.replace('#include <project_vertex>','enclosed=covered; lateralRoad=lateralOffset;\n#include <project_vertex>')
      shader.fragmentShader='varying float enclosed; varying float lateralRoad;\n'+shader.fragmentShader
    }
    if(road)shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float across=lateralRoad;
      float along=mod(site.x+20.,40.)-20.;
      float lateral=abs(across-7.5)-3.8;
      float lamp=exp(-.015*along*along-.024*lateral*lateral);

      outgoingLight*=.96+.04*smoothstep(0.,.44,abs(abs(mod(across+1.9,3.8)-1.9)-.94));
      if(enclosed<.5){
        float wash=sin(site.x*.23+across*.6)*sin(site.x*.061-across*2.4);
        float rut=1.-smoothstep(.12,.46,abs(abs(mod(across+1.9,3.8)-1.9)-.98));
        float wet=wetLevel*smoothstep(-.75,.85,wash+.31*rut);
        outgoingLight*=1.+.055*wash-.055*rut-.24*wet;
        outgoingLight+=vec3(.078,.096,.12)*wet*pow(1.-abs(normalize(vViewPosition).y),2.);
      }
      if(enclosed>.5){
        float gap=mod(site.x+8.,16.)-8.;
        float pool=exp(-.042*gap*gap-.049*pow(abs(abs(across-7.5)-5.7),2.));
        outgoingLight=outgoingLight*.48+diffuseColor.rgb*(.17+1.35*pool*vec3(1.,.82,.55));
      }
      outgoingLight+=dusk*lamp*diffuseColor.rgb*vec3(1.2,.81,.44);
      #include <opaque_fragment>`)
    if(shop)shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      outgoingLight+=dusk*diffuseColor.rgb*vec3(.93,.78,.56);
      #include <opaque_fragment>`)
    if(lamps)shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      outgoingLight+=diffuseColor.rgb*(.48+dusk*vec3(5.,3.7,1.45));
      #include <opaque_fragment>`)
    if(samples)shader.fragmentShader=shader.fragmentShader.replace('#include <fog_fragment>',`
      #include <fog_fragment>
      #ifdef USE_FOG
        vec3 ray=site-cameraPosition;
        float range=min(length(ray),240.);
        // Four parallel midpoints per group, preserving all 4 or 8 samples.
        vec3 delta=ray/float(${samples});
        // Only the angle increment depends on this ray. Advance both
        // harmonics together by a complex rotation at every midpoint.
        vec2 inc=vec2(dot(delta.xz,vec2(.061,.107)),dot(delta.xz,vec2(.34,-.12)));
        vec2 phase=vec2(dot(cameraPosition.xz,vec2(.061,.107)),dot(cameraPosition.xz,vec2(.34,-.12)))+.5*inc;
        vec2 cs=cos(phase),sn=sin(phase),dc=cos(inc),ds=sin(inc);
        vec4 sum=vec4(0.);
        for(int i=0;i<${samples};i+=4){
          vec4 t=vec4(.5,1.5,2.5,3.5)+float(i);
          vec4 y=cameraPosition.y+t*delta.y;
          vec4 waves;
          for(int k=0;k<4;k++){
            waves[k]=.68+dot(sn,vec2(.24,.08));
            vec2 nextSin=sn*dc+cs*ds;
            cs=cs*dc-sn*ds;
            sn=nextSin;
          }
          sum+=waves*exp(-.19*max(y,vec4(0.)));
        }
        float density=dot(sum,vec4(1.));
        float haze=1.-exp(-density*range*${config.world.mistDensity}/float(${samples}));
        gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,haze);
      #endif`)
  }
}

export function lighting(renderer,scene,cab,q){
  const sun=scene.children.find(o=>o.isDirectionalLight)
  const hemi=scene.children.find(o=>o.isHemisphereLight)
  const night={value:0},water={value:0}
  const processed=new Set()
  renderer.toneMapping=T.ACESFilmicToneMapping
  // Inline contrast and saturation grade, avoiding a full-screen post pass.
  if(!T.ShaderChunk.tonemapping_fragment.includes("1.065"))T.ShaderChunk.tonemapping_fragment+='\n#ifdef TONE_MAPPING\n gl_FragColor.rgb=clamp(mix(vec3(dot(gl_FragColor.rgb,vec3(.2126,.7152,.0722))),gl_FragColor.rgb,1.065)*1.025-.004,0.,1.);\n#endif\n'
  renderer.shadowMap.enabled=!!q.shadow
  renderer.shadowMap.type=T.PCFSoftShadowMap
  sun.castShadow=false
  if(q.shadow){
    sun.castShadow=true
    const r=q.shadowSpan
    Object.assign(sun.shadow.camera,{left:-r,right:r,bottom:-r,top:r,near:1,far:240})
    sun.shadow.camera.updateProjectionMatrix()
    sun.shadow.intensity=.55
    sun.shadow.mapSize.set(q.shadow,q.shadow)
    sun.shadow.bias=-.00019
    sun.shadow.normalBias=.035

  }
  scene.add(sun.target)
  function prepare(root){root.traverse(o=>{
    if(!o.isMesh)return
    const m=o.material
    if(m.isMeshStandardMaterial||m.isMeshLambertMaterial){
      o.castShadow=!!q.shadow&&m.name!=='Horizon'&&m.name!=='Pavement'&&m.name!=='Grass'
      o.receiveShadow=!!q.shadow&&m.name!=='Horizon'
      // Opaque objects near the driver populate depth before the landscape.
      if(m.name==='Pavement')o.renderOrder=1
      if(m.name==='Horizon')o.renderOrder=3
      if(!processed.has(m)){shade(m,q,night,water);processed.add(m)}
    }
  })}
  prepare(scene)
  const wet=q.reflection?wetRoad(scene,q.reflection):null
  const beam=new T.SpotLight(0xfff4d7,0,65,.39,.65,1.35)
  beam.position.set(-5.3,1.1,0);beam.target.position.set(-25,0,0)
  cab.add(beam,beam.target)
  const direction=new T.Vector3()
  const dash=scene.getObjectByName('Cabin'),wheel=scene.getObjectByName('Steering')
  let active
  function time(name){
    const p=config.times[name]
    const old=scene.environment
    scene.environment=scene.background=panorama(q.hdr,p)
    old?.dispose()
    scene.environmentIntensity=p.ibl
    active=name
    dash.material.emissive.setRGB(.012*p.lamps,.019*p.lamps,.031*p.lamps)
    wheel.material.emissive.setRGB(.024*p.lamps,.031*p.lamps,.045*p.lamps)
    renderer.toneMappingExposure=p.exposure
    scene.fog.color.setHex(p.fog)
    night.value=p.lamps
    direction.set(...p.direction).normalize().multiplyScalar(105)
    sun.color.setRGB(...p.sun);sun.intensity=p.power
    hemi.color.setHex(p.fill);hemi.intensity=p.ambient
    hemi.groundColor.setHex(p.floor)
  }
  function tick(x,z,lights,rain=0){
    sun.target.position.set(x,0,z)
    sun.position.copy(sun.target.position).add(direction)
    const span=config.route.tunnels[sector(-x)],t=local(-x)
    const shade=inTunnel(-x)?Math.min(1,(t-span[0])/15,(span[1]-t)/15):0
    const p=config.times[active]
    sun.intensity=p.power*(1-.92*shade)*(1-rain*.3)
    scene.backgroundIntensity=1-.23*rain
    scene.fog.near=config.world.hazeStart-rain*53
    scene.fog.far=config.world.visibility-rain*65
    hemi.intensity=p.ambient*(1-.47*shade)+shade*(.34+.28*Math.cos(x*Math.PI/8))
    scene.environmentIntensity=p.ibl*(1-.55*shade)
    beam.intensity=lights?(active==='Night'?410:85):0
    water.value=rain*.5;wet?.(x,z)
  }
  function dispose(){
    wet?.dispose()
    cab.remove(beam,beam.target)
    sun.shadow.map?.dispose()
    sun.shadow.map=null
    scene.environment?.dispose()
    scene.environment=scene.background=null
    for(const material of processed)material.dispose()
  }
  return {time,tick,dispose,prepare}
}