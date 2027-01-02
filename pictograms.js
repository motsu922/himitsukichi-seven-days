// Shared inventory marks. The same illustration denotes an ingredient, cost or yield.
const Pictos=(()=>{
 const drawings={
  iceShaver:['かき氷','#e3f9ff','<path d="M4 17Q2 12 6 11Q5 6 11 6Q16 0 21 6Q27 6 26 11Q30 12 28 17Z"/><path d="M7 11Q6 7 11 6Q16 1 21 6Q25 6 25 10L22 9L20 14L17 9L14 12L11 9Z" fill="#ef6074" stroke="none"/><path d="M2 16H30Q27 26 18 26L21 29H11L14 26Q5 25 2 16Z" fill="#71c8df"/><path d="M6 19H26" stroke="#d9f6ff"/>'],
  nutMill:['木の実のペースト（ミル）','#b77841','<ellipse cx="16" cy="14" rx="13" ry="7"/><path d="M7 15Q11 8 22 12Q26 16 13 16L17 14" fill="none" stroke="#ffda91"/><path d="M3 14Q16 24 29 14Q27 27 16 27Q5 27 3 14Z" fill="#659782"/><path d="M9 21Q14 24 23 21" stroke="#ecdaae" fill="none"/>'],
  shiitake:['シイタケ','#814128','<path d="M12 16 8 26q4 5 11 2l2-12Z" fill="#f1d399"/><path d="M3 15C4 4 16 1 23 6q7 4 6 12-11 5-26-3Z"/><path d="M3 15q12 3 26 3-5 7-16 4Q3 20 3 15Z" fill="#ffe1ac"/><path d="m10 7 6 3 4-4-1 5 5 3-7-1-4 3 1-4-6-2 6 0Z" fill="#ffebbd" stroke="none"/><path d="m11 17 2 3m9-2-3 3m-5 3-1 3" stroke="#b68350" stroke-width="1.3"/>'],
  nameko:['ナメコ','#f38814','<path d="m15 27-3-15 6-2 2 12 4-6 4 2-6 11-11-1-5-7 5-3Z" fill="#ffe299"/><path d="M8 12q0-9 8-9t8 9q-7 5-16 0Z"/><path d="M2 20q0-7 7-7 5 0 6 6-5 6-13 1Z" fill="#ffb52c"/><path d="M17 20q0-7 7-8 6 1 6 7-3 5-13 1Z" fill="#d65e13"/><path d="m12 9 3-3M5 18l2-2m14 2 3-3" fill="none" stroke="#fff6b0" stroke-width="2.5"/>'],
  hiratake:['ヒラタケ','#748590','<path d="M3 9Q11 0 22 4q8 5-5 18C11 20 1 17 3 9Z"/><path d="M3 10q16 4 22-3-1 8-6 12l1 9-9 1 2-9Q5 18 3 10Z" fill="#e9e0bf"/><path d="M8 13q1 3 6 4m-1-4 2 3m4-4-3 5" stroke="#998572" fill="none" stroke-width="1.35"/><path d="M11 27q4-8 6-11 7-6 12 0 2 7-6 7l-5 5Z" fill="#fff2da"/><path d="M15 19q3-10 11-6 6 4 2 8-5-3-13-2Z" fill="#a9acac"/>'],
  maitake:['マイタケ','#705043','<path d="M9 24Q2 21 3 16 0 9 9 10 6 5 12 5q6-6 11 2 9-2 5 6 5 7-4 11Z"/><path d="M5 14q3-6 9 0 7-8 13-1-4 9-13 8Z" fill="#ad8972"/><path d="M4 22q-4-8 6-6 3 1 6 6 11-12 13-3 1 6-8 6Z" fill="#8f6856"/><path d="M9 29q1-6-5-7l7-1 4 4 3-5 8 2q-6 2-5 7Z" fill="#f0d5b0"/><path d="m10 10 3-2 4 2m4 6 3-1m-17 4h3" fill="none" stroke="#efd3ac"/>'],
  enoki:['エノキタケ','#fff8da','<path d="M11 29 4 12l3-1 5 9-2-14 3-1 2 12 2-13 3 1-1 13 4-11 3 2-4 13 5-7 2 2-8 12Z"/><path d="M15 27 9 14l3-1 4 7 3-11 3 1-4 17" fill="#fff4ca" stroke="#ba965e" stroke-width="1.4"/><g stroke-width="1.4"><circle cx="5" cy="12" r="3"/><circle cx="10" cy="7" r="3"/><circle cx="18" cy="5" r="3"/><circle cx="25" cy="8" r="3"/><circle cx="27" cy="15" r="3"/><circle cx="12" cy="14" r="3"/><circle cx="19" cy="11" r="3"/></g>'],
  bunashimeji:['ブナシメジ','#ab7242','<path d="M8 26Q11 22 4 12l6-1 4 6V9l6-1v10l4-5 4 2q-5 7-5 12-8 5-15-1Z" fill="#fff3ce"/><path d="M10 9q0-6 7-6t7 7q-7 5-14-1Z"/><path d="M2 15q0-7 6-7t6 6q-5 5-12 1Z" fill="#88502e"/><path d="M17 17q2-8 8-7 6 1 5 7-6 5-13 0Z"/><path d="m14 8 2-2m3 1h1M6 12h2m14 3 2-2" fill="none" stroke="#efd19b"/><path d="m13 20 1 6m6-6-2 6" stroke="#be9d75"/>'],
  kikurage:['キクラゲ','#54322d','<path d="M12 25Q2 24 2 15 2 9 9 10q0-8 9-7 7 2 4 8 9-4 7 5T16 28Z"/><path d="M5 14Q16 10 13 24q0-12 14-10-2 7-6 7l-4 8Q4 24 5 14Z" fill="#8a4f3d"/><path d="M8 17q4 1 3 5m5-4q1-8 10-5M12 10q2-6 7-3" fill="none" stroke="#dc8c55"/><path d="m12 24 4 4q-2-9 6-11" fill="none"/>'],
  hoe:['石のクワ','#8a5a32','<path d="M6 29 21 8" stroke="#5b3a1e" stroke-width="4"/><path d="M6 29 21 8" stroke="#b07a45" stroke-width="2"/><path fill="#9eacc2" d="m17 4 12 3-2 6-9-1-3-4Z"/><path fill="#dae5e7" d="m19 5 8 2-1 3-6-1Z"/>'],
  fertilizer:['肥料','#9c7a4b','<path d="M8 27h16l2-13-4-6H10l-4 6Z"/><path fill="#6b4f2b" d="M9 14h14l-1 4H10Z"/><path fill="#7fb34d" d="M14 9q-2-6 2-7 2 4-2 7Zm4 0q4-4 7-1-4 3-7 1Z"/>'],
  worm:['ミミズ','#e38776','<path d="M6 24C-3 11 24 25 14 12S29 1 27 11" fill="none" stroke="#643d31" stroke-width="8"/><path d="M6 24C-3 11 24 25 14 12S29 1 27 11" fill="none" stroke="#ed997d" stroke-width="5"/><path d="M11 16v6m4-19 2 5" stroke="#ac5450"/>'],
  komatsuna:['小松菜','#4eae65','<path d="M14 18Q5 17 4 9q-1-9 10-5 6 5 0 14ZM15 21Q12 4 25 4q8 1 2 10-4 6-12 7Z"/><path d="M10 23Q0 17 4 13t10 5Z" fill="#86c853"/><path d="M12 28 9 18l6 5 8-13-5 19Zm2-6L10 8l7 10" fill="#d7ed8a"/>'],
  radish:['ラディッシュ','#ed355d','<path d="M15 12 5 6q7-5 11 2 8-9 13-4-3 8-14 8Z" fill="#7fc649"/><path d="M14 10Q26 8 26 18q0 8-9 9l-1 3-2-3Q5 26 5 18t9-8Z"/><path d="M8 23q9 4 16-1l-7 6-1 2-2-3Z" fill="#fff4df"/><path d="M9 18q0-3 4-4" stroke="#ffbbcf" fill="none"/>'],
  lettuce:['リーフレタス','#7bbd3b','<path d="M6 21Q0 16 5 12q-3-8 6-7 4-6 9 0 9-4 8 6 5 6-4 12Z"/><path d="M15 29Q3 25 4 16q5 4 7-1 2 4 7 5l-1 6Z" fill="#b1df53"/><path d="M14 28Q12 14 22 13q2 4 7 3 1 8-10 13Z" fill="#d8ef80"/><path d="m9 12 4-2 4 4 4-6m-5 20 6-8" fill="none"/>'],
  tomato:['ミニトマト','#e83c29','<circle cx="21" cy="13" r="8"/><circle cx="11" cy="21" r="9" fill="#ff5833"/><path d="M10 13q0-9 8-10M11 13 4 9l4 6-2 3 5-2 5 3-1-4 4-3Zm4-9 5 6 3-4 5 2-4-5Z" fill="#75aa42"/><path d="M7 21v2m17-12 1 2" stroke="#fff0be" stroke-width="3"/>'],
  carrot:['にんじん','#f78c27','<path d="M20 12Q13 6 19 2l3 5 5-5-1 7 5 2q-6 5-11 1Z" fill="#72b134"/><path d="M4 28Q8 9 16 8q9 0 9 9-4 7-21 11Z"/><path d="m10 14 5 3m2 5 3 1m-11-3 2 1" fill="none"/><path d="m14 12 3-1" stroke="#ffe397"/>'],
  edamame:['枝豆','#7fc849','<path d="M3 26q-1-7 5-10-2-6 5-7 1-7 11-6-2 8-6 9 1 7-5 8-2 6-10 6Z"/><path d="M9 29q2-8 9-8 0-5 5-6l5-7q5 7-1 12-1 8-18 9Z" fill="#b4db54"/><path d="m7 21 2-2m3-5 2-2m3-4 2-1m4 13 2-2m-8 7 2-1" stroke="#f3f6ad" stroke-width="2.4"/>'],
  corn:['とうもろこし','#ffca35','<path d="M7 23Q16-5 26 4q8 6-12 23Z"/><path d="m15 10 10 6m-14-1 10 6m2-16L11 22M26 8 14 24" fill="none" stroke="#c58223"/><path d="M4 29Q4 18 2 12q8 1 10 10 4-6 17-6-6 12-25 13Z" fill="#78b44d"/><path d="m6 27 10-4" stroke="#ccec71"/>'],
  pumpkin:['かぼちゃ','#347b47','<path d="M13 10 15 2l5 1-2 8Z" fill="#bc973d"/><path d="M16 8Q4 5 2 16t14 12q13 0 14-10T16 8Z"/><ellipse cx="16" cy="18" rx="9" ry="10" fill="#67a244"/><ellipse cx="16" cy="18" rx="4" ry="10"/><path d="m8 14-1 5m8-6-1 5m7-6 1 4" stroke="#c4d86a"/>'],
  kogomi:['こごみ','#89bd53','<path d="M9 28q-2-9 0-17C12 0 25 1 26 10s-9 13-13 7q-1 6 1 10Z"/><path d="M14 17Q11 8 18 8q6 1 2 6-3 2-3-2" fill="none"/><path d="M9 22Q3 22 3 13q6 1 6 9ZM14 25q2-6 10-5-3 7-10 5Z" fill="#bde671"/>'],
  taranome:['タラの芽','#94bd56','<path d="M12 28 9 17l4-11 3 3 4-7 1 12 6-4q0 13-10 19Z"/><path d="M12 23 4 10l8 3 2 6 5-6-2 13Z" fill="#61a052"/><path d="m11 23 7 1 1 4-6 1Z" fill="#cb865b"/>'],
  takenoko:['タケノコ','#bd7d42','<path d="M18 12 19 3l3 4 5-4-1 10Z" fill="#7fa55d"/><path d="M4 21 13 8l12 1 1 16Q10 32 4 21Z"/><path d="M4 21q13 2 20-12l2 16Q10 32 4 21Z" fill="#e6ad64"/><path d="m12 10 8 6m-9-1 4 5m9-4-6 8" fill="none"/><ellipse cx="14" cy="25" rx="11" ry="4" fill="#ffdf9e" transform="rotate(12 14 25)"/>'],
  wildberry:['野いちご','#ed5354','<path d="M5 16Q3 6 17 7t9 11Q16 40 5 16Z"/><path d="M15 9 19 2M16 8 6 4l3 7 5-1 1 5 4-5 6 2-1-7Z" fill="#77ac4c"/><path d="m10 15 1 1m10-2-1 2m-5 2v1m-2 3 1 1m5-2v1" stroke="#ffeab5"/>'],
  mulberry:['桑の実','#633e70','<path fill="#93bc4f" d="M14 11Q13 2 3 4q0 10 11 7ZM11 12Q16 3 24 3"/><path d="M11 12q3-7 7-2 7-2 6 4 6 1 3 6 4 6-3 7-4 6-8 0-6 0-5-5-6-2-3-7Z"/><path d="M13 12q-4 3 1 6m3-6q5 1 2 5m4 0q4 2 1 5m-8-1q4-5 5 1m-7 1 3 1m3 2 2-1" fill="none" stroke="#c983ae"/>'],
  mizu:['ミズ','#83c776','<path d="m6 27 9-20 3 1-9 21Zm7 0 8-14 3 1-8 15Z"/><path d="M13 14Q4 15 3 5l5 1-1-3q7 0 6 11ZM16 9q3-9 12-5l-3 2 3 2q-6 6-12 1ZM21 19q4-7 9-3l-2 2 1 2q-6 3-8-1Z" fill="#459765"/><path d="m8 25 3 1m3-2 3 2" stroke="#dc7969"/>'],
  chestnut:['山栗','#ae542c','<path d="M4 19Q6 12 15 3q4 6 10 10 7 7 1 13Q11 35 4 19Z"/><path d="M4 19q10 5 24 0Q28 29 16 29T4 19Z" fill="#efc47b"/><path d="m10 24 1 1m4-1v2m5-2 1 1" stroke="#ac713d"/><path d="m9 16 5-7" stroke="#ffbc68" stroke-width="3"/>'],
  walnut:['くるみ','#d99956','<path d="M15 3Q5 5 4 15T15 29Q28 27 28 16T15 3Z"/><path d="M15 3q-5 8 0 26M15 4q6 6 0 24M9 11l-2 6 3 4m11-11 3 6-3 5" fill="none"/><path stroke="#ffe09e" d="m15 7-1 10m6-10 2 2"/>'],
  matsutake:['マツタケ','#a96336','<path d="M12 10Q10 22 5 25q0 6 9 4 5-1 8-16Z" fill="#f3d69d"/><path d="m9 15 12 5 1-6-10-4Z" fill="#ffecbc"/><path d="M7 11Q13-1 23 5q6 4 5 12-11 0-21-6Z"/><path d="m13 9 4-3m6 4 1 3M12 20l-3 5m7-3-2 4" fill="none" stroke="#73482d"/>'],
  yamabudo:['山ぶどう','#79529c','<path d="M15 9q2-6 6-7M16 9 9 3 3 5l3 4-3 3q8 3 13-3Z" fill="#72af51"/><circle cx="22" cy="13" r="5.8"/><circle cx="12" cy="14" r="6" fill="#9a73bc"/><circle cx="17" cy="24" r="5.5"/><circle cx="21" cy="18" r="5" fill="#69488e"/><circle cx="12" cy="21" r="5.3"/><path stroke="#f7dcec" d="m9 12 2-1m9 0 2-1m-4 7 2-1M9 20l1-1"/>'],
  jinenjo:['自然薯','#bd8c5b','<path d="M4 26Q5 17 13 15t7-10l7 3q-1 11-9 13T9 29Z"/><ellipse cx="23.5" cy="6.5" rx="5" ry="3.5" fill="#fff2ce" transform="rotate(19 23 7)"/><path d="m7 19-4-2m8-2-1-4m6 11 2 5m4-8 5 2m-2-7 4 1m-17 5 2-1m4-3 1-1" fill="none"/>'],
  fukinoto:['ふきのとう','#a7ca5c','<path d="M16 28Q2 21 10 5l6 4 5-6q8 7 3 18Z"/><path fill="#ffdf61" d="M9 14q-3-8 3-8 3-6 7 0 6-1 5 6t-15 2Z"/><path d="m13 10 1 1m4-3 1 1" stroke="#b87838"/><path d="M16 28Q3 27 3 11q9 2 13 11 1-6 13-11-1 14-13 17Z" fill="#699f52"/><path d="M16 27q-6-8-2-13l5 3 3-3q2 9-6 13Z" fill="#c3e87a"/>'],
  wood:['木材（丸太）','#d58a49','<path d="M5 15 17 5q5-4 10 2t-1 11L14 28Z"/><path d="m13 14 10-8M17 21l10-9" fill="none"/><ellipse cx="10" cy="21.5" rx="7" ry="8" fill="#ffdc90" transform="rotate(-34 10 21)"/><path d="M11 22q-3-4-4-1c0 4 5 6 6 2q1-5-5-6" stroke="#ab622e" fill="none"/>'],
  lumber:['板材','#bd7440','<path d="m2 14 19-11 9 4v11L11 29l-9-4Z"/><path d="m2 14 19-11 9 4-19 11Z" fill="#ffd891"/><path d="m2 14 9 4v11l-9-4Z" fill="#efb360"/><path d="m2 19 9 4L30 12" fill="none"/><path d="m11 9 9 4v11l4-2V11l-9-4Z" fill="#78a18a"/>'],
  oldRoad:['古い道路','#8b8f8d','<path d="M12 3h8l8 26H4Z"/><path d="M16 5v3m0 4v4m0 5v6" stroke="#fff3cf" stroke-width="2.2"/><path d="m3 14 5-3 2 6-6 3Z" fill="#b9663a"/><path d="M24 9v8" stroke="#f2efe4" stroke-width="3"/><path d="M24 9v2" stroke="#e4632f" stroke-width="3"/>'],
  sand:['砂','#d4aa6c','<path d="M10 3h12l-2 6c6 4 9 10 8 15-1 5-23 5-24 0-1-5 2-11 8-15Z"/><path d="M4 22q7 5 19 0l5-3v5q-1 6-23 2Z" fill="#b4804e" stroke="none"/><path d="M10 9h12M11 9l4 5m5-5-2 3" fill="none"/><path d="m10 20 4-4 7 4Z" fill="#ffe79a"/><circle cx="19" cy="16" r=".7"/>'],
  stone:['自然石','#9eacc2','<path d="m2 21 5-12 13-5 10 12-3 9-16 3Z"/><path fill="#dae5e7" d="m7 9 13-5 2 9-11 4Z"/><path fill="#74879b" d="M11 28v-11l11-4 8 3-3 9Z"/><path fill="#8a9eb4" d="m11 28 9-8 10-4-3 9Z"/>'],
  plantRope:['植物のロープ','#987543','<path d="M25 9C29 28 6 32 4 22C-1 8 17 0 25 9ZM10 20C9 10 19 9 19 14Q20 21 10 20Z" fill-rule="evenodd" fill="#ddae62"/><g fill="none" stroke="#67522f" stroke-width="1.6"><path d="M5 15 10 17M9 8 13 13M17 5 17 11M23 7 19 13M25 14 19 15M23 20 18 18M19 25 15 20M12 27 11 20M6 24 10 19"/><path d="M16 27Q27 19 29 28" stroke="#ce9753" stroke-width="4"/></g>'],
  cloth:['手織り布','#469795','<path d="M4 6 20 3Q26 2 28 7L30 24 9 29 4 25Z"/><path fill="#235854" d="M4 6 9 10V29L3 25Z"/><path fill="none" stroke="#fff0cc" stroke-width="2" d="M9 22 29 17M9 26 29 21M8 11 28 6"/><path fill="#ffce74" d="m16 15 3-4 4 2-3 4Z"/>'],
  weave:['編み地','#cfb364','<path d="M7 4 29 9 24 29 2 24Z"/><path stroke="#786235" fill="none" stroke-width="2.3" d="M11 5 6 25M17 6 12 26M23 7 18 27M6 9 28 14M4 15 26 20M3 20 25 25"/><path stroke="#eadd97" d="M11 7 10 11M15 13 14 17M20 19 19 23M6 18 5 22"/>'],
  staves:['桶板','#cd8c49','<path d="M2 8 21 2 25 6 7 15Z"/><path fill="#e6b575" d="M4 15 23 6 27 11 8 22Z"/><path d="M6 22 26 12 30 18 10 30 6 27Z"/><path fill="#f5d99b" d="m6 22 5 4-1 4-4-3ZM11 19 25 12M8 13 22 6"/>'],
  iron:['鉄板','#7f8d99','<path d="M3 20 20 27 29 12 12 5Z" fill="#5d6b77"/><path d="M3 17 20 24 29 9 12 2Z"/><path fill="#aebbc4" stroke="none" d="m8 15 6-9 4 2-6 9Z"/><g fill="#dfe6ea" stroke-width=".8"><circle cx="12.5" cy="5.3" r="1.3"/><circle cx="25.3" cy="10.2" r="1.3"/><circle cx="6.8" cy="16.2" r="1.3"/><circle cx="19.3" cy="21" r="1.3"/></g><path fill="none" stroke="#b06a3c" d="m17 17 3-1 2-3"/>'],
  vine:['蔦','#759c46','<path fill="none" stroke="#d3af65" stroke-width="3" d="M9 27C2 16 22 7 25 16S8 30 7 17Q6 11 17 4M13 26q-4-11 9-12Q30 13 26 6"/><path d="M15 9Q1 12 4 2Q15 2 15 9ZM18 8Q21 1 29 3Q28 12 18 8ZM22 22Q30 20 30 28Q21 29 22 22Z" fill="#9bc25b"/>'],
  bamboo:['竹材','#9fbd58','<path d="M5 25 16 4l7 3-11 22Z"/><path d="m11 12 8 4m-12 4 8 4M14 9q-7-1-9-6 8-1 9 6Z" fill="#bcd572"/><path d="M17 27 23 11l6 2-6 16Z" fill="#67974e"/><path d="m19 19 8 3"/><ellipse cx="19.5" cy="5.5" rx="4" ry="2" fill="#ffe286"/><ellipse cx="26" cy="12" rx="3.5" ry="1.8" fill="#ffe286"/>'],
  berry:['木の実','#e86550','<path d="M9 16Q11 4 24 3M16 9Q8 0 4 6q6 7 12 3ZM18 8q10-4 12 6-9 2-12-6Z" fill="#7db75d"/><circle cx="10" cy="18" r="6.6"/><circle cx="21" cy="17" r="6.7" fill="#f78954"/><circle cx="16" cy="23" r="6.3" fill="#d64256"/><path d="M7 16h1m10-2h1m-6 7h1" stroke="white"/>'],
  herb:['香草','#70ac62','<path d="M5 27 19 10M14 16Q9 6 25 2q3 12-11 14Z"/><path d="M9 22Q1 20 4 7q11 7 5 15ZM10 21q10-10 19-4-6 12-19 4Z" fill="#aad168"/>'],
  root:['いも','#d39a4d','<path d="M4 17C9 5 21 1 26 7s0 9-1 14-6 8-13 7S0 24 4 17Z"/><path d="M10 15q4-7 10-7" fill="none" stroke="#ffdb90" stroke-width="3"/><path d="m10 22 1 1m8-4 1-1m1-6 1 1"/>'],
  mushroom:['きのこ','#cc7146','<path d="M12 15c1 7-6 13 3 14 10 0 5-6 5-14Z" fill="#ffe1ac"/><path d="M3 16C3 8 10 3 16 3s13 6 13 13q-1 5-13 3T3 16Z"/><path d="M9 11q2-4 6-4" fill="none" stroke="#ffd791"/>'],
  fish:['魚','#68b8c9','<path d="M3 16Q6 6 15 9l-2-5q8 0 8 7l3 3 6-5-1 7 1 7-7-4C18 26 8 25 3 16Z"/><path d="M5 18q10 1 17 1-10 9-17-1Z" fill="#fff3c8"/><path d="M12 12q5 4 0 8" fill="none"/><circle cx="8.5" cy="15" r="1"/>'],
  meat:['肉','#c26a3c','<path d="m13 20-6 2q-6-2-5 2 0 2 3 2-1 6 4 3l2-4 6-3Z" fill="#fff1cc"/><path d="M9 18Q11 2 22 4q9 2 7 12t-15 8Z"/><path d="M15 13q2-5 7-5" stroke="#fcb766" fill="none" stroke-width="3"/>'],
  can:['缶詰','#f59d45','<path d="M6 7v18q10 6 20 0V7Z"/><ellipse cx="16" cy="7" rx="10" ry="4" fill="#dce3e6"/><path d="M6 12q10 5 20 0v9q-10 4-20 0Z" fill="#fff2c4"/>'],
  soil:['土','#b47d50','<path d="m2 21 8-9 8-4 6 7 6 9H3Z"/><path d="m16 14 2 1m-8 4 1-1m9 3 1-1"/>'],
  // A basket of produce for the food stock line (user's pick, Dec 30).
  foodStock:['食材','#c98a44','<path d="M3 13h26l-3 14H6Z"/><path d="M3 13h26" stroke="#7a4a22" stroke-width="2"/><path d="M8 13l3 14M16 13v14M24 13l-3 14" fill="none" stroke="#9a6130" stroke-width="1.6"/><circle cx="11" cy="9" r="4.5" fill="#e8523f"/><circle cx="19" cy="8" r="4" fill="#f3b23a"/><path d="M22 11q2-8 8-7-1 7-8 7Z" fill="#79b65a"/>'],
  water:['飲み水','#58bfdf','<path d="M16 2C13 9 6 13 6 19a10 10 0 1 0 20 0c0-6-7-10-10-17Z"/><path d="M10 19q0 4 4 5" fill="none" stroke="white" stroke-width="3"/>'],
  tentKit:['テント','#ef9950','<path d="M2 26 13 5l11 3 6 16-12 3Z"/><path d="m13 5 5 22M6 25l6-13 2 14Z" fill="#79503e"/><path d="M3 18 1 28m25-10 5 9" fill="none"/>'],
  lanternKit:['ランタン','#486957','<path d="M10 9V7a6 6 0 1 1 12 0v2M9 10l-2 16h18l-2-16Z" fill="none"/><rect x="11" y="10" width="10" height="15" rx="4" fill="#ffd96a"/><path d="M6 11 12 6h8l6 5ZM6 29l2-5h16l2 5Z"/>'],
  toolKit:['工具箱','#dc6543','<path d="M10 11V6h12v5" stroke-width="3" fill="none"/><rect x="2" y="10" width="28" height="17" rx="3"/><path d="M2 17h28M7 22h6" fill="none"/><path d="M13 15h6v5h-6Z" fill="#f4c958"/>'],
  spiceKit:['調味料ボックス','#b67e45','<path d="M4 8h6v12H4Z" fill="#f6ebcd"/><path d="M13 5h6v14h-6Z" fill="#c25028"/><path d="M22 9h6v12h-6Z" fill="#7da046"/><path d="M4 6h6m3-3h6m3 4h6" stroke-width="3"/><path d="M2 16h28l-1 12H3Z"/><path d="M12 21h8" fill="none"/>'],
  raw:['未処理の水','#b5c496','<path d="m5 12 3 16h16l3-16Z"/><path d="M7 12a9 9 0 0 1 18 0M9 18q3-3 6 0t7 0" fill="none"/>']
 }
 const foods=['berry','herb','root','mushroom','fish','meat','can','kogomi','taranome','takenoko','wildberry','mulberry','mizu','chestnut','walnut','matsutake','yamabudo','jinenjo','fukinoto','komatsuna','radish','lettuce','tomato','carrot','edamame','corn','pumpkin','shiitake','nameko','hiratake','maitake','enoki','bunashimeji','kikurage','rubus','beachCherry','almond','crowberry','cranberry','camu','buriti','paraNut']
 for(const [i,base,c] of [[34,'wildberry','#dc3144'],[35,'berry','#f65135'],[36,'walnut','#e7994f'],[37,'yamabudo','#44335c'],[38,'berry','#ba1639'],[39,'tomato','#b2264b'],[40,'chestnut','#cf6220'],[41,'walnut','#ad7851']]){
  drawings[foods[i]]=[Game.foods[i],c,drawings[base][2]]
 }
 const has=k=>Object.hasOwn(drawings,k)
 const names={heart:'体力',food:'満腹度',bag:'携行食',drop:'水分',rain:'湿り',sun:'暑さ',snow:'寒さ',wind:'風よけ',fire:'火力',shield:'雨よけ',moon:'夜',pack:'携行食',cook:'料理'}
 function art(k,n=22){
  const a=drawings[k]
  return a?'<svg class="campIcon" data-icon="'+k+'" aria-hidden="true" width="'+n+'" height="'+n+'" viewBox="0 0 32 32" stroke="#303e35" stroke-linejoin="round" stroke-width="1.75" stroke-linecap="round" fill="'+a[1]+'">'+a[2]+'</svg>':icon(k,n)
 }
 function amount(k,value,missing=false,name=''){
  const label=name||(/^mood\d$/.test(k)?'満足度':'')||(k==='bamboo'&&typeof s!=='undefined'&&s?Game.countries[s.map].material:'')||drawings[k]?.[0]||names[k]||k
  const title=label+' '+value+(missing?' 不足':'')
  return '<span class="resourceMark'+(missing?' missing':'')+'" aria-label="'+title+'" title="'+title+'" role="img">'+art(k,22)+'<b>'+value+'</b></span>'
 }
 function action(a,i){
  if(a==='process')return Game.processes[i]?.key
  if(a==='spa')return ['fire','raw','chair','cup','fire','bed'][i]
  if(a==='worms')return 'worm'
  if(a==='forage')return foods[i]
  if(a==='cellar')return i.startsWith('smoke')?'fire':'cup'
  if(a==='gear')return ({3:'axe',7:'rod',1:'bed',8:'hat',9:'boat',10:'torch',14:'hoe',15:'hammer',16:'sand'})[i]||'hammer'
  if(a==='get')return ['berry','mushroom','rod','meat'][i]
  if(a==='build')return ['tent','wall','floor','sun','bed','lamp','home'][i]
  return ({mine:'stone',pan:'sand',roadside:'oldRoad',wash:'drop',bathe:'drop',rinse:'raw',launder:'raw',mow:'leaf',fetch:'raw',pour:'raw',boil:'cook',drink:'water',heat:'fire',outFire:'drop',kindle:'axe',torch:'torch',cook:'cook',savor:'cook',eat:'food',pack:'pack',ladder:'ladder',care:'hammer',tidy:'broom',rest:'chair',sleep:'moon',moment:'cup',wood:'wood',stone:'stone',sand:'sand',drift:'wood',mixed:'tree',bamboo:'bamboo',unpipe:'x'})[a]||'calendar'
 }
 function supplies(s){
  const parts=new Set(Game.processes.map(p=>p.key).filter(k=>s[k]))
  return ['wood','stone','sand','bamboo','vine',...parts,...(s.iron?['iron']:[])].map(k=>amount(k,s[k]||0)).join('')
 }
 function vitals(p){
  return ['hp','full','hydration'].map((k,i)=>amount(['heart','food','drop'][i],p[k])).join('')+amount(CampIcons.mood(100-p.stress),100-p.stress)
 }
 // A deliberate hold identifies an icon without accidentally executing its action.
 let pending,visible,origin,suppress,hideTimer
 function hide(){
  clearTimeout(pending);clearTimeout(hideTimer);visible?.remove();visible=null;origin=null
 }
 function show(el,touch){
  const name=el.dataset.tip||el.title||el.getAttribute('aria-label')
  if(!name||!el.isConnected)return
  if(touch)suppress={el:el.closest('button,a')||el,until:performance.now()+1400}
  const box=el.getBoundingClientRect(),hint=document.createElement('div')
  hint.id='iconHint';hint.role='tooltip';hint.textContent=name
  ;(el.closest('dialog[open]')||document.body).append(hint)
  visible=hint
  const left=Math.min(innerWidth-hint.offsetWidth-5,Math.max(5,box.left+box.width/2-hint.offsetWidth/2))
  hint.style.left=left+'px';hint.style.top=(box.top>hint.offsetHeight+10?box.top-hint.offsetHeight-7:box.bottom+7)+'px'
  hideTimer=setTimeout(hide,2600)
 }
 const selector='.resourceMark,button[title],button[aria-label],[data-tip],a[title]'
 document.addEventListener('pointerdown',e=>{
  hide();suppress=null
  const el=e.target.closest(selector)
  if(!el||e.pointerType==='mouse')return
  origin=[e.clientX,e.clientY]
  pending=setTimeout(()=>show(el,true),450)
 },true)
 document.addEventListener('pointermove',e=>{
  if(origin&&Math.hypot(e.clientX-origin[0],e.clientY-origin[1])>11)hide()
 },true)
 document.addEventListener('pointerup',()=>{clearTimeout(pending);origin=null;if(suppress)suppress.until=performance.now()+600},true)
 document.addEventListener('pointercancel',hide,true)
 document.addEventListener('click',e=>{
  if(suppress&&suppress.until>performance.now()&&suppress.el.contains(e.target)){
   e.preventDefault();e.stopImmediatePropagation();suppress=null
  }
 },true)
 document.addEventListener('contextmenu',e=>{if(e.target.closest(selector)&&(origin||suppress))e.preventDefault()},true)
 document.addEventListener('pointerover',e=>{
  if(e.pointerType!=='mouse')return
  const el=e.target.closest('.resourceMark')
  if(el&&!el.contains(e.relatedTarget)){hide();pending=setTimeout(()=>show(el,false),270)}
 })
 document.addEventListener('pointerout',e=>{
  if(e.pointerType==='mouse'&&!e.target.closest('.resourceMark')?.contains(e.relatedTarget))hide()
 })
 document.addEventListener('scroll',hide,true)
 // A dish is shown as the finished plate, from the same sheet as the recipe
 // book (cooking.css). Anything else keeps its drawing.
 function dish(i,n=22){
  const source=Game.mealSource(i)
  if(typeof source==='string'&&source!==i)return art(source,n)
  i=source
  return '<picture class="mealPhoto dishPic" aria-hidden="true" style="--cell:'+Math.round(n*1.4)+'px;--col:'+i%10+';--line:'+Math.floor(i/10)+'"></picture>'
 }
 function job(a,i,n=22){
  if(a==='quick')return job(...Game.shortJobs[i],n)
  if(a==='eat'&&Game.mealSource(i)!==i)return dish(i,n)
  return (a==='cook'||a==='savor'||a==='eat')&&Game.recipes[i]?dish(+i,n):art(action(a,i),n)
 }
 return {has,foods,amount,action,art,dish,job,supplies,vitals}
})()
