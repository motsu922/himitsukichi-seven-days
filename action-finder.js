// Search indexes destinations in the current camp. A match opens a menu.
// Only the regular controls inside that menu can spend time or supplies.
const ActionFinder=(()=>{
 const tr=text=>YaeiLocale.translate(text)
 const fold=text=>text.normalize('NFKC').toLowerCase()
  .replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+96))
  .replace(/[à-ÿ]/g,c=>c.normalize('NFD').replace(/[\u0300-\u036f]/g,''))
 const target=(a,i)=>a?'[data-a="'+a+'"]'+(i==null?'':'[data-i="'+i+'"]'):''
 function illustration(key,size){
  if(key==='hammock')return CampIcons.svg('<path d="M4 4 1 21M20 4l3 17" stroke-width="3.1"/>'+
   '<path fill="#f59f37" d="M4 6q8 8 16 0-2 13-8 13T4 6Z"/><path stroke="#fff2d1" d="M7 12q5 6 10 0"/>',size,key)
  if(key.startsWith('dish:'))return Pictos.dish(+key.slice(5),size)
  const type=({campChair:'chair',armchair:'chair',stool:'stump',vineChair:'chair',vineShelf:'chest',vineBed:'bed',
   roundTable:'table',lowTable:'table',longTable:'table',coldBath:'spa',goemon:'spa',sauna:'spa',tarp:'roof'})[key]||key
  return CampIcons.has(type)?icon(type,size):BuildArt.pict(type,size)
 }
 function catalogue(state){
  const entries=[]
  function add(menu,section,title,art,aliases='',selector='',options={}){
   const name=tr(title),path=section.split('/').map(tr).join(' › ')
   // Fishing shares a tray with foraging. Keep the whole path visible without
   // returning every wild herb when the player asks for fishing.
   const terms=section===foods?'採集 食材 '+tr('採集')+' '+tr('食材'):path+' '+section
   const primary=fold(name),original=fold(title),other=fold(aliases),route=fold(terms)
   entries.push({menu,name,path,art,selector,options,primary,original,other,route})
  }
  const foods='採集/食材・釣り',materials='採集/建築素材',water='採集/水くみ・手洗い'
  const hearth='暮らし/焚き火',meals='暮らし/料理・食事',makers='建築/作る'
  add('getMenu','採集','食材・釣り','food','山の食材 食べ物 食料 食品')
  add('materialsMenu','採集','建築素材','tree','素材 材料 資源')
  add('getMenu',foods,'釣り','rod','魚 魚釣り つり さかな 川釣り fishing',target('get',2))
  if(Game.baitSpot(state))add('getMenu',foods,'ミミズを掘る','worm','餌 エサ 釣り餌 釣りの餌 ミミズ bait worm 鱼饵 미끼 เหยื่อ isco isca',target('worms'))
  add('getMenu',foods,'狩り','meat','狩猟 肉 かり hunting',target('get',3))
  for(const i of [0,1]){
   const source=Game.sources(state)[i]
   const list=Object.keys(source).map(n=>Game.foods[n])
   add('getMenu',foods,Game.maps[state.map][4][i],i?'herb':'berry',list.concat(list.map(tr),i?'山菜':'木の実 きのみ').join(' '),target('get',i))
  }
  for(const i of Game.inSeason(state))add('getMenu',foods,Game.foods[i],Pictos.foods[i],'旬',target('forage',i))
  add('seasonGuide',foods,'自然と旬の食材','herbBud','季節 春 夏 秋 冬 旬の食べ物 冬支度')
  add('getMenu',foods,'木の実の採集記録','berry','木の実図鑑 果物 木の実一覧','.fruitBook summary')
  add('waterMenu',water,'水を汲む','raw','水 水くみ 給水 川 池 取水 みず fetch water',target('fetch'))
  if(RainBucket.find(state))add('waterMenu',water,'バケツの水を移す','raw','雨水 雪 バケツ 水 bucket',target('pour'))
  add('waterMenu',water,'煮沸する','cook','飲み水 水を沸かす 湯 沸騰 にふつ boil',target('boil'))
  add('waterMenu',water,'水を飲む','drop','飲み水 のど 喉 水分 水 のむ drink',target('drink'))
  add('waterMenu',water,'手を洗う','clean','洗う 手洗い てあらい 清潔 不潔 hygiene wash',target('wash'))
  add('waterMenu',water,'水浴び','wave','清潔 体を洗う 川 池 風呂',target('bathe'))
  add('waterMenu',water,'道具を洗う','raw','洗う 洗い物',target('rinse'))
  add('waterMenu',water,'洗濯する','shirt','洗う 洗濯物 服',target('launder'))
  add('fireMenu','暮らし','焚き火','fire','火床 焚火 たきび 火を起こす 暖房 ひどこ 着火 薪 火をつける fire pit 火塘 화덕 เตา fogueira',target('heat'))
  add('fireMenu',hearth,'薪を割る','axe','薪割り',target('kindle'))
  add('fireMenu',hearth,'消火する','drop','火を消す',target('outFire'))
  add('fireMenu',hearth,'松明','fire','たいまつ 照明 明かり',state.bag.includes(10)?target('torch'):target('gear',10))
  add('cookMenu','暮らし','料理・食事','cook','食べる レシピ ごはん 調理 りょうり 食事 空腹 cooking meal eat')
  if(world)add('cookMenu',meals,'バーベキュー','fire','BBQ 焼肉',target('barbecue'))
  if(Game.dirty(state))add('cookMenu',meals,'片付け・食器洗い','broom','洗う 洗い物 ゴミ 掃除',target('tidy'))
  add('rationMenu',meals,'携行食','bag','保存食 備蓄 お弁当 弁当 自動で食べる')
  for(const [tab,title,words] of [['wine','ワイン','果実酒 醸造 ぶどう 酒'],['smoke','燻製','くんせい スモーク 保存食'],['coffee','コーヒー','珈琲 焙煎 豆']]){
   add('cellarMenu','暮らし/野営の仕込み',title,tab==='smoke'?'fire':'cup',words,target('cellarMenu',tab),{tab})
  }
  // Follow the recipe menu's actual skill and season gates.
  const level=Skills.level(state,6)
  for(const packed of [false,true]){
   const recipes=packed?Game.rations:Game.recipes
   recipes.forEach(([name,needs],i)=>{
    if((packed||Game.recipeLevel(i)<=level)&&Game.recipeVisible(state,needs))
     add(packed?'rationMenu':'cookMenu',packed?'暮らし/携行食':meals,name,packed?'pack':'dish:'+i,'',target(packed?'pack':'goal',i))
   })
  }
  for(const [cmd,title,aliases] of [
   ['wood','木材','木 木を切る 伐採 薪 丸太 ログ 木を集める wood'],
   ['stone','自然石','石 石材 岩 いし'],['mixed','木と石','木材 自然石'],
   ['bamboo',Game.countries[state.map].material,'竹 たけ'],
   ...(state.site?[['sand','砂','すな 整地']]:[]),
   ...(state.map!==1?[['drift','岸の流木','漂流木']]:[]),
   ...(Game.caveSpot(state)?[['mine','洞窟で宝石を掘る','水晶 ルビー']]:[]),
   ['pan','川で砂金を取る','金採掘'],
   ...(Game.roadside(state)?[['roadside','古い道路のそばを探す','鉄板 廃材 発見品 ゴミ 道 拾う']]:[])
  ])add('materialsMenu',materials,title,Pictos.action(cmd),aliases,target(cmd,0))
  const gear={3:'斧 オノ おの',7:'釣竿 竿 つりざお 釣りざお',9:'船 舟 川を渡る 対岸',14:'鍬 畑',15:'つるはし 宝石'}
  for(const [i,,,label] of Game.gear)add('materialsMenu',materials,label,Pictos.action('gear',i),gear[i],target('gear',i))
  Game.processes.forEach(({key,name,yield:n},i)=>{
   if(key==='lumber'&&n>1)return
   add('processMenu',makers+'/素材',key==='lumber'?'板材':name,key,
    key==='lumber'?'製材 板 加工 丸太 木材 いたざい lumber planks':key==='staves'?'風呂 加工':'蔦 つた ツル 加工',target('process',i))
  })
  if(world){
   add('makeMenu','建築','作る','hammer','家具 製作 作成 作製 ものづくり クラフト 建築','',{tab:'furniture'})
   const tabNames={furniture:'家具',rest:'くつろぎ',house:'建物',decor:'飾り'}
   const kinds={campChair:'キャンプチェア いす 椅子 チェア chair',table:'机 つくえ 食卓',hammock:'ハンモック ロープ hammock 吊床 해먹 เปล rede',goemon:'お風呂 入浴',slatCounter:'調理台 作業台 まな板',bucket:'バケツ 雨 雪 水 貯める bucket rain snow'}
   const item=(tab,pick,title=MakeMenu.title(pick),art=pick)=>{
    const kind=Game.furnitureRole({type:pick})
    const extra=kind==='chair'?'いす 椅子 チェア':kind==='desk'?'机 テーブル':''
    add('makeMenu',makers+'/'+tabNames[tab],title,art,[kinds[pick],extra].join(' '),'.makeCard[data-kind="'+pick+'"]',{tab,pick})
   }
   for(const pick of new Set(['campChair',...MakeMenu.furniture]))item('furniture',pick)
   item('furniture','craft','オリジナル家具','hammer')
   for(const pick of Object.keys(Layout.spa))if(Layout.spa[pick].unique&&pick!=='bucket'&&pick!=='fireStove')item('rest',pick)
   for(const pick of ['tarp','roof','deck','wall'])item('house',pick)
   for(const pick of ['light','ironLantern','plant'])item('decor',pick)
   for(const kit of RoomKits.catalog)item(['rest','den','lodge'].includes(kit.id)?'house':'furniture','kit:'+kit.id,kit.name,kit.icon)
   item('house','kit:room','部屋','home')
   item('house','kit:cottage','コテージ','home')
   const upgrade=(title,words,selector)=>add('makeMenu',makers+'/建物',title,'tent',words,selector,{tab:'house',pick:''})
   if(state.bag.includes(11)&&!state.built.includes(0))upgrade('テント','設営 撤去 収納',target('toggleTent'))
   if(Game.hasTent(state)||state.built.includes(0))upgrade('敷地全体の草刈り','雑草 草を刈る 鎌 mow grass',target('mow'))
   Game.builds.forEach(([name],i)=>upgrade(i===0&&state.bare?'シェルター':name,'補強 強化 テント',target('build',i)))
   add('build','建築','並べ替え','move','配置 移動 レイアウト 片付ける 家具 回転',target('layout'))
   add('fieldAlbum','採集','写真図鑑','camera','撮影 カメラ 花 虫 写真 アルバム')
   if(!Skills.raining(state)){
    const fungi=Game.foods.slice(27,34)
    add('collect','採集','自由探索','mountain',['歩く 散歩 撮影 散策 探検 しいたけ 茸 きのこ',...fungi,...fungi.map(tr)].join(' '),target('explore'))
   }
   add('more','メニュー','着替え','shirt','服装 帽子 髪型 性別',target('wardrobe'))
   add('more','メニュー','視点リセット','rotate','カメラを戻す',target('reset'))
   add('more','メニュー','画質','mountain','Ultra グラフィック',target('quality'))
   add('more','メニュー','倍率固定','lock','ズーム',target('zoomLock'))
   if(state.site){
    add('terrace','建築','整地・階段','steps','平地 拡張 斜面 坂')
    add('spots','建築','拠点管理','pin','基地 引っ越し サブスポット 移転')
    add('collect','採集','採集マップ','pin','行き先 採集場所 遠征 地図 採集スポット',target('gatherMap'))
   }
  }
  const night=state.turn%4===3
  add('getMenu',foods,'魚図鑑','fish','釣果 釣り 記録 魚の種類 魚一覧',target('fishBook'))
  add('live','暮らし',night?'眠る':'休憩','moon','疲れた 体力 休む 寝る 睡眠 回復 sleep rest',target(night?'sleep':'rest'))
  add('roads','建築','道・手すり','trail','道路 歩道 手摺')
  if(CarePanel.count(state))add('build','建築','家具の手入れ','hammer','カビ 掃除 修理 メンテナンス',target('furnitureCare'))
  if(Game.spaOptions(state).some(Boolean))add('spaMenu','暮らし','湯浴み・休息','spa','お風呂 入浴 サウナ ハンモック')
  add('farmMenu','採集','畑と種','herbBud','野菜 耕す 菜園 栽培 水やり')
  add('collection','建築','発見品','pack','家電 ペンキ スプレー 色')
  add('tablet','暮らし','スキル','tablet','雨天学習 勉強 経験値 DIY レベル')
  add('pets','暮らし','ペット','paw','動物 手懐け 餌 犬 猫')
  add('momentMenu','暮らし','ひととき','cup','眺める 癒し リラックス 休息')
  add('dreamBook','暮らし','憧れのひととき','ai','ゲームの目的 目標 夢 秘密基地 何をする 思い出 とっておきの瞬間 dreams goals')
  add('scoreBook','暮らし','今日のYP','moon','YP YAEIPOINT Y△EI POINT 今日の得点 自己ベスト 小さな幸せ ポイント スコア ハイスコア 就寝 得点 score joys daily happiness')
  add('gearShop','暮らし','ギヤ交換','bag',['YP ポイント 交換 ギア 残高 道具 gear rewards redeem',...Object.values(GearShop.items).flatMap(([name])=>[name,tr(name)])].join(' '))
  const hobbies=Hobby.keys.map(k=>Hobby.defs[k].name)
  add('hobbyMenu','暮らし','趣味',HobbyUI.symbol(state),['しゅみ 好み 趣味を変える 趣味をやめる hobbies',...hobbies,...hobbies.map(tr)].join(' '))
  // The bar's ordinary buttons immediately give an order. Search should
  // open its editor only, under the same tutorial gate as the bar.
  if(!FirstCamp.active(state))add('shortcuts','ショートカット','ショートカットを選ぶ','star','お気に入り ピン留め 登録 解除 よく使う ショートカット編集 favorites favourites pin')
  add('visits','交流','訪問・招待','friends','ほかの基地 友人 遊びに行く')
  if(world&&state.site)add('social','交流','友だちと野営','friends','友達 招待 同じフィールド マルチプレイ 合流 共有',target('friendField'))
  add('social','交流','シェア','share','招待 リンク 共有',target('shareCamp'))
  add('social','交流','やまびこ','shout','ヤッホー 叫ぶ 声','#call')
  if(world){
   add('social','交流','日の出・夕日','sun','朝日 夕焼け 日没',target('sunView'))
   add('social','交流','景色を見る','viewfinder','風景 眺める UI非表示',target('scenery'))
  }
  if(!FriendField.active)add('more','メニュー','クラウド保存','cloud','セーブ 復元 引き継ぎ 機種変更',target('cloudSave'))
  add('more','メニュー',FirstCamp.active(state)?'案内を閉じる':'チュートリアル','book','ガイド 操作 案内 初めて',target('tutorial'))
  add('journal','メニュー','記録・持ち物','pack','リュック バッグ 在庫 道具 インベントリ')
  add('vitals','メニュー','天気・体調・基地の詳細','heart','ケガ 病気 体力 予報 気温 薬 手当て 治療')
  add('vitals','天気・体調・基地の詳細','満足度',CampIcons.mood(100-state.stress),
   'ストレス 気分 機嫌 stress mood satisfaction 压力 스트레스 ความเครียด','.vitalLine:has(> [data-icon^="mood"])')
  add('vitals','天気・体調・基地の詳細','居心地','home',
   '居心地 快適度 快適さ 内訳 comfort 舒适度 안락함 ความสบาย conforto','#comfortDetails')
  add('planner','予約','行動予約','calendar','スケジュール 順番 予定')
  add('help','メニュー','遊び方','book','説明 操作 ヘルプ')
  return entries
 }

 function score(row,words){
  let result=0
  for(const word of words){
   if(row.primary===word||row.original===word)result+=9
   else if(row.original.startsWith(word+'・')||row.original.endsWith('ノ'+word))result+=7
   else if(row.primary.startsWith(word)||row.original.startsWith(word))result+=6
   else if(row.primary.includes(word)||row.original.includes(word))result+=5
   else if(row.other.includes(word))result+=3
   else if(row.route.includes(word))result++
   else return 0
  }
  return result
 }
 function open(query=''){
  if(!s||s.end||document.querySelector('dialog[open]'))return
  const entries=catalogue(s),dialog=document.createElement('dialog')
  dialog.id='actionFinder';dialog.setAttribute('aria-labelledby','finderTitle')
  dialog.innerHTML='<section translate="no"><div class="finderTop"><b id="finderTitle"></b><button type="button" class="finderClose">'+icon('x',21)+'</button></div>'+
   '<div class="finderInput">'+icon('search',23)+'<input type="search" id="finderQuery" role="combobox" aria-expanded="true" aria-controls="finderList" aria-autocomplete="list" maxlength="72" enterkeyhint="go" autocomplete="off" autocapitalize="off" spellcheck="false" autofocus>'+
   '<button type="button" class="finderClear">'+icon('x',17)+'</button></div>'+
   '<div class="finderCount" role="status" aria-live="polite"></div><div id="finderList" role="listbox"></div></section>'
  const find=q=>dialog.querySelector(q),input=find('input'),list=find('#finderList'),count=find('.finderCount'),clear=find('.finderClear')
  find('#finderTitle').textContent=tr('行動を探す')
  input.setAttribute('aria-label',tr('行動を探す'))
  input.placeholder=tr('釣り、板材、ハンモック…')
  input.value=query
  list.setAttribute('aria-label',tr('検索結果'))
  clear.setAttribute('aria-label',tr('入力を消す'))
  const close=find('.finderClose')
  close.setAttribute('aria-label',tr('閉じる'))
  let current=-1,rows=[]
  function select(index){
   list.children[current]?.setAttribute('aria-selected','false')
   current=index
   const option=list.children[index]
   if(!option){input.removeAttribute('aria-activedescendant');return}
   input.setAttribute('aria-activedescendant',option.id)
   option.setAttribute('aria-selected','true')
   option.scrollIntoView({block:'nearest'})
  }
  function choose(row){
   if(!dialog.open||!row)return
   dialog.close();dialog.remove()
   CampDashboard.reveal(row.menu,row.selector,{query:input.value,...row.options})
  }
  function render(){
   const words=fold(input.value).trim().split(/\s+/).filter(Boolean).map(w=>w==='イス'?'椅子':w)
   const searching=!!words.length
   clear.hidden=!input.value
   if(searching){
    const matches=entries.map(row=>({row,n:score(row,words)})).filter(r=>r.n)
    rows=matches.sort((a,b)=>b.n-a.n).map(item=>item.row)
   }else{
    const shortcuts=['rod','worm','raw','fire','cook','clean','lumber','campChair','hammock']
    rows=shortcuts.map(id=>entries.find(entry=>entry.art===id&&(id!=='cook'||entry.menu==='cookMenu'))).filter(Boolean)
   }
   count.textContent=!searching?tr('よく探す行動'):rows.length?tr('検索結果')+' · '+rows.length:tr('別の言葉で探してみよう')
   list.classList.toggle('finderQuick',!searching)
   const fragment=document.createDocumentFragment()
   rows.forEach((row,i)=>{
    const button=document.createElement('button')
    button.type='button';button.tabIndex=-1;button.id='finderItem'+i
    button.dataset.finderMenu=row.menu
    button.setAttribute('role','option');button.setAttribute('aria-selected','false')
    const size=searching?24:28
    const art=illustration(row.art,size)
    button.innerHTML='<i>'+art+'</i><span><b></b><small></small></span>'+icon('right',15)
    button.querySelector('b').textContent=!searching&&row.art==='hammock'?tr('ハンモック'):row.name
    button.querySelector('small').textContent=row.path
    button.setAttribute('aria-label',row.name+' · '+row.path)
    button.onclick=()=>choose(row)
    fragment.append(button)
   })
   list.replaceChildren(fragment)
   list.scrollTop=0
   current=-1
   select(searching&&rows.length?0:-1)
  }
  input.oninput=render
  input.onkeydown=e=>{
   e.stopPropagation()
   if(e.isComposing||e.keyCode===229||!rows.length)return
   if(e.key==='Enter'){
    e.preventDefault();if(!e.repeat)choose(rows[current])
   }else if(e.key==='ArrowDown'||e.key==='ArrowUp'){
    e.preventDefault()
    select(e.key==='ArrowDown'?(current+1)%rows.length:current<=0?rows.length-1:current-1)
   }
  }
  clear.onclick=()=>{input.value='';render();input.focus()}
  close.onclick=()=>dialog.close()
  dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
  const viewport=window.visualViewport
  function size(){
   const height=viewport?.height||innerHeight
   dialog.classList.toggle('finderCompact',height<320)
   dialog.style.setProperty('--finder-h',height+'px')
   dialog.style.setProperty('--finder-y',(viewport?.offsetTop||0)+'px')
  }
  dialog.onclose=()=>{
   viewport?.removeEventListener('resize',size)
   viewport?.removeEventListener('scroll',size)
   dialog.remove()
  }
  viewport?.addEventListener('resize',size)
  viewport?.addEventListener('scroll',size)
  document.body.append(dialog);size();render();dialog.showModal()
  input.focus({preventScroll:true})
 }
 return {open}
})()
YaeiLocale.rows({
 '釣り、板材、ハンモック…':['Fishing, planks, hammock…','钓鱼、木板、吊床…','낚시, 판재, 해먹…','ตกปลา ไม้แปรรูป เปล…','Pesca, tábuas, rede…'],
 'よく探す行動':['Quick links','常用操作','자주 찾는 행동','ทางลัด','Atalhos'],
 '別の言葉で探してみよう':['Try a different word','试试其他关键词','다른 단어를 입력해 보세요','ลองใช้คำอื่น','Experimenta outra palavra'],
 '入力を消す':['Clear search','清空搜索','검색어 지우기','ล้างคำค้นหา','Limpar pesquisa'],
 '検索結果':['Results','搜索结果','검색 결과','ผลการค้นหา','Resultados'],
 '水を汲む':['Fetch water','取水','물 긷기','ตักน้ำ','Ir buscar água'],
 'ハンモック':['Hammock','吊床','해먹','เปล','Rede']
})
