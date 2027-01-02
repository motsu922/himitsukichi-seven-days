'use strict'
// The column of shortcut buttons, on the camp screen and during work, and the
// page where they are chosen. The rules are in shortcuts.js.
const ShortcutsUI=(()=>{
 const pick=(v,p)=>typeof v==='function'?v(p):v
 // ---- How a job looks and reads. Shared by every picture button.
 const photo=i=>'<span class="mealPhoto" aria-hidden="true" style="--col:'+i%10+';--line:'+Math.floor(i/10)+'"></span>'
 function jobArt(jobs,n=30){
  const [a,i]=jobs.at(-1)
  return a==='cook'||a==='savor'||a==='eat'&&Game.recipes[i]?photo(i):Pictos.job(a,i,n)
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
  if(a==='rinse')return p.washed?'作業済み':!p.raw?'生活用水がない':'満足度は満タン'
  if(a==='fetch'&&p.raw>=Game.tankCapacity)return '満水'
  return Planner.reason(p,a,i)
 }
 const nameOf=(e,p)=>e.name||jobName(e.jobs(p),p)
 // A shortcut needs a short, distinct caption. Its accessible name includes
 // the full action, recipe and any reason the order is unavailable.
 const brief={mixed:'木と石',wood:'木材',stone:'自然石',drift:'流木',sand:'砂',worms:'ミミズ',mow:'草刈り',launder:'洗濯',roadside:'古い道路',mine:'採掘',pan:'砂金',kindle:'薪割り'}
 function caption(e,p){
  const [action,i]=e.job||[]
  if(action==='get')return i<2?Game.maps[p.map][4][i]:i===2?'釣り':'狩り'
  if(action==='bamboo')return Game.countries[p.map].material
  if(action==='eat')return Game.mealName(i)
  if(action==='cook')return Game.recipes[i][0]
  return pick(e.short,p)||brief[action]||nameOf(e,p)
 }
 function art(e,p,n){
  if(e.icon)return icon(e.icon,n)
  if(e.pict)return Pictos.art(e.pict,n)
  return jobArt(e.jobs(p),n)
 }
 const entries=()=>[...Shortcuts.own(s).map(Shortcuts.parse),...(Shortcuts.hobby(s)&&!Shortcuts.hidden(s)?[Shortcuts.hobby(s)]:[])]
 let greeted
 const reason=({bad:[a,i],at})=>whyNot(at,a,i)
 // One press is the order. When it cannot be done, say what is missing.
 function press(e){
  const p=Life.projected()
  if(!p)return
  const plan=Shortcuts.plan(p,e),name=e.key==='eat'||e.hobby||!e.name?jobName(plan.jobs,p):e.name
  if(plan.bad){notice((e.name||name)+' ・ '+reason(plan));return}
  Life.order(plan.jobs)
 }
 // Keep one scrollable column within the free space below the status card.
 // Recalculate on folding, screen rotation and changes to the action queue.
 function thumb(items){
  const bar=items.parentElement,h=items.clientHeight,total=items.scrollHeight
  const overflow=h>0&&total>h+1
  bar.classList.toggle('cutScroll',overflow)
  if(!overflow)return
  const size=Math.min(h,Math.max(14,h*h/total))
  bar.style.setProperty('--thumb-height',size+'px')
  bar.style.setProperty('--thumb-top',items.offsetTop+(h-size)*Math.max(0,Math.min(1,items.scrollTop/(total-h)))+'px')
 }
 const fit=()=>{
  const bar=document.getElementById('cutBar')
  if(!bar)return
  const box=q=>document.querySelector(q)?.getBoundingClientRect()
  const status=box('#ui .status'),deck=box('#campShelf')||box('#watchBar .watchDeck')||box('#ui .actions')
  const edge=bar.getBoundingClientRect().right
  const top=status?.height&&status.left<edge?Math.ceil(status.bottom)+7:8
  const bottom=deck?.height&&deck.left<edge?Math.floor(deck.top)-8:innerHeight-8
  bar.style.visibility=bottom-top<44&&document.getElementById('campShelf')?'hidden':''
  bar.style.setProperty('--rail-top',top+'px')
  bar.style.setProperty('--rail-bottom',innerHeight-bottom+'px')
  thumb(bar.querySelector('#cutItems'))
 }
 let observer
 const foldKey='yaei.shortcuts.folded'
 let folded=false
 try{folded=localStorage.getItem(foldKey)==='1'}catch{}
 function addFold(bar,items){
  const b=document.createElement('button')
  b.id='cutFold';b.type='button'
  b.setAttribute('aria-controls',items.id)
  function sync(){
   b.title=folded?'ショートカットを開く':'ショートカットを閉じる'
   b.setAttribute('aria-label',b.title)
   b.setAttribute('aria-expanded',String(!folded))
   b.innerHTML=icon('star',20)+icon(folded?'down':'up',15)
   items.hidden=folded
  }
  b.onclick=()=>{
   folded=!folded
   try{localStorage.setItem(foldKey,folded?'1':'0')}catch{}
   sync();fit()
  }
  sync();bar.append(b)
 }
 function render(){
  observer?.disconnect()
  const scroll=document.getElementById('cutItems')?.scrollTop||0
  document.getElementById('cutBar')?.remove()
  if(!s||s.end||typeof Life==='undefined'||FirstCamp.active(s))return
  if(!document.querySelector('#campDock'))return
  const list=entries()
  const bar=document.createElement('nav')
  bar.id='cutBar';bar.setAttribute('aria-label','ショートカット');bar.dataset.n=list.length
  const items=document.createElement('div')
  items.id='cutItems'
  if(list.length)addFold(bar,items)
  bar.append(items)
  for(const e of list){
   const plan=Shortcuts.plan(s,e),b=document.createElement('button'),name=nameOf(e,s)
   b.type='button';b.className='cut'+(plan.bad?' cannot':'')+(e.hobby?' ofHobby':'');b.dataset.cut=e.key
   const waiting=s.queue?.filter(([a,i])=>{const [x,y]=plan.jobs.at(-1);return a===x&&(a==='eat'?Game.mealOrder(i)===Game.mealOrder(y):i===y)}).length
   const meal=['cook','eat'].includes(e.job?.[0])
   b.innerHTML=art(e,s,25)+'<span class="cutLabel">'+caption(e,s)+'</span>'+(waiting?'<em>'+waiting+'</em>':'')
   if(meal)b.insertAdjacentHTML('beforeend','<i class="cutMethod">'+icon(e.job[0]==='cook'?'cook':'food',14)+'</i>')
   b.title=name+(plan.bad?' ・ '+reason(plan):'');b.setAttribute('aria-label',b.title)
   b.onclick=()=>press(e)
   items.append(b)
   if(e.hobby){if(greeted!==undefined&&greeted!==e.hobby)b.classList.add('new');greeted=e.hobby}
  }
  if(!list.some(e=>e.hobby))greeted=''
  const edit=document.createElement('button')
  edit.type='button';edit.className='cutEdit';edit.title='ショートカットを選ぶ';edit.setAttribute('aria-label',edit.title)
  edit.innerHTML=list.length?icon('edit',18):icon('star',20)+icon('plus',12)
  edit.onclick=open
  items.append(edit)
  document.body.append(bar)
  items.addEventListener('scroll',()=>thumb(items),{passive:true})
  observer??=new ResizeObserver(fit)
  // The rail's own height changes inside fit. Watch the surrounding HUD
  // only, so a rotation cannot re-enter the same resize notification.
  for(const node of document.querySelectorAll('body,#ui .status,#ui .actions,.watchDeck'))observer.observe(node)
  fit()
  if(scroll)items.scrollTop=scroll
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
   const mine=Shortcuts.own(s).map(Shortcuts.parse),hobby=Shortcuts.hobby(s),off=Shortcuts.hidden(s)
   const slot=e=>'<button type="button" class="cut" data-drop="'+e.key+'" aria-label="'+nameOf(e,s)+'を外す">'+art(e,s,27)+'<span>'+caption(e,s)+'</span><i>'+icon('x',12)+'</i></button>'
   const extra=Shortcuts.own(s).filter(k=>!Object.hasOwn(Shortcuts.daily,k)&&!Shortcuts.gathering.includes(k))
   const choice=key=>{
    const e=Shortcuts.parse(key),on=Shortcuts.has(s,key)
    return '<button type="button" data-pick="'+key+'" aria-pressed="'+on+'">'+art(e,s,30)+'<span>'+nameOf(e,s)+'</span>'+(on?'<i>'+icon('check',14)+'</i>':'')+'</button>'
   }
   d.innerHTML='<header><b>'+icon('star',22)+'ショートカット</b><small>'+mine.length+' / '+Shortcuts.max+'</small><button type="button" class="circle" aria-label="閉じる">'+icon('x',19)+'</button></header>'+
    '<div class="cutSlots">'+mine.map(slot).join('')+'<b class="cutEmpty"></b>'.repeat(Shortcuts.max-mine.length)+
     (hobby?'<button type="button" class="cut ofHobby'+(off?' off':'')+'" data-hobbycut aria-pressed="'+!off+'" aria-label="趣味のショートカット ・ '+hobby.name+'">'+icon(hobby.icon,27)+'<span>'+(hobby.short||hobby.name)+'</span><i>'+icon(off?'plus':'x',12)+'</i></button>':'')+'</div><p class="cutFull" role="status" hidden></p>'+
    '<div class="cutChoices"><h3>毎日のこと</h3><div class="cutGrid">'+Object.keys(Shortcuts.daily).map(choice).join('')+'</div>'+
    '<h3>採集</h3><div class="cutGrid">'+Shortcuts.gathering.map(choice).join('')+'</div>'+
    (extra.length?'<h3>そのほか</h3><div class="cutGrid">'+extra.map(choice).join('')+'</div>':'')+
    '<p class="cutTip">'+icon('star',16)+'<span>物に触れて出る候補も、星を押すと入れられます。</span></p></div>'
   d.querySelector('header .circle').onclick=()=>d.close()
   for(const b of d.querySelectorAll('[data-pick],[data-drop]'))b.onclick=()=>{pin(b.dataset.pick||b.dataset.drop,()=>draw())}
   const own=d.querySelector('[data-hobbycut]')
   if(own)own.onclick=()=>{if(off)delete s.cutHidden;else s.cutHidden=Hobby.of(s);save();render();draw()}
   d.querySelector('.cutChoices').scrollTop=scroll
  }
  draw()
  d.onclick=e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}}
  d.onclose=()=>d.remove()
  document.body.append(d);d.showModal()
 }
 return {fit,render,open,pin,press,photo,jobArt,jobName,whyNot}
})()
YaeiLocale.rows({
 'ショートカットを閉じる':['Collapse shortcuts','收起快捷方式','바로가기 접기','ย่อทางลัด','Recolher atalhos'],
 'ショートカットを開く':['Expand shortcuts','展开快捷方式','바로가기 펼치기','ขยายทางลัด','Expandir atalhos'],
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
 '満足度は満タン':['Mood is full','满足度已满','만족도 가득','ความพึงพอใจเต็ม','Satisfação cheia'],
 '趣味のショートカット':['Hobby shortcut','爱好快捷按钮','취미 바로 가기','ปุ่มลัดงานอดิเรก','Atalho do passatempo'],
 '新しい料理':['New dish','新菜','새 요리','เมนูใหม่','Prato novo'],'新料理':['New dish','新菜','새 요리','เมนูใหม่','Novo'],
 '虫':['Bugs','昆虫','곤충','แมลง','Insetos'],'草花':['Flowers','花草','들꽃','ดอกไม้','Flores'],'きのこ':['Mushrooms','蘑菇','버섯','เห็ด','Cogumelos'],
 '釣り':['Fishing','钓鱼','낚시','ตกปลา','Pesca'],'狩り':['Hunting','狩猎','사냥','ล่าสัตว์','Caça'],
 '宝石':['Gems','宝石','보석','อัญมณี','Gemas'],'宝石探し':['Look for gems','找宝石','보석 찾기','หาอัญมณี','Procurar gemas'],
 '板材':['Boards','板材','판자','ไม้แผ่น','Tábuas'],'板材づくり':['Saw boards','做板材','판자 만들기','เลื่อยไม้แผ่น','Serrar tábuas'],
 'を外す':[': take off','：取下',' 빼기',': เอาออก',': retirar']
})
