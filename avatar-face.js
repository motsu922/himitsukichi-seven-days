// Contours use millimetres in the head joint's space, +Z forward.
// A small number of indexed surfaces handles the whole expression. The face
// and its animation targets are built once per profile, including visitors.
const AvatarFace=(()=>{
 const {sin,cos,PI,exp,abs,min,max,sqrt}=Math
 const clamp=x=>max(0,min(1,x)),mix=(a,b,x)=>a+(b-a)*x
 function smooth(lo,hi,x){const t=clamp((x-lo)/(hi-lo));return t*t*(3-2*t)}
 const bell=x=>exp(-x*x)
 const gauss=(u,y,c,h,w,d)=>bell((u-c)/w)*bell((y-h)/d)
 const builds=new Map()
 const shade=(c,f)=>c.map(v=>v*f),blend=(a,b,u)=>a.map((v,i)=>mix(v,b[i],u))
 const skinTone=female=>female?[.79,.43,.28]:[.755,.392,.243]
 function patch(T){
  const p=[],rgb=[],indices=[],blink=[],chew=[],smile=[]
  function surface(nx,ny,vertex,reverse=false){
   const start=p.length/3
   for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
    const [x,y,z,color,closed,open,grin]=vertex(i/nx,j/ny,i,j)
    p.push(x*.001,y*.001,z*.001)
    rgb.push(...color)
    // Lift the corners of the lips into the cheeks with the surrounding skin.
    const cheek=y<95?gauss(abs(x),y,26,51,13,12)*smooth(48,77,z):0
    if(grin)smile.push(...grin.map(q=>q*.001))
    else smile.push(.0022*cheek*Math.sign(x),(.0037+.0006*Math.sign(x))*cheek,-.0009*cheek)
    for(const [dst,v] of [[blink,closed],[chew,open]]){
     if(v)dst.push((v[0]-x)*.001,(v[1]-y)*.001,(v[2]-z)*.001)
     else dst.push(0,0,0)
    }
    if(i&&j){
     const a=start+j*(nx+1)+i,b=a-nx-1
     if(reverse)indices.push(b-1,a,b,b-1,a-1,a)
     else indices.push(b-1,b,a,b-1,a,a-1)
    }
   }
  }
  function build(targets=0){
   const g=new T.BufferGeometry(),attr=a=>new T.Float32BufferAttribute(a,3)
   g.setAttribute('position',attr(p));g.setAttribute('color',attr(rgb))
   g.setIndex(indices);g.computeVertexNormals()
   if(targets){
    g.morphTargetsRelative=true
    g.morphAttributes.position=[blink,chew,smile].slice(0,targets).map(attr)
   }
   g.computeBoundingSphere()
   return g
  }
  return {surface,build}
 }
 function sculpt(T,female){
  const skin=patch(T),eyes=patch(T),brows=patch(T)
  // Chin to crown. The second and third columns describe the width of the
  // mandible, the last two the facial plane and the rear of the skull. The
  // chin is tucked under, so the profile stays round without a bony jaw.
  const rows=[
   [-4,3.6,2.4,56,69],[0,21.8,19,71,48],[7,32.4,29.2,82,22],[16,42.6,39,86,3],
   [29,54.6,50.6,89,-19],[42,62.4,58.4,91,-40],[55,67.8,65,92,-56],
   [72,74.2,72.6,92,-73],[88,77.2,75.9,92.4,-87],[105,78.4,77.3,93,-97],
   [123,79,78,94.2,-103],[135,79.4,78.6,95,-106],[157,79.8,79.6,95.6,-108],
   [177,78,78,94,-104],[201,72,72,83,-95],[224,48,48,52,-68],
   [235,20,20,16,-32],[237,1,1,-8,-10]]
  const profile=new Map()
  function section(y){
   if(profile.has(y))return profile.get(y)
   let i=0
   while(i<rows.length-2&&rows[i+1][0]<y)i++
   const a=rows[max(0,i-1)],b=rows[i],c=rows[i+1],d=rows[min(rows.length-1,i+2)]
   const dy=c[0]-b[0],t=clamp((y-b[0])/dy)
   function cubic(k){
    const m=(c[k]-a[k])*dy/(c[0]-a[0]),n=(d[k]-b[k])*dy/(d[0]-b[0])
    return mix(b[k],c[k],t*t*(3-2*t))+t*(1-t)*((1-t)*m-t*n)
   }
   const s=[cubic(female?2:1),cubic(3),cubic(4)]
   if(Number.isInteger(y))profile.set(y,s)
   return s
  }
  // Nose and bridge, cheeks, eye sockets, lips and chin.
  function shape(x,y){
   const g=(cx,cy,w,h)=>gauss(abs(x),y,cx,cy,w,h)
   return 11.5*g(0,80,7.4,8.4)+6*g(0,93,7,15)+3*g(41,76,22,18)-1.5*g(31,104,18,10)+1.6*g(0,47,20,12)+1.6*g(0,14,18,9)
  }
  function front(x,y){
   const [width,back,base]=section(y)
   const r=sqrt(max(0,1-(x/width)**2))
   return (base+back)*.5+(back-base)*.5*r+shape(x,y)*smooth(.05,.58,r)
  }
  const natural=skinTone(female)
  function tone(x,y){
   const u=abs(x),blush=.17*gauss(u,y,46,77,16,11)+.12*gauss(u,y,0,80,9,7)
   const light=1-.13*smooth(62,82,u)-.12*(1-smooth(-1,22,y))-.12*gauss(u,y,0,69,9,4)-.34*(1-smooth(-4,4,y))
   return natural.map((c,i)=>c*light*(1+[.1,-.42,-.3][i]*blush))
  }
  const jaw=(x,y,z)=>{
   const k=(1-smooth(35,60,y))*smooth(-20,82,z)
   return [x,y-10*k,z-3.3*k]
  }
  const angles=[0],heights=[]
  for(let i=1;i<=32;i++)angles.push(.86*(i/32)**1.48)
  for(let i=1;i<=18;i++)angles.push(.86+(PI-.86)*i/18)
  angles.unshift(...angles.slice(1).reverse().map(a=>-a))
  for(let y=-4;y<235;y+=y>=68&&y<=85?1:y>=32&&y<=130?2:y<32?3:5)heights.push(y)
  heights.push(235,237)
  skin.surface(angles.length-1,heights.length-1,(_,v,i,j)=>{
   const a=angles[i],y=heights[j],r=cos(a)
   const [width,f,b]=section(y),x=width*sin(a)
   const z=(f+b)*.5+(f-b)*.5*r+(r>0?shape(x,y)*smooth(.05,.58,r):0)
   return [x,y,z,r>0?tone(x,y):shade(natural,.86),null,jaw(x,y,z)]
  })
  // The folded rim of each ear turns forward towards the cheek.
  for(const side of [-1,1]){
   const ear=[[0,-2,.55],[.32,-2,.5],[.53,1,.76],[.65,3.5,.86],[.71,-.5,.55],[.81,1,.77],[.92,5,1],[1,2.7,.9],[.97,-3,.68],[.74,-6,.59],[0,-7,.5]]
   skin.surface(24,ear.length-1,(u,v,i,j)=>{
    const [rad,h,lit]=ear[j],a=u*PI*2
    const y=86+sin(a)*28.5*rad
    const x=79+cos(a)*rad*(11+2*sin(a))+(y-84)*.14
    const z=1+h-.52*(x-78)+.045*(y-83)
    return [x*side,y,z,shade(natural,mix(lit,.9,.72))]
   },side===1)
  }
  // Drawn features float just above the skin and share its three morphs.
  const ink=[.05,.018,.012],lift=(x,y,d)=>front(x,y)+d
  function disc(cx,cy,rx,ry,d,dome,color,shut,seg=22){
   eyes.surface(seg,5,(u,v)=>{
    const a=u*2*PI,x=cx+cos(a)*v*rx,y=cy+sin(a)*v*ry
    return [x,y,lift(x,y,d)+dome*(1-v*v),typeof color==='function'?color(sin(a)*v):color,shut(x,y)]
   })
  }
  const cy=103,rx=8.4*(female?1.04:1),ry=5.5*(female?1.08:1)
  for(const side of [-1,1]){
   const cx=side*30.5
   // Closing folds the eye into a short downward curve.
   disc(cx,cy,rx,ry,.7,2.2,b=>blend([.028,.012,.009],[.17,.066,.026],smooth(-.15,-.8,b)*.9),(x,y)=>{
    const q=(x-cx)/rx,yy=cy-2.6+2.4*q*q+(y-cy)*.11,xx=cx+(x-cx)*1.18
    return [xx,yy,lift(xx,yy,1.1)]
   })
   disc(cx-rx*.27,cy+ry*.36,rx*.24,rx*.26,2.7,.3,[1.5,1.45,1.36],()=>[cx,cy-2.6,lift(cx,cy-2.6,-.6)],14)
   // The upper lid settles the gaze and folds down with it.
   eyes.surface(14,2,(u,v)=>{
    const a=PI*(1.02-1.04*u),k=side*cos(a),x=cx+cos(a)*rx*1.13,th=(2*v-1)*.85*sin(PI*(.08+.84*u))**.6
    const y=cy+max(0,sin(a))*ry*1.03-.5*k+th,q=(x-cx)/rx
    const yy=cy-2.6+2.4*q*q+th*.8
    return [x,y,lift(x,y,1.5+(v===.5?.5:0)),ink,[x,yy,lift(x,yy,1.4)]]
   })
   // Two short outer lashes tell the profiles apart from a distance.
   if(female)for(const k of [0,1])eyes.surface(3,1,(u,v)=>{
    const a=.35+k*.5,b=1+u*.62,x=cx+side*cos(a)*rx*b,y=cy+sin(a)*ry*b+(2*v-1)*.9*(1-u)
    const yy=cy-1.2+k*.7-u*2,xx=cx+side*rx*(1.1+.45*u)
    return [x,y,lift(x,y,1.1),ink,[xx,yy+(2*v-1)*.5*(1-u),lift(xx,yy,1.1)]]
   })
   brows.surface(14,2,(u,v)=>{
    const m=sin(PI*(.06+.88*u))**.5*(1.1-.35*u),d=.55+(v===.5?.9:0)
    const x=side*(17+28*u),y=116.5+2.4*sin(PI*(.12+.8*u))-1.6*u+(2*v-1)*(female?1.8:2.5)*m
    return [x,y,lift(x,y,d),[1,1,1],[x,y+2.6,lift(x,y+2.6,d)]]
   })
  }
  // One line for the mouth. Eating opens it into a small dark oval and a
  // smile draws the corners up and out.
  const my=49,lip=female?[.42,.09,.07]:[.2,.045,.032]
  skin.surface(26,4,(u,v)=>{
   const t=2*u-1,k=sqrt(max(0,1-t*t*.96)),x=t*16.5
   const y=my+1.2*t*t+(1-2*v)*1.05*(.35+.65*k),z=lift(x,y,.75)
   const xx=x*.82,oy=my-.3+(1-2*v)*(5.4*k+.3)
   const gx=x*1.2,gy=y+4.2*t*t-1.1*(1-t*t)
   return [x,y,z,blend(lip,[.09,.018,.014],bell((v-.5)/.3)*.6),null,[xx,oy,lift(xx,oy,1)],
    [gx-x,gy-y,lift(gx,gy,.75)-z]]
  })
  // A short shadow stands in for sculpted lips.
  skin.surface(12,2,(u,v)=>{
   const t=2*u-1,x=t*8,y=my-9.5+.9*t*t+(1-2*v)*.8*(1-t*t)
   return [x,y,lift(x,y,.4),shade(tone(x,y),mix(.8,1,abs(2*v-1))),null,[x,y-8,lift(x,y-8,.4)]]
  })
  return {skin:skin.build(3),eyes:eyes.build(1),brows:brows.build(1)}
 }
 // Millimetres in the head's frame, matching the cap mesh in camper.js
 // and the outer edge in AvatarHead.sunHat. No screen-space or camera mask.
 const visorGLSL=`
  varying vec3 faceMM;
  uniform float brim;
  #ifndef USE_NORMALMAP_OBJECTSPACE
   uniform mat3 normalMatrix;
  #endif
  float visorOcclusion(vec3 eye, vec3 ray) {
   if (brim < .5) return 0.;
   if (brim < 1.5) {
    // The bill is an ellipsoid tipped down by .125 radians. Transform the
    // ray into a unit sphere and measure its closest forward approach.
    mat3 local=mat3(1.,0.,0., 0.,.992198,-.124675, 0.,.124675,.992198);
    vec3 sizeMM=vec3(94.,9.,74.);
    vec3 origin=(local*(eye-vec3(0.,152.,113.)))/sizeMM;
    vec3 dir=(local*ray)/sizeMM;
    float t=max(0.,-dot(origin,dir)/dot(dir,dir));
    float miss=length(origin+t*dir);
    float softness=.033+.00056*min(t,160.);
    return 1.-smoothstep(1.-softness,1.+softness,miss);
   }
   if(ray.y<=0.)return 0.;
   // A bucket hat droops. A sun hat curls up at the sides. Project the
   // light ray to the outer ellipse and compare with its local rim height.
   bool wide=brim>2.5;
   vec2 radii=wide?vec2(197.,211.):vec2(149.,165.);
   vec2 start=(eye.xz+vec2(0.,6.))/radii;
   vec2 delta=ray.xz/radii;
   float a=dot(delta,delta),b=dot(start,delta);
   float t=a<1.e-8?1000.:(sqrt(max(0.,b*b+a*(1.-dot(start,start))))-b)/a;
   vec2 edge=start+t*delta;
   float x2=edge.x*edge.x;
   float h=wide?145.+33.*x2*x2+7.*edge.y*(4.*edge.y*edge.y-3.):
                130.+4.*edge.x*(5.+x2*(16.*x2-20.))+5.*edge.y;
   float softness=3.+.023*min(t,300.);
   return smoothstep(h-3.-softness,h-3.+softness,eye.y+t*ray.y);
  }
 `
 function finish(T,brim,feature='skin',shift=null){
  const skin=feature==='skin',brow=feature==='brow'
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:skin?.74:brow?.81:.22,side:T.DoubleSide,shadowSide:T.BackSide})
  m.customProgramCacheKey=()=>'camper-brim-'+feature
  m.onBeforeCompile=shader=>{
   shader.uniforms.brim=brim
   shader.uniforms.featureShift=shift||{value:new T.Vector3()}
   shader.vertexShader='varying vec3 faceMM;\nuniform vec3 featureShift;\n'+shader.vertexShader.replace('#include <project_vertex>',
    'faceMM=(transformed+featureShift)*1000.;\n#include <project_vertex>')
   // normalMatrix is the inverse transpose. Row-vector multiplication sends
   // each light from view space back to the head, including nods and turns.
   // Attenuate only blocked sun/rim light. Fire and lamps can still shine up.
   const lights=T.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );',
    '$&\n directLight.color *= 1.-visorOcclusion(faceMM,normalize(directLight.direction*normalMatrix));')
   shader.fragmentShader=visorGLSL+shader.fragmentShader.replace('#include <lights_fragment_begin>',lights)
    .replace('#include <aomap_fragment>',`
     #include <aomap_fragment>
     if(brim>.5){
      // Less open sky close to the underside, fading with distance.
      float drop=max(0.,150.-faceMM.y);
      float cover=brim<1.5?smoothstep(-10.,90.,faceMM.z):1.;
      float reach=drop/67.;
      float sky=1.-cover*.66/(1.+reach*reach*reach*reach);
      reflectedLight.indirectDiffuse*=sky;
      reflectedLight.indirectSpecular*=sky;
     }`)
   if(!skin)return
   shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    float side=abs(faceMM.x);
    diffuseColor.rgb*=1.-.042*smoothstep(54.,79.,side)-.057*smoothstep(126.,163.,faceMM.y);
   `).replace('#include <opaque_fragment>',`
    float edge=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),2.);
    float ear=smoothstep(74.,86.,side);
    outgoingLight+=reflectedLight.indirectDiffuse*vec3(.7,.34,.264)*(.43+edge+1.55*ear);
    #include <opaque_fragment>`)
  }
  return m
 }
 return function AvatarFace(T,head){
  const group=new T.Group()
  group.name='CamperFace';head.add(group)
  const brim={value:0}
  const gaze={value:new T.Vector3()}
  const mats=[finish(T,brim),finish(T,brim,'eyes',gaze),finish(T,brim,'brow')]
  const parts=[]
  let female,throat
  function outfit(style,hair,shadow=0){
   const b=mats[2].color
   b.set('#37251f')
   if(/^#[0-9a-f]{6}$/i.test(hair))b.lerp(new T.Color(hair),.34)
   brim.value=shadow
   if(female!==style){
    female=style
    if(!builds.has(female))builds.set(female,sculpt(T,female))
    const model=builds.get(female),names=['CamperSkin','CamperEyes','CamperBrows']
    for(const [i,g] of [model.skin,model.eyes,model.brows].entries()){
     if(parts[i])parts[i].geometry=g
     else{
      const m=parts[i]=new T.Mesh(g,mats[i])
      m.name=names[i];m.castShadow=i===0;m.receiveShadow=true
      group.add(m)
     }
    }
   }
   gaze.value=parts[1].position
  }
  function pose(t,openness,open,look,focus,work,bliss=0){
   const blink=clamp((1-openness)/.95)
   parts[0].morphTargetInfluences[0]=parts[1].morphTargetInfluences[0]=blink
   parts[0].morphTargetInfluences[1]=clamp(open)
   const lift=(.49+.28*sin(.78*t)+.13*sin(t*1.7))*(1-work)*(1-clamp(open))
   parts[0].morphTargetInfluences[2]=lift+(1-lift)*bliss
   parts[2].morphTargetInfluences[0]=clamp(.23+.22*sin(t*1.41)+lift*.51-work*.32+.21*bliss)
   // Both eyes slide together; settle on the workpiece while crafting.
   parts[1].position.set((1.37*Math.tanh(look*2.2)+.62*Math.tanh(8*sin(t*1.15))*(1-work))*.0011,
    (-.25-1.1*Math.tanh(focus*2)-1.21*work+.13*sin(2*t))*.0006,0)
  }
  outfit(false)
  // Paint the neck with the skin of the current face, out of the hat's shade.
  function neck(mesh){
   mesh.material=throat||(throat=finish(T,{value:0}))
   const p=mesh.geometry.attributes.position,c=[],base=skinTone(female)
   for(let i=0;i<p.count;i++){
    const y=p.getY(i)*1000,z=p.getZ(i)*1000
    // Meets the shaded underside of the jaw above and the collar below.
    const v=.97-.17*smooth(632,662,y)-.22*(1-smooth(585,618,y))-.05*(1-smooth(-30,30,z))
    c.push(...base.map((q,k)=>q*v*(1-(1-v)*[0,.25,.3][k])))
   }
   mesh.geometry.setAttribute('color',new T.Float32BufferAttribute(c,3))
  }
  return {pose,outfit,neck}
 }
})()
