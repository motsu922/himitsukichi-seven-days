// YAEI -> YAEIwithZ. Local metres, +Z fronts, clockwise quarter turns.
// No persistence, network calls or world mutations: only a bounded copy of the layout.
window.ZCampImport=(()=>{
 'use strict'
 const {min,max,abs,cos,sin,PI,hypot}=Math, tau=2*PI
 const turn=r=>Number.isInteger(r)?((r%4)+4)%4:0
 const rotate=(x,z,r)=>[[x,z],[-z,x],[-x,-z],[z,-x]][turn(r)]
 const offset=(p,x,z)=>{const [dx,dz]=rotate(x,z,p.r);return {x:p.x+dx,z:p.z+dz}}
 const valid=n=>Number.isFinite(n)&&Math.abs(n)<=14.01
 const clear=(p,o,r)=>hypot(p.x-o.x,p.z-o.z)>=r+o.r
 const checkStone=n=>Number.isSafeInteger(n)&&n>0&&n<1e9
 function design(b){
  if(!Array.isArray(b)||b.length<3||![0,1,2].every(i=>Number.isInteger(b[i])&&abs(b[i])<128))return null
  const type=b[3]||0
  if(type!==0&&type!==1&&type!==2||type===1&&!checkStone(b[4]))return null
  return [b[0],b[1],b[2],type,b[4],turn(b[5])]
 }
 function piece(q,house){
  if(!q||typeof q.type!=='string'||!valid(q.x)||!valid(q.z))return null
  const type=q.type
  const p={type,x:q.x,z:q.z,r:turn(q.r),a:-turn(q.r)*PI/2}
  if(type==='fence'){
   p.w=2;p.d=.25;p.height=1.12
  }else if(type==='custom'){
   if(!Array.isArray(q.blocks)||!q.blocks.length||q.blocks.length>1024)return null
   const blocks=q.blocks.map(design).filter(Boolean)
   if(!blocks.length)return null
   const A=b=>b[0]+Stones.size(b)[0]-1,B=b=>b[2]+Stones.size(b)[2]-1
   const x0=min(...blocks.map(b=>b[0])),x1=max(...blocks.map(A)),z0=min(...blocks.map(b=>b[2])),z1=max(...blocks.map(B))
   Object.assign(p,{blocks,cx:(x0+x1)/2,cz:(z0+z1)/2,w:(x1-x0+1)/4,d:(z1-z0+1)/4,role:q.role})
   if(p.w>9||p.d>9)return null
   // The original editor stores the player's name for a design in "title".
   // Its older role list has no fence entry, so keep named custom fences too.
   const title=typeof q.title==='string'?q.title:typeof q.name==='string'?q.name:''
   if(['wall','fence','壁','柵'].includes(p.role)||/柵|フェンス|垣根|防壁|(?:丸太|板|木|石)の壁|^壁$|\b(?:fence|wall)\b/i.test(title)){
    p.height=max(.25,...blocks.map(b=>(b[1]+Stones.size(b)[1])/4))
   }
  }else{
   if(!Object.hasOwn(catalog,type))return null
   ;[p.w,p.d]=catalog[type]
   if(type==='wall')p.height=1.61
   if(type==='shelter'&&q.folding)p.w=p.d=3.125
   if(type==='shelter'&&!q.folding&&(q.cottage||house))p.type='cottage'
   if(type==='cottage'){
    const dim=n=>Number.isInteger(n)&&n>=4&&n<=14?n:4
    p.w=dim(q.cw);p.d=dim(q.cd)
   }
   if(type==='farm'){
    p.crop=Number.isInteger(q.crop)?q.crop:null;p.growth=min(16,max(0,Number.isFinite(q.growth)?q.growth:0));p.wet=!!q.wet
   }
   if(Array.isArray(q.stoneIds))p.stoneIds=q.stoneIds.slice(0,64).filter(checkStone)
   if(type==='bed')p.detached=!!q.detached
   if(q.joinery&&Number.isInteger(q.joinery.done)&&q.joinery.done<q.joinery.days)p.incomplete=true
  }
  if(q.paint==='black'||q.paint==='white')p.paint=q.paint
  if(abs(p.x)+(p.r%2?p.d:p.w)/2>14.05||abs(p.z)+(p.r%2?p.w:p.d)/2>14.05)return null
  return p
 }
 // Flood a 25 cm grid to check that the spawn can reach a clear edge of the
 // camp. The caller excludes defenses that can be vaulted.
 function reachable(obstacles){
  const n=129,state=new Uint8Array(n*n),queue=new Int32Array(n*n)
  let head=0,tail=0
  for(const o of obstacles){
   const cx=64+4*o.x,cz=64+4*o.z,r=(o.r+.39)*4
   for(let i=max(0,Math.ceil(cx-r));i<=min(n-1,cx+r);i++){
    for(let j=max(0,Math.ceil(cz-r));j<=min(n-1,cz+r);j++){
     if((i-cx)**2+(j-cz)**2<r*r)state[i+n*j]=1
    }
   }
  }
  function visit(i){if(!state[i]){state[i]=2;queue[tail++]=i}}
  for(let i=0;i<n;i++){visit(i);visit(i+n*(n-1));visit(i*n);visit(i*n+n-1)}
  while(head<tail){
   const i=queue[head++]
   if(i%n>0)visit(i-1)
   if(i%n<n-1)visit(i+1)
   if(i>=n)visit(i-n)
   if(i<n*n-n)visit(i+n)
  }
  return (x,z)=>abs(x)>16||abs(z)>16||state[Math.round(x*4)+64+n*(Math.round(z*4)+64)]===2
 }
 // A corner post and the other posts supporting its roof share one health
 // pool. Keep the bar height out of p.height, which identifies vaultable walls.
 const tops={cottage:3.5,sauna:2.85,tarp:2.86,roof:2.5,light:2.36,fridge:1.85,
  bed:.5,stump:.46,bucket:.42,stove:.36,logs:.52,stool:.5,lowTable:.53,
  hammock:1.86,jarShelf:1.52,clothesLine:1.8,gearBoard:1.8,lodgeHutch:1.9}
 function furnitureCollider(p,index){
  const building=p.type==='cottage'||p.type==='sauna'
  const large=max(p.w,p.d)>=2||p.type==='fridge'||p.type==='washer'
  let height=p.incomplete?.5:tops[p.type]??(large?1.25:1)
  if(p.blocks)height=max(.25,...p.blocks.map(b=>(b[1]+Stones.size(b)[1])/4))
  p.objectId='camp-'+index
  return {objectId:p.objectId,kind:'furniture',objectX:p.x,objectZ:p.z,height,
   durability:building?100:large?60:40}
 }
 function plan(save){
  if(!save||typeof save!=='object')return null
  const raw=Array.isArray(save.layout)?save.layout.slice(0,320):[]
  const house=Array.isArray(save.built)&&save.built.includes(6)
  const rows=raw.map(p=>piece(p,house)).filter(Boolean)
  if(!rows.length&&(!save.pit||!Array.isArray(save.pit)))return null
  const home=rows.find(o=>o.type==='shelter')
  const hearth=rows.find(o=>o.type==='fireStove')||rows.find(o=>o.type==='fire')||(save.pit?{x:-1.5,z:2.25}:null)
  let cells=0
  const items=[],obstacles=[],occupied=[],barriers=[]
  for(const p of rows){
   if(p.type==='shelter'||p.type==='fire'||p.type==='bed'&&home&&!p.detached)continue
   if(p.blocks&&(cells+=p.blocks.length)>3072)continue
   items.push(p)
   const {type,w,d,height}=p
   if(height){
    p.barrierId=barriers.length+1
    barriers.push({barrierId:p.barrierId,x:p.x,z:p.z,a:p.a,w,d,height,kind:type==='wall'?'wall':'fence'})
   }
   let object
   const add=(x,z,r)=>{
    const o={...offset(p,x,z),r}
    if(p.barrierId)o.barrierId=p.barrierId
    else Object.assign(o,object??=furnitureCollider(p,items.length))
    obstacles.push(o)
   }
   const strip=(x,z,span,r,alongX)=>{
    const n=max(1,Math.ceil((span-2*r)/(r*1.72)))
    for(let i=0;i<=n;i++){
     const u=(i/n-.5)*max(0,span-2*r)
     add(x+(alongX?u:0),z+(alongX?0:u),r)
     if(span<=2*r)break
    }
   }
   occupied.push({x:p.x,z:p.z,r:hypot(w,d)/2+.1})
   if(type==='cottage'){
    const x=w/2-.3,z=d/2-.34
    strip(0,-z,x*2,.22,true)
    for(const s of [-1,1]){
     strip(x*s,0,z*2,.22,false)
     strip((x+.7)/2*s,z,x-.7,.22,true)
    }
   }else if(type==='roof'||type==='tarp'){
    for(const x of [-1,1])for(const z of [-1,1])add(x*(w/2-.08),z*(d/2-.08),.08)
   }else if(!['deck','farm','fireStove'].includes(type)){
    const r=max(.1,min(w,d)*.47)
    strip(0,0,max(w,d),r,w>=d)
   }
  }
  if(!home&&!hearth&&!items.length)return null
  // Preserve saved plots and choose the closest safe spot for missing equipment.
  function place(anchor,r,validSpot){
   const test=(x,z)=>hypot(x,z)+r<20&&validSpot({x,z})
   if(test(anchor.x,anchor.z))return {x:anchor.x,z:anchor.z}
   for(let radius=.5;radius<=36;radius+=.5){
    const n=Math.ceil(radius*12)
    for(let i=0;i<n;i++){
     const x=anchor.x+sin(i*tau/n)*radius,z=anchor.z+cos(i*tau/n)*radius
     if(test(x,z))return {x,z}
    }
   }
   return null
  }
  const site=home||place({x:0,z:-.75},1.57,p=>
   (!hearth||hypot(hearth.x-p.x,hearth.z-p.z)>2.85)&&occupied.every(o=>clear(p,o,1.57)))
  if(!site)return null
  const tent={x:site.x,z:site.z,r:1.57,a:home?.a??0}
  const solid=[tent,...obstacles]
  const anchor=hearth||{x:-1.8,z:2.1}
  const free=(p,r)=>solid.every(o=>clear(p,o,r))&&barriers.every(b=>{
   const side=abs(sin(b.a))>.5
   return abs(p.x-b.x)>(side?b.d:b.w)*.5+r||abs(p.z-b.z)>(side?b.w:b.d)*.5+r
  })
  // Players can vault intact defenses. Don't strand a saved hearth outside its
  // own perimeter, but never place either the fire or player in a solid piece.
  const permanent=solid.filter(o=>!o.barrierId)
  const walk=reachable([...permanent,{...anchor,r:.56}])
  const sight=(a,b,blocking)=>blocking.every(o=>{
   const dx=b.x-a.x,dz=b.z-a.z
   const t=min(1,max(0,((o.x-a.x)*dx+(o.z-a.z)*dz)/(dx*dx+dz*dz)))
   return clear({x:a.x+t*dx,z:a.z+t*dz},o,.08)
  })
  function exit(h){
   // A short walk from burning coals and enough room to dodge in at least one direction.
   for(const blocking of barriers.length?[solid,permanent]:[solid])
   for(const distance of [2.25,1.65,2.67,1.15,1.02])for(let i=0;i<32;i++){
    const a=i*tau/32+.58,p={x:h.x+sin(a)*distance,z:h.z+cos(a)*distance}
    if(hypot(p.x,p.z)<19.1&&walk(p.x,p.z)&&free(p,distance<1.1?.39:.52)&&sight(h,p,blocking))return p
   }
  }
  let spawn
  const pit=place(anchor,.56,p=>free(p,.52)&&(spawn=exit(p)))
  if(!pit||!spawn)return null
  const fire={...pit,r:.56}
  occupied.push(tent,fire,{...spawn,r:1.23})
  const radius=min(20,max(6,...occupied.map(o=>hypot(o.x,o.z)+o.r+.5)))
  return {items,tent,fire,spawn,obstacles,occupied,radius,barriers}
 }
 // Keep one draw call for the entire perimeter, regardless of how many pieces
 // are being attacked. Always deform from the original data, so a retry is exact.
 function bindDefenses(mesh,sections){
  const {position,color,normal}=mesh.geometry.attributes
  const xyz=position.array.slice(),rgb=color.array.slice(),norm=normal.array.slice()
  for(const attr of [position,color,normal])attr.setUsage(THREE.DynamicDrawUsage)
  mesh.geometry.computeBoundingSphere()
  mesh.geometry.boundingSphere.radius+=3
  let standing=sections.length-1
  return (barriers,time=0)=>{
   let changed=false
   for(const b of barriers){
    const part=sections[b.barrierId]
    if(!part)continue
    const damage=b.max>0&&Number.isFinite(b.hp)?max(0,min(1,1-b.hp/b.max)):0
    const flash=min(1,max(0,b.flash||0)/.24)
    const fall=b.hp===0?min(1,max(0,b.broken||0)/.72):0
    if(part.damage===damage&&part.flash===flash&&!flash&&part.fall===fall)continue
    const {start,end,x,z,lift,nx,nz}=part
    if(part.fall===1&&fall<1)standing++
    if(part.fall<1&&fall===1)standing--
    part.damage=damage;part.flash=flash;part.fall=fall
    changed=true
    if(fall===1){
     // Degenerate triangles cast no shadows. Nearby intact sections stay visible.
     position.array.fill(0,start,end)
     continue
    }
    const wobble=flash*.075*sin(time*56+b.barrierId)
    const angle=damage*.11+wobble+min(1,fall*fall*2.1)*1.43
    const c=cos(angle),s=sin(angle),sink=max(0,fall-.55)**2*4
    const shade=1-damage*.58
    for(let i=start;i<end;i+=3){
     const h=xyz[i+1]-lift,side=(xyz[i]-x)*nx+(xyz[i+2]-z)*nz
     const shift=(c-1)*side+s*h
     position.array[i]=xyz[i]+nx*shift
     position.array[i+1]=lift+c*h-s*side-sink
     position.array[i+2]=xyz[i+2]+nz*shift
     const dot=norm[i]*nx+norm[i+2]*nz,tilt=(c-1)*dot+s*norm[i+1]
     normal.array[i]=norm[i]+nx*tilt
     normal.array[i+1]=c*norm[i+1]-s*dot
     normal.array[i+2]=norm[i+2]+nz*tilt
     color.array[i]=rgb[i]*shade+flash*.85
     color.array[i+1]=rgb[i+1]*shade+flash*.24
     color.array[i+2]=rgb[i+2]*shade+flash*.055
    }
   }
   if(changed){
    mesh.visible=mesh.castShadow=standing>0
    position.needsUpdate=color.needsUpdate=normal.needsUpdate=true
   }
  }
 }
 // Furniture stays in the two existing opaque and roof batches. Cache a
 // pristine slice only on the first hit and upload only that object's range.
 function bindFurniture(objects){
  if(!objects.size)return ()=>{}
  function update(part,damage,flash,fall,time){
   if(part.damage===damage&&part.flash===flash&&part.fall===fall&&(!flash||part.time===time))return
   part.damage=damage;part.flash=flash;part.fall=fall;part.time=time
   const shake=.05*flash*sin(58*time+part.x+part.z)
   const sink=min(1,fall*fall*2),width=1-fall**5,base=part.lift-.32*fall**4
   const scale=(1-.07*damage)*(1-.94*sink),shade=1-.54*damage
   for(const slice of part.slices){
    const {start,end,position,color}=slice
    const pos=position.array,col=color.array
    if(!slice.xyz){
     slice.xyz=pos.slice(start,end)
     slice.rgb=col.slice(start,end)
    }
    const {xyz,rgb}=slice
    if(!damage&&!flash&&!fall){
     pos.set(xyz,start);col.set(rgb,start)
     slice.xyz=slice.rgb=null
    }else if(fall===1){
     // Zero-area triangles leave no silhouette in the colour or shadow pass.
     pos.fill(0,start,end)
    }else{
     for(let i=start,j=0;i<end;i+=3,j+=3){
      const h=xyz[j+1]-part.lift,shift=h*(shake+.04*damage+.11*sink)
      pos[i]=part.x+(xyz[j]-part.x)*width+shift*part.nx
      pos[i+1]=base+h*scale
      pos[i+2]=part.z+(xyz[j+2]-part.z)*width+shift*part.nz
      col[i]=rgb[j]*shade+flash*.86
      col[i+1]=rgb[j+1]*shade+flash*.25
      col[i+2]=rgb[j+2]*shade+flash*.06
     }
    }
    for(const attr of [position,color]){
     // A culled batch can spend many frames waiting for the next GPU upload.
     if(!attr.updateRanges.some(r=>r.start===start))attr.addUpdateRange(start,end-start)
     attr.needsUpdate=true
    }
   }
  }
  return (states,time=0)=>{
   if(!states?.length){
    for(const part of objects.values())update(part,0,0,0,time)
    return
   }
   for(const b of states){
    if(b.kind!=='furniture')continue
    const part=objects.get(b.objectId)
    if(!part)continue
    const damage=b.max>0?min(1,max(0,1-b.hp/b.max)):0
    const flash=min(1,max(0,b.flash||0)/.24)
    const fall=b.hp===0?min(1,max(0,b.broken||0)/.65):0
    update(part,damage,flash,fall,time)
   }
  }
 }
 // Furniture, translucent roofs and destructible barriers share the
 // original layout frame, with one batch per material or animation group.
 function create(plan){
  const T=THREE,root=new T.Group(),V=(...v)=>new T.Vector3(...v)
  const batch=()=>({pos:[],color:[],index:[],slices:[]})
  const lower=batch(),upper=batch(),boxGeo=new T.BoxGeometry(),stoneGeo=new T.DodecahedronGeometry(1,0)
  const defenses=batch(),sections=[],objects=new Map()
  const local=new T.Matrix4(),global=new T.Matrix4(),up=V(0,1,0),u=V(),tone=new T.Color()
  const tube=new Map(),zero=new T.Quaternion()
  let p,paint,canopy=false
  const rgb=(color,k=1)=>{
   tone.set(color).multiplyScalar(k)
   if(paint){
    const l=Math.sqrt(min(1,.24*tone.r+.65*tone.g+.11*tone.b)),white=paint==='white'
    const value=white?.31+.67*l:.006+.053*l
    tone.setRGB(value*(white?1.02:.89),value,value*(white?.953:1.08))
   }
  }
  function shape(key,make,pt,s,c,q=zero){
   const geo=key==='box'?boxGeo:make(),a=geo.attributes.position
   const out=p.barrierId?defenses:canopy&&pt[1]>1.74?upper:lower
   const n=out.pos.length/3
   local.compose(V(...pt),q,s).premultiply(global)
   rgb(c)
   for(let i=0;i<a.count;i++){
    u.fromBufferAttribute(a,i).applyMatrix4(local)
    out.pos.push(u.x,u.y,u.z);out.color.push(tone.r,tone.g,tone.b)
    if(!geo.index)out.index.push(n+i)
   }
   if(geo.index)for(const i of geo.index.array)out.index.push(n+i)
  }
  function box(x,y,z,w,h,d,c,rot=0,rz=0){
   shape('box',null,[x,y,z],V(w,h,d),c,rot||rz?new T.Quaternion().setFromEuler(new T.Euler(0,rot,rz)):zero)
  }
  function blob(x,y,z,w,h,d,c){shape('stone',()=>stoneGeo,[x,y,z],V(w,h,d),c)}
  function rod(a,b,r,c,r2=r,n=10){
   const d=V(...b).sub(V(...a)),h=d.length()
   if(h<.00001||!r)return
   const sides=min(n,8),ratio=Math.round(16*r2/r)/16,key=sides+'/'+ratio
   if(!tube.has(key))tube.set(key,new T.CylinderGeometry(ratio,1,1,sides))
   shape('rod',()=>tube.get(key),V(...a).addScaledVector(d,.5).toArray(),V(r,h,r),c,new T.Quaternion().setFromUnitVectors(up,d.normalize()))
  }
  function log(a,b,r){rod(a,b,r,'#895336',r*.96,8)}
  function tri(a,b,c,color,gain=1){
   const out=p.barrierId?defenses:canopy&&a[1]>1.74?upper:lower
   rgb(color,gain)
   for(const v of [a,b,c]){
    u.fromArray(v).applyMatrix4(global)
    out.index.push(out.pos.length/3)
    out.pos.push(u.x,u.y,u.z);out.color.push(tone.r,tone.g,tone.b)
   }
  }
  function quad(a,b,c,d,t,k){tri(a,b,c,t,k);tri(a,c,d,t,k)}
  function stoneMesh(id,x,y,z,r=0){
   const {faces,tint}=Stones.data(id)
   const transform=([a,b,c])=>{const [dx,dz]=rotate(a,c,r);return [x+dx/4,y+b/4,z+dz/4]}
   for(const [a,b,c] of faces)tri(transform(a),transform(b),transform(c),tint)
  }
  const w={tri,quad,rod,box,blob,stoneMesh}
  const timberStyles=['roundTable','lowTable','longTable','stool','campChair','armchair']
  function timberFurniture(type){
 const oak='#ab6435',walnut='#8d4b26',honey='#d89750',pale='#e0a55e',brass='#dfb35c',iron='#42413a'
 const sides=[-1,1]
 function beam(a,b,w,d,c){
  const axis=V(...b).sub(V(...a)),p=V(...a).lerp(V(...b),.5)
  shape('box',()=>new T.BoxGeometry(),p.toArray(),V(w,axis.length(),d),c,
   new T.Quaternion().setFromUnitVectors(V(0,1,0),axis.normalize()))
 }
 function disk(y,r,thickness){
  const layer=(base,top,a,b,c)=>rod([0,base,0],[0,top,0],a,c,b,r>.4?40:24)
  layer(y-thickness,y-.019,r-.012,r,oak)
  layer(y-.019,y-.011,r,r,walnut)
  layer(y-.011,y,r,r-.012,honey)
  const n=r>.4?7:3
  for(let i=1;i<n;i++){
   const z=r*(2*i/n-1)
   box(0,y,z,2*Math.sqrt((r-.013)**2-z*z),.002,.004,walnut)
  }
 }
 if(type==='roundTable'){
  disk(.76,.6,.064)
  rod([0,.055,0],[0,.69,0],.099,walnut,.073)
  for(const y of [.092,.535,.604])rod([0,y,0],[0,y+.039,0],.112,oak,.112)
  for(const sign of sides){
   box(0,.665,0,.94,.066,.078,oak,sign*PI/4)
   for(const side of sides){
    const x=sign*.31,z=side*.31
    box(x*.5,.054,z*.5,.462,.074,.085,walnut,-sign*side*PI/4)
    box(x,.019,z,.089,.038,.089,oak,PI/4)
    beam([x*.79,.087,z*.79],[0,.32,0],.061,.064,oak)
   }
  }
 }
 if(type==='lowTable'||type==='longTable'){
  const low=type==='lowTable',h=low?.38:.8,w=low?1.25:2.25,d=low?.75:.9,t=low?.046:.068
  const n=low?5:6,end=low?.045:.084,leg=low?.481:.808
  for(let i=0;i<n;i++)box(0,h-t*.5,d*((i+.5)/n-.5),w-2*end-.004,t,d/n-.006,
    low?(i%2?'#994f29':'#a45a2f'):(i%2?pale:honey))
  for(const sign of sides){
   const x=sign*leg
   box(sign*(w-end)*.5,h-t*.5,0,end,t,d,low?walnut:oak)
   box(x,h-t-.033,0,.096,.067,d-.11,walnut)
   if(low){
    for(const side of sides){
     const u=x+.026*side
     beam([u,.028,.284*side],[u,.31,-.274*side],.048,.063,oak)
    }
    rod([x,.169,0],[x+.069*sign,.169,0],.021,brass)
   }else{
    box(x,.381,0,.137,.642,.157,walnut)
    box(x,.065,0,.152,.09,.736,oak)
    for(const side of sides){
     box(x,.024,side*.292,.141,.048,.127,walnut)
     beam([x,.29,0],[x,.681,.309*side],.078,.08,oak)
    }
    box(x+.115*sign,.293,0,.039,.202,.109,walnut)
   }
  }
  box(0,low?.169:.292,0,leg*2+(low?.121:.325),low?.046:.107,low?.042:.088,oak)
  if(!low){
   box(.52,.804,0,.34,.008,.9,'#32615a')
   for(const side of sides){
    box(.52,.735,.45*side,.34,.142,.008,'#32615a')
    for(const y of [.685,.703])box(.52,y,.455*side,.34,.008,.003,'#f1dfad')
   }
  }
 }
 if(type==='stool'){
  disk(.45,.25,.056)
  const leg=(i,h,r)=>[r*sin(tau*i/3),h,r*cos(tau*i/3)]
  for(let i=0;i<3;i++){
   rod(leg(i,.005,.21),leg(i,.423,.139),.03,oak,.042,10)
   rod(leg(i,.16,.184),leg(i+1,.16,.184),.017,walnut,.017,7)
   rod(leg(i,.32,.155),leg(i,.355,.15),.045,walnut,.045,10)
   rod(leg(i,.449,.136),leg(i,.451,.136),.019,walnut,.019,8)
  }
 }
 if(type==='campChair'){
  for(const side of sides){
   const x=.267*side
   beam([x,.022,.285],[x,.427,-.178],.045,.057,walnut)
   beam([x-.05*side,.022,-.258],[x-.05*side,.42,.224],.045,.057,oak)
   beam([x,.36,-.16],[x,.936,-.29],.046,.058,oak)
   box(x,.391,.034,.059,.048,.478,walnut)
   rod([x,.249,.026],[x+.034*side,.249,.026],.023,iron)
   rod([x+.03*side,.249,.026],[x+.039*side,.249,.026],.013,brass)
   rod([-.27,.12,.164*side],[.27,.12,.164*side],.022,oak)
  }
  for(let i=0;i<5;i++)box(0,.432,.279-i*.099,.598,.036,.091,i%2?honey:oak)
  for(let i=0;i<3;i++){
   const y=.64+i*.115,z=-.18-i*.026
   box(0,y,z,.65,.099,.041,i===1?oak:honey)
   for(const x of [-.267,.267])rod([x,y,z+.019],[x,y,z+.024],.012,brass,.012,8)
  }
 }
 if(type==='armchair'){
  for(const side of sides){
   const x=side*.331
   box(x,.306,.258,.069,.612,.087,walnut)
   beam([x,.041,-.373],[x,.425,.263],.078,.097,oak)
   box(x,.378,0,.07,.071,.56,walnut)
   beam([x,.37,-.144],[x,.62,-.25],.066,.079,oak)
   box(x,.645,.051,.188,.056,.698,honey)
   for(const z of [-.237,.257])rod([x,.672,z],[x,.675,z],.012,walnut,.012,8)
  }
  box(0,.384,.302,.688,.075,.058,oak)
  for(let i=0;i<6;i++)box(0,.437,.282-i*.094,.611,.046,.086,i%2?oak:'#b97440')
  for(const y of [.538,.958])box(0,y,-.251-(y-.538)*.27,.697,.064,.058,walnut)
  for(let i=-3;i<=3;i++){
   const top=1.183-i*i*.014
   beam([i*.081,.435,-.171],[i*.11,top,-.171-.27*(top-.435)],.077,.049,i%2?oak:honey)
   for(const y of [.538,.958]){
    const x=i*(.081+.029*(y-.435)/(top-.435)),z=-.171-.27*(y-.435)
    rod([x,y,z+.019],[x,y,z+.031],.009,brass,.009,7)
   }
  }
 }
}

  function standard(type){
    const light='#cf8d4d',dark='#6e4025',gold='#ebbc63',metal='#34403b'
 if(type==='deck'){
  for(let i=0;i<8;i++){
   box(i*.25-.875,0,0,.24,.07,1.99,i%3?'#b27c4c':'#c1884f')
   for(let z of [-.88,.88])box(i*.25-.875,.04,z,.034,.01,.034,metal)
  }
 }
 if(type==='wall'){
  for(let i=0;i<8;i++)log([-.98,.1+i*.195,0],[.98,.1+i*.195,0],.107)
  for(let x of [-.84,.84])box(x,.79,.087,.105,1.62,.075,dark)
 }
 if(type==='fence'){
  for(const x of [-.88,0,.88])box(x,.56,0,.12,1.12,.13,dark)
  for(const y of [.32,.79])box(0,y,.081,1.98,.139,.07,light)
 }
 if(type==='tarp'){
  // A continuous fly with a shallow catenary ridge, reinforced seams,
  // tension straps and four corner posts. Nothing splits the dining space.
  const at=(x,z)=>[x,2.25+.61*(1-abs(x)/2)-.13*(1-z*z/4),z]
  for(const x of [-1.92,1.92])for(const z of [-1.92,1.92]){
   rod([x,0,z],[x,2.3,z],.053,dark,.047)
   for(const y of [.06,2.17,2.25])rod([x,y,z],[x,y+.055,z],.059,'#485248')
   rod([x,1.83,z],[x*.81,2.32,z],.03,dark)
  }
  for(let i=-8;i<8;i++)for(let j=-8;j<8;j++){
   const x=i/4,z=j/4,a=at(x,z),b=at(x+.25,z),c=at(x+.25,z+.25),d=at(x,z+.25)
   const trim=i===-8||i===7||j===-8||j===7
   quad(a,b,c,d,trim?'#4c6151':i===-1||i===0?'#f0ac53':i%2?'#d78a3a':'#db9141')
   if(i%4===0||i===7)rod(a,d,.012,'#f5c772')
   if(j===-8||j===7)rod(...(j===-8?[a,b]:[d,c]),.023,'#43503e')
  }
 }
 if(type==='roof'){
  for(let x of [-.94,.94])for(let z of [-.94,.94])rod([x,0,z],[x,2.13,z],.045,dark)
  for(let k=0;k<8;k++){
   let x=k/4-1,y=x=>2.15+.34*(1-abs(x))
   quad([x,y(x),-1],[x,y(x),1],[x+.25,y(x+.25),1],[x+.25,y(x+.25),-1],k%2?'#ffd992':'#da7041')
  }
  for(let z of [-.98,.98])for(let x of [-1,1])rod([0,2.48,z],[x,2.13,z],.037,dark)
 }
 if(type==='table'||type==='bench'){
  let bench=type==='bench',d=bench?.46:.96,h=bench?.45:.82,n=bench?2:4
  for(let x of [-.59,.59])for(let z of [-1,1])box(x,h/2,z*(d/2-.09),.105,h,.105,dark)
  for(let i=0;i<n;i++)box(0,h,(i+.5)*d/n-d/2,1.48,.085,d/n-.012,i%2?light:'#b87742')
  if(bench){
   for(let x of [-.59,.59])box(x,.6,-.19,.08,.62,.08,dark)
   box(0,.81,-.19,1.48,.22,.075,light)
  }else{
   box(.3,h+.06,0,.48,.02,.74,'#368682')
   for(let i=0;i<3;i++)box(.3,h+.076,.23+i*.04,.48,.008,.02,'#f9e9b9')
   rod([-.603,h+.05,.338],[-.603,h+.2,.338],.095,'#ffdda1')
   // The coffee is a separate finish from the timber frame.
   rod([-.603,h+.2,.338],[-.603,h+.21,.338],.078,'#402e27')
  }
 }
 if(timberStyles.includes(type))timberFurniture(type)
 if(type==='chest'){
  box(0,.31,0,.96,.6,.7,'#8b4b26')
  for(let i=0;i<4;i++)box(0,.64,i*.18-.27,.98,.09,.174,light)
  for(let x of [-.34,.34])box(x,.35,0,.089,.713,.744,metal)
  box(0,.53,.37,.18,.17,.032,gold)
 }
 if(type==='light'){
  rod([0,0,0],[0,1.7,0],.052,dark)
  rod([0,0,0],[0,.12,0],.21,metal)
  for(let h of [1.68,2.12])box(0,h,0,.39,.083,.39,metal)
  box(0,1.9,0,.28,.39,.28,'#ffe49c')
  for(let x of [-.15,.15])for(let z of [-.15,.15])box(x,1.9,z,.035,.41,.035,metal)
  rod([0,2.15,0],[0,2.36,0],.29,metal,.035,4)
 }
 if(type==='plant'){
  rod([0,.02,0],[0,.42,0],.21,'#a34828',.312,10)
  rod([0,.35,0],[0,.43,0],.34,'#d77740',.34,10)
  for(let j=0;j<9;j++){
   const x=.224*sin(j*2.4),z=.224*cos(j*2.4)
   blob(x,.54,z,.15,.165,.119,j%2?'#528742':'#6ca146')
   blob(x,.67+(j%3)*.044,z,.087,.073,.085,['#ffc24d','#fff4c5','#f75b3c'][j%3])
  }
 }

  }
  function custom(){
   let top=0
   for(const b of p.blocks){
    const [i,j,k,m,id,r]=b,[w,h,d]=Stones.size(b)
    const x=(i+(w-1)/2-p.cx)/4,z=(k+(d-1)/2-p.cz)/4,y=(j+h/2)/4
    top=max(top,y+h/8)
    paint=m?null:p.paint
    if(m===1)stoneMesh(id,x,y,z,r)
    else box(x,y,z,.248,.248,.248,m?'#727e88':(i+k)%2?'#b97743':'#b8773f')
   }
   paint=null
   if(p.role==='grill'){
    box(0,top+.028,0,1,.056,.94,'#363835')
    for(let k=-6;k<=6;k++)box(k*.072,top+.153,0,.014,.016,.93,'#73776e')
   }
  }
  function furnishing(){
   const k=p.type
   if(k==='custom')return custom()
   if(k==='cottage')return Cottage(w,{},false,()=>{},p.w,p.d)
   if(k==='farm')return FarmModel(w,p)
   if(k==='bed'){
    box(0,.106,0,1.42,.192,2.24,'#765433');box(0,.245,.06,1.33,.109,2.03,'#607868')
    box(0,.36,-.73,.83,.162,.48,'#fff0cc')
   }else if(k==='stump')rod([0,0,0],[0,.46,0],.33,'#754529')
   else if(k==='logs'){
    for(const z of [-.5,0,.5])for(const y of [.13,.38])log([-.46,y,z],[.46,y,z],.124)
   }else if(k==='stove'){
    box(0,.14,0,.46,.27,.38,'#bd5438');rod([0,.27,0],[0,.33,0],.15,'#393f42')
   }else if(k==='bucket'||k==='tank'){
    const h=k==='tank'?1.03:.39,r=k==='tank'?.424:.192
    for(let i=0;i<14;i++){
     const a=i*tau/14
     box(sin(a)*r,h/2,cos(a)*r,.45*r,h,.046,i%2?'#b97a43':'#a26336',a)
    }
    for(const y of [.17,.84])rod([0,h*y,0],[0,h*y+.04,0],r+.03,'#383b35',r+.03,14)
    rod([0,h*.83,0],[0,h*.9,0],r-.015,'#40959a')
   }else if(Object.hasOwn(rare,k))salvage(w,k)
   else if(Layout.craftTypes.includes(k))workshop(w,k)
   else if(Ironwork.has(k))Ironwork.draw(w,p,{})
   else if(['sauna','coldBath','goemon','hammock','vineChair','vineShelf','vineBed'].includes(k))spa(w,p)
   else standard(k)
  }
  function frame(){
   const {w,d}=p
   for(const s of [-1,1])for(const t of [-1,1])box(w*.4*s,.2,d*.4*t,.07,.4,.07,'#775039')
   box(0,.429,0,w*.93,.08,d*.92,'#bd834d')
  }
  const items=plan?.items||[],decks=items.filter(o=>o.type==='deck')
  for(p of items){
   canopy=['roof','tarp','cottage','fireStove','sauna'].includes(p.type)
   paint=p.paint
   const lift=p.type==='deck'?.04:decks.some(d=>abs(p.x-d.x)<=1&&abs(p.z-d.z)<=1)?.075:.004
   global.makeRotationY(p.a).setPosition(p.x,lift,p.z)
   if(p.barrierId){
    const start=defenses.pos.length,axis=p.a+(p.d>p.w?PI/2:0)
    if(p.incomplete||start>390000)box(0,p.height/2,0,p.w,p.height,p.d,'#895336')
    else furnishing()
    sections[p.barrierId]={start,end:defenses.pos.length,x:p.x,z:p.z,lift,nx:sin(axis),nz:cos(axis),damage:0,flash:0,fall:0}
    continue
   }
   // Reserve a low-detail fallback for oversized imported saves on mobile.
   const lo=lower.pos.length,hi=upper.pos.length
   if(p.incomplete||(lower.pos.length+upper.pos.length)>610000){
    if(['deck','roof','tarp','cottage','farm','fireStove'].includes(p.type)){
     box(0,['tarp','roof','fireStove'].includes(p.type)?2.2:0,0,p.w,.06,p.d,'#a56430')
    }else frame()
   }else furnishing()
   if(p.objectId){
    objects.set(p.objectId,{x:p.x,z:p.z,lift,nx:sin(p.a),nz:cos(p.a),damage:0,flash:0,fall:0,slices:[]})
    if(lo<lower.pos.length)lower.slices.push({id:p.objectId,start:lo,end:lower.pos.length})
    if(hi<upper.pos.length)upper.slices.push({id:p.objectId,start:hi,end:upper.pos.length})
   }
  }
  for(const primitive of [boxGeo,stoneGeo,...tube.values()])primitive.dispose()
  root.userData.syncBarriers=()=>{}
  for(const data of [lower,upper,defenses]){
   if(!data.index.length)continue
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(data.pos,3))
   geo.setAttribute('color',new T.Float32BufferAttribute(data.color,3))
   geo.setIndex(data.index);geo.computeVertexNormals()
   const roof=data===upper
   const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,transparent:roof,opacity:roof?.26:1,depthWrite:!roof})
   const mesh=new T.Mesh(geo,mat)
   mesh.receiveShadow=true;mesh.castShadow=!roof
   if(data===defenses)root.userData.syncBarriers=bindDefenses(mesh,sections)
   if(data.slices.length){
    const {position,color}=geo.attributes
    position.setUsage(T.DynamicDrawUsage);color.setUsage(T.DynamicDrawUsage)
    geo.computeBoundingSphere()
    geo.boundingSphere.radius+=1
    for(const {id,start,end} of data.slices)objects.get(id).slices.push({start,end,position,color})
   }
   root.add(mesh)
  }
  root.userData.syncObjects=bindFurniture(objects)
  root.userData.dispose=()=>{for(const c of root.children){c.geometry.dispose();c.material.dispose()}}
  return root
 }

 // YAEI shared model data. Only geometry routines are carried over. No state,
 // auth, simulation, editor commands or main-game dependencies run in this file.
 const catalog={"tv":[0.85,0.65],"microwave":[0.66,0.48],"radio":[0.48,0.26],"fridge":[0.79,0.75],"washer":[0.72,0.76],"fan":[0.58,0.4],"heater":[0.6,0.42],"toaster":[0.38,0.26],"kettle":[0.35,0.26],"riceCooker":[0.36,0.37],"mixer":[0.35,0.28],"coffeeMaker":[0.37,0.31],"vacuum":[0.75,0.7],"iron":[0.35,0.22],"hairDryer":[0.34,0.28],"clock":[0.3,0.16],"phone":[0.36,0.29],"boombox":[0.67,0.24],"turntable":[0.5,0.42],"camera":[0.18,0.2],"computer":[0.54,0.62],"gameConsole":[0.4,0.38],"guitarAmp":[0.58,0.32],"projector":[0.58,0.38],"sewingMachine":[0.56,0.28],"RFpiano":[1.5,0.75],"RFthrone":[1,1],"RFrocker":[0.75,1.25],"RFsofa":[2,1],"RFcanopy":[2,2.25],"RFhammock":[2.5,1],"RFegg":[1.25,1.25],"RFtub":[1.5,1.5],"RFbilliards":[2.5,1.5],"RFchess":[1,1],"RFbookcase":[1.5,0.5],"RFvanity":[1.25,0.75],"RFtrunk":[1,0.75],"RFglobe":[1,1],"RFscreen":[2,0.75],"RFcart":[1,0.75],"RFbonsai":[1,1],"RFstove":[1,1],"RFwine":[1.25,0.75],"RFdesk":[1.5,0.75],"RFharp":[1,0.75],"RFtelescope":[1.5,1.5],"RFeasel":[1,0.75],"RFfountain":[1.5,1.5],"RFparasol":[2.5,2.5],"RFloom":[1.25,1],"RFwheel":[1.25,0.75],"RFmarimba":[1.5,0.75],"RFdrums":[2,1.5],"RFcello":[1,0.75],"RFshogi":[1.5,2],"RFdart":[1,0.75],"RFfoosball":[1.75,1.5],"RFswing":[2.25,1.5],"RFgreenhouse":[2,1.5],"RFterrarium":[1,0.75],"RFsailboat":[1.5,0.75],"RFchimes":[1.5,0.75],"RFtea":[1.25,1],"RFpottery":[1,1],"purifier":[0.46,0.38],"iceShaver":[0.42,0.37],"dehydrator":[0.52,0.47],"sealer":[0.52,0.41],"footBath":[0.56,0.53],"massager":[0.9,1.22],"dehumidifier":[0.45,0.35],"growLamp":[0.8,0.44],"sprinkler":[0.62,0.56],"wormBin":[0.52,0.47],"nutMill":[0.36,0.35],"steamPot":[0.55,0.44],"synthesizer":[1.14,0.48],"planetarium":[0.5,0.48],"pinball":[0.72,1.38],"slatCounter":[2,0.95],"timberSink":[1.3,0.9],"jarShelf":[1.2,0.55],"herbRail":[1.6,0.65],"clothesLine":[2.4,0.95],"bootStand":[1.1,0.65],"sawBench":[1.8,0.8],"gearBoard":[1.5,0.85],"campDiner":[2,0.9],"spoolDesk":[0.85,0.85],"canvasSeat":[0.85,0.9],"canopyBench":[2.1,1.1],"lodgeSettle":[1.9,0.9],"lodgeTable":[2.1,1],"lodgeHutch":[1.45,0.72],"lakeChair":[0.96,1.08],"lakeBoat":[2.25,0.94],"lakeRack":[2.1,1],"astroChair":[1.04,1],"astroTable":[1.5,1.5],"astroBed":[2.4,1.36],"fireStove":[1.7,1.7],"ironTable":[1.5,0.9],"ironGriddle":[1.15,0.75],"woodStove":[0.75,0.65],"ironLantern":[0.8,0.45],"sauna":[4,4],"coldBath":[2.5,2.5],"goemon":[2.5,2.5],"hammock":[3.5,1.5],"bucket":[0.5,0.5],"vineChair":[1.25,1.25],"vineShelf":[1.75,0.75],"vineBed":[2.25,1.25],"cottage":[4,4],"tank":[1,1],"shelter":[4.5,4],"fire":[1.7,1.7],"logs":[1,1.5],"stump":[0.9,0.9],"stove":[0.5,0.5],"bed":[1.7,2.5],"deck":[2,2],"wall":[2,0.25],"roof":[2,2],"tarp":[4,4],"table":[1.5,1],"bench":[1.5,0.5],"chest":[1,0.75],"roundTable":[1.2,1.2],"lowTable":[1.25,0.75],"longTable":[2.25,0.9],"stool":[0.5,0.5],"campChair":[0.65,0.65],"armchair":[0.85,0.8],"light":[0.5,0.5],"plant":[0.75,0.75],"farm":[1.75,1.25]}
 const Layout={rotate,craftTypes:["slatCounter","timberSink","jarShelf","herbRail","clothesLine","bootStand","sawBench","gearBoard","campDiner","spoolDesk","canvasSeat","canopyBench","lodgeSettle","lodgeTable","lodgeHutch","lakeChair","lakeBoat","lakeRack","astroChair","astroTable","astroBed"]}
 const rare=Object.fromEntries(["tv","microwave","radio","fridge","washer","fan","heater","toaster","kettle","riceCooker","mixer","coffeeMaker","vacuum","iron","hairDryer","clock","phone","boombox","turntable","camera","computer","gameConsole","guitarAmp","projector","sewingMachine","RFpiano","RFthrone","RFrocker","RFsofa","RFcanopy","RFhammock","RFegg","RFtub","RFbilliards","RFchess","RFbookcase","RFvanity","RFtrunk","RFglobe","RFscreen","RFcart","RFbonsai","RFstove","RFwine","RFdesk","RFharp","RFtelescope","RFeasel","RFfountain","RFparasol","RFloom","RFwheel","RFmarimba","RFdrums","RFcello","RFshogi","RFdart","RFfoosball","RFswing","RFgreenhouse","RFterrarium","RFsailboat","RFchimes","RFtea","RFpottery","purifier","iceShaver","dehydrator","sealer","footBath","massager","dehumidifier","growLamp","sprinkler","wormBin","nutMill","steamPot","synthesizer","planetarium","pinball"].map(k=>[k,true]))
 const Farm={coffee:42},sprays={sprayBlack:true,sprayWhite:true}
 // A collected rock is indivisible. Its ID fixes the original shape, size and colour.
