// Zoom belongs to this drawing only. The orthographic camera reads the
// very same plot rectangle as picking and the grid, never the play camera.
function PlanTouch({root,plot,size,listen,button,flat,selected,resetDrag,align}){
 const stage=plot.parentElement,sub=root.querySelector('.buildSub'),shelf=root.querySelector('.buildShelf')
 const clamp=(n,a,b)=>Math.min(b,Math.max(a,n)),touches=new Map()
 const svg=path=>'<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.2" aria-hidden="true"><path d="'+path+'"/></svg>'
 const key=(id,label,path)=>button(id,svg(path),'',label)
 root.classList.add('pocket')
 const zoom=document.createElement('div')
 zoom.className='planZoom buildTools'
 zoom.innerHTML=key('out','縮小','M5 12h14')+button('fit',svg('M3 9V4h5M16 4h5v5M21 15v5h-5M8 20H3v-5')+'<b></b>','','全体を表示')+key('in','拡大','M5 12h14M12 5v14')
 sub.insertBefore(zoom,sub.lastElementChild)
 const tools=document.createElement('div')
 tools.className='planOther'
 for(const el of sub.querySelectorAll('[data-edit=care],[data-edit=reset]'))tools.append(el)
 if(tools.childElementCount)shelf.append(tools)
 const moves=document.createElement('div')
 moves.className='planMoves'
 moves.innerHTML=key('left','左へ移動','M20 12H4m7-7-7 7 7 7')+key('up','上へ移動','M12 20V4m-7 7 7-7 7 7')+
  key('down','下へ移動','M12 4v16m-7-7 7 7 7-7')+key('right','右へ移動','M4 12h16m-7-7 7 7-7 7')+
  button('select','<span>選択解除</span>','x','選択解除')
 shelf.append(moves)
 const scaleText=zoom.querySelector('b')
 let side=0,w=0,h=0,z=0,x=0,y=0,pair=null,pan=null,blocked=false
 const limits=(span,length)=>Math.max(0,(span-length)/2+8)
 function draw(){
  if(!side)return
  const width=side*z,bx=limits(width,w),by=limits(width,h)
  x=clamp(x,-bx,bx);y=clamp(y,-by,by)
  plot.style.width=width+'px'
  plot.style.transform='translate(calc(-50% + '+x+'px),calc(-50% + '+y+'px))'
  // Avoid a dense second grid when the whole camp is fitted on screen.
  plot.classList.toggle('overview',width/size<42)
  const text=Math.round(z*100)+'%'
  if(scaleText.textContent!==text)scaleText.textContent=text
  zoom.firstElementChild.disabled=z<=1
  zoom.lastElementChild.disabled=z>=maxZoom()
  if(flat())align()
 }
 function maxZoom(){return Math.max(5,size*96/side)}
 function resize(){
  const box=stage.getBoundingClientRect()
  if(!box.width||!box.height)return
  const old=side*z
  w=box.width;h=box.height;side=.98*Math.min(w,h)
  // A half-metre square starts about a fingertip wide, including on
  // expanded plots and on phones rotated to a short landscape viewport.
  z=clamp(z===1?1:(old||size*66)/side,1,maxZoom())
  if(old){x*=side*z/old;y*=side*z/old}
  draw()
  if(old)focus(selected())
 }
 function focus(p,center=false){
  if(!p||!flat()||z<=1)return
  const dx=p.x*side*z/size,dy=p.z*side*z/size
  if(center||Math.abs(x+dx)>w/2-32||Math.abs(y+dy)>h/2-32){
   x=-dx;y=-dy;draw()
  }
 }
 function lens(id){
  const factor=id==='fit'?1:clamp(z*(id==='in'?1.45:1/1.45),1,maxZoom())
  x*=factor/z;y*=factor/z;z=factor
  if(z===1)x=y=0
  draw()
  if(id==='in')focus(selected(),true)
 }
 const coords=e=>[e.clientX,e.clientY]
 const consume=e=>{if(e.cancelable)e.preventDefault();e.stopPropagation();return true}
 function span(){
  const [[a,b],[c,d]]=touches.values(),rect=stage.getBoundingClientRect()
  return {x:(a+c-rect.left-rect.right)/2,y:(b+d-rect.top-rect.bottom)/2,d:Math.max(8,Math.hypot(a-c,b-d))}
 }
 function track(e){
  if(!flat()||!stage.contains(e.target)||e.pointerType!=='touch')return false
  touches.set(e.pointerId,coords(e))
  if(touches.size===1&&!blocked)return false
  blocked=true;pan=null;resetDrag()
  if(touches.size===2)pair={...span(),ox:x,oy:y,z}
  stage.setPointerCapture(e.pointerId)
  return consume(e)
 }
 function empty(e){
  if(e.pointerType!=='touch')return false
  pan={id:e.pointerId,x:e.clientX-x,y:e.clientY-y}
  stage.setPointerCapture(e.pointerId)
  return consume(e)
 }
 function move(e){
  if(!touches.has(e.pointerId))return false
  touches.set(e.pointerId,coords(e))
  if(blocked){
   if(touches.size===2&&pair){
    const next=span()
    z=clamp(pair.z*next.d/pair.d,1,maxZoom())
    x=next.x+(pair.ox-pair.x)*z/pair.z
    y=next.y+(pair.oy-pair.y)*z/pair.z
    draw()
   }
   return consume(e)
  }
  if(pan?.id!==e.pointerId)return false
  x=e.clientX-pan.x;y=e.clientY-pan.y;draw()
  return consume(e)
 }
 function up(e){
  if(e.type==='lostpointercapture'||!touches.delete(e.pointerId))return false
  const handled=blocked||pan?.id===e.pointerId
  pair=null;pan=null
  if(!touches.size)blocked=false
  return handled&&consume(e)
 }
 function clear(){touches.clear();pan=pair=null;blocked=false}
 listen(window,'blur',()=>{clear();resetDrag()})
 listen(stage,'gesturestart',e=>e.preventDefault())
 listen(document,'visibilitychange',()=>{if(document.hidden){clear();resetDrag()}})
 resize()
 return {stage,track,empty,move,up,focus,lens,resize,clear}
}
