// Field coordinates are metres on the survey. Friend rigs never participate
// in collision, resource gathering or the local camper's saved position.
function FriendAvatar(w,terrain,state){
 const {hypot,sin,cos,atan2,min,max}=Math,{cam,actor}=w
 const point=new THREE.Vector3()
 const valid=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z)
 const angle=a=>atan2(sin(a),cos(a))
 const now=()=>performance.now()/1000
 const defaultLook={jacket:'#315280',cap:'#cc9134',headwear:'beanie'}
 let peers=new Map()
 const labels=[],occupied=[]
 function read(){
  const s=state()
  if(!s||s.end||!valid(s.site)||document.body.classList.contains('visiting')&&!s.friendVisit)return null
  const {position:p,rotation:r}=actor.root
  return {x:s.site.x+p.x,z:s.site.z+p.z,yaw:angle(r.y)}
 }
 function sites(){
  return Array.from(peers.values(),v=>v.site).filter(Boolean)
 }
 function sync(list){
  // A seat is stable across updates, even if another player leaves and the
  // listener delivers the cards in a different order.
  const next=new Map(),t=now()
  for(const p of list){
   const id=String(p.id)
   if(!/^[0-3]$/.test(id)||next.has(id)||next.size===3)continue
   const v=peers.get(id)||{id,step:0,walk:0,last:null,near:false}
   next.set(id,v)
   v.color=/^#[0-9a-f]{6}$/i.test(p.color)?p.color:'#176a82'
   v.name=p.name;v.outfit=p.outfit||defaultLook
   v.site=valid(p.site)?{id,color:v.color,name:v.name,x:p.site.x,z:p.site.z}:null
   if(!valid(p)){v.leg=null;continue}
   const to={x:p.x,z:p.z,yaw:Number.isFinite(p.yaw)?angle(p.yaw):0}
   const old=v.leg?.to
   if(old&&old.x===to.x&&old.z===to.z&&old.yaw===to.yaw)continue
   const from=v.leg?sample(v.leg,t):to,d=hypot(to.x-from.x,to.z-from.z)
   // Interpolate on wall time, independent of local pause or speed. Treat
   // a large jump as a return to camp, never a sprint through the forest.
   const duration=d<.05?.25:min(1.9,max(.25,t-(v.leg?.start??t)))
   v.leg={from:d>20?to:from,to,start:t,duration}
  }
  for(const [id,v] of peers)if(!next.has(id)){
   v.layer?.removeFromParent()
   if(v.walker)VisitRelease(v.walker.root)
   v.boat?.dispose();v.badge?.remove();v.pin?.remove();w.gems?.forget('friend'+id)
  }
  peers=next
  for(const v of peers.values()){
   if(v.badge)describe(v.badge,v)
   if(v.pin)describe(v.pin,v)
  }
 }
 function sample(leg,t){
  const {from,to,start,duration}=leg,u=min(1,(t-start)/duration)
  return {x:from.x+(to.x-from.x)*u,z:from.z+(to.z-from.z)*u,
   yaw:from.yaw+angle(to.yaw-from.yaw)*min(1,u*4)}
 }
 function describe(el,v){
  el.style.setProperty('--seat',v.color)
  el.title=v.name
  if(el.dataset.mark==='friends'){
   el.setAttribute('aria-label',v.name)
   el.lastChild.textContent=peers.size===1?v.name.replace(/\s*[1-4]$/,''):''
  }
 }
 function marker(kind,v){
  const el=document.createElement('button')
  el.className='fieldFriendPin';el.type='button';el.hidden=true
  el.dataset.mark=kind;el.dataset.peer=v.id
  el.innerHTML=icon(kind,16)+'<b>'+(Number(v.id)+1)+'</b><span></span>'
  el.translate=false
  describe(el,v)
  el.onclick=()=>{
   if(document.body.matches('.watching,.autoPlay,.visiting,.editing'))return
   terrain.standStill()
   window.dispatchEvent(new CustomEvent('yaeifriend',{detail:v.id}))
  }
  document.getElementById('ui').before(el)
  return el
 }
 function hide(el){if(el&&!el.hidden)el.hidden=true}
 function place(el,x,y,z){
  point.set(x,y,z).project(cam)
  if(Math.abs(point.z)>1||Math.abs(point.x)>1||Math.abs(point.y)>1)return hide(el)
  const left=Math.round((1+point.x)*innerWidth/2),top=Math.round((1-point.y)*innerHeight/2)
  // Reserve screen space for each camper before placing camp markers. Keep
  // the player's thought bubble clear even when four people stand together.
  const half=el.dataset.mark==='tent'?45:peers.size>1?28:55
  for(let row=0;row<3;row++)for(const column of [0,-1,1]){
   const a=max(half+2,min(innerWidth-half-2,left+column*(2*half+4)))
   const b=max(40,top-row*40)
   if(labels.some(r=>a-half<r.right+3&&a+half>r.left-3&&b>r.top-6&&b-33<r.bottom+6))continue
   labels.push({left:a-half,right:a+half,top:b-33,bottom:b})
   const transform='translate3d('+a+'px, '+b+'px, 0px) translate(-50%, -100%)'
   if(el.style.transform!==transform)el.style.transform=transform
   if(el.anchorX!==left-a||el.anchorY!==top-b){
    el.anchorX=left-a;el.anchorY=top-b
    el.style.setProperty('--length',max(0,hypot(left-a,top-b)-3)+'px')
    el.style.setProperty('--leader',atan2(top-b,left-a)+'rad')
   }
   if(el.hidden)el.hidden=false
   return
  }
  hide(el)
 }
 // Separate coincident arrivals visually. Choose the closest free position
 // around the obstruction, favouring the previous side while walking.
 function space(x,z,feet,gap){
  const clear=(a,b)=>occupied.every(q=>hypot(q.x-a,q.z-b)>=gap-.001)
  if(clear(x,z))return {x,z}
  let best=Infinity,result
  for(const q of occupied)for(const angle of [0,Math.PI,Math.PI/2,-Math.PI/2]){
   const a=q.x+cos(angle)*gap,b=q.z+sin(angle)*gap
   const score=hypot(x-a,z-b)+(feet ? .25*hypot(feet.x-a,feet.z-b) : 0)
   if(score<best&&clear(a,b)){best=score;result={x:a,z:b}}
  }
  return result||{x,z}
 }
 function draw(v,s,p,t){
  if(!v.walker){
   v.walker=Camper();v.layer=new THREE.Group();v.layer.name='FieldFriend'
   v.layer.userData.peer=v.id
   // Camper only plays footsteps for the player's own, scene-mounted rig.
   v.layer.add(v.walker.root);w.scene.add(v.layer);v.badge=marker('friends',v)
  }
  v.layer.visible=true
  const walker=v.walker,root=walker.root,feet=root.position
  if(v.outfit!==v.worn){walker.outfit(v.outfit);v.worn=v.outfit}
  const me=actor.root.position,u=p.x-s.site.x,r=p.z-s.site.z
  const distance=hypot(u-me.x,r-me.z)
  const sea=terrain.waterY(),water=s.map!==1&&terrain.earth(u,r)<sea+.12?
   min(1,max(0,-Field.waterInfo(s.map,p.x,p.z)[0])):0
  const placeAt=space(u,r,v.last!=null&&feet,water?2.65:.98)
  occupied.push(placeAt)
  const {x,z}=placeAt,dt=v.last==null?0:min(.3,t-v.last),d=dt?hypot(x-feet.x,z-feet.z):0
  v.last=t
  v.walk+=(min(1,d/max(.001,dt*1.6))-v.walk)*min(1,dt*12)
  v.step+=min(dt*18,d*Hiking.cadence(Hiking.grade(terrain.surface,x,z,p.yaw)))
  const y=Layout.onRock(s.site,x,z)?2.15+s.site.rise/2:terrain.earth(x,z)
  if(water&&!v.boat)v.boat=RiverBoat(w)
  const rowing=v.boat?.sail(x,sea,z,p.yaw,t,water)
  feet.set(x,max(w.refuge.floorAt(x,z,y),sea+.04)+.012,z);root.rotation.y=p.yaw
  walker.shade.visible=!water
  const pose={walk:v.walk*(1-water),step:v.step,look:.12*sin(t*.9+Number(v.id)),...rowing}
  // A friend walking into this camp is surprised by finds on the shelves.
  const wow=!water&&!s.friendVisit&&!document.body.classList.contains('visiting')?w.gems?.react('friend'+v.id,x,z,feet.y,t):null
  if(wow){feet.y+=wow.hop;pose.walk=0;pose.look=max(-.8,min(.8,angle(wow.look-p.yaw)))}
  if(distance<5&&!v.near){v.near=true;v.greet=t+.14*Number(v.id)}
  if(distance>10)v.near=false
  if(t>=v.greet&&t-v.greet<2&&!water){
   const u=t-v.greet,a=sin(u*Math.PI/2)
   pose.look=a*max(-.8,min(.8,angle(atan2(me.x-x,me.z-z)-p.yaw)))
   pose.rightHand=[-.39+.10*sin(u*10),1.65,.19,a]
  }
  if(!water){
   Hiking.fit(pose,terrain.surface,x,z,p.yaw)
   if(Math.abs(feet.y-terrain.earth(x,z))<.08)pose.groundAt=terrain.earth
  }
  walker.pose(t,pose)
  place(v.badge,x,feet.y+1.93-water*.42,z)
 }
 function frame(visible){
  if(!peers.size)return
  const s=state(),t=now(),me=actor.root.position
  const active=visible&&s&&!s.end&&valid(s.site)&&!document.body.matches('.editing')&&
   (s.friendVisit||!document.body.classList.contains('visiting'))
  const range=q=>q?hypot(q.x-s.site.x-me.x,q.z-s.site.z-me.z):Infinity
  labels.length=occupied.length=0
  occupied.push(me)
  if(active){
   cam.updateMatrixWorld()
   const thought=document.getElementById('thought')
   if(thought&&!thought.hidden&&!document.body.matches('.roaming,.watching')){
    const r=thought.getBoundingClientRect()
    if(r.width)labels.push(r)
   }
  }
  for(const v of peers.values()){
   const p=active&&v.leg&&sample(v.leg,t)
   if(range(p)<38)draw(v,s,p,t)
   else if(v.walker){
    v.layer.visible=false;hide(v.badge)
    v.last=null;v.walk=0;v.near=false
    v.boat?.sail(0,0,0,0,t,0)
   }
  }
  for(const v of peers.values()){
   const home=active&&!s.friendVisit&&v.site,distance=range(home)
   if(distance>=48){hide(v.pin);continue}
   const x=home.x-s.site.x,z=home.z-s.site.z
   if(v.badge&&!v.badge.hidden&&hypot(x-v.walker.root.position.x,z-v.walker.root.position.z)<2.5){
    hide(v.pin);continue
   }
   if(!v.pin)v.pin=marker('tent',v)
   const text=Math.round(distance)+'m',label=home.name+' '+text
   if(v.pin.getAttribute('aria-label')!==label)v.pin.setAttribute('aria-label',label)
   if(v.pin.lastChild.textContent!==text)v.pin.lastChild.textContent=text
   place(v.pin,x,terrain.earth(x,z)+1.55,z)
  }
 }
 return {read,site:()=>sites()[0]||null,sites,sync,frame}
}
