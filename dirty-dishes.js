// Tableware is built in local metres, with y=0 at the supporting surface.
// Reuse the same shape for the camp, the walk to the basin and the wash.
function DirtyDishes(w){
 const {box,rod,tri,quad}=w,{sin,cos,PI,min,max}=Math
 const piles=[]
 const at=i=>piles[i]
 function hide(i,hidden=true){
  const mesh=at(i)
  if(mesh)mesh.visible=!hidden
 }
 // Closed strips of turned enamel/wood with a hollow inside. A separate
 // colour on the rolled rim keeps even an empty bowl readable at camp.
 function turn(profile,n=24){
  const p=(i,r,h)=>[r*cos(i*2*PI/n),h,r*sin(i*2*PI/n)]
  for(let j=1;j<profile.length;j++){
   const [a,y]=profile[j-1],[b,h,c]=profile[j]
   for(let i=0;i<n;i++){
    const v=p(i,a,y),u=p(i,b,h),v1=p(i+1,a,y),u1=p(i+1,b,h)
    if(!a)tri(v,u,u1,c)
    else if(!b)tri(v,u,v1,c)
    else quad(v,u,u1,v1,c)
   }
  }
 }
 function vessel(id,count=1){
  const plate=CampPlating(id===-1?4:id)
  const {base,rim,accent,deep,can,juice,style}=plate
  const cup=can||juice,r=juice?.066:can?.057:deep?.116:.137
  const b=cup?r*.94:deep?.067:.093
  const layers=min(3,max(0,count-1)),lift=layers*.024
  for(let j=0;j<layers;j++){
   const y=j*.024
   turn([[0,y],[.09,y,0xf2e7d1],[.141,y+.03,0xf2e7d1],[.14,y+.038,0x296257],
    [.133,y+.037,0xf7ecd6],[.098,y+.015,0xf7ecd6],[0,y+.015,0xf7ecd6]],18)
  }
  const h=lift+(juice?.144:can?.108:deep?.092:.039),floor=lift+.014
  turn([[0,lift],[b,lift,base],[b+.003,lift+.007,base],[r-.002,h-.018,base],
   [r,h-.011,accent],[r,h-.005,base],[r+.002,h,rim],[r-.006,h+.001,rim],
   [r-.012,h-.012,base],[b-.006,floor,base],[0,floor,base]])
  if(juice){
   const loop=i=>[r-.005+.051*sin(PI*i/8),lift+.071+.047*cos(PI*i/8),0]
   for(let j=0;j<8;j++)rod(loop(j),loop(j+1),.009,rim,.009,7)
  }else if(can){
   for(let j=0;j<4;j++){
    const y=lift+.026+j*.014
    turn([[r-.002,y],[r+.001,y+.001,0x869b9b],[r-.002,y+.004,0xc2cccd]],20)
   }
  }else if(style==='iron'){
   for(const j of [-1,1]){
    for(const k of [-1,1])rod([j*(r-.009),h-.011,k*.033],[j*(r+.029),h-.006,k*.025],.005,rim)
    rod([j*(r+.029),h-.006,-.026],[j*(r+.029),h-.006,.026],.005,rim)
   }
  }
  return {...plate,r,h,floor,id}
 }
 const spill=(x,y,z,r,c)=>rod([x,y,z],[x,y+.0017,z],r,c,r*.94,11)
 function stains({id,floor,r,juice,can,liquid}){
  const sauce=liquid?CampBroth[id]:0x9d491d
  spill(-.008,floor+.0002,-.007,juice||can?.031:.043,sauce)
  for(let i=0;i<7;i++){
   const a=i*2.4+id*.27,x=r*.37*cos(a),z=r*.34*sin(a)
   spill(x,floor+.0006,z,.007+.003*cos(i),sauce)
  }
 }
 function scraps({id,h,floor,r,juice,can,plan,fork}){
  for(let i=0;i<7;i++){
   const a=i*2.4+id*.27,x=r*.37*cos(a),z=r*.34*sin(a)
   if(!juice)box(x,floor+.005,z,.017,.009,.011,[0xc47c30,0x629339,0xf4c778][i%3],a,.23*sin(i))
  }
  if(plan==='fish'){
   const y=floor+.017
   rod([-.082,y,0],[.079,y,0],.003,0xf5e1a8,.005,6)
   for(const side of [-1,1]){
    tri([-.067,y,0],[-.097,y-.002,side*.023],[-.084,y+.004,0],0xab7139)
    for(let j=0;j<6;j++){
     const x=j*.019-.043
     rod([x,y,0],[x-.018,y+.004,side*(.018+.002*j)],.0024,0xffefbe,.001,5)
    }
   }
  }
  if(id===-1||[4,32,68].includes(id)){
   for(let i=0;i<3;i++){
    const z=i*.033-.038
    rod([-.18,h+.005,z],[.166,h+.006,z+.027*i],.004,0xdda85a,.002,6)
    rod([.101,h+.005,z+.022*i],[.146,h+.006,z+.026*i],.004,0x572e19)
   }
  }else if(!juice&&!can){
   // A wood-handled utensil rests across the lip.
   const y=h+.007
   rod([-.18,y,.06],[-.073,y,.03],.009,0x855438,.011,8)
   rod([-.073,y,.03],[.046,y,.005],.004,0xb3c1c5,.006,7)
   if(fork){
    box(.051,y,.005,.018,.006,.034,0xc9d2d4)
    for(let j=-1;j<=1;j++)box(.076,y,.004+j*.014,.036,.004,.004,0xc9d2d4,.16)
   }else spill(.064,y,.002,.024,0xb3c1c5)
  }
  // Crumpled greaseproof paper with creases; keep it close on narrow tables.
  const cx=r+.025,cz=-.103
  const fold=i=>[cx+.069*cos(i*PI/5),.009+.024*(i%2),cz+.056*sin(i*PI/5)]
  for(let i=0;i<10;i++)tri([cx,.043,cz],fold(i),fold(i+1),i%2?0xf2deae:0xcab28b)
  for(let j=0;j<6;j++){
   const x=sin(j*2.4)*(.109+.014*j),z=.107+.055*cos(j*5)
   box(x,.01,z,.019,.015,.012,[0xea993f,0x7f4229,0x7a932d][j%3],j*.62,.41)
  }
 }
 // One draw call per location. Moving a piece of furniture or resuming
 // the world need not regenerate every mesh. Dropped spots free their GPU data.
 function sync(s,visible=true){
  const spots=s?CampDishes.spots(s):[]
  while(piles.length>spots.length){
   const m=piles.pop()
   m.removeFromParent();m.geometry.dispose();delete w.geo[m.name]
  }
  // The worm bin can take the scraps before the dishes themselves are washed.
  let scrapsLeft=s?.scraps??spots.length
  const messy=spots.map(()=>false)
  for(let i=spots.length-1;i>=0&&scrapsLeft>0;i--){
   messy[i]=true;scrapsLeft-=spots[i].count||1
  }
  spots.forEach(({id,x,y,z,count=1},i)=>{
   let mesh=piles[i]
   if(!mesh||mesh.userData.id!==id||mesh.userData.count!==count||mesh.userData.messy!==messy[i]){
    const dish=vessel(id,count)
    stains(dish)
    if(messy[i])scraps(dish)
    mesh=piles[i]=w.flush('dirty-dishes-'+i)
    Object.assign(mesh.userData,{id,count,dishIndex:i,messy:messy[i]})
   }
   mesh.position.set(x,y,z)
   mesh.rotation.y=.53*sin(i*2.41+id)
   mesh.visible=visible
  })
 }
 return {at,hide,sync,turn,vessel,stains,scraps}
}
