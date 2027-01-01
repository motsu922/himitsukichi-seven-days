'use strict'
// An invitation and its diary entry share the same checks. Valid hours for
// tea, sunset, clouds and stargazing are also enforced by the actual jobs.
const DreamList=(()=>{
 const groups=['私の基地','空と季節','休みの日','野外料理','この土地で']
 // key, art, name, invitation, memory, activity, requirements
 const rows=[
  ['mySeat','chair','世界に一脚','自分で設計した椅子でひと休み','自分のために決めた座面の高さ。やっぱり、これがいい。',4,'myChair'],
  ['round','cup','丸い朝ごはん','丸テーブルと椅子を並べ、朝の香草茶を','丸い天板の縁を、朝の光が一周する。',0,'roundTable chair morning'],
  ['stillLife','leaf','小さなアトリエ','花の鉢と机を置き、昼にスケッチ','葉の影まで描きたくて、何度も描き直した。',10,'plant desk noon'],
  ['porch','sun','縁側の夕日','デッキとベンチを作り、夕日に乾杯','ベンチの隣は空けておこう。いつか誰かと。',1,'deck bench evening'],
  ['nightLamp','moon','灯りをひとつ','ランタン柱と椅子を置き、夜に腰掛ける','自分で立てた灯りの下。森の暗さが心地いい。',4,'light chair night'],
  ['sketchPlan','hammer','次の設計図','作業台と机をそろえ、朝にスケッチ','次はどこを変えよう。描くほど想像がふくらむ。',10,'sawBench desk morning'],
  ['bow','leaf','蔦の背もたれ','蔦の椅子で、夕方にひと休み','背を預けると、編み目が少しだけしなった。',4,'vineChair evening'],
  ['myTable','hammer','手仕事の食卓','自分で設計した机に椅子を向け、朝のお茶を','小さな傷も、削った日のことも、覚えている。',0,'myDesk chair myFacing morning'],

  ['sprout','leaf','芽吹きの朝','春の晴れた朝、花の鉢のそばで深呼吸','鉢にも森にも、同じ朝が来た。',6,'plant spring clear morning'],
  ['summerRoof','cloud','夏雲の屋根','夏の昼、デッキを作って雲を眺める','雲の影が床を横切り、森の奥へ消えていく。',8,'deck summer noon'],
  ['autumnNut','leaf','秋のごほうび','秋の夕方、ベンチを置いて木の実をつまむ','実を割る音のあとで、葉が一枚落ちた。',11,'bench autumn evening'],
  ['winterTea','cup','冬の湯気','冬の朝、火のある基地で香草茶を飲む','指先をカップで包む。もう少し、冷めないで。',0,'winter morning heat'],
  ['rainFarm','rain','畑を潤す音','畑を作り、雨の日に雨音を聴く','今日は空が水をやってくれた。',5,'farm rain'],
  ['canvas','rain','屋根の下の画室','雨の日、タープと机を用意してスケッチ','雨粒の速さに合わせて、線を引いてみた。',10,'tarp desk rain'],
  ['blueHour','wave','水辺の色見本','川か池から100m以内で夕方にスケッチ','水の色を決めかねている間に、空がまた変わった。',10,'shore evening'],
  ['farStars','moon','星を描く夜','晴れた夜、デッキのある基地でスケッチ','星をつなぐと、ここだけの星座ができた。',10,'deck night clear'],

  ['steamDawn','sun','朝風呂の贅沢','朝いちばんに五右衛門風呂に入る','一日を始める前に、もうごほうびだ。','spa4','goemon morning'],
  ['fireBath','fire','薪の香りの夕べ','夕方にサウナで温まる','薪を割っていたときの香りが、また戻ってきた。','spa0','sauna evening'],
  ['coldRun','drop','働いたあとの水浴び','90分働いてから水風呂に入る','働いた分だけ、冷たい水がうれしい。','spa1','coldBath busy'],
  ['nap','wind','朝寝坊の特等席','朝、ハンモックで二度寝気分を味わう','急ぐ用事はない。もうひと揺れ、あとひと揺れ。','spa5','hammock morning'],
  ['afterHike','leaf','歩いて、揺れて','遠出から戻って3時間以内にハンモックで休む','揺れにまかせた足が、まだ歩いている気がする。','spa5','hammock hike'],
  ['cleanAir','wind','洗濯の合間に','洗濯物を干してストレッチ','シャツと一緒に、背中のしわも伸ばした。',7,'laundry'],
  ['nightHarvest','moon','夜の菜園','畑とランタン柱を置き、夜に自然の音を聴く','葉の間から、昼とは違う音がする。',5,'farm light night dry'],
  ['toast','wave','ひと仕事のあとに','90分働いたあと、夕日に乾杯','道具を置く。今日の続きは明日でいい。',1,'busy evening'],

  ['salad','leaf','木の実の食卓','椅子と机を並べ、とっておきの木の実のサラダを食べる','摘んできたものだけで、こんなに色がそろった。','dish0','desk chair'],
  ['sweet','fire','火床の黄金色','焼きいもをとっておきの一皿にして食べる','皮を割った。中は夕日みたいな色だった。','dish1',''],
  ['salt','fish','塩だけで一尾','魚の塩焼きをとっておきの一皿にして食べる','皮はぱりっと、身はほろっと。塩だけでよかった。','dish2',''],
  ['forestSoup','cook','森の香りのスープ','きのこスープをとっておきの一皿にして食べる','ひとさじ目に、さっきまで歩いていた森の香り。','dish3',''],
  ['grill','fire','串一本のために','肉の串焼きをとっておきの一皿にして食べる','火の番をした時間が、ひと口で報われた。','dish4',''],
  ['stew','cook','山小屋の晩餐','食卓を用意し、とっておきの山の幸のシチューを食べる','具材をひとつずつ探した道のりを思い出す。','dish6','desk'],

  ['beech','tree','ブナの森の縁側','白神の沢か池のそばにデッキを作り、朝に森の音を聴く','板の隙間を沢風が抜ける。耳の奥まで緑になった。',5,'deck shore morning dry',0],
  ['bambooSoup','cook','白神の春を一椀に','春に若竹とこごみの春汁をとっておきの一皿にして食べる','沢で摘んだこごみと、竹林の若竹。春を一緒にすくった。','dish25','spring',0],
  ['maple','leaf','色づく白神','秋の晴れた昼、椅子を置いて森をスケッチ','赤と黄色の間に、まだ少しだけ緑が残っている。',10,'chair autumn noon clear',0],
  ['cedarBath','moon','冬の露天風呂','白神の冬の夜、ランタン柱を立てて五右衛門風呂へ','頬だけひんやり。灯りの中で湯気がほどけた。','spa4','goemon light winter night',0],
  ['coral','wave','珊瑚海の特等席','ケアンズの乾季、ベンチを作り晴れた日に波音を聴く','寄せては返す音に、いつの間にか呼吸がそろった。',5,'bench autumn clear',1],
  ['cherry','cup','浜辺の赤い一杯','ビーチチェリーのジュースをとっておきの一皿で味わう','海辺で見つけた小さな赤い実。飲み終えてもまだ甘酸っぱい。','dish50','',1],
  ['squall','rain','スコールの観客席','雨季にタープの下の椅子で雨音を聴く','大粒の雨が一斉に、頭の上で踊りだした。',5,'tarp chair covered summer rain',1],
  ['palm','wind','海風のゆりかご','ケアンズの晴れた夕方にハンモックで休む','ゆっくり揺れるたび、水平線が少し傾く。','spa5','hammock evening clear',1],
  ['inari','snow','イナリの雪明かり','雪の日、ランタン柱の灯る基地で静けさに耳を澄ます','灯りの外から雪が現れて、音もなく地面に消えた。',5,'light snow',2],
  ['crowberry','cook','雪原の黒い宝石','ガンコウランの温かいスープをとっておきの一皿にして食べる','針葉樹の足元で見つけた黒い実が、両手まで温める。','dish53','',2],
  ['loyly','wind','イナリのロウリュ','氷点下のイナリでサウナを作り、夕方に温まる','熱い蒸気の向こう、雪原の青がいっそう深い。','spa0','sauna freeze evening',2],
  ['pineTea','cup','雪解けの茶卓','雪解けの朝、食卓に椅子を向けて香草茶を飲む','雪の下の土の匂い。ここにも季節が巡ってきた。',0,'desk chair facing autumn morning',2],
  ['blackwater','wave','黒い川の写生帳','増水期に水辺の基地で川をスケッチ','黒い水面に映った枝から描き始めた。',10,'shore summer',3],
  ['brazilNut','fish','黒い川のごちそう','川魚のナッツ焼きをとっておきの一皿にして食べる','川と森、両方から集めた味がひとつになった。','dish60','',3],
  ['canopy','rain','密林の雨宿り','雨季の雨の日、タープと蔦の椅子を用意して雨音を聴く','葉から葉へ、ひときわ大きな雨粒が落ちてきた。',5,'tarp vineChair covered spring rain',3],
  ['riverNap','wind','乾季のまどろみ','アマゾンの乾季の昼、デッキとハンモックを作って休む','遠くの鳥の声がひとつ、ふたつ。三つ目は夢の中。','spa5','deck hammock winter noon',3]
 ]
 const phases=['morning','noon','evening','night'],seasons=['spring','summer','autumn','winter']
 const ruleNames=['朝','昼','夕方','夜','春','夏','秋','冬']
 function check(key,c){
  const {s,g,w}=c
  if(phases.includes(key))return s.turn%4===phases.indexOf(key)
  if(seasons.includes(key))return g.season(s)===seasons.indexOf(key)
  switch(key){
   case 'myChair':case 'myDesk':return s.layout?.some(p=>!p.joinery&&p.type==='custom'&&p.role===(key==='myChair'?'chair':'desk'))
   case 'desk':case 'chair':return g.equipped(s,key)
   case 'facing':return c.pair()
   case 'myFacing':return c.customDesk()
   case 'covered':return c.covered()
   case 'snow':return s.map===2&&!!w.rain
   case 'freeze':return w.temp<0
   case 'rain':return s.map===2?!!w.rain:c.rain
   case 'clear':return c.clear
   case 'dry':return !w.rain
   case 'shore':return c.river||c.pond
   case 'heat':return s.heat||s.embers
   case 'busy':case 'hike':case 'laundry':return c[key]
   default:return c.has(key)
  }
 }
 const defs=rows.map(([id,pic,title,hint,line,activity,keys,map],index)=>{
  const dish=String(activity).startsWith('dish'),spa=String(activity).startsWith('spa')
  const i=dish?+activity.slice(4):spa?+activity.slice(3):activity
  const op=dish?'savor':spa?'spa':'moment',needs=keys.split(' ').filter(Boolean)
  return {id,op,i,needs,map,group:map==null?Math.floor(index/8)+1:5,
   card:[id,pic,title,hint,line,op,i,c=>(map==null||map===c.s.map)&&needs.every(k=>check(k,c))]}
 })
 // A find must be used at the current campsite. The normal appliance
 // action checks power, supplies and cooldown before committing a memory.
 const finds=[
  ['filmNight','play','森の上映会','椅子を用意し、夜に8ミリ映写機で映画を観る','幕が下りても、フィルムの回る音が耳に残った。','projector','chair night'],
  ['indoorStars','star','雲の向こうの星','雨か雪の夜に、星空投影機で星を映す','外の星は見えない。今夜の天の川は手が届きそうだ。','planetarium','night rain'],
  ['brassStars','moon','真鍮の小宇宙','晴れた夜、空の見える拠点で真鍮の望遠鏡をのぞく','肉眼ではひとつに見えた星が、ふたつ並んでいた。','RFtelescope','openSky night clear'],
  ['sideB','music','夕暮れのB面','夕方、レコードプレーヤーで音楽を聴く','針が最後の溝を回るころ、日が沈んだ。','turntable','evening'],
  ['solo','music','灯りひとつの独奏会','ランタン柱を立て、夜に黒檀のピアノを弾く','最後の音が消えるまで、鍵盤から指を離せなかった。','RFpiano','light night'],
  ['breakShot','target','夜のブレイクショット','夜、ビリヤード台でひと勝負する','ひと突きで、静かな森にいくつもの音が散った。','RFbilliards','night'],
  ['chapter','book','天気待ちの一章','椅子を用意し、雨か雪の日に洋書の本棚で読書する','やんだことに気づかないまま、次の章まで読んでいた。','RFbookcase','chair rain'],
  ['cedarSunset','spa','檜に沈む夕日','晴れた夕方、檜の露天風呂につかる','湯船の縁にあごをのせると、夕日が湯に浮かんだ。','RFtub','evening clear'],
  ['teaCart','cup','朝露のティータイム','デッキを作り、朝に紅茶のワゴンでお茶を楽しむ','板の上の朝露に、カップを置いた丸い跡。','RFcart','deck morning'],
  ['skySwing','wind','空を蹴る','晴れた昼、庭のブランコに乗る','つま先が空に届くたび、少しだけ子どもに戻った。','RFswing','noon clear'],
  ['shoreCanvas','wave','水面に描く夕焼け','川か池から100m以内で、夕方に夕景のイーゼルで風景を描く','風がやむまで待って、水面にもう一つの夕日を描いた。','RFeasel','shore evening'],
  ['mossGlass','leaf','ガラスの中の森','雨か雪の朝、苔のテラリウムを観察する','葉先のしずくをのぞくと、逆さまの森があった。','RFterrarium','morning rain']
 ]
 for(const [id,pic,title,hint,line,i,keys] of finds){
  const needs=keys.split(' '),op='device'
  defs.push({id,op,i,needs,group:9,card:[id,pic,title,hint,line,op,i,c=>c.has(i)&&needs.every(k=>requirement(k,c))]})
 }
 // Link the original journal entries to the very same cards and action IDs.
 // Each key occurs in just one category. A country only offers conditions
 // its climate can produce. Past records remain accessible after migration.
 const guides={
  firstLight:[6,'early'],wake:[6,'early clear'],linen:[6,'laundry noon clear'],
  shade:[6,'shade chair noon clear'],dusk:[6,'hike evening'],silhouette:[6,'evening clear'],
  midnight:[6,'midnight clear heat'],nightDesk:[6,'lamp night'],
  storm:[8,'cottage storm'],raindraw:[8,'evening rain'],drip:[8,'afterRain'],
  puddle:[8,'afterRain daylight'],windbreak:[8,'windbreak wind heat'],
  coldhands:[8,'cold heat'],hotwind:[8,'hammock noon hot'],overcast:[8,'cloud daylight'],
  stream:[5,'river clear',0],beach:[5,'morning clear',1],polar:[5,'morning',2],
  snowquiet:[5,'snow',2],rainforest:[5,'night clear',3],
  cave:[7,'cave'],loft:[7,'ladder daylight'],pond:[7,'pond evening'],
  second:[7,'subspot morning'],landing:[7,'subspot night clear heat'],
  legs:[7,'hike'],trailSnack:[7,'hike lastNut'],bench:[7,'chair busy'],
  breath:[7,'stress'],firstCatch:[7,'evening catch'],
  radio:[1,'lounge radio charge'],home:[1,'cottage chair night'],workshop:[1,'work busy'],
  steam:[3,'goemon cold'],cool:[3,'coldBath warm'],ember:[3,'ember'],
  fish:[4,'catch'],crop:[4,'farm'],soup:[4,'chilly'],feast:[4,'']
 }
 const local=new Map(defs.filter(d=>d.map!=null).map(d=>[d.id,d.map]))
 for(const [id,[,,map]] of Object.entries(guides))if(map!=null)local.set(id,map)
 function available(key,map){
  if(local.has(key))return local.get(key)===map
  if(['coldhands','steam','soup'].includes(key))return map===0||map===2
  if(['hotwind','cool'].includes(key))return map!==2
  return true
 }
 // Climate, harvest and layout tests used by the original diary and its
 // preparation list. The job itself still checks common action constraints.
 function requirement(key,c){
  const {s,w,g}=c
  switch(key){
   case 'early':return c.morning&&c.hour<7
   case 'midnight':return c.night&&c.hour<3
   case 'daylight':return !c.night
   case 'afterRain':case 'pond':case 'river':return c[key]
   case 'shade':return s.built.includes(3)
   case 'lamp':return s.built.includes(5)
   case 'cottage':return s.built.includes(6)||c.has('cottage')
   case 'windbreak':return s.built.includes(1)
   case 'storm':return w.w===4&&(s.map===2||c.rain)
   case 'wind':return w.w===3
   case 'cloud':return w.w===1
   case 'cold':return w.temp<=5
   case 'hot':return w.temp>=27
   case 'warm':return w.temp>=25
   case 'chilly':return w.temp<=10
   case 'openSky':return !s.site?.cave
   case 'cave':return s.site?.cave
   case 'ladder':return s.ladder
   case 'subspot':return s.spotId>0
   case 'lastNut':return s.food[0]===1
   case 'stress':return s.stress>=60
   case 'catch':return s.lastFishing?.turn===s.turn&&s.lastFishing.caught>0
   case 'lounge':return c.has('hammock')||c.has('RFhammock')
   case 'charge':return s.wattHours>=3
   case 'work':return g.equipped(s,'work')
   case 'ember':return s.embers&&!s.heat
   default:return check(key,c)
  }
 }
 function fits(key,g,s,i){
  const recipe=g.recipes[i]
  if(!recipe)return false
  const food=recipe[1]
  switch(key){
   case 'fish':return !!food[4]
   case 'crop':return Object.keys(food).some(k=>k>=19&&k<=26)
   case 'soup':return !!recipe[4]&&!!g.dish(s,i).liquid
   case 'feast':return Object.keys(food).length>=3
   default:return true
  }
 }
 function guide(card){
  const [id,,,,,op,i]=card
  if(!Object.hasOwn(guides,id))return null
  const [group,keys,map]=guides[id]
  return {id,group,needs:keys.split(' ').filter(Boolean),map,op,i,card}
 }
 return {groups,defs,check:requirement,guide,fits,phases,seasons,ruleNames,available}
})()
if(typeof module!=='undefined')module.exports=DreamList
