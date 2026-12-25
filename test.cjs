'use strict'
const assert = require('node:assert/strict')
const {execFileSync} = require('node:child_process')
for(const filename of ['codec.test.cjs','optimizer.test.cjs']){
  execFileSync(process.execPath,[filename],{cwd:__dirname,stdio:'inherit'})
}
global.window={}
for(const name of ['database','catalog','engine','codec','optimizer']) require('./'+name+'.js')
const {DATABASE,MW4_CATALOG,MW4_EXTRA_BUILDS,createArmory,OPTIMIZER_PROFILES, optimizeBuilds}=window
const arm=createArmory(DATABASE,MW4_CATALOG,MW4_EXTRA_BUILDS)
const snapshot=arm.builds.find(x=>x.code==='C04-3YJ11-ZY11')
const {values,missing}=arm.calculate(snapshot)
// Compare against the current feed so a balance patch can change the numbers.
for(const key of ['rpm','ads','bv']){
  const expected=Object.values(snapshot.parts).reduce((n,id)=>{
    const row=id===snapshot.parts.apex?DATABASE.stats.apex.warlord:DATABASE.stats.attachments.warlord[id]
    return n*(row?.[key]??1)
  },DATABASE.stats.weapons.warlord[key])
  assert.ok(expected>0 && Math.abs(values[key]-expected)<1e-8)
}
for(const code of ['A09-43QCD-D4HTW-VI11','P02-32TKA-XXLQU-4D11']){
  assert.ok(arm.builds.some(b=>b.code===code&&b.apex&&b.mode==='multiplayer'))
}
assert.deepEqual(missing,[])
assert.equal(arm.codeFor({...snapshot,parts:{apex:'warlord-lumen'}}),'C04-311')
assert.equal(arm.valid('warlord',{apex:'warlord-lumen',laser:'sz-gen-6-peq'}),false)
assert.equal(arm.valid('warlord',{barrel:'no-such-item'}),false)
assert.equal(arm.codeFor({weapon:'warlord',parts:{}}),null)
for(const row of arm.builds){
  assert.ok(arm.valid(row.weapon,row.parts),row.code)
  assert.equal(arm.codeFor(row),row.code)
  assert.ok(Object.values(arm.calculate(row).values).every(Number.isFinite))
}
for(const gun of arm.weapons){
  for(const a of arm.choices.get(gun.id)){
    const row={weapon:gun.id,parts:{[a.type]:a.id}}
    assert.ok(Object.values(arm.calculate(row).values).every(Number.isFinite),a.name)
    const code=arm.codeFor(row)
    if(code)assert.deepEqual(arm.codec.decode(code),row)
  }
}
const supported=arm.weapons.filter(g=>Object.keys(OPTIMIZER_PROFILES).some(key=>optimizeBuilds(arm,g.id,key).length))
console.log(arm.weapons.length,'weapons,',supported.length,'with optimized builds,',arm.parts.size,'parts including Apex')