const Stones=(()=>{
 const profiles=[
  ['平石',2,1,2],['丸石',1,1,1],['長石',3,1,1],['立石',1,2,1],['塊石',2,2,2],['楕円石',2,1,1]
 ]
 const cache=new Map()
 function profile(id){return profiles[(id-1)%profiles.length]}
 function size(b){
  if(b[3]!==1)return [1,1,1]
  const [,x,y,z]=profile(b[4]);return b[5]%2?[z,y,x]:[x,y,z]
 }
 function intersects(a,b){
  const u=size(a),v=size(b)
  return u.every((n,i)=>a[i]+n>b[i]&&a[i]<b[i]+v[i])
 }
 function data(id){
  if(cache.has(id))return cache.get(id)
  let seed=id*3413
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const [,w,h,d]=profile(id),tint=['#777e7b','#927c64','#676e75','#8d907f','#858184'][id%5]
  const rings=[],faces=[],n=9
  for(let j=0;j<4;j++){
   let points=[]
   for(let i=0;i<n;i++){
    const a=(i+j*.24+random()*.21)*2*Math.PI/n,r=[.67,1,.92,.49][j]*(.81+random()*.26)
    points.push([Math.cos(a)*r,[-.5,-.25,.19,.47][j]+(j===0?0:(random()-.5)*.16),Math.sin(a)*r])
   }
   rings.push(points)
  }
  const all=rings.flat()
  for(let i=0;i<3;i++){
   const arr=all.map(p=>p[i]),lo=Math.min(...arr),hi=Math.max(...arr)
   for(const p of all)p[i]=((p[i]-lo)/(hi-lo)-.5)*[w,h,d][i]
  }
  for(let i=0;i<n;i++){
   const k=(i+1)%n
   for(let j=0;j<3;j++){
    let a=rings[j],b=rings[j+1]
    faces.push([a[i],b[i],b[k]],[a[i],b[k],a[k]])
   }
   faces.push([[0,h/2,0],rings[3][k],rings[3][i]],[[0,-h/2,0],rings[0][i],rings[0][k]])
  }
  const result={faces,tint}
  cache.set(id,result);return result
 }
 function summary(id,r=0){
  const dims=size([0,0,0,1,id,r])
  return profile(id)[0]+' #'+id+'　'+dims.map(n=>n*25).join('×')+' cm'
 }
 return {data,summary,size,intersects,profile}
})()

 // 1.75 × 1.25 m. All geometry is local and batched with the surrounding camp.
function FarmModel(w,p){
 const {sin,cos,PI}=Math,{box,tri,rod}=w
 const crop=p.crop,stage=p.growth||0,wet=p.wet
 const colors={1:'#458956',2:'#996329',10:'#cf4433',19:'#2e8044',20:'#ed355d',21:'#add94b',22:'#e23e20',23:'#f78c27',24:'#95c82e',25:'#f3c238',26:'#326636',[Farm.coffee]:'#bb2931'}
 const earth=wet?'#483226':'#805335',ridge=wet?'#60412f':'#a36e45'
 const quad=(a,b,c,d,color)=>{tri(a,b,c,color);tri(a,c,d,color)}
 box(0,.042,0,1.6,.084,1.1,earth)
 // Faceted fieldstones, without advancing the world's random stream.
 function stone(x,z,i,side){
  const color=['#83786a','#998c77','#726c61','#a79783'][i%4]
  const rim=[],top=[],h=.125+.024*sin(i*4)
  for(let j=0;j<5;j++){
   const a=j*PI*.4+.38*sin(i),dx=cos(a)*(side?.069:.099),dz=sin(a)*(side?.104:.068)
   rim.push([x+dx,.012,z+dz])
   top.push([x+dx*.8,h+.018*cos(i+j),z+dz*.76])
  }
  for(let j=0;j<5;j++){
   const k=(j+1)%5
   quad(rim[j],top[j],top[k],rim[k],color)
   tri([x,h+.021,z],top[k],top[j],color)
  }
 }
 for(const s of [-1,1]){
  for(let i=0;i<9;i++)stone((i-4)*.19,s*.553,i+2+s,false)
  for(let i=0;i<5;i++)stone(s*.802,(i-2)*.192,i+6+s,true)
 }
 function leaf(x,y,z,a,len,width,lift,color){
  const dx=cos(a),dz=sin(a),origin=[x,y,z],tip=[x+dx*len,y+lift,z+dz*len]
  const mid=s=>[x+dx*len*.48-dz*width*s,y+lift*.61+.014,z+dz*len*.48+dx*width*s]
  quad(origin,mid(1),tip,mid(-1),color)
 }
 // Two compact coffee shrubs with paired glossy leaves. Ivory blossoms
 // along the wood give way to scarlet fruit at the same nodes.
 function coffee(x,z,angle){
  const scale=[.25,.53,.84,1][stage],height=.91*scale
  const apex=.13+height
  rod([x,.125,z],[x,apex,z],.022*scale,'#715136',.009*scale,6)
  for(let k=0;k<=stage;k++){
   const y=.13+height*(.33+.175*k),a=angle+k*1.56
   const len=(.237-.018*k)*scale
   for(const dir of [1,-1]){
    const dx=dir*cos(a),dz=dir*sin(a),heading=a+(dir<0?PI:0)
    const pt=(u,offset=0)=>[x+dx*len*u-dz*offset,y+u*.103*scale,z+dz*len*u+dx*offset]
    rod(pt(0),pt(1),.009*scale,'#61743b',.005*scale,4)
    for(const side of [-1,1]){
     leaf(...pt(.60),heading+side*1.16,.179*scale,.056*scale,-.022*scale,side===1?'#195032':'#33783f')
     leaf(...pt(1),heading+side*.45,.145*scale,.042*scale,.014*scale,k===stage?'#74a84d':'#276139')
    }
    if(stage<2||k>2)continue
    for(let t=0;t<3;t++){
     const [bx,by,bz]=pt(.29+.19*t,(t%2?.026:-.026)*scale)
     if(stage===2){
      for(let j=0;j<5;j++)leaf(bx,by,bz,a+j*PI*.4,.036,.013,.012,'#fff4d1')
     }else{
      const shade=['#be1929','#e84b2b','#a6182d'][t],ring=[]
      for(let j=0;j<5;j++)ring.push([bx+.031*cos(j*PI*.4),by-.018,bz+.031*sin(j*PI*.4)])
      for(let j=0;j<5;j++){
       const m=(j+1)%5
       tri([bx,by+.022,bz],ring[m],ring[j],shade)
       tri([bx,by-.055,bz],ring[j],ring[m],shade)
      }
     }
    }
   }
  }
  for(const dir of [-1,1])leaf(x,apex,z,angle+dir*PI/2,.13*scale,.04*scale,.073*scale,'#8cbb58')
 }
 function vegetable(x,b,a,size){
  const scale=size*(stage===1?.65:1),height=[.23,.09,.15,.55,.18,.32,.92,.11][crop-19]*scale
  const top=.13+height,ripe=stage===3
  const sprout=crop===19||crop===20||crop===21||crop===23
  const leafy=crop===21,stem=crop===25?.021:.009
  if(!sprout)rod([x,.127,b],[x,top,b],stem,'#65823d',stem*.65,5)
  const n=stage*3+1
  for(let i=0;i<n;i++){
   const theta=a+i*2.4,frac=i/n
   const y=sprout?.13:top-height*(.83-.8*frac)
   const lift=sprout?height*(.6+frac*.56):crop===25?.138*scale:.036*scale
   const span=(crop===25?.24:crop===26?.193:.149)*scale*(1-frac*.49)
   const width=(leafy?.097:crop===19||crop===26?.072:crop===23?.016:.039)*scale
   const color=(leafy?['#78ac37','#b8dd59','#cae979']:crop===19?['#277345','#499d45','#5aaf62']:['#3a712b','#659432','#83ab46'])[i%3]
   leaf(x,y,b,theta,span,width,lift,color)
   if(crop===19){
    leaf(x,y+.002,b,theta,span*.59,.009*scale,lift*.69,'#c2db71')
   }else if(leafy||crop===23){
    leaf(x,y,b,theta+.21,span*.91,width*.79,lift*.85,'#95c840')
   }
  }
  if(stage===1||crop===19||crop===21)return
  if(crop===20||crop===23){
   const r=(crop===20?.064:.043)*scale
   rod([x,.125,b],[x,.13+r,b],r,colors[crop],r*.68,8)
  }else if(crop===22){
   rod([x-.025,.1,b],[x-.025,.76,b],.011,'#a47747',.01,5)
   for(let j=0;j<3;j++){
    const dx=x+(j===1?-.081:.08),z=b+.053,y=top-(.08+j*.11)*scale
    const r=(ripe?.046:.027)*scale,c=ripe?j===1?'#f86e19':'#e5311e':'#a5ca3b'
    rod([x,y+.067,b],[dx,y+r,z],.005,'#6a8234',.004,4)
    rod([dx,y-r,z],[dx,y,z],.46*r,c,r,6)
    rod([dx,y,z],[dx,y+r,z],r,c,.45*r,6)
   }
  }else if(crop===24){
   for(let j=0;j<4;j++){
    const y=top-(.041+j*.038)*scale,d=j%2?.056:-.056
    rod([x,y,b],[x+d,y-.091*scale,b+.034],ripe?.023:.012,j%2?'#bad948':'#94ca36',.009,5)
   }
  }else if(crop===25){
   const y=top-height*.41,c=ripe?'#ffc929':'#99bc38'
   rod([x,y,b],[x+.097,y+.233*scale,b+.048],.052*scale,c,.036*scale,8)
   for(const dir of [-1,1])leaf(x,y,b,dir*.68,.111*scale,.048*scale,.15*scale,'#95bb3b')
   if(ripe)for(const d of [-1,0,1])rod([x,top,b],[x+d*.052,top+.114,b],.012,'#e3bd70',.003,4)
  }else if(crop===26){
   const r=ripe?.102:.052,y=.132+r*.71,z=b+.053
   for(let i=0;i<6;i++){
    const dx=x+r*.48*cos(i*PI/3),dz=z+r*.48*sin(i*PI/3)
    rod([dx,.13,dz],[dx,y+r*.62,dz],r*.57,i%2?'#386638':'#60872b',r*.4,5)
   }
   rod([x,y,z],[x+.013,y+r,b+.053],.016,'#c0993f',.012,4)
  }
 }
 for(let row=-1;row<=1;row++){
  const z=row*.329
  // Ridge profiles leave a narrow irrigation channel on either side.
  const profile=[[-.153,.081],[-.072,.129],[.072,.129],[.153,.081]]
  const left=profile.map(([d,y])=>[-.748,y,z+d])
  const right=left.map(([,y,v])=>[.748,y,v])
  for(let i=0;i<3;i++)quad(left[i],left[i+1],right[i+1],right[i],i===1?ridge:earth)
  quad(...left,earth);quad(...right,earth)
  if(wet)box(0,.086,z+.158,1.445,.005,.024,'#635c50')
  if(!colors[crop])continue
  if(crop===Farm.coffee){
   if(!row){coffee(-.36,-.05,.64);coffee(.36,.04,-.26)}
   continue
  }
  for(let col=0;col<4;col++){
   if((crop===22||crop===25||crop===26)&&(!row||crop===26&&col%2))continue
   const a=col*2.4+row*1.31,x=(col-(crop===26?1:1.5))*.344+.012*cos(a),b=z+.019*sin(a)
   if(!stage){
    box(x,.131,b,.057,.009,.037,'#39271b',a)
    box(x,.136,b,.021,.008,.012,'#dcbd75',a)
    continue
   }
   const size=[0,.39,.73,1][stage]*(.94+.06*sin(a))
   if(crop>=19){vegetable(x,b,a,size);continue}
   const tall=crop===1?.265:crop===2?.18:.094,y=.128+tall*size
   rod([x,.125,b],[x,y,b],.009,'#648038',.005,4)
   const count=stage===1?3:stage===2?5:8
   for(let j=0;j<count;j++){
    const h=.129+(y-.129)*(.18+j/count*.79)
    const color=crop===1?['#317352','#57914c','#8bb955']:crop===2?['#41632b','#62913c','#9eb749']:['#265d31','#368047','#73a944']
    leaf(x,h,b,a+j*2.4,(.164-j*.008)*size,(crop===1?.038:.059)*size,(.014+j*.011)*size,color[j%3])
   }
   if(stage!==3)continue
   if(crop===10){
    for(const s of [-1,1]){
     const dx=x+.082*s,dz=b+.063
     rod([dx,.141,dz],[dx,.206,dz],.011,s===1?'#df291c':'#fc5830',.039,6)
     leaf(dx,.206,dz,a,.043,.025,.016,'#629b3e')
    }
   }else if(crop===2){
    rod([x+.088,.129,b+.05],[x+.101,.167,b+.05],.045,'#be9250',.029,7)
    for(let j=0;j<5;j++)leaf(x,y,b,j*PI*.4,.046,.018,.018,'#e3c9f1')
   }else{
    rod([x,y-.01,b],[x,y+.101,b],.021,'#d9b7f3',.005,5)
   }
  }
 }
 // Slatted marker with a crop-coloured inset and two dark pegs.
 box(-.676,.25,-.476,.038,.458,.036,'#81512e')
 box(-.676,.442,-.459,.276,.13,.035,'#dba261')
 box(-.676,.442,-.439,.162,.086,.009,colors[crop]||'#916541')
 for(const x of [-.78,-.572])box(x,.442,-.438,.014,.014,.008,'#60462f')
}

 // Local metres. The porch faces +Z. The rear wall and floor stay in the
