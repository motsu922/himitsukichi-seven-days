// 25 cm joinery grid. Only wooden parts are cut to fit. Each natural stone
// keeps its collected ID, shape and height, with at most a quarter turn.
const StoneFurniture=(stones=>{
 const centre=n=>Math.floor((10-n)/2)
 function design(ids,build){
  const blocks=[]
  function wood(x,y,z,w=1,h=1,d=1){
   for(let i=x;i<x+w;i++)for(let j=y;j<y+h;j++)for(let k=z;k<z+d;k++)blocks.push([i,j,k,0])
  }
  function rock(i,alongZ=false){
   const b=[0,0,0,1,ids[i],0]
   const [a,,c]=stones.size(b)
   if(alongZ?a>c:a<c)b[5]=1
   const [w,h,d]=stones.size(b)
   return {w,h,d,place(x,y,z){blocks.push([x,y,z,1,ids[i],b[5]])}}
  }
  // The table and shelves have level tops even on dissimilar piers.
  function piers(){
   for(const side of [0,1]){
    const p=rock(side,true),x=side?8-p.w:2,z=centre(p.d)
    p.place(x,0,z)
    wood(x,p.h,z,p.w,2-p.h,p.d)
   }
  }
  build(wood,rock,piers)
  return blocks
 }
 const plans=[
  ['石と丸太の腰掛け','chair',1,(wood,rock)=>{
   const p=rock(0,true),d=Math.max(2,p.d),z=centre(d)
   p.place(6-p.w,0,z)
   wood(3,0,z,1,1,d)
   // A tall boulder forms one end of the seat itself.
   wood(3,1,z,p.h===2?3-p.w:3,1,d)
   if(p.h===2&&p.d<d)wood(6-p.w,1,z+p.d,p.w,1,d-p.d)
  }],
  ['石脚の野外卓','desk',2,(wood,rock,piers)=>{
   piers()
   wood(2,2,3,6,1,3)
  }],
  ['沢石の洗面台','wash',1,(wood,rock)=>{
   const p=rock(0),x=centre(p.w),z=centre(p.d)
   p.place(x,0,z)
   wood(x,p.h,z,p.w,2-p.h,p.d)
   wood(3,2,3,4,1,4)
   for(const i of [3,6]){
    wood(3,3,i,4)
    wood(i,3,4,1,1,2)
   }
   wood(4,4,3,1,1,2)
  }],
  ['石脚の二段棚','shelf',2,(wood,rock,piers)=>{
   piers()
   for(const y of [2,5])wood(2,y,3,6,1,3)
   for(const x of [2,7])wood(x,3,3,1,2,3)
  }],
  ['石かまどの調理台','kitchen',3,(wood,rock)=>{
   // Three uncut stones form the open-front recess beside the worktop.
   const a=rock(0,true),b=rock(1,true),back=rock(2)
   a.place(5,0,4)
   b.place(6+a.w,0,4)
   back.place(5+a.w-Math.floor(back.w/2),0,4-back.d)
   for(const x of [1,4])wood(x,0,4,1,2,3)
   wood(1,2,4,4,1,3)
   wood(1,3,4,4)
  }],
  ['石積みの暖炉','heater',4,(wood,rock)=>{
   const base=rock(0),cap=rock(3),left=rock(1,true),right=rock(2,true)
   base.place(centre(base.w),0,5-base.d)
   cap.place(centre(cap.w),base.h,5-cap.d)
   left.place(3-left.w,0,5)
   right.place(6,0,5)
   wood(3,0,5,3);wood(4,1,5)
  }],
  ['石留めの物干し','rack',2,(wood,rock)=>{
   for(const i of [0,1]){
    const p=rock(i),x=i?7:2
    p.place(x-Math.floor(p.w/2),0,centre(p.d))
    wood(x,p.h,4,1,6-p.h,1)
   }
   wood(1,6,4,8)
   for(const x of [2,7])wood(x,5,3,1,1,1)
  }],
  ['山の石灯籠','decor',3,(wood,rock)=>{
   const base=rock(0),core=rock(2),cap=rock(1)
   base.place(centre(base.w),0,centre(base.d))
   wood(4,base.h,4,1,3-base.h,1)
   for(const y of [3,6])wood(3,y,3,4,1,4)
   for(const x of [3,6])for(const z of [3,6])wood(x,4,z,1,2,1)
   core.place(centre(core.w),4,centre(core.d))
   cap.place(centre(cap.w),7,centre(cap.d))
  }],
  ['石と木のバーベキュー台','grill',4,(wood,rock)=>{
   wood(2,0,3,6,1,4)
   for(let i=0;i<4;i++){
    const p=rock(i),x=i%2?5:5-p.w,z=i<2?5-p.d:5
    wood(x,1,z,p.w,2-p.h,p.d)
    p.place(x,3-p.h,z)
   }
   for(const x of [1,8]){wood(x,0,4,1,2,2);wood(x,2,3,1,1,4)}
  }]
 ]
 function templates(stocks=[]){
  // Broad, low stones first. Preserve the order of equally suitable finds.
  const ids=[...new Set(stocks)].filter(id=>Number.isSafeInteger(id)&&id>0)
  const score=id=>{
   const [w,h,d]=stones.size([0,0,0,1,id,0])
   return 2*w*d-h
  }
  ids.sort((a,b)=>score(b)-score(a))
  return plans.map(([name,role,n,build])=>{
   const missing=n>ids.length?'自然石 あと'+(n-ids.length)+'個':''
   const blocks=design(missing?[6001,6005,6003,6004]:ids,build)
   return {name,role,blocks,missing}
  })
 }
 const top=blocks=>Math.max(...blocks.map(b=>b[1]+stones.size(b)[1]))/4
 return {templates,top}
})(typeof Stones!=='undefined'?Stones:require('./stones.js'))
if(typeof module!=='undefined')module.exports=StoneFurniture
