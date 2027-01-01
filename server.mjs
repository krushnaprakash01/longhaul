import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'

const files = ['src/world/depot.js','src/ui/studio.js','src/world/avenue.js','src/world/relief.js','src/world/network.js','src/world/interchange.js','src/world/india.js','src/vehicle/coach.js','src/missions/orders.js','index.html','style.css','src/main.js','src/save.js','src/services.js','src/world/plazas.js','src/render/rain.js','src/ui/map.js','src/ui/menu.js','src/audio/mixer.js','assets/audio/m18.wav','assets/audio/idle.wav','assets/audio/pull.wav','src/config.js','src/vehicle/truck.js','src/cameras/view.js',
  'src/render/grain.js','src/render/lighting.js','src/render/sky.js','src/render/wet.js','vendor/Reflector.js','vendor/GLTFLoader.js','vendor/BufferGeometryUtils.js','assets/models/longhaul.glb',
  'src/sim/contact.js','src/traffic/flow.js','src/traffic/models.js','src/traffic/coachwork.js','src/missions/jobs.js','src/missions/bay.js',
  'src/sim/drive.js','src/input/controls.js','src/world/works.js','src/world/districts.js','src/world/people.js','src/world/vidarbha.js','src/world/shegaon.js','src/world/highway.js','src/world/route.js',
  'vendor/three.module.min.js','vendor/three.core.min.js']
const types = {wav:'audio/wav',glb:'model/gltf-binary',html:'text/html',css:'text/css',js:'text/javascript'}
createServer(async (req,res)=>{
  const path=req.url.split('?')[0].slice(1)||'index.html'
  if(files.includes(path)){
    try{
      const data=await readFile(new URL(path,import.meta.url))
      res.writeHead(200,{'Content-Type':types[path.split('.').pop()]+'; charset=utf-8','Cache-Control':'no-cache'})
      return res.end(data)
    }catch{}
  }
  res.writeHead(404).end()
}).listen(Number(process.argv[2]||4192),'127.0.0.1',function(){
  console.log('Open http://127.0.0.1:'+this.address().port+'/   Ctrl+C to stop')
})
