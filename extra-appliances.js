// Recovered equipment in local metres, front towards +Z. Keep this list
// append-only because the order is used by shared campsite snapshots.
const ExtraAppliances=(()=>{
 const catalog={
  purifier:['卓上浄水器',.46,.38],iceShaver:['電動かき氷機',.42,.37],
  dehydrator:['食品乾燥機',.52,.47],sealer:['真空パック機',.52,.41],
  footBath:['あったか足湯器',.56,.53],massager:['マッサージチェア',.9,1.22],
  dehumidifier:['衣類除湿機',.45,.35],growLamp:['植物育成ライト',.8,.44],
  sprinkler:['自動散水機',.62,.56],wormBin:['電動ミミズコンポスト',.52,.47],
  nutMill:['電動ナッツミル',.36,.35],steamPot:['二段式電気蒸し器',.55,.44],
  synthesizer:['アナログシンセサイザー',1.14,.48],planetarium:['星空投影機',.5,.48],
  pinball:['ピンボールマシン',.72,1.38]
 }
 function draw(w,k,active=false){
  const {box,rod,tri}=w,{PI,sin,cos}=Math,both=[-1,1]
  const ink='#222931',iron='#465563',chrome='#c2cccf',gold='#e6a34a',cream='#fff0c9',
   blue='#24607e',teal='#308074',aqua='#69bbcc',red='#bd3e37',wine='#692d31',soil='#5a3929',
   lamp=active?'#c3ff57':'#364945',lit=active?'#fff7a8':'#987c52'
  const post=(x,z,y,h,r,c,q=r,n=16)=>rod([x,y,z],[x,y+h,z],r,c,q,n)
  const disk=(x,y,z,r,c,d=.012)=>rod([x,y,z],[x,y,z+d],r,c,r,16)
  function pipe(r,c,...pts){
   for(let i=1;i<pts.length;i++)rod(pts[i-1],pts[i],r,c,r,7)
  }
  function dial(x,y,z,r){
   disk(x,y,z,r,ink);disk(x,y,z+.012,r*.81,chrome)
   box(x,y+r*.18,z+.025,.005,r*.92,.004,red,0,active?-.63:.63)
  }
  function feet(x,z,h=.024){
   for(const i of both)for(const j of both)post(x*i,z*j,0,h,.024,ink,.029,8)
  }
  function vents(x,y,z,width,n){
   for(let i=0;i<n;i++)box(x,y+i*.017,z,width,.008,.006,ink)
  }
  switch(k){
   case 'purifier':
    box(0,.026,0,.43,.052,.36,blue)
    box(0,.243,-.097,.39,.422,.105,cream)
    for(const i of both){
     const x=-.089+.062*i
     post(x,.031,.083,.042,.032,chrome,.056)
     post(x,.031,.125,.21,.056,i===1?aqua:teal)
     post(x,.031,.335,.047,.061,blue)
     for(let j=0;j<6;j++)box(x,.15+.029*j,.087,.036,.005,.004,cream)
    }
    box(0,.431,-.016,.41,.086,.231,cream)
    pipe(.013,chrome,[.114,.405,0],[.114,.365,0],[.114,.365,.095],[.114,.323,.095])
    if(active)post(.114,.095,.169,.154,.005,aqua)
    post(.114,.095,.052,.122,.043,'#6a929e',.061)
    disk(.115,.433,.099,.017,lamp)
    break
   case 'iceShaver':
    box(0,.028,0,.4,.056,.338,teal)
    for(const i of both){
     post(i*.158,0,.055,.383,.022,teal)
     for(const y of [.055,.35])post(i*.158,0,y,.04,.035,gold)
    }
    box(0,.407,0,.375,.041,.192,teal)
    post(0,0,.304,.098,.061,chrome,.139)
    post(0,0,.409,.162,.14,'#5cc1bb',.132)
    post(0,0,.571,.048,.137,teal,.078)
    disk(0,.493,.135,.038,cream);disk(0,.493,.148,.024,active?lit:red)
    post(0,.023,.055,.115,.053,cream,.13)
    post(0,.023,.17,.089,.126,active?'#ed9099':aqua,.025)
    for(let i=0;i<5;i++)post(.054*sin(i*2.4),.023+.054*cos(i*2.4),.213,.018,.015,red,.009)
    break
   case 'dehydrator':
    feet(.19,.16);box(0,.258,-.021,.5,.47,.39,'#a6542a')
    box(0,.236,.177,.464,.378,.018,ink)
    for(let j=0;j<5;j++){
     const y=.07+.071*j
     box(0,y,.199,.43,.02,.035,chrome)
     for(let i=-3;i<=3;i++)box(.054*i,y+.024,.193,.043,.021,.028,active?gold:wine,0,.16*sin(i+j))
    }
    dial(-.15,.46,.174,.034)
    vents(.026,.444,.176,.19,3);disk(.164,.46,.18,.018,lamp)
    break
   case 'sealer':
    box(0,.036,-.093,.496,.072,.203,ink)
    box(0,.094,-.098,.506,.052,.201,chrome)
    box(0,.119,-.109,.408,.014,.068,iron)
    for(let j=0;j<5;j++)box(.067*j-.13,.129,-.107,.046,.009,.034,j===4?lamp:teal)
    box(0,.027,.096,.318,.009,.197,'#9ac6c8')
    for(const i of both)box(.145*i,.033,.097,.008,.004,.193,cream)
    for(let i=0;i<3;i++)box(0,.047,.045+i*.051,.207,.025,.04,'#d88666',-.11+i*.073)
    break
   case 'footBath':
    post(0,0,0,.19,.205,red,.241,24)
    post(0,0,.19,.037,.245,cream,.244,24)
    post(0,0,.227,.004,.209,blue,.21,24)
    for(const i of both)for(let j=0;j<5;j++){
     const z=.054*j-.11
     rod([.091*i-.046,.234,z],[.091*i+.046,.234,z],.014,active?aqua:teal)
    }
    box(0,.247,-.195,.259,.048,.098,cream)
    box(0,.272,-.195,.094,.008,.063,lamp)
    for(const i of both)post(.093*i,-.195,.272,.012,.019,red)
    break
   case 'massager':
    feet(.26,.32,.065)
    box(0,.211,-.07,.667,.301,.807,ink)
    box(0,.43,-.02,.616,.175,.71,wine)
    for(let j=0;j<7;j++){
     const y=.56+j*.104,z=-.285-j*.033
     box(0,y,z,.658,.121,.192,j%2?'#813539':wine)
     for(const s of both)box(.3*s,y,z+.11,.114,.127,.122,wine)
    }
    box(0,1.197,-.37,.44,.166,.123,'#a65346')
    for(const i of both){
     box(.36*i,.492,0,.157,.329,.638,ink)
     box(.36*i,.677,0,.162,.074,.648,wine)
     box(.151*i,.286,.411,.274,.32,.219,iron)
     box(.151*i,.306,.509,.163,.269,.058,ink)
    }
    box(.36,.722,.159,.114,.026,.203,chrome)
    box(.36,.737,.123,.088,.01,.069,lamp)
    break
   case 'dehumidifier':
    feet(.153,.103)
    box(0,.374,-.014,.418,.71,.284,cream)
    box(0,.206,.136,.378,.322,.027,'#7faab3')
    box(0,.305,.151,.161,.033,.016,iron)
    vents(0,.418,.13,.332,13)
    box(0,.699,.135,.306,.046,.022,blue);disk(.114,.7,.148,.012,lamp)
    for(let j=-3;j<=3;j++)box(0,.735,j*.029,.342,.012,.015,iron)
    break
   case 'growLamp':
    box(0,.033,0,.782,.066,.414,teal)
    for(const i of both)post(.36*i,0,.06,.615,.019,iron)
    box(0,.657,0,.776,.076,.244,ink)
    for(const i of both)rod([-.33,.602,.071*i],[.33,.602,.071*i],.026,active?'#ff99dd':'#b4a4b0')
    disk(.3,.657,.122,.015,lamp)
    for(let i=-1;i<=1;i++){
     const x=.208*i
     post(x,0,.066,.126,.069,'#b05938',.094)
     post(x,0,.192,.008,.088,soil)
     post(x,0,.196,.172,.005,teal)
     for(let j=0;j<6;j++){
      const a=j*2.4+i,y=.22+.025*j,tip=[x+.105*sin(a),y+.076,.105*cos(a)]
      for(const s of both)tri([x,y,0],tip,[x+.071*sin(a+s*.53),y+.067,.071*cos(a+s*.53)],s>0?'#83b443':'#477531')
     }
    }
    break
   case 'sprinkler':
    post(0,0,0,.048,.225,teal,.191)
    post(0,0,.048,.144,.113,blue,.093)
    post(0,0,.192,.127,.037,chrome);post(0,0,.319,.063,.07,gold)
    for(let j=0;j<3;j++){
     const a=j*2*PI/3+(active?.45:0),point=(r,t,y)=>[r*cos(a)-t*sin(a),y,r*sin(a)+t*cos(a)]
     pipe(.022,gold,point(0,0,.355),point(.194,0,.355),point(.216,.06,.405))
     rod(point(.216,.06,.405),point(.216,.116,.445),.03,active?aqua:teal,.017)
    }
    disk(0,.115,.098,.023,lamp)
    break
   case 'wormBin':
    feet(.16,.133,.098)
    for(let j=0;j<3;j++){
     const y=.095+j*.138
     box(0,y+.063,0,.45,.133,.39,j%2?'#50703c':'#6f904b')
     box(0,y+.131,0,.48,.022,.416,'#354e36')
     box(0,y+.075,.207,.138,.025,.034,cream)
     for(let i=-4;i<=4;i++)disk(i*.044,y+.031,.194,.007,ink,.004)
    }
    box(0,.541,0,.498,.052,.429,teal)
    post(0,0,.566,.093,.081,ink,.064);disk(0,.611,.071,.017,lamp)
    break
   case 'nutMill':
    box(0,.026,0,.337,.052,.324,soil)
    box(0,.173,-.068,.265,.251,.161,red)
    post(0,0,.259,.092,.131,red)
    post(0,0,.351,.142,.057,chrome,.163)
    post(0,0,.493,.009,.145,soil)
    for(let j=0;j<18;j++)post(.107*cos(j*2.4)*sin(j),.11*sin(j*2.4),.502,.023,.019,j%2?gold:cream,.009,6)
    post(0,.084,.188,.08,.038,iron,.052)
    post(0,.082,.052,.091,.048,cream,.078)
    disk(0,.303,.129,.016,lamp)
    break
   case 'steamPot':
    post(0,0,0,.123,.186,red,.199)
    dial(0,.063,.187,.038)
    for(const y of [.123,.265]){
     post(0,0,y,.141,.197,chrome,.201,24)
     post(0,0,y,.014,.207,iron)
     for(const i of both)box(i*.225,y+.093,0,.087,.037,.105,ink)
    }
    post(0,0,.406,.067,.205,active?aqua:'#829b9e',.091)
    post(0,0,.473,.04,.036,ink,.058)
    break
   case 'synthesizer':
    feet(.463,.145)
    box(0,.081,0,1.098,.119,.443,ink)
    for(const i of both)box(.545*i,.104,0,.035,.181,.46,soil)
    for(let j=0;j<21;j++){
     const x=(j-10)*.049
     box(x,.148,.089,.046,.031,.251,cream)
     if(j%7!==2&&j%7!==6)box(x+.024,.177,.031,.025,.035,.142,ink)
    }
    for(let j=0;j<15;j++){
     const x=(j-7)*.068
     post(x,-.157,.14,.031,.021,j%4?iron:red)
     box(x,.15,-.073,.039,.018,.021,active&&j%3===0?lit:j%2?red:gold)
    }
    break
   case 'planetarium':
    post(0,0,0,.069,.211,blue,.19)
    dial(0,.038,.197,.027)
    for(const i of both){
     post(.185*i,0,.063,.232,.022,gold)
     rod([.13*i,.295,0],[.212*i,.295,0],.032,chrome)
    }
    for(let j=0;j<10;j++){
     const a=j*PI/10,b=(j+1)*PI/10
     post(0,0,.298-.162*cos(a),.162*(cos(a)-cos(b)),.002+.162*sin(a),j===5?gold:'#293759',.002+.162*sin(b),24)
    }
    for(let i=0;i<55;i++){
     const p=r=>[r*cos(i*2.4)*sin(i*.51),.298+r*cos(i*.51),r*sin(i*2.4)*sin(i*.51)]
     rod(p(.15),p(.167),i%5?.005:.009,lit,.004,6)
    }
    post(0,0,.453,.062,.052,ink);post(0,0,.515,.008,.041,active?'#adf6ff':blue)
    break
   case 'pinball':
    for(const i of both)for(const j of both)post(.282*i,.54*j,0,.742,.022,chrome,.035,8)
    box(0,.796,0,.69,.224,1.286,red)
    box(0,.909,.064,.609,.013,1.115,'#113754')
    box(0,1.126,-.556,.682,.485,.158,wine)
    box(0,1.148,-.468,.614,.341,.034,blue)
    for(let j=-2;j<=2;j++){
     disk(.111*j,1.204,-.446,.049,j%2?gold:lit)
     box(j*.09,1.072,-.444,.063,.068,.019,active?red:ink)
    }
    for(let i=-1;i<=1;i++)for(let j=0;j<3;j++){
     const x=.17*i+.024*cos(j*2.3),z=j*.218-.322
     post(x,z,.916,.037,.051,chrome)
     post(x,z,.953,.016,.046,j%2?red:lit,.036)
    }
    for(const i of both){
     box(.321*i,.948,0,.025,.093,1.26,gold)
     box(i*.116,.944,.416,.189,.055,.052,cream,.41*i)
    }
    disk(.196,.795,.641,.038,ink,.041)
    box(0,.793,.646,.115,.141,.014,iron)
    break
  }
 }
 return {catalog,draw}
})()
if(typeof module!=='undefined')module.exports=ExtraAppliances
