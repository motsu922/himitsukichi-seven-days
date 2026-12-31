// Register individual phrases so a visit, save reload or language change
// can rebuild the same scrapbook without storing translated sentences.
;(()=>{
 const rows={
  '連続作業':['Repeat job','连续作业','연속 작업','ทำงานต่อเนื่อง','Trabalho seguido'],
  '徒歩の消耗':['Walking cost','步行消耗','도보 소모','พลังเดิน','Caminhada'],
  'ひと休みしよう':['Time for a break','稍微休息一下','잠시 쉬자','พักสักหน่อย','Hora de descansar'],
  '小休憩':['Breather','短休','짧은 휴식','พักสั้น ๆ','Pausa'],
  '初投':['First cast','第一竿','첫 투척','ครั้งแรก','Primeiro lance'],
  '朝から夜へ':['Dawn to night','从早到晚','아침부터 밤까지','เช้าจรดค่ำ','Do amanhecer à noite'],
  '空模様':['Weather','天气','날씨','ท้องฟ้า','O tempo'],
  '野営地':['Campsites','营地','야영지','ที่ตั้งแคมป์','Acampamentos'],
  '手仕事':['Made by hand','手作','손수 만든 것','งานฝีมือ','Feito à mão'],
  '歩いたあと':['After the trail','行走之后','걸은 뒤에','หลังเดินทาง','Depois da caminhada'],
  '一皿のために':['For one meal','为了一道菜','한 접시를 위해','เพื่ออาหารหนึ่งจาน','Por um prato'],
  '初めて出会った日をここに残します。':['Your first experience of each moment is saved here.','这里会记录每个瞬间的初次体验。','처음 만난 날을 여기에 남겨요.','บันทึกวันที่สัมผัสแต่ละช่วงเวลาเป็นครั้งแรกไว้ที่นี่','Aqui fica registada a primeira vez que viveu cada momento.'],
  'とっておきの瞬間':['Special moments','珍贵时刻','특별한 순간','ช่วงเวลาพิเศษ','Momentos especiais'],
  '下ごしらえに飲み水1L、火を使う料理は薪も1本。最初のひと口をゆっくり味わう。':['Use 1 L of drinking water for prep and one extra log for a hot meal. Linger over the first bite.','备料用1升饮用水，热菜另需1根柴。慢慢品尝第一口。','준비에 식수 1L, 불을 쓰는 요리는 장작 1개도 필요해요. 첫입을 천천히 음미해요.','ใช้น้ำดื่ม 1 ลิตรเตรียมอาหาร และฟืนอีก 1 ท่อนสำหรับอาหารร้อน ค่อย ๆ ลิ้มรสคำแรก','Gaste 1 L de água potável na preparação e mais uma acha se usar lume. Saboreie a primeira dentada.'],
  '味わう':['Savour','品尝','음미하기','ลิ้มรส','Saborear'],
  '仕込み':['Preparing ingredients','备料','재료 손질','เตรียมวัตถุดิบ','Preparar ingredientes'],
  '仕上げ':['Finishing touches','最后加工','마무리','ตกแต่งจาน','Último toque'],
  '香りを楽しむ':['Taking in the aroma','感受香气','향을 즐기는 중','สัมผัสกลิ่นหอม','A apreciar o aroma'],
  'ひと口を味わう':['Savouring a bite','品味这一口','한입 음미하기','ลิ้มรสคำแรก','A saborear'],
  '水晶 15% ・ アメジスト 4% ・ ルビー 1% ・ 自然石＋1':['Quartz 15% · Amethyst 4% · Ruby 1% · Stone +1','水晶 15%・紫水晶 4%・红宝石 1%・天然石＋1','수정 15% · 자수정 4% · 루비 1% · 자연석 +1','ผลึก 15% · แอเมทิสต์ 4% · ทับทิม 1% · หิน +1','Quartzo 15% · Ametista 4% · Rubi 1% · Pedra +1']
 }
 for(const row of CampScenes){
  const id=row[0],west=KeepsakeWest[id],east=KeepsakeEast[id]
  if(!west||!east||!KeepsakeTh[id])continue
  for(let i=0;i<3;i++)rows[row[i+2]]=[west[i],east[i],east[i+3],KeepsakeTh[id][i],west[i+3]]
 }
 YaeiLocale.rows(rows)
})()
