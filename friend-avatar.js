// A room has one other camper. Their coordinates are metres on the survey,
// never offsets in our local camp, and never inputs to collision or inventory.
function FriendAvatar(w,terrain,state){
 const {hypot,sin,cos,atan2,min,max}=Math,{cam,actor}=w
 const point=new THREE.Vector3()
 const valid=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z)
 const angle=a=>atan2(sin(a),cos(a))
 const now=()=>performance.now()/1000
 const defaultLook={jacket:'#315280',cap:'#cc9134',headwear:'beanie'}
 let peer,leg,walker,layer,boat,badge,pin,outfit,last=0,step=0,walk=0
 let greet=-Infinity,near=false,bubble
 function read(){
  const s=state()
  if(!s||s.end||!valid(s.site)||document.body.classList.contains('visiting')&&!s.friendVisit)return null
  const {position:p,rotation:r}=actor.root
  return {x:s.site.x+p.x,z:s.site.z+p.z,yaw:angle(r.y)}
 }
 function site(){
  return valid(peer?.site)?{x:peer.site.x,z:peer.site.z,name:peer.name}:null
 }
 function remove(){
  layer?.removeFromParent()
  if(walker)VisitRelease(walker.root)
  boat?.dispose();badge?.remove();pin?.remove()
  layer=walker=boat=badge=pin=leg=outfit=null
  last=step=walk=0;near=false;greet=-Infinity
 }
 function sample(t){
  const {from,to,start,duration}=leg,u=min(1,(t-start)/duration)
  return {x:from.x+(to.x-from.x)*u,z:from.z+(to.z-from.z)*u,
   yaw:from.yaw+angle(to.yaw-from.yaw)*min(1,u*4)}
 }
 function sync(list){
  const next=list[0]
  if(!next||next.id!==peer?.id)remove()
  peer=next
  if(!valid(peer)){leg=null;return}
  const to={x:peer.x,z:peer.z,yaw:Number.isFinite(peer.yaw)?angle(peer.yaw):0}
  const old=leg?.to
  if(old&&old.x===to.x&&old.z===to.z&&old.yaw===to.yaw)return
  const t=now(),from=leg?sample(t):to,d=hypot(to.x-from.x,to.z-from.z)
  // Match the packet cadence, independent of local pause and speed. A long
  // jump is a return to camp or a reconnect, not a sprint through the forest.
  const duration=d<.05?.25:min(1.9,max(.25,t-(leg?.start??t)))
  leg={from:d>20?to:from,to,start:t,duration}
 }
 function marker(kind){
  const el=document.createElement('button')
  el.className='fieldFriendPin';el.type='button';el.hidden=true
  el.dataset.mark=kind;el.innerHTML=icon(kind,17)+'<span></span>'
  el.onclick=()=>{
   if(document.body.matches('.watching,.autoPlay,.visiting,.editing'))return
   terrain.standStill()
   window.dispatchEvent(new Event('yaeifriend'))
  }
  document.getElementById('ui').before(el)
  return el
 }
 function place(el,x,y,z,text,avoid){
  point.set(x,y,z).project(cam)
  let left=Math.round((1+point.x)*innerWidth/2),top=Math.round((1-point.y)*innerHeight/2)
  // Keep the name clear of the local camper's thought bubble when both
  // players are in the same spot, especially on a narrow phone.
  const r=bubble
  if(r?.width&&left>r.left-45&&left<r.right+45&&top>r.top-4&&top<r.bottom+36){
   const side=left>=r.left+r.width/2?r.right+46:r.left-46
   if(side>44&&side<innerWidth-44)left=Math.round(side)
   else top=Math.round(r.top-6)
  }
  if(Math.abs(point.z)>1||left<42||left>innerWidth-42||top<45||top>innerHeight||
    avoid&&Math.abs(left-avoid.left)<92&&Math.abs(top-avoid.top)<39){
   if(!el.hidden)el.hidden=true
   return
  }
  if(el.lastChild.textContent!==text)el.lastChild.textContent=text
  const transform='translate3d('+left+'px, '+top+'px, 0px) translate(-50%, -100%)'
  if(el.style.transform!==transform)el.style.transform=transform
  if(el.hidden)el.hidden=false
  return {left,top}
 }
 function draw(s,p,t){
  if(!walker){
   walker=Camper();layer=new THREE.Group();layer.name='FieldFriend'
   // Camper only plays footsteps for the player's own, scene-mounted rig.
   layer.add(walker.root);w.scene.add(layer);badge=marker('friends')
  }
  layer.visible=true
  const look=peer.outfit||defaultLook
  if(look!==outfit){walker.outfit(look);outfit=look}
  const me=actor.root.position,root=walker.root,feet=root.position
  let x=p.x-s.site.x,z=p.z-s.site.z
  const distance=hypot(x-me.x,z-me.z)
  // Two campers can occupy the same clearing. Leave a little room beside
  // the local avatar without altering either player's reported position.
  if(distance<.85){
   const offset=.85-distance
   x+=offset*cos(actor.root.rotation.y);z-=offset*sin(actor.root.rotation.y)
  }
  const dt=last?min(.3,t-last):0,d=dt?hypot(x-feet.x,z-feet.z):0
  last=t
  walk+=(min(1,d/max(.001,dt*1.6))-walk)*min(1,dt*12)
  step+=min(dt*18,d*Hiking.cadence(Hiking.grade(terrain.surface,x,z,p.yaw)))
  let y=terrain.earth(x,z)
  if(Layout.onRock(s.site,x,z))y=2.15+s.site.rise/2
  y=w.refuge.floorAt(x,z,y)
  const sea=terrain.waterY(),water=s.map!==1&&y<sea+.12?
   min(1,max(0,-Field.waterInfo(s.map,p.x,p.z)[0])):0
  if(water&&!boat)boat=RiverBoat(w)
  const rowing=boat?.sail(x,sea,z,p.yaw,t,water)
  feet.set(x,max(y,sea+.04)+.012,z);root.rotation.y=p.yaw
  walker.shade.visible=!water
  const pose={walk:walk*(1-water),step,look:.12*sin(t*.9),...rowing}
  if(distance<5&&!near){near=true;greet=t}
  if(distance>10)near=false
  if(t-greet<2&&!water){
   const u=t-greet,a=sin(u*Math.PI/2)
   pose.look=a*max(-.8,min(.8,angle(atan2(me.x-x,me.z-z)-p.yaw)))
   pose.rightHand=[-.39+.10*sin(u*10),1.65,.19,a]
  }
  if(!water)Hiking.fit(pose,terrain.surface,x,z,p.yaw)
  walker.pose(t,pose)
  return place(badge,x,feet.y+1.93-water*.42,z,peer.name)
 }
 function frame(visible){
  if(!peer)return
  const s=state(),t=now(),me=actor.root.position
  const active=visible&&s&&!s.end&&valid(s.site)&&!document.body.matches('.editing')&&
   (s.friendVisit||!document.body.classList.contains('visiting'))
  const p=active&&leg&&sample(t),home=active&&!s.friendVisit&&site()
  const range=q=>q?hypot(q.x-s.site.x-me.x,q.z-s.site.z-me.z):Infinity
  const distance=range(home),close=range(p)<38
  if(close||distance<48){
   cam.updateMatrixWorld()
   const thought=document.getElementById('thought')
   bubble=thought&&!thought.hidden&&!document.body.matches('.roaming,.watching')?thought.getBoundingClientRect():null
  }
  let avoid
  if(close)avoid=draw(s,p,t)
  else if(walker){
   layer.visible=false;if(!badge.hidden)badge.hidden=true
   last=walk=0;near=false
   boat?.sail(0,0,0,0,t,0)
  }
  if(distance<48){
   const x=home.x-s.site.x,z=home.z-s.site.z
   if(!pin)pin=marker('tent')
   const label=home.name+' '+Math.round(distance)+'m'
   if(pin.getAttribute('aria-label')!==label)pin.setAttribute('aria-label',label)
   place(pin,x,terrain.earth(x,z)+1.55,z,Math.round(distance)+'m',avoid)
  }else if(pin&&!pin.hidden)pin.hidden=true
 }
 return {read,site,sync,frame}
}
