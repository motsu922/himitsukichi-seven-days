// Leave dishes where the meal ended. Keep only camp-relative metres in
// the save so moving a table later leaves its washing up on the ground.
const CampDishes=(()=>{
 const top=p=>p.type==='custom'?Math.max(...p.blocks.map(b=>(b[1]+Stones.size(b)[1])/4)):Game.furnitureHeight[p.type]
 const table=p=>['desk','kitchen'].includes(Game.furnitureRole(p))&&top(p)>0
 function surface(s,layout,p){
  return Layout.support(s.site,layout,p)+top(p)+(layout.some(q=>q.type==='deck'&&Layout.overlap(q,p))?.035:0)
 }
 function locate(s,layout,p){
  const anchor=p?.seat||p||Trail.dining(s,Trail.idle(s),layout)||Trail.hearth(s)||{x:0,z:1.7}
  const dir=p?.seat?Layout.rotate(0,1,p.seat.r):[anchor.faceX-anchor.x||0,anchor.faceZ-anchor.z||0]
  if(!dir[0]&&!dir[1])dir[1]=1
  const mag=Math.hypot(...dir),dx=dir[0]/mag,dz=dir[1]/mag
  const near=q=>Math.hypot(q.x-anchor.x,q.z-anchor.z)
  if(!p?.hearth&&!p?.sheltered){
   const tables=layout.filter(q=>table(q)&&(!p||near(q)<(p.seat?2.52:1.85)&&
    (q.x-anchor.x)*dx+(q.z-anchor.z)*dz>-.03)).sort((a,b)=>near(a)-near(b))
   if(tables.length){
    const counter=tables[0],[w,d]=Layout.dimensions(counter)
    const inset=(x,c,size)=>c+Math.sign(x-c)*Math.max(0,Math.min(Math.abs(x-c),size/2-.23))
    return {x:inset(anchor.x,counter.x,w),z:inset(anchor.z,counter.z,d),raised:true}
   }
  }
  // A little to the camper's side keeps the plate clear of feet and flames.
  const x=anchor.x+.39*dz+.17*dx,z=anchor.z-.39*dx+.17*dz
  return {x,z}
 }
 function leave(s,p){
  const item=s.dishes?.at(-1)
  if(item&&item.x==null)Object.assign(item,locate(s,Layout.initial(s),p))
 }
 function spots(s){
  if(!s?.site||!Game.dirty(s))return []
  const layout=Layout.initial(s),out=[]
  const items=s.dishes?.length?s.dishes:[{id:0,count:s.scraps}]
  let fallback
  for(const item of items){
   const point=Number.isFinite(item.x)&&Number.isFinite(item.z)?item:(fallback??=locate(s,layout))
   const {x,z}=point,near=out.find(p=>Math.hypot(x-p.x,z-p.z)<.32)
   if(near){near.count+=item.count||1;continue}
   let y=Resources.earth(s,x,z),counter
   for(const p of layout){
    if(p.type!=='deck'&&!(point.raised&&table(p)))continue
    const [w,d]=Layout.dimensions(p)
    if(Math.abs(p.x-x)>w/2||Math.abs(p.z-z)>d/2)continue
    if(p.type==='deck')y=Math.max(y,Layout.base(s.site,p)+.04)
    else counter=p
   }
   if(counter)y=surface(s,layout,counter)
   out.push({x,z,y:y+.006,id:item.id,count:item.count||1,counter})
  }
  return out
 }
 return {leave,spots,surface}
})()
