'use strict'
// Batches stay at the spot that made them. Their deadlines use the camp's
// calendar, including time spent working, sleeping or visiting a second spot.
const Cellar=(()=>{
 const game=()=>typeof Game!=='undefined'?Game:require('./game.js')
 const clock=s=>(typeof CampClock!=='undefined'?CampClock:require('./camp-clock.js')).minutes(s)
 const day=1440
 const tasks={
  wineStart:['果実をつぶして仕込む',45,3],
  wineBottle:['ワインを瓶に移す',20,1],
  wineDrink:['ワインを味わう',25,3],
  smokeFish:['魚に下味をつける',20,1],
  smokeMeat:['肉に下味をつける',25,1],
  smokeFire:['煙でじっくり燻す',90,4],
  smokeEat:['燻製を味わう',25,0],
  coffeeDry:['果肉を除いて豆を干す',35,2],
  coffeeRoast:['コーヒー豆を焙煎する',30,2],
  coffeeBrew:['豆を挽いてコーヒーを淹れる',20,0]
 }
 const tabs=['wine','smoke','coffee']
 const fruits=[16,10,11,34,35,37,38,39,40]
 const tab=code=>typeof code==='string'&&Object.hasOwn(tasks,code)?tabs.find(t=>code.startsWith(t)):null
 const name=code=>tasks[code]?.[0]||''
 const minutes=code=>tasks[code]?.[1]||0
 const effort=code=>tasks[code]?.[2]||0
 const hot=code=>['smokeFire','coffeeRoast','coffeeBrew'].includes(code)
 const tasting=code=>['wineDrink','coffeeBrew','smokeEat'].includes(code)
 const actions={
  wine:{empty:['wineStart'],ferment:['wineBottle'],bottle:['wineDrink']},
  smoke:{empty:['smokeFish','smokeMeat'],cure:['smokeFire'],smoked:['smokeEat']},
  coffee:{empty:['coffeeDry'],dry:['coffeeRoast'],roast:['coffeeBrew']}
 }
 function options(s){
  const local=game().inSeason(s)
  return fruits.filter(k=>s.food[k]>0||local.includes(k)||k===10||k===16&&s.map===0)
 }
 function pick(s){
  if(fruits.includes(s.cellarFruit))return s.cellarFruit
  const enough=fruits.find(k=>s.food[k]>=2)
  if(enough)return enough
  const local=game().inSeason(s)
  return fruits.find(k=>s.food[k]&&local.includes(k))||fruits.find(k=>local.includes(k))||fruits.find(k=>s.food[k])||options(s)[0]
 }
 function info(s,t){
  const batch=s.cellar?.[t],stage=batch?.stage||'empty',ready=batch?.ready||0
  const now=clock(s),remaining=Math.max(0,ready-now)
  const aged=stage==='bottle'&&now>=ready+2*day
  const bonus=t==='wine'?aged:t==='coffee'?s.turn%4===0:s.turn%4===2
  return {stage,remaining,servings:batch?.servings||0,choices:actions[t][stage]||[],
   ageRemaining:Math.max(0,ready+2*day-now),fruit:batch?.fruit||(t==='wine'?pick(s):16),food:batch?.food||4,aged,bonus}
 }
 function cost(s,code){
  switch(code){
   case 'wineStart':return [[pick(s),2],...(s.cellar?.barrel?[]:[['staves',1]])]
   case 'wineBottle':case 'coffeeBrew':return [['water',1]]
   case 'smokeFish':case 'smokeMeat':return [[code==='smokeFish'?4:5,1],[1,1]]
   case 'smokeFire':return [['wood',2]]
   case 'coffeeDry':return [['coffeeCherry',3]]
   case 'coffeeRoast':return [['wood',1]]
   default:return []
  }
 }
 function reason(s,code){
  const t=tab(code)
  if(s.end||!t)return 'この作業はできません'
  const batch=info(s,t)
  if(!batch.choices.includes(code))return '仕込みの段階を確認'
  if(batch.remaining)return '仕込み中'
  if(tasting(code)&&!batch.servings)return '仕込みの段階を確認'
  if(code==='smokeEat'&&s.ate)return '食事済み'
  if(code==='wineDrink'&&s.lastWine===s.turn||code==='coffeeBrew'&&s.lastCoffee===s.turn)return 'この時間は飲みました'
  if(code==='wineDrink'&&s.hydration<=6)return '水分補給を'
  if(s.hp<=effort(code))return '体力不足'
  for(const [key,n] of cost(s,code)){
   const stock=typeof key==='number'?s.food[key]:s[key]
   if(!(stock>=n))return ({staves:'桶板が必要',water:'飲み水不足',wood:'薪不足',coffeeCherry:'コーヒーの実が不足'})[key]||'食材不足'
  }
  return hot(code)?game().fireReason(s):''
 }
 const cap=n=>Math.max(0,Math.min(100,n))
 const smoked=id=>id===4?'魚の燻製':'肉の燻製'
 function act(s,code){
  if(reason(s,code))return ''
  const t=tab(code),batch=info(s,t),end=clock(s)+minutes(code)
  const place=s.cellar??={}
  for(const [key,n] of cost(s,code)){
   if(typeof key==='number'){
    s.food[key]-=n
    s.fresh?.[key]?.splice(0,n)
   }else s[key]-=n
  }
  s.hp-=effort(code)
  switch(code){
   case 'wineStart':
    place.barrel=true
    place.wine={stage:'ferment',fruit:batch.fruit,ready:end+2*day}
    return game().foods[batch.fruit]+' ・ 発酵を始めた'
   case 'wineBottle':
    place.wine={stage:'bottle',fruit:batch.fruit,ready:end+day,servings:2}
    return '瓶に移して熟成を始めた'
   case 'smokeFish':case 'smokeMeat':
    place.smoke={stage:'cure',food:code==='smokeFish'?4:5,ready:end+120}
    return '香草をまぶして寝かせた'
   case 'smokeFire':
    place.smoke={stage:'smoked',food:batch.food,servings:2}
    return smoked(batch.food)+' ×2'
   case 'coffeeDry':
    place.coffee={stage:'dry',ready:end+day}
    return 'コーヒーの生豆を干した'
   case 'coffeeRoast':
    place.coffee={stage:'roast',servings:2}
    return '焙煎豆 ・ 2杯分'
  }
  const stress=s.stress
  let title=name(code)
  if(code==='smokeEat'){
   const id='smoke:'+batch.food
   const repeats=s.meals.slice(-3).filter(m=>m===id).length
   s.full=cap(s.full+(batch.food===4?34:40))
   s.stress=cap(stress+game().mealStress(s,repeats,batch.bonus?22:14))
   s.meals.push(id);s.ate=true
   game().leaveDish(s,batch.food===4?2:4)
   title=smoked(batch.food)
  }else{
   // A used cup needs washing, but leaves no food to attract wildlife.
   const scraps=s.scraps||0
   game().leaveDish(s,0)
   s.scraps=scraps
   if(code==='wineDrink'){
    s.lastWine=s.turn
    s.hydration-=6
    s.stress=cap(stress-(batch.aged?32:20))
    title=game().foods[batch.fruit]+' ・ '+(batch.aged?'熟成ワイン':'果実のワイン')
   }else{
    s.lastCoffee=s.turn
    s.hydration=cap(s.hydration+8)
    s.stress=cap(stress-(batch.bonus?21:13))
    title=batch.bonus?'朝のコーヒー':'挽きたてのコーヒー'
   }
  }
  if(--place[t].servings<=0)delete place[t]
  return title+'　ストレス'+game().sign(s.stress-stress)
 }
 function jobs(s){
  return tabs.flatMap(t=>info(s,t).choices.map(code=>['cellar',code,name(code)]))
 }
 return {tab,tabs,options,info,name,minutes,effort,hot,tasting,cost,reason,act,jobs,smoked}
})()
if(typeof module!=='undefined')module.exports=Cellar
