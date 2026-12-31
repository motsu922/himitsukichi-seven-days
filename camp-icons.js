// YAEI's small illustrated signs. Flat colors stay crisp at 14–24 px and
// need no network requests, gradient IDs or global theme changes.
const CampIcons=(()=>{
 const ink='#283e38',white='#fff9dd',gold='#ffcc52',lemon='#ffed91',orange='#ef8937',red='#fa6054',rose='#ff9184',
  wood='#c78142',bark='#91542d',tan='#ffd28b',leaf='#69bb58',lime='#b2dc60',pine='#309968',teal='#39c4ac',
  blue='#5cbafa',water='#3394db',ice='#c1f2ff',steel='#a9c4cf',iron='#627d92',lilac='#b19bf5',chalk='#fff'
 const svg=(body,n=22,key='')=>'<svg class="campIcon"'+(key?' data-icon="'+key+'"':'')+' width="'+n+'" height="'+n+'" viewBox="0 0 24 24" fill="none" stroke="'+ink+'" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+body+'</svg>'
 const path=(d,c='none')=>'<path d="'+d+'" fill="'+c+'"/>'
 const patch=(d,c)=>'<path d="'+d+'" fill="'+c+'" stroke="none"/>'
 const dot=(x,y,r,c,edge=ink)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke="'+edge+'"/>'
 const spot=(x,y,r,c=white)=>dot(x,y,r,c,'none')
 const rect=(x,y,w,h,r,c)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'"/>'
 const line=(d,color=ink,width=1.65)=>'<path d="'+d+'" fill="none" stroke="'+color+'" stroke-width="'+width+'"/>'
 const stripe=(d,color,w=2.6)=>line(d,ink,w+2.4)+line(d,color,w)
 const turn=(s,deg)=>'<g transform="rotate('+deg+' 12 12)">'+s+'</g>'
 const mirror=s=>'<g transform="translate(24 0) scale(-1 1)">'+s+'</g>'
 const sparkle=(x,y,r,c)=>'<g transform="translate('+x+' '+y+') scale('+r/10+')">'+path('M0-10Q1-1 9 0Q1 1 0 10Q-1 1-9 0Q-1-1 0-10Z',c)+'</g>'
 const drop=path('M12 1.6C9.3 6.3 4.5 10.2 4.5 14.3a7.5 7.5 0 0 0 15 0C19.5 10.2 14.7 6.3 12 1.6Z',blue)+patch('M6.2 16.3q7.8 3.5 11.9-4.4 1 6.1-5 8.6-5.9.6-6.9-4.2',water)+line('M11 8.3q-3 3.6-3 5.3',chalk,2.2)
 const fire=path('M13 1.5Q15 7 19 10l1-3q5 12-7 15C4 23 1 14 5 8l2 4Q11 10 13 1.5Z',red)+patch('M10 20.8Q4 18 8.4 12.6L9 15q4-2 4.6-7 8.9 10-.9 13Z',gold)+patch('M10.5 20.7q-.8-3.2 2.9-6.1 2.7 5.5-.7 6.4Z',lemon)
 const check=stripe('M4 12.6l5.2 5.2L20.6 6',lime,3.45)
 const puff=path('M6.3 15.7a4.6 4.6 0 0 1 0-9.2A6.4 6.4 0 0 1 18.8 8a4 4 0 1 1-.5 7.7Z',ice)+patch('M3 10q.7 3.6 6 3.1h8.4q3 0 4-2.1.7 3.3-3 3.8H6Q2.6 14 3 10Z','#86b9e2')+line('M9 7q1.5-3.2 5-2.1',chalk,2)
 const vents=line('M7 6q-1.4-1.4 0-3m5 3q-1.4-1.4 0-4m5 4q-1.4-1.4 0-3',ink,3.3)+line('M7 6q-1.4-1.4 0-3m5 3q-1.4-1.4 0-4m5 4q-1.4-1.4 0-3',tan,1.45)
 const pack=rect(9,2,6,7,2,tan)+rect(2,12,20,9,2,wood)+rect(4.5,4.5,15,17.5,5,orange)+rect(7,13,10,7,1.5,tan)+line('M10 8.5h4',white,2)+line('M8 15.5h8',bark,1.4)
 const eye=path('M1.5 12Q12-3.8 22.5 12Q12 27.8 1.5 12Z',white)+dot(12,12,5,teal)+spot(12,12,2.7,ink)+spot(13.6,10.3,1.4,chalk)
 const horn=path('M2 9h4l6-5v16l-6-5H2Z',gold)+patch('M3 10H6V14H3Z',orange)
 const waves=path('M1.7 10q3-5 6-1 3 3 6 0 4-4 8.6.4v8.3q-3.8-2.5-7.3 0-3 2.9-7-.1-3-2.4-6.3.7Z',blue)+line('M4 13q1-1.6 4 0t6 0 6-.1',ice,2)
 const camera=path('M2 9q0-2 2-2h3l2-3h6l2 3h3q2 0 2 2v9q0 2-2 2H4q-2 0-2-2Z',gold)+patch('M3 11h18v6H3z',orange)+dot(12,13,5.1,iron)+dot(12,13,3,blue)+spot(11,12,1.3,chalk)+spot(19,9,1.05,red)
 const pineTree=(a,b,c)=>'<g transform="translate('+a+' '+b+') scale('+c+')">'+rect(-1.6,12,3.2,8,.7,wood)+path('M0 0 6 9H3.6L7 15H-7l3.6-6H-6Z',pine)+patch('M0 2 4 8H1.4L0 12-1 8H-4Z',lime)+'</g>'
 const right=path('M7 3q.6-1 2 0l10 9-10 9q-1.4 1-2 0l-2-3 7-6-7-6Z',gold)+patch('M8 19.8 6.3 18l7.2-6H18Z',orange)
 const cross=path('M3 6 6.2 3 12 8.8 17.8 3 21 6.2 15.2 12 21 17.8 17.8 21 12 15.2 6.2 21 3 17.8 8.8 12Z',red)+line('M6 6l5 5',rose,1.4)
 const undo=path('M2 10 10 3v4h3q9 0 9 10v3q-3-7-10-7h-2v4Z',gold)+patch('M10 8h4q4 0 6 5-3-3-10-3Z',lemon)
 const person=path('M3 21q0-8 9-8t9 8Z',teal)+dot(12,8,5.5,tan)+path('M6.5 8q-1-6 5.7-6 5 0 5.6 6L14 6q-2.2 2.5-7.5 2Z',bark)
 const atlas={
  heart:path('M12 21 3.9 13C-2.6 5.6 6.9-.9 12 6.5 17-.9 26.6 5.6 20.1 13Z',red)+patch('M20.9 8.4c.3 2.3-1.5 4.2-8.9 11.3l-4-4q9.6 0 12.9-7.3Z','#cf3f42')+line('M5.7 9q.1-2.6 2.4-2.4',white,2.2),
  drop,fire,eye,off:eye+stripe('M4 3 21 21',red,2.45),
  food:path('M2 3h8v6q0 2.7-2.3 3.2v8.2q-1.7 2.4-3.4 0v-8.2Q2 11.5 2 9Z',gold)+line('M4.6 2v6m2.8-6v6',ink,1.35)+path('M20 2q-6 1-6.5 11H20Z',ice)+rect(16,12,4,10,1.4,orange),
  clean:rect(2,9,20,12,5,'#80dfe7')+path('M3 13q4 4 9 1t9 0v2q0 4-4 4H7q-4 0-4-4Z',teal)+dot(7,5.6,2.8,ice)+dot(13,8.3,2.2,ice)+sparkle(19,5,4.2,gold)+line('M6 13h3',chalk,2),
  // 満足度: the face loses its colour and its smile as the meter falls.
  mood5:dot(12,12,10.25,'#ffd23f')+patch('M4 8Q7 2.400 13 3.200 7 4.800 4 8Z','#fff0a0')+spot(5.700,14,2.300,'#ff8f73')+spot(18.300,14,2.300,'#ff8f73')+line('M5.800 10.200q1.900-2.800 3.800 0m4.800 0q1.900-2.800 3.800 0',ink,2)+path('M7.300 13.500h9.400q-.6 5.600-4.700 5.600t-4.700-5.600Z',red),
  mood4:dot(12,12,10.25,'#ffe07a')+patch('M4 8Q7 2.400 13 3.200 7 4.800 4 8Z','#fff6c6')+spot(5.900,14.300,1.900,'#ffb08c')+spot(18.100,14.300,1.900,'#ffb08c')+spot(8.200,10,1.600,ink)+spot(15.800,10,1.600,ink)+line('M7.800 14.500q4.200 4.200 8.400 0',ink,2.200),
  mood3:dot(12,12,10.25,'#f1e7b4')+spot(8.200,10.500,1.600,ink)+spot(15.800,10.500,1.600,ink)+line('M8.300 16.300h7.400',ink,2.200),
  mood2:dot(12,12,10.25,'#bcd59a')+patch('M3.400 10.700Q4.300 3.900 12 3.200t8.600 7.500Q12 5.500 3.400 10.700Z','#93b884')+line('M6 9.300l3.200-1.500m8.800 1.500-3.200-1.500',ink,1.700)+spot(8.300,12,1.500,ink)+spot(15.700,12,1.500,ink)+line('M8 17.900q4-3.900 8 0',ink,2.200),
  mood1:dot(12,12,10.25,'#8fb4d6')+patch('M3.200 12.400Q3.600 3.900 12 3.200t8.800 9.200Q12 6.800 3.200 12.400Z','#5f7fa8')+line('M6 10l3.400 1.500L6 13.200m12-3.200-3.400 1.500 3.400 1.700',ink,1.900)+line('M6.800 18.300q1.700-2.800 3.500-.8t3.500 0 3.400.8',ink,2.100)+path('M20.300 13.500q-3.300 4.700 0 5.200 3.300-.5 0-5.200Z',ice),
  comfort:rect(4,4,16,13,4,gold)+path('M6 12q0-4-3-3-2 0-1 5l1 5h18l1-6q0-5-3-4-2 0-2 4H7Z',orange)+line('M6 20v1m12-1v1',bark,2.4)+patch('M12 12 9 9q-1-3 3-2 4-1 3 2Z',red),
  clock:dot(12,12,10.3,orange)+dot(12,12,7.6,white)+line('M12 6.8V12l3.7 2.4',ink,2.1)+spot(12,12,1.4,red),
  sun:stripe('M12 2v1.7m0 16.6V22M2 12h1.7m16.6 0H22M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',orange,1.85)+dot(12,12,5.95,gold)+line('M8.9 11q.4-1.7 2.1-2.1',lemon,2),
  moon:path('M10 2a10 10 0 1 0 11.8 12Q8 18 10 2Z',gold)+patch('M8 4q-6 6-1 12Q3 13 4 9Z',white)+sparkle(17,7,5,lemon),
  wind:stripe('M3 7.6h9.5q4.2-4.8-1.3-5',ice,1.9)+stripe('M2 12.4h17q4.3-2 1.1-5.6',teal,1.9)+stripe('M5 17h8q3.6 5-2 4.5',blue,1.9),
  snow:stripe('M12 2v20M3 7l18 10M3 17 21 7',blue,2.2)+line('M9 4l3 3 3-3M9 20l3-3 3 3M3 11l4-1-1-4m12 12-1-4 4-1M6 18l1-4-4-1m18-2-4-1 1-4',ice,1.9)+dot(12,12,3.4,ice),
  cloud:'<g transform="translate(0 2)">'+puff+'</g>',
  rain:puff+stripe('M7 15l-2 5m8-5-2 6m8-6-2 5',blue,2.3),
  storm:puff+path('M12 10 7 17h5l-1 5 7-9h-5l2-3Z',gold),
  mountain:path('M2 20 10 3l5 9 3-4 5 12Z',pine)+path('M6.6 10 10 3l4.2 7.6L10 9l-2 2Z',ice)+patch('m5 19 4.5-6-1 6m6.4 0 3.5-7 3.1 7Z',lime),
  tree:pineTree(16.8,5,.85)+pineTree(8,1.8,1.04),
  wave:waves,
  leaf:path('M4.7 18C.8 8 9 5 21 2.8Q20.3 24.5 4.7 18Z',leaf)+patch('M5 16Q4 8 19 5Z',lime)+line('M3 21 15 9m-5 5v-4m-1 5h5',ink,1.7),
  herbBud:path('M12 13Q2 14 2 4q10-.3 10 9Z',lime)+path('M12 12Q11 3 22 2q0 10-10 10Z',leaf)+line('M12 20v-8m-4-3 4 4 5-6',pine,1.9)+path('M3 21q1-5 6-4 5-3 8 1 4-1 4 3Z',wood),
  trail:path('M9 3h6l7 18H2Z',wood)+patch('M10 4h4l5 16H5Z',tan)+line('M12 6v2m0 3v2m0 3v2',bark)+path('M2 11 3 6l3 6zm15 1 2-7 3 7Z',leaf),
  paw:path('M5 16 9 12q3-3 6 0l4 4q3 6-3 5l-4-1-4 1q-6 1-3-5Z',wood)+dot(4,10,2.25,tan)+dot(9,5.5,2.6,tan)+dot(15,5.5,2.6,tan)+dot(20,10,2.25,tan)+line('m9 16 2-2',tan,1.9),
  tent:path('M2 20 11 5h4l8 15Z',orange)+path('M2 20 10.5 5l8 15Z',gold)+path('M7 20l3.7-9 3.7 9Z',pine)+line('M2 21h20M9 2l3 5m1-5-3 5'),
  home:rect(4.7,9,14.6,12,1.4,tan)+path('M1.5 10.5 12 2l10.5 8.5-2.8 2L12 6l-7.7 6.5Z',red)+rect(8.9,13,6.2,8,1.2,pine)+spot(13.2,17,1,lemon),
  book:rect(3.5,2,17,20,2.2,teal)+path('M5.5 17h15v5H5.6q-4.4-2.5-.1-5Z',white)+line('M7.3 3v13',pine,2.1)+path('m12 2.2 5-.1v8L14.5 8l-2.5 2Z',gold)+line('M11 13h6'),
  bag:rect(9,2,6,7,2,tan)+path('M4 7h16l2 14H2Z',gold)+path('M4.5 7h15l.8 6.5h-17Z',orange)+rect(10,11,4,6,1,tan),
  pack,
  hammer:stripe('M4 20 14 9',wood,3.75)+path('M6 7l5-5 4 2 4 4 1-1 2 2-5 5-2-2 1-1-5-4Z',steel)+line('M11 4l3 2',white,1.55)+line('m5 18 2 2',bark),
  axe:stripe('M5 20 15 4',wood,3.3)+path('M9 7 13 2l9 3q0 5-3 9Z',iron)+path('M18.7 4 22 5q0 5-3 9l-3-2Z',ice)+line('m5.1 17 2.7 1.9',bark),
  boat:path('M2 14h20l-4 6H6Z',wood)+path('M12 14V2l9 10h-9Z',white)+path('M10 5 3 12h7Z',orange)+line('M2 21q3-2 5 0t5 0 5 0 5 0',water,2.1),
  rod:stripe('M4 20 13 6Q18 0 21 5',gold,2.15)+stripe('m4 20 3.5-5.5',wood,3.5)+line('M21 5v12q0 4-4 3l-1-3',iron,2)+dot(20.5,13,2.3,red)+dot(10,16,2.5,teal),
  hat:path('M5 14 8 6q4-3 8 0l3 8Z',gold)+path('M6.6 10q5.4 3.5 10.8 0l1.6 4H5Z',pine)+path('M5 14q7 3 14 0 7 4 0 6H5q-7-2 0-6Z',tan),
  shirt:path('M8 3q4 6 8 0l6.5 4-2.4 6-3-2v10h-10V11L4 13 1.5 7Z',teal)+path('M11 12h5v4l-2.5 1-2.5-1Z',gold)+line('M3 9l3-1.9m12 0L21 9',ice,1.7),
  bed:rect(3,8,7,6,1.8,white)+path('M10 7h8q4 0 4 5v5H10Z',teal)+path('M2 4h3v10h17v7h-3v-4H5v4H2Z',wood)+line('M15 9h3',ice,1.9),
  chair:rect(5,3,14,9,2,wood)+rect(4,12,16,4,1.5,tan)+path('M5 16h3v6H5zm11 0h3v6h-3Z',wood)+line('M8 7h8',tan,2.4),
  wall:path('M3 21V6l3-3 3 3v15zm6 0V6l3-3 3 3v15zm6 0V6l3-3 3 3v15Z',tan)+rect(1.5,10,21,5,1,wood)+spot(6,12.5,1,white)+spot(18,12.5,1,white),
  floor:path('m2 13 6-9 14 5v4l-7 9-13-5Z',wood)+path('M2 13 8 4l14 5-7 9Z',tan)+line('m7 15 6-9m-2 10 6-9M15 18v3'),
  ladder:rect(5,2,3,20,1,wood)+rect(16,2,3,20,1,wood)+stripe('M6 6h12M6 12h12M6 18h12',tan,1.6),
  steps:path('M2 21h20V4h-6v6h-6v5H2Z',wood)+patch('M4 16h7v-5h6V5h3v3h-1v5h-6v5H4Z',tan)+path('M2 10 8 4H5V2h7v7h-2V6l-6 6Z',teal),
  torch:stripe('M11 13l2 8',wood,3)+'<g transform="translate(4.6 .5) scale(.6) rotate(-12 12 12)">'+fire+'</g>'+rect(6.3,12,11,3,1,steel),
  lamp:rect(8,1.5,8,9,3,iron)+path('M7 7h10l2 12H5Z',gold)+path('M12 10q-6 7 0 8 6-1 0-8Z',lemon)+rect(5,5,14,3,1,red)+rect(4,18,16,4,1.3,red),
  broom:stripe('M20 4 10 14',wood,3)+path('M2 16 10 10l5 5-6 7-4-2 .9-2Z',gold)+line('m8 12 5 5',red,2.7)+line('m6 19 2-2m1 4 2-2',bark,1.2),
  cup:rect(14,10,8,7,3,tan)+path('M3 9h14v6q0 6-7 6t-7-6Z',orange)+path('M3 9q7-4 14 0-7 4-14 0Z',bark)+line('M6 13v2l1 2',white,1.75)+stripe('M8 4V2m5 2V2',white,1.45),
  cook:vents+path('M3 11h18l-2 9q-7 2-14 0Z',red)+rect(2,8.6,20,3,1.2,steel)+line('M1 14h3m16 0h3',ink,2.4)+line('M7 14l.7 3',tan,2.05),
  spa:vents+path('M2 11h20q0 10-10 10T2 11Z',wood)+path('M2 11q10-6 20 0-10 6-20 0Z',ice)+line('M7 11h10',blue,1.8)+line('M9 16v3m6-3v3',tan,1.3),
  friends:path('M11 20q0-8 5.6-8Q23 12 23 20Z',orange)+dot(16.3,8.1,3.6,tan)+path('M1.5 21q0-9 7.1-9t7.2 9Z',teal)+dot(8.6,7.1,4.4,tan)+line('M5 18q0-2 2-2',ice,1.5),
  person,
  calendar:rect(2.5,4.5,19,17,2.5,white)+path('M3 10V6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4Z',red)+line('M7 2v4m10-4v4',ink,2.4)+line('m8 15 2.8 2.8 5.5-5.1',pine,2.9),
  camera,
  viewfinder:path('M4 18 10.5 9l4 5 2-3 4.5 7Z',leaf)+dot(15.8,6.8,2.8,gold)+stripe('M2 8V3h5m10 0h5v5M2 16v5h5m10 0h5v-5',teal,1.8),
  plan:rect(2,2,20,20,2.4,blue)+path('M6 18V6h12v12ZM6 12h12m-8 1v5m4-12v6',ice)+patch('M11 13h6v4h-6Z',gold),
  pin:path('M20.4 10Q20 16 12 22 4 16 3.6 10a8.4 8.4 0 1 1 16.8 0Z',red)+dot(12,9.8,3.5,white)+line('M6.6 8Q7 6 9 5',rose,2),
  target:dot(11,13,9.4,red)+dot(11,13,6.2,white)+dot(11,13,2.8,red)+line('M11 13 20 4',ink,2)+path('m16 8 1-4 4-2v3h2l-3 3Z',gold),
  shield:path('M12 2 3 6v5q0 7 9 11 9-4 9-11V6Z',teal)+patch('M5 7l7-3v15q-7-4-7-9Z',pine)+line('M8 11 11 14l5-6',white,2.45),
  lock:rect(6.6,2,10.8,15,5.4,steel)+rect(9.4,5,5.2,10,2.5,ink)+rect(3.6,10,16.8,12,2.4,gold)+dot(12,15,1.45,ink)+line('M12 15v3',ink,2.3),
  globe:dot(12,12,10,blue)+path('M4 6l5-3 3 3-2 4 4 2-3 3-4-2-4 1-1-4Z',lime)+path('M21 10l-4 1-3 4 3 5 4-4Z',leaf)+spot(16,6,1.5,white),
  tablet:rect(4,1.6,16,20.8,2.4,iron)+rect(6.5,4,11,14,1,ice)+patch('m7.5 16 5-7 4 6v2h-9Z',leaf)+spot(10,7,1.7,orange)+spot(12,20.1,1),
  shout:stripe('m6 13 2 7',bark,3)+path('M2 9h5l10-5v15L7 14H2Z',orange)+rect(14,3,4,17,1.6,gold)+line('m21 9 1-1m-1 4h1m-1 3 1 1',red,2),
  share:path('M2 12h5v5h10v-5h5v7q0 3-3 3H5q-3 0-3-3Z',blue)+path('M12 1.5 4.7 9h5v5h4.6V9h5Z',gold),
  sound:horn+stripe('M15.6 8.5q3 3.4 0 7m3.6-11q6 7.5 0 15',teal,1.9),
  mute:horn+stripe('m16 9 6 6m0-6-6 6',red,2.15),
  music:path('M7 17V5l14-3v13h-3V8l-8 2v7Z',lilac)+dot(5.9,18.1,3.8,gold)+dot(17.1,15.3,3.8,teal),
  star:path('m12 1.5 3.2 6.3 7.1 1.1-5.1 5 1.4 7.7-6.6-3.7-6.6 3.7 1.4-7.7-5.1-5 7.1-1.1Z',gold)+patch('m12 16.8 5.3 3-1-6.1 4-4-8.3 2Z',orange)+line('m8.4 10 2.2-.5 1.1-2.7',white,1.8),
  ai:sparkle(9.4,12.4,10.4,gold)+sparkle(18.5,5.2,4.6,white)+sparkle(18.7,18.5,4.1,teal)+spot(9,11.6,1.4,white),
  menu:rect(2,3,20,4,2,gold)+rect(2,10,20,4,2,teal)+rect(2,17,20,4,2,orange),
  play:path('M6 4Q6 1 9 3l12 7.5q2 1.5 0 3L9 21q-3 2-3-1Z',lime)+patch('M8 18.9V15l10-4 2 1Z',pine),
  pause:rect(4,3,6,18,1.6,gold)+rect(14,3,6,18,1.6,gold)+line('M6.6 6v8m10-8v8',white,1.5),
  stop:rect(3.5,3.5,17,17,3,red)+line('M6.7 12V7h5',rose,2.3),
  fast:path('M2 5 13 12 2 19Z',orange)+path('M12 5 23 12 12 19Z',gold),
  next:path('M2 9.5h11V4l9 8-9 8v-5.5H2Z',gold)+patch('M3 12h15l-4 5v-3.5H3Z',orange),
  right,left:mirror(right),up:turn(right,-90),down:turn(right,90),check,x:cross,
  plus:path('M9.5 2h5v7.5H22v5h-7.5V22h-5v-7.5H2v-5h7.5Z',lime)+line('M5 11.3h8',white,1.2),
  minus:rect(2,9,20,6,2,orange)+line('M5 11h12',lemon,1.25),
  help:dot(12,12,10.25,gold)+line('M8 9q.3-3.5 4-3.5c5.1 0 5 5 1.5 6.4q-1.5.5-1.5 2.1',ink,2.6)+spot(12,18,1.6,ink),
  info:dot(12,12,10.25,blue)+line('M10.7 11H12v6M10 17h4',white,2.7)+spot(12,6.7,1.65,white),
  search:stripe('M15 15l6 6',wood,3.3)+dot(10,10,7.5,blue)+line('M6.2 10q.5-3.4 3.5-3.9',ice,2.3),
  download:path('M9.6 2h4.8v8H19l-7 7-7-7h4.6Z',teal)+rect(2.5,18,19,4,1.5,gold),
  copy:rect(3,2,13,16,2,blue)+rect(8,7,13,15,2,white)+line('M11 11h7m-7 4h6m-6 3h3',water,1.6),
  edit:path('m3 16 13-13 5 5-13 13-6 1Z',gold)+path('m15 4 2-2q1.5-1.5 5 3l-2 3Z',red)+path('m3 16 5 5-6 1Z',white)+line('m7.5 15 7-7',white,1.5),
  save:path('M3 3h14l4 4v14H3Z',blue)+rect(7,3,9,6,1,white)+rect(6,13,12,8,1,gold)+line('M13 4v3M10 16h5'),
  trash:path('M5 7h14l-1 14H6Z',red)+rect(3,4,18,4,1.5,tan)+line('M10 3V2h4v1M10 11v7m4-7v7'),
  undo,redo:mirror(undo),
  move:path('M12 1 17 6H14v4h4V7l5 5-5 5v-3h-4v4h3l-5 5-5-5h3v-4H6v3l-5-5 5-5v3h4V6H7Z',teal)+spot(12,12,2,white),
  fit:stripe('M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6',teal,2.5)+rect(8,8,8,8,2,gold),
  rotate:path('M5 5Q20-2 22 11t-18.7 6l3-2Q18 22 18 12 18 3 8 8l3 3H2V2Z',teal)+dot(11,13,2.4,gold)
 }
 // Signs (signs.js). The wet drop is a falling pair, apart from the 水分 drop.
 Object.assign(atlas,{
  wetDrop:turn(path('M12 1.500C9.300 6.500 5 10.500 5 14.800a7 7 0 0 0 14 0C19 10.500 14.700 6.500 12 1.500Z',ice)+patch('M6.300 16q6.900 3.900 11.500-3.200.8 6.400-5.200 7.800-5.200.2-6.300-4.600Z',blue)+line('M10.800 9q-2.300 2.900-2.200 4.700',chalk,2),16),
  sick:turn(rect(8.800,1.500,6.400,15,3.200,white)+dot(12,18,4.600,red)+line('M12 8v9',red,2.800)+spot(10.600,16.800,1.100,rose),24)+line('M18 9h3m-3 3.500h3',ink,1.500),
  bandage:turn(rect(.8,7.200,22.400,9.600,4.800,tan)+rect(7.600,7.200,8.800,9.600,.8,white)+[[10,10],[14,10],[10,14],[14,14]].map(([x,y])=>spot(x,y,1,wood)).join(''),-42),
  fly:path('M11 10Q3 2.500 1.500 7.500 1.500 12.500 10.500 12.500Z',ice)+mirror(path('M11 10Q3 2.500 1.500 7.500 1.500 12.500 10.500 12.500Z',ice))+line('M8 15l-4 3m4.500-.5L6 21.500M16 15l4 3m-4.500-.5L18 21.500',ink,1.500)+path('M12 9.500q4 0 4 6T12 22q-4-.5-4-6.500t4-6Z',iron)+line('M9 14.500h6m-5.500 3.500h5',steel,1.300)+dot(12,7,3.800,'#3f5560')+spot(10,6.500,1.500,red)+spot(14,6.500,1.500,red)
 })
 atlas.sofa=atlas.comfort
 atlas.close=atlas.x
 atlas.back=mirror(atlas.next)
 // One picture per hobby (hobby.js).
 Object.assign(atlas,{
  hobbyCook:path('M6 12.6Q.8 11.4 2 7q1.6-3.6 5.4-2.2 1.6-3.3 4.9-3.3 3.200 4.800 3.300 3.800-1.400 5.400 2.200 1.200 4.400-4 5.600V17H6Z',white)+patch('M7.500 15.600V12q4.500 1.700 9 0v3.600Z',ice)+rect(5.500,15.400,13,5.600,1.600,orange)+line('M9 7.500v3.400m3-5v5m3-3.400v3.400','#cfc7a3',1.400)+spot(9,18.200,1,lemon)+spot(12,18.200,1,lemon)+spot(15,18.200,1,lemon),
  hobbyBug:path('M11.300 12.500Q7 1.500 1.700 4.200.600 11.400 8 13.400Q3.200 14.400 4 18.800q4.500 2.800 7.300-3.800Z',orange)+mirror(path('M11.300 12.500Q7 1.500 1.700 4.200.600 11.400 8 13.400Q3.200 14.400 4 18.800q4.500 2.800 7.300-3.800Z',orange)+patch('M4 6.200q3 .3 4.700 4-4-.4-4.700-4Zm2.200 11.500q.2-1.900 2.700-2.500-.5 2.600-2.700 2.500Z',lemon))+patch('M4 6.200q3 .3 4.700 4-4-.4-4.700-4Zm2.200 11.500q.2-1.900 2.700-2.500-.5 2.600-2.700 2.500Z',lemon)+line('M11.500 7Q10.700 3.500 8.500 3m4 4q.8-3.500 3-4',ink,1.400)+rect(10.500,6.700,3,13,1.500,bark),
  hobbyPlant:line('M12 12v10',pine,2.200)+path('M12 20Q5 20.500 4 14.500q6.500-.5 8 5.500Z',leaf)+path('M12 21.500q.5-5.500 7.500-5.500-.8 5.700-7.500 5.500Z',lime)+[0,72,144,216,288].map(a=>'<g transform="rotate('+a+' 12 8.200)">'+path('M12 7.500Q8.300 4 10 1.700 12 .4 14 1.700 15.700 4 12 7.500Z',rose)+'</g>').join('')+dot(12,8.200,2.500,gold),
  hobbyShroom:path('M9.300 12h5.400q-.6 5 1.200 8.400-3.900 2.400-7.800 0Q9.900 17 9.300 12Z',white)+path('M2 13Q2.600 2.500 12 2.500T22 13q-10 3.800-20 0Z',red)+patch('M3 13q9 2.500 18 0v.6q-9 2.700-18 0Z','#cf3f42')+spot(8,7.500,1.900)+spot(14.300,5.700,1.500)+spot(16.700,10.300,1.700)+spot(11.500,11.300,1.200)+spot(5.400,11.600,1),
  hobbyFish:line('M17.500 1.500v6q0 2.500-2.300 2.500',iron,1.900)+path('M2 14.500Q6 8 13 9.500q3 .7 5 3.500l4-3v9.500l-4-3Q15.500 20.500 11 20.500 5 20 2 14.500Z',blue)+patch('M4 15.500q5.500 1.700 12.500.3-2.500 3.700-6 3.700-4.500 0-6.500-4Z',white)+path('m9.500 9.300 3-3 2.500 3.700Z',water)+dot(6.500,13.600,1.100,ink)+line('M10.500 12.500q1.800 2 .2 4.200',ink,1.300),
  hobbyHunt:line('M6 3 19 18',white,1.300)+stripe('M5.500 3Q19 1.500 19.500 18.500',wood,2.600)+line('M5.500 3 19.500 18.500',iron,1.200)+stripe('M3.500 20.500 17 7',tan,1.500)+path('m15 6 6.500-3.500L18.200 9Z',steel)+path('M2 17.500l3.300-.7-.6 2.700 2.800-.6-.8 3.200-4.700.3Z',red),
  hobbyGem:path('M6 6h12l4.500 5.500L12 22.500 1.500 11.500Z',lilac)+patch('M8 6.800 12 6.800 8 11H3Z','#e4d9ff')+patch('M12 21.200 8.300 11.900h7.400Z','#8f78e0')+line('M2 11.500h20M8 11.500 12 21.500l4-10L12 6l-4 5.500',ink,1.200)+sparkle(18.500,4.500,4,lemon),
  hobbyDiy:rect(2,15.500,20,5.500,1.300,tan)+line('M5 18.200h6m3 0h5',wood,1.500)+path('M2.500 5.500 16 4l5.500 3.500-4 5.500L4.500 11Z',steel)+line('m5 11 1.200 1.800 1.500-1.300 1.300 1.900 1.700-1.400 1.300 2 1.700-1.500 1.500 2 1.800-1.500',ink,1.300)+path('M14.500 3.500Q18.500.8 22 4q1.700 5-3.500 9l-3-2.500Z',orange)+rect(17,5.300,2.600,3.600,1.200,ink)
 })
 const known=k=>Object.hasOwn(atlas,k)
 const stock=k=>typeof Pictos!=='undefined'&&Pictos.has(k)
 const has=k=>known(k)||stock(k)
 function icon(k,n=22){
  if(known(k))return svg(atlas[k],n,k)
  // Use exactly the same wood, fish and stone artwork as the inventory.
  if(stock(k))return Pictos.art(k,n)
  return svg(atlas.help,n,'help')
 }
 // One face for each fifth of the meter: 80, 60, 40 and 20 are the borders.
 const mood=n=>'mood'+(n>=80?5:n>=60?4:n>=40?3:n>=20?2:1)
 return {mood,svg,icon,has,keys:Object.keys(atlas)}
})()
if(typeof module!=='undefined')module.exports=CampIcons
