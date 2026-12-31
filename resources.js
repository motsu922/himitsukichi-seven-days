// Camp-relative resource stations shared by the simulation and the 3D tiles.
const Resources=(()=>{
 const {abs,min,max,hypot,floor}=Math
 // Delay lookup until use so the game can also load this module from Node.
 const field=()=>typeof Field!=='undefined'?Field:require('./field.js')
 const oldRoad=()=>typeof OldRoad!=='undefined'?OldRoad:typeof require==='function'?require('./old-road.js'):null
 const layout=()=>typeof Layout!=='undefined'?Layout:require('./layout.js')
 const game=()=>typeof Game!=='undefined'?Game:require('./game.js')
 const waterY=s=>-(s.site?.h||1)-.08
 // Stations are generated a metre outside the original frame, so their
 // slots never shift. A widened plot hides the ones now inside its ring.
 const clear=s=>layout().extent(s?.site)+1
 const cleared=(s,x,z)=>{
  const r=max(abs(x),abs(z))
  return layout().extent(s?.site)>7&&r>=7.8&&r<clear(s)
 }
 const tag=(x,z)=>floor(x*2)+','+floor(z*2)
 function surface(s,x,z,walk=false){
  const land=layout(),plot=s.site?.terrace
  const r=max(abs(x),abs(z)),h=(walk?land.terrain:land.slope)(s.site,x,z)-.04
  let radius=land.extent(s.site)
  if(r<=radius)return h
  // A long flight can finish beyond the build boundary. Blend to the
  // regional terrain only after the landing, tapering off on both sides.
  if(plot&&abs(x-(plot.x||0))<plot.w+2){
   const width=min(1,(plot.w+2-abs(x-(plot.x||0)))*.5)
   const f=land.stair(s.site,z<(plot.z||0)?'north':'south')
   const end=f.direction*f.z+f.run
   radius+=max(0,end-radius)*width*width*(3-2*width)
   if(r<=radius)return h
  }
  let t=min(1,(r-radius)/max(4,18-radius))
  t=t*t*(3-2*t)
  return h*(1-t)+t*(field().height(s.map,s.site.x+x,s.site.z+z)+waterY(s))
 }
 function earth(s,x,z,soil=false){
  const dug=s.dug?.[tag(x,z)]
  const depth=dug&&!layout().onTerrace(s.site,x,z)?dug:0
  return surface(s,x,z,!soil)-.25*depth
 }
 // Preserve sites from older saves, before landmarks were part of the survey.
 function allowed(site,p){
  const dx=abs(site.x-p.x),dz=site.z-p.z
  return p.kind==='cave'?site.cave||max(dx,abs(dz))>=25:dx>=14||abs(dz)>=14
 }
 function rock(s,x,z){
  if(!s?.site)return false
  for(const p of field().landmarks(s.map)){
   const dx=abs(x+s.site.x-p.x),dz=z+s.site.z-p.z
   if((p.kind==='cave'?dx<17.8&&abs(dz)<17.8:dx<7.1&&dz>-6.2&&dz<7.1)&&allowed(s.site,p))return true
  }
  return false
 }
 function gravel(map,site,x,z,rise,margin=0){
  if(!site||rise>=2.75||rise< -margin)return 0
  const fade=min(1,(2.75-rise)/1.4,max(0,(max(abs(x),abs(z))-layout().extent(site))*.5))
  return fade*fade*(3-2*fade)*field().gravel(map,x+site.x,z+site.z,margin)
 }
 // Classify standing timber from the underlying terrain. A dug cell, a
 // freshly built road or a change in season must never change the species.
 function forestSite(s,x,z){
  const land=field(),m=s.map,X=x+s.site.x,Z=z+s.site.z
  const [river,lake]=land.waterInfo(m,X,Z)
  return {water:min(river,lake),sea:m===1?river:Infinity,hill:land.height(m,X,Z),canopy:land.canopyAt(m,X,Z)}
 }
 const seed=(s,cx,cz)=>8343+cx*745331+cz*61091+s.map*393+Math.imul(s.site?.seed||0,1664525)
 const prefix=(cx,cz)=>'trail'+cx+':'+cz+'_'
 function plantAt(s,plant,cx,cz){
  const x=plant.x-s.site.x,z=plant.z-s.site.z
  if(max(abs(x),abs(z))<8||abs(plant.x)>499||abs(plant.z)>499||layout().onTerrace(s.site,x,z,.18))return
  const y=earth(s,x,z)
  if(y<waterY(s)+.06)return
  const foodId=plant.id,k=foodId===0?'berry':foodId===2?'roots':'forage'
  return {key:prefix(cx,cz)+(42+plant.slot),k,x,z,y,foodId}
 }
 function crops(s,cx,cz){
  const plants=field().foraging(s.map,cx*20+s.site.x,cz*20+s.site.z,game().season(s))
  return plants.map(p=>plantAt(s,p,cx,cz)).filter(Boolean)
 }
 const anchors=[[-4,5.69,'wood'],[1.2,5.95,'stone'],[4.2,5.85,'bamboo'],[5.65,-2.43,'wood'],[.2,-6.5,'wood'],[-3,-6.45,'stone']]
 // Independent, formerly unused slots 38..41 keep harvest IDs independent of
 // old random draws, retired berries and the crop slots beginning at 42.
 const campTrees=[[-6.5,-4],[6.6,-4.15],[7,2],[-1.5,-7.4]]
 // Irregular stands at the edge of the clearing. Slots 0–41 belong to
 // existing stations, 42–57 to the 4×4 forage grid. A separate random
 // stream keeps old trees and hand-picked harvests at the same positions.
 const fringe=[[-4.08,-5.67],[3.36,-5.24],[-5.54,-1.24],[6.58,-.16],[-5.25,3.48],[7.14,4.32]]
 function woodlandEdge(s,cx,cz,points,stations){
  if(![-1,0].includes(cx)||![-1,0].includes(cz)||s.site.cave)return
  let n=seed(s,0,0)^Math.imul(s.site.x,7613)^Math.imul(s.site.z,17737)
  const rand=()=>((n=Math.imul(1664525,n)+1013904223)>>>0)/4294967296
  fringe.forEach(([a,b],i)=>{
   const x=a+(rand()-.5)*1.23,z=b+(rand()-.5)*1.24,chance=rand()
   if(floor(x/20)!==cx||floor(z/20)!==cz)return
   if(max(abs(x+s.site.x),abs(z+s.site.z))>499||s.site.loft&&x<0&&z<0)return
   if(points.some(p=>p?.[2]&&hypot(x-p[0],z-p[1])<1.7)||anchors.some(([u,v])=>hypot(x-u,z-v)<1.7))return
   const {water,sea,hill,canopy}=forestSite(s,x,z)
   if(water<3||sea<16||s.map===2&&hill>51||chance>([.88,.76,.58,1.14][s.map]+canopy*.28))return
   // Forage starts eight metres out. Keep the nearest full-year patch
   // clear even in its dormant season, including on the next tile.
   if(max(abs(x),abs(z))>6.7){
    const X=s.site.x+x,Z=s.site.z+z
    for(let season=0;season<4;season++)if(field().foraging(s.map,X-2,Z-2,season,true)
     .some(p=>max(abs(p.x-s.site.x),abs(p.z-s.site.z))>=8&&hypot(p.x-X,p.z-Z)<1.3))return
   }
   const y=earth(s,x,z)
   if(y>waterY(s)+.4)stations.push({key:prefix(cx,cz)+(58+i),k:'wood',x,y,z,fringe:true})
  })
 }
 // Allocate the original harvest slots first, then relocate only natural
 // trees. A picked slot never changes owner, including in earlier saves.
 function groves(s,cx,cz,points,count){
  const slots=[],fixed=[],{x:homeX,z:homeZ}=s.site
  points.forEach(([x,z,k],i)=>{
   if(!k)return
   if(i>=count||k!=='wood'){fixed.push([x,z]);return}
   if(max(abs(homeX+x),abs(homeZ+z))<=499)slots.push(i)
  })
  if(!slots.length)return
  const land=field(),x0=cx*20,z0=cz*20
  // Reserve the whole year's edible patches so a new season cannot
  // shuffle a stand. Use the undug shoreline for the same reason.
  for(let season=0;season<4;season++){
   for(const p of land.foraging(s.map,x0+homeX,z0+homeZ,season,true)){
    if(!season||p.id>=7)fixed.push([p.x-homeX,p.z-homeZ])
   }
  }
  // Broad woodland follows the survey. Shorter, overlapping waves open up
  // winding glades across tile boundaries, with a little jitter at the edges.
  const phase=Math.imul(s.site.seed,2654435761)*1.46e-9+s.map*1.7
  const candidates=[],stand=[]
  let n=seed(s,cx,cz)^0x49b0721f
  const rand=()=>{n=(Math.imul(1664525,n)+1013904223)>>>0;return n/4294967296}
  for(let j=0;j<112;j++){
   // The neighbouring tile's fixed stone or bamboo may be 21 cm from
   // this edge. Keep a walkable gap even before that tile is generated.
   const x=x0+1.48+17.04*rand(),z=z0+1.48+17.04*rand(),jitter=rand()*.23
   const X=x+homeX,Z=z+homeZ
   if(max(abs(x),abs(z))<8||max(abs(X),abs(Z))>499)continue
   const waves=Math.sin(X*.18+Z*.091+phase)*Math.cos(Z*.22-X*.083+phase*2)
    +.37*Math.cos(X*.3+Z*.25-phase*3)
   const score=waves+land.canopyAt(s.map,X,Z)*.54+jitter
   if(score<-.22||fixed.some(([a,b])=>(x-a)**2+(z-b)**2<1.67**2))continue
   candidates.push({x,z,score})
  }
  candidates.sort((a,b)=>b.score-a.score)
  for(const {x,z} of candidates){
   if(stand.length===slots.length)break
   if(stand.some(([a,b])=>(x-a)**2+(z-b)**2<2.12**2))continue
   if(land.shore(s.map,x+homeX,z+homeZ)<1.5||surface(s,x,z)<waterY(s)+.15)continue
   stand.push([x,z,'wood'])
  }
  // Thin out unsuitable sites without compacting the original station IDs.
  slots.forEach((slot,i)=>{if(stand[i])points[slot]=stand[i];else delete points[slot]})
 }
 function tile(s,cx,cz,drawGrass=false){
  const x0=cx*20,z0=cz*20,sea=waterY(s),snow=s.map===2
  // A raised landing can change a near-water sample. Allocate random slots
  // against the pre-build surface so a terrace cannot reshuffle a grove.
  const original=s.site.terrace?{...s,site:{...s.site,terrace:null}}:s
  const inTile=(x,z)=>floor(x/20)===cx&&floor(z/20)===cz
  let n=seed(s,cx,cz)
  const rand=()=>{n=(Math.imul(1664525,n)+1013904223)>>>0;return n/4294967296}
  // Preserve the original random stream: ground, water glints, blades,
  // then three rotation samples per flower. No renderer state is consumed.
  for(let i=0;i<1600+99;i++)rand()
  const grass=[]
  for(let j=0;j<510;j++){
   const x=x0+20*rand(),z=z0+20*rand(),h=.13+rand()*(.41-.13),f=rand()
   if(!drawGrass&&j%19)continue
   const naturalY=earth(original,x,z)
   if(naturalY<sea+.15||max(abs(x),abs(z))<2.65||snow&&f<.74)continue
   if(drawGrass&&!layout().onTerrace(s.site,x,z,.18)){
    const y=original===s?naturalY:earth(s,x,z)
    if(y>=sea+.15&&f>=gravel(s.map,s.site,x,z,y-sea)&&!rock(s,x,z)&&!oldRoad()?.contains(s,x,z,1.9))grass.push({x,z,y,h,f,j,seed:n})
   }
   if(j%19===0){rand();rand();rand()}
  }
  const points=[]
  for(let j=0;j<33;j++){
   const x=x0+(.21+rand()*(19.79-.21)),z=z0+(.21+rand()*(19.79-.21)),t=rand()
   if(max(abs(x),abs(z))<8||earth(original,x,z)<sea+.06||points.some(p=>hypot(x-p[0],z-p[1])<1.67))continue
   // Retired food rolls still reserve the same slot and spacing.
   points.push([x,z,t<.52?'wood':t<.71?'stone':t>=.83&&t<.92?'bamboo':null])
  }
  const natural=points.length
  for(const p of anchors)if(inTile(p[0],p[1]))points.push(p)
  campTrees.forEach(([x,z],i)=>{
   if(inTile(x,z)&&!points.some(p=>p[2]&&hypot(x-p[0],z-p[1])<1.67))points[38+i]=[x,z,'wood']
  })
  if(s.site?.seed>0)groves(original,cx,cz,points,natural)
  const beds=crops(s,cx,cz),stations=beds.slice()
  points.forEach(([x,z,k],j)=>{
   if(!k||abs(s.site.x+x)>499||abs(s.site.z+z)>499)return
   const y=earth(s,x,z)
   if(y>=sea+.06)stations.push({key:prefix(cx,cz)+j,k,x,z,y})
  })
  woodlandEdge(s,cx,cz,points,stations)
  return {stations,beds,grass}
 }
 // Reserve edible patches even while they regrow, including across tile edges.
 function visible(s,node,beds,onRoad){
  if(layout().onTerrace(s.site,node.x,node.z,node.foodId==null ? .48 : .18))return false
  if(rock(s,node.x,node.z)||oldRoad()?.contains(s,node.x,node.z))return false
  if(cleared(s,node.x,node.z))return false
  if(s.site?.falls&&node.k==='wood'&&node.z<0&&node.z>-21&&abs(node.x)<4.5)return false
  if(s.picked?.[node.key]>s.turn)return false
  if(s.layout?.length&&max(abs(node.x),abs(node.z))<clear(s)&&s.layout.some(p=>{
   const [w,d]=layout().dimensions(p)
   return abs(p.x-node.x)<w/2+.48&&abs(p.z-node.z)<d/2+.48
  }))return false
  if(node.k==='wood'&&(node.fringe||s.site?.seed>0&&max(abs(node.x),abs(node.z))>=8)&&
   s.pieces?.some(p=>abs(p.x-node.x)<1.1&&abs(p.z-node.z)<1.1))return false
  return node.foodId!=null||(!onRoad?.(node.x,node.z)&&!beds.some(p=>(p.x-node.x)**2+(p.z-node.z)**2<1.25**2))
 }
 function roadTest(s){
  if(!s.roads||!Object.keys(s.roads).length)return
  const roads=typeof Roads!=='undefined'?Roads:require('./roads.js')
  if(roads.contains)return (x,z)=>roads.contains(s,x,z)
  // Match the 1.18 m clearance of RoadMesh.contains, without a WebGL scene.
  const lines=roads.segments(s)
  return (x,z)=>lines.some(({points})=>points.some(([a,b],i)=>{
   if(!i)return false
   const dx=points[i-1][0]-a,dz=points[i-1][1]-b,len=dx*dx+dz*dz
   if(len<1e-6)return false
   const t=min(1,max(0,((x-a)*dx+(z-b)*dz)/len))
   return (x-a-dx*t)**2+(z-b-dz*t)**2<1.18**2
  }))
 }
 // Cache only geometry, never harvested status or roads. Queue previews
 // clone the state repeatedly while testing several possible actions.
 let signature,stations,wider,beds,ring=[],pending=[]
 const outerTiles=[]
 // reach: 19 m is the camp's own grove, as before. Gathering asks for the
 // wider ring (the 16 tiles drawn around camp) so it can keep working
 // outward from the nearest tree instead of jumping to the far forest.
 function nearby(s,reach=19){
  if(!s?.site)return []
  const {x,z,h,rise}=s.site
  const key=JSON.stringify([s.map,s.site.seed,x,z,h,rise,s.site.terrace,s.site.radius,game().season(s),s.dug])
  if(key!==signature){
   const locations=[],outer=[],patches=[]
   for(let cx=-2;cx<2;cx++)for(let cz=-2;cz<2;cz++){
    if(cx===-1||cx===0){
     if(cz===-1||cz===0){
      const t=tile(s,cx,cz)
      for(const p of t.stations)if(p.foodId==null)(hypot(p.x,p.z)<=19?locations:outer).push(p)
      patches.push(...t.beds)
      continue
     }
    }
    patches.push(...crops(s,cx,cz))
    outerTiles.push([cx,cz])
   }
   signature=key;stations=locations;beds=patches;wider=null;pending=outerTiles.splice(0);ring=outer
  }
  const road=roadTest(s)
  let pool=stations
  if(reach>19){
   if(!wider){
    // Built once per camp and season, only when gathering first needs it.
    wider=ring.slice()
    for(const [cx,cz] of pending)for(const p of tile(s,cx,cz).stations)if(p.foodId==null)wider.push(p)
   }
   pool=stations.concat(wider.filter(p=>hypot(p.x,p.z)<=reach))
  }
  return pool.filter(p=>visible(s,p,beds,road)).map(p=>({...p}))
 }
 // Edible plants around the camp that can be picked now.
 function foods(s){
  if(!s?.site)return []
  nearby(s)
  const road=roadTest(s)
  return beds.filter(p=>p.foodId!=null&&p.key&&visible(s,p,[],road)).map(p=>({...p}))
 }
 return {nearby,foods,seed,tile,visible,waterY,surface,tag,earth,gravel,plantAt,forestSite,rock,allowed}
})()
if(typeof module!=='undefined')module.exports=Resources
