// A side trip pauses the route clock at the exact point where the hiker
// left it. The return follows the same dry, obstacle-checked path in reverse.
function Wayside(w,terrain,departure,stage,ground,walk,relocating,destinationKey){
 let anchor=null,side=null,delay=0,closed=false,shown=false,previous
 const canGather=!Game.tooDark(departure)&&!Skills.raining(departure)
 const plot=()=>relocating?stage.result?.spots?.[departure.spotId||0]:stage.result
 function blocked(key){
  if(closed||!key||!stage.result||stage.result.end||!plot())return '観察専用'
  if(key===destinationKey)return 'この食材は採集予約済みです'
  if(plot().picked?.[key]>stage.result.turn)return '採集済み'
  if(!canGather)return Game.tooDark(departure)?'夜間はランタンが必要':'雨天は観察のみ'
  if(side)return '寄り道中です'
  if(!stage.canDetour||!anchor)return '歩いているときに採集できます'
 }
 function detour(item){
  const reason=blocked(item.key)
  if(reason)return {reason}
  const from=anchor,plan=terrain.detourPlan(item,from.point)
  if(plan.reason)return plan
  const {path,fungus}=plan
  const {foodId,key,name}=fungus
  const result=stage.result,amount=Game.yieldAt(result,foodId)
  const impact={...Game.estimate(result,'detour',0,true),...Game.timing(result,'detour',0,true,path)}
  // Crossing a weather boundary may change more than the picking cost.
  if(impact.minutes>=CampClock.remaining(result)){
   const preview=structuredClone(result)
   Game.pickAlong(preview,foodId,key,{},fungus.fruitIndex,path)
   impact.hp=preview.hp-result.hp
   impact.stress=preview.stress-result.stress
   impact.hygiene=Game.hygiene(preview)-Game.hygiene(result)
  }
  return {harvest:{[foodId]:amount},impact,pick(){
   if(blocked(key)||anchor.clock!==from.clock)return false
   const [x,z]=path.at(-1)
   let taken=false
   function collect(){
    if(taken)return
    taken=true
    if(!Game.pickAlong(stage.result,foodId,key,plot(),fungus.fruitIndex,path))return
    // Picked on the player's own tap: it tells their taste (hobby.js).
    if(typeof Hobby!=='undefined')Hobby.acted(stage.result,stage.result,'forage',foodId,false)
    fungus.lift()
    stage.onHarvest?.()
    stop.receipt=name+' ＋'+amount
   }
   const stop={kind:'forage',i:foodId,x,z,y:ground(x,z)+.012,ground,
    angle:Math.atan2(fungus.x-x,fungus.z-z),faceX:fungus.x,faceY:ground(fungus.x,fungus.z),faceZ:fungus.z,
    hat:departure.bag.includes(8),fungus:{...fungus,lift:collect}}
   stop.activity=FieldActivity(w,'forage',departure,stop)
   stop.activity.pose(0,0)
   const out=walk(path,false,stop,from.load,true)
   const back=walk([...path].reverse(),true,stop,from.load,true)
   const start=out?.to||0
   const work={mode:'work',stop,from:start,to:start+3.9,load:'',cargo:''}
   if(back){back.from=work.to;back.to+=work.to}
   const duration=back?.to||work.to
   side={at:from.clock,duration,out,work,back,collect}
   stage.duration+=duration
   stage.dirty=true;stage.canDetour=false;anchor=null
   return true
  }}
 }
 // Pause the main route, including its cargo and the exact path distance,
 // until the worker has walked back to the same point with the new bundle.
 function treeDetour(item){
  const reason=blocked(item.key)
  if(reason)return {reason}
  const from=anchor,offer=Game.timberPlan(stage.result,item.key,plot(),departure)
  if(offer.reason)return offer
  const route=terrain.treeRoute(item,from.point)
  if(route.reason)return route
  return {...Game.timberPlan(stage.result,item.key,plot(),departure,route.path),along:true,pick(){
   if(blocked(item.key)||anchor.clock!==from.clock||Game.timberPlan(stage.result,item.key,plot(),departure).reason)return false
   const {x,z,key,name}=route.tree
   beginTree({x,z,key,name,path:route.path,at:from.clock,load:from.load,amount:offer.amount,delay},route.tree.lift)
   stage.onDetour?.()
   return true
  }}
 }
 function beginTree(data,lift){
  const {x:faceX,z:faceZ,key,name,path,load,amount,at}=data
  const [x,z]=path.at(-1)
  const stop={kind:'wood',timber:true,name,x,z,faceX,faceZ,ground,y:ground(x,z)+.012,faceY:ground(faceX,faceZ),
   angle:Math.atan2(faceX-x,faceZ-z),hat:departure.bag.includes(8)}
  stop.activity=Logging(w,departure,stop)
  lift()
  const out=walk(path,false,stop,load,true),back=walk([...path].reverse(),true,stop,load||'wood',true)
  const start=out?.to||0,work={mode:'work',stop,from:start,to:start+14,load:'',cargo:'wood'}
  if(back){back.from=work.to;back.to+=work.to}
  function collect(){
   if(data.collected)return
   data.collected=true
   if(!Game.takeTimber(stage.result,key,plot(),departure,path))return
   stop.receipt='木材 ＋'+amount
   stage.onHarvest?.('wood')
  }
  const duration=back?.to||work.to
  stage.timber=data
  side={at,duration,out,work,back,collect}
  stage.duration+=duration
  stage.dirty=true;stage.canDetour=false;anchor=null
 }
 stage.treeDetour=treeDetour
 stage.restoreTree=data=>{
  delay=data.delay||0
  stage.duration+=delay
  beginTree(data,()=>terrain.hideTree(data.key))
 }
 function finish(){
  if(!side)return
  // Collect once even if a return event passed the remaining detour.
  side.collect()
  side.work.stop.activity.dispose()
  delay+=side.duration;side=null;stage.timber=null
 }
 function frame(clock){
  if(side){
   const t=clock-side.at
   if(t>=side.duration)finish()
   else{
    const {out,work,back}=side
    if(work.stop.timber&&t>=work.to-.85)side.collect()
    if(t>=work.to&&!work.done){
     work.stop.activity.pose(1,work.to);work.done=true
    }
    return {main:side.at-delay,t,leg:t<work.from?out:t<work.to?work:back}
   }
  }
  return {main:clock-delay}
 }
 function offer(clock,free,x,z,load){
  stage.canDetour=!!(free&&canGather&&!side&&!closed&&stage.result&&!stage.result.end&&plot())
  anchor=stage.canDetour?{clock,point:[x,z],load}:null
  if(!anchor||shown||relocating)return
  const prev=previous
  previous=[x,z]
  const n=(stage.result.vine||0)-(departure.vine||0)
  if(!prev||!n||n<0||clock<1.2||Math.hypot(x-prev[0],z-prev[1])<.0001)return
  const angle=Math.atan2(x-prev[0],z-prev[1])+.45
  const stop=Vines.stop(w,x,z,ground(x,z)+.012,angle,n,departure.bag.includes(8))
  const duration=3.4,work={mode:'work',stop,from:0,to:duration,load:'',cargo:''}
  side={at:clock,duration,work,collect(){}}
  stage.duration+=duration
  stage.dirty=true;stage.canDetour=false;anchor=null;shown=true
 }
 function dispose(){
  closed=true;stage.canDetour=false;anchor=null;finish()
 }
 stage.canDetour=false
 stage.detour=detour
 return {frame,offer,dispose}
}
