'use strict'
// The choice lives on the start screen until a campsite is confirmed. Opening
// the picker, looking at the map or returning to an old camp grants nothing.
const StarterFind=(()=>{
 const valid=k=>typeof k==='string'&&Salvage.types.includes(k)
 function picture(k){
  const i=Salvage.types.indexOf(k)
  return '<i class="findTile" aria-hidden="true" style="background-position:'+i%10*100/9+'% '+Math.floor(i/10)*100/9+'%"></i>'
 }
 function button(k){
  // The visible default works without power, even at a bare campsite.
  k=valid(k)?k:'camera'
  return '<button type="button" data-a="starterFind" aria-haspopup="dialog" data-choice="'+k+'">'+
   picture(k)+'<b>発見品を1つ選ぶ</b><span>'+Salvage.names[k]+'</span>'+CampIcons.icon('next',17)+'</button>'
 }
 function open(source){
  if(document.getElementById('packFind'))return
  let choice=source.dataset.choice,group=0
  const el=document.createElement('dialog'),groups=['すべて','家電','家具','塗料']
  el.id='packFind';el.setAttribute('aria-labelledby','packFindTitle')
  el.innerHTML='<div class="pfTop"><b id="packFindTitle">発見品を1つ選ぶ</b><button type="button" class="pfClose" aria-label="閉じる" autofocus>'+CampIcons.icon('x',20)+'</button></div>'+
   '<div class="pfFilters"><div>'+groups.map((g,i)=>'<button type="button" data-kind="'+i+'">'+g+'</button>').join('')+'</div>'+
   '<input type="search" placeholder="品名・行動で検索" aria-label="発見品を検索"></div>'+
   '<div class="pfOptions"></div><div class="pfActions"><div class="pfPreview" aria-live="polite"></div>'+
   '<button type="button" class="pfTake">これを持っていく</button></div>'
  const q=sel=>el.querySelector(sel),input=q('input'),list=q('.pfOptions')
  const fold=t=>t.normalize('NFKC').trim().toLowerCase()
  function preview(){
   for(const b of list.querySelectorAll('[data-find]'))b.setAttribute('aria-pressed',String(choice===b.dataset.find))
   q('.pfPreview').innerHTML=picture(choice)+'<div><b>'+Salvage.names[choice]+'</b><span>'+FindActions[choice][0]+'</span><small>'+FindActions[choice][1]+'</small></div>'
  }
  function render(){
   const term=fold(input.value)
   for(const b of el.querySelectorAll('[data-kind]'))b.setAttribute('aria-pressed',String(group===+b.dataset.kind))
   const options=Salvage.types.filter(k=>{
    if(group&&group!==(Salvage.sprays[k]?3:RareFurniture.catalog[k]?2:1))return false
    return !term||[Salvage.names[k],...FindActions[k]].some(v=>fold(v).includes(term)||fold(YaeiLocale.translate(v)).includes(term))
   })
   list.innerHTML=options.map(k=>'<button type="button" data-find="'+k+'">'+picture(k)+'<span>'+Salvage.names[k]+'</span></button>').join('')||'<p>該当する発見品がありません</p>'
   list.scrollTop=0
   preview()
  }
  input.oninput=render
  const settle=k=>{
   const next=document.createElement('template')
   next.innerHTML=button(k)
   el.close()
   source.replaceWith(next.content.firstChild)
   document.querySelector('[data-a="starterFind"]')?.focus({preventScroll:true})
  }
  el.onclick=e=>{
   const b=e.target.closest('button')
   if(!b)return
   if(b.matches('.pfClose'))el.close()
   else if(b.matches('.pfTake')&&valid(choice))settle(choice)
   else if(b.hasAttribute('data-kind')){group=+b.dataset.kind;render()}
   else if(b.hasAttribute('data-find')){choice=b.dataset.find;preview()}
  }
  el.onclose=()=>el.remove()
  document.body.append(el)
  render();el.showModal()
  if(valid(choice))list.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'})
 }
 return {button,open}
})()
YaeiLocale.rows({
 '発見品を1つ選ぶ':['Choose one find','选择一件发现品','발견품 1개 선택','เลือกของที่พบ 1 ชิ้น','Escolher um objeto'],
 'これを持っていく':['Take this','带上这件','이걸 가져가기','นำชิ้นนี้ไป','Levar este']
})
