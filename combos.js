'use strict'
// Pieces that do something extra when they stand together. To add one, add a
// row: nothing else needs to change. The game never lists these or says which
// pair did it (user's wish, Dec 31): the camper's behaviour is the only sign,
// so the texts here are for the developer's list (dev/combo-list.cjs).
//
// [id, group, anchor, needs, what the camper does, when, effect, amount, scene]
// - anchor and needs are the tags of nearby.js; 'seat*1.6' sets its own reach,
//   '=stool' names one piece. 'ground' means a spot beside the first need.
// - what: an act or a posture of lounge.js.
// - effect: calm 満足度, hp 体力, clean 清潔, full 満腹, water 水分, dry 濡れ, xp 経験.
//   All amounts are provisional.
const Combos=(()=>{
 const G=()=>typeof Game!=='undefined'?Game:require('./game.js')
 const N=()=>typeof Nearby!=='undefined'?Nearby:require('./nearby.js')
 const rows=[
  // 足元
  ['stool-feet','足元','seat',['=stool'],'feetup','rest','calm',1,'スツールに両足をのせて、足首を重ねる'],
  ['chest-feet','足元','seat',['=chest'],'onefoot','rest','calm',1,'木箱に片足だけかけて、ひざをゆらす'],
  ['low-feet','足元','seat',['lowtable'],'feetup','rest','calm',1,'お行儀わるく、座卓に足をのせる'],
  ['bench-feet','足元','back',['=bench'],'feetup','rest','hp',1,'背もたれに沈んで、ベンチに足をのばす'],
  ['spool-feet','足元','seat',['sidetable'],'onefoot','rest','calm',1,'丸太の小卓に、かかとをひっかける'],
  ['trunk-feet','足元','seat',['treasure*.5'],'feetup','rest','calm',2,'海賊の宝箱に足をのせて、船長気どり'],
  ['foot-bath','足元','seat',['footbath'],'dip','rest','hp',2,'座ったまま足湯。つま先がぱしゃぱしゃ動く'],
  ['stool-fire','足元','seat',['=stool','fire*2.4'],'toes','rest','dry',10,'スツールの足先を焚き火に向けて、つま先をあぶる'],
  ['throne-stool','足元','grand',['perch'],'feetup','rest','calm',2,'王様の椅子に足置きまでそろえて、ふんぞり返る'],
  // 椅子どうし
  ['two-seats','椅子どうし','seat',['partner'],'pat','rest','calm',1,'となりの空いた席をぽんぽんとたたく'],
  ['wide-seat','椅子どうし','wide',['partner*.4'],'sprawl','rest','hp',1,'長い席いっぱいに腕を広げる'],
  ['three-seats','椅子どうし','seat',['partner*2.2','partner*2.2'],'toast','rest','calm',2,'席が3つ。見えない仲間にカップを上げて乾杯'],
  ['ring-fire','椅子どうし','seat',['partner*2.2','fire*2.4'],'toast','rest','calm',2,'火を囲む席で、火に向かって乾杯'],
  ['rock-pair','椅子どうし','rocking',['partner'],'rockfast','rest','calm',1,'となりに席があると、揺り椅子をはりきってこぐ'],
  // 飲み物と置き場
  ['side-stool','飲み物','seat',['perch*.7'],'setcup','rest','water',2,'横のスツールにカップを置いて、また手に取る'],
  ['side-table','飲み物','seat',['table'],'setcup','rest','water',2,'机にカップを置いて、ひと息ついてからもう一口'],
  ['table-chin','飲み物','perch',['table'],'chin','rest','calm',1,'背もたれのない椅子だと、机にひじをついて頬づえ'],
  ['coffee-seat','飲み物','seat',['coffee'],'sniffcup','rest','calm',2,'淹れたてのコーヒーの香りを、飲む前にゆっくりかぐ'],
  ['coffee-books','飲み物','seat',['coffee','books'],'sipread','study','xp',1,'コーヒー片手に読書。飲む手が何度も止まる'],
  ['tea-seat','飲み物','seat',['tea'],'bowl','rest','calm',2,'茶わんを両手で包み、くるりと回してから飲む'],
  ['tea-bonsai','飲み物','ground',['bonsai','tea*2'],'bowl','rest','calm',2,'盆栽の前に正座して、しずかにお茶'],
  ['wine-fire','飲み物','seat',['wine','fire*2.4'],'swirl','rest','calm',2,'グラスをくるくる回して、火の色を透かして見る'],
  ['wine-table','飲み物','seat',['wine','table'],'swirl','meal','calm',1,'食卓でワイングラスを回す'],
  ['kettle-warm','飲み物','seat',['kettle'],'holdcup','rest','water',3,'湯気の立つカップを両手で抱えこむ'],
  ['fridge-seat','飲み物','seat',['fridge'],'iced','rest','water',3,'冷えた飲み物を、ほっぺたに当ててから飲む'],
  ['ice-shade','飲み物','seat',['ice','shade*2'],'icecone','rest','calm',2,'日陰でかき氷。急いで食べて、こめかみを押さえる'],
  ['toast-table','飲み物','seat',['toast','table'],'snackbite','meal','full',2,'机で焼きたてのパンをかじる'],
  ['nuts-seat','飲み物','seat',['nuts'],'snackbite','rest','full',1,'ひいた木の実を、つまんでは口へ'],
  ['jar-seat','飲み物','seat',['jars'],'snackbite','rest','full',1,'保存食の戸棚から、こっそり一つつまむ'],
  ['purifier-seat','飲み物','seat',['purifier'],'iced','drink','water',3,'きれいな水を一気に飲んで、ぷはっと息をつく'],
  // 火と明かり
  ['fire-seat','火と明かり','seat',['fire'],'warm','rest','dry',8,'座ったまま火に手をかざす'],
  ['fire-low','火と明かり','ground',['fire'],'warm','rest','dry',6,'火のそばの地面に座って、手をあたためる'],
  ['fire-stool','火と明かり','ground',['fire','=stool*2'],'roast','meal','calm',1,'スツールを荷物置きにして、地面に座って木の実をあぶる'],
  ['fire-chest','火と明かり','seat',['fire*2.4','box'],'roast','rest','full',2,'木箱からおやつを出して、串であぶる'],
  ['fire-box','火と明かり','ground',['fire','=chest*2.4'],'poke','rest','dry',6,'木箱のそばの火を、枝でつついて遊ぶ'],
  ['fire-tools','火と明かり','seat',['fire*2.4','bench-work*2.6'],'whittle','rest','calm',2,'火のそばで、小枝をナイフで削る'],
  ['stove-rock','火と明かり','rocking',['stove'],'nod','rest','hp',2,'薪ストーブの前で揺られて、うとうと'],
  ['light-books','火と明かり','seat',['light','books'],'readclose','study','xp',2,'ランタンの下で、本に顔を近づけて夜ふかし'],
  ['light-seat','火と明かり','seat',['light'],'moth','rest','calm',1,'夜、明かりに来た小さな虫を目で追う'],
  ['light-table','火と明かり','seat',['light','table'],'write','rest','calm',2,'ランタンの下の机で、日記を書く'],
  ['light-yarn','火と明かり','seat',['light','yarn'],'yarn','rest','calm',1,'明かりの下で、毛糸を巻く'],
  ['warm-blanket','火と明かり','soft',['warm'],'cocoon','rest','dry',10,'ふかふかの席とストーブで、毛布にすっぽりくるまる'],
  ['planet-soft','火と明かり','soft',['planet'],'stars','rest','calm',2,'席に沈みこんで、映した星を指でつなぐ'],
  // 音
  ['radio-seat','音','seat',['music'],'beat','rest','calm',1,'足先でリズムをとる'],
  ['radio-light','音','seat',['music','light'],'sway','rest','calm',2,'夜の明かりとラジオで、目を閉じて体をゆらす'],
  ['record-soft','音','soft',['record'],'conduct','rest','calm',2,'レコードに合わせて、指揮者のまね'],
  ['radio-water','音','seat',['music','fountain'],'sway','rest','calm',2,'水音と音楽がまざって、ゆっくり左右にゆれる'],
  ['drums-seat','音','seat',['drums'],'drum','rest','calm',1,'ひざをたたいて、ドラムのまね'],
  ['instr-seat','音','seat',['instrument'],'airplay','rest','calm',1,'楽器を見ながら、宙で指を動かす'],
  ['instr-audience','音','seat',['instrument','partner*2.2'],'clap','rest','calm',2,'客席みたいに並べると、拍手をする'],
  ['chimes-seat','音','seat',['chimes'],'listen','rest','calm',1,'風鈴が鳴るほうへ耳をかたむける'],
  ['chimes-breeze','音','seat',['chimes','breeze'],'fanface','rest','calm',2,'扇風機で鳴る風鈴。顔を風に当てて目を細める'],
  ['phone-seat','音','seat',['phone'],'call','rest','calm',1,'鳴らない黒電話の受話器を取って、うなずく'],
  ['radio-ground','音','ground',['music'],'beat','rest','calm',1,'音の近くの地面で、あぐらをかいて頭をゆらす'],
  // 緑と水
  ['flower-seat','緑と水','seat',['flower'],'sniff','rest','calm',1,'鉢の花に顔を寄せて、香りをかぐ'],
  ['flower-two','緑と水','seat',['flower','flower*2'],'petal','rest','calm',2,'花に囲まれると、花びらを一枚手のひらにのせる'],
  ['flower-table','緑と水','seat',['flower*1.8','table'],'sketch','rest','calm',2,'机で、花の絵を描く'],
  ['bonsai-seat','緑と水','seat',['bonsai'],'frame','rest','calm',1,'指で四角を作って、盆栽の枝ぶりをながめる'],
  ['field-seat','緑と水','seat',['field'],'proud','rest','calm',1,'畑を見わたして、腕を組んでうなずく'],
  ['field-water','緑と水','ground',['field','water*2.4'],'pour','field','hp',1,'タンクが近い畑で、しゃがんで水をやる'],
  ['field-compost','緑と水','ground',['field','compost*2.4'],'soil','field','calm',1,'堆肥の土をひとにぎりすくって、さらさら落とす'],
  ['glass-seat','緑と水','seat',['glasshouse'],'loupe','rest','calm',1,'温室の葉を、虫めがねでのぞく'],
  ['moss-light','緑と水','seat',['moss','light'],'loupe','rest','calm',2,'照らした苔を、虫めがねでじっくり'],
  ['fountain-seat','緑と水','seat',['fountain'],'splash','rest','calm',1,'噴水に手をのばして、しぶきを受ける'],
  ['fountain-flower','緑と水','seat',['fountain','flower*2'],'petal','rest','calm',2,'水辺の花びらを手のひらで受ける'],
  ['herb-seat','緑と水','seat',['herbs'],'sniffleaf','rest','calm',1,'干した山菜を一枚ちぎって、香りを確かめる'],
  ['breeze-soft','緑と水','soft',['breeze'],'fanface','rest','calm',1,'風に顔を向けて、あーと声を出す'],
  ['breeze-stool','緑と水','seat',['breeze','=stool'],'airfeet','rest','calm',2,'足をのせて、足の裏に風を当てる'],
  // 本と手仕事
  ['books-seat','本と手仕事','seat',['books'],'read','rest','calm',1,'本を開いて、ときどきページをめくる'],
  ['books-soft','本と手仕事','soft',['books'],'readnod','rest','hp',1,'ふかふかの席だと、読みながら寝てしまう'],
  ['books-stool','本と手仕事','seat',['books','=stool'],'readfeet','rest','calm',2,'足をのせて、ひざの上で本を読む'],
  ['books-fire','本と手仕事','seat',['books','fire*2.4'],'readclose','rest','calm',2,'火の明かりで読む。ときどき火のほうを見る'],
  ['desk-seat','本と手仕事','seat',['desk'],'write','rest','calm',1,'旅の記録を書いて、ペン先で考えこむ'],
  ['globe-seat','本と手仕事','seat',['globe'],'globe','rest','calm',1,'地球儀を回して、指で止める'],
  ['globe-ship','本と手仕事','seat',['globe*2','ship*2'],'spyglass','rest','calm',2,'丸めた手を望遠鏡にして、海を探す'],
  ['ship-seat','本と手仕事','seat',['ship'],'frame','rest','calm',1,'帆船を片目でながめて、大きさを測る'],
  ['easel-seat','本と手仕事','perch',['easel'],'paint','rest','calm',2,'スツールに腰かけて、筆を動かす'],
  ['easel-back','本と手仕事','back',['easel'],'frame','rest','calm',1,'背もたれにもたれて、絵の出来ばえを見る'],
  ['easel-flower','本と手仕事','seat',['easel','flower*2.4'],'paint','rest','calm',2,'花をモデルにして描く。何度も花を見る'],
  ['yarn-seat','本と手仕事','seat',['yarn'],'yarn','rest','calm',1,'毛糸をくるくる巻く'],
  ['yarn-rock','本と手仕事','rocking',['yarn'],'yarn','rest','calm',2,'揺り椅子で毛糸。おばあちゃんみたいになる'],
  ['clay-stool','本と手仕事','perch',['clay'],'knead','rest','calm',1,'粘土をこねて、小さなうつわの形にする'],
  ['mirror-seat','本と手仕事','seat',['mirror'],'groom','wash','calm',1,'鏡の前で髪と帽子を直して、決め顔'],
  ['boots-seat','本と手仕事','seat',['boots'],'polish','make','calm',1,'足を組んで、ブーツをみがく'],
  ['tools-seat','本と手仕事','seat',['bench-work'],'whittle','make','hp',1,'作業の合間に、木のさじを削る'],
  ['camera-seat','本と手仕事','seat',['camera'],'snap','rest','calm',1,'指でシャッターを切るまね'],
  ['camera-flower','本と手仕事','ground',['flower','camera*2.4'],'snap','rest','calm',2,'花の前に座りこんで、構図を探す'],
  // 遊び
  ['board-seat','遊び','seat',['boardgame'],'ponder','rest','calm',1,'あごに手を当てて長考し、一手指す'],
  ['board-two','遊び','seat',['boardgame','partner*2.4'],'gloat','rest','calm',2,'向かいに席があると、指したあとに得意げに腕を組む'],
  ['board-tea','遊び','seat',['boardgame','ledge*.7'],'setcup','rest','calm',1,'一手指しては、横に置いたお茶を飲む'],
  ['play-seat','遊び','seat',['play'],'cheer','rest','calm',1,'遊び場を見ながら、小さくガッツポーズ'],
  ['screen-seat','遊び','seat',['screen'],'watchtv','rest','calm',1,'画面に見入って、びくっとする'],
  ['screen-snack','遊び','seat',['screen','ledge*.7'],'popcorn','rest','calm',2,'横におやつを置いて、画面を見たまま手だけのばす'],
  ['screen-soft','遊び','wide',['screen'],'liewatch','rest','hp',2,'長い席なら、寝ころんで画面を見る'],
  ['videogame','遊び','ground',['videogame'],'gamepad','rest','calm',1,'あぐらでゲーム。体ごと曲がる'],
  ['treasure-ground','遊び','ground',['treasure'],'count','rest','calm',1,'宝箱の前に座って、金貨を指ではじく'],
  ['swing-flower','遊び','swing',['flower*2'],'petal','rest','calm',2,'ブランコで花びらを受けとめる'],
  // 寝る
  ['bed-books','寝る','bed',['books'],'liebook','sleep','calm',2,'寝ころんで本を読み、顔にのせて寝る'],
  ['bed-light','寝る','bed',['light'],'lieshadow','sleep','calm',1,'明かりで、手の影絵を作る'],
  ['bed-music','寝る','bed',['music'],'liebeat','sleep','calm',1,'寝たまま、つま先でリズムをとる'],
  ['bed-warm','寝る','bed',['warm'],'liewarm','sleep','hp',2,'毛布から足だけ出して、あたためる'],
  ['bed-stove','寝る','bed',['stove'],'liewarm','sleep','hp',2,'薪ストーブに足を向けて、ぬくぬく'],
  ['bed-flower','寝る','bed',['flower'],'liesmile','sleep','calm',1,'花の香りで、寝顔がゆるむ'],
  ['bed-clock','寝る','bed',['clock'],'lieclock','sleep','hp',1,'目覚ましに手をのばして、止めて、また寝る'],
  ['hammock-books','寝る','hammock',['books'],'liebook','rest','calm',2,'ハンモックで本を開き、そのまま顔にのせる'],
  ['hammock-stool','寝る','hammock',['ledge*1'],'liedangle','rest','water',2,'片手をたらして、横に置いた飲み物を探る'],
  ['hammock-music','寝る','hammock',['music'],'liebeat','rest','calm',1,'揺れながら、つま先でリズム'],
  ['hammock-breeze','寝る','hammock',['breeze'],'liesmile','rest','calm',2,'風に吹かれて、腕を頭の下に入れる'],
  ['hammock-fire','寝る','hammock',['fire*2.4'],'liestars','rest','dry',8,'焚き火のあたたかさを背中に、空をながめる'],
  // 屋根と天気
  ['tarp-seat','屋根と天気','seat',['cover'],'catchrain','rest','calm',1,'雨の日、屋根の外へ手を出して雨つぶを受ける'],
  ['tarp-coffee','屋根と天気','seat',['cover','coffee'],'rainsip','rest','calm',2,'屋根の下でコーヒーを抱えて、雨音に耳をすます'],
  ['tarp-ledge','屋根と天気','seat',['cover','ledge*.7'],'rainsip','rest','calm',1,'カップを横に置いて、雨音を聞く'],
  ['tarp-music','屋根と天気','seat',['cover','music'],'sway','rest','calm',1,'屋根の下、雨の音とラジオ'],
  ['tarp-chimes','屋根と天気','seat',['cover','chimes'],'listen','rest','calm',2,'雨と風鈴の音の両方に、かわるがわる耳を向ける'],
  ['tarp-soft-stool','屋根と天気','soft',['cover','=stool'],'nod','rest','hp',2,'屋根、ふかふかの席、足置き。3つそろうと必ず寝る'],
  ['parasol-iced','屋根と天気','seat',['=RFparasol','ice*2.4'],'icecone','rest','calm',2,'パラソルの下は、もう海辺'],
  ['deck-lie','屋根と天気','ground',['deck','flower*2'],'lieleg','rest','hp',1,'花のある板の間に、大の字'],
  ['wall-back','屋根と天気','ground',['wall'],'gback','rest','hp',1,'丸太の壁にもたれて、足を投げ出す'],
  ['house-rug','屋根と天気','ground',['inside','warm*2.4'],'lieleg','rest','hp',2,'あたたかい室内の床に、ごろん'],
  // 家事
  ['laundry-fire','家事','ground',['laundry','fire*2.6'],'fold','wash','clean',2,'火のそばで乾いた服を、ひざの上でたたむ'],
  ['laundry-breeze','家事','ground',['laundry','breeze*2.6'],'fold','wash','clean',2,'風でふくらむ洗濯物を、おさえながらたたむ'],
  ['laundry-seat','家事','seat',['laundry'],'fold','wash','calm',1,'座って洗濯物をたたみ、さいごに顔をうずめる'],
  ['sink-mirror','家事','sink',['mirror*2.4'],'groom','wash','clean',3,'洗ったあと、鏡で前髪をととのえる'],
  ['sink-water','家事','sink',['water*2.4'],'splash','wash','clean',2,'水場が近いので、もう一度すすぐ'],
  ['bath-seat','家事','bath',['partner*2.4'],'fanface','rest','hp',2,'湯上がりの席で、顔をあおぐ'],
  ['bath-fridge','家事','bath',['fridge*2.6'],'iced','rest','water',4,'湯上がりの一杯を、腰に手を当てて'],
  ['kitchen-table','家事','kitchen',['table*2.4'],'snackbite','meal','full',2,'できたてをつまみ食い'],
  ['kitchen-herbs','家事','kitchen',['herbs*2.4'],'sniffleaf','meal','calm',1,'干した香草をちぎって、料理にぱらり'],
  ['kitchen-water','家事','kitchen',['water*2.4'],'splash','meal','water',2,'すぐ水がくめて、料理しながら一口'],
  ['work-box','家事','bench-work',['box*2.6'],'proud','make','hp',2,'材料箱が近くて、満足そうに仕上がりを見る'],
  ['work-light','家事','bench-work',['light*2.4'],'frame','make','calm',1,'手元が明るくて、仕上がりを光にかざす'],
  ['work-seat','家事','bench-work',['partner'],'whittle','make','hp',1,'座って作業。足がぶらぶら'],
  ['work-music','家事','bench-work',['music'],'beat','make','calm',1,'鼻歌まじりに作業する'],
  // リクライニングチェア、編みマット、パーテーション (Jan 1)
  ['recline-fire','火と明かり','recline',['fire*2.4'],'nod','rest','hp',2,'背をたおして火のあたたかさに包まれ、こくりこくり'],
  ['recline-stars','火と明かり','recline',['light*2.6'],'stars','rest','calm',2,'背もたれをいちばんたおして、明かりの向こうの星を数える'],
  ['recline-book','本と手仕事','recline',['books'],'readnod','rest','hp',1,'たおした背もたれで本を読み、そのまま寝息'],
  ['recline-mat','足元','recline',['mat*.3'],'beat','rest','calm',1,'編みマットにはだしの足をのせて、足の指をにぎにぎ'],
  ['tarp-recline','屋根と天気','recline',['cover'],'listen','rest','calm',2,'タープの下で背をたおし、雨音を聞きながら目を閉じる'],
  ['recline-screen','屋根と天気','recline',['partition*.8'],'nod','rest','hp',2,'ついたてで風と人目をさえぎって、ぐっすり昼寝'],
  ['mat-seat','足元','seat',['mat*.3'],'beat','rest','calm',1,'はだしの足を、編んだマットの上でもぞもぞさせる'],
  ['mat-fire','火と明かり','ground',['mat','fire*1.8'],'warm','rest','dry',6,'編みマットに座りこんで、火に手をかざす'],
  ['mat-bed','家事','ground',['mat','bed*.8'],'stretch','wash','clean',1,'寝床の前のマットで足の泥を落としてから、のびをひとつ'],
  ['mat-two','足元','ground',['mat','mat*1.2'],'lieleg','rest','hp',1,'マットを2枚並べると、ごろんと寝ころぶ'],
  ['screen-bath','家事','bath',['partition*1.2'],'fanface','rest','calm',2,'ついたての陰で湯上がり。人目を気にせず、のびのび顔をあおぐ'],
  ['screen-fire','火と明かり','seat',['partition*1','fire*2.4'],'warm','rest','dry',6,'ついたてが風をよけて、火のぬくもりが逃げない']
 ].map(([id,group,at,need,act,on,stat,n,scene])=>({id,group,at,need,act,on,stat,n,scene}))
 const statName={calm:'満足度',hp:'体力',clean:'清潔',full:'満腹',water:'水分',dry:'濡れ−',xp:'経験'}
 // One day's worth, so no single layout is the answer: each pairing works once
 // a day, an action takes two at most, and every meter has its own daily cap.
 const perAction=2,daily={calm:5,hp:4,clean:4,full:4,water:6,dry:20,xp:3}
 const group={rest:'rest',moment:'rest',spa:'rest',eat:'meal',wash:'wash',rinse:'wash',launder:'wash',bathe:'wash',
  study:'study',sleep:'sleep',process:'make',gear:'make',maintain:'make',farm:'field',drink:'drink',boil:'drink'}
 const chore=new Set(['fridge','washer','vacuum','iron','hairDryer','computer','sewingMachine','purifier','dehydrator','sealer','dehumidifier','growLamp','sprinkler','wormBin'])
 function occasion(op,i){
  if(op==='device'){const [k,dish]=String(i).split(':');return dish!=null?'meal':chore.has(k)?null:'rest'}
  if(op==='cellar')return ['wineDrink','coffeeBrew','smokeEat'].includes(i)?'rest':null
  return group[op]||null
 }
 // The pairings one piece takes part in as the anchor.
 function at(s,anchor,all=N().plan(s),near=N().around(s,anchor,all)){
  const out=[]
  for(const c of rows){
   if(c.at==='ground'||!anchor.type||!N().is(anchor,c.at))continue
   const used=N().match(near,c.need)
   if(used)out.push({...c,used})
  }
  return out
 }
 // Pairings enjoyed on the ground: the first need is the piece sat beside.
 function beside(s,first,all=N().plan(s)){
  const near=[{p:first,gap:0},...N().around(s,first,all)],out=[]
  for(const c of rows){
   if(c.at!=='ground')continue
   const [head,...rest]=c.need
   if(head==='deck'||head==='inside'){
    if(!near.some(n=>head==='deck'?n.deck:n.inside))continue
    const used=N().match(near,c.need);if(used)out.push({...c,used})
   }else if(N().is(first,head.split('*')[0])){
    const used=N().match(near.slice(1),rest);if(used)out.push({...c,used:[near[0],...used]})
   }
  }
  return out
 }
 // Everything standing together in the camp. Worked out again only when the
 // furniture changes: reservations and previews ask many times a second.
 let memoKey,memo=[]
 function all(s){
  if(!s.layout?.length)return []
  const key=JSON.stringify([s.site?.seed,s.site?.terrace,s.spotId||0,s.tentAt,s.built?.length,s.layout.map(p=>[p.type,p.x,p.z,p.r,p.role,p.cw,p.cd,p.blocks?.length])])
  if(key===memoKey)return memo
  const plan=N().plan(s),seen=new Set(),out=[]
  for(const p of plan){
   const near=N().around(s,p,plan)
   for(const c of [...at(s,p,plan,near),...beside(s,p,plan)])if(!seen.has(c.id)){seen.add(c.id);out.push(c)}
  }
  memoKey=key;memo=out
  return out
 }
 // Called once after an action has succeeded (game.js act). Returns the words
 // for the diary: only that it felt good and by how much, never why.
 function enjoy(s,op,i){
  const when=occasion(op,i)
  if(!when||s.end)return ''
  const d=G().calendarDay(s),book=s.cosy?.d===d?s.cosy:{d,used:[],sum:{}}
  const ready=all(s).filter(c=>c.on===when&&!book.used.includes(c.id)&&(book.sum[c.stat]||0)<daily[c.stat])
  if(!ready.length)return ''
  // A different pairing leads each time, not always the strongest.
  const turn=(book.used.length*7+d*3+(s.turn%4)*5)%ready.length
  const picked=[...ready.slice(turn),...ready.slice(0,turn)].slice(0,perAction),gains={}
  for(const c of picked){
   // Getting up early keeps only the share already rested.
   const n=Math.min(Math.round(c.n*(G().part??1)),daily[c.stat]-(book.sum[c.stat]||0))
   if(n<=0)continue
   const got=apply(s,c.stat,n,op,i)
   book.used.push(c.id)
   if(!got)continue
   book.sum[c.stat]=(book.sum[c.stat]||0)+got;gains[c.stat]=(gains[c.stat]||0)+got
  }
  s.cosy=book
  const note=Object.entries(gains).map(([k,n])=>statName[k]+(k==='dry'?'':'＋')+n).join(' ・ ')
  return note?' ・ 居心地がいい　'+note:''
 }
 const clamp=v=>Math.max(0,Math.min(100,v))
 function apply(s,stat,n,op,i){
  const before=stat==='calm'?s.stress:stat==='dry'?s.wet:0
  if(stat==='calm'){
   // Harder to raise when already high, but a good corner is felt up to 90.
   s.stress=G().settle(s.stress,-n);if(s.stress===before&&n>0&&before>10)s.stress--
   return Math.max(0,before-s.stress)
  }
  if(stat==='dry'){s.wet=Math.max(0,(s.wet||0)-n);return before-s.wet}
  if(stat==='xp'){
   const k=op==='study'?i:null,sk=typeof Skills!=='undefined'?Skills:require('./skills.js')
   return k!=null&&sk.level(s,k)<sk.maxLevel?(sk.learn(s,k,n),n):0
  }
  const key={hp:'hp',clean:'hygiene',full:'full',water:'hydration'}[stat]
  if(key==='hygiene'&&!Number.isFinite(s.hygiene))return 0
  const old=s[key];s[key]=clamp(old+n);return s[key]-old
 }
 return {rows,statName,daily,perAction,at,beside,all,enjoy,occasion}
})()
if(typeof module!=='undefined')module.exports=Combos
