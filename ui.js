const $=s=>document.querySelector(s)
const paths={...Pictos.paths,
 shirt:'M8 3q4 6 8 0l6 4-2 5-3-2v11H7V10l-3 2-2-5Z',
 trail:'M3 21 10 3m11 18L14 3M12 6v2m0 4v2m0 4v3',herbBud:'M12 21V10M12 14Q2 14 2 5q10 0 10 9Zm0-3Q12 2 22 2q0 9-10 9Z',leaf:'M3 21 15 9M5 18C0 10 6 6 20 3q0 19-15 15Z',
 shout:'M4 10h4l7-5v14l-7-5H4ZM5 14l2 6h3l-2-6M18 9q3 3 0 6M20 6q5 6 0 12',
 share:'M4 12v8h16v-8M12 15V3m-5 5 5-5 5 5',
 cup:'M3 9h14v5a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6ZM17 10h2a3 3 0 0 1 0 6h-2M7 6V3m5 3V3',
 friends:'M3 19v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2M12 7a3 3 0 1 1-6 0 3 3 0 1 1 6 0Zm4-3a3 3 0 0 1 0 6m1 3a4 4 0 0 1 4 4v2',
 bag:'M5 11a7 7 0 0 1 14 0v9H5ZM9 5V2h6v3M5 13h14m-9 2h4',
 wind:'M3 8h12a3 3 0 10-3-3M2 12h17a2.5 2.5 0 100-5M4 16h10a3 3 0 11-3 3',
 snow:'M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3M3 11l4-1-1-4m12 12-1-4 4-1M6 18l1-4-4-1m18-2-4-1 1-4',
 cloud:'M6 18a5 5 0 010-10 6 6 0 0112 2 4 4 0 010 8Z',
 rain:'M5 15a4 4 0 010-8 7 7 0 0113 1 4 4 0 010 7M10 13l-3 7m8-7-3 7m7-3-1 3',
 storm:'M5 15a4 4 0 010-8 7 7 0 0113 1 4 4 0 010 7m-6-6-5 7h5l-2 6 6-9h-5z',
 food:'M4 3v6a3 3 0 006 0V3M7 3v18M19 21V3q-5 2-5 11h5',
 stress:'M22 12a10 10 0 11-20 0 10 10 0 0120 0ZM8 16q4-4 8 0M7 8l2 1m8-1-2 1',
 broom:'M20 3 10 13M3 17l6-6 5 5-6 6-6-4Zm8 2-2-2',
 tent:'M3 20 14 3m7 17L10 3M2 20h20M9 20l3-6 3 6',
 play:'M7 4l13 8-13 8Z',
 calendar:'M4 5h16v16H4ZM4 10h16M8 3v4m8-4v4M9 15l2 2 4-4',
 viewfinder:'M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5M7 14l3-4 3 4 2-2 3 4H6Z',
 eye:'M2 12Q12-4 22 12Q12 28 2 12ZM15 12a3 3 0 11-6 0 3 3 0 016 0Z',
 off:'M2 12Q12-4 22 12Q12 28 2 12ZM3 3l18 18',
 stone:'M2 15l4-9 9-3 7 9-2 7-11 2ZM6 6l6 6 10 0M9 21l3-9',
 plan:'M3 3h18v18H3ZM3 10h18M11 10v11M15 3v7',
 pack:'M9 5V4a3 3 0 016 0v1M4 19V11a8 6 0 0116 0v8a3 3 0 01-3 3H7a3 3 0 01-3-3ZM8 21v-6h8v6M10 10h4M2 14v5m20-5v5',
 left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7', next:'M3 12h18m-7-7 7 7-7 7', check:'M4 12l5 5L20 6',
 tree:'M8 3l-5 8h3l-5 7h14l-5-7h3L8 3ZM8 18v4M15 7l2-4 5 8h-3l4 7h-5m-1 0v4',
 help:'M22 12a10 10 0 11-20 0 10 10 0 0120 0ZM9 9a3 3 0 116 0c0 3-3 2-3 5m0 3v.1',
 sound:'M11 4 5 9H2v6h3l6 5ZM15 8a6 6 0 010 8m3-11a10 10 0 010 14',mute:'M11 4 5 9H2v6h3l6 5ZM16 10l5 5m0-5-5 5',
 x:'M5 5l14 14M19 5 5 19',pin:'M20 10q0 5-8 12-8-7-8-12a8 8 0 0116 0ZM15 10a3 3 0 11-6 0 3 3 0 016 0Z',
 sun:'M17 12a5 5 0 11-10 0 5 5 0 0110 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
 drop:'M12 2Q5 11 5 15a7 7 0 0014 0q0-4-7-13Z',
 rotate:'M4 7C-4 16 10 22 20 15c4-3 2-7-4-9M4 3v5h5M12 10v4',
 hammer:'M14 11 5 21l-3-3 10-9M8 5l4-3 7 4-2 2 5 5-4 4-5-6 1-2Z',
 cook:'M3 9h18l-2 11H5ZM1 11h2m18 0h2M7 5V3m5 2V2m5 3V3',
 wood:'M4 11 14 4q6-3 8 4v3L12 20M13 16a5 5 0 11-10 0 5 5 0 0110 0ZM8 15v2',
 heart:'M12 21 3 12C-2 4 8 0 12 7c4-7 14-3 9 5Z',moon:'M20 16A10 10 0 018 3a10 10 0 1012 13Z',
 home:'M2 11 12 2l10 9M5 9v12h14V9M10 21v-7h4v7',book:'M5 3h15v18H5a2 2 0 01-2-2V5q0-2 2-2ZM3 19q0-2 2-2h15M8 8h7',
 fire:'M12 22C1 20 4 12 8 8q0 4 2 4 4-6 1-10c10 6 14 18 1 20Z',
 wave:'M2 9q2-4 5 0t5 0 5 0 5 0M2 15q2-4 5 0t5 0 5 0 5 0',
 mountain:'M1 20 10 4l6 10 3-5 4 11ZM6 12l4-1 3 2',
 info:'M22 12a10 10 0 11-20 0 10 10 0 0120 0ZM12 11v6m0-10v.1'
}
const icon=(k,size=22)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${paths[k]}"/></svg>`
let watchOn=!matchMedia('(prefers-reduced-motion: reduce)').matches,watchSpeed=1
try{watchOn=JSON.parse(localStorage.getItem('showJourneys'))??watchOn}catch{}
let world,area=0,s=null,saved=null,muted=true,toastTimer,popup=''
const sound=['fire','rain'].map(k=>{let a=new Audio('assets/'+k+'.wav');a.loop=true;a.volume=.36;return a})
let ambience
function forestSound(){
 const ctx=new AudioContext(),buf=ctx.createBuffer(1,ctx.sampleRate*5,ctx.sampleRate),noise=buf.getChannelData(0)
 Mumble.use(ctx)
 for(let i=0;i<noise.length;i++)noise[i]=Math.random()*2-1
 function layer(freq,type='lowpass'){
  const loop=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain()
  loop.buffer=buf;loop.loop=true;filter.type=type;filter.frequency.value=freq;gain.gain.value=0
  loop.connect(filter).connect(gain).connect(ctx.destination);loop.start(0,Math.random()*3)
  return gain.gain
 }
 const air=layer(370),water=layer(1260,'bandpass'),feet=layer(750),sizzle=layer(4300,'highpass')
 let nextCall=0,lastStep=-5
 return (x,z,walk)=>{
  if(muted||document.hidden){if(ctx.state==='running')ctx.suspend();return}
  if(ctx.state==='suspended')ctx.resume().catch(()=>{})
  const t=ctx.currentTime,site=s?.site
  const bank=site?Field.shore(area,site.x+x,site.z+z):14
  const wind=s?Game.weather(s).wind:2
  air.setTargetAtTime((.11+.018*wind)*(.86+.28*Math.sin(t*1.22)+.19*Math.sin(t*2.13)),t,.29)
  water.setTargetAtTime((.12+.02*Math.sin(t*3))/(1+Math.max(0,bank)/6),t,.3)
  sizzle.setTargetAtTime(document.body.classList.contains('grilling')?.036+.012*Math.sin(t*14)+.007*Math.sin(t*47):0,t,.055)
  const pit=s?.layout?.find(p=>p.type==='fire')
  sound[0].volume=(s?.embers&&!s.heat?.18:.42)/(1+Math.hypot(x-(pit?.x??-1.5),z-(pit?.z??2.25))*.18)
  if(document.body.classList.contains('fireside'))sound[0].volume=s?.embers&&!s.heat?.36:.72
  if(walk&&t-lastStep>.358){
   lastStep=t;feet.setTargetAtTime(.27,t,.008);feet.setTargetAtTime(.001,t+.039,.048)
  }
  if(t>nextCall){
   nextCall=t+4+Math.random()*9
   if(area!==0||s?.turn%4===3||s&&Game.weather(s).rain)return
   const f=1880+Math.random()*880
   for(let j=0;j<3;j++){
    const tone=ctx.createOscillator(),g=ctx.createGain(),at=t+j*.135
    tone.frequency.setValueAtTime(f+j*90,at);tone.frequency.exponentialRampToValueAtTime(f*.72,at+.093)
    g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(.015,at+.021);g.gain.exponentialRampToValueAtTime(.0001,at+.098)
    tone.connect(g).connect(ctx.destination);tone.start(at);tone.stop(at+.1)
   }
  }
 }
}
// Short invented syllables, independent of the optional network echo.
let nextMurmur=0
function murmur(){
 if(muted||!ambience||!s||s.end||document.hidden||!document.body.classList.contains('play')||
    document.body.matches('.editing,.visiting,.fireside,.quiet')||document.querySelector('dialog[open],#field,#craft'))return
 const now=performance.now()
 if(!nextMurmur)nextMurmur=now+10000+Math.random()*15000
 if(now<nextMurmur)return
 Mumble.speak(Wardrobe.load().gender)
 nextMurmur=now+50000+Math.random()*80000
}
setInterval(murmur,1700)
function audio(){
 if(muted||document.hidden||!s||s.end){Mumble.stop();nextMurmur=0}
 const active=[s&&(s.heat||s.embers||(!s.bare&&!s.putOut&&!Game.weather(s).rain)),s&&Game.weather(s).rain&&area!==2]
 sound.forEach((a,i)=>{if(muted||document.hidden||!active[i])a.pause();else a.play().catch(()=>{})})
 if(!muted&&!ambience&&window.AudioContext)ambience=forestSound()
 ambience?.(0,0,false)
}
document.addEventListener('visibilitychange',audio)
setInterval(()=>{if(!muted&&!document.body.matches('.roaming,.watching,.fireside'))ambience?.(0,0,false)},600)
const key='hideout-3d-2'
try{saved=JSON.parse(localStorage.getItem(key))}catch{}
if(saved?.end==='won')saved.end=''
function save(){
 saved=s
 try{if(saved)localStorage.setItem(key,JSON.stringify(s));else localStorage.removeItem(key)}catch{notice('保存できませんでした。ブラウザの空き容量をご確認ください。')}
}
const btn=(a,name,ico)=>`<button class="circle" data-a="${a}" title="${name}" aria-label="${name}">${icon(ico)}</button>`
const qualityButton=()=>world?'<button class="quality" data-a="quality" title="画質を切り替える" aria-label="画質を切り替える" aria-pressed="'+world.ultra+'">'+icon('mountain',17)+(world.ultra?'Ultra':'標準')+'</button>':''
function tools(){
 $('#tools').innerHTML=(!s?qualityButton()+(world?btn('wardrobe','性別と服の色を選ぶ','shirt'):'')+btn('visits','基地を訪問・招待','friends'):'')+(s?(world?btn('watchToggle',watchOn?'行動アニメをオフ':'行動アニメをオン',watchOn?'eye':'off'):'')+btn('home','タイトルへ','home')+btn('journal','記録と持ち物','book')+btn('reset','視点を戻す','rotate'):'')+btn('sound',muted?'環境音をオン':'環境音をオフ',muted?'mute':'sound')+btn('help','遊び方','help')
}
function notice(msg){
 clearTimeout(toastTimer);$('#toast').innerText=msg;$('#toast').classList.add('on')
 toastTimer=setTimeout(()=>$('#toast').classList.remove('on'),3200)
}
function vista(i){
 const snow=i===2,sea=i===1
 const pine=(x,y,h,color)=>'<path transform="translate('+x+' '+y+') scale('+h+')" fill="'+color+'" d="M0 0l-7 15h3l-7 11h5l-8 12h12v6h4v-6h12L6 26h5L4 15h3Z"/>'
 let sky=['#9fd7cd','#94d6e4','#c3d7e8'][i]
 let art='<rect width="120" height="90" fill="'+sky+'"/><circle cx="87" cy="23" r="13" fill="#ffe5a1"/>'
 if(sea)art+='<path fill="#2b95a1" d="M0 44h120v46H0z"/><path fill="#7dddcd" d="M0 60q40-8 120 3v27H0Z"/><path fill="#ffdf9b" d="M0 59q61-5 120 31H0Z"/><path d="M26 73q12-10 13-43" fill="none" stroke="#885b32" stroke-width="6"/><path d="M40 30Q10 28 7 48Q18 39 40 30Q18 50 34 60Q28 50 40 30Q60 34 66 52Q73 37 40 30Q57 16 72 27Q59 9 40 30Q27 6 13 17Z" fill="#26694d"/>'
 else {
  art+='<path fill="'+(snow?'#86a1bb':'#739c80')+'" d="M0 45 27 21 44 39 67 9 120 54V90H0Z"/><path fill="#f1fcfb" d="M49 33 67 9 91 29 69 21 67 29 61 23Z"/><path fill="'+(snow?'#e4f3fb':'#518452')+'" d="M0 52Q40 38 120 52V90H0Z"/>'
  if(!snow)art+='<path d="M58 46Q101 56 43 65T75 90" fill="none" stroke="#91dece" stroke-width="9"/>'
  for(const [x,y,h] of [[13,22,1.55],[33,36,.91],[106,28,1.45],[93,44,.8],[50,34,.52]])art+=pine(x,y,h,snow?'#395973':'#194e3e')
 }
 return '<svg viewBox="0 0 120 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'+art+'</svg>'
}
function menu(){
 Echoes.stop()
 document.body.className='menu'
 $('#ui').innerHTML=`
 <section class="brand"><h1>秘密基地<span>シミュレーター</span></h1><p>雨風をしのぎ、自分だけの暮らしを。</p></section>
 <section class="location">
 <div class="choose">${btn('prev','前の環境','left')}<div class="destination"></div>${btn('next','次の環境','right')}</div>
 <nav class="dots"></nav>
 </section>
 <section class="pack paper">
 <header><b>${icon('pin',27)}舞台を選ぼう</b></header>
 <p class="subtitle">手ぶらから始まる野営生活。</p>
 <div class="biomes">${Game.maps.map(([name,diff,desc,temp],i)=>`<button data-a="place" data-i="${i}">${vista(i)}<span><b>${name}</b><small>${diff}　・　${temp}℃</small></span><i>${icon('check',18)}</i></button>`).join('')}</div>
 <button class="go" data-a="go">拠点を探す ${icon('next',25)}</button>
 ${saved?'<button class="resume" data-a="resume">'+(saved.end?'自由建築を続ける（'+Game.maps[saved.map][0]+'）':'続きから遊ぶ（'+Game.maps[saved.map][0]+'・'+(1+Math.floor(saved.turn/4))+'日目）')+'</button>':''}
 </section>`
 place();tools();audio()
}
function place(){
 document.querySelectorAll('.biomes button').forEach((b,i)=>b.setAttribute('aria-pressed',i===area))
 const [name,diff,desc,temp]=Game.maps[area]
 $('.destination').innerHTML=`<div>${icon(['tree','wave','mountain'][area],27)}${name} <small>${diff}</small></div><p>${icon('sun',16)} ${temp}℃ <i></i> ${desc}</p>`
 $('.dots').innerHTML=Game.maps.map(([n],i)=>`<button aria-label="${n}" data-a="place" data-i="${i}" aria-pressed="${area===i}"></button>`).join('')
 view()
}
function view(){
 if(world)world.set(area,s)
 else $('#scene').style.backgroundImage='url("data:image/svg+xml,'+encodeURIComponent(vista(area).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" '))+'")'
}
function begin(resume,site){
 if(!resume&&!site&&world){surveyMap(area,choice=>begin(false,choice),menu);return}
 const collection=saved?.collection||{},records=saved?.fishBook||{},best=saved?.bestFish||0
 s=resume?saved:Game.start(area,site)
 s.collection??={};if(!resume){s.collection={...collection};s.fishBook=structuredClone(records);s.bestFish=best}
 while(s.food.length<Game.foods.length)s.food.push(0)
 if(!s.end)Farm.deliver(s)
 area=s.map;s.stone??=2;s.stones??=Array.from({length:s.stone},(_,i)=>i+1);s.serial??=s.stone+1;s.hydration??=95;s.water??=5;s.raw??=0;s.bamboo??=0
 document.body.className='play'
 save();hud();tools();Echoes.mute();world?.reset()
 if(resume&&s.end&&world){closeMenu();world.explore()}
}
function bar(name,n,c){
 const symbol={'体力':'heart','満腹度':'food','水分':'drop','ストレス':'stress','暑さ':'sun','寒さ':'snow'}[name]
 return `<div class="bar" title="${name} ${n}" aria-label="${name} ${n}"><span style="color:${c}">${icon(symbol,18)}</span><div><i style="width:${n}%;background:${c}"></i></div><b>${n}</b></div>`
}
function hudIcon(action,ico,title,badge='',style=''){
 return `<button class="hudIcon ${style}" data-a="${action}" aria-label="${title}" data-tip="${title}">${icon(ico,25)}${badge}</button>`
}
function hud(){
 const t=s.turn%4,night=t===3,a=Game.weather(s),c=Game.climate(s),[r,v]=Game.protect(s),next=Game.weather(s,s.turn+1)
 const pit=Game.hearth(s),risk=Game.hazard(s),soon=Game.hazard(s,s.turn+1)
 const warning=Skills.raining(s)?['雨天休止 ・ 基地で学習できます']:[risk.river?'川が増水中・取水停止':soon.river?'次は増水・取水は早めに':'',risk.gale?'強風で火気休止':soon.gale?'次は強風・火は使えません':''].filter(Boolean)
 const sky=w=>icon(['sun','cloud',s.map===2?'snow':'rain','wind','storm'][w.w],20)
 const opt=(op,ico,name,d,disabled=false)=>`<button data-a="${op}" aria-label="${name}　${d}" data-tip="${name}　${d}" ${disabled?'disabled':''}>${icon(ico,28)}</button>`
 $('#ui').innerHTML=`
 <section class="status glass">
 <header><b>${1+Math.floor(s.turn/4)}<small>日目</small> ${Game.periods[t]}</b>
 ${s.site?hudIcon('map','pin',s.site.title+'・地図'):''}
 <button class="forecast" data-a="vitals" aria-label="天気・体調・基地の詳細" title="${a.name}　風速${a.wind}m/s">${sky(a)} ${a.temp}° ${icon('info',15)}</button></header>
 <div class="miniBars">
 ${bar('体力',s.hp,'#ff8270')+bar('満腹度',s.full,'#f7bc56')+bar('水分',s.hydration,'#46cde7')+bar('ストレス',s.stress,'#c599f6')+bar('暑さ',c.hot,'#ff8853')+bar('寒さ',c.cold,'#81cef9')}
 </div>
 ${warning.length?'<p class="hazard">'+warning.join(' ／ ')+'</p>':''}
 <button class="conditions" data-a="vitals" title="風速・体感温度・濡れ">${icon('wind',16)} ${a.wind}m/s ${icon('tent',16)} ${c.t}° ${icon('rain',16)} ${s.wet}%</button>
 </section>
 <section class="stock glass">
 ${Pictos.amount('wood',s.wood+(s.scrap||0)/4)}${Pictos.amount('stone',s.stone)}${s.bamboo?Pictos.amount('bamboo',s.bamboo):''}${Pictos.amount('food',s.food.reduce((x,y)=>x+y,0),false,'食材')}
 ${Game.portions(s)?'<button data-a="rationMenu" title="携行食" aria-label="携行食 '+Game.portions(s)+'食">'+icon('bag',18)+' '+Game.portions(s)+'</button>':''}
 ${s.meds?'<button data-a="med" '+(s.hp===100?'disabled':'')+'>＋'+s.meds+'</button>':''}
 </section>
 <section class="shortcuts">
 ${world?hudIcon('layout','plan','レイアウト'):''}
 ${hudIcon('farmMenu','herbBud','畑・種のおすそわけ',Farm.beds(s).some(p=>p.growth===3)?'<b>✓</b>':'')}
 ${hudIcon('waterMenu','drop','用水・水路','<b>'+s.water+'L</b>',s.water<2?'warn':'')}
 ${Skills.raining(s)?hudIcon('tablet','book','雨なので基地で学習','','accent'):world?hudIcon('explore','tree','自由探索'):''}
 ${hudIcon('planner','calendar','行動予約','<b id="reserved">'+(s.queue?.length||'')+'</b>','accent')}
 </section>
 <section class="actions">${s.scraps?'<button data-a="tidy" class="tidy" title="食べ残しを片付ける">'+icon('broom',20)+' 片付け</button>':''}<button data-a="journal" class="log glass">${s.log.length===1&&s.bare?'木と石を集めよう':s.log[0].split('　体力')[0]}</button>
 ${s.goal!==null?'<button class="goal" data-a="getMenu">目標　'+Game.recipes[s.goal][0]+'　›</button>':''}
 <div class="dock paper">
 ${opt('materialsMenu','wood','素材集め','木材・道具',night)}
 ${opt('getMenu','food','食材探し',night?'夜間は不可':'採集・釣り',night)}
 ${opt('buildMenu','hammer','基地づくり',s.built.length+' / 6',night)}
 ${opt('cookMenu','cook','料理・食事',s.ate?'食事済み':'時間消費なし')}
 ${opt('fireMenu','fire','焚き火',s.heat?'燃焼中':s.embers?'熾火':s.bare&&!s.pit?'火床を作る':'薪の湿り '+pit.damp+'%')}
 ${opt(night?'sleep':'rest','moon',night?'眠る':'休憩する',night?'翌朝へ':'心身を回復')}
 </div></section>`
 view();audio();Life.hud();Planner.schedule()
 if(s.end)show('end')
}


