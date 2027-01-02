const Game=(()=>{
const calendar=()=>typeof CampClock!=='undefined'?CampClock:require('./camp-clock.js')
const cellar=()=>typeof Cellar!=='undefined'?Cellar:require('./cellar.js')
const kitchen=()=>typeof Kitchen!=='undefined'?Kitchen:require('./kitchen.js')
const rhythms=()=>typeof WorkRhythm!=='undefined'?WorkRhythm:typeof require==='function'?require('./work-rhythm.js'):null
const journeys=()=>typeof TravelTime!=='undefined'?TravelTime:typeof require==='function'?require('./travel-time.js'):null
const earthworks=()=>typeof Terrace!=='undefined'?Terrace:require('./terrace.js')
const health=()=>typeof CampHealth!=='undefined'?CampHealth:typeof require==='function'?require('./health.js'):null
const neglect=()=>typeof Neglect!=='undefined'?Neglect:typeof require==='function'?require('./neglect.js'):null
const upkeep=()=>typeof Maintenance!=='undefined'?Maintenance:typeof require==='function'?require('./maintenance.js'):null
const healthReason=(s,op,i)=>health()?.reason(s,op,i)||''
const injuryRisk=(s,op,i)=>health()?.risk(s,op,i)||0
const comfort=s=>(typeof CampComfort!=='undefined'?CampComfort:typeof require==='function'?require('./comfort.js'):null)?.inspect(s)??{score:0,bonus:0,factors:[]}
const fruitTypes=()=>typeof WildFruit!=='undefined'?WildFruit:typeof require==='function'?require('./wild-fruit.js'):null
function recordFruit(s,index,n){
 const types=fruitTypes()
 if(!types)return ''
 const item=types.catalog[index]?.map===s.map?types.catalog[index]:types.pick(s)
 types.note(s,item,n)
 return item.name+' ・ '
}
const relax=()=>typeof Relax!=='undefined'?Relax:require('./relax.js')
const hobbies=()=>typeof Hobby!=='undefined'?Hobby:typeof require==='function'?require('./hobby.js'):null
const skills=()=>typeof Skills!=='undefined'?Skills:typeof require==='function'?require('./skills.js'):null
const roads=()=>typeof Roads!=='undefined'?Roads:typeof require==='function'?require('./roads.js'):null
const pail=()=>typeof RainBucket!=='undefined'?RainBucket:typeof require==='function'?require('./rain-bucket.js'):null
const scores=()=>typeof CampScore!=='undefined'?CampScore:typeof require==='function'?require('./camp-score.js'):null
// Personal YP gear follows the camper. It never replaces a tool or a camp prerequisite.
const kit=(s,k)=>!!s.wallet&&!!scores()?.owns(s,k)
const mugBonus=s=>kit(s,'mug')?5:0
const drinkGain=s=>kit(s,'bottle')?48:38
const freshLife=(s,id)=>[5,3,8,3][s.map]+bestRating(s,'shelf')+((id===4||id===5)&&kit(s,'cooler')?4:0)
const walkUnit=(s,rail=false)=>(kit(s,'poles')?125:100)*(rail?2:1)
const diary=()=>typeof TrailDiary!=='undefined'?TrailDiary:typeof require==='function'?require('./keepsakes.js'):null
const combos=()=>typeof Combos!=='undefined'?Combos:typeof require==='function'?require('./combos.js'):null
const moments=()=>typeof Memories!=='undefined'?Memories:require('./memories.js')
const oldRoad=()=>typeof OldRoad!=='undefined'?OldRoad:typeof require==='function'?require('./old-road.js'):null
const reclaim=typeof Reclaim!=='undefined'?Reclaim:typeof require==='function'?require('./reclaim.js'):null
const finds=typeof Salvage!=='undefined'?Salvage:typeof require==='function'?require('./salvage.js'):null
const items=[
 ['コンロ','煮沸と加熱調理には着火した火床が必要。'],
 ['寝袋','夜の体感温度を最大10℃上げ、睡眠時に体力をさらに8回復。'],
 ['防水シート','雨よけが50ポイント上がり、屋根の材料も節約できる。'],
 ['手斧','木材集めで手に入る木材が毎回3本増える。'],
 ['缶詰','保存食を4缶持ち込める。調理にも使える。'],
 ['ランタン','夜も採集・水くみができ、暗さによる満足度の低下を防ぐ。'],
 ['救急箱','時間を進めず体力を40回復。2回使える。'],
 ['釣り竿','釣りで手に入る魚が毎回2匹増える。'],
 ['麦わら帽子','暑い日の外作業で体感温度を最大8℃下げる。'],
 ['木のボート','川を渡る時に使う。'],['松明','手に持って歩ける明かり。'],
 ['折りたたみテント','雨と風を軽減。たたんで別の拠点に持ち運べます。'],
 ['工具箱','基地の強化で、満足度が3下がりにくい。'],
 ['調味料ボックス','食べ飽きていない温かい料理と、焦がさずに焼いたバーベキューで、満足度がさらに上がる。'],
 ['クワ','畑を耕すのに使う。木材と自然石で作る。'],
 ['ツルハシ','洞窟の壁を掘って宝石を探す。'],
 ['砂金皿','川底の砂をゆすって砂金を探す。']
]
// Stable map numbers also identify the country on old saves and visitor links.
const countries=[
 {code:'JP',name:'日本',region:'白神山地周辺',biome:'ブナの渓流林',lat:40.5,material:'竹',grove:'沢の竹林',periods:['春','夏','秋','冬'],temp:[16,23,13,-1],declination:[13,22,0,-5],habitat:'沢沿いにはサワグルミ、斜面にはブナ。春は水の流れをたどってこごみを探そう。'},
 {code:'AU',name:'オーストラリア',region:'ケアンズ沿岸',biome:'熱帯雨林と砂浜',lat:-16.9,material:'ラタン',grove:'森のトウ',periods:['雨季入り','雨季','乾季','乾季末'],temp:[26,25,20,23],declination:[-18,-22,21,5],habitat:'海風を受ける砂浜から奥の湿った森へ。岩場にはビーチチェリー、林縁にはキイチゴ。'},
 {code:'FI',name:'フィンランド',region:'イナリ湖周辺',biome:'雪の針葉樹林',lat:68.9,material:'ヤナギ',grove:'岸のヤナギ',periods:['春の雪原','雪解け前','雪解け','晩冬'],temp:[-4,-2,1,-15],declination:[-3,2,9,-10],habitat:'雪の残る季節。マツ林の乾いた斜面にはガンコウラン、湿原には雪の下で越冬した赤い実。'},
 {code:'BR',name:'ブラジル',region:'アマゾン・マナウス',biome:'黒い川と熱帯林',lat:-3.1,material:'つる材',grove:'雨林のつる',periods:['雨季','増水期','減水期','乾季'],temp:[25,25,26,27],declination:[-15,15,16,-10],habitat:'ネグロ川流域の支流。水辺のカムカム、低い湿地のブリチ、高台のブラジルナッツを探そう。'}
]
const maps=[
 ['日本・白神山地周辺','初級','ブナの渓流林で、春の山菜探し。',16, ['木の実の茂み','森の沢','渓流','獣道'],[0,0,1,1,1,2,2,1,0,0,3,1,2,2,4,2,1,0,0,1,3,4,2,1,0,1,0,0]],
 ['豪州・ケアンズ沿岸','中級','熱帯雨林と砂浜。雨季にはスコール。',26,['海辺の果樹','湿った林縁','沿岸の岩礁','森の獣道'],[0,0,0,1,0,0,2,2,1,3,0,0,0,0,2,4,2,0,0,1,3,4,4,1,0,0,1,1]],
 ['フィンランド・イナリ湖','上級','低い冬の陽。雪の下に残る木の実。',-7,['雪の低木林','湿原の雪の下','湖の流れ込み','雪原の獣道'],[0,1,1,1,0,0,3,2,2,1,0,1,1,3,2,4,2,0,1,1,3,2,4,2,1,0,0,1]],
 ['ブラジル・アマゾン','中級','マナウスの熱帯林と黒い川。',25,['熱帯の果樹','川岸の低木林','黒い川の湾曲部','密林の獣道'],[0,1,2,1,1,2,2,1,0,0,4,1,0,1,2,2,1,0,1,1,0,2,2,0,0,0,3,1]]
]
const foods=['木の実','香草','いも','きのこ','魚','肉','缶詰','こごみ','タラの芽','タケノコ','野いちご','桑の実','ミズ','山栗','くるみ','マツタケ','山ぶどう','自然薯','ふきのとう','小松菜','ラディッシュ','リーフレタス','ミニトマト','にんじん','枝豆','とうもろこし','かぼちゃ','シイタケ','ナメコ','ヒラタケ','マイタケ','エノキタケ','ブナシメジ','キクラゲ','モルッカキイチゴ','ビーチチェリー','モモタマナの実','ガンコウラン','ツルコケモモ','カムカム','ブリチの実','ブラジルナッツ']
const recipes=[ // name, ingredients, portion weight, stress relief, heated, optional cooking level
 ['木の実のサラダ',{0:1,1:1},30,7,0],
 ['焼きいも',{2:1},30,3,1],
 ['魚の塩焼き',{4:1},35,5,1],
 ['きのこスープ',{3:1,1:1},34,10,1],
 ['肉の串焼き',{5:1},39,4,1],
 ['魚といものスープ',{4:1,2:1},58,12,1],
 ['山の幸のシチュー',{5:1,2:1,3:1},78,20,1],
 ['ハーブ焼き',{5:1,1:1},56,12,1],
 ['木の実のいも団子',{0:2,2:1},55,15,1],
 ['魚のきのこ蒸し',{4:1,3:1},57,14,1],
 ['缶詰の煮込み',{6:1,2:1},62,12,1],
 ['そのまま缶詰',{6:1},36,1,0],
 ['木の実ひとつかみ',{0:1},16,0,0],
 ['こごみのおひたし',{7:1},23,8,1],
 ['タラの芽と肉の炙り焼き',{8:1,5:1},58,16,1],
 ['焼きタケノコ',{9:1},32,7,1],
 ['野いちごのデザート',{10:1},19,12,0],
 ['桑の実と木の実の甘煮',{11:1,0:1},35,13,1],
 ['ミズと魚の沢煮',{12:1,4:1},52,13,1],
 ['焚き火の焼き栗',{13:1},38,9,1],
 ['くるみときのこの和え物',{14:1,3:1},46,11,1],
 ['マツタケの炭火焼き',{15:1},34,26,1],
 ['山ぶどうの煮詰め',{16:1},26,14,1],
 ['自然薯の団子汁',{17:1,3:1},53,12,1],
 ['ふきのとうといもの山煮',{18:1,2:1},44,14,1],
 ['若竹とこごみの春汁',{9:1,7:1},55,17,1],
 ['野いちごと桑の実の盛り合わせ',{10:1,11:1},36,21,0],
 ['栗とくるみの包み焼き',{13:1,14:1},63,15,1],
 ['自然薯の磯辺風焼き',{17:1},37,10,1],
 ['小松菜ときのこのスープ',{19:1,3:1},42,11,1],
 ['ラディッシュの香草あえ',{20:1,1:1},27,11,0],
 ['朝摘みレタスのサラダ',{21:1,0:1},33,12,0],
 ['ミニトマトの串焼き',{22:1},25,11,1],
 ['にんじんと肉の煮込み',{23:1,5:1},61,13,1],
 ['ゆで枝豆',{24:1},30,10,1],
 ['焚き火の焼きもろこし',{25:1},41,12,1],
 ['かぼちゃの炭火焼き',{26:1},43,12,1],
 ['畑の彩りサラダ',{20:1,21:1,22:1},54,21,0],
 ['野菜たっぷりポトフ',{2:1,23:1,26:1},77,19,1],
 ['白身魚のトマト煮',{22:1,4:1,1:1},65,17,1],
 ['枝豆ととうもろこしのスープ',{24:1,25:1},58,18,1],
 ['シイタケの炭火焼き',{27:1},32,10,1],
 ['とろみナメコ汁',{28:1},34,13,1],
 ['ヒラタケと魚の包み焼き',{29:1,4:1},59,15,1],
 ['マイタケの香草焼き',{30:1,1:1},43,17,1],
 ['エノキタケの肉巻き',{31:1,5:1},63,14,1],
 ['ブナシメジといもの煮込み',{32:1,2:1},53,14,1],
 ['キクラゲと肉の炒め物',{33:1,5:1},58,16,1],
 ['森のきのこ鍋',{27:1,29:1,30:1},80,28,1],
 ['モルッカキイチゴの果実煮',{34:1},29,12,1],
 ['ビーチチェリーのジュース',{35:1},24,14,0],
 ['モモタマナのロースト',{36:1},34,11,1],
 ['南国のフルーツボウル',{34:1,35:1},53,21,0],
 ['ガンコウランの温かいスープ',{37:1},27,13,1],
 ['ツルコケモモのジュース',{38:1},23,14,0],
 ['焼き肉のベリーソース添え',{38:1,5:1},61,21,1],
 ['北のベリーの盛り合わせ',{37:1,38:1},46,17,0],
 ['カムカムのジュース',{39:1},24,15,0],['ブリチのピューレ',{40:1},32,10,0],
 ['ブラジルナッツの焙煎',{41:1},38,12,1],['川魚のナッツ焼き',{4:1,41:1},63,22,1],
 ['黒い実と木の実の小鉢',{0:1,37:1},42,13,0],['雪のベリーと木の実の小鉢',{0:1,38:1},40,13,0],
 // Append only. Saved meal histories and queued recipes refer to array indices.
 ['木の実のペースト',{0:2},38,11,0,2],
 ['香草の焼きいも',{1:1,2:1},47,12,1,2],
 ['きのこのホイル焼き',{3:2},42,13,1,2],
 ['川魚の香草焼き',{4:1,1:1},51,15,1,3],
 ['木の実の炭火ロースト',{0:2},44,14,1,3],
 ['いもと肉の串焼き',{2:1,5:1},68,16,1,3],
 ['木の実の衣焼き魚',{0:1,4:1},60,17,1,4],
 ['きのこと肉のソテー',{3:1,5:1},63,17,1,4],
 ['かぼちゃと木の実のサラダ',{26:1,0:1},55,18,1,4],
 ['肉のナッツソース添え',{5:1,0:1},65,18,1,5],
 ['香草ときのこの澄まし汁',{1:1,3:1},41,17,1,5],
 ['小松菜と魚の蒸し煮',{19:1,4:1},57,18,1,5],
 ['川魚のつみれ汁',{4:2},72,19,1,6],
 ['いもと香草の肉包み',{1:1,2:1,5:1},77,21,1,6],
 ['焼きトマトの冷製スープ',{22:2,1:1},51,20,1,6],
 ['炭火の粗びきハンバーグ',{5:2},78,21,1,7],
 ['魚ときのこの香草蒸し',{4:1,3:1,1:1},71,22,1,7],
 ['かぼちゃとにんじんのポタージュ',{26:1,23:1},62,22,1,7],
 ['魚と肉の石板焼き',{4:1,5:1},82,23,1,8],
 ['木の実ときのこの肉詰め',{0:1,3:1,5:1},81,24,1,8],
 ['炭焼き野菜のマリネ',{22:1,23:1,25:1},73,23,1,8],
 ['肉のナッツ包みロースト',{5:2,0:1},92,26,1,9],
 ['川魚といもの香草スープ',{1:1,2:1,4:1},80,25,1,9],
 ['きのこと魚のトマト煮込み',{3:1,4:1,22:1},78,26,1,9],
 ['焚き火のごちそう盛り',{0:1,4:1,5:1},96,30,1,10],
 ['森の恵みの濃厚シチュー',{1:1,2:1,3:1,5:1},99,32,1,10],
 ['かぼちゃと木の実の炭焼きタルト',{0:2,2:1,26:1},88,31,1,10],
 // Keep existing recipe IDs intact for saved meals, goals and queued orders.
 ['きのこといもの鉄板焼き',{3:1,2:1},49,11,1],
 ['焚き火のいももち',{2:2},55,12,1,2],
 ['川魚とトマトの串焼き',{4:1,22:1,1:1},66,18,1,4],
 ['山ぶどうソースのステーキ',{5:2,16:1,1:1},95,29,1,8],
 ['缶詰と香草のスープ',{6:1,1:1},48,10,1],
 ['つぶつぶコーンポタージュ',{25:1,2:1},62,16,1,3],
 ['森のきのこシチュー',{3:1,2:1,1:1},64,19,1,5],
 ['焚き火のブイヤベース',{4:2,22:1,1:1},97,31,1,10],
 ['野いちごと木の実の小鉢',{10:1,0:1},34,14,0],
 ['トマトと香草のサラダ',{22:1,1:1},32,13,0,2],
 ['焼き栗といもの茶巾',{13:1,2:1},66,19,1,5],
 ['かぼちゃのベリー添え',{26:1,10:1,0:1},72,23,1,6]
]
// Map the old portion weights to the 100 point gauge. A normal plate
// fills about a third of it. Fruit and other light snacks stay smaller.
const portionGain=n=>n<30?Math.round(n*.7):Math.min(36,32+Math.round((n-30)/10))
for(const r of recipes)r[2]=portionGain(r[2])
const recipeLevel=i=>recipes[i]?.[5]||1
// One batch makes one portion. Negative IDs in the meal history distinguish
// packed food from regular recipe indices in existing saves.
const rations=[
 ['木の実の小包',{0:1,1:1},24,4,0],
 ['干しいも',{2:1},28,3,1],
 ['魚の燻製',{4:1},33,6,1],
 ['干しぶどう',{16:1},25,8,1],
 ['栗とくるみの小包',{13:1,14:1},30,9,1],
 ['南国の干し果実',{35:1},22,7,1],['雪原のベリー包み',{38:1},21,7,0],['雨林のナッツ包み',{41:1},32,7,0],
 ['魚の干物',{4:1},29,4,1]
]
const rationThreshold=35
const preserved=i=>[1,2,3,5,8].includes(i)
const reserved=s=>s.holdPreserves?(s.portable||[]).filter(preserved).length:0
// The two appliance dishes reuse regular recipes' 3D models. New orders use
// distinct numbers even for the regular versions, so a discarded plate never
// causes a reservation to switch recipes. Saved plates keep their original ID.
const mealCodes=new Map([['iceShaver',901],['nutMill',902],[16,903],[63,904]])
const mealSources=new Map([...mealCodes].map(([key,code])=>[code,key]))
const mealSource=i=>mealSources.get(i)??i
const mealChoice=p=>mealCodes.get(p.key)??p.id
const mealOrder=i=>mealCodes.get(i)??i
function mealName(i){
 i=mealSource(i)
 if(i==='iceShaver')return 'かき氷'
 if(i==='nutMill')return '木の実のペースト（ミル）'
 if(typeof i==='string'&&i.startsWith('smoke:'))return cellar().smoked(+i.slice(6))
 if(typeof i==='string'&&i.startsWith('bbq:'))return (typeof Barbecue!=='undefined'?Barbecue:require('./barbecue.js')).name(i)
 return (i<0?rations[-i-1]:recipes[i])[0]
}
const portions=(s,i)=>i==null?s.portable?.length||0:(s.portable||[]).filter(id=>id===i).length
// One timber credit is 30 L, about a 1 m round 20 cm across.
 // Built items use plank/pole volume including an allowance for cuts and joins.
const logsFor=(litres,usable=.65)=>Math.ceil(litres/(30*usable))
const builds=[
 ['防水屋根',logsFor(4*3.8*8.5+7*9.5),'雨よけ＋65。雨の日も基地の中が濡れにくくなる。'],
 ['丸太の防風壁',logsFor(16*Math.PI*.09**2*1000),'風よけ＋70。強風でも火を起こせる。'],
 ['断熱床',logsFor(3.9*3.6*22+46),'寒い時の体感温度が最大9℃上がる。'],
 ['日よけ',logsFor(2*2.32*13.3+10),'暑い時の体感温度が最大10℃下がる。'],
 ['ふかふかベッド',logsFor(1.66*2.52*11+27),'睡眠時の体力回復＋10、満足度も上がる。'],
 ['飾りライト',logsFor(2*2.45*4.8),'基地で過ごすたびに満足度が上がる。'],
 ['コテージ',logsFor(17*2.3*14+220+200),'シェルターを建て替えます。雨よけ100%、風よけ80%以上。']
]
const clamp=(n,l=0,h=100)=>Math.max(l,Math.min(n,h))
const periods=['朝','昼','夕方','夜']
const gear=[
 [3,.25,1,'石の手斧','手頃な石を枝に固定。木材の採取量＋3本。'],
 [7,.25,0,'手製の釣り竿','釣りの成功率が上がり、2〜3匹釣れやすくなる。'],
 [1,1,0,'樹皮と葉の寝具','夜の寒さを和らげ、睡眠時の回復＋8。'],
 [8,.25,0,'樹皮のつば広帽','屋外の暑さを軽減。'],
 [10,.25,0,'松明','手に持って足元を照らす。探索中もFキーで点灯・消灯。'],
 [9,logsFor(5.2*14+27,.85),0,'木のボート','川を渡って対岸の素材や食材を集められる。水辺で自動乗船。'],
 // Provisional cost: 2 logs for the handle, 1 stone for the blade.
 [14,2,1,'石のクワ','枝の柄に平たい石を結ぶ。畑を耕すのに必要。'],
 // Provisional: digging gems in a cave and panning gold in the river.
 [15,2,2,'石のツルハシ','とがった石を柄に結ぶ。洞窟で宝石を掘るのに必要。'],
 [16,1,0,'木の砂金皿','浅い木の皿。川で砂金を取るのに必要。']
]
const starter=[11,5,12,13]
const hasTent=s=>!!s.bag?.includes(11)&&(s.tentAt??0)===(s.spotId||0)&&!s.built.includes(0)
function start(map,site=null){
 return {map,calendar:2,base50:true,eventSeed:Math.floor(Math.random()*0x100000000),bag:[...starter],sand:0,worms:0,seeds:{},salvage:{},collection:{},gearStones:[],site,bare:true,damp:0,embers:0,bamboo:0,vine:0,lumber:0,plantRope:0,weave:0,cloth:0,staves:0,iron:0,water:0,raw:0,hydration:95,hygiene:100,dirtyTurns:0,unwell:false,washed:false,fetched:false,turn:0,wood:0,stone:0,stones:[],serial:1,wet:0,fresh:{4:[],5:[]},food:Array(foods.length).fill(0),hp:100,full:78,stress:10,meds:0,built:[],meals:[],prepared:[],portable:[],lastSnack:null,ate:false,heat:false,goal:null,log:['テント設営完了。水と食料を探そう。'],end:''}
}
// Blizzard days (user's pick, Dec 30; odds provisional): only in a cold
// winter, never on its first day so there is always a day's warning. A day
// starts one with a 15% chance, and half of them run on into the next day.
function dayHash(s,d,salt){
 let n=Math.imul((s.eventSeed||0)^salt,0x9e3779b1)^Math.imul(d+1,0x85ebca6b)
 n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b)
 return ((n^(n>>>16))>>>0)/4294967296
}
function rawBlizzard(s,d){
 if(dayHash(s,d,0x626c697a)<.15)return true
 return d%seasonDays>1&&dayHash(s,d-1,0x626c697a)<.15&&dayHash(s,d,0x6c6f6e67)<.5
}
function blizzardDay(s,d){
 if(!coldWinter(s)||Math.floor(d/seasonDays)%4!==3||d%seasonDays===0)return false
 // Never more than three blizzard days in a row (provisional): walk the
 // winter from its second day and break any longer run.
 let run=0
 for(let k=d-d%seasonDays+1;k<=d;k++){run=run<3&&rawBlizzard(s,k)?run+1:0}
 return run>0
}
const blizzard=(s,t=s.turn)=>blizzardDay(s,calendarDay(s,t))
const rainKeep=[.53,.5,.5,.5]
// Heat stroke (user's pick, Dec 30; provisional): the midday turn of the hot
// season on a clear or cloudy day. Japan's summer, the Cairns wet season and
// only the Amazon's dry season, because a heat rule all year round there
// would leave no season to work outside. Lapland has none.
const hotSeasons={0:[1],1:[0,1],3:[3]}
function heatRisk(s,t=s.turn){
 return t%4===1&&!!hotSeasons[s.map]?.includes(season(s,t))&&weather(s,t).w<=1
}
// The blizzard days ahead, starting today, until the first clear day.
function blizzardAhead(s){
 const d=calendarDay(s),days=[]
 for(let k=0;k<4;k++){if(blizzardDay(s,d+k))days.push(k);else if(k>0&&days.length)break}
 return days
}
function weather(s,t=s.turn){
 const m=maps[s.map],cycle=m[5].length,week=Math.floor(t/cycle)
 const seasonIndex=season(s,t),snow=s.map===2,coast=s.map===1||s.map===3
 let w=m[5][(t+4*((week*3+Math.floor(week/7))%7))%cycle]
 // Fewer rainy days (user's ask, Dec 30): Japan to about 2 days in 10. Each
 // rainy day of the old cycle stays rainy with this chance per map, so every
 // climate keeps its own rhythm (provisional for Cairns, Lapland and Manaus).
 // The same for every camp on a map (like the cycle itself); the first week
 // keeps the cycle's weather so a new camp starts as before.
 const day=calendarDay(s,t)
 if((w===2||w===4)&&day>=7&&dayHash({eventSeed:s.map},day,0x7261696e)>rainKeep[s.map])w=1
 const storm=blizzard(s,t)
 if(storm)w=4
 if(coast){
  if(seasonIndex===(s.map===3?0:1)&&t%4===2&&w<2)w=2
  if(seasonIndex>=2&&(w===2||w===4)&&t%5)w=1
 }
 const air=countries[s.map].temp[seasonIndex]+(s.site?.temp||0)+(coast?[0,5,2,-2]:snow?[0,4,-2,-6]:[0,6,0,-5])[t%4]
 const cooling=(coast?[0,1,2,1,3]:[0,2,4,3,6])[w]
 const flakes=snow||air-cooling<=1
 return {w,blizzard:storm,name:storm?'吹雪':['晴れ','くもり',flakes?'雪':'雨','強風',flakes?'大雪':'嵐'][w],temp:air-cooling,wind:Math.max(0,[1,3,5,11,14][w]+(s.site?.wind||0)),rain:w===4?100:w===2?70:0}
}
function protect(s){
 if(s.built.includes(6)||s.layout?.some(p=>p.type==='cottage'))return [100,Math.min(100,80+70*s.built.includes(1)+8*(s.layout||[]).filter(p=>p.type==='wall').length)]
 if(s.site?.cave)return [100,Math.min(100,76+(hasTent(s)?10:0)+(s.built.includes(1)?24:0))]
 const home=s.layout?.find(p=>p.type==='shelter')||{x:s.site?.loft ? .75 : 0,z:-.75}
 const cover=new Set(),walls=new Set()
 for(const b of s.pieces||[]){
  const x=b.x-home.x,z=b.z-home.z
  if(Math.abs(x)>4||Math.abs(z)>4)continue
  if(b.k==='floor'&&b.y>1.9&&b.y<5.5)cover.add(Math.round(b.x)+','+Math.round(b.z))
  if(b.k==='bamboo'&&b.y>0&&b.y<3)walls.add(Math.round(b.x)+','+Math.round(b.z))
 }
 for(const p of s.layout||[]){
  if(p.type==='roof'||p.type==='tarp')for(let i=0;i<(p.type==='tarp'?16:4);i++)cover.add([p.x,p.z,i].join('/'))
  if(p.type==='wall')walls.add([p.x,p.z,p.r].join('/'))
 }
 const roof=!s.bare||s.built.includes(0)||hasTent(s)
 return [Math.min(100,(roof?20:0)+(hasTent(s)&&!s.built.includes(0)?20:0)+65*s.built.includes(0)+50*(roof&&s.bag.includes(2))+Math.min(48,cover.size*4)),Math.min(100,(roof?15:0)+(hasTent(s)?10:0)+70*s.built.includes(1)+Math.min(48,walls.size*8))]
}
function climate(s,out=false,protection){
 const a=weather(s),[r,v]=out?[0,0]:protection||protect(s),rain=(a.rain?a.rain+(s.site?.wet||0):0)*(1-r/100),wind=a.wind*(1-v/100)
 let t=Math.round(a.temp-rain*.08-wind*.55-s.wet*.078)
 const used=k=>s.deviceAt?.[k]===s.turn&&s.layout?.some(o=>o.type===k)
 if(!out&&t<28&&(used('heater')||used('RFstove')))t=Math.min(28,t+10)
 if(!out&&used('fan')&&t>24)t=Math.max(24,t-6)
 if(used('sewingMachine')&&t<16)t+=4
 if(t<20)t=Math.min(20,t+(!out&&s.built.includes(2)?9:0)+(!out&&s.heat?12:0)+(!out&&s.turn%4===3&&s.bag.includes(1)?10:0))
 if(!out&&t<14&&s.turn%4===3&&kit(s,'down'))t=Math.min(14,t+8)
 if(t<14&&s.bathWarmUntil&&s.bathWarmUntil>calendar().minutes(s))t=Math.min(14,t+8)
 if(t>24)t=Math.max(24,t+(out?(s.bag.includes(8)?-8:0):(s.built.includes(3)?-10:0)))
 return {t,rain,wind,cold:clamp((14-t)*3),hot:clamp((t-27)*5)}
}
// What wet clothes do in a time slot (user's ask, Dec 31; provisional numbers).
// Rain: always unpleasant, summer or winter. Cold: it costs energy too. A hot,
// rainless day: pleasantly cool. A little damp (20 or less) goes unnoticed.
// 'Cold' is what the camper would feel dry, so the chill is not counted twice.
const hotDay=s=>!weather(s).rain&&weather(s).temp>=25
function soaked(s,out=false,wet=s.wet||0){
 const amount=Math.max(0,wet-20)/80,none={kind:'',hp:0,stress:0}
 if(!amount)return none
 const chill=climate({...s,wet:0},out).cold-(s.map===2?27:4),k=Math.min(1,chill/50)
 const rain=weather(s).rain?Math.min(5,Math.round(8*amount)):0
 if(chill>0){
  const hp=Math.round(4*amount*(1+k)),stress=Math.max(rain,hp)
  return hp||stress?{kind:'cold',hp:-hp,stress}:none
 }
 if(rain)return {kind:'rain',hp:0,stress:rain}
 return hotDay(s)?{kind:'cool',hp:0,stress:-Math.max(1,Math.round(4*amount))}:none
}
const near=(s,i)=>s.site?.dist[i]<=180?1:0
const seasons=countries[0].periods
// One year is 60 days: four seasons of 15 days, starting in spring.
// Saves from the 16-day year keep their season through calendarShift.
const yearDays=60,seasonDays=15
const calendarDay=(s,t=s.turn)=>Math.floor(t/4)+(s.calendarShift||0)
const season=(s,t=s.turn)=>Math.floor(calendarDay(s,t)/seasonDays)%4
function dateOf(s,t=s.turn){
 const d=calendarDay(s,t)
 return {year:Math.floor(d/yearDays)+1,season:Math.floor(d/seasonDays)%4,day:d%seasonDays+1}
}
const seasonLeft=(s,t=s.turn)=>seasonDays-calendarDay(s,t)%seasonDays
function dateLabel(s,t=s.turn){
 const {year,season:k,day}=dateOf(s,t)
 return (year>1?year+'年目 ':'')+countries[s.map].periods[k]+' '+day+'日目'
}
// Winter nights burn firewood. Better shelter needs less; without enough
// wood the camper spends a freezing night. Tropical maps have no cold winter.
const coldWinter=s=>s.map===0||s.map===2
function firewoodPerNight(s){
 const cottage=s.built.includes(6)||s.layout?.some(p=>p.type==='cottage')
 let n=cottage?3:s.built.includes(0)?4:5
 // Walls joined to the shelter, cottage, a floor or each other keep the cold
 // out: every two save a log a night, three at most (user's pick, Dec 30).
 n-=Math.min(3,Math.floor(joinedWalls(s)/2))
 if(s.layout?.some(p=>['heater','RFstove','woodStove'].includes(p.type)))n--
 return Math.max(2,n)
}
// Walls that meet other building work (the same rule the comfort score uses).
function joinedWalls(s){
 const L=typeof Layout!=='undefined'?Layout:typeof require==='function'?require('./layout.js'):null
 if(!L)return 0
 const placed=s.layout||[],frame=placed.filter(p=>['wall','deck','cottage','shelter'].includes(p.type))
 const near=(a,b)=>{const [w,d]=L.dimensions(a),[u,v]=L.dimensions(b);return Math.abs(a.x-b.x)<(w+u)/2+.3&&Math.abs(a.z-b.z)<(d+v)/2+.3}
 return placed.filter(p=>p.type==='wall'&&frame.some(q=>q!==p&&near(p,q))).length
}
function winterPlan(s){
 if(!s||!coldWinter(s))return null
 const k=season(s),per=firewoodPerNight(s)
 const nights=k===3?seasonLeft(s):seasonDays
 const until=k===3?0:k===2?seasonLeft(s):(3-k)*seasonDays-(seasonDays-seasonLeft(s))
 return {winter:k===3,until,per,nights,need:per*nights,wood:s.wood}
}
function winterNight(s){
 const per=firewoodPerNight(s)
 if(s.wood>=per){s.wood-=per;return '・冬の夜に薪−'+per+'本'}
 // Four or more joined walls halve the harm of a night without enough wood.
 const walled=joinedWalls(s)>=4,hp=walled?8:15,stress=walled?6:12
 s.hp=clamp(s.hp-hp);s.stress=clamp(s.stress+stress)
 return '・薪が足りず凍えた（体力−'+hp+' / 満足度−'+stress+(walled?'・壁で和らいだ':'')+'）'
}
// Upkeep each morning outside winter nights (those already burn their own wood):
// one log for daily life plus one for every five pieces of furniture to keep up.
const morningHunger=8
function upkeepWood(s){
 const care=typeof WoodCare!=='undefined'?WoodCare:typeof require==='function'?require('./wood-care.js'):null
 const pieces=care?(s.layout||[]).filter(care.eligible).length:0
 return 1+Math.floor(pieces/5)
}
function dailyUpkeep(s){
 if(typeof FirstCamp!=='undefined'&&FirstCamp.active?.(s))return ''
 const n=upkeepWood(s)
 if(s.wood>=n){s.wood-=n;return '・暮らしの薪−'+n+'本'}
 s.stress=clamp(s.stress+6)
 return '・暮らしの薪が足りない（満足度−6）'
}
// A former score-only loss can resume. Health-related endings still stand.
function retireQuotas(s){
 if(!s)return s
 if(s.end==='lost'&&s.loss?.quota===true&&s.hp>0){
  s.end='';delete s.loss
  if(s.log?.[0]?.includes('冬の終わりの生活レベル'))s.log[0]='新しい春を迎えた'
 }
 for(const key of ['days','quotaOffset','yearEnd','yearReport','passedYears','clearSeen','cleared','clearedAt'])delete s[key]
 return s
}
// Map the old 16-day year onto the new one: same season, same share of it.
function migrateCalendar(s){
 retireQuotas(s)
 // Camps from before the base was worth 50 (Dec 30) hear about it once.
 if(s&&!s.base50){s.base50=true;if(s.calendar===2)s.updateNews=s.updateNews===true?true:'base50'}
 if(!s||s.calendar===2)return s
 const turn=s.turn||0,old=(Math.floor(turn/16)+(s.map===2?3:0))%4
 // A camp caught in winter by the change starts autumn instead, with time to prepare.
 const target=old===3&&coldWinter(s)?2*seasonDays:old*seasonDays+Math.floor((Math.floor(turn/4)%4)*seasonDays/4)
 s.calendarShift=((target-Math.floor(turn/4))%yearDays+yearDays)%yearDays
 s.calendar=2
 s.updateNews=true
 return s
}
// Waterwheels and windmills are gone (user's ask, Dec 31). A camp that built one
// gets everything it cost back, once: taking the record away is what marks it
// done. The tank stays, at a second camp too. Queued orders to build or take
// one down go with it. Returns what came back, or null.
function clearWaterworks(s){
 if(!s)return null
 let back=null
 for(const plot of [s,...(s.spots||[])]){
  if(!plot)continue
  if(plot.queue?.some(job=>gone.has(job?.[0])))plot.queue=plot.queue.filter(job=>!gone.has(job?.[0]))
  const old=plot.pipe
  delete plot.pipe
  if(!old)continue
  back??={bamboo:0,wood:0,stone:0}
  for(const k of ['bamboo','wood','stone']){const n=Math.max(0,Math.floor(Number(old[k])||0));s[k]=(s[k]||0)+n;back[k]+=n}
  // Stones go back as themselves; a record without them is made up with new ones.
  s.stones??=[];s.serial??=1
  s.stones.push(...(old.stones||[]))
  while(s.stones.length<s.stone)s.stones.push(s.serial++)
  if(plot===s?s.spotId:true)plot.tank=true
 }
 if(back&&back.bamboo+back.wood+back.stone)s.waterNews=back
 return back
}
const gone=new Set(['pipe','unpipe'])
// Finds owned in a run that ended, stocked or placed, go with the player to the next one.
// Finds carry over to the next camp after a game over, and also when the
// player starts again by choice (user's pick, Dec 30).
function heirlooms(old,byChoice=false){
 const catalog=finds?.catalog||{},keep={}
 if(!old||!old.end&&!byChoice)return keep
 for(const [k,n] of Object.entries(old.salvage||{}))if(catalog[k]&&n>0)keep[k]=(keep[k]||0)+Math.floor(n)
 // Finds placed at every spot count: the current one lives on old.layout and
 // its own entry in old.spots is empty, so nothing is counted twice.
 const layouts=[old.layout||[],...(old.spots||[]).map(p=>p?.layout||[])]
 for(const layout of layouts)for(const p of layout)if(catalog[p.type])keep[p.type]=(keep[p.type]||0)+1
 return keep
}
const inSeason=(s,k=season(s))=>field().harvests[s.map][k]
const seasonFor=(id,s={map:0})=>countries[s.map].periods.filter((_,k)=>inSeason(s,k).includes(+id)).join('・')||'別の地域'
const recipeVisible=(s,needs)=>Object.keys(needs).every(k=>s.food[k]||inSeason(s).includes(+k)||k<6&&sources(s).some(src=>k in src))
const field=()=>typeof Field!=='undefined'?Field:require('./field.js')
const patch=(s,id)=>field().patch(s.map,id,s.site,false,s)
const baitSpot=s=>field().patch(s.map,2,s.site,true)
const gatherBonus=s=>skills()?.bonus(s)||0
const baitYield=s=>(s.map!==2&&s.turn>0&&weather(s,s.turn-1).rain?5:3)+gatherBonus(s)
// Four weather periods per day. Wild plants regrow after four days.
const foodRegrowth=16
const mushroomLover=(s,id)=>Number(hobbies()?.of(s)==='shroom'&&hobbies().mushroom(id))
const yieldAt=(s,id)=>1+Number(gatherBonus(s)>=2)+mushroomLover(s,id)
// Material order 0 searches nearby; 1..3 explicitly travel to a map pin.
// Only a player can opt into the two heavier loads, one trip at a time.
function carry(s,op,i){
 if((op!=='wood'&&op!=='stone')||(i!==2&&i!==3))return null
 const rail=roads()?.level(s,op,i)===2
 if(i===3)return {extra:6,hp:rail?0:1,minutes:15,risk:0,rope:true}
 return {extra:4,hp:rail?3:5,minutes:10,risk:rail?6:12,rope:false}
}
function harvest(s,op,i=0,local=false){
 if(op==='sand')return {sand:5+gatherBonus(s)}
 const nearby=local||op==='drift'?{}:materials(s,op,i)
 const extra=k=>local||nearby[k]?1:near(s,k==='stone'?1:0)
 const plus=gatherBonus(s),axe=s.bag.includes(3)?3:0
 const load=local?0:carry(s,op,i)?.extra||0
 const wood=op==='drift'?4+plus:op==='wood'?5+extra('wood')+axe+plus+load:op==='mixed'?3+extra('wood')+axe+Math.ceil(plus/2):0
 const stone=op==='stone'?5+extra('stone')+plus+load:op==='mixed'?3+extra('stone')+Math.floor(plus/2):0
 const bamboo=op==='bamboo'?6+extra('bamboo')+axe+plus:0
 return {wood,stone,bamboo}
}
const far=(s,i)=>s.site?.dist[i]>450
function primaryFood(s,i){
 if(i===0)return 0
 return s.map===1?(season(s)===2?36:34):s.map===2?38:s.map===3?(season(s)<2?39:40):2
}
function sources(s){
 const a=[{0:1,1:1},{2:1,3:1},{4:3},{5:2}]
 if(s.map===1)a[1]=season(s)===2?{36:1,3:1}:{34:1,3:1}
 if(s.map===2){a[0]={0:1,37:1};a[1]={38:1};a[3][5]++}
 if(s.map===3)a[1]=season(s)<2?{39:1}:{40:1}
 // The main ingredient benefits from practice. Short trips already save time.
 for(const i of [0,1])a[i][primaryFood(s,i)]=yieldAt(s)
 a[3][5]+=near(s,5)
 if(3 in a[1])a[1][3]+=Number(hobbies()?.of(s)==='shroom')
 return a
}
const cost=(s,i)=>skills().wood(s,Math.max(1,builds[i][1]-(i===0&&s.bag.includes(2)?2:0)-(equipped(s,'work')?1:0)))
const roles={
 desk:['机','食事で満足度が上がりやすくなる。椅子と一緒なら効果は2倍。'],
 chair:['椅子','休憩時に体力と満足度をさらに回復する。'],
 kitchen:['キッチン','温かい料理の満腹度が増える。'],
 shelf:['棚','新しく採った魚や肉などの保存期限が延びる。'],
 bed:['寝台','睡眠時に体力と満足度をさらに回復する。'],
 rack:['物干し','基地で濡れた服や薪が早く乾く。'],
 heater:['暖炉','火を強めるための木材が2本から1本になる。'],
 work:['作業台','製材の時間を短縮。基地の設備に必要な木材を最大1本節約。'],
 wash:['洗面台','手洗いと起床時の満足度がさらに上がる。'],
 decor:['飾り','発見品を3点展示。休憩の満足度＋2。'],
 grill:['バーベキュー台','自然石と木で作る串焼きの台。火床の火や熾火を移して焼けます。']
}
// Use the same role for camp effects, context actions and the camper's idle routine.
const furnitureRoles={lodgeSettle:'chair',lodgeTable:'desk',lodgeHutch:'shelf',lakeChair:'chair',lakeBoat:'desk',lakeRack:'rack',astroChair:'chair',astroTable:'desk',astroBed:'bed',
 ironTable:'desk',ironGriddle:'grill',woodStove:'heater',timberSink:'wash',campDiner:'desk',spoolDesk:'desk',canvasSeat:'chair',canopyBench:'chair',slatCounter:'kitchen',jarShelf:'shelf',herbRail:'shelf',clothesLine:'rack',bootStand:'rack',sawBench:'work',gearBoard:'work',
 table:'desk',roundTable:'desk',lowTable:'desk',longTable:'desk',
 bench:'chair',stool:'chair',campChair:'chair',armchair:'chair',chest:'shelf',vineChair:'chair',vineShelf:'shelf',vineBed:'bed'}
const furnitureHeight={lodgeSettle:.46,lodgeTable:.78,lakeChair:.45,lakeBoat:.71,astroChair:.46,astroTable:.76,astroBed:.48,
 ironTable:.742,ironGriddle:.62,timberSink:.83,campDiner:.75,spoolDesk:.55,canvasSeat:.45,canopyBench:.45,slatCounter:.82,sawBench:.8,gearBoard:.84,
 table:.863,roundTable:.76,lowTable:.38,longTable:.8,
 bench:.4925,stool:.45,campChair:.45,armchair:.46,vineChair:.45,vineBed:.48}
const furnitureRole=p=>p.joinery?undefined:p.type==='custom'?p.role:furnitureRoles[p.type]
const equipped=(s,role)=>!!s.layout?.some(p=>furnitureRole(p)===role)
// Nominal effects per use. A real rest is still prorated if interrupted,
// and relief tapers near full satisfaction. No per-item state in saves.
const restStats={
 stump:[2,1],stool:[4,2],bench:[6,3],campChair:[8,4],armchair:[10,6],canvasSeat:[9,7],vineChair:[13,9],canopyBench:[11,11],
 lodgeSettle:[15,8],lakeChair:[10,12],astroChair:[9,15],
 bed:[8,5],vineBed:[14,9],astroBed:[18,14],hammock:[12,26],
 ...finds?.restStats
}
function restEffect(p){
 if(p?.joinery)return null
 const pair=p?.type==='custom'?({chair:[8,6],bed:[12,8]})[p.role]:restStats[p?.type]
 return pair?{hp:pair[0],relief:pair[1]}:null
}
const rating={
 desk:{table:3,roundTable:4,lowTable:2,longTable:5,campDiner:6,spoolDesk:2,ironTable:4,lodgeTable:7,lakeBoat:5,astroTable:6,custom:3},
 shelf:{chest:2,vineShelf:3,jarShelf:4,herbRail:3,lodgeHutch:5,custom:2},
 rack:{bootStand:18,clothesLine:30,lakeRack:38,custom:25},
 work:{sawBench:20,gearBoard:30,custom:20},
 wash:{timberSink:11,custom:8},kitchen:{slatCounter:1,custom:1}
}
function ratingOf(p,role=furnitureRole(p)){return rating[role]?.[p.type]||0}
function bestRating(s,role){
 let top=0
 for(const p of s.layout||[])if(furnitureRole(p)===role)top=Math.max(top,ratingOf(p,role))
 return top
}
function furnitureText(p){
 const stat=restEffect(p),role=furnitureRole(p),n=ratingOf(p)
 if(stat){
  const activity=p.type==='hammock'||p.type.startsWith('RF')||p.type==='massager'?'使用':p.type==='bed'||role==='bed'?'睡眠':'休憩'
  return activity+'　体力＋'+stat.hp+' ・ 満足度＋'+stat.relief
 }
 switch(role){
  case 'desk':return '食事の満足度＋'+n+' ・ 椅子と一緒なら＋'+n*2
  case 'shelf':return '生鮮食材の保存が'+n+'時間帯ぶん延びる'
  case 'rack':return '基地で濡れ−'+n+' ・ 薪の湿り−'+Math.round(n*.6)
  case 'work':return '製材時間−'+n+'% ・ 設備の木材−1'
  case 'wash':return '手洗いの満足度＋8 ・ 起床時＋'+n
  case 'kitchen':return '温かい料理の満腹度＋'+n
  case 'decor':return '発見品を3点展示 ・ 休憩の満足度＋2'
  case 'heater':return '火起こしの薪−1'
  case 'grill':return '焚き火から火を移して串焼きができる'
 }
 return ({light:'睡眠時の満足度＋11',ironLantern:'睡眠時の満足度＋11 ・ 劣化なし',plant:'休憩の満足度＋3',bucket:'雨水や雪を集める',fireStove:'雨や強風でも火を使える'})[p.type]||''
}
// Each theme has three different types. Two neighbours or a connected
// chain of three on the same level. Multiple copies never multiply a bonus.
const setRules={
 lodge:{op:'eat',label:'食事の満足度',values:[0,0,3,8]},
 lake:{op:'rest',label:'休憩の体力',values:[0,0,3,8]},
 astro:{op:'sleep',label:'睡眠の満足度',values:[0,0,4,10]}
}
function furnitureSet(s,key,plan=s.layout||[]){
 const L=layouts(),[name,...types]=L.themes[key],rule=setRules[key]
 const list=plan.filter(p=>!p.joinery&&types.includes(p.type)),byType=types.map(type=>list.filter(p=>p.type===type))
 const gap=(a,b)=>{
  const [w,d]=L.dimensions(a),[u,v]=L.dimensions(b)
  return Math.hypot(Math.max(0,Math.abs(a.x-b.x)-(w+u)/2),Math.max(0,Math.abs(a.z-b.z)-(d+v)/2))<=2.001&&
   (!s.site||Math.abs(L.support(s.site,plan,a)-L.support(s.site,plan,b))<=.5)
 }
 let count=list.length?1:0
 for(const p of list){
  count=Math.max(count,1+byType.filter(group=>group.some(q=>p.type!==q.type&&gap(p,q))).length)
  if(count===3)break
 }
 return {...rule,name,types,count,value:rule.values[count]}
}
function mealBonus(s){
 const n=bestRating(s,'desk')
 return n*(equipped(s,'chair')?2:1)+furnitureSet(s,'lodge').value
}
const trail=()=>typeof Trail!=='undefined'?Trail:require('./route.js')
// Resolve both the animation and the simulation against reachable furniture.
// Target is the same layout index that is stored with a reserved action.
function restPlace(s,op,target,start,extra=[]){
 const L=layouts(),R=trail(),layout=L.initial(s)
 const selected=Number.isInteger(target)?layout[target]:op==='moment'?moments().dreamSeat(s,4,layout):null
 start??=R.idle(s)
 if(op==='sleep')return R.bedtime(s,start,extra,selected)
 const rain=!!skills()?.raining(s)
 if(op==='rest'&&selected&&furnitureRole(selected)==='bed'&&(!rain||(typeof WoodCare!=='undefined'?WoodCare:require('./wood-care.js')).covered(s,selected))){
  const approach=R.approach(s,start,selected)
  if(approach)return {...approach,seat:selected,seatHeight:furnitureHeight[selected.type]||.45}
 }
 return R.chair(s,start,layout,selected,rain,true)
}
function restBenefit(s,op,target){
 if(!s.layout?.some(p=>restEffect(p)&&!['hammock','RFhammock','RFcanopy'].includes(p.type)))return {}
 const place=restPlace(s,op,target),p=place?.seat||place?.bed,stat=restEffect(p)
 return stat?{...stat,piece:p}:{}
}
const setNote=t=>t.value?' ・ '+t.name+' '+t.count+'/3 '+t.label+'＋'+t.value:''
const fireShelter=45
// Rain puts out a fire in the open (user's ask, Dec 31): on a rainy day it
// burns only under something. Snow and blizzards keep the old rule.
const rainy=w=>w.rain>0&&!w.blizzard&&!w.name.endsWith('雪')
const layouts=()=>typeof Layout!=='undefined'?Layout:require('./layout.js')
// The covered fire stove (Dec 31) keeps rain and wind off its own fire.
const stoveUp=s=>!!s.layout?.some(p=>p.type==='fireStove')
// A tarp or a high floor standing over the fire itself, a cave, or the covered
// stove. What shelters the rest of the camp makes no difference here.
function fireCovered(s){
 if(s.site?.cave||stoveUp(s))return true
 if(!s.layout?.some(p=>p.type==='roof'||p.type==='tarp')&&!s.pieces?.some(b=>b.k==='floor'))return false
 // Before the first fire is laid, judge the place where it will be.
 const parts=layouts().initial(s.bare&&!s.pit?{...s,pit:[1,2]}:s),fire=parts.find(p=>p.type==='fire')
 return !!fire&&layouts().sheltered(parts,fire,s.pieces)
}
// Time slots until rain reaches an open fire: 0 now, -1 not within reach.
function rainOnFire(s,ahead=4){
 for(let k=0;k<=ahead;k++)if(rainy(weather(s,s.turn+k)))return fireCovered(s)?-1:k
 return -1
}
const wetFire='雨で火が使えない'
function hazard(s,t=s.turn){
 const w=weather(s,t),prev=weather(s,Math.max(0,t-1))
 // A blizzard keeps the camper in, but the camp fire can still be lit and
 // kept for cooking and warmth, and snow does not swell the river.
 const storm=x=>x.w===4&&!x.blizzard
 const river=s.map!==1&&(storm(w)||storm(prev)||w.rain&&prev.rain&&!w.blizzard&&!prev.blizzard)
 const wetBank=river&&!s.site?.pond&&s.site?.d<62
 const gale=w.w===3||storm(w)
 const soaked=rainy(w)&&!fireCovered(s),blown=gale&&!stoveUp(s)&&protect(s)[1]<fireShelter
 return {river:!!river,wetBank:!!wetBank,gale,soaked,fireBlocked:soaked||blown,fireWord:soaked?wetFire:blown?'強風で火気休止':''}
}
// Editing the walls or packing the tent can expose an already burning fire.
function checkWind(s){
 if(!(s.heat||s.embers))return
 const {fireBlocked,soaked}=hazard(s)
 if(!fireBlocked)return
 s.heat=false;s.embers=0;s.putOut=true
 say(s,soaked?'火の上に屋根がなく、雨で火が消えた。':'風よけが足りなくなり、強風で火が消えた。')
}
function hearth(s){
 const damp=s.damp||0,c=climate(s),wind=c.wind>7?1:0,wet=damp>=55?1:0
 const cost=(equipped(s,'heater')?1:2)+wet+wind-(s.embers?1:0)
 const reason=s.heat?'燃焼中':hazard(s).fireWord||(c.rain>65&&!blizzard(s)&&!fireCovered(s)?'雨が強い':'')||(s.bare&&!s.pit&&s.stone<2?'自然石不足':s.wood<Math.max(1,cost)?'木材不足':'')
 return {damp,wet,wind,cost:Math.max(1,cost),reason}
}
function fireReason(s){return s.bare&&!s.pit?'火床が必要':hazard(s).fireWord||(!s.heat?'着火が必要':'')}
function boilReason(s){
 return !s.raw?'未処理の水が必要':s.water>=tankCapacity?'飲み水が満杯':fireReason(s)
}
// Scraps can disappear overnight or go into the worm bin. The dishes stay
// until washed. Older saves only tracked scraps, so recover their count
// before the first action that changes it, never during a menu preview.
function dirty(s){
 return s.dishes?.length?s.dishes.reduce((n,d)=>n+(d.count||1),0):s.scraps||0
}
function keepDishes(s,n){
 if(!n||s.dishes?.length)return
 const last=s.meals?.at(-1)??0
 s.dishes=[{id:typeof last==='number'?last:-1,count:n}]
}
function leaveDish(s,id,at=calendar().minutes(s)){
 keepDishes(s,s.scraps)
 s.dishes??=[]
 const dish={id,at}
 s.dishes.push(dish)
 // Keep recent locations distinct and stack the oldest plates together.
 if(s.dishes.length>12){
  const oldest=s.dishes.shift(),stack=s.dishes[0]
  stack.count=(stack.count||1)+(oldest.count||1)
  stack.at=Math.min(oldest.at??at,stack.at??at)
 }
 s.scraps=(s.scraps||0)+1
 return dish
}
// Absolute game minutes keep the same age over pauses, travel and reloads.
const flyDelay=60,foodDelay=24*60
const flyStart=item=>Number.isFinite(item.cookedAt)?item.cookedAt+foodDelay:Number.isFinite(item.at)?item.at+flyDelay:Infinity
// Keep a separate clock on every plate. Cold suppresses the swarm over
// washing-up, without resetting its age or extending the life of leftovers.
const flyWarmth=(s,t=s.turn)=>Math.max(0,Math.min(1.8,(weather(s,t).temp-5)/12))
function plateFlies(s,item,warmth){
 if(!item)return 0
 const elapsed=calendar().minutes(s)-flyStart(item)
 if(elapsed<0)return 0
 warmth??=flyWarmth(s)
 if(!warmth&&!Number.isFinite(item.cookedAt))return 0
 return Math.min(6,1+(item.count||1)+Math.floor(elapsed*warmth/60))
}
function flies(s){
 const plates=prepared(s),dishes=s.dishes||[]
 if(!plates.length&&!dishes.length)return 0
 const warmth=flyWarmth(s)
 const count=(n,p)=>n+plateFlies(s,p,warmth)
 return plates.reduce(count,dishes.reduce(count,0))
}
const stale=s=>prepared(s).filter(p=>calendar().minutes(s)>=flyStart(p))
function careCost(s,from,n,turn=s.turn){
 let onset=Infinity
 // A long action can have moved the clock to the next weather period
 // before the final minutes of the previous one are charged.
 if(s.dishes?.length&&flyWarmth(s,turn))
  for(const item of s.dishes)onset=Math.min(onset,flyStart(item))
 for(const item of prepared(s))onset=Math.min(onset,flyStart(item))
 const active=Math.max(0,from+n-Math.max(from,onset))
 // After two hours of buzzing the larger swarm is twice as irritating.
 // Multiple piles share one rate, including partial minutes across saves.
 const heavy=Math.max(0,from+n-Math.max(from,onset+120))
 const buzz=(s.buzzMinutes||0)+active+heavy
 const base=(s.hygieneMinutes||0)+n,extra=(s.flyMinutes||0)+active
 const loss=Math.floor(base/120)+Math.floor(extra/120),stress=Math.floor(buzz/20)
 // Furniture used every day that is due for care wears on both as well (neglect.js).
 const worn=neglect()?.wear(s,n,clamp(hygiene(s)-loss),100-clamp(s.stress+stress))||{left:s.dustMinutes||0,clean:0,mood:0}
 return {base,extra,buzz,dust:worn.left,loss:loss+worn.clean,stress:stress+worn.mood}
}
function elapseCare(s,from,n,turn=s.turn){
 if(!(n>0))return
 // Old saves without timestamps get a full grace period, once.
 keepDishes(s,s.scraps)
 for(const item of s.dishes||[])if(!Number.isFinite(item.at))item.at=from
 for(const item of prepared(s))if(!Number.isFinite(item.cookedAt))item.cookedAt=from
 const {base,extra,buzz,dust,loss,stress}=careCost(s,from,n,turn)
 s.hygieneMinutes=base%120
 if(extra)s.flyMinutes=extra%120
 if(buzz)s.buzzMinutes=buzz%20
 if(dust)s.dustMinutes=dust
 else delete s.dustMinutes
 if(loss)s.hygiene=clamp(hygiene(s)-loss)
 if(stress)s.stress=clamp(s.stress+stress)
}
function tidyReason(s,i=0){
 return !(i===1?stale(s).length:dirty(s))?'洗う食器がありません':s.water>=1?'':'食器洗いに飲み水が1L必要です'
}
const hygiene=s=>Number.isFinite(s.hygiene)?clamp(s.hygiene):100
// Laundry by hand at the tank (Dec 30, provisional): 生活用水2L, once a day,
// in daylight. It eases damp clothes by 15 (the washer eases 30) and freshens
// a little. The washing is then hung on the rope line, or on the shelter roof.
function launderReason(s){
 if(s.turn%4===3)return '夜は洗濯できません'
 if(s.laundryDay===calendarDay(s))return '今日はもう洗濯しました'
 return (s.raw||0)>=2?'':'生活用水2Lが必要です'
}
const dryingSpot=s=>(s.layout||[]).some(p=>!p.joinery&&p.type==='clothesLine')?'rack':'roof'
function hang(s){s.drying={from:s.turn,spot:s.spotId||0,where:dryingSpot(s)}}
// Washing on the line until dry: one daytime period in sunshine, two when
// cloudy. Rain or snow brings it in at once, with no cost to the player.
// Worked out from the weather for any time, so saves, reloads, fast play
// and time away all agree.
function drying(s,t=s.turn){
 const d=s.drying
 if(!d||t<d.from)return null
 const need=weather(s,d.from).w===0?1:2
 let dried=0
 for(let k=d.from;k<=t;k++){
  if(weather(s,k).rain>0)return null
  if(k===t)break
  if(k%4!==3&&++dried>=need)return null
 }
 return d
}
function washReason(s){
 return hygiene(s)>=100?'手はきれいです':s.water>=1?'':'手洗いに飲み水が1L必要です'
}
function batheReason(s,i){
 if(i!==0&&i!==1||!Number.isFinite(waterDist(s,i)))return '水浴びできる場所がありません'
 if(s.turn%4===3)return '夜間は水浴びできません'
 if(skills()?.raining(s))return '雨の間は水浴びできません'
 if(i===0&&hazard(s).river)return '川が増水中です'
 if(needsBoat(s,'bathe',i))return '対岸へは木のボートが必要です'
 return hygiene(s)>=100?'すでに清潔です':''
}
// Positive costs remove hygiene. Gains are capped when applied, including
// for saves from before hygiene was introduced.
function hygieneCost(s,op,i){
 if(op==='idle')return 0
 if(op==='grade'||op==='stairs')return 12
 if(op==='mow')return 7
 if(op==='quick'&&shortJobs[i])return Math.ceil(hygieneCost(s,...shortJobs[i])/2)
 if(op==='wash')return -30
 if(op==='bathe')return -70
 if(op==='spa')return [1,3,4].includes(i)?hygiene(s)-100:i===0?3:i===2?0:1
 if(op==='chop'||op==='process'&&processes[i]?.key==='lumber')return 7
 if(op==='layout'||op==='road'||op==='care')return 8
 if(op==='pan'||op==='roadside')return 7
 if(op==='mine'||op==='worms'||op==='farm'&&i==='till'||op==='get'&&i===3)return 11
 if(['wood','mixed','stone','build','bamboo','drift','sand','forage'].includes(op)||op==='get'&&i===2)return 8
 if(['farm','get','relocate','process','kindle','ladder','gear'].includes(op))return 5
 if(['heat','cook','savor','cellar','pack','bbq','fetch'].includes(op)||op==='device'&&String(i).includes(':'))return 4
 if(['tidy','boil','detour','charge'].includes(op))return 2
 return 1
}
function checkCold(s,out=false){
 if(s.end||s.unwell||climate(s,out).cold<100)return false
 s.hasCold=s.unwell=true
 if(s.log?.length)s.log[0]+=' ・ 風邪をひいた'
 return true
}
const recovers=(s,op)=>op==='med'||(op==='rest'||op==='sleep')&&hygiene(s)>=50
function hygieneAfter(s,op,i,elapsed=false){
 const before=hygiene(s),recover=s.unwell&&recovers(s,op)
 s.hygiene=clamp(before-hygieneCost(s,op,i))
 // Only real time slots count towards illness. Several camp chores in the
 // same period cannot cause an instant illness or multiply its penalties.
 // Illness (user's ask, Dec 30: more often; provisional): clean 30 or below
 // for three time slots (was 20), or soaked (wet 60+) for three time slots.
 s.dirtyTurns=s.hygiene>30?0:Math.min(3,(s.dirtyTurns||0)+Number(elapsed))
 s.soakedTurns=!s.soaking?0:Math.min(3,(s.soakedTurns||0)+Number(elapsed))
 let note=''
 if(recover){
  s.unwell=false;delete s.hasCold;s.dirtyTurns=0;s.soakedTurns=0
  note='体調が戻った'
 }else if(!s.unwell&&s.soakedTurns>=3){
  s.unwell=true;s.soakedTurns=0
  note='濡れたまま過ごして体調不良。焚き火で乾かし、清潔度50以上で休もう'
 }else if(!s.unwell&&s.dirtyTurns>=3){
  s.unwell=true
  note='体調不良。清潔度を50以上に戻して休もう'
 }else if(s.hygiene<=30&&before>30)note='清潔度が低下。手洗いか水浴びをしよう'
 else if(s.hygiene>before)note='清潔＋'+(s.hygiene-before)+(s.unwell&&s.hygiene>=50?' ・ 休んで体調を戻そう':'')
 if(note&&s.log?.length)s.log[0]+=' ・ '+note
}
function prepare(s,i,packed,source='hearth'){
 const [,needs,amount,relief,hot]=(packed?rations:recipes)[i]
 const liquid=!packed&&([3,5,6,10,13,17,18,23,24,25,29,33,34,38,39,40,42,46,48].includes(i)||i>=49&&/スープ|ジュース|汁|ポタージュ|煮込み|シチュー|蒸し煮|ブイヤベース/.test(recipes[i][0]))?1:0
 const missing=Object.keys(needs).filter(k=>(s.food[k]||0)<needs[k])
 const repeats=frequency(s,packed?-1-i:i)
 const seasoned=!!(!packed&&hot&&!repeats&&s.bag.includes(13))
 const required=packed?1:recipeLevel(i)
 const table=packed?0:mealBonus(s)
 const stress=mealStress(s,repeats,relief+(seasoned?3:0),table,!packed)
 const gain=amount+(!packed&&hot?bestRating(s,'kitchen'):0)
 const fire=hot&&source!=='electric'?fireReason(s):''
 const space=kitchen().needsSpace(i,packed)
 const surface=space&&!equipped(s,'desk')&&!equipped(s,'kitchen')?'調理台が必要':''
 const err=required>(skills()?.level(s,6)||1)?'料理 Lv.'+required:missing.length?'食材不足':liquid>s.water?'飲み水不足':fire||surface
 return {required,liquid,fuel:0,hot:!!hot,missing,stress,err,gain,seasoned,space}
}
const dish=(s,i,source)=>prepare(s,i,false,source)
// Slow preparation is optional. The same ingredients fill the same
// amount. Worth taking time over, but repeating a dish still gets old.
function savor(s,i){
 const d=dish(s,i),liquid=d.liquid+1,fuel=Number(d.hot)
 const err=d.err||(s.water<liquid?'飲み水不足':s.wood<fuel?'薪不足':'')
 return {...d,liquid,fuel,err,stress:d.stress>0?d.stress:d.stress-8}
}
const ration=(s,i)=>prepare(s,i,true)
const frequency=(s,i)=>s.meals.slice(-3).filter(id=>id===i).length
// Keep the cooked portions at this camp. Seasoning, quality and serving
// size are fixed in the kitchen. Variety and seating matter at mealtime.
const prepared=s=>Array.isArray(s.prepared)?s.prepared.filter(p=>Number.isInteger(p?.id)&&recipes[p.id]):[]
function eating(s,i){
 const stock=prepared(s),plates=[],order=mealOrder(i)
 for(const p of stock){
  if(i===-1){
   if(plates.some(q=>(q.key??q.id)===(p.key??p.id)))continue
   plates.push(p)
   if(plates.length===3)break
  }else if(mealOrder(mealChoice(p))===order){plates.push(p);break}
 }
 // Older orders used the model ID. Only fall back when no regular plate matches.
 if(!plates.length&&order!==i){
  const legacy=stock.find(p=>p.id===i)
  if(legacy)plates.push(legacy)
 }
 if(!plates.length)return {plates,gain:0,stress:0,err:'先に料理を作ろう'}
 const table=mealBonus(s)
 let total=0,biggest=0,mood=0
 for(const p of plates){
  const repeats=frequency(s,p.key??p.id)
  const relief=(p.relief??recipes[p.id][3])+(p.seasoned?3:0)+(p.slow?8:0)
  mood+=p.burnt?8+13*repeats:mealStress(s,repeats,relief,table)
  const size=p.gain??recipes[p.id][2]
  total+=size;biggest=Math.max(biggest,size)
 }
 const gain=Math.min(38,biggest+Math.round((total-biggest)*.35))
 const stress=Math.round(mood/plates.length)-2*(plates.length-1)
 const hydration=plates.some(p=>p.key==='iceShaver')?26:0
 return {plates,gain,stress,hydration,err:s.ate?'食事済み':''}
}
function eatingName(s,i){
 const {plates}=eating(s,i)
 const key=plates[0]?.key??mealSource(i)
 return i===-1?'盛り合わせ':typeof key==='string'||recipes[key]?mealName(key):'食事'
}
function mealChoices(s){
 const ids=[...new Set(prepared(s).map(mealChoice))]
 if(eating(s,-1).plates.length>1)ids.unshift(-1)
 return ids
}
// A skilled cook softens fatigue, but repeating a dish still costs morale.
// 満足度 is shown as 100 − stress. The save keeps the old stress number.
// Relief works fully while it is low, but the higher it already is, the less
// each comfort adds, and it slips a little every time slot (user's ask, Dec 31:
// it stayed near the top all the time; provisional numbers). The slip stops at
// 40, so neglect alone never brings the harm that starts below 50.
const eases=[[40,1],[20,.5],[0,.2]]
function settle(stress,change){
 if(change>=0)return clamp(stress+change)
 let left=-change,x=stress
 for(const [floor,rate] of eases){
  if(x<=floor)continue
  const step=Math.min(x-floor,left*rate)
  x-=step;left-=step/rate
  if(left<=1e-9)break
 }
 return clamp(Math.min(Math.round(x),Math.max(0,stress-1)))
}
// The same way of resting wears thin within a day: half as good the second
// time, a third the third. Another pastime, a meal or a bath works as usual.
const restsToday=s=>s.rests?.day===Math.floor(s.turn/4)?s.rests.n:0
// How much of a quiet activity is actually spent. The player can get up early:
// minutes and recovery shrink together (relax.js).
let part=1
function partial(f,fn){part=Math.max(0,Math.min(1,f));try{return fn()}finally{part=1}}
const weary=stress=>Math.max(0,Math.round((60-stress)/8))
function mealStress(s,repeats,relief,table=0,atCamp=true){
 const bonus=table+(skills()?.effect(s,6)||0)+(atCamp?comfort(s).bonus:0)
 return repeats?Math.max(1,repeats*13-bonus):-relief-bonus
}
function snack(s){
 if(s.full>rationThreshold||!portions(s))return null
 // Prefer a different meal from the past three, then the oldest available portion.
 const repeats=i=>frequency(s,-1-i)
 const index=s.portable.reduce((best,i,k)=>{
  if(s.holdPreserves&&preserved(i))return best
  return best<0||repeats(i)<repeats(s.portable[best])?k:best
 },-1)
 if(index<0)return null
 const [i]=s.portable.splice(index,1),n=repeats(i)
 const gain=rations[i][2],stress=mealStress(s,n,rations[i][3],0,false)
 s.full=clamp(s.full+gain)
 s.stress=settle(s.stress,stress)
 s.meals.push(-1-i)
 return {i,gain,stress}
}
function snackNote(bite){
 return bite?'・携行食「'+rations[bite.i][0]+'」を食べた（満腹＋'+bite.gain+(bite.stress>0?'、食べ飽き！満足度−'+bite.stress:'')+'）':''
}
// Gems from cave walls and gold from the river (provisional odds).
// Gem values started at half the first draft (the user's pick, Dec 30).
// Value of the first piece of each kind; more of a kind add less (comfort.js).
// Retuned Dec 30 so a varied camp, not daily digging, clears the years.
const gems={ruby:['ルビー',24],amethyst:['アメジスト',10],crystal:['水晶',4],goldFigure:['金の置物',20],gold:['砂金',2]}
function caveSpot(s){
 if(!s.site)return null
 if(s.site.cave)return {x:s.site.x,z:s.site.z,distance:0}
 let best=null
 for(const p of field().landmarks(s.map))if(p.kind==='cave'){
  const d=Math.round(Math.hypot(p.x-s.site.x,p.z-s.site.z))
  if(!best||d<best.distance)best={x:p.x,z:p.z,distance:d}
 }
 return best
}
const panWater=s=>s.map===1?1:0
// One rock per cave holds one gem at a time (user's ask, Dec 31). Every visit
// uncovers a little more and the eighth frees it (user's pick, Dec 31; it was
// five for a few minutes, and a 20% draw before that). A gem keeps the number
// of visits it began with. Which gem it is depends only on the camp, the cave
// and how many came before, never on when the player digs.
const veinDigs=8,firstDigs=5
function vein(s){
 const at=caveSpot(s);if(!at)return null
 const key=Math.round(at.x)+','+Math.round(at.z),{n=0,m=0,k,need=n?firstDigs:veinDigs}=s.veins?.[key]||{}
 let h=Math.imul((s.eventSeed||0)^0x76656969,0x9e3779b1)^Math.imul(Math.round(at.x)*1009+Math.round(at.z),0x85ebca6b)^Math.imul(m+1,0xc2b2ae35)
 h=Math.imul(h^(h>>>16),0x7feb352d);h=Math.imul(h^(h>>>15),0x846ca68b);const r=((h^(h>>>16))>>>0)/4294967296
 return {key,n,m,need,k:k||(r<.05?'ruby':r<.25?'amethyst':'crystal')}
}
function luck(s,salt){
 let n=Math.imul((s.eventSeed||0)^salt,0x9e3779b1)^Math.imul(s.turn+1,0x85ebca6b)^Math.imul((s.clockMinutes||0)+1,0xc2b2ae35)
 n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b)
 return ((n^(n>>>16))>>>0)/4294967296
}
function waterDist(s,i){return i===0&&s.map===1?Infinity:s.site?.water?.[i]??(i?260:75)}
// The old road beside this camp: today's place to look and why not now.
function roadside(s){
 const road=oldRoad(),spot=s?.site&&road?.spot(s)
 return spot?{...spot,reason:road.reason(s)}:null
}
function say(s,msg,bite=null,find=null){s.lastFind=find;s.lastSnack=bite;s.log.unshift(msg);s.log.length=Math.min(s.log.length,60)}
// The planner, animation and inventory resolve the same resource from the
// pre-action state. Index 1 explicitly requests the marked regional site.
const localCache=new WeakMap()
// Gather from the nearest tree, rock or bamboo first and widen outward to the
// edge of the drawn land around camp before the regional forest (Dec 31).
const nearReach=39
function materials(s,op,i){
 if(!s.site||i===1||carry(s,op,i)||!['wood','stone','bamboo','mixed'].includes(op))return {}
 const signature=JSON.stringify([s.map,s.site,s.turn,s.picked,s.roads,s.pieces,s.dug,s.layout,s.built,s.pit,s.ladder,s.crops])
 let cached=localCache.get(s)
 if(cached?.signature!==signature){
  const grid=typeof Resources!=='undefined'?Resources:typeof require==='function'?require('./resources.js'):null
  if(!grid)return {}
  const route=typeof Trail!=='undefined'?Trail:require('./route.js')
  const nodes=grid.nearby(s,nearReach)
  cached={signature,nodes,sources:route.closest(s,nodes)}
  localCache.set(s,cached)
 }
 const {sources}=cached
 if(op!=='mixed'||!sources.wood||!sources.stone)return sources
 if(cached.mixed)return cached.mixed
 // Stop at the nearest resource first. Look for the other material from
 // the camper's actual working position, not the centre of camp.
 const [first,second]=sources.stone.meters<sources.wood.meters?['stone','wood']:['wood','stone']
 const [x,z]=sources[first].stand
 const route=typeof Trail!=='undefined'?Trail:require('./route.js')
 const next=route.closest(s,cached.nodes.filter(n=>n.key!==sources[first].key),[x-s.site.x,z-s.site.z],second)[second]
 cached.mixed=next?{...sources,[second]:{...next,after:first}}:sources
 return cached.mixed
}
const materialKinds=op=>op==='mixed'?['wood','stone']:[op]
function distanceLabel(s,op,i){
 if(op==='sand')return ''
 if(op==='bathe'&&Number.isFinite(waterDist(s,i)))return Math.round(waterDist(s,i))+'m'
 if(!s.site||!['wood','stone','bamboo','mixed'].includes(op))return ''
 const nearby=materials(s,op,i)
 return materialKinds(op).map(k=>(nearby[k]?.distance??s.site.dist[k==='stone'?1:0])+'m').join(' / ')
}
// Fishing follows the home bank. The selected inland spots may be on either side.
function needsBoat(s,op,i){
 if(!s?.site||s.map===1||s.bag.includes(9))return false
 const west=s.site.west??(s.site.pond||s.site.side<0)
 if(op==='forage')return !!patch(s,i)&&patch(s,i).west!==west
 if(op==='fetch'||op==='bathe')return i===1&&!west
 const across=k=>s.site.picks?.[k]?field().crosses(s.map,s.site,k):west
 if(['wood','mixed','bamboo','stone'].includes(op)){
  if(!west&&!s.site.picks)return false
  const sources=materials(s,op,i)
  return materialKinds(op).some(k=>!sources[k]&&across(k==='stone'?1:0))
 }
 return op==='get'&&i!==2&&across(i+2)
}
// Queued preview, reload and playback share one roll for each trip.
const incidentNames={deer:'ニホンカモシカが顔を出した',rabbit:'ニホンノウサギが跳ねていった',camper:'キャンパーとごあいさつ',trip:'つまずいた！',fall:'転んで膝をすりむいた'}
function incidentName(s,event){
 return [{},{deer:'森の奥にヒクイドリ',rabbit:'スナイロワラビーが跳ねていった'},{deer:'トナカイが通りかかった',rabbit:'ユキウサギが雪を蹴った'},{deer:'ブラジルバクが姿を見せた',rabbit:'アグーチが駆けていった'}][s.map][event]||incidentNames[event]
}
function incident(s,op,i){
 if(!s.site||s.turn-(s.lastIncident??-10)<2)return ''
 let n=(s.eventSeed??(s.site.x*167+s.site.z*503))^Math.imul(s.turn+1,0x9e3779b9)
 n=Math.imul(n^(n>>>16),0x7feb352d)
 n=Math.imul(n^(n>>>15),0x846ca68b)
 const roll=((n^(n>>>16))>>>0)/4294967296
 // Keep the local species mix, camper encounters and accident odds intact.
 if(roll<.125){
  const wildlife=roll*5
  if(wildlife<(s.map===3?(s.turn%4===3?.019:.092):.065))return 'rabbit'
  if(wildlife<.125)return s.map===1&&s.turn%4===3?'rabbit':'deer'
  return ''
 }
 if(roll<.18)return 'camper'
 const wet=weather(s).rain>0||s.wet>=60,careful=roads()?.level(s,op,i)===2&&!materials(s,op,i)[op]
 const risk=(wet?.13:.075)*(careful?.4:1)
 if(roll>=.18+risk)return ''
 return roll<.18+risk*.26&&s.hp>10&&!(s.bruisedUntil>s.turn)?'fall':'trip'
}
function storeForage(s,id,n,turn){
 s.food[id]=(s.food[id]||0)+n
 if(id<7||[13,14,17,36,41].includes(id))return
 const life=id>=34?[5,3,8,3][s.map]:[10,11,16].includes(id)?5:8
 const q=s.fresh[id]??=[]
 for(let j=0;j<n;j++)q.push(turn+life+bestRating(s,'shelf'))
 q.sort((a,b)=>a-b)
}
// The main trip is already paid for. Add the picking and round-trip walk
// only when the camper reaches the plant, once per patch.
function pickAlong(s,id,key,plot=s,fruitIndex,path){
 if(!s||s.end||!Number.isInteger(id)||!key||typeof key!=='string'||!plot||plot.picked?.[key]>s.turn)return false
 if(!(id===0||id===2||id>=7&&id<=18||id>=27&&id<=41))return false
 const n=yieldAt(s,id)
 plot.picked??={}
 plot.picked[key]=s.turn+foodRegrowth
 storeForage(s,id,n,s.turn)
 s.log.unshift('寄り道 ・ '+(id===0?recordFruit(s,fruitIndex,n):'')+foods[id]+'＋'+n+skills().practice(s))
 s.log.length=Math.min(s.log.length,60)
 scores()?.record(s,s.turn,'detour',id)
 hygieneAfter(s,'detour',0)
 calendar().advance(s,timing(s,'detour',0,true,path).minutes)
 return true
}
// Base costs are in HP, stress and time periods. Walking distance, home
// furnishings, meals, weather and the camper's condition modify the result.
// Materials are packed with the camper. Only explicit player orders can
// convert them. Each run makes one finished component, even at high DIY skill.
// Four short sessions make one fine cloth. Reserve the warp only once.
// Turn / 4 is the camp day, independent of season, device time and speed.
const clothDays=4
function weaving(s){
 const day=Math.floor(s.turn/4),w=s.weaving,done=Number.isInteger(w?.done)&&w.done>0&&w.done<clothDays?w.done:0
 return {day,done,days:clothDays,locked:w?.day===day,amount:done?0:2,stage:['縦糸を張る','横糸を通す','模様を編む','端をかがる'][done]}
}
function weaveReport(s){
 const {done,days}=weaving(s)
 return done+1===days?'手織り布が完成':'今日の手織り '+(done+1)+' / '+days
}
const processes=[
 {key:'plantRope',name:'植物のロープ',source:'vine',amount:3,minutes:20,uses:'3本でハンモック'},
 {key:'weave',name:'編み地',source:'vine',amount:1,minutes:15,uses:'1枚で吊り棚、2枚でチェアか寝台'},
 {key:'staves',name:'桶板',source:'wood',amount:6,minutes:35,uses:'2組で五右衛門風呂か水風呂'},
 ...[1,4,12].map((n,k)=>({key:'lumber',name:'板材の製材　'+n+'束',source:'wood',amount:n,yield:n,minutes:[15,55,150][k],uses:'家具・床・壁・コテージの材料'})),
 {key:'cloth',name:'手織り布',source:'weave',amount:2,minutes:50,uses:'1日1回、4日分で1枚'}
]
function processError(s,i){
 const recipe=Number.isInteger(i)&&processes[i]
 if(!recipe)return '製法を選んでください'
 if(skills()?.raining(s)&&!(typeof Trail!=='undefined'?Trail:require('./route.js')).refuge(s))return '屋根が必要'
 if(recipe.key==='cloth'){
  const w=weaving(s)
  if(w.locked)return '今日は作業済み'
  const need=w.amount-(s.weave||0)
  return need>0?'編み地 あと'+need:''
 }
 const left=recipe.amount-(s[recipe.source]||0)
 return left>0?(recipe.source==='wood'?'木材':'蔦')+' あと'+left:''
}
const work={
 mow:[9,-2,1],
 mine:[9,11,1],pan:[4,5,1],roadside:[2,2,1],
 wood:[5,9,1],stone:[4,8,1],mixed:[6,10,1],bamboo:[4,7,1],drift:[2,5,1],sand:[4,6,1],
 forage:[2,4,1],worms:[2,3,1],get:[2,6,1],hunt:[6,11,1],build:[7,7,1],
 fetch:[2,4,1],bathe:[1,-8,1],relocate:[0,3,1],farm:[5,5,1],
 idle:[0,0,1],study:[0,-4,1],rest:[-16,-26,1],sleep:[-8,5,1]
}
// Baths share one cycle per period. A single order and three individual
// orders apply exactly the same costs, including the final cool-down bonus.
const spaNames=['サウナで温まる','水風呂に入る','外気浴を楽しむ','サウナ → 水風呂 → 外気浴','五右衛門風呂に入る','ハンモックでくつろぐ']
const spaOptions=s=>{
 const has=k=>s.layout?.some(p=>!p.joinery&&p.type===k)
 // The full round needs only the sauna: without a cold bath it is sauna then
 // resting outside (Dec 30), so the sauna can always end in ととのう.
 return [has('sauna'),has('coldBath'),has('sauna')||has('coldBath'),has('sauna'),has('goemon'),has('hammock')]
}
// Count screened sides, not wall pieces. A long distant fence or a
// doubled wall on one side isn't a private bathing enclosure.
function privateBath(s){
 const tub=s.layout?.find(p=>p.type==='goemon')
 if(!tub)return false
 const sides=new Set()
 for(const wall of s.layout){
  if(wall.type!=='wall')continue
  const dx=wall.x-tub.x,dz=wall.z-tub.z,alongX=!(wall.r%2)
  const side=alongX?dz:dx,offset=alongX?dx:dz
  if(Math.abs(offset)<=1.45&&Math.abs(side)>=1.25&&Math.abs(side)<=2.75)
   sides.add((alongX?'z':'x')+Math.sign(side))
 }
 return sides.size>=2
}
function spaPlan(s,i){
 const prior=s.spa?.turn===s.turn?s.spa.mask:0
 // Without a cold bath the round is sauna → 外気浴: it still ends in ととのう,
 // but recovers only as much as resting outside does now (provisional).
 const noCold=i===3&&!s.layout?.some(p=>p.type==='coldBath')
 const mask=noCold?5:[1,2,4,7,8,16][i]||0
 const wood=i===4?3:mask&1?4:0,water=i===4?6:mask&2?6:0
 const rest=!!(mask&4),complete=i===3||i===2&&(prior&3)===3,full=complete&&!noCold
 const hydration=i===4?4:wood?8:0
 const err=!mask||!Number.isInteger(i)?'無効な行動':
  skills()?.raining(s)?skills().stopWord(s):!spaOptions(s)[i]?'未設置':
  prior&mask?'この時間は使用済み':i===2&&!(prior&3)?'入浴後に':i===0&&(prior&6)||i===1&&(prior&4)?'次の時間帯に':
  s.wood<wood?'薪不足':(s.raw||0)<water?'水不足':hydration&&s.hydration<=hydration?'水分補給を':''
 const screened=i===4&&privateBath(s)
 const hammock=restStats.hammock
 const hp=part*(i===4?30:i===5?hammock[0]:(mask&1?3:0)+(mask&2?2:0)+(rest?(full?14:7)+(equipped(s,'chair')?4:0):0))
 const relief=part*(i===4?(screened?68:58):i===5?hammock[1]:(mask&1?36:0)+(mask&2?24:0)+(rest?full?24:10:0))
 return {name:noCold?'サウナ → 外気浴':spaNames[i],mask:prior|mask,err,wood,water,hydration,hp:Math.round(hp),relief:Math.round(relief),complete,screened}
}
// Chores finish before outdoor exposure is applied. Charge only successful
// work and price cooking by the actual minutes, including recipe practice.
const chores={heat:[1,1],kindle:[2,2],boil:[1,1],tidy:[1,1],ladder:[3,3],care:[2,2],process:[2,2],gear:[3,3]}
function choreCost(op,i,elapsed){
 if(['cook','savor','pack'].includes(op)){
  const hp=clamp(Math.ceil(elapsed/30),1,5)
  return [hp,Math.max(1,hp-1)]
 }
 if(op==='gear'&&i===9)return [6,5]
 if(op==='process'&&processes[i]?.key==='lumber')return [3,3]
 return chores[op]
}
function baseCost(s,op,i,local=false,elapsed=workMinutes(s,op,i,local)){
 const crosses=Number(op==='idle'||elapsed>=calendar().remaining(s))
 const job=choreCost(op,i,elapsed)
 if(job)return {hp:job[0],stress:job[1],slots:crosses,chores:true}
 if(op==='cellar')return {hp:cellar().effort(i),stress:0,slots:crosses}
 if(op==='grade'||op==='stairs'){
  const {hp,stress}=earthworks().quote(s,op,i)
  return {hp,stress,slots:crosses}
 }
 if(op==='spa'){
  const plan=spaPlan(s,i)
  return {hp:-plan.hp,stress:-plan.relief,slots:crosses}
 }
 if(op==='quick'&&shortJobs[i]){
  const {hp,stress}=baseCost(s,...shortJobs[i])
  return {hp:Math.ceil(hp/2),stress:Math.ceil(stress*.6),slots:crosses}
 }
 if(op==='farm'&&i!=='till')return {hp:0,stress:0,slots:crosses}
 if(op==='fetch'&&waterDist(s,i)<=100)return {hp:1,stress:1,slots:crosses}
 const [hp,stress]=work[op==='get'&&i===3?'hunt':op]||[0,0,0]
 const ease=hobbies()?.ease(s,op)??1 // 宝石ハンター, half as tiring
 if(ease!==1)return {hp:Math.ceil(hp*ease),stress:Math.ceil(stress*ease),slots:crosses}
 return {hp:hp+(carry(s,op,i)?.hp||0),stress:op==='rest'?Math.round(part*(stress-comfort(s).bonus)/(1+restsToday(s))):stress,slots:crosses}
}
// Work itself and travel are independent. Both the planner and the simulation
// calculate them before any stock, tools, paths or fishing bait have changed.
const minutes={mine:60,pan:40,roadside:20,wood:55,stone:30,mixed:50,bamboo:35,drift:20,sand:25,forage:20,worms:10,fetch:10,
 build:120,study:60,rest:45,sleep:480,gear:30,heat:10,kindle:10,outFire:5,
 wash:5,rinse:5,pour:5,launder:20,bathe:30,boil:15,drink:2,tidy:10,med:5,pack:15,cook:20,detour:5,charge:15,
 moment:15,care:15,bbq:30,device:20,craft:45,layout:0,ladder:35,torch:1}
