// Walking routes use the survey's metres internally. Only the public result is camp-relative.
const Trail=((Field,Layout,Stones)=>{
 const {min,max,abs,hypot,sin,cos}=Math
 const distance=(a,b)=>hypot(a[0]-b[0],a[1]-b[1])
 const inside=([x,z])=>abs(x)<=500&&abs(z)<=500
 const nodeIndex={wood:0,stone:1,berry:2,roots:3,fish:4,hunt:5,bamboo:0}
 const sizes={timber:[.5,.5,.5],post:[.25,2,.25],beam:[2,.25,.25],bamboo:[1.5,1.5,.125],floor:[1,.125,1],soil:[.5,.25,.5]}

 function terrainObstacles(map,site){
  const cave=typeof CampCave!=='undefined'?CampCave:require('./cave.js')
  const sources=typeof Resources!=='undefined'?Resources:require('./resources.js')
  return Field.landmarks(map).filter(p=>sources.allowed(site,p)).flatMap(({kind,x,z})=>kind==='cave'?cave.obstacles(x,z):[{x,z:z-2.1,w:13.2,d:7.6}])
 }
 function obstacles(s,site,trees,extra=[]){
  const boxes=[],layout=Layout.initial(s)
  function add(x,z,w,d,pad=.27){
   boxes.push({x:x+site.x,z:z+site.z,w:w/2+pad,d:d/2+pad})
  }
  for(const item of layout){
   if(item.type==='roof'||item.type==='deck')continue
   const p=Layout.absolute(layout,item)
   add(p.x,p.z,...Layout.dimensions(p))
  }
  if(site.loft)add(-3.375,-3.375,3.25,3.25)
  for(const b of s.pieces||[]){
   let [w,h,d]=b.k==='stone'?Stones.size([0,0,0,1,b.id,b.dir]).map(v=>v/4):sizes[b.k]
   if(b.k!=='stone'&&b.dir%2)[w,d]=[d,w]
   const ground=max(abs(b.x),abs(b.z))<Layout.radius?Layout.terrain(site,b.x,b.z)-.04:Field.height(s.map,b.x+site.x,b.z+site.z)-site.h-.08
   if(b.y-h/2<ground+1.76&&b.y+h/2>ground+.29)add(b.x,b.z,w,d)
  }
  for(const [x,z] of trees)add(x,z,0,0,.42)
  for(const {x,z,w,d} of extra)add(x,z,w,d)
  for(const {x,z,w,d} of terrainObstacles(s.map,site))add(x-site.x,z-site.z,w,d)
  return boxes
 }
 // Separating axes of a segment and an axis-aligned footprint, including diagonal corner cuts.
 function hits(a,b,o){
  const dx=b[0]-a[0],dz=b[1]-a[1],x=a[0]-o.x,z=a[1]-o.z
  return abs(x+dx/2)<=o.w+abs(dx)/2&&abs(z+dz/2)<=o.d+abs(dz)/2&&abs(x*dz-z*dx)<=o.w*abs(dz)+o.d*abs(dx)
 }

 // Each river bank (or coastline) is a single-valued function of z. Cache it once per region.
 const banks=new Map()
 function bank(map,side){
  const key=(Field.seed||0)+','+map+','+side
  if(!banks.has(key)){
   const rows=Array.from({length:1001},(_,i)=>{
    const z=i-500,x=Field.channel(map,z)
    return x-side*Field.waterInfo(map,x,z)[0]
   })
   if(banks.size>12)banks.clear()
   banks.set(key,rows)
  }
  return banks.get(key)
 }

 // Bend long open stretches gently toward lower ground, with a straight tangent at each end.
 // Keep a straight line if neither arc clears all the obstacles and shorelines.
 function bends(map,path,clear,dry){
  const trail=[path[0]]
  for(let j=1;j<path.length;j++){
   const a=path[j-1],b=path[j],length=distance(a,b),count=Math.round(length/25)
   if(count>=2){
    const dx=b[0]-a[0],dz=b[1]-a[1],width=min(.03,6/length)
    const point=(t,w)=>[a[0]+dx*t-dz*w,a[1]+dz*t+dx*w]
    const downhill=Field.height(map,...point(.5,width))<Field.height(map,...point(.5,-width))?1:-1
    for(const sign of [downhill,-downhill]){
     const arc=[a]
     for(let i=1;i<count;i++){
      const t=i/count
      arc.push(point(t,sign*width*sin(Math.PI*t)**2*cos((t-.5)*length/47)))
     }
     arc.push(b)
     if(arc.every((p,i)=>!i||dry(p)&&clear(arc[i-1],p))){
      trail.push(...arc.slice(1,-1))
      break
     }
    }
   }
   trail.push(b)
  }
  return trail
 }

 // A* over visible turning points on the land contours and obstacle corners.
 function walk(map,side,start,end,boxes,local=false){
  const rows=bank(map,side),[cx,cz]=Field.pond(map)
  const dry=p=>inside(p)&&Field.shore(map,...p)>.25
  const clear=(a,b)=>{
   const dx=b[0]-a[0],dz=b[1]-a[1],x=cx-a[0],z=cz-a[1]
   const t=min(1,max(0,(x*dx+z*dz)/(dx*dx+dz*dz||1)))
   if((x-t*dx)**2+(z-t*dz)**2<73.25**2)return false
   // Check every three metres. The margin covers bank curvature between samples.
   for(let r=Math.ceil(min(a[1],b[1]));r<max(a[1],b[1]);r+=3){
    if(side*(a[0]+(r-a[1])*dx/dz-rows[r+500])<.2)return false
   }
   return !boxes.some(o=>hits(a,b,o))
  }
  if(local&&(!dry(start)||!dry(end)||side*(end[0]-Field.channel(map,end[1]))<=0||
   boxes.some(o=>hits(start,start,o)||hits(end,end,o))))return null
  if(clear(start,end))return bends(map,[start,end],clear,dry)
  const points=[start,end]
  function offer(x,z){
   const p=[x,z]
   if(local&&distance(start,p)>20)return
   if(dry(p)&&side*(x-Field.channel(map,z))>0&&!boxes.some(o=>hits(p,p,o)))points.push(p)
  }
  for(let i=0;i<=1000;i+=10)offer(rows[i]+side*1.6,i-500)
  for(let i=0;i<32;i++)offer(cx+75*cos(i*Math.PI/16),cz+75*sin(i*Math.PI/16))
  const gap=local?.025:.08
  for(const o of boxes)for(const x of [-1,1])for(const z of [-1,1])offer(o.x+x*(o.w+gap),o.z+z*(o.d+gap))
  const cost=points.map(()=>Infinity),prev=[],todo=new Set([0]),remaining=points.map(p=>distance(p,end))
  cost[0]=0
  while(todo.size){
   let j,score=Infinity
   for(const k of todo)if(cost[k]+remaining[k]<score){score=cost[k]+remaining[k];j=k}
   if(j===1){
    const path=[]
    for(;j!==undefined;j=prev[j])path.push(points[j])
    return bends(map,path.reverse(),clear,dry)
   }
   todo.delete(j)
   for(let k=1;k<points.length;k++){
    const d=cost[j]+distance(points[j],points[k])
    if(d>=cost[k]||d+remaining[k]>=cost[1]||!clear(points[j],points[k]))continue
    cost[k]=d;prev[k]=j;todo.add(k)
   }
  }
  if(local)return null
  // A player may have sealed off their spawn. Keep the already-committed outing on land.
  return boxes.length?walk(map,side,start,end,[]):[start,end]
 }

 // Prefer a short, straight crossing, including diagonal cuts across bends.
 function crossing(map,side,start,end,boxes){
  const near=bank(map,side),far=bank(map,-side)
  let best=Infinity,pair
  for(let i=0;i<=1000;i+=5){
   const a=[near[i]+side*1.3,i-500]
   if(boxes.some(o=>hits(a,a,o)))continue
   for(let j=max(0,i-65);j<=min(1000,i+65);j+=5){
    const b=[far[j]-side*1.3,j-500]
    const score=distance(start,a)+distance(b,end)+5*distance(a,b)
    if(score<best&&!boxes.some(o=>hits(b,b,o))){best=score;pair=[a,b]}
   }
  }
  return pair||crossing(map,side,start,end,[])
 }

 const bankSide=(map,[x,z])=>x<Field.channel(map,z)?-1:1
 function connect(map,from,to,boxes){
  const side=bankSide(map,from)
  if(side===bankSide(map,to))return walk(map,side,from,to,boxes)
  const [a,b]=crossing(map,side,from,to,boxes)
  return walk(map,side,from,a,boxes).concat(walk(map,-side,b,to,boxes))
 }
 // The new camp's idle point and furniture are local to its site. Convert
 // both camps to survey coordinates before solving the one-way route.
 function relocation(s,site,start,arrival,trees=[],base){
  const home=s.site||Field.survey(s.map,210,0)
  const from=[home.x+start[0],home.z+start[1]],to=[site.x+arrival[0],site.z+arrival[1]]
  const boxes=obstacles(s,home,trees)
  if(base)boxes.push(...obstacles(base,site,[]))
  else if(site.loft)boxes.push({x:site.x-3.375,z:site.z-3.375,w:1.895,d:1.895})
  const path=connect(s.map,from,to,boxes.filter(o=>!hits(from,from,o)&&!hits(to,to,o)))
  return [start,...path.slice(1,-1).map(([x,z])=>[x-home.x,z-home.z]),
   [site.x-home.x+arrival[0],site.z-home.z+arrival[1]]]
 }

 // Pick a reachable stand on the camper's bank. The chosen trunk stays fixed
 // even if a wall forces the approach to come from a different direction.
 function closest(s,resources){
  const {map,site}=s,start=idle(s),from=[site.x+start[0],site.z+start[1]]
  const side=site.x<Field.channel(map,site.z)?-1:1
  const land=p=>inside(p)&&Field.shore(map,...p)>.3&&side*(p[0]-Field.channel(map,p[1]))>0
  const fixed=obstacles(s,site,[]).filter(o=>!hits(from,from,o))
  const boxes=fixed.concat(resources.map(r=>({x:r.x+site.x,z:r.z+site.z,w:.42,d:.42})))
  const best={}
  const radius=p=>hypot(p.x-start[0],p.z-start[1])
  for(const r of resources.slice().sort((a,b)=>radius(a)-radius(b))){
   const limit=best[r.k]?.meters??Infinity
   if(radius(r)-.85>=limit)continue
   const face=[r.x+site.x,r.z+site.z]
   if(!land(face)||fixed.some(o=>hits(face,face,o)))continue
   const a=Math.atan2(from[1]-face[1],from[0]-face[0])
   for(let n=0;n<12;n++){
    const angle=a+Math.ceil(n/2)*(n%2?1:-1)*Math.PI/6
    const stand=[face[0]+.85*cos(angle),face[1]+.85*sin(angle)]
    if(!land(stand)||boxes.some(o=>hits(stand,stand,o))||fixed.some(o=>hits(stand,face,o)))continue
    const path=walk(map,side,from,stand,boxes)
    // walk() falls back to open ground for legacy routes. Never pick a
    // resource hidden behind a sealed wall when another one is available.
    if(path.some((p,j)=>j&&boxes.some(o=>hits(path[j-1],p,o))))break
    const meters=path.reduce((d,p,j)=>j?d+distance(path[j-1],p):0,0)
    if(meters<limit)best[r.k]={...r,meters,stand,distance:Math.max(1,Math.round(meters))}
    break
   }
  }
  return best
 }
 function plan(s,kind,i,start,trees=[],sources={}){
  const map=s.map,site=s.site||Field.survey(map,210,0),nodes=Field.destinations(map,site)
  const local=([x,z])=>[x-site.x,z-site.z]
  let feet=[site.x+start[0],site.z+start[1]],last=start
  const boxes=obstacles(s,site,trees).filter(o=>!hits(feet,feet,o)),stops=[]
  const blocked=(stand,face)=>boxes.some(o=>hits(stand,face,o))
  function target(k){
   const source=sources[k]
   if(source)return [source.stand,[site.x+source.x,site.z+source.z]]
   if(k==='fetch'&&(map===1||i===1||i==null&&site.pond)){
    const [x,z]=Field.pond(map),angle=Math.atan2(feet[1]-z,feet[0]-x)
    for(let n=0;n<=36;n++){
     const a=angle+Math.ceil(n/2)*(n%2?1:-1)/73
     const at=d=>[x+d*cos(a),z+d*sin(a)]
     if(!blocked(at(73.65),at(72.8))||n===36)return [at(73.65),at(72.8)]
    }
   }
   if(k==='fetch'||k==='fish'||k==='drift'){
    const sign=bankSide(map,feet),rows=bank(map,sign)
    const marker=nodes[nodeIndex.fish][1]
    const at=z=>k==='drift'?[[rows[z+500]+sign*2.1,z],[rows[z+500]+sign*1.25,z]]:[[rows[z+500]+sign*.65,z],[rows[z+500]-sign*.2,z]]
    let nearest=marker,best=Infinity
    for(let z=-500;z<=500;z++){
     const d=k==='fish'?abs(z-marker):hypot(rows[z+500]-feet[0],z-feet[1])
     if(d<best&&!blocked(...at(z))){best=d;nearest=z}
    }
    return at(nearest)
   }
   const herb=k==='forage'?Field.patch(map,i,site):k==='worms'?Field.patch(map,2,site,true):null
   const point=herb?[herb.x,herb.z]:nodes[nodeIndex[k]].slice()
   if(k==='bamboo'){point[0]-=8;point[1]-=4}
   const angle=Math.atan2(feet[1]-point[1],feet[0]-point[0])
   // If the player built over a resource, gather on the nearest free edge of the patch.
   for(let r=0;r<10;r+=.5)for(let n=0;n<16;n++){
    const a=angle+Math.ceil(n/2)*(n%2?1:-1)*Math.PI/8
    const at=d=>[point[0]+cos(a)*d,point[1]+sin(a)*d]
    const stand=at(r+.85),face=at(r)
    if(!blocked(stand,face))return [stand,face]
   }
   return [[point[0]+.85,point[1]],point]
  }
  for(const k of kind==='mixed'?['wood','stone']:[kind]){
   const [stand,face]=target(k)
   const path=connect(map,feet,stand,boxes)
   const [x,z]=local(stand),[faceX,faceZ]=local(face)
   stops.push({x,z,faceX,faceZ,kind:k,path:[last,...path.slice(1).map(local)]})
   feet=stand;last=[x,z]
  }
  return {stops}
 }
 // Local work uses the walker's bank, even when roaming far from camp.
 // Never use the fallback through obstacles reserved for committed outings.
 function nearby(s,start,trees,extra){
  const {map}=s,site=s.site||Field.survey(map,210,0)
  const world=([x,z])=>[x+site.x,z+site.z],origin=world(start),side=bankSide(map,origin)
  // A local detour is at most 20 m from a leg's start, which can itself
  // move across the campsite between tent work stops.
  const close=obstacles(s,site,trees,extra).filter(o=>abs(o.x-origin[0])<=32+o.w&&abs(o.z-origin[1])<=32+o.d)
  return (from,to,face)=>{
   const a=world(from),b=world(to)
   if(face){
    const goal=world(face)
    if(!inside(goal)||Field.shore(map,...goal)<=0||bankSide(map,goal)!==side||close.some(o=>hits(b,goal,o)))return null
   }
   const path=walk(map,side,a,b,close,true)
   return path&&[from,...path.slice(1,-1).map(([x,z])=>[x-site.x,z-site.z]),to]
  }
 }
 function pick(s,start,{x,z},trees=[],extra=[]){
  const path=nearby(s,start,trees,extra),angle=Math.atan2(start[1]-z,start[0]-x)
  for(let n=0;n<16;n++){
   const a=angle+Math.ceil(n/2)*(n%2?1:-1)*Math.PI/8
   const route=path(start,[x+.75*cos(a),z+.75*sin(a)],[x,z])
   if(route)return route
  }
  return null
 }
 // A pot must stay over the fixed hearth. Try the four sides and then
 // small offsets along the rim, within stirring distance of the centre.
 function hearth(s,start=idle(s)){
  const fire=Layout.initial(s).find(p=>p.type==='fire')
  if(!fire)return null
  const pathTo=nearby(s,start,[],[]),hearthY=Layout.base(s.site,fire)
  const radius=Layout.dimensions(fire)[0]/2+.3,spots=[]
  for(const offset of [0,.34,-.34])for(let i=0;i<4;i++){
   const [dx,dz]=Layout.rotate(offset,radius,i),x=fire.x+dx,z=fire.z+dz
   const rise=hearthY-Layout.terrain(s.site,x,z)
   if(rise<-.15||rise>.42)continue
   spots.push({x,z,score:distance(start,[x,z])+abs(offset)+abs(rise)*2})
  }
  for(const {x,z} of spots.sort((a,b)=>a.score-b.score)){
   const path=pathTo(start,[x,z])
   if(path)return {x,z,faceX:fire.x,faceZ:fire.z,path,hearth:true,hearthY}
  }
  return null
 }
 function tent(s,home,start,trees=[],extra=[]){
  const path=nearby(s,start,trees,extra)
  function at(x,z){
   const [dx,dz]=Layout.rotate(x,z,home.r)
   return [home.x+dx,home.z+dz]
  }
  // When furniture blocks a peg, try the closest free spot along the flysheet.
  const rim=[]
  for(let j=-8;j<=8;j++)for(const sign of [-1,1])rim.push(at(j*.23,sign*1.85),at(sign*1.85,j*.23))
  function work(from,goal){
   const direct=path(from,goal)
   if(direct)return direct
   for(const spot of rim.sort((a,b)=>distance(a,goal)-distance(b,goal))){
    const route=path(from,spot)
    if(route)return route
   }
   return [from,from]
  }
  const walk=work(start,at(0,1.98)),left=work(walk.at(-1),at(-1.46,1.95)),right=work(left.at(-1),at(1.46,1.95))
  const back=path(right.at(-1),start)||[...walk,...left.slice(1),...right.slice(1)].reverse()
  return {walk,left,right,back}
 }
 // A task at camp can address a placed piece. Approach from the nearest free edge.
 function approach(s,start,item){
  const site=s.site||Field.survey(s.map,210,0),map=s.map
  const from=[site.x+start[0],site.z+start[1]],boxes=obstacles(s,site,[]).filter(o=>!hits(from,from,o))
  const [w,d]=Layout.dimensions(item)
  const front=Layout.rotate(0,(Layout.catalog[item.type]?.[2]||.5)/2+.36,item.r)
  for(const [dx,dz] of (['bench','stool','campChair','armchair'].includes(item.type)?[front]:[[0,d/2+.36],[0,-d/2-.36],[w/2+.36,0],[-w/2-.36,0]]).sort((a,b)=>
   distance([item.x+a[0],item.z+a[1]],start)-distance([item.x+b[0],item.z+b[1]],start))){
   const x=item.x+dx,z=item.z+dz,to=[x+site.x,z+site.z]
   if(boxes.some(o=>hits(to,to,o)))continue
   const path=walk(map,site.x<Field.channel(map,site.z)?-1:1,from,to,boxes)
   if(path.some((p,k)=>k&&boxes.some(o=>hits(path[k-1],p,o))))continue
   const length=hypot(dx,dz)
   return {x,z,faceX:x-.8*dx/length,faceZ:z-.8*dz/length,path:path.map(([a,b])=>[a-site.x,b-site.z])}
  }
 }
 // Only choose an idle position with a clear way out, including free-built walls.
 function idle(s){
  const site=s.site||Field.survey(s.map,210,0)
  const boxes=obstacles(s,site,[]).filter(b=>abs(b.x-site.x)<13&&abs(b.z-site.z)<13)
  for(let j=0;j<850;j++){
   const x=-.41+cos(j*2.4)*Math.sqrt(j)*.27,z=1.89+sin(j*2.4)*Math.sqrt(j)*.27
   const at=[site.x+x,site.z+z]
   if(boxes.some(o=>hits(at,at,o)))continue
   for(let k=0;k<16;k++){
    const a=k*Math.PI/8,end=[at[0]+sin(a)*8,at[1]+cos(a)*8]
    if(inside(end)&&Field.shore(s.map,...end)>.4&&!boxes.some(o=>hits(at,end,o)))return [x,z]
   }
  }
  return [0,5.35]
 }
 return {plan,approach,idle,closest,relocation,tent,pick,hearth,terrainObstacles}
})(typeof Field!=='undefined'?Field:require('./field.js'),
   typeof Layout!=='undefined'?Layout:require('./layout.js'),
   typeof Stones!=='undefined'?Stones:require('./stones.js'))
if(typeof module!=='undefined')module.exports=Trail
