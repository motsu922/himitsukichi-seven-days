'use strict'
// The score book remembers achievements. Only the portable kit spends YP.
const GearShop=(()=>{
 const items={
  mug:['チタン二重マグ','朝の香草茶・コーヒーの基礎満足度＋5'],
  kettle:['山ケトル','火床での煮沸が15分から10分に'],
  bottle:['真空断熱ボトル','給水1Lで水分＋48。自動給水にも対応'],
  saw:['折りたたみノコギリ','伐採・木材・竹の採集作業が20%短縮'],
  mat:['断熱エアマット','睡眠時の体力回復＋8'],
  poles:['トレッキングポール','徒歩で体力を1使う距離が100mから125mに'],
  cooler:['スチールクーラー','新しく獲った魚・肉の保存期限＋1日'],
  down:['ダウン寝袋','寒い夜の基地で体感温度が最大8℃上昇']
 }
 const score=CampScore,keys=Object.keys(score.prices)
 const count=state=>keys.filter(k=>score.owns(state,k)).length
 const diff=(yp,price)=>Math.round(yp*10-price*10)/10
 const label=(text,n)=>'<span>'+text+'</span><b>'+n+' YP</b>'
 function link(state){
  const next=keys.find(k=>!score.owns(state,k))
  return '<button class="kitLink" data-a="gearShop">'+GearArt(next||'down')+'<span>ギヤ交換</span><b>'+score.balance(state)+' YP</b>'+icon('right',17)+'</button>'
 }
 function rail(state){
  return '<button class="kitBalance" data-a="scoreBook" data-day="'+Game.calendarDay(state)+'">'+
   '<span>'+label('使えるYP',score.balance(state))+'</span><span>'+icon('moon',17)+'<span>今日のYP</span>'+icon('right',16)+'</span></button>'
 }
 function card(state,k){
  const [name,tip]=items[k],owned=score.owns(state,k),price=score.prices[k]
  const enough=score.balance(state)>=price
  return '<button data-a="gearInspect" data-item="'+k+'" class="kitCard '+(owned?'kitOwned':enough?'kitReady':'kitGoal')+'">'+
   '<span class="kitStage">'+GearArt(k)+'</span><b>'+name+'</b><small>'+tip+'</small><span class="kitTag">'+
   (owned?icon('check',16)+'<span>使用中</span>':'<span>'+price+' YP</span>'+icon('right',15))+'</span></button>'
 }
 function list(state){
  return rail(state)+'<div class="kitHeading"><span>交換すると自動で使います</span><b>'+icon('bag',17)+count(state)+' / '+keys.length+'</b></div>'+
   '<div class="kitGrid">'+keys.map(k=>card(state,k)).join('')+'</div>'
 }
 function detail(state,k,justGot){
  const [name,tip]=items[k],price=score.prices[k],balance=score.balance(state),after=diff(balance,price)
  const owned=score.owns(state,k),busy=CampNav.busy()
  let body='<section class="kitDetail"><div class="kitStage">'+GearArt(k)+'</div><h3>'+name+'</h3><p>'+tip+'</p>'
  if(owned)body+='<div class="kitSuccess" role="status">'+icon('check',22)+'<b>'+(justGot?'ギヤを手に入れました':'使用中')+'</b></div>'
  body+='<div class="kitBill"><div>'+label('使えるYP',balance)+'</div>'
  if(!owned)body+='<div>'+label('交換に必要なYP',price)+'</div><div>'+label(after>=0?'交換後の残高':'不足分',Math.abs(after))+'</div>'
  body+='</div>'
  if(!owned&&after>=0){
   body+='<p class="kitHint">交換しても今日のYPと自己ベストは変わりません。</p>'
   if(busy)body+='<p class="kitHint">画面を閉じて行動が終わると交換できます。</p>'
  }else if(owned)body+='<p class="kitHint">次の旅にも持っていけます</p>'
  const confirm=after>=0&&busy?'<button class="kitGo" data-a="close">閉じる</button>':after>=0?'<button class="kitGo" data-a="gearRedeem" data-item="'+k+'">交換する</button>':
   '<button class="kitGo" data-a="scoreBook" data-day="'+Game.calendarDay(state)+'">YPを貯める</button>'
  return body+'<div class="kitButtons"><button data-a="gearShop" data-return="'+k+'">'+icon('left',16)+'<span>一覧へ</span></button>'+(owned?'':confirm)+'</div></section>'
 }
 function body(state,focus){
  return '<section class="kitShop">'+(keys.includes(focus?.item)?detail(state,focus.item,focus.got):list(state))+'</section>'
 }
 function redeem(k){
  // A tap must still match the preview. Save the debit and the item together.
  if(!s||popup!=='gearShop'||!keys.includes(k)||!document.querySelector('#modal[open] [data-a=gearRedeem][data-item="'+k+'"]'))return
  const old=s.wallet
  if(!score.redeem(s,k))return show('gearShop',{item:k})
  if(!save()){
   if(old)s.wallet=old
   else delete s.wallet
   const error=document.createElement('p')
   error.setAttribute('role','alert')
   error.textContent='保存できませんでした。ブラウザの空き容量をご確認ください。'
   document.querySelector('.kitDetail .kitHint')?.replaceWith(error)
   return
  }
  hud()
  show('gearShop',{item:k,got:true})
 }
 return {link,body,redeem,items}
})()

