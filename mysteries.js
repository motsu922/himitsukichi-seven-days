// Brief visitors in world space. Nothing is added to the survival save.
function Mysteries({scene,ground,cam}){
 const T=THREE,{PI,sin,cos,abs,max,min,hypot,atan2}=Math,tau=PI*2
 const catalog=[
  {id:'myth-ufo',name:'UFO',rare:true,description:'夜空で静止した円盤。青白い光が地面をなぞり、次の瞬間、星のように小さくなった。'},
  {id:'myth-tsuchinoko',name:'ツチノコ',rare:true,description:'太い胴にひし形の模様。草むらで二つに分かれた舌を出し、驚くほど高く跳ねる。'}
 ]
 const V=(...v)=>new T.Vector3(...v)
 const clamp=v=>min(1,max(0,v)),ease=v=>clamp(v)**2*(3-2*clamp(v))
 const mesh=(group,geometry,material)=>{
  const obj=new T.Mesh(geometry,material)
  group.add(obj);return obj
 }
 const lamp=color=>new T.MeshBasicMaterial({color,fog:false})
 const paint=(color,shininess=28)=>new T.MeshPhongMaterial({color,shininess,specular:0x5b504c})
 function oval(parent,mat,x,y,z,w,h,d){
  const obj=mesh(parent,new T.SphereGeometry(1,18,12),mat)
  obj.position.set(x,y,z);obj.scale.set(w,h,d)
  return obj
 }
 function haze(){
  const n=64,bytes=new Uint8Array(n*n*4)
  for(let i=0;i<n*n;i++){
   const r=((i%n-31.5)/32)**2+((Math.floor(i/n)-31.5)/32)**2
   bytes.set([255,255,255,255*max(0,1-r)**3],i*4)
  }
  const tex=new T.DataTexture(bytes,n,n)
  tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true
  return tex
 }
 function saucer({x,y,z,right,side}){
  const root=new T.Group(),hull=new T.Group()
  root.add(hull)
  const steel=new T.MeshPhongMaterial({vertexColors:true,shininess:86,specular:0xd5efff,
   emissive:0x192737,side:T.DoubleSide})
  const blue=lamp(0x6af5ff),white=lamp(0xe1ffff),orange=lamp(0xff8954)
  // Lathed rings share normals along their circumference. Dark radial panels
  // alternate with polished ribs on the upper and lower metal shells.
  const profile=[[.035,-.29,0x162739],[.39,-.24,0x43576a],[.46,-.21,0x9ab8c4],
   [.51,-.21,0x172134],[.54,-.18,0x627f97],[.95,-.097,0x7599ae],[1.09,-.07,0x99b2c4],
   [1.12,-.047,0x101926],[1.12,.05,0x071322],[1.18,.06,0xcee6e7],[1.14,.097,0x9ab2c9],
   [.64,.236,0x617f98],[.6,.25,0x1c2f42],[.54,.28,0xd3ecea],[.01,.28,0x366181]]
  const body=new T.LatheGeometry(profile.map(([r,v])=>new T.Vector2(r,v)),96)
  const colors=[]
  for(let i=0;i<=96;i++)for(const [,,tint] of profile){
   const c=new T.Color(tint).multiplyScalar(i%6===0?.48:1)
   colors.push(c.r,c.g,c.b)
  }
  body.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  mesh(hull,body,steel)
  const glass=new T.MeshPhongMaterial({color:0x195075,emissive:0x103b52,specular:0xbfeafe,shininess:57})
  oval(hull,glass,0,.24,0,.538,.332,.538)
  oval(hull,blue,0,-.25,0,.285,.092,.285)
  function ring(r,v,tube,mat){
   const rim=mesh(hull,new T.TorusGeometry(r,tube,6,72),mat)
   rim.rotation.x=PI/2;rim.position.y=v;return rim
  }
  ring(.565,.263,.012,blue);ring(1.115,-.04,.012,blue)
  ring(.475,-.214,.014,blue);ring(.204,-.318,.018,white)
  const windows=new T.Group();hull.add(windows)
  const lens=new T.SphereGeometry(1,10,6)
  for(let i=0;i<24;i++){
   const a=tau*i/24,obj=mesh(windows,lens,i%6===0?orange:i%3===0?white:blue)
   obj.scale.set(i%6===0?.066:.103,.027,.019)
   obj.position.set(1.118*sin(a),.006,1.118*cos(a));obj.rotation.y=a
  }
  const additive={map:haze(),transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false}
  const halo=new T.Sprite(new T.SpriteMaterial({...additive,color:0x41e9ff}))
  halo.position.y=-.33;hull.add(halo)
  const pool=mesh(root,new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({...additive,color:0x41ffea}))
  pool.rotation.order='YXZ';pool.rotation.x=-PI/2
  // A fading shaft with a bright centre, faint travelling pulses and dust
  // climbing towards the underside. No extra scene lights or shadow passes.
  const beamMat=new T.ShaderMaterial({
   uniforms:{clock:{value:0},power:{value:0}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec2 v; uniform float clock,power;
    void main(){
     float lines=pow(.5+.5*sin(94.24778*v.x+clock*1.9),4.);
     float pulse=pow(.5+.5*sin(v.y*13.-clock*3.1),10.);
     gl_FragColor=vec4(.18,.87,1.,power*(.056+lines*.074+pulse*.064+.31*pow(v.y,5.))*smoothstep(0.,.19,v.y));
    }`
  })
  const beam=mesh(root,new T.CylinderGeometry(.135,1,1,40,1,true).translate(0,-.5,0),beamMat)
  const dustGeo=new T.BufferGeometry(),positions=new T.BufferAttribute(new Float32Array(36*3),3)
  dustGeo.setAttribute('position',positions)
  const dust=new T.Points(dustGeo,new T.PointsMaterial({...additive,color:0xb9fff6,size:.086}))
  dust.frustumCulled=false;root.add(dust)
  function move(t,left){
   const arrive=1-ease(t/2),launch=1-ease(left/1.65),charge=1-ease((left-1)/1.6)
   const drift=side*(.66*sin(t*.69)+.31*sin(t*1.5)+launch*8-arrive*4)
   const X=x+drift*right.x,Z=z+drift*right.z,Y=y+.14*sin(t*2)+.13*cos(t*.71)+4*arrive+14*launch**2
   root.position.set(X,Y,Z)
   hull.rotation.set(.09*cos(t*1.08),.27*t,.12*sin(t*1.49)-.31*arrive+.58*launch,'ZXY')
   hull.scale.setScalar((1-launch*.98)*(1-arrive*.9))
   windows.rotation.y=t*1.21+charge*2
   const pulse=.82+.18*sin(t*5),power=ease((t-2.1)/1.35)*ease((left-2)/1.3)*pulse
   blue.color.setRGB(.23,.9,1).multiplyScalar(pulse+charge*1.3)
   halo.material.opacity=.54*pulse+charge*.4
   halo.scale.setScalar(2.9+charge*2)
   const dx=right.x*.91*sin(t*.93),dz=right.z*.91*sin(t*.93)
   const low=ground(X+dx,Z+dz),h=max(.1,Y-.29-low)
   beam.visible=pool.visible=dust.visible=power>.001
   if(!beam.visible)return
   beam.position.y=-.29
   beam.scale.y=hypot(h,dx,dz)
   beam.quaternion.setFromUnitVectors(down,axis.set(dx,-h,dz).normalize())
   beamMat.uniforms.clock.value=t;beamMat.uniforms.power.value=power
   pool.position.set(dx,low-Y+.05,dz);pool.scale.set(3,3,1)
   pool.material.opacity=power*.87
   const gx=ground(X+dx+.2,Z+dz)-ground(X+dx-.2,Z+dz)
   const gz=ground(X+dx,Z+dz+.2)-ground(X+dx,Z+dz-.2)
   pool.quaternion.setFromUnitVectors(front,axis.set(-gx,.4,-gz).normalize())
   dust.material.opacity=power
   for(let i=0;i<positions.count;i++){
    const u=(t*(.16+i%4*.031)+i*.618)%1,r=(1-u)*(.31+i%6*.12),a=i*2.4+t*.7
    positions.setXYZ(i,dx*(1-u)+cos(a)*r,-.29-h*(1-u),dz*(1-u)+sin(a)*r)
   }
   positions.needsUpdate=true
  }
  const down=V(0,-1,0),front=V(0,0,1),axis=V()
  return {root,move}
 }
 function tsuchinoko({x,z,right,side}){
  const root=new T.Group(),head=new T.Group(),tongue=new T.Group()
  root.add(head);head.add(tongue)
  const hide=paint(0x916038),cream=paint(0xf2d193),umber=paint(0x402519)
  const iris=paint(0xe8a031,46),ink=paint(0x140e12,91),red=paint(0x952f44)
  oval(head,cream,0,-.02,.015,.083,.045,.09)
  oval(head,hide,0,.006,0,.091,.061,.098)
  oval(head,hide,0,.005,.069,.065,.038,.057)
  const shine=lamp(0xfff2c1)
  for(const sign of [-1,1]){
   oval(head,umber,sign*.075,.005,-.009,.021,.017,.057).rotation.y=-sign*.23
   oval(head,iris,sign*.067,.028,.038,.022,.022,.023)
   oval(head,ink,sign*.08,.029,.052,.009,.018,.008)
   oval(head,shine,sign*.083,.039,.059,.004,.004,.004)
   oval(head,umber,sign*.029,.022,.113,.006,.005,.005)
   oval(tongue,red,sign*.01,0,.061,.003,.002,.026).rotation.y=.41*sign
  }
  oval(tongue,red,0,0,.021,.004,.003,.03)
  tongue.position.set(0,-.012,.116)
  // A continuous jointed spine, broad middle and a sharply tapered tail.
  // The markings stay fixed to the skin as waves travel down the spine.
  const rows=48,sides=24,g=new T.BufferGeometry(),indices=[],colors=[]
  const coords=new T.BufferAttribute(new Float32Array((rows+1)*sides*3),3)
  coords.setUsage(T.DynamicDrawUsage)
  const rings=[]
  for(let i=0;i<=rows;i++){
   const u=i/rows,r=.023*(1-u)+.031*max(0,1-u*5)+.141*sin(PI*u**.88)**1.32+.002
   const section=[]
   for(let j=0;j<sides;j++){
    const theta=tau*(j+.5*(i%2))/sides,v=cos(theta),l=sin(theta)
    const mark=abs((u*6+.25)%1-.5)*2+abs(l)
    const tint=v<-.36?0xf5cc8a:v<.14?0x8c522c:v<.34?0xe5ae5b:
     mark<.41?0xb36e34:mark<.91?0x422516:mark<1.06?0xf3b967:0x95602f
    const c=new T.Color(tint).multiplyScalar(.84+.14*cos(i*12.73+j*5.98)+.14*(i%2))
    colors.push(c.r,c.g,c.b)
    section.push([r*l,r*.71*max(-.87,v)])
    if(i){
     const a=i*sides+j,b=i*sides+(j+1)%sides
     indices.push(a-sides,b-sides,b,a-sides,b,a)
    }
   }
   rings.push({u,r,section})
  }
  g.setAttribute('position',coords);g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(indices)
  const body=mesh(root,g,new T.MeshPhongMaterial({vertexColors:true,shininess:24,side:T.DoubleSide,flatShading:true}))
  body.frustumCulled=false;body.castShadow=true;body.receiveShadow=true
  const shade=mesh(root,new T.PlaneGeometry(.43,1.04),new T.MeshBasicMaterial({
   map:haze(),color:0x221911,transparent:true,depthWrite:false}))
  shade.rotation.x=-PI/2
  const yaw=atan2(-right.z,right.x)
  function move(t,left){
   const jump=(t+2.9)%8.6,hop=max(0,1-((jump-.39)/.39)**2)
   // Follow the tangent of a small loop, slowing to sniff the air between hops.
   const phase=.48*t+.46*sin(t*.97),wander=side*.55*sin(phase),depth=-.43*cos(phase)
   const X=x+right.x*wander-right.z*depth,Z=z+right.z*wander+right.x*depth
   const dir=yaw+atan2(side*.55*cos(phase),.43*sin(phase))+.074*sin(3*t)
   const dx=.29*sin(dir),dz=.29*cos(dir)
   const pitch=atan2(ground(X-dx,Z-dz)-ground(X+dx,Z+dz),.58)
   const roll=atan2(ground(X+dz,Z-dx)-ground(X-dz,Z+dx),.58)
   const scale=min(.16+.84*ease(t/1.1),.07+.93*ease(left/.84))
   root.scale.setScalar(scale)
   root.position.set(X,ground(X,Z)+.102*scale+hop*.48,Z)
   root.rotation.set(pitch,dir,roll,'YXZ')
   shade.position.y=-.091-hop*.48;shade.material.opacity=.63-hop*.54
   let index=0
   const sway=t*4.1+.75*sin(t*1.65),lift=.041+.034*sin(t*2.04)+.066*max(0,cos(t*.9))**4
   for(const {u,r,section} of rings){
    const x=(.044+.076*u**3)*sin(sway-8*u)-side*.17*u**2,z=.306-.793*u
    const y=-.099+r*.61+lift*max(0,1-u*3.8)+.025*hop*cos(u*tau)
    for(const [dx,dy] of section)coords.setXYZ(index++,x+dx,y+dy,z)
    if(u===0){
     head.position.set(x,y+.014,z+.047)
     head.rotation.set(-.14-.19*sin(t*1.91),.43*cos(sway),.08*sin(t*2.1))
    }
   }
   coords.needsUpdate=true
   const flick=(t*1.5)%3
   tongue.scale.z=.025+.975*max(0,sin(PI*min(1,flick)))
   tongue.rotation.x=.18*sin(t*38)
  }
  return {root,move}
 }
 function position(data,ufo){
  const {at,state,waterY=-Infinity}=data,forward=cam.getWorldDirection(V())
  const right=V(-forward.z,0,forward.x).normalize(),side=Math.random()<.5?-1:1
  const range=cam.position.distanceTo(at)
  cam.updateMatrixWorld()
  if(ufo){
   const d=min(20,max(7,range*.82))
   const p=V(side*.16,.53,.5).unproject(cam).sub(cam.position).normalize().multiplyScalar(d).add(cam.position)
   p.y=max(p.y,ground(p.x,p.z)+2.64,waterY+2.64)
   return {x:p.x,y:p.y,z:p.z,right,side}
  }
  const layout=state&&typeof Layout!=='undefined'?Layout.initial(state):[]
  const items=layout.map(p=>[Layout.absolute(layout,p),...Layout.dimensions(p)])
  const ahead=forward.setY(0).normalize(),narrow=cam.aspect<.8&&range<14
  for(let i=0;i<36;i++){
   const f=range<3.6?2.4+(i%5)*.51:narrow?1.42+(i%5)*.38:-.53+(i%5)*.57
   const w=side*(i%2?-1:1)*(range<3.6?.22+i*.041:narrow?.47+i*.07:1.51+i*.093)
   const x=at.x+f*ahead.x+w*right.x,z=at.z+f*ahead.z+w*right.z
   const y=ground(x,z)
   if(items.some(([p,u,v])=>abs(p.x-x)<u*.5+1&&abs(p.z-z)<v*.5+1))continue
   if(state?.pieces?.some(p=>hypot(x-p.x,z-p.z)<1.5))continue
   if(state?.site?.loft&&typeof Layout!=='undefined'&&Layout.onRock(state.site,x,z))continue
   if(y<waterY+.12||[1,-1].some(j=>abs(ground(x+j,z)-y)>.39||abs(ground(x,z+j)-y)>.39))continue
   const p=V(x,y+.12,z).project(cam)
   if(i<28&&(abs(p.x)>.81||abs(p.y)>.72||abs(p.z)>1))continue
   return {x,y,z,right,side}
  }
 }
 let active=null,last,wait=7
 function reset(keep=false){
  if(!active||keep)return
  const root=active.subject.object,resources=new Set()
  root.removeFromParent()
  root.traverse(m=>{
   if(m.geometry&&!m.isSprite)resources.add(m.geometry)
   if(m.material)resources.add(m.material)
   if(m.material?.map)resources.add(m.material.map)
  })
  for(const resource of resources)resource.dispose()
  active=null
 }
 function frame(data){
  const {time,visible,at,state,area,solar}=data
  // Count visible, unpaused seconds. Opening the editor, replacing the
  // layout or resetting the scene cannot grant an extra roll.
  const rate=typeof Tempo==='undefined'?1:max(1,Tempo.rate)
  const dt=last===undefined?0:max(0,(time-last)/rate)
  last=time
  if(!visible||!at){
   if(active)active.subject.object.visible=false
   return
  }
  const site=state?.site
  if(active&&(area!==active.area||site?.seed!==active.site?.seed||site?.x!==active.site?.x||site?.z!==active.site?.z))reset()
  wait-=dt
  if(!active&&wait<=0){
   wait=12
   // About once per 20 hours of watching (6000 rolls, one every 12 s).
   if(Math.random()>=1/6000)return
   const ufo=solar?.altitude!=null?solar.altitude<-.12:state?.turn%4===3
   const spot=position(data,ufo)
   if(!spot)return
   const model=ufo?saucer(spot):tsuchinoko(spot)
   const subject={...catalog[ufo?0:1],object:model.root,radius:ufo?1.28:.51,offset:0}
   model.root.name=subject.id;scene.add(model.root)
   active={subject,move:model.move,site,area,age:0,duration:27+Math.random()*10}
   wait=active.duration+180
  }else if(active)active.age+=dt
  if(!active)return
  if(active.age>=active.duration){reset();return}
  active.subject.object.visible=true
  active.move(active.age,active.duration-active.age)
 }
 const subjects=()=>active?.subject.object.visible?[active.subject]:[]
 return {frame,reset,subjects,catalog}
}
if(typeof module!=='undefined')module.exports=Mysteries
