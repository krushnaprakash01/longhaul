// Offline review of self-contained, uncompressed glTF 2.0 assets.
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {Box3, Matrix4, Quaternion, Vector3} from '../vendor/three.module.min.js'

export const limits = {
  exterior: {triangles: 14000, draws: 4, pixels: 3*1024**2, bytes: 4*1024**2},
  cockpit: {triangles: 9000, draws: 3, pixels: 3*1024**2, bytes: 3*1024**2}
}

function pixels(b) {
  if (b.subarray(1,4).toString()==='PNG') return b.readUInt32BE(16)*b.readUInt32BE(20)
  if (b.readUInt16BE(0)===0xffd8) {
    for(let i=2;i+9<b.length && b[i]===255;) {
      if([192,193,194].includes(b[i+1])) return b.readUInt16BE(i+5)*b.readUInt16BE(i+7)
      i+=2+b.readUInt16BE(i+2)
    }
  }
  throw Error('Use embedded PNG or JPEG images')
}

export function review(b, part, names) {
  if(!Object.hasOwn(limits,part)) throw Error('Choose exterior or cockpit')
  if(b.toString('ascii',0,4)!=='glTF'||b.readUInt32LE(4)!==2||b.readUInt32LE(8)!==b.length||
    b.toString('ascii',16,20)!=='JSON') throw Error('Invalid GLB header')
  const end=20+b.readUInt32LE(12), g=JSON.parse(b.toString('utf8',20,end))
  if(g.buffers.length!==1||g.buffers[0].uri||b.toString('ascii',end+4,end+8)!=='BIN\0'||
     end+8+b.readUInt32LE(end)!==b.length) throw Error('Expected embedded binary data')
  if(g.extensionsRequired?.length||g.extensionsUsed?.some(x=>/draco|meshopt|instancing|basisu/.test(x)))
    throw Error('Export plain GLB without compression or instancing extensions')
  const stats={triangles:0,draws:0,pixels:0,bytes:b.length}
  for(const image of g.images??[]) {
    if(image.uri) throw Error('External textures are unsupported')
    const v=g.bufferViews[image.bufferView],start=end+8+(v.byteOffset??0)
    stats.pixels+=pixels(b.subarray(start,start+v.byteLength))
  }
  const bounds=new Box3(), visited=new Set()
  function walk(id,parent) {
    if(visited.has(id)) throw Error('Repeated node or cycle')
    visited.add(id)
    const n=g.nodes[id], local=n.matrix?new Matrix4().fromArray(n.matrix):
      new Matrix4().compose(new Vector3(...(n.translation??[])),new Quaternion(...(n.rotation??[])),new Vector3(...(n.scale??[1,1,1])))
    const world=parent.clone().multiply(local)
    if(n.mesh!=null&&(!names||names.includes(n.name))) {
      for(const p of g.meshes[n.mesh].primitives) {
        const pos=g.accessors[p.attributes.POSITION],count=g.accessors[p.indices??p.attributes.POSITION].count
        if((p.mode??4)!==4||!Number.isSafeInteger(count)||count<=0||count%3) throw Error('Expected triangles')
        stats.triangles+=count/3
        stats.draws++
        bounds.union(new Box3(new Vector3().fromArray(pos.min),new Vector3().fromArray(pos.max)).applyMatrix4(world))
      }
    }
    for(const child of n.children??[]) walk(child,world)
  }
  for(const root of g.scenes[g.scene??0].nodes) walk(root,new Matrix4())
  if(!stats.draws||bounds.isEmpty()) throw Error('No usable geometry')
  const size=bounds.getSize(new Vector3()).toArray().map(x=>Number(x.toFixed(3)))
  const over=Object.keys(stats).filter(k=>stats[k]>limits[part][k])
  return {part,stats,sizeMetresXYZ:size,over}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href) {
  const [, ,part,file]=process.argv
  if(!file) throw Error('Usage: node tools/truck-budget.mjs exterior|cockpit model.glb')
  const report=review(readFileSync(file),part)
  console.log(report)
  if(report.over.length) process.exitCode=1
}
