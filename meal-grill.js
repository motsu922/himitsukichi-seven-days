// Edible pieces only. The plate, skewers and foil stay in the camper's hand.
// Geometry is local to one of six bites and gets batched by CampMeal.
function CampGrillBites(api){
 const {id,k,g,oval,box,mesh,T,herb,plan,angle}=api
 const {sin,cos,PI,sqrt,max,min,abs}=Math
 const char=0x502415,ivory=0xffe8b4,gold=0xffb734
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
 // Small coloured grids follow the food's surface. The grill marks, blistered
 // skin and browned edges are part of the bite, without extra materials.
 function skin(cols,rows,sample){
  const pos=[],rgb=[],idx=[]
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
   const [x,y,z,c]=sample(i/cols,j/rows),n=pos.length/3,a=n-cols-1
   pos.push(x,y,z);rgb.push(c.r,c.g,c.b)
   if(i&&j)idx.push(a-1,n-1,n,a-1,n,a)
  }
  const geom=new T.BufferGeometry()
  for(const [key,data] of [['position',pos],['color',rgb]])geom.setAttribute(key,new T.Float32BufferAttribute(data,3))
  geom.setIndex(idx);geom.computeVertexNormals()
  mesh(g,geom,0xffffff)
 }
 const tone=(a,b,t)=>new T.Color(a).lerp(new T.Color(b),max(0,min(1,t)))
 let crystal
 function speck(c,x,y,z,r,tilt=0){
  const m=mesh(g,crystal??=new T.SphereGeometry(1,5,3),c,x,y,z)
  m.scale.set(r*1.2,r*.68,r*.94);m.rotation.set(.32,tilt,.5)
 }
 // Slender tapered blades for the fresh tip of a herb sprig.
 function sprig(x,y,z,a,length=.039){
  const point=(u,v,h)=>[x+u*cos(a)-v*sin(a),y+h,z+u*sin(a)+v*cos(a)]
  for(let i=0;i<7;i++){
   const sign=i%2?1:-1,base=length*(.09*(i-3)-.14)
   const l=length*(.39-.023*i),d=i===6?0:sign*l*.72
   const start=point(base,0,.001),tip=point(base+l,d,.006+.003*sin(i)),mid=base+l*.46
   const ridge=point(mid,d*.52,.008)
   const side=s=>point(mid-s*d*.18,d*.52+s*l*.17,.004)
   strip(i%2?0x3f7622:0x55881c,[start,side(1),tip],[start,ridge,tip])
   strip(i%2?0x8ab93b:0xa0c935,[start,ridge,tip],[start,side(-1),tip])
  }
  rod(0xb5ce58,point(-.55*length,0,0),point(.37*length,0,.002),.0012,.0006)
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
  skin(18,8,(u,v)=>{
   const a=-u*2*PI,t=v*PI*.64,d=sin(t)*r*(1+.04*sin(a*5+k))
   const color=tone(c,0xe19045,(.33+.15*cos(a*8+t*7))*sin(t))
   color.lerp(new T.Color(0x4f1c09),v**4)
   return [x+d*cos(a),y+r*(.21+.52*cos(t)),z+.91*d*sin(a),color]
  })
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
  // Each slice samples a common curved profile, from the forked tail to
  // the nose. Position the scores, scales and salt directly on the skin.
  const steamed=id===9||id===43||id===79
  const half=.034/.8/2,back=steamed?0x526153:0x57311a
  const widths=[.009,.015,.031,.041,.04,.028,.003]
  const depths=[.007,.012,.022,.026,.025,.021,.004]
  const mid=(t)=>-.009*sin((t-.8)*PI/4.6)
  function section(f,a){
   const t=k+f
   const blend=v=>{
    const l=v[k],r=v[k+1],u=(r-(v[k-1]??l))*.5,w=((v[k+2]??r)-l)*.5
    return l+(r-l)*f*f*(3-2*f)+f*(1-f)*((1-f)*u-f*w)
   }
   return [(2*f-1)*half,.002*sin(t*1.4)+blend(depths)*cos(a),mid(t)+blend(widths)*sin(a)]
  }
  const at=(x,a)=>section(.5+x/(2*half),a)
  skin(10,32,(u,v)=>{
   const t=k+u,a=(v*2-1)*PI,h=sin(a)+.058*sin(12*t)+.034*cos(t*17)
   const speckles=sin(t*38+h*14)*cos(t*51-h*25),browned=(1+speckles)*.5
   const flank=steamed?0xc8b185:0xe88824
   const c=h<.15?tone(back,flank,(h+.77)*1.18):tone(flank,0xffe2a2,(h-.15)*1.24)
   if(h<.33)c.lerp(new T.Color(steamed?0xffefbd:0xffd370),browned**4*.59)
   if(!steamed&&h<.61)c.lerp(new T.Color(0x391a0c),max(0,-speckles)**2*.88)
   return [...section(u,a),c]
  })
  for(const f of [0,1]){
   const profile=Array.from({length:33},(_,j)=>section(f,(f?j:-j)*PI/16))
   strip(0xffedc5,profile,profile.map(()=>[(2*f-1)*half,.002*sin((k+f)*1.4),mid(k+f)]))
  }
  function fin(x,y,z,dx,dz,span){
   const root=[x,y,z]
   const edge=t=>[x+dx*(.65+.35*t*t),y+.0018*cos(t*7),z+dz+span*t]
   for(let j=0;j<8;j++){
    const a=edge(j/4-1),b=edge((j+1)/4-1)
    strip(j%2?0x9b4c17:0xd17623,[root,root],dx<0?[b,a]:[a,b])
   }
  }
  if(k===0){
   fin(-.002,.002,mid(.4),-.045,.007,.031)
  }else if(k===5){
   const [x,y,z]=at(-.004,-.23)
   o(0x5d3715,x,y,z,.008,.003,.008)
   o(0xffcc68,x,y+.002,z,.0065,.0025,.0065)
   o(0x281b15,x,y+.004,z,.004,.002,.004)
   speck(0xfff9df,x-.001,y+.0055,z+.001,.0018)
   rod(char,at(.009,.42),at(.021,.27),.00125)
   for(let j=-2;j<=2;j++)rod(0x85401c,at(-.018+.0015*j*j,.44*j),at(-.018+.0015*(j+1)**2,.44*(j+1)),.00115)
  }else{
   if(k===3||k===4)fin(.012,.001,mid(k+.6)+(k===3?-.033:.034),-.033,k===3?-.017:.012,.01)
   // Show the pale flakes inside each diagonal cut and the darker, crisp lip.
   const score=(v,d,h)=>{
    const a=(v-.5)*1.67,w=.0004+.005*sin(v*PI)
    const [x,y,z]=at(.014*a-.002+d*w,a)
    return [x,y+h,z+h*sin(a)]
   }
   skin(6,10,(u,v)=>{
    const d=2*u-1
    return [...score(v,d,.0006+.0013*(1-abs(d))),abs(d)<.5?
     tone(0xffce73,0xfff6da,.5+.5*sin(28*v)):
     tone(steamed?0xb8945e:0x5e210b,steamed?0xf8de97:0xb65516,abs(d)-.5)]
   })
   for(let j=0;j<16;j++){
    const x=.019*sin(j*2.4+k),a=.94*cos(k+j*1.45)
    if(abs(x-.016*a)<.005)continue
    const [,y,z]=at(x,a)
    const salt=id===2&&j%2
    speck(salt?0xfff8df:steamed?0xffe3ae:j%3?0x6e3212:0xffc548,x,y+.0004,z,(salt?.0017:.0013)+.0005*cos(j),j)
   }
   const [,y,z]=at(0,0)
   if(id===60||id===69)nuts(0,y+.001,z,id===60?4:9)
   if(id===66||id===79)sprig(-.003,y+.002,z,k%2?.86:-.86,.045)
   if(id===9||id===79)cap(0,.002,k%2?.047:-.058,.018)
   if(id===43)fans(0,.003,k%2?.046:-.056,.02,0xa9846c,3)
  }
  return true
 }
 if(plan==='patty'){
  // Each sixth samples the same contour and searing pattern. The scorch
  // marks and juices follow the rounded top right down to its crisp edge.
  const origin=.05/.8,patty=id===78,grape=id===93
  const shape=(u,v)=>{
   const a=(v-.5)*PI/3,t=a+angle
   const r=u*(patty?.108:.116)*(1+.025*sin(11*t)+(patty?.011:.063)*cos(3*t))
   const x=r*cos(t),z=(patty?1:.79)*r*sin(t)
   const y=.026-.011*u**2+.001*cos(310*x-181*z)*sin(340*z)
   return [x*cos(angle)+z*sin(angle)-origin,y,z*cos(angle)-x*sin(angle),x,z]
  }
  const columns=29,rows=20
  const berry=id===55,light=grape?0xc64c6a:berry?0xff475e:0xffcb63
  const dark=grape?0x43102d:berry?0x7f102a:0x9b4412
  function sauce(x,z,u){
   if(patty||id===7)return 0
   const curl=.014*sin(61*z+x*24)+.006*cos(97*x-z*71)
   return max(0,min(1,(.045-abs(x+.29*z+curl+.019))*120,(1-u)*13))
  }
  const crust=(u,v)=>{
   const [x,y,z,px,pz]=shape(u,v)
   const juice=.5+.28*sin(413*px+417*pz+2*sin(184*pz))+.22*cos(460*px-351*pz)
   const mark=(a,b)=>abs(sin(91*a+72*b+.1*sin(b*95)))**7
   const heat=max(mark(px,pz),patty?mark(-pz,px):0)
   const c=tone(patty?0x783018:0x802e12,0xf68732,juice**2)
   c.lerp(new T.Color(0x321008),max(heat,u**18*.73))
   const h=sauce(px,pz,u)
   if(h)c.lerp(tone(dark,light,.27+.14*cos(158*pz)+.22*sin(px*123)),h)
   return [x,y+.003*h-.0012*heat*(1-h),z,c]
  }
  skin(columns,rows,crust)
  const edge=u=>Array.from({length:rows+1},(_,j)=>shape(u,j/rows).slice(0,3))
  const bands=[Array.from({length:rows+1},(_,j)=>crust(1,j/rows).slice(0,3))]
  const side=[[1.04,.009,0x652210],[1.06,.001,patty?0x923915:0xb1501f],[.99,-.016,0x8e3216],[.8,-.021,0x561d10]]
  for(const [scale,height,color] of side){
   const band=edge(scale)
   for(const [i,p] of band.entries())p[1]=height+.002*sin((angle+(i/rows-.5)*PI/3)*14+scale*49)
   strip(color,bands.at(-1),band)
   bands.push(band)
  }
  for(const j of [0,rows]){
   const face=Array.from({length:columns},(_,i)=>crust(i/columns,j/rows).slice(0,3))
   face.push(...bands.map(row=>row[j]),[-origin,-.021,0])
   const center=face.map(()=>[-origin,0,0])
   strip(0xc66341,j?center:face,j?face:center)
  }
  strip(0x5c2612,bands.at(-1),bands.at(-1).map(()=>[-origin,-.021,0]))
  for(let j=0;j<14;j++){
   const [x,y,z]=shape(.61+.33*sin(k*5+j*1.44),.5+.42*cos(k+j*8.7))
   speck(j%4?j%2?0x4b210d:0xe99037:0xffcf72,x,y+.0003,z,.0015+.0007*sin(j),k+j)
  }
  if(id===7){
   if(k%2)sprig(-.016,.026,.004,-.33+k*.22,.057)
   else leaf(-.013,.027,.003,.52-k*.31,0x739b2b)
  }else if(!patty){
   // Drizzle from one side rather than repeating a dollop on every wedge.
   if(k===1||k===2||k===4){
    if(berry||grape)for(const j of [-1,0,1]){
     const [x,y,z]=shape(.48+.16*cos(2*j+k),.5+.26*j)
     const col=grape?j===0?0x402048:0x742454:j===0?0x941635:0xc81239
     o(col,x,y+.009,z,.011,.01,.011)
     o(grape?0xd9a1bf:0xff9194,x-.004,y+.017,z+.002,.003,.0016,.0024)
    }
    else nuts(-.006,.032,0)
   }
   if(grape&&(k===0||k===5))sprig(-.018,.026,0,k?1.1:-.97,.061)
  }
  return true
 }
 function meat(){
  // Soft irregular cubes, with caramelized fat under the dark grill lines.
  // The surface wraps around the skewer, so the side stays browned too.
  const half=id===4||id===68?.033:.03
  const edge=(u,v)=>{
   const t=2*u-1,a=(2*v-1)*PI
   const corner=x=>Math.sign(x)*sqrt(abs(x))
   const r=Math.pow(max(0,1-t**6),.23)
   const y=.024*r*corner(cos(a)),z=.028*r*corner(sin(a))
   const ripple=r*(.0012*cos(7*t+3*a+k)+.0009*sin(4*t-5*a+k))
   return [t*half+ripple,y+ripple+.002*t*cos(k),z+.003*t*sin(k*4)]
  }
  skin(26,30,(u,v)=>{
   const [x,y,z]=edge(u,v),fat=v+.011*sin(121*x+k*3)+.015*cos(251*x)
   const l=.48+.25*cos(x*397+144*z)+.27*sin(y*661-z*150+x*226)
   const c=tone(k%2?0x8a260d:0x772410,0xea6720,l)
   const sear=abs(sin(154*x+68*z+.23*k))**7
   c.lerp(new T.Color(0x471707),max(sear*.94,abs(2*u-1)**10*.85))
   if(abs(fat-.34)<.045||abs(fat-.64)<.023)c.lerp(new T.Color(0xffb450),.28+.32*l)
   return [x,y,z,c]
  })
  for(let j=0;j<9;j++){
   const [x,y,z]=edge(.5+.42*sin(j*4+k),.49+.116*cos(j*8+k))
   speck(j%2?0x642615:0xffce79,x,y+.0008,z,.0012+.00063*sin(j*2),j)
  }
  o(0xffba66,-.007,.024,-.009,.006,.0015,.002).rotation.y=.55
 }
 // A split, toasted skin around the vegetables and a softer edge for the
 // potato cakes. Mottling is deterministic, so it stays still when lifted.
 function potato(x,z,r,mochi=false){
  skin(26,18,(u,v)=>{
   const a=-u*2*PI,t=PI*v
   const curve=n=>Math.sign(n)*abs(n)**.55
   const d=r*curve(sin(t))*(1+.04*cos(5*a+3*k)+.035*sin(3*a))
   const dx=d*cos(a),dz=d*sin(a)
   const heat=.53+.27*cos(182*dx+sin(210*dz+k)*1.4)+.21*sin(331*dz+211*dx)
   const y=mochi?.018*curve(cos(t))-.005:.024*curve(cos(t))
   const c=mochi?tone(0xf5a037,0xffeda4,.53+cos(t)*.3):tone(0x86331a,0xffc340,.68+cos(t))
   if(v<.36){
    const toast=mochi?heat**1.25:max(heat**3,abs(sin(dx*157-dz*55))**4)
    c.lerp(new T.Color(mochi?0x732408:0x67200c),toast)
   }
   return [x+dx,y+.001*heat,z+dz,c]
  })
  for(let j=0;j<6;j++){
   const a=j*4.2+k
   speck(j%2?0xffdc76:0xa35819,x+r*.48*cos(a),mochi?.013:.024,z+r*.51*sin(a),.0014,j)
  }
 }
 function tomato(){
  skin(18,12,(u,v)=>{
   const a=-2*PI*u,b=PI*v,t=sin(b)*(.029+.0015*cos(a*5+k))
   const c=tone(0x93100c,0xfa3a0c,.56+.33*cos(b)+.11*sin(a*5+k))
   if(v<.46&&abs(sin(2*a+k))>.92)c.lerp(new T.Color(0x571b0d),.72)
   return [t*cos(a),.026*cos(b),t*sin(a),c]
  })
  o(0xff9369,-.012,.023,.006,.006,.0015,.003).rotation.z=.47
  for(let j=0;j<5;j++){
   const a=j*2*PI/5+k
   o(j%2?0x405c17:0x69932c,.007*sin(a),.025,.007*cos(a),.003,.002,.012).rotation.set(.29,a,0,'YXZ')
  }
  rod(0x5a7a26,[0,.026,0],[.004,.033,-.004],.0028,.0016)
 }
 function corn(){
  const r=.027,kernel=new T.SphereGeometry(1,7,4)
  rod(0xd27c1c,[-.036,0,0],[.036,0,0],r,r,14)
  for(let j=0;j<5;j++)for(let l=0;l<9;l++){
   const a=(l-4)*.43
   const color=(3*j+7*l+k)%11===0?0xcd640e:(l+j)%3?0xffbd22:0xffdf61
   const seed=mesh(g,kernel,color,.0145*(j-2),r*cos(a),r*sin(a))
   seed.scale.set(.0076,.0068,.0067)
   seed.rotation.x=a
   if(color===0xcd640e)speck(0x893408,seed.position.x,.033*cos(a),.033*sin(a),.0034,a)
  }
 }
 function fillet(){
  skin(23,19,(u,v)=>{
   const a=(2*v-1)*PI,t=u*2-1,r=Math.pow(1-t**6,.3)
   const x=t*.032,z=r*sin(a)*.03
   const line=abs(cos(192*x+88*z))**10
   const y=r*.023*cos(a)-.0016*line+.002*t
   const c=z>.018?tone(0x42372b,0xc99453,.5+.43*cos(541*x+220*z)):
    tone(0xe08127,0xffedbd,.42+.27*sin(x*317+z*285)+.59*line)
   return [x,y,z,c]
  })
  if(id===92)sprig(-.004,.023,.001,k?-.69:.53)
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
   skin(16,14,(u,v)=>{
    const x=half*(2*u-1),w=2*v-1,z=prof(x,0)[2]*w
    const stripe=.5+.5*cos(162*(x+2*part*half)+sin(86*z))
    const roast=.5+.23*cos(314*x+109*z)+.27*sin(209*z+197*x)
    const c=tone(0xff9221,0xffde62,stripe)
    c.lerp(new T.Color(0x882b09),max(abs(w)**9,roast**6))
    return [x,.009+(.006+.003*stripe)*(1-w*w)*sin(PI*(part+u)/3),z,c]
   })
   if(id===64)sprig(-.003,.015,0,1-.23*k)
  }else if(id===4||id===68&&k%2===0)meat()
  else if(id===68)potato(0,0,.032)
  else if(id===92){
   if(k%2)tomato()
   else fillet()
  }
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
   rod(0xa43d1d,[0,0,-.025],[0,0,.025],.024,.024,16)
   skin(20,20,(u,v)=>{
    const a=-u*2*PI,z=(v-.5)*.05,d=.025+.001*sin(4*a+11*v+k)
    const l=.5+.29*sin(5*a+21*v)+.21*cos(3*a-17*v)
    const c=tone(0x75250c,0xf25e15,l)
    c.lerp(new T.Color(0xffbd73),abs(sin(2*PI*v+.8*cos(a)))**6*.82)
    return [d*cos(a),d*sin(a),z,c]
   })
   if(id===84)nuts(0,.026,0,8)
   else grillMarks(0,.024,0,.016,2)
  }else if(id===81||id===87){
   if(k%2)meat()
   else fillet()
   if(id===87)nuts(.004,.022,-.006)
  }else return false
  return true
 }
 if(id===90){
  potato(-.011,-.004,.026)
  cap(.015,.009,.009,.023,k%2?0x8a3c17:0xae5b24)
  for(const a of [-1,1])o(0xffce75,.015,.025,.009,.014,.0019,.0017).rotation.y=a*.66
 }else if(id===91){
  potato(0,0,.038,true)
 }else if(id===14){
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
