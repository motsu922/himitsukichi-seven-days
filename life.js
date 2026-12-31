// Live controls use the planner's queue. A preview never mutates the current camp.
const Life=(()=>{
 const groups=['採集','食事','水と火','建築','暮らし']
 const groupIcons=['tree','cook','drop','hammer','moon']

 const actionIcon=([a,i],n=19)=>Pictos.art(a==='quick'?Pictos.action(...Game.shortJobs[i]):Pictos.action(a,i),n)
 const copy=p=>structuredClone({...p,sandbox:undefined})
 function can(p,[a,i]){return Game.act(copy(p),a,i)}
 function meals(p){
  return Game.recipes.map((_,i)=>['cook',i]).filter(([,i])=>!Game.dish(p,i).err)
   .sort((a,b)=>score(b[1])-score(a[1]))
  function score(i){
   const d=Game.dish(p,i)
   return Math.min(100-p.full,d.gain)-d.stress*1.2+(p.goal===i?20:0)-d.liquid*3
  }
 }
 function water(p){
  const sources=[['fetch',0],['fetch',1]].filter(([,i])=>Number.isFinite(Game.waterDist(p,i)))
  sources.sort((a,b)=>Number(Game.needsBoat(p,...a))-Number(Game.needsBoat(p,...b))||Game.waterDist(p,a[1])-Game.waterDist(p,b[1]))
  const light=p.raw&&p.water<10&&!p.heat
  const next=light&&Game.hearth(p).reason==='自然石不足'?'mixed':light?'heat':'boil'
  return [['drink',0],[next,0],...sources]
 }
 let card,anchor,origin,down,touched=-1,pinning=false,openedAt=0
 function close(){
  if(card&&touched>=0)glow(-1)
  card?.remove();card=null;anchor=null;touched=-1;pinning=false
 }
 // Light up the thing the card belongs to. A paused work view needs a nudge
 // to draw it.
 function glow(index){
  world?.buildView?.glow?.(index)
  const stage=Journey.current?.stage
  if(stage)stage.dirty=true
 }
 function fit(){
  if(!card)return
  const {width,height}=card.getBoundingClientRect(),[x,y]=origin
  const css=getComputedStyle(document.documentElement)
  const edge=side=>9+(parseFloat(css.getPropertyValue('--safe-'+side))||0)
  const minX=edge('left'),maxX=innerWidth-edge('right')-width
  const minY=edge('top'),maxY=innerHeight-edge('bottom')-height
  function place(left,top){
   card.style.left=Math.max(minX,Math.min(left,maxX))+'px'
   card.style.top=Math.max(minY,Math.min(top,maxY))+'px'
  }
  if(anchor?.matches('[data-a=autopilot]')){
   const r=anchor.closest('#tools').getBoundingClientRect()
   const button=anchor.getBoundingClientRect()
   const status=$('#ui .status')?.getBoundingClientRect()
   const below=status&&r.right-width<status.right+8&&status.bottom+8<=maxY
   return place(r.right-width,Math.max(button.bottom,below?status.bottom:0)+8)
  }
  if(!anchor){
   // Beside the thing on a wide screen, else above or below it, whichever
   // side has the room, so that what was touched stays in view.
   const roomy=innerWidth>720,floor=document.querySelector('#campDock,.watchDeck')?.getBoundingClientRect().top??maxY+height
   card.style.maxHeight=''
   if(!roomy){
    const below=floor-8-(y+34),above=y-40-minY,low=below>=above
    const limit=Math.max(250,low?below:above)
    card.style.maxHeight=Math.round(limit)+'px'
    const h=card.getBoundingClientRect().height
    card.dataset.side=low?'below':'above'
    card.style.setProperty('--tip',Math.max(18,Math.min(width-18,x-Math.max(minX,Math.min(x-width/2,maxX))))+'px')
    return place(x-width/2,low?y+34:y-40-h)
   }
   delete card.dataset.side
  }
  const left=x+14<=maxX?x+14:x-width-14>=minX?x-width-14:(minX+maxX)/2
  place(left,y-62)
 }
 function popupAt(at,title,extra=''){
  close()
  anchor=at instanceof Element?at:null
  if(anchor){
   const r=anchor.getBoundingClientRect();origin=[r.right,r.top+r.height/2]
  }else origin=at
  card=document.createElement('section');card.id='lifeCard';card.className='glass'
  card.dataset.born=openedAt=performance.now()
  card.setAttribute('role','dialog')
  card.setAttribute('aria-label',title)
  card.innerHTML='<header><b></b><button class="lifeClose" aria-label="閉じる">'+icon('x',17)+'</button></header>'+extra
  card.querySelector('b').textContent=title
  card.querySelector('.lifeClose').onclick=close
  document.body.append(card)
 }
 function projected(){
  const {p,blocked}=Planner.simulate()
  if(blocked||p.end){
   close()
   notice(blocked?'先に実行できない予約を見直してください。':'ここで冒険が終了します。')
   return
  }
  return p
 }
 // Idle camp taps are orders. Leave an existing itinerary in its current
 // state so editing a saved plan never starts the day's work by accident.
 const reserving=()=>Planner.running||!!s.queue?.length
 // While the camper is at work, an order waits for the work in hand.
 const working=()=>Planner.running||!!Journey.current
 const mode=()=>working()?'今の行動のあと':reserving()?'予約に追加':Tempo.paused?'再生時に開始':'すぐに実行'
 function order(jobs){
  const start=!reserving()&&!working(),after=working()
  close()
  if(after)Planner.reserve(jobs)
  else{Planner.change(jobs);if(start)Planner.run()}
 }
 // Every choice is the same picture button, whatever opened the card.
 function pick(entry,target){
  if(entry.page)return page(entry)
  close()
  if(entry.run)entry.run()
  else if(entry.jobs)order(entry.jobs.map((j,k)=>target!=null&&k===entry.jobs.length-1?[...j,target]:j))
 }
 function choice(group,job,p,target){
  group.append(TouchMenu.tile({jobs:[job]},p,{mode:mode(),act:entry=>pick(entry,target)}))
 }
 // The star turns the card into a place to pin shortcuts: a tap then pins or
 // unpins that choice instead of ordering it.
 function setPinning(on){
  pinning=on
  if(!card)return
  card.classList.toggle('pinning',on)
  card.querySelector('.pinMode')?.setAttribute('aria-pressed',on)
  for(const b of card.querySelectorAll('.touchTile')){
   if(on){b.dataset.off=b.disabled?'1':'';b.disabled=!b.dataset.pin}
   else if(b.dataset.off!=null)b.disabled=b.dataset.off==='1'
  }
  let tip=card.querySelector('.pinTip')
  if(on&&!tip){tip=document.createElement('p');tip.className='pinTip';tip.textContent='ショートカットに入れる行動を選ぶ';card.querySelector('header').after(tip)}
  if(!on)tip?.remove()
  fit()
 }
 function head(extra=''){
  const header=card.querySelector('header'),title=header.querySelector('b')
  title.insertAdjacentHTML('afterend','<span class="thingState">'+extra+'</span><span class="whenMode'+(working()||reserving()?' later':'')+'">'+mode()+'</span><button type="button" class="pinMode" aria-pressed="false" title="ショートカットに登録" aria-label="ショートカットに登録">'+icon('star',18)+'</button>')
  header.querySelector('.pinMode').onclick=()=>setPinning(!pinning)
 }
 function fill(parts,p,target){
  const body=card.querySelector('.touchBody');body.textContent=''
  for(const part of parts){
   if(!part.list.length&&!part.title)continue
   if(part.title&&(parts.length>1||!part.list.length))body.insertAdjacentHTML('beforeend','<h4>'+icon(part.title[0],16)+part.title[1]+'</h4>')
   const grid=document.createElement('div');grid.className='lifeGrid '+(part.kind==='dishes'?'dishGrid':'jobGrid')
   for(const entry of part.list)grid.append(TouchMenu.tile(entry,p,{mode:mode(),act:e=>pick(e,target)}))
   body.append(grid)
  }
  fit()
 }
 let shown=null
 function page(entry){
  const {p,target}=shown
  fill(TouchMenu.pages(p,entry.page),p,target)
  const back=document.createElement('button')
  back.type='button';back.className='touchBack';back.innerHTML=icon('back',16)+'もどる'
  back.onclick=()=>fill(shown.parts,p,target)
  card.querySelector('.touchBody').append(back)
  if(pinning)setPinning(true)
  fit()
 }
 // The card of one thing in the camp.
 function thing(at,piece,index){
  const p=projected()
  if(!p)return
  const {state,parts,kind}=TouchMenu.sections(p,piece,index,working())
  popupAt(at,Layout.label(piece),'<div class="touchBody"></div>')
  card.classList.add('touchCard');card.dataset.kind=kind
  head(state)
  shown={p,parts,target:index}
  fill(parts,p,index)
  touched=index;glow(index)
 }
 function options(at,title,jobs,p,target,tab){
  const list=Planner.list(p)
  popupAt(at,title,'<div class="lifeGrid jobGrid"></div><nav></nav>')
  card.classList.add('touchCard');head()
  const grid=card.querySelector('.lifeGrid')
  const local=jobs.filter(job=>!Game.needsBoat(p,...job))
  const across=jobs.filter(job=>Game.needsBoat(p,...job))
  const showLocal=()=>{
   for(const job of local)if(!across.length||job[0]!=='drift'||p.wood>=4)choice(grid,job,p,target)
  }
  const west=Game.needsBoat(p,'wood',0)
  if(!west)showLocal()
  if(across.length){
   const tip=document.createElement('div')
   tip.className='lifeBoat';tip.textContent=p.wood<4?'対岸へはボートが必要。流木から木材4本を集めよう。':'対岸へ渡るにはボートが必要です。'
   grid.append(tip)
   if(p.wood>=4)choice(grid,['gear',9],p)
   else choice(grid,['drift',0],p)
   if(p.wood<4&&world&&!working()&&!Skills.raining(s)){
    const explore=document.createElement('button')
    explore.className='lifeChoice';explore.innerHTML=icon('tree',18)+'自由探索へ'
    explore.onclick=()=>{close();world.explore()}
    grid.append(explore)
   }
  }
  if(west)showLocal()
  if(tab!=null)for(const job of across)choice(grid,job,p,target)
  const nav=card.querySelector('nav')
  for(let k=0;k<groups.length;k++){
   const b=document.createElement('button')
   b.setAttribute('aria-label',groups[k]);b.title=groups[k]
   b.setAttribute('aria-pressed',k===tab)
   b.innerHTML=icon(groupIcons[k],19)
   b.onclick=()=>options(origin,groups[k],list[k],p,null,k)
   nav.append(b)
  }
  fit()
 }
 function needs(p,key){
  const eat=meals(p).slice(0,3),drink=water(p),night=p.turn%4===3
  const pack=Game.rations.map((_,k)=>['pack',k]).filter(([,k])=>!Game.ration(p,k).err)
  const rest=[night?'sleep':'rest',0],wood=['wood',0],food=['get',0]
  const fire=[]
  if(!p.heat&&['満腹度','desk','kitchen','chair','shelf'].includes(key)){
   const meal=key!=='shelf'&&Game.recipes.some((recipe,i)=>recipe[4]&&Planner.needsFire(Game.dish(p,i).err))
   const batch=key!=='chair'&&Game.rations.some((recipe,i)=>recipe[4]&&Planner.needsFire(Game.ration(p,i).err))
   if(meal||batch){
    const reason=Game.hearth(p).reason
    fire.push(['heat',0])
    if(reason==='自然石不足')fire.push(['mixed',0])
    if(reason==='木材不足')fire.push(wood)
   }
  }
  const clean=[['wash',0],...drink.slice(2).map(([,i])=>['bathe',i])]
  const care=p.meds&&(p.unwell||p.bruisedUntil>p.turn||p.hp<100)?[['med',0]]:[]
  const hot=[...drink,...clean,['gear',8],['build',3]]
  const cold=[['heat',0],['kindle',0],['build',2],['gear',1],['mixed',0]]
  const supply=[food,['get',1],['worms',0],['get',2],['get',3]]
  const actions={
   '体力':[rest,...care,...eat,...drink.slice(0,2),food],
   '清潔':[...clean,...drink.slice(1),...care,rest],
   '満腹度':[...eat,...fire,...pack,...supply],
   '水分':[...drink,wood],
   '暑さ':hot,'寒さ':cold,'満足度':[rest,['wash',0],['rinse',0],...eat],
   ground:[['mixed',0],wood,['stone',0],['bamboo',0],...supply,['drift',0],['sand',0],...drink.slice(2)],
   desk:[...eat,...fire,...pack,['drink',0],['tidy',0],['study',6],...supply],kitchen:[...eat,...fire,...pack,['boil',0],['tidy',0],['study',6],...supply],
   shelf:[...pack,...fire,...supply,['tidy',0]],work:Planner.list(p)[3],// The tank (Dec 30): hand washing, dishes, laundry, tools, drinking, fetching
   // water and boiling it, all from one tap.
   tank:[['wash',0],['tidy',0],['launder',0],['rinse',0],...drink],
   wash:[['tidy',0],...clean,['launder',0],['rinse',0],...drink],heater:[['heat',0],['outFire',0],['kindle',0],['boil',0],...eat,...pack],
   bed:[rest,['gear',1],['build',4]],chair:[rest,...eat,...fire,['drink',0],['tidy',0]],rack:[rest,['kindle',0],['heat',0]],
   self:[rest,...care,...eat.slice(0,2),...pack.slice(0,1),...drink.slice(0,2),...clean,['heat',0],['mixed',0],food]
  }
  return actions[key]||actions.self
 }
 function quick(at,key='self',title='行動',target){
  if(!s||s.end)return
  const p=projected()
  if(!p)return
  const jobs=needs(p,key)
  const once=new Set(),available=jobs.filter(j=>!once.has(String(j))&&once.add(String(j))&&(can(p,j)||Game.needsBoat(p,...j)))
  const choices=available.length?available:[...jobs.slice(0,2),[p.turn%4===3?'sleep':'rest',0]]
  options(at,title,choices,p,target)
 }
 function autopilot(at){
  const projectedState=projected()
  if(!projectedState)return
  const {jobs,p,complete}=Autonomy.day(projectedState)
  if(!jobs.length){notice('体調や残りの食料を確認してください');return}
  const label=complete?'翌朝の予測':'終了時の予測'
  const policies=[['none','指定なし'],['wood','木材'],['stone','石'],['sand','砂'],['food','食材'],['refresh','リフレッシュ'],...(Hobby.of(s)?[['hobby','趣味']]:[])],chosen=s.autoPolicy||'none'
  popupAt(at,'朝までおまかせ','<div class="autoPolicy" role="group" aria-label="方針"><small>方針</small>'+policies.map(([k,n])=>'<button data-policy="'+k+'" aria-pressed="'+(k===chosen)+'">'+n+'</button>').join('')+'</div><div class="dayList"></div><div class="dayResult"></div><button class="startDay"></button>')
  for(const b of card.querySelectorAll('[data-policy]'))b.onclick=e=>{
   e.stopPropagation()
   s.autoPolicy=b.dataset.policy==='none'?undefined:b.dataset.policy
   save();autopilot(at)
  }
  const list=card.querySelector('.dayList'),before=copy(projectedState)
  for(const job of jobs){
   const row=document.createElement('span')
   row.innerHTML=actionIcon(job,16)+'<div>'+Planner.label(...job)+actionEstimate(before,...job)+'</div>'
   Game.act(before,...job)
   list.append(row)
  }
  const results=card.querySelector('.dayResult')
  results.innerHTML=label+' '+icon('heart',15)+p.hp+' '+icon('food',15)+p.full+' '+icon('drop',15)+p.hydration+' '+icon(CampIcons.mood(100-p.stress),15)+(100-p.stress)
  const start=card.querySelector('.startDay')
  start.innerHTML=icon('play',17)+(Planner.running?'予約に追加':s.queue.length?'予約の続きに追加して実行':'この予定で実行')
  start.onclick=()=>{
   // The last mark tells hobby.js that the game picked these, not the player.
   close();Planner.change(jobs.map(([a,i,t])=>[a,i,t??null,1]))
   if(!Planner.running)Planner.run()
  }
  fit()
 }
 function pending(at){
  popupAt(at,'予約を取り消す','<div class="lifeGrid"></div>')
  const grid=card.querySelector('.lifeGrid')
  s.queue.forEach((job,k)=>{
   const row=document.createElement('button')
   const label=(k+1)+' '+Planner.label(job[0],job[1])
   row.className='lifeChoice';row.innerHTML=actionIcon(job,17)+label+icon('x',14)
   row.setAttribute('aria-label',label+'を取り消す')
   row.onclick=()=>{close();Planner.change(null,k)}
   grid.append(row)
  })
  fit()
 }
 function render(){
  $('#lifeRail')?.remove()
  ShortcutsUI.render()
  if(!s||s.end||!$('.status'))return
  const rail=document.createElement('section')
  rail.id='lifeRail';rail.className='glass'
  rail.setAttribute('aria-label','行動予約')
  const actions=document.createElement('div')
  actions.className='lifeButtons';rail.append(actions)
  const button=(markup,title,fn,key)=>{
   const b=document.createElement('button')
   b.innerHTML=markup;b.title=title;b.setAttribute('aria-label',title)
   b.dataset.life=key;b.onclick=()=>fn(b);actions.append(b);return b
  }
  const n=s.queue.length,auto=Planner.running
  if(!auto&&!n)return
  if(n&&!auto)button(icon('play',19),'予約を実行',Planner.run,'play')
  if(n){
   const visible=n>3?2:n
   for(let k=0;k<visible;k++){
    const job=s.queue[k]
    const name=Planner.label(...job)
    const pending=button(actionIcon(job)+'<small>'+icon('x',13)+'</small>',name+'を取り消す',()=>Planner.change(null,k),'cancel')
    pending.dataset.job=job[0]
   }
   if(n>visible)button('+'+(n-visible),'残りの予約を確認',auto?pending:()=>Planner.open(),'more')
  }
  if(auto)button(CampIcons.icon('plus',20)+(!n?'<span>行動</span>':''),'行動を追加',at=>quick(at),'add')
  if(auto)button(CampIcons.icon('ai',20)+(!n?'<span>おまかせ</span>':''),'朝までおまかせ',autopilot,'auto')
  if(auto){
   const vitals=document.createElement('div')
   vitals.className='lifeVitals';rail.append(vitals)
   for(const [name,mark,value] of [['体力','heart',s.hp],['満腹度','food',s.full],['水分','drop',s.hydration],['満足度',CampIcons.mood(100-s.stress),100-s.stress]]){
    const b=document.createElement('button')
    b.title='行動後の'+name+' '+value+' ・ 行動を予約'
    b.setAttribute('aria-label',b.title)
    b.innerHTML=icon(mark,15)+value
    b.onclick=()=>quick(b,name,name)
    vitals.append(b)
   }
  }
  if(auto)$('#autoPanel').append(rail)
  else document.querySelector('#campDock')?.before(rail)
 }
 function hud(){
  close()
  if(!s||s.end)return
  s.queue??=[]
  for(const el of document.querySelectorAll('.miniBars .bar')){
   const name=el.title.split(' ')[0]
   el.setAttribute('role','button');el.tabIndex=0
   el.title+=' ・ 行動を選ぶ'
   el.setAttribute('aria-label',el.title)
   el.onclick=()=>quick(el,name,name)
   el.onkeydown=e=>{if(e.key==='Enter'||e.code==='Space'){e.preventDefault();el.click()}}
  }
  render()
 }
 // Taps work while the camper is busy too: the order then waits its turn.
 function active(){
  return s&&!s.end&&(!Journey.current||Journey.current.stage?.inWorld)&&document.body.matches('.play:not(.editing,.roaming,.quiet,.fireside,.visiting,.grilling,.mapping)')&&!document.querySelector('dialog[open],#field,#craft')
 }
 // The tap that opens a card can be followed by its own click landing on a
 // choice under the finger. Ignore clicks on a card in its first moment.
 document.addEventListener('click',e=>{
  if(!card||!card.contains(e.target))return
  if(performance.now()-Number(card.dataset.born)<400){e.preventDefault();e.stopImmediatePropagation();return}
  const tile=pinning&&e.target.closest('.touchTile')
  if(!tile)return
  e.preventDefault();e.stopImmediatePropagation()
  if(tile.dataset.pin)ShortcutsUI.pin(tile.dataset.pin,on=>tile.classList.toggle('pinned',on))
 },true)
 // The tap that puts a card away is spent on that: it must not open the notes
 // of whatever flower happens to grow there as well.
 let dismissed=false
 document.addEventListener('pointerdown',e=>{
  const open=!!card
  if(card&&!card.contains(e.target)&&!e.target.closest('#soundToggle'))close()
  dismissed=open
  // A second finger makes it a pinch or a slide, never a tap.
  down=null
  if(e.target.id==='scene'&&e.button===0&&e.isPrimary&&active())down={x:e.clientX,y:e.clientY,id:e.pointerId,at:performance.now(),open}
 },true)
 document.addEventListener('pointercancel',()=>down=null,true)
 // What is under the finger. From far away a fire or a chair is smaller than a
 // fingertip, so a near miss counts as well.
 function under([x,y],finger){
  const hit=(a,b)=>world?.buildView?.pick(a,b,true)??-1
  let index=hit(x,y)
  if(index===-1&&finger)for(const r of [8,15])for(let k=0;k<8&&index===-1;k++)index=hit(x+r*Math.cos(k*Math.PI/4),y+r*Math.sin(k*Math.PI/4))
  return index
 }
 document.addEventListener('pointerup',e=>{
  const start=down;down=null
  if(!start||start.id!==e.pointerId||!active())return
  // Turning the view, a long press and the second tap of a double tap (which
  // brings the view back) never open anything.
  const moved=Math.hypot(start.x-e.clientX,start.y-e.clientY),now=performance.now()
  if(moved>(e.pointerType==='touch'?9:5)||now-start.at>700||start.open&&now-openedAt<420)return
  const at=[e.clientX,e.clientY],busy=working()
  const index=under(at,e.pointerType==='touch')
  if(index<0){
   if(index===-2)quick(at)
   // A tap on bare ground closes an open card first, and does nothing while
   // the camper is at work.
   else if(!start.open&&!busy)quick(at,'ground','採集')
   return
  }
  const piece=Layout.initial(s)[index]
  if(!piece)return
  if(piece.type==='farm'||typeof Appliances!=='undefined'&&Appliances.has(piece.type)){
   if(busy)return notice(Layout.label(piece)+'は、今の行動が終わってから使えます')
   if(piece.type==='farm')return FarmUI.open(Layout.initial(s).slice(0,index).filter(p=>p.type==='farm').length)
   return Appliances.open(index)
  }
  thing(at,piece,index)
 })
 document.addEventListener('keydown',e=>{
  if(!card)return
  if(e.key==='Escape'){
   e.preventDefault();e.stopImmediatePropagation()
   if(pinning)return setPinning(false)
   const el=anchor;close();el?.focus()
  }else if(e.code==='Space'&&card.contains(e.target))e.stopImmediatePropagation()
 },true)
 window.addEventListener('resize',fit)
 window.addEventListener('yaeiviewport',fit)
 return {hud,render,close,autopilot,quick,order,projected,get dismissed(){return dismissed}}
})()
