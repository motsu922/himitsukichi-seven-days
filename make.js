// Catalogue art shared by the maker and the layout editor.
if(typeof YaeiLocale!=='undefined')YaeiLocale.rows({
 '山小屋':['Lodge','山屋','산장','กระท่อม','Chalé'],
 '湖畔':['Lake','湖畔','호숫가','ริมทะเลสาบ','Lago'],
 '星見':['Stars','观星','별빛','ดูดาว','Estrelas'],
 '山小屋の長椅子':['Plaid bench','格纹长椅','산장 긴의자','ม้านั่งลายสก็อต','Banco xadrez'],
 '山小屋の食卓':['Lodge table','山屋餐桌','산장 식탁','โต๊ะกระท่อม','Mesa do chalé'],
 '切妻屋根の食器棚':['Gabled hutch','尖顶餐柜','박공지붕 찬장','ตู้จานหน้าจั่ว','Louceiro rústico'],
 '湖畔のデッキチェア':['Deck chair','湖畔躺椅','접이식 의자','เก้าอี้ชายหาด','Espreguiçadeira'],
 'カヌーテーブル':['Canoe table','独木舟桌','카누 탁자','โต๊ะเรือแคนู','Mesa canoa'],
 'オールの物干し':['Paddle rack','船桨晾衣架','노 건조대','ราวตากผ้าไม้พาย','Varal de remos'],
 '星見の扇椅子':['Fanback chair','观星扇背椅','부채 등받이 의자','เก้าอี้พนักพัด','Cadeira leque'],
 '星座の板張り机':['Star map table','星图木桌','별자리 판자 탁자','โต๊ะแผนที่ดาว','Mesa celeste'],
 '星降る夜の寝台':['Starry cot','星夜木床','별밤 침대','เตียงลายดาว','Cama estrelada'],
 '手織り布':['Handwoven cloth','手织布','손으로 짠 천','ผ้าทอมือ','Tecido à mão'],
 '縦糸を張る':['Warp','上经线','날실 걸기','ขึงด้ายยืน','Urdir'],
 '横糸を通す':['Weft','穿纬线','씨실 넣기','สอดด้ายพุ่ง','Tecer'],
 '模様を編む':['Pattern','织花纹','무늬 짜기','ทอลาย','Bordar'],
 '端をかがる':['Hem','锁边','가장자리 꿰매기','เย็บริม','Bainha'],
 '布を編む':['Weave cloth','织布','천 짜기','ทอผ้า','Tecer pano'],
 '1日1回、4日分で1枚':['Once a day, 4 sessions per cloth','每天一次，4天织一块','하루 한 번, 나흘에 한 장','วันละครั้ง 4 วันต่อผืน','Uma vez ao dia, 4 dias por peça'],
 '初日に':['Day 1','第一天','첫날','วันแรก','Dia 1'],
 '今日は作業済み':['Done today','今日已完成','오늘 완료','วันนี้เสร็จแล้ว','Feito hoje'],
 '続きは明日':['Next day','明天继续','내일 계속','ต่อพรุ่งนี้','Amanhã'],
 '組み立て中':['In progress','组装中','조립 중','กำลังประกอบ','Em montagem'],
 '続きを組む':['Continue','继续组装','조립 계속','ทำต่อ','Continuar'],
 '下ごしらえ':['Prep','备料','준비','เตรียม','Preparar'],
 '骨組み':['Frame','框架','골조','โครง','Armação'],
 '板張り':['Planks','铺板','판자 붙이기','ติดแผ่นไม้','Tábuas'],
 '仕上げ':['Finish','收尾','마감','เก็บงาน','Acabamento'],
 '食事の満足度':['Meal mood','用餐满意度','식사 만족도','ความสุขเมื่อกิน','Humor ao comer'],
 '休憩の体力':['Rest energy','休息体力','휴식 체력','พลังเมื่อพัก','Energia ao descansar'],
 '睡眠の満足度':['Sleep mood','睡眠满意度','수면 만족도','ความสุขเมื่อนอน','Humor ao dormir'],
 '同じ高さで、家具の端から2m以内につなげる':['Same level, up to 2 m between edges','同一高度，边缘相距不超过2米','같은 높이에서 가구 사이 2m 이내','ระดับเดียวกัน ห่างกันไม่เกิน 2 ม.','Mesmo nível, até 2 m entre peças'],
 'ほかの種類を2m以内に':['Place another type within 2 m','在2米内放另一种','2m 안에 다른 종류 놓기','วางอีกชนิดในระยะ 2 ม.','Outro tipo a até 2 m']
})
const BuildArt=(()=>{
 // Use the same coloured marks at every size, including the compact
 // construction toolbar and the recipe surface requirement.
 const aliases={
  custom:'hammer',shelter:'tent',logs:'wood',stove:'cook',cottage:'home',farm:'herbBud',light:'lamp',reset:'home',
  slatCounter:'cook',timberSink:'tank',jarShelf:'chest',herbRail:'leaf',clothesLine:'shirt',bootStand:'wind',
  lodgeSettle:'bench',lodgeTable:'table',lodgeHutch:'shelf',lakeChair:'chair',lakeBoat:'table',lakeRack:'rack',astroChair:'chair',astroTable:'table',astroBed:'bed',
  sawBench:'hammer',gearBoard:'axe',campDiner:'table',spoolDesk:'stump',canvasSeat:'chair',canopyBench:'bench'
 }
 const art={
  tank:'<path fill="#6aafba" d="M4 6Q4 2 12 2t8 4v13q0 3-8 3t-8-3Z"/><ellipse cx="12" cy="6" rx="8" ry="3" fill="#daeae4"/><path d="M12 10q-6 8 0 9 6-1 0-9Z" fill="#9df5ff"/><path d="M6 10v7" stroke="#cdf7ef" stroke-width="1.3"/>',
  stump:'<path fill="#b66a38" d="M4 7v7l-2 5 5 1 2-2 1 3h6l1-2 5 1-2-6V7Z"/><ellipse cx="12" cy="7" rx="8" ry="4.5" fill="#ffd996"/><ellipse cx="12" cy="7" rx="4" ry="1.8" stroke="#a25c37" stroke-width="1.3"/><path d="M7 12v4m7-4v6" stroke="#ffe0a2"/>',
  deck:'<path fill="#a05b33" d="M2 10v5l10 7 10-7v-5Z"/><path fill="#f2b766" d="M2 10 12 3l10 7-10 7Z"/><path d="m6 7 10 7m-6-9 10 7M12 17v5" stroke-width="1.3"/>',
  roof:'<path d="M4 8v13m16-13v13" stroke-width="3"/><path d="M4 8v13m16-13v13" stroke="#f2b766"/><path d="M1 12 9 3l8 1 6 10-14-2Z" fill="#f9c663"/><path d="m9 3 6 10 8 1-6-10Z" fill="#e37748"/>',
  wall:'<rect x="2" y="4" width="20" height="16" rx="2" fill="#e8a461"/><path d="M2 9h20v6H2Z" fill="#bd7342"/><path d="M5 6h8m-4 6h9M5 17h12" stroke="#ffdb96" stroke-width="1.3"/>',
  table:'<path fill="#b36637" d="M4 9h3v12H4zm13 0h3v12h-3z"/><path fill="#f7bf6d" d="m2 8 3-4h14l3 4v4H2Z"/><path d="M3 8h18" stroke="#96572c" stroke-width="1.5"/><path d="M6 6h11" stroke="#fff0b5"/>',
  bench:'<path fill="#e6a45c" d="M4 3h16v6H4Z"/><path d="M6 9v12M18 9v12" stroke-width="3"/><path fill="#ffcb77" d="M2 12h20v5H2Z"/><path d="M5 14h12" stroke="#fff1ac"/>',
  chest:'<path fill="#c0793e" d="M2 8q0-5 4-5h12q4 0 4 5v12H2Z"/><path fill="#ffcd75" d="M2 10V8q0-5 4-5h12q4 0 4 5v2Z"/><path d="M6 11v8m12-8v8" stroke="#744529" stroke-width="2.4"/><path fill="#ffe37f" d="M10 9h4v5h-4Z"/>',
  plant:'<path d="M12 16V8"/><path fill="#97ce51" d="M12 12Q2 12 2 4q10 0 10 8Z"/><path fill="#43b880" d="M12 10Q12 2 22 2q0 8-10 8Z"/><path fill="#e78051" d="M6 14h12l-2 8H8Z"/><path fill="#ffc592" d="M5 13h14v3H5Z"/>',
  flat:'<rect x="2" y="2" width="20" height="20" rx="3" fill="#8fd8c3"/><path fill="#fff0b4" d="M12 2h7q3 0 3 3v7H12ZM2 12h10v10H5q-3 0-3-3Z"/>',
  cube:'<path fill="#4cb99f" d="M12 2 2 7v10l10 5 10-5V7Z"/><path fill="#99e7ce" d="M2 7 12 2l10 5-10 5Z"/><path fill="#2c877a" d="m12 12 10-5v10l-10 5Z"/>',
  pointer:'<path fill="#fff0af" d="M4 2 21 12l-7 1 4 6-4 3-4-7-4 5Z"/><path d="M7 7l7 5" stroke="#feab52"/>',
  turn:'<path d="M15 15v6H3V9h6Z" fill="#f4c365"/><path d="M20 11a9 9 0 0 0-14-6" stroke-width="4.4"/><path d="M20 11a9 9 0 0 0-14-6" stroke="#83e0ca" stroke-width="2"/><path fill="#83e0ca" d="m22 7-2 7-6-4Z"/>'
 }
 function pict(key,size=20){
  const k=aliases[key]||key
  return art[k]?CampIcons.svg(art[k],size,k):CampIcons.icon(CampIcons.has(k)?k:'hammer',size)
 }
 // Original miniature timber models for the catalog. Same orientation as the plan thumbnails.
 function thumbnail(type){
  const oak=['#f3bd79','#b86d3d','#7c442f'],birch=['#f6d194','#cf8c52','#985431'],iron=['#79a395','#365d55','#253f38']
  let art=''
  const p=(i,j,k)=>(42+i*1.65-k*1.22)+','+(37+i*.48+k*.63-j)
  const rail=(a,b,width=3,color=oak[2])=>{art+='<path d="M'+p(...a)+' L'+p(...b)+'" stroke="'+color+'" stroke-width="'+width+'" stroke-linecap="round"/>'}
  function beam(x,y,z,w,h,d,color=oak){
   const a=p(x,y+h,z),b=p(x+w,y+h,z),c=p(x+w,y+h,z+d),e=p(x,y+h,z+d)
   const f=p(x+w,y,z),g=p(x+w,y,z+d),l=p(x,y,z+d)
   art+=`<polygon fill="${color[0]}" points="${a} ${b} ${c} ${e}"/><polygon fill="${color[1]}" points="${e} ${c} ${g} ${l}"/><polygon fill="${color[2]}" points="${c} ${b} ${f} ${g}"/>`
  }
  switch(type){
   case 'goemon':
    beam(-11,0,-9,22,5,18,iron)
    art+='<path fill="#e77530" d="M27 34h10v8H27z"/><path fill="#39494a" d="M20 21a22 9 0 1 1 44 0l-3 12q-19 14-38 0Z"/><ellipse cx="42" cy="21" rx="21" ry="8" fill="#84c7cc" stroke="#647474" stroke-width="3"/><path d="M34 16q-5-4 0-7m8 7q-5-5 0-12m8 12q-5-4 0-7" stroke="white" stroke-width="3" fill="none"/>'
    break
   case 'bucket':
    art+='<path d="M24 22 29 47q13 6 26 0l5-25Z" fill="#d9ab6c" stroke="#7c442f" stroke-width="1.6"/><path d="M35 25l2 23M49 25l-2 23M26 33q16 6 32 0" stroke="#985431" stroke-width="1.4" fill="none"/><ellipse cx="42" cy="22" rx="18" ry="6" fill="#4aa6c6" stroke="#f0cd94" stroke-width="2.4"/><path d="M25 21Q42-6 59 21" fill="none" stroke="#efe0b6" stroke-width="2.4"/>'
    break
   case 'hammock':
    for(const x of [-1,1])rail([x*10,0,0],[x*19,22,0],4)
    beam(-13,1,-2,26,2,3)
    art+='<path d="M11 7Q37 40 73 24Q35 51 11 7Z" fill="#719858"/><path d="M11 7Q38 45 73 24" fill="none" stroke="#455e38" stroke-width="2"/>'
    break
   case 'vineShelf':
    for(const x of [-10,10])for(const z of [-4,4])rail([x,3,z],[x,30,0],1.6,'#4a7744')
    for(const y of [3,13,23])beam(-12,y,-5,24,1.5,10,birch)
    break
   case 'vineBed':
    for(const x of [-14,12])for(const z of [-7,5])beam(x,0,z,2,9,2)
    beam(-16,8,-8,32,3,16)
    for(let x=-15;x<15;x+=2)rail([x,11.5,-7],[x,11.5,7],2,x%4===-1?'#557049':'#90ad68')
    beam(-15,11,-7,6,3,14,['#fff9da','#d8d4b7','#d0cca8'])
    break
   case 'sauna':{
    beam(-11,0,-10,22,3,20,iron)
    for(let y=3;y<=21;y+=3)beam(-10,y,-9,20,2.9,18,y%2?oak:birch)
    beam(-8,3,9,7,17,.6,iron)
    beam(-7.1,5,9.6,5.2,14,.35,['#fedb8d','#ff974c','#ac522a'])
    beam(1,10,9,7,8,.6,iron)
    for(let x of [1.6,4.8])beam(x,11,9.6,2.6,6,.35,['#ffdc69','#ffbd55','#ac522a'])
    beam(-11.5,24,-10,23,2.7,20,iron)
    beam(5,26,0,2.5,5,2.5,iron)
    art+='<path d="M51 11Q48 9 51 7T50 2" stroke="#fdfdfb" stroke-width="3" stroke-linecap="round" fill="none"/>'
    break
   }
   case 'coldBath':{
    beam(-11,0,-10,22,2,20,iron)
    for(let y=2;y<12;y+=3)beam(-10,y,-9,20,2.9,18,y%2?oak:birch)
    beam(-9,14,-8,18,.4,16,['#6bc9dc','#3488a5','#2b627b'])
    for(let x of [-10,9])beam(x,14,-9,1,1,18,oak)
    for(let z of [-9,8])beam(-9,14,z,18,1,1,oak)
    for(let z of [-4,2])rail([-6,14.6,z],[4,14.6,z],1.4,'#d0f8ff')
    for(let x of [-7,-3]){
     rail([x,15,6],[x,20,6],2,'#61898e')
     rail([x,20,6],[x,20,11],2,'#61898e')
     rail([x,20,11],[x,7,11],2,'#61898e')
    }
    break
   }
   case 'tv':{
    beam(-8,0,-3,16,2,7,iron);beam(-2,2,-1,4,5,2,iron)
    beam(-15,6,-2,30,19,4,['#697674','#363e40','#192f36'])
    beam(-13.5,7.6,2,27,16,.35,['#aececc','#527877','#263d3e'])
    art+='<path d="M21 14 28 15 34 32 27 30Z" fill="#b9dcce" opacity=".55" stroke="none"/><circle cx="59" cy="37" r="1.2" fill="#e6a348"/>'
    break
   }
   case 'microwave':{
    const enamel=['#fff9e6','#dad6c3','#999b8f']
    beam(-13,0,-8,26,16,16,enamel)
    beam(-12,1.5,8,18,13,.5,iron)
    beam(-11,2.5,8.5,16,11,.3,['#9eb4ae','#3b514f','#233e36'])
    beam(4.3,3,9,1,10,1,enamel)
    beam(7,10,8,4.75,4,.6,iron)
    for(const y of [3,6.5])beam(8,y,8,3,2,.75,oak)
    break
   }
   case 'radio':{
    for(const x of [-8,7])beam(x,16,-1,1.2,6,1,iron)
    beam(-8,22,-1,16,1.5,1,iron)
    beam(-12,0,-5,24,16,10,['#ffbb75','#d36139','#9e4929'])
    beam(-10,2,5,12,12,.5,iron)
    for(let j=0;j<5;j++)beam(-9,3+j*2,5.5,10,1,.3,['#849485','#596c61','#334538'])
    beam(3.5,10,5,7,4,.5,birch)
    for(const x of [4,8])beam(x,4,5,2.5,3,1,iron)
    art+='<path d="M64 23 74 7" stroke="#444f48" stroke-width="2" stroke-linecap="round"/><circle cx="74" cy="7" r="1.8" fill="#585e5b"/>'
    break
   }
   case 'table':case 'bench':{
    const t=type==='table',h=t?17:10,d=t?16:8
    for(const z of [-d/2,d/2-2])for(const x of [-11,9])beam(x,0,z,2,h,2)
    if(!t)for(const x of [-11,9])beam(x,8,-4,2,14,1.5)
    if(!t)beam(-13,16,-4,26,6,2,birch)
    for(let z=-d/2;z<d/2;z+=4)beam(-13,h,z,26,2.5,3.85,z%8?oak:birch)
    break
   }
   case 'roundTable':case 'stool':{
    const table=type==='roundTable',h=table?21:14,r=table?27:16
    if(table){
     for(const side of [-1,1]){
      rail([0,1,0],[side*10,0,0],4)
      rail([0,1,0],[0,0,side*10],4)
     }
     beam(-1.7,0,-1.7,3.4,h,3.4)
    }else for(let j=0;j<3;j++){
     const x=Math.sin(2*Math.PI*j/3),z=Math.cos(2*Math.PI*j/3)
     rail([x*8,0,z*8],[x*5,h,z*5],4)
    }
    for(const j of [3,0])art+='<ellipse cx="42" cy="'+(37-h+j)+'" rx="'+r+'" ry="'+r*.39+'" fill="'+(j?oak[2]:oak[0])+'"/>'
    break
   }
   case 'lowTable':case 'longTable':{
    const low=type==='lowTable',h=low?8:17,w=low?25:35,d=low?16:12
    const finish=low?['#b66846','#773e2b','#552d22']:birch
    for(const side of [-1,1]){
     const x=side*(w/2-3)
     for(const z of [-d/2+1,d/2-1])rail([x,0,z],[x,h,low?-z:z],3,finish[2])
    }
    for(let n=0;n<4;n++)beam(-w/2,h,n*d/4-d/2,w,2.3,d/4-.12,finish)
    if(!low)beam(8,h+2.3,-d/2,3,.4,d,iron)
    break
   }
   case 'campChair':case 'armchair':case 'vineChair':{
    const arms=type!=='campChair'
    for(const side of [-1,1]){
     const x=side*8
     for(const z of [-6,6])rail([x,0,z],[x,11,arms?z:-z])
     rail([x,10,-6],[x,27,-8])
    }
    if(arms){
     for(let j=-2;j<=2;j++)rail([j*3,10,-6],[j*4.6,28-j*j*.8,-8],6,j%2?oak[1]:birch[1])
     for(const x of [-9,7]){
      beam(x,10,5,2,6,2)
      beam(x-1,16,-7,4,2,15,birch)
     }
    }else for(const y of [18,24])beam(-10,y,-8,20,4,2,birch)
    for(const z of [-6,-2,2])beam(-8,10,z,16,2,3.9,birch)
    if(type==='vineChair')for(let j=-5;j<=5;j++)rail([j*1.5,12,-6],[j*1.7,25,-8],2,j%2?'#557049':'#90ad68')
    break
   }
   case 'deck':
    for(const x of [-11,9])beam(x,-2,-12,2,4,24)
    for(let i=0;i<6;i++)beam(-12,2,-12+i*4,24,3,3.9,i%2?oak:birch)
    break
   case 'wall':
    for(let i=0;i<5;i++)beam(-14,i*5,-2,28,4.85,4,i%2?oak:birch)
    for(const x of [-12,9])beam(x,0,2,2.4,26,1)
    break
   case 'tarp':return RoomKits.sketch([{type,x:0,z:0,r:0}])
   case 'cottage':
    for(let j=0;j<5;j++)beam(-11,j*3.4,-10,22,3.35,20,j%2?oak:birch)
    beam(-3.5,0,10,7,14,.6,iron)
    for(const x of [-9,5])beam(x,6,10,4,5,.6,['#f9e7a8','#ffdc81','#94603f'])
    art+='<path d="M11.65 21.02 29.8 15.3 47.95 31.58Z" fill="#d89c59"/><path d="M7.56 21.8 27.36 16.56 56.64 1.44 36.84 6.68Z" fill="#345b4e"/><path d="M27.36 16.56 56.64 1.44 76.44 18.2 47.16 33.32Z" fill="#618374"/>'
    rail([-12,17,12],[0,28,12],2,iron[2]);rail([0,28,12],[12,17,12],2,iron[2])
    break
   case 'roof':
    for(const z of [-9,8])for(const x of [-11,10])beam(x,0,z,1,22,1)
    art+='<path d="M10 22 31 4 66 13 54 33Z" fill="#608961"/><path d="M31 4 50 10 76 18 66 13Z" fill="#e9c37c"/><path d="M66 13 76 18 54 33Z" fill="#2d5949"/><path d="M10 22 54 33 66 13" fill="none" stroke="#f9d28f" stroke-width="2"/>'
    break
   case 'chest':
    for(let i=0;i<3;i++)beam(-11,i*5,-7,22,5,14,i%2?oak:birch)
    beam(-12,15,-8,24,3,16,oak)
    for(const x of [-9,7])beam(x,.5,-8,1.6,18,16.5,iron)
    beam(-1.4,10,7,3,6,2,['#fff9ac','#f6c554','#be762f'])
    break
   case 'light':
    beam(-3,0,-3,6,3,6)
    beam(-1,2,-1,2,26,2)
    beam(-3,26,-1,13,2,2,iron)
    beam(4,14,-2,4,9,4,['#fff2a0','#ffd552','#ec8e2f'])
    for(const h of [13,23])beam(3,h,-3,6,1.8,6,iron)
    break
   case 'plant':
    beam(-5,0,-5,10,10,10,['#efae7e','#c86248','#94453a'])
    beam(-6,9,-6,12,3,12)
    art+='<path d="M42 25Q21 23 23 9Q42 9 42 25Z" fill="#619f62"/><path d="M42 25Q31 15 43 4Q53 15 42 25Z" fill="#355f40"/><path d="M42 25Q46 6 62 9Q61 24 42 25Z" fill="#83ad4d"/><circle cx="51" cy="10" r="4" fill="#ffd45b"/>'
    break
   default:return pict(Layout.recovered.includes(type)?'pack':type,26)
  }
  return `<svg class="model" viewBox="0 0 84 56" aria-hidden="true" stroke="#5a392854" stroke-linejoin="round" stroke-width=".65"><ellipse cx="43" cy="39" rx="26" ry="8" fill="#9c73362a" stroke="none"/>${art}</svg>`
 }
 return {pict,thumbnail}
})()
// 作る: choose a piece from one catalogue, then place it. The sheet lists
// everything that can be built, what it needs and how to get what is missing.
// It opens from the camp, or above the editor while a draft is being placed.
const MakeMenu=(()=>{
 const clock=CampIcons.icon('clock',14)
 const tabs=[['furniture','家具'],['house','建物'],['rest','くつろぎ'],['decor','飾り'],['stuff','素材']]
 const spa=Layout.spa,{pict,thumbnail}=BuildArt
 const materials=['wood','stone',...Layout.components]
 const names={wood:'板材',stone:'自然石',plantRope:'植物のロープ',weave:'編み地',cloth:'手織り布',staves:'桶板',iron:'鉄板'}
 const uses={...Object.fromEntries(Layout.craftTypes.map(type=>[type,Game.roles[Game.furnitureRole({type})][1]])),sauna:'蒸気で温まる',coldBath:'体を冷やす',goemon:'お湯に浸かる',hammock:'揺られて休む',bucket:'雨水や雪をためる',fireStove:'雨や強風の日も火が使える',ironTable:'傷みにくい食卓',ironGriddle:'串焼きの台。火を移して焼く',woodStove:'火の薪が1本減り、冬の夜の薪も1本減る',ironLantern:'傷まない夜の明かり',vineChair:'腰掛ける',vineShelf:'道具を飾る',vineBed:'横になる'}
 const tables=['table','roundTable','lowTable','longTable'],seats=['bench','stool','campChair','armchair']
 const furniture=[...tables,...seats,'chest','bucket',...Layout.ironTypes.filter(k=>k!=='ironLantern'),'vineChair','vineShelf','vineBed',...Layout.craftTypes]
 const rest=Object.keys(spa).filter(type=>spa[type].unique&&type!=='bucket'&&type!=='fireStove')
 const lists={furniture,house:['tarp','roof','deck','wall'],rest,decor:['light','ironLantern','plant']}
 // Anything the layout offers that no list above names still shows up.
 const known=new Set([...Object.values(lists).flat(),...Layout.recovered,'custom','farm','cottage','tank'])
 lists.decor.push(...Layout.options.filter(type=>!known.has(type)))
 const kits={furniture:['tea','dining','tarpDining','work'],house:['rest','den','lodge']}
 let tab='furniture',pick='',draft=null,series=''
 const seriesOf=id=>Object.keys(Layout.themes).find(k=>Layout.themes[k].includes(id))
 const swatch={lodge:'tent',lake:'wave',astro:'star'}
 function filterBar(){
  return '<nav class="makeSeries" aria-label="テーマ家具">'+['',...Object.keys(Layout.themes)].map(k=>
   '<button data-make="series" data-kind="'+k+'" aria-pressed="'+(series===k)+'">'+(k?icon(swatch[k],16)+Layout.themes[k][0]:'すべて')+'</button>').join('')+'</nav>'
 }
 function collection(key,left){
  const t=Game.furnitureSet(s,key,plan())
  return '<section class="setGuide" data-set="'+key+'"><div><b>'+t.name+' '+t.count+'/3</b><span>'+t.label+'</span></div>'+
   '<div>'+[2,3].map(n=>'<span class="'+(n===t.count?'active':'')+'">'+(n===t.count?'✓ ':'')+n+'種 ＋'+t.values[n]+'</span>').join('')+'</div>'+
   '<small>同じ高さで、家具の端から2m以内につなげる</small></section>'+grid(sorted(t.types),left)
 }

 const kitOf=id=>id.startsWith('kit:')?id.slice(4):''
 function parts(id){
  return BuildGoal.parts(id)
 }
 const title=id=>({'kit:room':'部屋','kit:cottage':'コテージ'})[id]||(kitOf(id)?RoomKits.catalog.find(k=>k.id===kitOf(id)).name:Layout.catalog[id][0])
 const drawn=id=>id==='kit:room'||id==='kit:cottage'
 function bill(id){
  return BuildGoal.bill(id,s)
 }
 const days=id=>Math.max(1,...parts(id).map(p=>Layout.assemblyDays(p,s)))
 function unfinished(){
  if(draft)return ''
  const jobs=(s.layout||[]).map((p,i)=>{
   const w=Layout.projectInfo(s,p)
   if(!w)return ''
   const title=p.type==='custom'?'オリジナル家具':Layout.label(p)
   return '<button data-make="finish" data-i="'+i+'" '+(w.available?'':'disabled')+'>'+icon('hammer',18)+'<span>'+title+'　'+w.done+'/'+w.days+'</span><b>'+(w.available?w.stage+' '+Game.durationText(w.minutes):'続きは明日')+'</b></button>'
  }).join('')
  return jobs?'<details class="inHand" open><summary>組み立て中</summary>'+jobs+'</details>':''
 }
 const minutes=id=>parts(id).reduce((n,p)=>n+Layout.assemblyMinutes(p),0)
 const plan=()=>draft?draft.plan:Layout.initial(s)
 const stock=()=>Layout.stock(s,plan())
 const done=id=>!!spa[id]?.unique&&plan().some(p=>p.type===id)
 const missing=(need,left)=>materials.filter(k=>need[k]>(left[k]||0))
 const picture=id=>{
  const kit=kitOf(id)
  if(kit&&kit!=='cottage')return RoomKits.sketch(kit==='room'?RoomKits.rectangle([-2,-2],[0,0]):RoomKits.build(kit))
  const src=furniture.includes(id)||rest.includes(id)?world?.thumbnail?.(id):''
  return src?'<img alt="" src="'+src+'">':thumbnail(kit||id)
 }
 const mark=(k,...args)=>Pictos.amount(k==='wood'?'lumber':k,...args)
 // Whole planks can only be sawn in packs of 1, 4 or 12. Take the order
 // that uses the fewest logs, then the least time.
 function planks(count){
  return Game.processes.map((p,i)=>({i,p,times:Math.ceil(count/(p.yield||1))}))
   .filter(o=>o.p.key==='lumber'&&o.times<=Batch.maxCraft)
   .map(o=>({...o,logs:o.p.amount*o.times,time:Game.workMinutes?.(s,'process',o.i)*o.times||o.p.minutes*o.times}))
   .sort((a,b)=>a.logs-b.logs||a.time-b.time)[0]
 }
 function card(id,left){
  const need=bill(id),short=missing(need,left),built=done(id)
  const costs=materials.filter(k=>need[k]).map(k=>mark(k,need[k],short.includes(k))).join('')
  return '<button class="makeCard'+(short.length&&!built?' lack':'')+(BuildGoal.mine(id)?' wished':'')+'" data-make="pick" data-kind="'+id+'"'+(seriesOf(id)?' data-set="'+seriesOf(id)+'"':'')+' aria-pressed="'+(pick===id)+'"'+(built?' disabled':'')+'>'+(BuildGoal.mine(id)?'<span class="goalFlag" role="img" aria-label="目標">'+icon('target',19)+'</span>':'')+'<i>'+picture(id)+'</i><b>'+title(id)+'</b><small>'+(built?'設置済み':costs+(drawn(id)?'〜':''))+'</small></button>'
 }
 const wood=id=>{const n=bill(id);return (n.wood||0)+(n.stone||0)+(n.plantRope||0)*3+(n.weave||0)+(n.cloth||0)*12+(n.staves||0)*6+(n.iron||0)*10}
 const sorted=ids=>ids.slice().sort((a,b)=>wood(a)-wood(b))
 const grid=(ids,left,extra='')=>'<div class="makeGrid">'+ids.map(id=>card(id,left)).join('')+extra+'</div>'
 function lesson(){
  if(!FirstCamp.active(s)||FirstCamp.next(s).action!=='layout')return ''
  const {pieces,cost}=Layout.diningLesson(s,plan())
  const roles=new Set(plan().map(Game.furnitureRole)),chair=roles.has('chair'),desk=roles.has('desk')
  if(chair&&desk)return ''
  const off=!pieces.length||cost>stock().wood
  return '<button class="makeLesson" data-make="lesson"'+(off?' disabled':'')+'><i>'+(chair?'':picture('campChair'))+(desk?'':picture('table'))+'</i><span><b>'+(chair?'テーブルを置く':desk?'背付き椅子を置く':'椅子とテーブルを並べる')+'</b><small>'+mark('wood',cost,off)+(pieces.length?'':'空きがありません')+'</small></span></button>'
 }
 function footer(left){
  if(!pick||(pick==='craft'?tab!=='furniture':!shown().includes(pick)))return ''
  if(pick==='craft')return '<footer class="makeFoot"><div class="makeTitle"><b>自分で設計</b><small>板材や石を積んで、好きな形の家具を作れます</small></div><button class="go" data-make="go">'+icon('hammer',20)+' 設計を始める</button></footer>'
  const need=bill(pick),short=missing(need,left),kit=kitOf(pick)
  const size=kit?(drawn(pick)?'':RoomKits.catalog.find(k=>k.id===kit).description):Game.furnitureText({type:pick})||uses[pick]||''
  const bars=materials.filter(k=>need[k]).map(k=>'<span class="'+(short.includes(k)?'lack':'')+'" style="--have:'+Math.min(100,Math.round((left[k]||0)/need[k]*100))+'%">'+Pictos.art(k==='wood'?'lumber':k,20)+'<em>'+names[k]+'</em> <b>'+(left[k]||0)+' / '+need[k]+'</b></span>').join('')
  const reason=Game.healthReason(s,'layout',0)
  let action,note=need.iron&&pick!=='fireStove'&&!short.length?ReclaimNews.lastPlate((left.iron||0)-need.iron,need.iron):''
  if(done(pick))action='<button class="go" disabled>設置済み</button>'
  else if(reason)action='<button class="go" disabled>'+reason+'</button>'
  else if(!short.length)action='<button class="go" data-make="go">置く場所を選ぶ '+icon('next',20)+'</button>'
  else if(draft)note='材料が足りません。先に、置いた物を作りましょう。'
  else if(short[0]==='wood'){
   const saw=planks(need.wood-left.wood),error=saw&&Game.processError({...s,wood:Math.max(s.wood,saw.logs)},saw.i)
   if(saw&&!error&&s.wood>=saw.logs)action='<button class="go saw" data-make="saw" data-i="'+saw.i+'" data-times="'+saw.times+'"><span>足りない板材を作る</span><small>'+Pictos.amount('wood','−'+saw.logs)+Game.durationText(saw.time)+'</small></button>'
   else if(error)action='<button class="go" disabled>'+error+'</button>'
   else{note='板材のもとになる丸太も足りません。';action='<button class="go saw" data-a="materialsMenu">'+icon('tree',20)+' 丸太を集めに行く</button>'}
  }else if(short[0]==='iron'){
   note='鉄板は、古い道路のそばでよく見つかります。ほかの場所でもまれに拾えます。'
   action='<button class="go saw" data-a="materialsMenu">'+Pictos.art('iron',20)+' 廃材を探しに行く</button>'
  }else if(short[0]==='stone')action='<button class="go saw" data-a="materialsMenu">'+icon('stone',20)+' 自然石を集めに行く</button>'
  else if(short.includes('cloth'))action='<button class="go saw" data-a="processMenu">'+Pictos.art('cloth',20)+' 手織り布　'+Game.weaving(s).done+' / '+Game.weaving(s).days+'</button>'
  else action='<button class="go saw" data-a="processMenu">'+icon('axe',20)+' 足りない素材を作る</button>'
  // Not enough yet: make it the goal, or let おまかせ start on it at once.
  // Doing the next step by hand stays available underneath.
  const mine=BuildGoal.mine(pick)
  if(short.length&&!draft&&!reason&&!done(pick)&&!FirstCamp.active(s)){
   const hint=mine?BuildGoal.hint(BuildGoal.status(s)):''
   action='<div class="goalRow"><button class="goalSet" data-make="wish" aria-pressed="'+mine+'">'+icon('target',22)+(mine?'目標中':'目標にする')+'</button>'+
    '<button class="go" data-make="wishRun">'+icon('ai',20)+'<span>おまかせで集める</span></button></div>'+
    (hint?'<p class="goalHint">'+hint+'</p>':'')+action.replace('class="go saw"','class="go saw byHand"')
   if(short[0]!=='iron'||hint)note=''
  }
  return '<footer class="makeFoot"><div class="makeTitle"><b>'+title(pick)+'</b>'+(minutes(pick)?'<small>'+clock+' '+Game.durationText(minutes(pick))+(days(pick)>1?' × '+days(pick)+'日':'')+(drawn(pick)?'〜':'')+'</small>':'')+'</div>'+
   (size?'<p>'+size+'</p>':'')+'<div class="makeNeed">'+bars+(short.length?'<strong>足りません</strong>':'')+'</div>'+(note?'<p class="makeNote">'+note+'</p>':'')+(action||'')+'</footer>'
 }
 const shown=()=>[...(lists[tab]||[]),...(kits[tab]||[]).map(k=>'kit:'+k),...(tab==='house'?['kit:room','kit:cottage']:[])]
 // rows: the action rows that the main menu code draws for upgrades and sawing.
 function body(rows){
  const left=stock()
  const head='<div class="makeHead"><div class="makeStock">'+[['wood','丸太',s.wood],['lumber','板材',left.wood],['stone','自然石',left.stone],...(left.iron>0?[['iron','鉄板',left.iron]]:[])].map(([k,name,n])=>'<span>'+Pictos.art(k,19)+'<em>'+name+'</em> <b>'+n+'</b></span>').join('')+'</div>'+
   '<nav class="makeTabs" role="group" aria-label="作る物の種類">'+tabs.map(([k,name])=>'<button '+(k==='stuff'&&!draft?'data-a="processMenu"':'data-make="tab" data-kind="'+k+'"')+' aria-pressed="'+(tab===k)+'">'+name+'</button>').join('')+'</nav></div>'
  let main=''
  if(tab==='stuff')main=draft?'<p>置いた物を先に作ると、素材を加工できます。</p>':rows.process()
  else if(tab==='furniture')main=filterBar()+(series?collection(series,left):unfinished()+lesson()+grid(sorted(furniture),left,'<button class="makeCard own" data-make="pick" data-kind="craft" aria-pressed="'+(pick==='craft')+'"><i>'+pict('custom',34)+'</i><b>自分で設計</b><small>オリジナル家具</small></button>')+'<h3>まとめて置くセット</h3>'+grid(sorted(kits.furniture.map(k=>'kit:'+k)),left))
  else if(tab==='house')main=(draft?'<button class="layoutLink" data-make="upgrade">'+icon('tent',19)+' シェルターへの強化と補強 '+icon('right',16)+'</button>':rows.upgrade())+
   '<h3>壁・床・屋根</h3>'+grid(sorted(lists.house),left)+'<h3>部屋と小屋</h3>'+grid(['kit:room','kit:cottage',...sorted(kits.house.map(k=>'kit:'+k))],left)
  else main=grid(sorted(lists[tab]),left)
  return head+'<div class="makeBody">'+main+'</div>'+footer(left)
 }
 // The sticky details panel can cover a card near the bottom. Measure the
 // real edges after translation and move only the hidden part into view.
 function revealChoice(){
  const m=document.querySelector('#modal.making[open]')
  const card=m?.querySelector('.makeCard[aria-pressed=true]'),foot=m?.querySelector('.makeFoot')
  if(!card||!foot)return
  const top=m.querySelector('.makeHead').getBoundingClientRect().bottom
  const bottom=foot.getBoundingClientRect().top
  const r=card.getBoundingClientRect()
  const gap=Math.max(0,Math.min(6,(bottom-top-r.height)/2))
  const delta=Math.min(r.top-top-gap,Math.max(0,r.bottom-bottom+gap))
  if(Math.abs(delta)>.5)m.scrollTop+=delta
 }
 function queueReveal(){
  if(pick&&document.querySelector('#modal.making[open]'))requestAnimationFrame(revealChoice)
 }
 window.addEventListener('resize',queueReveal)
 window.addEventListener('yaeilanguage',queueReveal)
 function selectCard(card){
  // Keep the list, thumbnails, scroll position and keyboard focus intact.
  const m=card.closest('#modal')
  const current=m.querySelector('.makeCard[aria-pressed=true]')
  current?.setAttribute('aria-pressed','false')
  pick=current===card?'':card.dataset.kind
  if(pick)card.setAttribute('aria-pressed','true')
  const detail=m.querySelector('.makeFoot'),html=footer(stock())
  if(detail)detail.outerHTML=html
  else m.querySelector('.makeBody').insertAdjacentHTML('afterend',html)
  queueReveal()
 }
 function open(next={}){
  series=next.pick&&seriesOf(next.pick)||''
  if(next.tab)tab=next.tab
  if(next.pick!==undefined)pick=next.pick
  draft=next.draft||null
  show('makeMenu',true)
  queueReveal()
 }
 // Finish a tap. Above the editor the piece joins the draft, otherwise a new one starts.
 function choose(item){
  const target=draft
  draft=null
  closeMenu()
  if(target)target.bring(item)
  else startEditor({item})
 }
 document.addEventListener('click',e=>{
  const b=e.target.closest('[data-make]')
  if(!b||b.disabled||!s||Planner.running)return
  const id=b.dataset.make
  if(id==='tab'||id==='series'){
   if(id==='series'){series=b.dataset.kind;pick=''}
   else {tab=b.dataset.kind;series=''}
   show('makeMenu',true);document.getElementById('modal').scrollTop=0}
  else if(id==='finish')resumeFurniture(+b.dataset.i)
  else if(id==='pick')selectCard(b)
  else if(id==='go'||id==='lesson')choose(id==='go'?pick:'lesson')
  else if(id==='upgrade'){const target=draft;draft=null;closeMenu();target.upgrade()}
  else if(id==='wish'){BuildGoal.toggle(pick);show('makeMenu',true);queueReveal()}
  else if(id==='wishRun')BuildGoal.start(pick)
  else if(id==='saw'){
   const i=+b.dataset.i,times=+b.dataset.times
   if(times>1)Batch.craft(i,times)
   else perform('process',i)
  }
 })
 // Open the list with one piece chosen, whichever tab holds it.
 function reveal(id){
  const kit=kitOf(id)
  open({pick:id,tab:kit==='room'||kit==='cottage'?'house':Object.keys(kit?kits:lists).find(k=>(kit?kits:lists)[k].includes(kit||id))})
 }
 return {seriesOf,body,open,reveal,picture,parts,title,uses,furniture,
  get tab(){return tab},set tab(v){tab=v},get draft(){return draft},release(){draft=null}}
})()
