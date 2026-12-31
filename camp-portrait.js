// The HUD follows the same need as the camper's thought bubble. Draw at
// native screen resolution without another 3D camera or WebGL render pass.
const CampPortrait=(()=>{
 const ink='#203732',faceInk='#382923',cream='#fff3d0',gold='#ffcd68',light='#fffce8'
 const path=(d,fill='none',width=3,stroke=ink)=>'<path fill="'+fill+'" stroke="'+(width?stroke:'none')+'" stroke-width="'+width+'" d="'+d+'"/>'
 const fill=(d,c)=>path(d,c,0)
 const line=(d,c=ink,w=2.5)=>path(d,'none',w,c)
 const dot=(x,y,rx,c,ry=rx)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+c+'" stroke="none"/>'
 const mirror=svg=>svg+'<g transform="translate(100 0) scale(-1 1)">'+svg+'</g>'
 const highlight=(d,w=2.4)=>line(d,'#fff4d76b',w)
 const shadow='#251f293e'

 function landscape(condition){
  const [sky,trees]=condition==='critical'?['#ff9b79','#ba5240']:
   condition==='tired'?['#ffda82','#c08443']:['#a6e4cf','#408f75']
  return dot(50,50,50,sky)+dot(13,33,7,'#ffefac')+
   fill('M63 20q3-7 10-5 3 0 5 4 7-1 9 4H61Z',light)+
   mirror(fill('M1 58 7 41l8 16h-4l10 15H0Zm10-6L20 30l10 28H12Z',trees))+
   fill('M0 72Q35 54 61 65T100 62V100H0Z','#245e54')
 }

 function clothes({style,jacket:c}){
  const strap=style==='overalls'||style==='vest'
  let art=path('M5 104Q8 85 27 79L40 74H60L73 79Q92 85 95 104Z',strap?cream:c)
  if(style==='plaid')art+=mirror(line('M20 85v19M37 81v23M11 93h39',shadow,7)+line('M28 81v23M17 87h33','#fff3d78a',2))
  art+=path('M40 65H60V78Q58 84 50 89Q42 84 40 78Z','#cd825e',2.5)
  if(style==='hoodie')return art+mirror(
   path('M50 89Q38 79 33 72L20 70Q11 81 27 88L48 94Z',c)+highlight('M22 76q-2 6 15 12')+
   line('M39 91v10',cream,2.8)+dot(39,91,2,gold))
  if(strap)return art+mirror(
   path(style==='vest'?'M16 100L21 80 33 75 46 86V102Z':'M25 78H35L41 89H51V102H26L31 91Z',c)+
   line('M27 83 32 91',shadow,5)+dot(35,92,3,gold))
  return art+mirror(path('M50 89 32 70 24 77 35 94Z',c,2.5)+
   highlight('M29 79 36 89')+(style==='shell'?line('M21 84 26 96',ink,5):''))+
   line('M50 89V101',ink,5)+line('M50 90V96',gold,2.7)
 }

 function backHair({hair,gender,hairColor:c,headwear}){
  switch(hair){
   case 'bob':return path('M18 38Q17 67 12 72Q50 89 88 72Q83 65 82 38Z',c)
   case 'waves':return mirror(path('M24 25Q10 36 15 52Q5 62 14 71Q8 85 29 88L49 76V28Z',c)+highlight('M17 59Q12 63 19 70M18 76L22 80'))
   case 'bun':return headwear==='none'?
    path('M20 25Q11 6 34 2Q53 2 48 21Z',c)+highlight('M26 13Q29 8 36 8'):
    path('M25 47Q7 50 13 65T34 69Z',c)
   case 'ponytail':return path('M26 29Q8 32 12 53T6 76Q27 78 28 59T38 54Z',c)+highlight('M19 40Q14 44 18 57')
   case 'classic':return gender!=='female'?'':path('M32 44Q8 57 20 68L24 80 35 75Z',c)+
    path('M23 67Q14 72 22 77Q18 85 27 86Q24 95 35 97Q42 88 35 83Q40 77 32 73L36 63Z',c)+
    line('M22 76 31 78M27 85 34 83',cream,2)
  }
  return ''
 }
 function fringe({hair,hairColor:c}){
  let edge='M22 52L18 40C13 2 86 2 82 40L78 52 72 41 70 33Q48 41 36 31L28 38Z'
  if(hair==='crop')edge='M22 51L19 37Q19 15 47 13T81 37L78 51 71 35 68 32 60 34 57 32 34 32 28 36Z'
  if(hair==='bob')edge='M22 62Q8 17 42 12Q86 5 82 51L79 64 70 34 68 38H48L43 32 42 38 30 37Z'
  if(hair==='bun'||hair==='ponytail')edge='M23 50Q8 13 49 11T78 50L73 35Q57 34 43 26Q41 32 29 35Z'
  if(hair==='waves')edge='M22 64Q10 58 17 44Q13 16 34 15Q49 2 64 14Q79 10 82 31Q90 43 80 61L72 48 68 36Q52 39 47 29Q43 38 30 40L29 51Z'
  return path(edge,c,2.7)+highlight('M27 30Q31 21 43 20M63 21Q71 24 72 29',3.2)
 }
 function hat({headwear,cap:c}){
  if(headwear==='none')return ''
  const badge=path('M45 20H61V31H45Z',cream,2)+line('M48 28 52 23 56 27 58 25',ink,1.9)
  if(headwear==='beanie')return path('M19 28Q19 5 47 5Q81 4 81 30Z',c)+
   mirror(line('M33 25Q34 13 40 9M22 24 28 23M42 23 46 8',shadow,3.4))+
   path('M16 25Q48 16 84 25V38Q50 30 16 38Z',c)+highlight('M21 28 39 25')+badge
  if(headwear==='bucket'||headwear==='wide'){
   const wide=headwear==='wide'
   return path('M21 27 26 13Q50 6 74 13L79 27Z',c)+highlight('M31 16Q39 13 51 14')+
    path('M22 21Q54 18 78 21L80 29H20Z',wide?'#774634':c,2.4)+
    (wide?path('M47 21H57V28H47Z',gold,2):dot(68,17,2,gold))+
    path(wide?'M1 24Q12 29 22 27Q50 23 78 27Q91 29 99 24Q102 42 74 36Q50 32 26 36Q0 42 1 24Z':
     'M20 26Q51 21 80 26L90 40Q50 30 10 40Z',c)+highlight('M17 33Q37 28 59 29')
  }
  return dot(48,7,5,ink,3.5)+path('M17 37Q17 6 48 7Q80 6 81 34Z',c)+
   fill('M19 34Q24 15 44 10Q29 14 34 34Z',shadow)+line('M33 29Q32 15 48 8',shadow,2.4)+
   highlight('M24 24Q27 15 38 13',3.2)+'<g transform="translate(2 -4)">'+badge+'</g>'+
   path('M25 34Q50 24 76 28L91 36Q87 40 77 38Q56 32 25 36Z',c,2.7)+highlight('M47 31Q60 29 73 31')
 }

 function expression({need,condition},female){
  const sick=need==='unwell'||need==='both',hurt=need==='bruise'||need==='both'
  const happy=condition==='good',hungry=need==='eat',dry=need==='drink'||need==='cool'
  const tense=need==='relax'||need==='warm'||!happy&&condition==='critical'&&!hungry&&!dry
  const tired=need==='rest'||sick
  const eyes=tired?line('M31 50Q36 55 42 50',faceInk,3.7):
   tense?line('M32 47 41 51 32 54',faceInk,3.6):
   dot(37,50,6,light,6.6)+dot(38,50,4.3,faceInk,5.7)+dot(39,48,1.55,light)+
   (female?line('M30 46Q34 50 36 45',faceInk,2.4):'')
  let art=mirror(line(happy?'M31 42Q36 39 42 42':'M31 44Q37 44 42 40',faceInk,female?2.6:3.5)+eyes+
   dot(33,59,5.5,sick?'#eb6553':'#f29470',2.9))
  art+=line('M50 53 48 57 51 57','#c17150',2.5)
  if(happy)art+=path('M41 62Q50 65 59 62Q51 76 41 62Z','#a44b3b',2.5,faceInk)+
   line('M45 64Q50 65 55 64',light,2)
  else if(hungry||dry)art+=dot(50,65,5,faceInk,5.7)+dot(50,67,3.4,'#f98275',2)
  else art+=line(tired?'M44 65Q49 63 56 65':'M42 66Q50 59 58 66',faceInk,3.3)
  if(hurt)art+='<g transform="rotate(-28 67 60)">'+path('M60 56H74V64H60Z',cream,1.9)+fill('M65 57H70V63H65Z','#c89156')+'</g>'
  if(dry||sick||tense&&!hurt)art+=path('M78 35Q66 52 78 53Q90 52 78 35Z','#76d3ff',2.5)+dot(76,46,1.6,light)
  return art
 }
 function art(state,size=50,thought=Thought.read(state)){
  const look=Wardrobe.load(),female=look.gender==='female'
  const jaw=female?'Q76 69 52 77H48Q24 69 24 53':'Q77 72 57 77H43Q23 72 24 53'
  return '<svg xmlns="http://www.w3.org/2000/svg" class="campPortrait" aria-hidden="true" focusable="false" width="'+size+'" height="'+size+
   '" viewBox="0 0 100 100" style="border-radius:50%;overflow:hidden" stroke-linecap="round" stroke-linejoin="round">'+
   landscape(thought.condition)+backHair(look)+clothes(look)+
   mirror(path('M26 46Q14 39 16 52Q16 61 28 59Z','#e8a179',2.8))+
   path('M24 53V34Q24 20 50 20Q76 20 76 34V53'+jaw+'Z','#ffca92')+
   fill('M26 51Q31 64 41 69Q53 75 69 64Q62 74 51 75Q30 71 26 57Z','#e89d6e')+
   fill('M28 29H74V39Q51 36 28 42Z',shadow)+fringe(look)+hat(look)+expression(thought,female)+'</svg>'
 }
 return {art}
})()
