// A separate shader only for worn pieces. The original material is still
// used for the landscape, uncured timber, catalogue and undamaged furniture.
function TimberPatina(T,base){
 // Source tints of the cut timber in furnish(), timberFurniture(), Workshop
 // and Sauna. Tag their shapes before painting, never the stone triangles,
 // wicker, cloth or brass mixed into the same draw call.
 const wood=new Set([
  '#b97743','#b8773f','#af6f37','#935c35','#cf8d4d','#6e4025','#b87742','#8b4b26',
  '#ab6435','#8d4b26','#d89750','#e0a55e','#994f29','#a45a2f','#b97440',
  '#b97340','#d99b54','#704126','#e3b46a',
  '#a2623a','#b77b46','#c98a53','#b7723e','#bd7e51','#ad663b',
  '#693821','#80472c','#70422a','#593326','#804425','#603824'
 ])
 // Tileable stain field, small colonies and pale dust, from a private seed.
 // Mipmaps keep the speckles still when orbiting or zooming out.
 function surface(){
  const n=256,data=new Uint8Array(n*n*4),field=new Float32Array(n*n)
  let seed=2039
  const random=()=>(seed=(seed*16807)%2147483647)/2147483647
  const smooth=t=>t*t*(3-2*t)
  for(const [size,weight] of [[6,.35],[13,.26],[28,.19],[56,.12],[112,.08]]){
   const grid=Float32Array.from({length:size*size},random)
   for(let y=0;y<n;y++){
    const v=y*size/n,j=Math.floor(v),b=smooth(v-j),lo=j*size,hi=(j+1)%size*size
    for(let x=0;x<n;x++){
     const u=x*size/n,i=Math.floor(u),k=(i+1)%size,a=smooth(u-i)
     field[x+y*n]+=weight*((1-b)*((1-a)*grid[lo+i]+a*grid[lo+k])+b*((1-a)*grid[hi+i]+a*grid[hi+k]))
    }
   }
  }
  for(let i=0;i<field.length;i++){
   data[i*4]=Math.round(255*field[i])
   data[i*4+2]=random()*255
   data[i*4+3]=255
  }
  // Clusters of irregular, overlapping droplets with fine satellite spots.
  for(let i=0;i<170;i++){
   const x=random()*n,y=random()*n
   for(let j=0;j<12;j++){
    const cx=Math.round(x+j*(random()-.5)*2),cy=Math.round(y+j*(random()-.5)*2)
    const r=.52+random()**3*3.5,span=Math.ceil(r),tone=118+137*random()
    for(let b=-span;b<=span;b++)for(let a=-span;a<=span;a++){
     const at=(((cy+b+n)%n)*n+(cx+a+n)%n)*4+1
     const t=r*(.8+.4*random())-Math.hypot(a,b)
     if(t>0)data[at]=Math.max(data[at],tone*Math.min(1,t*1.65))
    }
   }
  }
  const map=new T.DataTexture(data,n,n)
  map.wrapS=map.wrapT=T.RepeatWrapping;map.generateMipmaps=true
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter
  map.needsUpdate=true
  return map
 }
 let texture
 const aged=base.clone()
 aged.onBeforeCompile=shader=>{
  base.onBeforeCompile(shader)
  shader.uniforms.woodStain={value:texture??=surface()}
  shader.vertexShader='attribute float woodAge;varying float vWoodAge;\n'+shader.vertexShader.replace(
   '#include <begin_vertex>','#include <begin_vertex>\nvWoodAge=woodAge;')
  shader.fragmentShader='uniform sampler2D woodStain;varying float vWoodAge;\n'+shader.fragmentShader.replace(
   '#include <roughnessmap_fragment>',`
   if(vWoodAge>.5){
    // Local metres keep the growth anchored to the grain when a piece moves.
    float packedAge=floor(vWoodAge+.5);
    float age=mod(packedAge,128.);
    vec3 p=vPoint*.76+fract(floor(packedAge/128.)*vec3(.318,.697,.439));
    vec3 stain=planar(woodStain,p,face);
    float grey=dot(diffuseColor.rgb,vec3(.25,.62,.13));
    vec3 faded=vec3(1.035,1.,.917)*(.67*grey+.103);
    float fade=min(1.,age/68.)*(.45+.51*stain.r);
    diffuseColor.rgb=mix(diffuseColor.rgb,faded,fade);
    if(age>=60.){
     float damage=(age-60.)/39.;
     float bloom=stain.r+.16*(stain.b-.5)+.13*stain.g;
     float edge=.535-.159*damage;
     float spread=smoothstep(edge-.053,edge+.116,bloom);
     float dust=smoothstep(.31,.81,stain.g)*smoothstep(.28,.62,bloom);
     vec3 lichen=mix(vec3(.025,.053,.018),vec3(.183,.233,.087),stain.b);
     lichen=mix(lichen,vec3(.53,.548,.438),dust);
     float cover=max(spread*(.74+.18*damage),dust);
     diffuseColor.rgb=mix(diffuseColor.rgb,lichen*(.65+.62*stain.r),cover);
     detailHeight+=cover*(stain.g*.0021+stain.b*.0015);
    }
   }
   #include <roughnessmap_fragment>`)
 }
 return (piece,i)=>{
  if(!(piece.wear>0)||!WoodCare.eligible(piece))return null
  const code=i%32*128+Math.min(99,Math.max(1,Math.floor(piece.wear)))
  const ranges=[]
  return {
   mark(tint,start,count){if(wood.has(tint))ranges.push([start,start+count])},
   apply(mesh){
    if(!ranges.length)return
    const ages=new Uint16Array(mesh.geometry.attributes.position.count)
    for(const [a,b] of ranges)ages.fill(code,a,b)
    ranges.length=0
    mesh.geometry.setAttribute('woodAge',new T.BufferAttribute(ages,1))
    mesh.material=aged
   }
  }
 }
}
