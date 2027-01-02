// Local appearance preference. New invitations include an enumerated outfit snapshot.
const Wardrobe=(()=>{
 const key='campOutfitV1'
 const pieces={
  hairColor:['髪','#382820','焦げ茶','M6 22Q2 16 6 8Q9 2 16 3Q29 1 28 16L25 24 22 14Q16 14 13 9Q12 15 8 16Z'],
  cap:['帽子','#d1572e','夕焼け','M5 19Q5 6 15 6t10 13Zm0 0h20l5 5H14Q4 24 5 19ZM15 6q6 4 5 13M13 5h4'],
  jacket:['服装','#3a7369','常緑','M12 5 4 9 1 24l6 1 3-12-1 15h14l-1-15 3 12 6-1-3-15-8-4-4 5ZM16 10v18m-6-9 3-2m9 2-3-2'],
  pants:['パンツ','#424b50','岩石','M8 4h16l3 24h-8l-3-15-3 15H5ZM8 8h16M7 14l5-4m13 4-5-4'],
  boots:['ブーツ','#875737','栗色','M5 6h13l1 10 8 3q3 1 2 7H4ZM4 22h25M5 10h13m-5 3h6m-6 3h6']
 }
 // The garment inherits the current dye. Stitching and hardware stay
 // legible when the player chooses a dark swatch or an unbleached fabric.
 const trim={
  hairColor:'<path fill="#462d22" opacity=".36" stroke="none" d="M8 12q5-7 8-7-2 5 7 7l4-1-2 10-3-7-9-4-6 7Z"/><path fill="none" stroke="#ffdda6" opacity=".76" d="M8 10q1-3 4-4m7 1q4 1 5 4"/>',
  cap:'<path fill="#ffc15c" d="M5 19h20l5 5H14q-9 0-9-5Z"/><path fill="none" stroke="#ffe4aa" d="M8 22h10"/><path fill="#fff5d6" d="m11 11 3 1v4l-3 1-3-2v-3Z"/>',
  jacket:'<path fill="#fff2c6" d="M12 5 16 10 12 13 9 6.5Zm8 0-4 5 4 3 3-6.5Z"/><path stroke="#efb755" d="M16 11v15"/><path stroke="#ffefc1" d="m2 21 5 1m18 0 5-1"/>',
  pants:'<path fill="#ab673f" d="M8 4h16v4H8Z"/><path fill="#ffbf54" d="M13 4h6v4h-6Z"/><path fill="#ffedb7" d="M6 24h8l-1 4H5Zm12 0h8l1 4h-8Z"/>',
  boots:'<path fill="#efb756" d="M5 6h13v4H5Z"/><path fill="#664637" d="M4 22h25v4H4Z"/><path stroke="#ffe4a4" stroke-width="2" d="M13 13h5m-4 3h5m-3 3h4"/>'
 }
 function genderIcon(male){
  const color=male?'#6ed4ef':'#ff9e79',stem=male?'M14 10 21 3m-7 0h7v7':'M12 14v8m-4-4h8'
  return CampIcons.svg('<path stroke-width="4.4" d="'+stem+'"/><path stroke="'+color+'" stroke-width="2.2" d="'+stem+'"/>'+
   '<g transform="translate('+(male?'9 15':'12 8')+')"><circle r="6.7" fill="'+color+'"/><circle r="3" fill="#fff7d8" stroke-width="1.2"/></g>',19,male?'male':'female')
 }
 const palette=[['#315280','藍色'],['#a04243','木いちご'],['#cc9134','山吹'],['#718344','若草'],['#8b5981','山ぶどう'],['#dacbb0','生成り'],['#252931','墨色']]
 const styles={
  hairColor:['hair',['classic','標準'],['crop','ショート'],['bob','ボブ'],['ponytail','ポニーテール'],['bun','お団子'],['waves','ウェーブ']],
  cap:['headwear',['cap','キャップ'],['none','帽子なし'],['beanie','ニット帽'],['bucket','バケットハット'],['wide','つば広帽']],
  jacket:['style',['shell','ジャケット'],['hoodie','パーカー'],['vest','釣りベスト'],['plaid','チェックシャツ'],['overalls','オーバーオール']]
 }
 const hairPalette=[['#382820','焦げ茶'],['#201c1b','黒髪'],['#78432b','栗色'],['#c18a52','はちみつ'],['#9c9994','銀色'],['#863e3f','赤茶']]
 const options=part=>part==='hairColor'?hairPalette:[[pieces[part][1],pieces[part][2]],...palette]
 const defaults=()=>({gender:'male',hair:'classic',headwear:'cap',style:'shell',...Object.fromEntries(Object.keys(pieces).map(k=>[k,pieces[k][1]]))})
 let session
 function load(){
  const value=defaults()
  let stored=session
  if(!stored)try{stored=JSON.parse(localStorage.getItem(key))}catch{}
  if(stored?.gender==='female')value.gender='female'
  for(const k in pieces)if(options(k).some(([hex])=>hex===stored?.[k]))value[k]=stored[k]
  for(const [key,...choices] of Object.values(styles))if(choices.some(([id])=>id===stored?.[key]))value[key]=stored[key]
  return value
 }
 let startPreview
 function closeSetup(){
  startPreview?.dispose()
  startPreview=null
  document.querySelector('#ui #wardrobe')?.remove()
 }
 function commit(draft){
  session={...draft}
  try{localStorage.setItem(key,JSON.stringify(session))}catch{notice('今回だけ見た目を変更しました')}
 }
 function open(setup){
  if(document.getElementById('wardrobe'))return
  if(!setup)closeMenu()
  const before=load(),dialog=document.createElement(setup?'section':'dialog')
  let draft={...(setup?.look||before)},part='jacket',saved=false
  dialog.id='wardrobe'
  dialog.setAttribute('aria-label','着替えと髪型')
  dialog.innerHTML=`<div class="wearHead"><b>${icon('shirt',21)} ${setup?'名前と見た目':'着替え'}</b>
    ${setup?YaeiLocale.picker():'<button class="circle" aria-label="変更せず閉じる" data-dismiss>'+icon('x',17)+'</button>'}
   </div>
   ${setup&&!setup.resume?'<div class="dreamWelcome">自分だけの秘密基地で、憧れのひとときを。</div>':''}
   <div class="wearMain"><div class="wearPreview">
    <canvas aria-label="キャラクターのプレビュー。ドラッグで回転" tabindex="0"></canvas>
    <button data-peek aria-pressed="false">${icon('eye',18)}<span>顔を見る</span></button>
    <button data-rotate="-1" aria-label="左に回す">${icon('left',20)}</button>
    <button data-rotate="1" aria-label="右に回す">${icon('next',20)}</button>
   </div>
   <div class="wearSet">
   ${setup?PlayerName.field():''}
   <div class="wearGender" role="group" aria-label="性別"><span>性別</span>
    <button data-gender="male" aria-label="男性" title="男性" data-tip="男性">${genderIcon(true)}男性</button>
    <button data-gender="female" aria-label="女性" title="女性" data-tip="女性">${genderIcon(false)}女性</button>
   </div>
   <div class="wearParts">${Object.entries(pieces).map(([id,[title,,,d]])=>`<button data-wear="${id}" title="${title}" aria-label="${title}" data-tip="${title}"><svg viewBox="0 0 32 32" stroke="#283e38" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${d}"/>${trim[id]}</svg>${title}</button>`).join('')}</div>
   <div class="wearStyles"></div>
   <div class="wearCaption" role="status"></div>
   <div class="wearColors"></div>
   </div></div>
   <div class="wearFoot"><button data-reset>${icon('rotate',17)} 初期設定</button>${setup?'<button data-save data-a="go">国を選ぶ '+icon('next',18)+'</button>':'<button data-save>'+icon('check',18)+' 決定</button>'}</div>${setup?.resume||''}`
  const el=sel=>dialog.querySelector(sel)
  if(setup)PlayerName.bind(el('input'),setup.name)
  let view
  function render(){
   for(const btn of dialog.querySelectorAll('[data-gender]'))btn.setAttribute('aria-pressed',btn.dataset.gender===draft.gender)
   for(const btn of dialog.querySelectorAll('[data-wear]')){
    btn.setAttribute('aria-pressed',btn.dataset.wear===part)
    btn.querySelector('svg').setAttribute('fill',draft[btn.dataset.wear])
   }
   const style=styles[part]?.[0]
   for(const btn of dialog.querySelectorAll('[data-style]'))btn.setAttribute('aria-pressed',btn.dataset.style===draft[style])
   const bare=part==='cap'&&draft.headwear==='none'
   el('.wearColors').hidden=bare
   for(const btn of dialog.querySelectorAll('[data-color]')){
    const selected=btn.dataset.color===draft[part]
    btn.setAttribute('aria-pressed',selected)
    if(selected)el('.wearCaption').textContent=bare?'帽子なし':pieces[part][0]+'の色　/　'+btn.title
   }
   view?.outfit(draft)
   if(!setup)world?.outfit(draft)
  }
  function select(k){
   part=k
   const [, ...types]=styles[k]||[]
   el('.wearStyles').innerHTML=types.map(([id,name])=>'<button data-style="'+id+'">'+name+'</button>').join('')
   el('.wearStyles').hidden=!types.length
   el('.wearColors').style.setProperty('--n',options(k).length)
   el('.wearColors').innerHTML=options(k).map(([hex,name])=>`<button data-color="${hex}" style="--dye:${hex}" aria-label="${name}" title="${name}">${icon('check',16)}</button>`).join('')
   render()
  }
  dialog.onclick=e=>{
   const btn=e.target.closest('button')
   if(!btn)return
   if(btn.hasAttribute('data-peek')){
    const close=view?.toggle()
    btn.setAttribute('aria-pressed',!!close)
    btn.querySelector('span').textContent=close?'全身を見る':'顔を見る'
   }else if(btn.dataset.gender){draft.gender=btn.dataset.gender;render()}
   else if(btn.dataset.wear)select(btn.dataset.wear)
   else if(btn.dataset.rotate)view?.turn(+btn.dataset.rotate*Math.PI/2)
   else if(btn.dataset.style){draft[styles[part][0]]=btn.dataset.style;render()}
   else if(btn.dataset.color){draft[part]=btn.dataset.color;render()}
   else if(btn.hasAttribute('data-reset')){draft=defaults();render()}
   else if(btn.hasAttribute('data-save')){
    if(setup){
     e.stopPropagation()
     setup.next(PlayerName.clean(el('input').value),draft)
     return
    }
    commit(draft);saved=true;dialog.close()
    if(typeof FriendField!=='undefined')FriendField.changed()
   }else if(!setup)dialog.close()
  }
  dialog.onclose=()=>{
   view?.dispose()
   if(!saved)world?.outfit(before)
   else if(document.querySelector('#camperFace'))CampDashboard.refreshFace()
   dialog.remove()
  }
  if(setup)document.querySelector('#ui').append(dialog)
  else{document.body.append(dialog);dialog.showModal()}
  try{view=FittingRoom(el('canvas'))}catch{el('.wearPreview').hidden=true;dialog.classList.add('wearFallback')}
  if(setup){
   startPreview=view
   const store=CampNav.appStoreLink()
   if(store)(view?el('.wearPreview'):el('.wearMain')).append(store)
  }
  select(part)
 }
 return {load,open,closeSetup,commit}
})()
if(typeof YaeiLocale!=='undefined')YaeiLocale.rows({
 '名前と見た目':['Your camper','名字与外观','이름과 외모','ชื่อและรูปลักษณ์','O teu campista'],
 '国を選ぶ':['Choose country','选择国家','국가 선택','เลือกประเทศ','Escolher país'],
 '名前と見た目を変更':['Edit camper','更改名字与外观','이름과 외모 변경','แก้ไขตัวละคร','Editar campista']
})
