// A collected rock is indivisible. Its ID fixes the original shape, size and colour.
const Stones=(()=>{
 const profiles=[
  ['平石',2,1,2],['丸石',1,1,1],['長石',3,1,1],['立石',1,2,1],['塊石',2,2,2],['楕円石',2,1,1]
 ]
 const cache=new Map()
 function profile(id){return profiles[(id-1)%profiles.length]}
 function size(b){
  if(b[3]!==1)return [1,1,1]
  const [,x,y,z]=profile(b[4]);return b[5]%2?[z,y,x]:[x,y,z]
 }
 function intersects(a,b){
  const u=size(a),v=size(b)
  return u.every((n,i)=>a[i]+n>b[i]&&a[i]<b[i]+v[i])
 }
 function data(id){
  if(cache.has(id))return cache.get(id)
  let seed=id*3413
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const [,w,h,d]=profile(id),tint=['#777e7b','#927c64','#676e75','#8d907f','#858184'][id%5]
  const rings=[],faces=[],n=9
  for(let j=0;j<4;j++){
   let points=[]
   for(let i=0;i<n;i++){
    const a=(i+j*.24+random()*.21)*2*Math.PI/n,r=[.67,1,.92,.49][j]*(.81+random()*.26)
    points.push([Math.cos(a)*r,[-.5,-.25,.19,.47][j]+(j===0?0:(random()-.5)*.16),Math.sin(a)*r])
   }
   rings.push(points)
  }
  const all=rings.flat()
  for(let i=0;i<3;i++){
   const arr=all.map(p=>p[i]),lo=Math.min(...arr),hi=Math.max(...arr)
   for(const p of all)p[i]=((p[i]-lo)/(hi-lo)-.5)*[w,h,d][i]
  }
  for(let i=0;i<n;i++){
   const k=(i+1)%n
   for(let j=0;j<3;j++){
    let a=rings[j],b=rings[j+1]
    faces.push([a[i],b[i],b[k]],[a[i],b[k],a[k]])
   }
   faces.push([[0,h/2,0],rings[3][k],rings[3][i]],[[0,-h/2,0],rings[0][i],rings[0][k]])
  }
  const result={faces,tint}
  cache.set(id,result);return result
 }
 function summary(id,r=0){
  const dims=size([0,0,0,1,id,r])
  return profile(id)[0]+' #'+id+'　'+dims.map(n=>n*25).join('×')+' cm'
 }
 return {data,summary,size,intersects,profile}
})()
if(typeof module!=='undefined')module.exports=Stones
