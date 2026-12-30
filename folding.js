// A freestanding tent in local metres. Two flexible poles cross above the
// flysheet. The front panel is partially unzipped and tied to the jambs.
function FoldingTent({rod,tri,quad,box},open,split=()=>{}){
 const {sin,cos,PI}=Math
 const rim='#2d4648',zip='#f5cd80',pole='#303c3e',mesh='#253636'
 const point=(t,v,extra=0)=>{
  const a=t*PI/2,roll=v*v
  return [(1.43-.13*roll+extra)*sin(a),.055+(1.64-.41*roll+extra)*cos(a),v*(1.46-.42*cos(a))]
 }
 const tube=(a,b,r,c)=>rod(a,b,r,c,r,7)
 const seam=(fn,n,r,c)=>{for(let i=0;i<n;i++)tube(fn(i/n),fn((i+1)/n),r,c)}
 box(0,.022,0,2.62,.039,2.88,'#374849')
 for(let j=0;j<5;j++)box(0,.045,j*.57-1.14,2.57,.012,.556,j%2?'#616951':'#656e55')
 split('mat')
 for(const side of [-1,1]){
  for(const z of [-1,1]){
   const toe=point(side,z),pin=[side*1.44,.047,z*1.56]
   tube(toe,pin,.018,'#cd732c');tube([pin[0],-.075,pin[2]],pin,.016,pole)
  }
  split(side===-1?'left':'right')
 }
 if(open)return
 const entry=t=>[.87*sin(t*PI/2),.06+1.085*cos(t*PI/2),1.47-.385*cos(t*PI/2)]
 // Both the pitched tent and its folding animation start the fly batch
 // with the same cloth vertices. The metalwork keeps its own hard edges.
 const {points,faces,fly}=FoldingTent.pattern??=tentPattern(point,entry,rim)
 for(const [a,b,c,tint] of faces)tri(points[a],points[b],points[c],tint)
 // A flat folded binding at each change of fabric, following the sag.
 for(const s of [-1,1])for(const band of [3,9]){
  const edge=(i,d)=>fly(s*(band/13+d),i/8-1,.005)
  for(let i=0;i<16;i++)quad(edge(i,-.005),edge(i,.005),edge(i+1,.005),edge(i+1,-.005),band===3?'#bc6c2b':'#a95423')
 }
 seam(u=>entry(2*u-1),26,.024,rim)
 seam(u=>point(2*u-1,1,.009),26,.016,zip)
 seam(u=>point(2*u-1,-1,.009),26,.014,rim)
 for(const s of [-1,1]){
  seam(u=>fly(.89*s,u*2-1,.01),16,.014,zip)
  const rib=u=>point(s*(u*2-1),u*2-1,.031)
  seam(rib,36,.018,pole)
  for(let j=0;j<6;j++){
   const u=.068+j*.172
   tube(rib(u),rib(u+.022),.025,j%2?'#cfcfc1':'#704327')
  }
  const flap=t=>entry(s*(.34+.645*t))
  seam(flap,14,.053,'#ce7332')
  for(const u of [.25,.77])tube(flap(u),flap(u+.05),.061,rim)
  // Small vent on each side, under a raised lip.
  const a=fly(s*.39,-.3,.013),b=fly(s*.39,.3,.013),c=fly(s*.21,0,.017)
  tri(a,b,c,mesh)
  const tip=point(s*.39,0,.118)
  tri(a,tip,c,'#ffb53e');tri(b,c,tip,'#e8972c')
  tube(a,tip,.012,rim);tube(b,tip,.012,rim)
 }
 split('fly')
 // Hanging lamp clipped to the front arch, to the right of the opening.
 const x=.67,z=1.246,y=.826
 tube([x,1.15,z],[x,.93,z],.012,pole)
 for(let j=0;j<4;j++){
  const a=j*PI/2
  tube([x+.082*cos(a),y-.112,z+.082*sin(a)],[x+.082*cos(a),y+.101,z+.082*sin(a)],.008,pole)
 }
 rod([x,y-.15,z],[x,y-.103,z],.108,rim)
 rod([x,y+.097,z],[x,y+.16,z],.127,rim,.058)
 split('lamp')
 // The cases are kept low, on the groundsheet behind the door ties.
 box(-.958,.164,1.14,.46,.234,.285,'#aa4230')
 box(-.958,.286,1.14,.48,.07,.30,'#da582d')
 box(-.958,.247,1.14,.484,.015,.302,pole)
 for(const a of [-1.05,-.866])box(a,.353,1.14,.025,.062,.025,pole)
 box(-.958,.389,1.14,.212,.03,.025,pole)
 for(const a of [-1.105,-.81])box(a,.25,1.3,.052,.078,.02,zip)
 box(.91,.138,1.19,.43,.17,.268,'#a56232')
 for(const y of [.102,.191])box(.91,y,1.325,.44,.051,.024,'#db9a53')
 for(let i=0;i<4;i++){
  const x=.76+i*.098,h=.302+.026*cos(i*5)
  rod([x,.207,1.18],[x,h,1.18],.04,['#f2dcb0','#b33e20','#785032','#709251'][i],.039,8)
  rod([x,h,1.18],[x,h+.035,1.18],.043,pole,.043,8)
 }
 split('cases')
}

