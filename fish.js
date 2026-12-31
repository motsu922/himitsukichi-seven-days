// One entry per local fish or form. Lengths and encounter rates are game values.
// Keep IDs stable across saves. Only the field guide remembers the species;
// the kitchen and spoilage systems continue to use the ordinary fish stock.
const FishBook=(()=>{
 const byId=new Map([
  ['ugui','ウグイ',14,38,14,'#4e665a','#abb27a','#ee8454','band'],
  ['ayu','アユ',12,26,12,'#307265','#9cd5a3','#e4b244','gold'],
  ['oikawa','オイカワ',8,19,13,'#316d7c','#80c6c3','#ef6d61','rays'],
  ['yamame','ヤマメ',14,33,16,'#647944','#c3ca76','#dc8a5a','parr'],
  ['satsuki','サツキマス',29,58,18,'#364d55','#91bebb','#ea7790','rose'],
  ['iwashi','マイワシ',11,23,12,'#205381','#75c4d5','#4284a0','row'],
  ['aji','マアジ',15,43,17,'#307576','#b1d5be','#e8c041','scute'],
  ['kasago','カサゴ',12,35,22,'#762f32','#dd6a44','#c5482b','rock'],
  ['madai','マダイ',28,74,24,'#ae4247','#ef9584','#cd4558','coral'],
  ['giant','ロウニンアジ',54,140,22,'#304055','#7694ac','#25374b','jack'],
  ['wakasagi','ワカサギ',7,16,9,'#4f8493','#a2d8dc','#87adba','silver'],
  ['rainbow','ニジマス',21,53,17,'#346453','#8fb98b','#be646c','rainbow'],
  ['amemasu','アメマス',24,68,15,'#2d5464','#6d9497','#577b89','snow'],
  ['dolly','オショロコマ',14,31,15,'#365448','#829761','#f36a30','ember'],
  ['itou','イトウ',48,129,14,'#4e3731','#a77c50','#993738','taimen'],
  // Original five-entry blocks retain the rarity of archived catches.
  ['kawamutsu','カワムツ',9,20,14,'#464f37','#c6b56e','#e07931','band'],
  ['ginbuna','ギンブナ',10,29,23,'#415255','#a3b6b1','#615f53','scale'],
  ['koi','コイ',25,85,21,'#654934','#d9a363','#916740','carp'],
  ['amago','アマゴ',13,30,16,'#4d685c','#b4c994','#da773e','ruby'],
  ['unagi','ニホンウナギ',36,98,8,'#2a3c39','#988f5e','#91785a','eel'],
  ['kisu','シロギス',12,27,11,'#977355','#f4ddbb','#e4a470','silk'],
  ['saba','マサバ',22,49,16,'#184d63','#72bec4','#315063','waves'],
  ['mebaru','メバル',11,31,22,'#463227','#b28157','#845030','bigeye'],
  ['ishidai','イシダイ',23,64,24,'#203638','#d9e8d4','#374445','zebra'],
  ['buri','ブリ',68,119,18,'#15374c','#8cc1bd','#ffd34d','lemon'],
  ['fukudojo','フクドジョウ',7,19,10,'#604e36','#c6a972','#97642f','loach'],
  ['ezougui','エゾウグイ',11,33,13,'#3e534b','#abbd8c','#b05236','rust'],
  ['himemasu','ヒメマス',17,38,17,'#433a34','#ee6354','#364645','sockeye'],
  ['karafuto','カラフトマス',35,61,19,'#515b43','#bba583','#635752','hump'],
  ['sakura','サクラマス',38,68,18,'#30415c','#adc4d2','#ac5364','blossom'],
  ['tamoroko','タモロコ',6,13,12,'#595338','#d8c68a','#c89954','thread'],
  ['yoshinobori','カワヨシノボリ',4,9,14,'#594030','#b78a54','#d87133','goby'],
  ['kamatsuka','カマツカ',11,23,12,'#765943','#dcb87e','#ae815b','sand'],
  ['namazu','ナマズ',32,75,16,'#25403b','#677659','#70573d','cat'],
  ['gigi','ギギ',15,34,15,'#382c26','#8c754e','#c68745','whisker'],
  ['bora','ボラ',22,61,14,'#384e5b','#b5c3c6','#526c79','lines'],
  ['kamasu','アカカマス',19,43,10,'#835b47','#ecc68f','#b77c43','pike'],
  ['tachiuo','タチウオ',55,123,8,'#365276','#c8eafa','#6790ae','ribbon'],
  ['hirame','ヒラメ',29,77,24,'#543b28','#947144','#b69354','flat'],
  ['mahi','シイラ',40,138,21,'#175e8a','#61ca92','#dfd62c','dolphin'],
  ['motsugo','モツゴ',5,12,12,'#38504b','#9cb096','#676758','ink'],
  ['kajika','ハナカジカ',8,16,16,'#48372c','#b19377','#896331','sculpin'],
  ['brown','ブラウントラウト',22,64,16,'#594025','#e1b252','#b36d33','freckle'],
  ['sake','シロザケ',48,89,17,'#3f4a56','#abb1a4','#6f5556','tiger'],
  ['lake','レイクトラウト',35,99,16,'#273a3b','#60766c','#b67554','stars'],

  // Shirakami streams (Hirosaki University, Shirakami Wildlife Database).
  ['iwana','エゾイワナ',16,39,15,'#3c5041','#959c61','#e18442','snow'],
  ['riverKajika','カジカ',7,15,16,'#43371e','#bea067','#775a37','sculpin'],
  ['ooYoshi','オオヨシノボリ',5,12,13,'#59442f','#b68552','#df7344','goby'],
  ['ukigori','ウキゴリ',6,13,12,'#53452e','#d6c279','#9e743f','goby'],
  ['shimaUki','シマウキゴリ',5,11,11,'#493e24','#bc996d','#81472f','goby'],
  ['ruriYoshi','ルリヨシノボリ',4,9,14,'#2e4344','#7faf93','#59c6dc','goby'],
  ['kankyo','カンキョウカジカ',9,17,17,'#574638','#d9b98c','#9d6944','sculpin'],
  ['ayukake','アユカケ',12,22,18,'#2c3f34','#94a478','#66734c','sculpin'],

  // Cairns and Trinity Inlet (Queensland WetlandInfo, Fish Habitat Areas).
  ['pikey','ナンヨウチヌ',25,40,23,'#314453','#a8b6b4','#35414a','bream'],
  ['gerres','イトヒキサギ',12,26,21,'#4f7776','#d0e1d6','#d8b152','threadfin'],
  ['pony','セイタカヒイラギ',9,21,24,'#567c88','#e1e5d8','#f5bd56','scale'],
  ['mangrove','ゴマフエダイ',35,62,21,'#773433','#d56348','#ac3430','snapper'],
  ['bigeyeJack','ギンガメアジ',28,72,20,'#265964','#88c0b6','#16414d','jack'],
  ['yellowfin','イエローフィンブリーム',25,43,22,'#446361','#d7d9a3','#f6cf41','bream'],
  ['barra','バラマンディ',58,105,18,'#304f53','#c3cfbf','#587074','barra'],
  ['queen','オオクチイケカツオ',50,94,14,'#27546c','#add3ce','#447981','queen'],
  ['fingermark','カドガワフエダイ',35,69,22,'#a15729','#ecae50','#c97e34','fingermark'],
  ['emperor','ハマフエフキ',32,70,21,'#6a5a33','#d9ba67','#b78928','coral'],
  ['estuaryCod','チャイロマルハタ',38,84,22,'#503925','#c7a372','#996339','cod'],
  ['tarpon','イセゴイ',29,72,17,'#225761','#b8dcdb','#7d9b91','scale'],
  ['coralTrout','スジアラ',40,76,20,'#903b27','#ed7341','#cc4826','coral'],
  ['spanish','ヨコシマサワラ',76,134,13,'#203c5c','#88c7d5','#293f59','waves'],

  // Lake Inari (Inari fisheries management plan, section 5.1). Local
  // whitefish forms are individual records, as are resident and sea-run fish in Japan.
  ['perch','ヨーロピアンパーチ',14,37,21,'#2d4937','#a0b44c','#f4672e','perch'],
  ['pohjasiika','シーカ（浅場型）',25,54,16,'#516573','#cddde3','#677988','whitefish'],
  ['grayling','グレイリング',35,48,17,'#36496a','#a9c0be','#875876','grayling'],
  ['northernPike','ノーザンパイク',46,108,13,'#35452a','#839044','#ba622f','northern'],
  ['riikasiika','シーカ（沖合型）',25,46,14,'#365868','#a5cfd6','#658b8a','whitefish'],
  ['burbot','カワメンタイ',30,73,14,'#413421','#a0a05e','#796139','burbot'],
  ['vendace','ムイック',10,23,12,'#2c5677','#b7e0ed','#66859b','whitefish'],
  ['minnow','ヨーロッパミノー',5,11,12,'#3d4531','#aba758','#ce5c31','band'],
  ['stickleback','イトヨ',4,8,13,'#327480','#9bd3ca','#d46238','stickleback'],
  ['reeska','シーカ（小型）',9,19,12,'#283e4d','#7b9fa0','#475f69','whitefish'],
  ['nineSpine','トミヨ',4,7,11,'#665638','#cab670','#806c4b','nineSpine'],
  ['arctic','ホッキョクイワナ',46,76,17,'#263f48','#bc7649','#ef5927','char'],
  ['raapys','シーカ（深場型）',12,24,16,'#365067','#839fb1','#334863','whitefish'],

  // Lower Rio Negro, Manaus (UFAM bridge survey and IPAAM local catch survey).
  ['jaraqui','ジャラキ',17,32,19,'#4c6763','#b6c2ae','#df9a39','jaraqui'],
  ['traira','ホーリー',20,49,16,'#403724','#99804c','#785332','wolf'],
  ['monoculus','キクラ・モノクルス',23,48,19,'#386739','#c6ca42','#ee883b','peacock'],
  ['piranha','ブラックピラニア',16,36,24,'#232b35','#687680','#303a44','piranha'],
  ['geophagus','ゲオファーグス',12,23,22,'#4f683b','#c8b15c','#ca6736','earth'],
  ['mapara','マパラ',21,42,15,'#45637c','#b8d4d8','#8b9fa2','whisker'],
  ['pescada','ペスカーダ',25,52,17,'#535f67','#cae1d1','#85795a','lines'],
  ['severum','セベラム',12,20,25,'#2c5c42','#85bb65','#c88346','severum'],
  ['pacu','パクー',15,30,25,'#35435d','#a7c3c5','#e38d39','scale'],
  ['silverAro','シルバーアロワナ',41,88,13,'#4c716d','#bedfd4','#eea189','arowana'],
  ['discus','ヘッケルディスカス',11,18,26,'#614134','#d88b55','#61c9c4','discus'],
  ['temensis','キクラ・テメンシス',51,93,18,'#294932','#8e933e','#d06435','peacock'],
  ['pirarucu','ピラルク',150,238,13,'#28483a','#7c9871','#d64e31','arapaima'],
  ['redtail','レッドテールキャット',56,119,17,'#302d2c','#b6a785','#ef4729','redtail'],
  ['blackAro','ブラックアロワナ',44,82,13,'#182d4c','#7091ac','#364c87','arowana']
 ].map(([id,name,min,max,h,dark,light,fin,pattern],i)=>[id,{id,name,min,max,h,dark,light,fin,pattern,map:-1,rarity:i%5}]))
 const rarity=['よく釣れる','ときどき','珍しい','レア','超レア']
 const waters=['日本・白神山地の渓流','オーストラリア・ケアンズ沿岸','フィンランド・イナリ湖水系','ブラジル・ネグロ川流域']
 // Each row is one rarity tier. Weights sum to 100 within that tier.
 const pools=[
  [
   [['yamame',41,'海に下らず渓流で育ったサクラマス'],['iwana',33,'冷たい源流で大岩の陰にひそむ'],['ugui',26,'小石の多い瀬を群れで泳ぐ']],
   [['ayu',40,'赤石川では金アユの名で親しまれる'],['ezougui',27,'北の川の流れが緩む所に集まる'],['riverKajika',33,'平たい頭で川底の石に隠れる']],
   [['ooYoshi',44,'流れの速い瀬で岩に張り付く'],['ukigori',32,'淵や岸辺で水中に浮かぶハゼ'],['rainbow',24,'北米から持ち込まれたマス']],
   [['shimaUki',40,'流れのある砂利底にすむハゼ'],['ruriYoshi',34,'頬に青い斑点を持つハゼ'],['kankyo',26,'海から川を上り石の下にすむ']],
   [['sakura',52,'海で育って川に戻ったヤマメ'],['amemasu',20,'海に下って育ったエゾイワナ'],['ayukake',28,'川底の石に紛れて小魚を待つ']]
  ],
  [
   [['pikey',45,'マングローブの岸や岩場で餌を探す'],['gerres',31,'長い背びれを立てて浅瀬を泳ぐ'],['pony',24,'内湾の砂泥底に集まる銀色の魚']],
   [['mangrove',39,'河口の木の根や岩場にひそむ'],['bigeyeJack',37,'岬の先で群れを作る大きな目のアジ'],['yellowfin',24,'黄色いひれが目印のタイの仲間']],
   [['barra',38,'川と海を行き来する大型の肉食魚'],['queen',31,'浅い岩礁で小魚の群れを追う'],['fingermark',31,'岩場で餌を探す金色のフエダイ']],
   [['emperor',36,'サンゴ礁でカニや貝をかみ砕く'],['estuaryCod',34,'河口や沿岸の岩陰にすむハタ'],['tarpon',30,'河口の水面近くで小魚を追う']],
   [['giant',34,'潮がぶつかる岬を回遊する大アジ'],['coralTrout',45,'サンゴ礁にすむ青い斑点のハタ'],['spanish',21,'沿岸を泳ぐ横じまのあるサワラ']]
  ],
  [
   [['perch',42,'氷の下の浅場に集まる縞模様の魚'],['pohjasiika',36,'岸の底生動物を食べるホワイトフィッシュ'],['grayling',22,'石の多い浅瀬を好み背びれが大きい']],
   [['northernPike',24,'入り江の物陰で獲物を待つ'],['riikasiika',40,'沖でプランクトンを食べるシーカ'],['burbot',36,'冷たい湖底にすむタラの仲間']],
   [['vendace',55,'沖合を群れで泳ぐ小型のサケ科魚類'],['minnow',25,'岸の浅場に集まる小さなコイの仲間'],['stickleback',20,'背中に３本のとげを持つ小魚']],
   [['brown',54,'湖で育ち支流で産卵するマス'],['reeska',29,'沖にすむ小型のシーカ。現地名はレースカ'],['nineSpine',17,'岸の近くにすむ背にとげの多い小魚']],
   [['arctic',52,'深く冷たい水を好む北極圏のイワナ'],['raapys',29,'深い湖底にすむ目の大きなシーカ'],['lake',19,'北米から移入された大型のイワナ']]
  ],
  [
   [['jaraqui',42,'群れで川を移動する銀色の魚'],['traira',28,'岸の茂みで獲物を待つ。現地名はトライラ'],['monoculus',30,'浅い入り江にすむピーコックバス']],
   [['piranha',34,'黒い体と赤い目が特徴のピラニア'],['geophagus',37,'川底の砂を口に含んで餌を探す'],['mapara',29,'プランクトンを食べるナマズの仲間']],
   [['pescada',38,'大きな川にすむ淡水のニベの仲間'],['severum',28,'流木の陰を好む丸い体の魚'],['pacu',34,'増水した森で水に落ちた実を食べる']],
   [['silverAro',34,'水面近くを泳ぎ虫を狙って跳ぶ'],['discus',26,'沈んだ枝の間を泳ぐ円盤形の魚'],['temensis',40,'黒い水の川にすむ大型のピーコックバス']],
   [['pirarucu',20,'淀みで暮らし水面に出て空気を吸う'],['redtail',44,'赤い尾びれを持つ大型のナマズ'],['blackAro',36,'ネグロ川の水面を泳ぐ青黒い魚']]
  ]
 ].map((rows,map)=>rows.map((row,rarity)=>row.map(([id,weight,habitat])=>
  Object.assign(byId.get(id),{map,rarity,weight,habitat}))))
 const catalog=pools.flat(2)
 // Old-only species stay in the log but never enter a local draw or its completion count.
 const archive=[...byId.values()].filter(f=>f.map===-1)
 // 釣り名人 (the hobby) meets the three rarer ranks a quarter more often.
 const rates=s=>{
  const base=s.bag?.includes(7)?[47,28,16,7,2]:[56,26,12,5,1]
  if((typeof Hobby!=='undefined'?Hobby:require('./hobby.js')).of(s)!=='fish')return base
  const rare=base.map((n,i)=>i<2?n:n*1.25)
  return [100-rare[1]-rare[2]-rare[3]-rare[4],...rare.slice(1)]
 }
 function roll(s,offset=0){
  let n=Math.imul(s.site?.x||0,73856093)^Math.imul(s.site?.z||0,19349663)
  n^=Math.imul(s.turn+1,83492791)^Math.imul(1+(s.fishCount||0),0x9e3779b9)
  n^=Math.imul(1+offset,0x27d4eb2d)^Math.imul(s.map+1,0x165667b1)
  n=Math.imul(n^(n>>>16),0x7feb352d)
  n=Math.imul(n^(n>>>15),0x846ca68b)
  n=(n^(n>>>16))>>>0
  let score=(n>>>16)*100/65536,rank=4
  const chances=rates(s)
  while(rank>0&&score>=chances[rank])score-=chances[rank--]
  let pick=score*100/chances[rank]
  const species=pools[s.map][rank].find(f=>(pick-=f.weight)<0)
  return {...species,length:species.min+Math.floor((n&65535)/65536*(1+species.max-species.min))}
 }
 function catchFish(s,count=1,fishList){
  if(!Number.isInteger(count)||count<1)return ''
  s.fishBook??={}
  let largest,rarest
  for(let i=0;i<count;i++){
   const f=roll(s,i),r=s.fishBook[f.id]??={count:0,best:0}
   // Compare in draw order, including two fish of the same species on one cast.
   fishList?.push({id:f.id,length:f.length,record:r.count>0&&f.length>r.best,first:r.count===0})
   r.count++;r.best=Math.max(r.best,f.length)
   if(!largest||f.length>largest.length)largest=f
   if(!rarest||f.rarity>rarest.rarity)rarest=f
  }
  s.fishCount=(s.fishCount||0)+1
  s.lastFishId=largest.id;s.lastFish=largest.length
  const record=s.lastFish>(s.bestFish||0)
  if(record)s.bestFish=s.lastFish
  const bonus=rarest.rarity<3?'':' ・ '+rarity[rarest.rarity]+'！'+(rarest.id===largest.id?'':rarest.name)
  return ' ・ '+largest.name+' '+largest.length+' cm'+(record?' 自己ベスト！':'')+bonus
 }

 // Layered vector field sketches. Body depth, fins, tail and markings vary by species.
 function fish(f,hidden=false){
  const {h,pattern:k}=f,shadow='#66827e',dark=hidden?shadow:f.dark,light=hidden?shadow:f.light,fin=hidden?shadow:f.fin
  const svg=body=>`<svg viewBox="0 0 150 70" aria-hidden="true">${body}</svg>`
  if(k==='eel'||k==='ribbon'){
   const eel=k==='eel'
   return svg(`<path fill="none" stroke="${fin}" stroke-width="4" d="${eel?'M38 22C85 0 83 73 144 27':'M21 23Q70 11 124 31'}"/>
    <path fill="${dark}" d="${eel?'M5 32Q29 12 56 20C89 29 100 63 145 26C111 84 66 32 49 36Q6 45 5 32':'M3 34L24 26Q76 17 148 39Q92 34 36 42L17 40Z'}"/>
    <path fill="${light}" d="${eel?'M6 34Q40 33 54 31C88 39 103 70 144 27C110 82 66 34 48 37Q16 46 6 34':'M4 36Q78 25 144 38L23 42Z'}"/>
    <path fill="${fin}" d="M31 33l13 10-9-12Z"/>${hidden?'':'<circle cx="21" cy="31" r="3" fill="#16272c" stroke="#ffca6d"/>'}`)
  }
  const deep=h>=20,jack=['jack','scute','lemon','dolphin','queen'].includes(k)
  const spines=['rock','coral','bigeye','zebra','sculpin','bream','perch','snapper','barra','fingermark','cod','peacock','earth'].includes(k)
  const trout=['rainbow','snow','ember','taimen','parr','rose','freckle','hump','ruby','sockeye','tiger','blossom','stars','char','grayling','whitefish'].includes(k)
  const rounded=['cat','loach','sculpin','goby','flat','burbot','cod','barra','wolf','peacock','arowana','arapaima','discus','severum'].includes(k)
  const tail=rounded?148:trout&&!['stars','whitefish'].includes(k)?139:jack?124:129
  const back=spines||deep?30:['northern','arapaima','arowana','stickleback','nineSpine'].includes(k)?77:54
  let body=`<path fill="${fin}" d="M108 32 Q125 31 144 ${30-h} L${tail} 35 144 ${40+h}Q127 39 108 39Z"/>
   <path fill="${fin}" d="M${back} ${36-h*.65} ${spines?Array.from({length:7},(_,i)=>'L'+(32+8*i)+' '+(3+i*.8)+'l4 7').join(' '):'L'+(back+9)+' '+Math.max(2,24-h*.91)} L91 ${35-h*.4}Z"/>
   <path fill="${fin}" d="M64 ${33+h*.68}l12 11 1-12M85 ${32+h*.45}l17 11-4-13"/>`
  if(trout)body+=`<path fill="${fin}" d="M91 ${35-h*.56}q5-11 11 2Z"/>`
  if(jack)body+=`<path fill="${fin}" d="M53 23q13-30 17-17l-2 8 41 18Z"/>`
  if(k==='flat')body+=`<path fill="${fin}" d="M19 34Q41-20 121 34Q53 86 19 34"/>`
  if(k==='hump'||k==='dolphin')body+=`<path fill="${dark}" d="${k==='hump'?'M15 32Q36 -8 66 16L94 31Z':'M10 36Q7 6 34 6L115 32Z'}"/>`
  if(k==='goby'||k==='sculpin')body+=`<path fill="${fin}" d="M27 28Q28 2 52 20L54 28Z"/>`
  if(k==='grayling')body+=`<path fill="${fin}" d="M37 25L41 8Q60-2 87 4L89 27Z"/>`
  if(k==='threadfin')body+=`<path fill="${fin}" d="M40 21Q42 2 71 1Q46 8 46 21Z"/>`
  if(k==='discus'||k==='severum')body+=`<ellipse cx="58" cy="35" rx="46" ry="31" fill="${fin}"/>`
  if(k==='arapaima'||k==='arowana'||k==='burbot')body+=`<path fill="${fin}" d="M60 25Q100 10 122 31L122 39Q100 60 52 44Z"/>`
  if(k==='stickleback'||k==='nineSpine'){
   const count=k==='nineSpine'?9:3
   for(let i=0;i<count;i++)body+=`<path fill="${dark}" d="M${33+i*45/count} 27l4 -${count===3?15:9} 1 12Z"/>`
  }
  const nose=k==='pike'||k==='northern'?1:deep?9:5
  body+=`<path fill="${dark}" d="M${nose} 36 Q${deep?22:48} ${35-1.99*h} 92 ${34-h*.53}Q109 31 121 31v8Q103 40 92 ${36+h*.53}Q${deep?34:51} ${35+1.76*h} ${nose} 36Z"/>
   <path fill="${light}" d="M${nose} 36 Q46 ${34-h*1.1} 100 33l18 2Q58 ${39+h*1.65} ${nose} 36"/>`
  if(!hidden){
   body+=`<path fill="#fff1cf" opacity=".76" d="M${nose} 36Q50 ${37+h*.73} 106 38Q50 ${38+h*1.55} ${nose} 36"/>`
   if(['rose','rainbow','band','silver','scute'].includes(k))body+=`<path fill="${k==='silver'?'#f6fbff':k==='band'?dark:k==='scute'?'#ffda61':'#f87f9f'}" d="M29 34Q52 29 115 35Q62 42 29 37"/>`
   if(k==='gold')body+='<ellipse cx="42" cy="34" rx="9" ry="4" fill="#ffce33"/>'
   if(k==='burbot')body+=`<path fill="none" stroke="${fin}" stroke-width="2" d="M10 37q2 13 12 13"/>`
   if(k==='arowana')body+=`<path fill="none" stroke="${dark}" d="M8 35L2 26M9 35L1 31"/>`
   if(k==='grayling')body+='<path fill="none" stroke="#f8a88e" stroke-width="2" stroke-dasharray="2 4" d="M44 11Q58 5 85 7M43 16Q58 10 86 12"/>'
   if(k==='jaraqui')body+=`<path fill="none" stroke="${dark}" stroke-width="4" d="M124 31l16-16M124 39l16 16"/>`
   if(k==='peacock')body+=`<path fill="${dark}" d="M37 22l11-2-4 18ZM59 19l12 2-6 19ZM82 23l11 3-6 12Z"/><circle cx="111" cy="35" r="4.4" fill="#192617" stroke="#fbe56d" stroke-width="2"/>`
   if(k==='earth'||k==='fingermark')body+=`<circle cx="${k==='earth'?62:83}" cy="${k==='earth'?32:25}" r="4.7" fill="${dark}"/>`
   if(k==='discus')for(let j=0;j<5;j++)body+=`<path d="M30 ${17+j*8}q6 -6 12 0t12 0t12 0t12 0t12 0" fill="none" stroke="${fin}" stroke-width="2"/>`
   if(['carp','whisker','cat','loach','thread','redtail'].includes(k)){
    const long=k!=='carp'&&k!=='thread'&&k!=='loach'
    body+=`<path d="M11 37q-9 0-8 13M13 38q1 13 ${long?'29 19M10 36Q25 42 61 24':'8 13'}" fill="none" stroke="${dark}" stroke-width="1.5"/>`
   }
   if(['lines','lemon','ink','thread','rust','blossom','silk','pike'].includes(k)){
    const stripe=({lemon:'#ffe049',rust:'#cd5336',blossom:'#fda7af',silk:'#fffdee',pike:'#cf8351'})[k]||dark
    for(let j=0;j<(k==='lines'?4:1);j++)body+=`<path d="M31 ${k==='lines'?26+j*4:34}Q62 ${k==='lines'?24+j*4:32} 116 ${k==='lines'?32+j*2:35}" stroke="${stripe}" stroke-width="${k==='lines'?1.2:3}" fill="none"/>`
   }
   if(['scale','carp','arowana','arapaima','jaraqui','bream','snapper','barra'].includes(k))for(let i=0;i<27;i++)body+=`<path d="M${34+i%9*7} ${24+Math.floor(i/9)*6+i%3}q7 3 0 6" fill="none" stroke="${k==='arapaima'&&i%9>4?fin:dark}" opacity=".65"/>`
   if(k==='waves')for(let i=0;i<10;i++)body+=`<path d="M${33+7*i} ${18+.13*i*i}q7 3 0 6t3 5" fill="none" stroke="${dark}" stroke-width="2.7"/>`
   if(['perch','severum','discus'].includes(k))for(let i=0;i<5;i++){
    const x=34+14*i,top=35-h*(1-.26*Math.abs(i-1))
    body+=`<path d="M${x} ${top}l7 2-4 ${h*1.4-i*2}Z" fill="${dark}" opacity=".8"/>`
   }
   if(['rock','parr','rays','ruby','loach','sand','sculpin','goby','tiger','zebra','wolf','cod','burbot'].includes(k))for(let i=0;i<7;i++)body+=`<ellipse cx="${36+i*10}" cy="33" rx="${k==='rock'||k==='zebra'?5:3.2}" ry="${h*(k==='zebra'?.91:.55)-i*.72}" fill="${k==='rays'?fin:k==='tiger'?'#863948':dark}" opacity=".8" transform="rotate(${k==='parr'||k==='zebra'?0:16} ${36+i*10} 33)"/>`
   const spots={snow:'#eee9ca',ember:'#ff6026',coral:'#8bd9f5',rainbow:'#243428',taimen:'#34202a',rock:'#ffe393',parr:'#273d2b',rose:'#344556'}
   Object.assign(spots,{stars:'#f9e6a3',ruby:'#ff4827',freckle:'#711e12',flat:'#f0d797',dolphin:'#184894',hump:'#324338',sculpin:'#ebcf92',sand:'#6a4525',bigeye:'#f7b85f'})
   Object.assign(spots,{threadfin:'#415c75',piranha:'#eae8d2',cod:'#d38b44',char:'#fff2cd',burbot:'#dbb96b',northern:'#f8e593',earth:'#65d9cb'})
   if(f.id==='temensis')spots.peacock='#e3da92'
   if(f.id==='ruriYoshi')body+='<circle cx="22" cy="38" r="2" fill="#42deff"/><circle cx="27" cy="36" r="1.5" fill="#42deff"/>'
   if(spots[k])for(let i=0;i<22;i++){
    const x=33+i*13%65,y=31-h*.55*(.7+.57*Math.cos(i*3.85))*(1-(x-55)**2/2500)
    body+=`<circle cx="${x}" cy="${Math.round(y)}" r="${k==='snow'?2.4:k==='ember'?1.87:1.15}" fill="${spots[k]}"/>`
   }
   if(k==='row'||k==='queen')for(let i=0;i<7;i++)body+=`<circle cx="${34+i*10}" cy="33" r="${k==='row'?1.7:2.9}" fill="#142b49"/>`
   body+=`<path d="M29 ${36-h*.45}q7 8-1 ${h*.86}M8 36q10 4 14 0" fill="none" stroke="${dark}" stroke-width="1.55"/>
    <path fill="${fin}" d="M34 37Q44 34 58 ${39+h*.38}Q37 ${44+h*.42} 34 37"/>
    <circle cx="22" cy="${35-h*.25}" r="4.4" fill="${k==='piranha'?'#ff4b29':'#ffdd8c'}"/><circle cx="22" cy="${35-h*.25}" r="3.2" fill="#172c30"/><circle cx="21" cy="${34-h*.25}" r="1" fill="white"/>`
   if(k==='bigeye'||k==='flat'||f.id==='raapys'||f.id==='bigeyeJack')body+=`<circle cx="${k==='flat'?29:22}" cy="${k==='flat'?34:28}" r="${k==='flat'?3:6}" fill="#161e29" stroke="#ffd481" stroke-width="2"/>`
  }
  return svg(body)
 }
 function badge(state){
  const f=byId.get(state.lastFishId)
  if(!f)return ''
  const label=f.name+'　'+rarity[f.rarity]+'　'+Number(state.lastFish)+' cm'
  return `<span class="fishBadge rank${f.rarity}" title="${label}" data-tip="${label}">${fish(f)}${f.name}<small>${rarity[f.rarity]}</small></span>`
 }
 function open(){
  if(!s||document.getElementById('fishBook'))return
  const dialog=document.createElement('dialog'),records=s.fishBook||{}
  const seen=catalog.filter(f=>records[f.id]).length,chance=rates(s)
  const tabs=['すべて','白神','ケアンズ','イナリ湖','アマゾン','釣った魚']
  const earlier=archive.filter(f=>records[f.id])
  dialog.id='fishBook';dialog.setAttribute('aria-label','魚図鑑')
  dialog.innerHTML=`<div class="fishHead"><b>魚図鑑</b><span>${seen} / ${catalog.length}</span>
   <button class="circle" title="閉じる" aria-label="閉じる" data-tip="閉じる">${icon('x',18)}</button></div>
   <div class="fishFilters">${tabs.map((t,i)=>`<button data-water="${i}">${t}</button>`).join('')}</div>
   <section class="fishFocus" aria-live="polite"></section><div class="fishList"></div>
   <p>${s.bag?.includes(7)?'手製の釣り竿を使用中':'釣り竿でレア魚の確率アップ'} ・ 魚はまとめて料理に使えます。${earlier.length?`<br>地域別の図鑑にない過去の記録 ${earlier.length} 件は「釣った魚」に残っています。`:''}</p>`
  const list=dialog.querySelector('.fishList'),focus=dialog.querySelector('.fishFocus')
  function choose(f){
   const r=records[f.id]
   for(const btn of list.querySelectorAll('button'))btn.setAttribute('aria-pressed',btn.dataset.species===f.id)
   const place=f.map<0?'以前の釣果':waters[f.map]
   const odds=f.map<0?'':` ・ 約${+(chance[f.rarity]*f.weight/100).toFixed(2)}%`
   focus.innerHTML=`<div>${fish(f,!r)}</div><div><small>${place}</small><b>${f.name}</b>
    <span>${f.habitat?f.habitat+'<br>':''}${r?Number(r.count)+' 匹　最大 '+Number(r.best)+' cm':'未記録　'+f.min+'〜'+f.max+' cm'}</span>
    <br><small>${rarity[f.rarity]}${odds}</small></div>`
  }
  function show(i){
   for(const btn of dialog.querySelectorAll('[data-water]'))btn.setAttribute('aria-pressed',+btn.dataset.water===i)
   const cat=i===tabs.length-1?catalog.filter(f=>records[f.id]).concat(earlier):i?pools[i-1].flat():catalog
   list.innerHTML=cat.map(f=>{
    const r=records[f.id],tip=(waters[f.map]||'以前の釣果')+' ・ '+f.name+' ・ '+(r?Number(r.best)+' cm':'未記録')+' ・ '+rarity[f.rarity]
    return `<button data-species="${f.id}" aria-label="${tip}" data-tip="${tip}" title="${tip}" class="rank${f.rarity} ${r?'':'unknown'}">
     ${fish(f,!r)}<b>${f.name}</b><small>${r?Number(r.best)+' cm':rarity[f.rarity]}</small></button>`
   }).join('')
   list.scrollTop=0
   if(!cat.length){
    focus.innerHTML='<span>まだ記録がありません。日中に釣りに出かけましょう。</span>'
    return
   }
   const active=cat.find(f=>f.id===s.lastFishId)||cat.find(f=>f.map===s.map)||cat[0]
   choose(active)
   const tile=list.querySelector('[data-species="'+active.id+'"]')
   if(tile.offsetTop+tile.offsetHeight>list.clientHeight)list.scrollTop=tile.offsetTop-list.clientHeight/2+tile.offsetHeight/2
  }
  dialog.onclick=e=>{
   const btn=e.target.closest('button')
   if(!btn)return
   if(btn.dataset.species)choose(byId.get(btn.dataset.species))
   else if(btn.dataset.water)show(+btn.dataset.water)
   else dialog.close()
  }
  dialog.onclose=()=>dialog.remove()
  document.body.append(dialog)
  if(typeof CatchResult!=='undefined')CatchResult.book(dialog,s)
  dialog.showModal();show(s.map+1)
 }
 return {catalog,roll,catchFish,fish,rarity,badge,open}
})()
if(typeof module!=='undefined')module.exports=FishBook
