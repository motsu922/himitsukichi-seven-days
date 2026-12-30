// One serving follows the camper from the cooking spot to the last bite.
// All coordinates are in the same local metres as Camper's hand targets.
function CampMeal(w,s,p){
 const T=THREE,{sin,cos,PI,min,max}=Math,V=(...a)=>new T.Vector3(...a)
 const ease=x=>{x=max(0,min(1,x));return x*x*(3-2*x)}
 const [name,needs,,,hot]=Game.recipes[p.i],ids=Object.keys(needs).map(Number)
 const juice=name.includes('ジュース'),can=p.i===11
 const pot=/スープ|汁|煮込み|シチュー|ポタージュ|鍋|山煮|沢煮|トマト煮/.test(name)
 const fruit=/甘煮|果実煮|デザート|ボウル|ベリーの盛り合わせ|煮詰め|ピューレ|小鉢/.test(name)||p.i===26
 const deep=pot||can||fruit||/サラダ|ペースト|和え物|あえ/.test(name)
 const fork=!deep&&ids.some(i=>[2,4,5,9,17,22,25,26].includes(i))
 // Keep the spoon moving at a natural speed. The pauses belong to the
 // diner, so neither the walk nor the cooking animation is slowed down.
 const duration=juice?17:26
 const starts=juice?[1.8,5.15,9.15,12.55]:[1.8,5.45,8.96,13.72,17.38,21.04]
 const strokes=juice?[2.42,2.24,2.58,2.38]:[2.60,2.47,2.66,2.5,2.74,2.56]
 const bites=starts.length
 const biteAt=k=>(starts[k]+strokes[k]*.535)/duration
 const radius=juice?.065:can?.056:deep?.114:.133,height=juice?.144:can?.108:deep?.091:.037
 const geo=new Set(),mats=new Map()
 function group(parent,name){
  const g=new T.Group();g.name=name;parent.add(g);return g
 }
 const meal=group(w.actor.root,'Meal'),dish=group(meal,'MealDish')
 const tool=group(meal,'MealUtensil'),portions=[]
 meal.visible=false
 meal.userData.recipe=p.i
 function material(color){
  if(!mats.has(color)){
   const steel=color===0xd7dfdf||color===0x88999b
   mats.set(color,new T.MeshStandardMaterial({color,roughness:steel?.28:.56,metalness:steel?.53:.03}))
  }
  return mats.get(color)
 }
 function mesh(parent,g,color,x=0,y=0,z=0){
  geo.add(g)
  const m=new T.Mesh(g,material(color))
  m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;parent.add(m);return m
 }
 const ball=new T.SphereGeometry(1,12,8),cube=new T.BoxGeometry()
 function oval(g,c,x,y,z,a,b,d){
  const o=mesh(g,ball,c,x,y,z);o.scale.set(a,b,d);return o
 }
 function box(g,c,x,y,z,a,b,d){
  const o=mesh(g,cube,c,x,y,z);o.scale.set(a,b,d);return o
 }
 const ring=(r,y,color,d=.002)=>mesh(dish,new T.TorusGeometry(r,d,6,40),color,0,y).rotation.x=PI/2
 const enamel=0xffefcf,edge=0x245555,steel=0xd7dfdf
 // A hollow, rolled rim and a foot ring keep the dish readable when empty.
 const r=radius,h=height,b=juice||can?r*.96:deep?r*.57:r*.64
 const profile=[[0,.005],[b-.009,.005],[b-.008,0],[b,0],[b,.009],[min(r-.003,b+.006),h*.2],[r-.004,h*.76],[r,h-.004],[r,h],[r-.005,h],[r-.009,h*.77],[b-.003,.014],[0,.014]]
 mesh(dish,new T.LatheGeometry(profile.map(a=>new T.Vector2(...a)),40),can?steel:enamel)
 ring(r-.002,h,can?steel:edge,.003)
 if(can){
  for(let i=0;i<7;i++)ring(r-.002,.026+i*.009,0x88999b,.0016)
  ring(b,.009,steel)
 }else if(juice){
  const arc=new T.CatmullRomCurve3([V(.061,.113,0),V(.104,.108,0),V(.109,.052,0),V(.061,.03,0)])
  mesh(dish,new T.TubeGeometry(arc,18,.009,8),edge)
  for(let i=0;i<3;i++)ring(r-.003,.049+i*.008,i===1?0xe9824b:edge)
 }else{
  ring(r-.003,h*.76,edge,.0017)
  ring(r-.009,h*.77,0xcc823e,.0014)
 }
 const red=needs[22]||needs[38]||needs[39],dark=needs[37]||needs[11]||needs[16]
 const liquid=juice||can||pot||/甘煮|果実煮|煮詰め|ピューレ|ペースト/.test(name)
 const broth=liquid?mesh(dish,new T.CircleGeometry(1,40).rotateX(-PI/2),dark?0x702040:red?0xd44520:juice?0xe97748:needs[26]||needs[40]?0xffad32:needs[0]?0xc68644:needs[5]||can?0xa24517:0xe29434):null
 if(broth)broth.material.roughness=.24
 if(!juice){
  // +X runs from handle to tip. A metal ferrule and wooden scales on both sides.
  oval(tool,0x925734,-.145,0,0,.073,.009,.012)
  for(const x of [-.187,-.119])oval(tool,steel,x,.008,0,.0025,.002,.0025)
  box(tool,steel,-.054,0,0,.083,.006,.009)
  if(fork){
   box(tool,steel,-.013,0,0,.015,.005,.028)
   for(let j=-1;j<=1;j++)box(tool,steel,.006,0,.012*j,.031,.004,.003)
  }else{
   oval(tool,steel,0,0,0,.03,.008,.021)
   oval(tool,0x88999b,.003,.002,0,.025,.007,.018)
  }
 }
 // Batched, individually removable bites. Pick the actual recipe ingredients,
 // including region-specific berries and mushrooms, without using the game's RNG.
 function herb(g,x,y,z,a,c=0x78a236){
  const o=oval(g,c,x,y,z,.01,.004,.023)
  o.rotation.set(.22,a,-.18)
  oval(g,0xb2cf60,x,y+.003,z,.001,.0012,.021).rotation.copy(o.rotation)
 }
 function morsel(g,i,k){
  const sear=()=>{
   for(let j=-1;j<=1;j++)oval(g,0x65341f,j*.014,.0165,0,.002,.0017,.021).rotation.y=.26
  }
  if(i===4||i===5||i===6){
   const fish=i===4
   oval(g,fish?0xd39652:0x86371f,0,0,0,.043,.018,.031)
   oval(g,fish?0xffe8bb:0xd57740,0,.002,0,.041,.015,.03)
   if(fish){
    oval(g,0x6e6d5b,0,.002,.022,.033,.013,.012)
    for(let j=-2;j<=2;j++)oval(g,0xfff3d2,.012*j,.015,0,.0018,.002,.022).rotation.y=-.42
   }else if(!pot&&!can)sear()
   if(!pot)herb(g,.014,.02,.006,1)
  }else if(i===3||i===15||i>=27&&i<=33){
   for(let j=-1;j<=1;j+=2){
    const x=.016*j,z=.009*j
    oval(g,0xffe5b8,x,-.005,z,.009,.02,.009).rotation.z=.33*j
    oval(g,0xe2b879,x,.006,z,.021,.006,.02)
    oval(g,i===33?0x492618:i===28?0xb85c19:0x8b4d2b,x,.011,z,.022,.014,.021)
    if(i===3||i===27||i===15)for(const a of [-.8,.8])oval(g,0xffdea1,x,.024,z,.002,.0015,.016).rotation.y=a
   }
  }else if([1,7,8,12,18,19,21,24].includes(i)){
   for(let j=0;j<5;j++){
    const a=j*2.4
    oval(g,j%2?0x85b22d:0x508021,.019*cos(a),.004*j,.016*sin(a),.015,.009,i===24?.015:.03).rotation.set(.22,a,.21)
   }
   herb(g,0,.023,0,.9)
  }else if([10,11,16,20,22,34,35,37,38,39,40].includes(i)){
   for(let j=0;j<4;j++){
    const a=j*2.1,x=j===3?0:.02*cos(a),z=j===3?0:.018*sin(a),y=j===3?.022:0
    const c=[11,16,37].includes(i)?0x51264e:i===40?0xff941a:j%2?0xd72b19:0xb31f24
    oval(g,c,x,y,z,.017,.017,.017)
    if(i===20)oval(g,0xfff1df,x,y-.005,z,.017,.014,.017)
    oval(g,0xffc69a,x-.007,y+.011,z+.006,.003,.002,.002)
   }
   herb(g,.009,.039,.003,.85)
  }else if(i===25){
   oval(g,0xd88217,0,0,0,.035,.017,.018)
   for(let j=-2;j<=2;j++)for(let l=-2;l<=2;l++)
    oval(g,(j+2*l+k)%5?0xffc52f:0xc97414,.013*j,.016*cos(l*.72),.017*sin(l*.72),.008,.007,.008)
  }else if([2,9,17,23,26].includes(i)){
   const c=i===26?0x395729:i===23?0xba3e15:0x9d4429
   oval(g,c,0,0,0,.04,.023,.025)
   oval(g,i===26||i===23?0xff9627:0xffda73,0,.009,0,.038,.018,.023)
   if(!pot&&hot)for(const x of [-.013,.01])oval(g,0xad5a22,x,.026,0,.002,.002,.011).rotation.y=.43
  }else{
   for(let j=0;j<4;j++){
    const x=.018*cos(j*2.1),z=.019*sin(j*2.1),y=j===3?.018:0
    oval(g,i===13?0x85422a:0xc78142,x,y,z,.016,.012,.012).rotation.y=j
    oval(g,0xffd081,x,y+.007,z,.015,.006,.009).rotation.y=j
    oval(g,0x925431,x,y+.013,z,.012,.0014,.0014).rotation.y=j
   }
  }
 }
 // Merge each bite separately so the meal costs only three food draws.
 function batch(g){
  const pos=[],norm=[],colors=[],idx=[]
  for(const obj of [...g.children]){
   obj.updateMatrix()
   const m=obj.geometry.clone().applyMatrix4(obj.matrix),c=obj.material.color,n=pos.length/3
   pos.push(...m.attributes.position.array);norm.push(...m.attributes.normal.array)
   for(let i=0;i<m.attributes.position.count;i++)colors.push(c.r,c.g,c.b)
   for(const i of m.index.array)idx.push(n+i)
   m.dispose();obj.removeFromParent()
  }
  const geometry=new T.BufferGeometry()
  for(const [key,arr] of [['position',pos],['normal',norm],['color',colors]])geometry.setAttribute(key,new T.Float32BufferAttribute(arr,3))
  geometry.setIndex(idx)
  const m=mesh(g,geometry,0xffffff)
  m.material.vertexColors=true
 }
 if(!juice)for(let k=0;k<bites;k++){
  const g=group(meal,'MealBite'+k)
  const main=ids.filter(i=>i!==1)
  morsel(g,(main.length?main:ids)[k%(main.length||ids.length)],k)
  if(needs[1]||pot||name.includes('サラダ'))herb(g,-.006,.023,.01,1.2+k)
  if(needs[0]&&ids.length>1)oval(g,0xe7aa55,.025,.015,-.008,.014,.009,.009)
  batch(g)
  portions.push(g)
 }
 const garnish=pot?group(dish,'MealSeasoning'):null
 if(garnish){
  // A few oil beads and chopped greens float down with the broth.
  for(let j=0;j<26;j++){
   const a=j*2.4,d=.092*Math.sqrt((j+.5)/26),x=d*cos(a),z=d*sin(a)
   if(j%3===1)box(garnish,0x638031,x,.001,z,.005,.0008,.011).rotation.y=a
   else oval(garnish,j%3?0xffca74:0xffe1a9,x,.0006,z,.003+.001*cos(j),.0009,.003+.001*sin(j))
  }
  batch(garnish)
 }
 const mist=[]
 if(hot){
  // Small translucent wisps drift above the hot serving even on the walk.
  const size=32,pixels=new Uint8Array(size*size*4)
  for(let i=0;i<size*size;i++){
   const x=(i%size-15.5)/16,y=(Math.floor(i/size)-15.5)/16
   pixels.set([255,250,229,255*max(0,1-x*x-y*y)**3],i*4)
  }
  const map=new T.DataTexture(pixels,size,size);map.needsUpdate=true
  for(let i=0;i<6;i++){
   const m=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false}))
   mist.push(m);dish.add(m)
  }
 }
 function animate(q,t,progress,finish=0){
  const k=min(bites-1,Math.floor(progress)),v=progress-k
  const window=(a,b)=>ease((v-a)/(b-a))
  const lift=window(.17,.52)*(1-window(.61,.93)),take=window(.12,.23)
  const swallow=window(.52,.61),remain=1-(k+swallow)/bites
  const bend=q.bendDown||0,sit=q.seated||0,walk=q.walk||0,step=q.step||0
  const y=1.216-.447*bend-.786*sit+.006*sin(t*3)-.025*walk-.012*walk*sin(step)**2
  const z=.367-.15*bend-.175*sit
  meal.visible=finish<1
  meal.userData.remaining=remain
  meal.userData.bites=k+(swallow>=1?1:0)
  const level=.015+(h-(juice?.038:.026))*remain
  const tilt=juice?-min(.83,Math.atan2(h-level,r-.008))*lift:0
  if(broth){
   broth.visible=remain>.01
   broth.position.y=level
   const inner=juice||can?r-.008:level<h*.77?b-.002+(r-b-.006)*(level-.014)/(h*.77-.014):r-.008+.004*(level-h*.77)/(.23*h)
   broth.scale.set(inner,1,inner)
   if(garnish){
    garnish.visible=broth.visible
    garnish.position.y=level
    garnish.scale.setScalar(inner*10)
    garnish.rotation.y=.17*sin(t)
   }
   if(juice){
    // Gravity keeps juice level as the rim reaches the lips. Clip the
    // far edge against the inside floor rather than spilling below it.
    const positions=broth.geometry.attributes.position
    for(let j=0;j<positions.count;j++)positions.setY(j,max(.013-level,inner*positions.getZ(j)*Math.tan(tilt)))
    positions.needsUpdate=true
    broth.geometry.computeVertexNormals()
   }
  }
  for(let i=0;i<mist.length;i++){
   const m=mist[i],a=(t*.85+i/6)%1
   m.position.set(.04*cos(i*2.4)+.02*sin(6*a+i),h+.016+.149*a,.032*sin(i*2.4))
   m.scale.set(.048+a*.04,.074+a*.055,1)
   m.material.opacity=.22*remain*sin(a*PI)
  }
  q.leftHand=[];q.rightHand=[]
  q.leftPalm=[-.57,0,-1.07];q.rightPalm=[-.45,0,-.95]
  const base=V(.055+.009*sin(step)*walk,y+.048*lift-.121*finish-.058*(q.pause||0),z+.035*walk)
  const grip=(arr,pt)=>pt.toArray(arr)
  const place=mouth=>{
   dish.position.copy(base)
   if(juice){
    // Tilt about the near lip of the mug. The hands follow both sides of it.
    dish.rotation.x=tilt
    const offset=v=>v.applyQuaternion(dish.quaternion)
    dish.position.lerp(mouth.clone().sub(offset(V(0,h,-r))),lift)
    grip(q.leftHand,offset(V(.105,.064,.006)).add(dish.position))
    grip(q.rightHand,offset(V(-.104,.04,-.004)).add(dish.position))
    q.leftPalm=[-.4-.7*lift,0,-.36];q.rightPalm=[-.72,0,1.12]
    return
   }
   grip(q.leftHand,base.clone().add(V(b,-.044,-.01)))
   const rest=V(-.067,h+.061,.021).add(base)
   const spread=can?.42:deep?.78:1
   const point=i=>{
    // Work from the front rim towards the far side, alternating sides.
    const a=[2,1,0,3,5,4][i]*PI/3
    const rad=.068*spread
    return V(cos(a)*rad,liquid?level+.004:deep?.049:.035,sin(a)*rad).add(base)
   }
   const scoop=point(k)
   scoop.y-=.014
   tool.position.copy(rest).lerp(scoop,window(0,.15)*(1-window(.66,.95)))
   tool.position.lerp(mouth.clone().add(V(-.003,-.015,.015)),lift)
   tool.position.y+=.039*sin(lift*PI)
   const scoopAngle=can?.93:deep?.66:.52
   tool.rotation.set(0,-.18+.94*lift,-scoopAngle+(scoopAngle+.27)*lift,'YXZ')
   grip(q.rightHand,V(-.144,.012,0).applyQuaternion(tool.quaternion).add(tool.position))
   q.rightPalm=[-.68+.48*lift,-.39*lift,-.81]
   for(let i=0;i<bites;i++){
    const g=portions[i]
    g.visible=i>k||i===k&&swallow<1
    if(!g.visible)continue
    const up=i===k?take:0
    g.position.copy(point(i)).lerp(tool.position.clone().add(V(0,.015,0)),up)
    g.rotation.y=(i-1)*.32+up*.41
    g.scale.setScalar((spread*.78+.012+(.45-spread*.78)*up)*(i===k?1-swallow:1))
   }
  }
  // Resolve again after the torso and head have moved, before elbow IK.
  place(V(0,y+.34,z-.14))
  if(lift>0)q.atMouth=place
  return q
 }
 function carry(q,t){
  q.gaze=-.39
  return animate(q,t,0)
 }
 function pose(u,t){
  const elapsed=u*duration,timeLeft=duration-elapsed
  const sit=p.seat?ease(elapsed/1.4)*ease(timeLeft/1.4):0
  let k=0
  while(k+1<bites&&elapsed>=starts[k+1])k++
  const age=elapsed-starts[k],span=strokes[k],v=max(0,min(1,age/span))
  const progress=k+v
  const open=ease((v-.38)/.12)*ease((.66-v)/.10)
  const bite=ease((v-.16)/.34)*ease((.9-v)/.28)
  const since=age-.61*span,next=(starts[k+1]??duration)-elapsed
  const chew=ease(since/.23)*ease((1.76-since)/.42)
  const jaw=.5+.5*cos(since*PI*3.55)
  // Between bites the bowl comes down, the camper chews and looks up.
  const pause=ease((since-.36)/.8)*ease(next/.64)*ease(timeLeft/1.6)
  const relish=ease((since-.48)/.94)*ease(next/.87)*ease(timeLeft/1.82)
  const glance=[-.13,.18,-.36,.12,.22,-.16][k]*relish
  const sigh=.017*sin(2.45*elapsed)*pause
  const q={seated:p.sheltered?1:0,bendDown:sit,chair:p.seatHeight?sit:0,pause,
   lean:.09+.095*bite-.13*relish+sigh,look:.096-.12*bite+.037*sin(t)+glance,
   focus:.41-(juice?.55:.22)*bite+(juice?.015:.034)*chew*jaw-.44*relish+sigh,
   mouth:juice?.23*open:.98*open+.16*jaw*chew,gaze:-.845+.16*bite+.39*relish}
  const out=ease(1-timeLeft/1.1)
  animate(q,t,progress,out)
  meal.visible=u>0&&u<1
  return q
 }
 function dispose(){
  meal.removeFromParent()
  geo.forEach(g=>g.dispose())
  mats.forEach(m=>m.dispose())
  mist[0]?.material.map.dispose()
  mist.forEach(m=>m.material.dispose())
 }
 return {pose,carry,dispose,duration,bites,biteAt}
}
