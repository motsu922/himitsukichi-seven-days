// Six-ball pocket practice. Coordinates are measured from the inside of the rails.
const Billiards=(()=>{
 const {cos,sin,PI,min,max,hypot,abs}=Math,W=880,H=440,M=48,R=15,A=W+2*M,B=H+2*M
 const pockets=[0,H].flatMap(y=>[0,W/2,W].map(x=>({x,y})))
 const colors=['#fffbec','#ffc733','#2563d1','#e53b37','#8544b9','#ff8022','#2ab282']
 const ball=(n,x,y)=>({n,x,y,vx:0,vy:0})
 function rack(){
  const balls=[ball(0,W/4,H/2)]
  for(let i=0;i<3;i++)for(let j=0;j<=i;j++)balls.push(ball(balls.length,W*.6+i*(R*1.74),H/2+(2*j-i)*(R+.1)))
  return balls
 }
 function replaceCue(balls){
  for(let x=W/4;x<W-R;x+=R*2)for(let y=H/2;y<H-R;y+=R*2){
   if(balls.every(b=>b.down||hypot(b.x-x,b.y-y)>2*R)){balls[0]=ball(0,x,y);return}
  }
 }
 function strike(b,angle,power){
  const v=160+power*14
  b.vx=cos(angle)*v;b.vy=sin(angle)*v
 }
 // Fixed steps keep even a full-power break well under one ball radius per tick.
 const dt=1/180
 function step(balls,click){
  for(const b of balls){
   if(b.down){b.sink=max(0,b.sink-dt*6);continue}
   b.x+=b.vx*dt;b.y+=b.vy*dt
   const hole=pockets.find(p=>hypot(p.x-b.x,p.y-b.y)<(p.x===W/2?30:33))
   if(hole){b.down=hole;b.sink=1;click(220,.1);continue}
   if(b.x<R||b.x>W-R){
    b.x=max(R,min(W-R,b.x));b.vx=(b.x===R?1:-1)*abs(b.vx)*.8
    if(abs(b.vx)>75)click(480,.03)
   }
   if(b.y<R||b.y>H-R){
    b.y=max(R,min(H-R,b.y));b.vy=(b.y===R?1:-1)*abs(b.vy)*.8
    if(abs(b.vy)>75)click(480,.03)
   }
   const v=hypot(b.vx,b.vy)
   if(v){const f=max(0,1-dt*(.35+159/v));b.vx*=f;b.vy*=f}
  }
  for(let i=0;i<balls.length;i++)for(let j=i+1;j<balls.length;j++){
   const a=balls[i],b=balls[j]
   if(a.down||b.down)continue
   const d=hypot(a.x-b.x,a.y-b.y)
   if(d>=2*R)continue
   const x=d?(b.x-a.x)/d:1,y=d?(b.y-a.y)/d:0,overlap=(2*R-d)/2
   a.x-=x*overlap;a.y-=y*overlap;b.x+=x*overlap;b.y+=y*overlap
   const impulse=((a.vx-b.vx)*x+(a.vy-b.vy)*y)*.975
   if(impulse<=0)continue
   a.vx-=impulse*x;a.vy-=impulse*y;b.vx+=impulse*x;b.vy+=impulse*y
   if(impulse>55)click(930,min(.11,impulse/5000))
  }
  return balls.some(b=>b.down?b.sink:b.vx||b.vy)
 }
 function fill(c,color,x,y,w,h,r=0){
  c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
 }
 function circle(c,color,x,y,r){
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,PI*2);c.fill()
 }
 function gradient(g,...colors){
  colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g
 }
 function table(){
  const layer=document.createElement('canvas');layer.width=A*2;layer.height=B*2
  const c=layer.getContext('2d')
  c.scale(2,2);c.translate(M,M)
  fill(c,'#261710',-M,-M,A,B,39)
  const walnut=gradient(c.createLinearGradient(-M,-M,W,H),'#d79552','#7f4125','#b96130','#5a2e22')
  fill(c,walnut,-45,-45,W+90,H+90,35)
  for(let i=0;i<7;i++)fill(c,i%2?'#47221245':'#f1bb7750',-42+i*3,-42+i*3,W+84-i*6,H+84-i*6,33-i*2)
  fill(c,'#5f3523',-20,-20,W+40,H+40,17)
  fill(c,gradient(c.createRadialGradient(W*.4,H*.34,12,W*.5,H*.55,510),'#268e73','#197a65','#085140'),0,0,W,H)
  // The felt, wood and sights only need to be painted once per game.
  for(const tint of ['#ffffff0a','#072c2410']){
   c.fillStyle=tint
   for(let i=0;i<21500;i++)c.fillRect(Math.random()*W,Math.random()*H,1.6,.7)
  }
  c.strokeStyle='#dbffdf38';c.lineWidth=1.3;c.beginPath();c.moveTo(W/4,0);c.lineTo(W/4,H);c.stroke()
  circle(c,'#eee3bb96',W/4,H/2,3.8);circle(c,'#eee3bb96',W*.6,H/2,3.8)
  for(let i=0;i<4;i++){
   c.save();c.translate([0,W,W,0][i],[0,0,H,H][i]);c.rotate(PI/2*i)
   const length=i%2?H:W
   for(let x=0;x<length;x+=H){
    c.beginPath();c.moveTo(x+31,-19);c.lineTo(x+H-31,-19);c.lineTo(x+H-37,0);c.lineTo(x+37,0);c.closePath()
    c.shadowColor='#02100dda';c.shadowOffsetY=5;c.shadowBlur=10
    c.fillStyle=gradient(c.createLinearGradient(0,-19,0,0),'#073f33','#319576','#12644c');c.fill()
    c.shadowBlur=c.shadowOffsetY=0
    c.strokeStyle='#b1e2b759';c.stroke()
    for(let j=1;j<4;j++){
     c.save();c.translate(x+H*j/4,-31);c.rotate(PI/4)
     fill(c,'#422414',-4,-4,8,8,1);fill(c,'#fbe4ac',-3,-3,6,6,1);c.restore()
    }
   }
   c.restore()
  }
  for(const {x,y} of pockets){
   const r=x===W/2?28:32
   circle(c,'#341c15',x,y,r+6)
   circle(c,gradient(c.createLinearGradient(x,y-r,x,y+r),'#f4d48e','#996539','#d4a66a'),x,y,r+4)
   circle(c,gradient(c.createLinearGradient(x,y-r,x,y+r),'#040609','#101312','#594236'),x,y,r)
  }
  return layer
 }
 function drawBall(c,b,vertical){
  if(b.down&&!b.sink)return
  c.save()
  if(b.down){c.translate(b.down.x+(b.x-b.down.x)*b.sink,b.down.y+(b.y-b.down.y)*b.sink);c.scale(b.sink,b.sink);c.globalAlpha=b.sink}
  else c.translate(b.x,b.y)
  if(vertical)c.rotate(PI/2)
  circle(c,gradient(c.createRadialGradient(2,5,6,2,5,21),'#031b1bc4','#031b1b00'),2,5,21)
  circle(c,colors[b.n],0,0,R)
  circle(c,gradient(c.createRadialGradient(-5,-7,1,-4,-5,21),'#fff7','#ffffff05','#180c1440','#110a139c'),0,0,R)
  if(b.n){
   circle(c,'#fff8e9',0,0,8)
   c.fillStyle='#19261e';c.font='bold 13px Arial';c.textAlign='center';c.fillText(b.n,0,4.5)
  }
  circle(c,'#ffffffca',-6,-9,2.5)
  c.restore()
 }
 function guide(c,balls,angle,power){
  const cue=balls[0],dx=cos(angle),dy=sin(angle)
  let length=min(((dx>0?W-R:R)-cue.x)/dx,dy?((dy>0?H-R:R)-cue.y)/dy:Infinity),hit
  for(const b of balls){
   if(!b.n||b.down)continue
   const x=b.x-cue.x,y=b.y-cue.y,along=x*dx+y*dy,cross=x*dy-y*dx
   if(along<=0||abs(cross)>2*R)continue
   const d=along-Math.sqrt(4*R*R-cross*cross)
   if(d<length){hit=b;length=d}
  }
  const x=cue.x+dx*length,y=cue.y+dy*length
  c.save();c.strokeStyle='#fffcefd9';c.lineWidth=2.5;c.setLineDash([7,6])
  c.beginPath();c.moveTo(cue.x,cue.y);c.lineTo(x,y);c.stroke();c.setLineDash([])
  circle(c,'#fffffe3b',x,y,R);c.stroke()
  if(hit){
   c.beginPath();c.moveTo(hit.x,hit.y);c.lineTo(hit.x+(hit.x-x)*3,hit.y+(hit.y-y)*3)
   c.strokeStyle='#ffd15e';c.stroke()
  }
  c.translate(cue.x,cue.y);c.rotate(angle);c.translate(-R-5-power*.31,0)
  c.shadowColor='#141207b3';c.shadowBlur=7;c.shadowOffsetY=6
  c.fillStyle=gradient(c.createLinearGradient(0,-7,0,7),'#6f381e','#ffe09a','#aa6332')
  c.beginPath();c.moveTo(0,-4);c.lineTo(-245,-7);c.lineTo(-245,7);c.lineTo(0,4);c.fill()
  c.shadowBlur=c.shadowOffsetY=0
  fill(c,'#351c1c',-247,-7,65,14,3);fill(c,'#f7c765',-188,-7,3,14)
  fill(c,'#fff4d9',-13,-4,12,8);fill(c,'#75c2f1',-3,-4,4,8)
  c.restore()
 }
 function open(index){
  const key='RFbilliards'
  if(!s||s.end||Planner.running||Layout.initial(s)[index]?.type!==key||document.getElementById('billiards')||document.body.matches('.watching,.visiting,.editing,.roaming'))return
  const d=document.createElement('dialog')
  d.id='billiards';d.setAttribute('aria-label','ビリヤード')
  d.innerHTML='<header><b>ビリヤード</b><span class="poolScore"></span><button data-pool="close" aria-label="閉じる">'+icon('x',19)+'</button></header>'+
   '<canvas tabindex="0" aria-label="台をタップ、または左右キーで向きを調整。スペースでショット"></canvas>'+
   '<div class="poolNote" role="status"></div>'+
   '<div class="poolControls"><label>強さ <output></output><input type="range" min="5" max="100" value="85" aria-label="強さ"></label><button data-pool="shoot">ショット</button></div>'+
   '<div class="poolActions"><button data-pool="reset">並べ直す</button><button data-pool="finish">遊び終える</button></div>'
  const canvas=d.querySelector('canvas'),c=canvas.getContext('2d'),cloth=table()
  const power=d.querySelector('input'),score=d.querySelector('.poolScore'),note=d.querySelector('.poolNote')
  const button=k=>d.querySelector('[data-pool="'+k+'"]')
  const portrait=matchMedia('(max-width: 580px) and (orientation: portrait)')
  let balls,angle,shots,rolling,won,anim,last,elapsed,bus,commit=false,played=false,drag=null
  const count=()=>balls.filter(b=>b.down&&b.n).length
  function quiet(){
   bus?.disconnect();bus=null
  }
  function click(hz,volume){
   const audio=forestContext
   if(muted||document.hidden||!d.open||audio?.state!=='running')return
   if(!bus){bus=audio.createGain();bus.connect(CampBGM.output(audio))}
   const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime
   o.frequency.value=hz;o.frequency.exponentialRampToValueAtTime(hz*.6,t+.055)
   g.gain.value=volume;g.gain.exponentialRampToValueAtTime(.0001,t+.065)
   o.connect(g);g.connect(bus);o.start();o.stop(t+.07)
  }
  function draw(){
   const vertical=portrait.matches
   c.setTransform(2,0,0,2,0,0)
   if(vertical){c.translate(0,A);c.rotate(-PI/2)}
   c.clearRect(0,0,A,B);c.drawImage(cloth,0,0,A,B);c.translate(M,M)
   c.save();c.beginPath();c.roundRect(-45,-45,W+90,H+90,35);c.clip()
   if(!rolling&&!won)guide(c,balls,angle,+power.value)
   for(const b of balls)drawBall(c,b,vertical)
   if(won){
    c.translate(W/2,H/2);if(vertical)c.rotate(PI/2)
    fill(c,'#102c25eb',-173,-60,346,120,25)
    c.textAlign='center';c.fillStyle='#ffd56c';c.font='900 38px Round,sans-serif';c.fillText(YaeiLocale.translate('クリア！'),0,-6)
    c.fillStyle='#fff6dc';c.font='800 21px Round,sans-serif';c.fillText(YaeiLocale.translate(shots+' ショットで全６球'),0,31)
   }
   c.restore()
  }
  function resize(){
   canvas.width=(portrait.matches?B:A)*2;canvas.height=(portrait.matches?A:B)*2
   draw()
  }
  function update(message){
   score.textContent=count()+' / 6 球　'+shots+' 打'
   note.textContent=message
   power.disabled=button('shoot').disabled=rolling||won
   button('reset').textContent=won?'もう一度':'並べ直す'
   const reason=Appliances.reason(s,key)
   button('finish').disabled=!!reason||!played||rolling
   button('finish').textContent=reason?'気分転換は次の時間帯から':'遊び終えて気分転換'
  }
  function reset(){
   cancelAnimationFrame(anim);balls=rack();angle=0;shots=0;rolling=won=false;drag=null
   power.value=85;d.querySelector('output').value='85%'
   update('台をタップして狙い、色球を６個ポケットに入れよう');resize()
  }
  function tick(now){
   elapsed+=min(.12,(now-last)/1000);last=now
   while(elapsed>=dt&&rolling){rolling=step(balls,click);elapsed-=dt}
   if(rolling)anim=requestAnimationFrame(tick)
   else{
    played=true;won=count()===6
    const scratch=balls[0].down
    if(scratch)replaceCue(balls)
    update(won?'すべての色球をポケットに入れました！':scratch?'白球が落ちたので、スタート位置に戻しました':'次の狙いを決めよう　残り '+(6-count())+' 球')
   }
   draw()
  }
  function shoot(){
   if(rolling||won)return
   click(660,.11);strike(balls[0],angle,+power.value)
   rolling=true;shots++;drag=null;last=performance.now();elapsed=0
   update('ショット中…');draw();anim=requestAnimationFrame(tick)
  }
  function aim(e){
   const rect=canvas.getBoundingClientRect(),u=(e.clientX-rect.left)/rect.width,v=(e.clientY-rect.top)/rect.height
   const x=A*(portrait.matches?1-v:u)-M-balls[0].x,y=B*(portrait.matches?u:v)-M-balls[0].y
   if(hypot(x,y)>5){angle=Math.atan2(y,x);draw()}
  }
  canvas.onpointerdown=e=>{
   if(rolling||won||!e.isPrimary||e.button!==0)return
   drag=e.pointerId;canvas.setPointerCapture(drag);aim(e)
  }
  canvas.onpointermove=e=>{if(e.pointerId===drag)aim(e)}
  canvas.onlostpointercapture=()=>drag=null
  power.oninput=()=>{d.querySelector('output').value=power.value+'%';draw()}
  d.onkeydown=e=>{
   e.stopPropagation()
   if(rolling||won||e.target===power)return
   if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
    e.preventDefault();angle+=(e.key==='ArrowRight'?1:-1)*(e.shiftKey?.002:.012);draw()
   }
   if(e.target===canvas&&e.code==='Space'){e.preventDefault();if(!e.repeat)shoot()}
  }
  button('shoot').onclick=shoot;button('reset').onclick=reset
  button('close').onclick=()=>d.close()
  button('finish').onclick=()=>{
   if(!d.open||commit||!played||rolling||Appliances.reason(s,key))return
   commit=true;d.close()
  }
  window.addEventListener('campsoundchange',quiet)
  document.addEventListener('visibilitychange',quiet)
  d.onclose=()=>{
   window.removeEventListener('campsoundchange',quiet)
   document.removeEventListener('visibilitychange',quiet)
   cancelAnimationFrame(anim);quiet();portrait.removeEventListener('change',resize)
   d.remove();CampTime.observe(false);Autonomy.reset()
   if(commit){commit=false;perform('device',key,false,index)}
  }
  document.body.append(d);CampTime.observe(true);reset()
  portrait.addEventListener('change',resize);d.showModal();canvas.focus({preventScroll:true})
 }
 return {open}
})()
