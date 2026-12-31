// 古い道路 (user's ask, Dec 31): one old road that people still walk runs
// through every map. Things thrown away along it are why iron plates and finds
// turn up beside it more often than anywhere else. It is part of the land, not
// one of the paths the player builds (roads.js calls those 道).
// All numbers here are provisional.
const OldRoad=(()=>{
 const {abs,min,max,hypot,round,floor,ceil,sin}=Math
 const field=()=>typeof Field!=='undefined'?Field:require('./field.js')
 // Half the paved width, the clear verge around it, and how far a new camp
 // has to stay from the middle of the road.
 const half=1.6,verge=2.7,apart=30
 const lines=new Map(),detours=new WeakMap()

 // ---- Where it runs. A coarse grid over the 1 km map, walked once per
 // region: gentle slopes, off the banks, clear of caves, falls and the
 // gathering grounds. No random stream of the land is touched.
 const size=20,cells=51,at=i=>i*size-500
 function survey(m){
  const f=field(),marks=f.landmarks(m),pins=f.spotNodes(m).flat(),n=cells*cells
  const cost=new Float64Array(n),h=new Float64Array(n),east=new Uint8Array(n)
  for(let j=0;j<cells;j++)for(let i=0;i<cells;i++){
   const x=at(i),z=at(j),k=j*cells+i,d=f.shore(m,x,z)
   h[k]=f.height(m,x,z);east[k]=Number(x>f.channel(m,z))
   if(d<5||m===1&&!east[k]){cost[k]=Infinity;continue}
   let c=1+(d<24?(24-d)*.7:0)
   for(const p of marks){const r=hypot(p.x-x,p.z-z);if(r<48)c+=r<34?400:6}
   for(const [a,b] of pins){const r=hypot(a-x,b-z);if(r<34)c+=4}
   // The first camp of many saves stands here.
   const r=hypot(x-210,z);if(r<75)c+=12
   if(abs(x)>455)c+=2
   cost[k]=c
  }
  // Cheapest way from any start cell to every other cell on that bank.
  function reach(starts,side){
   const best=new Float64Array(n).fill(Infinity),from=new Int32Array(n).fill(-1),heap=[]
   const push=(v,k)=>{let i=heap.push([v,k])-1;while(i){const p=i-1>>1;if(heap[p][0]<=heap[i][0])break;[heap[p],heap[i]]=[heap[i],heap[p]];i=p}}
   const pop=()=>{
    const top=heap[0],last=heap.pop()
    if(heap.length){heap[0]=last;for(let i=0;;){let c=2*i+1;if(c>=heap.length)break;if(c+1<heap.length&&heap[c+1][0]<heap[c][0])c++;if(heap[i][0]<=heap[c][0])break;[heap[c],heap[i]]=[heap[i],heap[c]];i=c}}
    return top
   }
   for(const [k,v] of starts)if(cost[k]<Infinity&&east[k]===side){best[k]=v;push(v,k)}
   while(heap.length){
    const [v,k]=pop()
    if(v>best[k])continue
    const i=k%cells,j=floor(k/cells)
    for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){
     const u=i+a,w=j+b,q=w*cells+u
     if(!a&&!b||u<0||w<0||u>=cells||w>=cells||cost[q]===Infinity||east[q]!==side)continue
     const len=hypot(a,b),middle=f.height(m,at(i)+a*size/2,at(j)+b*size/2)
     const grade=2*max(abs(middle-h[k]),abs(h[q]-middle))/(len*size)
     const next=v+len*(cost[q]+cost[k])/2+len*(grade*12)**2+(grade>.38?len*(grade-.38)*160:0)
     if(next<best[q]){best[q]=next;from[q]=k;push(next,q)}
    }
   }
   return {best,trace(k){const path=[];for(;k>=0;k=from[k])path.push([at(k%cells),at(floor(k/cells))]);return path.reverse()}}
  }
  // An edge of the map, preferring the middle of the bank.
  function edge(j,side){
   const row=[];for(let i=1;i<cells-1;i++)if(east[j*cells+i]===side&&cost[j*cells+i]<Infinity)row.push(j*cells+i)
   if(!row.length)return []
   const mid=(at(row[0]%cells)+at(row.at(-1)%cells))/2
   return row.map(k=>[k,abs(at(k%cells)-mid)/size*.8])
  }
  const cheapest=(run,ends)=>ends.reduce((a,[k,v])=>run.best[k]+v<a[1]?[k,run.best[k]+v]:a,[-1,Infinity])[0]
  if(m===1){
   const run=reach(edge(0,1),1),k=cheapest(run,edge(cells-1,1))
   return k<0?[]:[run.trace(k)]
  }
  // Inland the road comes down one bank, reaches the river at a landing where
  // people cross by boat, and goes back up the other bank. So every camp has
  // it on its own side, and crossing still takes a boat.
  const pond=f.pond(m),dir=pond[1]>0?-1:1,first=dir>0?0:cells-1
  const right=reach(edge(first,1),1),left=reach(edge(first,0),0)
  let pick=null
  for(let j=0;j<cells;j++){
   const z=at(j)*dir
   if(z<230||z>430)continue
   const row=side=>{
    let best=-1
    for(let i=0;i<cells;i++){const k=j*cells+i;if(east[k]===side&&cost[k]<Infinity&&(best<0||side===0||at(i)<at(best%cells)))if(side===0||best<0)best=k}
    return best
   }
   const a=row(1),b=row(0)
   if(a<0||b<0)continue
   const c=f.channel(m,at(j)),reachA=at(a%cells)-c,reachB=c-at(b%cells)
   const shoreA=max(1,f.shore(m,at(a%cells),at(j))),shoreB=max(1,f.shore(m,at(b%cells),at(j)))
   const score=right.best[a]+left.best[b]+(reachA+reachB)/8+abs(z-330)/60+160*(max(0,h[a]/shoreA-.3)+max(0,h[b]/shoreB-.3))
   if(!pick||score<pick.score)pick={score,a,b,z:at(j)}
  }
  if(!pick)return []
  // Both ends run on to the water's edge.
  const bank=(path,side)=>{
   const [x,z]=path.at(-1)
   let u=x
   while(f.shore(m,u-side*2,z)>1.6&&abs(u)<500)u-=side*2
   return path.concat([[u,z]])
  }
  return [bank(right.trace(pick.a),1),bank(left.trace(pick.b),-1)]
 }
 // Round off the grid steps and sample every four metres.
 function smooth(path){
  let p=path.filter((_,i)=>i===0||i>=path.length-2||i%2===0)
  for(let k=0;k<4;k++){
   const q=[p[0]]
   for(let i=1;i<p.length;i++){
    const [a,b]=p[i-1],[c,d]=p[i]
    if(i>1)q.push([a*.75+c*.25,b*.75+d*.25]);if(i<p.length-1)q.push([a*.25+c*.75,b*.25+d*.75])
   }
   q.push(p.at(-1));p=q
  }
  return resample(p)
 }
 function resample(p,gap=4){
  const out=[p[0]]
  let left=gap
  for(let i=1;i<p.length;i++){
   let [a,b]=p[i-1];const [c,d]=p[i]
   let len=hypot(c-a,d-b)
   while(len>=left){
    a+=(c-a)*left/len;b+=(d-b)*left/len
    out.push([a,b]);len-=left;left=gap
   }
   left-=len
  }
  if(hypot(out.at(-1)[0]-p.at(-1)[0],out.at(-1)[1]-p.at(-1)[1])>.5)out.push(p.at(-1))
  return out
 }
 function index(parts){
  const cellsAt=new Map(),segments=[]
  parts.forEach((part,k)=>{for(let i=1;i<part.length;i++){
   const [x,z]=part[i-1],[a,b]=part[i],id=segments.push([x,z,a-x,b-z,(a-x)**2+(b-z)**2||1,k,i])-1
   for(let u=floor((min(x,a)-6)/16);u<=floor((max(x,a)+6)/16);u++)for(let v=floor((min(z,b)-6)/16);v<=floor((max(z,b)+6)/16);v++){
    const key=u*4096+v;(cellsAt.get(key)||cellsAt.set(key,[]).get(key)).push(id)
   }
  }})
  // Distance from the middle of the road, or Infinity beyond six metres.
  function off(x,z){
   let best=Infinity
   for(const id of cellsAt.get(floor(x/16)*4096+floor(z/16))||[]){
    const [a,b,u,v,n]=segments[id],t=max(0,min(1,((x-a)*u+(z-b)*v)/n))
    best=min(best,hypot(x-a-u*t,z-b-v*t))
   }
   return best>6?Infinity:best
  }
  return {parts,off}
 }
 function base(m){
  const key=(field().seed||0)+','+m
  if(!lines.has(key)){
   if(lines.size>12)lines.clear()
   lines.set(key,index(survey(m).map(smooth)))
  }
  return lines.get(key)
 }
 // Camps set up before the road existed may stand on it. The road goes round
 // them instead: the nearest stretch becomes an arc past the plot.
 function around(m,parts,sites){
  const f=field()
  for(const c of sites)parts=parts.map(part=>{
   if(!part.some(([x,z])=>hypot(x-c.x,z-c.z)<apart))return part
   const inside=i=>hypot(part[i][0]-c.x,part[i][1]-c.z)<apart+10
   let from=part.findIndex((_,i)=>inside(i)),to=part.length-1
   while(!inside(to))to--
   from=max(0,from-1);to=min(part.length-1,to+1)
   const a=Math.atan2(part[from][1]-c.z,part[from][0]-c.x),b=Math.atan2(part[to][1]-c.z,part[to][0]-c.x)
   const r0=max(apart+4,hypot(part[from][0]-c.x,part[from][1]-c.z)),r1=max(apart+4,hypot(part[to][0]-c.x,part[to][1]-c.z))
   const ways=[1,-1].map(sign=>{
    let turn=((b-a)*sign%(2*Math.PI)+2*Math.PI)%(2*Math.PI)
    const steps=max(3,ceil(turn*8)),arc=[]
    for(let i=0;i<=steps;i++){
     const u=i/steps,w=a+sign*turn*u,r=(r0*(1-u)+r1*u)*(1-.25*sin(Math.PI*u))+(apart+4)*.25*sin(Math.PI*u)
     arc.push([c.x+r*Math.cos(w),c.z+r*Math.sin(w)])
    }
    const dry=min(...arc.map(([x,z])=>f.shore(m,x,z)))
    return {arc,score:turn+(dry<4?20+4-dry:0)+(arc.some(([x,z])=>abs(x)>499||abs(z)>499)?9:0)}
   }).sort((p,q)=>p.score-q.score)
   return resample([...part.slice(0,from),...ways[0].arc,...part.slice(to+1)])
  })
  return parts
 }
 // The road as this save sees it, in map metres.
 function road(s){
  if(!s?.site)return null
  const f=field()
  if(!f.seed!==!s.site.seed||f.seed&&f.seed!==s.site.seed)return null
  // Asked for every plant and tree, so the last answer is kept.
  let mark=s.site.x*1013+s.site.z
  for(const p of s.spots||[])if(p?.site)mark=mark*1.7+p.site.x*1013+p.site.z
  if(recent&&recent.map===s.map&&recent.seed===(f.seed||0)&&recent.mark===mark)return recent.road
  const found=lay(s)
  recent={map:s.map,seed:f.seed||0,mark,road:found}
  return found
 }
 let recent=null
 function lay(s){
  const f=field(),whole=base(s.map)
  if(!whole.parts.length)return null
  const sites=[s.site,...(s.spots||[]).map(p=>p?.site)].filter(p=>p&&Number.isFinite(p.x)&&whole.parts.some(q=>q.some(([x,z])=>abs(x-p.x)<apart&&abs(z-p.z)<apart&&hypot(x-p.x,z-p.z)<apart)))
  if(!sites.length)return whole
  const key=JSON.stringify([f.seed,s.map,sites.map(p=>[p.x,p.z])]),last=detours.get(whole)
  if(last?.key===key)return last.road
  const made=index(around(s.map,whole.parts,sites))
  detours.set(whole,{key,road:made})
  return made
 }
 // Camp metres. Plants, trees, rocks and grass leave the road and its verge free.
 function contains(s,x,z,pad=verge){
  const r=road(s)
  return !!r&&r.off(x+s.site.x,z+s.site.z)<pad
 }
 const paved=(m,x,z,pad=verge)=>base(m).off(x,z)<pad

 // ---- Looking for things beside it.
 const dayOf=s=>floor((s.turn||0)/4)
 function draw(s,salt){
  let n=Math.imul((s.eventSeed||0)^salt,0x9e3779b1)^Math.imul(dayOf(s)+1,0x85ebca6b)^Math.imul((s.site?.x||0)*1009+(s.site?.z||0),0xc2b2ae35)
  n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b)
  return ((n^(n>>>16))>>>0)/4294967296
 }
 // Today's place to search: near where the road passes the camp, a little
 // further up or down it each day, on the camp's own bank.
 const spots=new WeakMap()
 function spot(s){
  const r=road(s)
  if(!r)return null
  const key=[s.map,s.site.seed,s.site.x,s.site.z,dayOf(s),s.eventSeed].join(),last=spots.get(r)
  if(last?.key===key)return last.spot
  const f=field(),west=s.site.x<f.channel(s.map,s.site.z)
  let best=null
  r.parts.forEach((part,k)=>part.forEach(([x,z],i)=>{
   if(s.map!==1&&x<f.channel(s.map,z)!==west||abs(x)>488||abs(z)>488||f.shore(s.map,x,z)<6)return
   const d=hypot(x-s.site.x,z-s.site.z)
   if(!best||d<best.d)best={k,i,d}
  }))
  let found=null
  if(best){
   const part=r.parts[best.k],start=round((draw(s,0x726f6164)-.5)*30)
   for(let n=0;n<part.length&&!found;n++){
    const i=best.i+start+(n%2?1:-1)*ceil(n/2)
    if(i<1||i>part.length-2)continue
    const [x,z]=part[i],[a,b]=part[i-1],[c,d]=part[i+1],len=hypot(c-a,d-b)||1
    for(const side of draw(s,0x73696465)<.5?[1,-1]:[-1,1]){
     const nx=-(d-b)/len*side,nz=(c-a)/len*side
     const face=[x+nx*2.15,z+nz*2.15]
     if(abs(face[0])>492||abs(face[1])>492||f.shore(s.map,...face)<3||f.landmarks(s.map).some(p=>hypot(p.x-face[0],p.z-face[1])<22))continue
     if(abs(f.height(s.map,...face)-f.height(s.map,x,z))>1.1)continue
     found={x:face[0],z:face[1],stand:[x+nx*1.3,z+nz*1.3],road:[x,z],distance:round(hypot(face[0]-s.site.x,face[1]-s.site.z))};break
    }
   }
  }
  spots.set(r,{key,spot:found})
  return found
 }
 // One search a day. Three empty days in a row are followed by a plate.
 const odds={plate:.35,find:.08},patience=3
 const searched=s=>s.roadside?.day===dayOf(s)
 function reason(s){
  return !spot(s)?'道路がありません':searched(s)?'今日はもう探しました':''
 }
 // Only what people throw out of a car or carry this far: machines and paint.
 // Furniture stays a rare find elsewhere, so the road alone never fills the book.
 const dumped=['tv','microwave','radio','fan','heater','toaster','kettle','riceCooker','mixer','coffeeMaker','vacuum','iron','hairDryer','clock','phone','boombox','computer','gameConsole','sprayBlack','sprayWhite']
 function search(s){
  const n=s.roadside?.empty||0
  const owned=k=>s.collection?.[k]||s.salvage?.[k]||s.layout?.some(p=>p.type===k)
  const left=dumped.filter(k=>!owned(k))
  const find=left.length&&draw(s,0x66696e64)<odds.find?left[floor(draw(s,0x77686174)*left.length)]:null
  const plate=draw(s,0x69726f6e)<odds.plate||!find&&n>=patience?1:0
  return {plate,find}
 }
 function searchedNow(s,{plate,find}){s.roadside={day:dayOf(s),empty:plate||find?0:(s.roadside?.empty||0)+1}}
 return {half,verge,apart,odds,patience,dumped,road,base,contains,paved,spot,reason,searched,search,searchedNow}
})()
if(typeof module!=='undefined')module.exports=OldRoad
