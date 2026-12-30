// The broth stays visible beneath the ingredients, down to the last spoonful.
const CampBroth={
 3:0xddac67,5:0xf0b552,6:0x963c1a,10:0xb94520,11:0xce8245,
 17:0x861f50,18:0xc7b955,22:0x501939,23:0xb78a4e,24:0xad9849,25:0xe5c664,
 29:0x8da438,33:0xa53612,38:0xe09420,39:0xcb351a,40:0xffcd3c,42:0x99451a,
 46:0xd49d53,48:0x854017,49:0xc82447,50:0xe73b52,53:0x452147,54:0x9e1534,
 57:0xff795b,58:0xed710e,63:0xac6735,73:0xd7aa55,74:0x87a746,75:0xc19c64,
 77:0xb61f0f,80:0xf48c13,85:0xf0cc89,86:0x9b2217,88:0x812609,
 94:0xbf6521,95:0xffc32a,96:0xe2b178,97:0xbe2910
}

function CampBowlBites(api){
 const {id,k,g,box,mesh,T}=api
 if(!Object.hasOwn(CampBroth,id))return false
 const {sin,cos,PI}=Math,tau=2*PI
 // Dimensions below are millimetres. Each primitive is indexed and belongs
 // directly to this portion, so the existing per-bite batcher can merge it.
 let sphere,disk,cut,small,fleck
 function part(geometry,color,x,y,z,w,h,d,a=0){
  const m=mesh(g,geometry,color,x*.001,y*.001,z*.001)
  m.scale.set(w*.001,h*.001,d*.001);m.rotation.y=a
  return m
 }
 function bulge(c,x,y,z,w,h,d,a){
  // Reserve the smoothest profile for larger pieces near the camera.
  const shape=Math.min(w,h,d)<3?(fleck??=new T.SphereGeometry(1,6,3)):
   Math.max(w,h,d)<13?(small??=new T.SphereGeometry(1,6,4)):(sphere??=new T.SphereGeometry(1,9,5))
  return part(shape,c,x,y,z,w,h,d,a)
 }
 const chunk=(...p)=>part(cut??=new T.CylinderGeometry(.9,1,1,6),...p)
 const drop=(c,x,y,z,r,b=r,a=0)=>part(disk??=new T.CircleGeometry(1,10).rotateX(-PI/2),c,x,y,z,r,1,b,a)
 function strip(c,x,y,z,w,h,d,a=0){
  const m=box(g,c,x*.001,y*.001,z*.001,w*.001,h*.001,d*.001)
  m.rotation.y=a
  return m
 }
 // Split a folded leaf along its midrib. A few pairs of leaves make a
 // tufty sprig which follows the spoon, including the vein and stalk.
 function sprig(x,y,z,turn,size=1){
  for(let j=0;j<3;j++){
   const angle=turn+j*2.29,length=size*(30-j*4),w=length*.33
   const c=cos(angle),s=sin(angle)
   const step=(u,h,v)=>[x+u*c-v*s,y+h*size,z+u*s+v*c]
   const vein=step(.51*length,10,0),tip=step(length,5,0)
   for(const sign of [-1,1]){
    const pos=[step(0,0,0),vein,tip,step(length*.3,4,w*sign),step(length*.73,4,w*.82*sign)]
    const geom=new T.BufferGeometry()
    geom.setAttribute('position',new T.Float32BufferAttribute(pos.flat().map(v=>v*.001),3))
    geom.setIndex(sign<0?[0,1,3,3,1,4,4,1,2]:[0,3,1,3,4,1,4,2,1])
    geom.computeVertexNormals()
    mesh(g,geom,sign<0?0x488519:0x78b329)
   }
   bulge(0xbbdc57,...vein,7*size,1.1,1.1,-angle)
  }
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
  const creamy=[3,40,46,85,95,96].includes(id),stew=[6,10,11,33,39,86,88,94,97].includes(id)
  const greens=[3,18,24,25,29,39,73,74,77,85,88,94,96,97].includes(id)
  const pale=preserve?0xff9cb6:stew?0xff9b47:creamy?0xfff1c7:0xffdf83
  const phase=id*2.4
  if(puree||creamy){
   const cream=id===63?0xf7bb72:id===58?0xffc345:id===77?0xfd9743:0xfff0cc
   curl(cream,-6,1,2,phase,1.55*tau,16,83,puree?6.8:4.6)
   curl(puree?0xb84917:0xb88937,-4,.85,3,phase+1,1.29*tau,13,72,1.4)
  }else if(preserve||stew){
   for(let j=0;j<3;j++)curl(pale,0,1,0,phase+2.2*j,1.35,75-j*13,84-j*13,stew?3:1.7)
  }else{
   curl(0xffedbb,0,1,0,phase,1.42,82,84,1.2)
  }
  for(let j=0;j<21;j++){
   const a=phase+2.4*j,d=85*Math.sqrt((j+.5)/21),x=d*cos(a),z=d*sin(a)
   if(greens&&j%3===1){
    // Slivers of torn leaf around the edge, not a second helping.
    drop(j%2?0x3b7916:0x6ba42b,x,1.4,z,7,2.7,a)
    drop(0x9dcc3e,x-3,1.6,z+4,3.2,1.6,a+.87)
   }
   else if(id===63)strip(j%2?0xedbd76:0x763c26,x,1.4,z,3,.7,6,a)
   else{
    const r=(stew?4:2.6)+1.5*cos(4*j)
    drop(j%3?pale:preserve?0xe4537f:0xe89320,x,1.2,z,r,stew?r*.7:r,a)
    if(j%3===0){
     drop(0xffefba,x-r*.35,1.5,z-r*.31,r*.36)
     drop(pale,x+r+3,1.3,z-2,1.6)
    }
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
  80:'puree pumpkin cream puree carrot cream',
  85:'herb fish potato herb potato fish',
  86:'tomato fish cap tomato fish mushroom',
  88:'beef cap potato herb beef mushroom',
  94:'flakes canned herb canned flakes herb',
  95:'corn potato corn cream corn corn',
  96:'cap potato mushroom herb potato cap',
  97:'fish tomato flakes fish herb fish'
 }
 const kind=portions[id]?.split(' ')[k]
 if(!kind)return false
 const a=.41*k+id*.12,cream=0xffedc6,gold=0xffad18
 // The stock laps against each cut edge. Rounded shoulders catch a fine
 // highlight; the lower, squarer cut can still be seen on the spoon.
 function dice(c,x,y,z,w,h,d,turn){
  const shape=new T.LatheGeometry([[0,-1],[.9,-1],[1,-.6],[.97,.66],[.84,.94],[.59,1],[0,1]]
   .map(p=>new T.Vector2(...p)),8)
  const pos=shape.attributes.position,edge=l=>Math.sign(l)*Math.pow(Math.abs(l),.62)
  for(let i=0;i<pos.count;i++){
   const u=pos.getX(i),v=pos.getZ(i)
   pos.setXYZ(i,edge(u)+.07*v,pos.getY(i)+.09*u+.08*v,edge(v)+.06*u*v)
  }
  shape.computeVertexNormals()
  return part(shape,c,x,y,z,w,h,d,turn)
 }
 switch(kind){
  case 'cap':{
   bulge(cream,-9,-5,3,10,19,10).rotation.z=-.45
   bulge(0xf7ca80,0,1,0,34,8,32)
   const cap=new T.LatheGeometry([[0,-.2],[.91,-.2],[1,0],[.94,.37],[.7,.78],[.37,.96],[0,1]]
    .map(p=>new T.Vector2(...p)),14)
   part(cap,0x99431a,0,5,0,36,22,33,a)
   // A six-point cut follows the crown rather than floating above it.
   for(let j=0;j<6;j++){
    const t=PI*j/3+a
    bulge(cream,10*cos(t),25.6,10*sin(t),13,1.7,3.3,-t).rotation.z=-.24
   }
   bulge(0xd58237,-19,20,11,6,1.8,3,a)
   break
  }
  case 'mushroom':case 'shimeji':case 'nameko':{
   const slim=kind==='shimeji',glossy=kind==='nameko'
   const count=slim?4:glossy?3:2
   for(let j=0;j<count;j++){
    const t=tau*j/count+a,x=17*cos(t),z=17*sin(t),y=(glossy?5:12)+5*cos(5*t)
    const r=(slim?13:glossy?15:20)+2*cos(j*2.4)
    bulge(cream,x*.8,0,z*.8,7,y+4,7).rotation.z=-x*.021
    bulge(slim?0xae7550:glossy?0xd3580b:j%2?0x8c3a14:0xb65d27,x,y,z,r,r*.77,r)
    bulge(glossy?0xffde87:0xe8a359,x-3,y+r*.69,z+2,5,1.6,2,t)
   }
   break
  }
  case 'oyster':case 'maitake':{
   const fan=kind==='oyster',n=fan?3:7
   for(let j=0;j<n;j++){
    const t=j*2.4,x=16*cos(t),z=16*sin(t),y=3+j*(fan?5:2)
    bulge(fan?0xe8b678:0x9e5429,x,y,z,24,7,fan?18:12,-t).rotation.z=.27
    bulge(cream,x*.65,y+5,z*.65,12,1.4,1.8,-t).rotation.z=.23
   }
   break
  }
  case 'fish':case 'flakes':{
   const fish=kind==='fish'||id===97
   // Flake a single skin-on fillet into ivory layers edged with stock.
   bulge(fish?0x514e3e:0x994525,0,1,-17,35,15,12)
   bulge(fish?0xaaa17c:0xdb7436,0,11,-19,28,6,6)
   for(let j=-2;j<=2;j++){
    const y=5+4*cos(j),x=j*12,z=5+sin(5*j)*3
    bulge(fish?0xffefc8:0xffb168,x,y,z,11,14,24-j*j,.23).rotation.z=-.39
    bulge(fish?0xe6a356:0xcc5e36,x-1,y+11,z+1,1.6,2,12,.23)
   }
   if([39,74,85,94,97].includes(id)&&k%2===1)sprig(7,19,2,a,.72)
   break
  }
  case 'beef':case 'canned':{
   const meat=kind==='beef'
   for(const j of [-1,1]){
    const x=15*j,z=8*j,y=6+j*4,t=a*.42+.28*j
    dice(meat?0x8d3214:0xcf5928,x,y,z,22,15,19,t).rotation.x=.16*j
    bulge(meat?0xcd5620:0xf89d5e,x,y+13,z,20,4,17,t)
    for(let m=-1;m<=1;m++)
     bulge(m===1?0xffb457:meat?0x833115:0xfecc7b,x,y+16,z+m*6,13-m*m,1.45,1.6,.29*j)
   }
   if(id===88||id===94)sprig(3,21,-1,a,.82)
   break
  }
  case 'yam':case 'fishball':
   bulge(kind==='yam'?0xffe7bb:0xe4c099,0,3,0,32,23,31)
   for(let j=0;j<6;j++){
    const t=a+j*2.4,d=j*3
    bulge(kind==='yam'?0xd0ad7c:0x82614d,d*cos(t),24-d*d*.017,d*sin(t),2.5,1.4,1.6,t)
   }
   break
  case 'potato':case 'pumpkin':{
   const pumpkin=kind==='pumpkin'
   if(pumpkin) dice(0x396318,0,1,-8,30,15,24,.2)
   else dice(0xf1a335,-16,1,10,19,13,18,a-.34)
   const x=pumpkin?0:7
   dice(pumpkin?0xff8d0c:0xffce66,x,7,1,27,16,23,pumpkin?.2:a).rotation.x=.21
   bulge(pumpkin?0xffbc3b:0xffedaf,x,22,1,20,3,15,pumpkin?.2:a).rotation.x=.13
   if(id===88||id===96)sprig(x-2,24,0,a,.65)
   else for(let j=0;j<3;j++)drop(0xbc6822,x-8+4*j,25,1+3*sin(j*3.8),1.6)
   break
  }
  case 'carrot':{
   // Carrot flowers cut from thick rounds. The core and petals cook
   // to slightly different oranges.
   chunk(0xc54811,0,3,0,23,19,23)
   for(let j=0;j<5;j++){
    const t=a+tau*j/5
    bulge(j%2?0xff7310:0xff8117,16*cos(t),5,16*sin(t),17,12,14,-t)
    bulge(0xffb03a,13*cos(t),15,13*sin(t),8,2,3.3,-t)
   }
   bulge(0xffb94e,0,14,0,10,4,10)
   break
  }
  case 'tomato':
   bulge(id===77?0x7b2615:0xb71307,0,2,0,33,16,30)
   bulge(0xfd5223,0,11,0,30,8,27)
   for(let j=0;j<6;j++){
    const t=j*PI/3
    if(j%2===0)bulge(0xbe2609,13*cos(t),18,13*sin(t),10,2.5,8,-t)
    bulge(0xffdb76,14*cos(t),j%2===0?20:18,13*sin(t),4,1.2,2,-t)
   }
   if(id===39||id===97)sprig(15,13,-13,a,.62)
   if(id===77)for(const x of [-8,9])strip(0x7b2412,x,18,0,3,1.5,25,.25)
   break
  case 'bamboo':
   for(let j=0;j<4;j++){
    const z=j*13-17,r=31-j*6
    bulge(j%2?0xffca68:cream,0,5+j*3,z,r,9,11)
   }
   break
  case 'fern':
   bulge(0x44701c,-19,4,10,7,8,25,-.38)
   bulge(0x597420,4,5,-5,25,7,25)
   curl(0xb3dd50,4,12.5,-5,.37,2*tau,3,22,3.4)
   break
  case 'beans':case 'corn':
   for(let j=0;j<7;j++){
    const t=j*2.4+a,d=11*Math.sqrt(j),bean=kind==='beans'
    const x=d*cos(t),z=d*sin(t),y=11-j*1.3+2*sin(j*4)
    bulge(bean?(j%2?0x87be1b:0x69aa17):j%2?0xffe369:gold,x,y,z,bean?15:11,9,9,t)
    bulge(bean?0xcce346:0xffeda0,x-2,y+7,z+1,5,1.8,2,t)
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
   if(kind==='herb'||kind==='greens')sprig(1,16,-2,a,1.23)
   break
  case 'mulberry':case 'raspberry':
   for(let j=0;j<13;j++){
    const t=2.4*j,d=5*Math.sqrt(j)
    bulge(kind==='mulberry'?j%2?0x46203d:0x781841:j%2?0xff5530:0xb80e25,d*cos(t),17-j*.9,d*sin(t),10,10,10)
    if(j<6)drop(0xf98887,d*cos(t)-2,26.7-j*.9,d*sin(t)+2,2.7,1.5,t)
   }
   break
  case 'crowberry':case 'grape':
   for(let j=0;j<3;j++){
    const t=j*tau/3+a,x=16*cos(t),z=16*sin(t)
    bulge(kind==='grape'?0x862658:0x342044,x,4,z,18,16,18)
    drop(0x160e21,x,20,z,4)
    drop(0xf6adcb,x-5,19,z+4,3.5,2,t)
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
   const topping=kind==='cream'?cream:accent[id]
   bulge(kind==='cream'?0xffce6c:CampBroth[id],0,-2,0,35,11,29,a)
   bulge(topping,0,5,0,25,6,17,a)
   curl(kind==='cream'?0xfff7d2:CampBroth[id],0,11,0,a,PI,5,13,3.2)
   if(id===80)for(let j=0;j<3;j++){
    bulge(j%2?0x486122:0x718327,16*j-18,10,7*sin(j*4),8,2,4,a+j)
   }
   break
  }
  default:return false
 }
 // Keep the centre of each mouthful under the spoon, but break the even
 // spacing between clusters so the broth reads as one heaped serving.
 const dx=.008*cos(k*2.3+id),dz=.007*sin(k*3.7+id)
 for(const part of g.children){
  part.position.x+=dx;part.position.z+=dz
 }
 return true
}
