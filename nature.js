// High detail close range scenery. Blades are instanced around the subject,
// with world-space seeds so a journey home passes the very same plants.
function Nature({scene,cam,ground,sun,breeze,covered}){
 const T=THREE,{floor,sin,cos,max,min,hypot}=Math
 // A cylindrical height profile packs three mountain ranges and a forest
 // canopy into one row. Surface shading is sampled separately in 2D.
 const width=4096,heights=new Uint8Array(width*4)
 function texture(pixels,w,h){
  const tex=new T.DataTexture(pixels,w,h)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.magFilter=tex.minFilter=T.LinearFilter
  tex.needsUpdate=true
  return tex
 }
 const ranges=texture(heights,width,1)
 // A small seamless relief map for the wooded slopes. Draw overlapping
 // crowns from back to front once per landscape, without extra tree meshes.
 const canopy=texture(new Uint8Array(512*128*4),512,128)
 function woodland(id,r){
  const data=canopy.image.data
  data.fill(115)
  for(let row=0;row<12;row++){
   for(let x=0;x<512;x+=4+floor(r()*7)){
    const pine=id===2||id===0&&r()<.47
    const height=floor((pine?28:18)+r()*19),radius=(pine?.21:.39)*height
    const top=128-row*12+floor(r()*18+5*sin(x*Math.PI/64))
    const light=.65+.55*r()
    for(let j=0;j<height;j++){
     const d=j/height,y=top-j
     if(y<0||y>=128)continue
     const span=radius*(pine?.04+d*(.64+.36*r()):Math.sqrt(4*d*(1-d))*(.78+.22*r()))
     for(let i=-floor(span);i<=span;i++){
      const side=i/max(1,span)
      const level=(.27+.63*(1-d)-.13*side-.17*side*side+.29*(r()-.5))*light
      const k=(y*512+((x+i+512)%512))*4
      data[k]=max(12,min(255,level*220))
     }
    }
   }
  }
  canopy.needsUpdate=true
 }
 let profile=''
 function skyline(id,key){
  if(profile===id+':'+key)return
  profile=id+':'+key
  let n=key^Math.imul(id+1,76919)
  const r=()=>((n=Math.imul(1664525,n)+1013904223)>>>0)/4294967296
  const phase=r()*6.28,tropical=id===1||id===3
  for(let i=0;i<width;i++){
   const a=i*Math.PI*2/width+phase,k=i*4
   const ridge=m=>.54*sin(a*5+m)+.35*cos(a*13+2*m)+.19*cos(a*29+m)+.097*sin(a*61+m)+.056*cos(a*142+m)+.025*sin(a*355+m)
   const far=(153+71*ridge(1.1)+6*r())*[1,.83,.62,.25][id]
   const mid=(85+52*ridge(5)+7*r())*(id===3?.41:1)
   const foot=(30+20*ridge(2.9))*(id===3?.5:1)
   heights[k]=far;heights[k+1]=mid;heights[k+2]=heights[k+3]=foot
  }
  // Stagger crowns across both ridges. A patch of broadleaves has a
  // rounded outline, while spruces have tapered tiers and taller leaders.
  const groundLine=heights.slice()
  for(const layer of [1,3]){
   const close=layer===3
   for(let i=0;i<width;i+=1+floor(r()*(close?4:2))){
    const pine=!tropical&&(id===2||r()<.32)
    const h=(close?1:.42)*(pine?14+38*r()**2:10+22*r()**2)
    const radius=(pine?.12:.33)*h
    const top=groundLine[i*4+(close?2:1)]+h
    for(let dx=-floor(radius);dx<=radius;dx++){
     const q=Math.abs(dx)/radius,k=((i+dx+width)%width)*4+layer
     const cut=pine?q*(.69+.21*r()):.54*(1-Math.sqrt(1-q*q))+.17*r()
     heights[k]=min(255,max(heights[k],top-h*cut))
    }
   }
  }
  ranges.needsUpdate=true
  woodland(id,r)
 }
 const mist=new Uint8Array(128*128*4)
 let n=7563
 for(let i=0;i<mist.length;i++)mist[i]=(n=(Math.imul(n,1664525)+1013904223)>>>0)>>>24
 const skyUniforms={light:{value:new T.Vector3()},clock:breeze,base:{value:new T.Color()},cloud:{value:0},
  ridges:{value:ranges},canopy:{value:canopy},noiseMap:{value:texture(mist,128,128)},horizon:{value:new T.Color()},
  coast:{value:0},bank:{value:0},fine:{value:0},twilight:{value:0},clarity:{value:0}}
 const dome=new T.Mesh(new T.SphereGeometry(112,40,24),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:skyUniforms,
  vertexShader:`varying vec3 ray;
   void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 ray;
   uniform vec3 light,base,horizon;
   uniform vec2 clock;
   uniform sampler2D ridges,canopy,noiseMap;
   uniform float cloud,coast,bank,fine,twilight,clarity;
   float vapor(vec2 p){
    mat2 twist=mat2(1.73,1.2,-1.2,1.73);
    float n=.46*texture2D(noiseMap,p).r;
    p=twist*p;n+=.28*texture2D(noiseMap,p).g;
    p=twist*p;n+=.16*texture2D(noiseMap,p).b;
    return n+.10*texture2D(noiseMap,twist*p).a;
   }
   void main(){
    vec3 d=normalize(ray);
    float u=max(0.,d.y),alignment=clamp(dot(light,d),0.,1.);
    float day=smoothstep(-.22,.08,light.y),amber=1.-smoothstep(.06,.44,light.y);
    float openSea=coast*(1.-smoothstep(-.69,-.2,d.x));
    vec3 glow=mix(vec3(1.,.91,.72),vec3(1.,.46,.16),amber);
    vec3 zenith=mix(base*vec3(.13,.34,.81),base*.76,cloud);
    zenith=mix(zenith,vec3(.116,.229,.458),amber*day*(1.-cloud)*.68);
    // Warm low-angle light concentrates around the sun, with cooler air
    // on the opposite horizon. East is +X, so mornings stay more golden.
    float forward=alignment*alignment;
    forward*=forward;
    vec3 warm=vec3(1.,.451+.104*light.x,.189+.044*light.x);
    vec3 veil=mix(vec3(.26,.37,.62),warm,forward);
    zenith=mix(zenith,vec3(.069,.164,.387),.62*twilight);
    vec3 sky=mix(base*1.13,zenith,1.-exp(-u*3.1));
    if(d.y>0.){
     float low=twilight*(1.-smoothstep(.035,.64,u));
     sky=mix(sky,veil,low*.62);
     vec2 p=d.xz/(u+.085)*.013+vec2(.000067,.000026)*clock.x;
     float n=vapor(p);
     if(fine>.5)n+=.055*(texture2D(noiseMap,p*24.+clock.x*.0009).r-.5);
     float c=smoothstep(.535-.34*cloud,.667-.29*cloud,n)*smoothstep(.022,.2,u);
     float halo=pow(alignment,10.)*.29+pow(alignment,100.)*.42+pow(alignment,960.)*.87;
     sky+=glow*halo*(1.-cloud*.94)*day;
     sky+=vec3(1.9,1.38,.95)*smoothstep(.99972,.99979,alignment)*(1.-cloud)*day;
     if(day<1.){
      vec2 star=d.xz/(u+1.)*430.;
      float chance=texture2D(noiseMap,(floor(star)+.5)/128.).b;
      float stars=smoothstep(.992,1.,chance)*(1.-smoothstep(.04,.38,length(fract(star)-.5)));
      float moon=smoothstep(.99972,.99979,-dot(light,d));
      sky+=vec3(.82,.9,1.)*(moon+stars*smoothstep(.05,.44,u))*(1.-day)*(1.-cloud);
     }
     // A second sample toward the sun gives cumulus a lit rim and a
     // shaded underside. Standard quality uses just the density gradient.
     float shade=fine>.5?vapor(p+light.xz*.0017):n;
     float edge=clamp(.59+(n-shade)*2.5+(.64-n)*1.35,.05,1.);
     vec3 dark=base*vec3(.64,.68,.76),bright=mix(base*1.31,glow,day*.94);
     vec3 billow=mix(dark,bright,edge*(1.-.66*cloud));
     billow=mix(billow,veil*(.74+.67*edge),twilight*(.23+.33*forward));
     sky=mix(sky,billow,c);
    }
    if(d.y<.29){
     float az=atan(d.z,d.x)*.15915494+.5;
     vec4 h=texture2D(ridges,vec2(az,.5))*.255;
     float y=d.y+.024*openSea;
     float air=(1.-openSea)*(1.-.65*cloud*(1.-clarity));
     // Light and shade break up across a slope as well as along it.
     // Only the outer silhouettes depend exclusively on azimuth.
     vec3 face=texture2D(noiseMap,vec2(az*2.+.14*y,.32*y)).rgb-.5;
     float rim=1.-smoothstep(h.r-.002,h.r+.002,y);
     vec3 distant=mix(horizon,base,vec3(.38,.45,.61)*mix(vec3(1.),vec3(.15,.25,.49),clarity))
       *(1.+(.075+.32*clarity)*face.r+.05*alignment);
     distant=mix(distant,veil*.82,twilight*.48);
     sky=mix(sky,distant,rim*air);
     float ridge=1.-smoothstep(h.g-.002,h.g+.002,y);
     vec3 wood=horizon*mix(vec3(.69,.84,.91),vec3(.69,1.05,1.),clarity);
     wood.b+=min(.04,horizon.b*1.25)*clarity;
     wood*=1.+(.12+.47*clarity)*face.g;
     wood=mix(wood,vec3(.043,.064,.104)+veil*.052,.36*twilight);
     sky=mix(sky,wood,ridge*air);
     float trees=1.-smoothstep(h.a-.001,h.a+.001,y);
     float leaves=texture2D(canopy,vec2(az*9.,.54+3.7*y+.055*face.g)).r-.5;
     float crown=smoothstep(-.11,.025,y-h.b);
     vec3 closer=horizon*mix(vec3(.42,.64,.57),vec3(.76,1.09,.59),clarity)
       *(1.+(.13+.53*clarity)*face.b+(.17+1.32*clarity)*leaves*crown);
     closer=mix(closer,vec3(.016,.035,.047),.22*twilight);
     closer=mix(horizon,closer,smoothstep(max(bank,-.115)-.02,.05-.056*clarity,y));
     sky=mix(sky,closer,trees*air);
     sky=mix(horizon,sky,smoothstep(bank-.018,.017,d.y));
    }
    gl_FragColor=vec4(sky,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 }))
 dome.name='SkyDome';dome.frustumCulled=false;dome.renderOrder=10;scene.add(dome)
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
  const a=i*2.4,x=cos(a),z=sin(a),h=.13+rand()*.31,spread=.021+rand()*.12
  const lean=rand()*.34,width=.006+rand()*.012
  color.set(tints[floor(rand()*tints.length)])
  const blade=(u,f)=>{
   const r=spread+lean*(u*u+.24*u)
   return [x*r+z*width*f,h*u-.04-.14*u*u*(lean/.34),z*r-x*width*f]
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
   vColor.rgb*=.86+.28*abs(sin(xz.x*2.31+xz.y));
  `)
 }
 const grass=new T.InstancedMesh(geometry,grassMat,4000)
 grass.frustumCulled=false;grass.receiveShadow=true;grass.count=0;scene.add(grass)
 const matrix=new T.Matrix4(),scale=new T.Vector3()
 let key='',area,sea,site
 const haze=new T.Color(),tint=new T.Color(),leaf=new T.Color(),straw=new T.Color()
 function reset(id,y,home){
  area=id;sea=y;site=home;key=''
  skyline(id,home?.seed||0)
  skyUniforms.coast.value=+(area===1)
 }
 function frame(ultra,at,weather,flat,solar,season=0,trimmed=null){
  dome.visible=!flat
  grass.visible=ultra&&!flat&&area!==2&&!document.body.classList.contains('editing')
  if(flat)return
  dome.position.copy(cam.position)
  skyUniforms.base.value.copy(scene.background)
  skyUniforms.light.value.copy(solar?.direction||sun.position).normalize()
  const cloud=solar?.cloud??(weather.w>0?.5+(weather.rain||0)*.005:.02)
  skyUniforms.cloud.value=cloud
  const twilight=solar?.twilight||0
  skyUniforms.twilight.value=twilight
  skyUniforms.fine.value=+ultra
  skyUniforms.bank.value=-max(.024,min(.24,(cam.position.y-sea)/45))
  const lowSun=solar?max(0,1-Math.abs(solar.altitude)*3.1):0
  haze.setRGB(.63+.24*lowSun,.72+.08*lowSun,.74+.04*lowSun).lerp(tint.setRGB(.95,.97,.99),cloud)
  // Match the outer terrain to the local vegetation in daylight. Sea
  // and snow keep their cool horizon, and rain still uses the weather tint.
  const clarity=solar?.clarity??1
  skyUniforms.clarity.value=clarity
  const edge=area===1?0x34767a:area===2?0x718daa:area===3?0x265737:
    season===2?0x735323:season===3?0x535735:0x395932
  // At sunset the ridge is shaded long before the sky goes dark. Dim
  // the vegetation in linear light instead of fading it into the pink sky.
  const shade=1-T.MathUtils.smoothstep(solar?.altitude??1,-.2,.36)
  tint.setHex(edge).multiplyScalar(1-.87*shade)
  tint.b+=.009*shade
  skyUniforms.horizon.value.copy(scene.background).multiply(haze)
   .lerp(tint,T.MathUtils.smoothstep(clarity,0,1))
  skyUniforms.horizon.value.lerp(tint.setRGB(.31,.30,.43),.28*twilight*(1-clarity))
  if(scene.fog)scene.fog.color.copy(skyUniforms.horizon.value)
  if(!grass.visible)return
  const a=Math.round(at.x/4),b=Math.round(at.z/4)
  eye.value.set(at.x,at.z)
  const patchKey=a+','+b+','+season+','+(trimmed?trimmed.radius+':'+(trimmed.done??'all'):'none')
  if(key===patchKey)return
  key=patchKey
  const dry=area===0?[.09,.15,.71,.39][season]:season>=2?.42:.1
  leaf.setRGB(.82,1,.92);straw.setRGB(1.86,1.03,.55)
  let count=0
  for(let i=4*a-14;i<=4*a+14;i++)for(let j=4*b-14;j<=4*b+14;j++){
   seed=Math.imul(i+22151,432893)^Math.imul(j+2417,987773)
   const clusters=1+floor(rand()*7)
   for(let k=0;k<clusters;k++){
    const x=i+rand(),z=j+rand(),f=rand(),angle=rand()*6.283
    const dist=hypot(x,z)
    if(trimmed&&Mowing.inside(trimmed,x,z)||covered?.(x,z)||dist<3.2+.43*sin(z*5)||dist<9&&z>0&&Math.abs(x-1.6*sin(z))<.92)continue
    const y=ground(x,z)
    if(y<sea+.045||area===1&&y<sea+4&&f<.8||f<Resources.gravel(area,site,x,z,y-sea))continue
    const patch=.5+.26*cos(.94*x+sin(1.2*z))+.24*sin(.76*z-.49*x)
    const h=(.28+f*.76)*(.56+.82*patch)
    matrix.makeRotationY(angle).scale(scale.set(.54+f*.58,h,.54+f*.58)).setPosition(x,y,z)
    tint.copy(leaf).lerp(straw,min(1,dry*(.38+patch)+.22*f)).multiplyScalar(.78+.34*patch)
    grass.setColorAt(count,tint);grass.setMatrixAt(count++,matrix)
   }
  }
  grass.count=count;grass.instanceMatrix.needsUpdate=true
  if(grass.instanceColor)grass.instanceColor.needsUpdate=true
 }
 return {frame,reset}
}
