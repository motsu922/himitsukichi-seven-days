// Quiet, short-lived visitors to the camp. Each event uses a single dynamic
// mesh and its own clock, independent of action turns and terrain generation.
function Wonders(w){
 const T=THREE,{PI,min,max,abs,hypot,sin,cos}=Math,tau=2*PI
 const V=(...a)=>new T.Vector3(...a)
 const random=(a=0,b=1)=>a+(b-a)*Math.random(),choose=list=>list[Math.floor(random()*list.length)]
 const clamp=t=>max(0,min(1,t)),ease=t=>clamp(t)**2*(3-2*clamp(t))
 const span={birds:6,butterflies:11,leaves:8,petals:10,fireflies:13,shootingStar:4.4,mist:12,snow:8}
 // The two tropical parrots have tapered tails and hooked bills. The jay
 // glides between wingbeats, the smaller Japanese tits fly in quick bounds.
 const flocks=[
  {species:'japaneseTit',count:5,scale:.42,beat:47,tail:.22,back:'#879556',wing:'#647586',breast:'#f7f2dc',cap:'#1f2631',cheek:'#fcfaf0',bill:'#272b33'},
  {species:'rainbowLorikeet',count:7,scale:.69,beat:38,tail:.31,back:'#35a040',wing:'#138344',breast:'#ff9226',cap:'#2749ab',cheek:'#344fc6',bill:'#fd5027'},
  {species:'siberianJay',count:3,scale:.73,beat:26,tail:.26,back:'#918174',wing:'#c96935',breast:'#c9b6a1',cap:'#4d392e',cheek:'#bda592',bill:'#312820'},
  {species:'blueYellowMacaw',count:2,scale:1.48,beat:18,tail:.42,back:'#1583b6',wing:'#1377c2',breast:'#ffc13b',cap:'#269773',cheek:'#fff4d9',bill:'#282c35'}
 ]
 const colors=new Map()
 function tint(c){
  if(!colors.has(c))colors.set(c,new T.Color(c))
  return colors.get(c)
 }
 let event=null,next=null,hidden=null,previous=''
 function clear(){
  if(!event)return
  const {mesh}=event
  mesh.removeFromParent();mesh.geometry.dispose();mesh.material.map?.dispose();mesh.material.dispose()
  event=null
 }
 function reset(){
  clear();next=hidden=null;previous=''
 }
 function roll(s){
  const sky=Game.weather(s),snow=s.map===2,season=Game.season(s)
  const night=s.turn%4===3,dusk=s.turn%4===2,japan=s.map===0
  const fireflies=japan&&season===1&&sky.temp>=16&&s.site&&Field.shore(0,s.site.x,s.site.z)<52
  const skyHigh=w.cam.getWorldDirection(V()).y>-.2
  const wind=snow?'snow':season===0&&japan?'petals':'leaves'
  let names
  if(sky.rain)names=snow?['mist','snow']:['mist','mist',wind]
  else if(sky.wind>8)names=[wind,'mist']
  else if(night){
   names=snow?['snow','mist']:fireflies?['fireflies','fireflies','mist']:['mist','leaves']
   if(skyHigh&&!sky.w)names.push('shootingStar','shootingStar')
  }else{
   names=['birds',wind]
   if(!dusk&&!snow&&sky.temp>=13&&(!japan||season<3))names.push('butterflies')
   if(dusk&&fireflies)names.push('fireflies')
   if(japan&&season===0)names.push('leaves')
   if(sky.w===1||s.turn%4===0)names.push('mist')
  }
  const choices=names.filter(k=>k!==previous)
  return choose(choices.length?choices:names)
 }
 // A procedural sprite with a feathered edge for fog and a compact luminous
 // centre for fireflies. It remains a depth-tested object in the scene.
 function texture(glow){
  const n=64,data=new Uint8Array(n*n*4)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const x=((i+.5)/n-.5)*2,y=((j+.5)/n-.5)*2,r=x*x+y*y,a=(j*n+i)*4
   const fog=max(0,1-r)**2*(.77+.13*cos(11*x+7*y)+.1*sin(18*y-3*x))
   const light=Math.exp(-r*175)+.38*Math.exp(-r*10)+.095*max(0,1-r)**2
   data[a]=data[a+1]=data[a+2]=255;data[a+3]=255*clamp(glow?light:fog)
  }
  const map=new T.DataTexture(data,n,n)
  map.minFilter=map.magFilter=T.LinearFilter;map.needsUpdate=true
  return map
 }
 function start(s,t,name){
  const coast=s.map===1,amazon=s.map===3,glow=name==='fireflies',mist=name==='mist',star=name==='shootingStar'
  const flock=flocks[s.map]
  const camera=w.cam,direction=camera.getWorldDirection(V()),right=V(-direction.z,0,direction.x).normalize()
  const up=right.clone().cross(direction).normalize(),front=V(direction.x,0,direction.z).normalize()
  const center=V(0,1.32,.43),range=center.distanceTo(camera.position)
  const half=Math.tan(camera.fov*PI/360),height=half*range,width=height*camera.aspect
  const base=center.clone().addScaledVector(front,-min(2.5,range*.14))
  const spread=min(10,max(1.4,width*.8)),lane=min(3.3,spread*.84)
  const facing=random()<.5?1:-1,season=Game.season(s)
  // Fix the paths in world space at the start, so orbiting the camera reveals
  // other sides of a flock rather than dragging it across the scene.
  const xAt=(x,z)=>base.x+right.x*x+front.x*z,zAt=(x,z)=>base.z+right.z*x+front.z*z
  const obstacles=[]
  for(const g of Object.values(w.roots())){
   if(!g.visible)continue
   g.updateWorldMatrix(true,true)
   g.traverseVisible(m=>{
    if(!m.isMesh)return
    const box=m.geometry.boundingBox
    if(!box)m.geometry.computeBoundingBox()
    const b=m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld)
    if(b.max.y>.32)obstacles.push(b.expandByScalar(.22))
   })
  }
  const actor=w.actor.root.position
  function top(x,z){
   let y=w.ground(x,z)
   if(Layout.onRock(s.site,x,z))y=max(y,2.15+s.site.rise/2)
   if(hypot(x-actor.x,z-actor.z)<.51)y=max(y,actor.y+1.9)
   for(const b of obstacles)if(x>b.min.x&&x<b.max.x&&z>b.min.z&&z<b.max.z)y=max(y,b.max.y)
   return y
  }
  // Keep insects and fog away from shelters, walls and the camper's head.
  function meadow(){
   let best=null,score=Infinity
   for(let j=0;j<12;j++){
    const radius=mist?spread*.83:lane
    const x=random(-radius,radius),z=mist?random(-1.65,2.25):random(-1.25,1.5),a=xAt(x,z),b=zAt(x,z)
    const floor=top(a,b),error=abs(floor)+max(0,1.6-hypot(a-actor.x,b-actor.z))
    if(error<score){score=error;best={x,z,floor}}
    if(error<(mist?.95:.43))break
   }
   return best
  }
  const count={birds:flock.count,butterflies:5,leaves:22,petals:36,fireflies:20,shootingStar:2,mist:14,snow:45}[name]
  const wings=coast?['#087ed6','#7ddf59','#25a4fe','#26a6f9','#adf762']:amazon?['#1d69bd','#539fff','#209af2','#276fe1','#5aafff']:['#ffc639','#faf9df','#ed7a2b','#82c5f7','#fff093']
  const nodes=Array.from({length:count},(_,i)=>({
   ...((glow||mist||name==='butterflies')?meadow():{}),
   phase:random(0,tau),k:random(.76,1.25),f:random(),late:random(0,.25),
   color:tint(name==='leaves'?choose(s.map===0&&season===2?['#be4919','#c48023','#e6a43c']:['#8a9e47','#bebc55','#d5ad56']):
    name==='petals'?choose(['#fff9ed','#ffb2c4','#f7d6df']):name==='snow'?'#ebf8ff':
    name==='butterflies'?wings[i]:glow?'#d7ff6a':'#dde8ef')
  }))
  // Lift the whole flock over roofs instead of snapping individual birds up.
  let altitude=min(4.2,1.25+height*.46)
  if(name==='birds'){
   for(let x=-spread;x<spread;x+=.33)for(const z of [-.62,0,.62]){
    altitude=max(altitude,top(xAt(x,z),zAt(x,z))+.67)
   }
  }
  const geo=new T.BufferGeometry(),capacity=1400
  const attr=(key,n)=>{
   const buffer=new T.BufferAttribute(new Float32Array(capacity*n),n)
   buffer.setUsage(T.DynamicDrawUsage);geo.setAttribute(key,buffer);return buffer
  }
  const points=attr('position',3),colors=attr('color',4),uv=mist||glow?attr('uv',2):null
  const mat=new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,vertexColors:true,
   map:uv?texture(glow):null,blending:glow||star?T.AdditiveBlending:T.NormalBlending,fog:!star})
  mat.forceSinglePass=true
  const mesh=new T.Mesh(geo,mat)
  mesh.name='wonder-'+name;mesh.frustumCulled=false;w.scene.add(mesh)
  if(name==='birds')mesh.userData.species=flock.species
  let n=0
  const origin=V(),a=V(),b=V(),c=V()
  function vertex(x,y,z,color,alpha=1,u=0,v=0){
   points.setXYZ(n,origin.x+a.x*x+b.x*y+c.x*z,origin.y+a.y*x+b.y*y+c.y*z,origin.z+a.z*x+b.z*y+c.z*z)
   colors.setXYZW(n,color.r,color.g,color.b,alpha);if(uv)uv.setXY(n,u,v)
   n++
  }
  function triangle(A,B,C,tone,alpha=1){
   vertex(...A,tone,alpha);vertex(...B,tone,alpha);vertex(...C,tone,alpha)
  }
  function sprite(color,size,h,alpha){
   a.copy(right).multiplyScalar(size);b.copy(up).multiplyScalar(h);c.set(0,0,0)
   vertex(-1,-1,0,color,alpha);vertex(1,-1,0,color,alpha,1,0);vertex(1,1,0,color,alpha,1,1)
   vertex(-1,-1,0,color,alpha);vertex(1,1,0,color,alpha,1,1);vertex(-1,1,0,color,alpha,0,1)
  }
  function here(x,y,z,angle,size){
   origin.set(xAt(x,z),y,zAt(x,z));b.set(0,size,0)
   a.copy(right).multiplyScalar(cos(angle)).addScaledVector(front,sin(angle)).multiplyScalar(size)
   c.copy(front).multiplyScalar(cos(angle)).addScaledVector(right,-sin(angle)).multiplyScalar(size)
  }
  const black=tint('#202732'),white=tint('#fff9de')
  const back=tint(flock.back),wing=tint(flock.wing),breast=tint(flock.breast),cap=tint(flock.cap)
  const cheek=tint(flock.cheek),bill=tint(flock.bill),parrot=coast||amazon
  const tips=tint(amazon?'#11457e':coast?'#1b6646':'#485363')
  function bird(v,p,i,age){
   const x=facing*spread*((v-.5)*2.63+((count-1)/2-i)*.13)
   const z=.49*(i%2?1:-1)+.37*cos(p.phase+age*.82)
   const y=altitude+.22*sin(age*(s.map===0?5.1:1.9)+p.phase)+.135*(i%3)
   here(x,y,z,facing>0?.13:PI-.13,flock.scale*(.8+.2*p.k))
   const flap=sin(age*flock.beat*(.9+.1*p.k)+p.phase)*(parrot?.9:.58+.42*cos(age*4+p.phase))
   for(const j of [-1,1]){
    const joint=[.035,flap*.105,j*.163],tip=[-.11,.29*flap+.028,j*(.382-.06*flap**2)]
    const edge=[-.096,flap*.075,j*.167]
    triangle([-.12,.02,0],[.085,.04,0],joint,back)
    triangle([-.12,.02,0],edge,joint,wing)
    triangle(joint,edge,tip,tips)
    triangle([-.18,0,0],[.106,.069,0],[.095,0,.055*j],back)
    triangle([-.18,0,0],[.095,0,.055*j],[.11,-.056,0],breast)
    const rear=[-flock.tail,.026,parrot?0:.057*j]
    triangle([-.095,0,.044*j],rear,[-.095,.026,0],parrot?back:wing)
    triangle([-.095,0,.044*j],rear,[-flock.tail*.8,.018,parrot?.033*j:0],parrot?back:tips)
    triangle([.047,.055,0],[.127,.086,0],[.099,.032,.054*j],cap)
    triangle([.127,.086,0],[.157,.043,0],[.099,.032,.054*j],cap)
    triangle([.099,.032,.054*j],[.157,.043,0],[.108,-.023,0],cheek)
    triangle([.099,.032,.054*j],[.108,-.023,0],[.095,0,.055*j],cap)
    triangle([.139,.055,0],[.144,.021,.021*j],[.19,.023,0],bill)
    if(parrot)triangle([.144,.021,.021*j],[.19,.023,0],[.173,-.012,0],bill)
   }
  }
  function butterfly(p,age){
   const q=p.phase+age*1.18*p.k,x=p.x+.46*sin(q)+.19*cos(q*1.7),z=p.z+.42*cos(q)
   const y=p.floor+.94+.36*sin(q*.77)+.16*sin(q*3.6)
   here(x,y,z,-q,(amazon?.65:coast?.58:.38)*p.k)
   const flap=.61+.83*sin(age*21+p.phase),reach=.124*cos(flap),rise=.124*sin(flap)
   triangle([-.046,0,0],[.041,.011,0],[.036,-.009,0],black)
   for(const j of [-1,1]){
    const edge=[.075,rise,j*reach],rear=[-.081,.67*rise,.67*j*reach]
    triangle([0,0,0],edge,[-.01,.98*rise,j*reach],black)
    triangle([0,0,0],rear,[-.01,.98*rise,j*reach],black)
    triangle([.003,.002,0],[.062,.89*rise+.002,.89*j*reach],[-.009,.82*rise+.002,.84*j*reach],p.color)
    triangle([0,.002,0],[-.065,.57*rise+.002,.57*j*reach],[-.009,.86*rise+.002,.85*j*reach],p.color)
   }
  }
  function drift(p,v,age){
   const flake=name==='snow',petal=name==='petals'
   const f=clamp((v-p.late)/.73),q=p.phase+age*p.k*2.85
   const x=(p.f-.5)*spread*1.6+facing*(f-.5)*lane+.37*sin(q)
   const z=1.36*cos(p.phase)+.31*cos(q*.76)
   const floor=top(xAt(x,z),zAt(x,z))
   const y=1.5+min(3,height*.69)-f*4.8+.22*sin(q)
   if(y<floor||f<=0||f>=1)return
   const alpha=ease(f*7)*ease((1-f)*7)*ease((y-floor)*3)
   here(x,y,z,q,p.k*(flake?.032:petal?.066:.103))
   const tip=[1.14,.21*cos(q),0],tail=[-.95,0,0]
   for(const j of [-1,1]){
    const corner=[.11,.18+.54*j*sin(q),j*.59*cos(q)]
    triangle(tip,tail,corner,p.color,alpha)
   }
  }
  function draw(age){
   n=0
   const v=age/span[name]
   mat.opacity=ease(v*7)*ease((1-v)*7)
   for(let i=0;i<nodes.length;i++){
    const p=nodes[i],q=p.phase+age*p.k
    if(glow){
     const x=p.x+.43*sin(q),z=p.z+.38*cos(q*.83)
     here(x,p.floor+.88+.35*cos(q*.6)+.14*sin(q*1.75),z,0,1)
     const light=.16+.84*(.5+.5*sin(2.8*q))**2
     sprite(p.color,.221*p.k,.221*p.k,light)
    }else if(mist){
     here(p.x+facing*(v-.5)*lane,p.floor+.37+.15*sin(q*.5),p.z+.2*cos(q),0,1)
     sprite(p.color,3.1*p.k,.75*p.k,.121*(.83+.16*sin(q*.4)))
    }else if(star){
     const r=(age-.6-i*1.84)/.86
     if(r<0||r>1)continue
     const x=(r-.5)*1.38*camera.aspect,y=.88-.37*r-.14*i
     origin.copy(cameraPosition).addScaledVector(direction,44).addScaledVector(right,x*half*44).addScaledVector(up,y*half*44)
     a.copy(right).addScaledVector(up,-.26/camera.aspect);b.copy(up);c.set(0,0,0)
     const light=sin(PI*r)
     vertex(0,.042,0,white,light);vertex(-6.9*light,0,0,p.color,0);vertex(0,-.042,0,white,light)
    }else if(name==='birds')bird(v,p,i,age)
    else if(name==='butterflies')butterfly(p,age)
    else drift(p,v,age)
   }
   geo.setDrawRange(0,n);points.needsUpdate=colors.needsUpdate=true
   if(uv)uv.needsUpdate=true
  }
  const cameraPosition=camera.position.clone()
  event={name,mesh,draw,since:t,turn:s.turn,map:s.map};previous=name;next=t+random(25,55)
 }
 function frame(s,t,visible){
  if(!s){if(event||next!==null)reset();return ''}
  if(event&&(event.map!==s.map||event.turn!==s.turn))reset()
  if(!visible){
   if(hidden===null){hidden=t;clear()}
   return ''
  }
  if(hidden!==null){if(next!==null)next+=max(0,t-hidden);hidden=null}
  if(next===null)next=t+random(10,20)
  if(event&&t-event.since>=span[event.name])clear()
  if(!event&&t>=next)start(s,t,roll(s))
  if(!event)return ''
  event.draw(max(0,t-event.since))
  return event.name
 }
 return {frame,reset}
}
