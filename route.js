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
 const room=({cw=4,cd=4})=>({cw,cd,side:cw/2-.31,back:-cd/2+.31,front:cd/2-.64})
 function at(p,u,v){
  const [dx,dz]=Layout.rotate(u,v,p.r)
  return [p.x+dx,p.z+dz]
 }
 function within(cover,x,z){
  const [u,v]=Layout.rotate(x-cover.x,z-cover.z,-cover.r),{side,back,front}=room(cover)
  return abs(u)<side&&v>back&&v<front
 }
 // Split the actual front wall around its 1.36 m doorway. The veranda
 // stays open, and all routes share the same wall and post clearance.
 function cottageWalls(p,add){
  const {side,back,front}=room(p),edge=side+.12,wing=edge-.68
  function rect(u,v,w,d){
   const [x,z]=at(p,u,v)
   if(p.r%2)add(x,z,d,w)
   else add(x,z,w,d)
  }
  rect(0,back,edge*2,.24)
  for(const sign of [-1,1]){
   rect(sign*side,(back+front)/2,.24,front-back+.24)
   rect(sign*(edge+.68)/2,front,wing,.24)
  }
 }
 function obstacles(s,site,trees,extra=[],insideShelter=false,bathEntry){
  const boxes=[],layout=Layout.initial(s)
  function add(x,z,w,d,pad=.27){
   boxes.push({x:x+site.x,z:z+site.z,w:w/2+pad,d:d/2+pad})
  }
  for(const item of layout){
   if(item.type==='roof'||item.type==='tarp'||item.type==='deck'||insideShelter&&item.type==='shelter')continue
   if(item.type==='cottage'){cottageWalls(item,add);continue}
   if(bathEntry&&item.type==='goemon'&&item.x===bathEntry.x&&item.z===bathEntry.z){
    // The square building plot includes low edging stones. On approach
    // keep the iron pot, chimney and stoking hatch solid instead.
    add(item.x,item.z,1.74,1.74)
    add(...at(item,.715,-.783),.33,.33)
    add(...at(item,.94,.58),.57,.58)
    continue
   }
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
 function closest(s,resources,start=idle(s),only){
  const {map,site}=s,from=[site.x+start[0],site.z+start[1]]
  const side=bankSide(map,from)
  const land=p=>inside(p)&&Field.shore(map,...p)>.3&&side*(p[0]-Field.channel(map,p[1]))>0
  const fixed=obstacles(s,site,[]).filter(o=>!hits(from,from,o))
  const boxes=fixed.concat(resources.map(r=>({x:r.x+site.x,z:r.z+site.z,w:.42,d:.42})).filter(o=>!hits(from,from,o)))
  const best={}
  const radius=p=>hypot(p.x-start[0],p.z-start[1])
  for(const r of resources.filter(r=>!only||r.k===only).sort((a,b)=>radius(a)-radius(b))){
   let limit=best[r.k]?.meters??Infinity
   if(radius(r)-.85>=limit)continue
   const face=[r.x+site.x,r.z+site.z]
   if(!land(face)||fixed.some(o=>hits(face,face,o)))continue
   const a=Math.atan2(from[1]-face[1],from[0]-face[0])
   for(let n=0;n<12;n++){
    const angle=a+Math.ceil(n/2)*(n%2?1:-1)*Math.PI/6
    const stand=[face[0]+.85*cos(angle),face[1]+.85*sin(angle)]
    const straight=distance(from,stand)
    if(straight>=limit)break
    if(!land(stand)||boxes.some(o=>hits(stand,stand,o))||fixed.some(o=>hits(stand,face,o)))continue
    // A blocked first approach must not rule out the whole tree or stone.
    // A strict local route never falls back to walking through a wall.
    const path=walk(map,side,from,stand,boxes,straight<16)
    if(!path||path.some((p,j)=>j&&boxes.some(o=>hits(path[j-1],p,o))))continue
    const meters=path.reduce((d,p,j)=>j?d+distance(path[j-1],p):0,0)
    if(meters<limit){
     best[r.k]={...r,meters,stand,path,distance:Math.max(1,Math.round(meters))}
     limit=meters
    }
    if(meters<=straight+.05)break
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
   // Beside the old road, at today's place to look.
   if(k==='roadside'){
    const p=(typeof OldRoad!=='undefined'?OldRoad:require('./old-road.js')).spot(s)
    if(p)return [p.stand,[p.x,p.z]]
   }
   // Panning works the same bank as fetching water; digging goes to the nearest cave.
   if(k==='pan')return target.call(null,'fetch')
   if(k==='mine'){
    let cave=null
    for(const p of Field.landmarks(map))if(p.kind==='cave'&&(!cave||hypot(p.x-site.x,p.z-site.z)<hypot(cave.x-site.x,cave.z-site.z)))cave=p
    if(cave){
     const point=site.cave?[site.x+4,site.z+4]:[cave.x,cave.z]
     const angle=Math.atan2(feet[1]-point[1],feet[0]-point[0])
     for(let r=0;r<14;r+=.5)for(let n=0;n<16;n++){
      const a=angle+Math.ceil(n/2)*(n%2?1:-1)*Math.PI/8
      const at=d=>[point[0]+cos(a)*d,point[1]+sin(a)*d]
      const stand=at(r+.85),face=at(r)
      if(!blocked(stand,face))return [stand,face]
     }
    }
   }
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
   // Sand is scooped from the ground just outside the white frame.
   if(k==='sand'){
    const r=Layout.extent(site)+1.8,grid=typeof Resources!=='undefined'?Resources:null
    const spots=[[0,r],[r,0],[-r,0],[0,-r],[r,r],[-r,r],[r,-r],[-r,-r]].map(([x,z])=>[site.x+x,site.z+z])
     .filter(p=>inside(p)&&Field.shore(map,...p)>1.2&&!grid?.rock(s,p[0]-site.x,p[1]-site.z))
     .sort((a,b)=>distance(a,feet)-distance(b,feet))
    for(const face of spots){
     const angle=Math.atan2(feet[1]-face[1],feet[0]-face[0])
     const stand=[face[0]+.85*cos(angle),face[1]+.85*sin(angle)]
     if(!blocked(stand,face))return [stand,face]
    }
   }
   if(k==='fetch'||k==='fish'||k==='drift'||k==='sand'){
    const sign=bankSide(map,feet),rows=bank(map,sign)
    const marker=nodes[nodeIndex.fish][1]
    const at=z=>k==='drift'||k==='sand'?[[rows[z+500]+sign*2.1,z],[rows[z+500]+sign*1.25,z]]:[[rows[z+500]+sign*.65,z],[rows[z+500]-sign*.2,z]]
    let nearest=marker,best=Infinity
    for(let z=-500;z<=500;z++){
     const d=k==='fish'?abs(z-marker):hypot(rows[z+500]-feet[0],z-feet[1])
     if(d<best&&!blocked(...at(z))){best=d;nearest=z}
    }
    return at(nearest)
   }
   const herb=k==='forage'?Field.patch(map,i,site,false,s):k==='worms'?Field.patch(map,2,site,true):null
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
  const order=kind!=='mixed'?[kind]:sources.wood?.after==='stone'?['stone','wood']:['wood','stone']
  for(const k of order){
   const [stand,face]=target(k)
   const approach=sources[k]?.path
   const path=approach&&distance(feet,approach[0])<.001?approach:connect(map,feet,stand,boxes)
   const [x,z]=local(stand),[faceX,faceZ]=local(face)
   stops.push({x,z,faceX,faceZ,kind:k,path:[last,...path.slice(1).map(local)]})
   feet=stand;last=[x,z]
  }
  if(kind==='mixed'&&sources.wood&&sources.stone){
   // Carry both loads straight back when possible, instead of visiting the
   // first patch a second time. Keep the outbound route as a safe fallback.
   const origin=[site.x+start[0],site.z+start[1]]
   const home=walk(map,bankSide(map,feet),feet,origin,boxes,true)
   const length=path=>path.reduce((sum,p,j)=>j?sum+distance(p,path[j-1]):0,0)
   if(home&&length(home)<stops.reduce((sum,p)=>sum+length(p.path),0))return {stops,home:home.map(local)}
  }
  return {stops}
 }
 // Local work uses the walker's bank, even when roaming far from camp.
 // Never use the fallback through obstacles reserved for committed outings.
 function nearby(s,start,trees,extra,bathEntry){
  const {map}=s,site=s.site||Field.survey(map,210,0)
  const world=([x,z])=>[x+site.x,z+site.z],origin=world(start),side=bankSide(map,origin)
  // A local detour is at most 20 m from a leg's start, which can itself
  // move across the campsite between tent work stops.
  const close=obstacles(s,site,trees,extra,false,bathEntry).filter(o=>abs(o.x-origin[0])<=32+o.w&&abs(o.z-origin[1])<=32+o.d)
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
 // Coverings are walkable except for the corner poles. Sample the actual
 // footprint so a table in the middle still leaves usable space at the sides.
 function canopies(layout,start){
  const poles=[],spots=[],decks=layout.filter(p=>p.type==='deck')
  for(const cover of layout){
   if(cover.type!=='roof'&&cover.type!=='tarp')continue
   const large=cover.type==='tarp',half=large?2:1,post=large?1.92:.94
   for(const dx of [-post,post])for(const dz of [-post,post]){
    const x=cover.x+dx,z=cover.z+dz
    if(max(abs(start[0]-x),abs(start[1]-z))>.32)poles.push({x,z,w:.09,d:.09})
   }
   for(let u=.5-half;u<half;u+=.5)for(let v=.5-half;v<half;v+=.5){
    const x=cover.x+u,z=cover.z+v
    const boarded=decks.some(p=>abs(x-p.x)<=.7&&abs(z-p.z)<=.7)
    const score=(boarded?0:1)+hypot(u,v)+.05*distance(start,[x,z])
    spots.push({x,z,cover,half,score})
   }
  }
  spots.sort((a,b)=>b.half-a.half||a.score-b.score)
  return {poles,spots,decks}
 }
 function cottages(layout,start){
  const away=p=>distance(start,at(p,0,room(p).front))
  return layout.filter(p=>p.type==='cottage').sort((a,b)=>away(a)-away(b))
 }
 // Enter once through the door, then look for a free seat or a full
 // mattress-sized patch of floor. A blocked cottage need not block others.
 function indoors(cover,start,route,bedFits){
  const {cw,cd,back,front}=room(cover)
  let entry=[start]
  if(!within(cover,...start)){
   for(const u of [0,.33,-.33]){
    entry=route(start,at(cover,u,front-.41))
    if(entry)break
   }
   if(!entry)return null
  }
  const candidates=[],middle=(back+front)/2
  for(let u=1-cw/2;u<=cw/2-1;u+=.5){
   for(let offset=1-cd/2;offset<=cd/2-1;offset+=.5){
    const v=middle+offset,score=hypot(u,v-(bedFits?middle:front-.95))
    candidates.push({u,v,score})
   }
  }
  candidates.sort((a,b)=>a.score-b.score)
  for(const {u,v} of candidates){
   const center=at(cover,u,v)
   for(const turn of [0,1,3,2]){
    const r=(cover.r+turn)%4
    if(bedFits&&!bedFits(...center,r))continue
    const [dx,dz]=Layout.rotate(0,bedFits?1.2:.38,r)
    const end=[center[0]+dx,center[1]+dz]
    const [stand,face]=bedFits?[end,center]:[center,end]
    const last=route(entry.at(-1),stand,face)
    if(!last)continue
    const path=entry.concat(last.slice(1)),[x,z]=stand
    if(!bedFits)return {path,x,z,cover,yaw:-r*Math.PI/2}
    const bed={...cover,x:center[0],z:center[1],r,cover}
    return {path,x,z,faceX:bed.x,faceZ:bed.z,bed}
   }
  }
  // No free seat (a bed or furniture fills the floor): wait just inside the
  // door, facing the room, so the camper is still out of the rain.
  if(!bedFits){const [x,z]=entry.at(-1);return {path:entry,x,z,cover,yaw:-((cover.r+2)%4)*Math.PI/2,door:true}}
  return null
 }
 // prefer: canopies to use ahead of the tent, such as one with a seat under it.
 function refuge(s,start=idle(s),extra=[],prefer){
  const layout=Layout.initial(s),home=layout.find(p=>p.type==='shelter')
  const {poles,spots}=canopies(layout,start),cabins=cottages(layout,start)
  if(!home&&!cabins.length&&!spots.length)return null
  const site=s.site||Field.survey(s.map,210,0)
  const obstaclesAtCamp=extra.concat(poles),route=nearby(s,start,[],obstaclesAtCamp)
  function underCanopy(list){
   for(const {x,z,cover} of list)for(const turn of [0,1,-1,2]){
    const r=(cover.r+turn+4)%4,[dx,dz]=Layout.rotate(0,.38,r)
    const path=route(start,[x,z],[x+dx,z+dz])
    if(path)return {path,x,z,cover,yaw:-r*Math.PI/2}
   }
   return null
  }
  for(const cover of cabins){
   const result=indoors(cover,start,route)
   if(result)return result
  }
  if(prefer){
   const result=underCanopy(spots.filter(p=>prefer(p.cover)))
   if(result)return result
  }
  if(home){
   const depth=home.folding?1.5625:2,bed=layout.find(p=>p.type==='bed'&&!p.detached)
   const inner=obstacles(s,site,[],obstaclesAtCamp,true)
   const world=([x,z])=>[x+site.x,z+site.z]
   const seats=[]
   if(bed){
    // Coordinates of an attached mat are already relative to the door.
    const [w,d]=Layout.dimensions(bed),foot=bed.z+d/2+.29
    if(foot<depth-.23)seats.push([0,max(.38,foot)])
    for(const sign of [bed.x>0?-1:1,bed.x>0?1:-1]){
     const side=bed.x+sign*(w/2+.29)
     if(abs(side)<(home.folding?1.25:1.6))seats.push([side,.38,foot])
    }
   }else seats.push([0,.38],[.42,.38],[-.42,.38])
   // Look a little wider for a way to the door (user's report, Dec 30): a
   // table or bench in front of the shelter used to keep the camper out.
   const doors=[]
   for(const out of [.35,.75,1.2])for(const offset of [0,.43,-.43,.8,-.8])doors.push([offset,out])
   for(const [offset,out] of doors){
    const door=at(home,offset,depth+out),path=route(start,door)
    if(!path)continue
    for(const [u,v,foot] of seats){
     const seat=at(home,u,v),steps=[door]
     if(foot>v)steps.push(at(home,u,foot))
     steps.push(seat)
     // Only the final leg may enter the shelter, through its front door.
     if(steps.some((p,i)=>i&&inner.some(o=>hits(world(steps[i-1]),world(p),o))))continue
     return {path:path.concat(steps.slice(1)),x:seat[0],z:seat[1],cover:home,yaw:-home.r*Math.PI/2}
    }
   }
   // Fully blocked: walk in anyway (after any free roof or tarp), so rain
   // is never spent outside.
   const [u,v]=seats[0],door=at(home,0,depth+.35),seat=at(home,u,v)
   var squeezed={path:[start,door,seat],x:seat[0],z:seat[1],cover:home,yaw:-home.r*Math.PI/2,squeezed:true}
  }
  return underCanopy(spots)||squeezed||null
 }
 // Stop just outside the entrance or the foot of the bed. Keep the actual
 // mattress centre and orientation separate from this last walking point.
 function bedtime(s,start=idle(s),extra=[],preferred){
  const layout=Layout.initial(s),home=layout.find(p=>p.type==='shelter')
  const {poles,spots,decks}=canopies(layout,start)
  const route=nearby(s,start,[],extra.concat(poles)),cabins=cottages(layout,start)
  const site=s.site||Field.survey(s.map,210,0),boxes=obstacles(s,site,[],extra.concat(poles))
  for(const p of layout)if(p.type==='fire'){
   const [w,d]=Layout.dimensions(p)
   boxes.push({x:site.x+p.x,z:site.z+p.z,w:w/2+.9,d:d/2+.9})
  }
  function bedFits(x,z,r){
   const w=r%2?1:.5,d=r%2?.5:1
   return !boxes.some(o=>abs(site.x+x-o.x)<w+o.w&&abs(site.z+z-o.z)<d+o.d)
  }
  function stop(bed,x,z){
   let path=route(start,[x,z])
   // Bedding inside a cottage is reached through the cottage door.
   if(!path&&bed.cover?.type==='cottage'){
    const {front}=room(bed.cover)
    for(const u of [0,.33,-.33]){
     const door=within(bed.cover,...start)?[start]:route(start,at(bed.cover,u,front-.41))
     const last=door&&route(door.at(-1),[x,z])
     if(last){path=door.concat(last.slice(1));break}
    }
   }
   return path&&{path,x,z,faceX:bed.x,faceZ:bed.z,bed}
  }
  const mattress=layout.find(p=>p.type==='bed')
  const beds=layout.filter(p=>!p.joinery&&(p.type==='astroBed'||p.type==='vineBed'||p.type==='custom'&&p.role==='bed'))
  if(mattress)beds.unshift(mattress)
  // Honour a tapped bed first. Otherwise keep sheltered beds first, then compare comfort.
  const footprint=(c,x,z)=>{const [w,d]=Layout.dimensions(c);return within(c,x,z)||abs(x-c.x)<w/2&&abs(z-c.z)<d/2}
  const indoorsBed=p=>{const b=Layout.absolute(layout,p);return cabins.some(c=>footprint(c,b.x,b.z))}
  const score=p=>((typeof Game!=='undefined'?Game:require('./game.js')).restEffect(p)?.hp||0)
  const picked=p=>preferred&&p.type===preferred.type&&p.x===preferred.x&&p.z===preferred.z?1:0
  beds.sort((a,b)=>picked(b)-picked(a)||(b===mattress)-(a===mattress)||indoorsBed(b)-indoorsBed(a)||score(b)-score(a))
  beds.push(...cabins)
  if(home&&(!mattress||mattress.detached))beds.push(home)
  for(const piece of beds){
   if(piece.type==='cottage'){
    const result=indoors(piece,start,route,bedFits)
    if(result)return result
    continue
   }
   const bed=Layout.absolute(layout,piece)
   const cover=cabins.find(c=>footprint(c,bed.x,bed.z))
   if((piece.type==='vineBed'||piece.type==='astroBed')&&!cover&&(typeof Skills!=='undefined'?Skills:require('./skills.js')).raining(s)){
    const [w,d]=Layout.dimensions(piece)
    if(!layout.some(p=>p.type==='tarp'&&abs(p.x-piece.x)+w/2<=2&&abs(p.z-piece.z)+d/2<=2))continue
   }
   const entry=piece.type==='bed'&&!piece.detached?home:bed
   const loft=s.site?.loft&&Layout.base(s.site,entry)>=2
   if(loft&&!s.ladder)continue
   let [w,d]=Layout.dimensions({...entry,r:0}),r=entry.r
   if(piece.type==='custom'||piece.type==='vineBed'||piece.type==='astroBed'){
    // The player's own bed counts at any sensible size (was 0.75 x 1.75 m).
    if(min(w,d)<.4||max(w,d)<1)continue
    if(w>d){[w,d]=[d,w];r=(r+1)%4}
   }
   const front=d/2+.35,offset=min(.45,w*.3)
   const choices=[[0,front],[offset,front],[-offset,front]]
   // A freestanding cot can be reached from either side. A tent has one door.
   if(entry.type!=='shelter')choices.push([w/2+.35,d*.25],[-w/2-.35,d*.25],[0,-front])
   for(const [a,b] of choices){
    const [dx,dz]=Layout.rotate(a,b,r)
    let x=entry.x+dx,z=entry.z+dz
    // Finish the walk at the base of the rock. The climb belongs to the
    // transition onto the raised mattress, never to the ground route.
    if(loft&&abs(x+3.375)<1.975&&abs(z+3.375)<1.975){
     const side=abs(a)>w/2
     const [u,v]=Layout.rotate(side?Math.sign(a):0,side?0:Math.sign(b),r)
     if(u)x=-3.375+u*1.975
     if(v)z=-3.375+v*1.975
    }
    if(cover&&!within(cover,x,z))continue
    const result=stop(cover?{...bed,cover}:bed,x,z)
    if(result)return result
   }
   // A mattress in the shelter with its doorway crowded: wider approaches
   // first, then straight in, so the night is never spent on the ground.
   if(entry.type==='shelter'){
    for(const out of [.75,1.2])for(const a of [0,.43,-.43,.8,-.8]){
     const [dx,dz]=Layout.rotate(a,d/2+out,r),result=stop(bed,entry.x+dx,entry.z+dz)
     if(result)return result
    }
    const [dx,dz]=Layout.rotate(0,front,r),x=entry.x+dx,z=entry.z+dz
    return {path:[start,[x,z]],x,z,faceX:bed.x,faceZ:bed.z,bed,squeezed:true}
   }
   // Bedding that fills the cottage floor: walk in through the door and lie
   // down from there rather than sleeping somewhere else.
   if(cover?.type==='cottage'){
    const {front}=room(cover)
    // Inside the door first; if the bed blocks the doorway, from the step.
    for(const v of [front-.41,front+.35])for(const u of [0,.33,-.33]){
     const [x,z]=at(cover,u,v),path=within(cover,...start)&&v<front?[start]:route(start,[x,z])
     if(path)return {path,x,z,faceX:bed.x,faceZ:bed.z,bed:{...bed,cover}}
    }
   }
  }
  // Reserve the whole sleeping footprint, not just the walker's feet. Leave
  // extra clearance around fire and lie across the slope on steeper sites.
  if(spots.length&&s.map!==2&&(typeof Game!=='undefined'?Game:require('./game.js')).weather(s).rain){
   for(const {x,z,cover,half} of spots){
    for(const r of [1,3,0,2]){
     const w=r%2?1:.5,d=r%2?.5:1
     if(abs(x-cover.x)+w>half||abs(z-cover.z)+d>half)continue
     if(!bedFits(x,z,r))continue
     if(decks.some(p=>abs(x-p.x)<w+1&&abs(z-p.z)<d+1&&(abs(x-p.x)>1-w||abs(z-p.z)>1-d)))continue
     const [dx,dz]=Layout.rotate(0,1.2,r)
     const result=stop({type:'ground',x,z,r},x+dx,z+dz)
     if(result)return result
    }
   }
  }
  for(const p of decks)boxes.push({x:site.x+p.x,z:site.z+p.z,w:1,d:1})
  const options=[]
  for(let x=-6;x<=6;x+=.5)for(let z=-6;z<=6;z+=.5){
   const a=site.x+x,b=site.z+z
   if(abs(a)>499||abs(b)>499||Field.shore(s.map,a,b)<1.65)continue
   for(let axis=0;axis<2;axis++){
    const d=axis?.5:1
    if(!bedFits(x,z,axis))continue
    for(const r of [axis,axis+2]){
     const [dx,dz]=Layout.rotate(0,1.2,r),at=[x+dx,z+dz]
     const score=abs(distance(start,at)-1.5)+.22*hypot(x,z)+d*site.rise
     options.push({x,z,r,at,score})
    }
   }
  }
  for(const {x,z,r,at} of options.sort((a,b)=>a.score-b.score)){
   const result=stop({type:'ground',x,z,r},...at)
   if(result)return result
  }
  // In an entirely sealed camp, stay put rather than walking through walls.
  const [x,z]=start,bed={type:'ground',x,z,r:0}
  return {path:[start,start],x,z,faceX:x,faceZ:z,bed}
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
 function approach(s,start,item,extra=[]){
  const site=s.site||Field.survey(s.map,210,0),map=s.map
  const from=[site.x+start[0],site.z+start[1]],boxes=obstacles(s,site,[],extra).filter(o=>!hits(from,from,o))
  const [w,d]=Layout.dimensions(item)
  const frontGap=max(item.role==='grill'||item.type==='ironGriddle'?1.23:0,d/2+.36),sideGap=max(item.role==='grill'||item.type==='ironGriddle'?1.23:0,w/2+.36)
  const front=Layout.rotate(0,(Layout.catalog[item.type]?.[2]||.5)/2+.36,item.r)
  for(const [dx,dz] of (['bench','stool','campChair','armchair','vineChair'].includes(item.type)?[front]:[[0,frontGap],[0,-frontGap],[sideGap,0],[-sideGap,0]]).sort((a,b)=>
   distance([item.x+a[0],item.z+a[1]],start)-distance([item.x+b[0],item.z+b[1]],start))){
   const x=item.x+dx,z=item.z+dz,to=[x+site.x,z+site.z]
   if(boxes.some(o=>hits(to,to,o)))continue
   const path=walk(map,site.x<Field.channel(map,site.z)?-1:1,from,to,boxes)
   if(path.some((p,k)=>k&&boxes.some(o=>hits(path[k-1],p,o))))continue
   const length=hypot(dx,dz)
   return {x,z,faceX:x-.8*dx/length,faceZ:z-.8*dz/length,path:path.map(([a,b])=>[a-site.x,b-site.z])}
  }
 }
 // Prefer a seat facing a table. Check the actual route from the kitchen,
 // including side entries for chairs tucked beneath a tabletop.
 function chair(s,from,layout=Layout.initial(s),preferred,covered=false,resting=false){
  const game=typeof Game!=='undefined'?Game:require('./game.js')
  const route=nearby(s,from,[],[])
  const tables=layout.filter(p=>game.furnitureRole(p)==='desk')
  const lounge=typeof Lounge!=='undefined'?Lounge.lounger:{RFsofa:.54,RFegg:.57,RFthrone:.55,RFrocker:.47,RFswing:.55,massager:.52}
  const seats=layout.filter(p=>(game.furnitureRole(p)==='chair'||lounge[p.type]||resting&&p===preferred&&p.type==='stump')&&
   (!covered||(typeof WoodCare!=='undefined'?WoodCare:require('./wood-care.js')).covered(s,p)))
  function rank(p){
   const facing=tables.some(table=>{
    const [x,z]=Layout.rotate(table.x-p.x,table.z-p.z,-p.r)
    return z>.3&&z<2.45&&abs(x)<1.1
   })
   if(p===preferred)return -1000
   if(resting){
    const bonus=game.restEffect(p)
    return distance(from,[p.x,p.z])-(bonus.hp+bonus.relief)*.55+(p.wear>=60?12:0)
   }
   return distance(from,[p.x,p.z])+(facing?0:4)+(lounge[p.type]?50:0)
  }
  for(const seat of seats.sort((a,b)=>rank(a)-rank(b))){
   if(Layout.base(s.site,seat)>=2&&s.site?.loft&&!s.ladder)continue
   const [w,d]=Layout.dimensions({...seat,r:0})
   // Approach the front edge even when a player-defined bench is wide.
   const [dx,dz]=Layout.rotate(0,1,seat.r)
   const inset=seat.type==='custom'?max(0,d/2-.18):0
   let height=game.furnitureHeight[seat.type]||lounge[seat.type]||.45
   if(seat.type==='custom'){
    // Sample the front of the seat so a tall back does not lift the sitter.
    const {cx,cz}=Layout.bounds(seat.blocks)
    height=0
    for(const block of seat.blocks){
     const [a,h,b]=Stones.size(block)
     if(abs(block[0]+(a-1)/2-cx)<=a/2&&abs(block[2]+(b-1)/2-cz-inset*4)<=b/2)
      height=max(height,(block[1]+h)/4)
    }
    if(!height)height=.45
   }
   // Furniture set close around a seat may leave only a gap: look for one at the
   // front corners, along the sides, and for a backless seat behind it.
   const approaches=[[0,d/2+.34],[w/2+.34,inset+.14],[-w/2-.34,inset+.14]]
   for(const m of [1,-1])approaches.push([m*w*.3,d/2+.34],[m*(w/2+.2),d/2+.3],[m*(w/2+.34),-d*.25],[m*w*.42,d/2+.42])
   if(['stool','bench'].includes(seat.type))approaches.push([0,-d/2-.34],[w*.3,-d/2-.34],[-w*.3,-d/2-.34])
   for(const [u,v] of approaches){
    const [x,z]=at(seat,u,v),path=route(from,[x,z])
    if(path)return {path,x,z,faceX:x+dx,faceZ:z+dz,seat,inset,seatHeight:min(.59,max(.31,height))}
   }
  }
  return null
 }
 function dining(s,from,layout=Layout.initial(s),preferred){
  const place=chair(s,from,layout,preferred)
  if(place)return place
  const game=typeof Game!=='undefined'?Game:require('./game.js')
  const tables=layout.filter(p=>game.furnitureRole(p)==='desk')
  for(const table of tables.sort((a,b)=>distance(from,[a.x,a.z])-distance(from,[b.x,b.z]))){
   const place=approach(s,from,table)
   if(place)return place
  }
  return null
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
 return {plan,approach,chair,dining,idle,closest,relocation,tent,pick,nearby,hearth,refuge,bedtime,terrainObstacles}
})(typeof Field!=='undefined'?Field:require('./field.js'),
   typeof Layout!=='undefined'?Layout:require('./layout.js'),
   typeof Stones!=='undefined'?Stones:require('./stones.js'))
if(typeof module!=='undefined')module.exports=Trail
