// A reservation plays inside World. The actor, camp, clock, weather and camera
// stay in place. The outdoor grid follows the actor and unloads distant tiles.
function Expedition(w,terrain,s,kind,i,idle,target,snack,found,catchInfo,event,attempt){
 const {sin,cos,atan2,PI,hypot,min,max,abs}=Math,T=THREE
 const {actor,cam,sun,scene,rain}=w,root=actor.root,V=(...v)=>new T.Vector3(...v)
 const clamp=x=>max(0,min(1,x)),ease=x=>clamp(x)**2*(3-2*clamp(x))
 const turn=(a,b,t)=>a+atan2(sin(b-a),cos(b-a))*t
 const homeCam=cam.position.clone(),homeQ=cam.quaternion.clone(),light=sun.position.clone()
 const cellar=kind==='cellar',brew=cellar&&i==='coffeeBrew'
 const cooking=cellar?Cellar.hot(i):kind==='boil'||!!((kind==='cook'?Game.recipes:kind==='pack'?Game.rations:null)?.[i]?.[4])
 const local=!cooking&&!!(target?.tree||target?.fungus),origin=local?target.focus:V(0,1.32,.43),homeYaw=root.rotation.y
 const homeTarget=sun.target.position.clone(),homeRain=rain.position.clone()
 light.sub(homeTarget)
 const sea=terrain.waterY(),layout=Layout.initial(s)
 const heights=layout.filter(p=>p.type==='deck').map(p=>[p,Layout.dimensions(p),Layout.base(s.site,p)+.04])
 function ground(x,z){
  let h=terrain.earth(x,z)
  if(max(abs(x),abs(z))<Layout.radius+.1)for(const [p,[a,b],y] of heights){
   if(abs(x-p.x)<=a/2&&abs(z-p.z)<=b/2&&y-h<.75)h=max(y,h)
  }
  return w.refuge.floorAt(x,z,h)
 }
 const relocating=kind==='relocate'
 const trip=relocating||['mixed','stone','wood','bamboo','berry','roots','hunt','fish','fetch','bathe','drift','sand','forage','worms','mine','pan','roadside'].includes(kind)
 const foodIndex=['berry','roots','fish','hunt'].indexOf(kind)
 // The simulator resolves all casts in one outing. Replay the saved results
 // on the same bank, without consuming bait or rolling for another fish.
 const casts=kind==='fish'&&attempt?.casts?.length?attempt.casts:null
 const lastCast=casts?.at(-1)
 const total=lastCast?'合計 '+lastCast.total+'匹'+(!lastCast.success&&!lastCast.remaining?' ・ エサ切れ':''):''
 const fishLabel=f=>(f.rarity===4?'超レア！ ':f.rarity===3?'レア！ ':'')+f.name+' '+f.length+' cm'
 function fishingLabel(index,progress){
  const cast=casts[index],hooked=progress>=.55
  const count=hooked?cast.total:cast.total-cast.caught
  const info=(index+1)+'投目　ミミズ 残り'+cast.remaining+'　釣果 '+count+'/3'
  if(!hooked)return info
  if(cast.success)return info+'\n'+fishLabel(cast.fish)+(cast.caught>1?' ほか'+(cast.caught-1)+'匹':'')
  return info+'\n逃げられた'+(cast.gained?' ＋'+cast.gained+' XP':'')+(cast.remaining?' ・ 再挑戦':' ・ エサ切れ')
 }
 const sources=local||relocating?{}:Game.materials(s,kind,i)
 const improved=!local&&!relocating&&kind!=='sand'&&!sources[kind]&&typeof Roads!=='undefined'&&Roads.level(s,kind==='sand'?'drift':foodIndex<0?kind:'get',foodIndex<0?i:foodIndex)
 const animalTrail=!local&&!sources[kind]&&typeof Roads!=='undefined'&&Roads.track?.(s,kind,i)
 const stops=[]
 const refuge=!trip&&!local&&w.refuge?.current
 const spa=kind==='spa',processing=kind==='process',care=kind==='maintain'
 const weaving=processing&&Game.processes[i]?.key==='cloth'
 const cook=kind==='cook',savor=cook&&!!target?.savor
 const kitchen=cook||kind==='pack'
 const meal=kind==='eat'||cook&&target?.legacyMeal
 const plates=meal&&(cook?[{id:i,slow:savor}]:target?.plates||Game.eating(s,i).plates)
 if(meal&&!plates.length)return null
 const tableware=meal&&target?.plateIndices?.map(index=>w.dishes.serving(index))
 const foodView=kitchen||meal
 const assembling=care&&target?.mode==='assemble'
 const moment=kind==='moment'||spa||processing||foodView||cellar?MomentLook(actor):null
 // Inside a cottage, making gear also stays indoors on a rainy day.
 const sheltered=refuge?.rain&&!cooking&&!spa&&(['study','rest','drink','cook','pack','process','cellar'].includes(kind)||kind==='gear'&&refuge.cover?.type==='cottage'||kind==='moment'&&![1,2,8,9].includes(i))
 // A cottage has a walkable interior. Start the next task from the dry
 // seat instead of making a round trip to the outdoor idle point first.
 const fromCabin=refuge?.rain&&refuge.cover.type==='cottage'
 const start=fromCabin?[refuge.x,refuge.z]:idle
 const seat=()=>({kind,x:refuge.x,z:refuge.z,faceX:refuge.x+sin(refuge.yaw),faceZ:refuge.z+cos(refuge.yaw),path:[start],sheltered:true})
 const selection=target?.preferred??target
 const preferred=Number.isInteger(selection)?layout[selection]:kind==='moment'?Memories.dreamSeat(s,i,layout):null
 const relaxing=kind==='rest'||kind==='drink'||kind==='moment'&&[0,4,5,10,11].includes(i)||cellar&&!cooking&&Cellar.tasting(i)
 // A watching moment (hobby.js) happens a few steps out, at the edge of camp.
 const watch=kind==='moment'&&typeof Hobby!=='undefined'?Hobby.watcher(i):null
 // Unwinding (lounge.js): any seat may be taken, the ones by the fire at night.
 const unwind=kind==='rest'||kind==='moment'&&[0,1,2,4,5,8,9,11].includes(i)
 const byFire=kind==='moment'&&(i===2||i===9)
 function chooseSeat(){
  if(kind==='rest'||kind==='moment'&&i===4)return Game.restPlace(s,kind,selection,start)
  if(!relaxing&&!unwind)return
  if(byFire&&i===2&&!preferred){
   const place=Memories.fireView(s,layout,start).place
   if(place)return place
  }
  const seats=byFire?layout.filter(p=>!p.joinery&&Lounge.isSeat(p)&&Nearby.find(Nearby.around(s,p),'fire',Memories.fireReach)):layout
  const same=(p,q)=>p.type===q.type&&p.x===q.x&&p.z===q.z
  const favourite=unwind&&!preferred&&Lounge.prefer(s,p=>seats.some(q=>same(p,q)))
  return Trail.chair(s,start,seats,preferred||(favourite&&seats.find(p=>same(p,favourite))),!!refuge?.rain)
 }
 const chosen=chooseSeat()
 let arrivalView,arrivalSun,homePath,assembly,packing,watchSpot
 if(kind==='mow'){
  const plan=Mowing.route(s,start,terrain.trees,w.stockInfo())
  if(!plan)return null
  stops.push(...plan.stops)
  homePath=plan.back
 }else if(spa){
  const plan=SpaAction.plan(s,i,start,layout)
  if(!plan)return null
  stops.push(...plan.stops)
  homePath=plan.home
 }else if(relocating){
  const path=Trail.relocation(s,target.destination,start,target.arrival,terrain.trees,target.base)
  const [x,z]=path.at(-1),dx=x-target.arrival[0],dz=z-target.arrival[1]
  const offset=V(dx,ground(dx,dz)+.04,dz)
  arrivalView=origin.clone().add(offset)
  arrivalSun=homeTarget.clone().add(offset)
  stops.push({kind,x,z,angle:homeYaw,path})
  // A move must not replay the previous outing's discovery or incident.
  event=null
 }else if(local){
  const {x:faceX,z:faceZ}=target.tree||target.fungus
  const angle=atan2(faceX-start[0],faceZ-start[1])
  const path=target.path||[start,[faceX-.85*sin(angle),faceZ-.85*cos(angle)]]
  const [x,z]=path.at(-1)
  stops.push({x,z,faceX,faceZ,kind,fungus:target.fungus,path})
 }else if(chosen){
  stops.push({kind,...chosen})
 }else if(watch&&(watchSpot=HobbyWatch.spot(w,s,start,layout,terrain.trees,ground,sea))){
  stops.push({kind,...watchSpot})
 }else if(kitchen){
  if(cooking&&!s.heat)return null
  const work=Kitchen.stations(s,i,!cook,start,savor)
  if(!work)return null
  for(const place of work){
   const piece=place.piece
   if(piece){
    const top=Game.furnitureHeight[piece.type]||Math.max(.25,...(piece.blocks||[]).map(b=>(b[1]+Stones.size(b)[1])/4))
    place.boardY=top+.047+Layout.support(s.site,layout,piece)-ground(place.x,place.z)
   }else if(sheltered)Object.assign(place,seat())
   stops.push({kind,...place})
  }
 }else if(meal){
  // Prepared food can go straight to a seat, even after the fire goes out.
  // On a rainy day stay in the shelter unless there's a covered chair.
  const place=refuge?.rain?Trail.chair(s,start,layout,preferred,true)||seat():Trail.dining(s,start,layout,preferred)
  const [x,z]=start
  stops.push({kind,dining:true,...(place||{x,z,faceX:x+sin(homeYaw),faceZ:z+cos(homeYaw),path:[start]})})
 }else if(sheltered){
  stops.push(seat())
 }else if(assembling){
  assembly=FurnitureCare.sequence(w,s,start,layout,target,ground)
  if(!assembly)return null
  for(const stop of assembly.stops)stops.push({kind,...stop})
  homePath=assembly.home
  if(target.packTent)packing=FurnitureCare.pack(w,terrain,s,start,layout,target.packTent,assembly.pending)
 }else if(care){
  const place=FurnitureCare.plan(w,s,start,layout,target,ground)
  if(!place)return null
  stops.push({kind,...place})
 }else if(kind==='grade'||kind==='stairs'){
  stops.push({kind,...Terrace.workSpot(s,kind,i,start,terrain.trees)})
 }else if(processing||cellar&&!cooking&&!relaxing){
  const near=p=>hypot(p.x-start[0],p.z-start[1])
  const board=weaving?layout[Workshop.clothPlace(layout)]:null
  const tables=layout.filter(p=>['work','desk'].includes(Game.furnitureRole(p))).sort((a,b)=>(b===board)-(a===board)||near(a)-near(b))
  const pathTo=Trail.nearby(s,start,[],[])
  for(const table of tables){
   let approach
   // Work along the long edge, clear of the enamel cup on the left.
   if(table.type==='table'||table.type==='longTable'){
    const depth=Layout.catalog[table.type][2]/2+.36
    const edges=[-depth,depth].map(v=>Layout.rotate(.05,v,table.r)).map(([dx,dz])=>({x:table.x+dx,z:table.z+dz}))
    for(const {x,z} of edges.sort((a,b)=>near(a)-near(b))){
     const path=pathTo(start,[x,z])
     if(!path)continue
     const [dx,dz]=Layout.rotate(.05,0,table.r)
     approach={path,x,z,faceX:table.x+dx,faceZ:table.z+dz};break
    }
   }else approach=Trail.approach(s,start,table)
   if(!approach)continue
   const top=table.type==='custom'?max(...table.blocks.map(b=>(b[1]+Stones.size(b)[1])/4)):Game.furnitureHeight[table.type]
   const surface=Layout.support(s.site,layout,table)+top+(table.type==='table'?.028:0),reach=surface-ground(approach.x,approach.z)
   if(reach<.64||reach>1.08)continue
   stops.push({kind,...approach,surface});break
  }
  if(!stops.length){
   const [x,z]=start
   stops.push({kind,x,z,faceX:x+sin(homeYaw),faceZ:z+cos(homeYaw),path:[start]})
  }
 }else if(cooking){
  if(!s.heat)return null
  const hearth=Trail.hearth(s,start)
  if(!hearth)return null
  stops.push({kind,...hearth})
 }else if(kind==='sleep'||kind==='tidy'){
  const supplies=w.stockInfo()
  if(kind==='sleep'){
   const place=Game.restPlace(s,kind,selection,start,supplies)
   const indoors=refuge?.rain&&refuge.cover.type==='shelter'&&(place.bed.type==='shelter'||place.bed.type==='bed'&&!place.bed.detached)
   stops.push(indoors?{...seat(),bed:place.bed}:{kind,...place})
  }
  else stops.push(...TidyStops(s,start,layout,target,supplies,ground,i===1))
 }else if(trip){
  const plan=Trail.plan(s,kind==='bathe'?'fetch':kind,i,start,improved?[]:terrain.trees,sources)
  homePath=plan.home
  for(const p of plan.stops)stops.push(kind==='bathe'?{...p,kind,faceX:p.x+.8*(p.faceX-p.x),faceZ:p.z+.8*(p.faceZ-p.z)}:p)
 }
 else{
  const roles={moment:[['desk','kitchen'],[],['fire'],['RFhammock'],[],[],[],[],[],['fire'],[],[]][i],device:[String(i).split(':')[0]],pack:['desk','kitchen'],drink:['tank','desk'],wash:['wash','tank'],rinse:['wash','tank'],launder:['tank','wash'],pour:['bucket'],kindle:['logs','work'],heat:['fire','heater'],outFire:['fire'],
   cook:['desk','kitchen'],cellar:['desk','kitchen'],rest:[],build:i===6?['shelter']:['work']}
  const tag=p=>Game.furnitureRole(p)||p.type
  const choices=roles[kind]||[],match=p=>choices.includes(tag(p))
  const piece=kind==='farm'?target.plot:layout[target]&&match(layout[target])?layout[target]:choices.map(role=>layout.find(p=>tag(p)===role)).find(Boolean)
  const approach=piece&&Trail.approach(s,start,Layout.absolute(layout,piece))
  const [x,z]=start
  if(approach&&(Game.furnitureHeight[piece.type]&&tag(piece)==='chair'||(kind==='device'||moment)&&DeviceAction.seats[piece.type])){
   approach.seat=piece
   approach.seatHeight=Game.furnitureHeight[piece.type]||DeviceAction.seats[piece.type]
   const [dx,dz]=Layout.rotate(0,1,piece.r)
   approach.faceX=approach.x+dx*.8;approach.faceZ=approach.z+dz*.8
  }
  if(approach&&Game.furnitureHeight[piece.type]&&tag(piece)==='desk'&&['cook','pack'].includes(kind))approach.desk=Game.furnitureHeight[piece.type]-.343+Layout.support(s.site,layout,piece)-ground(approach.x,approach.z)
  stops.push({kind,...(approach||{x,z,faceX:x+.73,faceZ:z+.41,path:[start]})})
  // Switch on the projector or pick a book, then walk to an accessible
  // chair. Both stops belong to one action and share its original rest time.
  if(kind==='device'&&approach&&(i==='projector'||i==='RFbookcase')){
   const from=[approach.x,approach.z],read=i==='RFbookcase'
   const rank=p=>{
    const [x,z]=Layout.rotate(piece.x-p.x,piece.z-p.z,-p.r)
    return hypot(x,z)+(read?0:abs(x)+(z<0?8:0))
   }
   const chair=layout.filter(p=>tag(p)==='chair').sort((a,b)=>rank(a)-rank(b))[0]
   const place=chair&&(Trail.chair(s,from,layout,chair,!!refuge?.rain)||Trail.chair(s,from,layout,chair))
   if(place){
    stops.at(-1).deviceSetup=true
    stops.push({kind,...place,theme:read?'read':'watchtv',device:piece})
    homePath=Trail.nearby(s,from,[],[])([place.x,place.z],start)
   }
  }
  // Washing hands, tools or laundry uses a bucket set down in front of the
  // camper. Beside a tank, sink or wall that bucket would sink into them, so
  // turn to whichever side leaves the bucket on open ground (Dec 30).
  if(approach&&['wash','rinse','launder'].includes(kind))openSide(stops.at(-1))
  // Laundry is then hung on the rope line, or on the shelter roof (Dec 30).
  if(kind==='launder'){
   const from=[stops.at(-1).x,stops.at(-1).z]
   const line=layout.find(p=>p.type==='clothesLine')||layout.find(p=>p.type==='shelter')
   const spot=line&&Trail.approach(s,from,Layout.absolute(layout,line))
   if(spot)stops.push({kind,hanging:line.type==='clothesLine'?'rack':'roof',...spot})
  }
 }
 // Coffee and old, already-resolved cook + eat saves have a second stop.
 if(cook&&meal||brew){
  const made=stops.at(-1),from=[made.x,made.z]
  const dry=refuge?.rain&&Trail.chair(s,from,layout,preferred,true)
  if(refuge?.rain&&!dry){
   stops.push({...seat(),dining:true,path:made.sheltered?[start]:[start,...stops.flatMap(stop=>stop.path.slice(1))].reverse(),
    enterRoof:!made.sheltered&&!fromCabin})
   homePath=[]
  }else{
   const place=dry||Trail.dining(s,from,layout,preferred)||{x:made.x,z:made.z,faceX:made.faceX,faceZ:made.faceZ,path:[from]}
   stops.push({kind,dining:true,...place})
   homePath=Trail.nearby(s,from,[],[])([place.x,place.z],start)
  }
 }
 const segments=[],legs=[],route=[start]
 const mishap=event==='trip'||event==='fall'
 const visitor=event&&!mishap?Encounter(w,s,event,ground):null
 let featured=null
 let time=0
 function add(length,data){
  const leg={...data,from:time,to:time+length}
  time=leg.to;legs.push(leg)
 }
 function walk(path,back,stop,load,detour=false){
  let meters=0,steps=0
  const links=[]
  for(let j=1;j<path.length;j++){
   const [a,b]=path[j-1],[x,z]=path[j],dx=x-a,dz=z-b,len=hypot(dx,dz)
   if(len<.001)continue
   const site=s.site
   const crosses=improved&&site&&s.map!==1&&(a+site.x<Field.channel(s.map,b+site.z))!==(x+site.x<Field.channel(s.map,z+site.z))
   if(!back&&!detour)segments.push({a,b,dx,dz,len})
   // A path edge can span a whole hill. Keep distance, travel time and
   // footfall phase continuous at the crest and at road transitions.
   const n=Math.ceil(len/1.1),length=len/n,yaw=atan2(dx,dz)
   for(let k=0;k<n;k++){
    const x0=a+dx*k/n,z0=b+dz*k/n,xc=x0+dx/(2*n),zc=z0+dz/(2*n)
    const grade=terrain.surface(xc,zc)>sea?Hiking.grade(terrain.surface,xc,zc,yaw):0
    const speed=(detour||crosses?1:improved?1.5:animalTrail?.pace||1)*Hiking.pace(grade),cadence=Hiking.cadence(grade)
    links.push({a:x0,b:z0,dx:dx/n,dz:dz/n,len:length,start:meters,steps,speed,cadence})
    meters+=length;steps+=length*cadence
   }
  }
  const travel=links.reduce((d,part)=>d+part.len/part.speed,0)
  if(meters>.001){
   const duration=travel/1.85+.32
   if(detour)return {mode:'walk',back,stop,load,links,meters,travel,wait:0,from:0,to:duration}
   const special=event&&!featured&&!back
   const wait=special?(event==='fall'?3.1:event==='trip'?1.35:4.6):0
   add(duration+wait,{mode:'walk',back,stop,load,links,meters,travel,wait})
   if(special){
    featured=legs.at(-1)
    featured.start=featured.from+min(duration*.38,1.8)
   }
  }
 }
 let load=''
 const packingTime=packing?.duration||0
 if(packing)add(packingTime,{mode:'packing'})
 const underCover=stops[0]?.sheltered
 const entry=refuge?.progress||0
 if(refuge){
  const enter=underCover||fromCabin,length=enter?refuge.duration-entry:entry
  if(length>.001)add(length,{mode:'refuge',stop:stops[0],leave:!enter,begin:entry})
  refuge.reveal(0)
 }
 // Reach up and spread each piece of washing, a little to each side.
 function HangLaundry(p){
  const ease=v=>{v=max(0,min(1,v));return v*v*(3-2*v)}
  return {pose(u){
   const up=ease(u*6)*ease((1-u)*6),swing=sin(u*PI*6)
   const high=p.hanging==='roof'?1.78:1.62
   return {hat:s.bag.includes(8),focus:.2,look:-.3*up,rightHand:[-.2+.08*swing,high,.34,up],leftHand:[.2+.08*swing,high,.34,up]}
  },dispose(){}}
 }
 function openSide(stop){
  const dx=stop.faceX-stop.x,dz=stop.faceZ-stop.z,n=hypot(dx,dz)||1,ux=dx/n,uz=dz/n
  // Overhead covers and floors do not get in the bucket's way.
  const pieces=layout.map(p=>Layout.absolute(layout,p)).filter(p=>!['tarp','roof','deck'].includes(p.type))
  const edge=Layout.extent?.(s.site)??7
  const free=(bx,bz,m)=>Math.abs(bx)<edge-m&&Math.abs(bz)<edge-m&&pieces.every(p=>{
   const [w,d]=Layout.dimensions(p)
   return Math.abs(bx-p.x)>w/2+m||Math.abs(bz-p.z)>d/2+m
  })
  const bucket=(x,z,cx,cz)=>free(x+cx*.46,z+cz*.46,.26)
  if(bucket(stop.x,stop.z,ux,uz))return
  // First step back a little, still facing the tank or sink, so the bucket
  // sits on the open ground between them and the hands are over the water.
  for(const back of [.35,.5,.65]){
   const x=stop.x-ux*back,z=stop.z-uz*back
   if(!free(x,z,.22)||!bucket(x,z,ux,uz))continue
   stop.x=x;stop.z=z;stop.faceX=x+ux*.8;stop.faceZ=z+uz*.8
   if(stop.path?.length>1)stop.path[stop.path.length-1]=[x,z];else stop.path=[...(stop.path||[]),[x,z]]
   return
  }
  // Otherwise turn to a side, or away, wherever the ground is open.
  for(const [cx,cz] of [[-uz,ux],[uz,-ux],[-ux,-uz]]){
   if(!bucket(stop.x,stop.z,cx,cz))continue
   stop.faceX=stop.x+cx*.8;stop.faceZ=stop.z+cz*.8;return
  }
 }
 function activityFor(p){
  const k=p.kind
  if(cellar)return CellarAction(w,s,p)
  if(p.dining)return CampDining(w,s,p,plates)
  if(spa)return SpaAction.activity(w,p,s)
  if(care)return FurnitureCare.activity(w,p)
  if(unwind||k==='device'&&p.seat&&!['RFtub','footBath'].includes(p.seat.type)){
   const stay=Lounge.activity(w,s,p,k,i)
   if(stay)return p.theme==='watchtv'?DeviceAction.cinema(w,layout,p,stay):stay
  }
  if(k==='moment')return watch?HobbyWatch.activity(w,s,p,watch):CampMoment(i,p,s)
  if(k==='sleep')return CampSleep(w,s,p)
  if(p.sheltered&&!processing&&!p.score)return ShelteredActivity(k,i)
  if(k==='study')return {pose:(u,t)=>Tablet.pose(i,u,t),dispose(){}}
  if(k==='wood')return Logging(w,s,p)
  if(k==='mow')return Mowing.activity(w,p)
  if(k==='device')return DeviceAction(w,p)
  if(p.hanging)return HangLaundry(p)
  if(k==='mine')return GemVein.activity(w,s,p)
  if(k==='roadside')return OldRoadView.activity(w,s,p)
  if(k==='launder')return FieldActivity(w,'rinse',s,p)
  if(k==='pour')return RainBucket.activity()
  return FieldActivity(w,k==='pack'?'cook':k==='pan'?'sand':k,s,p)
 }
 for(const p of stops){
  if(relocating){walk(p.path,false,p,load);continue}
  const {x,z,faceX,faceZ,kind:k}=p
  Object.assign(p,{i,ground,y:ground(x,z)+.012,angle:atan2(faceX-x,faceZ-z),
   faceY:['fish','fetch','bathe'].includes(k)?sea:ground(faceX,faceZ)})
  if(k==='pack')p.packed=true
  if(savor)p.savor=true
  if(meal&&p.dining){p.i=plates[0].id;p.savor=plates[0].slow}
  if(k==='fish'){
   p.casts=casts
   p.catchInfo=lastCast?.fish||catchInfo
  }
  if(attempt&&!(lastCast||attempt).success)p.missed=true
  p.hat=s.bag.includes(8)
  if(p.sheltered)p.y=refuge.height
  if(k==='berry')p.fruitIndex=target?.fruitIndex??target?.fungus?.fruitIndex??WildFruit.pick(s).index
  p.activity=activityFor(p)
  // The quiet hours last; the old short poses are repeated, not slowed.
  const calm=!spa&&!p.score&&!p.deviceSetup&&Relax.is(k,i)?Relax.seconds(k,i)-(p.theme?3:0):0
  if(calm&&p.activity.setTotal)p.activity.duration=calm
  else if(calm&&!(k==='moment'&&i===10))p.activity=Relax.stretch(p.activity,{rest:4.5,moment:14,device:4.5}[k]*(k==='moment'?1:1.7),calm)
  p.activity.pose(0,0)
  walk(p.path,false,p,load)
  if(p.enterRoof)add(refuge.duration,{mode:'refuge',stop:p,begin:0})
  route.push(...p.path.slice(1))
  const cargo=p.missed?'':kind==='mixed'&&load?'mixed':k==='hunt'?'game':Journey.kinds[k][2]
  const duration=calm||(p.dining||spa||care||cellar||k==='mine')?p.activity.duration:p.washing?8:({moment:14,process:i>=3?12:i===2?11:9,study:8.6,roadside:5.2,fish:casts?.length>1?4.6*casts.length:6.4,hunt:5.4,wood:14,stone:3.4,sand:6.8,fetch:3.6,bathe:12,wash:6,launder:p.hanging?5:7,sleep:50})[k]
  const buildingTime=k==='grade'||k==='stairs'?min(24,5+Terrace.quote(s,k,i).minutes*.075):0
  const deviceDish=k==='device'&&String(i).includes(':')?Number(i.split(':')[1]):null
  const deviceTime=deviceDish!==null?14*Kitchen.skill(s,deviceDish).pace:
   k==='device'&&(i==='iceShaver'||i==='nutMill')?10*Kitchen.skill(s,i).pace:0
  const span=p.deviceSetup?3:k==='mow'?3.6:p.score?p.activity.duration:duration||deviceTime||buildingTime||4.5
  p.activity.setTotal?.(span)
  add(span,{mode:'work',stop:p,load,cargo})
  load=cargo
 }
 let treasure,findSpot
 if(found&&!relocating){
  const p=stops.at(-1)
  Salvage.draw(w,found)
  treasure=w.flush('recoveredItem')
  treasure.visible=false
  const a=p.angle-1.7,[,width=.18,depth=.18]=Salvage.catalog[found]||[]
  // The near edge should be within reach, including for a wide find.
  const reach=.64+depth*.5,x=p.x+reach*sin(a),z=p.z+reach*cos(a)
  findSpot={x,y:ground(x,z),z,grip:min(.24,width*.44),lift:min(.73,.51/max(width,depth))}
  treasure.position.set(x,findSpot.y,z)
  treasure.rotation.y=a+PI
  add(3.45,{mode:'find',stop:p,load})
 }
 if(!relocating){
  walk(homePath||route.reverse(),true,stops.at(-1),load)
  if(snack)add(6.5,{mode:'eat',load})
 }
 add(.85,{mode:'arrive',load})
 if(refuge?.rain&&!underCover&&!fromCabin&&(!(meal||brew)||stops.at(-1).seat))add(refuge.duration,{mode:'refuge',stop:stops.at(-1),begin:0})
 // Leave room for arms, a bundle of logs and the resource being gathered.
 function workArea(p,x,z){
  if(relocating)return hypot(x-p.x,z-p.z)<1.55
  const dx=x-p.x,dz=z-p.z
  if(p.kind!=='wood')return hypot(x-p.faceX,z-p.faceZ)<1.55
  const a=dx*cos(p.angle)-dz*sin(p.angle),b=dx*sin(p.angle)+dz*cos(p.angle)
  return a>-1.8&&a<7&&b>-1.4&&b<3
 }
 // A tapped food patch already exists in the scene. Keep it until the hand reaches it.
 if(trip&&!target?.fungus)terrain.setTrail((x,z)=>stops.some(p=>workArea(p,x,z))||
  segments.some(({a,b,dx,dz,len})=>{
   const f=clamp(((x-a)*dx+(z-b)*dz)/(len*len))
   return (x-a-f*dx)**2+(z-b-f*dz)**2<.68**2
  }))
 const speedAt=(leg,t)=>{
  const d=leg.to-leg.from-leg.wait,r=min(.32,d/2),v=leg.travel/(d-r)
  const t0=t-leg.from-(leg.wait?min(leg.wait,max(0,t-leg.start)):0)
  let remaining=t0<r?v*t0*t0/(2*r):t0>d-r?leg.travel-v*(d-t0)**2/(2*r):v*(t0-r/2)
  for(const l of leg.links){
   if(remaining<=l.len/l.speed)return l.start+remaining*l.speed
   remaining-=l.len/l.speed
  }
  return leg.meters
 }
 function sample(leg,d){
  const p=leg.links.find(l=>l.start+l.len>=d)||leg.links.at(-1)
  const u=clamp((d-p.start)/p.len)
  return [p.a+p.dx*u,p.b+p.dz*u,p.steps+u*p.len*p.cadence]
 }
 const boat=s.bag.includes(9)&&trip?RiverBoat(w):null
 let prev=0,yaw=homeYaw,sight=homeYaw
 const baseFov=cam.fov,view=w.orbit()
 const eyes=moment&&!foodView?Memories.firstPerson():view.first
 const stage={inWorld:true,orbit:true,cooking,moment,duration:time,rate:1,dirty:true,frame,dispose,canHike:trip,first:eyes,throughEyes:eyes,savoring:false}
 if(care)stage.maintenance=legs.find(l=>l.mode==='work')
 if(weaving&&w.geo.unfinishedCloth){stage.weaving=true;w.geo.unfinishedCloth.visible=false}
 if(assembling)stage.assembly=legs.filter(l=>l.mode==='work')
 let close=0,zoomTime=0,serving
 if(foodView){
  stage.stations=legs.filter(l=>l.mode==='work'&&l.stop.score)
  stage.preparation=stage.stations[0]
  stage.lastPrep=stage.stations.at(-1)
  stage.mealView=false
  stage.diningActive=stage.prepActive=false
 }
 if(meal){
  stage.dining=legs.find(l=>l.mode==='work'&&l.stop.dining)
  stage.meal=stage.dining.stop.activity
 }
 if(cook){
  // The pan uses the recipe's actual food model during plating. Keep it
  // out of the camper's hands until a later eat reservation.
  if(!meal){
   serving=CampMeal(w,s,{i})
   serving.pose(0,0)
  }
  stage.stations.at(-1).stop.activity.prepare(serving||stage.meal)
 }
 const wayside=trip?Wayside(w,terrain,s,stage,ground,walk,relocating,target?.tree?.key||target?.fungus?.key):null
 const sleepLeg=kind==='sleep'&&legs.find(l=>l.mode==='work')
 const angling=casts&&legs.find(l=>l.mode==='work')
 const reelAt=angling&&angling.to-(angling.to-angling.from)*.45/casts.length
 const washLeg=(kind==='wash'||kind==='bathe')&&legs.find(l=>l.mode==='work')
 // Swimwear while bathing (user's ask, Dec 30): the river or pond, the
 // sauna, the cold bath, resting outside after them, the drum bath and the
 // found bathtub. The
 // camper changes on reaching the first bath and back before walking home.
 const works=legs.filter(l=>l.mode==='work')
 if(cellar&&Cellar.tasting(i))stage.cellarSeat=works.at(-1).stop
 // The share of the quiet time already spent, and getting up early.
 const quiet=Relax.is(kind,i)&&works.length?works.reduce((n,l)=>n+l.to-l.from,0):0
 if(quiet){
  stage.rested=0
  if(spa&&i===4)stage.soak={start:works[0].from,limit:works[0].to-5.25,extra:0,leaving:false}
  stage.getUp=clock=>{stage.skipCues=true;return max(clock,works.at(-1).to-(kind==='spa'?(i===4?5:3.2):1.7))}
 }
 let effort
 Object.assign(stage,{walkProgress:0,workProgress:0,resting:false,setEffort(schedule){
  // A detour is timed on top of this route, including any breaks already
  // taken. Keep the original legs and pickup times intact for restoration.
  const dry=(x,z)=>ground(x,z)>sea+.06&&
   abs(terrain.surface(x+.24,z)-terrain.surface(x-.24,z))<.17&&
   abs(terrain.surface(x,z+.24)-terrain.surface(x,z-.24))<.17
  stage.duration-=effort?.extra||0
  effort=WalkBreaks.plan(legs,schedule,speedAt,sample,dry)
  stage.duration+=effort.extra
 }})
 const tub=kind==='device'&&String(i).split(':')[0]==='RFtub'
 const swimFrom=(kind==='bathe'||kind==='spa'&&i!==5||tub)&&works.length?works[0].from:Infinity,swimTo=works.at(-1)?.to??0
 let swimming=false
 const swimwear=on=>{
  if(on===swimming||typeof Wardrobe==='undefined')return
  swimming=on;actor.outfit({...Wardrobe.load(),swim:on})
 }
 stage.sleeping=!!sleepLeg
 const trailing=stops[0],first=legs.find(l=>l.mode==='walk')
 const initial=first&&!first.back?atan2(first.links[0].dx,first.links[0].dz):trailing.angle
 const loggingLabel=u=>u<.30?(s.bag.includes(3)?'手斧で伐採':'割れ石で伐採'):u<.48?'幹が倒れる':u<.90?'丸太を切り分ける':'木材を束ねる'
 // Match the hand lifting the object, the last scoop or the tied logs.
 const pickupAt={wood:.9,stone:.57,drift:.57,bamboo:.86,sand:.75,berry:.57,roots:.57,forage:.57,worms:.57,farm:5/6}
 function frame(clock){
  stage.savoring=false
  const track=wayside?.frame(clock),routeTime=track?.main??clock,detour=track?.leg
  const step=effort?.frame(routeTime),main=step?.main??routeTime
  if(step){
   stage.walkProgress=step.walkProgress
   stage.workProgress=step.workProgress
   stage.resting=!detour&&step.phase!=null
  }
  swimwear(main>=swimFrom&&main<swimTo)
  if(quiet)stage.rested=works.reduce((n,l)=>n+max(0,min(l.to,main)-l.from),0)/quiet
  if(stage.soak)stage.rested=clamp((main-stage.soak.start)/(stage.soak.limit-stage.soak.start))
  const t=detour?track.t:main
  const leg=detour||legs.find(l=>main<l.to)||legs.at(-1),{mode,back,stop:p,meters}=leg
  stage.inHotBath=mode==='work'&&(tub||spa&&(p.n===4||p.n===0))&&t-leg.from>2&&leg.to-t>2
  const dt=max(0,clock-prev),local=t-leg.from,remain=max(0,leg.to-t)
  stage.routeProgress=clamp(routeTime/(time+(effort?.extra||0)))
  if(stage.onCatch&&angling&&main>=reelAt){
   stage.onCatch()
   stage.onCatch=null
  }
  // The walk to bed always takes place at night, even at a large campsite.
  const day=sleepLeg?((main-sleepLeg.from)/(sleepLeg.to-sleepLeg.from)-.12)/.79:stage.routeProgress
  stage.turnProgress=(stage.turnDelta||0)*ease(day)
  prev=clock
  if(packing){
   if(mode==='packing')return packing.frame(main,stage.skipCues)
   packing.dispose();packing=null
  }
  const u=clamp(local/(leg.to-leg.from))
  if(foodView){
   stage.diningActive=leg===stage.dining&&u>0&&u<1
   stage.prepActive=!!stage.preparation&&main>=stage.preparation.from&&main<stage.lastPrep.to
   if(!stage.diningActive&&!stage.prepActive)stage.mealView=false
  }
  // Only the live crossing of a gesture makes sound. Restored or settled
  // reservations may jump across both gestures without playing either one.
  const live=dt>0&&dt<=.55&&!stage.skipCues&&!document.hidden&&!Tempo.paused
  if(mode==='work'&&!detour&&stage.onPickup&&!leg.picked&&u>=pickupAt[p.kind]){
   leg.picked=true
   if(live)stage.onPickup(p.kind)
  }
  if((mode==='eat'||leg===sleepLeg)&&live&&typeof CampAudio!=='undefined'){
   const crossed=v=>u>=v&&(local-dt)<v*(leg.to-leg.from)
   if(mode==='eat'){
    if(crossed(.16)||crossed(.66))CampAudio.cue('bite',.68)
   }else if(crossed(.077)||crossed(.885))CampAudio.cue('rustle',.72)
  }
  // Move immediately while the camera leaves the camp overview.
  const blend=mode==='arrive'?ease(1-u):ease(clock/.78)
  const landing=relocating&&mode==='arrive'
  let [x,z]=start,label='出発の準備',face=initial
  let weight=leg.load,pose={hat:s.bag.includes(8)}
  stage.rate=1
  if(treasure)treasure.visible=mode==='find'
  for(const action of legs)if(action.mode==='work'&&main>=action.to&&!action.done){
   action.stop.activity.pose(1,action.to);action.done=true
  }
  const progress=leg===featured?clamp((t-leg.start)/leg.wait):0
  const reacting=progress>0&&progress<1
  let direction=0
  if(mode==='walk'){
   const d=detour?speedAt(leg,t):step?.distance??speedAt(leg,t),left=max(0,meters-d)
   ;[x,z,pose.step]=sample(leg,d)
   const [a,b]=sample(leg,d-.55),[c,e]=sample(leg,d+.55)
   face=atan2(c-a,e-b)
   direction=face
   const edge=min(d,left)
   // Keep long walks at the selected game speed so the trail can be observed.
   pose.walk=ease(edge/.21)*(detour?1:step?.motion??1)
   pose.look=.115*sin(t*1.37)
   if(!back&&(!relocating||detour))face=turn(face,p.angle,ease(1-left/.74))
   const where=relocating?target.title+'へ':back?'基地へ戻る':sources[p.kind]?({wood:'木のそばへ',stone:'自然石へ',bamboo:Game.countries[s.map].material+'のそばへ'})[p.kind]:trip?({worms:'湿った土',forage:Game.foods[i],drift:'水辺',roadside:'古い道路',mine:'洞窟',pan:'川の浅瀬',sand:'基地のまわり',wood:'林',stone:'岩場',bamboo:Game.countries[s.map].grove,berry:Game.maps[s.map][4][0],roots:Game.maps[s.map][4][1],hunt:'狩り場',fish:'釣り場',fetch:i?'池':'川',bathe:i?'池':'川'})[p.kind]+'へ':'移動中'
   const destination=spa&&!back?p.where+'へ':detour?(back?'元の道へ戻る':'寄り道 ・ '+(p.timber?p.name:p.fungus.name)+'へ'):p.fungus?(back?'元の場所へ戻る':p.fungus.name+'へ'):where
   label=destination+'　'+Math.ceil(left)+' m'+(detour?'':improved?' ・ 整備道':animalTrail?.pace>1?' ・ 獣道':'')
   if(care)label=(back?'作業を終えて戻る':assembling?p.label+'のそばへ':'家具のそばへ')+'　'+Math.ceil(left)+' m'
   if(kind==='tidy'&&!back){
    label=(p.storing?'ゴミ袋を運ぶ':p.washing?'洗い場に運ぶ':'食べ残しのそばへ')+'　'+Math.ceil(left)+' m'
    if(p.storing||p.washing||p.collected)p.activity.carry(pose,t)
   }
   if(reacting){
    stage.rate=1
    label=Game.incidentName(s,event)
    const v=progress,blend=ease(v/.13)*ease((1-v)/.17)
    pose.walk*=1-blend
    if(mishap){
     const fall=event==='fall'
     const drop=ease(v/.24)*ease((1-v)/.43)
     const brace=ease(v/.19)*ease((1-v)/.37)
     pose.lean=drop*(fall?1.18:.58)
     pose.focus=.3*drop
     pose.bendDown=drop*(fall?1:.34)
     pose.leftHand=[fall?.29:.46,fall?.17:1.11,fall?.58:.32,brace]
     pose.rightHand=[fall?-.27:-.5,fall?.15:1.06,fall?.61:.43,brace]
    }else{
     pose.look=0
     pose.focus=(event==='rabbit'?.36:.05)*blend
     if(event==='camper')pose.rightHand=[-.48+.075*sin(v*32),1.62,.18,ease((v-.19)/.12)*ease((.81-v)/.14)]
    }
   }
  }else if(detour){
   x=p.x;z=p.z;face=p.angle
   pose=p.activity.pose(u,clock)
   label=p.receipt||(p.timber?loggingLabel(u):p.fungus.name+'を採る')
   if(p.timber&&u>.95)weight='wood'
  }else if(mode==='work'&&casts){
   x=p.x;z=p.z;face=p.angle
   const cursor=u*casts.length,index=min(casts.length-1,Math.floor(cursor)),progress=cursor-index
   pose=p.activity.pose(progress,t,index)
   if(casts[index].success&&progress>.95)weight=leg.cargo
   label=fishingLabel(index,progress)
  }else if(mode==='work'){
   x=p.x;z=p.z;face=p.angle
   pose=care?p.activity.pose(u,t,dt>0&&dt<=.55&&!stage.skipCues):spa?p.activity.pose(u,t,stage.first,stage.soak?.extra):p.activity.pose(u,t)
   if(u>(p.kind==='wood'?.95:.86))weight=leg.cargo
   label=kind==='berry'?WildFruit.catalog[p.fruitIndex].name+'を摘む':kind==='farm'?({till:'畑を耕す',sow:'植えつけ',water:'水やり',harvest:'収穫する'}[i.split(':')[0]]):kind==='forage'?Game.foods[i]+([9,17].includes(i)?'を掘る':'を採る'):watch||kind==='mine'?pose.task:kind==='moment'?Memories.jobs(s)[i].name:kind==='device'?Appliances.name(i):Journey.kinds[p.kind][1]
   if(kind==='bathe')label=u<.25?'顔を洗う':u<.5?'左腕を洗う':u<.75?'右腕を洗う':'顔をすすぐ'
   if(kind==='study'){label=Skills.label(i)+'の勉強　＋'+Skills.studyXP+' XP'}
   if(processing||care||cellar)label=pose.task
   if(kind==='mow')label+='　'+p.number+' / '+p.total
   if(assembling)label=p.number+'/'+p.total+'　'+p.label+' ・ '+pose.task
   if(p.score){
    label=pose.task
    if(p.sheltered)pose.seated=1
   }else if(meal){
    const key=plates[stage.meal.index??0].key
    const dish=Game.mealName(key??stage.meal.id),drink=stage.meal.plate.juice
    label=dish+(drink?'を飲む':'を食べる')
    if(stage.meal.savor){
     stage.savoring=!!pose.savoring
     if(stage.savoring)label='ひと口を味わう'
     else if(pose.aroma>0)label='香りを楽しむ'
    }
   }
   if(kind==='boil'&&u>.55)label=u>.9?'お湯が沸いた':'煮沸中'
   if(kind==='launder')label=p.hanging?(p.hanging==='rack'?'物干しに干す':'シェルターの屋根に干す'):u<.6?'洗濯物をもみ洗い':'すすいで絞る'
   if(kind==='tidy')label=p.washing?(u<.23?'洗い桶に水を注ぐ':u<.74?'食器を洗う':'すすいで水を切る'):p.storing?(u<.65?'保管箱にしまう':'ふたを閉める'):(u<.44?'食べ残しを集める':u<.74?'ゴミ袋の口をしばる':'ゴミ袋を持ち上げる')
   if(p.fungus&&kind!=='forage')label=p.fungus.name+'で採集'
   if(p.missed&&u>.6)label=attempt.message
   if(p.kind==='fish'&&u>.55&&catchInfo)label=fishLabel(catchInfo)
   if(p.kind==='wood'){
    label=loggingLabel(u)
   }
  }else if(mode==='find'){
   // Notice it out of the corner of the eye, turn, then take its weight.
   // Consume both cues on a seek without replaying missed sounds.
   if(!leg.noticed){
    leg.noticed=true
    stage.clearPickup?.()
    if(live&&local<=dt&&typeof CampAudio!=='undefined')CampAudio.cue('rustle',.73)
   }
   if(!leg.lifted&&u>=.66){
    leg.lifted=true
    if(live&&local-dt<.66*(leg.to-leg.from)&&typeof CampAudio!=='undefined')CampAudio.cue('find')
   }
   const pivot=ease((u-.045)/.23),reach=ease((u-.24)/.34),lift=ease((u-.66)/.31)
   const bend=reach*(1-lift),hold=reach*ease((1-u)/.065)
   x=p.x;z=p.z;face=p.angle-1.7*pivot
   pose.look=-.68*ease(u/.09)*(1-pivot)
   pose.focus=.34+.19*bend-.13*lift;pose.bendDown=.85*bend;pose.lean=.59*bend
   const {grip}=findSpot,up=lift*findSpot.lift
   pose.leftHand=[grip,.33+up,.64-.16*lift,hold];pose.rightHand=[-grip,.33+up,.64-.16*lift,hold]
   label='発見！ '+Salvage.names[found]
   treasure.position.set(findSpot.x-.16*lift*sin(face),findSpot.y+up,findSpot.z-.16*lift*cos(face))
  }else if(mode==='eat'){
   const v=u<.5?u*2:2*u-1
   const hold=ease(u*9)*ease((1-u)*8),take=ease((v-.08)/.24)*ease((.69-v)/.24)
   const chew=ease((v-.41)/.1)*ease((1-v)/.19)
   face=homeYaw
   pose.tool=u<.82?'snack'+snack.i:''
   pose.focus=.26*take+.036*chew*sin(t*10)
   pose.mouth=.88*ease((v-.24)/.09)*ease((.46-v)/.09)+.13*chew*(.5+.5*sin(t*11))
   pose.rightHand=[-.21+.18*take,1.09+.32*take,.31-.09*take,hold]
   pose.atMouth=mouth=>{
    const hand=pose.rightHand
    hand[0]+=(-.018-hand[0])*take
    hand[1]+=(mouth.y-(snack.i===0?.114:.172)-hand[1])*take
    hand[2]+=(mouth.z+.044-hand[2])*take
   }
   pose.look=-.09*take+.13*chew
   label=Game.rations[snack.i][0]+'を食べる　＋'+snack.gain
  }else if(mode==='arrive'){
   face=turn(yaw,homeYaw,ease(u))
   if(u>.48)weight=''
   if(landing){
    x=trailing.x;z=trailing.z
    label=target.title+'に到着'
   }else{
    pose.bendDown=trip?.4*sin(PI*u)**2:0
    label=target?.fungus?'採集完了':trip?'基地に到着':'完了'
    if(casts)label+='　'+casts.length+'投 ・ '+total
    if(kind==='tidy')label='片付け完了'
    if(processing)label=Game.processes[i].key==='cloth'?Game.weaveReport(s):Game.processes[i].name+'が完成'
    if(care)label=assembling?(target.pieces?.some(p=>p.joinery)?'今日の組み立て完了 ・ 続きは明日':'組み立て完了'):trailing.rebuild?'作り直し完了':'手入れ完了'
    if(meal)label='ごちそうさま'
    else if(cook)label=Game.recipes[i][0]+'が完成'
   }
  }else if(!trip)label=Journey.kinds[kind][0]
  pose.load=weight
  if(weight===kind&&(kind==='wood'||kind==='stone')&&!local&&!detour)pose.haulMode=i
  if(!detour&&kind==='fetch'&&(back||mode==='arrive'&&u<.5)){
   pose.tool='bucket';pose.rightHand=[-.372,.728+.027*sin(t*6),.161]
  }
  terrain.follow(x,z)
  let y=ground(x,z)+.012
  if(mode==='work'&&p.seat&&!pose.spa){
   const sit=p.dining||cellar?pose.bendDown:ease(u/.155)*ease((1-u)/.155)
   const [dx,dz]=Layout.rotate(0,.18+(p.inset||0),p.seat.r)
   x+=(p.seat.x+dx-x)*sit;z+=(p.seat.z+dz-z)*sit
   y+=(Layout.support(s.site,layout,p.seat)+(p.seatHeight?p.seatHeight-.34:.147)-y)*sit
   pose.bendDown=sit
   // Hinge over the feet while lowering onto the seat or rising from it.
   const hinge=4*sit*(1-sit)
   pose.lean=(pose.lean||0)+.24*hinge
   pose.reachForward=(pose.reachForward||0)+.054*hinge
   if(p.seatHeight){
    pose.chair=sit
    pose.seatFloor=max(-.16,min(.1,.352-p.seatHeight))*sit
   }
  }
  if(mode==='work'&&p.kind==='wood'){
   const {offsetX:a=0,offsetY:b=0,offsetZ:c=0}=pose
   x+=a*cos(p.angle)+c*sin(p.angle);z+=c*cos(p.angle)-a*sin(p.angle)
   y+=b
   face=p.angle+(pose.yaw||0)
  }
  if(pose.spa){
   ;({x,y,z,face,label}=pose.spa)
  }else if(mode==='refuge'){
   const q=refuge.sample(leg.begin+(leg.leave?-local:local),t,leg.leave)
   x=q.x;y=q.y;z=q.z;face=q.yaw;pose=q.pose
   label=refuge.name+(leg.leave?'を出る':'で雨宿り')
  }else if(pose.slumber){
   if(underCover)refuge.reveal(1)
   const sleep=pose.slumber
   x=sleep.x;y=sleep.y;z=sleep.z;face=sleep.yaw
   label=sleep.label
  }else if(underCover||mode==='work'&&p.dining&&p.sheltered||mode==='arrive'&&(fromCabin||(meal||brew)&&refuge?.rain&&!stops.at(-1).seat)){
   const q=refuge.sample(refuge.duration,t)
   x=q.x;y=q.y;z=q.z;face=q.yaw
   if(mode==='arrive')pose=q.pose
   if(mode==='arrive'&&meal)label='ごちそうさま'
   if(mode==='arrive'&&sleepLeg)label='朝を迎えた'
   if(mode==='eat'){
    pose.seated=1
    pose.rightHand[1]-=.786;pose.rightHand[2]-=.175
   }
  }else if(sleepLeg){
   label=mode==='arrive'?'朝を迎えた':back?'寝床を離れる':p.activity.destination
  }
  const depth=sea-y
  yaw=pose.slumber||mode==='work'&&p.kind==='wood'?face:turn(yaw,face,1-Math.exp(-dt*9))
  if(pose.work){
   // Align the working frame to the bench before contact. The stance
   // then stays fixed while the hips and shoulders move independently.
   yaw=turn(yaw,face,ease(pose.work))
   pose.footing=(a,b)=>max(-.09,min(.09,ground(x+cos(yaw)*a+sin(yaw)*b,z-sin(yaw)*a+cos(yaw)*b)+.012-y))
  }
  const afloat=boat&&mode==='walk'&&s.map!==1&&depth>0?ease(depth/.24):0
  wayside?.offer(clock,mode==='walk'&&!stage.resting&&!reacting&&!afloat&&y>sea,x,z,weight)
  if(boat){
   const rowing=boat.sail(x,sea,z,yaw,t,afloat)
   if(afloat){
    y=sea+.04;pose={...pose,walk:0,...rowing}
    label='ボートで渡る　'+label.split('　').at(-1)
   }
  }
  if(back&&!detour&&casts)label+='　'+total
  const gaze=visitor?.frame(x,z,direction,afloat?0:progress)
  stage.sighting=gaze!=null&&(event==='rabbit'||event==='deer')?event:null
  if(gaze!=null){
   const amount=ease(progress/.22)*ease((1-progress)/.23)
   pose.look=max(-.87,min(.87,atan2(sin(gaze-yaw),cos(gaze-yaw))))*amount
  }
  if(mode==='walk'&&!reacting&&!afloat&&y>sea&&abs(y-terrain.surface(x,z))<.16){
   Hiking.fit(pose,terrain.surface,x,z,yaw,s)
  }
  if(kitchen)for(const station of stage.stations){
   const carrying=station.stop===p&&p.firstStep>0&&!back&&mode==='walk'
   station.stop.activity.carry(carrying?pose:null,t)
   if(carrying)label=KitchenLabel('carry','下ごしらえした食材を運ぶ')
  }
  if(p?.dining&&!back&&(!meal||main<stage.dining.from)&&(mode==='walk'||mode==='refuge')){
   p.activity.carry(pose,t)
   label=brew?'コーヒーを味わう':'食事を運ぶ　'+(p.sheltered?refuge.name+'へ':p.seat?'席へ':'テーブルへ')
  }
  // The serving in the camper's hands is no longer on the table. Leave
  // later courses in place until the corresponding plate is picked up.
  if(tableware)for(let j=0;j<tableware.length;j++){
   if(tableware[j])tableware[j].visible=j>(stage.meal.index??0)
  }
  if(stage.resting){
   WalkBreaks.breathe(pose,step.phase,mode==='walk')
   label='ひと休み'
  }
  if(stage.keepsake&&(kind==='moment'||kind==='device'||spa)&&leg===works.at(-1)){
   // Save the quiet beat for the last stop of a sauna circuit. Keep the
   // camper looking at the view while watching the stars or sketching.
   const elapsed=local-.39*(leg.to-leg.from)
   stage.savoring=elapsed>=0&&elapsed<4
   const joy=ease(elapsed/.81)*ease((4-elapsed)/.94)
   pose.bliss=joy
   if(spa||kind==='moment'&&![1,2,8,10].includes(i)){
    pose.eyesClosed=ease((elapsed-.47)/.29)*ease((2.44-elapsed)/.42)
    pose.focus=(pose.focus||0)-.108*joy+.038*joy*sin(4*elapsed)
   }
  }
  actor.shade.visible=!afloat
  root.position.set(x,y,z)
  w.refuge.updateRoof(x,z)
  root.rotation.set(pose.slumber?.slope||0,yaw,0)
  if(mode==="walk"&&!reacting&&!afloat)pose.groundAt=ground
  actor.pose(clock,pose)
  // Keep the player-controlled orbit. A close-up uses a temporary radius,
  // leaving manual zoom and rotation intact when it blends back to camp.
  const {az,el,d}=w.orbit(),free=terrain.active
  const delta=hypot(x-start[0],z-start[1])
  const dining=meal?ease((main-max(0,stage.dining.from-.35))/1.96)*ease((stage.dining.to-main)/1.85):0
  // Frame one continuous recipe, including the walk between the chopping
  // board and the fire. Only zoom out once the last plate is finished.
  const prepLeft=stage.prepActive?stage.lastPrep.to-main:0
  const prep=stage.prepActive?ease((main-stage.preparation.from)/1.23)*ease(prepLeft/1.23):0
  let prepFocus,prepYaw
  if(stage.prepActive){
   if(mode==='work'&&p.score){
    prepFocus=p.activity.focus;prepYaw=p.angle
   }else{
    const j=stage.stations.findIndex(l=>l.from>main)
    const a=stage.stations[j-1],b=stage.stations[j]
    const f=ease((main-a.to)/max(.001,b.from-a.to))
    const offset=({stop:q})=>q.activity.focus.clone().sub(V(q.x,q.y,q.z))
    const tray=V(0,1.03,0)
    prepFocus=V(x,y,z).add(offset(a).lerp(offset(b),f).lerp(tray,sin(PI*f)))
    prepYaw=turn(a.stop.angle,b.stop.angle,f)
   }
  }
  // Start approaching on the last few paces to the bank. For hand washing
  // at camp, stay in the original orbit at the first and last frame.
  const washing=washLeg?ease((main-max(0,washLeg.from-1.55))/2.1)*
   ease((min(time-.85,washLeg.to+1.55)-main)/2.1):0
  const cleaning=kind==='tidy'||care||!!watch
  const follow=foodView?max(prep,dining):spa||processing||cleaning||cellar?ease((main-packingTime)/1.35)*ease((time-main-.85)/1.35):trip?(free?1:ease((delta-d*.12)/max(1,d*.31))):0
  const eye=origin.clone()
  if(prep)eye.lerp(V(x,y+1.24-.35*(pose.bendDown||0)-.66*(pose.seated||0),z).lerp(prepFocus,.61),prep)
  else if(meal)eye.lerp(V(x,y+1.21-.447*(pose.bendDown||0)-.786*(pose.seated||0),z),follow)
  else if(cellar){
   const reach=p?.hearth?.53:.29
   eye.lerp(V(x+reach*sin(yaw),y+(p?.hearth?.98:1.13)-.40*(pose.bendDown||0)-.786*(pose.seated||0),z+reach*cos(yaw)),follow)
  }
  else if(care)eye.lerp(V(x+.21*sin(yaw),y+.91-.21*(pose.bendDown||0),z+.21*cos(yaw)),follow)
  else if(watch)eye.lerp(V(x+.3*sin(yaw),y+1.02-.2*(pose.bendDown||0),z+.3*cos(yaw)),follow)
  else if(cleaning)eye.lerp(V(x,y+.88,z),follow)
  else if(processing)eye.lerp(V(x,y+1.04-.67*(pose.seated||0),z),follow)
  else if(spa)eye.lerp(V(x,y+1.04-.22*(pose.bendDown||pose.seated||0)-.5*(pose.spa?.lie||0),z),follow)
  else if(trip)eye.lerp(free?V(x,y+1.08,z):V(x,y+1.22,z),follow)
  // Digging for a gem: come close enough to see it peek out of the rock.
  const digging=kind==='mine'&&mode==='work'&&!stage.first?ease(local/1.6)*ease(remain/1.3):0
  if(digging)eye.lerp(V(x+.5*sin(yaw),y+.78,z+.5*cos(yaw)),digging)
  if(washing)eye.lerp(V(x+.26*sin(yaw),y+.65-.28*(pose.seated||0),z+.26*cos(yaw)),washing)
  if(landing)eye.lerp(arrivalView,1-blend)
  stage.throughEyes=stage.first
  stage.viewMoving=false
  if(moment){
   moment.hideHead(stage.first)
   sight=turn(sight,yaw,1-Math.exp(-dt*6))
  }
  if(stage.first&&moment){
   const blend=mode==='work'?ease(local/1.3)*ease(remain/1.3):0
   // The lounger pivots around the hips. Follow the head down to the
   // pillow while keeping the same pan and tilt controls.
   const recline=pose.spa?.lie||0
   moment.look(cam,x-.58*recline*sin(sight),y-.8*recline,z-.58*recline*cos(sight),sight,pose,blend)
  }else if(stage.first){
   // Eye-level is an explicit choice and stays active while working.
   sight=turn(sight,yaw,1-Math.exp(-dt*6))
   const theta=free?az+PI:sight+az-view.az
   const pitch=free?-el:max(-.95,min(.85,.19-el+.34*Math.atan(pose.hike?.grade||0)))
   const dip=mode==='work'?.33*ease(local/.38)*ease(remain/.35):0
   cam.position.set(x,y+(afloat?1.16:1.59)-(pose.bendDown||0)*.56+.016*sin(pose.step*2||0),z)
   cam.lookAt(cam.position.x+sin(theta),cam.position.y+Math.tan(pitch-dip),cam.position.z+cos(theta))
  }else{
   // At the far edge of the plot the ordinary camp radius can be behind
   // dense foliage. Ease in with the walk and keep manual orbit and zoom.
   let radius=meal?d+(max(2.15,d*(cam.aspect<.8?.164:.213))-d)*dining:
    processing||cleaning?d+(max(2.35,d*.24)-d)*follow:spa?d+(max(3.15,d*.35)-d)*follow:d
   if(prep){
    const framing=1.91*max(1,.665/cam.aspect)*max(.8,min(1.3,Math.sqrt(d/view.d)))
    radius*=min(1,framing/d)**prep
   }else if(care||cellar||watch){
    const framing=(watch?3.15:2.25)*max(1,(cellar&&p?.hearth?.66:.58)/cam.aspect)*max(.84,min(1.2,Math.sqrt(d/view.d)))
    radius=d*min(1,framing/d)**follow
   }else if(washing){
    // A geometric blend keeps the apparent change in size gradual, even
    // from a wide portrait overview. Preserve rotation and manual zoom.
    const framing=2.14*max(1,.55/cam.aspect)*max(.84,min(1.2,Math.sqrt(d/view.d)))
    radius*=min(1,framing/radius)**washing
   }
   if(digging)radius*=min(1,4*max(1,.58/cam.aspect)*max(.84,min(1.2,Math.sqrt(d/view.d)))/radius)**digging
   if(ZoomLock.fixed)radius=d
   const pos=V(cos(el)*sin(az),sin(el),cos(el)*cos(az)).multiplyScalar(radius).add(eye)
   // Shift the entire view up when an uphill camera would enter the ground.
   let lift=0
   if(follow>0||washing>0)for(let j=1;j<=8;j++){
    const u=j/8,px=eye.x+(pos.x-eye.x)*u,pz=eye.z+(pos.z-eye.z)*u
    lift=max(lift,ground(px,pz)+.27-(eye.y+(pos.y-eye.y)*u))
   }
   lift*=max(follow,washing)
   eye.y+=lift;pos.y+=lift
   if(w.cameraGuard){
    w.cameraGuard.correct(eye,pos,undefined,ZoomLock.fixed)
    stage.viewMoving=w.cameraGuard.moving
   }
   // Keep the lens out of the camper's head: zoomed in or swung round close
   // behind them, the camera could slice through the hair and face (Dec 30).
   if(!stage.throughEyes){
    const head=V(x,y+1.45-.5*(pose.bendDown||0)-.45*(pose.seated||0),z),gap=pos.distanceTo(head)
    if(gap<.85)pos.sub(head).setLength(.85).add(head)
   }
   cam.position.copy(pos);cam.lookAt(eye)
  }
  let fov=stage.throughEyes&&!free?70:baseFov
  if(foodView){
   // The camera runs on real time so the plate can be inspected while paused.
   const now=performance.now(),goal=stage.mealView?1:0
   const tick=min(.12,max(0,(now-zoomTime)/1000))/.52
   zoomTime=now
   close=stage.diningActive||stage.prepActive?close+max(-tick,min(tick,goal-close)):0
   stage.viewMoving=stage.viewMoving||close!==goal
   stage.detailFocus=null
   if(close>0){
    const plate=stage.meal?.plate
    const mix=ease(close)*ease((stage.prepActive?prepLeft:remain)/1.1)
    const food=stage.prepActive?prepFocus:stage.meal.dish.localToWorld(V(0,plate.juice?.09:plate.can?.085:plate.deep?.071:.036,0))
    stage.detailFocus={at:food,amount:mix}
    // Keep the lens in front of the rim and to the side opposite the spoon.
    // On tall phones widen the vertical field rather than back into a tent.
    const size=stage.prepActive?.84:plate.juice?.37:plate.can?.32:plate.deep?.44:.5
    const available=stage.frameSpace?.bottom??1
    const margin=min(1,cam.aspect)
    const widen=max(1,.65/max(.5,available))
    const range=size*widen/margin,radius=min(stage.prepActive?1.02:.59,range)
    const angle=2*Math.atan(Math.tan(22*PI/180)*range/radius)*180/PI
    const toward=(stage.prepActive?V(-.33,.429,.27).applyAxisAngle(V(0,1,0),prepYaw):V(.095,.36,.225).applyQuaternion(root.quaternion)).normalize()
    const offset=cam.position.clone().sub(food),distance=max(.1,offset.length())
    if(stage.first)cam.getWorldDirection(eye).multiplyScalar(.42).add(cam.position)
    // Arc above the plate to avoid passing through the camper's face when
    // entering the detail view from behind or from the first-person camera.
    offset.normalize().lerp(toward,mix)
    offset.y+=.3*sin(PI*mix)
    cam.position.copy(food).addScaledVector(offset.normalize(),distance*(radius/distance)**mix)
    eye.lerp(food,mix)
    cam.lookAt(eye)
    // Shift both lens and aim in the camera plane so the HUD clears the
    // rim. The scene camera returns to its exact previous pose at mix=0.
    const up=max(0,min(.20,.5-available+.34*margin/widen))
    const side=cam.aspect>1?max(0,(stage.frameSpace?.center??.5)-.5):0
    if(up||side){
     const shift=V(side*cam.aspect,up,0).applyQuaternion(cam.quaternion)
     shift.multiplyScalar(-2*mix*radius*Math.tan(angle*PI/360))
     cam.position.add(shift);eye.add(shift)
    }
    fov+=(angle-fov)*mix
   }
  }
  if(cam.fov!==fov){cam.fov=fov;cam.updateProjectionMatrix()}
  w.focus.value.set(eye.x,eye.z)
  w.sightline(eye)
  sun.target.position.copy(landing?arrivalSun:homeTarget).lerp(root.position,blend)
  sun.target.updateMatrixWorld()
  sun.position.copy(light).add(sun.target.position)
  rain.position.copy(sun.target.position)
  if(stage.keepsake)stage.glance?.(stage.savoring,t)
  return label
 }
 function dispose(){
  stage.glance?.(false,0,true)
  swimwear(false)
  packing?.dispose()
  assembly?.dispose()
  moment?.hideHead(false)
  w.refuge.restoreRoof()
  wayside?.dispose()
  cam.fov=baseFov;cam.updateProjectionMatrix();root.visible=true
  if(treasure){treasure.removeFromParent();treasure.geometry.dispose();delete w.geo.recoveredItem}
  for(const stop of stops)stop.activity?.dispose()
  serving?.dispose()
  if(refuge){
   refuge.progress=refuge.rain?refuge.duration:0
   refuge.reveal(0)
  }
  boat?.dispose()
  visitor?.dispose()
  if(trip)terrain.setTrail(null)
  terrain.follow(...start)
  actor.shade.visible=true
  root.position.set(start[0],ground(...start)+.012,start[1])
  root.rotation.set(0,homeYaw,0);actor.pose(performance.now()/1000,{hat:s.bag.includes(8)})
  sun.position.copy(light).add(homeTarget);sun.target.position.copy(homeTarget);sun.target.updateMatrixWorld()
  rain.position.copy(homeRain);w.focus.value.set(0,.43)
  if(terrain.active){terrain.firstView(stage.first);cam.position.copy(homeCam);cam.quaternion.copy(homeQ)}
  else w.campView()
  w.renderer.shadowMap.needsUpdate=true
 }
 return stage
}

