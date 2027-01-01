// Presentation only. Opening an invite never starts a connection.
const ZSquadUI=(()=>{
 'use strict'
 const $=selector=>document.querySelector(selector)
 const slots=[0,1,2,3],colors=['#ffcf67','#58e9d3','#79beff','#ef98f3']
 const words={
  renderFailed:'画面を更新できませんでした。ゲームを再読み込みして、再度合流してください。|The game could not redraw. Reload and rejoin.|游戏画面更新失败，请刷新后重新加入。|화면을 갱신하지 못했습니다. 새로고침한 뒤 다시 참여하세요.|อัปเดตภาพเกมไม่ได้ โปรดโหลดใหม่แล้วเข้าร่วมอีกครั้ง|A imagem parou de atualizar. Recarregue o jogo e entre novamente.|El juego no pudo actualizar la imagen. Vuelve a cargarlo y únete de nuevo.',
  syncLost:'同期が途切れました。招待プレイは新しいリンクでやり直し、全員がゲーム画面を開いたままにしてください。|Sync lost. For private games use a new invite. Keep the game open on each device.|同步中断。请重新邀请，并在所有设备上保持游戏界面打开。|동기화가 중단됐습니다. 새 링크로 초대하고 모두 게임 화면을 열어 두세요.|การซิงค์หยุดลง ใช้ลิงก์เชิญใหม่และเปิดเกมค้างไว้ทุกเครื่อง|Sincronização interrompida. Use um novo convite e mantenha o jogo aberto em todos os dispositivos.|Se perdió la sincronización. Usa una invitación nueva y mantén el juego abierto en todos los dispositivos.',
  syncing:'プレイヤーと同期中…|Syncing players…|正在同步玩家…|플레이어 동기화 중…|กำลังซิงค์ผู้เล่น…|Sincronizando jogadores…|Sincronizando jugadores…',
  syncWait:'全員がゲーム画面を開くと再開します（残り{n}秒）。|Play resumes when everyone has the game open ({n}s left).|所有人回到游戏画面后继续（还剩{n}秒）。|모두 게임 화면으로 돌아오면 재개됩니다({n}초 남음).|เกมจะดำเนินต่อเมื่อทุกคนกลับมาที่หน้าเกม (เหลือ {n} วินาที)|A partida continua quando todos voltarem ao jogo (restam {n} s).|La partida se reanuda cuando todos vuelvan al juego (quedan {n} s).',
  deviceHint:'1人1台で遊んでください。|Use one device per player.|请每人使用一台设备。|한 사람당 기기 한 대를 사용하세요.|ใช้คนละเครื่องเพื่อเล่น|Use um dispositivo por jogador.|Usa un dispositivo por jugador.',
  syncLostIOS:'同期が途切れました。iPhone・iPadではアプリを切り替えるとゲームが止まることがあります。1人1台で画面を開き、新しいリンクで招待してください。|Sync lost. Switching apps on iPhone or iPad can pause the game. Keep it open on separate devices and use a new invite.|同步中断。在 iPhone 或 iPad 上切换应用可能会暂停游戏。请每人用一台设备保持游戏画面打开，并使用新邀请链接。|동기화가 끊겼습니다. iPhone이나 iPad에서 앱을 전환하면 게임이 멈출 수 있습니다. 각자 다른 기기에서 게임을 열어 두고 새 초대 링크를 사용하세요.|การซิงค์ขาดหาย การสลับแอปบน iPhone หรือ iPad อาจทำให้เกมหยุดชั่วคราว เปิดเกมค้างไว้คนละเครื่องแล้วใช้ลิงก์เชิญใหม่|Sincronização interrompida. Trocar de app no iPhone ou iPad pode pausar o jogo. Mantenham o jogo aberto em dispositivos separados e usem um novo convite.|Se perdió la sincronización. Cambiar de app en iPhone o iPad puede pausar el juego. Mantén el juego abierto en dispositivos separados y usa una nueva invitación.',
  title:'協力プレイ|Co-op|合作模式|협동 플레이|เล่นเป็นทีม|Cooperação|Cooperativo',
  allow:'途中参加を許可|Allow drop-ins|允许中途加入|도중 참가 허용|อนุญาตให้เข้าร่วมระหว่างเล่น|Permitir entradas na partida|Permitir unirse a la partida',
  found:'合流できるプレイヤーがいます|A player is open to company|有玩家可加入|합류 가능한 플레이어가 있어요|มีผู้เล่นที่คุณเข้าร่วมได้|Há uma partida aberta|Hay una partida abierta',
  dropJoin:'合流する|Join now|加入游戏|합류하기|เข้าร่วม|Entrar agora|Unirme',
  solo:'ソロで始める|Play solo|单人开始|혼자 시작|เล่นคนเดียว|Jogar solo|Jugar en solitario',
  soloOpen:'合流を許可して開始|Start with drop-ins|开放加入并开始|합류 허용 후 시작|เริ่มและเปิดให้เข้าร่วม|Iniciar com vagas abertas|Empezar y permitir entradas',
  dropExplain:'ソロで出発し、ほかのプレイヤーを募集します。合流前なら「仲間募集中」で受付を止められます。|Start solo and let other players join this run. Tap the recruitment button to stop accepting players at any time.|本局先单人出发，其他玩家可中途加入。随时点击招募按钮即可停止招募。|혼자 시작한 뒤 다른 플레이어가 합류할 수 있어요. 모집 버튼을 누르면 언제든 모집을 중지할 수 있습니다.|เริ่มเล่นคนเดียวและเปิดให้ผู้อื่นเข้าร่วมรอบนี้ แตะปุ่มรับผู้เล่นเพื่อปิดได้ทุกเมื่อ|Comece solo e permita que outros entrem nesta partida. Toque no botão de recrutamento para fechar as vagas quando quiser.|Empieza en solitario y deja que otros se unan a esta partida. Toca el botón de reclutamiento para cerrar las plazas cuando quieras.',
  dropRules:'合流後は協力プレイになります。|Joining switches the run to co-op.|玩家加入后，本局转为合作模式。|합류하면 협동 플레이로 전환됩니다.|เมื่อมีคนเข้าร่วม จะเปลี่ยนเป็นโหมดทีม|Ao entrar outro jogador, a partida passa a ser cooperativa.|Al unirse otro jugador, la partida pasa a ser cooperativa.',
  dropWait:'募集準備中|Opening…|准备中|모집 준비 중|กำลังเปิด|Abrindo…|Abriendo…',
  dropOpen:'仲間募集中|Open to join|招募中|모집 중|เปิดรับผู้เล่น|Vagas abertas|Partida abierta',
  dropFail:'募集失敗|Not open|招募失败|모집 실패|เปิดไม่สำเร็จ|Falha ao abrir|No se pudo abrir',
  dropStop:'募集を停止|Stop accepting players|停止招募|모집 중지|หยุดรับผู้เล่น|Parar de aceitar jogadores|Cerrar las plazas',
  goal:'朝5時に動ける全員で火のついた焚き火に集合。倒れた仲間の2m以内で「ワクチンで復活」を押し、3秒静止するとワクチン1本で救助できます。近くの仲間には物資を渡せます。|At 05:00, everyone still standing must gather by the lit fire. Within 2 m of a downed teammate, tap Revive and stand still for 3 seconds to use one vaccine. Stand together to share supplies.|清晨5点，所有能行动的队员都要到燃烧的篝火旁集合。靠近倒地队友至2米内，点击“用疫苗复活”并站定3秒，消耗1支疫苗救起队友。靠近队友可分享物资。|새벽 5시에 움직일 수 있는 전원이 불이 붙은 모닥불로 모이세요. 쓰러진 동료의 2m 이내에서 ‘백신으로 소생’을 누르고 3초간 멈추면 백신 1개로 구조합니다. 가까운 동료에게 물자를 건넬 수 있어요.|เวลา 05:00 ทุกคนที่ยังเดินได้ต้องมารวมกันข้างกองไฟที่ติดอยู่ เข้าใกล้เพื่อนที่ล้มในระยะ 2 ม. แตะชุบชีวิตแล้วอยู่นิ่ง 3 วินาทีเพื่อใช้วัคซีน 1 โดส ยืนใกล้กันเพื่อส่งเสบียง|Às 05:00, todos que ainda estão de pé devem se reunir junto à fogueira acesa. A até 2 m de um aliado caído, toque em Reanimar e fique parado por 3 segundos para usar uma vacina. Aproxime-se para compartilhar suprimentos.|A las 05:00, todos los que sigan en pie deben reunirse junto a la hoguera encendida. A 2 m o menos de un compañero caído, pulsa Reanimar y quédate quieto 3 segundos para usar una vacuna. Acércate para compartir suministros.',
  rules:'ホストが退出すると全員終了。結果は協力ランキングに匿名で自動登録されます。|Results go automatically to the anonymous team leaderboard and do not affect solo ranks. If the host leaves, the game ends for everyone.|成绩自动匿名登记到团队排行榜，不计入单人排名。房主退出则游戏结束。|결과는 팀 순위에 익명으로 자동 등록되며 개인 순위에 반영되지 않아요. 호스트가 나가면 모두 종료됩니다.|ผลจะลงอันดับทีมแบบไม่ระบุชื่อโดยอัตโนมัติ ไม่มีผลต่ออันดับเดี่ยว หากเจ้าห้องออก เกมจะจบสำหรับทุกคน|Os resultados entram automaticamente no ranking de equipes de forma anônima, sem afetar o ranking solo. Se o anfitrião sair, a partida acaba para todos.|Los resultados se registran automáticamente y de forma anónima en la clasificación de equipos, sin afectar a la individual. Si el anfitrión sale, la partida termina para todos.',
  give:'渡す|Give|递给|건네기|ส่งให้|Dar|Dar',
  risk:'味方への誤射も一撃でダウン。6秒で凶暴なゾンビに変わります。変化後は倒してから救助を。|One stray bullet downs an ally. After 6 seconds they turn into a fast, powerful zombie. Defeat it before reviving them.|误射一枪就会击倒队友。倒地6秒后会变成凶猛的丧尸，须先击败才能救起。|아군도 한 발에 쓰러집니다. 6초 뒤 강력한 좀비로 변하면 먼저 쓰러뜨린 다음 구조하세요.|ยิงโดนเพื่อนนัดเดียวก็ล้มได้ หลัง 6 วินาทีเพื่อนจะกลายเป็นซอมบี้ดุร้าย ต้องกำจัดก่อนจึงจะชุบชีวิตได้|Um tiro derruba um aliado. Após 6 segundos, ele vira um zumbi veloz e forte. Derrote-o antes de reanimá-lo.|Un disparo derriba a un aliado. A los 6 segundos se convierte en un zombi rápido y fuerte. Derrótalo antes de reanimarlo.',
  turning:'凶暴化まで|Turns in|异变倒计时|변이까지|กลายร่างใน|Transforma em|Se transforma en',
  feral:'凶暴化|Turned|已异变|변이됨|กลายร่างแล้ว|Infectado|Infectado',
  defeat:'倒してから救助|Defeat to revive|先击败再救援|처치 후 구조|กำจัดก่อนชุบชีวิต|Derrote para reanimar|Derrota para reanimar',
  down:'ダウン|Downed|倒地|쓰러짐|ล้ม|Caído|Derribado',
  revive:'ワクチンで復活|Revive with vaccine|用疫苗复活|백신으로 소생|ชุบชีวิตด้วยวัคซีน|Reanimar com vacina|Reanimar con vacuna',
  needVaccine:'ワクチンが必要|Vaccine needed|需要疫苗|백신 필요|ต้องใช้วัคซีน|Falta vacina|Falta una vacuna',
  aid:'3秒静止|Hold still 3s|站定3秒|3초 정지|ยืนนิ่ง 3 วิ|Pare por 3s|No te muevas 3s',
  rescue:'救助中|Reviving|救援中|구조 중|กำลังช่วย|Reanimando|Reanimando',
  notice:'P2Pで直接通信するため、接続相手にIPアドレスが伝わる場合があります。|Direct P2P play may reveal your IP address to the connected player.|P2P 直连可能会向连接的玩家透露你的 IP 地址。|P2P 직접 연결 시 상대에게 IP 주소가 노출될 수 있습니다.|การเชื่อมต่อโดยตรงแบบ P2P อาจทำให้อีกฝ่ายเห็นที่อยู่ IP ของคุณ|A conexão direta P2P pode revelar seu endereço IP ao outro jogador.|La conexión directa P2P puede revelar tu dirección IP al otro jugador.',
  relayNotice:'協力プレイはTURN中継サーバーを経由します。中継サーバーにはIPアドレスが伝わります。|Co-op uses a TURN relay. The relay sees your IP address.|合作模式通过 TURN 中继服务器连接。中继服务器可以看到你的 IP 地址。|협동 플레이는 TURN 중계 서버를 이용합니다. 중계 서버에는 IP 주소가 전달됩니다.|โหมดร่วมมือใช้เซิร์ฟเวอร์ตัวกลาง TURN ซึ่งจะเห็นที่อยู่ IP ของคุณ|O modo cooperativo usa um servidor TURN, que recebe seu endereço IP.|El modo cooperativo usa un servidor de retransmisión TURN que recibe tu dirección IP.',
  host:'仲間を招待|Invite friends|邀请好友|친구 초대|ชวนเพื่อน|Convidar amigos|Invitar amigos',
  public:'ランダム参加|Quick match|随机匹配|무작위 매칭|สุ่มจับคู่|Partida aleatória|Partida aleatoria',
  join:'招待に参加|Join invite|接受邀请|초대 수락|เข้าร่วมตามคำเชิญ|Aceitar convite|Aceptar invitación',
  copy:'招待リンクをコピー|Copy invite link|复制邀请链接|초대 링크 복사|คัดลอกลิงก์เชิญ|Copiar convite|Copiar invitación',
  copied:'コピーしました|Copied|已复制|복사됨|คัดลอกแล้ว|Copiado|Copiado',
  manual:'リンクを選択してコピー|Select and copy the link|选择并复制链接|링크를 선택해 복사하세요|เลือกและคัดลอกลิงก์|Selecione e copie o link|Selecciona y copia el enlace',
  cancel:'キャンセル|Cancel|取消|취소|ยกเลิก|Cancelar|Cancelar',
  progress:'接続中…|Connecting…|连接中…|연결 중…|กำลังเชื่อมต่อ…|Conectando…|Conectando…',
  relaying:'中継サーバーに接続中…|Connecting to relay…|正在连接中继服务器…|중계 서버에 연결 중…|กำลังเชื่อมต่อกับเซิร์ฟเวอร์ตัวกลาง…|Conectando ao servidor de retransmissão…|Conectando al servidor de retransmisión…',
  keepOpen:'招待中はこの画面を開いたままにしてください。|Keep this screen open while friends join.|邀请期间请保持此页面打开。|초대 중에는 이 화면을 열어 두세요.|โปรดเปิดหน้านี้ไว้ระหว่างรอเพื่อนเข้าร่วม|Mantenha esta tela aberta enquanto seus amigos entram.|Mantén esta pantalla abierta mientras se unen tus amigos.',
  waitHost:'ホストの応答待ちです。ホストはゲーム画面を開いたままにしてください。iPhoneでは別々の端末をおすすめします。|Waiting for the host. Keep the host’s game in the foreground. On iPhone, use separate devices if possible.|等待房主回应。请让房主将游戏保持在前台。使用 iPhone 时建议分开使用两台设备。|호스트의 응답을 기다리고 있습니다. 호스트는 게임 화면을 열어 두세요. iPhone에서는 각자 다른 기기를 권장합니다.|กำลังรอเจ้าห้องตอบรับ ให้เจ้าห้องเปิดหน้าเกมไว้ด้านหน้า หากใช้ iPhone แนะนำให้เล่นคนละเครื่อง|Aguardando o anfitrião. Ele deve manter o jogo em primeiro plano. No iPhone, prefira aparelhos separados.|Esperando al anfitrión. Debe mantener el juego en primer plano. En iPhone es mejor usar dispositivos separados.',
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
  time:'生存時間|Time survived|生存时间|생존 시간|เวลารอดชีวิต|Tempo vivo|Tiempo con vida',
  connect:'接続できませんでした。回線を確認してください。|Could not connect. Check your network.|连接失败，请检查网络。|연결할 수 없습니다. 네트워크를 확인하세요.|เชื่อมต่อไม่ได้ โปรดตรวจสอบเครือข่าย|Falha na conexão. Verifique a rede.|No se pudo conectar. Comprueba tu red.',
  retry:'もう一度試す|Try again|重试|다시 시도|ลองอีกครั้ง|Tentar novamente|Reintentar',
  p2p:'ホストは応答しましたが、P2Pで接続できませんでした。別の回線でお試しください。|The host responded, but the P2P connection failed. Try another network.|房主已回应，但 P2P 连接失败。请换个网络重试。|호스트가 응답했지만 P2P 연결에 실패했습니다. 다른 네트워크에서 시도하세요.|เจ้าห้องตอบรับแล้ว แต่เชื่อมต่อแบบ P2P ไม่สำเร็จ ลองเปลี่ยนเครือข่าย|O anfitrião respondeu, mas a conexão P2P falhou. Tente outra rede.|El anfitrión respondió, pero falló la conexión P2P. Prueba con otra red.',
  relay:'中継サーバーに接続できませんでした。少し待ってからもう一度お試しください。|Could not connect to the relay. Wait a moment and try again.|无法连接中继服务器。请稍后重试。|중계 서버에 연결할 수 없습니다. 잠시 후 다시 시도하세요.|เชื่อมต่อกับเซิร์ฟเวอร์ตัวกลางไม่ได้ โปรดรอสักครู่แล้วลองอีกครั้ง|Falha na conexão com o servidor de retransmissão. Aguarde um momento e tente novamente.|No se pudo conectar al servidor de retransmisión. Espera un momento y vuelve a intentarlo.',
  relayLimit:'参加の試行回数か中継の利用量が上限に達しました。時間をおいてお試しください。|Too many join attempts or the relay is at capacity. Try again later.|加入次数过多或中继已达上限。请稍后重试。|참가 시도가 너무 많거나 중계 한도에 도달했습니다. 나중에 다시 시도하세요.|มีการพยายามเข้าร่วมมากเกินไปหรือเซิร์ฟเวอร์ตัวกลางเต็ม โปรดลองใหม่ภายหลัง|Muitas tentativas de entrar ou limite de retransmissão atingido. Tente mais tarde.|Demasiados intentos de entrar o límite de retransmisión alcanzado. Inténtalo más tarde.',
  relayService:'現在、中継サーバーを利用できません。少し待ってからお試しください。|Relay service is temporarily unavailable. Try again later.|中继服务暂时不可用。请稍后重试。|현재 중계 서비스를 이용할 수 없습니다. 잠시 후 다시 시도하세요.|เซิร์ฟเวอร์ตัวกลางไม่พร้อมใช้งานชั่วคราว โปรดลองใหม่ภายหลัง|O serviço de retransmissão está temporariamente indisponível. Tente mais tarde.|El servicio de retransmisión no está disponible por el momento. Inténtalo más tarde.',
  relayPath:'この回線では中継サーバーにつながりません。Wi-Fiとモバイル回線を切り替えてお試しください。|Cannot reach the relay on this network. Switch between Wi-Fi and mobile data and try again.|当前网络无法连接中继服务器。请切换 Wi-Fi 或移动数据后重试。|현재 네트워크에서 중계 서버에 연결할 수 없습니다. Wi-Fi와 모바일 데이터를 전환한 후 다시 시도하세요.|เครือข่ายนี้เชื่อมต่อกับเซิร์ฟเวอร์ตัวกลางไม่ได้ ลองสลับระหว่าง Wi-Fi กับเน็ตมือถือ|Não foi possível acessar o servidor de retransmissão nesta rede. Alterne entre Wi-Fi e dados móveis e tente novamente.|No se pudo acceder al servidor de retransmisión en esta red. Cambia entre Wi-Fi y datos móviles y vuelve a intentarlo.',
  relayHandshake:'中継の接続が完了しませんでした。両方の端末でゲーム画面を開いたまま、もう一度お試しください。|Relay setup did not finish. Keep the game open on both devices and try again.|中继连接未完成。请在两台设备上保持游戏画面打开后重试。|중계 연결이 완료되지 않았습니다. 두 기기 모두 게임 화면을 열어 둔 채 다시 시도하세요.|เชื่อมต่อผ่านเซิร์ฟเวอร์ตัวกลางไม่สำเร็จ เปิดหน้าเกมค้างไว้ทั้งสองเครื่องแล้วลองอีกครั้ง|A conexão por retransmissão não foi concluída. Mantenha o jogo aberto nos dois dispositivos e tente novamente.|No se completó la conexión por retransmisión. Mantén el juego abierto en ambos dispositivos y vuelve a intentarlo.',
  relayVersion:'ゲームのバージョンが異なります。両方の端末で再読み込みし、新しい招待リンクを使ってください。|Game versions differ. Reload the game on both devices and use a new invite link.|游戏版本不同。请在两台设备上重新加载游戏并使用新的邀请链接。|게임 버전이 다릅니다. 두 기기 모두 게임을 새로고침한 뒤 새 초대 링크를 사용하세요.|เวอร์ชันเกมไม่ตรงกัน โหลดเกมใหม่ทั้งสองเครื่องแล้วใช้ลิงก์เชิญใหม่|As versões do jogo são diferentes. Recarregue o jogo nos dois dispositivos e use um novo link de convite.|Las versiones del juego son distintas. Recarga el juego en ambos dispositivos y usa un nuevo enlace de invitación.',
  authFailed:'サインインできませんでした。通信状況を確認し、ゲームを再読み込みしてください。|Could not sign in. Check your connection and reload the game.|登录失败。请检查网络并重新加载游戏。|로그인할 수 없습니다. 네트워크를 확인하고 게임을 새로고침하세요.|เข้าสู่ระบบไม่ได้ ตรวจสอบเครือข่ายแล้วโหลดเกมใหม่|Não foi possível iniciar a sessão. Verifique sua conexão e recarregue o jogo.|No se pudo iniciar sesión. Comprueba tu conexión y recarga el juego.',
  roomBusy:'ホストに接続できません。ホストにゲーム画面へ戻ってもらい、部屋が開いていれば再度お試しください。|Cannot reach the host. Ask them to return to the game and retry only if the room is still open.|无法连接房主。请让房主返回游戏画面，确认房间仍开放后再重试。|호스트에 연결할 수 없습니다. 호스트가 게임 화면으로 돌아온 뒤 방이 열려 있으면 다시 시도하세요.|ติดต่อเจ้าห้องไม่ได้ ให้เจ้าห้องกลับไปที่หน้าเกม แล้วลองอีกครั้งหากห้องยังเปิดอยู่|Não foi possível conectar ao anfitrião. Peça que volte ao jogo e tente novamente se a sala ainda estiver aberta.|No se pudo conectar con el anfitrión. Pídele que vuelva al juego y reintenta solo si la sala sigue abierta.',
  duplicate:'このプレイヤーはすでにルームにいます。別のブラウザか端末で参加してください。|This player is already in the room. Join from a different browser or device.|此玩家已在房间内，请换一个浏览器或设备加入。|이 플레이어는 이미 방에 있습니다. 다른 브라우저나 기기로 참가하세요.|ผู้เล่นนี้อยู่ในห้องแล้ว โปรดเข้าร่วมจากเบราว์เซอร์หรืออุปกรณ์อื่น|Este jogador já está na sala. Entre por outro navegador ou dispositivo.|Este jugador ya está en la sala. Usa otro navegador o dispositivo.',
  busy:'ほかのプレイヤーが参加手続き中です。少し待ってからもう一度お試しください。|Other players are joining. Wait a moment and try again.|其他玩家正在加入，请稍后重试。|다른 플레이어가 참가 중입니다. 잠시 후 다시 시도하세요.|ผู้เล่นคนอื่นกำลังเข้าร่วม โปรดรอสักครู่แล้วลองอีกครั้ง|Outros jogadores estão entrando. Aguarde um momento e tente novamente.|Otros jugadores se están uniendo. Espera un momento y vuelve a intentarlo.',
  noAnswer:'ホストから応答がありません。ゲーム画面を開いたままにしてもらい、もう一度お試しください。|No response from the host. Ask them to keep the game open and try again.|房主未回应，请让房主保持游戏页面打开后重试。|호스트가 응답하지 않습니다. 호스트가 게임 화면을 열어 둔 상태에서 다시 시도하세요.|เจ้าห้องไม่ตอบรับ โปรดให้เจ้าห้องเปิดหน้าเกมไว้แล้วลองอีกครั้ง|O anfitrião não respondeu. Peça que mantenha o jogo aberto e tente novamente.|El anfitrión no responde. Pídele que mantenga el juego abierto y vuelve a intentarlo.',
  timeout:'接続がタイムアウトしました。もう一度お試しください。|Connection timed out. Please try again.|连接超时，请重试。|연결 시간이 초과되었습니다. 다시 시도하세요.|การเชื่อมต่อหมดเวลา โปรดลองอีกครั้ง|O tempo de conexão esgotou. Tente novamente.|Se agotó el tiempo de conexión. Vuelve a intentarlo.',
  network:'ルームに接続できませんでした。通信状況を確認して、もう一度お試しください。|Could not connect to the room. Check your network and try again.|无法连接房间，请检查网络后重试。|방에 연결할 수 없습니다. 네트워크를 확인하고 다시 시도하세요.|เชื่อมต่อกับห้องไม่ได้ โปรดตรวจสอบเครือข่ายแล้วลองอีกครั้ง|Não foi possível conectar à sala. Verifique a rede e tente novamente.|No se pudo conectar a la sala. Comprueba tu red y vuelve a intentarlo.',
  closed:'ルームとの接続が切れました。|Room connection closed.|房间连接已断开。|방 연결이 끊겼습니다.|ขาดการเชื่อมต่อกับห้อง|Conexão com a sala encerrada.|Se cerró la conexión con la sala.',
  unsupported:'このブラウザでは協力プレイを利用できません。|This browser does not support co-op.|此浏览器不支持合作模式。|이 브라우저는 협동 플레이를 지원하지 않습니다.|เบราว์เซอร์นี้ไม่รองรับการเล่นเป็นทีม|Este navegador não aceita cooperação.|Tu navegador no admite el modo cooperativo.',
  full:'ルームは満員です（4/4人）。|The room is full (4/4).|房间已满（4/4）。|방이 가득 찼습니다(4/4).|ห้องเต็มแล้ว (4/4)|A sala está cheia (4/4).|La sala está llena (4/4).',
  hostExpired:'受付が終了しました。「仲間を招待」で新しいリンクを作ってください。|This lobby has closed. Choose Invite friends to create a new link.|房间已关闭。请点击“邀请好友”生成新链接。|방이 닫혔습니다. 친구 초대를 눌러 새 링크를 만드세요.|ห้องปิดแล้ว เลือกชวนเพื่อนเพื่อสร้างลิงก์ใหม่|A sala foi fechada. Selecione Convidar amigos para gerar outro link.|La sala se ha cerrado. Pulsa Invitar amigos para crear otro enlace.',
  expired:'この招待は終了しました。ホストに新しい招待リンクを送ってもらってください。|This invite is no longer active. Ask the host for a new link.|此邀请已失效，请让房主发送新的邀请链接。|초대가 종료되었습니다. 호스트에게 새 초대 링크를 요청하세요.|คำเชิญนี้ใช้ไม่ได้แล้ว โปรดขอลิงก์ใหม่จากเจ้าห้อง|Este convite não está mais ativo. Peça um novo link ao anfitrião.|Esta invitación ya no está activa. Pide un enlace nuevo al anfitrión.'
 }
 const onIOS=typeof navigator!=='undefined'&&(/iPhone|iPad|iPod/.test(navigator.userAgent)||
  navigator.maxTouchPoints>1&&/Mac/.test(navigator.platform||navigator.userAgent))
 function tr(k){
  if(typeof ZCoopNet!=='undefined'&&ZCoopNet.relayEnabled===true){
   if(k==='notice')k='relayNotice'
   if(k==='p2p')k='relay'
  }
  if(onIOS&&k==='syncLost')k='syncLostIOS'
  const text=words[k]?.split('|')[['ja','en','zh','ko','th','pt','es'].indexOf(ZLang.code)]||ZLang.t(k)
  return onIOS&&(k==='relayNotice'||k==='syncWait')?text+' '+tr('deviceHint'):text
 }
 const invite=()=>/^#squad=([a-f0-9]{32})$/i.exec(location.hash)?.[1].toLowerCase()
 const group='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2 20v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2M16 5a3 3 0 1 1 0 6m2 3a5 5 0 0 1 4 5v1"/></svg>'
 let api,box,open,leave,strip,watch,aid,trade,give,supplies,revive,phase='',slot=0,last='',request,copyTimer
 let permit,drop,offered,sync,syncSeconds=-1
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
 const items={wood:'log',meal:'food',kit:'kit'}
 function toggleGive(expand){
  supplies.hidden=!expand
  give.setAttribute('aria-expanded',String(expand))
 }
 function init(handlers){
  if(api||window.ZAssets||location.protocol==='file:')return
  api=handlers
  open=document.createElement('button');open.id='squadOpen'
  open.innerHTML=group+'<span></span>'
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
  $('#pause').after(leave)
  strip=document.createElement('div');strip.id='squadStrip';strip.hidden=true
  strip.innerHTML=slots.map(i=>'<span style="--seat:'+colors[i]+'">'+(i+1)+'</span>').join('')
  $('#objective').prepend(strip)
  watch=document.createElement('div');watch.id='squadWatch';watch.hidden=true
  aid=document.createElement('div');aid.id='squadAid';aid.hidden=true
  $('#goal').after(aid)
  trade=document.createElement('div');trade.id='squadTrade';trade.hidden=true
  trade.innerHTML='<button id="squadGive" aria-controls="squadSupplies" aria-expanded="false"><span></span><b></b></button><div id="squadSupplies" hidden></div><button id="squadRevive" hidden></button>'
  sync=document.createElement('div');sync.id='squadSync';sync.hidden=true
  sync.setAttribute('role','status')
  $('#hud').append(watch,trade,sync)
  give=$('#squadGive');supplies=$('#squadSupplies')
  give.onclick=()=>toggleGive(supplies.hidden)
  revive=$('#squadRevive')
  let touched
  revive.onpointerdown=()=>{touched=revive.dataset.slot}
  revive.onpointercancel=()=>{touched=null}
  revive.onclick=()=>{
   const target=revive.dataset.slot
   const changed=touched!=null&&touched!==target
   touched=null
   if(!changed&&phase==='playing'&&!trade.hidden&&!revive.hidden&&!revive.disabled)api.revive(Number(target))
  }
  for(const key of Object.keys(items)){
   const b=document.createElement('button')
   b.dataset.give=key
   b.append($('[data-icon='+(key==='meal'?'food':key)+']').cloneNode(true),document.createElement('b'))
   b.onclick=()=>{
    if(phase!=='playing'||trade.hidden||supplies.hidden||b.disabled)return
    toggleGive(false)
    api.give(Number(give.dataset.slot),key)
   }
   supplies.append(b)
  }
  addEventListener('pointerdown',e=>{if(!supplies.hidden&&!trade.contains(e.target))toggleGive(false)},true)
  box=document.createElement('dialog');box.id='squadLobby'
  box.setAttribute('aria-labelledby','squadTitle')
  box.innerHTML=`<header>${group}<b>CO-OP　/　2–4</b><button id="squadCancel">×</button></header>
   <h2 id="squadTitle"></h2>
   <p id="squadError" role="alert" hidden></p>
   <section id="squadOffer" hidden>
    <p id="squadDropExplain" data-squad="dropExplain"></p>
    <p data-squad="risk"></p>
    <p><span data-squad="dropRules"></span> <span data-squad="rules"></span></p>
    <p id="squadDropNotice" data-squad="notice"></p>
    <div class="squadActions">
     <button class="primary" id="squadDropJoin" data-squad="dropJoin" aria-describedby="squadDropNotice"></button>
     <button id="squadSolo" aria-describedby="squadDropNotice"></button>
    </div>
   </section>
   <section id="squadIntro">
    <p data-squad="goal"></p><p data-squad="risk"></p><p data-squad="rules"></p><p id="squadNotice" data-squad="notice"></p>
    <button id="squadRetry" class="primary" data-squad="retry" hidden></button>
    <button id="squadJoin" class="primary" data-squad="join"></button>
    <div class="squadActions">
     <button id="squadHost" data-squad="host"></button><button id="squadPublic" data-squad="public"></button>
    </div>
   </section>
   <section id="squadRoom" hidden>
    <div id="squadRoster" hidden>${slots.map(i=>'<div style="--seat:'+colors[i]+'"><b>0'+(i+1)+'</b><span></span></div>').join('')}</div>
    <p id="squadMessage" role="status"></p>
    <button id="squadCopy" data-squad="copy" hidden></button>
    <input id="squadLink" type="text" dir="ltr" readonly hidden>
    <div class="squadActions"><button id="squadBack"></button><button id="squadStart" class="primary" data-squad="go" hidden></button></div>
   </section>
   <section id="squadConfirm" hidden>
    <p data-squad="leaveHost"></p>
    <button id="squadLock" data-squad="dropStop" hidden></button>
    <div class="squadActions"><button id="squadStay" data-squad="back"></button><button id="squadExit" data-squad="leave"></button></div>
   </section>
   <section id="squadResult" hidden>
    <div><span data-squad="kills"></span><b></b><span data-squad="time"></span><b></b></div>
    <button class="primary" id="squadHome" data-squad="home"></button>
   </section>`
  document.body.append(box)
  function labels(){
   open.lastChild.textContent=tr('title')
   permit.textContent=tr('allow')
   dropStatus(drop.dataset.state)
   leave.title=tr('leave')
   leave.setAttribute('aria-label',leave.title)
   $('#help').title=tr('help')
   $('#squadCancel').setAttribute('aria-label',tr('close'))
   $('#squadLink').setAttribute('aria-label',tr('copy'))
   for(const el of $('#squadIntro').querySelectorAll('button'))el.setAttribute('aria-describedby','squadNotice')
   for(const el of box.querySelectorAll('[data-squad]'))el.textContent=tr(el.dataset.squad)
   give.firstChild.textContent=tr('give')
   for(const b of supplies.children)b.title=tr(items[b.dataset.give])
   last=''
  }
  labels();addEventListener('zlanguagechange',labels)
  open.onclick=()=>choose()
  $('#squadDropJoin').onclick=()=>{
   if(phase==='squadOffer'&&offered)connect('join',offered)
  }
  $('#squadSolo').onclick=()=>{
   if(phase!=='squadOffer')return
   phase='';offered=null;box.close()
   api.solo(allow())
  }
  $('#squadHost').onclick=()=>connect('private')
  $('#squadPublic').onclick=()=>connect('public')
  $('#squadJoin').onclick=()=>connect('join')
  $('#squadRetry').onclick=()=>{
   if(phase==='squadIntro'&&request&&!$('#squadRetry').hidden)connect(request.mode,request.code)
  }
  $('#squadStart').onclick=()=>{$('#squadStart').disabled=true;api.start()}
  $('#squadCopy').onclick=copyLink
  $('#squadLink').onclick=e=>e.target.select()
  $('#squadLock').onclick=()=>{api.stopDrop();play()}
  leave.onclick=()=>{
   $('#squadLock').hidden=!api.accepting()
   $('#squadConfirm p').hidden=slot!==0
   show('squadConfirm','leaveAsk')
  }
  $('#squadExit').onclick=$('#squadHome').onclick=$('#squadBack').onclick=()=>api.leave()
  $('#squadStay').onclick=play
  function cancel(){
   if(phase==='squadConfirm')play()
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
  phase=id
  for(const el of box.querySelectorAll('section'))el.hidden=el.id!==id
  $('#squadTitle').textContent=tr(title)
  $('#squadError').hidden=true
  if(!box.open)box.showModal()
  box.scrollTop=0
 }
 function choose(key){
  const retry=$('#squadRetry')
  const link=invite(),sameInvite=request?.mode==='join'&&link===request.code
  retry.hidden=!request||!['busy','roomBusy','noAnswer','timeout','p2p','relay','relayService','relayPath','relayHandshake','network','connect','full'].includes(key)||
   request.mode==='join'&&!!link&&!sameInvite
  $('#squadJoin').hidden=!link||sameInvite||!!key&&!request
  for(const el of $('#squadIntro').querySelectorAll('button'))el.disabled=key==='unsupported'
  show('squadIntro')
  if(key){$('#squadError').hidden=false;$('#squadError').textContent=tr(key)}
 }
 function connect(mode,link){
  const code=mode==='join'?link||invite():undefined
  if(mode==='join'&&!code)return choose('expired')
  request={mode,code}
  clearTimeout(copyTimer)
  for(const id of ['Roster','Copy','Link','Start'])$('#squad'+id).hidden=true
  $('#squadMessage').textContent=tr(mode==='public'?'find':'progress')
  $('#squadBack').textContent=tr('cancel')
  show('squadRoom')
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
 function lobby({slot:me,code,slots:present,isPublic}){
  if(!api||phase!=='squadRoom')return
  slot=me
  const leader=slot===0,count=present.length
  const roster=$('#squadRoster')
  roster.hidden=false
  for(const i of slots){
   const seat=roster.children[i],connected=present.includes(i)
   seat.classList.toggle('occupied',connected)
   seat.classList.toggle('own',slot===i)
   seat.lastChild.textContent=!connected?'—':tr(i===slot?'you':i?'member':'leader')
  }
  const status=count+' / 4　'+tr(!leader?'wait':isPublic&&count===1?'find':'ready')
  const message=$('#squadMessage')
  message.textContent=status
  if(leader&&!isPublic)message.append(document.createElement('br'),tr('keepOpen'))
  $('#squadBack').textContent=tr('leave')
  const start=$('#squadStart')
  start.hidden=!leader;start.disabled=count<2||count>4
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
 function play(){
  if(!api)return
  dropStatus('off');offered=request=null;clearTimeout(copyTimer)
  phase='playing';last='';box.close()
  leave.hidden=strip.hidden=false
  document.body.classList.add('squadLive')
 }
 function hud(players,me,syncing=false,waitSeconds=0){
  if(!api||phase!=='playing'&&phase!=='squadConfirm')return
  const seconds=syncing?Math.max(0,Math.ceil(waitSeconds)):-1
  if(seconds!==syncSeconds){
   syncSeconds=seconds
   sync.hidden=!syncing
   sync.textContent=seconds>0?tr('syncWait').replace('{n}',seconds):syncing?tr('syncing'):''
  }
  const seats=slots.map(i=>players.find(p=>p.slot===i)),self=seats[me]
  const pct=p=>Math.floor((p.rescue||0)*100)
  const stateOf=p=>p.feral?tr('feral'):p.turn>0?tr('turning')+' '+Math.ceil(p.turn)+'s':tr('down')
  let friend,fallen,range=2.5,reach=2
  if(self?.hp>0)for(const p of players){
   if(p===self||Math.abs(self.y-p.y)>1)continue
   const d=Math.hypot(self.x-p.x,self.z-p.z)
   if(p.hp>0&&d<=range){friend=p;range=d}
   if(!p.down||d>2||self.reviving!=null&&p.slot!==self.reviving)continue
   // Never block a rescuable teammate with a closer, still hostile one.
   if(!fallen||(!!p.feral===!!fallen.feral?d<=reach:!p.feral)){fallen=p;reach=d}
  }
  const next=[me,...seats.map(p=>!p?'-':p.feral?'f':p.down?'d'+Math.ceil(p.turn||0)+'/'+pct(p):p.hp),
   friend?.slot,fallen?.slot,reach.toFixed(1),self?.vaccine,self?.reviving,self?.wood,self?.meal,self?.kit].join('|')
  if(next===last)return
  last=next;slot=me
  for(const i of slots){
   const el=strip.children[i],p=seats[i],down=p?.down>0,v=Math.ceil(p?.hp??-1)
   const state=down?stateOf(p)+(p.rescue?' · '+pct(p)+'%':''):v<0?tr('offline'):!v?tr('dead'):'HP '+v
   el.textContent=p?.feral?'Z'+(i+1):p?.turn>0?Math.ceil(p.turn)+'s':down?'✚'+(i+1):i+1
   el.style.setProperty('--hp',(down?pct(p):Math.max(0,v))+'%')
   el.className=(i===me?'own ':'')+(p?.feral?'feral':down?'down':v<0?'offline':v===0?'dead':'')
   el.title=(i===me?tr('you')+' · ':'')+(i+1)+' · '+state
   el.setAttribute('aria-label',el.title)
  }
  watch.hidden=self?.hp>0
  watch.classList.toggle('down',self?.down>0)
  watch.classList.toggle('feral',!!self?.feral)
  if(!watch.hidden)watch.textContent=(self?.down?stateOf(self):tr('dead'))+' · '+
   (self?.rescue?tr('rescue')+' '+pct(self)+'%':tr('spectate'))
  document.body.classList.toggle('squadDead',!watch.hidden)
  aid.hidden=!fallen
  trade.hidden=!fallen&&!friend
  give.hidden=!friend||!!fallen
  revive.hidden=!fallen
  if(fallen){
   toggleGive(false)
   const busy=self.reviving!=null||fallen.rescue>0
   aid.textContent='P'+(fallen.slot+1)+' · '+reach.toFixed(1)+' m'+(fallen.feral?' · '+tr('feral'):self.vaccine?' · '+tr('aid'):'')
   revive.dataset.slot=fallen.slot
   revive.classList.toggle('feral',!!fallen.feral)
   revive.disabled=!!fallen.feral||busy||!self.vaccine
   revive.textContent=fallen.feral?tr('defeat'):busy?tr('rescue')+' '+pct(fallen)+'%':tr(self.vaccine?'revive':'needVaccine')
   return
  }
  // An open picker must never silently retarget a different recipient.
  if(!friend||Number(give.dataset.slot)!==friend.slot)toggleGive(false)
  if(!friend)return
  give.dataset.slot=friend.slot
  give.lastChild.textContent='P'+(friend.slot+1)
  trade.style.setProperty('--seat',colors[friend.slot])
  for(const b of supplies.children){
   const count=self[b.dataset.give]||0
   b.disabled=count<1
   b.lastChild.textContent=count
   b.setAttribute('aria-label',b.title+' × 1 → P'+(friend.slot+1))
  }
 }
 function hideHud(){
  dropStatus('off')
  document.body.classList.remove('squadLive','squadDead')
  syncSeconds=-1
  sync.hidden=watch.hidden=strip.hidden=leave.hidden=aid.hidden=trade.hidden=true
  toggleGive(false)
 }
 function finish(won,kills,seconds){
  if(!api)return
  hideHud()
  show('squadResult',won?'win':'lost')
  const [n,t]=$('#squadResult').querySelectorAll('b')
  n.textContent=kills
  t.textContent=Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0')
 }
 function error(key='connect'){
  if(!api)return
  hideHud()
  if(key==='expired'&&request?.mode==='private')key='hostExpired'
  choose(key==='disconnected'?'closed':Object.hasOwn(words,key)?key:'connect')
 }
 function reset(){
  if(!api)return
  permit.setAttribute('aria-pressed','false');offered=null
  phase='';request=null;clearTimeout(copyTimer);hideHud();box.close()
  $('#squadLink').value=''
 }
 return {init,lobby,play,hud,finish,error,reset,allow,offer,dropStatus,waitHost,relaying}
})()
