'use strict'
const PlayerName=(()=>{
 const limit=12
 const normalize=value=>(typeof value==='string'?value:'').normalize('NFC')
  .replace(/[\u0000-\u001f\u007f-\u009f\u061c\u200b\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff\ud800-\udfff<>]/gu,'')
 const clip=value=>Array.from(value).slice(0,limit).join('')
 const clean=value=>clip(normalize(value).trim()).trimEnd()
 // Only moderate the public copy. Keep the original spelling in private saves.
 function shared(value){
  const name=clean(value)
  const folded=name.normalize('NFKC').toLowerCase()
   .replace(/\p{Default_Ignorable_Code_Point}/gu,'').replace(/。/g,'.')
   .normalize('NFD').replace(/[\u0300-\u036f]/gu,'').normalize('NFC')
  const compact=folded.replace(/[\p{P}\p{S}\s]/gu,'')
  if(!/[\p{L}\p{N}\p{S}]/u.test(folded))return ''
  // Contact handles, URLs and phone numbers, including punctuated digits.
  if(/@|https?:|www\.|[\p{L}\p{N}]\.(?:com|net|org|jp|kr|cn|tw|br|pt|th|app|io|gg|me|ly|xyz|link|co|tv|ru|us|uk|de|fr|info|site|dev|cc|to)(?:$|[^\p{L}\p{N}])/u.test(folded.replace(/\s/g,'')))return ''
  if(/\p{Nd}{7}/u.test(compact)||/(?:line|discord|telegram|insta|wechat|kakao|whatsapp)\s*[:=]/.test(folded))return ''
  if(/lineid|ライン交換|ライン教えて|連絡先交換|dmして|dmme|addme|加微信|加我qq|카톡아이디|카톡해|แอดไลน์|mechama/.test(compact))return ''
  // High-confidence terms in the six supported languages. Avoid matching
  // short ambiguous fragments inside ordinary names such as Cassie and シネマ.
  if(/死ね|殺すぞ|ぶっ殺|くたばれ|クソ野郎|セックス|ちんぽ|まんこ|レイプ|^(?:しね|シネ|ころす|殺す)$/.test(compact))return ''
  if(/fuck|bitch|asshole|nigger|faggot|killyourself|porn|^shit$|^sex$|^cunt$/.test(compact))return ''
  if(/去死|操你妈|操你媽|傻逼|色情|强奸|強姦|씨발|시발놈|개새끼|병신|죽어라|섹스/.test(compact))return ''
  if(/ไปตาย|ไอ้เหี้ย|เย็ดแม่|ควย|filhodaputa|vaitomarnocu|caralho|merda|foder|^puta$/.test(compact))return ''
  return name
 }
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
 return {clean,shared,label,field,bind,badge,rename}
})()
if(typeof module!=='undefined')module.exports=PlayerName
