// Passing hikers and wildlife are visitors to the existing scene. No game time,
// terrain random numbers, inventory or saved resource keys are changed here.
function Encounter(w,s,type,ground){
 const T=THREE,{sin,cos,atan2,hypot,abs,max,min,PI}=Math,V=(...a)=>new T.Vector3(...a)
 const clamp=(n,a=0,b=1)=>max(a,min(b,n)),ease=n=>clamp(n)**2*(3-2*clamp(n))
 // Keep the two original incident IDs stable for queued trips and saved games.
 const human=type==='camper',small=type==='rabbit'
 const species=human?'camper':(small?['japaneseHare','wallaby','mountainHare','agouti']:['serow','cassowary','reindeer','tapir'])[s.map]
 const wallaby=species==='wallaby',cassowary=species==='cassowary',serow=species==='serow'
 const agouti=species==='agouti',tapir=species==='tapir',hare=small&&!wallaby&&!agouti
 const hoofed=serow||species==='reindeer'
 // Clearance, crossing distance, heading from the trail and stride length.
 const [pad,travel,crossing,stride]={
  camper:[.32,3.2,2.98,.66],japaneseHare:[.24,2.3,2.56,.36],mountainHare:[.24,2.3,2.56,.36],
  wallaby:[.69,3.1,2.17,.5],cassowary:[.57,3.8,1.52,.57],serow:[.57,2.7,2.4,.42],
  reindeer:[.62,2.7,2.34,.5],agouti:[.24,2.3,2.17,.18],tapir:[.95,2.7,1.52,.48]
 }[species]
 const root=new T.Group(),geometry=new Set(),materials=new Map(),maps=new Set()
 root.userData.species=species
 root.name='encounter-'+type;root.rotation.order='YXZ';root.visible=false;w.scene.add(root)
 let place,head,dead=false
 const group=(parent,x=0,y=0,z=0)=>{
  const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g
 }
 // Bake compound animal parts at the joints. Their varying coat colours share
 // a material and their silhouettes stay smooth at eye level.
 function wildlife(){
  const coat=new T.MeshStandardMaterial({vertexColors:true,roughness:.86})
  const ball=new T.SphereGeometry(1,16,10),tube=new T.CylinderGeometry(1,1,1,9)
  const up=V(0,1,0),q=new T.Quaternion(),vec=V()
  let points=[],colors=[],indices=[]
  function shape(source,c,x,y,z,a,b,d,taper=0){
   const color=new T.Color(c),base=points.length/3,p=source.attributes.position
   for(let j=0;j<p.count;j++){
    vec.fromBufferAttribute(p,j)
    const size=1+taper*(vec.y+.5),tone=.91+.09*vec.y
    vec.set(a*size*vec.x,b*vec.y,d*size*vec.z).applyQuaternion(q)
    points.push(x+vec.x,y+vec.y,z+vec.z)
    colors.push(color.r*tone,color.g*tone,color.b*tone)
   }
   for(const j of source.index.array)indices.push(j+base)
  }
  function oval(c,x,y,z,a,b,d,tilt=0,slant=0){
   q.setFromEuler(new T.Euler(tilt,0,slant));shape(ball,c,x,y,z,a,b,d)
  }
  function bone(c,p,t,r,end=r){
   const a=V(...p),dir=V(...t).sub(a),h=dir.length()
   a.addScaledVector(dir,.5);q.setFromUnitVectors(up,dir.normalize())
   shape(tube,c,a.x,a.y,a.z,r,h,r,end/r-1)
  }
  function finish(parent,x=0,y=0,z=0){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(points,3))
   g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
   g.setIndex(indices);g.computeVertexNormals()
   points=[];colors=[];indices=[]
   const mesh=new T.Mesh(g,coat)
   mesh.castShadow=mesh.receiveShadow=true;mesh.position.set(x,y,z)
   parent.add(mesh);return mesh
  }
  const body=group(root),legs=[],ears=[]
  const neck=(y,z)=>{head=group(body,0,y,z);return head}
  const shadow=new T.Mesh(new T.CircleGeometry(1,28),new T.MeshBasicMaterial({color:0x241b0f,opacity:.18,transparent:true,depthWrite:false}))
  shadow.rotation.x=-PI/2;shadow.position.y=.008
  shadow.scale.set(hare||agouti?.13:tapir?.35:.23,hare||agouti?.23:wallaby?.34:tapir?.73:.49,1);root.add(shadow)
  const cream='#f5e7ce',dark='#332b28',eye='#171313'
  function eyes(j,x,y,z,r){
   oval(eye,x*j,y,z,r*.72,r,r*1.06)
   oval('#fffce5',(x+r*.54)*j,y+r*.36,z+r*.4,r*.23,r*.23,r*.23)
  }
  // Agile wallaby. Its hind legs spring together, the long tail acting as
  // a counterweight. The forepaws stay tucked, clear of the ground.
  function macropod(){
   const fur='#c28d53',tan='#9a6940',pale='#f5d8a9'
   const face=neck(.721,.212)
   oval(fur,0,.389,-.045,.15,.298,.186,.41)
   oval(pale,0,.406,.059,.134,.239,.115,.43)
   bone(fur,[0,.512,.043],[0,.732,.206],.112,.074)
   oval(pale,0,.609,.167,.072,.146,.061,.62)
   for(const j of [-1,1]){
    bone(tan,[.092*j,.553,.086],[.117*j,.409,.142],.036,.026)
    bone(fur,[.117*j,.409,.142],[.078*j,.361,.241],.026,.019)
    oval(dark,.078*j,.338,.253,.023,.044,.022,-.25)
   }
   finish(body)
   for(const j of [-1,1]){
    oval(fur,0,-.054,.027,.085,.163,.104,-.55)
    oval(pale,j*.079,-.036,.045,.012,.098,.019,-.64)
    bone(tan,[0,-.129,.093],[0,-.304,-.103],.044,.026)
    const thigh=finish(body,j*.118,.345,-.066)
    oval(tan,0,-.009,.083,.033,.03,.133)
    oval(dark,0,-.013,.193,.03,.025,.058)
    const foot=finish(thigh,0,-.304,-.103)
    legs.push({thigh,foot})
   }
   bone(fur,[0,0,0],[0,-.146,-.245],.081,.05)
   bone(tan,[0,-.146,-.245],[0,-.218,-.527],.05,.028)
   bone(dark,[0,-.218,-.527],[0,-.224,-.685],.028,.009)
   const tail=finish(body,0,.269,-.167)
   oval(fur,0,.012,0,.087,.092,.11,.32)
   oval(pale,0,-.039,.088,.061,.043,.093,.1)
   oval(tan,0,-.002,.089,.061,.044,.094,.23)
   oval(dark,0,-.017,.17,.045,.033,.035)
   for(const j of [-1,1]){
    oval(pale,.074*j,.002,.025,.013,.019,.088,.32)
    oval(tan,.075*j,.028,.045,.019,.024,.066,.43)
    eyes(j,.082,.034,.049,.019)
   }
   finish(face)
   for(const j of [-1,1]){
    oval(dark,0,.089,0,.041,.102,.026)
    oval(fur,0,.069,.006,.041,.088,.026)
    oval('#b67e68',0,.084,.023,.026,.068,.014)
    ears.push([finish(face,j*.049,.061,-.031),j])
   }
   return (t,move,step,look)=>{
    const leap=move*max(0,sin(step))
    body.position.y=.168*leap
    body.rotation.x=.12*move
    face.rotation.y=look*.87+.08*sin(t*4.1)
    face.rotation.x=-.08*move+.1*cos(t*3.2)
    tail.rotation.x=.15*move-.09*leap
    for(const {thigh,foot} of legs){
     thigh.rotation.x=-.52*leap
     foot.rotation.x=.91*leap
    }
    for(const [ear,j] of ears){
     ear.rotation.x=-.28-.42*move+.09*cos(t*5+j)
     ear.rotation.z=-j*(.31+.21*max(0,sin(t*6+j))**8)
    }
   }
  }
  // Southern cassowary. Two wattles hang below the blue throat. The casque
  // and the bill move with the head, independently of the legs.
  function flightless(){
   const black='#1c2125',slate='#494645',blue='#1574b1',sky='#45bbe1',red='#c73832'
   const face=neck(1.375,.376)
   oval(black,0,.884,-.02,.253,.356,.464,.15)
   oval(black,0,1.055,.165,.196,.269,.207,.52)
   for(let k=-5;k<=5;k++){
    const side=k/5
    oval(k%2?'#161919':'#252b31',.15*side,.842,-.293+.066*side**2,.068,.143,.298,-.68)
   }
   bone(blue,[0,1.12,.248],[0,1.395,.367],.111,.068)
   bone(red,[0,1.164,.16],[0,1.338,.264],.051,.03)
   for(const j of [-1,1]){
    bone(red,[j*.047,1.221,.387],[j*.047,1.063,.401],.019,.031)
    oval(red,j*.047,1.062,.401,.031,.041,.033)
   }
   finish(body)
   for(const j of [-1,1]){
    oval(black,0,-.083,.014,.092,.169,.119,-.19)
    bone(slate,[0,-.126,.04],[0,-.344,-.097],.048,.035)
    const thigh=finish(body,j*.114,.706,-.007)
    oval(slate,0,0,0,.045,.048,.05)
    bone(slate,[0,0,0],[0,-.324,.056],.033,.026)
    const shin=finish(thigh,0,-.344,-.097)
    for(const k of [-1,0,1]){
     const length=k===0?.171:.121
     bone(slate,[0,0,0],[k*.069,-.014,length],.025,.015)
     bone(eye,[k*.069,-.014,length],[k*.079,-.023,length+.031],.016,.002)
    }
    const foot=finish(shin,0,-.324,.056)
    legs.push({j,thigh,shin,foot})
   }
   oval(blue,0,.021,0,.082,.093,.116)
   oval(sky,0,.043,.041,.085,.069,.094)
   oval('#78512e',0,.14,-.006,.036,.112,.083,.41)
   oval('#493a2a',0,.119,.054,.029,.088,.043,.23)
   bone('#3c3433',[0,.022,.09],[0,-.008,.258],.048,.008)
   for(const j of [-1,1]){
    oval('#d68f42',j*.081,.038,.065,.013,.019,.019)
    eyes(j,.091,.038,.065,.012)
   }
   finish(face)
   return (t,move,step,look)=>{
    const nod=sin(step*2)*move
    body.position.y=.018*nod
    face.position.z=.376+.039*nod
    face.rotation.y=look*.84+.17*sin(t*2.3)
    face.rotation.x=.09*cos(t*3)+.14*move
    for(const {j,thigh,shin,foot} of legs){
     const stride=.43*j*sin(step)*move,lift=max(0,j*cos(step))*move
     thigh.rotation.x=-stride-.39*lift
     shin.rotation.x=.76*lift
     foot.rotation.x=stride-.22*lift
    }
   }
  }
  // The agouti has a high russet rump and long hind legs. Tapirs have a
  // heavy, sloping neck, white-rimmed ears and a short, flexible proboscis.
  function amazon(){
   const fur=tapir?'#605247':'#805538',rump=tapir?fur:'#b84d20'
   const face=neck(tapir?.933:.245,tapir?.622:.166)
   if(tapir){
    oval(fur,0,.676,-.09,.338,.369,.699)
    oval(fur,0,.706,-.464,.321,.354,.362)
    oval(fur,0,.814,.345,.239,.236,.385,-.28)
    oval(dark,0,1.027,.335,.055,.089,.382,-.29)
    oval(dark,0,.704,-.808,.036,.113,.04,.25)
   }else{
    oval(fur,0,.186,-.003,.089,.118,.212,.13)
    oval(rump,0,.209,-.116,.103,.135,.126,.3)
    oval('#c49b6e',0,.134,.031,.072,.067,.136)
   }
   finish(body)
   for(const j of [-1,1])for(const front of [true,false]){
    const h=tapir?.684:front?.185:.214,r=tapir?.111:front?.023:.04
    const bend=front?.025:-.12
    oval(front?fur:rump,0,-h*.139,0,r,h*.37,r*1.32)
    bone(fur,[0,-h*.23,0],[0,-h*.54,h*bend],r*.86,r*.59)
    const thigh=finish(body,j*(tapir?.205:.059),h,(front?1:-1)*(tapir?.412:.116))
    bone(dark,[0,0,0],[0,-h*.39,0],r*.61,r*.44)
    if(tapir)for(let k=-1;k<=1;k++)oval('#392f2c',k*.043,-.267,.035,.032,.043,.064)
    else oval(dark,0,-h*.4,.022,.016,.011,.043)
    const shin=finish(thigh,0,-h*.54,h*bend)
    legs.push({j,front,thigh,shin})
   }
   let trunk
   if(tapir){
    oval(fur,0,0,.063,.157,.155,.231,.29)
    oval('#a2927b',0,-.102,.173,.115,.082,.154,.34)
    bone(fur,[0,.054,.126],[0,-.038,.305],.123,.081)
    for(const j of [-1,1])eyes(j,.141,.032,.122,.024)
    finish(face)
    bone(fur,[0,0,0],[0,-.11,.095],.082,.062)
    oval(dark,0,-.111,.092,.062,.055,.048,.38)
    for(const j of [-1,1])oval(eye,j*.026,-.129,.133,.012,.016,.009)
    trunk=finish(face,0,-.038,.294)
   }else{
    oval(fur,0,0,.019,.067,.071,.088,.18)
    oval('#bc9669',0,-.023,.078,.048,.038,.058,.27)
    oval(dark,0,-.017,.131,.02,.014,.013)
    for(const j of [-1,1])eyes(j,.058,.013,.055,.014)
    finish(face)
   }
   for(const j of [-1,1]){
    oval(tapir?cream:dark,0,.05,0,.054,.077,.031)
    oval(tapir?dark:'#a26442',0,.044,.01,.047,.068,.028)
    const ear=finish(face,j*(tapir?.106:.046),tapir?.091:.039,tapir?-.025:-.015)
    if(agouti)ear.scale.setScalar(.41)
    ears.push([ear,j])
   }
   return (t,move,step,look)=>{
    body.position.y=(tapir?.016:.009)*abs(sin(step))*move
    face.rotation.y=look*.57+.12*sin(t*2.6)
    face.rotation.x=.09+.17*cos(t*(tapir?2.4:5))
    if(trunk)trunk.rotation.x=.23*sin(t*4.1)
    for(const [ear,j] of ears)ear.rotation.z=-j*(.38+.17*sin(t*5.7+j))
    for(const {j,front,thigh,shin} of legs){
     const phase=step+(front?0:.86*PI),lift=move*max(0,j*cos(phase))
     thigh.rotation.x=-j*(tapir?.38:.49)*sin(phase)*move-.12*lift
     shin.rotation.x=(front?.47:-.44)*lift
    }
   }
  }
  function woodland(){
   const winter=s.map===2||Game.season(s)===3
   const fur=hoofed?(serow?'#797467':'#846750'):(winter?'#eceeea':'#987457')
   const shade=serow?'#464640':'#504137'
   const face=hoofed?neck(1.22,.47):neck(.37,.211)
   body.scale.setScalar(serow?.83:hoofed?1.08:s.map===2?.84:.77)
   if(hoofed){
    oval(fur,0,.8,-.025,.215,.267,.548)
    oval(fur,0,.8,.272,.209,.26,.239)
    oval(serow?shade:cream,0,.674,-.018,.188,.159,.39)
    oval(serow?fur:cream,0,.795,-.424,.16,.181,.146)
    oval(shade,0,1.018,-.044,.07,.036,.361)
    oval(fur,0,.865,-.311,.207,.193,.231)
    bone(serow?fur:cream,[0,.794,.244],[0,1.24,.477],.204,.115)
    oval(serow?'#aaa294':cream,0,1.018,.449,.121,.249,.106,.49)
    oval(serow?shade:'#a88a70',0,1.081,.264,.093,.228,.075,.52)
    finish(body)
    for(const j of [-1,1]){
     for(const front of [true,false]){
      const z=front?.295:-.302
      oval(fur,0,-.084,0,.082,.162,front?.095:.117)
      bone(fur,[0,-.102,0],[0,-.362,front?.015:-.084],.071,.037)
      const thigh=finish(body,j*.12,.818,z)
      oval(shade,0,0,0,.04,.044,.046)
      bone(shade,[0,0,0],[0,-.374,0],.032,.022)
      for(const k of [-1,1])oval(dark,k*.023,-.41,.018,.026,.046,.062,-.19)
      const shin=finish(thigh,0,-.362,front?.015:-.084)
      legs.push({thigh,shin,front,j,z})
     }
    }
    oval(fur,0,.04,0,.117,.134,.145)
    oval(serow?shade:cream,0,-.066,.147,.07,.047,.13,.24)
    oval(fur,0,.006,.116,.087,.079,.142,.34)
    oval(dark,0,-.046,.244,.065,.043,.048,.23)
    for(const j of [-1,1]){
     oval(serow?'#cbc2b3':shade,.092*j,.04,.051,.034,.068,.093)
     eyes(j,.117,.057,.084,.021)
     const a=[j*.069,.133,-.028]
     if(serow){
      const b=[j*.086,.259,-.058]
      bone(dark,a,b,.029,.019);bone(dark,b,[j*.096,.323,-.11],.02,.003)
      bone('#b3ab9a',[j*.097,.021,.039],[j*.132,-.108,-.026],.046,.008)
     }else{
      const b=[j*.143,.245,-.076],c=[j*.246,.408,-.194],d=[j*.277,.521,-.128]
      bone('#805c40',a,b,.022,.018);bone('#986e4e',b,c,.019,.016)
      bone('#b3906c',c,d,.017,.014)
      bone('#d9b987',d,[j*.293,.593,-.024],.015,.003)
      bone('#d9b987',d,[j*.305,.616,-.144],.013,.003)
      bone('#d9b987',c,[j*.267,.504,-.226],.014,.002)
      bone('#b3906c',b,[j*.137,.213,.125],.016,.009)
      bone('#d9b987',[j*.137,.213,.125],[j*.136,.294,.169],.01,.003)
     }
    }
   }else{
    oval(fur,0,.192,-.023,.146,.175,.265,.23)
    oval(cream,0,.174,.093,.112,.127,.157)
    oval(fur,0,.301,.127,.132,.136,.15)
    finish(body)
    for(const j of [-1,1]){
     oval(fur,0,.095,0,.069,.125,.107,-.32)
     oval(fur,0,0,.033,s.map===2?.057:.045,.035,.113)
     const hind=finish(body,j*.111,.038,-.142)
     bone(fur,[0,.156,-.016],[0,0,0],.041,.031)
     oval(cream,0,0,.035,.034,.031,.061)
     const fore=finish(body,j*.068,.037,.172)
     legs.push({hind,fore,j})
    }
    oval(fur,0,0,0,.116,.115,.13)
    for(const j of [-1,1]){
     oval(cream,.037*j,-.032,.092,.053,.049,.055)
     eyes(j,.092,.028,.069,.025)
     for(let k=0;k<3;k++)bone(cream,[.042*j,-.033,.142],[.154*j,-.04+.022*k,.162],.0017,.0006)
    }
    oval('#7e4840',0,-.01,.145,.018,.012,.012)
   }
   finish(face)
   for(const j of [-1,1]){
    const h=hoofed?.082:s.map===2?.095:.116
    oval(fur,0,h,0,.045,h+.018,.027)
    oval(hoofed?'#b59b89':'#d18c85',0,h,.017,.026,h*.85,.014)
    if(hare)oval(dark,0,h*1.9,0,.035,.034,.024)
    ears.push([finish(face,j*(hoofed?.093:.054),hoofed?.089:.061,hoofed?-.042:-.03),j])
   }
   oval(serow?fur:cream,0,0,0,hoofed?.05:.071,hoofed?.058:.069,hoofed?.101:.066)
   if(hoofed)oval(shade,0,.033,0,.055,.031,.106)
   const tail=finish(body,0,hoofed?.907:.229,hoofed?-.524:-.274)
   return (t,move,step,look)=>{
    const jump=hare?max(0,sin(step))*move:0
    body.position.y=hare?.14*jump:.013*sin(2*step)*move
    face.rotation.y=look*.69+.11*sin(t*2.2)
    face.rotation.x=hoofed?.08+.14*sin(t*2.2)+.18*(1-move):.11*sin(t*4.8)
    tail.rotation.x=.34+.24*sin(t*7.2);tail.rotation.y=.24*cos(t*8.3)
    for(const [ear,j] of ears){
     ear.rotation.z=-j*((hoofed?1.1:.26)+.14*sin(4*t+j)+.31*max(0,sin(8*t+j))**12)
     ear.rotation.x=-.2-.4*move+.13*cos(t*3+j)
    }
    for(const l of legs)if(hoofed){
     const p=step+(l.j<0?PI:0)+(l.front?0:PI*.79),stride=.37*sin(p)*move
     const lift=max(0,cos(p))*move
     l.thigh.rotation.x=-stride-(l.front?.12:.06)*lift
     l.shin.rotation.x=l.front?.48*lift:-.35*lift
    }else{
     l.hind.rotation.x=jump*.63
     l.fore.rotation.x=-.42*jump
    }
   }
  }
  const animate=wallaby?macropod():cassowary?flightless():tapir||agouti?amazon():woodland()
  ball.dispose();tube.dispose()
  return animate
 }
 function hiker(){
  const guest=Camper(),current=typeof Wardrobe!=='undefined'?Wardrobe.load():{}
  const gold=current.jacket!=='#cc9134'
  guest.outfit({gender:current.gender==='female'?'male':'female',jacket:gold?'#cc9134':'#a04243',cap:'#d7c9a3',pants:'#315280',boots:'#593b2e'})
  root.add(guest.root)
  return (t,walk,step,look)=>{
   const wave=ease((t-1)/.88)*ease((3.84-t)/.83)
   guest.pose(t,{hat:true,walk,step,groundAt:ground,look:look*.65,focus:.05+.078*sin(t*3),load:'hike',
    rightHand:[-.437+.107*cos(11*t),1.725+.027*sin(6*t),.245,wave]})
  }
 }
 const pose=human?hiker():wildlife()
 root.traverse(obj=>{
  if(!obj.isMesh)return
  geometry.add(obj.geometry)
  const m=obj.material
  if(materials.has(m))return
  materials.set(m,m.opacity)
  if(m.map)maps.add(m.map)
  if(m.bumpMap)maps.add(m.bumpMap)
  if(!m.transparent)m.alphaHash=true
 })
 // Reserve a short dry stretch once. The visitor then walks in world space
 // instead of following the player when the route or camera changes direction.
 function locate(x,z,angle){
  const dx=sin(angle),dz=cos(angle),site=s.site
  const barriers=[]
  const add=(a,b,w,d=w)=>{if(hypot(a-x,b-z)<16)barriers.push([a,b,w+pad,d+pad])}
  if(site?.loft)add(-3.375,-3.375,1.75)
  const items=Layout.initial(s)
  for(const p of items){
   if(p.type==='deck'||Layout.canopy(p.type)||Layout.mat(p.type))continue
   const item=Layout.absolute(items,p),[a,b]=Layout.dimensions(item)
   add(item.x,item.z,a/2,b/2)
  }
  for(const b of s.pieces||[])add(b.x,b.z,['beam','bamboo'].includes(b.k)?1:.5)
  for(const obj of w.scene.children){
   if(!obj.isInstancedMesh||!obj.visible||!/^(wood|stone|bamboo)/.test(obj.name))continue
   const a=obj.instanceMatrix.array
   for(let j=0;j<obj.count*16;j+=16)add(a[j+12],a[j+14],obj.name.startsWith('wood')?.28:.52)
  }
  function clear(a,b){
   if(site&&Field.shore(s.map,a+site.x,b+site.z)<.5+pad)return false
   if(ground(a,b)<-(site?.h||1)+.1)return false
   return !barriers.some(([p,q,r,t])=>abs(a-p)<r&&abs(b-q)<t)
  }
  const first=w.cam.fov>=65
  const ahead=cassowary?6.1:tapir?4.4:first?3.6:1.8
  // Prefer the bank for tapirs, a clearing for wallabies, dense cover for
  // forest species and the margins of a stand for the two hares.
  function habitat(side){
   const a=site.x+x+dx*ahead+dz*side*1.68,b=site.z+z+dz*ahead-dx*side*1.68
   if(tapir)return -Field.shore(s.map,a,b)
   const cover=Field.canopyAt(s.map,a,b)
   if(hare)return -abs(cover)
   return wallaby||species==='reindeer'?-cover:cover
  }
  const sides=site&&!human&&habitat(1)>habitat(-1)?[1,-1]:[-1,1]
  for(const distance of [travel,travel*.55,0])for(const offset of [0,-1.3,1.65,-2.1,.78])for(const side of sides){
   const heading=angle+side*crossing
   const ax=sin(heading),az=cos(heading),across=side*(human?1.35:1.68)
   const p=x+dx*(ahead+offset)+dz*across,q=z+dz*(ahead+offset)-dx*across
   let valid=true
   for(let j=-6;j<=6;j++){
    const m=distance*j/12,a=p+ax*m,b=q+az*m
    if(!clear(a,b)||abs(ground(a+.24*ax,b+.24*az)-ground(a-.24*ax,b-.24*az))>.32){
     valid=false;break
    }
   }
   if(valid)return {p,q,ax,az,heading,distance}
  }
  return null
 }
 function frame(x,z,angle,u){
  if(dead)return
  if(!(u>0&&u<1)){root.visible=false;return}
  if(place===undefined)place=locate(x,z,angle)
  if(!place)return
  const {p,q,ax,az,heading,distance}=place
  const arrival=ease(u/.345),leaving=ease((u-.622)/.378)
  const m=distance*.5*(arrival+leaving-1),a=p+m*ax,b=q+m*az
  const alpha=ease(u/.102)*ease((1-u)/.122)*ease((hypot(x-a,z-b)-.46)/.38)
  root.visible=alpha>.01
  if(!root.visible)return
  for(const [mat,base] of materials)mat.opacity=base*alpha
  root.position.set(a,ground(a,b)+.01,b)
  const yaw=atan2(x-a,z-b)-heading,look=clamp(atan2(sin(yaw),cos(yaw)),-1,1)
  root.rotation.y=heading
  if(!human)root.rotation.x=-atan2(ground(a+ax*.33,b+az*.33)-ground(a-ax*.33,b-az*.33),.66)
  const moving=distance?min(1,4*(arrival*(1-arrival)+leaving*(1-leaving))):0
  const step=(m+distance/2)*PI/stride
  pose(u*5,moving,step,look)
  return atan2(a-x,b-z)
 }
 function dispose(){
  if(dead)return
  dead=true;root.removeFromParent()
  for(const g of geometry)g.dispose()
  for(const m of materials.keys())m.dispose()
  for(const tex of maps)tex.dispose()
 }
 return {frame,dispose,root,pose,head,stride}
}

