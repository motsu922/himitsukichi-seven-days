const FarmUI=(()=>{
 const coffeeIcon=size=>'<svg width="'+size+'" height="'+size+'" viewBox="0 0 44 44" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">'+
  '<path d="M20 18C12 19 5 15 4 6C13 4 20 8 20 18Z" stroke="#214733" stroke-width="1.8" fill="#7bad50"/>'+
  '<path d="M22 16Q25 1 41 4Q38 20 22 16Z" stroke="#214733" stroke-width="1.8" fill="#43865b"/>'+
  '<path d="M13 27L21 17L27 23M11 11L21 17L34 9M21 17L22 7" stroke="#3d5424" stroke-width="2.4"/>'+
  '<g stroke="#6c281c" stroke-width="1.8"><ellipse cx="13" cy="30" rx="8" ry="9" fill="#b73534"/><ellipse cx="29" cy="28" rx="9" ry="10" fill="#ee5c3a"/></g>'+
  '<path d="M9 28l2-2M25 25l2-2" stroke="#ffe5aa" stroke-width="3"/></svg>'
 const art=(id,size=24)=>id===Farm.coffee?coffeeIcon(size):Pictos.art(Pictos.foods[id],size)
 const sprout=CampIcons.icon('herbBud',25)
 const gift=CampIcons.svg('<path fill="#fbbe55" d="M4 10h16v11H4Z"/><path fill="#ffe28c" d="M2 8h20v5H2Z"/><path fill="#f67559" d="M10 8h4v13h-4Zm2 0q-11 0-6-5 4-3 6 5 2-8 6-5 5 5-6 5Z"/>',22,'gift')
 const spade=CampIcons.svg('<path d="m17 7-9 9" stroke-width="4.4"/><path d="m17 7-9 9" stroke="#d08a4b" stroke-width="2"/><path d="m17 2 5 5-3 3-5-5Z" fill="#fd9f48"/><path d="m4 13 4-2 5 5-2 4-9 2Z" fill="#9fb3b3"/><path d="m4 20 5-5" stroke="#ebffff"/>',22,'spade')
 const basket=CampIcons.svg('<path fill="#75b658" d="M6 12V6q6 0 6 5 0-6 7-6v7Z"/><circle cx="12" cy="9" r="3.5" fill="#f16748"/><path fill="#d6974b" d="M3 11h18l-2 10H5Z"/><path d="M2 10h20v3H2Z" fill="#ffce6f"/><path d="m6 10 5-8m7 8-5-8"/><path d="M8 16v2m4-2v2m4-2v2" stroke="#ffdfa0"/>',22,'basket')
 function bedArt(p){
  const n=p.growth||0
  const stem=(x,y)=>'<g transform="translate('+x+' '+y+') scale('+(p.crop ? .64+n*.24 : 0)+')"><path d="M0 1V-6" stroke="#405a27" stroke-width="2.4"/><path d="M0-3Q-9-3-8-10Q0-10 0-3" fill="#a6d456" stroke="#31542d"/><path d="M0-5Q0-13 9-13Q9-5 0-5" fill="#72b14d" stroke="#31542d"/></g>'
  return '<svg viewBox="0 0 92 60" class="farmPlot" aria-hidden="true"><path fill="#c8b884" opacity=".45" d="M2 50 40 23 91 44 52 60Z"/>'+
   '<path stroke="#604123" stroke-width="2" stroke-linejoin="round" fill="#b1763c" d="M4 36 43 20 88 36v7L50 58 4 43Z"/>'+
   '<path fill="#f7c77b" stroke="#714625" stroke-width="1.5" d="M4 36 43 20 88 36 50 51Z"/>'+
   '<path fill="'+(p.wet?'#654539':'#986038')+'" d="M12 36 43 24 80 36 50 47Z"/>'+
   '<path d="M22 39 52 27M31 42 61 30M41 45 72 33" stroke="#52351b" stroke-opacity=".5" stroke-width="2"/>'+
   stem(43,30)+stem(29,36)+stem(61,35)+stem(47,42)+
   (p.crop===Farm.coffee&&n===3?'<g fill="#cf3326" stroke="#761e25"><circle cx="28" cy="31" r="3"/><circle cx="35" cy="32" r="3"/><circle cx="59" cy="29" r="3"/><circle cx="65" cy="28" r="3"/></g>':'')+'</svg>'
 }
 function action(code,label,content,extra=''){
  const why=Skills.blocked(s,'farm',code)?Skills.stopWord(s):Farm.reason(s,code),tip=label+(why?' ・ '+why:'')
  return '<button class="farmAction '+extra+'" data-farm="'+code+'" title="'+tip+'" aria-label="'+tip+'" '+(why?'disabled':'')+'>'+content+
   (why?'<small>'+why+'</small>':'')+'</button>'
 }
 function open(index=0){
  if(!s||s.end||Planner.running||document.querySelector('dialog[open],#watchBar,#field,#craft,.editing,.visiting'))return
  const beds=s.layout?.filter(p=>p.type==='farm')||[]
  let current=beds[index]?+index:0
  const panel=document.createElement('dialog')
  panel.id='farmMenu';panel.setAttribute('aria-labelledby','farmTitle')
  const local=Farm.heirloom(s),offered=Farm.ids.includes(s.seedOffer?.id)?s.seedOffer.id:0
  const seeds=Farm.ids.filter(id=>id<19||s.seeds?.[id]>0)
  const plants=s.coffeeSeedling||0,cherries=s.coffeeCherry||0
  const coffeeStock=plants||cherries?'<div class="farmStock coffeeStock"><span>'+sprout+'コーヒーの苗 ×'+plants+'</span><span>'+coffeeIcon(23)+'コーヒーの実 ×'+cherries+'</span></div>':''
  const gifts=Farm.ids.filter(id=>id<19||s.food[id]>=4)
  const hint=seeds.length===3?'<p>ほかに8種類。訪問先で種や苗をもらえます。</p>':''
  const special=action('heirloom','木の実4個で訪問者に'+Farm.names[local]+'を贈る',
   '<span>'+art(local,33)+'<span><b>'+Farm.names[local]+'</b><small>この土地の贈り物・訪問者限定</small></span>'+
   '<strong>'+art(0,20)+' ×4</strong></span>','farmLocal')
  panel.innerHTML='<header><b id="farmTitle">'+sprout+'畑の手入れ</b>'+
   '<span>'+Pictos.art('raw',19)+s.raw+' L　'+Pictos.art('water',19)+s.water+' L　'+Pictos.art('fertilizer',19)+(s.fertilizer||0)+'</span>'+
   '<button class="circle" aria-label="閉じる" title="閉じる" data-tip="閉じる">'+icon('x',20)+'</button></header>'+
   '<nav aria-label="畑を選ぶ"></nav><div class="farmTillImpact"></div><section aria-live="polite"></section>'+coffeeStock+
   '<div class="farmFriends"><b>'+gift+'種のおすそわけ'+actionEstimate(s,'farm','heirloom')+'</b>'+
   '<div class="farmLinks"><button data-visit="visit">'+icon('pin',19)+'種をもらいに行く</button>'+
   '<button data-visit="invite">'+(offered?art(offered,20):icon('friends',19))+(offered?'贈り物つきで招待':'基地に招待')+'</button></div>'+
   '<p>'+(offered?'次の招待に '+Farm.names[offered]+'を同封':'訪問者に贈る種や苗を選べます')+'</p>'+
   special+'<p>外出3回で解放。木の実4個で訪問者に贈れます。</p>'+
   '<div class="farmGrid">'+gifts.map(id=>{
    const name=Game.foods[id],count=s.food[id]||0
    if(id===offered)return '<button class="farmPresent" disabled>'+art(id)+name+'<small>'+icon('check',16)+'同封中</small></button>'
    return action('gift:'+id,name+'を4個使って訪問者に'+Farm.names[id]+'を贈る',art(id)+name+'<small>所持 '+count+' / 4</small>','farmGift')
   }).join('')+'</div><p>食材4個で贈り物を用意。自分の種は増えません。</p></div>'
  const nav=panel.querySelector('nav'),detail=panel.querySelector('section')
  function refresh(){
   nav.innerHTML=beds.map((p,j)=>{
    const status=!p.crop?'空き':p.growth>=3?'収穫可':p.wet?'水やり済み':'乾燥'
    const name='畑 '+(j+1)+' '+(p.crop?Farm.cropName(p.crop):'')+' '+status
    return '<button data-bed="'+j+'" title="'+name+'" aria-label="'+name+'" aria-pressed="'+(j===current)+'">'+bedArt(p)+
     '<span>畑 '+(j+1)+(p.crop?(p.growth>=3?icon('check',16):p.wet?Pictos.art('water',16):art(p.crop,16)):'')+'</span></button>'
   }).join('')+(beds.length<4?action('till','畑を耕す・木材'+Farm.tillWood+'本',spade+'耕す<small>'+Pictos.art('wood',14)+Farm.tillWood+'</small>','farmTill'):'')
   nav.nextElementSibling.innerHTML=nav.querySelector('.farmTill:enabled')?actionEstimate(s,'farm','till'):''
   const plot=beds[current]
   if(!plot?.crop){
    const label=plants?'コーヒーの苗を植える':'木の実4個を苗に交換して植える'
    const coffee=action('sow:'+current+':'+Farm.coffee,label,
     '<span>'+coffeeIcon(33)+'<span><b>コーヒーの苗</b><small>'+label+'</small></span>'+
     '<strong>'+(plants?sprout+' ×'+plants:art(0,20)+' '+(s.food[0]||0)+' / 4')+'</strong></span>','farmLocal farmCoffee')
    if(!plot){
     detail.innerHTML='<p>'+(s.bag?.includes(Farm.hoe)?'':'耕すには石のクワが必要です。「採集 → 素材集め」の「現地で道具を作る」で、木材2本と自然石1個から作れます。')+'1区画に木材'+Farm.tillWood+'本を使います。'+(s.blessing?'畑は4区画まで。配置は後から変えられます。':'初めて耕すと、神の恵みで種や苗を1つもらえます。')+'</p>'+coffee+'<div class="farmStock">'+seeds.map(id=>'<span>'+art(id,22)+Game.foods[id]+' ×'+(s.seeds?.[id]||0)+'</span>').join('')+'</div>'+hint
     return
    }
    detail.innerHTML='<b>'+sprout+'種や苗を植える'+actionEstimate(s,'farm','sow:'+current+':'+seeds[0])+'</b>'+coffee+'<div class="farmGrid">'+seeds.map(id=>action('sow:'+current+':'+id,Farm.names[id]+'を植える',art(id,30)+Farm.names[id]+'<small>×'+(s.seeds?.[id]||0)+'</small>')).join('')+'</div>'+hint
    return
   }
   const growth=plot.growth||0,ripe=growth>=3,name=Farm.cropName(plot.crop)
   detail.innerHTML='<div class="farmCare">'+art(plot.crop,39)+'<div><b>'+name+'</b><small>'+
    (ripe?'収穫できます':plot.wet?'水やり済み':'土が乾いています')+'</small>'+
    '<div class="farmMeter" role="progressbar" aria-label="生育" aria-valuenow="'+growth+'" aria-valuemin="0" aria-valuemax="3">'+
    [1,2,3].map(n=>'<i class="'+(n<=growth?'grown':'')+'"></i>').join('')+'</div>'+
    actionEstimate(s,'farm',(ripe?'harvest:':'water:')+current)+'</div>'+
    (ripe?action('harvest:'+current,(plot.crop===Farm.coffee?'コーヒーの実':name)+'を'+(plot.fed?Farm.fedHarvest:6)+'個収穫',basket+'収穫 ×'+(plot.fed?Farm.fedHarvest:6)):
     action('water:'+current,'水を1L使う',Pictos.art('water',22)+'水やり 1 L')+
     action('feed:'+current,'肥料を1つ使う',Pictos.art('fertilizer',22)+(plot.fed?'肥料済み':'肥料 1')))+'</div>'+
    '<p>'+(ripe?'収穫後は新しい種をまけます。':'雨か水やりで、次の時間帯に1段階育ちます。'+(plot.fed?'肥料が効いています。':'肥料をまくと次は2段階育ち、収穫が'+Farm.fedHarvest+'個に増えます。肥料は狩りで拾えます。'))+'</p>'
   if(plot.crop===Farm.coffee)detail.insertAdjacentHTML('beforeend','<p>収穫すると苗が1本残ります。収穫した実は「野営の仕込み」で乾燥させます。</p>')
  }
  panel.onclose=()=>panel.remove()
  panel.onkeydown=e=>e.stopPropagation()
  panel.onclick=e=>{
   const button=e.target.closest('button')
   if(!button||button.disabled)return
   const {bed,farm,visit}=button.dataset
   if(bed!==undefined){
    current=+bed;refresh()
    nav.children[current].focus({preventScroll:true});return
   }
   panel.close()
   if(farm)perform('farm',farm)
   if(visit==='invite')Visits.open(s)
   if(visit==='visit')Visits.open()
  }
  refresh();document.body.append(panel);panel.showModal()
 }
 return {open}
})()
