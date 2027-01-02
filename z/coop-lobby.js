// Presentation only. Opening an invite never starts a connection.
const ZSquadUI=(()=>{
 'use strict'
 const $=selector=>document.querySelector(selector)
 const slots=[0,1,2,3],colors=['#ffcf67','#58e9d3','#79beff','#ef98f3']
 const words={
  teamKills:'チーム撃破数|Team kills|团队击杀|팀 처치 수|ทีมกำจัดได้|Abates da equipe|Bajas del equipo',
  departed:'退出者|Left|已离开|이탈|ออกแล้ว|Saíram|Salieron',
  waitingCount:'待機中 {n}人|{n} waiting|{n} 人等待中|{n}명 대기 중|รออยู่ {n} คน|{n} na espera|{n} en espera',
  renderFailed:'画面を更新できませんでした。ゲームを再読み込みして、再度合流してください。|The game could not redraw. Reload and rejoin.|游戏画面更新失败，请刷新后重新加入。|화면을 갱신하지 못했습니다. 새로고침한 뒤 다시 참여하세요.|อัปเดตภาพเกมไม่ได้ โปรดโหลดใหม่แล้วเข้าร่วมอีกครั้ง|A imagem parou de atualizar. Recarregue o jogo e entre novamente.|El juego no pudo actualizar la imagen. Vuelve a cargarlo y únete de nuevo.',
  syncLost:'同期が途切れました。もう一度合流してください。|Sync lost. Please rejoin.|同步中断，请重新加入。|동기화가 끊겼습니다. 다시 참가하세요.|การซิงค์ขาดหาย โปรดเข้าร่วมอีกครั้ง|Sincronização perdida. Entre novamente.|Se perdió la sincronización. Vuelve a entrar.',
  syncing:'プレイヤーと同期中…|Syncing players…|正在同步玩家…|플레이어 동기화 중…|กำลังซิงค์ผู้เล่น…|Sincronizando jogadores…|Sincronizando jugadores…',
  syncWait:'仲間の復帰待ち　残り{n}秒|Waiting for teammates · {n}s left|等待队友返回 · 剩余{n}秒|팀원 복귀 대기 중 · {n}초 남음|รอเพื่อนร่วมทีมกลับมา · เหลือ {n} วิ|Aguardando a equipe · {n}s restantes|Esperando al equipo · Quedan {n}s',
  title:'co-op|co-op|co-op|co-op|co-op|co-op|co-op',
  playerName:'プレイヤー名|Player name|玩家名|플레이어 이름|ชื่อผู้เล่น|Nome de jogador|Nombre de jugador',
  nameHint:'1〜16文字。仲間に表示され、この端末に保存されます。|1–16 characters. Shared with teammates and saved on this device.|1 至 16 个字符。队友可见，保存在本设备上。|1~16자. 팀원에게 표시되고 이 기기에 저장됩니다.|1–16 ตัวอักษร เพื่อนร่วมทีมจะเห็นชื่อนี้และระบบจะจำไว้ในเครื่องนี้|De 1 a 16 caracteres. Sua equipe verá o nome, salvo neste dispositivo.|De 1 a 16 caracteres. Tu equipo verá este nombre y se guardará en el dispositivo.',
  badName:'文字か数字で始めてください。記号は「_」「・」「-」が使えます。|Start with a letter or number. Spaces, _ ・ and - are allowed.|请以文字或数字开头。可使用空格、_、・ 和 -。|문자나 숫자로 시작하세요. 공백과 _ ・ - 사용 가능.|ขึ้นต้นด้วยตัวอักษรหรือตัวเลข ใช้ช่องว่างและ _ ・ - ได้|Comece com letra ou número. Espaços, _ ・ e - são aceitos.|Empieza por una letra o un número. Se permiten espacios, _ ・ y -.',
  nameLength:'1〜16文字で入力してください。|Please enter 1–16 characters.|请输入 1 至 16 个字符。|1~16자로 입력하세요.|กรอกชื่อ 1–16 ตัวอักษร|Digite de 1 a 16 caracteres.|Escribe de 1 a 16 caracteres.',
  nameEdit:'名前を変更|Edit name|修改名字|이름 변경|แก้ไขชื่อ|Editar nome|Editar nombre',
  nameSave:'保存|Save|保存|저장|บันทึก|Salvar|Guardar',
  nameNext:'決定して進む|Continue|继续|계속|ดำเนินการต่อ|Continuar|Continuar',
  cpuLocal:'募集せずに遊ぶ|Play with CPU only|仅与 CPU 游玩|CPU하고만 플레이|เล่นกับ CPU เท่านั้น|Jogar só com CPU|Jugar solo con CPU',
  cpuLocalTip:'自分とCPU 3人だけで、すぐに出発。|Start now with three CPU allies.|立即与 3 名 CPU 队友出发。|CPU 3명과 바로 시작합니다.|เริ่มทันทีกับ CPU 3 ตัว|Comece já com 3 aliados CPU.|Empieza ya con 3 aliados CPU.',
  cpuWait:'仲間を募集しながら遊ぶ|Play while matchmaking|边玩边匹配队友|플레이하며 팀원 모집|เล่นระหว่างค้นหาเพื่อนร่วมทีม|Jogar enquanto busca aliados|Jugar mientras buscas aliados',
  cpuWaitTip:'CPU 3人とすぐに開始。合流後は待機室からWAVE 1へ。|Start now with 3 CPU allies. Team up in the lobby for a fresh wave 1.|立即与 3 名 CPU 队友开始。匹配后在房间从第 1 波组队出发。|CPU 3명과 바로 시작합니다. 팀원이 오면 대기실에서 1웨이브부터 출발하세요.|เริ่มทันทีกับ CPU 3 ตัว เมื่อมีเพื่อนให้เริ่มคลื่น 1 ใหม่ที่ห้อง|Comece já com 3 aliados CPU. Com outros jogadores, parta da sala na onda 1.|Empieza ya con 3 aliados CPU. Con otros jugadores, sal de la sala en la oleada 1.',
  waveResults:'CPUチームの結果|CPU team results|CPU 队伍成绩|CPU 팀 결과|ผลของทีม CPU|Resultado com CPU|Resultados con CPU',
  waveWait:'CPUと遊びながら待つ|Play with CPU while waiting|等待时与 CPU 一起玩|기다리며 CPU와 플레이|เล่นกับ CPU ระหว่างรอ|Jogar com CPU enquanto espera|Jugar con CPU mientras esperas',
  waveLobby:'待機室|Lobby|房间|로비|ห้อง|Sala|Sala',
  waveJoined:'仲間が合流|Player joined|队友已加入|팀원 합류|มีคนเข้าร่วม|Aliado entrou|Aliado en la sala',
  waveRoom:'待機室に戻る|Back to lobby|返回房间|대기실로|กลับห้อง|Voltar à sala|Volver a la sala',
  waveEnd:'終了|End|结束|종료|จบ|Fim|Fin',
  waveAsk:'CPUとのプレイを終えますか？|End this CPU match?|结束这场 CPU 对局？|CPU와의 게임을 끝낼까요?|จบเกมกับ CPU หรือไม่|Encerrar a partida com CPU?|¿Terminar la partida con CPU?',
  waveSave:'クリアしたWAVE数と得点を登録します。|Your score and waves cleared will be ranked.|通关波数和分数将登记在排行榜。|완료한 웨이브와 점수가 순위에 등록됩니다.|จะส่งคะแนนและจำนวนคลื่นที่ผ่านไปยังอันดับ|Pontuação e ondas superadas entram no ranking.|Se registran tus puntos y oleadas superadas.',
  publicName:'この名前をco-opランキングに公開する|Show my name on the public co-op leaderboard|在公开的 co-op 排行榜中显示此名字|공개 co-op 순위에 이 이름 표시|แสดงชื่อนี้ในอันดับ co-op สาธารณะ|Mostrar este nome no ranking público de co-op|Mostrar este nombre en la clasificación pública de co-op',
  waveContinue:'プレイを続ける|Keep playing|继续游玩|계속 플레이|เล่นต่อ|Continuar jogando|Seguir jugando',
  waveFinish:'プレイを終了|End match|结束对局|게임 종료|จบเกม|Encerrar partida|Terminar partida',
  waveRetry:'もう一度遊ぶ|Play again|再玩一次|다시 플레이|เล่นอีกครั้ง|Jogar novamente|Volver a jugar',
  waveWaitTip:'待機室は開いたまま。チームで出発するとWAVE 1から。|The lobby stays open. Starting as a team resets to wave 1.|房间保持开放。组队出发时从第 1 波重新开始。|대기실은 유지됩니다. 팀으로 출발하면 1웨이브부터 시작합니다.|ห้องยังเปิดอยู่ เมื่อเริ่มเป็นทีมจะเริ่มที่คลื่น 1|A sala continua aberta. Ao sair em equipe, o jogo volta à onda 1.|La sala sigue abierta. Al salir en equipo, vuelves a la oleada 1.',
  waveCleared:'クリアしたWAVE|Waves cleared|通关波数|완료한 웨이브|คลื่นที่ผ่าน|Ondas superadas|Oleadas superadas',
  waveScore:'スコア|Score|分数|점수|คะแนน|Pontos|Puntos',
  cpu:'CPUと協力|Play with CPU allies|与 CPU 合作|CPU와 협동|ร่วมทีมกับ CPU|Jogar com CPU|Jugar con CPU',
  cpuFill:'CPU {n}人を加えて出発|Start with CPU ×{n}|补入 {n} 名 CPU 并开始|CPU {n}명 추가 후 출발|เพิ่ม CPU {n} ตัวแล้วเริ่ม|Iniciar com CPU ×{n}|Empezar con CPU ×{n}',
  cpuRank:'CPU専用ランキング|CPU leaderboard|CPU 专属排行|CPU 전용 순위|อันดับทีม CPU|Ranking com CPU|Clasificación con CPU',
  orders:'CPUに指示|CPU orders|指挥 CPU|CPU 지시|สั่งการ CPU|Ordens para a CPU|Órdenes para la CPU',
  orderAll:'全員|All|全体|전체|ทั้งหมด|Todos|Todos',
  follow:'ついてこい|Follow me|跟我来|따라와|ตามฉันมา|Siga-me|Sígueme',
  guard:'焚き火を守れ|Defend the fire|守住篝火|모닥불을 지켜|เฝ้ากองไฟ|Defenda a fogueira|Defiende la hoguera',
  guardGate:'侵入口を守れ|Guard entrance|守住入口|입구를 지켜|เฝ้าทางเข้า|Defenda a entrada|Defiende la entrada',
  gateDuty:'準備・休憩中は防柵を自動で設置・補強|Build or reinforce barricades at the assigned entrance during setup and breaks.|准备与休整时在指定入口搭建或加固路障|준비·휴식 중 담당 입구에 방벽 설치·보강|สร้างหรือเสริมรั้วตรงทางเข้าที่รับผิดชอบช่วงเตรียมตัวและพัก|Na preparação e nas pausas, erguer ou reforçar barricadas na entrada designada.|Durante la preparación y las pausas, construir o reforzar barricadas en la entrada asignada.',
  gather:'物資を集めてこい|Gather supplies|收集物资|보급품을 모아 와|ไปหาของมา|Busque suprimentos|Busca suministros',
  auto:'おまかせ|Act freely|自由行动|자율 행동|ทำตามอิสระ|Ação livre|Acción libre',
  breakDuty:'準備・休憩中の作業|Setup & breaks|准备与休整任务|준비·휴식 중 작업|งานช่วงเตรียมตัวและพัก|Preparação e pausas|Preparación y pausas',
  signals:'仲間に伝える|Team signals|快捷交流|팀 신호|ส่งสัญญาณให้ทีม|Sinais da equipe|Señales de equipo',
  sighelp:'助けて|Help!|救我！|도와줘|ช่วยด้วย|Socorro!|¡Ayuda!',
  sigrally:'集合|Group up|集合|모여|รวมกลุ่ม|Reúnam-se|¡Reunámonos!',
  sigfire:'火を守ろう|Guard the fire|守住篝火|불을 지키자|เฝ้ากองไฟ|Protejam o fogo|Protejamos el fuego',
  sigammo:'弾が欲しい|Need ammo|需要弹药|탄약이 필요해|ขอกระสุน|Preciso de munição|Necesito munición',
  sigok:'了解|Got it|收到|알겠어|รับทราบ|Entendido|Entendido',
  sigthanks:'ありがとう|Thanks!|谢谢|고마워|ขอบคุณ|Valeu!|¡Gracias!',
  signoAmmo:'渡せる弾がない|No ammo to spare|没有多余弹药|나눌 탄약이 없어|ไม่มีกระสุนเหลือให้|Sem munição extra|Sin munición extra',
  sigbusy:'今は応じられない|No one available|暂时无法响应|지금은 도울 수 없어|ยังไม่มีใครว่าง|Ninguém disponível|Nadie disponible',
  dutyOff:'なし|None|无|없음|ไม่มี|Nenhuma|Ninguna',
  dutyTrap:'罠を設置|Set traps|布置陷阱|덫 설치|วางกับดัก|Pôr armadilhas|Poner trampas',
  dutyFence:'防柵・補強|Build or brace fences|搭建或加固路障|방벽 설치·보강|สร้างหรือเสริมรั้ว|Erguer ou reforçar cercas|Levantar o reforzar vallas',
  dutyWorking:'作業中|Working|施工中|작업 중|กำลังทำงาน|Em andamento|En curso',
  allow:'途中参加を許可|Allow drop-ins|允许中途加入|도중 참가 허용|อนุญาตให้เข้าร่วมระหว่างเล่น|Permitir entradas na partida|Permitir unirse a la partida',
  found:'合流できるプレイヤーがいます|A player is open to company|有玩家可加入|합류 가능한 플레이어가 있어요|มีผู้เล่นที่คุณเข้าร่วมได้|Há uma partida aberta|Hay una partida abierta',
  dropJoin:'合流する|Join now|加入游戏|합류하기|เข้าร่วม|Entrar agora|Unirme',
  solo:'ソロで始める|Play solo|单人开始|혼자 시작|เล่นคนเดียว|Jogar solo|Jugar en solitario',
  soloOpen:'合流を許可して開始|Start with drop-ins|开放加入并开始|합류 허용 후 시작|เริ่มและเปิดให้เข้าร่วม|Iniciar com vagas abertas|Empezar y permitir entradas',
  dropExplain:'ソロで始めて仲間を募集します。合流前なら「仲間募集中」で募集を止められます。|Start solo with drop-ins open. Before anyone joins, tap “Open to join” to stop recruiting.|先单人开始并招募队友。有人加入前，点击“招募中”可停止招募。|혼자 시작해 팀원을 모집합니다. 합류 전에는 ‘모집 중’을 눌러 모집을 멈출 수 있어요.|เริ่มเล่นคนเดียวพร้อมเปิดรับผู้เล่น แตะ “เปิดรับผู้เล่น” เพื่อปิดรับก่อนมีคนเข้าร่วม|Comece solo com vagas abertas. Antes que alguém entre, toque em “Vagas abertas” para fechar as vagas.|Empieza en solitario con la partida abierta. Antes de que alguien se una, toca “Partida abierta” para cerrar las plazas.',
  dropRules:'合流するとco-opに切り替わります。|Joining switches the run to co-op.|有人加入后转为 co-op。|합류하면 co-op 모드로 바뀝니다.|เมื่อมีคนเข้าร่วม เกมจะเปลี่ยนเป็น co-op|Quando alguém entra, a partida passa para co-op.|Al unirse alguien, la partida cambia a co-op.',
  dropWait:'募集準備中|Opening…|准备中|모집 준비 중|กำลังเปิด|Abrindo…|Abriendo…',
  dropOpen:'仲間募集中|Open to join|招募中|모집 중|เปิดรับผู้เล่น|Vagas abertas|Partida abierta',
  dropFail:'募集失敗|Not open|招募失败|모집 실패|เปิดไม่สำเร็จ|Falha ao abrir|No se pudo abrir',
  dropStop:'募集を停止|Stop accepting players|停止招募|모집 중지|หยุดรับผู้เล่น|Parar de aceitar jogadores|Cerrar las plazas',
  give:'渡す|Give|递给|건네기|ส่งให้|Dar|Dar',
  guideWave:'焚き火を守ろう。敵の出現は30秒間。残敵を倒し、救助が済むと支給品と10秒の休憩。WAVE 3からボス出現。|Defend the fire. Spawns stop at 30s. Clear all enemies and resolve rescues for supplies and a 10s break. Bosses from Wave 3.|守住篝火。30秒后停止刷怪。清除余敌、完成救援后领取补给并休息10秒。第3波起出现首领。|모닥불을 지키세요. 30초 후 적 생성이 멈춥니다. 잔여 적 처치와 구조를 마치면 보급과 10초 휴식. 3웨이브부터 보스 등장.|ป้องกันกองไฟ ศัตรูหยุดเกิดเมื่อครบ 30 วิ กำจัดศัตรูและช่วยเพื่อนให้เสร็จเพื่อรับเสบียงและพัก 10 วิ บอสเริ่มเวฟ 3|Protejam a fogueira. Após 30 s, parem os últimos inimigos e concluam os resgates para receber suprimentos e descansar 10 s. Chefes na 3ª onda.|Protejan la hoguera. A los 30 s dejan de llegar enemigos. Elimínenlos y terminen los rescates para recibir suministros y descansar 10 s. Jefes desde la 3.ª oleada.',
  guideRescue:'味方の2m以内で頭上のワクチンをタップ。3秒静止するとワクチンで復活。接種中は変異までの12秒が止まる。|Within 2 m, tap the vaccine above your ally. Stand still for 3s. Injection pauses the 12s mutation timer.|靠近至2米内，点队友头上的疫苗，站定3秒。注射时，12秒异变倒计时暂停。|2m 이내에서 동료 위의 백신을 누르고 3초간 멈추세요. 접종 중에는 변이까지 12초 카운트가 멈춥니다.|เข้าใกล้ในระยะ 2 ม. แตะวัคซีนเหนือเพื่อนแล้วอยู่นิ่ง 3 วิ ระหว่างฉีดจะหยุดนับถอยหลัง 12 วิก่อนกลายร่าง|A até 2 m, toque na vacina sobre o aliado e fique parado por 3 s. A injeção pausa os 12 s até a mutação.|A 2 m o menos, pulsa la vacuna sobre tu aliado y no te muevas durante 3 s. La inyección pausa los 12 s hasta la mutación.',
  howlerCue:'喉が橙色に光り、咆哮で仲間を呼ぶ。|Its throat glows orange before it howls for reinforcements.|喉咙亮起橙光，随后嚎叫召来援兵。|목이 주황색으로 빛난 뒤 포효로 무리를 부릅니다.|คอเรืองแสงสีส้มก่อนคำรามเรียกฝูง|A garganta brilha em laranja antes do uivo que chama reforços.|La garganta brilla en naranja antes de aullar y llamar refuerzos.',
  howlerTactic:'3秒以内に2人で1発ずつ当てるか、閃光弾で阻止。|Interrupt it within 3s with a hit from each of two players or a flashbang.|3秒内两人各命中一次，或用闪光弹打断。|3초 안에 두 명이 한 번씩 맞히거나 섬광탄으로 막으세요.|ภายใน 3 วิ ให้ 2 คนยิงคนละนัด หรือใช้ระเบิดแสง|Em 3 s, acertem um tiro cada em dupla ou usem uma granada de luz.|En 3 s, dos jugadores deben acertar un tiro cada uno o usar una granada cegadora.',
  chargerCue:'両肩に角があり、赤い帯に沿って突進する。|Horns on both shoulders. Charges along the red path.|双肩长角，沿红色路线冲锋。|양어깨에 뿔이 나 있고 붉은 경로를 따라 돌진합니다.|มีเขาบนไหล่ทั้งสองข้าง พุ่งตามแนวสีแดง|Tem chifres nos ombros e avança pela faixa vermelha.|Tiene cuernos en los hombros y embiste por la franja roja.',
  chargerTactic:'横に避け、障害物に激突してひるんだ隙に攻撃。|Dodge sideways. Strike when it rams an obstacle and reels.|向侧面闪避，趁它撞上障碍物眩晕时攻击。|옆으로 피한 뒤 장애물에 부딪혀 기절하면 공격하세요.|หลบด้านข้างแล้วโจมตีตอนมันชนสิ่งกีดขวางจนมึน|Desviem para o lado e ataquem quando bater em um obstáculo e ficar atordoado.|Esquiven hacia un lado y ataquen cuando choque con un obstáculo y quede aturdido.',
  spitterCue:'肩の袋が緑に光り、広範囲に酸を吐く。|Glowing green sacs on its shoulders. Spits acid over a wide area.|肩上的绿色囊泡发光，喷出大范围酸液。|어깨의 녹색 주머니가 빛나며 넓은 범위에 산성액을 뱉습니다.|ถุงสีเขียวบนไหล่เรืองแสง พ่นกรดเป็นวงกว้าง|Bolsas verdes brilham nos ombros. Cospe ácido em uma área ampla.|Tiene sacos verdes luminosos en los hombros y escupe ácido en un área amplia.',
  spitterTactic:'着弾まで2.3秒。緑の円から全員離れよう。|Get everyone out of the green circle before the acid hits in 2.3s.|酸液2.3秒后落地。全员撤出绿圈。|산성액이 떨어지기 전 2.3초 안에 모두 녹색 원을 벗어나세요.|กรดจะตกใน 2.3 วิ ทุกคนรีบออกจากวงสีเขียว|O ácido cai em 2,3 s. Todos para fora do círculo verde!|El ácido cae en 2,3 s. ¡Todos fuera del círculo verde!',
  guardCue:'青く光る装甲が全方向のダメージを95%軽減。|Glowing blue armor blocks 95% of damage from all sides.|蓝光装甲可抵消来自各方向的95%伤害。|푸르게 빛나는 장갑이 모든 방향의 피해를 95% 줄입니다.|เกราะเรืองแสงสีฟ้าลดความเสียหายทุกด้าน 95%|A armadura azul brilhante bloqueia 95% do dano de todos os lados.|La armadura azul brillante bloquea el 95% del daño desde cualquier ángulo.',
  guardTactic:'閃光弾で装甲を開き、4秒間の隙に集中攻撃。|Use a flashbang to open the armor, then focus fire for 4s.|用闪光弹破甲，抓住4秒空隙集火。|섬광탄으로 장갑을 열고 4초간 집중 공격하세요.|ใช้ระเบิดแสงเปิดเกราะแล้วระดมยิงใน 4 วิ|Usem uma granada de luz para abrir a armadura e concentrem o fogo por 4 s.|Abran la armadura con una granada cegadora y concentren el fuego durante 4 s.',
  houndCue:'赤い目の群れが急加速。噛まれても変異しない。|Red-eyed pack hunters surge up close. Bites cause no mutation.|红眼犬群靠近后猛然加速。被咬不会异变。|붉은 눈의 무리가 가까이서 급가속합니다. 물려도 변이하지 않습니다.|ฝูงตาแดงเร่งความเร็วเมื่อเข้าใกล้ โดนกัดแล้วไม่กลายร่าง|A matilha de olhos vermelhos acelera de perto. Mordidas não causam mutação.|La jauría de ojos rojos acelera al acercarse. Las mordeduras no causan mutación.',
  houndTactic:'防柵と罠で群れを分断し、1頭ずつ倒そう。|Split the pack with barricades and traps. Pick them off one at a time.|用路障和陷阱分散犬群，逐只击杀。|방책과 덫으로 무리를 갈라 한 마리씩 처치하세요.|ใช้แนวกั้นและกับดักแยกฝูงแล้วจัดการทีละตัว|Separem a matilha com barricadas e armadilhas. Eliminem um de cada vez.|Dividan la jauría con barricadas y trampas. Eliminen a los sabuesos uno a uno.',
  eliteHelp:'ボス攻略|Boss tactics|首领攻略|보스 공략|วิธีรับมือบอส|Como vencer os chefes|Cómo vencer a los jefes',
  waveHeading:'WAVE制|WAVES|波次制|웨이브|ระลอก|ONDAS|OLEADAS',
  rescueHeading:'仲間の蘇生|Revival|复活|소생|ชุบชีวิต|Reanimação|Reanimación',
  tacticHeading:'攻略|Counter|对策|대처|วิธีรับมือ|Tática|Táctica',
  turning:'凶暴化まで|Turns in|异变倒计时|변이까지|กลายร่างใน|Transforma em|Se transforma en',
  feral:'凶暴化|Turned|已异变|변이됨|กลายร่างแล้ว|Infectado|Infectado',
  keepWatching:'観戦を続ける|Keep watching|继续观战|계속 관전|รับชมต่อ|Continuar assistindo|Seguir viendo',
  down:'ダウン|Downed|倒地|쓰러짐|ล้ม|Caído|Derribado',
  ammoTotal:'所持弾数合計|Total ammo|总弹药量|총 탄약|กระสุนทั้งหมด|Munição total|Munición total',
  revive:'ワクチンで復活|Revive with vaccine|用疫苗复活|백신으로 소생|ชุบชีวิตด้วยวัคซีน|Reanimar com vacina|Reanimar con vacuna',
  needVaccine:'ワクチンが必要|Vaccine needed|需要疫苗|백신 필요|ต้องใช้วัคซีน|Falta vacina|Falta una vacuna',
  aid:'3秒静止|Hold still 3s|站定3秒|3초 정지|ยืนนิ่ง 3 วิ|Pare por 3s|No te muevas 3s',
  rescue:'接種中|Injecting|注射中|접종 중|กำลังฉีด|Aplicando|Inyectando',
  connection:'通信方式|Connection|连接方式|연결 방식|การเชื่อมต่อ|Conexão|Conexión',
  notice:'P2Pで直接通信するため、接続相手にIPアドレスが伝わる場合があります。|Direct P2P play may reveal your IP address to the connected player.|P2P 直连可能会向连接的玩家透露你的 IP 地址。|P2P 직접 연결 시 상대에게 IP 주소가 노출될 수 있습니다.|การเชื่อมต่อโดยตรงแบบ P2P อาจทำให้อีกฝ่ายเห็นที่อยู่ IP ของคุณ|A conexão direta P2P pode revelar seu endereço IP ao outro jogador.|La conexión directa P2P puede revelar tu dirección IP al otro jugador.',
  relayNotice:'co-opはTURN中継サーバーを経由します。中継サーバーにはIPアドレスが伝わります。|co-op uses a TURN relay. The relay sees your IP address.|合作模式通过 TURN 中继服务器连接。中继服务器可以看到你的 IP 地址。|협동 플레이는 TURN 중계 서버를 이용합니다. 중계 서버에는 IP 주소가 전달됩니다.|โหมดร่วมมือใช้เซิร์ฟเวอร์ตัวกลาง TURN ซึ่งจะเห็นที่อยู่ IP ของคุณ|O modo cooperativo usa um servidor TURN, que recebe seu endereço IP.|El modo cooperativo usa un servidor de retransmisión TURN que recibe tu dirección IP.',
  host:'仲間を招待|Invite friends|邀请好友|친구 초대|ชวนเพื่อน|Convidar amigos|Invitar amigos',
  public:'ランダム参加|Quick match|随机匹配|무작위 매칭|สุ่มจับคู่|Partida aleatória|Partida aleatoria',
  join:'招待に参加|Join invite|接受邀请|초대 수락|เข้าร่วมตามคำเชิญ|Aceitar convite|Aceptar invitación',
  copy:'招待リンクをコピー|Copy invite link|复制邀请链接|초대 링크 복사|คัดลอกลิงก์เชิญ|Copiar convite|Copiar invitación',
  copied:'コピーしました|Copied|已复制|복사됨|คัดลอกแล้ว|Copiado|Copiado',
  manual:'リンクを選択してコピー|Select and copy the link|选择并复制链接|링크를 선택해 복사하세요|เลือกและคัดลอกลิงก์|Selecione e copie o link|Selecciona y copia el enlace',
  cancel:'キャンセル|Cancel|取消|취소|ยกเลิก|Cancelar|Cancelar',
  progress:'接続中…|Connecting…|连接中…|연결 중…|กำลังเชื่อมต่อ…|Conectando…|Conectando…',
  relaying:'中継サーバーに接続中…|Connecting to relay…|正在连接中继服务器…|중계 서버에 연결 중…|กำลังเชื่อมต่อกับเซิร์ฟเวอร์ตัวกลาง…|Conectando ao servidor de retransmissão…|Conectando al servidor de retransmisión…',
  waitHost:'ホストの応答待ち…|Waiting for the host…|等待房主回应…|호스트 응답 대기 중…|กำลังรอเจ้าห้องตอบรับ…|Aguardando o anfitrião…|Esperando al anfitrión…',
  find:'仲間を探しています…|Finding teammates…|寻找队友…|팀원 찾는 중…|กำลังหาเพื่อนร่วมทีม…|Buscando equipe…|Buscando equipo…',
  wait:'ホストの開始を待っています|Waiting for the host to start|等待房主开始|호스트 시작 대기 중|กำลังรอเจ้าห้องเริ่มเกม|Aguardando o anfitrião|Esperando al anfitrión',
  ready:'2人から開始できます|Start with 2–4 players|2 人即可开始|2명부터 시작 가능|เริ่มได้เมื่อมี 2 คน|Comece com 2 a 4 jogadores|Empieza con 2 a 4 jugadores',
  go:'チームで出発|Start together|组队出发|함께 출발|เริ่มกับทีม|Começar em equipe|Empezar en equipo',
  you:'自分|You|自己|나|คุณ|Você|Tú',
  leader:'ホスト|Host|房主|호스트|เจ้าห้อง|Anfitrião|Anfitrión',
  member:'仲間|Ally|队友|팀원|เพื่อน|Aliado|Aliado',
  leave:'退出|Leave|退出|나가기|ออก|Sair|Salir',
  leaveAsk:'チームを退出しますか？|Leave the team?|退出队伍？|팀에서 나갈까요?|ออกจากทีมหรือไม่|Sair da equipe?|¿Salir del equipo?',
  leaveHost:'退出すると全員のプレイが終了します。|Leaving will end the game for everyone.|退出后所有人都会结束游戏。|나가면 모두의 게임이 종료됩니다.|หากออก เกมจะจบสำหรับทุกคน|Sair encerra o jogo para todos.|Si sales, terminará la partida para todos.',
  spectate:'観戦中|Spectating|观战中|관전 중|กำลังรับชม|Assistindo|Observando',
  dead:'死亡|Dead|阵亡|사망|เสียชีวิต|Morto|Muerto',
  offline:'未接続|Offline|离线|미접속|ออฟไลน์|Desconectado|Sin conexión',
  lost:'全滅|Team lost|全队覆灭|전멸|ทีมพ่ายแพ้|Equipe derrotada|Equipo caído',
  connect:'接続できませんでした。回線を確認してください。|Could not connect. Check your network.|连接失败，请检查网络。|연결할 수 없습니다. 네트워크를 확인하세요.|เชื่อมต่อไม่ได้ โปรดตรวจสอบเครือข่าย|Falha na conexão. Verifique a rede.|No se pudo conectar. Comprueba tu red.',
  retry:'もう一度試す|Try again|重试|다시 시도|ลองอีกครั้ง|Tentar novamente|Reintentar',
  p2p:'ホストは応答しましたが、P2Pで接続できませんでした。別の回線でお試しください。|The host responded, but the P2P connection failed. Try another network.|房主已回应，但 P2P 连接失败。请换个网络重试。|호스트가 응답했지만 P2P 연결에 실패했습니다. 다른 네트워크에서 시도하세요.|เจ้าห้องตอบรับแล้ว แต่เชื่อมต่อแบบ P2P ไม่สำเร็จ ลองเปลี่ยนเครือข่าย|O anfitrião respondeu, mas a conexão P2P falhou. Tente outra rede.|El anfitrión respondió, pero falló la conexión P2P. Prueba con otra red.',
  relay:'中継サーバーに接続できませんでした。少し待ってからもう一度お試しください。|Could not connect to the relay. Wait a moment and try again.|无法连接中继服务器。请稍后重试。|중계 서버에 연결할 수 없습니다. 잠시 후 다시 시도하세요.|เชื่อมต่อกับเซิร์ฟเวอร์ตัวกลางไม่ได้ โปรดรอสักครู่แล้วลองอีกครั้ง|Falha na conexão com o servidor de retransmissão. Aguarde um momento e tente novamente.|No se pudo conectar al servidor de retransmisión. Espera un momento y vuelve a intentarlo.',
  relayLimit:'参加の試行回数か中継の利用量が上限に達しました。時間をおいてお試しください。|Too many join attempts or the relay is at capacity. Try again later.|加入次数过多或中继已达上限。请稍后重试。|참가 시도가 너무 많거나 중계 한도에 도달했습니다. 나중에 다시 시도하세요.|มีการพยายามเข้าร่วมมากเกินไปหรือเซิร์ฟเวอร์ตัวกลางเต็ม โปรดลองใหม่ภายหลัง|Muitas tentativas de entrar ou limite de retransmissão atingido. Tente mais tarde.|Demasiados intentos de entrar o límite de retransmisión alcanzado. Inténtalo más tarde.',
  relayService:'現在、中継サーバーを利用できません。少し待ってからお試しください。|Relay service is temporarily unavailable. Try again later.|中继服务暂时不可用。请稍后重试。|현재 중계 서비스를 이용할 수 없습니다. 잠시 후 다시 시도하세요.|เซิร์ฟเวอร์ตัวกลางไม่พร้อมใช้งานชั่วคราว โปรดลองใหม่ภายหลัง|O serviço de retransmissão está temporariamente indisponível. Tente mais tarde.|El servicio de retransmisión no está disponible por el momento. Inténtalo más tarde.',
  relayPath:'この回線では中継サーバーにつながりません。Wi-Fiとモバイル回線を切り替えてお試しください。|Cannot reach the relay on this network. Switch between Wi-Fi and mobile data and try again.|当前网络无法连接中继服务器。请切换 Wi-Fi 或移动数据后重试。|현재 네트워크에서 중계 서버에 연결할 수 없습니다. Wi-Fi와 모바일 데이터를 전환한 후 다시 시도하세요.|เครือข่ายนี้เชื่อมต่อกับเซิร์ฟเวอร์ตัวกลางไม่ได้ ลองสลับระหว่าง Wi-Fi กับเน็ตมือถือ|Não foi possível acessar o servidor de retransmissão nesta rede. Alterne entre Wi-Fi e dados móveis e tente novamente.|No se pudo acceder al servidor de retransmisión en esta red. Cambia entre Wi-Fi y datos móviles y vuelve a intentarlo.',
  relayHandshake:'中継サーバーとの接続が完了しませんでした。|Relay connection incomplete.|中继服务器连接未完成。|중계 서버 연결이 완료되지 않았습니다.|เชื่อมต่อเซิร์ฟเวอร์ตัวกลางไม่สำเร็จ|A conexão com o servidor de retransmissão não foi concluída.|No se completó la conexión con el servidor de retransmisión.',
  relayVersion:'ゲームのバージョンが異なります。両方の端末で再読み込みし、新しい招待リンクを使ってください。|Game versions differ. Reload the game on both devices and use a new invite link.|游戏版本不同。请在两台设备上重新加载游戏并使用新的邀请链接。|게임 버전이 다릅니다. 두 기기 모두 게임을 새로고침한 뒤 새 초대 링크를 사용하세요.|เวอร์ชันเกมไม่ตรงกัน โหลดเกมใหม่ทั้งสองเครื่องแล้วใช้ลิงก์เชิญใหม่|As versões do jogo são diferentes. Recarregue o jogo nos dois dispositivos e use um novo link de convite.|Las versiones del juego son distintas. Recarga el juego en ambos dispositivos y usa un nuevo enlace de invitación.',
  authLimit:'サインインが一時的に制限されています。少し待ってからお試しください。|Sign-in is temporarily limited. Try again later.|登录暂时受限，请稍后重试。|로그인이 일시적으로 제한됩니다. 잠시 후 다시 시도하세요.|จำกัดการเข้าสู่ระบบชั่วคราว โปรดลองใหม่ภายหลัง|Acesso temporariamente limitado. Tente mais tarde.|Acceso limitado temporalmente. Inténtalo más tarde.',
  authNetwork:'認証サーバーに接続できません。通信状況を確認し、もう一度お試しください。|Can’t reach the sign-in service. Check your connection and retry.|无法连接登录服务，请检查网络后重试。|인증 서버에 연결할 수 없습니다. 네트워크를 확인하고 다시 시도하세요.|เชื่อมต่อบริการเข้าสู่ระบบไม่ได้ ตรวจสอบเครือข่ายแล้วลองอีกครั้ง|Falha ao conectar ao serviço de acesso. Verifique a conexão e tente novamente.|No se pudo conectar para iniciar sesión. Comprueba la conexión y vuelve a intentarlo.',
  authFailed:'オンライン用の認証に失敗しました。もう一度お試しください。|Could not sign in. Check your connection and reload the game.|登录失败。请检查网络并重新加载游戏。|로그인할 수 없습니다. 네트워크를 확인하고 게임을 새로고침하세요.|เข้าสู่ระบบไม่ได้ ตรวจสอบเครือข่ายแล้วโหลดเกมใหม่|Não foi possível iniciar a sessão. Verifique sua conexão e recarregue o jogo.|No se pudo iniciar sesión. Comprueba tu conexión y recarga el juego.',
  roomBusy:'ホストに接続できませんでした。|Could not reach the host.|无法连接房主。|호스트에 연결할 수 없습니다.|ติดต่อเจ้าห้องไม่ได้|Não foi possível conectar ao anfitrião.|No se pudo conectar con el anfitrión.',
  duplicate:'このプレイヤーはすでに参加しています。|Already in this room.|该玩家已加入房间。|이미 참가한 플레이어입니다.|ผู้เล่นนี้เข้าร่วมแล้ว|Este jogador já entrou na sala.|Este jugador ya está en la sala.',
  busy:'ほかのプレイヤーが参加手続き中です。少し待ってからもう一度お試しください。|Other players are joining. Wait a moment and try again.|其他玩家正在加入，请稍后重试。|다른 플레이어가 참가 중입니다. 잠시 후 다시 시도하세요.|ผู้เล่นคนอื่นกำลังเข้าร่วม โปรดรอสักครู่แล้วลองอีกครั้ง|Outros jogadores estão entrando. Aguarde um momento e tente novamente.|Otros jugadores se están uniendo. Espera un momento y vuelve a intentarlo.',
  noAnswer:'ホストから応答がありません。|No response from the host.|房主未回应。|호스트가 응답하지 않습니다.|เจ้าห้องไม่ตอบรับ|O anfitrião não respondeu.|El anfitrión no responde.',
  timeout:'接続がタイムアウトしました。もう一度お試しください。|Connection timed out. Please try again.|连接超时，请重试。|연결 시간이 초과되었습니다. 다시 시도하세요.|การเชื่อมต่อหมดเวลา โปรดลองอีกครั้ง|O tempo de conexão esgotou. Tente novamente.|Se agotó el tiempo de conexión. Vuelve a intentarlo.',
  network:'ルームに接続できませんでした。通信状況を確認して、もう一度お試しください。|Could not connect to the room. Check your network and try again.|无法连接房间，请检查网络后重试。|방에 연결할 수 없습니다. 네트워크를 확인하고 다시 시도하세요.|เชื่อมต่อกับห้องไม่ได้ โปรดตรวจสอบเครือข่ายแล้วลองอีกครั้ง|Não foi possível conectar à sala. Verifique a rede e tente novamente.|No se pudo conectar a la sala. Comprueba tu red y vuelve a intentarlo.',
  closed:'ルームとの接続が切れました。|Room connection closed.|房间连接已断开。|방 연결이 끊겼습니다.|ขาดการเชื่อมต่อกับห้อง|Conexão com a sala encerrada.|Se cerró la conexión con la sala.',
  unsupported:'このブラウザではオンライン協力を利用できません。CPUとは遊べます。|This browser cannot connect to online co-op. You can still play with CPU allies.|此浏览器不支持在线合作，仍可与 CPU 合作。|온라인 협동을 지원하지 않는 브라우저입니다. CPU와는 플레이할 수 있습니다.|เบราว์เซอร์นี้ไม่รองรับการเล่นออนไลน์ แต่ยังเล่นกับ CPU ได้|Este navegador não aceita cooperação online. Você pode jogar com CPU.|Este navegador no admite el modo en línea. Puedes jugar con CPU.',
  full:'ルームは満員です（4/4人）。|The room is full (4/4).|房间已满（4/4）。|방이 가득 찼습니다(4/4).|ห้องเต็มแล้ว (4/4)|A sala está cheia (4/4).|La sala está llena (4/4).',
  hostExpired:'受付が終了しました。「仲間を招待」で新しいリンクを作ってください。|This lobby has closed. Choose Invite friends to create a new link.|房间已关闭。请点击“邀请好友”生成新链接。|방이 닫혔습니다. 친구 초대를 눌러 새 링크를 만드세요.|ห้องปิดแล้ว เลือกชวนเพื่อนเพื่อสร้างลิงก์ใหม่|A sala foi fechada. Selecione Convidar amigos para gerar outro link.|La sala se ha cerrado. Pulsa Invitar amigos para crear otro enlace.',
  expired:'この招待は終了しました。ホストに新しい招待リンクを送ってもらってください。|This invite is no longer active. Ask the host for a new link.|此邀请已失效，请让房主发送新的邀请链接。|초대가 종료되었습니다. 호스트에게 새 초대 링크를 요청하세요.|คำเชิญนี้ใช้ไม่ได้แล้ว โปรดขอลิงก์ใหม่จากเจ้าห้อง|Este convite não está mais ativo. Peça um novo link ao anfitrião.|Esta invitación ya no está activa. Pide un enlace nuevo al anfitrión.'
 }
 const relayed=typeof ZCoopNet!=='undefined'&&ZCoopNet.relayEnabled===true
 function tr(k){
  if(relayed){
   if(k==='notice')k='relayNotice'
   if(k==='p2p')k='relay'
  }
  return words[k]?.split('|')[['ja','en','zh','ko','th','pt','es'].indexOf(ZLang.code)]||ZLang.t(k)
 }
 const invite=()=>/^#squad=([a-f0-9]{32})$/i.exec(location.hash)?.[1].toLowerCase()
 const group='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2 20v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2M16 5a3 3 0 1 1 0 6m2 3a5 5 0 0 1 4 5v1"/></svg>'
 let api,box,open,leave,strip,watch,aid,trade,give,supplies,phase='',slot=0,last='',request,copyTimer
 const nameKey='yaeiwithz.v1.player-name'
 const rankKey=nameKey+'.ranked'
 let localName='',namePrompt=null,listed=null
 function rankName(){return listed===true}
 function needsName(){return !localName||listed===null}
 function playerName(){return localName}
 function nameEditor(){
  const edit=$('#squadNameEdit')
  edit.hidden=phase!=='squadIntro'
  edit.querySelector('span').textContent=localName||tr('playerName')
  edit.setAttribute('aria-label',edit.title=localName?tr('nameEdit')+' · '+localName:tr('playerName'))
 }
 function askName(resume){
  if(namePrompt)return
  namePrompt={resume,phase,title:$('#squadTitle').textContent,focus:document.activeElement,
   error:!$('#squadError').hidden}
  show('squadNamePrompt','playerName')
  const field=$('#squadNameInput')
  field.value=localName
  $('#squadNameRank').checked=listed??true
  field.setAttribute('aria-label',tr('playerName'))
  field.setAttribute('aria-invalid','false')
  $('#squadNameError').hidden=true
  $('#squadNameSave').textContent=tr(resume?'nameNext':'nameSave')
  if(localName&&listed===null)$('#squadNameRank').focus()
  else {field.focus();field.select()}
 }
 function finishName(save){
  if(!namePrompt)return
  if(save){
   const field=$('#squadNameInput'),name=createZScores().nickname(field.value)
   if(!name){
    const length=Array.from(field.value.trim().normalize('NFC').replace(/[ \u3000]+/g,' ')).length
    $('#squadNameError').textContent=tr(!length||length>16?'nameLength':'badName')
    $('#squadNameError').hidden=false
    field.setAttribute('aria-invalid','true')
    field.focus()
    return
   }
   localName=name
   listed=$('#squadNameRank').checked
   try{
    localStorage.removeItem(rankKey)
    localStorage.setItem(nameKey,name)
    localStorage.setItem(rankKey,listed?'1':'0')
   }catch{} // Keep the name for this page if storage is blocked.
  }
  const previous=namePrompt
  namePrompt=null
  show(previous.phase)
  $('#squadTitle').textContent=previous.title
  $('#squadError').hidden=!previous.error
  if(save&&previous.resume)previous.resume()
  else previous.focus?.focus({preventScroll:true})
 }
 let permit,drop,offered,sync,syncSeconds=-1,liveOffer=null,humanPeers=false
 let deadLeave,confirmWhileDown=false
 let casualties
 let waveCount=null,waveBack,waveAlert,alertTimer
 const tag=m=>(m.cpu?'CPU':'P')+(m.slot+1)
 const symbols={
  follow:'M4 12l8-7 8 7M4 20l8-7 8 7',
  guard:'M12 2l9 4v5c0 5-4 9-9 11-5-2-9-6-9-11V6zM12 7c1 3 4 4 3 7a3 3 0 0 1-6 0c0-2 2-3 3-7z',
  gather:'M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10M8 4.5l9 5V13',
  auto:'M4 10a8 8 0 0 1 14-3l2 2M20 4v5h-5M20 14a8 8 0 0 1-14 3l-2-2M4 20v-5h5'
 }
 const duties={dutyOff:'dutyOff',trap:'dutyTrap',barricade:'dutyFence'}
 const duty=m=>m.duty==='trap'||m.duty==='barricade'?m.duty:'dutyOff'
 const working=m=>m.holding?.key==='trap'||m.holding?.key==='barricade'?m.holding.key:''
 const icon=k=>`<svg class="orderIcon ${k}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${symbols[k]}"/></svg>`
 const calls={
  help:'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18M12 7v10M7 12h10',
  rally:'M4 21V4m0 1c6-6 11 4 16-1v10c-5 5-10-5-16 1',
  fire:symbols.guard,
  ammo:'M4 20V8l3-5 3 5v12zM14 20V8l3-5 3 5v12zM4 15h6m4 0h6',
  ok:'M3 12l6 6L21 5',
  thanks:'M12 21 4 13C-2 6 7 0 12 7c5-7 14-1 8 6z'
 }
 const callIcon=k=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${calls[k]}"/></svg>`
 let signalButton,signals,messages,signalSeats=[]
 const dismissCalls=new Map()
 function showSignal(from,kind){
  if(phase!=='playing')return
  const notice=from===-1
  if(notice?!['noAmmo','busy'].includes(kind):!slots.includes(from)||!Object.hasOwn(calls,kind))return
  // Replace this speaker's line without losing anyone else's call.
  dismissCalls.get(from)?.()
  const line=document.createElement('div')
  line.dataset.slot=from;line.dataset.signal=kind
  line.style.setProperty('--seat',notice?'#ffd394':colors[from])
  line.innerHTML=(notice?'':callIcon(kind))+'<b></b><span></span>'
  line.querySelector('b').textContent=notice?'CPU':tag(signalSeats[from]||{slot:from})
  line.lastChild.textContent=tr('sig'+kind)
  messages.append(line)
  function dismiss(){clearTimeout(timer);line.remove();dismissCalls.delete(from)}
  const timer=setTimeout(dismiss,3000)
  dismissCalls.set(from,dismiss)
 }
 function closeSignals(restore=false){
  if(!signals||signals.hidden)return
  signals.hidden=true;signalButton.setAttribute('aria-expanded','false')
  if(restore)signalButton.focus({preventScroll:true})
 }
 function clearSignals(){
  closeSignals()
  signalButton.hidden=true
  for(const dismiss of dismissCalls.values())dismiss()
 }
 function refreshSignals(){
  const visible=phase==='playing'&&api.canSignal?.()
  if(signalButton.hidden===!!visible)signalButton.hidden=!visible
  if(!visible){closeSignals();return}
  const delay=Math.ceil(api.signalReadyIn())
  if(signalButton.disabled!==(delay>0))signalButton.disabled=delay>0
  const value=delay?delay+'s':''
  if(signalButton.lastChild.textContent!==value)signalButton.lastChild.textContent=value
  if(!signals.hidden&&(delay||!$('#bombChoice').hidden||$('#hud').classList.contains('selectingWeapon')))closeSignals()
 }
 function toggleSignals(keyboard){
  if(!signals.hidden)return closeSignals(keyboard)
  if(phase!=='playing'||signalButton.hidden||signalButton.disabled||!api.canSignal?.()||
   !$('#bombChoice').hidden||$('#hud').classList.contains('selectingWeapon')||$('dialog[open]'))return
  closeOrders();toggleGive(false)
  signals.classList.toggle('withCpu',signalSeats.some(m=>m?.cpu))
  signals.hidden=false;signalButton.setAttribute('aria-expanded','true')
  if(keyboard)signals.querySelector('[data-signal]').focus({preventScroll:true})
 }
 function initSignals(){
  signalButton=document.createElement('button')
  signalButton.id='squadSignal';signalButton.hidden=true
  signalButton.setAttribute('aria-controls','squadSignals')
  signalButton.setAttribute('aria-haspopup','dialog')
  signalButton.setAttribute('aria-expanded','false')
  signalButton.setAttribute('aria-keyshortcuts','T')
  signalButton.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M5 4h14q2 0 2 2v10q0 2-2 2h-9l-5 4v-4q-2 0-2-2V6q0-2 2-2Z"/><path d="M8 11h.1m3.9 0h.1m3.9 0h.1" stroke-width="2.6"/></svg><b></b>'
  $('#system').prepend(signalButton)
  signals=document.createElement('section')
  signals.id='squadSignals';signals.hidden=true
  signals.setAttribute('role','dialog');signals.setAttribute('aria-labelledby','squadSignalsTitle')
  signals.innerHTML=`<div><header><b id="squadSignalsTitle"></b><kbd>T</kbd><button id="squadSignalsClose">×</button></header>
   ${Object.keys(calls).map(k=>`<button data-signal="${k}">${callIcon(k)}<span></span></button>`).join('')}</div>`
  for(const key of ['help','rally','fire','ammo']){
   const badge=document.createElement('small')
   badge.textContent='CPU'
   signals.querySelector('[data-signal="'+key+'"]').append(badge)
  }
  messages=document.createElement('aside');messages.id='squadMessages'
  messages.setAttribute('role','log');messages.setAttribute('aria-live','polite')
  $('#hud').append(messages)
  document.body.append(signals)
  signalButton.onclick=e=>toggleSignals(!e.detail)
  $('#squadSignalsClose').onclick=()=>closeSignals(true)
  // Catch the whole dismissal tap, including when the joystick or fire
  // control would have been under the finger. No data-act on this surface.
  signals.onclick=e=>{if(e.target===signals)closeSignals()}
  for(const button of signals.querySelectorAll('[data-signal]'))button.onclick=()=>{
   if(signals.hidden||phase!=='playing')return
   if(api.signal(button.dataset.signal))closeSignals()
   refreshSignals()
  }
  addEventListener('keydown',e=>{
   if(phase!=='playing'||e.ctrlKey||e.metaKey||e.altKey||e.isComposing||e.target.matches?.('input,textarea,select,[contenteditable]'))return
   if(e.code==='KeyT'&&!signalButton.hidden){
    e.preventDefault();e.stopImmediatePropagation()
    if(!e.repeat)toggleSignals(true)
   }else if(!signals.hidden&&e.code==='Escape'){
    e.preventDefault();e.stopImmediatePropagation();closeSignals(true)
   }else if((signals.contains(e.target)||signalButton===e.target)&&['Enter','Space'].includes(e.code)){
    e.stopImmediatePropagation()
   }
  },true)
 }
 let orders,target,orderSeats=[],orderOrigin,gateCount=0
 const available=m=>m?.cpu&&m.hp>0&&!m.down&&!m.feral
 const owner=m=>m.commander==null?'':'P'+(m.commander+1)
 const gateLetter=m=>Number.isInteger(m.gate)&&m.gate>=0&&m.gate<gateCount?'ABC'[m.gate]:''
 const gateBadge=m=>`<b class="squadGateBadge" data-letter="${gateLetter(m)}" aria-hidden="true"></b>`
 const instruction=m=>(gateLetter(m)?tr('guardGate')+' '+gateLetter(m):tr(m.order||'auto'))+(owner(m)?' · '+owner(m):'')+
  ' · '+tr('breakDuty')+' · '+tr(duties[duty(m)])+(working(m)?' · '+tr('dutyWorking'):'')
 function closeOrders(restore=false){
  if(!orders||orders.hidden)return
  orders.hidden=true
  strip.querySelector('[aria-expanded=true]')?.setAttribute('aria-expanded','false')
  if(restore)orderOrigin?.focus({preventScroll:true})
 }
 function renderOrders(){
  if(orders.hidden)return
  const bots=orderSeats.filter(available)
  if(!bots.length||target!==-1&&!available(orderSeats[target]))return closeOrders()
  if(bots.length===1)target=bots[0].slot
  const selected=target===-1?bots:[orderSeats[target]]
  for(const button of orders.querySelectorAll('[data-target]')){
   const i=Number(button.dataset.target),m=orderSeats[i]
   button.hidden=i===-1?bots.length===1:!available(m)
   if(button.hidden)continue
   button.setAttribute('aria-pressed',String(i===target))
   if(i===-1)button.textContent=tr('orderAll')
   else{
    const badge=gateLetter(m)?gateBadge(m):icon(m.order||'auto')
    button.innerHTML=tag(m)+'<small>'+badge+owner(m)+(duty(m)==='dutyOff'?'':icon(duty(m)))+'</small>'
    button.setAttribute('aria-label',tag(m)+' · '+instruction(m))
   }
  }
  for(const button of orders.querySelectorAll('[data-order]')){
   const k=button.dataset.order
   button.setAttribute('aria-pressed',String(selected.every(m=>!gateLetter(m)&&(m.order||'auto')===k)))
  }
  $('#squadGates').hidden=!gateCount
  for(const button of orders.querySelectorAll('[data-gate]')){
   const i=Number(button.dataset.gate)
   button.hidden=i>=gateCount
   const n=selected.filter(m=>m.gate===i).length
   button.setAttribute('aria-pressed',n===selected.length?'true':n?'mixed':'false')
  }
  const assigned=selected.some(gateLetter)
  $('#squadGateDuty').hidden=!assigned
  $('#squadDuties').hidden=$('#squadDutyTitle').hidden=assigned
  for(const button of orders.querySelectorAll('[data-duty]')){
   button.hidden=assigned
   const n=selected.filter(m=>duty(m)===button.dataset.duty).length
   button.setAttribute('aria-pressed',n===selected.length?'true':n?'mixed':'false')
  }
 }
 function openOrders(i,keyboard){
  if(phase!=='playing'||!available(orderSeats[i])||!orderSeats[slot]?.hp||!$('#bombChoice').hidden||
   $('#hud').classList.contains('selectingWeapon')||$('dialog[open]'))return
  if(!orders.hidden&&i===target)return closeOrders()
  closeOrders();closeSignals()
  toggleGive(false)
  target=i;orderOrigin=strip.children[i]
  orderOrigin.setAttribute('aria-expanded','true')
  orders.hidden=false
  renderOrders()
  if(keyboard)orders.querySelector('[data-order]').focus({preventScroll:true})
 }
 function initOrders(){
  const combat=Object.keys(symbols)
  symbols.dutyOff='M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M8 12h8'
  // The ranking-only view can initialize before the tool icons are drawn.
  for(const key of ['trap','barricade'])symbols[key]=$('#tools [data-icon="'+key+'"] path')?.getAttribute('d')||''
  orders=document.createElement('section')
  orders.id='squadOrders';orders.hidden=true
  orders.setAttribute('role','dialog');orders.setAttribute('aria-labelledby','squadOrdersTitle')
  orders.innerHTML=`<header><b id="squadOrdersTitle"></b><kbd>C</kbd><button id="squadOrdersClose">×</button></header>
   <div id="squadTargets">${[-1,1,2,3].map(i=>`<button data-target="${i}" style="--seat:${colors[i]||'#fff'}"></button>`).join('')}</div>
   <div id="squadCommands">${combat.map(k=>`<button data-order="${k}">${icon(k)}<span></span></button>`).join('')}</div>
   <div id="squadGates" role="group" aria-labelledby="squadGateTitle">
    <b id="squadGateTitle"></b>
    ${[0,1,2].map(i=>`<button data-gate="${i}" aria-describedby="squadGateDuty">${'ABC'[i]}</button>`).join('')}
   </div>
   <div id="squadGateDuty">${icon('barricade')}<span></span></div>
   <b id="squadDutyTitle"></b>
   <div id="squadDuties" role="group" aria-labelledby="squadDutyTitle">${Object.keys(duties).map(k=>`<button data-duty="${k}">${icon(k)}<span></span></button>`).join('')}</div>`
  $('#hud').append(orders)
  $('#squadOrdersClose').onclick=()=>closeOrders(true)
  for(const button of orders.querySelectorAll('[data-target]'))button.onclick=()=>{
   if(button.hidden)return
   target=Number(button.dataset.target);renderOrders()
  }
  for(const button of orders.querySelectorAll('[data-order],[data-duty],[data-gate]'))button.onclick=e=>{
   if(orders.hidden||button.hidden)return
   const {order,duty,gate}=button.dataset
   if(api.order(target,order||duty||'gate'+'ABC'[gate]))closeOrders(!e.detail)
  }
  strip.onclick=e=>{
   const el=e.target.closest('.cpu[role=button]')
   if(el)openOrders(Number(el.dataset.slot),!e.detail)
  }
  // While choosing, an empty part of the HUD catches taps before they
  // reach the game canvas, where a tap would fire or start the joystick.
  addEventListener('click',e=>{
   if(!orders.hidden&&!orders.contains(e.target)&&!strip.contains(e.target))closeOrders()
  },true)
  addEventListener('keydown',e=>{
   if(phase!=='playing'||e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return
   if(e.code==='KeyC'&&orderSeats.some(available)&&orderSeats[slot]?.hp){
    e.preventDefault();e.stopImmediatePropagation()
    if(!e.repeat)orders.hidden?openOrders(orderSeats.findIndex(available),true):closeOrders(true)
   }else if(!orders.hidden&&e.code==='Escape'){
    e.preventDefault();e.stopImmediatePropagation();closeOrders(true)
   }else if(e.code==='Enter'||e.code==='Space'){
    if(orders.contains(e.target))e.stopImmediatePropagation()
    else if(e.target.matches?.('#squadStrip .cpu[role=button]')){
     e.preventDefault();e.stopImmediatePropagation()
     if(!e.repeat)openOrders(Number(e.target.dataset.slot),true)
    }
   }
  },true)
 }
 const allow=()=>permit?.getAttribute('aria-pressed')==='true'
 function dropStatus(state){
  if(!drop)return
  const key={waiting:'dropWait',open:'dropOpen',failed:'dropFail'}[state]
  drop.hidden=!key
  drop.dataset.state=state
  if(!key)return
  drop.querySelector('span').textContent=tr(key)
  drop.title=tr(key)+' · '+tr(state==='failed'?'close':'dropStop')
  drop.setAttribute('aria-label',drop.title)
 }
 function offer(code){
  if(!api||phase&&phase!=='squadOffer')return
  offered=/^[0-9a-f]{32}$/i.test(code)?code:null
  if(!offered&&!allow())return
  $('#squadDropJoin').hidden=!offered
  $('#squadDropExplain').hidden=!allow()
  const playSolo=$('#squadSolo')
  playSolo.classList.toggle('primary',!offered)
  playSolo.textContent=tr(allow()?'soloOpen':'solo')
  show('squadOffer',offered?'found':'allow')
 }
 const items=ZGame.gifts
 const firearms=Object.keys(ZGame.guns)
 function toggleGive(expand){
  supplies.hidden=!expand
  give.setAttribute('aria-expanded',String(expand))
 }
 function watchWaiting(){
  const badge=$('#squadWaiting')
  let timer,request,count=null
  function render(){
   badge.textContent=count==null?'—':tr('waitingCount').replace('{n}',count)
   badge.classList.toggle('available',count>0)
  }
  function stop(){
   clearTimeout(timer)
   request?.abort();request=null
  }
  async function refresh(){
   stop()
   if(document.hidden||document.body.dataset.mode!=='intro'||box.open){
    liveOffer=null;count=null;render();return
   }
   const current=request=new AbortController()
   let candidate=null
   const total=await ZCoopNet.waiting({signal:current.signal,onDropin:code=>{candidate=code}})
   if(current.signal.aborted)return
   liveOffer=candidate
   count=total;render()
   timer=setTimeout(refresh,15000)
  }
  const observer=new MutationObserver(refresh)
  observer.observe(document.body,{attributeFilter:['data-mode']})
  observer.observe(box,{attributeFilter:['open']})
  document.addEventListener('visibilitychange',refresh)
  addEventListener('pagehide',stop)
  addEventListener('pageshow',e=>{if(e.persisted)refresh()})
  addEventListener('zlanguagechange',render)
  render();refresh()
 }
 function init(handlers){
  if(api||window.ZAssets||location.protocol==='file:')return
  api=handlers
  try{
   localName=createZScores().nickname(localStorage.getItem(nameKey)||'')||''
   const saved=localStorage.getItem(rankKey)
   if(localName&&(saved==='1'||saved==='0'))listed=saved==='1'
  }catch{}
  open=document.createElement('button');open.id='squadOpen'
  open.innerHTML=group+'<span><b></b><small id="squadWaiting"></small></span>'
  $('#help').before(open)
  open.parentNode.classList.add('withSquad')
  permit=document.createElement('button');permit.id='squadAllow'
  permit.setAttribute('aria-pressed','false')
  permit.onclick=()=>permit.setAttribute('aria-pressed',String(!allow()))
  open.parentNode.before(permit)
  drop=document.createElement('button');drop.id='squadDrop';dropStatus('off')
  drop.innerHTML=group+'<span></span><b aria-hidden="true">×</b>'
  drop.onclick=()=>{dropStatus('off');api.stopDrop()}
  $('#hud').append(drop)
  leave=document.createElement('button');leave.id='squadLeave';leave.hidden=true
  leave.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M10 4H3v16h7M9 12h12M16 7l5 5-5 5"/></svg>'
  // Reuse the exit button so the waiting count never covers the radar or controls.
  waveBack=document.createElement('span');waveBack.id='waveBack';waveBack.hidden=true
  leave.append(waveBack)
  waveAlert=document.createElement('div');waveAlert.id='waveAlert';waveAlert.hidden=true
  waveAlert.setAttribute('role','status')
  $('#hud').append(waveAlert)
  $('#pause').after(leave)
  strip=document.createElement('div');strip.id='squadStrip';strip.hidden=true
  strip.innerHTML=slots.map(i=>'<span role="img" style="--seat:'+colors[i]+'">'+(i+1)+'</span>').join('')
  $('#objective').prepend(strip)
  initOrders()
  initSignals()
  watch=document.createElement('div');watch.id='squadWatch';watch.hidden=true
  watch.innerHTML=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M1 12Q12-4 23 12Q12 28 1 12Z"/><circle cx="12" cy="12" r="4"/></svg>
   <div><strong></strong><small></small></div>
   <button id="squadDeadLeave" aria-haspopup="dialog" aria-controls="squadLobby"><span></span></button>`
  deadLeave=watch.querySelector('button')
  deadLeave.prepend(leave.firstChild.cloneNode(true))
  deadLeave.onclick=()=>{if(!watch.hidden&&phase==='playing')leave.click()}
  aid=document.createElement('div');aid.id='squadAid';aid.hidden=true
  $('#goal').after(aid)
  trade=document.createElement('div');trade.id='squadTrade';trade.hidden=true
  trade.innerHTML='<button id="squadGive" aria-controls="squadSupplies" aria-expanded="false"><span></span><b></b></button><div id="squadSupplies" hidden></div>'
  sync=document.createElement('div');sync.id='squadSync';sync.hidden=true
  sync.setAttribute('role','status')
  casualties=document.createElement('div');casualties.id='squadCasualties'
  $('#hud').append(casualties,watch,trade,sync)
  give=$('#squadGive');supplies=$('#squadSupplies')
  give.onclick=()=>toggleGive(supplies.hidden)
  for(const key of Object.keys(items)){
   const b=document.createElement('button')
   b.dataset.give=key
   const weapon=firearms.find(id=>ZGame.guns[id].ammo===key)
   const icon=weapon?$('#armory [data-equip="'+weapon+'"] svg'):$('[data-icon='+(key==='meal'?'food':key)+']')
   if(weapon)b.className='giveAmmo'
   b.append(icon.cloneNode(true),document.createElement('b'))
   b.onclick=()=>{
    if(phase!=='playing'||trade.hidden||supplies.hidden||b.disabled)return
    if(!weapon)toggleGive(false)
    api.give(Number(give.dataset.slot),key)
   }
   supplies.append(b)
  }
  addEventListener('pointerdown',e=>{if(!supplies.hidden&&!trade.contains(e.target))toggleGive(false)},true)
  box=document.createElement('dialog');box.id='squadLobby'
  box.setAttribute('aria-labelledby','squadTitle')
  const connection=id=>`<details class="squadConnection"><summary><span data-squad="connection"></span>${id==='squadNotice'?'':' · '}${relayed?'TURN':'P2P'}</summary><p id="${id}" data-squad="notice"></p></details>`
  const chip='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><rect x="5" y="5" width="14" height="14" rx="2"/><path d="M9 9h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3M19 9h3m-3 6h3"/></svg>'
  const guideIcon=d=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`
  const basics=`<div class="squadBasics">
    <div>${guideIcon('M2 9l5-4 5 4 5-4 5 4M2 14l5-4 5 4 5-4 5 4M2 19l5-4 5 4 5-4 5 4')}<div><b data-squad="waveHeading"></b><p data-squad="guideWave"></p></div></div>
    <div>${guideIcon('M14 3h-4v7H3v4h7v7h4v-7h7v-4h-7z')}<div><b data-squad="rescueHeading"></b><p data-squad="guideRescue"></p></div></div>
   </div>`
  // One portrait sheet rendered from actors.js. Overlap the five text
  // panels so picking a different boss never moves the join controls.
  const bosses=['howler','charger','spitter','guard','hound']
  const dossier=prefix=>`<div class="bossGuide">
    ${prefix==='intro'?'<h3 data-squad="eliteHelp"></h3>':''}
    <div class="bossPicker" role="group">
     ${bosses.map((kind,i)=>`<button type="button" data-boss="${kind}" aria-pressed="${i===0}" aria-controls="${prefix}-${kind}" style="--portrait:${i*25}%"></button>`).join('')}
    </div>
    <div class="bossReadout" aria-live="polite" aria-atomic="true">
     ${bosses.map((kind,i)=>`<div id="${prefix}-${kind}" aria-hidden="${i!==0}">
      <b data-squad="${kind}Name"></b>
      <p data-squad="${kind}Cue"></p>
      <p class="bossTactic"><strong data-squad="tacticHeading"></strong><span data-squad="${kind}Tactic"></span></p>
     </div>`).join('')}
    </div>
   </div>`
  const metrics=prefix=>`<div class="waveMetrics">
    <span data-squad="waveScore"></span><b id="${prefix}Score"></b>
    <span data-squad="waveCleared"></span><b id="${prefix}Cleared"></b>
    <span data-squad="teamKills"></span><b id="${prefix}Kills"></b></div>`
  box.innerHTML=`<header>${group}<b>co-op / 2–4</b>
    <button id="squadNameEdit" hidden><span></span>${guideIcon('M4 15 16 3l5 5L9 20l-6 1zM13 6l5 5')}</button>
    <button id="squadCancel">×</button></header>
   <h2 id="squadTitle"></h2>
   <p id="squadError" role="alert" hidden></p>
   <section id="squadNamePrompt" hidden>
    <form id="squadNameForm" novalidate>
     <input id="squadNameInput" type="text" required aria-describedby="squadNameHint squadNameError" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="done" dir="auto">
     <p id="squadNameHint" data-squad="nameHint"></p>
     <label class="squadNameConsent"><input id="squadNameRank" type="checkbox"><span data-squad="publicName"></span></label>
     <p id="squadNameError" role="alert" data-squad="badName" hidden></p>
     <div class="squadActions"><button type="button" id="squadNameBack" data-squad="back"></button><button type="submit" id="squadNameSave" class="primary"></button></div>
    </form>
   </section>
   <section id="squadOffer" hidden>
    <p><span id="squadDropExplain" data-squad="dropExplain"></span> <span data-squad="dropRules"></span></p>
    ${basics}
    <details class="squadConnection roomGuide"><summary data-squad="eliteHelp"></summary>${dossier('offer')}</details>
    ${connection('squadDropNotice')}
    <div class="squadActions">
     <button class="primary" id="squadDropJoin" data-squad="dropJoin" aria-describedby="squadDropNotice"></button>
     <button id="squadSolo" aria-describedby="squadDropNotice"></button>
    </div>
   </section>
   <section id="squadIntro">
    ${connection('squadNotice')}
    <div class="squadChoices">
     <button id="squadJoin" data-squad="join" hidden></button>
     <button id="squadRetry" data-squad="retry" hidden></button>
     <button id="squadPublic">${guideIcon('M3 6h3c5 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3c2 0 3.4-1.8 4.5-3.6m3-4.8C15 7 16 6 18 6h3m-3-3 3 3-3 3')}<span data-squad="public"></span></button>
     <button id="squadHost">${guideIcon('M15 20v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M12 6.5a3.5 3.5 0 1 0-7 0 3.5 3.5 0 1 0 7 0M19 7v7m-3.5-3.5h7')}<span data-squad="host"></span></button>
     <button id="squadCpu" class="cpuAction" aria-controls="squadCpuOptions">${chip}<span><b data-squad="cpu"></b></span></button>
    </div>
    <div class="briefing">${basics}${dossier('intro')}</div>
   </section>
   <section id="squadCpuOptions" hidden>
    <button id="squadCpuLocal" class="cpuAction">${chip}<span><b data-squad="cpuLocal"></b><small data-squad="cpuLocalTip"></small></span></button>
    <button id="squadCpuWait" class="cpuAction" aria-describedby="squadCpuNotice">${group}<span><b data-squad="cpuWait"></b><small data-squad="cpuWaitTip"></small></span></button>
    ${connection('squadCpuNotice')}
    <button id="squadCpuBack" data-squad="back"></button>
   </section>
   <section id="squadRoom" hidden>
    <div id="squadRoster" hidden>${slots.map(i=>'<div style="--seat:'+colors[i]+'"><b>0'+(i+1)+'</b><span></span></div>').join('')}</div>
    <p id="squadMessage" role="status"></p>
    <button id="squadCopy" data-squad="copy" hidden></button>
    <input id="squadLink" type="text" dir="ltr" readonly hidden>
    <div class="squadActions"><button id="squadBack"></button><button id="squadStart" class="primary" data-squad="go" hidden></button></div>
    <button id="squadFill" class="cpuAction" hidden>${chip}<span><b></b><small data-squad="cpuRank"></small></span></button>
    <button id="squadTrain" class="waveAction" hidden>${chip}<span><b data-squad="waveWait"></b><small data-squad="waveWaitTip"></small></span></button>
    <button id="waveSummary" hidden></button>
    <details class="squadConnection roomGuide"><summary data-squad="eliteHelp"></summary>${dossier('room')}</details>
   </section>
   <section id="waveConfirm" hidden>
    <p data-squad="waveSave"></p>
    <div class="squadActions"><button id="waveStay" data-squad="waveContinue"></button><button class="primary" id="waveStop"></button></div>
   </section>
   <section id="waveResult" hidden>
    ${metrics('wave')}
    <button id="waveRank" data-squad="cpuRank"></button>
    <div class="squadActions">
     <button id="waveHome" data-squad="home"></button>
     <button id="waveRetry" data-squad="waveRetry"></button>
     <button id="waveRoom" class="primary"></button>
    </div>
   </section>
   <section id="squadConfirm" hidden>
    <p data-squad="leaveHost"></p>
    <button id="squadLock" data-squad="dropStop" hidden></button>
    <div class="squadActions"><button id="squadStay" data-squad="back"></button><button id="squadExit" data-squad="leave"></button></div>
   </section>
   <section id="squadResult" hidden>
    ${metrics('squad')}
    <ol id="squadTallies" hidden></ol>
    <button class="primary" id="squadHome" data-squad="home"></button>
   </section>`
  document.body.append(box)
  for(const picker of box.querySelectorAll('.bossPicker')){
   picker.onclick=e=>{
    const choice=e.target.closest('[data-boss]')
    if(!choice)return
    for(const b of picker.children){
     b.setAttribute('aria-pressed',String(b===choice))
     document.getElementById(b.getAttribute('aria-controls')).setAttribute('aria-hidden',String(b!==choice))
    }
   }
  }
  function labels(){
   nameEditor()
   open.querySelector('b').textContent=tr('title')
   permit.textContent=tr('allow')
   dropStatus(drop.dataset.state)
   if(waveCount===null)leave.setAttribute('aria-label',leave.title=tr('leave'))
   else trainingRoster(waveCount)
   $('#help').title=tr('help')
   $('#squadCancel').setAttribute('aria-label',tr('close'))
   $('#squadLink').setAttribute('aria-label',tr('copy'))
   $('#squadOrdersTitle').textContent=tr('orders')
   $('#squadGateTitle').textContent=tr('guardGate')
   $('#squadGateDuty span').textContent=tr('gateDuty')
   for(const b of orders.querySelectorAll('[data-gate]'))b.setAttribute('aria-label',tr('guardGate')+' '+b.textContent)
   $('#squadDutyTitle').textContent=tr('breakDuty')
   $('#squadSignalsTitle').textContent=tr('signals')
   signalButton.title=tr('signals')+' (T)'
   signalButton.setAttribute('aria-label',tr('signals'))
   $('#squadSignalsClose').setAttribute('aria-label',tr('close'))
   for(const b of signals.querySelectorAll('[data-signal]'))b.querySelector('span').textContent=tr('sig'+b.dataset.signal)
   $('#squadOrdersClose').setAttribute('aria-label',tr('close'))
   for(const b of orders.querySelectorAll('[data-order]'))b.lastChild.textContent=tr(b.dataset.order)
   for(const b of orders.querySelectorAll('[data-duty]'))b.lastChild.textContent=tr(duties[b.dataset.duty])
   for(const el of onlineChoices())el.setAttribute('aria-describedby','squadNotice')
   for(const picker of box.querySelectorAll('.bossPicker')){
    picker.setAttribute('aria-label',tr('eliteHelp'))
    for(const b of picker.children)b.setAttribute('aria-label',b.title=tr(b.dataset.boss+'Name'))
   }
   for(const el of box.querySelectorAll('[data-squad]'))el.textContent=tr(el.dataset.squad)
   give.firstChild.textContent=tr('give')
   for(const b of supplies.children)b.title=tr(items[b.dataset.give])
   last=''
  }
  labels();addEventListener('zlanguagechange',labels)
  watchWaiting()
  $('#squadNameForm').onsubmit=e=>{e.preventDefault();finishName(true)}
  $('#squadNameBack').onclick=()=>finishName(false)
  $('#squadNameEdit').onclick=()=>askName()
  $('#squadNameInput').oninput=e=>{
   $('#squadNameError').hidden=true
   e.target.setAttribute('aria-invalid','false')
  }
  open.onclick=()=>choose()
  $('#squadDropJoin').onclick=()=>{
   if(phase==='squadOffer'&&offered)connect('join',offered)
  }
  $('#squadSolo').onclick=function enterSolo(){
   if(phase!=='squadOffer')return
   if(allow()&&needsName())return askName(enterSolo)
   phase='';offered=null;box.close()
   api.solo(allow())
  }
  $('#squadHost').onclick=()=>connect('private')
  $('#squadPublic').onclick=()=>connect('public')
  $('#squadRetry').onclick=()=>{
   if(phase==='squadIntro'&&request&&!$('#squadRetry').hidden)connect(request.mode,request.code,request.cpuWait)
  }
  $('#squadStart').onclick=()=>{$('#squadStart').disabled=true;api.start()}
  $('#squadCpu').onclick=()=>{
   if(phase!=='squadIntro')return
   show('squadCpuOptions','cpu')
   $('#squadCpuLocal').focus({preventScroll:true})
  }
  $('#squadCpuLocal').onclick=()=>{if(phase==='squadCpuOptions')api.cpu()}
  $('#squadCpuWait').onclick=()=>{
   if(phase==='squadCpuOptions'&&!$('#squadCpuWait').disabled)connect('public',undefined,true)
  }
  $('#squadCpuBack').onclick=cancel
  $('#squadTrain').onclick=()=>{if(phase==='squadRoom'&&!$('#squadTrain').hidden)api.train()}
  $('#waveStop').onclick=()=>{if(phase==='waveConfirm')api.stopTraining()}
  $('#waveStay').onclick=()=>{phase='playing';last='';box.close()}
  $('#waveRank').onclick=$('#waveSummary').onclick=()=>ZTeamRank.openCpu()
  $('#waveRetry').onclick=()=>{if(phase==='waveResult')api.train()}
  $('#waveRoom').onclick=()=>{if(phase==='waveResult'&&waveCount)api.backToRoom()}
  $('#waveHome').onclick=()=>{if(phase==='waveResult'&&!waveCount)api.leave()}
  $('#squadFill').onclick=()=>{
   if(phase==='squadRoom'&&slot===0&&!$('#squadFill').hidden)api.cpu()
  }
  $('#squadCopy').onclick=copyLink
  $('#squadLink').onclick=e=>e.target.select()
  $('#squadLock').onclick=()=>{api.stopDrop();play()}
  leave.onclick=()=>{
   confirmWhileDown=!watch.hidden
   if(waveCount!==null){show('waveConfirm','waveAsk');return}
   $('#squadStay').textContent=tr(confirmWhileDown?'keepWatching':'back')
   $('#squadLock').hidden=!api.accepting()
   $('#squadConfirm p').hidden=slot!==0||!humanPeers
   show('squadConfirm','leaveAsk')
  }
  $('#squadExit').onclick=$('#squadHome').onclick=$('#squadBack').onclick=()=>api.leave()
  $('#squadStay').onclick=play
  function cancel(){
   if(phase==='squadNamePrompt')finishName(false)
   else if(phase==='squadCpuOptions'){
    show('squadIntro')
    $('#squadCpu').focus()
   }else if(phase==='waveConfirm')$('#waveStay').click()
   else if(phase==='waveResult')waveCount?api.backToRoom():api.leave()
   else if(phase==='squadConfirm')play()
   else if(phase==='squadOffer'){phase='';offered=null;box.close()}
   else if(phase==='squadIntro'&&!request)reset()
   else api.leave()
  }
  $('#squadCancel').onclick=cancel
  box.oncancel=e=>{e.preventDefault();cancel()}
  addEventListener('keydown',e=>{
   if(box.open)e.stopImmediatePropagation()
   if(!supplies.hidden&&e.code==='Escape'){e.preventDefault();e.stopImmediatePropagation();toggleGive(false);give.focus()}
  },true)
  const handleLink=()=>{
   if(invite()&&!phase&&document.body.dataset.mode==='intro'&&!$('dialog[open]'))choose()
  }
  addEventListener('hashchange',handleLink);handleLink()
 }
 function show(id,title='title'){
  closeOrders();clearSignals()
  phase=id
  nameEditor()
  for(const el of box.querySelectorAll('section'))el.hidden=el.id!==id
  box.dataset.screen=id
  if(id==='squadIntro')$('#squadIntro .squadConnection').open=false
  $('#squadTitle').textContent=tr(title)
  $('#squadError').hidden=true
  if(!box.open)box.showModal()
  box.scrollTop=0
 }
 function onlineChoices(){return box.querySelectorAll('#squadIntro .squadChoices button:not(#squadCpu)')}
 function choose(key){
  const retry=$('#squadRetry')
  const link=invite(),sameInvite=request?.mode==='join'&&link===request.code
  retry.hidden=!request||!['authFailed','authNetwork','busy','roomBusy','noAnswer','timeout','p2p','relay','relayService','relayPath','relayHandshake','network','connect','full'].includes(key)||
   request.mode==='join'&&!!link&&!sameInvite
  const join=$('#squadJoin'),active=!link&&!key&&liveOffer
  join.hidden=!active&&(!link||sameInvite||!!key&&!request)
  join.dataset.squad=active?'dropJoin':'join'
  join.textContent=tr(join.dataset.squad)
  join.onclick=()=>connect('join',link||active)
  const primary=!join.hidden?join:!retry.hidden?retry:$('#squadPublic')
  for(const el of [join,retry,$('#squadPublic')])el.classList.toggle('primary',el===primary)
  for(const el of onlineChoices())el.disabled=key==='unsupported'
  const wait=$('#squadCpuWait')
  wait.disabled=key==='unsupported'||typeof RTCPeerConnection==='undefined'
  const tip=wait.querySelector('small')
  tip.dataset.squad=wait.disabled?'unsupported':'cpuWaitTip'
  tip.textContent=tr(tip.dataset.squad)
  show('squadIntro')
  if(key){$('#squadError').hidden=false;$('#squadError').textContent=tr(key)}
 }
 function connect(mode,link,cpuWait=false){
  const code=mode==='join'?link||invite():undefined
  if(mode==='join'&&!code)return choose('expired')
  if(needsName())return askName(()=>connect(mode,code,cpuWait))
  request={mode,code}
  if(mode==='public'&&cpuWait)request.cpuWait=true
  $('#waveSummary').hidden=true
  clearTimeout(copyTimer)
  for(const id of ['Roster','Copy','Link','Start','Fill','Train'])$('#squad'+id).hidden=true
  $('#squadMessage').textContent=tr(mode==='public'?'find':'progress')
  $('#squadBack').textContent=tr('cancel')
  if(!request.cpuWait)show('squadRoom')
  api.connect(request)
 }
 function waitHost(){
  if(phase==='squadRoom'&&$('#squadRoster').hidden&&request?.mode!=='private')
   $('#squadMessage').textContent=tr('waitHost')
 }
 function relaying(){
  if(phase==='squadRoom'&&$('#squadRoster').hidden&&['join','public'].includes(request?.mode))
   $('#squadMessage').textContent=tr('relaying')
 }
 function lobby({slot:me,code,slots:present,isPublic,names=[]}){
  if(!api||phase!=='squadRoom')return
  slot=me
  const leader=slot===0,count=present.length
  const roster=$('#squadRoster')
  roster.hidden=false
  $('#squadTrain').hidden=false
  for(const i of slots){
   const seat=roster.children[i],connected=present.includes(i)
   seat.classList.toggle('occupied',connected)
   seat.classList.toggle('own',slot===i)
   const role=tr(i===slot?'you':i?'member':'leader')
   const name=i===slot?playerName():names[i]
   seat.lastChild.textContent=connected?name||role:'—'
   seat.title=connected?role+(name?' · '+name:''):''
  }
  $('#squadMessage').textContent=count+' / 4　'+tr(!leader?'wait':isPublic&&count===1?'find':'ready')
  $('#squadBack').textContent=tr('leave')
  const start=$('#squadStart')
  start.hidden=!leader;start.disabled=count<2||count>4
  const fill=$('#squadFill')
  fill.hidden=!leader||count<1||count>=slots.length
  if(!fill.hidden)fill.querySelector('b').textContent=tr('cpuFill').replace('{n}',slots.length-count)
  const copy=$('#squadCopy'),link=$('#squadLink')
  copy.hidden=isPublic||!leader||!/^[0-9a-f]{32}$/i.test(code)
  if(!copy.hidden){
   const url=location.origin+location.pathname+'#squad='+code
   if(url!==link.value){link.value=url;copy.textContent=tr('copy');link.hidden=true}
  }
 }
 async function copyLink(){
  const button=$('#squadCopy'),link=$('#squadLink'),requestAtClick=request
  api.refresh?.()
  clearTimeout(copyTimer)
  try{
   await navigator.clipboard.writeText(link.value)
   if(phase!=='squadRoom'||request!==requestAtClick)return
   button.textContent=tr('copied')
   copyTimer=setTimeout(()=>{button.textContent=tr('copy')},2000)
  }catch{
   if(phase!=='squadRoom'||request!==requestAtClick)return
   link.hidden=false;button.textContent=tr('manual')
   link.focus();link.select()
  }
 }
 // A waiting player can be in combat, considering a return, or viewing
 // results when the host starts. Exit each of these paths the same way.
 function endTraining(){
  if(waveCount===null&&$('#waveSummary').hidden)return
  $('#teamRanking[open]')?.close()
  clearTimeout(alertTimer)
  waveBack.hidden=waveAlert.hidden=$('#waveSummary').hidden=true
  waveCount=null
  leave.setAttribute('aria-label',leave.title=tr('leave'))
  hideHud()
 }
 function training(count,searching=false){
  play()
  trainingRoster(count,searching)
 }
 function trainingRoster(count,searching=false){
  if(phase==='squadRoom')return
  const joined=waveCount!==null&&count>1&&count>waveCount
  waveCount=count
  waveBack.hidden=false
  deadLeave.lastChild.textContent=waveBack.textContent=searching?tr('dropWait'):count?tr('waveLobby'):tr('waveEnd')
  if(count){
   const badge=document.createElement('b')
   badge.textContent=count+'/4'
   waveBack.append(badge)
  }
  waveBack.classList.toggle('ready',count>1)
  const label=count?tr('waveRoom')+' · '+count+'/4':tr('waveFinish')
  leave.setAttribute('aria-label',leave.title=label)
  $('#waveStop').textContent=label
  $('#waveRoom').textContent=label
  $('#waveRoom').hidden=!count
  $('#waveHome').hidden=!!count
  $('#waveRetry').classList.toggle('primary',!count)
  clearTimeout(alertTimer)
  waveAlert.hidden=!joined||phase!=='playing'
  if(!waveAlert.hidden){
   waveAlert.textContent=tr('waveJoined')+' · '+count+'/4'
   alertTimer=setTimeout(()=>{waveAlert.hidden=true},4000)
  }
 }
 function showMetrics(prefix,{score,waves,kills}){
  $('#'+prefix+'Score').textContent=score.toLocaleString(ZLang.code)+' PT'
  $('#'+prefix+'Cleared').textContent=waves
  $('#'+prefix+'Kills').textContent=kills
 }
 function waveResult(row,count){
  hideHud()
  show('waveResult','waveResults')
  trainingRoster(count)
  showMetrics('wave',row)
 }
 function returnToRoom(row){
  endTraining()
  show('squadRoom')
  if(!row)return
  const summary=$('#waveSummary')
  summary.textContent=tr('cpuRank')+' · '+row.waves+' WAVE · '+row.score.toLocaleString(ZLang.code)+' PT →'
  summary.hidden=false
 }
 function play(){
  if(!api)return
  endTraining()
  deadLeave.lastChild.textContent=tr('leave')
  dropStatus('off');offered=request=null;clearTimeout(copyTimer)
  phase='playing';last='';box.close()
  leave.hidden=strip.hidden=false
  document.body.classList.add('squadLive')
 }
 // The armory updates before the squad HUD, including its localized weapon names.
 function showAmmo(el,p){
  const weapon=firearms.includes(p.weapon)?p.weapon:'axe'
  const card=id=>$('#armory [data-equip="'+id+'"]')
  const name=id=>card(id)?.querySelector('span')?.textContent||id
  const stock=id=>Math.max(0,Math.floor(p[ZGame.guns[id].ammo]||0))
  const total=firearms.reduce((n,id)=>n+stock(id),0)
  const count=weapon==='axe'?total:stock(weapon)
  const icon=card(weapon)?.querySelector('svg')
  if(icon)el.append(icon.cloneNode(true))
  const ammo=document.createElement('small')
  ammo.className='squadAmmo'+(count===0?' empty':'')
  ammo.dataset.weapon=weapon
  ammo.dataset.total=total
  ammo.textContent=count
  el.append(ammo)
  el.title+=' · '+[name(weapon),tr('ammoTotal')+' '+total,...firearms.map(id=>name(id)+' '+stock(id))].join(' · ')
 }
 function killCount(n){
  const row=document.createElement('small')
  row.className='squadKills'
  const icon=$('#status [data-icon="kills"] svg').cloneNode(true)
  row.append(icon,String(n))
  row.setAttribute('aria-label',tr('kills')+' '+n)
  return row
 }
 const pct=p=>Math.floor((p.rescue||0)*100)
 const injectionTime=p=>Math.ceil((1-p.rescue)*ZGame.REVIVE_SECONDS)+'s · '+pct(p)+'%'
 function casualtyMarker(slot){
  const el=document.createElement('div')
  el.className='casualty';el.dataset.slot=slot
  el.style.setProperty('--seat',colors[slot])
  el.setAttribute('role','group')
  el.innerHTML='<div class="casualtyInfo"><i aria-hidden="true"></i><b></b><span class="casualtyMeters"></span><span class="casualtyTime"></span></div><button type="button" class="casualtyRevive" hidden><span></span><small></small></button><span class="casualtyLink" aria-hidden="true"></span><span class="casualtyArrow" aria-hidden="true"></span>'
  const button=el.querySelector('button')
  button.prepend($('#vaccine svg').cloneNode(true))
  // Never retarget a tap when two downed players are next to one another.
  button.onclick=()=>{
   if(phase==='playing'&&button.isConnected&&!button.hidden&&!button.disabled)api.revive(slot)
  }
  casualties.append(el)
  return el
 }
 // Reproject on every frame. The camera and the rescuer move even when the
 // squad strip, HP and countdown labels do not change.
 function locateCasualties(seats,self,syncing){
  if(!casualties.childElementCount&&!seats.some(m=>m?.down))return
  const targets=self?.hp>0&&!self.down&&phase==='playing'
   ?seats.filter(m=>m?.down&&m!==self&&!m.feral&&!m.eliminated):[]
  for(const el of Array.from(casualties.children)){
   if(!targets.some(m=>m.slot===+el.dataset.slot))el.remove()
  }
  if(!targets.length)return
  const box=casualties.getBoundingClientRect(),reserved=[]
  // Keep the arrow and badge inside the unobstructed part of the HUD.
  const projected=targets.map(m=>({
   m,point:api.pointAt?.(m),near:Math.abs(self.y-m.y)<=1&&ZGame.dist(self,m)<=2
  })).sort((a,b)=>Number(b.near)-Number(a.near)||(a.point?.x??0)-(b.point?.x??0))
  // Three nearby patients can fill a small phone. Align their buttons
  // left to right in world projection order so all three stay tappable.
  const row=projected[2]?.near&&box.width>=264
  const width=row?Math.min(104,Math.floor((box.width-12)/3)):104,xMax=Math.max(0,box.width-width)
  const clamp=(v,max)=>Math.min(max,Math.max(0,v))
  const rowStart=row?clamp((projected[1].point?.x??.5)*innerWidth-box.left-width*1.5-6,xMax-2*(width+6)):0
  // Reserve the local player's silhouette and the actual touch targets. The
  // lamp and action buttons move between portrait and landscape layouts.
  const reserve=(x,y,w,h,gap,cost=1e4)=>{
   const l=x-width-gap,r=x+w+gap,t=y-gap,b=y+h+gap
   if(r>0&&l<xMax&&b>0&&t<box.height)reserved.push({l,r,t,b,cost})
  }
  const center=api.pointAt?.(self)
  if(center)reserve(center.x*innerWidth-box.left-24,center.y*innerHeight-box.top-44,48,78,5)
  for(const el of [trade,$('#map'),$('#lampDock'),$('#interact'),$('#tools'),$('#fight'),$('#waveSupply')]){
   const r=el?.getBoundingClientRect()
   if(r?.width)reserve(r.left-box.left,r.top-box.top,r.width,r.height,7,1e5)
  }
  for(const {point} of projected){
   if(point)reserve(point.x*innerWidth-box.left-26,point.y*innerHeight-box.top-18,52,74,5)
  }
  for(const [index,{m,point,near}] of projected.entries()){
   const el=casualties.querySelector('[data-slot="'+m.slot+'"]')||casualtyMarker(m.slot)
   const height=near?68:24,yMax=Math.max(0,box.height-height)
   const dx=m.x-self.x,dz=m.z-self.z
   // A point behind the camera has no screen projection. The map is north up.
   const scale=Math.min(xMax/(2*Math.abs(dx)||1e-6),yMax/(2*Math.abs(dz)||1e-6))
   const px=point?point.x*innerWidth-box.left-width/2:xMax/2+dx*scale
   const py=point?point.y*innerHeight-box.top-height-24:yMax/2+dz*scale
   let x=row?rowStart+index*(width+6):clamp(px,xMax),y=clamp(py,yMax)
   const edge=!point||!near&&(x!==px||y!==py)
   // Test only the nearest free boundaries. Prefer the correct edge and
   // never stack two badges on top of each other, even on tiny viewports.
   const penalty=(a,b)=>{
    let cost=0
    for(const p of reserved)if(a>p.l&&a<p.r&&b>p.t-height&&b<p.b)cost+=p.cost
    return cost
   }
   if(penalty(x,y)){
    let best=Infinity
    const ys=[y,0,yMax,...reserved.flatMap(p=>[p.t-height,p.b])]
    const xs=row?[x]:[x,0,xMax,...reserved.flatMap(p=>[p.l,p.r])]
    for(const a of xs){
     if(a<0||a>xMax)continue
     for(const b of ys){
      if(b<0||b>yMax)continue
      // If overhead space is occupied, prefer a nearby spot below the
      // patient to a distant label on the other side of a teammate.
      const d=(near?Math.hypot(1.7*(a-px),b-py-height/2-16):Math.hypot(a-px,b-py))+penalty(a,b)
      if(d<best){best=d;x=a;y=b}
     }
    }
   }
   reserve(x,y,width,height,6,1e7)
   const meters=Math.round(Math.hypot(dx,dz))+' m',time=m.turn>0?Math.ceil(m.turn)+'s':''
   const busy=syncing||self.reviving!=null||seats.some(q=>q?.reviving===m.slot)
   const stamp=[tag(m),meters,time,near,!!m.rescue,near&&pct(m),busy,!!self.vaccine,ZLang.code].join('|')
   if(el.dataset.stamp!==stamp){
    el.dataset.stamp=stamp
    el.querySelector('b').textContent=tag(m)
    el.querySelector('.casualtyMeters').textContent=meters
    el.querySelector('.casualtyTime').textContent=time
    const button=el.querySelector('button')
    button.hidden=!near
    if(near){
     const label=m.rescue?tr('rescue')+' '+injectionTime(m):tr(self.vaccine?'revive':'needVaccine')
     button.disabled=busy||!!m.rescue||!self.vaccine
     button.setAttribute('aria-label',button.title=tag(m)+' · '+label)
     button.querySelector('span').textContent=m.rescue?injectionTime(m):tr('vaccine')
     button.querySelector('small').textContent=m.rescue?'':self.vaccine?ZGame.REVIVE_SECONDS+'s':'×0'
     button.style.setProperty('--progress',pct(m)+'%')
    }
    el.classList.toggle('rescuing',!!m.rescue)
    el.classList.toggle('urgent',m.turn>0&&m.turn<=5&&!m.rescue)
    el.setAttribute('aria-label',[tag(m),tr(m.rescue?'rescue':'down'),meters,time&&tr('turning')+' '+time].filter(Boolean).join(' · '))
   }
   el.style.width=width+'px'
   el.style.transform='translate3d('+Math.round(x)+'px,'+Math.round(y)+'px,0)'
   // The short leader keeps each button attached to the right patient
   // even when collision avoidance moves it sideways.
   const link=el.querySelector('.casualtyLink')
   link.hidden=!near||edge
   if(!link.hidden){
    const vx=px-x,vy=py-y+height/2+18
    const gap=Math.min(width/2/Math.abs(vx||1e-6),height/2/Math.abs(vy||1e-6),1)
    link.style.width=Math.round(Math.hypot(vx,vy)*(1-gap))+'px'
    link.style.transform='translate('+Math.round(vx*gap)+'px,'+Math.round(vy*gap)+'px) rotate('+Math.atan2(vy,vx)+'rad)'
   }
   el.classList.toggle('offscreen',edge)
   if(edge){
    const angle=Math.atan2(dz,dx)
    const radius=Math.min((width/2+7)/Math.abs(Math.cos(angle)),(height/2+7)/Math.abs(Math.sin(angle)))
    el.lastChild.style.transform='rotate('+angle+'rad) translateX('+radius+'px)'
   }
  }
 }
 function hud(players,me,syncing=false,waitSeconds=0,entrances=0){
  if(!api||!['playing','squadConfirm','waveConfirm'].includes(phase))return
  refreshSignals()
  // A revive can complete while the spectator is deciding whether to leave.
  if(phase!=='playing'&&confirmWhileDown&&players.some(p=>p.slot===me&&p.hp>0)){
   $(phase==='waveConfirm'?'#waveStay':'#squadStay').click()
  }
  const seconds=syncing?Math.max(0,Math.ceil(waitSeconds)):-1
  if(seconds!==syncSeconds){
   syncSeconds=seconds
   sync.hidden=!syncing
   sync.textContent=seconds>0?tr('syncWait').replace('{n}',seconds):syncing?tr('syncing'):''
  }
  const seats=slots.map(i=>players.find(p=>p.slot===i)),self=seats[me]
  locateCasualties(seats,self,syncing)
  // Training uses its own P1 + 3 CPUs, even for a guest in another lobby seat.
  // Keep these identities while spectating, when CPU commands are disabled.
  signalSeats=seats
  const stateOf=p=>p.feral?tr('feral'):p.eliminated?tr('dead'):p.turn>0?tr('turning')+' '+Math.ceil(p.turn)+'s':tr('down')
  let friend,fallen,range=2.5,reach=2
  if(self?.hp>0)for(const p of players){
   if(p===self||Math.abs(self.y-p.y)>1)continue
   const d=Math.hypot(self.x-p.x,self.z-p.z)
   if(p.hp>0&&d<=range){friend=p;range=d}
   if(!p.down||p.feral||p.eliminated||d>reach||self.reviving!=null&&p.slot!==self.reviving)continue
   fallen=p;reach=d
  }
  const status=seats.map((p,i)=>!p?'-':p.feral?'f':p.eliminated?'x':p.down?'d'+Math.ceil(p.turn||0)+'/'+pct(p):
   i===me||p.hp<=0?p.hp:[p.hp,p.weapon,p.ammo,p.shells,p.rounds].join('/'))
  const commandable=!!self?.hp&&!syncing
  if(!orders.hidden&&(!commandable||!$('#bombChoice').hidden||$('#hud').classList.contains('selectingWeapon')))closeOrders()
  gateCount=entrances===2||entrances===3?entrances:0
  const orderState=seats.map(m=>m?.cpu?[m.order||'auto',owner(m),duty(m),working(m),gateLetter(m)].join('/'):'')
  const next=[me,ZLang.code,gateCount,...status,...seats.map(m=>m?.kills),...seats.map(m=>m?.nickname),commandable,...orderState,
   friend?.slot,fallen?.slot,reach.toFixed(1),self?.vaccine,self?.reviving,self?.wood,self?.meal,self?.kit,
   self?.ammo,self?.shells,self?.rounds].join('|')
  if(next===last)return
  last=next;slot=me
  orderSeats=commandable?seats:[]
  renderOrders()
  humanPeers=players.some(p=>p.slot!==me&&!p.cpu)
  for(const i of slots){
   const el=strip.children[i],p=seats[i],down=p?.down>0,v=Math.ceil(p?.hp??-1)
   const canOrder=commandable&&available(p)
   const stamp=ZLang.code+'|'+(i===me)+'|'+status[i]+'|'+p?.kills+'|'+orderState[i]+'|'+!!canOrder+'|'+p?.nickname
   if(el.dataset.stamp===stamp)continue
   el.dataset.stamp=stamp
   const state=down?stateOf(p)+(p.rescue?' · '+pct(p)+'%':''):v<0?tr('offline'):!v?tr('dead'):'HP '+v
   el.textContent=p?.feral?'Z'+(i+1):p?.eliminated?'×'+(i+1):p?.turn>0?Math.ceil(p.turn)+'s':down?'✚'+(i+1):i+1
   el.style.setProperty('--hp',(down?pct(p):Math.max(0,v))+'%')
   el.className=(i===me?'own ':'')+(p?.feral?'feral':p?.eliminated?'dead':down?'down':v<0?'offline':v===0?'dead':'')
   if(p?.cpu){
    el.classList.add('cpu')
    if(!down&&!p.feral)el.textContent=''
    const name=document.createElement('strong')
    name.textContent=tag(p);el.prepend(name)
   }else if(p?.nickname&&v>0&&!down&&!p.feral){
    const label=document.createElement('strong')
    label.textContent=p.nickname
    el.append(label)
   }
   el.title=(i===me?tr('you')+' · ':'')+(p?.cpu?tag(p):i+1)+(p?.nickname?' · '+p.nickname:'')+' · '+state
   if(i!==me&&v>0&&!down&&!p.feral)showAmmo(el,p)
   if(available(p)&&gateLetter(p))el.dataset.gate=p.gate
   else delete el.dataset.gate
   if(available(p)){
    el.dataset.slot=i;el.dataset.order=p.order||'auto';el.dataset.commander=p.commander??''
    el.dataset.duty=p.duty||'none'
    el.classList.toggle('working',!!working(p))
    el.title+=' · '+instruction(p)
    el.querySelector('.squadAmmo').insertAdjacentHTML('afterbegin',gateLetter(p)?gateBadge(p):icon(working(p)||el.dataset.order))
   }else{
    delete el.dataset.slot;delete el.dataset.order;delete el.dataset.commander;delete el.dataset.duty
   }
   if(canOrder){
    el.tabIndex=0;el.setAttribute('role','button')
    el.setAttribute('aria-controls','squadOrders');el.setAttribute('aria-haspopup','dialog')
    el.setAttribute('aria-expanded',String(!orders.hidden&&el===orderOrigin))
    el.title=tr('orders')+' · '+el.title
   }else{
    el.setAttribute('role','img')
    for(const attr of ['tabindex','aria-controls','aria-haspopup','aria-expanded'])el.removeAttribute(attr)
   }
   if(p?.kills!=null){
    const row=killCount(p.kills)
    if(p.kills>Number(el.dataset.kills))row.classList.add('earned')
    el.dataset.kills=p.kills
    el.append(row)
    el.title+=' · '+tr('kills')+' '+p.kills
   }else delete el.dataset.kills
   el.setAttribute('aria-label',el.title)
  }
  watch.hidden=self?.hp>0
  watch.classList.toggle('down',self?.down>0)
  watch.classList.toggle('feral',!!self?.feral)
  if(!watch.hidden){
   const target=players.find(p=>p.hp>0&&p.reviving===me)||players.find(p=>p.hp>0)
   watch.classList.toggle('dead',!!self?.eliminated&&!self.feral)
   watch.classList.toggle('rescuing',!!self?.rescue)
   watch.querySelector('strong').textContent=self?.down?stateOf(self):tr('dead')
   watch.querySelector('small').textContent=self?.rescue?tr('rescue')+' '+injectionTime(self):target?tr('spectate')+' · '+tag(target):''
  }
  document.body.classList.toggle('squadDead',!watch.hidden)
  aid.hidden=!fallen
  trade.hidden=!!fallen||!friend
  give.hidden=!friend||!!fallen
  if(fallen){
   toggleGive(false)
   aid.textContent=tag(fallen)+' · '+reach.toFixed(1)+' m'+(self.vaccine?' · '+tr('aid'):'')
   return
  }
  // An open picker must never silently retarget a different recipient.
  if(!friend||Number(give.dataset.slot)!==friend.slot)toggleGive(false)
  if(!friend)return
  give.dataset.slot=friend.slot
  give.lastChild.textContent=tag(friend)
  trade.style.setProperty('--seat',colors[friend.slot])
  for(const b of supplies.children){
   const count=self[b.dataset.give]||0
   b.disabled=count<1
   b.lastChild.textContent=count
   b.setAttribute('aria-label',b.title+' × 1 → '+tag(friend))
  }
 }
 function hideHud(){
  closeOrders();clearSignals();orderSeats=[];signalSeats=[]
  casualties.replaceChildren()
  dropStatus('off')
  document.body.classList.remove('squadLive','squadDead')
  syncSeconds=-1
  sync.hidden=watch.hidden=strip.hidden=leave.hidden=aid.hidden=trade.hidden=true
  toggleGive(false)
 }
 function finish(_won,kills,waves,players=[],me){
  if(!api)return
  hideHud()
  show('squadResult','lost')
  showMetrics('squad',{score:waves*500+kills*100,waves,kills})
  const list=$('#squadTallies')
  list.replaceChildren()
  list.hidden=!players.length||players.some(m=>m.kills==null)
  if(list.hidden)return
  function tally(name,count,i,cpu){
   const li=document.createElement('li')
   li.style.setProperty('--seat',colors[i]||'#bed0d0')
   if(i===me){li.className='own';li.setAttribute('aria-current','true')}
   if(cpu)li.classList.add('cpu')
   li.append(name,killCount(count))
   list.append(li)
  }
  let rest=kills
  for(const m of players.slice().sort((a,b)=>a.slot-b.slot)){
   tally(m.nickname||tag(m),m.kills,m.slot,m.cpu)
   rest-=m.kills
  }
  if(rest>0)tally(tr('departed'),rest)
 }
 function error(key='connect'){
  if(!api)return
  endTraining()
  hideHud()
  if(key==='expired'&&request?.mode==='private')key='hostExpired'
  choose(key==='disconnected'?'closed':Object.hasOwn(words,key)?key:'connect')
 }
 function reset(){
  if(!api)return
  namePrompt=null
  endTraining()
  permit.setAttribute('aria-pressed','false');offered=null
  phase='';request=null;clearTimeout(copyTimer);hideHud();box.close()
  if($('#squadRanking'))$('#squadRanking').hidden=true
  $('#squadLink').value=''
 }
 return {init,lobby,playerName,rankName,play,training,trainingRoster,waveResult,returnToRoom,hud,hideHud,finish,error,reset,allow,offer,dropStatus,waitHost,relaying,showSignal}
})()
