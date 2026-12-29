'use strict'
const Skills=(()=>{
 const game=()=>typeof Game!=='undefined'?Game:require('./game.js')
 const maxLevel=10,maxXP=(maxLevel-1)*100,studyXP=50,failureXP=30
 const skill=i=>i===2||i===3
 const label=i=>i===2?'釣り':'狩猟'
 const total=(s,i)=>Math.min(maxXP,Math.max(0,Math.floor(s.skills?.[i])||0))
 const level=(s,i)=>1+Math.floor(total(s,i)/100)
 const xp=(s,i)=>total(s,i)%100
 function chance(s,i){
  if(!skill(i))return 0
  const base=i===2?(s.bag?.includes(7)?68:60):50
  return base+Math.round((95-base)*(level(s,i)-1)/(maxLevel-1))
 }
 function learn(s,i,amount){
  const before=level(s,i),previous=total(s,i),gained=Math.min(amount,maxXP-previous)
  if(!gained)return {gained,note:''}
  s.skills??={}
  s.skills[i]=previous+gained
  const after=level(s,i)
  return {gained,note:' ・ '+label(i)+' XP＋'+gained+(after>before?'　Lv.'+after+'に上達！':'')}
 }
 // Keep this draw independent of nearby encounters and identical on preview/reload.
 function roll(s,i){
  const seed=s.eventSeed??((s.site?.x||0)*167+(s.site?.z||0)*503)
  let n=seed^Math.imul(s.turn+1,0x9e3779b9)^Math.imul(i,0x85ebca6b)
  n=Math.imul(n^(n>>>16),0x7feb352d)
  n=Math.imul(n^(n>>>15),0x846ca68b)
  return ((n^(n>>>16))>>>0)/4294967296
 }
 // Game.act validates weather, destination and bait before spending this turn.
 function attempt(s,i){
  if(!skill(i)||s.end)return {success:false,message:''}
  const last=s.lastAttempt
  if(last?.turn===s.turn&&last.i===i)return last
  const rate=chance(s,i),success=roll(s,i)<rate/100
  const {gained,note}=success?{gained:0,note:''}:learn(s,i,failureXP)
  const message=success?'':(i===2?'魚に逃げられた':'獲物を見失った')+note
  s.lastAttempt={turn:s.turn,i,success,chance:rate,gained,level:level(s,i),xp:xp(s,i),message}
  return s.lastAttempt
 }
 const raining=s=>s.map!==2&&game().weather(s).rain>0
 const canStudy=(s,i)=>skill(i)&&!s.end&&level(s,i)<maxLevel&&s.studyTurn!==s.turn&&raining(s)
 function study(s,i){
  if(!canStudy(s,i))return ''
  s.studyTurn=s.turn
  return 'タブレットで学習'+learn(s,i,studyXP).note
 }
 const outdoor=new Set(['wood','stone','mixed','get','forage','worms','fetch','bamboo','drift',
  'build','ladder','pipe','unpipe','explore'])
 function blocked(s,op,i){
  if(!raining(s))return false
  // Gifts, drinks, listening to nature and resting on camp furniture are sheltered.
  if(op==='farm')return i!=='heirloom'&&!String(i).startsWith('gift:')
  if(op==='moment')return i===1||i===2
  return outdoor.has(op)
 }
 return {maxLevel,studyXP,failureXP,level,xp,chance,attempt,raining,blocked,canStudy,study}
})()
if(typeof module!=='undefined')module.exports=Skills
