// The guide follows completed camp actions. It never grants items or issues an order.
const FirstCamp=(()=>{
 const key='yaei.intro',boatCost=Game.gear.find(g=>g[0]===9)[1]
 const labels={materialsMenu:'建築素材',waterMenu:'水くみ',getMenu:'食材・釣り',cookMenu:'料理・食事',tidy:'片付け',sleep:'眠る',rest:'休憩'}
 const milestones=['logs','raw','water','food','meal','tidy','night']
 const active=s=>!!s?.guide?.open&&!s.end
 function start(s){
  try{if(localStorage.getItem(key))return}catch{}
  s.guide={open:true}
 }
 function note(s,a){
  const g=s.guide
  if(!g||g.finished)return
  if(s.wood>0)g.logs=true
  if(s.raw>0||s.water>0)g.raw=true
  if(s.water>0||a==='boil')g.water=true
  if(s.food.some(n=>n>0))g.food=true
  if(a==='cook'||s.meals.length){g.food=g.meal=true}
  if(g.meal&&!s.scraps)g.tidy=true
  if(a==='sleep'&&g.tidy)g.night=true
 }
 function next(s){
  const g=s.guide,night=s.turn%4===3,rain=Skills.raining(s),fuel=Game.firewood(s)
  const count=milestones.filter(k=>g[k]).length
  function step(title,tip,menu,action=menu,i=0){
   const collect=['materialsMenu','waterMenu','getMenu'].includes(menu)
   const group=collect?'collect':'live'
   return {title,tip,menu,action,i,group,count,path:menu?(collect?'採集':'暮らし')+' › '+labels[menu]:'完了'}
  }
  function wait(){
   if(s.scraps)return step('食後の片付け','においに動物が寄ってくる前に片付けよう。','tidy')
   if(night)return step('テントでひと眠り','夜は採集を休んで、朝に備えよう。','sleep')
   return step(rain?'雨宿りしよう':'ひと息つこう',rain?'休憩で雨をやり過ごそう。雨天学習もできるよ。':'休憩すると体力が戻り、時間が進むよ。','rest')
  }
  function wood(){
   if(night||rain)return wait()
   if(Game.needsBoat(s,'wood',0))return step('岸の流木を拾おう','ボートがなくても手に入る木材だよ。','materialsMenu','drift')
   return step('木を集めよう','まずは木材。水を沸かす燃料にもなるよ。','materialsMenu','wood')
  }
  function boat(){
   if(s.wood<boatCost)return wood()
   return step('ボートを作ろう','対岸へ渡るには木材'+boatCost+'本で作るボートが必要だよ。','materialsMenu','gear',9)
  }
  if(count===milestones.length)return step('ひと晩過ごせた！','次は「建築」で好きな家具を置いてみよう。')
  if(!g.logs)return wood()
  if(!g.water){
   if(!s.raw){
    if(night||rain||s.fetched)return wait()
    const sources=[0,1].filter(i=>Number.isFinite(Game.waterDist(s,i))&&(i||!Game.hazard(s).river))
     .sort((a,b)=>Game.waterDist(s,a)-Game.waterDist(s,b))
    const i=sources.find(i=>!Game.needsBoat(s,'fetch',i))
    if(i==null)return sources.length?boat():wait()
    return step((i?'池':'川')+'で水をくもう','未処理の水を持ち帰ってから、沸かして飲もう。','waterMenu','fetch',i)
   }
   if(s.wood<fuel)return wood()
   if(fuel&&(Game.hazard(s).gale||!Game.equipped(s,'kitchen')&&Game.climate(s).rain>65))return wait()
   return step('水を沸かそう','煮沸で飲み水に。水分が45以下になると自動で飲むよ。','waterMenu','boil')
  }
  if(!g.meal){
   const i=Game.recipes.findIndex(([,needs],i)=>Game.recipeVisible(s,needs)&&!Game.dish(s,i).err)
   if(i>=0)return step('初めての食事','「'+Game.recipes[i][0]+'」でお腹を満たそう。','cookMenu','cook',i)
   if(night||rain||s.ate)return wait()
   if(Game.needsBoat(s,'get',0))return boat()
   return step('木の実を探そう','「'+Game.maps[s.map][4][0]+'」で食材を集めよう。','getMenu','get')
  }
  return wait()
 }
 function toggle(){
  const g=s.guide
  if(active(s)){
   g.open=false
   if(next(s).count===milestones.length)g.finished=true
   try{localStorage.setItem(key,'done')}catch{}
   if(!g.finished)notice('☰ からチュートリアルを再開できます')
  }else{
   s.guide=g&&!g.finished?{...g,open:true}:{open:true}
   note(s)
  }
  CampNav.close();save();hud()
 }
 function guide(){
  if(!active(s))return
  const step=next(s),done=!step.menu
  const card=document.createElement('div')
  card.id='firstCamp'
  card.innerHTML='<button class="lesson"><span class="lessonStep">'+(done?icon('check',20):(step.count+1)+'<small>/7</small>')+'</span><span><b>'+step.title+'</b><em>'+step.path+' '+icon('next',14)+'</em><small>'+step.tip+'</small></span></button><button class="hideGuide" aria-label="チュートリアルを閉じる" title="チュートリアルを閉じる">'+icon('x',18)+'</button>'
  const dock=document.getElementById('campDock')
  dock.before(card)
  card.lastElementChild.onclick=toggle
  const tab=dock.querySelector('[data-group="'+step.group+'"]')
  if(!done)tab.classList.add('lessonTarget')
  card.firstElementChild.onclick=()=>{
   if(Planner.running)return
   if(done){toggle();return}
   if(step.action!==step.menu)show(step.menu)
   else tab.click()
  }
 }
 function mark(element,menu){
  if(!active(s))return
  const step=next(s)
  if(!step.menu||menu&&menu!==step.menu)return
  const selector=menu?'[data-a="'+step.action+'"][data-i="'+step.i+'"]':'[data-a="'+step.menu+'"]'
  const b=element.querySelector(selector+':enabled')
  if(!b)return
  b.classList.add('lessonTarget')
  if(menu){
   const row=b.closest('article')||b
   row.classList.add('lessonRow')
   row.scrollIntoView({block:'center'})
  }
 }
 // Prefer level land with nearby fresh water, and no river crossing for food.
 function suggest(m){
  const options=[]
  for(let z=-420;z<=420;z+=30)for(let x=-420;x<=420;x+=30){
   if(m!==1&&x<Field.channel(m,z))continue
   const d=Field.shore(m,x,z)
   if(d<62||d>100||m===1&&Field.waterInfo(m,x,z)[1]>100)continue
   const p=Field.survey(m,x,z)
   if(!p.err&&!Field.campError(m,p))options.push(p)
  }
  const score=p=>p.dist[2]+p.dist[0]*.35+p.rise*60+Math.max(0,p.h-30)*5
  return options.sort((a,b)=>score(a)-score(b))[0]
 }
 return {active,start,note,next,toggle,guide,mark,suggest}
})()