// One companion shares the local wildlife rig, but not the one-shot visitor's
// route, fade or random event clock. All motion is in camp-local metres.
function CampPet(w,ground){
 const {sin,cos,atan2,abs,hypot,min,max,PI,round}=Math
 const turn=a=>atan2(sin(a),cos(a))
 const clamp=n=>min(1,max(0,n))
 // Keep the smaller hares legible and give large animals a juvenile build.
 // Radius includes the snout / tail when turning in front of furniture.
 const sizes={
  japaneseHare:[1.1,.34],mountainHare:[1.07,.35],wallaby:[.82,.69],agouti:[1.19,.36],
  serow:[.78,.52],reindeer:[.66,.56],cassowary:[.7,.46],tapir:[.63,.65]
 }
 const cell=.4,half=17,width=2*half+1,n=width*width
 const X=i=>(i%width-half)*cell,Z=i=>(Math.floor(i/width)-half)*cell
 const index=(x,z)=>round(x/cell)+half+(round(z/cell)+half)*width
 let animal,scale,pad,region,home,previous,terrain,route=[],at=0,step=0,look=0,speed=0,bond=0
 let request=false,comeUntil=0,next=0,outing=0,lastX,lastZ
 function dispose(){
  animal?.dispose()
  animal=terrain=previous=home=null
  request=false;comeUntil=next=step=look=speed=outing=bond=0
  route=[]
 }
 // Rebuild only when the camp changes. The outer row stays blocked, so
 // a path cannot leave the plot or wrap to the other side of the grid.
 function map(s){
  const open=new Uint8Array(n),site=s.site,sea=-(site?.h||1)-.08
  const r=pad+.2
  for(let i=0;i<n;i++){
   const x=X(i),z=Z(i)
   if(max(abs(x),abs(z))+r>Layout.radius)continue
   if(site&&(max(abs(site.x+x),abs(site.z+z))+r>=500||Field.shore(s.map,site.x+x,site.z+z)<r+.24))continue
   const y=ground(x,z),limit=r*.49
   if(y<sea+.12||max(abs(y-ground(x+r,z)),abs(y-ground(x-r,z)),abs(y-ground(x,z+r)),abs(y-ground(x,z-r)))>limit)continue
   open[i]=1
  }
  function box(x,z,a,b=a){
   const wide=a/2+r,deep=b/2+r
   for(let j=max(-half,Math.ceil((z-deep)/cell));j<=min(half,(z+deep)/cell);j++)
    for(let i=max(-half,Math.ceil((x-wide)/cell));i<=min(half,(x+wide)/cell);i++)
     open[i+half+(j+half)*width]=0
  }
  const items=Layout.initial(s)
  for(const item of items){
   const p=Layout.absolute(items,item)
   if(p.type==='roof'||p.type==='tarp'){
    const inset=p.type==='roof'?.94:1.92
    for(const dx of [-inset,inset])for(const dz of [-inset,inset])box(p.x+dx,p.z+dz,.12)
   }else if(Layout.flies[p.type])for(const [x,z] of Layout.poles(p))box(x,z,.12)
   else if(!Layout.mat(p.type))box(p.x,p.z,...Layout.dimensions(p))
  }
  if(site?.loft)box(-3.375,-3.375,3.25)
  for(const b of s.pieces||[])box(b.x,b.z,b.k==='beam'?2:b.k==='bamboo'?1.5:1)
  for(const key of Object.keys(s.dug||{}))if(s.dug[key]){
   const [x,z]=key.split(',').map(Number)
   box(x*.5+.25,z*.5+.25,.5)
  }
  for(const key of ['stock-wood','stock-stones']){
   const p=w.geo?.[key]?.userData
   if(p)box(p.x,p.z,p.w,p.d)
  }
  for(const tree of w.scene.children){
   if(!tree.isInstancedMesh||!tree.visible||!/^(wood|stone|bamboo)/.test(tree.name))continue
   const points=tree.instanceMatrix.array
   for(let i=0;i<tree.count*16;i+=16){
    const x=points[i+12],z=points[i+14]
    if(abs(x)<9&&abs(z)<9)box(x,z,tree.name.startsWith('wood')?.55:1)
   }
  }
  return open
 }
 // Choose the closest reachable point to the desired side of the camper.
 // Flood only on a new destination. Straighten runs across free cells to
 // avoid right-angled steps without cutting a corner through a wall.
 function plan(p,x,z,yaw,d,spawn){
  const gx=x+sin(yaw)*d,gz=z+cos(yaw)*d
  const queue=new Uint16Array(n),parent=new Int16Array(n)
  const distance=k=>(X(k)-x)**2+(Z(k)-z)**2
  const clear=k=>terrain[k]&&distance(k)>(pad+.32)**2
  let start=index(p.x,p.z),count=0,best=0,score=Infinity
  if(spawn){
   // Start on the camper's level, never on the far side of a drop.
   const y=ground(x,z)
   let nearest=Infinity
   for(let i=0;i<n;i++)if(clear(i)&&distance(i)<nearest&&
     abs(ground(X(i),Z(i))-y)<.24+.42*Math.sqrt(distance(i))){
    start=i;nearest=distance(i)
   }
   if(!Number.isFinite(nearest))return false
  }
  queue[count++]=start;parent[start]=start
  for(let j=0;j<count;j++){
   const i=queue[j]
   if(clear(i)){
    const weight=d<pad+.6?3.6:.9
    const cost=(X(i)-gx)**2+(Z(i)-gz)**2+weight*(hypot(X(i)-x,Z(i)-z)-d)**2
    if(cost<score){score=cost;best=i}
   }
   for(const k of [i-1,i+1,i-width,i+width]){
    // When the camper walks up to a resting pet, let it step away first.
    if(!parent[k]&&terrain[k]&&(clear(k)||distance(k)>distance(i))){parent[k]=i;queue[count++]=k}
   }
  }
  route=[]
  if(!best)return
  if(spawn){p.set(X(best),0,Z(best));return true}
  for(let k=best;k!==start;k=parent[k])route.push(k)
  let a=p.x,b=p.z
  for(let j=route.length-1;j>0;j--){
   const end=route[j-1],dx=X(end)-a,dz=Z(end)-b,m=Math.ceil(hypot(dx,dz)/.12)
   let i=1
   for(;i<m;i++)if(!clear(index(a+dx*i/m,b+dz*i/m)))break
   if(i===m)route.splice(j,1)
   else{a=X(route[j]);b=Z(route[j])}
  }
 }
 function frame(s,t,visible){
  const type=s?.pet?.type
  if(type!=='rabbit'&&type!=='deer'){
   if(animal||request)dispose()
   return
  }
  if(!visible){
   if(animal){animal.root.visible=false;previous=null}
   at=t;return
  }
  if(!animal||region!==s.map||animal.root.userData.type!==type){
   // A call can select the other animal before the next rendered frame.
   if(animal){const pending=request;dispose();request=pending}
   animal=Encounter(w,s,type,ground)
   region=s.map
   const {root}=animal
   root.name='camp-pet';root.userData.type=type
   const size=sizes[root.userData.species]
   scale=size[0];pad=size[1]
   root.scale.setScalar(scale)
   at=t
  }
  const {root,head}=animal,p=root.position,dt=min(.15,max(0,t-at))
  at=t
  const actor=w.actor.root.position,cam=w.cam.position
  const x=max(-5,min(5,actor.x)),z=max(-5,min(5,actor.z))
  const front=atan2(cam.x-x,cam.z-z)
  if(previous!==s||home!==s.layout){
   const moved=previous&&previous.site&&(previous.site.x!==s.site?.x||previous.site.z!==s.site?.z)
   previous=s;home=s.layout
   terrain=map(s);route=[]
   if(moved||!root.visible||!terrain[index(p.x,p.z)]){
    root.visible=!!plan(p,x,z,front+1.16,1.35+pad,true)
    root.rotation.y=atan2(x-p.x,z-p.z)
    speed=0
   }
   next=t+2.6
  }
  if(!root.visible)return
  if(request){request=false;comeUntil=t+9;next=t}
  const called=t<comeUntil
  const close=hypot(p.x-x,p.z-z)<pad+.19
  if(t>=next||called&&hypot(x-lastX,z-lastZ)>.75||close&&!route.length){
   const side=sin(front)*(p.z-z)-cos(front)*(p.x-x)>0?-1:1
   const arc=called?side*1.16:1.08+2.4*outing++
   const radius=called?pad+.47:pad+1.77+.78*sin(outing*1.92)
   plan(p,x,z,front+arc,radius,false)
   lastX=x;lastZ=z
   next=called?comeUntil:route.length?Infinity:t+2.8
  }
  const k=route.at(-1),walking=k!=null,dx=walking?X(k)-p.x:x-p.x,dz=walking?Z(k)-p.z:z-p.z
  const angle=turn(atan2(dx,dz)-root.rotation.y),limit=dt*(walking?5.6:2.4)
  root.rotation.y+=max(-limit,min(limit,angle))
  const d=hypot(dx,dz),pace=(type==='rabbit'?1.43:1.16)*(called?1.42:1)
  const intent=walking?clamp(1.5-abs(angle))*clamp(d*4+.3):0
  speed+=(intent-speed)*(1-Math.exp(-10*dt))
  if(walking&&d>0){
   // Hares and wallabies cover most of a stride while airborne.
   const travel=pace*speed*dt
   const hop=type==='rabbit'&&s.map!==3
   const advance=min(d,travel*(hop?1+.79*sin(step):1))
   p.x+=dx*advance/d;p.z+=dz*advance/d
   step+=(hop?travel:advance)*PI/(animal.stride*scale)
   if(advance>=d){
    route.pop()
    if(!route.length&&!called)next=t+2.8+2.7*sin(outing)**2
   }
  }
  const ax=sin(root.rotation.y)*pad,az=cos(root.rotation.y)*pad
  p.y=ground(p.x,p.z)+.006
  root.rotation.x=-atan2(ground(p.x+ax,p.z+az)-ground(p.x-ax,p.z-az),2*pad)
  root.rotation.z=atan2(ground(p.x+az,p.z-ax)-ground(p.x-az,p.z+ax),2*pad)
  const greet=called&&!walking&&d<pad+.95,watch=turn(atan2(x-p.x,z-p.z)-root.rotation.y)
  const glance=walking?.16*sin(t*3):greet?0:.72*sin(t*1.26)+.15*cos(t*2.86)
  look+=(max(-1,min(1,watch*.62+glance))-look)*(1-Math.exp(-5*dt))
  animal.pose(t,speed,step,look)
  const idle=1-speed
  bond+=(Number(greet)-bond)*(1-Math.exp(-4*dt))
  head.rotation.x+=idle*(bond*(-.42+.11*cos(t*5))+(1-bond)*.39*max(0,sin(t*1.81))**4)
  head.rotation.z=idle*(bond*.22*sin(t*3)+(1-bond)*.064*cos(t*1.9))
  root.userData.action=walking?called?'approach':'walk':greet?'greet':'rest'
 }
 return {frame,call(){request=true},dispose,get root(){return animal?.root||null}}
}

