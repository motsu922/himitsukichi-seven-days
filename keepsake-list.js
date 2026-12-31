'use strict'
// Stable keys survive reordering or a language change. These are moments
// inside ordinary play, never 50 more buttons in the action menu.
// key, art, title, invitation, memory, action, index (* any), conditions
const CampScenes=[
 ['morning','sun','朝の指定席','朝、椅子を食卓に向けて香草茶を','朝の光が差し込む。摘んだ香草がふわっと香った。','moment',0,c=>c.pair()],
 ['firstLight','sun','一日の一杯目','朝7時までに香草茶を飲む','誰も起きていないような、静かな一時間。','moment',0,c=>c.hour<7],
 ['wake','wind','森が目覚める前に','晴れた朝7時までに深呼吸','冷たい空気が胸の奥まで届いた。','moment',6,c=>c.clear&&c.hour<7],
 ['linen','sun','洗濯日和','晴れた昼、洗濯物を干して雲を眺める','洗濯物が乾くまで、雲の行方を追った。','moment',8,c=>c.noon&&c.clear&&c.laundry],
 ['shade','leaf','木陰の昼下がり','日よけを作り、晴れた昼に椅子で休む','光と影の境目が、少しずつ動いていく。','moment',4,c=>c.noon&&c.clear&&c.s.built.includes(3)],
 ['dusk','wave','遠出のあとの乾杯','遠出から戻って3時間以内に夕日に乾杯','歩いてきた道が、夕日に染まっていく。','moment',1,c=>c.hike],
 ['silhouette','sun','夕暮れの一枚','晴れた夕方にスケッチ','描いているそばから、空の色が変わった。','moment',10,c=>c.evening&&c.clear],
 ['night','moon','火のそばで星を待つ','晴れた夜、焚き火に椅子を向けて星見','薪がはぜるたび、夜空を見上げた。','moment',2,c=>c.pair()],
 ['midnight','moon','日付が変わる頃','深夜0〜3時に焚き火で星見','火を絶やさず、昨日と今日の境を見送った。','moment',2,c=>c.hour<3],
 ['nightDesk','book','夜ふかしの写生帳','飾りライトを作り、夜にスケッチ','灯りの下で、今日の景色をもう一度たどった。','moment',10,c=>c.night&&c.s.built.includes(5)],

 ['rain','rain','タープを打つ雨','雨の日、タープの下の椅子で雨音を聴く','椅子を作っておいてよかった。もう少し、ここにいよう。','moment',5,c=>c.s.map===2?!!c.w.rain&&c.covered():c.rain&&c.pair()],
 ['storm','storm','嵐の中の小さな家','コテージを建て、嵐の日に雨音を聴く','外は大荒れ。屋根の下は、こんなにも静かだ。','moment',5,c=>c.rain&&c.w.w===4&&c.s.built.includes(6)],
 ['raindraw','book','雨の線','雨の夕方にスケッチ','景色がにじんで、線を引く手が止まった。','moment',10,c=>c.rain&&c.evening],
 ['drip','rain','雨上がりの匂い','雨がやんだ次の時間帯に深呼吸','濡れた土と葉の匂いが残っていた。','moment',6,c=>c.afterRain],
 ['puddle','wave','雨の切れ間に','雨がやんだ次の時間帯に雲を眺める','さっきまで雨を降らせていた雲が遠ざかった。','moment',8,c=>c.afterRain],
 ['windbreak','wind','風の向こう側','防風壁を作り、強風の日に火に手をかざす','壁一枚で、炎の揺れ方まで違って見えた。','moment',9,c=>c.w.w===3&&c.s.built.includes(1)],
 ['snowquiet','snow','音の消えた森','フィンランドで雪の降る日に自然音を聴く','雪が降ると、遠くの音から消えていく。','moment',5,c=>c.s.map===2&&!!c.w.rain],
 ['coldhands','fire','指先に戻る熱','気温5℃以下で火に手をかざす','冷えた指が、一本ずつほどけていった。','moment',9,c=>c.w.temp<=5],
 ['hotwind','wind','涼風を待つ','気温27℃以上の昼にハンモックで休む','忘れたころに、ひと筋だけ風が来た。','spa',5,c=>c.noon&&c.w.temp>=27],
 ['overcast','cloud','雲のかたち','くもりの日に雲を眺める','さっきの雲は、もう別のかたち。','moment',8,c=>c.w.w===1],

 ['stream','wave','白神のせせらぎ','日本で川から100m以内に拠点を作り、晴れた日に森の音を聴く','葉擦れの奥に、絶え間ない水の音。','moment',5,c=>c.s.map===0&&c.clear&&c.river],
 ['beach','wave','海辺の朝','豪州の朝、晴れた日に波音を聴く','波がひとつ引くたびに、肩の力が抜けた。','moment',5,c=>c.s.map===1&&c.clear&&c.morning],
 ['polar','snow','北の青い朝','フィンランドの朝にスケッチ','雪の白に、青が何色も混じっている。','moment',10,c=>c.s.map===2&&c.morning],
 ['rainforest','tree','熱帯林の夜','アマゾンで晴れた夜に自然音を聴く','暗くなるほど、森の気配が近くなった。','moment',5,c=>c.s.map===3&&c.night&&c.clear],
 ['cave','mountain','洞窟の入口','洞窟に拠点を作り、外の景色をスケッチ','洞窟の入口が、景色を切り取る額縁になった。','moment',10,c=>c.s.site?.cave],
 ['loft','mountain','岩の上の基地','大岩にはしごを掛け、雲を眺める','岩の上にも、今日は自分の居場所がある。','moment',8,c=>c.s.ladder],
 ['pond','wave','池のほとりで','池から100m以内の基地で夕日に乾杯','水辺の光を、ゆっくり飲み干した。','moment',1,c=>c.pond],
 ['second','pin','もうひとつの朝','サブスポットで朝の香草茶を飲む','同じお茶でも、朝の景色が違う。','moment',0,c=>c.s.spotId>0],
 ['landing','pin','遠い灯り','サブスポットで晴れた夜に星見','いつもの基地も、今ごろこの空の下だ。','moment',2,c=>c.s.spotId>0],
 ['waterwheel','drop','水が届く朝','水車か風車で取水できる朝に香草茶を飲む','ここまで水を引いた日の苦労を思い出した。','moment',0,null],

 ['radio','sound','木陰の特等席','ハンモックとラジオをそろえて一緒に使う','ハンモックに揺られながら、ラジオに耳をすませた。','moment',3,()=>true],
 ['twine','leaf','蔦を編んだ午後','昼に手作りのハンモックで休む','あんなに探した蔦が、今は背中を支えている。','spa',5,c=>c.noon&&c.has('hammock')],
 ['sauna','wind','森の中でととのう','サウナ、水風呂、外気浴の順に楽しむ','火をたいて、水をくんで。最後は、風だけでいい。','spa','*',c=>c.fullSpa],
 ['bath','moon','星空の五右衛門風呂','晴れた夜に五右衛門風呂に入る','湯気がほどけるたび、夜空がのぞいた。','spa',4,c=>c.clear&&c.night],
 ['steam','fire','湯気の向こう','気温5℃以下で五右衛門風呂に入る','顔だけ冷たくて、そこが気持ちよかった。','spa',4,c=>c.w.temp<=5],
 ['cool','drop','夏の水しぶき','気温25℃以上で水風呂に入る','つま先から、夏の熱が引いていった。','spa',1,c=>c.w.temp>=25],
 ['home','heart','自分で作った居場所','コテージを建て、夜に椅子で休む','最後の板をはめた時の手応えを覚えている。','moment',4,c=>c.s.built.includes(6)&&c.night],
 ['garden','leaf','畑を眺める時間','畑を作り、朝に椅子で休む','朝いちばんに眺めたい場所ができた。','moment',4,c=>c.has('farm')&&c.morning],
 ['workshop','hammer','作業台から離れて','作業台を置き、作業を重ねてストレッチ','握りしめていた手を開く。今日もよく働いた。','moment',7,c=>c.g.equipped(c.s,'work')&&c.busy],
 ['ember','fire','熾火の赤','炎が落ち着き、熾火だけになったら手をかざす','炎が消えても、薪の奥はまだ赤い。','moment',9,c=>c.s.embers&&!c.s.heat],

 ['legs','heart','道のりを感じる脚','遠出から戻って3時間以内にストレッチ','脚を伸ばしたら、帰ってきた実感がわいた。','moment',7,c=>c.hike],
 ['trailSnack','leaf','最後のひと粒','遠出のあと、残り1個の木の実をつまむ','最後のひと粒を、いつもより長く噛んだ。','moment',11,c=>c.hike&&c.s.food[0]===1],
 ['bench','hammer','手を止める勇気','90分ぶん働いたら椅子で休む','続きを明日に回しても、森は逃げない。','moment',4,c=>c.busy],
 ['breath','wind','ひと息の余白','満足度が40以下のときに深呼吸','吐く息と一緒に、急ぐ気持ちも抜けていった。','moment',6,c=>c.s.stress>=60],
 ['firstCatch','wave','釣り人の夕べ','夕方に魚を釣り、その時間帯に夕日に乾杯','魚がかかった一瞬を、何度も思い返した。','moment',1,c=>c.s.lastFishing?.turn===c.s.turn&&c.s.lastFishing.caught>0],

 ['fish','fish','川から火床へ','釣った時間帯に、魚でとっておきの一皿を作る','水の中にいた魚が、もう目の前の皿にある。','savor','*',c=>c.food[4]&&c.s.lastFishing?.turn===c.s.turn&&c.s.lastFishing.caught>0],
 ['crop','leaf','土から育てた味','畑の野菜でとっておきの一皿を作る','土を耕した日から、このひと口を待っていた。','savor','*',c=>c.has('farm')&&Object.keys(c.food).some(k=>k>=19&&k<=26)],
 ['soup','cook','冷えた日の湯気','気温10℃以下で汁物をとっておきの一皿に','湯気で鼻先が温まって、ようやく冬が好きになれた。','savor','*',c=>c.w.temp<=10&&c.g.recipes[c.i][4]&&c.g.dish(c.s,c.i).liquid],
 ['feast','cook','山のごちそう','3種類以上の食材でとっておきの一皿を作る','ひとつずつ集めたものが、ひとつの味になった。','savor','*',c=>Object.keys(c.food).length>=3],
 ['meal','cook','とっておきの一皿','料理の画面で、とっておきの一皿を選ぶ','時間をかけた分だけ、ひと口目がうれしい。','savor','*',()=>true]
]
for(const def of (typeof DreamList!=='undefined'?DreamList:require('./dream-list.js')).defs)CampScenes.push(def.card)
if(typeof module!=='undefined')module.exports=CampScenes
