const CleanUI=(()=>{
 // The same soap and bubbles mark the field gauge and its treatment options.
 const soap=()=>CampIcons.icon('clean',18)
 const flies=s=>Game.flies(s)?'<span class="flyNote">🪰 コバエ ・ 満足度↓ 清潔↓</span> ':''
 const condition=s=>[s.bruisedUntil>s.turn?'ケガ':'',s.unwell?s.hasCold?'風邪':'病気':''].filter(Boolean).join('・')
 function gauge(s){
  const n=Game.hygiene(s),ill=condition(s),status=ill||(n<=30?'要注意':Game.flies(s)?'🪰':'')
  const title='清潔 '+n+' / 100'+(status?' ・ '+status:'')
  return '<button type="button" class="cleanGauge'+(ill?' sick':n<=30?' warning':'')+'" data-a="vitals" title="'+title+'" aria-label="'+title+'。体調と天気を開く">'+
   soap()+'<strong>清潔</strong><span><i style="width:'+n+'%"></i></span>'+(status?'<small>'+status+'</small>':'')+'<b>'+n+'</b></button>'
 }
 function detail(s){
  const n=Game.hygiene(s),ill=condition(s),hurt=s.bruisedUntil>s.turn
  const bath=s.layout?.some(p=>p.type==='coldBath'||p.type==='goemon')
  const left=Math.max(1,3-(s.dirtyTurns||0))
  let text='',care=''
  if(ill){
   text='建設・伐採・狩猟・釣りなどは休止中。'
   text+='休憩・睡眠か救急箱で回復。'
   if(s.unwell)text+='病気を休憩・睡眠で治すには清潔50以上が必要です。'
   const night=s.turn%4===3,op=night?'sleep':'rest'
   if(hurt||n>=50)care+='<button type="button" data-a="'+op+'" data-i="0">'+(night?'睡眠':'休憩')+' ・ '+Game.timeLabel(s,op,0)+'</button>'
   if(s.meds>0)care+='<button type="button" data-a="med" data-i="0">救急箱 ・ 残り'+s.meds+'回</button>'
  }
  if(!s.unwell&&n<=30)text+='清潔30以下があと'+left+'回、時間帯をまたぐと病気になります。'
  else if(!ill&&n<50)text='清潔30以下が3つの時間帯にわたって続くと病気になります。'
  if(Game.flies(s))care+='<button type="button" data-a="cookMenu">'+flies(s)+' '+CampIcons.icon('right',14)+'</button>'
  return '<section class="cleanDetail'+(ill||n<=30?' warning':'')+'">'+
   '<div>'+soap()+'清潔'+(ill?'<strong>'+ill+'</strong>':'')+'<b>'+n+' / 100</b></div>'+
   (s.unwell?'<small>時間帯が変わるたびに体力−4 ・ 満足度−4</small>':'')+
   (text?'<p>'+text+'</p>':'')+
   (care?'<div class="cleanActions">'+care+'</div>':'')+
   '<div class="cleanActions"><button type="button" data-a="waterMenu">手洗い ＋30 ・ 水浴び ＋70 '+CampIcons.icon('right',14)+'</button>'+
   (bath?'<button type="button" data-a="spaMenu">入浴で100 '+CampIcons.icon('right',14)+'</button>':'')+
   '</div></section>'
 }
 return {gauge,detail,flies}
})()
if(typeof YaeiLocale!=='undefined')YaeiLocale.rows({
 '五右衛門風呂に入る':['Take a wood-fired bath','泡铁锅浴','가마솥 목욕하기','แช่อ่างต้มน้ำด้วยฟืน','Tomar banho na banheira a lenha'],
 '五右衛門風呂に浸かる':['Soaking in the hot bath','泡热水澡','뜨거운 물에 몸 담그기','แช่น้ำอุ่น','De molho na água quente'],
 '両手でお湯をすくう':['Cupping warm water','双手捧起热水','두 손으로 물 뜨기','วักน้ำอุ่นด้วยสองมือ','A apanhar água com as mãos'],
 '肩まで浸かって目を閉じる':['Eyes closed, shoulders under water','泡到肩膀，闭上眼睛','어깨까지 담그고 눈 감기','หลับตาแช่น้ำถึงไหล่','De olhos fechados, imerso até aos ombros'],
 '額の汗をぬぐう':['Wiping the brow','擦去额头的汗','이마의 땀 닦기','เช็ดเหงื่อที่หน้าผาก','A limpar a testa'],
 '湯船の縁に腕を預ける':['Arms resting on the rim','手臂搭在浴缸边','욕조에 팔 걸치기','พักแขนบนขอบอ่าง','Com os braços na borda da banheira'],
 'ゆっくり息を吐く':['Breathing out slowly','缓缓呼气','천천히 숨 내쉬기','ค่อย ๆ ผ่อนลมหายใจ','A expirar devagar'],
 '満喫中':['Soaking','泡澡中','목욕 중','กำลังแช่','No banho'],
 '回復完了まで':['Until fully rested','恢复完成前','회복 완료까지','เวลาฟื้นตัว','Até recuperar'],
 '出る':['Get out','出浴','나가기','ขึ้นจากอ่าง','Sair'],
 '入浴中':['Bathing','泡澡中','목욕 중','กำลังอาบน้ำ','No banho'],
 '湯上がりの温もり':['Bath warmth','浴后余温','목욕 후 온기','ความอุ่นหลังอาบน้ำ','Calor do banho'],
 '囲いで満足度アップ':['Privacy boosts mood','围墙提升满足度','가림막으로 만족도 상승','ฉากกั้นเพิ่มความสุข','Mais satisfação com privacidade'],
 '2方向を壁で囲うと満足度アップ':['Screen two sides for better mood','围住两侧可提高满足度','두 면에 벽을 세우면 만족도 상승','กั้นผนังสองด้านเพื่อเพิ่มความสุข','Protege dois lados para mais satisfação'],
 '壁に入口を作り、湯船までの通り道を空けてください':['Leave an opening and a clear path to the tub','请在围墙留门，保持通往浴缸的路畅通','벽에 출입구를 내고 욕조까지 길을 비워 주세요','เว้นช่องเข้าและทางเดินไปอ่างน้ำ','Deixa uma entrada e um caminho livre até à banheira'],
 '風邪':['Cold','感冒','감기','หวัด','Constipação'],
 '風邪をひいた':['Caught a cold','感冒了','감기에 걸렸어요','เป็นหวัด','Apanhou uma constipação'],
 '風邪 ・ 暖をとって休もう':['Cold · Warm up and rest','感冒了，注意保暖休息','감기 · 따뜻하게 하고 쉬기','เป็นหวัด · ทำตัวให้อุ่นแล้วพัก','Constipação · Aquece-te e descansa'],
 '寒さが100になると風邪をひきます。':['At 100 cold, you catch a cold.','寒冷达到100时会感冒。','추위가 100이 되면 감기에 걸려요.','เมื่อความหนาวถึง 100 จะเป็นหวัด','Com o frio a 100, apanhas uma constipação.']
})
