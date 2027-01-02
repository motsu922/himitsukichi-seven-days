const Salvage=(()=>{
 const furniture=typeof RareFurniture==='undefined'?require('./rare-furniture.js'):RareFurniture
 const appliances={
  tv:['ブラウン管テレビ',.85,.65],microwave:['電子レンジ',.66,.48],radio:['ラジオ',.48,.26],
  fridge:['ミント色の冷蔵庫',.79,.75],washer:['ドラム式洗濯機',.72,.76],
  fan:['レトロ扇風機',.58,.4],heater:['電気ストーブ',.6,.42],
  toaster:['ポップアップトースター',.38,.26],kettle:['電気ケトル',.35,.26],
  riceCooker:['花柄の炊飯器',.36,.37],mixer:['ガラスミキサー',.35,.28],
  coffeeMaker:['コーヒーメーカー',.37,.31],vacuum:['キャニスター掃除機',.75,.7],
  iron:['スチームアイロン',.35,.22],hairDryer:['ヘアドライヤー',.34,.28],
  clock:['ベル付き目覚まし時計',.3,.16],phone:['黒電話',.36,.29],
  boombox:['ダブルラジカセ',.67,.24],turntable:['レコードプレーヤー',.5,.42],
  camera:['二眼レフカメラ',.18,.2],computer:['一体型パソコン',.54,.62],
  gameConsole:['カセット式ゲーム機',.4,.38],guitarAmp:['ギターアンプ',.58,.32],
  projector:['8ミリ映写機',.58,.38],sewingMachine:['手回しミシン',.56,.28]
 }
 const extra=typeof ExtraAppliances==='undefined'?require('./extra-appliances.js'):ExtraAppliances
 const catalog={...appliances,...furniture.catalog,...extra.catalog}
 // Nominal [energy, contentment] shared by resting, device use and the guide.
 const restStats={
  RFsofa:[11,19],RFegg:[8,21],RFrocker:[9,18],RFthrone:[7,20],RFswing:[6,22],massager:[14,24],
  RFcanopy:[17,25],RFhammock:[13,23]
 }
 const names=Object.fromEntries(Object.entries(catalog).map(([key,[name]])=>[key,name]))
 // Paint unlocks are permanent journal entries, never placeable inventory.
 const sprays={sprayBlack:'黒',sprayWhite:'白'}
 for(const [key,color] of Object.entries(sprays))names[key]='スプレー'+color
 const types=Object.keys(names)
 const outings=new Set(['wood','stone','mixed','drift','bamboo','get','fetch'])

 // Resolve a camp's roll before advancing the clock. Reopening a plan or
 // changing the destination on the same turn cannot change the discovery.
 function odds(s){
  // The discovery book follows the player to the next spot. Check physical
  // finds as well for saves that predate the book.
  // A starter item is not a discovery. Preserve the first real find's odds
  // even after placing it, without excluding later copies of the same type.
  const earned=([k,n])=>n>(s.packedFind===k?1:0)
  if(s.collection&&Object.entries(s.collection).some(earned))return 200
  if(s.salvage&&Object.entries(s.salvage).some(earned))return 200
  if(s.layout?.some(p=>p.type!==s.packedFind&&Object.hasOwn(catalog,p.type)))return 200
  return 20
 }
 function pick(s,op){
  if(!outings.has(op))return null
  let n=Math.imul(s.site?.x||0,73856093)^Math.imul(s.site?.z||0,19349663)
  n^=Math.imul(s.clockMinutes||0,0x9e3779b1)^Math.imul(s.map+1,83492791)^Math.imul(s.turn+1,0x9e3779b9)
  n=Math.imul(n^(n>>>16),0x7feb352d)
  n=Math.imul(n^(n>>>15),0x846ca68b)
  n=(n^(n>>>16))>>>0
  const every=odds(s)
  if(n%every)return null
  const choices=available(s)
  return choices[(n/every)%choices.length]
 }
 function available(s,fallback=Object.keys(catalog)){
  const fresh=types.filter(k=>!s.collection?.[k]&&!s.salvage?.[k]&&!s.layout?.some(p=>p.type===k))
  return fresh.length?fresh:fallback
 }
 function receive(s,found,count=1){
  s.salvage??={};s.collection??={}
  if(!sprays[found])s.salvage[found]=(s.salvage[found]||0)+count
  s.collection[found]=(s.collection[found]||0)+count
 }
 // A fresh main save gets one choice. Restarts already own the item through
 // heirlooms (or the permanent spray unlock), so just preserve its origin.
 function pack(s,previous,choice){
  if(Object.hasOwn(s,'packedFind'))return
  const k=previous?previous.packedFind:choice
  s.packedFind=types.includes(k)?k:null
  if(!previous&&s.packedFind)receive(s,s.packedFind)
 }

 // All models face +Z, with their rubber feet on Y=0. The caller batches
 // these primitives with the camp furniture or attaches them at a find site.
 function draw(w,type,active=false){
  if(extra.catalog[type])return extra.draw(w,type,active)
  if(furniture.catalog[type])return furniture.draw(w,type)
  const {box,rod,quad,tri}=w,{cos,sin,PI}=Math
  const rubber='#191d1e',charcoal='#303941',steel='#cbd6da',nickel='#ddd7bf',rust='#9a532d'
  const ivory='#ebdcb9',red='#ae3924',mint='#70aca4',teal='#24605d',gold='#ce9e4b'
  const glass='#2c4954',chrome='#d7e1dd'
  const lamp=active?'#a2ff54':'#793123',lit=active?'#fff087':'#262d32',hot=active?'#ff5520':'#673a31'
  // Cross sections for spun metal, enamel, glass and rubber parts.
  function drum(x,y,z,r,h,c,top=r,n=20){
   rod([x,y,z],[x,y+h,z],r,c,top,n)
  }
  function pipe(radius,color,...points){
   for(let i=1;i<points.length;i++)rod(points[i-1],points[i],radius,color,radius,7)
  }
  function hoop(x,y,z,r,c,gauge=.003,n=24){
   const p=j=>[x+r*cos(j*PI*2/n),y+r*sin(j*PI*2/n),z]
   for(let i=0;i<n;i++)rod(p(i),p(i+1),gauge,c,gauge,5)
  }
  function grille(x,y,z,r){
   disk(x,y,z,r,.005,steel)
   disk(x,y,z+.005,r*.93,.005,rubber)
   for(let j=-8;j<=8;j++){
    const t=j*.101
    box(x,y+r*t,z+.011,2*r*Math.sqrt(.83-t*t),r*.044,.002,'#756f60')
   }
  }
  function feet(x,z,r,h){
   for(const a of [-x,x])for(const b of [-z,z])rod([a,0,b],[a,h,b],r,rubber,r*1.24,8)
  }
  function disk(x,y,z,r,h,c){
   rod([x,y,z],[x,y,z+h],r,c,r,24)
  }
  function dial(x,y,z,r,a){
   disk(x,y,z,r,.009,rubber)
   disk(x,y,z+.009,r*.88,.012,steel)
   disk(x,y,z+.021,r*.733,.009,charcoal)
   box(x,y,z+.031,r*.31,r*1.31,.007,nickel,0,a)
   for(let j=-4;j<=4;j++){
    const b=j*.589
    box(x-r*1.18*sin(b),y+r*1.18*cos(b),z+.002,.003,.008,.004,steel,0,b)
   }
  }
  function antenna(a,b){
   const mid=a.map((v,i)=>v*.48+b[i]*.52)
   rod(a,mid,.007,steel,.006,8);rod(mid,b,.0045,nickel,.0037,8)
   rod(b,[b[0],b[1]+.013,b[2]],.008,rubber,.007,8)
  }
  function scratches(x,y,z,width){
   for(let j=0;j<13;j++){
    const a=x+width*sin(j*8.2)*.4,b=z+.072*cos(j*3.433)
    tri([a,y,b],[a+.007,y,b+.005],[a+width*.084,y,b+.009],j%3?'#756654':rust)
   }
  }
  if(sprays[type]){
   const black=type==='sprayBlack',paint=black?'#191d23':'#fffcf3',ink=black?'#f8edcc':'#152e37'
   // Rolled steel rims, enamel colour swatch and exposed red nozzle.
   drum(0,0,0,.036,.005,steel,.039,32)
   drum(0,.005,0,.038,.155,paint,.038,32)
   drum(0,.015,0,.0383,.028,teal,.0383,32)
   drum(0,.043,0,.0383,.005,gold,.0383,32)
   drum(0,.145,0,.0383,.006,ink,.0383,32)
   drum(0,.16,0,.039,.005,chrome,.038,32)
   drum(0,.165,0,.037,.013,steel,.016,32)
   drum(0,.178,0,.017,.005,chrome)
   drum(0,.183,0,.004,.005,charcoal)
   drum(0,.188,0,.012,.015,'#ed4724')
   disk(.003,.195,.011,.0034,.0015,ivory)
   disk(.003,.195,.0125,.0016,.001,charcoal)
   // A two-tone droplet faces the catalogue camera.
   const mark=(u,y)=>[.0195+.866*u,y,.0338-.5*u]
   const drop=t=>mark(.019*sin(t)*(1-.45*cos(t)),.094+.032*cos(t))
   for(let j=0;j<24;j++)tri(mark(0,.094),drop((j+1)*PI/12),drop(j*PI/12),j<12?ink:gold)
  }else if(type==='tv'){
   feet(.333,.176,.031,.045)
   // Wood veneer case, tapered rear tube housing and a stepped metal bezel.
   box(0,.338,.039,.845,.59,.443,'#865438')
   box(0,.334,-.227,.656,.431,.103,'#454039')
   box(0,.329,-.295,.393,.293,.057,charcoal)
   for(let j=-9;j<=9;j++)box(j*.029,.492,-.281,.012,.076,.008,rubber)
   for(let s of [-1,1])for(let j=0;j<8;j++)
    box(s*.423,.414+j*.018,-.067,.003,.008,.163,'#472b1e')
   box(0,.34,.263,.809,.548,.022,'#ac9876')
   box(0,.34,.276,.793,.535,.013,charcoal)
   box(-.08,.342,.284,.602,.496,.009,rubber)
   // Strongly rounded glass, slightly domed toward the viewer. Use a
   // continuous cool sky reflection across the top third of the dark CRT.
   const screen=(i,j,r=1)=>{
    const x=i/10.5-1,y=j/6-1
    return [-.08+.285*r*x*(1-.128*y**8),.342+.216*r*y*(1-.128*x**8),r===1?.291+.032*(1-x*x)*(1-y*y):.299]
   }
   const testCard=['#dae3db','#fff35c','#31d4cb','#5cbb46','#d467bf','#c43f28','#4163ba']
   for(let i=0;i<21;i++)for(let j=0;j<12;j++){
    const c=active?(j<2?'#344653':testCard[Math.floor(i/3)]):j>8?'#526c75':j>6?'#435d69':'#2a4049'
    quad(screen(i,j),screen(i+1,j),screen(i+1,j+1),screen(i,j+1),c,.81+.18*sin(i*PI/21))
   }
   for(const j of [0,12])for(let i=0;i<21;i++)
    quad(screen(i,j),screen(i+1,j),screen(i+1,j,1.039),screen(i,j,1.039),'#978c74')
   for(const i of [0,21])for(let j=0;j<12;j++)
    quad(screen(i,j),screen(i,j+1),screen(i,j+1,1.039),screen(i,j,1.039),'#978c74')
   box(.305,.34,.285,.145,.497,.011,'#423e38')
   dial(.305,.496,.29,.051,.43);dial(.305,.357,.29,.045,-.94)
   for(let j=0;j<12;j++)box(.305,.121+.011*j,.293,.109,.006,.006,rubber)
   box(.292,.269,.294,.058,.018,.008,nickel)
   box(.351,.269,.295,.015,.014,.009,lamp)
   rod([0,.633,-.081],[0,.674,-.081],.084,charcoal,.052)
   for(const j of [-1,1])antenna([j*.035,.665,-.081],[j*.298,1.025+j*.052,-.105])
   scratches(.14,.6336,.126,.553)
  }else if(type==='microwave'){
   const enamel='#dbcfae'
   feet(.261,.15,.022,.023)
   box(0,.208,-.033,.655,.37,.396,enamel)
   box(0,.207,-.233,.591,.313,.011,'#aaa591')
   for(let j=0;j<9;j++)for(const k of [-1,1])
    box(k*.328,.286,-.189+.021*j,.003,.101,.01,'#4d524e')
   // Inset oven window behind a metal mesh, thick gasket and side handle.
   box(0,.208,.169,.642,.354,.012,rubber)
   box(-.073,.208,.183,.479,.34,.022,'#c9bda3')
   box(-.087,.21,.195,.416,.278,.011,charcoal)
   box(-.087,.21,.202,.378,.234,.007,active?'#ffb359':'#1d3136')
   for(let j=-8;j<=8;j++)box(-.087,.209+j*.012,.206,.372,.002,.002,'#394c4e')
   for(const k of [-1,1])box(.144,.206+k*.123,.212,.031,.027,.04,'#8e8779')
   box(.144,.206,.229,.036,.273,.022,nickel)
   box(.246,.208,.185,.138,.341,.024,enamel)
   box(.246,.335,.199,.103,.04,.006,active?'#8ccb83':'#243c3b')
   dial(.246,.252,.197,.034,.98);dial(.246,.152,.197,.034,-.67)
   box(.246,.073,.204,.102,.037,.014,'#928778')
   for(let j=0;j<10;j++)box(.04+.022*j,.3936,-.129,.011,.002,.136,'#6e685b')
   scratches(-.148,.394,.033,.387)
   for(const a of [-.283,.267])box(a,.046,.197,.029,.008,.003,rust)
  }else if(type==='radio'){
   feet(.173,.073,.014,.017)
   box(0,.15,-.014,.479,.268,.198,'#964020')
   box(0,.15,.086,.46,.24,.014,'#ddb97d')
   box(0,.15,.094,.435,.218,.011,charcoal)
   // Large slatted speaker, AM/FM tuning window and mechanical pointer.
   grille(-.103,.15,.099,.101)
   box(.111,.201,.102,.178,.073,.006,active?lit:'#cebe86')
   for(let j=0;j<=19;j++)box(.036+j*.008,.217,.106,.002,j%4?.015:.028,.003,'#4c3f32')
   box(.137,.201,.108,.004,.069,.004,'#b6351a')
   box(.111,.186,.107,.157,.004,.003,rubber)
   dial(.064,.108,.095,.031,.3);dial(.159,.108,.095,.031,-1.1)
   for(const a of [-.193,.193]){
    box(a,.314,-.017,.016,.105,.028,steel)
    box(a,.288,-.017,.032,.014,.047,rubber)
   }
   box(0,.368,-.017,.405,.022,.033,rubber)
   antenna([.17,.278,-.075],[-.146,.685,-.106])
   for(let i=0;i<4;i++)box(.031+.03*i,.29,.038,.023,.02,.03,i===0?'#d46535':nickel)
   scratches(-.058,.2847,-.008,.256)
  }else if(type==='fridge'){
   feet(.29,.264,.041,.084)
   box(0,.826,-.048,.768,1.515,.634,'#52857e')
   box(0,.83,.271,.754,1.462,.018,rubber)
   // Two enamel doors with inset trim and bright, curved latch handles.
   for(const [y,h,handle] of [[.582,.948,.949],[1.322,.486,1.181]]){
    box(0,y,.3,.757,h,.052,mint)
    box(0,y,.328,.71,h-.054,.016,'#83bbae')
    for(const a of [-1,1])box(.367,y+a*(h/2-.066),.294,.039,.07,.05,steel)
    pipe(.017,chrome,[-.31,handle,.328],[-.279,handle,.357],[-.112,handle,.357],[-.077,handle,.327])
   }
   box(.204,1.434,.34,.196,.044,.01,active?lamp:teal)
   for(let i=0;i<5;i++)box(.142+i*.032,1.434,.348,.015,.028,.007,nickel,0,-.24)
   box(0,.723,-.348,.667,1.222,.033,charcoal)
   for(let j=0;j<14;j++)box(-.304+.047*j,.728,-.368,.013,1.149,.013,rubber)
   scratches(0,1.584,-.106,.708)
  }else if(type==='washer'){
   feet(.276,.274,.045,.045)
   box(0,.459,-.031,.701,.832,.677,'#e3ded1')
   box(0,.865,-.019,.716,.052,.702,nickel)
   box(0,.778,.318,.685,.139,.023,steel)
   box(-.224,.779,.331,.194,.108,.009,ivory)
   box(-.224,.807,.336,.131,.021,.005,charcoal)
   box(.205,.788,.332,.209,.076,.008,active?'#96bfdf':rubber)
   for(let j=0;j<5;j++)box(.135+j*.037,.732,.336,.026,.014,.009,j===4?teal:chrome)
   dial(-.023,.778,.332,.052,-.64)
   disk(0,.398,.305,.281,.022,charcoal)
   disk(0,.398,.326,.262,.022,chrome)
   disk(0,.398,.348,.221,.021,glass)
   disk(0,.398,.369,.178,.004,'#22343c')
   hoop(0,.398,.373,.177,'#445d65',.004)
   box(.237,.397,.361,.039,.13,.029,nickel)
   box(-.249,.114,.314,.113,.084,.015,steel)
   scratches(-.088,.892,.107,.573)
  }else if(type==='fan'){
   drum(0,0,0,.181,.022,teal)
   drum(0,.022,0,.179,.039,mint,.148)
   for(let j=-1;j<=2;j++)box(.029*j-.014,.064,.085,.022,.015,.041,j===2?red:ivory)
   drum(0,.05,-.038,.038,.346,mint,.031)
   drum(0,.385,-.038,.022,.209,steel)
   disk(0,.586,-.171,.092,.189,teal)
   // The five swept vanes sit between the motor and a domed wire guard.
   for(let j=0;j<5;j++){
    const a=2*j*PI/5+(active?.48:0),p=(f,d)=>[f*cos(a)-d*sin(a),.586+f*sin(a)+d*cos(a),.061+d*.28]
    quad(p(.026,-.021),p(.197,-.063),p(.239,.019),p(.173,.111),mint)
    tri(p(.026,-.021),p(.173,.111),p(.062,.074),'#82c6b5')
   }
   for(const z of [.019,.111])hoop(0,.586,z,.261,teal,.007,32)
   hoop(0,.586,.137,.162,steel)
   for(let j=0;j<24;j++){
    const p=(r,z)=>[r*cos(j*PI/12),.586+r*sin(j*PI/12),z]
    pipe(.0026,steel,p(.052,.147),p(.167,.139),p(.26,.111),p(.26,.019))
   }
   disk(0,.586,.103,.063,.052,teal);disk(0,.586,.155,.042,.007,active?lit:nickel)
  }else if(type==='heater'){
   box(0,.024,0,.59,.048,.414,'#533f35')
   box(0,.292,-.024,.545,.497,.335,'#b5642e')
   box(0,.321,.156,.484,.331,.034,charcoal)
   box(0,.329,.172,.442,.284,.014,'#a28e6a')
   for(let j=0;j<3;j++){
    const y=.219+.103*j
    rod([-.204,y,.183],[.204,y,.183],.016,hot)
    if(active)box(0,y,.199,.392,.012,.002,'#ffce52')
   }
   for(let i=-5;i<=5;i++)box(i*.042,.326,.195,.006,.319,.008,steel)
   for(const y of [.224,.31,.407])box(0,y,.201,.495,.009,.008,steel)
   dial(.206,.101,.141,.04,.54)
   box(-.149,.1,.149,.17,.044,.014,rubber)
   box(-.175,.1,.157,.012,.04,.003,lamp)
   box(0,.553,-.012,.554,.028,.35,'#4c4035')
   for(let i=-5;i<=5;i++)box(.04*i,.57,-.025,.019,.009,.204,rubber)
   for(let j=-1;j<=1;j++)box(0,.57,.124+j*.018,.442,.003,.006,rust)
  }else if(type==='toaster'){
   box(-.015,.018,0,.322,.036,.228,rubber)
   box(-.015,.119,0,.316,.188,.224,red)
   box(-.015,.208,0,.316,.032,.219,chrome)
   for(const j of [-1,1]){
    box(-.014,.224,j*.05,.242,.003,.048,active?hot:rubber)
    for(const k of [-1,1])box(-.014,.227,j*.05+k*.016,.229,.003,.003,steel)
   }
   box(.145,.139,0,.009,.115,.013,charcoal)
   box(.163,.167,0,.04,.024,.079,rubber)
   dial(-.098,.087,.094,.031,.4)
   box(.012,.085,.114,.084,.017,.008,nickel)
  }else if(type==='kettle'){
   drum(-.009,0,0,.108,.021,rubber)
   drum(-.009,.021,0,.114,.057,teal,.123)
   drum(-.009,.078,0,.123,.155,mint,.085)
   drum(-.009,.233,0,.089,.021,teal,.066)
   drum(-.009,.254,0,.022,.024,rubber)
   rod([-.086,.114,0],[-.153,.221,0],.046,mint,.022)
   rod([-.153,.221,0],[-.155,.225,0],.017,glass)
   pipe(.016,rubber,[.06,.227,0],[.139,.235,0],[.155,.206,0],[.147,.104,0],[.094,.064,0])
   box(-.009,.15,.11,.022,.094,.014,active?'#76d6ff':glass)
   for(let i=0;i<4;i++)box(-.009,.12+.02*i,.118,.015,.002,.002,chrome)
  }else if(type==='riceCooker'){
   drum(0,0,0,.137,.025,charcoal)
   drum(0,.025,0,.148,.184,ivory,.16)
   drum(0,.209,0,.165,.021,steel);drum(0,.23,0,.158,.033,nickel,.093)
   for(const j of [-1,1])box(j*.159,.165,0,.04,.026,.093,'#574034')
   box(0,.276,0,.12,.027,.032,'#574034')
   box(0,.106,.15,.082,.093,.033,'#a86836')
   box(0,.111,.174,.051,.026,.019,active?hot:nickel)
   for(const side of [-1,1])for(let i=0;i<6;i++){
    const a=i*PI/3
    const x=side*(.102+.021*cos(a))
    disk(x,.134+.022*sin(a),Math.sqrt(.155**2-x*x)-.016,.012,.024,i%2?rust:gold)
   }
  }else if(type==='mixer'){
   drum(-.022,0,0,.129,.018,rubber)
   drum(-.022,.018,0,.125,.145,red,.093)
   drum(-.022,.163,0,.092,.034,steel)
   drum(-.022,.197,0,.082,.246,'#74b2bf',.115,10)
   for(let j=0;j<10;j++){
    const a=j*PI/5,p=(r,y)=>[-.022+r*sin(a),y,r*cos(a)]
    pipe(.004,'#bfd5c5',p(.082,.197),p(.115,.443))
   }
   drum(-.022,.443,0,.119,.03,rubber);drum(-.022,.473,0,.044,.016,steel)
   pipe(.011,chrome,[.075,.412,0],[.156,.414,0],[.159,.278,0],[.066,.26,0])
   dial(-.022,.079,.102,.034,-.61)
   disk(.043,.061,.098,.008,.012,lamp)
  }else if(type==='coffeeMaker'){
   box(0,.019,0,.351,.038,.302,rubber)
   box(0,.228,-.099,.322,.405,.102,'#572c21')
   box(.109,.216,.03,.108,.41,.174,'#6d4845')
   box(-.056,.394,.032,.216,.097,.193,charcoal)
   drum(-.056,.291,.045,.068,.062,'#6d4845',.092)
   drum(-.056,.038,.042,.093,.013,steel)
   drum(-.056,.051,.042,.089,.144,glass,.082)
   drum(-.056,.195,.042,.084,.051,glass,.057)
   drum(-.056,.246,.042,.069,.021,rubber)
   pipe(.011,charcoal,[-.106,.24,.093],[-.159,.237,.093],[-.163,.123,.093],[-.112,.113,.093])
   box(.113,.316,.119,.063,.028,.011,lamp)
   for(let i=0;i<7;i++)box(.111,.147+.018*i,.119,.045,.004,.007,nickel)
  }else if(type==='vacuum'){
   // Barrel canister with rubber wheels, a corrugated hose and steel wand.
   for(const s of [-1,1]){
    rod([-.139+s*.131,.109,-.161],[-.139+s*.165,.109,-.161],.109,rubber)
    rod([-.139+s*.165,.109,-.161],[-.139+s*.171,.109,-.161],.062,steel)
   }
   box(-.139,.144,-.081,.286,.193,.458,'#8c3121')
   box(-.139,.245,-.081,.258,.078,.425,red)
   box(-.139,.294,-.074,.134,.026,.042,charcoal)
   box(-.139,.285,-.216,.089,.017,.036,lamp)
   disk(-.139,.154,.145,.066,.034,steel)
   const hose=t=>[-.139+.365*(.5-.5*cos(t*PI)),.154+.689*t+.132*sin(t*PI),.169+.124*sin(PI*t)-.318*t*t]
   for(let j=0;j<40;j++)rod(hose(j/40),hose((j+1)/40),j%2?.03:.027,j%2?charcoal:rubber,.028,8)
   pipe(.025,rubber,hose(1),[.221,.794,-.111],[.218,.661,-.076])
   pipe(.019,chrome,[.218,.661,-.076],[.218,.042,.264])
   box(.218,.027,.269,.291,.054,.128,charcoal)
   box(.218,.056,.27,.256,.006,.037,red)
  }else if(type==='iron'){
   // Tapered sole, enamel tank, temperature wheel and open handle.
   for(const [y,f,c] of [[0,1,chrome],[.021,.97,teal],[.048,.88,mint]]){
    const p=(i,h)=>[-.006+.161*cos(i*PI/12)*f,y+h,.091*sin(i*PI/12)*f*(.8+.19*cos(i*PI/12))]
    const h=y===.048?.049:.027
    for(let j=0;j<24;j++){
     quad(p(j,0),p(j+1,0),p(j+1,h),p(j,h),c)
     tri(p(j,h),p(j+1,h),[0,y+h,0],c)
    }
   }
   drum(.002,.096,0,.039,.019,rubber)
   pipe(.019,ivory,[-.101,.076,0],[-.066,.162,0],[.102,.162,0],[.118,.073,0])
   box(.064,.166,.014,.021,.017,.019,lamp)
  }else if(type==='hairDryer'){
   // Lying on its side, the grip extends towards the viewer.
   rod([-.088,.066,-.051],[.112,.066,-.051],.044,'#a83b4b',.066,20)
   rod([-.16,.066,-.051],[-.084,.066,-.051],.027,rubber,.044)
   rod([.112,.066,-.051],[.138,.066,-.051],.066,steel,.051)
   for(let i=-3;i<=3;i++)box(.138,.066+.01*i,-.051,.002,.004,.069,rubber)
   rod([.063,.044,-.04],[.097,.027,.111],.033,'#a83b4b',.027)
   box(.081,.063,.052,.026,.013,.03,charcoal)
   box(.081,.071,.052,.013,.004,.016,lamp)
  }else if(type==='clock'){
   for(const s of [-1,1]){
    drum(s*.092,0,.03,.011,.013,rubber)
    pipe(.011,steel,[s*.092,.011,.03],[s*.061,.062,0])
    pipe(.007,steel,[s*.052,.233,0],[s*.094,.303,0])
    rod([s*.076,.268,0],[s*.097,.308,0],.051,red,.025)
   }
   disk(0,.147,-.059,.126,.11,red)
   disk(0,.147,.051,.112,.009,nickel)
   disk(0,.147,.06,.104,.006,active?lit:ivory)
   for(let i=0;i<12;i++){
    const a=PI*i/6
    box(.089*sin(a),.147+.089*cos(a),.068,.007,.017,.003,charcoal,0,-a)
   }
   pipe(.005,charcoal,[-.052,.177,.071],[0,.147,.071],[.022,.225,.071])
   disk(0,.147,.071,.009,.005,red)
   pipe(.006,steel,[0,.272,0],[0,.337,0])
   box(0,.331,0,.063,.015,.017,steel)
  }else if(type==='phone'){
   box(0,.044,0,.283,.088,.249,rubber)
   box(0,.091,-.054,.248,.061,.139,charcoal)
   drum(0,.088,.046,.077,.008,steel)
   drum(0,.096,.046,.046,.006,rubber)
   drum(0,.102,.046,.029,.003,active?lit:ivory)
   for(let i=0;i<10;i++)drum(.061*cos(i*.54),.096,.046+.061*sin(i*.54),.012,.003,rubber)
   for(const s of [-1,1]){
    drum(s*.12,.119,-.059,.05,.046,rubber,.032)
    drum(s*.12,.163,-.059,.032,.017,charcoal)
   }
   pipe(.021,rubber,[-.119,.166,-.059],[-.081,.183,-.059],[.081,.183,-.059],[.119,.166,-.059])
   const cable=i=>[-.14-.014*cos(i*PI/3),.153-.004*i,-.047+.014*sin(i*PI/3)]
   for(let i=0;i<29;i++)pipe(.004,charcoal,cable(i),cable(i+1))
  }else if(type==='boombox'){
   box(0,.141,-.012,.646,.282,.203,'#474d4d')
   box(0,.138,.093,.63,.25,.012,steel)
   for(const s of [-1,1]){
    grille(.219*s,.13,.1,.09)
    box(.061*s,.109,.103,.115,.098,.009,rubber)
    box(.061*s,.114,.109,.091,.052,.005,charcoal)
    for(const j of [-1,1])disk(.061*s+j*.022,.118,.112,.011,.004,nickel)
    dial(.256*s,.241,.085,.018,1.46)
    box(.231*s,.309,-.052,.018,.103,.027,rubber)
   }
   box(0,.249,.102,.386,.036,.009,lit)
   for(let j=-13;j<=13;j++)box(.013*j,.256,.109,.002,j%3?.009:.018,.004,nickel)
   box(-.1,.248,.112,.005,.031,.003,red)
   box(0,.361,-.052,.479,.024,.033,rubber)
   for(let j=0;j<7;j++)box(-.099+j*.033,.189,.103,.029,.019,.013,j===0?red:nickel)
   antenna([.213,.28,-.096],[-.267,.552,-.079])
  }else if(type==='turntable'){
   feet(.188,.152,.026,.022)
   box(0,.063,0,.489,.087,.411,'#905534')
   box(0,.107,0,.47,.018,.39,steel)
   drum(-.033,.116,0,.176,.031,charcoal)
   drum(-.033,.147,0,.169,.006,rubber,undefined,40)
   drum(-.033,.153,0,.052,.003,red)
   drum(-.033,.156,0,.021,.003,ivory)
   drum(-.033,.159,0,.005,.016,steel)
   drum(.181,.113,-.131,.036,.068,rubber)
   const tip=active?.089:.187
   pipe(.007,chrome,[.183,.179,-.161],[.177,.181,.049],[tip,.179,.081])
   box(tip,.168,.088,.027,.023,.041,charcoal)
   drum(.177,.117,.154,.018,.023,lamp)
  }else if(type==='camera'){
   box(0,.105,-.018,.145,.21,.159,rubber)
   box(0,.105,.062,.121,.183,.013,steel)
   for(const y of [.062,.147]){
    disk(0,y,.066,.041,.017,charcoal)
    disk(0,y,.083,.036,.005,chrome)
    disk(0,y,.088,.029,.009,glass)
    disk(-.01,y+.009,.097,.006,.001,active?lit:steel)
   }
   for(const a of [-1,1])rod([a*.071,.116,-.041],[a*.088,.116,-.041],.022,steel)
   box(0,.217,-.018,.135,.026,.123,charcoal)
   box(0,.256,-.074,.131,.063,.01,rubber)
   for(const s of [-1,1])box(.061*s,.243,-.017,.009,.058,.117,charcoal)
  }else if(type==='computer'){
   box(0,.253,-.098,.5,.506,.409,'#b4a685')
   box(0,.258,.109,.471,.462,.023,ivory)
   box(0,.308,.129,.394,.296,.023,charcoal)
   box(0,.308,.144,.362,.259,.016,active?'#174f3e':'#25393b')
   if(active)for(let i=0;i<7;i++){
    const width=.099+.058*(i%4)
    box(-.159+width/2,.398-i*.023,.154,width,.006,.003,'#adf1ad')
   }
   box(.082,.099,.121,.206,.018,.009,rubber)
   disk(-.172,.098,.121,.012,.004,lamp)
   box(0,.026,.224,.502,.052,.156,nickel)
   for(let j=0;j<4;j++)for(let i=-7;i<=7;i++){
    if(j===3&&Math.abs(i)<4)continue
    box(.031*i,.056,.174+j*.033,.026,.014,.028,(i===7||i===-7)?steel:ivory)
   }
   box(0,.056,.273,.206,.014,.028,ivory)
   for(let i=0;i<9;i++)box(-.186+i*.046,.507,-.199,.024,.002,.116,charcoal)
  }else if(type==='gameConsole'){
   box(0,.041,-.054,.366,.082,.236,'#52495b')
   box(0,.085,-.054,.352,.028,.221,'#aaaab2')
   box(0,.101,-.087,.23,.015,.064,rubber)
   box(0,.144,-.087,.196,.116,.034,'#416175')
   box(0,.162,-.068,.147,.056,.004,'#d48b54')
   box(-.137,.102,.009,.036,.019,.034,lamp)
   box(.119,.103,.009,.054,.018,.037,'#765996')
   box(-.023,.021,.133,.193,.042,.093,'#989598')
   box(-.077,.046,.133,.048,.009,.014,rubber)
   box(-.077,.046,.133,.014,.009,.048,rubber)
   for(let i=0;i<2;i++)drum(.025+i*.024,.042,.139-.014*i,.011,.009,i?red:gold)
   pipe(.004,rubber,[.128,.052,.06],[.129,.029,.141],[.073,.022,.149])
  }else if(type==='guitarAmp'){
   feet(.211,.118,.027,.041)
   box(0,.264,-.013,.564,.451,.283,rubber)
   box(0,.237,.132,.519,.354,.018,'#825e36')
   for(let j=-17;j<=17;j++)box(j*.014,.236,.142,.004,.331,.003,'#45392c')
   for(let i=-10;i<=10;i++)box(0,.237+i*.016,.145,.491,.004,.003,'#b59965')
   for(const j of [-1,1])for(const k of [-1,1])box(.261*j,.266+.198*k,.131,.038,.045,.032,steel)
   box(0,.448,.129,.463,.061,.012,'#6c522a')
   for(let j=-3;j<=3;j++)disk(j*.049,.448,.137,.017,.018,nickel)
   disk(.201,.449,.138,.011,.008,lamp)
   pipe(.017,charcoal,[-.103,.481,0],[-.086,.528,0],[.086,.528,0],[.103,.481,0])
  }else if(type==='projector'){
   box(0,.028,0,.43,.056,.244,rubber)
   box(0,.201,-.043,.334,.307,.173,'#73887e')
   rod([-.152,.221,-.041],[-.254,.221,-.041],.06,charcoal)
   rod([-.257,.221,-.041],[-.265,.221,-.041],.052,active?lit:glass)
   for(const s of [-1,1]){
    pipe(.022,charcoal,[0,.316,0],[.139*s,.452,0])
    const x=.139*s,y=.452
    disk(x,y,.012,.129,.048,'#504334')
    disk(x,y,.061,.125,.011,steel)
    for(let i=0;i<5;i++)disk(x+.077*sin(i*PI*.4),y+.077*cos(i*PI*.4),.073,.033,.004,rubber)
    disk(x,y,.073,.024,.016,chrome)
   }
   dial(.054,.166,.046,.049,.67)
   for(let j=-3;j<=3;j++)box(-.074,.188+j*.018,.045,.093,.009,.006,charcoal)
  }else if(type==='sewingMachine'){
   box(0,.036,0,.54,.072,.27,'#884e2f')
   box(0,.076,0,.494,.021,.229,rubber)
   box(-.11,.09,.005,.122,.008,.104,steel)
   drum(.109,.087,0,.079,.221,rubber,.054)
   rod([-.142,.292,0],[.182,.292,0],.046,rubber,.067)
   drum(-.143,.187,0,.038,.142,rubber,.054)
   drum(-.143,.097,0,.004,.1,chrome)
   box(-.143,.1,0,.022,.007,.042,steel)
   rod([.164,.293,0],[.224,.293,0],.018,steel)
   rod([.195,.293,0],[.217,.293,0],.094,charcoal)
   rod([.217,.293,0],[.223,.293,0],.075,gold)
   rod([.219,.34,.028],[.258,.34,.028],.011,rubber)
   drum(-.043,.317,0,.006,.116,steel)
   drum(-.043,.348,0,.021,.062,red)
   pipe(.0018,ivory,[-.047,.408,0],[-.143,.346,0],[-.143,.246,.047],[-.143,.096,.004])
   box(.022,.297,.055,.087,.024,.008,active?lit:gold)
  }
 }
 return {catalog,names,types,sprays,pick,available,receive,draw,odds,pack,restStats}
})()
if(typeof module!=='undefined')module.exports=Salvage
