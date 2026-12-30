// Local coordinates in metres. Keep each piece in the bite's own group so
// the same fruit, nut or slice can be lifted from the plate by the utensil.
function CampGardenBites({id,k,g,oval,box,mesh,T,herb,morsel}){
 const {PI,sin,cos}=Math
 const dot=(c,...p)=>oval(g,c,...p)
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
 function turned(c,profile,depth=1){
  const m=mesh(g,new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),12),c)
  m.scale.z=depth
  return m
 }
 function stem(c,r,points){
  const arc=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
  mesh(g,new T.TubeGeometry(arc,points.length*2,r,6),c)
 }
 function crumbs(c,n,top,r){
  for(let j=0;j<n;j++){
   const a=2.4*j+k,d=r*(1-.59*(j%3)/2)
   box(g,j%3?c:0xffdf95,d*cos(a),top,d*sin(a),.006,.004,.009).rotation.set(.2,a,.32)
  }
 }
 // Almond-shaped kernels, scored along their length. The larger tropical
 // almonds are long, pointed and toasted on one face.
 function kernel(roast=false){
  const skin=roast?0x803411:0xb96522
  turned(skin,[[0,-.024],[.011,-.02],[.014,-.007],[.012,.007],[.006,.019],[0,.025]],.8).rotation.z=-PI/2
  dot(roast?0xc36a21:0xffcc6d,-.004,.007,0,.018,.007,.01)
  dot(skin,-.004,.014,0,.014,.001,.0014)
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
 function lettuce(c){
  // A curved midrib and scalloped lobes make a folded leaf.
  for(const j of [-1,0,1]){
   const side=j<0?0x5f9425:c
   dot(side,.016*j,0,.002,.016,.007,.032).rotation.set(.2,-.45*j,.28*j)
   dot(c,.025*j,.009,-.021,.015,.009,.017).rotation.z=.28*j
  }
  dot(0xcde674,0,.006,.004,.002,.002,.037).rotation.x=.2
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
  mesh(g,new T.CylinderGeometry(.029,.027,.011,18),0xe0284a)
  dot(0xfffaf1,0,.005,0,.026,.002,.026)
  dot(0xffe2dc,0,.007,0,.012,.001,.012)
 }
 function tomato(){
  dot(0xcb2214,0,-.004,0,.029,.019,.029)
  dot(0xff5633,0,.008,0,.029,.006,.029)
  for(let j=0;j<3;j++){
   const a=j*2*PI/3
   dot(0xb8250b,.014*cos(a),.013,.014*sin(a),.007,.002,.011).rotation.y=-a
   for(const b of [a-.28,a+.28])dot(0xffc254,.014*cos(b),.015,.014*sin(b),.002,.001,.004).rotation.y=-b
  }
 }
 function pod(){
  dot(0x477825,0,0,0,.018,.015,.047)
  dot(0xb6db58,0,.006,0,.016,.011,.044)
  for(const s of [-1,1])dot(0x7fa62d,s*.013,.009,0,.005,.01,.038).rotation.x=s*.08
  for(let j=-1;j<=1;j++)dot(0xb8e944,0,.016,j*.023,.012,.011,.013)
 }
 function strawberry(){
  turned(0xe32225,[[0,-.032],[.01,-.027],[.024,-.004],[.026,.011],[.019,.022],[0,.023]],.96)
  for(let j=0;j<15;j++){
   const a=j*2.4,y=(j%3)*.012-.014,r=[.018,.024,.025][j%3]
   dot(0xffda83,r*cos(a),y,r*sin(a),.0016,.0028,.0016)
  }
  for(let j=0;j<3;j++)dot(0x649c32,0,.023,0,.006,.003,.021).rotation.y=j*PI/3
 }
 function cluster(berry){
  const purple=berry==='mulberry',n=purple?5:3
  const palette=purple?[0x43213e,0x702251,0x321c3d]:[0xef4312,0xff7022,0xcd1f15]
  for(let row=0;row<n;row++){
   const r=row===0||row===n-1?.009:.014
   for(let j=0;j<6;j++){
    const a=j*PI/3+row*.46
    dot(palette[(j+row)%3],r*cos(a),(row-(n-1)/2)*.012,r*sin(a),.009,.009,.009)
   }
  }
 }
 function berry(red){
  dot(red?0xd4193d:0x23203e,0,0,0,.018,.017,.018)
  dot(red?0x842024:0x121128,0,.017,0,.006,.002,.006)
  dot(red?0xffb39e:0x8a8ab9,-.009,.013,.006,.004,.0018,.003)
 }
 function cherry(){
  dot(0x9f0f26,0,0,0,.021,.02,.021)
  dot(0xff8e78,-.008,.017,.006,.005,.002,.003)
  stem(0x585923,.0015,[[0,.017,0],[.001,.03,0],[.009,.04,0]])
 }
 function tart(){
  // Each wedge has the same centre in plate coordinates. Close the cut
  // faces too, since both become visible when the fork lifts the slice.
  const cx=-.0625
  function layer(r,y,h,c){
   mesh(g,new T.CylinderGeometry(r,r,h,12,1,false,PI/3,PI/3),c,cx,y,0)
   for(const a of [-PI/6,PI/6])box(g,c,cx+r*.5*cos(a),y,r*.5*sin(a),r,h,.0005).rotation.y=-a
  }
  layer(.119,-.018,.015,0xb55b21)
  layer(.114,.003,.028,0xfa8419)
  layer(.109,.018,.003,0xffaa27)
  for(let j=-2;j<=2;j++){
   const a=j*PI/15
   dot(0xbf6123,cx+.11*cos(a),.004,.11*sin(a),.01,.024,.014).rotation.y=-a
   dot(0xf3ac4a,cx+.109*cos(a),.024,.109*sin(a),.009,.006,.012).rotation.y=-a
  }
  place(.012,.027,0,.55,0,.86,walnut)
  for(const side of [-1,1])dot(0x758531,-.014,.022,.014*side,.012,.003,.005).rotation.y=.55*side
 }
 const start=g.children.length
 switch(id){
 case 0:
  lettuce(0x71a42b)
  place(0,.021,0,k*.7,0,.87,nuts)
  herb(g,.018,.031,.011,.85+k)
  break
 case 8:
  dot(0xe7a344,0,0,0,.041,.025,.04)
  dot(0xffde8b,0,.006,0,.041,.023,.04)
  dot(0xc77a27,0,.023,0,.031,.007,.029)
  crumbs(0x884421,8,.03,.021)
  break
 case 12:case 67:
  nuts(id===67)
  if(id===67)crumbs(0x5c301e,5,.014,.022)
  break
 case 13:
  for(let j=-1;j<=1;j++)place(.018*j,.009*j,0,j===1?2.95:.45*j,.24*j,.91,fiddlehead)
  break
 case 16:case 26:
  if(id===26&&k%2)place(0,.008,0,.2,1.1,1.24,()=>cluster('mulberry'))
  else place(0,.01,0,k*.74,.58,1.24,strawberry)
  if(k%3===0)herb(g,.019,.031,-.011,.36)
  break
 case 19:
  place(0,0,0,k*.93,.12,1.08,chestnut)
  break
 case 20:
  morsel(g,3,k)
  place(0,.028,0,k,0,.89,walnut)
  crumbs(0xf2be76,5,.027,.026)
  break
 case 27:
  place(-.014,.001,0,k,-.22,.83,()=>chestnut(true))
  place(.016,.016,.009,-.7,.32,1.1,walnut)
  break
 case 30:
  for(let j=-1;j<=1;j++)place(.014*j,.012*j,.013*j,.34,.12*j,1,radish)
  herb(g,.004,.025,.003,k*.9)
  break
 case 31:
  place(0,0,.01,.67,.28,.96,()=>lettuce(0x9bcf38))
  place(0,.014,-.008,-.9,-.2,.95,()=>lettuce(k%2?0x89c933:0x60a422))
  crumbs(0xbf792e,6,.034,.019)
  break
 case 34:
  place(-.016,0,0,-.22,-.15,1,pod)
  place(.019,.004,0,.28,.37,.92,pod)
  break
 case 37:
  lettuce(0x8fc935)
  place(.004,.027,0,k*.4,-.26,1,k%2?tomato:radish)
  break
 case 51:
  for(const s of [-1,1])place(.006*s,0,.016*s,.2*s,.12,1.47,()=>kernel(true))
  break
 case 52:
  if(k%2)place(0,.01,0,k,.34,1.48,()=>cluster('raspberry'))
  else for(const s of [-1,1])place(.018*s,.01*s,.008*s,k*.7,-.39*s,1,cherry)
  break
 case 56:case 61:case 62:
  for(let j=0;j<4;j++){
   const a=j*PI*2/3+k
   if(j===3&&id!==56)place(0,.024,0,a,0,1.3,kernel)
   else place(j===3?0:.02*cos(a),j===3?.025:0,j===3?0:.02*sin(a),a,.31,1,()=>berry(id===62||id===56&&(k+j)%2))
  }
  break
 case 59:
  for(const s of [-1,1])place(.005*s,0,.016*s,.23*s,.08,1,()=>{
   turned(0xffdf94,[[0,-.032],[.015,-.029],[.018,-.017],[.015,.012],[.006,.033],[0,.035]],.86).rotation.z=-PI/2
   dot(0x8b4721,-.019,.011,.006,.014,.007,.01)
   dot(0xa9602c,.011,.008,-.01,.016,.005,.005)
  })
  break
 case 71:
  for(const s of [-1,1])place(.019*s,0,.006*s,.16*s,.29*s,1,()=>{
   dot(0x405921,0,-.009,0,.023,.015,.033)
   dot(s<0?0xff951a:0xffbd32,0,.001,0,.022,.021,.029)
   for(const z of [-.009,.008])dot(0xf68312,0,.02,z,.009,.002,.002)
  })
  place(.007,.024,0,k*.64,.18,.93,kernel)
  crumbs(0xa05118,4,.02,.02)
  break
 case 89:tart();break
 default:return false
 }
 // Tossed pieces have slight variations in size and direction. Preserve
 // the exact orientation of the six tart wedges so the crust joins up.
 if(id!==89)transform(start,0,0,0,.57*sin(k*4.1+id),0,.98+.052*cos(k*2.9+id))
 return true
}
