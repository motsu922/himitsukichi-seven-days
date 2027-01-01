// Small catalogue drawings. Solid colour layers keep duplicate inline SVGs independent.
const GearArt=(()=>{
 const ink='#293f43',slate='#637c87',steel='#acc5ce',silver='#dce8e8',light='#fffef4',
  sun='#ffcc66',fire='#fa773d',coal='#354655'
 const path=(d,fill,stroke=ink,width=2)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`
 const paint=(d,c)=>path(d,c,'none')
 const line=(d,c=ink,w=1.5)=>path(d,'none',c,w)
 const wire=(d,c,w)=>line(d,ink,w+2.8)+line(d,c,w)
 const oval=(x,y,rx,ry,c,s='none',w=1.6)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" stroke="${s}" stroke-width="${w}"/>`
 const group=(t,s)=>`<g transform="${t}">${s}</g>`
 const shadow=(x,y,w,h)=>`<g opacity=".16">${oval(x,y,w,h,ink)}</g>`

 const mug=shadow(33,54,24,5)+
  wire('M46 24l12-5q8-3 8 5v10q0 5-5 7l-14 5',steel,2.2)+
  path('M8 19h42l-1 28q0 9-20 9T9 47Z',steel)+
  paint('M9 20l1 26q0 6 13 7l-1-26Z',silver)+
  paint('M34 26l-.5 29q14-1 14.5-8l1-28Z','#809ba9')+
  paint('M41 25l-1 28q5-1 6-4l1-27Z',slate)+
  line('M14 29l.4 13M19 32v6',light,2.6)+
  line('M11 47c4 8 32 8 37-1',slate,1.4)+
  line('M16 48q8 3 16 2',light,1.4)+
  oval(29,19,21.3,8.5,silver,ink,2)+oval(29,19,18,5.9,slate,ink,1.2)+
  path('M12 21c4-6 30-6 34 0-5 5-29 5-34 0Z','#aa5222','#75432d',1)+
  paint('M13 21q5-4 21-3l-12 5q-6 0-9-2','#eb882c')+
  line('M17 20l7-1M32 22h5',sun,1.6)+line('M14 15q7-4 19-3',light,1.8)+
  path('M43 28l6-3v19l-6 3Z',steel,ink,1.5)+
  wire('M46 30l11-5q6-2 6 4v8q0 4-5 6l-12 4v-4',silver,2.2)+
  line('M52 26l6-2',light,1.2)+
  line('M25 15C19 10 30 8 25 3M34 13c-3-3 3-5 1-7','#bf9162',2.1)

 const kettle=shadow(40,54,25,5)+
  wire('M22 32C22 13 28 7 39 7S57 19 57 32',steel,2.8)+
  wire('M29 10q9-6 18-1',fire,5.4)+
  line('M30 8q7-4 14-2','#ffd282',1.8)+line('M34 9l1 2m4-3v2m4-2v2','#b34624',1.3)+
  path('M24 36C15 36 14 28 13 25l-9 3q2 14 17 21Z',steel)+
  paint('M7 29l4-1q1 6 7 10l-1 5Q9 38 7 29',silver)+
  group('rotate(-18 8.4 26.4)',oval(8.4,26.4,5.4,2.4,slate,ink,1.7))+
  path('M16 39Q16 30 27 26h23q13 3 14 12v8q-1 11-24 11T16 46Z',steel)+
  paint('M17 41q0-9 10-13l13 3 1 20q-22 0-24-10',silver)+
  paint('M47 32q13 12-1 24 17-1 17-11v-7q-1-7-11-10Z','#829eac')+
  paint('M58 37q4 9-3 16 10-4 7-14Z',slate)+
  line('M17 38c3 9 43 10 46 0','#79939c',1.6)+
  line('M19 46q5 9 29 7',slate,1.3)+line('M23 46q4 3 13 4',light,2)+
  oval(39,28,17,5.5,slate,ink)+
  path('M23 27Q27 21 39 21T55 27C53 33 26 33 23 27Z',silver,ink,1.6)+
  paint('M38 30q12-3 6-8 7 1 10 5-3 3-16 3',steel)+
  line('M28 26l5-2',light,2.5)+
  path('M36 25v-3q-5-6 3-6t3 6v3q-3 2-6 0Z',coal,ink,1.5)+line('M37 18h3',fire,2)+
  oval(22,33,3.6,4,slate,ink)+oval(56,33,3.6,4,slate,ink)+
  oval(21.5,32.5,1.4,1.6,light)+oval(55.5,32.5,1.4,1.6,light)+
  line('M27 35l4 1M58 39l2-1',light,2.5)

 const bottle=shadow(33,58,17,3.5)+group('rotate(13 36 32)',
  wire('M46 20q13 9 8 22-2 4-6 1',fire,2.4)+
  path('M26 15h20v5q3 3 3 6v28q0 6-13 6t-13-6V26q0-3 3-6Z','#259590')+
  paint('M27 20q-3 4-3 8v25q1 4 9 4V22Z','#58c9bc')+
  paint('M41 21v37q7-1 7-4V26q0-3-3-5Z','#13676a')+
  line('M27 27v15m0 4v2','#b3f4da',2.4)+
  path('M23 51q13 6 26 0v4q-1 5-13 5t-13-5Z',steel,ink,1.6)+
  line('M26 55l6 1.5',light,2.2)+line('M43 56l3-1',slate,2)+
  path('M25 15h22v5q-11 5-22 0Z',steel,ink,1.6)+line('M28 19l5 1',light,1.8)+
  path('M24 16V8q0-5 12-5t12 5v8q-12 5-24 0Z','#206967')+
  paint('M25 8l12 1v9q-7 0-12-2Z','#369e92')+
  oval(36,7,11.5,3.7,'#57c5b4',ink,1.5)+line('M29 6.5l5-1','#beffe3',1.8)+
  line('M28 11v3.5','#92e7cf',2)+line('M41 13v3m3-4v3','#154953',1.4)+
  line('M25 23q9 4 22 0','#155b5f',1.2))

 const saw=group('translate(33 29) rotate(-37)',
  path('M-5-5Q15-9 37-4L39 4H35'+'l-2 3-1.5-3'.repeat(10)+'H-6Z',silver,ink,1.8)+
  paint('M-1 3L36-2l1 5Z',steel)+
  line('M4-4q13-2 24 0',light,2.2)+oval(34,-.6,1.7,1.7,slate,ink,1.1)+
  path('M-36 3Q-22-6-5-6Q2-6 2 0t-7 6q-16 0-24 7-5 4-8-3-2-5 1-7Z',coal)+
  path('M-37 5q15-12 33-11 5 0 5 5t-5 5q-15-1-25 5l-1 4q-5 3-7-3Z','#ed5435',ink,1.6)+
  paint('M-33 3q17-10 28-8l-4 3q-12 0-24 7Z','#ff8e4a')+
  line('M-29 2q6-4 13-5','#ffce76',1.7)+
  path('M-18-4l1-3 7-1 1 3Z',slate,ink,1.5)+
  oval(-4,0,3.5,3.5,steel,ink)+line('M-5 1l2-2',ink,1.7)+
  oval(-33,8,1.9,1.9,silver,ink)+line('M-25 6l-1-2m5 .6-1-2m5 1-1-2m5 1-1-2','#9c392a',1.7))

 const rib=path('M0 3Q0 0 4 0h22q4 0 4 3t-4 3H4Q0 6 0 3Z','#ffc137','#b36a23',1.2)+
  paint('M2 3q0-2 2-2h18l-5 3H3Z','#ffe476')+
  line('M4 2h5','#fff7bd',1.6)+line('M25 4h2','#ed8925',1.6)
 const mat=shadow(25,53,17,4)+group('matrix(.98 .34 -.6 .77 38 3)',
  path('M1 4Q1 0 5 0h22q5 0 7 7l1 45q0 6-6 6H6q-5 0-6-6Z','#eb8923',ink,2.4)+
  line('M32 9l1 42q0 4-5 4H8','#ffc637',2)+
  Array.from({length:10},(_,i)=>group(`translate(0 ${i*5.25})`,rib)).join('')+
  line('M0 3Q0 0 4 0h22q4 0 4 3v47q0 3.25-4 3.25H4q-4 0-4-3.25Z',ink,2.1)+
  oval(25,4,2.3,2.4,coal,ink,1.3)+oval(24.6,3.4,1,1,steel))

 const pole=wire('M-2 0C-14 0-16 14-10 14Q-5 14-2 4',fire,1.7)+
  line('M-10 5q-3 5-1 7',sun,1.2)+
  path('M-1.8 12h3.6L1 56h-2Z',slate,ink,1.7)+
  line('M0 17v13',fire,2.4)+line('M0 24v3',sun,2.5)+line('M0 37v8',silver,1.2)+
  path('M-3-2q3-2 6 0L4 1q-3 7-1 12 2 4-3 4t-3-4q2-6-1-12Z',coal,ink,1.8)+
  line('M-1 3q2 5 0 9',slate,1.5)+line('M-2 0h4M-2 14h4',fire,2.2)+
  path('M-2.6 31h5.2v4h-5.2Z',coal,ink,1.2)+line('M-2 33h3',fire,1.6)+
  path('M-2 44h4v3h-4Z',fire,ink,1.4)+
  oval(0,51,4.8,1.6,slate,ink,1.6)+line('M0 53v3',coal,3)+line('M0 57v1.5',ink,1.8)
 const poles=group('translate(41 8) rotate(34)',pole)+group('translate(61.5 13) rotate(38)',pole)

 const cooler=shadow(37,53,27,5)+
  path('M7 19l58-3-1 30q0 3-3 4l-11 6q-2 1-6 1L12 52q-4-1-4-5Z','#69c7a8')+
  paint('M48 26l16-8-1 28q0 2-3 3l-12 6Z','#2e897b')+
  paint('M9 26l37 6v6L9 32Z','#4faa92')+
  paint('M10 33l4 1 .7 16-4-.7Z','#a0e4bf')+
  line('M47 30v24','#27665e',2)+line('M43.5 35v15','#96dfc3',1.6)+
  line('M13 49l28 4','#418a7d',1.5)+line('M51 51l10-5','#215b59',1.6)+
  path('M5 18q0-2 3-3l13-7q2-1 6 0l36 5q4 .5 4 4v5q0 2-3 3l-13 7q-2 1-6 1L8 27q-3-.5-3-3Z','#e5ddbd')+
  path('M6 17l15-9q2-1 6 0l37 5q5 1 1 4l-15 8q-2 1-6 0L8 20q-4-.5-2-3Z','#fff7d9',ink,1.7)+
  paint('M50 26l16-8v4l-16 9Z','#b7bca7')+
  line('M48 26v5M7 26l38 6',ink,1.5)+line('M10 22l10 1.5',light,1.7)+
  line('M16 16l8-5 30 4.3-8 6Z','#e8d8b2',1.5)+line('M24 13l20 3',light,1.6)+
  path('M23 25l9 1v10l-9-1Z',steel,ink,1.6)+
  path('M24 28l7 1v9l-7-1Z',silver,ink,1.5)+line('M26 35h3',slate,1.5)+
  oval(52,35,2.3,2.8,steel,ink)+oval(61,30,2.3,2.8,steel,ink)+
  wire('M52 35v7l9-5v-7',silver,1.8)+line('M53 42l7-4',coal,3.8)

 const down=group('translate(35 32) rotate(36)',
  path('M-13-14Q-15-31 0-31q14 0 14 16 4 3 1 8 2 4-1 8 2 4-1 8 2 4-1 7 1 4-1 7 0 9-11 9t-11-9q-2-3-1-7-3-4-1-7-3-4-1-8-3-4-1-8-3-4 2-7Z','#db5935')+
  paint('M-10-17q-1-12 10-12 10 0 12 11l-2 7-16 2Z','#fc8a54')+
  oval(0,-19,9.5,7.5,'#26374b',ink,1.8)+
  paint('M-7-17q6-7 14-3l1 4q-8 6-15-1','#4a6274')+
  line('M-10-23q2-5 8-5','#ffcf8b',1.8)+
  paint('M6-13q5-4 7 1l-1 6-1 9-4 21Q6 30 1 31q9 0 9-9 2-4 1-6 3-4 1-7 3-4 1-8 3-4 1-8 3-4-1-7Z','#993d30')+
  path('M-14-13Q0-9 12-15l-2 8Q0-1-15-7q-2-4 1-6Z','#fb814d','#9e3c29',1.7)+
  line('M-11-10l7 1.7','#ffc083',2.6)+
  [-7,1,9,16,23].map((y,i)=>{
   const x=14-i
   return line(`M-${x} ${y}q${x} 6 ${2*x-3} 0`,'#8f382a',1.5)+
    line(`M-${x-2} ${y+3}q${x-5} 4 ${2*x-8} 1`,'#f17a47',3.6)+
    line(`M-${x-3} ${y+3}l4 1.3`,'#ffad70',2)
  }).join('')+
  line('M12-14Q11 4 6 25',ink,2.8)+line('M12-13Q11 4 6 25','#d6985e',1)+
  path('M11-13l3 1-1 6-4-1Z',sun,ink,1.3))

 const art={mug,kettle,bottle,saw,mat,poles,cooler,down}
 return key=>Object.prototype.hasOwnProperty.call(art,key)
  ? `<svg class="gearArt" viewBox="0 0 72 64" aria-hidden="true" focusable="false" stroke-linecap="round" stroke-linejoin="round">${art[key]}</svg>`
  : ''
})()
