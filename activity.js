// One stop on the trail. Geometry stays in the world's scene as the hiker approaches and leaves.
function FieldActivity(w,kind,s,stop){
 const T=THREE,{sin,cos,PI,hypot,max,min}=Math,{log,box,rod,blob,quad,tri,stoneMesh}=w
 const {x,y,z,angle,faceX,faceY,faceZ}=stop
 const d=hypot(faceX-x,faceZ-z),h=faceY-y
 const site=new T.Group(),meshes=[],materials=[]
 site.position.set(x,y,z);site.rotation.y=angle
 w.scene.add(site)
 // Work in the hiker's frame, +Z towards the resource. Sample the slope under each prop.
 const ground=(a,b)=>stop.ground?stop.ground(x+a*cos(angle)+b*sin(angle),z+b*cos(angle)-a*sin(angle))-y:h*b/max(.1,d)
 function layer(material,shadow=true){
  const mesh=w.flush('activity-'+site.id+'-'+meshes.length,material,shadow)
  site.add(mesh);meshes.push(mesh)
  return mesh
 }
 function basic(options={}){
  const m=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,...options})
  materials.push(m);return m
 }
 const clamp=t=>max(0,min(1,t))
 function ease(t){t=clamp(t);return t*t*(3-2*t)}
 function leaf(x,y,z,a,l,c){
  const p=(r,b,v)=>[x+l*(cos(a)*r-sin(a)*b),y+l*v,z+l*(sin(a)*r+cos(a)*b)]
  for(const j of [-1,1])quad([x,y,z],p(.42,.21*j,.24),p(1,0,-.07),p(.43,0,.16),c,j===1?1:.82)
 }
 const build=kind==='build'||kind==='pipe'||kind==='stairs',axe=kind==='bamboo'||kind==='kindle'||kind==='wood'&&s.bag.includes(3)
 const cooking=kind==='cook'||kind==='boil',cold=kind==='cook'&&stop.i!=null&&!(stop.packed?Game.rations:Game.recipes)[stop.i][4]
 const savor=kind==='cook'&&stop.savor
 // The permanent hearth already owns its stone ring, logs, flame and light.
 const fire=kind==='heat'||kind==='outFire'
 const potLift=stop.hearth?stop.hearthY-y+.18:stop.desk||0
 const seat=kind==='rest',wash=kind==='wash'||kind==='rinse'
 let pickup,cut,chips,line,ripple,fish,bobber,huntTrail,arrow,flames,lamp,ingredients,boiling,stirPan,season
 const reachZ=max(.38,d-.34)
 const sand=kind==='sand'?sandKit():null
 function sandKit(){
  // Work toward the bank with the right hand. The left hand braces an
  // open canvas bag on the ground and lifts it as the camper stands.
  const ax=-.17,az=reachZ+.05,ay=ground(ax,az),bx=.19,bz=.41,by=ground(bx,bz)
  for(let j=0;j<13;j++){
   const a=ax+.43*sin(j*2.4),b=az+.29+.31*cos(j*2.4)
   blob(a,ground(a,b)-.012,b,.21,.065,.15,j%2?'#c7a273':'#d0ae79')
  }
  layer()
  blob(0,0,0,.26,.155,.24,'#dfbd83')
  const pile=layer();pile.position.set(ax,ay,az)
  blob(0,.11,0,.158,.148,.14,'#b98b55')
  rod([0,.172,0],[0,.246,0],.132,'#d3ad76',.117)
  rod([0,.245,0],[0,.25,0],.099,'#5e442c')
  const bag=layer()
  blob(0,0,0,.105,.04,.105,'#f1cf8e')
  const fill=layer()
  blob(0,0,0,.071,.034,.067,'#e6c58d')
  const handful=layer()
  for(let j=0;j<18;j++)blob(.028*cos(j*2.4),-.008*j,.026*sin(j*2.4),.009,.014,.01,'#efd492')
  const stream=layer()
  return (o,u)=>{
   const bend=ease(u/.14)*ease((.96-u)/.17),carry=ease((u-.79)/.12)
   const loop=3*clamp((u-.11)/.68),index=min(2,Math.floor(loop)),q=loop-index
   const scoop=ease(q/.25)-ease((q-.3)/.24),pour=ease((q-.36)/.26)-ease((q-.8)/.2)
   const drop=ease((q-.61)/.19),amount=(index+drop)/3
   const grip=ease(u/.1)*ease((.98-u)/.11)
   const x=ax+(bx-ax)*pour,z=az-.08*scoop+(bz-az)*pour
   const y=.49+.04*pour+by*pour+(ay+.19-.064*amount-.49)*scoop
   o.bendDown=bend*(.85+.15*scoop);o.lean=bend*(.51+.23*scoop)
   o.focus=.56*bend;o.look=(-.23+.47*pour)*bend
   o.work=bend;o.twist=.15-.32*pour;o.shift=.04*pour-.046*scoop
   o.rightHand=[x,y+.3*(1-bend),z,grip];o.rightPalm=[-.72+1.19*pour,-.42,.18*pour]
   const lift=.49*carry
   o.leftHand=[bx+.103,by+.26+lift,bz,grip]
   pile.scale.y=1-.44*amount
   bag.visible=fill.visible=u<.874
   bag.position.set(bx,by+lift,bz)
   fill.position.set(bx,by+.246+.029*amount+lift,bz)
   fill.scale.setScalar(.2+.8*amount)
   handful.visible=q>.28&&q<.8
   handful.scale.setScalar(ease((q-.28)/.1)*(1-drop))
   handful.position.set(x,y+.026,z)
   stream.visible=q>.61&&q<.8
   stream.position.set(bx,y-.03-.09*drop,bz)
  }
 }
 function pickable(x,y,z){
  const mesh=layer()
  mesh.position.set(x,y,z)
  pickup={mesh,base:mesh.position.clone()}
 }
 if(kind==='drift'||kind==='kindle'){
  // A broken trunk, deadfall and loose sticks small enough to be lifted by hand.
  const a=axe?-.12:.47,b=axe?d:d+.4
  log([a,ground(a,b)-.19,b],[a,h+.51,b],.21)
  for(let j=0;j<6;j++){
   const dx=a+.38*cos(j*2.4),dz=b+.38*sin(j*2.4)
   rod([a,ground(a,b)+.19,b],[dx,ground(dx,dz)-.05,dz],.114,'#624027',.038,7)
  }
  for(let i=0;i<5;i++){
   const x1=-.87+i*.11,x2=.4+i*.07,z1=d+.24+i*.12,z2=d+.11+i*.14
   log([x1,ground(x1,z1)+.06,z1],[x2,ground(x2,z2)+.06,z2],.068)
  }
  layer()
  if(axe){
   log([0,0,0],[0,.36,0],.113)
   cut=layer();cut.position.set(a,h+.53,b)
  }else{
   log([-.46,0,.08],[.52,0,-.06],.066)
   rod([.19,0,-.02],[.41,.09,.17],.037,'#6d4925',.012)
   pickable(-.12,ground(-.12,reachZ)+.09,reachZ)
  }
 }
 if(kind==='bamboo'){
  function culm(x,y,z,n,tilt){
   const p=t=>[x+tilt*t,y+.43*t,z+.015*t]
   rod(p(0),p(n),.078,'#658b37',.047)
   for(let i=0;i<n;i++){
    const r=.086-.03*i/n
    rod(p(i),p(i+.075),r,'#c2c471')
    if(i<3)continue
    const [a,b,c]=p(i),u=cos(i*2.4),v=sin(i*2.4)
    rod([a,b,c],[a+u*.43,b+.27,c+v*.43],.016,'#687e31',.004,5)
    for(let j=0;j<7;j++)leaf(a+u*j*.07,b+j*.045,c+v*j*.07,i*2.4+sin(j*2.4),.26,j%2?'#508538':'#376832')
   }
  }
  for(let i=-2;i<=2;i++){
   const a=i*.32,b=d+.53+.15*cos(i*3)
   culm(a,ground(a,b)-.12,b,9+i,.033*i)
  }
  culm(-.12,h-.07,d,2,0);layer()
  culm(0,0,0,6,.013);cut=layer();cut.position.set(-.12,h+.79,d+.03)
 }
 if(kind==='grade'){
  for(let j=0;j<8;j++){
   const x=.38*sin(j*2.4),z=d+.19*cos(j*2.4)
   blob(x,ground(x,z),z,.24,.08,.18,j%2?'#d6ac73':'#e8c58b')
  }
  for(const x of [-.5,.5])rod([x,h-.1,d],[x,h+.38,d],.028,'#9a603d')
  rod([-.5,h+.21,d],[.5,h+.21,d],.009,'#fff5bc')
  layer()
 }
 if(kind==='worms'){
  for(let j=0;j<8;j++){
   const a=.29*sin(j*2.4),b=d+.2*cos(j*2.4)
   blob(a,ground(a,b),b,.21,.105,.16,j%2?'#51311d':'#714429')
  }
  layer()
  for(let j=0;j<9;j++)blob(.033*sin(j*.7),-.02*j,0,.021,.022,.022,j%2?'#df9175':'#c1685c')
  pickable(-.12,ground(-.12,reachZ)+.135,reachZ)
 }
 // A wayside detour arrives as forage 0. The main trip uses berry.
 const fruit=kind==='berry'||kind==='forage'&&stop.i===0?
  WildFruit.catalog[stop.fruitIndex??stop.fungus?.fruitIndex]||WildFruit.pick(s):null
 if(fruit){
  if(!stop.fungus){
   WildFruitPlant(w,fruit)
   layer().position.set(0,h,d)
  }
  WildFruitPlant(w,fruit,true)
  pickable(-.15,h+(fruit.map===2?.31:fruit.map===0?.57:.68),reachZ)
 }else if(kind==='forage'){
  if(!stop.fungus){
   ForagePlant(w,stop.i)
   const plant=layer()
   plant.position.set(0,h,d)
  }
  const tall=[8,11,16,34,35,39].includes(stop.i)
  if(stop.fungus&&(stop.i===15||stop.i>=27&&stop.i<=33)){
   const cap=({15:'#c49c64',27:'#8b542b',28:'#eb8733',29:'#9b886a',30:'#765642',31:'#f4e0b5',32:'#9c7959',33:'#4c2d24'})[stop.i]
   rod([0,-.056,0],[0,.013,0],.021,'#edd5ae',.016,7)
   blob(0,.025,0,.068,.031,.072,cap)
  }else blob(0,0,0,.072,.075,.063,({10:'#cc3929',11:'#613160',13:'#a55c29',14:'#ad814a',15:'#cbaa79',16:'#784676',17:'#b99353',34:'#e82e2d',35:'#ed3935',36:'#c78340',37:'#231731',38:'#bc172c',39:'#ad204a',40:'#9e3118',41:'#74402c'})[stop.i]||'#74aa39')
  pickable(-.11,h+(tall?.59:.16),reachZ)
 }
 if(kind==='roots'&&!stop.fungus){
  for(let i=0;i<10;i++){
   const a=.47*cos(i*2.4),b=d+.12+.29*sin(i*2.4),g=ground(a,b),l=.14+.08*cos(i*4)
   rod([a,g-.045,b],[a,g+l,b],.046,'#ffdcaf',.028)
   blob(a,g+l,b,.114,.066,.114,i%2?'#b85c26':'#864b23',1)
   leaf(a,g,b,i*2.4,.31,'#649239')
  }
  layer()
 }
 if(kind==='roots'){
  blob(0,0,0,.125,.115,.11,'#c58b4b',1)
  for(let i=0;i<5;i++)leaf(0,.091,0,i*2.4,.17,'#57812d')
  pickable(-.14,ground(-.14,reachZ)+.074,reachZ)
 }
 if(kind==='stone'){
  // The inventory uses this same serial number, so preserve shape, orientation and size.
  const id=s.serial
  for(let i=1;i<=4;i++){
   const a=(i-2.5)*.56,b=d+.32+.13*(i%2)
   stoneMesh(id+i,a,ground(a,b)+Stones.profile(id+i)[2]/8,b)
  }
  layer()
  stoneMesh(id,0,0,0)
  pickable(-.12,ground(-.12,reachZ)+Stones.profile(id)[2]/8,reachZ)
 }
 // Bring the trestle within reach even when a large structure's centre
 // (faceX, faceZ) is several metres away. Plant the free hand on the piece.
 const benchZ=build?min(.666,max(.61,d-.13)):0
 const fastening=kind==='pipe',benchTop=fastening?.888:.8475,pinX=-.129
 let pin
 if(build){
  for(const a of [-.48,.48]){
   for(const j of [-1,1])log([a,ground(a,benchZ+j*.24)-.019,benchZ+j*.24],[a,.77,benchZ-j*.08],.057)
   for(let i=0;i<3;i++)rod([a,.58+.033*i,benchZ],[a,.61+.033*i,benchZ],.103,'#cc9754')
  }
  if(fastening){
   rod([-.84,.8,benchZ],[.84,.8,benchZ],.088,'#7e9d47')
   for(let i=-2;i<3;i++)rod([i*.32,.8,benchZ],[i*.32+.028,.8,benchZ],.096,'#e0cc83')
  }else{
   box(0,.79,benchZ,1.47,.115,.29,'#bf8b56')
   for(let i=0;i<3;i++)box(0,.05+i*.1,benchZ+.27,1.22,.097,.16,'#946038')
  }
  layer()
  rod([0,-.064,0],[0,-.005,0],.005,'#6d7478')
  rod([0,-.006,0],[0,0,0],.016,'#c2cccd')
  pin=layer()
 }
 if(build||axe){
  for(let i=0;i<13;i++)box(.21*sin(i*2.4),.12+.12*sin(i*5),.15*cos(i*2.4),.04,.019,.044,'#edbf79',i)
  chips=layer();chips.visible=false
 }
 if(kind==='fish'||kind==='fetch'){
  for(let i=0;i<24;i++){
   const pt=(j,r)=>[r*sin(j*PI/12),0,r*cos(j*PI/12)]
   quad(pt(i,.96),pt(i,1),pt(i+1,1),pt(i+1,.96),'#c6f6ff')
  }
  ripple=layer(basic({transparent:true,depthWrite:false}),false);ripple.visible=false
 }
 const cast=max(2.65,d)
 if(kind==='fish'){
  const caught=stop.catchInfo
  blob(0,0,0,.076,.215,.097,caught?.light||'#a8ccd1',1)
  blob(0,.023,-.045,.063,.172,.069,caught?.dark||'#4f8192',1)
  tri([0,-.12,0],[0,-.32,.117],[0,-.32,-.117],caught?.fin||'#dd914e')
  for(let j of [-1,1]){
   blob(j*.056,.124,.021,.014,.015,.016,'#222524')
   tri([j*.065,.067,.02],[j*.076,-.056,.04],[j*.117,-.07,-.054],caught?.fin||'#dfae6b')
  }
  fish=layer();fish.visible=false
  if(caught){const size=min(1.88,max(.4,caught.length/53));fish.scale.set(size,size,size*(caught.h||16)/16)}
  blob(0,-.012,0,.036,.054,.036,'#f5ebcc')
  blob(0,.029,0,.035,.047,.035,'#ee4a21')
  rod([0,.044,0],[0,.107,0],.009,'#fff3cb')
  bobber=layer();bobber.visible=false
  const mat=new T.LineBasicMaterial({color:'#faf1d6'})
  materials.push(mat)
  line=new T.Line(new T.BufferGeometry().setFromPoints(Array.from({length:9},()=>new T.Vector3())),mat)
  line.visible=line.frustumCulled=false;site.add(line)
 }
 const preyZ=max(d,2.46)
 if(kind==='hunt'){
  huntTrail=HuntTrail(w,s,()=>layer(),ground,preyZ)
  rod([0,0,-.58],[0,0,0],.011,'#e1ac63');rod([0,0,0],[0,0,.07],.023,'#626365',.003)
  arrow=layer();arrow.visible=false
 }
 if(fire){
  for(let i=0;i<12;i++)blob(.385*cos(i*PI/6),.064,d+.385*sin(i*PI/6),.11,.109,.117,i%2?'#726c65':'#5f605a')
  for(let i=0;i<5;i++)log([-.24,.085,d+i*.079-.14],[.24,.085,d+i*.08-.16],.047)
  layer()
  for(let i=0;i<14;i++){
   const a=.17*cos(i*2.4),b=.16*sin(i*2.4)
   rod([a,0,b],[a*.8,.22+.109*sin(i*4),b*.7],.072,i%2?'#ffbd33':'#ef5915',.003,7)
  }
  flames=layer(basic(),false);flames.position.set(0,.11,d)
  lamp=new T.PointLight(0xff8c2d,2.5,2.9);lamp.position.set(0,.32,d);site.add(lamp)
  if(kind==='heat'){flames.visible=false;lamp.intensity=0}
 }
 if(cooking){
  if(cold&&!stop.desk)log([0,-.06,d],[0,.34,d],.24)
  if(stop.hearth){
   // The grate rests just above the stacked logs. Its top touches the base
   // of the pan at 52 cm above the positioned fire, even on sloping ground.
   for(const j of [-1,1]){
    const a=.269*j
    for(const k of [-1,1])rod([a,-.18,d+.235*k],[a,.305,d+.185*k],.019,'#393637')
    rod([a,.303,d-.218],[a,.303,d+.218],.021,'#4b4640')
    for(const k of [-1,1])rod([.245*j,.535,d+.064*k],[.369*j,.576,d+.064*k],.017,'#535b60')
    rod([.369*j,.576,d-.078],[.369*j,.576,d+.078],.025,'#764325')
   }
   for(const b of [-.14,0,.14])rod([-.28,.324,d+b],[.28,.324,d+b],.016,'#595454')
  }
  rod([0,.34,d],[0,.61,d],.208,cold?'#bd8452':'#34434b',.272,24)
  rod([0,.6,d],[0,.63,d],.28,'#929c99',.28,24)
  const serving=kind==='cook'&&!stop.packed&&stop.i!=null
  rod([0,.63,d],[0,.636,d],.251,kind==='boil'?'#73b5bd':!serving?'#b85b29':cold?'#935833':'#36302b',.251,24)
  layer().position.y=potLift
  if(kind==='boil')boiling=boilingWater()
  else if(serving){
   ingredients=new T.Group()
   ingredients.name='MealInPan'
   site.add(ingredients);ingredients.visible=false
   ingredients.position.set(0,.637+potLift,d)
   if(savor)season=finishingTouch()
  }
  else{
   for(let i=0;i<17;i++){
    const r=.2*Math.sqrt((i+.5)/17)
    blob(r*sin(i*2.4),0,r*cos(i*2.4),.04,.033,.047,i%2?'#ffcf77':'#8ca237')
   }
   ingredients=layer()
   ingredients.position.set(0,.637+potLift,d)
  }
 }
 // The spoon follows the base of the pan. The other hand tilts a small
 // seasoning jar, then the final grains fall under their own weight.
 function finishingTouch(){
  const sugar=Game.recipes[stop.i][0].includes('ジュース')
  const surface=.637+potLift
  rod([0,-.068,0],[0,.048,0],.042,sugar?'#bb995d':'#955036',.042,12)
  rod([0,.047,0],[0,.064,0],.042,'#986239',.029,12)
  rod([0,.064,0],[0,.084,0],.031,'#e1b673',.032,12)
  for(const y of [-.058,.036])rod([0,y,0],[0,y+.01,0],.043,'#f6db9a',.043,12)
  const jar=layer()
  const count=22,grains=new T.BufferGeometry(),dots=new T.PointsMaterial({color:sugar?0xfaf6dc:0xacc952,size:.013})
  const bits=new T.BufferAttribute(new Float32Array(count*3),3)
  grains.setAttribute('position',bits)
  const dust=new T.Points(grains,dots)
  dust.frustumCulled=false
  site.add(dust);materials.push(dots);meshes.push(dust)
  return (o,u)=>{
   const grip=ease(u/.075)*ease((1-u)/.075)
   const reach=ease((u-.7)/.073)*ease((.926-u)/.06)
   const tilt=ease((u-.746)/.041)*ease((.903-u)/.043)
   const shake=sin(PI*41*u)*tilt
   const prep=1-ease((u-.212)/.065)
   const check=ease((u-.653)/.056)*ease((.956-u)/.064)
   const ph=PI*2*(2*clamp(u/.25)+4*clamp((u-.25)/.46))
   const x=.268-.19*reach+.054*shake
   const y=surface+.158+.185*reach+.015*shake
   const z=.267+(min(.67,d-.175)-.267)*reach
   const angle=tilt*2.24+.112*shake
   jar.rotation.x=angle
   jar.position.set(x,y,z)
   jar.visible=grip>.995
   dust.visible=u>.776&&u<.874
   if(dust.visible){
    for(let j=0;j<count;j++){
     const age=((u-.776)*64+j*.618)%1
     const spoutY=y+.086*cos(angle),spoutZ=z+.086*sin(angle)
     const landing=d-.065+.055*sin(j*1.97)
     bits.setXYZ(j,x+age*(.085*cos(j*2.68)-x),spoutY+(surface+.028-spoutY)*age*age,spoutZ+(landing-spoutZ)*age)
    }
    bits.needsUpdate=true
   }
   o.tool='spoon'
   o.angle=-.95+.083*cos(ph)-.19*check
   o.rightHand=[-.057+.111*sin(ph)-.11*check,surface+.055+.321*cos(o.angle)+prep*.062*sin(ph)**2+.037*cos(ph)+.094*check,min(.768,d-.31+.071*cos(ph))-.121*check,grip]
   o.leftHand=[x,y,z,grip];o.leftGrip=1;o.leftPalm=[angle-.43,0,-1]
   o.lean=grip*((stop.desk?.32:.57)+.069*sin(ph)-.073*check)
   o.bendDown=(stop.desk?.14:stop.hearth?.31:.57)*grip
   o.focus=(.403+.059*cos(ph)+.09*tilt)*grip
   o.look=grip*(-.14+.12*sin(ph)+.29*reach)
  }
 }
 if(wash){
  rod([0,0,reachZ],[0,.24,reachZ],.184,'#815432',.225,18)
  for(const [a,r] of [[.035,.198],[.21,.228]])rod([0,a,reachZ],[0,a+.026,reachZ],r,'#546260',r,18)
  rod([0,.24,reachZ],[0,.246,reachZ],.201,'#74c4cf',.201,18)
  layer()
 }
 // Washing at camp uses the bucket. At the shore, scoop twice for the
 // face and once for each forearm without changing the camper's outfit.
 const hygiene=kind==='wash'||kind==='bathe'?hygieneKit():null
 function hygieneKit(){
  const river=kind==='bathe',surface=river?h:.246,reach=river?min(d,.69):reachZ
  let soap,foam
  if(!river){
   box(0,0,0,.052,.029,.083,0xffecc2)
   for(const j of [-1,1])blob(0,0,.041*j,.027,.016,.017,0xffecc2)
   soap=layer()
   for(let i=0;i<24;i++){
    const r=.012+.006*cos(i)
    blob(.046*sin(2.4*i),.036*cos(i*1.4),.069*cos(i*2.4),r,r,r,i%3?0xf1ffff:0xa7e5eb)
   }
   foam=layer(basic({transparent:true,opacity:.84}),false)
  }
  for(let i=0;i<32;i++){
   if(i%9===5)continue
   const pt=(j,r)=>[r*sin(j*PI/16),0,r*cos(j*PI/16)]
   quad(pt(i,.96),pt(i,1),pt(i+1,1),pt(i+1,.96),0xe0fcff)
  }
  const wave=layer(basic({transparent:true,depthWrite:false}),false)
  const {drops,bead,dispose}=spray(site,river?38:22)
  function splash(x,y,z,strength,fall){
   drops.visible=strength>0
   if(!drops.visible)return
   for(let j=0;j<drops.count;j++){
    const f=(clock*3.6+j*.618)%1,a=j*2.4,r=.036+f*(.079+.062*cos(j*7))
    const arc=(.38+.19*sin(j))*(1-fall)*f*(1-f)
    const drop=fall*f*f*min(.58,max(0,y-surface))
    const size=strength*(.009+.004*cos(j))*sin(f*PI)
    bead.position.set(x+r*sin(a),y+arc-drop,z+r*cos(a))
    bead.scale.set(size,size*(1.4+fall),size);bead.updateMatrix();drops.setMatrixAt(j,bead.matrix)
   }
   drops.instanceMatrix.needsUpdate=true
  }
  let clock=0
  function frame(o,u){
   clock=u*(river?12:4.5)
   const blend=ease(u/.092)*ease((1-u)/.091)
   const index=min(3,Math.floor(u*4)),q=river?u*4-index:u
   const lift=ease((q-.18)/.225)*ease((.923-q)/.246)
   const rub=ease((q-.293)/.12)*ease((.746-q)/.115)
   const stroke=clock*16,v=.5+.5*sin(stroke)
   wave.visible=blend>0
   wave.position.set(0,surface+(river?.028:.004),reach)
   const radius=(q*2+.07)%1
   wave.scale.setScalar(river?.082+.53*radius:.045+.146*radius)
   wave.material.opacity=blend*(1-radius)*(.87-.61*lift)
   if(!river){
    // Palm to palm, then roll each wrist over and rinse off the lather.
    o.bendDown=.94*blend;o.lean=(.81-.13*lift)*blend;o.focus=.49*blend
    const lather=ease((u-.229)/.144)*ease((.837-u)/.118)
    const y=.252+.206*lift+.014*rub*sin(2*stroke)
    const z=reach-.08*lift,dx=.065-.029*lift,roll=rub*cos(stroke*.36),swipe=rub*sin(stroke)
    o.rightHand=[-dx,y-.022*roll,z+.062*swipe,blend]
    o.leftHand=[dx,y+.022*roll,z-.041*swipe,blend]
    o.rightPalm=[-.63,-.34,-.89+.56*roll]
    o.leftPalm=[-.63,.34,.89+.56*roll]
    soap.visible=lift>0;soap.scale.setScalar(lift)
    soap.position.set(0,y,z+.017*swipe);soap.rotation.x=.37*roll
    foam.visible=lather>0;foam.scale.setScalar(lather*(.92+.16*v))
    foam.position.copy(soap.position);foam.rotation.z=roll
    splash(0,y,z,blend*(1-.72*lift),lift)
    return
   }
   const low=clamp(-h/.31),arm=index===1?1:index===2?-1:0
   o.bendDown=(1.16+.16*low-.28*lift)*blend
   o.lean=(1.09-.52*lift)*blend
   o.focus=(.54-.33*lift+.12*rub)*blend
   o.look=arm*.29*lift
   const base=max(-.14,surface+.027)
   const hand=(j,x,y,z)=>[j*.058*(1-lift)+x*lift,base*(1-lift)+y*lift,reach*(1-lift)+z*lift,blend]
   o.rightPalm=[-1.13+.49*lift,-.43,-.71]
   o.leftPalm=[-1.13+.49*lift,.43,.71]
   function mist(a,b){
    splash((a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5,blend*(.64+.33*v),lift)
   }
   if(arm){
    const slide=rub*v
    const hold=hand(arm,.075*arm,.577,.481)
    const rinse=hand(-arm,arm*(.056+.134*slide),.633+.054*slide,.442-.198*slide)
    o.leftHand=arm===1?hold:rinse;o.rightHand=arm===1?rinse:hold
    mist(rinse,rinse)
   }else{
    // The actual head transform tracks body lean and both camper models.
    o.leftHand=[];o.rightHand=[]
    const cup=({x,y,z})=>{
     const dy=.012+.061*rub*v
     Object.assign(o.leftHand,hand(1,x+.062,y+dy,z+.052))
     Object.assign(o.rightHand,hand(-1,x-.062,y+dy,z+.052))
     mist(o.leftHand,o.rightHand)
    }
    cup({x:0,y:.99,z:.32})
    o.atMouth=cup
   }
  }
  return {frame,dispose}
 }

 // A single reusable mesh for water droplets, including the dish basin.
 function spray(parent,count){
  const drops=new T.InstancedMesh(new T.SphereGeometry(1,7,5),
   new T.MeshBasicMaterial({color:0xd5fcff,transparent:true,opacity:.83,depthWrite:false}),count)
  drops.frustumCulled=false;parent.add(drops)
  function dispose(){drops.geometry.dispose();drops.material.dispose();drops.dispose()}
  return {drops,bead:new T.Object3D(),dispose}
 }
 // The workpiece is a real prop, aligned with the table or the seated
 // camper's lap. Reveal only the material completed by each pass.
 const processing=kind==='process'?processKit():null
 function processKit(){
  const id=stop.i,lumber=Game.processes[id].key==='lumber',lap=stop.surface==null
  const level=lap?(lumber?.348:.34):stop.surface-y+.014,reach=lap?(lumber?.435:.327):.487
  const low=lap?0:clamp((.99-level)/.34),high=lap?0:clamp((level-.85)/.23)
  const kit=new T.Group(),fibres=['#c2ac62','#799341','#dbba70']
  kit.position.set(0,level,reach);site.add(kit)
  const part=()=>{const m=layer();kit.add(m);return m}
  let result,tool,debris,trunk,plank
  // Each row contributes the same number of triangles to the merged mesh.
  const rows=lumber?4:[84,12,4][id]
  if(lap){
   // Carry the work just beyond the knees on a folding trestle.
   for(const x of [-.139,.139])for(const side of [-1,1])
    rod([x,-.037,-.08*side],[x,ground(x,reach+.12*side)-level,.12*side],.021,'#664128')
   box(0,-.027,0,.577,.042,.342,'#75432c')
   for(let j=-2;j<=2;j++)box(0,-.006,j*.067,.569,.01,.064,j%2?'#c58b50':'#be7e41')
   part()
  }else{
   // Protect the tabletop with a portable cutting board. The near cleat
   // bears on the bare wood even if a thick cloth covers the far corner.
   box(0,-.009,.012,.594,.018,.358,'#825130')
   for(let j=-2;j<=2;j++)box(j*.117,-.003,.012,.115,.007,.355,j%2?'#b67944':'#bd844b')
   box(0,-.031,-.073,.584,.031,.046,'#694329')
   box(0,-.031,.143,.584,.031,.048,'#694329')
   part()
  }
  const coil=(j,k)=>{
   const a=j*.339,r=.023+j*.0015,twist=j*1.49+k*2*PI/3
   return [(r+.006*sin(twist))*cos(a),.019+.006*cos(twist),(r+.006*sin(twist))*sin(a)]
  }
  if(id===0){
   for(let j=0;j<rows;j++)for(let k=0;k<3;k++)rod(coil(j,k),coil(j+1,k),.0078,fibres[k],.0078,6)
   result=part()
   for(let k=-1;k<=1;k++){
    rod([0,k*.013,0],[.135,0,k*.018],.006,fibres[k+1],.006,6)
    leaf(.086,.004,.01*k,k*.48,.075,'#667935')
   }
   tool=part()
  }else if(id===1){
   for(let j=-8;j<=8;j++)rod([j*.022,.013,-.139],[j*.022,.013,.139],.008,fibres[(j+9)%3],.008,5)
   part()
   for(let j=0;j<rows;j++){
    const node=k=>[k*.022,.016+.007*((k+j)%2?1:-1),.121-j*.022]
    for(let k=-9;k<9;k++)rod(node(k),node(k+1),.0098,j%2?'#fed185':'#b2904b',.0098,6)
   }
   result=part()
   rod([-.07,0,0],[.07,0,0],.014,'#7f563a',.009,7)
   for(let j=-4;j<=4;j++)rod([.007*j,0,0],[.007*j+.005,0,0],.02,'#ede7b7')
   tool=part()
  }else if(lumber){
   // Slice one representative log lengthwise. The stack grows a board at
   // a time and the piece in the left hand bridges the cut and the stack.
   log([-.23,.077,0],[.23,.077,0],.077)
   for(let k=0;k<7;k++){
    const a=k*.55
    rod([-.225,.077+.076*sin(a),.076*cos(a)],[.225,.077+.073*sin(a),.073*cos(a)],.003,'#553823',.002,4)
   }
   trunk=part()
   function board(y,z,j){
    const x=.005*sin(j*4)
    box(x,y,z,.467,.025,.112,j%2?'#cf8a48':'#d2995c')
    box(x,y+.012,z,.465,.003,.108,j%2?'#f0ba76':'#fed493')
    for(let k=0;k<4;k++)box(.07*sin(j+k),y+.014,z+.021*(k-1.5),.29+.032*sin(k),.001,.002,'#bb8548',.023*cos(j+k))
    for(const side of [-1,1])box(x+.234*side,y,z,.002,.023,.109,'#edb266')
   }
   for(let j=0;j<rows;j++)board(j*.028+.014,.096,j)
   result=part()
   result.userData.product='lumber'
   board(0,0,0)
   plank=part()
   // A tapering steel blade with a bright tooth line and a riveted grip.
   quad([0,0,0],[.414,0,0],[.408,.052,0],[0,.087,0],'#acbfce')
   box(.207,.007,0,.414,.009,.004,'#e2edf1')
   for(let j=0;j<36;j++){
    const a=j*.0115
    tri([a,.003,0],[a+.009,-.01,0],[a+.0115,.003,0],'#577082')
   }
   box(-.018,.053,0,.069,.094,.025,'#8c431c',0,-.12)
   rod([-.106,.076,0],[-.009,.098,0],.014,'#b96325')
   rod([-.086,.003,0],[-.013,.026,0],.014,'#b96325')
   rod([-.105,.076,0],[-.086,.003,0],.019,'#6c371a')
   for(const b of [.037,.077])rod([-.012,b,-.015],[-.012,b,.015],.008,'#e8c57c')
   tool=part()
   tool.userData.tool='saw'
   for(let j=0;j<15;j++)box(.083*sin(j*5),.031*sin(j),.038*cos(j*2),.007,.004,.003,'#ffd390',j,j*1.67)
   debris=part()
  }else{
   for(let j=0;j<rows;j++){
    const z=.111-.074*j
    box(0,.018,z,.528,.032,.068,'#855332')
    box(.01,.038,z,.514,.008,.059,'#af6c34')
   }
   part()
   for(let j=0;j<rows;j++){
    const z=.111-.074*j
    box(0,.043,z,.524,.009,.066,j%2?'#e8b774':'#f3cb8c')
    for(let k=0;k<4;k++)box(.024*sin(k),.048,z+.013*(k-1.5),.326+.08*cos(j+k),.001,.002,'#b38150',.018*sin(j+k))
   }
   result=part()
   // Rear tote and front knob of a hand plane.
   box(0,.005,0,.19,.01,.055,'#575960')
   box(0,.026,0,.188,.037,.052,'#b27539')
   box(-.008,.042,0,.029,.03,.042,'#344544',0,-.4)
   rod([-.047,.04,0],[-.076,.114,0],.017,'#6a4026')
   rod([-.074,.11,0],[-.037,.12,0],.014,'#7d4524')
   rod([.061,.039,0],[.061,.086,0],.019,'#693623')
   blob(.061,.087,0,.026,.021,.027,'#a4592d')
   tool=part()
   for(let j=0;j<8;j++)box(.014*j,.058*sin(j*4),.063*cos(j*2),.031,.004,.01,'#f9d09d',j,j*.729)
   debris=part()
  }
  const perRow=result.geometry.attributes.position.count/rows
  return (u,t)=>{
   const rest=ease(u/.14)*ease((1-u)/.14),hold=ease((u-.077)/.09)*ease((.93-u)/.098)
   const progress=clamp((u-.17)/.63),pass=progress*rows,row=min(rows-1,Math.floor(pass)),q=pass-row
   const phase=progress*PI*14
   kit.visible=u>.07&&u<.953
   kit.scale.setScalar(ease((u-.07)/.06)*ease((.953-u)/.06))
   result.geometry.setDrawRange(0,Math.floor(pass)*perRow)
   tool.visible=hold>.97
   // A lower bench calls for bent knees, keeping the back and wrists clear.
   const o={work:hold,seated:lap?(stop.sheltered?1:rest):0,bendDown:.39*low*rest,
    lean:rest*(lap?(lumber?.339:.258):.386+.101*low-.091*high),forward:lap?.028:.064-.109*high,
    focus:rest*(lap?.52:.42),look:0,gaze:lap?-1.04:-.91,hat:s.bag.includes(8)}
   const hand=(a,b,c)=>[a,level+b,reach+c,hold]
   // Apply the actual tool rotation to its grip centres, including blade pitch.
   const grasp=(mesh,a,b,c)=>{
    const p=new T.Vector3(a,b,c).applyQuaternion(mesh.quaternion).add(mesh.position)
    return hand(p.x,p.y,p.z)
   }
   if(id===0){
    // Twist the loose ends between the fingers, feeding the braid onto the coil.
    const [a,b,c]=coil(pass,0),feed=sin(phase),twist=sin(phase+.58)
    tool.position.set(a,b+.018,c)
    tool.rotation.set(.89*twist,.32*feed,.193+.11*cos(phase),'YZX')
    o.leftHand=grasp(tool,.124,.01,0)
    o.rightHand=grasp(tool,.009,.014,0)
    o.leftGrip=.72+.18*twist;o.rightGrip=.72-.18*twist
    o.rightPalm=[.2*twist,.23*feed,-1.38];o.leftPalm=[.38*twist,.23*feed,1.45]
    o.workAim=hand(a+.052,.041,c)
    o.shift=.28*a;o.twist=.24*a;o.roll=-.16*a
    o.lean+=.19*c*hold;o.forward+=.17*c
    o.look=(.81*a+.054*feed)*hold
   }else if(id===1){
    // Advance one row only as the shuttle turns at the edge of the warp.
    const edge=ease((q-.74)/.26),sweep=-cos(PI*pass)
    const x=.134*sweep,z=.121-.022*min(rows-1,row+edge)
    tool.position.set(x,.048+.022*sin(edge*PI),z)
    tool.rotation.y=.087*sin(PI*pass)
    o.rightHand=grasp(tool,-.047,.014,0)
    o.leftHand=hand(.19,.063+.012*cos(PI*2*q)+.053*ease((sweep-.36)/.64),.51*z-.05)
    o.rightGrip=.72;o.leftGrip=.24
    o.rightPalm=[-.19,tool.rotation.y,-1.47];o.leftPalm=[-1.44,-1.46,0]
    o.workAim=hand(.71*x,.049,z)
    o.shift=.046*sweep;o.roll=-.041*sweep;o.twist=.099+.046*sweep
    o.forward+=.15*z;o.lean+=.22*z*hold;o.look=.156*sweep*hold
   }else if(lumber){
    const cut=clamp(q/.61),slide=ease((q-.628)/.258),reset=ease((q-.884)/.116)
    const stroke=-cos(cut*PI*4),raise=ease((q-.61)/.16),next=min(rows-1,row+reset)
    const x=-.338+.083*stroke,z=-.018-row*.037
    const y=.153-.119*ease(cut)+.119*raise+.046*sin(slide*PI)
    const done=row+ease((q-.61)/.08)
    trunk.visible=done<rows
    trunk.scale.z=1-done/rows
    trunk.position.z=-.065-done*.019
    tool.position.set(x,y,-.018-next*.037)
    tool.rotation.z=-.024+.026*stroke+.17*sin(PI*slide)
    debris.visible=cut>.04&&cut<1
    debris.position.set(-.144+.028*stroke,y+.012,z-.01)
    debris.rotation.x=PI*cut*5
    const lift=.121*sin(slide*PI),top=.014+row*.028
    plank.visible=q>=.61&&progress<1
    plank.position.set(.005*sin(row*4)*slide,.083+(top-.083)*slide+lift,z+(.096-z)*slide)
    plank.rotation.x=(1-slide)*PI/2
    o.rightHand=grasp(tool,-.0955,.0395,0)
    o.rightPalm=[0,.2,.255+tool.rotation.z]
    // Fingers curl over the upper edge, then open as the board settles.
    const press=grasp(plank,.208,.014,-.049)
    const release=row<rows-1?reset:0
    press[0]+=(.208-press[0])*release
    press[1]+=.046+.042*sin(PI*release)+(level+.132-press[1])*release
    press[2]+=(reach-.018-next*.037+.014-press[2])*release
    o.leftHand=press
    o.rightGrip=1;o.leftGrip=.22
    o.leftPalm=[-1.44+.61*sin(PI*slide),-1.46+.36*sin(PI*slide),0]
    o.workAim=hand(-.125+.029*stroke+.255*sin(PI*slide),y,z+(.096-z)*slide*(1-reset))
    o.shift=-.058+.038*stroke+.066*sin(PI*slide)
    o.forward+=.026*stroke+.044*slide*(1-reset)
    o.twist=.058*stroke-.067*sin(PI*slide)
    o.roll=.054-.047*stroke-.063*sin(PI*slide)
    o.lean+=(.025*stroke+.026*sin(PI*slide))*hold
    o.look=(-.21+.053*stroke+.47*sin(PI*slide))*hold
    o.gaze=lap?-.98:-.88
    o.task=u<.17?'丸太を固定する':u>=.82?Game.processes[id].name+'が完成':q<.61?'のこぎりで丸太を挽く':'板材を重ねる'
    return o
   }else{
    // Push under load with both hands. Lift the plane and move over to
    // the next stave on the return stroke instead of jumping sideways.
    const cut=ease(q/.72),reset=ease((q-.72)/.28),sweep=2*(cut-reset)-1
    const x=.171*sweep,z=.111-.074*min(rows-1,row+reset)
    tool.position.set(x,.045+.058*sin(PI*reset),z)
    tool.rotation.z=.085*sin(PI*reset)
    o.rightHand=grasp(tool,-.061,.079,0)
    o.leftHand=grasp(tool,.061,.092,0)
    o.rightGrip=.93;o.leftGrip=.75
    o.rightPalm=[0,.28,.374+tool.rotation.z];o.leftPalm=[0,-.24,tool.rotation.z]
    o.workAim=hand(x,.045,z)
    o.shift=.087*sweep;o.roll=-.056*sweep;o.twist=.116*sweep
    o.forward+=.21*z+.029*sin(PI*cut)
    o.lean+=(.29*z+.053*sin(PI*cut))*hold
    o.look=.14*sweep*hold
    debris.visible=q>.11&&q<.72
    debris.position.set(x+.055,.06+.065*sin(PI*cut),z)
    debris.rotation.x=q*6
   }
   o.task=u<.17?(id===2?'木材を並べる':'蔦をほぐす'):u<.82?['蔦をより合わせる','蔦を交互に編む','かんなで板を削る'][id]:Game.processes[id].name+'が完成'
   return o
  }
 }
 const tidy=kind==='tidy'?tidyKit():null
 function tidyKit(){
  const store=stop.storing,washing=stop.washing,collect=!store&&!washing
  const pile=w.dishes.at(stop.dishIndex??0),pickup=collect&&pile
  const reach=stop.surface==null?min(d,washing?.49:.66):.56
  const offsetX=pickup?(pile.position.x-x)*cos(angle)-(pile.position.z-z)*sin(angle):0
  const offsetZ=pickup?(pile.position.x-x)*sin(angle)+(pile.position.z-z)*cos(angle)-reach:0
  const level=pickup?pile.position.y-y:stop.surface==null?ground(0,reach):stop.surface-y
  let crumbs,lid,plate,dish
  // A black rubbish bag with its neck tied (user's pick, Dec 30): a soft,
  // slightly squashed body, a twisted neck and two tied ears at the top where
  // the hand holds it. A lighter black so its shape still reads at night.
  blob(0,.082,0,.138,.082,.108,'#3b3f44',1)
  blob(.018,.06,.012,.112,.058,.09,'#33373b',1)
  rod([0,.142,0],[0,.186,0],.02,'#2d3034',.014)
  blob(0,.194,0,.022,.016,.022,'#2b2e32',1)
  for(const j of [-1,1])rod([0,.198,0],[j*.034,.226,j*.006],.012,'#383c41',.006)
  const parcel=layer()
  if(!store){
   dish=w.dishes.vessel(pile?.userData.id??0,collect?pile?.userData.count:1)
   if(collect)w.dishes.stains(dish)
   plate=layer()
  }
  if(washing){
   const kit=washKit(plate,dish,parcel,level,reach)
   return {frame:kit.frame,carry,dispose:kit.dispose}
  }
  if(store){
   box(0,.018,0,.45,.036,.348,'#344b4a')
   for(const j of [-1,1]){
    box(j*.215,.148,0,.026,.274,.341,'#466963')
    box(0,.148,.16*j,.415,.274,.023,'#537972')
    box(j*.156,.152,-.176,.048,.228,.017,'#2d413d')
   }
   box(0,.234,-.179,.07,.071,.02,'#daa95c')
   layer().position.set(0,level,reach)
   box(0,0,-.173,.47,.046,.365,'#d98b38')
   box(0,.026,-.173,.428,.012,.325,'#edb454')
   box(0,-.028,-.354,.057,.072,.015,'#744834')
   lid=layer();lid.position.set(0,level+.302,reach+.17)
  }else if(!pile||pile.userData.messy){
   w.dishes.scraps(dish)
   crumbs=layer()
  }
  function carry(o,t){
   if(parcel.parent!==w.actor.root)w.actor.root.add(parcel)
   const bob=.025*sin(t*9)
   parcel.visible=true;parcel.scale.setScalar(1);parcel.position.set(-.386,.563+bob,.175)
   o.rightHand=[-.386,.783+bob,.175]
   if(plate){
    if(plate.parent!==w.actor.root)w.actor.root.add(plate)
    plate.visible=true;plate.position.set(.19,.841+bob,.286);plate.rotation.y=0
    o.leftHand=[.19+dish.r*.82,.862+bob,.286]
   }
  }
  function frame(o,u){
   const pack=ease((u-.42)/.24),lift=ease((u-.65)/.28)
   const lower=ease((u-.08)/.45),release=ease((u-.63)/.18)
   const at=store?lower:1-lift
   const bend=store?lower*ease((1-u)*6):ease(u/.22)*at
   const high=max(0,min(1,level+(store?.25:0)))
   o.bendDown=bend*(.94-.78*high);o.lean=bend*(.83-.38*high);o.focus=.56*bend
   if(parcel.parent!==site)site.add(parcel)
   const arc=store?.32*sin(PI*lower):.088*sin(PI*lift)
   parcel.position.set(-.386*(1-at)-(store?0:.163*at),.563*(1-at)+(level+.009)*at+arc,.175*(1-at)+reach*at)
   parcel.visible=store?u>0&&u<.74:u>.42&&u<1
   const point=parcel.position
   if(store){
    const open=ease(u/.17)*ease((.87-u)/.22)
    lid.rotation.x=1.84*open
    o.rightHand=[point.x,point.y+.22+.24*release,point.z-.18*release,ease((1-u)*6)]
    o.leftHand=[.143,level+.33+.14*open,reach-.154+.088*open,ease(u/.19)*ease((1-u)*7)]
   }else{
    // Replace only this spot with its moving counterpart as the hands
    // reach it. All other settings remain in the world until collected.
    if(pickup)w.dishes.hide(stop.dishIndex??0,u>=.16)
    if(plate.parent!==site)site.add(plate)
    const sweep=ease((u-.16)/.36),yaw=(pile?.rotation.y||0)-angle,draw=ease((u-.16)/.24)
    const dx=offsetX*(1-draw),dz=offsetZ*(1-draw)
    plate.visible=u>=.16&&u<1
    plate.position.set(dx+.19*lift,level*at+.841*lift+arc,dz+reach*at+.286*lift)
    plate.rotation.y=yaw*at
    if(crumbs){
     crumbs.visible=u>=.16&&u<.66
     crumbs.position.set(dx-.14*sweep,level+.012*sweep,reach+dz)
     crumbs.rotation.y=yaw
     crumbs.scale.set(1-.81*sweep,1-pack,1-.81*sweep)
    }
    parcel.scale.set(.72+.28*pack,pack,.72+.28*pack)
    o.rightHand=[dx+point.x+.126*(1-sweep),point.y+.063+.157*pack,dz+point.z+.066*sin(u*29)*(1-pack),ease(u/.2)]
    o.leftHand=[plate.position.x+dish.r*.82,plate.position.y+dish.h*at+.021,plate.position.z,ease(u/.2)]
   }
  }
  return {frame,carry}
 }

 function washKit(plate,dish,parcel,level,reach){
  const rim=0x1b5f61,cream=0xf3e7cc,steel=0xaec1bb
  // A portable rolled-edge enamel basin, with a wood grip on each wire bail.
  w.dishes.turn([[0,0],[.171,0,rim],[.184,.018,rim],[.212,.126,cream],
   [.215,.138,rim],[.218,.151,cream],[.225,.157,rim],[.224,.165,rim],
   [.21,.166,rim],[.201,.128,cream],[.175,.018,cream],[0,.018,cream]],36)
  for(const side of [-1,1]){
   for(const j of [-1,1])rod([side*.187,.118,j*.061],[side*.267,.137,j*.05],.007,steel)
   rod([side*.267,.137,-.053],[side*.267,.137,.053],.014,0xb9753f)
  }
  const basin=layer()
  basin.position.set(0,level,reach)
  basin.userData.washBasin=true
  rod([0,-.002,0],[0,0,0],.199,0x79c9d9,.199,36)
  const water=layer(basic({transparent:true,opacity:.73,depthWrite:false}),false)
  basin.add(water)
  for(let j=0;j<32;j++){
   const point=(i,r)=>[r*cos(i*PI/16),0,r*sin(i*PI/16)]
   quad(point(j,.97),point(j,1),point(j+1,1),point(j+1,.97),0xe2ffff)
  }
  const wave=layer(basic({transparent:true,depthWrite:false}),false)
  basin.add(wave)
  // Refill from the camper's bottle before bringing the dish to the water.
  rod([0,-.115,0],[0,.079,0],.057,0x458998)
  rod([0,-.122,0],[0,-.106,0],.058,steel)
  rod([0,.079,0],[0,.112,0],.057,steel,.028)
  rod([0,.112,0],[0,.143,0],.026,0x25515c)
  const flask=layer()
  rod([0,0,0],[0,-1,0],.011,0x9ae6ee,.008,8)
  const stream=layer(basic({transparent:true,opacity:.83,depthWrite:false}),false)
  w.dishes.stains(dish)
  const sauce=layer()
  plate.add(sauce)
  const spongeScale=dish.can||dish.juice?.63:1
  box(0,.016,0,.079,.024,.052,0xeab947)
  box(0,.002,0,.082,.008,.053,0x43735a)
  for(let i=0;i<12;i++)blob(.038*cos(i*2.4),.008,.027*sin(i*2.4),.011,.01,.009,0xecffff)
  const sponge=layer()
  plate.add(sponge)
  const {drops,bead,dispose}=spray(basin,26)
  function frame(o,u){
   if(plate.parent!==site)site.add(plate)
   if(parcel.parent!==site)site.add(parcel)
   const on=ease(u/.065)*ease((1-u)/.082),bend=ease(u/.128)*ease((1-u)/.14)
   const high=clamp(level/.88)
   o.bendDown=bend*(.94-.86*high);o.lean=bend*(.78-.57*high)
   o.focus=.54*bend;o.gaze=-1+.25*high
   basin.visible=on>0;basin.scale.setScalar(on)
   // Put the closed food wrap aside, then pick it back up for storage.
   const park=ease(u/.083)*ease((1-u)/.086)
   parcel.visible=u>0&&u<1
   parcel.position.set(-.386-.091*park,.563*(1-park)+(ground(-.477,.246)+.01)*park,.175+.071*park)
   const fill=ease((u-.093)/.124),pour=ease((u-.071)/.031)*ease((.24-u)/.034)
   const depth=.022+.104*fill,spout=1.37+.72*pour
   water.visible=fill>0;water.position.y=depth;water.scale.setScalar(.88+.12*fill)
   flask.visible=u>.068&&u<.261
   flask.scale.setScalar(ease((u-.068)/.025)*ease((.261-u)/.033))
   flask.rotation.z=-spout
   flask.position.set(-.239,level+.389+.057*pour,reach-.051)
   const flow=ease((u-.092)/.016)*ease((.226-u)/.022)
   stream.visible=flow>0
   stream.position.copy(flask.position)
   stream.position.x+=.143*sin(spout);stream.position.y+=.143*cos(spout)
   stream.scale.set(flow,stream.position.y-level-depth,flow)
   const place=ease((u-.172)/.116),raise=ease((u-.79)/.103),lower=place*(1-raise)
   const scrub=ease((u-.26)/.054)*ease((.728-u)/.063)
   const rinse=ease((u-.68)/.071)*ease((.851-u)/.073)
   const phase=clamp((u-.26)/.46)*PI*14
   const lift=level+depth+.055+.017*sin(phase)*scrub-.064*rinse
   const angle=(-.87+.12*sin(phase*.5)*scrub+.59*rinse)*lower-1.29*raise
   plate.visible=u>0&&u<1
   plate.position.set(.19-.175*lower,.841*(1-lower)+lift*lower+(.094+.179*high)*sin(PI*lower),.286*(1-lower)+reach*lower)
   plate.rotation.x=angle
   const dirt=1-ease((u-.28)/.416)
   sauce.visible=dirt>0;sauce.scale.set(dirt,1,dirt)
   const center=dish.can||dish.juice?dish.h-.026:dish.floor+.003
   const sx=(-.013+.048*cos(phase))*spongeScale,sz=.043*sin(phase)*spongeScale
   sponge.visible=scrub>0
   sponge.position.set(sx,center,sz)
   sponge.scale.setScalar(spongeScale*scrub)
   const hand=(a,b,c)=>[plate.position.x+a,plate.position.y+b*cos(angle)-c*sin(angle),
    plate.position.z+b*sin(angle)+c*cos(angle)]
   o.leftHand=hand(dish.r*.86,dish.h*.57,0)
   o.leftPalm=[.3,0,.91]
   const rub=hand(sx,center+.047,sz),grip=parcel.position
   const bottle=ease((u-.051)/.047)*ease((.293-u)/.062)
   const reachIn=ease((u-.18)/.1)*ease((.95-u)/.12)
   const move=(a,b,c)=>(a+(b-a)*reachIn)*(1-bottle)+c*bottle
   o.rightHand=[move(grip.x,rub[0],flask.position.x),move(grip.y+.22,rub[1],flask.position.y),move(grip.z,rub[2],flask.position.z)]
   o.rightPalm=[-.25-.5*scrub,0,-.72*scrub]
   // Small wave fronts follow the bottle and sponge. Each bead travels
   // along a short ballistic arc on the action clock, also at 3× or paused.
   const splash=max(flow,scrub,rinse),q=(u*18)%1
   wave.visible=drops.visible=splash>0
   if(!drops.visible)return
   wave.scale.setScalar(.036+.109*q)
   wave.position.set(-.035*flow,depth+.004,0);wave.material.opacity=(1-q)*splash*.7
   for(let j=0;j<drops.count;j++){
    const t=(u*24+.618*j)%1,a=2.4*j,rad=.065+t*(.06+.049*sin(j))
    const size=splash*(.005+.002*cos(j))*sin(PI*t)
    bead.position.set(rad*cos(a)-.067*flow,depth+4*t*(1-t)*(.091+.064*cos(j)+.063*rinse),rad*sin(a))
    bead.scale.set(size,size*1.74,size);bead.updateMatrix();drops.setMatrixAt(j,bead.matrix)
   }
   drops.instanceMatrix.needsUpdate=true
  }
  return {frame,dispose}
 }

 // Water and vapour share the actual pan's centre and elevation. Steam
 // follows action time, so pausing or skipping doesn't leave particles behind.
 function boilingWater(){
  const geometry=new T.BufferGeometry(),positions=new T.BufferAttribute(new Float32Array(48*3),3)
  const tint=new T.BufferAttribute(new Float32Array(48*4),4)
  geometry.setAttribute('position',positions);geometry.setAttribute('color',tint)
  const mist=new T.PointsMaterial({size:.32,vertexColors:true,transparent:true,depthWrite:false})
  mist.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',
    '#include <color_fragment>\n diffuseColor.a*=1.-smoothstep(.0,.5,length(gl_PointCoord-.5));')
  }
  const steam=new T.Points(geometry,mist)
  const bubbles=new T.InstancedMesh(new T.SphereGeometry(1,8,5),
   new T.MeshBasicMaterial({color:'#e4ffff',transparent:true,opacity:.68,depthWrite:false}),24)
  const bead=new T.Object3D(),wind=Game.weather(s).wind*.04
  for(const obj of [steam,bubbles]){
   obj.position.set(0,.637+potLift,d);obj.frustumCulled=false;site.add(obj)
  }
  function frame(u,t){
   const heat=ease((u-.12)*2.2)*ease((1-u)*14)
   steam.visible=bubbles.visible=heat>0
   if(!heat)return
   for(let j=0;j<bubbles.count;j++){
    const f=(t*(2.3+.61*cos(j))+.618*j)%1,r=.211*Math.sqrt((j+.5)/bubbles.count)
    bead.position.set(r*sin(j*2.4),-.003,r*cos(j*2.4))
    const size=heat*.021*sin(PI*f)
    bead.scale.set(size,.64*size,size);bead.updateMatrix();bubbles.setMatrixAt(j,bead.matrix)
   }
   bubbles.instanceMatrix.needsUpdate=true
   for(let j=0;j<positions.count;j++){
    const f=(t*(.76+.18*cos(j))+j*.618)%1,a=2.4*j+f*3.8
    const radius=.095+.07*sin(j*5+f*3),drift=f*f*wind
    positions.setXYZ(j,radius*cos(a)+drift*cos(angle),.044+f*(.4+.41*heat),radius*sin(a)+drift*sin(angle))
    tint.setXYZW(j,.94,.98,1,.18*heat*sin(PI*f)*(1-.48*f))
   }
   positions.needsUpdate=tint.needsUpdate=true
  }
  function dispose(){
   for(const obj of [bubbles,steam]){obj.geometry.dispose();obj.material.dispose()}
   bubbles.dispose()
  }
  return {frame,dispose}
 }

 // Keep sounds on the same action clock as the tools. Fishing repeats its
 // local phase for each cast, so count completed casts in the cursor.
 const recipe=kind==='cook'&&stop.i!=null?(stop.packed?Game.rations:Game.recipes)[stop.i][0]:''
 const boilingDish=kind==='boil'||/スープ|汁|ポタージュ|煮|シチュー|蒸し|鍋|ポトフ|ゆで|おひたし|ブイヤベース/.test(recipe)
 let heard=0
 function sounds(u,index){
  const from=heard-index
  if(u<=from)return
  heard=index+u
  if(u===1||u-from>.16||typeof CampAudio==='undefined'||typeof Tempo!=='undefined'&&Tempo.paused)return
  const at=(q,name,gain=1)=>{if(from<q&&u>=q)CampAudio.cue(name,gain)}
  if(cooking){
   if(stop.hearth&&!cold){
    const heat=boiling?ease((u-.12)*2.2):ease(u*6)
    if(heat)CampAudio.bed(boilingDish?'simmer':'sizzle',heat*ease((1-u)*14))
   }
   if(savor){
    for(let j=0;j<2;j++)at(.25*(j+.5)/2,'stir',.6)
    for(let j=0;j<4;j++)at(.25+.46*(j+.5)/4,'stir',.73)
    at(.73,'clink',.45)
    at(.78,'rustle',.41)
    at(.833,'rustle',.35)
   }else if(!boiling){
    const prep=cold&&!/ジュース|缶詰|ひとつかみ|ペースト|ピューレ/.test(recipe)
    for(let j=0;j<3;j++){
     // The spoon dips into the bowl once per full rotation.
     const dip=(j+.5)/3
     at(dip,prep&&j<2?'chop':'stir',cold?.65:.86)
     if(j===1)at(dip+.097,'clink',.49)
    }
   }
   at(.1,'clink',.52)
   at(.901,boiling||recipe.includes('ジュース')?'water':'clink',.68)
  }else if(processing&&Game.processes[stop.i].key==='lumber'){
   for(let j=0;j<4;j++){
    for(let k=0;k<4;k++)at(.17+.63*(j+k*.61/4)/4,'saw',k%2?.66:.86)
    at(.17+.63*(j+.95)/4,'chop',.36)
   }
  }else if(processing){
   const plane=stop.i===2,passes=plane?4:6
   for(let j=0;j<passes;j++)at(.17+.63*(j+.11)/passes,plane?'saw':'rustle',plane?.77:.44)
  }else if(chips){
   for(let j=0;j<3;j++)at((j+.5)/3,build?'chop':'axe',build?.82:.75)
   if(cut)at(.86,'split',.62)
  }else if(sand){
   for(let j=0;j<3;j++){
    at(.11+.68*(j+.28)/3,'rustle',.68)
    at(.11+.68*(j+.68)/3,'rustle',.41)
   }
  }else if(kind==='farm'||kind==='grade'){
   const water=String(stop.i).startsWith('water')
   for(let j=0;j<3;j++)at((j+.5)/3,water?'water':'rustle',.61)
  }else if(fish){
   at(.315,'water',.5)
   if(stop.casts?stop.casts[index].success:!stop.missed)at(.56,'water',.83)
  }else if(kind==='bathe'){
   for(let i=0;i<4;i++){
    at((i+.131)/4,'water',.91)
    at((i+.428)/4,'water',.69)
   }
  }else if(kind==='wash'){
   at(.115,'water',.6);at(.32,'stir',.51);at(.548,'stir',.48);at(.835,'water',.83)
  }else if(ripple||wash){
   at(.28,'water')
   if(wash)at(.79,'water',.56)
  }else if(tidy){
   if(stop.washing){
    at(.097,'water');at(.181,'water',.75);at(.274,'clink',.74)
    for(let i=0;i<7;i++)at(.269+i*.46/7,i%3?'stir':'water',i%3?.61:.49)
    at(.739,'water');at(.823,'water',.59);at(.916,'clink',.58)
   }else if(stop.storing){at(.49,'rustle',.7);at(.85,'clink',.5)}
   else{at(.22,'rustle',.57);at(.49,'rustle',.83)}
  }else if(seat||kind==='drink')at(.355,'sip')
  else if(pickup)at(.57,kind==='stone'?'stone':'rustle')
  else if(huntTrail)at(.51,'rustle',.71)
  else if(fire)at(kind==='heat'?.27:.49,kind==='heat'?'stone':'water',.65)
 }
 function pose(progress,t,index=0){
  const u=clamp(progress),blend=ease(u*8)*ease((1-u)*8),ph=u*PI*6,reach=(1-cos(ph))/2
  stirPan?.(u,t)
  sounds(u,index)
  if(processing)return processing(u,t)
  const o={hat:s.bag.includes(8),focus:.33*blend}
  if(sand){
   sand(o,u)
  }else if(kind==='farm'||kind==='grade'){
   const water=String(stop.i).startsWith('water')
   o.bendDown=blend*(water?.18:.72)
   o.lean=blend*(.24+.4*reach)
   o.focus=.44*blend
   if(water){o.tool='bucket';o.angle=.84*reach}
   o.rightHand=[-.16+.08*sin(ph),water?.84-.25*reach:.43-.27*reach,.46+.17*reach,blend]
   o.leftHand=[.21,.56-.25*reach,.38+.18*reach,blend]
  }else if(build){
   // Three blows on the same pin. Time the impact to the existing chop
   // cue, then let the wrist rebound while the weight is still forward.
   const blow=min(2,Math.floor(u*3)),q=u*3-blow
   const raise=ease(q/.29),strike=ease((q-.292)/.208),back=ease((q-.54)/.46)
   const recoil=.077*sin(PI*ease((q-.5)/.137))
   const high=raise-strike,hit=strike-back
   const drive=ease((q-.44)/.06)
   const weight=ease((q-.237)/.26)-ease((q-.59)/.41)
   const grip=ease(u*10)*ease((1-u)*10)
   const faceY=benchTop+.006+.017*(3-blow-drive)
   pin.position.set(pinX,faceY,benchZ)
   o.work=grip;o.rightGrip=1;o.leftGrip=.24
   o.tool=grip>.03?'hammer':''
   o.angle=.88-.62*high+(PI/2-.88)*hit-recoil*1.95
   o.rightPalm=[o.angle,0,0]
   o.lean=(.263-.037*high+.115*weight)*grip
   o.bendDown=(.186-.016*high+.067*weight)*grip
   o.focus=(.435-.054*high)*grip;o.look=-.111*grip
   o.shift=-.017-.041*high+.04*weight
   o.forward=.072-.016*high+.032*weight
   o.twist=-.081-.086*high+.187*weight
   o.roll=.027+.036*weight
   // At pi/2 the hammer's striking face lies .088 below the grip,
   // .27 forward. Keep the guide hand out of that arc.
   const handY=1.144+.196*high+(faceY+.088-1.144)*hit+.42*recoil
   const handZ=.382+.018*high+(benchZ-.27-.382)*hit
   o.rightHand=[pinX-.054*high-.014*(1-hit),handY,handZ,grip]
   o.leftHand=[.184,benchTop+.041,benchZ-(fastening?.026:.057),grip]
   o.leftPalm=[-1.44,-1.46,0]
   o.workAim=[pinX,faceY,benchZ]
   const burst=clamp((q-.5)/.128)
   chips.visible=burst>0&&burst<1
   chips.position.set(pinX,faceY+.037*sin(PI*burst),benchZ)
   chips.scale.setScalar(.38*sin(PI*burst))
  }else if(chips){
   const swing=reach*reach
   o.tool='axe';o.angle=.08+1.48*swing
   o.lean=(.06+.31*swing)*blend
   const a=-.12,b=1.57-.55*swing+h*swing,c=.24+(d-.71)*swing
   o.rightHand=[a,b,c,blend];o.leftHand=[a+.045,b-.115*cos(o.angle),c-.115*sin(o.angle),blend]
   chips.position.set(a,.84+h,d);chips.visible=swing>.88;chips.scale.setScalar(.5+3*(1-swing))
   if(cut){
    const fall=ease((u-.825)/.16)
    cut.rotation.x=fall*1.56
    cut.position.y=h+(kind==='bamboo'?.79:.53)*(1-fall)+.08*fall
   }
  }else if(fish){
   const missed=stop.casts?!stop.casts[index].success:stop.missed
   // Keep the rod in both hands between casts, drawing it over the
   // shoulder and flicking forward before the bobber hits the surface.
   const grip=(index?1:ease(u/.06))*(index+1<stop.casts?.length?1:ease((1-u)/.055))
   const release=ease((u-.09)/.12),wind=ease(u/.1)*(1-release)
   const hook=ease((u-.55)/.2),reset=ease((u-.89)/.11),raise=hook*(1-reset)
   const wait=release*(1-hook),bite=ease((u-.48)/.05)*(1-hook)
   const show=missed?0:ease((u-.64)/.13)*(1-reset)
   const handY=1.12+.29*wind-.12*wait+.23*raise,handZ=.37-.19*wind+.1*wait
   o.tool='fish';o.angle=.48-.94*wind+(.72+.03*sin(ph)+.13*bite)*wait-.21*raise
   o.rightHand=[-.16,handY,handZ,grip]
   o.leftHand=[.01+.67*show,handY+.055+.19*show,handZ+.034-.08*show,grip]
   o.lean=.12*wait-.08*wind+(missed?.12:-.06)*raise
   o.focus=.15*wait+(missed?.39:.02)*raise;o.look=.49*show
   // Project a short cast from the moving rod tip. The line slackens in
   // flight and tightens again when lifting the hook towards the free hand.
   const flight=clamp((u-.145)/.17),tipY=handY+1.72*cos(o.angle),tipZ=handZ+1.72*sin(o.angle)
   const surface=h+.025+.012*sin(t*7)-bite*.083
   const endX=-.16+.84*show
   const endY=tipY+(surface-tipY)*flight**2+.32*sin(PI*flight)+hook*(1.22+.37*show-.34*reset-surface)
   const endZ=tipZ+(cast-tipZ)*ease(flight)+hook*((missed?.99:.51-.19*show)-cast)
   fish.visible=!missed&&u>.55&&u<.95
   fish.position.set(endX,endY-.197*fish.scale.y,endZ)
   fish.rotation.y=sin(t*17);fish.rotation.z=.21*cos(t*23)*(1-.7*show)
   line.visible=u>.145&&u<.95
   bobber.visible=line.visible&&!fish.visible
   bobber.position.set(endX,endY,endZ)
   const p=line.geometry.attributes.position,slack=.22*sin(PI*flight)+.055*wait
   for(let j=0;j<p.count;j++){
    const f=j/(p.count-1)
    p.setXYZ(j,-.16+(endX+.16)*f,tipY+(endY-tipY)*f-4*f*(1-f)*slack,tipZ+(endZ-tipZ)*f)
   }
   p.needsUpdate=true
  }else if(huntTrail){
   const draw=ease((u-.1)*2.9),flight=clamp((u-.51)*8),flee=ease((u-(stop.missed?.37:.63))*2.71)
   o.tool='bow';o.focus=.14;o.leftHand=[.035,1.31,.46-.34*draw+.31*flight,blend];o.rightHand=[-.125,1.31,.57,blend]
   arrow.visible=u>.14&&u<.635;arrow.rotation.x=.49
   arrow.position.set(-.095*(1-flight)+(stop.missed?.52*flight:0),1.32+(ground(0,preyZ)-1.09)*flight,.75+flight*(preyZ-.75))
   huntTrail(flee,t)
  }else if(ripple){
   const dip=ease((u-.07)*3.3)*ease((.83-u)*3.5)
   o.tool='bucket';o.bendDown=.91*dip;o.lean=.8*dip
   o.rightHand=[-.372+.26*dip,.728+(.27+h-.728)*dip,.161+(min(.766,d)-.161)*dip]
   o.leftHand=[.24,.6,.34,dip]
  }else if(tidy){
   tidy.frame(o,u)
  }else if(season){
   season(o,u)
  }else if(stop.hearth){
   o.tool='spoon';o.angle=-.94+.08*cos(ph)
   o.lean=.83*blend;o.bendDown=.11*blend;o.focus=.47*blend
   o.rightHand=[-.05+.092*sin(ph),.76+potLift+.016*cos(ph),d-.357+.056*cos(ph),blend]
   o.leftHand=[.206,.73,.295,blend]
   if(boiling)boiling.frame(u,t)
   else if(!stirPan)ingredients.rotation.y=-ph*.52
  }else if(cooking){
   o.tool='spoon';o.angle=-.44;o.lean=(stop.desk?.14:.38)*blend;o.bendDown=stop.desk?0:.17*blend
   o.rightHand=[-.061+.109*sin(ph),.93+(stop.desk||0),d-.205+.073*cos(ph),blend]
  }else if(hygiene){
   hygiene.frame(o,u)
  }else if(wash){
   o.bendDown=.94*blend;o.lean=.74*blend;o.focus=.47*blend
   o.tool='spoon';o.angle=.04
   o.rightHand=[.086*cos(ph),.57-.044*reach,reachZ+.083*sin(ph),blend]
   o.leftHand=[.21,.26,reachZ,blend]
  }else if(seat||kind==='drink'){
   const sip=ease((u-.15)*5)*ease((.81-u)*5)
   o.bendDown=stop.seat?blend:0
   o.seated=seat&&!stop.seat?blend:0
   o.focus=.1-.25*sip
   o.tool='cup';o.angle=-.81*sip
   o.rightHand=[-.16+.11*sip,1.02-.447*o.bendDown-.786*o.seated+.45*sip,.33-.16*sip-.15*o.bendDown-.175*o.seated,blend]
  }else{
   const berry=fruit?fruit.map!==2:kind==='forage'&&[8,11,16,34,35,39].includes(stop.i),pull=ease((u-.59)*6),stretch=ease((u-.1)*4)*(1-pull)
   const g=pickup?.base,bend=stretch*(.8+.2*max(reach,ease((u-.45)*12)))
   o.bendDown=bend*(berry?.54:1);o.lean=(berry?.44:.79)*bend
   const a=g?.x??-.12,b=g?.y??.28,c=g?.z??reachZ
   const handY=.95+((b+.055)-.95)*bend,handZ=.29+(c-.29)*bend
   o.rightHand=[a,handY,handZ,blend]
   o.leftHand=[.211,handY+.11,handZ-.05,blend]
   if(pickup){
    const lift=ease((u-.57)*15)
    pickup.mesh.position.set(a,b+(handY-.055-b)*lift,c+(handZ-c)*lift)
    pickup.mesh.rotation.z=.25*pull
    pickup.mesh.visible=u<.848&&(!stop.fungus||u>=.57)
    if(stop.fungus&&u>=.57&&!pickup.taken){
     stop.fungus.lift();pickup.taken=true
    }
   }
  }
  if(ripple){
   const v=(fish?max(0,u-.315)*8:u*4)%1
   ripple.visible=fish?u>.315&&u<.68:u>.28&&u<.64
   ripple.position.set(fish?-.16:-.12,h+.021,fish?cast:d)
   ripple.scale.setScalar(.1+.46*v);ripple.material.opacity=.94*(1-v)
  }
  if(flames){
   const strength=kind==='heat'?ease((u-.21)*3):kind==='outFire'?ease((.73-u)*3):1
   flames.visible=strength>0;flames.scale.y=strength*(.94+.17*sin(t*23))
   lamp.intensity=(2.52+.37*cos(t*18))*strength
  }
  return o
 }
 function dispose(){
  boiling?.dispose()
  hygiene?.dispose()
  tidy?.dispose?.()
  site.removeFromParent()
  for(const mesh of meshes){mesh.removeFromParent();mesh.geometry.dispose();delete w.geo[mesh.name]}
  line?.geometry.dispose()
  for(const m of materials)m.dispose()
 }
 const prepare=ingredients?.name==='MealInPan'?meal=>{stirPan=meal.fillPan(ingredients)}:null
 return {pose,dispose,carry:tidy?.carry,prepare}
}
