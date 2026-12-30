// Material finish is assigned while emitting a primitive, before lighting,
// paint or tint variations. Grey granite and brown wood stay dielectric.
var CampSurfaces=(()=>{
 const palette=new Map()
 for(const [kind,row] of [
  // Blackened and cast iron, fasteners, tent poles, grill and barrel hoops.
  [6,'392d24 42413a 34403b 30393a 303c3e 485250 485248 4b565a 363835 52534d 53564e 73776e 282b2b 343b3d 666b67'],
  [7,'cbd6da ddd7bf 8c928b 98a9af'],
  [8,'ebbc63 dfb35c e7b661 b56536 af6237 edba56 ecb548'],
  [9,'b97743 b8773f af6f37 935c35 cf8d4d 6e4025 b87742 8b4b26 ab6435 8d4b26 d89750 e0a55e 994f29 a45a2f b97440 b97340 d99b54 704126 e3b46a a2623a b77b46 c98a53 b7723e bd7e51 ad663b 693821 80472c 70422a 593326 804425 603824 b27c4c c1884f 975834 b87a41 815433 b47942'],
  [10,'4c6151 f0ac53 d78a3a db9141 ffd992 da7041 226055 247a70 2d8570 ffdfa4 368682 c17c28 616951 656e55']
 ])for(const id of row.split(' '))palette.set('#'+id,kind)
 const tiles=['wood','stone','steel','cloth']
 const rain={value:0}
 let map
 // Four 128px relief fields in one linear texture (341 KiB with mipmaps).
 // R/G hold tangent-space normal XY, B is roughness variation, A is wear.
 // Nothing in the atlas uses the game seed, simulation clock or camera.
 function atlas(){
  if(map)return map
  const n=128,side=n*2,bytes=new Uint8Array(side*side*4)
  const {min,max,sin,cos,PI}=Math
  let seed=12721
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const byte=x=>Math.round(255*min(1,max(0,x)))
  const index=(x,y)=>(x&127)+n*(y&127)
  for(let tile=0;tile<4;tile++){
   const h=new Float32Array(n*n),wear=new Float32Array(n*n)
   // Bands of grain, broken aggregate, brushed metal or alternating yarn.
   for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=index(x,y),u=x*PI/64,v=y*PI/64
    const noise=rand()-.5
    if(tile===0){
     const grain=v+.081*sin(2*u+v)+.025*cos(4*u-3*v)
     h[i]=.27*sin(grain*11)+.17*sin(grain*30)+.12*cos(grain*41)+.14*noise
    }else if(tile===1){
     h[i]=.27*sin(8*u+11*v+.68*cos(11*v))+.29*cos(7*v-12*u+sin(5*u))+.24*sin(25*u+19*v)+.65*noise
    }else if(tile===2){
     // Long brush marks across a slightly uneven polished surface.
     h[i]=.047*sin(43*v)+.031*cos(23*v+.38*sin(5*u))+.066*noise
      +.075*sin(5*v+.45*cos(2*u))+.135*cos(2*v+3*u+sin(v))
    }else{
     const warp=cos(32*u),weft=cos(32*v)
     // Heavier ripstop threads reinforce every fourth pair of yarns.
     const rib=max(cos(8*u),cos(8*v))
     h[i]=.09*(warp+weft)+.075*sin(16*u)*sin(16*v)+.045*noise+.23*max(0,rib)**4
      +.052*sin(3*u+sin(2*v))+.055*cos(2*v+.45*cos(4*u))
    }
   }
   // Short scuffs, pits and hairline cuts with tapered ends. Wrap strokes
   // so a groove cannot leave a bright seam at the edge of the repeat.
   const count=[119,415,97,0][tile]
   for(let j=0;j<count;j++){
    const x=rand()*n,y=rand()*n,a=rand()*PI*(tile===0&&j%5?.045:1)
    const length=tile===1?2+rand()*4:4+rand()**2*(tile===0?26:43)
    const pressure=.13+rand()*.8
    for(let k=0;k<length;k++){
     const i=index(Math.round(x+k*cos(a)),Math.round(y+k*sin(a)))
     const touch=pressure*sin(PI*k/length)
     h[i]-=touch*(tile===2?.59:.87)
     wear[i]=max(wear[i],touch)
    }
   }
   // Each tile has an eight-texel wrap gutter for bilinear and mip filtering.
   for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=Math.round((x-8)*n/112),v=Math.round((y-8)*n/112)
    const i=index(u,v),target=4*((tile%2)*n+x+side*(y+(tile>>1)*n))
    const dx=(h[index(u-1,v)]-h[index(u+1,v)])*.75
    const dy=(h[index(u,v-1)]-h[index(u,v+1)])*.75
    const scale=.5/Math.sqrt(1+dx*dx+dy*dy)
    bytes[target]=byte(.5+dx*scale)
    bytes[target+1]=byte(.5+dy*scale)
    bytes[target+2]=byte(.5-.61*h[i]+.11*(rand()-.5))
    bytes[target+3]=byte(wear[i])
   }
  }
  const T=THREE
  map=new T.DataTexture(bytes,side,side)
  map.name='YAEI · tangent XY / roughness / wear'
  map.generateMipmaps=true
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter
  map.needsUpdate=true
  return map
 }
 const common=`
 uniform sampler2D craftSurface;
 // Gradients from unwrapped UVs avoid a dark mip seam through a scratch.
 vec4 craftSample(vec2 uv,vec2 corner){
  vec2 at=(corner+.0625+.875*fract(uv))*.5;
  #if __VERSION__ >= 300
  vec4 layer=textureGrad(craftSurface,at,dFdx(uv)*.4375,dFdy(uv)*.4375);
  #else
  vec4 layer=texture2D(craftSurface,at);
  #endif
  layer.xy=layer.xy*2.-1.;
  // Let detail fade before distant mip levels would bleed across tiles.
  layer=mix(layer,vec4(0.,0.,.5,0.),smoothstep(.048,.16,max(fwidth(uv.x),fwidth(uv.y))));
  return layer;
 }
 vec3 craftNormal(vec3 n,vec2 uv,vec2 slope){
  // Cotangent frame from the displaced view-space triangle, including
  // mirrored UVs, rotated furniture and non-uniformly scaled instances.
  vec3 dpX=dFdx(-vViewPosition), dpY=dFdy(-vViewPosition);
  vec2 du=dFdx(uv),dv=dFdy(uv);
  vec3 x=cross(dpY,n), y=cross(n,dpX);
  vec3 t=x*du.x+y*dv.x, b=x*du.y+y*dv.y;
  t*=inversesqrt(max(1.e-18,dot(t,t)));
  b*=inversesqrt(max(1.e-18,dot(b,b)));
  return normalize(n+t*slope.x+b*slope.y);
 }
 `
 // Integrate a soft environment lobe with Three's physical BRDF. This is
 // particularly important on metal, which has no diffuse skylight term.
 const sky=`
 #if NUM_HEMI_LIGHTS > 0 && !defined(USE_ENVMAP)
 if(metalnessFactor>.04 || roughnessFactor<.58){
  vec3 vCraft=isOrthographic?vec3(0.,0.,1.):normalize(vViewPosition);
  float elevation=dot(reflect(-vCraft,normal),hemisphereLights[0].direction);
  float width=.09+.89*material.roughness;
  vec3 ambient=mix(.138*hemisphereLights[0].groundColor,.285*hemisphereLights[0].skyColor,
                   smoothstep(-width,width,elevation));
  outgoingLight+=ambient*EnvironmentBRDF(normal,vCraft,material.specularColor,material.specularF90,material.roughness);
 }
 #endif
 `
 const campFinish=`
 float finish=floor(vKind+.5);
 bool metal=finish>=6.&&finish<=8.;
 bool timber=finish==9.||finish==5.||cutWood;
 bool cloth=finish==10.;
 vec2 plane=abs(face.y)>max(abs(face.x),abs(face.z))?vPoint.xz:abs(face.x)>abs(face.z)?vPoint.zy:vPoint.xy;
 vec2 grain=abs(face.y)>.66?plane:plane.yx;
 vec2 surfaceUV=metal?plane*4.6:timber?grain*vec2(1.32,2.1):cloth?plane*6.5:plane*1.48;
 // Shift the repeat origin between differently finished boards and fittings.
 surfaceUV+=metal?vec2(.419,.27):vec2(.23,.517);
 if(metal||timber)surfaceUV+=base.rg*.49;
 float baseR=metal?(finish==6.?.51:finish==7.?.28:.32):
  timber?(finish==5.?.88:.62):cloth?.89:finish==11.?.47:finish==1.?.94:.84;
 vec4 finishMap=vec4(0.,0.,.5,0.);
 // Do not spend any texture reads on card foliage, grass, sky or water.
 bool relief=metal||cloth||timber||finish==11.||roughBump>0.;
 if(relief){
  finishMap=craftSample(surfaceUV,metal||finish==11.?vec2(0.,1.):cloth?vec2(1.):timber?vec2(0.):vec2(1.,0.));
  if(metal){
   // More polished metal shows through the darkened or oxidized finish.
   vec3 conductor=finish==8.?mix(vec3(.61,.24,.09),vec3(.94,.68,.27),smoothstep(.15,.5,base.g)):
    finish==7.?vec3(.62,.65,.68):mix(.09+base,vec3(.46,.48,.49),finishMap.a*.7);
   diffuseColor.rgb=mix(conductor,vec3(.67,.65,.60),finishMap.a*.24)*(1.+.39*(finishMap.b-.5));
  }else if(timber||finish==11.){
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.43,.237,.087),finishMap.a*.34);
  }
 }
 float exposure=max(damp,surfaceWeather);
 roughnessFactor=clamp(baseR+(finishMap.b-.5)*.34+finishMap.a*(finish==6.?-.16:.17)
  -exposure*(metal?.09:cloth?.14:.38),.16,1.);
 `
 const campNormal=`
 if(relief){
  vec2 micro=finishMap.xy*(metal?.53:timber?.52:cloth?.79:.38)*(1.-.36*exposure);
  normal=craftNormal(normal,surfaceUV,micro);
 }
 `
 const campMetal=`
 if(metal)metalnessFactor=finish==6.?mix(.63,.97,finishMap.a):.96;
 `
 function patch(shader,rough,metal,normal){
  shader.uniforms.craftSurface={value:atlas()}
  const after=(s,key,part)=>s.replace('#include <'+key+'>',line=>line+'\n'+part)
  let source=after(shader.fragmentShader,'roughnessmap_fragment',rough)
  source=after(source,'metalnessmap_fragment',metal)
  source=source.replace('#include <lights_physical_fragment>',normal+'\n#include <lights_physical_fragment>')
  source=source.replace('#include <opaque_fragment>',sky+'\n#include <opaque_fragment>')
  shader.fragmentShader=source.replace('void main() {',common+'\nvoid main() {')
 }
 function camp(shader){patch(shader,campFinish,campMetal,campNormal)}
 // The folding shelter bends in place. Its UVs follow the original bolt
 // of cloth, while the poles, clips and lantern stay in the same batch.
 function tent(material){
  material.onBeforeCompile=shader=>{
   shader.uniforms.craftRain=rain
   shader.vertexShader='attribute float surfaceKind;varying vec3 tentData;\n'+shader.vertexShader.replace(
    '#include <begin_vertex>','#include <begin_vertex>\ntentData=vec3(uv,surfaceKind);')
   shader.fragmentShader='uniform float craftRain;varying vec3 tentData;\n'+shader.fragmentShader
   patch(shader,`
    bool pole=abs(tentData.z-6.)<.5;
    vec2 weave=tentData.xy*(pole?4.6:4.85);
    vec4 finishMap=craftSample(weave,pole?vec2(0.,1.):vec2(1.));
    diffuseColor.rgb*=1.-.135*craftRain+.43*(finishMap.b-.48);
    roughnessFactor=clamp((pole?.42:.84)+.24*(finishMap.b-.5)-.39*craftRain,.21,.96);
   `,'if(pole)metalnessFactor=.71;',
   'normal=craftNormal(normal,weave,finishMap.xy*(pole?.45:.88));')
  }
  return material
 }
 function detail(material,category,repeat=1){
  const i=tiles.indexOf(category)
  if(i<0||!material.isMeshStandardMaterial)return material
  const previous=material.onBeforeCompile,key=material.customProgramCacheKey()
  material.customProgramCacheKey=()=>key+':surface:'+category
  material.onBeforeCompile=function(shader,renderer){
   previous.call(this,shader,renderer)
   shader.uniforms.craftRepeat={value:repeat}
   shader.vertexShader='uniform float craftRepeat;varying vec2 craftUV;\n'+shader.vertexShader.replace(
    '#include <begin_vertex>','#include <begin_vertex>\ncraftUV=uv*craftRepeat;')
   shader.fragmentShader='varying vec2 craftUV;\n'+shader.fragmentShader
   patch(shader,`
    vec4 finishMap=craftSample(craftUV,vec2(${i%2}.,${i>>1}.));
    roughnessFactor=clamp(roughnessFactor+.3*(finishMap.b-.5)+finishMap.a*.14,.06,1.);
    diffuseColor.rgb*=1.+finishMap.a*.16;
   `,'',`normal=craftNormal(normal,craftUV,finishMap.xy*${[.44,.38,.61,.73][i]});`)
  }
  material.needsUpdate=true
  return material
 }
 return {palette,camp,detail,tent,rain}
})()
