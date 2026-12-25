// Read-only local inventory. Only counts, patch identifier, package labels and
// public-facing terms are exported. No game files leave the machine.
const fs=require('node:fs'),path=require('node:path')
const root=process.argv[2]||String.raw`C:\Program Files (x86)\Steam\steamapps\common\Call of Duty HQ`
const mp=path.join(root,'cod26')
if(!fs.statSync(mp).isDirectory())throw Error('Missing cod26 folder')
const files=fs.readdirSync(mp,{recursive:true,withFileTypes:true}).filter(x=>x.isFile())
const counts={},standalone=[]
let patch='',bytes=0
for(const f of files){
  const ext=path.extname(f.name).toLowerCase()
  bytes+=fs.statSync(path.join(f.parentPath||f.path,f.name)).size
  counts[ext]=(counts[ext]||0)+1
  const tag=f.name.match(/^version_patch_pc_([\d._]+)\.json$/)
  if(tag)patch=tag[1]
  if(/^(\.gltf|\.glb|\.obj|\.fbx|\.stl|\.dae|\.csv|\.tsv|\.xml)$/.test(ext))standalone.push(f.name)
}
const packageIds=fs.readdirSync(mp).filter(x=>/^mp_(rex|rew)_[a-z0-9_]+\.ff$/.test(x)&&!/entit|subset|_tr\.|[0-9a-f]{8}/.test(x)).map(x=>x.slice(3,-3))
const candidates=files.filter(f=>/^(eng_)?(frontend_ui|global.*|mp_frontend.*|code_post_gfx)\.ff$/.test(f.name))
const terms=['Warlord Lumen','NK Gangta','Cronen Osprey','ISO Nightshade','Warlord','Hyeon Burst','adsTime','bulletVelocity','weaponStats','muzzleVelocity','Mugi Kalnal']
const hits=new Set()
for(const f of candidates){
  const data=fs.readFileSync(path.join(f.parentPath||f.path,f.name))
  for(const term of terms) if(data.includes(term)||data.includes(term,'utf16le'))hits.add(term)
}
const manifest=fs.readdirSync(root).find(x=>/^cod26-.*-steam_ship_steam_techsets_manifest.csv$/.test(x))
const snapshot={patch,bytes,counts,standalone,packageIds,manifest,scanned:candidates.length,hits:[...hits],date:new Date().toISOString().slice(0,10)}
fs.writeFileSync(path.join(__dirname,'installation.js'),'window.INSTALLATION='+JSON.stringify(snapshot)+';\n')
console.log(snapshot.patch, snapshot.packageIds.length)
