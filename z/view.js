// The camera, the light and the body share the same sub-tick position.
// Only the drawn body turns gradually. Hits always follow real input.
function sampleCamper(out,p,alpha,dt,reset){
 // Downed campers no longer run the movement tick. Interpolating their
 // last step repeatedly would slide the shoulder away from the injector.
 const w=reset||p.hp===0||p.oldX==null?0:1-alpha
 out.x=p.x+((p.oldX??p.x)-p.x)*w
 out.y=p.y+((p.oldY??p.y)-p.y)*w
 out.z=p.z+((p.oldZ??p.z)-p.z)*w
 if(reset||p.swing||p.roll||p.work||!p.hp)out.a=p.a
 else{
  const angle=p.a-out.a
  const turn=Math.atan2(Math.sin(angle),Math.cos(angle))*(1-Math.exp(-dt*(p.gun?35:21)))
  // A reversing thumbstick must not flip the whole body in one slow frame.
  const maxTurn=Math.min(.62,dt*(p.gun?18:13))
  out.a+=Math.max(-maxTurn,Math.min(maxTurn,turn))
 }
 return out
}
// Integrate the follow camera over the path between the two rendered poses.
// Treating the final pose as stationary for the entire frame makes the
// scenery lurch forward after a long frame, even at constant walking speed.
function followCamera(value,from,to,rate,dt){
 if(dt<=0)return value
 const k=rate*dt,weight=-Math.expm1(-k)
 return value+(from-value)*weight+(to-from)*(1-weight/k)
}
if(typeof module!=='undefined')module.exports=Object.assign(sampleCamper,{followCamera})
function createView(canvas,profile={},onFoot=()=>{}){
 const T=THREE,V=(...v)=>new T.Vector3(...v),C=x=>new T.Color(x),mobile=matchMedia('(pointer:coarse)').matches
 const render=new T.WebGLRenderer({canvas,antialias:!mobile,powerPreference:mobile?'low-power':'high-performance',alpha:false})
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(46,1,.11,128)
 const fog=new T.FogExp2(0x486267,.034);scene.fog=fog
 render.shadowMap.enabled=true;render.shadowMap.type=T.PCFSoftShadowMap
 render.shadowMap.autoUpdate=false
 render.toneMapping=T.ACESFilmicToneMapping;render.toneMappingExposure=1.14
 const hemi=new T.HemisphereLight(0xc7e1ff,0x898795,1.35),sun=new T.DirectionalLight(0xffdcc0,2.1)
 sun.castShadow=true;sun.shadow.mapSize.setScalar(mobile?512:1536)
 Object.assign(sun.shadow.camera,{left:-15,right:15,top:15,bottom:-15,near:.5,far:52})
 sun.shadow.bias=-.0004;sun.shadow.normalBias=.028
 scene.add(hemi,sun,sun.target)
 const sky=new T.Mesh(new T.SphereGeometry(109,32,20),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,fog:false,uniforms:{night:{value:0}},
  vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 d;uniform float night;
  void main(){
   vec3 a=normalize(d);float u=smoothstep(.01,.48,a.y);
   vec3 horizon=mix(vec3(.91,.48,.215),vec3(.175,.258,.358),night);
   vec3 color=mix(horizon,mix(vec3(.1,.255,.37),vec3(.014,.036,.086),night),u);
   float r=distance(a,normalize(vec3(-.48,.26,-1.)));
   color+=vec3(1.,.75,.46)*(1.-smoothstep(.042,.044,r)+.5*exp(-r*10.));
   gl_FragColor=vec4(color,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`
 }))
 scene.add(sky)
 const images={},pending=[]
 function texture(name){
  if(!images[name]){
   const loader=new T.TextureLoader()
   pending.push(new Promise(resolve=>{images[name]=loader.load(window.ZAssets?.[name]||'assets/'+name,resolve,undefined,resolve)}))
   images[name].colorSpace=T.SRGBColorSpace;images[name].wrapS=images[name].wrapT=T.RepeatWrapping
  }
  return images[name]
 }
 const plan=profile.plan,occupied=plan?.occupied||[]
 const clearings=plan?[...occupied,{...plan.fire,r:6},{...plan.spawn,r:5}]:occupied
 const terrain=ZTerrain.make(clearings,(Math.random()*4294967296)>>>0)
 const blood=createBlood(T,scene,terrain,mobile)
 const land=ZLandscape.create(scene,texture,[...occupied,...terrain.zones]),camp=ZCamp(T,scene)
 const hazards=ZTerrain.draw(scene,terrain,texture)
 const home=plan?ZCampImport.create(plan):null
 if(home)scene.add(home)
 const torch=new T.PointLight(0xffd589,2.3,5.4,1.85);scene.add(torch)
 // Reserve the three shadowless sources only in co-op. Keep the count
 // stable when switches change so Three never recompiles mid-attack.
 const companionLights=new T.Group()
 const lanterns=Array.from({length:3},()=>{
  const source=new T.PointLight(0xffd589,0,6,1.85)
  source.name='squad-lantern'
  companionLights.add(source)
  return source
 })
 scene.add(companionLights)
 // Project the viewing ray onto the forest floor. Squad light pools share
 // the same uniforms as hazard outlines and never stack beyond the radius.
 const veil=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  transparent:true,depthTest:false,depthWrite:false,toneMapped:false,
  uniforms:{inverseVP:{value:new T.Matrix4()},blackout:{value:0},...hazards.lights},
  vertexShader:`uniform mat4 inverseVP; varying vec3 ray;
   void main(){vec4 w=inverseVP*vec4(position.xy,.5,1.);
   ray=w.xyz/w.w-cameraPosition;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`varying vec3 ray; uniform vec3 foot,campfire; uniform float dark,beam,teamMode,blackout;
   uniform vec3 teamLamps[4];
   void main(){
    vec2 pt=cameraPosition.xz+ray.xz*((foot.y+.65-cameraPosition.y)/ray.y);
    float dist=distance(pt,foot.xz),lamp=smoothstep(1.45+beam*5.5,4.75+beam*9.,dist);
    if(blackout>0.){
     float fade=smoothstep(blackout*.2,blackout,dist);
     gl_FragColor=vec4(.002,.004,.009,mix(.42,.998,fade));
     return;
    }
    if(teamMode>.5){
     float radius=3.5+2.5*beam;
     lamp=smoothstep(radius-1.5,radius,dist);
     for(int i=0;i<4;i++){
      vec3 point=teamLamps[i];
      lamp=min(lamp,1.-point.z*(1.-smoothstep(4.5,6.,distance(pt,point.xy))));
     }
    }
    float edge=smoothstep(2.45,6.35,distance(pt,campfire.xz));
    gl_FragColor=vec4(.004,.009,.016,dark*.965*lamp*mix(1.,edge,campfire.y));
   }`
 }))
 veil.renderOrder=999;veil.frustumCulled=false;scene.add(veil)
 const aimLine=new T.Mesh(new T.PlaneGeometry(.022,1),new T.MeshBasicMaterial({color:0xffbe77,transparent:true,opacity:.49,depthWrite:false}))
 aimLine.rotation.order='YXZ';aimLine.rotation.x=-Math.PI/2;scene.add(aimLine)
 const pellets=ZGame.guns.shotgun.pellets
 const guides=[aimLine]
 for(const offset of [pellets[0],pellets.at(-1)]){
  const side=aimLine.clone()
  side.name='shotgun-edge'
  side.material=aimLine.material.clone();side.userData.angle=offset
  guides.push(side);scene.add(side)
 }
 // A single billboard closes around the selected target as the muzzle
 // catches up. The night veil still draws over the brackets.
 const aimCanvas=document.createElement('canvas')
 aimCanvas.width=aimCanvas.height=96
 const ink=aimCanvas.getContext('2d')
 ink.translate(48,48);ink.beginPath()
 for(let i=0;i<4;i++){
  ink.moveTo(19,39);ink.lineTo(39,39);ink.lineTo(39,19)
  ink.rotate(Math.PI/2)
 }
 ink.lineWidth=8;ink.strokeStyle='#071018c9';ink.stroke()
 ink.lineWidth=4;ink.strokeStyle='#fff';ink.stroke()
 const lock=new T.Sprite(new T.SpriteMaterial({
  map:new T.CanvasTexture(aimCanvas),depthTest:false,depthWrite:false,toneMapped:false,fog:false
 }))
 lock.name='steady-aim';lock.renderOrder=980;lock.visible=false;scene.add(lock)
 const flash=new T.PointLight(0xffb33c,0,4,1.75);scene.add(flash)
 const quietMotion=matchMedia('(prefers-reduced-motion:reduce)')
 let flare=0
 const avatar=ZActors.create('player',19,profile.save);scene.add(avatar)
 const book=new Map(),effects=[],icons=new Map()
 function circle(inner,outer,color,opacity=1,arc=Math.PI*2){
  const geo=new T.RingGeometry(inner,outer,48,1,(Math.PI-arc)/2,arc)
  const obj=new T.Mesh(geo,new T.MeshBasicMaterial({color,side:T.DoubleSide,transparent:true,depthWrite:false,opacity}))
  obj.rotation.x=Math.PI/2;return obj
 }
 const aimRing=circle(.49,.535,0xffdf81,.78),warm=circle(ZGame.fireRadius-.04,ZGame.fireRadius,0xffbd70,.18)
 aimRing.position.y=.037;warm.position.set(ZGame.fire.x,.056,ZGame.fire.z)
 scene.add(aimRing,warm)
 // Reuse three signs across days, restarts and incoming squad snapshots.
 // The ground stencil spans one barricade. Its arrows point towards camp.
 const gates=[]
 let stencil
 function gateMap(w,h,paint){
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  paint(canvas.getContext('2d'))
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  return map
 }
 function gateMarker(index){
  if(!stencil){
   const map=gateMap(300,224,b=>{
    const lane=b.createLinearGradient(0,0,0,160)
    lane.addColorStop(0,'#b71b3000');lane.addColorStop(1,'#951228aa')
    b.fillStyle=lane;b.fillRect(10,0,280,150)
    b.lineJoin='round';b.lineCap='square'
    function stroke(path,color,width){
     const shape=new Path2D(path)
     b.lineWidth=width+7;b.strokeStyle='#220613eb';b.stroke(shape)
     b.lineWidth=width;b.strokeStyle=color;b.stroke(shape)
    }
    stroke('M107 34L150 61L193 34M107 81L150 108L193 81','#ff5960',13)
    stroke('M15 125V169M285 125V169M15 150H285','#f63b4e',10)
    stroke('M16 150H50M250 150H284','#ffe2bb',7)
   })
   stencil=new T.Mesh(new T.PlaneGeometry(3,2.24),new T.MeshBasicMaterial({
    map,transparent:true,depthWrite:false,toneMapped:false
   }))
   // The line sits 38 cm from the texture midpoint, exactly at the gate.
   stencil.rotation.x=-Math.PI/2;stencil.position.set(0,.065,-.38)
  }
  const sign=blocked=>gateMap(96,112,b=>{
   const frame=new Path2D('M18 7H78L89 18V76L48 104L7 76V18Z')
   b.fillStyle=blocked?'#0a2b24':'#290d17';b.fill(frame)
   b.lineJoin='round';b.lineWidth=12;b.strokeStyle='#130811';b.stroke(frame)
   b.lineWidth=6;b.strokeStyle=blocked?'#72f3c7':'#ff4a58';b.stroke(frame)
   b.fillStyle='#fff8ed';b.textAlign='center';b.font='900 68px sans-serif'
   b.fillText('ABC'[index],48,75)
  })
  const map=sign(false),protectedMap=sign(true)
  const pin=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false,toneMapped:false}))
  pin.position.y=2.32
  pin.scale.set(.73,.85,1).multiplyScalar(mobile?1.14:1)
  const root=new T.Group(),line=stencil.clone()
  root.name='approach-'+'ABC'[index];root.add(line,pin);scene.add(root)
  return gates[index]={root,line,pin,map,protectedMap}
 }
 function drawGates(g,p,hidden){
  const sites=hidden||g.practice||g.result?null:g.gates
  const planning=g.prepLeft>0||g.waves?.quiet
  for(let i=0;i<3;i++){
   const site=sites?.[i]
   const d=site?ZGame.dist(site,p):Infinity
   if(d>(planning?20:6)||g.sight(site)<.12){
    if(gates[i])gates[i].root.visible=false
    continue
   }
   const {root,line,pin,map,protectedMap}=gates[i]||gateMarker(i)
   pin.material.map=g.gateBlocked(site)?protectedMap:map
   root.visible=true;root.position.set(site.x,site.y??0,site.z);root.rotation.y=site.a
   line.material.opacity=planning?.93:.5
   pin.visible=d>1&&(planning||g.holding?.key==='barricade')
  }
 }
 const shadowMat=new T.MeshBasicMaterial({map:camp.halo,transparent:true,opacity:.96,depthWrite:false,color:0x080b12})
 const plane=new T.PlaneGeometry(1.95,1.72)
 function shade(a){
  const m=new T.Mesh(plane,shadowMat);m.rotation.x=-Math.PI/2;m.position.y=.037
  a.add(m)
 }
 // Mobile actors keep their live, ground-following contact shadows. Only
 // stationary scenery casts into the slower cached directional shadow map.
 function mobileShadow(actor){
  if(mobile)actor.traverse(o=>{if(o.isMesh)o.castShadow=false})
 }
 mobileShadow(avatar)
 shade(avatar)
 const teamColors=[0xffcf67,0x58e9d3,0x79beff,0xef98f3]
 const eliteColors={howler:0xffc652,charger:0xff5347,spitter:0xa9f342,guard:0x64cbff,hound:0xfa57ad}
 const building=job=>job?.key==='trap'||job?.key==='barricade'
 function teammate(g,slot){
  // Each rig has its own equipment and gait, but shares the camper geometry.
  const actor=ZActors.create('player',19+slot),bar=new T.Group()
  mobileShadow(actor)
  g.name='squad-'+slot;g.add(actor,bar);shade(g)
  // Only the squad marker draws above the night veil.
  function panel(w,h,color,order){
   const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({
    color,transparent:true,depthTest:false,depthWrite:false,toneMapped:false,fog:false
   }))
   m.renderOrder=order;bar.add(m);return m
  }
  const color=teamColors[slot]
  panel(.98,.15,0x081015,1000)
  const health=panel(.9,.08,color,1001)
  const diamond=panel(.21,.21,color,1001)
  diamond.rotation.z=Math.PI/4;diamond.position.y=.26
  if(mobile)bar.scale.setScalar(1.22)
  Object.assign(g.userData,{actor,bar,health,pose:{}})
 }
 function animateCamper(actor,p,t,holding,collapse,squad,ending=false,root=actor){
  const patient=!ending&&p.reviving!=null&&squad?.find(m=>m.slot===p.reviving&&m.down)
  const inject=patient?patient.rescue||0:null
  const rise=!ending&&p.riseLeft?1-p.riseLeft/ZGame.RISE_SECONDS:null
  if(patient){
   // Choose the near shoulder in the fallen camper's own coordinate system.
   // The support hand and injector work 75 cm in front of the kneeling rig.
   const c=Math.cos(patient.a),s=Math.sin(patient.a)
   const side=(p.x-patient.x)*c-(p.z-patient.z)*s<0?-1:1
   const x=patient.x+c*side*.995-s*.43,z=patient.z-s*side*.995-c*.43
   const approach=curve(0,.25,inject)*(1-curve(.82,1,inject))
   const handAngle=patient.a-side*Math.PI/2
   const pos=root.position
   pos.x+=(x-pos.x)*approach
   pos.y+=(patient.y-pos.y)*approach
   pos.z+=(z-pos.z)*approach
   actor.rotation.y=turnTo(actor.rotation.y,handAngle,approach)
  }
  return actor.userData.animate({time:t,speed:ending?0:p.speed,attack:!ending&&p.swing?1-p.swing/(p.gun?.22:.42):0,hurting:ending?0:p.hurt*2,roll:p.roll&&!p.vault?1-p.roll/.38:0,dead:collapse,gun:p.gun&&!patient,weapon:p.weapon,lantern:p.lantern,
   inject,rise,bandage:holding?.key==='heal'?holding.progress:null,bandaged:!!p.bandaged&&p.hp<100,work:p.work>0||holding?.key==='cook',craft:building(holding)?holding.progress:undefined})
 }
 function scentIcon(){
  if(!icons.has('scent')){
   const c=document.createElement('canvas');c.width=c.height=64
   const b=c.getContext('2d')
   const shape=new Path2D('M32 5C28 18 12 27 12 40A20 20 0 0 0 52 40C52 27 36 18 32 5Z')
   b.lineJoin='round';b.strokeStyle='#390e0b';b.lineWidth=7;b.stroke(shape)
   b.fillStyle='#e53728';b.fill(shape)
   b.strokeStyle='#ffe7c7';b.lineWidth=3;b.stroke(shape)
   b.beginPath();b.arc(33,40,12,2.25,3.3);b.stroke()
   const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace
   icons.set('scent',new T.SpriteMaterial({map:texture,depthWrite:false,toneMapped:false}))
  }
  const m=new T.Sprite(icons.get('scent'))
  m.name='scent-tracking';m.scale.setScalar(mobile?.45:.37)
  return m
 }
 function mark(kind){
  if(!icons.has(kind)){
   const c=document.createElement('canvas');c.width=c.height=96
   const b=c.getContext('2d')
   b.fillStyle='#090f14ef';b.strokeStyle=kind==='kit'||kind==='oil'?'#ff9272':kind==='food'?'#c2db9f':'#ffdc91'
   b.lineWidth=3;b.lineJoin='round';b.lineCap='round'
   const frame=new Path2D('M21 12H75L82 19V66L48 87 14 66V19Z')
   b.fill(frame);b.stroke(frame)
   const path={
    log:'M25 48L52 22L67 27L71 42L44 68L29 63ZM25 48L40 53L44 68M40 53L67 27M51 43L56 56M36 37L51 42',
    food:'M32 29H64L68 64H28ZM32 22H64M31 53H65M47 49Q31 46 42 36Q56 38 47 49ZM49 47Q47 35 58 35Q60 44 49 47Z',
    ammo:'M28 60V36L35 23L42 36V60ZM28 42H42M53 60V36L60 23L67 36V60ZM53 42H67M27 65H43M52 65H68',
    cache:'M24 30H72V64H24ZM24 41H42M54 41H72M42 37H54V46H42ZM38 29V22H58V29M32 42V64M64 42V64',
    kit:'M39 21H57V35H72V53H57V68H39V53H24V35H39Z',
    oil:'M27 65V34L42 22H62V34H69V65ZM44 34H61M29 31L23 24L29 19L35 26M38 43L58 58M58 43L38 58'
   }
   b.lineWidth=4.6;b.stroke(new Path2D(path[kind]||path.cache))
   const m=new T.CanvasTexture(c);m.colorSpace=T.SRGBColorSpace
   icons.set(kind,new T.SpriteMaterial({map:m,depthWrite:false,toneMapped:false}))
  }
  return new T.Sprite(icons.get(kind))
 }
 // Attack footprints are independent of the actor, so a lit patch at the
 // player's feet still shows the warning when its caster is outside the lamp.
 function attackMark(lane){
  const geo=new T.PlaneGeometry(1,1,lane?6:12,lane?22:12)
  const mat=new T.ShaderMaterial({
   transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false,
   uniforms:{lane:{value:lane},progress:{value:0}},
   vertexShader:`varying vec2 pt;
    void main(){pt=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 pt;
    uniform float progress;
    uniform bool lane;
    void main(){
     vec2 q=abs(pt*2.-1.);
     float d=lane?pt.y:length(q);
     float edge=lane?max(q.x,q.y):d;
     if(edge>1.)discard;
     float border=smoothstep(.92,.96,edge);
     float clock=1.-smoothstep(progress-.018,progress+.018,d);
     float arrow=lane?step(.87,fract(pt.y*5.+q.x*.3))*(1.-step(.7,q.x)):0.;
     float bright=max(max(border,arrow),1.-smoothstep(.008,.035,abs(progress-d)));
     vec3 tint=lane?vec3(1.,.035,.012):vec3(.3,1.,.026);
     gl_FragColor=vec4(mix(tint,vec3(1.),bright*.29),mix(.15+.23*clock,.91,bright));
     #include <colorspace_fragment>
    }`
  })
  const mesh=new T.Mesh(geo,mat)
  mesh.name=lane?'charger-lane':'spitter-target'
  mesh.frustumCulled=false;mesh.renderOrder=2;mesh.visible=false;scene.add(mesh)
  let lastX,lastZ,lastTx,lastTz
  function update(e,ending){
   const tx=e.aimX,tz=e.aimZ
   mesh.visible=!ending&&!e.dead&&!e.blind&&(e.cast>0||lane&&e.dash>0)&&Number.isFinite(tx)&&Number.isFinite(tz)
   if(!mesh.visible)return
   mat.uniforms.progress.value=1-Math.max(0,e.cast)/(lane?ZGame.CHARGE_SECONDS:ZGame.SPIT_SECONDS)
   if(lastTx===tx&&lastTz===tz&&(!lane||lastX===e.x&&lastZ===e.z))return
   lastX=e.x;lastZ=e.z;lastTx=tx;lastTz=tz
   const dx=tx-e.x,dz=tz-e.z,len=Math.hypot(dx,dz)||1
   const {position,uv}=geo.attributes
   for(let i=0;i<uv.count;i++){
    const u=uv.getX(i)*2-1,v=uv.getY(i)
    const x=lane?e.x+dx*v+ZGame.CHARGE_RADIUS*u*dz/len:tx+ZGame.SPIT_RADIUS*u
    const z=lane?e.z+dz*v-ZGame.CHARGE_RADIUS*u*dx/len:tz+ZGame.SPIT_RADIUS*(v*2-1)
    position.setXYZ(i,x,terrain.height(x,z)+.093,z)
   }
   position.needsUpdate=true
  }
  return {update,dispose(){mesh.removeFromParent();mat.dispose();geo.dispose()}}
 }
 function track(item,type){
  // A network snapshot can replace an entire player object. The slot is
  // stable, and numeric keys cannot collide with the usual object keys.
  const key=type==='mate'?item.slot:item
  if(!book.has(key)){
   const g=new T.Group();scene.add(g)
   if(type==='mate')teammate(g,key)
   else if(type==='wall'){
    const bg=new T.Mesh(new T.PlaneGeometry(1.42,.14),new T.MeshBasicMaterial({color:0x100c08}))
    const health=new T.Mesh(new T.PlaneGeometry(1.34,.077),new T.MeshBasicMaterial())
    health.position.z=.008;g.add(bg,health);g.userData.wall=health
   }else if(type==='actor'){
    const elite=item.elite||(item.howler?'howler':null)
    const actor=ZActors.create(elite||item.kind,item.id%8)
    mobileShadow(actor)
    g.add(actor);shade(g)
    const ring=circle(item.reach-.05,item.reach+.03,0xff582f,.86)
    ring.position.y=.071;g.add(ring)
    const fill=circle(0,item.reach,0xff4025,.32);fill.position.y=.055;g.add(fill)
    const bar=new T.Group();bar.position.y=item.kind==='brute'?2.62:2.08
    const bg=new T.Mesh(new T.PlaneGeometry(.99,.102),new T.MeshBasicMaterial({color:0x210d08}))
    const health=new T.Mesh(new T.PlaneGeometry(.93,.055),new T.MeshBasicMaterial({color:0xff7045}))
    health.position.z=.008;bar.add(bg,health);g.add(bar)
    if(elite){
     if(elite==='hound'){bar.position.y=1.62;bar.scale.set(.81,1.2,1)}
     else{bar.position.y=2.94;bar.scale.set(1.55,1.8,1)}
     for(const s of [-1,1]){
      const mark=new T.Mesh(new T.PlaneGeometry(.096,.096),new T.MeshBasicMaterial({color:elite==='howler'?0xff7b24:eliteColors[elite]}))
      mark.position.x=s*.554;mark.rotation.z=Math.PI/4
      bar.add(mark)
     }
    }
    if(elite==='charger'||elite==='spitter')g.userData.mark=attackMark(elite==='charger')
    if(elite==='howler'){
     // Keep both warnings below the night veil. The thin amber clock
     // counts toward the call, distinct from the solid red bite radius.
     const clock=circle(1.05,1.15,0xff8027,.36)
     const charge=circle(1.03,1.17,0xffbe43)
     clock.position.y=.075;charge.position.y=.08
     charge.renderOrder=1
     g.add(clock,charge)
     Object.assign(g.userData,{clock,charge})
    }
    const scent=scentIcon();g.add(scent)
    Object.assign(g.userData,{actor,ring,fill,health,bar,scent})
   }else{
    const fence=item.kind==='barricade'||item.key==='barricade'
    const m=type==='trap'?ZTraps.create(fence?'barricade':'stake'):camp.prop(item.kind)
    g.add(m);shade(g);g.userData.model=m
    if(fence){
     const panel=new T.Group()
     const bg=new T.Mesh(new T.PlaneGeometry(1.36,.116),new T.MeshBasicMaterial({color:0x17110a}))
     const fill=new T.Mesh(new T.PlaneGeometry(1.28,.067),new T.MeshBasicMaterial())
     fill.position.z=.008;panel.add(bg,fill);panel.position.y=1.48;g.add(panel)
     Object.assign(g.userData,{panel,fill})
    }
    if(type!=='trap'){
     const pin=mark(item.kind)
     g.add(pin);g.userData.pin=pin
    }
   }
   book.set(key,g)
  }
  const o=book.get(key)
  o.position.set(item.x,item.y||0,item.z);o.visible=true
  return o
 }
 function drawTrap(o,item,p,g){
  const {model,panel,fill}=o.userData
  model.rotation.y=item.a
  model.userData.update(item.progress,item.reinforcements)
  if(!panel)return
  panel.visible=!g.replay&&ZGame.dist(p,item)<12&&g.sight(item)>.16
  if(!panel.visible)return
  panel.quaternion.copy(camera.quaternion)
  const working=item.progress<1
  const capacity=item.max||ZGame.BARRICADE_HP
  fill.scale.x=working?item.progress:Math.min(1,Math.max(0,(item.hp??capacity)/capacity))
  fill.position.x=(fill.scale.x-1)*.64
  fill.material.color.setHex(working?0xffca64:fill.scale.x<.35?0xff4429:0x6ff5cf)
 }
 function release(item,o){
  o.removeFromParent()
  const d=o.userData
  if(d.wall)for(const m of o.children){m.material.dispose();m.geometry.dispose()}
  if(d.panel)for(const m of d.panel.children){m.material.dispose();m.geometry.dispose()}
  d.mark?.dispose()
  if(d.actor){
   d.actor.userData.dispose()
   for(const m of [d.ring,d.fill,d.clock,d.charge,...d.bar.children])if(m){m.material.dispose();m.geometry.dispose()}
  }
  book.delete(item)
 }
 function blast(x,z){
  const radius=ZGame.GRENADE_RADIUS,y=avatar.position.y+.18
  const rim=circle(radius-.26,radius,0xff8b31)
  rim.name='grenade-wave'
  rim.position.set(x,y,z)
  rim.material.toneMapped=false
  scene.add(rim);effects.push({m:rim,time:.48,life:.48,wave:!quietMotion.matches})
  if(quietMotion.matches)return
  shake=Math.max(shake,.115)
  flare=.34;flash.position.set(x,y+1.25,z)
  flash.color.setHex(0xff8525);flash.distance=radius
  scatterEmbers(x,y,z,radius)
 }
 function scatterEmbers(x,y,z,radius,small=false){
  // One draw each for ember trails and rising dust. Reuse the camp glow
  // texture and keep the centre clear so the player can still steer.
  const streaks=[],colors=[],dust=[],n=small?14:mobile?36:64
  for(let i=0;i<n;i++){
   const a=i*2.4,d=radius*(.35+.65*Math.random())
   const dx=Math.sin(a)*d,dz=Math.cos(a)*d,dy=small?.72+Math.random()*1.88:1.1+Math.random()*3
   streaks.push(dx*.8,dy*.8,dz*.8,dx,dy,dz)
   colors.push(.84,.065,.006,1,.82,.36)
   if(i%3===0)dust.push(dx*.72,.24+Math.random()*.55,dz*.72)
  }
  const geometry=data=>new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(data,3))
  const sparks=new T.LineSegments(geometry(streaks).setAttribute('color',new T.Float32BufferAttribute(colors,3)),
   new T.LineBasicMaterial({vertexColors:true,blending:T.AdditiveBlending,transparent:true,depthWrite:false,toneMapped:false}))
  sparks.position.set(x,y,z);scene.add(sparks)
  effects.push({m:sparks,time:.58,life:.58,animate:f=>{
   const reach=1-(1-f)**2
   sparks.scale.set(reach,f,reach)
   sparks.position.y=y-1.65*f*f
  }})
  if(small)return
  const ash=C(0x544e48),ember=C(0xff9b46)
  const smoke=new T.Points(geometry(dust),new T.PointsMaterial({
   map:camp.halo,transparent:true,depthWrite:false,toneMapped:false
  }))
  smoke.position.set(x,y,z);scene.add(smoke)
  effects.push({m:smoke,time:.86,life:.86,animate:f=>{
   const spread=.27+.73*(1-(1-f)**3)
   smoke.scale.set(spread,1,spread);smoke.position.y=y+f*1.6
   smoke.material.size=2.6+f*3.4
   smoke.material.opacity=.52*(1-f)
   smoke.material.color.copy(ember).lerp(ash,Math.min(1,3*f))
  }})
 }
 function fx(e){
  if(e.type==='grenade')blast(e.x,e.z)
  if(e.type==='fireHit'&&!quietMotion.matches)scatterEmbers(e.x,e.y+.42,e.z,1.35,true)
  if(e.type==='spitterBurst'){
   const y=terrain.height(e.x,e.z)+.12,r=ZGame.SPIT_RADIUS
   const rim=circle(r-.14,r,eliteColors.spitter,.82)
   rim.material.toneMapped=false;rim.position.set(e.x,y,e.z)
   scene.add(rim);effects.push({m:rim,time:.38,life:.38,wave:!quietMotion.matches})
   if(!quietMotion.matches){
    const pos=[]
    for(let i=0;i<26;i++){
     const a=i*2.4,d=r*(.34+.62*Math.random())
     pos.push(Math.sin(a)*d,.36+.79*Math.random(),Math.cos(a)*d)
    }
    const geo=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(pos,3))
    const m=new T.Points(geo,new T.PointsMaterial({color:0xc1ff51,size:.15,transparent:true,depthWrite:false,toneMapped:false}))
    m.position.set(e.x,y,e.z);scene.add(m)
    effects.push({m,time:.54,life:.54,animate:f=>m.scale.set(.2+.8*f,4*f*(1-f),.2+.8*f)})
   }
  }
  if(e.type==='flashbang'){
   // One short, local pulse. Leave the rest of the screen and UI readable.
   const radius=ZGame.FLASH_RADIUS
   const m=circle(radius-.12,radius,0xaff6ff)
   m.position.set(e.x,avatar.position.y+.24,e.z)
   scene.add(m);effects.push({m,time:.62,life:.62,wave:!quietMotion.matches})
   if(!quietMotion.matches){
    flare=.42;flash.position.set(e.x,avatar.position.y+1.65,e.z)
    flash.color.setHex(0xc3f5ff);flash.distance=radius
   }
  }
  if(e.type==='hurt')shake=.18
  if(e.type==='breach'&&!quietMotion.matches){
   const strength=.13*Math.max(0,1-Math.hypot(e.x-avatar.position.x,e.z-avatar.position.z)/9)
   shake=Math.max(shake,strength)
  }
  if(e.type==='shot'){
   if(!flare){flash.position.set(e.x+Math.sin(e.a),1.42+avatar.position.y,e.z+Math.cos(e.a));flash.intensity=13}
   shake=.055
   const m=new T.Mesh(new T.BoxGeometry(.031,.032,e.len),new T.MeshBasicMaterial({color:0xffdf97,transparent:true}))
   m.rotation.y=e.a;m.position.set(e.x+Math.sin(e.a)*e.len/2,1.21,e.z+Math.cos(e.a)*e.len/2)
   m.position.y+=avatar.position.y
   scene.add(m);effects.push({m,time:.1,life:.1})
  }
  if(e.type==='swing'){
   const m=circle(1.91,2.13,e.power>1?0x95ffdd:0xffe7b3,.88,2.32);m.position.set(e.x,.69,e.z);m.rotation.order='YXZ';m.rotation.y=e.a
   m.position.y+=avatar.position.y
   scene.add(m);effects.push({m,time:.23,life:.23})
  }
  if(e.type==='counter'){
   const m=circle(.93,1,0x7cffda)
   m.position.set(e.x,.12,e.z)
   scene.add(m);effects.push({m,time:.5,life:.5,burst:true})
  }
  if(e.type==='hit'){
   blood.spray(e)
   // A short, open-centred hit marker at the actual point of impact.
   if(e.ranged&&!prev?.replay){
    const v=[]
    for(const x of [-1,1])for(const y of [-1,1])v.push(x*.095,y*.095,0,x*.23,y*.23,0)
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(v,3))
    const m=new T.LineSegments(geo,new T.LineBasicMaterial({color:e.fatal?0xff9a3b:0xfffbee,transparent:true,depthTest:false,depthWrite:false}))
    m.position.set(e.x,e.y+1.16,e.z);m.quaternion.copy(camera.quaternion);m.renderOrder=990
    scene.add(m);effects.push({m,time:.24,life:.24})
   }
  }
  if(e.type==='drip')blood.drip(e)
 }
 let fullRatio=1,lightRatio=1,light=false,slowTime=0,quietTime=0
 function resize(){
  const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight)
  fullRatio=Math.min(devicePixelRatio,mobile?1.28:1.65,Math.sqrt((mobile?540000:2200000)/(w*h)))
  lightRatio=Math.min(.96,fullRatio*.78,Math.sqrt(290000/(w*h)))
  render.setPixelRatio(light?lightRatio:fullRatio)
  render.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()
 }
 resize();addEventListener('resize',resize)
 // Lower the 3D buffer for a dense attack or sustained frame pressure.
 // Require a quiet, smooth interval before spending the pixels again.
 // CSS controls, projection and the simulation always keep their scale.
 function paceResolution(g,p,dt,title){
  if(!mobile)return
  let near=0,total=0
  if(!title)for(const e of g.enemies){
   if(e.dead)continue
   total++
   if((e.x-p.x)**2+(e.z-p.z)**2<16*16)near++
  }
  const strained=dt>.044
  slowTime=title?0:Math.max(0,Math.min(1,slowTime+(strained?dt:-dt*.42)))
  const crowded=near>=10||total>=18||slowTime>=.85
  quietTime=title||near>5||total>10||slowTime>.18?0:quietTime+dt
  const low=!title&&(crowded||light&&quietTime<6)
  if(low!==light){
   light=low;quietTime=0
   render.setPixelRatio(light?lightRatio:fullRatio)
  }
 }
 const mouse=new T.Vector2(),ray=new T.Raycaster(),ground=new T.Plane(V(0,1,0),0),pt=V()
 function onScreen(e){
  pt.set(e.x,e.y+1.12,e.z).project(camera)
  return Math.abs(pt.x)<.97&&Math.abs(pt.y)<.97&&Math.abs(pt.z)<1
 }
 function pointAt(member){
  // A downed teammate can be outside the draw distance or in darkness.
  // Use their world position even when no visible mesh is allocated.
  pt.set(member.x,member.y+.85,member.z).project(camera)
  if(!Number.isFinite(pt.x+pt.y+pt.z)||pt.z>1)return null
  return {x:(1+pt.x)*.5,y:(1-pt.y)*.5}
 }
 function mateAnchor(slot){
  const mate=book.get(slot)
  if(!mate?.visible)return
  pt.copy(mate.position).add(mate.userData.bar.position).project(camera)
  if(Math.abs(pt.x)<.95&&Math.abs(pt.y)<.9&&Math.abs(pt.z)<1)return pt
 }
 function heading(x,y,p){
  mouse.set(2*x/innerWidth-1,1-2*y/innerHeight)
  ray.setFromCamera(mouse,camera)
  if(ray.ray.intersectPlane(ground,pt))return Math.atan2(pt.x-p.x,pt.z-p.z)
  return p.a
 }
 let last=-1,shake=0,sx=0,sy=0,sz=0,lastShadow=-1,movingUntil=0,prev=null,followed
 const mistDusk=C(0x87908c),mistNight=C(0x263d50),keyDusk=C(0xffd1a2),keyNight=C(0x99ceff)
 const pose={x:0,y:0,z:0,a:0}
 // Reuse positions projected by the same camera that rendered this frame.
 const meterAnchors={player:V(),fire:V()}
 let biteSpray=false
 const curve=(a,b,t)=>{
  const v=Math.max(0,Math.min(1,(t-a)/(b-a)))
  return v*v*(3-2*v)
 }
 const turnTo=(a,b,t)=>a+t*Math.atan2(Math.sin(b-a),Math.cos(b-a))
 // A last shot inside the actual camp, framed side-on along the bite.
 // Never advance physics or change the positions used for scoring.
 function finalShot(g,seconds){
  const {p,biter:e}=g,hit=e&&book.get(e)
  const angle=hit?Math.atan2(e.x-p.x,e.z-p.z):p.a
  const side=Math.sin(angle)>0?-1:1
  const zoom=quietMotion.matches?1:curve(0,.79,seconds)
  const reach=curve(.03,.63,seconds),latch=curve(.52,.84,seconds)
  const shock=quietMotion.matches?0:curve(.79,.91,seconds)*(1-curve(.92,1.24,seconds))
  const slump=curve(1.05,2.07,seconds)
  const focus=V(p.x,p.y+(hit?1.37:.34),p.z)
  if(hit){
   const infected=hit.userData.actor
   const facing=turnTo(p.a,angle,reach)
   avatar.rotation.y=facing
   infected.rotation.y=turnTo(e.a,angle+Math.PI,reach)
   avatar.userData.grapple(reach,latch,shock,slump,side)
   infected.userData.grapple(reach,latch,shock,slump,side)
   const chest=avatar.getObjectByName('body'),other=infected.getObjectByName('body')
   const shoulder=chest.localToWorld(V(.123*side,.413,.114))
   const jaw=infected.getObjectByName('head').localToWorld(e.elite==='hound'?V(0,-.077,.245):V(0,.022,.102))
   const pull=.67*curve(.07,.62,seconds)+.33*latch
   hit.position.addScaledVector(shoulder.clone().sub(jaw),pull)
   if(seconds>=.83&&!biteSpray){
    blood.bite(shoulder,angle,side)
    biteSpray=true
   }
   avatar.userData.brace(other,reach*(1-.52*slump))
   infected.userData.brace(chest,reach)
   focus.copy(shoulder)
   focus.y-=.033
   focus.x+=.064*Math.sin(angle)
   focus.z+=.064*Math.cos(angle)
  }
  const aspect=camera.aspect
  const fov=hit?37:44
  const height=hit?Math.max(1.13,1.06/aspect):Math.max(2.35,2.3/aspect)
  const distance=height/(2*Math.tan(fov*Math.PI/360))
  const orbit=turnTo(0,angle+side*1.69,zoom)
  const elevation=hit?.145:.89
  const centre=V(sx,sy+.25,sz+(aspect<.84?1.25:0)).lerp(focus,zoom)
  const pitch=.87+(elevation-.87)*zoom
  const range=camera.position.distanceTo(centre)**(1-zoom)*(distance*(1+.026*shock-.055*slump))**zoom
  camera.position.set(Math.sin(orbit)*Math.cos(pitch),Math.sin(pitch),Math.cos(orbit)*Math.cos(pitch)).multiplyScalar(range).add(centre)
  camera.lookAt(centre)
  camera.fov+=(fov-camera.fov)*zoom
  // Slice off branches, boulders and tent canvas in front of the pair.
  camera.near=Math.max(.11,range-(hit?.72:1.75)-16*(1-zoom))
  camera.updateProjectionMatrix()
  sky.position.copy(camera.position)
  veil.visible=hazards.rim.visible=warm.visible=aimRing.visible=lock.visible=false
  for(const line of guides)line.visible=false
  for(const [,o] of book)if(o!==hit)o.visible=false
  if(hit)for(const k of ['bar','ring','fill','scent'])hit.userData[k].visible=false
  for(const effect of effects)effect.m.visible=false
  fog.density+=zoom*.102
  hemi.intensity+=zoom*.65
  torch.position.copy(centre).lerp(camera.position,.68)
  torch.position.y+=.49
  torch.intensity=1.85+shock*.9
  render.shadowMap.needsUpdate=true
 }
 const replayAxis=V()
 let replaySide=1
 function replayDepth(o){
  const pos=camera.position
  return (o.x-pos.x)*replayAxis.x+((o.y||0)+1-pos.y)*replayAxis.y+(o.z-pos.z)*replayAxis.z
 }
 // Choose the clearer shoulder once, using the action at its peak. A
 // camper running past a tree halfway through won't flip the camera.
 function blockedView(g,x,z,angle,radius){
  const dx=Math.sin(angle),dz=Math.cos(angle)
  function overlap(o,r){
   const a=x-o.x,b=z-o.z,along=a*dx+b*dz
   return along>0&&along<radius-.65?Math.max(0,r-Math.abs(a*dz-b*dx)):0
  }
  let score=(g.fire>0?overlap(g.fireplace,1.3)*2:0)+overlap(g.tent,1.6)
  const floor=terrain.height(x,z)
  for(let r=1;r<radius;r++)score+=Math.max(0,terrain.height(x-dx*r,z-dz*r)-floor-1)
  for(const o of land.obstacles)if(o.height>1.1)score+=overlap(o,o.r+.44)
  for(const o of g.traps)if(o.kind==='barricade')score+=overlap(o,1.35)
  return score
 }
 // Anchor the lens to the line of action at the decisive instant. Following
 // the current aim would whip the viewer around on rolls or target changes.
 function replayShot(g,cut){
  const {kind,heading,distance,progress,impact,focus}=g.replay
  const rescue=kind==='rescue',blast=kind==='grenade',wide=blast||kind==='counter'
  const portrait=camera.aspect<.84
  const motion=quietMotion.matches?0:curve(0,1,progress)-.5
  const push=quietMotion.matches?0:impact
  camera.fov=(portrait?52:42)+(wide?5:0)
  const half=Math.tan(camera.fov*Math.PI/360)
  const span=(portrait?4.26:3.05)*(wide?1.36:rescue?1.12:1)*(1-motion*.11+(blast?.1:-.045)*push)
  const radius=span/(2*half)
  // For close contact, swing round to the side. For a long shot, stay
  // over the shoulder. Bisect the projected angle so both subjects fit.
  const d=focus?distance:0
  const spread=Math.atan(.76*half*Math.min(1.78,camera.aspect))
  const offset=d>.1?Math.min(1.49,spread+Math.asin(Math.min(1,radius*Math.sin(spread)/d))):blast?.63:1.08
  if(cut){
   const x=focus?focus.x-d*Math.sin(heading):pose.x,z=focus?focus.z-d*Math.cos(heading):pose.z
   replaySide=blockedView(g,x,z,heading+offset,radius)>blockedView(g,x,z,heading-offset,radius)?-1:1
  }
  const orbit=replaySide*(offset+motion*(wide?.36:.19))
  const pan=d>.1?.5*Math.atan2(d*Math.sin(orbit),radius+d*Math.cos(orbit)):0
  const angle=heading+orbit
  // The rescuer kneels beside the patient's shoulder, slightly off the
  // physical hitbox. Track that shift halfway to keep the pair centred.
  const x=pose.x*.74+sx*.26+(avatar.position.x-pose.x)*.5
  const z=pose.z*.74+sz*.26+(avatar.position.z-pose.z)*.5
  const y=sy+(rescue?.76:1.08)
  const rise=(wide?1.81:rescue?1.58:.92)-motion*.24
  camera.position.set(x-radius*Math.sin(angle),y+rise,z-radius*Math.cos(angle))
  camera.lookAt(camera.position.x+radius*Math.sin(angle-pan),y,camera.position.z+radius*Math.cos(angle-pan))
  // Leave the camper's full roll and backpack intact while clipping the
  // intervening trunks, branches and walls on this low tracking shot.
  camera.near=wide?1.4:2.25
  camera.getWorldDirection(replayAxis)
 }
 function draw(g,t,title=false,alpha=1,loss=null){
  const ending=loss!=null
  const replay=g.replay
  const cut=prev!==g&&!!(replay||prev?.replay)
  const dt=last<0?.03:Math.min(.15,t-last);last=t
  const blackout=!title&&!ending&&g.blackout
  const p=g.p,N=title?.67:blackout?1:g.night
  const startX=pose.x,startY=pose.y,startZ=pose.z
  const switched=followed!==p.slot
  followed=p.slot
  sampleCamper(pose,p,alpha,dt,prev!==g||switched)
  if(g.holding)pose.a=p.a
  const a=camera.aspect,portrait=a<.84,wide=a>1.54
  if(prev!==g){
   sx=p.x;sz=p.z;sy=p.y;prev=g;lastShadow=-1;movingUntil=0;shake=0;flash.intensity=0;for(const e of effects)e.time=0
   blood.reset();biteSpray=false;flare=0;flash.color.setHex(0xffb33c);flash.distance=4
   hazards.sync()
   if(title)land.syncObjects([],t)
   camp.setSite(title||g.practice?null:plan)
   if(home)home.visible=!title&&!g.practice
   warm.position.set(g.fireplace.x,.056,g.fireplace.z)
  }else if(switched){
   sx=p.x;sz=p.z;sy=p.y;lastShadow=-1
  }else{
   sx=followCamera(sx,startX,pose.x,10,dt)
   sy=followCamera(sy,startY,pose.y,6,dt)
   sz=followCamera(sz,startZ,pose.z,10,dt)
  }
  const lift=p.vault?p.vault.lift*Math.sin(Math.PI*p.roll/.38):0
  avatar.position.set(pose.x,pose.y+lift,pose.z);avatar.rotation.y=pose.a
  const collapse=ending?(g.biter?0:curve(0,.83,loss)):p.hp?Math.sin(Math.PI*p.stumble/.65)*.83:1
  avatar.visible=true
  const foot=animateCamper(avatar,p,t,g.holding,collapse,g.squad,ending)
  camera.near=.11
  if(replay)replayShot(g,cut)
  else if(title){
   camera.fov=portrait?52:40
   if(portrait){
    camera.position.set(3.4+Math.sin(t*.12)*.22,2.16,8.6)
    camera.lookAt(-.74,.58,2.35)
   }else{
    camera.position.set(3.53+Math.sin(t*.13)*.32,2.05,8.18)
    camera.lookAt(-1.32-Math.min(a,2)*.99,1.27,2.15)
   }
  }else{
   // Widen just enough to reveal the flanks as the late pack closes in.
   // Phase comes from the host's clock, so late joins see the same push.
   const w=g.waves
   const surge=w&&!w.breakLeft&&!ending&&!quietMotion.matches?g.t-w.origin-(w.number-1)*ZGame.WAVE_CYCLE-ZGame.SURGE_AT:-2
   const spread=curve(-1.1,.6,surge)*(1-curve(5,9.9,surge))
   const impact=surge>0&&surge<.74?.052*Math.exp(-4.8*surge):0
   camera.fov=(portrait?54:43)+3.5*spread
   const h=portrait?13.3:wide?10.4:11.4
   camera.position.set(sx+shake*Math.sin(t*103)+impact*Math.sin(surge*32),sy+h+shake*Math.cos(t*121)+impact*Math.sin(surge*49),sz+h*.88)
   camera.lookAt(sx,sy+.25,sz+(portrait?1.25:0))
  }
  camera.updateProjectionMatrix();sky.position.copy(camera.position)
  veil.visible=!title&&!replay&&N>.003
  const u=veil.material.uniforms
  const team=!title&&g.squad,lit=team?ZGame.lampOn(p):p.lantern
  // The visibility mask also widens behind us. The physical light stays
  // at its carrier, even when another camper benefits from it.
  const beam=team&&!blackout&&!replay?ZGame.sharedBeam(p,team):lit?1:0
  companionLights.visible=!!team
  if(team)for(const lamp of lanterns)lamp.intensity=0
  let nearbyLight=false
  if(team||u.teamMode.value){
   const lamps=u.teamLamps.value
   for(const lamp of lamps)lamp.setScalar(0)
   if(team)for(const q of team){
    if(!ZGame.lampOn(q))continue
    const pos=q===p?pose:q
    lamps[q.slot].set(pos.x,pos.z,1)
    nearbyLight=true
   }
   u.teamMode.value=team?1:0
  }
  u.beam.value+=(beam-u.beam.value)*(cut?1:1-Math.exp(-dt*12))
  u.foot.value.set(pose.x,pose.y,pose.z)
  u.campfire.value.set(g.fireplace.x,Math.min(1,g.fire/3),g.fireplace.z)
  u.dark.value=N
  u.blackout.value=blackout?g.blackoutRadius:0
  hazards.rim.visible=!title&&!replay&&!blackout&&(N<.9||u.campfire.value.y>.06||(team?nearbyLight:u.beam.value>.06))
  if(veil.visible||mobile)camera.updateMatrixWorld()
  if(veil.visible){
   u.inverseVP.value.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse)
  }
  sky.material.uniforms.night.value=N
  fog.color.copy(mistDusk).lerp(mistNight,N);fog.density=title?.045:.021+.004*N
  hemi.intensity=title?1.02:1.7-.84*N;sun.color.copy(keyDusk).lerp(keyNight,N)
  sun.intensity=title?2.07:2.6-1.3*N
  if(replay){
   fog.density=.043
   hemi.intensity+=.38*N
   sun.intensity+=.42*N
  }
  sun.position.set(sx-10,14,sz-9);sun.target.position.set(sx,0,sz)
  // A cached silhouette trails the boots by up to a metre during a sprint.
  // Refresh with the same pose until the feet settle, then resume idle pacing.
  if(!mobile&&!title&&(pose.x!==startX||pose.z!==startZ||pose.y!==startY||p.roll||p.swing||
   g.squad?.some(q=>q!==p&&q.hp&&(q.speed||q.roll||q.swing)&&ZGame.dist(q,p)<15)))movingUntil=t+.23
  paceResolution(g,p,dt,title)
  const shadowPeriod=mobile?(title?.8:light?.55:.3):title?.25:.085
  if(t<movingUntil||t-lastShadow>=shadowPeriod||lastShadow<0){
   render.shadowMap.needsUpdate=true;lastShadow=t
  }
  if(!title)land.syncObjects(g.breakables,t)
  land.update(sx,sz,camera.position.x,camera.position.y,camera.position.z,t,mobile?(light?2:1):0)
  const obscured=o=>Math.abs(o.x-g.tent.x)<1.83&&o.z-g.tent.z<-.45&&o.z-g.tent.z>-3.12
  const cutaway=!title&&(replay?ZGame.dist(p,g.tent)<5&&replayDepth(g.tent)<replayDepth(p):
   obscured(p)||g.enemies.some(e=>!e.dead&&obscured(e))||!!g.squad?.some(m=>obscured(m)))
  camp.animate(t,g.fire,N,cutaway,title?null:g.tent)
  if(foot&&!title&&!replay&&!p.roll&&!p.vault&&p.dropFrom==null&&!p.stumble)onFoot('step',{foot},p)
  torch.position.set(pose.x+(team?0:.43),pose.y+1.22+lift,pose.z+(team?0:.57))
  torch.intensity=title?2:blackout?(lit?1.35:.08):.65+(team?Number(lit):u.beam.value)*(10.8+.42*Math.sin(t*11))
  torch.distance=blackout?2:team?(lit?6:3.5):5+u.beam.value*7
  if(replay){
   torch.position.lerp(camera.position,.34)
   torch.position.y+=.55
   torch.intensity=3+u.beam.value*5
  }
  aimRing.visible=!title&&!replay&&!lift&&!p.riseLeft&&p.reviving==null;aimRing.position.set(pose.x,pose.y+.065,pose.z)
  const aiming=!title&&!replay&&p.gun&&p.reviving==null&&!p.riseLeft&&!p.roll&&!p.work&&!g.holding&&p.hp>0
  lock.visible=false
  for(const line of guides){
   const center=line===aimLine
   line.visible=aiming&&(center||p.weapon==='shotgun')
   if(!line.visible)continue
   const dir=p.a+(line.userData.angle||0)
   const len=g.attackLimit(dir,2.6+u.beam.value*1.7)
   line.material.color.setHex(g.squad&&g.risk(dir)?0xff3049:p.onTarget?0x8dffce:0xffbe77)
   line.material.opacity=(p.focusId?.84:.49)*(center?1:.58)
   line.position.set(pose.x+len*.5*Math.sin(dir),pose.y+.097,pose.z+len*.5*Math.cos(dir))
   line.rotation.y=dir;line.scale.y=len
  }
  ground.constant=-p.y
  aimRing.material.color.setHex(p.counter>0?0x7cffda:g.squad?teamColors[p.slot]:0xffdf81)
  warm.visible=!title&&!replay&&g.fire>0
  drawGates(g,p,title||ending||blackout||!!replay)
  const seen=new Set()
  if(!title&&g.squad)for(const q of g.squad){
   if(q.slot===p.slot)continue
   const o=track(q,'mate'),{actor,bar,health,pose:body}=o.userData
   bar.visible=!replay
   seen.add(q.slot)
   if(ZGame.dist(q,p)>32||blackout&&!g.sight(q)||replay&&replayDepth(q)<camera.near+.72){o.visible=false;body.a=null;continue}
   sampleCamper(body,q,alpha,dt,body.a==null)
   if(q.holding)body.a=q.a
   o.position.set(body.x,body.y,body.z)
   actor.rotation.y=body.a;actor.position.y=q.vault?q.vault.lift*Math.sin(Math.PI*q.roll/.38):0
   if(!blackout&&!ending&&u.teamLamps.value[q.slot].z){
    // Compress the four seat indices around the current camera subject.
    const lamp=lanterns[q.slot<p.slot?q.slot:q.slot-1]
    lamp.position.set(body.x,body.y+1.22+actor.position.y,body.z)
    lamp.intensity=10.8+.42*Math.sin(t*11+q.slot)
   }
   animateCamper(actor,q,t,q.holding,q.hp?Math.sin(Math.PI*q.stumble/.65)*.83:1,g.squad,false,o)
   const lifting=q.riseLeft?1-curve(0,ZGame.RISE_SECONDS,q.riseLeft):1
   // Leave the upper arm and the syringe visible from the overhead camera.
   bar.position.y=actor.position.y+1.58+.46*lifting*(q.hp?1:0)
   bar.quaternion.copy(camera.quaternion)
   health.material.color.setHex(q.rescue?0x7affc6:teamColors[q.slot])
   health.scale.x=q.rescue||Math.max(0,q.hp/100);health.position.x=(health.scale.x-1)*.45
   // Reinforcement keeps the completed panel in g.traps. Animate the
   // builder above without adding a second partial fence over that panel.
   if(building(q.holding)&&!q.holding.reinforcing&&Number.isFinite(q.holding.x)){
    const job=q.holding,trap=track(job,'trap');seen.add(job)
    drawTrap(trap,job,p,g)
   }
  }
  if(home&&!title&&!g.practice){
   home.userData.syncBarriers(g.barriers,t)
   home.userData.syncObjects(g.breakables,t)
  }
  if(!title&&!replay)for(const rows of [g.barriers,g.breakables])for(const b of rows){
   if(!b.hp||b.hp===b.max||ZGame.dist(b,p)>=12||g.sight(b)<=.16)continue
   const bar=track(b,'wall'),hp=bar.userData.wall
   seen.add(b);bar.position.y=b.height+.32;bar.quaternion.copy(camera.quaternion)
   hp.scale.x=b.hp/b.max;hp.position.x=(hp.scale.x-1)*.67
   hp.material.color.setHex(b.flash?0xfff1c7:hp.scale.x<.4?0xff4725:0xffc468)
  }
  for(const e of g.enemies){
   // Keep feet audible and all area/charge tells live even when the
   // attacker is off screen. Retain existing rigs until despawn.
   if(mobile&&!title&&!ending&&!e.elite&&ZGame.dist(e,p)>10){
    pt.set(e.x,e.y+1,e.z).project(camera)
    if(Math.abs(pt.x)>1.22||Math.abs(pt.y)>1.22||pt.z>1){
     const cached=book.get(e)
     if(cached){cached.visible=false;seen.add(e)}
     continue
    }
   }
   const o=track(e,'actor');seen.add(e)
   if(o.userData.mark)o.userData.mark.update(e,ending||!!replay)
   // Cull an entire foreground infected before the near plane would
   // leave only its hands or head between the lens and the action.
   if(replay&&replayDepth(e)<camera.near+.84){o.visible=false;continue}
   // Nearby infected remain audible in the dark even beyond lamp range.
   const audible=!title&&!replay&&!e.dead&&ZGame.dist(e,p)<10
   if(!title&&e!==g.biter&&g.sight(e)<.02){o.visible=false;if(!audible)continue}
   const {actor,ring,fill,bar,health,scent,clock,charge}=o.userData
   const tracking=!title&&e.tracking&&!e.dead&&!e.stun&&!e.windup&&!e.swing
   actor.rotation.y=e.a;actor.position.y=-Math.max(0,e.dead-.87)*2.3
   const blind=!title&&!e.dead&&e.blind>0
   const blinded=blind?Math.min(e.blind*3,(ZGame.FLASH_SECONDS-e.blind)*6):0
   const winding=e.windup/(e.fireTarget?ZGame.FIRE_WIND:e.wind)
   const contact=actor.userData.animate({time:t,speed:e.speed,tracking,blinded,howl:e.howl,cast:e.cast,dash:e.dash,windup:winding,attack:ending?0:e.swing?1-e.swing/.36:e.windup?.17:0,hurting:Math.min(1,e.hurt*4),roll:0,dead:Math.min(1,e.dead*1.8),gun:false,work:false})
   if(contact&&audible)onFoot('shuffle',{x:e.x,z:e.z,kind:e.kind,foot:contact},p)
   if(!o.visible)continue
   if(e.id===p.focusId&&aimLine.visible&&!e.dead&&onScreen(e)){
    const a=Math.atan2(e.x-p.x,e.z-p.z)-p.a
    const size=(e.kind==='brute'?1.32:1.05)+Math.min(.57,Math.abs(Math.sin(a/2))*1.7)
    lock.position.set(e.x,e.y+(e.elite==='hound'?.77:e.kind==='brute'?1.33:1.07),e.z)
    lock.scale.setScalar(size)
    lock.material.color.setHex(p.onTarget?0x86ffd1:0xffca68)
    lock.material.opacity=p.onTarget?1:.78
    lock.visible=true
   }
   ring.visible=fill.visible=!replay&&e.windup>0&&!e.wallTarget
   fill.scale.setScalar(1-winding)
   if(charge){
    clock.visible=charge.visible=!replay&&!e.dead&&!blind&&e.howl>0
    if(charge.visible){
     const progress=Math.max(0,1-e.howl/ZGame.HOWL_SECONDS)
     charge.geometry.setDrawRange(0,6*Math.ceil(progress*48))
     clock.material.opacity=quietMotion.matches?.46:.45+.15*Math.sin(t*8)
    }
   }
   bar.visible=!title&&!replay&&!e.dead&&(blind||e.hp<e.max||e.kind==='brute'||!!e.elite)
   scent.visible=!replay&&tracking
   if(tracking)scent.position.y=bar.position.y+(bar.visible?.45:0)+Math.sin(t*4)*.042
   if(bar.visible){
    bar.quaternion.copy(camera.quaternion)
    health.material.color.setHex(blind?0x81ecff:eliteColors[e.elite]||(e.howler?0xffc652:0xff7045))
    health.scale.x=blind?e.blind/ZGame.FLASH_SECONDS:e.hp/e.max
    health.position.x=(health.scale.x-1)*.465
   }
  }
  if(!title)for(const i of [...g.items,...g.traps,...(Number.isFinite(g.crafting?.x)&&!g.crafting.reinforcing?[g.crafting]:[])]){
   const d=ZGame.dist(i,p)
   if(d>24)continue
   const trap=i.kind==='stake'||i.kind==='barricade'||building(i)
   const o=track(i,trap?'trap':'prop');seen.add(i)
   if(trap)drawTrap(o,i,p,g)
   const pin=o.userData.pin
   if(pin){pin.visible=!replay&&d>.83&&d<(i.kind==='cache'?15:9)&&g.sight(i)>.14
    pin.position.y=(i.kind==='cache'?1.45:1.05)+Math.sin(t*2+i.id)*.085
    pin.scale.setScalar((portrait?.91:.69)*(i===g.near?1.21:1))
   }
  }
  for(const [item,o] of book)if(!seen.has(item)){
   if(item.kind&&g.items.includes(item)){o.visible=false;continue}
   release(item,o)
  }
  shake=Math.max(0,shake-dt*.9);flash.intensity=Math.max(0,flash.intensity-dt*145)
  if(flare){
   flare=Math.max(0,flare-dt)
   flash.intensity=56*(flare/.42)**2
   if(!flare){flash.color.setHex(0xffb33c);flash.distance=4}
  }
  for(let j=effects.length-1;j>=0;j--){
   const e=effects[j];e.time-=dt;e.m.material.opacity=Math.max(0,e.time/e.life)
   if(e.burst)e.m.scale.setScalar(.6+1-e.time/e.life)
   if(e.wave)e.m.scale.setScalar(1-.94*(e.time/e.life)**3)
   if(e.animate&&e.time>0)e.animate(1-e.time/e.life)
   if(e.time<=0){e.m.removeFromParent();e.m.material.dispose();e.m.geometry.dispose();effects.splice(j,1)}
  }
  blood.update(dt,g.t)
  if(ending)finalShot(g,loss)
  render.render(scene,camera)
  if(!title){
   meterAnchors.player.set(pose.x,avatar.position.y+1.99,pose.z).project(camera)
   meterAnchors.fire.set(g.fireplace.x,1.79,g.fireplace.z).project(camera)
  }
 }
 let dawn
 function celebrate(seconds){
  if(!dawn)dawn=createDawn(T,render)
  dawn(seconds,camera.aspect)
 }
 return {draw,heading,onScreen,mateAnchor,pointAt,fx,celebrate,terrain,meterAnchors,obstacles:land.obstacles,ready:Promise.all(pending)}
}
