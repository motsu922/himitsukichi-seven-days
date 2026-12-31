'use strict'
// 趣味 (user's ask, Dec 31). The game notices what the player keeps doing and
// asks whether to make it the camper's hobby; only a yes sets it. There is one
// hobby at a time. It shapes what the camper does by themselves and gives one
// lighter moment a day. It never adds comfort points. All numbers provisional.
const Hobby=(()=>{
 const game=()=>typeof Game!=='undefined'?Game:require('./game.js')
 const skills=()=>typeof Skills!=='undefined'?Skills:require('./skills.js')
 // One entry per hobby. To add another, add an entry here, its picture in
 // hobby-ui.js and its words in hobby-locale.js. Only name, like, need, self,
 // gift and one way to notice it (taste, photo or craft) are required.
 //  need     counts within ten days before the question comes
 //  taste    does this chosen action count? (op, i, camp before it) => 0, 1, 2
 //  photo    does a picture of this album subject count?
 //  craft    does this furniture work count?
 //  history  has this save a long record of it already?
 //  begin    the hobby itself: called before an action, truthy when it is one
 //  end      afterwards: false when it came to nothing, else {fresh}
 //  wish     what the camper wants to do by themselves (see wishes)
 //  moment   the watching moment (memories.js) that fills its notebook
 const mushroom=i=>i===15||i>=27&&i<=33
 const defs={
  cook:{name:'料理研究',like:'新しい料理づくり',need:6,
   self:'まだ作っていない料理の材料を集めて、作る。雨の日は料理を学ぶ',gift:'初めて作る料理は、料理の経験が＋10',
   // The first ten dishes are only learning to eat. More after that is a taste.
   taste:(op,i,s)=>Number(op==='savor'||op==='study'&&i===6||op==='cook'&&dishes(s).size>=10&&!dishes(s).has(i)),
   history:s=>dishes(s).size>=20,study:6,
   begin:(s,op,i)=>(op==='cook'||op==='savor')&&!dishes(s).has(i),
   end:s=>({fresh:true,extra:skills().learn(s,6,10).note}),
   wish(add,s){
    const next=research(s)
    if(next)for(const [op,i] of next.jobs)add(op,i,58,'「'+next.name+'」の材料を探そう')
   },
   progress:s=>[dishes(s).size,game().recipes.length,'作った料理']},
  bug:{name:'虫博士',like:'虫の図鑑集め',need:6,self:'1日1回、虫を探して観察する。夜の虫を待つ日もある',gift:'基地や森に虫がよく現れ、珍しい虫も増える',
   photo:id=>id.startsWith('bug-'),moment:12,prefix:'bug-',view:'虫の観察',about:'草むらや木の根元をのぞく',go:'虫を探しに行こう',lamp:true},
  plant:{name:'木花の図鑑集め',like:'木花の図鑑集め',need:6,self:'1日1回、草花を観察する',gift:'珍しい花が見つかりやすい',
   photo:id=>id.startsWith('flora-')||id.startsWith('tree-'),moment:13,prefix:'flora-',view:'草花の観察',about:'足もとの草花をじっくり見る',go:'草花を観察しに行こう'},
  shroom:{name:'キノコ博士',like:'きのこ集め',need:6,self:'1日1回、きのこを探して観察する',gift:'きのこを採ると1つ多く採れる',
   taste:(op,i)=>Number(op==='forage'&&mushroom(i)),
   photo:id=>id.startsWith('fungus-')||id.startsWith('slime-'),moment:14,prefix:'fungus-',view:'きのこの観察',about:'朽ち木や落ち葉の下をのぞく',go:'きのこを探しに行こう'},
  fish:{name:'釣り名人',like:'釣り',need:8,self:'自分でエサを用意して、釣りに行く',gift:'珍しい魚がかかりやすく、釣れなくても落ち込まない',
   taste:(op,i)=>Number(op==='get'&&i===2),history:s=>(s.fishCount||0)>=12,study:2,
   begin:(s,op,i)=>op==='get'&&i===2&&{seen:Object.keys(s.fishBook||{}).length},
   end:(s,p)=>!!s.lastAttempt?.success&&{fresh:Object.keys(s.fishBook||{}).length>p.seen},
   wish(add,s,{since,eager}){
    if(game().hazard(s).river||(s.food[4]||0)>=6&&since<2&&!eager)return
    s.worms>0?add('get',2,58,'釣りに行こう'):add('worms',0,58,'釣りのエサを探そう')
   },
   progress:s=>{const own=book().catalog.filter(f=>f.map===s.map);return [own.filter(f=>s.fishBook?.[f.id]).length,own.length,'魚図鑑']}},
  hunt:{name:'狩りの達人',like:'狩り',need:8,self:'肉が減ると、自分から獣道へ出かける',gift:'狩りの成功率＋5%。逃げられても落ち込みにくい',
   taste:(op,i)=>Number(op==='get'&&i===3),study:3,
   begin:(s,op,i)=>op==='get'&&i===3,
   end:s=>!!s.lastAttempt?.success&&(s.hunted=(s.hunted||0)+1,{}),
   wish(add,s,{since,eager}){if((s.food[5]||0)<4&&since>=(eager?0:2)&&s.hp>55)add('get',3,58,'獣道へ狩りに行こう')},
   progress:s=>[s.hunted||0,0,'趣味の狩りの成功']},
  gem:{name:'宝石ハンター',like:'宝石探し',need:6,self:'10日に1回、洞窟や川へ宝石を探しに行く（ツルハシか砂金皿があるとき）',gift:'宝石や砂金を探すときの疲れと満足度の下がり方が半分',
   taste:op=>Number(op==='mine'||op==='pan'),history:s=>Object.values(s.gems||{}).reduce((a,b)=>a+b,0)>=8,
   begin:(s,op)=>op==='mine'||op==='pan',end:()=>({}),
   wish(add,s,{day,since,eager}){
    if(since<10&&!eager)return
    // Alternate the cave and the river when both tools are ready.
    const g=game(),cave=s.bag.includes(15)&&g.caveSpot(s),pan=s.bag.includes(16)&&!g.hazard(s).river
    if(cave)add('mine',0,pan&&day%2?56:58,'宝石を探しに行こう')
    if(pan)add('pan',0,57,'砂金を探しに行こう')
   },
   progress:s=>[['ruby','amethyst','crystal','goldFigure'].filter(k=>s.gems?.[k]).length,4,'宝石の種類']},
  diy:{name:'DIY好き',like:'ものづくり',need:6,self:'木材に余裕があると、板材を作りためる。雨の日はDIYを学ぶ',gift:'製材や素材の加工が2割早い',
   // Building a camp is everyone's work. Designing one's own furniture, the
   // day's repairs and studying the craft are what tell a maker apart.
   taste:(op,i)=>Number(op==='study'&&i===4),
   craft:(s,{mode,piece,pieces})=>mode==='assemble'?2*(pieces||[piece]).filter(p=>p?.type==='custom').length:s.repairDay===today(s)?0:(s.repairDay=today(s),1),
   study:4,begin:(s,op)=>op==='process',end:()=>({}),
   wish(add,s){
    const plan=game().winterPlan(s),keep=plan&&(plan.winter||plan.until<=game().seasonDays)?plan.need+4:10
    if(!skills().raining(s)&&s.wood>=keep&&(s.lumber||0)<20)add('process',3,57,'板材を作りためておこう')
   },
   progress:s=>[(s.layout||[]).filter(p=>p.type==='custom').length,0,'オリジナル家具']}
 }
 const keys=Object.keys(defs)
 for(const k of keys)defs[k].icon='hobby'+k[0].toUpperCase()+k.slice(1) // camp-icons.js
 const book=()=>typeof FishBook!=='undefined'?FishBook:require('./fish.js')
 const span=10,headStart=4,quietDays=20,gapDays=5,settleDays=10,lead=3,relief=8,discovery=4
 const of=s=>s&&Object.hasOwn(defs,s.hobby)?s.hobby:''
 const today=s=>game().calendarDay(s)

 // ---- What the camper can note down. Same IDs as the photo album.
 // [id, map, hours (D daylight, T evening, N night), seasons, rare]. The lists
 // follow insects.js and botany.js; dev/hobby.cjs checks that they still match.
 const bugs=[
  ['white',0,'DT','012'],['swallow',0,'D','012'],['chestnut',0,'D','012',1],['peacock',0,'DT','0123',1],['moon',0,'TN','01',1],
  ['red',0,'DT','12'],['skimmer',0,'D','12'],['gold',0,'DT','12',1],['honey',0,'D','012'],['carpenter',0,'DT','012'],
  ['firefly',0,'TN','1'],['rhino',0,'TN','1'],['stag',0,'TN','1',1],['lady',0,'DT','0123'],['jewel',0,'D','1',1],
  ['longhorn',0,'DTN','12'],['mantis',0,'DT','12'],['locust',0,'DT','12'],['cricket',0,'TN','12'],
  ['snow',2,'DTN','0123'],['ulysses',1,'D','0123'],['lacewing',1,'D','0123'],['flutterer',1,'DT','0123'],
  ['morpho',3,'D','0123'],['owl',3,'T','0123',1],['orchid',3,'D','0123'],['rosalia',0,'D','1',1],['hawk',0,'DT','12'],['copper',0,'D','01'],
  ['birdwing',1,'D','0123'],['weaver',1,'DT','0123'],['hercules',1,'TN','0123',1],
  ['boreus',2,'DT','0123'],['gnat',2,'DT','0123'],['chionea',2,'DTN','0123',1],
  ['leafcutter',3,'DTN','0123'],['erato',3,'D','0123'],['lantern',3,'TN','0123',1]]
 const plants=[
  ['fern',0,'DT','0123'],['balloon',0,'DT','12'],['bell',0,'DT','1'],['lily',0,'DT','1',1],['aster',0,'DT','2'],['dandelion',0,'DT','0'],
  ['daylily',0,'DT','1'],['ichige',0,'DT','03'],['katakuri',0,'DT','0',1],['reed',0,'DT','12'],['iris',0,'DT','1'],['arum',0,'DT','03',1],
  ['nirinso',0,'DT','0'],['goatfoot',1,'DT','0123'],['seahibiscus',1,'DT','0123'],['riverlily',1,'DT','0123',1],['nest',1,'DT','0123'],
  ['lichen',2,'DT','0123'],['lingon',2,'DT','0123'],['heliconia',3,'DT','0123',1],['maidenhair',3,'DT','0123'],['goeppertia',3,'DT','0123'],
  ['trillium',0,'DT','0'],['silverdragon',0,'DT','01',1],['shiragami',0,'DT','1',1],['curcuma',1,'DT','01'],['tacca',1,'DT','0123'],
  ['fungusroot',1,'DT','0123',1],['twinflower',2,'DT','2'],['sundew',2,'DT','2'],['butterwort',2,'DT','2',1],['spiralginger',3,'DT','0'],
  ['elliptica',3,'DT','0123'],['helosis',3,'DT','2',1]]
 const shrooms=[...['shiitake','nameko','hiratake','maitake','enoki','shimeji'].map(id=>[id,0,'DT','0123']),['kikurage',0,'DT','0123'],
  ...['tamagotake','benitengu','tsukiyo','murasakishimeji'].map(id=>[id,0,'DT','0123']),['matsutake',0,'DT','0123',1],
  ...['wolf','rust','ash'].map(id=>[id,0,'DT','012',1]),...[1,3].flatMap(map=>['kikurage','bracket'].map(id=>[id,map,'DT','0123']))]
 const lists={bug:bugs,plant:plants,shroom:shrooms}
 const names={
  white:'モンシロチョウ',swallow:'キアゲハ',chestnut:'アサギマダラ',peacock:'クジャクチョウ',moon:'オオミズアオ',red:'アキアカネ',skimmer:'シオカラトンボ',gold:'オニヤンマ',honey:'ニホンミツバチ',carpenter:'クマバチ',firefly:'ゲンジボタル',rhino:'カブトムシ',stag:'ミヤマクワガタ',lady:'ナナホシテントウ',jewel:'ヤマトタマムシ',longhorn:'ゴマダラカミキリ',mantis:'オオカマキリ',locust:'トノサマバッタ',cricket:'エンマコオロギ',snow:'カワゲラの仲間',ulysses:'オオルリアゲハ',lacewing:'レッドレースウイング',flutterer:'グラフィックフラッタラー',morpho:'ヘレノールモルフォ',owl:'フクロウチョウの仲間',orchid:'シタバチの仲間',rosalia:'ルリボシカミキリ',hawk:'ホシホウジャク',copper:'ミヤマカワトンボ',birdwing:'ケアンズトリバネアゲハ',weaver:'ツムギアリ',hercules:'ヘラクレスサン',boreus:'ユキシリアゲムシの仲間',gnat:'ガガンボダマシの仲間',chionea:'ユキガガンボの仲間',leafcutter:'ハキリアリの仲間',erato:'エラトドクチョウ',lantern:'ユカタンビワハゴロモ',
  fern:'イノデ',balloon:'キキョウ',bell:'ホタルブクロ',lily:'ヤマユリ',aster:'ノコンギク',dandelion:'タンポポ',daylily:'ニッコウキスゲ',ichige:'キクザキイチゲ',katakuri:'カタクリ',reed:'ガマ',iris:'カキツバタ',arum:'ミズバショウ',nirinso:'ニリンソウ',goatfoot:'グンバイヒルガオ',seahibiscus:'オオハマボウ',riverlily:'リバーリリー',nest:'シマオオタニワタリ',lichen:'トナカイゴケ',lingon:'コケモモ',heliconia:'ヘリコニア・アクミナタ',maidenhair:'アジアンタム・トメントスム',goeppertia:'カラテア・パナメンシス',trillium:'エンレイソウ',silverdragon:'ギンリョウソウ',shiragami:'シラガミクワガタ',curcuma:'ケープヨーク・リリー',tacca:'ポリネシア・アロールート',fungusroot:'バラノフォラ・フンゴサ',twinflower:'リンネソウ',sundew:'モウセンゴケ',butterwort:'ムシトリスミレ',spiralginger:'コスツス・スピラリス',elliptica:'カラテア・エリプティカ',helosis:'ヘロシス・カイエンネンシス',
  shiitake:'シイタケ',nameko:'ナメコ',hiratake:'ヒラタケ',maitake:'マイタケ',enoki:'エノキタケ',shimeji:'ブナシメジ',kikurage:'キクラゲ',tamagotake:'タマゴタケ',benitengu:'ベニテングタケ',tsukiyo:'ツキヨタケ',murasakishimeji:'ムラサキシメジ',matsutake:'マツタケ',bracket:'ヒイロタケの仲間',wolf:'マメホコリの仲間',rust:'サビムラサキホコリ',ash:'シロウツボホコリ'}
 // The watching moments (memories.js), by index, and the notebook each fills.
 const watchers=keys.filter(k=>defs[k].moment).map(k=>({k,i:defs[k].moment,name:defs[k].view,about:defs[k].about}))
 const watcher=i=>watchers.find(w=>w.i===i)
 const notes=(s,k)=>s.fieldBook?.[k]||{}
 function local(s,k){
  const hour='DDTN'[s.turn%4],season=String(game().season(s))
  return lists[k].filter(([,map,hours,when])=>map===s.map&&hours.includes(hour)&&when.includes(season))
 }
 // Everything this map can offer over the year, and how much of it is noted.
 function collected(s,k){
  const all=lists[k].filter(e=>e[1]===s.map),own=notes(s,k)
  return [all.filter(e=>own[e[0]]).length,all.length]
 }
 function watchReason(s,i){
  const {k}=watcher(i)
  if(of(s)!==k)return '趣味が「'+defs[k].name+'」のとき'
  if(!lists[k].some(e=>e[1]===s.map))return 'この土地では見つからない'
  return local(s,k).length?'':s.turn%4===3?'朝を待とう':'今は見つからない'
 }
 // The rare flowers of a map and season, for botany.js.
 const rare=(map,season)=>plants.filter(e=>e[1]===map&&e[4]&&e[3].includes(String(season))).map(e=>'flora-'+e[0])
 function chance(s,salt){
  let n=Math.imul((s.eventSeed||0)^salt,0x9e3779b1)^Math.imul(s.turn+1,0x85ebca6b)^Math.imul((s.clockMinutes||0)+1,0xc2b2ae35)
  n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b)
  return ((n^(n>>>16))>>>0)/4294967296
 }
 // The same camp and hour always meet the same creature, so a preview or a
 // reload cannot reroll it. New ones turn up twice as readily.
 function meet(s,k){
  const own=notes(s,k),pool=local(s,k).map(e=>[e[0],(e[4]?.15:1)*(own[e[0]]?1:2)])
  let left=chance(s,0x6e6f7465+defs[k].moment)*pool.reduce((n,e)=>n+e[1],0)
  return (pool.find(e=>(left-=e[1])<0)||pool.at(-1))?.[0]
 }
 function note(s,k,id){
  s.fieldBook??={};const own=s.fieldBook[k]??={},fresh=!own[id]
  own[id]=(own[id]||0)+1
  return fresh
 }
 function watched(s,i){
  const {k}=watcher(i),id=meet(s,k),fresh=note(s,k,id),[n,all]=collected(s,k)
  s.lastNote={k,id,fresh,turn:s.turn}
  return names[id]+(fresh?'　初めて記録！ ノート '+n+' / '+all:'　'+notes(s,k)[id]+'回目')
 }

 // ---- Cooking: every dish made, this run's meals plus those carried over.
 function dishes(s){
  const set=new Set(s.dishBook||[])
  for(const id of s.meals||[])if(Number.isInteger(id)&&id>=0)set.add(id)
  return set
 }
 // The next dish to try: known level, never made, and every missing
 // ingredient can be picked, fished or hunted around here at this season.
 function research(s){
  const g=game(),made=dishes(s),level=skills().level(s,6),near=g.sources(s),season=g.inSeason(s)
  let best=null
  g.recipes.forEach(([name,needs],i)=>{
   if(made.has(i)||g.recipeLevel(i)>level)return
   const jobs=[]
   for(const [key,n] of Object.entries(needs)){
    const id=+key
    // Tins and prized mushrooms stay the player's choice.
    if(id===6||id===15)return
    if((s.food[id]||0)>=n)continue
    const trip=near.findIndex(src=>id in src)
    if(trip>=0)jobs.push(trip===2&&!(s.worms>0)?['worms',0]:['get',trip])
    else if(season.includes(id))jobs.push(['forage',id])
    else return
   }
   const score=jobs.length*10+g.recipeLevel(i)
   if(!best||score<best.score)best={i,name,jobs,score}
  })
  return best
 }

 // ---- The pleasure itself, called around Game.act.
 // One hobby moment a day eases stress; new finds ease a little more.
 function before(s,op,i){
  const k=of(s),d=defs[k]
  if(!k)return null
  const state=d.moment?op==='moment'&&i===d.moment:d.begin?.(s,op,i)
  return state?{k,...(typeof state==='object'?state:null)}:null
 }
 function after(s,p){
  if(!p||s.end)return
  const d=defs[p.k],done=d.moment?{fresh:!!s.lastNote?.fresh}:d.end(s,p)
  if(done)enjoy(s,!!done.fresh,done.extra||'')
 }
 function enjoy(s,fresh,extra=''){
  const day=today(s),first=s.hobbyDay!==day,was=s.stress
  s.hobbyDay=day
  s.stress=game().settle(s.stress,-(first?relief:0)-(fresh?discovery:0))
  if(first||fresh)s.log[0]+=' ・ 趣味の時間'+(was>s.stress?'で満足度＋'+(was-s.stress):'')+extra
 }
 // Searching for gems tires a gem hunter half as much. It never finds more:
 // gems are worth comfort points, and no hobby may be the one that wins.
 const ease=(s,op)=>(op==='mine'||op==='pan')&&of(s)==='gem'?.5:1

 // ---- What the camper wants to do by themselves (will.js, the thought bubble).
 // eager: the おまかせ policy 趣味 goes on after today's hobby time is over.
 function wishes(s,eager=false){
  const k=of(s),d=defs[k]
  if(!k||s.end)return []
  const day=today(s),since=s.hobbyDay==null?99:day-s.hobbyDay,night=s.turn%4===3,list=[]
  if(!since&&!eager)return []
  const add=(op,i,score,why)=>list.push({job:[op,i],score,why})
  if(d.moment){
   // Every third day the insect lover waits up for the night's visitors.
   const wait=d.lamp&&day%3===2&&lists[k].some(e=>e[1]===s.map&&e[2]==='TN'&&e[3].includes(String(game().season(s)))&&!notes(s,k)[e[0]])
   if(!watchReason(s,d.moment)&&(night||eager||!wait))add('moment',d.moment,night?86:58,night?'夜の虫を観察したい':d.go)
  }else if(!night)d.wish?.(add,s,{day,since,eager})
  return list
 }
 const loves=(s,[op,i])=>!!before(s,op,i)
 // What the camper studies on a rainy day (will.js).
 const studies=s=>defs[of(s)]?.study

 // ---- Noticing what the player likes. Only things they chose count: the
 // caller leaves out 自律 and the おまかせ schedule.
 const taste=(op,i,s)=>keys.map(k=>[k,defs[k].taste?.(op,i,s)||0]).filter(e=>e[1])
 const photo=id=>keys.find(k=>defs[k].photo?.(id))||''
 const history=(s,k)=>!!defs[k].history?.(s)
 function count(s,k){
  const from=today(s)-span
  return (s.taste||[]).reduce((n,x)=>n+(x.d>from&&x[k]||0),0)
 }
 function days(s,k){
  const from=today(s)-span
  return (s.taste||[]).filter(x=>x.d>from&&x[k]).length
 }
 // Camps with a long record start four steps in, so the question comes after
 // a couple more of the same, never the moment an old save is opened.
 function tally(s,k,past=history(s,k),n=1){
  if(!s||!defs[k]||!n)return
  const d=today(s)
  s.taste=(s.taste||[]).filter(x=>x.d>d-span)
  const at=day=>{let row=s.taste.find(x=>x.d===day);if(!row){row={d:day};s.taste.push(row);s.taste.sort((a,b)=>a.d-b.d)}return row}
  if(!s.tasteSeen?.[k]){
   s.tasteSeen={...s.tasteSeen,[k]:1}
   if(past){const row=at(d-1);row[k]=(row[k]||0)+headStart}
  }
  const row=at(d);row[k]=(row[k]||0)+n
 }
 // Called once the action has been committed. auto: chosen by the game.
 function acted(prior,s,op,i,auto,target){
  if(op==='maintain')return crafted(s,target||{})
  if(!auto)for(const [k,n] of taste(op,i,prior))tally(s,k,history(prior,k),n)
 }
 // Furniture work is always the player's own choice.
 function crafted(s,target){
  if(s.end)return
  for(const k of keys)tally(s,k,false,defs[k].craft?.(s,target)||0)
  if(!defs[of(s)]?.craft)return
  s.log.unshift('ものづくりを楽しんだ');s.log.length=Math.min(60,s.log.length)
  enjoy(s,target.mode==='assemble'&&(target.pieces||[target.piece]).some(p=>p?.type==='custom'))
 }
 // A picture for the album: a taste, today's hobby moment and a notebook line.
 // The same subject counts once a day.
 function pictured(s,id,past=false){
  const k=photo(id)
  if(!s||s.end||!k)return false
  const d=today(s)
  if(s.pictured?.d!==d)s.pictured={d,ids:[]}
  if(s.pictured.ids.includes(id))return false
  s.pictured.ids.push(id)
  tally(s,k,past)
  const name=id.replace(/^(bug|flora|fungus|slime)-/,'')
  const fresh=!id.startsWith('tree-')&&names[name]?note(s,k,name):false
  if(of(s)===k){
   s.log.unshift('図鑑の写真を撮った');s.log.length=Math.min(60,s.log.length)
   enjoy(s,fresh)
  }
  return true
 }
 const ready=(s,k)=>count(s,k)>=defs[k].need&&days(s,k)>=2
 // The one question worth asking now, or null. At least five days apart; a no
 // rests that hobby for twenty days and a second no is final (it can still be
 // set by hand on the 趣味 page). Another taste may take over only when it is
 // clearly ahead and the current hobby has had ten days.
 function question(s){
  if(!s||s.end)return null
  const d=today(s),current=of(s)
  if(s.hobbyAsked!=null&&d<s.hobbyAsked+gapDays)return null
  if(current&&d<(s.hobbySince??-99)+settleDays)return null
  const open=keys.filter(k=>{
   const no=s.hobbyNo?.[k]
   return k!==current&&ready(s,k)&&!(no&&(no.n>=2||d<no.d+quietDays))
  }).sort((a,b)=>count(s,b)-count(s,a))
  const k=open[0]
  if(!k||current&&count(s,k)<count(s,current)+lead)return null
  return {k,change:current}
 }
 function ask(q){
  const {name,like}=defs[q.k]
  if(q.change)return {title:'最近は'+like+'に夢中のようです。',body:'趣味を「'+name+'」に変えますか？'}
  return {title:'あなたは'+like+'が好きなようです。',body:name===like?'あなたの趣味に設定しますか？':'「'+name+'」をあなたの趣味に設定しますか？'}
 }
 function set(s,k){
  s.hobby=k;s.hobbySince=today(s);delete s.hobbyDay
  if(s.hobbyNo)delete s.hobbyNo[k]
 }
 function answer(s,k,yes){
  s.hobbyAsked=today(s)
  if(yes)return set(s,k)
  s.hobbyNo={...s.hobbyNo,[k]:{n:(s.hobbyNo?.[k]?.n||0)+1,d:today(s)}}
 }
 // Leaving a hobby counts as one no, so it is not offered again straight away.
 function clear(s){
  const k=of(s);if(!k)return
  delete s.hobby;answer(s,k,false)
 }
 // The hobby and its records belong to the player, so a new camp keeps them.
 function carry(old){
  if(!old)return {}
  const kept={}
  if(of(old)){kept.hobby=old.hobby;kept.hobbySince=0}
  if(old.fieldBook)kept.fieldBook=structuredClone(old.fieldBook)
  const made=[...dishes(old)];if(made.length)kept.dishBook=made
  return kept
 }
 return {defs,keys,span,of,lists,names,mushroom,watchers,watcher,notes,collected,rare,watchReason,watched,meet,dishes,research,before,after,ease,wishes,loves,studies,
  taste,photo,count,days,ready,tally,acted,pictured,question,ask,set,answer,clear,carry}
})()
if(typeof module!=='undefined')module.exports=Hobby
