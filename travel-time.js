// Share the trip geometry between action previews and the simulation. Work
// at a stop is timed separately, even when the same path is used to return.
const TravelTime=(()=>{
 const none=Object.freeze({meters:0,minutes:0,road:false})
 const gather=['berry','roots','fish','hunt']
 const materials=['wood','stone','bamboo','mixed']
 const trips=[...materials,'drift','get','fetch','bathe','forage','worms','mine','pan','roadside']
 const game=()=>typeof Game!=='undefined'?Game:typeof require==='function'?require('./game.js'):null
 const trail=()=>typeof Trail!=='undefined'?Trail:typeof require==='function'?require('./route.js'):null
 const roads=()=>typeof Roads!=='undefined'?Roads:typeof require==='function'?require('./roads.js'):null
 const roadsides=()=>typeof OldRoad!=='undefined'?OldRoad:typeof require==='function'?require('./old-road.js'):null
 const resources=()=>typeof Resources!=='undefined'?Resources:typeof require==='function'?require('./resources.js'):null
 const field=()=>typeof Field!=='undefined'?Field:typeof require==='function'?require('./field.js'):null
 const fruits=()=>typeof WildFruit!=='undefined'?WildFruit:typeof require==='function'?require('./wild-fruit.js'):null
 function summary(distance,road=false,pace=1){
  if(!Number.isFinite(distance)||distance<=0)return none
  const meters=Math.max(1,Math.round(distance))
  return Object.freeze({meters,minutes:Math.ceil(meters/(road?112.5:75*pace)),road})
 }
 // Planner previews use cloned states. Cache a few distinct terrain snapshots
 // rather than relying on state identity, and never store the whole save.
 const camps=new Map()
 function snapshot(s){
  const key=JSON.stringify([s.map,s.site,s.turn,s.calendarShift,s.picked,s.roads,s.layout,s.built,s.pieces,s.dug,
   s.bare,s.bag,s.spotId,s.tentAt,s.pit,s.usedStove,s.usedBed,s.ladder,s.crops])
  let entry=camps.get(key)
  if(!entry){
   if(camps.size>=6)camps.delete(camps.keys().next().value)
   entry={routes:new Map()}
   camps.set(key,entry)
  }
  return entry
 }
 // The first reachable ripe plant can finish an ordinary berry/root outing.
 // Keep the menu's regional destination as a fallback, never synthesize a crop.
 function pickNear(s,i,entry,land,route,grid,foodId){
  const node=land.destinations(s.map,s.site)?.[i+2]
  if(!node)return null
  const dx=node[0]-s.site.x,dz=node[1]-s.site.z
  const far=Math.hypot(dx,dz)
  entry.foods??=grid.foods(s)
  const options=[]
  for(const p of entry.foods){
   if(p.foodId!==foodId||!p.key||s.picked?.[p.key]>s.turn)continue
   const d=Math.hypot(p.x,p.z)
   if(d>=far-5)continue
   // Nearest ripe plant first, in any direction (Dec 31: 近いところから).
   options.push({p,d})
  }
  for(const {p} of options.sort((a,b)=>a.d-b.d)){
   entry.origin??=route.idle(s)
   const path=route.pick(s,entry.origin,p)
   if(!path)continue
   const {x,z,key}=p
   return {x,z,key,foodId,path}
  }
  return null
 }
 function wayside(s,op,i){
  if(op!=='get'||(i!==0&&i!==1)||!s?.site?.dist||!Number.isFinite(s.site.x)||!Number.isFinite(s.site.z))return null
  const g=game(),land=field(),route=trail(),grid=resources()
  if(!g?.sources||!land?.destinations||!route?.idle||!route.pick||!grid?.foods||g.needsBoat?.(s,op,i))return null
  const foodId=g.primaryFood?.(s,i)??+Object.keys(g.sources(s)[i])[0]
  const entry=snapshot(s),tag='wayside:'+i+':'+foodId
  if(!entry.routes.has(tag))entry.routes.set(tag,pickNear(s,i,entry,land,route,grid,foodId))
  const found=entry.routes.get(tag)
  if(!found)return null
  // Playback installs lift callbacks and may change the route. A second
  // preview must never see a previous actor's transient target or path.
  const {x,z,key,path}=found,fruitIndex=foodId===0?fruits()?.at?.(s,x,z)?.index:undefined
  const fungus={x,z,key,foodId,name:g.foods[foodId],fruitIndex,lift(){}}
  return {fungus,start:[...entry.origin],path:path.map(p=>[...p]),fruitIndex}
 }
 function fallback(s,op,i,sources,g){
  if(op==='get')return s.site?.dist?.[i+2]
  if(op==='fetch')return g?.waterDist?.(s,i)??s.site?.water?.[i]
  if(op==='drift')return s.site?.water?.[0]
  if(op==='mine')return g?.caveSpot?.(s)?.distance
  if(op==='roadside')return roadsides()?.spot(s)?.distance
  if(op==='pan')return g?.waterDist?.(s,g.panWater(s))
  if(op==='forage')return g?.patch?.(s,i)?.distance
  if(op==='worms')return g?.baitSpot?.(s)?.distance
  const distance=k=>sources[k]?.distance??s.site?.dist?.[k==='stone'?1:0]??0
  return op==='mixed'?distance('wood')+distance('stone'):distance(op)
 }
 function measure(s,op,i,entry,pace){
  const g=game(),route=trail(),grid=resources()
  const kind=op==='get'?gather[i]:op
  if(!kind||op==='fetch'&&s.map===1&&i===0)return none
  if(op==='forage'&&!g?.patch?.(s,i)||op==='worms'&&!g?.baitSpot?.(s)||op==='roadside'&&!roadsides()?.spot(s))return none
  const sources=materials.includes(op)&&route?.closest&&grid?g?.materials?.(s,op,i)||{}:{}
  const road=!sources[kind]&&!!roads()?.level(s,op,i)
  if(sources[kind])pace=1
  if(s.site&&route?.plan&&route.idle){
   // Match the streamed camp obstacles and the two-stop return route of
   // Expedition. A built road is kept clear of resource obstacles.
   entry.origin??=route.idle(s)
   if(!road&&!entry.trees)entry.trees=(grid?.nearby(s)||[])
    .filter(p=>Math.hypot(p.x,p.z)<14).map(p=>[p.x,p.z])
   const plan=route.plan(s,kind,i,entry.origin,road?[]:entry.trees,sources)
   let distance=0
   const legs=plan?.stops||[]
   for(const {path} of plan?.home?[...legs,{path:plan.home}]:legs){
    for(let j=1;j<path.length;j++){
     const [x,z]=path[j],[a,b]=path[j-1]
     distance+=Math.hypot(x-a,z-b)
    }
   }
   if(Number.isFinite(distance)&&distance>0)return summary(plan?.home?distance:distance*2,road,pace)
  }
  return summary(fallback(s,op,i,sources,g)*2,road,pace)
 }
 function trip(s,op,i,local=false,autoPick=false){
  // Camp transfers already supply a one-way distance and use the local
  // flag for inventory handling. On-site interactions have no outbound leg.
  if(op==='relocate')return summary(i)
  if(!s||local)return none
  if(op==='quick'){
   const task=game()?.shortJobs?.[i]
   return task?trip(s,...task):none
  }
  if(autoPick&&op==='get'){
   const target=wayside(s,op,i)
   if(target){
    const distance=target.path.reduce((n,[x,z],k,path)=>k?n+Math.hypot(x-path[k-1][0],z-path[k-1][1]):0,0)
    return {meters:Math.round(distance*2),minutes:Math.ceil(distance*2/75),road:false}
   }
  }
  if(op==='bathe')op='fetch'
  // Sand comes from the ground beside the camp: a short walk out and back.
  if(op==='sand')return summary(2*((typeof Layout!=='undefined'?Layout:require('./layout.js')).extent(s.site)+2.7),false)
  if(!trips.includes(op))return none
  const pace=roads()?.track?.(s,op,i)?.pace||1
  const entry=snapshot(s),key=op+':'+i+':'+pace
  if(!entry.routes.has(key))entry.routes.set(key,measure(s,op,i,entry,pace))
  return entry.routes.get(key)
 }
 return {trip,wayside}
})()
if(typeof module!=='undefined')module.exports=TravelTime
