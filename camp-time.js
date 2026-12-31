// A monotonic simulation clock shared by the camera, outdoor life and queues.
// Changing the multiplier never replays elapsed time at the new speed.
const CampTime=(()=>{
 let origin=performance.now(),base=origin,rate=1,observing=false
 const now=(ms=performance.now())=>base+Math.max(0,ms-origin)*rate
 function sync(){
  const ms=performance.now()
  base=now(ms);origin=ms;rate=observing||document.hidden?0:Tempo.rate
 }
 document.addEventListener('visibilitychange',sync)
 window.addEventListener('tempochange',sync)
 return {now,sync,observe(active){observing=active;sync()}}
})()

// The page stays at device scale even when the player unlocks the 3D camera.
const ZoomLock=(()=>{
 const key='yaei.zoomFree'
 // Zoom is free unless the player chose to fix it ('0'), which stays kept.
 let fixed=false
 try{fixed=localStorage.getItem(key)==='0'}catch{}
 for(const type of ['gesturestart','gesturechange','gestureend']){
  document.addEventListener(type,e=>{if(e.cancelable)e.preventDefault()},{passive:false})
 }
 function toggle(){
  fixed=!fixed
  try{localStorage.setItem(key,fixed?'0':'1')}catch{}
 }
 return {get fixed(){return fixed},toggle}
})()

const Autonomy=(()=>{
 // Only direct orders may build, craft, place a new hearth, or change the layout.
 const actions=new Set(['get','forage','worms','fetch','mixed','wood','stone','sand','drift','bamboo','mine','pan','roadside',
  'rest','sleep','study','drink','boil','cook','eat','tidy','wash','bathe','rinse','launder','mow','pour','heat','outFire','moment','device','care'])
 function allowed(state,[op,i]){
  // The goal's own parts are the exception: the player asked for them.
  if(op==='process'&&BuildGoal.wants(state,i))return true
  // 木材に余裕がある日の製材 is the one craft a DIY lover starts alone.
  // So is the one board that caring for the daily furniture needs.
  if(op==='process')return i===3&&(Hobby.of(state)==='diy'||Maintenance.wantsBoard(state))
  if(op==='spa')return i===5
  if(!actions.has(op))return false
  if(op==='eat'&&(!Number.isInteger(i)||i<0))return false
  if(op==='heat'&&state.bare&&!state.pit)return false
  if(op==='study'&&!Skills.lessons.includes(i))return false
  if(op==='device'&&String(i).split(':')[0]==='sewingMachine')return false
  return true
 }
 function choice(state){
  const pick=Will.choose(state)
  return pick&&allowed(state,pick.job)?pick:null
 }
 function day(state){
  const p=structuredClone({...state,queue:[],sandbox:undefined}),jobs=[],dawn=p.turn+4-p.turn%4
  for(let n=0;n<24&&!p.end&&p.turn<dawn;n++){
   const pick=choice(p),before=pick&&p.wish?structuredClone(p):null
   if(!pick||!Game.act(p,...pick.job))break
   if(before)BuildGoal.count(before,p,...pick.job)
   jobs.push(pick.job)
  }
  return {p,jobs,complete:p.turn===dawn}
 }
 let since=0,owner=null,intent=null,pointer=null
 function reset(){
  since=CampTime.now();intent=null
  const mark=document.getElementById('thought')
  if(mark?.dataset.next)delete mark.dataset.next
 }
 function free(){
  return Tempo.auto&&s&&!s.end&&!FirstCamp.active(s)&&!s.queue?.length&&!Planner.running&&pointer===null&&
   document.body.matches('.play:not(.autoPlay,.roaming,.editing,.visiting,.watching,.quiet,.photoMode,.fireside,.mapping)')&&
   !document.querySelector('dialog[open],#craft,#field,#campShelf,#lifeCard,#watchBar,#walkGuide:not([hidden]),#tempoPanel:not([hidden])')
 }
 function tick(){
  if(!free()||s!==owner){owner=s;reset();return}
  if(Tempo.paused||document.hidden)return
  const elapsed=CampTime.now()-since
  if(elapsed<19000)return
  if(!intent){
   intent=choice(s)
   if(!intent){reset();return}
   const bubble=document.getElementById('thought')
   if(bubble)bubble.dataset.next=intent.why
  }
  if(elapsed<24000)return
  const {job,why}=intent
  reset()
  if(allowed(s,job))perform(job[0],job[1],false,undefined,false,why)
 }
 function init(){
  reset()
  const input=e=>{if(!e.target.closest?.('#tempoRoot'))reset()}
  document.addEventListener('pointerdown',e=>{pointer=e.pointerId;input(e)},true)
  for(const name of ['pointerup','pointercancel'])window.addEventListener(name,e=>{if(pointer===e.pointerId)pointer=null},true)
  document.addEventListener('keydown',input,true)
  document.addEventListener('wheel',input,{passive:true,capture:true})
  document.addEventListener('visibilitychange',()=>{pointer=null;reset()})
  window.addEventListener('blur',()=>{pointer=null;reset()})
  window.addEventListener('tempochange',reset)
  setInterval(tick,150)
 }
 return {init,allowed,choice,day,reset}
})()
