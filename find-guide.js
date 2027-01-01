// Open explicitly so the ordinary collection keeps undiscovered names hidden.
function FindGuide(parent){
 const dialog=!parent,el=parent||document.createElement('dialog')
 el.id='findGuide';el.setAttribute('aria-labelledby','guideTitle')
 const groups=['すべて','家電','家具','塗料']
 const rows=Salvage.types.map((k,i)=>{
  const group=Salvage.sprays[k]?3:RareFurniture.catalog[k]?2:1
  const [action,detail]=FindActions[k],visit=VisitObjects.describe(k),line=VisitObjects.notes[k]
  return {i,k,group,action,detail,visit,line,search:[Salvage.names[k],action,detail,visit,line].join(' ').normalize('NFKC').toLowerCase()}
 })
 el.innerHTML='<div class="fgHead"><div><small>Y△EI　/　FIELD GUIDE</small><h2 id="guideTitle">発見品の行動一覧</h2></div>'+
  (dialog?'<button class="fgExit" aria-label="閉じる">'+CampIcons.icon('x',20)+'</button>':'<a class="fgExit" href="./">ゲームへ '+CampIcons.icon('next',16)+'</a>')+'</div>'+
  '<div class="fgTools"><input type="search" aria-label="発見品を検索" placeholder="品名・行動で検索"><div>'+groups.map((name,i)=>'<button data-kind="'+i+'">'+name+'</button>').join('')+'</div><output></output></div>'+
  '<div class="fgScroll"><p class="fgIntro">訪問中は招待時のアバターと交流します。二人の行動はゲーム内の演出で、持ち物や電力は減りません。</p>'+
  '<div class="fgLabels"><b>発見品</b><b>自分の基地</b><b>訪問中の二人</b></div><ol></ol><p class="fgNone" hidden>該当する発見品がありません</p></div>'
 const list=el.querySelector('ol'),input=el.querySelector('input'),buttons=el.querySelectorAll('[data-kind]')
 if(!dialog)el.querySelector('.fgExit').insertAdjacentHTML('beforebegin',YaeiLocale.picker())
 let group=0
 function render(){
  const term=input.value.trim().normalize('NFKC').toLowerCase()
  const show=rows.filter(r=>(!group||r.group===group)&&(r.search.includes(term)||
   [Salvage.names[r.k],r.action,r.detail,r.visit,r.line].some(text=>text&&YaeiLocale.translate(text).normalize('NFKC').toLowerCase().includes(term))))
  for(const [i,b] of buttons.entries())b.setAttribute('aria-pressed',String(group===i))
  el.querySelector('output').textContent=show.length+' / '+rows.length
  el.querySelector('.fgNone').hidden=!!show.length
  list.innerHTML=show.map(({group,k,i,action,detail,visit,line})=>
   '<li><div class="fgName"><i aria-hidden="true" style="background-position:'+i%10*100/9+'% '+Math.floor(i/10)*100/9+'%"></i><div><small>'+groups[group]+'　'+String(i+1).padStart(2,'0')+'</small><b>'+Salvage.names[k]+'</b></div></div>'+
   '<div class="fgHome"><b>'+action+'</b><span>'+detail+'</span></div><div class="fgGuest"><b>'+visit+'</b>'+(line?'<span>「'+line+'」</span>':'')+'</div></li>').join('')
  list.parentNode.scrollTop=0
 }
 input.addEventListener('input',render)
 for(const b of buttons)b.onclick=()=>{group=+b.dataset.kind;render()}
 render()
 if(dialog){
  document.body.append(el)
  const exit=el.querySelector('.fgExit')
  exit.autofocus=true;exit.onclick=()=>el.close()
  el.onclose=()=>{window.removeEventListener('yaeilanguage',render);el.remove()}
  el.showModal()
 }
 window.addEventListener('yaeilanguage',render)
}