// cutaway so the camper, bed and contents still have a room around them.
function Cottage(w,s,open,split,width=4.5,depth=4){
 const {sin,cos,PI,hypot,atan2,min,max,round}=Math
 const room=width!==4.5||depth!==4,X=room?width/2-.31:1.925,Z=depth/2
 const dz=Z-2,dy=room?-.095:0
 // Shift entire bays to the ends of a longer room. The joinery, entryway
 // and stairs keep their real dimensions instead of stretching with it.
 let origin=0
 const point=([x,y,z])=>[x,y+dy,z+origin]
 const box=(x,y,z,...args)=>w.box(x,y+dy,z+origin,...args)
 const rod=(a,b,...args)=>w.rod(point(a),point(b),...args)
 const quad=(a,b,c,d,...args)=>w.quad(point(a),point(b),point(c),point(d),...args)
 const tri=(a,b,c,...args)=>w.tri(point(a),point(b),point(c),...args)
 const oak='#67432f',bark='#49362b',heart='#935634',pine='#cc8b50',trim='#ecc487'
 const iron='#30393a',copper='#b56536',brass='#e7b661',fir='#245353'
 const lumber=['#b77440','#bf8248','#ad6939','#be7842','#b97843','#aa683c']
 const stone=['#807d73','#77726a','#a19782','#7e817d','#918773','#676862']
 const night=s?.turn%4===3,dusk=s?.turn%4===2
 const light=night?11:dusk?3.6:1
 const beam=(x,y,z,a,b,t,d,c)=>box((x+a)/2,(y+b)/2,z,hypot(a-x,b-y),t,d,c,0,atan2(b-y,a-x))
 // Work in the plane of a wall. The third local coordinate is outwards.
 function wall(x,z,angle){
  const u=cos(angle),v=sin(angle)
  const at=(a,b,c)=>[x+u*a+v*c,b,z-v*a+u*c]
  const piece=(a,b,c,width,h,d,color,tilt=0)=>box(...at(a,b,c),width,h,d,color,angle,tilt)
  function siding(left,right,base,top){
   const n=Math.max(1,Math.round((top-base)/.166)),dy=(top-base)/n
   const centre=(left+right)/2,width=right-left
   for(let i=0;i<n;i++){
    const y=base+i*dy
    piece(centre,y+dy*.5,0,width,dy-.004,.105,lumber[(i*5+round(34+left*3))%6])
    // The lower lip of each clapboard throws a fine line of shadow.
    quad(at(left,y,.079),at(right,y,.079),at(right,y+dy,.053),at(left,y+dy,.053),lumber[(i+2)%6])
    quad(at(left,y,.052),at(right,y,.052),at(right,y,.079),at(left,y,.079),oak)
   }
  }
  function window(a,y,width,h,cols,rows){
   const l=a-width/2,b=y-h/2
   piece(a,y,-.018,width+.035,h+.035,.036,bark)
   for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
    const x0=l+i*width/cols,x1=x0+width/cols,y0=b+j*h/rows,y1=y0+h/rows
    const A=at(x0,y0,.025),B=at(x1,y0,.025),C=at(x1,y1,.025),D=at(x0,y1,.025)
    const warm=night||dusk
    const color=warm?(j?'#ffbe59':'#ff9236'):(j?'#749392':'#38585a')
    quad(A,B,C,D,color,light*(.93+.06*((i+j)%3)))
    const shine=warm?'#ffdd85':'#c0d7ce'
    tri(at(x0,y1,.026),at(x0,y0+.36*(y1-y0),.026),at(x0+(x1-x0)*.62,y1,.026),shine,light*.79)
    // A warm diffuser on the inside is visible through the open doorway.
    quad(at(x0,y0,-.038),at(x0,y1,-.038),at(x1,y1,-.038),at(x1,y0,-.038),warm?'#ffab4b':'#eed8ac',light*.93)
   }
   for(let i=0;i<=cols;i++)piece(l+i*width/cols,y,.022,i&&i<cols?.029:.068,h+.065,.166,trim)
   for(let j=0;j<=rows;j++)piece(a,b+j*h/rows,.023,width+.025,j&&j<rows?.028:.068,.172,trim)
   for(const side of [-1,1])piece(a+side*(width/2+.072),y,.09,.078,h+.19,.114,fir)
   piece(a,b+h+.084,.118,width+.29,.092,.167,oak)
   piece(a,b+h+.133,.126,width+.34,.025,.19,pine)
   piece(a,b-.069,.106,width+.29,.085,.213,heart)
  }
  return {piece,at,siding,window}
 }
 // Mortised base frame and staggered floorboards with a distinct end grain.
 const boardWidth=width-.44,nBoards=round(boardWidth/.203),step=boardWidth/nBoards
 for(const x of [.41-width/2,0,width/2-.41])box(x,.012,0,.18,.16,depth-.27,bark)
 for(const z of [-Z+.24,Z-.145])box(0,.031,z,width-.38,.165,.14,oak)
 for(let i=0;i<nBoards;i++){
  const x=(i-(nBoards-1)/2)*step,joint=-1.12+(i*7%13)*.185
  for(const [a,b] of [[-Z+.18,joint],[joint,Z-.083]])box(x,.089,(a+b)/2,step-.002,.092,b-a-.004,lumber[(i+3)%6])
  box(x,.095,Z-.077,step-.004,.079,.01,pine)
 }
 for(const side of [-1,1]){
  box(side*(width/2-.204),.077,.04,.077,.116,depth-.22,heart)
  box(side*(X+.005),1.19,-Z+.318,.176,2.19,.18,oak)
 }
 origin=-dz
 const rear=wall(0,-1.684,PI)
 rear.siding(-X,X,.135,2.26)
 rear.piece(0,.22,-.072,2*X-.05,.16,.086,oak)
 rear.piece(0,2.23,0,width-.42,.162,.185,heart)
 // Inset timber panelling, with hooks and a shelf along the back wall.
 for(const side of [-1,1]){
  box(side*.93,1.16,-1.588,.084,2.05,.076,heart)
  const bays=Math.ceil((X-1.075)/1.65)
  for(let j=1;j<=bays;j++)box(side*(.93+(X-1.075)*j/bays),1.16,-1.588,.084,2.05,.076,heart)
 }
 box(0,1.68,-1.5,1.72,.063,.257,pine)
 for(const x of [-.69,.69])rod([x,1.448,-1.619],[x,1.65,-1.404],.03,iron,.03,6)
 for(let j=0;j<5;j++){
  const h=.206+.038*(j%3)
  box(-.661+j*.085,1.713+h/2,-1.495,.082,h,.16,[fir,heart,'#995433','#835339',fir][j])
  box(-.661+j*.085,1.747,-1.413,.08,.016,.01,brass)
 }
 for(const x of [1.1,1.35,1.6]){
  rod([x,1.49,-1.642],[x,1.51,-1.512],.02,iron,.02,7)
  rod([x,1.51,-1.518],[x,1.558,-1.506],.02,brass,.02,7)
 }
 split()
 if(open)return

 // Boarded facade, a recessed porch and an unobstructed central doorway.
 origin=dz
 const front=wall(0,1.36,0)
 const span=width/2-.06,pitch=min(.6,1.86/span),ridge=2.276+span*pitch,eave=2.29
 front.siding(-.74,.74,2.15,eave)
 for(const side of [-1,1]){
  const end=min(X,1.92),x=(end+.72)/2*side,half=(end-.72)/2
  front.siding(x-half,x+half,.135,.913)
  front.siding(x-half,x+half,1.887,eave)
  for(const k of [-1,1])front.siding(x+k*(half-.11)-.11,x+k*(half-.11)+.11,.913,1.887)
  front.window(x,1.4,half*2-.444,.974,2,3)
  if(X>2){
   const n=max(1,round((X-end)/1.78)),bay=(X-end)/n
   for(let i=0;i<n;i++){
    const centre=side*(end+(i+.5)*bay),left=centre-bay/2,right=centre+bay/2
    if(bay<1.04)front.siding(left,right,.135,eave)
    else{
     front.siding(left,right,.135,.913)
     front.siding(left,right,1.887,eave)
     const opening=min(1.22,bay-.46)
     front.siding(left,centre-opening/2,.913,1.887)
     front.siding(centre+opening/2,right,.913,1.887)
     front.window(centre,1.4,opening,.974,3,3)
    }
    front.piece(side*(end+i*bay),1.18,.073,.13,2.12,.145,oak)
   }
  }
  box(side*.73,1.145,1.386,.136,2.075,.217,oak)
  box(side*.675,1.146,1.503,.033,2.025,.049,trim)
  for(const y of [.306,1.903])box(side*.731,y,1.506,.127,.083,.028,iron)
  for(const z of [1.357,1.764]){
   box(side*(X+.007),1.193,z,.165,2.18,.17,oak)
   box(side*(X+.007),.242,z,.195,.213,.201,bark)
   box(side*(X+.007),2.099,z,.199,.091,.21,pine)
  }
  beam(side*X,1.727,1.765,side*(X-.505),2.241,.107,.105,heart)
  if(X>3){
   for(let i=0;i<Math.floor(X/2.5);i++){
    const a=side*(1.92+i*2.5)
    box(a,1.193,1.764,.149,2.18,.154,oak)
    for(const k of [-1,1])beam(a,1.807,1.764,a+k*.433,2.241,.088,.088,heart)
   }
  }
  // A short rail along each edge leaves room for the supply cases.
  box(side*X,.758,1.571,.097,.087,.483,pine)
  // Window box with individual leaves and red and golden alpine blooms.
  front.piece(x,.752,.178,.901,.172,.202,oak)
  for(const y of [.704,.792])front.piece(x,y,.289,.93,.062,.019,heart)
  for(const k of [-1,1])front.piece(x+k*.32,.75,.306,.04,.198,.03,iron)
  for(let j=0;j<10;j++){
   const a=x-.385+j*.085,h=.862+.045*sin(j*5),t=.217+.038*cos(j*6.7)
   for(const dir of [-1,1]){
    const tip=front.at(a+dir*.063,h+.078,t+.05)
    tri(front.at(a-.04,.829,t),front.at(a+.043,.829,t),tip,j%2?'#537d40':'#3e6834')
    tri(front.at(a,.84,t+.08),front.at(a+dir*.051,.893,t+.052),front.at(a+dir*.08,.813,t+.102),'#759344')
   }
   if(j%3!==1)rod(front.at(a,h+.03,t+.045),front.at(a,h+.088,t+.055),.035,j%2?'#ef6944':'#ffc343',.046,6)
  }
  // Additional side bays have the same opening size and shutter hardware.
  origin=0
  const wallSide=wall(side*X,-.16,side*PI/2)
  const halfWall=Z-.49,n=max(1,round(halfWall/1.5)),bay=halfWall*2/n
  wallSide.siding(-halfWall,halfWall,.135,.858)
  wallSide.siding(-halfWall,halfWall,1.849,eave)
  for(let i=0;i<n;i++){
   const a=-halfWall+(i+.5)*bay
   wallSide.siding(a-bay/2,a-.607,.858,1.849)
   wallSide.siding(a+.607,a+bay/2,.858,1.849)
   wallSide.window(a,1.3535,1.214,.991,3,3)
   for(const k of [-1,1]){
    const hinge=a+k*1.019
    for(let j=-1;j<=1;j++)wallSide.piece(hinge+j*.152,1.351,.107,.148,1.051,.051,j?'#28504a':'#35665c')
    for(const y of [.997,1.704])wallSide.piece(hinge,y,.149,.471,.078,.037,'#598275')
    wallSide.piece(hinge,1.35,.15,.068,.762,.039,'#4d7866',-.433*k)
   }
   if(i)wallSide.piece(a-bay/2,1.2,.062,.119,2.05,.125,heart)
  }
  for(const y of [.208,2.231])wallSide.piece(0,y,.047,depth-.71,.149,.171,oak)
  for(const k of [-1,1])wallSide.piece(k*(Z-.644),1.2,.062,.119,2.05,.125,heart)
  origin=dz
 }
 box(0,2.166,1.399,1.629,.134,.234,oak)
 box(0,2.169,1.523,1.263,.044,.032,pine)
 box(0,.146,1.367,1.326,.021,.154,trim)
 box(0,.054,1.94,1.536,.099,.114,heart)
 // Two true gables with vertical boards and a king-post truss. The upper
 // front truss carries the porch lantern on the centre line.
 origin=0
 for(const z of [Z-.64,-Z+.316]){
  const out=z>0?1:-1
  const boards=round(X/.18)-1
  for(let j=-boards;j<=boards;j++){
   const x=j*.18,y=eave-.044
   const top=a=>[a,ridge-.073-Math.abs(a)*pitch,z]
   quad([x-.089,y,z],[x+.089,y,z],top(x+.089),top(x-.089),lumber[(j+65)%6])
   box(x-.089,(y+top(x-.089)[1])/2,z,.016,top(x-.089)[1]-y,.037,heart)
  }
  box(0,eave,z+.03*out,width-.354,.16,.191,oak)
  box(0,(2.298+ridge-.128)/2,z+.05*out,.142,ridge-2.426,.128,oak)
  for(const side of [-1,1]){
   beam(side*1.175,2.287,z+.057*out,side*.057,3.058,.109,.12,heart)
   if(X>2.9){
    for(let x=1.76;x<X-1;x+=1.8){
     const top=ridge-.128-x*pitch
     box(side*x,(eave+top)/2,z+.05*out,.105,top-eave,.096,oak)
     beam(side*(x+1.05),eave,z+.05*out,side*x,top,.079,.092,heart)
    }
   }
  }
 }
 origin=dz
 box(0,eave,1.779,width-.355,.136,.161,oak)
 for(const side of [-1,1]){
  beam(side*.792,2.298,1.771,side*.067,ridge-.177,.083,.09,pine)
  for(const x of [.94,X-.06]){
   rod([side*x,2.29,1.849],[side*x,2.29,1.889],.038,iron,.036,8)
  }
 }
 box(0,ridge-.367,1.801,.117,.554,.135,oak)
 if(room){
  rod([0,ridge-.5,1.86],[0,2.769,1.86],.017,iron,.017,6)
  for(const y of [2.477,2.761])rod([0,y,1.86],[0,y+.037,1.86],.112,iron,.112,6)
  const corner=(j,y)=>[.09*cos(j*PI/3),y,1.86+.09*sin(j*PI/3)]
  for(let j=0;j<6;j++){
   quad(corner(j,2.508),corner(j,2.761),corner(j+1,2.761),corner(j+1,2.508),'#ffd67c',light*1.8)
   rod(corner(j,2.508),corner(j,2.761),.009,iron,.009,5)
  }
 }
 origin=0
 // Overlapping standing seams and thin highlights follow the pitch of
 // the roof. The dark fascia sits below the copper drip edge.
 const angle=Math.atan(pitch),length=span/cos(angle),mid=ridge-span*pitch/2
 for(const side of [-1,1]){
  const slope=-side*angle,x=span*side/2
  box(x,mid-.093,0,length,.136,depth-.086,oak,0,slope)
  const n=round(depth*3),panel=(depth-.106)/n
  for(let i=0;i<n;i++){
   const z=.053-Z+(i+.5)*panel
   box(x,mid,z,length,.048,panel,['#285552','#285452','#2a5955','#2f5c57'][i%4],0,slope)
   box(x,mid+.035,z-panel/2+.005,length,.052,.027,'#467872',0,slope)
  }
  for(const k of [-1,1]){
   beam(0,ridge-.092,k*(Z-.059),side*span,ridge-.092-span*pitch,.183,.095,bark)
   beam(0,ridge+.004,k*(Z-.025),side*span,ridge+.004-span*pitch,.052,.045,copper)
   beam(0,ridge-.123,k*(Z-.008),side*span,ridge-.123-span*pitch,.036,.014,pine)
  }
  for(let j=0;j<=depth*1.5;j++)
   box(side*(span-.168),2.187,.3-Z+j*(depth-.51)/(depth*1.5),.38,.131,.088,heart,0,slope)
  box(side*(span-.048),2.147,0,.098,.11,depth-.077,bark)
  box(side*(span-.012),2.227,0,.107,.064,depth-.053,copper)
 }
 rod([0,ridge+.029,.022-Z],[0,ridge+.029,Z-.022],.078,'#41675c',.078,10)
 // A stone chimney above the far roof slope, with offset mortar courses,
 // a flashing collar and a vented copper cap.
 const cx=span*.57,cz=.244*-depth
 box(cx,ridge-pitch*cx+.032,cz,.697,.09,.787,iron,0,-angle)
 box(cx,3.29,cz,.484,1.318,.541,'#574e44')
 for(let j=0;j<9;j++){
  const y=2.701+j*.15
  for(let k=0;k<2;k++){
   const x=(k-.5)*.254,z=(k-.5)*.289
   if(j%2)box(cx+x,y,cz,.242,.139,.589,stone[(j+3*k)%6])
   else box(cx,y,cz+z,.523,.139,.276,stone[(j+3*k)%6])
  }
 }
 box(cx,3.987,cz,.64,.102,.718,'#79766a')
 box(cx,4.053,cz,.513,.045,.579,iron)
 for(const a of [-1,1])for(const b of [-1,1])box(cx+a*.221,4.147,cz+b*.243,.037,.17,.037,iron)
 box(cx,4.243,cz,.63,.043,.69,iron)
 for(const side of [-1,1])box(cx+side*.15,4.31,cz,.346,.036,.703,copper,0,-side*.366)
}

 function workshop(w,type){
  const {box,rod,quad}=w
  const oak='#b97340',honey='#d99b54',dark='#704126',cut='#e3b46a',rope='#cfac72'
  const iron='#3a4946',linen='#f3dfb6',sage='#4a826c',rust='#c9663b',blue='#567b8b'
  const sides=[-1,1]
  function plank(x,y,z,width,depth,t=.055,c=oak){
   box(x,y,z,width,t,depth,c)
   for(const sign of sides)box(x+sign*(width/2-.025),y,z,.012,t+.002,depth*.96,sign===1?cut:dark)
   if(depth>.105)for(const d of [-.21,.23])box(x+d*.17,y+t/2+.0008,z+depth*d,width*.68,.001,.003,d<0?honey:dark)
  }
  function top(width,depth,height,rows,c=oak){
   const step=depth/rows
   for(let j=0;j<rows;j++)plank(0,height-.028,(j-(rows-1)/2)*step,width,step-.008,.056,j%2?honey:c)
  }
  function frame(width,depth,height,leg=.066){
   for(const a of sides){
    for(const b of sides){
     box(width*a/2,height/2,depth*b/2,leg,height,leg,dark)
     box(width*a/2,.049,depth*b/2,leg+.01,.08,leg+.01,iron)
    }
    box(0,height-.077,a*depth/2,width,.094,.05,oak)
    box(a*width/2,height-.077,0,.05,.094,depth,oak)
   }
  }
  const cylinder=(x,y,z,r,h,c,r2=r)=>rod([x,y,z],[x,y+h,z],r,c,r2,16)
  function jar(x,y,z,n,k=1){
   const r=.068*k,h=.14*k
   cylinder(x,y,z,r*.95,h,[sage,rust,blue,'#e1c081'][n%4])
   cylinder(x,y+h,z,r,.022,dark)
   cylinder(x,y+h+.02,z,r*.37,.014,cut)
   box(x,y+h*.49,z+r*.94,r*1.16,h*.44,.01,linen)
  }
  function bench(width,depth,height){
   frame(width-.21,depth-.19,height-.05,.082)
   top(width,depth,height,5)
   for(const sign of sides)box(sign*(width-.21)/2,.16,0,.056,.09,depth-.18,oak)
   box(0,.16,0,width-.2,.075,.075,dark)
  }
  function hanging(x,y,z,len,c){
   const p=[x,y,z]
   rod(p,[x,y-.15,z],.008,rope)
   for(let j=-3;j<=3;j++){
    rod([x,y-.09,z],[x+j*.018,y-len+Math.abs(j)*.024,z+.035*Math.sin(j)],.008,c,.022,6)
   }
   cylinder(x,y-.12,z,.046,.027,rope)
  }
  // Three collections in the same metre-scale frame as the standard pieces.
  const cranberry='#ac3033',wine='#76242b',cream='#fff0ce',pine='#643527',lake='#17798c',deep='#204656',ice='#91d4d0'
  const midnight='#243553',velvet='#405784',gold='#efbc59'
  function check(width,depth,y,z=0){
   const nx=Math.round(width/.11),nz=Math.round(depth/.11)
   for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
    box(width*((i+.5)/nx-.5),y,z+depth*((j+.5)/nz-.5),width/nx,.008,depth/nz,
     [cream,'#df8471','#df8471',cranberry][i%2+2*(j%2)])
   }
  }
  function star(x,y,z,r,onTop=false){
   for(let j=0;j<4;j++){
    const a=j*Math.PI/2,at=(t,d)=>[x+Math.cos(t)*d,y+(onTop?0:Math.sin(t)*d),z+(onTop?Math.sin(t)*d:0)]
    quad([x,y,z],at(a+.785,r*.36),at(a,r),at(a-.785,r*.36),gold)
   }
  }
  if(type==='lodgeSettle'){
   frame(1.59,.58,.39,.092)
   box(0,.368,0,1.84,.088,.73,pine)
   for(const a of sides){
    box(.85*a,.65,-.31,.088,.74,.09,oak)
    box(.85*a,1.021,-.31,.117,.045,.114,honey)
    box(.453*a,.433,.027,.893,.05,.656,cranberry)
    box(.453*a,.427,.357,.878,.012,.007,cream)
   }
   for(let j=0;j<3;j++)box(0,.57+.15*j,-.314,1.67,.135,.06,j===1?pine:oak)
   for(let j=-3;j<=3;j++){
    const x=j*.222
    for(const a of sides)for(const b of sides)rod([x,.72+.051*a,-.275],[x+.085*b,.72,-.275],.009,cream,.009,5)
   }
   for(const x of [-.68,.68]){
    box(x,.626,-.218,.32,.323,.136,cranberry)
    for(const dx of [-.126,-.1,.1,.126])box(x+dx,.626,-.147,.013,.309,.009,cream)
    star(x,.626,-.146,.081)
   }
   check(.44,.664,.461)
   for(let j=-4;j<=4;j++)box(j*.049,.387,.372,.045,.15,.013,j%2?cranberry:'#e18d70')
   return
  }
  if(type==='lodgeTable'){
   for(const x of [-.724,.724]){
    for(const z of [-.34,.34])rod([x,.062,z],[x,.664,-z],.094,pine,.094,6)
    for(const y of [.06,.664])box(x,y,0,.195,.115,.88,oak)
    rod([x-.131,.361,0],[x+.131,.361,0],.054,honey)
   }
   box(0,.361,0,1.81,.124,.124,oak)
   top(2.04,.98,.78,5)
   check(.553,.997,.783)
   for(const a of sides){
    box(0,.66,a*.493,.553,.254,.014,cranberry)
    for(const y of [.57,.599])box(0,y,a*.503,.553,.014,.008,cream)
    for(let j=-5;j<=5;j++)box(j*.049,.522,a*.494,.019,.052,.018,linen)
   }
   return
  }
  if(type==='lodgeHutch'){
   for(const a of sides){
    box(.611*a,.709,0,.083,1.407,.578,pine)
    // Two pitched panels with a deep fascia at the front and rear.
    quad([0,1.86,-.342],[0,1.86,.342],[a*.71,1.392,.342],[a*.71,1.392,-.342],a>0?cranberry:wine)
    for(const z of [-.336,.336])rod([0,1.849,z],[a*.69,1.393,z],.036,pine)
    box(a*.29,.363,.257,.557,.497,.068,oak)
    box(a*.29,.363,.296,.435,.382,.022,honey)
    rod([a*.082,.365,.3],[a*.082,.365,.345],.031,gold)
   }
   box(0,.773,-.267,1.195,1.419,.04,pine)
   for(const y of [.1,.64,1.015,1.406])plank(0,y,0,1.31,.638,.065)
   for(let i=0;i<4;i++)jar(.264*(i-1.5),.675,0,i,1.6)
   for(let i=-2;i<=2;i++){
    const x=.209*i
    rod([x,1.224,-.102],[x,1.224,-.066],.15,cream)
    rod([x,1.224,-.066],[x,1.224,-.058],.117,lake)
    rod([x,1.224,-.058],[x,1.224,-.051],.096,cream)
   }
   for(let j=0;j<3;j++)cylinder(0,1.442+j*.069,0,.102,.105,j===1?cream:cranberry,.178)
   return
  }
  if(type==='lakeChair'){
   for(const a of sides){
    const x=.383*a
    rod([x,.026,.389],[x,1.151,-.467],.042,honey)
    rod([x,.026,-.36],[x,.44,.347],.04,oak)
    rod([x,.288,.183],[x,.638,.232],.025,oak)
    box(x,.636,-.048,.112,.058,.684,cream)
    rod([x-.056,.326,.133],[x+.056,.326,.133],.028,deep)
   }
   for(const [y,z] of [[.43,.345],[.43,-.145],[1.142,-.459]])rod([-.423,y,z],[.423,y,z],.035,dark)
   for(let j=-4;j<=4;j++){
    const x=.078*j,c=j%2?cream:lake
    box(x,.44,.098,.078,.021,.59,c)
    quad([x-.039,.438,-.194],[x+.039,.438,-.194],[x+.039,1.154,-.427],[x-.039,1.154,-.427],c)
    box(x,.399,.387,.078,.093,.015,c)
   }
   rod([-.314,1.055,-.354],[.314,1.055,-.354],.078,deep)
   for(const a of sides)rod([a*.24,1.055,-.354],[a*.265,1.055,-.354],.081,ice)
   return
  }
  if(type==='lakeBoat'){
   for(const x of [-.55,.55]){
    for(const a of sides)rod([x,.026,.38*a],[x,.427,-.241*a],.046,dark)
    box(x,.07,0,.106,.088,.83,oak)
   }
   // Flat-sided ribs with a straight centre and two bevelled ends.
   const hull=t=>Math.max(0,(Math.abs(t)-.5)*2)
   function at(t,a,k){
    const y=[.294,.499,.574,.661][k],d=[.197,.368,.404,.443][k]
    return [t*(k===0?.951:1.096),y,a*d*(1-hull(t)*.89)]
   }
   for(let i=-4;i<4;i++){
    const t=i/4,u=(i+1)/4
    for(const a of sides){
     for(let k=0;k<3;k++)quad(at(t,a,k),at(u,a,k),at(u,a,k+1),at(t,a,k+1),[deep,cream,lake][k])
     rod(at(t,a,3),at(u,a,3),.027,honey,.027,6)
     rod(at(t,a,0),at(t,a,3),.021,oak,.021,5)
    }
   }
   for(let i=-4;i<=4;i++)plank(0,.686,i*.096,2.15-Math.abs(i)*.259,.09,.048,i%2?honey:cut)
   for(const a of sides){
    box(a*1.037,.493,0,.077,.337,.123,oak)
    for(let j=-1;j<=1;j++)rod([a*.79+j*.026,.699,-.186],[a*.79+j*.026,.699,.186],.021,rope)
   }
   return
  }
  if(type==='lakeRack'){
   for(const a of sides){
    for(const d of sides){
     const x=.814*a
     rod([x,.025,.42*d],[x,1.72,-.308*d],.035,honey)
     rod([x,1.48,-.206*d],[x,1.865,-.37*d],.073,d===1?lake:cream,.113,6)
     rod([x,1.772,-.332*d],[x,1.817,-.351*d],.113,d===1?cream:lake,.114,6)
    }
    for(let j=-2;j<=2;j++)cylinder(a*.814,.99+j*.027,0,.084,.026,rope)
   }
   rod([-.96,1.249,0],[.96,1.249,0],.045,deep)
   for(let i=-1;i<=1;i++){
    const x=i*.467,c=i===0?ice:cream,h=i===0?.799:.564
    for(const a of sides){
     box(x,1.235-h/2,a*.058,.39,h,.022,c)
     for(let j=0;j<3;j++)box(x,1.28-h+j*.051,a*.071,.39,.026,.008,i===0?deep:lake)
     box(x+.13*a,1.269,0,.032,.152,.038,oak)
    }
    box(x,1.285,0,.39,.024,.121,c)
   }
   return
  }
  // Rough pine boards, lashings and a stencilled night sky. A handsaw
  // makes the same end cuts on each pair of planks. No turned pedestal.
  if(type==='astroChair'){
   frame(.651,.617,.39,.069)
   top(.788,.724,.423,5)
   box(0,.44,.043,.737,.042,.568,velvet)
   for(const a of sides){
    box(a*.325,.732,-.314,.069,.809,.069,dark)
    for(let j=0;j<4;j++)cylinder(a*.325,.774+j*.023,-.314,.059,.019,rope)
   }
   box(0,.805,-.29,.87,.087,.065,honey)
   box(0,.52,-.29,.712,.073,.065,oak)
   for(let j=-3;j<=3;j++){
    const x=j*.105,y=1.232-.023*j*j,h=y-.414,a=-j*.069
    box(x,(y+.414)/2,-.226,.096,h,.048,j%2?midnight:velvet,0,a)
    const tip=x-Math.sin(a)*(h/2-.063)
    star(tip,(y+.414)/2+Math.cos(a)*(h/2-.063),-.2,j===0?.053:.039)
    rod([x,.807,-.208],[x,.807,-.191],.011,iron)
   }
   return
  }
  if(type==='astroTable'){
   for(const x of [-.39,.39]){
    for(const a of sides)rod([x,.037,.498*a],[x,.674,-.46*a],.065,oak,.065,5)
    box(x,.661,0,.12,.088,1.014,oak)
    for(let j=-2;j<=2;j++)cylinder(x,.36+j*.023,0,.107,.019,rope)
   }
   box(0,.327,0,1.073,.066,.096,dark)
   for(let j=-4;j<=4;j++){
    const z=j*.155,l=1.415-.281*Math.max(0,Math.abs(j)-1)
    box(0,.729,z,l,.062,.15,j%2?midnight:velvet)
    for(const a of sides){
     box((l/2-.037)*a,.726,z,.047,.067,.15,honey)
     cylinder((l/2-.037)*a,.76,z,.011,.004,iron)
    }
   }
   const stars=[[-.42,.073],[-.309,-.122],[-.104,-.114],[.051,.026],[.256,.002],[.399,.174],[.126,.286],[.051,.026]]
   for(const [i,[x,z]] of stars.entries()){
    if(i)rod([stars[i-1][0],.763,stars[i-1][1]],[x,.763,z],.008,cream,.008,5)
    star(x,.774,z,i%3?.046:.073,true)
   }
   for(const [x,z] of [[-.1,-.502],[-.278,.27],[.217,.46],[.143,-.38],[-.115,.479],[.533,-.096],[.04,.607],[-.424,-.262]])star(x,.765,z,.033,true)
   return
  }
  if(type==='astroBed'){
   frame(2.118,1.076,.368,.088)
   for(let j=-6;j<=6;j++)box(j*.174,.356,0,.166,.065,1.219,j%2?oak:honey)
   box(0,.415,0,2.188,.074,1.141,cream)
   box(.263,.454,0,1.681,.052,1.18,velvet)
   box(-.796,.498,0,.424,.106,.886,cream)
   for(const a of sides){
    for(const b of sides){
     const h=b===1?.56:.971
     box(1.097*b,h/2,.592*a,.081,h,.086,oak)
     for(let j=1;j<=4;j++)cylinder(1.097*b,h-j*.025,.592*a,.062,.02,rope)
    }
    box(.263,.385,.596*a,1.674,.192,.021,midnight)
    box(.263,.309,.611*a,1.676,.025,.012,cream)
    for(let j=-2;j<=2;j++)star(.26+.298*j,.4,.612*a,j%2?.041:.066)
   }
   for(let j=0;j<4;j++)box(-1.096,.446+j*.136,0,.054,.121,1.169,j%2?oak:honey)
   box(1.099,.435,0,.053,.154,1.143,oak)
   for(let j=-2;j<=2;j++)for(let k=-1;k<=1;k++)star(.281+j*.284,.483,.319*k,(j+k)%2?.041:.091,true)
   for(const x of [-.521,.984])box(x,.483,0,.041,.009,1.172,cream)
   return
  }
  if(type==='spoolDesk'){
   for(const y of [.01,.49]){
    cylinder(0,y,0,.395,.06,oak)
    for(let j=-3;j<=3;j++)plank(0,y+.058,j*.103,Math.sqrt(.16-(j*.103)**2)*2,.096,.006,j%2?cut:honey)
   }
   cylinder(0,.065,0,.19,.429,dark)
   for(let j=0;j<13;j++)cylinder(0,.109+j*.026,0,.198,.021,rope)
   return
  }
  if(type==='campDiner'){
   for(const x of [-.7,.7])for(const s of sides){
    rod([x,.03,.34*s],[x,.69,-.32*s],.061,dark)
    rod([x-.07,.36,0],[x+.07,.36,0],.032,iron)
   }
   rod([-.82,.35,0],[.82,.35,0],.046,oak)
   for(let j=-1;j<=1;j++)plank(j*.021,.71,j*.288,1.93,.282,.08,j?honey:cut)
   for(const z of [-.43,.43])rod([-.97,.703,z],[.97,.703,z],.033,dark,.039,8)
   return
  }
  if(type==='canvasSeat'||type==='canopyBench'){
   const wide=type==='canopyBench',width=wide?1.78:.66
   frame(width,.56,.42)
   top(width+.08,.7,.45,6)
   const tall=wide?1.91:1.04
   for(const a of sides){
    rod([a*width*.5,.37,-.28],[a*width*.5,tall,-.38],.04,dark)
    box(a*width*.5,.64,-.015,.09,.045,.74,honey)
    box(a*width*.5,.507,.25,.055,.26,.052,dark)
   }
   for(let j=0;j<10;j++)box(0,.54+j*.051,-.299-j*.006,width-.04,.049,.04,wide?(j%2?oak:honey):(j===2||j===7?linen:sage))
   if(wide){
    for(const a of sides)rod([a*width*.5,1.25,-.34],[a*width*.5,1.81,.47],.03,oak)
    for(let j=-4;j<=4;j++)box(j*.226,1.94,0,.224,.03,1.08,j%2?sage:linen)
    for(let j=-4;j<=4;j++)box(j*.226,1.882,.526,.224,.117,.026,j%2?sage:linen)
   }else for(let j=-6;j<=6;j++)box(j*.046,.46,.02,.044,.025,.57,j%2?'#6e9a7c':sage)
   return
  }
  if(type==='clothesLine'||type==='herbRail'){
   const plants=type==='herbRail',a=plants?.7:1.07,H=plants?1.48:1.78
   for(const s of sides){
    for(const k of sides)rod([a*s,.02,k*(plants?.29:.4)],[a*s,H,0],.042,oak)
    for(let j=0;j<4;j++)cylinder(a*s,H-.11+j*.022,0,.072,.016,rope)
   }
   for(let i=0;i<16;i++){
    const at=k=>[a*(k/8-1),H-.072-.105*Math.sin(k*Math.PI/16),0]
    rod(at(i),at(i+1),.012,rope)
   }
   if(plants){
    for(let j=-3;j<=3;j++)hanging(j*.18,H-.185+.006*j*j,0,.47+.1*Math.cos(j),[sage,'#848548','#b6933e'][Math.abs(j)%3])
    plank(0,.32,0,1.52,.53)
    for(let j=-2;j<=2;j++)jar(j*.218,.35,0,j+2)
   }else for(let i=-1;i<=1;i++){
    const x=i*.57,y=H-.175+.039*i*i,len=i===1?.47:.74,c=[rust,linen,blue][i+1]
    for(let j=0;j<7;j++){
     const dx=x+(j-3)*.069,z=.053*Math.sin(j*1.8)
     box(dx,y-len/2,z,.071,len,.036,c)
     box(dx,y-len+.073,z+.019,.071,.027,.012,i?sage:rust)
    }
    for(const s of sides)box(x+s*.18,y+.015,0,.032,.107,.072,honey)
   }
   return
  }
  if(type==='bootStand'){
   const leather='#654738',cuff='#bf8a50'
   frame(.91,.48,.56,.056)
   for(const y of [.14,.58]){
    top(1.06,.62,y,5)
    for(const side of sides)for(const k of sides){
     const x=.224*side+.079*k,c=y<.2?leather:sage
     box(x,y+.053,.048,.137,.1,.31,c)
     box(x,y+.02,.048,.141,.039,.326,iron)
     cylinder(x,y+.075,-.04,.075,.169,c,.088)
     cylinder(x,y+.243,-.04,.088,.02,cuff)
     cylinder(x,y+.263,-.04,.066,.004,iron)
    }
   }
   return
  }
  if(type==='timberSink'){
   bench(1.27,.82,.66)
   for(let j=0;j<22;j++){
    const r=j*Math.PI/11
    box(-.15+.263*Math.sin(r),.762,.06+.263*Math.cos(r),.072,.203,.026,j%2?oak:honey,r)
   }
   cylinder(-.15,.68,.06,.25,.15,'#79bec0')
   for(let j=0;j<12;j++)rod([-.15+.28*Math.sin(j*.524),.77,.06+.28*Math.cos(j*.524)],[-.15+.28*Math.sin((j+1)*.524),.77,.06+.28*Math.cos((j+1)*.524)],.012,iron)
   box(-.15,.994,-.32,.071,.7,.072,dark)
   box(-.15,1.29,-.15,.083,.08,.386,oak)
   cylinder(-.15,1.22,.02,.03,.07,iron)
   jar(.433,.66,-.13,2);box(.4,.69,.17,.203,.067,.129,linen)
   return
  }
  if(type==='jarShelf'){
   frame(1.07,.43,1.57)
   for(let j=-4;j<=4;j++)box(j*.12,.81,-.23,.116,1.49,.035,dark)
   for(let j=0;j<5;j++){
    const y=.135+j*.366
    plank(0,y,0,1.18,.54)
    if(j<4)for(let k=-2;k<=2;k++)jar(k*.193,y+.032,.047,j+k+2,.95+.34*Math.cos(k+j)**2)
   }
   return
  }
  const kitchen=type==='slatCounter',tools=type==='gearBoard',W=kitchen?1.92:tools?1.48:1.77,H=kitchen?.82:tools?.84:.8
  bench(W,.78,H)
  if(kitchen||tools){
   for(const s of sides)box((W/2-.067)*s,1.25,-.325,.062,1.46,.06,dark)
   if(kitchen){
    for(let j=-4;j<=4;j++)box(j*.218,1.98,0,.215,.064,.94,j%2?rust:linen)
    rod([-.88,1.683,-.307],[.88,1.683,-.307],.022,iron)
    for(let j=0;j<3;j++)hanging(-.7+j*.22,1.683,-.3,.43,sage)
    for(let j=0;j<4;j++)jar(.17+j*.201,H,-.16,j,1.15)
    plank(-.394,H+.012,.091,.53,.328,.025,cut)
   }else{
    for(let j=0;j<7;j++)box(0,.995+j*.131,-.33,1.428,.125,.039,j%2?honey:oak)
    for(let j=-2;j<=2;j++){
     const x=j*.246,y=1.48+.045*Math.sin(j)
     cylinder(x,y-.337,-.249,.021,.477,dark)
     cylinder(x,y-.342,-.249,.036,.21,j%2?rust:sage)
     box(x,y+.142,-.242,j%2?.179:.106,j%2?.065:.138,.061,iron)
    }
   }
  }else{
   box(-.633,.825,.06,.265,.04,.39,iron)
   box(-.633,.864,.26,.265,.08,.041,iron)
   rod([-.633,.83,.286],[-.633,.83,.366],.02,dark)
   rod([-.713,.83,.366],[-.575,.83,.366],.014,iron)
   for(let j=0;j<3;j++)plank(.31,.821+j*.036,.03,.92,.13,.034,cut)
   box(.31,.99,-.185,.78,.149,.018,iron)
   box(.697,1.019,-.185,.107,.096,.049,oak)
   for(let j=0;j<20;j++)box(-.054+.036*j,.904,-.185,.027,.027,.016,iron,0,.785)
  }
 }
 'use strict'
