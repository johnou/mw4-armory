'use strict'

// Keep working selections private until the user applies the class.
function planClass(){
  const active = arm.weapons.find(w=>w.id===draft.weapon)
  const previous = draft.gear || {}
  const formId = 'class-plan'
  const bySlot = slot=>arm.weapons.filter(w=>w.slot===slot)
  const choose = (list,id)=>list.some(item=>item.id===id) ? id : list[0]?.id
  const perks = [1,2,3].map(tier=>db.perks.filter(item=>item.tier===tier &&
    (item.id!=='overkill'||active.slot!=='secondary')))
  const types = ['tactical','lethal','field-upgrade']
  const equipment = types.map(type=>db.equipment.filter(item=>item.type===type))
  const streaks = db.killstreaks.slice().sort((a,b)=>a.kills-b.kills)
  const lookup = new Map([...arm.weapons,...db.perks,...db.equipment,...streaks].map(item=>[item.id,item]))
  const field = name=>$(formId+'-'+name)
  const selected = name=>field(name).value
  const options = (list,id)=>list.map(item=>opt(item.id,item.kills ? item.name+' · '+item.kills : item.name,id===item.id)).join('')
  function picker(name,title,list,initial,fixed=false){
    return '<label><span>'+esc(title)+'</span><select id="'+formId+'-'+name+'"'+(fixed?' disabled':'')+'>'+
      options(list,choose(list,initial))+'</select></label>'
  }
  function section(title,controls){
    return '<fieldset><legend>'+esc(title)+'</legend><div class="gear-row">'+controls+'</div></fieldset>'
  }
  const slots=['primary','secondary','melee']
  const weapons=slots.map((slot,i)=>picker(slot,['Primary','Secondary','Melee'][i]+(slot===active.slot?' · active':''),
    bySlot(slot),slot===active.slot?active.id:previous[slot],slot===active.slot||bySlot(slot).length===1)).join('')
  const perkInputs=perks.map((list,i)=>picker('perk'+i,'Tier '+(i+1),list,previous.perks?.[i])).join('')
  const equipmentInputs=equipment.map((list,i)=>picker(types[i],['Tactical','Lethal','Field upgrade'][i],
    list,previous.equipment?.[types[i]])).join('')
  const used=new Set()
  const streakInputs=[0,1,2].map(i=>{
    const candidates=streaks.filter(s=>!used.has(s.id))
    const preferred=candidates.find(s=>s.id===previous.killstreaks?.[i])||candidates.find(s=>s.kills===4+2*i)||candidates[0]
    used.add(preferred.id)
    return picker('streak'+i,'Streak '+(i+1),streaks,preferred.id)
  }).join('')
  const intro=active.slot==='secondary'?'Choose a primary weapon in the builder to plan an Overkill class.'
    :'Choose Overkill in tier 1 to carry a second primary weapon.'
  popup('Plan class','<form id="'+formId+'">'+
    '<p class="gear-intro">'+esc(intro)+'</p>'+
    section('Weapons',weapons)+section('Perks',perkInputs)+section('Equipment',equipmentInputs)+
    section('Killstreaks · kills required',streakInputs)+
    '<div class="gear-detail" aria-live="polite"></div>'+
    '<div class="gear-end"><small>Saved with the build locally. Weapon codes only include attachments.</small>'+
    '<button type="button" data-do="close">Cancel</button><button type="submit" class="primary">Apply class</button></div></form>',true)
  const form=$(formId),detail=form.querySelector('.gear-detail')
  function secondary(preferred){
    if(active.slot==='secondary')return
    const overkill=selected('perk0')==='overkill'
    const list=overkill?bySlot('primary').filter(w=>w.id!==selected('primary')):bySlot('secondary')
    const control=field('secondary')
    control.previousElementSibling.textContent=overkill?'Second primary':'Secondary'
    control.innerHTML=options(list,choose(list,preferred))
  }
  function syncStreaks(){
    const choices=[0,1,2].map(i=>selected('streak'+i))
    for(let i=0;i<3;i++){
      for(const option of field('streak'+i).options){
        option.disabled=choices.includes(option.value)&&option.value!==choices[i]
      }
    }
  }
  function describe(control){
    const item=lookup.get(control.value)
    if(!item)return
    const info=item.unlockLevel?' · Level '+item.unlockLevel:''
    detail.innerHTML='<strong>'+esc(item.name+info)+'</strong> '+esc(item.summary||item.caliber||'')
  }
  secondary(previous.secondary)
  syncStreaks()
  describe(field(active.slot))
  form.addEventListener('focusin',event=>{
    if(event.target.tagName==='SELECT')describe(event.target)
  })
  form.onchange=event=>{
    if(event.target===field('perk0')||event.target===field('primary'))secondary(selected('secondary'))
    syncStreaks()
    describe(event.target)
  }
  form.onsubmit=event=>{
    event.preventDefault()
    draft.gear={
      primary:selected('primary'),secondary:selected('secondary'),melee:selected('melee'),
      perks:perks.map((_,i)=>selected('perk'+i)),
      equipment:Object.fromEntries(types.map(type=>[type,selected(type)])),
      killstreaks:[0,1,2].map(i=>selected('streak'+i))
    }
    $('modal').close()
    if($('codebar'))refresh()
    else persist('draft',draft)
    notify('Class applied to the current build.')
  }
}
