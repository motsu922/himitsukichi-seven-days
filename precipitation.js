// Rebuild with positionParts. Only rasterize the actual roof meshes, once
// per wet layout, so a transparent flysheet still casts a rain shadow.
function Precipitation(layout,parts){
 const {min,max,floor,ceil}=Math,roofs=[],scale=16
 let left=Infinity,right=-Infinity,near=Infinity,far=-Infinity
 for(let i=0;i<layout.length;i++){
  const {type,cw=4,cd=4}=layout[i],group=parts[i]
  if(!group||type!=='shelter'&&!Layout.canopy(type)&&type!=='cottage'&&type!=='sauna'&&type!=='fireStove')continue
  const timber=group.getObjectByName('shelterRoof')
  const mesh=type==='sauna'?group.getObjectByName('saunaShell'+i):
   type==='cottage'?group.getObjectByName('cottageRoof'+i):
   type!=='shelter'?group.getObjectByName('extra'+i):timber||
    (group.getObjectByName('tentFloor')&&group.getObjectByName('camp'))
  if(!mesh)continue
  roofs.push(mesh)
  // A timber shelter's optional front awning belongs to the camp mesh.
  const awning=timber&&group.getObjectByName('camp')
  if(awning)roofs.push(awning)
  const {x,z}=group.position,r=type==='roof'||type==='fireStove'?1.25:type==='tarp'||Layout.flies[type]?2.5:type==='cottage'?max(cw,cd)/2+1:4
  left=min(left,x-r);right=max(right,x+r);near=min(near,z-r);far=max(far,z+r)
 }
 if(!roofs.length)return null
 const width=ceil((right-left)*scale)+1,depth=ceil((far-near)*scale)+1
 let heights,top=-Infinity
 function bake(){
  heights=new Float32Array(width*depth).fill(-Infinity)
  for(const mesh of roofs){
   mesh.updateWorldMatrix(true,false)
   const m=mesh.matrixWorld.elements,v=mesh.geometry.attributes.position.array
   // All camp pieces use the non-indexed triangle lists from world.flush.
   const x=[],y=[],z=[]
   for(let i=0;i<v.length;i+=9){
    for(let j=0,k=i;j<3;j++,k+=3){
     const a=v[k],b=v[k+1],c=v[k+2]
     x[j]=(m[0]*a+m[4]*b+m[8]*c+m[12]-left)*scale
     y[j]=m[1]*a+m[5]*b+m[9]*c+m[13]
     z[j]=(m[2]*a+m[6]*b+m[10]*c+m[14]-near)*scale
    }
    const dx=x[1]-x[0],dz=z[1]-z[0],ex=x[2]-x[0],ez=z[2]-z[0],area=dx*ez-dz*ex
    if(Math.abs(area)<.00001)continue
    const x0=ceil(min(x[0],x[1],x[2])),x1=floor(max(x[0],x[1],x[2]))
    const z0=ceil(min(z[0],z[1],z[2])),z1=floor(max(z[0],z[1],z[2]))
    for(let row=z0;row<=z1;row++)for(let col=x0;col<=x1;col++){
     const u=((col-x[0])*ez-(row-z[0])*ex)/area,w=((row-z[0])*dx-(col-x[0])*dz)/area
     if(u<-.0001||w<-.0001||u+w>1.0001)continue
     const h=y[0]+u*(y[1]-y[0])+w*(y[2]-y[0]),k=row*width+col
     if(h>heights[k])heights[k]=h
     top=max(top,h)
    }
   }
  }
 }
 return function clipRain(buf,origin){
  if(!heights)bake()
  for(let i=0;i<buf.length;i+=6){
   const low=buf[i+4]+origin.y
   if(low>=top)continue
   const x=floor((buf[i]+origin.x-left)*scale),z=floor((buf[i+2]+origin.z-near)*scale)
   if(x<0||x+2>=width||z<0||z+1>=depth)continue
   // Both endpoints share z. The lower end leans up to 7.1 cm along +X.
   const k=z*width+x,j=k+width
   const h=max(heights[k],heights[k+1],heights[k+2],heights[j],heights[j+1],heights[j+2])
   if(low>=h)continue
   const high=buf[i+1]+origin.y
   if(high<=h){
    buf[i+3]=buf[i];buf[i+1]=buf[i+4]=h-origin.y
   }else{
    buf[i+3]=buf[i]+(buf[i+3]-buf[i])*(high-h)/(high-low)
    buf[i+4]=h-origin.y
   }
  }
 }
}
