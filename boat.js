// Local +Z points towards the stem. The rower's feet are 4 cm above the waterline.
function RiverBoat(w){
 const T=THREE,{rod,quad,box}=w,{sin,cos,PI,min,max,hypot}=Math
 const V=(...v)=>new T.Vector3(...v),clamp=x=>min(1,max(0,x))
 const ease=x=>{x=clamp(x);return x*x*(3-2*x)}
 const meshes=[],oars=[],grip=V()
 let craft,hull,foam,last,pace=0,phase=0
 const lockX=.603,lockY=.49,lockZ=.208,waveSteps=60
 function layer(){
  const mesh=w.flush('boat-'+craft.id+'-'+meshes.length)
  meshes.push(mesh);hull.add(mesh)
  return mesh
 }
 function build(){
  craft=new T.Group();hull=new T.Group();craft.add(hull);w.scene.add(craft)
  // Cross sections from the transom to the raised bow: length, half-beam, rail height.
  const ribs=[
   [-1.44,.326,.446],[-1.32,.402,.426],[-1.08,.502,.403],[-.79,.566,.388],
   [-.46,.594,.376],[-.16,.603,.374],[.208,.603,.383],[.51,.562,.399],
   [.77,.491,.424],[.98,.391,.456],[1.16,.271,.498],[1.32,.143,.549],[1.46,.014,.61]
  ]
  const width=[.48,.73,.872,.951,1],level=[-.145,.032,.144,.264,.38]
  const boards=['#523621','#785036','#ab6a3c','#98592e']
  const rail='#714023',rope='#d9b77d',peg='#4d3b29'
  const at=(i,s,l)=>[ribs[i][1]*width[l]*s,level[l]+(ribs[i][2]-.38)*(l/4)**2,ribs[i][0]]
  const rib=(a,b,r,c)=>rod(a,b,r,c,r,7)
  for(let i=1;i<ribs.length;i++){
   // Narrow floorboards close the well above the water mesh.
   const floor=(i,f)=>[ribs[i][1]*.778*f,.059,ribs[i][0]]
   quad(floor(i-1,-1),floor(i,-1),floor(i,1),floor(i-1,1),'#493020')
   for(let j=0;j<7;j++){
    const slat=(i,k)=>{const p=floor(i,(j+k)*2/7-1);p[1]+=.005;return p}
    quad(slat(i-1,.02),slat(i,.02),slat(i,.98),slat(i-1,.98),j%2?'#936039':'#9f6d46')
   }
   for(const s of [-1,1]){
    for(let l=0;l<4;l++){
     const a=at(i-1,s,l),b=at(i,s,l),c=at(i,s,l+1),d=at(i-1,s,l+1)
     quad(a,b,c,d,boards[l],.98+.046*sin(i*.4+l*5))
     if(l)rib(a,b,.009,'#522e1f')
     if(i%2===0&&i<12&&l)rib(at(i,s*.955,l),at(i,s*.955,l+1),.026,rail)
    }
    const a=at(i-1,s,4),b=at(i,s,4)
    rib(a,b,.041,rail)
    rib([a[0],a[1]+.026,a[2]],[b[0],b[1]+.026,b[2]],.022,'#cf9057')
    if(i%2===0&&i<12)rib([b[0],b[1]+.043,b[2]],[b[0],b[1]+.05,b[2]],.013,peg)
   }
   if(i>=10){
    const deck=(j,s)=>[ribs[j][1]*s,ribs[j][2]+.014,ribs[j][0]]
    quad(deck(i-1,-1),deck(i,-1),deck(i,1),deck(i-1,1),i%2?'#b97b4b':'#c08751')
    rib(deck(i-1,-1),deck(i-1,1),.009,rail)
   }
  }
  for(let l=0;l<4;l++)quad(at(0,-1,l),at(0,1,l),at(0,1,l+1),at(0,-1,l+1),boards[l])
  rib(at(0,-1,4),at(0,1,4),.039,rail)
  rib([0,0,1.455],[0,.665,1.46],.044,rail)
  // Slatted thwarts, treenails and the painter coiled on the aft seat.
  for(const [z,y,b] of [[-1.04,.37,.467],[-.224,.389,.565],[.769,.377,.434]]){
   for(const s of [-1,1]){
    box(s*b*.633,y/2+.03,z,.056,y-.081,.154,rail)
    box(s*b*.633,y-.044,z,.108,.045,.293,'#815637')
   }
   for(let j=-1;j<=1;j++){
    box(0,y,z+.097*j,b*2,.052,.093,j?'#bd824d':'#d3975e')
    for(const s of [-1,1]){
     const a=s*(b-.062)
     rib([a,y+.025,z+.097*j],[a,y+.029,z+.097*j],.012,peg)
    }
   }
  }
  const coil=t=>[.175+(.058+.0021*t)*cos(t),.412+.003*sin(t*2),-1.04+(.041+.0019*t)*sin(t)]
  for(let j=0;j<76;j++)rib(coil(.4*j),coil(.4*j+.4),.009,rope)
  rib(coil(30.4),[.29,.512,-1.424],.01,rope)
  for(const s of [-1,1]){
   // Two short horns keep the shaft centred on a lashed hardwood pin.
   for(const dir of [-1,1]){
    const a=lockX*s,b=lockZ+.063*dir
    rib([a,.355,b],[a,.54,b],.019,peg)
   }
   for(let j=-2;j<=2;j++){
    const z=lockZ+j*.022
    rib([s*(lockX-.047),.404,z],[s*(lockX+.046),.429,z+.012],.01,rope)
   }
  }
  layer()

  // One balanced ash oar, mirrored by rotation about each oarlock.
  rod([-.54,0,0],[1.098,0,0],.027,'#c7854b',.021,10)
  rod([-.551,0,0],[-.381,0,0],.032,'#845134')
  rod([-.096,0,0],[.115,0,0],.032,'#603922')
  for(let i=0;i<6;i++)rib([-.102+i*.019,0,0],[-.09+i*.019,0,0],.036,rope)
  // Bevel the broad blade down to thin edges and round its end.
  const blade=[[.786,.021,.023],[.926,.062,.018],[1.18,.097,.015],[1.287,.083,.012],[1.317,.051,.009]]
  const edge=(i,f)=>[blade[i][0],blade[i][1]*f,0]
  for(let i=1;i<blade.length;i++)for(const s of [-1,1]){
   const spine=j=>[blade[j][0],0,s*blade[j][2]]
   for(const j of [-1,1])quad(spine(i-1),edge(i-1,j),edge(i,j),spine(i),j===1?'#d29b59':'#bd8044')
  }
  const oar=layer()
  oars.push(oar,oar.clone());hull.add(oars[1])
  for(let i=0;i<2;i++)oars[i].position.set(i?lockX:-lockX,lockY,lockZ)
  // One dynamic surface for the bow wave, stern wake and disturbed water at both blades.
  const g=new T.BufferGeometry()
  const capacity=2*6*(3*waveSteps+2*16)
  for(const [name,n] of [['position',3],['color',4]]){
   g.setAttribute(name,new T.BufferAttribute(new Float32Array(capacity*n),n).setUsage(T.DynamicDrawUsage))
  }
  const m=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide})
  foam=new T.Mesh(g,m);foam.frustumCulled=false;craft.add(foam)
 }
 function wake(t,power,sweep,pitch){
  const {position,color}=foam.geometry.attributes
  let count=0
  function point(x,z,opacity){
   position.setXYZ(count,x,.018,z)
   color.setXYZW(count++,.67,.925,.94,opacity*power)
  }
  function strip(a,b,c,d){
   point(...a);point(...b);point(...c);point(...a);point(...c);point(...d)
  }
  for(const side of [-1,1]){
   const wave=(j,edge,trail)=>{
    const u=j/waveSteps,z=1.403-4.74*u
    const chop=.014*sin(u*41-t*7)+.009*sin(u*68-t*14+side)
    const width=.046+.452*(1-(1-min(1,u*3.1))**2)+.93*u*u
    const crest=.047+u*.093+.025*sin(t*9-u*71)
    const x=width+chop+crest*edge+trail*.18
    const a=(1-u)*(.62+.31*sin(t*6-u*37+side))*(trail?.47:1)*(edge===0?1:0)
    return [side*x,z,a]
   }
   for(let j=0;j<waveSteps;j++){
    const a=wave(j,0,0),b=wave(j+1,0,0)
    strip(wave(j,-.65,0),wave(j+1,-.65,0),b,a)
    strip(a,b,wave(j+1,1,0),wave(j,1,0))
    if(j>10&&sin(j*.91+side)>.08)strip(wave(j,0,1),wave(j+1,0,1),wave(j+1,.7,1),wave(j,.7,1))
   }
   const dip=clamp((sin(pitch)*1.31-lockY)/.13)
   if(!dip)continue
   const reach=min(1.32,lockY/max(.1,sin(pitch)))*cos(pitch)
   const bx=side*(lockX+reach*cos(sweep)),bz=lockZ+reach*sin(sweep)
   for(let n=0;n<2;n++){
    const f=(t*1.71+n*.5)%1
    const ring=(j,w)=>{
     const a=j*PI/8,r=.08+.31*f+w*.032
     return [bx+cos(a)*r,bz+sin(a)*r*.72-f*.22,dip*(1-f)*.86]
    }
    for(let j=0;j<16;j++)strip(ring(j,0),ring(j,1),ring(j+1,1),ring(j+1,0))
   }
  }
  position.needsUpdate=color.needsUpdate=true
  foam.geometry.setDrawRange(0,count)
 }
 function sail(x,y,z,angle,t,weight=1){
  if(weight<=0){
   if(craft)craft.visible=false
   last=null
   return {}
  }
  if(!craft)build()
  craft.visible=true;craft.position.set(x,y,z);craft.rotation.y=angle
  // Ease to feathered oars if the player stops paddling in free roam.
  const dt=last?t-last.t:0
  if(dt>0){
   const speed=hypot(x-last.x,z-last.z)/dt
   pace+=(clamp(speed/1.12)-pace)*(1-Math.exp(-dt*6))
   phase=(phase+dt*4.1*pace)%(2*PI)
  }
  last={x,z,t}
  const power=pace*weight,drive=ease((sin(phase)+.38)/.72)
  const sweep=.598*cos(phase)*power,pitch=.165+.411*drive*power
  hull.position.y=.007*sin(t*2.62)+.004*power*sin(phase)
  hull.rotation.x=.008*sin(t*2.3)+.006*power*cos(phase)
  hull.rotation.z=.014*sin(t*1.96)
  const pose={tool:'',
   bendDown:(.947-hull.position.y/.447)*weight,
   lean:(.126-.198*cos(phase)*power)*weight,focus:.09*weight
  }
  for(let i=0;i<2;i++){
   const oar=oars[i],side=i?1:-1
   oar.rotation.set(side*(1-drive*power)*1.28,i?-sweep:sweep-PI,-pitch,'YZX')
   // Apply both the oar swing and the hull's roll to the hand targets.
   grip.set(-.478,0,0).applyQuaternion(oar.quaternion).add(oar.position)
   grip.applyQuaternion(hull.quaternion).add(hull.position)
   pose[i?'leftHand':'rightHand']=[grip.x,grip.y-.04,grip.z,weight]
  }
  foam.visible=power>.03
  if(foam.visible)wake(t,power,sweep,pitch)
  return pose
 }
 function dispose(){
  if(!craft)return
  craft.removeFromParent()
  for(const mesh of meshes){mesh.geometry.dispose();delete w.geo[mesh.name]}
  foam.geometry.dispose();foam.material.dispose()
  meshes.length=oars.length=0
  craft=hull=foam=last=null;pace=phase=0
 }
 return {sail,dispose}
}
