// Local coordinates in metres. Keep each piece in the bite's own group so
// the same fruit, nut or slice can be lifted from the plate by the utensil.
function CampGardenBites({id,k,g,mesh,T,box,herb,morsel}){
 const {PI,sin,cos}=Math
 // Fine seeds and crumbs only need a small fraction of the vertices of a fruit.
 let seed,fruit
 function dot(c,x,y,z,w,h,d){
  const shape=Math.min(w,h,d)<.006?(seed??=new T.SphereGeometry(1,7,4)):(fruit??=new T.SphereGeometry(1,10,6))
  const m=mesh(g,shape,c,x,y,z)
  m.scale.set(w,h,d)
  return m
 }
 function surface(c,n,m,point,tint){
  const p=[],idx=[],tones=[]
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
   p.push(...point(i/n,j/m))
   if(tint)tones.push(...tint(i/n,j/m))
   const x=j*(n+1)+i
   if(i&&j)idx.push(x-n-2,x-n-1,x,x-n-2,x,x-1)
  }
  const geom=new T.BufferGeometry()
  geom.setAttribute('position',new T.Float32BufferAttribute(p,3))
  if(tint)geom.setAttribute('color',new T.Float32BufferAttribute(tones,3))
  geom.setIndex(idx);geom.computeVertexNormals()
  mesh(g,geom,c)
 }
 // Transform all parts of a garnish together without adding a nested group.
 function place(x,y,z,yaw,tilt,scale,draw){
  const first=g.children.length
  draw()
  transform(first,x,y,z,yaw,tilt,scale)
 }
 function transform(first,x,y,z,yaw,tilt,scale){
  const q=new T.Quaternion().setFromEuler(new T.Euler(0,yaw,tilt,'YXZ'))
  const center=new T.Vector3(x,y,z)
  for(let i=first;i<g.children.length;i++){
   const o=g.children[i]
   o.position.multiplyScalar(scale).applyQuaternion(q).add(center)
   o.quaternion.premultiply(q)
   o.scale.multiplyScalar(scale)
  }
 }
 function turned(c,profile,depth=1,arc=2*PI){
  const m=mesh(g,new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),12,0,arc),c)
  m.scale.z=depth
  return m
 }
 function stem(c,r,points){
  const arc=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
  mesh(g,new T.TubeGeometry(arc,points.length+2,r,5),c)
 }
 function crumbs(c,n,top,r){
  for(let j=0;j<n;j++){
   const a=2.4*j+k,d=r*(1-.59*(j%3)/2)
   dot(j%3?c:0xffdf95,d*cos(a),top+.001*sin(a),d*sin(a),.003,.0025,.005).rotation.set(.2,a,.32)
  }
 }
 // Almond-shaped kernels, scored along their length. The larger tropical
 // almonds are long, pointed and toasted on one face.
 function kernel(roast=false){
  const skin=roast?0x8a3b17:0xb96522
  turned(skin,[[0,-.024],[.011,-.02],[.014,-.007],[.012,.007],[.006,.019],[0,.025]],.8).rotation.z=-PI/2
  dot(roast?0xe18d32:0xffce76,-.004,.007,0,.018,.007,.01)
  dot(skin,-.004,.014,0,.014,.001,.0012)
  for(const z of [-.006,.006])dot(roast?0xb9601e:0xf0a544,-.005,.012,z,.011,.0009,.0008).rotation.y=z*9
 }
 function nuts(roast=false){
  for(let j=0;j<4;j++){
   const a=j*2*PI/3+k*.61,r=j===3?.003:.023
   place(r*cos(a),j===3?.016:-.007+j*.005,r*sin(a),.8-a,.19*cos(a),1.02+.1*sin(j+k),()=>kernel(roast))
  }
 }
 function walnut(){
  dot(0x98501c,0,0,0,.022,.011,.016)
  for(const s of [-1,1]){
   for(let j=-1;j<=1;j++){
    const z=s*(j?.008:.012)
    dot(j===-1?0xe4a14c:0xf2ba65,.013*j,.006,z,.01,.011,.008).rotation.y=s*j*.56
    dot(0xffdc91,.013*j,.016,z,.006,.002,.002).rotation.y=s*j*.56
   }
  }
 }
 function chestnut(peeled=false){
  turned(peeled?0xe99c29:0x672010,[[0,-.022],[.027,-.021],[.036,-.01],[.035,.005],[.027,.02],[.01,.028],[0,.036]],.89)
  if(peeled){
   for(let j=-2;j<=2;j++)dot(0xffce58,j*.009,.021-j*j*.0016,0,.008,.01,.015)
   return
  }
  dot(0xc6823e,0,-.01,.024,.022,.01,.008)
  // The scored shell opens over the coals, revealing a golden cross.
  for(const a of [.39,1.87+.21*sin(k)]){
   dot(0x40160d,0,.023,0,.031,.005,.009).rotation.y=a
   dot(0xffba3e,0,.027,0,.027,.006,.006).rotation.y=a
  }
  dot(0xffde74,0,.032,0,.012,.005,.012)
 }
 function blade(c,smooth=false){
  // Curl the frilled edges up from a pale centre rib, with broad lobes
  // near the tip. Keep the midrib on the same curve as the leaf itself.
  const y=t=>.024*t*t-.012,z=t=>.036-.08*t
  surface(c,6,12,(u,t)=>{
   const v=2*u-1,w=sin(t*PI)**.55
   const fold=smooth?0:sin(23*t+v*3+k)
   return [(.021+.019*t)*w*v*(1+.16*fold),y(t)+w*(.006*v*v+.009*v*v*fold+.004*sin(t*9)*v),z(t)]
  },(u,t)=>[.55+.67*t,.57+.51*t,.72+.26*t])
  stem(smooth?0x91ca51:0xdcf18a,.0015,[.02,.31,.58,.91].map(t=>[0,y(t)+.0007,z(t)]))
  for(const s of [-1,1])for(const t of [.28,.48]){
   dot(smooth?0x8ab955:0xaddf58,.009*s,y(t)+.003,z(t)-.008,.0008,.0009,.014).rotation.set(.23,-.92*s,0)
  }
 }
 function lettuce(c,smooth=false){
  for(let j=0;j<3;j++){
   const a=j*PI*2/3+.67*k
   place(-.012*sin(a),.004*j,-.012*cos(a),a,.23*cos(a),1,()=>blade([smooth?0x2d8225:0x439326,c,0x98d73d][j],smooth))
  }
 }
 function fiddlehead(){
  const points=[[-.005,0,.044],[-.011,.003,.019],[-.02,.006,-.002]]
  for(let j=0;j<=15;j++){
   const a=PI+j*.52,r=.021-j*.0012
   points.push([r*cos(a),.006,-.015+r*sin(a)])
  }
  stem(0x367425,.0058,points)
  stem(0x9ec547,.002,points.map(([x,y,z])=>[x,y+.004,z]))
  for(let j=0;j<5;j++)dot(0x7aa82b,-.009+.004*j,.004,.014-.004*j,.012,.005,.005).rotation.y=.65
 }
 function radish(){
  turned(0xcf1241,[[0,-.005],[.026,-.005],[.028,-.003],[.029,.004],[.027,.005],[0,.005]])
  dot(0xffefe4,0,.005,0,.026,.0015,.026)
  dot(0xffb7b6,0,.006,0,.009,.001,.009)
  for(let j=0;j<7;j++){
   const a=j*2*PI/7
   dot(0xffd2cf,.014*cos(a),.006,.014*sin(a),.009,.0007,.001).rotation.y=-a
  }
 }
 function tomato(){
  if(id===99&&k%3===1){
   dot(0xf22912,0,.002,0,.025,.023,.025)
   for(let j=0;j<5;j++){
    const a=j*2*PI/5
    dot(0x397925,.009*cos(a),.024,.009*sin(a),.011,.002,.003).rotation.set(0,-a,-.29,'YXZ')
   }
   dot(0x7fa829,0,.027,0,.002,.005,.002).rotation.z=-.42
   return
  }
  turned(0xe9210e,[[0,-.022],[.016,-.019],[.026,-.01],[.029,0],[.029,.007],[.026,.009],[0,.009]])
  dot(0xff6332,0,.009,0,.026,.002,.026)
  dot(0xffb457,0,.012,0,.009,.001,.009)
  for(let j=0;j<3;j++){
   const a=j*2*PI/3
   dot(0xcd220b,.016*cos(a),.011,.016*sin(a),.007,.002,.011).rotation.y=-a
   for(const b of [a-.28,a+.28])dot(0xffda72,.015*cos(b),.013,.015*sin(b),.003,.0015,.0018).rotation.y=-b
  }
 }
 function pod(){
  dot(0x477825,0,0,0,.018,.015,.047)
  dot(0xb6db58,0,.006,0,.016,.011,.044)
  for(const s of [-1,1])dot(0x7fa62d,s*.013,.009,0,.005,.01,.038).rotation.x=s*.08
  for(let j=-1;j<=1;j++)dot(0xb8e944,0,.016,j*.023,.012,.011,.013)
 }
 function strawberry(cut=false){
  const profile=[[0,-.032],[.01,-.027],[.024,-.004],[.026,.011],[.019,.022],[.01,.024],[0,.021]]
  // Turn the cut half onto its side, exposing pale flesh inside the skin.
  const skin=turned(k%2?0xe41225:0xff3124,profile,.96,cut?PI:2*PI)
  if(cut){
   skin.rotation.z=-PI/2
   surface(0xffeee0,8,profile.length-1,(u,t)=>{
    const [r,y]=profile[Math.round(t*(profile.length-1))]
    return [y,.0004,r*(2*u-1)*.96]
   },(u,t)=>{
    const flesh=sin(PI*u)**4*sin(PI*t)
    return [1,.03+.76*flesh,.05+.54*flesh]
   })
   for(const s of [-1,1])for(let j=0;j<4;j++){
    dot(0xff8d73,-.011+j*.007,.0007,(.008+.001*j)*s,.001,.00065,.004+.001*j).rotation.y=(.29*j-.65)*s
   }
   return
  }
  for(let j=0;j<15;j++){
   const a=j*2.4,y=(j%3)*.012-.014,r=[.018,.024,.025][j%3]
   dot(0xffda83,r*cos(a),y,r*sin(a),.0016,.0028,.0016)
  }
  for(let j=0;j<5;j++){
   const a=j*PI*2/5
   dot(j%2?0x4c922c:0x7eb338,.01*cos(a),.024,.01*sin(a),.012,.002,.005).rotation.set(0,-a,-.21,'YXZ')
  }
  dot(0x73942d,0,.026,0,.002,.007,.002).rotation.z=.42
 }
 function cluster(berry){
  const purple=berry==='mulberry',n=purple?5:3
  const palette=purple?[0x512545,0x922557,0x381d45]:[0xef4312,0xff842c,0xd01c11]
  for(let row=0;row<n;row++){
   const r=row===0||row===n-1?.009:.014
   for(let j=0;j<6;j++){
    const a=j*PI/3+row*.46
    dot(palette[(j+row)%3],r*cos(a),(row-(n-1)/2)*.012,r*sin(a),.009,.009,.009)
   }
  }
 }
 function berry(red){
  dot(red?0xdc123d:0x332951,0,0,0,.018,.017,.018)
  dot(red?0x842024:0x121128,0,.016,0,.005,.002,.005)
  dot(red?0xffc7ba:0xafaeda,-.009,.013,.006,.003,.0016,.002)
 }
 function cherry(){
  turned(0xc11028,[[0,-.02],[.013,-.017],[.019,-.008],[.021,.005],[.018,.015],[.01,.02],[0,.015]])
  dot(0xff8e78,-.008,.017,.006,.005,.002,.003)
  stem(0x585923,.0015,[[0,.017,0],[.001,.03,0],[.009,.04,0]])
 }
 function puree(kinton){
  // A cloth-twisted top for chestnut kinton, soft piping for pumpkin mash.
  const n=kinton?10:7
  const color=kinton?0xffc148:0xff9019
  surface(color,40,11,(u,t)=>{
   const a=2*PI*u+.8*t,r=.04*sin(PI*t)**.52*(1+.24*cos(PI*t))*(1+.08*cos(n*2*PI*u))
   return [r*sin(a),-.034+.067*t+.013*t**8,r*cos(a)]
  },(u,t)=>{
   const light=.63+.33*t+.16*cos(n*2*PI*u)
   return [light,light,light]
  })
  if(kinton){
   place(.004,.044,.002,k,.27,.4,()=>chestnut(true))
   crumbs(0x95411b,5,.035,.011)
  }
 }
 function tart(){
  // Each wedge has the same centre in plate coordinates. Close the cut
  // faces too, since both become visible when the fork lifts the slice.
  const cx=-.0625
  function layer(r,y,h,c){
   mesh(g,new T.CylinderGeometry(r,r,h,12,1,false,PI/3,PI/3),c,cx,y,0)
   for(const a of [-PI/6,PI/6])box(g,c,cx+r*.5*cos(a),y,r*.5*sin(a),r,h,.0005).rotation.y=-a
  }
  layer(.124,-.017,.015,0xa34815)
  layer(.119,-.009,.005,0xf5c467)
  layer(.115,.005,.026,0xeb6c09)
  layer(.111,.019,.003,0xffad24)
  for(let j=-2;j<=2;j++){
   const a=j*PI/15
   dot(0xc2631d,cx+.116*cos(a),.003,.116*sin(a),.012,.027,.017).rotation.y=-a
   dot(0xf3ac4a,cx+.114*cos(a),.024,.114*sin(a),.011,.008,.014).rotation.y=-a
   dot(0xab4611,cx+.115*cos(a),.031,.115*sin(a),.005,.0011,.0017).rotation.y=.6-a
  }
  for(let j=0;j<7;j++){
   const a=j*.59-.2
   dot(0xffdd81,cx+.093*cos(a*.2-.3),.022,.088*sin(a*.2-.3),.002,.002,.003)
  }
  place(.009,.03,0,.62+k*.14,0,1.15,walnut)
  dot(0xf37d16,-.046,.022,0,.015,.002,.008)
  for(const side of [-1,1])dot(0x6b8e2c,-.022,.022,.011*side,.013,.003,.005).rotation.y=.58*side
 }
 const start=g.children.length
 switch(id){
 case 0:
  place(0,-.016,0,.43+k,0,.92,()=>lettuce(0x4c9b29,true))
  lettuce(0x71a42b,true)
  place(0,.024,0,k*.7,0,.87,nuts)
  herb(g,.018,.031,.011,.85+k)
  break
 case 8:
  turned(0xe9a344,[[0,-.038],[.022,-.036],[.037,-.023],[.04,0],[.038,.011],[.03,.02],[0,.023]])
  dot(0xffde8b,0,.014,0,.037,.016,.037)
  dot(0xc77a27,0,.023,0,.032,.008,.031)
  place(.004,.034,0,k,.16,.76,()=>kernel(true))
  crumbs(0x884421,8,.03,.025)
  break
 case 12:case 67:
  place(0,-.017,0,k,0,.76,()=>nuts(id===67))
  nuts(id===67)
  place(.003,.03,.006,k*.43,.2,1.05,()=>kernel(id===67))
  if(id===67)crumbs(0x5c301e,5,.014,.022)
  break
 case 13:
  for(let j=-1;j<=1;j++)place(.012*j,.017*j,0,j===1?2.95:.45*j,.24*j,.93,fiddlehead)
  crumbs(0xc68d39,5,.026,.015)
  break
 case 16:case 26:case 98:
  if(id===98)place(0,-.017,0,k,0,.85,nuts)
  else place(.004,-.009,.013,.35,.28,1.13,strawberry)
  if(id===26&&k%2)place(0,.019,-.012,.21,1.02,1.3,()=>cluster('mulberry'))
  else if(k%3===0){
   for(const s of [-1,1])place(.003,.027,.018*s,.47*s,-.19,1.21,()=>strawberry(true))
  }else place(.002,.015,-.018,k*.74,.86,1.16,strawberry)
  if(id===98)place(.012,.033,.016,k,.27,.89,kernel)
  if(k%3===1)herb(g,.021,.032,.014,.36)
  break
 case 19:
  place(0,-.02,.008,k*.93,.32,.94,chestnut)
  place(0,.011,-.005,k*.93,.12,1.1,chestnut)
  break
 case 20:
  morsel(g,3,k)
  place(0,.028,0,k,0,.89,walnut)
  place(.003,-.019,.007,k,.18,.95,walnut)
  crumbs(0xf2be76,5,.027,.026)
  break
 case 27:
  place(-.014,.001,0,k,-.22,.83,()=>chestnut(true))
  place(.016,.016,.009,-.7,.32,1.1,walnut)
  break
 case 30:
  place(0,-.022,0,.67,0,.88,()=>lettuce(0x61a52f,true))
  for(let j=-1;j<=1;j++)place(.012*j,.013*j,.012*j,.34,.22*j,1,radish)
  herb(g,.004,.021,.003,k*.9)
  break
 case 31:
  place(0,-.019,0,1.44,0,.94,()=>lettuce(0x6da62c))
  place(0,0,.01,.67,.28,.96,()=>lettuce(0x9bcf38))
  place(0,.014,-.008,-.9,-.2,.95,()=>lettuce(k%2?0x89c933:0x60a422))
  crumbs(0xbf792e,6,.034,.019)
  break
 case 34:
  place(0,-.022,0,1.26,.32,.94,pod)
  place(-.016,0,0,-.22,-.15,1,pod)
  place(.019,.004,0,.28,.37,.92,pod)
  place(0,.024,0,1.23,-.28,.92,pod)
  break
 case 37:case 99:
  place(0,-.021,0,-.72,0,.93,()=>lettuce(0x76c632,id===99))
  lettuce(0x8fc935,id===99)
  place(-.007,.016,.015,k*.6,.32,1,id===99||k%2?tomato:radish)
  place(.004,.028,-.011,k*.4,-.26,1.04,id===99||k%2===0?tomato:radish)
  if(id===99)herb(g,-.012,.04,.015,k)
  break
 case 51:
  for(let j=-1;j<=1;j++)for(const s of [-1,1])place(.006*s,.018*j,.016*s,.2*s+j*.36,.12,j<0?1.12:1.47,()=>kernel(true))
  crumbs(0x63280b,5,.031,.025)
  break
 case 52:
  for(const s of [-1,1])place(.015*s,-.018,-.012*s,k+s,.35,1.04,cherry)
  if(k%2)place(0,.01,0,k,.34,1.48,()=>cluster('raspberry'))
  else for(const s of [-1,1])place(.018*s,.016+.006*s,.008*s,k*.7,-.39*s,1,cherry)
  break
 case 56:case 61:case 62:
  for(let j=0;j<7;j++){
   const a=j*PI*2/3+k+(j>2?1:0)
   if(j===6&&id!==56)place(0,.035,0,a,0,1.36,kernel)
   else place(j===6?0:.02*cos(a),j===6?.037:j<3?-.019:.01,j===6?0:.02*sin(a),a,.31,1,()=>berry(id===62||id===56&&(k+j)%2))
  }
  break
 case 59:
  for(const j of [-1,1])for(const s of [-1,1])place(.005*s,.017*j,.016*s,.23*s+.4*j,.08,1,()=>{
   turned(0xffdf94,[[0,-.032],[.015,-.029],[.018,-.017],[.015,.012],[.006,.033],[0,.035]],.86).rotation.z=-PI/2
   dot(0x8b4721,-.019,.011,.006,.014,.007,.01)
   dot(0xa9602c,.011,.008,-.01,.016,.005,.005)
  })
  break
 case 71:
  place(0,-.017,0,k*.45,0,.8,nuts)
  for(const s of [-1,1])place(.019*s,0,.006*s,.16*s,.29*s,1,()=>{
   dot(0x405921,0,-.009,0,.023,.015,.033)
   dot(s<0?0xff951a:0xffbd32,0,.001,0,.022,.021,.029)
   for(const z of [-.009,.008])dot(0xf68312,0,.02,z,.009,.002,.002)
  })
  place(.007,.024,0,k*.64,.18,.93,kernel)
  crumbs(0xa05118,4,.02,.02)
  break
 case 89:tart();break
 case 100:puree(true);break
 case 101:
  puree(false)
  for(let j=0;j<3;j++){
   const a=j*2*PI/3+k
   dot(0xcb2137,.015*cos(a),.029,.015*sin(a),.018,.003,.007).rotation.set(0,-a,-.47,'YXZ')
  }
  place(.002,.042,-.001,k*.74,.73,.86,strawberry)
  place(-.016,.024,.016,k,.24,.78,kernel)
  crumbs(0xb65814,5,.028,.023)
  break
 default:return false
 }
 // Tossed pieces have slight variations in size and direction. Preserve
 // the exact orientation of the six tart wedges so the crust joins up.
 if(id===27)transform(start,0,.004,0,.57*sin(k*4.1+id),0,1.33+.048*cos(k*2.9+id))
 else if(id!==89){
  // Bring the outer portions inward to follow the bowl. The upper layers
  // spread into one generous mound while the bottom clears the narrow foot.
  const a=k*(PI*2/5+.93)+.34,off=k===5?0:(id===52||id===59?-.022:-.016)
  const scale=[8,13,19,34,37,99,100,101].includes(id)?1.35:1.48
  transform(start,0,0,0,.51*sin(k*4.1+id),0,scale+.04*cos(k*2.9+id))
  transform(start,off*cos(a),.005,off*sin(a),-a,k===5?0:-.13,1)
 }
 return true
}
