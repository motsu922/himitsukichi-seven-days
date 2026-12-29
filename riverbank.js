// Fine shingle repeats on the ground material. Larger stones are anchored
// in regional cells and batched separately from the walkable terrain.
const Riverbank=(()=>{
 const {sin,cos,PI,max,min,floor}=Math
 function stream(seed){
  return ()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296
 }
 function texture(T){
  const n=256,data=new Uint8Array(n*n*4),rand=stream(59271)
  // Linear albedo in RGB, a rounded relief profile in alpha. Wrap the
  // stamps at both edges so even a grazing view has no seams.
  for(let i=0;i<data.length;i+=4){
   const sand=42+rand()*34
   data.set([sand,sand*.87,sand*.68,rand()*48],i)
  }
  for(let j=0;j<1850;j++){
   const x=n*rand(),y=n*rand(),angle=PI*rand(),c=cos(angle),s=sin(angle)
   const a=1.4+rand()**2*6.5,b=a*(.49+.47*rand()),r=Math.ceil(a+1)
   const value=32+rand()*118,warm=rand()*.33-.13
   for(let u=-r;u<=r;u++)for(let v=-r;v<=r;v++){
    const dx=floor(x)+u-x,dy=floor(y)+v-y
    const q=((dx*c+dy*s)/a)**2+((dy*c-dx*s)/b)**2
    if(q>1.24)continue
    const i=4*((floor(x+u)&255)+n*(floor(y+v)&255))
    const h=Math.sqrt(max(0,1-q)),height=(65+22*a)*h
    if(data[i+3]>height+48)continue
    const l=value*(.38+.59*h+.12*rand())
    data.set([l*(1+warm),l,l*(1-warm)],i)
    data[i+3]=height
   }
  }
  const tex=new T.DataTexture(data,n,n)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter
  tex.generateMipmaps=true;tex.needsUpdate=true
  return tex
 }
 function renderer(w){
  const T=THREE,shape=new T.IcosahedronGeometry(1,1),points=shape.attributes.position
  const colors=[],pose=new T.Object3D(),tint=new T.Color()
  const palette=['#ada392','#c2b9a8','#807e7b','#686863','#87796e','#9a8d78','#d0cbbd','#7d8587']
  for(let i=0;i<points.count;i++){
   const x=points.getX(i),y=points.getY(i),z=points.getZ(i)
   const f=.98+.054*sin(x*4+y*3+z)+.06*cos(z*4-x*1.9)
   points.setXYZ(i,x*f,y*f,z*f)
   const light=min(1,.64+.55*y)
   colors.push(light,light,light)
  }
  shape.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.72})
  return function decorate(state,soil,sea,step,sample,x0,z0,waterCount=6){
   const {map,site}=state
   if(map===1||!site)return
   const X=x0+site.x,Z=z0+site.z
   // Bound the change in bank position over half a tile, including the
   // steepest channel and width variation. Most inland tiles exit here.
   const d=Field.waterInfo(map,X+10,Z+10)[0]
   if(d< -32||d>41)return
   const n=sample.length,cover=new Float32Array(n*n)
   let any=false
   for(let a=0;a<n;a++)for(let b=0;b<n;b++){
    const amount=Resources.gravel(map,site,x0+a*step,z0+b*step,sample[a][b]-sea,step*1.8)
    if(amount){cover[a*n+b]=amount;any=true}
   }
   if(!any)return
   // Duplicate corners at the same coordinates receive identical weights
   // on both sides of a tile boundary. Keep excavations and the water clear.
   const g=soil.geometry,p=g.attributes.position,uv=new Float32Array(p.count*2)
   for(let i=0;i<p.count-waterCount;i++){
    const x=p.getX(i),z=p.getZ(i),y=p.getY(i)
    const a=Math.round((x-x0)/step),b=Math.round((z-z0)/step)
    if(y<sample[a][b]-.01)continue
    uv[i*2]=cover[a*n+b]
    uv[i*2+1]=max(0,min(1,1.18-(y-sea)*2.34+.12*sin(x*2.7+z*3.8)))
   }
   g.setAttribute('uv',new T.BufferAttribute(uv,2))
   const stones=[],cell=.63
   for(let i=floor(X/cell);i*cell<X+20;i++)for(let j=floor(Z/cell);j*cell<Z+20;j++){
    const rand=stream(Math.imul(i,73856093)^Math.imul(j,19349663)^Field.seed)
    const x=(i+.12+.76*rand())*cell-site.x,z=(j+.12+.76*rand())*cell-site.z
    if(x<x0||x>=x0+20||z<z0||z>=z0+20)continue
    // Match the actual two ground triangles, including the coarser distant tiles.
    const u=(x-x0)/step,v=(z-z0)/step,a=floor(u),b=floor(v),dx=u-a,dz=v-b
    const height=sample[a][b]*(1-max(dx,dz))+sample[a+1][b+1]*min(dx,dz)
     +(dx>dz?sample[a+1][b]:sample[a][b+1])*Math.abs(dx-dz)
    const rise=height-sea
    if(rand()>=Resources.gravel(map,site,x,z,rise)*.62||state.dug?.[Resources.tag(x,z)]||w.onRoad?.(x,z))continue
    const r=.036+.205*rand()**3
    if(Field.waterInfo(map,x+site.x,z+site.z)[0]<r*2)continue
    pose.position.set(x,height-.045*r,z)
    pose.rotation.set((rand()-.5)*.34,rand()*PI,(rand()-.5)*.43)
    pose.scale.set(r,r*(.32+.36*rand()),r*(.54+.41*rand()))
    pose.updateMatrix()
    tint.set(palette[floor(rand()*palette.length)]).multiplyScalar(.49+.51*min(1,rise*2))
    stones.push([pose.matrix.clone(),tint.clone()])
   }
   if(!stones.length)return
   const mesh=new T.InstancedMesh(shape,material,stones.length)
   mesh.name=soil.name+'-cobbles';mesh.castShadow=mesh.receiveShadow=true
   stones.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color)})
   w.scene.add(mesh)
   return mesh
  }
 }
 return {texture,renderer}
})()
if(typeof module!=='undefined')module.exports=Riverbank
