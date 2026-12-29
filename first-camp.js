// The guide follows completed camp actions. It never grants items or issues an order.
const FirstCamp=(()=>{
 const key='yaei.intro',boatCost=Game.gear.find(g=>g[0]===9)[1]
 const rodCost=Game.gear.find(g=>g[0]===7)[1]
 const labels={buildMenu:'基地づくり',materialsMenu:'建築素材',waterMenu:'水くみ',getMenu:'食材・釣り',cookMenu:'料理・食事',tidy:'片付け',sleep:'眠る',rest:'休憩'}
 const milestones=['logs','raw','water','food','meal','tidy','night','roof','rod','bait','fish']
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
  if(s.built.includes(0))g.roof=true
  if(s.bag.includes(7))g.rod=true
  if(s.worms>0||a==='worms')g.bait=true
  if(s.tutorialCatch)g.fish=g.bait=true
 }
 function next(s){
  const g=s.guide,night=s.turn%4===3,rain=Skills.raining(s),fuel=Game.firewood(s)
  const count=milestones.filter(k=>g[k]).length
  function step(title,tip,menu,action=menu,i=0){
   const collect=['materialsMenu','waterMenu','getMenu'].includes(menu)
   const group=collect?'collect':menu==='buildMenu'?'build':'live'
   return {title,tip,menu,action,i,group,count,path:menu?(collect?'採集':group==='build'?'建築':'暮らし')+' › '+labels[menu]:'完了'}
  }
  function wait(){
   if(s.scraps)return step('食後の片付け','においに動物が寄ってくる前に片付けよう。','tidy')
   if(night)return step(g.roof?'シェルターで眠ろう':'テントでひと眠り','夜は採集を休んで、朝に備えよう。','sleep')
   return step(rain?'雨宿りしよう':'ひと息つこう',rain?'休憩で雨をやり過ごそう。雨天学習もできるよ。':'休憩すると体力が戻り、時間が進むよ。','rest')
  }
  function wood(tip){
   if(night||rain)return wait()
   if(Game.needsBoat(s,'wood',0))return step('岸の流木を拾おう','ボートがなくても手に入る木材だよ。','materialsMenu','drift')
   if(!Game.quickReason(s,0))return step('ひと仕事で木材集め','1日1回、時間帯を進めずに採集できるよ。','materialsMenu','quick',0)
   return step(tip?'木材を補充しよう':'木を集めよう',tip||'まずは木材。水を沸かす燃料にもなるよ。','materialsMenu','wood')
  }
  function boat(){
   if(s.wood<boatCost)return wood()
   return step('ボートを作ろう','対岸へ渡るには木材'+boatCost+'本で作るボートが必要だよ。','materialsMenu','gear',9)
  }
  if(count===milestones.length)return step('キャンプ入門クリア！','初釣り成功！ 次は火床で魚を焼いてみよう。')
  if(!g.logs)return wood()
  if(!g.water||g.night&&s.hydration<50&&!s.water){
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
   const i=s.map===2&&!Game.dish(s,61).err?61:Game.recipes.findIndex(([,needs],i)=>Game.recipeVisible(s,needs)&&!Game.dish(s,i).err)
   if(i>=0)return step('初めての食事','「'+Game.recipes[i][0]+'」でお腹を満たそう。','cookMenu','cook',i)
   if(night||rain||s.ate)return wait()
   if(Game.needsBoat(s,'get',0))return boat()
   return step('木の実を探そう','「'+Game.maps[s.map][4][0]+'」で食材を集めよう。','getMenu','get')
  }
  if(s.scraps)return wait()
  if(s.map===2&&s.wood>=1&&!s.bag.includes(1)&&!g.roof)return step('寝具を作ろう','寒い夜には温かい寝具を使おう。','materialsMenu','gear',1)
  if(s.map===2&&!s.food[38]&&!s.meals.includes(62)&&!s.meals.includes(54)&&s.full<70&&!Game.quickReason(s,5))
   return step('雪原のベリーを探そう','木の実と合わせて献立を変えよう。','getMenu','quick',5)
  const fishing=()=>step('初めての釣り','「'+Game.maps[s.map][4][2]+'」でミミズを1匹使おう。チュートリアルの釣りは必ず成功！','getMenu','get',2)
  const ready=g.night&&g.roof&&g.rod&&s.worms>0&&!rain&&!night&&!Game.hazard(s).river
  // After the first night, teach building, equipment and bait through real
  // actions. Extra days of rain or a distant camp may require another meal.
  if(s.full<=39&&!s.ate){
   const meal=Game.recipes.map((_,i)=>i).filter(i=>!Game.dish(s,i).err)
    .sort((a,b)=>{const score=i=>{const d=Game.dish(s,i);return d.gain-d.stress};return score(b)-score(a)})[0]
   if(meal!==undefined)return step('腹ごしらえ','「'+Game.recipes[meal][0]+'」を食べて、次の作業に備えよう。','cookMenu','cook',meal)
   if(s.full<35&&!Game.quickReason(s,4))return step('食材を補充しよう','ひと仕事で食材を集めよう。','getMenu','quick',4)
   if(ready)return fishing()
   if(!rain&&!night&&s.full<34){
    if(Game.needsBoat(s,'get',0))return boat()
    return step('食材を補充しよう','木の実なら火を使わず食べられるよ。','getMenu','get')
   }
  }
  if(!g.night&&!rain&&s.turn%4===1&&s.wood<Game.cost(s,0)&&s.hp>=85&&s.full>=64)
   return wood('明日のシェルター用に木材を集めておこう。')
  if(!g.night||night)return wait()
  if(!g.roof){
   const price=Game.cost(s,0)
   if(!rain&&s.wood>=price)return step('シェルターを建てよう','木材'+price+'本で雨をしのぐ屋根を作ろう。テントは収納されるよ。','buildMenu','build')
   if(!rain)return wood('屋根まであと木材'+(price-s.wood)+'本。近くの木から集めよう。')
  }
  if(!g.rod){
   if(s.wood<rodCost)return wood('釣り竿を作るには木材'+rodCost+'本が必要だよ。')
   return step('釣り竿を作ろう','木材'+rodCost+'本で手製の竿を作ると、釣果が増えるよ。','materialsMenu','gear',7)
  }
  if(rain||!g.roof)return wait()
  if(!s.worms&&!Game.quickReason(s,6))return step('ミミズを掘ろう','ひと仕事で釣りエサを手に入れよう。','getMenu','quick',6)
  if(!s.worms)return step('ミミズを掘ろう','湿った土で釣りエサを探そう。雨上がりは多く採れるよ。','getMenu','worms')
  if(Game.hazard(s).river)return step('増水が引くのを待とう','水辺に近づけるようになるまで、基地で休憩しよう。','rest')
  return fishing()
 }
 function toggle(){
  const g=s.guide
  if(active(s)){
   g.open=false
   if(next(s).count===milestones.length)g.finished=true
   try{localStorage.setItem(key,'done')}catch{}
   if(!g.finished)notice('☰ からチュートリアルを再開できます')
  }else{
   s.guide=g&&(!g.finished||!g.fish)?{...g,open:true}:{open:true}
   delete s.guide.finished
   note(s)
  }
  CampNav.close();save();hud()
 }
 function guide(){
  if(!active(s))return
  const step=next(s),done=!step.menu
  const card=document.createElement('div')
  card.id='firstCamp'
  card.innerHTML='<button class="lesson"><span class="lessonStep">'+(done?icon('check',20):(step.count+1)+'<small>/'+milestones.length+'</small>')+'</span><span><b>'+step.title+'</b><em>'+step.path+' '+icon('next',14)+'</em>'+(done?'':actionEstimate(s,step.action,step.i))+'<small>'+step.tip+'</small></span></button><button class="hideGuide" aria-label="チュートリアルを閉じる" title="チュートリアルを閉じる">'+icon('x',18)+'</button>'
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
