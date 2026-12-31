// One session per instrument. Only completing the session uses the device.
const CampMusic=(()=>{
 const keys='AWSEDFTGYHUJK',scale=[0,2,4,5,7,9,11,12]
 const names=['ド','ド♯','レ','レ♯','ミ','ファ','ファ♯','ソ','ソ♯','ラ','ラ♯','シ','高いド']
 const drums=['キック','スネア','ハイハット','タム','フロア','シンバル']
 const players=['radio','boombox','turntable']
 const instruments=['RFpiano','RFmarimba','RFcello','RFdrums','RFharp','RFchimes','synthesizer','guitarAmp']
 const has=k=>instruments.includes(k)||players.includes(k)
 // Original eight-bar loops. Negative values leave space for the bass.
 const songs=[
  ['木漏れ日の散歩',98,'RFmarimba',[0,4,7,9,7,-1,4,2,0,2,4,7,5,-1,4,2,4,7,9,12,11,9,7,4,5,4,2,-1,0,-1,-1,-1],[0,5,9,7]],
  ['山小屋の夜',74,'RFpiano',[9,-1,12,11,9,7,4,-1,5,9,12,-1,9,7,5,-1,4,-1,7,9,11,-1,7,4,2,4,5,2,4,-1,-1,-1],[9,5,0,7]],
  ['川辺のダンス',124,'synthesizer',[0,0,7,-1,9,7,4,-1,5,5,9,12,-1,9,7,-1,4,7,11,7,4,2,0,-1,2,5,9,7,-1,2,4,7],[0,5,4,7]]
 ]
 // Relative pitch, overtone amplitudes, attack and decay in seconds.
 const voices={
  RFpiano:[1,[1,.42,.19,.12],.006,1.5], RFmarimba:[1,[1,0,0,.38],.004,.58],
  RFcello:[.25,[1,.66,.47,.35,.19,.1],.13,1.7], RFharp:[1,[1,.36,.12,.21],.013,1.88],
  RFchimes:[2,[1,.33,.12],.011,2.45], synthesizer:[.5,[1,.56,.33],.031,.78],
  guitarAmp:[.5,[1,.77,.31,.33,.17,.11],.008,1.24]
 }
 function soundEngine(refresh){
  let bus,noise
  function stop(){
   if(!bus)return
   const old=bus
   bus=null
   // A suspended context freezes its clock. Disconnect immediately so a held
   // note cannot ring out when the game's shared audio context resumes.
   if(muted||document.hidden){old.disconnect();return}
   old.gain.setTargetAtTime(0,old.context.currentTime,.008)
   setTimeout(()=>old.disconnect(),70)
  }
  function note(type,n,level=1){
   if(muted||document.hidden||!forestContext||CampBGM.blocked())return
   const ctx=forestContext,t=ctx.currentTime+.006
   if(ctx.state==='suspended')ctx.resume().catch(()=>{})
   if(!bus){
    bus=ctx.createGain();bus.gain.value=.085;bus.connect(CampBGM.output(ctx))
   }
   function envelope(source,volume,attack,length){
    const env=ctx.createGain()
    env.gain.setValueAtTime(0,t)
    env.gain.linearRampToValueAtTime(level*volume,t+attack)
    env.gain.exponentialRampToValueAtTime(.0001,t+length)
    source.connect(env).connect(bus)
   }
   if(type==='RFdrums'){
    const duration=[.38,.2,.085,.44,.52,1.1][n]
    if(![0,3,4].includes(n)){
     if(!noise){
      noise=ctx.createBuffer(1,ctx.sampleRate*1.2,ctx.sampleRate)
      const data=noise.getChannelData(0)
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
     }
     const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter()
     src.buffer=noise;filter.type='highpass';filter.frequency.value=n===1?1350:6800
     src.connect(filter);envelope(filter,1.4,.002,duration)
     src.start(t);src.stop(t+duration)
    }
    if(n===2||n===5)return
    const kick=ctx.createOscillator(),pitch=[52,172,0,131,89][n]
    kick.frequency.setValueAtTime(pitch*2.9,t)
    kick.frequency.exponentialRampToValueAtTime(pitch,t+.07)
    envelope(kick,1.35,.003,duration);kick.start(t);kick.stop(t+duration)
    return
   }
   const [octave,spectrum,attack,length]=voices[type]
   spectrum.forEach((amp,i)=>{
    if(!amp)return
    const tone=ctx.createOscillator(),duration=length/(1+i*.24)
    const ratio=type==='RFchimes'?[1,2.71,4.17][i]:i+1
    tone.frequency.value=261.626*2**(n/12)*octave*ratio
    if(type==='synthesizer')tone.type='triangle'
    if(type==='RFcello')for(let j=0;j<28;j++)tone.detune.linearRampToValueAtTime(7*Math.sin(j*1.55),t+j*.047)
    envelope(tone,amp,attack,duration);tone.start(t);tone.stop(t+duration)
   })
  }
  function changed(){
   if(muted||document.hidden)stop()
   refresh?.()
  }
  window.addEventListener('campsoundchange',changed)
  document.addEventListener('visibilitychange',changed)
  function dispose(){
   window.removeEventListener('campsoundchange',changed)
   document.removeEventListener('visibilitychange',changed)
   stop()
  }
  return {note,stop,dispose}
 }
 function open(index){
  if(!s||s.end||document.getElementById('campMusic'))return
  const state=s,k=Layout.initial(state)[index]?.type
  if(!has(k))return
  const error=Appliances.reason(s,k)
  if(error){notice(error);return}
  const player=players.includes(k),kit=k==='RFdrums',piano=k==='RFpiano'||k==='synthesizer'
  const notes=kit?drums.map((_,i)=>i):piano?[...keys].map((_,i)=>i):scale
  const binding=piano?keys:'ASDFGHJK'
  const dlg=document.createElement('dialog'),sound=soundEngine(display)
  dlg.id='campMusic';dlg.dataset.type=k;dlg.setAttribute('aria-labelledby','instrumentName')
  const button=(action,title)=>'<button data-music="'+action+'">'+title+'</button>'
  const pads=notes.map((n,i)=>{
   const sharp=piano&&!scale.includes(n),name=kit?drums[i]:names[n]
   const zone=scale.filter(x=>x<n).length
   return '<button data-note="'+n+'" class="'+(sharp?'accidental':'natural')+'" style="--slot:'+zone+';--i:'+i+'" aria-label="'+name+' '+binding[i]+'"><b>'+name+'</b><kbd>'+binding[i]+'</kbd></button>'
  }).join('')
  const deck='<div class="musicDeck"><div class="musicDisc"></div><div><small id="trackNumber"></small><h3 id="trackName"></h3><progress max="32" value="0"></progress></div></div>'
  const mode=piano?'keyboard':kit?'pads':k==='RFmarimba'?'bars':k==='RFchimes'?'bells':'strings'
  dlg.innerHTML='<header><img alt="" src="'+world.thumbnail(k)+'"><b id="instrumentName">'+Salvage.names[k]+'</b>'+
   button('sound','')+'<button class="circle" aria-label="閉じる" data-music="close">'+icon('x',18)+'</button></header>'+
   '<section><div class="musicStatus"><span></span><output></output></div>'+
   (player?deck:'<div class="musicKeys '+mode+'">'+pads+'</div>')+
   '<div class="musicControls">'+(player?
    button('previous','前の曲')+button('play','再生')+button('next','次の曲'):
    button('record','録音')+button('replay','録音を聴く')+button('clear','消去'))+
   '</div></section><footer><small>閉じるだけなら消費なし</small>'+button('finish',player?'聴き終える':'演奏を終える')+'</footer>'
  document.body.append(dlg)
  const q=sel=>dlg.querySelector(sel),control=id=>q('[data-music="'+id+'"]')
  const output=q('output'),finish=control('finish')
  const recording=[],touches=new Map()
  let track=players.indexOf(k),timer,playing=false,recordingNow=false,done=false
  finish.disabled=true
  function display(){
   dlg.classList.toggle('playing',playing)
   control('sound').innerHTML=icon(muted?'mute':'sound',18)+(muted?'音オフ':'音オン')
   control('sound').setAttribute('aria-label',muted?'ゲーム音をオンにする':'ゲーム音をオフにする')
   control('sound').setAttribute('aria-pressed',!muted)
   q('.musicStatus span').textContent=player?(playing?'再生中':'選曲'):(recordingNow?'録音中':playing?'録音を再生中':'タップかキーボードで演奏')
   if(player){
    dlg.dataset.track=track
    q('#trackNumber').textContent=(k==='radio'?['FM 78.2','FM 84.6','FM 91.3'][track]:'曲目 0'+(track+1))+' ・ '+songs[track][1]+' BPM'
    q('#trackName').textContent=songs[track][0]
    control('play').textContent=playing?'停止':'再生'
   }else{
    control('record').textContent=recordingNow?'録音停止':'録音'
    control('record').setAttribute('aria-pressed',recordingNow)
    control('replay').textContent=playing?'停止':'録音を聴く'
    control('replay').disabled=!recording.length
    control('clear').disabled=!recording.length
   }
  }
  function stop(){
   clearTimeout(timer);sound.stop();playing=recordingNow=false
   display()
  }
  function hit(n,live=true){
   if(playing&&live)stop()
   if(live)CampBGM.action(false)
   const pad=q('[data-note="'+n+'"]')
   pad.classList.add('struck')
   clearTimeout(pad.reset)
   pad.reset=setTimeout(()=>pad.classList.remove('struck'),200)
   sound.note(k,n)
   if(recordingNow){
    recording.push({n,time:performance.now()})
    if(recording.length===64)recordingNow=false
    display()
   }
   output.textContent=(kit?drums[n]:names[n])+(recording.length?' ・ '+recording.length+'音':'')
   finish.disabled=false
  }
  function play(){
   CampBGM.action(false)
   let i=0
   playing=true;recordingNow=false;display()
   function tick(){
    if(!playing||!dlg.open)return
    if(player){
     const [,bpm,voice,melody,bass]=songs[track]
     const n=melody[i]
     if(n>=0)sound.note(voice,n,.8)
     if(i%4===0)sound.note('RFcello',bass[Math.floor(i/8)],.68)
     if(i%2===0)sound.note('RFdrums',i%4===0?0:2,.46)
     q('progress').value=i+1;output.textContent=(i+1)+' / '+melody.length
     finish.disabled=false
     i=(i+1)%melody.length
     timer=setTimeout(tick,30000/bpm)
    }else{
     hit(recording[i].n,false);i++
     if(i<recording.length)timer=setTimeout(tick,Math.min(4000,recording[i].time-recording[i-1].time))
     else{playing=false;display()}
    }
   }
   tick()
  }
  dlg.onpointerdown=e=>{
   const pad=e.target.closest('[data-note]')
   if(!pad||e.button!==0)return
   touches.set(e.pointerId,pad);pad.setPointerCapture(e.pointerId)
   hit(+pad.dataset.note)
  }
  dlg.onpointermove=e=>{
   if(!touches.has(e.pointerId))return
   const pad=document.elementFromPoint(e.clientX,e.clientY)?.closest('#campMusic [data-note]')
   if(!pad||touches.get(e.pointerId)===pad)return
   touches.set(e.pointerId,pad);hit(+pad.dataset.note)
  }
  dlg.onpointerup=dlg.onpointercancel=dlg.onlostpointercapture=e=>touches.delete(e.pointerId)
  dlg.onkeydown=e=>{
   e.stopPropagation()
   if(e.metaKey||e.ctrlKey||e.altKey||e.repeat)return
   const i=binding.indexOf(e.key.toUpperCase())
   if(!player&&notes[i]!=null){e.preventDefault();hit(notes[i])}
  }
  dlg.onclick=e=>{
   const b=e.target.closest('button')
   if(!b||done||b.disabled)return
   if(b.dataset.note!=null){if(!e.detail)hit(+b.dataset.note);return}
   switch(b.dataset.music){
    case 'sound':setCampMuted(!muted);break
    case 'record':
     if(recordingNow){recordingNow=false;display();break}
     stop();recording.length=0;output.textContent='0音';recordingNow=true;display();break
    case 'clear':
     recording.length=0;output.textContent='';stop();break
    case 'replay':case 'play':
     if(playing)stop();else play()
     break
    case 'next':case 'previous':{
     const resume=playing
     stop();track=(track+(b.dataset.music==='next'?1:2))%songs.length
     q('progress').value=0;output.textContent=''
     if(resume)play();else display()
     break
    }
    case 'close':dlg.close();break
    case 'finish':
     done=true;dlg.close()
     if(s===state&&!s.end&&Layout.initial(s)[index]?.type===k&&!Appliances.reason(s,k))perform('device',k,false,index)
     break
   }
  }
  const hide=()=>{if(document.hidden)stop()}
  document.addEventListener('visibilitychange',hide)
  dlg.onclose=()=>{
   document.removeEventListener('visibilitychange',hide)
   clearTimeout(timer);sound.dispose();dlg.remove()
  }
  display();dlg.showModal()
 }
 function session(type){
  const instrument=players.includes(type)?['RFpiano','synthesizer','RFcello'][players.indexOf(type)]:type
  const melody=type==='RFdrums'?[0,2,1,2,0,4,1,5]:[0,4,7,12,9,7,4,2,0,2,5,9,7,4,2,0]
  const synth=soundEngine()
  let beat=-1
  return {play(t){
   const next=Math.floor(t*6/Math.PI)
   if(next!==beat&&!Tempo.paused){beat=next;synth.note(instrument,melody[next%melody.length],.67)}
  },stop:synth.dispose}
 }
 return {has,open,session}
})()
