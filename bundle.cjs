// Package the public COD Loadout snapshots for browsers that disallow file:// fetch.
const fs = require('node:fs')
const path = require('node:path')
const read = name => require('./data/mw4' + (name ? '-community-' + name : '') + '.json')
const {classes,weapons,attachmentTypes,perks,equipment,killstreaks,meta} = read()
const {attachments,meta:attachmentMeta} = read('attachments')
const {tiers,meta:tierMeta} = read('tiers')
const {builds,pickRates,meta:buildMeta} = read('builds')
const stats = read('stats')
const urls = arr => arr.map(({name,publisher,url})=>({name:name||publisher,url}))
const db = {
  classes, weapons, attachmentTypes, attachments, perks, equipment, killstreaks, builds, stats, tiers, pickRates,
  sources:{tiers:urls(tierMeta.sources),launch:urls(meta.sources),attachments:urls(attachmentMeta.sources),builds:urls(buildMeta.sources),stats:urls(stats.meta.sources)},
  dates:{launch:meta.updated,attachments:attachmentMeta.updated,stats:stats.meta.updated,builds:buildMeta.updated,tiers:tierMeta.updated}
}
const skip=new Set(['summary','picture','cons','pros','notice','meta','sourcesList'])
const snapshot = JSON.stringify(db,(key,value)=>skip.has(key)?undefined:value)

// Run the unrestricted attachment search here so phones never have to scan
// hundreds of thousands of builds. Code-only searches are small enough to run live.
global.window = {}
for (const name of ['catalog','codec','engine','optimizer']) require('./'+name+'.js')
const armory = window.createArmory(JSON.parse(snapshot),window.MW4_CATALOG,window.MW4_EXTRA_BUILDS)
const results = {}
for (const mode of ['core','hardcore']) {
  results[mode] = {}
  for (const scenario of ['pair','duel']) {
    const result = window.recommendClass(armory,mode,scenario === 'pair',true)
    for (const slot of ['primary','secondary']) {
      const {picks,count} = result[slot]
      if (!picks.length) throw Error('No eligible '+mode+' '+slot)
      console.log(mode,scenario,slot,count,picks[0].weapon)
      result[slot].picks = picks.slice(0,2)
    }
    results[mode][scenario] = result
  }
}
fs.writeFileSync(path.join(__dirname,'database.js'),
  '// COD Loadout · https://codloadout.gitlab.io/ai/ · data credits in Sources\nwindow.DATABASE='+
  snapshot+';\nwindow.CLASS_PICKS='+JSON.stringify(results)+';\n')
