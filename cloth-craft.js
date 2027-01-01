'use strict'
// Woven and cloth pieces (user's ask, Jan 1): a reclining chair, tarps of
// three other shapes, three hand-woven foot mats and a folding screen. Local
// metres, front at +Z, drawn with the same helpers as the timber furniture.
const ClothCraft=(()=>{
 const oak='#b97340',honey='#d99b54',dark='#6e4025',cut='#e3b46a',rope='#cfac72',pole='#5d4a36',steel='#485248'
 const straw=['#e2c27f','#d2ad63','#c79b4f','#ebd196'],sides=[-1,1]
 const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
 // A surface woven from strips: f(u,v) gives a point, colours alternate in a
 // basket pattern so the weave reads from any side.
 function weave(w,f,nu,nv,colors,k=1){
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){
   const c=colors[((i+j)%2?(i>>1)+(j>>1):(i+j))%colors.length]
   w.quad(f(i/nu,j/nv),f((i+1)/nu,j/nv),f((i+1)/nu,(j+1)/nv),f(i/nu,(j+1)/nv),c,(i+j)%2?k:k*.92)
  }
 }
 // ---- Reclining chair: a long timber frame with a woven sling, the back
 // leaning far back and a leg rest that runs out in front.
 function recliner(w){
  const {box,rod}=w,x=.29
  const seatY=.4,back=t=>[0,seatY+.66*t,-.12-.5*t],legs=t=>[0,seatY-.15*t,.36+.34*t]
  for(const s of sides){
   // Side rails: back, seat and leg rest in one line, with two pairs of legs.
   rod([s*x,...back(1).slice(1)],[s*x,seatY,-.12],.034,oak,.034,8)
   rod([s*x,seatY,-.12],[s*x,seatY,.36],.036,honey,.036,8)
   rod([s*x,seatY,.36],[s*x,...legs(1).slice(1)],.032,oak,.032,8)
   rod([s*x,0,-.42],[s*x,seatY,-.1],.036,dark,.036,8)
   rod([s*x,0,.44],[s*x,seatY,.32],.036,dark,.036,8)
   rod([s*x,.02,.68],[s*x,legs(1)[1],.7],.026,dark,.026,8)
   // The ratchet that sets the back, and a wide armrest.
   rod([s*x,.42,-.32],[s*x,.58,-.36],.02,steel,.02,6)
   box(s*(x+.055),.6,.02,.08,.04,.56,honey)
   rod([s*(x+.055),.42,.22],[s*(x+.055),.58,.2],.022,dark,.022,6)
  }
  for(const z of [-.1,.34])rod([-x,seatY-.02,z],[x,seatY-.02,z],.024,dark,.024,8)
  rod([-x,.18,-.3],[x,.18,-.3],.02,dark,.02,6)
  // The sling: back, seat and leg rest, with a little sag in the middle.
  const sag=u=>.04*Math.sin(Math.PI*u)
  weave(w,(u,v)=>{const p=back(1-v);return [(u*2-1)*(x-.03),p[1]-sag(u)*.5,p[2]+sag(u)*.6]},8,10,['#5e8c73','#e9d6a6','#4f7a63'])
  weave(w,(u,v)=>[(u*2-1)*(x-.03),seatY+.005-sag(u),-.12+.48*v],8,6,['#5e8c73','#e9d6a6','#4f7a63'])
  weave(w,(u,v)=>{const p=legs(v);return [(u*2-1)*(x-.03),p[1]+.005-sag(u)*.6,p[2]]},8,5,['#5e8c73','#e9d6a6','#4f7a63'])
  // A rolled pillow at the head.
  rod([-.2,back(.88)[1]+.05,back(.88)[2]+.06],[.2,back(.88)[1]+.05,back(.88)[2]+.06],.06,'#e8d7b4',.06,10)
  for(const s of sides)rod([s*.2,back(.88)[1]+.05,back(.88)[2]+.06],[s*.215,back(.88)[1]+.05,back(.88)[2]+.06],.045,'#c07a4f',.045,10)
 }
 // ---- Tarps. Each stands on its own poles with guy lines to pegs.
 function post(w,x,z,h){
  const {rod,box}=w
  rod([x,0,z],[x,h,z],.028,pole,.024,8)
  for(const y of [.05,h*.5])rod([x,y,z],[x,y+.05,z],.034,steel,.034,8)
  box(x,h+.02,z,.05,.04,.05,steel)
 }
 function line(w,a,b){
  w.rod(a,b,.007,rope,.007,4)
  w.rod([b[0],.0,b[2]],[b[0],.12,b[2]],.015,'#8a7a62',.01,5)
 }
 // A fly between four corners (a b c d in order), with a gentle sag and
 // stripes across it; the hem is drawn darker.
 function fly(w,a,b,c,d,colors,hem,n=10,m=8,dip=.08){
  const at=(u,v)=>{
   const p=mix(mix(a,b,u),mix(d,c,u),v)
   p[1]-=dip*Math.sin(Math.PI*u)*Math.sin(Math.PI*v)
   return p
  }
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){
   const edge=i===0||j===0||i===n-1||j===m-1
   w.quad(at(i/n,j/m),at((i+1)/n,j/m),at((i+1)/n,(j+1)/m),at(i/n,(j+1)/m),edge?hem:colors[i%colors.length])
  }
  return at
 }
 function hexaTarp(w){
  // A ridge between two poles, the fly falling away on both sides to a hexagon.
  const H=2.3,E0=[-2.2,H,0],E1=[2.2,H,0],low=1.35,F0=[-1.25,low,1.75],F1=[1.25,low,1.75],B0=[-1.25,low,-1.75],B1=[1.25,low,-1.75]
  const sand=['#cdb581','#bea36a','#cdb581','#d7c08d'],hem='#5f6b4b'
  fly(w,E0,E1,F1,F0,sand,hem,12,7,.06)
  fly(w,E1,E0,B0,B1,sand,hem,12,7,.06)
  w.rod(E0,E1,.014,hem,.014,5)
  for(const s of sides){
   post(w,s*2.05,0,H)
   line(w,[s*2.2,H,0],[s*3.05,0,0])
   for(const k of sides)line(w,[s*1.25,low,k*1.75],[s*1.6,0,k*2.35])
  }
 }
 function rectaTarp(w){
  // Four poles, the front pair taller, so rain runs off the back.
  const hi=2.2,lo=1.55,X=2.1,Z=1.5
  const A=[-X,lo,-Z],B=[X,lo,-Z],C=[X,hi,Z],D=[-X,hi,Z]
  fly(w,A,B,C,D,['#6f927d','#7fa08a','#6f927d','#e6dcc0'],'#3f5a4a',12,9,.09)
  for(const s of sides){
   post(w,s*1.95,-1.35,lo+.02);post(w,s*1.95,1.35,hi+.02)
   line(w,[s*2.1,lo,-1.5],[s*2.7,0,-2.15]);line(w,[s*2.1,hi,1.5],[s*2.75,0,2.2])
  }
 }
 function wingTarp(w){
  // A diamond twisted between a tall and a short pole; the other two corners
  // are pegged low, so the cloth makes a saddle.
  const Hh=[1.55,2.45,0],L=[-1.55,1.65,0],S1=[0,.75,1.55],S2=[0,.75,-1.55]
  fly(w,Hh,S1,L,S2,['#d9794b','#e58a57','#d9794b','#f0d2a2'],'#8e4a2e',10,10,.05)
  post(w,1.5,0,2.47);post(w,-1.5,0,1.67)
  line(w,Hh,[2.45,0,0]);line(w,L,[-2.3,0,0])
  for(const k of sides)line(w,[0,.75,k*1.55],[0,0,k*1.95])
 }
 // ---- Foot mats: flat weaves a finger thick with a fringe at the ends.
 function cells(w,W,D,nu,nv,colorAt,round=false){
  const {box}=w,du=W/nu,dv=D/nv
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){
   const x=-W/2+du*(i+.5),z=-D/2+dv*(j+.5)
   if(round&&Math.hypot(x/(W/2),z/(D/2))>1)continue
   box(x,.012+((i+j)%2)*.002,z,du*.98,.022,dv*.98,colorAt(i,j,x,z))
  }
 }
 function fringe(w,W,D,c){
  for(const s of sides)for(let j=0;j<9;j++){
   const z=-D/2+.04+(D-.08)*j/8
   w.rod([s*W/2,.012,z],[s*(W/2+.07),.004,z+.01*Math.sin(j*2.1)],.006,c,.004,4)
  }
 }
 function matCheck(w){
  // 市松: squares of straw and indigo.
  cells(w,1,.65,12,8,(i,j)=>((i>>1)+(j>>1))%2?'#3f5f7a':straw[(i+j)%4])
  fringe(w,1,.65,straw[3])
 }
 function matArrow(w){
  // 矢羽根: rows of arrow feathers in rust, cream and brown.
  const c=['#b5553a','#efdcb3','#7b4a2e']
  cells(w,1.2,.6,24,12,(i,j)=>{const col=Math.floor(i/6),off=Math.abs((i%6)-2.5);return c[(Math.floor((j+off)/2)+col)%3]})
  fringe(w,1.2,.6,'#efdcb3')
 }
 function matWave(w){
  // さざ波: a round mat in rings of teal and white, like ripples.
  const c=['#3f8f93','#eef0e4','#6cb2ae','#eef0e4']
  cells(w,.9,.9,22,22,(i,j,x,z)=>c[Math.floor(Math.hypot(x,z)/.062+.45*Math.sin(Math.atan2(z,x)*6))&3],true)
  for(let k=0;k<24;k++){
   const a=k/24*Math.PI*2
   w.rod([.43*Math.cos(a),.012,.43*Math.sin(a)],[.5*Math.cos(a+.05),.004,.5*Math.sin(a+.05)],.006,'#eef0e4',.004,4)
  }
 }
 // ---- Folding screen: three woven panels hinged in a zigzag.
 function partition(w){
  const {box,rod}=w,W=.58,H=1.55,angles=[.32,-.32,.32]
  let hx=-angles.reduce((n,a)=>n+W*Math.cos(a),0)/2,hz=0
  const hinges=[[hx,hz]]
  for(const a of angles){hx+=W*Math.cos(a);hz-=W*Math.sin(a);hinges.push([hx,hz])}
  const mid=(Math.min(...hinges.map(h=>h[1]))+Math.max(...hinges.map(h=>h[1])))/2
  angles.forEach((a,k)=>{
   const [x0,z0]=hinges[k],[x1,z1]=hinges[k+1],cx=(x0+x1)/2,cz=(z0+z1)/2-mid
   // Frame.
   for(const [x,z] of [[x0,z0-mid],[x1,z1-mid]])rod([x,0,z],[x,H,z],.022,dark,.022,8)
   for(const y of [.1,H-.03])box(cx,y,cz,W,.04,.03,oak,a)
   // Woven infill, horizontal strips crossing three laths.
   for(let j=0;j<16;j++){
    const y=.16+j*(H-.24)/16
    box(cx,y+.037,cz,W-.05,.07,.012,j%2?straw[k%4]:straw[(k+2)%4],a)
   }
   for(const t of [-.25,0,.25])box(cx+t*W*Math.cos(a),.82,cz-t*W*Math.sin(a),.025,H-.2,.02,honey,a)
   box(cx,.02,cz,W*.9,.04,.08,dark,a)
  })
 }
 const models={recliner,hexaTarp,rectaTarp,wingTarp,matCheck,matArrow,matWave,partition}
 const draw=(w,p)=>models[p.type](w,p)
 const has=type=>Object.hasOwn(models,type)
 return {draw,has}
})()
if(typeof YaeiLocale!=='undefined')YaeiLocale.rows({
 'リクライニングチェア':['Reclining chair','躺椅','리클라이닝 체어','เก้าอี้ปรับเอน','Espreguiçadeira'],
 'ヘキサタープ':['Hexa tarp','六角天幕','헥사 타프','ทาร์ปหกเหลี่ยม','Toldo hexagonal'],
 'レクタタープ':['Rectangle tarp','方形天幕','렉타 타프','ทาร์ปสี่เหลี่ยม','Toldo retangular'],
 'ウイングタープ':['Wing tarp','翼形天幕','윙 타프','ทาร์ปปีก','Toldo asa'],
 '編みマット・市松':['Woven mat: checks','编织垫・方格','엮은 매트・체크','เสื่อทอ ลายตาราง','Tapete tecido: xadrez'],
 '編みマット・矢羽根':['Woven mat: arrows','编织垫・箭羽','엮은 매트・화살깃','เสื่อทอ ลายขนนก','Tapete tecido: flechas'],
 '編みマット・さざ波':['Woven mat: ripples','编织垫・涟漪','엮은 매트・잔물결','เสื่อทอ ลายระลอก','Tapete tecido: ondas'],
 'パーテーション':['Folding screen','屏风','칸막이','ฉากกั้น','Biombo'],
 '背をたおして深く休む':['Lean far back and rest deeply','放倒靠背，好好休息','등을 젖히고 푹 쉬기','เอนหลังพักผ่อนเต็มที่','Reclinar e descansar a fundo'],
 '広い日陰。雨の日は下で火が使える':['Wide shade. A fire underneath works in the rain','大片阴凉。雨天可在下面用火','넓은 그늘. 비 오는 날 아래서 불을 쓸 수 있음','ร่มกว้าง วันฝนตกใช้ไฟใต้ได้','Sombra ampla. Fogo por baixo funciona à chuva'],
 '小さな日陰。雨の日は下で火が使える':['Small shade. A fire underneath works in the rain','小片阴凉。雨天可在下面用火','작은 그늘. 비 오는 날 아래서 불을 쓸 수 있음','ร่มเล็ก วันฝนตกใช้ไฟใต้ได้','Pouca sombra. Fogo por baixo funciona à chuva'],
 '足もとに敷く':['Lay it underfoot','铺在脚下','발밑에 깔기','ปูใต้เท้า','Para pôr debaixo dos pés'],
 '風と人目をさえぎる':['Keeps off wind and eyes','挡风也挡视线','바람과 시선을 막아 줌','กันลมและสายตา','Corta o vento e os olhares'],
 'タープ同士が重なっています':['Tarps overlap','天幕重叠了','타프끼리 겹쳐요','ทาร์ปซ้อนกัน','Os toldos sobrepõem-se']
})
if(typeof module!=='undefined')module.exports=ClothCraft
