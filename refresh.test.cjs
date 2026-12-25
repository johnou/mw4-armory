'use strict'
const assert = require('node:assert/strict')
const {names,read,plan,validate} = require('./refresh.cjs')

async function test(){
  const data=read()
  validate(data,data)
  const index=rows=>rows.map((d,i)=>
    `<tr><th><a href="/data/${names[i]}.json">file</a></th><td><time datetime="${d.meta.updated}"></time></td></tr>`
  ).join('')
  let requests=0
  assert.equal((await plan(data,async()=>{requests++;return index(data)})).size,0)
  assert.equal(requests,1)
  const fresh=structuredClone(data)
  fresh[2].meta.updated=fresh[3].meta.updated='2099-12-01'
  fresh[2].weapons.warlord.ads+=1
  const get=async url=>{
    if(url.endsWith('/ai/'))return index(fresh)
    const i=names.findIndex(n=>url.endsWith('/data/'+n+'.json'))
    assert([2,3].includes(i))
    return JSON.stringify(fresh[i])
  }
  assert.deepEqual([...(await plan(data,get)).keys()],names.slice(2,4))
  await assert.rejects(plan(data,async()=>'<html></html>'),/No valid date/)
  await assert.rejects(plan(data,async url=>url.endsWith('stats.json')?JSON.stringify(data[2]):get(url)),/disagree/)
  for(const [mutate,why] of [
    [d=>{d[2].meta.updated='1990-01-01'},/backwards/],
    [d=>{d[3].builds=[]},/coverage/],
    [d=>{d[2].weapons.warlord.ads='broken'},/Invalid stat/],
    [d=>{d[2].stats[0].name='<tag>'},/Markup/],
    [d=>{d[3].meta.sources[0].url='invalid:'},/Invalid source/]
  ]){
    const bad=structuredClone(fresh)
    mutate(bad)
    await assert.rejects(plan(data,async url=>url.endsWith('/ai/')?index(bad):
      JSON.stringify(bad[names.findIndex(n=>url.endsWith(n+'.json'))])),why)
  }
  console.log('Refresh checks passed for unchanged, new, stale, malformed and incomplete data')
}
test().catch(error=>{console.error(error);process.exitCode=1})
