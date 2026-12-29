import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const html=readFileSync(new URL('../Play Longhaul.html',import.meta.url),'utf8')
assert.ok(!html.includes('Starting WebGL')&&!html.includes('id="farmDrive"'))
assert.ok(html.indexOf('id="preferences"')<html.indexOf('OpenStreetMap contributors'))
const imports=JSON.parse(html.split('<script type="importmap">')[1].split('</script>')[0]).imports
for(const src of Object.values(imports)){
  const code=Buffer.from(src.split(',')[1],'base64').toString()
  for(const [,target] of code.matchAll(/from ['"](longhaul\/[^'"]+)['"]/g))assert.ok(imports[target],target)
}
const stage=html.split('<script>')[1].split('</script>')[0]
const nodes={splash:{classList:{add(){}},remove(){this.done=true}},stage:{},fill:{style:{}},percent:{}}
let clock=0
const window={}
runInNewContext(stage,{window,document:{getElementById:id=>nodes[id]},performance:{now:()=>clock},setTimeout(fn,ms){clock+=ms;fn()}})
const main=Buffer.from(imports['longhaul/src/main.js'].split(',')[1],'base64').toString()
let last=0
for(const [,n,label] of main.matchAll(/window\.boot\?\.\((\d+),'([^']+)'\)/g)){
  await window.boot(+n,label)
  assert.ok(+n>last&&!nodes.splash.done)
  assert.equal(nodes.percent.textContent,n+'%')
  last=+n
}
assert.equal(last,91)
await window.boot(100,'Ready')
assert.ok(nodes.splash.done&&clock>=1700)
console.log('Bundled import map, intro progression, minimum time and menu credits passed')