function labor(s,op,i){
 if(op==='mow')return 35
 if(op==='grade'||op==='stairs')return earthworks().quote(s,op,i).minutes
 if(op==='sleep')return calendar().remaining(s)
 if(op==='quick'&&shortJobs[i])return Math.ceil(labor(s,...shortJobs[i])*.6)
 if(op==='boil'&&kit(s,'kettle'))return 10
 if(op==='chop')return Math.ceil((s.bag.includes(3)?15:20)*(kit(s,'saw')?.8:1))
 let n=minutes[op]||0
 if(s.bag?.includes(3)&&['mixed','wood','bamboo'].includes(op))n=Math.ceil(n*.75)
 if(['wood','mixed','bamboo'].includes(op)&&kit(s,'saw'))n=Math.ceil(n*.8)
 n+=carry(s,op,i)?.minutes||0
 if(op==='process')n=Math.ceil((processes[i]?.minutes||0)*(processes[i]?.key==='lumber'?(100-bestRating(s,'work'))/100:1)*(hobbies()?.of(s)==='diy'?.8:1))
 if(op==='moment'&&i<12)n=45
 if(op==='device'&&relax().is(op,i))n=45
 if(op==='device'&&String(i).includes(':'))n=kitchen().minutes(+String(i).split(':')[1],false,false,s)
 if(op==='device'&&(i==='nutMill'||i==='iceShaver'))n=kitchen().timed(28,kitchen().skill(s,i))
 if(op==='bbq')n=kitchen().timed(45,kitchen().skill(s,i||'bbq'))
 if(op==='spa')n=[40,5,20,65,75,60][i]||0
 if(op==='cellar')n=cellar().minutes(i)
 if(op==='eat'){
  const {plates}=eating(s,i)
  n=20+Math.max(0,plates.length-1)*10+(plates.some(p=>p.slow)?10:0)
 }
 if(op==='cook'||op==='savor'||op==='pack')n=kitchen().minutes(i,op==='pack',op==='savor',s)
 if(part<1&&relax().is(op,i))n=Math.max(1,Math.round(n*part))
 if(op==='gear')n=i===9?150:i===7?20:25
 if(op==='farm')n=i==='till'?45:10
 if(op==='build')n=[150,180,150,60,55,25,240][i]||120
 if(op==='get'){
  n=[20,25,45,90][i]||20
  if(i===2)n+=15*((skills()?.castCount(s)||1)-1)
 }
 return n
}
// Reserved walks are settled once. Free exploration spends stamina on
// actual movement, carrying the remaining metres across short walks.
function walkFree(s,meters){
 if(!s||s.end||s.hp<=1||!Number.isFinite(meters)||meters<=0)return 0
 const total=meters+(Number.isFinite(s.walkRemainder)?s.walkRemainder:0)
 const unit=walkUnit(s)
 const loss=Math.min(s.hp-1,Math.floor(total/unit))
 s.walkRemainder=total%unit
 s.hp-=loss
 if(loss){
  s.activeMinutes=Math.min(180,(s.activeMinutes||0)+loss*10)
  s.hikeMeters=(s.hikeMeters||0)+loss*unit
  if(s.hikeMeters>=900)s.longWalkUntil=calendar().minutes(s)+180
 }
 return loss
}
function timing(s,op,i,local=false,path){
 const laborTime=labor(s,op,i)
 const rhythm=rhythms()?.quote(s,op,i,laborTime)||{saved:0,hp:0,run:0}
 const work=laborTime-rhythm.saved
 const [what,which]=op==='quick'&&shortJobs[i]?shortJobs[i]:[op,i]
 let {meters=0,minutes:travel=0,road=false}=journeys()?.trip(s,op,i,local,true)||{}
 if(local&&Array.isArray(path)&&op!=='relocate'){
  const distance=path.reduce((n,[x,z],k)=>k?n+Math.hypot(x-path[k-1][0],z-path[k-1][1]):0,0)
  meters=Math.round(distance*2);travel=Math.ceil(distance*2/75);road=false
 }
 const rail=road&&roads()?.level(s,what==='bathe'?'fetch':what,which)===2
 const walkHp=Math.max(0,Math.floor(meters/walkUnit(s,rail)))
 const tired=s.hp<55||s.stress>=65
 // Long job estimates already include breathers. Each rest on the trail
 // adds five minutes on top of the actual walk.
 const trailBreaks=Math.floor(meters/(tired?250:400))
 const workBreaks=rhythm.run?Math.min(3,Math.max(Math.floor(work/90),Number(work>=30&&(tired||rhythm.run===3)))):0
 const restMinutes=5*(trailBreaks+workBreaks)
 travel+=5*trailBreaks
 const total=work+travel
 return {work,travel,minutes:total,meters,road,walkHp,handRail:rail,trailBreaks,workBreaks,restMinutes,rhythm,oneWay:op==='relocate',time:(total?'約':'')+durationText(total)}
}
const workMinutes=(...args)=>timing(...args).minutes
const clockText=s=>calendar().format(calendar().minutes(s))
const durationText=n=>n<60?n+'分':Math.floor(n/60)+'時間'+(n%60?n%60+'分':'')
function timeLabel(s,op,i,local=false){
 const n=workMinutes(s,op,i,local)
 return (n?'約':'')+durationText(n)
}
// One short errand per calendar day, shared by all camps and reservations.
const shortJobs=[['wood',0],['stone',0],['mixed',0],['bamboo',0],['get',0],['get',1],['worms',0]]
// A short job saves time and dirt at the expense of some of the haul.
function quickYield(s,i){
 const [op,id]=shortJobs[i]
 if(op==='get'){
  const main=primaryFood(s,id)
  return {food:{[main]:1}}
 }
 const haul=op==='worms'?{worms:baitYield(s)}:harvest(s,op,id)
 return Object.fromEntries(Object.entries(haul).filter(([,n])=>n>0).map(([k,n])=>[k,Math.max(1,Math.round(n*.6))]))
}
const readyToRest=s=>s.turn%4!==3&&((s.activeMinutes||0)>=90||(s.activeMinutes||0)>=45&&(s.hp<65||s.stress>=55))
const shortName=(s,i)=>['木材','石材','木と石',countries[s.map].material,...maps[s.map][4].slice(0,2),'ミミズ'][i]
// Only harvesting trips gain night access. Building, laundry, bathing
// and other daylight restrictions still follow their own rules.
const tooDark=s=>s.turn%4===3&&!s.bag?.includes(5)
const tankCapacity=20,tripLitres=5
const fetchLitres=s=>Math.max(0,Math.min(tripLitres,tankCapacity-(s.raw||0)))
function quickReason(s,i){
 if(s.end||!Number.isInteger(i)||!shortJobs[i])return '行動できません'
 const health=healthReason(s,'quick',i)
 if(health)return health
 if(s.quickDay===Math.floor(s.turn/4))return '今日は実行済み'
 if(tooDark(s))return '夜間はランタンが必要'
 if(skills()?.raining(s))return skills().stopWord(s)
 if(s.hp<=2)return '体力不足'
 if(needsBoat(s,...shortJobs[i]))return '要ボート'
 if(i===6&&!baitSpot(s))return '採集場所なし'
 if(s.hp<=timing(s,'quick',i).walkHp)return '体力不足'
 return ''
}
function rainSound(s){
 const w=weather(s)
 return s.map!==2&&!w.blizzard&&w.rain>0&&w.temp>1
}
// Nobody enjoys the sound of rain in soaked clothes.
const rainRelief=(s,op)=>['rest','sleep','study'].includes(op)&&rainSound(s)&&!soaked(s).stress?6:0
// Placement and path building validate and pay in their own editors.
function siteWork(s,op){
 const hit=health()?.roll(s,op,0)
 hygieneAfter(s,op,0)
 const note=health()?.resolve(s,op,0,hit)
 if(note)say(s,note)
 return note
}
// Targeted logging uses the same costs at camp, in free exploration and
// as a mid-route detour. A pending trip has already reserved its end state.
function timberPlan(s,key,plot=s,departure=s,path){
 const schedule=timing(s,'chop',0,true,path)
 const amount=2+Number(s.bag.includes(3))+gatherBonus(s)
 const reason=s.end||typeof key!=='string'||!key||!plot?'選択できません':
  plot.picked?.[key]>s.turn?'伐採済み':healthReason(s,'chop',0)||
  (tooDark(departure)?'夜間はランタンが必要':skills().raining(departure)?'雨天は観察のみ':
  s.hp<=4+schedule.walkHp?'体力不足':s.full<4?'食事をしよう':s.hydration<3?'水を飲もう':'')
 const care=careCost(s,calendar().minutes(s),schedule.minutes)
 const impact={...schedule,hp:-4-schedule.walkHp,stress:Math.min(5+care.stress,100-s.stress),hygiene:-Math.min(hygieneCost(s,'chop',0)+care.loss,hygiene(s)),injuryRisk:injuryRisk(s,'chop',0)}
 return {reason,amount,minutes:schedule.minutes,impact}
}
function takeTimber(s,key,plot=s,departure=s,path){
 const {reason,amount,minutes,impact}=timberPlan(s,key,plot,departure,path)
 if(reason)return false
 scores()?.record(s,s.turn,'chop',0)
 const hit=health().roll(s,'chop',0)
 plot.picked??={}
 plot.picked[key]=s.turn+9
 s.damp=Math.round(((s.damp||0)*s.wood+18*amount)/(s.wood+amount))
 s.wood+=amount
 s.hp+=impact.hp;s.full-=4;s.hydration-=3;s.stress=clamp(s.stress+5)
 const bite=snack(s),message='近くの木を伐採 ・ 木材＋'+amount+skills().practice(s)+snackNote(bite)
 if(departure===s)say(s,message,bite)
 else{s.log.unshift('寄り道 ・ '+message);s.log.length=Math.min(60,s.log.length)}
 hygieneAfter(s,'chop',0)
 const note=health().resolve(s,'chop',0,hit)
 if(note)s.log[0]+=' ・ '+note
 calendar().advance(s,minutes)
 return true
}
function actAt(s,op,i,target,local=false){
 return act(s,op,i,local,'hearth',target?.fruitIndex??target?.fungus?.fruitIndex,target?.tree?.key,target?.path,target)
}
function act(s,op,i,local=false,source='hearth',fruitIndex,treeKey,path,target){
 if(op==='chop')return local&&takeTimber(s,treeKey,s,s,path)
 if(s.end||healthReason(s,op,i))return false
 const load=carry(s,op,i)
 if(load&&(local||!s.site||load.rope&&!(s.plantRope>=1)))return false
 const injured=health()?.roll(s,op,i)
 const turn=s.turn,meals=s.meals?.length,sore=s.bruisedUntil>turn,start=calendar().minutes(s)
 const special=op==='eat'?eating(s,i).plates.find(p=>p.slow):null
 const card=special?diary()?.entry(s,'savor',special.id):op==='moment'||op==='spa'||op==='device'?diary()?.entry(s,op,i):null
 const cookingDevice=op==='device'&&String(i).includes(':')
 const nearby=!local&&op==='get'&&i<2?journeys()?.wayside?.(s,op,i):null
 const plan=timing(s,op,i,local,path),duration=plan.minutes,remaining=calendar().remaining(s)
 const rate=scores()?.rate(s)
 const pleasure=hobbies()?.before(s,op,i)
 if(!performAction(s,op,i,local||!!nearby,source,fruitIndex??nearby?.fruitIndex,plan,target))return false
 // The electric appliance already called act('cook') for this same job.
 if(cookingDevice)return true
 const cost=choreCost(op,i,duration)
 if(cost){s.hp-=cost[0];s.stress=clamp(s.stress+cost[1])}
 if(op==='cellar'&&cellar().tasting(i)&&s.dishes?.length)s.dishes.at(-1).at=start+duration
 if(pleasure)hobbies().after(s,pleasure)
 if(card)diary().record(s,card)
 scores()?.record(s,turn,op,i,card,{rate,meters:plan.meters,food:plan.pickedFood,plates:op==='eat'?s.meals.length-meals:0})
 if(nearby){s.picked??={};s.picked[nearby.fungus.key]=turn+foodRegrowth}
 if(duration){
  if(op==='rest'||op==='sleep'||op==='moment'||op==='spa'||op==='cellar'&&cellar().tasting(i)){s.activeMinutes=0;s.hikeMeters=0}
  else if(plan.rhythm.run||plan.walkHp||op==='quick'||op==='cellar')
   s.activeMinutes=Math.min(180,(s.activeMinutes||0)+plan.work+plan.walkHp*10)
 }
 // Tying a bundle spends one rope. Failed departures and estimates never
 // take it from the live camp, and resuming a saved walk only replays it.
 if(load?.rope)s.plantRope--
 // Pieces standing together make the time a little better (combos.js). The
 // diary only says that it felt good; what did it is left to be noticed.
 if(!s.end&&!local){const cosy=combos()?.enjoy(s,op,i);if(cosy&&s.log?.length)s.log[0]+=cosy}
 if(s.turn!==turn&&op!=='idle')elapseCare(s,start,remaining,turn)
 hygieneAfter(s,op,i,s.turn!==turn)
 const note=health()?.resolve(s,op,i,injured,sore)
 if(note)s.log[0]+=' ・ '+note
 if(s.turn!==turn){
  s.clockMinutes=0
  if(duration>remaining)calendar().advance(s,duration-remaining)
 }else if(duration)calendar().advance(s,duration)
 if(op==='spa'&&[1,3,4].includes(i))s.hygiene=100
 if(duration||s.turn!==turn)checkCold(s)
 // Rain and snow of the time slots just past, in the pail set out for it.
 pail()?.collect(s)
 if(duration)rhythms()?.record(s,op,i,calendar().minutes(s),plan.rhythm.run)
 return true
}
function performAction(s,op,i,local,source,fruitIndex,plan,target){
 const {minutes:duration,walkHp,rhythm}=plan
 const base=baseCost(s,op,i,local,duration)
 const quick=op==='quick'
 let light
 if(quick){
  if(local||quickReason(s,i))return false
  light=quickYield(s,i)
  ;[op,i]=shortJobs[i]
 }
 if(s.end||skills()?.blocked(s,op,i)||!local&&needsBoat(s,op,i))return false
 const night=s.turn%4===3,beforeHydration=s.hydration
 const out=['wood','stone','mixed','get','forage','worms','fetch','bathe','bamboo','drift','sand','mine','pan','roadside','relocate'].includes(op)
 const gathering=['wood','stone','mixed','bamboo'].includes(op)
 const nearby=local?{}:materials(s,op,i)
 const distant=gathering?materialKinds(op).filter(k=>!local&&!nearby[k]):[]
 // Sand and driftwood use the same approach on the home shore.
 const route=op==='bathe'?'fetch':op==='sand'?'drift':op
 const trip=!local&&(gathering?distant.some(k=>far(s,k==='stone'?1:0)):op==='worms'?baitSpot(s)?.distance>450:op==='forage'?patch(s,i)?.distance>450:route==='fetch'?waterDist(s,i)>450:op==='sand'?false:op==='roadside'?oldRoad()?.spot(s)?.distance>450:op==='get'&&far(s,i+2))
 function recordTrip(){
  if(local||!out||!s.site||op==='sand')return
  if(op==='mixed'){
   s.traffic??={}
   for(const k of distant){const key=roads()?.key(s,k)||k;s.traffic[key]=(s.traffic[key]||0)+1}
   return
  }
  if(gathering&&!distant.length)return
  const key=roads()?.key(s,route,i)
  if(!key)return
  s.traffic??={};s.traffic[key]=(s.traffic[key]||0)+1
 }
 // Reserve the stamina needed to get home for actions with early returns.
 const fatigue=walkHp+rhythm.hp
 if((quick||base.chores||op==='fetch'&&waterDist(s,i)<=100)&&s.hp<=fatigue+base.hp)return false
 const passing=!!base.slots
 // A long idle jump must reach the same mood before weather and fatigue
 // as ticking through the period one minute at a time.
 if(op==='idle')elapseCare(s,calendar().minutes(s),calendar().remaining(s))
 const event=out&&!local?incident(s,op,i):''
 const c=climate(s,out),h=s.hp,f=s.full,b=s.stress,originalWood=s.wood
 let msg='',thrown=null
 switch(op){
 case 'idle':
   msg=periods[s.turn%4]+'を過ごした';break
 case 'mow':{
   const grass=typeof Mowing!=='undefined'?Mowing:require('./mowing.js')
   if(local||grass.reason(s))return false
   grass.apply(s,duration)
   s.stress+=base.stress;msg='敷地全体の草を刈った';break
 }
 case 'grade':case 'stairs':{
   if(local||night)return false
   msg=earthworks().apply(s,op,i)
   if(!msg)return false
   break
 }
 case 'process':{
   if(processError(s,i))return false
   const {key,name,source,amount,yield:yieldCount=1}=processes[i]
   s.hp-=fatigue
   if(key==='cloth'){
    const w=weaving(s),done=(w.done+1)%w.days,report=weaveReport(s)
    if(w.amount)s.weave-=w.amount
    s.weaving={day:w.day,done}
    if(!done)s.cloth=(s.cloth||0)+1
    say(s,report+(done?' ・ 続きは明日':' ・ 手持ち '+s.cloth+'枚'))
    return true
   }
   s[source]-=amount;s[key]=(s[key]||0)+yieldCount
   say(s,(key==='lumber'?'製材完了 ・ 板材':name)+' ＋'+yieldCount+'　手持ち '+s[key])
   return true
 }
 case 'spa':{
   const p=spaPlan(s,i)
   if(p.err)return false
   s.wood-=p.wood;s.raw=(s.raw||0)-p.water;s.hydration-=p.hydration
   s.hp=clamp(s.hp+p.hp);s.stress=settle(s.stress,-p.relief)
   s.spa={turn:s.turn,mask:p.mask}
   if(i===4||i===0||i===3)s.bathWarmUntil=Math.max(s.bathWarmUntil||0,calendar().minutes(s)+duration+Math.round((i===4?180:120)*part))
   if(i===2||i===3||i===4)s.wet=0
   say(s,(p.complete?'ととのった！　':'')+p.name+'　体力＋'+(s.hp-h)+' ・ 満足度'+sign(b-s.stress))
   return true
 }
 case 'study':
   msg=skills()?.study(s,i)
   if(!msg)return false
   s.stress+=base.stress;break
 case 'cellar':{
   if(local)return false
   const result=cellar().act(s,i)
   if(!result)return false
   say(s,result+(['smokeFire','coffeeRoast','wineBottle'].includes(i)?skills()?.cook(s)||'':''))
   return true
 }
 case 'farm':{
   msg=Farm.act(s,i)
   if(!msg)return false
   if(i!=='till'){say(s,msg);return true}
   s.stress+=base.stress;break
 }
 // 家具の手入れ for おまかせ, 自律 and reservations: the same care as the list's
 // (maintenance.js), at the same cost. i=0 picks the piece that needs it most,
 // i=n the nth piece of the layout.
 case 'care':{
   const pick=upkeep()?.pick(s,i)
   if(local||!pick||upkeep().quote(s,'care',pick.index).error)return false
   s.hp-=fatigue
   say(s,upkeep().tend(s,pick.index));return true
 }
 case 'charge':
   if(s.charged===s.turn||s.hp<=6||s.wattHours>=480||!s.layout?.some(p=>finds?.names[p.type]))return false
   s.charged=s.turn;s.hp-=6;s.wattHours=Math.min(480,(s.wattHours||0)+120)
   say(s,'手回しで充電 ・ 残量'+s.wattHours+'Wh');return true
 case 'moment':{
   const result=moments().act(s,i,target)
   if(!result)return false
   say(s,result);return true
 }
 case 'device':{
   const scraps=s.scraps
   const result=Appliances.act(s,i)
   if(!result)return false
   if(s.scraps<scraps)keepDishes(s,scraps)
   say(s,result);return true
 }
 case 'torch':
   if(!s.bag.includes(10))return false
   s.torchOn=!s.torchOn;say(s,s.torchOn?'松明に火をつけた':'松明を消した');return true
 case 'tidy':{
   if(tidyReason(s,i))return false
   const discarded=i===1?stale(s):[],n=dirty(s)+discarded.length,scraps=s.scraps
   if(discarded.length)s.prepared=prepared(s).filter(p=>!discarded.includes(p))
   s.water--;s.scraps=0;s.dishes=[]
   if(!flies(s))s.flyMinutes=s.buzzMinutes=0
   // Washing up leaves one bag of kitchen waste for the compost bin.
   s.compostWaste=(s.compostWaste||0)+1
   say(s,(discarded.length?'古い料理を片付け、':scraps?'食べ残しを片付け、':'')+'食器を'+n+'点洗った。飲み水−1L ・ ゴミ＋1（'+s.compostWaste+'）')
   return true
 }
 case 'gear':{
   const spec=gear.find(g=>g[0]===i)
   if(!spec||s.bag.includes(i)||s.wood<spec[1]||s.stone<spec[2])return false
   s.hp-=fatigue
   s.wood-=spec[1];s.gearStones??=[];s.gearStones.push(...s.stones.splice(0,spec[2]));s.stone=s.stones.length
   if(i===10)s.torchOn=true
   s.bag.push(i);say(s,spec[3]+'を作った。'+spec[4]);return true
 }
 case 'pack':case 'savor':case 'cook':{
   const packed=op==='pack',recipe=(packed?rations:recipes)[i]
   if(!recipe)return false
   const slow=op==='savor'
   const d=slow?savor(s,i):prepare(s,i,packed,source),[name,needs]=recipe
   if(d.err)return false
   for(let k in needs){s.food[k]-=needs[k];if(s.fresh[k])s.fresh[k].splice(0,needs[k])}
   // An ordinary dish needs no additional fuel after ignition.
   s.water-=d.liquid
   s.wood-=d.fuel
   kitchen().practice(s,i,packed)
   if(packed){
    s.hp-=fatigue
    s.portable??=[];s.portable.push(i)
    const bite=snack(s)
    s.stress=clamp(s.stress)
    say(s,'携行食「'+name+'」を作った'+snackNote(bite)+'・残り'+portions(s)+'食'+(skills()?.cook(s,true)||''),bite)
    return true
   }
   s.prepared=prepared(s)
   s.prepared.push({id:i,gain:d.gain,seasoned:d.seasoned,slow,cookedAt:calendar().minutes(s)+duration})
   if(!s.dishBook?.includes(i))s.dishBook=[...(s.dishBook||[]),i]
   if(s.goal===i)s.goal=null
   say(s,(slow?'✦ ':'')+name+'を作った'+(skills()?.cook(s)||''))
   return true
 }
 case 'eat':{
   const d=eating(s,i)
   if(d.err)return false
   const at=calendar().minutes(s)+duration
   s.prepared=prepared(s).filter(p=>!d.plates.includes(p))
   for(const p of d.plates){
    leaveDish(s,p.id,at)
    s.meals.push(p.key??p.id)
   }
   if(d.hydration)s.hydration=clamp(s.hydration+d.hydration)
   if(!flies(s))s.flyMinutes=s.buzzMinutes=0
   s.ate=true;s.full=clamp(f+d.gain);s.stress=settle(b,d.stress)
   const name=d.plates.map(p=>(p.slow?'✦ ':'')+mealName(p.key??p.id)).join('・')
   say(s,name+'　満腹＋'+(s.full-f)+' / '+(d.stress>0?'食べ飽き！ ':'')+'満足度'+sign(b-s.stress)+setNote(furnitureSet(s,'lodge')))
   return true
 }
 case 'bamboo':{
   if(tooDark(s))return false
   const n=(light||harvest(s,op,i,local)).bamboo
   s.bamboo+=n;s.stress+=base.stress;msg=countries[s.map].material+'＋'+n;break
 }
 case 'launder':{
   if(launderReason(s))return false
   s.raw-=2;s.laundryDay=calendarDay(s);s.wet=clamp((s.wet||0)-15)
   const fresh=hygiene(s);s.hygiene=clamp(fresh+5);hang(s)
   say(s,'洗濯物を手洗いして'+(dryingSpot(s)==='rack'?'物干しに':'シェルターの屋根に')+'干した。生活用水−2L ・ 濡れ−15 ・ 清潔＋'+(s.hygiene-fresh));return true
 }
 case 'pour':{
   const snow=pail().snowy(s),n=pail().pour(s)
   if(!n)return false
   say(s,(snow?'バケツの雪':'バケツの雨水')+'をタンクに移した。生活用水＋'+n+'L');return true
 }
 case 'rinse':
   if(s.washed||!s.raw||!s.stress)return false
   s.raw--;s.washed=true;s.stress=settle(s.stress,-4)
   say(s,'道具を水洗いした。満足度'+sign(b-s.stress));return true
 case 'fetch':{
   const d=waterDist(s,i)
   if(tooDark(s)||i===0&&hazard(s).river||!Number.isFinite(d)||!fetchLitres(s))return false
   const amount=fetchLitres(s)
   s.raw+=amount;msg=(i?'池':'川')+'の水＋'+amount+'L'
   if(d<=100&&!passing){s.hp-=walkHp+base.hp;s.stress=clamp(s.stress+base.stress);recordTrip();if(s.heat||s.embers){s.heat=false;s.embers=0;s.putOut=true;msg+='・外出前に消火'}say(s,msg);return true}
   s.stress+=base.stress;break
 }
 case 'boil':{
   if(boilReason(s))return false
   const n=Math.min(s.raw,tankCapacity-s.water,6)
   s.raw-=n;s.water+=n;say(s,'水を煮沸した。飲み水＋'+n+'L');return true
 }
 case 'drink':
   if(!s.water||s.hydration>=100)return false
   s.water--;s.hydration=clamp(s.hydration+drinkGain(s));say(s,'水を飲んだ。水分＋'+(s.hydration-beforeHydration));return true
 case 'wash':
   if(washReason(s))return false
   s.water--;s.stress=settle(s.stress,-(equipped(s,'wash')?13:5))
   say(s,'手を洗った。飲み水−1L ・ 満足度'+sign(b-s.stress));return true
 case 'bathe':
   if(batheReason(s,i))return false
   // On a hot day the camper comes back dripping and cool; otherwise towels off.
   s.wet=Math.max(s.wet||0,hotDay(s)?65:35)
   msg=(i?'池':'川')+'で水浴びした';s.stress+=base.stress;break
 case 'med':
   if(!s.meds||s.hp===100&&!s.unwell&&!(s.bruisedUntil>s.turn))return false
   s.meds--;s.hp=clamp(h+40);say(s,'救急箱で体力＋'+(s.hp-h));return true
 case 'heat':{
   const pit=hearth(s)
   if(pit.reason)return false
   if(s.bare&&!s.pit){s.pit=s.stones.splice(0,2);s.stone=s.stones.length}
   s.wood-=pit.cost;s.heat=true;s.wet=clamp(s.wet-55);s.damp=clamp(pit.damp-25)
   say(s,'薪をくべた。衣類と薪が乾き、次の行動まで暖房・煮沸・調理が可能。');return true
 }
 case 'kindle':
   if(!s.wood||s.split||!s.damp)return false
   s.split=true;s.damp=clamp(s.damp-(s.bag.includes(3)?45:25));say(s,'薪を割って乾いた芯を取り出した。湿り '+s.damp+'%');return true
 case 'outFire':
   if(!(s.heat||s.embers))return false
   s.heat=false;s.embers=0;s.putOut=true;say(s,'火を消した。');return true
 case 'ladder':
   if(!s.site?.loft||s.ladder||s.wood<2)return false
   s.ladder=true;s.wood-=2;say(s,'岩に登るはしごを掛けた。');return true
 case 'sleep':{
   if(!night)return false
   if(s.alarm){s.hp+=8;s.alarm=false}
   if(s.bag.includes(1))s.usedBed=true
   const bed=restBenefit(s,op,target),set=furnitureSet(s,'astro')
   msg=(bed.piece?layouts().label(bed.piece)+'で':'')+'眠った'+setNote(set)
   s.hp+=-base.hp+(bed.hp||0)+(kit(s,'mat')?8:0)+8*s.bag.includes(1)+10*s.built.includes(4)
   s.stress+=s.bag.includes(5)||s.layout?.some(p=>p.type==='light'||p.type==='ironLantern')?-6:base.stress
   s.stress-=8*s.built.includes(4)+bestRating(s,'wash')+(bed.relief||0)+set.value
   break
 }
 case 'rest':{
   if(night)return false
   const chair=restBenefit(s,op,target),set=furnitureSet(s,'lake')
   const decor=(s.layout?.some(p=>p.type==='plant')?3:0)+(equipped(s,'decor')?2:0)
   msg=(chair.piece?layouts().label(chair.piece):'基地')+'で休憩'+setNote(set)
   s.hp+=Math.round(part*(-base.hp+(chair.hp||0)+set.value))
   s.stress+=base.stress-Math.round(part*((chair.relief||0)+decor)/(1+restsToday(s)))
   s.rests={day:Math.floor(s.turn/4),n:restsToday(s)+1};break
 }
 case 'build':{
   const replacing=i===0&&hasTent(s)
   if(night||s.built.includes(i)||s.wood<cost(s,i)||s.bare&&i!==0&&!s.built.includes(0))return false
   s.wood-=cost(s,i);s.built.push(i)
   if(replacing&&s.layout){
    const layout=typeof Layout!=='undefined'?Layout:require('./layout.js')
    const plan=layout.initial(s)
    if(plan.some(p=>layout.check(plan,p,s.site))){s.built.pop();s.wood+=cost(s,i);return false}
    s.layout=plan
   }
   if(replacing)s.tentAt=-1
   msg=builds[i][0]+'が完成'+(replacing?'・テントを収納':'');s.stress+=s.bag.includes(12)?4:base.stress;break
 }
 case 'relocate':{
   if(!local||night||!Number.isFinite(i)||i<1||i>1420)return false
   s.stress+=base.stress
   msg='拠点間の移動 '+i+'m'
   break
 }
 case 'worms':{
   if(tooDark(s)||!baitSpot(s))return false
   const n=light?.worms??baitYield(s)
   s.worms=(s.worms||0)+n
   msg='湿った土でミミズ＋'+n+'匹';s.stress+=base.stress;break
 }
 case 'forage':{
   const mushroom=local&&Number.isInteger(i)&&(i===15||i>=27&&i<=33)
   if(tooDark(s)||!mushroom&&!inSeason(s).includes(i))return false
   const point=local||patch(s,i)
   if(!point)return false
   const n=yieldAt(s,i)
   if(!local){
    s.picked??={}
    s.picked[point.key]=s.turn+foodRegrowth
   }
   storeForage(s,i,n,s.turn+base.slots)
   msg=foods[i]+'＋'+n
   s.stress+=base.stress;break
 }
 case 'get':
   if(tooDark(s)||i===2&&(hazard(s).river||!(s.worms>0)))return false
   if(i===2||i===3){
    const attempt=skills()?.attempt(s,i)
    if(i===2){
     if(!attempt)return false
     // Keep the last outing when hunting replaces lastAttempt. The fish book
     // fills this list from the original draws, or it stays empty on bait loss.
     const fishList=attempt.fishList=[]
     s.lastFishing={fishList,caught:attempt.caught,casts:attempt.casts.length,gained:attempt.gained,remaining:s.worms,turn:attempt.turn,map:s.map}
    }
    // Droppings lie near the animals' trails: every hunt brings back fertilizer.
    if(i===3)s.fertilizer=(s.fertilizer||0)+(attempt?.success?2:1)
    if(attempt&&!attempt.success){
     msg=attempt.message+(i===3?' ・ 獣道で肥料＋1':'');s.stress+=i===3?hobbies()?.of(s)==='hunt'?3:8:hobbies()?.of(s)==='fish'?0:5
     break
    }
   }
   const src=i===2?{4:s.lastAttempt.caught}:light?.food||sources(s)[i]
   if(i===1)plan.pickedFood=src
   for(let k in src){
    s.food[k]=(s.food[k]||0)+src[k]
    if(+k>=34&&![36,41].includes(+k))s.fresh[k]??=[]
    if(s.fresh[k])for(let j=0;j<src[k];j++)s.fresh[k].push(s.turn+base.slots+freshLife(s,+k))
   }
   msg=(local&&i<2?'近くで':maps[s.map][4][i]+'で')+(i===0?recordFruit(s,fruitIndex,src[0]):'')+Object.keys(src).map(k=>foods[k]+'＋'+src[k]).join('、')+(i===3?'、肥料＋2':'')
   if(i===2){
    const book=typeof FishBook!=='undefined'?FishBook:require('./fish.js')
    msg+=book.catchFish(s,src[4],s.lastAttempt.fishList)+' ・ '+s.lastAttempt.message
    s.lastAttempt.casts.at(-1).fish={...book.catalog.find(f=>f.id===s.lastFishId),length:s.lastFish}
   }
   s.stress+=base.stress;break
 case 'stone':case 'mixed':{
   if(tooDark(s))return false
   const {stone:rock,wood:lumber=0}=light||harvest(s,op,i,local)
   for(let j=0;j<rock;j++)s.stones.push(s.serial++);s.stone=s.stones.length;s.wood+=lumber
   msg=(lumber?'木材＋'+lumber+'、':'')+'石材＋'+rock;s.stress+=base.stress;break
 }
 case 'sand':{
   if(tooDark(s)||local||i!==0)return false
   const bags=harvest(s,op).sand
   s.sand=(s.sand||0)+bags;msg='砂＋'+bags+'袋';s.stress+=base.stress;break
 }
 case 'mine':{
   if(tooDark(s)||!s.bag.includes(15)||!caveSpot(s))return false
   const v=vein(s),free=v.n+1>=v.need,k=v.k
   s.veins={...s.veins,[v.key]:free?{n:0,m:v.m+1}:{n:v.n+1,m:v.m,k,need:v.need}}
   s.stones.push(s.serial++);s.stone=s.stones.length
   if(free){s.gems??={};s.gems[k]=(s.gems[k]||0)+1}
   msg=(free?gems[k][0]+'を掘り当てた！ ・ ':v.n?'宝石がまた少し見えてきた ・ ':'岩から宝石が顔を出した ・ ')+'自然石＋1';s.stress+=base.stress;break
 }
 case 'pan':{
   if(tooDark(s)||!s.bag.includes(16)||hazard(s).river)return false
   const found=luck(s,0x70616e21)<.2
   s.gems??={}
   if(found)s.gems.gold=(s.gems.gold||0)+1
   msg=found?'砂金をひと粒見つけた':'砂金は見つからなかった'
   if((s.gems.gold||0)>=10){s.gems.gold-=10;s.gems.goldFigure=(s.gems.goldFigure||0)+1;msg+=' ・ 砂金10粒で金の置物を作った'}
   s.stress+=base.stress;break
 }
 // The old road (old-road.js): one look a day at what people threw away.
 case 'roadside':{
   const road=oldRoad()
   if(tooDark(s)||local||i!==0||!road||road.reason(s))return false
   const haul=road.search(s),plates=haul.plate?addIron(s,haul.plate):''
   road.searchedNow(s,haul);thrown=haul.find
   msg='古い道路のそばを探した'+(plates?' ・ '+plates:thrown?'':' ・ 目ぼしい物はなかった');s.stress+=base.stress;break
 }
 case 'drift':
   if(tooDark(s))return false
   s.wood+=harvest(s,op).wood;msg='流木を回収・木材＋'+harvest(s,op).wood+'本';s.stress+=base.stress;break
 case 'wood':
   if(tooDark(s))return false
   const n=(light||harvest(s,op,i,local)).wood;s.wood+=n;msg='木材＋'+n;s.stress+=base.stress;break
 default:return false
 }
 if(gathering||['drift','sand','worms','forage'].includes(op)||op==='get'&&i<2)msg+=skills().practice(s)
 if(gathering)for(const k of materialKinds(op)){
  if(!nearby[k])continue
  s.picked??={}
  s.picked[nearby[k].key]=s.turn+9
 }
 if(quick){
  s.quickDay=Math.floor(s.turn/4)
  recordTrip()
  s.hp-=walkHp+base.hp
  if(plan.meters>=900)s.longWalkUntil=calendar().minutes(s)+duration+180
  s.full=clamp(s.full-4);s.hydration=clamp(s.hydration-3)
  if(s.heat||s.embers){s.heat=false;s.embers=0;s.putOut=true}
  if(s.wood>originalWood)s.damp=Math.round(((s.damp||0)*originalWood+18*(s.wood-originalWood))/s.wood)
  const bite=snack(s)
  s.stress=clamp(s.stress)
  s.incident=''
  say(s,'ひと仕事 ・ '+msg+snackNote(bite)+'　体力'+sign(s.hp-h)+' / 満腹'+sign(s.full-f)+' / 満足度'+sign(b-s.stress),bite)
  return true
 }
 const relief=rainRelief(s,op)
 if(s.stress<b)s.stress=settle(b,s.stress-b)
 if(relief){const eased=s.stress;s.stress=settle(s.stress,-relief);msg+=' ・ 雨音で満足度＋'+(eased-s.stress)}
 if(night&&passing&&s.scraps){keepDishes(s,s.scraps);s.stress+=12;msg+='・食べ残しのにおいで動物が接近';s.scraps=0}
 if(hazard(s).wetBank){s.wet=clamp(s.wet+20);s.stress+=5;msg+='・増水で地面が濡れた'}
 const soon=passing?hazard(s,s.turn+1):null
 const extinguish=out||passing&&(night||soon.fireBlocked)
 const scale=op==='idle'||op==='sleep'?1:Math.max(.12,Math.min(1,duration/240))
 if(extinguish&&(s.heat||s.embers)){s.putOut=true;msg+=!out&&!night&&soon.soaked?'・雨で焚き火が消えた':'・消火済み'}
 recordTrip()
 const effort=fatigue+Math.max(0,base.hp)
 // Outside at midday in the heat, the work tires twice as much. Having just
 // drunk (hydration 60+) or a sun hat each halve the extra. It replaces the
 // ordinary heat loss for that action rather than adding to it.
 const heatExtra=out&&!passing&&heatRisk(s)?Math.round(effort*(s.hydration>=60?.5:1)*(s.bag.includes(8)?.5:1)*(s.wet>=40?.5:1)):0
 // The camper's clothing buffers mild chill, with insulated layers in Lapland.
 // Wet clothes have their own cost below, so the cold here is felt dry.
 const exposure=(Math.max(0,(s.wet?climate({...s,wet:0},out).cold:c.cold)-(s.map===2?27:4))+c.hot)/100
 if(out&&c.cold===100)checkCold(s,true)
 s.hydration=clamp(s.hydration-Math.round(((out?10:7)+c.hot*.12)*scale))
 if(s.hydration<=45&&s.water>0){s.water--;s.hydration+=drinkGain(s);msg+='・給水−1L'}
 const thirst=s.hydration===0?20:s.hydration<20?8:0
 if(thirst){s.hp-=thirst;s.stress+=7}
 if(trip||plan.meters>=900){
  s.stress+=4;msg+='（遠出）'
  s.longWalkUntil=calendar().minutes(s)+duration+180
 }
 if(gathering&&distant.length){
  const track=roads()?.track?.(s,op,i)
  if(track?.visits===2)msg+=' ・ 獣道を発見'
  if(carry(s,op,i))msg+=i===3?' ・ 植物のロープ −1':' ・ 重い荷物'
 }
 s.full=clamp(f-(trip?4:0)-Math.round((night?17:out?16:op==='rest'?9:13)*scale))
 const bite=snack(s)
 msg+=snackNote(bite)
 s.stress=clamp(s.stress+Math.round((exposure*12+c.rain*.09+Math.max(0,c.wind-5)*.8)*scale)+(s.full<20?8:0)-(!out&&s.built.includes(5)?5:0))
 const hotLoss=Math.round(c.hot/100*16*scale)
 const weatherLoss=Math.round((exposure*16+c.rain*.055)*scale)-hotLoss+Math.max(hotLoss,heatExtra)
 if(heatExtra>hotLoss)msg+='・暑さで疲れが増えた'
 const hunger=s.full===0?26:s.full<15?9:0,tension=s.stress>=85?14:s.stress>=65?6:0
 s.hp=clamp(s.hp-effort-weatherLoss-hunger-tension)
 const illness=passing&&s.unwell&&!recovers(s,op)?4:0
 if(illness){s.hp=clamp(s.hp-illness);s.stress=clamp(s.stress+illness);msg+=' ・ 体調不良'}
 const fallLoss=event==='fall'?Math.min(s.hp,4):0
 // Rain and air work by the time spent, so a five-minute chore changes little.
 s.wet=clamp(s.wet-(out?0:bestRating(s,'rack'))-(s.heat&&!out?45:0)+Math.round((c.rain*(s.map===2?.24:.48)-(c.rain<18?(out?10:night?30:19):0))*scale))
 // What is still wet after drying counts, so a fire or a rack helps at once.
 const soak=passing?soaked(s,out):{kind:'',hp:0,stress:0}
 if(soak.kind){
  s.hp=clamp(s.hp+soak.hp)
  const old=s.stress
  s.stress=soak.stress<0?settle(old,soak.stress):clamp(old+soak.stress)
  const mood=old-s.stress
  msg+='・'+{cold:'濡れて体が冷えた',rain:'雨で濡れた',cool:'濡れて涼しい'}[soak.kind]+'（'+[soak.hp?'体力'+sign(soak.hp):'',mood?'満足度'+sign(mood):''].filter(Boolean).join(' / ')+'）'
  if(msg.endsWith('（）'))msg=msg.slice(0,-2)
 }
 // Illness from soaking: only out in the rain or at a camp with no tent or
 // roof yet, and never from cooling off on a hot day.
 const exposed=out||protect(s)[0]<40
 s.soaking=exposed&&s.wet>=60&&soak.kind!=='cool'
 if(s.bare){
  const shelter=climate(s),gain=Math.max(0,s.wood-originalWood)
  let damp=s.damp||0
  if(gain)damp=(originalWood*damp+gain*(weather(s).rain?82:18))/s.wood
  s.damp=s.wood?clamp(Math.round(damp+(shelter.rain>30?shelter.rain*.55:-12)-(s.heat?35:0)-Math.round(bestRating(s,'rack')*.6))):0
  if(s.heat&&!extinguish&&shelter.wind<8&&(shelter.rain<40||fireCovered(s)))s.embers=1
  else s.embers=0
  s.split=false
 }
 const found=thrown||(out&&op!=='relocate'?finds?.pick(s,op):null)
 if(found){
  finds.receive(s,found)
  msg='発見！ '+finds.names[found]+'を回収 ・ '+msg
 }
 // An iron plate among the scrap on the way (reclaim.js).
 const scrap=out&&op!=='relocate'?reclaim?.find(s,op):''
 if(scrap)msg=reclaim.add(s,scrap)+'　廃材の中から見つけた ・ '+msg
 if(passing&&s.layout?.some(p=>p.type==='farm'))msg+=Farm.grow(s,weather(s).rain>0&&s.map!==2)
 s.incident=event
 if(event){
  s.incidentSerial=(s.incidentSerial||0)+1
  s.lastIncident=s.turn
  if(event==='fall'){s.hp=clamp(s.hp-4);s.bruisedUntil=s.turn+4}
  s.stress=settle(s.stress,({rabbit:-5,deer:-6,camper:-8,trip:2,fall:4})[event])
  msg=incidentName(s,event)+(event==='fall'?'（休憩で手当て）':'')+' ・ '+msg
 }
 if(s.bruisedUntil>s.turn&&(op==='rest'||op==='sleep')){
  s.bruisedUntil=0;s.hp=clamp(s.hp+4);msg+=' ・ 擦り傷を手当てした'
 }
 let frost=0
 if(passing){
  s.stress=clamp(s.stress+weary(s.stress))
  s.turn++;s.washed=s.fetched=false;s.ate=false
  if(s.turn%4===0&&coldWinter(s)&&season(s,s.turn-1)===3){const hp0=s.hp;msg+=winterNight(s);frost=hp0-s.hp}
  if(s.turn%4===0)msg+=blizzard(s)?'・今日は吹雪で外に出られない':blizzard(s,s.turn+4)?'・明日は吹雪の予報。薪をためておこう':''
  else if(s.turn%4===0)msg+=dailyUpkeep(s)
  if(s.turn%4===0)s.full=clamp(s.full-morningHunger)
  if(s.turn%4===0){
   const care=typeof WoodCare!=='undefined'?WoodCare:typeof require==='function'?require('./wood-care.js'):null
   const note=care?.advance(s)
   if(note)msg+=' ・ '+note
  }
 }
 if(extinguish||passing)s.heat=false
 let spoil=[]
 for(const k in s.fresh){
   const q=s.fresh[k],l=q.length
   while(q.length&&q[0]<=s.turn)q.shift()
   if(l!==q.length){s.food[k]-=l-q.length;spoil.push(foods[k]+'×'+(l-q.length))}
 }
 if(spoil.length)msg+='（傷んだ'+spoil.join('・')+'を廃棄）'
 say(s,msg+'　体力'+sign(s.hp-h)+' / 満腹'+sign(s.full-f)+' / 満足度'+sign(b-s.stress),bite,found)
 if(s.hp<=0){
  // Use the conditions of the final action, before the weather and clock advanced.
  const climateCause=heatExtra>hotLoss?'暑さ':c.rain*.055>=exposure*16?'雨':c.hot?'暑さ':'寒さ'
  // A freezing night without firewood counts as cold.
  const damage=[['空腹',hunger],['水分不足',thirst],['満足度の低下',tension],[climateCause,weatherLoss+(climateCause==='寒さ'?frost:0)],...(climateCause==='寒さ'?[]:[['寒さ',frost]]),
   ['移動疲れ',effort],['転倒',fallLoss],['体調不良',illness],['濡れ',-soak.hp]]
  const causes=damage.filter(([,n])=>n>0).sort((a,b)=>b[1]-a[1]).map(([label])=>label)
  s.loss={day:Math.floor((s.turn-base.slots)/4)+1,period:(s.turn-base.slots)%4,causes}
  s.end='lost'
 }

 return true
}
// Run projections on an isolated copy so the same rules also cover distant
// trips, repetition, tool bonuses and nutrition. A preview must never draw a seed.
function estimate(s,op,i,local=false,target){
 const schedule=timing(s,op,i,local,target?.path),base=baseCost(s,op,i,local,schedule.minutes)
 const fixed={...schedule,slots:base.slots,injuryRisk:injuryRisk(s,op,i),hygiene:clamp(hygiene(s)-hygieneCost(s,op,i))-hygiene(s)}
 if(healthReason(s,op,i)||op==='tidy'&&tidyReason(s,i))return {...fixed,hp:0,stress:0,hygiene:0,unavailable:true}
 const care=careCost(s,calendar().minutes(s),schedule.minutes)
 const simple=!fixed.injuryRisk&&!base.slots&&!schedule.rhythm.hp&&!care.loss&&!care.stress
 const shortEstimate=()=>({...fixed,hp:base.hp?-base.hp:0,stress:Math.min(100-s.stress,base.stress)})
 if(op==='detour'||simple&&(op==='farm'&&i!=='till'||['gear','tidy','ladder','heat','kindle','outFire','boil','drink','torch','pour'].includes(op)))
  return shortEstimate()
 if(simple&&op==='cook'&&recipes[i]){
  const d=dish(s,i)
  if(!d.err)return shortEstimate()
 }
 const copy=structuredClone({...s,spots:undefined,queue:undefined,sandbox:undefined,log:[]})
 if(op==='farm'&&!copy.blessing)copy.blessing=-1
 const job=op==='quick'?shortJobs[i]:[op,i]
 // Share only immutable nearest-resource computations with the preview.
 if(!local&&job&&['wood','stone','mixed','bamboo'].includes(job[0])&&job[1]!==1&&!carry(s,...job)){
  materials(s,...job)
  if(localCache.has(s))localCache.set(copy,localCache.get(s))
 }
 if(!actAt(copy,op,i,target,local))return {...fixed,hygiene:0,hp:base.hp?-base.hp:0,stress:base.stress,unavailable:true}
 return {...fixed,slots:copy.turn-s.turn,hp:copy.hp-s.hp,stress:copy.stress-s.stress,hygiene:hygiene(copy)-hygiene(s)}
}
function sign(n){return (n>0?'＋':n<0?'−':'±')+Math.abs(n)}
// For places with their own scrap, such as the old road: adds n plates and
// returns a short line for the log. reclaim-ui.js tells the player.
const addIron=(s,n=1)=>reclaim?.add(s,'iron',n)||''
return {mugBonus,drinkGain,freshLife,walkUnit,actAt,restEffect,furnitureText,furnitureSet,restPlace,restBenefit,bestRating,tankCapacity,tripLitres,tooDark,fetchLitres,soaked,addIron,checkCold,partial,get part(){return part},settle,weary,vein,preserved,reserved,fireReason,savor,walkFree,primaryFood,quickYield,readyToRest,launderReason,drying,hang,dryingSpot,starter,gems,blizzard,blizzardAhead,heatRisk,hotSeasons,heirlooms,retireQuotas,caveSpot,roadside,panWater,upkeepWood,morningHunger,coldWinter,firewoodPerNight,winterPlan,yearDays,seasonDays,calendarDay,dateOf,dateLabel,seasonLeft,migrateCalendar,clearWaterworks,siteWork,comfort,timing,clockText,timberPlan,takeTimber,healthReason,injuryRisk,hygiene,hygieneCost,hygieneAfter,washReason,batheReason,dirty,plateFlies,flies,stale,elapseCare,portionGain,prepared,eating,eatingName,mealChoice,mealChoices,mealOrder,mealSource,tidyReason,leaveDish,weaving,weaveReport,processes,processError,spaOptions,spaPlan,spaNames,baseCost,workMinutes,durationText,timeLabel,estimate,shortJobs,shortName,quickReason,rainSound,rainRelief,pickAlong,recipeLevel,mealStress,carry,harvest,hasTent,countries,incident,incidentNames,incidentName,materials,distanceLabel,baitSpot,baitYield,season,seasons,inSeason,seasonFor,recipeVisible,patch,yieldAt,foodRegrowth,rations,ration,rationThreshold,portions,mealName,needsBoat,hazard,gear,hearth,fireShelter,fireCovered,rainOnFire,wetFire,rainy,checkWind,boilReason,waterDist,near,far,roles,furnitureRole,furnitureHeight,equipped,items,maps,foods,recipes,builds,periods,start,weather,protect,climate,sources,cost,dish,act,sign}
})()
if(typeof module!=='undefined')module.exports=Game
