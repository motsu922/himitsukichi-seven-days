'use strict'
;(()=>{
 const rows={}
 const labels=`今日のYP|Today's YP|今日YP|오늘의 YP|YP วันนี้|YP de hoje
自己ベスト|Best|个人最佳|최고 기록|สูงสุด|Recorde
自己ベスト更新|New personal best|刷新个人最佳|최고 기록 경신|สถิติใหม่|Novo recorde
小さな幸せ|Little joys|小确幸|작은 행복|ความสุขเล็ก ๆ|Pequenas alegrias
今日も目指す|Try again today|今天再挑战|오늘도 도전|ลองอีกครั้งวันนี้|Repetir hoje
初めての記録|First memory|首次记录|첫 기록|บันทึกครั้งแรก|Primeira memória
今日は獲得済み|Earned today|今日已获得|오늘 획득|ได้รับแล้ววันนี้|Já obtido hoje
今なら|Now|现在|지금|ตอนนี้|Agora
YPの遊び方|How YP works|YP玩法|YP 안내|วิธีเก็บ YP|Como ganhar YP
一日の幸せを集めよう|Collect little joys|收集每天的幸福|하루의 행복을 모아요|เก็บความสุขในแต่ละวัน|Coleciona alegrias
基礎YP|Base YP|基础YP|기본 YP|YP พื้นฐาน|YP base
小さな幸せは50種類。憧れのひとときは、準備に手間がかかるほど、条件が難しいほど基礎YPが高くなります。|Find 50 little joys. Dream moments with more preparation or harder conditions have higher base YP.|共有50种小确幸。向往的时光需要的准备越多、达成条件越难，基础YP就越高。|작은 행복은 50가지예요. 꿈꾸던 순간은 준비에 손이 많이 가고 조건이 까다로울수록 기본 YP가 높아요.|มีความสุขเล็ก ๆ 50 แบบ ช่วงเวลาในฝันที่ต้องเตรียมตัวมากหรือมีเงื่อนไขยากจะให้ YP พื้นฐานสูงขึ้น|Há 50 pequenas alegrias. Os sonhos que exigem mais preparação ou condições mais difíceis valem mais YP de base.
食べて、休んで、楽しもう|Eat, rest and enjoy|吃好、休息好、玩得开心|먹고 쉬며 즐겨요|กิน พัก แล้วสนุกกัน|Come, descansa e desfruta
行動を始める前の満腹度と満足度を掛けます。試しに動かしてみよう。|YP is multiplied by both meters at the start. Try the sliders.|将行动前的饱腹度和满意度相乘。试着拖动滑块吧。|시작 전 포만감과 만족도를 곱해요. 조절해 보세요.|คูณด้วยความอิ่มและความพอใจก่อนเริ่ม ลองเลื่อนดู|Os YP são multiplicados pela saciedade e satisfação iniciais. Experimenta ajustar os valores.
練習では体調も得点も変わりません|Practice has no effect on your camp.|练习不影响状态和得分|연습은 상태와 점수에 영향이 없어요|การลองไม่มีผลต่อเกม|O treino não altera o jogo.
おやすみ前の発表|Bedtime recap|睡前小结|잠들기 전 결산|สรุปก่อนนอน|Resumo ao deitar
同じ幸せは一日一回。朝6時からまた挑戦できます。就寝時に今日のYPと自己ベストを振り返りましょう。|Each joy scores once per day and resets at 6 am. See your YP and personal best at bedtime.|每种幸福每天计分一次，早上6点重置。睡前查看今日YP和个人最佳。|행복마다 하루 한 번, 오전 6시에 초기화돼요. 잠들기 전 오늘의 YP와 최고 기록을 확인하세요.|ได้คะแนนอย่างละครั้งต่อวัน เริ่มใหม่ 6 โมงเช้า ดู YP และสถิติก่อนนอน|Cada alegria conta uma vez por dia e renova às 6h. Vê os teus YP e o recorde ao deitar.
今日のYPを見る|See today's YP|查看今日YP|오늘의 YP 보기|ดู YP วันนี้|Ver YP de hoje
各種類、一日一回。朝6時にリセット|Once per joy. Resets at 6 am.|每种每天一次，早上6点重置|각각 하루 한 번, 오전 6시 초기화|อย่างละครั้ง เริ่มใหม่ 6 โมงเช้า|Uma vez por tipo. Renova às 6h.
基礎YP × 満腹度 × 満足度|Base YP × fullness × satisfaction|基础YP × 饱腹度 × 满意度|기본 YP × 포만감 × 만족도|YP พื้นฐาน × ความอิ่ม × ความพอใจ|YP base × saciedade × satisfação
先に食事をしよう|Eat first|先去吃饭吧|먼저 식사해요|กินก่อน|Come primeiro
ひと休みしよう|Take a break|休息一下|잠시 쉬어요|พักสักหน่อย|Faz uma pausa
行動前の状態で決まります|Based on your starting meters|按行动前状态计算|시작할 때의 상태 기준|คิดจากสภาพก่อนเริ่ม|Conta o estado inicial
水と火|Water & fire|水与火|물과 불|น้ำและไฟ|Água e fogo
森の恵み|Forest gifts|森林的馈赠|숲의 선물|ของขวัญจากป่า|Dádivas da floresta
基地の暮らし|Camp life|营地生活|캠프 생활|ชีวิตในค่าย|Vida no acampamento
ひと休み|Quiet moments|小憩|휴식|พักผ่อน|Pausas`
 for(const line of labels.split('\n')){
  const [k,...v]=line.split('|')
  rows[k]=v
 }
 const joys=new Map(CampScore.list.map(x=>[x.key,x]))
 for(const [field,source] of [['title',`sip|First sip|晨起一杯|아침 한 모금|จิบรับอรุณ|Primeiro gole
stream|Rippling water|潺潺流水|졸졸 흐르는 물|สายน้ำไหลริน|Água corrente
pond|Still waters|水边倒影|물가의 거울|กระจกเงาริมบึง|Águas calmas
boil|Rising steam|水汽升腾|피어나는 김|ไอน้ำลอยกรุ่น|Vapor a subir
hands|Clean fingertips|指尖清爽|보송한 손끝|มือสะอาด|Mãos limpas
pail|Gift from the sky|天空的礼物|하늘의 선물|ของขวัญจากฟ้า|Dádiva do céu
split|Scent of wood|木柴清香|장작 향기|กลิ่นฟืน|Cheiro a lenha
fire|A little flame|微微火光|작은 불빛|เปลวไฟเล็ก ๆ|Uma chama
warm|Warm palms|掌心暖意|따뜻한 손바닥|อุ่นฝ่ามือ|Palmas quentes
out|Ready for bed|睡前准备|잠잘 준비|พร้อมเข้านอน|Hora de deitar
nut|A handful of nuts|掌中果实|한 줌의 열매|ผลไม้ในมือ|Frutos na mão
roots|Scent of earth|泥土芬芳|흙내음|กลิ่นดิน|Cheiro a terra
wild|In season|应季馈赠|제철 선물|ผลผลิตตามฤดู|Da estação
mushroom|Under the leaves|落叶之下|낙엽 아래|ใต้ใบไม้|Sob as folhas
wood|Forest work|林中劳作|숲에서 한 일|งานในป่า|Trabalho na mata
stone|A favorite stone|心爱的石头|마음에 드는 돌|ก้อนหินโปรด|Uma pedra especial
drift|Shore treasure|岸边的宝物|물가의 보물|สมบัติริมฝั่ง|Tesouro na margem
fish|Tug on the line|鱼竿弯了|휘어지는 낚싯대|ปลาติดเบ็ด|Puxão na linha
walk|A long way|远行的一天|멀리 걸은 날|เดินทางไกล|Uma longa caminhada
detour|Lucky detour|沿途收获|길가의 수확|เก็บได้ระหว่างทาง|Desvio feliz
tea|A fragrant start|闻香醒来|향긋한 아침|ตื่นรับกลิ่นหอม|Manhã perfumada
snack|A sweet bite|一粒甘甜|달콤한 한 알|หวานหนึ่งคำ|Uma dentada doce
pack|For tomorrow|明天的期待|내일의 즐거움|รอวันพรุ่งนี้|Para amanhã
cook|A hot dish|热腾腾的一道菜|따끈한 한 접시|อาหารร้อน ๆ|Um prato quente
breakfast|Breakfast time|早餐时光|아침 식사 시간|อาหารเช้า|Pequeno-almoço
feast|A full table|丰盛的一桌|푸짐한 식탁|เต็มโต๊ะ|Mesa farta
coffee|Freshly ground|现磨的香气|갓 간 원두 향|กลิ่นกาแฟบดสด|Café acabado de moer
smoke|Hint of smoke|烟熏余香|훈연의 여운|กลิ่นควันจาง ๆ|Toque de fumo
wine|Worth the wait|陈酿的回报|숙성의 선물|รางวัลจากการบ่ม|Valeu a espera
toast|Sunset glass|晚霞入杯|노을 한 잔|แก้วยามเย็น|Um brinde ao pôr do sol
tidy|An empty sink|洗碗池清空|빈 개수대|อ่างว่างเปล่า|Lava-loiça vazio
linen|In the breeze|衣随风动|바람에 나부끼는 옷|ผ้าพลิ้วลม|Roupa ao vento
mow|Fresh-cut grass|青草芬芳|막 벤 풀|หญ้าตัดใหม่|Relva cortada
shape|Handmade|手作时光|손으로 만드는 시간|เวลางานฝีมือ|Feito à mão
make|Fresh furniture|新家具|새 가구|เฟอร์นิเจอร์ใหม่|Móveis novos
care|Good as new|焕然一新|아직 쓸 만해요|ดีเหมือนใหม่|Como novo
seed|A tiny promise|小小的约定|작은 약속|สัญญาเล็ก ๆ|Uma promessa
water|A little rain|代替一场雨|비를 대신해|แทนสายฝน|Um pouco de chuva
crop|Garden to table|从田园到餐桌|텃밭에서 식탁으로|จากสวนสู่โต๊ะ|Da horta à mesa
study|Rainy-day wisdom|避雨学艺|비 오는 날의 지혜|ความรู้วันฝนตก|Saber em dia de chuva
sound|Listen closely|侧耳倾听|귀 기울이기|เงี่ยหูฟัง|Escuta com atenção
breath|A lungful of air|深吸一口气|가슴 가득 공기|สูดอากาศเต็มปอด|Ar puro
stretch|Loosen up|放松双肩|어깨에 힘 빼기|คลายไหล่|Descontrair
cloud|Drifting clouds|流云|흐르는 구름|เมฆลอยผ่าน|Nuvens a passar
sketch|Today's sketch|今日一画|오늘의 그림|ภาพวันนี้|Desenho do dia
bathe|A splash|水花飞溅|물보라|น้ำกระเซ็น|Salpicos
hammock|Swaying shade|摇曳树荫|흔들리는 그늘|ร่มเงาไกว|À sombra
chair|My own seat|专属座位|나만의 자리|ที่นั่งของฉัน|O meu lugar
stars|Twinkling sky|星光闪烁|반짝이는 밤하늘|ดาวระยิบระยับ|Céu estrelado
bed|A soft bed|柔软的夜晚|포근한 밤|เตียงนุ่ม|Uma cama macia`],['hint',`sip|Drink water in the morning|早上喝水|아침에 물 마시기|ดื่มน้ำตอนเช้า|Beber água de manhã
stream|Fetch river water|在河边取水|강물 긷기|ตักน้ำในแม่น้ำ|Ir buscar água ao rio
pond|Fetch pond water|在池塘取水|연못물 긷기|ตักน้ำในบึง|Ir buscar água ao lago
boil|Boil water|烧开水|물 끓이기|ต้มน้ำ|Ferver água
hands|Wash your hands|洗手|손 씻기|ล้างมือ|Lavar as mãos
pail|Transfer rain or snow from the bucket|倒出桶里的雨水或雪|양동이의 빗물이나 눈 옮기기|เทน้ำฝนหรือหิมะจากถัง|Transferir a chuva ou neve do balde
split|Split firewood|劈柴|장작 패기|ผ่าฟืน|Rachar lenha
fire|Light a fire|生火|불 피우기|ก่อไฟ|Acender o fogo
warm|Warm hands by the fire|在火边暖手|불에 손 녹이기|อังไฟให้มืออุ่น|Aquecer as mãos ao lume
out|Put out the fire at night|夜晚灭火|밤에 불 끄기|ดับไฟตอนกลางคืน|Apagar o fogo à noite
nut|Gather nuts|捡坚果|열매 줍기|เก็บถั่ว|Apanhar frutos secos
roots|Gather roots|挖根菜|뿌리채소 캐기|เก็บพืชหัว|Colher raízes
wild|Forage a seasonal ingredient|采摘时令食材|제철 식재료 채집|เก็บวัตถุดิบตามฤดู|Colher alimentos da época
mushroom|Pick mushrooms|采蘑菇|버섯 따기|เก็บเห็ด|Apanhar cogumelos
wood|Gather wood|收集木材|목재 모으기|เก็บไม้|Recolher madeira
stone|Gather stones|收集石材|돌 모으기|เก็บหิน|Recolher pedras
drift|Collect driftwood|捡漂流木|유목 줍기|เก็บไม้ลอยน้ำ|Recolher madeira à deriva
fish|Catch a fish|钓到鱼|물고기 낚기|ตกปลาให้ได้|Pescar um peixe
walk|Walk a round trip of at least 900 m|往返步行至少900米|왕복 900m 이상 걷기|เดินไปกลับอย่างน้อย 900 ม.|Andar pelo menos 900 m no total
detour|Pick food along a route|沿途采集食材|가는 길에 식재료 줍기|เก็บอาหารระหว่างทาง|Colher comida pelo caminho
tea|Morning herbal tea|晨间香草茶|아침 허브차|ชาสมุนไพรยามเช้า|Chá de ervas de manhã
snack|Snack on nuts|吃点坚果|열매 먹기|กินถั่ว|Petiscar frutos secos
pack|Prepare a trail snack|制作便携干粮|휴대식 만들기|ทำเสบียง|Preparar uma merenda
cook|Cook over heat|用火做饭|불로 요리하기|ปรุงอาหารด้วยไฟ|Cozinhar ao lume
breakfast|Eat a morning meal|早上用餐|아침 식사하기|กินมื้อเช้า|Tomar o pequeno-almoço
feast|Eat at least two dishes together|一次吃两道以上的菜|한 끼에 두 접시 이상 먹기|กินอย่างน้อยสองจานในมื้อเดียว|Comer dois pratos na mesma refeição
coffee|Brew coffee|冲咖啡|커피 내리기|ชงกาแฟ|Preparar café
smoke|Taste smoked food|品尝熏制食品|훈제 요리 맛보기|ชิมอาหารรมควัน|Provar um fumado
wine|Sip homemade wine|喝自酿葡萄酒|직접 만든 와인 마시기|จิบไวน์ทำเอง|Provar vinho caseiro
toast|Toast the sunset|向夕阳举杯|노을에 건배|ชนแก้วรับอาทิตย์ตก|Brindar ao pôr do sol
tidy|Wash the dishes|洗餐具|설거지하기|ล้างจาน|Lavar a loiça
linen|Hang out laundry|晾衣服|빨래 널기|ตากผ้า|Estender a roupa
mow|Mow your camp|修剪营地杂草|캠프 풀 베기|ตัดหญ้าในค่าย|Cortar a relva
shape|Process materials|加工材料|재료 가공하기|แปรรูปวัสดุ|Trabalhar materiais
make|Assemble furniture|组装家具|가구 조립하기|ประกอบเฟอร์นิเจอร์|Montar móveis
care|Maintain furniture|保养家具|가구 손질하기|ดูแลเฟอร์นิเจอร์|Cuidar dos móveis
seed|Sow a crop|在菜园播种|밭에 씨 뿌리기|หว่านเมล็ด|Semear a horta
water|Water your garden|给菜地浇水|밭에 물 주기|รดน้ำแปลงผัก|Regar a horta
crop|Harvest a crop|在菜园收获|작물 수확하기|เก็บเกี่ยว|Colher na horta
study|Study on the tablet|用平板学习|태블릿으로 공부하기|เรียนด้วยแท็บเล็ต|Estudar no tablet
sound|Listen to nature|倾听自然|자연의 소리 듣기|ฟังเสียงธรรมชาติ|Ouvir a natureza
breath|Take a deep breath|深呼吸|심호흡하기|หายใจลึก ๆ|Respirar fundo
stretch|Stretch|伸展身体|스트레칭하기|ยืดเส้น|Alongar
cloud|Watch the clouds|看云|구름 바라보기|ดูเมฆ|Ver as nuvens
sketch|Make a sketch|画速写|스케치하기|วาดภาพร่าง|Fazer um esboço
bathe|Bathe in a river or pond|在河里或池塘洗澡|강이나 연못에서 물놀이|อาบน้ำในแม่น้ำหรือบึง|Tomar banho no rio ou lago
hammock|Relax in a hammock|在吊床上休息|해먹에서 쉬기|พักบนเปลญวน|Descansar na rede
chair|Rest on a handmade chair|坐在自制椅子上休息|손수 만든 의자에서 쉬기|พักบนเก้าอี้ทำเอง|Descansar numa cadeira artesanal
stars|Stargaze by the fire|在篝火旁观星|모닥불 옆에서 별 보기|ดูดาวข้างกองไฟ|Ver as estrelas à fogueira
bed|Sleep in a bed|在床上睡觉|침대에서 자기|นอนบนเตียง|Dormir numa cama`]]){
  for(const line of source.split('\n')){
   const [key,...values]=line.split('|')
   const text=joys.get(key)[field]
   if(!rows[text])rows[text]=values
  }
 }
 YaeiLocale.rows(rows)
})()
