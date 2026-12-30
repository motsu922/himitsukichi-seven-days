// Serving boards, cast iron, lacquer, enamel and glass each have their own
// profile. Dry platters keep their supports when the last piece is lifted.
function CampPlating(id){
 const has=(...ids)=>ids.includes(id)
 const juice=has(50,54,57),can=id===11,liquid=CampBroth[id]!=null
 const plan=has(2,9,43,60,66,69,79)?'fish':has(1,4,15,28,32,35,36,45,64,68,76,81,84,87,92)?'rows':
  has(7,55,72,78,89,93)?'patty':'ring'
 const deep=!juice&&(liquid||has(0,8,12,13,16,19,20,26,30,31,34,37,51,52,56,59,61,62,67,71,98,99,100,101))
 const fork=!deep&&!has(27,41,65)
 const style=juice?'mug':can?'can':has(43,65)?'foil':
  has(4,7,14,32,41,44,45,47,55,68,70,72,78,81,82,83,84,90,92,93)?'iron':
  has(1,2,9,15,19,21,27,28,35,36,51,59,60,64,66,67,69,76,79,87,91)?'wood':
  has(8,13,18,20,23,24,25,30,34,42,46,48,74,75,96,100)?'lacquer':
  has(16,17,22,26,49,52,53,56,58,61,62,63,89,95,98,101)?'porcelain':deep&&!liquid?'garden':'enamel'
 const [base,rim,accent]={
  mug:[0xfff1cd,CampBroth[id],0xc2d596],can:[0xd7dfdf,0x88999b,0xe16530],
  foil:[0x9ba6ad,0x616858,0xc1cccd],iron:[0x282c2c,0x474b49,0x777368],
  wood:[0xa45b2b,0x6e311b,0xde9849],lacquer:[0x651f17,0x291918,0xe7aa57],
  porcelain:[0xfff1eb,0x274880,0xeab750],garden:[0x548272,0xe9dc9e,0xb0ce94],
  enamel:[0xffefcf,0x245555,0xcc823e]
 }[style]
 return {plan,juice,can,deep,liquid,fork,style,base,rim,accent}
}

function CampServeware({id,plate,dish,T,mesh,oval,box,ring,batch,h,r,b,finish}){
 const {base,rim,accent,style,can,juice,deep}=plate
 const {PI,sin,cos,sqrt}=Math
 const flat=!deep&&!juice
 const profile=flat?
  [[0,.004],[b,.004],[r-.006,.009],[r,.017],[r,h-.005],[r-.004,h],[r-.009,h],[r-.017,.018],[r-.032,.014],[0,.014]]:
  [[0,.005],[b-.009,.005],[b-.008,0],[b,0],[b,.009],[Math.min(r-.003,b+.006),h*.2],[r-.004,h*.76],[r,h-.004],[r,h],[r-.005,h],[r-.009,h*.77],[b-.003,.014],[0,.014]]
 const vessel=mesh(dish,new T.LatheGeometry(profile.map(a=>new T.Vector2(...a)),48),base)
 if(style==='wood')finish.board(vessel,r)
 if(style==='lacquer'||style==='porcelain'||style==='enamel')vessel.material.roughness=.3
 ring(r-.002,h,rim,style==='wood'?.002:.003)
 const trim=new T.Group()
 trim.name='MealDetails';dish.add(trim)
 const v=(...a)=>new T.Vector3(...a)
 function handle(path,thick,color){
  mesh(trim,new T.TubeGeometry(new T.CatmullRomCurve3(path),18,thick,8),color)
 }
 if(can){
  for(let i=0;i<7;i++)ring(r-.002,.026+i*.009,0x88999b,.0016)
  ring(b,.009,base)
 }else if(juice){
  handle([v(.061,.113,0),v(.104,.108,0),v(.109,.052,0),v(.061,.03,0)],.009,rim)
  for(let i=0;i<3;i++)ring(r-.003,.049+i*.008,i===1?accent:rim)
 }else if(style==='iron'){
  // Short open handles on the two sides of the iron griddle.
  for(const side of [-1,1]){
   const x=side*(r-.005)
   handle([v(x,.025,-.03),v(x+.028*side,.029,-.022),v(x+.028*side,.029,.022),v(x,.025,.03)],.006,rim)
  }
  for(let j=-4;j<=4;j++){
   const x=j*.022
   box(trim,0x393c39,x,.015,0,.004,.003,2*sqrt(.011-x*x))
  }
 }else if(style==='wood'){
  ring(r-.008,h,accent,.0012)
 }else if(style==='foil'){
  const foil=new T.RingGeometry(.008,r*.94,48,4).rotateX(-PI/2),pos=foil.attributes.position
  for(let i=0;i<pos.count;i++){
   const a=i%49*PI/24,f=Math.floor(i/49)/4
   pos.setY(i,.017+.002*sin(a*23+f)+f**7*(.028+.013*cos(a*17)+.012*sin(a*7)))
  }
  foil.computeVertexNormals()
  mesh(trim,foil,0xd7dfdf)
 }else{
  ring(r-.003,h*.76,rim,.0017)
  ring(r-.009,h*.77,accent,.0014)
  if(style==='porcelain'||style==='garden'){
   const n=style==='porcelain'?24:16
   const bead=new T.SphereGeometry(1,6,4)
   for(let i=0;i<n;i++){
    const a=i*PI*2/n
    const dot=mesh(trim,bead,i%2?accent:rim,(r-.004)*cos(a),h*.878,(r-.004)*sin(a))
    dot.scale.set(.0025,.003,.005)
    dot.rotation.y=-a
   }
  }
 }
 if(plate.plan==='fish'){
  // A pair of tapered bamboo leaves sits under the fish, on the board.
  // They are part of the wrapping and stay behind when the fish is gone.
  for(const side of [-1,1]){
   const position=[],idx=[]
   for(let j=0;j<=16;j++){
    const u=j/16,x=(u-.5)*.175,z=side*(.059-.062*u+.01*sin(PI*u)),width=.027*sin(PI*u)**.8
    const y=.016+.003*sin(PI*u)+(style==='foil'?.006:0)
    position.push(x,y,z-width,x,y+.003,z,x,y+.001,z+width)
    if(j)for(const a of [3*j-3,3*j-2])idx.push(a,a+1,a+3,a+1,a+4,a+3)
   }
   const leaf=new T.BufferGeometry()
   leaf.setAttribute('position',new T.Float32BufferAttribute(position,3))
   leaf.setIndex(idx);leaf.computeVertexNormals()
   mesh(trim,leaf,side===1?0x427530:0x678c38)
   oval(trim,0xa7ba5d,0,.023+(style==='foil'?.006:0),.038*side,.080,.0006,.0009).rotation.y=.34*side
  }
  if(id===2)for(let j=0;j<12;j++){
   const a=2.4*j,d=.004*Math.sqrt(j)
   const salt=box(trim,0xfff7dc,.045+d*cos(a),.017+.004/(j+1),.067+d*sin(a),.004,.004,.004)
   salt.rotation.set(a,j,-a*.5)
  }
 }
 if([4,32,68,92].includes(id)){
  for(const z of [-.036,.036]){
   mesh(trim,new T.CylinderGeometry(.0016,.0023,.236,8),0xe6af6b,0,.034,z).rotation.z=-PI/2
   box(trim,0xc58241,.104,.034,z,.035,.004,.009)
  }
 }
 if(trim.children.length)batch(trim)
}
