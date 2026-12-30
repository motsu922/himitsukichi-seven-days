// One short, world-space streak during a clear night at the fire.
function CampMeteor(scene,cam){
 const T=THREE
 let opened,launch,from,to,meteor,done=false
 function place(t){
  // SkyDome draws the distant ridges below y=.29 on a unit sight ray.
  // Wait for actual sky in the frame. A top-down orbit can stay empty.
  cam.updateWorldMatrix(true,false)
  const origin=new T.Vector3().setFromMatrixPosition(cam.matrixWorld)
  const ray=(x,y)=>new T.Vector3(x,y,.5).unproject(cam).sub(origin).normalize()
  const span=Math.min(.62,.32*cam.projectionMatrix.elements[0])
  for(const [a,b] of [[.51,.16],[.72,.43],[.84,.66],[.89,.8]]){
   from=ray(-span,a);to=ray(span,b)
   if(Math.min(from.y,to.y)>.305)break
  }
  if(Math.min(from.y,to.y)<=.305)return false
  // Fix the trajectory once in front of the 112 m dome. Panning or moving
  // after ignition cannot carry the meteor along with the camera.
  const distance=Math.min(103,.82*cam.far)
  from.multiplyScalar(distance).add(origin)
  to.multiplyScalar(distance).add(origin)
  const length=from.distanceTo(to),tail=length*.36
  const axis=to.clone().sub(from).normalize()
  const up=origin.sub(from).cross(axis).normalize()
  const normal=axis.clone().cross(up)
  const geometry=new T.PlaneGeometry(tail+3.2,3.2)
  geometry.translate(-tail/2,0,0)
  const material=new T.ShaderMaterial({
   transparent:true,depthTest:true,depthWrite:false,blending:T.AdditiveBlending,
   extensions:{derivatives:true},uniforms:{extent:{value:0},brightness:{value:0}},
   vertexShader:`
    varying vec2 trail;
    void main(){
     trail=position.xy;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
   fragmentShader:`
    varying vec2 trail;
    uniform float extent,brightness;
    void main(){
     float r=length(trail);
     float nearTip=clamp(1.+trail.x/max(.01,extent),0.,1.);
     float width=.018+.088*nearTip;
     float pixel=max(.015,.55*fwidth(trail.y));
     float edge=1.-smoothstep(max(0.,width-pixel),width+pixel,abs(trail.y));
     float streak=edge*min(1.,width/pixel)*nearTip*smoothstep(0.,.25,-trail.x);
     float halo=exp(-3.9*r*r);
     float core=1.-smoothstep(.04,.31+pixel,r);
     float power=.77*streak+.23*halo+.97*core;
     gl_FragColor=vec4(mix(vec3(.46,.71,1.),vec3(1.,.94,.81),core),brightness*min(1.,power));
     #include <colorspace_fragment>
    }`
  })
  meteor=new T.Mesh(geometry,material)
  meteor.name='CampMeteor'
  meteor.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(axis,up,normal))
  meteor.renderOrder=-10 // Behind translucent foliage as well as opaque terrain and roofs.
  scene.add(meteor)
  launch=t
  return true
 }
 function retire(){
  done=true
  if(!meteor)return
  meteor.removeFromParent()
  meteor.geometry.dispose();meteor.material.dispose()
  meteor=from=to=null
 }
 return function glance(active,t,dispose=false){
  if(done)return
  if(dispose||!active&&opened!=null)return retire()
  if(!active||!Number.isFinite(t))return
  opened??=t
  if(!meteor){
   if(t-opened>2.8)return retire()
   if(!place(t))return
  }
  const u=Math.max(0,(t-launch)/1.16)
  if(u>=1)return retire()
  meteor.position.lerpVectors(from,to,u)
  const {extent,brightness}=meteor.material.uniforms
  extent.value=from.distanceTo(to)*Math.min(.36,u)
  const fade=Math.min(1,u/.12,(1-u)/.31)
  brightness.value=fade*fade*(3-2*fade)
 }
}
