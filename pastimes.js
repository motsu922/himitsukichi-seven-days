// Only the finish button commits the device action. Scores, attempts and
// the animation clock all belong to the current dialog.
const Pastimes=(()=>{
 const rules={
  RFshogi:['一手詰め','持ち駒は金が一枚。金を打って王を詰ませよう。'],
  RFchess:['メイト・イン・ワン','白のクイーンを動かして、黒のキングを一手で詰ませよう。'],
  RFdart:['スリー・ダーツ','照準を見て3本投げよう。外の細い輪は2倍、内側は3倍。'],
  RFfoosball:['シュート練習','赤い守備を抜けて5本勝負。動く青い選手から真っすぐ蹴ります。'],
  pinball:['星降る谷','3球で光るバンパーを狙おう。球が下に来たら左右の羽根で打ち返そう。'],
  gameConsole:['森の収穫祭','木の実と石が合わせて10個落ちてきます。かごを左右に動かし、木の実だけを取ろう。']
 }
 const has=k=>Object.hasOwn(rules,k)
 function open(index){
  const k=Layout.initial(s)[index]?.type
  if(!has(k)||document.querySelector('#pastimes[open]'))return
  const reason=Appliances.reason(s,k)
  if(reason){notice(reason);return}
  const d=document.createElement('dialog'),[title,rule]=rules[k]
  d.id='pastimes';d.setAttribute('aria-labelledby','ptTitle')
  d.innerHTML='<header><b id="ptTitle">'+title+'</b><button id="ptClose" class="circle" aria-label="消費せずに閉じる">'+icon('x',18)+'</button></header>'+
   '<p>'+rule+'</p><div id="ptStage"></div><output id="ptScore" aria-live="polite"></output>'+
   '<div id="ptControls"></div><div class="ptFooter"><button id="ptRetry">やり直す</button><button id="ptFinish" disabled>遊びを終える'+(k==='pinball'?'　−18 Wh':k==='gameConsole'?'　−16 Wh':'')+'</button></div>'
  const get=id=>d.querySelector('#pt'+id),stage=get('Stage'),controls=get('Controls'),score=get('Score'),finish=get('Finish')
  let raf,complete=false,spent=false
  function done(text){
   complete=true;score.textContent=text;finish.disabled=false;controls.replaceChildren()
   d.classList.add('ptDone')
  }
  function reset(){
   cancelAnimationFrame(raf);complete=false;finish.disabled=true
   d.classList.remove('ptDone')
   stage.replaceChildren();controls.replaceChildren()
   d.onkeydown=e=>e.stopPropagation()
   if(k==='RFshogi'||k==='RFchess')board()
   else arcade()
  }
  get('Close').onclick=()=>d.close()
  get('Retry').onclick=reset
  finish.onclick=()=>{
   if(spent||!complete||!d.open)return
   const err=Appliances.reason(s,k)
   if(err||Layout.initial(s)[index]?.type!==k){d.close();notice(err||'家具の配置が変わりました');return}
   spent=true;d.close();perform('device',k,false,index)
  }
  d.onclose=()=>{cancelAnimationFrame(raf);d.remove()}
  document.body.append(d);reset();d.showModal()

  function board(){
   const shogi=k==='RFshogi',size=shogi?9:8
   const pieces=shogi?{4:'王',22:'歩',76:'玉'}:{0:'♚',18:'♔',25:'♕'}
   const board=document.createElement('div')
   board.className=shogi?'ptShogi':'ptChess';stage.append(board)
   score.textContent=shogi?'金を打つ場所を選んでください':'白い点はクイーンの移動先です'
   for(let i=0;i<size*size;i++){
    const cell=document.createElement('button'),x=i%size,y=Math.floor(i/size)
    const square=shogi?(9-x)+'一二三四五六七八九'[y]:String.fromCharCode(97+x)+(8-y)
    cell.dataset.cell=i;cell.setAttribute('aria-label',square+' '+(pieces[i]||'空き'))
    if((x+y)%2)cell.classList.add('ptDark')
    if(pieces[i]){
     cell.innerHTML='<span>'+pieces[i]+'</span>'
     if(i===(shogi?4:0))cell.classList.add('ptEnemy')
     if(!shogi&&i===25)cell.classList.add('ptSource')
    }else{
     // From b5 the white king at c6 blocks the north-east diagonal.
     const legal=shogi||x===1||y===3||Math.abs(x-1)===Math.abs(y-3)&&!(x>1&&y<3)
     if(legal)cell.classList.add('ptMove')
     cell.onclick=()=>{
      if(complete)return
      if(!legal){score.textContent='クイーンは縦・横・斜めに進みます。駒は飛び越せません';return}
      if(i!==(shogi?13:9)){
       score.textContent=shogi?'歩が守るマスに金を打つと、王は金を取れません':'白のキングに守られたマスから、斜めに王手をかけよう'
       return
      }
      if(!shogi)board.querySelector('.ptSource').replaceChildren()
      cell.innerHTML='<span>'+(shogi?'金':'♕')+'</span>';cell.className='ptSolved'
      done(shogi?'正解！ 5二金で詰み':'チェックメイト！ Qb7#')
     }
    }
    board.append(cell)
   }
  }

  function arcade(){
   const darts=k==='RFdart',soccer=k==='RFfoosball',pin=k==='pinball',catcher=k==='gameConsole'
   const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
   canvas.width=840;canvas.height=640;ctx.scale(2,2)
   canvas.setAttribute('aria-label',title);stage.append(canvas)
   const {sin,cos,PI,hypot,min,max,floor}=Math,tau=PI*2
   const gold='#ffcf63',red='#f35958',cream='#fff4d1',mint='#70e2bf',blue='#41beff',black='#182339'
   const circle=(x,y,r,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill()}
   const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
   const line=(x,y,X,Y,w,c)=>{ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.stroke()}
   const label=(str,x,y,c,n=15)=>{ctx.fillStyle=c;ctx.font='bold '+n+'px sans-serif';ctx.textAlign='center';ctx.fillText(YaeiLocale.translate(str),x,y+5)}
   const act=document.createElement('button')
   act.id='ptAct';controls.append(act)
   let t=0,last=0,points=0,round=0,ball=null,flip=0,basket=210,running=false
   const marks=[],sectors=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5]
   const aim=()=>[210+108*sin(t*2.15),160+92*sin(t*2.96+.8)]
   const striker=()=>210+103*sin(t*2)
   const guards=()=>[210+84*sin(t*2.7+1),210+57*cos(t*3.9)]
   const bumpers=[[128,86,27],[275,86,27],[202,161,33],[87,199,17],[325,199,17]]
   const total=catcher?10:soccer?5:3
   function summary(){
    return round+' / '+total+(catcher?' 回':pin?' 球':' 本')+'　'+points+(soccer?' ゴール':' 点')
   }
   function status(){
    if(round===total)done('結果　'+summary())
    else score.textContent=summary()
   }
   function drop(){
    ball={x:44+Math.random()*332,y:13,stone:round%4===2}
   }
   function play(){
    if(complete)return
    if(darts){
     const [x,y]=aim(),r=hypot(x-210,y-160),a=Math.atan2(x-210,160-y)
     const sector=sectors[floor((a+tau)*20/tau+.5)%20]
     const value=r<9?50:r<19?25:r>127?0:sector*(r>=116?2:r>=66&&r<77?3:1)
     marks.push([x,y,value]);points+=value;round++
     draw();status()
    }else if(soccer){
     if(!ball)ball={x:striker(),y:247}
    }else if(pin){
     if(!ball){ball={x:363,y:241,vx:-124-Math.random()*74,vy:-489};act.textContent='羽根を上げる'}
     else flip=.18
    }else if(!running){
     running=true;drop();act.textContent='一時停止'
    }else{running=false;act.textContent='再開する'}
   }
   act.textContent=darts?'矢を投げる':soccer?'シュート':pin?'球を発射':'スタート'
   act.onclick=play
   function slide(x){basket=max(45,min(375,x))}
   if(catcher){
    for(const side of [-1,1]){
     const b=document.createElement('button')
     b.innerHTML=icon(side<0?'left':'right',21);b.setAttribute('aria-label',side<0?'左へ':'右へ')
     b.onclick=()=>slide(basket+side*46)
     if(side<0)controls.prepend(b);else controls.append(b)
    }
   }
   canvas.onpointerdown=e=>{
    if(catcher){slide(e.offsetX*420/canvas.clientWidth);if(!running)play()}
    else play()
   }
   canvas.onpointermove=e=>{if(catcher)slide(e.offsetX*420/canvas.clientWidth)}
   d.onkeydown=e=>{
    e.stopPropagation()
    if(catcher&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();slide(basket+(e.key==='ArrowLeft'?-32:32))}
    if(e.code==='Space'&&!complete){e.preventDefault();if(!e.repeat)play()}
   }
   function update(dt){
    t+=dt;flip=max(0,flip-dt)
    if(!ball)return
    const b=ball
    if(soccer){
     b.y-=405*dt
     const blocked=guards().some((x,i)=>Math.abs(b.y-162+i*97)<18&&Math.abs(b.x-x)<28)
     if(blocked||b.y<30){
      const goal=!blocked&&Math.abs(b.x-210)<85
      if(goal)points++
      marks.push([b.x,b.y,goal]);round++;ball=null;status()
     }
    }else if(catcher&&running){
     b.y+=(134+round*13)*dt
     if(b.y>=264){
      if(Math.abs(b.x-basket)<47)points=max(0,points+(b.stone?-10:10))
      round++;ball=null;status()
      if(!complete)drop()
     }
    }else if(pin){
     b.vy+=537*dt;b.x+=b.vx*dt;b.y+=b.vy*dt
     if(b.x<44||b.x>376){b.x=max(44,min(376,b.x));b.vx*=-.94}
     if(b.y<27){b.y=27;b.vy=Math.abs(b.vy)*.88}
     for(const target of bumpers){
      const [x,y,r]=target,dx=b.x-x,dy=b.y-y,d=hypot(dx,dy)||.01
      if(d>=r+9)continue
      b.x=x+dx/d*(r+9);b.y=y+dy/d*(r+9)
      const v=(b.vx*dx+b.vy*dy)/d
      if(v<0){
       b.vx-=dx/d*(1.89*v-61);b.vy-=dy/d*(1.89*v-61)
       target[3]=t;points+=100;status()
      }
     }
     const side=b.x<210?-1:1,a=Math.abs(b.x-210)
     const rail=a>=122?252-(a-122)*.51:252+(122-a)*(flip?-.37:.35)
     // Once the ball slips between the tips it cannot bounce back off
     // the underside of the opposite flipper.
     if(a<=22&&b.y>=271&&b.vy>0)b.drain=true
     const reach=flip&&a<122?252+(122-a)*.35:rail
     if(!b.drain&&a>22&&b.vy>0&&b.y>=rail-13&&b.y<reach+12){
      b.y=rail-13
      if(flip&&a<122){b.vy=-493;b.vx=-side*(62+1.3*a)}
      else{b.vy*=-.32;b.vx=-side*137}
     }
     if(b.y>328){
      round++;ball=null;act.textContent='次の球を発射';status()
     }
    }
   }
   function draw(){
    rect(0,0,420,320,black)
    if(darts){
     circle(210,160,156,'#0c1422')
     for(let i=0;i<20;i++){
      const a=i*tau/20-PI/2
      for(const [r,stripe] of [[127,1],[116,0],[77,1],[66,0]]){
       ctx.fillStyle=stripe?(i%2?'#28966d':red):i%2?cream:'#303445'
       ctx.beginPath();ctx.moveTo(210,160);ctx.arc(210,160,r,a-PI/20,a+PI/20);ctx.fill()
      }
      label(sectors[i],210+140*cos(a),160+140*sin(a),cream,16)
     }
     circle(210,160,19,'#28966d');circle(210,160,9,red)
     for(const [x,y,v] of marks){
      line(x,y,x+19,y-24,3,'#111826');circle(x,y,4,gold);circle(x+19,y-24,6,blue)
      label(v,x+19,y-25,black,11)
     }
     if(round<total){
      const [x,y]=aim()
      for(const [w,c] of [[5,black],[2,gold]]){
       line(x-14,y,x+14,y,w,c);line(x,y-14,x,y+14,w,c)
      }
     }
    }else if(soccer){
     for(let i=0;i<8;i++)rect(0,40*i,420,40,i%2?'#227860':'#267f66')
     ctx.strokeStyle='#c5ead9';ctx.lineWidth=2;ctx.strokeRect(20,22,380,276);ctx.strokeRect(84,22,252,84)
     rect(124,4,172,24,'#184850');line(124,6,296,6,4,cream)
     for(const [i,x] of [...guards(),striker()].entries()){
      const y=[162,65,269][i],c=i===2?blue:red
      line(0,y,420,y,5,'#bbc4b9');rect(x-20,y-13,40,29,'#153c3f')
      rect(x-20,y-16,40,26,c);circle(x,y-4,10,cream);circle(x,y-7,8,black)
     }
     if(marks.length&&!ball)label(marks.at(-1)[2]?'GOAL!':'MISS',210,214,gold,25)
     circle(ball?.x??striker(),ball?.y??247,10,cream);circle(ball?.x??striker(),ball?.y??247,4,black)
    }else if(catcher){
     circle(342,58,32,gold)
     for(let i=0;i<12;i++){
      const x=i*40-3,y=114+55*sin(i*2.3)
      ctx.fillStyle=i%2?'#24554c':'#23645a'
      ctx.beginPath();ctx.moveTo(x-72,301);ctx.lineTo(x,y);ctx.lineTo(x+72,301);ctx.fill()
     }
     rect(0,294,420,26,'#0e3939')
     if(ball){
      circle(ball.x,ball.y,13,ball.stone?'#89929d':red)
      if(!ball.stone)line(ball.x,ball.y-11,ball.x+9,ball.y-19,6,mint)
      circle(ball.x-4,ball.y-4,4,ball.stone?'#c2cdd0':'#ffad79')
     }
     rect(basket-39,271,78,22,'#d48b43')
     for(let i=-3;i<=3;i++)rect(basket+10*i,271,4,22,'#ac632b')
     rect(basket-44,264,88,9,gold)
     if(!running)label(ball?'PAUSE':'木の実 ＋10　石 −10',210,141,cream,22)
    }else{
     for(let i=0;i<44;i++)circle(54+i*47%315,31+i*73%202,i%3?.9:1.7,'#8da8e7')
     for(const s of [-1,1]){
      const x=210+176*s
      line(x,222,x,17,6,blue);line(x,216,210+122*s,252,7,mint)
      line(210+122*s,252,210+22*s,flip?215:287,13,gold)
     }
     line(34,17,386,17,6,blue)
     for(const [x,y,r,hit] of bumpers){
      circle(x,y,r+6,'#372c52');circle(x,y,r,t-hit<.17?cream:red)
      circle(x,y,r-5,'#962c66');label('★',x,y,gold,r*.98)
     }
     circle(ball?.x??363,ball?.y??241,9,cream);circle(ball?.x??363,ball?.y??241,5,mint)
    }
   }
   function loop(ms){
    if(!d.open||complete)return
    let elapsed=last?min(.12,(ms-last)/1000):0
    last=ms
    while(elapsed>0&&!complete){
     const dt=min(.008,elapsed);update(dt);elapsed-=dt
    }
    draw()
    if(!complete)raf=requestAnimationFrame(loop)
   }
   status();draw();raf=requestAnimationFrame(loop)
  }
 }
 return {has,open}
})()
