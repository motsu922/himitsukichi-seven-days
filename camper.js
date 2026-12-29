// A jointed hiker, built in metres. +Z is forward; hands and feet solve to targets in body space.
function Camper(){
 const T=THREE,V=(...p)=>new T.Vector3(...p),pi=Math.PI,{sin,cos}=Math
 const materials={},geometries={}
 function group(parent,x=0,y=0,z=0){
  const g=new T.Group();g.position.set(x,y,z);parent?.add(g);return g
 }
 function mesh(p,type,c,x,y,z,w,h,d){
  if(!geometries[type])geometries[type]=type==='ball'?new T.SphereGeometry(1,14,10):type==='box'?new T.BoxGeometry():type==='tuft'?new T.DodecahedronGeometry(1,0):new T.CylinderGeometry(type==='cone'?.76:1,1,1,12)
  const o=new T.Mesh(geometries[type],materials[c]??=new T.MeshStandardMaterial({color:c,roughness:.81,flatShading:type==='tuft'}))
  o.position.set(x,y,z);o.scale.set(w,h,d);p.add(o);o.castShadow=true;o.receiveShadow=true;return o
 }
 const oval=(...a)=>mesh(a[0],'ball',...a.slice(1)),box=(...a)=>mesh(a[0],'box',...a.slice(1)),tube=(...a)=>mesh(a[0],'tube',...a.slice(1))
 const root=group(),body=group(root),head=group(body,0,.586,.032),straps=group(body)
 const skin='#c88b68',hair='#302523',cap='#b74722',coat='#34675e',teal='#24453f',scarf='#ae5329',pants='#353f46',boot='#70482f',strap='#302d28',cream='#f0dfbe',leather='#976237'
 const shade=new T.Mesh(new T.CircleGeometry(.225,32),new T.MeshBasicMaterial({color:0x1c2019,transparent:true,opacity:.26,depthWrite:false}))
 shade.rotation.x=-pi/2;shade.position.y=.015;root.add(shade)
 // Tapered elliptical sections give each garment a tailored profile.
 function form(parent,c,rings,wrinkles=0){
  const g=new T.BufferGeometry(),pts=[],idx=[],n=24
  for(let k=0;k<rings.length;k++){
   let [y,w,d,z=0]=rings[k]
   for(let j=0;j<n;j++){
    let a=2*pi*j/n,q=1+wrinkles*(sin(5*a+k*.4)+.61*cos(9*a+k*.87))
    pts.push(sin(a)*w*q,y+wrinkles*d*.61*cos(a*3+k),z+cos(a)*d*q)
    if(k>0){
     let u=(k-1)*n+j,v=(k-1)*n+(j+1)%n
     idx.push(u,v,v+n,u,v+n,u+n)
    }
   }
  }
  for(let j=1;j<n-1;j++){
   const k=n*(rings.length-1)
   idx.push(0,j+1,j,k,k+j,k+j+1)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(idx);g.computeVertexNormals()
  const o=new T.Mesh(g,materials[c]??=new T.MeshStandardMaterial({color:c,roughness:.86}))
  o.receiveShadow=o.castShadow=true;parent.add(o);return o
 }
 function seam(p,c,r,...points){
  const curve=new T.CatmullRomCurve3(points.map(t=>V(...t)))
  const m=new T.Mesh(new T.TubeGeometry(curve,Math.max(8,points.length*3),r,6,false),materials[c]??=new T.MeshStandardMaterial({color:c}))
  p.add(m);m.castShadow=true;return m
 }
 oval(body,pants,0,.009,-.009,.177,.116,.128)
 form(body,coat,[[-.026,.178,.121],[.015,.195,.137],[.04,.193,.135],[.078,.187,.12],[.119,.193,.137],[.154,.167,.12],[.217,.174,.129],[.265,.188,.133],[.324,.183,.143],[.42,.209,.137],[.476,.227,.118],[.51,.207,.111],[.56,.093,.081]],.027)
 tube(body,skin,0,.574,.016,.068,.17,.063)
 form(body,teal,[[.482,.135,.115],[.525,.121,.111],[.583,.11,.099],[.591,.105,.097]],.04)
 oval(body,'#2a534b',0,.477,-.073,.195,.096,.131)
 seam(body,teal,.006,[0,-.01,.128],[0,.055,.136],[0,.17,.128],[0,.325,.147],[0,.42,.139],[0,.528,.114])
 box(body,'#b0996e',0,.432,.15,.013,.044,.01)
 for(const s of [-1,1]){
  seam(straps,strap,.029,[s*.158,.11,.058],[s*.149,.233,.084],[s*.132,.384,.116],[s*.151,.51,.054],[s*.141,.53,-.091],[s*.139,.36,-.161])
  box(straps,'#413f36',s*.136,.357,.139,.055,.067,.021).rotation.z=s*.12
  box(straps,'#978975',s*.136,.359,.152,.043,.01,.011)
  seam(body,'#254b42',.006,[s*.13,.119,.1],[s*.102,.161,.106],[s*.086,.205,.121])
 }
 seam(straps,strap,.013,[-.136,.335,.139],[0,.333,.154],[.136,.335,.139])
 box(straps,'#504d42',.021,.332,.162,.05,.031,.019)
 tube(body,'#945331',0,.579,.016,.086,.047,.087)
 // Jaw, cheekbones, temples, hairline and ears.
 form(head,skin,[[-.004,.027,.031,.061],[.009,.05,.059,.034],[.039,.071,.079,.013],[.068,.076,.087,.009],[.095,.082,.093,.004],[.111,.083,.091,.001],[.136,.08,.096,0],[.167,.083,.099,-.002],[.198,.073,.091,-.007],[.227,.044,.061,-.01],[.237,.008,.01,-.01]])
 oval(head,hair,0,.136,-.043,.091,.112,.081)
 for(const j of [-1,1]){
  oval(head,skin,j*.081,.084,-.006,.014,.029,.02)
  oval(head,'#99583e',j*.091,.085,-.002,.005,.018,.012)
  oval(head,hair,j*.077,.132,.004,.012,.052,.035)
  oval(head,'#d1ad92',j*.032,.106,.087,.016,.006,.006).rotation.y=.35*j
  oval(head,'#322b21',j*.032,.106,.092,.005,.005,.003)
  oval(head,'#f6e7c7',j*.031,.108,.095,.0014,.0014,.001)
  seam(head,hair,.0037,[.015*j,.119,.095],[.035*j,.123,.09],[.055*j,.119,.075])
  seam(head,'#7b432e',.0016,[.016*j,.106,.093],[.032*j,.112,.092],[.049*j,.106,.082])
  oval(head,'#b17753',.01*j,.076,.097,.009,.005,.009)
  seam(head,hair,.004,[j*.079,.111,.017],[j*.076,.067,.028],[j*.065,.044,.042],[.039*j,.016,.076],[0,.009,.091])
 }
 form(head,skin,[[.071,.009,.009,.094],[.078,.014,.015,.102],[.086,.012,.012,.102],[.118,.007,.007,.091]])
 oval(head,'#9c5948',0,.047,.094,.023,.005,.005)
 seam(head,'#693a30',.0018,[-.021,.048,.092],[0,.047,.099],[.021,.048,.092])
 form(head,cap,[[.148,.094,.113,-.005],[.163,.097,.115,-.005],[.201,.093,.11,-.008],[.229,.082,.095,-.008],[.247,.061,.07,-.009],[.26,.019,.025,-.01]],.018)
 tube(head,'#8e3d1f',0,.157,-.005,.097,.013,.115)
 oval(head,cap,0,.152,.113,.094,.009,.074).rotation.x=.125
 box(head,'#ddbb85',0,.198,.102,.048,.028,.004)
 const brim=tube(head,'#c2924b',0,.159,-.005,.183,.012,.206)
 const pack=group(body,0,.278,-.217)
 form(pack,'#715137',[[-.25,.119,.076],[-.223,.165,.098],[-.14,.176,.116],[-.088,.174,.112],[.078,.168,.119],[.178,.172,.102],[.219,.137,.086]],.034)
 form(pack,'#87613e',[[.122,.167,.128],[.153,.187,.138],[.222,.174,.12],[.25,.131,.081]],.022)
 oval(pack,'#855937',0,-.087,-.102,.137,.14,.051)
 for(const j of [-1,1]){
  seam(pack,strap,.014,[j*.1,.23,-.06],[j*.114,.134,-.116],[j*.108,-.03,-.139],[j*.104,-.187,-.114],[j*.089,-.23,-.077])
  box(pack,'#252729',j*.111,.076,-.141,.041,.053,.019)
  box(pack,'#a19074',j*.111,.072,-.151,.031,.009,.007)
  tube(pack,'#525040',.164*j,-.116,0,.045,.175,.07)
 }
 const roll=group(pack,0,.278,0)
 tube(roll,'#40625b',0,0,0,.066,.418,.066).rotation.z=pi/2
 for(const j of [-1,1])tube(roll,strap,j*.113,0,0,.069,.032,.069).rotation.z=pi/2
 const limbs=[]
 for(const side of [-1,1]){
  const upper=form(root,coat,[[-.52,.054,.065],[-.425,.081,.084],[-.292,.082,.085],[-.084,.076,.077],[.207,.072,.072],[.29,.079,.08],[.411,.066,.067],[.5,.065,.067]],.041)
  const elbow=oval(root,coat,0,0,0,.068,.067,.069)
  const fore=form(root,coat,[[-.5,.064,.065],[-.41,.068,.067],[-.282,.073,.07],[-.181,.066,.067],[.047,.066,.071],[.154,.057,.057],[.255,.066,.06],[.38,.049,.042]],.047)
  const hand=group(root),palm=group(hand)
  oval(palm,skin,0,-.003,0,.036,.05,.043)
  for(let j=0;j<4;j++){
   const z=(j-1.5)*.018
   oval(palm,skin,-side*.008,-.046,z,.012,.031-Math.abs(j-1.4)*.003,.011).rotation.z=-.42*side
   oval(palm,skin,-side*.028,-.065,z,.019,.011,.01).rotation.z=-.22*side
  }
  oval(palm,skin,-side*.027,.003,.03,.017,.036,.016).rotation.z=-.67*side
  const thigh=form(root,pants,[[-.52,.077,.086],[-.33,.098,.108],[-.12,.092,.105],[.14,.087,.092],[.21,.081,.085],[.37,.079,.086],[.49,.069,.069]],.029)
  const knee=oval(root,pants,0,0,0,.074,.071,.078)
  const shin=form(root,'#35424a',[[-.49,.068,.071],[-.33,.079,.077],[-.29,.078,.078],[-.02,.073,.077],[.16,.062,.062],[.245,.069,.071],[.32,.061,.064],[.386,.066,.066],[.45,.059,.054]],.049)
  const foot=group(root)
  form(foot,boot,[[-.088,.066,.135,.046],[-.049,.071,.139,.047],[-.012,.065,.116,.028],[.039,.063,.082,.006],[.087,.069,.081,0]])
  form(foot,'#282725',[[-.117,.069,.142,.048],[-.096,.073,.147,.048],[-.081,.072,.14,.047]])
  tube(foot,'#41362b',0,.082,0,.07,.022,.081)
  for(let j=0;j<4;j++)for(const s of [-1,1])box(foot,'#b49362',0,.042-j*.021,.083+j*.021,.083,.006,.007).rotation.y=.29*s
  const wrist=tube(root,teal,0,0,0,.05,.059,.05)
  limbs.push({side,upper,elbow,fore,hand,palm,thigh,knee,shin,foot,wrist})
 }
 const up=V(0,1,0)
 function segment(o,a,b){
  o.position.copy(a).lerp(b,.5);o.scale.y=a.distanceTo(b)+.037
  o.quaternion.setFromUnitVectors(up,b.clone().sub(a).normalize())
 }
 function bend(a,b,guide,len){
  const axis=b.clone().sub(a).normalize()
  guide.addScaledVector(axis,-guide.dot(axis)).normalize()
  return a.clone().lerp(b,.5).addScaledVector(guide,Math.sqrt(Math.max(.0003,len*len-a.distanceToSquared(b)*.25)))
 }
 const right=limbs[0].hand,tools={}
 function tool(name){return tools[name]=group(right)}
 const axe=tool('axe')
 tube(axe,leather,0,.193,0,.024,.694,.024)
 box(axe,'#46525a',0,.455,.043,.082,.133,.226)
 box(axe,'#d0d8d3',0,.455,.159,.066,.174,.048)
 const hammer=tool('hammer')
 tube(hammer,boot,0,.105,0,.023,.387,.025);box(hammer,'#465052',0,.27,0,.103,.11,.252)
 const rod=tool('fish')
 tube(rod,'#7e451e',0,.76,0,.017,1.93,.017)
 tube(rod,strap,0,.035,0,.031,.36,.031)
 tube(rod,'#d99839',-.035,.121,0,.059,.069,.06).rotation.z=pi/2
 const bucket=tool('bucket')
 tube(bucket,'#527784',0,-.262,0,.151,.253,.15)
 tube(bucket,'#c2d4cc',0,-.151,0,.156,.024,.159)
 tube(bucket,'#6fd2ec',0,-.133,0,.137,.011,.137)
 for(let j of [-1,1])box(bucket,'#655338',j*.07,-.081,0,.021,.217,.023).rotation.z=j*.77
 const spoon=tool('spoon')
 tube(spoon,leather,0,-.105,0,.019,.416,.019)
 oval(spoon,boot,0,-.321,0,.045,.07,.026)
 const cup=tool('cup')
 tube(cup,cream,0,.048,.053,.076,.153,.075)
 tube(cup,'#874d26',0,.126,.053,.067,.007,.067)
 const bow=tool('bow')
 for(let j of [-1,1]){box(bow,leather,0,.25*j,-.109,.036,.57,.043).rotation.x=-.51*j;box(bow,cream,0,.23*j,-.28,.009,.49,.009)}
 const haul=group(body,0,.309,-.406),bundles={}
 for(let kind of ['wood','bamboo','stone','fruit','fish']){
  const g=bundles[kind]=group(haul)
  if(kind==='wood'||kind==='bamboo'){
   const bamboo=kind==='bamboo'
   for(let j=0;j<3;j++){
    const pole=group(g,(j-1)*.124,.02,0);pole.rotation.z=-.43
    tube(pole,bamboo?'#789132':'#704127',0,0,0,.069,bamboo?1.25:.97,.069)
    tube(pole,bamboo?'#bcc662':'#e6b77a',0,bamboo?.625:.49,0,.06,.01,.06)
    if(bamboo)for(let y of [-.48,-.18,.13,.46])tube(pole,'#bbc56a',0,y,0,.076,.033,.076)
   }
   box(g,cream,0,0,-.078,.4,.056,.028).rotation.z=-.43
  }else{
   box(g,'#ce8d3f',0,-.028,0,.41,.232,.166)
   for(let j=0;j<4;j++)oval(g,kind==='stone'?'#8e8982':kind==='fish'?'#96beca':j%2?'#d44525':'#ffac11',j*.084-.123,.11,0,.066,kind==='fish'?.18:.069,.061)
  }
 }
 function pose(t,{walk=0,step=t*10,bendDown=0,lean=0,look=0,focus=0,leftHand,rightHand,tool='',angle=0,load='',hat=false}={}){
  brim.visible=hat
  straps.visible=pack.visible=!!load
  roll.visible=false
  for(const k in tools)tools[k].visible=k===tool
  if(tools[tool])tools[tool].rotation.x=angle
  for(const k in bundles)bundles[k].visible=load===k
  const wave=sin(t*3),hip=.909-bendDown*.447-walk*(.018+.024*sin(step)**2)
  body.position.set(.018*walk*sin(step),hip+.007*wave,-.15*bendDown)
  body.rotation.set(lean+.075*walk+.013*wave,.093*walk*sin(step),-.029*walk*sin(step))
  head.rotation.set(focus-lean*.56+.027*sin(2*t),look+.067*sin(t*1.24),.032*cos(t*1.45))
  body.updateMatrix()
  for(const l of limbs){
   const j=l.side,stride=sin(step)*j*walk,lift=Math.max(0,j*cos(step))*walk
   const a=V(.088*j,hip,-.143*bendDown),b=V(.104*j,.118+.13*lift,.32*stride+.092*j*bendDown)
   const k=bend(a,b,V(j*.19,0,1),.406)
   segment(l.thigh,a,k);segment(l.shin,k,b);l.knee.position.copy(k);l.foot.position.copy(b)
   l.foot.rotation.x=lift*.29
   const shoulder=V(.209*j,.467,0).applyMatrix4(body.matrix)
   const target=V(j*.248,hip-.137+.105*Math.abs(stride),.086-.304*stride).lerp(shoulder.clone().add(V(.06*j,-.48,.205)),bendDown)
   const gesture=j===-1?rightHand:leftHand
   if(gesture)target.lerp(V(...gesture),gesture[3]??1)
   const e=bend(shoulder,target,V(j*.55,-.66,-1),.316)
   segment(l.upper,shoulder,e);segment(l.fore,e,target);l.elbow.position.copy(e);l.wrist.position.copy(e).lerp(target,.77)
   l.hand.position.copy(target)
   l.wrist.quaternion.copy(l.fore.quaternion)
   l.palm.rotation.x=tool?angle-.5:-.11+.51*stride
   l.palm.rotation.z=tool?j*.84:0
   l.foot.rotation.y=j*.09
  }
 }
 return {root,pose,shade,rod,right}
}
