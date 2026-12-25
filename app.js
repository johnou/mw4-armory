'use strict'
const db = window.DATABASE
const arm = createArmory(db, window.MW4_CATALOG, window.MW4_EXTRA_BUILDS)
const {guns,parts,stats,slots,categories,choices,builds,codec} = arm
const $ = id=>document.getElementById(id)
const esc = s=>String(s??'').replace(/[<>"'&]/g,c=>({'<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','&':'&amp;'}[c]))
const one = (selector,root=document)=>root.querySelector(selector)
const all = (selector,root=document)=>[...root.querySelectorAll(selector)]
const opt = (v,text,selected=false)=>`<option value="${esc(v)}" ${selected?'selected':''}>${esc(text)}</option>`
const button = (action,text,classes='',value='',attrs='')=>`<button class="${classes}" data-do="${action}" data-id="${esc(value)}" ${attrs}>${text}</button>`
const tool = (action,glyph,title,id='',classes='icon')=>button(action,icon(glyph),classes,id,`aria-label="${esc(title)}" title="${esc(title)}"`)
const mode = b=>b.mode==='dmz'?'DMZ':'Multiplayer'
const partNames = b=>Object.values(b.parts).map(id=>parts.get(id).name)
const category = w=>categories.get(w.class).name
const label = w=>w.unlock|| (w.unlockLevel?'Level '+w.unlockLevel:'')
const statName = k=>({ads:'Aim down sights',ads_out:'ADS out',stf:'Sprint to fire',range:'Damage range index',ads_movement:'ADS movement'}[k]||stats.get(k).name)
const fmt = (k,n)=>Number.isFinite(n)?Number(n.toFixed(stats.get(k).decimals)).toLocaleString('en-US',{maximumFractionDigits:2}):'—'
const val = (k,n)=>Number.isFinite(n)?`${fmt(k,n)} <small>${stats.get(k).unit}</small>`:'—'
const pct = n=>(n>0?'+':'')+Number(n.toFixed(1))+'%'
const delta = (k,n)=>Math.abs(n)<.05?'':`<span class="${good(k,n)?'good':'bad'}">${pct(n)}</span>`
const good = (k,n)=>stats.get(k).better==='higher'?n>0:n<0
const diff = (from,to)=>from && Number.isFinite(to)?(to/from-1)*100:0
const gunOptions = (id,source=arm.weapons)=>db.classes.map(c=>{
  const rows=source.filter(w=>w.class===c.id)
  return rows.length?`<optgroup label="${esc(c.plural)}">${rows.map(w=>opt(w.id,w.name,w.id===id)).join('')}</optgroup>`:''
}).join('')
const version = 'armory-mw4-v1-'
function read(key,fallback){
  try{return JSON.parse(localStorage.getItem(version+key))??fallback}catch{return fallback}
}
function persist(key,value){
  try{localStorage.setItem(version+key,JSON.stringify(value));return true}
  catch{notify('Browser storage is unavailable. Changes last only in this tab.');return false}
}
const usable = b=>b&&arm.valid(b.weapon,b.parts)
const draftOf = b=>({weapon:b.weapon,parts:{...b.parts},gear:b.gear,code:b.code,id:b.id})
let draft=read('draft',null)
if(!usable(draft)) draft=draftOf(builds.find(b=>b.code==='C04-3YJ11-ZY11')||
  builds.find(b=>b.weapon==='warlord'&&b.apex)||builds[0])
let saved=read('saved',[]).filter(usable)
let preview, timer, screen, benchmark, finderWeapon, finderProfile='balanced'
const app=$('app'),modal=$('modal')
$('info').innerHTML=icon('info',21)
$('credits').insertAdjacentHTML('beforeend',icon('upRight',14))
$('import').innerHTML=icon('import')+'Import code'
$('info').onclick=$('credits').onclick=()=>showInfo()
$('import').onclick=importCode
function notify(msg){
  clearTimeout(timer)
  $('toast').textContent=msg
  $('toast').classList.add('visible')
  timer=setTimeout(()=>$('toast').classList.remove('visible'),2700)
}
function popup(title,body,wide=false){
  modal.className=wide?'wide':''
  modal.innerHTML=`<div class="dialoghead"><h2 id="modalHeading">${esc(title)}</h2>${tool('close','close','Close')}</div><div class="dialogbody">${body}</div>`
  if(!modal.open)modal.showModal()
  one('.dialogbody',modal).scrollTop=0
}
modal.addEventListener('click',e=>{

  if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()}
})
function navigate(to){
  if(modal.open)modal.close()
  if(location.hash==='#'+to) render()
  else location.hash=to
}
function edit(b){
  if(!usable(b))return notify('This configuration has a slot conflict.')
  draft=draftOf(b)
  persist('draft',draft)
  navigate('builder')
}
function render(){
  const pages={builder:builder,weapons:weaponsPage,builds:buildsPage,saved:savedPage,finder:finderPage,hyperburst:featuredPage,
    core:classPicksPage,hardcore:classPicksPage,'core-codes':classPicksPage,'hardcore-codes':classPicksPage}
  const hash=location.hash.slice(1)
  screen=Object.hasOwn(pages,hash)?hash:'builder'
  if(modal.open)modal.close()
  preview?.destroy()
  preview=null
  window.scrollTo(0,0)
  $('savedCount').textContent=saved.length
  const navScreen=pages[screen]===classPicksPage?'finder':screen
  for(const a of all('nav a'))a.setAttribute('aria-current',a.hash==='#'+navScreen?'page':'false')
  pages[screen]()
}
function builder(){
  const w=guns.get(draft.weapon)
  app.innerHTML=`<div class="workbench">
    <article class="stage panel" id="stage">
      <div class="scene" id="scene">
        <div class="gridlines"></div>
        <div class="headline">
          <div><div class="eyebrow"><span>${category(w)}</span>${w.caliber?' / '+esc(w.caliber):''}</div>
            <button data-do="weapons" class="weapon-title" aria-label="Change weapon, ${esc(w.name)}">${esc(w.name)}${icon('down',26)}</button>
          </div>
          <div class="actions">${button('presets',icon('layers')+'Presets','glass','',builds.some(b=>b.weapon===w.id)?'':'disabled')}${button('save',icon('save')+'Save build','primary')}</div>
        </div>
        <canvas id="model" aria-label="${category(w)} illustration. Drag to rotate and scroll to zoom."></canvas>
        <div class="scenefoot"><div class="hint">${icon('orbit',21)} Drag to rotate <i></i> Scroll to zoom</div>
          <div class="actions">${tool('reset','reset','Reset view')}${tool('expand','expand','Expand preview')}</div>
        </div>
      </div>
      <div id="codebar"></div>
    </article>
    <aside class="panel performance" id="performance"></aside>
  </div>
  <div id="attachments"></div>
  <section id="specs"></section>`
  if(window.createWeaponPreview) preview=window.createWeaponPreview($('model'))
  refresh()
}
function refresh(){
  const w=guns.get(draft.weapon), p=draft.parts, code=arm.codeFor(draft)
  const published=arm.match(draft)
  const fitted=arm.count(p)
  preview?.update({weapon:w.id,category:w.class,barrel:!!p.barrel,muzzle:p.muzzle?(p.muzzle==='mugi-kalnal-h-12g'?2:1):0,bolt:!!p.bolt,stock:!!p.stock,rear:!!p['rear-grip'],under:!!p.underbarrel,apex:!!p.apex,optic:!!p.optic,suppressor:/suppressor|silencer/i.test(parts.get(p.muzzle)?.about||parts.get(p.muzzle)?.name||'')})
  $('codebar').innerHTML=`<div class="codebox"><span class="eyebrow">${published?'Preset code':code?'Inferred code':'Weapon code'}</span>
    ${code?`<code>${esc(code)}</code>`:`<small>${Object.keys(p).length?'Planning only · unmapped parts':w.attachmentTypes.length?'Equip a part to begin':'No attachments'}</small>`}</div>
    <div class="actions">${tool('help','info','How to import this build')}${button('copy',icon('copy')+'Copy code','outline',code||'',code?'':'disabled')}</div>`
  const types=[...new Set(choices.get(w.id).map(a=>a.type))]
  const ordered=['apex','muzzle','barrel','bolt','stock','rear-grip','underbarrel','optic','laser','ammunition','magazine',...types]
  const order=[...new Set(ordered)].filter(t=>types.includes(t))
  const blocked=t=>p.apex&&w.apex.blocks?.includes(t)
  $('attachments').innerHTML=`<div class="section-title"><h2>Attachments</h2>
      <div class="slots">${[1,2,3,4,5].map(i=>`<i class="${i<=fitted?'on':''}"></i>`).join('')} ${fitted} / 5</div>
      ${p.apex?'<span class="apex-label">+ Apex</span>':''}
      ${button('clear',icon('reset',15)+'Clear all','text end','',''+(Object.keys(p).length?'':'disabled'))}
    </div>
    <div class="parts">${order.map(t=>{
      const a=parts.get(p[t]),locked=blocked(t)
      return `<div class="slot ${a?'fitted':''} ${t==='apex'?'apex':''}">
        <button data-do="slot" data-id="${t}" class="slot-main">
          ${icon(t,32)}<span><small>${esc(slots.get(t)?.name||t)}</small><b>${esc(a?.name||(locked?'Blocked by Apex':'Add attachment'))}</b></span>
          ${a?'':icon(locked?'lock':'plus',17)}
        </button>
        ${a?tool('remove','close','Remove '+a.name,t):''}
      </div>`
    }).join('')}</div>
    ${!types.length?'<p>No attachment options are listed for this weapon.</p>':''}`
  performancePanel()
  $('specs').innerHTML=`<div class="section-title"><h2>Weapon details</h2>${button('gear',icon('layers',16)+'Plan class','end')}</div>
  <div class="specgrid panel">${[['Unlock',label(w)],['Weapon levels',w.weaponLevels],['Base RPM',w.rpm],['Magazine',w.magazine],['Reserve',w.reserve],['Apex',w.apex?.name]].map(([k,v])=>`<div><small>${k}</small><strong>${esc(v??'—')}</strong></div>`).join('')}</div>
  <p class="note">Illustrative 3D class model · ${w.season||'Launch'} specifications · Community stat estimates · ${button('finder','Find optimized codes →','text')}</p>`
  persist('draft',draft)
}
const mainStats=['rpm','bv','ads','stf','vert_recoil','horiz_recoil','movement','mag_size']
function performancePanel(){
  const {values,missing}=arm.calculate(draft), base=arm.base(draft.weapon)
  $('performance').innerHTML=`<div class="section-title"><h2>Performance</h2>${button('compare',icon('compare',16)+'Compare','text end')}</div>
  <div class="metrics">${mainStats.filter(k=>Number.isFinite(values[k])).map(k=>{
    const d=diff(base[k],values[k]), scale=Math.max(...arm.weapons.map(w=>arm.base(w.id)[k]||0),values[k],1)
    const w=100*values[k]/scale, initial=100*base[k]/scale
    return `<div class="metric"><div><span>${statName(k)}</span><b>${val(k,values[k])}</b>${delta(k,d)}</div>
      <div class="track" title="Base ${fmt(k,base[k])} · Current ${fmt(k,values[k])}"><i style="width:${Math.min(w,initial)}%"></i>
        <i class="${good(k,d)?'up':'down'}" style="width:${Math.abs(w-initial)}%"></i></div></div>`
  }).join('')}</div>
  ${missing.length?`<button data-do="stats" class="warning text">Partial stats · ${missing.length} incomplete</button>`:''}
  <button class="allstats" data-do="stats">${icon('stats',17)} All weapon stats ${icon('right',16)}</button>`
}

function changeParts(p){
  if(!arm.valid(draft.weapon,p))return notify('Check the slot limit and Apex restrictions.')
  draft.parts=p
  delete draft.code
  delete draft.id
  modal.close()
  refresh()
}
function picker(slot){
  const w=guns.get(draft.weapon), p=draft.parts
  const label=slots.get(slot)?.name||slot
  const blocks=w.apex?.blocks||[]
  const apexConflict=p.apex&&blocks.includes(slot)
  const full=!p[slot]&&slot!=='apex'&&arm.count(p)>=5
  const conflicts=slot==='apex'?blocks.filter(t=>p[t]):[]
  const enabled=choices.get(w.id).filter(a=>a.type===slot)
  const mapped=a=>codec.supported(w.id,slot,a.id)
  enabled.sort((a,b)=>Number(p[slot]===b.id)-Number(p[slot]===a.id)||Number(mapped(b))-Number(mapped(a))||a.name.localeCompare(b.name))
  const listing=enabled.map(a=>{
    const level=w.id==='warlord'?WARLORD_LEVELS[a.id]:a.unlock?.[w.id]
    const effects=arm.effects(w.id,a)
    const active=p[slot]===a.id
    const details=[a.about,level?'Weapon level '+level:'',mapped(a)?'Code mapped':'Planner only'].filter(Boolean).join(' · ')
    const changes=Object.entries(effects||{}).filter(([k,v])=>stats.has(k)&&v!==1)
    return `<article class="option ${active?'active':''}" data-search="${esc(a.name.toLowerCase())}">
      <div class="section-title"><div><h3>${esc(a.name)}</h3><small>${esc(details)}</small></div>
        ${active?button('remove','Remove','end',slot):button('equip',conflicts.length?'Replace & equip':'Equip','end primary',a.id,apexConflict||full?'disabled':'')}</div>
      <div class="pills">${changes.map(([k,v])=>`<span>${statName(k)} ${delta(k,(v-1)*100)}</span>`).join('')||'<small>No numerical changes reported</small>'}</div>
    </article>`
  }).join('')
  popup(label,`${apexConflict?`<p class="warning">Remove ${esc(w.apex.name)} to unlock this slot.</p>${button('remove','Remove Apex','','apex')}`:''}
    ${full?'<p class="warning">Five slots in use. Remove a standard attachment to free a slot.</p>':''}
    ${slot==='apex'&&blocks.length?`<p>Blocks ${blocks.map(t=>slots.get(t)?.name).join(', ')}.</p>`:''}
    ${conflicts.length?`<p class="warning">Equipping Apex removes ${conflicts.map(t=>parts.get(p[t]).name).join(', ')}.</p>`:''}
    ${enabled.length>5?'<input id="partSearch" type="search" placeholder="Search parts" aria-label="Search parts">':''}
    <p class="note">Changes apply to base stats. Planner-only parts can be saved locally.</p>
    ${listing}<p hidden id="noParts">No matching parts.</p>`)
  if($('partSearch'))$('partSearch').oninput=e=>{
    const q=e.target.value.toLowerCase()
    for(const a of all('.option',modal))a.hidden=!a.dataset.search.includes(q)
    $('noParts').hidden=!!one('.option:not([hidden])',modal)
  }
}
function equip(id){
  const a=parts.get(id), p={...draft.parts,[a.type]:id}
  if(a.type==='apex')for(const t of guns.get(draft.weapon).apex.blocks||[])delete p[t]
  changeParts(p)
}
function statsDialog(compare=false){
  const w=guns.get(draft.weapon)
  const alternatives=[{name:'Stock '+w.name,weapon:w.id,parts:{}},...saved.map(b=>({...b,name:'Saved · '+b.name})),
    ...arm.weapons.filter(g=>g.id!==w.id).map(g=>({name:'Stock '+g.name,weapon:g.id,parts:{}})),
    ...builds.map(b=>({...b,name:guns.get(b.weapon).name+' · '+mode(b)+' · '+b.style+' · '+b.code}))]
  let index=compare&&benchmark?alternatives.findIndex(r=>r.name===benchmark):-1
  if(index<0)index=0
  popup(compare?'Compare builds':'All weapon stats',`<div class="comparehead"><label>Compare ${esc(w.name)} against</label>
    <select aria-label="Comparison baseline" id="baseline">${alternatives.map((b,i)=>opt(i,b.name,index===i)).join('')}</select></div>
    <div id="statTable"></div>`,true)
  function table(){
    const other=alternatives[$('baseline').value]
    const a=arm.calculate(other),b=arm.calculate(draft)
    const missing=[...new Set([...a.missing,...b.missing])]
    const groups=db.stats.groups.map(g=>{
      const rows=db.stats.stats.filter(s=>s.group===g.id&&(a.values[s.id]!=null||b.values[s.id]!=null))
      if(!rows.length)return ''
      return `<tr><th colspan="4">${g.name}</th></tr>`+rows.map(({id:k})=>{
        const before=a.values[k], after=b.values[k]
        const d=k==='range'&&other.weapon!==w.id?0:diff(before,after)
        return `<tr><td>${statName(k)}</td><td>${val(k,before)}</td><td>${val(k,after)}</td><td>${delta(k,d)||'—'}</td></tr>`
      }).join('')
    }).join('')
    $('statTable').innerHTML=`${missing.length?`<p class="warning">Incomplete effects for ${esc(missing.join(', '))}. Totals include known modifiers only.</p>`:''}
      <p class="note">Green indicates improvement. Range uses each weapon’s own base of 100%. Values are community estimates.</p>
      <table><thead><tr><th>Metric</th><th>${esc(guns.get(other.weapon).name)} · ref</th><th>${esc(w.name)}</th><th>Change</th></tr></thead><tbody>${groups}</tbody></table>`
  }
  $('baseline').onchange=()=>{benchmark=alternatives[$('baseline').value].name;table()}
  table()
}
function presets(){
  const rows=builds.filter(b=>b.weapon===draft.weapon)
  popup(guns.get(draft.weapon).name+' presets',rows.map(b=>`<button class="preset" data-do="preset" data-id="${builds.indexOf(b)}">
    <strong>${mode(b)} · ${esc(b.style)} ${b.apex?'<span class="apex-label">Apex</span>':''}</strong>
    <small>${esc(partNames(b).join(' / '))}</small><code>${b.code}</code></button>`).join(''))
}
async function copyCode(code){
  try{await navigator.clipboard.writeText(code);notify('Build code copied')}
  catch{popup('Copy build code',`<input id="manualCopy" readonly value="${esc(code)}"><p>Press Ctrl+C to copy.</p>`);$('manualCopy').select()}
}
function importCode(){
  popup('Import weapon code',`<form id="codeForm">
    <label for="entered">MW4 weapon build code</label>
    <input id="entered" placeholder="C04-3YJ11-ZY11" autocomplete="off" maxlength="28" required>
    <p class="note">Supports catalog presets and mapped combinations. Importing replaces the current draft.</p>
    <div id="importError" role="status"></div><button class="primary">Open in builder</button>
    </form>`)
  $('entered').focus()
  $('codeForm').onsubmit=e=>{
    e.preventDefault()
    const input=$('entered').value.trim().toUpperCase()
    const result=codec.decode(input)
    if(usable(result)){edit(result);return}
    const off=codec.toggleWarlord(input,false), on=codec.toggleWarlord(input,true)
    $('importError').innerHTML=`<p class="warning">Unknown or conflicting parts. Check the code. Your current build is unchanged.</p>`+
      (on&&off?`<p>Warlord only · inferred Apex toggle, other slots unknown</p>${button('copy','Lumen on · '+on,'',on,'type="button"')} ${button('copy','Lumen off · '+off,'',off,'type="button"')}`:'')
  }
}
function saveDialog(){
  const w=guns.get(draft.weapon)
  popup('Save build',`<form id="saveForm"><label for="buildName">Build name</label>
    <input id="buildName" maxlength="60" required value="${esc(w.name+' · '+(arm.match(draft)?.style||'Custom'))}">
    <p class="note">Stored in this browser on this device. Export a backup from Saved to keep a copy.</p>
    <button class="primary">${icon('save')}Save to library</button></form>`)
  $('buildName').select()
  $('saveForm').onsubmit=e=>{
    e.preventDefault()
    const name=$('buildName').value.trim()
    if(!name)return
    saved.unshift({...draftOf(draft),name})
    persist('saved',saved)
    $('savedCount').textContent=saved.length
    modal.close()
    notify('Saved '+name)
  }
}
function weaponsPage(){
  app.innerHTML=`<div class="pagehead"><div><div class="eyebrow">Catalog / ${arm.weapons.length} weapons</div><h1>Weapons</h1></div>${button('gear',icon('layers')+'Plan class')}</div>
    <div class="filters">${searchBox('Weapon or Apex')}<select id="category" aria-label="Weapon class"><option value="">All classes</option>${db.classes.map(c=>opt(c.id,c.plural)).join('')}</select>
    <select id="sort" aria-label="Sort weapons">${[['name','Alphabetical'],['rpm','Fire rate ↓'],['ads','ADS time ↑'],['bv','Velocity ↓'],['mag_size','Magazine ↓'],['pick','MP pick rate ↓']].map(([k,v])=>opt(k,v)).join('')}</select></div>
    <div class="panel scroll"><table class="catalog"><thead><tr><th>Weapon</th><th>Class</th><th>RPM</th><th>Mag</th><th>ADS</th><th>Velocity</th><th>MP picks</th><th>DMZ tier</th><th>Apex</th><th></th></tr></thead><tbody id="weaponRows"></tbody></table></div>
    <p class="note">Base values from community data. Multiplayer picks from CODMunity, DMZ rankings from DMZ Radar. Select a weapon to start with stock parts.</p>`
  function list(){
    const term=$('search').value.toLowerCase(), cat=$('category').value, key=$('sort').value
    const value=w=>key==='pick'?db.pickRates[w.id]:arm.base(w.id)[key]
    const sorted=arm.weapons.filter(w=>(!cat||cat===w.class)&&[w.name,w.apex?.name,category(w)].join(' ').toLowerCase().includes(term)).sort((a,b)=>{
      if(key==='name')return a.name.localeCompare(b.name)
      return key==='ads'?(value(a)??Infinity)-(value(b)??Infinity):(value(b)??-1)-(value(a)??-1)
    })
    $('weaponRows').innerHTML=sorted.map(w=>{
      const base=arm.base(w.id),pick=db.pickRates[w.id]
      return `<tr data-do="stock" data-id="${w.id}"><td>${button('stock',esc(w.name),'text',w.id)}</td><td>${category(w)}</td>
      <td>${fmt('rpm',base.rpm)}</td><td>${fmt('mag_size',base.mag_size)}</td><td>${val('ads',base.ads)}</td><td>${val('bv',base.bv)}</td>
      <td>${pick!=null?pick+'%':'—'}</td><td>${db.tiers.find(t=>t.weapon===w.id&&t.source==='dmzradar')?.tier||'—'}</td>
      <td>${esc(w.apex?.name||'—')}</td><td>${tool('compareGun','compare','Compare against current build',w.id)}</td></tr>`
    }).join('')||'<tr><td colspan="10">No weapons match these filters.</td></tr>'
  }
  $('search').oninput=$('category').onchange=$('sort').onchange=list
  list()
}
function searchBox(placeholder){
  return `<label class="search">${icon('search')}<input type="search" id="search" aria-label="Search" placeholder="${esc(placeholder)}"></label>`
}

const actions={
 close:()=>modal.close(),save:saveDialog,copy:copyCode,stock:id=>edit({weapon:id,parts:{}}),
 presets,preset:id=>edit(builds[id]),slot:picker,equip,remove:slot=>{const p={...draft.parts};delete p[slot];changeParts(p)},
 clear:()=>changeParts({}),reset:()=>preview.reset(),expand:()=>$('scene').classList.toggle('expanded'),
 stats:()=>statsDialog(),compare:()=>statsDialog(true),compareGun:id=>{benchmark='Stock '+guns.get(id).name;statsDialog(true)},
 help:()=>popup('Import into MW4','<p>In Create a Class, open the primary or secondary weapon tile. Select the matching weapon, then Builds → Import Weapon Build Code. Paste the code and check the parts before saving.</p><p>Inferred codes are experimental. Planner-only combinations have no mapped code. Class equipment is stored separately.</p>'),
 weapons:()=>navigate('weapons'),finder:()=>{scope='single';finderWeapon=draft.weapon;navigate('finder')},gear:()=>planClass()
}
document.addEventListener('click',e=>{
 const target=e.target.closest('[data-do]')
 if(target&&actions[target.dataset.do])actions[target.dataset.do](target.dataset.id)
})
document.addEventListener('keydown',e=>{if(e.key==='Escape')$('scene')?.classList.remove('expanded')})
window.addEventListener('hashchange',render)
