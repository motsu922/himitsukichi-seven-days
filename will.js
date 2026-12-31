// Choose one ordinary action. No private history or extra random rolls are
// needed: the same camp, hour and supplies always produce the same intention.
const Will=(()=>{
 function choose(s){
  if(!s||s.end||s.hp<=0||s.queue?.length)return null
  const game=typeof Game!=='undefined'?Game:require('./game.js')
  const relax=typeof Relax!=='undefined'?Relax:require('./relax.js')
  const skills=typeof Skills!=='undefined'?Skills:require('./skills.js')
  const c=game.climate(s),night=s.turn%4===3,rain=skills.raining(s)
  // In the midday heat, drink first and stay in unless well watered.
  const heat=game.heatRisk?.(s),out=!night&&!rain&&!(heat&&s.hydration<60)
  const {min,max}=Math,food=s.food,choices=[],last=s.log[0]||''
  const hobby=typeof Hobby!=='undefined'?Hobby:require('./hobby.js')
  const add=(score,a,i,why)=>choices.push({score,job:[a,i],why})
  const phase=s.turn+(s.site?.x||0)*7+(s.site?.z||0)*3
  const variety=n=>Math.abs(Math.sin(phase*2.41+n*7.63))
  const dry=!s.water&&!s.raw,west=game.needsBoat(s,'get',0)
  const thirsty=s.hydration<=45,hungry=s.full<=35,chair=game.equipped(s,'chair')
  const rest=s.hp<60||s.stress>=60||s.bruisedUntil>s.turn
  // Building a hearth is always the player's decision.
  const pit=s.pit||!s.bare?game.hearth(s):null
  const relight=pit&&!pit.reason&&!s.heat
  const canHeat=relight||pit&&s.heat&&!game.hazard(s).fireBlocked
  const ready=game.prepared(s)
  const stock=ready.reduce((n,p)=>n+(p.gain??game.recipes[p.id][2]),0)+(game.portions(s)-game.reserved(s))*29+food[0]*16+min(food[0],food[1])*14+(food[10]||0)*19+
   (canHeat?[2,4,5,7,9,13,16,17].reduce((n,k)=>n+(food[k]||0)*30,0):0)
  const noFood=stock<16
  // A blizzard tomorrow counts as a storm ahead: stock food before it.
  const snowedIn=game.blizzardAhead?.(s)||[]
  // Rain that will reach an open fire: boil, eat hot food and stock what can
  // be eaten raw while it still burns (Dec 31, provisional).
  const drops=pit?game.rainOnFire(s):-1,wetAhead=drops>0
  const ahead=game.weather(s,s.turn+1),storm=ahead.rain&&s.map!==2||snowedIn[0]===1||wetAhead&&drops<=2
  const shortage=s.water+s.raw<(wetAhead?5:2)

  // Reconsider the next need after each action, including cooking.
  if(s.water&&s.hydration<=56)add(thirsty?154:105,'drink',0,'喉を潤したい')
  else if(heat&&s.water&&s.hydration<75)add(112,'drink',0,'暑いので水を飲んでおく')
  const clean=game.hygiene(s),sick=s.unwell
  if(s.bruisedUntil>s.turn||sick&&clean>=50)
   add(142,night?'sleep':'rest',0,sick?'休んで体調を戻そう':'ケガの手当てをしよう')
  if(clean<=(sick?49:39)){
   const urgent=sick||clean<=20
   const reserve=s.water<=1&&s.hydration<65
   if(!game.washReason(s)&&(!reserve||urgent&&!thirsty))
    add(sick?141:urgent?123:75,'wash',0,'手を洗っておこう')
   if(out&&s.hp>35)for(const i of [0,1]){
    if(game.batheReason(s,i))continue
    const distance=game.waterDist(s,i)
    const score=sick?144:urgent?126:reserve||!s.water?88:70
    add(score-min(12,distance/45),'bathe',i,(i?'池':'川')+'でさっぱりしたい')
   }
  }
  // What the pail caught is five minutes away in any weather.
  const pail=typeof RainBucket!=='undefined'?RainBucket:require('./rain-bucket.js')
  if(s.raw<2&&!pail.reason(s))add(thirsty&&dry?152:90,'pour',0,'バケツの水を使おう')
  if(s.raw&&s.water<(wetAhead?6:2)){
   const why=s.water<2?'':'雨で火が使えなくなる前に水を沸かそう'
   if(!game.boilReason(s))add(thirsty?149:why?104:89,'boil',0,why||'飲み水を作っておこう')
   else if(relight&&(!why||s.raw>=2&&s.wood>pit.cost))add(thirsty?149:why?103:89,'heat',0,why||'水を沸かすために火を起こそう')
  }
  const mealTime=!s.ate&&s.full<=(night||storm?66:56)
  // Use up the oldest prepared plate first. Multiple portions at once
  // are always the player's decision.
  if(mealTime&&ready.length){
   add(hungry?151:112,'eat',ready[0].id,'おなかがすいた')
  }else if(mealTime){
   const dishes=[],kitchen=relight?{...s,heat:true}:s
   // 料理研究: a dish never made before is worth trying first.
   const made=hobby.of(s)==='cook'?hobby.dishes(s):null,newDish=i=>!!made&&!made.has(i)
   for(let i=0;i<game.recipes.length;i++){
    const ids=Object.keys(game.recipes[i][1]).map(Number)
    // Keep tins, prized mushrooms and the player's cultivated produce.
    if(ids.some(id=>id===6||id===15||id>=19&&id<34))continue
    const d=game.dish(kitchen,i)
    if(d.err||d.liquid&&s.water<=1&&s.hydration<60)continue
    if(!hungry&&!storm&&(d.stress>0&&s.full>42||d.gain<20&&s.full>44))continue
    const perish=ids.some(k=>s.fresh[k]?.[0]<=s.turn+2)
    const light=d.hot&&relight
    const value=min(100-s.full,d.gain)-d.stress*(hungry?.65:1.3)-4*ids.length-5*d.liquid-(light?pit.cost*8:0)+
     (perish?10:0)+(s.goal===i?12:0)+(newDish(i)?45:0)+variety(i)*3
    dishes.push({i,value,perish,light})
   }
   const best=dishes.sort((a,b)=>b.value-a.value)[0]
   if(best?.light)add(hungry?151:102,'heat',0,'食事のために火床に火をつけよう')
   else if(best)add(hungry?151:102,'cook',best.i,best.perish?'新鮮なうちに食べたい':'おなかがすいた')
  }
  // Flies cost more every hour, so the washing-up comes before ordinary work
  // unless drinking water is short. Plates gone stale are cleared with it.
  const flies=game.flies(s),stale=game.stale(s).length?1:0
  const winterly=!!game.winterPlan?.(s)?.winter,plenty=s.water+s.raw>=(winterly?6:3)
  // With no drinking water left, boil some while a fire can burn; on a rainy
  // day 生活用水 washes the plates as it is.
  const washable=s.water||!(!game.boilReason(s)||s.raw&&relight)
  if(flies&&(plenty||night)&&washable&&!game.tidyReason(s,stale))add(plenty?117:96,'tidy',stale,'コバエがいやだ。食器を洗おう')
  else if(flies&&plenty&&!s.water&&!game.boilReason(s))add(115,'boil',0,'食器を洗う水を作ろう')
  else if(flies&&plenty&&!s.water&&s.raw&&relight)add(115,'heat',0,'食器を洗う水を作ろう')
  else if(washable&&!game.tidyReason(s)&&!choices.some(p=>p.job[0]==='cook'||p.job[0]==='eat')){
   const urgent=night||game.dirty(s)>=3
   if(urgent||s.water>1)add(urgent?96:62,'tidy',0,'食器を洗っておこう')
  }

  // Care for the furniture used every day once it looks tired, and for the rest
  // once it goes moldy, with water to spare. A board is sawn when none is left.
  const upkeep=typeof Maintenance!=='undefined'?Maintenance:require('./maintenance.js'),tired=upkeep.due(s)
  if(tired&&s.hp>=45&&s.water>=3&&s.water+s.raw>=(winterly?13:storm||rain?8:5)&&s.hydration>=50&&s.full>=35){
   const {error,missing}=upkeep.quote(s,'care',tired.index)
   if(!error)add(tired.piece.wear>=60?90:66,'care',0,'家具を手入れしておこう')
   else if(missing.includes('lumber')&&s.wood>=upkeep.spareWood(s)+4)add(64,'process',3,'手入れに使う板材を作ろう')
  }

  // Only tend a fire that already exists. Don't commit stones to a new pit.
  // Wet clothes in the cold cost energy, so drying them comes first.
  const soak=game.soaked(s).kind,chilled=soak==='cold'&&s.wet>=35,dripping=chilled||s.wet>=55&&soak!=='cool'
  if(relight&&(dripping||c.cold>=26&&(night||rain||rest||c.cold>65))){
   if(pit.cost<=2&&s.wood-pit.cost>=(s.water?.25:.5))add(chilled?118:108,'heat',0,dripping?'濡れた服を乾かそう':'火にあたりたい')
  }
  if(night)add(80,'sleep',0,'朝までぐっすり眠りたい')
  else{
   const sore=s.bruisedUntil>s.turn
   const chilly=c.cold>=25&&s.hp<89||s.map===2&&s.hp<91
   if(c.cold>70||c.rain>=65&&s.hp<70||rain&&s.full<32)add(86,'rest',0,'荒天が過ぎるまで体を休めよう')
   add(s.hp<32?127:sore?98:rest?78:chilly?64:22,'rest',0,sore?'擦り傷を手当てしよう':chair?'椅子でひと休みしよう':'体を休めよう')
   if(rain){
    for(const i of skills.lessons)if(skills.canStudy(s,i)){
     const experience=(skills.level(s,i)-1)*100+skills.xp(s,i)
     const practice=i===6&&s.goal!=null&&game.recipeLevel(s.goal)>skills.level(s,6)
     add(72+(practice||hobby.studies(s)===i?10:0)-experience*.01+variety(i)*.42,'study',i,
      practice?'目標の料理を作れるようになりたい':i===4?'DIYを学んで木材を節約しよう':skills.label(i)+'の腕を磨こう')
    }
   }
  }

  // One recreational break per time slot, including appliances. No charging
  // the battery at the cost of health, and no expensive heating or cooking.
  const played=s.momentTurn===s.turn||Object.values(s.deviceAt||{}).includes(s.turn)
  // With nothing pressing, quiet time comes by itself: once a time slot, and
  // before one more plain break (user's ask, Dec 31). Provisional.
  if(!played&&(s.stress>=20||c.hot>=25||c.cold>=25||s.wet>=45&&soak!=='cool')){
   const recent=s.pastimes||[]
   const mood=s.stress>=50?96:61
   if(typeof Appliances!=='undefined')for(const {type:k} of s.layout||[]){
    const passive=k.startsWith('RF')&&!['RFcart','RFtub','RFstove'].includes(k)
    if(!passive&&!['phone','radio','turntable','fan','gameConsole','guitarAmp','camera','boombox'].includes(k))continue
    const comfort=k==='fan'&&c.hot>=25
    if(!comfort&&s.stress<20||Appliances.reason(s,k))continue
    add(comfort?106:mood+9-recent.filter(v=>v===k).length*8+variety(k.length)*4,'device',k,comfort?'快適に過ごしたい':'お気に入りで気分転換')
   }
   if(s.stress>=20){
    const options=(typeof Memories!=='undefined'?Memories:require('./memories.js')).jobs(s)
    for(const i of [3,4,2,0,1,5,6,7,8,9,10,11]){
     if(i===5&&(s.stress<49||recent.at(-1)===5&&s.stress<67))continue
     if(!options[i]||options[i].err||i===11&&(food[0]<3||s.full>70)||i<2&&(s.water<3||s.hydration>73)||i===0&&food[1]<2)continue
     const boost=[4,3,7,8,6,-3,0,1,2,4,3,1][i]-recent.filter(v=>v===i).length*4
     add(mood+boost+variety(i)*3,'moment',i,i===4?'椅子でくつろぎたい':i===2?'星空を眺めたい':'ひと息つきたい')
    }
   }
  }
  if(out){
   if(shortage&&!s.fetched){
    for(const i of [0,1]){
     const d=game.waterDist(s,i)
     if(!Number.isFinite(d)||i===0&&game.hazard(s).river||game.needsBoat(s,'fetch',i))continue
     const urgency=thirsty&&dry?132:flies&&dry?114:dry&&s.hydration<80?86:storm?75:54
     add(urgency-min(6,d/150),'fetch',i,i?'池に水をくみに行こう':'川に水をくみに行こう')
    }
   }
   if(s.wood<6){
    const low=!s.heat&&s.water<2&&s.wood<(pit||game.hearth(s)).cost
    const score=low&&(thirsty||s.raw||!noFood)&&s.hp>=32?137:low?82:s.wood<2?51:29
    add(score,s.stone<2?'mixed':'wood',0,low?'湯を沸かす薪が必要だ':'木材を補充しよう')
    add(score-1,'drift',0,'流木を探そう')
   }
   if(s.stone<3)add(33,'stone',0,'手頃な石を探そう')
   if(s.bamboo<4)add(27,'bamboo',0,game.countries[s.map].material+'を集めておこう')
   const urgent=s.full<=50&&noFood
   const prepare=noFood||storm&&stock<72
   if(!west){
    const berry=urgent?134:!food[0]&&(prepare||s.full<52)?84:stock<40?69:!food[0]?48:food[0]<3?31:12
    add(berry+(last.includes('木の実＋')?-12:0),'get',0,'すぐ食べられる木の実がほしい')
    if(!food[2]||!food[3]){
     const repeat=s.meals.slice(-2).some(i=>i===0||i===12)
     add(repeat&&canHeat&&!storm&&stock<65?73:prepare?60:stock<90?66:47,'get',1,game.maps[s.map][4][1]+'へ行こう')
    }
    if(!food[5]&&s.full>36)add(27+variety(3)*12,'get',3,'肉料理が食べたい')
   }
   if(!food[4]&&!game.hazard(s).river){
    const fish=s.worms>0
    add(west&&noFood?94:34+variety(2)*11,fish?'get':'worms',fish?2:0,fish?'魚を釣ってみたい':'釣り餌を探そう')
   }
   for(const i of game.inSeason(s)){
    if(food[i]||![7,9,10,11,13,14,16,17,18].includes(i))continue
    const simple=[7,9,10,13,16,17].includes(i)
    const needed=west&&simple&&(stock<55||storm&&stock<95)
    const repeated=s.meals.slice(-2).some(n=>game.recipes[n]?.[1][i])
    const preference=(i===7?-10:0)-(repeated?17:0)
    add((needed?(stock<16?122:96):29)+preference+variety(i)*11,'forage',i,'旬の'+game.foods[i]+'を探そう')
   }
  }
  // Every third day or so a rested, fed camper strolls over to see what has
  // been thrown away by the old road (old-road.js). Provisional.
  if(out&&s.hp>=60&&s.full>45&&s.hydration>50&&(Math.floor(s.turn/4)+Math.abs(s.site?.x||0))%3===0){
   const spot=game.roadside?.(s)
   if(spot&&!spot.reason&&spot.distance<450)add(56,'roadside',0,'古い道路のそばをのぞいてこよう')
  }
  // Lay in firewood through autumn so the camp can get through the winter nights.
  const winter=game.winterPlan?.(s)
  if(out&&winter&&(winter.winter||winter.until<=game.seasonDays)&&s.wood<winter.need){
   const short=winter.need-s.wood,urgent=winter.winter&&s.wood<winter.per
   add(urgent?118:winter.winter?100:Math.min(98,70+Math.round(short/3)),'wood',0,urgent?'今夜の薪が足りない':'冬に備えて薪を集めよう')
  }
  // Firewood for the blizzard nights ahead, gathered the day before.
  if(out&&snowedIn[0]===1){
   const nights=snowedIn.length+1,need=nights*game.firewoodPerNight(s)
   if(s.wood<need)add(116,'wood',0,'明日の吹雪に備えて薪を集めよう')
  }
  // A sauna chosen by 自律 or おまかせ is always the whole round, so it ends
  // in ととのう (user's ask, Dec 30): sauna, cold bath and resting outside,
  // or sauna then resting outside where there is no cold bath. Once a day at
  // most, and only with firewood to spare beyond the winter stock.
  const spa=game.spaOptions(s),today=Math.floor(s.turn/4)
  if(out&&spa[3]&&(s.stress>=35||s.hp<75||s.autoPolicy==='refresh'&&s.stress>=15)&&!(s.spa&&Math.floor(s.spa.turn/4)===today)){
   const p=game.spaPlan(s,3),winter=game.winterPlan?.(s)
   const keep=winter&&(winter.winter||winter.until<=game.seasonDays)?winter.need:6
   if(!p.err&&s.wood-p.wood>=keep&&s.hydration>p.hydration+25)add(52+Math.round(s.stress/3),'spa',3,'サウナでととのおう')
  }
  if(!rain&&spa[5]&&s.stress>=20&&s.spa?.turn!==s.turn&&!game.spaPlan(s,5).err)add(night?64:78,'spa',5,'ハンモックでぼーっとしたい')
  // The hobby comes after every need, once a day (hobby.js).
  for(const {job,score,why} of hobby.wishes(s,s.autoPolicy==='hobby'))if(night?!rain&&s.hp>55:out||job[0]==='process'&&!rain)add(score,...job,why)
  // The player's broad plan for おまかせ (s.autoPolicy) lifts matching jobs,
  // but never above 110, so urgent needs (120 and up) still come first.
  const policy=s.autoPolicy
  if(policy&&policy!=='none'){
   // Resting only refreshes when there is something to recover.
   const weary=s.stress>=10||s.hp<90
   const match={
    wood:([a])=>a==='wood'||a==='mixed'||a==='drift',
    stone:([a])=>a==='stone'||a==='mixed',
    sand:([a])=>a==='sand',
    food:([a,i])=>a==='get'||a==='forage'||a==='worms',
    hobby:job=>hobby.loves(s,job),
    refresh:([a,i])=>a==='moment'||a==='device'||a==='spa'&&i===3||a==='rest'&&weary
   }[policy]
   if(match){
    for(const c of choices)if(c.score<110&&match(c.job))c.score=min(110,c.score+40)
    const has=job=>choices.some(c=>c.job[0]===job[0]&&c.job[1]===job[1])
    const extra=[]
    if(out){
     if(policy==='wood')extra.push([72,'wood',0,'方針どおり木材を集めよう'],[64,'drift',0,'方針どおり流木も拾おう'])
     if(policy==='stone')extra.push([72,'stone',0,'方針どおり石を集めよう'],[60,'mixed',0,'木と石をまとめて集めよう'])
     if(policy==='sand')extra.push([100,'sand',0,'方針どおり砂を集めよう'])
     if(policy==='food'){
      if(!west)extra.push([72,'get',0,'方針どおり木の実を集めよう'],[70,'get',1,'方針どおり'+game.maps[s.map][4][1]+'へ'])
      for(const i of game.inSeason(s))extra.push([68,'forage',i,'方針どおり旬の'+game.foods[i]+'を探そう'])
      if(!game.hazard(s).river)extra.push(s.worms>0?[66,'get',2,'方針どおり魚を釣ろう']:[62,'worms',0,'釣り餌を探そう'])
     }
    }
    if(policy==='refresh'&&s.momentTurn!==s.turn){
     const options=(typeof Memories!=='undefined'?Memories:require('./memories.js')).jobs(s)
     for(const i of [4,3,2,0,1,6,7,8,9,10])if(options[i]&&!options[i].err)extra.push([74-(s.pastimes||[]).filter(v=>v===i).length*6,'moment',i,'方針どおりひと息つこう'])
    }
    if(policy==='refresh'&&weary)extra.push([62,'rest',0,chair?'椅子でのんびりしよう':'のんびり休もう'])
    for(const [score,a,i,why] of extra)if(!has([a,i]))add(score,a,i,why)
   }
  }
  // 目標の家具: gather and process what the chosen piece still needs, once the
  // camper is fed, rested and has something to eat put by.
  if(s.hp>=50&&s.full>=45&&s.hydration>=50&&stock>=30)
  for(const {job,score,why} of (typeof BuildGoal!=='undefined'?BuildGoal:require('./build-goal.js')).wishes(s)){
   if(job[0]!=='process'&&!out)continue
   const same=choices.find(c=>c.job[0]===job[0]&&c.job[1]===job[1])
   if(!same)add(score,...job,why)
   else if(same.score<score)Object.assign(same,{score,why})
  }
  // A deliberate breather between jobs, even under a work policy. Emergency
  // food, water and medical care can still come first.
  if(game.readyToRest?.(s)&&!hungry&&!thirsty){
   // The best quiet pastime at hand takes the place of a plain break.
   const calm=choices.filter(c=>c.score<118&&relax.is(...c.job)&&c.job[0]!=='rest').sort((a,b)=>b.score-a.score)[0]
   if(calm&&s.hp>=70)calm.score=119
   add(118,'rest',0,chair?'椅子でひと休みしよう':'ひと休みしよう')
  }
  // Check legality on disposable copies. Do not shop around for lucky rolls;
  // a failed hunt still counts as a real action and grants experience.
  choices.sort((a,b)=>b.score-a.score)
  for(const {job,why,score} of choices){
   const trial=structuredClone({...s,sandbox:undefined})
   if(game.act(trial,...job)&&!trial.end&&trial.hp>0)return {job,why,score}
  }
  return null
 }
 return {choose}
})()
if(typeof module!=='undefined')module.exports=Will
