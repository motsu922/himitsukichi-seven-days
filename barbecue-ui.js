// Hand-tended skewers at the existing campfire. Inventory is committed at serving.
const GrillUI=(()=>{
 const art=(id,n=30)=>Pictos.art(Pictos.foods[id],n)
 const link=()=>world?'<button data-a="barbecue" class="layoutLink bbqLink">'+art(5,24)+' バーベキュー '+icon('fire',17)+'</button>':''
 function outcome(state,meal){
  const gain=Math.min(100-state.full,meal.gain)
  const stress=Game.settle(state.stress,meal.stress)-state.stress
  return actionImpact({time:Game.timeLabel(state,'bbq',meal.key),hp:0,stress,hygiene:-Math.min(2,Game.hygiene(state)),injuryRisk:Game.injuryRisk(state,'bbq',0)})+
   '<span class="grillGain" aria-label="満腹度 '+Game.sign(gain)+'">'+icon('food',14)+Game.sign(gain)+'</span>'
 }
 function open(index){
  if(!s||s.end||Planner.running||!world||document.querySelector('#bbq,#firesideBar'))return
  const dialog=document.createElement('dialog'),items=[]
  dialog.id='bbq';dialog.setAttribute('aria-label','バーベキュー')
  dialog.innerHTML='<header>'+icon('fire',26)+'<b>バーベキュー</b><button class="circle" data-quit aria-label="閉じる">'+icon('x')+'</button></header>'+
   '<div class="skewers" aria-label="選んだ食材"></div><div class="grillFoods"></div>'+
   '<div class="bbqStatus" role="status"></div><button class="bbqStart" data-start></button>'
  document.body.append(dialog)
  const stands=Layout.initial(s).map((p,i)=>({p,i})).filter(({p})=>p.type==='custom'&&p.role==='grill')
  const select=document.createElement('select')
  if(stands.length){
   select.setAttribute('aria-label','焼く場所')
   select.append(new Option('焚き火で焼く','-1'))
   for(const {p,i} of stands)select.append(new Option('火を移す ・ '+Layout.label(p),i))
   select.value=String(stands.some(o=>o.i===index)?index:stands[0].i)
   dialog.querySelector('header').after(select)
  }
  const slots=dialog.querySelector('.skewers'),foods=dialog.querySelector('.grillFoods')
  const start=dialog.querySelector('[data-start]'),status=dialog.querySelector('.bbqStatus')
  const ids=Barbecue.ids.filter(id=>id<27||s.food[id]>0)
  const available=id=>(s.food[id]||0)-items.filter(n=>n===id).length
  function refresh(){
   slots.innerHTML=Array.from({length:3},(_,j)=>items[j]===undefined?'<span>'+icon('plus',23)+'</span>':
    '<button data-remove="'+j+'" aria-label="'+Game.foods[items[j]]+'を外す">'+art(items[j],35)+icon('x',13)+'</button>').join('')
   foods.innerHTML=ids.map(id=>'<button data-ingredient="'+id+'" '+(items.length===3||!available(id)?'disabled':'')+' title="'+Game.foods[id]+'">'+art(id,27)+'<small>'+Game.foods[id]+'</small><b>'+available(id)+'</b></button>').join('')
   const ready=Barbecue.ready(s),missing=!ids.some(id=>s.food[id]>0)
   start.disabled=Boolean(Barbecue.check(s,items))
   start.innerHTML=icon('fire',21)+' 焼き始める'
   start.dataset.action='grill'
   if(ready){
    status.textContent=ready
    if(!s.heat&&!s.embers){start.disabled=false;start.innerHTML=icon('fire',21)+' 焚き火の手入れ';start.dataset.action='fireMenu'}
   }else if(missing){
    status.textContent='魚や肉、きのこ、いもなどを集めよう'
    start.disabled=false;start.innerHTML=icon('tree',21)+' 食材探し';start.dataset.action='getMenu'
   }else if(!items.length)status.textContent='串に刺す食材を1〜3つ選ぼう'
   else{
    const d=Barbecue.preview(s,items,'perfect')
    status.innerHTML=recipeMastery(s,d.key)+' <small>上手に焼けたら'+(d.repeats?' ・ 食べ慣れた味':'')+'</small><div class="grillImpact">'+outcome(s,d)+'</div>'
   }
  }
  dialog.onclick=e=>{
   const b=e.target.closest('button')
   if(!b||b.disabled)return
   const d=b.dataset
   if(d.quit!=null)return dialog.close()
   if(d.ingredient!=null)items.push(+d.ingredient)
   if(d.remove!=null)items.splice(+d.remove,1)
   if(d.start!=null){
    if(d.action!=='grill'){dialog.close();show(d.action);return}
    if(Barbecue.check(s,items))return
    dialog.close()
    world.fireside(items.slice(),stands.length?Number(select.value):-1)
    return
   }
   refresh()
  }
  dialog.onclose=()=>dialog.remove()
  refresh();dialog.showModal()
 }
 function cook(w,state,items,bar,facing,signal,exit,stand){
  const grill=CampGrill(w,state,items,stand)
  const secondsPerSide=(state.heat?8:9.5)*Kitchen.skill(state,Barbecue.preview(state,items).key).pace
  grill.root.rotation.y=facing
  bar.classList.add('bbqBar')
  bar.setAttribute('aria-label','炭火焼き')
  const gauge=side=>'<div class="grillGauge"><small>'+side+'</small><div><i></i></div></div>'
  bar.innerHTML='<div class="bbqMeters"><div class="grillNote" role="status">火のそばへ</div><div class="grillImpact" role="status"></div>'+gauge('表')+gauge('裏')+'</div>'+
   '<div class="bbqButtons"><button data-grill="turn" disabled>'+icon('rotate',19)+' 返す</button>'+
   '<button data-grill="plate" disabled>'+icon('cook',19)+' 盛り付け</button>'+
   '<button data-grill="eat" disabled>'+icon('food',20)+' 食べる</button>'+
   '<button data-grill="exit" aria-label="基地へ戻る" title="基地へ戻る">'+icon('left',18)+' 戻る</button></div>'
  const note=bar.querySelector('.grillNote'),gauges=bar.querySelectorAll('.grillGauge')
  const effect=bar.querySelector('.grillImpact')
  const turn=bar.querySelector('[data-grill=turn]'),eat=bar.querySelector('[data-grill=eat]')
  const back=bar.querySelector('[data-grill=exit]')
  const plate=bar.querySelector('[data-grill=plate]')
  const heat=[0,0]
  let side=0,rotation=0,grade='',eaten=0,complete=false,served='',elapsed=0,lastNote=''
  const remaining=()=>complete?(1-eaten)*grill.duration:0
  function update(){
   const least=Math.min(...heat),most=Math.max(...heat)
   grade=least<.74?'':most>=1.48?'burnt':least>=.91&&most<=1.26?'perfect':'done'
   const active=rotation===side
   turn.disabled=!active||complete
   plate.disabled=!grade||!active||complete
   eat.disabled=plate.disabled||state.ate
   const tip=complete?served:grade?({perfect:'絶妙な焼き加減！',done:'食べごろ',burnt:'少し焦げた…'})[grade]:
    !active?'串を返しています':heat[side]<.74?'こんがり焼こう':heat[side]<1.27?'今が返しどき！':'焦げる前に返そう'
   if(lastNote!==tip){
    note.textContent=tip;lastNote=tip
    effect.innerHTML=grade&&!complete?outcome(state,Barbecue.preview(state,items,grade)):''
   }
   bar.dataset.grade=grade
   gauges.forEach((g,i)=>{
    g.classList.toggle('active',i===side&&!complete)
    g.querySelector('i').style.left=(heat[i]/1.8*100)+'%'
   })
  }
  function serve(){
   if(!grade||complete||eat.disabled)return
   const before=s.full,stress=s.stress
   if(!Barbecue.serve(s,items,grade)){exit();return}
   const {x,z}=w.actor.root.position
   CampDishes.leave(s,{x,z,faceX:x+Math.sin(facing),faceZ:z+Math.cos(facing),hearth:true})
   save();complete=true;back.disabled=true
   served=({perfect:'大成功',done:'いただきます',burnt:'ほろ苦い…'})[grade]+'　満腹'+Game.sign(s.full-before)+'　満足度'+Game.sign(stress-s.stress)
   bar.classList.add('served')
   document.body.classList.remove('grilling')
   update()
  }
  bar.addEventListener('click',e=>{
   const cmd=e.target.closest('button')?.dataset.grill
   if(cmd==='turn'&&!turn.disabled){side=1-side;update()}
   if(cmd==='plate'&&!plate.disabled&&Barbecue.plate(s,items,grade)){
    complete=true;save();exit();show('cookMenu');return
   }
   if(cmd==='eat')serve()
   if(cmd==='exit'&&!back.disabled)exit()
  },{signal})
  function frame(t,dt,settle){
   if(settle>.97&&!complete){
    if(!elapsed)document.body.classList.add('grilling')
    elapsed+=dt
    rotation+=Math.sign(side-rotation)*Math.min(Math.abs(side-rotation),dt*1.82)
    if(side===rotation)heat[side]=Math.min(1.8,heat[side]+dt/secondsPerSide)
    update()
   }
   const was=eaten
   if(complete)eaten=dt>=remaining()?1:eaten+dt/grill.duration
   if(complete&&eaten<1){
    const k=Math.floor(eaten*items.length)
    if(!was||Math.floor(was*items.length)!==k)note.textContent=Game.foods[items[k]]+'の串焼きを味わう　'+(k+1)+' / '+items.length
   }else if(was<1&&eaten===1){
    note.textContent=served
    back.disabled=false
   }
   const pose=grill.frame(t,heat[0],heat[1],rotation,eaten)
   const reach=Math.sin(Math.PI*rotation)
   const sizzle=complete||!elapsed?0:Math.min(1,Math.max(...heat)*3.5)*(1-.58*reach)
   return {...pose,reach,sizzle,eaten,grip:grill.grip,hold:grill.hold}
  }
  return {frame,duration:grill.duration,get remaining(){return remaining()},
   dispose(){document.body.classList.remove('grilling');grill.dispose()}}
 }
 return {open,link,cook}
})()
