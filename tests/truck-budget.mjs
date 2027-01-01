import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {review} from '../tools/truck-budget.mjs'

const glb=readFileSync(new URL('../assets/models/longhaul.glb',import.meta.url))
const outside=review(glb,'exterior',['Tractor','Trim0'])
const inside=review(glb,'cockpit',['Cabin'])
assert.equal(outside.stats.triangles,6816)
assert.equal(outside.stats.draws,2)
assert.equal(inside.stats.triangles,3984)
assert.deepEqual(inside.sizeMetresXYZ,[2.585,1.851,2.39])
assert.deepEqual(inside.over,[])
assert.deepEqual(review(glb,'cockpit').over,['triangles','draws'])
assert.throws(()=>review(glb.subarray(0,99),'cockpit'),/header/)
assert.throws(()=>review(glb,'cockpit',['absent']),/geometry/)
console.log('Local Deccan meshes and V31 asset checks passed')
