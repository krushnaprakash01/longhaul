// Bundle the pinned ES modules and GLB into a single server-free HTML file.
import {readFileSync,writeFileSync} from 'node:fs'
import {posix} from 'node:path'
const read=p=>readFileSync(p,'utf8')
const imports={}
function bundle(file){
  const key='longhaul/'+file
  if(key in imports)return key
  imports[key]=''
  const source=read(file).replace(/(\bfrom\s*['"])(\.\.?\/[^'"]+\.js)(['"])/g,
    (_,prefix,path,quote)=>prefix+bundle(posix.join(posix.dirname(file),path))+quote)
    .replace("'./assets/models/longhaul.glb'","document.getElementById('model').textContent")
  imports[key]='data:text/javascript;base64,'+Buffer.from(source).toString('base64')
  return key
}
const entry=bundle('src/main.js')
const glb='data:model/gltf-binary;base64,'+readFileSync('assets/models/longhaul.glb').toString('base64')
const music='data:audio/wav;base64,'+readFileSync('assets/audio/m18.wav').toString('base64')
const engines=['idle','pull'].map(id=>'<script type="application/octet-stream" id="'+id+'">data:audio/wav;base64,'+readFileSync('assets/audio/'+id+'.wav').toString('base64')+'</script>').join('')
const html=read('index.html').replace('<link rel="stylesheet" href="style.css">','<style>'+read('style.css')+'</style>')
  .replace('./src/main.js',entry)
  .replace('<script type="module">',engines+'<!--'+read('vendor/LICENSE')+'-->\n<script type="importmap">'+JSON.stringify({imports})+'</script>\n<script id="soundtrack" type="application/octet-stream">'+music+'</script><script id="model" type="application/octet-stream">'+glb+'</script>\n<script type="module">')
writeFileSync('Play Longhaul.html',html)
console.log(Object.keys(imports),html.length)