// Text shared by the field, HUD and guide. Column order follows the selector.
const ZLang=(()=>{
 'use strict'
 const names={ja:'日本語',en:'English',zh:'简体中文',ko:'한국어',th:'ไทย',pt:'Português',es:'Español'}
 const codes=Object.keys(names), key='yaeiwithz.v1.language'
 let stored
 try{stored=localStorage.getItem(key)}catch{}
 const preferred=[stored,...(navigator.languages||[]),navigator.language,'en']
 let code=preferred.map(x=>String(x||'').toLowerCase().split(/[-_]/)[0]).find(c=>codes.includes(c))
 const text={
  mousePlay:'PC操作|PC controls|电脑操作|PC 조작|การควบคุมบนพีซี|Controles no PC|Controles de PC',
  mouseInfo:'マウスで敵の足元を狙い、左クリックで攻撃、右クリックで回避。1〜4で武器を選ぶ。|Aim at their feet. Left click to attack, right click to dodge. Select weapons with 1–4.|鼠标瞄准敌人脚下，左键攻击，右键闪避。按 1–4 选武器。|적의 발밑을 조준하고 왼쪽 클릭으로 공격, 오른쪽 클릭으로 회피. 1~4로 무기 선택.|เล็งที่เท้าศัตรู คลิกซ้ายเพื่อโจมตี คลิกขวาเพื่อหลบ กด 1–4 เพื่อเลือกอาวุธ|Mire nos pés. Clique com o botão esquerdo para atacar e com o direito para esquivar. Use 1–4 para escolher a arma.|Apunta a los pies. Clic izquierdo para atacar y derecho para esquivar. Elige el arma con 1–4.',
  collect:'回収|Loot|拾取|수집|เก็บ|Coletar|Recoger',
  leftMouse:'左|LMB|左键|왼쪽|ซ้าย|Esq.|Izq.',
  rightMouse:'右|RMB|右键|오른쪽|ขวา|Dir.|Der.',
  flashbang:'フラッシュボム|Flashbang|闪光弹|섬광탄|ระเบิดแสง|Granada de luz|Granada cegadora',
  flashShort:'閃光|Flash|闪光|섬광|แสง|Luz|Flash',
  flashInfo:'補給箱から入手。「閃光」を選び、タップか G で半径9mの敵を4秒間止める。青い光が消える前に逃げよう。|Found in crates. Select Flash, then tap or press G to stun enemies within 9 m for 4 s. Run before the blue glow fades.|从补给箱获得。选中闪光弹后点按或按 G，让9米内的敌人停下4秒。趁蓝光消失前撤离。|보급 상자에서 획득. 섬광탄을 선택하고 탭하거나 G를 눌러 반경 9m 안의 적을 4초간 멈춘다. 푸른빛이 사라지기 전에 도망치자.|หาได้ในลังเสบียง เลือกระเบิดแสงแล้วแตะหรือกด G เพื่อหยุดศัตรูในรัศมี 9 ม. นาน 4 วินาที หนีก่อนแสงสีฟ้าจะจางหาย|Encontre nas caixas. Selecione Luz e toque ou aperte G para atordoar inimigos num raio de 9 m por 4 s. Fuja antes que a luz azul se apague.|Búscala en las cajas. Elige Flash y toca el botón o pulsa G para aturdir a los enemigos a 9 m durante 4 s. Huye antes de que se apague la luz azul.',
  grenade:'手榴弾|Grenade|手榴弹|수류탄|ระเบิดมือ|Granada|Granada',
  grenadeShort:'手榴弾|Frag|手雷|수류탄|ระเบิด|Frag|Frag',
  blastInfo:'半径7mの敵を爆破。自分や基地は無傷。毎晩1個まで補充。|Blasts enemies within 7 m. You and your camp are safe. Restocked to one each night.|爆破7米内的敌人，不伤自己和营地。每晚补至1枚。|반경 7m 안의 적을 폭파한다. 자신과 기지는 피해를 입지 않는다. 매일 밤 1개까지 보충된다.|ระเบิดศัตรูในรัศมี 7 ม. ตัวคุณและค่ายไม่เสียหาย เติมให้ครบ 1 ลูกทุกคืน|Atinge inimigos num raio de 7 m sem ferir você nem danificar a base. Reposição até 1 por noite.|Alcanza a los enemigos en un radio de 7 m sin dañarte a ti ni a tu base. Se repone hasta tener una cada noche.',
  grenadeKills:'爆破　{0}体撃破|Blast · Kills ×{0}|爆炸击杀 {0} 个|폭발 · {0}마리 처치|ระเบิด · กำจัด {0} ตัว|Explosão · Abates ×{0}|Explosión · Bajas ×{0}',
  grenadeMiss:'爆破　命中なし|Blast · No hits|爆炸未命中|폭발 · 빗나감|ระเบิด · ไม่โดนศัตรู|Explosão · Errou|Explosión · Sin impactos',
  grenadeHits:'爆破　{0}体に命中|Blast · Hits ×{0}|爆炸命中 {0} 个|폭발 · {0}마리 명중|ระเบิด · โดน {0} ตัว|Explosão · Acertos ×{0}|Explosión · Impactos ×{0}',
  tutorialBomb:'囲まれたら手榴弾|Surrounded? Use a grenade|被包围就用手榴弹|포위되면 수류탄을 쓰자|โดนล้อมให้ใช้ระเบิดมือ|Use a granada no cerco|Usa la granada si te rodean',
  tutorialBombTouch:'手榴弾をタップすると周囲の敵を爆破。長押しでフラッシュと切り替え、もう一度タップで使用。|Tap the grenade to blast nearby enemies. Hold to choose a grenade or flashbang, then tap again to use it.|点手榴弹炸伤周围敌人。长按可切换手榴弹和闪光弹，再点一次使用。|수류탄을 눌러 주변 적을 폭파하자. 길게 눌러 수류탄이나 섬광탄을 고른 뒤 다시 눌러 사용한다.|แตะระเบิดมือเพื่อโจมตีศัตรูรอบตัว แตะค้างเพื่อเลือกระเบิดมือหรือระเบิดแสง แล้วแตะอีกครั้งเพื่อใช้|Toque na granada para atingir inimigos próximos. Segure para escolher entre Frag e Luz. Toque de novo para usar.|Toca la granada para atacar a los enemigos cercanos. Mantén pulsado para elegir Frag o Flash. Toca de nuevo para usarla.',
  tutorialBombPC:'G で周囲の敵を爆破。G 長押しで手榴弾かフラッシュを選び、もう一度 G で使用。|Press G to blast nearby enemies. Hold G to choose a grenade or flashbang. Press G again to use it.|按 G 爆破周围敌人。长按 G 选择手榴弹或闪光弹，再按 G 使用。|G로 주변 적을 폭파하자. G를 길게 눌러 수류탄이나 섬광탄을 고른 뒤 다시 G로 사용한다.|กด G เพื่อระเบิดศัตรูรอบตัว กด G ค้างเพื่อเลือกระเบิดมือหรือระเบิดแสง แล้วกด G อีกครั้งเพื่อใช้|Aperte G para atingir inimigos próximos. Segure G para escolher entre Frag e Luz. Aperte G de novo para usar.|Pulsa G para atacar a los enemigos cercanos. Mantén G para elegir Frag o Flash. Pulsa G de nuevo para usarla.',
  bombSelect:'投てき物を選択|Choose a throwable|选择投掷物|투척물 선택|เลือกชนิดระเบิด|Escolha a granada|Elige una granada',
  flashEffect:'9m・4秒間停止|9 m · Stun 4 s|9米 · 定身4秒|9m · 4초 기절|9 ม. · หยุด 4 วิ|9 m · Atordoa por 4 s|9 m · Aturde 4 s',
  grenadeEffect:'7m・範囲攻撃|7 m · Area damage|7米 · 范围伤害|7m · 범위 공격|7 ม. · โจมตีเป็นวง|7 m · Dano em área|7 m · Daño de área',
  blinded:'{0}体の動きを止めた · 4秒|Stunned ×{0} · 4 s|已致盲 {0} 个 · 4秒|{0}마리 기절 · 4초|หยุด {0} ตัว · 4 วินาที|Atordoados ×{0} · 4 s|Aturdidos ×{0} · 4 s',
  missedFlash:'範囲内に感染者なし|No infected in range|范围内无感染者|범위 안에 감염자 없음|ไม่มีผู้ติดเชื้อในระยะ|Nenhum infectado por perto|No hay infectados cerca',
  oil:'燃料缶|Fuel can|燃油罐|연료통|ถังเชื้อเพลิง|Galão de combustível|Bidón de combustible',
  lanternInfo:'Lキーかランタンボタンで点灯。ボタン下に燃料計。燃料は補給箱や燃料缶から補充。|Press L or tap the lantern. Fuel is shown under the button. Refuel from cans or crates.|按 L 或点提灯按钮开灯。按钮下方显示燃料余量。可从燃油罐和补给箱补充。|L 키나 랜턴 버튼으로 불을 켠다. 버튼 아래에 연료가 표시된다. 연료통과 보급 상자에서 보충할 수 있다.|กด L หรือแตะปุ่มตะเกียงเพื่อเปิดไฟ ดูเชื้อเพลิงใต้ปุ่ม เติมได้จากถังหรือลังเสบียง|Pressione L ou toque na lanterna. O medidor de combustível fica sob o botão. Reabasteça com galões ou caixas.|Pulsa L o toca el farol. El combustible se muestra bajo el botón. Reabastece el farol con bidones o cajas.',
  language:'言語|Language|语言|언어|ภาษา|Idioma|Idioma',
  orientationHint:'縦でも横でも遊べます|Play in portrait or landscape|横屏竖屏都能玩|세로와 가로 모두 지원|เล่นได้ทั้งแนวตั้งและแนวนอน|Jogue na vertical ou horizontal|Juega en vertical u horizontal',
  title:'夜明けの野営地|Camp at Dawn|黎明营地|새벽의 야영지|แคมป์ยามรุ่งสาง|Acampamento ao amanhecer|Campamento al amanecer',
  slogan:'炎を守れ。夜を生き抜け。|Guard the flame. Survive the night.|守住火种，熬过黑夜。|불을 지키고 밤을 견뎌라.|รักษาไฟ ฝ่าคืนอันตราย|Proteja a chama. Resista à noite.|Protege el fuego. Sobrevive.',
  pitch:'森を捜索し、感染者の襲撃に備えろ。|Scavenge the woods. Brace for the infected.|搜寻物资，抵御感染者。|숲에서 보급품을 모아 감염자에 대비하라.|หาเสบียงในป่า เตรียมรับมือผู้ติดเชื้อ|Busque suprimentos na mata. Enfrente os infectados.|Busca suministros en el bosque. Resiste a los infectados.',
  loading:'準備中|Loading|加载中|준비 중|กำลังโหลด|Carregando|Cargando',
  baseGame:'YAEIで基地づくり|Build in YAEI|在 YAEI 建营地|YAEI에서 캠프 짓기|สร้างแคมป์ใน YAEI|Acampe em YAEI|Acampa en YAEI',
  baseHint:'基地とアバターをZで使える|Use your camp & avatar in Z|营地和角色可在 Z 使用|캠프와 캐릭터를 Z에서도|ใช้แคมป์และตัวละครใน Z|Use a base e o avatar em Z|Usa tu base y avatar en Z',
  start:'野営開始|Start run|开始野营|야영 시작|เริ่มภารกิจ|Iniciar|Empezar',
  help:'遊び方|How to play|玩法|게임 방법|วิธีเล่น|Como jogar|Cómo jugar',
  tutorial:'チュートリアル|Tutorial|新手教程|튜토리얼|สอนเล่น|Tutorial|Tutorial',
  tutorialSkip:'スキップ|Skip|跳过|건너뛰기|ข้าม|Pular|Saltar',
  tutorialSafe:'練習中・時間停止|Practice · Clock paused|练习中 · 时间暂停|연습 중 · 시간 정지|ฝึกเล่น · หยุดเวลา|Treino · Tempo parado|Práctica · Tiempo en pausa',
  tutorialMove:'木材へ進もう|Move to the timber|走近木料|목재로 이동하자|เดินไปหาไม้|Vá até a madeira|Acércate a la madera',
  tutorialMoveTouch:'左側を上にドラッグして、木材に近づこう。|Drag up on the left to approach the timber.|在左侧向上滑动，靠近木料。|왼쪽에서 위로 드래그해 목재에 다가가자.|ลากขึ้นทางซ้ายของจอเพื่อเดินไปหาไม้|Arraste para cima no lado esquerdo até chegar à madeira.|Desliza hacia arriba a la izquierda para acercarte a la madera.',
  tutorialMovePC:'W または ↑ で木材に近づこう。|Press W or ↑ to approach the timber.|按 W 或 ↑ 靠近木料。|W 또는 ↑로 목재에 다가가자.|กด W หรือ ↑ เพื่อเดินไปหาไม้|Use W ou ↑ para chegar à madeira.|Pulsa W o ↑ para acercarte a la madera.',
  tutorialGoal:'まずは一晩、生き延びよう|Survive the first night|先熬过第一晚|첫날밤을 버텨 보자|เอาตัวรอดให้พ้นคืนแรก|Sobreviva à primeira noite|Sobrevive a la primera noche',
  tutorialGoalText:'一晩は約3分。朝5時以降に、火のついた焚き火の輪に入れば生還。敵を全滅させる必要はない。|One night lasts about 3 minutes. From 05:00, step inside the lit campfire’s ring to survive. You can leave enemies alive.|一夜约3分钟。清晨5点后，进入燃烧的篝火周围的光圈就能生还，无需消灭所有敌人。|한밤은 약 3분. 오전 5시부터 불이 켜진 모닥불의 원 안에 들어가면 생존 성공. 적을 모두 처치할 필요는 없다.|หนึ่งคืนใช้เวลาราว 3 นาที ตั้งแต่ 05:00 ให้เข้าวงรอบกองไฟที่ยังลุกอยู่ก็รอด ไม่ต้องกำจัดศัตรูทุกตัว|A noite dura uns 3 min. A partir das 05:00, entre no círculo da fogueira acesa para sobreviver. Não precisa eliminar todos.|La noche dura unos 3 min. Desde las 05:00, entra en el círculo de la hoguera encendida para sobrevivir. No hace falta matar a todos.',
  tutorialLoot:'木材を拾おう|Pick up the timber|拾取木料|목재를 줍자|เก็บไม้|Pegue a madeira|Recoge la madera',
  tutorialLootTouch:'「木材を回収」をタップ。レーダーの黄色い点が物資だ。|Tap Take Timber. Yellow dots on the radar mark supplies.|点“拾取木料”。雷达上的黄点代表物资。|‘목재 수집’을 누르자. 레이더의 노란 점은 보급품이다.|แตะเก็บไม้ จุดสีเหลืองบนเรดาร์คือเสบียง|Toque em Coletar · Madeira. Pontos amarelos no radar indicam suprimentos.|Toca Recoger · Madera. Los puntos amarillos del radar indican suministros.',
  tutorialLootPC:'E で木材を回収。レーダーの黄色い点が物資だ。|Press E to take timber. Yellow radar dots mark supplies.|按 E 拾取木料。雷达上的黄点代表物资。|E로 목재를 줍자. 레이더의 노란 점은 보급품이다.|กด E เพื่อเก็บไม้ จุดสีเหลืองบนเรดาร์คือเสบียง|Aperte E para pegar madeira. Pontos amarelos no radar indicam suprimentos.|Pulsa E para recoger madera. Los puntos amarillos del radar indican suministros.',
  tutorialFire:'焚き火に木材を足そう|Feed the campfire|给篝火添柴|모닥불에 장작을 넣자|เติมไม้ในกองไฟ|Alimente a fogueira|Aviva la hoguera',
  tutorialFireTouch:'「焚き火に木材を追加」をタップ。火のそばではスタミナ回復が2倍。火が消えるとほぼ真っ暗！|Tap Add timber. Stamina recovers twice as fast near the fire. If it goes out, you can barely see!|点“添加木料”。火旁耐力恢复速度翻倍。火一灭，四周几乎一片漆黑！|‘장작 추가’를 누르자. 불 옆에선 기력이 2배 빨리 회복된다. 불이 꺼지면 앞이 거의 안 보인다!|แตะเติมไม้ ใกล้ไฟจะฟื้นพละกำลังเร็วขึ้น 2 เท่า ถ้าไฟดับจะมืดจนแทบมองไม่เห็น!|Toque em Pôr madeira. O fôlego volta 2× mais rápido perto do fogo. Se apagar, você mal vai enxergar!|Toca Añadir madera. Junto al fuego recuperas energía el doble de rápido. ¡Si se apaga, apenas verás!',
  tutorialFirePC:'E で木材を追加。火のそばではスタミナ回復が2倍。火が消えるとほぼ真っ暗！|Press E to add timber. Stamina recovers twice as fast near the fire. If it goes out, you can barely see!|按 E 添加木料。火旁耐力恢复速度翻倍。火一灭，四周几乎一片漆黑！|E로 장작을 넣자. 불 옆에선 기력이 2배 빨리 회복된다. 불이 꺼지면 앞이 거의 안 보인다!|กด E เพื่อเติมไม้ ใกล้ไฟจะฟื้นพละกำลังเร็วขึ้น 2 เท่า ถ้าไฟดับจะมืดจนแทบมองไม่เห็น!|Aperte E para pôr madeira. O fôlego volta 2× mais rápido perto do fogo. Se apagar, você mal vai enxergar!|Pulsa E para añadir madera. Junto al fuego recuperas energía el doble de rápido. ¡Si se apaga, apenas verás!',
  tutorialTrap:'罠を設置しよう|Set a trap|布置陷阱|덫을 설치하자|วางกับดัก|Arme uma armadilha|Coloca una trampa',
  tutorialTrapTouch:'ゲージが満ちるまで「罠」を長押し。作業中は無防備だ。|Hold Trap until the bar fills. You’re exposed while working.|长按“陷阱”直到进度条满。布置时无法防御。|게이지가 찰 때까지 ‘덫’을 누르자. 작업 중엔 무방비다.|กดกับดักค้างจนแถบเต็ม ระหว่างวางจะป้องกันตัวไม่ได้|Segure Armar até a barra encher. Você fica vulnerável enquanto trabalha.|Mantén pulsado Trampas hasta llenar la barra. Quedas vulnerable mientras trabajas.',
  tutorialTrapPC:'ゲージが満ちるまで B を長押し。作業中は無防備だ。|Hold B until the bar fills. You’re exposed while working.|长按 B 直到进度条满。布置时无法防御。|게이지가 찰 때까지 B를 누르자. 작업 중엔 무방비다.|กด B ค้างจนแถบเต็ม ระหว่างวางจะป้องกันตัวไม่ได้|Segure B até a barra encher. Você fica vulnerável enquanto trabalha.|Mantén B hasta llenar la barra. Quedas vulnerable mientras trabajas.',
  tutorialDark:'ランタンをつけよう|Light the lantern|点亮提灯|랜턴을 켜자|เปิดตะเกียง|Acenda a lanterna|Enciende el farol',
  tutorialDarkTouch:'ランタンをタップして点灯。赤い缶で燃料を補充できる。|Tap the lantern to turn it on. Red cans refill it.|点提灯开灯。红色油罐可补充燃料。|랜턴을 눌러 켜자. 빨간 통으로 연료를 채울 수 있다.|แตะตะเกียงเพื่อเปิดไฟ ถังสีแดงใช้เติมเชื้อเพลิง|Toque na lanterna para acendê-la. Galões vermelhos repõem o combustível.|Toca el farol para encenderlo. Los bidones rojos te dan combustible.',
  tutorialDarkPC:'L で点灯。赤い缶で燃料を補充できる。|Press L to light the lantern. Red cans refill it.|按 L 开灯。红色油罐可补充燃料。|L로 켜자. 빨간 통으로 연료를 채울 수 있다.|กด L เพื่อเปิดไฟ ถังสีแดงใช้เติมเชื้อเพลิง|Aperte L para acender a lanterna. Galões vermelhos repõem o combustível.|Pulsa L para encender el farol. Los bidones rojos te dan combustible.',
  tutorialAttack:'斧で攻撃しよう|Swing your axe|挥斧攻击|도끼로 공격하자|โจมตีด้วยขวาน|Ataque com o machado|Ataca con el hacha',
  tutorialAttackTouch:'「攻撃」をタップして斧を振ろう。長押しで連続攻撃。|Tap Attack to swing once. Hold to keep swinging.|点“攻击”挥斧一次。长按可连续攻击。|‘공격’을 눌러 한 번 휘두르자. 길게 누르면 연속 공격한다.|แตะโจมตีเพื่อฟันหนึ่งครั้ง กดค้างเพื่อฟันต่อเนื่อง|Toque em Atacar para dar um golpe. Segure para repetir.|Toca Atacar para dar un golpe. Mantén pulsado para repetir.',
  tutorialAttackPC:'J で斧をひと振り。長押しで連続攻撃。|Press J to swing once. Hold to keep swinging.|按 J 挥斧一次。长按可连续攻击。|J로 한 번 휘두르자. 길게 누르면 연속 공격한다.|กด J เพื่อฟันหนึ่งครั้ง กดค้างเพื่อฟันต่อเนื่อง|Aperte J para dar um golpe. Segure para repetir.|Pulsa J para dar un golpe. Mantén pulsado para repetir.',
  tutorialFight:'噛まれる前に回避|Dodge before they bite|咬到之前先闪避|물리기 전에 회피하자|หลบก่อนโดนกัด|Desvie da mordida|Esquiva la mordida',
  tutorialFightTouch:'赤い円が満ちる前に「回避」をタップ。噛まれたら即死。|Tap Dodge before the red ring fills. One bite kills.|红圈满之前点“闪避”。被咬一口就会死。|빨간 원이 차기 전에 ‘회피’를 누르자. 한 번 물리면 즉사한다.|แตะหลบก่อนวงแดงจะเต็ม โดนกัดครั้งเดียวก็ตาย|Toque em Esquiva antes que o círculo vermelho encha. Uma mordida mata.|Toca Esquiva antes de que se llene el círculo rojo. Una mordida mata.',
  tutorialFightPC:'赤い円が満ちる前に Space で回避。噛まれたら即死。|Press Space before the red ring fills. One bite kills.|红圈满之前按空格闪避。被咬一口就会死。|빨간 원이 차기 전에 Space로 회피하자. 한 번 물리면 즉사한다.|กด Space เพื่อหลบก่อนวงแดงจะเต็ม โดนกัดครั้งเดียวก็ตาย|Aperte Espaço antes que o círculo vermelho encha. Uma mordida mata.|Pulsa Espacio antes de que se llene el círculo rojo. Una mordida mata.',
  trainingBlastTouch:'「手榴弾」を1回タップして周囲の敵をまとめて爆破しよう。|Tap Frag once to blast nearby enemies.|点一下“手雷”，炸伤周围的敌人。|‘수류탄’을 한 번 눌러 주변 적을 폭파하자.|แตะระเบิดหนึ่งครั้งเพื่อโจมตีศัตรูรอบตัว|Toque uma vez em Frag para atingir os inimigos ao redor.|Toca Frag una vez para atacar a los enemigos cercanos.',
  trainingBlastPC:'G を1回押して周囲の敵をまとめて爆破しよう。|Press G once to blast nearby enemies.|按一次 G，炸伤周围的敌人。|G를 한 번 눌러 주변 적을 폭파하자.|กด G หนึ่งครั้งเพื่อโจมตีศัตรูรอบตัว|Aperte G uma vez para atingir os inimigos ao redor.|Pulsa G una vez para atacar a los enemigos cercanos.',
  tutorialDone:'練習クリア|Practice complete|练习完成|연습 완료|ฝึกสำเร็จ|Treino concluído|Práctica completada',
  tutorialReturn:'練習の結果は持ち込まず、中断したところから再開。|Resume where you left off. Practice won’t affect your run.|从暂停处继续。练习不会影响本局。|중단한 지점부터 이어진다. 연습 결과는 반영되지 않는다.|เล่นต่อจากจุดที่หยุดไว้ การฝึกไม่มีผลต่อเกมจริง|Volte de onde parou. O treino não afeta sua partida.|Continúa donde lo dejaste. La práctica no afecta a tu partida.',
  tutorialStart:'本番へ|Start the night|开始挑战|실전 시작|เริ่มคืนแรก|Começar a noite|Empezar la noche',
  site:'奥山キャンプ場|Blackpine Camp|黑松营地|검은솔 야영지|ค่ายแบล็กไพน์|Acampamento Pinheiro Negro|Campamento Pino Negro',
  inherited:'{0}の基地|Base · {0}|{0}的营地|{0}의 기지|ฐานของ {0}|Base de {0}|Base de {0}',
  map:'感染者の迫る野営地|Camp under siege|遭袭的营地|습격당한 야영지|ค่ายที่ถูกล้อม|Acampamento cercado|Campamento bajo asedio',
  mute:'消音|Mute|静音|음소거|ปิดเสียง|Silenciar|Silenciar',
  unmute:'音を出す|Unmute|开启声音|소리 켜기|เปิดเสียง|Ativar som|Activar sonido',
  screen:'全画面|Full screen|全屏|전체 화면|เต็มจอ|Tela cheia|Pantalla completa',
  exitScreen:'全画面を終了|Exit full screen|退出全屏|전체 화면 종료|ออกจากเต็มจอ|Sair da tela cheia|Salir de pantalla completa',
  hideBars:'ツールバーを非表示|Hide browser bars|隐藏工具栏|도구 막대 가리기|ซ่อนแถบเครื่องมือ|Ocultar barras do navegador|Ocultar barras del navegador',
  safariBars:'Safariのアドレス欄にあるページメニューを開き、［…］→［ツールバーを非表示］を選びます。画面の下端をタップすると元に戻ります。|In Safari, open the page menu in the address bar, then choose … → Hide Toolbar. Tap the bottom edge to bring it back.|在 Safari 地址栏打开页面菜单，选择「…」→「隐藏工具栏」。轻点屏幕底部即可恢复。|Safari 주소창의 페이지 메뉴에서 … → 도구 막대 가리기를 선택하세요. 화면 하단을 탭하면 다시 나타납니다.|ใน Safari เปิดเมนูหน้าที่แถบที่อยู่ เลือก … → ซ่อนแถบเครื่องมือ แตะขอบล่างเพื่อแสดงอีกครั้ง|No Safari, abra o menu da página na barra de endereço e toque em … → Ocultar Barra de Ferramentas. Toque na borda inferior para voltar.|En Safari, abre el menú de página en la barra de direcciones y elige … → Ocultar barra de herramientas. Toca el borde inferior para volver.',
  webApp:'毎回隠すには、Safariの［共有］→［ホーム画面に追加］で［Webアプリとして開く］をオンにして追加します。|For future sessions, use Safari → Share → Add to Home Screen and enable Open as Web App.|如需每次隐藏，请在 Safari 中选择「分享」→「添加到主屏幕」，开启「作为网页 App 打开」。|항상 숨기려면 Safari의 공유 → 홈 화면에 추가에서 웹 앱으로 열기를 켜세요.|หากต้องการซ่อนทุกครั้ง ใน Safari เลือกแชร์ → เพิ่มไปยังหน้าจอโฮม แล้วเปิดใช้การเปิดเป็นเว็บแอป|Para iniciar sem barras, use Compartilhar → Adicionar à Tela de Início no Safari e ative Abrir como App da Web.|Para jugar sin barras, usa Compartir → Añadir a pantalla de inicio en Safari y activa Abrir como app web.',
  unavailable:'このブラウザでは全画面に切り替えられません。ブラウザのメニューで全画面表示を選ぶか、対応ブラウザで開いてください。|Full screen is unavailable here. Use the browser’s full screen option or open the game in a supported browser.|无法切换全屏。请使用浏览器菜单中的全屏选项或换用支持的浏览器。|전체 화면으로 전환할 수 없습니다. 브라우저 메뉴에서 전체 화면을 선택하거나 지원되는 브라우저를 사용하세요.|ไม่สามารถเปิดเต็มจอได้ ใช้เมนูเต็มจอของเบราว์เซอร์หรือเปิดเกมในเบราว์เซอร์ที่รองรับ|Tela cheia indisponível. Use o menu do navegador ou abra o jogo em outro navegador compatível.|Pantalla completa no disponible. Usa el menú del navegador o abre el juego en otro navegador compatible.',
  holdLabel:'長押し|HOLD|长按|길게|กดค้าง|Segure|Mantén',
  holdHint:'満タンまで長押し|Hold until full|长按至满|찰 때까지 누르기|กดค้างจนเต็ม|Segure até encher|Mantén hasta llenar',
  holdGuide:'画面のボタンか対応キーを長押し。ゲージが満ちると自動で完了し、途中で離すとキャンセル。調理 F 2秒、罠 B 3.2秒、手当 Q 1.2秒。|Hold the button or key until the bar fills. The action finishes automatically. Release early to cancel. Cook F 2 s, trap B 3.2 s, heal Q 1.2 s.|按住屏幕按钮或对应按键，进度条满后自动完成，提前松开则取消。烹饪 F 2 秒、陷阱 B 3.2 秒、包扎 Q 1.2 秒。|화면 버튼이나 해당 키를 길게 누르세요. 게이지가 차면 자동으로 완료되고 도중에 떼면 취소됩니다. 요리 F 2초, 덫 B 3.2초, 치료 Q 1.2초.|กดปุ่มบนจอหรือคีย์ค้างไว้จนแถบเต็มจึงจะเสร็จอัตโนมัติ ปล่อยก่อนเพื่อยกเลิก ปรุง F 2 วิ กับดัก B 3.2 วิ รักษา Q 1.2 วิ|Segure o botão ou a tecla até a barra encher. A ação termina sozinha. Solte antes para cancelar. Cozinhar F 2 s, armar B 3,2 s, curar Q 1,2 s.|Mantén pulsado el botón o la tecla. Al llenarse la barra, la acción se completa sola. Suelta antes para cancelar. Cocinar F 2 s, trampa B 3,2 s, curar Q 1,2 s.',
  pause:'一時停止|Pause|暂停|일시정지|หยุดชั่วคราว|Pausar|Pausa',
  hudSize:'表示サイズ|HUD size|界面大小|화면 표시 크기|ขนาดหน้าจอเกม|Tamanho da interface|Tamaño de interfaz',
  infoSize:'情報・マップ|Stats & map|状态与地图|상태 및 지도|สถานะและแผนที่|Dados e mapa|Datos y mapa',
  controlSize:'操作ボタン|Controls|操作按钮|조작 버튼|ปุ่มควบคุม|Controles|Controles',
  sizeAuto:'自動に戻す|Reset to auto|恢复自动|자동으로 복원|กลับเป็นอัตโนมัติ|Voltar ao auto|Restablecer',
  sizeDone:'完了|Done|完成|완료|เสร็จสิ้น|Pronto|Listo',
  resume:'再開|Resume|继续|계속|เล่นต่อ|Continuar|Continuar',
  back:'戻る|Back|返回|뒤로|กลับ|Voltar|Volver',
  close:'閉じる|Close|关闭|닫기|ปิด|Fechar|Cerrar',
  home:'タイトルへ|Main menu|主菜单|메인 메뉴|เมนูหลัก|Menu|Menú',
  retry:'再挑戦|Try again|再来一次|재도전|ลองอีกครั้ง|Tentar de novo|Reintentar',
  move:'移動|Move|移动|이동|เดิน|Mover|Mover',
  run:'走る|Sprint|冲刺|달리기|วิ่ง|Correr|Correr',
  vaccine:'ワクチン|Vaccine|疫苗|백신|วัคซีน|Vacina|Vacuna',
  radar:'感染者レーダー|Infected tracker|感染者雷达|감염자 레이더|เรดาร์ผู้ติดเชื้อ|Radar de infectados|Radar de infectados',
  hp:'体力|Health|生命值|체력|พลังชีวิต|Vida|Salud',
  stamina:'スタミナ|Stamina|耐力|기력|พละกำลัง|Fôlego|Energía',
  hunger:'満腹度|Satiety|饱腹度|포만감|ความอิ่ม|Saciedade|Saciedad',
  efficiency:'効率|Efficiency|效率|효율|ประสิทธิภาพ|Eficiência|Eficiencia',
  guideSatiety:'腹ごしらえでスタミナ長持ち|Eat to make stamina last|吃饱更耐久|배부를수록 오래 버틴다|กินอิ่มแล้วมีแรงได้นานขึ้น|Coma para ter mais fôlego|Come para que te dure más la energía',
  tutorialEnergyTouch:'火のそばで「調理」を長押し。空腹だとスタミナの消費が増え、回復も遅い。|Hold Cook by the fire. Hunger drains stamina faster and slows recovery.|在火旁长按“烹饪”。越饿，耐力消耗越快，恢复越慢。|불 옆에서 ‘요리’를 길게 누르자. 배고프면 기력이 빨리 닳고 회복도 느리다.|กดปรุงค้างไว้ข้างกองไฟ เมื่อหิวจะเสียพละกำลังเร็วและฟื้นช้า|Segure Cozinhar junto ao fogo. Com fome, o fôlego acaba mais rápido e volta devagar.|Mantén pulsado Cocinar junto al fuego. Con hambre gastas más energía y la recuperas más despacio.',
  tutorialEnergyPC:'火のそばで F を長押しして調理。空腹だとスタミナの消費が増え、回復も遅い。|Hold F to cook by the fire. Hunger drains stamina faster and slows recovery.|在火旁长按 F 烹饪。越饿，耐力消耗越快，恢复越慢。|불 옆에서 F를 길게 눌러 요리하자. 배고프면 기력이 빨리 닳고 회복도 느리다.|กด F ค้างไว้เพื่อปรุงข้างกองไฟ เมื่อหิวจะเสียพละกำลังเร็วและฟื้นช้า|Segure F para cozinhar junto ao fogo. Com fome, o fôlego acaba mais rápido e volta devagar.|Mantén F para cocinar junto al fuego. Con hambre gastas más energía y la recuperas más despacio.',
  satietyInfo:'頭上の稲妻はスタミナ。回避2回分以上は緑、1回分は黄、足りないと赤。満腹度50が標準で、効率は空腹時の0.5倍から満腹時の1.5倍まで変化。|The bolt overhead shows stamina. Green covers two or more dodges, yellow one, red none. Efficiency scales from 0.5× to 1.5× with satiety, reaching 1× at 50.|头顶闪电条显示耐力。绿色够闪避至少两次，黄色够一次，红色则不足一次。饱腹度50时效率为1倍，从空腹的0.5倍逐渐升到吃饱的1.5倍。|머리 위 번개는 기력이다. 초록은 회피 2회 이상, 노랑은 1회, 빨강은 기력 부족이다. 포만감 50이 기준이며 효율은 공복 시 0.5배에서 배부를 때 1.5배까지 변한다.|แถบสายฟ้าเหนือหัวแสดงพละกำลัง สีเขียวหลบได้อย่างน้อย 2 ครั้ง สีเหลือง 1 ครั้ง สีแดงแรงไม่พอ ประสิทธิภาพอยู่ที่ 1 เท่าเมื่อความอิ่ม 50 และเพิ่มจาก 0.5 เท่าเมื่อหิวเป็น 1.5 เท่าเมื่ออิ่ม|O raio sobre a cabeça mostra o fôlego. Verde permite duas ou mais esquivas, amarelo uma e vermelho nenhuma. A eficiência varia de 0,5× a 1,5× com a saciedade e vale 1× aos 50.|El rayo sobre tu cabeza indica la energía. En verde puedes esquivar dos veces o más, en amarillo una y en rojo ninguna. La eficiencia va de 0,5× a 1,5× según la saciedad y es de 1× al llegar a 50.',
  log:'木材|Timber|木料|목재|ไม้|Madeira|Madera',
  food:'レーション|Rations|口粮|식량|เสบียง|Rações|Raciones',
  kit:'包帯|Bandage|绷带|붕대|ผ้าพันแผล|Gaze|Venda',
  ammo:'弾薬|Ammo|弹药|탄약|กระสุน|Munição|Munición',
  kills:'撃破|Kills|击杀|처치|กำจัด|Abates|Bajas',
  heal:'手当|Heal|包扎|치료|รักษา|Curar|Curar',
  bleeding:'出血中|Bleeding|流血中|출혈 중|เลือดไหล|Sangrando|Sangrando',
  bandaged:'止血した|Bleeding stopped|已止血|지혈 완료|ห้ามเลือดแล้ว|Sangramento estancado|Sangrado detenido',
  tracking:'敵が血痕を追跡中|Infected on your trail|感染者正追踪血迹|감염자가 핏자국 추적 중|ผู้ติดเชื้อตามรอยเลือด|Infectados no seu rastro|Infectados tras tu rastro',
  trap:'罠|Trap|陷阱|덫|กับดัก|Armar|Trampas',
  cook:'調理|Cook|烹饪|요리|ปรุง|Cozinhar|Cocinar',
  swap:'武器切替|Switch weapon|切换武器|무기 교체|สลับอาวุธ|Trocar arma|Cambiar arma',
  dodge:'回避|Dodge|闪避|회피|หลบ|Esquiva|Esquiva',
  attack:'攻撃|Attack|攻击|공격|โจมตี|Atacar|Atacar',
  axe:'斧|Axe|斧|도끼|ขวาน|Machado|Hacha',
  fire:'焚き火に木材を追加|Add timber|添加木料|장작 추가|เติมไม้|Pôr madeira|Añadir madera',
  light:'着火|Light fire|点火|불 피우기|จุดไฟ|Acender fogo|Encender fuego',
  take:'{0}を回収|Take {0}|拾取{0}|{0} 수집|เก็บ{0}|Coletar · {0}|Recoger · {0}',
  cache:'補給箱を開ける|Open supply crate|打开补给箱|보급 상자 열기|เปิดกล่องเสบียง|Abrir caixa|Abrir caja',
  craft:'杭の罠を設置|Set a spike trap|布置尖刺陷阱|말뚝 덫 설치|วางกับดักหลาว|Armar estacas|Colocar estacas',
  craftRisk:'作業中は無防備|You’re exposed while working|操作中无法防御|작업 중 무방비|ป้องกันตัวไม่ได้ขณะทำงาน|Você fica vulnerável|Quedas vulnerable',
  busy:'今の行動を終えてから|Finish your action first|请先完成当前动作|현재 동작부터 마치세요|ทำสิ่งที่ทำอยู่ให้เสร็จก่อน|Termine a ação primeiro|Termina tu acción primero',
  stake:'杭の罠|Spike trap|尖刺陷阱|말뚝 덫|กับดักหลาว|Estacas|Estacas',
  seconds:'{0} 秒|{0} s|{0} 秒|{0}초|{0} วิ|{0} s|{0} s',
  dawn:'夜明け|Dawn|黎明|새벽|รุ่งสาง|Aurora|Alba',
  nightClear:'一晩、生き延びた！|Night survived!|成功熬过一夜！|하룻밤 생존 성공!|รอดมาได้หนึ่งคืน!|Sobreviveu à noite!|¡Sobreviviste a la noche!',
  out:'鎮火|Out|熄灭|꺼짐|ดับ|Apagada|Apagada',
  relight:'拠点に戻って着火|Relight the fire|返回点火|불을 다시 피워라|กลับไปจุดไฟ|Reacenda o fogo|Reaviva el fuego',
  needFuel:'着火用の木材を探せ|Find timber for the fire|寻找木料生火|불을 피울 목재를 찾아라|หาไม้ก่อไฟ|Busque madeira para o fogo|Busca madera para el fuego',
  return:'焚き火に戻れ|Return to fire|回到篝火旁|모닥불로 복귀|กลับกองไฟ|Volte ao fogo|Vuelve al fuego',
  refuel:'焚き火が消える！|Fire dying out!|篝火快灭了！|모닥불이 꺼져 간다!|กองไฟใกล้ดับ!|Fogo apagando!|¡Se apaga el fuego!',
  hungry:'拠点で調理せよ|Cook at camp|回营烹饪|야영지에서 요리|ปรุงที่ค่าย|Cozinhe na base|Cocina en la base',
  goal:'05:00 焚き火に集合|05:00 · Campfire|05:00 回到篝火旁|05:00 모닥불로|05:00 ที่กองไฟ|05:00 · Fogueira|05:00 · Hoguera',
  warning:'噛まれたら終わりだ。まずは物資を確保しろ。|One bite kills. Gather supplies.|一旦被咬就会丧命。先收集物资。|한 번 물리면 끝이다. 보급품을 모아라.|ถูกกัดครั้งเดียวถึงตาย รีบรวบรวมเสบียง|Uma mordida mata. Colete suprimentos.|Una mordida es letal. Busca suministros.',
  wins:'生還|Rescues|获救|생환|รอดชีวิต|Resgates|Rescates',
  win:'生還|Rescued|成功获救|생환 성공|รอดชีวิต|Resgate|A salvo',
  best:'最多撃破|Best kills|最高击杀|최다 처치|กำจัดสูงสุด|Recorde|Récord',
  lost:'力尽きた|You fell|体力耗尽|쓰러졌다|หมดแรง|Você caiu|Has caído',
  bitten:'感染者に噛まれた|You were bitten|被感染者咬伤|감염자에게 물렸다|คุณถูกกัด|Você foi mordido|Te han mordido',
  cliff:'崖から転落した|You fell off a cliff|坠落悬崖|절벽에서 추락했다|คุณตกหน้าผา|Você caiu do penhasco|Caíste por un precipicio',
  tipGrenade:'近くに敵が{0}体。囲まれたら手榴弾で突破口を開こう。|{0} enemies closed in. Use a grenade to blast a way out.|附近有{0}个敌人。被包围时，用手榴弹炸开一条出路。|적 {0}명이 몰려왔다. 포위되면 수류탄으로 길을 열자.|ศัตรูเข้ามาใกล้ {0} ตัว ถ้าโดนล้อมให้ใช้ระเบิดมือเปิดทางหนี|Havia {0} inimigos por perto. Use uma granada para romper o cerco.|Había {0} enemigos cerca. Usa una granada para abrirte paso.',
  tipFlash:'近くに敵が{0}体。フラッシュボムで動きを止めて逃げよう。|{0} enemies closed in. Stun them with a flashbang and slip away.|附近有{0}个敌人。用闪光弹定住他们，趁机脱身。|적 {0}명이 몰려왔다. 섬광탄으로 발을 묶고 빠져나가자.|ศัตรูเข้ามาใกล้ {0} ตัว ใช้ระเบิดแสงหยุดศัตรูแล้วหนี|Havia {0} inimigos por perto. Use uma granada de luz para atordoá-los e fugir.|Había {0} enemigos cerca. Atúrdelos con una granada cegadora y escapa.',
  tipMeal:'最後の満腹度は{0}。焚き火でこまめに食事をとって、スタミナを長持ちさせよう。|Satiety fell to {0}. Eat regularly by the fire to make stamina last.|饱腹度降到了{0}。常去篝火旁吃点东西，耐力会更持久。|포만감이 {0}까지 떨어졌다. 모닥불 옆에서 자주 먹어 기력을 아끼자.|ความอิ่มเหลือ {0} แวะกินอาหารข้างกองไฟบ่อย ๆ จะได้มีแรงนานขึ้น|A saciedade caiu para {0}. Coma com frequência na fogueira para poupar fôlego.|Tu saciedad bajó a {0}. Come a menudo junto al fuego para ahorrar energía.',
  tipTrap:'木材が残り、今夜は罠を使わなかった。早めに罠を仕掛けて敵を誘い込もう。|You had timber but no traps. Set one early and lure enemies onto it.|还有木料，今晚却没用陷阱。提前设好陷阱，把敌人引过去。|목재가 남았지만 덫을 쓰지 않았다. 미리 덫을 놓고 적을 유인하자.|มีไม้เหลือแต่ไม่ได้ใช้กับดัก วางกับดักไว้แต่เนิ่น ๆ แล้วล่อศัตรูเข้ามา|Sobrou madeira e você não usou armadilhas. Arme uma cedo e atraia os inimigos.|Te sobró madera y no usaste trampas. Coloca una pronto y atrae a los enemigos.',
  tipDodge:'噛まれる直前、スタミナ不足で回避できなかった。走り続けず、回避の余力を残そう。|You lacked stamina when you tried to dodge. Sprint in short bursts to save some.|被咬前，耐力不够闪避。别一直冲刺，留点耐力闪避。|기력이 모자라 회피에 실패했다. 짧게 달려 회피할 기력을 남겨 두자.|พละกำลังไม่พอจึงหลบไม่สำเร็จ วิ่งเป็นช่วงสั้น ๆ เพื่อเก็บแรงไว้หลบ|Faltou fôlego na hora da esquiva. Corra só em trechos curtos para poupar fôlego.|Intentaste esquivar sin energía suficiente. Corre a intervalos para poder esquivar.',
  tipRest:'最後は回避するスタミナが足りなかった。焚き火のそばなら回復速度が2倍になる。|You lacked stamina for a dodge. Rest by the fire to recover twice as fast.|最后的耐力不够闪避。在篝火旁休息，耐力恢复速度翻倍。|회피할 기력이 부족했다. 모닥불 옆에서 쉬면 기력이 두 배 빨리 회복된다.|พละกำลังไม่พอหลบ พักข้างกองไฟเพื่อฟื้นแรงเร็วขึ้น 2 เท่า|Faltou fôlego para desviar. Junto à fogueira, ele volta duas vezes mais rápido.|Te faltó energía para esquivar. Junto al fuego la recuperas el doble de rápido.',
  tipWork:'作業中に噛まれた。敵が迫ったら長押しをやめて距離を取ろう。|You were bitten while working. Release the button and back away when enemies approach.|操作时被咬了。敌人一靠近就松开按键，拉开距离。|작업 중에 물렸다. 적이 다가오면 누르던 버튼을 놓고 거리를 벌리자.|คุณถูกกัดขณะทำงาน เมื่อศัตรูเข้ามาใกล้ให้ปล่อยปุ่มแล้วถอยห่าง|Você foi mordido em plena tarefa. Solte o botão e recue se o inimigo se aproximar.|Te mordieron mientras trabajabas. Suelta el botón y aléjate si se acercan.',
  tipTrip:'走っている途中でつまずいた。木の根や折れ枝が赤く縁取られたら、歩いて渡ろう。|You tripped while sprinting. Walk over roots and branches outlined in red.|冲刺时绊倒了。遇到红色描边的树根和断枝，放慢脚步走过去。|달리다가 넘어졌다. 빨간 테두리의 나무뿌리와 부러진 가지는 걸어서 넘자.|คุณสะดุดตอนวิ่ง เมื่อเจอรากไม้หรือกิ่งไม้ขอบแดงให้เดินข้าม|Você tropeçou ao correr. Passe andando por raízes e galhos com contorno vermelho.|Tropezaste al correr. Pasa caminando sobre raíces y ramas marcadas en rojo.',
  tipFall:'落差が大きいほどダメージも大きい。崖の赤い縁を避けて緩やかな斜面を探そう。|Longer falls hurt more. Avoid red cliff edges and look for a gentler slope.|落差越大，受伤越重。避开标红的悬崖边缘，找缓坡下去。|높은 곳에서 떨어질수록 더 다친다. 빨간 절벽 가장자리를 피해 완만한 비탈을 찾자.|ยิ่งตกจากที่สูงยิ่งเจ็บ เลี่ยงขอบผาสีแดงแล้วหาทางลาดลง|Quanto maior a queda, maior o dano. Evite bordas vermelhas e procure uma descida suave.|A mayor caída, más daño. Evita los bordes rojos y busca una pendiente suave.',
  tipBite:'敵の赤い円が満ちると噛まれる。直前に回避すれば次の一撃は威力2倍。|Enemies bite when the red ring fills. Dodge just before it fills to double your next hit.|红圈蓄满时敌人就会咬你。在蓄满前一刻闪避，下次攻击伤害翻倍。|빨간 원이 차면 적이 문다. 차기 직전에 회피하면 다음 공격의 위력이 두 배가 된다.|ศัตรูจะกัดเมื่อวงแดงเต็ม หลบก่อนวงเต็มพอดีเพื่อโจมตีครั้งถัดไปแรงขึ้น 2 เท่า|Quando o círculo vermelho enche, vem a mordida. Desvie no fim para dobrar o próximo golpe.|El círculo rojo avisa de la mordida. Esquiva justo a tiempo para hacer el doble de daño.',
  survived:'生存時間|Time survived|生存时间|생존 시간|เวลารอดชีวิต|Sobrevivência|Supervivencia',
  supplies:'回収|Loot|收集|수집|เก็บของ|Coletas|Botín',
  traps:'罠|Traps|陷阱|덫|กับดัก|Armadilhas|Trampas',
  meals:'調理|Meals|烹饪|요리|มื้ออาหาร|Refeições|Comidas',
  paused:'一時停止中|Paused|已暂停|일시정지|พักเกม|Em pausa|En pausa',
  guide:'夜を生き抜くには|Survival guide|生存指南|생존 가이드|คู่มือเอาตัวรอด|Guia de sobrevivência|Guía de supervivencia',
  noGL:'3Dを起動できません。WebGL対応のブラウザで開いてください。|3D failed to load. Open in a WebGL browser.|3D 启动失败。请使用支持 WebGL 的浏览器。|3D 실행 실패. WebGL 지원 브라우저에서 여세요.|เปิดภาพ 3 มิติไม่ได้ โปรดใช้เบราว์เซอร์ที่รองรับ WebGL|O 3D falhou. Use um navegador com WebGL.|Error al iniciar 3D. Usa un navegador con WebGL.',
  objective:'朝5時、火のついた焚き火に戻れ。|Return to the lit campfire at 05:00.|清晨5点回到燃烧的篝火旁。|오전 5시에 불이 켜진 모닥불로 돌아가라.|กลับไปยังกองไฟที่ยังลุกอยู่ตอน 05:00|Às 05:00, volte à fogueira acesa.|Vuelve a la hoguera encendida a las 05:00.',
  guideRescue:'まずは一晩、生き延びよう。|Survive the first night.|先熬过第一晚。|첫날밤을 버텨 보자.|เอาตัวรอดให้พ้นคืนแรก|Sobreviva à primeira noite.|Sobrevive a la primera noche.',
  guideTime:'一晩は約3分。夜ごとに敵は強くなる。物資、残った罠、壁の損傷は翌日に持ち越す。|Each night lasts about 3 min. Enemies grow stronger. Supplies, traps and wall damage carry over.|每晚约3分钟，敌人逐日变强。物资、剩余陷阱和墙体损伤会保留。|밤은 약 3분. 적은 매일 강해진다. 물자, 남은 덫, 벽 손상은 유지된다.|คืนละราว 3 นาที ศัตรูเก่งขึ้นทุกวัน เสบียง กับดัก และความเสียหายของกำแพงจะคงอยู่|Cada noite dura cerca de 3 min. Os inimigos ficam mais fortes. Itens, armadilhas e danos nos muros persistem.|Cada noche dura unos 3 min. El enemigo se fortalece. Los objetos, trampas y daños en los muros se conservan.',
  guideRoll:'間一髪で回避すると次の一撃が2倍|Last-second dodge doubles damage|极限闪避，下次伤害翻倍|막판 회피 시 다음 공격 2배|หลบฉิวเฉียด โจมตีครั้งต่อไปแรงสองเท่า|Esquiva perfeita dobra o dano|Esquiva perfecta, daño doble',
  rollPC:'WASDか矢印で移動。Shiftで走り、赤い円が満ちる直前にSpace。|WASD or arrows to move, Shift to sprint. Press Space just before the red ring fills.|WASD 或方向键移动，Shift 冲刺。红圈即将满时按空格。|WASD 또는 방향키로 이동, Shift로 달리기. 붉은 원이 차기 직전에 Space.|เดินด้วย WASD หรือลูกศร วิ่งด้วย Shift กด Space ก่อนวงแดงเต็ม|WASD ou setas para andar, Shift para correr. Use Espaço antes de encher o círculo vermelho.|WASD o flechas para moverte, Mayús para correr. Pulsa Espacio antes de llenarse el círculo rojo.',
  rollTouch:'左側をドラッグ。大きく倒すと走る。赤い円が満ちる直前に回避。|Drag left stick farther to run. Dodge just before the red ring fills.|拖动左摇杆，推到底冲刺。红圈即将满时闪避。|왼쪽 스틱을 멀리 밀면 달린다. 붉은 원이 차기 직전에 회피.|ลากคันโยกซ้ายไกลเพื่อวิ่ง หลบก่อนวงแดงเต็ม|Arraste mais o controle esquerdo para correr. Esquive antes de o círculo vermelho encher.|Arrastra más la palanca izquierda para correr. Esquiva antes de llenarse el círculo rojo.',
  guideAxe:'歩けば静か。走る音や銃声で敵に気づかれる|Walk quietly. Running and gunfire alert enemies.|步行很轻，跑步声和枪声会惊动敌人|걷기는 조용하다. 달리거나 총을 쏘면 적이 알아챈다.|เดินเงียบกว่า เสียงวิ่งและเสียงปืนทำให้ศัตรูรู้ตัว|Ande em silêncio. Corridas e tiros alertam os inimigos.|Camina en silencio. Las carreras y los disparos alertan al enemigo.',
  guideFire:'焚き火のそばはスタミナ回復2倍。敵も減速|Fire doubles stamina recovery and slows the infected|篝火旁耐力恢复加倍，感染者减速|모닥불 근처에서 기력 회복 2배, 감염자는 감속|ใกล้กองไฟฟื้นพลังเร็วขึ้น 2 เท่า ศัตรูช้าลง|A fogueira dobra a recuperação de fôlego e retarda os infectados|El fuego duplica la recuperación de energía y frena a los infectados',
  firePC:'物資のそばでEを押して回収。焚き火のそばでEを押すと木材をくべられる。|Press E near supplies to collect. Press E near the fire to burn timber.|靠近物资按 E 拾取。在篝火旁按 E 添加木料。|물자 근처에서 E로 수집. 모닥불 근처에서 E로 목재 투입.|กด E ใกล้เสบียงเพื่อเก็บ กด E ข้างกองไฟเพื่อเติมไม้|Use E perto dos itens para coletar e perto do fogo para pôr madeira.|Usa E junto a los objetos para recogerlos y junto al fuego para añadir madera.',
  fireTouch:'物資や焚き火に近づき、画面に出たボタンで回収や燃料補給。|Use the prompt near supplies to collect, or near the fire to add fuel.|靠近物资或篝火，点击提示按钮拾取或添加燃料。|물자나 모닥불 근처에 표시되는 버튼으로 수집하거나 연료 보충.|แตะปุ่มที่ปรากฏใกล้เสบียงเพื่อเก็บ หรือใกล้กองไฟเพื่อเติมเชื้อไฟ|Use o botão perto dos itens para coletar ou perto do fogo para pôr madeira.|Toca el botón junto a los objetos para recogerlos o junto al fuego para añadir leña.',
  guideTrap:'調理・罠・手当は長押し|Hold to cook, set traps or heal|长按烹饪、设陷阱或包扎|요리·덫·치료는 길게 누르기|กดค้างเพื่อปรุง วางกับดัก หรือรักษา|Segure para cozinhar, armar ou curar|Mantén para cocinar, poner trampas o curarte',
  trapInfo:'作業中は無防備。杭の罠は木材1個で作れ、3回まで敵を刺す。|You’re vulnerable while working. Use 1 piece of timber for a spike trap that strikes up to 3 times.|操作中无法防御。用 1 份木料可制作尖刺陷阱，最多触发 3 次。|작업 중에는 무방비 상태다. 목재 1개로 만드는 말뚝 덫은 최대 3번 적을 찌른다.|ขณะทำงานจะป้องกันตัวไม่ได้ ใช้ไม้ 1 ชิ้นสร้างกับดักหลาวที่แทงศัตรูได้ 3 ครั้ง|Você fica vulnerável durante a ação. Com 1 peça de madeira, monte estacas que atingem inimigos até 3 vezes.|Quedas vulnerable durante la acción. Con 1 pieza de madera creas una trampa de estacas que golpea hasta 3 veces.',
  guideWall:'壁と柵を乗り越えろ|Vault walls and fences|翻越墙壁和栅栏|벽과 울타리 넘기|ข้ามกำแพงและรั้ว|Pule muros e cercas|Salta muros y vallas',
  wallInfo:'感染者は壁や柵のほか、テントや家具、木や岩も壊す。壁や柵に近づいてその方向に回避すると乗り越えられる。|The infected can smash tents, furniture, trees, rocks and barricades. Dodge toward a nearby wall or fence to vault it.|感染者会破坏挡路的帐篷、家具、树木、岩石和路障。靠近墙壁或栅栏并朝它闪避即可翻越。|감염자는 길을 막는 텐트와 가구, 나무, 바위까지 부순다. 벽이나 울타리 가까이에서 그쪽으로 회피하면 넘을 수 있다.|ผู้ติดเชื้อทำลายเต็นท์ เฟอร์นิเจอร์ ต้นไม้ หิน และสิ่งกีดขวางได้ ยืนชิดกำแพงหรือรั้วแล้วหลบเข้าหาเพื่อข้าม|Os infectados destroem barracas, móveis, árvores, pedras e barreiras. Perto de um muro ou cerca, esquive na direção dele para saltar.|Los infectados rompen tiendas, muebles, árboles, rocas y barreras. Esquiva hacia un muro o una valla cercana para saltarla.',
  guideRadar:'赤い光と心音に注意|Watch the pulse|留意红光和心跳|붉은빛과 심장 소리|ระวังแสงแดงและเสียงหัวใจ|Atenção à pulsação|Vigila el pulso',
  radarInfo:'近づくほどレーダーの赤い光が強くなり、心音が速くなる。|The closer the enemy, the brighter the red radar and the faster your heartbeat.|敌人越近，雷达红光越强，心跳越快。|적이 가까울수록 레이더가 붉어지고 심장이 빨리 뛴다.|ยิ่งศัตรูใกล้ เรดาร์ยิ่งแดงและหัวใจยิ่งเต้นเร็ว|Quanto mais perto o inimigo, mais vermelho o radar e mais rápido seu coração.|Cuanto más cerca el enemigo, más rojo el radar y más rápido el pulso.',
  guideBite:'一度の噛みつきが命取り|One bite kills|一口致命|한 번 물리면 끝|กัดครั้งเดียวถึงตาย|Uma mordida mata|Una mordida mata',
  guideBlood:'包帯で止血しろ|Bandage your wounds|用绷带止血|붕대로 지혈하라|ใช้ผ้าพันแผลห้ามเลือด|Estanque o sangue com uma bandagem|Usa una venda para cortar la hemorragia',
  bloodInfo:'負傷すると感染者が赤い血痕をたどってくる。「手当」かQを長押しして止血しろ。残った血痕は消えるまで匂う。|The infected follow your red blood trail. Hold Heal or Q to stop bleeding. The scent lingers until the stains fade.|感染者会沿着红色血迹追来。长按「包扎」或 Q 止血。血迹消失前，气味仍在。|감염자가 붉은 핏자국을 따라온다. 치료 버튼이나 Q를 길게 눌러 지혈하라. 핏자국이 사라질 때까지 냄새가 난다.|ผู้ติดเชื้อจะตามรอยเลือดสีแดง กดรักษาหรือ Q ค้างไว้เพื่อห้ามเลือด กลิ่นยังอยู่จนกว่ารอยเลือดจะจางหาย|Os infectados seguem o rastro de sangue. Segure Curar ou Q para estancar o sangramento. O cheiro fica até as manchas sumirem.|Los infectados siguen el rastro de sangre. Mantén pulsado Curar o Q para detener el sangrado. El olor persiste hasta que desaparecen las manchas.',
  biteInfo:'補給箱でまれに見つかるワクチンがあれば、自動で1本使って一度だけ耐える。HPは減る。|A rare vaccine from a supply crate automatically saves you from one bite at the cost of HP.|补给箱里的稀有疫苗会自动消耗一支，用部分生命值换一次生机。|보급 상자의 희귀 백신은 자동으로 한 개를 써서 한 번 버틴다. 체력은 잃는다.|วัคซีนหายากในลังจะใช้เองเมื่อถูกกัด ช่วยชีวิตได้หนึ่งครั้งแต่เสียพลังชีวิต|Cada vacina rara de caixas salva você de uma mordida automaticamente, mas custa vida.|Cada vacuna rara de las cajas te salva de una mordida automáticamente, pero pierdes salud.',
  guideMeal:'崖を避け、根や折れ枝は歩いて越えろ|Avoid cliffs. Walk over roots and branches.|避开悬崖，慢行跨过树根和断枝|절벽을 피하고 나무뿌리와 가지는 걸어서 넘으세요|ระวังหน้าผา เดินข้ามรากไม้และกิ่งไม้|Evite penhascos. Ande sobre raízes e galhos.|Evita los precipicios. Camina sobre raíces y ramas.',
  mealInfo:'明かりの届く範囲では危険な場所が赤く縁取られる。転ぶと負傷。HPとスタミナが下がると減速する。包帯と焚き火料理で回復しよう。|Red outlines mark hazards in the light. Falls hurt. Low health or stamina slows you down. Use bandages and cook at camp.|光照范围内的危险物会显示红色轮廓。摔倒会受伤，生命值或耐力不足会减速。用绷带和营地料理恢复。|빛이 닿는 곳의 위험물은 빨간 테두리로 표시된다. 넘어지면 다친다. 체력이나 기력이 낮으면 느려진다. 붕대와 요리로 회복하라.|จุดอันตรายจะมีขอบสีแดงเมื่อมีแสงส่องถึง ล้มแล้วบาดเจ็บ พลังชีวิตหรือพละกำลังต่ำจะช้าลง ใช้ผ้าพันแผลและทำอาหารที่ค่าย|A luz revela os perigos com um contorno vermelho. Quedas machucam. Pouca vida ou fôlego reduz sua velocidade. Use gaze e cozinhe.|La luz revela los peligros con un contorno rojo. Las caídas hieren. Con poca salud o energía irás más lento. Usa vendas y cocina.',
  weapons:'銃を持って止まると、狙えるゾンビの中でいちばん近い相手に照準が移る。枠が緑になったら攻撃で発砲。ピストルは14m、ライフルは25m先まで直線3連射。遠い補給箱ほど銃やワクチンが出やすい。|Stand still with a gun to aim at the nearest visible zombie in range. When the brackets turn green, press attack to fire. Pistol 14 m. Rifle 25 m, three shots in a straight line. Distant crates have better odds of guns and vaccines.|持枪站定会逐渐瞄准射程内最近的可见丧尸。瞄准框变绿时按攻击开火。手枪射程14米，步枪直线三连发，射程25米。远处的补给箱更容易开出枪和疫苗。|총을 들고 멈추면 사거리 안에 보이는 가장 가까운 좀비를 조준한다. 조준선이 녹색이 되면 공격을 눌러 발사한다. 권총은 14m, 소총은 25m 직선 3점사. 먼 상자일수록 총과 백신이 나올 확률이 높다.|ถือปืนแล้วยืนนิ่งเพื่อเล็งซอมบี้ที่มองเห็นและอยู่ใกล้ที่สุดในระยะยิง เมื่อกรอบเป็นสีเขียวให้กดโจมตีเพื่อยิง ปืนพกยิงได้ 14 ม. ไรเฟิลยิงตรง 3 นัดถึง 25 ม. ลังไกลค่ายมีโอกาสพบปืนและวัคซีนมากขึ้น|Pare com a arma em mãos para mirar no zumbi visível mais próximo ao alcance. Quando a mira ficar verde, ataque para atirar. Pistola 14 m. Rifle 25 m, rajada de 3 tiros em linha reta. Caixas distantes têm mais chances de conter armas e vacinas.|Detente con el arma para apuntar al zombi visible más cercano a tu alcance. Cuando la mira se ponga verde, pulsa ataque para disparar. Pistola 14 m. Rifle 25 m, ráfaga de 3 tiros en línea recta. Hay más armas y vacunas en cajas lejanas.',
  weaponPC:'Jで攻撃。Rで順に切替、長押しで選択。|J to attack. Tap R to cycle, hold to choose.|J 攻击，按 R 轮换，长按选择。|J 공격. R로 교체, 길게 눌러 선택.|กด J โจมตี R สลับอาวุธ กดค้างเพื่อเลือก|J ataca. R alterna, segure para escolher.|J ataca. R cambia, mantén para elegir.',
  weaponTouch:'武器ボタンで順に切替、長押しで選択。|Tap the weapon to cycle. Hold to select.|点武器轮换，长按选择。|무기를 눌러 교체, 길게 눌러 선택.|แตะอาวุธเพื่อสลับ กดค้างเพื่อเลือก|Toque na arma para trocar ou segure para escolher.|Toca el arma para cambiar, mantén para elegir.',
  injected:'ワクチン使用 · HP {0}|Vaccine used · {0} HP|已用疫苗 · 剩余 {0} HP|백신 사용 · HP {0}|ใช้วัคซีน · HP {0}|Vacina usada · {0} HP|Vacuna usada · {0} HP',
  impact:'転落|Fall|坠落|추락|ตกจากที่สูง|Queda|Caída',
  stumble:'つまずいて転倒|Tripped and fell|绊倒受伤|발이 걸려 넘어짐|สะดุดล้ม|Tropeçou e caiu|Tropezaste y caíste',
  needs:'{0}が足りない|Need more · {0}|缺少{0}|{0} 부족|ขาด{0}|Falta · {0}|Falta · {0}',
  space:'平らな空き地を探せ|Find flat, open ground|寻找平坦空地|평평한 빈터를 찾아라|หาพื้นราบโล่ง|Ache um local plano e livre|Busca terreno llano y libre',
  armed:'{0}を設置|Trap set · {0}|已设置{0}|설치 완료 · {0}|ติดตั้ง{0}แล้ว|Armadilha pronta · {0}|Trampa lista · {0}',
  perfect:'完全回避 · 次の一撃は威力2倍|Perfect dodge · Next hit ×2|完美闪避 · 下次攻击 ×2|완벽 회피 · 다음 공격 ×2|หลบสำเร็จ · ครั้งต่อไป ×2|Esquiva perfeita · Próximo golpe ×2|Esquiva perfecta · Próximo golpe ×2',
  empty:'弾切れ · 斧に切替|Out of ammo · Axe equipped|弹药耗尽 · 已换斧|탄약 소진 · 도끼 장착|กระสุนหมด · เปลี่ยนเป็นขวาน|Sem munição · Machado equipado|Sin munición · Hacha equipada',
  tentDown:'テントが破られた！|Tent destroyed!|帐篷被毁了！|텐트가 파괴됐다!|เต็นท์ถูกทำลายแล้ว!|Barraca destruída!|¡Tienda destruida!',
  gunfire:'銃声に感染者が反応|Gunfire alerted the infected|枪声引来了感染者|총성에 감염자가 반응한다|เสียงปืนดึงดูดผู้ติดเชื้อ|Os tiros atraíram infectados|El disparo atrajo infectados',
  near:'物資か焚き火に近づけ|Move closer to supplies or fire|靠近物资或篝火|보급품이나 불에 접근하라|เข้าใกล้เสบียงหรือกองไฟ|Aproxime-se de itens ou fogo|Acércate a objetos o al fuego',
  burning:'燃料は十分だ|Fire is fully fueled|燃料充足|연료 충분|เชื้อไฟพอแล้ว|Fogo abastecido|Hay suficiente leña',
  fuel:'焚き火|Campfire|篝火|모닥불|กองไฟ|Fogueira|Hoguera',
  lightOil:'ランタン燃料|Lantern fuel|灯油|랜턴 연료|เชื้อเพลิงตะเกียง|Óleo da lanterna|Aceite de farol',
  oilFull:'燃料タンクは満タン|Tank full|油箱已满|연료 가득 참|น้ำมันเต็มแล้ว|Tanque cheio|Depósito lleno',
  vaccineFound:'ワクチン入手 · 噛まれたら自動使用|Vaccine found · Automatic on bite|获得疫苗 · 被咬时自动使用|백신 획득 · 물리면 자동 사용|ได้วัคซีน · ใช้เองเมื่อถูกกัด|Vacina encontrada · Uso automático após mordida|Vacuna hallada · Uso automático al sufrir mordida',
  open:'補給箱を回収|Crate looted|补给箱已回收|보급품 획득|เก็บเสบียงจากลังแล้ว|Caixa coletada|Caja recogida',
  needFire:'火のそばで調理しろ|Cook near a lit fire|在点燃的篝火旁烹饪|불 근처에서 요리하라|ปรุงใกล้กองไฟ|Cozinhe perto do fogo|Cocina junto al fuego',
  full:'体力は最大だ|Health is full|生命值已满|체력 최대|พลังชีวิตเต็ม|Vida cheia|Salud al máximo',
  embers:'焚き火が消えた · 木材をくべろ|Fire out · Add fuel|火已熄灭 · 添加燃料|불이 꺼졌다 · 연료 보충|ไฟดับ · เติมเชื้อไฟ|Fogo apagado · Ponha lenha|Fuego apagado · Añade leña',
  squadLive:'{0}人で協力 · ヘリ到着まで生き延びろ|{0} players · Hold out for the chopper|{0}人合作 · 坚持到直升机抵达|{0}명 협동 · 헬기가 올 때까지 버텨라|ทีม {0} คน · สู้จนกว่าฮอจะมา|Equipe de {0} · Resistam até o resgate|Equipo de {0} · Resistan hasta el rescate',
  squadRestock:'物資が補充された|Supplies restocked|物资已补充|보급품이 채워졌다|เติมเสบียงแล้ว|Suprimentos repostos|Suministros repuestos',
  squadSurvive:'救助ヘリを待て|Hold out for rescue|等待救援直升机|구조 헬기를 기다려라|รอฮอช่วยเหลือ|Aguardem o resgate|Esperen el rescate',
  squadRescue:'ヘリ到着|Rescue|救援抵达|헬기 도착|ฮอมาถึง|Resgate|Rescate',
  howlerArrive:'◆ ハウラー出現 · 咆哮で増援を呼ぶ|◆ Howler inbound · Its cry brings runners|◆ 嚎叫者出现 · 吼声会引来疾行者|◆ 하울러 출현 · 울면 질주자가 몰려온다|◆ ฮาวเลอร์มาแล้ว · เสียงหอนจะเรียกตัววิ่ง|◆ Uivador à vista · O uivo atrai corredores|◆ Aullador a la vista · Su aullido atrae corredores',
  howlerCharge:'咆哮を止めろ！ 2人で攻撃か閃光弾|Stop the howl! Two attackers or a flashbang|阻止嚎叫！两人合击或用闪光弹|울음을 막아라! 둘이 공격하거나 섬광탄 사용|หยุดเสียงหอน! ตีพร้อมกัน 2 คนหรือใช้ระเบิดแสง|Parem o uivo! Ataquem em dupla ou usem luz|¡Detengan el aullido! Ataquen en pareja o usen flash',
  howlerTimer:'◆ 咆哮まで {0}秒|◆ Howl in {0}s|◆ 嚎叫倒计时 {0}秒|◆ 울음까지 {0}초|◆ หอนใน {0} วิ|◆ Uivo em {0}s|◆ Aullido en {0}s',
  howlerStop:'咆哮を阻止した|Howl interrupted|已打断嚎叫|울음 차단 성공|หยุดเสียงหอนได้แล้ว|Uivo interrompido|Aullido interrumpido',
  howlerCall:'ハウラーの咆哮！ 増援に警戒|Howler calling for reinforcements!|嚎叫者在呼叫增援！|하울러가 지원을 요청한다!|ฮาวเลอร์หอนเรียกพวกแล้ว!|O Uivador está chamando reforços!|¡El Aullador está pidiendo refuerzos!',
  howlerKill:'ハウラー撃破 · 弾薬と包帯を落とした|Howler down · Ammo and bandage dropped|嚎叫者已击杀 · 掉落弹药和绷带|하울러 처치 · 탄약과 붕대 드롭|กำจัดฮาวเลอร์แล้ว · กระสุนกับผ้าพันแผลตกอยู่|Uivador abatido · Deixou munição e gaze|Aullador abatido · Dejó munición y una venda',
  squadJoin:'P{0} が合流|P{0} joined|P{0} 加入了|P{0} 합류|P{0} เข้าร่วม|P{0} entrou|P{0} se unió',
  pistolAmmo:'ピストル弾|Pistol ammo|手枪弹|권총탄|กระสุนปืนพก|Munição de pistola|Munición de pistola',
  shotgunAmmo:'ショットガン弾|Shotgun shells|霰弹|산탄총 탄약|กระสุนลูกซอง|Cartuchos de escopeta|Cartuchos de escopeta',
  rifleAmmo:'ライフル弾|Rifle ammo|步枪弹|소총탄|กระสุนปืนไรเฟิล|Munição de rifle|Munición de rifle',
  squadLeave:'P{0} が離脱|P{0} left|P{0} 已离开|P{0} 퇴장|P{0} ออกแล้ว|P{0} saiu|P{0} salió',
  squadDown:'P{0} ダウン · ワクチンで救助を|P{0} down · Revive with a vaccine|P{0} 倒地 · 用疫苗救援|P{0} 쓰러짐 · 백신으로 구조|P{0} ล้ม · ใช้วัคซีนชุบชีวิต|P{0} caiu · Reanime com vacina|P{0} cayó · Reanima con vacuna',
  squadBack:'P{0} が復活|P{0} revived|P{0} 已复活|P{0} 소생|P{0} ฟื้นแล้ว|P{0} reviveu|P{0} ha revivido',
  turned:'P{0} が変異！ 仲間を追っている|P{0} turned! Evade the hunt|P{0} 已变异！正在追击小队|P{0} 변이! 팀을 추격 중|P{0} กลายร่างแล้ว! กำลังไล่ล่าทีม|P{0} se transformou! Está caçando a equipe|¡P{0} se ha transformado! Persigue al equipo',
  contained:'P{0} を鎮圧 · ワクチンで復活可能|P{0} subdued · Revive with a vaccine|P{0} 已被制服 · 可用疫苗复活|P{0} 제압 · 백신으로 소생 가능|หยุด P{0} แล้ว · ใช้วัคซีนชุบชีวิตได้|P{0} contido · Use uma vacina para reanimar|P{0} neutralizado · Revive con una vacuna',
  friendly:'誤射！ P{0} → P{1} ダウン|Friendly fire! P{0} → P{1} down|误伤！P{0} → P{1} 倒地|오인 사격! P{0} → P{1} 쓰러짐|ยิงพวกเดียวกัน! P{0} → P{1} ล้ม|Fogo amigo! P{0} → P{1} caiu|¡Fuego amigo! P{0} → P{1} cayó',
  sweep:'感染者が付近を捜索中 · 場所を変えろ|Infected searching nearby · Move on|感染者正在附近搜寻 · 转移位置|감염자가 근처 수색 중 · 이동하라|ผู้ติดเชื้อกำลังค้นหาใกล้ ๆ · ย้ายที่|Infectados na área · Mude de lugar|Infectados rastreando la zona · Muévete',
  runner:'ランナー接近|Runner inbound|疾行者接近|질주자 접근 중|ตัววิ่งกำลังมา|Corredor se aproxima|Se acerca un corredor',
  heavy:'大型感染者出現|Brute spotted|发现巨型感染者|대형 감염자 출현|พบผู้ติดเชื้อร่างยักษ์|Brutamontes à vista|Bruto a la vista',
  last:'夜明けまで持ちこたえろ|Hold out until dawn|撑到天亮|동틀 때까지 버텨라|ต้านไว้จนฟ้าสาง|Aguente até amanhecer|Resiste hasta el alba',
  sunrise:'夜明けだ · 焚き火に戻れ|Dawn · Return to the fire|天亮了 · 回到篝火旁|동이 텄다 · 모닥불로 복귀|ฟ้าสางแล้ว · กลับกองไฟ|Amanheceu · Volte ao fogo|Ya amaneció · Vuelve al fuego',
  spare:'野営地に木材あり|Spare timber at camp|营地有木料|야영지에 목재가 있다|มีไม้ที่ค่าย|Madeira no acampamento|Madera en el campamento',
  fenceDown:'柵が突破された|Fence breached|栅栏被突破|울타리 돌파당함|รั้วพังแล้ว|Cerca rompida|Valla derribada',
  wallDown:'壁が突破された|Wall breached|墙壁被突破|벽 돌파당함|กำแพงพังแล้ว|Muro rompido|Muro derribado'
 }
 const messages={
  '少し離れた平地で設置しよう':'space',
  'ジャスト回避！  次の一撃は威力2倍':'perfect','弾切れ · 斧に切り替え':'empty',
  '銃声に反応している':'gunfire','物資か焚き火に近づこう':'near','薪が必要 · 森で拾う':'needFuel',
  '火は十分に強い':'burning','ワクチンを発見！ 噛まれると自動使用':'vaccineFound',
  '補給箱 · 薪 / 食材 / 弾薬 / 包帯':'open','火のそばで調理しよう':'needFire',
  '体力は満タン':'full','火が消えた · 薪をくべよう':'embers',
  '走る感染者が接近中':'runner','大型感染者が現れた':'heavy',
  '付近を捜索中 · 場所を変えよう':'sweep',
  '夜明けまであと少し':'last','夜明けだ · 火のそばに戻ろう':'sunrise',
  'テントの裏に落ち枝を見つけた':'spare','テントが破られた！':'tentDown','柵を突破された！':'fenceDown','壁を突破された！':'wallDown'
 }
 const rows=Object.fromEntries(Object.entries(text).map(([k,v])=>[k,v.split('|')]))
 let idx=codes.indexOf(code)
 function t(id,...args){
  const value=rows[id]?.[idx]||rows[id]?.[1]||id
  return args.length?value.replace(/\{(\d+)\}/g,(_,n)=>String(args[n]??'')):value
 }
 function notice(msg){
  if(messages[msg])return t(messages[msg])
  let m
  if(m=msg.match(/^ワクチンを使用 · 残りHP (.+)$/))return t('injected',m[1])
  if(m=msg.match(/^(崖から転落|木の根で転倒) · HP (.+)$/))return t(m[1]==='崖から転落'?'impact':'stumble')+' · HP '+m[2]
  if(msg==='森で食材を集めよう')return t('needs',t('food'))
  if(msg==='包帯を持っていない')return t('needs',t('kit'))
  if(msg==='材料不足 · 薪を拾おう')return t('needs',t('log'))
  if(m=msg.match(/^薪をくべた\s+＋(\d+)秒/))return t('fuel')+' +'+t('seconds',m[1])
  if(m=msg.match(/^焚き火料理 · 満腹度 ＋(\d+)\s+体力 ＋(\d+)/))return t('hunger')+' +'+m[1]+' · HP +'+m[2]
  if(m=msg.match(/^応急手当\s+＋(\d+)/))return t('heal')+' · HP +'+m[1]
  if(msg==='杭の罠 を設置した')return t('armed',t('stake'))
  for(const [key,name] of Object.entries(ZGame.label))if(msg.startsWith(name+'  ＋'))return t(key)+' +'+msg.slice(name.length+3)
  return msg
 }
 function render(){
  document.documentElement.lang=code==='zh'?'zh-Hans':code
  document.title='YAEIwithZ · '+t('title')
  document.querySelector('meta[name=description]').content=t('pitch')+' '+t('objective')
  for(const el of document.querySelectorAll('[data-i18n]'))el.textContent=t(el.dataset.i18n)
  for(const el of document.querySelectorAll('[data-label]')){
   const label=t(el.dataset.label)
   el.setAttribute('aria-label',label)
   if(!el.matches('canvas,select'))el.title=label
  }
 }
 const selector=document.getElementById('language')
 for(const [k,label] of Object.entries(names))selector.add(new Option(label,k))
 selector.value=code
 selector.onchange=()=>{
  if(!codes.includes(selector.value))return
  code=selector.value;idx=codes.indexOf(code)
  try{localStorage.setItem(key,code)}catch{}
  render()
  window.dispatchEvent(new Event('zlanguagechange'))
 }
 render()
 return {get code(){return code},t,notice}
})()
