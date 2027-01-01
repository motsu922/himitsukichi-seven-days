// A second camera above the forest canopy. The sky uses screen coordinates so
// the sun, mountain pass and helicopter stay in frame on both phone orientations.
function createDawn(T,renderer){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(42,1,.1,360)
 const sunUV=new T.Vector2(.725,.537),factor=2*Math.tan(cam.fov*Math.PI/360)
 const uniforms={uSun:{value:sunUV},clock:{value:0},aspect:{value:1}}
 const sky=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  depthWrite:false,depthTest:false,uniforms,
  vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}`,
  fragmentShader:`varying vec2 v;uniform vec2 uSun;uniform float clock,aspect;
   float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
   float n(vec2 p){
    vec2 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);
   }
   float fb(vec2 p){return .52*n(p)+.26*n(p*2.12)+.15*n(p*4.36)+.07*n(p*8.85);}
   void main(){
    vec2 d=(v-uSun)*vec2(aspect,1.);float r=length(d);
    float u=clamp((v.y-.47)*1.83,0.,1.);
    vec3 c=mix(vec3(1.,.65,.34),vec3(1.,.48,.38),smoothstep(.03,.28,u));
    c=mix(c,vec3(.408,.405,.593),smoothstep(.16,.8,u));
    c=mix(c,vec3(.108,.235,.39),smoothstep(.64,1.,u));
    vec2 uv=vec2((v.x-.5)*aspect,v.y);
    vec2 q=uv*vec2(4.,22.)+vec2(clock*.017,1.);
    q.y+=2.2*n(uv*3.);
    float cl=fb(q+fb(q*.58));
    float lit=smoothstep(.34,.66,cl)*(1.-smoothstep(.47,.95,v.y));
    vec3 tint=mix(vec3(1.,.76,.49),vec3(.43,.28,.41),smoothstep(.46,.78,cl)+u*.18);
    c=mix(c,tint,lit*.79);
    c+=vec3(.23,.14,.13)*smoothstep(.61,.86,fb(q*vec2(1.8,2.6)-1.))*u;
    float rays=.84+.16*n(vec2(atan(d.y,d.x)*26.,clock*.018));
    c+=vec3(1.,.71,.27)*(.54*exp(-5.*r)+.52*exp(-16.*r))*rays;
    float disk=.043*min(aspect*1.58,1.);
    c=mix(c,vec3(1.,.994,.892),1.-smoothstep(disk,disk+.002,r));
    c+=vec3(.28,.21,.14)*exp(-55.*r)*.85;
    gl_FragColor=vec4(c+(hash(gl_FragCoord.xy)-.5)*.008,1.);
   }`
 }))
 sky.renderOrder=-1000;sky.frustumCulled=false;scene.add(sky)
 const landscape=new T.Group();scene.add(landscape)
 const mountainMaterial=new T.ShaderMaterial({vertexColors:true,side:T.DoubleSide,uniforms,
  vertexShader:`varying vec3 shade;varying vec2 v;void main(){
   shade=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   v=gl_Position.xy/gl_Position.w*.5+.5;}`,
  fragmentShader:`varying vec3 shade;varying vec2 v;uniform vec2 uSun;uniform float aspect;
   void main(){vec2 d=(v-uSun)*vec2(aspect,1.);float r=length(d);
    gl_FragColor=vec4(shade+vec3(1.,.57,.25)*(.63*exp(-r*7.)+.42*exp(-r*23.)),1.);}`
 })
 let aspect=0
 function hills(){
  for(const child of landscape.children)child.geometry.dispose()
  landscape.clear()
  const palette=[[.84,.52,.45],[.65,.39,.42],[.46,.31,.39],[.28,.24,.32],[.16,.18,.24],[.058,.117,.16]]
  let seed=632
  const ran=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
  for(let j=0;j<6;j++){
   const xyz=[],colors=[],distance=245-j*31,scale=distance*factor
   function v(x,h,l=0,depth=distance){
    xyz.push((x-.5)*scale*aspect,h*scale,-depth)
    const c=palette[j];colors.push(c[0]+l,c[1]+l*.78,c[2]+l*.48)
   }
   const count=660
   const height=x=>-.034*j-.022+.096*Math.abs(x-.66)+.029*Math.sin(x*15+j*3.4)
    +.02*Math.cos(x*29+j)+.011*Math.sin(59*x+j*11)+.004*Math.cos(167*x)+.003*Math.sin(413*x+j)
   for(let i=0;i<count;i++){
    const x=i/count,b=(i+1)/count,y=height(x),h=height(b),lum=.13-j*.014
    v(x,y);v(b,h);v(x,y-.18,lum);v(x,y-.18,lum);v(b,h);v(b,h-.18,lum)
    v(x,y-.18,lum);v(b,h-.18,lum);v(x,-1,lum);v(x,-1,lum);v(b,h-.18,lum);v(b,-1,lum)
    if(j<2||ran()>.54)continue
    const treeH=(.002+.0025*(j-2)**2)*(.37+ran())*(j===5&&Math.abs(.5-x)>.35?3.7:1)
    const r=treeH*.17/aspect
    for(let k=0;k<3;k++){
     const w=r*(.57+.29*k),z=y+treeH*(1-k*.24)
     v(x-w,z-treeH*.56,-.019,distance-.45);v(x,z,-.019,distance-.45);v(x+w,z-treeH*.56,-.019,distance-.45)
    }
   }
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
   geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
   landscape.add(new T.Mesh(geo,mountainMaterial))
  }
 }
 const heli=ZRescue.create();scene.add(heli)
 const rim=new T.DirectionalLight(0xffc784,4.5);rim.position.set(5,4,-6)
 const soft=new T.DirectionalLight(0xffe0b9,1.7);soft.position.set(-6,4,3)
 scene.add(new T.HemisphereLight(0xfff0dc,0xc19485,1.36),rim,soft)
 return function draw(t,ratio){
  if(ratio!==aspect){
   aspect=ratio;cam.aspect=aspect;cam.updateProjectionMatrix();uniforms.aspect.value=aspect;hills()
  }
  uniforms.clock.value=t
  sunUV.y=.518+.047*(1-Math.exp(-t*.22))
  const approach=1-Math.exp(-t*.48)
  const distance=(58-33*approach)/Math.min(1,aspect*1.13)
  const left=.174+.232*approach+.023*Math.sin(t*.46)+.11*Math.max(0,1.15-aspect)
  const y=.173+.036*Math.sin(.7*t)*Math.exp(-t*.25)
  heli.position.set((left-.5)*factor*distance*aspect,y*distance*factor+Math.sin(t*1.85)*.24,-distance)
  heli.rotation.set(.012+.07*(1-approach),.54+.51*approach+.09*Math.sin(t*.57),-.097*Math.cos(t*.59),'YXZ')
  heli.userData.animate(t)
  renderer.render(scene,cam)
 }
}
