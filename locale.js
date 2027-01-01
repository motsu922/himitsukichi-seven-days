'use strict'
// Translate rendered text only. Game logic, history, saves and invitation
// codes keep their original values. Each live node remembers its source.
const YaeiLocale=(()=>{
 const names={ja:'日本語',en:'English',zh:'简体中文',ko:'한국어',th:'ไทย',pt:'Português'}
 const tags={ja:'ja',en:'en',zh:'zh-Hans',ko:'ko',th:'th',pt:'pt-PT'}
 const locales=Object.keys(names),key='yaei.language'
 const dictionaries=Object.fromEntries(locales.map(code=>[code,new Map()]))
 const formats={}
 const native=value=>String(value||'').toLowerCase().split(/[-_]/)[0]
 let saved
 try{saved=localStorage.getItem(key)}catch{}
 const preferred=[new URL(location.href).searchParams.get('lang'),saved,...(navigator.languages||[]),navigator.language].map(native)
 let active=preferred.find(code=>locales.includes(code))||'en'
 const original=new WeakMap(),cache=new Map()
 const attributes=['aria-label','title','placeholder','alt','aria-description','aria-valuetext','data-tip','data-next']
 const jp=/[ぁ-んァ-ヺ一-龥]/
 let pattern,observer
 function add(code,items,format){
  for(const [src,dst] of Object.entries(items))if(src&&typeof dst==='string')dictionaries[code].set(src,dst)
  if(format)formats[code]=format
  pattern=null;cache.clear()
 }
 function rows(items){
  for(const [src,translations] of Object.entries(items))
   translations.forEach((v,i)=>{if(v)dictionaries[locales[i+1]].set(src,v)})
  pattern=null;cache.clear()
 }
 const pick=values=>values[locales.indexOf(active)]
 function translate(value){
  if(active==='ja'||!value||!jp.test(value))return value
  if(cache.has(value))return cache.get(value)
  const d=dictionaries[active],part=value.trim()
  let next=d.get(part)??formats[active]?.(part,d)
  const perishable=part.match(/^魚と肉は入手後、(\d+)(?:行動|時間帯)で傷みます。$/)
  if(perishable){
   const n=perishable[1]
   next=pick(['','Fish and meat spoil after '+n+' time periods.','鱼和肉在'+n+'个时段后变质。','생선과 고기는 '+n+'개 시간대가 지나면 상합니다.','ปลาและเนื้อจะเสียเมื่อผ่านไป '+n+' ช่วงเวลา','O peixe e a carne estragam-se após '+n+' períodos.'])
  }
  // The washing-up choice's heading: '洗い物 3点'.
  const pile=part.match(/^洗い物 (\d+)点$/)
  if(pile){const n=pile[1];next=pick(['','Washing-up: '+n,'待洗餐具 '+n+'件','설거지 '+n+'개','จานรอล้าง '+n+' ชิ้น','Louça: '+n])}
  // The comfort row's days left (Dec 30): 'あと38日' or 'ノルマなし・あと38日'.
  const left=part.match(/^(ノルマなし・)?あと(\d+)日$/)
  if(left){
   const n=left[2],one=n==='1',free=!!left[1]
   next=pick(['',(free?'No quota · ':'')+n+(one?' day left':' days left'),(free?'无定额・':'')+'还剩'+n+'天',(free?'노르마 없음 · ':'')+n+'일 남음',(free?'ไม่มีโควตา · ':'')+'อีก '+n+' วัน',(free?'Sem meta · ':'')+(one?'Falta 1 dia':'Faltam '+n+' dias')])
  }
  // The line written at the end of a winter that met its goal.
  const goal=part.match(/^(\d+)年目のノルマ達成（(?:生活レベル|快適度) (\d+) \/ (\d+)）(?: ・ エンドレス|・次は (\d+))$/)
  if(goal){
   const [,y,got,need,to]=goal,sum=' '+got+' / '+need
   next=pick(['','Year '+y+' goal met: living standard'+sum+(to?' · Next: '+to:' · Endless'),'第'+y+'年目标达成：生活水平'+sum+(to?'・下一个目标 '+to:'・无限模式'),y+'년째 목표 달성: 생활 수준'+sum+(to?' · 다음은 '+to:' · 엔드리스'),'ถึงเป้าหมายปีที่ '+y+': ระดับความเป็นอยู่'+sum+(to?' · ถัดไป '+to:' · เล่นไม่สิ้นสุด'),'Meta do ano '+y+' cumprida: nível de vida'+sum+(to?' · A próxima: '+to:' · Sem fim')])
  }
  // Laundry's result (Dec 30), on the line or on the shelter roof.
  const wash=part.match(/^洗濯物を手洗いして(物干しに|シェルターの屋根に)干した。生活用水−2L ・ 濡れ−15 ・ 清潔＋(\d+)$/)
  if(wash){
   const n=wash[2],roof=wash[1]!=='物干しに'
   next=pick(['','Washed the laundry by hand and hung it '+(roof?'on the shelter roof':'on the line')+'. Water −2L · Damp −15 · Clean +'+n,'手洗衣物并晾在'+(roof?'棚屋顶上':'晾衣绳上')+'。生活用水−2L・潮湿−15・清洁+'+n,'빨래를 손으로 빨아 '+(roof?'쉘터 지붕에':'빨랫줄에')+' 널었다. 생활용수 −2L · 젖음 −15 · 청결 +'+n,'ซักผ้าด้วยมือแล้วตาก'+(roof?'บนหลังคาที่พัก':'บนราวตากผ้า')+' น้ำใช้ −2L · ความชื้น −15 · ความสะอาด +'+n,'Lavou a roupa à mão e estendeu '+(roof?'no telhado do abrigo':'no varal')+'. Água −2L · Umidade −15 · Limpeza +'+n])
  }
  const season=part.match(/^残り(\d+)日$/)
  if(season){
   const n=season[1]
   next=pick(['',n+(n==='1'?' day left':' days left'),'还剩'+n+'天',n+'일 남음','อีก '+n+' วัน',(n==='1'?'Resta 1 dia':'Restam '+n+' dias')])
  }
  if(next==null){
   if(!pattern){
    const keys=[...d.keys()].filter(k=>jp.test(k)&&!['の','な','に','で','と','を','は','へ','です','ます','から'].includes(k))
    const escaped=keys.sort((a,b)=>b.length-a.length).map(k=>k.replace(/[.*+?^{}$()|[\]\\]/g,'\\$&'))
    pattern=new RegExp(escaped.join('|')||'(?!)','gu')
   }
   const words=active!=='zh',latin=active==='pt'||active==='en'
   next=part.replace(/(\d+)年目/g,(_,n)=>pick(['','Year '+n,'第'+n+'年',n+'년 차','ปีที่ '+n,'Ano '+n]))
    .replace(/(\d+)日目/g,(_,day)=>pick(['','Day '+day,'第'+day+'天',day+'일차','วันที่ '+day,'Dia '+day]))
    .replace(/(\d+)時間(?!帯)/g,(_,n)=>n+pick(['','h','小时','시간',' ชม.','h']))
    .replace(/(\d+)分(?!の|析|類|割|け)/g,(_,n)=>n+pick(['',' min','分钟','분',' นาที',' min']))
    .replace(pattern,word=>words?' '+d.get(word)+' ':d.get(word))
    .replace(/(^|\s)(?:を|に|で|と|が|は|の|へ|です|ます|した|する|から|まで)(?=\s|$|[、。！])/g,' ')
    .replace(/分钟钟/g,'分钟').replace(/[\t 　]+/g,' ').replace(/\s+([。！？、：,.)）])/g,'$1').trim()
   if(latin)next=next.replace(/[（「]/g,'(').replace(/[）」]/g,')').replace(/。/g,'. ').replace(/、/g,', ').replace(/・/g,' · ').replace(/！/g,'!').replace(/？/g,'?').replace(/ +/g,' ').trim()
  }
  const result=value.replace(part,()=>next)
  if(cache.size>3000)cache.clear()
  cache.set(value,result)
  return result
 }
 function apply(node,attr=''){
  const value=attr?node.getAttribute(attr):node.data
  if(value==null)return
  const old=original.get(node)?.[attr]
  if(old&&value===old.rendered&&old.code===active)return
  const source=old&&value===old.rendered?old.source:value
  if(!jp.test(source))return
  const rendered=translate(source)
  let record=original.get(node)
  if(!record){record={};original.set(node,record)}
  record[attr]={source,rendered,code:active}
  if(value!==rendered){
   if(attr)node.setAttribute(attr,rendered)
   else node.data=rendered
  }
 }
 const skip='script,style,template,textarea,[translate=no],[contenteditable=true]'
 function visit(node){
  if(node.nodeType===3){apply(node);return}
  if(node.nodeType!==1||node.matches(skip))return
  for(const attr of attributes)if(node.hasAttribute(attr))apply(node,attr)
  for(const child of node.childNodes)visit(child)
 }
 function picker(){
  return '<label class="languageChoice" translate="no">'+CampIcons.icon('globe',18)+'<select data-language aria-label="Language / 言語">'+
   locales.map(k=>'<option lang="'+tags[k]+'" value="'+k+'"'+(k===active?' selected':'')+'>'+names[k]+'</option>').join('')+'</select>'+CampIcons.icon('down',11)+'</label>'
 }
 function render(){
  document.documentElement.lang=tags[active]
  for(const select of document.querySelectorAll('select[data-language]'))select.value=active
  if(document.querySelector('title'))visit(document.querySelector('title'))
  visit(document.body)
  window.dispatchEvent(new Event('yaeilanguage'))
 }
 function change(code){
  if(!locales.includes(code))return
  try{localStorage.setItem(key,code)}catch{}
  active=code;cache.clear();pattern=null
  render()
 }
 function init(){
  if(observer)return
  document.addEventListener('change',e=>{
   if(e.target.matches('select[data-language]'))change(e.target.value)
  },true)
  observer=new MutationObserver(changes=>{
   if(active==='ja')return
   for(const change of changes){
    const el=change.target.nodeType===3?change.target.parentElement:change.target
    if(!el?.isConnected||el.closest(skip))continue
    if(change.type==='attributes')apply(el,change.attributeName)
    else if(change.type==='characterData')apply(change.target)
    else for(const child of change.addedNodes)if(child.isConnected)visit(child)
   }
  })
  observer.observe(document.body,{childList:true,subtree:true,characterData:true,attributeFilter:attributes})
  render()
 }
 function terms(text){return locales.slice(1).map(code=>dictionaries[code].get(text)||text)}
 return {get language(){return active},add,rows,terms,init,change,translate,picker}
})()
YaeiLocale.rows({
 '上に移動':['Move up','上移','위로 이동','เลื่อนขึ้น','Mover para cima'],
 '下に移動':['Move down','下移','아래로 이동','เลื่อนลง','Mover para baixo']
})
