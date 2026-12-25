'use strict'
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const host = 'https://codloadout.gitlab.io'
const names = ['mw4','mw4-community-attachments','mw4-community-stats','mw4-community-builds','mw4-community-tiers']
const filename = name => path.join(__dirname,'data',name+'.json')
const read = () => names.map(name=>JSON.parse(fs.readFileSync(filename(name),'utf8')))
const day = x => typeof x==='string' && /^\d{4}-\d\d-\d\d$/.test(x) &&
  Number.isFinite(Date.parse(x)) && new Date(x).toISOString().slice(0,10)===x

// Parse the date next to each fixed filename. Never follow links from the index.
function datesFrom(index){
  const rows=index.split(/<\/tr>/i)
  return names.map(name=>{
    const row=rows.find(r=>r.includes('/data/'+name+'.json'))
    const stamp=row?.match(/<time\b[^>]*datetime=["']([^"']+)["']/i)?.[1]
    assert(day(stamp),'No valid date in the COD Loadout index for '+name)
    return stamp
  })
}

function validate(data,previous){
  const [game,parts,stats,builds,tiers]=data
  for(const [i,d] of data.entries()){
    assert(day(d.meta.updated) && d.meta.updated>=previous[i].meta.updated,'Stale or invalid date for '+names[i])
    // Public data is only allowed to contain text, never markup or prototype keys.
    JSON.stringify(d,(key,value)=>{
      assert(!['__proto__','prototype','constructor'].includes(key),'Unsafe key')
      if(typeof value==='string') assert(!/[<>]/.test(value),'Markup in '+names[i])
      if(typeof value==='number') assert(Number.isFinite(value))
      return value
    })
    for(const src of d.meta.sources){
      const url=new URL(src.url)
      assert(url.protocol==='https:' && !url.username && !url.password,'Invalid source URL')
    }
  }
  function ids(items){
    assert(Array.isArray(items)&&items.length)
    const keys=new Set()
    for(const x of items){
      assert(typeof x.id==='string' && /^[a-z0-9_-]+$/.test(x.id) && !keys.has(x.id),'Duplicate or invalid ID')
      assert(typeof x.name==='string' && x.name.trim())
      keys.add(x.id)
    }
    return keys
  }
  const guns=ids(game.weapons),classes=ids(game.classes),slots=ids(game.attachmentTypes)
  const partIds=ids(parts.attachments),metrics=ids(stats.stats),groups=ids(stats.groups)
  for(const k of ['perks','equipment','killstreaks'])ids(game[k])
  for(const w of previous[0].weapons)assert(guns.has(w.id),'Weapon removed: '+w.id)
  for(const w of game.weapons){
    assert(classes.has(w.class) && w.attachmentTypes.every(s=>slots.has(s)))
    assert(Object.hasOwn(stats.weapons,w.id),'Missing base stats for '+w.id)
  }
  for(const a of parts.attachments)assert(slots.has(a.type)&&a.weapons.every(id=>guns.has(id)),'Unknown attachment reference')
  for(const s of stats.stats)assert(groups.has(s.group)&&['lower','higher'].includes(s.better)&&
    Number.isInteger(s.decimals)&&s.decimals>=0&&s.decimals<=6)
  function checkStats(values,multiplier){
    for(const [stat,n] of Object.entries(values)){
      assert(metrics.has(stat)&&Number.isFinite(n) && (multiplier?n>0&&n<=20:n>=0),'Invalid stat '+stat)
    }
  }
  for(const [gun,values] of Object.entries(stats.weapons)){
    assert(guns.has(gun)&&Object.keys(values).length>0,'Missing or unknown weapon stats')
    for(const key of Object.keys(previous[2].weapons[gun]||{}))
      assert(Object.hasOwn(values,key),'Missing '+gun+' stat '+key)
    checkStats(values,false)
  }
  for(const [gun,mods] of Object.entries(stats.attachments)){
    assert(guns.has(gun))
    for(const [id,effects] of Object.entries(mods)){
      assert(partIds.has(id),'Unknown attachment '+id)
      checkStats(effects,true)
    }
  }
  for(const [gun,effects] of Object.entries(stats.apex)){assert(guns.has(gun));checkStats(effects,true)}
  for(const row of builds.builds){
    assert(guns.has(row.weapon)&&['dmz','multiplayer'].includes(row.mode),'Unknown build weapon or mode')
    assert(/^[A-Z]\d\d-[1-9A-NP-Z-]+$/.test(row.code),'Invalid build code')
    assert(Object.entries(row.attachments).every(([k,v])=>slots.has(k)&&typeof v==='string'&&v.trim()))
  }
  for(const rate of Object.values(builds.pickRates))assert(Number.isFinite(rate)&&rate>=0&&rate<=100)
  for(const row of tiers.tiers)assert(guns.has(row.weapon)&&typeof row.tier==='string')
  for(const [collection,prior] of [[parts.attachments,previous[1].attachments],[builds.builds,previous[3].builds],
      [tiers.tiers,previous[4].tiers],[Object.keys(stats.attachments),Object.keys(previous[2].attachments)]]){
    assert(collection.length && collection.length>=prior.length*.8,'Unexpected loss of coverage')
  }
}
async function request(url){
  const res=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(25000)})
  if(!res.ok) throw Error(url+' returned '+res.status)
  const buf=await res.arrayBuffer()
  if(buf.byteLength>8*1024*1024)throw Error('Oversize response for '+url)
  return new TextDecoder('utf-8',{fatal:true}).decode(buf)
}
async function plan(current,get=request){
  const dates=datesFrom(await get(host+'/ai/'))
  const next=current.slice(),changes=new Map()
  for(const [i,name] of names.entries()){
    const date=dates[i]
    if(date===current[i].meta.updated)continue
    assert(date>current[i].meta.updated,'Index went backwards for '+name)
    const text=await get(host+'/data/'+name+'.json')
    next[i]=JSON.parse(text)
    assert.equal(next[i].meta.updated,date,'Index and JSON dates disagree for '+name)
    changes.set(name,text)
  }
  validate(next,current)
  return changes
}
if(require.main===module){
  plan(read()).then(changes=>{
    // No disk changes until the entire set has passed cross-file validation.
    for(const [name,text] of changes)fs.writeFileSync(filename(name),text)
    console.log(changes.size?'Refreshed '+[...changes.keys()].join(', '):'All five snapshots are current.')
  }).catch(err=>{console.error(err.message);process.exitCode=1})
}
module.exports={plan,validate,read,names}
