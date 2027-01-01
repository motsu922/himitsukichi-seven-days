function World(canvas){
const nativeView=()=>document.documentElement.hasAttribute('data-native-viewport')||
 location.protocol==='yaei-local:'&&!!window.webkit?.messageHandlers?.yaei
const mobile=nativeView()||matchMedia('(pointer: coarse)').matches&&Math.min(innerWidth,innerHeight)<=760
// Heat and Low Power Mode temporarily restrict the renderer, never the
// saved quality preference or the rate of the simulation clock.
const thermalModes=[
 {fps:30,shadow:2048,shadowMs:100},
 {fps:24,pixels:1200000,shadow:1024,shadowMs:150},
 {fps:15,pixels:800000,shadow:768,shadowMs:250},
 {fps:12,pixels:450000,shadow:512,shadowMs:400}
]
let thermal=nativeView()&&Number.isInteger(window.yaeiThermal)?thermalModes[window.yaeiThermal]||thermalModes[0]:thermalModes[0]
// Launching a phone sideways should not select a different quality tier.
let ultra=!mobile&&innerWidth>=840
try{ultra=(localStorage.getItem('campQuality')|| (ultra?'ultra':'standard'))==='ultra'}catch{}
const T=THREE, V=(...p)=>new T.Vector3(...p), col=c=>new T.Color(c)
const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.shadowMap.autoUpdate=false
const scene=new T.Scene(),cam=new T.PerspectiveCamera(44,1,.08,140)
const sun=new T.DirectionalLight(0xffe5ac,2.3), sky=new T.HemisphereLight(0xfffdee,0xb0adcb,1.55)
sun.position.set(-6,11,5)
sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-11,right:11,top:11,bottom:-11,near:.1,far:36})
sun.shadow.mapSize.set(thermal.shadow,thermal.shadow);sun.shadow.normalBias=.023;sun.shadow.bias=-.00025
const fire=new T.PointLight(0xff7620,7,6), lamp=new T.PointLight(0xffa942,4,5)
fire.position.set(-1.45,.77,2.03);lamp.position.set(.2,1.52,.87)
scene.add(sun,sky,fire,lamp)
let seed=91
function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
const {sin,cos,PI,abs,min,max,pow}=Math,tau=2*PI,R=(a=1,b)=>b==null?rand()*a:a+rand()*(b-a),pick=arr=>arr[Math.floor(R(arr.length))]
let geo={},pos=[],colors=[]
const mat=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide,roughness:1})
// Needle clusters are hand drawn once and mapped onto branches at different angles.
const boughs=[],broadleaf=[],surfaceFaces=[]
function leaves(...args){broadleaf.push(pos.length/3);quad(...args)}
function barkFace(...args){const start=pos.length/3;quad(...args);surfaceFaces.push([start,pos.length/3,5])}
function trunk(...args){const start=pos.length/3;rod(...args);surfaceFaces.push([start,pos.length/3,5])}
function needles(...args){boughs.push(pos.length/3);quad(...args)}
function makeFir(){
 const cvs=document.createElement('canvas');cvs.width=cvs.height=512
 const ctx=cvs.getContext('2d')
 let n=104
 const random=()=>{n=(n*16807)%2147483647;return n/2147483647}
 function stroke(x,y,X,Y,w,tone){
  ctx.strokeStyle='rgb('+tone+','+tone+','+tone+')';ctx.lineWidth=w
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.stroke()
 }
 function stem(x,y,X,Y,size,level){
  stroke(x,y,X,Y,size,level===2?95:153)
  const dx=X-x,dy=Y-y,r=Math.hypot(dx,dy),a=Math.atan2(dy,dx)
  const count=level===2?34:level===1?18:12
  for(let i=0;i<count;i++){
   const f=(i+.5)/count,theta=a+(i%2?1:-1)*(.36+random()*.82)
   const u=x+f*dx,v=y+f*dy,l=(level===2?179:level===1?58:18)*(.76+random()*.51)*(1-f*.75)
   if(level)stem(u,v,u+Math.cos(theta)*l,v+Math.sin(theta)*l,size*.42,level-1)
   else stroke(u,v,u+Math.cos(theta)*l,v+Math.sin(theta)*l,2.8+random()*3,110+Math.floor(random()*144))
  }
 }
 stem(256,511,249,54,13,2)
 const tex=new T.CanvasTexture(cvs);tex.anisotropy=2;return tex
}
const lightFX=Scenery(T,renderer,scene,cam,sun,mobile)
const detailMaps={leaves:{value:ForestTrees.leafTexture(T)},fir:{value:makeFir()},shingle:{value:Riverbank.texture(T)}}
const textureDetail=()=>min(nativeView()?(ultra?8:4):(ultra?12:3),renderer.capabilities.getMaxAnisotropy())
const mapLoader=new T.TextureLoader()
for(const [key,path] of Object.entries({pineBark:'assets/bark_brown_01.jpg',granite:'assets/rock_face_03.jpg',forestBed:'assets/forest_ground_04.jpg',mossBed:'assets/aerial_grass_rock.jpg',planks:'assets/wood_table_001.jpg'})){
 // Use a soil-coloured texel while the photographic detail downloads.
 const texel=new T.DataTexture(new Uint8Array(key==='mossBed'?[110,132,80,255]:[152,127,92,255]),1,1)
 texel.needsUpdate=true
 const map=mapLoader.load(path,ready=>{
  if(nativeView())ready.anisotropy=textureDetail()
  detailMaps[key].value=ready;texel.dispose()
 })
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy())
 detailMaps[key]={value:texel}
}
const surfaceWeather=CampSurfaces.rain,breeze={value:new T.Vector2(0,0)}
mat.onBeforeCompile=shader=>{
 Object.assign(shader.uniforms,lightFX.u,detailMaps,{surfaceWeather,breeze})
 shader.vertexShader='uniform vec2 breeze;varying vec3 vPoint;varying vec2 needle;attribute float surfaceKind;varying float vKind;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvPoint=position;vKind=surfaceKind;needle=uv;if(surfaceKind>2.5&&surfaceKind<4.5){transformed.x+=breeze.y*uv.y*uv.y*(.45+sin(breeze.x*1.6+position.z*.46)+.35*sin(breeze.x*3.13+position.x));}')
 shader.fragmentShader=`uniform vec2 breeze;\n varying vec3 vPoint;
 varying float vKind;
 varying vec2 needle;
 uniform sampler2D fir,pineBark,granite,forestBed,mossBed,planks,shingle,leaves;
 uniform sampler2D reflection,grove;
 uniform vec2 groveCenter;
 uniform mat4 mirrorVP;
 uniform vec3 footL,footR,radiance,sunAxis,riverSky,cavern;
 uniform float reflecting;
 uniform float surfaceWeather;
 vec3 planar(sampler2D tex,vec3 p,vec3 face){
   vec3 w=pow(abs(face),vec3(5.0));w/=max(.00001,w.x+w.y+w.z);
   return texture2D(tex,p.zy).rgb*w.x+texture2D(tex,p.xz).rgb*w.y+texture2D(tex,p.xy).rgb*w.z;
 }
 `+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 vec3 face=normalize(cross(dFdx(vPoint),dFdy(vPoint)));
 vec3 base=diffuseColor.rgb;
 float mx=max(base.r,max(base.g,base.b));
 vec3 detail=vec3(.5);
 float roughBump=0.;
 bool cutWood=false;
 vec3 sheen=vec3(0.);
 float wetMix=0.;
 if(vKind<-.5){
   if(reflecting<-.5)discard;
   vec2 p=vPoint.xz;
   float t=breeze.x;
   vec3 eye=normalize(cameraPosition-vPoint);
   float depth=max(0.,-1.-vKind);
   p+=.19*vec2(sin(p.y*.74+p.x*.48+t*.31),cos(p.x*.61-p.y*.22+t*.55));
   vec2 flow=vec2(p.x+.34*sin(p.y*.55+t*.42),p.y-t*.43);
   vec2 wave=vec2(cos(5.9*flow.x+2.3*flow.y+1.6*t)+.55*sin(12.*p.x+6.3*p.y-2.5*t),
     sin(8.2*flow.y+1.8*p.x-1.2*t)+.55*cos(17.3*p.y+2.2*p.x+2.4*t));
   wave+=(texture2D(mossBed,flow*.39).rg-.32)*1.6;
   vec3 n=normalize(vec3(.049*wave.x,1.,.066*wave.y));
   vec3 ray=reflect(-eye,n);
   float fresnel=pow(1.-clamp(dot(n,eye),0.,1.),3.);
   vec3 reflected=riverSky*(.88-.38*max(0.,ray.y));
   if(reflecting>.5){
    vec4 at=mirrorVP*vec4(vPoint,1.);
    vec2 uv=at.xy/at.w*.5+.5+wave*vec2(.005,.012);
    vec2 border=min(uv,1.-uv);
    reflected=mix(reflected,texture2D(reflection,clamp(uv,.002,.998)).rgb,smoothstep(.002,.074,min(border.x,border.y)));
   }
   float glitter=pow(max(0.,dot(ray,sunAxis)),380.);
   float glitterWide=pow(max(0.,dot(ray,sunAxis)),14.);
   float shore=1.-smoothstep(.03,.79,depth);
   vec4 bed=texture2D(shingle,p*.70+.062*wave);
   vec3 water=base*vec3(.31,.51,.50)+vec3(.008,.024,.025);
   diffuseColor.rgb=mix(water,bed.rgb*vec3(.59,.70,.62),shore*.72);
   wetMix=.26+.65*fresnel+.07*(1.-shore);
   // Thin broken wavelets wash up over the pebbles. Reuse the surface
   // waves and mip-filtered pebble relief; foam is lit, never emissive.
   if(depth<.29){
    float swell=clamp(dot(wave,vec2(.019,.024)),-.063,.063);
    float crest=1.-smoothstep(.014,.086,abs(depth-.094-swell));
    float bubbles=smoothstep(.29,.77,bed.a+.22*wave.x-.12*wave.y);
    float foam=crest*smoothstep(.005,.04,depth)*(.10+.69*bubbles);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.81,.76),foam);
    wetMix*=1.-.85*foam;
   }
   sheen=reflected*wetMix+radiance*(glitter*2.7+.21*glitterWide);
 }else if(vKind>5.5){
   // Explicitly tagged wood, metal, cloth and painted surfaces bypass the
   // legacy tint guesses. Keep the grain under a thin coat of paint.
   if(abs(vKind-9.)<.5||abs(vKind-11.)<.5){
    detail=planar(planks,vPoint*vec3(.41,.7,.6),face);
    diffuseColor.rgb=base*mix(.26+detail*1.32,vec3(1.),vKind>10.5?.76:.0);
    roughBump=.0045;
   }
 }else if(vKind>4.5){
   vec3 trunk=vPoint*vec3(1.18,.58,1.18);
   trunk.xz+=trunk.y*vec2(.12,-.08);
   detail=planar(pineBark,trunk,face);
   // Cool the roots and keep the upper bark lighter under the canopy.
   float rise=clamp(vPoint.y*.67,0.,1.);
   diffuseColor.rgb=base*clamp(.26+detail*detail*3.16,.34,1.68)
    *mix(vec3(.69,.81,.79),vec3(1.05,1.03,1.),rise);
   roughBump=.031;
 }else if(vKind>2.5){
   vec4 branch=vKind>3.5?texture2D(leaves,needle):texture2D(fir,needle);
   if(branch.a<(vKind>3.5?.38:.33))discard;
   // The stem sits in shade. Let light pass through the finer leaf tips
   // using the existing spray's coverage rather than a second leaf pass.
   float tip=needle.y*(1.-.48*branch.a);
   diffuseColor.rgb*=(.54+.92*branch.r)*mix(vec3(.74,.86,.96),vec3(1.15,1.08,.88),tip);
   sheen=base*(.024+radiance*vec3(1.12,1.,.74)*(.075+.31*tip));
 }else if(vKind==1. && base.b<base.g*1.25){
   vec2 uv=vPoint.xz;
   // Cross the two textures at different angles and bend the UVs gently.
   // Their own grain breaks up the edge of the worn clearing.
   vec2 bend=vec2(sin(uv.x*.83+uv.y*.47),cos(uv.y*1.1-uv.x*.53));
   vec3 dirt=texture2D(forestBed,mat2(.267,.114,-.114,.267)*uv+.088*bend).rgb;
   vec3 grass=texture2D(mossBed,uv*.061-.023*bend).rgb;
   float variation=dot(bend,vec2(.58,.42))+2.6*(grass.g-.38)+1.2*(dirt.g-dirt.r);
   float mixGrass=smoothstep(1.48,4.55,length(uv)+variation);
   detail=mix(dirt,grass*.76+dirt*.26,mixGrass);
   if(base.b>.5)diffuseColor.rgb=base*(.64+.68*detail);
   else if(base.r>.63)diffuseColor.rgb=base*(.59+detail*1.17);
   else diffuseColor.rgb=mix(base*.48,detail*detail,.9)*mix(vec3(1.01,.99,.9),vec3(.78,1.15,.97),mixGrass);
   roughBump=.019;
 }else if(vKind==2.||mx<.68&&min(base.r,min(base.g,base.b))>mx*.56){
   vec3 stone=vPoint*.42;
   if(vKind==2.)stone+=vPoint.zxy*vec3(.11,-.07,.09);
   detail=planar(granite,stone,face);
   diffuseColor.rgb=base*(.32+detail*detail*3.45);
   if(vKind==2.){
    float exposed=clamp(face.y*.53+detail.g,.0,1.);
    diffuseColor.rgb*=mix(vec3(.69,.77,.85),vec3(1.04,1.03,.96),exposed);
   }
   roughBump=.027;
 }else if(base.r>base.g*1.55&&base.g>base.b*1.45&&base.r<.82){
   cutWood=true;
   if(base.r<.255){
    detail=planar(pineBark,vPoint*vec3(.78,.48,.78),face);
    diffuseColor.rgb=mix(base,detail*detail*.98,.74)*(.6+detail);
    roughBump=.018;
   }else{
    detail=planar(planks,vPoint*vec3(.41,.7,.6),face);
    diffuseColor.rgb=base*(.26+detail*1.32);
    roughBump=.0045;
   }
 }else if(base.g>base.r*1.2&&base.g>base.b*1.2){
   vec3 s=texture2D(mossBed,(vPoint.xz+vPoint.y*vec2(.63,.46))*.32).rgb;
   diffuseColor.rgb*=.5+s*1.15;
 }
 // Ground UVs carry the gravel cover and the wet margin of the bar.
 float damp=0.;
 if(vKind==1.&&needle.x>0.){
   vec2 uv=vPoint.xz;
   vec4 gravel=texture2D(shingle,uv*.69+vec2(.047*sin(uv.y*1.9),.062*cos(uv.x*1.6)));
   float bands=.91+.095*sin(uv.x*3.+1.6*cos(uv.y*1.3))+.072*cos(uv.y*2.3);
   damp=needle.y*needle.x;
   diffuseColor.rgb=mix(diffuseColor.rgb,gravel.rgb*bands*mix(vec3(1.04,1.,.94),vec3(.38,.39,.42),needle.y),needle.x);
   detail=mix(detail,vec3(gravel.a),needle.x);
   roughBump=mix(roughBump,.017,needle.x);
 }
 diffuseColor.rgb*=1.-surfaceWeather*.19;
 float detailHeight=dot(detail,vec3(.3,.55,.15))*roughBump;`).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 vec3 ddx=dFdx(-vViewPosition),ddy=dFdy(-vViewPosition);
 vec3 gx=cross(ddy,normal),gy=cross(normal,ddx);
 float area=dot(ddx,gx);
 vec3 bump=(gx*dFdx(detailHeight)+gy*dFdy(detailHeight))*sign(area);
 normal=normalize(normal-clamp(bump/max(1.e-6,abs(area)),vec3(-.39),vec3(.39)));`)
 CampSurfaces.camp(shader)
 shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
 if(vKind<-.5){
  outgoingLight=outgoingLight*(1.-wetMix)+sheen;
 }else if(vKind==1.){
  vec2 uv=(vPoint.xz-groveCenter)/51.2+.5;
  float edge=max(abs(uv.x-.5),abs(uv.y-.5));
  float ambient=mix(texture2D(grove,uv).r,1.,smoothstep(.4,.5,edge));
  vec3 f0=(vPoint-footL)*vec3(5.2,4.4,5.2);
  vec3 f1=(vPoint-footR)*vec3(5.2,4.4,5.2);
  float contact=.85*exp(-.9*min(dot(f0,f0),dot(f1,f1)));
  vec3 bodyShadow=(f0+f1)*.5;
  // Extend the soft contact under the boots away from the sun. This
  // masks aliasing on small shadows without another depth texture.
  float footShade=.42*exp(-dot(bodyShadow,bodyShadow)*.131);
  if(dot(bodyShadow,bodyShadow)<144. && radiance.r>.02){
   vec2 behind=-sunAxis.xz*(4.2/max(.56,sunAxis.y));
   float reach=clamp(dot(bodyShadow.xz,behind)/max(.01,dot(behind,behind)),0.,1.);
   vec2 delta=bodyShadow.xz-behind*reach;
   float penumbra=dot(delta,delta)/(.92+reach*2.4)+bodyShadow.y*bodyShadow.y*.12;
   footShade=max(footShade,.44*min(radiance.r,1.)*(1.-.59*reach)*exp(-penumbra));
  }
  outgoingLight*=ambient*(1.-contact)*(1.-footShade);
  // Project the standing canopy toward the sun. The two differently sized
  // leaf sprays sway across the soil without re-rendering the shadow map.
  if(radiance.r>.025&&reflecting>=0.){
   vec2 crownOffset=sunAxis.xz*4.6/max(.46,sunAxis.y);
   vec2 canopyUV=uv+crownOffset/51.2;
   vec2 occ=texture2D(grove,canopyUV).rg;
   float mask=smoothstep(.015,.39,occ.r-occ.g)*(1.-smoothstep(.42,.5,max(abs(canopyUV.x-.5),abs(canopyUV.y-.5))));
   if(mask>.01){
    vec2 p=vPoint.xz+crownOffset;
    p+=breeze.y*.63*vec2(sin(1.8*breeze.x+1.42*p.y),cos(breeze.x*1.17+p.x));
    float branch=texture2D(leaves,fract(p*.31)).a;
    float flutter=texture2D(leaves,fract(mat2(.37,.25,-.25,.37)*p+.19+breeze.y*sin(breeze.x))).a;
    float sky=(1.-branch*.86)*(1.-flutter*.76);
    outgoingLight*=mix(vec3(1.),mix(vec3(.66,.79,.9),vec3(1.32,1.23,1.05),sky),mask*min(1.,radiance.r));
   }
  }
  vec2 rock=abs(vPoint.xz-cavern.xy);
  float shade=cavern.z*(1.-smoothstep(7.8,12.8,max(rock.x,rock.y)));
  float opening=smoothstep(-1.,10.,vPoint.z-cavern.y)*(1.-smoothstep(2.,8.,rock.x));
  outgoingLight*=mix(vec3(1.),vec3(.45,.47,.55),shade*(1.-opening*.76));
 }else outgoingLight+=sheen;
 #include <opaque_fragment>`)
}
const depthBranches=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide})
depthBranches.onBeforeCompile=sh=>{
 sh.uniforms.fir=detailMaps.fir;sh.uniforms.leaves=detailMaps.leaves
 sh.vertexShader='varying vec2 needle;attribute float surfaceKind;varying float vKind;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nneedle=uv;vKind=surfaceKind;')
 sh.fragmentShader='varying vec2 needle;uniform sampler2D fir,leaves;varying float vKind;\n'+sh.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(vKind>2.5&&vKind<4.5&&(vKind>3.5?texture2D(leaves,needle).a:texture2D(fir,needle).a)<.36)discard;')
}
const unlit=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
const patina=TimberPatina(T,mat)
let wornWood=null
function tri(a,b,c,tint,k=1){
 let q=col(tint).multiplyScalar(k)
 const finish=CampSurfaces.palette.get(tint)
 if(finish)surfaceFaces.push([pos.length/3,pos.length/3+3,finish])
 pos.push(...a,...b,...c)
 for(let i=0;i<3;i++)colors.push(q.r,q.g,q.b)
}
function quad(a,b,c,d,tint,k){tri(a,b,c,tint,k);tri(a,c,d,tint,k)}
function flush(id,material=mat,shadow=true){
 if(geo[id]){geo[id].removeFromParent();geo[id].geometry.dispose();if(id==='water')geo[id].material.dispose()}
 let g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals()
 const kind=id==='ground'||id==='watch_ground'||/^trail-?\d+:-?\d+$/.test(id)?1:id==='loft'?2:0
 const kinds=new Float32Array(pos.length/3).fill(kind)
 for(const [a,b,finish] of surfaceFaces)kinds.fill(finish,a,b)
 surfaceFaces.length=0
 if(boughs.length||broadleaf.length){
  const uv=new Float32Array(kinds.length*2)
  for(const start of boughs){uv.set([0,0,1,0,1,1,0,0,1,1,0,1],start*2);kinds.fill(3,start,start+6)}
  g.setAttribute('uv',new T.BufferAttribute(uv,2))
  for(const start of broadleaf){uv.set([0,0,1,0,1,1,0,0,1,1,0,1],start*2);kinds.fill(4,start,start+6)}
  boughs.length=broadleaf.length=0
 }
 g.setAttribute('surfaceKind',new T.BufferAttribute(kinds,1))
 let obj=geo[id]=new T.Mesh(g,material)
 if(g.attributes.uv)obj.customDepthMaterial=depthBranches
 obj.name=id;obj.castShadow=shadow;obj.receiveShadow=true;scene.add(obj);pos=[];colors=[]
 return obj
}
const shapes={}
function shape(key,make,p,s,c,rot){
 if(!shapes[key]){
 let g=make()
 shapes[key]=(g.index?g.toNonIndexed():g).attributes.position
 }
 let a=shapes[key],v=V(),clr=col(c)
 const finish=CampSurfaces.palette.get(c)
 if(finish)surfaceFaces.push([pos.length/3,pos.length/3+a.count,finish])
 if(wornWood)wornWood.mark(c,pos.length/3,a.count)
 for(let i=0;i<a.count;i++){
  v.fromBufferAttribute(a,i).multiply(s)
  if(rot)v.applyQuaternion(rot)
  pos.push(v.x+p[0],v.y+p[1],v.z+p[2]);colors.push(clr.r,clr.g,clr.b)
 }
}
function box(x,y,z,w,h,d,c,rot=0,rz=0){shape('box',()=>new T.BoxGeometry(),[x,y,z],V(w,h,d),c,new T.Quaternion().setFromEuler(new T.Euler(0,rot,rz)))}
function blob(x,y,z,w,h,d,c,l=0){
 shape('rock'+l,()=>new T.DodecahedronGeometry(1,l),[x,y,z],V(w,h,d),c,new T.Quaternion().setFromEuler(new T.Euler(w>3*d?0:R(.3),w>3*d?0:R(tau),w>3*d?0:R(.3))))
}
function rod(a,b,r,c,r2=r,n=12){
 const mid=V(...a).lerp(V(...b),.5),v=V(...b).sub(V(...a)),len=v.length()
 const ratio=Math.round(100*r2/r)/100
 shape('tube'+n+'_'+ratio,()=>new T.CylinderGeometry(ratio,1,1,n),mid.toArray(),V(r,len,r),c,new T.Quaternion().setFromUnitVectors(V(0,1,0),v.normalize()))
}
const bark=['#623820','#734024','#885331','#593125','#95552c']
function log(a,b,r){
 rod(a,b,r,pick(bark),r*.95,10)
 const vec=V(...b).sub(V(...a)).normalize()
 for(let [p,m] of [[a,-1],[b,1]]){
 const tip=t=>V(...p).addScaledVector(vec,t*m).toArray()
 rod(p,tip(.01),r*.83,'#e9b26d',r*.83,10);rod(tip(.01),tip(.012),r*.52,'#c78a50');rod(tip(.012),tip(.013),r*.4,'#e9b26d')
 }
}
let biome,coast,snow,playing,state,weather,az,el,dist,regionView=null,landKey=''
function river(z){return (playing&&state?.site?-(state.site.side||1)*Math.min(38,8.65+Math.max(0,state.site.d-10)*.28):playing?-8.65:-5.35)+1.05*sin(z*.47)+min(0,z)*.24}
function ground(x,z){
 if(playing)return outdoors.earth(x,z)
 let bank=abs(x-river(z))
 if(coast&&!state?.site?.pond&&x<river(z))bank=0
 let w=max(0,min(1,(Math.hypot(x,z)-(playing?7.8:3.2))/4));if(coast&&!state?.site?.pond&&x<river(z)-1)return -.9
 return -.04+Layout.terrain(state?.site,x,z)*max(0,min(1,bank-1.4))+w*(.25*sin(.64*x)*cos(z*.63)+.05*sin(3*x+z)+max(0,(Math.hypot(x,z)-8))*(.18+.12*cos(x*.27)+.08*sin(z*.4)))-max(0,1.9-bank)*.86
}
function pine(x,y,z,h,far){
 const green=pick(['#285437','#376544','#235041','#3e6948','#36583c','#456a40'])
 rod([x,y-.41,z],[x,y+h,z],h*.029,'#553b2b',.013,far?7:12)
 const L=far?10:14
 for(let i=0;i<L;i++){
  const f=i/L,a=y+h*(.28+.74*f),w=(1-f*.85)*h*R(.184,.254),n=far?6:10
  const phase=R(2),tone=col(green).multiplyScalar(.68+f*.89)
  for(let j=0;j<n;j++){
   const t=phase+j*tau/n,d=w*R(.79,1.09),s=sin(t),c=cos(t),b=R(.24,.56)
   const end=a-d*b+h*(.032*f-.024),tilt=sin(5*t)*.43
   const needle=snow&&i>0&&j%4!==1?'#e3f0ff':tone
   const tip=(v,off,up)=>[x+c*v*d-s*d*off,a+(end-a)*v+d*(up+off*tilt),z+s*v*d+c*d*off]
   const span=far?.77:.58
   if(!far&&j%3===0)rod([x,a,z],tip(.81,0,0),.022,'#614535',.007,5)
   boughs.push(pos.length/3)
   quad(tip(-.08,-span,0),tip(-.08,span,0),tip(1.21,span,.08),tip(1.21,-span,.08),needle,R(.82,1.3))
   if(!far||j%2===0){
    boughs.push(pos.length/3)
    quad(tip(-.04,-.17,-.37),tip(-.04,.17,.42),tip(1.12,.17,.45),tip(1.12,-.17,-.31),needle,R(.69,1.09))
   }
  }
 }
}
function palm(x,y,z,h){
 rod([x,y-.5,z],[x+.55,y+h,z],.25,'#89583a',.14)
 for(let i=0;i<15;i++){
 const t=i*2.4,r=R(2.1,3.3),c=pick(['#588b33','#2e763c','#84aa36'])
 for(let j=0;j<10;j++){
 const p=(k,e=0)=>[x+.55+r*k*cos(t)+e*sin(t),y+h+sin(k*PI)*.92-k*(i*.11-.5)-abs(e)*.48,z+r*k*sin(t)-e*cos(t)]
 for(let e of [-1,1])tri(p(j/10),p((j+1)/10),p((j+1.7)/10,e*.37*sin((j+1)*.29)),c)
 }
 }
}
let covered=()=>false
let trimmed=null
const stockInfo=()=>stock.info()
// Each blade is a triangle. Lower just its tip, leaving a short, uneven
// stubble. Stones, fallen leaves and collectible flowers keep their geometry.
function trimGrass(p){
 trimmed=p
 if(p?.done)outdoors.trimGrass(p)
 const turf=geo.grass
 if(!turf||!p)return
 const a=turf.geometry.attributes.position
 for(const [x,y,z,first] of turf.userData.tufts){
  if(!Mowing.inside(p,x,z))continue
  for(let j=first+2;j<first+24;j+=3){
   if(a.getY(j)<=y+.05)continue
   a.setXYZ(j,x+(a.getX(j)-x)*.2,y+.027+.018*Math.abs(Math.sin(j)),z+(a.getZ(j)-z)*.2)
  }
 }
 a.needsUpdate=true
}
const onTerrace=(x,z,margin=.25)=>state?.site?.terrace&&Layout.onTerrace(state.site,x,z,margin)
const leafMat=mat.clone(),focus={value:new T.Vector2(0,.43)}
const streamCenter={value:new T.Vector2()}
// Keep solid foliage in the depth pass. The last few metres blend over
// the already drawn terrain and sky without a stipple pattern on mobile.
leafMat.blending=T.CustomBlending
leafMat.blendSrcAlpha=T.OneFactor
leafMat.onBeforeCompile=shader=>{
 mat.onBeforeCompile(shader)
 shader.uniforms.subject=focus
 shader.uniforms.streamCenter=streamCenter
 shader.vertexShader='uniform vec2 subject,streamCenter;\nvarying float edgeFade;\n#ifndef USE_INSTANCING\nattribute vec2 tree;\n#endif\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
 edgeFade=0.;
 #ifdef USE_INSTANCING
 vec2 tree=instanceMatrix[3].xz;
 // All vertices in a tree share its root distance. Fade the last stand
 // into the actual skyline before the nearest tile boundary at 30 m.
 edgeFade=smoothstep(26.,30.,distance(tree,streamCenter));
 if(edgeFade>=1.)gl_Position=vec4(3.,3.,3.,1.);
 #endif
 vec2 delta=cameraPosition.xz-subject;
 vec2 rel=tree-subject;
 float along=dot(rel,delta)/max(.001,dot(delta,delta));
 // Clear the full crown as it approaches a third-person camera, not just
 // its trunk. Keep the narrow cutaway in the immediate reach of the actor.
 float width=mix(.58,1.72,clamp(along,0.,1.))+1.1*smoothstep(3.,7.,length(rel));
 if(along>0. && along<1.22 && length(rel-delta*along)<width)gl_Position=vec4(3.,3.,3.,1.);`)
 shader.fragmentShader='varying float edgeFade;\n'+shader.fragmentShader.replace('#include <fog_fragment>',`#include <fog_fragment>
 gl_FragColor.a=1.-edgeFade;`)
}
function landscape(){
 const trees=[]
 const center=(x,z)=>{while(trees.length<pos.length*2/3)trees.push(x,z)}
 const foliage=id=>{
  flush(id,leafMat,id==='woods').geometry.setAttribute('tree',new T.Float32BufferAttribute(trees,2));trees.length=0
 }
 seed=685
 let water=state&&Game.hazard(state).river&&!state.site?.pond?'#856346':coast?'#27bdc6':'#259eaf'
 if(!playing)for(let a=-42;a<42;a++)for(let b=-42;b<42;b++){
 let x=a*.52,z=b*.52,p=(i,j)=>[i,ground(i,j),j],q=Math.hypot(x,z)
 let c=snow?'#e6f3ff':coast?'#e8c78b':biome===3?(q<3?'#946648':'#546f35'):q<3.3+R(.8)||abs(x-1.6*sin(z))<1&&z>0?pick(['#b99460','#c29a63','#b48e59']):pick(['#779039','#889f41','#849d42','#738c3c'])
 quad(p(x,z),p(x,z+.52),p(x+.52,z+.52),p(x+.52,z),c,R(.92,1.06))
 }
 flush('ground',mat,false)
 if(state?.site?.loft){
  const h=2.15+state.site.rise/2
  const edge=[[-1.62,-1.31],[-1.06,-1.8],[.27,-1.75],[1.21,-1.55],[1.59,-1.19],[1.63,-.4],[1.58,.87],[1.31,1.41],[.53,1.62],[-.38,1.68],[-1.2,1.6],[-1.59,1.15],[-1.77,.26],[-1.68,-.68]]
  const bands=[1,1.06,1.12,1.24].map((f,j)=>edge.map(([x,z])=>[-3.375+x*f+R(-.1,.1),j===0?h:j===3?-.6:h*(1-j*.335)+R(-.23,.23),-3.375+z*f+R(-.1,.1)]))
  for(let k=0;k<edge.length;k++){
   const next=(k+1)%edge.length
   tri([-3.375,h,-3.375],bands[0][k],bands[0][next],snow?'#dedfe2':'#929389',R(.95,1.03))
   for(let j=0;j<3;j++){
    const upper=bands[j],lower=bands[j+1],c=['#898b81','#727672','#636a64'][j]
    tri(upper[k],lower[k],lower[next],c,R(.85,1.17))
    tri(upper[k],lower[next],upper[next],c,R(.85,1.17))
   }
  }
  if(!state.bare||state.ladder){
  for(let x of [-4.62,-3.98])rod([x,0,-1.01],[x,h+.27,-1.76],.055,'#714327')
  for(let i=1;i<=9;i++)log([-4.68,h*i/9,-1.01-.69*i/9],[-3.92,h*i/9,-1.01-.69*i/9],.046)
 }
 }
 flush('loft',mat,false)
 if(!playing)for(let j=0;j<68;j++){
  let t=j*2.4,r=R(26,52),x=r*cos(t),z=r*sin(t),h=R(6,19)
  if(coast&&x<0)continue
  rod([x,-3,z],[x,h,z],R(8,17),'#6898a4',.5,7)
  if(!coast)rod([x,h-3,z],[x,h+.16,z],2.6,'#d4e7f2',.45,7)
 }
 const previewTree=(x,y,z,h,detail)=>ForestTrees.drawAt(env,x,y,z,h,{map:biome,turn:0},detail)
 center(0,0);if(!playing)for(let i=0;i<350;i++){
  let t=R(tau),r=R(10,28),x=cos(t)*r,z=sin(t)*r
  if(abs(river(z)-x)<1.85||coast&&x<0)continue
  previewTree(x,ground(x,z)-.4,z,R(4,11),false);center(x,z)
 }
 foliage('far')
 const edge=(z,k)=>[river(z)+(coast&&!state?.site?.pond&&k<0?-65:k*1.95),-.32,z]
 if(!playing)for(let z=-54;z<54;z+=.5)quad(edge(z,-1),edge(z+.5,-1),edge(z+.5,1),edge(z,1),water)
 if(!playing)for(let i=0;i<780;i++){
  let z=R(-20,20),x=river(z)+R(coast&&!state?.site?.pond?-16:-1.87,1.87)
  box(x,-.303,z,R(.08,.58),.009,R(.01,.08),pick(['#ace4da','#59c4ca','#42a6b6','#d8f4ec']),.18)
 }
 flush('water',new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.24}),false)
 if(!playing)for(let i=0;i<70;i++){
  let t=i*2.4,r=R(6.7,13),x=cos(t)*r,z=sin(t)*r
  if((coast?x-river(z):abs(x-river(z)))<2||z>2&&abs(x)<6||z<0&&x>-6&&x<-.7)continue
  ;previewTree(x,ground(x,z)-.12,z,R(5,10),false);center(x,z)
 }
 if(!playing)for(let [x,z,h] of [[-3,-2.8,9],[4,-3,8],[5,.8,7],[-7,-5,8],[-.8,-6,6.5]]){
 if(!coast||x>-4)previewTree(x,ground(x,z)-.1,z,h,true);center(x,z)
 }
 foliage('woods')
 if(!playing)for(let i=0;i<390;i++){
  let z=R(-13,10),x=river(z)+R(1.16,2.4)*(rand()<.8?1:-1)
  if(i>140)x=R(-14,12)
  let r=R(.11,.67)
  if(playing&&max(abs(x),abs(z))<5.68||Math.hypot(x,z)<4||coast&&x<river(z))continue
  let y=ground(x,z)
  blob(x,y,z,r,r*.86,r*.87,pick(['#77776b','#736f65','#9c9b87','#848588','#777979']))
  if(snow||rand()<.44&&!coast)blob(x,y+r*.51,z,r*.86,r*.4,r*.8,snow?'#ffffff':'#799135')
 }
 for(let i=0;i<120;i++){
  let x=R(-3,3),z=R(-2.8,3.9),r=R(.022,.11)
  if(onTerrace(x,z,r))continue
  blob(x,ground(x,z),z,r,.035,r*.8,pick(['#aea080','#99816a','#dcc195']))
 }
 flush('trees')
 const tufts=[]
 for(let i=0;i<6500;i++){
  const x=R(-10,10),z=R(-10,9),y=ground(x,z),r=Math.hypot(x,z)
  if(playing&&(covered(x,z)||Resources.rock(state,x,z)||onTerrace(x,z,.42)))continue
  if(playing&&max(abs(x),abs(z))<5.32&&(!state.bare||r<2.15||R()<.6)||y<-.24||r<3+R(.9)||abs(x-1.6*sin(z))<1.15&&z>0||snow&&R()<.971||coast&&R()<.7)continue
  let a=R(tau),h=snow?R(.07,.19):R(.12,.46),c=snow?pick(['#9c9475','#c4ccc1','#b7ae92']):pick(['#648333','#92b43c','#56802e','#a9ba48','#3a702f'])
  if(playing)tufts.push([x,y,z,pos.length/3])
  for(let j=0;j<8;j++){
   a+=2.4
   let w=R(.03,.075),d=R(.06,h)
   tri([x+w,y-.05,z],[x-w,y-.05,z],[x+d*sin(a),y+R(.5,1.3)*h,z+d*cos(a)],c,R(.66,1.26))
  }
  if(!playing&&i%19===0&&!snow){
   let c=pick(['#fff6de','#ffbb18','#ff7337'])
   for(let e=0;e<3;e++)blob(x+R(.2),y+h*R(.78,1.16),z+R(.2),.061,.055,.05,c)
  }
  if(i%26===0&&r>5.8)blob(x,y,z,.43,.19,.4,snow?'#fafaff':pick(['#416f2e','#659631','#62842e']))
 }
 flush('grass',mat,false).userData.tufts=tufts
 trimGrass(Mowing.patch(state))
}


// Each group has a local pivot. Moving it also moves all dependent lights.
let roots={},parts=[],blueprint=false,cutaway=false,clipRain=null
const planCam=new T.OrthographicCamera(-Layout.radius,Layout.radius,Layout.radius,-Layout.radius,.1,80)
planCam.position.set(0,24,0);planCam.up.set(0,0,-1);planCam.lookAt(0,0,0)
function editFrustum(){
 const rect=document.getElementById('plot')?.getBoundingClientRect()
 if(!rect||!rect.width)return
 const unit=rect.width/Layout.size,bounds=canvas.getBoundingClientRect()
 planCam.left=-Layout.radius-(rect.left-bounds.left)/unit;planCam.top=Layout.radius+(rect.top-bounds.top)/unit
 planCam.right=planCam.left+canvas.clientWidth/unit;planCam.bottom=planCam.top-canvas.clientHeight/unit
 planCam.updateProjectionMatrix()
}
function stoneMesh(id,cx,y,cz,r=0){
 const start=pos.length/3
 const {faces,tint}=Stones.data(id)
 const map=([x,h,z])=>{const [u,v]=Layout.rotate(x,z,r);return [cx+u/4,y+h/4,cz+v/4]}
 for(const [a,b,c] of faces)tri(map(a),map(b),map(c),tint)
 surfaceFaces.push([start,pos.length/3,2])
}
// A single render target supplies catalogue art from the actual meshes.
const miniatures=new Map()
const timberStyles=['roundTable','lowTable','longTable','stool','campChair','armchair']
const handmade=['table','bench','chest',...timberStyles]
function thumbnail(type){
 if(miniatures.has(type))return miniatures.get(type)
 const spa=Layout.spa[type]
 if(!Salvage.names[type]&&!handmade.includes(type)&&!spa)return ''
 const saved=seed
 if(spa)Sauna.draw(env,{type})
 else if(handmade.includes(type))furnish({type})
 else Salvage.draw(env,type,true)
 const mesh=flush('miniature',mat,false)
 seed=saved
 const display=new T.Scene()
 display.add(mesh,new T.HemisphereLight(0xfff8ed,0xb3baca,2.15))
 const key=new T.DirectionalLight(0xffe4c4,2.42)
 key.position.set(3,5,4);display.add(key)
 mesh.geometry.center()
 const lens=new T.OrthographicCamera(-1,1,1,-1,.01,30)
 lens.position.set(4,2.75,7);lens.lookAt(0,0,0);lens.updateMatrixWorld()
 const a=mesh.geometry.attributes.position,p=V()
 let edge=0
 for(let i=0;i<a.count;i++){
  p.fromBufferAttribute(a,i).applyMatrix4(lens.matrixWorldInverse)
  edge=max(edge,abs(p.x),abs(p.y))
 }
 lens.zoom=.91/max(.01,edge);lens.updateProjectionMatrix()
 const size=176,rt=new T.WebGLRenderTarget(size,size,{samples:2})
 rt.texture.colorSpace=T.SRGBColorSpace
 const before=renderer.getRenderTarget(),alpha=renderer.getClearAlpha()
 renderer.setClearAlpha(0);renderer.setRenderTarget(rt)
 renderer.render(display,lens)
 const pixels=new Uint8Array(size*size*4)
 renderer.readRenderTargetPixels(rt,0,0,size,size,pixels)
 renderer.setRenderTarget(before);renderer.setClearAlpha(alpha)
 mesh.geometry.dispose();rt.dispose();delete geo.miniature
 const out=document.createElement('canvas');out.width=out.height=size
 const cx=out.getContext('2d'),data=cx.createImageData(size,size)
 for(let i=0;i<size;i++)data.data.set(pixels.subarray(i*size*4,(i+1)*size*4),(size-1-i)*size*4)
 cx.putImageData(data,0,0)
 const url=out.toDataURL()
 miniatures.set(type,url)
 return url
}
// All measurements include the top board. Seat fronts face local +Z.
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
// Repaint only the current piece's vertices. Keep luminance variation and
// joinery visible under the finish without modifying the shared material.
function finishPaint(p,start){
 if(p.paint!=='black'&&p.paint!=='white')return
 surfaceFaces.push([start/3,colors.length/3,11])
 for(let i=start;i<colors.length;i+=3){
  const tone=Math.sqrt(Math.min(1,.24*colors[i]+.65*colors[i+1]+.11*colors[i+2]))
  const value=p.paint==='white'?.31+.67*tone:.006+.053*tone
  colors[i]=value*(p.paint==='white'?1.02:.89)
  colors[i+1]=value
  colors[i+2]=value*(p.paint==='white'?.953:1.08)
 }
}
function furnish(part){
 const {type,blocks}=part
 if(type==='farm'){FarmModel(env,part);return}
 if(Salvage.names[type]){Salvage.draw(env,type,state?.deviceAt?.[type]===state?.turn);return}
 if(type==='custom'){
  const {cx,cz}=Layout.bounds(blocks)
  for(const b of blocks){
   const [i,j,k,m,id,r]=b,[w,h,d]=Stones.size(b)
   const x=(i+(w-1)/2-cx)/4,z=(k+(d-1)/2-cz)/4,y=(j+h/2)/4
   if(m===1){stoneMesh(id,x,y,z,r);continue}
   if(m){Ironwork.block(env,x,y,z,i*7+j*3+k*5);continue}
   const start=colors.length
   box(x,y,z,.248,.248,.248,m?pick(['#818583','#898d8b','#939695']):pick(['#b97743','#b8773f','#af6f37']))
   if(!m)for(let side of [-1,1])box(x,y+.062,z+side*.124,.21,.008,.002,'#935c35')
   finishPaint(part,start)
  }
  if(part.role==='grill'){
   const y=StoneFurniture.top(blocks)
   box(0,y+.028,0,1,.056,.94,'#363835')
   for(const side of [-1,1]){
    box(side*.486,y+.087,0,.03,.12,.94,'#52534d')
    box(0,y+.087,side*.455,1,.12,.03,'#53564e')
   }
   for(let k=-6;k<=6;k++)box(k*.072,y+.153,0,.014,.016,.93,'#73776e')
  }
  return
 }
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
function positionParts(a){
 // The editor can move or remove covers before committing to state.layout.
 // Match the actual groups on screen, including when their indices change.
 tarpList=a.map((p,i)=>[p,i]).filter(([,i])=>parts[i]?.userData.canopy)
 lid=fireLid(a)
 for(let i=0;i<a.length;i++){
  let p=Layout.absolute(a,a[i]),group=parts[i]
  if(!group)continue
  const lift=Layout.options.includes(p.type)&&p.type!=='deck'&&a.some(q=>q.type==='deck'&&Layout.overlap(q,p))?.035:0
  let localBed=p.type==='bed'&&!p.detached
  const floor=Layout.support(state?.site,a,localBed?a[0]:p)
  const pitched=(localBed?a[0]:p)?.folding&&floor<2
  const incline=pitched?Layout.incline(state?.site,p.x,p.z):0
  group.position.set(p.x,pitched?Layout.terrain(state.site,p.x,p.z)-.026:floor+lift,p.z)
  const legs=group.userData.legs
  if(legs){
   const [w,d]=Layout.dimensions(p)
   const high=Layout.terrain(state?.site,p.x,p.z)
   let needsPosts=floor-high>.035
   const thickness=p.type==='fire'?.065:.035
   // The four poles reach the ground on slopes. A pitched tarp has no
   // raised floor unless a separate deck is placed beneath it.
   const plinth=geo['spaDeck'+i]
   legs.children[0].visible=!plinth&&p.type!=='roof'&&p.type!=='tarp'
   legs.children[0].scale.set(w,thickness,d);legs.children[0].position.y=-thickness/2
   for(let j=0;j<4;j++){
    const x=(j%2?1:-1)*(w/2-.08),z=(j<2?1:-1)*(d/2-.08)
    const height=Layout.onRock(state?.site,p.x+x,p.z+z)?0:Math.max(0,floor-Layout.terrain(state?.site,p.x+x,p.z+z)+.07)
    if(state?.site?.terrace&&height>.105)needsPosts=true
    const leg=legs.children[j+1];leg.position.set(x,-height/2,z);leg.scale.set(.1,height,.1);leg.visible=height>.06
   }
   legs.visible=!pitched&&!localBed&&needsPosts&&(p.type==='cottage'||!Layout.cabinAt(a,p.x,p.z))
   if(plinth)plinth.visible=legs.visible
  }
  group.rotation.set(incline,-p.r*PI/2,0,'XYZ')
  if(legs)legs.rotation.y=p.r*PI/2
 }
 lighting.set(state,a,parts)
 clipRain=Precipitation(a,parts)
 stock.sync(state,a,!blueprint)
 refreshDishes()
 renderer.shadowMap.needsUpdate=true
}
function editView(a,flat,inside,rebuild){
 if(blueprint!==flat||cutaway!==inside)rebuild=true
 if(!rebuild)rebuild=a.some((p,i)=>parts[i]?.userData.wear!==p.wear||parts[i]?.userData.paint!==p.paint)
 blueprint=flat;cutaway=inside
 outdoors.showCanopy(false)
 if(rebuild)camp(a)
 else positionParts(a)
 if(flat){
  sky.color.set('#fff6e2');sky.intensity=1.97
  sun.color.set('#ffedc9');sun.intensity=1.78;sun.position.set(-3,11,4)
  rain.visible=false;scene.fog=null
  geo.woods.visible=geo.far.visible=false
  editFrustum()
 }
}
// Keep the last rendered cutaways until a new frame actually reaches the
// screen. Taps can arrive while a paused action is skipping renders.
const faded=new Map(),tarpFade=new Map()
let tarpList=[],tarpClock=0,lid=0
const postGeometry=new T.BoxGeometry(),postMaterial=new T.MeshStandardMaterial({color:'#68412a'})
let plungeSurface
function camp(a=Layout.initial(state)){
 faded.clear()
 for(const f of tarpFade.values())f.fabric.dispose()
 tarpFade.clear()
 for(const g of Object.values(roots)){
  scene.remove(g)
  for(let obj of g.children)if(obj.isMesh){obj.geometry.dispose();delete geo[obj.name]}
 }
 roots={};parts=[]
 const groups=a.map((p,i)=>{
  let g=new T.Group()
  g.userData.wear=p.wear;g.userData.paint=p.paint
  if(p.type==='roof'||p.type==='tarp')g.userData.canopy=true
  const id=Layout.options.includes(p.type)?'extra'+i:p.type
  roots[id]=g;scene.add(g)
  if(state?.site){const legs=g.userData.legs=new T.Group();for(let j=0;j<5;j++)legs.add(new T.Mesh(postGeometry,postMaterial));g.add(legs)}
  return g
 })
 parts=groups
 function attach(id,group,x=0,z=0,material=mat,shadow=true){
  if(!group){pos=[];colors=[];surfaceFaces.length=0;return}
  if(!pos.length)return
  const mesh=flush(id,material,shadow)
  if(wornWood)wornWood.apply(mesh)
  mesh.name=id;mesh.position.set(-x,0,-z);group.add(mesh)
 }
 if(roots.tank){
  for(let i=0;i<14;i++){
   const t=i*tau/14
   box(.43*cos(t),.56,.43*sin(t),.08,1.12,.19,i%2?'#975834':'#b87a41',-t)
  }
  for(let h of [.13,.92,1.115])rod([0,h,0],[0,h+.05,0],.48,'#485250',.48,14)
  rod([0,1.17,0],[0,1.18,0],.39,'#412919')
  rod([0,.22,.41],[0,.22,.65],.054,'#edba56')
  if(state.raw)rod([0,1.18,0],[0,1.19,0],.37,'#4aa6c6')
  attach('barrel',roots.tank)
 }
 const home=roots.shelter,folding=!!(home&&state&&Game.hasTent(state)&&!state.built.includes(0))
 function take(obj,g,x,z){obj.removeFromParent();if(!g)return;g.add(obj);obj.position.x=x;obj.position.z=z}
 seed=96
 let has=i=>playing?state.built.includes(i):[0,2,4,5].includes(i),bag=i=>playing&&state.bag.includes(i)
 const rope='#e7bc7a',iron='#392d24',cloth=bag(2)?'#3276a3':has(0)?'#f17b23':'#8e8858'
 const X=2.05,H=3.05
 if(folding){
  FoldingTent(env,cutaway,part=>{if(part==='right')attach('tentFloor',home)})
  attach('camp',home)
  FoldingTent.finish(geo.camp)
 }else if(home&&has(6)){
  Cottage(env,state,cutaway,()=>attach('camp',home))
  attach('shelterRoof',home)
 }else if(home){
 if(!cutaway){
 for(let s of [-1,1]){
  for(let z of [-2.32,1.12]){
   log([s*X,0,z],[-s*.26,H+.36,z],.125)
   for(let j=0;j<6;j++){
    let y=2.74+j*.052
    rod([s*(3.05-y)*.65,y,z],[s*(3.05-y-.05)*.65,y+.05,z],.148,rope)
   }
  }
  log([s*X,.06,-2.44],[s*X,.06,1.36],.13)
  for(let j=0;j<10;j++){
   let u=j/10
   let p=(k,z)=>[s*(.04+2.11*k-.052*sin(k*PI)),H+.06-2.92*k,z]
   let color=col(cloth).multiplyScalar(R(.92,1.07))
   quad(p(u,-2.35),p(u,1.08),p(u+.1,1.08),p(u+.1,-2.35),color)
   for(let z of [-2.33,1.06])rod(p(u,z),p(u+.1,z),.034,'#f2aa54')
   if(has(0)&&j>=1&&j<9){
    for(let e=0;e<3;e++){
     let point=(k,z)=>[s*(.12+2.07*k),H+.055-2.87*k,z]
     let z=-2.39+e*1.16
     if(e===0||j>=7)quad(point(u,z),point(u,z+1.15),point(u+.114,z+1.15),point(u+.114,z),pick(['#805029','#93542c','#a06535','#af6837']))
    }
   }
  }
  for(let z of [-2.2,.93]){
   let a=[s*1.24,1.36,z],b=[s*(playing?2.14:2.74),.22,z+(z>0?.62:-.5)]
   rod(a,b,.018,rope);rod([b[0],ground(b[0],b[2])-.1,b[2]],[b[0]+s*.06,.31,b[2]],.052,iron)
  }
 }
 log([0,H,-2.76],[0,H,1.58],.13)
 attach('shelterRoof',home,0,-.75)
 }
 tri([-2,0,-2.26],[0,3,-2.26],[2,0,-2.26],'#61361b')
 for(let i=0;i<14;i++)box(-1.82+i*.28,.06,-.58,.27,.14,3.6,has(2)?'#b47942':'#815433')
 if(has(2))for(let i=0;i<2;i++)log([-2,.08+i*.16,1.29],[2,.08+i*.16,1.29],.092)
 if(has(1)){
 for(let i=0;i<12;i++){
  let y=.26+i*.216,x=2.02-y*.66
  if(x>.81)for(let s of [-1,1])log([s*.79,y,1.03],[s*x,y,1.03],.117)
  else log([-x,y,1.03],[x,y,1.03],.117)
 }
 }
 if(has(3)&&!cutaway){
 for(let x of [-1.76,1.76])log([x,0,2.52],[x,2.32,2.52],.065)
 for(let i=0;i<7;i++){
 let x=-1.8+i*.51
 quad([x,2.21,2.55],[x+.51,2.21,2.55],[x+.51,2.45,0],[x,2.45,0],i%2?'#f6cc79':'#fff2c9')
 }
 }
 attach('camp',home,0,-.75)
 }
 if(has(4)||bag(1)){
 let y=has(4)?.36:a.find(p=>p.type==='bed')?.detached?0:folding?.06:home?.17:0
 if(has(4))box(-.18,.21,-.72,1.66,.29,2.52,'#c59963')
 box(-.18,y+.1,-.72,1.51,.18,2.46,'#226055')
 for(let i=0;i<7;i++)blob(-.18,y+.19,-1.33+i*.28,.84,.145,.19,i%2?'#247a70':'#2d8570',1)
 box(-.18,y+.27,-1.69,1.1,.23,.55,'#ffdfa4')
 }
 attach('bed',roots.bed,-.18,-.72)
 for(let i=0;i<3;i++)for(let j=0;j<3-i;j++)log([2.08+.29*j+.145*i,.14+.24*i,-.95],[2.08+.29*j+.145*i,.14+.24*i,.53],.144)
 attach('logs',roots.logs,2.37,-.21)
 const lightOn=!state?.bare||bag(5)||has(5)
 if(!cutaway&&!folding&&home&&state&&state.bag.includes(12)){
  // Two cases under the front canopy. Both move and rotate with the tent.
  if(bag(12)){
   box(-1.39,.202,.9,.61,.32,.35,'#a84130')
   box(-1.39,.38,.9,.63,.1,.37,'#db5a31')
   box(-1.39,.32,.9,.636,.027,.374,iron)
   for(const x of [-1.5,-1.28])box(x,.462,.9,.026,.073,.024,iron)
   box(-1.39,.5,.9,.24,.032,.031,iron)
   for(const x of [-1.58,-1.2])box(x,.327,1.095,.072,.094,.021,'#ecb548')
  }
  if(bag(13)){
   box(1.35,.125,.9,.52,.22,.275,'#a1713e')
   for(const y of [.086,.183])box(1.35,y,1.04,.53,.065,.025,'#d29556')
   for(let i=0;i<4;i++){
    const x=1.175+i*.117,h=.338+.026*cos(i*5)
    rod([x,.2,.9],[x,h,.9],.048,['#f2dcb0','#b33e20','#785032','#709251'][i],.047,9)
    rod([x,h,.9],[x,h+.037,.9],.051,iron,.051,9)
   }
  }
 }
 if(!cutaway&&lightOn&&!folding){
 rod([0,3,1.4],[0,2.44,1.4],.018,iron)
 for(let y of [2.02,2.37])rod([0,y,1.4],[0,y+.068,1.4],.155,iron)
 rod([0,2.44,1.4],[0,2.54,1.4],.156,iron,.07)
 for(let x of [-.115,.115])rod([x,2,1.44],[x,2.44,1.44],.016,iron)
 if(home)attach('lantern',home,0,has(6)?-.47:-.75);else{pos=[];colors=[];surfaceFaces.length=0}
 }
 // Low stump beside the fire
 log([1.52,-.08,2.22],[1.52,.52,2.22],.41)
 rod([1.56,.53,2.21],[1.56,.74,2.21],.11,'#ddd7b5')
 rod([1.56,.741,2.21],[1.56,.748,2.21],.096,'#4d2e19')
 for(let j=0;j<3;j++)box(1.7,.63+[-.068,.068,0][j],2.21,j===2?.025:.09,j===2?.128:.025,.027,'#ddd7b5')
 attach('stump',roots.stump,1.52,2.22)
 if(state?.pit){
  for(let j=0;j<state.pit.length;j++)stoneMesh(state.pit[j],-1.45+(j?-.46:.46),Stones.size([0,0,0,1,state.pit[j],0])[1]/8,2.03)
 }else for(let i=0;i<12;i++){
  let t=i*tau/12
  blob(-1.45+.62*cos(t),.065,2.03+.62*sin(t),.216,.16,.216,pick(['#6e6558','#868576','#484643','#998878']))
 }
 for(let i=0;i<6;i++){
  let t=i*PI/3
  log([-1.45+.47*cos(t),.07,2.03+.47*sin(t)],[-1.45-.15*cos(t),.37,2.03-.15*sin(t)],.092)
 }
 attach('fire',roots.fire,-1.45,2.03)
 if(bag(0)){
 rod([.78,.05,1.79],[.78,.32,1.79],.22,'#c6341b')
 rod([.78,.32,1.79],[.78,.48,1.79],.086,iron)
 rod([.78,.48,1.79],[.78,.7,1.79],.235,'#8c928b')
 }
 attach('stove',roots.stove,.78,1.79)
 if(!cutaway){
 function line(u){return playing?[u*4-2,2.41-.46*sin(PI*u),1.24]:[u*5,H+.15+.94*u-.83*sin(PI*u),1.24-u*.44]}
 if(playing&&has(5))for(const x of [-2,2])rod([x,0,1.24],[x,2.43,1.24],.04,iron)
 if(!playing||has(5))
 for(let j=0;j<20;j++)rod(line(j/20),line((j+1)/20),.014,iron)
 if(has(5))for(let j=1;j<=9;j++){
 let u=j*.1,p=line(u);p[1]-=.35
 tri(line(u-.038),line(u+.038),p,['#ffae1f','#e4542d','#258b86','#ffefb0'][j%4])
 }
 attach('line',home,0,-.75)
 if(folding)rod([.67,.722,.496],[.67,.923,.496],.079,'#ffedb8')
 else if(lightOn)rod([0,2.08,1.4],[0,2.37,1.4],.118,'#ffeb91')
 if(has(5))for(let i=0;i<10;i++)blob(...line(i*.1+.05),.046,.056,.046,'#ffeda1')
 attach('bulbs',home,0,has(6)?-.47:-.75,unlit,false)
 }
 take(lamp,home,folding?.67:.2,folding?1.36:1.62);take(lampGlow,home,folding?.67:0,folding?1.246:has(6)?1.98:2.31)
 lamp.position.y=folding?.87:1.52;lampGlow.position.y=folding?.826:2.24;lampGlow.scale.setScalar(folding?.94:1.64)
 lampGlow.visible=!cutaway&&lightOn;lamp.visible=lightOn
 take(fire,roots.fire,0,0);take(flameGlow,roots.fire,0,.23)
 for(const f of flames){f.removeFromParent();roots.fire?.add(f)}
 for(let i=0;i<a.length;i++){
  if(!Layout.options.includes(a[i].type))continue
  if((a[i].type==='roof'||a[i].type==='tarp')&&cutaway)continue
  if(a[i].joinery){
   Workshop.unfinished(env,a[i])
   attach('extra'+i,parts[i])
  }else if(a[i].type==='cottage'){
   Cottage(env,state,cutaway,()=>attach('extra'+i,parts[i]),a[i].cw,a[i].cd)
   attach('cottageRoof'+i,parts[i])
  }else if(Layout.spa[a[i].type]){
   wornWood=patina(a[i],i)
   Sauna.draw(env,a[i],state,cutaway,id=>{
    if(id==='extra'&&a[i].type==='hammock')finishPaint(a[i],0)
    if(id==='bathWater')attach(id+i,parts[i],0,0,plungeSurface??=Sauna.surface(breeze,lightFX.u),false)
    else if(id==='goemonFire'){
     attach(id+i,parts[i],0,0,unlit,false)
     Sauna.open(env,i,false)
    }else attach(id+i,parts[i])
   })
   if(Layout.paintable(a[i])){finishPaint(a[i],0);attach('extra'+i,parts[i])}
   wornWood=null
   if(parts[i].userData.legs){
    Sauna.plinth(env,a[i].type)
    attach('spaDeck'+i,parts[i])
   }
  }else{
   wornWood=patina(a[i],i)
   furnish(a[i])
   if(a[i].type!=='custom'&&Layout.paintable(a[i]))finishPaint(a[i],0)
   attach('extra'+i,parts[i])
   wornWood=null
  }

 }
 if(state?.weaving?.done){
  const i=Workshop.clothPlace(a)
  if(i>=0){
   Workshop.unfinishedCloth(env,a[i],Game.weaving(state).done)
   attach('unfinishedCloth',parts[i])
   geo.unfinishedCloth.userData.onSeat=Game.furnitureRole(a[i])==='chair'
  }
 }
 positionParts(a)
 
}
const glowTex=document.createElement('canvas');glowTex.width=glowTex.height=128
let ctx=glowTex.getContext('2d'),grad=ctx.createRadialGradient(64,64,0,64,64,64)
grad.addColorStop(0,'#ffefb1');grad.addColorStop(.25,'#ff960061');grad.addColorStop(1,'#ff610000')
ctx.fillStyle=grad;ctx.fillRect(0,0,128,128)
const glow=new T.CanvasTexture(glowTex)
const flames=[]
for(let i=0;i<26;i++){
 const o=new T.Sprite(new T.SpriteMaterial({map:glow,blending:T.AdditiveBlending,depthWrite:false,color:i%3?'#ff9036':'#fff6a8'}))
 scene.add(o);flames.push(o)
}
function halo(x,y,z,size){
 let o=new T.Sprite(new T.SpriteMaterial({map:glow,blending:T.AdditiveBlending,depthWrite:false,opacity:.75}))
 o.position.set(x,y,z);o.scale.setScalar(size);scene.add(o);return o
}
const flameGlow=halo(-1.45,.65,2.26,2.4)
const lampGlow=halo(0,2.24,1.56,1.64)
const drops=new T.BufferGeometry(),buf=new Float32Array(900*6)
drops.setAttribute('position',new T.BufferAttribute(buf,3))
const rain=new T.LineSegments(drops,new T.LineBasicMaterial({color:0xd0eaff,transparent:true,opacity:.45}))
rain.frustumCulled=false;scene.add(rain)
const sparks=new T.BufferGeometry(),bits=new Float32Array(80*3)
sparks.setAttribute('position',new T.BufferAttribute(bits,3))
const dust=new T.PointsMaterial({color:0xffeb9a,size:.025,transparent:true,opacity:.76,depthWrite:false})
dust.onBeforeCompile=sh=>{
 sh.fragmentShader=sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  diffuseColor.a*=1.-smoothstep(.06,.5,length(gl_PointCoord-.5));`)
 sh.vertexShader=sh.vertexShader.replace('#include <logdepthbuf_vertex>','gl_PointSize=min(8.,gl_PointSize);\n#include <logdepthbuf_vertex>')
}
const motes=new T.Points(sparks,dust)
scene.add(motes)
const mistCanvas=document.createElement('canvas');mistCanvas.width=mistCanvas.height=128
const mc=mistCanvas.getContext('2d'),fade=mc.createRadialGradient(64,64,0,64,64,64)
fade.addColorStop(0,'rgba(237,234,228,.9)');fade.addColorStop(.54,'rgba(222,223,214,.38)');fade.addColorStop(1,'rgba(210,212,210,0)')
mc.fillStyle=fade;mc.fillRect(0,0,128,128)
const mistTexture=new T.CanvasTexture(mistCanvas)
const smoke=Array.from({length:14},()=>{
 const f=new T.Sprite(new T.SpriteMaterial({map:mistTexture,depthWrite:false,transparent:true}))
 scene.add(f);return f
})
function defaultTilt(){return state?.site?.falls?.135:state?.site?.cave?.225:playing?.325:.175}
function reset(){
 campEyes=false
 document.getElementById('hikeView')?.setAttribute('aria-pressed','false')
 pan.x=pan.z=0
 az=state?.site?.falls?.14:state?.site?.cave?.19:playing?.51:.52
 el=defaultTilt()
 env.cameraGuard.reset()
 dist=!playing?7.3:ZoomLock.fixed?11.65:state?.layout?.some(p=>max(abs(p.x),abs(p.z))>4.5)?19:state?.layout?15.8:11.65
}
let viewWidth=0,viewHeight=0,viewScale=0,viewportDirty=false,regionDirty=false
let frameRequest=null,lastFrame=-Infinity,lastShadow=-Infinity,lastInput=performance.now()
let frameSpan=0,phaseError=0
// A slow frame must not consume an entire foot swing. Keep one bounded
// backlog for the current walk, measured in real milliseconds, and let the
// path, feet and camera all sample the same point. Never repay across jobs.
let walkOwner=null,walkLast=0,walkDebt=0,walkRate=0,walkCadence=0
function travelTime(ms){
 const owner=watching||walking,rate=Tempo.rate
 if(!mobile||!owner||!rate||Journey.current?.paused||!(currentPose.walk>.01)){
  walkOwner=null
  return ms
 }
 if(walkOwner!==owner||walkRate!==rate){
  walkOwner=owner;walkLast=ms;walkRate=rate
  walkDebt=0;walkCadence=1000/thermal.fps
  return ms
 }
 const delta=max(0,(ms-walkLast)/rate)
 walkLast=ms
 const limit=walkCadence*1.24
 // Preserve steady lower cadences and the user's selected multiplier.
 const advance=min(limit,delta+min(walkDebt,delta*.19))
 walkDebt=min(95,max(0,walkDebt+delta-advance))
 walkCadence+=.17*(max(1000/thermal.fps,min(delta,90))-walkCadence)
 return ms-walkDebt*rate
}
const inactive=()=>document.hidden||window.yaeiInactive===true
function requestFrame(){
 if(frameRequest===null&&!inactive())frameRequest=requestAnimationFrame(draw)
}
function scheduleResize(){viewportDirty=true;requestFrame()}
function visibility(){
 walkOwner=null;frameSpan=phaseError=0
 if(inactive()){
  if(frameRequest!==null)cancelAnimationFrame(frameRequest)
  frameRequest=null
  lastFrame=lastShadow=-Infinity
 }else scheduleResize()
}
function resize(){
 const w=canvas.clientWidth,h=canvas.clientHeight
 // WebKit can briefly lay out a collapsed view during rotation. Hold the
 // last valid projection until the new CSS dimensions arrive.
 if(w<2||h<2)return
 const app=nativeView(),dpr=window.devicePixelRatio||1
 // Keep the same number of shaded pixels in either orientation. Multisample
 // color and depth buffers are expensive on high-density mobile displays.
 const budget=thermal.pixels||(ultra?2800000:1800000)
 const scale=app?min(dpr,ultra?3:2.25,Math.sqrt(budget/(w*h)),2560/max(w,h)):
  ultra?min(max(1.12,dpr),2.25,2880/w,2048/h):min(dpr,1.35,1680/w)
 if(sun.shadow.mapSize.x!==thermal.shadow){
  sun.shadow.map?.dispose();sun.shadow.map=null
  sun.shadow.mapSize.set(thermal.shadow,thermal.shadow)
  renderer.shadowMap.needsUpdate=true;lastShadow=-Infinity
 }
 if(w!==viewWidth||h!==viewHeight||scale!==viewScale){
  if(mobile&&viewWidth&&(w<h)!==(viewWidth<viewHeight)){
   drag=null
   walking?.standStill()
  }
  // setPixelRatio() calls setSize() itself. Resize the backing store once,
  // and don't clear a static map on every unchanged layout notification.
  renderer.setDrawingBufferSize(w,h,scale)
  viewWidth=w;viewHeight=h;viewScale=scale
 }
 if(regionView)regionDirty=true
 const small=app?w<=760&&w<=h:matchMedia('(max-width:760px) and (orientation:portrait)').matches
 cam.aspect=w/h;cam.fov=walking?60:small?50:44
 const pack=!playing&&document.querySelector('.pack')?.getBoundingClientRect()
 const bounds=pack&&canvas.getBoundingClientRect()
 const space=pack?pack.left-bounds.left:w*.6
 let offset=.25
 if(small&&pack){let bottom=pack.top-bounds.top-10;document.querySelector('.location')?.style.setProperty('--loc',h-bottom+'px');offset=.5-(bottom-21)/h*.5}
 cam.setViewOffset(w,h,playing||small?0:(w-space)*.5,playing?0:small?h*offset:-h*.038,w,h)
 if(blueprint)editFrustum();if(watching)watching.dirty=true
 if(fieldNotes.busy)renderer.render(scene,cam)
}
function set(id,s,plan){
 Field.configure(s?.site?.seed||0)
 Layout.use(s?.site)
 lightFX.reset(!s);fieldNotes.reset()
 leisure.reset()
 if(!s||state?.site?.seed!==s.site?.seed||state?.site?.x!==s.site?.x||state?.site?.z!==s.site?.z)wonders.reset()
 daylight.set(s,watchedTurn,id);watchedTurn=false
 covered=Layout.clearanceMask(s?.layout)
 const changed=playing!==!!s
 playing=!!s;state=s;blueprint=cutaway=false
 landmarks.reset(s);oldRoad.reset(s);outdoors.sync(s);outdoors.showCanopy(true)
 roads3d.sync(s)
 // Timber ageing changes the furniture finish, not the surrounding terrain.
 const key=JSON.stringify([s?.site,s?.bare,s?.ladder,s?.roads,s?.layout?.map(({wear,rain,...p})=>p),s?.roads&&s.pieces,s&&Game.hazard(s).river,Mowing.patch(s)])
 if(id!==biome||changed||key!==landKey){
  landKey=key
  biome=id;coast=id===1;snow=id===2;landscape()
 }
 geo.woods.visible=geo.far.visible=true
 camp(s?plan:[])
 gemShelves?.sync(s)
 idlePoint=openSpot()
 refuge.sync(s,idlePoint)
 weather=s?Game.weather(s):{w:0,rain:0}
 const t=s?s.turn%4:0,night=t===3,evening=t===2,dark=weather.w>0
 let c=night?'#263854':dark?'#aabdc9':evening?'#ffbb87':'#a2d9ed'
 scene.background=col(c)
 // Keep one fog model through weather updates, including mid-walk.
 scene.fog=new T.Fog(c,24,30)
 sky.color.set(night?'#829acb':dark?'#d3e5ff':evening?'#ffc89e':'#fffaf0')
 sky.groundColor.setHex(0xb0adcb)
 sky.intensity=night?.49:dark?1.35:1.64
 sun.color.set(night?'#7893c2':evening?'#ff8b42':'#ffdfac')
 sun.intensity=night?.38:dark?.66:2.3
 sun.position.set([-7,4,10,-4][t],[10,14,5,8][t],5)
 lamp.intensity=s&&Game.hasTent(s)&&!s.built.includes(0)?(night?6:1.8):(night?9:3)+(s?.bag.includes(5)?6:0)
 lampGlow.material.opacity=.75
 renderer.shadowMap.needsUpdate=true
 surfaceWeather.value=snow?0:weather.rain/100
 rain.visible=weather.rain>0
 resize()
 if(walking){if(!s||s.end||Skills.raining(s))walking.stop();else walking.restore(s)}
 if(!walking){
  outdoors.campsite()
  nature.reset(id,s?outdoors.waterY():-.32,s?.site)
 }
}
const actor=Camper()
const lensFX=ForestLens(T,renderer,scene,cam,sun,actor,mobile,lightFX.u)
actor.outfit(Wardrobe.load())
scene.add(actor.root)
let watching=null,drag,walking=null,previousShadow=0
let campEyes=false,eyeYaw=0,eyeTilt=0
function toggleEyes(){
 campEyes=!campEyes
 eyeYaw=az;eyeTilt=el
 if(watching)watching.dirty=true
}
// Where the camp camera looks, slid by two fingers and kept inside the plot.
const pan={x:0,z:0},fingers=TwoFinger.create()
let lastTap=0
const env={trimGrass,stockInfo,needles,leaves,trunk,bark:barkFace,shadows:lightFX.shadows,granite:detailMaps.granite.value,moss:detailMaps.mossBed.value,foliage:leafMat,focus,box,log,rod,blob,quad,tri,flush,pine,palm,rand,seed:value=>seed=value,stoneMesh,scene,renderer,geo,sun,sky,rain,cam,canvas,actor,ground,roots:()=>roots,spawn:openSpot,exit:()=>{walking=null}}
const lighting=CampLighting(env),daylight=Daylight(env)
let sightDistance
env.sightline=point=>{sightDistance=cam.position.distanceTo(point)}
env.air=daylight.air
env.streamCenter=streamCenter
let watchedTurn=false
const poseActor=actor.pose
let currentPose={}
actor.pose=(t,pose={})=>{currentPose=pose;poseActor(t,pose)}
const stock=env.stock=Stockpiles(env)
const dishes=env.dishes=DirtyDishes(env)
const swarm=FlySwarm(env)
const refuge=env.refuge=RainRefuge(env)
const landmarks=env.landmarks=Landscape(env)
const gemShelves=env.gems=typeof GemDisplay==='function'?GemDisplay(env):null
env.orbit=()=>walking?walking.view():{az,el,d:dist*max(1,.91/cam.aspect),first:campEyes}
env.campView=()=>{
 const {az:a,el:e,d}=env.orbit()
 cam.position.set(d*cos(e)*sin(a),1.32+d*sin(e),d*cos(e)*cos(a)+.43)
 cam.lookAt(0,1.32,.43);focus.value.set(0,.43)
}
env.journey=()=>watching
env.mobileRender=mobile
const outdoors=Outdoors(env)
const campAim=V()
env.cameraGuard=CampCamera(env,outdoors,()=>state)
const friend=typeof FriendAvatar==='function'?FriendAvatar(env,outdoors,()=>state):null
const pets=CampPets.scene(env,ground)
const nature=Nature({scene,cam,sun,breeze,ground,covered:(x,z)=>covered(x,z)||stock.contains(x,z)||Resources.rock(state,x,z)||onTerrace(x,z)})
const wonders=Wonders(env),leisure=Leisure(env)
const roads3d=RoadMesh(env),oldRoad=env.oldRoad=OldRoadView(env)
const fieldNotes=FieldNotes({...env,onRoad:(x,z)=>roads3d.contains(x,z)||oldRoad.contains(x,z)||stock.contains(x,z)||Resources.rock(state,x,z)||outdoors.onRock(x,z)||onTerrace(x,z)},outdoors,()=>state,()=>playing&&!blueprint&&!regionView&&(!watching||watching.inWorld&&watching.canHike))
env.onRoad=(x,z)=>roads3d.contains(x,z)||oldRoad.contains(x,z)
function quality(value){
 ultra=value
 try{localStorage.setItem('campQuality',value?'ultra':'standard')}catch{}
 renderer.shadowMap.needsUpdate=true
 for(const {value:map} of Object.values(detailMaps)){
  map.anisotropy=textureDetail();map.needsUpdate=true
 }
 // Changing the buffer clears it. Keep the previous frame on screen
 // until we can draw at the new quality in the same animation frame.
 if(mobile&&viewWidth)scheduleResize()
 else resize()
}
const buildView=BuildView({cam,canvas,scene,cutaways:faded,parts:()=>parts,site:()=>state?.site,state:()=>state,actor,piles:()=>geo})
function watch(kind,i,next,queued,target){
 drag=null;leisure.reset();wonders.reset()
 if(kind==='moment'&&i===3&&state.layout?.some(p=>p.type==='hammock')&&!Skills.raining(state)&&SpaAction.canReach(state,5,idlePoint)){
  kind='spa';i=5
 }
 if(kind==='farm')target={plot:i==='till'?Farm.beds(next).at(-1):Farm.beds(state)[+i.split(':')[1]]}
 const attempt=next.lastAttempt?.turn===state.turn&&['fish','hunt'].includes(kind)?next.lastAttempt:null
 if(kind==='pitchTent'||kind==='packTent'){
  const camp=target.pitched
  const home=Layout.initial(camp).find(p=>p.folding)
  if(target.arrival){
   const d=dist*max(1,.91/cam.aspect)
   cam.position.set(d*cos(el)*sin(az),1.32+d*sin(el),d*cos(el)*cos(az)+.43);cam.lookAt(0,1.32,.43)
   actor.root.position.set(idlePoint[0],refuge.floorAt(...idlePoint,ground(...idlePoint))+.012,idlePoint[1]);actor.root.rotation.y=.22
  }
  const extra=stockInfo()
  watching=TentWork(env,outdoors,camp,home,kind==='packTent',idlePoint,extra)
 }else watching=Expedition(env,outdoors,state,kind,i,target?.start||idlePoint,target,next.lastSnack,next.lastFind,kind==='fish'&&attempt?.success?{...FishBook.catalog.find(f=>f.id===next.lastFishId),length:next.lastFish}:null,next.incidentSerial!==state.incidentSerial?next.incident:null,attempt)
 if(!watching)return null
 watching.turnDelta=next.turn-state.turn
 watching.result=next
 watchedTurn=!!watching.inWorld
 actor.root.visible=true
 return watching
}
function endWatch(){drag=null;watching?.dispose();watching=null;if(geo.unfinishedCloth)geo.unfinishedCloth.visible=true}
function fireside(menu,grillIndex){
 if(!state||watching||walking||blueprint||!(state.heat||state.embers))return
 daylight.set(state,true);drag=null;leisure.reset()
 document.body.classList.add('fireside')
 const exit=()=>{endWatch();document.body.classList.remove('fireside');if(menu)hud();audio()}
 try{
  watching=Fireside(env,state,idlePoint,exit,menu,grillIndex)
  if(!watching)exit()
  else CampBGM.action()
 }catch(e){exit();throw e}
}
let idlePoint=[-.36,1.88]
function openSpot(){
 if(!state)return [.38,.52]
 return Trail.idle(state)
}
// One orbit for camp, work and journeys. Manual changes persist on return.
function turnCamera(dx,dy,zoom=0){
 if(watching?.moment&&watching.first)watching.moment.turn(dx,dy)
 else if(walking)walking.moveView(dx,dy,zoom)
 else{
  az-=dx*.006
  el=max(.09,min(1.3,el+dy*.005))
  dist=max(5,min(23,dist+zoom*.006))
 }
 if(watching)watching.dirty=true
}
const actionView=()=>watching?.inWorld&&watching.orbit
// Pinch zooms and two fingers slide the camp view; the slide stays inside the
// plot and a double tap (or double click) brings the view back.
function zoomCamera(scale){
 if(ZoomLock.fixed||!(scale>0))return
 if(walking)walking.moveView(0,0,(1/scale-1)*600)
 else dist=max(5,min(23,dist/scale))
 if(watching)watching.dirty=true
}
function panCamera(dx,dy){
 if(watching||walking)return
 const k=dist*.0019,limit=(Layout.extent?.(state?.site||null)||7)+3
 pan.x=max(-limit,min(limit,pan.x-(cos(az)*dx-sin(az)*dy)*k))
 pan.z=max(-limit,min(limit,pan.z-(-sin(az)*dx-cos(az)*dy)*k))
}
canvas.onpointerdown=e=>{
 if(blueprint||!actionView()&&(watching||walking))return
 fingers.down(e);canvas.setPointerCapture(e.pointerId)
 drag=fingers.count===1?[e.clientX,e.clientY,e.clientX,e.clientY]:null
}
canvas.onpointermove=e=>{
 if(!fingers.has(e.pointerId))return
 const g=fingers.move(e)
 if(fingers.count>1){if(g){zoomCamera(g.scale);panCamera(g.dx,g.dy)}return}
 if(drag){turnCamera(e.clientX-drag[0],e.clientY-drag[1]);drag[0]=e.clientX;drag[1]=e.clientY}
}
const lift=e=>{
 if(!fingers.has(e.pointerId))return
 // A cancelled gesture or early loss of capture must never prime a double tap.
 const tap=e.type==='pointerup'&&drag&&!fingers.busy()&&Math.hypot(e.clientX-drag[2],e.clientY-drag[3])<8&&e.pointerType==='touch'
 fingers.up(e)
 const p=fingers.first();drag=fingers.count===1&&p?[p[0],p[1],p[0],p[1]]:null
 if(!tap){lastTap=0;return}
 if(lastTap&&performance.now()-lastTap<320&&!blueprint&&!walking){lastTap=0;returnView(true)}
 else lastTap=performance.now()
}
canvas.onpointerup=canvas.onpointercancel=lift
// A steep manual orbit can also be levelled without disturbing the zoom.
const homeView=document.createElement('button')
homeView.id='viewHome';homeView.type='button';homeView.hidden=true;homeView.textContent='視点を戻す'
function returnView(doubleTap=false){
 if(doubleTap&&!ZoomLock.fixed)reset()
 else{
  if(walking)walking.resetTilt()
  else{
   pan.x=pan.z=0
   if(doubleTap||el>=1)el=defaultTilt()
  }
  env.cameraGuard.reset()
 }
 if(watching)watching.dirty=true
 homeView.hidden=true
}
homeView.onclick=()=>returnView()
document.body.append(homeView)
// Tap the washing-up left after a meal to tidy it (user's ask, Dec 30): a
// marker over the pile opens a small choice that runs the usual tidy job, or
// says why it cannot be done now. Only in the camp view at the player's camp.
const dishTap=document.createElement('button'),dishMenu=document.createElement('div')
dishTap.id='dishTap';dishTap.type='button';dishTap.hidden=true;dishTap.setAttribute('aria-label','洗い物を片付ける');dishTap.setAttribute('aria-haspopup','true')
dishTap.innerHTML='<i></i><i></i>'
dishMenu.id='dishMenu';dishMenu.hidden=true
function refreshDishes(){
 dishes.sync(state,!blueprint)
 dishTap.classList.toggle('buzzing',!!state&&Game.flies(state)>0)
 if(!dishMenu.hidden&&state)dishChoice()
}
function dishChoice(){
 const old=Game.stale(state).length,why=Game.tidyReason(state,old?1:0),count=Game.dirty(state)+old
 dishMenu.innerHTML=CleanUI.flies(state)+'<b>'+(old?'古い料理と洗い物を片付ける':'洗い物 '+count+'点')+'</b>'+(why?'<p>'+why+'</p>':'<p>飲み水1L ・ 食器をまとめて洗う</p>')+'<button type="button" class="go" data-a="tidy" data-i="'+(old?1:0)+'"'+(why?' disabled':'')+'>片付ける</button>'
}
dishTap.onclick=()=>{if(dishMenu.hidden){dishChoice();dishMenu.hidden=false}else dishMenu.hidden=true}
dishMenu.addEventListener('click',e=>{if(e.target.closest('[data-a]'))dishMenu.hidden=true})
document.addEventListener('pointerdown',e=>{if(!dishMenu.hidden&&!e.target.closest('#dishMenu,#dishTap'))dishMenu.hidden=true},true)
document.body.append(dishTap,dishMenu)
// Washing hung out to dry (Dec 30): on the rope line, or laid on the shelter
// roof where there is none. Each cloth sits on the roof surface found by
// casting down onto that shelter, so tents, wooden roofs and cottages all
// carry it without floating or sinking.
const laundry={group:null,key:''}
function placeLaundry(){
 const d=state&&typeof Game.drying==='function'?Game.drying(state):null
 const hanging=document.body.classList.contains('watching')&&Journey.current?.action==='launder'
 const sig=state?[state.turn,state.drying?.from,state.layout,state.spotId||0,hanging,blueprint,roots.shelter?.uuid].join(':'):''
 if(sig===laundry.sig)return
 laundry.sig=sig
 const lineIndex=state?Layout.initial(state).findIndex(p=>p.type==='clothesLine'):-1
 const target=d&&d.spot===(state.spotId||0)&&!blueprint&&!hanging?(d.where==='rack'&&lineIndex>=0?roots['extra'+lineIndex]:roots.shelter):null
 const key=target?d.from+':'+target.uuid+':'+(lineIndex>=0):''
 if(key===laundry.key)return
 laundry.key=key
 if(laundry.group){scene.remove(laundry.group);laundry.group.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});laundry.group=null}
 if(!target)return
 const look=typeof Wardrobe!=='undefined'?Wardrobe.load():{}
 const colors=[look.jacket||'#3a7369','#f0dfbe',look.pants||'#424b50']
 target.updateWorldMatrix(true,true)
 const group=new T.Group(),box=new T.Box3().setFromObject(target),size=box.getSize(new T.Vector3()),mid=box.getCenter(new T.Vector3())
 const alongX=size.x>=size.z,span=Math.min(.62,(alongX?size.x:size.z)*.3)
 const cloth=(c,w,h)=>new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({color:c,roughness:.95,side:T.DoubleSide}))
 if(lineIndex>=0&&d.where==='rack'){
  colors.forEach((c,k)=>{
   const m=cloth(c,.46,k===1?.62:.5),o=(k-1)*span
   m.position.set(mid.x+(alongX?o:0),box.max.y-.06-m.geometry.parameters.height/2,mid.z+(alongX?0:o))
   m.rotation.y=alongX?0:Math.PI/2;group.add(m)
  })
 }else{
  // Look down over a grid on the roof and keep sloping spots that face the
  // camera, a little apart, so the cloths lie on the side the player sees.
  const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0),meshes=[],hits=[]
  target.traverse(o=>{if(o.isMesh&&o.visible)meshes.push(o)})
  for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){
   ray.set(new T.Vector3(mid.x+a*size.x*.18,box.max.y+1,mid.z+b*size.z*.18),down)
   const hit=ray.intersectObjects(meshes,false)[0]
   if(!hit?.face)continue
   const normal=hit.face.normal.clone().transformDirection(hit.object.matrixWorld)
   if(normal.y<0)normal.negate()
   if(normal.y<.25||normal.y>.97&&hit.point.y<box.max.y-.8)continue
   const facing=normal.dot(cam.position.clone().sub(hit.point).normalize())
   hits.push({point:hit.point,normal,facing})
  }
  hits.sort((p,q)=>q.facing-p.facing)
  const chosen=[]
  for(const h of hits)if(chosen.length<3&&chosen.every(c=>c.point.distanceTo(h.point)>.75))chosen.push(h)
  chosen.forEach((h,k)=>{
   const m=cloth(colors[k],.6,.48)
   m.position.copy(h.point).addScaledVector(h.normal,.02)
   m.lookAt(m.position.clone().add(h.normal));group.add(m)
  })
 }
 laundry.group=group;scene.add(group)
}
// Tarps go see-through while the camper is under them (user's ask, Dec 30),
// as the tent does: the same strength as the tent in the rain, easing in and
// out. Only the tarp fades, so the furniture and fire beneath stay solid.
// Height above the fire of the cloth that stands over it, so that the smoke
// gathers there and drifts out from under the edge instead of going through.
function fireLid(plan){
 const fire=plan.find(p=>p.type==='fire')
 if(!fire)return 0
 const over=plan.filter(p=>(p.type==='tarp'||p.type==='roof'||p.type==='fireStove')&&Layout.dimensions(p).every((n,i)=>abs(i?p.z-fire.z:p.x-fire.x)<n/2))
 return over.length?min(...over.map(p=>p.type==='tarp'?2.3:p.type==='roof'?2.05:1.85)):0
}
function fadeTarps(){
 const now=performance.now(),dt=Math.min(.1,(now-tarpClock)/1000);tarpClock=now
 if(!tarpList.length)return
 const {x,z}=actor.root.position
 tarpList.forEach(([p,i])=>{
  const mesh=geo['extra'+i]
  if(!mesh)return
  let f=tarpFade.get(mesh)
  const [w,d]=Layout.dimensions(p),under=Math.abs(x-p.x)<w/2&&Math.abs(z-p.z)<d/2
  if(!f){
   if(!under)return
   f={solid:mesh.material,fabric:new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide,transparent:true,depthWrite:false}),v:0}
   tarpFade.set(mesh,f)
  }
  // Leave a tarp alone while the rain refuge has its own fade on it.
  if(mesh.material!==f.solid&&mesh.material!==f.fabric)return
  f.v=Math.max(0,Math.min(1,f.v+(under?1:-1)*dt*3))
  f.fabric.opacity=1-.81*f.v
  mesh.material=f.v>.003?f.fabric:f.solid
  if(!f.v){tarpFade.delete(mesh);f.fabric.dispose()}
 })
}
const dishPoint=new T.Vector3()
function placeDishTap(){
 const plate=dishes.serving?.(0)
 const pile=dishes.at(0)||(plate?.userData.flies?plate:null)
 const open=pile?.visible&&playing&&!blueprint&&!watching&&!walking&&state&&!state.end&&
  document.body.matches('.play:not(.autoPlay,.roaming,.editing,.visiting,.watching,.quiet,.fireside,.mapping)')
 if(open){
  pile.getWorldPosition(dishPoint);dishPoint.y+=.12;dishPoint.project(cam)
  const r=canvas.getBoundingClientRect(),x=r.left+(dishPoint.x+1)*r.width/2,y=r.top+(1-dishPoint.y)*r.height/2
  const inside=dishPoint.z<1&&abs(dishPoint.x)<.92&&abs(dishPoint.y)<.92
  if(inside){
   dishTap.style.transform='translate('+Math.round(x-20)+'px,'+Math.round(y-44)+'px)'
   dishMenu.style.transform='translate('+Math.round(Math.min(innerWidth-196,Math.max(8,x-94)))+'px,'+Math.round(Math.max(8,y-150))+'px)'
   if(dishTap.hidden)dishTap.hidden=false
   return
  }
 }
 if(!dishTap.hidden){dishTap.hidden=true;dishMenu.hidden=true}
}
// Furniture due for care carries a marker of its own (neglect-ui.js).
function placeCareTaps(){
 NeglectUI.place(state,playing&&!blueprint&&!watching&&!walking&&state&&!state.end&&
  document.body.matches('.play:not(.autoPlay,.roaming,.editing,.visiting,.watching,.quiet,.fireside,.mapping)'),cam,canvas,dishPoint)
}
canvas.onlostpointercapture=lift
canvas.onwheel=e=>{e.preventDefault();if(!ZoomLock.fixed&&!blueprint&&(actionView()||!watching&&!walking))turnCamera(0,0,e.deltaY)}
canvas.ondblclick=()=>{if(!blueprint&&!walking) returnView(true)}
window.addEventListener('resize',mobile?scheduleResize:resize)
window.addEventListener('yaeiviewport',scheduleResize)
document.addEventListener('visibilitychange',visibility)
if(mobile){
 const input=e=>{if(e.type!=='pointermove'||e.buttons)lastInput=performance.now()}
 for(const name of ['pointerdown','pointermove','keydown','wheel'])document.addEventListener(name,input,{passive:true,capture:true})
}
if(mobile){
 // Read the final canvas size on the game frame, after native layout and
 // CSS safe-area changes settle. A late size change triggers another frame.
 const observer=new ResizeObserver(scheduleResize)
 observer.observe(canvas)
 window.addEventListener('pageshow',scheduleResize)
 window.visualViewport?.addEventListener('resize',scheduleResize)
 if(!nativeView()){
  // Browsers can update env(safe-area-inset-*) after the final resize.
  // Observe both corners so swapping the notch side also updates popovers.
  const insets=new ResizeObserver(()=>window.dispatchEvent(new Event('yaeiviewport')))
  for(const [x,y] of [['left','top'],['right','bottom']]){
   const corner=document.createElement('div')
   corner.style.cssText='position:fixed;top:0;left:0;visibility:hidden;pointer-events:none;width:var(--safe-'+x+');height:var(--safe-'+y+')'
   document.body.append(corner)
   insets.observe(corner)
  }
 }
}
if(nativeView()){
 window.addEventListener('yaeithermal',e=>{
  const level=e.detail
  if(Number.isInteger(level)&&thermalModes[level])thermal=thermalModes[level]
  visibility()
 })
}
const gestureFor=NeedGesture()
const finale=Loss.scene(cam,actor)
// Apply a cutaway only for the main camera draw. Never leave a shared
// material modified for rain, map editing, reflections or the next shot.
const screenFabric=new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide,
 transparent:true,opacity:.18,depthWrite:false})
