// Parts are built once for a reservation. Repeated kernels, mushrooms,
// knife strokes etc. share geometry, even if the player pauses or seeks.
function KitchenProps(w){
 const {rod,box,blob,quad,tri}=w,{sin,cos,PI}=Math
 const skin=[0xa95b28,0x589426,0xae673f,0xc27c40,0xb8c7bd,0xc63e37,0xe4ae59,0x72a83d,0x94ab47,0xc18a44,0xf63c40,0x59204a,0x539851,0x954328,0xd29a53,0xc88843,0x55244d,0xb68a64,0xb2c74b,0x528c2b,0xd82843,0x8bc949,0xf53920,0xfe7819,0xa6c73a,0xffcc2a,0xf99313,0x86411c,0xc7721b,0xa78860,0x89532f,0xf9e8be,0xb18b60,0x512113,0xe94024,0xdb2425,0xe2a652,0x35284d,0xb22138,0xbb353e,0xce581e,0xe5b16c]
 const nuts=[0,13,14,36,41],greens=[1,7,8,12,18,19,21,24]
 const fruit=[10,11,16,22,34,35,37,38,39,40]
 const small=id=>fruit.includes(id)||nuts.includes(id)||greens.includes(id)
 const inside=id=>({2:0xffdc85,4:0xffb49a,5:0xce5352,9:0xffe8a3,13:0xffc75a,17:0xfff5d7,20:0xfff9e4,25:0xffe183,26:0xffad23}[id]||skin[id])
 function oval(x,y,z,a,b,c,tint,n=12){
  const f=(u,v)=>[x+a*cos(u)*cos(v),y+b*sin(v),z+c*sin(u)*cos(v)]
  for(let j=0;j<6;j++)for(let k=0;k<n;k++){
   const u=k*2*PI/n,t=(k+1)*2*PI/n,v=PI*(j-3)/6,h=PI*(j-2)/6
   quad(f(u,v),f(u,h),f(t,h),f(t,v),tint,.88+.12*j/5)
  }
 }
 function leaf(x,y,z,l,width,a,c){
  const p=(u,v)=>[x+cos(a)*u*l-sin(a)*v*width,y+.036*u+.012*sin(u*7)+.016*v*v,z+sin(a)*u*l+cos(a)*v*width]
  for(let j=0;j<5;j++){
   const u=j/5,v=(j+1)/5
   for(const s of [-1,1])quad(p(u,0),p(v,0),p(v,s*sin(PI*v)),p(u,s*sin(PI*u)),c,1+j*.043+(s<0?.15:0))
  }
  rod(p(0,0),p(.85,0),.002,0xc3d977,.001,5)
 }
 // A trout lying on its side. The same cross sections locate the lateral
 // line, fins and gill covers on the surface even after turning the fish.
 function trout(cooked){
  const rings=[[-.162,.01,.014],[-.137,.015,.019],[-.105,.028,.039],[-.065,.043,.059],[-.014,.053,.072],[.036,.055,.077],[.082,.048,.068],[.112,.04,.053],[.14,.023,.031],[.163,.006,.01]]
  const flank=(i,t,lift=0)=>{
   const [x,y,z]=rings[i]
   return [x,.054+(y+lift)*cos(t),(z+lift)*sin(t)-.009*sin(i*.43)]
  }
  const fin=cooked?0x91512b:0x9f7650
  const palette=cooked?[0x6b4329,0xb4773b,0xe0a85b,0xf1d49a]:[0x324f4d,0x62877c,0xb7c5ad,0xf7eed2]
  for(let i=0;i<rings.length-1;i++)for(let j=0;j<24;j++){
   const a=PI*j/12,b=PI*(j+1)/12,d=sin((a+b)/2)
   const shade=d<-.7?0:d<-.23?1:d<.48?2:3
   const c=cooked&&i>1&&i<8&&sin(i*41+j*9)>.91?0x884125:palette[shade]
   quad(flank(i,a),flank(i+1,a),flank(i+1,b),flank(i,b),c,.96+.09*sin(i*2+j))
  }
  for(const s of [0,PI]){
   const turn=s?-1:1,at=(i,t,h=.0008)=>flank(i,s+t*turn,h)
   for(let i=1;i<6;i++)quad(at(i,-.11),at(i+1,-.11),at(i+1,.013),at(i,.013),cooked?0xad6134:0xd98b79)
   for(let i=2;i<=6;i++)for(let j=0;j<4;j++){
    const [x,y,z]=at(i,-1+j*.28+.09*cos(i*4+j))
    oval(x+.004*sin(i+j),y,z,.004,.0018,.0035,cooked?0x6c3719:0x283f39,5)
   }
   for(let j=-2;j<3;j++){
    const g=t=>{const p=at(6,t,.0018);p[0]+=.013*Math.abs(t);return p}
    rod(g(j*.34),g((j+1)*.34),.0019,cooked?0x743c22:0x45594f,.0016,5)
   }
   const y=.054+.038*turn
   oval(.116,y,-.018,.014,.005,.013,cooked?0xfbe6b1:0xffdb84)
   oval(.117,y+.004*turn,-.018,.009,.004,.009,cooked?0x96734c:0x182026)
   oval(.12,y+.008*turn,-.02,.0024,.001,.0024,0xfffcf3,6)
   rod([.163,.054+.005*turn,.003],[.141,.054+.017*turn,.019],.0018,0x65452d,.001,5)
   const shoulder=at(6,.48,.003),tip=at(4,.76,.008)
   tri(shoulder,tip,at(5,.33,.005),fin)
   rod(shoulder,tip,.0016,fin,.0006,5)
  }
  function fan(root,tip1,tip2){
   for(let j=0;j<7;j++){
    const edge=u=>tip1.map((x,k)=>x+(tip2[k]-x)*u/7)
    tri(root,edge(j),edge(j+1),fin,j%2?.84:1.13)
   }
  }
  for(const s of [-1,1]){
   fan([-.136,.054,.003*s],[-.223,.056,.078*s],[-.195,.05,0])
   tri([-.146,.053,.016*s],[-.223,.056,.078*s],[-.136,.054,.003*s],fin)
  }
  fan([.018,.054,-.073],[-.027,.052,-.116],[-.055,.053,-.054])
  fan([-.043,.052,.04],[-.091,.058,.074],[-.102,.054,.028])
 }
 // Rings of unequal radii bevel the edges of meat and root pieces.
 // The top is flat enough for fine fat seams without hovering stripes.
 function cutlet(rx,rz,h,profile,side,top,rim=side){
  const p=(j,r,y)=>{
   const a=j*PI/12,[x,z]=profile(a)
   return [rx*r*x,y*h,rz*r*z]
  }
  for(let j=0;j<24;j++){
   const a=(r,y)=>p(j,r,y),b=(r,y)=>p(j+1,r,y)
   const shade=.96+.064*cos(j*3)
   tri([0,0,0],a(.84,0),b(.84,0),rim)
   quad(a(.84,0),b(.84,0),b(1,.19),a(1,.19),rim,shade)
   quad(a(1,.19),b(1,.19),b(.98,.79),a(.98,.79),side,shade)
   quad(a(.98,.79),b(.98,.79),b(.83,1),a(.83,1),rim,shade)
   tri(a(.83,1),b(.83,1),[0,h,0],top,.98+.025*cos(j*5))
  }
 }
 const squared=x=>Math.sign(x)*Math.pow(Math.abs(x),.54)
 function beef(slice,cooked){
  const rx=slice?.061:.155,rz=slice?.044:.103,h=slice?.056:.077
  const profile=a=>slice?[squared(cos(a))+.084*sin(2*a),squared(sin(a))+.06*cos(3*a)]:
   [cos(a)+.07*sin(3*a),sin(a)*(.93+.19*cos(a))+.102*cos(2*a)]
  const fat=cooked?0xe3b579:0xffd8b5,edge=cooked?0x753713:0x9d2932
  cutlet(rx,rz,h,profile,cooked?0x99552e:0xb42c35,cooked?0xb46739:0xd14143,edge)
  const point=(x,z)=>[x*rx,h+.0007,z*rz]
  // A wide fat cap on one edge, and fine, branching intramuscular seams.
  for(let j=0;j<10;j++){
   const p=(k,r,y)=>{const [x,z]=profile((k+.9)*PI/12);return [x*r*rx,y*h,z*r*rz]}
   quad(p(j,.99,.8),p(j+1,.99,.8),p(j+1,.83,1.015),p(j,.83,1.015),fat,.85+.12*sin(j))
  }
  const seam=(x,z,u,v,r,c)=>rod(point(x,z),point(u,v),r,c,r*.65,5)
  if(cooked){
   for(let j=0;j<15;j++){
    const x=.66*cos(j*4.16),z=.5*sin(j*2.38)
    seam(x-.07,z-.024,x+.07,z+.025,slice?.0015:.0027,j%4?0x81401f:0xd9914e)
   }
  }else{
   for(let j=0;j<5;j++){
    const x=-.59+.285*j
    const z=.31+.145*sin(j)
    seam(x-.064,-.39,x+.016,-.1,slice?.0013:.0024,0xf4a288)
    seam(x+.016,-.1,x-.046,z*.33,slice?.0016:.003,fat)
    seam(x-.046,z*.33,x+.09,z,slice?.0012:.0025,0xf5a78d)
    if(j%2)seam(x+.016,-.1,x+.19,-.23,.0015,fat)
   }
  }
 }
 function fillet(cooked){
  const h=.049
  cutlet(.069,.045,h,a=>[squared(cos(a)),squared(sin(a))*(1+.14*cos(a))],cooked?0xe2ae74:0xe88461,cooked?0xffdbac:0xff9a73,cooked?0xc88749:0xffb98c)
  // Skin and V-shaped muscle bands distinguish a fillet from a steak.
  rod([-.054,.014,-.036],[.054,.014,-.045],.011,cooked?0x79522b:0x455d5d,.014,10)
  for(let j=-2;j<=2;j++){
   const x=.02*j
   for(const s of [-1,1])rod([x-.008,h,0],[x+.01,h,.028*s],.0019,cooked?0xffefcc:0xffdebd,.001,5)
  }
 }
 function corn(husk,cooked){
  rod([-.194,.068,0],[-.148,.068,0],.021,0xe1c98a,.03,12)
  rod([-.154,.068,0],[.149,.068,0],.052,0xffdb7b,.043,20)
  // Low bevels keep the rows close together and the ends of kernels round.
  const n=16,rows=16
  for(let k=0;k<n;k++)for(let j=0;j<rows;j++){
   const a=(j+.04*sin(k))*2*PI/rows,r=.065-.00055*k-.002*Math.max(0,k-12)
   const x=.0195*k-.146
   const p=(u,v,h)=>{
    const t=a+v*PI/rows
    return [x+u*.00985,.068+(r+h)*cos(t),(r+h)*sin(t)]
   }
   const c=cooked&&sin(j*16+k*1.9)>.76?0x9d4814:
    cooked?[0xffbc2b,0xd3871b,0xffda55,0xfcaa21][(j+3*k)%4]:
    [0xffcf28,0xffdb55,0xffd742,0xffeb88][(j+k*k)%4]
   const corner=(i,s,h)=>p(i===1||i===2?s:-s,i===2||i===3?s:-s,h)
   for(let i=0;i<4;i++){
    const q=(i+1)%4
    quad(corner(i,1,-.014),corner(q,1,-.014),corner(q,.93,.001),corner(i,.93,.001),c,.83)
    quad(corner(i,.93,.001),corner(q,.93,.001),corner(q,.67,.005),corner(i,.67,.005),c,.97)
   }
   quad(corner(0,.67,.005),corner(1,.67,.005),corner(2,.67,.005),corner(3,.67,.005),c,1.12)
  }
  if(!husk)return
  // Curled leaves pulled slightly apart to expose the first golden rows.
  for(let j=0;j<6;j++){
   const a=(j+.5)*PI/3,c=j%2?0x83aa36:0x6e9b32
   const p=(u,v)=>{
    const t=a+v*.59*(1-u**5)+.052*sin(7*u)
    const r=.076-.014*u+.024*u**5+.009*(1-Math.abs(v))
    return [-.161+(.35-.054*cos(a))*u,.068+r*cos(t),r*sin(t)]
   }
   for(let k=0;k<9;k++){
    const u=k/9,v=(k+1)/9
    for(const s of [-1,1])quad(p(u,0),p(v,0),p(v,s),p(u,s),c,1+u*.41+s*.1)
    rod(p(u,0),p(v,0),.0017,0xc6db75,.0012,5)
   }
  }
  for(let j=0;j<8;j++){
   const a=j*PI/4
   rod([.135,.068+.036*cos(a),.036*sin(a)],[.201+.01*cos(j),.085+.018*cos(a),.024*sin(a)],.0018,0xf3d796,.0007,5)
  }
 }
 function vegetableSlice(id,c,m,cooked){
  // Irregular cubes, with a lighter core left after peeling.
  if([2,9,17,26].includes(id)){
   cutlet(.053,.05,.062,a=>[squared(cos(a))+.07*sin(a),squared(sin(a))-.12*cos(a)],
    cooked?0xe2ad51:m,m,id===26?0x65702e:cooked?0xf0bf64:0xffdc99)
   return
  }
  const carrot=id===23,tomato=id===22
  const r=carrot?.043:.05
  rod([0,0,0],[0,.036,0],r,c,r,22)
  rod([0,.035,0],[0,.037,0],r*.89,carrot?0xff9e28:m,r*.89,22)
  if(carrot){
   rod([0,.037,0],[0,.038,0],r*.5,0xf77513,r*.47,15)
   for(let k=0;k<10;k++){
    const a=k*.628
    rod([.02*sin(a),.038,.02*cos(a)],[.033*sin(a),.038,.033*cos(a)],.001,0xffbd56,.0005,4)
   }
  }
  if(tomato)for(let j=0;j<3;j++){
   const a=j*PI*2/3,x=.024*cos(a),z=.024*sin(a)
   oval(x,.037,z,.017,.003,.017,0xff802d,10)
   for(let k=0;k<4;k++)oval(x+.009*cos(k*1.55),.04,z+.009*sin(k*1.55),.0035,.0016,.002,0xffed86,5)
  }
 }
 // Opened fish keeps its tail and two connected flanks for drying.
 function butterflied(cooked){
  const flesh=cooked?0xd89749:0xf1b090,edge=cooked?0x874122:0x485c63
  for(const s of [-1,1]){
   const rib=(j,u)=>{
    const f=j/14,a=sin(PI*f)**.57
    return [-.144+f*.28-.02*u*a,.012+a*(.02+.01*sin(PI*u)-.022*u),s*(.001+.089*u*a*(.68+.52*f))]
   }
   for(let j=0;j<14;j++){
    for(let n=0;n<5;n++){
     const u=n/5,v=(n+1)/5
     quad(rib(j,u),rib(j,v),rib(j+1,v),rib(j+1,u),n===0?cooked?0x934521:0xca6b56:flesh,.94+.095*cos(j*3))
    }
    const a=rib(j,1),b=rib(j+1,1)
    quad(a,b,[b[0],0,b[2]],[a[0],0,a[2]],edge)
    if(j>1&&j<13)for(let n=0;n<4;n++)rod(rib(j,n/5),rib(j,(n+1)/5),.0014,cooked?0xecc080:0xffdabb,.001,5)
   }
   tri([-.125,.016,0],[-.199,.016,.054*s],[-.18,.014,0],edge)
   oval(.126,.022,s*.024,.044,.021,.03,edge)
   oval(.14,.042,s*.024,.006,.004,.006,0x282022)
  }
  rod([-.145,.012,0],[.146,.014,0],.004,edge)
 }
 function food(id,form,cooked=false){
  const c=cooked?({1:0x548638,2:0x91461b,3:0x8e512e,7:0x508731,15:0xa76033,19:0x407d25,22:0xb52d18,24:0x94be32}[id]||skin[id]):skin[id]
  const m=inside(id)
  if(form==='paste'||form==='ball'){
   const patty=form==='ball',h=patty?.042:.025
   oval(0,h,0,.072,h,.061,m)
   for(let k=0;k<14;k++)blob(.05*cos(2.4*k),h*1.82,.035*sin(2.4*k),.009,.005,.007,k%3?m:c)
  }else if(id===4){
   if(form==='open')butterflied(cooked)
   else if(form==='slice')fillet(cooked)
   else trout(cooked)
  }else if(id===5){
   beef(form==='slice',cooked)
  }else if(form==='slice'){
   vegetableSlice(id,c,m,cooked)
  }else if(id===25){
   corn(form==='husk',cooked)
  }else if(id===6){
   rod([0,0,0],[0,.131,0],.082,0x90958e,.082,32)
   rod([0,.012,0],[0,.116,0],.083,0xd45728,.083,32)
   rod([0,.048,0],[0,.094,0],.084,0xf2ce89,.084,32)
   rod([0,.13,0],[0,.132,0],.076,0xb77940,.076,32)
   for(let j=0;j<9;j++)blob(.046*cos(j*2.4),.132,.046*sin(j*2.4),.021,.009,.02,0xecaa77)
  }else if(id===3||id===15||id>=27&&id<=33){
   const n=id===31?11:id===32?5:[29,30,33].includes(id)?4:1
   for(let j=0;j<n;j++){
    const x=n>1?.039*cos(2.4*j):0,z=n>1?.039*sin(2.4*j):0
    const h=(id===31?.135:.078)+.014*sin(j*5),r=n===1?.075:id===31?.015:.036
    rod([x*.6,0,z*.6],[x,h,z],r*.4,0xf7e4bc,r*.24,10)
    oval(x,h,z,r,.45*r,r,c)
    oval(x,h-.22*r,z,r*.89,.17*r,r*.89,cooked?0xc69865:0xf9daa5)
    if(n===1){
     for(let i=0;i<20;i++){
      const a=i*PI/10
      const g=(u,v)=>[x+r*u*cos(a),h-v*r,z+r*u*sin(a)]
      rod(g(.26,.41),g(.86,.24),.0017,cooked?0x945829:0xce9a68,.0008,4)
     }
     // Irregular pale flecks, following the cap instead of a dotted ring.
     for(let i=0;i<15;i++){
      const a=i*2.4,u=.17+.53*(i%5)/5
      oval(x+u*r*cos(a),h+.44*r*Math.sqrt(1-u*u),z+u*r*sin(a),.004,.002,.003,cooked?0xc48249:0xf5c893,5)
     }
    }
   }
  }else if(greens.includes(id)){
   if(id===24){
    oval(0,.023,0,.09,.024,.035,c)
    for(let k=-1;k<=1;k++)oval(k*.048,.033,0,.027,.019,.029,0x94b62b)
   }else if(id===7){
    const p=j=>[.036*cos(j*.41)*(1-j*.03),.017,.022+.036*sin(j*.41)*(1-j*.03)]
    rod([-.079,.012,-.043],p(0),.009,c,.01,8)
    for(let j=0;j<23;j++)rod(p(j),p(j+1),.01-j*.0002,j%2?c:0x7fa846,.01-(j+1)*.0002,7)
   }else for(let j=0;j<7;j++)leaf(0,.004*j,0,.101,.042,j*2.4,c)
  }else if(fruit.includes(id)){
   const r=id===22?.054:.038
   oval(0,r,0,r,r,r,c)
   if([10,11,34].includes(id))for(let j=0;j<16;j++)blob(.03*cos(j*2.4),r+.018*sin(j*1.2),.03*sin(j*2.4),.011,.014,.013,j%4?c:0xffaf69)
   if([10,22,34].includes(id)&&!cooked)for(let j=0;j<5;j++){
    const p=(t,v)=>[.031*t*cos(j*1.257+v),r*(2.03-.17*t*t),.031*t*sin(j*1.257+v)]
    quad(p(0,0),p(.44,-.55),p(1,0),p(.44,.55),0x4a7d21)
   }
  }else if(nuts.includes(id)){
   oval(0,.032,0,.046,.034,.036,c)
   if(id===13)rod([0,.047,0],[.009,.084,0],.028,c,.002)
   else for(let j=-1;j<=1;j++)oval(.022*j,.051,0,.016,.013,.029,id===14?0xe5b76e:0xca8948)
  }else if(id===26){
   for(let j=0;j<10;j++)oval(.067*sin(j*.628),.078,.067*cos(j*.628),.075,.075,.073,0x54651b)
   rod([0,.137,0],[.01,.177,0],.027,0x9d8b46,.015)
  }else if(id===23){
   rod([-.152,.049,0],[.095,.049,0],.008,c,.052,18)
   rod([.095,.049,0],[.125,.049,0],.052,c,.039,18)
   for(let j=0;j<8;j++){
    const x=-.107+.026*j,r=.017+j*.0046
    rod([x,.049,0],[x+.002,.049,0],r,0xe36413,r+.001,16)
   }
   if(form!=='peeled')for(let j=0;j<4;j++)leaf(.12,.047,0,.056,.012,j*.73-.8,0x75a530)
  }else if(id===9){
   const peeled=form==='peeled'
   for(let j=0;j<6;j++){
    const x=.109-j*.042,r=.068-j*.009
    rod([x,.067,0],[x-.047,.067,0],r,peeled?m:j%2?0xc58b40:0xa96e2d,r-.013,16)
    if(!peeled)tri([x,.067+r,0],[x,.065,.9*r],[x-.09,.07+.65*r,.33*r],0xdea75c)
   }
   rod([.109,.067,0],[.111,.067,0],.06,m,.06,16)
  }else{
   oval(0,.069,0,id===20?.07:.135,.069,.078,form==='peeled'?m:c)
   if(id===20)for(let j=0;j<5;j++)leaf(0,.12,0,.09,.02,j*1.26,0x70a633)
   else if(form!=='peeled')for(let j=-4;j<5;j++)blob(j*.023,.139-.002*j*j,.018*sin(j),.004,.003,.004,0x813f22)
  }
 }
 function utensil(key){
  const iron=0x303439,steel=0xc3cbcf,wood=0x92532b
  function disk(y,r,h,c,t=r){rod([0,y,0],[0,y+h,0],r,c,t,32)}
  function ring(y,r,c,g=.009){
   const p=j=>[r*sin(j*PI/16),y,r*cos(j*PI/16)]
   for(let j=0;j<32;j++)rod(p(j),p(j+1),g,c,g,6)
  }
  if(key==='board'){
   box(0,-.027,0,.68,.05,.42,wood)
   for(let j=-5;j<=5;j++)box(j*.061,-.005,0,.0607,.01,.418,[0xd89045,0xebaa62,0xe5a253][Math.abs(j)%3])
   for(let j=0;j<36;j++)box(.28*sin(j*5.1),.0002,.119*cos(j*1.4),.0015,.0004,.05+.055*Math.abs(cos(j)),0xb6763a,.13*sin(j))
   for(const s of [-1,1])box(s*.31,-.032,0,.025,.046,.429,0x694226)
  }else if(key==='rack'){
   for(const j of [-1,1]){
    for(const k of [-1,1])rod([.264*j,-.51,.222*k],[.264*j,-.02,.178*k],.017,iron)
    box(j*.264,-.018,0,.032,.025,.43,iron)
   }
   for(let j=-7;j<=7;j++)box(0,-.006,.029*j,.58,.012,.009,0x525252)
  }else if(['bowl','pot','pan','steam','plate','mortar'].includes(key)){
   const flat=key==='plate',bowl=key==='bowl',pot=key==='pot',steam=key==='steam',mortar=key==='mortar'
   const r=flat?.196:bowl?.188:mortar?.157:.25,h=flat?.028:pot?.19:steam?.115:bowl||mortar?.105:.051
   const c=flat?0xe6e3c9:bowl?0x8b4925:steam?0xd19455:mortar?0x70615a:iron
   const base=r*(bowl||flat?.6:.86)
   disk(.001,base,.009,c)
   const p=(j,rad,y)=>[sin(j*PI/16)*rad,y,cos(j*PI/16)*rad]
   for(let j=0;j<32;j++){
    quad(p(j,base,0),p(j+1,base,0),p(j+1,r,h),p(j,r,h),c)
    quad(p(j,r,h),p(j+1,r,h),p(j+1,base,.01),p(j,base,.01),c,1.15)
   }
   ring(h,r,flat?0x31555b:pot?steel:steam?wood:c)
   if(steam){
    ring(.042,r*.922,wood,.005)
    for(let j=-8;j<=8;j++)box(j*.024,.014,0,.019,.01,2*Math.sqrt(.044-(j*.024)**2),0xf9c98a)
   }
   if(pot)for(const j of [-1,1]){
    for(const k of [-1,1])rod([j*.237,.142,.054*k],[j*.326,.168,.054*k],.013,steel)
    box(.325*j,.168,0,.037,.037,.136,wood)
   }
   if(key==='pan')rod([0,.037,-.22],[0,.083,-.489],.026,wood,.032)
  }else if(key==='lid'){
   disk(0,.263,.06,0x576069,.125)
   ring(.002,.262,steel)
   disk(.06,.023,.029,iron);disk(.086,.05,.023,wood)
  }else if(key==='knife'){
   // Turned walnut scales, two brass pins and a honed bevel.
   const grip=[[-.082,.013],[-.076,.019],[-.062,.018],[-.025,.016],[.017,.017],[.061,.015],[.072,.017],[.083,.017]]
   for(let j=1;j<grip.length;j++){
    const [a,u]=grip[j-1],[b,v]=grip[j]
    rod([0,0,a],[0,0,b],u,j===7?steel:0x66361c,v,22)
   }
   for(const z of [-.059,.052])rod([-.018,0,z],[.018,0,z],.003,0xf3d298,.003,12)
   for(const s of [-1,1])for(let i=0;i<22;i++){
    const p=(k,t)=>{
     const u=k/22
     return [s*(.0005+.0036*(1-t)),.013-.004*u-t*(.076-.076*u**4),.081+.26*u]
    }
    for(const [a,b,c] of [[0,.18,0xd2dfe4],[.18,.9,0xabbcc7],[.9,1,0xeef8ff]])
     quad(p(i,a),p(i+1,a),p(i+1,b),p(i,b),c,.92+.08*cos(i*.4))
    quad(p(i,0),p(i+1,0),[0,.013-.004*(i+1)/22,.081+.26*(i+1)/22],[0,.013-.004*i/22,.081+.26*i/22],steel)
   }
  }else if(key==='pestle'){
   rod([0,-.18,0],[0,.1,0],.04,wood,.019)
   oval(0,-.18,0,.041,.024,.041,0x754428)
  }else if(key==='cup'||key==='salt'){
   const salt=key==='salt',r=salt?.025:.057,x=salt?0:.106
   rod([x,-.06,0],[x,.059,0],r,salt?wood:0xe3e5de,r,40)
   rod([x,.059,0],[x,.066,0],r*1.03,steel,r*1.03,40)
   rod([x,.066,0],[x,.067,0],r*.89,salt?iron:0x77361d,r*.89,40)
   if(!salt){
    rod([0,-.045,0],[0,.045,0],.013,0x24423d,.013,18)
    for(const j of [-1,1])rod([0,j*.04,0],[.054,j*.042,0],.009,0x24423d,.009,14)
   }
  }else if(key==='tongs'||key==='spatula'||key==='ladle'){
   const n=key==='tongs'?2:1
   for(let j=0;j<n;j++){
    const x=n===1?0:(j-.5)*.098
    rod([0,.042,-.105],[x,-.135,.324],.008,steel,.007,18)
    rod([0,.039,-.098],[x*.25,-.027,.067],.017,wood,.014,22)
    rod([x*.22,-.023,.058],[x*.25,-.027,.067],.0145,0xe4b574,.0145,18)
    if(n===2)oval(x,-.143,.345,.009,.031,.048,iron)
    else if(key==='ladle')oval(0,-.146,.337,.056,.026,.06,wood)
    else box(0,-.144,.355,.105,.007,.112,steel)
   }
  }else if(key==='grater'){
   box(0,.008,0,.22,.016,.31,steel)
   for(let j=-4;j<=4;j++)for(let i=-3;i<=3;i++)box(i*.026,.02,j*.028,.012,.007,.009,iron)
  }
 }
 return {food,utensil,small,skin,inside,oval,leaf}
}
