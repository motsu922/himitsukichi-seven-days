// Passing hikers and wildlife are visitors to the existing scene. No game time,
// terrain random numbers, inventory or saved resource keys are changed here.
function Encounter(w,s,type,ground){
 const T=THREE,{sin,cos,atan2,hypot,abs,max,min,PI}=Math,V=(...a)=>new T.Vector3(...a)
 const clamp=(n,a=0,b=1)=>max(a,min(b,n)),ease=n=>clamp(n)**2*(3-2*clamp(n))
 const rabbit=type==='rabbit',deer=type==='deer',human=type==='camper'
 const root=new T.Group(),geometry=new Set(),materials=new Map(),maps=new Set()
 root.name='encounter-'+type;root.rotation.order='YXZ';root.visible=false;w.scene.add(root)
 let place,dead=false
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
  const shadow=new T.Mesh(new T.CircleGeometry(1,28),new T.MeshBasicMaterial({color:0x241b0f,opacity:.18,transparent:true,depthWrite:false}))
  shadow.rotation.x=-PI/2;shadow.position.y=.008;shadow.scale.set(deer?.23:.15,deer?.49:.27,1);root.add(shadow)
  const cream='#f5e2bd',dark='#332520',eye='#171313'
  const winter=s.map===2,fur=deer?(winter?'#926547':'#b36534'):(winter?'#e6e6de':'#9e7960')
  const shade=deer?'#743e26':winter?'#b5b6b2':'#6e5040'
  const face=deer?group(body,0,1.22,.47):group(body,0,.37,.211)
  if(deer){
   oval(fur,0,.8,-.025,.195,.243,.528)
   oval(fur,0,.8,.272,.18,.25,.214)
   oval('#e0bb8f',0,.695,-.018,.18,.159,.39)
   oval(cream,0,.795,-.424,.16,.181,.146)
   oval(shade,0,1.018,-.044,.07,.036,.361)
   oval(fur,0,.865,-.311,.207,.193,.231)
   bone(fur,[0,.794,.244],[0,1.24,.477],.191,.095)
   oval('#d7a77f',0,1.025,.47,.078,.192,.044,.51)
   for(const j of [-1,1])for(let i=0;i<17;i++){
     const z=(i%9)*.072-.333,y=.883+.051*(i%2)+.012*sin(5*i)
     const x=.195*Math.sqrt(max(0,1-((y-.8)/.243)**2-((z+.025)/.528)**2))
     oval('#efd3a7',x*j,y,z,.011,.014,.019)
   }
   finish(body)
   for(const j of [-1,1]){
    for(const front of [true,false]){
     const z=front?.295:-.302
     oval(fur,0,-.084,0,.082,.162,front?.095:.117)
     bone(fur,[0,-.102,0],[0,-.362,front?.015:-.084],.071,.037)
     const thigh=finish(body,j*.12,.818,z)
     oval(shade,0,0,0,.04,.044,.046)
     bone(shade,[0,0,0],[0,-.374,0],.032,.022)
     oval(dark,0,-.41,.018,.033,.046,.058,-.19)
     const shin=finish(thigh,0,-.362,front?.015:-.084)
     legs.push({thigh,shin,front,j,z})
    }
   }
   oval(fur,0,.04,0,.117,.134,.145)
   oval('#dbc099',0,-.066,.147,.07,.047,.13,.24)
   oval(fur,0,.006,.116,.087,.079,.142,.34)
   oval(dark,0,-.046,.244,.065,.043,.048,.23)
   for(const j of [-1,1]){
    oval(shade,.092*j,.054,.07,.028,.042,.064)
    oval(eye,.109*j,.057,.084,.015,.022,.025)
    oval('#fffce5',.12*j,.065,.093,.004,.006,.006)
    const a=[j*.069,.133,-.028],b=[j*.131,.28,-.077],c=[j*.211,.426,-.169]
    bone('#916b48',a,b,.024,.019);bone('#ac895e',b,c,.02,.014)
    bone('#d9b987',c,[j*.254,.543,-.161],.015,.003)
    bone('#d9b987',b,[j*.137,.421,.049],.017,.003)
    bone('#d9b987',[j*.18,.363,-.131],[j*.23,.499,-.071],.014,.002)
   }
  }else{
   oval(fur,0,.192,-.023,.146,.175,.265,.23)
   oval(cream,0,.174,.093,.112,.127,.157)
   oval(fur,0,.301,.127,.132,.136,.15)
   finish(body)
   for(const j of [-1,1]){
    oval(fur,0,.095,0,.069,.125,.107,-.32)
    oval(fur,0,0,.033,.045,.035,.113)
    const hind=finish(body,j*.111,.038,-.142)
    bone(fur,[0,.156,-.016],[0,0,0],.041,.031)
    oval(cream,0,0,.035,.034,.031,.061)
    const fore=finish(body,j*.068,.037,.172)
    legs.push({hind,fore,j})
   }
   oval(fur,0,0,0,.116,.115,.13)
   for(const j of [-1,1]){
    oval(cream,.037*j,-.032,.092,.053,.049,.055)
    oval(eye,.092*j,.028,.069,.022,.025,.024)
    oval('#fffdea',.103*j,.037,.084,.006,.006,.006)
    for(let k=0;k<3;k++)bone(cream,[.042*j,-.033,.142],[.154*j,-.04+.022*k,.162],.0017,.0006)
   }
   oval('#7e4840',0,-.01,.145,.018,.012,.012)
  }
  finish(face)
  for(const j of [-1,1]){
   const h=deer?.094:.119
   oval(fur,0,h,0,.045,h+.018,.027)
   oval(deer?'#e1b29a':'#d18c85',0,h,.017,.026,h*.85,.014)
   if(rabbit)oval(dark,0,h*1.9,0,.027,.031,.021)
   ears.push([finish(face,j*(deer?.093:.054),deer?.089:.061,deer?-.042:-.03),j])
  }
  oval(cream,0,0,0,deer?.05:.071,deer?.058:.069,deer?.101:.066)
  if(deer)oval(shade,0,.033,0,.055,.031,.106)
  const tail=finish(body,0,deer?.907:.229,deer?-.524:-.274)
  ball.dispose();tube.dispose()
  return (t,move,step,look)=>{
   const jump=rabbit?max(0,sin(step))*move:0
   body.position.y=rabbit?.14*jump:.013*sin(2*step)*move
   face.rotation.y=look*.69+.11*sin(t*2.2)
   face.rotation.x=deer?.08+.14*sin(t*2.2)+.18*(1-move):.11*sin(t*4.8)
   tail.rotation.x=.34+.24*sin(t*7.2);tail.rotation.y=.24*cos(t*8.3)
   for(const [ear,j] of ears){
    ear.rotation.z=-j*((deer?1.1:.26)+.14*sin(4*t+j)+.31*max(0,sin(8*t+j))**12)
    ear.rotation.x=-.2-.4*move+.13*cos(t*3+j)
   }
   for(const l of legs)if(deer){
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
 function hiker(){
  const guest=Camper(),current=typeof Wardrobe!=='undefined'?Wardrobe.load():{}
  const gold=current.jacket!=='#cc9134'
  guest.outfit({gender:current.gender==='female'?'male':'female',jacket:gold?'#cc9134':'#a04243',cap:'#d7c9a3',pants:'#315280',boots:'#593b2e'})
  root.add(guest.root)
  return (t,walk,step,look)=>{
   const wave=ease((t-1)/.88)*ease((3.84-t)/.83)
   guest.pose(t,{hat:true,walk,step,look:look*.65,focus:.05+.078*sin(t*3),load:'hike',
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
 function locate(x,z,angle,u){
  const dx=sin(angle),dz=cos(angle),site=s.site
  const barriers=[]
  const pad=deer?.55:rabbit?.24:.32
  const add=(a,b,w,d=w)=>{if(hypot(a-x,b-z)<16)barriers.push([a,b,w+pad,d+pad])}
  if(site?.loft)add(-3.375,-3.375,1.75)
  const items=Layout.initial(s)
  for(const p of items){
   if(p.type==='deck'||p.type==='roof')continue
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
  const ahead=first?3.6:1.8
  const travel=human?3.2:rabbit?2.3:2.7
  for(const distance of [travel,travel*.55,0])for(const offset of [0,-1.3,1.65,-2.1,.78])for(const side of [-1,1]){
   const heading=angle+side*(human?2.98:2.56)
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
  if(place===undefined)place=locate(x,z,angle,u)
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
  const step=(m+distance/2)*PI/(human?.66:rabbit?.36:.48)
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
 return {frame,dispose}
}
