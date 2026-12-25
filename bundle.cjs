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
fs.writeFileSync(path.join(__dirname,'database.js'),
  '// COD Loadout · https://codloadout.gitlab.io/ai/ · data credits in Sources\nwindow.DATABASE='+
  JSON.stringify(db,(key,value)=>skip.has(key)?undefined:value)+';\n')
