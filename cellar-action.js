// Props are in Camper's local metres. The wrists, tools and mouth all
// track the same anchors, including during an accelerated or resumed job.
function CellarAction(w,s,p){
 const i=p.i,T=THREE,{sin,cos,PI,min,max}=Math,V=(...a)=>new T.Vector3(...a)
 const ease=x=>{x=min(1,max(0,x));return x*x*(3-2*x)}
 const phase=(u,a,b)=>ease((u-a)/(b-a))
 const title=Cellar.name(i),fish=(i==='smokeEat'?Cellar.info(s,'smoke').stock?.food:s.cellar?.smoke?.food)===4
 // The existing meal rig picks real pieces from the plate and tracks the
 // camper's lips. Give the smoked pieces a darker, amber crust.
 if(i==='smokeEat'){
  const plate=CampMeal(w,s,{...p,i:fish?2:4,savor:true})
  for(const bite of plate.dish.parent.children)if(bite.name.startsWith('MealBite')){
   for(const part of bite.children)part.material.color.setRGB(.79,.57,.42)
  }
  return {...plate,pose(u,t){
   const q=plate.pose(u,t)
   q.task=q.savoring?'ひと口を味わう':q.aroma?'香りを楽しむ':title
   return q
  }}
 }
 const geo=new Set(),mats=new Map(),maps=[],batches=[]
 const add=(parent,x=0,y=0,z=0)=>{
  const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g
 }
 const root=add(w.actor.root)
 root.name='Cellar-'+i
 root.visible=false
 const walnut=0x814929,oak=0xb67640,grain=0xc88c55,enamel=0xe4e2ce,
  iron=0x323637,steel=0x969d9c,copper=0xc46a38,brass=0xd2a44c,
  coffee=0x3b190c,wine=0x791433
 function mat(c){
  if(!mats.has(c)){
   const metal=[iron,steel,copper,brass].includes(c),wet=[wine,coffee].includes(c)
   const m=new T.MeshStandardMaterial({color:c,metalness:metal?.53:0,roughness:wet?.2:metal?.34:.57})
   if(globalThis.CampSurfaces){
    if(metal)CampSurfaces.detail(m,'steel',1)
    if([oak,grain,walnut].includes(c))CampSurfaces.detail(m,'wood',1)
   }
   mats.set(c,m)
  }
  return mats.get(c)
 }
 const sphere=new T.SphereGeometry(1,12,8),cube=new T.BoxGeometry(),rod=new T.CylinderGeometry(1,1,1,12)
 function mesh(parent,g,c,x=0,y=0,z=0){
  const m=new T.Mesh(g,mat(c))
  geo.add(g);m.position.set(x,y,z);parent.add(m)
  m.receiveShadow=true
  return m
 }
 function oval(g,c,x,y,z,a,b,d){
  const m=mesh(g,sphere,c,x,y,z);m.scale.set(a,b,d);return m
 }
 function box(g,c,x,y,z,a,b,d){
  const m=mesh(g,cube,c,x,y,z);m.scale.set(a,b,d);return m
 }
 function tin(g,c,r,h,y,b=r,open=false){
  const item=mesh(g,new T.CylinderGeometry(r,b,h,24,1,open),c,0,y)
  if(open)item.material.side=T.DoubleSide
  return item
 }
 function ring(g,c,r,y,d=.005){
  const m=mesh(g,new T.TorusGeometry(r,d,6,24),c,0,y)
  m.rotation.x=PI/2;return m
 }
 const up=V(0,1,0)
 function ends(m,a,b,r){
  const line=V().subVectors(b,a)
  m.position.copy(a).lerp(b,.5);m.scale.set(r,max(.0001,line.length()),r)
  m.quaternion.setFromUnitVectors(up,line.normalize())
 }
 function bar(g,c,a,b,r=.012){
  const m=mesh(g,rod,c);ends(m,V(...a),V(...b),r);return m
 }
 // One draw for a full basket. Individual squash and pigment variation
 // survive save/resume without touching the game random-number stream.
 function grains(g,n,c,r,y,size=.017,bean=false){
  const shape=bean?sphere.clone():sphere
  if(bean){
   // Press the central seam into one side of a shared bean mesh. Its
   // furrow remains dark when the pan catches a glint from the fire.
   const a=shape.attributes.position,shades=[]
   for(let j=0;j<a.count;j++){
    const x=a.getX(j),h=a.getY(j),z=a.getZ(j)
    const crease=h>0?max(0,1-7*Math.abs(x))*h:0
    const f=1-.91*crease
    a.setXYZ(j,x+.15*h*z,h-.49*crease,z)
    shades.push(f,f,f)
   }
   shape.setAttribute('color',new T.Float32BufferAttribute(shades,3));shape.computeVertexNormals()
   mat(c).vertexColors=true
  }
  const pool=new T.InstancedMesh(shape,mat(c),n),m=new T.Object3D()
  geo.add(shape);batches.push(pool);g.add(pool)
  for(let j=0;j<n;j++){
   const a=2.4*j,l=Math.sqrt((j+.5)/n)*r
   m.position.set(l*cos(a),y+size*.35*cos(3*j),l*sin(a))
   m.scale.set(size,bean?.56*size:size,bean?1.4*size:size)
   m.rotation.set(.27*cos(j),j*1.31,.43*sin(j));m.updateMatrix()
   pool.setMatrixAt(j,m.matrix)
   pool.setColorAt(j,new T.Color().setScalar(.78+.22*cos(j*2)))
  }
  return pool
 }
 function wisps(g,y,size=1,haze=false){
  const tex=CampMealFinish(T,maps).vapour()
  const sprites=Array.from({length:haze?8:4},()=>{
   const m=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,depthWrite:false}))
   g.add(m);mats.set(m,m.material);return m
  })
  return (t,intensity)=>{
   for(let j=0;j<sprites.length;j++){
    const m=sprites[j],v=(t*(haze?.34:.58)+j/sprites.length)%1
    m.scale.set((.053+.17*v)*size,(.103+.19*v)*size,1)
    m.material.opacity=intensity*sin(PI*v)
    m.material.rotation=.27*cos(j+6*v)
    m.position.set(size*(.048*sin(j+5*v)+.12*v*v),y+(.03+.40*v)*size,.043*size*cos(j+4*v))
   }
  }
 }
 function dispose(){
  root.removeFromParent();batches.forEach(b=>b.dispose())
  geo.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());maps.forEach(m=>m.dispose())
 }
 let previous=-1
 function cue(u,at,name,gain=.68){
  if(previous>=0&&u-previous<.047&&previous<at&&u>=at&&u<1&&typeof CampAudio!=='undefined')CampAudio.cue(name,gain)
 }
 function cup(g,red){
  if(red){
   tin(g,steel,.046,.01,.005)
   tin(g,brass,.009,.069,.042)
   tin(g,copper,.07,.045,.092,.024)
   tin(g,copper,.059,.071,.15,.07,true)
   ring(g,brass,.059,.186,.004)
  }else if(typeof CampScore!=='undefined'&&CampScore.owns(s,'mug')){
   g.add(w.actor.titaniumMug())
  }else{
   tin(g,enamel,.061,.117,.059,.056,true)
   tin(g,iron,.056,.005,.003)
   ring(g,iron,.062,.118,.005)
   ring(g,0x347372,.059,.031,.008)
   const ear=ring(g,enamel,.035,.064,.008)
   ear.rotation.x=0;ear.position.x=.075
  }
  return tin(g,red?wine:coffee,.057,.004,red?.182:.114)
 }
 if(i==='wineDrink'||p.dining){
  const red=i==='wineDrink',duration=red?20:18,h=red?.186:.118
  const mug=add(root),drink=cup(mug,red),steam=red?null:wisps(mug,h,.62)
  function hold(q,t,lift=0,aroma=0,consumed=0){
   const y=1.16-.447*(q.bendDown||0)-.786*(q.seated||0)+.008*sin(t*3)+.157*aroma
   const z=.354-.15*(q.bendDown||0)-.175*(q.seated||0)-.023*aroma
   drink.position.y=h-.004-.045*consumed
   drink.visible=consumed<.99
   steam?.(t,.36*(1-consumed))
   mug.rotation.x=-(.42+.33*consumed)*lift
   // Counter-tilt the liquid surface as the cup pivots about the rim.
   drink.rotation.x=-mug.rotation.x
   drink.position.y=min(drink.position.y,h-.005-.058*sin(drink.rotation.x))
   q.rightHand=[];q.leftHand=[]
   q.leftPalm=[-.42-.69*lift,0,-.36];q.rightPalm=[-.69,0,1.17]
   function align(mouth){
    const point=(x,y,z)=>V(x,y,z).applyQuaternion(mug.quaternion)
    mug.position.set(.031,y,z)
    mug.position.lerp(mouth.clone().sub(point(0,h,-.058)),lift)
    point(.101,red?.090:.067,.015).add(mug.position).toArray(q.leftHand)
    point(red?-.044:-.099,red?.045:.042,0).add(mug.position).toArray(q.rightHand)
   }
   align(V(0,y+.33,z-.14))
   if(lift)q.atMouth=align
  }
  return {duration,dispose,carry(q,t){root.visible=true;q.gaze=-.46;hold(q,t)},pose(u,t){
   const a=u*duration,remain=duration-a,start=3.45,span=(duration-4)/3
   const k=min(2,max(0,Math.floor((a-start)/span))),age=a-start-k*span
   const sip=ease(age/1.25)*ease((2.88-age)/1.1),swallow=ease((age-1.2)/.6)
   const aroma=ease((a-1.16)/1.21)*ease((3.64-a)/.96)
   const peace=ease((age-2.12)/1.23)*ease((span-age)/1.04)*ease(remain/1.3)
   const sit=p.seat?ease(a/1.4)*ease(remain/1.4):0
   const q={task:aroma?'香りを楽しむ':red?title:'コーヒーを味わう',hat:p.hat,
    seated:p.sheltered?1:0,bendDown:sit,chair:p.seatHeight?sit:0,
    bliss:peace+.32*aroma,eyesClosed:.95*(aroma+peace),mouth:.17*sip,
    lean:.08+.093*aroma-.11*peace,focus:.33-.5*sip-.35*peace+.12*aroma,
    gaze:-.8+.14*sip+.54*peace,look:.066*sin(t)+.19*peace}
   hold(q,t,sip,aroma,(k+swallow)/3)
   root.visible=u>0&&u<1
   for(let n=0;n<3;n++)cue(u,(start+span*n+1.32)/duration,'sip')
   previous=u
   return q
  }}
 }

 const fire=p.hearth,seat=p.sheltered?1:0
 const Y=fire?p.hearthY-p.y+.52:p.surface==null?.86-.67*seat:p.surface-p.y
 const Z=fire?Math.hypot(p.faceX-p.x,p.faceZ-p.z):.547-.25*seat
 const station=add(root,0,Y,Z)
 if(fire){
  // Anchor to the installed fire bed. Leave enough room for the logs
  // and use a long handle so the camper can work from outside the rim.
  for(const j of [-1,1]){
   for(const k of [-1,1])bar(station,iron,[j*.223,-.53,k*.2],[j*.223,-.014,k*.15],.016)
   bar(station,iron,[j*.223,-.025,-.18],[j*.223,-.025,.18])
  }
  for(const d of [-.13,0,.13])bar(station,steel,[-.247,-.011,d],[.247,-.011,d])
 }else{
  box(station,grain,0,.014,0,.526,.028,.338)
  if(p.surface==null&&!seat){
   for(const x of [-.178,.178])for(const j of [-1,1])
    bar(station,walnut,[x,-Y,j*.18],[x,0,-j*.116],.018)
   bar(station,iron,[-.202,-Y/2,.032],[.202,-Y/2,.032],.019)
  }
 }
 const hand=(x,y,z)=>[x,Y+y,Z+z]
 function food(g,isFish,smoked){
  if(isFish){
   oval(g,smoked?0xb26931:0x70959a,0,0,0,.151,.039,.051)
   oval(g,smoked?0xdf934b:0xd1cdc0,.004,.004,-.02,.134,.031,.038)
   for(const sign of [-1,1])oval(g,smoked?0x954520:0x506466,-.153,0,sign*.027,.052,.01,.022).rotation.y=sign*.57
   oval(g,0x191c19,.095,.032,-.015,.009,.006,.009)
  }else for(const k of [-1,0,1]){
   const row=add(g,0,0,k*.059)
   oval(row,smoked?0x843816:0xb4443c,0,0,0,.137,.024,.04)
   oval(row,smoked?0xefaf6c:0xf4d5ad,0,.01,-.022,.123,.012,.014)
  }
  for(let j=-1;j<=1;j++)box(g,smoked?0x51240b:0xf0c799,j*.042,.034,0,.009,.004,.081).rotation.y=-.31
 }
 function press(){
  tin(station,oak,.167,.182,.119,.143,true)
  ring(station,iron,.151,.069,.009);ring(station,iron,.165,.171,.009)
  ring(station,grain,.167,.215,.009)
  const fruit=grains(station,43,0x603453,.133,.227,.021)
  const must=tin(station,wine,.158,.005,.212),tool=add(station)
  tin(tool,walnut,.055,.092,.046);tin(tool,grain,.019,.277,.182)
  return (q,u,t)=>{
   const angle=14*PI*u,v=(.5+.5*cos(angle))
   tool.position.set(.058*sin(angle/2),.172+.082*v-.038*u,.06*cos(angle/2))
   fruit.position.y=.031*u
   must.position.y=.212+.009*u
   fruit.scale.y=1-.29*u
   q.rightHand=hand(tool.position.x,tool.position.y+.212,tool.position.z)
   q.leftHand=hand(.192,.172,-.035);q.rightGrip=1
   q.lean+=.14*(1-v)*q.work;q.shift-=.019*sin(angle*.5);q.twist+=.095*sin(angle*.5)
   for(let j=0;j<7;j++)cue(u,(j+.5)/7,'stir')
  }
 }
 function bottle(){
  const glass=add(station,.087,.03,-.015),jar=add(station),green=0x24413b
  tin(glass,green,.053,.17,.085)
  tin(glass,green,.022,.046,.193,.053)
  tin(glass,green,.022,.086,.259)
  ring(glass,green,.024,.30)
  tin(glass,enamel,.054,.076,.094)
  tin(glass,brass,.055,.008,.068)
  const stopper=tin(glass,grain,.018,.042,.325)
  tin(jar,0x5c241f,.089,.17,0)
  tin(jar,0x81402c,.031,.065,.117,.089)
  ring(jar,brass,.034,.151)
  ring(jar,walnut,.091,-.045)
  const liquid=mesh(station,rod,wine)
  return (q,u)=>{
   const lift=phase(u,.03,.28)*phase(u,.79,.62)
   const pour=phase(u,.18,.33)*phase(u,.70,.567)
   const close=phase(u,.765,.91)
   jar.rotation.z=-1.88*pour
   const tip=V(0,.154,0).applyQuaternion(jar.quaternion)
   jar.position.set(-.124,.116+.318*lift,0)
   jar.position.lerp(V(.087,.426,-.015).sub(tip),pour)
   const from=tip.add(jar.position)
   ends(liquid,from,V(.087,.335,-.015),.006)
   liquid.visible=pour>.88
   q.rightHand=hand(jar.position.x-.045,jar.position.y+.018,jar.position.z-.038)
   stopper.visible=u>.744
   stopper.position.y=.398-.096*close
   const cap=phase(u,.64,.806)
   q.leftHand=hand(.163-.063*cap,.169+(.311-.09*close)*cap,-.027)
   cue(u,.30,'water');cue(u,.49,'water');cue(u,.902,'clink')
  }
 }
 function salt(){
  const fillet=add(station,0,.061,0)
  food(fillet,i==='smokeFish',false)
  const shaker=add(station)
  tin(shaker,enamel,.034,.117,0)
  tin(shaker,steel,.035,.025,-.054)
  const dots=grains(shaker,22,0xfff4e1,.044,0,.003)
  const dust=grains(station,33,0xfff7ed,.104,.102,.0032)
  dust.scale.z=.43
  return (q,u,t)=>{
   const phase=u*PI*5,a=.5+.5*sin(19*PI*u)
   shaker.position.set(-.11*cos(phase),.29+.046*a,-.015+.02*cos(phase*1.4))
   shaker.rotation.z=-.29+.23*a
   dots.visible=u>.07&&u<.93
   dots.position.y=-.077-(.113+.045*a)*((9*u)%1)
   dust.count=Math.round(33*u)
   q.rightHand=hand(shaker.position.x-.04,shaker.position.y+.013,shaker.position.z)
   q.leftHand=hand(.175,.079,-.034);q.rightGrip=1;q.twist+=.13*cos(phase)
   for(let j=1;j<9;j++)cue(u,j/9,'rustle',.54)
  }
 }
 function smoker(){
  const drum=add(station)
  tin(drum,iron,.226,.244,.122)
  ring(drum,steel,.224,.023,.008);ring(drum,steel,.224,.238,.009)
  tin(drum,0x242123,.219,.007,.245)
  for(let j=-3;j<=3;j++){
   const z=.055*j,d=Math.sqrt(.044-z*z)
   bar(drum,steel,[-d,.257,z],[d,.257,z],.005)
  }
  food(add(drum,0,.294,0),fish,true)
  const hood=add(drum,0,.253,.217),cover=add(hood,0,0,-.217)
  tin(cover,iron,.196,.116,.058,.23)
  tin(cover,steel,.042,.055,.142)
  tin(cover,0x191818,.036,.005,.171)
  for(const k of [-1,1])bar(cover,copper,[k*.13,.065,0],[k*.13,.121,0],.013)
  bar(cover,walnut,[0,.089,-.189],[0,.089,-.536],.019)
  const haze=wisps(cover,.186,1.43,true),escape=wisps(drum,.287,1.35,true)
  return (q,u,t)=>{
   const open=phase(u,.18,.02)+phase(u,.73,.87)*phase(u,.998,.931)
   hood.rotation.x=.83*open
   const tip=V(0,.089,-.734).applyQuaternion(hood.quaternion).add(hood.position)
   haze(t,.44*(1-open));escape(t,.52*open)
   q.rightHand=hand(tip.x-.037,tip.y,tip.z);q.rightGrip=1
   q.leftHand=[.257,.84,.18]
   q.lean+=.09*open*q.work
   q.focus=.18+.12*open
   cue(u,.178,'clink');cue(u,.76,'smokeLid',.92);cue(u,.987,'clink')
  }
 }
 function drying(){
  const tray=add(station,.055,.038,0)
  tin(tray,oak,.139,.026,.009)
  ring(tray,grain,.137,.036,.01)
  const beans=grains(tray,59,0xc5b472,.119,.038,.011,true)
  const cherries=grains(station,20,0xc03120,.055,.055,.015)
  cherries.position.x=-.168
  return (q,u)=>{
   const n=u*7,d=n%1,lift=sin(PI*d),sweep=phase(d,.08,.42)*phase(d,.93,.58)
   cherries.count=max(0,20-3*Math.floor(n+.4))
   beans.count=min(59,4+8*Math.floor(n+.5))
   q.rightHand=hand(-.169+.209*sweep,.131+.088*lift,-.021+.059*sin(4*PI*u))
   q.leftHand=hand(.174,.104+.015*lift,-.035)
   q.twist+=.085*lift
   for(let j=0;j<7;j++)cue(u,(j+.53)/7,'rustle')
  }
 }
 function roast(){
  const pan=add(station)
  tin(pan,iron,.21,.045,.026,.18)
  tin(pan,0x222426,.203,.008,.052)
  ring(pan,steel,.207,.056,.008)
  bar(pan,iron,[0,.04,-.172],[-.12,.205,-.654],.019)
  bar(pan,walnut,[-.078,.15,-.47],[-.12,.205,-.654],.028)
  const seeds=grains(pan,83,0xc8b972,.161,.074,.014,true)
  const vapour=wisps(pan,.061,1.04)
  const fresh=new T.Color(0xc8b972),brown=new T.Color(0x542714)
  return (q,u,t)=>{
   const a=26*PI*u,shake=phase(u,0,.1)*phase(u,1,.91)
   pan.position.z=.058*sin(a)*shake
   pan.position.y=.038*(1+cos(a))*shake
   pan.rotation.x=-.09*cos(a)*shake
   seeds.position.z=-.025*sin(a-.48)*shake
   seeds.position.y=.019*max(0,cos(a-.55))*shake
   seeds.rotation.y=u*3.2
   seeds.material.color.copy(fresh).lerp(brown,phase(u,.18,.91))
   vapour(t,.28*phase(u,.37,.81))
   const grip=V(-.111,.187,-.588).applyQuaternion(pan.quaternion).add(pan.position)
   q.rightHand=hand(grip.x,grip.y,grip.z);q.rightGrip=1
   q.leftHand=[.253,.79,.18]
   q.forward+=.033*sin(a)
   for(let j=0;j<13;j++)cue(u,(j+.3)/13,'rustle',.7)
   for(const v of [.547,.632,.66,.773,.861,.912])cue(u,v,'roast',.82)
   cue(u,.87,'clink')
  }
 }

 function brew(){
  const kettle=add(root),mill=add(root),mug=add(root),filter=add(mug,0,.121)
  const drink=cup(mug,false)
  tin(filter,copper,.084,.096,.048,.023)
  tin(filter,0x53301e,.079,.008,.095)
  ring(filter,enamel,.085,.098)
  tin(mill,walnut,.057,.163,.08)
  tin(mill,brass,.058,.021,.049)
  tin(mill,iron,.071,.055,.173,.057)
  tin(mill,steel,.012,.062,.224)
  const crank=add(mill,0,.25)
  bar(crank,steel,[0,0,0],[.104,0,0],.008)
  oval(crank,oak,.104,.022,0,.021,.032,.021)
  tin(kettle,copper,.091,.165,.09,.127)
  tin(kettle,iron,.09,.018,.18)
  tin(kettle,brass,.021,.022,.2)
  bar(kettle,copper,[.082,.044,0],[.158,.131,0],.018)
  bar(kettle,copper,[.158,.131,0],[.202,.131,0],.014)
  // Fold the long stove grip towards the side for a close pour. The
  // hand follows its wooden sleeve, safely away from the face.
  const stem=mesh(kettle,rod,iron),sleeve=mesh(kettle,rod,walnut)
  const stream=mesh(root,rod,coffee),mist=wisps(kettle,.19,.86),heat=wisps(mug,.158,.72)
  return (q,u,t)=>{
   const grind=phase(u,.03,.09)*phase(u,.308,.25),change=phase(u,.275,.37)
   const reach=phase(u,.247,.385),lift=phase(u,.386,.51)*phase(u,.978,.846)
   const pour=phase(u,.512,.595)*phase(u,.847,.781),full=phase(u,.532,.841)
   const a=2*PI*8*min(u/.28,1),shake=.009*cos(a)*grind
   mill.visible=change<1
   mill.position.set(.027+shake,1.001-.176*change,.36-.02*change)
   mill.scale.setScalar(1-change)
   crank.rotation.y=a
   const turning=V(.104,.278,0).applyQuaternion(crank.quaternion).add(mill.position)
   mug.visible=change>0
   mug.scale.setScalar(change)
   mug.position.set(.087-.052*full,.947+.185*full,.361)
   drink.visible=full>0
   filter.scale.setScalar(1-phase(u,.838,.943))
   filter.visible=u<.943
   mist(t,.3*(1-pour));heat(t,.46*full)
   kettle.rotation.z=-.75*pour
   const spout=V(.202,.131,0).applyQuaternion(kettle.quaternion)
   const tilt=V(.012*cos(u*63),.307,.012*sin(u*63)).add(mug.position).sub(spout)
   kettle.position.set(-.064,Y+.004,Z-.13)
   kettle.position.lerp(tilt,lift)
   ends(stream,spout.add(kettle.position),mug.position.clone().add(V(0,.213,0)),.0045)
   stream.visible=pour>.69
   const base=V(-.081,.132,0),tip=V(-.107,.352,-.584).lerp(V(-.252,.093,-.103),lift)
   const grip=base.clone().lerp(tip,.824)
   ends(stem,base,tip,.015);ends(sleeve,base.lerp(tip,.67),tip,.024)
   grip.applyQuaternion(kettle.quaternion).add(kettle.position)
   q.leftHand=V(.093+shake,1.094,.36).lerp(mug.position.clone().add(V(.103,.067,.003)),change).toArray()
   q.rightHand=turning.lerp(grip,reach).toArray()
   q.rightGrip=1;q.rightPalm=[-.53,0,-.7]
   const reachPot=reach*(1-lift)
   q.lean=(.104+.34*reachPot+.03*grind)*q.work
   q.bendDown=.33*reachPot*q.work
   q.forward=.09*reachPot
   q.twist=.05*sin(a)*grind
   q.workAim=q.leftHand
   q.task=u<.303?'豆を挽く':u<.50?title:'ゆっくり注ぐ'
   q.gaze=-.87+.38*pour
   for(let j=0;j<8;j++)cue(u,.035*j+.015,'grind',.82)
   cue(u,.381,'clink')
   for(const v of [.57,.65,.734])cue(u,v,'pour',.76)
  }
 }
 const routines={wineStart:[press,12],wineBottle:[bottle,10],smokeFish:[salt,9],smokeMeat:[salt,9],
  smokeFire:[smoker,17],coffeeDry:[drying,11],coffeeRoast:[roast,16],coffeeBrew:[brew,17]}
 const [create,duration]=routines[i],animate=create()
 return {duration,dispose,pose(u,t){
  root.visible=u>0&&u<1
  const blend=phase(u,0,.076)*phase(u,1,.934)
  const q={task:title,hat:p.hat,seated:seat,work:blend,workAim:hand(0,.12,0),
   bendDown:fire?.37*blend:0,gaze:fire?-.634:-.86,
   lean:(fire?.48:seat?.08:.276)*blend,focus:.265,
   shift:.016*sin(t*2),forward:fire?.104:.038,twist:.024*sin(t*1.63),
   rightPalm:[-.71,0,-.85],leftPalm:[-.73,0,.83]}
  animate(q,u,t)
  q.rightHand[3]=blend;q.leftHand[3]=blend
  previous=u
  return q
 }}
}
