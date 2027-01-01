'use strict'
// One score per camp day, from 06:00 to the following 06:00. The keys,
// not the order or localized names, are part of the saved game.
const CampScore=(()=>{
 // Price the whole experience, including the work that happens before
 // the final action. Dates, language and the order of the cards can change.
 const rewards=new Map(Object.entries({
  // Everyday outings and weather windows. Tools, shelter and narrower
  // combinations of conditions are worth more than simply waiting.
  morning:30,firstLight:20,wake:15,linen:25,shade:35,dusk:30,silhouette:15,
  night:35,midnight:30,nightDesk:25,rain:35,storm:65,raindraw:20,drip:15,
  puddle:20,windbreak:40,snowquiet:15,coldhands:20,hotwind:50,overcast:10,
  stream:20,beach:15,polar:10,rainforest:15,cave:25,loft:30,pond:25,
  second:35,landing:45,legs:25,trailSnack:35,bench:25,breath:10,firstCatch:35,
  // Construction, positioning, fuel and water. The full sauna circuit
  // requires two large builds and three consecutive stages.
  radio:60,twine:40,sauna:80,bath:55,steam:50,cool:50,home:55,garden:30,
  workshop:30,ember:20,mySeat:30,round:30,stillLife:25,porch:35,nightLamp:25,
  sketchPlan:30,bow:35,myTable:40,sprout:30,summerRoof:30,autumnNut:30,
  winterTea:30,rainFarm:30,canvas:40,blueHour:20,farStars:30,steamDawn:45,
  fireBath:60,coldRun:55,nap:40,afterHike:55,cleanAir:20,nightHarvest:35,toast:20,
  // Sourcing ingredients, catch timing, cultivation and cooking.
  fish:55,crop:55,soup:35,feast:40,meal:20,salad:35,sweet:25,salt:35,
  forestSoup:30,grill:35,stew:55,
  // Local combinations of native ingredients, season, site and equipment.
  beech:40,bambooSoup:50,maple:35,cedarBath:65,coral:30,cherry:30,squall:50,
  palm:45,inari:30,crowberry:35,loyly:70,pineTea:40,blackwater:35,
  brazilNut:55,canopy:60,riverNap:65,
  // Rare finds. Add weight for power, supplies, site, furniture and weather.
  filmNight:65,indoorStars:65,brassStars:50,sideB:45,solo:55,breakShot:40,
  chapter:55,cedarSunset:60,teaCart:65,skySwing:45,shoreCanvas:55,mossGlass:50
 }))
 const reward=k=>rewards.get(k)
 const minReward=Math.min(...rewards.values()),maxReward=Math.max(...rewards.values())
 // Before variable rewards all recorded dreams were worth 30, including
 // those in a day that spans the update. Only new credits write a base.
 const base=(row,k)=>row.bases?.[k]??30
 const groups=[['drop','水と火'],['leaf','森の恵み'],['cook','食卓'],['hammer','基地の暮らし'],['cup','ひと休み']]
 const list=[
  ['sip',2,'朝の一杯','朝に水を飲む'],
  ['stream',2,'せせらぎの水','川で水をくむ'],
  ['pond',2,'水鏡のほとり','池で水をくむ'],
  ['boil',2,'湯気の立つ水','水を煮沸する'],
  ['hands',1,'指先さっぱり','手を洗う'],
  ['pail',4,'空からの贈り物','バケツの雨水か雪を移す'],
  ['split',2,'薪の香り','薪を割る'],
  ['fire',2,'小さな灯り','火を起こす'],
  ['warm',3,'手のひらに熱','火に手をかざす'],
  ['out',2,'おやすみの支度','夜に火を消す'],
  ['nut',2,'手のひらの実り','木の実を拾う'],
  ['roots',2,'土の香り','根菜を採る'],
  ['wild',3,'旬のおすそわけ','季節の食材を採る'],
  ['mushroom',3,'落ち葉の下に','きのこを採る'],
  ['wood',2,'森の仕事','木材を集める'],
  ['stone',2,'お気に入りの石','石材を集める'],
  ['drift',3,'岸辺の宝物','流木を拾う'],
  ['fish',4,'竿がしなる瞬間','魚を釣り上げる'],
  ['walk',4,'遠くまで歩いた日','往復900m以上歩く'],
  ['detour',3,'寄り道の収穫','移動中に食材を拾う'],
  ['tea',3,'香りで目覚める','朝の香草茶'],
  ['snack',2,'ひと粒の甘み','木の実をつまむ'],
  ['pack',2,'明日の楽しみ','携行食を作る'],
  ['cook',2,'火にかけた一皿','火を使う料理を作る'],
  ['breakfast',3,'朝ごはんの時間','朝に食事する'],
  ['feast',4,'にぎやかな食卓','一度に2皿以上食べる'],
  ['coffee',5,'挽きたての香り','コーヒーを淹れる'],
  ['smoke',5,'煙の余韻','燻製を味わう'],
  ['wine',5,'熟成のごほうび','手作りワインを飲む'],
  ['toast',3,'茜色のグラス','夕日に乾杯'],
  ['tidy',2,'空っぽの流し','食器を洗う'],
  ['linen',3,'風に揺れる服','洗濯物を干す'],
  ['mow',3,'刈りたての草','敷地の草を刈る'],
  ['shape',2,'手仕事の時間','素材を加工する'],
  ['make',4,'できたての家具','家具を組み立てる'],
  ['care',3,'まだまだ現役','家具を手入れする'],
  ['seed',3,'小さな約束','畑に種をまく'],
  ['water',2,'ひと雨の代わり','畑に水をまく'],
  ['crop',4,'畑から食卓へ','畑で収穫する'],
  ['study',3,'雨宿りの知恵','タブレットで学ぶ'],
  ['sound',2,'耳を澄ませば','自然の音を聴く'],
  ['breath',1,'胸いっぱいの空気','深呼吸する'],
  ['stretch',2,'肩の力を抜いて','ストレッチする'],
  ['cloud',2,'流れる雲','雲を眺める'],
  ['sketch',3,'今日の一枚','スケッチする'],
  ['bathe',3,'水しぶき','川か池で水浴びする'],
  ['hammock',4,'揺れる木陰','ハンモックでくつろぐ'],
  ['chair',3,'自分だけの席','手作りの椅子で休む'],
  ['stars',4,'夜空のまたたき','焚き火で星を見る'],
  ['bed',3,'ふかふかの夜','ベッドで眠る']
 ].map(([key,points,title,hint],n)=>({key,points,title,hint,group:Math.floor(n/10)}))
 const byKey=new Map(list.map(x=>[x.key,x]))
 const game=()=>typeof Game!=='undefined'?Game:require('./game.js')
 const day=(s,t=s.turn)=>game().calendarDay(s,t)
 const empty=d=>({d,small:[],dreams:[],score:0})
 const find=(s,d=day(s))=>s.joys?.days?.find(row=>row.d===d)
 const today=s=>find(s)||empty(day(s))
 const earned=(s,id)=>!!find(s)?.dreams.includes(id)
 // Lock in both needs BEFORE a meal or break restores them. A bad
 // need cannot be masked by the other one, and an old award never changes.
 const meter=n=>Math.max(0,Math.min(100,Math.round(n)))
 const rate=s=>meter(s.full??100)*meter(100-(s.stress??0))/100
 const points=(base,pct)=>Math.round(base*pct*10/100+1e-9)/10
 const total=values=>values.reduce((ticks,v)=>ticks+Math.round(v*10),0)/10
 const value=(row,k,dream=false)=>points(dream?base(row,k):byKey.get(k)?.points||0,row.rates?.[(dream?'d:':'s:')+k]??100)
 const smallPoints=row=>total(row.small.map(k=>value(row,k)))
 const prices=Object.freeze({mug:500,kettle:900,bottle:1200,saw:1700,mat:2200,poles:2800,cooler:3600,down:4800})
 const valid=k=>typeof k==='string'&&Object.hasOwn(prices,k)
 const gear=s=>Array.isArray(s?.wallet?.gear)?s.wallet.gear:[]
 const owns=(s,k)=>valid(k)&&gear(s).includes(k)
 // Older saves retain up to eight daily scores. Read them without changing
 // the camp, then capture that balance before the first credit or eviction.
 function balance(s){
  const yp=s?.wallet?.yp??total((s?.joys?.days||[]).map(row=>row.score))
  return Number.isFinite(yp)&&yp>=0?yp:0
 }
 const wallet=s=>s.wallet??={yp:balance(s),gear:[]}
 function carry(from,to){
  if(from)to.wallet={yp:balance(from),gear:[...gear(from)]}
 }
 function redeem(s,k){
  if(!s||s.end||!valid(k)||owns(s,k))return false
  const yp=balance(s)
  if(yp<prices[k])return false
  s.wallet={yp:total([yp,-prices[k]]),gear:[...gear(s),k]}
  return true
 }
 function book(s,d){
  const ledger=s.joys??={days:[],best:0}
  let row=find(s,d)
  if(!row){
   row=empty(d)
   ledger.days.push(row)
   if(ledger.days.length>8){
    wallet(s)
    ledger.days.shift()
   }
  }
  return row
 }
 function close(s,d){
  const row=book(s,d)
  if(row.closed)return
  row.closed=true
  row.previous=s.joys.best
  if(row.score>row.previous){
   s.joys.best=row.score
   s.joys.bestDay=d
  }
 }
 const direct={boil:'boil',wash:'hands',pour:'pail',kindle:'split',heat:'fire',wood:'wood',chop:'wood',
  stone:'stone',drift:'drift',pack:'pack',tidy:'tidy',launder:'linen',mow:'mow',process:'shape',
  assembly:'make',care:'care',study:'study',bathe:'bathe'}
 const breaks=['tea','toast','stars',null,'chair','sound','breath','stretch','cloud','warm','sketch','snack']
 // Called only for committed actions on the supplied game state. Forecasts
 // use isolated copies. Never send UI events or write to storage from here.
 function record(s,turn,op,i,card,extra={}){
  if(s.end)return
  const d=day(s,turn),phase=turn%4
  let row=find(s,d)
  if(row?.closed)return
  function credit(k,dream){
   const pct=extra.rate??rate(s)
   if(pct!==100)(row.rates??={})[(dream?'d:':'s:')+k]=pct
   const amount=value(row,k,dream),w=wallet(s)
   w.yp=total([w.yp,amount])
   row.score=total([row.score,amount])
  }
  function award(k){
   if(!byKey.has(k)||row?.small.includes(k))return
   row??=book(s,d)
   row.small.push(k)
   credit(k,false)
  }
  if(card&&reward(card.key)&&!row?.dreams.includes(card.key)){
   row??=book(s,d)
   row.dreams.push(card.key)
   row.bases??={}
   row.bases[card.key]=reward(card.key)
   credit(card.key,true)
  }
  if(op==='quick')[op,i]=game().shortJobs[i]
  award(direct[op])
  if(extra.meters>=900)award('walk')
  switch(op){
   case 'drink':if(!phase)award('sip');break
   case 'fetch':award(i?'pond':'stream');break
   case 'outFire':if(phase===3)award('out');break
   case 'mixed':award('stone');award('wood');break
   case 'get':
    if(i===0)award('nut')
    if(i===1){
     const src=extra.food||game().sources(s)[1]
     if(src[3])award('mushroom')
     if(src[2])award('roots')
     if(Object.keys(src).some(k=>k>=7))award('wild')
    }
    if(i===2&&s.lastFishing?.caught>0&&s.lastFishing.turn===turn)award('fish')
    break
   case 'forage':case 'detour':
    if(op==='detour')award('detour')
    award(i===0?'nut':i===2?'roots':i===15||i>=27&&i<=33?'mushroom':'wild')
    break
   case 'moment':award(breaks[i]);break
   case 'spa':if(i===5)award('hammock');break
   case 'sleep':if(game().equipped(s,'bed')||s.built?.includes(4)||s.layout?.some(p=>p.type==='bed'))award('bed');break
   case 'farm':award(({sow:'seed',water:'water',harvest:'crop'})[String(i).split(':')[0]]);break
   case 'cellar':award(({smokeEat:'smoke',coffeeBrew:'coffee',wineDrink:'wine'})[i]);break
   case 'cook':case 'savor':if(game().recipes[i]?.[4])award('cook');break
   case 'eat':
    if(!phase)award('breakfast')
    if(extra.plates>=2)award('feast')
    break
  }
  // Some actions cross the boundary in performAction, others later in
  // CampClock.advance via idle. Close only after awarding the outgoing day.
  if(day(s)>d)close(s,d)
 }
 return {list,byKey,groups,reward,minReward,maxReward,base,record,today,find,earned,smallPoints,rate,points,value,
  prices,balance,owns,redeem,carry}
})()
if(typeof module!=='undefined')module.exports=CampScore
