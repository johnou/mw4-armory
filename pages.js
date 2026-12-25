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
 app.innerHTML=`<div class="pagehead"><div><div class="eyebrow">Multiplayer / Featured class</div>
 <h1>Hyeon Hyperburst + GS Magna</h1></div><a href="#finder">Back to OP Finder</a></div>
 <p>Open with a three-round burst to the upper chest. If you miss a shot, the rifle slows to automatic fire. Fast Hands lets you switch to the full-auto pistol for close fights.</p>
 <div class="cards">${cards(rows,'builds')}</div>
 <div class="section-title"><h2>Class setup</h2></div>
 <div class="cards">${setup.map(([title,items])=>`<article class="card"><h3>${title}</h3>
 <p>${items.map(id=>esc(names.get(id)||id)).join(' · ')}</p></article>`).join('')}</div>
 <p>Import each weapon code separately. Set perks, equipment and streaks manually. Open either build to inspect it with the class plan attached.</p>
 <p class="note">Handpicked pairing · <a href="https://codmunity.gg/weapon/mw4/hyeon-burst">Hyeon Burst</a> and <a href="https://codmunity.gg/weapon/mw4/50-gs">.50 GS</a> presets from CODMunity. Verify in MW4 after patches.</p>`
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
 app.innerHTML=`<div class="pagehead"><div><div class="eyebrow">Build optimizer / Stats feed ${db.dates.stats}</div><h1>OP Finder</h1></div><div class="actions"><a href="#hyperburst">Featured class ↗</a>${button('weights',icon('info')+'How scores work')}</div></div>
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
