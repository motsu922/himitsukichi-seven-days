const CampShare=(()=>{
 const help=name=>' aria-label="'+name+'" title="'+name+'" data-tip="'+name+'"'
 function postcard({outside,inside},day,place,period){
  const canvas=document.createElement('canvas')
  canvas.width=2140;canvas.height=1160
  const g=canvas.getContext('2d'),paper='#fff9e6',ink='#214c3c',seal='#b94a26'
  g.fillStyle=paper;g.fillRect(0,0,2140,1160)
  g.drawImage(outside,36,36,1242,900)
  g.drawImage(inside,1294,36,810,900)
  function label(text,x,y,size,color,maxWidth){
   g.fillStyle=color;g.font='900 '+size+'px Round,"Yu Gothic",sans-serif'
   g.fillText(YaeiLocale.translate(text),x,y,maxWidth)
  }
  // A printed location footer and a two-ring postmark, clear of both views.
  g.fillStyle=ink;g.beginPath();g.arc(134,1048,71,0,Math.PI*2);g.fill()
  g.fillStyle='#ffcc64';g.beginPath();g.arc(160,1025,15,0,Math.PI*2);g.fill()
  g.strokeStyle=paper;g.lineWidth=8;g.lineJoin='round'
  g.beginPath();g.moveTo(83,1072);g.lineTo(121,1013);g.lineTo(143,1047);g.lineTo(154,1038);g.lineTo(184,1072);g.closePath();g.stroke()
  label(document.title,240,1037,61,ink,1130)
  label(place+'　・　'+period,243,1101,42,'#617566',1000)
  g.save();g.translate(1950,1035);g.rotate(-.127)
  g.strokeStyle=seal;g.lineWidth=6
  for(const r of [93,106]){g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.stroke()}
  for(let i=-1;i<=1;i++){
   const y=i*23
   g.beginPath();g.moveTo(-391,y);g.bezierCurveTo(-270,y-52,-229,y+52,-119,y);g.stroke()
  }
  g.textAlign='center';label('滞 在',0,-29,31,seal,112);label(day+'日目',0,33,46,seal,150)
  g.restore()
  return canvas
 }
 function open(){
  if(!s||document.querySelector('dialog[open],#watchBar,#field,#craft,.editing,.visiting')||Planner.running)return
  const day=Math.floor(s.turn/4)+1,period=Game.periods[s.turn%4]
  const place=[Game.maps[s.map][0],s.site?.title].filter(Boolean).join('　')
  const text=place+'で過ごす'+day+'日目。私の秘密基地に遊びに来てください！ #YAEI'
  const panel=document.createElement('dialog')
  panel.id='campShare';panel.setAttribute('aria-labelledby','shareTitle')
  const send=CampIcons.svg('<path fill="#7ad5e0" d="M2 10 22 2l-7 19-4-8Z"/><path fill="#fff3bb" d="M2 10 22 2 11 13Z"/><path fill="#48aea8" d="m11 13-2 6 4-3Z"/>',22,'send')
  const download=CampIcons.icon('download',22)
  const duplicate=CampIcons.icon('copy',22)
  const cross=CampIcons.svg('<path d="M20 3 4 21" stroke="#84ddc9" stroke-width="2.5"/><path d="M3 3h5.4L21 21h-5.4Z" fill="#ffdb89" stroke="#ffefd0" stroke-width="1.2"/>',22,'post')
  panel.innerHTML='<header><b id="shareTitle">'+icon('mountain',23)+'基地の絵はがき</b><button class="circle"'+help('閉じる')+'>'+CampIcons.icon('x',22)+'</button></header>'+
   '<div class="postPreview">写真を準備中…</div><div class="postBar"><div class="postActions">'+
   '<button data-post="native" hidden'+help('写真と招待リンクをまとめて共有')+'>'+send+'共有</button>'+
   '<a data-post="save" hidden'+help('絵はがきを写真として保存')+'>'+download+'<span>保存</span></a>'+
   '<button data-post="copy" disabled'+help('招待文とリンクをコピー')+'>'+duplicate+'</button>'+
   '<a data-post="x" hidden target="_blank" rel="noopener noreferrer"'+help('Xの投稿画面を開く')+'>'+cross+'</a></div>'+
   '<p class="shareHint"></p></div><textarea hidden readonly aria-label="コピー用の招待文"></textarea><p role="status">招待を準備中…</p>'
  const find=q=>panel.querySelector(q),button=id=>find('[data-post='+id+']')
  const save=button('save'),native=button('native'),copy=button('copy'),x=button('x')
  const hint=find('.shareHint'),status=find('[role=status]'),preview=find('.postPreview')
  let objectURL
  find('.circle').onclick=()=>panel.close()
  panel.onclose=()=>{panel.remove();if(objectURL)URL.revokeObjectURL(objectURL)}
  document.body.append(panel);panel.showModal()
  let image
  try{
   image=postcard(world.postcard(),day,place,period)
   image.setAttribute('aria-label','基地の外観とキャンプ中の様子');preview.replaceChildren(image)
  }catch{preview.textContent='写真を用意できませんでした。'}
  const jpeg=new Promise(resolve=>{
   if(!image)return resolve(null)
   try{image.toBlob(resolve,'image/jpeg',.94)}catch{resolve(null)}
  })
  const invitation=Promise.resolve().then(()=>Visits.shareLink(s)).catch(()=>null)
  Promise.all([jpeg,invitation]).then(([blob,url])=>{
   if(!panel.open)return
   const linked=typeof url==='string'&&url.length<=8300&&/^https?:\/\//.test(url)
   const filename='Y△EI-day'+day+'.jpg'
   let message=linked?text+'\n'+url:place+'の秘密基地　'+day+'日目 #YAEI'
   const issues=[]
   if(blob){
    objectURL=URL.createObjectURL(blob)
    save.href=objectURL;save.download=filename;save.hidden=false
    try{
     const data={title:document.title,files:[new File([blob],filename,{type:'image/jpeg'})],text:message}
     if(navigator.share&&navigator.canShare?.(data)){
      if(!linked)for(const attr of ['aria-label','title','data-tip'])native.setAttribute(attr,'絵はがきを共有')
      native.hidden=false
      native.onclick=async()=>{
       try{await navigator.share({...data,text:message})}
       catch(err){if(err.name!=='AbortError')status.textContent='共有できませんでした。写真の保存もお試しください。'}
      }
     }
    }catch{}
   }else issues.push('写真を保存できません。')
   if(!linked)issues.push('招待リンクを作れませんでした。基地が大きすぎる可能性があります。')
   copy.disabled=!linked
   copy.onclick=async()=>{
    const selected=message
    try{
     await navigator.clipboard.writeText(selected)
     if(message===selected){copy.innerHTML=CampIcons.icon('check',22);status.textContent='招待文とリンクをコピーしました。'}
    }
    catch{
     if(message!==selected)return
     const input=find('textarea')
     input.value=message;input.hidden=false;input.focus();input.select()
     status.textContent='選択した招待文をコピーしてください。'
    }
   }
   function select(link){
    if(linked)message=text+'\n'+link
    copy.innerHTML=duplicate
    find('textarea').hidden=true;find('textarea').value=''
    const intent=new URL('https://twitter.com/intent/tweet')
    intent.searchParams.set('text',linked?text:message)
    if(linked)intent.searchParams.set('url',link)
    x.hidden=intent.href.length>2000
    x.href=intent.href
    hint.innerHTML=blob&&!x.hidden?CampIcons.svg('<path d="M20 11 11 20A6 6 0 0 1 3 12l9-9a4 4 0 0 1 6 6l-9 9a2 2 0 0 1-3-3l8-8" stroke-width="3.8"/><path d="M20 11 11 20A6 6 0 0 1 3 12l9-9a4 4 0 0 1 6 6l-9 9a2 2 0 0 1-3-3l8-8" stroke="#64d3ce" stroke-width="1.6"/>',22,'attach')+'Xには保存した写真を手動で添付':''
    status.textContent=issues.join(' ')+(x.hidden?'X用のリンクが長いため、短くするか招待文をコピーしてください。':'')
   }
   select(url)
   if(linked)Visits.linkOptions(panel,s,url,select,find('.postBar'))
  })
 }
 return {open}
})()