// Pieces made with the iron plates from scrap (user's ask, Dec 31). Local
// metres, front at +Z, drawn with the same helpers as the timber furniture.
const Ironwork=(()=>{
 const steel='#76848d',dark='#3b454c',edge='#9daab2',shade='#5b6870',rust='#9c6240',rivet='#cdd6da'
 const oak='#a9683a',walnut='#6f4326',pot='#2e3639',glow='#ff9a3d'
 const sides=[-1,1]
 // A worn plate: a bright rim, rivets in the corners and a little rust.
 function plate(w,x,y,z,width,depth,t=.03,c=steel){
  const {box}=w
  box(x,y,z,width,t,depth,c)
  for(const s of sides){
   box(x,y+.001,z+s*(depth/2-.012),width,t+.006,.022,edge)
   box(x+s*(width/2-.012),y+.001,z,.022,t+.006,depth,edge)
   for(const k of sides)box(x+s*(width/2-.05),y+t/2+.004,z+k*(depth/2-.05),.022,.008,.022,rivet)
  }
  box(x+width*.17,y+t/2+.001,z-depth*.23,width*.17,.002,depth*.09,rust)
  box(x-width*.27,y+t/2+.001,z+depth*.2,width*.08,.002,depth*.17,shade)
 }
 // The camp fire itself burns in the middle; this is what stands around it.
 function fireStove(w){
  const {box,rod,blob}=w,greys=['#8b8d84','#77786f','#9b9c92','#83857f','#6d706b']
  // A low hearth of stones on three sides, open to the cook.
  let n=0
  for(let row=0;row<2;row++){
   const y=.13+row*.21,r=.135
   for(let j=0;j<6;j++)blob(-.6+j*.24+(row?.09:0),y,-.64,r,r*.86,.125,greys[n++%5])
   for(const s of sides)for(let j=0;j<4;j++)blob(s*.66,y,-.44+j*.25+(row?.08:0),.12,r*.86,r,greys[n++%5])
  }
  for(const s of sides)box(s*.655,.475,-.07,.2,.045,1.03,'#a3a499')
  box(0,.475,-.64,1.3,.045,.2,'#a3a499')
  // Four posts and the iron roof, higher in front so the smoke gets out.
  const top=z=>1.86+.2*(z+.8)/1.6
  for(const s of sides)for(const z of [-.74,.74]){
   rod([s*.77,0,z],[s*.77,top(z)-.02,z],.043,walnut,.038,8)
   rod([s*.77,0,z],[s*.77,.07,z],.056,dark,.056,8)
   rod([s*.77,top(z)-.36,z],[s*.5,top(z)-.03,z],.022,oak,.022,6)
  }
  for(const z of [-.74,.74])rod([-.86,top(z)-.015,z],[.86,top(z)-.015,z],.033,oak,.033,8)
  const strips=9
  for(let i=0;i<strips;i++){
   const x=-.9+i*.2,y=i%2?.052:.03,c=i%3===1?shade:steel
   w.quad([x,top(-.85)+y,-.85],[x,top(.9)+y,.9],[x+.2,top(.9)+(i%2?.03:.052),.9],[x+.2,top(-.85)+(i%2?.03:.052),-.85],c)
   w.quad([x+.2,top(-.85)+(i%2?.018:.04),-.85],[x+.2,top(.9)+(i%2?.018:.04),.9],[x,top(.9)+y-.012,.9],[x,top(-.85)+y-.012,-.85],dark)
   if(i%2)for(const z of [-.7,.05,.72])box(x,top(z)+.058,z,.025,.012,.025,rivet)
  }
  for(const z of [-.85,.9])box(0,top(z)+.038,z,1.82,.035,.024,edge)
  for(const s of sides)rod([s*.9,top(-.85)+.04,-.85],[s*.9,top(.9)+.04,.9],.016,edge,.016,6)
  box(.33,top(.35)+.066,.35,.22,.004,.33,rust);box(-.5,top(-.4)+.066,-.4,.13,.004,.24,rust)
  // A ladle and a mitt on the post, within reach of the cook.
  rod([.77,1.32,.79],[.77,1.06,.8],.009,edge,.009,6);blob(.77,1.03,.8,.042,.026,.042,edge)
  box(-.77,1.17,.79,.1,.16,.028,'#c65a38')
 }
 function ironTable(w){
  const {box,rod}=w
  plate(w,0,.725,0,1.48,.86,.034)
  for(const s of sides)for(const z of sides){
   rod([s*.66,0,z*.36],[s*.6,.71,z*.32],.021,dark,.021,8)
   box(s*.66,.012,z*.36,.07,.022,.07,pot)
  }
  for(const s of sides)rod([s*.645,.2,-.345],[s*.645,.2,.345],.013,dark,.013,6)
  rod([-.645,.2,0],[.645,.2,0],.013,dark,.013,6)
  // Slats underneath hold firewood and pans; a hot pot stands on the plate.
  for(let i=-2;i<=2;i++)box(0,.222,i*.1,1.22,.018,.07,i%2?oak:'#b97a45')
  rod([-.42,.745,.02],[-.42,.875,.02],.13,pot,.145,18)
  rod([-.42,.875,.02],[-.42,.892,.02],.152,shade,.13,18)
  rod([-.42,.892,.02],[-.42,.915,.02],.022,rivet,.022,8)
  for(const s of sides)box(-.42+s*.165,.85,.02,.05,.022,.05,dark)
  box(.44,.745,.08,.3,.006,.36,'#c98f52')
  for(let i=0;i<3;i++)box(.44,.7495,.18-i*.05,.3,.003,.014,'#f3dfb6')
 }
 function ironGriddle(w){
  const {box,rod,blob}=w
  for(const s of sides)for(const z of sides){
   rod([s*.42,0,z*.27],[s*.42,.58,z*.27],.02,dark,.02,8)
   box(s*.42,.012,z*.27,.065,.022,.065,pot)
  }
  // The tray of coals, then the thick plate with a rim and two handles.
  box(0,.33,0,.86,.025,.56,dark)
  for(const s of sides){box(0,.375,s*.27,.86,.09,.02,shade);box(s*.42,.375,0,.02,.09,.56,shade)}
  for(let i=0;i<22;i++)blob(-.36+(i*.173)%.74,.372,-.2+(i*.127)%.42,.048,.034,.044,i%4===0?glow:i%3?'#2b2523':'#5a3a2b')
  box(0,.6,0,.98,.035,.68,'#434d53')
  box(0,.6185,0,.9,.003,.6,'#2f383d')
  for(const s of sides){
   box(0,.63,s*.335,.98,.035,.016,edge);box(s*.487,.63,0,.016,.035,.68,edge)
   rod([s*.49,.61,-.1],[s*.565,.63,-.1],.011,dark,.011,6);rod([s*.49,.61,.1],[s*.565,.63,.1],.011,dark,.011,6)
   rod([s*.565,.63,-.115],[s*.565,.63,.115],.016,walnut,.016,8)
  }
  box(.19,.621,-.11,.24,.002,.1,'#59646a');box(-.27,.621,.13,.2,.002,.07,'#59646a')
  // A turner rests on the rim.
  box(-.2,.637,-.05,.09,.006,.11,edge,0,0);rod([-.2,.64,0],[-.2,.67,.3],.01,walnut,.012,6)
 }
 function woodStove(w,p,lit){
  const {box,rod}=w
  for(const s of sides)for(const z of sides)rod([s*.25,0,z*.2],[s*.23,.17,z*.18],.021,dark,.026,8)
  box(0,.43,0,.6,.52,.5,steel)
  plate(w,0,.7,0,.68,.58,.032,shade)
  box(0,.175,0,.64,.02,.54,dark)
  for(const s of sides){box(s*.302,.43,0,.006,.4,.36,shade);for(const y of [.22,.64])for(const z of [-.2,.2])box(s*.304,y,z,.01,.02,.02,rivet)}
  // Hinged door with a small window, and the draught below it.
  box(0,.46,.256,.42,.34,.018,dark)
  box(0,.49,.267,.26,.16,.008,lit?glow:'#4a3a32')
  if(lit)box(0,.462,.272,.2,.06,.004,'#ffd56b')
  for(let i=-1;i<=1;i++)box(i*.075,.49,.273,.01,.16,.006,shade)
  rod([.18,.4,.28],[.18,.5,.28],.012,rivet,.012,6)
  box(0,.24,.258,.26,.05,.012,pot);for(let i=-2;i<=2;i++)box(i*.045,.24,.266,.016,.03,.004,lit?glow:'#1d2325')
  // Stovepipe with a cap, and a kettle keeping warm.
  rod([-.13,.71,-.1],[-.13,1.86,-.1],.062,dark,.062,14)
  for(const y of [.74,1.18,1.62])rod([-.13,y,-.1],[-.13,y+.035,-.1],.071,edge,.071,14)
  rod([-.13,1.92,-.1],[-.13,2,-.1],.125,shade,.02,14)
  for(const s of sides)rod([-.13+s*.05,1.85,-.1],[-.13+s*.05,1.93,-.1],.008,dark,.008,5)
  rod([.15,.717,.03],[.15,.83,.03],.092,'#3f7f86',.07,16);rod([.15,.83,.03],[.15,.852,.03],.05,'#58a0a5',.03,12)
  rod([.225,.76,.03],[.3,.84,.03],.02,'#3f7f86',.012,8)
  rod([.08,.84,.03],[.1,.93,.03],.008,dark,.008,5);rod([.22,.84,.03],[.2,.93,.03],.008,dark,.008,5);rod([.1,.93,.03],[.2,.93,.03],.011,walnut,.011,6)
 }
 function ironLantern(w){
  const {box,rod}=w
  plate(w,0,.02,0,.42,.42,.03)
  rod([0,.03,0],[0,2.16,0],.022,dark,.018,10)
  rod([0,.45,0],[.0,.49,0],.034,edge,.034,10)
  // Two curling arms, one lamp on each.
  for(const [s,h] of [[1,2.13],[-1,1.72]]){
   let a=[0,h-.16,0]
   for(let i=1;i<=9;i++){
    const t=i/9,b=[s*.34*Math.sin(t*Math.PI/2),h-.16+.2*Math.sin(t*Math.PI*.8),0]
    rod(a,b,.014,dark,.014,6);a=b
   }
   const x=a[0],y=a[1]
   rod([x,y,0],[x,y-.07,0],.007,edge,.007,5)
   rod([x,y-.13,0],[x,y-.06,0],.085,dark,.02,10)
   rod([x,y-.33,0],[x,y-.13,0],.06,'#ffe9a8',.06,10)
   for(let i=0;i<4;i++){const q=i*Math.PI/2+.78;rod([x+.066*Math.cos(q),y-.34,.066*Math.sin(q)],[x+.066*Math.cos(q),y-.13,.066*Math.sin(q)],.007,dark,.007,5)}
   rod([x,y-.375,0],[x,y-.33,0],.078,dark,.072,10)
  }
  rod([0,2.16,0],[0,2.22,0],.03,edge,.006,8)
 }
 // One 25 cm cell of an original design: a plate box with rims and rivets.
 function block(w,x,y,z,n){
  const {box}=w,h=.124
  box(x,y,z,.248,.248,.248,[steel,'#6f7d86','#7d8b94'][n%3])
  for(const s of sides){
   box(x,y+s*h,z,.25,.012,.25,shade)
   for(const k of sides)for(const v of sides){
    box(x+k*.088,y+v*.088,z+s*h,.022,.022,.006,rivet)
    box(x+s*h,y+v*.088,z+k*.088,.006,.022,.022,rivet)
   }
  }
  if(n%4===0)box(x+.03,y-.04,z+h,.07,.05,.003,rust)
 }
 const models={fireStove,ironTable,ironGriddle,woodStove,ironLantern}
 const draw=(w,p,s)=>models[p.type](w,p,!!s?.heat)
 // Where the two lamps hang, for the light they cast.
 const lamps=[[.34,1.86],[-.34,1.45]]
 const has=type=>Object.hasOwn(models,type)

 return {draw,has}
 })()
 // +Z faces the entrance. Keep the same seat, doorway and waterline for the
