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
 const build=kind==='build'||kind==='pipe',axe=kind==='bamboo'||kind==='kindle'||kind==='wood'&&s.bag.includes(3)
 const cooking=kind==='cook'||kind==='boil',cold=kind==='cook'&&stop.i!=null&&!(stop.packed?Game.rations:Game.recipes)[stop.i][4]
 // The permanent hearth already owns its stone ring, logs, flame and light.
 const fire=kind==='heat'||kind==='outFire'
 const potLift=stop.hearth?stop.hearthY-y+.18:stop.desk||0
 const seat=kind==='rest',wash=kind==='wash'||kind==='rinse'
 let pickup,cut,chips,line,ripple,fish,bobber,huntTrail,arrow,flames,lamp,ingredients,boiling
 const reachZ=max(.38,d-.34)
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
 if(kind==='worms'){
  for(let j=0;j<8;j++){
   const a=.29*sin(j*2.4),b=d+.2*cos(j*2.4)
   blob(a,ground(a,b),b,.21,.105,.16,j%2?'#51311d':'#714429')
  }
  layer()
  for(let j=0;j<9;j++)blob(.033*sin(j*.7),-.02*j,0,.021,.022,.022,j%2?'#df9175':'#c1685c')
  pickable(-.12,ground(-.12,reachZ)+.135,reachZ)
 }
 if(kind==='forage'){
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
 if(kind==='berry'&&!stop.fungus){
  for(let i=0;i<17;i++){
   const a=i*2.4,dx=.51*cos(a),dz=.42*sin(a),t=.67+.19*cos(i*2)
   const stem=f=>[dx*f,h-.06+t*f,d+.12+dz*f]
   rod(stem(0),stem(1),.021,'#664633',.006,6)
   for(let j=0;j<13;j++)leaf(...stem(.29+.058*j),j*2.4+a,.19,j%2?'#487234':'#789631')
   if(i%3===0)continue
   const [bx,by,bz]=stem(1)
   for(let j=0;j<4;j++)blob(bx+.054*sin(j*2.4),by-.025*j,bz+.053*cos(j*2.4),.043,.046,.043,j%2?'#f4422d':'#9c1f32')
  }
  layer()
 }
 if(kind==='berry'){
  rod([0,-.07,0],[0,.09,0],.009,'#728c3f')
  leaf(0,.07,0,2,.13,'#6a993f')
  for(let i=0;i<5;i++)blob(.052*sin(i*2.4),.05-.026*i,.042*cos(i*2.4),.046,.052,.044,i%2?'#de2232':'#f5502c')
  pickable(-.15,h+.57,reachZ)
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
 if(build){
  for(const a of [-.48,.48]){
   for(const j of [-1,1])log([a,-.07,d+j*.24],[a,.77,d-j*.08],.057)
   for(let i=0;i<3;i++)rod([a,.58+.033*i,d],[a,.61+.033*i,d],.103,'#cc9754')
  }
  if(kind==='pipe'){
   rod([-.84,.8,d],[.84,.8,d],.088,'#7e9d47')
   for(let i=-2;i<3;i++)rod([i*.32,.8,d],[i*.32+.028,.8,d],.096,'#e0cc83')
  }else{
   box(0,.79,d,1.47,.115,.29,'#bf8b56')
   for(let i=0;i<3;i++)box(0,.05+i*.1,d+.27,1.22,.097,.16,'#946038')
  }
  layer()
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
  rod([0,.63,d],[0,.636,d],.251,kind==='boil'?'#73b5bd':'#b85b29',.251,24)
  layer().position.y=potLift
  if(kind==='boil')boiling=boilingWater()
  else{
   for(let i=0;i<17;i++){
    const r=.2*Math.sqrt((i+.5)/17)
    blob(r*sin(i*2.4),0,r*cos(i*2.4),.04,.033,.047,i%2?'#ffcf77':'#8ca237')
   }
   ingredients=layer()
   ingredients.position.set(0,.637+potLift,d)
  }
 }
 if(seat&&!stop.seat){
  log([-.45,.187,-.207],[.45,.187,-.207],.209);layer()
 }
 if(wash){
  rod([0,0,reachZ],[0,.24,reachZ],.184,'#815432',.225,18)
  for(const [a,r] of [[.035,.198],[.21,.228]])rod([0,a,reachZ],[0,a+.026,reachZ],r,'#546260',r,18)
  rod([0,.24,reachZ],[0,.246,reachZ],.201,'#74c4cf',.201,18)
  layer()
 }
 // The workpiece is a real prop, aligned with the table or the seated
 // camper's lap. Reveal only the strands or staves completed by each pass.
 const processing=kind==='process'?processKit():null
 function processKit(){
  const id=stop.i,lap=stop.surface==null,level=lap?.268:stop.surface-y+.014,reach=lap?.177:.523
  const kit=new T.Group(),fibres=['#c2ac62','#799341','#dbba70']
  kit.position.set(0,level,reach);site.add(kit)
  const part=()=>{const m=layer();kit.add(m);return m}
  let result,tool,debris
  // Each row contributes the same number of triangles to the merged mesh.
  const rows=[84,12,4][id]
  if(lap){
   box(0,-.027,0,.577,.042,.342,'#75432c')
   for(let j=-2;j<=2;j++)box(0,-.006,j*.067,.569,.01,.064,j%2?'#c58b50':'#be7e41')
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
   box(0,.005,0,.125,.01,.055,'#575960')
   box(0,.026,0,.118,.037,.052,'#b27539')
   box(-.008,.042,0,.029,.03,.042,'#344544',0,-.4)
   rod([-.05,.054,0],[.05,.054,0],.021,'#6a4026')
   tool=part()
   for(let j=0;j<8;j++)box(.014*j,.058*sin(j*4),.063*cos(j*2),.031,.004,.01,'#f9d09d',j,j*.729)
   debris=part()
  }
  const perRow=result.geometry.attributes.position.count/rows
  return (u,t)=>{
   const rest=ease(u/.14)*ease((1-u)/.14),hold=ease((u-.105)/.085)*ease((.92-u)/.095)
   const progress=clamp((u-.17)/.63),pass=progress*rows,row=min(rows-1,Math.floor(pass)),q=pass-row
   const work=hold>.01,phase=progress*PI*14
   kit.visible=u>.07&&u<.953
   kit.scale.setScalar(ease((u-.07)/.06)*ease((.953-u)/.06))
   result.geometry.setDrawRange(0,Math.floor(pass)*perRow)
   tool.visible=work&&progress<1
   const o={seated:lap?(stop.sheltered?1:rest):0,lean:rest*(lap?.21:.39)+.038*sin(phase),
    focus:.57*rest,look:.09*sin(phase),gaze:lap?-1.04:-.91,hat:s.bag.includes(8)}
   const hand=(a,b,c)=>[a,level+b,reach+c,hold]
   if(id===0){
    const [a,b,c]=coil(pass,0)
    tool.position.set(a,b+.014,c);tool.rotation.y=sin(phase)*.53
    o.leftHand=hand(a+.107,.085+.027*cos(phase),c-.047*sin(phase))
    o.rightHand=hand(a-.038,.062+.026*sin(phase),c)
   }else if(id===1){
    const x=(row%2?-1:1)*(.32*ease(q)-.16),z=.121-row*.022
    tool.position.set(x,.043,z)
    o.rightHand=hand(x-.055,.083,z)
    o.leftHand=hand(.178,.072+.033*sin(q*PI),z-.049)
   }else{
    const cut=ease(q/.72),reset=ease((q-.72)/.28),x=-.18+.36*(cut-reset),z=.111-.074*row
    tool.position.set(x,.045+.053*sin(PI*reset),z)
    o.rightHand=hand(x-.02,.12+.053*sin(PI*reset),z)
    o.leftHand=hand(.223,.086,z+.051)
    debris.visible=work&&q>.11&&q<.72
    debris.position.set(x+.055,.06+.065*sin(PI*cut),z)
    debris.rotation.x=q*6
   }
   o.task=u<.17?(id===2?'木材を並べる':'蔦をほぐす'):u<.82?['蔦をより合わせる','蔦を交互に編む','かんなで板を削る'][id]:Game.processes[id].name+'が完成'
   return o
  }
 }
 const tidy=kind==='tidy'?tidyKit():null
 function tidyKit(){
  const store=stop.storing,reach=stop.surface==null?min(d,.66):.56
  const level=stop.surface==null?ground(0,reach):stop.surface-y
  let crumbs,paper,lid
  // A green waxed wrap with two bands and a loop for carrying it.
  box(0,.076,0,.269,.15,.196,'#216b58')
  box(0,.084,0,.043,.169,.202,'#f4c269')
  box(0,.084,0,.273,.172,.036,'#e9b558')
  for(const j of [-1,1])rod([j*.061,.147,0],[j*.024,.22,0],.012,'#643f29')
  rod([-.027,.22,0],[.027,.22,0],.013,'#704028')
  const parcel=layer()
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
  }else{
   box(0,.006,0,.395,.012,.324,'#eddbaf')
   paper=layer();paper.position.set(0,level+.003,reach)
   for(let j=0;j<10;j++){
    const a=j*2.4,r=.04+j*.011
    blob(r*sin(a),.034,r*cos(a)*.72,.047,.034,.038,['#b44729','#7c922d','#db973e'][j%3])
   }
   crumbs=layer();crumbs.position.set(0,level+.017,reach)
  }
  function carry(o,t){
   if(parcel.parent!==w.actor.root)w.actor.root.add(parcel)
   const bob=.025*sin(t*9)
   parcel.visible=true;parcel.position.set(-.386,.563+bob,.175)
   o.rightHand=[-.386,.783+bob,.175]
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
   parcel.position.set(-.386*(1-at),.563*(1-at)+(level+.04)*at+arc,.175*(1-at)+reach*at)
   parcel.visible=store?u>0&&u<.74:u>.42&&u<1
   const point=parcel.position
   if(store){
    const open=ease(u/.17)*ease((.87-u)/.22)
    lid.rotation.x=1.84*open
    o.rightHand=[point.x,point.y+.22+.24*release,point.z-.18*release,ease((1-u)*6)]
    o.leftHand=[.143,level+.33+.14*open,reach-.154+.088*open,ease(u/.19)*ease((1-u)*7)]
   }else{
    const sweep=ease((u-.14)/.34)
    crumbs.scale.set(1-.62*sweep,1-pack,1-.62*sweep)
    paper.scale.set(1-.34*pack,1,1-.41*pack);paper.visible=u<.65
    parcel.scale.set(.72+.28*pack,pack,.72+.28*pack)
    const spread=.19-.125*sweep
    o.rightHand=[point.x-spread*(1-pack),point.y+.047+.173*pack,point.z+.066*sin(u*29)*(1-pack),ease(u/.2)]
    o.leftHand=[spread,level+.076+.08*pack,reach-.054*cos(u*29),bend]
   }
  }
  return {frame,carry,parcel}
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

 function pose(progress,t,index=0){
  const u=clamp(progress),blend=ease(u*8)*ease((1-u)*8),ph=u*PI*6,reach=(1-cos(ph))/2
  if(processing)return processing(u,t)
  const o={hat:s.bag.includes(8),focus:.33*blend}
  if(kind==='farm'){
   const water=String(stop.i).startsWith('water')
   o.bendDown=blend*(water?.18:.72)
   o.lean=blend*(.24+.4*reach)
   o.focus=.44*blend
   if(water){o.tool='bucket';o.angle=.84*reach}
   o.rightHand=[-.16+.08*sin(ph),water?.84-.25*reach:.43-.27*reach,.46+.17*reach,blend]
   o.leftHand=[.21,.56-.25*reach,.38+.18*reach,blend]
  }else if(chips){
   const swing=reach*reach
   o.tool=build?'hammer':'axe';o.angle=.08+1.48*swing
   o.lean=(.06+.31*swing)*blend
   const a=-.12,b=1.57-(build?.69:.55)*swing+h*swing,c=.24+(d-(build?.52:.71))*swing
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
  }else if(stop.hearth){
   o.tool='spoon';o.angle=-.94+.08*cos(ph)
   o.lean=.83*blend;o.bendDown=.11*blend;o.focus=.47*blend
   o.rightHand=[-.05+.092*sin(ph),.76+potLift+.016*cos(ph),d-.357+.056*cos(ph),blend]
   o.leftHand=[.206,.73,.295,blend]
   if(boiling)boiling.frame(u,t)
   else ingredients.rotation.y=-ph*.52
  }else if(cooking){
   o.tool='spoon';o.angle=-.44;o.lean=(stop.desk?.14:.38)*blend;o.bendDown=stop.desk?0:.17*blend
   o.rightHand=[-.061+.109*sin(ph),.93+(stop.desk||0),d-.205+.073*cos(ph),blend]
  }else if(wash){
   o.bendDown=.94*blend;o.lean=.74*blend;o.focus=.47*blend
   if(kind==='wash'){
    const lift=ease((u-.27)*5)*ease((.84-u)*5)
    o.rightHand=[-.069,.258+.653*lift,reachZ-.097*lift,blend]
    o.leftHand=[.069,.258+.653*lift,reachZ-.097*lift,blend]
   }else{
    o.tool='spoon';o.angle=.04
    o.rightHand=[.086*cos(ph),.57-.044*reach,reachZ+.083*sin(ph),blend]
    o.leftHand=[.21,.26,reachZ,blend]
   }
  }else if(seat||kind==='drink'){
   const sip=ease((u-.15)*5)*ease((.81-u)*5)
   o.bendDown=seat?blend:0
   o.focus=.1-.25*sip
   o.tool='cup';o.angle=-.81*sip
   o.rightHand=[-.16+.11*sip,1.02-.447*o.bendDown+.45*sip,.33-.16*sip-.15*o.bendDown,blend]
  }else{
   const berry=kind==='berry'||kind==='forage'&&[8,11,16,34,35,39].includes(stop.i),pull=ease((u-.59)*6),stretch=ease((u-.1)*4)*(1-pull)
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
  tidy?.parcel.removeFromParent()
  site.removeFromParent()
  for(const mesh of meshes){mesh.geometry.dispose();delete w.geo[mesh.name]}
  line?.geometry.dispose()
  for(const m of materials)m.dispose()
 }
 return {pose,dispose,carry:tidy?.carry}
}
