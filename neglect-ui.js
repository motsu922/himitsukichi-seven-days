'use strict'
// How flies on the washing-up and furniture due for care are explained on
// screen. The rules are in game.js (flies) and neglect.js (furniture).
const NeglectUI=(()=>{
 // In the needs sheet, under 清潔: what the furniture costs and the way out.
 // The flies have a line of their own there (hygiene-ui.js).
 function detail(p){
  const {list,loss}=Neglect.dust(p)
  return list.length?'<section class="neglectDetail">'+icon('hammer',22)+'<span><strong>手入れ待ちの家具 '+list.length+'点</strong>'+
   '<small>1日に満足度−'+loss+' ・ 清潔−'+loss+'</small></span><button type="button" data-a="furnitureCare">手入れする</button></section>':''
 }
 function guide(p){
  const old=Game.stale(p).length?1:0,why=Game.tidyReason(p,old)
  return '<div class="yearCard guideCard flyGuide">'+CampIcons.icon('fly',58)+'<p>'+(Game.dirty(p)?'食器を洗わずに置いていたら':'作った料理を長く置いていたら')+'、コバエが集まってきました。</p>'+
   '<p>コバエがいる間は、満足度と清潔がどんどん下がります。長く放っておくほど、ひどくなります。</p>'+
   '<p class="guideHint">'+(old?'片付ければ':'食器を洗えば')+'、すぐにいなくなります。</p>'+
   (why?'<p class="guideHint">'+why+'</p><button class="go" data-a="close">分かった</button>':'<button class="go" data-a="tidy" data-i="'+old+'">'+(old?'片付ける':'食器を洗う')+'</button><button data-a="close">あとで</button>')+'</div>'
 }
 // Called with every refresh of the panel: the first flies of a camp are
 // explained once, and furniture that has just come due gets one line.
 let owner=null,dusty=0
 function check(p){
  const d=Neglect.dust(p).list.length
  if(owner!==p.eventSeed){owner=p.eventSeed;dusty=d}
  if(Game.flies(p)&&!p.fliesSeen&&!FirstCamp.active?.(p)&&!Planner.running){p.fliesSeen=true;show('fliesGuide')}
  else if(d>dusty)notice('手入れ待ちの家具がある。放っておくと満足度と清潔が少しずつ下がる')
  dusty=d
 }
 // ---- Markers in the camp over furniture that is due for care. A tap opens a
 // small choice, like the one over the washing-up.
 const marks=[],most=4
 let menu=null,open=-1
 function choice(index){
  const piece=s.layout[index],{cost,minutes,error,missing}=Maintenance.quote(s,'care',index)
  menu.innerHTML='<b></b><p>'+(WoodCare.mold(piece)?'カビ':'傷みあり')+' ・ 放っておくと満足度と清潔が少しずつ下がる</p>'+
   '<p class="careBill">'+Object.entries(cost).filter(([,n])=>n).map(([k,n])=>Pictos.amount(k==='water'?'drop':k,n+(k==='water'?'L':''),missing.includes(k))).join('')+' '+icon('clock',14)+Game.durationText(minutes)+'</p>'+
   (error?'<p>'+error+'</p>':'')+'<button type="button" class="go" data-a="care" data-i="'+(index+1)+'"'+(error?' disabled':'')+'>手入れする</button>'
  menu.querySelector('b').textContent=Layout.label(piece)
 }
 function close(){if(menu&&!menu.hidden)menu.hidden=true;open=-1}
 function make(){
  menu=document.createElement('div');menu.id='careMenu';menu.hidden=true
  menu.addEventListener('click',e=>{if(e.target.closest('[data-a]'))close()})
  document.addEventListener('pointerdown',e=>{if(!menu.hidden&&!e.target.closest('#careMenu,.careTap'))close()},true)
  for(let k=0;k<most;k++){
   const b=document.createElement('button')
   b.type='button';b.className='careTap';b.hidden=true;b.innerHTML=icon('hammer',19)
   b.onclick=()=>{const i=+b.dataset.index;if(open===i)return close();choice(i);open=i;menu.hidden=false}
   marks.push(b);document.body.append(b)
  }
  document.body.append(menu)
 }
 let list=[],looked=0
 function find(p){
  return Neglect.dust(p).list.sort((a,b)=>b.wear-a.wear).slice(0,most).map(q=>({index:p.layout.indexOf(q),x:q.x,z:q.z,
   y:Layout.support(p.site,p.layout,q)+(Game.furnitureHeight[q.type]||.7)+.22}))
 }
 function place(p,visible,cam,canvas,point){
  const now=performance.now()
  if(!visible||!p?.layout){list=[];looked=0}
  else if(now-looked>400||looked>now){list=find(p);looked=now}
  if(!list.length&&!marks.length)return
  if(!menu)make()
  const r=list.length?canvas.getBoundingClientRect():null
  const taken=[],dish=document.getElementById('dishTap')
  const d=r&&dish&&!dish.hidden&&/translate\((-?\d+)px, ?(-?\d+)px/.exec(dish.style.transform)
  if(d)taken.push([+d[1]+20,+d[2]+38])
  marks.forEach((b,k)=>{
   const at=list[k]
   let shown=false
   if(at){
    point.set(at.x,at.y,at.z).project(cam)
    if(point.z<1&&Math.abs(point.x)<.94&&Math.abs(point.y)<.92){
     const x=r.left+(point.x+1)*r.width/2,y=r.top+(1-point.y)*r.height/2
     // From afar markers crowd: the washing-up and the most worn piece win.
     shown=open===at.index||!taken.some(([u,v])=>Math.abs(x-u)<38&&Math.abs(y-v)<38)
     if(shown)taken.push([x,y])
     b.style.transform='translate('+Math.round(x-18)+'px,'+Math.round(y-36)+'px)'
     if(b.dataset.index!==String(at.index)){b.dataset.index=at.index;const name=Layout.label(p.layout[at.index])+'を手入れする';b.title=name;b.setAttribute('aria-label',name)}
     if(open===at.index)menu.style.transform='translate('+Math.round(Math.min(innerWidth-206,Math.max(8,x-98)))+'px,'+Math.round(Math.max(8,Math.min(innerHeight-menu.offsetHeight-8,y-menu.offsetHeight-44)))+'px)'
    }
   }
   if(b.hidden===shown)b.hidden=!shown
   if(!shown&&open>=0&&open===+b.dataset.index)close()
  })
 }
 return {detail,guide,check,place}
})()
if(typeof YaeiLocale!=='undefined')YaeiLocale.rows({
 '家具を手入れする':['Care for furniture','保养家具','가구 손질하기','ดูแลเฟอร์นิเจอร์','Cuidar dos móveis'],
 '手入れする':['Care for it','保养','손질하기','ดูแล','Cuidar'],
 'を手入れした':[' cared for','已保养',' 손질함',' ดูแลแล้ว',': manutenção feita'],
 '手入れ待ちの家具':['Furniture due for care','待保养的家具','손질이 필요한 가구','เฟอร์นิเจอร์ที่ต้องดูแล','Móveis à espera de cuidado'],
 '手入れ待ち':['Due for care','待保养','손질 필요','รอดูแล','Por cuidar'],
 '毎日使う':['Daily use','每天使用','매일 사용','ใช้ทุกวัน','Uso diário'],
 '放っておくと満足度と清潔が少しずつ下がる':['Left alone, mood and cleanliness slowly fall','放着不管，满足度和清洁会慢慢下降','그냥 두면 만족도와 청결이 조금씩 떨어져요','หากปล่อยไว้ ความสุขและความสะอาดจะค่อย ๆ ลดลง','Sem cuidado, a satisfação e a limpeza descem aos poucos'],
 '手入れ待ちの家具がある。放っておくと満足度と清潔が少しずつ下がる':['Some furniture is due for care. Left alone, mood and cleanliness slowly fall','有家具需要保养。放着不管，满足度和清洁会慢慢下降','손질이 필요한 가구가 있어요. 그냥 두면 만족도와 청결이 조금씩 떨어져요','มีเฟอร์นิเจอร์ที่ต้องดูแล หากปล่อยไว้ ความสุขและความสะอาดจะค่อย ๆ ลดลง','Há móveis por cuidar. Sem cuidado, a satisfação e a limpeza descem aos poucos'],
 '手入れが必要な家具はありません':['No furniture needs care','没有需要保养的家具','손질할 가구가 없어요','ไม่มีเฟอร์นิเจอร์ที่ต้องดูแล','Nenhum móvel precisa de cuidado'],
 '今は手入れできません':['Care is not possible now','现在无法保养','지금은 손질할 수 없어요','ตอนนี้ดูแลไม่ได้','Agora não é possível cuidar'],
 '「毎日使う」の印がある家具（机、椅子、寝台、キッチン、洗面台）は、耐久70以下のままにしておくと満足度と清潔が毎日少しずつ下がります（合計で1日6まで）。手入れすれば止まります。':['Furniture marked Daily use (tables, chairs, beds, kitchens, washstands) left at durability 70 or less slowly lowers mood and cleanliness every day (6 a day at most in total). Caring for it stops this.','标有“每天使用”的家具（桌、椅、床、厨房、洗手台）耐久在70以下时，满足度和清洁会每天慢慢下降（合计每天最多6）。保养后即停止。','‘매일 사용’ 표시가 있는 가구(책상, 의자, 침대, 주방, 세면대)를 내구도 70 이하로 두면 만족도와 청결이 매일 조금씩 떨어집니다(합계 하루 최대 6). 손질하면 멈춥니다.','เฟอร์นิเจอร์ที่มีป้ายใช้ทุกวัน (โต๊ะ เก้าอี้ เตียง ครัว อ่างล้างหน้า) หากความทนทานเหลือ 70 หรือต่ำกว่า ความสุขและความสะอาดจะลดลงทีละน้อยทุกวัน (รวมไม่เกินวันละ 6) ดูแลแล้วจะหยุด','Os móveis de uso diário (mesas, cadeiras, camas, cozinhas, lavatórios) com durabilidade 70 ou menos baixam aos poucos a satisfação e a limpeza todos os dias (no máximo 6 por dia no total). Cuidar deles resolve.'],
 'コバエが湧いた':['Fruit flies!','出现小飞虫了','초파리가 생겼어요','แมลงหวี่มาแล้ว','Apareceram mosquinhas'],
 'コバエがうっとうしい。食器を洗いたい':['These flies! Time to wash up','小飞虫好烦，想洗碗','초파리가 성가셔요. 설거지하고 싶어요','แมลงหวี่น่ารำคาญ อยากล้างจาน','Que mosquinhas! Quero lavar a louça'],
 '食器を洗わずに置いていたら、コバエが集まってきました。':['The dishes were left unwashed, and flies have gathered.','餐具放着没洗，引来了小飞虫。','설거지를 미뤘더니 초파리가 모여들었어요.','ทิ้งจานไว้ไม่ล้าง แมลงหวี่จึงมาตอม','A louça ficou por lavar e atraiu mosquinhas.'],
 '作った料理を長く置いていたら、コバエが集まってきました。':['The food was left out too long, and flies have gathered.','做好的菜放得太久，引来了小飞虫。','만든 요리를 오래 두었더니 초파리가 모여들었어요.','วางอาหารไว้นาน แมลงหวี่จึงมาตอม','A comida ficou fora muito tempo e atraiu mosquinhas.'],
 'コバエがいる間は、満足度と清潔がどんどん下がります。長く放っておくほど、ひどくなります。':['While they are here, mood and cleanliness keep falling. The longer you leave them, the worse it gets.','有小飞虫时，满足度和清洁会不断下降。放得越久越严重。','초파리가 있는 동안 만족도와 청결이 계속 떨어져요. 오래 둘수록 심해져요.','ระหว่างที่มีแมลงหวี่ ความสุขและความสะอาดจะลดลงเรื่อย ๆ ยิ่งปล่อยไว้นานยิ่งแย่','Enquanto cá estiverem, a satisfação e a limpeza não param de descer. Quanto mais tempo, pior.'],
 '食器を洗えば、すぐにいなくなります。':['Wash up and they are gone at once.','洗好餐具就会马上消失。','설거지하면 바로 사라져요.','ล้างจานแล้วจะหายไปทันที','Lava a louça e desaparecem logo.'],
 '片付ければ、すぐにいなくなります。':['Clear it away and they are gone at once.','收拾干净就会马上消失。','치우면 바로 사라져요.','เก็บให้เรียบร้อยแล้วจะหายไปทันที','Arruma tudo e desaparecem logo.'],
 '食器を洗う':['Wash up','洗餐具','설거지하기','ล้างจาน','Lavar a louça'],
 'コバエがいやだ。食器を洗おう':['No more flies. Washing up','讨厌小飞虫，洗碗吧','초파리는 싫어요. 설거지하자','ไม่เอาแมลงหวี่ ล้างจานกัน','Chega de mosquinhas. Lavar a louça'],
 '食器を洗う水を作ろう':['Making water for the washing-up','准备洗碗的水','설거지할 물을 만들자','เตรียมน้ำล้างจาน','Preparar água para a louça'],
 '家具を手入れしておこう':['Caring for the furniture','保养一下家具','가구를 손질해 두자','ดูแลเฟอร์นิเจอร์ไว้','Cuidar dos móveis'],
 '手入れに使う板材を作ろう':['Sawing a board for the care','锯一块保养用的木板','손질에 쓸 판자를 만들자','เลื่อยไม้ไว้ดูแลเฟอร์นิเจอร์','Serrar uma tábua para o cuidado']
})
