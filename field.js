// The regional terrain, resource locations and camp modifiers share world coordinates in metres.
const Field=(()=>{
 const {sin,cos,abs,min,max,hypot,round}=Math
 let seed=0
 const oldRoad=()=>typeof OldRoad!=='undefined'?OldRoad:typeof require==='function'?require('./old-road.js'):null
 const regions=[],patches=new Map(),features=new Map(),spots=new Map()
 function configure(value=0){
  const next=Number.isInteger(value)&&value>0&&value<=2147483647?value:0
  if(next===seed)return seed
  seed=next;patches.clear();features.clear();spots.clear();regions.length=0
  if(seed)for(let m=0;m<4;m++)generate(m)
  return seed
 }
 function generate(m){
  // An independent stream for each region, sampled only while constructing
  // the terrain parameters. Camera movement and exploration never consume it.
  let state=seed^Math.imul(m+1,0x9e3779b9)
  const draw=(lo,hi)=>{
   let n=state=(state+0x6d2b79f5)|0
   n=Math.imul(n^(n>>>15),n|1)
   n^=n+Math.imul(n^(n>>>7),n|61)
   return lo+(hi-lo)*((n^(n>>>14))>>>0)/4294967296
  }
  const phase=()=>draw(0,2*Math.PI),coast=m===1
  // Keeping one centreline per z preserves continuous banks for the pathfinder.
  const a=regions[m]={
   origin:coast?draw(-214,-149):draw(-28,8),amp:coast?draw(74,111):draw(48,83),
   wave:draw(.007,.012),curve:draw(20,35),bend:draw(.014,.019),strand:draw(4,9),
   p:phase(),q:phase(),u:phase(),v:phase(),width:m===2?draw(26,31):draw(14,19),
   spread:draw(18,28),flow:draw(.009,.016),valley:draw(77,106),
   fx:phase(),fz:phase(),fold:phase(),treeX:phase(),treeZ:phase(),light:phase(),gap:phase(),
   ranges:[],nodes:[]
  }
  // Broad blackwater channel and low terraces, with a passable strip by the lake.
  if(m===3){a.amp*=.71;a.width=draw(39,53);a.spread=22;a.valley=112}
  // Even at the outermost bends, inland channels stay east of x=-215.
  // The lake retains at least a 25 m strip of dry land at either bank.
  a.pond=coast?[round(draw(135,350)),round(draw(193,370))*(draw(0,1)>.5?1:-1)]:
   [round(draw(-388,-314)),round(draw(-355,355))]
  const north=draw(0,1)>.5?1:-1
  function ridge(x,z,h){
   const angle=phase()
   a.ranges.push({x,z,h,c:cos(angle),s:sin(angle),width:draw(9800,21500),length:draw(19800,42000)})
  }
  ridge(draw(241,390),north*draw(110,363),m===2?draw(100,132):draw(74,101))
  ridge(draw(149,378),-north*draw(163,370),draw(41,77))
  ridge(coast?draw(49,150):draw(-405,-246),draw(-389,389),draw(43,82))
  ridge(draw(-346,355),draw(-358,358),draw(18,36))
  // Give each land resource a distinct latitude, then sample its longitude
  // on the east bank, reserving room for bamboo and the harvesting stance.
  const bands=[-374,-187,0,187,374]
  for(const i of [0,1,2,3,5]){
   const z=bands.splice(Math.floor(draw(0,bands.length)),1)[0]+round(draw(-34,34))
   const bank=channel(m,z)-waterInfo(m,channel(m,z),z)[0]
   const low=max(20,bank+63),count=12
   let x=0,best=-Infinity
   for(let j=0;j<=count;j++){
    const candidate=round(low+(423-low)*(j+draw(0,.95))/(count+1))
    const clearance=shore(m,candidate,z)
    if(clearance<36||i===0&&shore(m,candidate-8,z-4)<24)continue
    const quality=draw(0,1)+min(1,clearance/88)-(i===3?(candidate-low)/280:0)
    if(quality>best){best=quality;x=candidate}
   }
   a.nodes[i]=[x,z]
  }
  const z=round(draw(-379,379))
  a.nodes[4]=[channel(m,z)-(coast?24:0),z]
 }
 function channel(m,z){
  const a=regions[m]
  if(a)return a.origin+a.amp*sin(z*a.wave+a.p)+a.curve*cos(z*a.bend+a.q)+a.strand*sin(z*.025+a.u)
  return m===1?-190+95*sin(z*.009)+38*cos(z*.018):80*sin(z*.011+m)+43*cos(z*.017)
 }
 function pond(m){return regions[m]?regions[m].pond.slice():m===1?[169,-252]:[-245,-244]}
 function waterInfo(m,x,z){
  const d=x-channel(m,z),region=regions[m]
  const [a,b]=region?.pond||pond(m)
  if(region)return [m===1?d:abs(d)-region.width-region.spread*(.5+.5*sin(z*region.flow+region.v)),hypot(x-a,z-b)-73]
  return [m===1?d:abs(d)-(m===2?30:17)-30*(.5+.5*sin(z*.014)),hypot(x-a,z-b)-73]
 }
 function shore(m,x,z){return Math.min(...waterInfo(m,x,z))}
 // Signed curvature singles out the inside bank. Vary the width along
 // each bend without moving the shoreline used for boats and pathfinding.
 function innerBend(m,x,z){
  const c=channel(m,z),a=channel(m,z-12),b=channel(m,z+12)
  const slope=(b-a)/24,curve=(a+b-2*c)*(x<c?-1:1)/(144*(1+slope*slope)**1.5)
  return max(0,min(1,(curve-.003)/.0065))
 }
 function gravel(m,x,z,margin=0){
  if(m===1)return 0
  const [d,lake]=waterInfo(m,x,z)
  if(d< -margin||d>10||lake<d+1)return 0
  const c=channel(m,z),w=innerBend(m,x,z)
  if(!w)return 0
  const reach=w*(6.8+1.28*sin(z*.136+c*.07)+.59*cos(z*.41-x*.13)+.28*sin(z*.89+x*1.2))
  const edge=max(0,min(1,(reach-d)/1.65))
  return edge*edge*(3-2*edge)
 }
 // Soften the first few metres of a gravel bar. Keep the waterline,
 // channel bed and all valid camp elevations (>= 10 m inland) unchanged.
 function bankHeight(m,x,z,d,h){
  if(m===1||d>=10||h<=d*.11)return h
  const [river,lake]=waterInfo(m,x,z)
  if(river>lake)return h
  const w=innerBend(m,x,z)*min(1,(lake-river)/4)*min(1,(10-d)/6.5)
  return h-w*w*(3-2*w)*min(1.6,h-d*.11)
 }
 function height(m,x,z){
  const d=shore(m,x,z)
  if(d<0)return max(-7,d*.5)
  const a=regions[m]
  if(a){
   const folds=sin(x*.013+a.fx)*cos(z*.009+a.fz)+.37*cos(x*.024+z*.027+a.fold)
   let land=18+folds*8+2.3*sin(x*.043+a.fold)*sin(z*.041+a.fx)
   const warp=19*sin(z*.013+a.q)+9*cos(x*.021+a.p)
   for(const hill of a.ranges){
    const dx=x+warp-hill.x,dz=z-hill.z
    const along=dx*hill.c-dz*hill.s,across=dx*hill.s+dz*hill.c
    land+=hill.h*Math.exp(-along*along/hill.length-across*across/hill.width)
   }
   return bankHeight(m,x,z,d,(1-Math.exp(-d/a.valley))*land*(m===3?.34:1))
  }
  const f=sin(x*.013+.7*m)*cos(z*.009)+.38*cos(x*.027+z*.024)
  const hill=(a,b,w)=>Math.exp(-((x-a)**2+(z-b)**2)/w)
  return bankHeight(m,x,z,d,(1-Math.exp(-d/85))*(17+f*8+(m===2?120:84)*hill(295,-241,24000)+59*hill(-335,164,26400)+43*hill(180,326,14400)))
 }
 // A fixed five-metre sampling grid gives every player the same patches.
 // Landforms decide where plants grow. The seasonal clock only changes harvestability.
 const habitatNames={0:'日なたの林縁',2:'湿った林床',7:'沢沿いの湿地',8:'明るい林縁',9:'竹林',10:'日当たりのよい草地',11:'沢沿いの低木林',12:'木陰の沢',13:'乾いた雑木林',14:'川岸の低地',15:'痩せた松林',16:'山の林縁',17:'明るい斜面',18:'雪解けの草地',34:'雨林の明るい縁',35:'海に近い岩場',36:'砂浜の背後',37:'乾いたマツ林',38:'雪の残る湿原',39:'浸水林の岸辺',40:'水のたまる低地',41:'水の届かない高台の森'}
 const harvests=[
  [[7,8,9],[10,11,12],[13,14,15,16],[17,18]],
  [[34,35],[34,35,36],[35,36],[34,36]],
  [[37,38],[37,38],[37,38],[37,38]],
  [[39,41],[39,40],[40,41],[40,41]]
 ]
 function canopyAt(m,x,z){
  const a=regions[m]
  if(a)return sin(x*.023+a.treeX)*cos(z*.018+a.treeZ)+sin(z*.037+x*.027+a.light)*.47
  return sin(x*.023)*cos(z*.018)+sin(z*.037+x*.027)*.47
 }
 function flora(m){
  if(patches.has(m))return patches.get(m)
  const cells=new Map(),byId={},a=regions[m],[woodX,woodZ]=nodes(m)[0]
  const marks=landmarks(m)
  const reserved=(x,z)=>marks.some(p=>p.kind==='cave'?max(abs(x-p.x),abs(z-p.z))<=17.8:
   abs(x-p.x)<7&&z-p.z>=-6&&z-p.z<=7)||oldRoad()?.paved(m,x,z)
  const grow=(id,x,z)=>{
   const p={id,x,z,west:x<channel(m,z),habitat:habitatNames[id]}
   cells.set((x+500)*1001+z+500,p)
   ;(byId[id]??=[]).push(p)
  }
  for(let z=-492;z<=492;z+=5)for(let x=-492;x<=492;x+=5){
   const [river,lake]=waterInfo(m,x,z),water=min(river,lake)
   if(water<4||m===1&&river<14)continue
   // Gaps, stand edges and canopy follow the same woodland contours as the survey.
   const canopy=canopyAt(m,x,z)
   const light=canopy<.31,edge=abs(canopy)<.27,forest=canopy>.22
   const hill=height(m,x,z),slope=height(m,x,z-5)-height(m,x,z+5)
   const bamboo=hypot(x-woodX+8,z-woodZ+4)<42||water>24&&water<54&&hill<24&&canopy>.79
   const clearing=sin(x*.081+z*.05+(a?.gap||0))+cos(z*.093-x*.067+(a?.fold||0))
   let food=-1
   if(m===1){
     if(river<73&&abs(slope)>.51&&clearing>.4)food=35
     else if(river<52&&clearing<-.43)food=36
     else if(river>=52&&edge&&clearing>.8)food=34
     else if(river>=48&&light&&abs(clearing)<.38)food=0
     else if(river>=48&&forest&&water<135&&clearing<-.72)food=2
    }else if(m===2){
     if(water<52&&hill<16&&clearing>.38)food=38
     else if(water>65&&canopy<.5&&clearing>1.32)food=37
     else if(light&&abs(clearing)<.24)food=0
     else if(water<57&&clearing<-.75)food=2
    }else if(m===3){
     if(river<32&&clearing>.36)food=39
     else if(water<72&&hill<6&&canopy>.2&&clearing<-.31)food=40
     else if(water>100&&hill>7&&forest&&clearing>1.16)food=41
     else if(edge&&abs(clearing)<.43)food=0
     else if(forest&&water<130&&abs(clearing)<.38)food=2
    }else if(bamboo&&clearing>.18)food=9
   else if(m!==1&&river<13&&hill<14)food=14
   else if(m!==1&&water<27&&!light)food=12
   else if(m!==1&&water<38&&forest)food=7
   else if(m!==1&&water<44&&light&&clearing>0)food=11
   else if(m!==1&&water>100&&hill>31&&forest&&abs(slope)>1.4&&clearing>1.76)food=15
   else if(m!==1&&hill>27&&edge&&clearing>1.05)food=16
   else if(m!==1&&water>75&&hill>22&&forest&&clearing>.94)food=13
   else if(m!==1&&edge&&slope>.36&&clearing<-.56)food=17
   else if(m!==1&&light&&hill<36&&water<94&&clearing<-.88)food=18
   else if(m!==1&&edge&&hill<47&&clearing>1.22)food=8
   else if(m!==1&&light&&edge&&slope>=0&&clearing<-.97)food=10
   else if(edge&&light&&abs(clearing)<.43)food=0
   else if(forest&&water<125&&abs(clearing)<.48)food=2
   // Sunlit gaps in open woodland and both sides of a forest edge. Fill
   // vacant grid points only, preserving the wet beds and seasonal species.
   if(food===-1&&canopy>-.89&&canopy<.47&&abs(clearing)<1.24&&
    (m!==1||river>=38)&&abs(slope)<6)food=0
   if(food!==-1&&!reserved(x,z))grow(food,x,z)
  }
  // Unusual combinations of slopes, shadow and clearings can remove a rare
  // species. Reserve a second patch beyond the camp exclusion radius on each
  // bank, so even a camp atop the first patch still has a harvest site.
  if(a)for(const west of m===1?[false]:[false,true]){
   for(const id of new Set([0,2,...harvests[m].flat()])){
    const local=(byId[id]||[]).filter(p=>p.west===west)
    if(local.length&&local.some(p=>hypot(p.x-local[0].x,p.z-local[0].z)>=25))continue
    for(let n=local.length?1:0;n<2;n++){
     let best=null,score=-Infinity
     for(let z=-472;z<=472;z+=15)for(let x=-472;x<=472;x+=15){
      if((x<channel(m,z))!==west||cells.has((x+500)*1001+z+500))continue
      const d=shore(m,x,z)
      if(d<8||local.some(p=>hypot(p.x-x,p.z-z)<35)||reserved(x,z))continue
      const rank=[35,36,39].includes(id)?-waterInfo(m,x,z)[0]:[2,7,11,12,14,18,38,40].includes(id)?-d:height(m,x,z)+canopyAt(m,x,z)*8
      if(rank>score){score=rank;best={x,z}}
     }
     if(best){grow(id,best.x,best.z);local.push(best)}
    }
   }
  }
  // Only part of a suitable habitat bears food. Use world coordinates, so
  // moving camp, changing season or reloading never rerolls a plant.
  function bearsFood(p){
   let n=seed^Math.imul(p.x,745331)^Math.imul(p.z,61091)^Math.imul(m,393)
   n=Math.imul(n^(n>>>16),0x7feb352d)
   n=Math.imul(n^(n>>>15),0x846ca68b)
   return ((n^(n>>>16))>>>0)/4294967296>=(p.id===0?.8:.5)
  }
  for(const beds of Object.values(byId)){
   const id=beds[0].id
   if(id===2||id===15)continue // worm beds and rare matsutake
   for(const west of [false,true]){
    const bank=beds.filter(p=>p.west===west)
    if(bank.length<25)continue
    const ripe=bank.filter(bearsFood)
    // Keep scarce populations intact if a camp could cover every survivor.
    if(!ripe.some(p=>hypot(p.x-ripe[0].x,p.z-ripe[0].z)>=25))continue
    const active=new Set(ripe)
    for(const p of bank)if(!active.has(p))p.dormant=true
   }
   byId[id]=beds.filter(p=>!p.dormant)
  }
  const data={byId,cells};patches.set(m,data);return data
 }
 function patch(m,id,site,sameBank=false,state){
  const x=site?.x??210,z=site?.z??0
  let best=null,distance=Infinity
  for(const p of flora(m).byId[id]||[]){
   if(sameBank&&p.west!==(x<channel(m,z)))continue
   const d=hypot(p.x-x,p.z-z)
   if(d>=distance||max(abs(p.x-x),abs(p.z-z))<8)continue
   // Match the 4×4 grid and permanent slot number used by Resources.plantAt.
   const u=Math.floor((p.x-x)/5),v=Math.floor((p.z-z)/5)
   const key='trail'+Math.floor(u/4)+':'+Math.floor(v/4)+'_'+(42+(u&3)+(v&3)*4)
   if(state&&state.picked?.[key]>state.turn)continue
   best={...p,key};distance=d
  }
  return best?{...best,distance:round(distance)}:null
 }
 function foraging(m,x0,z0,season,includeDormant=false){
  const result=[],cells=flora(m).cells
  const start=v=>Math.ceil((v+492)/5)*5-492
  let slot=0
  for(let z=start(z0);z<z0+20;z+=5)for(let x=start(x0);x<x0+20;x+=5,slot++){
   const p=cells.get((x+500)*1001+z+500)
   if(p&&(includeDormant||!p.dormant)&&(p.id<7||harvests[m][season].includes(p.id)))result.push({...p,slot})
  }
  return result
 }
 const nodes=m=>regions[m]?regions[m].nodes.map(p=>p.slice()):[[205,-58],[379,145],[300,290],[channel(m,-210)+80,-210],[channel(m,92),92],[403,-321]]
 // Keep slot zero and survey distances unchanged for roads and old saves.
 // Additional stops use their own stream, including on the original seed 0.
 function spotNodes(m){
  if(!spots.has(m)){
   let n=seed^Math.imul(0x51ed270b,m+1)
   const rand=()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}
   const coast=m===1,marks=landmarks(m),fixed=nodes(m),all=fixed.slice(),groups=fixed.map(p=>[p])
   const add=(kind,p)=>{groups[kind].push(p);all.push(p)}
   // Spread fishing upstream and downstream, or along the ocean coast.
   const z0=fixed[4][1]
   const bands=z0< -150?[(z0+420)/2,420]:z0>150?[-420,(z0-420)/2]:[-420,420]
   for(const band of bands){
    const z=round(band+54*rand()-27)
    add(4,[channel(m,z)-(coast?24:0),z])
   }
   // Sample the entire map so narrow banks still have candidates. Divide
   // the coast north/south because its western half is open ocean.
   const banks=[[],[]]
   for(let a=-440;a<440;a+=25)for(let b=-440;b<440;b+=25){
    const x=a+round(20*rand()),z=b+round(20*rand())
    if(x>445||z>445)continue
    const water=shore(m,x,z)
    if(water<28||marks.some(p=>hypot(p.x-x,p.z-z)<64))continue
    const h=height(m,x,z),tree=canopyAt(m,x,z)
    const side=coast?z>0:x>channel(m,z)
    banks[+side].push({x,z,water,h,tree})
   }
   // Seek moist forest floors, canopy stands, bright edges, exposed
   // uplands and open hunting grounds, leaving space for nearby routes.
   for(const bank of banks)for(const kind of [3,0,2,1,5]){
    let best,rank=-Infinity
    for(const {x,z,water,h,tree} of bank){
     if(kind===0&&shore(m,x-8,z-4)<23)continue
     let gap=Infinity,same=Infinity
     for(const [a,b] of all)gap=min(gap,hypot(x-a,z-b))
     for(const [a,b] of groups[kind])same=min(same,hypot(x-a,z-b))
     const habitat=kind===3?-abs(water-48)/52+(m===2?-.05*h:.6*tree):
      kind===0?tree:kind===2?-2*abs(tree):kind===1?min(1.4,h/(m===3?12:42))-.42*tree:-abs(tree+.4)
     const score=habitat+rand()*.84+min(gap,210)/210+min(same,390)/390
      -max(0,102-gap)-max(0,178-same)
     if(score>rank){rank=score;best=[x,z]}
    }
    add(kind,best)
   }
   spots.set(m,groups)
  }
  return spots.get(m).map(group=>group.map(p=>p.slice()))
 }
 // Keep old plots and road IDs on their original coordinates until changed.
 const choice=(site,k)=>[1,2].includes(site?.picks?.[k])?site.picks[k]:0
 const destinations=(m,site)=>site?.picks?spotNodes(m).map((group,k)=>group[choice(site,k)]):nodes(m)
 function crosses(m,site,k,i=choice(site,k)){
  if(m===1||k===4)return false
  const [x,z]=spotNodes(m)[k][i]
  return site.west!==(x<channel(m,z))
 }
 function options(m,site,k){
  return spotNodes(m)[k].map(([x,z],id)=>({id,x,z,distance:round(hypot(x-site.x,z-site.z)),boat:crosses(m,site,k,id)}))
 }
 function choose(m,site,k,id){
  if(!site||!Number.isInteger(k)||k<0||k>=6||![0,1,2].includes(id))return false
  site.picks??={}
  site.picks[k]=id
  site.dist[k]=options(m,site,k)[id].distance
  return true
 }
 function closestSpots(m,site){
  for(let k=0;k<6;k++){
   const best=options(m,site,k).sort((a,b)=>Number(a.boat)-Number(b.boat)||a.distance-b.distance)[0]
   choose(m,site,k,best.id)
  }
  return site
 }
 const names=['木材','石材','木の実','いも','釣り場','狩り場']
 // Keep locations independent of save order, camps, and the plant RNG.
 // Both banks have an accessible cave and cascade. On the coast split
 // the land north/south instead. Mouths and viewing areas face +Z.
 function landmarks(m){
  if(features.has(m))return features.get(m)
  const places=[],routes=nodes(m)
  // Keep the original terrain's three fixed hilltops open for summit camps.
  const peaks=seed?[]:[[295,-241],[-335,164],[180,326]]
  const candidates=[]
  for(let z=-336;z<=336;z+=24)for(let x=-408;x<=408;x+=24){
   const d=shore(m,x,z)
   if(d<60||hypot(x-210,z)<82||peaks.some(([u,v])=>hypot(x-u,z-v)<38))continue
   let clearance=Infinity,path=Infinity
   for(const [u,v] of routes){
    clearance=min(clearance,hypot(x-u,z-v))
    const dx=u-210,t=max(0,min(1,((x-210)*dx+z*v)/(dx*dx+v*v||1)))
    path=min(path,hypot(x-210-t*dx,z-t*v))
   }
   if(clearance<88||path<31)continue
   const h=height(m,x,z),front=height(m,x,z+20)
   const across=abs(height(m,x+10,z)-height(m,x-10,z))
   const drop=height(m,x,z-10)-front
   const half=m===1?z>0:x<channel(m,z)
   candidates.push({x,z,d,h,across,drop,half,path})
  }
  for(const kind of ['cave','falls'])for(const half of [false,true]){
   let best,score=-Infinity
   const cave=kind==='cave'
   for(const p of candidates){
    if(p.half!==half||cave&&p.d<100)continue
    let gap=Infinity
    for(const q of places)gap=min(gap,hypot(p.x-q.x,p.z-q.z))
    // Level rock shelves make usable floors. Prefer a descending gully
    // above the pool, with little cross-slope at the lip of a waterfall.
    const rank=(cave?p.h-2.3*abs(p.drop-2):p.h*.27-3.5*abs(p.drop-7)-.065*p.d)
      -2*p.across+.08*min(120,p.path)-2*max(0,180-gap)
    if(rank>score){best=p;score=rank}
   }
   if(best)places.push({kind,x:best.x,z:best.z,title:cave?'岩山の洞窟':'渓谷の滝'})
  }
  features.set(m,places)
  return places
 }
 // Only enforce rock and pool clearance when choosing a new plot. Old
 // camps and visit links still need to restore their original coordinates.
 function campError(m,{x,z}){
  for(const p of landmarks(m)){
   const dx=x-p.x,dz=z-p.z
   if(p.kind==='cave'){
    if(hypot(dx,dz)>3&&max(abs(dx),abs(dz))<25)return '岩壁に重なります。「洞窟」を押すと中に設営できます'
   }else if(abs(dx)<14&&abs(dz)<14)return '滝つぼには設営できません。「滝」を押すと斜面を選べます'
  }
  if(oldRoad()?.base(m).parts.some(part=>part.some(p=>hypot(p[0]-x,p[1]-z)<oldRoad().apart)))return '古い道路のすぐそばです。30mほど離れてください'
  return ''
 }
 function survey(m,x,z){
  x=round(x);z=round(z)
  const d=shore(m,x,z),h=height(m,x,z),water=waterInfo(m,x,z).map(v=>Math.max(0,round(v)))
  const slope=hypot(height(m,x+5,z)-height(m,x-5,z),height(m,x,z+5)-height(m,x,z-5))
  let err=abs(x)>495||abs(z)>495?'白い境界線の内側を選んでください':d<0?'水上には設営できません':d<10?'水際からもう少し離れてください':''
  const dist=nodes(m).map(([i,j])=>round(hypot(i-x,j-z)))
  const kind=d<62?0:h>42?1:dist[0]<170?2:3
  const title=[m===1?'波打ち際':m===3?'川辺の低地':'水辺の平地','風の高台','木陰の林','開けた草地'][kind]
  const wind=[1,4,-2,0][kind],temp=[-1,-3,-2,0][kind],wet=kind===0?19:0
  const loft=dist[1]<180||h>42
  const rise=Math.min(2.8,Math.max(.25,Math.round(slope*5)/5))
  const site={...(seed?{seed}:{}),water,west:x<channel(m,z),pond:water[1]<water[0],loft,rise,x,z,h:round(h),d:round(d),side:water[1]<water[0]?(x<pond(m)[0]?-1:1):x<channel(m,z)?-1:1,dist,kind,title,wind,temp,wet,err}
  for(const p of landmarks(m)){
   const dx=x-p.x,dz=z-p.z
   if(p.kind==='cave'&&hypot(dx,dz)<=3)Object.assign(site,{cave:true,title:p.title,loft:false,rise:0})
   if(p.kind==='falls'&&hypot(dx,dz-20)<=3)Object.assign(site,{falls:true,title:'滝を望む斜面'})
  }
  return site
 }
 return {configure,harvests,get seed(){return seed},canopyAt,foraging,patch,habitatNames,waterInfo,pond,nodes,spotNodes,choice,destinations,crosses,options,choose,closestSpots,names,channel,shore,gravel,height,landmarks,campError,survey}
})()

