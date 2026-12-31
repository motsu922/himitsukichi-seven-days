'use strict'
// Tell the player about an iron plate once, wherever it came from: a trip, the
// old road or time away. It says what the plate is good for and goes there.
const ReclaimNews=(()=>{
 let card,timer
 const hide=()=>{clearTimeout(timer);card?.remove();card=null}
 // What this many plates allow now, best first.
 function idea(){
  const stove=Layout.spa.fireStove
  if(stove&&!s.layout?.some(p=>p.type==='fireStove'))return {id:'fireStove',text:'屋根付きの焚き火コンロが作れます',go:'作り方を見る'}
  const next=Object.keys(Layout.spa).filter(k=>Layout.spa[k].iron&&k!=='fireStove'&&!s.layout?.some(p=>p.type===k)).sort((a,b)=>Layout.spa[a].iron-Layout.spa[b].iron)[0]
  return next?{id:next,text:'鉄の家具に使えます',go:'作れる物を見る'}:{id:'',text:'家具づくりに使えます',go:''}
 }
 const busy=()=>document.hidden||!!document.querySelector('dialog[open],#craft,#field,#designer,#lifeCard')||
  !document.body.matches('.play:not(.roaming,.editing,.visiting,.watching,.quiet,.fireside,.mapping)')
 function flush(){
  const book=typeof s!=='undefined'&&s?.reclaimed?.iron
  if(!book||s.end||!((book.told||0)<book.got)||card||busy())return
  const n=book.got-(book.told||0),{id,text,go}=idea()
  book.told=book.got;save()
  card=document.createElement('div')
  card.id='reclaimNews';card.setAttribute('role','status')
  card.innerHTML='<i>'+Pictos.art('iron',42)+'</i><div><b>廃材から鉄板を見つけた　＋'+n+'</b><small>'+text+'</small></div>'+
   (id?'<button type="button" data-news="go">'+icon('hammer',17)+go+'</button>':'')+'<button type="button" class="x" data-news="x" aria-label="閉じる">'+icon('x',16)+'</button>'
  card.onclick=e=>{
   const b=e.target.closest('[data-news]')
   if(!b)return
   e.stopPropagation();hide()
   if(b.dataset.news==='go'&&!Planner.running&&!Journey.current){closeMenu();Life.close();MakeMenu.reveal(id)}
  }
  document.body.append(card)
  if(typeof CampAudio!=='undefined'&&!muted)CampAudio.discovery?.()
  timer=setTimeout(hide,9000)
 }
 return {flush,hide,idea}
})()
YaeiLocale.rows({
 '屋根付きの焚き火コンロ':['Covered fire stove','带顶篝火炉','지붕 달린 모닥불 화로','เตาไฟมีหลังคา','Fogareiro coberto'],
 '鉄のテーブル':['Iron table','铁桌','철제 테이블','โต๊ะเหล็ก','Mesa de ferro'],
 '焚き火の鉄板':['Fire griddle','篝火铁板','모닥불 철판','เตาแผ่นเหล็ก','Chapa de grelhar'],
 '薪ストーブ':['Wood stove','柴火炉','장작 난로','เตาฟืน','Salamandra'],
 'ランタンスタンド':['Lantern stand','提灯架','랜턴 스탠드','ขาตั้งตะเกียง','Suporte de lanternas'],
 '雨や強風の日も火が使える':['Fire works in rain and strong wind','雨天和大风天也能用火','비바람 부는 날에도 불을 쓸 수 있음','ใช้ไฟได้แม้ฝนตกหรือลมแรง','Fogo mesmo com chuva ou vento forte'],
 '傷みにくい食卓':['A table that wears slowly','不易损坏的餐桌','잘 상하지 않는 식탁','โต๊ะที่สึกช้า','Uma mesa que se gasta devagar'],
 '串焼きの台。火を移して焼く':['A grill for skewers. Move the fire over to cook','烤串台，移火后烧烤','꼬치구이대. 불을 옮겨 구워요','เตาย่างไม้เสียบ ย้ายไฟมาย่าง','Grelha para espetadas. Passe o fogo para cá'],
 '火の薪が1本減り、冬の夜の薪も1本減る':['Fires and winter nights each need 1 log less','生火和冬夜各少用1根柴','불과 겨울밤 장작이 1개씩 줄어요','ก่อไฟและคืนฤดูหนาวใช้ฟืนน้อยลงอย่างละ 1','Menos 1 lenha no fogo e nas noites de inverno'],
 '傷まない夜の明かり':['A night light that never wears out','不会损坏的夜灯','상하지 않는 밤의 불빛','แสงยามค่ำที่ไม่สึก','Luz noturna que não se gasta'],
 '鉄板':['Iron plate','铁板','철판','แผ่นเหล็ก','Chapa de ferro'],
 '廃材から鉄板を見つけた':['Found an iron plate in the scrap','在废料中发现了铁板','폐자재에서 철판을 찾았다','พบแผ่นเหล็กในเศษวัสดุ','Achou uma chapa de ferro na sucata'],
 '廃材の中から見つけた':['found among the scrap','在废料中找到','폐자재 속에서 찾았다','พบในกองเศษวัสดุ','achada na sucata'],
 '屋根付きの焚き火コンロが作れます':['You can build a covered fire stove','可以制作带顶篝火炉','지붕 달린 모닥불 화로를 만들 수 있어요','สร้างเตาไฟมีหลังคาได้','Você pode construir um fogareiro coberto'],
 '鉄の家具に使えます':['Good for iron furniture','可用于铁制家具','철제 가구에 쓸 수 있어요','ใช้ทำเฟอร์นิเจอร์เหล็กได้','Serve para móveis de ferro'],
 '家具づくりに使えます':['Good for making furniture','可用于制作家具','가구 만들기에 쓸 수 있어요','ใช้ทำเฟอร์นิเจอร์ได้','Serve para fazer móveis'],
 '作り方を見る':['See how','查看做法','만드는 법 보기','ดูวิธีทำ','Ver como'],
 '作れる物を見る':['See what to build','查看可制作的物品','만들 수 있는 것 보기','ดูสิ่งที่สร้างได้','Ver o que dá para fazer'],
 '廃材を探しに行く':['Look for scrap','去找废料','폐자재 찾으러 가기','ไปหาเศษวัสดุ','Procurar sucata'],
 '鉄板は、集めに出かけた先の廃材から、まれに見つかります':['Iron plates turn up now and then in the scrap where you gather','外出采集时，偶尔会在废料中发现铁板','채집하러 나간 곳의 폐자재에서 가끔 철판이 나와요','แผ่นเหล็กพบได้นาน ๆ ครั้งในเศษวัสดุตามที่ที่ไปเก็บของ','Chapas de ferro aparecem às vezes na sucata dos lugares de coleta'],
 '集めながら、廃材の鉄板を探そう':['Gather while looking for iron in the scrap','一边采集一边找废料里的铁板','모으면서 폐자재의 철판을 찾자','เก็บของไปพลางหาแผ่นเหล็กในเศษวัสดุ','Colher e procurar ferro na sucata']
})
