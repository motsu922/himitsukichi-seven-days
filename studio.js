const Studio=(()=>{
 const modes={RFeasel:'絵を描く',RFdesk:'旅の日記',computer:'旅の日記',RFloom:'布を織る',RFpottery:'器をつくる',camera:'記念撮影'}
 const has=k=>Object.hasOwn(modes,k)
 const palette=['#26483d','#517d6c','#2e699b','#a8c6d5','#f1bc55','#cd6840','#ab4053','#794c75','#573728','#fffcf0']
 const {min,max,abs,PI}=Math
 function open(index){
  if(!s||s.end||Planner.running||document.getElementById('studio')||document.body.matches('.watching,.visiting,.editing,.roaming'))return
  const k=Layout.initial(s)[index]?.type
  if(!has(k))return
  const reason=Appliances.reason(s,k)
  if(reason){notice(reason);return}
  const journal=k==='RFdesk'||k==='computer',photo=k==='camera',loom=k==='RFloom',clay=k==='RFpottery',paint=k==='RFeasel'
  const panel=document.createElement('dialog')
  panel.id='studio';panel.setAttribute('aria-label',modes[k])
  const control=(id,label)=>'<button data-studio="'+id+'">'+label+'</button>'
  panel.innerHTML='<header><b>'+modes[k]+'</b><small>'+Salvage.names[k]+'</small>'+control('close','×')+'</header>'+
   (journal?'<textarea aria-label="今日のできごと" maxlength="240" placeholder="今日のできごとを書こう…"></textarea><div class="studioPages"></div>':
   '<canvas width="900" height="560" aria-label="'+modes[k]+'"></canvas><div class="studioTray"></div>')+
   '<p role="status"></p><div class="studioActions">'+(journal?'':control('save','PNG保存'))+
   control('finish',journal?'日記を保存'+(k==='computer'?' ・ 20 Wh':''):photo?'撮影を終える':'完成')+'</div>'
  const el=q=>panel.querySelector(q),button=id=>el('[data-studio="'+id+'"]'),hint=el('[role=status]')
  const finish=button('finish'),save=button('save'),paper=el('canvas'),tray=el('.studioTray'),text=el('textarea')
  const c=paper?.getContext('2d'),records='campStudioJournal.v1'
  let commit=false,entries=[]
  function ready(value){finish.disabled=!value;if(save)save.disabled=!value}
  ready(false)
  if(journal){
   try{
    const stored=JSON.parse(localStorage.getItem(records)||'[]')
    if(!Array.isArray(stored))throw Error()
    entries=stored
    for(const entry of entries){
     if(typeof entry?.body!=='string'||typeof entry.title!=='string')continue
     const page=document.createElement('details'),title=document.createElement('summary'),body=document.createElement('p')
     title.textContent=entry.title+'　'+entry.body.slice(0,18)
     body.textContent=entry.body;page.append(title,body);el('.studioPages').append(page)
    }
    text.oninput=()=>{
     ready(!!text.value.trim())
     hint.textContent=text.value.length+' / 240 字　このブラウザだけに保存'
    }
    text.oninput()
   }catch{hint.textContent='日記を読み込めません。ブラウザの保存設定を確認してください。';text.disabled=true}
  }else if(photo){
   tray.innerHTML=control('outside','基地の全景')+control('inside','ポートレート')+control('shutter','撮影')
   let pictures,view='outside'
   function preview(){
    const image=pictures[view]
    paper.width=image.width;paper.height=image.height;c.drawImage(image,0,0)
    for(const id of ['outside','inside'])button(id).setAttribute('aria-pressed',id===view)
   }
   for(const id of ['outside','inside'])button(id).onclick=()=>{view=id;preview()}
   button('shutter').onclick=()=>{
    try{
     pictures=world.postcard();preview();ready(true);button('outside').disabled=button('inside').disabled=false
     hint.textContent='撮影しました。保存したい写真を選んでください。'
     button('shutter').textContent='撮り直す'
    }catch{hint.textContent='撮影できませんでした。もう一度お試しください。'}
   }
   // The first exposure is the viewfinder. Only the shutter completes a shot.
   try{
    pictures=world.postcard();preview()
    hint.textContent='構図を選び、撮影ボタンを押してください。'
   }catch{
    button('outside').disabled=button('inside').disabled=true
    hint.textContent='プレビューを表示できませんでした。'
   }
  }else{
   tray.innerHTML='<div class="studioColors"></div>'+(paint?'<label>太さ<input type="range" min="2" max="64" value="12"></label>':'')+control('undo','一つ戻す')+control('reset','最初から')
   const controls=el('.studioColors'),undo=button('undo'),width=el('input')
   let color=palette[clay?5:0],drag=null,prev,rows,shape,history=[],earlier=false
   hint.textContent=paint?'指やマウスで自由に描こう。右端の白で消せます。':loom?'糸の色を選び、織りたい段をタップ。上下になぞると連続で織れます。':'器の側面を左右になぞって形を整え、釉薬の色を選ぼう。'
   for(const [i,tint] of palette.entries()){
    const swatch=document.createElement('button')
    swatch.style.background=tint
    swatch.setAttribute('aria-label',['深緑','青磁','藍','空','山吹','柿','紅','紫','茶',paint?'消しゴム':'白'][i])
    swatch.setAttribute('aria-pressed',color===tint)
    swatch.onclick=()=>{
     controls.querySelector('[aria-pressed=true]').setAttribute('aria-pressed','false')
     swatch.setAttribute('aria-pressed','true');color=tint
     if(clay)pot()
    }
    controls.append(swatch)
   }
   function rect(t,x,y,w,h){c.fillStyle=t;c.fillRect(x,y,w,h)}
   function oval(t,x,y,w,h){
    c.fillStyle=t;c.beginPath();c.ellipse(x,y,w,h,0,0,PI*2);c.fill()
   }
   function weave(){
    rect('#31251e',0,0,900,560)
    for(let i=0;i<48;i++){
     const x=96+i*15
     rect('#cdb08c',x,0,6,560);rect('#fff0d0',x,0,2,560)
    }
    rows.forEach((thread,j)=>{
     if(!thread)return
     const y=40+j*20
     rect(thread,88,y,724,20);rect('#ffffff29',88,y,724,3);rect('#16132536',88,y+16,724,4)
     for(let i=j%2;i<48;i+=2){
      const x=96+i*15
      rect('#17142138',x-2,y,10,19);rect('#f4e1b89e',x,y,6,18);rect('#fffcdfbf',x,y,2,17)
     }
    })
    for(const x of [30,822]){
     rect('#7e4328',x,0,48,560);rect('#cf8950',x+3,0,39,560);rect('#f5bd71',x+8,0,3,560)
     for(const y of [30,530])oval('#4a2b22',x+22,y,8,8)
    }
   }
   function pot(){
    const bg=c.createLinearGradient(0,0,0,560)
    bg.addColorStop(0,'#e6cfae');bg.addColorStop(.8,'#fff4d5');bg.addColorStop(1,'#966446')
    rect(bg,0,0,900,560);oval('#654633',450,491,286,54);oval('#a67751',450,474,286,54)
    oval('#644026',450,474,249,46);oval('#c29870',450,474,238,43)
    oval('#41261665',450,480,198,36)
    const glaze=c.createLinearGradient(150,0,750,0)
    for(const [stop,tone] of [[0,'#21180ba1'],[.25,'#21180b00'],[.34,'#ffffff73'],[.5,'#ffffff0a'],[.83,'#1b131182'],[1,'#24151112']])glaze.addColorStop(stop,tone)
    for(let i=80;i>=0;i--){
     const r=shape[i],y=75+i*5
     oval(color,450,y,r,r*.16);oval(glaze,450,y,r,r*.16)
     c.beginPath();c.ellipse(450,y,r,r*.16,0,0,PI);c.strokeStyle=i%3?'#fff2ce21':'#21140b25';c.lineWidth=1.5;c.stroke()
    }
    oval('#fff4dd8c',450,75,shape[0],shape[0]*.16)
    oval(color,450,75,shape[0]-5,shape[0]*.16-2)
    oval('#1b1016ab',450,75,shape[0]-12,shape[0]*.16-4)
   }
   function refresh(){
    if(clay)pot()
    if(loom)weave()
    undo.disabled=!history.length
    ready(earlier||!!history.length)
   }
   function reset(){
    history=[];earlier=false;rows=Array(24).fill(null);shape=Array(81).fill(148)
    rect(palette.at(-1),0,0,900,560);refresh()
   }
   button('reset').onclick=reset
   undo.onclick=()=>{
    const old=history.pop()
    if(paint)c.putImageData(old,0,0)
    else if(clay)shape=old
    else rows=old
    refresh()
   }
   function change(e){
    const r=paper.getBoundingClientRect(),x=(e.clientX-r.left)*900/r.width,y=(e.clientY-r.top)*560/r.height
    if(paint){
     c.strokeStyle=color;c.lineWidth=+width.value;c.lineCap='round'
     c.beginPath();c.moveTo(prev?.x??x,prev?.y??y);c.lineTo(x,y);c.stroke()
     if(!prev)oval(color,x,y,+width.value/2,+width.value/2)
    }else if(loom){
     const row=v=>max(0,min(23,Math.floor((v-40)/20))),a=row(y),b=row(prev?.y??y)
     for(let i=min(a,b);i<=max(a,b);i++)rows[i]=color
    }else{
     const level=max(0,min(80,(y-75)/5)),radius=min(277,max(45,abs(x-450)))
     shape=shape.map((v,i)=>v+(radius-v)*Math.exp(-((i-level)**2)/90)*.62)
    }
    prev={x,y};refresh()
   }
   paper.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return
    history.push(paint?c.getImageData(0,0,900,560):(clay?shape:rows).slice())
    if(history.length>12){earlier=true;history.shift()}
    drag=e.pointerId;prev=null;paper.setPointerCapture(drag);change(e)
   }
   paper.onpointermove=e=>{if(e.pointerId===drag)change(e)}
   paper.onlostpointercapture=()=>drag=null
   reset()
  }
  if(save)save.onclick=()=>{
   const link=document.createElement('a')
   link.download=modes[k]+'.png';link.href=paper.toDataURL('image/png');link.click()
  }
  finish.onclick=()=>{
   if(!panel.open||commit||finish.disabled||Appliances.reason(s,k))return
   if(journal){
    const title=(Math.floor(s.turn/4)+1)+'日目・'+['朝','昼','夕','夜'][s.turn%4]+'　'+Game.maps[s.map][0]
    try{localStorage.setItem(records,JSON.stringify([{title,body:text.value.trim()},...entries]))}
    catch{hint.textContent='保存できませんでした。ブラウザの空き容量を確認してください。';return}
   }
   commit=true;panel.close()
  }
  button('close').setAttribute('aria-label','閉じる');button('close').onclick=()=>panel.close()
  panel.onkeydown=e=>e.stopPropagation()
  panel.onclose=()=>{
   panel.remove();CampTime.observe(false);Autonomy.reset()
   if(commit){commit=false;perform('device',k,false,index)}
  }
  document.body.append(panel);CampTime.observe(true);panel.showModal()
  if(journal)text.focus()
 }
 return {has,open}
})()
