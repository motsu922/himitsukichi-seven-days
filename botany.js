// One indexed mesh per species, shared between all the individual, pickable plants.
function Botany({scene,ground,cam,onRoad}){
 const T=THREE,{sin,cos,PI,min,max,abs,hypot,floor}=Math,tau=PI*2
 const catalog=[
  [0,'fern','イノデ','Polystichum polyblepharum','木陰の林床',
   '木陰の林床に広がるシダ。羽根のような葉の中心で、新芽が渦を巻く。'],
  [0,'balloon','キキョウ','Platycodon grandiflorus','夏から秋の草地',
   '日当たりのよい草地に咲く。袋のようなつぼみが開くと、青紫の星になる。'],
  [0,'bell','ホタルブクロ','Campanula punctata','夏の林縁',
   '林の縁でうつむく釣り鐘形の花。口の内側に小さな斑点がある。'],
  [0,'lily','ヤマユリ','Lilium auratum','夏の雑木林',
   '木漏れ日の下で大きな花を開く。白い花びらに金色の筋と赤褐色の斑点が入る。',true],
  [0,'aster','ノコンギク','Aster microcephalus var. ovatus','秋の草地',
   '草地の淡い藤色の花。黄色い中心部も、小さな花の集まり。'],
  [0,'dandelion','タンポポ','Taraxacum spp.','春の草地',
   '地面に広がるギザギザの葉から、枝分かれしない花茎を伸ばす。'],
  [0,'daylily','ニッコウキスゲ','Hemerocallis dumortieri var. esculenta','夏の山の草原',
   '山の草原を彩る橙色の花。一輪の花は一日ほどでしぼむ。'],
  [0,'ichige','キクザキイチゲ','Anemone pseudoaltaica','春の林床',
   '雪が解けるころ、菊のような花を茎の先に一輪だけ開く。白や青紫の花がある。'],
  [0,'katakuri','カタクリ','Erythronium japonicum','春のブナ林',
   '春先の木陰で、淡い紅紫色の花が下を向く。六枚の花びらが上へ反り返る。',true],
  [0,'reed','ガマ','Typha latifolia','夏から秋の水辺',
   '水際に立つ長い葉と、茶色い円柱の穂。熟すと綿毛が風に乗る。'],
  [0,'iris','カキツバタ','Iris laevigata','初夏の湿地',
   '浅い水辺の紫色の花。垂れた花びらの根元に、白い筋が走る。'],
  [0,'arum','ミズバショウ','Lysichiton camtschatcensis','雪解けの湿地',
   '雪解け水が集まる湿地に育つ。白い部分は葉の仲間で、中の黄色い穂に花が並ぶ。',true],
  [0,'nirinso','ニリンソウ','Anemone flaccida','春の沢沿い',
   '沢沿いの林に群れる。一本の茎から、少しずつ時期をずらして二輪の白い花が開く。'],
  [1,'goatfoot','グンバイヒルガオ','Ipomoea pes-caprae','海辺の砂地',
   '砂の上につるを伸ばし、濃い桃色の花を開く。葉先の切れ込みは相撲の軍配にそっくり。'],
  [1,'seahibiscus','オオハマボウ','Hibiscus tiliaceus','海岸林の縁',
   '海辺の低木。朝は中心が暗い赤色の黄色い花が開き、夕方にかけて橙色に変わる。'],
  [1,'riverlily','リバーリリー','Crinum pedunculatum','海辺の湿地',
   '幅広い帯状の葉の間から太い花茎が伸び、細く長い白い花びらが放射状に広がる。',true],
  [1,'nest','シマオオタニワタリ','Asplenium nidus','熱帯雨林の木陰',
   'つやのある長い葉を輪のように広げるシダ。鳥の巣に似た中心に落ち葉がたまる。'],
  [2,'lichen','トナカイゴケ','Cladonia rangiferina','乾いた松林',
   '雪の切れ目にのぞく灰白色の地衣類。細かく枝分かれした先が少しうつむく。'],
  [2,'lingon','コケモモ','Vaccinium vitis-idaea','松林の林床',
   '雪の下でも緑の葉を残す小さな低木。枝の先に、厚くて丸い葉が集まる。'],
  [3,'heliconia','ヘリコニア・アクミナタ','Heliconia acuminata','熱帯雨林の林床',
   '赤い舟形の部分は葉が変化したもの。その中から白い筒状の花が立ち上がる。',true],
  [3,'maidenhair','アジアンタム・トメントスム','Adiantum tomentosum','川沿いの木陰',
   '湿った木陰のシダ。黒っぽい細い軸に、柔らかな緑色の小葉が並ぶ。'],
  [3,'goeppertia','カラテア・パナメンシス','Goeppertia panamensis','水辺の林床',
   '川沿いの薄暗い林床でも光を集められるように、楕円形の大きな葉を広げる。']
 ].map(([map,id,name,latin,habitat,description,rare=false])=>({id:'flora-'+id,map,name,latin,habitat,description,rare}))
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),up=V(0,1),zero=V(0,-.036,0)
 const move=(p,d,s)=>p.clone().addScaledVector(d,s)
 const radial=a=>V(cos(a),0,sin(a))
 function direction(axis,a){
  const u=V().crossVectors(abs(axis.y)>.92?V(0,0,1):up,axis).normalize()
  return u.applyAxisAngle(axis,a)
 }
 const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 const shapes=new Map()
 const leaf=0x326635,lime=0xa5bd4e,stem=0x668330,cream=0xfff5d4,gold=0xffb51d
 function model(k){
  if(shapes.has(k))return shapes.get(k)
  const positions=[],colors=[],indices=[]
  function point(v,c,brightness=1){
   positions.push(v.x,v.y,v.z)
   colors.push(c.r*brightness,c.g*brightness,c.b*brightness)
   return positions.length/3-1
  }
  function strip(a,b,c,d){indices.push(a,b,c,b,d,c)}
  // Lathed stacks make stems, fuzzy spikes, pollen sacs and fluted corollas.
  function lathe(p,axis,profile,sides=7,lobes=0){
   let prev
   for(const [h,r,c,fold=0] of profile){
    const base=positions.length/3,tone=new T.Color(c)
    for(let j=0;j<sides;j++){
     const a=tau*j/sides,f=cos(a*lobes)
     const v=move(p,axis,h+fold*f).addScaledVector(direction(axis,a),r+fold*.56*f)
     point(v,tone,1+f*(lobes?0.12:0))
     if(prev!=null){const next=(j+1)%sides;strip(prev+j,prev+next,base+j,base+next)}
    }
    prev=base
   }
  }
  function twig(p,q,r=.008,c=stem,end=r*.72){
   const d=q.clone().sub(p),len=d.length()
   lathe(p,d.normalize(),[[0,r,c],[len,end,c]],5)
   return q
  }
  function bead(p,axis,r,c,l=r,sides=6){
   lathe(p,axis,[[-l,0,c],[-l*.35,r*.87,c],[l*.38,r,c],[l,0,c]],sides)
  }
  // Each ribbon follows its own curved midrib, with curled edges and a vein.
  function blade(p,axis,out,len,w,rise,bow,base,tip,shape=.8,steps=5,tooth=0){
   const across=V().crossVectors(axis,out).normalize(),start=new T.Color(base),end=new T.Color(tip)
   let prev
   for(let j=0;j<=steps;j++){
    const t=j/steps,tone=start.clone().lerp(end,t)
    const center=move(p,out,len*t).addScaledVector(axis,rise*t+4*t*(1-t)*bow)
    const half=w*(.017+sin(PI*t)**shape)*(.8+.36*t)*(j%2?1:1-tooth)
    const edge=move(center,axis,.25*half),ix=point(move(edge,across,-half),tone,.84)
    point(center,tone,1.16);point(move(edge,across,half),tone,.93)
    if(prev!=null)for(let n=0;n<2;n++)strip(prev+n,prev+n+1,ix+n,ix+n+1)
    prev=ix
   }
  }
  function tuft(n,len,w,rise,bow,c=leaf,d=lime,base=zero,tooth=0){
   for(let j=0;j<n;j++){
    const f=.82+.18*cos(j*3.7)
    blade(base,up,radial(j*2.4),len*f,w,rise*(1.2-f*.54)+.08*sin(j*2),bow*f,c,d,.78,tooth?10:6,tooth)
   }
  }
  function stalk(h,a,reach,n=0,width=.009){
   const v=radial(a),p=move(zero,v,reach*.26);p.y=h*.55
   const q=move(zero,v,reach);q.y=h
   twig(zero,p,width);twig(p,q,width*.72)
   for(let j=0;j<n;j++){
    const t=(j+1)/(n+2),from=t<.55?zero.clone().lerp(p,t/.55):p.clone().lerp(q,(t-.55)/.45)
    blade(from,up,radial(a+j*2.4),.17-.07*t,.043,.055,.025,leaf,lime)
   }
   return q
  }
  function petals(p,axis,n,r,w,rise,curve,c,d,phase=0,shape=.5){
   for(let j=0;j<n;j++){
    const a=j*tau/n+phase
    blade(p,axis,direction(axis,a),r*(1+.05*sin(j*7)),w,rise+r*.09*sin(a*4),curve,c,d,shape,4)
   }
  }
  function flower(p,axis,r,c,n=10){
   petals(p,axis,n,r,r*1.54/n,r*.13,r*.09,cream,c)
   bead(move(p,axis,r*.11),axis,r*.28,gold,r*.15,8)
  }
  function trumpet(p,axis,r,h,c,d){
   lathe(p,axis,[[0,.006,leaf],[h*.12,r*.23,c],[h*.45,r*.41,c],
    [h*.8,r*.64,d],[h,r,d,.012]],20,5)
   bead(move(p,axis,h*.62),axis,r*.11,cream,h*.25)
  }
  function lily(p,axis,r,white){
   const foot=white?0xffd15e:0xe4530f,edge=white?0xfffce4:0xffbc16
   for(let j=0;j<6;j++){
    const v=direction(axis,tau*j/6),w=r*(j%2?0.225:.30)
    blade(p,axis,v,r,w,.12*r,.37*r,foot,edge,.74,7)
    if(white){
     blade(p,axis,v,r*.83,r*.045,.31*r,.29*r,0xf6b322,0xffed85)
     for(let b=0;b<4;b++){
      const t=.29+b*.116
      const q=move(p,v,r*t).addScaledVector(axis,r*(.12*t+1.48*t*(1-t)+.043))
      q.addScaledVector(V().crossVectors(v,axis),w*(b%2?0.37:-.51))
      bead(q,axis,.004,0x953025,.002,4)
     }
    }
    const end=move(p,axis,r*(.54+.12*sin(j))).addScaledVector(v,r*.27)
    twig(p,end,.0027,cream)
    bead(end,v,.006,0x943716,.018)
   }
  }
  if(k===0){
   for(let j=0;j<6;j++){
    const v=radial(j*2.4),side=V().crossVectors(up,v)
    let p=zero
    for(let n=1;n<=8;n++){
     const t=n/8,h=(.24+.16*cos(j*3))*t+.19*sin(t*PI*.85)
     p=twig(p,move(zero,v,.48*t**1.4).addScaledVector(up,h),.008-.005*t)
     const l=.092*sin(PI*t)**.62+.025
     for(const sign of [-1,1]){
      const out=move(v,side,sign*1.7).normalize()
      blade(p,up,out,l,.022,.018,.012,j%2?0x234d35:leaf,0x8ab83b,.8,3)
     }
    }
   }
   let p=twig(zero,V(0,.48,0),.009)
   for(let j=1;j<=12;j++){
    const a=tau*j/11,r=.056-.003*j
    p=twig(p,V(.056-cos(a)*r,.48+sin(a)*r,0),.007,lime)
   }
  }else if(k===1){
   for(let j=0;j<3;j++){
    const a=j*2.4,p=stalk(.47+j*.072,a,.17,5),axis=move(up,radial(a),.7).normalize()
    if(j===1)bead(move(p,axis,.048),axis,.041,0x9378cf,.055,5)
    else{
     lathe(p,axis,[[0,.009,leaf],[.05,.041,0x4436a5],[.074,.068,0x704be1],[.098,.096,0x9881ff,.03]],10,5)
     petals(move(p,axis,.081),axis,5,.024,.006,.013,.009,cream,cream)
    }
   }
  }else if(k===2){
   const top=stalk(.68,0,.024,6)
   for(let j=0;j<4;j++){
    const a=j*2.4,v=radial(a),p=move(top,up,-j*.097)
    const bend=twig(p,move(p,v,.10).addScaledVector(up,.05),.005)
    const q=twig(bend,move(p,v,.16),.004)
    const axis=move(v,up,-2.2).normalize()
    lathe(q,axis,[[0,.01,leaf],[.026,.046,0x773877],[.107,.057,0xcb6898],[.144,.046,0xffbad8],[.158,.061,cream,.01]],15,5)
    for(let j=0;j<9;j++){
     const pt=move(q,axis,.118+.019*sin(j*1.9)).addScaledVector(direction(axis,j*2.4),.051)
     bead(pt,axis,.004,0x993859,.006,4)
    }
   }
  }else if(k===3||k===6){
   if(k===6)tuft(12,.37,.021,.38,.23)
   const p=stalk(k===3?0.89:.78,.4,.063,k===3?10:0,.012)
   for(let j=0;j<3;j++){
    const out=radial(.8+j*2.4),axis=move(out,up,.58+.43*j).normalize()
    const start=move(p,up,-j*.105),tip=twig(start,move(start,axis,.17),.007)
    if(j===1)bead(move(tip,axis,.073),axis,.024,k===3?0xe2e9a8:0xffb226,.084)
    else lily(tip,axis,k===3?0.162:.131,k===3)
   }
  }else if(k===4||k===5){
   if(k===5)tuft(10,.29,.045,.07,.077,leaf,lime,zero,.55)
   for(let j=0;j<4;j++){
    const a=2.4*j,p=stalk((k===4?0.56:.33)+.10*sin(a),a,.08+.049*j,k===5?0:5,.007)
    const axis=move(up,radial(a),.58).normalize()
    if(k===4)flower(p,axis,.088,0xcda2ff,14)
    if(k===5){
     petals(p,axis,19,.079,.012,.016,.006,0xec9405,0xffed20)
     petals(p,axis,13,.052,.012,.042,.006,0xed7b09,0xffce03,.1)
     bead(move(p,axis,.021),axis,.026,gold,.02)
    }
   }
  }else if(k===7||k===12){
   const pair=k===12
   for(let j=0;j<3;j++){
    const a=j*2.4,base=stalk(.14,a,.162,0,.005)
    tuft(6,.078,.026,.05,.023,leaf,0x6c9834,base,.41)
    for(let i=0;i<(pair?2:1);i++){
     const axis=move(up,radial(a+i*PI),.37).normalize()
     const tip=twig(base,move(base,axis,.145-i*.063),.004)
     flower(tip,axis,pair?.055:.081,pair?0xffffff:0xa69af4,pair?5:12)
    }
   }
  }else if(k===8){
   tuft(2,.25,.072,.09,.082,0x483e36,0x6e9433)
   const p=stalk(.31,0,.018,0,.006),q=twig(p,move(p,radial(0),.07),.005)
   const tip=twig(q,move(q,up,-.046),.005)
   for(let j=0;j<6;j++){
    const a=j*PI/3
    blade(tip,up,radial(a),.093,.024,.098,-.062,0xac3582,0xe3a7e8)
    const t=twig(tip,move(tip,radial(a),.014).addScaledVector(up,-.05),.002,cream)
    bead(t,up,.005,0x5d296a,.019)
   }
  }else if(k===9||k===10){
   tuft(13,.34,.026,k===9?1.02:.65,.18,0x284f30,0x8fab42)
   for(let j=0;j<3;j++){
    const a=j*2.4,p=stalk((k===9?0.95:.72)-j*.102,a,.105+.042*j)
    const axis=move(up,radial(a),.15).normalize()
    if(k===9){
     lathe(p,axis,[[0,.012,leaf],[.025,.032,0x6a381e],[.217,.031,0x8b431d],[.236,.01,0x774023],[.24,.01,0xd0a24f],[.324,.001,0xffdc8a]],9)
    }else{
     for(let b=0;b<3;b++){
      const v=direction(axis,tau*b/3)
      blade(p,axis,v,.139,.055,-.073,.073,0x5b42cb,0x814be5,.57,7)
      blade(p,axis,v,.104,.012,.014,.044,cream,0xd7dcff)
      blade(p,axis,direction(axis,tau*(b+.5)/3),.038,.023,.123,.03,0x352abb,0xbe99ff)
     }
    }
   }
  }else if(k===11){
   tuft(8,.31,.105,.32,.20,0x23512e,0x96c451)
   for(let j=0;j<2;j++){
    const v=radial(j*3),p=stalk(.34-j*.11,j*3,.12)
    blade(p,up,v,.091,.108,.256,.015,0xe1efb6,0xfffff8)
    for(const sign of [-1,1]){
     const side=V().crossVectors(v,up).multiplyScalar(sign)
     blade(p,up,side,.066,.056,.159,.021,0xeef1ca,0xffffff)
    }
    const axis=move(up,v,-.295).normalize()
    lathe(p,axis,[[0,.013,leaf],[.035,.021,0xf7d039],[.12,.018,0xf7e454],[.138,.008,0xffed8b]],9)
   }
  }else if(k===13){
   for(let j=0;j<4;j++){
    const a=j*2.4,v=radial(a),p=stalk(.13+.035*sin(a),a,.21,0,.005)
    for(let b=0;b<3;b++)for(const side of [-1,1])blade(p,up,radial(b*2.1+side*.29),.131,.045,.036,.03,0x305730,0x82ac4b,.5)
    trumpet(p,move(up,v,.39).normalize(),.108,.158,0x94218c,0xe95ab4)
   }
  }else if(k===14){
   for(let j=0;j<3;j++){
    const a=.4+j*2.4,p=stalk(.82-.124*j,a,.22,7,.017)
    tuft(6,.172,.059,.09,.032,0x173c2a,0x549344,move(p,up,-.15),.19)
    const axis=move(radial(a),up,.7).normalize()
    petals(p,axis,5,.161,.102,.026,.037,0x8f1d17,0xffde30,0,.47)
    const q=twig(p,move(p,axis,.151),.006,0xe4ac2e)
    for(let b=0;b<11;b++)bead(move(q,axis,-.012-.05*b/11).addScaledVector(direction(axis,b*2.4),.011),axis,.006,0xffc32e)
    bead(q,axis,.011,0xe9260a)
   }
  }else if(k===15){
   tuft(15,.46,.045,.36,.24,0x235836,0xa2c55d)
   const p=stalk(.764,1,.028,0,.02)
   for(let j=0;j<8;j++){
    const axis=move(radial(j*2.4),up,.61+.53*cos(j*3)).normalize()
    const q=twig(p,move(p,axis,.165),.008,0xb5c994)
    petals(q,axis,6,.105,.012,.024,.063,0xe5eead,0xfffef3)
    for(let b=0;b<3;b++)twig(q,move(q,axis,.097).addScaledVector(direction(axis,b*2.1),.043),.002,0x984137)
   }
  }else if(k===16){
   for(let j=0;j<14;j++){
    const v=radial(j*2.4),l=.39+.23*sin(j*2.4),h=.84-l
    blade(zero,up,v,l,.075,h,.29,0x205435,0x94c93c,.47,11,.12)
    blade(zero,up,v,l*.91,.006,h*.91+.09,.25,0x443528,0x887535)
   }
  }else if(k===17){
   // Cluster of forked lichen branches protruding through the snow.
   for(let j=0;j<14;j++){
    const p=move(zero,radial(j*2.4),.024*j),v=radial(j)
    const q=twig(p,move(p,v,.035).addScaledVector(up,.13+.043*sin(j)),.012,0x808372)
    for(let b=0;b<3;b++){
     const dir=radial(b*2.1+j),r=twig(q,move(q,dir,.041).addScaledVector(up,.054),.007,0xbdbfae)
     for(const side of [-1,1])twig(r,move(r,radial(b*2.1+j+side*.85),.03).addScaledVector(up,.028),.004,0xe4e3cd,.002)
    }
   }
  }else if(k===18){
   for(let j=0;j<8;j++){
    const a=j*2.4,p=move(zero,radial(a),.13),q=twig(p,move(p,radial(a),.065).addScaledVector(up,.19+.04*sin(j)),.006,0x753734)
    for(let b=0;b<7;b++)blade(p.clone().lerp(q,.33+b*.105),up,radial(b*2.4+j),.062,.024,.031,.008,0x27492a,0x68883c,.57)
    bead(q,up,.008,0x982e2a,.014)
   }
  }else if(k===19){
   for(let j=0;j<7;j++){
    const v=radial(j*2.4),p=twig(zero,move(zero,v,.119).addScaledVector(up,.32+.11*sin(j)),.012)
    blade(p,up,v,.45,.09,.32+.23*cos(j),.15,0x164c31,0x609839,.72,9)
   }
   const top=stalk(1.07,0,.04,0,.018)
   for(let j=0;j<5;j++){
    const v=radial(j*PI),p=move(top,up,-.093*j)
    blade(p,up,v,.155+.027*j,.046,.136,-.045,0xb41421,0xff5125)
    for(let b=0;b<3;b++){
     const q=move(p,v,.05+b*.028)
     lathe(q,move(up,v,.24).normalize(),[[0,.009,leaf],[.055,.009,cream],[.084,.006,cream],[.091,.004,0x303e28]],5)
    }
   }
  }else if(k===20){
   for(let j=0;j<6;j++){
    const a=j*2.4,v=radial(a),p=stalk(.18,a,.117,0,.004),q=twig(p,move(p,v,.31).addScaledVector(up,.17+.11*cos(j)),.004,0x3c2d29)
    for(let b=0;b<6;b++)for(const side of [-1,1]){
     const start=p.clone().lerp(q,b/6),dir=radial(a+side*1.16)
     blade(start,up,dir,.091-.005*b,.032,.017,.014,0x215a34,0x78b343,.5,5,.17)
    }
   }
  }else{
   for(let j=0;j<7;j++){
    const v=radial(j*2.4),p=twig(zero,move(zero,v,.127).addScaledVector(up,.32+.13*cos(j)),.009)
    blade(p,up,v,.298,.102,.079,.099,0x173c29,0x669447,.68,9)
    blade(p,up,v,.298,.006,.085,.103,0xb2bf64,0x8cac4e)
   }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(indices);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere()
  shapes.set(k,g)
  return g
 }
 // Sample regional cells rather than camera-relative positions. The same
 // hillside keeps its flowers even if the player moves camp or turns around.
 function species(area,x,z,roll,season){
  const [river,lake]=Field.waterInfo(area,x,z),d=min(river,lake)
  const h=Field.height(area,x,z),canopy=Field.canopyAt(area,x,z)
  const choose=options=>options[floor(roll*options.length)]
  if(area===1){
   if(river<22)return roll<.72?13:14
   if(river<53||lake<24)return roll<(season===1?.024:.009)?15:canopy>.32?16:14
   return canopy<.04&&roll>.24?-1:16
  }
  if(area===2){
   // Patches of evergreen ground cover emerge as the snow recedes.
   const exposed=[.47,.65,.86,.29][season]
   if(roll>exposed)return -1
   return roll<exposed*(canopy<.21&&d>45?.7:.21)?17:18
  }
  if(area===3){
   if(d<38)return roll<.56?21:20
   if(roll<(season===0||season===3?.009:.002))return 19
   return d<92&&canopy>.15?21:20
  }
  if(season===3)return d<32&&roll<.025?11:roll<.7?0:7
  if(season===0){
   if(d<26)return roll<.008?11:choose([12,12,7,0])
   if(canopy>.08)return roll<.007?8:choose([0,0,7,7,d<55?12:0])
   return choose([5,5,7,0])
  }
  if(season===2)return d<12?9:canopy>.28?0:choose([1,4,4])
  if(d<17)return choose([9,10,10,0])
  if(canopy>.18)return roll<.008?3:choose([0,0,2])
  return h>53?choose([6,6,1,2]):choose([1,2,2,0])
 }
 const root=new T.Group()
 root.name='Wildflowers';scene.add(root)
 const active=new Map()
 let signature='',showing=false,list=[]
 function reset(){
  signature='';list=[];active.clear();root.clear()
 }
 function refill(area,at,state,waterY,ultra){
  const site=state?.site,x0=site?.x||0,z0=site?.z||0,seed=Field.seed||0
  const stride=3.32,range=ultra?11.6:9.6
  const xx=Math.round(at.x),zz=Math.round(at.z)
  const season=Number.isFinite(state?.turn)?Game.season(state):0
  const key=[area,season,seed,x0,z0,xx,zz,range,waterY,state?.pieces?.length,state?.layout?.length].join('/')
  if(signature===key)return
  signature=key
  const seen=new Set()
  const camp=hypot(xx,zz)<range+10
  const near=camp&&site&&typeof Resources!=='undefined'&&state.built?Resources.nearby(state):[]
  const layout=camp&&typeof Layout!=='undefined'?state?.layout||[]:[]
  const pieces=state?.pieces?.filter(p=>abs(p.x-xx)<range+1&&abs(p.z-zz)<range+1)||[]
  for(let i=floor((x0+xx-range)/stride);i<=floor((x0+xx+range)/stride);i++)
   for(let j=floor((z0+zz-range)/stride);j<=floor((z0+zz+range)/stride);j++){
    let n=Math.imul(i,73856093)^Math.imul(j,19349663)^Math.imul(area+1,83492791)^seed
    const rand=()=>{
     n=Math.imul(n^(n>>>16),0x7feb352d)
     n=Math.imul(n^(n>>>15),0x846ca68b)
     return ((n^(n>>>16))>>>0)/4294967296
    }
    const x=(i+.12+.76*rand())*stride-x0,z=(j+.12+.76*rand())*stride-z0
    const r=hypot(x,z)
    if(hypot(x-xx,z-zz)>range||r<2.98||max(abs(x+x0),abs(z+z0))>499)continue
    if(rand()<.24&&r>6.2||onRoad?.(x,z))continue
    if(r<8&&(typeof Layout!=='undefined'&&Layout.onRock(site,x,z)||layout.some(p=>{
     const [w,d]=Layout.dimensions(p)
     return abs(x-p.x)<w*.5+.3&&abs(z-p.z)<d*.5+.3
    })))continue
    if(near.some(p=>(p.x-x)**2+(p.z-z)**2<.63**2))continue
    const y=ground(x,z)
    if(!Number.isFinite(y)||y<waterY+.055||Field.shore(area,x+x0,z+z0)<.5)continue
    if(pieces.some(p=>abs(p.y-y)<1.18&&abs(p.x-x)<.63&&abs(p.z-z)<.63))continue
    const tag=area+'/'+season+'/'+seed+'/'+x0+'/'+z0+'/'+i+'/'+j
    seen.add(tag)
    if(active.has(tag)){active.get(tag).object.position.y=y;continue}
    const k=species(area,x+x0,z+z0,rand(),season)
    if(k<0)continue
    const g=model(k),object=new T.Mesh(g,material)
    const scale=.84+rand()*.36,height=g.boundingBox.max.y*scale
    object.name=catalog[k].id;object.position.set(x,y,z)
    object.scale.setScalar(scale);object.rotation.order='ZXY';object.rotation.y=rand()*tau
    object.receiveShadow=true
    root.add(object)
    const radius=max(height*.65,g.boundingSphere.radius*scale)
    active.set(tag,{...catalog[k],object,radius,offset:height*.55})
   }
  for(const [tag,item] of active)if(!seen.has(tag)){
   item.object.removeFromParent();active.delete(tag)
  }
  const distance=({object:{position:p}})=>(p.x-xx)**2+(p.z-zz)**2
  list=Array.from(active.values()).sort((a,b)=>distance(a)-distance(b))
 }
 function frame({at,area,state,weather,waterY=-Infinity,time=0,visible=true,ultra}){
  root.visible=showing=!!visible
  if(!showing)return
  refill(area,at,state,waterY,ultra)
  const force=min(.073,.014+(weather?.wind||0)*.0044)
  for(const {object:o} of list){
   const phase=o.position.x*.83+o.position.z*1.2
   o.rotation.z=force*(.35+sin(time*1.87+phase)+.35*sin(time*3.42+phase))
   o.rotation.x=force*.42*cos(time*1.45-phase)
  }
 }
 return {frame,reset,subjects:()=>showing?list:[],catalog}
}
