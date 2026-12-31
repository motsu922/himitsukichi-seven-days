// All distances are metres. Keep the eye focus and scattering independent of
// exposure, the drawing buffer resolution and the simulation clock.
function ForestLens(T,renderer,scene,cam,sun,actor,mobile,light){
 const {min,max}=Math
 const size=new T.Vector2(),eye=new T.Vector3(),focal=new T.Vector3()
 const geo=new T.BufferGeometry(),quad=new T.Scene(),screen=new T.OrthographicCamera(-1,1,1,-1,0,1)
 geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
 const u={
  packedShadow:{value:null},gapMap:{value:null},rays:{value:null},picture:{value:null},depthMap:{value:null},
  grove:light.grove,groveCenter:light.groveCenter,fromSun:{value:new T.Matrix4()},
  rawAir:{value:null},airPixel:{value:new T.Vector2()},startZ:{value:0},
  invProjection:{value:cam.projectionMatrixInverse},toSun:{value:new T.Matrix4()},
  lightDirection:{value:new T.Vector3()},energy:{value:new T.Vector3()},
  pixels:{value:new T.Vector2()},planes:{value:new T.Vector2()},focusZ:{value:0},aperture:{value:0},
  reach:{value:0},farBlur:{value:new T.Vector2()},slices:{value:0}
 }
 function material(source){
  return new T.ShaderMaterial({
   uniforms:u,depthTest:false,depthWrite:false,blending:T.NoBlending,toneMapped:false,
   vertexShader:'varying vec2 screenUV; void main(){screenUV=position.xy*.5+.5;gl_Position=vec4(position,1.);}',
   fragmentShader:'varying vec2 screenUV;\n'+source
  })
 }
 // In light space, look for clear pixels surrounded by other rays that hit
 // branches. Their first blocker gives the start of the illuminated volume.
 // Do this only when the game's existing directional shadow is refreshed.
 const openings=material(`
  #include <packing>
  uniform sampler2D packedShadow,grove;
  uniform vec2 groveCenter;
  uniform mat4 fromSun;
  float blocker(vec2 shift){
   return unpackRGBAToDepth(texture2D(packedShadow,screenUV+shift/22.));
  }
  void main(){
   float here=blocker(vec2(0.));
   vec4 ring=vec4(blocker(vec2(.38,.13)),blocker(vec2(-.13,.38)),blocker(vec2(-.38,-.13)),blocker(vec2(.13,-.38)));
   vec4 limb=vec4(blocker(vec2(.46,.87)),blocker(vec2(-.87,.46)),blocker(vec2(-.46,-.87)),blocker(vec2(.87,-.46)));
   vec4 nearWeight=smoothstep(vec4(.034),vec4(.094),here-ring);
   vec4 farWeight=smoothstep(vec4(.056),vec4(.145),here-limb);
   float coverage=dot(nearWeight,vec4(.33))+dot(farWeight,vec4(.18));
   float entry=(dot(nearWeight,ring)*.33+dot(farWeight,limb)*.18)/max(.0001,coverage);
   vec3 branch=(fromSun*vec4(screenUV,entry,1.)).xyz;
   vec2 tint=texture2D(grove,(branch.xz-groveCenter)/51.2+.5).bg;
   float forest=smoothstep(.004,.095,tint.x-tint.y);
   gl_FragColor=vec4(here,entry,forest*min(1.,coverage),1.);
  }`)
 // March in camera space at reduced resolution. Each channel accumulates
 // one more depth interval. Read the integral at the actual surface depth,
 // so a bright patch of sky cannot bleed through a foreground silhouette.
 const scatter=material(`
  uniform sampler2D gapMap;
  uniform mat4 invProjection,toSun;
  uniform float reach,slices,startZ;
  uniform vec3 lightDirection;
  void main(){
   vec4 v=invProjection*vec4(screenUV*2.-1.,1.,1.);
   vec3 ray=v.xyz/(-v.z);
   vec3 origin=toSun[3].xyz;
   float stepZ=reach/slices;
   vec3 stride=mat3(toSun)*ray*stepZ;
   float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
   float total=0.;
   vec4 sum=vec4(0.);
   vec3 s=origin+stride*(startZ/stepZ+.04+.92*noise);
   for(int k=0;k<4;k++){
    for(int j=0;j<12;j++){
     if(float(j)*4.>=slices)break;
     vec4 info=texture2D(gapMap,s.xy);
     float edge=max(abs(s.x-.5),abs(s.y-.5));
     float fade=1.-smoothstep(.37,.494,edge);
     float travel=max(0.,s.z-info.g)*35.9;
     float trans=smoothstep(-.003,.007,info.r-s.z)*smoothstep(0.,.72,travel);
     float weight=info.b*fade*trans*exp2(-.245*travel);
     float d=startZ+(float(k)*.25+(float(j)+.5)/slices)*reach;
     total+=weight*smoothstep(.25,1.9,d)*(1.-smoothstep(12.,26.,d));
     s+=stride;
    }
    sum[k]=total;
   }
   float mu=clamp(dot(normalize(ray),lightDirection),0.,1.);
   float phase=.59+.59*mu*mu+1.69*pow(mu,9.);
   gl_FragColor=clamp(sum*stepZ*length(ray)*phase*.24,0.,1.);
  }`)
 // Filter the four integrals together before depth reconstruction. Blurring
 // the final composite would also blur the edges of branches and people.
 const smooth=material(`
  uniform sampler2D rawAir;
  uniform vec2 airPixel;
  void main(){
   vec2 d=airPixel*.79;
   vec4 near=texture2D(rawAir,screenUV+d)+texture2D(rawAir,screenUV-d)+
     texture2D(rawAir,screenUV+vec2(d.x,-d.y))+texture2D(rawAir,screenUV-vec2(d.x,-d.y));
   vec2 r=airPixel*1.68;
   vec4 far=texture2D(rawAir,screenUV+vec2(r.x,0.))+texture2D(rawAir,screenUV-vec2(r.x,0.))+
     texture2D(rawAir,screenUV+vec2(0.,r.y))+texture2D(rawAir,screenUV-vec2(0.,r.y));
   gl_FragColor=near*.18+far*.07;
  }`)
 const composite=material(`
  uniform sampler2D rays,picture,depthMap;
  uniform vec2 pixels,planes,farBlur;
  uniform float focusZ,aperture,reach,startZ;
  uniform vec3 energy;
  float metres(vec2 at){
   float z=texture2D(depthMap,at).x;
   return planes.x*planes.y/(planes.y-z*(planes.y-planes.x));
  }
  float chroma(vec3 c){
   return max(max(c.r,c.g),c.b)-min(min(c.r,c.g),c.b);
  }
  vec3 throughLens(vec2 uv,float z,vec3 sharp){
   // Thin-lens circle of confusion. At the plane through the two pupils
   // its radius is zero. A tiny tolerance keeps both eyes and cheeks crisp.
   float coc=abs(z-focusZ)/max(z,.01);
   // First person has no portrait aperture. Ease in optical softness
   // behind the subject even there, without tinting the view.
   float farMix=smoothstep(8.,28.,z-farBlur.x);
   float radius=min(9.,max(max(0.,coc-.026)*aperture,farMix*farBlur.y));
   if(radius<.48)return sharp;
   vec2 arm=vec2(.0,1.);
   mat2 rotate=mat2(-.737369,.675490,-.675490,-.737369);
   float den=1.;
   vec3 sum=sharp;
   float spread=chroma(sharp);
   const int taps=${mobile?8:16};
   for(int i=0;i<taps;i++){
    arm=rotate*arm;
    float r=sqrt((float(i)+.5)/float(taps));
    vec2 q=uv+arm*pixels*(r*radius);
    float sampleZ=metres(q);
    // Stop the in-focus camper from being dragged into the blurred trees.
    float w=smoothstep(-.09,.06,(sampleZ-z)/max(1.,z)+.045);
    if(z<focusZ&&aperture>0.)w=1.-smoothstep(.015,.18,(sampleZ-z)/max(.45,z));
    vec3 sampleColor=texture2D(picture,q).rgb;
    sum+=sampleColor*w;
    spread+=chroma(sampleColor)*w;
    den+=w;
   }
   // Optical mixing of sky and foliage can wash out the greens. Recover
   // only chroma lost by averaging, bounded to avoid boosting grey edges.
   vec3 blurred=sum/den;
   float gain=clamp(spread/max(.001,chroma(sum))-1.,0.,.35)*farMix;
   blurred=max(vec3(0.),blurred+(blurred-vec3(dot(blurred,vec3(.2126,.7152,.0722))))*gain);
   return mix(sharp,blurred,smoothstep(.48,1.35,radius));
  }
  void main(){
   vec2 uv=screenUV;
   float z=metres(uv);
   vec3 color=texture2D(picture,uv).rgb;
   if(aperture>0.||farBlur.y>0.)color=throughLens(uv,z,color);
   if(reach>0.){
    vec4 volume=texture2D(rays,uv);
    vec4 portion=clamp(vec4((z-startZ)*4./reach)-vec4(0.,1.,2.,3.),0.,1.);
    float light=dot(volume-vec4(0.,volume.rgb),portion)*smoothstep(.45,2.4,z);
    // Keep distinct shafts through canopy gaps, suppress diffuse light
    // that otherwise lifts all shaded surfaces together.
    light*=mix(.12,1.,smoothstep(.03,.38,light));
    color+=energy*light*(1.-.72*min(vec3(1.),color));
   }
   gl_FragColor=vec4(color,1.);
   #include <colorspace_fragment>
  }`)
 const plane=new T.Mesh(geo,composite)
 plane.frustumCulled=false;quad.add(plane)
 let target,gaps,volume,filtered,previousMap,active=true
 function draw(shader,destination){
  plane.material=shader
  renderer.setRenderTarget(destination)
  renderer.render(quad,screen)
 }
 function cleanup(){
  for(const rt of [target,gaps,volume,filtered])rt?.dispose()
  target=gaps=volume=filtered=previousMap=null
  u.picture.value=u.depthMap.value=u.gapMap.value=u.rays.value=u.packedShadow.value=u.rawAir.value=null
 }
 function render(solar,fine,limited,focus=true,indoors=false,detail){
  if(!active||!solar||limited||!renderer.capabilities.isWebGL2){
   if(target&&limited)cleanup()
   renderer.render(scene,cam);return
  }
  renderer.getDrawingBufferSize(size)
  const x=size.x,y=size.y
  if(x<=1||y<=1)return
  const old=renderer.getRenderTarget(),reset=renderer.info.autoReset
  try{
   if(!target){
    const depthTexture=new T.DepthTexture(x,y,T.UnsignedIntType)
    target=new T.WebGLRenderTarget(x,y,{depthTexture,samples:mobile?0:2})
    target.texture.colorSpace=T.SRGBColorSpace
   }
   target.setSize(x,y)
   const update=renderer.shadowMap.needsUpdate
   renderer.setRenderTarget(target)
   renderer.render(scene,cam)
   // Keep the scene and its post-processing together in renderer.info.
   renderer.info.autoReset=false
   u.planes.value.set(cam.near,cam.far);u.pixels.value.set(1/x,1/y)
   u.picture.value=target.texture;u.depthMap.value=target.depthTexture
   actor.eyePoint(eye)
   // In a food close-up the working surface and the fingers share the
   // focus plane. Stop down while the camera glides in from the face.
   if(detail)eye.lerp(detail.at,detail.amount)
   eye.applyMatrix4(cam.matrixWorldInverse)
   const distance=-eye.z
   focal.copy(eye).applyMatrix4(cam.projectionMatrix)
   u.focusZ.value=max(.18,distance)
   const portrait=focus&&actor.root.visible&&actor.eyesVisible()&&distance>cam.near+.09&&Math.abs(focal.x)<1.03&&Math.abs(focal.y)<1.08
   u.aperture.value=portrait?min(13,y*(fine?.008:.0065)*min(1.6,5/max(3,distance)+.36)*44/cam.fov):0
   if(detail)u.aperture.value*=1-.91*detail.amount
   u.farBlur.value.set(portrait?distance:solar.subjectRange,indoors?0:min(6,y*(fine?.007:.0055))*solar.clarity)
   const map=sun.shadow.map?.texture
   const power=indoors?0:min(1,max(0,solar.altitude*8))*(1-solar.cloud)**2
   u.reach.value=0
   if(power>.03&&map){
    const n=mobile?192:320
    if(!gaps){
     gaps=new T.WebGLRenderTarget(n,n,{depthBuffer:false})
     volume=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
     filtered=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
    }
    if(update||previousMap!==map){
     u.packedShadow.value=map
     u.fromSun.value.copy(sun.shadow.matrix).invert()
     draw(openings,gaps);previousMap=map
    }
    const scale=min(.5,Math.sqrt((mobile?33500:fine?122000:65000)/(x*y)))
    volume.setSize(Math.ceil(scale*x),Math.ceil(scale*y))
    u.gapMap.value=gaps.texture
    u.toSun.value.multiplyMatrices(sun.shadow.matrix,cam.matrixWorld)
    u.lightDirection.value.subVectors(sun.position,sun.target.position).transformDirection(cam.matrixWorldInverse)
    const toCentre=cam.position.distanceTo(sun.target.position)
    u.startZ.value=max(0,toCentre-13)
    u.reach.value=max(10,max(16,min(26,toCentre+12))-u.startZ.value)
    u.slices.value=mobile?24:fine?48:32
    u.energy.value.set(sun.color.r,sun.color.g,sun.color.b).multiplyScalar(power*(.53-.23*solar.clarity))
    draw(scatter,volume)
    filtered.setSize(volume.width,volume.height)
    u.rawAir.value=volume.texture;u.airPixel.value.set(1/volume.width,1/volume.height)
    draw(smooth,filtered);u.rays.value=filtered.texture
   }else previousMap=null
   draw(composite,old)
  }catch(error){
   active=false;renderer.setRenderTarget(old);cleanup()
   console.warn('Camera effects unavailable',error)
   renderer.render(scene,cam)
  }finally{renderer.info.autoReset=reset;renderer.setRenderTarget(old)}
 }
 return {render,cleanup}
}