// Choose the meal surface and a separate place to stow the sealed leftovers.
// A new camp has no furniture, so both tasks must also work on open ground.
function TidyStops(s,start,layout,target,supplies,ground,discard=false){
 const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
 const home=layout.find(p=>p.type==='shelter'),fire=layout.find(p=>p.type==='fire')
 function locate(from,storing){
  const roles=storing?['shelf']:['desk','kitchen']
  const pieces=layout.filter(p=>roles.includes(Game.furnitureRole(p)))
  pieces.sort((a,b)=>Number(b===layout[target])-Number(a===layout[target])||
   distance([a.x,a.z],from)-distance([b.x,b.z],from))
  for(const p of pieces){
   const spot=Trail.approach(s,from,p)
   if(!spot||storing&&distance(from,[spot.x,spot.z])<.65)continue
   const top=p.type==='custom'?Math.max(...p.blocks.map(b=>(b[1]+Stones.size(b)[1])/4)):
    p.type==='chest'?.685:Game.furnitureHeight[p.type]
   const floor=layout.some(q=>q.type==='deck'&&Layout.overlap(q,p))?.035:0
   const surface=Layout.support(s.site,layout,p)+floor+top
   if(surface-ground(spot.x,spot.z)>1.05)continue
   return {kind:'tidy',storing,...spot,surface}
  }
  const origin=storing?[0,0]:fire?[fire.x,fire.z]:from
  for(let j=0;j<24;j++){
   const angle=j*2.4+.75,r=storing?4.6+(j%3)*.7:2.23+(j%3)*.46
   const x=origin[0]+r*Math.sin(angle),z=origin[1]+r*Math.cos(angle)
   if(Math.max(Math.abs(x),Math.abs(z))>Layout.radius||distance([x,z],from)<1.8)continue
   if(storing&&home&&distance([x,z],[home.x,home.z])<4)continue
   const path=Trail.pick(s,from,{x,z},[],supplies)
   if(path)return {kind:'tidy',storing,path,x:path.at(-1)[0],z:path.at(-1)[1],faceX:x,faceZ:z}
  }
  // A fully enclosed camper can still pack up without walking through a wall.
  return {kind:'tidy',storing,path:[from],x:from[0],z:from[1],faceX:from[0],faceZ:from[1]+.62}
 }
 const stops=[],places=CampDishes.spots(s).map((spot,dishIndex)=>({...spot,dishIndex}))
 // Only the explicit discard order may remove infested prepared dishes.
 // Keep the world's original indices when skipping fresh portions.
 if(discard)for(const [servingIndex,spot] of CampDishes.servings(s).entries()){
  if(spot.flies>0)places.push({...spot,servingIndex})
 }
 let from=start
 for(const [n,spot] of places.entries()){
  let step
  if(spot.counter){
   const approach=Trail.approach(s,from,spot.counter)
   if(approach)step={...approach,surface:spot.y}
  }else{
   const path=Trail.pick(s,from,spot,[],supplies)
   if(path)step={path,x:path.at(-1)[0],z:path.at(-1)[1],faceX:spot.x,faceZ:spot.z}
  }
  step??=locate(from,false)
  stops.push({...step,kind:'tidy',dishIndex:spot.dishIndex,servingIndex:spot.servingIndex,collected:n>0})
  from=[step.x,step.z]
 }
 // Wash at an available station. Carry a basin to an open patch when the
 // camp has no sink, so fresh starts and older saves work without building.
 let washing
 for(const role of ['wash','kitchen']){
  for(const p of layout.filter(p=>Game.furnitureRole(p)===role||p.type===role)){
   const place=Trail.approach(s,from,p)
   if(!place)continue
   const height=CampDishes.surface(s,layout,p)
   washing={...place,surface:Number.isFinite(height)&&height-ground(place.x,place.z)<1.02?height:undefined}
   break
  }
  if(washing)break
 }
 if(!washing){
  for(let j=0;j<16;j++){
   const a=j*2.4,x=from[0]+2.18*Math.sin(a),z=from[1]+2.18*Math.cos(a)
   if(Math.max(Math.abs(x),Math.abs(z))>Layout.radius)continue
   const path=Trail.pick(s,from,{x,z},[],supplies)
   if(path){washing={path,x:path.at(-1)[0],z:path.at(-1)[1],faceX:x,faceZ:z};break}
  }
 }
 washing??=locate(from,false)
 const last=places.at(-1)
 stops.push({...washing,kind:'tidy',washing:true,dishIndex:last?.dishIndex,servingIndex:last?.servingIndex})
 stops.push(locate([washing.x,washing.z],true))
 return stops
}
