// The camp keeps a fixed budget of three unshadowed lights. Instanced glass, halos
// and soft ground spill keep even a long row of lamps visible beyond that budget.
function CampLighting(w){
 const T=THREE,{actor,scene,cam}=w,{sin,cos,PI,min,max}=Math
 const world=new T.Group(),camp=new T.Group(),hand=new T.Group(),shaft=new T.Group(),flame=new T.Group()
 world.name='Camp lights';world.visible=false;scene.add(world);world.add(camp,hand);hand.add(shaft,flame)
 const resources=new Set()
 function own(item){resources.add(item);return item}
 const vec=new T.Vector3(),size=new T.Vector3(),matrix=new T.Matrix4(),rotation=new T.Quaternion()
 const aim=new T.Quaternion(),angle=new T.Euler()
 const flameOrigin=new T.Vector3(),toward=new T.Vector3()
 function point(color,range){
  const light=new T.PointLight(color,0,range,2)
  world.add(light)
  return light
 }
 const siteLights=[point(0xffbd76,6.4),point(0xffbd76,6.4)],portable=point(0xffa458,5.7)

 // A radial alpha texture is shared by ground spill, camera-facing glow and the torch.
 const n=96,texels=new Uint8Array(n*n*4)
 for(let i=0;i<n*n;i++){
  const r=Math.hypot((i%n+.5)*2/n-1,(Math.floor(i/n)+.5)*2/n-1)
  texels[i*4]=texels[i*4+1]=texels[i*4+2]=255
  texels[i*4+3]=255*max(0,1-r*r)**3/(1+10*r*r)
 }
 const radial=own(new T.DataTexture(texels,n,n))
 radial.magFilter=T.LinearFilter;radial.minFilter=T.LinearFilter;radial.needsUpdate=true
 const soft={map:radial,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}
 const glow=own(new T.MeshBasicMaterial({...soft,color:0xffb65b}))
 const spill=own(new T.MeshBasicMaterial({...soft,color:0xff953b,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}))
 const glass=own(new T.MeshBasicMaterial({color:0xffeba8,toneMapped:false}))
 const pane=own(new T.PlaneGeometry(1,1))
 function instances(geometry,material){
  // 400 half-metre posts fill the entire buildable square.
  const mesh=own(new T.InstancedMesh(geometry,material,416))
  mesh.frustumCulled=false;mesh.count=0;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  camp.add(mesh);return mesh
 }
 const halos=instances(pane,glow),pools=instances(pane,spill)
 const lamps=instances(own(new T.BoxGeometry(.284,.377,.284)),glass)
 const bulbs=instances(own(new T.SphereGeometry(.051,10,7)),glass)
 const meshes=[halos,pools,lamps,bulbs]
 const sources=[]
 let state,night=0,wind=0,wet=0
 function set(s,layout,parts){
  state=s
  world.visible=!!s
  sources.length=0
  for(const m of meshes)m.count=0
  if(!s)return
  const weather=Game.weather(s)
  wind=weather.wind;wet=weather.rain/100
  night=s.turn%4===3?1:s.turn%4===2?.64:weather.w===4?.56:weather.rain?.35:weather.w?.22:.095
  glow.opacity=.2+.61*night;spill.opacity=.035+.18*night
  glass.color.setHex(night>.5?0xfff4c7:0xffdfa0)
  function source(parent,x,y,z,small){
   const pos=parent.localToWorld(new T.Vector3(x,y,z))
   const mesh=small?bulbs:lamps
   mesh.setMatrixAt(mesh.count++,matrix.makeTranslation(pos.x,pos.y,pos.z))
   sources.push({pos,small})
   // Project a broad pool onto the grade. Loft and elevated platforms receive
   // real illumination only, to avoid drawing light in mid-air at their edges.
   if(!small&&!Layout.onRock(s.site,pos.x,pos.z)){
    const ground=w.ground(pos.x,pos.z)
    if(Math.abs(pos.y-1.9-ground)<.4){
     vec.set(pos.x,ground+.016,pos.z)
     rotation.setFromEuler(angle.set(-PI/2+Math.atan((s.site?.rise||0)/10),0,0))
     pools.setMatrixAt(pools.count++,matrix.compose(vec,rotation,size.setScalar(5.35)))
    }
   }
  }
  for(let i=0;i<layout.length;i++){
   const p=layout[i],parent=parts[i]
   if(!parent)continue
   if(p.type==='light')source(parent,0,1.9,0,false)
   if(p.type==='ironLantern')Ironwork.lamps.forEach(([x,y],j)=>source(parent,x,y,0,j>0))
   if(p.type==='shelter'&&s.built.includes(5)&&parent.children.some(obj=>obj.name==='bulbs')){
    for(let j=0;j<10;j++){
     const u=j*.1+.05
     source(parent,4*u-2,2.41-.46*sin(PI*u),1.99,true)
    }
   }
  }
  for(const m of meshes){m.visible=m.count>0;m.instanceMatrix.needsUpdate=true}
  halos.visible=sources.length>0
  camp.visible=!!sources.length
 }
 function lightCamp(t){
  let first,second,best=Infinity,next=Infinity
  for(let i=0;i<sources.length;i++){
   const entry=sources[i],{pos,small}=entry
   toward.subVectors(cam.position,pos)
   const score=toward.lengthSq()*.45+actor.root.position.distanceToSquared(pos)+(small?50:0)
   if(score<best){next=best;second=first;best=score;first=entry}
   else if(score<next){next=score;second=entry}
   vec.copy(pos).addScaledVector(toward.normalize(),small?.059:.23)
   size.setScalar((small?.48:1.85)*(1+.035*sin(t*3+i*7)))
   halos.setMatrixAt(i,matrix.compose(vec,cam.quaternion,size))
  }
  halos.count=sources.length;halos.instanceMatrix.needsUpdate=true
  for(let i=0;i<2;i++){
   const light=siteLights[i],source=i?second:first
   if(!source){light.intensity=0;continue}
   light.position.copy(source.pos)
   light.intensity=(source.small?1.45:6.4)*night*(1+.023*sin(t*6.2+i)+.017*cos(t*11.7))
  }
 }

 // A hand-carved handle, copper collars and a wrapped resin wick.
 function finish(kind,color,roughness,metalness=0){
  const material=own(new T.MeshStandardMaterial({color,roughness,metalness}))
  return globalThis.CampSurfaces?CampSurfaces.detail(material,kind,1):material
 }
 const wood=finish('wood',0x835337,.78)
 const metal=finish('steel',0x93623c,.41,.74)
 const cord=finish('cloth',0xb89463,.91)
 const ember=own(new T.MeshBasicMaterial({color:0xff691c}))
 function section(top,bottom,height,y,material){
  const obj=new T.Mesh(own(new T.CylinderGeometry(top,bottom,height,12)),material)
  obj.position.y=y;shaft.add(obj)
  return obj
 }
 section(.026,.018,.59,.124,wood)
 section(.026,.023,.14,-.01,cord)
 section(.045,.026,.074,.376,metal)
 section(.055,.043,.111,.454,cord)
 section(.058,.058,.016,.423,metal)
 section(.056,.056,.013,.482,metal)
 section(.045,.05,.016,.51,ember)
 const guard=new T.Mesh(own(new T.CylinderGeometry(.059,.064,.152,8,1,true)),own(new T.MeshStandardMaterial({color:0x51382a,wireframe:true,roughness:.8})))
 guard.position.y=.579;shaft.add(guard)
 const torchGlow=own(new T.SpriteMaterial({...soft,color:0xff9637}))
 const bloom=new T.Sprite(torchGlow)
 bloom.position.y=.054;flame.add(bloom)

 // Three tapering tongues share one dynamic geometry. The base follows the wick,
 // while buoyancy keeps the tips vertical even as the player's arm swings.
 const rings=10,sides=8,coords=[],colors=[],indices=[]
 const hot=new T.Color(0xfffccc),cool=new T.Color(0xff4b08),tint=new T.Color()
 for(let j=0;j<3;j++)for(let k=0;k<=rings;k++)for(let l=0;l<sides;l++){
  const i=coords.length/3
  coords.push(0,0,0)
  tint.copy(hot).lerp(cool,min(1,k/rings*1.08+j*.15))
  colors.push(tint.r,tint.g,tint.b)
  if(k){
   const a=i-sides,b=a+(l===sides-1?1-sides:1)
   indices.push(a,b,b+sides,a,b+sides,i)
  }
 }
 const geometry=own(new T.BufferGeometry())
 const positions=new T.Float32BufferAttribute(coords,3).setUsage(T.DynamicDrawUsage)
 geometry.setAttribute('position',positions);geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geometry.setIndex(indices)
 const fire=new T.Mesh(geometry,own(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false})))
 fire.frustumCulled=false;flame.add(fire)
 const sparks=own(new T.BufferGeometry())
 const points=new T.BufferAttribute(new Float32Array(15),3).setUsage(T.DynamicDrawUsage)
 sparks.setAttribute('position',points)
 const ash=new T.Points(sparks,own(new T.PointsMaterial({...soft,color:0xffac40,size:.024})))
 ash.frustumCulled=false;flame.add(ash)
 function flicker(t,stowed,pulse,scale){
  let i=0
  const gust=(.012+.009*min(wind,12))*(.81+.18*sin(t*4.8)+.14*cos(t*8.1))
  for(let j=0;j<3;j++){
   const phase=t*12+2.1*j
   const height=(j?.143:.235)*pulse*(1+.1*sin(phase))*(1-.14*wet)
   for(let k=0;k<=rings;k++){
    const u=k/rings,curve=u*u
    const radius=(j?.019:.043)*(1-u**1.9)*(.89+.11*sin(phase-u*8))
    const centerX=(j===0?0:j===1?-.03:.03)+u*.023*sin(phase-4*u)+gust*curve
    const centerZ=.016*cos(phase-u*6)*u+.016*sin(3*j)
    for(let l=0;l<sides;l++){
     const a=2*PI*l/sides
     positions.setXYZ(i++,centerX+radius*cos(a),u*height,centerZ+radius*sin(a))
    }
   }
  }
  positions.needsUpdate=true
  ash.visible=!stowed
  let count=0
  for(let j=0;j<5;j++){
   const u=(t*.86+j*.63)%1
   if(u<.64)points.setXYZ(count++,gust*(.4+2*u)+.033*sin(t*6+j*4),.13+u*.63,.056*cos(t*4+j))
  }
  sparks.setDrawRange(0,count)
  points.needsUpdate=true
  flame.scale.setScalar(stowed?.54:scale)
  bloom.scale.setScalar(1.18*pulse)
  torchGlow.opacity=.4+.41*night
 }
 function lightTorch(t,pose){
  const fps=!actor.root.visible
  const busy=!!(pose.tool||pose.load||pose.rightHand||pose.leftHand||pose.bendDown>.2)
  const pulse=1+.06*sin(t*14)+.045*cos(t*23.7)+.023*sin(t*35)
  const handScale=fps?(cam.aspect<.78?.68:.86):1
  actor.root.getWorldQuaternion(aim)
  if(fps){
   cam.getWorldQuaternion(aim)
   const x=.215*min(cam.aspect,1.55)
   shaft.position.set(x,-.158-.516*handScale+.014*sin(t*7),-.77).applyQuaternion(aim).add(cam.position)
   angle.set(-.08,0,-.13)
  }else if(busy){
   shaft.position.set(-.245,.76-.36*(pose.bendDown||0),-.105).applyQuaternion(aim).add(actor.root.position)
   angle.set(-.53,0,.46)
  }else{
   actor.right.getWorldPosition(shaft.position)
   angle.set(.51+.052*(pose.walk||0)*sin(t*7),0,.44)
  }
  shaft.quaternion.copy(aim).multiply(rotation.setFromEuler(angle))
  shaft.scale.setScalar(busy?.65:handScale)
  guard.visible=busy
  flameOrigin.set(0,.516,0).multiplyScalar(shaft.scale.y).applyQuaternion(shaft.quaternion).add(shaft.position)
  flame.position.copy(flameOrigin)
  flicker(t,busy,pulse,handScale)
  portable.position.copy(flameOrigin);portable.position.y+=busy?.04:.075
  portable.intensity=(.56+2.54*night)*pulse*(busy?.54:1)
 }
 // A small hurricane lantern swings from the left hand on night walks
 // when the lantern is packed. It reuses the torch's point light, so the
 // light budget and the shadow maps stay the same on phones.
 const lantern=new T.Group(),lanternBody=new T.Group()
 lantern.name='Lantern';lantern.visible=false;world.add(lantern);lantern.add(lanternBody)
 const tin=finish('steel',0x2f4a43,.39,.47)
 const lit=own(new T.MeshBasicMaterial({color:0xffd27a,toneMapped:false}))
 function part(geometry,material,y){
  const obj=new T.Mesh(own(geometry),material)
  obj.position.y=y;lanternBody.add(obj)
  return obj
 }
 part(new T.CylinderGeometry(.052,.058,.024,10),tin,-.17)
 part(new T.CylinderGeometry(.04,.04,.1,10),lit,-.11)
 const cage=part(new T.CylinderGeometry(.047,.047,.11,6,1,true),own(new T.MeshStandardMaterial({color:0x2f4a43,wireframe:true})),-.11)
 part(new T.ConeGeometry(.058,.05,10),tin,-.04)
 const bail=part(new T.TorusGeometry(.045,.005,5,14,PI),tin,-.03)
 cage.renderOrder=1
 const lanternGlow=own(new T.SpriteMaterial({...soft,color:0xffbe62}))
 const halo=new T.Sprite(lanternGlow);halo.position.y=-.11;lanternBody.add(halo)
 const lampSpot=new T.Vector3(),feet=new T.Vector3()
 let carry=0,lastT=0,heldUntil=0
 function lightLantern(t,pose){
  const dt=Math.min(.1,Math.max(0,t-lastT));lastT=t
  const roaming=document.body.classList.contains('roaming')
  const fps=!actor.root.visible&&roaming
  const p=actor.root.position,outside=Math.max(Math.abs(p.x),Math.abs(p.z))>Layout.radius+.4
  if((pose.walk||0)>.05||outside||roaming)heldUntil=t+2.5
  const want=t<heldUntil&&(actor.root.visible||fps)?1:0
  carry+=(want-carry)*min(1,dt*3)
  lantern.visible=carry>.04
  if(!lantern.visible)return 0
  const busy=!!(pose.tool||pose.load||pose.leftHand||pose.bendDown>.2||pose.seated||pose.chair)
  actor.root.getWorldQuaternion(aim)
  if(fps){
   cam.getWorldQuaternion(aim)
   const x=-.2*min(cam.aspect,1.55)
   lantern.position.set(x,-.3+.012*sin(t*7),-.66).applyQuaternion(aim).add(cam.position)
   lantern.quaternion.copy(aim)
  }else if(busy){
   // Set it down beside the feet while the hands are working.
   feet.set(-.42,0,.22).applyQuaternion(aim).add(p)
   lantern.position.set(feet.x,w.ground(feet.x,feet.z)+.19,feet.z)
   lantern.quaternion.copy(aim)
  }else{
   (actor.left||actor.right).getWorldPosition(lantern.position)
   lantern.quaternion.copy(aim)
  }
  // Swing a little with each step, always hanging below the bail.
  const swing=busy?0:.16*(pose.walk||0)*sin(t*7+.6)
  lanternBody.rotation.set(swing,0,.05*sin(t*1.7))
  lanternBody.scale.setScalar(.55+.45*carry)
  const flickerLevel=1+.03*sin(t*9)+.02*cos(t*17.3)
  halo.scale.setScalar(.42*flickerLevel)
  lanternGlow.opacity=(.35+.45*night)*carry
  lampSpot.set(0,-.11,0);lanternBody.localToWorld(lampSpot)
  portable.position.copy(lampSpot);portable.position.y+=.05
  return (.45+2.1*night)*flickerLevel*carry*(busy?.8:1)
 }
 function frame(t,blueprint,pose={}){
  if(!state)return
  camp.visible=!!sources.length&&!blueprint
  if(camp.visible)lightCamp(t)
  else for(const light of siteLights)light.intensity=0
  const active=state.torchOn&&state.bag.includes(10)&&!blueprint&&!document.body.classList.contains('editing')
  hand.visible=!!active
  const dark=state.turn%4===3&&state.bag.includes(5)&&!active&&!blueprint&&!document.body.classList.contains('editing')
  if(active){lantern.visible=false;carry=0;lightTorch(t,pose||{})}
  else if(dark)portable.intensity=lightLantern(t,pose||{})
  else{lantern.visible=false;carry=0;lastT=t;portable.intensity=0}
 }
 function dispose(){
  world.removeFromParent()
  for(const obj of resources)obj.dispose()
  resources.clear();sources.length=0;state=null
 }
 return {set,frame,dispose}
}
