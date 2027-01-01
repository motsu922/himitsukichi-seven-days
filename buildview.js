// Picking and build guides share the game's camera, canvas and layout coordinates.
function BuildView({cam,canvas,scene,parts,site,state=()=>null,actor,piles,cutaways}){
 const T=THREE,ray=new T.Raycaster(),cursor=new T.Vector2()
 const {abs,min,max}=Math
 function aim(clientX,clientY){
  const rect=canvas.getBoundingClientRect()
  if(!rect.width||!rect.height)return false
  cursor.set((clientX-rect.left)*2/rect.width-1,1-(clientY-rect.top)*2/rect.height)
  if(abs(cursor.x)>1||abs(cursor.y)>1)return false
  cam.updateWorldMatrix(true,false)
  ray.setFromCamera(cursor,cam)
  return true
 }
 // Camera cutaways are restored to solid materials between frames. Rain,
 // sleeping and stepping under a tarp instead leave the fabric translucent.
 // Test only the cover, never glass, water or the solid floor beneath it.
 const translucent=m=>m.material?.transparent&&m.material.opacity<1
 const through=m=>cutaways?.has(m)||translucent(m)&&
  (m.parent?.userData.canopy||m.name==='camp'||m.name==='shelterRoof'||m.name.startsWith('cottageRoof'))
 const selectable=m=>m.isMesh&&m.material.visible&&m.material.opacity!==0&&!through(m)
 function fadedCanopy(i){
  const group=parts()[i]
  return group?.userData.canopy&&group.children.some(through)
 }
 function pick(clientX,clientY,includeCamper=false){
  if(!aim(clientX,clientY))return -1
  const owners=new Map()
  function test(group,id){
   if(!group?.visible)return
   group.updateWorldMatrix(true,true)
   group.traverseVisible(mesh=>{
    // Ignore light sprites, empty cutaway roofs and hidden equipment.
    if(!selectable(mesh))return
    owners.set(mesh,id)
   })
  }
  parts().forEach(test)
  if(includeCamper)test(actor?.root,-2)
  // Stock piles answer as -3 (logs) and -4 (stones).
  if(includeCamper)for(const [id,n] of [['stock-wood',-3],['stock-stones',-4]])if(piles?.()[id])test(piles()[id],n)
  const hits=ray.intersectObjects([...owners.keys()],false)
  return hits.length?owners.get(hits[0].object):-1
 }
 function point(clientX,clientY,fixedElevation){
  if(!aim(clientX,clientY))return null
  const land=site(),{origin:o,direction:v}=ray.ray
  // Plain slopes and the rock platform have analytic ray intersections.
  const at=(height,slope=0)=>{
   const dy=v.y+slope*v.z
   if(abs(dy)<1e-6)return null
   const t=(height-o.y-slope*o.z)/dy
   return t>0&&t<cam.far?{x:o.x+v.x*t,z:o.z+v.z*t}:null
  }
  if(Number.isFinite(fixedElevation))return at(fixedElevation)
  if(land?.loft){
   const top=2.15+land.rise/2
   const p=at(top)
   if(p&&o.y>top&&Layout.onRock(land,p.x,p.z))return p
  }
  if(land?.terrace&&v.y< -1e-5){
   // Search from the camera so a closer bank or stair hides the ground
   // beyond it. All buildable ground lies between -1.96 and +1.96 m.
   const start=max(0,(2-o.y)/v.y),end=min(cam.far,(-2-o.y)/v.y)
   const gap=t=>o.y+v.y*t-Layout.terrain(land,o.x+v.x*t,o.z+v.z*t)
   const count=min(180,Math.ceil((end-start)*8))
   for(let i=1;i<=count;i++){
    let hi=start+(end-start)*i/count
    if(gap(hi)>0)continue
    let lo=hi-(end-start)/count
    for(let j=0;j<12;j++){
     const mid=(lo+hi)/2
     if(gap(mid)>0)lo=mid
     else hi=mid
    }
    return {x:o.x+v.x*hi,z:o.z+v.z*hi}
   }
  }
  return at(0,(land?.rise||0)/10)
 }

 let guides,fill,edge,tint,gridKey
 const resources=new Set()
 function own(resource){resources.add(resource);return resource}
 function material(color,opacity,depthTest=true){
  return own(new T.MeshBasicMaterial({color,transparent:true,opacity,depthTest,depthWrite:false,side:T.DoubleSide,fog:false,toneMapped:false}))
 }
 function layer(geometry,mat,order){
  const m=new T.Mesh(geometry,mat)
  m.renderOrder=order;guides.add(m)
  return m
 }
 function grid(land){
  const r=Layout.extent(land),lo=-5,hi=-1.75,count=Math.floor(2*r-.001)
  const key=JSON.stringify([r,land?.rise,land?.loft,land?.terrace])
  if(guides&&key===gridKey)return
  clear()
  gridKey=key
  guides=new T.Group();guides.name='build-guides';scene.add(guides)
  // The original rock now sits inside the plot. Only lift the portions of
  // each grid line over that rock, keeping all four approach strips on land.
  const minor=[],major=[],border=[],shadow=[]
  const terrain=(x,z)=>Layout.terrain(land,x,z)
  const rock=()=>2.15+land.rise/2
  function split(start,end,height,draw){
   if(!land?.terrace||height===rock)return draw(start,end)
   for(let x=start;x<end;x+=.25)draw(x,min(end,x+.25))
  }
  for(let i=-count;i<=count;i++){
   const p=i/2,lines=i%2?minor:major
   function cross(start,end,height){
    const vertex=(x,z)=>[x,height(x,z)+.014,z]
    split(start,end,height,(a,b)=>lines.push(...vertex(p,a),...vertex(p,b),...vertex(a,p),...vertex(b,p)))
   }
   if(land?.loft&&p>=lo&&p<=hi){
    cross(-r,lo,terrain);cross(hi,r,terrain)
    if(p>lo&&p<hi)cross(lo,hi,rock)
   }else cross(-r,r,terrain)
  }
  function outline(a,b,height){
   const v=(x,z)=>[x,height(x,z)+.014,z]
   for(const target of [shadow,border]){
    const w=target===shadow?.076:.036
    const strip=(l,t,r,u)=>target.push(...v(l,t),...v(l,u),...v(r,u),...v(r,u),...v(r,t),...v(l,t))
    split(a,b,height,(l,r)=>{strip(l,a,r,a+w);strip(l,b-w,r,b)})
    split(a+w,b-w,height,(t,u)=>{strip(a,t,a+w,u);strip(b-w,t,b,u)})
   }
  }
  outline(-r,r,terrain)
  if(land?.loft)outline(lo,hi,rock)
  const geometry=coords=>own(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(coords,3)))
  for(const [lines,opacity] of [[minor,.21],[major,.46]]){
   const m=own(new T.LineBasicMaterial({color:0xfffbee,transparent:true,opacity,depthWrite:false,fog:false,toneMapped:false}))
   const mesh=new T.LineSegments(geometry(lines),m)
   mesh.renderOrder=1;guides.add(mesh)
  }
  layer(geometry(shadow),material(0x123f38,.46),1)
  layer(geometry(border),material(0xfffae4,.92),2)
  tint=material(0x5cf5bf,.2)
  tint.polygonOffset=true;tint.polygonOffsetFactor=-1;tint.polygonOffsetUnits=-1
  fill=layer(geometry([]),material(0x52edbe,.18,false),4)
  edge=layer(geometry([]),material(0x86ffd7,.98,false),5)
  fill.frustumCulled=edge.frustumCulled=false
 }
 // Reuse dynamic buffers while dragging. A row of walls or floors takes two draw calls for guides.
 function write(mesh,coords){
  let g=mesh.geometry,a=g.attributes.position
  if(a.array.length<coords.length){
   resources.delete(g);g.dispose()
   g=mesh.geometry=own(new T.BufferGeometry())
   a=new T.BufferAttribute(new Float32Array(max(288,coords.length*2)),3).setUsage(T.DynamicDrawUsage)
   g.setAttribute('position',a)
  }
  a.array.set(coords);a.needsUpdate=true
  g.setDrawRange(0,coords.length/3)
  mesh.visible=!!coords.length
 }
 function mark(plan,indices,valid=true){
  const land=site(),groups=parts()
  grid(land)
  const selection=Array.isArray(indices)?indices:[indices]
  // Tint copies borrow the actual model geometry without modifying or owning it.
  for(const m of [...guides.children])if(m.material===tint)guides.remove(m)
  fill.material.color.set(valid?0x52edbe:0xff4938)
  edge.material.color.set(valid?0x86ffd7:0xff6354)
  tint.color.copy(fill.material.color)
  const faces=[],lines=[]
  for(const i of selection){
   if(!plan[i])continue
   const p=Layout.absolute(plan,plan[i]),[w,d]=Layout.dimensions(p),group=groups[i]
   const a=w/2,b=d/2,y=(group?.position.y??Layout.base(land,p))+.06
   const v=(x,z)=>[x+p.x,y,z+p.z]
   function rect(arr,x1,z1,x2,z2){
    arr.push(...v(x1,z1),...v(x1,z2),...v(x2,z2),...v(x2,z2),...v(x2,z1),...v(x1,z1))
   }
   rect(faces,-a,-b,a,b)
   for(const j of [-1,1]){
    const x=j*a,z=j*b
    rect(lines,-a,z-.018,a,z+.018)
    rect(lines,x-.018,-b,x+.018,b)
    if(selection.length>1)continue
    for(const k of [-1,1]){
     rect(lines,x-.044,k*b,x+.044,k*(b-min(.22,b)))
     rect(lines,j*(a-min(.22,a)),k*b-.044,x,k*b+.044)
    }
   }
   if(selection.length===1){
    // A front marker makes even square pieces' quarter turns visible.
    const front=(x,z)=>v(...Layout.rotate(x,(p.r%2?a:b)+z,p.r))
    lines.push(...front(-.15,.08),...front(.15,.08),...front(0,.29))
    if(group){
     group.updateWorldMatrix(true,true)
     for(const obj of group.children){
      if(!obj.visible||!obj.isMesh)continue
      const highlight=layer(obj.geometry,tint,3)
      highlight.matrixAutoUpdate=false
      highlight.matrix.copy(obj.matrixWorld)
     }
    }
   }
  }
  write(fill,faces);write(edge,lines)
 }
 function clear(){
  guides?.removeFromParent()
  for(const res of resources)res.dispose()
  resources.clear()
  guides=fill=edge=tint=null
 }
 // A warm light over the thing whose choices are open, with a frame on the
 // ground around it. It borrows the model's own geometry.
 let lit
 function glow(index){
  if(lit){lit.removeFromParent();for(const res of lit.userData.own)res.dispose();lit=null}
  const group=parts()[index]
  if(!group)return
  const plan=Layout.initial(state()),piece=plan[index]
  if(!piece)return
  const tone=new T.MeshBasicMaterial({color:0xffdf7e,transparent:true,opacity:.34,depthWrite:false,fog:false,toneMapped:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})
  const line=new T.MeshBasicMaterial({color:0xffe9a3,transparent:true,opacity:.95,depthWrite:false,fog:false,toneMapped:false,side:T.DoubleSide})
  const frame=new T.BufferGeometry()
  lit=new T.Group();lit.name='touch-glow';lit.userData.own=[tone,line,frame]
  group.updateWorldMatrix(true,true)
  group.traverseVisible(mesh=>{
   if(!selectable(mesh)||mesh.isInstancedMesh||mesh.isSkinnedMesh)return
   const m=new T.Mesh(mesh.geometry,tone)
   m.renderOrder=3;m.matrixAutoUpdate=false;m.matrix.copy(mesh.matrixWorld);lit.add(m)
  })
  const p=Layout.absolute(plan,piece),[w,d]=Layout.dimensions(p),a=w/2+.12,b=d/2+.12,k=.055,land=site()
  const y=(x,z)=>Math.max(group.position.y-.02,Layout.terrain(land,p.x+x,p.z+z))+.05,coords=[]
  const v=(x,z)=>[p.x+x,y(x,z),p.z+z]
  const rect=(x1,z1,x2,z2)=>coords.push(...v(x1,z1),...v(x1,z2),...v(x2,z2),...v(x2,z2),...v(x2,z1),...v(x1,z1))
  rect(-a,-b,a,-b+k);rect(-a,b-k,a,b);rect(-a,-b,-a+k,b);rect(a-k,-b,a,b)
  frame.setAttribute('position',new T.Float32BufferAttribute(coords,3))
  const ring=new T.Mesh(frame,line);ring.renderOrder=3;lit.add(ring)
  scene.add(lit)
 }
 return {canvas,pick,fadedCanopy,point,mark,clear,glow}
}
