// The streamed shrub and the sprig carried away from it use the same fruit.
// Draw into the world's batch without disturbing its random terrain stream.
function WildFruitPlant(w,fruit,inHand=false){
 const {shape,leaf,color,shade,index,map,id}=fruit,{cos,sin,PI}=Math
 const point=([x,y,z],a,r,h=0)=>[x+r*cos(a),y+h,z+r*sin(a)]
 const stem=(p,q,r=.005,c='#705329')=>w.rod(p,q,r,c,r*.62,5)
 const cold=map===2,tropical=map===1||map===3
 const palm=['forage-nut-acai','forage-nut-tucuma','forage-nut-bacaba'].includes(id)
 const vine=['forage-nut-akebia','forage-nut-sarunashi','forage-nut-guarana'].includes(id)
 const height=(cold?.43:tropical?.92:.76)+.056*sin(index*2.03)
 function blade(p,a,len,lift,width=1){
  const mid=point(p,a,len*.47,lift*.62+len*.13)
  const tip=point(p,a,len,lift)
  const breadth=len*width*(shape==='oval'?.22:shape==='drupe'?.43:.29+.053*cos(index))
  const rib=point(mid,a,0,len*.075)
  for(const side of [-1,1]){
   const edge=(f,r)=>point(point(mid,a,f*len,f*lift),a+PI/2,side*r*breadth,side*len*.066)
   const b=edge(-.21,.76),c=edge(.02,1),d=edge(.28,.56)
   w.quad(p,b,c,rib,leaf,side===1?1.15:.81)
   w.quad(rib,c,d,tip,leaf,side===1?1.31:.94)
   w.tri(p,rib,point(rib,a+PI/2,len*.021*side),leaf,1.6)
  }
 }
 // A rim of brighter facets catches sunlight. Vary the profile independently
 // from the colour so a hanging drupe, seed husk and berry read differently.
 function bead(p,r,h,c,fine=false){
  const n=fine?6:9,top=point(p,0,0,h),foot=point(p,0,0,-h)
  const ring=(j,v)=>point(p,j*2*PI/n,r*Math.sqrt(1-v*v)*(shape==='nut'?1+.18*v:1),h*v)
  for(let j=0;j<n;j++){
   const a=ring(j,.74),b=ring(j+1,.74),d=ring(j,-.62),e=ring(j+1,-.62)
   const m=ring(j,.1),v=ring(j+1,.1)
   w.tri(top,b,a,c,1.35)
   w.quad(a,b,v,m,c,j===1?1.58:1.06)
   w.quad(m,v,e,d,c,.89+.071*cos(j*2))
   w.tri(d,e,foot,c,.68)
  }
 }
 function bunch(p,a){
  if(shape==='cluster'){
   const end=point(p,a,.025,-.106)
   stem(p,end,.005,leaf)
   for(let j=0;j<7;j++){
    const q=point(p,a+j*2.4,.049-j*.004,-.044-.015*j)
    stem(point(p,a,.003*j,-.012*j),q,.0037,leaf)
    bead(q,.028,.03,j%3?color:shade,true)
    if(id==='forage-nut-guarana'&&j%3===0){
     bead(point(q,a,.018,0),.023,.022,'#faf5df',true)
     bead(point(q,a,.031,0),.018,.018,'#301a17',true)
    }
   }
  }else if(shape==='drupe'){
   const q=point(p,a,.013,-.069)
   bead(q,.045,.059,shade)
   for(let j=0;j<13;j++){
    const y=(j-6)/6
    bead(point(q,a+2.4*j,.042-.024*y*y,y*.046),.024,.023,j%5?color:shade,true)
   }
   for(let j=0;j<4;j++)blade(p,a+j*PI/2,.05,-.04)
  }else if(shape==='nut'){
   const q=point(p,a,.018,-.076)
   stem(p,q,.008)
   bead(q,.049,.071,color)
   if(id==='forage-nut-beech'){
    for(let j=0;j<4;j++){
     const b=a+j*PI/2
     w.quad(p,point(q,b-.63,.045,.041),point(q,b,.075,-.03),point(q,b+.63,.045,.041),shade,j%2?1.4:1)
    }
   }else{
    w.rod(point(q,0,0,.016),point(q,0,0,.055),.052,shade,.034,9)
    w.rod(point(q,0,0,.015),point(q,0,0,.025),.054,'#926437',.053,9)
   }
  }else{
   const oval=shape==='oval',radius=oval?.053:.041
   for(let j=0;j<(oval?1:2);j++){
    const q=point(p,a+j*PI,oval?.015:.049,j?-.095:-.067)
    stem(p,q,.004,leaf)
    bead(q,radius,oval?.068+.021*cos(index*1.5):radius,j?shade:color)
    if(id==='forage-nut-akebia')bead(point(q,a,.044,0),.017,.06,'#f3e5ce',true)
    if(!oval)bead(point(q,0,0,-.038),.013,.006,'#55332a',true)
   }
  }
 }
 if(inHand){
  const p=[0,.082,0]
  stem([.018,.123,0],p,.007,leaf)
  blade(p,.54,.093,.019);blade(p,3.6,.077,-.012)
  bunch(p,.37)
  return
 }
 if(palm||vine){
  // A low fruiting branch of a palm or a climber wrapped around a sapling.
  let prev=[0,-.048,0]
  for(let i=0;i<9;i++){
   const a=i*2.4+index*.74
   const tip=point([0,0,0],a,vine?.066:.01,(i+1)*height/9)
   stem(prev,tip,vine?.017:.032,vine?'#547331':'#795237')
   if(vine){
    for(let j=-1;j<=1;j++)blade(tip,a+j*.94,.235,.09)
   }else{
    const bend=point([0,height,0],a,.23,.096)
    const end=point(bend,a,.28,-.155)
    stem([0,height,0],bend,.012,leaf);stem(bend,end,.008,leaf)
    for(let j=0;j<6;j++){
     const p=j<3?point(bend,a,(j-3)*.067,(j-3)*.026):point(bend,a,(j-3)*.089,-(j-3)*.049)
     for(const side of [-1,1])blade(p,a+side*1.01,.16,-.095,.41)
    }
   }
   if(i>1&&(!vine?i>3:i%2===0)){
    const q=point(tip,a,.19,.028)
    stem(tip,q,.008,leaf);bunch(q,a)
   }
   prev=tip
  }
  return
 }
 const branches=shape==='drupe'?5:shape==='cluster'?6:8
 for(let i=0;i<branches;i++){
  const a=i*2.4+index*.74,reach=(cold?.27:.4)*(.75+.27*sin(i*3.7+index))
  const q=point([0,-.04,0],a,reach*.28,height*(.31+.12*cos(i*2)))
  const tip=point([0,0,0],a,reach,height*(.85+.18*cos(1.86*i)))
  stem([0,-.043,0],q,.018)
  stem(q,tip,.011)
  for(let j=0;j<8;j++){
   const p=q.map((v,k)=>v+(tip[k]-v)*(.08+.125*j))
   blade(p,a+j*2.4,(cold?.118:tropical?.211:.162)*(.83+.21*sin(i+j)),.027+.053*cos(i+j))
  }
  const spray=point(tip,a,.077,.02)
  stem(tip,spray,.007)
  blade(tip,a-.76,cold?.08:.149,.072)
  bunch(spray,a)
 }
}

