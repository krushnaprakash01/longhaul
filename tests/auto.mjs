import assert from 'node:assert/strict'
import {graphicsProfile,autoTuner} from '../src/ui/menu.js'
import {config} from '../src/config.js'
for(const [name,mobile,level] of [
 ['Intel(R) UHD Graphics',false,1],['NVIDIA GeForce GTX 1650',false,2],
 ['NVIDIA GeForce RTX 4070 Laptop GPU',false,3],['AMD Radeon RX 6600',false,2],
 ['AMD Radeon RX 7900 XT',false,3],['Adreno 740',true,0],['',false,1],['SwiftShader',false,0]
])assert.equal(graphicsProfile(name,mobile)[0],level,name)
let tune=autoTuner(config.auto,3),level=2
for(let i=1;i<=15;i++)level=tune(level,60,i)
assert.equal(level,3)
for(let i=1;i<=6;i++)level=tune(level,20,i)
assert.equal(level,2)
for(let i=1;i<=60;i++)level=tune(level,60,i)
assert.equal(level,2)
const moving=autoTuner(config.auto,2)
for(let i=1;i<=30;i++)assert.equal(moving(1,60,i,true),1)
assert.equal(moving(1,60,31,false),2)
console.log('Graphics profile and sustained FPS tests passed')
