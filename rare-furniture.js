// Recovered showpieces, in metres. Their fronts face +Z just like the craft editor.
const RareFurniture=(()=>{
 const catalog={
  RFpiano:['黒檀のピアノ',1.5,.75],RFthrone:['王様の椅子',1,1],RFrocker:['揺り椅子',.75,1.25],
  RFsofa:['革張りソファ',2,1],RFcanopy:['天蓋ベッド',2,2.25],RFhammock:['虹色ハンモック',2.5,1],
  RFegg:['鳥かごチェア',1.25,1.25],RFtub:['檜の露天風呂',1.5,1.5],RFbilliards:['ビリヤード台',2.5,1.5],
  RFchess:['チェス卓',1,1],RFbookcase:['洋書の本棚',1.5,.5],RFvanity:['三面鏡ドレッサー',1.25,.75],
  RFtrunk:['海賊の宝箱',1,.75],RFglobe:['大航海の地球儀',1,1],RFscreen:['金箔の屏風',2,.75],
  RFcart:['紅茶のワゴン',1,.75],RFbonsai:['黒松の盆栽',1,1],RFstove:['鋳鉄の薪ストーブ',1,1],
  RFwine:['ワインラック',1.25,.75],RFdesk:['旅人の書斎机',1.5,.75],RFharp:['黄金のハープ',1,.75],
  RFtelescope:['真鍮の望遠鏡',1.5,1.5],RFeasel:['夕景のイーゼル',1,.75],RFfountain:['白石の噴水',1.5,1.5],
  RFparasol:['海辺のパラソル卓',2.5,2.5]
 }
 function draw(w,type){
  const {box,rod,quad,tri}=w,{PI,sin,cos}=Math,tau=2*PI
  const oak='#975430',nut='#532f25',elm='#db9e56',gold='#e5ae43',brass='#b37d35',black='#20232a',ivory='#fff0cc'
  const red='#a83735',wine='#622533',blue='#3b829c',green='#256550',mint='#8cc4a5',stone='#d6cbb0'
  const pair=[-1,1],tones=[red,elm,'#eac653',green,blue,wine]
  const post=(x,z,a,b,r,c,r2=r,n=10)=>rod([x,a,z],[x,b,z],r,c,r2,n)
  const disk=(x,y,z,r,d,c)=>rod([x,y,z],[x,y,z+d],r,c,r,20)
  function feet(x,z,h,r=.04,c=nut){
   for(const i of pair)for(const j of pair){
    post(i*x,j*z,0,h,r*.72,c,r)
    post(i*x,j*z,.015,.046,r*.85,brass)
   }
  }
  function arc(n,fn,r,c){
   let p=fn(0)
   for(let i=1;i<=n;i++){const q=fn(i/n);rod(p,q,r,c,r,6);p=q}
  }
  function oval(x,y,z,a,b,d,c,n=12){
   const p=(i,j)=>[x+a*sin(tau*i/n)*cos(j*PI/6),y+b*sin(j*PI/6),z+d*cos(tau*i/n)*cos(j*PI/6)]
   for(let i=0;i<n;i++)for(let j=-3;j<3;j++)quad(p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),c)
  }
  function books(x,y,z,n){
   for(let i=0;i<n;i++){
    const a=x+i*.072,h=.185+.09*sin(i*4)**2
    box(a,y+h/2,z,.068,h,.19,tones[(i*5+n)%6])
    for(const t of [.18,.83])box(a,y+h*t,z+.097,.058,.009,.005,gold)
   }
  }
  function drawer(x,y,z,w,h){
   box(x,y,z,w,h,.046,oak);box(x,y,z+.024,w-.052,h-.03,.009,nut)
   disk(x,y,z+.029,.023,.033,gold)
  }
  switch(type){
   case 'RFpiano':
    feet(.606,.27,.66,.055,black)
    box(0,.61,-.129,1.36,1.2,.38,black)
    box(0,1.21,-.13,1.43,.054,.424,nut)
    box(0,.674,.159,1.392,.119,.37,black)
    for(let j=0;j<28;j++){
     const x=(j-13.5)*.045
     box(x,.749,.213,.043,.036,.24,ivory)
     if(![2,6].includes(j%7))box(x+.022,.78,.165,.027,.042,.14,black)
    }
    box(0,.881,.076,1.29,.015,.03,gold)
    for(const j of pair){
     box(j*.138,1.01,.112,.27,.202,.015,ivory,j*.11)
     for(let n=0;n<6;n++)box(j*.137,.96+n*.02,.136,.215,.006,.006,nut)
     box(j*.064,.07,.16,.053,.032,.2,gold)
    }
    break
   case 'RFthrone':
    feet(.317,.302,.43,.07,brass)
    box(0,.48,0,.79,.16,.74,wine);box(0,1,-.308,.78,1.05,.12,gold)
    box(0,1,-.239,.67,.96,.092,red)
    for(const s of pair){
     post(s*.392,.276,.38,.784,.057,gold)
     box(s*.39,.788,.022,.116,.085,.71,wine)
     post(s*.397,-.31,.42,1.59,.05,brass)
     oval(s*.397,1.6,-.31,.072,.097,.072,gold)
    }
    for(let i=-2;i<=2;i++){
     const x=i*.123
     tri([x-.12,1.5,-.24],[x+.12,1.5,-.24],[x,1.675+.12*cos(i*1.3),-.24],gold)
     for(let j=0;j<5;j++)disk(x,.666+j*.165,-.196,.019,.018,gold)
    }
    break
   case 'RFrocker':
    for(const s of pair){
     const x=s*.291
     arc(14,u=>[x,.029+.165*(2*u-1)**2,u*1.112-.556],.028,oak)
     for(const j of pair)rod([x,.052,j*.213],[x,.663,j*.175],.027,nut)
     rod([x,.45,-.211],[x,1.11,-.424],.038,oak)
     box(x,.659,0,.077,.04,.635,elm)
    }
    for(let i=-4;i<=4;i++)rod([i*.063,.42,-.2],[i*.063,1.087,-.418],.014,elm)
    box(0,1.09,-.414,.641,.129,.054,oak);box(0,.427,0,.607,.071,.526,oak)
    oval(0,.477,.03,.279,.052,.253,green)
    break
   case 'RFsofa':
    feet(.817,.333,.211,.05)
    box(0,.272,0,1.829,.247,.833,'#7c3923')
    box(0,.636,-.339,1.91,.669,.204,'#934329')
    for(const s of pair){
     box(s*.853,.504,.008,.235,.426,.84,'#a55732')
     rod([s*.853,.7,-.366],[s*.853,.7,.421],.121,oak)
     disk(s*.853,.7,.421,.086,.014,nut)
     box(s*.375,.456,.093,.741,.175,.682,'#b76940')
     box(s*.375,.727,-.195,.732,.445,.183,'#b1663d')
     for(let j=0;j<3;j++)disk(s*(.155+.218*j),.754,-.105,.018,.02,nut)
     box(s*.604,.681,.127,.249,.267,.14,s<0?blue:ivory,.3*s,.29*s)
    }
    break
   case 'RFcanopy':
    box(0,.326,0,1.79,.243,2.02,nut)
    box(0,.542,0,1.73,.216,1.95,ivory)
    box(0,.653,.353,1.784,.112,1.323,blue)
    box(0,.714,-.233,1.785,.029,.19,mint)
    for(const s of pair){
     oval(s*.413,.711,-.665,.375,.124,.21,ivory)
     for(const j of pair){
      const x=s*.875,z=j*1.013
      post(x,z,0,2.22,.046,nut);post(x,z,2.17,2.25,.065,gold)
      const knot=[x*.95,1,z*.946]
      for(const dy of [.01,2.07])for(const d of [.52,.8]){
       tri([x,dy,z],[x*d,dy,z],knot,ivory)
       tri([x,dy,z],[x,dy,z*d],knot,'#f3d5ae')
      }
      box(knot[0],1,knot[2],.142,.112,.141,gold)
     }
    }
    box(0,2.101,0,1.932,.122,2.18,blue)
    box(0,2.047,1.095,1.903,.035,.024,gold)
    break
   case 'RFhammock':{
    box(0,.083,0,1.648,.106,.108,nut)
    for(const s of pair){
     box(s*.652,.045,0,.132,.09,.907,oak)
     rod([s*.638,.073,0],[s*1.172,1.085,0],.046,oak)
     for(let i=-3;i<=3;i++)rod([s*1.147,1.049,0],[s*.894,.785,i*.119],.008,ivory)
     rod([s*.894,.785,-.39],[s*.894,.785,.39],.023,elm)
    }
    const pt=(i,j)=>[i*.11175,.36+.426*(i/8)**2+.052*(j/3)**2*(1-(i/8)**2),j*.119]
    for(let i=-8;i<8;i++)for(let j=-3;j<3;j++)quad(pt(i,j),pt(i,j+1),pt(i+1,j+1),pt(i+1,j),tones[j+3])
    break
   }
   case 'RFegg':
    post(0,0,0,.056,.548,black,.54,24)
    arc(24,u=>[0,.041+1.973*sin(PI*u/2),-.5*cos(PI*u/2)],.031,black)
    post(0,0,1.715,2.014,.014,brass)
    for(let j=0;j<15;j++)arc(14,u=>[.509*cos(j*PI/14)*sin(PI*u),1.035+.688*cos(PI*u),.132-.583*sin(j*PI/14)*sin(PI*u)],.015,elm)
    arc(24,u=>[.506*cos(u*tau),1.035+.688*sin(u*tau),.132],.029,oak)
    oval(0,.574,-.038,.45,.152,.386,ivory)
    oval(0,.86,-.215,.346,.299,.134,'#ce6946')
    break
   case 'RFtub':
    for(let i=0;i<28;i++){
     const a=tau*i/28
     box(.662*sin(a),.316,.662*cos(a),.145,.632,.069,i%2?elm:'#c78d47',a)
    }
    for(const y of [.1,.493])post(0,0,y,y+.044,.693,black,.693,28)
    post(0,0,.542,.552,.636,'#76bbba',.636,32)
    box(0,.667,-.474,.887,.06,.25,elm)
    post(.18,-.467,.697,.809,.097,ivory)
    break
   case 'RFbilliards':
    feet(.96,.511,.781,.098)
    box(0,.732,0,2.412,.204,1.362,nut);box(0,.837,0,2.188,.024,1.152,green)
    for(const s of pair){
     box(1.144*s,.855,0,.102,.064,1.31,oak)
     box(0,.855,s*.62,2.342,.064,.109,oak)
     for(const j of [-1,0,1])post(j*1.083,.582*s,.867,.893,.063,black)
    }
    for(let i=0;i<5;i++)for(let j=0;j<=i;j++)oval(.35+i*.071,.889,(j-i/2)*.08,.04,.04,.04,tones[(i+j)%6],8)
    oval(-.627,.889,.18,.04,.04,.04,ivory)
    rod([-1.034,.884,.4],[.197,.884,-.31],.023,elm,.011)
    break
   case 'RFchess':
    post(0,0,0,.064,.351,nut,.311);post(0,0,.064,.685,.112,brass,.061)
    box(0,.716,0,.88,.08,.88,oak)
    for(let i=-4;i<4;i++)for(let j=-4;j<4;j++){
     const x=i*.09+.045,z=j*.09+.045
     box(x,.762,z,.09,.014,.09,(i+j)%2?black:ivory)
     if(j>=2||j< -2){
      const c=j>0?elm:nut,h=.818+(j===3||j===-4?.047+.03*cos(i):0)
      post(x,z,.769,h,.034,c,.012,7);oval(x,h,z,.021,.022,.021,c,6)
     }
    }
    break
   case 'RFbookcase':
    box(0,.951,-.209,1.416,1.902,.053,nut)
    for(const s of pair)box(.68*s,.95,0,.054,1.9,.437,oak)
    for(let j=0;j<=5;j++){
     box(0,.041+j*.36,0,1.42,.064,.441,oak)
     if(j<5)books(-.596,.073+j*.36,.069,17-j%3*3)
    }
    box(0,1.919,0,1.488,.074,.477,brass)
    break
   case 'RFvanity':
    feet(.481,.237,.682,.055,ivory)
    box(0,.7,0,1.144,.143,.59,ivory)
    for(const j of [-1,0,1]){
     drawer(.376*j,.696,.305,.353,.11)
     const x=.382*j,a=-.49*j,z=j?-.159:-.237
     box(x,1.137,z,j?.296:.488,.738,.052,gold,a)
     box(x+.032*sin(a),1.137,z+.032*cos(a),j?.252:.438,.696,.02,'#acd8d8',a)
    }
    for(let i=0;i<3;i++){
     const x=i*.093-.454
     post(x,.143,.772,.863,.041,tones[i]);post(x,.143,.862,.904,.023,gold)
    }
    break
   case 'RFtrunk':
    box(0,.22,0,.916,.44,.62,nut)
    rod([-.455,.404,0],[.455,.404,0],.302,oak,.302,20)
    for(const x of [-.342,.342]){
     box(x,.2,0,.068,.389,.648,brass)
     rod([x-.034,.405,0],[x+.034,.405,0],.316,brass,.316,20)
     for(let j=1;j<=3;j++)disk(x,j*.102,.324,.011,.007,gold)
    }
    box(0,.412,.319,.14,.177,.046,gold);disk(0,.423,.344,.026,.011,black)
    break
   case 'RFglobe':{
    post(0,0,0,.06,.293,nut);post(0,0,.06,.52,.07,oak,.042)
    const sphere=(u,v)=>[.357*sin(u)*cos(v),.854+.357*sin(v),.357*cos(u)*cos(v)]
    for(let j=-10;j<10;j++)for(let i=-20;i<20;i++){
     const u=i*PI/20,v=j*PI/20,k=PI/20
     const land=(x,y,a,b)=>((u-x)/a)**2+((v-y)/b)**2<1+.2*sin(9*u+13*v)
     const c=j< -8||j>=9?ivory:land(.1,.06,.33,.57)||land(.58,.75,.96,.4)||land(-1.62,.73,.64,.52)||land(-1.22,-.24,.28,.62)||land(2.27,-.52,.31,.243)?elm:blue
     quad(sphere(u,v),sphere(u+k,v),sphere(u+k,v+k),sphere(u,v+k),c)
    }
    arc(40,u=>[.363*cos(tau*u),.854,.363*sin(tau*u)],.006,brass)
    arc(36,u=>[.413*cos(tau*u),.854+.413*sin(tau*u),0],.019,brass)
    break
   }
   case 'RFscreen':
    for(let j=0;j<4;j++){
     const x=(j-1.5)*.466,a=j%2?.417:-.417
     box(x,.795,0,.513,1.59,.047,nut,a)
     box(x+.03*sin(a),.795,.03*cos(a),.467,1.481,.015,gold,a)
     const panel=(u,y,d)=>[x+u*cos(a)+d*sin(a),y,d*cos(a)-u*sin(a)]
     for(let k=0;k<3;k++){
      const d=.041+.002*k
      tri(panel(-.223,.11,d),panel(.223,.11,d),panel(.137*cos(k*4),.47+.63*sin(j*2+k)**2,d),[blue,green,nut][k])
     }
     if(j===2)rod(panel(0,1.245,.043),panel(0,1.245,.051),.157,red,.157,24)
    }
    break
   case 'RFcart':
    for(const x of [-.373,.373])for(const j of pair){
     disk(x,.073,.266*j,.073,.036,black);post(x,.251*j,.081,.941,.018,brass)
    }
    for(const y of [.177,.737])box(0,y,0,.857,.05,.604,oak)
    oval(-.167,.905,0,.14,.134,.14,ivory)
    post(-.167,0,1.025,1.059,.046,gold)
    rod([-.06,.899,0],[.06,1.019,0],.05,ivory,.023)
    arc(12,u=>[-.26-.109*sin(PI*u),.91+.091*cos(PI*u),0],.014,gold)
    for(const s of pair)post(.21,s*.139,.763,.857,.054,ivory,.076)
    books(-.312,.203,.093,6)
    break
   case 'RFbonsai':
    feet(.33,.209,.33);box(0,.361,0,.854,.067,.562,nut)
    post(0,0,.394,.589,.231,blue,.33,12)
    arc(11,u=>[.081*sin(8*u),.589+u*.635,.02],.05,nut)
    for(let i=0;i<7;i++){
     const x=.275*cos(i*2.4)*(1-i*.1),z=.22*sin(i*2.4),y=.741+i*.083
     rod([0,y-.089,0],[x,y,z],.026,nut,.015)
     oval(x,y,z,.194,.083,.157,i%2?green:'#488052')
    }
    break
   case 'RFstove':
    feet(.297,.268,.211)
    box(0,.504,0,.768,.617,.632,black)
    box(0,.496,.33,.592,.376,.047,brass);box(0,.496,.357,.538,.312,.016,wine)
    for(let i=0;i<6;i++)tri([i*.079-.237,.356,.371],[i*.079-.14,.356,.371],[i*.079-.17,.529+.09*sin(i*4),.371],i%2?red:elm)
    post(0,-.184,.81,1.997,.11,black)
    for(const y of [.85,1.39,1.938])post(0,-.184,y,y+.05,.127,brass)
    post(-.169,.119,.812,1,.133,red);post(-.169,.119,1,1.031,.089,black)
    break
   case 'RFwine':
    for(const j of pair)box(j*.54,.572,0,.065,1.144,.573,nut)
    for(let i=0;i<=5;i++){
     box(0,.031+.218*i,0,1.13,.058,.577,oak)
     if(i<5)for(let j=-2;j<=2;j++){
      const y=.139+.218*i,x=.199*j
      disk(x,y,-.225,.076,.303,(j+i)%2?green:wine)
      disk(x,y,.078,.032,.197,black);disk(x,y,.276,.035,.05,gold)
     }
    }
    break
   case 'RFdesk':
    feet(.613,.249,.745)
    box(0,.769,0,1.42,.08,.67,oak)
    box(-.453,.401,0,.421,.644,.57,nut)
    for(let i=0;i<4;i++)drawer(-.453,.171+i*.15,.291,.39,.13)
    books(-.591,.81,-.131,6)
    box(.173,.816,.048,.464,.012,.338,ivory,-.15)
    rod([.057,.828,.181],[.326,.828,.094],.009,black)
    post(.514,-.171,.81,.922,.043,blue)
    rod([.51,.901,-.17],[.616,1.27,-.198],.009,nut)
    oval(.586,1.169,-.19,.037,.109,.023,ivory)
    break
   case 'RFharp':
    post(0,0,0,.107,.325,nut,.31)
    rod([-.143,.091,0],[.429,1.271,0],.136,elm,.045)
    rod([-.21,.107,0],[-.384,1.681,0],.057,gold)
    const arm=u=>[-.384+.813*u,1.681-.41*u-.123*sin(u*tau),0]
    arc(22,arm,.053,gold)
    for(let i=1;i<20;i++){
     const top=arm(i/20)
     rod([-.21+i*.031,.131+i*.054,0],top,.004,i%4?ivory:red,.004,5)
    }
    oval(-.384,1.665,0,.089,.119,.094,gold)
    break
   case 'RFtelescope':
    for(let i=0;i<3;i++)rod([.637*sin(tau*i/3),.019,.637*cos(tau*i/3)],[0,1.125,0],.027,oak,.048)
    post(0,0,1.095,1.34,.079,black)
    const pt=t=>[.58*t,1.34+.284*t,.176*t]
    rod(pt(-1),pt(1),.057,gold,.138)
    for(const t of [-1,-.55,0,.86])rod(pt(t),pt(t+.118),.114+.044*t,black)
    rod(pt(.99),pt(1.092),.105,blue)
    break
   case 'RFeasel':
    for(const s of pair)rod([s*.401,.014,.228],[0,1.571,0],.027,oak)
    rod([0,.014,-.32],[0,1.456,0],.03,nut)
    box(0,.542,.19,.933,.052,.191,oak)
    box(0,.978,.138,.813,.832,.043,ivory)
    box(0,.978,.169,.741,.762,.024,'#ef9451')
    disk(.114,1.124,.181,.148,.011,ivory)
    box(0,.725,.199,.741,.256,.019,blue)
    for(let i=0;i<4;i++)tri([-.37,.852,.212],[.37,.852,.212],[i*.227-.335,.954+.16*sin(i*4)**2,.212],i%2?green:'#34415e')
    break
   case 'RFfountain':
    post(0,0,0,.21,.703,stone,.724,28);post(0,0,.211,.22,.65,blue,.65,28)
    post(0,0,.214,1.332,.158,stone,.067)
    for(let i=0;i<2;i++){
     const y=.63+i*.496,r=.426-i*.159
     post(0,0,y-.172,y,.154,stone,r,24);post(0,0,y,y+.018,r-.023,blue)
     for(let j=0;j<7;j++)arc(8,u=>[(r+.078*u)*sin(tau*j/7),y+.035-.452*u*u,(r+.078*u)*cos(tau*j/7)],.012,'#96d5e1')
    }
    oval(0,1.346,0,.102,.102,.102,gold)
    break
   case 'RFparasol':
    post(0,0,0,.097,.317,black,.199);post(0,0,.097,2.41,.035,ivory)
    post(0,0,.721,.8,.645,elm,.645,24)
    const rim=i=>[1.187*cos(tau*i/16),1.917,1.187*sin(tau*i/16)]
    for(let i=0;i<16;i++){
     const p=rim(i),q=rim(i+1),c=i%2?ivory:'#df4b37'
     tri([0,2.383,0],q,p,c)
     quad(p,q,[q[0],1.792,q[2]],[p[0],1.792,p[2]],c)
     rod([0,2.355,0],p,.01,nut,.01,6)
    }
    for(const s of pair){
     post(s*.921,0,0,.442,.074,black)
     post(s*.921,0,.442,.527,.245,red,.247,20)
    }
    break
  }
 }
 return {catalog,draw}
})()
if(typeof module!=='undefined')module.exports=RareFurniture
