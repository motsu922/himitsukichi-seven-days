// Tableware is built in local metres, with y=0 at the supporting surface.
// Reuse the same shape for the camp, the walk to the basin and the wash.
function DirtyDishes(w){
 const {box,rod,tri,quad}=w,{sin,cos,PI,min,max}=Math
 const piles=[],servings=[]
 const at=i=>piles[i]
 const serving=i=>servings[i]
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
 // The close-up meal has moving bites and individual textures. At camp
 // bake the recipe's colours, toppings and serving dish into a single mesh.
 function food({id,floor,r,h,liquid,juice,deep,plan}){
  const {skin,inside,oval,leaf}=KitchenProps(w)
  const ids=Object.keys(Game.recipes[id][1]).map(Number)
  const tint=k=>k===5?0xb46a39:k===4?0xf0bd79:inside(k)
  const y=liquid?h-.013:deep?h-.022:floor+.002
  if(liquid||deep){
   const size=r-(liquid?.01:.016)
   const green=ids.find(k=>[1,7,8,12,18,19,21].includes(k))
   rod([0,floor,0],[0,y,0],size*.67,liquid?CampBroth[id]:tint(green??ids[0]),size,22)
   if(deep&&!liquid&&green)for(let j=0;j<7;j++){
    const a=j*2*PI/7
    leaf(.037*cos(a),y-.003,.037*sin(a),.061,.032,a,skin[green])
   }
   if(juice){
    for(let j=0;j<6;j++)oval(.032*cos(j*.52),y,.032*sin(j*.52),.004,.002,.004,0xffcea7,5)
    return
   }
  }
  if(plan==='fish'){
   const mid=y+.024
   oval(.013,mid,0,.094,.025,.04,0xd49346)
   for(const side of [-1,1]){
    tri([-.062,mid,0],[-.12,mid+.006,.042*side],[-.097,mid,0],0x80421b)
    tri([.016,mid,0],[-.043,mid+.008,.054*side],[-.048,mid,0],0x93512a)
   }
   oval(.077,mid+.018,-.008,.011,.004,.011,0xffdd89,7)
   oval(.077,mid+.021,-.008,.006,.003,.006,0x4c3021,6)
   for(let k=-1;k<=1;k++)box(.026*k,mid+.024,0,.005,.003,.038,0x8a471a,.36)
  }else if([4,32,68,92].includes(id)){
   const filling=ids.filter(k=>k!==1)
   for(const side of [-1,1]){
    const z=.035*side
    rod([-.135,y+.021,z],[.11,y+.021,z],.0025,0xddac61,.002,6)
    for(let j=0;j<4;j++){
     const k=filling[j%filling.length],x=.043*j-.065
     if(k===22)oval(x,y+.021,z,.024,.021,.023,skin[k],7)
     else{
      box(x,y+.021,z,.039,.037,.046,tint(k),sin(j)*.19,.11*side)
      for(const u of [-1,1])box(x+.008*u,y+.04,z,.005,.003,.037,0x6f3217,.16)
     }
    }
   }
  }else if(plan==='patty'||id===1||id===64){
   const meat=ids.includes(5)
   oval(0,y+.026,0,.089,.03,.057,meat?0x994222:0xb96531)
   if(!meat)oval(0,y+.045,0,.078,.016,.032,inside(ids.at(-1)),9)
   for(let k=-2;k<=2;k++)box(k*.022,y+.056-.003*k*k,0,.006,.003,.063,0x733d19,-.34)
  }else{
   // Float chopped vegetables in soup, pile fruit in bowls and line
   // grilled slices up on the boards.
   for(let j=0;j<9;j++){
    const k=ids[j%ids.length],a=j*2.4,d=.61*r*Math.sqrt(j/8)
    const x=plan==='rows'?(j%3-1)*.056:d*cos(a),z=plan==='rows'?(Math.floor(j/3)-1)*.05:d*sin(a)
    const height=y+(liquid?.001:deep?.032-.0028*j:.016)
    const size=min(.026,r*.23)
    if([1,7,8,12,18,19,21].includes(k))leaf(x,height-.01,z,.048,.02,a+2,skin[k])
    else if(k===3||k===15||k>=27&&k<=33){
     rod([x,y-.004,z],[x,height+.009,z],.009,0xffdeab,.006,6)
     oval(x,height+.009,z,size,.011,size,skin[k],7)
    }else if([2,4,5,6,9,17,23,26].includes(k))box(x,height,z,.034,.031,.036,tint(k),a,.18*sin(a))
    else{
     oval(x,height,z,size,size*.82,size*.93,skin[k],6)
     if(k===0||k===14)oval(x,height+size*.56,z,.01,.008,.016,0xf5c36c,6)
    }
   }
  }
  if(ids.includes(1)&&!deep)leaf(.035,y+.007,.051,.063,.018,2.95,skin[1])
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
 // One extra draw per infested location. Parenting the swarm to the dishes
 // also hides it during pickup, washing and layout edits.
 const swarms=new Map(),flyColors=[0x673820,0x261c19,0x17130f,0x9d3420,0x9d3420,0xcadeda,0xcadeda]
 let body,part,time=0
 function release(mesh){
  const swarm=swarms.get(mesh)
  if(!swarm)return
  swarm.removeFromParent()
  swarm.dispose();swarm.geometry.dispose();swarm.material.dispose()
  swarms.delete(mesh)
 }
 function populate(mesh,n){
  if(mesh.userData.flies===n)return
  mesh.userData.flies=n
  if(!n)return release(mesh)
  let swarm=swarms.get(mesh)
  if(!swarm){
   body??=new THREE.Object3D()
   part??=new THREE.Object3D()
   swarm=new THREE.InstancedMesh(new THREE.SphereGeometry(1,6,4),new THREE.MeshLambertMaterial(),6*flyColors.length)
   swarm.name=(mesh.userData.prepared?'serving-flies-':'dish-flies-')+mesh.userData.dishIndex
   swarm.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
   const color=new THREE.Color()
   for(let i=0;i<swarm.count;i++)swarm.setColorAt(i,color.setHex(flyColors[i%flyColors.length]))
   swarm.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,mesh.userData.h+.1,0),.48)
   swarm.raycast=()=>{}
   swarms.set(mesh,swarm)
   mesh.add(swarm)
  }
  swarm.count=n*flyColors.length
 }
 // Parts are in millimetres in the fly's local frame, facing +Z.
 function segment(swarm,i,x,y,z,rx,ry,rz,pitch=0,yaw=0){
  part.position.set(x,y,z);part.scale.set(rx,ry,rz)
  part.rotation.set(pitch,yaw,0,'YXZ')
  part.updateMatrix()
  swarm.setMatrixAt(i,part.matrix.premultiply(body.matrix))
 }
 function tick(t){
  time=t
  if(!swarms.size)return
  for(const [mesh,swarm] of swarms){
   if(!mesh.visible)continue
   const d=w.cam.position.distanceTo(mesh.position)
   swarm.visible=d<32
   if(!swarm.visible)continue
   const {flies,dishIndex,r,h,prepared}=mesh.userData
   // A small boost at camp-camera distances keeps the silhouette legible.
   const scale=min(1.7,max(.34,d*.16))*.001
   body.scale.setScalar(scale)
   for(let j=0;j<flies;j++){
    // Pause on the rim between short, staggered flights. The end of
    // each hop is also the next takeoff position.
    const seed=j*2.4+dishIndex*5.3+(prepared?1.36:0),phase=t*(.52+.15*sin(seed))+seed*.27
    const hop=Math.floor(phase),u=max(0,(phase-hop-.21)/.79),lift=sin(PI*u)
    const dir=j%2?-1:1,a=seed+dir*(hop+u*u*(3-2*u))*2.4
    const radius=r-.003+lift*(.038+.085*sin(5*t+seed)+.03*cos(11*t+seed))
    const y=h+6*scale+lift*(.145+.066*cos(4*t+seed)+.021*sin(15*t+seed))
    body.position.set(radius*cos(a),y,radius*sin(a))
    body.rotation.set(-.18*lift*cos(PI*u),(dir<0?PI:0)-a,.2*lift*sin(t*9+seed),'YXZ')
    body.updateMatrix()
    const i=j*flyColors.length
    segment(swarm,i,0,-.5,-9,5.8,4.5,9)
    segment(swarm,i+1,0,0,0,6.5,5,7)
    segment(swarm,i+2,0,1,7,4.5,4.5,4)
    segment(swarm,i+3,-3,2,9,2.2,2.3,2)
    segment(swarm,i+4,3,2,9,2.2,2.3,2)
    const spread=.26+.8*lift,beat=.1+lift*(.37+.48*sin(t*71+seed))
    const wx=12*cos(beat)*sin(spread),wy=4+12*sin(beat),wz=2-12*cos(beat)*cos(spread)
    segment(swarm,i+5,-wx,wy,wz,5,.8,13,beat,spread)
    segment(swarm,i+6,wx,wy,wz,5,.8,13,beat,-spread)
   }
   swarm.instanceMatrix.needsUpdate=true
  }
 }
 // Moving a piece of furniture or resuming the world need not regenerate
 // every mesh. Dropped spots free their GPU data.
 function sync(s,visible=true){
  const spots=s?CampDishes.spots(s):[]
  const plates=s?CampDishes.servings(s):[]
  // The worm bin can take the scraps before the dishes themselves are washed.
  let scrapsLeft=s?.scraps??spots.length
  const messy=spots.map(()=>false)
  for(let i=spots.length-1;i>=0&&scrapsLeft>0;i--){
   messy[i]=true;scrapsLeft-=spots[i].count||1
  }
  // Reserve one fly for each affected spot before filling larger swarms.
  let budget=12,affected=plates.concat(spots).filter(p=>p.flies>0).length
  function update(list,locations,prepared){
   while(list.length>locations.length){
    const m=list.pop()
    release(m)
    m.removeFromParent();m.geometry.dispose();delete w.geo[m.name]
   }
   locations.forEach(({id,x,y,z,count=1,flies=0},i)=>{
    const leftovers=!prepared&&messy[i]
    let mesh=list[i]
    if(!mesh||mesh.userData.id!==id||mesh.userData.count!==count||mesh.userData.messy!==leftovers){
     release(mesh)
     const dish=vessel(id,count)
     if(prepared)food(dish)
     else{
      stains(dish)
      if(leftovers)scraps(dish)
     }
     mesh=list[i]=w.flush((prepared?'prepared-dishes-':'dirty-dishes-')+i)
     Object.assign(mesh.userData,{id,count,prepared,dishIndex:i,messy:leftovers,r:dish.r,h:dish.h})
    }
    mesh.position.set(x,y,z)
    mesh.rotation.y=.53*sin(i*2.41+id)
    mesh.visible=visible
    if(flies>0)affected--
    const n=flies>0?min(6,flies,budget,max(1,budget-affected)):0
    populate(mesh,n)
    budget-=n
   })
  }
  update(servings,plates,true)
  update(piles,spots,false)
  tick(time)
 }
 return {at,serving,hide,sync,tick,turn,vessel,stains,scraps}
}
