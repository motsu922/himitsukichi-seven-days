// Short, reversible idle animations. All timers, preferences and recent visits
// stay local to the renderer; no turns, inventory or queued jobs are spent.
function Leisure(w){
 const {abs,min,max,hypot,sin,cos,atan2,PI}=Math,{actor}=w
 const clamp=x=>max(0,min(1,x)),ease=x=>clamp(x)**2*(3-2*clamp(x))
 const mix=(a,b,x)=>a+(b-a)*x,angle=(a,b,x)=>a+atan2(sin(b-a),cos(b-a))*x
 const roles={RFdesk:'desk',RFbookcase:'shelf',RFtrunk:'shelf',RFstove:'fire',
  fire:'fire',stove:'kitchen',tank:'wash',farm:'garden',plant:'garden',RFbonsai:'garden',RFpiano:'piano',
  RFchess:'desk',RFbilliards:'desk',stump:'work',light:'lamp',logs:'shelf',bed:'bed'}
 const decor=['RFscreen','RFglobe','RFharp','RFtelescope','RFeasel','RFfountain','RFparasol','RFhammock','RFegg','RFcanopy']
 function identify(p){
  if(p.type==='hammock'||p.type==='RFhammock'||p.type==='RFcanopy')return 'bed'
  if(p.type==='wall')return 'wall'
  const role=Game.furnitureRole(p)
  if(role)return role==='heater'?'fire':role
  if(Lounge.isSeat(p))return 'chair'
  return roles[p.type]||(Layout.recovered.includes(p.type)?decor.includes(p.type)?'decor':'device':null)
 }
 let trip,due,state,layout,previousSite,known,sequence=0,recent=[],props=null
 let shelter=null
 const toys=()=>props??=w.lounge??=LoungeProps(actor)
 const variety=()=>.5+.5*sin(++sequence*8.416+state.turn*1.31)
 function reset(){trip=state=layout=null;due=0;props?.hide()}

 // haven: the dry spot where the camper waits out the rain (refuge.js). Seats
 // under the same roof are used; otherwise the camper settles down right there.
 function choose(s,t,haven){
  const home=haven?[haven.x,haven.z]:Trail.idle(s),plan=Layout.initial(s),decks=plan.filter(p=>p.type==='deck')
  const near=Nearby.plan(s)
  function floor(x,z){
   let y=w.refuge.floorAt(x,z,w.ground(x,z))
   for(const p of decks)if(abs(x-p.x)<1&&abs(z-p.z)<1){
    const h=Layout.base(s.site,p)+.035
    if(h<y+.68)y=max(h,y)
   }
   return y+.009
  }
  const night=s.turn%4===3,cold=Game.climate(s).cold,rest=clamp((94-s.hp)/52)+Number(night)*.6
  const stress=clamp(s.stress/68),hunger=clamp((74-s.full)/48),thirst=clamp((68-s.hydration)/48)
  const weights={chair:6+rest*4+stress*2,bed:1.6+rest*3,wall:.7+stress,desk:1.3+hunger*3,kitchen:1.5+hunger*5,
   wash:1+thirst*3,fire:1.8+cold/8+Number(night)*1.8,device:1.4+stress*3,garden:1.1+stress*2,
   lamp:night?3:.25,piano:1.6+stress*3,decor:.9+stress*1.4}
  const choices=[]
  for(const item of plan){
   if(item.joinery)continue
   const p=Layout.absolute(plan,item),kind=identify(p)
   if(!kind||haven&&(kind!=='chair'||!Nearby.under(p,haven.cover))||p.type==='wall'&&!near.includes(near.find(q=>q.type==='wall'&&q.x===p.x&&q.z===p.z))||p.type==='bed'&&!p.detached||Layout.onRock(s.site,p.x,p.z)&&!Layout.cabinAt(plan,p.x,p.z))continue
   const seated=near.find(q=>q.type===p.type&&q.x===p.x&&q.z===p.z)||p
   // Moving a neighbour makes a corner new again, so a fresh arrangement is tried soon.
   const spots=Combos.beside(s,seated,near),ways=kind==='chair'||kind==='bed'||!spots.length?Combos.at(s,seated,near):spots
   const key=[kind,p.type,p.x,p.z,p.r,p.title,ways.map(c=>c.id)].join('/')
   const fresh=known&&!known.has(key),idx=recent.indexOf(key)
   const novelty=fresh?9:idx===0?.09:idx===1?.48:1
   const score=novelty*(weights[kind]||1.2)*(.74+.52*variety())*(1+.3*min(6,ways.length))
   choices.push({item,p,key,kind,score,ways,seated})
  }
  // Decide what to do as before, but reserve a real seat for seated breaks.
  // Try every seat before falling back to the ground, even if the last one
  // used has a low novelty score or the ten highest scores are all decor.
  const chairs=choices.filter(c=>c.kind==='chair')
  const range=c=>hypot(c.p.x-home[0],c.p.z-home[1])
  let available
  for(const c of chairs.sort((a,b)=>range(a)-range(b)||b.score-a.score)){
   const place=Lounge.seat(s,near,c.seated,floor)
   if(!place)continue
   const stop=Trail.chair(s,home,[c.p],undefined,!!haven)
   if(!stop||abs(Layout.support(s.site,plan,c.p)-floor(stop.x,stop.z))>.68)continue
   available={...c,stop,place}
   break
  }
  if(!haven){
   const idx=recent.indexOf('ground')
   choices.push({key:'ground',kind:'ground',ways:[],score:(idx===0?.15:idx===1?.5:1)*(3.2+rest*3+stress*2)*(.74+.52*variety())})
  }
  known=new Set(choices.map(c=>c.key))
  choices.sort((a,b)=>b.score-a.score)
  const base={home,floor,t,startYaw:actor.root.rotation.y,phase:variety()*PI*2}
  const options=choices.slice(0,10)
  if(available)options.push(available)
  for(let c of options){
   if(available&&(c.kind==='ground'||c.kind==='chair'||c.kind==='fire'||c.kind==='garden'||c.kind==='wall'||c.p.type==='lowTable'))c=available
   const {p,key,kind}=c,seat=kind==='chair'
   if(kind==='ground')break
   if(seat&&!available)continue
   const shape=Lounge.shape(p)
   if(!shape)continue
   const lounging=place=>Lounge.session(s,place,{total:90})
   const depth=Layout.dimensions({...p,r:0})[1],r=p.r||0
   const [nx,nz]=Layout.rotate(0,1,r)
   // Trail's bench approach is constrained to its front edge. Align that
   // edge with the real item; collisions still use the original layout.
   const [dx,dz]=Layout.rotate(shape.x||0,depth/2-.25,r)
   const front={type:'bench',x:p.x+dx,z:p.z+dz,r}
   let stop=seat?c.stop:['piano','device','shelf','kitchen','desk'].includes(kind)&&Trail.approach(s,home,front)
   if(!stop&&!seat)stop=Trail.approach(s,home,p)
   if(!stop)continue
   const lift=Layout.options.includes(p.type)&&decks.some(q=>Layout.overlap(q,p))?.035:0
   const surface=Layout.support(s.site,plan,p)+lift+shape.height
   const ground=floor(stop.x,stop.z)
   if(abs(surface-shape.height-ground)>.68)continue
   let sitting
   if(seat){
    sitting=lounging(c.place)
   }else if(kind==='bed'&&(Nearby.is(p,'daybed')||Nearby.is(p,'hammock')||p.detached))sitting=lounging(Lounge.bed(s,near,c.seated))
   else if(!available&&['fire','garden','wall','decor','lamp','device','rack','shelf'].includes(kind)&&(c.ways.length||kind==='fire'||kind==='garden')&&(kind==='wall'||variety()<.72)){
    // Settle on the ground beside it, a step back from the warmth or the
    // blossoms; against a wall, facing away from it.
    const a=atan2(p.x-stop.x,p.z-stop.z)
    sitting=lounging(kind==='wall'?Lounge.spotOf(stop.x,stop.z,floor(stop.x,stop.z),a+PI):Lounge.beside(s,near,stop.x,stop.z,floor(stop.x,stop.z),a,c.ways))
   }
   else if(c.ways.length&&variety()<.8){
    const a=atan2(p.x-stop.x,p.z-stop.z)
    sitting=Lounge.session(s,Lounge.standOf(stop.x,stop.z,floor(stop.x,stop.z),a),{total:22,ways:c.ways})
   }
   let length=0
   const steps=[]
   for(let j=1;j<stop.path.length;j++){
    const [x,z]=stop.path[j-1],[a,b]=stop.path[j],d=hypot(a-x,b-z)
    if(d<.001)continue
    steps.push({x,z,a,b,d,begin:length,yaw:atan2(a-x,b-z)})
    length+=d
   }
   if(!seat&&length>15)continue
   const yaw=seat?atan2(nx,nz):atan2(p.x-stop.x,p.z-stop.z)
   recent=[key,...recent].slice(0,3)
   return {...base,kind,stop,steps,length,yaw,sitting,net:p.type==='hammock'?plan.indexOf(c.item):-1,height:surface-ground,lowTable:p.type==='lowTable',
    duration:sitting?.place.kind==='stand'?15+variety()*9:sitting?38+variety()*34:7+variety()*7}
  }
  recent=['ground',...recent].slice(0,3)
  const yaw=haven?haven.yaw:(w.cam?atan2(w.cam.position.x-home[0],w.cam.position.z-home[1]):.26)+(variety()-.5)*1.4
  const spot={...Lounge.spotOf(home[0],home[1],haven?haven.height:floor(...home),yaw),tight:haven?.cover.type==='shelter'}
  return {...base,kind:'ground',stop:{x:home[0],z:home[1]},length:0,yaw,stays:!!haven,
   duration:haven?1e7:34+variety()*30,sitting:Lounge.session(s,spot,{total:haven?1e7:90})}
 }
 function activity(q,u,t){
  const {kind,height,phase}=q,blend=ease(u/1.12)*ease((q.duration-u)/1.12)
  const wave=sin(t*1.63+phase),reach=.5+.5*sin(t*2.7+phase)
  let x=q.stop.x,z=q.stop.z,y=q.floor(x,z)
  const pose={look:.29*sin(t*.85+phase)*blend,focus:.17*blend,lean:.043*blend}
  if(q.sitting){
   const slow=['bed','hammock'].includes(q.sitting.place.kind)?2.8:1.35,k=q.stays?1:clamp(min(u,q.duration-u)/slow)
   const o=q.sitting.pose(u,t),r=Lounge.settle(o,q.sitting.place,{x,y,z,yaw:q.yaw},k,t)
   q.act=o
   r.pose.after=body=>toys().frame(r.props,r.show,t,q.sitting.drink,body)
   if(q.net>=0){
    const [dx,dz]=Layout.rotate(0,Lounge.swing(w,q.net,t,o.lie*ease(k*2-1)),q.sitting.place.piece.r)
    r.x+=dx;r.z+=dz
   }
   return {x:r.x,y:r.y,z:r.z,pose:r.pose,yaw:r.yaw}
  }else if(q.lowTable&&height<.59){
   // Sit on the ground at a low table instead of bending at the waist for the whole visit.
   pose.seated=blend*clamp((.99-height)/.65)
   pose.lean=blend*(.22+.055*wave);pose.focus=blend*(.46+.08*wave)
   pose.leftHand=[.166,height+.06,.427,blend]
   pose.rightHand=[-.13+.067*wave,height+.062+.025*reach,.42+.067*reach,blend]
  }else if(kind==='fire'||kind==='garden'||kind==='bed'){
   const fire=kind==='fire'
   pose.seated=(fire?.92:.65)*blend;pose.bendDown=fire?0:.29*blend
   pose.focus=(fire?.23:.62)*blend;pose.lean=(fire?.13:.46)*blend
   pose.rightHand=[-.112+.047*wave,fire?.44+.049*wave:.25+.12*reach,.388+.043*wave,blend]
   pose.leftHand=[.125,fire?.42-.054*wave:.35,.396-.05*wave,blend]
  }else{
   const target=min(1.43,max(.18,height))
   const down=clamp((.91-target)*1.36)
   pose.bendDown=down*blend;pose.lean=(.144+.53*down)*blend
   pose.focus=blend*(.23+.42*down+.18*reach)
   const tap=kind==='piano',busy=kind==='kitchen'||kind==='work'||kind==='wash'
   const extend=(busy||tap?1:ease(reach*1.6))*blend
   pose.rightHand=[-.09+.084*wave,target+.082+(tap?.027*sin(9*t):.045*reach),.426+.061*reach,extend]
   if(tap||busy)pose.leftHand=[.127+.05*wave,target+.082+.028*sin(t*7),.449,blend]
   if(kind==='decor'){pose.focus=.039*blend;pose.look=.32*wave*blend}
  }
  return {x,y,z,pose}
 }
 function frame(s,t,enabled=true,haven=null){
  if(!enabled||!s||s.end){reset();return false}
  if(state!==s||layout!==s.layout){
   const site=[s.map,s.site?.x,s.site?.z].join('/')
   if(site!==previousSite){recent=[];known=null;previousSite=site}
   reset();state=s;layout=s.layout;due=t+2.1+2.55*variety()
  }
  if(haven!==shelter){shelter=haven;if(trip){trip=null;props?.hide()}}
  if(t<due&&!haven)return false
  if(!trip)trip=choose(s,t,haven)
  const q=trip,travel=q.length?q.length/1.2+.45:0,elapsed=t-q.t,turn=.6
  const span=travel+2*turn,finish=2*span+q.duration
  if(elapsed>=finish){trip=null;props?.hide();due=t+1.3+2*variety();return false}
  const back=elapsed>span+q.duration,clock=back?finish-elapsed:elapsed
  let {x,y,z,pose,yaw=q.yaw}=activity(q,max(0,min(q.duration,elapsed-span)),t)
  if(clock<span&&!q.stays){
   props?.hide()
   const startYaw=back?.22+.2*sin(.67*t):q.startYaw
   if(travel){
    const f=clamp((clock-turn)/travel),d=q.length*(.45*f+.55*ease(f))
    let index=q.steps.findIndex(p=>d<=p.begin+p.d)
    if(index<0)index=q.steps.length-1
    const part=q.steps[index],v=clamp((d-part.begin)/part.d)
    x=mix(part.x,part.a,v);z=mix(part.z,part.b,v);y=q.floor(x,z)
    const next=q.steps[index+1]
    const direction=next?angle(part.yaw,next.yaw,ease(1-(1-v)*part.d/.29)):part.yaw
    yaw=angle(startYaw,direction+(back?PI:0),ease(clock/turn))
    yaw=angle(yaw,q.yaw,ease(1-(span-clock)/turn))
    pose={groundAt:q.floor,step:(back?2*q.length-d:d)*PI/.66,walk:min(1,d/.22,(q.length-d)/.22),look:.05*sin(3*t)}
   }else yaw=angle(startYaw,q.yaw,ease(clock/span))
   // Get up from the dry spot before walking to a seat under the same roof.
   if(haven)pose.seated=1-ease(clock/turn)
  }
  // A deliberate mountain call still takes precedence while relaxing.
  const shout=typeof Echoes!=='undefined'&&Echoes.gesture()
  if(shout){
   for(const hand of [shout.rightHand,shout.leftHand]){
    hand[1]-=.447*(pose.bendDown||0)+.786*(pose.seated||0)
    hand[2]-=.15*(pose.bendDown||0)+.175*(pose.seated||0)
   }
   pose={...pose,...shout,tool:''}
  }
  actor.root.position.set(x,y,z);actor.root.rotation.y=yaw
  actor.pose(t,{hat:s.bag.includes(8),...pose})
  return q.kind
 }
 return {frame,reset,get now(){return trip&&{kind:trip.kind,...trip.act,beats:trip.sitting?.beats,place:trip.sitting?.place,view:trip.sitting?.view}},force(q){trip=q}}
}
