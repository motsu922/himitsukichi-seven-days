// A freestanding tent in local metres. Two flexible poles cross above the
// flysheet. The front panel is partially unzipped and tied to the jambs.
function FoldingTent({rod,tri,quad,box},open,split=()=>{}){
 const {sin,cos,PI,abs}=Math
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
 for(let i=0;i<26;i++)for(let j=0;j<16;j++){
  const t=i/13-1,v=j/8-1,p=(u,w)=>point(t+u/13,v+w/8)
  const band=abs(t+.0385),trim=band>.905
  const c=trim?rim:band<.23?'#f4ae42':band<.67?'#e59432':'#c8782c'
  quad(p(0,0),p(1,0),p(1,1),p(0,1),c,.98+.025*sin(2.1*i+.41*j))
 }
 // Rear fabric and front arch. Keep the aperture open for viewing inside.
 for(let i=0;i<22;i++){
  const a=i/11-1,b=(i+1)/11-1
  tri([0,.04,-1.455],point(a,-1),point(b,-1),'#ab5b29')
 }
 const entry=t=>[.87*sin(t*PI/2),.06+1.085*cos(t*PI/2),1.47-.385*cos(t*PI/2)]
 for(let j=0;j<28;j++){
  const a=j/14-1,b=(j+1)/14-1
  quad(point(a,1),point(b,1),entry(b),entry(a),'#ffc054')
 }
 seam(u=>entry(2*u-1),28,.024,rim)
 seam(u=>point(2*u-1,1,.009),26,.016,zip)
 seam(u=>point(2*u-1,-1,.009),26,.014,rim)
 for(const s of [-1,1]){
  seam(u=>point(.89*s,u*2-1,.01),16,.014,zip)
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
  const a=point(s*.39,-.3,.013),b=point(s*.39,.3,.013),c=point(s*.21,0,.017)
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
