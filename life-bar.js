// Keep the same safe-area anchor when menus and the clock move.
const LifeBar=(()=>{
 function read(s,row=CampScore.today(s)){
  const {score}=row,best=s.joys?.best||0
  const hint=score+' YP  /  '+best+' YP'
  return {score,best,hint,fill:Math.min(100,100*score/(best||CampScore.maxReward))}
 }
 let rolling
 function show(b,n,fill){
  b.querySelector('strong').textContent=n
  b.querySelector('.lifeMeter i').style.width=fill.toFixed(1)+'%'
 }
 function settle(){
  if(!rolling)return
  const {b,score,fill,dot}=rolling
  rolling=null;dot.remove()
  show(b,score,fill);b.classList.remove('ypRolling')
 }
 // The ledger is already committed. Only interpolate the visible number and line.
 function award(state,row,amount,source,tier){
  const b=document.getElementById('lifeBar')
  if(!b)return
  const previous=rolling?.day===row.d?Number(b.querySelector('strong').textContent):row.score-amount
  settle();update(state,row)
  if(!amount||matchMedia('(prefers-reduced-motion: reduce)').matches||!b.offsetWidth)return
  const from=Math.max(0,Math.round(previous*10)/10)
  const v=read(state,row),first=read(state,{score:from}).fill
  b.classList.add('ypRolling')
  show(b,from,first)
  const dot=document.createElement('i')
  dot.className='ypFlight';dot.setAttribute('aria-hidden','true')
  document.body.append(dot)
  const run=rolling={...v,b,dot,day:row.d}
  const start=performance.now(),wait=410,flight=455,duration=340+tier*85
  let x,y,dx,dy,landed=false
  function tick(t){
   if(rolling!==run)return
   if(!b.isConnected||!b.offsetWidth||document.hidden)return settle()
   const elapsed=t-start-wait
   if(elapsed>=0&&x==null){
    const a=source.getBoundingClientRect(),m=b.querySelector('.lifeMeter').getBoundingClientRect()
    if(!a.width)return settle()
    x=a.left+a.width/2;y=a.top+a.height/2
    dx=m.left+m.width*first/100-x;dy=m.top+m.height/2-y
    dot.textContent='＋'+amount
   }
   if(elapsed>=0&&elapsed<flight){
    const k=elapsed/flight
    dot.style.transform='translate3d('+(x+dx*k)+'px,'+(y+dy*k-45*Math.sin(k*Math.PI))+'px,0) translate(-50%,-50%) scale('+(1-.56*k*k)+')'
   }
   if(elapsed>=flight){
    if(!landed){
     landed=true;dot.remove()
     b.querySelector('.lifeMeter').animate([{boxShadow:'0 0 16px 3px #ffce58',background:'#ffca6a99'},{}],520)
    }
    const k=Math.min(1,(elapsed-flight)/duration),f=1-(1-k)**3
    if(k===1)return settle()
    show(b,Math.round((from+(v.score-from)*f)*10)/10,first+(v.fill-first)*f)
   }
   requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
 }
 function update(s,row=CampScore.today(s)){
  let b=document.getElementById('lifeBar')
  if(!b){
   b=document.createElement('button')
   b.type='button';b.id='lifeBar';b.dataset.a='scoreBook'
   b.innerHTML='<b>今日のYP</b><strong></strong><span class="lifeMeter"><i></i></span><b class="ypRecord"><span>自己ベスト</span> <span></span></b>'
   document.body.append(b)
  }
  const v=read(s,row)
  b.dataset.score=v.score
  if(rolling&&(rolling.b!==b||rolling.day!==row.d||rolling.score!==v.score))settle()
  b.querySelector('.ypRecord span:last-child').textContent=v.best||'—'
  b.title=YaeiLocale.translate('今日のYP')+' '+v.score+' · '+YaeiLocale.translate('自己ベスト')+' '+(v.best||'—')
  b.setAttribute('aria-label',b.title)
  if(!rolling)show(b,v.score,v.fill)
 }
 return {read,update,award}
})()
if(typeof module!=='undefined')module.exports=LifeBar
