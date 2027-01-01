// Adapt the original YAEI folding-tent primitive batches to a standalone Three scene.
function ZCamp(T,scene){
 const V=(...p)=>new T.Vector3(...p),col=c=>new T.Color(c)
 const mats=new Map(), geo={box:new T.BoxGeometry(),stone:new T.DodecahedronGeometry(1,0),ball:new T.SphereGeometry(1,10,7),pole:new T.CylinderGeometry(1,1,1,9),tip:new T.ConeGeometry(1,1,7)}
 const group=(parent,x=0,y=0,z=0)=>{const g=new T.Group();parent?.add(g);g.position.set(x,y,z);return g}
 function obj(g,kind,c,x,y,z,w,h,d){
  if(!mats.has(c))mats.set(c,typeof c==='object'?c:new T.MeshStandardMaterial({color:c,roughness:.82,flatShading:kind==='stone'}))
  const m=new T.Mesh(geo[kind],mats.get(c));g.add(m);m.position.set(x,y,z);m.scale.set(w,h,d);m.castShadow=true;m.receiveShadow=true;return m
 }
 function rod(g,a,b,r,c){
  const v=V(...b).sub(V(...a)),q=obj(g,'pole',c,...V(...a).addScaledVector(v,.5).toArray(),r,v.length(),r)
  q.quaternion.setFromUnitVectors(V(0,1,0),v.normalize());return q
 }
 function glowMap(){
  const c=document.createElement('canvas');c.width=c.height=128
  const b=c.getContext('2d'),r=b.createRadialGradient(64,64,0,64,64,64)
  for(const [x,a] of [[0,1],[.13,.72],[.34,.32],[.72,.058],[1,0]])r.addColorStop(x,'rgba(255,255,255,'+a+')')
  b.fillStyle=r;b.fillRect(0,0,128,128);return new T.CanvasTexture(c)
 }
 const halo=glowMap()
 function glow(g,x,y,z,d,c,a=.65){
  const s=new T.Sprite(new T.SpriteMaterial({map:halo,color:c,opacity:a,blending:T.AdditiveBlending,depthWrite:false}))
  g.add(s);s.position.set(x,y,z);s.scale.set(d,d,1);return s
 }
 const tent=group(scene)
 let pos=[],tint=[],kinds=[],stage=''
 function tri(a,b,c,hex){
  const rgb=col(hex),k=CampSurfaces.palette.get(hex)||10
  for(const p of [a,b,c]){pos.push(...p);tint.push(rgb.r,rgb.g,rgb.b);kinds.push(k)}
 }
 function quad(a,b,c,d,h){tri(a,b,c,h);tri(a,c,d,h)}
 function box(x,y,z,w,h,d,c){
  const p=Array.from({length:8},(_,i)=>[x+((i&1)-.5)*w,y+((i>>1&1)-.5)*h,z+((i>>2)-.5)*d])
  for(const f of [[4,5,7,6],[0,2,3,1],[0,4,6,2],[1,3,7,5],[2,6,7,3],[0,1,5,4]])quad(...f.map(i=>p[i]),c)
 }
 function tube(a,b,r,c,s=r,n=9){
  const u=V(...b).sub(V(...a)).normalize(),v=u.clone().cross(Math.abs(u.y)>.9?V(0,0,1):V(0,1,0)).normalize(),w=u.clone().cross(v)
  const pt=(p,t,i)=>V(...p).addScaledVector(v,t*Math.cos(i*2*Math.PI/n)).addScaledVector(w,t*Math.sin(i*2*Math.PI/n)).toArray()
  for(let i=0;i<n;i++)quad(pt(a,r,i),pt(a,r,i+1),pt(b,s,i+1),pt(b,s,i),c)
 }
 const basic=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide})
 function split(){
  const g=new T.BufferGeometry()
  for(const [name,data,n] of [['position',pos,3],['color',tint,3],['surfaceKind',kinds,1]])g.setAttribute(name,new T.Float32BufferAttribute(data,n))
  g.computeVertexNormals()
  const m=new T.Mesh(g,basic);m.castShadow=m.receiveShadow=true;tent.add(m)
  if(stage==='fly')FoldingTent.finish(m)
  pos=[];tint=[];kinds=[]
 }
 FoldingTent({tri,quad,box,rod:tube},false,name=>{stage=name;split()})
 const lampMat=new T.MeshBasicMaterial({color:0xffecaf})
 obj(tent,'pole',lampMat,.67,.821,1.246,.068,.22,.068);glow(tent,.67,.82,1.29,1.32,0xff962a,.62)
 const lantern=new T.PointLight(0xffaa48,4.1,4,1.55);tent.add(lantern);lantern.position.set(.65,.79,1.12)
 tent.rotation.y=-.28
 const pit=group(scene,ZGame.fire.x,.01,ZGame.fire.z)
 const coals=obj(pit,'pole','#2c1c18',0,.04,0,.63,.075,.63)
 for(let i=0;i<14;i++){
  const a=i*6.283/14
  obj(pit,'stone',['#68665d','#5d5852','#827968'][i%3],Math.sin(a)*.6,.11,Math.cos(a)*.6,.17,.15,.18).rotation.set(i*.28,a,.2)
 }
 for(let i=0;i<7;i++){
  const a=i*6.28/7
  rod(pit,[Math.cos(a)*.5,.11,Math.sin(a)*.5],[-Math.cos(a)*.15,.27+(i%3)*.065,-Math.sin(a)*.15],.082,i%2?'#583327':'#30231e')
 }
 const light=new T.PointLight(0xff8134,21,11,1.65);light.position.set(0,1.05,0);pit.add(light)
 const flames=group(pit)
 // A scrolling turbulent front over the actual logs, with a bright inner flame.
 const fireTime={value:0}
 const flameSheet=new T.Mesh(new T.PlaneGeometry(1.62,1.69),new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{clock:fireTime},
  vertexShader:`varying vec2 v;void main(){
   v=uv;
   vec4 origin=modelViewMatrix*vec4(0.,0.,0.,1.);
   origin.xy+=position.xy*length(modelMatrix[0].xyz);
   gl_Position=projectionMatrix*origin;
  }`,
  fragmentShader:`varying vec2 v;uniform float clock;
  float hash(vec2 p){return fract(sin(dot(p,vec2(131.1,207.7)))*43758.5453);}
  float noise(vec2 p){
   vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.-2.*f);
   return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
   mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);
  }
  void main(){
   float y=v.y,t=clock*2.4;
   vec2 q=vec2(v.x*6.,y*3.-t);
   float x=v.x-.5-(.05+.19*y)*(noise(q*.69)-.49)-.065*y;
   float n=noise(q)+.46*noise(q*2.5+t*.46)+.18*noise(q*5.1);
   float heat=1.09-y-abs(x)*2.15+(n-.87)*(.6+y*.3);
   heat-=smoothstep(.68,1.,y)*.68;
   float a=smoothstep(.025,.28,heat)*smoothstep(.01,.19,y);
   vec3 c=mix(vec3(1.,.18,.008),vec3(1.,.68,.054),smoothstep(.15,.55,heat));
   c=mix(c,vec3(1.,.99,.78),smoothstep(.46,.89,heat));
   gl_FragColor=vec4(c,a);
  }`
 }))
 flameSheet.position.y=.81;flames.add(flameSheet)
 const flameGlow=glow(flames,0,.69,0,4.7,0xff6e13,.47)
 glow(flames,0,.45,.12,1.7,0xffbf38,.94)
 const ash=new T.BufferGeometry(),points=new Float32Array(105)
 ash.setAttribute('position',new T.BufferAttribute(points,3))
 const sparks=new T.Points(ash,new T.PointsMaterial({size:.037,color:0xffbd66,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));flames.add(sparks)
 const prototypes={}
 function prop(kind){
  if(prototypes[kind])return prototypes[kind].clone()
  const g=group()
  const base=(x,y,z,w,h,d,c)=>obj(g,'box',c,x,y,z,w,h,d)
  if(kind==='log'){
   for(const [y,z] of [[.1,-.12],[.1,.12],[.288,0]]){
    rod(g,[-.39,y,z],[.39,y,z],.115,'#593720')
    for(const s of [-1,1])rod(g,[.388*s,y,z],[.4*s,y,z],.099,'#d79850')
   }
   for(const x of [-.21,.21])base(x,.2,0,.05,.4,.45,'#9e7b50')
  }else if(kind==='trap'){
   for(let i=0;i<7;i++){
    const x=Math.sin(i*2.4)*Math.sqrt(i)*.22,z=Math.cos(i*2.4)*Math.sqrt(i)*.22
    rod(g,[x,0,z],[x,.45,z],.078,'#8a5832')
    obj(g,'tip','#e6ba73',x,.56,z,.084,.25,.084)
   }
  }else if(kind==='food'){
   base(0,.095,0,.62,.19,.42,'#704326')
   for(let i=0;i<5;i++)obj(g,'ball',i%3?'#d95729':'#bdd340',.19*Math.cos(2.4*i),.2+.065*(i===4),.11*Math.sin(2.4*i),.11,.124,.11)
  }else if(kind==='kit'){
   base(0,.16,0,.46,.32,.31,'#bd3829')
   for(const a of [0,1])base(0,.325,0,a?.23:.07,.018,a?.07:.23,'#f7efcd')
  }else{
   const cache=kind==='cache'
   base(0,.23,0,.71,.46,.51,cache?'#a77a4a':'#52644b')
   base(0,.435,0,.75,.104,.55,cache?'#cb984e':'#6c815e')
   for(const x of [-.238,.238])base(x,.25,0,.07,.49,.564,'#303c36')
   for(const x of [-.09,0,.09])base(x,.5,0,.05,.02,.205,'#f6bf63')
   if(cache)g.scale.setScalar(1.6)
  }
  prototypes[kind]=g;return g.clone()
 }
 function animate(t,fuel,night,cutaway){
  for(const m of [basic,FoldingTent.fabric]){
   if(m.transparent!==cutaway){
    m.transparent=cutaway;m.opacity=cutaway?.27:1;m.needsUpdate=true
   }
  }
  const k=Math.min(1,fuel/14),s=.92+Math.sin(t*14)*.08+Math.sin(t*23)*.05
  light.intensity=26*s*k;flames.visible=k>0;flames.scale.setScalar(.35+.65*k)
  lantern.intensity=3.3+night*1.9
  flameGlow.material.opacity=.47*s
  fireTime.value=t
  for(let i=0;i<35;i++){
   const u=(i*.617+t*(.4+(i%7)*.062))%1
   points[i*3]=.22*Math.sin(i*27+u*4)+u*u*.63;points[i*3+1]=.44+u*(1.5+i%3*.36);points[i*3+2]=.22*Math.cos(i*17-u*4)
  }
  ash.attributes.position.needsUpdate=true
 }
 function setSite(plan){
  tent.position.set(plan?.tent.x??0,0,plan?.tent.z??0)
  tent.rotation.y=plan?.tent.a??-.28
  const fire=plan?.fire||ZGame.fire
  pit.position.set(fire.x,.01,fire.z)
 }
 return {animate,prop,glow,halo,setSite}
}
