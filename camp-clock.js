'use strict'
// A day runs from 06:00 to the following 06:00. Keep an offset within the
// existing weather periods, so old saves and reserved jobs share one calendar.
const CampClock=(()=>{
 const starts=[360,720,1020,1320,1800]
 const span=state=>starts[state.turn%4+1]-starts[state.turn%4]
 const offset=state=>Number.isFinite(state.clockMinutes)?Math.max(0,Math.min(span(state)-1,Math.floor(state.clockMinutes))):0
 const remaining=state=>span(state)-offset(state)
 const minutes=state=>Math.floor(state.turn/4)*1440+starts[state.turn%4]+offset(state)
 // Classify the instant visible to the player, even on a trip across midnight.
 function periodAt(time){
  const m=Math.floor(time)%1440
  return m<starts[0]||m>=starts[3]?'night':m<starts[1]?'morning':m<starts[2]?'day':'evening'
 }
 function format(time){
  const m=Math.floor(time)%1440
  return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')
 }
 function advance(state,n){
  const game=typeof Game!=='undefined'?Game:require('./game.js')
  let left=offset(state)+Math.floor(n),crossed=0
  while(!state.end&&left>=span(state)){
   left-=span(state)
   if(!game.act(state,'idle',0))break
   crossed++
  }
  // Each crossed period was charged in act('idle'). Only its tail remains.
  if(!state.end)game.elapseCare(state,minutes(state),left-offset(state))
  state.clockMinutes=state.end?0:Math.max(0,left)
  if(n>0&&!state.end)game.checkCold(state)
  return crossed
 }
 function visible(state,job){
  const to=minutes(state)
  if(!job?.before)return to
  const from=minutes(job.before)
  const fraction=job.stage.sleeping?job.stage.turnProgress:job.stage.canHike&&job.stage.routeProgress!=null?job.stage.routeProgress:job.progress
  return from+(to-from)*Math.max(0,Math.min(1,fraction||0))
 }
 let owner=null,stamp=0,carry=0,active=false
 function field(){
  return s&&!s.end&&!Journey.current&&!Planner.running&&!document.hidden&&AwayClock.owns()&&
   document.body.matches('.play:not(.editing,.visiting,.watching,.fireside,.mapping,.autoPlay)')&&
   !document.querySelector('dialog[open],#craft,#field,#lifeCard,#watchBar')
 }
 function render(){
  const clock=document.getElementById('campClock')
  if(!clock)return
  const text=s?format(visible(s,Journey.current)):''
  if(clock.textContent!==text)clock.textContent=text
  clock.hidden=!text
 }
 // CampTime has already accounted for speed, pause, and hidden tabs.
 // Offline task credit is separate. Never charge it as idle time too.
 function tick(){
  const now=CampTime.now(),free=!!field()
  if(s!==owner){owner=s;carry=0;active=false}
  if(free&&active)carry+=Math.max(0,now-stamp)
  active=free;stamp=now
  if(free&&carry>=1000){
   const n=Math.floor(carry/1000);carry%=1000
   const was={turn:s.turn,bruisedUntil:s.bruisedUntil,unwell:s.unwell}
   const flies=Game.flies(s),clean=Game.hygiene(s),stress=s.stress
   const bathWarm=s.bathWarmUntil>minutes(s)
   if(advance(s,n)||was.unwell!==s.unwell||bathWarm!==(s.bathWarmUntil>minutes(s))){
    save();hud();healthNotice(was,s)
   }else{
    const change=flies!==Game.flies(s)
    if(change)world?.refreshDishes()
    if(stress!==s.stress)liveMood(100-s.stress)
    if(change||clean!==Game.hygiene(s)){
     const gauge=document.querySelector('.miniBars .cleanGauge')
     if(gauge)gauge.outerHTML=CleanUI.gauge(s)
    }
    save(s,change||clean!==Game.hygiene(s)||stress!==s.stress)
   }
  }
  render()
 }
 function reset(){active=false;stamp=CampTime.now();render()}
 function init(){
  reset()
  setInterval(tick,200)
  document.addEventListener('visibilitychange',reset)
  window.addEventListener('tempochange',render)
 }
 return {span,remaining,minutes,offset,periodAt,format,advance,visible,tick,init,reset,render}
})()
if(typeof module!=='undefined')module.exports=CampClock
