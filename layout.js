// Coordinates are in metres. A quarter turn is clockwise on the plan.
const Layout=(()=>{
 // Keep the old 19.8 m milestone. A fully widened plot is 28 m square.
 const slopeRadius=7,stages=[7,8,9,9.9,11,12,13,14]
 let current=7
 function extent(site){
  if(site===undefined)return current
  const r=+site?.radius
  return r>7?Math.min(stages.at(-1),r):7
 }
 function use(site){current=extent(site||null);return current}
 const finds=typeof Salvage!=='undefined'?Salvage:typeof require==='function'?require('./salvage.js'):null
 const rare=finds?.catalog||{tv:['ブラウン管テレビ',.85,.65],microwave:['電子レンジ',.66,.48],radio:['ラジオ',.48,.26]}
 const recovered=Object.keys(rare)
 const components=['staves','plantRope','weave','iron']
 // Append workshop entries to the stable option order. Materials listed
 // here use finished planks, with separate costs for bindings and weaving.
 const workshop={
  slatCounter:['屋台キッチン',2,.95,14,{plantRope:1}],timberSink:['手桶の流し台',1.3,.9,7,{staves:1}],
  jarShelf:['保存食の戸棚',1.2,.55,9],herbRail:['山菜の干し棚',1.6,.65,5,{plantRope:2}],
  clothesLine:['ロープ物干し',2.4,.95,5,{plantRope:2}],bootStand:['靴の乾燥台',1.1,.65,4],
  sawBench:['大工の作業台',1.8,.8,8],gearBoard:['工具掛け作業台',1.5,.85,12],
  campDiner:['耳付きの食卓',2,.9,10],spoolDesk:['丸太の小卓',.85,.85,4],
  canvasSeat:['編み込みチェア',.85,.9,5,{weave:1}],canopyBench:['日よけベンチ',2.1,1.1,15,{weave:2,plantRope:1}]
 }
 const workshopTypes=Object.keys(workshop)
 // Made with iron plates from scrap (Dec 31). Appended after every older piece.
 const ironwork={
  fireStove:['屋根付きの焚き火コンロ',1.7,1.7,{wood:6,stone:8,iron:1,unique:true}],
  ironTable:['鉄のテーブル',1.5,.9,{wood:3,iron:1}],ironGriddle:['焚き火の鉄板',1.15,.75,{wood:2,iron:1}],
  woodStove:['薪ストーブ',.75,.65,{wood:2,iron:2}],ironLantern:['ランタンスタンド',.8,.45,{wood:1,iron:1}]
 }
 const ironTypes=Object.keys(ironwork)
 // Cloth, cane and woven pieces (user's ask, Jan 1). Appended after the iron.
 // Tarps of other shapes, woven foot mats, a reclining chair and a screen.
 const cloth={
  recliner:['リクライニングチェア',.75,1.45,{wood:7,weave:1,plantRope:1}],
  hexaTarp:['ヘキサタープ',4.4,3.6,{wood:6,weave:3,plantRope:2}],
  rectaTarp:['レクタタープ',4.2,3,{wood:7,weave:3,plantRope:2}],
  wingTarp:['ウイングタープ',3.2,3.2,{wood:3,weave:2,plantRope:2}],
  matCheck:['編みマット・市松',1,.65,{wood:0,weave:1,plantRope:1}],
  matArrow:['編みマット・矢羽根',1.2,.6,{wood:0,weave:1,plantRope:1}],
  matWave:['編みマット・さざ波',.9,.9,{wood:0,weave:1,plantRope:1}],
  partition:['パーテーション',1.8,.4,{wood:5,weave:2}]
 }
 const clothTypes=Object.keys(cloth)
 // Everything stretched overhead. roof and tarp keep their old rules; the
 // newer shapes say where their poles stand and which part of the ground
 // they keep dry (local metres, before turning).
 const flies={
  hexaTarp:{poles:[[-2.05,0],[2.05,0]],shade:[3.4,3],height:2.3},
  rectaTarp:{poles:[[-1.95,-1.35],[1.95,-1.35],[-1.95,1.35],[1.95,1.35]],shade:[4,2.8],height:2.2},
  wingTarp:{poles:[[-1.5,0],[1.5,0]],shade:[2.2,2.2],height:2.4}
 }
 const flyTypes=Object.keys(flies),canopies=['roof','tarp',...flyTypes]
 const canopy=type=>canopies.includes(type)
 // The dry part under a canopy, turned: [x, z, half width, half depth].
 function shade(q){
  const f=flies[q.type]
  if(!f){const [w,d]=dimensions(q);return [q.x,q.z,w/2,d/2]}
  const [w,d]=q.r%2?[f.shade[1],f.shade[0]]:f.shade
  return [q.x,q.z,w/2,d/2]
 }
 // Where the poles of a newer tarp stand, in camp metres.
 const poles=q=>(flies[q.type]?.poles||[]).map(([x,z])=>{const [u,v]=rotate(x,z,q.r||0);return [q.x+u,q.z+v]})
 const spa={
  sauna:{wood:120,stone:48,unique:true},coldBath:{wood:48,stone:36,staves:2,unique:true},
  goemon:{wood:24,stone:24,staves:2,unique:true},hammock:{wood:14,plantRope:3,unique:true},bucket:{wood:2,unique:true},
  vineChair:{wood:8,weave:2},vineShelf:{wood:6,weave:1},vineBed:{wood:12,weave:2},
  ...Object.fromEntries(workshopTypes.map(k=>[k,{wood:workshop[k][3],...workshop[k][4]}])),
  ...Object.fromEntries(ironTypes.map(k=>[k,ironwork[k][3]])),
  ...Object.fromEntries(clothTypes.map(k=>[k,cloth[k][3]]))
 }
 const catalog={...rare,...Object.fromEntries(workshopTypes.map(k=>[k,workshop[k].slice(0,3)])),
  ...Object.fromEntries(ironTypes.map(k=>[k,ironwork[k].slice(0,3)])),
  ...Object.fromEntries(clothTypes.map(k=>[k,cloth[k].slice(0,3)])),
  sauna:['サウナ',4,4],coldBath:['水風呂',2.5,2.5],goemon:['五右衛門風呂',2.5,2.5],hammock:['自立式ハンモック',3.5,1.5],bucket:['雨水バケツ',.5,.5],
  vineChair:['蔦編みのラウンジチェア',1.25,1.25],vineShelf:['蔦の吊り棚',1.75,.75],vineBed:['蔦のデイベッド',2.25,1.25],
  cottage:['コテージ',4,4],tank:['貯水タンク',1,1],shelter:['シェルター',4.5,4],fire:['焚き火',1.7,1.7],logs:['薪置き場',1,1.5],
  stump:['切り株',.9,.9],stove:['コンロ',.5,.5],bed:['寝床',1.7,2.5],
  deck:['板張りの床',2,2],wall:['丸太の壁',2,.25],roof:['小型タープ',2,2],tarp:['大型タープ',4,4],
  table:['テーブル',1.5,1],bench:['ベンチ',1.5,.5],chest:['木箱',1,.75],
  roundTable:['丸テーブル',1.2,1.2],lowTable:['座卓',1.25,.75],longTable:['長机',2.25,.9],
  stool:['丸椅子',.5,.5],campChair:['背付き椅子',.65,.65],armchair:['肘掛け椅子',.85,.8],
  light:['ランタン柱',.5,.5],plant:['花の鉢',.75,.75],farm:['畑',1.75,1.25]
 }
 const shapes=['roundTable','lowTable','longTable','stool','campChair','armchair']
 function paintable(p){
  if(!p)return false
  if(p.type==='custom')return p.blocks.some(b=>!b[3])
  if(spa[p.type])return !spa[p.type].unique
  return shapes.includes(p.type)||['table','bench','chest','light','plant'].includes(p.type)||p.type.startsWith('RF')
 }
 const options=['deck','wall','roof','light','plant','table','bench','chest','custom',...recovered,'farm',...shapes,'tarp','cottage',...Object.keys(spa).filter(k=>k!=='bucket'&&!ironTypes.includes(k)&&!clothTypes.includes(k)),'bucket',...ironTypes,...clothTypes]
 // Timber volumes in m³. Preserve original refund amounts when opening older saves.
 const units=(volume,yieldRatio=.65)=>Math.ceil(volume/(.030*yieldRatio)-1e-10)||0
 const previous={
  deck:2*2*.025+3*2*.05*.08,                       // boards and three joists
  // Eight split 2 m logs. Made cheaper at the user's ask (Dec 30): 10 bundles, was 25.
  wall:10*.030*.65,
  roof:4*2.15*.06**2+2*2*.04**2,                   // tarp poles and ridge supports
  table:1.5*1*.03+4*.72*.07**2+4.5*.035*.06,      // top, legs and apron
  bench:1.5*.5*.035+4*.41*.065**2+3*.05*.06,
  chest:2*(1*.75+1*.52+.75*.52)*.018+4*.75*.04**2,
  light:2*.07**2+.45*.05**2,
  plant:4*.55*.35*.018+.55**2*.018
 }
 const volume={...previous,
  tarp:4*2.24*.081**2+4*4*.06**2+4*.66*.05**2,
  table:1.5*1*.04+4*.72*.08**2+4.5*.04*.07,
  roundTable:Math.PI*.6**2*.04+.7*.16**2+2*1.1*.08*.065,
  lowTable:1.25*.75*.04+4*.34*.075**2+3.5*.04*.06,
  longTable:2.25*.9*.04+6*.76*.085**2+6*.045*.075,
  bench:previous.bench+1.5*.24*.045+2*.55*.08**2,
  stool:Math.PI*.24**2*.06+3*.42*.078**2+1.1*.04**2,
  campChair:.6*.59*.045+2*(.43+.96)*.07**2+.6*.36*.045+2*.52*.06**2,
  armchair:.78*.7*.05+2*(.46+1.05)*.075**2+.78*.48*.052+2*.76*.12*.055+3.1*.06**2
 }
 const origins={shelter:[0,-.75],fire:[-1.5,2.25],logs:[2.75,-.25],stump:[1.5,2.25],stove:[.75,2],bed:[0,0]}
 // The tent belongs to the camper, and can only be deployed at one spot.
 const tentHere=s=>(typeof Game!=='undefined'?Game:require('./game.js')).hasTent(s)
 function packTent(a){
  const home=a.find(p=>p.folding)
  if(!home)return
  const bed=a.find(p=>p.type==='bed'&&!p.detached)
  if(bed)Object.assign(bed,absolute(a,bed),{detached:true})
  a.splice(a.indexOf(home),1)
  return home
 }
 function toggleTent(s){
  if(!s.bag.includes(11))return 'テントを持っていません'
  const a=initial(s)
  if(tentHere(s)){
   s.lastPitch=packTent(a)
   s.tentAt=-1
  }else{
   if((s.tentAt??0)!==-1)return '設営中の拠点で先にテントをたたんでください'
   if(s.built.includes(0))return '木組みのシェルターがある拠点には張れません'
   const p={type:'shelter',folding:true,x:s.site?.loft ? .75 : 0,z:-.75,r:0,...s.lastPitch}
   const obstacles=[]
   for(const piece of s.pieces||[]){
    const {x,z}=piece
    if(piece.y<-.1)continue
    // Loose parts also take up space. Reserve their occupied cells.
    const r=piece.k==='beam'?1:piece.k==='bamboo'?.75:piece.k==='floor'?.5:.375
    obstacles.push({x,z,r})
   }
   const clear=()=>!check(a,p,s.site)&&obstacles.every(b=>Math.max(Math.abs(b.x-p.x),Math.abs(b.z-p.z))>=1.5625+b.r)
   if(!clear()){
    const candidates=[]
    for(let x=-5.25;x<=5.25;x+=.25)for(let z=-5.25;z<=5.25;z+=.25)candidates.push([x,z])
    const score=([x,z])=>x*x+(z+.75)**2
    candidates.sort((a,b)=>score(a)-score(b))
    if(!candidates.some(([x,z])=>{p.x=x;p.z=z;return clear()}))return 'テントを張る空きがありません'
   }
   a.unshift(p)
   s.tentAt=s.spotId||0
  }
  s.layout=a;s.woodVersion=2
  return ''
 }
 // The camp fire burns inside the covered stove: wherever that stands, the
 // fire is. Returns the same list, with a fresh fire in it when it moved.
 function settle(a){
  const stove=a.find(p=>p.type==='fireStove'),i=a.findIndex(p=>p.type==='fire')
  if(!stove||i<0||a[i].x===stove.x&&a[i].z===stove.z&&a[i].r===stove.r)return a
  a[i]={...a[i],x:stove.x,z:stove.z,r:stove.r}
  return a
 }
 // Plates in a piece. Ten iron blocks of an original design take one.
 const ironPack=10
 const ironIn=p=>p.type==='custom'?Math.ceil(p.blocks.filter(b=>b[3]===2).length/ironPack):spa[p.type]?.iron||0
 const stoveHere=a=>!!a?.some(p=>p.type==='fireStove')
 const mat=type=>typeof type==='string'&&type.startsWith('mat')&&!!cloth[type]
 function initial(s,restore=true){
  const a=[],hearth=!!s?.pit||!!s?.layout?.some(p=>p.type==='fireStove')
  for(const [type,[x,z]] of Object.entries(origins)){
   if(s?.bare){
    if(type==='shelter'&&!tentHere(s)&&!s.built.includes(0)||type==='fire'&&!hearth||type==='logs'||type==='stump')continue
    if(type==='stove'&&!s.usedStove||type==='bed'&&!s.usedBed&&!s.built.includes(4))continue
   }
   if(type==='stove'&&!s?.bag.includes(0))continue
   if(type==='bed'&&s&&!s.bag.includes(1)&&!s.built.includes(4))continue
   a.push({type,x:x+(s?.site?.loft&&['shelter','logs'].includes(type)?.75:0),z,r:0})
  }
  // The water tank stands at the main camp from the start (user's ask, Dec 30):
  // it holds water carried in. A sub spot has one only if it stood there
  // beside a waterwheel or windmill before those went (Dec 31).
  if(s&&(s.tank||!s.spotId))a.push({type:'tank',x:4,z:3.5,r:0})
  if(restore&&s?.layout){
   for(let p of s.layout){
    if(options.includes(p.type)){
     const item={...p}
     if(s.woodVersion!==2||p.type in volume||p.type==='custom'||spa[p.type])item.woodPaid=paid(s,p)
     a.push(item)
    }
    else Object.assign(a.find(o=>o.type===p.type)||{},p)
   }
  }
  settle(a)
  if(s?.bare){
   const bed=a.find(p=>p.type==='bed')
   const home=a.find(p=>p.type==='shelter')
   if(home){
    if(tentHere(s))home.folding=true;else delete home.folding
    if(s.built.includes(6))home.cottage=true;else delete home.cottage
   }
   if(bed&&!home)bed.detached=true
   if(bed&&home&&bed.detached&&check(a,bed,s.site))Object.assign(bed,{detached:false,x:0,z:0})
   for(const p of a)if(!options.includes(p.type)&&p.type!=='tank'&&!(p.type==='fire'&&stoveHere(a))&&check(a,p,s.site))Object.assign(p,free(a.filter(q=>q!==p),p.type,p.r,{detached:p.detached,folding:p.folding},s.site)||{})
  }
  // A tank that would overlap is moved to the nearest free spot, keeping
  // clear of the shelter door, the path out from it and the fire.
  const tank=a.find(p=>p.type==='tank')
  if(tank&&check(a,tank,s?.site)){
   const radius=extent(s?.site),spots=[],[fx,fz]=origins.fire
   for(let x=.25-radius;x<=radius-.5;x+=.25)for(let z=.25-radius;z<=radius-.5;z+=.25)
    if(!(Math.abs(x)<1.6&&z>.9&&z<4.6)&&Math.hypot(x-fx,z-fz)>1.5)spots.push({x,z})
   spots.sort((p,q)=>Math.hypot(p.x-4,p.z-3.5)-Math.hypot(q.x-4,q.z-3.5))
   const spot=spots.find(p=>!check(a,{...tank,...p},s?.site))
   if(spot)Object.assign(tank,spot);else a.splice(a.indexOf(tank),1)
  }
  return a
 }
 function dimensions({type,r,blocks,folding,cw=4,cd=4}){
  if(type==='cottage')return r%2?[cd,cw]:[cw,cd]
  if(type==='shelter'&&folding)return [3.125,3.125]
  const [,w,d]=type==='custom'?[null,...bounds(blocks).size]:catalog[type]
  return r%2?[d,w]:[w,d]
 }
 function rotate(x,z,r){
  return [[x,z],[-z,x],[-x,-z],[z,-x]][(r+4)%4]
 }
 function absolute(a,p){
  if(p.type!=='bed'||p.detached)return p
  const home=a[0],[dx,dz]=rotate(p.x,p.z,home.r)
  return {...p,x:home.x+dx,z:home.z+dz,r:(p.r+home.r)%4}
 }
 function overlap(a,b){
  const [w,d]=dimensions(a),[u,v]=dimensions(b)
  return Math.abs(a.x-b.x)<(w+u)/2-.001&&Math.abs(a.z-b.z)<(d+v)/2-.001
 }
 function cabinAt(a,x,z){
  return a.find(o=>{
   if(o.type!=='cottage')return false
   const [w,d]=dimensions(o)
   return Math.abs(x-o.x)<w/2&&Math.abs(z-o.z)<d/2
  })
 }
 function support(site,a,p){
  const room=p.type!=='cottage'&&cabinAt(a,p.x,p.z)
  return room?base(site,room)+.04:base(site,p)
 }
 function check(a,p,site){
  if(p.type==='cottage'&&!dimensions(p).every(v=>Number.isInteger(v)&&v%2===0&&v>=4&&v<=14))return 'コテージは4〜14mの偶数幅で描いてください'
  const [w,d]=dimensions(p)
  if(p.type==='bed'&&!p.detached)return Math.abs(p.x)+w/2>1.36||Math.abs(p.z)+d/2>1.6?'寝床はシェルター内に置いてください':''
  const radius=extent(site)
  if(Math.abs(p.x)+w/2>radius+.001||Math.abs(p.z)+d/2>radius+.001)return '白い枠の内側に置いてください'
  if(site?.terrace)for(const side of ['north','south']){
   if(site.terrace[side]==null)continue
   const {x,z,direction,run}=stair(site,side)
   if(Math.abs(p.x-x)<1+w/2&&Math.abs(p.z-z-direction*run/2)<(run+d)/2)return '階段が岩や家具に重なります'
  }
  for(const q of a){
   if(q!==p&&spa[p.type]?.unique&&p.type===q.type)return label(p)+'は各拠点に1つまでです'
   if(q===p||q.type==='bed'&&!q.detached||!overlap(p,q))continue
   const pair=[p.type,q.type],cloth=canopy(p.type)||canopy(q.type)
   if(pair.includes('fireStove')&&pair.includes('fire'))continue
   if((spa[p.type]?.unique||spa[q.type]?.unique)&&!(cloth&&pair.includes('fireStove')))return label(q)+'と重なっています'
   if(p.type==='wall'&&q.type==='wall'&&p.r%2!==q.r%2&&Math.max(Math.abs(p.x-q.x),Math.abs(p.z-q.z))>=.86)continue
   const both=[p.type,q.type]
   if(both.includes('farm'))return '畑には重ねられません'
   if(both.includes('cottage')){
    const [house,item]=p.type==='cottage'?[p,q]:[q,p]
    if(['shelter','cottage','fire','deck','wall','tank'].includes(item.type)||canopy(item.type))return label(q)+'と重なっています'
    const [x,z]=rotate(item.x-house.x,item.z-house.z,-house.r)
    const [u,v]=dimensions({...item,r:item.r-house.r})
    const [cw,cd]=dimensions({...house,r:0})
    if(Math.abs(x)+u/2>cw/2-.43||z-v/2<.43-cd/2||z+v/2>cd/2-.76)return 'コテージの壁に重なっています'
    if(Math.abs(x)<.68+u/2&&z+v/2>cd/2-1.38)return 'コテージの入口を空けてください'
    continue
   }
   if(both.includes('tarp')&&both.includes('roof')||canopy(p.type)&&canopy(q.type)&&(flies[p.type]||flies[q.type]))return 'タープ同士が重なっています'
   // A newer tarp keeps its poles clear; the fly itself may stand over anything.
   if(flies[p.type]||flies[q.type]){
    const [roof,item]=flies[p.type]?[p,q]:[q,p]
    const [width,depth]=dimensions(item)
    if(item.type!=='deck'&&poles(roof).some(([x,z])=>Math.abs(x-item.x)<width/2+.08&&Math.abs(z-item.z)<depth/2+.08))return 'タープの支柱に重なっています'
    if(item.type!=='shelter')continue
   }
   if(both.includes('tarp')&&p.type!==q.type){
    const [roof,item]=p.type==='tarp'?[p,q]:[q,p]
    const [width,depth]=dimensions(item)
    if(item.type!=='deck'&&Math.abs(Math.abs(roof.x-item.x)-1.92)<width/2+.05&&Math.abs(Math.abs(roof.z-item.z)-1.92)<depth/2+.05)return 'タープの支柱に重なっています'
   }
   // A fire may burn under a tarp (Dec 31), as long as no pole stands in it.
   // The large tarp's poles were checked above.
   if((both.includes('fire')||both.includes('fireStove'))&&(both.includes('roof')||both.includes('tarp'))){
    const [cover,fire]=p.type==='fire'||p.type==='fireStove'?[q,p]:[p,q]
    if(cover.type==='roof'&&Math.abs(Math.abs(cover.x-fire.x)-.94)<.9&&Math.abs(Math.abs(cover.z-fire.z)-.94)<.9)return 'タープの支柱に重なっています'
    continue
   }
   if(p.type!==q.type&&!both.includes('shelter')&&!both.includes('fire')&&(both.includes('deck')||both.includes('roof')||both.includes('tarp')))continue
   // Foot mats lie flat: anything may stand on one, but not on another mat.
   if(p.type!==q.type&&(mat(p.type)||mat(q.type))&&!(mat(p.type)&&mat(q.type))&&!['farm','shelter','fire','fireStove','wall'].some(k=>both.includes(k)))continue
   return label(q)+'と重なっています'
  }
  return ''
 }
 // Whether something stands over all of the flames, not only over an edge.
 // Tarps side by side count together, and so do high floors built by hand.
 function sheltered(a,p,pieces=[]){
  const covers=a.filter(q=>canopy(q.type)).map(shade)
  for(const b of pieces||[])if(b.k==='floor'&&b.y>1.9&&b.y<5.5)covers.push([b.x,b.z,.51,.51])
  return [[0,0],[.45,0],[-.45,0],[0,.45],[0,-.45]].every(([u,v])=>
   covers.some(([x,z,w,d])=>Math.abs(p.x+u-x)<=w+.001&&Math.abs(p.z+v-z)<=d+.001))
 }
 // The nearest place where a tarp stands over the whole fire, or nothing.
 function overFire(a,type,site){
  const fire=a.find(p=>p.type==='fire')
  if(!fire)return
  const spots=[]
  for(let x=-2;x<=2;x+=.25)for(let z=-2;z<=2;z+=.25)spots.push({type,x:fire.x+x,z:fire.z+z,r:0})
  const away=p=>Math.hypot(p.x-fire.x,p.z-fire.z)
  return spots.sort((p,q)=>away(p)-away(q)).find(p=>sheltered([p],fire)&&!check(a,p,site))
 }
 // The other way round: where the fire itself could stand under a tarp that is up.
 function underCover(a,site){
  const fire=a.find(p=>p.type==='fire')
  if(!fire)return
  const spots=[]
  for(const q of a)if(canopy(q.type))for(let x=-1.5;x<=1.5;x+=.25)for(let z=-1.5;z<=1.5;z+=.25)spots.push({...fire,x:q.x+x,z:q.z+z})
  const away=p=>Math.hypot(p.x-fire.x,p.z-fire.z),rest=a.filter(q=>q!==fire)
  return spots.sort((p,q)=>away(p)-away(q)).find(p=>sheltered(a,p)&&!check([...rest,p],p,site))
 }
 function free(a,type,r=0,data={},site){
  const item={...data,type,x:0,z:0,r}
  const spots=[],radius=extent(site)
  for(let x=.25-radius;x<=radius-.25;x+=.25)for(let z=.25-radius;z<=radius-.25;z+=.25)spots.push({x,z})
  const score=p=>p.x*p.x+(p.z-3)**2
  spots.sort((a,b)=>score(a)-score(b))
  for(let spot of spots){
   Object.assign(item,spot)
   if(!check(a,item,site))return item
  }
 }
 function diningCost(s,chair,table){
  return (chair?0:woodFor({type:'campChair'},s))+(table?0:woodFor({type:'table'},s))
 }
 // Propose just the missing pieces. Layout.stock charges the actual materials
 // on save, so the lesson can preview the same arrangement before milling.
 function diningLesson(s,parts=initial(s)){
  const {furnitureRole}=typeof Game!=='undefined'?Game:require('./game.js')
  const seats=parts.filter(p=>furnitureRole(p)==='chair'),desks=parts.filter(p=>furnitureRole(p)==='desk')
  const cost=diningCost(s,seats.length,desks.length)
  if(!cost)return {pieces:[],cost}
  const decks=parts.filter(p=>p.type==='deck')
  const obstacles=parts.filter(p=>!['deck','cottage'].includes(p.type)&&!canopy(p.type)&&!mat(p.type)).map(p=>absolute(parts,p))
  const loose=(s.pieces||[]).filter(p=>p.y>=-.1&&p.y<2).map(p=>({...p,pad:p.k==='beam'?1:p.k==='bamboo'?.75:p.k==='floor'?.5:.375}))
  const clear=(x,z,w,d)=>!loose.some(p=>Math.abs(x-p.x)<w+p.pad&&Math.abs(z-p.z)<d+p.pad)
  function fits(p){
   const [w,d]=dimensions(p)
   return !check(parts,p,s.site)&&clear(p.x,p.z,w/2,d/2)
  }
  function sitesNear(cx,cz){
   const grid=[],radius=extent(s.site)
   for(let x=.5-radius;x<=radius-.5;x+=.25)for(let z=.5-radius;z<=radius-.5;z+=.25)grid.push({x,z})
   const rank=p=>(p.x-cx)**2+(p.z-cz)**2
   return grid.sort((a,b)=>rank(a)-rank(b))
  }
  // Keep at least one of Trail.dining's approaches clear of solid furniture.
  function entry(chair,table){
   const [w,d]=dimensions({...chair,r:0})
   if(w>2.4||d>1.7)return false
   return [[0,d/2+.34],[w/2+.34,.14],[-w/2-.34,.14]].some(([u,v])=>{
    const [dx,dz]=rotate(u,v,chair.r||0),x=chair.x+dx,z=chair.z+dz
    if(!clear(x,z,.27,.27)||onRock(s.site,x,z))return false
    return ![...obstacles,table].some(p=>{
     const [a,b]=dimensions(p)
     return Math.abs(x-p.x)<=a/2+.27&&Math.abs(z-p.z)<=b/2+.27
    })
   })
  }
  let pieces=[],best=Infinity
  function offer(chair,table){
   if(!seats.length&&!fits(chair)||!desks.length&&!fits(table)||overlap(chair,table))return false
   const sameDeck=decks.some(p=>overlap(p,chair)&&overlap(p,table))||!decks.some(p=>overlap(p,chair)||overlap(p,table))
   const sameRoom=cabinAt(parts,chair.x,chair.z)===cabinAt(parts,table.x,table.z)
   const rise=Math.abs(support(s.site,parts,chair)-support(s.site,parts,table))
   const score=(!sameRoom?32:0)+(!entry(chair,table)?8:0)+(rise>.2?4:0)+(!sameDeck?1:0)+
    (s.site?.loft&&!s.ladder&&base(s.site,chair)>=2?16:0)
   if(score<best){
    best=score
    pieces=seats.length?[table]:desks.length?[chair]:[chair,table]
   }
   return score===0
  }
  if(seats.length||desks.length){
   for(const anchor of [...seats,...desks]){
    const r=anchor.r||0
    for(const turn of seats.length?[0,1]:[2,0,1,3]){
     const facing=seats.length?r:(r+turn)%4,deskRotation=seats.length?(r+turn)%4:r
     const seatDepth=seats.length?dimensions({...anchor,r:0})[1]:catalog.campChair[2]
     const deskDepth=dimensions({...(desks.length?anchor:{type:'table'}),r:deskRotation-facing})[1]
     // Snap to a 25 cm cell, leaving room for the camper's knees.
     const gap=Math.ceil(((seatDepth+deskDepth)/2+.11)*4)/4
     for(const distance of [gap,gap+.25,gap+.5])for(const shift of [0,.25,-.25,.5,-.5,.75,-.75,1,-1]){
      const [dx,dz]=rotate(shift,seats.length?distance:-distance,facing)
      const point={x:anchor.x+dx,z:anchor.z+dz}
      const seat=seats.length?anchor:{...point,type:'campChair',r:facing}
      const desk=desks.length?anchor:{...point,type:'table',r:deskRotation}
      if(offer(seat,desk))return {pieces,cost}
     }
    }
   }
  }else{
   function pair(x,z){
    for(const r of [1,3,0,2]){
     const [dx,dz]=rotate(0,.5,r)
     if(offer({type:'campChair',x:x-dx,z:z-dz,r},{type:'table',x:x+dx,z:z+dz,r}))return true
    }
   }
   for(const {x,z} of [...decks,{x:1,z:2.25}])if(pair(x,z))return {pieces,cost}
   for(const p of sitesNear(1,2.25))if(pair(p.x,p.z))break
  }
  // A pre-existing seat can face straight out of the plot. Keep it in place.
  if(!pieces.length&&(seats.length||desks.length)){
   const anchor=seats[0]||desks[0]
   for(const {x,z} of sitesNear(anchor.x,anchor.z)){
    const r=(Math.round(Math.atan2(x-anchor.x,anchor.z-z)*2/Math.PI)+4)%4
    const item={x,z,r,type:seats.length?'table':'campChair'}
    if(fits(item))return {pieces:[item],cost}
    if(seats.length){
     item.r=(r+1)%4
     if(fits(item))return {pieces:[item],cost}
    }
   }
  }
  return {pieces,cost}
 }
 function label(p){return p.type==='shelter'&&p.cottage?'コテージ':p.type==='shelter'&&p.folding?'折りたたみテント':p.type==='custom'?p.title:catalog[p.type][0]}
 function bounds(blocks){
  const stones=typeof Stones!=='undefined'?Stones:require('./stones.js')
  const xs=blocks.map(b=>b[0]),zs=blocks.map(b=>b[2])
  const x0=Math.min(...xs),x1=Math.max(...blocks.map(b=>b[0]+stones.size(b)[0]-1)),z0=Math.min(...zs),z1=Math.max(...blocks.map(b=>b[2]+stones.size(b)[2]-1))
  return {size:[(x1-x0+1)/4,(z1-z0+1)/4],cx:(x0+x1)/2,cz:(z0+z1)/2}
 }
 // A 25 cm design cell describes hollow joinery. Adjacent wood cells share their
 // interior. Use 18 mm panels on exposed faces and a 30 mm square brace per cell.
 const withSkill=(s,n)=>s?(typeof Skills!=='undefined'?Skills:require('./skills.js')).wood(s,n):n
 function timber(blocks,s){
  const wood=blocks.filter(b=>!b[3])
  const occupied=new Set(wood.map(([x,y,z])=>[x,y,z].join()))
  let faces=wood.length*6
  for(const [x,y,z] of wood){
   if(occupied.has([x+1,y,z].join()))faces-=2
   if(occupied.has([x,y+1,z].join()))faces-=2
   if(occupied.has([x,y,z+1].join()))faces-=2
  }
  const net=faces*.25**2*.018+wood.length*.25*.03**2
  return {faces,litres:net*1000,wood:withSkill(s,units(net)),stone:blocks.filter(b=>b[3]===1).length,iron:ironIn({type:'custom',blocks})}
 }
 function cost(blocks,s){
  const {wood,stone,iron}=timber(blocks,s)
  return {wood,stone,iron}
 }
 function woodFor(p,s){
  if(spa[p.type])return withSkill(s,spa[p.type].wood)
  if(p.type==='cottage'){
   const [w,d]=dimensions(p)
   // 18 mm flooring, 12 mm roof, wall cladding, posts and rafters.
   return withSkill(s,units(w*d*.030+2*(w+d)*.045))
  }
  return p.type==='custom'?cost(p.blocks,s).wood:withSkill(s,units(volume[p.type]||0))
 }
 // Compare the raw inputs, including secondary processing. Never sort
 // the option IDs: layouts, reservations and visit links keep stable IDs.
 function materialCost(type,s){
  const {stone=0,plantRope=0,weave=0,staves=0,iron=0}=spa[type]||{}
  return woodFor({type},s)+stone+plantRope*3+weave+staves*6+iron*10
 }
 function paid(s,p){
  if(s.woodVersion===2)return p.woodPaid??woodFor(p)
  if(s.woodVersion===1)return p.woodPaid??units(p.type==='custom'?timber(p.blocks).litres/1000:previous[p.type]||0,.85)
  const historic=p.type==='custom'?Math.ceil(p.blocks.filter(b=>!b[3]).length/10):Number(!!s.bare)
  return Math.min(historic,woodFor(p))
 }
 // Moving, turning or painting the original item is free. Only sound
 // planks come back from dismantling, in the same quarter-bundle units.
 function refund(p,s){
  let amount=p.woodPaid??woodFor(p,s)
  // Walls built at the old price of 25 give back today's price, so taking
  // one down and building it again never makes wood out of nothing.
  if(p.type==='wall')amount=Math.min(amount,woodFor({type:'wall'}))
  return p.wear?Math.floor(amount*4*Math.max(0,100-p.wear)/100)/4:amount
 }
 function sameWood(a,b){
  if(a.type!==b.type)return false
  if(a.type==='cottage')return a.cw===b.cw&&a.cd===b.cd
  if(a.type!=='custom'||a.blocks===b.blocks)return true
  const key=blocks=>blocks.filter(b=>!b[3]).map(([x,y,z])=>[x,y,z].join()).sort().join('|')
  return key(a.blocks)===key(b.blocks)
 }
 // A matching invoice can be used once. Stone-only changes reuse all the
 // wood, but still take time to assemble. A new copy needs both time and stock.
 function takeOriginal(legacy,p,assembly=false){
  const rocks=blocks=>blocks.filter(b=>b[3]).map(([x,y,z,,id,r=0])=>[x,y,z,id,r].join()).sort().join('|')
  const i=legacy.findIndex(old=>old.p===p||old.amount===p.woodPaid&&
   (old.p.wear||0)===(p.wear||0)&&!!old.p.mended===!!p.mended&&sameWood(old.p,p)&&
   (!assembly||p.type!=='custom'||rocks(old.p.blocks)===rocks(p.blocks)))
  return i>=0?legacy.splice(i,1)[0]:null
 }
 // Hands-on work, independent of DIY material savings and of the price paid.
 const assemblyTimes={
  stool:15,campChair:20,armchair:35,bench:30,chest:30,light:15,plant:15,
  table:30,roundTable:35,lowTable:25,longTable:45,
  vineChair:45,vineShelf:35,vineBed:60,hammock:60,bucket:15,goemon:90,coldBath:120,sauna:180,
  slatCounter:65,timberSink:55,jarShelf:50,herbRail:25,clothesLine:20,bootStand:25,
  sawBench:60,gearBoard:75,campDiner:50,spoolDesk:25,canvasSeat:35,canopyBench:75,
  fireStove:90,ironTable:45,ironGriddle:35,woodStove:75,ironLantern:30,
  recliner:60,hexaTarp:45,rectaTarp:50,wingTarp:30,matCheck:40,matArrow:40,matWave:40,partition:45
 }
 function assemblyMinutes(p){
  if(p.type!=='custom')return assemblyTimes[p.type]||0
  if(!p.blocks?.length)return 0
  // Fitting an irregular stone takes longer than a cut panel. Add setup for
  // each new layer, without charging for a renamed drawing or a different role.
  const layers=new Set()
  let work=0
  for(const b of p.blocks){
   layers.add(b[1])
   work+=b[3]===1?4:b[3]?2:1
  }
  return Math.min(180,15+5*Math.floor((work+2*(layers.size-1))/6))
 }
 function assembly(s,plan){
  const legacy=(s.layout||[]).filter(p=>assemblyMinutes(p)>0).map(p=>({p,amount:paid(s,p)}))
  const pieces=[],minutes=[]
  let total=0
  for(const p of plan){
   const time=assemblyMinutes(p)
   if(!time||takeOriginal(legacy,p,true))continue
   pieces.push(p);minutes.push(time);total+=time
  }
  return {pieces,minutes,total}
 }
 // Keep woodPaid as the historic material volume, including fractional
 // refunds. Never debit the campfire's supply of raw logs in the editor.
 function stock(s,a,commit=false){
  const left={wood:s.lumber||0,stones:s.stones.slice(),salvage:Object.fromEntries(recovered.map(k=>[k,s.salvage?.[k]||0]))},legacy=[]
  for(const k of components)left[k]=s[k]??0
  const newBaths=[]
  for(const [list,sign] of [[s.layout||[],1],[a,-1]]){
   for(const p of list){
    if(!options.includes(p.type))continue
    if(recovered.includes(p.type)){left.salvage[p.type]+=sign;continue}
    // Only the original piece keeps its historic refund value. An additional copy
    // needs today's full amount, even when a caller clones all the item's fields.
    if(sign===1){
     const amount=paid(s,p)
     const recovered=refund({...p,woodPaid:amount})
     left.wood+=recovered
     legacy.push({p,amount,recovered})
    }else{
     const kept=takeOriginal(legacy,p)
     const amount=kept?kept.amount:woodFor(p,s)
     left.wood-=kept?kept.recovered:amount
     if(commit){
      p.woodPaid=amount
      if(!kept){delete p.wear;delete p.mended}
     }
    }
    if(spa[p.type])for(const k of components)left[k]+=sign*(spa[p.type][k]||0)
    if(spa[p.type]?.stone){
     // Existing baths and crafted furniture keep their individual stones.
     // Assign only the remaining loose stones to new construction below.
     if(sign===1)left.stones.push(...(p.stoneIds||[]))
     else if(p.stoneIds?.length===spa[p.type].stone){
      for(const id of p.stoneIds){
       const ix=left.stones.indexOf(id)
       if(ix<0)throw Error('石材の二重使用')
       left.stones.splice(ix,1)
      }
     }else newBaths.push(p)
     continue
    }
    if(p.type!=='custom')continue
    left.iron+=sign*ironIn(p)
    for(const b of p.blocks)if(b[3]===1){
     if(sign===1)left.stones.push(b[4])
     else{const ix=left.stones.indexOf(b[4]);if(ix<0)throw Error('石材の二重使用');left.stones.splice(ix,1)}
    }
   }
  }
  left.stone=left.stones.length-newBaths.reduce((n,p)=>n+spa[p.type].stone,0)
  for(const p of newBaths){
   const ids=left.stones.splice(0,spa[p.type].stone)
   if(commit&&left.stone>=0)p.stoneIds=ids
  }
  return left
 }
 // Cache the footprint once per plot revision, not once per blade of grass.
 function clearanceMask(plan=[]){
  const boxes=(plan||[]).map(p=>{
   const [w,d]=dimensions(p)
   return [p.x,p.z,w*.5+.12,d*.5+.12]
  })
  const radius=current
  return (x,z)=>Math.abs(x)<radius+.3&&Math.abs(z)<radius+.3&&boxes.some(b=>Math.abs(x-b[0])<b[2]&&Math.abs(z-b[1])<b[3])
 }
 function onRock(site,x,z){return !!site?.loft&&x>=-5&&x<=-1.75&&z>=-5&&z<=-1.75}
 // Each additional half-metre tread also moves the landing up/down the
 // original slope. Choose the shortest flight with at most 20 cm per riser.
 const riseAt=(site,z)=>-Math.max(-slopeRadius,Math.min(slopeRadius,z))*site.rise/10
 const padHeight=site=>riseAt(site,site.terrace?.level||0)||0
 function stair(site,side){
  const t=site?.terrace
  if(!t)return null
  const direction=side==='north'?-1:1
  const z=(t.z||0)+direction*t.d
  const delta=n=>riseAt(site,z+direction*n*.5)-padHeight(site)
  let steps=2
  while(steps<20&&Math.abs(delta(steps))>.2*steps+1e-8)steps++
  return {x:t[side]??t.x??0,z,direction,run:steps*.5,steps,height:delta(steps)}
 }
 function onTerrace(site,x,z,margin=0){
  const t=site?.terrace
  if(!t||Math.abs(x-(t.x||0))>t.w+margin)return false
  z-=t.z||0
  const u=Math.abs(z)-t.d,side=z<0?'north':'south'
  return u<=margin||t[side]!=null&&Math.abs(x-t[side])<=1+margin&&u<=stair(site,side).run+margin
 }
 function ease(n){
  return n<=0?0:n>=1?1:n*n*(3-2*n)
 }
 // Buildings, the editor and feet use the tops of the steps. The dirt
 // mesh passes just beneath them, joining the undisturbed slope at the sides.
 function terrain(site,x,z,soil=false){
  if(!site)return 0
  const h=riseAt(site,z)
  const t=site.terrace
  if(!t)return h
  z-=t.z||0
  const dx=Math.abs(x-(t.x||0))-t.w,u=Math.abs(z)-t.d
  if(dx>=2||u>10)return h
  const level=padHeight(site)
  const side=z<0?'north':'south'
  if(u<0||!soil&&u===0)return dx<=0?level:level+(h-level)*ease(dx/2)
  const flight=stair(site,side)
  if(u>flight.run||!soil&&u===flight.run)return h
  const progress=u/flight.run
  const bank=level+(h-level)*(1-(1-ease(dx/2))*(1-ease(progress)))
  if(t[side]==null)return bank
  const offset=Math.abs(x-flight.x)
  if(offset>=2)return bank
  const riser=flight.height/flight.steps
  if(!soil&&offset<=1)return level+(Math.floor(u*2)+.5)*riser
  const ramp=level+progress*flight.height-(soil?Math.abs(riser)/2+.008:0)
  return ramp+(bank-ramp)*ease(offset-1)
 }
 const slope=(site,x,z)=>terrain(site,x,z,true)
 function incline(site,x,z){
  if(!site?.terrace)return Math.atan((site?.rise||0)/10)
  return Math.atan((terrain(site,x,z-.25)-terrain(site,x,z+.25))*2)
 }
 function base(site,p){
  const [w,d]=dimensions(p)
  const intersects=site?.loft&&p.x-w/2< -1.75&&p.z-d/2< -1.75&&p.x+w/2> -5&&p.z+d/2> -5
  if(intersects)return 2.15+site.rise/2
  if(p.folding)return terrain(site,p.x,p.z)-.026
  const z=p.z-d/2,peak=terrain(site,p.x,z)
  if(!site?.terrace)return peak
  // A level piece straddling the edge needs posts under the low corners.
  const left=p.x-w/2,right=p.x+w/2
  const at=x=>terrain(site,Math.max(left,Math.min(right,x)),z)
  const lane=site.terrace[z<(site.terrace.z||0)?'north':'south']
  return Math.max(peak,at(left),at(right),at(site.terrace.x||0),lane==null?peak:at(lane))
 }
 return {clothTypes,flyTypes,flies,canopies,canopy,shade,poles,mat,ironPack,ironIn,ironTypes,settle,stoveHere,get size(){return current*2},get radius(){return current},extent,use,stages,spa,workshopTypes,components,shapes,paintable,tentHere,packTent,toggleTent,clearanceMask,recovered,onRock,terrain,slope,incline,stair,padHeight,onTerrace,base,cabinAt,support,bounds,timber,cost,woodFor,materialCost,refund,sameWood,stock,assemblyMinutes,assembly,label,catalog,options,origins,initial,dimensions,rotate,absolute,overlap,check,sheltered,overFire,underCover,free,diningLesson,diningCost}
})()
if(typeof module!=='undefined')module.exports=Layout
