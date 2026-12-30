// The broth stays visible beneath the ingredients, down to the last spoonful.
const CampBroth={
 3:0xd6b378,5:0xebbe6c,6:0xaf5928,10:0xb94520,11:0xce8245,
 17:0x861f50,18:0xc7b955,22:0x501939,23:0xb78a4e,24:0xad9849,25:0xe5c664,
 29:0x7c9339,33:0x873019,38:0xe6a52e,39:0xcb351a,40:0xffd457,42:0x99451a,
 46:0xcba06a,48:0x714020,49:0xc82447,50:0xe73b52,53:0x452147,54:0x9e1534,
 57:0xff795b,58:0xed710e,63:0xac6735,73:0xd7aa55,74:0x87a746,75:0xc19c64,
 77:0xb61f0f,80:0xff9727,85:0xf0cc89,86:0x9b2217,88:0x692311
}

function CampBowlBites(api){
 const {id,k,g,box,mesh,T,herb}=api
 if(!Object.hasOwn(CampBroth,id))return false
 const {sin,cos,PI}=Math,tau=2*PI
 // Dimensions below are millimetres. Each primitive is indexed and belongs
 // directly to this portion, so the existing per-bite batcher can merge it.
 let sphere,disk,cut
 function part(geometry,color,x,y,z,w,h,d,a=0){
  const m=mesh(g,geometry,color,x*.001,y*.001,z*.001)
  m.scale.set(w*.001,h*.001,d*.001);m.rotation.y=a
  return m
 }
 const bulge=(...p)=>part(sphere??=new T.SphereGeometry(1,8,5),...p)
 const chunk=(...p)=>part(cut??=new T.CylinderGeometry(.9,1,1,6),...p)
 const drop=(c,x,y,z,r,b=r,a=0)=>part(disk??=new T.CircleGeometry(1,10).rotateX(-PI/2),c,x,y,z,r,1,b,a)
 function strip(c,x,y,z,w,h,d,a=0){
  const m=box(g,c,x*.001,y*.001,z*.001,w*.001,h*.001,d*.001)
  m.rotation.y=a
  return m
 }
 // A tapered arc on the liquid, also used at smaller scale for fiddleheads.
 function curl(c,x,y,z,start,sweep,r0,r1,width){
  const points=[],indices=[],steps=Math.ceil(sweep*4)+3
  for(let i=0;i<=steps;i++){
   const t=i/steps,a=start+t*sweep,r=r0+(r1-r0)*t,w=width*(.06+.94*sin(PI*t))
   for(const radius of [r-w,r+w])points.push(.001*(x+radius*cos(a)),.001*y,.001*(z+radius*sin(a)))
   const j=2*i
   if(i)indices.push(j-2,j,j-1,j-1,j,j+1)
  }
  const shape=new T.BufferGeometry()
  shape.setAttribute('position',new T.Float32BufferAttribute(points,3))
  shape.setIndex(indices);shape.computeVertexNormals()
  mesh(g,shape,c)
 }

 if(k===-1){
  if([50,54,57].includes(id)){
   // Leave the middle clear. These marks follow the tilting drink surface.
   const foam=id===50?0xffb1a3:id===54?0xf36583:0xffd294,phase=id*.69
   curl(0xffe1cb,0,1,0,phase,.97,78,77,2.4)
   curl(foam,0,1,0,phase+.22,.47,68,69,1.2)
   for(let j=0;j<11;j++){
    const a=phase+2.45+.125*j,d=70+9*cos(j*4),r=3+1.7*sin(j*7+id)
    const x=d*cos(a),z=d*sin(a)
    drop(foam,x,1,z,r)
    drop(CampBroth[id],x,1.15,z,r*.65)
    drop(0xffefde,x-r*.35,1.3,z-r*.53,r*.33)
   }
   return true
  }
  const preserve=[17,22,49,53].includes(id),puree=[58,63,77,80].includes(id)
  const creamy=[3,40,46,85].includes(id),stew=[6,10,11,33,39,86,88].includes(id)
  const greens=[3,18,24,25,29,39,40,73,74,77,85,88].includes(id)
  const pale=preserve?0xff9cb6:stew?0xff9b47:creamy?0xfff1c7:0xffdf83
  const phase=id*2.4
  if(puree||creamy){
   const cream=id===63?0xf7bb72:id===58?0xffc345:id===77?0xfd9743:0xfff0cc
   curl(cream,0,1,0,phase,2.2*tau,5,80,puree?5.8:3.6)
   curl(puree?0xb84917:0xb88937,0,1,0,phase+2,1.45*tau,8,58,1.5)
  }else if(preserve||stew){
   for(let j=0;j<3;j++)curl(pale,0,1,0,phase+2.2*j,1.35,75-j*13,84-j*13,stew?3:1.7)
  }else{
   curl(0xffedbb,0,1,0,phase,1.42,82,84,1.2)
  }
  for(let j=0;j<18;j++){
   const a=phase+2.4*j,d=84*Math.sqrt((j+.5)/18),x=d*cos(a),z=d*sin(a)
   if(greens&&j%3===1)strip(j%2?0x437220:0x88ad38,x,1.4,z,5,.65,11,a)
   else if(id===63)strip(j%2?0xedbd76:0x763c26,x,1.4,z,3,.7,6,a)
   else{
    const r=(stew?4:2.6)+1.1*cos(4*j)
    drop(j%3?pale:preserve?0xe4537f:0xe89320,x,1.2,z,r,stew?r*.7:r,a)
   }
  }
  return true
 }

 // Alternate large pieces and smaller ingredients instead of repeating the
 // same spoonful around the bowl. The front three are eaten first.
 const portions={
  3:'cap herb mushroom cap herb mushroom',
  5:'fish potato fish potato fish potato',
  6:'beef potato cap beef mushroom potato',
  10:'canned potato canned potato canned potato',
  11:'canned flakes canned flakes canned flakes',
  17:'mulberry nut mulberry nut mulberry nut',
  18:'fish mizu fish mizu fish mizu',
  22:'grape jam grape jam grape jam',
  23:'yam cap yam mushroom yam cap',
  24:'butterbur potato butterbur potato butterbur potato',
  25:'bamboo fern bamboo fern bamboo fern',
  29:'greens cap greens mushroom greens cap',
  33:'beef carrot beef carrot beef carrot',
  38:'pumpkin potato carrot pumpkin potato carrot',
  39:'tomato fish herb tomato fish fish',
  40:'beans corn beans corn beans corn',
  42:'nameko nameko nameko nameko nameko nameko',
  46:'shimeji potato shimeji potato shimeji potato',
  48:'cap oyster maitake cap maitake oyster',
  49:'raspberry jam raspberry jam raspberry jam',
  53:'crowberry jam crowberry jam crowberry jam',
  58:'paste paste paste paste paste paste',
  63:'nut paste nut paste nut paste',
  73:'herb cap mushroom herb mushroom cap',
  74:'greens fish greens fish greens fish',
  75:'fishball fishball fishball fishball fishball fishball',
  77:'tomato puree herb puree tomato puree',
  80:'puree cream puree cream puree cream',
  85:'herb fish potato herb potato fish',
  86:'tomato fish cap tomato fish mushroom',
  88:'beef cap potato herb beef mushroom'
 }
 const kind=portions[id]?.split(' ')[k]
 if(!kind)return false
 const a=.4*k,cream=0xffedc6,gold=0xf6b03b
 switch(kind){
  case 'cap':
   bulge(cream,-9,-5,3,9,17,9).rotation.z=-.45
   bulge(0xe1ac68,0,1,0,29,6,25)
   bulge(0x8d4220,0,7,0,30,14,26)
   for(const t of [-.85,.85])bulge(cream,0,20,0,18,1.8,2.5,t)
   break
  case 'mushroom':case 'shimeji':case 'nameko':{
   const slim=kind==='shimeji',glossy=kind==='nameko'
   const count=slim?4:glossy?3:2
   for(let j=0;j<count;j++){
    const t=tau*j/count+a,x=16*cos(t),z=16*sin(t),y=(glossy?6:12)+4*cos(5*t)
    const r=slim?10:glossy?12:16
    bulge(cream,x*.8,0,z*.8,6,y+4,6).rotation.z=-x*.021
    bulge(slim?0xa27552:glossy?0xce5913:0x95512f,x,y,z,r,r*.77,r)
    bulge(glossy?0xffce70:0xc89151,x-2,y+r*.7,z,4,1,2,t)
   }
   break
  }
  case 'oyster':case 'maitake':{
   const fan=kind==='oyster',n=fan?3:7
   for(let j=0;j<n;j++){
    const t=j*2.4,x=14*cos(t),z=14*sin(t),y=3+j*(fan?5:2)
    bulge(fan?0xcca888:0x77482e,x,y,z,19,5,fan?12:8,-t).rotation.z=.27
    bulge(cream,x*.65,y+4,z*.65,10,1,1.5,-t)
   }
   break
  }
  case 'fish':case 'flakes':
   bulge(0x77776d,0,0,-14,29,12,10)
   for(let j=-2;j<=2;j++){
    bulge(kind==='fish'?0xffefc8:0xe9ac78,j*11,4+2*cos(j),2,9,11,21,.29)
   }
   break
  case 'beef':case 'canned':{
   const meat=kind==='beef'
   for(const j of [-1,1]){
    const x=13*j,z=6*j
    chunk(meat?0x81351e:0xc46844,x,4,z,16,23,18,a+j).rotation.x=.17*j
    bulge(meat?0xdb793f:0xf59e6f,x,15,z,13,3,13)
    strip(meat?0x9e411a:cream,x,18,z,18,1.2,3,j*.35)
   }
   break
  }
  case 'yam':case 'fishball':
   bulge(kind==='yam'?0xffe7bb:0xe4c099,0,4,0,27,21,25)
   for(let j=0;j<6;j++){
    const t=a+j*2.4,d=j*3
    bulge(kind==='yam'?0xd0ad7c:0x82614d,d*cos(t),24-d*d*.017,d*sin(t),2.5,1.4,1.6,t)
   }
   break
  case 'potato':case 'pumpkin':
   if(kind==='pumpkin')chunk(0x356328,0,2,-4,27,19,26,a)
   chunk(kind==='pumpkin'?0xff9014:0xffd277,0,6,2,27,23,25,a).rotation.x=.22
   bulge(kind==='pumpkin'?0xffb435:0xffe199,0,17,3,20,3,15,a)
   break
  case 'carrot':
   chunk(0xc54811,0,3,0,26,18,26)
   drop(0xff841a,0,12.3,0,20)
   drop(0xfcb22e,0,12.6,0,11)
   break
  case 'tomato':
   bulge(id===77?0x7b2615:0xd2200d,0,2,0,28,14,26)
   bulge(0xfd5223,0,11,0,23,7,21)
   for(let j=0;j<6;j++){
    const t=j*PI/3
    bulge(0xffcc6b,13*cos(t),17,12*sin(t),4,1.2,2,-t)
   }
   if(id===77)for(const x of [-8,9])strip(0x7b2412,x,18,0,3,1.5,25,.25)
   break
  case 'bamboo':
   for(let j=0;j<4;j++){
    const z=j*11-15,r=25-j*5
    bulge(j%2?0xffe399:cream,0,5+j*2,z,r,8,11)
   }
   break
  case 'fern':
   bulge(0x44701c,-16,4,10,6,6,20,-.38)
   bulge(0x597420,4,5,-5,20,6,20)
   curl(0xb3dd50,4,11.5,-5,.37,2*tau,3,19,3.4)
   break
  case 'beans':case 'corn':
   for(let j=0;j<6;j++){
    const t=j*2.4,d=j?19:0
    bulge(kind==='beans'?0x89c32a:j%2?0xffe369:gold,d*cos(t),j?4:9,d*sin(t),kind==='beans'?13:10,8,8,t)
   }
   break
  case 'mizu':case 'greens':case 'herb':case 'butterbur':
   if(kind==='mizu'||kind==='greens')for(let j=-1;j<=1;j++)
    strip(kind==='mizu'?0x90b44a:0xd7e670,j*11,4,0,8,9,48,j*.15)
   if(kind==='butterbur')bulge(0xd9e653,0,9,0,15,13,15)
   for(let j=0;j<(kind==='butterbur'?6:3);j++){
    const t=2.4*j+a,d=kind==='butterbur'?17:9
    bulge(kind==='mizu'?0x7d9e31:j%2?0x44761b:0x739c25,d*cos(t),10+j,d*sin(t),17,6,9,-t).rotation.z=-.44
   }
   if(kind==='herb')herb(g,0,.018,0,a)
   break
  case 'mulberry':case 'raspberry':
   for(let j=0;j<13;j++){
    const t=2.4*j,d=5*Math.sqrt(j)
    bulge(kind==='mulberry'?j%2?0x46203d:0x781841:j%2?0xff5530:0xb80e25,d*cos(t),15-j*.9,d*sin(t),8,8,8)
   }
   break
  case 'crowberry':case 'grape':
   for(let j=0;j<3;j++){
    const t=j*tau/3+a,x=16*cos(t),z=16*sin(t)
    bulge(kind==='grape'?0x772658:0x2d2042,x,4,z,15,14,15)
    drop(0x160e21,x,18,z,4)
    drop(0xd492bb,x-5,17,z+4,2.8)
   }
   break
  case 'nut':
   for(let j=0;j<3;j++){
    const t=j*tau/3+a,x=16*cos(t),z=16*sin(t)
    bulge(0x93451d,x,4,z,16,10,10,t)
    bulge(0xf8c47b,x,9,z,14,7,8,t)
    bulge(0x9c531f,x,15,z,10,1.4,1.4,t)
   }
   break
  case 'jam':case 'paste':case 'puree':case 'cream':{
   const accent={22:0xb44d7b,49:0xff6960,53:0x965786,58:0xffbe37,63:0xe7a253,77:0xec581a,80:0xffc64e}
   bulge(kind==='cream'?0xffce6c:CampBroth[id],0,1,0,29,11,24)
   bulge(kind==='cream'?cream:accent[id],0,11,0,19,2,4,a)
   break
  }
  default:return false
 }
 return true
}
