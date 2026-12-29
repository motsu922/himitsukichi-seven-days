// A rock shelf and plunge pool in the local coordinates of the active camp.
function Waterfall(w,x,y,z,map){
 const T=THREE,{abs,sin,cos,min,max,sqrt,PI,floor}=Math,tau=2*PI
 const root=new T.Group(),owned=new Set(),snow=map===2
 root.name='Waterfall';root.position.set(x,y,z);w.scene.add(root)
 const ground=(a,b)=>w.ground(x+a,z+b)-y
 const lip=max(7.1,ground(0,-5)+4.1),crest=.07,landing=2.12
 let seed=25139+map*3301
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
 function keep(resource){owned.add(resource);return resource}
 function shape(pos,indices,colors,uv){
  const g=keep(new T.BufferGeometry())
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  if(indices)g.setIndex(indices)
  if(colors)g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  return g
 }
 function add(name,g,m){
  const mesh=new T.Mesh(g,m)
  mesh.name=name;root.add(mesh)
  return mesh
 }
 const pos=[],colors=[],tint=new T.Color()
 function triangle(a,b,c,color,f){
  tint.set(color).multiplyScalar(f)
  pos.push(...a,...b,...c)
  for(let i=0;i<3;i++)colors.push(tint.r,tint.g,tint.b)
 }
 // Offset bands, sloping capstones and broken corners across the cliff.
 // Bury the bottom ring of every outcrop on the downhill side.
 const palette=map===3?[0x765641,0x8a6755,0x66534a]:[0x625d54,0x756e64,0x595a58,0x767675,0x585451]
 function rock(a,b,base,top,rx,rz,moss=false){
  const color=palette[floor(rand()*palette.length)],count=7+floor(rand()*3)
  const rim=[],fall=(rand()-.5)*.32,skew=(rand()-.5)*.45,offset=rand()
  for(let i=0;i<count;i++){
   const t=(i+.12*rand())*tau/count+offset
   rim.push([rx*cos(t)*(.85+.23*rand()),rz*sin(t)*(.86+.19*rand())])
  }
  let last
  for(const [level,spread] of [[0,.87],[.28,1.04],[.84,.98],[1,.74]]){
   const ring=rim.map(([u,v])=>{
    const px=a+u*spread+skew*rx*level,pz=b+v*spread
    const high=top+(fall*u+.08*v+(.5-rand())*rx*.14)
    const h=level?base+(high-base)*level:min(base,ground(px,pz)-.24)
    return [px,h,pz]
   })
   if(last)for(let i=0;i<count;i++){
    const j=(i+1)%count,f=(.7+.36*rand())*(level===.28?.58:level===1?1.16:1)
    triangle(last[i],ring[i],ring[j],color,f)
    triangle(last[i],ring[j],last[j],color,f*.96)
   }
   last=ring
  }
  const cap=moss?(snow?0xd8e3e6:map===3?0x4a642e:0x67733e):color
  for(let i=0;i<count;i++)triangle([a+skew*rx,top+.04*rx,b],last[(i+1)%count],last[i],cap,1.05+.23*rand())
 }
 rock(0,-2.53,-1.6,lip-.32,3.86,2.54)
 for(let i=-3;i<=3;i++){
  const a=i*.83
  rock(a,-.92,-1.2,lip-.28-.27*rand(),.85,.89)
  rock(a,-3.63,-.4,lip-.29,1.02,1.69)
 }
 for(const side of [-1,1]){
  for(let i=0;i<9;i++){
   const d=2.24+i*.34,a=side*d,b=-3.7+.69*(i%5)
   rock(a,b,ground(a,b)-1,lip+1.3+rand()*1.6-(d-2.5)**2*.58,.88+rand()*.68,1.32+rand()*.43,true)
  }
  for(let i=0;i<13;i++){
   const a=side*(2.3+rand()*3.12),b=-.7+rand()*1.31
   rock(a,b,ground(a,b)-.79,ground(a,b)+.65+rand()**2*4,.55+rand()*.64,.54+rand()*.64,rand()<.59)
  }
 }
 // Pool margin of mossy rocks, with an opening where the water runs off.
 for(let i=0;i<81;i++){
  const t=tau*rand(),r=.13+.68*rand()**3
  const a=(4.28+rand()*.72)*cos(t),b=3.03+(2.57+.63*rand())*sin(t)
  if(b>5&&abs(a)<1.38||b<1.35&&abs(a)<2.4)continue
  const h=ground(a,b)
  rock(a,b,h-.66*r,h+r*(.47+.53*rand()),r,r*(.66+.37*rand()),r>.52&&rand()<.5)
 }
 // The feeder stream emerges from a cleft behind the shelf. Carry the
 // rim up to the water so there is no gap when seen from the side.
 for(const side of [-1,1]){
  rock(side*1.12,-4.86,-.65,lip+.86+.46*rand(),1.89,.76,true)
  for(let j=0;j<3;j++)rock(side*(.28+j*.54),-.66,.12,lip-.046,.61,.85)
 }
 const cliff=shape(pos,null,colors)
 cliff.computeVertexNormals()
 cliff.setAttribute('surfaceKind',new T.BufferAttribute(new Float32Array(pos.length/3).fill(2),1))
 const rockMat=w.geo?.ground?.material||keep(new T.MeshStandardMaterial({vertexColors:true,roughness:.89,side:T.DoubleSide}))
 const ledges=add('Falls cliff',cliff,rockMat)
 ledges.castShadow=ledges.receiveShadow=true

 const pixels=new Uint8Array(128*128*4)
 for(let i=0;i<pixels.length;i++)pixels[i]=rand()*256
 const noise=keep(new T.DataTexture(pixels,128,128))
 noise.wrapS=noise.wrapT=T.RepeatWrapping;noise.minFilter=noise.magFilter=T.LinearFilter;noise.needsUpdate=true
 const clock={value:0},light={value:new T.Color(1,1,1)},direct=new T.Color(),waterTint=new T.Color(map===3?0x386a63:0x337f86)
 const uniforms=()=>({...T.UniformsUtils.clone(T.UniformsLib.fog),clock,lightTint:light,noiseMap:{value:noise},waterTint:{value:waterTint}})
 const waterVertex=`varying vec2 flow;
  varying vec3 point;
  uniform float clock;
  #include <fog_pars_vertex>
  void main(){
   flow=uv;
   vec3 p=position;
   #ifdef PLUNGE
    p.y+=.018*sin(13.*p.z+clock*3.7)*cos(7.*p.x-clock*2.4);
   #else
    p.z+=.035*sin(31.*uv.x+9.*uv.y-clock*6.)+.027*cos(49.*uv.x+clock*2.9);
   #endif
   point=p;
   vec4 mvPosition=modelViewMatrix*vec4(p,1.);
   gl_Position=projectionMatrix*mvPosition;
   #include <fog_vertex>
  }`
 const waterFragment=`uniform float clock;
  uniform vec3 lightTint,waterTint;
  uniform sampler2D noiseMap;
  varying vec2 flow;
  varying vec3 point;
  #include <fog_pars_fragment>
  void main(){
   vec3 white=vec3(.87,.97,1.);
   #ifdef PLUNGE
    vec2 p=point.xz;
    vec2 ripple=texture2D(noiseMap,p*.078+vec2(.03,-.069)*clock).rg-.5;
    float n=texture2D(noiseMap,p*.127+.045*ripple+vec2(-.019,.013)*clock).b;
    float dist=length(vec2(max(abs(p.x)-1.36,0.),p.y-2.12)+ripple*.38);
    float wake=.5+.5*cos(dist*17.+3.*n-clock*4.5);
    float foam=(1.-smoothstep(.36,1.8,dist))*(.58+.33*n+.19*wake);
    foam+=.59*smoothstep(.77,1.,n)*wake+.28*smoothstep(.83,1.,flow.x)*n;
    vec3 pool=mix(waterTint*.74,vec3(.16,.39,.43),.29+.28*n+.21*wake);
    pool+=vec3(.33,.5,.52)*smoothstep(.74,1.,n)*wake;
    gl_FragColor=vec4(mix(pool,white,clamp(foam,0.,1.))*lightTint,1.);
   #else
    // flow.y measures flight time, so flecks accelerate as the sheet falls.
    float t=flow.y-clock;
    float breakup=smoothstep(.04,1.16,flow.y);
    vec2 p=vec2(point.x*.108,t*.049);
    float wash=texture2D(noiseMap,p*vec2(.38,1.26)).r;
    p.x+=.008*wash+.005*sin(t*17.+point.x*8.);
    float lines=texture2D(noiseMap,p).g;
    float fizz=texture2D(noiseMap,p*vec2(2.7,2.)).b;
    float edge=smoothstep(.0,.047,min(flow.x,1.-flow.x));
    float brightness=.24+.42*lines+.24*fizz+.21*wash+.16*breakup;
    vec3 curtain=mix(vec3(.088,.33,.41),white,smoothstep(.17,1.05,brightness));
    float alpha=edge*clamp(.68+.49*lines-.41*breakup*(1.-wash),.16,1.);
    gl_FragColor=vec4(curtain*lightTint,alpha);
   #endif
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   #include <fog_fragment>
  }`
 function water(name,positions,uv,indices,pool){
  const mat=keep(new T.ShaderMaterial({uniforms:uniforms(),defines:pool?{PLUNGE:1}:{},fog:true,side:T.DoubleSide,
   transparent:!pool,depthWrite:pool,vertexShader:waterVertex,fragmentShader:waterFragment}))
  mat.forceSinglePass=true
  const mesh=add(name,shape(positions,indices,null,uv),mat)
  if(!pool)mesh.renderOrder=2
 }
 function connect(indices,i,width){
  indices.push(i-width-1,i-width,i,i-width-1,i,i-1)
 }
 // Shallow water hugs the surveyed slope, with the last ring tucked
 // beneath the ground so a downward approach cannot see under the pool.
 const bed=[],poolUV=[],poolIndex=[],sectors=72
 for(let j=0;j<=19;j++)for(let i=0;i<=sectors;i++){
  const r=j/19,t=tau*i/sectors,k=r*(1+.047*sin(5*t)+.035*cos(9*t))
  const a=4.66*k*cos(t),b=3.16+3.07*k*sin(t)
  const level=ground(a,b)+.138-.036*r-(j===19?.19:0)
  bed.push(a,level,b);poolUV.push(r,t)
  if(j&&i)connect(poolIndex,bed.length/3-1,sectors+1)
 }
 water('Plunge pool',bed,poolUV,poolIndex,true)
 const sheet=[],st=[],indices=[]
 function curtain(center,width,speed,distance,thickness){
  const cols=max(3,Math.ceil(width*12))
  for(let j=-8;j<=28;j++)for(let i=0;i<=cols;i++){
   const f=i/cols,u=j/28,v=max(0,u)
   const a=center+(f-.5)*width*(1+.12*v)+.035*sin(f*13+u*4)+.15*center*v*v
   const to=ground(a,distance)
   const arc=sqrt(2*(lip-to)/9.81)
   const b=j<0?crest+j*.59:crest+v*(distance-crest)
   const height=j<0?lip-.048*j:lip-(lip-to)*v*v
   sheet.push(a,height+.044*sin(19*a),b+thickness+.067*sin(a*7))
   st.push(f,j<0?j*.59/speed:v*arc)
   if(j>-8&&i)connect(indices,sheet.length/3-1,cols+1)
  }
 }
 curtain(-.72,1.82,1.75,landing,-.02)
 curtain(1.04,1.37,1.62,landing-.24,-.13)
 for(let i=0;i<11;i++)curtain(-1.82+i*.35,.12+rand()*.32,1.86,landing+.48*rand(),.21*rand())
 water('Falling water',sheet,st,indices,false)
 // Ballistic droplets travel faster than the fine mist that hangs over
 // the basin. Both use a single set of seeds and one GPU point batch.
 const source=[],params=[]
 for(let i=0;i<620;i++){
  const a=(rand()-.5)*3.73,b=landing+(rand()-.5)*.74
  source.push(a,ground(a,b)+.21,b);params.push(rand(),rand(),rand(),i<91?1:0)
 }
 const sprayGeometry=shape(source)
 sprayGeometry.setAttribute('seed',new T.Float32BufferAttribute(params,4))
 const sprayMaterial=keep(new T.ShaderMaterial({
  uniforms:uniforms(),fog:true,transparent:true,depthWrite:false,
  vertexShader:`attribute vec4 seed;
   uniform float clock;
   varying vec2 opacity;
   #include <fog_pars_vertex>
   void main(){
    float mist=seed.w;
    float life=mix(.48+seed.z*.43,1.26+seed.z,mist);
    float phase=fract(seed.x+clock/life);
    float t=life*phase;
    vec3 p=position;
    p.xz+=vec2(cos(seed.y*6.28),.34+sin(seed.y*6.28))*t*(1.+.9*seed.x);
    p.y+=mix(4.905*t*(life-t),t*(.69+seed.y*.39),mist);
    vec4 mvPosition=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*mvPosition;
    float size=mix(.013+.025*seed.y,.68+phase*1.14,mist);
    gl_PointSize=clamp(370.*projectionMatrix[1][1]*size/max(.2,-mvPosition.z),1.,148.);
    opacity=vec2(sin(phase*3.14159)*mix(.78,.129,mist),mist);
    #include <fog_vertex>
   }`,
  fragmentShader:`varying vec2 opacity;
   uniform vec3 lightTint;
   #include <fog_pars_fragment>
   void main(){
    vec2 p=gl_PointCoord*2.-1.;
    float a=max(0.,1.-dot(p,p));
    gl_FragColor=vec4(vec3(.87,.96,1.)*lightTint,opacity.x*mix(a,a*a,opacity.y));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
   }`
 }))
 const spray=new T.Points(sprayGeometry,sprayMaterial)
 spray.name='Falls mist';spray.renderOrder=3;spray.frustumCulled=false;root.add(spray)
 function frame(t){
  clock.value=t
  if(w.sky&&w.sun){
   light.value.copy(w.sky.color).multiplyScalar(.36*w.sky.intensity)
   light.value.add(direct.copy(w.sun.color).multiplyScalar(.22*w.sun.intensity))
  }
 }
 function dispose(){
  root.removeFromParent()
  for(const resource of owned)resource.dispose()
  owned.clear()
 }
 return {root,frame,dispose}
}