// The local campsite blends into the same coordinate system as the 1 km survey.
function Outdoors(w){
 const T=THREE,{sin,cos,abs,min,max,hypot,floor,round,PI}=Math,V=(...a)=>new T.Vector3(...a)
 const {cam,canvas,scene,actor,box,quad,rod,blob,tri,stoneMesh,flush,rand,renderer}=w
 const tiles=new Map(),props=new Map(),structures=new Map(),ray=new T.Raycaster(),keys=new Set()
 const ghost=new T.Mesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({color:0x80ffc1,opacity:.48,transparent:true,depthWrite:false}))
 const edges=new T.LineSegments(new T.EdgesGeometry(ghost.geometry),new T.LineBasicMaterial({color:0xfff8ab}))
 ghost.add(edges);ghost.visible=false;scene.add(ghost)
 const position=V(),cursor=new T.Vector2()
 let leaveVisit=null,compass,together,walked=false
 let active=false,state,ui,last=0,yaw=.29,tilt=.405,distance=5.7,first=false,vy=0,stride=0,face=0,walking=0
 let drag,tool='hand',turn=0,stone=0,aim=null,near=null,stick=[0,0],stickID,events,zone='',lastLook=0
 const landParts=['ground','far','woods','trees','grass','water']
 const tools=['hand','timber','floor','post','beam','bamboo','stone','soil','dig','erase']
 const names=['採集','角材','床板','柱','梁','編み壁','自然石','盛土','掘る','撤去']
 const labels={wood:'木材',stone:'自然石',bamboo:'枝・つる',fish:'釣り',fetch:'水くみ'}
 const controls={timber:[.5,.5,.5,20],floor:[1,.125,1,5],post:[.25,2,.25,20],beam:[2,.25,.25,20],bamboo:[1.5,1.5,.125,0],soil:[.5,.25,.5,0]}
 const clamp=(x,a,b)=>max(a,min(b,x))
 const waterY=()=>Resources.waterY(state)
 const region=(x,z)=>[(state.site?.x||0)+x,(state.site?.z||0)+z]
 const surface=(x,z)=>Resources.surface(state,x,z)
 const terrace=typeof TerraceMesh==='function'?TerraceMesh(w):null
 const graded=(x,z,margin)=>state.site.terrace&&Layout.onTerrace(state.site,x,z,margin)
 const {tag}=Resources
 const earth=(x,z)=>Resources.earth(state,x,z)
 const ground=(x,z)=>Layout.onRock(state.site,x,z)?2.15+state.site.rise/2:earth(x,z)
 function discard(id){
  const g=w.geo[id];if(g){g.removeFromParent();g.geometry.dispose();delete w.geo[id]}
 }
 // One source for both streamed plant meshes and compass destinations.
 const plantAt=(plant,cx,cz)=>Resources.plantAt(state,plant,cx,cz)
 const riverbank=Riverbank.renderer(w)
 // Bedrock is independent of the harvest slots. Jitter one candidate per
 // survey cell so it cannot form rows or double up along streamed tile edges.
 function scatterRocks(x0,z0){
  const rocks=[],{x:ox,z:oz}=state.site,cell=7
  for(let i=floor((x0+ox)/cell);i*cell<x0+ox+20;i++)for(let j=floor((z0+oz)/cell);j*cell<z0+oz+20;j++){
   let n=Resources.seed(state,i,j)^0x39af2e51
   const random=()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}
   const X=cell*i+1.6+3.8*random(),Z=cell*j+1.6+3.8*random(),x=X-ox,z=Z-oz
   if(x<x0||x>=x0+20||z<z0||z>=z0+20)continue
   const roll=random(),h=roll<.36?.1+.17*random():roll<.73?.36+.55*random():roll<.93?1.21+.76*random():2.35+1.21*random()
   const r=min(2.05,.13+h*(.59+.22*random()))
   if(max(abs(x),abs(z))<Layout.radius+1.3+r||max(abs(X),abs(Z))>499-r||graded(x,z,r+.18))continue
   if(Field.shore(state.map,X,Z)<1.48*r+1.5||state.site.falls&&abs(x)<6+r&&z<=0&&z>-25)continue
   const y=earth(x,z)
   const reserved=(u,v)=>{
    if(Resources.rock(state,u,v)||w.onRoad(u,v)||state.dug?.[tag(u,v)])return true
    const height=earth(u,v)
    return height<=waterY()+.13||abs(height-y)>.51*h
   }
   if(reserved(x,z)||rim(x,z,r,reserved))continue
   rocks.push({x,y,z,r,h,variant:floor(3*random()),angle:random()*PI*2,depth:.72+.26*random()})
  }
  return rocks
 }
 function rim(x,z,r,test){
  for(let i=0;i<8;i++)if(test(x+r*cos(i*PI/4),z+r*sin(i*PI/4)))return true
  return false
 }
 function spawnTile(cx,cz){
  const id='trail'+cx+':'+cz,children=[]
  const x0=cx*20,z0=cz*20,snow=state.map===2,coast=state.map===1
  w.seed(Resources.seed(state,cx,cz))
  const r=(a,b)=>a+rand()*(b-a)
  // Mesh the ground more finely around the player, keeping excavated cells aligned.
  const dug=state.dug||{},pad=state.site.terrace
  const detailed=active||max(abs(x0+10),abs(z0+10))<=10||Object.keys(dug).some(key=>{
   const [x,z]=key.split(',').map(Number)
   return floor(x/40)===cx&&floor(z/40)===cz
  })
  const step=detailed?.5:1,n=20/step
  const sample=[]
  for(let a=0;a<=n;a++){
   sample[a]=[]
   for(let b=0;b<=n;b++)sample[a].push(surface(x0+a*step,z0+b*step))
  }
  for(let a=0;a<n;a++)for(let b=0;b<n;b++){
   let x=x0+a*step,z=z0+b*step,depth=detailed&&dug[tag(x,z)]||0
   if(depth&&graded(x+step/2,z+step/2))depth=0
   // Keep the whole sand cell level, including the shared edge where the
   // underlying terrain drops away to make space for the first tread.
   const sand=pad&&abs(x+step/2-(pad.x||0))<pad.w&&abs(z+step/2-(pad.z||0))<pad.d
   const corners=[[0,0],[0,1],[1,1],[1,0]].map(([i,j])=>[x+i*step,sand?Layout.padHeight(state.site)-.04:sample[a+i][b+j]-.25*depth,z+j*step])
   if(sand){quad(...corners,'#dfba84',r(.977,1.023));continue}
   const c=depth?'#8f6540':snow?'#deecfa':state.map===3?(corners[0][1]-waterY()<1.5?'#946a4f':sin(x*.23)+cos(z*.32)>1?'#826c42':'#597636'):coast&&corners[0][1]-waterY()<5?'#dfc182':hypot(x,z)<3.6||sin(x*.41)+cos(z*.36)>1.81?'#bfa06d':'#7c9844'
   quad(...corners,c,r(.939,1.051))
   if(depth){
    for(let k=0;k<4;k++){
     const other=[[x-.5,z],[x,z+.5],[x+.5,z],[x,z-.5]][k]
     const difference=depth-(dug[tag(...other)]||0)
     if(difference>0){
      const p=corners[k],q=corners[(k+1)%4],top=v=>[v[0],v[1]+difference*.25,v[2]]
      quad(p,q,top(q),top(p),'#795038')
     }
    }
   }
  }
  const sea=waterY()
  const tint=state.map===3?(Game.hazard(state).river?'#514039':'#394443'):state.map===2?'#77a2b4':Game.hazard(state).river&&Field.waterInfo(state.map,...region(x0+10,z0+10))[0]<20?'#907352':'#3faabc'
  // Store the depth at the water's vertices so a shallow bank reveals
  // gravel through the ripples, while the deeper channel reflects the sky.
  const depths=[]
  for(let a=0;a<n;a++)for(let b=0;b<n;b++){
   const d0=sea-sample[a][b],d1=sea-sample[a][b+1],d2=sea-sample[a+1][b+1],d3=sea-sample[a+1][b]
   if(max(d0,d1,d2,d3)<-.01)continue
   const x=x0+a*step,z=z0+b*step
   quad([x,sea,z],[x,sea,z+step],[x+step,sea,z+step],[x+step,sea,z],tint)
   depths.push(d0,d1,d2,d0,d2,d3)
  }
  const soil=flush(id,undefined,false)
  const surf=soil.geometry.attributes.surfaceKind
  for(let i=0;i<depths.length;i++)surf.array[surf.count-depths.length+i]=-1-max(0,depths[i])
  children.push(soil)
  const {stations,beds,grass}=Resources.tile(state,cx,cz,true)
  const covered=Layout.clearanceMask(state.layout)
  let blades=0
  const lawn=[]
  const trimmed=Mowing.patch(state)
  for(const {x,y,z,h,f} of grass){
   if(covered(x,z)||graded(x,z,.24)||trimmed&&Mowing.inside(trimmed,x,z))continue
   const color=snow?'#a6b7b2':f<.42?'#a9b956':f<.73?'#769149':'#519260'
   if(max(abs(x),abs(z))<=Layout.extent(state.site))lawn.push([x,z,blades*3])
   // Four blades as before. Turn the bases across the direction of
   // growth and vary each clump without advancing the terrain RNG.
   for(let m=0;m<4;m++){
    const a=f*35.1+m*2.4,u=sin(a),v=cos(a),r=.024+.012*f,lean=.061+.038*m
    tri([x-v*r,y-.035,z+u*r],[x+v*r,y-.035,z-u*r],
        [x+lean*u+.042,y+h*(1.06-m*.13),z+lean*v],color)
    blades++
   }
  }
  // Windblown leaves collect on the edge of the clearing. Use the local
  // slope rather than a level card so they still rest on steep campsites.
  if(!snow&&abs(x0+10)===10&&abs(z0+10)===10&&!state.site.cave){
   const season=Game.season(state),rust=state.map===0&&season>=2
   const litter=rust?['#b05e2a','#bd8a3e','#b44920','#865738']:['#92713a','#956345','#ba9047','#8b803b']
   for(const {x,y,z,f} of grass){
    if(hypot(x,z)>6.6||!rust&&f<.41||coast&&y<sea+4)continue
    for(let j=0;j<(rust?10:4);j++){
     const a=f*154+j*2.4,d=.12+j*.17,b=.75*a
     const px=x+d*cos(a),pz=z+d*sin(a)
     if(hypot(px,pz)<1.7||max(abs(px),abs(pz))>6.9||covered(px,pz)||w.onRoad(px,pz)||graded(px,pz,.1))continue
     const h=earth(px,pz)
     if(h<sea+.36||abs(h-surface(px,pz))>.1||Layout.onRock(state.site,px,pz))continue
     const leaf=(l,w)=>[px+l*cos(b)-w*sin(b),h+.013-(l*sin(b)+w*cos(b))*state.site.rise/10+abs(w)*.35,pz+l*sin(b)+w*cos(b)]
     const color=litter[(j+floor(f*4))%4],p=leaf(-.065,0),q=leaf(.071,0)
     tri(p,leaf(.013,.037),q,color,.88)
     tri(p,q,leaf(.003,-.041),color,1.12)
    }
   }
  }
  const tuft=flush(id+'grass',undefined,false),bladeColors=tuft.geometry.attributes.color.array
  // Bake root shade and pale tips once as the tile streams in. Leave
  // fallen leaves, appended after the grass vertices, untouched.
  for(let k=0;k<blades*9;k+=9){
   for(let j=0;j<6;j++)bladeColors[k+j]*=.34
   bladeColors[k+6]*=1.45;bladeColors[k+7]*=1.25;bladeColors[k+8]*=.95
  }
  children.push(tuft)
  const cobbles=riverbank(state,soil,sea,step,sample,x0,z0,depths.length)
  if(cobbles)children.push(cobbles)
  tiles.set(id,{cx,cz,children,stations,beds,rocks:scatterRocks(x0,z0),lawn})
 }
 // Cut streamed grass at the same instant as the close-up meshes. Only
 // touch grass triangles, leaving the leaf litter at the end of each mesh.
 function trimGrass(p){
  for(const tile of tiles.values()){
   if(!tile.lawn.length)continue
   const a=tile.children[1].geometry.attributes.position
   let changed=false
   for(const [x,z,first] of tile.lawn){
    if(!Mowing.inside(p,x,z))continue
    for(let j=first;j<first+12;j+=3)a.copyAt(j+2,a,j)
    changed=true
   }
   if(changed)a.needsUpdate=true
  }
 }
 // Reuse plant geometries and only move the instances as terrain scrolls past.
 const trees=[],foods=[],outcrops=[],batches=new Set(),templates=new Map(),matrix=new T.Matrix4(),shrub=new T.Matrix4()
 const capacity=64,nearKeys=new Set()
 let canopyVisible=true
 const onRock=(x,z)=>outcrops.some(p=>(p.x-x)**2+(p.z-z)**2<(p.r+.16)**2)
 // Tapered, offset strata with a buried base. Use the loft's granite surface
 // and the canopy cutaway for rocks between the player and the camera.
 function drawRock(variant){
  const tint=['#969084','#807e79','#9d9a8c'][variant]
  const n=8+variant,edge=Array.from({length:n},(_,i)=>{
   const a=(i+.3*rand())*2*PI/n,l=.8+.17*rand()
   return [l*sin(a),l*cos(a),rand()-.5]
  })
  let lower
  for(const [y,width,shade] of [[-.62,.88,.53],[.21,1,.79],[.69,.83,.93],[.91,.52,1]]){
   const band=edge.map(([x,z,f])=>[x*width+.17*y,y+f*.14+x*y*(variant-1)*.22,z*width-.08*y])
   if(lower)for(let i=0;i<n;i++){
    const j=(i+1)%n
    quad(lower[i],lower[j],band[j],band[i],tint,shade*(.9+rand()*.16))
   }
   lower=band
  }
  for(let i=0;i<n;i++)tri(lower[i],lower[(i+1)%n],[.16,1,-.04],state.map===2?'#d1dce1':tint)
 }
 function regionalFood(k){
  if(k!=='roots'||!state.map)return null
  if(state.map===1)return Game.season(state)===2?36:34
  return state.map===2?38:Game.season(state)<2?39:40
 }
 function vegetation(k,coast,variant,detail,px,pz){
  const name=k+variant+(detail?'Near':'')+'-'+state.map+(k==='wood'&&state.map===0||k==='roots'?'-'+Game.season(state):'')
  if(!templates.has(name)){
   const x=0,y=0,z=0,r=(a,b)=>a+rand()*(b-a)
   w.seed(9247+variant*837)
   if(k==='wood'){
    if(!ForestTrees.draw(w,state.map,variant,detail,0,state)){
     if(coast)w.palm(x,y,z,r(4,7))
     else w.pine(x,y,z,r(4.3,8.5),!detail)
    }
   }else if(k==='understory'){
    ForestTrees.understory(w,state.map,variant,Game.season(state))
   }else if(k==='outcrop'){
    drawRock(variant)
   }else if(k==='stone'){
    for(let i=0;i<4;i++)blob(x+r(-.43,.43),y+r(-.05,.15),z+r(-.4,.4),r(.21,.46),r(.22,.52),r(.22,.54),i%2?'#797975':'#9f9788')
   }else if(k==='bamboo'){
    if(!ForestTrees.material(w,state.map))for(let i=-1;i<=1;i++){
     let a=x+i*.26
     rod([a,y-.18,z],[a,y+3+i*.4,z+i*.1],.086,'#759635')
     for(let l=0;l<6;l++){
      rod([a,y+.46*l,z],[a,y+.46*l+.044,z],.094,'#c2c651')
      let h=y+1.6+l*.25
      tri([a,h,z],[a,h+.16,z+.14],[a+.62*(l%2?1:-1),h+.24,z-.08],'#3a8248')
     }
    }
   }else if(k==='forage'){
    ForagePlant(w,variant)
   }else if(regionalFood(k)!=null){
    ForagePlant(w,regionalFood(k))
   }else if(k==='berry'){
    WildFruitPlant(w,WildFruit.catalog[variant])
   }else{
    for(let l=0;l<6;l++){
     let a=x+r(-.41,.41),b=z+r(-.35,.35)
     rod([a,y-.06,b],[a,y+.27,b],.061,'#ffe2b3')
     blob(a,y+.26,b,.17,.123,.17,'#a34921')
    }
   }

   const obj=flush('template'+name)
   if(k==='outcrop')obj.geometry.attributes.surfaceKind.array.fill(2)
   // Low food patches should remain in view when the walker reaches them.
   // Only taller obstacles need the canopy shader's camera cutaway.
   const edible=k==='forage'||k==='berry'||k==='roots'
   obj.removeFromParent();delete w.geo[obj.name]
   templates.set(name,{geometry:obj.geometry,material:edible?obj.material:w.foliage,depth:obj.customDepthMaterial,
    size:k==='outcrop'||k==='stone'?0:32,bins:new Map(),pool:[],used:0})
  }
  // Cull stands separately in the camera and sun frusta. Keep low-poly
  // rocks together. Slots belong to a geometry, never to a world address.
  const t=templates.get(name)
  const id=t.size?floor(px/t.size)+':'+floor(pz/t.size):0
  let mesh=t.bins.get(id)
  if(!mesh||mesh.count===capacity){
   mesh=t.pool[t.used++]
   if(!mesh){
    mesh=new T.InstancedMesh(t.geometry,t.material,capacity)
    if(t.material===w.foliage)mesh.renderOrder=11 // after the sky dome
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.name=name;mesh.count=0;mesh.castShadow=mesh.receiveShadow=true
    if(t.depth)mesh.customDepthMaterial=t.depth
    scene.add(mesh);t.pool.push(mesh);batches.add(mesh)
   }
   t.bins.set(id,mesh)
  }
  return mesh
 }
 function unload(){
  for(const id of tiles.keys())clearTile(id)
  for(const mesh of batches){mesh.removeFromParent();mesh.dispose()}
  for(const t of templates.values())t.geometry.dispose()
  templates.clear();nearKeys.clear();canopyVisible=true
  trees.length=foods.length=outcrops.length=0;batches.clear();zone='';props.clear()
 }
 // A detour may leave the streamed tile before the return journey. Keep
 // harvested keys separate from the path mask until the outing ends.
 const lifted=new Set()
 let trail=null,centreKey='',tileSeason=-1
 function clearTile(id){
  for(const obj of tiles.get(id).children){
   if(obj.isInstancedMesh){obj.removeFromParent();obj.dispose()}
   else discard(obj.name)
  }
  tiles.delete(id)
 }
 function stream(force=false){
  w.streamCenter.value.set(position.x,position.z)
  const cx=round(position.x/20),cz=round(position.z/20)
  const season=Game.season(state)
  if(tileSeason!==season){tileSeason=season;force=true}
  if(!force&&zone===cx+':'+cz)return
  zone=cx+':'+cz
  for(const [id,c] of tiles)if(force||c.cx<cx-2||c.cx>=cx+2||c.cz<cz-2||c.cz>=cz+2)clearTile(id)
  for(let i=cx-2;i<cx+2;i++)for(let j=cz-2;j<cz+2;j++)if(!tiles.has('trail'+i+':'+j))spawnTile(i,j)
  syncSources()
  renderer.shadowMap.needsUpdate=true
 }
 function syncSources(){
  props.clear()
  // Plant coordinates are global, so a tree just over a tile edge may overlap.
  const beds=[...tiles.values()].flatMap(tile=>tile.beds)
  for(const t of templates.values()){t.bins.clear();t.used=0}
  for(const mesh of batches)mesh.count=0
  const wasNear=new Set(nearKeys)
  nearKeys.clear()
  trees.length=foods.length=outcrops.length=0
  const stations=[...tiles.values()].flatMap(tile=>tile.stations)
  const covered=Layout.clearanceMask(state.layout)
  for(const tile of tiles.values())for(const rock of tile.rocks){
   const {x,y,z,h,r,depth,variant,angle}=rock
   // Keep regrowing stations, existing construction and the entire walking
   // corridor clear even when the far side of a boulder crosses the path.
   if(stations.some(p=>(p.x-x)**2+(p.z-z)**2<(r+.92)**2))continue
   if(state.pieces?.some(p=>abs(x-p.x)<r+1&&abs(z-p.z)<r+1))continue
   if(trail&&(trail(x,z)||rim(x,z,r,trail)))continue
   const mesh=vegetation('outcrop',false,variant,false,x,z)
   matrix.makeRotationY(angle).scale(V(r,h,r*depth)).setPosition(x,y,z)
   mesh.setMatrixAt(mesh.count++,matrix)
   if(h>.27)outcrops.push(rock)
  }
  for(const tile of tiles.values())for(const node of tile.stations){
   const {k,x,y,z,key}=node
   if(lifted.has(key)||!Resources.visible(state,node,beds,w.onRoad))continue
   const source=k==='berry'?{...node,fruitIndex:WildFruit.at(state,x,z).index}:node
   props.set(key,source)
   if(trail&&trail(x,z,key))continue
   const f=abs(sin(x*47.7+z*19.9))
   const detail=k==='wood'&&hypot(x-position.x,z-position.z)<=(wasNear.has(key)?22:19)
   if(detail)nearKeys.add(key)
   const variant=k==='wood'?ForestTrees.variant(x,z,state):k==='forage'?node.foodId:source.fruitIndex??0
   const mesh=vegetation(k,state.map===1,variant,detail,x,z)
   const scale=k==='stone'?.58+.61*f:.83+.35*f
   matrix.makeRotationY(x+z).scale(V(scale,scale,scale)).setPosition(x,y,z)
   if(k==='wood'){
    if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox()
    const h=mesh.geometry.boundingBox.max.y*scale
    trees.push({...ForestTrees.kind(state.map,variant),key,x,z,baseY:y,object:mesh,instance:mesh.count,point:V(x,y+h*.52,z),radius:h*.6})
    if(state.map!==2&&hypot(x-position.x,z-position.z)<24&&!(state.map===1&&y-waterY()<4)){
     understory(x,z,covered,beds)
    }
   }else if(node.foodId!=null){
    if(!mesh.geometry.boundingSphere)mesh.geometry.computeBoundingSphere()
    const {center,radius}=mesh.geometry.boundingSphere
    const foodId=regionalFood(k)??node.foodId
    foods.push({...source,foodId,object:mesh,instance:mesh.count,point:center.clone().applyMatrix4(matrix),radius:radius*scale})
   }
   mesh.setMatrixAt(mesh.count++,matrix)
  }
  for(const mesh of batches){
   mesh.visible=canopyVisible&&mesh.count>0
   if(!mesh.count)continue
   mesh.instanceMatrix.clearUpdateRanges()
   mesh.instanceMatrix.addUpdateRange(0,mesh.count*16)
   mesh.instanceMatrix.needsUpdate=true
   // Include wind displacement. Ray hits keep their real instance indices.
   mesh.boundingBox=null
   mesh.computeBoundingSphere()
   mesh.boundingSphere.radius+=1.2
  }
  w.shadows(state,props,trail,position.x,position.z)
 }
 // Two cheap, shared meshes for all thickets. Restrict them to the shade
 // of standing trees, keep clear of camp equipment and foraging patches.
 function understory(x,z,covered,beds){
  const wet=state.map===3,shade=Field.canopyAt(state.map,...region(x,z))
  let n=Math.imul(floor(x*47),30571)^Math.imul(floor(z*53),56713)
  const random=()=>((n=Math.imul(1664525,n)+1013904223)>>>0)/4294967296
  const count=1+floor(random()*3.3+(wet?1.6:.6)+.46*shade)
  const phase=random()*PI*2
  for(let i=0;i<count;i++){
   const angle=phase+i*1.93,radius=.68+random()*1.15
   const a=x+cos(angle)*radius,b=z+sin(angle)*radius
   const variant=i===0||wet&&i===2?0:1
   const size=(.52+random()*.72)*(wet?1.36:1)
   if(hypot(a,b)<(variant?3.3:5)||covered(a,b)||trail?.(a,b)||w.onRoad(a,b)||Resources.rock(state,a,b)||graded(a,b,.5*size))continue
   if(beds.some(p=>(a-p.x)**2+(b-p.z)**2<1.32))continue
   const h=earth(a,b)
   if(h<waterY()+.32||Layout.onRock(state.site,a,b))continue
   const mesh=vegetation('understory',false,variant,false,a,b)
   shrub.makeRotationY(angle).scale(V(size,size,size)).setPosition(a,h,b)
   mesh.setMatrixAt(mesh.count++,shrub)
  }
 }
 function follow(x,z){position.set(x,0,z);stream()}
 function setTrail(block){
  trail=block
  if(!block)lifted.clear()
  syncSources()
 }
 function campsite(){
  if(!state){unload();centreKey='';return}
  for(const key of ['ground','far','water'])w.geo[key].visible=false
  const key=JSON.stringify([state.map,state.site,Game.season(state),state.roads,state.layout,state.roads&&state.pieces,state.dug,Object.entries(state.picked||{}).filter(([,t])=>t>state.turn),Game.hazard(state).river,Mowing.patch(state)])
  if(centreKey!==key){unload();centreKey=key}
  follow(0,0)
 }
 function refreshAt(x,z){
  const cx=floor(x/20),cz=floor(z/20)
  const id='trail'+cx+':'+cz
  if(tiles.has(id)){clearTile(id);spawnTile(cx,cz);syncSources()}
  renderer.shadowMap.needsUpdate=true
 }
 function size(k,id,dir){
  if(k==='stone')return Stones.size([0,0,0,1,id,dir]).map(n=>n/4)
  const [x,y,z]=controls[k]
  return dir%2?[z,y,x]:[x,y,z]
 }
 function buildMesh(b){
  const {x,y,z,k,id,dir}=b,[u,h,v]=size(k,id,dir)
  if(k==='stone')stoneMesh(id,x,y,z,dir)
  else if(k==='floor'){
   for(let j=-2;j<=2;j++)box(x+(dir%2?j*.2:0),y,z+(dir%2?0:j*.2),dir%2?.194:.999,h,dir%2?.999:.194,j%2?'#b0713d':'#c4844e')
  }else if(k==='bamboo'){
   for(let j=-6;j<=6;j++){
    const i=x+(dir%2?0:j*.116),l=z+(dir%2?j*.116:0)
    rod([i,y-.75,l],[i,y+.75,l],.058,j%2?'#96ac49':'#708934')
   }
   for(let j of [-.54,.54])box(x,y+j,z,u+.014,.056,v+.014,'#806230')
  }else{
   box(x,y,z,u-.005,h-.004,v-.005,k==='soil'?'#936742':k==='post'?'#8e552c':'#bb7846')
   if(k==='soil')box(x,y+h*.5,z,u,.021,v,'#7f9b41')
   else for(let e of [-1,1])box(x,y+e*(h/2-.04),z,u+.004,.022,v+.004,'#754525')
  }
  const o=flush('piece'+b.uid);o.userData.part=b;structures.set(b.uid,o)
 }
 function sync(data){
  if(state?.site?.x!==data?.site?.x||state?.site?.z!==data?.site?.z||state?.site?.seed!==data?.site?.seed){
   for(const o of structures.values())discard(o.name)
   structures.clear()
  }
  const widened=!!state&&!!data&&state.site?.radius!==data.site?.radius
  state=data&&!data.site?{...data,site:Field.survey(data.map,210,0)}:data
  terrace?.sync(state)
  // A widened plot clears the trees and stones now inside its frame.
  if(widened&&tiles.size){zone='';stream(true)}
  for(const [id,o] of structures)if(!state?.pieces?.some(b=>b.uid===id)){discard(o.name);structures.delete(id)}
  for(const b of state?.pieces||[])if(!structures.has(b.uid))buildMesh(b)
  if(active)w.stock.sync(state)
 }
 function commit(){if(!leaveVisit)save()}
 function ranges(b){const [x,y,z]=size(b.k,b.id,b.dir);return {x:x/2,y:y/2,z:z/2}}
 function clearance(x,z,feet){
  let base=ground(x,z),ceiling=Infinity,blocked=w.landmarks.blocked(x,z),porch=false
  if(state.site?.loft&&(!state.bare||state.ladder)&&abs(x+4.3)<.42&&z>=-1.76&&z<-.84){
   const top=2.15+state.site.rise/2
   base=max(base,clamp((-z-.84)/.91,0,1)*top)
  }
  for(const b of state.pieces||[]){
   const half=ranges(b)
   if(abs(x-b.x)>=half.x+.155||abs(z-b.z)>=half.z+.155)continue
   const top=b.y+half.y,bottom=b.y-half.y
   if(top<=feet+.29)base=max(base,top)
   else if(bottom>=feet+1.76)ceiling=min(ceiling,bottom)
   else blocked=true
  }
  for(const p of layout){
   const [u,v]=Layout.dimensions(p)
   if(abs(x-p.x)>=u/2+.14||abs(z-p.z)>=v/2+.14)continue
   const y=Layout.support(state.site,layout,p)
   if(p.type==='deck'){base=max(base,y+.04);continue}
   if(Layout.canopy(p.type)||Layout.mat(p.type)||feet>y+3.5)continue
   if(p.type==='cottage'){
    // The front wall is recessed behind the porch. Keep the opening
    // centred on the local +Z axis, even after a quarter-turn.
    const [a,b]=Layout.rotate(x-p.x,z-p.z,-p.r),u=abs(a)
    const [width,depth]=Layout.dimensions({...p,r:0})
    const side=width/2-.31,back=.31-depth/2,front=depth/2-.64
    const door=u<.68-.14
    if(u<side+.26&&b>back-.26&&b<depth/2){
     if(u>side-.26||b<back+.26||abs(b-front)<.26&&!door)blocked=true
     else{
      base=w.refuge.floorAt(x,z,base)
      ceiling=min(ceiling,y+(abs(b-front)<.26?2:2.14))
      // A downhill entrance can be above the ordinary step limit.
      if(door&&b>front)porch=true
     }
    }
    continue
   }
   if(p.type==='shelter'){
    const [a,b]=Layout.rotate(x-p.x,z-p.z,-p.r)
    if(p.folding){if(b>1.25&&abs(a)<.75)continue;blocked=true;continue}
    if(abs(a)<.76&&b> -1.35){base=max(base,y+.16);continue}
   }
   if(feet>y+1.23&&['logs','stump','bed','custom','stove'].includes(p.type))continue
   blocked=true
  }
  for(const n of props.values())if((n.k==='wood'||n.k==='bamboo')&&hypot(n.x-x,n.z-z)<.39)blocked=true
  if(onRock(x,z))blocked=true
  return {base,blocked,ceiling,porch}
 }
 const terrainObjects=()=>[...tiles.values()].map(t=>t.children[0]).concat([...structures.values()],w.geo.loft?[w.geo.loft]:[])
 function availableStone(){return state.stones[stone%state.stones.length]}
 const credits=()=>state.wood*4+(state.scrap||0)
 function target(){
  ghost.visible=false;aim=null
  if(tool==='hand')return
  ray.setFromCamera(cursor,cam)
  const hit=ray.intersectObjects(terrainObjects(),false)[0]
  if(!hit)return
  const old=hit.object.userData.part
  let n=hit.face.normal.clone()
  if(n.dot(ray.ray.direction)>0)n.negate()
  const axis=['x','y','z'].sort((a,b)=>abs(n[b])-abs(n[a]))[0]
  const p=hit.point,stoneID=tool==='stone'?availableStone():null
  let bad='',b,dim
  if(tool==='erase'){
   if(!old)return
   b=old;dim=size(b.k,b.id,b.dir)
  }else if(tool==='dig'){
   if(old)return
   const x=floor(p.x*2)/2+.25,z=floor(p.z*2)/2+.25
   b={x,y:earth(x,z)-.125,z};dim=[.5,.25,.5]
   if((state.dug?.[tag(x,z)]||0)>=8)bad='深さは2mまで'
   if(max(abs(x),abs(z))<Layout.radius+.12||Layout.onRock(state.site,x,z)||graded(x,z,.24))bad='基地の敷地外で掘れます'
   if(p.y<=waterY()+.01)bad='水面は掘れません'
  }else if(tool==='soil'&&!old&&state.dug?.[tag(p.x,p.z)]){
   const x=floor(p.x*2)/2+.25,z=floor(p.z*2)/2+.25
   b={x,y:earth(x,z)+.125,z,fill:true};dim=[.5,.25,.5]
   if(!state.soil)bad='土が足りません'
  }else{
   if(tool==='stone'&&!stoneID)return
   dim=size(tool,stoneID,turn)
   const [width,height,depth]=dim
   const snap=(v,d)=>Math.round((v-d/2)*4)/4+d/2
   const x=snap(p.x,width),z=snap(p.z,depth)
   b={x,y:ground(x,z)+height/2,z,k:tool,id:stoneID,dir:turn}
   if(old){
    const side=Math.sign(n[axis]),a=ranges(old),d=ranges(b)
    for(const j of ['x','y','z']){
     if(j===axis)b[j]=old[j]+side*(a[j]+d[j])
     else if(j==='y')b.y=old.y-a.y+d.y
     else if(d[j]>=a[j])b[j]=old[j]
     else b[j]=clamp(b[j],old[j]-a[j]+d[j],old[j]+a[j]-d[j])
    }
   }
   if(tool==='soil'&&!state.soil)bad='土を掘ってください'
   if(tool==='bamboo'&&!state.bamboo)bad=Game.countries[state.map].material+'が必要です'
   if(controls[tool]?.[3]>credits())bad='木材が足りません（必要 '+controls[tool][3]/4+'本）'
   if(b.y+height/2-ground(b.x,b.z)>32)bad='高さは32mまで'
   if(abs(b.x-position.x)<width/2+.19&&abs(b.z-position.z)<depth/2+.19&&b.y+height/2>position.y+.02&&b.y-height/2<position.y+1.9)bad='少し離れてください'
   for(const a of state.pieces||[]){
    const h=ranges(a)
    if(abs(a.x-b.x)<width/2+h.x-.005&&abs(a.z-b.z)<depth/2+h.z-.005&&abs(a.y-b.y)<height/2+h.y-.005)bad='ほかの部材と重なります'
   }
   for(const a of layout){
    let [u,v]=Layout.dimensions(a)
    if(abs(a.x-b.x)<(u+width)/2&&abs(a.z-b.z)<(v+depth)/2&&b.y-height/2<Layout.base(state.site,a)+(a.type==='shelter'?3.4:1.18))bad='設備と重なります'
   }
  }
  if(hypot(b.x-position.x,b.y-position.y-1,b.z-position.z)>6.4)bad='近づいてください'
  if(tool!=='erase'&&outcrops.some(p=>abs(p.x-b.x)<p.r+dim[0]/2&&abs(p.z-b.z)<p.r+dim[2]/2&&b.y-dim[1]/2<p.y+p.h))bad='岩に重なります'
  aim={b,bad}
  ghost.visible=true;ghost.position.set(b.x,b.y,b.z)
  ghost.scale.set(...dim.map(n=>n+.014))
  ghost.material.color.set(bad?'#ef5242':tool==='erase'?'#ffbd4b':'#59ffcc')
 }
 function modify(){
  if(leaveVisit)return
  target()
  if(!aim)return notice('地面や建てた部材の面を狙ってください')
  if(aim.bad)return notice(aim.bad)
  let b=aim.b
  state.pieces??=[]
  if(b.fill){
   const id=tag(b.x,b.z)
   if(--state.dug[id]===0)delete state.dug[id]
   state.soil--
   refreshAt(b.x,b.z);notice('掘った土を戻しました')
  }else if(tool==='dig'){
   state.dug??={}
   const id=tag(b.x,b.z)
   state.dug[id]=(state.dug[id]||0)+1;state.soil=(state.soil||0)+1
   refreshAt(b.x,b.z)
  }else{
   const remove=tool==='erase',sign=remove?1:-1
   if(remove)state.pieces=state.pieces.filter(o=>o.uid!==b.uid)
   else{state.partSerial=(state.partSerial||0)+1;b.uid=state.partSerial;state.pieces.push(b)}
   if(b.k==='bamboo')state.bamboo+=sign
   else if(b.k==='stone'){
    if(remove)state.stones.push(b.id)
    else state.stones.splice(state.stones.indexOf(b.id),1)
    state.stone=state.stones.length
   }else if(b.k==='soil')state.soil=(state.soil||0)+sign
   else{
    if(!remove)b.woodPaid=controls[b.k][3]
    const c=credits()+sign*(b.woodPaid??2)
    state.wood=c/4;state.scrap=0
   }
   sync(state);renderer.shadowMap.needsUpdate=true
  }
  commit();updateButtons()
 }


 let layout=[],standing=true
 const menu=()=>ui.querySelector('#belt')
 const q=id=>ui.querySelector('#'+id)
 function updateButtons(){
  const number=credits()/4
  q('torchSwitch').hidden=!!leaveVisit||!state.bag.includes(10)
  q('torchSwitch').textContent=state.torchOn?'松明を消す':'点灯'
  const health=leaveVisit?'':'<span id="walkHP">'+Pictos.amount('heart',state.hp)+'</span>'
  q('supplies').innerHTML=health+Pictos.amount('wood',number)+Pictos.amount('bamboo',state.bamboo)+Pictos.amount('stone',state.stone)+Pictos.amount('soil',state.soil||0)
  menu().innerHTML=tools.map((k,i)=>'<button data-item="'+k+'" aria-pressed="'+(tool===k)+'"><small>'+(i+1)%10+'</small><i class="part-'+k+'"></i><span>'+names[i]+'</span></button>').join('')
  q('stoneId').hidden=tool!=='stone'
  q('stoneId').textContent=state.stone?Stones.summary(availableStone(),turn):'石を集めよう'
  q('modeTip').textContent=tool==='hand'?'近くの資源を採集':tool==='erase'?'撤去して材料を回収':tool==='dig'?'敷地外の土を掘る':tool==='stone'?'自然石の形は固定':tool==='bamboo'?Game.countries[state.map].material+' 1束':tool==='soil'?'土 1個':'木材 '+controls[tool][3]/4+'本'
  q('use').textContent=tool==='hand'?'採集':tool==='erase'?'撤去':tool==='dig'?'掘る':'置く'
  q('pov').textContent=first?'三人称':'一人称'
  q('turnPiece').hidden=!['floor','bamboo','beam','stone'].includes(tool)
 }
 function choose(k){
  if(leaveVisit)return
  tool=k;turn=0;cursor.set(0,0);updateButtons()
 }
 function findNear(){
  near=null
  let d=2.9
  const selected=props.get(compass?.target.key)
  if(selected&&hypot(selected.x-position.x,selected.z-position.z,selected.y-position.y)<d){near=selected;return}
  for(const n of props.values()){
   const delta=hypot(n.x-position.x,n.z-position.z,n.y-position.y)
   if(delta<d){near=n;d=delta}
  }
  if(near?.foodId!=null&&!['fish','water','pond'].includes(compass?.target.id))return
  const [x,z]=region(position.x,position.z)
  const banks=Field.waterInfo(state.map,x,z),pond=banks[1]<banks[0]
  if((pond||state.map!==1)&&Math.min(...banks)<3.5)near={k:'fetch',i:pond?1:0}
  else if(state.map===1&&banks[0]<3.5)near={k:'fish',i:2}
 }
 // Both a camp order and a detour must reach the exact specimen in the lens.
 function approach(start,x,z,targetKey){
  const obstacles=[...props.values()].filter(n=>n.key!==targetKey&&n.foodId==null&&!trail?.(n.x,n.z,n.key)).map(n=>[n.x,n.z])
  const piles=['stock-wood','stock-stones'].map(id=>w.geo[id]?.userData).filter(Boolean)
  for(const {x,z,r} of outcrops)piles.push({x,z,w:2*r,d:2*r})
  return Trail.pick(state,start,{x,z},obstacles,piles)
 }
 const timberRadius=12
 function hideTree(key){
  if(!key||lifted.has(key))return
  lifted.add(key);syncSources();renderer.shadowMap.needsUpdate=true
 }
 function nearbyTrees(){
  if(!state||state.end||leaveVisit||active&&tool!=='hand')return []
  const current=w.journey()?actor.root.position:active?position:null
  const [x,z]=current?[current.x,current.z]:w.spawn()
  const range=t=>hypot(t.x-x,t.z-z)
  return trees.filter(t=>t.object.visible&&!lifted.has(t.key)&&!(state.picked?.[t.key]>state.turn)&&range(t)<=timberRadius)
   .sort((a,b)=>range(a)-range(b))
 }
 function treeRoute(item,start){
  if(!state||state.end||leaveVisit||active&&tool!=='hand'||!item?.key)return {reason:'観察専用'}
  const {x,z,key}=item
  if(lifted.has(key)||state.picked?.[key]>state.turn)return {reason:'伐採済み'}
  if(hypot(x-start[0],z-start[1])>timberRadius)return {reason:'12m以内の木を選んでください'}
  // Resolve the current instance by its stable slot, not an index that can
  // change as soon as a neighbouring tile is streamed or another tree falls.
  const tree=trees.find(t=>t.key===key&&t.x===x&&t.z===z&&t.object.visible)
  if(!tree)return {reason:'この木は伐採できません'}
  const path=approach(start,x,z,key)
  if(!path)return {reason:'歩いて行ける道がありません'}
  return {path,tree:{x,z,key,name:tree.name,lift(){hideTree(key)}}}
 }
 function treePlan(item){
  if(!state||state.end||leaveVisit||active&&tool!=='hand'||!item?.key)return {reason:'観察専用'}
  const stage=w.journey()
  if(stage){
   if(!stage.treeDetour)return {reason:'行動中は観察のみ'}
   const plan=stage.treeDetour(item)
   return plan.reason?plan:{...plan,along:true}
  }
  const plan=Game.timberPlan(state,item.key)
  if(plan.reason)return {reason:plan.reason}
  const start=active?[position.x,position.z]:w.spawn()
  const route=treeRoute(item,start)
  if(route.reason)return route
  const {tree,path}=route
  const focus=active?position.clone().add(V(0,first?1.6:1.08,0)):V(0,1.32,.43)
  const original=state,roaming=active
  let ordered=false
  return {amount:plan.amount,impact:Game.timberPlan(state,item.key,state,state,path).impact,along:false,pick(){
   if(ordered||original!==state||roaming!==active||leaveVisit||w.journey()||lifted.has(tree.key))return false
   if(active&&(tool!=='hand'||hypot(start[0]-position.x,start[1]-position.z)>.01))return false
   if(Game.timberPlan(state,tree.key).reason)return false
   ordered=perform('chop',0,false,{tree,focus,start,path},true)
   return ordered
  }}
 }
 function pickingRoute(item,start,along){
  const {foodId,key,k}=item
  if(foodId==null||!key||leaveVisit)return {reason:'観察専用'}
  if(lifted.has(key)||state.picked?.[key]>state.turn)return {reason:'採集済み'}
  const {x,z}=k?item:item.object.position
  const path=approach(start,x,z,key)
  if(!path)return {reason:'歩いて行ける道がありません'}
  const index=['berry','roots'].indexOf(k)
  const harvest=along?{[foodId]:Game.yieldAt(state)}:index>=0?Game.sources(state)[index]:{[foodId]:Game.yieldAt(state,foodId,true)}
  const fungus={x,z,key,foodId,name:item.name,lift(){
   lifted.add(key)
   if(k)syncSources()
   else item.object.visible=false
  }}
  if(item.fruitIndex!=null)fungus.fruitIndex=item.fruitIndex
  return {harvest,fungus,path,index}
 }
 function foodPlan(item){
  const {foodId,key}=item
  function blocked(){
   if(foodId==null||!state||state.end||leaveVisit||active&&tool!=='hand')return '観察専用'
   if(state.picked?.[key]>state.turn||lifted.has(key))return '採集済み'
   if(state.turn%4===3)return '夜間は観察のみ'
   if(Skills.raining(state))return '雨天は観察のみ'
  }
  const reason=blocked()
  if(reason)return {reason}
  const stage=w.journey()
  if(stage)return stage.detour?{...stage.detour(item),along:true}:{reason:'行動中は観察のみ'}
  const start=active?[position.x,position.z]:w.spawn()
  const route=pickingRoute(item,start,false)
  if(route.reason)return route
  const {harvest,fungus,index,path}=route
  const focus=active?position.clone().add(V(0,first?1.6:1.08,0)):V(0,1.32,.43)
  const original=state
  return {harvest,path,pick(){
   if(original!==state||blocked())return false
   return perform(index<0?'forage':'get',index<0?foodId:index,false,{fungus,focus,start,path},true)
  }}
 }
 function collect(fishing=false,digBait=false){
  if(leaveVisit)return
  findNear()
  if(Skills.raining(state))return notice('雨の間は基地で技術を学べます')
  if(state.turn%4===3)return notice('夜の採集はお休みです。基地で眠りましょう。')
  if(!near)return notice('木・岩・茂み・水辺に近づいてください')
  if(near.foodId===2&&(digBait||compass.target.id==='worms')){
   if(!perform('worms',0,false,{x:near.x,z:near.z},true))return notice('ここではエサを掘れません')
   notice('ミミズを掘った ・ '+state.worms+'匹')
   return
  }
  let {k,key,i}=near
  if(k==='wood'){
   const plan=treePlan(near)
   if(plan.reason)return notice(plan.reason)
   if(!plan.pick())notice('今はこの木を伐採できません')
   return
  }
  if(k==='fetch'&&compass.target.id==='fish')fishing=true
  if((k==='fetch'&&i===0||k==='fish'||fishing)&&Game.hazard(state).river)return notice('増水中です。川には近づけません。')
  if(fishing&&k==='fetch')k='fish'
  if(k==='fish'&&state.map===1&&i===1)return notice('沿岸の魚は海辺で釣れます')
  if(k==='fish'&&!state.worms)return notice('エサ不足。コンパスで湿った土を探そう')
  const id=['berry','roots','fish'].indexOf(k),op=id>=0?'get':k
  if(op==='fetch'&&(state.raw>=10||state.fetched))return notice('タンクが満水か、この時間帯は取水済みです')
  if(key){state.picked??={};state.picked[key]=state.turn+(near.foodId!=null?Game.foodRegrowth:9)}
  const start=[position.x,position.z]
  const source=near.foodId!=null?{foodId:near.foodId,fruitIndex:near.fruitIndex,x:near.x,z:near.z,start}:undefined
  const ok=perform(op,k==='forage'?near.foodId:id>=0?id:i,false,source,true)
  if(!ok&&key)delete state.picked[key]
  if(ok&&op==='get'&&id===2&&state.lastAttempt?.success===false)notice(state.lastAttempt.message)
 }
 function performUse(){
  if(tool==='hand')collect()
  else modify()
 }
 function leap(){if(standing){vy=5.65;standing=false}}
 function command(name){
  if(name==='back'){
   const callback=leaveVisit
   stop();leaveVisit=null
   if(!callback&&walked)commit()
   if(callback)callback();else hud()
   return
  }
  if(leaveVisit&&!['guide','return','pov','jump'].includes(name))return
  if(name==='wildCamera'){
   if(tool!=='hand')choose('hand')
   if(!world.fieldNotes.camera())notice('画面に草花や虫、木を入れてください')
   return
  }
  if(name==='echo'){Echoes.open();return}
  if(name==='return')together?.stop()
  if(name==='jump'&&together?.active)return
  if(name==='visitors'){Visits.open(state);return}
  if(name==='torchSwitch'&&state.bag.includes(10)){
   Game.act(state,'torch');commit();updateButtons();return
  }
  if(name==='pov'){first=!first;tilt=first?.24:.42;cursor.set(0,0);updateButtons()}
  if(name==='jump')leap()
  if(name==='use')performUse()
  if(name==='fish')collect(true)
  if(name==='digBait')collect(false,true)
  if(name==='turnPiece'){turn=(turn+1)%4;updateButtons()}
  if(name==='stoneId'){stone++;updateButtons()}
  if(name==='return'){
   spawn();zone='';yaw=.18;tilt=.42;first=false;updateButtons();notice('基地に戻りました')
  }
  if(name==='guide'){keys.clear();q('walkGuide').hidden=!q('walkGuide').hidden}
 }
 let boat,lastBankTip=-Infinity
 function returnTired(){
  command('back')
  notice('体力が少ない ・ 基地に戻りました')
 }
 function frame(ms){
  if(!leaveVisit&&state.hp<=1)return returnTired()
  const dt=clamp((ms-last)/1000,0,Math.min(.55,.09*Tempo.rate))
  last=ms
  const t=ms/1000
  const key=(a,b)=>keys.has(a)||keys.has(b)?1:0
  let forward=key('KeyW','ArrowUp')-key('KeyS','ArrowDown')-stick[1],side=key('KeyD','ArrowRight')-key('KeyA','ArrowLeft')+stick[0]
  const amount=hypot(forward,side),sprint=keys.has('ShiftLeft')||keys.has('ShiftRight')
  if(together?.active&&amount>.05)together.stop()
  const dx=(side*cos(yaw)-forward*sin(yaw))/max(1,amount),dz=(-side*sin(yaw)-forward*cos(yaw))/max(1,amount)
  if(amount>.05){
   const heading=Math.atan2(dx,dz)
   face+=Math.atan2(sin(heading-face),cos(heading-face))*min(1,dt*15)
  }
  const hiking=standing&&position.y>waterY()&&abs(position.y-surface(position.x,position.z))<.16&&!Layout.cabinAt(layout,position.x,position.z)
  const grade=hiking&&amount>.05?Hiking.grade(surface,position.x,position.z,Math.atan2(dx,dz)):0
  const speed=(1.72+(sprint?3.73*clamp((.44-abs(grade))/.24,0,1):0))*Hiking.pace(grade)
  const oldX=position.x,oldZ=position.z
  const count=Math.ceil(speed*dt/.12)
  for(let j=0;j<count;j++){
   for(const [x,z] of [[dx*speed*dt/count,0],[0,dz*speed*dt/count]]){
    const u=position.x+x,v=position.z+z
    const [wx,wz]=region(u,v)
    if(abs(wx)>499||abs(wz)>499)continue
    if(state.map!==1&&!state.bag.includes(9)&&Field.waterInfo(state.map,wx,wz)[0]<-.12){
     if(ms-lastBankTip>4600){lastBankTip=ms;notice('渡河にはボートが必要です。素材集めで木材4本から製作できます。')}
     continue
    }
    const g=clearance(u,v,position.y)
    const climbing=state.site?.loft&&(!state.bare||state.ladder)&&abs(u+4.3)<.42&&v>=-1.78&&v<-.84
    if(!g.blocked&&(g.porch||g.base<position.y+(climbing?.66:.32))&&g.ceiling>position.y+1.74){
     position.x=u;position.z=v
    }
   }
   const g=clearance(position.x,position.z,position.y)
   vy-=14*dt/count
   position.y+=vy*dt/count
   const sailing=state.map!==1&&state.bag.includes(9)&&Field.waterInfo(state.map,...region(position.x,position.z))[0]<0
   const base=max(waterY()+(sailing?.04:-.83),g.base)
   // Follow continuous descending terrain, without pulling a jumper to the ground.
   if(position.y<=base||standing&&grade<-.06&&position.y-base<.23){position.y=base;vy=0;standing=true}
   else standing=false
   if(position.y+1.8>g.ceiling){position.y=g.ceiling-1.8;vy=min(vy,0)}
  }
  if(together?.active)face=together.direct(dt,face)
  const travelled=hypot(position.x-oldX,position.z-oldZ)
  walking+=(min(1,travelled/max(.001,dt*1.72*Hiking.pace(grade)))-walking)*min(1,dt*14)
  stride+=Math.min(dt*18,travelled*Hiking.cadence(grade))
  stream()
  const human=actor.root
  human.visible=!first;human.position.copy(position);human.rotation.y=face
  const water=state.map!==1&&state.bag.includes(9)&&position.y<waterY()+.16?
    clamp(-Field.waterInfo(state.map,...region(position.x,position.z))[0],0,1):0
  // Only the horizontal distance actually cleared by the controls counts.
  // A reset or a journey changes position outside this movement step.
  if(!leaveVisit&&!water&&travelled>0){
   walked=true
   if(Game.walkFree(state,travelled)){
    if(state.hp<=1)return returnTired()
    q('walkHP').innerHTML=Pictos.amount('heart',state.hp)
    liveHealth(state.hp)
    commit();walked=false
   }
  }
  if(water&&!boat)boat=RiverBoat(w)
  const rowing=boat?.sail(position.x,waterY(),position.z,face,t,water)
  const pose={grounded:standing&&!water,hat:state.bag.includes(8),walk:walking*(1-water),step:stride,focus:tilt*.18,...rowing}
  if(hiking&&standing&&!water)Hiking.fit(pose,surface,position.x,position.z,face)
  if(standing&&!water)pose.groundAt=ground
  actor.pose(t,pose)
  actor.shade.visible=standing&&!water
  // Reserve room for both players from the start of a visit. A tall screen
  // needs a wider view of the pool table, with no zoom when a game begins.
  const minView=leaveVisit?2.18/(Math.tan(cam.fov*PI/360)*cam.aspect):0
  const h=(first?1.6:1.08)-(pose.bendDown||0)*(first?.56:.26),d=first?.01:max(distance,minView)
  const center=position.clone().add(V(0,h,0))
  together?.center(center,dt,first)
  if(together)[yaw,tilt]=together.aim(yaw,tilt,dt,first||!!drag)
  const direction=V(cos(tilt)*sin(yaw),sin(tilt),cos(tilt)*cos(yaw))
  let len=d
  if(!first){
   if(w.cameraGuard){
    cam.position.copy(center).addScaledVector(direction,d)
    w.cameraGuard.correct(center,cam.position,undefined,ZoomLock.fixed)
    direction.subVectors(cam.position,center)
    len=direction.length();direction.normalize()
   }
   ray.camera=cam;ray.set(center,direction)
   // Skip the proxies already handled above, including faded roofs.
   const props=w.cameraGuard?.remaining||Object.values(w.roots())
   const obs=ray.intersectObjects([...structures.values(),...props],true)[0]
   if(obs&&obs.distance<len&&obs.distance>.4)len=max(.33,obs.distance-.23)
   for(let step=.4;step<len;step+=.22)if(ground(center.x+step*direction.x,center.z+step*direction.z)>center.y+step*direction.y-.15){len=step;break}
  }
  // Clip the blocking foreground instead of pushing the camera into the player.
  const clip=max(normalNear,ZoomLock.fixed?d-len:0,together?.active?min(d-2.5,(ZoomLock.fixed?d:len)*.5):0)
  if(cam.near!==clip){cam.near=clip;cam.updateProjectionMatrix()}
  cam.position.copy(center).addScaledVector(direction,ZoomLock.fixed?d:len)
  if(first&&pose.hike)center.y+=.007*Math.atan(pose.hike.grade)
  cam.lookAt(center);cam.updateMatrixWorld()
  together?.frame(t,dt,first,walking)
  // Visiting a camp with finds on the shelves: the guest is surprised.
  if(leaveVisit)w.gems?.react('me',actor.root.position.x,actor.root.position.z,actor.root.position.y,t)
  if(first)cursor.set(0,0)
  w.sightline(center)
  if(ms-lastLook>100){
   findNear();lastLook=ms
   if(!muted)ambience?.(position.x,position.z,standing&&walking>.37)
   target()
   if(document.body.matches('.quiet,.photoMode'))ghost.visible=false
   const info=q('roamInfo')
   const range=round(hypot(position.x,position.z))
   if(!leaveVisit&&range>8&&(state.heat||state.embers)){
    state.heat=false;state.embers=0;state.putOut=true;save()
    notice('基地を離れるので火を消しました。')
   }
   compass.update(yaw)
   const bait=near?.foodId===2&&compass.target.id==='worms'
   const angling=near?.k==='fetch'&&compass.target.id==='fish'
   q('fish').toggleAttribute('hidden',state.map===1&&near?.i===1||tool!=='hand'||near?.k!=='fetch'||angling)
   q('digBait').toggleAttribute('hidden',!!leaveVisit||tool!=='hand'||near?.foodId!==2||bait||!Game.baitSpot(state))
   if(tool==='hand')q('use').textContent=bait?'掘る':angling||near?.k==='fish'?'釣り':near?.k==='wood'?'伐採':'採集'
   const label=near?.k==='wood'?ForestTrees.kind(state.map,ForestTrees.variant(near.x,near.z,state)).name+'を伐採':bait?'ミミズを掘る':angling?'釣り':near?.fruitIndex!=null?WildFruit.catalog[near.fruitIndex].name:near?.foodId===2&&state.map?Game.maps[state.map][4][1]:near?.foodId!=null?Game.foods[near.foodId]:near?.k==='bamboo'?Game.countries[state.map].material:labels[near?.k]
   const msg=tool==='hand'?(near?(state.turn%4===3?'夜間は採集できません':'E　'+label):'タップで観察・採集'):aim?.bad||(!aim?'地面か部材を狙う':aim.b.fill?'掘った土を戻す':names[tools.indexOf(tool)]+'　'+(tool==='dig'||tool==='erase'?'タップで実行':'タップで配置'))
   if(info.textContent!==msg)info.textContent=msg
  }
  const sun=w.sun
  sun.position.copy(position).add(V(-7,11,6));sun.target.position.copy(position);sun.target.updateMatrixWorld()
  // On phones the world renderer budgets shadow updates in real time.
  if(!w.mobileRender)renderer.shadowMap.needsUpdate=true
  w.rain.position.copy(position)
 }
 function spawn(){
  let x=-.65,z=4.08
  if(clearance(x,z,ground(x,z)).blocked)[x,z]=w.spawn()
  position.set(x,ground(x,z),z);face=PI;vy=0;standing=true;walking=stride=0
  for(let j=0;j<12;j++){
   const g=clearance(position.x,position.z,position.y)
   if(!g.blocked){position.y=max(position.y,g.base);break}
   position.y+=.25
  }
 }
 function restore(data){
  if(!active)return
  state=data
  layout=Layout.initial(state).map(p=>Layout.absolute(Layout.initial(state),p))
  for(const key of landParts)w.geo[key].visible=false
  q('timeRoam').textContent=Game.dateLabel(state)+' '+Game.periods[state.turn%4]
  updateButtons();zone=''
  stream(true);compass?.refresh();keys.clear();stick=[0,0];drag=null;last=CampTime.now()
 }
 function stop(){
  w.gems?.forget('me')
  if(!active)return
  together?.dispose();together=null
  boat?.dispose();boat=null;compass?.dispose();compass=null
  active=false;ui.remove();document.body.classList.remove('roaming');events.abort()
  unload();ghost.visible=false;keys.clear();stick=[0,0];drag=null;stickID=null
  for(const key of landParts)w.geo[key].visible=true
  w.sun.target.position.set(0,0,0);w.sun.target.updateMatrixWorld()
  w.rain.position.set(0,0,0);actor.shade.visible=true
  cam.fov=normalFov;cam.near=normalNear;cam.updateProjectionMatrix()
  w.exit()
 }
 let normalFov=44,normalNear=cam.near
 function start(onLeave=null){
  if(active||state?.end&&!onLeave)return
  leaveVisit=onLeave;walked=false
  active=true;events=new AbortController()
  ui=document.createElement('section');ui.id='roam'
  ui.innerHTML=`
   <div class="roamTop"><div><div class="roamTag"><b id="timeRoam"></b><button id="compass" aria-haspopup="dialog"></button></div><div id="supplies"></div></div>
    <div class="roamBtns">${onLeave?'':'<button id="wildCamera" aria-label="近くの生き物を撮影" title="近くの生き物を撮影">'+icon('camera',21)+'</button>'}<button id="guide">操作</button><button id="pov">一人称</button><button id="back">基地に戻る</button></div>
   </div>
   <div id="cross" aria-hidden="true">${icon('plus',22)}</div>
   <div id="roamInfo"></div>
   <div id="stick"><i></i></div>
   <div id="roamButtons"><button id="torchSwitch" hidden>松明</button><button id="fish" hidden>釣り</button><button id="turnPiece" hidden>回転</button><button id="echo">やまびこ</button><button id="jump">ジャンプ</button><button id="use">採集</button></div>
   <div class="roamBottom"><div class="tips"><button id="stoneId" hidden></button><span id="modeTip"></span><span>WASD 移動　ドラッグ 視点　Space ジャンプ　E 決定</span></div><div id="belt"></div></div>
   <div class="paper" id="walkGuide" hidden><h2>自由探索</h2>
   <p>Hで操作表示を隠せます。WASD・矢印キー・左のパッドで移動。Shiftで走り、Spaceでジャンプ。ドラッグで見回し、Vで一人称と三人称を切り替えます。</p>
   <p>採集モードで草花・樹木・虫をタップすると観察と撮影ができます。食材や食用きのこは撮影せずにそのまま採集できます。Cキーで近くの被写体を選べます。「採集」の「写真図鑑」で見返せます。</p>
    <p>コンパスで行き先を選び、矢印を上に向けて前進します。「採集」で木や植物、岩に近づいてE。湿った土でミミズを掘れば水辺で釣りもできます。採集で時間が進みます。</p>
   <p>数字キーや下の道具欄で部材を選択。地面や部材の側面・上面をクリックして連結します。一人称では中央の＋を狙います。Rで回転、右クリックで撤去。材料は回収できます。</p>
   <p>敷地の外で掘った土は盛土に使えます。穴を狙えば埋め戻せます。探索中の建物は基地にも残ります。Escで基地に帰れます。</p>
   <button id="visitors">この基地に招待</button><button id="return">出発地点へ移動</button><button id="guideClose">閉じる</button></div>`
  document.body.append(ui);document.body.classList.add('roaming')
  CampBGM.action()
  q('fish').insertAdjacentHTML('afterend','<button id="digBait" hidden>ミミズ</button>')
  compass=TrailCompass(ui,position,props,plantAt,()=>({state,guest:!!leaveVisit}),()=>{
   keys.clear();stick=[0,0];drag=null
   if(!leaveVisit)choose('hand')
  })
  first=false;tool='hand';stone=0;walking=0;normalFov=cam.fov;cam.fov=60;cam.updateProjectionMatrix()
  position.set(0,0,0);restore(state);spawn();stream();yaw=.08;tilt=.37;face=PI
  if(leaveVisit){
   Farm.offerButton(ui,state.seedOffer)
   if(state.friendVisit){
    const dx=position.x-state.friendVisit.x,dz=position.z-state.friendVisit.z
    if(hypot(dx,dz)>.3){
     // Face the actual host on arrival. A slight offset keeps both visible.
     face=Math.atan2(-dx,-dz)
     yaw=Math.atan2(dx,dz)+Math.min(.38,1.3/hypot(dx,dz))
    }
   }
   // In a live paired visit the actual camper is drawn by FriendAvatar.
   // Keep the scripted host for ordinary invites and visits while away.
   if(!state.friendVisit)together=VisitLife(w,state,ui,position,(x,z)=>{
    const y=ground(x,z),check=clearance(x,z,y)
    if(check.blocked||check.ceiling<check.base+1.76||check.base<waterY())return null
    return check.base
   })
   q('timeRoam').textContent='訪問中　'+Game.maps[state.map][0]
   q('back').textContent=s?'自分の基地へ':'タイトルへ'
   q('walkGuide').innerHTML='<h2>基地を訪問中</h2><p>スティックかWASDで歩き、ドラッグで見回せます。Vで一人称、Spaceでジャンプ。</p><p>招待時のアバターと交流できます。会話・食事・対戦はこの端末での演出です。歩き出すと交流を終えます。</p><button id="return">入口へ移動</button><button id="guideClose">閉じる</button>'
   if(state.friendVisit)q('walkGuide').querySelector('p+p').textContent='友だちの基地を散歩できます。建築・採集はできません。'
  }
  const listen=(o,k,fn)=>o.addEventListener(k,fn,{signal:events.signal})
  const locked=()=>document.body.classList.contains('watching')||!!document.querySelector('dialog[open]')
  listen(ui,'click',e=>{
   const b=e.target.closest('button');if(!b||locked())return
   if(b.dataset.together&&together){keys.clear();stick=[0,0];together.start(b.dataset.together)}
   else if(b.dataset.item)choose(b.dataset.item)
   else command(b.id==='guideClose'?'guide':b.id)
  })
  listen(window,'keydown',e=>{
   if(locked()||e.defaultPrevented||e.metaKey||e.altKey||e.ctrlKey)return
   if(!q('walkGuide').hidden){if(e.key==='Escape')command('guide');return}
   if(leaveVisit&&e.key==='Escape'){command('back');return}
   keys.add(e.code)
   if(['Space','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code))e.preventDefault()
   if(e.repeat)return
   if(e.code.startsWith('Digit'))choose(tools[(+e.key+9)%10])
   if(e.code==='Space')leap()
   if(e.code==='KeyE'&&!document.body.matches('.quiet,.photoMode'))performUse()
   if(e.code==='KeyV')command('pov')
   if(e.code==='KeyF')command('torchSwitch')
   if(e.code==='KeyR')command('turnPiece')
   if(e.key==='Escape'){e.preventDefault();command('back')}
  })
  listen(window,'keyup',e=>keys.delete(e.code));listen(window,'blur',()=>{keys.clear();stick=[0,0]})
  const point=e=>cursor.set(e.clientX/innerWidth*2-1,1-2*e.clientY/innerHeight)
  // Pinch zooms the follow camera. Two fingers never place, break or pick up.
  const fingers=TwoFinger.create()
  listen(canvas,'pointerdown',e=>{
   if(locked()||!q('walkGuide').hidden)return
   fingers.down(e);canvas.setPointerCapture(e.pointerId)
   drag=fingers.count===1?{x:e.clientX,y:e.clientY,yaw,tilt,move:false,id:e.pointerId}:null
  })
  listen(canvas,'pointermove',e=>{
   if(!first)point(e)
   const g=fingers.move(e)
   if(fingers.count>1){if(g&&!ZoomLock.fixed&&!locked())distance=clamp(distance/g.scale,2.4,10);return}
   if(drag&&drag.id===e.pointerId){
    const x=e.clientX-drag.x,y=e.clientY-drag.y
    if(hypot(x,y)>4)drag.move=true
    if(drag.move){yaw=drag.yaw-x*.006;tilt=clamp(drag.tilt+y*.005,-1.1,1.42)}
   }
  })
  listen(canvas,'pointerup',e=>{
   const multi=fingers.busy();fingers.up(e)
   if(drag&&!multi&&!drag.move&&!locked()&&!document.body.matches('.quiet,.photoMode')){
    if(!first)point(e)
    if(e.button===2){const prev=tool;tool='erase';modify();tool=prev;updateButtons()}
    else if(tool!=='hand')modify()
    else if(near)collect()
   }
   // The finger left after a pinch turns the view again, from where it is.
   const p=fingers.first();drag=fingers.count===1&&p?{x:p[0],y:p[1],yaw,tilt,move:true,id:fingers.firstId()}:null
  })
  listen(canvas,'pointercancel',e=>{fingers.up(e);drag=null})
  listen(canvas,'lostpointercapture',e=>{fingers.up(e);if(!fingers.count)drag=null})
  listen(canvas,'contextmenu',e=>e.preventDefault())
  listen(canvas,'wheel',e=>{if(!ZoomLock.fixed&&!locked())distance=clamp(distance+e.deltaY*.004,2.4,10)})
  const pad=q('stick')
  function steer(e){
   if(e.pointerId!==stickID)return
   const r=pad.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2
   const k=max(r.width*.31,hypot(x,y))
   stick=[x/k,y/k];pad.firstChild.style.transform='translate('+stick[0]*74+'%,'+stick[1]*74+'%)'
  }
  listen(pad,'pointerdown',e=>{stickID=e.pointerId;pad.setPointerCapture(stickID);steer(e)})
  listen(pad,'pointermove',steer)
  listen(pad,'lostpointercapture',()=>{stickID=null;stick=[0,0];pad.firstChild.style.transform=''})
 }
 return {frame,start,sync,restore,stop,earth,surface,waterY,follow,setTrail,campsite,onRock,trimGrass,
  view:()=>({az:yaw,el:tilt,d:distance,first}),
  get steep(){return !first&&tilt>=1},
  resetTilt(){tilt=.37;drag=null},
  firstView(value){if(first!==value){first=value;updateButtons()}},
  moveView(dx,dy,zoom){yaw-=dx*.006;tilt=clamp(tilt+dy*.005,-1.1,1.42);distance=clamp(distance+zoom*.004,2.4,10)},
  get trees(){return [...props.values()].filter(p=>['wood','bamboo','stone'].includes(p.k)&&hypot(p.x,p.z)<14).map(p=>[p.x,p.z])},
  showCanopy(visible){
   canopyVisible=visible
   for(const mesh of batches)mesh.visible=visible&&mesh.count>0
   for(const tile of tiles.values())if(tile.children[1])tile.children[1].visible=visible
   if(w.geo.grass)w.geo.grass.visible=visible
  },
  cameraRocks:()=>outcrops,treeSubjects:()=>trees,nearbyTrees,treePlan,treeRoute,hideTree,foodSubjects:()=>foods,foodPlan,
  detourPlan:(item,start)=>pickingRoute(item,start,true),lifted:key=>lifted.has(key),
  canStudy:()=>!active||tool==='hand'&&q('walkGuide').hidden,
  standStill(){keys.clear();stick=[0,0];drag=null;stickID=null;if(active)q('stick').firstChild.style.transform=''},
  get active(){return active}}
}
