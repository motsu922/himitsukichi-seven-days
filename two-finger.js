'use strict'
// Two-finger gestures shared by the camp, journey, craft and map views
// (user's ask, Dec 30): pinch to zoom, move both fingers to slide the view.
// One finger keeps each view's own turning or dragging. A finger lifted soon
// after a two-finger gesture never counts as a tap, so nothing is placed or
// removed by accident.
const TwoFinger=(()=>{
 function create(){
  const points=new Map()
  let last=null,multiAt=-Infinity
  const pair=()=>{
   const [a,b]=[...points.values()]
   return {span:Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1])),mid:[(a[0]+b[0])/2,(a[1]+b[1])/2]}
  }
  return {
   down(e){points.set(e.pointerId,[e.clientX,e.clientY]);last=points.size===2?pair():null;if(points.size>1)multiAt=performance.now()},
   // Returns {scale,dx,dy} while two fingers move: scale above 1 spreads apart.
   move(e){
    if(!points.has(e.pointerId))return null
    points.set(e.pointerId,[e.clientX,e.clientY])
    if(points.size!==2)return null
    const now=pair(),out=last?{scale:now.span/last.span,dx:now.mid[0]-last.mid[0],dy:now.mid[1]-last.mid[1]}:null
    last=now;multiAt=performance.now()
    return out
   },
   up(e){if(points.delete(e.pointerId)){last=points.size===2?pair():null;if(points.size)multiAt=performance.now()}},
   get count(){return points.size},
   has(id){return points.has(id)},
   // The finger still down after the other one lifts, so turning resumes from it.
   first(){return [...points.values()][0]||null},
   firstId(){return [...points.keys()][0]},
   // True while two fingers are down or for a moment after.
   busy(ms=350){return points.size>1||performance.now()-multiAt<ms}
  }
 }
 return {create}
})()
// iPhone Safari zooms the whole page on a pinch even with user-scalable=no;
// the game's own views take the pinch instead.
if(typeof document!=='undefined')for(const name of ['gesturestart','gesturechange'])document.addEventListener(name,e=>e.preventDefault(),{passive:false})
if(typeof module!=='undefined')module.exports=TwoFinger
