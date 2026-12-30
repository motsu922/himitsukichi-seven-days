'use strict'

// Directions follow each lock in its own UV space. A single mipmapped
// texture serves every haircut, hair dye and visiting camper.
const AvatarHair=(()=>{
 const {sin,cos,PI,max,min}=Math
 let field
 function fibres(){
  if(field)return field
  const T=THREE,w=256,h=128,data=new Uint8Array(w*h*4)
  let seed=7011
  const noise=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296)
  const bands=[7,24,69,138].map(n=>{
   const values=Array.from({length:n},noise)
   return x=>{
    const u=(x+1)*n,i=Math.floor(u),a=u-i,t=a*a*(3-2*a)
    return values[i%n]*(1-t)+values[(i+1)%n]*t
   }
  })
  const byte=x=>Math.round(255*min(1,max(0,x)))
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const v=2*PI*y/h,a=2*PI*x/w
   const u=x/w+.011*sin(v+2*a)+.005*sin(3*v+5*a)
   const broad=bands[0](u),medium=bands[1](u-.005*sin(2*v+a))
   const filament=bands[2](u+.003*cos(2*v-4*a)),fine=bands[3](u-.004*cos(v+6*a))
   const i=(y*w+x)*4
   data[i]=byte(.21*broad+.27*medium+.38*filament+.22*fine+.04*(noise()-.5))
   data[i+2]=byte(.44*medium+.56*fine)
   data[i+3]=255
  }
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const row=y*w
   const slope=data[(row+(x+w-1)%w)*4]-data[(row+(x+1)%w)*4]
   data[(row+x)*4+1]=byte(.5+slope/304)
  }
  field=new T.DataTexture(data,w,h)
  field.name='Hair · fibres, slope, gloss'
  field.wrapS=field.wrapT=T.RepeatWrapping;field.generateMipmaps=true
  field.anisotropy=2
  field.minFilter=T.LinearMipmapLinearFilter;field.magFilter=T.LinearFilter
  field.needsUpdate=true
  return field
 }
 // Orient U across the fibres on the existing braid and bundled locks.
 // The oval primitive is shared with eyelids and clothing. Only edit a copy.
 function prepare(group){
  for(const mesh of [...group.children]){
   if(!mesh.isMesh)continue
   const g=mesh.geometry
   if(g.type==='TubeGeometry'){
    // Taper the loose curls in front of the original shoulder braid.
    // Its actual braid and moving neck connector stay on their joints.
    const start=g.parameters.path.points[0]
    if(start.y===.153&&g.parameters.radius===.004&&start.z>.08){
     mesh.removeFromParent()
     for(let k=0;k<7;k++){
      const chain=[]
      for(let j=0;j<=18;j++){
       const t=j/18
       chain.push([Math.sign(start.x)*(.058+.022*sin(t*2.87)+.003*sin(t*7+k*.22)),
        .165-t*(.124+.015*cos(k*7)),.071-.008*t+.008*sin(6*t+.04*k)-k*.0018])
      }
      lock(group,mesh.material,k%3===0?.0024:.00082,chain,.989,.54)
     }
     continue
    }
    if(start.y===.156&&Math.abs(start.x)>=.069&&start.z>-.035){
     const p=g.attributes.position,n=g.parameters.tubularSegments,count=g.parameters.radialSegments+1
     const phase=start.z*144
     for(let j=0;j<=n;j++){
      const t=j/n,m=g.parameters.path.getPointAt(t)
      for(let k=0;k<count;k++){
       const i=count*j+k,q=new THREE.Vector3().fromBufferAttribute(p,i).lerp(m,.84*t**4)
       const pull=min(1,max(0,(q.y-.119)/.043))
       p.setXYZ(i,q.x*(1-.09*pull),q.y+(.011*sin(phase)-.009)*t**3,q.z+.004*sin(phase+7*t))
      }
     }
     g.computeVertexNormals()
    }
    const uv=g.attributes.uv,repeat=max(.19,g.parameters.radius*47)
    for(let i=0;i<uv.count;i++)uv.setXY(i,repeat*uv.getY(i),uv.getX(i))
   }else if(g.type==='SphereGeometry'&&mesh.scale.y===.052&&mesh.scale.z===.035){
    // The old sideburn primitive is shared with the rest of the face.
    // Draw it forward at the temple, narrowing at the ear into loose tips.
    const side=Math.sign(mesh.position.x)
    const shape=mesh.geometry=g.clone(),pos=shape.attributes.position
    for(let k=0;k<pos.count;k++){
     const y=pos.getY(k),v=min(1,max(0,.48-y*.65))
     pos.setXYZ(k,pos.getX(k)*(1-.52*v)+.21*v*side,y+.2*v,
      pos.getZ(k)*(1-.65*v)+.52*v)
    }
    shape.computeVertexNormals()
    for(let k=0;k<13;k++){
     const chain=[]
     for(let i=0;i<=12;i++){
      const t=i/12
      chain.push([side*(.076+.013*sin(PI*t*.87)+.0016*cos(k+4*t)),.161-t*(.066+.006*cos(k*3)-.0014*k),
       .026-.0048*k+.015*t+.004*sin(k-6*t)])
     }
     lock(group,mesh.material,k%2?.005:.0018,chain,.965,.55)
    }
   }else if(g.type==='SphereGeometry'&&mesh.scale.x>.03){
    const uv=(mesh.geometry=g.clone()).attributes.uv
    const repeat=Math.round(mesh.scale.x*53)
    for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)*repeat)
   }
  }
 }
 function shade(shader){
  shader.uniforms.hairFibres={value:fibres()}
  shader.vertexShader='attribute vec3 growth;varying vec3 directionHair;varying vec2 fibreUV;\n'+shader.vertexShader.replace(
   '#include <begin_vertex>','#include <begin_vertex>\nfibreUV=uv;directionHair=mat3(modelViewMatrix)*growth;')
  shader.fragmentShader='uniform sampler2D hairFibres;varying vec3 directionHair;varying vec2 fibreUV;\n'+shader.fragmentShader
   .replace('#include <color_fragment>',`#include <color_fragment>
    vec3 fibre=texture2D(hairFibres,fibreUV).rgb;
    diffuseColor.rgb*=clamp(.14+fibre.r*1.77,.33,1.72);`)
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    roughnessFactor=.71-.23*fibre.b;`)
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    // Tangent along a fibre in view space, including the animated braid.
    vec3 flow=directionHair-normal*dot(normal,directionHair);
    flow*=inversesqrt(max(1.e-20,dot(flow,flow)));
    normal=normalize(normal+cross(flow,normal)*(.82*(fibre.g-.5)));`)
   .replace('#include <opaque_fragment>',`
    vec3 eyeHair=normalize(vViewPosition);
    float grazing=1.-clamp(dot(eyeHair,normal),0.,1.);
    vec3 hairTint=mix(vec3(.74,.54,.37),vec3(.98,.93,.85),fibre.r);
    #if NUM_DIR_LIGHTS > 0
     // A compact primary lobe and a broader, tinted secondary reflection.
     // Direct diffuse already accounts for shadow maps and the hat brim.
     vec3 halfHair=normalize(eyeHair+directionalLights[0].direction);
     float tH=dot(flow,halfHair),nH=max(.0,dot(normal,halfHair));
     float shift=.053+.084*fibre.b;
     float lobe=tH+shift*nH,glint=tH-.21*nH;
     float sheen=(.054*exp2(-90.*lobe*lobe)+.021*exp2(-19.*glint*glint))*nH;
     vec3 directHair=min(reflectedLight.directDiffuse/max(vec3(.007),diffuseColor.rgb),vec3(1.2));
     outgoingLight+=hairTint*directHair*sheen*(.38+1.18*fibre.b);
    #endif
    #if NUM_HEMI_LIGHTS > 0
     vec3 topHair=hemisphereLights[0].skyColor;
     float skyHair=.5+.5*dot(normal,hemisphereLights[0].direction);
     float along=dot(flow,eyeHair);
     float sheenAxis=dot(flow,eyeHair+hemisphereLights[0].direction);
     outgoingLight+=topHair*hairTint*skyHair*(.0026+grazing*grazing*.019)
       *(.47+fibre.b)*(1.-.78*along*along);
     outgoingLight+=topHair*hairTint*(.004+.013*fibre.b)*exp2(-12.*sheenAxis*sheenAxis);
    #endif
    #include <opaque_fragment>`)
 }
 function bind(group){
  if(!group)return
  for(const m of group.children){
   if(!m.isMesh||!m.material.vertexColors)continue
   // Interpolating a smooth, local-space direction eliminates facet seams
   // when the crown catches the sun. Cache three signed bytes per vertex.
   const geo=m.geometry,n=geo.attributes.normal
   geo.computeTangents()
   const attr=geo.attributes.tangent,v=new THREE.Vector3(),t=new THREE.Vector3()
   const flow=new Int8Array(n.count*3)
   for(let i=0;i<n.count;i++){
    v.fromBufferAttribute(n,i).cross(t.fromBufferAttribute(attr,i)).multiplyScalar(attr.getW(i)*127)
    flow[3*i]=v.x;flow[3*i+1]=v.y;flow[3*i+2]=v.z
   }
   geo.deleteAttribute('tangent')
   geo.setAttribute('growth',new THREE.BufferAttribute(flow,3,true))
   m.material.onBeforeCompile=shade
   m.material.needsUpdate=true
  }
 }
 // A flattened tapered lock. Five facets with custom smooth normals replace
 // long chains of equally thick tubes. The tips separate at the silhouette.
 function lock(parent,material,r,points,taper=.94,depth=.69){
  const T=THREE,vec=()=>new T.Vector3()
  const axis=vec(),out=vec(),side=vec(),p=vec(),q=vec(),n=vec()
  const last=points.length-1,edges=r<.0013?3:5
  const positions=[],normals=[],uv=[],idx=[]
  for(let j=0;j<=last;j++){
   const t=j/last
   p.fromArray(points[j])
   axis.fromArray(points[min(last,j+1)]).sub(q.fromArray(points[max(j-1,0)])).normalize()
   out.set(p.x,max(.0,p.y-.149),p.z+.005)
   side.crossVectors(axis,out)
   if(side.lengthSq()<1e-10)side.set(1,0,0)
   side.normalize();out.crossVectors(side,axis).normalize()
   const s=r*(1-taper*t**3)*(.41+.59*(1-(1-t)**4))
   for(let k=0;k<=edges;k++){
    const u=k/edges,a=u*2*PI
    q.copy(p).addScaledVector(side,s*sin(a)).addScaledVector(out,s*depth*cos(a))
    // Fine ends keep the outward normal of their parent lock, including
    // on the silhouette. This avoids a row of black pixels on every tip.
    const blend=r<.002?1:.58
    n.copy(side).multiplyScalar(min(1,depth*.76)*sin(a)).addScaledVector(out,blend+(1-blend)*cos(a)).normalize()
    positions.push(q.x,q.y,q.z);normals.push(n.x,n.y,n.z)
    uv.push(.43+points[0][0]*63+u*max(.055,r*39),t)
    const i=j*(edges+1)+k
    if(j&&k)idx.push(i-edges-2,i-edges-1,i,i-edges-2,i,i-1)
   }
  }
  const g=new T.BufferGeometry()
  for(const [key,values,size] of [['position',positions,3],['normal',normals,3],['uv',uv,2]])
   g.setAttribute(key,new T.Float32BufferAttribute(values,size))
  g.setIndex(idx)
  const mesh=new T.Mesh(g,material)
  parent.add(mesh);return mesh
 }
 return {prepare,bind,lock}
})()
