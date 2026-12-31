// A roof is a position in the scene. Keep the walk and seated pose between
// actions. A new weather period does not alter the player's reservations.
function RainRefuge(w){
 const {min,max,hypot,atan2,sin,cos}=Math
 const ease=t=>{t=max(0,min(1,t));return t*t*(3-2*t)}
 const mix=(a,b,f)=>a+(b-a)*f,angle=(a,b,f)=>a+atan2(sin(b-a),cos(b-a))*f
 let current,last,hiddenRoof
 const rooms=[]
 // Only the roof and front walls are removed. The standing floor and rear
 // wall remain visible, and the rain mask still uses the original roof.
 function restoreRoof(){
  if(hiddenRoof)hiddenRoof.visible=true
  hiddenRoof=null
 }
 function updateRoof(x,z){
  if(!rooms.length)return
  let roof
  for(const p of rooms){
   if(Math.abs(x-p.x)<p.w-.31&&Math.abs(z-p.z)<p.d-.31){roof=w.geo[p.key];break}
  }
  if(roof===hiddenRoof)return
  restoreRoof()
  if(roof?.visible){hiddenRoof=roof;roof.visible=false}
 }
 function floorAt(x,z,h){
  for(const p of rooms){
   const inset=min(p.w-Math.abs(x-p.x),p.d-Math.abs(z-p.z))
   if(inset>0)return mix(h,max(h,p.height),ease(inset/.31))
  }
  return h
 }
 const fabric=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,side:THREE.DoubleSide,transparent:true,depthWrite:false})
 function sync(s,from){
  last=null
  const old=current
  old?.reveal(0)
  restoreRoof();rooms.length=0
  current=null
  if(!s||s.end||!s.site)return
  const layout=Layout.initial(s)
  for(const [i,p] of layout.entries())if(p.type==='cottage'){
   const [width,depth]=Layout.dimensions(p)
   rooms.push({x:p.x,z:p.z,w:width/2,d:depth/2,key:'cottageRoof'+i,height:Layout.base(s.site,p)+.04})
  }
  const rain=Skills.raining(s)
  if(!rain&&(!old||old.progress<=0))return
  const stock=['stock-wood','stock-stones'].map(id=>w.geo[id]?.userData).filter(Boolean)
  // A seat set up under a tarp is where a mild rainy day is spent. At night, in
  // the cold and in storms the camper keeps to the tent or shelter.
  const mild=s.turn%4!==3&&!(Game.climate(s).cold>14)&&!Game.blizzard?.(s)
  const near=mild&&Nearby.plan(s),seated=cover=>near.some(p=>Lounge.isSeat(p)&&!p.within&&Nearby.under(p,cover))
  const spot=Trail.refuge(s,from,stock,mild&&seated)
  if(!spot)return
  const {path,cover,x,z,yaw}=spot
  const key=JSON.stringify([s.map,s.site.x,s.site.z,s.site.seed,cover.type,cover.x,cover.z,cover.r,cover.cw,cover.cd,x,z])
  if(!rain&&key!==old.key)return
  const home=cover.type==='shelter',tent=!!cover.folding,cabin=cover.type==='cottage'
  const index=layout.findIndex(p=>p.type===cover.type&&p.x===cover.x&&p.z===cover.z)
  const roof=home?(tent?w.geo.camp:w.geo.shelterRoof):cabin?null:w.geo['extra'+index]
  const solid=roof?.material
  const deck=layout.find(p=>p.type==='deck'&&Math.abs(p.x-x)<=1&&Math.abs(p.z-z)<=1)
  const name=tent?'テント':cabin||cover.cottage?'コテージ':home?'シェルター':'タープ'
  const legs=[]
  let length=0
  for(let i=1;i<path.length;i++){
   const [a,b]=path[i-1],[c,d]=path[i],len=hypot(c-a,d-b)
   if(len<.0001)continue
   legs.push({a,b,c,d,len,begin:length,yaw:atan2(c-a,d-b)})
   length+=len
  }
  const travel=length/1.7,duration=travel+.62
  function reveal(f){
   if(!roof)return
   fabric.opacity=1-(tent?.81:.77)*f
   roof.material=f>.003?fabric:solid
  }
  function floor(a,b){
   const h=floorAt(a,b,w.ground(a,b))+.012
   if(!home)return deck?max(h,Layout.base(s.site,deck)+.05):h
   const g=w.roots().shelter
   return g?g.position.y-(b-g.position.z)*Math.tan(g.rotation.x)+(tent?.065:.148):h
  }
  function sample(progress,t,leaving=false){
   const d=min(length,progress*1.7),remain=length-d
   const sit=ease((progress-travel)/.62)
   const part=legs.find(p=>d<=p.begin+p.len)||legs.at(-1)
   const u=part?min(1,(d-part.begin)/part.len):1
   const a=part?mix(part.a,part.c,u):x,b=part?mix(part.b,part.d,u):z
   const enter=ease(1-remain/(home?1.84:1.05))
   const level=mix(floorAt(a,b,w.ground(a,b))+.012,floor(a,b),ease(enter*2))
   const heading=part?part.yaw+(leaving?Math.PI:0):yaw
   const turn=angle(heading,yaw,ease((.48-remain)/.48))
   const walk=min(1,d/.17,remain/.19)
   const duck=tent?ease((2-remain)/.53)*(1-sit)*.91:0
   const pose={walk,groundAt:(x,z)=>floorAt(x,z,w.ground(x,z)),step:(leaving?-d:d)*7.5,seated:sit,hat:s.bag.includes(8),
    bendDown:duck,lean:duck*.65+sit*(.09+.035*sin(t*1.7)),look:sin(t*.76)*.28,focus:.08*cos(t*1.28)}
   if(sit>0)for(const j of [-1,1])pose[j<0?'rightHand':'leftHand']=[.16*j,.243,.174,sit]
   reveal(enter)
   updateRoof(a,b)
   return {x:a,y:level,z:b,yaw:turn,pose}
  }
  current={...spot,key,rain,sample,reveal,duration,name,height:floor(x,z),
   progress:old?.key===key?min(duration,old.progress):0}
 }
 function frame(t,enabled,gesture){
  const q=current
  if(!q||!enabled){last=null;return false}
  const dt=last==null?0:max(0,t-last)
  last=t
  q.progress=max(0,min(q.duration,q.progress+(q.rain?dt:-dt)))
  const {x,y,z,yaw,pose}=q.sample(q.progress,t,!q.rain)
  if(gesture&&pose.seated>.98){
   pose.look=gesture.look??pose.look
   if(gesture.focus!=null)pose.focus=gesture.focus
   for(const key of ['leftHand','rightHand'])if(gesture[key]){
    const [a,b,c,f]=gesture[key]
    pose[key]=[a,max(.14,b-.786),c-.175,f??1]
   }
  }
  const root=w.actor.root
  root.position.set(x,y,z);root.rotation.set(0,yaw,0);w.actor.pose(t,pose)
  if(!q.rain&&!q.progress)current=null
  return true
 }
 return {sync,frame,updateRoof,restoreRoof,floorAt,get current(){return current}}
}

