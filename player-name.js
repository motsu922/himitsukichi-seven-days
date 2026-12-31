'use strict'
const PlayerName=(()=>{
 const limit=12
 const normalize=value=>(typeof value==='string'?value:'').normalize('NFC')
  .replace(/[\u0000-\u001f\u007f-\u009f\u061c\u200b\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff\ud800-\udfff<>]/gu,'')
 const clip=value=>Array.from(value).slice(0,limit).join('')
 const clean=value=>clip(normalize(value).trim()).trimEnd()
 const label=value=>clean(value)||'キャンパー'
 function field(id='playerName'){
  return '<label class="nameEntry">'+CampIcons.icon('person',19)+'<span>プレイヤー名</span>'+
   '<input id="'+id+'" type="text" aria-label="プレイヤー名" placeholder="キャンパー" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done"><small>0/12</small></label>'
 }
 function bind(input,value){
  input.value=clean(value)
  function change(){
   const text=clip(normalize(input.value).trimStart())
   if(input.value!==text)input.value=text
   input.nextElementSibling.textContent=Array.from(text).length+'/'+limit
  }
  // Do not truncate a Japanese IME conversion before it is committed.
  input.oncompositionend=change
  input.oninput=e=>{if(!e.isComposing)change()}
  input.onblur=()=>{input.value=clean(input.value);change()}
  input.onkeydown=e=>{
   e.stopPropagation()
   if(e.key==='Enter'&&!e.isComposing&&!input.form)input.blur()
  }
  change()
 }
 function badge(value){
  const button=document.createElement('button')
  button.id='camperName'
  button.type='button'
  button.dataset.a='renamePlayer'
  button.title='プレイヤー名を変更'
  button.innerHTML=CampIcons.icon('person',19)+'<bdi></bdi>'+CampIcons.icon('edit',13)
  button.querySelector('bdi').textContent=label(value)
  if(clean(value))button.querySelector('bdi').translate=false
  button.setAttribute('aria-label','プレイヤー名を変更')
  return button
 }
 function rename(){
  const dialog=document.createElement('dialog')
  dialog.id='nameDialog'
  dialog.setAttribute('aria-label','プレイヤー名を変更')
  dialog.innerHTML='<form id="renamePlayer"><header><b>名前を変更</b><button type="button" class="circle" aria-label="閉じる">'+icon('x',19)+'</button></header>'+
   field('newPlayerName')+'<p>空欄なら「キャンパー」と表示します。</p><button type="submit" class="go">保存</button></form>'
  const input=dialog.querySelector('input')
  bind(input,s.playerName)
  dialog.querySelector('.circle').onclick=()=>dialog.close()
  dialog.querySelector('form').onsubmit=e=>{
   e.preventDefault()
   s.playerName=clean(input.value)
   const ok=save()
   dialog.close()
   hud()
   if(ok)notice('プレイヤー名を変更しました')
  }
  dialog.onclose=()=>dialog.remove()
  document.body.append(dialog)
  dialog.showModal()
  input.focus()
  input.select()
 }
 return {clean,label,field,bind,badge,rename}
})()
if(typeof module!=='undefined')module.exports=PlayerName
