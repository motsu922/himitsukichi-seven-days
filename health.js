'use strict'
// A single deterministic roll per committed job, shared with planning and offline play.
// Travel mishaps (slips on a wet path) are handled separately by Game.incident.
const CampHealth=(()=>{
 const game=()=>typeof Game!=='undefined'?Game:require('./game.js')
 const skills=()=>typeof Skills!=='undefined'?Skills:require('./skills.js')
 const heavy=new Set(['grade','stairs','chop','wood','stone','sand','mine','mixed','bamboo','build','relocate','ladder','process','gear','layout','road','hunt','care'])
 const injured=s=>s.bruisedUntil>s.turn
 function reason(s,op,i){
  if(!s.unwell&&!injured(s))return ''
  if(op==='quick'&&game().shortJobs[i])return reason(s,...game().shortJobs[i])
  if(!heavy.has(op)&&!(op==='get'&&(i===3||i===2))&&!(op==='farm'&&i==='till')&&!(s.unwell&&['drift','worms','forage','roadside'].includes(op)))return ''
  if(injured(s)&&s.unwell)return 'ケガ・病気のため休止。清潔50以上で休憩・睡眠か、救急箱で手当て'
  if(injured(s))return 'ケガのため休止。休憩・睡眠か、救急箱で手当て'
  return '病気のため休止。清潔50以上で休憩・睡眠か、救急箱で手当て'
 }
 // [applicable skill, relative danger]. Routine recovery and food/water access stay safe.
 function job(op,i){
  if(op==='mine')return [5,2]
  if(op==='pan')return [5,.5]
  if(op==='roadside')return [5,.3]
  if(op==='quick'&&game().shortJobs[i])return job(...game().shortJobs[i])
  if(op==='get')return i===3?[3,1]:i===2?[2,.45]:[5,.2]
  if(op==='farm')return i==='till'?[5,.65]:null
  if(['chop','wood','mixed','bamboo','stone'].includes(op))return [5,1]
  if(['drift','sand','forage','worms'].includes(op))return [5,.3]
  if(['grade','stairs','build','ladder','gear','process','layout','road','kindle','care'].includes(op))return [4,.8]
  if(op==='cellar'&&['smokeFire','coffeeRoast','coffeeBrew'].includes(i))return [6,.35]
  if(['cook','savor','pack','bbq'].includes(op))return [6,.35]
  return null
 }
 function risk(s,op,i){
  const task=job(op,i)
  if(!task||injured(s)||reason(s,op,i))return 0
  const tension=Math.max(0,(s.stress-50)/50),hunger=Math.max(0,(40-s.full)/40)
  const experience=(skills().level(s,task[0])-1)/9
  // Injury (user's ask, Dec 30: more often; provisional): a small chance on
  // any risky job, more when tired (HP under 50), stressed or hungry. Skill
  // still cuts it by up to 85%.
  const load=(op==='wood'||op==='stone')&&i===2?game().carry(s,op,i).risk:0
  const tired=s.hp<50?2:0
  const rhythm=typeof WorkRhythm!=='undefined'?WorkRhythm:typeof require==='function'?require('./work-rhythm.js'):null
  const repeated=rhythm?.quote(s,op,i).risk||0
  return Math.round((2+tired+load+repeated+tension*14+hunger*14+tension*hunger*8)*(1-.85*experience)*task[1])
 }
 function roll(s,op,i){
  const chance=risk(s,op,i)
  if(!chance)return false
  let n=(s.eventSeed??((s.site?.x||0)*167+(s.site?.z||0)*503))^Math.imul(s.turn+1,0x2c1b3c6d)^Math.imul(s.clockMinutes||0,0x45d9f3b)
  const index=i==null||Number.isNaN(i)?0:i
  for(const c of op+':'+index)n=Math.imul(n^c.charCodeAt(0),16777619)
  n=Math.imul(n^(n>>>16),0x7feb352d)
  n=Math.imul(n^(n>>>15),0x846ca68b)
  return ((n^(n>>>16))>>>0)/4294967296<chance/100
 }
 function resolve(s,op,i,hit,previouslyInjured=false){
  if(s.end)return ''
  if(op==='med'&&injured(s)){s.bruisedUntil=0;return 'ケガを手当てした'}
  if(injured(s)||previouslyInjured&&!['med','rest','sleep'].includes(op)){
   // Keep old saves with a timed scrape playable, but require actual treatment.
   s.bruisedUntil=s.turn+4
   return ''
  }
  if(!hit||['rest','sleep','med'].includes(op))return ''
  s.bruisedUntil=s.turn+4
  const loss=Math.min(4,s.hp-1),stress=Math.min(4,100-s.stress)
  s.hp-=loss
  s.stress=Math.min(100,s.stress+4)
  return '作業中にケガ（体力−'+loss+' / 満足度−'+stress+'）。休憩か睡眠で手当てしよう'
 }
 return {reason,risk,roll,resolve}
})()
if(typeof module!=='undefined')module.exports=CampHealth
