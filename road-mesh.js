// Topsoil, worn shoulders and the wooden rail share one opaque world mesh.
function RoadMesh(w){
 const {abs,ceil,cos,hypot,max,min,sin}=Math,key='campRoads'
 let previous='',edges=[]
 function contains(x,z){
  return edges.some(([a,b,u,v,n])=>{
   const t=max(0,min(1,((x-a)*u+(z-b)*v)/n))
   return (x-a-u*t)**2+(z-b-v*t)**2<1.18**2
  })
 }
 function clear(){
  const mesh=w.geo[key]
  if(mesh){mesh.removeFromParent();mesh.geometry.dispose();delete w.geo[key]}
 }
 function sync(s){
  const routes=s&&s.roads?Roads.segments(s):[]
  if(!routes.length){clear();previous='';edges=[];return}
  // Segments are camp-relative, so an identical route at a new site still
  // needs a new height profile. Excavations can also change independently.
  const signature=JSON.stringify([s.map,s.site,s.dug,routes])
  if(previous===signature&&w.geo[key])return
  previous=signature;edges=[]
  const water=-(s.site?.h||1)-.08,posts=[],occupied=new Set()
  let vertices=0
  for(const [index,{level,points}] of routes.entries()){
   const improved=level===2,width=improved?.72:.48
   const strip=[],vectors=[]
   for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1],[a,b]=points[i],len=hypot(a-x,b-z)
    if(len<.001)continue
    edges.push([x,z,a-x,b-z,len*len])
    const dx=(a-x)/len,dz=(b-z)/len
    // Short spans in camp follow uneven soil and sharp bends at doorways.
    const steps=ceil(len/(max(abs(x),abs(z))<17?.5:1.46))
    for(let j=0;j<steps;j++){
     strip.push([x+(a-x)*j/steps,z+(b-z)*j/steps])
     vectors.push([-dz,dx])
    }
   }
   if(!strip.length)continue
   strip.push(points[points.length-1])
   let last,post=null
   for(let i=0;i<strip.length;i++){
    const [x,z]=strip[i],n=vectors[i]||vectors[i-1],p=vectors[i-1]||n
    // Miter adjacent strips, with a limit at hairpin turns.
    const scale=max(1.43,1+p[0]*n[0]+p[1]*n[1])
    const nx=(p[0]+n[0])/scale,nz=(p[1]+n[1])/scale
    const fade=min(1,.55+.24*min(i,strip.length-i-1))
    const grain=sin(x*3.4+z*5.9),wear=cos(x*2.9-z*3.8)
    const across=(offset,rise)=>{
     const a=x+nx*offset,b=z+nz*offset
     return [a,w.ground(a,b)+rise+index*.001,b]
    }
    const r=width*fade
    const row=[across(-r*(1+.09*grain),.009),across(-r*(.69+.07*wear),.028),
     across(r*(.69-.06*grain),.028),across(r*(1+.1*wear),.009)]
    if(last){
     for(let j=0;j<3;j++){
      const color=j===1?(improved?'#deaf78':'#d7a16b'):'#967450'
      w.quad(last[j],last[j+1],row[j+1],row[j],color,.96+.056*grain+.035*wear)
      vertices+=6
     }
    }
    last=row
    if(!improved)continue
    const [a,y,b]=across(width+.11,0)
    // Leave the camp, collection points and water crossings accessible.
    if(max(abs(a),abs(b))<5.3||y<water+.06||i===strip.length-1){post=null;continue}
    const gap=post?hypot(post[0]-a,post[2]-b):Infinity
    if(gap<3.25)continue
    const cell=Math.round(a)+','+Math.round(b)
    if(occupied.has(cell)){post=null;continue}
    occupied.add(cell)
    const top=[a,y+.68,b]
    posts.push([[a,y-.1,b],[a,y+.81,b],.059,'#714529',.049])
    if(gap<5.4&&abs(post[1]-top[1])<2.7)posts.push([post,top,.038,'#a76f40',.033])
    post=top
   }
  }
  if(!vertices){clear();return}
  for(const args of posts)w.rod(...args,5)
  const mesh=w.flush(key,undefined,false)
  // Apply the world's existing ground texture only to the soil, not rails.
  mesh.geometry.attributes.surfaceKind.array.fill(1,0,vertices)
 }
 return {sync,contains}
}
