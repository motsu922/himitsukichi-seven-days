// At the owner's camp, actions and power costs match the buttons on each
// installed item. Sprays unlock a colour in the editor instead of a device.
const FindActions=(()=>{
 const tea=Appliances.use.coffeeMaker[3]
 const journal='日記を240字まで端末に保存'
 const notes={
  microwave:'薪なしで対応する料理を作る',
  radio:'3局から選んで音楽を聴く',
  fridge:'魚か肉があれば生鮮品の期限＋2時間帯',
  washer:'生活用水3Lで濡れ−30',
  fan:'基地の暑さを和らげる',
  heater:'基地を暖め、濡れ−20',
  toaster:Appliances.use.toaster[3],
  kettle:Appliances.use.kettle[3],
  riceCooker:Appliances.use.riceCooker[3],
  mixer:'木の実や果物で一皿作る',
  coffeeMaker:tea,
  vacuum:'食べ残しを一掃。食器は別に洗う',
  iron:Appliances.use.iron[3],
  hairDryer:Appliances.use.hairDryer[3],
  clock:'次の睡眠で体力＋8',
  boombox:'3曲から選んで再生',
  turntable:'3曲から選んで再生',
  camera:'基地の全景や人物を撮ってPNG保存',
  computer:journal,
  gameConsole:'かごで木の実を集め、石をよける',
  sewingMachine:'寒いときの体感温度を上げる',
  RFtub:'生活用水3Lで体力＋'+Appliances.recovery('RFtub'),
  RFbilliards:'狙いと強さを決めて色球6個を落とす',
  RFchess:'白のクイーンで一手詰め',
  RFcart:tea,
  RFstove:'薪1本で基地を暖める',
  RFdesk:journal,
  RFtelescope:'夜だけ使える',
  RFeasel:'色と筆の太さを選んで描き、PNG保存',
  RFloom:'糸の色を選んで模様を織り、PNG保存',
  RFshogi:'金を打って一手詰め',
  RFdart:'3本の矢で高得点を狙う',
  RFfoosball:'守備をかわして5本のシュートに挑戦',
  RFpottery:'器の形と釉薬の色を決めてPNG保存',
  purifier:'未処理の水を最大2L飲み水にする',
  iceShaver:'木の実1・飲み水1Lで満腹＋17、水分＋26',
  dehydrator:'肉の保存期限を4時間帯分延長',
  sealer:'魚の保存期限を3時間帯分延長',
  footBath:'生活用水2Lで体力＋'+Appliances.recovery('footBath'),
  massager:'体力＋'+Appliances.recovery('massager'),
  dehumidifier:'濡れ−50。空きがあれば未処理の水＋1L',
  growLamp:'水やり済みの作物が1段階成長',
  sprinkler:'乾いた畑1区画につき生活用水1L',
  wormBin:'洗い物で出たゴミ2つで肥料＋1',
  nutMill:'木の実1つで満腹＋21',
  steamPot:'薪なしで蒸し料理やスープを作る',
  pinball:'3球で光るバンパーを狙う'
 }
 return Object.fromEntries(Salvage.types.map(k=>{
  const color=Salvage.sprays[k]
  if(color)return [k,['家具を'+color+'に塗る','並べ替えで何度でも使える']]
  const [action,wh]=Appliances.use[k]
  // Repeating a favourite reduces the relief, so show its maximum.
  const detail=notes[k]||(CampMusic.has(k)?'自分の演奏を録音・再生':'満足度 最大＋'+Appliances.baseRelief(k))
  return [k,[action,detail+(wh?' ・ '+wh+'Wh':'')]]
 }))
})()
