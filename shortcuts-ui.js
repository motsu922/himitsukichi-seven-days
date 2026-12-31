'use strict'
// The row of shortcut buttons, on the camp screen and during work, and the
// page where they are chosen. The rules are in shortcuts.js.
const ShortcutsUI=(()=>{
 const pick=(v,p)=>typeof v==='function'?v(p):v
 // ---- How a job looks and reads. Shared by every picture button.
 const photo=i=>'<span class="mealPhoto" aria-hidden="true" style="--col:'+i%10+';--line:'+Math.floor(i/10)+'"></span>'
 function jobArt(jobs,n=30){
  const [a,i]=jobs.at(-1)
  return a==='cook'||a==='savor'?photo(i):Pictos.art(a==='quick'?Pictos.action(...Game.shortJobs[i]):Pictos.action(a,i),n)
 }
 function jobName(jobs,p){
  const [a,i]=jobs.at(-1)
  return a==='heat'?Planner.heatName(p):a==='moment'?Memories.jobs(p)[i]?.name:Planner.label(a,i,p)
 }
 // Plain words for the few everyday jobs the planner only answers vaguely.
 function whyNot(p,a,i){
  if(Game.needsBoat(p,a,i))return '要ボート'
  if(a==='kindle')return p.split?'作業済み':!p.wood?'木材不足':'薪は乾いている'
  if(a==='drink')return p.water<1?'飲み水がない':'水分は足りている'
  if(a==='rinse')return p.washed?'作業済み':!p.raw?'生活用水がない':'ストレスなし'
  if(a==='fetch'&&p.raw>=10)return '満水'
  return Planner.reason(p,a,i)
 }
 const nameOf=(e,p)=>e.name||jobName(e.jobs(p),p)
 function art(e,p,n){
  if(e.icon)return icon(e.icon,n)
  if(e.pict)return Pictos.art(e.pict,n)
  return jobArt(e.jobs(p),n)
 }
 const entries=()=>Shortcuts.own(s).map(Shortcuts.parse)
 const reason=({bad:[a,i],at})=>whyNot(at,a,i)
 // One press is the order. When it cannot be done, say what is missing.
 function press(e){
  const p=Life.projected()
  if(!p)return
  const plan=Shortcuts.plan(p,e),name=e.key==='eat'||!e.name?jobName(plan.jobs,p):e.name
  if(plan.bad){notice((e.name||name)+' ・ '+reason(plan));return}
  Life.command(plan.jobs)
 }
 function render(){
  document.getElementById('cutBar')?.remove()
  if(!s||s.end||typeof Life==='undefined'||FirstCamp.active(s))return
  const deck=document.querySelector('#watchBar.following .watchDeck'),dock=document.querySelector('#campDock')
  if(!deck&&(!dock||Planner.running))return
  const list=entries()
  if(deck&&!list.length)return
  const bar=document.createElement('nav')
  bar.id='cutBar';bar.setAttribute('aria-label','ショートカット');bar.dataset.n=list.length
  for(const e of list){
   const plan=Shortcuts.plan(s,e),b=document.createElement('button'),name=nameOf(e,s)
   b.type='button';b.className='cut'+(plan.bad?' cannot':'');b.dataset.cut=e.key
   const waiting=s.queue?.filter(([a,i])=>{const [x,y]=plan.jobs.at(-1);return a===x&&i===y}).length
   b.innerHTML=art(e,s,25)+'<span>'+(pick(e.short,s)||name)+'</span>'+(waiting?'<em>'+waiting+'</em>':'')
   b.title=name+(plan.bad?' ・ '+reason(plan):'');b.setAttribute('aria-label',b.title)
   b.onclick=()=>press(e)
   bar.append(b)
  }
  if(!deck){
   const edit=document.createElement('button')
   edit.type='button';edit.className='cutEdit';edit.title='ショートカットを選ぶ';edit.setAttribute('aria-label',edit.title)
   edit.innerHTML=icon(list.length?'edit':'plus',18)+(list.length?'':'<span>ショートカット</span>')
   edit.onclick=open
   bar.append(edit)
  }
  deck?deck.append(bar):dock.before(bar)
 }
 // Pin or unpin from anywhere. The save keeps it.
 function pin(key,done){
  const result=Shortcuts.toggle(s,key)
  if(result==='full'){
   const text='ショートカットは'+Shortcuts.max+'つまで。どれかを外すと入れられます',page=document.querySelector('#cutPage .cutFull')
   if(page){page.textContent=text;page.hidden=false}else notice(text)
   return
  }
  if(!result)return
  save();render();done?.(result==='on')
 }
 function open(){
  if(!s||s.end||document.querySelector('#cutPage'))return
  Life.close();CampNav.close()
  const d=document.createElement('dialog')
  d.id='cutPage';d.setAttribute('aria-label','ショートカット')
  function draw(){
   const scroll=d.querySelector('.cutChoices')?.scrollTop||0
   const mine=Shortcuts.own(s).map(Shortcuts.parse)
   const slot=e=>'<button type="button" class="cut" data-drop="'+e.key+'" aria-label="'+nameOf(e,s)+'を外す">'+art(e,s,27)+'<span>'+(pick(e.short,s)||nameOf(e,s))+'</span><i>'+icon('x',12)+'</i></button>'
   const extra=Shortcuts.own(s).filter(k=>!Object.hasOwn(Shortcuts.daily,k)&&!Shortcuts.gathering.includes(k))
   const choice=key=>{
    const e=Shortcuts.parse(key),on=Shortcuts.has(s,key)
    return '<button type="button" data-pick="'+key+'" aria-pressed="'+on+'">'+art(e,s,30)+'<span>'+nameOf(e,s)+'</span>'+(on?'<i>'+icon('check',14)+'</i>':'')+'</button>'
   }
   d.innerHTML='<header><b>'+icon('star',22)+'ショートカット</b><small>'+mine.length+' / '+Shortcuts.max+'</small><button type="button" class="circle" aria-label="閉じる">'+icon('x',19)+'</button></header>'+
    '<div class="cutSlots">'+mine.map(slot).join('')+'<b class="cutEmpty"></b>'.repeat(Shortcuts.max-mine.length)+'</div><p class="cutFull" role="status" hidden></p>'+
    '<div class="cutChoices"><h3>毎日のこと</h3><div class="cutGrid">'+Object.keys(Shortcuts.daily).map(choice).join('')+'</div>'+
    '<h3>採集</h3><div class="cutGrid">'+Shortcuts.gathering.map(choice).join('')+'</div>'+
    (extra.length?'<h3>そのほか</h3><div class="cutGrid">'+extra.map(choice).join('')+'</div>':'')+'</div>'
   d.querySelector('header .circle').onclick=()=>d.close()
   for(const b of d.querySelectorAll('[data-pick],[data-drop]'))b.onclick=()=>{pin(b.dataset.pick||b.dataset.drop,()=>draw())}
   d.querySelector('.cutChoices').scrollTop=scroll
  }
  draw()
  d.onclick=e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}}
  d.onclose=()=>d.remove()
  document.body.append(d);d.showModal()
 }
 return {render,open,pin,press,photo,jobArt,jobName,whyNot}
})()
YaeiLocale.rows({
 'ショートカット':['Shortcuts','快捷按钮','바로 가기','ปุ่มลัด','Atalhos'],
 'ショートカットを選ぶ':['Choose shortcuts','选择快捷按钮','바로 가기 고르기','เลือกปุ่มลัด','Escolher atalhos'],
 'ショートカットは5つまで。どれかを外すと入れられます':['Up to 5 shortcuts. Take one off to add another','最多5个快捷按钮。取下一个后才能添加','바로 가기는 5개까지. 하나를 빼면 넣을 수 있습니다','ปุ่มลัดได้สูงสุด 5 ปุ่ม เอาออกหนึ่งปุ่มก่อนเพิ่ม','Até 5 atalhos. Retire um para adicionar outro'],
 '毎日のこと':['Every day','日常','매일 하는 일','เรื่องประจำวัน','Dia a dia'],
 'そのほか':['Others','其他','그 밖','อื่น ๆ','Outros'],
 '食べる':['Eat','吃饭','먹기','กิน','Comer'],
 '飲む':['Drink','喝水','마시기','ดื่ม','Beber'],
 '休む':['Rest','休息','쉬기','พัก','Descansar'],
 '眠る':['Sleep','睡觉','자기','นอน','Dormir'],
 '休む・眠る':['Rest or sleep','休息・睡觉','쉬기·자기','พัก/นอน','Descansar ou dormir'],
 '食器':['Dishes','餐具','설거지','จาน','Louça'],
 '食器洗い':['Wash the dishes','洗餐具','설거지','ล้างจาน','Lavar a louça'],
 '薪をくべる':['Feed the fire','添柴','장작 넣기','เติมฟืน','Pôr lenha'],
 '水くみ':['Fetch water','打水','물 긷기','ตักน้ำ','Buscar água'],
 '煮沸':['Boil','煮沸','끓이기','ต้มน้ำ','Ferver'],
 '水浴び':['Bathe','洗澡','목욕','อาบน้ำ','Banho'],
 '要ボート':['Needs a boat','需要船','배 필요','ต้องใช้เรือ','Precisa de barco'],
 '作業済み':['Already done','已完成','이미 했음','ทำแล้ว','Já feito'],
 '薪は乾いている':['The firewood is dry','柴已经干了','장작이 말라 있음','ฟืนแห้งแล้ว','A lenha está seca'],
 '飲み水がない':['No drinking water','没有饮用水','마실 물 없음','ไม่มีน้ำดื่ม','Sem água potável'],
 '水分は足りている':['Not thirsty','不口渴','목마르지 않음','ยังไม่กระหาย','Sem sede'],
 '生活用水がない':['No raw water','没有生活用水','생활용수 없음','ไม่มีน้ำใช้','Sem água de uso'],
 'ストレスなし':['No stress','没有压力','스트레스 없음','ไม่เครียด','Sem stress'],
 'を外す':[': take off','：取下',' 빼기',': เอาออก',': retirar']
})
