// Shared by the browser and the offline regression checks.
window.createArmory = function (db, extras = [], extraBuilds = []) {
  // When the feed gains a seasonal weapon, its live record takes precedence.
  extras = extras.filter(w=>!db.weapons.some(row=>row.id===w.id))
  extraBuilds = extraBuilds.filter(b=>!db.builds.some(row=>row.code===b.code && row.mode===b.mode))
  const weapons = [...db.weapons, ...extras]
  const byId = list => new Map(list.map(row => [row.id, row]))
  const normalize = name => name.toLowerCase().replace(/[^a-z0-9]/g, '')
  const guns = byId(weapons), parts = byId(db.attachments), stats = byId(db.stats.stats)
  const slots = byId([...db.attachmentTypes, {id:'apex',name:'Apex'}])
  const categories = byId(db.classes)
  const choices = new Map(weapons.map(w=>[w.id, []]))
  for(const a of db.attachments) for(const id of a.weapons) choices.get(id)?.push(a)
  for(const w of weapons) if(w.apex?.id) {
    const item = {...w.apex,type:'apex'}
    parts.set(item.id,item)
    choices.get(w.id).push(item)
  }
  const builds = [...db.builds,...extraBuilds,...extras.flatMap(w=>w.builds||[])].map(b=>{
    const gun = guns.get(b.weapon)
    const options = choices.get(b.weapon)
    const fitted = {}
    for(const [type,name] of Object.entries(b.attachments||{})) {
      let a = options.find(a=>a.type===type && normalize(a.name)===normalize(name))
      if(!a){
        a = {type,name,id:b.weapon+'-'+type+'-'+normalize(name)}
        options.push(a)
        parts.set(a.id,a)
      }
      fitted[type] = a.id
    }
    if(b.apex && gun.apex?.id) fitted.apex=gun.apex.id
    return {...b,parts:fitted}
  })
  const codec = window.createCodec(builds,weapons)
  const count = p => Object.keys(p).filter(x=>x!=='apex').length
  function valid(weapon,p) {
    const w=guns.get(weapon)
    return w && p && typeof p==='object' && !Array.isArray(p) && count(p)<=5 &&
      Object.entries(p).every(([slot,id])=>choices.get(weapon).some(a=>a.id===id && a.type===slot)
        && !(p.apex && w.apex?.blocks?.includes(slot)))
  }
  function base(id) {
    const w=guns.get(id)
    if(db.stats.weapons[id]) return db.stats.weapons[id]
    const v={...w.communityStats}
    if(w.rpm!=null) v.rpm ??= w.rpm
    if(w.magazine!=null) v.mag_size ??= w.magazine
    if(w.magazine!=null && w.reserve!=null) v.reserve_ammo ??= w.magazine+w.reserve
    return v
  }
  const effects = (weapon,part) => guns.get(weapon).modifiers?.[part.type]?.[part.name] ?? (part.type==='apex'?db.stats.apex[weapon]:db.stats.attachments[weapon]?.[part.id])
  function calculate({weapon,parts:p}) {
    const values={...base(weapon)}, missing=[]
    for(const id of Object.values(p)){
      const part=parts.get(id), modifiers=effects(weapon,part)
      if(!modifiers){missing.push(part.name);continue}
      if(guns.get(weapon).partialModifiers?.[part.type]?.[part.name]) missing.push(part.name)
      for(const [key,factor] of Object.entries(modifiers)){
        if(Number.isFinite(values[key])) values[key]*=factor
      }
    }
    if(weapon==='cronen-osprey' && p.magazine) values.mag_size=parseInt(parts.get(p.magazine).name,10) || values.mag_size
    return {values,missing}
  }
  function match({weapon,parts:p,code}){
    return builds.find(b=>b.weapon===weapon && (!code||b.code===code) &&
      Object.keys(b.parts).length===Object.keys(p).length &&
      Object.entries(p).every(([k,v])=>b.parts[k]===v))
  }
  function codeFor(draft){
    return match(draft)?.code || codec.encode(draft.weapon,draft.parts)
  }
  return {weapons,guns,parts,stats,slots,categories,choices,builds,codec,valid,count,base,effects,calculate,match,codeFor}
}
