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
 function open(){
  if(document.getElementById('wardrobe'))return
  closeMenu()
  const before=load(),dialog=document.createElement('dialog')
  let draft={...before},part='jacket',saved=false
  dialog.id='wardrobe'
  dialog.setAttribute('aria-label','着替えと髪型')
  dialog.innerHTML=`<div class="wearHead"><b>${icon('shirt',21)} 着替え</b>
    <button class="circle" aria-label="変更せず閉じる" data-dismiss>${icon('x',17)}</button>
   </div>
   <div class="wearMain"><div class="wearPreview">
    <canvas aria-label="キャラクターのプレビュー。ドラッグで回転" tabindex="0"></canvas>
    <button data-peek aria-pressed="false">${icon('eye',18)}<span>顔を見る</span></button>
    <button data-rotate="-1" aria-label="左に回す">${icon('left',20)}</button>
    <button data-rotate="1" aria-label="右に回す">${icon('next',20)}</button>
   </div>
   <div class="wearSet">
   <div class="wearGender" role="group" aria-label="性別"><span>性別</span>
    <button data-gender="male" aria-label="男性" title="男性" data-tip="男性"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="15" r="6"/><path d="M13.5 10.5 21 3m-7 0h7v7"/></svg>男性</button>
    <button data-gender="female" aria-label="女性" title="女性" data-tip="女性"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="6"/><path d="M12 14v8m-4-4h8"/></svg>女性</button>
   </div>
   <div class="wearParts">${Object.entries(pieces).map(([id,[title,,,d]])=>`<button data-wear="${id}" title="${title}" aria-label="${title}" data-tip="${title}"><svg viewBox="0 0 32 32" stroke="#303f37" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${d}"/></svg>${title}</button>`).join('')}</div>
   <div class="wearStyles"></div>
   <div class="wearCaption" role="status"></div>
   <div class="wearColors"></div>
   </div></div>
   <div class="wearFoot"><button data-reset>${icon('rotate',17)} 初期設定</button><button data-save>${icon('check',18)} 決定</button></div>`
  const el=sel=>dialog.querySelector(sel)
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
   view?.outfit(draft);world?.outfit(draft)
  }
  function select(k){
   part=k
   const [, ...types]=styles[k]||[]
   el('.wearStyles').innerHTML=types.map(([id,name])=>'<button data-style="'+id+'">'+name+'</button>').join('')
   el('.wearStyles').hidden=!types.length
   el('.wearColors').style.setProperty('--n',options(k).length)
   el('.wearColors').innerHTML=options(k).map(([hex,name])=>`<button data-color="${hex}" style="--dye:${hex}" aria-label="${name}" title="${name}"></button>`).join('')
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
    session={...draft};saved=true;dialog.close()
    if(typeof FriendField!=='undefined')FriendField.changed()
    try{localStorage.setItem(key,JSON.stringify(session))}catch{notice('今回だけ見た目を変更しました')}
   }else dialog.close()
  }
  dialog.onclose=()=>{view?.dispose();if(!saved)world?.outfit(before);dialog.remove()}
  document.body.append(dialog);dialog.showModal()
  try{view=FittingRoom(el('canvas'))}catch{el('.wearPreview').hidden=true;dialog.classList.add('wearFallback')}
  select(part)
 }
 return {load,open}
})()
