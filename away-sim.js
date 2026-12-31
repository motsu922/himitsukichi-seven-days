// Resolve half-hour intervals without running the live clock, playback or save hooks.
const AwaySim=(()=>{
 const interval=30*60000,limit=12,awayCap=12*60

 // Use the same roadside reward as a live excursion, with a repeatable draw.
 // Reopening the same save must not reroll a discovery.
 function roadside(state){
  let seed=(state.eventSeed??0)^Math.imul(state.turn+1,0x9e3779b9)^Math.imul(state.clockMinutes||0,0x9e3779b1)^0x76696e65
  return ()=>{
   seed=(Math.imul(seed,1664525)+1013904223)>>>0
   return seed/4294967296
  }
 }

 function interactive(op,i){
  if(op!=='device')return false
  const kind=String(i).split(':')[0]
  return kind==='RFbilliards'||Pastimes.has(kind)||CampMusic.has(kind)||Studio.has(kind)
 }

 function unsafe(before,after,initial){
  if(after.end||!Number.isFinite(after.hp)||after.hp<=0)return true
  if(after.unwell&&!before.unwell||after.bruisedUntil>after.turn&&!(before.bruisedUntil>before.turn))return true
  if(after.dirtyTurns>=2&&after.dirtyTurns>(before.dirtyTurns||0))return true
  if(after.turn!==before.turn&&after.incident==='fall')return true
  if(before.hp-after.hp>10||initial.hp-after.hp>20)return true
  // Use the critical gauges from the camper's thought bubble. Recovery
  // actions like drinking or eating remain possible with low starting stats.
  return after.hp<=25&&after.hp<before.hp||
   after.full<15&&after.full<before.full||
   after.hydration<20&&after.hydration<before.hydration||
   after.stress>=85&&after.stress>before.stress
 }

 function run(state,elapsedMs,options={}){
  Game.holdYearEnd?.(true)
  try{return simulate(state,elapsedMs,options)}finally{Game.holdYearEnd?.(false)}
 }
 function simulate(state,elapsedMs,options){
  const jobs=[]
  const elapsed=Number.isFinite(elapsedMs)?Math.max(0,Math.floor(elapsedMs)):0
  const count=Math.min(limit,Math.floor(elapsed/interval))
  let current=state
  const result=reason=>({state:current,jobs,reason,remainder:reason?0:elapsed%interval})
  if(!state||state.end||FirstCamp.active(state))return result('disabled')
  if(state.queue?.length)return result('queue')
  if(!(state.hp>0))return result('safety')
  // Time away advances at most half a game day, so a long absence never
  // carries the camp through a season by itself.
  const startMinutes=typeof CampClock!=='undefined'?CampClock.minutes(state):null
  for(let n=0;n<count;n++){
   if(options.until?.(current))return result('')
   if(startMinutes!=null&&CampClock.minutes(current)-startMinutes>=awayCap)return result('limit')
   // Roll back a risky job as a whole, including its costs, logs and XP.
   const next=structuredClone(current)
   const job=Autonomy.choice(next)?.job
   if(!job||!Autonomy.allowed(next,job)||interactive(...job))return result('blocked')
   const [op,i]=job
   if(Game.healthReason(next,op,i))return result('blocked')
   const fire=op==='heat'||op==='boil'||op==='cook'&&Game.recipes[i]?.[4]
   if(fire&&options.canReachFire&&!options.canReachFire(next))return result('blocked')
   if(!Game.act(next,op,i))return result('blocked')
   if(unsafe(current,next,state))return result('safety')
   BuildGoal.count(current,next,op,i)
   const nearby=op==='get'&&(typeof TravelTime!=='undefined'?TravelTime:typeof require==='function'?require('./travel-time.js'):null)?.wayside?.(current,op,i)
   Vines.find(current,next,op,i,!!nearby,roadside(current))
   if(op==='eat'&&typeof CampDishes!=='undefined')CampDishes.leave(next,undefined,Game.eating(current,i).plates.length)
   FirstCamp.note(next,op)
   jobs.push([op,i])
   current=next
  }
  return result(elapsed>limit*interval?'limit':'')
 }
 return {run,interval}
})()
if(typeof module!=='undefined')module.exports=AwaySim
