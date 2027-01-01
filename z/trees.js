// Mesh slots are local to each country. Distinct album IDs prevent a photo
// of a former generic tree from being attributed to a new species.
const ForestTrees=(()=>{
 const {sin,cos,PI,max,min}=Math
 const catalog=[],models=new Map()
 function tree(map,id,name,latin,habitat,description,h,r,bark,grain,root,rare=false){
  const entry={map,id:'tree-'+id,name,latin,habitat,description,rare}
  catalog.push(entry);models.set(entry,{h,r,bark,grain,root})
  return entry
 }
 const pine=tree(2,'scots','ヨーロッパアカマツ','Pinus sylvestris','乾いた丘の松林',
  '幹の上のほうは赤褐色。雪の下から、二本ずつ束になった青緑の針葉がのぞく。',7.3,.19,'#674333','#452d21','#5c4331')
 const palm=tree(1,'alexandra','ユスラヤシ','Archontophoenix alexandrae','湿った低地の林',
  '葉が落ちた跡が幹を輪のように囲む。緑の筒の先で、大きな羽のような葉がしなる。',6.2,.18,'#948471','#665644','#706149')
 const birch=tree(2,'downy','ケカンバ','Betula pubescens','湖畔や丘のカバノキ林',
  '白っぽい幹に短い横筋が並ぶ。冬は葉を落とし、細かく枝分かれした梢が空に透ける。',5.9,.137,'#dfdcd0','#4e453e','#827466')
 const beech=tree(0,'beech','ブナ','Fagus crenata','山腹のブナ林',
  '灰色の幹はすべすべ。横に伸びた枝に、縁がゆるく波打つ葉を広げて大きな木陰をつくる。',6.8,.223,'#91877b','#655f56','#6d6051')
 const maple=tree(0,'maple','ヤマモミジ','Acer amoenum var. matsumurae','山地の林縁や谷すじ',
  '低いところで幹が分かれ、手のひらのように切れ込んだ葉が重なる。秋には鮮やかな紅葉に。',4.9,.17,'#664331','#3c241c','#593729',true)
 const oak=tree(0,'oak','ミズナラ','Quercus crispula','山すその明るい林',
  '太い枝が曲がりながら横に張り出す。樹皮には縦の割れ目があり、秋にはどんぐりが実る。',6.6,.254,'#655045','#392e2b','#574437')
 const wingnut=tree(0,'wingnut','サワグルミ','Pterocarya rhoifolia','渓流沿いの湿った谷底',
  '沢沿いに群れる木。細長い葉が羽のように並び、小さな翼のある実がひも状に垂れ下がる。',7.2,.184,'#807064','#594c42','#6f563e')
 const whitepine=tree(0,'whitepine','キタゴヨウ','Pinus parviflora var. pentaphylla','乾いた尾根',
  '岩の多い尾根で、幹を曲げながら枝を広げる。五本ずつ束になる針葉の裏は白っぽい。',5.7,.19,'#68483c','#3d2e2a','#654637',true)
 const fig=tree(1,'fig','ガジュマル','Ficus microcarpa','湿った熱帯雨林',
  '大きく広がる枝から、細い気根がいくつも垂れ下がる。地面に届くと太って幹を支える。',6.7,.265,'#958373','#625748','#776250')
 const laurel=tree(1,'laurel','テリハボク','Calophyllum inophyllum','潮風の当たる海岸林',
  '丸く茂った木陰の下で葉を見上げると、つやのある厚い葉に細い葉脈がびっしり並ぶ。',5.2,.215,'#726050','#4f3d32','#584433')
 const gum=tree(1,'eucalyptus','ユーカリ・ペリタ','Eucalyptus pellita','丘の開けたユーカリ林',
  '赤みのある粗い樹皮に包まれた幹が高く伸びる。細長い葉のすき間から空が見える。',8.8,.209,'#84503a','#4e2e24','#673c2c')
 const spruce=tree(2,'spruce','ヨーロッパトウヒ','Picea abies','南部の湿った林',
  '細くとがった梢の下に枝が幾段も垂れ、深緑の葉に雪が積もる。イナリでは珍しい木。',8.2,.178,'#5a4335','#3d2e27','#523a2b',true)
 const buriti=tree(3,'buriti','テングサケヤシ','Mauritia flexuosa','水のたまる低地',
  'ブリチとも呼ばれるヤシ。高い幹の先に、細かく裂けた大きな扇形の葉が丸く広がる。',7.1,.23,'#775039','#4d3429','#65422b')
 const arapari=tree(3,'arapari','アラパリ','Macrolobium acaciifolium','増水すると水に浸かる岸辺',
  '水位が上がると幹の下まで水に浸かる。枝には小さな葉が対になって並び、平たいさやをつける。',6.3,.234,'#796456','#514337','#5b4634')
 const cecropia=tree(3,'cecropia','セクロピア','Cecropia sciadophylla','熱帯雨林の明るい林縁',
  '森の中に光が差し込むと育つ木。すっと伸びた枝の先で、大きく切れ込んだ葉を傘のように広げる。',6.5,.13,'#a9a491','#756a5b','#8d7c6a')
 const tauari=tree(3,'tauari','タウアリ','Cariniana micrantha','川の水が届かない台地の森',
  '灰色の太い幹を板のような根が支える。周囲の梢を越えて高く伸び、森の上に大きな冠を広げる。',10.2,.31,'#827665','#53483d','#6b5341')
 const katsura=tree(0,'katsura','カツラ','Cercidiphyllum japonicum','湿った沢のほとり',
  '根元から何本も幹が立ち上がる。ハート形の葉が秋に黄色く染まり、乾くと甘い香りを放つ。',7.8,.218,'#735b4a','#43352a','#51412f')
 const hiba=tree(0,'hiba','ヒノキアスナロ','Thujopsis dolabrata var. hondae','青森の山の木陰',
  '青森ヒバとも呼ばれる。平たい枝葉の裏に白い模様があり、地面に触れた枝から根を出すこともある。',7.6,.208,'#795443','#442d2e','#66473a',true)
 const pandanus=tree(1,'pandanus','アダン','Pandanus tectorius','潮風を受ける砂浜',
  '砂地に何本もの支柱根を突き立てる。枝先には細長い葉がらせん状に並び、大きな実がぶら下がる。',4.7,.176,'#918673','#59483c','#856044')
 const quandong=tree(1,'quandong','ブルークアンドン','Elaeocarpus angustifolius','熱帯雨林の水路沿い',
  '板状の根が高い幹を支える。緑の中に真っ赤な古い葉が混じり、丸い実は鮮やかな青に熟す。',8.8,.235,'#827a65','#534c41','#6d6049',true)
 const juniper=tree(2,'juniper','セイヨウネズ','Juniperus communis','岩の多い丘の明るい林',
  '雪の間からとがった針葉がのぞく。青黒い実のように見えるのは、鱗片が肉厚になった球果。',3.76,.115,'#866554','#463832','#5c4837')
 const rowan=tree(2,'rowan','セイヨウナナカマド','Sorbus aucuparia','湖岸や林の縁',
  '細い枝先についた朱色の実が、葉の落ちたあとも残ることがある。雪の白さによく映える。',4.5,.139,'#827364','#4d403a','#5a4c46',true)
 const socratea=tree(3,'socratea','ソクラテアヤシ','Socratea exorrhiza','小川のそばの明るい湿地',
  '幹の高い位置から細長い根が斜めに伸びる。根と根のすき間から、向こうの森が透けて見える。',7.9,.148,'#907158','#594336','#754633')
 const cacaui=tree(3,'cacaui','カカウイ','Theobroma speciosum','水の届かない台地の林内',
  'カカオの仲間。枝先ではなく幹に小さな深紅の花が集まって咲き、レモンの皮を思わせる香りがする。',5.6,.156,'#695140','#482f2c','#573724',true)
 // Preserve the original six mesh seeds, photo IDs and title-screen mix.
 const slots=[
  [maple,beech,oak,beech,wingnut,whitepine,katsura,hiba],
  [palm,fig,laurel,gum,fig,palm,pandanus,quandong],
  [birch,pine,birch,pine,spruce,pine,juniper,rowan],
  [buriti,arapari,cecropia,tauari,cecropia,tauari,socratea,cacaui]
 ]
 const kind=(area,v=0)=>slots[area][v%slots[area].length]
 const wood=(area,v)=>models.get(kind(area,v))

 // Sample a 23 m Voronoi stand in world metres. Keep a few scattered trees
 // at its edges and use the same species distribution on either side of a tile.
 function variant(x,z,state){
  const area=state?.map??0,wx=x+(state?.site?.x||0),wz=z+(state?.site?.z||0),seed=state?.site?.seed||0
  function hash(a,b,c){
   let n=Math.imul(a,73856093)^Math.imul(b,19349663)^Math.imul(c,83492791)^seed
   n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b)
   return ((n^(n>>>16))>>>0)/4294967296
  }
  const X=Math.round(wx*4),Z=Math.round(wz*4),f=hash(X,Z,4)
  if(!state?.site)return Math.floor(f*6)
  const gx=Math.floor(wx/23),gz=Math.floor(wz/23)
  let d=Infinity,r=0
  for(let i=gx-1;i<=gx+1;i++)for(let j=gz-1;j<=gz+1;j++){
   const dx=wx-23*(i+.12+.76*hash(i,j,1)),dz=wz-23*(j+.12+.76*hash(i,j,2))
   const distance=dx*dx+dz*dz
   if(distance<d){d=distance;r=hash(i,j,3)}
  }
  if(hash(X,Z,5)<.19)r=hash(X,Z,6)
  const gap=hash(X,Z,7)
  const land=typeof Resources!=='undefined'?Resources:require('./resources.js')
  const {sea,water,hill,canopy}=land.forestSite(state,x,z)
  if(area===0){
   if(water<36&&r>=.71&&r<.84)return 6
   if(water>36&&hill>22&&canopy>.24&&r>=.48&&r<.55)return 7
   if(water<24&&r<.71)return 4
   if(water>80&&hill>36&&canopy<.38&&r<.32)return 5
   if(r>.94||water<52&&r>.84)return 0
   if(hill<29&&canopy<.34&&r<.48)return 2
   return f<.5?1:3
  }
  if(area===1){
   // Salt spray on the beach differs from the freshwater wetland inland.
   if(sea<43&&r>=.49&&r<.78)return 6
   if(sea>43&&water<min(sea,68)&&r>=.55&&r<.79)return 7
   if(sea<18||sea<42&&r<.49)return 2
   if(water<43||hill<19&&canopy>.1){
    if(r<.55||gap<.09)return f<.5?0:5
   }else if((canopy<.14||hill>29)&&(r<.74||gap<.18)&&gap<.87)return 3
   return f<.5?1:4
  }
  if(area===2){
   if(water>37&&hill>23&&canopy<.28&&r>.63&&r<.85)return 6
   if(water<43&&canopy<.47&&r>.71&&r<.85)return 7
   if(wz>205&&water<90&&hill<20&&canopy>.12&&r<.19)return 4
   if(r<(water<31?.71:hill>71?.62:.23))return f<.5?0:2
   return f<.33?1:f<.67?3:5
  }
  if(water<52&&canopy<.38&&r>.19&&r<.38)return 6
  if(water>60&&hill>7&&canopy>.33&&r>.93)return 7
  if(water<22||water<43&&hill<7&&r<.56)return 1
  if(water<49&&r<.81||hill<6&&r<.52)return 0
  if(canopy<-.15&&gap<.78||canopy<.38&&r<.61||gap<.05)return f<.5?2:4
  return f<.5?3:5
 }

 const shift=([x,y,z],a,d,lift)=>[x+d*cos(a),y+lift,z+d*sin(a)]
 const mix=(a,b,f)=>a.map((v,i)=>v+f*(b[i]-v))
 // Fold a narrow blade along its midrib. Used both by the climbing rattan
 // and the split, arching fronds of the Australian feather palm.
 function blade(w,p,q,width,a,color,light=1){
  const mid=mix(p,q,.51)
  w.tri(p,shift(mid,a+PI/2,width,.03),q,color,light)
  w.tri(p,q,shift(mid,a-PI/2,width,-.035),color,light*.76)
 }
 function frond(w,origin,a,rise,radius,arch,width,n,color){
  const point=f=>shift(origin,a,radius*f,rise*f+arch*sin(f*PI))
  const ridge=q=>shift(q,a+PI/2,.026,.018)
  let prev=origin
  for(let i=0;i<=n;i++){
   const f=(i+1)/(n+1),p=point(f),d=width*sin(f*2.66+.26)
   w.quad(prev,ridge(prev),ridge(p),p,'#819840')
   prev=p
   if(i===n)break
   for(const side of [-1,1]){
    const angle=a+side*(1.14-.42*f)
    const end=shift(p,angle,d,-d*(.44+f*.37))
    blade(w,p,end,d*1.58/n,angle,color,.96+.24*f)
   }
  }
 }

 // The material key stays "bamboo" in saves. The resources seen in the
 // forest are rattan, willow shoots and climbing vines outside Japan.
 function material(w,area){
  if(area===0)return false
  const {rod}=w
  for(let j=0;j<(area===2?8:3);j++){
   const a=j*2.4,p=shift([0,-.19,0],a,.14,0)
   if(area===2){
    const fork=shift(p,a,.18,.82+.24*sin(j*7)),top=shift(fork,a+.35,.33,.93+.29*cos(j*2))
    rod(p,fork,.038,'#71513b',.025,5);rod(fork,top,.027,'#97573a',.006,4)
    for(let k=0;k<4;k++){
     const s=mix(fork,top,k*.23),tip=shift(s,a+k*2.4,.17,.33)
     rod(s,tip,.013,'#884634',.004,3)
     rod(tip,shift(tip,a,.012,.05),.016,'#d7c2a1',.007,4)
    }
   }else if(area===1){
    const bend=shift(p,a,.14,1.04+.22*j),tip=shift(bend,a+.6,.42,.72)
    rod(p,bend,.035,'#a89145',.031,5);rod(bend,tip,.031,'#a39345',.02,4)
    for(let i=0;i<4;i++)frond(w,mix(bend,tip,i/3),a+i*2.4,.06,.83,.26,.265,6,i%2?'#679735':'#377640')
    const lash=shift(tip,a,.36,.43)
    rod(tip,lash,.014,'#9d963e',.009,3);rod(lash,shift(lash,a,.28,-.41),.01,'#998935',.004,3)
   }else{
    const top=shift(p,a,.15,2.24+j*.32)
    rod(p,top,.055,'#63442f',.016,6)
    let prev=p
    for(let i=1;i<=14;i++){
     const t=a+i*.87,q=shift(mix(p,top,i/14),t,.071-.003*i,0)
     rod(prev,q,.019,'#967038',.018,4)
     const angle=t+.33*sin(i),tip=shift(q,angle,.42,-.08+.2*cos(i))
     blade(w,q,tip,.119,angle,i%2?'#448943':'#225d36')
     if(i%5===0)rod(q,shift(q,angle,.04,-.79),.011,'#b19059',.006,3)
     prev=q
    }
   }
  }
  return true
 }

 // Make leaves, branch axes and bark features deterministic at every detail
 // level. A separate stream keeps close-up twigs from moving the main crown.
 function sequence(seed){
  return (a,b)=>a+(b-a)*((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 }
 // A sunlit spray, rooted at the bottom of the UV square. The two halves
 // of each blade catch light independently. Tint comes from the species.
 function leafTexture(T){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=512
  const ctx=canvas.getContext('2d'),rand=sequence(47201)
  const tone=v=>'rgb('+[v,v,v].join(',')+')'
  function line(x,y,u,v,r,c){
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v)
   ctx.strokeStyle=tone(c);ctx.lineWidth=r;ctx.stroke()
  }
  function leaf(x,y,a,size){
   ctx.save();ctx.translate(x,y);ctx.rotate(a)
   ctx.scale(size,size*rand(.28,.56))
   const light=rand(97,213),roll=rand(-.38,.38)
   for(const sign of [-1,1]){
    ctx.beginPath();ctx.moveTo(0,0)
    ctx.bezierCurveTo(.21,sign*.55,.59,sign*.76+roll,.99,roll)
    ctx.quadraticCurveTo(.45,.04,0,0)
    ctx.fillStyle=tone(light+(sign>0?23:-18));ctx.fill()
   }
   ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(.45,.04,.99,roll)
   ctx.strokeStyle=tone(light+35);ctx.lineWidth=.042;ctx.stroke()
   for(let j=1;j<=3;j++)for(const s of [-1,1]){
    const f=j*.18
    line(f,f*f*roll,f+.17,(f+.17)**2*roll+s*.33,.018,light+17)
   }
   ctx.restore()
  }
  ctx.lineCap='round'
  let prev=[256,512]
  for(let j=0;j<13;j++){
   const y=469-j*32,x=256+17*sin(j*.63)-j*1.1
   line(...prev,x,y,8-j*.43,83)
   prev=[x,y]
   const side=j%2?1:-1,dx=side*(65+88*sin(.25+j*.25))*rand(.84,1.09),dy=max(61-y,rand(-99,-36))
   let a=x,b=y
   for(let i=1;i<=5;i++){
    const t=i/5,u=x+t*dx,v=y+t*dy+12*sin(t*PI)
    line(a,b,u,v,5.5-.57*i,108)
    for(const sign of [-1,1]){
     const angle=Math.atan2(v-b,u-a)+sign*rand(.54,1.35)
     leaf(u,v,angle,rand(41,72)*(1-j*.016))
    }
    a=u;b=v
   }
   leaf(a,b,Math.atan2(dy,dx),rand(41,62))
  }
  const map=new T.CanvasTexture(canvas)
  map.anisotropy=2
  return map
 }
 function draw(w,area,v=0,detail=false,cut=0,state,distant=false){
  const species=kind(area,v),{rod,tri,quad}=w
  const {r,bark,root:branch,grain,h:height}=wood(area,v)
  const seed=32451+v*419+area*12971,random=sequence(seed),fine=sequence(seed^0xa445683b)
  const h=height*random(.95,1.12),turn=random(0,PI*2)
  const root=[0,cut||-.42,0],baseRadius=cut?r*.74:r
  const snow=area===2
  const trunk=detail&&w.trunk||rod,barkFace=w.bark||quad
  // Triangles join the existing tree batch. Close-up fruit and cones do
  // not create separate objects, stations or extra picking targets.
  function fruit(p,size,color,length=1){
   const top=shift(p,0,0,size*length),bottom=shift(p,0,0,-size*length)
   for(let j=0;j<4;j++){
    const a=j*PI/2,u=shift(p,a,size,0),v=shift(p,a+PI/2,size,0)
    tri(top,v,u,color,1.23);tri(bottom,u,v,color,.82)
   }
  }
  function stilts(height,width,count){
   if(cut)return
   for(let j=0;j<count;j++){
    const a=turn+2.4*j,b=height*(.81+.19*sin(j*2.3))
    const origin=[0,b,0],end=shift([0,-.45,0],a,width*(.8+.22*cos(j)),0)
    const knee=shift(mix(origin,end,.39),a,width*.12,.14)
    const thick=species===pandanus?.099:.067
    rod(origin,knee,thick,branch,thick*.86,detail?6:3)
    rod(knee,end,thick*.86,branch,thick*.42,detail?6:3)
    if(species===socratea&&detail)for(let i=1;i<=5;i++){
     const p=mix(knee,end,i/6)
     tri(p,shift(p,a+.63,.094,.04),shift(p,a,.041,.066),grain)
    }
   }
  }
  // Flutes on the same ring as the trunk taper into asymmetric roots.
  // Continue below the soil so downhill roots disappear into the slope.
  function bole(end,taper,sides){
   if(!detail||cut){
    trunk(root,end,baseRadius,bark,r*taper,sides)
    return
   }
   const buttress=species===fig||species===tauari||species===quandong
   const smooth=species===palm||species===buriti||species===beech||species===birch
   const rng=sequence(seed+433),n=16,twist=rng(-.22,.22)
   const flutes=Array.from({length:n},(_,i)=>i%3===1?rng(.62,1.04):rng(0,.19))
   let before
   const flare=buttress?1.35:smooth?.48:.78
   const rows=[[-.52,.99,.79],[-.09,1.19,1.52],[.12,1.14,.87],[.36,1.045,.49],
    [min(end[1]*.54,flare+.25),.97,.09],[end[1]*.73,.88,0],[end[1],taper,0]]
   for(const [i,[y,scale,ridge]] of rows.entries()){
    const center=mix(root,end,(y-root[1])/(end[1]-root[1]))
    const ring=flutes.map((f,j)=>{
     const angle=turn+j*2*PI/n+twist*min(1,y)
     const profile=scale+.046*sin(j*5+i*.66)+ridge*flare*f
     return shift(center,angle,r*profile,i>0&&i<4?.043*sin(j*4+i):0)
    })
    if(before)for(let j=0;j<n;j++){
     const k=(j+1)%n
     const tone=(.91+.09*sin(j*2.4)+.11*flutes[j])*rng(.93,1.06)
     barkFace(before[j],ring[j],ring[k],before[k],i<3?branch:bark,tone)
     if(i===1&&flutes[j]>.5){
      const foot=ring[j],a=turn+j*2*PI/n
      const toe=shift(foot,a+rng(-.43,.43),r*rng(1.2,2.3),-.22)
      const joint=shift(mix(foot,toe,.52),a+1.2,r*.24,.09)
      trunk(foot,joint,r*.43,branch,r*.22,5)
      trunk(joint,shift(toe,a,.05,-.32),r*.23,branch,.009,4)
     }
    }
    before=ring
   }
  }
  const season=area===0&&Number.isFinite(state?.turn)?
   (typeof Game!=='undefined'?Game:require('./game.js')).season(state):0
  const bare=species===birch||species===rowan||area===0&&season===3&&species!==whitepine&&species!==hiba
  if(species===pine||species===spruce||species===whitepine||species===hiba||species===juniper){
   const hinoki=species===hiba,low=species===juniper
   const fir=species===spruce||hinoki,white=species===whitepine
   const bend=shift([0,h*.47,0],turn,white?.24:.046,0)
   const top=shift(bend,turn+2.3,white?.48:.1,h*.53)
   const stem=y=>y<bend[1]?mix(root,bend,(y-root[1])/(bend[1]-root[1])):mix(bend,top,(y-bend[1])/(h-bend[1]))
   const upper=species===pine?'#a66139':bark
   if(root[1]<bend[1])bole(bend,.62,detail?11:6)
   trunk(root[1]<bend[1]?bend:root,top,r*.63,upper,.016,detail?8:5)
   const whorls=low?7:fir?11:8,n=distant?4:9
   const needles=w.needles||quad
   const color=low?'#39655b':hinoki?'#245c39':white?'#33715b':fir?'#1d463d':'#2e594c'
   for(let i=0;i<whorls;i++){
    const f=i/whorls,level=h*((low?.14:hinoki?.18:fir?.24:white?.40:.50)*(1-f)+.99*f)
    const start=stem(max(root[1],level)),phase=turn+i*2.4
    const span=(low?1.07:hinoki?2.02:fir?1.65:white?1.93:1.66)*(1-(fir?f:f*f)*.87)
    for(let j=0;j<n;j++){
     const a=phase+j*PI*2/n+random(-.22,.22),reach=span*random(.69,1.11)
     const rise=reach*(low?.61:hinoki?-.18:fir?-.41:white?.06:.10)+.27*f+random(-.18,.16)+(hinoki?.32*sin(a*3.1+i):0)
     const p=(t,side=0,dy=0)=>shift(shift(start,a,reach*t,max(cut-start[1],rise*t+dy*reach)),a+PI/2,side*reach,0)
     const tilt=sin(5*a)*.31,tone=.74+.53*f+random(-.16,.18)
     // Sample the same nine axes at walking distances. Thin only
     // after the random draws to keep the other boughs in place.
     if(!detail&&!distant&&(j+i)%3===2)continue
     const width=distant?.88:detail?.61:.72
     if(detail&&j%3===0)rod(start,p(.89),.029,branch,.006,4)
     if(detail&&hinoki&&j%2===0&&level>cut+.48){
      // Flattened sprays with a lighter underside at the ends of the boughs.
      for(let l=-2;l<=2;l++){
       const angle=a+l*.46,u=p(.81),v=shift(u,angle,.42-.03*l*l,-.1)
       blade(w,u,v,.086,angle,'#559057',tone)
       tri(u,shift(v,angle+.58,-.13,-.04),v,'#acc79e',tone)
      }
     }
     if(detail&&low&&i<5&&j%2===1){
      if(!cut)rod(start,p(.81),.043,branch,.011,4)
      for(let l=-1;l<=1;l++)fruit(p(.86+.05*l,.052*l,.076),.034,'#2b3d67')
     }
     needles(p(-.06,-width,-tilt),p(-.06,width,tilt),p(1.16,width,.06+tilt),p(1.16,-width,.06-tilt),color,tone)
     if(snow&&j%4!==1)needles(p(.04,-width*.83,.08-tilt),p(.04,width*.83,.08+tilt),
      p(1.08,width*.83,.11+tilt),p(1.08,-width*.83,.11-tilt),'#e2eff9',tone)
     if(!distant&&(detail||j%2===0)){
      needles(p(-.04,-.08,-.36),p(-.04,.08,.36),p(1.14,.08,.41),p(1.14,-.08,-.29),color,tone*.95)
     }
    }
   }
   return true
  }
  if(species===pandanus){
   const fork=[0,max(cut,h*.54),0]
   if(cut<fork[1])bole(fork,.71,detail?10:6)
   stilts(1.48,.94,detail?8:5)
   for(let i=0;i<3;i++){
    const a=turn+i*PI*2/3,joint=shift(fork,a,.72,.47),end=shift(joint,a+.27,.32,h*(.29+.08*cos(i)))
    trunk(fork,joint,.127,bark,.104,detail?7:4)
    trunk(joint,end,.11,bark,.078,detail?6:4)
    const n=detail?31:distant?9:17
    for(let j=0;j<n;j++){
     const t=a+j*2.4,f=j/n,span=(.33+1.02*f)*fine(.84,1.12)
     const lift=1.17-2.22*f+fine(-.16,.16)
     const q=shift(end,t,span*.47,.44*lift+.39),v=shift(end,t,span,lift)
     const color=f<.34?'#94b744':f>.82?'#276341':'#4b8b39'
     if(!detail)blade(w,end,v,.168,t,color)
     else for(const s of [-1,1]){
      const u=shift(q,t+PI/2,.093*s,.016)
      const mid=shift(end,t,span*.81,.8*lift+.24)
      const edge=shift(mid,t+PI/2,.051*s,.014)
      tri(end,u,q,color,s>0?1:.77)
      quad(u,edge,mid,q,color,s>0?1.08:.82)
      tri(edge,v,mid,color,s>0?.89:.66)
     }
    }
    const head=shift(end,a,.38,-.5)
    rod(end,head,.025,'#91814d',.032,4)
    fruit(head,.18,'#cb5e18',1.24)
    if(detail)for(let j=0;j<16;j++)fruit(shift(head,j*2.4,.136,(j%3-1)*.089),.071,j%3?'#f7a62f':'#da5622')
   }
   return true
  }
  if(species===palm||species===buriti||species===socratea){
   const fan=species===buriti
   const top=shift([0,h,0],turn,fan?.06:.24,0),neck=mix(root,top,.87)
   if(species===socratea){
    stilts(2.08,1.17,detail?11:7)
    trunk([0,max(cut,1.27),0],neck,r*.84,bark,r*.68,detail?10:6)
   }else bole(neck,.68,detail?11:7)
   rod(neck,top,r*.71,fan?bark:'#70933f',r*.61,detail?11:7)
   if(detail)for(let k=species===socratea&&!cut?6:1;k<21;k++){
    const f=k/21,p=mix(root,neck,f),d=baseRadius*(1-f)+r*.68*f+.005
    rod(p,[p[0],p[1]+.027,p[2]],d,grain,d,10)
   }
   const n=distant?9:species===socratea?12:14
   for(let i=0;i<n;i++){
    const f=i/(n-1),a=turn+i*2.4,rise=1.5-f*2.66,radius=(fan?1.15:2.34)*(.57+.46*sin(2.36*f))
    const color=f>.72?'#2b663a':i%2?'#77a93f':'#449442'
    if(fan){
     const tip=shift(top,a,radius,rise*.67)
     rod(top,tip,.055,'#938749',.027,4)
     const m=distant?6:detail?18:10
     const edge=t=>shift(tip,a+t*1.14,1.31-.19*t*t,.58*rise-.59*t*t-.14)
     for(let k=0;k<m;k++){
      const t=k*2/m-1,mid=edge(t+1/m)
      const q=shift(mid,a+t*1.14,.21,-.32)
      const left=edge(t),right=edge(t+2/m)
      tri(tip,left,mid,color,1.18);tri(tip,mid,right,color,.79)
      if(!distant)tri(left,q,right,color,.89)
     }
    }else if(!distant)frond(w,top,a,rise,radius,.75,.49,detail?16:10,color)
    else{
     const mid=shift(top,a,radius*.48,rise*.48+.7),tip=shift(top,a,radius,rise)
     const left=shift(mid,a+PI/2,.42,-.15),right=shift(mid,a-PI/2,.42,-.15)
     quad(top,left,tip,mid,color);quad(top,mid,tip,right,color,.78)
    }
   }
   return true
  }

  const red=species===maple,high=species===gum||species===tauari||species===quandong,umbrella=species===cecropia
  const heightRatio=high?.59:umbrella?.61:red?.32:species===fig?.37:species===cacaui?.54:.4
  const lean=high?.09:red?.39:.22
  const fork=shift([0,0,0],turn,lean,h*heightRatio)
  const tip=shift(fork,turn+1.95,lean*1.4,h*.92-fork[1])
  const lower=fork[1]>root[1],stemBase=lower?fork:root
  if(lower)bole(fork,.74,detail?12:7)
  trunk(stemBase,tip,r*.77,bark,r*.12,detail?8:5)
  if(!cut&&!distant&&!detail&&(species===fig||species===tauari||species===quandong)){
   for(let j=0;j<6;j++){
    const a=turn+j*2.4,width=r*fine(1.66,species===tauari?3.47:2.85)
    const anchor=shift([0,-.1,0],a,width,0),p=mix(root,fork,.74/(fork[1]-root[1]))
    const high=mix(root,fork,fine(1.41,1.86)/(fork[1]-root[1]))
    const side=d=>shift(p,a+d,r,.04)
    tri(high,anchor,side(.64),branch);tri(high,side(-.64),anchor,bark)
    rod(p,anchor,r*.52,branch,r*.09,5)
   }
  }
  // Cacauí blooms on the bole itself, within sight of a passing camper.
  if(species===cacaui&&!cut&&!distant)for(let j=0;j<(detail?11:6);j++){
   const a=turn+j*2.4,f=.32+.056*j
   const cushion=shift(mix(root,fork,f),a,r*(1.14-.26*f),0)
   fruit(cushion,.102,'#852135')
   if(detail)for(let l=0;l<5;l++){
    const t=l*2.4,p=shift(shift(cushion,a+PI/2,.081*cos(t),.089*sin(t)),a,.055,0)
    for(let m=0;m<5;m++){
     const b=m*PI*.4,q=shift(p,a,.034,0)
     tri(p,shift(q,a+PI/2,.046*cos(b),.046*sin(b)),shift(q,a+PI/2,.046*cos(b+.9),.046*sin(b+.9)),m%2?'#cd3340':'#ac182f')
    }
    fruit(shift(p,a,.025,0),.011,'#ffc379')
   }
  }
  if(lower&&!distant){
   const pale=species===birch,rough=species===oak||species===gum||species===tauari
   if(pale||rough&&detail)for(let j=0;j<(detail?36:11);j++){
    const f=fine(.13,.97),p=mix(root,fork,f),a=j*2.4
    const d=baseRadius*(1-f)+r*.74*f+.003,u=fine(.14,.51)
    const at=(t,y)=>shift(p,a+t,d,y)
    if(pale)quad(at(-u,0),at(0,.033),at(u*.87,.015),at(.08,-.016),j%3?grain:'#958576')
    else tri(at(-.12,.02),at(.08,0),at(.04,.23+u),grain)
   }
  }
  let leaf=species===fig?['#164632','#1e713a','#54a342']:
   species===katsura?['#386432','#60913c','#97b846']:
   species===quandong?['#1c553b','#28764b','#73a638']:
   species===cacaui?['#153d24','#2c6c31','#759b38']:
   species===laurel?['#285335','#43883b','#80a942']:
   species===gum?['#365749','#507864','#8caa69']:
   species===tauari?['#103e27','#25682e','#699735']:
   species===arapari?['#274d29','#458136','#91ac36']:
   species===cecropia?['#60825a','#77a650','#a0c369']:
   species===oak?['#2e522e','#527236','#84a743']:
   species===wingnut?['#2a6246','#428646','#9ab543']:
   red?['#548132','#7fa838','#add84e']:['#2e5735','#427537','#739733']
  if(area===0&&season===2){
   leaf=red?['#92252d','#c43d24','#ec7327']:species===oak?['#774020','#ac642a','#d89533']:
    species===katsura?['#a07518','#e2b42c','#ffdf47']:
    species===wingnut?['#7c7926','#a6a62e','#dbbd45']:['#8b601e','#d38a20','#edbc3c']
  }
  const light=area===0&&season===0?1.22:1
  const armCount=umbrella?6:distant?6:9,arms=[]
  for(let i=0;i<armCount;i++){
   const f=i/armCount,a=turn+i*2.4+random(-.14,.14)
   const start=mix(stemBase,tip,f*.95)
   const reach=species===rowan?1.26:species===quandong?1.88:species===birch?.97:species===wingnut?1.05:species===tauari?2.13:species===fig?1.79:1.42
   const length=reach*(1-f*f*.74)*random(.83,1.14)
   const spread=(species===quandong?.98:species===tauari?1.49:species===gum?.84:species===fig?1.31:red?1.02:1.18)*(1-f*.23)*random(.92,1.16)
   const up=h*(umbrella?.18:species===wingnut?.14:.09)*random(.75,1.19)
   const joint=shift(start,a-.14,length*.53,up*.23)
   arms.push({a,start,joint,end:shift(start,a,length,up),spread})
  }

  // Build overlapping crowns at full scale with thinner secondary shoots
  // nearby. Only the fringing detail changes with camera distance.
  function spray(p,a,size,shade){
   const k=shade*light
   const height=size*(red?.42:species===gum?.49:species===wingnut?.82:.64)
   if(!distant&&w.leaves){
    // Seed each crown separately so extra close-up shoots do not reshuffle
    // the next branch. Mid-distance crowns share the same textured fans.
    const fine=sequence(seed^Math.imul(Math.round(a*10000),7919)^Math.round(p[1]*1000))
    // A fan of leafy shoots at several inclinations. The outer ends roll
    // around the stalk so the silhouette stays broken from underneath too.
    const small=size<.75,n=small?7:13
    const compound=species===wingnut||species===arapari
    for(let j=0;j<n;j++){
     const t=a+j*2.4+fine(-.18,.18),tier=j%3
     const lift=height*([-.39,.28,.97][tier]+fine(-.25,.27))
     const span=size*fine(.96,1.39)*(tier===2?.62:1)
     const start=shift(p,t,-.085*size,-.13*height)
     const end=shift(p,t,span,lift-(species===gum?.42*size:0))
     const width=size*fine(.51,.76)*(compound||species===gum?.76:1)
     const roll=fine(-1.17,1.17)
     const corner=(point,s)=>shift(point,t+PI/2,s*width*cos(roll),s*width*sin(roll))
     const tint=k*fine(.83,1.22)*(tier===0?.86:1)
     if(!detail&&j%4===3)continue
     w.leaves(corner(start,-.74),corner(start,.74),corner(end,1),corner(end,-1),leaf[tier],tint)
     if(!detail||small||j%2)continue
     const tip=mix(start,end,.79)
     if(red){
      for(let i=-2;i<=2;i++)tri(tip,shift(tip,t+i*.55,.22-.018*i*i,-.06),
       shift(tip,t+i*.55+.73,.108,.009),leaf[tier],tint)
     }else if(compound){
      for(let i=0;i<3;i++)for(const s of [-1,1]){
       const base=mix(tip,end,i/3),side=shift(base,t+s*1.06,.16,-.057)
       blade(w,base,side,.048,t+s*1.06,leaf[tier],tint)
      }
     }else blade(w,tip,end,width*(species===gum?.078:.14),t,leaf[tier],tint)
    }
    return
   }
   const top=shift(p,a,-.14*size,height*.91),bottom=shift(p,a,.12*size,-height*.54)
   const small=size<.75,n=detail?(small?5:8):distant?3:4,edge=[],crown=[]
   for(let j=0;j<n;j++){
    const angle=a+j*2*PI/n
    edge.push(shift(p,angle,size*fine(.67,1.04),height*fine(-.32,.45)))
    crown.push(shift(p,angle+.36,size*fine(.37,.82),height*fine(.39,1.12)))
   }
   for(let j=0;j<n;j++){
    const from=edge[j],to=edge[(j+1)%n],high=crown[j],prev=crown[(j+n-1)%n]
    if(distant)tri(top,to,from,leaf[j%3?2:1],k)
    else{
     tri(top,high,prev,leaf[j%3?2:1],k*fine(.79,1.19))
     tri(prev,high,from,leaf[j%4===0?2:1],k*fine(.79,1.16))
     tri(high,to,from,leaf[0],k*fine(.88,1.29))
    }
    tri(bottom,from,to,leaf[j%3?0:1],k*fine(.68,.96))
    if(!detail)continue
    const angle=a+j*2*PI/n
    for(let b=small?1:0;b<2;b++){
     const start=b?from:high
     const d=size*fine(.16,.39),theta=angle+fine(-.37,.42)
     const end=shift(start,theta,d,species===gum?-d*1.34:height*fine(b?-.33:-.17,b?.16:.26))
     if(red){
      for(let i=-2;i<=2;i++)tri(start,shift(end,theta+i*.47,d*(1-.08*i*i),-.04),
       shift(end,theta+i*.47+.9,d*.46,0),leaf[b?1:2],k)
     }else if(species===wingnut||species===arapari){
      for(let i=0;i<4;i++){
       const base=mix(start,end,i/4),tip=mix(start,end,(i+1)/4)
       for(const side of [-1,1])tri(base,tip,shift(tip,theta+side*.86,d*.42,-.065),leaf[b?1:2],k)
      }
     }else blade(w,start,end,d*(species===gum?.18:.41),theta,leaf[b?1:2],k)
    }
   }
  }
  // Cecropia leaves are clustered on long stalks at the growing tips.
  function rosette(p,a){
   const n=detail?8:5,m=detail?10:6
   for(let i=0;i<n;i++){
    const t=a+i*2.4,mid=shift(p,t,.45+.15*sin(i),.31+.26*cos(i))
    if(distant)tri(p,mid,shift(p,t+PI/2,.048,0),'#809744')
    else rod(p,mid,.017,'#809744',.01,3)
    const lobe=(f,len)=>shift(mid,t+f*PI*2/m,len,-len*(.22+.29*cos(f*PI*2/m)))
    for(let j=0;j<m;j++){
     const tip=lobe(j,.51+.14*sin(j*1.9))
     tri(mid,lobe(j-.47,.23),tip,leaf[1],.9+.17*cos(i+j))
     if(!distant)tri(mid,tip,lobe(j+.47,.23),leaf[2])
    }
   }
  }
  if(!cut&&species===katsura){
   for(let j=0;j<4;j++){
    const a=turn+j*PI*.5,base=shift(root,a,r*.68,0)
    const elbow=shift(base,a,.29+.13*cos(j*5),.94),end=shift(elbow,a+.31,.42+.32*sin(j*3.6),h*(.32+.065*j))
    trunk(base,elbow,.141,branch,.117,detail?7:4)
    trunk(elbow,end,.119,bark,.025,detail?6:4)
    if(detail){
     const side=mix(elbow,end,.72),branchTip=shift(side,a+.77,.68,.66)
     trunk(side,branchTip,.062,bark,.013,4)
     if(!bare)spray(branchTip,a+.77,.6,.84)
    }
    if(!bare)spray(end,a,.71,.87)
    else for(let k=0;k<3;k++)rod(end,shift(end,a+2.4*k,.57,.68),.034,bark,.009,4)
   }
  }
  for(const [i,{a,start:origin,joint,end,spread}] of arms.entries()){
   const radius=r*(.47-i*.029)
   if(detail){
    const shoulder=shift(mix(origin,joint,.37),a+.89,radius*.48,radius*.46)
    trunk(origin,shoulder,radius*1.32,bark,radius*.82,6)
    trunk(shoulder,joint,radius*.86,bark,radius*.67,5)
    trunk(joint,end,radius*.7,branch,radius*.19,4)
   }else if(!distant&&!bare){
    rod(origin,joint,radius,branch,radius*.71,3)
    rod(joint,end,radius*.71,branch,radius*.18,3)
   }else if(bare||i<3)rod(origin,end,radius,branch,radius*.18,3)
   if(bare){
    if(species===rowan&&!distant&&i%3!==1){
     const bunch=shift(end,a,.07,-.12)
     rod(end,bunch,.013,grain,.006,3)
     if(detail)for(let k=0;k<9;k++)fruit(shift(bunch,k*2.4,.092,(k%3-1)*.041),.046,k%2?'#db3c1a':'#ae2c26')
     else fruit(bunch,.104,'#d63b1d')
    }
    if(snow&&detail)rod(shift(joint,a,0,.035),shift(end,a,0,.027),radius*.58,'#e5f3fd',.009,4)
    for(let k=0;k<(detail?5:distant?1:3);k++){
     const angle=a+sin(2.41*k)*1.24
     const p=detail&&k%2?joint:end,q=shift(p,angle,.29+.15*cos(k),.41+.33*sin(k*2))
     rod(p,q,.022,grain,.007,3)
     if(detail)for(const side of [-1,1]){
      const tip=shift(q,angle+.83*side,.24,.23+side*.18)
      rod(q,tip,.009,grain,.002,3)
     }
    }
   }else if(umbrella)rosette(end,a)
   else{
    if(species===quandong&&!distant){
     const stem=shift(end,a,.58,-.33)
     blade(w,stem,shift(stem,a,.47,-.38),.139,a,'#d4542d')
     if(detail){
      rod(end,stem,.016,grain,.007,3)
      for(let k=0;k<6;k++){
       const point=shift(stem,k*2.4,.108,-.14-.06*(k%3))
       tri(stem,shift(stem,k*2.4,.022,0),point,'#7a7438')
       fruit(point,.055,k%2?'#367ddd':'#2855ac')
      }
     }
    }
    if(detail){
     const twin=shift(joint,a+.93,spread*.57,spread*.32)
     rod(joint,twin,radius*.46,branch,radius*.08,3)
     spray(twin,a+.93,spread*.57,.77+i*.027)
    }
    if(species===fig&&!distant&&i<5)for(let k=0;k<(detail?3:1);k++){
     const p=detail?mix(joint,end,.3+.24*k):mix(origin,end,.72)
     const endY=max(cut,p[1]-(.83+.46*k+.32*sin(i)))
     rod(p,[p[0]+.026,endY,p[2]-.047],.018,branch,.006,3)
    }
    spray(end,a,spread,.85+i*.035)
   }
  }
  if(umbrella)rosette(tip,turn)
  else if(!bare)spray(tip,turn,high?1.24:1,1.16)
  return true
 }
 // Reuse the canopy cutout and the same bark tones for the layer of
 // shade-loving vegetation between the grass and the first large branches.
 function understory(w,area,variant,season){
  const rand=sequence(61347+area*4753+variant*809)
  const warm=area===1||area===3,autumn=area===0&&season===2
  const colors=autumn?['#824427','#a85e29','#d29a35']:warm?
   ['#185638','#367741','#6d9f35']:['#315436','#598534','#91a842']
  const at=[0,-.09,0],width=(p,a,d,y=0)=>shift(p,a+PI*.5,d,y)
  if(!variant){
   const bare=area===0&&season===3
   // A handful of arching, branched shoots, with leaves in light and
   // shade. Roll each fan independently so it reads at ground level too.
   for(let i=0;i<5;i++){
    const angle=i*2.4,tip=shift(at,angle,.26+rand(0,.34),1.77-i*.23)
    const p=shift(mix(at,tip,.53),angle+1,.13,0)
    w.rod(at,p,.029,'#554331',.017,4)
    w.rod(p,tip,.019,'#694c34',.006,4)
    for(let j=0;j<5;j++){
     const a=angle+2.4*j,start=mix(p,tip,j*.19),d=.63+rand(0,.19)
     const end=shift(start,a,d,rand(.12,.51))
     if(bare){w.rod(start,end,.011,'#745440',.002,3);continue}
     const roll=rand(-.78,.78)
     w.leaves(width(start,a,-.28,-roll*.27),width(start,a,.28,roll*.27),
      width(end,a,.52,roll*.49),width(end,a,-.52,-roll*.49),colors[Math.floor(j/2)],rand(.8,1.12))
    }
   }
   return
  }
  // Wide folded blades in the rainforest, fine paired pinnae on the
  // deciduous forest floor. Both grow as rosettes, not upright grass.
  for(let i=0;i<9;i++){
   const a=i*2.4,f=i/9,r=rand(.55,.81)*(.62+.62*f),h=rand(.77,1.04)*(1-.74*f)
   const curve=t=>shift(at,a,r*t,h*t+.32*sin(t*PI))
   let p=at
   const color=colors[i%3]
   for(let j=1;j<=7;j++){
    const t=j/7,q=curve(t)
    if(warm){
     const edge=(u,s)=>{
      const span=sin(u*PI)*.163
      return width(curve(u),a,s*span,-span*.52)
     }
     for(const s of [-1,1])w.quad(p,edge(t-1/7,s),edge(t,s),q,color,(.68+.52*t)*(s<0?.76:1))
    }else{
     w.tri(width(p,a,-.011),width(p,a,.011),q,'#6c8233')
     for(const s of [-1,1]){
      const tip=shift(width(p,a,s*(.026+.113*sin(t*PI))),a,.132,.036)
      w.tri(p,q,tip,color,.6+.64*t)
     }
    }
    p=q
   }
  }
 }
 // The title scene batches many trees into one geometry. Project the same
 // species models directly into that batch without seeding the world RNG.
 function drawAt(w,x,y,z,h,state,detail=false){
  const area=state?.map??0,v=variant(x,z,state),scale=h/wood(area,v).h
  const a=x+z,c=cos(a)*scale,s=sin(a)*scale
  const point=([u,v,d])=>[x+c*u+s*d,y+v*scale,z+c*d-s*u]
  const face=fn=>(p,q,r,t,color,k)=>fn(point(p),point(q),point(r),point(t),color,k)
  const batch={
   rod:(p,q,r,color,d=r,n)=>w.rod(point(p),point(q),scale*r,color,scale*d,n),
   tri:(p,q,r,color,k)=>w.tri(point(p),point(q),point(r),color,k),
   quad:face(w.quad),needles:face(w.needles||w.quad)
  }
  return draw(batch,area,v,false,0,state,!detail)
 }
 return {kind,draw,drawAt,understory,material,catalog,variant,wood,leafTexture}
})()
if(typeof module!=='undefined')module.exports=ForestTrees