function renderLife(solar,fine){
 faded.clear()
 for(const key of env.cameraGuard.cutaways){
  const mesh=geo[key]
  if(!mesh?.visible||mesh.material.transparent)continue
  faded.set(mesh,mesh.material)
  mesh.material=screenFabric
 }
 try{lensFX.render(solar,fine,thermal.fps<=15,!daylight.preview&&!watching?.throughEyes,!!landmarks.cave,watching?.detailFocus)}
 finally{
  for(const [mesh,material] of faded)mesh.material=material
 }
}
let occupied=false
function draw(stamp){
 frameRequest=null
 if(inactive())return
 requestFrame()
 // Throttle against the display timestamp, before CampTime applies game
 // speed. Even the slowest active cadence stays within walking's 90 ms step.
 let idle=false
 if(mobile){
  const elapsed=stamp-lastFrame
  const activeSpan=1000/thermal.fps
  if(elapsed+phaseError<activeSpan-4)return
  const resting=!playing||Tempo.paused||Journey.current?.paused||
   document.querySelector('dialog[open],#campShelf,#lifeCard,#tempoPanel:not([hidden]),#walkGuide:not([hidden])')
  const striding=(walking||watching)&&currentPose.walk>.01
  idle=!!resting||!striding&&!drag&&stamp-lastInput>5000
  const span=idle?max(activeSpan,1000/(resting?15:20)):activeSpan
  // Integer 16/17 ms display timestamps straddle a 33.33 ms budget.
  // Carry the remainder instead of dropping a third frame on every pair.
  if(span!==frameSpan){frameSpan=span;phaseError=0}
  const error=elapsed+phaseError-span
  if(error< -4)return
  phaseError=elapsed>span*1.8?0:min(span*.45,error)
  lastFrame=stamp
 }
 if(viewportDirty){viewportDirty=false;resize()}
 if(fieldNotes.busy)return
 const ms=travelTime(CampTime.now(stamp))
 sightDistance=undefined
 env.cameraGuard.cutaways.clear()
 if(regionView){const redraw=regionDirty;regionDirty=false;regionView(renderer,redraw);return}
 if(watching){
  const current=watching
  current.render=false;current.onFrame?.(ms)
  if(!current.inWorld||current!==watching||!current.render)return
 }
 if(!weather||document.getElementById('craft'))return
 const fine=ultra&&!thermal.pixels
 let t=ms/1000
 dishes.tick(t)
 breeze.value.set(t,.017+.007*(weather?.wind||0))
 const eyeLevel=playing&&campEyes&&!walking&&(!watching||!('first' in watching))&&!blueprint&&!state?.end&&!document.body.matches('.editing,.visiting,.fireside')
 actor.root.visible=!eyeLevel&&!blueprint&&(!watching?.throughEyes||!!watching?.moment)&&!document.body.classList.contains('editing')
 if(watching&&!muted)ambience?.(actor.root.position.x,actor.root.position.z,!!currentPose.walk)
 const gesture=Echoes.gesture()
 const atCamp=!walking&&!watching&&!blueprint&&!document.body.matches('.editing,.visiting,.autoPlay')
 const response=gestureFor(state,t,atCamp&&!gesture&&!document.body.matches('.quiet,.fireside')&&!document.querySelector('dialog[open],#lifeCard,#field,#craft'),!occupied)
 const sheltered=refuge.frame(t,atCamp,gesture||response)
 const greeting=atCamp&&!response&&!gesture&&!sheltered&&pets.gaze(t,...idlePoint)
 // Waiting out the rain is a stay like any other once the camper is dry.
 const dry=refuge.current,haven=sheltered&&!gesture&&!response&&dry?.rain&&dry.progress>=dry.duration?dry:null
 const relaxing=leisure.frame(state,t,haven?true:atCamp&&!sheltered&&!response&&!greeting,haven)||sheltered
 occupied=!!relaxing
 if(!walking&&!watching&&!relaxing){
 const [x,z]=idlePoint;actor.root.position.set(x,refuge.floorAt(x,z,ground(x,z))+.012,z)
 actor.root.rotation.y=state?.22+.2*sin(.67*t):-.25
 if(greeting)actor.root.rotation.y=.22+greeting.turn
 if(response?.plead){
  const a=Math.atan2(cam.position.x-x,cam.position.z-z)-actor.root.rotation.y
  actor.root.rotation.y+=Math.atan2(sin(a),cos(a))*response.turnToPlayer
 }
 if(!state?.end)actor.pose(t,state?{hat:state.bag.includes(8),look:.47*sin(.63*t),focus:.06+.075*cos(t),...gesture,...response,...greeting?.pose}:{lean:.04,focus:.03+.08*sin(.63*t),look:.57*sin(.52*t)})
 }
 let d=dist*(cam.aspect<1&&!playing?.79:1)*max(1,(cam.aspect<1?.91:playing?1:1.37)/cam.aspect)
 if(!playing&&cam.aspect<1)d=min(d,dist*.94)
 placeLaundry()
 swarm.frame(state,t,currentPose,!blueprint&&!walking&&!document.body.classList.contains('visiting'))
 fadeTarps()
 if(eyeLevel){
  // Use the camper's current position for idle and tent work. Keep the
  // orbit's distance and pan intact so switching back restores the view.
  const pos=actor.root.position,angle=actor.root.rotation.y+az-eyeYaw
  cam.position.copy(pos);cam.position.y+=1.59-(currentPose?.bendDown||0)*.56
  campAim.set(pos.x+sin(angle),cam.position.y+Math.tan(eyeTilt-el-.15),pos.z+cos(angle))
  cam.lookAt(campAim);env.sightline(campAim)
  placeDishTap();placeCareTaps()
 }else if(!watching&&!walking){
  cam.position.set(pan.x+d*cos(el)*sin(az),1.32+d*sin(el),pan.z+d*cos(el)*cos(az)+.43)
  campAim.set(pan.x,1.32,pan.z+.43)
  if(playing&&!blueprint&&!state?.end&&!document.body.classList.contains('editing'))
   env.cameraGuard.correct(campAim,cam.position,undefined,ZoomLock.fixed)
  cam.lookAt(campAim)
  placeDishTap()
  placeCareTaps()
  if(state?.end)finale(state,t)
  if(relaxing)focus.value.set(actor.root.position.x,actor.root.position.z)
  else focus.value.set(0,.43)
  env.sightline(campAim)
 }
 const grill=!!watching?.grill,cooking=!!watching?.cooking
 const live=!!roots.fire&&!watching?.sleeping&&(cooking||state?.heat||state?.embers||(!state?.bare&&!state?.putOut&&!weather.rain))
 fire.position.y=grill?.33:cooking?.39:.77;flameGlow.position.y=grill?.2:cooking?.35:.65
 let strength=grill?.22:cooking?.38:state?.heat?1.32:state?.embers?.27:1
 const closeFire=watching?.moment&&watching.first
 if(closeFire)strength=min(.74,strength)
 flameGlow.visible=live
 let pulse=1+.1*sin(t*11)+.057*cos(t*24)
 
 flameGlow.material.opacity=pulse*(closeFire?.2:.51)*strength
 for(let i=0;i<flames.length;i++){
  let u=(i*.618+t*(1.1+.36*cos(i)))%1,f=flames[i]
  f.visible=live;f.position.set(cos(i*17)*.32*(1-u)+u*.08*sin(t*9+i)+u*(weather.wind||0)*.029,(grill?.2:.22)+u*.88*strength,.29*sin(i*17)*(1-u))
  f.scale.set(.42*(1.16-u),(.62+.51*sin(u*PI))*(1.1-u*.82)*strength,1)
  f.material.opacity=(1-u)*(closeFire?.71:1.13);f.material.rotation=sin(i+t*8)*.32
 }
 fire.intensity=live?pulse*strength*8:0
 for(let i=0;i<smoke.length;i++){
  const f=smoke[i];f.visible=live&&!blueprint
  if(!f.visible)continue
  const u=(i*.618+t*.33)%1,shift=(weather.wind||.6)*u*u*.32
  f.position.copy(roots.fire.position).add(V(shift+.13*sin(8*u+2*t),.51+u*2.92,.12*cos(9*u+t)+shift*.38))
  const above=lid?f.position.y-roots.fire.position.y-lid+.2:0
  if(above>0){f.position.y-=above*.93;f.position.x+=above*1.5*cos(i*2.4);f.position.z+=above*1.5*sin(i*2.4)}
  f.scale.setScalar(.32+u*1.08)
  f.material.opacity=(.16+(state?.damp||0)*.002)*Math.pow(1-u,.84)
 }
 geo.water.position.y=.018*sin(t*1.5)
 for(let i=0;i<bits.length;i+=3){
 let u=(i*.618+t*.58)%1
 if(i<75&&live){bits[i]=roots.fire.position.x+.26*sin(i*34+t*3)+u*.32;bits[i+1]=roots.fire.position.y+.45+u*1.35;bits[i+2]=roots.fire.position.z+.24*cos(i*22+t)}
 else{bits[i]=6*cos(i*7.4+t*.14);bits[i+1]=2+1.88*sin(i+t*.49);bits[i+2]=5*sin(i*1.5+t*.13)}
 }
 sparks.attributes.position.needsUpdate=true
 if(rain.visible){
 for(let i=0;i<buf.length;i+=6){
 let y=8-((t*(snow?1.2:9)+i*3.31)%9),x=8*sin(i*737.42)-y*(weather.w===4?.52:.14)
 buf[i]=x;buf[i+1]=y;buf[i+2]=buf[i+5]=8*cos(i*3.1411+i*i)
 buf[i+3]=x+(snow?.03:.071);buf[i+4]=y-(snow?.045:.35)
 }
 drops.attributes.position.needsUpdate=true
 }
 if(walking&&!watching){walking.frame(ms);focus.value.set(actor.root.position.x,actor.root.position.z)}
 const steep=walking?walking.steep:el>=1
 const slid=!walking&&!watching&&Math.hypot(pan.x,pan.z)>.4
 const showHome=playing&&!state?.end&&!blueprint&&!document.body.classList.contains('editing')&&
  (!watching||actionView()&&!watching.throughEyes)&&(steep||slid)
 if(homeView.hidden!==!showHome)homeView.hidden=!showHome
 if(mobile&&!blueprint){
  // Roaming normally requests a new shadow for every step. Decouple this
  // expensive pass from both camera movement and accelerated game time.
  if(stamp-lastShadow>=max(thermal.shadowMs,idle?200:0))renderer.shadowMap.needsUpdate=true
  if(renderer.shadowMap.needsUpdate)lastShadow=stamp
 }else if((!walking||watching)&&!blueprint&&Math.floor(ms/(ultra?45:85))!==previousShadow){
  previousShadow=Math.floor(ms/(ultra?45:85));renderer.shadowMap.needsUpdate=true
 }
 let solar=null,title=''
 // The 3D layout preview can be over 30 m from its subject on a phone.
 // It needs the same light and subject-relative visibility as camp life.
 if(playing&&!blueprint){
  title=daylight.frame(ms,weather,watching)
  solar=daylight.settings
 }
 if(!blueprint&&(!playing||!daylight.preview))daylight.air(sightDistance??cam.position.distanceTo(actor.root.position))
 const timeText=document.getElementById('solarTime')
 if(timeText&&timeText.textContent!==title)timeText.textContent=title
 landmarks.frame(t,actor.root.position,blueprint)
 if(playing)oldRoad.frame(t,actor.root.position,blueprint)
 gemShelves?.frame(t)
 rain.visible=weather.rain>0&&!landmarks.cave
 if(rain.visible)clipRain?.(buf,rain.position)
 if(playing&&solar){
  const daylight=Math.min(1,Math.max(0,solar.altitude*4))*(1-solar.cloud)
  sun.intensity*=1+daylight*.19
  sky.intensity*=1-daylight*.10
  if(lamp.visible){
   // Adapt the existing light and its halo to the actual sun elevation,
   // including between actions, without adding lights or a bloom pass.
   const dusk=1-min(1,max(0,(solar.altitude+.09)*3.6))
   const dim=max(dusk,solar.cloud*.48)
   const small=Game.hasTent(state)&&!state.built.includes(0)
   const power=small?7.6:9+(state.bag.includes(5)?6:0)
   lamp.intensity=.16+power*dim*dim
   lampGlow.material.opacity=.12+.79*dim
   lampGlow.scale.setScalar((small?.77:1.23)*(1+.84*dim))
  }
  if(landmarks.cave){
   sky.intensity*=.54
   sun.intensity*=.52
   if(Game.hasTent(state))lamp.intensity=Math.max(5.4,lamp.intensity)
  }else if(state?.site?.cave)lamp.intensity=1.8
 }
 lighting.frame(t,blueprint,currentPose)
 nature.frame(fine,actor.root.position,weather,blueprint,solar,state?Game.season(state):0,trimmed)
 fieldNotes.frame({at:actor.root.position,area:biome,state,weather,solar,time:t,ultra:fine,visible:playing&&!blueprint&&!document.body.matches('.editing,.grilling'),waterY:state?outdoors.waterY():0})
 wonders.frame(state,t,!!state&&!blueprint&&!walking&&(!watching||document.body.classList.contains('fireside'))&&!document.body.matches('.editing,.visiting,.grilling'))
 lightFX.frame(state,actor,solar,t,fine,blueprint,landmarks)
 pets.frame(state,t,atCamp,walking&&!document.body.classList.contains('visiting'),watching)
 friend?.frame(playing&&!blueprint)
 const loom=geo.unfinishedCloth
 if(loom?.userData.onSeat&&loom.parent){
  const pos=actor.root.position,place=loom.parent.position
  loom.visible=!(watching?.weaving||actor.root.visible&&Math.hypot(pos.x-place.x,pos.z-place.z)<.39)
 }
 if(playing&&!blueprint&&!regionView&&actor.root.visible)refuge.updateRoof(actor.root.position.x,actor.root.position.z)
 else refuge.restoreRoof()
 if(blueprint)renderer.render(scene,planCam)
 else{
  renderLife(solar,fine)
  if(watching?.photoReady)watching.takePhoto?.(canvas,cam,actor)
 }
 Thought.frame(cam,actor.root,state,t,!walking&&!watching&&!blueprint,currentPose)
}
reset();quality(ultra);requestFrame()
function rememberCamera(){
 const view={az,el,dist}
 return ()=>{
  az=view.az;el=view.el;dist=view.dist
  env.campView()
 }
}
return {toggleEyes,get campEyes(){return campEyes},refreshDishes,piles:()=>{if(state&&!blueprint){stock.sync(state,Layout.initial(state));renderer.shadowMap.needsUpdate=true}},meteor:()=>CampMeteor(scene,cam),friend,rememberCamera,stockInfo,canMow:()=>!!Mowing.route(state,idlePoint,outdoors.trees,stockInfo()),oldRoad,thumbnail,buildView,fieldNotes,fireside,outfit:settings=>actor.outfit(settings),postcard:()=>CampPhotos(env,state,parts,az,el,idlePoint,currentPose),dayView:daylight.view,visit(base,leave){
 if(watching||walking)return
 set(base.map,base)
 walking=outdoors;walking.start(leave)
},get ultra(){return ultra},cameraState:()=>({az,el,dist,x:pan.x,z:pan.z}),quality,explore(){if(!walking&&state&&!state.end&&!Skills.raining(state)){walking=outdoors;walking.start()}},canReachKitchen:(i,packed)=>!!Kitchen.stations(state,i,packed,idlePoint),canReachFire:()=>!!Trail.hearth(state,idlePoint),canProcess:()=>!Skills.raining(state)||!!refuge.current?.rain,canReachSpa:i=>SpaAction.canReach(state,i,idlePoint),watch,endWatch,set,reset,resize,editView,alignPlan:editFrustum,region(fn){regionView=fn},overview(){az=.48;el=.72;dist=cam.aspect<1?17:20}}
}