YaeiLocale.rows({
 '画面を閉じて行動が終わると交換できます。':['Close this window and let the current action finish before redeeming.','请关闭窗口，等当前行动结束后再兑换。','창을 닫고 지금 행동이 끝나면 교환할 수 있어요.','ปิดหน้าต่างแล้วรอให้ทำกิจกรรมจบก่อนแลก','Fecha esta janela e espera que a ação termine para trocar.'],
 'ギヤ交換':['Gear exchange','兑换装备','장비 교환','แลกอุปกรณ์','Trocar por equipamento'],
 '使えるYP':['Available YP','可用YP','보유 YP','YP ที่ใช้ได้','YP disponíveis'],
 '交換に必要なYP':['Cost','兑换价格','필요한 YP','ราคา','Custo'],
 '交換後の残高':['Balance after exchange','兑换后余额','교환 후 잔액','ยอดหลังแลก','Saldo após a troca'],
 '不足分':['Still needed','还差','부족한 YP','ยังขาด','Em falta'],
 '交換すると自動で使います':['Gear is used automatically','兑换后自动使用','교환하면 자동으로 사용합니다','แลกแล้วใช้อัตโนมัติ','Utilização automática'],
 '交換する':['Redeem','兑换','교환하기','แลก','Trocar'],
 '一覧へ':['All gear','装备列表','목록','ดูทั้งหมด','Ver tudo'],
 '使用中':['In use','使用中','사용 중','ใช้อยู่','Em uso'],
 'YPを貯める':['Earn YP','赚取YP','YP 모으기','สะสม YP','Ganhar YP'],
 'ギヤを手に入れました':['Gear acquired','已获得装备','장비를 받았어요','ได้รับอุปกรณ์แล้ว','Equipamento obtido'],
 '交換しても今日のYPと自己ベストは変わりません。':["Spending YP keeps today’s score and your personal best intact.",'兑换不影响今日得分和个人最佳纪录。','교환해도 오늘의 점수와 최고 기록은 그대로예요.','การแลกไม่ส่งผลต่อคะแนนวันนี้และสถิติส่วนตัว','Gastar YP mantém os pontos de hoje e o teu recorde.'],
 '次の旅にも持っていけます':['Keep it when you start a new trip','开始新旅程时可保留','새 여행에도 가져갈 수 있어요','พกไปทริปหน้าได้ด้วย','Leva-o para a próxima viagem'],
 'YP残高と交換したギヤも引き継げます。':['You also keep your YP balance and redeemed gear.','可保留YP余额和已兑换的装备。','YP 잔액과 교환한 장비도 유지됩니다.','ยอด YP และอุปกรณ์ที่แลกไว้จะยังอยู่','Também manténs o saldo de YP e o equipamento obtido.'],
 '貯めたYPでギヤを交換できます。':['Spend saved YP on camping gear.','积攒YP可兑换露营装备。','모은 YP로 장비를 교환해요.','สะสม YP เพื่อแลกอุปกรณ์แคมป์','Troca os teus YP por equipamento.'],
 'チタン二重マグ':['Double-wall titanium mug','双层钛杯','티타늄 이중 머그','แก้วไทเทเนียมสองชั้น','Caneca dupla de titânio'],
 '朝の香草茶・コーヒーの基礎満足度＋5':['Morning herbal tea and coffee · +5 base mood','早晨的香草茶和咖啡基础满足感＋5','아침 허브차와 커피의 기본 만족도 +5','ชาสมุนไพรยามเช้าและกาแฟเพิ่มความสุขพื้นฐาน 5','Chá matinal e café · satisfação base +5'],
 '山ケトル':['Trail kettle','户外水壶','캠핑 주전자','กาต้มน้ำ','Chaleira de campismo'],
 '火床での煮沸が15分から10分に':['Boil water over the fire in 10 min instead of 15','火塘烧水从15分钟缩短到10分钟','화덕에서 물 끓이기 15분 → 10분','ต้มน้ำบนเตา 15 → 10 นาที','Ferver água na fogueira passa de 15 para 10 min'],
 '真空断熱ボトル':['Vacuum flask','真空保温瓶','진공 보온병','กระติกสุญญากาศ','Garrafa térmica'],
 '給水1Lで水分＋48。自動給水にも対応':['+48 hydration per litre, including auto-drinks','每升水补充48点水分，自动饮水也有效','물 1L당 수분 +48, 자동 급수 포함','น้ำ 1 ลิตรเพิ่มน้ำในร่างกาย 48 รวมเมื่อดื่มอัตโนมัติ','Hidratação +48 por litro, mesmo ao beber automaticamente'],
 '飲み水1L ・ 水分＋48':['1 L drinking water · Hydration +48','饮用水1L · 水分＋48','식수 1L · 수분 +48','น้ำดื่ม 1 ลิตร · น้ำในร่างกาย +48','Água potável 1 L · Hidratação +48'],
 '折りたたみノコギリ':['Folding saw','折叠锯','접이식 톱','เลื่อยพับ','Serrote dobrável'],
 '伐採・木材・竹の採集作業が20%短縮':['20% less work time cutting trees, wood or bamboo','伐木、采木和竹子的工作时间缩短20%','벌목 및 나무·대나무 채집 작업 시간 20% 단축','ลดเวลาตัดไม้ เก็บไม้และไผ่ 20%','Menos 20% de tempo a cortar árvores, madeira e bambu'],
 '断熱エアマット':['Insulated air mat','隔热充气垫','단열 에어매트','เบาะลมกันความเย็น','Colchão isolante'],
 '睡眠時の体力回復＋8':['Sleep restores 8 more energy','睡眠额外恢复8点体力','수면 시 체력 회복 +8','นอนหลับฟื้นพลังเพิ่ม 8','Energia +8 ao dormir'],
 'トレッキングポール':['Trekking poles','登山杖','등산 스틱','ไม้เท้าเดินป่า','Bastões de caminhada'],
 '徒歩で体力を1使う距離が100mから125mに':['Walk 125 m per energy point, up from 100 m','每点体力可走100米 → 125米','체력 1당 도보 거리 100m → 125m','เดินได้ 125 ม. ต่อพลัง 1 จากเดิม 100 ม.','Distância por ponto de energia de 100 para 125 m'],
 'スチールクーラー':['Steel cooler','钢制保冷箱','스틸 아이스박스','กระติกเก็บความเย็นเหล็ก','Geleira de aço'],
 '新しく獲った魚・肉の保存期限＋1日':['New fish and meat keep one day longer','新获得的鱼肉保鲜期延长1天','새로 잡은 물고기와 고기 보관 기간 +1일','เก็บปลาและเนื้อที่หาได้ใหม่เพิ่มอีก 1 วัน','O peixe e a carne recém-obtidos duram mais um dia'],
 'ダウン寝袋':['Down sleeping bag','羽绒睡袋','다운 침낭','ถุงนอนขนเป็ด','Saco-cama de penas'],
 '寒い夜の基地で体感温度が最大8℃上昇':['Up to 8°C warmer at camp on cold nights','寒夜营地体感温度最多提高8℃','추운 밤 캠프 체감 온도 최대 +8°C','คืนหนาวในแคมป์อุ่นขึ้นสูงสุด 8°C','Até mais 8 °C no acampamento em noites frias']
})
