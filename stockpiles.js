// Camp inventory lives in world coordinates. A single shared-material mesh
// per material keeps stock changes independent of the building renderer.
function Stockpiles(env){
 const {geo,ground,tri,rod,stoneMesh,flush}=env
 const {abs,sin,cos,hypot,min,max}=Math
 const woodLimit=28,stoneLimit=24
 const plan=typeof Layout!=='undefined'?Layout:require('./layout.js')
 const stone=typeof Stones!=='undefined'?Stones:require('./stones.js')
 const score=typeof CampScore!=='undefined'?CampScore:require('./camp-score.js')
 const places=[]
 for(let i=-24;i<=24;i++)for(let j=-24;j<=24;j++)places.push([i*.375,j*.375])
 places.sort(([x,z],[a,b])=>x*x+z*z-a*a-b*b)
 const ids=['stock-wood','stock-stones','stock-cooler']
 const info=()=>ids.map(id=>geo[id]?.userData).filter(Boolean)
 let stamp='',footprints=[]
 function clear(){
  for(const id of ids){
   const mesh=geo[id]
   if(!mesh)continue
   mesh.removeFromParent()
   mesh.geometry.dispose()
   delete geo[id]
  }
  stamp=''
  footprints=[]
 }
 function contains(x,z){
  return footprints.some(p=>abs(x-p.x)<=p.w/2&&abs(z-p.z)<=p.d/2)
 }
 function obstacles(s,layout){
  const boxes=[]
  for(const p of layout){
   if(p.type==='bed'&&!p.detached)continue
   boxes.push([p.x,p.z,...plan.dimensions(p)])
  }
  if(s.site?.loft)boxes.push([-3.375,-3.375,3.25,3.25])
  // Loose construction includes floorboards below the walking collision plane.
  const sizes={timber:[.5,.5],floor:[1,1],post:[.25,.25],beam:[2,.25],bamboo:[1.5,.125],soil:[.5,.5]}
  for(const b of s.pieces||[]){
   let [w,d]=sizes[b.k]||[.5,.5]
   if(b.k==='stone'){
    const [,width,,depth]=stone.profile(b.id)
    w=width/4;d=depth/4
   }
   if(b.dir%2)[w,d]=[d,w]
   boxes.push([b.x,b.z,w,d])
  }
  return boxes
 }
 function findSpace(boxes,roads,side,w,d,z0=2.125,accept){
  // Full stack clearance keeps a growing pile at its original location.
  const x0=side*2,padding=.13
  const limit=plan.radius-max(w,d)/2-padding
  const roadGap=1.18+hypot(w,d)/2
  for(const [dx,dz] of places){
   const x=x0+dx,z=z0+dz
   if(abs(x)>limit||abs(z)>limit)continue
   if(boxes.some(([a,b,u,v])=>abs(x-a)<(w+u)/2+padding&&abs(z-b)<(d+v)/2+padding))continue
   if(roads.some(([a,b,u,v,n])=>{
    const t=max(0,min(1,((x-a)*u+(z-b)*v)/n))
    return hypot(x-a-u*t,z-b-v*t)<roadGap
   }))continue
   if(accept&&!accept(x,z))continue
   boxes.push([x,z,w,d])
   return {x,z}
  }
 }
 // Try the ground in front of the logs first. Keep stairways clear and
 // follow the local slope without balancing the case across uneven ground.
 function cooler(s,boxes,edges){
  for(const side of ['north','south'])if(s.site?.terrace?.[side]!=null){
   const stair=plan.stair(s.site,side)
   boxes.push([stair.x,stair.z+stair.direction*stair.run/2,2,stair.run])
  }
  for(const key of Object.keys(s.dug||{}))if(s.dug[key]){
   const [x,z]=key.split(',').map(Number)
   boxes.push([x*.5+.25,z*.5+.25,.5,.5])
  }
  const w=.92,d=.82
  const at=findSpace(boxes,edges,1,w,d,3.5,(x,z)=>{
   const y=ground(x,z),rise=ground(x,z+.25)-ground(x,z-.25)
   return abs(rise)<.16&&[-.38,.38].every(u=>[-1,1].every(v=>
    abs(ground(x+u,z+.25*v)-y-rise*v/2)<.025))
  })
  if(!at)return
  const {x,z}=at,y=ground(x,z),tilt=2*(ground(x,z+.25)-ground(x,z-.25)),k=1/hypot(1,tilt)
  const point=(u,h,v)=>[x+u,y+(h+v*tilt)*k,z+(v-h*tilt)*k]
  const steel='#bed0cd',dark='#334b50',ivory='#fff3cf'
  // Bevelled steel case, rubber gasket and raised cream lid.
  let ring
  for(const [h,a,b,tint] of [
   [0,.34,.195,dark],[.028,.37,.22,'#317a6e'],[.055,.378,.228,'#56ad95'],
   [.335,.38,.23,'#69c7a8'],[.35,.38,.23,'#359a84'],[.36,.38,.23,dark],
   [.373,.393,.24,'#dbd3b3'],[.436,.393,.24,ivory],[.454,.375,.222,'#fffadc'],
   [.454,.31,.165,ivory],[.463,.298,.153,'#e4d9b6']
  ]){
   const r=.036
   const next=[[a,b-r],[a,r-b],[a-r,-b],[r-a,-b],[-a,r-b],[-a,b-r],[r-a,b],[a-r,b]].map(([u,v])=>point(u,h,v))
   if(ring)for(let i=0;i<8;i++){
    const j=(i+1)%8
    tri(ring[i],ring[j],next[j],tint);tri(ring[i],next[j],next[i],tint)
   }
   ring=next
  }
  for(let i=1;i<7;i++)tri(ring[0],ring[i],ring[i+1],ivory)
  for(const side of [-1,1]){
   const x=side*.222,grip=v=>point(side*.423,.172,v)
   // Paired clasps on the front and a folding steel bail on each end.
   rod(point(x,.29,.233),point(x,.41,.24),.035,dark,.035,6)
   rod(point(x,.301,.25),point(x,.40,.255),.029,steel,.029,6)
   rod(point(x-.034,.33,.27),point(x+.034,.33,.27),.012,dark,.012,6)
   for(const v of [-.09,.09]){
    const hinge=point(side*.404,.296,v)
    rod(point(side*.374,.296,v),hinge,.029,dark,.029,8)
    rod(hinge,grip(v),.012,steel,.012,6)
   }
   rod(grip(-.104),grip(.104),.022,dark,.022,8)
  }
  const area={x,z,w,d}
  footprints.push(area)
  const mesh=flush('stock-cooler')
  mesh.userData={kind:'cooler',...area}
 }
 // A slightly tapered trunk with faceted bark and end grain. Work in an
 // orthonormal frame along the actual slope so the cross sections stay round.
 function trunk(x,y,z,length,index,tilt){
  const dx=.19,dz=Math.sqrt(1-dx*dx),scale=1/hypot(1,tilt)
  const point=(t,u,v)=>{
   const a=(t-v*tilt)*scale
   return [x+dx*a+dz*u,y+(v+t*tilt)*scale,z+dz*a-dx*u]
  }
  const n=12,bark=['#67412c','#895233','#6e3824','#75462b','#915b36'][index%5]
  const ring=(i,t,r)=>{
   const a=i*2*Math.PI/n
   return point(t,r*cos(a),r*sin(a))
  }
  const half=length/2
  for(let i=0;i<n;i++){
   const shade=.87+.22*sin(i*7.1+index*4)
   const a=ring(i,-half,.096),b=ring(i+1,-half,.096)
   const c=ring(i+1,half,.101),d=ring(i,half,.101)
   tri(a,b,c,bark,shade);tri(a,c,d,bark,shade*.92)
   if(i%2===0)tri(a,ring(i+.34,-half,.096),ring(i+.16,half*.72,.101),'#583521',shade)
   // Concentric annuli share vertices on the cut surface. No coplanar decals.
   for(const side of [-1,1]){
    const radius=side===1?.101:.096,t=side*half
    const end=(j,r)=>ring(side*j,t,r*radius)
    let prev=1
    for(const [r,tint] of [[.85,bark],[.73,'#f7d798'],[.67,'#c78a52'],[.44,'#eab777'],[.38,'#be8049'],[.12,'#e5aa68'],[0,'#ba774a']]){
     const p=end(i,prev),q=end(i+1,prev),u=end(i+1,r)
     tri(p,q,u,tint)
     if(r)tri(p,u,end(i,r),tint)
     prev=r
    }
   }
  }
  if(index%3===0){
   const t=length*.14
   rod(point(t,.042,.071),point(t,.058,.107),.029,bark,.021,7)
   rod(point(t,.058,.107),point(t,.059,.109),.016,'#da9e61',.016,7)
  }
 }
 function timber(at,amount){
  const items=[],shown=min(amount,woodLimit)
  for(let row=0;items.length<shown;row++){
   const count=min(7-row,Math.ceil(shown)-items.length)
   for(let j=0;j<count;j++){
    const i=items.length,length=min(1,shown-i)
    const u=(j-(count-1)/2)*.199,t=.034*sin(i*5.2)+.45*(1-length)
    const x=at.x+.982*u+.19*t,z=at.z-.19*u+.982*t
    const tilt=ground(x+.095,z+.491)-ground(x-.095,z-.491)
    const y=ground(x,z)+(.098+.169*row)*hypot(1,tilt)
    trunk(x,y,z,length,i,tilt)
    items.push({x,y,z,length})
   }
  }
  return items
 }
 // Pack actual quarter-metre stone profiles onto the lowest supported cells.
 // A height map lets long and flat stones bridge several smaller neighbours.
 function rocks(at,ids){
  const items=[],n=6,coord=i=>(i-n/2)*.25
  const cells=Array.from({length:n*n},(_,i)=>
   ground(at.x+coord(i%n+.5),at.z+coord(Math.floor(i/n)+.5))-.012)
  for(const id of ids){
   const [,width,height,depth]=stone.profile(id)
   let best
   for(let dir=0;dir<2;dir++){
    const w=dir?depth:width,d=dir?width:depth
    for(let i=0;i<=n-w;i++)for(let j=0;j<=n-d;j++){
     const x=coord(i+w/2),z=coord(j+d/2)
     const under=[]
     for(let a=i;a<i+w;a++)for(let b=j;b<j+d;b++)under.push(a+n*b)
     const levels=under.map(k=>cells[k]),base=max(...levels)
     const cost=base+.35*(base-min(...levels))+.29*(x*x+z*z)
     if(!best||cost<best.cost)best={x:x+at.x,z:z+at.z,r:dir+2*(id%2),cost,base,under}
    }
   }
   const {x,z,r,base,under}=best,y=base+height/8
   stoneMesh(id,x,y,z,r)
   items.push({x,y,z,id,r})
   for(const k of under)cells[k]=base+height/4-.013
  }
  return items
 }
 function finish(kind,total,shown,limit,items){
  let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity
  for(const item of items){
   let w,d
   if(kind==='stones'){
    const [u,,v]=stone.size([0,0,0,1,item.id,item.r])
    w=u/4;d=v/4
   }else{
    w=.22+item.length*.19;d=.10+item.length*.982
   }
   x0=min(x0,item.x-w/2);x1=max(x1,item.x+w/2)
   z0=min(z0,item.z-d/2);z1=max(z1,item.z+d/2)
  }
  const area={x:(x0+x1)/2,z:(z0+z1)/2,w:x1-x0,d:z1-z0}
  footprints.push(area)
  const mesh=flush('stock-'+kind)
  Object.assign(mesh.userData??={},{kind,total,shown,limit,...area,items})
 }
 // The player chooses which piles stand at camp (Dec 31). A hidden pile keeps
 // its stock; it only takes no room on the ground. Old saves show both.
 function sync(s,layout=s?.layout,visible=true){
  const hide=s?.hidePiles||{}
  const wood=!hide.wood&&Number.isFinite(s?.wood)?max(0,s.wood+(s.scrap||0)/4):0,stones=hide.stones?[]:s?.stones||[]
  const showCooler=score.owns(s,'cooler')&&!(typeof document!=='undefined'&&document.body.classList.contains('editing'))
  if(!visible||(!wood&&!stones.length&&!showCooler)){clear();return}
  const boxes=obstacles(s,layout||(s.bag&&s.built?plan.initial(s):[]))
  const batch=stones.slice(0,stoneLimit)
  const key=JSON.stringify([wood,stones.length,batch,s.map,s.site,boxes,s.roads,showCooler,showCooler&&s.dug,
   Object.keys(s.picked||{}).filter(k=>s.picked[k]>s.turn)])
  if(key===stamp)return
  clear()
  const edges=[]
  if(s.site){
   if(typeof Resources!=='undefined')for(const p of Resources.nearby(s))boxes.push([p.x,p.z,1.2,1.2])
   if(typeof Roads!=='undefined')for(const {points} of Roads.segments(s)){
    for(let i=1;i<points.length;i++){
     const [x,z]=points[i-1],u=points[i][0]-x,v=points[i][1]-z,n=u*u+v*v
     if(n>0)edges.push([x,z,u,v,n])
    }
   }
  }
  const idle=s.site&&s.bag&&s.built&&typeof Trail!=='undefined'?Trail.idle(s):[-.41,1.89]
  boxes.push([...idle,1,1])
  const logs=wood&&findSpace(boxes,edges,1,1.68,1.42)
  const rubble=batch.length&&findSpace(boxes,edges,-1,1.5,1.5)
  if(logs)finish('wood',wood,min(wood,woodLimit),woodLimit,timber(logs,wood))
  if(rubble)finish('stones',stones.length,batch.length,stoneLimit,rocks(rubble,batch))
  if(showCooler)cooler(s,boxes,edges)
  stamp=key
 }
 return {sync,clear,contains,info}
}
if(typeof module!=='undefined')module.exports=Stockpiles