// world, editor, thumbnails, shared camps and first-person bathing animation.
const spa=(()=>{
 const {sin,cos,PI,hypot}=Math
 const ink='#242e31',bronze='#af6237',clay='#914527',edge='#f4c785',slate='#30464b',deep='#25383e'
 const fir=['#a2623a','#b77b46','#c98a53','#b7723e','#bd7e51','#ad663b']
 const cedar=['#693821','#80472c','#70422a','#593326','#804425','#603824']
 const straw=['#d49c5a','#efbe7b','#dda767','#e6b77a']
 const stoneSize=id=>Stones.profile(id).slice(1)
 // Build drystone courses from the collected stones themselves. Choose a
 // level ledge that fits the unchanged footprint of each individual stone.
 function masonry(w,stones,rows){
  const bays=rows.map(([x,z,r,count,start,weight=1])=>({x,z,r,weight,tops:Array(count).fill(start)}))
  for(const id of stones){
   const [width,h,d]=stoneSize(id)
   let best=Infinity,seat
   for(const {x,z,r,weight,tops} of bays){
    for(let i=0;i<=tops.length-width;i++){
     const levels=tops.slice(i,i+width),y=Math.max(...levels)
     const score=(y+.125*h)*weight+(y-Math.min(...levels))*.7
     if(score>=best)continue
     const [dx,dz]=Layout.rotate((i+width/2-tops.length/2)/4,-d/8,r)
     seat={x:x+dx,z:z+dz,r,y,tops,i};best=score
    }
   }
   const {x,z,r,y,tops,i}=seat
   w.stoneMesh(id,x,y+h/8,z,r)
   tops.fill(y+h/4,i,i+width)
  }
 }
 function vessel(w,x,y,z,r,h,count,metal){
  const width=2*r*Math.tan(PI/count)
  for(let j=0;j<count;j++){
   const a=j*PI*2/count
   w.box(x+r*sin(a),y+h/2,z+r*cos(a),width+.004,h,.057,fir[(j*5)%6],a)
   w.box(x+r*sin(a),y+h+.008,z+r*cos(a),width+.009,.018,.073,straw[j%4],a)
   for(const dy of [.15,.79]){
    const ring=r+.036
    w.box(x+ring*sin(a),y+dy*h,z+ring*cos(a),width*ring/r+.009,h*.057,.017,metal,a)
   }
  }
 }
 function sauna(w,p,state,split,cutaway){
  const {box,rod,quad,tri}=w
  const ids=inventory(p,48)
  const glow=state?.turn%4===3?8:state?.turn%4===2?3.1:1.16
  // Sill, raised floor, vestibule and two full-width treads.
  for(const x of [-1.57,-.8,0,.8,1.57])box(x,.069,-.12,.147,.139,3.35,cedar[3])
  for(let j=0;j<21;j++)box((j-10)*.168,.17,-.128,.164,.06,3.384,fir[j%6])
  box(0,.087,1.5,3.57,.161,.081,cedar[2])
  for(let i=0;i<3;i++)box(0,.076,1.619+.13*i,1.39,.058,.128,fir[i+1])
  for(const x of [-.588,.588])box(x,.029,1.75,.122,.058,.388,cedar[0])

  // Long benches, a linden backrest and a spare folded towel.
  for(const x of [-1.24,-.5,.5,1.24]){
   for(const z of [-1.21,-.748])box(x,.407,z,.088,.414,.088,cedar[1])
   box(x,.574,-.97,.108,.083,.646,fir[2])
   box(x,1.052,-1.373,.064,.841,.065,cedar[3])
  }
  for(let i=0;i<6;i++)box(0,.636,-1.267+i*.104,2.82,.048,.095,straw[i%4])
  for(let i=0;i<3;i++){
   box(0,.925+i*.172,-1.316,2.81,.144,.055,straw[i%4])
   box(1.034,.685+i*.049,-.945,.45-i*.011,.047,.36,['#e9ded0','#628690','#e9ded0'][i])
  }
  // The heater firebox sits behind a sturdy guard, with open gaps around
  // the flue. The upper stones occupy a 75 by 50 cm cast metal basket.
  box(-1,.558,.5,.685,.681,.587,ink)
  box(-.649,.548,.5,.022,.361,.411,'#391d18')
  for(let j=0;j<4;j++){
   const h=[.14,.23,.183,.079][j],z=.376+j*.086
   tri([-.635,.389,z-.063],[-.635,.393+h,z+.022],[-.635,.39,z+.051],'#ff7d28',4)
   rod([-.628,.37,z-.037],[-.628,.713,z-.037],.012,ink,.012,5)
  }
  for(const y of [.318,.736,.876,1.012]){
   box(-1,y,.5,.782,.045,.606,slate)
   box(-1,y+.008,.805,.743,.014,.017,bronze)
  }
  rod([-1.235,.762,.284],[-1.235,2.94,.284],.111,ink,.111,16)
  for(const y of [1.532,1.584,2.213])rod([-1.235,y,.284],[-1.235,y+.037,.284],.123,bronze,.123,16)
  // Pull uncut heater stones from the inventory before building the base.
  let left=3
  for(let i=ids.length-1;i>=0&&left>0;i--){
   const [width,h]=stoneSize(ids[i])
   if(width>left||h>1)continue
   w.stoneMesh(ids.splice(i,1)[0],-.625-left/4+width/8,1.095,.537)
   left-=width
  }
  if(left===3){
   const id=ids.pop(),[,h]=stoneSize(id)
   w.stoneMesh(id,-1,1.22-h/8,.54)
  }
  for(const z of [.164,.874])box(-.497,.546,z,.073,.7,.073,cedar[1])
  for(const y of [.526,.84])box(-.492,y,.515,.085,.065,.844,straw[1])
  masonry(w,ids,[
   [-1.906,-.24,1,11,.015,.56],[1.906,-.24,3,11,.012],
   [0,-1.942,2,12,.012],[1.237,1.661,0,5,.008],[-1.237,1.661,0,5,.008]
  ])

  // Ladle, pail and pale wood spoon handle.
  vessel(w,.995,.2,.53,.226,.34,14,ink)
  rod([.995,.417,.53],[.995,.445,.53],.206,'#49777b',.206,18)
  rod([.925,.438,.484],[.652,.816,.555],.021,straw[2])
  rod([.955,.43,.469],[.955,.487,.469],.087,bronze,.088)
  rod([.955,.476,.469],[.955,.488,.469],.071,cedar[0])
  split('extra')
  if(cutaway)return
  // Rear panelling and thermometer.
  for(let i=0;i<20;i++)box((i-9.5)*.17,1.518,-1.506,.167,2.739,.101,fir[(3*i+i%5)%6])
  for(const y of [.32,1.629,2.419])box(0,y,-1.433,3.46,.109,.116,cedar[3])
  for(const [z,r,c] of [[-1.445,.19,ink],[-1.4,.165,bronze],[-1.379,.147,'#e5cda0']])
   rod([.984,1.967,z],[.984,1.967,z+.047],r,c,r,22)
  for(let i=0;i<=10;i++){
   const a=PI*(.78+i*.144)
   box(.984+.122*cos(a),1.967-.122*sin(a),-1.328,.022,.013,.008,ink,0,-a)
  }
  rod([.984,1.967,-1.326],[1.036,2.069,-1.326],.008,clay)
  // Hide this wall separately when the camera is at the rear of the cabin.
  split('saunaBack')
  function window(x,z,a,width,y,h){
   const point=(u,b,d)=>[x+u*cos(a)+d*sin(a),b,z-u*sin(a)+d*cos(a)]
   const piece=(u,b,d,l,m,n,c)=>box(...point(u,b,d),l,m,n,c,a)
   const warm=glow>1.5,shine=warm?'#ffd886':'#b7dad4'
   piece(0,y,0,width,h,.119,ink)
   const n=width>1.1?4:2
   for(let i=0;i<n;i++){
    const l=width*(i/n-.5)+.022,r=l+width/n-.044,b=y-h/2+.029,t=y+h/2-.029
    quad(point(l,b,.065),point(r,b,.065),point(r,t,.065),point(l,t,.065),warm?'#ff9f36':'#40616a',glow)
    tri(point(l,t,.066),point(l,y-.087,.066),point(r,t,.066),shine,glow*.8)
    quad(point(l,b,-.066),point(l,t,-.066),point(r,t,-.066),point(r,b,-.066),'#ffbf65',glow)
   }
   for(const sign of [-1,1]){
    piece(sign*width/2,y,0,.064,h+.121,.17,straw[0])
    piece(0,y+sign*h/2,0,width+.147,.081,.192,cedar[1])
   }
  }
  // Charred cedar outside, lighter boards inside.
  for(const side of [-1,1]){
   for(let j=0;j<17;j++){
    const z=-1.427+.166*j,high=2.688-.137*z
    box(side*1.681,(high+.198)/2,z,.117,high-.198,.162,cedar[(j+3)%6])
    box(side*1.614,(high+.198)/2,z,.021,high-.198,.163,fir[j%6])
   }
   for(const z of [-1.531,1.306])box(side*1.67,1.35,z,.172,2.39,.168,cedar[3])
   window(side*1.744,-.124,side*PI/2,1.81,1.57,.692)
   for(const y of [.78,2.26])box(side*1.769,y,-.123,.094,.111,2.865,ink)
   for(let i=0;i<8;i++)box(side*(.566+i*.149),1.35,1.308,.144,2.32,.106,cedar[(i+3)%6])
   window(side*1.086,1.349,0,.893,1.536,.877)
   const x=side*1.086
   box(x,1.54,1.238,.917,.929,.03,cedar[3])
   for(const k of [-1,1]){
    quad([x+k*.017,1.123,1.22],[x+k*.407,1.123,1.22],[x+k*.407,1.951,1.22],[x+k*.017,1.951,1.22],
     glow>1.5?'#fbab42':'#e6d5a8',glow)
    box(x,1.54+k*.448,1.177,1.083,.073,.156,fir[2])
   }
   for(const y of [1.331,1.753])box(side*1.086,y,1.428,.91,.017,.024,ink)
   for(let i=0;i<6;i++)box(side*(.654+i*.163),.827,1.412,.066,.441,.066,fir[2])
   box(side*.477,1.26,1.339,.096,2.128,.19,straw[0])
   box(side*1.725,1.301,1.603,.098,2.322,.124,cedar[1])
  }
  box(0,2.379,1.339,3.393,.254,.18,ink)
  box(0,2.297,1.44,3.521,.036,.047,bronze)
  // Single-pitch standing seam roof, higher at the back.
  for(let j=0;j<18;j++){
   const z=.007+(j-8.5)*.211,h=2.683-.137*z
   box(0,h,z,3.851,.121,.225,j%3?deep:slate)
   for(const side of [-1,1])box(side*1.929,h-.026,z,.055,.133,.224,bronze)
  }
  for(let j=0;j<11;j++){
   const x=(j-5)*.374
   rod([x,3.016,-1.889],[x,2.503,1.893],.026,slate,.026,7)
  }
  box(0,2.411,1.898,3.894,.169,.101,ink)
  box(0,2.469,1.953,3.912,.045,.028,bronze)
  box(0,2.317,1.892,3.806,.041,.041,edge)
  // Stainless flue with rain cap, collars and ventilation slots.
  const vent=(a,b,r,c,q=r)=>rod([-1.235,a,.284],[-1.235,b,.284],r,c,q,18)
  vent(2.706,2.791,.242,ink,.152)
  vent(2.77,3.475,.123,slate)
  for(const y of [2.813,3.375])vent(y,y+.032,.137,bronze)
  for(const side of [-1,1])box(-1.235+side*.094,3.505,.284,.024,.165,.09,ink)
  vent(3.549,3.637,.22,bronze,.037)
  split('saunaShell')
  // Trimmed cedar door with a strip of smoked glass and solid pull.
  for(let i=0;i<6;i++)box((i-2.5)*.141,1.206,1.319,.137,1.989,.089,fir[(i+2)%6])
  window(0,1.33,0,.55,1.591,.765)
  for(const y of [.326,1.815])box(-.36,y,1.392,.131,.067,.04,ink)
  for(const y of [.869,1.171])rod([.309,y,1.361],[.309,y,1.506],.023,ink)
  rod([.309,.79,1.506],[.309,1.248,1.506],.034,straw[2])
  split('saunaDoor')
 }
 function inventory(p,count){
  const ids=p.stoneIds?.length?[...p.stoneIds]:Array.from({length:count},(_,i)=>i+1)
  return ids.sort((a,b)=>stoneSize(b)[0]-stoneSize(a)[0])
 }
 function coldBath(w,p,split){
  const {rod,box,tri}=w
  masonry(w,inventory(p,36),[
   [0,-1.241,2,10,0,.63],[-1.241,-.006,1,8,0],[1.241,-.006,3,8,0],
   [-.847,1.239,0,3,0,1.39],[.847,1.239,0,3,0,1.39]
  ])
  rod([0,.022,0],[0,.101,0],.91,cedar[2],.91,32)
  vessel(w,0,.033,0,.898,.791,36,slate)
  for(let j=0;j<11;j++){
   const z=(j-5)*.149
   box(0,.103,z,2*Math.sqrt(.75-z*z),.031,.145,straw[j%4])
  }
  for(const x of [-.35,.35])box(x,.16,-.15,.083,.122,.438,cedar[1])
  for(let j=0;j<4;j++)box(0,.218,-.339+j*.124,.89,.044,.117,fir[j+1])
  for(let i=0;i<3;i++){
   const z=1.175-i*.113
   box(0,.113+i*.191,z,.854,.21,.14,cedar[1])
   box(0,.203+i*.191,z,.89,.052,.142,fir[2+i])
  }
  for(const side of [-1,1]){
   const x=side*.482
   rod([x,.075,1.055],[x,.945,1.055],.037,cedar[2])
   rod([x,.962,1.132],[x,.903,.767],.041,straw[2])
   rod([x,.846,1.055],[x,.878,1.055],.043,bronze)
  }
  // Split culm, bound with two turns of rope. A short drop lands on
  // the left of the bather rather than crossing the entrance.
  const cane='#8a9b51',node='#b4b66b',x=-.57
  rod([x,0,-1.083],[x,1.472,-1.083],.089,cane,.084,15)
  for(const y of [.418,.897,1.441])rod([x,y,-1.083],[x,y+.03,-1.083],.095,node,.095,15)
  const spout=t=>[x,1.284-t*.093,-1.144+t*.728]
  rod(spout(0),spout(1),.071,cane,.061,15)
  rod(spout(1),spout(1.004),.048,cedar[3],.048,15)
  for(const t of [.023,.166,.203,.576,.977])rod(spout(t),spout(t+.022),.075,t<.3?cedar[3]:node,.075,15)
  const stream=t=>[x,1.176-.438*t*t,-.414+.128*t]
  for(let i=0;i<8;i++)rod(stream(i/8),stream((i+1)/8),.024-i*.0014,i%2?'#95dcd5':'#c4f4ec',.023-i*.0014,7)
  split('extra')
  // Winding faces upwards. The thumbnail shares this geometry.
  const rim=a=>[.865*Math.cos(a),.75,.865*Math.sin(a)]
  for(let j=0;j<48;j++)tri([0,.75,0],rim((j+1)*PI/24),rim(j*PI/24),'#3ba39e')
  split('bathWater')
 }
 function goemon(w,p,split){
  const {rod,box,quad,tri}=w
  // Curved cast-iron kettle, with a flared rim and riveted lifting lugs.
  const ring=(r,y,t)=>[sin(t)*r,y,cos(t)*r]
  const profile=[[.526,.294],[.621,.346],[.738,.498],[.799,.733],[.826,.937],[.868,.972],[.864,1.016],[.814,1.032],[.767,1.014],[.752,.943],[.732,.666],[.649,.404]]
  for(let j=0;j<40;j++){
   const a=PI*j/20,b=PI*(j+1)/20
   for(let k=1;k<profile.length;k++){
    const tint=k===5?'#66513d':k===6||k===7?'#666b67':k===2?'#282b2b':k>=9?'#264046':'#343b3d'
    quad(ring(...profile[k-1],a),ring(...profile[k-1],b),ring(...profile[k],b),ring(...profile[k],a),tint)
   }
   if(j%2===0)rod(ring(.826,.93,a),ring(.84,.93,a),.014,bronze,.013,6)
  }
  // A floating cedar board sinks under the bather's weight.
  for(let i=-4;i<=4;i++)box(0,.399,i*.128,2*Math.sqrt(.411-i*i*.128**2),.061,.122,fir[(i+6)%6])
  for(const side of [-1,1]){
   rod([side*.641,.938,.531],[side*.716,1.114,.562],.028,ink)
   rod([side*.641,.938,.316],[side*.716,1.114,.302],.028,ink)
   rod([side*.716,1.114,.294],[side*.716,1.114,.581],.039,straw[0])
  }
  rod([0,.007,0],[0,.358,0],.747,'#3c3431',.676,28)
  masonry(w,inventory(p,24),[
   [0,-1.219,2,9,.009],[-1.218,-.109,1,8,.009],[1.218,-.446,3,5,.009],[0,1.218,0,8,.003,2.29]
  ])
  // Stoking hatch on the right, clear of the entry steps.
  const out=[.85,.524]
  const point=(d,y,t)=>[out[0]*d-out[1]*t,y,out[1]*d+out[0]*t]
  const angle=Math.atan2(out[0],out[1])
  box(...point(.858,.177,0),.652,.342,.56,'#514237',angle)
  box(...point(1.154,.176,0),.546,.308,.058,ink,angle)
  box(...point(1.186,.173,0),.48,.251,.018,'#1f1e20',angle)
  for(let j=-2;j<=2;j++)rod(point(1.221,.066,j*.074),point(1.221,.295,j*.074),.009,slate,.009,6)
  for(let i=0;i<4;i++){
   const z=1.177-.089*i
   box(0,.187*(i+1),z,.715,.065,.145,fir[(i+2)%6])
   for(const x of [-.3,.3])box(x,.0935*(i+1),z,.079,.187*(i+1),.076,cedar[3])
  }
  const flue=(y,r,h,c)=>rod([.715,y,-.783],[.715,y+h,-.783],r,c,r,16)
  flue(.021,.164,.769,ink);flue(.66,.108,1.205,deep)
  for(const y of [.733,1.107,1.8])flue(y,.127,.041,bronze)
  for(const x of [.634,.796])box(x,1.894,-.783,.022,.154,.059,ink)
  rod([.715,1.968,-.783],[.715,2.022,-.783],.174,bronze,.04,16)
  split('extra')
  for(let j=0;j<48;j++)tri([0,.94,0],ring(.756,.94,j*PI/24),ring(.756,.94,(j+1)*PI/24),'#5fa9a4')
  split('bathWater')
  for(let i=-3;i<=3;i++){
   const t=i*.061
   tri(point(1.201,.061,t-.046),point(1.201,.061,t+.047),point(1.201,.217+.066*cos(i*7.9),t+.021),'#ff6928',3.1)
   tri(point(1.205,.061,t-.029),point(1.205,.061,t+.029),point(1.205,.171+.05*sin(i*9),t-.017),'#ffce57',5)
  }
  split('goemonFire')
 }
 const weave=['#b59250','#daa967','#e4b879','#f9db98','#9d6943','#cc8e56']
 const moss=['#375b4c','#4c806a','#355d58','#335350']
 function pillow(w,x,y,z,width,depth,slope=0){
  const {quad,rod}=w
  const point=(i,j,top)=>{
   const dy=.012+.082*(1-i*i)*(1-j*j)
   return [x+i*width*.5,y+top*dy+i*width*.5*slope,z+j*depth*.5*(1-.047*i*i)]
  }
  for(let i=0;i<7;i++)for(let j=0;j<9;j++){
   const a=2*i/7-1,b=2*j/9-1,d=2/7,e=2/9
   for(const side of [-1,1])quad(point(a,b,side),point(a+d,b,side),point(a+d,b+e,side),point(a,b+e,side),j===1||j===7?'#d9a057':'#f2e3ba')
  }
  for(const side of [-1,1]){
   rod(point(-1,side,0),point(1,side,0),.013,straw[1],.013,6)
   rod(point(side,-1,0),point(side,1,0),.013,straw[1],.013,6)
  }
 }
 function hammock(w,split){
  const {box,rod,quad}=w
  for(const side of [-1,1]){
   const x=side*1.094
   box(x,.079,0,.171,.123,1.393,cedar[2])
   for(const k of [-1,1]){
    box(x,.156,k*.325,.192,.069,.161,ink)
    rod([x,.171,k*.326],[side*1.407,1.06,0],.044,fir[3],.046,8)
   }
   const arm=t=>[side*(.908+.767*t),.128+1.386*t,0]
   rod(arm(0),arm(1),.084,cedar[1],.068,10)
   for(let j=0;j<5;j++)rod(arm(.846+.023*j),arm(.866+.023*j),.084,j%2?straw[0]:weave[2],.083,10)
   rod([side*1.637,1.407,0],[side*1.507,1.407,0],.034,bronze,.031)
  }
  for(const k of [-1,1])box(0,.162,k*.089,2.374,.12,.089,cedar[2])
  split('extra')
  // Bias-woven vines under tension between two spreader sticks. The
  // whole sling, ties and cushion pivot around the stationary end pins.
  const point=(x,t)=>[x,.57+.258*x*x+.108*t*t,t*(.424+.068*x*x)]
  for(let i=0;i<36;i++)for(let j=0;j<16;j++){
   const x=(i-18)*.06,t=(j-8)/8
   const c=j===0||j===15?cedar[4]:j===2||j===13?straw[1]:
    ((i+Math.abs(j-7.5))%10<5?moss[(i+j)%4]:weave[(i+j)%4])
   quad(point(x,t),point(x+.06,t),point(x+.06,t+.119),point(x,t+.119),c)
  }
  for(const side of [-1,1]){
   const x=side*1.08
   rod(point(x,-1.13),point(x,1.13),.031,cedar[1],.031,9)
   for(let j=-6;j<=6;j++){
    const grip=[side*1.547,1.407,0],knot=point(x,j/6)
    rod(knot,grip,.009,weave[(j+6)%5],.01,6)
    rod(knot,[knot[0],knot[1]+.072,knot[2]],.018,fir[3],.014,6)
   }
   for(let j=0;j<24;j++){
    const a=(j-12)*.09
    rod(point(a,side),point(a+.09,side),.014,straw[j%4],.014,6)
    if(j===0||j===23)continue
    const knot=point(a+.045,side);knot[1]-=.069
    rod(point(a,side),knot,.006,weave[0],.006,5)
    rod(knot,point(a+.09,side),.006,weave[0],.006,5)
    if(!(j%2))rod(knot,[knot[0],knot[1]-.109,knot[2]],.008,straw[1],.021,6)
   }
  }
  pillow(w,-.837,.796,0,.351,.644,-.416)
  split('hammockWeave')
 }
 function wicker(w,type){
  const {rod,box,quad}=w,chair=type==='vineChair'
  const cane=(a,b,r=.024,c=weave[0])=>rod(a,b,r,c,r,7)
  // Alternate the raised strand of each cell to create a shallow basket weave.
  function plait(at,n,m){
   for(let i=0;i<n;i++)for(let j=0;j<m;j++){
    const a=i/n,b=j/m,side=(i+j)%2
    const u=(1-.056*side)/n,v=(1-.056*(1-side))/m
    quad(at(a,b),at(a+u,b),at(a+u,b+v),at(a,b+v),weave[(i%3+side*3)%6])
   }
  }
  if(type==='vineShelf'){
   for(const s of [-1,1]){
    const x=s*.747
    box(x,.698,-.258,.086,1.393,.089,cedar[0])
    box(x,.066,0,.128,.115,.707,fir[3])
    cane([x,.111,.287],[x,.554,-.264],.031,cedar[1])
    for(const k of [-1,1]){
     const z=.235*k
     cane([x,.264,z],[x,1.349,z],.016)
     cane([x,1.349,z],[x,1.581,-.113],.017)
     for(const y of [.285,.801,1.32]){
      for(let j=0;j<3;j++)cane([x,y+j*.022,z],[x,y+(j+1)*.022,z],.034,weave[j*2])
     }
    }
    cane([x,1.594,-.26],[x,1.594,.101],.032,cedar[0])
    cane([x,1.393,-.26],[x,1.584,-.26],.036,cedar[0])
   }
   cane([-.785,1.599,-.092],[.785,1.599,-.092],.044,fir[0])
   for(const y of [.285,.801,1.32]){
    for(let i=0;i<4;i++)box(0,y,.134*(i-1.5),1.704,.046,.125,fir[i+2])
    plait((u,v)=>[1.622*(u-.5),y+.029,.476*(v-.5)],32,7)
    for(const z of [-.25,.25])cane([-.851,y+.047,z],[.851,y+.047,z],.018)
   }
   return
  }
  const h=chair?.45:.48,x=chair?.456:1.042,z=.487
  for(const side of [-1,1]){
   for(const k of [-1,1]){
    const leg=t=>[side*(x+.038-.066*t),.019+h*t,k*(z+.026-.056*t)]
    cane(leg(0),leg(1),.044,cedar[1])
    for(const t of [.156,.22,.79,.86])cane(leg(t),leg(t+.058),.048,weave[2])
   }
   cane([-x,h-.018,z*side],[x,h-.018,z*side],.035,fir[3])
   cane([x*side,h-.018,-z],[x*side,h-.018,z],.035,cedar[4])
   for(const y of [-.124,-.086,-.054])cane([-x,h+y,z*side],[x,h+y,z*side],.017,straw[1])
   plait((u,v)=>[x*side*(.945+.055*v),h-.114+v*.107,z*(u*2-1)],12,3)
  }
  plait((u,v)=>[x*(2*u-1),h+.016*(2*v-1)**2,z*(2*v-1)],chair?17:33,17)
  if(chair){
   const at=(u,t)=>[x*(2*u-1)*(1+.065*t),h+.716*t+.043*(1-(2*u-1)**2)*t,-.378-.171*t]
   plait(at,17,13)
   for(let i=0;i<10;i++)cane(at(i/10,1),at((i+1)/10,1),.035,cedar[4])
   for(const side of [-1,1]){
    const end=(1+side)/2
    cane(at(end,0),at(end,1),.034,fir[1])
    cane([side*x,h,.393],[side*x,.721,.374],.033,fir[3])
    cane([side*x,.721,.411],at(end,.412),.042,cedar[1])
    for(let i=0;i<6;i++)cane([side*x,.722,.244-.068*i],[side*x,.722,.214-.068*i],.044,straw[i%4])
   }
  }else{
   pillow(w,-.8,.541,0,.396,.772)
   // Woven throw hanging over both ends of the foot rail.
   for(let i=0;i<11;i++){
    const c=i%4===1?straw[1]:moss[i%4],a=.414+i*.041
    box(a,h+.025,0,.041,.025,1.046,c)
    for(const side of [-1,1])box(a,h-.084,side*.52,.041,.23,.026,c)
    cane([a,h-.197,.52],[a,h-.282,.521],.008,straw[1])
   }
  }
 }

 return (w,p)=>{
  const split=()=>{}
  if(p.type==='sauna')sauna(w,p,{},split,false)
  else if(p.type==='coldBath')coldBath(w,p,split)
  else if(p.type==='goemon')goemon(w,p,split)
  else if(p.type==='hammock')hammock(w,split)
  else wicker(w,p.type)
 }
 })()
 function recovered(w,type){
  const {box,rod,quad,tri}=w,{PI,sin,cos}=Math,tau=2*PI
  const oak='#975430',nut='#532f25',elm='#db9e56',gold='#e5ae43',brass='#b37d35',black='#20232a',ivory='#fff0cc'
  const red='#a83735',wine='#622533',blue='#3b829c',green='#256550',mint='#8cc4a5',stone='#d6cbb0'
  const pair=[-1,1],tones=[red,elm,'#eac653',green,blue,wine]
  const post=(x,z,a,b,r,c,r2=r,n=10)=>rod([x,a,z],[x,b,z],r,c,r2,n)
  const disk=(x,y,z,r,d,c)=>rod([x,y,z],[x,y,z+d],r,c,r,20)
  function feet(x,z,h,r=.04,c=nut){
   for(const i of pair)for(const j of pair){
    post(i*x,j*z,0,h,r*.72,c,r)
    post(i*x,j*z,.015,.046,r*.85,brass)
   }
  }
  function arc(n,fn,r,c){
   let p=fn(0)
   for(let i=1;i<=n;i++){const q=fn(i/n);rod(p,q,r,c,r,6);p=q}
  }
  function oval(x,y,z,a,b,d,c,n=12){
   const p=(i,j)=>[x+a*sin(tau*i/n)*cos(j*PI/6),y+b*sin(j*PI/6),z+d*cos(tau*i/n)*cos(j*PI/6)]
   for(let i=0;i<n;i++)for(let j=-3;j<3;j++)quad(p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),c)
  }
  function books(x,y,z,n){
   for(let i=0;i<n;i++){
    const a=x+i*.072,h=.185+.09*sin(i*4)**2
    box(a,y+h/2,z,.068,h,.19,tones[(i*5+n)%6])
    for(const t of [.18,.83])box(a,y+h*t,z+.097,.058,.009,.005,gold)
   }
  }
  function drawer(x,y,z,w,h){
   box(x,y,z,w,h,.046,oak);box(x,y,z+.024,w-.052,h-.03,.009,nut)
   disk(x,y,z+.029,.023,.033,gold)
  }
  switch(type){
   case 'RFpiano':
    feet(.606,.27,.66,.055,black)
    box(0,.61,-.129,1.36,1.2,.38,black)
    box(0,1.21,-.13,1.43,.054,.424,nut)
    box(0,.674,.159,1.392,.119,.37,black)
    for(let j=0;j<28;j++){
     const x=(j-13.5)*.045
     box(x,.749,.213,.043,.036,.24,ivory)
     if(![2,6].includes(j%7))box(x+.022,.78,.165,.027,.042,.14,black)
    }
    box(0,.881,.076,1.29,.015,.03,gold)
    for(const j of pair){
     box(j*.138,1.01,.112,.27,.202,.015,ivory,j*.11)
     for(let n=0;n<6;n++)box(j*.137,.96+n*.02,.136,.215,.006,.006,nut)
     box(j*.064,.07,.16,.053,.032,.2,gold)
    }
    break
   case 'RFthrone':
    feet(.317,.302,.43,.07,brass)
    box(0,.48,0,.79,.16,.74,wine);box(0,1,-.308,.78,1.05,.12,gold)
    box(0,1,-.239,.67,.96,.092,red)
    for(const s of pair){
     post(s*.392,.276,.38,.784,.057,gold)
     box(s*.39,.788,.022,.116,.085,.71,wine)
     post(s*.397,-.31,.42,1.59,.05,brass)
     oval(s*.397,1.6,-.31,.072,.097,.072,gold)
    }
    for(let i=-2;i<=2;i++){
     const x=i*.123
     tri([x-.12,1.5,-.24],[x+.12,1.5,-.24],[x,1.675+.12*cos(i*1.3),-.24],gold)
     for(let j=0;j<5;j++)disk(x,.666+j*.165,-.196,.019,.018,gold)
    }
    break
   case 'RFrocker':
    for(const s of pair){
     const x=s*.291
     arc(14,u=>[x,.029+.165*(2*u-1)**2,u*1.112-.556],.028,oak)
     for(const j of pair)rod([x,.052,j*.213],[x,.663,j*.175],.027,nut)
     rod([x,.45,-.211],[x,1.11,-.424],.038,oak)
     box(x,.659,0,.077,.04,.635,elm)
    }
    for(let i=-4;i<=4;i++)rod([i*.063,.42,-.2],[i*.063,1.087,-.418],.014,elm)
    box(0,1.09,-.414,.641,.129,.054,oak);box(0,.427,0,.607,.071,.526,oak)
    oval(0,.477,.03,.279,.052,.253,green)
    break
   case 'RFsofa':
    feet(.817,.333,.211,.05)
    box(0,.272,0,1.829,.247,.833,'#7c3923')
    box(0,.636,-.339,1.91,.669,.204,'#934329')
    for(const s of pair){
     box(s*.853,.504,.008,.235,.426,.84,'#a55732')
     rod([s*.853,.7,-.366],[s*.853,.7,.421],.121,oak)
     disk(s*.853,.7,.421,.086,.014,nut)
     box(s*.375,.456,.093,.741,.175,.682,'#b76940')
     box(s*.375,.727,-.195,.732,.445,.183,'#b1663d')
     for(let j=0;j<3;j++)disk(s*(.155+.218*j),.754,-.105,.018,.02,nut)
     box(s*.604,.681,.127,.249,.267,.14,s<0?blue:ivory,.3*s,.29*s)
    }
    break
   case 'RFcanopy':
    box(0,.326,0,1.79,.243,2.02,nut)
    box(0,.542,0,1.73,.216,1.95,ivory)
    box(0,.653,.353,1.784,.112,1.323,blue)
    box(0,.714,-.233,1.785,.029,.19,mint)
    for(const s of pair){
     oval(s*.413,.711,-.665,.375,.124,.21,ivory)
     for(const j of pair){
      const x=s*.875,z=j*1.013
      post(x,z,0,2.22,.046,nut);post(x,z,2.17,2.25,.065,gold)
      const knot=[x*.95,1,z*.946]
      for(const dy of [.01,2.07])for(const d of [.52,.8]){
       tri([x,dy,z],[x*d,dy,z],knot,ivory)
       tri([x,dy,z],[x,dy,z*d],knot,'#f3d5ae')
      }
      box(knot[0],1,knot[2],.142,.112,.141,gold)
     }
    }
    box(0,2.101,0,1.932,.122,2.18,blue)
    box(0,2.047,1.095,1.903,.035,.024,gold)
    break
   case 'RFhammock':{
    box(0,.083,0,1.648,.106,.108,nut)
    for(const s of pair){
     box(s*.652,.045,0,.132,.09,.907,oak)
     rod([s*.638,.073,0],[s*1.172,1.085,0],.046,oak)
     for(let i=-3;i<=3;i++)rod([s*1.147,1.049,0],[s*.894,.785,i*.119],.008,ivory)
     rod([s*.894,.785,-.39],[s*.894,.785,.39],.023,elm)
    }
    const pt=(i,j)=>[i*.11175,.36+.426*(i/8)**2+.052*(j/3)**2*(1-(i/8)**2),j*.119]
    for(let i=-8;i<8;i++)for(let j=-3;j<3;j++)quad(pt(i,j),pt(i,j+1),pt(i+1,j+1),pt(i+1,j),tones[j+3])
    break
   }
   case 'RFegg':
    post(0,0,0,.056,.548,black,.54,24)
    arc(24,u=>[0,.041+1.973*sin(PI*u/2),-.5*cos(PI*u/2)],.031,black)
    post(0,0,1.715,2.014,.014,brass)
    for(let j=0;j<15;j++)arc(14,u=>[.509*cos(j*PI/14)*sin(PI*u),1.035+.688*cos(PI*u),.132-.583*sin(j*PI/14)*sin(PI*u)],.015,elm)
    arc(24,u=>[.506*cos(u*tau),1.035+.688*sin(u*tau),.132],.029,oak)
    oval(0,.574,-.038,.45,.152,.386,ivory)
    oval(0,.86,-.215,.346,.299,.134,'#ce6946')
    break
   case 'RFtub':
    for(let i=0;i<28;i++){
     const a=tau*i/28
     box(.662*sin(a),.316,.662*cos(a),.145,.632,.069,i%2?elm:'#c78d47',a)
    }
    for(const y of [.1,.493])post(0,0,y,y+.044,.693,black,.693,28)
    post(0,0,.542,.552,.636,'#76bbba',.636,32)
    box(0,.667,-.474,.887,.06,.25,elm)
    post(.18,-.467,.697,.809,.097,ivory)
    break
   case 'RFbilliards':
    feet(.96,.511,.781,.098)
    box(0,.732,0,2.412,.204,1.362,nut);box(0,.837,0,2.188,.024,1.152,green)
    for(const s of pair){
     box(1.144*s,.855,0,.102,.064,1.31,oak)
     box(0,.855,s*.62,2.342,.064,.109,oak)
     for(const j of [-1,0,1])post(j*1.083,.582*s,.867,.893,.063,black)
    }
    for(let i=0;i<5;i++)for(let j=0;j<=i;j++)oval(.35+i*.071,.889,(j-i/2)*.08,.04,.04,.04,tones[(i+j)%6],8)
    oval(-.627,.889,.18,.04,.04,.04,ivory)
    rod([-1.034,.884,.4],[.197,.884,-.31],.023,elm,.011)
    break
   case 'RFchess':
    post(0,0,0,.064,.351,nut,.311);post(0,0,.064,.685,.112,brass,.061)
    box(0,.716,0,.88,.08,.88,oak)
    for(let i=-4;i<4;i++)for(let j=-4;j<4;j++){
     const x=i*.09+.045,z=j*.09+.045
     box(x,.762,z,.09,.014,.09,(i+j)%2?black:ivory)
     if(j>=2||j< -2){
      const c=j>0?elm:nut,h=.818+(j===3||j===-4?.047+.03*cos(i):0)
      post(x,z,.769,h,.034,c,.012,7);oval(x,h,z,.021,.022,.021,c,6)
     }
    }
    break
   case 'RFbookcase':
    box(0,.951,-.209,1.416,1.902,.053,nut)
    for(const s of pair)box(.68*s,.95,0,.054,1.9,.437,oak)
    for(let j=0;j<=5;j++){
     box(0,.041+j*.36,0,1.42,.064,.441,oak)
     if(j<5)books(-.596,.073+j*.36,.069,17-j%3*3)
    }
    box(0,1.919,0,1.488,.074,.477,brass)
    break
   case 'RFvanity':
    feet(.481,.237,.682,.055,ivory)
    box(0,.7,0,1.144,.143,.59,ivory)
    for(const j of [-1,0,1]){
     drawer(.376*j,.696,.305,.353,.11)
     const x=.382*j,a=-.49*j,z=j?-.159:-.237
     box(x,1.137,z,j?.296:.488,.738,.052,gold,a)
     box(x+.032*sin(a),1.137,z+.032*cos(a),j?.252:.438,.696,.02,'#acd8d8',a)
    }
    for(let i=0;i<3;i++){
     const x=i*.093-.454
     post(x,.143,.772,.863,.041,tones[i]);post(x,.143,.862,.904,.023,gold)
    }
    break
   case 'RFtrunk':
    box(0,.22,0,.916,.44,.62,nut)
    rod([-.455,.404,0],[.455,.404,0],.302,oak,.302,20)
    for(const x of [-.342,.342]){
     box(x,.2,0,.068,.389,.648,brass)
     rod([x-.034,.405,0],[x+.034,.405,0],.316,brass,.316,20)
     for(let j=1;j<=3;j++)disk(x,j*.102,.324,.011,.007,gold)
    }
    box(0,.412,.319,.14,.177,.046,gold);disk(0,.423,.344,.026,.011,black)
    break
   case 'RFglobe':{
    post(0,0,0,.06,.293,nut);post(0,0,.06,.52,.07,oak,.042)
    const sphere=(u,v)=>[.357*sin(u)*cos(v),.854+.357*sin(v),.357*cos(u)*cos(v)]
    for(let j=-10;j<10;j++)for(let i=-20;i<20;i++){
     const u=i*PI/20,v=j*PI/20,k=PI/20
     const land=(x,y,a,b)=>((u-x)/a)**2+((v-y)/b)**2<1+.2*sin(9*u+13*v)
     const c=j< -8||j>=9?ivory:land(.1,.06,.33,.57)||land(.58,.75,.96,.4)||land(-1.62,.73,.64,.52)||land(-1.22,-.24,.28,.62)||land(2.27,-.52,.31,.243)?elm:blue
     quad(sphere(u,v),sphere(u+k,v),sphere(u+k,v+k),sphere(u,v+k),c)
    }
    arc(40,u=>[.363*cos(tau*u),.854,.363*sin(tau*u)],.006,brass)
    arc(36,u=>[.413*cos(tau*u),.854+.413*sin(tau*u),0],.019,brass)
    break
   }
   case 'RFscreen':
    for(let j=0;j<4;j++){
     const x=(j-1.5)*.466,a=j%2?.417:-.417
     box(x,.795,0,.513,1.59,.047,nut,a)
     box(x+.03*sin(a),.795,.03*cos(a),.467,1.481,.015,gold,a)
     const panel=(u,y,d)=>[x+u*cos(a)+d*sin(a),y,d*cos(a)-u*sin(a)]
     for(let k=0;k<3;k++){
      const d=.041+.002*k
      tri(panel(-.223,.11,d),panel(.223,.11,d),panel(.137*cos(k*4),.47+.63*sin(j*2+k)**2,d),[blue,green,nut][k])
     }
     if(j===2)rod(panel(0,1.245,.043),panel(0,1.245,.051),.157,red,.157,24)
    }
    break
   case 'RFcart':
    for(const x of [-.373,.373])for(const j of pair){
     disk(x,.073,.266*j,.073,.036,black);post(x,.251*j,.081,.941,.018,brass)
    }
    for(const y of [.177,.737])box(0,y,0,.857,.05,.604,oak)
    oval(-.167,.905,0,.14,.134,.14,ivory)
    post(-.167,0,1.025,1.059,.046,gold)
    rod([-.06,.899,0],[.06,1.019,0],.05,ivory,.023)
    arc(12,u=>[-.26-.109*sin(PI*u),.91+.091*cos(PI*u),0],.014,gold)
    for(const s of pair)post(.21,s*.139,.763,.857,.054,ivory,.076)
    books(-.312,.203,.093,6)
    break
   case 'RFbonsai':
    feet(.33,.209,.33);box(0,.361,0,.854,.067,.562,nut)
    post(0,0,.394,.589,.231,blue,.33,12)
    arc(11,u=>[.081*sin(8*u),.589+u*.635,.02],.05,nut)
    for(let i=0;i<7;i++){
     const x=.275*cos(i*2.4)*(1-i*.1),z=.22*sin(i*2.4),y=.741+i*.083
     rod([0,y-.089,0],[x,y,z],.026,nut,.015)
     oval(x,y,z,.194,.083,.157,i%2?green:'#488052')
    }
    break
   case 'RFstove':
    feet(.297,.268,.211)
    box(0,.504,0,.768,.617,.632,black)
    box(0,.496,.33,.592,.376,.047,brass);box(0,.496,.357,.538,.312,.016,wine)
    for(let i=0;i<6;i++)tri([i*.079-.237,.356,.371],[i*.079-.14,.356,.371],[i*.079-.17,.529+.09*sin(i*4),.371],i%2?red:elm)
    post(0,-.184,.81,1.997,.11,black)
    for(const y of [.85,1.39,1.938])post(0,-.184,y,y+.05,.127,brass)
    post(-.169,.119,.812,1,.133,red);post(-.169,.119,1,1.031,.089,black)
    break
   case 'RFwine':
    for(const j of pair)box(j*.54,.572,0,.065,1.144,.573,nut)
    for(let i=0;i<=5;i++){
     box(0,.031+.218*i,0,1.13,.058,.577,oak)
     if(i<5)for(let j=-2;j<=2;j++){
      const y=.139+.218*i,x=.199*j
      disk(x,y,-.225,.076,.303,(j+i)%2?green:wine)
      disk(x,y,.078,.032,.197,black);disk(x,y,.276,.035,.05,gold)
     }
    }
    break
   case 'RFdesk':
    feet(.613,.249,.745)
    box(0,.769,0,1.42,.08,.67,oak)
    box(-.453,.401,0,.421,.644,.57,nut)
    for(let i=0;i<4;i++)drawer(-.453,.171+i*.15,.291,.39,.13)
    books(-.591,.81,-.131,6)
    box(.173,.816,.048,.464,.012,.338,ivory,-.15)
    rod([.057,.828,.181],[.326,.828,.094],.009,black)
    post(.514,-.171,.81,.922,.043,blue)
    rod([.51,.901,-.17],[.616,1.27,-.198],.009,nut)
    oval(.586,1.169,-.19,.037,.109,.023,ivory)
    break
   case 'RFharp':
    post(0,0,0,.107,.325,nut,.31)
    rod([-.143,.091,0],[.429,1.271,0],.136,elm,.045)
    rod([-.21,.107,0],[-.384,1.681,0],.057,gold)
    const arm=u=>[-.384+.813*u,1.681-.41*u-.123*sin(u*tau),0]
    arc(22,arm,.053,gold)
    for(let i=1;i<20;i++){
     const top=arm(i/20)
     rod([-.21+i*.031,.131+i*.054,0],top,.004,i%4?ivory:red,.004,5)
    }
    oval(-.384,1.665,0,.089,.119,.094,gold)
    break
   case 'RFtelescope':
    for(let i=0;i<3;i++)rod([.637*sin(tau*i/3),.019,.637*cos(tau*i/3)],[0,1.125,0],.027,oak,.048)
    post(0,0,1.095,1.34,.079,black)
    const pt=t=>[.58*t,1.34+.284*t,.176*t]
    rod(pt(-1),pt(1),.057,gold,.138)
    for(const t of [-1,-.55,0,.86])rod(pt(t),pt(t+.118),.114+.044*t,black)
    rod(pt(.99),pt(1.092),.105,blue)
    break
   case 'RFeasel':
    for(const s of pair)rod([s*.401,.014,.228],[0,1.571,0],.027,oak)
    rod([0,.014,-.32],[0,1.456,0],.03,nut)
    box(0,.542,.19,.933,.052,.191,oak)
    box(0,.978,.138,.813,.832,.043,ivory)
    box(0,.978,.169,.741,.762,.024,'#ef9451')
    disk(.114,1.124,.181,.148,.011,ivory)
    box(0,.725,.199,.741,.256,.019,blue)
    for(let i=0;i<4;i++)tri([-.37,.852,.212],[.37,.852,.212],[i*.227-.335,.954+.16*sin(i*4)**2,.212],i%2?green:'#34415e')
    break
   case 'RFfountain':
    post(0,0,0,.21,.703,stone,.724,28);post(0,0,.211,.22,.65,blue,.65,28)
    post(0,0,.214,1.332,.158,stone,.067)
    for(let i=0;i<2;i++){
     const y=.63+i*.496,r=.426-i*.159
     post(0,0,y-.172,y,.154,stone,r,24);post(0,0,y,y+.018,r-.023,blue)
     for(let j=0;j<7;j++)arc(8,u=>[(r+.078*u)*sin(tau*j/7),y+.035-.452*u*u,(r+.078*u)*cos(tau*j/7)],.012,'#96d5e1')
    }
    oval(0,1.346,0,.102,.102,.102,gold)
    break
   case 'RFparasol':
    post(0,0,0,.097,.317,black,.199);post(0,0,.097,2.41,.035,ivory)
    post(0,0,.721,.8,.645,elm,.645,24)
    const rim=i=>[1.187*cos(tau*i/16),1.917,1.187*sin(tau*i/16)]
    for(let i=0;i<16;i++){
     const p=rim(i),q=rim(i+1),c=i%2?ivory:'#df4b37'
     tri([0,2.383,0],q,p,c)
     quad(p,q,[q[0],1.792,q[2]],[p[0],1.792,p[2]],c)
     rod([0,2.355,0],p,.01,nut,.01,6)
    }
    for(const s of pair){
     post(s*.921,0,0,.442,.074,black)
     post(s*.921,0,.442,.527,.245,red,.247,20)
    }
    break
   case 'RFloom':
    for(const s of pair){
     const x=s*.52
     box(x,.05,0,.1,.1,.89,nut)
     box(x,.72,-.32,.084,1.44,.084,oak)
     rod([x,.07,-.32],[x,.69,.34],.042,elm)
     box(x,.67,0,.08,.08,.8,oak)
    }
    for(const [y,z] of [[1.35,-.32],[.67,.32],[.72,-.32]])
     rod([-.59,y,z],[.59,y,z],.063,elm)
    for(let i=-15;i<=15;i++){
     const x=i*.028
     rod([x,1.35,-.252],[x,.768,-.252],.005,ivory,.005,5)
    }
    box(0,.98,-.23,.949,.057,.046,nut)
    for(let i=0;i<12;i++)box(0,.735,-.264+.052*i,.884,.014,.052,[wine,red,ivory,blue][i%4])
    oval(.19,.77,.12,.173,.027,.042,oak)
    break
   case 'RFwheel':
    feet(.434,.19,.31,.029)
    box(0,.324,0,1.086,.067,.467,oak)
    box(-.192,.59,-.112,.071,.599,.068,nut)
    box(.378,.667,0,.07,.643,.072,elm)
    disk(-.192,.774,-.14,.061,.242,brass)
    arc(32,t=>[-.192+.383*cos(t*tau),.774+.383*sin(t*tau),0],.025,oak)
    for(let i=0;i<12;i++)rod([-.192,.774,0],[-.192+.383*cos(i*PI/6),.774+.383*sin(i*PI/6),0],.012,elm)
    rod([.271,1,0],[.54,1,0],.076,ivory)
    for(const s of pair)rod([-.192,.774+s*.38,0],[.377,1+s*.08,0],.006,ivory)
    box(0,.048,.267,.352,.056,.193,nut)
    rod([0,.064,.25],[-.192,.774,.094],.014,brass)
    break
   case 'RFmarimba':
    feet(.624,.153,.811,.029,black)
    for(const s of pair)box(0,.786,s*.152,1.381,.059,.04,nut)
    for(let i=0;i<16;i++){
     const x=-.63+i*.084,d=.65-.019*i
     box(x,.839,0,.078,.048,d,i%2?oak:'#b06d41')
     post(x,0,.093+.029*i,.81,.035,brass)
     for(const s of pair)post(x,s*d*.34,.863,.869,.009,black)
    }
    for(const s of pair){
     rod([s*.228,.882,.164],[-s*.19,.91,-.091],.011,elm)
     oval(-s*.19,.91,-.091,.047,.047,.047,wine,8)
    }
    break
   case 'RFdrums':
    disk(0,.34,-.179,.34,.62,wine)
    disk(0,.34,.44,.34,.032,brass);disk(0,.34,.472,.304,.009,ivory)
    disk(.134,.231,.482,.058,.005,black)
    for(const s of pair){
     const x=.21*s,a=.693*s,h=s<0?1.136:1.254
     post(x,.041,.5,.892,.016,black)
     post(x,.041,.71,.941,.18,wine);post(x,.041,.941,.961,.19,ivory)
     post(a,0,.105,h,.015,stone)
     for(let i=0;i<3;i++)rod([a,.22,0],[a+.19*cos(i*tau/3),.014,.19*sin(i*tau/3)],.014,black)
     post(a,0,h-.045,h,.265,gold,.048,24)
     post(a,0,h,h+.041,.035,brass)
    }
    post(-.45,.341,0,.527,.027,stone)
    post(-.45,.341,.43,.618,.201,wine);post(-.45,.341,.617,.63,.21,ivory)
    post(0,-.48,0,.461,.048,stone);post(0,-.48,.46,.528,.21,black)
    break
   case 'RFcello':
    for(const s of pair)rod([s*.302,.022,.211],[0,.282,-.109],.021,nut)
    rod([0,.02,-.26],[0,.857,-.092],.025,nut)
    post(0,0,0,.29,.011,black)
    oval(0,.398,0,.269,.25,.134,'#b96120',16)
    oval(0,.711,0,.205,.191,.113,oak,16)
    box(0,.569,.012,.254,.25,.177,oak)
    box(0,1.018,.101,.071,.784,.037,black)
    oval(0,1.418,.091,.058,.078,.054,elm)
    box(0,.461,.141,.128,.085,.031,elm)
    for(const s of pair){
     arc(9,t=>[s*(.126+.02*sin(t*tau)),.474+.19*t,.114],.008,black)
     for(const h of [1.28,1.358])rod([0,h,.093],[.099*s,h,.093],.014,nut)
    }
    for(let i=-1.5;i<2;i++)rod([.017*i,.202,.088],[.011*i,1.39,.134],.003,ivory,.003,5)
    rod([.339,.006,.19],[.251,1.14,.156],.012,brass)
    rod([.367,.006,.19],[.258,1.14,.156],.004,ivory)
    break
   case 'RFshogi':
    feet(.295,.295,.158,.044,elm)
    box(0,.209,0,.83,.182,.83,'#dfa84f')
    for(let i=0;i<10;i++){
     const a=(i-4.5)*.083
     box(a,.301,0,.004,.003,.75,nut);box(0,.301,a,.75,.003,.004,nut)
    }
    for(const s of pair){
     box(0,.064,s*.715,.663,.127,.488,s<0?green:wine)
     for(let i=-4;i<=4;i++)for(const row of [2,4]){
      const x=.083*i,z=s*row*.083
      box(x,.315,z,.061,.022,.052,ivory)
      tri([x-.03,.326,z-.026*s],[x+.03,.326,z-.026*s],[x,.326,z-.046*s],ivory)
      box(x,.328,z,.009,.005,.028,black)
     }
     post(.526*s,.29*s,0,.229,.091,nut,.077);post(.526*s,.29*s,.229,.256,.097,elm)
    }
    break
   case 'RFdart':{
    for(const s of pair){
     box(s*.306,.028,0,.132,.056,.684,nut)
     box(s*.306,.873,-.051,.048,1.687,.063,oak)
    }
    const ring=(i,r)=>[r*sin(i*PI/10),1.33+r*cos(i*PI/10),.071]
    disk(0,1.33,-.07,.446,.128,black)
    for(let i=0;i<20;i++)for(const [a,b,stripe] of [[0,.19,0],[.19,.224,1],[.224,.357,0],[.357,.386,1]]){
     quad(ring(i,a),ring(i+1,a),ring(i+1,b),ring(i,b),stripe?(i%2?red:green):i%2?black:ivory)
    }
    disk(0,1.33,.073,.066,.012,green);disk(0,1.33,.085,.028,.011,red)
    for(let i=-1;i<=1;i++){
     const x=.133*i,y=1.35+i*.083
     rod([x,y,.075],[x,y+.05,.272],.005,stone,.013)
     tri([x,y+.032,.204],[x-.032,y+.063,.299],[x+.032,y+.063,.299],blue)
    }
    break
   }
   case 'RFfoosball':
    feet(.677,.378,.704,.06)
    box(0,.698,0,1.59,.089,.894,green)
    for(const s of pair){
     box(0,.776,s*.439,1.609,.22,.058,oak)
     box(.784*s,.791,0,.077,.196,.91,nut)
     box(.742*s,.792,0,.013,.099,.248,black)
     box(.408*s,.744,0,.012,.004,.812,ivory)
    }
    for(let i=0;i<6;i++){
     const x=(i-2.5)*.23,s=i%2?1:-1
     rod([x,.837,-.51*s],[x,.837,.688*s],.012,stone)
     rod([x,.837,.523*s],[x,.837,.687*s],.026,black)
     for(const j of [-1,0,1]){
      if(j&&(i===0||i===5))continue
      box(x,.828,j*.261,.061,.151,.049,s>0?blue:red)
      oval(x,.919,j*.261,.033,.033,.033,ivory,6)
     }
    }
    oval(.239,.786,.155,.043,.043,.043,ivory,8)
    break
   case 'RFswing':
    for(const s of pair){
     for(const j of pair)rod([s*.939,.018,j*.622],[s*.875,1.956,0],.051,oak)
     box(s*.907,.833,0,.081,.08,.78,elm)
     for(const j of pair)rod([s*.62,1.897,0],[s*.62,.494,j*.231],.012,ivory)
     box(.636*s,.698,0,.084,.05,.454,oak)
     post(.636*s,.166,.469,.705,.022,oak)
    }
    rod([-1.052,1.95,0],[1.052,1.95,0],.061,elm)
    for(let i=0;i<5;i++){
     box(0,.479,-.2+.1*i,1.341,.055,.09,oak)
     box(0,.554+i*.104,-.208,1.341,.092,.048,elm)
    }
    box(0,.538,.035,1.17,.088,.39,mint)
    break
   case 'RFgreenhouse':
    box(0,.098,0,1.882,.196,1.364,green)
    for(let i=-2;i<=2;i++){
     const x=i*.46
     for(const s of pair){
      post(x,s*.654,.19,1.29,.019,green)
      rod([x,1.29,s*.654],[x,1.85,0],.021,green)
      if(i<2)quad([x,1.29,s*.655],[x+.46,1.29,s*.655],[x+.46,1.85,0],[x,1.85,0],(i+s)%2?'#8abfc0':'#a6d4d0')
     }
    }
    box(0,1.853,0,1.961,.046,.063,green)
    box(0,.735,-.664,1.84,1.092,.022,'#9dcac6')
    for(const s of pair){
     box(0,1.288,.653*s,1.941,.049,.049,green)
     box(.92*s,.745,0,.034,1.088,1.303,'#77aaae')
    }
    for(let i=-3;i<=3;i++){
     const x=i*.24,z=i%2?.354:-.273
     post(x,z,.196,.392,.074,oak,.112)
     post(x,z,.391,.74+.19*cos(i*5),.01,green)
     for(let j=0;j<5;j++)rod([x,.373,z],[x+.128*sin(2.4*j),.657+.209*sin(j*4+i),z+.137*cos(2.4*j)],.048,j%2?green:'#72a548',.005,6)
     oval(x,.744+.19*cos(i*5),z,.061,.05,.066,i%2?gold:red,7)
    }
    break
   case 'RFterrarium':
    feet(.314,.19,.648,.031,brass)
    box(0,.657,0,.842,.077,.612,nut)
    post(0,0,.695,.804,.313,nut,.34,8)
    for(let i=0;i<8;i++){
     const a=i*PI/4,x=.331*sin(a),z=.331*cos(a)
     post(x,z,.793,1.196,.011,brass)
     rod([x,1.196,z],[0,1.416,0],.01,brass)
     if(z<0)quad([x,.794,z],[x,1.193,z],[.331*sin(a+PI/4),1.193,.331*cos(a+PI/4)],[.331*sin(a+PI/4),.794,.331*cos(a+PI/4)],'#76acac')
     oval(x*.54,.823,z*.54,.125,.046+.048*(i%2),.12,i%2?'#789b42':green,8)
    }
    arc(8,t=>[.331*sin(t*tau),1.196,.331*cos(t*tau)],.012,gold)
    for(let i=-1;i<=1;i++){
     const h=1.061-.119*i
     post(.098*i,0,.819,h,.019,ivory)
     oval(.098*i,h,0,.067,.039,.067,i?red:elm,8)
    }
    break
   case 'RFsailboat':
    feet(.482,.19,.58)
    box(0,.6,0,1.362,.072,.551,nut)
    for(const s of pair)box(.297*s,.686,0,.079,.115,.323,brass)
    for(let j=0;j<4;j++)box(0,.753+.051*j,0,.844+.125*j,.051,.243+.036*j,j%2?oak:nut)
    for(let i=-1;i<=1;i++){
     const x=.374*i,h=1.858-.209*Math.abs(i)
     post(x,0,.937,h,.016,oak)
     tri([x,h,0],[x+.17,h-.041,0],[x,h-.083,0],red)
     for(let j=0;j<2;j++){
      const b=1.025+j*(h-1.14)/2,t=b+(h-1.19)/2
      rod([x-.184,t,0],[x+.184,t,0],.011,brass)
      for(const s of pair)quad([x,b,.092],[x,t,0],[x+s*.148,t,0],[x+s*.163,b,.02],ivory)
     }
    }
    for(const s of pair)rod([s*.582,.941,0],[s*.374,1.54,0],.006,ivory)
    break
   case 'RFchimes':
    for(const s of pair){
     box(s*.602,.054,0,.114,.108,.613,oak)
     post(s*.602,0,.08,1.515,.033,nut)
    }
    rod([-.708,1.474,0],[.708,1.474,0],.038,elm)
    for(let i=-1;i<=1;i++){
     const x=.384*i,h=i?1.192:1.049,c=i<0?blue:i?red:green
     post(x,0,h+.09,1.465,.007,brass)
     oval(x,h,0,.124,.139,.124,c)
     post(x,0,h-.122,h-.101,.108,gold)
     post(x,0,h-.29,h-.124,.006,nut)
     box(x,h-.469,0,.101,.362,.012,ivory)
     for(let j=-1;j<=1;j++)disk(x+.012*j,h-.464+j*.092,.006,.022,.01,c)
    }
    break
   case 'RFtea':
    box(0,.03,0,1.196,.06,.952,'#bdad6c')
    for(const s of pair)box(s*.569,.063,0,.058,.009,.952,green)
    box(.254,.107,-.138,.524,.091,.524,nut)
    post(.254,-.138,.151,.211,.21,brass)
    oval(.254,.339,-.138,.205,.169,.205,black)
    post(.254,-.138,.479,.531,.126,nut,.085)
    arc(15,t=>[.254+.209*cos(PI*t),.372+.285*sin(PI*t),-.14],.014,black)
    post(-.299,-.181,.063,.321,.14,mint)
    post(-.299,-.181,.321,.36,.146,green)
    post(-.177,.211,.059,.214,.074,ivory,.151)
    post(-.177,.211,.214,.219,.122,'#7e9a44')
    post(.148,.279,.06,.232,.045,elm,.013)
    for(let i=0;i<12;i++)rod([.148,.204,.279],[.148+.063*sin(tau*i/12),.313,.279+.063*cos(tau*i/12)],.006,elm)
    break
   case 'RFpottery':
    feet(.289,.236,.631,.037,oak)
    post(0,0,.097,.183,.424,nut,.423,24)
    post(0,0,.183,.689,.041,black)
    box(0,.625,0,.815,.079,.743,oak)
    post(0,0,.684,.754,.324,stone,.324,24)
    for(let i=0;i<8;i++){
     const r=j=>.107+.095*sin(.54*j)
     post(0,0,.752+.056*i,.752+.056*(i+1),r(i),i%2?'#b45c34':'#bf6d46',r(i+1),18)
    }
    post(0,0,1.196,1.237,.041,oak,.072)
    post(0,0,1.237,1.239,.054,nut)
    rod([-.336,.689,.315],[.203,.689,.332],.012,elm)
    break
  }
 }
 function electrics(w,k,active=false){
  const {box,rod,tri}=w,{PI,sin,cos}=Math,both=[-1,1]
  const ink='#222931',iron='#465563',chrome='#c2cccf',gold='#e6a34a',cream='#fff0c9',
   blue='#24607e',teal='#308074',aqua='#69bbcc',red='#bd3e37',wine='#692d31',soil='#5a3929',
   lamp=active?'#c3ff57':'#364945',lit=active?'#fff7a8':'#987c52'
  const post=(x,z,y,h,r,c,q=r,n=16)=>rod([x,y,z],[x,y+h,z],r,c,q,n)
  const disk=(x,y,z,r,c,d=.012)=>rod([x,y,z],[x,y,z+d],r,c,r,16)
  function pipe(r,c,...pts){
   for(let i=1;i<pts.length;i++)rod(pts[i-1],pts[i],r,c,r,7)
  }
  function dial(x,y,z,r){
   disk(x,y,z,r,ink);disk(x,y,z+.012,r*.81,chrome)
   box(x,y+r*.18,z+.025,.005,r*.92,.004,red,0,active?-.63:.63)
  }
  function feet(x,z,h=.024){
   for(const i of both)for(const j of both)post(x*i,z*j,0,h,.024,ink,.029,8)
  }
  function vents(x,y,z,width,n){
   for(let i=0;i<n;i++)box(x,y+i*.017,z,width,.008,.006,ink)
  }
  switch(k){
   case 'purifier':
    box(0,.026,0,.43,.052,.36,blue)
    box(0,.243,-.097,.39,.422,.105,cream)
    for(const i of both){
     const x=-.089+.062*i
     post(x,.031,.083,.042,.032,chrome,.056)
     post(x,.031,.125,.21,.056,i===1?aqua:teal)
     post(x,.031,.335,.047,.061,blue)
     for(let j=0;j<6;j++)box(x,.15+.029*j,.087,.036,.005,.004,cream)
    }
    box(0,.431,-.016,.41,.086,.231,cream)
    pipe(.013,chrome,[.114,.405,0],[.114,.365,0],[.114,.365,.095],[.114,.323,.095])
    if(active)post(.114,.095,.169,.154,.005,aqua)
    post(.114,.095,.052,.122,.043,'#6a929e',.061)
    disk(.115,.433,.099,.017,lamp)
    break
   case 'iceShaver':
    box(0,.028,0,.4,.056,.338,teal)
    for(const i of both){
     post(i*.158,0,.055,.383,.022,teal)
     for(const y of [.055,.35])post(i*.158,0,y,.04,.035,gold)
    }
    box(0,.407,0,.375,.041,.192,teal)
    post(0,0,.304,.098,.061,chrome,.139)
    post(0,0,.409,.162,.14,'#5cc1bb',.132)
    post(0,0,.571,.048,.137,teal,.078)
    disk(0,.493,.135,.038,cream);disk(0,.493,.148,.024,active?lit:red)
    post(0,.023,.055,.115,.053,cream,.13)
    post(0,.023,.17,.089,.126,active?'#ed9099':aqua,.025)
    for(let i=0;i<5;i++)post(.054*sin(i*2.4),.023+.054*cos(i*2.4),.213,.018,.015,red,.009)
    break
   case 'dehydrator':
    feet(.19,.16);box(0,.258,-.021,.5,.47,.39,'#a6542a')
    box(0,.236,.177,.464,.378,.018,ink)
    for(let j=0;j<5;j++){
     const y=.07+.071*j
     box(0,y,.199,.43,.02,.035,chrome)
     for(let i=-3;i<=3;i++)box(.054*i,y+.024,.193,.043,.021,.028,active?gold:wine,0,.16*sin(i+j))
    }
    dial(-.15,.46,.174,.034)
    vents(.026,.444,.176,.19,3);disk(.164,.46,.18,.018,lamp)
    break
   case 'sealer':
    box(0,.036,-.093,.496,.072,.203,ink)
    box(0,.094,-.098,.506,.052,.201,chrome)
    box(0,.119,-.109,.408,.014,.068,iron)
    for(let j=0;j<5;j++)box(.067*j-.13,.129,-.107,.046,.009,.034,j===4?lamp:teal)
    box(0,.027,.096,.318,.009,.197,'#9ac6c8')
    for(const i of both)box(.145*i,.033,.097,.008,.004,.193,cream)
    for(let i=0;i<3;i++)box(0,.047,.045+i*.051,.207,.025,.04,'#d88666',-.11+i*.073)
    break
   case 'footBath':
    post(0,0,0,.19,.205,red,.241,24)
    post(0,0,.19,.037,.245,cream,.244,24)
    post(0,0,.227,.004,.209,blue,.21,24)
    for(const i of both)for(let j=0;j<5;j++){
     const z=.054*j-.11
     rod([.091*i-.046,.234,z],[.091*i+.046,.234,z],.014,active?aqua:teal)
    }
    box(0,.247,-.195,.259,.048,.098,cream)
    box(0,.272,-.195,.094,.008,.063,lamp)
    for(const i of both)post(.093*i,-.195,.272,.012,.019,red)
    break
   case 'massager':
    feet(.26,.32,.065)
    box(0,.211,-.07,.667,.301,.807,ink)
    box(0,.43,-.02,.616,.175,.71,wine)
    for(let j=0;j<7;j++){
     const y=.56+j*.104,z=-.285-j*.033
     box(0,y,z,.658,.121,.192,j%2?'#813539':wine)
     for(const s of both)box(.3*s,y,z+.11,.114,.127,.122,wine)
    }
    box(0,1.197,-.37,.44,.166,.123,'#a65346')
    for(const i of both){
     box(.36*i,.492,0,.157,.329,.638,ink)
     box(.36*i,.677,0,.162,.074,.648,wine)
     box(.151*i,.286,.411,.274,.32,.219,iron)
     box(.151*i,.306,.509,.163,.269,.058,ink)
    }
    box(.36,.722,.159,.114,.026,.203,chrome)
    box(.36,.737,.123,.088,.01,.069,lamp)
    break
   case 'dehumidifier':
    feet(.153,.103)
    box(0,.374,-.014,.418,.71,.284,cream)
    box(0,.206,.136,.378,.322,.027,'#7faab3')
    box(0,.305,.151,.161,.033,.016,iron)
    vents(0,.418,.13,.332,13)
    box(0,.699,.135,.306,.046,.022,blue);disk(.114,.7,.148,.012,lamp)
    for(let j=-3;j<=3;j++)box(0,.735,j*.029,.342,.012,.015,iron)
    break
   case 'growLamp':
    box(0,.033,0,.782,.066,.414,teal)
    for(const i of both)post(.36*i,0,.06,.615,.019,iron)
    box(0,.657,0,.776,.076,.244,ink)
    for(const i of both)rod([-.33,.602,.071*i],[.33,.602,.071*i],.026,active?'#ff99dd':'#b4a4b0')
    disk(.3,.657,.122,.015,lamp)
    for(let i=-1;i<=1;i++){
     const x=.208*i
     post(x,0,.066,.126,.069,'#b05938',.094)
     post(x,0,.192,.008,.088,soil)
     post(x,0,.196,.172,.005,teal)
     for(let j=0;j<6;j++){
      const a=j*2.4+i,y=.22+.025*j,tip=[x+.105*sin(a),y+.076,.105*cos(a)]
      for(const s of both)tri([x,y,0],tip,[x+.071*sin(a+s*.53),y+.067,.071*cos(a+s*.53)],s>0?'#83b443':'#477531')
     }
    }
    break
   case 'sprinkler':
    post(0,0,0,.048,.225,teal,.191)
    post(0,0,.048,.144,.113,blue,.093)
    post(0,0,.192,.127,.037,chrome);post(0,0,.319,.063,.07,gold)
    for(let j=0;j<3;j++){
     const a=j*2*PI/3+(active?.45:0),point=(r,t,y)=>[r*cos(a)-t*sin(a),y,r*sin(a)+t*cos(a)]
     pipe(.022,gold,point(0,0,.355),point(.194,0,.355),point(.216,.06,.405))
     rod(point(.216,.06,.405),point(.216,.116,.445),.03,active?aqua:teal,.017)
    }
    disk(0,.115,.098,.023,lamp)
    break
   case 'wormBin':
    feet(.16,.133,.098)
    for(let j=0;j<3;j++){
     const y=.095+j*.138
     box(0,y+.063,0,.45,.133,.39,j%2?'#50703c':'#6f904b')
     box(0,y+.131,0,.48,.022,.416,'#354e36')
     box(0,y+.075,.207,.138,.025,.034,cream)
     for(let i=-4;i<=4;i++)disk(i*.044,y+.031,.194,.007,ink,.004)
    }
    box(0,.541,0,.498,.052,.429,teal)
    post(0,0,.566,.093,.081,ink,.064);disk(0,.611,.071,.017,lamp)
    break
   case 'nutMill':
    box(0,.026,0,.337,.052,.324,soil)
    box(0,.173,-.068,.265,.251,.161,red)
    post(0,0,.259,.092,.131,red)
    post(0,0,.351,.142,.057,chrome,.163)
    post(0,0,.493,.009,.145,soil)
    for(let j=0;j<18;j++)post(.107*cos(j*2.4)*sin(j),.11*sin(j*2.4),.502,.023,.019,j%2?gold:cream,.009,6)
    post(0,.084,.188,.08,.038,iron,.052)
    post(0,.082,.052,.091,.048,cream,.078)
    disk(0,.303,.129,.016,lamp)
    break
   case 'steamPot':
    post(0,0,0,.123,.186,red,.199)
    dial(0,.063,.187,.038)
    for(const y of [.123,.265]){
     post(0,0,y,.141,.197,chrome,.201,24)
     post(0,0,y,.014,.207,iron)
     for(const i of both)box(i*.225,y+.093,0,.087,.037,.105,ink)
    }
    post(0,0,.406,.067,.205,active?aqua:'#829b9e',.091)
    post(0,0,.473,.04,.036,ink,.058)
    break
   case 'synthesizer':
    feet(.463,.145)
    box(0,.081,0,1.098,.119,.443,ink)
    for(const i of both)box(.545*i,.104,0,.035,.181,.46,soil)
    for(let j=0;j<21;j++){
     const x=(j-10)*.049
     box(x,.148,.089,.046,.031,.251,cream)
     if(j%7!==2&&j%7!==6)box(x+.024,.177,.031,.025,.035,.142,ink)
    }
    for(let j=0;j<15;j++){
     const x=(j-7)*.068
     post(x,-.157,.14,.031,.021,j%4?iron:red)
     box(x,.15,-.073,.039,.018,.021,active&&j%3===0?lit:j%2?red:gold)
    }
    break
   case 'planetarium':
    post(0,0,0,.069,.211,blue,.19)
    dial(0,.038,.197,.027)
    for(const i of both){
     post(.185*i,0,.063,.232,.022,gold)
     rod([.13*i,.295,0],[.212*i,.295,0],.032,chrome)
    }
    for(let j=0;j<10;j++){
     const a=j*PI/10,b=(j+1)*PI/10
     post(0,0,.298-.162*cos(a),.162*(cos(a)-cos(b)),.002+.162*sin(a),j===5?gold:'#293759',.002+.162*sin(b),24)
    }
    for(let i=0;i<55;i++){
     const p=r=>[r*cos(i*2.4)*sin(i*.51),.298+r*cos(i*.51),r*sin(i*2.4)*sin(i*.51)]
     rod(p(.15),p(.167),i%5?.005:.009,lit,.004,6)
    }
    post(0,0,.453,.062,.052,ink);post(0,0,.515,.008,.041,active?'#adf6ff':blue)
    break
   case 'pinball':
    for(const i of both)for(const j of both)post(.282*i,.54*j,0,.742,.022,chrome,.035,8)
    box(0,.796,0,.69,.224,1.286,red)
    box(0,.909,.064,.609,.013,1.115,'#113754')
    box(0,1.126,-.556,.682,.485,.158,wine)
    box(0,1.148,-.468,.614,.341,.034,blue)
    for(let j=-2;j<=2;j++){
     disk(.111*j,1.204,-.446,.049,j%2?gold:lit)
     box(j*.09,1.072,-.444,.063,.068,.019,active?red:ink)
    }
    for(let i=-1;i<=1;i++)for(let j=0;j<3;j++){
     const x=.17*i+.024*cos(j*2.3),z=j*.218-.322
     post(x,z,.916,.037,.051,chrome)
     post(x,z,.953,.016,.046,j%2?red:lit,.036)
    }
    for(const i of both){
     box(.321*i,.948,0,.025,.093,1.26,gold)
     box(i*.116,.944,.416,.189,.055,.052,cream,.41*i)
    }
    disk(.196,.795,.641,.038,ink,.041)
    box(0,.793,.646,.115,.141,.014,iron)
    break
  }
 }
 const extra={catalog:Object.fromEntries(["purifier","iceShaver","dehydrator","sealer","footBath","massager","dehumidifier","growLamp","sprinkler","wormBin","nutMill","steamPot","synthesizer","planetarium","pinball"].map(k=>[k,true])),draw:electrics}
 const furniture={catalog:Object.fromEntries(["RFpiano","RFthrone","RFrocker","RFsofa","RFcanopy","RFhammock","RFegg","RFtub","RFbilliards","RFchess","RFbookcase","RFvanity","RFtrunk","RFglobe","RFscreen","RFcart","RFbonsai","RFstove","RFwine","RFdesk","RFharp","RFtelescope","RFeasel","RFfountain","RFparasol","RFloom","RFwheel","RFmarimba","RFdrums","RFcello","RFshogi","RFdart","RFfoosball","RFswing","RFgreenhouse","RFterrarium","RFsailboat","RFchimes","RFtea","RFpottery"].map(k=>[k,true])),draw:recovered}
 function salvage(w,type,active=false){
  if(extra.catalog[type])return extra.draw(w,type,active)
  if(furniture.catalog[type])return furniture.draw(w,type)
  const {box,rod,quad,tri}=w,{cos,sin,PI}=Math
  const rubber='#191d1e',charcoal='#303941',steel='#cbd6da',nickel='#ddd7bf',rust='#9a532d'
  const ivory='#ebdcb9',red='#ae3924',mint='#70aca4',teal='#24605d',gold='#ce9e4b'
  const glass='#2c4954',chrome='#d7e1dd'
  const lamp=active?'#a2ff54':'#793123',lit=active?'#fff087':'#262d32',hot=active?'#ff5520':'#673a31'
  // Cross sections for spun metal, enamel, glass and rubber parts.
  function drum(x,y,z,r,h,c,top=r,n=20){
   rod([x,y,z],[x,y+h,z],r,c,top,n)
  }
  function pipe(radius,color,...points){
   for(let i=1;i<points.length;i++)rod(points[i-1],points[i],radius,color,radius,7)
  }
  function hoop(x,y,z,r,c,gauge=.003,n=24){
   const p=j=>[x+r*cos(j*PI*2/n),y+r*sin(j*PI*2/n),z]
   for(let i=0;i<n;i++)rod(p(i),p(i+1),gauge,c,gauge,5)
  }
  function grille(x,y,z,r){
   disk(x,y,z,r,.005,steel)
   disk(x,y,z+.005,r*.93,.005,rubber)
   for(let j=-8;j<=8;j++){
    const t=j*.101
    box(x,y+r*t,z+.011,2*r*Math.sqrt(.83-t*t),r*.044,.002,'#756f60')
   }
  }
  function feet(x,z,r,h){
   for(const a of [-x,x])for(const b of [-z,z])rod([a,0,b],[a,h,b],r,rubber,r*1.24,8)
  }
  function disk(x,y,z,r,h,c){
   rod([x,y,z],[x,y,z+h],r,c,r,24)
  }
  function dial(x,y,z,r,a){
   disk(x,y,z,r,.009,rubber)
   disk(x,y,z+.009,r*.88,.012,steel)
   disk(x,y,z+.021,r*.733,.009,charcoal)
   box(x,y,z+.031,r*.31,r*1.31,.007,nickel,0,a)
   for(let j=-4;j<=4;j++){
    const b=j*.589
    box(x-r*1.18*sin(b),y+r*1.18*cos(b),z+.002,.003,.008,.004,steel,0,b)
   }
  }
  function antenna(a,b){
   const mid=a.map((v,i)=>v*.48+b[i]*.52)
   rod(a,mid,.007,steel,.006,8);rod(mid,b,.0045,nickel,.0037,8)
   rod(b,[b[0],b[1]+.013,b[2]],.008,rubber,.007,8)
  }
  function scratches(x,y,z,width){
   for(let j=0;j<13;j++){
    const a=x+width*sin(j*8.2)*.4,b=z+.072*cos(j*3.433)
    tri([a,y,b],[a+.007,y,b+.005],[a+width*.084,y,b+.009],j%3?'#756654':rust)
   }
  }
  if(sprays[type]){
   const black=type==='sprayBlack',paint=black?'#191d23':'#fffcf3',ink=black?'#f8edcc':'#152e37'
   // Rolled steel rims, enamel colour swatch and exposed red nozzle.
   drum(0,0,0,.036,.005,steel,.039,32)
   drum(0,.005,0,.038,.155,paint,.038,32)
   drum(0,.015,0,.0383,.028,teal,.0383,32)
   drum(0,.043,0,.0383,.005,gold,.0383,32)
   drum(0,.145,0,.0383,.006,ink,.0383,32)
   drum(0,.16,0,.039,.005,chrome,.038,32)
   drum(0,.165,0,.037,.013,steel,.016,32)
   drum(0,.178,0,.017,.005,chrome)
   drum(0,.183,0,.004,.005,charcoal)
   drum(0,.188,0,.012,.015,'#ed4724')
   disk(.003,.195,.011,.0034,.0015,ivory)
   disk(.003,.195,.0125,.0016,.001,charcoal)
   // A two-tone droplet faces the catalogue camera.
   const mark=(u,y)=>[.0195+.866*u,y,.0338-.5*u]
   const drop=t=>mark(.019*sin(t)*(1-.45*cos(t)),.094+.032*cos(t))
   for(let j=0;j<24;j++)tri(mark(0,.094),drop((j+1)*PI/12),drop(j*PI/12),j<12?ink:gold)
  }else if(type==='tv'){
   feet(.333,.176,.031,.045)
   // Wood veneer case, tapered rear tube housing and a stepped metal bezel.
   box(0,.338,.039,.845,.59,.443,'#865438')
   box(0,.334,-.227,.656,.431,.103,'#454039')
   box(0,.329,-.295,.393,.293,.057,charcoal)
   for(let j=-9;j<=9;j++)box(j*.029,.492,-.281,.012,.076,.008,rubber)
   for(let s of [-1,1])for(let j=0;j<8;j++)
    box(s*.423,.414+j*.018,-.067,.003,.008,.163,'#472b1e')
   box(0,.34,.263,.809,.548,.022,'#ac9876')
   box(0,.34,.276,.793,.535,.013,charcoal)
   box(-.08,.342,.284,.602,.496,.009,rubber)
   // Strongly rounded glass, slightly domed toward the viewer. Use a
   // continuous cool sky reflection across the top third of the dark CRT.
   const screen=(i,j,r=1)=>{
    const x=i/10.5-1,y=j/6-1
    return [-.08+.285*r*x*(1-.128*y**8),.342+.216*r*y*(1-.128*x**8),r===1?.291+.032*(1-x*x)*(1-y*y):.299]
   }
   const testCard=['#dae3db','#fff35c','#31d4cb','#5cbb46','#d467bf','#c43f28','#4163ba']
   for(let i=0;i<21;i++)for(let j=0;j<12;j++){
    const c=active?(j<2?'#344653':testCard[Math.floor(i/3)]):j>8?'#526c75':j>6?'#435d69':'#2a4049'
    quad(screen(i,j),screen(i+1,j),screen(i+1,j+1),screen(i,j+1),c,.81+.18*sin(i*PI/21))
   }
   for(const j of [0,12])for(let i=0;i<21;i++)
    quad(screen(i,j),screen(i+1,j),screen(i+1,j,1.039),screen(i,j,1.039),'#978c74')
   for(const i of [0,21])for(let j=0;j<12;j++)
    quad(screen(i,j),screen(i,j+1),screen(i,j+1,1.039),screen(i,j,1.039),'#978c74')
   box(.305,.34,.285,.145,.497,.011,'#423e38')
   dial(.305,.496,.29,.051,.43);dial(.305,.357,.29,.045,-.94)
   for(let j=0;j<12;j++)box(.305,.121+.011*j,.293,.109,.006,.006,rubber)
   box(.292,.269,.294,.058,.018,.008,nickel)
   box(.351,.269,.295,.015,.014,.009,lamp)
   rod([0,.633,-.081],[0,.674,-.081],.084,charcoal,.052)
   for(const j of [-1,1])antenna([j*.035,.665,-.081],[j*.298,1.025+j*.052,-.105])
   scratches(.14,.6336,.126,.553)
  }else if(type==='microwave'){
   const enamel='#dbcfae'
   feet(.261,.15,.022,.023)
   box(0,.208,-.033,.655,.37,.396,enamel)
   box(0,.207,-.233,.591,.313,.011,'#aaa591')
   for(let j=0;j<9;j++)for(const k of [-1,1])
    box(k*.328,.286,-.189+.021*j,.003,.101,.01,'#4d524e')
   // Inset oven window behind a metal mesh, thick gasket and side handle.
   box(0,.208,.169,.642,.354,.012,rubber)
   box(-.073,.208,.183,.479,.34,.022,'#c9bda3')
   box(-.087,.21,.195,.416,.278,.011,charcoal)
   box(-.087,.21,.202,.378,.234,.007,active?'#ffb359':'#1d3136')
   for(let j=-8;j<=8;j++)box(-.087,.209+j*.012,.206,.372,.002,.002,'#394c4e')
   for(const k of [-1,1])box(.144,.206+k*.123,.212,.031,.027,.04,'#8e8779')
   box(.144,.206,.229,.036,.273,.022,nickel)
   box(.246,.208,.185,.138,.341,.024,enamel)
   box(.246,.335,.199,.103,.04,.006,active?'#8ccb83':'#243c3b')
   dial(.246,.252,.197,.034,.98);dial(.246,.152,.197,.034,-.67)
   box(.246,.073,.204,.102,.037,.014,'#928778')
   for(let j=0;j<10;j++)box(.04+.022*j,.3936,-.129,.011,.002,.136,'#6e685b')
   scratches(-.148,.394,.033,.387)
   for(const a of [-.283,.267])box(a,.046,.197,.029,.008,.003,rust)
  }else if(type==='radio'){
   feet(.173,.073,.014,.017)
   box(0,.15,-.014,.479,.268,.198,'#964020')
   box(0,.15,.086,.46,.24,.014,'#ddb97d')
   box(0,.15,.094,.435,.218,.011,charcoal)
   // Large slatted speaker, AM/FM tuning window and mechanical pointer.
   grille(-.103,.15,.099,.101)
   box(.111,.201,.102,.178,.073,.006,active?lit:'#cebe86')
   for(let j=0;j<=19;j++)box(.036+j*.008,.217,.106,.002,j%4?.015:.028,.003,'#4c3f32')
   box(.137,.201,.108,.004,.069,.004,'#b6351a')
   box(.111,.186,.107,.157,.004,.003,rubber)
   dial(.064,.108,.095,.031,.3);dial(.159,.108,.095,.031,-1.1)
   for(const a of [-.193,.193]){
    box(a,.314,-.017,.016,.105,.028,steel)
    box(a,.288,-.017,.032,.014,.047,rubber)
   }
   box(0,.368,-.017,.405,.022,.033,rubber)
   antenna([.17,.278,-.075],[-.146,.685,-.106])
   for(let i=0;i<4;i++)box(.031+.03*i,.29,.038,.023,.02,.03,i===0?'#d46535':nickel)
   scratches(-.058,.2847,-.008,.256)
  }else if(type==='fridge'){
   feet(.29,.264,.041,.084)
   box(0,.826,-.048,.768,1.515,.634,'#52857e')
   box(0,.83,.271,.754,1.462,.018,rubber)
   // Two enamel doors with inset trim and bright, curved latch handles.
   for(const [y,h,handle] of [[.582,.948,.949],[1.322,.486,1.181]]){
    box(0,y,.3,.757,h,.052,mint)
    box(0,y,.328,.71,h-.054,.016,'#83bbae')
    for(const a of [-1,1])box(.367,y+a*(h/2-.066),.294,.039,.07,.05,steel)
    pipe(.017,chrome,[-.31,handle,.328],[-.279,handle,.357],[-.112,handle,.357],[-.077,handle,.327])
   }
   box(.204,1.434,.34,.196,.044,.01,active?lamp:teal)
   for(let i=0;i<5;i++)box(.142+i*.032,1.434,.348,.015,.028,.007,nickel,0,-.24)
   box(0,.723,-.348,.667,1.222,.033,charcoal)
   for(let j=0;j<14;j++)box(-.304+.047*j,.728,-.368,.013,1.149,.013,rubber)
   scratches(0,1.584,-.106,.708)
  }else if(type==='washer'){
   feet(.276,.274,.045,.045)
   box(0,.459,-.031,.701,.832,.677,'#e3ded1')
   box(0,.865,-.019,.716,.052,.702,nickel)
   box(0,.778,.318,.685,.139,.023,steel)
   box(-.224,.779,.331,.194,.108,.009,ivory)
   box(-.224,.807,.336,.131,.021,.005,charcoal)
   box(.205,.788,.332,.209,.076,.008,active?'#96bfdf':rubber)
   for(let j=0;j<5;j++)box(.135+j*.037,.732,.336,.026,.014,.009,j===4?teal:chrome)
   dial(-.023,.778,.332,.052,-.64)
   disk(0,.398,.305,.281,.022,charcoal)
   disk(0,.398,.326,.262,.022,chrome)
   disk(0,.398,.348,.221,.021,glass)
   disk(0,.398,.369,.178,.004,'#22343c')
   hoop(0,.398,.373,.177,'#445d65',.004)
   box(.237,.397,.361,.039,.13,.029,nickel)
   box(-.249,.114,.314,.113,.084,.015,steel)
   scratches(-.088,.892,.107,.573)
  }else if(type==='fan'){
   drum(0,0,0,.181,.022,teal)
   drum(0,.022,0,.179,.039,mint,.148)
   for(let j=-1;j<=2;j++)box(.029*j-.014,.064,.085,.022,.015,.041,j===2?red:ivory)
   drum(0,.05,-.038,.038,.346,mint,.031)
   drum(0,.385,-.038,.022,.209,steel)
   disk(0,.586,-.171,.092,.189,teal)
   // The five swept vanes sit between the motor and a domed wire guard.
   for(let j=0;j<5;j++){
    const a=2*j*PI/5+(active?.48:0),p=(f,d)=>[f*cos(a)-d*sin(a),.586+f*sin(a)+d*cos(a),.061+d*.28]
    quad(p(.026,-.021),p(.197,-.063),p(.239,.019),p(.173,.111),mint)
    tri(p(.026,-.021),p(.173,.111),p(.062,.074),'#82c6b5')
   }
   for(const z of [.019,.111])hoop(0,.586,z,.261,teal,.007,32)
   hoop(0,.586,.137,.162,steel)
   for(let j=0;j<24;j++){
    const p=(r,z)=>[r*cos(j*PI/12),.586+r*sin(j*PI/12),z]
    pipe(.0026,steel,p(.052,.147),p(.167,.139),p(.26,.111),p(.26,.019))
   }
   disk(0,.586,.103,.063,.052,teal);disk(0,.586,.155,.042,.007,active?lit:nickel)
  }else if(type==='heater'){
   box(0,.024,0,.59,.048,.414,'#533f35')
   box(0,.292,-.024,.545,.497,.335,'#b5642e')
   box(0,.321,.156,.484,.331,.034,charcoal)
   box(0,.329,.172,.442,.284,.014,'#a28e6a')
   for(let j=0;j<3;j++){
    const y=.219+.103*j
    rod([-.204,y,.183],[.204,y,.183],.016,hot)
    if(active)box(0,y,.199,.392,.012,.002,'#ffce52')
   }
   for(let i=-5;i<=5;i++)box(i*.042,.326,.195,.006,.319,.008,steel)
   for(const y of [.224,.31,.407])box(0,y,.201,.495,.009,.008,steel)
   dial(.206,.101,.141,.04,.54)
   box(-.149,.1,.149,.17,.044,.014,rubber)
   box(-.175,.1,.157,.012,.04,.003,lamp)
   box(0,.553,-.012,.554,.028,.35,'#4c4035')
   for(let i=-5;i<=5;i++)box(.04*i,.57,-.025,.019,.009,.204,rubber)
   for(let j=-1;j<=1;j++)box(0,.57,.124+j*.018,.442,.003,.006,rust)
  }else if(type==='toaster'){
   box(-.015,.018,0,.322,.036,.228,rubber)
   box(-.015,.119,0,.316,.188,.224,red)
   box(-.015,.208,0,.316,.032,.219,chrome)
   for(const j of [-1,1]){
    box(-.014,.224,j*.05,.242,.003,.048,active?hot:rubber)
    for(const k of [-1,1])box(-.014,.227,j*.05+k*.016,.229,.003,.003,steel)
   }
   box(.145,.139,0,.009,.115,.013,charcoal)
   box(.163,.167,0,.04,.024,.079,rubber)
   dial(-.098,.087,.094,.031,.4)
   box(.012,.085,.114,.084,.017,.008,nickel)
  }else if(type==='kettle'){
   drum(-.009,0,0,.108,.021,rubber)
   drum(-.009,.021,0,.114,.057,teal,.123)
   drum(-.009,.078,0,.123,.155,mint,.085)
   drum(-.009,.233,0,.089,.021,teal,.066)
   drum(-.009,.254,0,.022,.024,rubber)
   rod([-.086,.114,0],[-.153,.221,0],.046,mint,.022)
   rod([-.153,.221,0],[-.155,.225,0],.017,glass)
   pipe(.016,rubber,[.06,.227,0],[.139,.235,0],[.155,.206,0],[.147,.104,0],[.094,.064,0])
   box(-.009,.15,.11,.022,.094,.014,active?'#76d6ff':glass)
   for(let i=0;i<4;i++)box(-.009,.12+.02*i,.118,.015,.002,.002,chrome)
  }else if(type==='riceCooker'){
   drum(0,0,0,.137,.025,charcoal)
   drum(0,.025,0,.148,.184,ivory,.16)
   drum(0,.209,0,.165,.021,steel);drum(0,.23,0,.158,.033,nickel,.093)
   for(const j of [-1,1])box(j*.159,.165,0,.04,.026,.093,'#574034')
   box(0,.276,0,.12,.027,.032,'#574034')
   box(0,.106,.15,.082,.093,.033,'#a86836')
   box(0,.111,.174,.051,.026,.019,active?hot:nickel)
   for(const side of [-1,1])for(let i=0;i<6;i++){
    const a=i*PI/3
    const x=side*(.102+.021*cos(a))
    disk(x,.134+.022*sin(a),Math.sqrt(.155**2-x*x)-.016,.012,.024,i%2?rust:gold)
   }
  }else if(type==='mixer'){
   drum(-.022,0,0,.129,.018,rubber)
   drum(-.022,.018,0,.125,.145,red,.093)
   drum(-.022,.163,0,.092,.034,steel)
   drum(-.022,.197,0,.082,.246,'#74b2bf',.115,10)
   for(let j=0;j<10;j++){
    const a=j*PI/5,p=(r,y)=>[-.022+r*sin(a),y,r*cos(a)]
    pipe(.004,'#bfd5c5',p(.082,.197),p(.115,.443))
   }
   drum(-.022,.443,0,.119,.03,rubber);drum(-.022,.473,0,.044,.016,steel)
   pipe(.011,chrome,[.075,.412,0],[.156,.414,0],[.159,.278,0],[.066,.26,0])
   dial(-.022,.079,.102,.034,-.61)
   disk(.043,.061,.098,.008,.012,lamp)
  }else if(type==='coffeeMaker'){
   box(0,.019,0,.351,.038,.302,rubber)
   box(0,.228,-.099,.322,.405,.102,'#572c21')
   box(.109,.216,.03,.108,.41,.174,'#6d4845')
   box(-.056,.394,.032,.216,.097,.193,charcoal)
   drum(-.056,.291,.045,.068,.062,'#6d4845',.092)
   drum(-.056,.038,.042,.093,.013,steel)
   drum(-.056,.051,.042,.089,.144,glass,.082)
   drum(-.056,.195,.042,.084,.051,glass,.057)
   drum(-.056,.246,.042,.069,.021,rubber)
   pipe(.011,charcoal,[-.106,.24,.093],[-.159,.237,.093],[-.163,.123,.093],[-.112,.113,.093])
   box(.113,.316,.119,.063,.028,.011,lamp)
   for(let i=0;i<7;i++)box(.111,.147+.018*i,.119,.045,.004,.007,nickel)
  }else if(type==='vacuum'){
   // Barrel canister with rubber wheels, a corrugated hose and steel wand.
   for(const s of [-1,1]){
    rod([-.139+s*.131,.109,-.161],[-.139+s*.165,.109,-.161],.109,rubber)
    rod([-.139+s*.165,.109,-.161],[-.139+s*.171,.109,-.161],.062,steel)
   }
   box(-.139,.144,-.081,.286,.193,.458,'#8c3121')
   box(-.139,.245,-.081,.258,.078,.425,red)
   box(-.139,.294,-.074,.134,.026,.042,charcoal)
   box(-.139,.285,-.216,.089,.017,.036,lamp)
   disk(-.139,.154,.145,.066,.034,steel)
   const hose=t=>[-.139+.365*(.5-.5*cos(t*PI)),.154+.689*t+.132*sin(t*PI),.169+.124*sin(PI*t)-.318*t*t]
   for(let j=0;j<40;j++)rod(hose(j/40),hose((j+1)/40),j%2?.03:.027,j%2?charcoal:rubber,.028,8)
   pipe(.025,rubber,hose(1),[.221,.794,-.111],[.218,.661,-.076])
   pipe(.019,chrome,[.218,.661,-.076],[.218,.042,.264])
   box(.218,.027,.269,.291,.054,.128,charcoal)
   box(.218,.056,.27,.256,.006,.037,red)
  }else if(type==='iron'){
   // Tapered sole, enamel tank, temperature wheel and open handle.
   for(const [y,f,c] of [[0,1,chrome],[.021,.97,teal],[.048,.88,mint]]){
    const p=(i,h)=>[-.006+.161*cos(i*PI/12)*f,y+h,.091*sin(i*PI/12)*f*(.8+.19*cos(i*PI/12))]
    const h=y===.048?.049:.027
    for(let j=0;j<24;j++){
     quad(p(j,0),p(j+1,0),p(j+1,h),p(j,h),c)
     tri(p(j,h),p(j+1,h),[0,y+h,0],c)
    }
   }
   drum(.002,.096,0,.039,.019,rubber)
   pipe(.019,ivory,[-.101,.076,0],[-.066,.162,0],[.102,.162,0],[.118,.073,0])
   box(.064,.166,.014,.021,.017,.019,lamp)
  }else if(type==='hairDryer'){
   // Lying on its side, the grip extends towards the viewer.
   rod([-.088,.066,-.051],[.112,.066,-.051],.044,'#a83b4b',.066,20)
   rod([-.16,.066,-.051],[-.084,.066,-.051],.027,rubber,.044)
   rod([.112,.066,-.051],[.138,.066,-.051],.066,steel,.051)
   for(let i=-3;i<=3;i++)box(.138,.066+.01*i,-.051,.002,.004,.069,rubber)
   rod([.063,.044,-.04],[.097,.027,.111],.033,'#a83b4b',.027)
   box(.081,.063,.052,.026,.013,.03,charcoal)
   box(.081,.071,.052,.013,.004,.016,lamp)
  }else if(type==='clock'){
   for(const s of [-1,1]){
    drum(s*.092,0,.03,.011,.013,rubber)
    pipe(.011,steel,[s*.092,.011,.03],[s*.061,.062,0])
    pipe(.007,steel,[s*.052,.233,0],[s*.094,.303,0])
    rod([s*.076,.268,0],[s*.097,.308,0],.051,red,.025)
   }
   disk(0,.147,-.059,.126,.11,red)
   disk(0,.147,.051,.112,.009,nickel)
   disk(0,.147,.06,.104,.006,active?lit:ivory)
   for(let i=0;i<12;i++){
    const a=PI*i/6
    box(.089*sin(a),.147+.089*cos(a),.068,.007,.017,.003,charcoal,0,-a)
   }
   pipe(.005,charcoal,[-.052,.177,.071],[0,.147,.071],[.022,.225,.071])
   disk(0,.147,.071,.009,.005,red)
   pipe(.006,steel,[0,.272,0],[0,.337,0])
   box(0,.331,0,.063,.015,.017,steel)
  }else if(type==='phone'){
   box(0,.044,0,.283,.088,.249,rubber)
   box(0,.091,-.054,.248,.061,.139,charcoal)
   drum(0,.088,.046,.077,.008,steel)
   drum(0,.096,.046,.046,.006,rubber)
   drum(0,.102,.046,.029,.003,active?lit:ivory)
   for(let i=0;i<10;i++)drum(.061*cos(i*.54),.096,.046+.061*sin(i*.54),.012,.003,rubber)
   for(const s of [-1,1]){
    drum(s*.12,.119,-.059,.05,.046,rubber,.032)
    drum(s*.12,.163,-.059,.032,.017,charcoal)
   }
   pipe(.021,rubber,[-.119,.166,-.059],[-.081,.183,-.059],[.081,.183,-.059],[.119,.166,-.059])
   const cable=i=>[-.14-.014*cos(i*PI/3),.153-.004*i,-.047+.014*sin(i*PI/3)]
   for(let i=0;i<29;i++)pipe(.004,charcoal,cable(i),cable(i+1))
  }else if(type==='boombox'){
   box(0,.141,-.012,.646,.282,.203,'#474d4d')
   box(0,.138,.093,.63,.25,.012,steel)
   for(const s of [-1,1]){
    grille(.219*s,.13,.1,.09)
    box(.061*s,.109,.103,.115,.098,.009,rubber)
    box(.061*s,.114,.109,.091,.052,.005,charcoal)
    for(const j of [-1,1])disk(.061*s+j*.022,.118,.112,.011,.004,nickel)
    dial(.256*s,.241,.085,.018,1.46)
    box(.231*s,.309,-.052,.018,.103,.027,rubber)
   }
   box(0,.249,.102,.386,.036,.009,lit)
   for(let j=-13;j<=13;j++)box(.013*j,.256,.109,.002,j%3?.009:.018,.004,nickel)
   box(-.1,.248,.112,.005,.031,.003,red)
   box(0,.361,-.052,.479,.024,.033,rubber)
   for(let j=0;j<7;j++)box(-.099+j*.033,.189,.103,.029,.019,.013,j===0?red:nickel)
   antenna([.213,.28,-.096],[-.267,.552,-.079])
  }else if(type==='turntable'){
   feet(.188,.152,.026,.022)
   box(0,.063,0,.489,.087,.411,'#905534')
   box(0,.107,0,.47,.018,.39,steel)
   drum(-.033,.116,0,.176,.031,charcoal)
   drum(-.033,.147,0,.169,.006,rubber,undefined,40)
   drum(-.033,.153,0,.052,.003,red)
   drum(-.033,.156,0,.021,.003,ivory)
   drum(-.033,.159,0,.005,.016,steel)
   drum(.181,.113,-.131,.036,.068,rubber)
   const tip=active?.089:.187
   pipe(.007,chrome,[.183,.179,-.161],[.177,.181,.049],[tip,.179,.081])
   box(tip,.168,.088,.027,.023,.041,charcoal)
   drum(.177,.117,.154,.018,.023,lamp)
  }else if(type==='camera'){
   box(0,.105,-.018,.145,.21,.159,rubber)
   box(0,.105,.062,.121,.183,.013,steel)
   for(const y of [.062,.147]){
    disk(0,y,.066,.041,.017,charcoal)
    disk(0,y,.083,.036,.005,chrome)
    disk(0,y,.088,.029,.009,glass)
    disk(-.01,y+.009,.097,.006,.001,active?lit:steel)
   }
   for(const a of [-1,1])rod([a*.071,.116,-.041],[a*.088,.116,-.041],.022,steel)
   box(0,.217,-.018,.135,.026,.123,charcoal)
   box(0,.256,-.074,.131,.063,.01,rubber)
   for(const s of [-1,1])box(.061*s,.243,-.017,.009,.058,.117,charcoal)
  }else if(type==='computer'){
   box(0,.253,-.098,.5,.506,.409,'#b4a685')
   box(0,.258,.109,.471,.462,.023,ivory)
   box(0,.308,.129,.394,.296,.023,charcoal)
   box(0,.308,.144,.362,.259,.016,active?'#174f3e':'#25393b')
   if(active)for(let i=0;i<7;i++){
    const width=.099+.058*(i%4)
    box(-.159+width/2,.398-i*.023,.154,width,.006,.003,'#adf1ad')
   }
   box(.082,.099,.121,.206,.018,.009,rubber)
   disk(-.172,.098,.121,.012,.004,lamp)
   box(0,.026,.224,.502,.052,.156,nickel)
   for(let j=0;j<4;j++)for(let i=-7;i<=7;i++){
    if(j===3&&Math.abs(i)<4)continue
    box(.031*i,.056,.174+j*.033,.026,.014,.028,(i===7||i===-7)?steel:ivory)
   }
   box(0,.056,.273,.206,.014,.028,ivory)
   for(let i=0;i<9;i++)box(-.186+i*.046,.507,-.199,.024,.002,.116,charcoal)
  }else if(type==='gameConsole'){
   box(0,.041,-.054,.366,.082,.236,'#52495b')
   box(0,.085,-.054,.352,.028,.221,'#aaaab2')
   box(0,.101,-.087,.23,.015,.064,rubber)
   box(0,.144,-.087,.196,.116,.034,'#416175')
   box(0,.162,-.068,.147,.056,.004,'#d48b54')
   box(-.137,.102,.009,.036,.019,.034,lamp)
   box(.119,.103,.009,.054,.018,.037,'#765996')
   box(-.023,.021,.133,.193,.042,.093,'#989598')
   box(-.077,.046,.133,.048,.009,.014,rubber)
   box(-.077,.046,.133,.014,.009,.048,rubber)
   for(let i=0;i<2;i++)drum(.025+i*.024,.042,.139-.014*i,.011,.009,i?red:gold)
   pipe(.004,rubber,[.128,.052,.06],[.129,.029,.141],[.073,.022,.149])
  }else if(type==='guitarAmp'){
   feet(.211,.118,.027,.041)
   box(0,.264,-.013,.564,.451,.283,rubber)
   box(0,.237,.132,.519,.354,.018,'#825e36')
   for(let j=-17;j<=17;j++)box(j*.014,.236,.142,.004,.331,.003,'#45392c')
   for(let i=-10;i<=10;i++)box(0,.237+i*.016,.145,.491,.004,.003,'#b59965')
   for(const j of [-1,1])for(const k of [-1,1])box(.261*j,.266+.198*k,.131,.038,.045,.032,steel)
   box(0,.448,.129,.463,.061,.012,'#6c522a')
   for(let j=-3;j<=3;j++)disk(j*.049,.448,.137,.017,.018,nickel)
   disk(.201,.449,.138,.011,.008,lamp)
   pipe(.017,charcoal,[-.103,.481,0],[-.086,.528,0],[.086,.528,0],[.103,.481,0])
  }else if(type==='projector'){
   box(0,.028,0,.43,.056,.244,rubber)
   box(0,.201,-.043,.334,.307,.173,'#73887e')
   rod([-.152,.221,-.041],[-.254,.221,-.041],.06,charcoal)
   rod([-.257,.221,-.041],[-.265,.221,-.041],.052,active?lit:glass)
   for(const s of [-1,1]){
    pipe(.022,charcoal,[0,.316,0],[.139*s,.452,0])
    const x=.139*s,y=.452
    disk(x,y,.012,.129,.048,'#504334')
    disk(x,y,.061,.125,.011,steel)
    for(let i=0;i<5;i++)disk(x+.077*sin(i*PI*.4),y+.077*cos(i*PI*.4),.073,.033,.004,rubber)
    disk(x,y,.073,.024,.016,chrome)
   }
   dial(.054,.166,.046,.049,.67)
   for(let j=-3;j<=3;j++)box(-.074,.188+j*.018,.045,.093,.009,.006,charcoal)
  }else if(type==='sewingMachine'){
   box(0,.036,0,.54,.072,.27,'#884e2f')
   box(0,.076,0,.494,.021,.229,rubber)
   box(-.11,.09,.005,.122,.008,.104,steel)
   drum(.109,.087,0,.079,.221,rubber,.054)
   rod([-.142,.292,0],[.182,.292,0],.046,rubber,.067)
   drum(-.143,.187,0,.038,.142,rubber,.054)
   drum(-.143,.097,0,.004,.1,chrome)
   box(-.143,.1,0,.022,.007,.042,steel)
   rod([.164,.293,0],[.224,.293,0],.018,steel)
   rod([.195,.293,0],[.217,.293,0],.094,charcoal)
   rod([.217,.293,0],[.223,.293,0],.075,gold)
   rod([.219,.34,.028],[.258,.34,.028],.011,rubber)
   drum(-.043,.317,0,.006,.116,steel)
   drum(-.043,.348,0,.021,.062,red)
   pipe(.0018,ivory,[-.047,.408,0],[-.143,.346,0],[-.143,.246,.047],[-.143,.096,.004])
   box(.022,.297,.055,.087,.024,.008,active?lit:gold)
  }
 }

 return {plan,create}
})()
