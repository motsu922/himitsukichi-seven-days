// High detail close range scenery. Blades are instanced around the subject,
// with world-space seeds so a journey home passes the very same plants.
function Nature({scene,cam,ground,sun,breeze,covered}){
 const T=THREE,{floor,sin,cos,max,min,hypot}=Math
 const skyUniforms={light:{value:new T.Vector3()},clock:breeze,base:{value:new T.Color()},cloud:{value:0}}
 const dome=new T.Mesh(new T.SphereGeometry(112,40,24),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:skyUniforms,
  vertexShader:`varying vec3 ray;
   void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 ray;
   uniform vec3 light,base;
   uniform vec2 clock;
   uniform float cloud;
   float hash(vec2 p){
    vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));
    v+=dot(v,v.yzx+33.33);
    return fract((v.x+v.y)*v.z);
   }
   float noise(vec2 p){
    vec2 a=floor(p),b=fract(p);
    b=b*b*(3.-2.*b);
    return mix(mix(hash(a),hash(a+vec2(1.,0.)),b.x),mix(hash(a+vec2(0.,1.)),hash(a+vec2(1.)),b.x),b.y);
   }
   float fbm(vec2 p){
    float c=0.,a=.51;
    for(int j=0;j<5;j++){
     c+=noise(p)*a;
     p=mat2(1.62,1.26,-1.26,1.62)*p+7.13;
     a*=.5;
    }
    return c;
   }
   void main(){
    vec3 d=normalize(ray);
    float u=max(0.,d.y),alignment=max(0.,dot(light,d));
    float day=smoothstep(-.19,.09,light.y);
    vec3 sky=mix(base,base*vec3(.24,.5,.95),smoothstep(.0,.67,u));
    vec2 p=d.xz/(u+.09)*1.6+vec2(.009,.004)*clock.x;
    float n=fbm(p);
    float c=smoothstep(.46-cloud*.18,.73,n)*smoothstep(0.,.27,u);
    sky=mix(sky,mix(base*.64,vec3(.98,.95,.88),day*(1.-.7*cloud)*n),c);
    float amber=1.-smoothstep(.05,.46,light.y);
    float sun=pow(alignment,12.)*.31+pow(alignment,170.)*.61+pow(alignment,630.)*.84;
    vec3 glow=mix(vec3(1.,.9,.65),vec3(1.,.46,.1),amber);
    sky+=glow*sun*(1.-cloud*.93)*(1.-c*.65)*day;
    sky=mix(sky,vec3(1.8,1.1,.72),smoothstep(.99916,.99931,alignment)*(1.-cloud*.82)*(1.-c*.48));
    float stars=pow(hash(floor(d.xy*390.+d.z*52.)),250.);
    sky+=vec3(.8,.88,1.)*stars*(1.-day)*(1.-cloud)*smoothstep(.01,.53,u);
    sky+=vec3(.86,.93,1.)*smoothstep(.99956,.99969,-dot(light,d))*(1.-day)*(1.-cloud);
    float ridge=.01+fbm(d.xz*6.)*.15;
    float ridge2=-.048+fbm(d.zx*9.)*.134;
    sky=mix(sky,base*vec3(.51,.62,.74),.89*(1.-smoothstep(ridge-.003,ridge+.002,d.y)));
    sky=mix(sky,base*vec3(.3,.43,.54),.83*(1.-smoothstep(ridge2-.003,ridge2+.002,d.y)));
    sky=mix(sky,base,1.-smoothstep(-.08,.018,d.y));
    gl_FragColor=vec4(sky,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 }))
 dome.frustumCulled=false;dome.renderOrder=10;scene.add(dome)
 const tints=['#708532','#50672a','#9e9c43','#727f38','#485e2c','#336342']
 let seed=3452
 const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const v=[],colors=[],color=new T.Color()
 function vertex(p,light){
  v.push(...p)
  colors.push(color.r*light,color.g*light,color.b*light)
 }
 // Curving, tapered ribbons. Lighting falls off towards the roots.
 for(let i=0;i<13;i++){
  const a=i*2.4,x=cos(a),z=sin(a),h=.14+rand()*.28,spread=.035+rand()*.14
  const lean=rand()*.32,width=.008+rand()*.016
  color.set(tints[floor(rand()*tints.length)])
  const blade=(u,f)=>{
   const r=spread+lean*(u*u+.24*u)
   return [x*r+z*width*f,h*u-.042-.08*u*u*(lean/.32),z*r-x*width*f]
  }
  const p=blade(0,1),q=blade(0,-1),r=blade(.56,.65),s=blade(.56,-.65),tip=blade(1,0)
  vertex(p,.31);vertex(q,.31);vertex(r,.92)
  vertex(q,.31);vertex(s,1.02);vertex(r,.92)
  vertex(r,.92);vertex(s,1.02);vertex(tip,1.65)
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(v,3));geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geometry.computeVertexNormals()
 const grassMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 const eye={value:new T.Vector2()}
 grassMat.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{breeze,eye})
  shader.vertexShader='uniform vec2 breeze,eye;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   vec2 xz=instanceMatrix[3].xz;
   float falloff=1.-smoothstep(9.,12.,distance(xz,eye));
   transformed*=falloff;
   transformed.x+=breeze.y*3.4*transformed.y*(sin(dot(xz,vec2(.77,.43))+1.8*breeze.x)+.5*cos(xz.y*2.7+breeze.x*3.4));
   vColor.rgb*=.74+.35*abs(sin(xz.x*2.31+xz.y));
  `)
 }
 const grass=new T.InstancedMesh(geometry,grassMat,4000)
 grass.frustumCulled=false;grass.receiveShadow=true;grass.count=0;scene.add(grass)
 const matrix=new T.Matrix4(),scale=new T.Vector3()
 let key='',area,sea
 function reset(id,y){area=id;sea=y;key=''}
 function frame(ultra,at,weather,flat,solar){
  dome.visible=!flat
  grass.visible=ultra&&!flat&&area!==2&&!document.body.classList.contains('editing')
  if(flat)return
  dome.position.copy(cam.position)
  skyUniforms.base.value.copy(scene.background)
  skyUniforms.light.value.copy(solar?.direction||sun.position).normalize()
  skyUniforms.cloud.value=weather.w>0?.5+weather.rain*.005:.02
  if(!grass.visible)return
  const a=Math.round(at.x/4),b=Math.round(at.z/4)
  eye.value.set(at.x,at.z)
  if(key===a+','+b)return
  key=a+','+b
  let count=0
  for(let i=4*a-14;i<=4*a+14;i++)for(let j=4*b-14;j<=4*b+14;j++){
   seed=Math.imul(i+22151,432893)^Math.imul(j+2417,987773)
   const clusters=1+floor(rand()*7)
   for(let k=0;k<clusters;k++){
    const x=i+rand(),z=j+rand(),f=rand(),angle=rand()*6.283
    const dist=hypot(x,z)
    if(covered?.(x,z)||dist<3.2+.43*sin(z*5)||dist<9&&z>0&&Math.abs(x-1.6*sin(z))<.92)continue
    const y=ground(x,z)
    if(y<sea+.045||area===1&&y<sea+4&&f<.8)continue
    const h=(.39+f*.68)*(.88+.27*cos(.73*x+sin(1.32*z)))
    matrix.makeRotationY(angle).scale(scale.set(.55+f*.65,h,.55+f*.65)).setPosition(x,y,z)
    grass.setMatrixAt(count++,matrix)
   }
  }
  grass.count=count;grass.instanceMatrix.needsUpdate=true
 }
 return {frame,reset}
}