// Quiet activities can continue where the camper is already sitting.
function ShelteredActivity(kind,i){
 function pose(u,t){
  if(kind==='study')return Tablet.pose(i,u,t,true)
  const blend=Math.min(1,u*7,(1-u)*7),sip=Math.sin(Math.PI*u)**4
  const p={seated:1,lean:.11+.04*Math.sin(2*t),look:.23*Math.sin(t),focus:.05-.18*sip,
   leftHand:[.17,.235,.16],rightHand:[-.16,.23,.14]}
  if(kind==='moment'&&i===5){
   p.rightHand=[-.19-.11*blend,.23+.44*blend,.14-.23*blend]
   p.focus=-.23*blend
  }else if(kind==='pack'||kind==='cook'){
   p.tool=blend>.25?'snack0':''
   p.focus=.24*blend
   const lift=kind==='cook'?sip:0
   p.rightHand=[-.11+.08*lift,.27+.38*lift,.145-.118*lift]
   p.leftHand=[.16-.11*blend,.235+.08*blend,.14]
  }else{
   p.tool=blend>.25?'cup':'';p.angle=-.78*sip
   p.rightHand=[-.16+.103*sip,.244+.38*sip,.165-.137*sip]
  }
  return p
 }
 return {pose,dispose(){}}
}
