YaeiLocale.rows({
 '今すぐ':['Now','现在','지금','ตอนนี้','Agora'],
 '各時間帯に1回':['Once per period','每个时段一次','시간대별 1회','หนึ่งครั้งต่อช่วงเวลา','Uma vez por período'],
 '本人の目線':['First person','第一人称','1인칭 시점','มุมมองบุคคลที่หนึ่ง','Primeira pessoa'],
 '朝の香草茶':['Morning herbal tea','清晨花草茶','아침 허브차','ชาสมุนไพรยามเช้า','Chá de ervas matinal'],
 '朝 ・ 香草1、飲み水1 L':['Morning · 1 herb, 1 L water','清晨 · 香草1份、饮用水1升','아침 · 허브 1개, 식수 1 L','เช้า · สมุนไพร 1 น้ำ 1 ลิตร','Manhã · 1 erva, 1 L de água'],
 '夕日に乾杯':['Sunset toast','向夕阳举杯','노을을 보며 건배','ชนแก้วรับอาทิตย์อัสดง','Brinde ao pôr do sol'],
 '焚き火で星見':['Fireside stargazing','篝火旁观星','모닥불 옆에서 별 보기','ดูดาวข้างกองไฟ','Ver estrelas à fogueira'],
 '晴れた夜 ・ 焚き火':['Clear night · campfire','晴夜 · 篝火','맑은 밤 · 모닥불','คืนฟ้าใส · กองไฟ','Noite limpa · fogueira'],
 'ハンモックとラジオ':['Hammock and radio','吊床和收音机','해먹과 라디오','เปลญวนและวิทยุ','Rede e rádio'],
 '手作りの椅子で休む':['Rest in a handmade chair','坐在手工椅上休息','직접 만든 의자에서 쉬기','พักบนเก้าอี้ทำเอง','Descansar na cadeira artesanal'],
 '雨音を聴く':['Listen to the rain','听雨','빗소리 듣기','ฟังเสียงฝน','Ouvir a chuva'],
 '雨の日 ・ 手ぶらで':['Rain · no gear needed','雨天 · 无需装备','비 오는 날 · 장비 불필요','วันฝนตก · ไม่ต้องใช้อุปกรณ์','Chuva · sem equipamento'],
 '雪がやむのを待とう':['Wait for the snow to stop','等雪停了再去','눈이 그치기를 기다려요','รอให้หิมะหยุดตก','Espere que pare de nevar'],
 'のびのびストレッチ':['Stretch out','伸展身体','기지개 켜기','ยืดเส้นยืดสาย','Alongamentos'],
 '腕を伸ばして体をほぐす':['Stretch your arms and relax','伸展双臂，放松身体','팔을 뻗어 몸 풀기','เหยียดแขนให้ร่างกายผ่อนคลาย','Estique os braços e relaxe'],
 'タブレットでスケッチ':['Sketch on the tablet','用平板画画','태블릿으로 스케치','วาดรูปบนแท็บเล็ต','Desenhar no tablet'],
 '火に手をかざす':['Warm your hands','在火边暖手','불에 손 녹이기','ผิงไฟอุ่นมือ','Aquecer as mãos'],
 '木の実をつまむ':['Snack on nuts','吃点坚果','견과류 먹기','กินถั่วเล่น','Petiscar frutos secos']
})

// The number is part of the displayed total, never a second gain.
for(const n of [1,2,3]){
 const included='（−'+n+'込み）'
 const labels={
  '椅子と朝の食卓':['Breakfast table','晨间餐桌和座椅','아침 식탁과 의자','โต๊ะและเก้าอี้ยามเช้า','Mesa de pequeno-almoço'],
  'タープの下の椅子':['Seat under the tarp','天幕下的座椅','타프 아래 의자','เก้าอี้ใต้ฟลายชีท','Cadeira sob o toldo'],
  '火を囲む椅子':['Fireside seat','篝火旁的座椅','모닥불 옆 의자','เก้าอี้ข้างกองไฟ','Cadeira junto à fogueira'],
  '遠出のあとのひと休み':['After a long walk','远行后小憩','먼 길을 다녀온 뒤','พักหลังเดินไกล','Após uma caminhada longa']
 }
 for(const [reason,[en,zh,ko,th,pt]] of Object.entries(labels)){
  YaeiLocale.rows({[reason+included]:[
   en+' (−'+n+' included)',zh+'（含−'+n+'）',ko+' (−'+n+' 포함)',th+' (รวม −'+n+')',pt+' (inclui −'+n+')'
  ]})
 }
}
