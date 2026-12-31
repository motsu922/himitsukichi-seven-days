// The HUD button supplies its own accessible name. Use the same state as the
// thought bubble, including different expressions when the colors look alike.
const CampPortrait=(()=>{
 function art(state,size=40,{condition,need}=Thought.read(state)){
  const critical=condition==='critical',tired=condition==='tired'
  const sleepy=need==='sleep'||need==='rest',hungry=need==='drink'||need==='eat'
  const color=critical?'#ff8e75':tired?'#ffb944':'#ffda58'
  const openEyes='M13 14.8v3m14-3v3'
  const eyes=critical?'M11 14l4 3-4 2m18-5-4 3 4 2':
   sleepy||tired?'M10 16q3 3 6 0m8 0q3 3 6 0':
   need==='hobby'?'M10 17q3-5 6 0m8 0q3-5 6 0':openEyes
  const mouth=critical?'M13 28q7-8 14 0':
   hungry||sleepy?'M17 26a3 3.4 0 1 0 6 0 3 3.4 0 1 0-6 0':
   tired?'M16 26q4-2 8 0':'M12.5 23.5c3.4 7.4 11.6 7.4 15 0'
  return '<svg xmlns="http://www.w3.org/2000/svg" class="campPortrait" aria-hidden="true" focusable="false" width="'+size+'" height="'+size+
   '" viewBox="0 0 40 40" fill="none" stroke="#392d23" stroke-linecap="round" stroke-linejoin="round">'+
   '<circle cx="20" cy="20" r="19" fill="'+color+'" stroke-width="1.9"/>'+
   '<path d="M8.5 9.9Q12.3 5.5 18 5.1" stroke="#fff7d4" stroke-opacity=".78" stroke-width="2.1"/>'+
   '<path d="M7.7 22.7h1.8m21 0h1.8" stroke="#de653d" stroke-opacity=".6" stroke-width="3.1"/>'+
   '<path d="'+eyes+'" stroke-width="'+(eyes===openEyes?3.9:2.8)+'"/>'+
   '<path d="'+mouth+'" stroke-width="2.8"/></svg>'
 }
 return {art}
})()
