// Field-guide specimens. Descriptions refer only to the models in this game.
function Fungi({scene,ground,cam,onRoad}){
 const T=THREE,{sin,cos,PI,abs,min,max,hypot,floor}=Math,tau=2*PI
 const catalog=[
  ['shiitake','シイタケ','森の朽ち木に並ぶ、幅の広い茶色の傘。表面には淡い細かな割れ目が走る。'],
  ['nameko','ナメコ','湿った木に寄り添う小さな群れ。丸いあめ色の傘が光を映す。'],
  ['hiratake','ヒラタケ','倒木の横に重なる灰色の扇。裏側の白っぽいひだが付け根へと集まる。'],
  ['maitake','マイタケ','林の奥の古い木を覆うように、波打つ小さな扇が幾重にも広がる。'],
  ['enoki','エノキタケ','涼しい林で見かける細い束。黄褐色の傘の下に、根元の暗い柄が伸びる。'],
  ['shimeji','ブナシメジ','切り株に寄り集まる薄茶色の傘。白い柄は下に向かうほど太い。'],
  ['kikurage','キクラゲ','谷の湿った朽ち木に付く、つやのある褐色のひだ。縁が耳のように折れ曲がる。'],
  ['tamagotake','タマゴタケ','林床にのぞく赤から橙色の傘。黄色い柄の根元を白い袋が包む。'],
  ['benitengu','ベニテングタケ','山の木陰で目立つ赤い傘。白い粒が散り、柄には白い襟がある。'],
  ['tsukiyo','ツキヨタケ','暗い森の倒木に並ぶ茶褐色の扇。裏を向くと淡いひだが見える。'],
  ['murasakishimeji','ムラサキシメジ','木の下に集まる淡紫色の傘。縁は丸く、柄にも薄紫の色が残る。'],
  ['matsutake','マツタケ','乾いた高台の林床にまれに顔を出す。太い柄と丸い傘に濃い茶の筋が走る。'],
  ['bracket','ヒイロタケの仲間','暖かい森の枯れ木を彩る朱色の棚。傘の裏は細かな孔で覆われている。']
 ].map(([id,name,description],i)=>({id:'fungus-'+id,name,description,rare:i===11,foodId:i<7?27+i:i===11?15:null}))
 // Share the deadwood generator but keep slime moulds out of mushroom
 // picking, the food inventory and the fungi page of the photo album.
 const firstSlime=catalog.length
 for(const [id,name,latin,description] of [
  ['wolf','マメホコリの仲間','Lycogala sp.','朽ち木の上の桃色の粒。若いときは鮮やかで、成熟すると褐色に変わる。'],
  ['rust','サビムラサキホコリ','Stemonitis axifera','光沢のある黒い柄の先に、さび色の細長い筒が集まる。'],
  ['ash','シロウツボホコリ','Arcyria cinerea','淡い灰色の小さな房。細い柄の先に、先細りの袋が並ぶ。']
 ])catalog.push({id:'slime-'+id,name,latin,description,habitat:'変形菌・湿った朽ち木（拡大表示）',rare:true})
 const models=new Map(),root=new T.Group()
 root.name='Fungi';scene.add(root)
 // The cap's coloured surface and the log share one indexed mesh. Smooth
 // normals stop at the rim so the pale gills retain their narrow creases.
 function model(k){
  if(models.has(k))return models.get(k)
  let n=(k+1)*104729
  const rand=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
  const points=[],colors=[],faces=[],C=c=>new T.Color(c)
  const blend=(a,b,t)=>C(a).lerp(C(b),t)
  function point(p,c,f=1){
   const color=C(c)
   points.push(...p);colors.push(color.r*f,color.g*f,color.b*f)
   return points.length/3-1
  }
  function face(a,b,c){faces.push(a,b,c)}
  function link(a,b,closed=true){
   for(let j=0;j<(closed?a.length:a.length-1);j++){
    const t=(j+1)%a.length
    face(a[j],a[t],b[j]);face(a[t],b[t],b[j])
   }
  }
  const ring=(count,fn)=>Array.from({length:count},(_,i)=>fn(i*tau/count,i))
  function dot([x,y,z],r,c){
   const foot=ring(5,a=>point([x+r*cos(a),y-r*.15,z+r*sin(a)],c,.79))
   const top=point([x,y+r*.75,z],c,1.12)
   for(let j=0;j<5;j++)face(foot[j],foot[(j+1)%5],top)
  }
  function log(){
   const r=.119,h=.058,edges=20
   const bark=(a,t,s=1)=>{
    const d=r*s*(1+.045*cos(7*a+t)+.062*sin(5*a))
    return [.68*t-.34+.013*cos(3*a),h+d*cos(a)+.024*t,d*sin(a)]
   }
   let prev
   for(let i=0;i<=4;i++){
    const row=ring(edges,(a,j)=>point(bark(a,i/4),[0x472f26,0x664b38,0x543c2c,0x3c291e][j%4],.84+.19*rand()))
    if(i)link(prev,row)
    prev=row
   }
   for(const t of [0,1]){
    prev=null
    for(const [s,c] of [[1,0x36251c],[.83,0x593928],[.72,0xb88956],[.54,0x89633c],[.48,0xd29e5c],[.21,0xab784f],[.02,0x60422f]]){
     const row=ring(edges,a=>point(bark(a,t,s),c,.77+rand()*.27))
     if(prev)link(prev,row)
     prev=row
    }
   }
   // Moss, longitudinal fissures and ragged splinters at the ends.
   for(let j=0;j<32;j++){
    const a=rand()*3.4-1.7,t=rand()*.72
    face(point(bark(a,t,1.04),0x271e19),point(bark(a+.064,t+.046,1.08),0x40271d),point(bark(a+.04,t+.28,1.06),0x251c17))
    if(j%2)dot(bark(a,t+.19,1.05),.015+.018*rand(),j%3?0x56642a:0x72823c)
   }
   if(k>=firstSlime)colonies(bark)
  }
  function colonies(bark){
   // Match the local slope of the log. Three distinct profiles, from
   // young round fruiting bodies to stalked, finely ridged sporangia.
   const wolf=k===firstSlime,rust=k===firstSlime+1
   const steps=wolf?[[0,.42],[.12,.84],[.38,1],[.67,.94],[.92,.47],[1,.02]]:
    rust?[[0,.28],[.37,.21],[.41,.86],[.53,1],[.94,.95],[1,.14]]:
    [[0,.2],[.24,.17],[.29,.93],[.42,1],[.77,.76],[.96,.4],[1,.06]]
   const count=wolf?15:rust?44:32
   for(let i=0;i<count;i++){
    const angle=i*2.4,dist=Math.sqrt((i+.4)/count)
    const t=.47+.275*dist*cos(angle),a=.60*dist*sin(angle)
    const [x,y,z]=bark(a,t)
    const h=(wolf?.054:rust?.119:.074)*(.68+.41*rand())
    const width=(wolf?.025:rust?.008:.009)*(.77+.31*rand())
    const tone=wolf?blend(0xfa695d,0xffb1a0,rand()):rust?blend(0x7e2817,0xea8042,rand()):blend(0xabaaa3,0xfff9ed,rand())
    const lean=.16*(rand()-.5)+cos(angle)*dist*.24
    let last
    for(const [u,v] of steps){
     const shade=wolf||u>.37||!rust&&u>.24?tone:rust?0x28161c:0x807260
     const row=ring(wolf?10:7,(phi,j)=>{
      const r=v*width*(.91+.14*rand())
      return point([x+lean*u*h+r*cos(phi),y-.009+cos(a)*u*h-r*sin(a)*sin(phi),
       z+sin(a)*u*h+r*cos(a)*sin(phi)],shade,(.62+.54*u)*(j%2?.9:1.04))
     })
     if(last)link(last,row)
     last=row
    }
   }
  }
  const cream=0xffeac1,ivory=0xfff3dc
  const palette={
   // Centre, margin, underside, stalk and base.
   0:[0x4c291d,0xa46a3d,0xf0dec2,0xd6b486,0x714a2b],
   1:[0xaf4407,0xfbb948,0xffcf7b,0xfab75b,0x7d3613],
   4:[0x954517,0xe59c37,cream,0xfed18b,0x532112],
   5:[0x60402c,0xb39770,ivory,ivory,0xb59370],
   7:[0xba1606,0xff850c,0xffbb24,0xf6ac26,0xe8850d],
   8:[0x9e080c,0xfa3416,ivory,ivory,0xc8bca8],
   10:[0x77568f,0xc19dda,0xc393e6,0xcdb5eb,0x895990],
   11:[0x6b351b,0xbd8654,cream,0xebc99c,0xa16a3f]
  }
  function umbrella(x,z,y,r,h,bulge,stemR){
   const [heart,margin,under,stalk,base]=palette[k],phase=tau*rand()
   const skinny=k===1||k===4||k===5
   const count=skinny?16:32,tilt=.19*sin(phase)+x*.55,tiltZ=.19*cos(phase)+z*.61
   const axis=(u,v,lift)=>[x+u,y+h+lift-tilt*u-tiltZ*v,z+v]
   // A curved stem with longitudinal fibres. Mushroom clusters converge at the base.
   const section=(a,t,width)=>{
    const bend=(1-t)*.54
    return [x*(1-bend)+stemR*width*cos(a),y+h*t,z*(1-bend)+stemR*width*sin(a)]
   }
   let last
   for(const [t,w] of [[0,1.2],[.16,1.14],[.63,.76],[.9,.69],[1.04,.91]]){
    const row=ring(skinny?8:14,(a,j)=>point(section(a,t,w),blend(base,stalk,min(1,t*1.5)),.9+.14*cos(j*2.5)))
    if(last)link(last,row)
    last=row
   }
   if(k===7||k===8){
    for(const [t,w,dy,d] of [[.24,1.55,-.23,1.29],[.68,1.63,.12,.71]]){
     const color=t<.5?ivory:stalk
     const rim=ring(21,a=>point(section(a,t+.024*sin(a*7),w),color))
     link(rim,ring(21,a=>point(section(a,t+dy,d),color,.76)))
    }
   }
   if(k===11)for(let i=0;i<34;i++){
    const a=rand()*tau,t=.03+.69*rand(),w=1.28-t*.6
    face(point(section(a,t,w),base),point(section(a+.21,t+.018,w),0x6b432e),point(section(a-.08,t+.22,w-.095),0xaa754d))
   }
   const shape=(t,a,lift=0)=>{
    const d=r*t*(1+.027*sin(a*3+phase)+.015*sin(a*7+phase))
    const mound=bulge*max(0,1-t*t)**(k===7?.88:.57)
    const ripple=(.03*sin(a*5+phase)+.019*cos(a*8))*r*t*t
    return axis(d*cos(a),d*sin(a),mound+ripple+lift)
   }
   last=null
   for(const t of [.008,.28,.58,.81,.947,1]){
    const row=ring(count,(a,j)=>point(shape(t,a),blend(heart,margin,t**1.6),
     (k===5?.72+.46*rand():.89+.19*rand())*(k===11?1+.18*sin(j*2.43):1)))
    if(last)link(last,row)
    else{
     const center=point(shape(0,0),heart)
     for(let j=0;j<count;j++)face(center,row[(j+1)%count],row[j])
    }
    last=row
   }
   const lip=ring(count,a=>point(shape(.995,a,-r*.096),blend(margin,under,.28)))
   link(last,lip)
   const lower=(t,a,lift=0)=>axis(r*t*cos(a),r*t*sin(a),r*(-.087+.035*t)+lift)
   const collar=ring(count,a=>point(lower(.14,a),under,.71))
   link(lip,collar)
   // Each gill has a dark root and a projecting edge on the underside.
   for(let j=0;j<count;j++){
    const a=tau*j/count,inner=j%2?.19:.39
    const edge=point(lower(.68,a,-r*.135),under)
    const p=point(lower(inner,a,-r*.038),under,.71),q=point(lower(.975,a,-r*.052),under)
    for(const side of [-1,1]){
     const mid=point(lower(.68,a+side*.066,-r*.018),under,.61)
     face(p,mid,edge);face(edge,mid,q)
    }
   }
   if(k===8)for(let j=0;j<38;j++){
    const t=.93*Math.sqrt((j+.5)/38),a=2.4*j
    dot(shape(t,a,.001),r*(.036+rand()*.056),ivory)
   }
   if(k===0||k===11||k===7)for(let j=0;j<40;j++){
    const a=tau*j/40,t=k===7?.825:.28+.53*rand()
    const l=k===7?.16:.18*rand()+.072
    const c=k===0?0xf7d6a8:k===7?0xbe4b0b:0x5b2e1b
    face(point(shape(t,a,.004),c),point(shape(t+l*.45,a+.045,.005),c),point(shape(min(.993,t+l),a-.015,.003),c))
   }
  }
  // Bracket fungi and wood ears grow sideways. A folded fan has distinct
  // upper and lower surfaces joined along the scalloped margin.
  function fan(x,y,z,az,r,tilt){
   const ear=k===6,bunch=k===3,n=bunch?11:20
   const edge=k===12?0xff8238:k===2?0xcab9ab:bunch?0xbca282:ear?0x934637:0xbe7339
   const base=k===12?0xb92613:k===2?0x82766e:bunch?0x55463c:ear?0x391821:0x65311b
   const under=k===12?0xe24618:ear?0x602522:k===9?0xebdcaa:0xffefd4
   const at=(i,t,depth=0)=>{
    const a=(i/n-.5)*(ear?4.2:bunch?1.98:2.73)
    const d=r*t*(1+.104*sin(6*a+az)+.042*sin(11*a))
    const cup=ear?.52*t*t:.15*t**3
    const folds=t*t*(ear?.25:.085)*cos(a*4.6+az)
    return [x+cos(az+a)*d,y+r*(cup+folds+t*tilt-depth),z+sin(az+a)*d]
   }
   const span=fn=>Array.from({length:n+1},(_,i)=>fn(i))
   const joint=(t,w)=>ring(7,a=>point([x*t+w*cos(a),.105+(y-.105)*t,z*t+w*sin(a)],blend(base,under,t*.53)))
   link(joint(0,.042),joint(1,.028))
   let prev
   for(const t of [.018,.32,.65,.9,1]){
    const row=span(i=>point(at(i,t),blend(base,edge,t*t),.87+.21*rand()))
    if(prev)link(prev,row,false)
    prev=row
   }
   const rim=span(i=>point(at(i,1,.053),under,.87))
   link(prev,rim,false);prev=rim
   for(const t of [.81,.45,.018]){
    const row=span(i=>point(at(i,t,.11),under,.64+t*.28))
    link(prev,row,false);prev=row
   }
   if(k===2||k===9)for(let i=0;i<n;i++){
    const a=point(at(i,.06,.13),under,.79),b=point(at(i,.97,.07),under)
    for(const d of [-.28,.28])face(a,b,point(at(i+d,.59,.17),under,.66))
   }
  }
  if(k<7||k===9||k===12||k>=firstSlime)log()
  if(k===0){
   umbrella(-.13,.015,.15,.193,.166,.082,.035)
   umbrella(.173,-.028,.146,.132,.113,.066,.032)
  }else if(k===1||k===4||k===5){
   for(let j=0;j<(k===4?12:9);j++){
    const a=j*2.4,d=Math.sqrt(j)*.088,high=k===4?.276:k===5?.195:.152
    const r=(k===4?.069:.087)*(.81+rand()*.37)
    umbrella(cos(a)*d,sin(a)*d*.75,.147,r,high*(1.2-.04*j)+rand()*.041,r*(k===4?.39:.71),k===4?.012:k===5?.027:.018)
   }
  }else if(k===2||k===9||k===12){
   for(let j=0;j<7;j++){
    const a=j*2.4
    fan(.098*cos(a),.115+j*.025,.035*sin(a),a,.28-.012*j,.11+rand()*.23)
   }
  }else if(k===3){
   for(let j=0;j<22;j++){
    const a=j*2.4,f=j/22
    fan(.1*cos(a)*(1-f),.098+f*.192,.053*sin(a)*(1-f),a,.242-f*.129,.26+f*.47)
   }
  }else if(k===6){
   for(let j=0;j<8;j++){
    const a=j*2.4
    fan(.166*cos(a),.13+j*.009,.073*sin(a),a,.124+.05*rand(),.02+rand()*.34)
   }
  }else if(k===7||k===8){
   umbrella(-.06,.018,-.024,.175,.39,k===7?.148:.097,.041)
   umbrella(.149,-.099,-.016,.084,.163,.079,.026)
  }else if(k===10){
   umbrella(-.126,.055,-.022,.15,.25,.042,.035)
   umbrella(.116,-.073,-.01,.137,.185,.062,.039)
   umbrella(.138,.155,-.016,.09,.124,.051,.029)
  }else if(k===11){
   umbrella(-.058,0,-.046,.154,.31,.093,.074)
   umbrella(.141,-.037,-.036,.091,.181,.09,.053)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(faces);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere()
  const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:k===1||k===6||k===firstSlime?.27:.8})
  const shape={geometry:g,material}
  models.set(k,shape)
  return shape
 }
 const active=new Map()
 let signature='',visibleItems=[],showing=false
 function reset(){
  signature='';visibleItems=[];active.clear();root.clear()
 }
 function species(area,d,h,canopy,u){
  const pick=choices=>choices[floor(u*choices.length)]
  if(area===1||area===3)return u<(d<40?.68:.37)?6:12
  if(area===0&&d>75&&h>28&&canopy>.15&&u<.015)return 11
  if(d<48)return pick([1,1,2,4,6,6,10])
  if(canopy>.28)return pick([0,0,1,2,3,3,4,5,6,8,9,10])
  if(h>45)return pick([4,5,0,8,8,10,3])
  return pick([0,2,3,4,5,7,8,10])
 }
 function refill(at,area,state,waterY,ultra){
  const seed=Field.seed||0,site=state?.site,x0=site?.x||0,z0=site?.z||0
  const xx=Math.round(at.x),zz=Math.round(at.z),range=ultra?10.42:8.49
  const period=Game.season(state)
  const zone=[area,period,seed,x0,z0,xx,zz,range,waterY,state?.pieces?.length,state?.layout?.length].join('/')
  if(zone===signature)return
  signature=zone
  const seen=new Set(),camp=hypot(xx,zz)<range+9
  const stations=camp&&site&&typeof Resources!=='undefined'&&state.built?Resources.nearby(state):[]
  const garden=camp&&typeof Layout!=='undefined'?state?.layout||[]:[]
  const pieces=state?.pieces?.filter(p=>abs(p.x-xx)<range+1&&abs(p.z-zz)<range+1)||[]
  const flowers=scene.getObjectByName('Wildflowers')?.children||[]
  // Grow at the corners of Botany's regional cells. The smaller viewing radius
  // guarantees that every neighbouring flower is already in the scene.
  const step=3.32
  for(let i=floor((x0+xx-range)/step);i<=floor((x0+xx+range)/step)+1;i++)
   for(let j=floor((z0+zz-range)/step);j<=floor((z0+zz+range)/step)+1;j++){
    let hash=Math.imul(i,2246822519)^Math.imul(j,3266489917)^Math.imul(area+1,1376312589)^seed
    const rand=()=>{
     hash=(hash+0x6d2b79f5)|0
     let a=Math.imul(hash^(hash>>>15),hash|1)
     a^=a+Math.imul(a^(a>>>7),a|61)
     return ((a^(a>>>14))>>>0)/4294967296
    }
    const X=i*step+(rand()-.5)*.16,Z=j*step+(rand()-.5)*.16,x=X-x0,z=Z-z0
    const r=hypot(x,z)
    if(hypot(x-xx,z-zz)>range||r<3.08||max(abs(X),abs(Z))>499)continue
    const [river,lake]=Field.waterInfo(area,X,Z),d=min(river,lake)
    if(d<3.5||area===1&&river<33)continue
    const canopy=Field.canopyAt(area,X,Z)
    const likelihood=canopy>.25?.38:d<52?.32:canopy>-.36?.245:.16
    // Thin the existing sites with the same draw. Surviving clusters keep
    // their key, species and shape, including harvest timers in old saves.
    const density=.34*(likelihood+(r<6?.085:0))*(area===0?(period===2?1.45:1):period>=2?.38:1)
    const roll=rand(),slime=roll>density
    // Only vacant sites, in the shaded valleys of the Japanese map.
    // Independent of the camera and clock, never replacing a food spawn.
    if(slime&&(area!==0||period===3||d>75||canopy<.04||roll<(period===1?.971:.985)))continue
    if(onRoad?.(x,z))continue
    if(flowers.some(o=>(o.position.x-x)**2+(o.position.z-z)**2<.79**2))continue
    if(stations.some(p=>(p.x-x)**2+(p.z-z)**2<.72**2))continue
    if(r<8&&(typeof Layout!=='undefined'&&Layout.onRock(site,x,z)||garden.some(p=>{
     const [w,d]=Layout.dimensions(p)
     return abs(x-p.x)<w*.5+.34&&abs(z-p.z)<d*.5+.34
    })))continue
    const y=ground(x,z)
    if(!Number.isFinite(y)||y<waterY+.084||pieces.some(p=>abs(p.y-y)<.94&&abs(p.x-x)<.64&&abs(p.z-z)<.64))continue
    const key=(slime?'slime:':'fungus:')+seed+':'+area+':'+i+':'+j
    const existing=active.get(key)
    if(existing){seen.add(key);existing.object.position.set(x,y,z);continue}
    const k=slime?firstSlime+floor(3*rand()):species(area,d,Field.height(area,X,Z),canopy,rand())
    const scale=.91+rand()*.32,angle=rand()*tau
    // Thin only common edible clumps, after the original shape draws so
    // rare matsutake and photographic specimens keep their exact sites.
    if(catalog[k].foodId!=null&&!catalog[k].rare&&rand()>.38)continue
    seen.add(key)
    const {geometry,material}=model(k),object=new T.Mesh(geometry,material)
    object.position.set(x,y,z);object.rotation.y=angle
    object.name=catalog[k].id;object.scale.setScalar(scale);object.receiveShadow=true
    root.add(object)
    const offset=slime?.21*scale:geometry.boundingBox.max.y*scale*.54
    const radius=slime?.215*scale:max(offset*1.17,geometry.boundingSphere.radius*scale)
    active.set(key,{...catalog[k],key,object,offset,radius})
   }
  for(const [key,item] of active)if(!seen.has(key)){
   item.object.removeFromParent();active.delete(key)
  }
 }
 function frame({at,area,state,waterY=-Infinity,visible=true,ultra}){
  root.visible=showing=!!visible&&area!==2
  if(!showing)return
  refill(at,area,state,waterY,ultra)
  // A pickup or regrowth can happen without a camera move. The key contains
  // only regional coordinates, so moving camp never grants a duplicate pickup.
  visibleItems=[]
  for(const item of active.values()){
   item.object.visible=!(state?.picked?.[item.key]>(state?.turn||0))
   if(item.object.visible)visibleItems.push(item)
  }
  const distance=({object:{position:p}})=>(p.x-at.x)**2+(p.z-at.z)**2
  visibleItems.sort((a,b)=>distance(a)-distance(b))
 }
 function specimen(id){
  const k=catalog.findIndex(e=>e.id===id);if(k<0)return null
  const {geometry,material}=model(k),root=new T.Mesh(geometry,material)
  root.receiveShadow=true
  return {root,size:geometry.boundingSphere.radius,lift:0,dispose(){root.removeFromParent()}}
 }
 return {specimen,frame,reset,subjects:()=>showing?visibleItems:[],catalog}
}
