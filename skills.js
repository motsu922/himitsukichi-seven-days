'use strict'
const Skills=(()=>{
 const game=()=>typeof Game!=='undefined'?Game:require('./game.js')
 const maxLevel=10,maxXP=(maxLevel-1)*100,studyXP=10,failureXP=30
 const lessons=[2,3,4,5,6],names={2:'釣り',3:'狩猟',4:'DIY',5:'採集',6:'料理'}
 const fieldSkill=i=>i===2||i===3
 const label=i=>names[i]
 const total=(s,i)=>Math.min(maxXP,Math.max(0,Math.floor(s?.skills?.[i])||0))
 const level=(s,i)=>1+Math.floor(total(s,i)/100)
 const xp=(s,i)=>total(s,i)%100
 const saving=s=>(level(s,4)-1)*3
 const bonus=s=>Math.ceil((level(s,5)-1)/3)
 // Building materials are paid for in quarter logs. Keep small trim costs intact.
 const wood=(s,n)=>!s||n<1?n:Math.max(.25,Math.round(n*(100-saving(s))/25)/4)
 function tutorialFishing(s,i){
  const g=s?.guide
  return i===2&&!!(g?.open&&!g.finished&&g.chair&&g.table&&g.rod&&g.bait&&!g.fish&&!s.tutorialCatch)
 }
 function chance(s,i){
  if(tutorialFishing(s,i))return 100
  if(!fieldSkill(i))return 0
  const base=i===2?(s.bag?.includes(7)?68:60):50
  const lover=i===3&&(typeof Hobby!=='undefined'?Hobby:require('./hobby.js')).of(s)==='hunt'?5:0
  return Math.min(95,base+lover+Math.round((95-base)*(level(s,i)-1)/(maxLevel-1)))
 }
 const effectName=i=>i===6?'満足度':i===5?'採集量':i===4?'木材節約':'成功率'
 const effect=(s,i)=>i===6?level(s,6)-1:i===5?bonus(s):i===4?saving(s):chance(s,i)
 const units=(i,n)=>i===6?'＋'+n:i===5?'＋'+n:n+'%'
 function preview(s,i){
  const gain=Math.min(studyXP,maxXP-total(s,i))
  const next={...s,skills:{...s.skills,[i]:total(s,i)+gain}}
  const before=effect(s,i),after=effect(next,i)
  const text=effectName(i)+' '+units(i,before)+(before!==after?' → '+units(i,after):'')
  return {gain,level:level(next,i),xp:xp(next,i),before,after,text}
 }
 function learn(s,i,amount){
  const before=level(s,i),previous=total(s,i),gained=Math.min(amount,maxXP-previous)
  if(!gained)return {gained,note:''}
  s.skills??={}
  s.skills[i]=previous+gained
  const after=level(s,i)
  const unlocked=i===6&&after>before?game().recipes.filter(r=>r[5]===after):[]
  const news=unlocked.length?' ・ 「'+unlocked[0][0]+'」など'+unlocked.length+'品を解放':''
  return {gained,note:' ・ '+label(i)+' XP＋'+gained+(after>before?'　Lv.'+after+'に上達！':'')+news}
 }
 const cook=(s,packed=false)=>learn(s,6,packed?10:20).note
 // One successful gathering action grants practice, regardless of the number of items.
 function practice(s){
  if(!s||s.end)return ''
  const before=bonus(s),{note}=learn(s,5,10)
  return note+(bonus(s)>before?' ・ 採集量 '+units(5,bonus(s)):'')
 }
 // Keep this draw independent of nearby encounters and identical on preview/reload.
 function roll(s,i,draw=0){
  const seed=s.eventSeed??((s.site?.x||0)*167+(s.site?.z||0)*503)
  let n=seed^Math.imul(s.clockMinutes||0,0x9e3779b1)^Math.imul(s.turn+1,0x9e3779b9)^Math.imul(i,0x85ebca6b)^Math.imul(draw,0x27d4eb2d)
  n=Math.imul(n^(n>>>16),0x7feb352d)
  n=Math.imul(n^(n>>>15),0x846ca68b)
  return ((n^(n>>>16))>>>0)/4294967296
 }
 // Game.act validates weather, destination and bait before spending this turn.
 function attempt(s,i){
  if(!fieldSkill(i)||s.end)return {success:false,message:''}
  const last=s.lastAttempt
  if(last?.turn===s.turn&&(last.minute||0)===(s.clockMinutes||0)&&last.i===i)return last
  if(i===2)return fishTrip(s)
  const rate=chance(s,i),success=roll(s,i)<rate/100
  const {gained,note}=success?{gained:0,note:''}:learn(s,i,failureXP)
  const message=success?'':'獲物を見失った'+note
  s.lastAttempt={turn:s.turn,minute:s.clockMinutes||0,i,success,chance:rate,gained,level:level(s,i),xp:xp(s,i),message}
  return s.lastAttempt
 }
 // A failed cast trains the next one immediately. Use a separate deterministic
 // draw for catch size so misses never alter the fish book's species stream.
 function fishTrip(s){
  const i=2,last=s.lastAttempt
  if(last?.turn===s.turn&&(last.minute||0)===(s.clockMinutes||0)&&last.i===i&&last.casts)return last
  if(!Number.isSafeInteger(s.worms)||s.worms<=0||s.end)return null
  const tutorial=tutorialFishing(s,i),casts=[],initial=level(s,i),rate=chance(s,i)
  let caught=0,gained=0
  while(s.worms>0&&!caught){
   const chanceNow=chance(s,i),index=casts.length
   s.worms--
   if(roll(s,i,index)<chanceNow/100){
    const advantage=(s.bag?.includes(7) ? .16 : 0)+(s.site?.dist?.[4]<=180 ? .06 : 0)+(s.map===1 ? .04 : 0)
    const score=roll(s,12,index)+advantage
    caught=score<.50?1:score<.85?2:3
   }
   const xpGain=caught?0:learn(s,i,failureXP).gained
   gained+=xpGain
   casts.push({success:caught>0,chance:chanceNow,remaining:s.worms,caught,total:caught,fish:null,gained:xpGain})
  }
  if(tutorial)s.tutorialCatch=true
  const note=(gained?' ・ 釣り XP＋'+gained:'')+(level(s,i)>initial?'　Lv.'+level(s,i)+'に上達！':'')
  const message=casts.length+'投 ・ '+(caught?'ミミズ残り'+s.worms+'匹':'魚に逃げられた ・ エサ切れ')+note
  return s.lastAttempt={turn:s.turn,minute:s.clockMinutes||0,i,success:caught>0,...(tutorial?{tutorial}:{}),chance:rate,gained,level:level(s,i),xp:xp(s,i),caught,casts,message}
 }
 function castCount(s){
  if(!s.worms||s.end)return 1
  return fishTrip({...s,skills:{...s.skills}})?.casts.length||1
 }
 // A blizzard keeps everyone at camp, on the snowy map too.
 const raining=s=>game().blizzard?.(s)||s.map!==2&&game().weather(s).rain>0
 // The word shown on a stopped outdoor job.
 const stopWord=s=>game().blizzard?.(s)?'吹雪で外出不可':'雨天休止'
 const canStudy=(s,i)=>lessons.includes(i)&&!s.end&&level(s,i)<maxLevel&&(s.studyTurn!==s.turn||s.studyMinute!==(s.clockMinutes||0))&&raining(s)
 function study(s,i){
  if(!canStudy(s,i))return ''
  s.studyTurn=s.turn;s.studyMinute=s.clockMinutes||0
  const next=preview(s,i),result=learn(s,i,studyXP)
  return 'タブレットで学習'+result.note+' ・ '+next.text
 }
 const outdoor=new Set(['spa','wood','stone','mixed','get','forage','worms','fetch','bathe','bamboo','drift','sand','mine','pan','roadside',
  'grade','stairs','build','ladder','pipe','unpipe','explore'])
 function blocked(s,op,i){
  if(!raining(s))return false
  // Gifts, drinks, listening to nature and resting on camp furniture are sheltered.
  if(op==='farm')return i!=='heirloom'&&!String(i).startsWith('gift:')
  if(op==='moment')return [1,2,8,9].includes(i)||i>=12
  return outdoor.has(op)
 }
 return {maxLevel,studyXP,failureXP,lessons,label,level,learn,xp,saving,wood,bonus,practice,cook,effectName,effect,units,preview,chance,attempt,fishTrip,castCount,raining,stopWord,blocked,canStudy,study}
})()
if(typeof module!=='undefined')module.exports=Skills
