// No timers need to run in a suspended tab or a terminated app. The device
// owns a wall-clock checkpoint alongside the save, separate from cloud data.
const AwayClock=(()=>{
 const clockKey=()=>key+'.away'
 const owner=Array.from(crypto.getRandomValues(new Uint32Array(3))).join('-')
 let departed=false,carry=0,last='',settling=false
 const available=()=>!s.end&&Tempo.auto&&!Tempo.paused&&!FirstCamp.active(s)&&
  document.body.matches('.play:not(.roaming,.editing,.visiting,.fireside,.mapping)')&&
  !document.querySelector('dialog[open],#craft,#field,#lifeCard,#walkGuide:not([hidden])')
 function read(){
  try{return JSON.parse(localStorage.getItem(clockKey()))}catch{return null}
 }
 function record(force=false){
  if(!s||settling||!force&&read()?.owner!==owner)return
  const job=Journey.current?.snapshot()
  try{
   localStorage.setItem(clockKey(),JSON.stringify({owner,at:Date.now(),carry,job,
    running:Planner.running,paused:Tempo.paused||!!job?.paused,enabled:available(),away:departed,
    eventSeed:s.eventSeed,turn:s.turn,map:s.map}))
  }catch{
   if(job)notice('行動の途中経過を保存できませんでした。空き容量をご確認ください。')
  }
 }
 function saved(text){
  if(!s)return
  last=text
  if(!departed)record(true)
 }
 function leave(){
  if(departed||!s)return
  departed=true
  record()
 }
 // An explicit task takes half an hour from start to finish while away.
 // Carry its fractional progress through both foreground / offline transitions.
 function progress(stamp){
  const interval=AwaySim.interval
  const elapsed=Math.max(0,Date.now()-stamp.at)
  if(stamp.paused||Tempo.paused||Journey.current?.paused)return
  let budget=stamp.away||elapsed>=15000?elapsed:0
  const before=Journey.current?.before||s,jobs=[]
  // Only an already running plan may issue orders. Going offline never
  // starts a draft queue, and interrupting a plan keeps its remaining rows.
  const max=1+(s.queue?.length||0)+Number(!!stamp.job?.target?.followup)
  Game.holdYearEnd?.(true)
  try{
  for(let n=0;n<max&&budget>0;n++){
   if(!Journey.current&&Planner.running){
    if(BuildGoal.errand(s))break
    Planner.step()
    if(!Journey.current&&Planner.running)continue
   }
   const task=Journey.current
   if(!task)break
   const remaining=task.advance(budget/interval*task.stage.duration)
   if(Journey.current===task){
    if(jobs.length)notice('留守中に'+jobs.length+'件完了 ・ 続きを実行中')
    return
   }
   jobs.push([task.action,task.i])
   budget=Math.max(0,Math.round(remaining/task.stage.duration*interval))
   if(s.end||!Planner.running&&!Journey.current)break
  }
  }finally{Game.holdYearEnd?.(false)}
  // 「そろうまで続ける」 goes on here under the safety rules of time away. It
  // is an order, so it runs with 自律 off as well, but only until it is ready.
  const errand=Planner.running&&BuildGoal.errand(s)
  if(errand)s.queue=[]
  if(s.end||Journey.current||Planner.running&&!errand||document.querySelector('dialog[open]'))return
  let result={state:s,jobs:[],reason:''}
  const free=stamp.enabled&&available()
  if((free||errand)&&!s.queue?.length){
   const total=carry+budget
   if(total<interval)carry=total
   else{
    result=AwaySim.run(s,total,{canReachFire:state=>!!Trail.hearth(state),
     until:free?null:state=>BuildGoal.status(state)?.ready!==false})
    carry=result.remainder
    if(result.jobs.length){
     s=result.state
     save();hud();tools()
    }
   }
  }
  if(jobs.length||result.jobs.length||['safety','blocked'].includes(result.reason)){
   AwayReport.show(before,{...result,jobs:jobs.concat(result.jobs)},elapsed)
  }
 }
 function settle(stamp,restore){
  settling=true
  try{
   if(restore){
    if(stamp.job){
     if(!Journey.restore(stamp.job)){hud();return}
     if(stamp.paused&&!stamp.job.paused)Tempo.set(0)
    }
    if(stamp.running&&(Journey.current||s.queue?.length||s.wish?.run))Planner.run(true)
   }
   progress(stamp)
   if(Planner.running&&!Journey.current)Planner.schedule()
  }finally{settling=false;record(true)}
 }
 function start(resume){
  const stamp=read()
  departed=false;carry=0
  if(!resume||!stamp||stamp.eventSeed!==s.eventSeed||stamp.turn!==s.turn||
    stamp.map!==s.map||!Number.isSafeInteger(stamp.at))return
  if(Number.isInteger(stamp.carry)&&stamp.carry>=0&&stamp.carry<AwaySim.interval)carry=stamp.carry
  return stamp
 }
 function resume(){
  if(!departed||!s||document.hidden)return
  departed=false
  const stamp=read()
  try{
   if(stamp?.owner!==owner||localStorage.getItem(key)!==last)return
  }catch{return}
  settle(stamp,false)
 }
 function init(){
  document.addEventListener('visibilitychange',()=>document.hidden?leave():resume())
  window.addEventListener('pagehide',leave)
  window.addEventListener('pageshow',resume)
  window.addEventListener('tempochange',()=>{
   if(!Tempo.auto)carry=0
   if(!departed)record()
  })
  // Fallback when the OS reclaims the foreground process without pagehide.
  setInterval(()=>{if(s&&!departed&&!document.hidden)record()},15000)
 }
 function owns(){
  if(departed)return false
  const stamp=read()
  return !stamp||stamp.owner===owner
 }
 return {init,leave,start,settle,saved,record,owns}
})()
