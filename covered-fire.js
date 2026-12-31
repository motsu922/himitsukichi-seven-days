'use strict'
// Rain and the camp fire (user's ask, Dec 31): a fire in the open cannot be used
// on a rainy day. Wherever that stops the player, the ways to use it again are
// one press away: move the fire under a tarp that is up, put a tarp over it, or
// build the covered stove.
const FireRoof=(()=>{
 // 'now': it is raining on the fire. 'soon': rain comes in the next time slot.
 function need(p){
  if(!p||p.end||!p.site)return ''
  const k=Game.rainOnFire(p,1)
  return k===0?'now':k===1&&(p.pit||!p.bare)?'soon':''
 }
 const stove=()=>!!Layout.spa.fireStove
 function ways(p){
  const plan=Layout.initial(p.bare&&!p.pit?{...p,pit:[1,2]}:p),list=[]
  const under=p.pit||!p.bare?Layout.underCover(plan,p.site):null
  if(under)list.push({id:'move',pic:'fire',name:'焚き火をタープの下へ動かす',at:under})
  else{
   const type=['tarp','roof'].find(k=>Layout.overFire(plan,k,p.site)),kind=type||'tarp',wood=Layout.woodFor({type:kind},p)
   list.push({id:'tarp',pic:kind,name:'火の上にタープを張る',type:kind,at:type?Layout.overFire(plan,type,p.site):null,cost:Pictos.amount('lumber',wood,(p.lumber||0)<wood)})
  }
  if(stove()&&!p.layout?.some(q=>q.type==='fireStove')){
   const n=Layout.spa.fireStove.iron
   list.push({id:'stove',pic:'fireStove',name:'屋根付きの焚き火コンロを作る',cost:Pictos.amount('iron',n,(p.iron||0)<n)})
  }
  return list
 }
 function help(p,plain=false){
  const when=need(p)
  if(!when)return ''
  const text=when==='now'?'雨の日は、屋根の下の焚き火だけ使えます':'もうすぐ雨。屋根のない焚き火は消えます'
  return '<div class="fireHelp" data-when="'+when+'"><p>'+icon('rain',18)+'<span>'+text+'</span></p>'+
   (plain===true&&Journey.current||!world?'':ways(p).map(w=>'<button type="button" data-fire="'+w.id+'">'+BuildArt.pict(w.pic,26)+'<b>'+w.name+'</b>'+(w.cost||'')+icon('next',16)+'</button>').join(''))+'</div>'
 }
 function go(id){
  if(!s||s.end||Planner.running||Journey.current)return
  const way=ways(s).find(w=>w.id===id)
  if(!way)return
  closeMenu();Life.close()
  if(id==='move')return startEditor({index:Layout.initial(s).findIndex(p=>p.type==='fire'),at:way.at})
  if(id==='stove')return MakeMenu.reveal('fireStove')
  if(Layout.woodFor({type:way.type},s)>(s.lumber||0))return MakeMenu.reveal(way.type)
  if(!way.at){notice('火の上にタープを張る空きがありません。焚き火か、まわりの物を動かしましょう');return startEditor({index:Layout.initial(s).findIndex(p=>p.type==='fire')})}
  startEditor({item:way.type,at:way.at})
 }
 document.addEventListener('click',e=>{
  const b=e.target.closest?.('[data-fire]')
  if(!b||b.disabled)return
  e.stopPropagation();go(b.dataset.fire)
 })
 return {need,ways,help,go}
})()
YaeiLocale.rows({
 '雨で火が使えない':['Rain: no open fire','下雨，不能用火','비가 와서 불을 쓸 수 없음','ฝนตก ใช้ไฟไม่ได้','Chuva: sem fogo aberto'],
 '雨の日は、屋根の下の焚き火だけ使えます':['On rainy days only a fire under a roof can be used','雨天只能使用屋顶下的篝火','비 오는 날에는 지붕 아래 모닥불만 쓸 수 있어요','วันฝนตกใช้ได้เฉพาะกองไฟใต้หลังคา','Em dias de chuva só dá para usar fogo coberto'],
 'もうすぐ雨。屋根のない焚き火は消えます':['Rain soon. An open fire will go out','快下雨了，没有屋顶的篝火会熄灭','곧 비가 와요. 지붕 없는 모닥불은 꺼져요','ฝนกำลังมา กองไฟที่ไม่มีหลังคาจะดับ','Vem chuva. O fogo sem cobertura apaga-se'],
 '焚き火をタープの下へ動かす':['Move the fire under the tarp','把篝火移到天幕下','모닥불을 타프 아래로 옮기기','ย้ายกองไฟไปใต้ทาร์ป','Mover o fogo para baixo do toldo'],
 '火の上にタープを張る':['Put a tarp over the fire','在篝火上方搭天幕','불 위에 타프 치기','กางทาร์ปเหนือกองไฟ','Montar um toldo sobre o fogo'],
 '火の上にタープを張る空きがありません。焚き火か、まわりの物を動かしましょう':['No room for a tarp over the fire. Move the fire or the things around it','篝火上方没有搭天幕的空间。请移动篝火或周围的物品','불 위에 타프를 칠 자리가 없어요. 모닥불이나 주변 물건을 옮기세요','ไม่มีที่กางทาร์ปเหนือกองไฟ ลองย้ายกองไฟหรือของรอบ ๆ','Não há espaço para um toldo sobre o fogo. Mova o fogo ou o que está à volta'],
 'この下の焚き火は、雨の日も使えます':['The fire under this works on rainy days too','这下面的篝火雨天也能用','이 아래 모닥불은 비 오는 날에도 쓸 수 있어요','กองไฟใต้นี้ใช้ได้แม้ฝนตก','O fogo aqui debaixo funciona mesmo com chuva'],
 '雨の日も使える':['Works in the rain','雨天可用','비 와도 사용 가능','ใช้ได้แม้ฝนตก','Funciona à chuva'],
 '雨の日は使えない':['Not in the rain','雨天不可用','비 오면 사용 불가','ใช้ไม่ได้เมื่อฝนตก','Não funciona à chuva'],
 '焚き火は屋根の下だけ使えます':['Fires only under a roof','篝火只能在屋顶下使用','모닥불은 지붕 아래에서만','ก่อไฟได้เฉพาะใต้หลังคา','Fogo só debaixo de cobertura'],
 '次は雨 ・ 屋根のない焚き火は消えます':['Rain next ・ An open fire will go out','接下来有雨 ・ 没有屋顶的篝火会熄灭','다음은 비 ・ 지붕 없는 모닥불은 꺼져요','ช่วงต่อไปฝน ・ กองไฟไม่มีหลังคาจะดับ','A seguir chuva ・ O fogo sem cobertura apaga-se'],
 '雨で焚き火が消えた':['The rain put out the fire','雨浇灭了篝火','비에 모닥불이 꺼졌다','ฝนทำให้กองไฟดับ','A chuva apagou o fogo'],
 '火の上に屋根がなく、雨で火が消えた':['With no roof over it, the rain put out the fire','篝火上方没有屋顶，被雨浇灭了','불 위에 지붕이 없어 비에 꺼졌다','ไม่มีหลังคาเหนือไฟ ฝนจึงดับไฟ','Sem cobertura, a chuva apagou o fogo'],
 '温かい料理の満腹度が8増える':['Hot meals fill you 8 more','热菜的饱腹度增加8','따뜻한 요리의 포만감이 8 늘어요','อาหารร้อนอิ่มเพิ่มขึ้น 8','Refeições quentes saciam mais 8'],
 '雨よけ＋65。雨の日も基地の中が濡れにくくなる':['Rain cover +65. The camp stays drier on rainy days','防雨＋65。雨天营地也不容易淋湿','비 가림 +65. 비 오는 날에도 야영지가 덜 젖어요','กันฝน +65 แคมป์เปียกน้อยลงในวันฝนตก','Proteção da chuva +65. O acampamento molha-se menos'],
 '%以上で着火できます。防風壁や配置した壁が有効です。雨の日は、タープなどの屋根の下にある火だけ使えます。外出・就寝時は自動で消火します':['% or more to light a fire. Windbreaks and placed walls help. On rainy days only a fire under a tarp or another roof can be used. It is put out when you go out or sleep.','%以上即可点火。防风墙和放置的墙有效。雨天只能使用天幕等屋顶下的火。外出或睡觉时自动熄火。','% 이상이면 불을 피울 수 있어요. 방풍벽과 벽이 도움이 됩니다. 비 오는 날에는 타프 같은 지붕 아래의 불만 쓸 수 있어요. 외출하거나 잘 때는 자동으로 꺼집니다.','% ขึ้นไปจึงก่อไฟได้ กำแพงกันลมช่วยได้ วันฝนตกใช้ได้เฉพาะไฟใต้ทาร์ปหรือหลังคา ไฟจะดับเองเมื่อออกไปข้างนอกหรือเข้านอน','% ou mais para acender. Paredes e corta-ventos ajudam. Em dias de chuva só funciona o fogo debaixo de um toldo ou telhado. Apaga-se ao sair ou dormir.'],
 '雨で火が使えなくなる前に水を沸かそう':['Boil water before the rain stops the fire','趁下雨前把水烧开','비로 불을 못 쓰기 전에 물을 끓이자','ต้มน้ำก่อนฝนจะทำให้ใช้ไฟไม่ได้','Ferver água antes que a chuva pare o fogo']
})
