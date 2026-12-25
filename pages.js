function showInfo(){
 const info=window.INSTALLATION
 const local=info?`<h3>Steam · MW4</h3>
 <p>Patch ${info.patch} · ${(info.bytes/1e9).toFixed(1)} GB in cod26 · Scanned ${info.date}</p>
 <p>${info.counts['.ff']} fastfiles · ${info.counts['.xpak']} XPAK files · ${info.counts['.xsub']} XSUB files. No loose model files or weapon tables found. The ${info.scanned} checked UI and shared packages contained no readable matches for the tested terms. Class previews are original illustrations.</p>
 <details><summary>${info.packageIds.length} multiplayer package labels</summary><p>${info.packageIds.join(' · ')}</p></details>
 <hr>`:'<p>Weapon previews are original illustrations. Saved builds stay in this browser.</p>'
 popup(info?'Data & local installation':'Data & sources',`${local}<h3>Data sources</h3><p><a href="https://codloadout.gitlab.io/ai/">COD Loadout</a> · Checked daily on GitHub Pages. Dates below refer to source snapshots. Community estimates from <a href="https://codmunity.gg/weapon-stats/mw4">CODMunity</a>. Multipliers are combined by multiplication. Missing values are excluded.</p>
 ${Object.entries(db.sources).map(([k,arr])=>`<p>${esc(k.toUpperCase())} · ${esc(db.dates[k])} · ${arr.map(x=>`<a href="${esc(x.url)}">${esc(x.name)}</a>`).join(' / ')}</p>`).join('')}
 <h3>Seasonal supplements</h3><p>Manually maintained when absent from the feeds.</p>
 <p>${MW4_CATALOG.map(g=>`<a href="${g.source}">${esc(g.name)}</a> ${g.codeSource?`<a href="${g.statsSource||g.codeSource}">stats</a>`:''}`).join(' · ')}</p>
 <p>Community codes and inferred combinations can change with patches. Confirm in-game. No Activision affiliation or account access.</p>`)
}
let shown=[], scope='single'
function cards(rows,kind){
 shown=rows
 return rows.map((b,i)=>{
   const w=guns.get(b.weapon),code=arm.codeFor(b),base=arm.base(w.id),{values,missing}=arm.calculate(b)
   const changed=Object.keys(values).map(k=>[k,diff(base[k],values[k])]).filter(([,n])=>Math.abs(n)>.05).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1]))
   const gains=changed.filter(([k,n])=>good(k,n)),losses=changed.filter(([k,n])=>!good(k,n))
   const focus=kind==='finder'?[...gains.slice(0,3),...losses.slice(0,2)]:changed.slice(0,3)
   return `<article class="card">
   <div class="section-title"><span class="eyebrow">${kind==='finder'?'Rank '+(i+1)+' / '+OPTIMIZER_PROFILES[finderProfile].name:kind==='saved'?esc(w.name):mode(b)+' / '+esc(b.style)}</span>
     ${b.parts.apex?'<span class="apex-label">Apex</span>':''}
     ${kind==='saved'?tool('delete','trash','Delete saved build',i,'icon end'):''}</div>
   <div class="section-title"><h2>${esc(b.name||w.name)}</h2>${kind==='finder'?`<span class="score">${pct(b.score)}</span>`:''}</div>
   <p>${esc(partNames(b).join(' · ')||'Stock weapon')}</p>
   <div class="pills">${focus.map(([k,n])=>`<span>${statName(k)} ${delta(k,n)}</span>`).join('')}</div>
   <small>${b.gear?(kind==='saved'?'Class saved · ':'Class plan · '):''}${missing.length?'Partial stats · ':''}${arm.match(b)?'Community preset':code?'Inferred code':'Planner only'}</small>
   <div class="cardfoot">${code?`<code>${esc(code)}</code>${tool('copy','copy','Copy code',code)}`:''}${button('open','Open '+icon('right',14),'end',i)}</div>
   </article>`
 }).join('')||'<p>No matching builds.</p>'
}
function buildsPage(){
 app.innerHTML=`<div class="pagehead"><div><div class="eyebrow">${builds.length} presets / CODMunity · Feed ${db.dates.builds}</div><h1>Community builds</h1></div></div>
 <div class="filters">${searchBox('Weapon, attachment or code')}<select id="mode" aria-label="Game mode"><option value="">All modes</option><option value="multiplayer">Multiplayer</option><option value="dmz">DMZ</option></select></div><div class="cards" id="results"></div>`
 function update(){
  const q=$('search').value.toLowerCase(),m=$('mode').value
  $('results').innerHTML=cards(builds.filter(b=>(!m||b.mode===m)&&[guns.get(b.weapon).name,b.code,b.style,...partNames(b)].join(' ').toLowerCase().includes(q)),'builds')
 }
 $('search').oninput=$('mode').onchange=update
 update()
}
function savedPage(){
 app.innerHTML=`<div class="pagehead"><h1>Saved builds</h1><div class="actions">${button('export','Export JSON')}${button('restore','Restore')}<input type="file" id="backup" accept=".json" hidden></div></div>
 <div class="cards">${saved.length?cards(saved,'saved'):'<p>Save a build from the <a href="#builder">workbench</a> to keep it here.</p>'}</div>`
 $('backup').onchange=async e=>{
   try{
    const rows=JSON.parse(await e.target.files[0].text())
    if(!Array.isArray(rows)||!rows.every(b=>usable(b)&&typeof b.name==='string'))throw Error()
    saved=[...rows.map(b=>({...draftOf(b),name:b.name.slice(0,60)})),...saved]
    persist('saved',saved);render()
   }catch{notify('Choose a valid Armory backup.')}
 }
}
function classLink(game,codes=false){
 return `<a href="#${game}${codes?'-codes':''}">${game==='core'?'Core':'Hardcore'} class${icon('upRight',15)}</a>`
}
function featuredPage(){
 const gear={
   primary:'hyeon-burst',secondary:'50-gs',melee:'fss-carbon-edge-1095',
   perks:['quick-fix','fast-hands','battle-hardened'],
   equipment:{tactical:'stim',lethal:'drill-charge','field-upgrade':'trophy-system'},
   killstreaks:['uav','counter-uav','advanced-uav']
 }
 const rows=['A09-43QCD-D4HTW-VI11','P02-32TKA-XXLQU-4D11'].map(code=>({
   ...builds.find(b=>b.code===code),gear
 }))
 const names=new Map([...db.perks,...db.equipment,...db.killstreaks].map(x=>[x.id,x.name]))
 const setup=[['Perks',gear.perks],['Equipment',Object.values(gear.equipment)],['Killstreaks',gear.killstreaks]]
 app.innerHTML=`<div class="pagehead"><div><div class="eyebrow">Multiplayer / Community pairing</div>
 <h1>Hyeon Hyperburst + GS Magna</h1></div><div class="class-links">${classLink('core')}${classLink('hardcore')}</div></div>
 <p>Open with a three-round burst to the upper chest. If you miss a shot, the rifle slows to automatic fire. Fast Hands lets you switch to the full-auto pistol for close fights.</p>
 <div class="cards">${cards(rows,'builds')}</div>
 <div class="section-title"><h2>Class setup</h2></div>
 <div class="cards">${setup.map(([title,items])=>`<article class="card"><h3>${title}</h3>
 <p>${items.map(id=>esc(names.get(id)||id)).join(' · ')}</p></article>`).join('')}</div>
 <p>Import each weapon code separately. Set perks, equipment and streaks manually. Open either build to inspect it with the class plan attached.</p>
 <p class="note">Handpicked pairing · <a href="https://codmunity.gg/weapon/mw4/hyeon-burst">Hyeon Burst</a> and <a href="https://codmunity.gg/weapon/mw4/50-gs">.50 GS</a> presets from CODMunity. Verify in MW4 after patches.</p>`
}
let classScenario='pair'
const codedClasses=new Map()
function importSteps(target,starter){
 if(!starter?.code || target.weapon!==starter.weapon || starter.code===target.code)return ''
 const changes=[]
 for(const slot of new Set([...Object.keys(starter.parts),...Object.keys(target.parts)])){
   const from=starter.parts[slot],to=target.parts[slot]
   if(from===to)continue
   const name=id=>esc(parts.get(id).name)
   changes.push(from && to ? `Swap ${name(from)} for ${name(to)}` : from ? 'Remove '+name(from) : 'Add '+name(to))
 }
 return `<div class="starter"><small>Import first · Inferred code</small>
 <div class="actions"><code>${esc(starter.code)}</code>${tool('copy','copy','Copy starter code',starter.code)}</div>
 <small>Then finish in Gunsmith</small><ul>${changes.map(c=>`<li>${c}</li>`).join('')}</ul></div>`
}
function classCard(row,index,hardcore,starter){
 const w=guns.get(row.weapon),v=row.values,base=arm.base(row.weapon),fight=row.fights[0]
 const facts=[Math.round(v.ads)+' ms ADS',Math.round(v.stf)+' ms sprint to fire',Math.round(v.mag_size)+' rounds',
   hardcore?row.floor+' min damage':Math.round(fight.ttk)+' ms close TTK']
 const recoil=diff(base.horiz_recoil,v.horiz_recoil)
 const laser=['schlager-visiv-5','sz-gen-6-peq','dcr-78-laser'].includes(row.parts.laser)
 const warnings=[recoil>1?`Horizontal recoil ${pct(recoil)}`:'',laser?'Visible laser while aiming':''].filter(Boolean)
 const steps=row.code?'':importSteps(row,starter)
 const detail=hardcore?
   `A direct hit deals at least ${row.floor} base damage at every listed range. Cover can reduce damage.`:
   `${fight.chest} upper chest hits up to about ${row.firstBand.toFixed(1)} m. One miss takes the estimate from ${Math.round(fight.ttk)} to ${Math.round(fight.miss)} ms.`
 return `<article class="card">
   <div class="section-title"><span class="eyebrow"><span>${index?'02':'01'}</span> ${index?'Sidearm':'Primary'}</span>
   ${row.parts.apex?'<span class="apex-label">Apex</span>':''}</div>
   <h2>${esc(w.name)}</h2>
   <div class="pills">${facts.map(f=>`<span>${f}</span>`).join('')}</div>
   <p>${esc(partNames(row).join(' · '))}</p>
   <p>${detail}</p>
   ${warnings.length?`<small class="trade">${warnings.join(' · ')}</small>`:''}
   ${steps}
   <div class="cardfoot">${row.code?`<code>${esc(row.code)}</code>${tool('copy','copy','Copy code',row.code)}`:`<small>${steps?'Preview the finished build':'Equip manually'}</small>`}
   ${button('open','Open '+icon('right',14),'end',index)}</div>
 </article>`
}
function classPicksPage(){
 const [game,filter]=screen.split('-')
 const hardcore=game==='hardcore',codes=filter==='codes',pair=classScenario==='pair'
 const title=hardcore?'Hardcore':'Core',other=hardcore?'core':'hardcore'
 const full=CLASS_PICKS[game][classScenario]
 const key=game+classScenario
 if(!codedClasses.has(key))codedClasses.set(key,recommendClass(arm,game,pair))
 const mapped=codedClasses.get(key)
 const {primary,secondary,hp}=codes?mapped:full
 const [gun,runner]=primary.picks,side=secondary.picks[0]
 if(!gun||!side){
   app.innerHTML=`<p>No complete class with mapped codes. <a href="#${game}">Show all parts</a></p>`
   return
 }
 const gear={
   primary:gun.weapon,secondary:side.weapon,melee:'fss-carbon-edge-1095',
   perks:hardcore?['ghost','ninja','combat-grid']:['quick-fix','fast-hands','battle-hardened'],
   equipment:hardcore?{tactical:'smoke-grenade',lethal:'throwing-knife','field-upgrade':'trophy-system'}:
     {tactical:'stim',lethal:'drill-charge','field-upgrade':'trophy-system'},
   killstreaks:['uav','counter-uav','advanced-uav']
 }
 shown=[gun,side].map(b=>({...b,gear}))
 const names=new Map([...db.perks,...db.equipment,...db.killstreaks].map(x=>[x.id,x.name]))
 const setup=[['Perks',gear.perks],['Equipment',Object.values(gear.equipment)],['Killstreaks',gear.killstreaks]]
 const modeLink=(target,label)=>`<a href="#${target}" aria-current="${screen===target?'page':'false'}">${label}</a>`
 const direction=hardcore?
   'Run the suppressed pistol in tight rooms and switch to the rifle for longer sightlines. Both clear the one-hit threshold without a laser.':
   pair?'Push close enough to keep the first damage band. The second opponent matters here, so a short delay between shots helps more than a perfect opening burst.':
   'Take the first fight on your terms. This ranking rewards the opening kill and ignores how quickly you can start a second fight.'
 const metric=b=>hardcore?b.floor+' dmg':Math.round(b.fights[0].ttk)+' ms'
 const compared=[gun,runner,side].filter(Boolean)
 const count=n=>n.toLocaleString('en-US')
 const coded=mapped.primary.picks[0],original=full.primary.picks[0]
 const compare=coded && coded.weapon===original.weapon && coded.code!==original.code?
   ` Switching to the code version changes primary ADS from ${Math.round(original.values.ads)} to ${Math.round(coded.values.ads)} ms.`:''
 app.innerHTML=`<div class="pagehead">
  <div><div class="eyebrow">OP Finder / ${hp} HP / Stats ${esc(db.dates.stats)}</div><h1>${title} class</h1></div>
  <div class="class-links">${classLink(other,codes)}<a href="#finder">OP Finder</a></div>
 </div>
 <div class="filters">
  <div class="class-switch">${modeLink(game,'All parts')}${modeLink(game+'-codes','Import codes')}</div>
  <select id="engagement" aria-label="Fight scenario">${opt('pair','Back-to-back fights',pair)}${opt('duel','Single duel',!pair)}</select>
  <small>${count(primary.count)} primaries · ${count(secondary.count)} sidearms · ${stats.size} stats per build</small>
 </div>
 <p>${direction}</p>
 <div class="cards class-pair">${shown.map((b,i)=>classCard(b,i,hardcore,i?mapped.secondary.picks[0]:coded)).join('')}</div>
 <p class="note">Check inferred codes in MW4. Import weapons separately and set class gear by hand. ${codes?'':'Choose Import codes to skip manual changes.'}${compare}</p>
 <div class="cards class-setup">${setup.map(([title,items])=>`<article class="card"><h3>${title}</h3>
   <p>${items.map(id=>esc(names.get(id)||id)).join(' · ')}</p></article>`).join('')}</div>
 <section class="class-analysis">
  <h2>How they compare</h2>
  <table><thead><tr><th>Weapon</th><th>ADS</th><th>Sprint out</th><th>${hardcore?'Min hit':'5 m TTK'}</th><th>${hardcore?'Velocity':'20 m TTK'}</th></tr></thead>
  <tbody>${compared.map(b=>`<tr><th scope="row">${esc(guns.get(b.weapon).name)}${b===runner?' · #2':''}</th>
   <td>${Math.round(b.values.ads)} ms</td><td>${Math.round(b.values.stf)} ms</td><td>${metric(b)}</td>
   <td>${hardcore?Math.round(b.values.bv)+' m/s':b===side?'n/a':Math.round(b.fights.find(f=>f.distance===20).ttk)+' ms'}</td></tr>`).join('')}</tbody></table>
  <p class="note">${hardcore?'Minimum direct damage assumes standard ammunition and no penetration.':'TTK counts upper chest hits from the first shot. It excludes aim time, bullet travel and latency. Pistols are scored out to 15 m.'}
  ${compared.some(b=>b.weapon==='hyeon-burst')?'Hyeon burst timing is a community estimate. Sources disagree on its rate of fire.':''}</p>
  <details><summary>How the class was chosen</summary>
   <p>The search uses standard ammo and iron sights on rifles, SMGs, LMGs and pistols with complete stats and a damage profile. Unverified conversions and pellet weapons are excluded. Every result differs from each saved community preset by at least two slots.</p>
   <p>Each weapon is scored independently. The model tests primaries at 5, 12, 20, 30 and 40 m and sidearms at 5, 9 and 15 m. It weights upper chest hits at 70% and base damage at 30%, with one missed shot in a quarter of fights. ${pair?'The second fight starts at the same distance on the next trigger pull.':''}</p>
   <p>Handling, movement, recoil, ammo and stability also affect rank. ${hardcore?'Hardcore requires suppression, no laser and at least 22 base damage in every band.':''} Gear is handpicked. Verify attachment compatibility and damage in-game.</p>
   <p><a href="https://github.com/johnou/mw4-armory#original-multiplayer-classes">Method and sources</a> · <a href="https://www.callofduty.com/patchnotes/2026/11/call-of-duty-modern-warfare-4-season-1-patch-notes">Season 1 damage tables</a></p>
  </details>
 </section>`
 $('engagement').onchange=e=>{classScenario=e.target.value;classPicksPage();$('engagement').focus()}
}
function finderPage(){
 const source=arm.weapons.filter(w=>builds.some(b=>b.weapon===w.id))
 if(!finderWeapon)finderWeapon=draft.weapon
 if(!source.some(w=>w.id===finderWeapon))finderWeapon='warlord'
 const profile=OPTIMIZER_PROFILES[finderProfile]
 const tierView=scope==='multiplayer'||scope==='dmz'
 const allGuns=scope==='all'
 let rows, note
 if(tierView){
   const multiplayer=scope==='multiplayer'
   const tierSource=multiplayer?'ggranked':'dmzradar'
   rows=db.tiers.filter(t=>t.source===tierSource&&t.tier==='S').map(t=>
     builds.find(b=>b.weapon===t.weapon&&b.mode===scope&&(!multiplayer||!!b.parts.apex===t.apex))).filter(Boolean)
   note=`Published presets for weapons on ${multiplayer?'ggranked’s Multiplayer':'DMZ Radar’s DMZ'} S list. Rankings apply to the weapons. Tier snapshot ${db.dates.tiers}.`
 }else{
   rows=allGuns?source.flatMap(w=>optimizeBuilds(arm,w.id,finderProfile).slice(0,1)).sort((a,b)=>b.score-a.score):optimizeBuilds(arm,finderWeapon,finderProfile)
   note=`Weighted gains over ${allGuns?'each weapon’s own base stats':'the stock '+esc(guns.get(finderWeapon).name)} for ${profile.name.toLowerCase()} play. ${allGuns?'The largest improvement may come from a weaker base weapon. ':''}Only combinations with mapped codes and reported modifiers qualify. Check inferred codes in MW4.`
 }
 app.innerHTML=`<div class="pagehead"><div><div class="eyebrow">Build optimizer / Stats feed ${db.dates.stats}</div><h1>OP Finder</h1></div><div class="class-links">${classLink('core')}${classLink('hardcore')}${button('weights',icon('info')+'How scores work')}</div></div>
 <div class="filters finderbar"><select id="findWeapon" aria-label="Optimize weapon">
 ${opt('all','Best gain per weapon',allGuns)}${opt('multiplayer','S-tier · Multiplayer presets',scope==='multiplayer')}${opt('dmz','S-tier · DMZ presets',scope==='dmz')}
 ${gunOptions(scope==='single'?finderWeapon:'',source)}</select>
 <div class="profiles" ${tierView?'hidden':''}>${['balanced','rush','control','range'].map(k=>button('profile',OPTIMIZER_PROFILES[k].name,k===finderProfile?'chosen':'',k)).join('')}</div></div>
 <p>${note}</p>
 <div class="cards">${rows.length?cards(rows,tierView?'builds':'finder'):'<p>No positive, fully mapped builds for this profile. Try another weapon or profile.</p>'}</div>`
 $('findWeapon').onchange=e=>{if(guns.has(e.target.value)){scope='single';finderWeapon=e.target.value}else scope=e.target.value;finderPage()}
}
Object.assign(actions,{
 open:i=>edit(shown[i]),profile:id=>{finderProfile=id;finderPage()},
 weights:()=>popup('How scores work',`<p>Each score averages percentage changes against the same stock weapon. Lower recoil and shorter times count as improvements. The first result scores highest. Other results favor distinct part combinations.</p><p>This estimate excludes damage, time to kill and situational perks. A high score is a lead to test.</p>${Object.entries(OPTIMIZER_PROFILES[finderProfile].weights).map(([k,v])=>`<div>${statName(k)} · weight ${v}</div>`).join('')}`),
 delete:i=>popup('Remove saved build?',`<p>${esc(saved[i].name)}</p>${button('confirmDelete','Remove','',''+i)}`),
 confirmDelete:i=>{saved.splice(+i,1);persist('saved',saved);render()},
 export:()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(saved,null,2)],{type:'application/json'}));a.download='armory-builds.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)},
 restore:()=>$('backup').click()
})
render()
