// Short, reversible idle animations. All timers, preferences and recent visits
// stay local to the renderer; no turns, inventory or queued jobs are spent.
function Leisure(w){
 const {abs,min,max,hypot,sin,cos,atan2,PI}=Math,{actor}=w
 const clamp=x=>max(0,min(1,x)),ease=x=>clamp(x)**2*(3-2*clamp(x))
 const mix=(a,b,x)=>a+(b-a)*x,angle=(a,b,x)=>a+atan2(sin(b-a),cos(b-a))*x
 const seats={RFthrone:.56,RFrocker:.525,RFsofa:.543}
 const roles={RFdesk:'desk',RFbookcase:'shelf',RFtrunk:'shelf',RFstove:'fire',
  fire:'fire',stove:'kitchen',tank:'wash',farm:'garden',plant:'garden',RFbonsai:'garden',RFpiano:'piano',
  RFchess:'desk',RFbilliards:'desk',stump:'work',light:'lamp',logs:'shelf',bed:'bed'}
 const decor=['RFscreen','RFglobe','RFharp','RFtelescope','RFeasel','RFfountain','RFparasol','RFhammock','RFegg','RFcanopy']
 function identify(p){
  const role=Game.furnitureRole(p)
  if(role)return role==='heater'?'fire':role
  if(seats[p.type])return 'chair'
  return roles[p.type]||(Layout.recovered.includes(p.type)?decor.includes(p.type)?'decor':'device':null)
 }
 let trip,due,state,layout,previousSite,known,sequence=0,recent=[]
 const variety=()=>.5+.5*sin(++sequence*8.416+state.turn*1.31)
 function reset(){trip=state=layout=null;due=0}

 // A player-built chair may have a full-height back. Find a low, exposed
 // support near the front edge, taking the original stone volumes into account.
 function furniture(p){
  if(!p.blocks)return {height:Game.furnitureHeight[p.type]||seats[p.type]||({chest:.68,RFpiano:.78,stove:.45,farm:.27,plant:.45,RFbookcase:1.33}[p.type]||.87)}
  const {cx,cz,size}=Layout.bounds(p.blocks)
  const blocks=p.blocks.map(b=>{
   const [a,h,d]=Stones.size(b)
   return {x:(b[0]+(a-1)/2-cx)/4,z:(b[2]+(d-1)/2-cz)/4,y:(b[1]+h)/4,w:a/8,d:d/8}
  })
  const top=(x,z)=>blocks.reduce((height,b)=>abs(x-b.x)<=b.w&&abs(z-b.z)<=b.d?max(height,b.y):height,0)
  const height=top(0,size[1]/2-.08)||max(...blocks.map(b=>b.y))
  if(p.role!=='chair')return {height}
  for(const x of [0,-.125,.125,-.25,.25]){
   const z=size[1]/2-min(size[1]/2,.18),y=top(x,z)
   if(y<.2||y>.76)continue
   if(blocks.some(b=>b.y>y&&abs(b.x-x)<b.w+.166&&b.z+b.d>z-.14))continue
   return {height:y,x}
  }
  return null
 }
 function choose(s,t){
  const home=Trail.idle(s),plan=Layout.initial(s),decks=plan.filter(p=>p.type==='deck')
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
  const weights={chair:6+rest*4+stress*2,bed:.64+rest*2,desk:1.3+hunger*3,kitchen:1.5+hunger*5,
   wash:1+thirst*3,fire:1.8+cold/8+Number(night)*1.8,device:1.4+stress*3,garden:1.1+stress*2,
   lamp:night?3:.25,piano:1.6+stress*3,decor:.9+stress*1.4}
  const choices=[]
  for(const item of plan){
   const p=Layout.absolute(plan,item),kind=identify(p)
   if(!kind||p.type==='bed'&&!p.detached||Layout.onRock(s.site,p.x,p.z)&&!Layout.cabinAt(plan,p.x,p.z))continue
   const key=[kind,p.type,p.x,p.z,p.r,p.title].join('/')
   const fresh=known&&!known.has(key),idx=recent.indexOf(key)
   const novelty=fresh?9:idx===0?.09:idx===1?.48:1
   const score=novelty*(weights[kind]||1.2)*(.74+.52*variety())
   choices.push({p,key,kind,score})
  }
  known=new Set(choices.map(c=>c.key))
  choices.sort((a,b)=>b.score-a.score)
  const base={home,floor,t,startYaw:actor.root.rotation.y,phase:variety()*PI*2}
  for(const c of choices.slice(0,10)){
   const {p,key,kind}=c,seat=kind==='chair',shape=furniture(p)
   if(!shape)continue
   const depth=Layout.dimensions({...p,r:0})[1],r=p.r||0
   const [nx,nz]=Layout.rotate(0,1,r)
   // Trail's bench approach is constrained to its front edge. Align that
   // edge with the real item; collisions still use the original layout.
   const [dx,dz]=Layout.rotate(shape.x||0,depth/2-.25,r)
   const front={type:'bench',x:p.x+dx,z:p.z+dz,r}
   let stop=seat?Trail.chair(s,home,[p]):['piano','device','shelf','kitchen','desk'].includes(kind)&&Trail.approach(s,home,front)
   if(!stop&&!seat)stop=Trail.approach(s,home,p)
   if(!stop)continue
   const lift=Layout.options.includes(p.type)&&decks.some(q=>Layout.overlap(q,p))?.035:0
   const surface=Layout.support(s.site,plan,p)+lift+shape.height
   const ground=floor(stop.x,stop.z)
   if(abs(surface-shape.height-ground)>.68)continue
   let sitting
   if(seat){
    // Centre the hips on a stool, leaving space for the back on deeper seats.
    const inset={stool:.25,campChair:.24,armchair:.27}[p.type]||.19
    const [sx,sz]=Layout.rotate(shape.x||0,depth/2-min(inset,depth/2),r)
    const x=p.x+sx,z=p.z+sz,y=floor(x+.42*nx,z+.42*nz)
    const drop=.909-(surface+.106-y)
    if(drop<.02||drop>.71)continue
    const low=max(0,(drop-.447)/.786),bend=min(1,drop/.447)
    const shift=.15*bend+.175*low
    sitting={x:x+nx*shift,z:z+nz*shift,y,bend,low,armrests:p.type==='armchair'}
   }
   let length=0
   const steps=[]
   for(let j=1;j<stop.path.length;j++){
    const [x,z]=stop.path[j-1],[a,b]=stop.path[j],d=hypot(a-x,b-z)
    if(d<.001)continue
    steps.push({x,z,a,b,d,begin:length,yaw:atan2(a-x,b-z)})
    length+=d
   }
   if(length>15)continue
   const yaw=seat?atan2(nx,nz):atan2(p.x-stop.x,p.z-stop.z)
   recent=[key,...recent].slice(0,3)
   return {...base,kind,stop,steps,length,yaw,sitting,height:surface-ground,lowTable:p.type==='lowTable',
    duration:(seat?12:7)+variety()*(seat?6:7),sip:s.water>0&&variety()<.67}
  }
  const yaw=w.cam?atan2(w.cam.position.x-home[0],w.cam.position.z-home[1]):.26
  return {...base,kind:'ground',stop:{x:home[0],z:home[1]},length:0,yaw:yaw+(variety()-.5)*1.4,
   duration:7+variety()*6,settle:night||rest>.55||variety()>.4}
 }
 function activity(q,u,t){
  const {kind,height,phase}=q,blend=ease(u/1.12)*ease((q.duration-u)/1.12)
  const wave=sin(t*1.63+phase),reach=.5+.5*sin(t*2.7+phase)
  let x=q.stop.x,z=q.stop.z,y=q.floor(x,z)
  const pose={look:.29*sin(t*.85+phase)*blend,focus:.17*blend,lean:.043*blend}
  if(q.sitting||kind==='ground'){
   const chair=q.sitting
   if(chair){
    x=mix(x,chair.x,blend);z=mix(z,chair.z,blend);y=mix(y,chair.y,blend)
    pose.chair=blend
   }
   pose.bendDown=(chair?chair.bend:0)*blend
   pose.seated=(chair?chair.low:q.settle?1:.81)*blend
   const hip=.909-.447*pose.bendDown-.786*pose.seated
   const inspect=!chair&&!q.settle,stretch=!inspect&&q.phase<2.1?sin(PI*u/q.duration)**6:0
   const sip=q.sip?ease((u-2.2)/1.1)*ease((5.5-u)/1.2):0
   pose.lean=blend*(inspect?.46+.08*wave:.066+.055*wave-.18*stretch)
   pose.focus=blend*(inspect?.78:.02+.12*wave-.28*stretch-.15*sip)
   pose.look*=inspect?.37:1.64
   pose.leftHand=[.143+.18*stretch,hip+.046+.84*stretch,.187-.13*stretch,blend]
   pose.rightHand=inspect?[-.18+.12*wave,.09+.045*reach,.289,blend]:
    [-.143-.18*stretch+.09*sip,hip+.049+.57*sip+.84*stretch,.191-.13*stretch,blend]
   if(chair?.armrests){
    const support=(1-stretch)*blend
    for(const [side,hand,weight] of [[1,pose.leftHand,support],[-1,pose.rightHand,support*(1-sip)]]){
     hand[0]=mix(hand[0],side*.323,weight)
     hand[1]=mix(hand[1],hip+.152,weight)
     hand[2]=mix(hand[2],.014,weight)
    }
   }
   if(q.sip&&blend>.52){pose.tool='cup';pose.angle=-.69*sip}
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
 function frame(s,t,enabled=true){
  if(!enabled||!s||s.end){reset();return false}
  if(state!==s||layout!==s.layout){
   const site=[s.map,s.site?.x,s.site?.z].join('/')
   if(site!==previousSite){recent=[];known=null;previousSite=site}
   reset();state=s;layout=s.layout;due=t+2.1+2.55*variety()
  }
  if(t<due)return false
  if(!trip)trip=choose(s,t)
  const q=trip,travel=q.length?q.length/1.2+.45:0,elapsed=t-q.t,turn=.6
  const span=travel+2*turn,finish=2*span+q.duration
  if(elapsed>=finish){trip=null;due=t+1.3+2*variety();return false}
  const back=elapsed>span+q.duration,clock=back?finish-elapsed:elapsed
  let {x,y,z,pose}=activity(q,max(0,min(q.duration,elapsed-span)),t),yaw=q.yaw
  if(clock<span){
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
    pose={step:(back?2*q.length-d:d)*8.6,walk:min(1,d/.22,(q.length-d)/.22),look:.05*sin(3*t)}
   }else yaw=angle(startYaw,q.yaw,ease(clock/span))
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
 return {frame,reset}
}
