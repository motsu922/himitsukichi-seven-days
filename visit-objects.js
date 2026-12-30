// The field guide and the live routines share the same set of actions.
// Only objects present in the invitation can be selected for a visit.
const VisitObjects=(()=>{
 const notes={
  tv:'この丸い画面、懐かしいね',microwave:'ダイヤルで時間を合わせるんだ',radio:'どの局が入るかな？',
  fridge:'ミント色が森に合うね',washer:'中までピカピカだね',fan:'涼しい風が気持ちいい！',heater:'手先まで温まるね',
  toaster:'ここでパンを焼くんだ',kettle:'お湯が沸くのが早いね',riceCooker:'この花柄、見たことある！',
  mixer:'木の実でジュースにしよう',coffeeMaker:'いい香りがするね',vacuum:'ノズルも揃ってるね',iron:'服のしわも伸ばせるね',
  hairDryer:'お風呂上がりにいいね',clock:'大きいベルが二つ！',phone:'指で回すんだね',boombox:'カセットが二つ入るよ',
  turntable:'針をそっと落とすんだね',camera:'上からのぞくの？',computer:'画面と本体が一緒だ！',
  gameConsole:'一緒に遊べるね',guitarAmp:'山に響きそう！',projector:'リールが回るのを見たいな',sewingMachine:'ハンドルがきれいだね',
  RFpiano:'低い音が響くね',RFthrone:'まるで王様だね',RFrocker:'ここで昼寝したいな',RFsofa:'革の色がいいね',RFcanopy:'天蓋つきなんだ！',
  RFhammock:'虹の糸がきれいだね',RFegg:'丸く包まれる感じだね',RFtub:'檜のいい香り！',RFbilliards:'一勝負しよう！',
  RFchess:'次の一手はどうする？',RFbookcase:'どの本がおすすめ？',RFvanity:'三方向から見えるよ',RFtrunk:'中に何があるの？',
  RFglobe:'次はどこに行こう？',RFscreen:'光る角度が変わった！',RFcart:'ティータイムにしよう',RFbonsai:'この枝ぶり、すごいなあ',
  RFstove:'炎がゆらゆらしてる',RFwine:'何年ものかな？',RFdesk:'ここで日記を書いてるの？',RFharp:'弦がこんなにたくさん！',
  RFtelescope:'月のクレーターも見える？',RFeasel:'空の色が本物みたい',RFfountain:'水の音に癒やされるね',RFparasol:'日陰でひと休みだね',
  RFloom:'糸が交差していくんだね',RFwheel:'この車輪で糸を紡ぐの？',RFmarimba:'軽くていい音だね',RFdrums:'次は私のリズムで！',
  RFcello:'深くて優しい音だね',RFshogi:'ここに桂馬を打つ？',RFdart:'真ん中を狙って！',RFfoosball:'こっちのゴールは任せて',
  RFswing:'大きくこげそうだね',RFgreenhouse:'中はぽかぽかだね',RFterrarium:'小さな森みたい',RFsailboat:'帆の糸まであるよ',
  RFchimes:'風が来るのを待とう',RFtea:'お茶を一服どうぞ',RFpottery:'土の形が変わっていくね',
  purifier:'水が透き通ってるね',iceShaver:'どの味にする？',dehydrator:'きのこを干すのに便利だね',
  sealer:'空気を抜いておくんだね',footBath:'歩き疲れた足にいいね',massager:'肩もほぐせるの？',
  dehumidifier:'雨の日も快適そう',growLamp:'葉っぱが元気だね',sprinkler:'虹ができるかな？',wormBin:'釣りのエサも育ててるの？',
  nutMill:'挽きたては香りが違うね',steamPot:'二段も蒸せるんだ！',synthesizer:'不思議な音がするよ',planetarium:'あれが北斗七星だよ',
  pinball:'次はどこに跳ねるかな？'
 }
 const modes={
  pool:'二人でビリヤード対戦',board:'交互に盤面を読む',music:'二人でリズムを取る',watch:'並んで画面を指さす',
  tea:'カップを持って一服',study:'身をかがめて細部を見る',warm:'二人で手を温める',look:'指さして見どころを話す',paint:'配置できない塗料'
 }
 const sets={
  pool:['RFbilliards'],board:['RFchess','RFshogi','RFfoosball','pinball'],
  music:['radio','boombox','turntable','guitarAmp','synthesizer','RFpiano','RFharp','RFmarimba','RFdrums','RFcello','RFchimes'],
  watch:['tv','projector','computer','gameConsole','planetarium'],tea:['RFtea','RFcart','coffeeMaker','kettle','RFparasol'],warm:['heater','RFstove'],
  study:['RFbonsai','RFterrarium','RFsailboat','RFloom','RFwheel','RFpottery','camera','clock','sewingMachine','phone','RFeasel','RFglobe','RFgreenhouse','wormBin','nutMill','mixer','purifier','RFtrunk','toaster','RFtelescope','growLamp','riceCooker']
 }
 const mode=type=>Salvage.sprays[type]?'paint':Object.keys(sets).find(k=>sets[k].includes(type))||'look'
 const describe=type=>modes[mode(type)]
 function plan(w,s,item,actors,from,floorAt){
  const kind=mode(item.type),pool=kind==='pool'?VisitPool(w,s,item,actors):null
  const [width,depth]=Layout.dimensions({...item,r:0})
  const point=(x,z)=>{const [u,v]=Layout.rotate(x,z,item.r);return [item.x+u,item.z+v]}
  const paths=from.map(p=>Trail.nearby(s,p,[],[]))
  const side=width/2+.56,front=depth/2+.61
  const pairs=[...pool?[pool.spots]:[],...kind==='board'?[[point(side,0),point(-side,0)]]:[],
   [point(.6,front),point(-.6,front)],[point(-.6,-front),point(.6,-front)],
   [point(side,-.56),point(side,.56)],[point(-side,.56),point(-side,-.56)]]
  if(pool)pairs.splice(1,0,[point(-side,.42),point(side,-.42)],[point(-side,-.49),point(side,.49)])
  for(const pair of pairs){
   if(pair.some(p=>floorAt(...p)==null))continue
   const legs=paths.map((path,i)=>path(from[i],pair[i]))
   if(legs.some(p=>!p))continue
   const x=(pair[0][0]+pair[1][0])/2,z=(pair[0][1]+pair[1][1])/2
   const yaw=pool?.2-item.r*Math.PI/2:Math.hypot(x-item.x,z-item.z)<.1?.35-item.r*Math.PI/2:Math.atan2(x-item.x,z-item.z)+.34
   return {legs,kind,pool,item,yaw,duration:pool?.duration||12.4}
  }
  pool?.dispose()
 }
 function speech({pool,item,kind},t,dt){
  if(pool){
   const i=pool.frame(t,dt),n=Math.floor(t/5.2)
   if(t%5.2>2.12&&t%5.2<3.6)return
   const shot=t%5.2<2.12
   return [shot?i:1-i,['friends',shot?['いくよ！','今度は私の番','端を狙うよ','最後の一球！'][n]||'いくよ！':'いいね！'],'shot'+n+shot]
  }
  const n=Math.floor(t/3.1)
  return [n%2,[n===0?'eye':n===3?'heart':'friends',[Salvage.names[item.type]+'だよ',notes[item.type],{
   study:'もっと近くで見てみて',tea:'少し休んでいこう',music:'このリズム、好きだな',warm:'こっちも暖かいよ',board:'次はそっちの番だよ',watch:'ほら、あそこ！',look:'お気に入りなんだ'
  }[kind],'また遊びに来たいな'][n]],'look'+n]
 }
 function pose(kind,i,t,p){
  const {sin,cos,PI,max,min}=Math,bell=(a,b)=>max(0,min(1,(t-a)*2,(b-t)*2))
  const close=bell(1+i*.74,9.8+i),point=bell(.6+3*i,3.1+3*i),hand=i?'rightHand':'leftHand',side=i?-1:1
  p.focus+=.26*close;p.look+=.21*sin(t*1.35+i)
  if(kind==='music'){
   p.lean+=.095*sin(t*6+i);p.focus=.13*cos(t*6);p.bendDown=.09*(.5+.5*sin(t*6))
   for(const s of [-1,1])p[s<0?'rightHand':'leftHand']=[s*(.31+.12*sin(t*3)),1.17+s*.16*cos(6*t),.35,close]
  }else if(kind==='tea'){
   const sip=bell(3+i*2,5+i*2)
   p.tool='cup';p.angle=-.86*sip;p.rightHand=[-.19+.12*sip,1.04+.47*sip,.28+.03*sip,1];p.focus=-.2*sip
  }else if(kind==='warm'){
   for(const s of [-1,1])p[s<0?'rightHand':'leftHand']=[s*(.14+.04*sin(t*2)),1+.08*cos(t*3),.49,close]
   p.lean=.22*close
  }else if(kind==='board'){
   const reach=max(0,sin(t*PI/2.9+i*PI))**2
   p.lean=.22+.32*reach;p.rightHand=[-.16,.98,.31+.34*reach,close]
  }else{
   const lean=kind==='study'?.46:.12
   p.lean+=close*(lean+.07*sin(t*2))
   p.bendDown=kind==='study'?.53*close:0
   p[hand]=[.18*side,kind==='watch'?1.38:kind==='study'?.71:1.08,.56,point]
   if(kind==='watch')p.focus=.02
  }
 }
 return {mode,describe,notes,plan,speech,pose}
})()
