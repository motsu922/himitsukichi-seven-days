// Live controls use the planner's queue. A preview never mutates the current camp.
const Life=(()=>{
 const groups=['採集','食事','水と火','建築','暮らし']
 const groupIcons=['tree','cook','drop','hammer','moon']

 const actionIcon=([a,i],n=19)=>Pictos.art(Pictos.action(a,i),n)
 const special=path=>'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg>'
 const star=special('M9 3Q9 11 2 12Q9 13 9 21Q10 13 17 12Q10 11 9 3ZM18 2v6m-3-3h6m-2 12v4m-2-2h4')
 const plus=special('M5 12h14M12 5v14')
 const copy=p=>structuredClone({...p,sandbox:undefined})
 function can(p,[a,i]){return Game.act(copy(p),a,i)}
 function meals(p){
  return Game.recipes.map((_,i)=>['cook',i]).filter(([,i])=>!Game.dish(p,i).err)
   .sort((a,b)=>score(b[1])-score(a[1]))
  function score(i){
   const d=Game.dish(p,i)
   return Math.min(100-p.full,d.gain)-d.stress*1.2+(p.goal===i?20:0)-d.fuel*2-d.liquid*3
  }
 }
 function water(p){
  const sources=[['fetch',0],['fetch',1]].filter(([,i])=>Number.isFinite(Game.waterDist(p,i)))
  sources.sort((a,b)=>Number(Game.needsBoat(p,...a))-Number(Game.needsBoat(p,...b))||Game.waterDist(p,a[1])-Game.waterDist(p,b[1]))
  return [['drink',0],['boil',0],...sources]
 }
 // Generate a finite itinerary through the next night, always following manual orders.
 // Re-evaluate after each job; some jobs don't advance the clock.
 function planDay(state){
  const p=copy(state),jobs=[],dawn=p.turn+4-p.turn%4
  let stranded=false
  const append=(a,i=0)=>{
   if(Game.needsBoat(p,a,i)){
    if(!Game.act(p,'gear',9)){stranded=true;return false}
    jobs.push(['gear',9])
   }
   if(!Game.act(p,a,i))return false
   jobs.push([a,i]);return true
  }
  while(!p.end&&p.turn<dawn&&jobs.length<28){
   const night=p.turn%4===3
   if(p.hydration<60&&append('drink'))continue
   if(p.full<63&&!p.ate&&!Game.portions(p)){
    const dish=meals(p)[0]
    if(dish&&(p.full<38||Game.dish(p,dish[1]).stress<=0)&&append(...dish))continue
   }
   if(p.scraps&&append('tidy'))continue
   // Preserve surplus fresh fish before it spoils, without spending the last fuel.
   if(!Game.portions(p)&&p.food[4]&&p.wood>Game.firewood(p)&&p.fresh[4]?.[0]<=dawn&&append('pack',2))continue
   if(!night&&Skills.raining(p)){
    const order=Skills.level(p,2)<=Skills.level(p,3)?[2,3]:[3,2]
    if(p.hp>50&&order.some(i=>append('study',i)))continue
    if(append('rest'))continue
    break
   }
   if(!night&&Game.needsBoat(p,'get',0)){
    if(p.wood<4&&(append('wood')||append('drift')))continue
    if(!append('gear',9)){stranded=true;break}
    continue
   }
   if(p.water<2&&p.raw&&append('boil'))continue
   if(Game.climate(p).cold>28&&!p.bag.includes(1)&&p.wood>=4&&append('gear',1))continue
   if(night){
    if(Game.climate(p).cold>30&&append('heat'))continue
    if(append('sleep'))continue
    break
   }
   if(!p.bag.includes(3)&&p.wood>=1&&p.stone&&append('gear',3))continue
   if(p.full<55&&!p.ate&&!Game.portions(p)&&!meals(p).length&&!p.food[0]&&append('get',0))continue
   if(!p.water&&!p.raw&&p.hydration<69&&water(p).slice(2).some(job=>append(...job)))continue
   if(p.wood<Game.firewood(p)&&append(!p.pit&&p.stone<2?'mixed':'wood'))continue
   if(p.bare&&!p.built.includes(0)&&p.hp>28&&append('build',0))continue
   if(p.hp<60||p.stress>=58){if(append('rest'))continue}
   if(p.bare&&!p.built.includes(0)&&(append('build',0)||append('wood')))continue
   if(!p.water&&!p.raw&&water(p).slice(2).some(job=>append(...job)))continue
   if(!p.food[0]&&append('get',0))continue
   if(!p.food[2]&&append('get',1))continue
   if(!p.food[4]&&!p.worms&&append('worms',0))continue
   if(!p.food[4]&&append('get',2))continue
   if(!append('rest'))break
  }
  return {jobs,p,stranded}
 }
 let card,anchor,origin,down
 function close(){
  card?.remove();card=null;anchor=null
 }
 function fit(){
  if(!card)return
  const {width,height}=card.getBoundingClientRect(),[x,y]=origin
  const clamp=(v,n)=>Math.max(9,Math.min(v,n-9))
  const left=x+width+23<=innerWidth?x+14:x>width+23?x-width-14:(innerWidth-width)/2
  card.style.left=clamp(left,innerWidth-width)+'px'
  card.style.top=clamp(y-62,innerHeight-height)+'px'
 }
 function popupAt(at,title,extra=''){
  close()
  anchor=at instanceof Element?at:null
  if(anchor){
   const r=anchor.getBoundingClientRect();origin=[r.right,r.top+r.height/2]
  }else origin=at
  card=document.createElement('section');card.id='lifeCard';card.className='glass'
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
 function add(job){
  close()
  Planner.change([job])
 }
 function choice(group,job,p,target){
  const [a,i]=job,valid=can(p,job)
  const button=document.createElement('button')
  button.className='lifeChoice'
  button.dataset.job=a;button.dataset.index=i
  const name=Planner.label(a,i)
  button.innerHTML=actionIcon(job)+'<span>'+name+'</span>'
  if(!valid){
   button.disabled=true
   button.title=Planner.reason(p,a,i)
   const small=document.createElement('small')
   small.textContent=Game.needsBoat(p,a,i)?'要ボート':button.title;button.lastChild.append(small)
  }else{
   const distance=Game.distanceLabel(p,a,i)
   if(distance){
    const small=document.createElement('small')
    small.textContent=distance;button.lastChild.append(small)
   }
   button.setAttribute('aria-label',name+'を予約')
   button.onclick=()=>add(target==null?[a,i]:[a,i,target])
  }
  group.append(button)
 }
 function options(at,title,jobs,p,target,tab){
  const list=Planner.list(p)
  popupAt(at,title,'<div class="lifeGrid"></div><nav></nav>')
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
   if(p.wood<4&&world&&!Planner.running&&!Skills.raining(s)){
    const explore=document.createElement('button')
    explore.className='lifeChoice';explore.innerHTML=icon('tree',18)+'自由探索へ'
    explore.onclick=()=>{close();world.explore()}
    grid.append(explore)
   }
  }
  if(west)showLocal()
  if(tab!=null)for(const job of across)choice(grid,job,p,target)
  if(target!=null){
   const edit=document.createElement('button')
   edit.className='lifeChoice';edit.innerHTML=icon('plan',18)+'配置を編集'
   edit.onclick=()=>{close();startEditor(false,target)}
   grid.append(edit)
  }
  const nav=card.querySelector('nav')
  for(let k=0;k<groups.length;k++){
   const b=document.createElement('button')
   b.setAttribute('aria-label',groups[k]);b.title=groups[k]
   b.setAttribute('aria-pressed',k===tab)
   b.innerHTML=icon(groupIcons[k],19)
   b.onclick=()=>options(origin,groups[k]+'を予約',list[k],p,null,k)
   nav.append(b)
  }
  fit()
 }
 function needs(p,key){
  const eat=meals(p).slice(0,3),drink=water(p),night=p.turn%4===3
  const pack=Game.rations.map((_,k)=>['pack',k]).filter(([,k])=>!Game.ration(p,k).err)
  const rest=[night?'sleep':'rest',0],wood=['wood',0],food=['get',0]
  const hot=[...drink,['wash',0],['gear',8],['build',3]]
  const cold=[['heat',0],['kindle',0],['build',2],['gear',1],['mixed',0]]
  const supply=[food,['get',1],['worms',0],['get',2],['get',3]]
  const actions={
   '体力':[rest,...eat,...drink.slice(0,2),food],
   '満腹度':[...eat,...pack,...supply],
   '水分':[...drink,wood],
   '暑さ':hot,'寒さ':cold,'ストレス':[rest,['wash',0],['rinse',0],...eat],
   ground:[['mixed',0],wood,['stone',0],['bamboo',0],...supply,['drift',0],...drink.slice(2)],
   desk:[...eat,...pack,['drink',0],['tidy',0],...supply],kitchen:[...eat,...pack,['boil',0],['tidy',0],...supply],
   shelf:[...pack,...supply,['tidy',0]],work:Planner.list(p)[3],tank:[...drink,['rinse',0]],
   wash:[['wash',0],['rinse',0],...drink],heater:[['heat',0],['outFire',0],['kindle',0],['boil',0],...eat,...pack],
   bed:[rest,['gear',1],['build',4]],chair:[rest,...eat,['drink',0]],rack:[rest,['kindle',0],['heat',0]],
   self:[rest,...eat.slice(0,1),...pack,...drink.slice(0,2),['wash',0],['heat',0],['mixed',0],food]
  }
  return actions[key]||actions.self
 }
 function quick(at,key='self',title='行動を予約',target){
  const p=projected()
  if(!p)return
  const jobs=needs(p,key)
  const available=jobs.filter(j=>can(p,j)||Game.needsBoat(p,...j))
  const choices=available.length?available:[...jobs.slice(0,2),[p.turn%4===3?'sleep':'rest',0]]
  options(at,title,choices,p,target)
 }
 function autopilot(at){
  const projectedState=projected()
  if(!projectedState)return
  const {jobs,p,stranded}=planDay(projectedState)
  if(stranded&&Game.needsBoat(projectedState,'get',0)){
   quick(at,'ground','ボートを作ろう')
   return
  }
  if(!jobs.length)return
  const label=p.end==='lost'?'体力が尽きる見込み':'翌朝の予測'
  popupAt(at,'朝までおまかせ','<div class="dayList"></div><div class="dayResult"></div><button class="startDay"></button>')
  const list=card.querySelector('.dayList')
  for(const job of jobs){
   const row=document.createElement('span')
   row.innerHTML=actionIcon(job,16)+Planner.label(...job)
   list.append(row)
  }
  const results=card.querySelector('.dayResult')
  results.innerHTML=label+' '+icon('heart',15)+p.hp+' '+icon('food',15)+p.full+' '+icon('drop',15)+p.hydration
  const start=card.querySelector('.startDay')
  start.innerHTML=icon('play',17)+(Planner.running?'予約に追加':s.queue.length?'予約の続きに追加して実行':'この予定で実行')
  start.onclick=()=>{
   close();Planner.change(jobs)
   if(!Planner.running)Planner.run()
  }
  fit()
 }
 function pending(at){
  popupAt(at,'予約を取り消す','<div class="lifeGrid"></div>')
  const grid=card.querySelector('.lifeGrid')
  s.queue.forEach((job,k)=>{
   const row=document.createElement('button')
   row.className='lifeChoice';row.innerHTML=actionIcon(job,17)+(k+1)+' '+Planner.label(...job)+' ×'
   row.onclick=()=>{close();Planner.change(null,k)}
   grid.append(row)
  })
  fit()
 }
 function render(){
  $('#lifeRail')?.remove()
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
  if(n&&!auto)button(icon('play',19),'予約を実行',Planner.run,'play')
  if(n){
   const visible=n>3?2:n
   for(let k=0;k<visible;k++){
    const job=s.queue[k]
    const name=Planner.label(...job)
    const pending=button(actionIcon(job)+'<small>×</small>',name+'を取り消す',()=>Planner.change(null,k),'cancel')
    pending.dataset.job=job[0]
   }
   if(n>visible)button('+'+(n-visible),'残りの予約を確認',auto?pending:()=>Planner.open(),'more')
  }
  button(plus+(!n?'<span>行動</span>':''),'行動を追加',at=>quick(at),'add')
  button(star+(!n?'<span>おまかせ</span>':''),'朝までおまかせ',autopilot,'auto')
  if(auto){
   const vitals=document.createElement('div')
   vitals.className='lifeVitals';rail.append(vitals)
   for(const [name,mark,value,tint] of [['体力','heart',s.hp,'#ff9384'],['満腹度','food',s.full,'#ffca69'],['水分','drop',s.hydration,'#6cdefc'],['ストレス','stress',s.stress,'#d7b2ff']]){
    const b=document.createElement('button')
    b.title='行動後の'+name+' '+value+' ・ 行動を予約'
    b.setAttribute('aria-label',b.title)
    b.innerHTML=icon(mark,15)+value;b.firstChild.style.color=tint
    b.onclick=()=>quick(b,name,name+' ・ 行動予約')
    vitals.append(b)
   }
  }
  ;(auto?$('#autoPanel'):$('.status')).append(rail)
 }
 function hud(){
  close()
  if(!s||s.end)return
  s.queue??=[]
  for(const el of document.querySelectorAll('.miniBars .bar')){
   const name=el.title.split(' ')[0]
   el.setAttribute('role','button');el.tabIndex=0
   el.title+=' ・ 行動を予約'
   el.setAttribute('aria-label',el.title)
   el.onclick=()=>quick(el,name,name+' ・ 行動予約')
   el.onkeydown=e=>{if(e.key==='Enter'||e.code==='Space'){e.preventDefault();el.click()}}
  }
  render()
 }
 function active(){
  return s&&!s.end&&!Planner.running&&document.body.matches('.play:not(.editing,.roaming,.watching,.quiet,.fireside)')&&!document.querySelector('dialog[open],#field,#craft')
 }
 document.addEventListener('pointerdown',e=>{
  if(card&&!card.contains(e.target))close()
  down=null
  if(e.target.id==='scene'&&e.button===0&&e.isPrimary&&active())down=[e.clientX,e.clientY,e.pointerId]
 },true)
 document.addEventListener('pointerup',e=>{
  const start=down;down=null
  if(!start||start[2]!==e.pointerId||!active()||Math.hypot(start[0]-e.clientX,start[1]-e.clientY)>5)return
  const at=[e.clientX,e.clientY]
  const index=world?.buildView?.pick(...at,true)??-1
  if(index<0){
   if(index===-2)quick(at)
   else quick(at,'ground','採集を予約')
   return
  }
  const piece=Layout.initial(s)[index]
  if(!piece)return
  if(piece.type==='farm')return FarmUI.open(Layout.initial(s).slice(0,index).filter(p=>p.type==='farm').length)
  if(typeof Appliances!=='undefined'&&Appliances.has(piece.type))return Appliances.open(index)
  const role=piece.role||({stove:'kitchen',fire:'heater',table:'desk',bench:'chair',chest:'shelf',shelter:'bed',logs:'work',stump:'chair'})[piece.type]||piece.type
  quick(at,role,Layout.label(piece),index)
 })
 document.addEventListener('keydown',e=>{
  if(!card)return
  if(e.key==='Escape'){
   e.preventDefault();e.stopImmediatePropagation()
   const el=anchor;close();el?.focus()
  }else if(e.code==='Space'&&card.contains(e.target))e.stopImmediatePropagation()
 },true)
 window.addEventListener('resize',fit)
 return {hud,render,close}
})()
