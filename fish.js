// One entry per species. Lengths and encounter rates are game values.
// Keep IDs stable across saves. Only the field guide remembers the species;
// the kitchen and spoilage systems continue to use the ordinary fish stock.
const FishBook=(()=>{
 const catalog=[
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
  // Two more sets in the same map/rank order keep the original indices stable.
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
  ['lake','レイクトラウト',35,99,16,'#273a3b','#60766c','#b67554','stars']
 ].map(([id,name,min,max,h,dark,light,fin,pattern],i)=>({id,name,min,max,h,dark,light,fin,pattern,map:Math.floor(i%15/5),rarity:i%5}))
 const rarity=['よく釣れる','ときどき','珍しい','レア','超レア']
 const waters=['渓流の森','南の浜辺','雪の山麓']
 const rates=s=>s.bag?.includes(7)?[47,28,16,7,2]:[56,26,12,5,1]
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
  const variant=Math.floor(3*score/chances[rank])
  const species=catalog[variant*15+5*s.map+rank]
  return {...species,length:species.min+Math.floor((n&65535)/65536*(1+species.max-species.min))}
 }
 function catchFish(s,count=1){
  if(!Number.isInteger(count)||count<1)return ''
  s.fishBook??={}
  let largest,rarest
  for(let i=0;i<count;i++){
   const f=roll(s,i),r=s.fishBook[f.id]??={count:0,best:0}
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
  const deep=h>=20,spines=['rock','coral','bigeye','zebra','sculpin'].includes(k),jack=['jack','scute','lemon','dolphin'].includes(k)
  const trout=['rainbow','snow','ember','taimen','parr','rose','freckle','hump','ruby','sockeye','tiger','blossom','stars'].includes(k)
  const rounded=['cat','loach','sculpin','goby','flat'].includes(k)
  const tail=rounded?148:trout&&k!=='stars'?139:jack?124:129,back=deep?30:54
  let body=`<path fill="${fin}" d="M108 32 Q125 31 144 ${30-h} L${tail} 35 144 ${40+h}Q127 39 108 39Z"/>
   <path fill="${fin}" d="M${back} ${36-h*.65} ${spines?Array.from({length:7},(_,i)=>'L'+(32+8*i)+' '+(3+i*.8)+'l4 7').join(' '):'L'+(back+9)+' '+(24-h*.91)} L91 ${35-h*.4}Z"/>
   <path fill="${fin}" d="M64 ${33+h*.68}l12 11 1-12M85 ${32+h*.45}l17 11-4-13"/>`
  if(trout)body+=`<path fill="${fin}" d="M91 ${35-h*.56}q5-11 11 2Z"/>`
  if(jack)body+=`<path fill="${fin}" d="M53 23q13-30 17-17l-2 8 41 18Z"/>`
  if(k==='flat')body+=`<path fill="${fin}" d="M19 34Q41-20 121 34Q53 86 19 34"/>`
  if(k==='hump'||k==='dolphin')body+=`<path fill="${dark}" d="${k==='hump'?'M15 32Q36 -8 66 16L94 31Z':'M10 36Q7 6 34 6L115 32Z'}"/>`
  if(k==='goby'||k==='sculpin')body+=`<path fill="${fin}" d="M27 28Q28 2 52 20L54 28Z"/>`
  const nose=k==='pike'?1:deep?9:5
  body+=`<path fill="${dark}" d="M${nose} 36 Q${deep?22:48} ${35-1.99*h} 92 ${34-h*.53}Q109 31 121 31v8Q103 40 92 ${36+h*.53}Q${deep?34:51} ${35+1.76*h} ${nose} 36Z"/>
   <path fill="${light}" d="M${nose} 36 Q46 ${34-h*1.1} 100 33l18 2Q58 ${39+h*1.65} ${nose} 36"/>`
  if(!hidden){
   body+=`<path fill="#fff1cf" opacity=".76" d="M${nose} 36Q50 ${37+h*.73} 106 38Q50 ${38+h*1.55} ${nose} 36"/>`
   if(['rose','rainbow','band','silver','scute'].includes(k))body+=`<path fill="${k==='silver'?'#f6fbff':k==='band'?dark:k==='scute'?'#ffda61':'#f87f9f'}" d="M29 34Q52 29 115 35Q62 42 29 37"/>`
   if(k==='gold')body+='<ellipse cx="42" cy="34" rx="9" ry="4" fill="#ffce33"/>'
   if(['carp','whisker','cat','loach','thread'].includes(k)){
    const long=k==='whisker'||k==='cat'
    body+=`<path d="M11 37q-9 0-8 13M13 38q1 13 ${long?'29 19M10 36Q25 42 61 24':'8 13'}" fill="none" stroke="${dark}" stroke-width="1.5"/>`
   }
   if(['lines','lemon','ink','thread','rust','blossom','silk','pike'].includes(k)){
    const stripe=({lemon:'#ffe049',rust:'#cd5336',blossom:'#fda7af',silk:'#fffdee',pike:'#cf8351'})[k]||dark
    for(let j=0;j<(k==='lines'?4:1);j++)body+=`<path d="M31 ${k==='lines'?26+j*4:34}Q62 ${k==='lines'?24+j*4:32} 116 ${k==='lines'?32+j*2:35}" stroke="${stripe}" stroke-width="${k==='lines'?1.2:3}" fill="none"/>`
   }
   if(['scale','carp'].includes(k))for(let i=0;i<27;i++)body+=`<path d="M${34+i%9*7} ${24+Math.floor(i/9)*6+i%3}q7 3 0 6" fill="none" stroke="${dark}" opacity=".49"/>`
   if(k==='waves')for(let i=0;i<10;i++)body+=`<path d="M${33+7*i} ${18+.13*i*i}q7 3 0 6t3 5" fill="none" stroke="${dark}" stroke-width="2.7"/>`
   if(['rock','parr','rays','ruby','loach','sand','sculpin','goby','tiger','zebra'].includes(k))for(let i=0;i<7;i++)body+=`<ellipse cx="${36+i*10}" cy="33" rx="${k==='rock'||k==='zebra'?5:3.2}" ry="${h*(k==='zebra'?.91:.55)-i*.72}" fill="${k==='rays'?fin:k==='tiger'?'#863948':dark}" opacity=".8" transform="rotate(${k==='parr'||k==='zebra'?0:16} ${36+i*10} 33)"/>`
   const spots={snow:'#eee9ca',ember:'#ff6026',coral:'#8bd9f5',rainbow:'#243428',taimen:'#34202a',rock:'#ffe393',parr:'#273d2b',rose:'#344556'}
   Object.assign(spots,{stars:'#f9e6a3',ruby:'#ff4827',freckle:'#711e12',flat:'#f0d797',dolphin:'#184894',hump:'#324338',sculpin:'#ebcf92',sand:'#6a4525',bigeye:'#f7b85f'})
   if(spots[k])for(let i=0;i<22;i++){
    const x=33+i*13%65,y=31-h*.55*(.7+.57*Math.cos(i*3.85))*(1-(x-55)**2/2500)
    body+=`<circle cx="${x}" cy="${Math.round(y)}" r="${k==='snow'?2.4:k==='ember'?1.87:1.15}" fill="${spots[k]}"/>`
   }
   if(k==='row')for(let i=0;i<7;i++)body+=`<circle cx="${34+i*10}" cy="33" r="1.7" fill="#142b49"/>`
   body+=`<path d="M29 ${36-h*.45}q7 8-1 ${h*.86}M8 36q10 4 14 0" fill="none" stroke="${dark}" stroke-width="1.55"/>
    <path fill="${fin}" d="M34 37Q44 34 58 ${39+h*.38}Q37 ${44+h*.42} 34 37"/>
    <circle cx="22" cy="${35-h*.25}" r="4.4" fill="#ffdd8c"/><circle cx="22" cy="${35-h*.25}" r="3.2" fill="#172c30"/><circle cx="21" cy="${34-h*.25}" r="1" fill="white"/>`
   if(k==='bigeye'||k==='flat')body+=`<circle cx="${k==='flat'?29:22}" cy="${k==='flat'?34:28}" r="${k==='flat'?3:6}" fill="#161e29" stroke="#ffd481" stroke-width="2"/>`
  }
  return svg(body)
 }
 function badge(state){
  const f=catalog.find(p=>p.id===state.lastFishId)
  if(!f)return ''
  const label=f.name+'　'+rarity[f.rarity]+'　'+Number(state.lastFish)+' cm'
  return `<span class="fishBadge rank${f.rarity}" title="${label}" data-tip="${label}">${fish(f)}${f.name}<small>${rarity[f.rarity]}</small></span>`
 }
 function open(){
  if(!s||document.getElementById('fishBook'))return
  const dialog=document.createElement('dialog'),records=s.fishBook||{}
  const seen=catalog.filter(f=>records[f.id]).length,chance=rates(s)
  const tabs=['すべて',...waters,'釣った魚']
  let filter=0
  dialog.id='fishBook';dialog.setAttribute('aria-label','魚図鑑')
  dialog.innerHTML=`<div class="fishHead"><b>魚図鑑</b><span>${seen} / ${catalog.length} 種</span>
   <button class="circle" title="閉じる" aria-label="閉じる" data-tip="閉じる">${icon('x',18)}</button></div>
   <div class="fishFilters">${tabs.map((t,i)=>`<button data-water="${i}">${t}</button>`).join('')}</div>
   <section class="fishFocus" aria-live="polite"></section><div class="fishList"></div>
   <p>${s.bag.includes(7)?'手製の釣り竿を使用中':'釣り竿でレア魚の確率アップ'} ・ 魚はすべて料理に使えます。</p>`
  const list=dialog.querySelector('.fishList'),focus=dialog.querySelector('.fishFocus')
  function choose(f){
   const r=records[f.id]
   for(const btn of list.querySelectorAll('button'))btn.setAttribute('aria-pressed',btn.dataset.species===f.id)
   focus.innerHTML=`<div>${fish(f,!r)}</div><div><small>${waters[f.map]} ・ ${rarity[f.rarity]} ・ 約${+(chance[f.rarity]/3).toFixed(2)}%</small>
    <b>${r?f.name:'？？？'}</b><span>${r?Number(r.count)+' 匹　最大 '+Number(r.best)+' cm':'朝〜夕方に釣り ・ '+f.min+'〜'+f.max+' cm'}</span></div>`
  }
  function show(i){
   filter=i
   for(const btn of dialog.querySelectorAll('[data-water]'))btn.setAttribute('aria-pressed',+btn.dataset.water===filter)
   const cat=catalog.filter(f=>!filter||(filter===4?records[f.id]:f.map===filter-1)).sort((a,b)=>a.map-b.map||a.rarity-b.rarity)
   list.innerHTML=cat.map(f=>{
    const r=records[f.id],name=r?f.name:'未発見',tip=waters[f.map]+' ・ '+name+' ・ '+rarity[f.rarity]
    return `<button data-species="${f.id}" aria-label="${tip}" data-tip="${tip}" title="${tip}" class="rank${f.rarity} ${r?'':'unknown'}">
     ${fish(f,!r)}<b>${r?name:'？？？'}</b><small>${r?Number(r.best)+' cm':rarity[f.rarity]}</small></button>`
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
   if(btn.dataset.species)choose(catalog.find(f=>f.id===btn.dataset.species))
   else if(btn.dataset.water)show(+btn.dataset.water)
   else dialog.close()
  }
  dialog.onclose=()=>dialog.remove()
  document.body.append(dialog);dialog.showModal();show(s.map+1)
 }
 return {catalog,roll,catchFish,badge,open}
})()
if(typeof module!=='undefined')module.exports=FishBook
