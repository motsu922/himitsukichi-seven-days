'use strict'
// The action has already been resolved. Reveal its saved catch only once
// the last line is reeled in, including when resuming on the walk back.
const CatchResult=(()=>{
 let active
 function outing(s){
  if(s.lastFishing)return s.lastFishing
  const a=s.lastAttempt,last=a?.casts?.at(-1)
  if(!last)return null
  // Older journeys only saved the largest fish on the successful cast.
  return {...a,casts:a.casts.length,remaining:last.remaining,fishList:a.fishList||(last.fish?[last.fish]:[])}
 }
 function render(result,history){
  const {caught,casts,gained,remaining,fishList}=result
  const info=[Number(casts)+'投',!caught?'エサ切れ':'ミミズ 残り'+Number(remaining),gained?'＋'+Number(gained)+' XP':''].filter(Boolean)
  const cards=fishList.map(entry=>{
   const f=FishBook.catalog.find(f=>f.id===entry.id)
   if(!f)return ''
   const mark=entry.first?'初発見':entry.record?'記録更新':''
   const rarity=f.rarity>=3?FishBook.rarity[f.rarity]:''
   return `<div data-catch="${f.id}" class="rank${f.rarity}">${FishBook.fish(f)}
    <b>${f.name}</b><span>${Number(entry.length)} cm</span>
    <small>${[rarity,mark].filter(Boolean).join('・')}</small></div>`
  }).join('')
  return `<div class="catchTitle"><b>${history?'直近の':''}釣果　${Number(caught)}匹</b><span>${info.join(' ・ ')}</span>
   ${history?'':'<button type="button" aria-label="釣果を閉じる">'+icon('x',16)+'</button>'}</div>
   ${cards?'<div class="catchCards">'+cards+'</div>':''}`
 }
 function watch(s){
  active?.()
  const result=outing(s)
  let panel,timer,closed=false
  function close(){
   clearTimeout(timer)
   panel?.remove()
   closed=true
   active=null
  }
  active=close
  return function show(arrived=false){
   if(!result||closed)return
   if(!panel){
    panel=document.createElement('aside')
    panel.id='catchResult'
    panel.className='catchSummary'
    panel.setAttribute('role','status')
    panel.innerHTML=render(result,false)
    panel.querySelector('button').onclick=close
    document.body.append(panel)
   }
   if(arrived){
    const dock=document.querySelector('#ui .actions')
    if(dock){
     panel.classList.add('landed')
     const cards=panel.querySelector('.catchCards')
     if(cards){
      const link=document.createElement('button')
      link.type='button'
      link.setAttribute('aria-label','釣果を魚図鑑で見る')
      link.onclick=()=>FishBook.open()
      cards.replaceWith(link)
      link.append(cards)
     }
     dock.prepend(panel)
    }
    timer=setTimeout(close,8000)
   }
  }
 }
 function book(dialog,s){
  const result=outing(s)
  if(!result)return
  dialog.querySelector('.fishHead').insertAdjacentHTML('afterend',
   '<section class="catchSummary" data-last-catch>'+render(result,true)+'</section>')
 }
 return {watch,book}
})()
