'use strict'
// The same short names are used in the book, diary, search and HUD.
;(()=>{
 const rows={}
 const labels=`憧れのひととき|Dream moments|向往的时光|꿈꾸던 순간|ช่วงเวลาในฝัน|Momentos de sonho
自分だけの秘密基地で、憧れのひとときを。|Build your hideaway. Live the moments you dream of.|打造专属秘密基地，享受向往的时光。|나만의 비밀 기지에서 꿈꾸던 순간을 누려요.|สร้างค่ายลับของคุณแล้วใช้เวลาในฝัน|Cria o teu refúgio e vive os momentos com que sonhas.
どんな時間を過ごしたい？|What do you dream of?|想度过怎样的时光？|어떤 시간을 보내고 싶나요?|อยากใช้เวลาแบบไหน|Com que momento sonhas?
配置を考える|Plan camp|布置营地|배치하기|จัดผัง|Planear
家具を作る|Make furniture|制作家具|가구 만들기|ทำเฟอร์นิเจอร์|Criar móveis
見本|Ideas|灵感|예시|ตัวอย่าง|Ideias
達成済み|Achieved|已达成|달성 완료|สำเร็จแล้ว|Realizados
その後の記録|Later visits|后续记录|이후 기록|บันทึกครั้งต่อมา|Outros registos
あの日の配置|Camp layout that day|当天的布局|그날의 배치|ผังค่ายวันนั้น|O acampamento nesse dia
目標に戻る|My goal|返回目标|목표로|กลับสู่เป้าหมาย|O meu objetivo
一覧に戻る|All moments|返回列表|목록으로|กลับสู่รายการ|Ver todos
初めて叶えたひとときが、ここに残ります。|Your first moments will appear here.|首次达成的时光会保存在这里。|처음 이룬 순간이 여기에 남아요.|ช่วงเวลาที่ทำสำเร็จครั้งแรกจะอยู่ที่นี่|Os primeiros momentos que realizares ficam aqui.
野営地と旅|Camp & trail|营地与旅途|캠프와 여행|ค่ายและการเดินทาง|Campo e trilhos
朝から夜へ|Dawn to night|从清晨到夜晚|아침부터 밤까지|เช้าถึงค่ำ|Da manhã à noite
空模様|Weather|天气|날씨|อากาศ|Tempo
写真は今回のプレイ中だけ見られます|Photo available for this session only|照片仅在本次游戏中可见|이번 플레이 중에만 사진을 볼 수 있어요|ดูรูปได้เฉพาะการเล่นครั้งนี้|A foto só estará disponível nesta sessão
写真を保存できませんでした|Couldn’t save the photo|无法保存照片|사진을 저장하지 못했어요|บันทึกรูปไม่ได้|Não foi possível guardar a foto
朝7時まで|Before 7 am|早上7点前|오전 7시 전|ก่อน 7 โมงเช้า|Antes das 7h
深夜0〜3時|Midnight to 3 am|凌晨0至3点|자정부터 새벽 3시까지|เที่ยงคืนถึงตี 3|Entre as 0h e as 3h
朝から夕方|Daylight|白天|아침부터 저녁까지|เช้าถึงเย็น|Durante o dia
5°C 以下|≤ 5°C|≤ 5°C|5°C 이하|≤ 5°C|≤ 5°C
10°C 以下|≤ 10°C|≤ 10°C|10°C 이하|≤ 10°C|≤ 10°C
25°C 以上|≥ 25°C|≥ 25°C|25°C 이상|≥ 25°C|≥ 25°C
27°C 以上|≥ 27°C|≥ 27°C|27°C 이상|≥ 27°C|≥ 27°C
川から100m以内|Within 100 m of a river|距河流100米内|강에서 100m 이내|ห่างจากแม่น้ำไม่เกิน 100 ม.|A 100 m ou menos do rio
池から100m以内|Within 100 m of a pond|距池塘100米内|연못에서 100m 이내|ห่างจากสระไม่เกิน 100 ม.|A 100 m ou menos do lago
この時間帯に魚を釣る|Catch a fish this period|在此时段钓到鱼|이 시간대에 물고기 잡기|ตกปลาให้ได้ในช่วงนี้|Pescar neste período
大岩のある拠点へ|Camp by a boulder|前往有巨石的营地|큰 바위가 있는 캠프로|ไปยังค่ายที่มีหินก้อนใหญ่|Acampar junto a um rochedo
洞窟に拠点を作る|Camp in a cave|在洞穴扎营|동굴에 캠프 짓기|ตั้งค่ายในถ้ำ|Acampar numa gruta
木の実を1個残す|Keep one nut|留一颗坚果|견과류 한 알 남기기|เหลือถั่วไว้ 1 เม็ด|Guardar um fruto seco
熾火になるまで待つ|Wait for the embers|等火烧成余烬|불씨만 남을 때까지 기다리기|รอจนเหลือแต่ถ่านแดง|Esperar pelas brasas
雨がやんだ直後|Just after rain|雨刚停|비가 그친 직후|หลังฝนหยุด|Logo após a chuva
雪がやんだ直後|Just after snow|雪刚停|눈이 그친 직후|หลังหิมะหยุด|Logo após a neve
満足度40以下|Satisfaction ≤ 40|满意度 ≤ 40|만족도 40 이하|ความพอใจ ≤ 40|Satisfação ≤ 40
ハンモックを配置|Place a hammock|放置吊床|해먹 놓기|วางเปลญวน|Montar uma rede
ラジオを配置|Place a radio|放置收音机|라디오 놓기|วางวิทยุ|Colocar um rádio
雨か雪|Rain or snow|雨或雪|비 또는 눈|ฝนหรือหิมะ|Chuva ou neve
空の見える拠点へ|Camp under open sky|在露天扎营|하늘이 보이는 야영지|ตั้งค่ายกลางแจ้ง|Acampar a céu aberto
手回し充電 · 3 Wh|Hand crank · 3 Wh|手摇充电 · 3 Wh|손으로 충전 · 3 Wh|ชาร์จด้วยมือ · 3 Wh|Manivela · 3 Wh
吹雪の中の小さな家|A cabin in the blizzard|风雪中的小屋|눈보라 속 작은 집|บ้านน้อยกลางพายุหิมะ|Uma cabana no nevão
雪の線|Lines in snow|雪的线条|눈의 선|ลายเส้นของหิมะ|Traços de neve
雪上がりの空気|After the snowfall|雪后的空气|눈이 그친 뒤의 공기|อากาศหลังหิมะตก|O ar depois da neve
雪の切れ間に|A break in the snow|雪歇时分|눈이 멎은 틈에|ยามหิมะหยุดโปรย|Uma pausa na neve
おすすめ|Picks|推荐|추천|แนะนำ|Sugestões
私の基地|My camp|我的营地|내 기지|ค่ายของฉัน|O meu refúgio
空と季節|Seasons|四季|날씨와 계절|ฤดูกาล|Estações
休みの日|Days off|休息日|쉬는 날|วันพักผ่อน|Folgas
野外料理|Camp food|野炊|야외 요리|อาหารแคมป์|Cozinha
この土地で|Local|当地限定|이곳에서|ท้องถิ่น|Da região
憧れを選ぶ|Choose a dream|选择心愿|꿈 고르기|เลือกความฝัน|Escolher um sonho
憧れが叶いました|Dream fulfilled|心愿达成|꿈을 이뤘어요|ฝันเป็นจริงแล้ว|Sonho realizado
ほかの憧れ|Other dreams|其他心愿|다른 꿈|ความฝันอื่น|Outros sonhos
次の憧れ|Next dream|下一个心愿|다음 꿈|ความฝันต่อไป|Próximo sonho
選択を外す|Unpin|取消选择|선택 해제|ยกเลิก|Desmarcar
期限はありません。体験した瞬間は記録に残ります。|Take your time. Your first experience goes in your journal.|没有期限。初次体验会记入日记。|기한은 없어요. 첫 경험은 일지에 남아요.|ไม่จำกัดเวลา ประสบการณ์แรกจะถูกบันทึกไว้|Sem prazo. A primeira experiência fica no diário.
野営の目標|Camp dream|露营心愿|야영 목표|เป้าหมาย|Sonho
次は、自分だけの秘密基地で過ごしたいひとときを選ぼう。|Choose a moment to enjoy in your own hideaway.|选择想在秘密基地度过的时光。|내 비밀 기지에서 보낼 순간을 골라요.|เลือกช่วงเวลาในค่ายลับของคุณ|Escolhe um momento para viver no teu refúgio.
自分だけの秘密基地を作ろう。まずは火床の石と、薪にする木を集めよう。|Build your hideaway. Gather stone and firewood first.|打造秘密基地。先收集石头和柴火。|비밀 기지를 만들어요. 먼저 돌과 장작을 모아요.|เริ่มสร้างค่ายลับด้วยการเก็บหินและฟืน|Constrói o teu refúgio. Começa por recolher pedras e lenha.
椅子を設計する|Design a chair|设计椅子|의자 설계|ออกแบบเก้าอี้|Desenhar cadeira
机を設計する|Design a table|设计桌子|탁자 설계|ออกแบบโต๊ะ|Desenhar mesa
椅子を食卓に向ける|Face the table|椅子朝向餐桌|식탁 쪽으로 의자 돌리기|หันเก้าอี้เข้าโต๊ะ|Virar a cadeira para a mesa
椅子を置こう|Place a chair|摆放椅子|의자 놓기|วางเก้าอี้|Pôr uma cadeira
テーブルを置く|Place a table|摆放餐桌|탁자 놓기|วางโต๊ะ|Pôr uma mesa
タープの下に椅子を置く|Seat under tarp|天幕下放椅子|타프 밑에 의자 놓기|วางเก้าอี้ใต้ผ้าใบ|Cadeira sob o toldo
焚き火に椅子を向ける|Face the fire|椅子朝向篝火|불 쪽으로 의자 돌리기|หันเก้าอี้เข้ากองไฟ|Virar para a fogueira
焚き火から2.4m以内に椅子を置く|Move a chair within 2.4 m of the fire|把椅子移到篝火2.4米内|모닥불에서 2.4m 이내에 의자 놓기|วางเก้าอี้ห่างจากกองไฟไม่เกิน 2.4 ม.|Coloca a cadeira a até 2,4 m da fogueira
椅子と火の間の壁や段差を避ける|Avoid walls or steps between the chair and fire|避开椅子与篝火之间的墙壁或台阶|의자와 불 사이의 벽이나 단차 피하기|เลี่ยงกำแพงหรือขั้นต่างระดับระหว่างเก้าอี้กับกองไฟ|Evita paredes ou degraus entre a cadeira e o fogo
椅子の横に通り道を空ける|Leave a path beside the chair|在椅子旁留出通道|의자 옆에 통로 확보하기|เว้นทางเดินข้างเก้าอี้|Deixa espaço para passar ao lado da cadeira
洗濯物を干す|Hang laundry|晾衣服|빨래 널기|ตากผ้า|Estender roupa
90分働く|Work for 90 min|工作90分钟|90분 일하기|ทำงาน 90 นาที|Trabalhar 90 min
遠出から3時間以内|Within 3 h of a trek|远足后3小时内|먼 길을 다녀온 뒤 3시간 이내|ภายใน 3 ชม. หลังเดินไกล|Até 3 h após a caminhada
川か池から100m以内|Within 100 m of water|河流或池塘100米内|강이나 연못 100m 이내|ใกล้น้ำในระยะ 100 ม.|Até 100 m da água
雨や雪のない日|No rain or snow|无雨雪|비나 눈이 없는 날|ไม่มีฝนหรือหิมะ|Sem chuva nem neve
氷点下|Below 0°C|低于零度|영하|ต่ำกว่า 0°C|Abaixo de 0°C
基地に戻って待つ|Wait at camp|返回营地等待|기지에서 기다리기|รอที่ค่าย|Esperar no acampamento
食事を楽しむ|Enjoy the meal|享用美食|식사 즐기기|อร่อยกับอาหาร|Saborear
とっておきの一皿を作る|Cook a special meal|制作特别料理|특별한 한 끼 만들기|ทำมื้อพิเศษ|Preparar uma refeição especial
タープに積もる雪|Snow on the tarp|天幕积雪|타프에 쌓인 눈|หิมะบนผ้าใบ|Neve no toldo
畑の雪化粧|Garden in white|白雪菜园|눈 덮인 밭|สวนห่มหิมะ|Horta branca
雪の日の画室|Snowy studio|雪日画室|눈 오는 날의 화실|ห้องวาดภาพวันหิมะตก|Ateliê na neve
鉢と深呼吸|Breathe by the flowers|花旁深呼吸|꽃 옆에서 심호흡|สูดลมหายใจข้างดอกไม้|Respirar junto às flores
デッキと雲|Cloud deck|露台与云|데크와 구름|ระเบียงและเมฆ|Nuvens no terraço
木の実の夕べ|Evening nuts|黄昏坚果|저녁의 열매|ถั่วยามเย็น|Nozes ao entardecer
火のそばのお茶|Fireside tea|炉边茶|불 옆의 차|ชาริมไฟ|Chá à lareira
あの日の基地|Camp that day|那天的营地|그날의 기지|ค่ายในวันนั้น|O refúgio nesse dia`
 for(const line of labels.split('\n')){const [key,...values]=line.split('|');rows[key]=values}
 const names=`mySeat|A chair of my own|独一无二的椅子|나만의 의자|เก้าอี้ของฉัน|Uma cadeira só minha
round|Tea in the round|圆桌早茶|원탁의 아침|ชาที่โต๊ะกลม|Chá à mesa redonda
stillLife|Tiny studio|小画室|작은 화실|ห้องวาดภาพเล็ก|Pequeno ateliê
porch|Porch sunset|廊下夕阳|마루의 노을|อาทิตย์ลับระเบียง|Pôr do sol no alpendre
nightLamp|One little light|一盏灯|작은 등불|แสงไฟหนึ่งดวง|Uma luzinha
sketchPlan|The next design|下一张蓝图|다음 설계도|แบบร่างใหม่|O próximo desenho
bow|Woven comfort|藤椅靠背|덩굴 등받이|พนักเถาวัลย์|Encosto de trepadeiras
myTable|Handmade table|手作餐桌|손수 만든 식탁|โต๊ะทำมือ|Mesa feita à mão
sprout|First shoots|萌芽之晨|새싹의 아침|เช้าแห่งยอดอ่อน|Primeiros rebentos
summerRoof|Cloud canopy|夏云为顶|여름 구름|หลังคาเมฆ|Teto de nuvens
autumnNut|Nut season|秋日馈赠|가을의 선물|ของขวัญฤดูใบไม้ร่วง|Tempo de nozes
winterTea|Steam in the air|茶香蒸腾|피어나는 김|ไออุ่นลอยฟ้า|Vapor no ar
rainFarm|Rain on the garden|雨润菜园|텃밭의 빗소리|ฝนพรำในสวน|Chuva na horta
canvas|Rainy day studio|雨中画室|빗속 화실|วาดภาพใต้ผ้าใบ|Ateliê à chuva
blueHour|Watercolours|水边色彩|물가의 색|สีสันริมน้ำ|Cores da água
farStars|Drawing stars|描绘星夜|별을 그리는 밤|วาดดาว|Desenhar estrelas
steamDawn|A dawn soak|清晨泡澡|아침 목욕|แช่น้ำยามเช้า|Banho ao amanhecer
fireBath|Evening sauna|傍晚桑拿|저녁 사우나|ซาวนายามเย็น|Sauna ao entardecer
coldRun|A cool reward|劳作后冷浴|일 끝의 냉탕|แช่น้ำเย็นหลังงาน|Banho após o trabalho
nap|Sleeping in|赖床的好位置|늦잠 명당|หลับต่ออีกนิด|Dormir até tarde
afterHike|Swing after a hike|远足后轻摇|산책 뒤 흔들림|เปลหลังเดินไกล|Balanço após a caminhada
cleanAir|Laundry break|晾衣小憩|빨래 틈새|พักซักผ้า|Pausa na lavagem
nightHarvest|Night garden|夜晚的菜园|밤의 텃밭|สวนยามค่ำ|Horta à noite
toast|After work|收工干杯|일을 마치고|หลังเลิกงาน|Depois do trabalho
salad|Wild nut salad|坚果餐桌|열매 샐러드|สลัดถั่วป่า|Salada silvestre
sweet|Golden centre|金黄薯心|황금빛 속살|สีทองกลางเตา|Coração dourado
salt|Just salt|盐烤鲜鱼|소금 한 꼬집|เกลือเท่านั้น|Só sal
forestSoup|Forest soup|森林浓汤|숲의 수프|ซุปหอมป่า|Sopa da floresta
grill|One perfect skewer|一串的功夫|꼬치 한 개를 위해|เพื่อไม้เดียว|Uma espetada
stew|Mountain feast|山中晚宴|산장의 만찬|มื้อใหญ่บนเขา|Jantar na serra
beech|Beech porch|山毛榉林的露台|너도밤나무 마루|ระเบียงป่าบีช|Alpendre entre faias
bambooSoup|Shirakami spring|白神之春|시라카미의 봄|ฤดูใบไม้ผลิชิราคามิ|Primavera em Shirakami
maple|Shirakami in colour|白神秋色|물든 시라카미|สีสันชิราคามิ|Cores de Shirakami
cedarBath|Winter bath|冬日露天浴|겨울 노천탕|อ่างกลางฤดูหนาว|Banho de inverno
coral|Coral Sea seat|珊瑚海专座|산호해의 명당|ที่นั่งริมทะเลคอรัล|Mar de Coral
cherry|Beach cherry juice|海滩樱桃汁|해변의 붉은 잔|น้ำเชอร์รี่ชายหาด|Sumo à beira-mar
squall|Squall seats|骤雨观众席|소나기 관람석|ชมพายุฝน|Primeira fila na chuva
palm|Sea breeze cradle|海风摇篮|바닷바람 요람|เปลรับลมทะเล|Berço de brisa
inari|Inari snowlight|伊纳里雪光|이나리의 눈빛|แสงหิมะอินารี|Luz de neve em Inari
crowberry|Black jewels|雪地黑宝石|눈밭의 보석|อัญมณีดำ|Joias negras
loyly|Inari löyly|伊纳里桑拿|이나리의 증기|ไอน้ำอินารี|Löyly em Inari
pineTea|Snowmelt tea|融雪时的茶|눈 녹는 날의 차|ชาวันหิมะละลาย|Chá do degelo
blackwater|Blackwater sketch|黑水河写生|검은 강 스케치|ภาพแม่น้ำดำ|Esboço do rio Negro
brazilNut|River feast|黑水河盛宴|검은 강의 만찬|มื้อใหญ่ริมน้ำ|Banquete do rio
canopy|Rainforest shelter|雨林避雨|밀림의 비 피하기|หลบฝนในป่าดิบ|Abrigo na selva
riverNap|Dry season nap|旱季午眠|건기의 낮잠|งีบฤดูแล้ง|Sesta na seca
filmNight|Forest cinema|森林影院|숲속 영화관|โรงหนังกลางป่า|Cinema na floresta
indoorStars|Stars beyond the clouds|云上的星空|구름 너머 별빛|ดาวเหนือเมฆ|Estrelas além das nuvens
brassStars|The brass universe|黄铜镜里的宇宙|황동 망원경 속 우주|จักรวาลในกล้องทองเหลือง|Universo de latão
sideB|Side B at sunset|黄昏的B面|노을 속 B면|หน้า B ยามเย็น|Lado B ao pôr do sol
solo|Lantern recital|灯下独奏|등불 아래 독주회|เดี่ยวเปียโนใต้แสงตะเกียง|Recital à luz da lanterna
breakShot|Midnight break shot|夜间开球|밤의 첫 샷|เปิดเกมยามค่ำ|Tacada à noite
chapter|One more chapter|等天晴的一章|비가 그치기 전 한 장|อ่านอีกสักบท|Mais um capítulo
cedarSunset|Sunset in the tub|桧木浴桶里的落日|편백탕의 노을|อาทิตย์ลับอ่างไม้|Ocaso na banheira
teaCart|Dewdrop tea|晨露茶时|아침 이슬과 차|ชากับน้ำค้าง|Chá com orvalho
skySwing|Kick the sky|荡向天空|하늘을 차다|แกว่งชิงช้าหาฟ้า|Baloiço no céu
shoreCanvas|Reflected sunset|水上的夕阳|물에 비친 노을|ตะวันบนผิวน้ำ|Ocaso refletido
mossGlass|Forest under glass|玻璃里的森林|유리 속 숲|ป่าในขวดแก้ว|Floresta de vidro`
 const titles=new Map(names.split('\n').map(line=>{const [id,...t]=line.split('|');return [id,t]}))
 for(const d of DreamList.defs)rows[d.card[2]]=titles.get(d.id)
 YaeiLocale.rows(rows)
 const actions=['朝の香草茶','夕日に乾杯','焚き火で星見','','手作りの椅子で休む','森の音を聴く','森で深呼吸','のびのびストレッチ','雲を眺める','','タブレットでスケッチ','木の実をつまむ']
 const needs={openSky:'空の見える拠点へ',myChair:'椅子を設計する',myDesk:'机を設計する',chair:'椅子を置こう',desk:'テーブルを置く',myFacing:'椅子を食卓に向ける',facing:'椅子を食卓に向ける',covered:'タープの下に椅子を置く',rain:'雨',clear:'晴れ',dry:'雨や雪のない日',snow:'雪',freeze:'氷点下',shore:'川か池から100m以内',heat:'焚き火',busy:'90分働く',hike:'遠出から3時間以内',laundry:'洗濯物を干す'}
 const visit=['My first time','初次体验','첫 경험','ครั้งแรก','Primeira vez']
 const text={}
 for(const d of DreamList.defs){
  const action=d.op==='device'?[Salvage.names[d.i],Appliances.name(d.i)]:d.op==='savor'?['とっておきの一皿',Game.recipes[d.i][0]]:d.op==='spa'?[Game.spaNames[d.i]]:
   [d.i===5?(d.needs.includes('rain')?'雨音を聴く':['森の音を聴く','波音を聴く','雪原の静けさに浸る','熱帯林の音を聴く'][d.map??0]):actions[d.i]]
  const parts=d.needs.map(k=>{
   if(d.op==='device'&&k==='rain')return '雨か雪'
   const season=DreamList.seasons.indexOf(k)
   return season>=0?Game.countries[d.map??0].periods[season]:needs[k]||DreamList.ruleNames[DreamList.phases.indexOf(k)]||Layout.catalog[k][0]
  }).concat(action).map(YaeiLocale.terms)
  text[d.card[3]]=visit.map((_,i)=>parts.map(p=>p[i]).join(' · '))
  text[d.card[4]]=visit.map((v,i)=>v+' · '+titles.get(d.id)[i])
 }
 YaeiLocale.rows(text)
})()
