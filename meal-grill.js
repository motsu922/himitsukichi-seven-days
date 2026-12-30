// Edible pieces only. The plate, skewers and foil stay in the camper's hand.
// Geometry is local to one of six bites and gets batched by CampMeal.
function CampGrillBites(api){
 const {id,k,g,oval,box,mesh,T,herb,plan,angle}=api
 const {sin,cos,PI,sqrt,max,min,abs}=Math
 const char=0x502415,bark=0x823616,toast=0xc66c26,ivory=0xffe8b4,gold=0xffb734
 const o=(...args)=>oval(g,...args)
 const leaf=(x,y,z,a,c)=>herb(g,x,y,z,a,c)
 function rod(c,a,b,r,r2=r,n=7){
  const v=new T.Vector3(...b).sub(new T.Vector3(...a))
  const m=mesh(g,new T.CylinderGeometry(r2,r,v.length(),n),c,...a.map((x,j)=>(x+b[j])*.5))
  m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize())
  return m
 }
 // Indexed ribbons also form the cut faces revealed as a piece is lifted.
 function strip(c,a,b){
  const pos=[],idx=[]
  for(let i=0;i<a.length;i++){
   const j=i*2
   pos.push(...a[i],...b[i])
   if(i)idx.push(j-2,j,j+1,j-2,j+1,j-1)
  }
  const geom=new T.BufferGeometry()
  geom.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geom.setIndex(idx);geom.computeVertexNormals()
  mesh(g,geom,c)
 }
 function nuts(x,y,z,n=4){
  for(let j=0;j<n;j++){
   const a=j*2.4+k,r=.017*sqrt((j+.5)/n),u=x+r*cos(a),v=z+r*sin(a)
   o(j%2?0xf2c578:0xd8913d,u,y,v,.008,.0045,.005).rotation.y=a
   o(0x9c501d,u,y+.004,v,.006,.001,.001).rotation.y=a
  }
 }
 function grillMarks(x,y,z,w=.017,n=3){
  for(let j=0;j<n;j++){
   const d=(j-(n-1)/2)*.014
   o(char,x+d,y-.09*abs(d),z,.0019,.0019,w).rotation.y=.32
  }
 }
 function cap(x,y,z,r,c=0x8b4723){
  rod(0xf7dba4,[x-.22*r,y-.91*r,z],[x,y,z],.3*r,.22*r)
  o(ivory,x,y,z,r,.18*r,r*.89)
  o(c,x,y+.21*r,z,r*1.04,.52*r,r*.94)
  o(0xd39048,x-.26*r,y+.68*r,z-.17*r,.31*r,.05*r,.21*r)
 }
 function fans(x,y,z,r,c,n){
  for(let j=0;j<n;j++){
   const a=j*2.4+k,t=r*(.67+.12*cos(j)),b=x+t*cos(a),d=z+t*sin(a)
   rod(0xe3c797,[x,y-.01,z],[b,y+.001*j,d],r*.16,r*.07)
   for(const s of [0,1]){
    const o1=o(s?c:ivory,b,y+.002*j+.004*s,d,r*.41,r*.17,r*.61)
    o1.rotation.set(0,-a,.47,'YXZ')
   }
  }
 }
 if(plan==='fish'){
  // Six adjoining elliptical sections form a whole fish, left tail to right
  // snout. The belly, back, gill and scored skin follow the same taper.
  const steamed=id===9||id===43||id===79
  const back=steamed?0x687367:0x61452a,side=steamed?0xd5b784:0xd98935
  const widths=[.011,.016,.035,.046,.044,.032,.003]
  const depths=[.009,.013,.021,.025,.024,.021,.004]
  const half=.034/.8/2
  function section(f,a){
   const blend=v=>v[k]*(1-f)+v[k+1]*f
   return [(2*f-1)*half,blend(depths)*cos(a),blend(widths)*sin(a)]
  }
  const at=(x,a)=>section(.5+x/(2*half),a)
  const cut=[[],[]]
  for(let j=0;j<=20;j++){
   const a=(j-10)*PI/10
   for(const f of [0,1])cut[f].push(section(f,a))
  }
  for(let j=0;j<20;j++){
   const h=sin((j-9.5)*PI/10)
   const c=h<-.55?back:h<-.21?steamed?0x9f9b76:0xa66529:h<.27?side:h<.7?steamed?0xefe2b8:0xf0b962:ivory
   strip(c,cut[0].slice(j,j+2),cut[1].slice(j,j+2))
  }
  for(const f of [0,1]){
   const profile=f?cut[f]:cut[f].slice().reverse()
   strip(0xffedc5,profile,profile.map(()=>[(2*f-1)*half,0,0]))
  }
  if(k===0){
   for(const s of [-1,1]){
    const lobe=o(0xb96622,-.023,0,.017*s,.032,.0055,.013)
    lobe.rotation.y=.53*s
    for(let j=1;j<=3;j++)rod(0x633416,[-.005,.005,.008*s],[-.043,.003,s*(.014+.006*j)],.0014,.0007)
   }
  }else if(k===5){
   const eye=at(-.006,-.23)
   o(0x4d3220,...eye,.011,.004,.011)
   o(0xffde8a,eye[0],eye[1]+.003,eye[2],.008,.003,.008)
   o(0x241a17,eye[0],eye[1]+.005,eye[2],.005,.003,.005)
   o(0xfff9d8,eye[0]-.001,eye[1]+.0075,eye[2]+.001,.0018,.001,.0018)
   rod(char,at(.009,.32),at(.021,.19),.0016)
   for(let j=-2;j<=2;j++)rod(0x894224,at(-.018+.002*j*j,.48*j),at(-.018+.002*(j+1)**2,.48*(j+1)),.0015)
  }else{
   if(k===3||k===4)o(0x98521d,-.006,0,k===3?-.046:.041,.018,.003,.011).rotation.y=k===3?-.5:.5
   for(let j=-2;j<3;j++){
    const mark=a=>at(.005*a,a*.36)
    rod(steamed?0xffefd7:char,mark(j),mark(j+1),.002)
   }
   for(let j=0;j<4;j++)o(back,...at(-.016+j*.009,-.76-.18*sin(k+j)),.0019,.0013,.0029)
   if(id===2)for(let j=0;j<6;j++)o(0xfff7e6,...at(.015*sin(j*2.4),.72*cos(k+j*2)),.0016,.0015,.0016)
   if(id===60||id===69)nuts(0,depths[k]+.002,0,id===60?4:9)
   if(id===66||id===79)leaf(.002,depths[k]+.004,-.003,(k%2?.76:-.76))
   if(id===9||id===79)cap(0,.002,k%2?.044:-.044,.016)
   if(id===43)fans(0,.003,k%2?.046:-.046,.017,0xa9846c,3)
  }
  return true
 }
 if(plan==='patty'){
  // Coordinates of the dish centre in this bite. Every wedge carries its
  // share of the crust and sauce, with the grill marks aligned across cuts.
  const origin=.05/.8,patty=id===78
  const rim=patty?.109:.101
  const course=[[.001,-.019],[rim*.83,-.019],[rim,-.006],[rim*.96,.009],[rim*.79,.019],[.001,.019]]
  const ring=([r,y])=>Array.from({length:10},(_,j)=>{
   const a=(j/9-.5)*PI/3
   const u=r*(1+.018*sin(11*(a+angle)))
   return [u*cos(a)-origin,y,u*sin(a)]
  })
  const bands=course.map(ring)
  for(let j=1;j<bands.length;j++)strip([0,0x67311a,0x7f341e,0x943b21,0xae5526,patty?0x914120:0xbd5c2a][j],bands[j],bands[j-1])
  for(const j of [0,9]){
   const outer=bands.map(row=>row[j]),inner=outer.map(v=>[-origin,v[1],0])
   strip(0xb26142,j?outer:inner,j?inner:outer)
  }
  const sear=a=>{
   for(let j=-2;j<=2;j++){
    const radius=rim*.78,c=j*.031
    const d=sqrt(radius*radius-c*c)
    const point=t=>[c*cos(a)-t*sin(a),.019,t*cos(a)+c*sin(a)]
    let lo=-d,hi=d
    for(const side of [-1,1]){
     const edge=([x,,z])=>x*.57735+side*z
     const p=edge(point(lo)),q=edge(point(hi))
     if(p<0&&q<0){lo=hi;break}
     if(p<0)lo+=p/(p-q)*(hi-lo)
     else if(q<0)hi-=q/(q-p)*(hi-lo)
    }
    const local=t=>{const p=point(t);p[0]-=origin;return p}
    if(hi-lo>.003)rod(char,local(lo),local(hi),.0023)
   }
  }
  sear(.62-angle)
  if(patty){
   sear(-.94-angle)
   for(let j=0;j<7;j++)o(j%2?0x71361e:0xb66733,.016*sin(k+j),.019,.018*cos(1.85*j),.003,.002,.003)
  }else if(id===7){
   leaf(-.006,.023,.006,.35);leaf(.007,.024,-.005,-.72,0x568530)
  }else{
   const berry=id===55,c=berry?0x93193e:0xe2a54b
   o(c,-.016,.021,0,.035,.004,.023)
   o(c,.008,.02,.009,.022,.005,.011)
   if(berry){
    for(const j of [-1,1])o(j===1?0xd12443:0x5a1533,-.01,.029,.011*j,.01,.009,.01)
   }else nuts(-.006,.026,0)
  }
  return true
 }
 function meat(){
  // A rounded chunk with a browned rind and fine seams of rendered fat.
  const geo=new T.BoxGeometry(.051,.037,.048,3,3,3),p=geo.attributes.position
  for(let j=0;j<p.count;j++){
   const v=new T.Vector3().fromBufferAttribute(p,j)
   v.multiplyScalar(1.15-180*v.lengthSq()+.029*cos(137*v.x+84*v.z+k))
   p.setXYZ(j,v.x,v.y,v.z)
  }
  geo.computeVertexNormals()
  mesh(g,geo,k%2?0xb64e21:0x9c381e)
  grillMarks(0,.018,0,.014)
  o(0xf0a369,-.007,.016,-.01,.015,.002,.003).rotation.y=-.4
 }
 function yam(){
  o(0x94402a,0,-.003,0,.034,.022,.03)
  o(0xffc04a,0,.007,0,.032,.018,.028)
  o(0xffdd84,-.004,.018,-.002,.026,.0075,.02)
  grillMarks(0,.025,0,.012,2)
 }
 function tomato(){
  o(0xda3117,0,0,0,.03,.027,.029)
  o(0xff7b40,-.008,.024,.006,.009,.003,.005)
  for(let j=0;j<5;j++){
   const a=j*2*PI/5+k
   o(0x61752a,.009*sin(a),.026,.009*cos(a),.003,.002,.012).rotation.y=a
  }
  o(char,.019,.018,-.01,.004,.002,.008).rotation.z=-.72
 }
 function corn(){
  const r=.027
  rod(0xd27c1c,[-.036,0,0],[.036,0,0],r,r,14)
  for(let j=0;j<5;j++)for(let l=0;l<9;l++){
   const a=(l-4)*.43
   const color=(3*j+7*l+k)%11===0?0x993e0e:(l+j)%3?0xffbd22:0xffdf61
   const seed=o(color,.0145*(j-2),r*cos(a),r*sin(a),.0076,.0068,.0067)
   seed.rotation.x=a
  }
 }
 function fillet(){
  o(0xa66b39,0,0,0,.033,.019,.031)
  o(0xffdc9e,0,.004,0,.032,.018,.03)
  o(0x62634d,0,.01,.021,.028,.009,.011)
  for(let j=-1;j<=1;j++)o(0xfff2cd,.012*j,.021,0,.002,.002,.016).rotation.y=-.4
 }
 if(plan==='rows'){
  if(id===1||id===64){
   // Two split baked yams, each sliced across three bites.
   const part=k%3,half=.059/.8/2
   const prof=(x,a)=>{
    const radius=.038*sqrt(1-((x+2*half*(part-1))/.114)**2)
    return [x,.009-.79*radius*sin(a),radius*cos(a)]
   }
   const slices=Array.from({length:6},(_,j)=>{
    const x=half*(j/2.5-1)
    return Array.from({length:13},(_,m)=>prof(x,m*PI/12))
   })
   for(let j=1;j<slices.length;j++)strip(0x8b3327,slices[j-1],slices[j])
   for(const j of [0,5]){
    const edge=slices[j],inner=edge.map(([x])=>[x,.009,0])
    strip(0xe99a37,j?edge:inner,j?inner:edge)
   }
   strip(0xffbc35,slices.map(v=>v[0]),slices.map(v=>v[12]))
   for(let i=-1;i<=1;i++){
    const x=.021*i
    o(i%2?0xffcf53:0xffdc70,x,.009,0,.015,.006,prof(x,0)[2]*.94)
   }
   if(id===64)leaf(.005,.017,0,1-.23*k)
   else grillMarks(0,.015,0,.011,2)
  }else if(id===4||id===68&&k%2===0)meat()
  else if(id===68)yam()
  else if(id===15){
   rod(0xf5cd72,[0,0,-.039],[0,0,.039],.025,.006,10)
   for(let j=0;j<4;j++){
    const z=-.035+j*.014,r=.026-j*.004
    rod(j===0?0x904217:0xce8434,[0,0,z],[0,0,z+.01],r,r*.84,10)
    rod(ivory,[0,0,z+.01],[0,0,z+.014],r*.84,r*.76,10)
   }
  }else if(id===28){
   rod(0xffdc9c,[0,-.018,0],[0,.015,0],.031,.031,15)
   o(0xe19742,0,.014,0,.029,.004,.029)
   box(g,0x263b2c,0,.018,0,.024,.003,.063)
   for(const d of [-1,1])box(g,0x213227,0,.002,.031*d,.024,.032,.002)
  }else if(id===32)tomato()
  else if(id===35)corn()
  else if(id===36){
   const arc=(r,y)=>Array.from({length:13},(_,j)=>{
    const a=(j-6)*.209
    return [r*sin(a),y,r*cos(a)-.017]
   })
   strip(0xffa51b,arc(.04,.013),arc(.014,.013))
   strip(0x305526,arc(.044,.013),arc(.04,.013))
   strip(0x294921,arc(.044,-.015),arc(.044,.013))
   strip(0xd77914,arc(.014,.013),arc(.014,-.015))
   strip(0xe38e19,arc(.014,-.015),arc(.044,-.015))
   for(const j of [0,12]){
    const outer=[arc(.044,.013)[j],arc(.044,-.015)[j]],inner=[arc(.014,.013)[j],arc(.014,-.015)[j]]
    strip(0xe48818,j?outer:inner,j?inner:outer)
   }
   grillMarks(0,.013,.008,.012)
  }else if(id===45||id===76||id===84){
   if(id===45){
    for(let j=-2;j<=2;j++){
     const x=j*.009,z=.037+.003*sin(k+j)
     rod(ivory,[x,-.002,-.036],[x,.004,z],.003)
     o(0xf8dfad,x,.004,z,.006,.006,.005)
    }
   }else{
    rod(id===76?gold:0xd08768,[0,0,-.031],[0,0,.031],.018,.018,10)
    if(id===76)leaf(0,.018,.024,.9,0x52802e)
   }
   rod(0xa43d1d,[0,0,-.025],[0,0,.025],.025,.025,13)
   for(const j of [-1,1])rod(0xf1aa72,[0,0,.012*j],[0,0,.012*j+.004],.026,.026,13)
   if(id===84)nuts(0,.026,0,8)
   else grillMarks(0,.024,0,.016,2)
  }else if(id===81||id===87){
   if(k%2)meat()
   else fillet()
   if(id===87)nuts(.004,.022,-.006)
  }else return false
  return true
 }
 if(id===14){
  meat()
  for(const j of [-1,0,1])leaf(j*.009,.023,0,j*.73,j?0x58872b:0x95bc3c)
 }else if(id===21){
  rod(0xffde9f,[0,0,-.034],[0,0,.012],.018,.012)
  o(0xb36829,0,0,.016,.028,.018,.018)
  for(let j=-1;j<=1;j++)o(0xad6023,.008*j,.014,-.012,.0017,.0017,.019)
 }else if(id===41||id===82){
  cap(0,.003,0,.034,0x723519)
  if(id===41){
   for(let j=0;j<3;j++)o(ivory,0,.026,0,.023,.0028,.0026).rotation.y=j*PI/3
  }else{
   o(0x9e411e,0,.026,0,.026,.013,.023)
   nuts(0,.038,0)
  }
 }else if(id===44){
  fans(0,.002,0,.031,0x835336,8);leaf(0,.022,0,k)
 }else if(id===47||id===70){
  if(k%2)meat()
  else if(id===47)fans(0,0,0,.029,0x41231b,6)
  else cap(0,.004,0,.028)
 }else if(id===65){
  for(const j of [-1,1])cap(.016*j,.004,.009*j,.018,j===1?0x966337:0xb57539)
 }else if(id===83){
  if(k%3===0)tomato()
  if(k%3===1){
   rod(0xe46419,[0,-.011,0],[0,.01,0],.029,.029,14)
   o(0xffa32e,0,.011,0,.019,.002,.019)
   grillMarks(0,.012,0,.015,2)
  }
  if(k%3===2)corn()
 }else return false
 return true
}