// The hunting sequence is separate from the wildlife encounters on the way
// to a site. In dense tropical cover only rustling leaves mark the trail.
function HuntTrail(w,s,layer,ground,z){
 const {sin,cos,PI,abs,max}=Math,{blob,quad}=w
 if(s.map===0||s.map===2){
  const snow=s.map===2||Game.season(s)===3,fur=snow?'#e9e7dc':'#987457'
  blob(0,.155,0,.128,.15,.221,fur,1)
  blob(0,.292,.173,.092,.09,.11,fur,1)
  blob(0,.17,-.22,.047,.047,.045,'#f6ebcc')
  for(const j of [-1,1]){
   blob(j*.048,.411,.14,.034,.095,.031,fur)
   blob(j*.048,.49,.14,.028,.037,.026,'#332b28')
   blob(j*.071,.312,.224,.018,.018,.018,'#211911')
   blob(j*.089,.077,-.088,.057,.085,.123,fur)
  }
  const animal=layer(0)
  animal.userData.species=s.map===2?'mountainHare':'japaneseHare'
  animal.position.set(0,ground(0,z),z);animal.rotation.y=-1.25
  return flee=>{
   const a=-3.3*flee,b=z+1.7*flee
   animal.position.set(a,ground(a,b)+.15*abs(sin(flee*PI*5)),b)
   animal.visible=flee<1
  }
 }
 const plants=[]
 for(let i=0;i<7;i++){
  const a=-3.3*i/6,b=z+1.7*i/6
  for(let j=0;j<14;j++){
   const angle=i+j*2.4,x=sin(angle),y=cos(angle)
   const length=.31+.15*cos(7*j+i),height=.39+.23*sin(8*j+i)
   const base=[0,-.04,0],tip=[x*length,height,y*length],rib=[x*length*.52,height*.73,y*length*.52]
   for(const side of [-1,1]){
    const edge=[rib[0]+.089*y*side,rib[1]-.061,rib[2]-.089*x*side]
    quad(base,edge,tip,rib,s.map===3?'#468045':'#7fa54e',side===1?.85:1.12)
   }
  }
  const tuft=layer(i)
  tuft.position.set(a,ground(a,b),b)
  plants.push(tuft)
 }
 return (flee,t)=>{
  for(const [i,tuft] of plants.entries()){
   const shake=max(0,1-abs(i-6*flee)*.76)*(1-flee**8)
   tuft.rotation.z=.045*sin(2*t+i)+shake*(.19+.32*sin(t*23+i))
   tuft.rotation.x=.2*shake*cos(19*t+i)
  }
 }
}
