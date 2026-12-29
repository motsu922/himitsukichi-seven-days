// Local appearance preference, independent of the camp save and shared links.
const Wardrobe=(()=>{
 const key='campOutfitV1'
 const pieces={
  cap:['キャップ','#d1572e','夕焼け','M5 19Q5 6 15 6t10 13Zm0 0h20l5 5H14Q4 24 5 19ZM15 6q6 4 5 13M13 5h4'],
  jacket:['ジャケット','#3a7369','常緑','M12 5 4 9 1 24l6 1 3-12-1 15h14l-1-15 3 12 6-1-3-15-8-4-4 5ZM16 10v18m-6-9 3-2m9 2-3-2'],
  pants:['パンツ','#424b50','岩石','M8 4h16l3 24h-8l-3-15-3 15H5ZM8 8h16M7 14l5-4m13 4-5-4'],
  boots:['ブーツ','#875737','栗色','M5 6h13l1 10 8 3q3 1 2 7H4ZM4 22h25M5 10h13m-5 3h6m-6 3h6']
 }
 const palette=[['#315280','藍色'],['#a04243','木いちご'],['#cc9134','山吹'],['#718344','若草'],['#8b5981','山ぶどう'],['#dacbb0','生成り'],['#252931','墨色']]
 const options=part=>[[pieces[part][1],pieces[part][2]],...palette]
 const defaults=()=>Object.fromEntries(Object.keys(pieces).map(k=>[k,pieces[k][1]]))
 let session
 function load(){
  const value=defaults()
  let stored=session
  if(!stored)try{stored=JSON.parse(localStorage.getItem(key))}catch{}
  for(const k in value)if(options(k).some(([hex])=>hex===stored?.[k]))value[k]=stored[k]
  return value
 }
 function open(){
  if(document.getElementById('wardrobe'))return
  closeMenu()
  const before=load(),dialog=document.createElement('dialog')
  let draft={...before},part='jacket',saved=false
  dialog.id='wardrobe'
  dialog.setAttribute('aria-label','着替え')
  dialog.innerHTML=`<div class="wearHead"><b>着替え</b><button class="circle" title="全身を確認" aria-label="全身を確認" data-tip="全身を確認" data-peek aria-pressed="false">${icon('eye',18)}</button><button class="circle" title="変更せず閉じる" aria-label="変更せず閉じる" data-tip="変更せず閉じる" data-dismiss>${icon('x',17)}</button></div>
   <div class="wearParts">${Object.entries(pieces).map(([id,[title,,,d]])=>`<button data-wear="${id}" title="${title}" aria-label="${title}" data-tip="${title}"><svg viewBox="0 0 32 32" stroke="#303f37" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${d}"/></svg>${title}</button>`).join('')}</div>
   <div class="wearCaption" role="status"></div>
   <div class="wearColors"></div>
   <div class="wearFoot"><button data-reset title="最初の配色に戻す" aria-label="最初の配色に戻す" data-tip="最初の配色に戻す"><span aria-hidden="true">↺</span> 初期色</button><button data-save>✓ 決定</button></div>`
  const el=sel=>dialog.querySelector(sel)
  function render(){
   for(const btn of dialog.querySelectorAll('[data-wear]')){
    btn.setAttribute('aria-pressed',btn.dataset.wear===part)
    btn.querySelector('svg').setAttribute('fill',draft[btn.dataset.wear])
   }
   for(const btn of dialog.querySelectorAll('[data-color]')){
    const selected=btn.dataset.color===draft[part]
    btn.setAttribute('aria-pressed',selected)
    if(selected)el('.wearCaption').textContent=pieces[part][0]+'　/　'+btn.title
   }
   world?.outfit(draft)
  }
  function select(k){
   part=k
   el('.wearColors').innerHTML=options(k).map(([hex,name])=>`<button data-color="${hex}" style="--dye:${hex}" aria-label="${name}" title="${name}" data-tip="${name}"></button>`).join('')
   render()
  }
  dialog.onclick=e=>{
   const btn=e.target.closest('button')
   if(!btn)return
   if(btn.hasAttribute('data-peek')){
    const peek=dialog.classList.toggle('wearPeek')
    btn.setAttribute('aria-pressed',peek)
    btn.dataset.tip=btn.title=peek?'色選びに戻る':'全身を確認'
    btn.setAttribute('aria-label',btn.title)
    btn.innerHTML=icon(peek?'shirt':'eye',18)
   }else if(btn.dataset.wear)select(btn.dataset.wear)
   else if(btn.dataset.color){draft[part]=btn.dataset.color;render()}
   else if(btn.hasAttribute('data-reset')){draft=defaults();render()}
   else if(btn.hasAttribute('data-save')){
    session={...draft};saved=true;dialog.close()
    try{localStorage.setItem(key,JSON.stringify(session))}catch{notice('今回だけ配色を変更しました')}
   }else dialog.close()
  }
  dialog.onclose=()=>{if(!saved)world?.outfit(before);dialog.remove()}
  document.body.append(dialog);select(part);dialog.showModal()
 }
 return {load,open}
})()