if(typeof module!=='undefined')module.exports=Field
function landmarkIcon(kind,size){
 const cave=kind==='cave'
 const rock='<path fill="#ce9a65" d="M1.5 20 4 11l6-7 7 2 3 6 2.5 8Z"/>'+
  '<path fill="#966449" d="m17 6-2 5 3 9h4.5L20 12Z"/>'+
  '<path fill="#364041" d="m7 20 2-7 3-2 3 3 1 6Z"/>'+
  '<path fill="#8ac363" d="m5 10 5-6 7 2-3 3-3-1-3 3Z"/><path stroke="#ffe1a8" d="m3.7 17.5 1.2-4"/>'
 const falls='<path fill="#b78356" d="M2 6h14l5 5v8H2Z"/>'+
  '<path fill="#6fc1ed" d="M1.5 3h11Q19 3 19 10v7Q15 21 8 18v-6Q8 9 5 9H1.5Z"/>'+
  '<path stroke="#fff7d9" d="M4 6h4q4 0 4 5v5m3-8q1 2 1 6"/>'+
  '<path fill="#79ded3" d="M2 20q-2-5 4-4 4-5 8 0 5-3 8 2l-2 3H5Z"/>'
 return CampIcons.svg(cave?rock:falls,size,cave?'cave':'falls')
}
function surveyMap(m,land,back,existing,requested,previous=Field.seed,additional=null,initialKind=-1,friend=null,seat=1){
 const randomSeed=()=>{
  const n=1+Math.floor(Math.random()*2147483647)
  return n===Field.seed?n%2147483647+1:n
 }
 Field.configure(existing?existing.seed:requested??randomSeed())
 const shared=friend||((existing||additional)&&typeof FriendField!=='undefined'&&(FriendField.sites?.()||FriendField.site?.()))
 const neighbors=Array.isArray(shared)?shared:shared?[shared]:[]
 const fixed=existing||additional||friend
 const T=THREE,scene=new T.Scene(),cam=new T.OrthographicCamera(-600,600,600,-600,1,5000)
 const cameraHeight=1650,cameraDepth=810
 const panel=document.createElement('div')
 panel.id='field'
 document.body.append(panel)
 document.body.classList.add('mapping')
 panel.innerHTML=`<section class="mapView">
 <div class="mapHead glass">${icon('mountain')} ${Game.maps[m][0]}　<small>1 km × 1 km</small></div>
 <div class="mapControls"><button id="inMap" aria-label="拡大">${icon('plus',21)}</button><button id="outMap" aria-label="縮小">${icon('minus',21)}</button><button id="centerMap" aria-label="全体表示">${icon('rotate',19)}</button></div>
 <div id="mapMarkers"><div id="loftZone">大岩エリア</div><span id="pondLabel">池 ・ 淡水</span><span id="riverLabel">${m===1?'海 ・ 飲用不可':'川 ・ 淡水'}</span></div>
 <div class="mapTip">タップで選択　／　ドラッグで移動</div>
 </section>
 <section class="sitePanel paper"><h2>${icon('pin',24)}${additional?'サブスポットを選ぼう':existing?Spots.name(s.spotId):'メインスポットを選ぼう'}</h2>
 ${fixed?`<small class="terrainNumber">地形番号　${Field.seed}</small>`:`<form class="terrainOptions">
  <label>地形番号<input id="fieldSeed" type="number" inputmode="numeric" min="0" max="2147483647" step="1" required value="${Field.seed}"></label>
  <button id="applySeed" type="submit" title="この番号の地形を表示" aria-label="この番号の地形を表示" data-tip="この番号の地形を表示">${icon('check',17)}</button>
  <button id="rerollMap" type="button">${icon('rotate',16)}別の地形</button></form>`}
 ${existing?'<button id="showGather">'+icon('pin',18)+' 採集スポットを選ぶ</button><section id="gatherPanel" hidden></section>':''}
 <div id="siteData"></div>
 <div id="mapFinish"><button id="mapBack">${existing?'基地へ戻る':additional?'一覧に戻る':friend?'戻る':'環境選びに戻る'}</button>
 ${existing?'<button class="go" id="manageSpots">'+icon('pin',19)+'拠点管理</button>':'<button class="go" id="landHere" disabled>'+(additional?'移動して開設':'ここに設営する')+icon('next',21)+'</button>'}</div></section>`
 const q=id=>panel.querySelector('#'+id),viewport=panel.querySelector('.mapView'),markers=q('mapMarkers')
 if(friend&&land.carry){
  const label=document.createElement('label')
  label.className='fieldCarry'
  label.innerHTML=icon('bag',22)+'<span><b>材料と発見品を引き継ぐ</b><small>設置した発見品も対象。元の基地はそのまま</small></span>'+
   '<input id="carrySupplies" type="checkbox" role="switch">'
  const input=label.querySelector('input')
  input.checked=land.carry.enabled
  input.onchange=()=>{land.carry.enabled=input.checked}
  q('mapFinish').before(label)
 }
 const camps=additional||(existing?Spots.all(s):[])
 const flags=camps.map(({id,plot,current,name})=>{
  const mark=document.createElement('div')
  mark.className='spotMarker'+(current?' here':'')
  mark.innerHTML=icon(id?'pin':'home',15)+'<b>'+name+'</b>'
  markers.append(mark)
  return {mark,site:plot.site}
 })
 function badge(el,site){
  const number=Number(site.id??0)+1
  el.dataset.friend=String(number)
  el.style.setProperty('--friend',site.color||'#176a82')
  el.title=site.name||'友だちの基地'
  el.innerHTML=icon('friends',15)+'<b>'+number+'</b>'
 }
 const friendFlags=neighbors.map(site=>{
  const mark=document.createElement('div')
  mark.className='spotMarker friendSpot'
  badge(mark,site)
  markers.prepend(mark)
  return {mark,site}
 })
 const friendDistance=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)
 const nodes=Field.nodes(m),spots=Field.spotNodes(m)
 const resourceName=k=>k<2?Field.names[k]:Game.maps[m][4][k-2]
 const art=k=>['wood','stone','berry','root','fish','meat'][k]
 let current=-1,selected=0
 const landmarks=Field.landmarks(m).filter(p=>!existing||Resources.allowed(existing,p)).map(p=>{
  const e=document.createElement('button'),cave=p.kind==='cave'
  e.dataset.landmark=p.kind
  e.className='resourceLabel'
  e.style.cssText='position:absolute;pointer-events:auto;z-index:3;background:'+(cave?'#674625':'#155c7b')
  e.innerHTML=landmarkIcon(p.kind,17)+(cave?'洞窟':'滝')
  e.title=existing?p.title+'を拡大':cave?'洞窟の中を選択':'滝の前の斜面を選択'
  e.onclick=()=>{
   if(existing){cx=p.x;cz=p.z;zoom=2.5;update()}
   else select(p.x,p.z+(cave?0:20))
  }
  markers.append(e)
  return {p,e}
 })
 // The old road on the map: a pale ribbon, with its name where it passes closest.
 const roadLabel=OldRoadView.region(scene,m,existing?s:null,existing||{x:210,z:0})
 if(roadLabel){
  const e=document.createElement('button')
  e.dataset.landmark='road';e.className='resourceLabel'
  e.style.cssText='position:absolute;pointer-events:auto;z-index:3;background:#5a5650'
  e.innerHTML=Pictos.art('oldRoad',17)+'古い道路'
  e.title='古い道路を拡大'
  e.onclick=()=>{cx=roadLabel.x;cz=roadLabel.z;zoom=2.5;update()}
  markers.append(e);landmarks.push({p:roadLabel,e})
 }
 const labels=spots.map((group,k)=>group.map((_,id)=>{
  const e=document.createElement(existing?'button':'div')
  e.dataset.ground=k;e.dataset.spot=id
  e.title=resourceName(k)+' '+('ABC'[id])
  e.setAttribute('aria-label',e.title)
  if(existing)e.onclick=()=>openGather(k,id)
  markers.append(e)
  return e
 }))
 function arrange(){
  labels.forEach((group,k)=>group.forEach((e,id)=>{
   const primary=Field.choice(chosen,k)===id
   e.hidden=current>=0&&current!==k
   e.className='groundPin '+(current>=0?'candidate':primary?'fullName':'compact')
   e.innerHTML=Pictos.art(art(k),current>=0?24:primary?18:15)+(current>=0?'<b>'+'ABC'[id]+'</b>':primary?resourceName(k):'')
   e.setAttribute('aria-pressed',current>=0&&selected===id)
  }))
 }
 // A pin can be saved. Carrying extra is a decision for this outing only.
 function loadChoices(preview,op,selected){
  const track=Roads.track(preview,op,selected)
  const hint=track?icon('paw',15)+(track.pace>1?'獣道　＋18%':'獣道　'+track.visits+'/2'):''
  const ways=[['いつも通り','bag'],['多めに運ぶ','heart'],['ロープで結束','plantRope']]
  const rows=ways.map(([label,art],index)=>{
   const n=index+1,plan=Game.carry(preview,op,n)
   const missing=plan?.rope&&!(preview.plantRope>=1)
   const qty=Game.harvest(preview,op,n)[op]
   const risk=Game.injuryRisk(preview,op,n)
   const info=missing?'ロープが必要':n===3?'ロープ −1':risk?'ケガ '+risk+'%':''
   return '<button type="button" data-load="'+n+'" aria-pressed="'+(selected===n)+'" '+(missing?'disabled':'')+'>'+
    '<span>'+Pictos.art(art,16)+label+'</span><b>'+Pictos.art(op,15)+'＋'+qty+
    (info?'<small class="'+(risk&&n===2?'risk':'')+'">'+info+'</small>':'')+'</b></button>'
  })
  return '<div class="haul"><div><b>今回の荷物</b><span title="同じ場所に2回通うと移動が速くなります">'+hint+'</span></div>'+
   '<div role="group" aria-label="今回の荷物">'+rows.join('')+'</div></div>'
 }
 function openGather(k,id=Field.choice(existing,k),load=1){
  current=k;selected=id
  panel.classList.add('gathering')
  q('siteData').hidden=q('mapFinish').hidden=q('showGather').hidden=true
  const box=q('gatherPanel'),options=Field.options(m,existing,k)
  const {boat}=options[id],need=boat&&!s.bag.includes(9)
  const [op,i]=k<2?[k?'stone':'wood',load]:['get',k-2]
  const reason=need?'要ボート':Skills.raining(s)?Skills.stopWord(s):k>=2&&Game.tooDark(s)?'夜間はランタンが必要':k===4&&Game.hazard(s).river?'増水中':k===4&&!s.worms?'ミミズが必要':''
  const action=['伐採する','石を拾う','採集する','採集する','釣りをする','狩りをする'][k]
  const preview={...s,site:structuredClone(existing)}
  Field.choose(m,preview.site,k,id)
  const reward=k===4?Pictos.amount('worm','×'+(s.worms||0),!s.worms)+icon('next',15)+Pictos.amount('fish','1〜3'):k<2?Pictos.amount(art(k),'+'+Game.harvest(preview,op,i)[op]):Object.entries(Game.sources(preview)[i]).map(([food,n])=>Pictos.amount(Pictos.foods[food],'+'+n)).join('')
  box.hidden=false
  box.innerHTML=`<div class="groundTop"><b>採集スポット</b><button id="closeGather">${icon('x',16)} 地図</button></div>
   <div id="resourceTabs">${spots.map((_,j)=>'<button data-kind="'+j+'" aria-label="'+resourceName(j)+'" title="'+resourceName(j)+'" aria-pressed="'+(j===k)+'">'+Pictos.art(art(j),26)+'</button>').join('')}</div>
   <div class="groundTop"><b>${resourceName(k)}</b><span>${reward}</span></div>
   <div id="groundChoices">${options.sort((a,b)=>a.distance-b.distance).map(p=>{
    const tag=p.boat?(s.bag.includes(9)?'渡し船':'要ボート'):p.distance<=180?'近い':p.distance>450?'遠出':'徒歩'
    return '<button data-choice="'+p.id+'" aria-pressed="'+(id===p.id)+'"><b>'+'ABC'[p.id]+'</b><strong>'+p.distance+' m</strong><small>'+tag+'</small><i>'+(p.id===Field.choice(existing,k)?icon('check',16):'')+'</i></button>'
   }).join('')}</div>
   ${k<2?loadChoices(preview,op,load):'<small class="gatherInfo">'+(k===4?'1投1匹 ・ 成功かエサ切れまで自動':icon('check',14)+' 現在の行き先　距離は基地からの直線')+'</small>'}
   <div id="groundEstimate">${actionImpact(Game.estimate(preview,op,i),true)}</div>
   <div class="groundActions"><button id="setGround">行き先に設定</button><button class="go" id="goGround" ${reason?'disabled':''}>${reason||action}${!reason&&k<2&&load===3?Pictos.amount('plantRope','−1'):''}</button></div>
   <button id="cancelGather">基地へ戻る</button>`
  box.querySelectorAll('[data-kind]').forEach(e=>e.onclick=()=>openGather(+e.dataset.kind))
  box.querySelectorAll('[data-choice]').forEach(e=>e.onclick=()=>openGather(k,+e.dataset.choice))
  box.querySelectorAll('[data-load]').forEach(e=>e.onclick=()=>openGather(k,id,+e.dataset.load))
  q('closeGather').onclick=()=>{
   current=-1;panel.classList.remove('gathering')
   box.hidden=true
   q('siteData').hidden=q('mapFinish').hidden=q('showGather').hidden=false
   readout()
  }
  q('cancelGather').onclick=()=>{leave();back()}
  function choose(go){
   Field.choose(m,existing,k,id)
   leave();back();save()
   if(go&&perform(op,i))return
   hud();notice(resourceName(k)+' '+('ABC'[id])+' に設定　'+existing.dist[k]+'m')
  }
  q('setGround').onclick=()=>choose(false)
  q('goGround').onclick=()=>choose(true)
  arrange();update()
 }
 const seasonal=Game.inSeason(existing||additional?s:{map:m,turn:0}).map(id=>{
  const e=document.createElement('div')
  e.className='resourceLabel seasonPin';e.innerHTML=Pictos.art(Pictos.foods[id],23)
  e.title=Game.foods[id]+' ・ '+Field.habitatNames[id]
  markers.append(e);return {id,e}
 })
 const pin=document.createElement('div')
 pin.id='mapPin';pin.innerHTML=icon('home',20);markers.append(pin)
 let zoom=1,cx=0,cz=0,chosen=existing||null,drag=null,dirty=true,checking=false
 let seed=(145+m)^Field.seed
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const ground=new T.PlaneGeometry(2400,2400,400,400)
 ground.rotateX(-Math.PI/2)
 const points=ground.attributes.position,colors=[]
 for(let i=0;i<points.count;i++){
  let x=points.getX(i),z=points.getZ(i),h=Field.height(m,x,z),d=Field.shore(m,x,z)
  points.setY(i,h)
  const color=new T.Color(m===3?(d<0?'#4a575a':d<33?'#90944c':h>7?'#56864f':'#6d9c57'):d<(m===1?68:15)?'#edce8d':m===2?'#c3d9e3':h>62?'#9b9d83':h>39?'#97a44d':'#80ac52')
  color.multiplyScalar(.96+.065*rand()+.048*Math.sin(x*.038)*Math.cos(z*.052))
  colors.push(color.r,color.g,color.b)
 }
 ground.setAttribute('color',new T.Float32BufferAttribute(colors,3));ground.computeVertexNormals()
 const terrain=new T.Mesh(ground,new T.MeshLambertMaterial({vertexColors:true}));scene.add(terrain)
 const water=new T.Mesh(new T.PlaneGeometry(2400,2400),new T.MeshBasicMaterial({color:m===3?'#474b48':m===1?'#318fa5':'#3595a7'}))
 water.rotation.x=-Math.PI/2;water.position.y=.2;scene.add(water)
 const sun=new T.DirectionalLight(0xffedc5,2.1);sun.position.set(-470,550,330)
 scene.add(new T.HemisphereLight(0xf8fcff,0x809694,1.65),sun)
 scene.background=new T.Color(0x779d81)
 const clusters=[],rocks=[]
 for(let i=0;i<14500;i++){
  const x=(rand()-.5)*1840,z=(rand()-.5)*1840,d=Field.shore(m,x,z),h=Field.height(m,x,z)
  if(d<12)continue
  let tree=spots[0].some(([a,b],j)=>Math.hypot(x-a,z-b)<(j?79:166))||Field.canopyAt(m,x,z)+rand()>.86
  if(spots[1].some(([a,b])=>Math.hypot(x-a,z-b)<58)||h>44&&rand()>.3)rocks.push([x,h,z,rand()*13+8])
  else if(tree&&d>(m===1?57:16))clusters.push([x,h,z,rand()*18+13])
 }
 function scatter(data,geo,color,y,scale){
  const mesh=new T.InstancedMesh(geo,new T.MeshLambertMaterial(),data.length),obj=new T.Object3D()
  data.forEach(([x,h,z,r],i)=>{
   obj.position.set(x,h+r*y,z);obj.scale.set(r*scale[0],r*scale[1],r*scale[2])
   obj.rotation.y=rand()*6.28;obj.updateMatrix();mesh.setMatrixAt(i,obj.matrix)
   mesh.setColorAt(i,new T.Color(color).multiplyScalar(.66+rand()*.64))
  })
  scene.add(mesh)
 }
 scatter(clusters,new T.ConeGeometry(.5,1,7),m===2?'#749b9b':'#326d40',.33,[.89,1,.89])
 scatter(clusters,new T.ConeGeometry(.5,1,7),m===2?'#e0eff6':'#428449',.68,[.68,.88,.68])
 scatter(rocks,new T.DodecahedronGeometry(.5),m===2?'#bccad1':'#9b9785',.04,[1.52,1,1.25])
 const perimeter=[]
 for(let j=0;j<4;j++)for(let i=-500;i<=500;i+=5){
  let x=[i,500,-i,-500][j],z=[-500,i,500,-i][j]
  perimeter.push(new T.Vector3(x,Math.max(0,Field.height(m,x,z))+3,z))
 }
 scene.add(new T.Line(new T.BufferGeometry().setFromPoints(perimeter),new T.LineBasicMaterial({color:'#fff7c8'})))
 const ring=new T.Mesh(new T.RingGeometry(25,30,48),new T.MeshBasicMaterial({color:'#ffcc36',side:T.DoubleSide,depthTest:false}))
 ring.rotation.x=-Math.PI/2;ring.renderOrder=4;scene.add(ring)
 function plotAt(x,z){
  const site=Field.survey(m,x,z)
  if(Math.max(Math.abs(site.x),Math.abs(site.z))>500-Layout.radius)site.err='敷地が地図に収まるよう内側を選んでください'
  if(neighbors.some(other=>friendDistance(site,other)<30))site.err='友だちの基地から30m以上離してください'
  if(!site.err)site.err=additional?Spots.error(s,site,true):Field.campError(m,site)
  return site
 }
 function focusAt(x,z){
  cx=x
  cz=z-Field.height(m,x,z)*cameraDepth/cameraHeight
  zoom=5
 }
 // Start on the host's bank, with room for every camp already on the map.
 function suggestNeighbor(host){
  const west=host.x<Field.channel(m,host.z)
  for(const r of [32,26,39,55,80,120])for(let i=0;i<16;i++){
   const a=(seat-1)*2*Math.PI/3+i*7*Math.PI/8
   const site=plotAt(host.x+r*Math.cos(a),host.z+r*Math.sin(a))
   if(site.err||site.west!==west)continue
   chosen=Field.closestSpots(m,site)
   focusAt((host.x+site.x)/2,(host.z+site.z)/2)
   return
  }
 }
 function friendDistances(p){
  const row=document.createElement('div')
  row.className='friendDistance'
  for(const site of neighbors){
   const button=document.createElement('button'),tag=document.createElement('span')
   badge(tag,site)
   const meters=Math.round(friendDistance(p,site))+' m'
   button.append(tag,meters)
   if(m!==1&&p.west!==(site.x<Field.channel(m,site.z))){
    const boat=document.createElement('small')
    boat.textContent='要ボート'
    button.append(boat)
   }
   button.setAttribute('aria-label',tag.title+' '+meters+' '+(button.querySelector('small')?.textContent||''))
   button.onclick=()=>{focusAt(site.x,site.z);update()}
   row.append(button)
  }
  q('siteData').querySelector('.siteTitle').after(row)
 }
 function select(x,z){
  if(checking)return
  chosen=Field.closestSpots(m,plotAt(x,z))
  q('siteData').scrollTop=0
  readout()
 }
 function readout(){
  arrange()
  const p=chosen
  if(!existing)q('landHere').disabled=!p||!!p.err
  ring.visible=!!p;pin.hidden=!p
  if(p){
   ring.position.set(p.x,Math.max(.2,Field.height(m,p.x,p.z))+1,p.z)
   ring.material.color.set(p.err?'#ff6653':'#ffe05b');pin.classList.toggle('unsafe',!!p.err)
  }
  const effect=p?.cave?'岩の天井の下にテントを張れます。入口は地図の下側です。':
   p?.falls?'滝から約20m離れた場所です。滝を眺めながらキャンプできます。':''
  q('siteData').innerHTML=!p?`<div class="mapIntro">${icon('pin',40)}<h3>地図で好きな場所を選択</h3><p>「洞窟」を押すと洞窟の中に、「滝」を押すと滝を望む斜面に設営できます。</p><p>採取場所の近くなら移動の負担が減ります。高台は風が強く、川沿いでは増水に注意。</p><p>石材の近くや高台には、ロフトに使える大岩があります。</p></div>`:`
  <div class="siteTitle"><b>${p.title}</b><small>標高 ${p.h}m ・ 水辺まで約${Math.max(0,p.d)}m</small></div>
  <p class="effect ${p.err?'missing':''}">${p.err||effect||['水辺は涼しい一方、雨や川の増水で濡れやすい。','標高が高く、寒さと強風に注意。','木々が日差しと風を遮る。','遮るものが少ない平地。'][p.kind]}</p>
  <div class="relief">${p.cave?'洞窟内の平らな敷地':p.loft?'大岩あり ・ 岩上にロフトを設置可能':'斜面に合わせて支柱を自動設置'}<br>敷地の高低差 約${Math.round(p.rise*Layout.size)/10}m</div><div class="waterDist">${m===1?'':('川 '+p.water[0]+'m　')}池 ${p.water[1]}m</div><div class="local">気温 ${Game.sign(p.temp)}℃　風速 ${Game.sign(p.wind)}m/s</div>
  <div class="distances">${p.dist.map((d,i)=>'<div><span>'+(i===2||i===3?Game.maps[m][4][i-2]:Field.names[i])+'</span><b>'+d+'m</b><small class="'+(d<=180?'near':d>450?'far':'')+'">'+(Field.crosses(m,p,i)?'要ボート':d<=180?'近い':d>450?'遠い':'普通')+'</small></div>').join('')}</div>
  ${additional?'<p class="spotDistance">'+Spots.name(s.spotId)+'から約'+Spots.distance(s,p)+'m</p>'+actionEstimate(s,'relocate',Spots.distance(s,p),true):''}
  <p class="distanceNote">移動時間は往復の道のりで変わります。食材は近くで採っても同じ量です。</p>`
  if(p&&neighbors.length)friendDistances(p)
  if(!p&&!existing&&!additional){
   const site=FirstCamp.suggest(m)
   if(site){
    const hint=document.createElement('button')
    hint.id='easySite';hint.innerHTML=icon('pin',19)+' 初心者向けの場所を見る'
    hint.onclick=()=>{cx=cz=0;zoom=1;select(site.x,site.z)}
    q('siteData').querySelector('h3').after(hint)
   }
  }
  update()
 }
 const canvas=document.getElementById('scene')
 let units=1,ready=false,resized=false
 function update(){
  // During rotation WKWebView can lay out the map and its backing canvas
  // on different frames. Project and pick relative to that same canvas.
  const r=viewport.getBoundingClientRect(),screen=canvas.getBoundingClientRect()
  const {width:w,height:h}=screen,left=r.left-screen.left,top=r.top-screen.top
  resized=false
  ready=w>=2&&h>=2&&r.width>=2&&r.height>=2
  if(!ready)return
  panel.classList.toggle('wideRegion',zoom<1.6)
  units=1120/(Math.min(r.width,r.height)*zoom)
  cam.left=-(left+r.width/2)*units;cam.right=cam.left+w*units
  cam.top=(top+r.height/2)*units;cam.bottom=cam.top-h*units
  cam.position.set(cx,cameraHeight,cz+cameraDepth);cam.lookAt(cx,0,cz);cam.updateProjectionMatrix();cam.updateMatrixWorld()
  const place=(el,x,z)=>{
   const v=new T.Vector3(x,Math.max(0,Field.height(m,x,z))+2,z).project(cam)
   const px=(v.x+1)*w/2-left,py=(1-v.y)*h/2-top
   el.style.left=px+'px';el.style.top=py+'px'
   return {px,py}
  }
  for(const {id,e} of seasonal){
   const p=Field.patch(m,id,chosen)
   if(p)place(e,p.x,p.z)
  }
  // At region scale adjacent camps are just a few pixels apart. Keep each
  // dot fixed and stagger its numbered badge above or below the site.
  const occupied=[]
  if(chosen){
   const {px,py}=place(pin,chosen.x,chosen.z)
   occupied.push({px,py:py-24,width:50,height:52})
  }
  for(const {mark,site} of flags){
   const {px,py}=place(mark,site.x,site.z)
   if(current<0)occupied.push({px,py:py+20,width:130,height:30})
  }
  for(const {mark,site} of friendFlags){
   const {px,py}=place(mark,site.x,site.z)
   const shift=[19,-19,47,-47,75,-75,103,-103,131,-131].find(d=>
    py+d>=12&&py+d<=r.height-12&&!occupied.some(a=>
     Math.abs(px-a.px)<a.width/2+24&&Math.abs(py+d-a.py)<a.height/2+14))??19
   mark.style.setProperty('--leader',Math.abs(shift)-12+'px')
   mark.classList.toggle('above',shift<0)
   occupied.push({px,py:py+shift,width:44,height:24})
  }
  for(const {p,e} of landmarks){
   place(e,p.x,p.z)
   const selected=chosen&&Math.hypot(chosen.x-p.x,chosen.z-p.z)<24
   e.style.transform=selected?'translate(-50%,8px)':'translate(-50%,-50%)'
  }
  const riverZ=Field.seed&&nodes[4][1]>200?-314:314
  place(q('pondLabel'),...Field.pond(m));place(q('riverLabel'),Field.channel(m,riverZ)-(m===1?66:0),riverZ);spots.forEach((group,k)=>group.forEach(([x,z],j)=>place(labels[k][j],x,z)));place(q('loftZone'),...nodes[1]);q('loftZone').style.width=360/units+'px';q('loftZone').style.height=322/units+'px'
  if(current>=0){
   const [x,z]=spots[current][selected]
   ring.position.set(x,Math.max(.2,Field.height(m,x,z))+1,z)
  }
  dirty=true
 }
 const ray=new T.Raycaster()
 // Two fingers pinch to zoom and slide the map together; no tap afterwards.
 const fingers=TwoFinger.create()
 viewport.onpointerdown=e=>{
  if(!ready||e.target.closest('button'))return
  fingers.down(e);viewport.setPointerCapture(e.pointerId)
  if(fingers.count>1){drag=null;return}
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,cx,cz,moved:false}
 }
 viewport.onpointermove=e=>{
  const g=ready&&fingers.move(e)
  if(fingers.count>1){if(g){zoom=Math.min(5,Math.max(1,zoom*g.scale));cx=Math.max(-500,Math.min(500,cx-g.dx*units));cz=Math.max(-500,Math.min(500,cz-g.dy*units*1.114));update()}return}
  if(!ready||drag?.id!==e.pointerId)return
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y
  if(Math.hypot(dx,dy)>5)drag.moved=true
  if(drag.moved){
   cx=Math.max(-500,Math.min(500,drag.cx-dx*units));cz=Math.max(-500,Math.min(500,drag.cz-dy*units*1.114));update()
  }
 }
 viewport.onpointerup=e=>{
  const multi=fingers.busy();fingers.up(e)
  if(fingers.count===1){const p=fingers.first();drag={id:fingers.firstId(),x:p[0],y:p[1],cx,cz,moved:true};return}
  if(drag?.id!==e.pointerId)return
  const tap=ready&&!drag.moved&&!existing&&!multi
  drag=null
  if(tap){
   const r=canvas.getBoundingClientRect()
   if(!r.width||!r.height)return
   ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},cam)
   const hit=ray.intersectObjects([terrain,water],false)[0]
   if(hit)select(hit.point.x,hit.point.z)
  }
 }
 viewport.onpointercancel=viewport.onlostpointercapture=e=>{fingers.up(e);if(drag?.id===e.pointerId)drag=null}
 function scale(amount){zoom=Math.min(5,Math.max(1,zoom*amount));update()}
 viewport.onwheel=e=>{e.preventDefault();scale(e.deltaY<0?1.23:1/1.23)}
 q('inMap').onclick=()=>scale(1.4);q('outMap').onclick=()=>scale(1/1.4)
 q('centerMap').onclick=()=>{cx=cz=0;zoom=1;update()}
 function resize(){drag=null;resized=true}
 const observer=new ResizeObserver(resize)
 observer.observe(viewport);observer.observe(canvas)
 window.addEventListener('yaeiviewport',resize)
 function leave(){
  world.region(null);observer.disconnect()
  window.removeEventListener('yaeiviewport',resize)
  panel.remove();document.body.classList.remove('mapping')
  scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose();if(o.isInstancedMesh)o.dispose()})
 }
 q('mapBack').onclick=()=>{leave();if(!existing)Field.configure(previous);back()}
 if(existing)q('manageSpots').onclick=()=>{leave();back();Spots.open()}
 if(!existing){
  const redraw=value=>{
   if(value===Field.seed)return
   leave();surveyMap(m,land,back,null,value,previous)
  }
  if(!fixed){
   q('fieldSeed').form.onsubmit=e=>{e.preventDefault();redraw(q('fieldSeed').valueAsNumber)}
   q('rerollMap').onclick=()=>redraw(randomSeed())
  }
  q('landHere').onclick=async()=>{
   if(!chosen||chosen.err||checking)return
   if(land.validate){
    checking=q('landHere').disabled=q('mapBack').disabled=true
    let result
    try{result=await land.validate(chosen)}
    catch{
     checking=q('landHere').disabled=q('mapBack').disabled=false
     notice('招待を確認できませんでした。もう一度お試しください。')
     return
    }
    if(result.error){
     leave()
     surveyMap(m,land,back,null,requested,previous,null,-1,result.sites,seat)
     notice(result.error)
     return
    }
   }
   leave();land(chosen)
  }
 }
 if(friend&&neighbors.length)suggestNeighbor(neighbors[0])
 if(existing)q('showGather').onclick=()=>openGather(0)
 if(existing&&initialKind>=0)openGather(initialKind)
 else readout()
 world.region((renderer,redraw)=>{
  // Resizing the WebGL drawing buffer clears the old frame even when
  // neither CSS box changed (for example after a quality change).
  if(redraw||resized)update()
  if(dirty&&ready){renderer.render(scene,cam);dirty=false}
 })
}