function roadLink(){
 return '<button data-a="roads" class="layoutLink">'+icon('trail',22)+' 道と手すり　›</button>'
}
function seasonsLink(){
 if(s.map===1)return ''
 const turn=Game.season(s),left=4-Math.floor(s.turn/4)%4
 return '<button class="layoutLink seasonLink" data-a="seasonGuide" aria-label="山の食材カレンダー">'+icon(['herbBud','sun','leaf','snow'][turn],20)+' '+Game.seasons[turn]+'の山　'+Game.inSeason(s).map(id=>Pictos.art(Pictos.foods[id],26)).join('')+'<small>残り'+left+'日 ›</small></button>'
}
function weatherStrip(state){
 const symbols=['sun','cloud',state.map===2?'snow':'rain','wind','storm']
 return '<div class="weatherStrip" aria-label="これからの天気">'+Array.from({length:5},(_,j)=>{
  const t=state.turn+j,w=Game.weather(state,t),danger=Game.hazard(state,t)
  const label=(1+Math.floor(t/4))+'日目 '+Game.periods[t%4]+' ・ '+w.name+' ・ '+w.temp+'℃ ・ 風速'+w.wind+'m/s'+(danger.river?' ・ 増水':'')
  const badge=danger.gale?'強風':danger.river?'増水':''
  return '<div class="'+(badge?'adverse':'')+'" title="'+label+'" aria-label="'+label+'"><small>'+(j===0?'今':Game.periods[t%4])+'</small>'+icon(symbols[w.w],22)+'<b>'+w.temp+'°</b><small>'+(badge||w.wind+'m/s')+'</small></div>'
 }).join('')+'</div>'
}
function fishLink(){
 const n=FishBook.catalog.filter(f=>s.fishBook?.[f.id]).length
 return '<button class="layoutLink fishLink" data-a="fishBook" aria-label="魚図鑑">'+Pictos.art('fish',25)+' 魚図鑑　'+n+'/'+FishBook.catalog.length+' '+FishBook.badge(s)+'</button>'
}
function inventory(){
 return '<div class="inventory">'+Game.foods.map((n,i)=>i>=6&&!s.food[i]?'':Pictos.amount(Pictos.foods[i],s.food[i])).join('')+Pictos.amount('worm',s.worms||0)+'</div>'+Object.entries(s.fresh).map(([k,q])=>q.length?'<p class="shelf">'+Game.foods[k]+'の期限まであと '+(q[0]-s.turn)+' 行動（古い順に使用）</p>':'').join('')
}
function requirements(i,recipes=Game.recipes){
 return Object.entries(recipes[i][1]).map(([k,n])=>Pictos.amount(Pictos.foods[k],n,s.food[k]<n)).join('')
}
function show(type){
 let title='',body=''
 const m=$('#modal'),keep=popup===type?m.scrollTop:0
 popup=type
 if(type==='seasonGuide'){
 title='山の食材カレンダー'
 body='<p>ひと季節は4日間。森と雪山の地形で採れるものが変わります。</p>'+Game.seasons.map((n,k)=>'<h3>'+n+(k===Game.season(s)?' ・ 今が旬':'')+'</h3><div class="guideGrid">'+Game.foods.map((food,id)=>Game.seasonFor(id)===n?'<div>'+Pictos.art(Pictos.foods[id],32)+'<b>'+food+'</b><small>'+Field.habitatNames[id]+'</small></div>':'').join('')+'</div>').join('')+'<button data-a="getMenu" class="layoutLink">'+icon('bag')+' 採集へ</button>'
 }else if(type==='vitals'){
  title='体調と天気'
  const c=Game.climate(s),[r,v]=Game.protect(s)
  body=weatherStrip(s)+Tablet.button(s)+'<p>'+Thought.read(s).label+'</p>'
  if(s.bruisedUntil>s.turn)body+='<p>膝に擦り傷 ・ 休憩か睡眠で手当てできます。</p>'
  for(const [label,value,symbol] of [['体力',s.hp,'heart'],['満腹度',s.full,'food'],['水分',s.hydration,'drop'],['ストレス',s.stress,'stress'],['暑さ',c.hot,'sun'],['寒さ',c.cold,'snow']]){
   body+='<div class="vitalLine">'+icon(symbol,20)+label+'<b>'+value+'</b></div>'
  }
  body+='<p>雨よけ '+r+'%　風よけ '+v+'%　濡れ '+s.wet+'%<br>体感温度　基地 '+c.t+'℃　屋外 '+Game.climate(s,true).t+'℃</p>'
 }else if(type==='help'){
 title='遊び方'
 body=qualityButton()+(world?'<button class="layoutLink" data-a="wardrobe">'+icon('shirt')+' 性別と服の色を選ぶ</button>':'')+`<h3>好きなだけ、ここで暮らそう</h3><p>左右の矢印で環境を選び、手ぶらで出発。地図で設営地点を選びます。石材の採取場所から180m以内や高台にある大岩はロフトに使えます。左上の地名から地図を再確認できます。画面をドラッグすると基地を見回せます。ホイールでズーム、ダブルクリックで視点を戻せます。</p>
 <h3>雨の日とスキル</h3><p>雨と嵐の間は屋外の仕事を休み、右側の本から学習します。釣りと狩猟は失敗からも学べます。釣りは一度の挑戦につきミミズが1匹必要です。</p>
 <h3>バーベキュー</h3><p>焚き火か熾火があれば「料理と食事」から串焼きができます。食材を1〜3つ選び、表と裏の目盛りを緑に合わせて食べましょう。</p>
 <h3>携行食</h3><p>「料理と食事」で包んで持ち出せます。満腹度35以下で1食ずつ自動で食べます。</p>
 <h3>生活と建築</h3><p>人物、家具、地面、体調アイコンをタップして指示します。おまかせは翌朝までの予定を提案します。レイアウトでは壁を線で、床と屋根を長方形で描けます。</p>
 <h3>頭上の吹き出し</h3><p>欲しいものと今の体調が表示されます。タップで詳しく確認できます。採集の途中で膝をすりむいたら休憩するか眠りましょう。</p>
 <h3>近くの素材</h3><p>木・自然石・竹は近場から集めます。遠くへ出かけるときは「素材集め」で「地図の採集地へ行く」を選びます。</p>
 <h3>川を渡る</h3><p>近くの木や流木を集め、素材集めで木材4本から木のボートを作ります。対岸への移動時に自動で乗ります。手前の岸での水くみと釣りはボートなしでできます。</p>
 <h3>行動予約</h3><p>自動は長い移動を早送りします。速度ボタンで等速に戻せます。ドラッグで視点を回転します。基地の「行動予約」から順番に追加し、予測を見て実行できます。夜は「暮らし」の「夜に眠る」を予約すると翌朝に進めます。実行するとすぐにその行動が確定し、「中断・編集」で残りを組み直せます。読み込み後は予約が残り、自動実行は停止しています。</p><h3>野営の手引き</h3><p>嵐の前に取水を。増水時は川からの取水と釣りを中止し、水辺の低地は濡れが増えます。強風の間は火を起こせません。外出や就寝の前は自動で消火します。食事後に片付けをせず眠ると、動物が寄ってストレスが12増えます。</p>
 <details class="references"><summary>参考資料とゲーム内のルール</summary><p>数値や天候はゲーム用の簡略モデルです。現実の安全基準とは異なります。</p>
 <a href="https://www.ktr.mlit.go.jp/tonedamu/tonedamu00154.html" target="_blank" rel="noopener">国土交通省　川の増水と場所選び</a>
 <a href="https://www.rinya.maff.go.jp/kanto/sizuoka/news/yamakaji.html" target="_blank" rel="noopener">林野庁　山火事の予防</a>
 <a href="https://www.nps.gov/subjects/camping/cooking-in-camp.htm" target="_blank" rel="noopener">米国国立公園局　調理と食料の管理</a>
 <a href="https://lnt.org/why/7-principles/travel-camp-on-durable-surfaces/" target="_blank" rel="noopener">Leave No Trace　地面への影響</a></details>
 <h3>森を歩く</h3><p>自由探索ではコンパスから行き先を設定できます。行動中は視点ボタンで歩いている人の目線に切り替え、作業に入ると手元を外から眺められます。天気を押すと次の4つの時間帯の予報を確認できます。</p><h3>暮らしの楽しみ方</h3><p>滞在日数に上限はありません。カップから、朝の香草茶や夕日の乾杯などを選べます。晴れた夜には焚き火で星見を。同じ過ごし方を続けると気分転換の効果が下がります。太陽で一日の空を眺めても、時間は進みません。</p><h3>写真と招待</h3><p>シェアの矢印で外観と生活風景の絵はがきを作れます。画面を回して外観の向きを決めましょう。リンクで訪問できるのは撮影時の基地です。投稿先によっては写真を手動で添付してください。</p><h3>更地からの設営</h3><p>木の実は火を使わずに食べられます。「素材集め」で木材を集め、「基地づくり」でシェルターを建てましょう。「焚き火」で暖を取るには初回に自然石2個と薪が必要です。雨に濡れた薪は割ると燃えやすくなります。煮沸と加熱調理には薪で一時的に火を起こせます。</p><h3>自由探索と自由建築</h3><p>「自由探索」で歩きながら集め、部材を積めます。シェルター周辺の高い床板は雨よけ、竹壁は風よけになります。「自由建築」に切り替えると時間が止まり、無制限の素材で建てられます。建物と地形は同じ冒険の中でモード別に記録されます。</p><h3>行動を見る</h3><p>採集や料理の様子を眺められます。一時停止、速度変更、スキップができます。右上の目のマークで表示を切り替えます。</p><h3>朝・昼・夕方に1回ずつ行動</h3><p>木材集め、食材探し、基地づくり、休憩で時間が進みます。夜は準備を済ませて眠りましょう。食事・火力の調整・救急箱の使用では時間が進みません。</p>
 <h3>レイアウト</h3><p>平面図で設備をドラッグして配置します。寝床は屋根を隠して選べます。パーツ追加で床や壁、家具を好きなだけ組み合わせ、3D確認で見回せます。配置を保存するとゲームに反映されます。配置の変更は時間を消費しません。基地の性能は「基地づくり」で強化します。</p><h3>家具工作</h3><p>「素材集め」で木や自然石を入手し、「レイアウト」の「家具を作る」で材料を組みます。石は拾った形のまま1個ずつ使い、向きだけ変えられます。完成したら、見た目に関係なく用途を選べます。家具を選んで「編集」で形や用途を変更できます。撤去すると材料が戻ります。効果は配置を保存した後から有効です。同じ用途の効果は重複しません。</p>
 <h3>気温と体調</h3><p>雨に濡れたり強い風に当たると体感温度が下がります。14〜27℃が快適です。外で木材や食材を集める間は基地の効果がありません。濡れた服は次の行動でも体を冷やします。雨を避けると少しずつ乾き、基地で火を強めると濡れが55減り、次の行動まで暖房と調理に使えます。</p><p>満腹度が15未満、ストレスが65以上、暑さや寒さが厳しいと体力が減ります。体力が0でゲームオーバー。休憩や睡眠で回復できます。</p>
 <h3>畑と種</h3><p>芽のマークから畑を耕します。初めて耕すと神の恵みがひとつ届きます。苗や種を植え、水やりまたは雨で3段階育ててから収穫しましょう。種つきの招待で別の基地を訪ねると、画面の受け取りボタンでおすそわけをもらえます。</p><h3>釣り</h3><p>食材探しでミミズを掘ると、湿った土まで歩いて採集します。釣り1回に1匹。雨上がりは多く掘れます。釣り竿があると釣果が増え、珍しい魚がかかりやすくなります。</p><h3>水の管理</h3><p>用水・水路から川や池で水をくみ、煮沸して飲み水にします。水分が45以下になると自動で1L飲みます。水分が20未満になると体力が減ります。素材集めで竹を入手して水路を引けば、行動ごとに未処理の水がたまります。風車は無風や微風で止まります。</p><h3>献立に変化を</h3><p>各時間帯に1食。魚と肉は入手してから森では5行動、浜辺で3行動、山麓で8行動後に傷みます。直近3食と同じ料理は、重複1回につきストレスが13増えます。「目標」で献立を決めると、食材探しで不足分を確認できます。プレイ中は行動ごとに自動保存されます。</p>`
 }else if(type==='fireMenu'){
 title='焚き火の手入れ'
 const pit=Game.hearth(s),first=s.bare&&!s.pit
 body='<div class="inventory">'+Pictos.amount('wood',s.wood)+Pictos.amount('stone',s.stone)+Pictos.amount('rain',pit.damp+'%',false,'薪の湿り')+'</div>'
 body+=GrillUI.link()
 if(world&&(s.heat||s.embers)&&Layout.initial(s).some(p=>p.type==='fire'))body+='<button data-a="fireside" class="layoutLink firesideLink">'+icon('fire',24)+' 焚き火を眺める <small>時間停止</small></button>'
 body+=s.bag.includes(10)?row('松明','自由探索ではFキーでも切替','torch',0,s.torchOn?'消す':'点ける',false):row('松明','木材 0.25本分。手に持って足元を照らします。','gear',10,'作る',s.wood<.25)
 body+='<button class="layoutLink" data-a="layout">'+icon('fire',18)+' ランタン柱を配置する</button>'
 body+='<p>外出・就寝と強風時は自動で消火。次の行動まで暖房と調理ができ、濡れた衣類も乾きます。屋根や物干しがあると薪が乾きやすくなります。</p>'
 body+=row(first?'火床を作り着火':s.embers?'熾火に薪を足す':'薪をくべる',(first?'自然石 2個 ＋ ':'')+'木材 '+pit.cost+'本'+(pit.wet?' ・ 湿りで＋1本':'')+(pit.wind?' ・ 風で＋1本':'')+(s.embers?' ・ 熾火で−1本':''),'heat',0,pit.reason||'火を起こす',!!pit.reason)
 body+=row('薪を割る','乾いた芯を出し、湿りを'+(s.bag.includes(3)?45:25)+'ポイント減らす。時間帯ごとに1回。','kindle',0,s.split?'作業済み':'割る',s.split||!s.wood||!pit.damp)
 body+=row('消火する','火と熾火を消して暖房を止めます。','outFire',0,'消す',!s.heat&&!s.embers)
 }else if(type==='waterMenu'){
 title='用水・水路'
 const fuel=Game.firewood(s),off=fuel&&(Game.hazard(s).gale||!Game.equipped(s,'kitchen')&&Game.climate(s).rain>65)
 body='<div class="inventory">'+Pictos.amount('raw',s.raw+'/10L')+Pictos.amount('water',s.water+'/10L')+Pictos.amount('drop',s.hydration)+'</div>'
 body+='<p>水分45以下で自動的に飲み水を1L消費します。</p>'
 body+='<button class="layoutLink" data-a="pipeMenu">'+icon('wave')+(s.pipe?'竹の水路　毎行動＋'+Game.flow(s)+'L':'自動取水の仕組みを作る')+'　›</button>'
 for(let i of [0,1]){
  const d=Game.waterDist(s,i)
  if(!isFinite(d))continue
  if(i===0&&Game.hazard(s).river){body+=row('川　'+d+'m','増水につき川の取水と水路が停止中。池の水か備蓄を利用。','fetch',0,'増水中',true);continue}
  body+=row(['川','池'][i]+'　'+d+'m','未処理の水＋'+(d<=100?8:d<=300?7:6)+'L ・ '+(d<=100?'時間消費なし':'時間が進む'),'fetch',i,s.turn%4===3?'夜間は不可':s.fetched?'取水済み':s.raw>=10?'満水':'水をくむ',s.turn%4===3||s.fetched||s.raw>=10)
 }
 body+=row('煮沸する','一度に最大6Lを飲み水に。'+(fuel?'木材'+fuel+'本を消費':'木材不要'),'boil',0,off?'荒天で休止':'煮沸する',off||!s.raw||s.water>=10||s.wood<fuel)
 body+=row('水を飲む','飲み水1L ・ 水分＋38','drink',0,'飲む',!s.water||s.hydration===100)
 body+=row('顔を洗う','飲み水1L ・ ストレス−'+(Game.equipped(s,'wash')?13:5),'wash',0,'洗面',!s.water||s.washed||!s.stress)
 body+=row('道具を洗う','未処理の水1L ・ ストレス−4','rinse',0,'水洗い',!s.raw||s.washed||!s.stress)
 }else if(type==='pipeMenu'){
 title='竹の水路づくり'
 body='<div class="inventory">'+Pictos.supplies(s)+'</div>'
 body+='<div class="waterRoute">'+icon('wave',26)+' 水源　→　'+icon('rotate',22)+' ポンプ　→　'+icon('home',24)+' タンク</div>'
 body+='<p>水車は毎行動2L、雨や雪の日は3L。風車は風速2m/s未満で停止し、2m/s以上で1L、6m/s以上で2Lくみ上げます。未処理の水は10Lまで貯められます。</p>'
 if(s.pipe){
  let p=s.pipe
  body+=row((p.i?'池':'川')+'から'+p.distance+'m ・ '+(p.wind?'風車':'水車'),'高低差 '+p.head+'m ／ ポンプ'+p.stages+'段 ／ 現在＋'+Game.flow(s)+'L<br>撤去すると全材料が戻ります。','unpipe',0,'撤去',false)
 }else{
  body+='<p>距離60mごとに竹材1束、高低差22mごとにポンプ1段。建設で時間が進みます。</p>'
  for(const i of [0,1,2]){
   let p=Game.pipePlan(s,i===2?1:0,i!==0)
   if(!isFinite(p.distance))continue
   let need=['bamboo','wood','stone'].map((k,j)=>Pictos.amount(k,p[k],s[k]<p[k])).join('')
   const short=s.bamboo<p.bamboo||s.wood<p.wood||s.stone<p.stone
   body+=row((p.i?'池':'川')+'の'+(p.wind?'風車':'水車')+' ・ '+p.distance+'m','高低差 '+p.head+'m ／ ポンプ'+p.stages+'段<br>'+need,'pipe',i,short?'材料不足':s.turn%4===3?'夜間は不可':'建設',short||s.turn%4===3)
  }
  if(s.turn%4!==3)body+='<button class="layoutLink" data-a="materialsMenu">素材を集めに行く　›</button>'
 }
 body+='<button class="link" data-a="waterMenu">用水に戻る</button>'
 }else if(type==='materialsMenu'){
 title='素材集め'
 const nearest=Game.materials(s,'wood'),axe=s.bag.includes(3)?3:0
 const extra=axe+(nearest.wood?1:Game.near(s,0)),rock=nearest.stone?1:Game.near(s,1)
 const loc=[['林の奥','河原','沢沿いの小道'],['ヤシの林','岩場','漂流物の浜'],['針葉樹林','岩の斜面','山道']][s.map]
 const grove=['川沿いの竹林','島の竹林','ふもとの竹林'][s.map]
 const place=(op,name,i=0)=>name+'　'+Game.distanceLabel(s,op,i)
 body=roadLink()+'<div class="inventory">'+Pictos.supplies(s)+'</div><details class="natural"><summary>木材の単位</summary><p>1本は約30L。直径約20cm、長さ1mの丸太に相当します。板や柱は加工ロスを15％としたゲーム内の見積もりです。</p></details><details class="natural"><summary>手持ちの自然石を確認</summary>'+s.stones.map(id=>'<p>'+Stones.summary(id)+'</p>').join('')+'</details><p>屋外の体感 '+Game.climate(s,true).t+'℃ ・ 採集で時間が進みます。</p>'
 body+=row(place('wood',nearest.wood?'近くの木':loc[0]),Pictos.amount('wood','+'+(5+extra)),'wood',0,'木を集める',false)
 body+=row(place('stone',nearest.stone?'近くの自然石':loc[1]),Pictos.amount('stone','+'+(5+rock)),'stone',0,'石を拾う',false)
 body+=row(place('mixed','木と石'),Pictos.amount('wood','+'+(3+extra))+Pictos.amount('stone','+'+(3+rock)),'mixed',0,'両方集める',false)
 body+=row(place('bamboo',nearest.bamboo?'近くの竹':grove),Pictos.amount('bamboo','+'+(6+(nearest.bamboo?1:Game.near(s,0))+axe)),'bamboo',0,'竹を切る',false)
 if(Object.keys(nearest).length)body+='<details class="natural"><summary>地図の採集地へ行く</summary>'+
  row(place('wood',loc[0],1),Pictos.amount('wood','+'+(5+axe+Game.near(s,0))),'wood',1,'林へ行く',false)+
  row(place('stone',loc[1],1),Pictos.amount('stone','+'+(5+Game.near(s,1))),'stone',1,'岩場へ行く',false)+
  row(place('bamboo',grove,1),Pictos.amount('bamboo','+'+(6+axe+Game.near(s,0))),'bamboo',1,'竹林へ行く',false)+'</details>'
 if(s.map!==1)body+=row('岸の流木',Pictos.amount('wood','+4')+'　船不要','drift',0,'拾う',false)
 body+='<h3>現地で道具を作る</h3>'+Game.gear.map(([id,wood,rocks,label,detail])=>row(label,Pictos.amount('wood',wood,s.wood<wood)+(rocks?Pictos.amount('stone',rocks,s.stone<rocks):'')+'<small>'+detail+'</small>','gear',id,s.bag.includes(id)?'製作済み':'作る',s.bag.includes(id)||s.wood<wood||s.stone<rocks)).join('')
 if(world)body+='<button class="layoutLink" data-a="craft">'+icon('hammer')+' 家具を作る　›</button>'
 }else if(type==='buildMenu'){
 title='基地づくり'
 body=roadLink()+(world?'<button class="layoutLink" data-a="layout">'+icon('plan')+' レイアウトを編集　›</button><button class="layoutLink" data-a="craft">'+icon('hammer')+' 家具を作る　›</button>':'')+'<p>'+Pictos.amount('wood',s.wood)+'　建築で時間が進みます。</p>'+Game.builds.map(([name,,d],i)=>{
 let n=Game.cost(s,i),done=s.built.includes(i)
 const need=s.bare&&i!==0&&!s.built.includes(0)
 return row(s.bare&&i===0?'シェルターを建てる':name,d,'build',i,done?'完成済み':need?'屋根が必要':Pictos.amount('wood',n,s.wood<n),done||need||s.wood<n)
 }).join('')
 if(s.bare&&s.site?.loft)body+=row('大岩のはしご','探索中に歩いてロフトへ上がれる。','ladder',0,s.ladder?'設置済み':Pictos.amount('wood',2,s.wood<2),s.ladder||s.wood<2)
 }else if(type==='getMenu'){
 title='食材を探す'
 let out=Game.climate(s,true),goal=s.goal
 body=Tablet.button(s)+inventory()+seasonsLink()+fishLink()+'<p>魚と肉は入手後、'+([5,3,8][s.map]+(Game.equipped(s,'shelf')?2:0))+'行動で傷みます。</p><p>外の体感 '+out.t+'℃　／　採集で時間が進みます。</p>'
 if(goal!==null)body+='<div class="plan">目標　'+Game.recipes[goal][0]+'　'+requirements(goal)+'</div>'
 body+=Game.sources(s).map((src,i)=>{
 if(i===2&&Game.hazard(s).river)return row('川釣り','増水のため、水辺での釣りは中止。','get',2,'増水中',true)
 let mark=goal!==null&&Game.dish(s,goal).missing.some(k=>k in src)
 return row((mark?'★ ':'')+Game.maps[area][4][i]+(s.site?'　'+s.site.dist[i+2]+'m':''),(i>=2?'Lv.'+Skills.level(s,i)+' ・ 成功 '+Skills.chance(s,i)+'%　':'')+(i===2?Pictos.amount('worm','−1',!s.worms)+' → ':'')+Object.keys(src).map(k=>Pictos.amount(Pictos.foods[k],'+'+src[k])).join(''),'get',i,i===2&&!s.worms?'エサ不足':['採集','採集','釣り','狩り'][i],s.turn%4===3||i===2&&!s.worms)
 }).join('')
 const soil=Game.baitSpot(s)
 if(soil)body+=row('ミミズを掘る　'+soil.distance+'m','湿った土　'+Pictos.amount('worm','+'+Game.baitYield(s)),'worms',0,'掘る',s.turn%4===3)
 if(Game.inSeason(s).length)body+='<h3>山の恵み</h3>'+Game.inSeason(s).map(id=>{
  const p=Game.patch(s,id),mark=goal!==null&&Game.dish(s,goal).missing.includes(String(id))
  return row((mark?'★ ':'')+Game.foods[id]+'　'+p.distance+'m',p.habitat+'　'+Pictos.amount(Pictos.foods[id],'+'+Game.yieldAt(s,id)),'forage',id,'採る',s.turn%4===3)
 }).join('')
 body+=roadLink()+'<button data-a="cookMenu" class="link">料理から目標を選ぶ →</button>'
 }else if(type==='rationMenu'){
 title='携行食　'+Game.portions(s)+'食'
 body=inventory()+'<p>満腹度が'+Game.rationThreshold+'以下になると自動で1食。食べ飽きにくいものから選びます。</p>'
 body+=Game.rations.map(([name,req,gain],i)=>{
  if(!Game.recipeVisible(s,req))return ''
  const d=Game.ration(s,i)
  return row(name+'　×'+Game.portions(s,i),requirements(i,Game.rations)+(d.fuel?Pictos.amount('wood',d.fuel):'')+Pictos.amount('food','+'+gain),'pack',i,d.err||'包む',!!d.err)
 }).join('')+'<button data-a="cookMenu" class="link">料理に戻る</button>'
 }else if(type==='cookMenu'){
 title='料理と食事'
 body=GrillUI.link()+(s.scraps?row('食後の片付け','においで動物が寄らないよう、寝る前に片付けます。','tidy',0,'片付ける',false):'')+inventory()+'<p>直近3食　'+(s.meals.slice(-3).map(Game.mealName).join(' → ')||'まだ食事をしていません')+'</p>'
 body+='<p>'+Pictos.amount('wood',s.wood)+'　'+(s.ate?'次の時間帯に食事できます。':'食事では時間が進みません。')+'</p>'
 body+='<button data-a="rationMenu" class="layoutLink">'+icon('bag',19)+' 携行食を作る　'+Game.portions(s)+'食　›</button>'
 body+=seasonsLink()
 body+=Game.recipes.map((_,i)=>i).filter(i=>Game.recipeVisible(s,Game.recipes[i][1])).sort((a,b)=>Number(!!Game.dish(s,a).err)-Number(!!Game.dish(s,b).err)||Number(b>=13)-Number(a>=13)).map(i=>{
 const [name,req,gain]=Game.recipes[i]
 let d=Game.dish(s,i),goal=i===s.goal
 let loc=d.missing.map(k=>k>=19?'畑':k>=7?Field.habitatNames[k]:Game.maps[area][4][Game.sources(s).findIndex(a=>k in a)]||'在庫なし')
 return `<article class="dish"><div><b>${name}</b><p>${requirements(i)}${d.fuel?Pictos.amount('wood',d.fuel,s.wood<d.fuel):''}${d.liquid?Pictos.amount('water','1L',!s.water):''}</p><p>${Pictos.amount('food','+'+d.gain)}<span class="${d.stress>0?'missing':''}">${Pictos.amount('stress',Game.sign(d.stress))}${d.stress>0?'飽き':''}</span></p>${loc.length?'<small>入手先　'+[...new Set(loc)].join('・')+'</small>':''}</div><aside><button data-a="goal" data-i="${i}" class="link" title="${goal?'目標解除':'料理の目標'}" aria-label="${name} ${goal?'目標解除':'目標'}" aria-pressed="${goal}">${icon(goal?'check':'target',19)}</button><button data-a="cook" data-i="${i}" ${d.err?'disabled':''}>${d.err||'食べる'}</button></aside></article>`
 }).join('')
 }else if(type==='journal'){
 title='行動記録'
 body=Tablet.button(s)+(world?'<button class="layoutLink" data-a="wardrobe">'+icon('shirt')+' 性別と服の色を選ぶ</button>':'')+'<button data-a="momentMenu" class="layoutLink">'+icon('cup')+' ひととき</button><button data-a="shareCamp" class="layoutLink">'+icon('share')+' 基地をシェア</button><button data-a="visits" class="layoutLink">'+icon('friends')+' 基地を訪問・招待</button>'+'<button class="layoutLink" data-a="collection">'+icon('bag',19)+' 発見図鑑　'+Layout.recovered.filter(k=>s.collection?.[k]).length+' / '+Layout.recovered.length+'</button>'+fishLink()+inventory()+'<p>携行食　'+Game.portions(s)+'食</p><p>埋め戻していない穴　'+Object.keys(s.dug||{}).length+'か所</p>'+(s.layout||[]).filter(p=>p.type==='custom').map(p=>'<p><b>'+Craft.safe(p.title)+'（'+Game.roles[p.role][0]+'）</b>　'+Game.roles[p.role][1]+'</p>').join('')+s.bag.map(i=>'<p><b>'+(Game.gear.find(g=>g[0]===i)?.[3]||Game.items[i][0])+'</b>　'+(Game.gear.find(g=>g[0]===i)?.[4]||Game.items[i][1])+'</p>').join('')+'<hr>'+s.log.map(l=>'<p>'+l+'</p>').join('')
 }else if(type==='end'){
 title='体力が尽きてしまった…'
 body='<p>'+Game.maps[area][0]+'での挑戦　'+(Math.ceil(s.turn/4)+'日目に終了')+'</p><p>完成した設備 '+s.built.length+' 点 ・ 食べた料理 '+new Set(s.meals).size+' 種類</p><p>体力 '+s.hp+' ／ 満腹度 '+s.full+' ／ ストレス '+s.stress+'</p><p>'+s.log[0]+'</p><button class="go" data-a="home">出発準備に戻る</button>'
 if(world)body+='<button class="layoutLink" data-a="afterGame">自由建築で遊ぶ</button>'
 }else if(type==='confirm'){
 title='新しく出発しますか？'
 body='<p>自由建築を含め、前の冒険の記録は上書きされます。</p><button class="go" data-a="new">新しく出発する</button>'
 }
 m.innerHTML='<header><b>'+title+'</b>'+(type==='end'?'':btn('close','閉じる','x'))+'</header>'+body
 if(type==='help'){
  let section
  for(const el of Array.from(m.children)){
   if(el.tagName==='H3'){
    section=document.createElement('details');section.className='helpTopic'
    const label=document.createElement('summary');label.textContent=el.textContent;section.append(label);el.replaceWith(section)
   }else if(section)section.append(el)
  }
 }
 if(!m.open)m.showModal()
 m.scrollTop=keep
}
function row(name,d,op,i,label,off){
 if(Skills.blocked(s,op,i)){label='雨天休止';off=true;d+=' ・ 雨天休止'}
 else if(Game.needsBoat(s,op,i)){label='要ボート';off=true;d+=' ・ 素材集めで製作'}
 const mark=Pictos.action(op,i),pic=()=>Pictos.art(mark,24)
 const text=String(label).replace(/<[^>]+>/g,'').trim()
 const compact=!off&&!String(label).includes('<')
 return `<article class="actionRow"><div><b>${name}</b><p>${d}</p></div><button data-a="${op}" data-i="${i}" aria-label="${name}　${text}" title="${name}　${text}" ${off?'disabled':''}>${compact?pic():label}</button></article>`
}
function closeMenu(){popup='';$('#modal').close()}
$('#modal').oncancel=e=>{if(s?.end)e.preventDefault();else popup=''}
$('#modal').onclick=e=>{if(e.target===$('#modal')&&!s?.end){let r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeMenu()}}
function perform(a,i,queued=false,target,local=false){
 if(!s)return false
 const next=structuredClone(s)
 if(!Game.act(next,a,i,local)){
  if(Skills.blocked(s,a,i))notice('雨の間は基地で過ごそう')
  return false
 }
 if(queued)next.queue.shift()
 if(a==='farm'&&(i==='heirloom'||i.startsWith('gift:'))&&!Farm.issued(next.seedOffer)){notice('贈り物を保存できませんでした');return false}
 const blessing=!s.blessing&&next.blessing,incident=next.turn>s.turn&&next.incident
 closeMenu();s=next;save()
 if(blessing)notice('神の恵み　'+Farm.names[blessing]+' ＋1')
 if(local&&!target?.tree||!watchAction(a,i,next,queued,target)){
  hud()
  if(incident)notice(Game.incidentNames[incident])
 }
 if(next.lastFind)notice('発見！ '+Salvage.names[next.lastFind]+'　レイアウトで配置できます')
 return true
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-a]')
 if(!b||b.disabled||Planner.running||document.body.classList.contains('watching'))return
 const a=b.dataset.a,i=Number(b.dataset.i)
 switch(a){
 case 'momentMenu':closeMenu();Memories.open();break
 case 'shareCamp':closeMenu();CampShare.open();break
 case 'sunView':world?.dayView();break
 case 'wardrobe':closeMenu();Wardrobe.open();break
 case 'tablet':closeMenu();Tablet.open();break
 case 'barbecue':closeMenu();GrillUI.open();break
 case 'fireside':closeMenu();world?.fireside();break
 case 'farmMenu':closeMenu();FarmUI.open();break
 case 'roads':closeMenu();Roads.open();break
 case 'seasonGuide':show(a);break
 case 'fishBook':closeMenu();FishBook.open();break
 case 'collection':closeMenu();collectionView();break
 case 'visits':Visits.open();break
 case 'quality':
  world.quality(!world.ultra);tools()
  if(popup==='help')b.outerHTML=qualityButton()
  notice(world.ultra?'画質　Ultra':'画質　標準');break
 case 'planner':Planner.open();break
 case 'watchToggle':watchOn=!watchOn;try{localStorage.setItem('showJourneys',JSON.stringify(watchOn))}catch{};tools();notice('行動アニメを'+(watchOn?'オン':'オフ')+'にしました');break
 case 'afterGame':closeMenu();world?.explore();break
 case 'explore':if(Skills.raining(s))Tablet.open();else world?.explore();break
 case 'craft':startEditor(true);break
 case 'vitals':case 'fireMenu':case 'waterMenu':case 'pipeMenu':case 'materialsMenu':show(a);break
 case 'map':surveyMap(area,null,view,s.site);break
 case 'layout':startEditor();break
 case 'sound':muted=!muted;audio();Echoes.mute();tools();break
 case 'reset':world?.reset();break
 case 'home':closeMenu();s=null;menu();world?.reset();break
 case 'close':closeMenu();break
 case 'prev':case 'next':case 'place':area=a==='place'?i:(area+(a==='next'?1:2))%3;place();world?.reset();break
 case 'go':if(saved)show('confirm');else begin(false);break
 case 'new':case 'resume':closeMenu();begin(a==='resume');break
 case 'goal':s.goal=s.goal===i?null:i;save();hud();if(s.goal!==null)show('getMenu');else show('cookMenu');break
 case 'rationMenu':case 'journal':case 'help':case 'buildMenu':case 'cookMenu':case 'getMenu':show(a);break
 default:perform(a,i)
 }
})
function visitBase(base){
 if(!world)return notice('3D見学にはWebGLが必要です。')
 if(Planner.running||document.body.matches('.watching,.roaming,.editing,.visiting,.fireside'))return
 closeMenu();Life.close()
 const previous=document.body.className
 if(s?.bag.includes(10)){base.bag.push(10);base.torchOn=s.torchOn}
 document.body.className='play visiting'
 world.visit(base,()=>{
  Visits.clearHash()
  document.body.className=previous
  if(s){hud();tools()}else menu()
  world.reset()
 })
}
const immersive=document.createElement('button')
immersive.id='immersive';immersive.className='glass';immersive.title='景色を眺める（H）'
immersive.innerHTML=icon('viewfinder',19)+'<span>景色を見る</span>'
document.body.append(immersive)
const social=document.createElement('div')
social.id='social'
social.innerHTML='<button class="glass" id="call" title="やまびこ" aria-label="やまびこ">'+icon('shout',19)+'</button><button class="glass" data-a="visits" title="基地を訪問・招待" aria-label="基地を訪問・招待">'+icon('friends',19)+'</button>'
social.insertAdjacentHTML('beforeend','<button class="glass" data-a="sunView" aria-label="一日の空を眺める" title="日の出・日没を眺める（再度押すと戻る）">'+icon('sun',19)+'</button>')
social.insertAdjacentHTML('beforeend','<button class="glass" data-a="momentMenu" aria-label="ひととき" title="ひととき">'+icon('cup',19)+'</button><button class="glass" data-a="shareCamp" aria-label="基地をシェア" title="基地をシェア">'+icon('share',19)+'</button>')
document.body.append(social)
const solarTime=document.createElement('div')
solarTime.id='solarTime';document.body.append(solarTime)
function locateSocial(){
 const r=immersive.getBoundingClientRect()
 if(!r.width)return
 social.style.left=r.right+7+'px'
 social.style.top=r.top+(r.height-social.offsetHeight)/2+'px'
}
new ResizeObserver(locateSocial).observe(immersive)
window.addEventListener('resize',locateSocial)
new MutationObserver(locateSocial).observe(document.body,{attributes:true,attributeFilter:['class']})
Echoes.init($('#call'))
function lookAround(){
 if(document.body.classList.contains('fireside')||!s&&!document.body.classList.contains('visiting')||Planner.running||document.querySelector('dialog[open],#field,#craft,.editing,#watchBar,#walkGuide:not([hidden])'))return
 const quiet=document.body.classList.toggle('quiet')
 immersive.querySelector('span').textContent=quiet?'操作を戻す':'景色を見る'
 immersive.title=quiet?'操作を戻す（H）':'景色を眺める（H）'
 immersive.setAttribute('aria-pressed',quiet)
}
immersive.onclick=lookAround
document.addEventListener('keydown',e=>{
 if(!e.repeat&&!e.ctrlKey&&!e.metaKey&&(e.code==='KeyH'||e.key==='Escape'&&document.body.classList.contains('quiet'))){e.preventDefault();lookAround()}
})
try{world=World($('#scene'))}catch(err){console.error(err);notice('3Dが利用できないため、背景イラストで起動します。')}
menu();Visits.init()
