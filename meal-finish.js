// Tiny, tileable seasoning and grain maps. Generate each pattern once per
// session. GPU textures belong to the current serving, just like its meshes.
const CampMealFinish=(()=>{
 const pixels=new Map(),size=128
 function paint(kind,sample){
  if(pixels.has(kind))return pixels.get(kind)
  let seed=1799
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const grain=Float32Array.from({length:size*size},random)
  const noise=(x,y,n)=>{
   const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j
   const at=(u,v)=>grain[((v+n)%n)*size+(u+n)%n]
   return (at(i,j)*(1-a)+at(i+1,j)*a)*(1-b)+(at(i,j+1)*(1-a)+at(i+1,j+1)*a)*b
  }
  const data=new Uint8ClampedArray(size*size*4)
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   const u=(x+.5)/size,v=(y+.5)/size
   data.set(sample(u,v,n=>noise(u*n,v*n,n),random),(y*size+x)*4)
  }
  const buffer=new Uint8Array(data.buffer)
  pixels.set(kind,buffer)
  return buffer
 }
 return function finish(T,textures){
  const {sin,cos,hypot,exp,PI,abs,max,min}=Math,maps=new Map()
  function map(kind,sample){
   if(maps.has(kind))return maps.get(kind)
   const tex=new T.DataTexture(paint(kind,sample),size,size)
   tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true
   tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.needsUpdate=true
   textures.push(tex)
   maps.set(kind,tex)
   return tex
  }
  // One lookup supplies relief, toasted edges, moisture and pale fibres.
  // Keep the data in linear space. Alpha is a mask, never transparency.
  function grain(kind){
   return map(kind,(u,v,at,rng)=>{
    const a=2*PI*u,b=2*PI*v,f=at(5)*.44+at(13)*.32+at(36)*.24
    const fine=at(47),dot=rng(),ridge=x=>max(0,cos(x))**8
    let relief=.28+.48*f+.19*fine+.13*dot,toast=0,sheen=f,light=0
    if(kind==='seared'){
     const crust=.51*at(9)+.26*at(21)+.23*dot
     toast=min(1,max(0,.69-crust)**1.43*2.74+(dot>.975?.43:0))
     relief+=.23*(fine-.5)-.36*toast
     sheen=.94-.85*toast-.38*f
     light=max(0,crust-.72)*.38
    }else if(kind==='meat'||kind==='fillet'){
     const lean=kind==='meat'
     const fibre=(lean?b*19+2*sin(a*2+b):a*6-3*abs(sin(b)))+1.65*at(6)+fine
     const bands=ridge(fibre),marble=ridge(b*4+2*sin(a*2)+4*at(5)+fine)
     relief+=.14*bands-.16*(1-fine)
     light=lean?.092*bands+.38*marble*max(0,at(9)-.23):.29*bands
     sheen=.52+.36*fine
    }else if(kind==='scales'){
     const row=12*v,tx=16*u+.5*(Math.floor(row)%2)
     const scallop=cos(2*PI*(row-.22*cos(2*PI*tx)))
     relief+=.132*scallop
     sheen=.66+.25*scallop
     light=max(0,scallop-.62)*.51
    }else if(kind==='leaf'){
     const vein=ridge(a*5-4*abs(sin(b))+.85*fine)
     light=.21*vein
     relief+=.18*vein+.36*(at(5)-.5)
     sheen=.25+.69*at(23)
    }else if(kind==='cut'||kind==='cap'){
     const ribs=ridge((kind==='cut'?a:b)*17+sin(2*a+2*b)+at(12)*2)
     relief+=.12*ribs-.15*(1-fine)
     light=.085*ribs
     sheen=kind==='cut'?.64:.17
    }else{
     const pores=max(0,.32-fine)
     relief+=.47*(at(4)-.5)-pores*.55
     toast=pores*.62;sheen=.39+.57*at(8)
     light=dot>.978?.16:0
    }
    return [255*relief,255*toast,255*sheen,255*light]
   })
  }
  function surface(texture,roughness,relief,color){
   const m=new T.MeshStandardMaterial({map:texture,vertexColors:color==null,color:color??0xffffff,
    side:T.DoubleSide,roughness,bumpMap:texture,bumpScale:relief})
   // The reflection of the sky and a softer amber bounce from below are
   // attenuated by the actual incident light, including indoors and at night.
   m.userData.browning={value:0}
   m.onBeforeCompile=shader=>{
    shader.uniforms.browning=m.userData.browning
    shader.fragmentShader='uniform float browning;\n'+shader.fragmentShader
    shader.fragmentShader=shader.fragmentShader
     .replace('#include <map_fragment>',`
      vec4 food = texture2D(map,vMapUv);
      food.g+=browning*(1.-smoothstep(.35,.89,food.r));
      food.b=mix(food.b,.88,browning*.63);
      vec3 seasoning = mix(vec3(1.),vec3(.39,.13,.045),food.g);
      diffuseColor.rgb *= (.31+1.13*food.r)*seasoning;`)
     .replace('#include <color_fragment>',`
      #include <color_fragment>
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.54,.203,.057)*food.r,browning*.55);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.82,.51),food.a);`)
     .replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=clamp(roughnessFactor*(1.28-.76*food.b),.185,.88);`)
     .replace('#include <opaque_fragment>',`
      vec3 viewDir=normalize(vViewPosition);
      vec3 reflected=inverseTransformDirection(reflect(-viewDir,normal),viewMatrix);
      float grazing=pow(1.-clamp(dot(viewDir,normal),0.,1.),3.);
      float wet=food.b*(1.-roughnessFactor);
      float skylight=smoothstep(.18,.92,reflected.y);
      float energy=clamp(dot(reflectedLight.indirectDiffuse+reflectedLight.directDiffuse,vec3(.9,1.5,.6)),0.,1.);
      float glint=pow(max(0.,dot(reflected,vec3(-.451,.794,.407))),19.);
      vec3 bounce=mix(vec3(1.,.51,.18),vec3(1.,.963,.847),skylight);
      outgoingLight+=bounce*energy*wet*(.028+.36*grazing+.29*glint+.092*food.a);
      // Keep colour detail even close to the point light over the coals.
      float peak=max(max(outgoingLight.r,outgoingLight.g),outgoingLight.b);
      if(peak>.76)outgoingLight*=(.76+.31*(1.-exp(-3.23*(peak-.76))))/peak;
      #include <opaque_fragment>`)
   }
   return m
  }
  function pieces(roasted,liquid,kind=roasted?'seared':'fresh'){
   const crisp=kind==='seared',dry=kind==='cap'
   return surface(grain(kind),liquid?.34:dry?.66:crisp?.46:.41,crisp?1.36:kind==='scales'?1.05:.83)
  }
  function ingredient(id,form){
   if(id===4)return form==='raw'?'scales':'fillet'
   if(id===5)return 'meat'
   if([1,7,8,12,18,19,21,24].includes(id))return 'leaf'
   if(form==='slice'||form==='peeled'||form==='paste')return 'cut'
   if([0,2,3,9,13,14,15,17,36,41].includes(id)||id>=27&&id<=33)return 'cap'
   return 'fresh'
  }
  function stock(color,juice){
   const texture=map(juice?'juice':'stock',(u,v,at)=>{
    const x=2*u-1,y=2*v-1,r=min(1,hypot(x,y))
    const band=exp(-(((r-.938)*42)**2)),edge=band*(.47+.53*sin(9*x+3*y))
    const swirl=sin(6*r+at(5)*4+at(11)*1.6+2*y)
    const oil=juice?0:max(0,(at(26)-.679)*3.1)
    const flakes=at(53),f=.43*at(6)+.3*at(14)+.27*flakes
    const height=.58+.34*(f-.5)+.105*swirl-.28*r**6+.18*oil+.22*band
    const gleam=.54*edge+.57*oil**2+.135*max(0,swirl)*f
    return [255*height,43*r**4,204+50*oil,255*gleam]
   })
   return surface(texture,juice?.29:.36,.71,color)
  }
  function shade(){
   return map('contact',(u,v)=>[255,255,255,184*max(0,1-4*((u-.5)**2+(v-.5)**2))**2])
  }
  function board(mesh,radius){
   const {position,uv}=mesh.geometry.attributes
   for(let i=0;i<position.count;i++)uv.setXY(i,.5+position.getX(i)/(2*radius),.5+position.getZ(i)/(2*radius))
   const mat=mesh.material
   mat.roughness=.56
   mat.map=map('wood',(u,v,at,rng)=>{
    const z=v+.014*sin(u*7+v*4)+.005*at(8)
    const ring=sin(175*z+2*sin(z*52)+2*at(4))
    const l=218+16*ring+16*sin(364*z+ring)+24*(at(9)-.5)+18*rng()
    return [l,l-9,l-24,255]
   })
  }
  function vapour(){
   return map('steam',(u,v,at)=>{
    const x=(u-.5)*2+.24*sin(v*8)+.18*(at(5)-.5)
    const fade=sin(PI*v)**1.6
    const alpha=exp(-((x/(.14+v*.36))**2))*fade*(.6+.4*at(7))
    return [255,248,226,255*alpha]
   })
  }
  // Coordinates are local to the ingredient, so a fillet keeps the same
  // flakes as it turns on the grate or travels to the fire on a tray.
  function project(mesh,key){
   const g=mesh.geometry,{position,normal,color}=g.attributes
   if(!g.attributes.uv){
    const uv=new T.BufferAttribute(new Float32Array(2*position.count),2)
    const liquid=key.startsWith('stock'),scale=liquid?.5:key==='board'?1.6:6.7
    const smooth=new Map()
    for(let j=0;j<position.count;j++){
     const x=position.getX(j),y=position.getY(j),z=position.getZ(j)
     uv.setXY(j,.5+scale*(x+(liquid?0:.47*y)),.5+scale*(z-(liquid?0:.77*y)))
     if(liquid||key==='board')continue
     // Weld duplicate face normals only across small angles, keeping
     // cut faces, leaf folds, skin and the edges of the fish distinct.
     const k=Math.round(1e5*x)+','+Math.round(1e5*y)+','+Math.round(1e5*z)
     let set=smooth.get(k)
     if(!set)smooth.set(k,set=[])
     const n=new T.Vector3().fromBufferAttribute(normal,j)
     let patch=set.find(p=>p.axis.dot(n)>.73)
     if(!patch){patch={axis:n,total:new T.Vector3(),indices:[]};set.push(patch)}
     patch.total.add(n);patch.indices.push(j)
     const ao=.73+.27*min(1,Math.abs(y)/.036)
     color.setXYZ(j,color.getX(j)*ao,color.getY(j)*ao,color.getZ(j)*ao)
    }
    for(const patches of smooth.values())for(const {indices,total} of patches){
     total.normalize()
     for(const j of indices)normal.setXYZ(j,total.x,total.y,total.z)
    }
    g.setAttribute('uv',uv)
   }
  }
  return {pieces,stock,board,vapour,ingredient,shade,project}
 }
})()