function tentPattern(point,entry,rim){
 const {abs,sin,cos,exp}=Math
 const points=[],gain=[],faces=[],corners=[],fabricUV=[]
 const vertex=(p,k,u=p[0],v=p[1])=>{gain.push(k);fabricUV.push([u,v]);return points.push(p)-1}
 function face(a,b,c,tint){faces.push([a,b,c,tint]);corners.push(a,b,c)}
 function panel(rows,at,color){
  let prev
  for(let i=0;i<=26;i++){
   const col=Array.from({length:rows+1},(_,j)=>at(i/13-1,j/rows))
   if(prev)for(let j=0;j<rows;j++){
    const tint=color(abs(i-13.5),j)
    face(prev[j],col[j],col[j+1],tint)
    face(prev[j],col[j+1],prev[j+1],tint)
   }
   prev=col
  }
 }
 // The canopy is taut along the diagonal poles and at the end arches.
 // Between them the fabric hangs slightly inward with shallow ripples.
 const fly=(t,v,extra=0)=>{
  const slack=abs(t*t-v*v)*(1-v*v)*(1-t*t)
  return point(t,v,extra+slack*(-.118+.031*sin(23*t+6*v*v)+.021*cos(18*v+4*t)))
 }
 panel(16,(t,u)=>{
  const v=2*u-1,rib=abs(t)-abs(v)
  const k=1.06-.32*t**6-.13*v**8-.15*exp(-108*rib*rib)+.032*sin(17*t+5*v)*cos(12*v)
  return vertex(fly(t,v),k,t*2.36,v*1.45)
 },band=>band>12?rim:band<3?'#f5af49':band<9?'#e89739':'#cc782e')
 // Duplicate the vertices at the two arches so the end walls meet the
 // roof cleanly, without averaging their normals across a sewn corner.
 const back=vertex([0,.04,-1.455],.58)
 let prev
 for(let i=0;i<=26;i++){
  const t=i/13-1,next=vertex(point(t,-1),.95-.42*t*t)
  if(i)face(back,prev,next,'#ab5b29')
  prev=next
 }
 panel(4,(t,u)=>{
  const a=point(t,1),b=entry(t),fold=4*u*(1-u)
  const p=a.map((x,i)=>x+(b[i]-x)*u)
  p[2]+=fold*(.019+.006*sin(21*t))
  return vertex(p,(.74+.29*fold-.12*u)*(1-.37*t**4+.046*sin(18*t+u)))
 },(_,j)=>j===3?'#e89a38':'#ffbc53')
 return {points,faces,fly,gain,corners,fabricUV}
}

// Geometry batches are non-indexed. Share the lighting normals only, so
// adjacent panels retain their separate dyes without a new material pass.
FoldingTent.finish=mesh=>{
 if(!mesh)return // cutaway
 // The common camp shader shades each face as wood. Both tent batches
 // reuse this matte, smooth material, including during setup and packing.
 mesh.material=FoldingTent.fabric??=CampSurfaces.tent(new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide}))
 const {gain,corners,fabricUV}=FoldingTent.pattern
 const {color,normal,position}=mesh.geometry.attributes
 const uv=new Float32Array(position.count*2)
 for(let i=corners.length;i<position.count;i++){
  uv[i*2]=position.getX(i)+.37*position.getZ(i)
  uv[i*2+1]=position.getY(i)-.51*position.getZ(i)
 }
 mesh.geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2))
 for(let i=0;i<corners.length;i++){
  uv.set(fabricUV[corners[i]],i*2)
  const k=gain[corners[i]]
  for(let j=i*3;j<i*3+3;j++)color.array[j]*=k
 }
 const sum=new Float32Array(gain.length*3)
 function smooth(){
  const n=normal.array
  sum.fill(0)
  for(let i=0;i<corners.length;i++){
   const a=3*i,b=3*corners[i]
   sum[b]+=n[a];sum[b+1]+=n[a+1];sum[b+2]+=n[a+2]
  }
  for(let i=0;i<sum.length;i+=3){
   const k=1/(Math.hypot(sum[i],sum[i+1],sum[i+2])||1)
   sum[i]*=k;sum[i+1]*=k;sum[i+2]*=k
  }
  for(let i=0;i<corners.length;i++){
   const a=3*i,b=3*corners[i]
   n[a]=sum[b];n[a+1]=sum[b+1];n[a+2]=sum[b+2]
  }
 }
 smooth()
 return smooth
}
