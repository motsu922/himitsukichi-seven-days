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
  const {sin,cos,hypot,exp,PI}=Math
  function map(kind,sample){
   const tex=new T.DataTexture(paint(kind,sample),size,size)
   tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true
   tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.needsUpdate=true
   textures.push(tex)
   return tex
  }
  function pieces(roasted,liquid){
   const surface=map(roasted?'seared':'fresh',(u,v,at,rng)=>{
    const flakes=.46*at(5)+.32*at(13)+.22*at(41)
    const p=roasted?Math.max(0,.68-flakes)**1.55*280+Math.max(0,rng()-.954)*1600:24*(1-flakes)
    const l=255-p*.71-(roasted?18:9)*rng()
    return [l,l-.46*p,l-.83*p,255]
   })
   // Tiny bump heights catch the sun without extra meshes or draw calls.
   return new T.MeshStandardMaterial({vertexColors:true,map:surface,bumpMap:surface,bumpScale:roasted?.00024:.00011,roughness:liquid?.29:roasted?.39:.33})
  }
  function stock(color,juice){
   const surface=map('stock',(u,v,at,rng)=>{
    const x=2*u-1,y=2*v-1,r=hypot(x,y)
    const band=exp(-(((r-.95)*52)**2))
    const sheen=band*(.45+.55*sin(7*x+2*y))
    const l=255-16*at(5)-9*at(16)-5*rng()-65*r**9+55*sheen
    return [l,l-14*r**4,l-22*r**4,255]
   })
   return new T.MeshStandardMaterial({color,map:surface,roughness:juice?.19:.27,metalness:.02})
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
  return {pieces,stock,board,vapour}
 }
})()
