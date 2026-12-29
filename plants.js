// Local metre coordinates. Keep the terrain random stream untouched, including
// the random rotation inside World.blob, so a picked plant never moves a tree.
function ForagePlant(w,id){
 const {sin,cos}=Math,green='#659439',lime='#a5c953',dark='#406a34',wood='#70442e'
 const point=(p,a,r,h=0)=>[p[0]+cos(a)*r,p[1]+h,p[2]+sin(a)*r]
 const stem=(a,b,r,c,r2=r)=>w.rod(a,b,r,c,r2,5)
 const tier=([x,y,z],r,h,c,top)=>w.rod([x,y,z],[x,y+h,z],r,c,top,8)
 function fruit([x,y,z],r,c,h=r){
  tier([x,y-h,z],r*.27,h,c,r)
  tier([x,y,z],r,h*.8,c,r*.54)
 }
 function leaf(p,a,r,h,b,c){
  const mid=point(p,a,r*.46,h*.62+.02)
  w.quad(p,point(mid,a+1.57,b),point(p,a,r,h),point(mid,a-1.57,b,-.015),c)
 }
 function crown(p,n,r,h,b,c,d){
  for(let i=0;i<n;i++)leaf(p,i*2*Math.PI/n+.35,r,h+i%3*.023,b,i%2?c:d)
 }
 const base=[0,0,0]
 if(id>=34){
  if(id===36||id===40||id===41){
   // The fruits of taller species are found among the leaf litter.
   for(let i=0;i<11;i++)leaf([0,.018,0],i*2.4,.24+.07*sin(i),.015,.048,i%2?'#795132':'#b48343')
   for(let i=0;i<6;i++){
    const p=point([0,0,0],i*2.4,.06+.036*i,.075)
    fruit(p,id===41?.07:.061,id===41?'#74402c':id===36?'#c78340':'#9e3118',id===40?.09:.062)
    if(id===40)for(let j=0;j<6;j++)fruit(point(p,j*1.05,.05,.025),.014,'#cc5427')
   }
   if(id===41)fruit([-.16,.13,.08],.142,'#593827')
  }else{
   const winter=id===37||id===38,berry=id===37?'#231731':id===39?'#ad204a':id===35?'#ed3935':'#bc172c'
   for(let i=0;i<7;i++){
    const a=i*2.4,p=point([0,0,0],a,.27+.065*sin(i),winter?.154+.063*cos(i):.52+.2*cos(i))
    stem([0,-.04,0],p,.012,wood,.006)
    for(let j=0;j<6;j++)leaf(p.map(v=>v*(.48+j*.094)),a+j*2.4,winter?.075:.143,.048,id===37?.013:.036,dark)
    fruit(p,winter?.03:.047,berry)
    if(id===34)for(let j=0;j<8;j++)fruit(point(p,j*2.4,.04,.015*sin(j)),.022,'#e82e2d')
   }
  }
 }else if(id===7){ // こごみ
  crown(base,7,.25,.14,.035,green,dark)
  for(const s of [-1,1]){
   const y=s<0?.28:.39,z=s*.056
   let tip=[s*.145,y,z]
   stem(base,tip,.023,green,.017)
   for(let i=1;i<=8;i++){
    const a=i*.89,r=.077-.008*i,next=[s*(.068+r*cos(a)),y+r*sin(a),z]
    stem(tip,next,.019,i>4?lime:'#8ab948')
    tip=next
   }
  }
 }else if(id===8){ // タラの芽
  const top=[-.075,.96,0],side=[.24,.73,.08]
  stem(base,top,.044,wood,.026)
  stem([-.04,.45,0],side,.031,'#926338',.019)
  for(let i=1;i<=6;i++){
   const y=i*.13,x=-y*.078
   w.tri([x,y,0],[x,y+.046,0],[x+(i%2?.071:-.079),y+.04,.013],'#c49b72')
  }
  for(const p of [top,side]){
   tier(p,.047,.134,'#869d3b',.018)
   crown(p,6,.176,.121,.042,lime,green)
  }
 }else if(id===9){ // タケノコ
  for(const [x,z,h] of [[-.095,.06,.47],[.164,-.125,.28]]){
   for(let i=0;i<4;i++){
    const r=h*(.27-.055*i),p=[x,i*h*.21,z]
    tier(p,r,h*.22,['#6e462c','#986036','#b58143','#d8aa5e'][i],r-.067*h)
    const a=i*2.4
    w.tri(point(p,a-.48,r),point(p,a+.48,r),point(p,a,r*1.17,h*.34),'#a56b33')
   }
   crown([x,.78*h,z],4,.115*h,.26*h,.022,'#b7c951','#8b9b3a')
  }
 }else if(id===10||id===11){ // 野いちご・桑の実
  const mul=id===11,top=[-.058,mul?.78:.23,0]
  stem(base,top,mul?.028:.014,mul?wood:green,.012)
  for(let i=0;i<3;i++){
   const a=i*2.094+.48,p=point(top,a,mul?.24:.176,i*.041-.04)
   stem(top,p,.012,mul?wood:green,.006)
   for(let j=-1;j<=1;j++)leaf(p,a+j*1.36,mul?.19:.136,.039,.066,j?dark:green)
   if(mul){
    for(let k=0;k<4;k++)fruitSmall(p,k,i===2?'#ab3252':'#452442')
   }else{
    fruit(point(p,a,.025,-.045),.057,i===1?'#ff7540':'#de2c26',.072)
    leaf(p,a+.8,.071,-.023,.023,lime)
   }
  }
  function fruitSmall(p,k,c){
   tier([p[0]+k%2*.012,p[1]-.039*(k+1),p[2]],k===3?.031:.045,.048,c,.025)
  }
 }else if(id===12){ // ミズ
  for(let i=0;i<3;i++){
   const a=i*2.1,p=point(base,a,.08),q=point(p,a,.106,.35+i*.077)
   stem(p,q,.018,'#b15d52',.01)
   for(let k=0;k<6;k++){
    const t=.41+k*.117
    leaf(point(p,a,.106*t,q[1]*t),a+k*2.86,.19-k*.011,.069,.046,k%2?green:dark)
   }
  }
 }else if(id===13||id===14){ // 山栗・くるみ
  crown(base,5,.33,.032,.066,'#ad7332','#997d38')
  for(const [x,z] of [[.135,.094],[-.121,.158]]){
   const p=[x,.088,z]
   if(id===13){
    tier([x,0,z],.069,.032,'#ebbc78',.093)
    tier([x,.032,z],.093,.068,'#8d3c1c',.067)
    tier([x,.10,z],.067,.064,'#ad5225',.005)
   }else{
    fruit(p,.084,'#ba844e',.088)
    for(let i=-1;i<=1;i++){
     const mid=[x+i*.04,.164-Math.abs(i)*.011,z]
     for(const s of [-1,1])stem([x+i*.036,.077,z+s*.075],mid,.008,i?'#936035':'#e8b973')
    }
   }
  }
  if(id===13){
   const p=[-.045,.102,-.112]
   fruit(p,.126,'#76792b',.102)
   for(let k=0;k<12;k++)w.tri(point(p,k*.52,.128),point(p,k*.52+.53,.128),point(p,k*.52+.24,.17,k%2?.11:.054),'#a69b37')
  }
 }else if(id===15){ // マツタケ
  for(const [x,z,h] of [[-.11,0,.27],[.131,-.089,.175],[.093,.13,.128]]){
   tier([x,0,z],h*.244,h,'#eee0b9',h*.145)
   tier([x,h*.72,z],h*.27,h*.11,'#d1ba92',h*.149)
   tier([x,h*.94,z],h*.28,h*.079,'#ffedbf',h*.543)
   tier([x,h,z],h*.56,h*.29,'#995326',h*.39)
   tier([x,h*1.29,z],h*.39,h*.124,'#b07238',h*.18)
  }
 }else if(id===16||id===17){ // 山ぶどう・自然薯
  const grape=id===16
  let p=base
  stem(base,[.115,1.078,0],.031,wood,.014)
  for(let i=1;i<=5;i++){
   const a=i*2.53,q=point([.022*i,i*.197,0],a,.054)
   stem(p,q,.014,'#818334')
   for(const s of [-1,1])leaf(q,a+s*(grape?.54:.255),.248,grape?.029:-.076,.088,s===1?green:dark)
   p=q
  }
  if(grape){
   const tip=[.084,.813,.173]
   stem([.054,.789,0],tip,.009,green)
   for(let i=0;i<8;i++){
    const q=point(tip,i*2.4,.081-i*.011,-.06-i*.039)
    tier(q,.036,.073,i%2?'#392854':'#54417b',.058)
   }
  }else{
   for(let i=1;i<=4;i++)fruit(point([.022*i,i*.197,0],i*2.53,.074,-.034),.038,'#957144')
  }
 }else if(id===18){ // ふきのとう
  for(const [x,z,h] of [[-.111,.028,.13],[.132,-.082,.091]]){
   crown([x,0,z],6,.173,h*.35,.062,'#87ac36','#678538')
   tier([x,0,z],.054,h,'#bbce57',.083)
   crown([x,h*.47,z],4,.098,h*.84,.045,lime,'#d6de70')
   tier([x,h,z],.064,.052,'#fff3ad',.047)
  }
 }
}
