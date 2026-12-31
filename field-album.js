// One entry per species. Pictures and private notes stay in the local photo
// database. Old entries only contain id, time, tag and image.
function FieldAlbum(d,{catalog,archived,book,group,replace,exit,title,describe,download,savePhoto},start='all'){
 const history=archived.filter(e=>book.has(e.id))
 const categories=['草花','虫','樹木','きのこ','木の実','山菜・果実','変形菌','不思議な出会い']
 const sections=categories.map(name=>[name,catalog.filter(e=>group(e.id)===name)])
 if(history.length)sections.push(['以前の写真',history])
 const seen=e=>book.has(e.id)
 const byDate=(a,b)=>book.get(b.id).time-book.get(a.id).time
 const captured=catalog.filter(seen).length
 const number=new Map(catalog.map(({id},i)=>[id,String(i+1).padStart(3,'0')]))
 const label=e=>number.has(e.id)?'No. '+number.get(e.id):'以前の写真'
 let current=start,scroll=0
 function entryPage(entry){
  const photo=book.get(entry.id)
  const page=replace(d,title(entry)+'<div class="albumPage">'+
   '<figure><img alt=""><button class="love" aria-label="お気に入り" aria-pressed="'+!!photo.loved+'">'+icon('heart')+'</button></figure>'+
   '<div><small class="albumNo">'+label(entry)+'</small><p class="notesPlace"></p><p class="notesDetail">'+describe(entry)+'</p>'+
   '<label class="memo"><b>観察メモ</b><textarea maxlength="140" rows="2" placeholder="見つけた様子をメモ"></textarea></label>'+
   '<div class="memoFooter"><span role="status"></span><button disabled>メモを保存</button></div>'+
   '<div class="notesButtons"><button>図鑑に戻る</button><button class="shutter">'+icon('camera',17)+'画像を保存</button></div></div></div>')
  page.querySelector('img').src=photo.image
  page.querySelector('.notesPlace').textContent=photo.tag
  const memo=page.querySelector('textarea'),save=page.querySelector('.memoFooter button'),love=page.querySelector('.love')
  const message=page.querySelector('[role=status]')
  memo.value=photo.note||''
  memo.oninput=()=>{save.disabled=memo.value===(book.get(entry.id).note||'');message.textContent=''}
  async function change(update){
   save.disabled=love.disabled=true
   memo.readOnly=true
   const ok=await savePhoto({...book.get(entry.id),...update})
   love.setAttribute('aria-pressed',String(!!book.get(entry.id).loved))
   love.disabled=memo.readOnly=false
   save.disabled=memo.value===(book.get(entry.id).note||'')
   message.textContent=ok?'保存しました':'この端末に保存できませんでした'
  }
  save.onclick=()=>change({note:memo.value})
  love.onclick=()=>change({loved:!book.get(entry.id).loved})
  page.querySelector('.notesButtons button').onclick=()=>draw()
  page.querySelector('.shutter').onclick=()=>download(photo.image,entry)
 }
 function draw(){
  const full=catalog.length,pct=Math.round(captured*100/full)
  const page=replace(d,'<header><b>'+icon('book',21)+'写真図鑑</b><strong class="albumTotal">'+captured+' / '+full+'</strong>'+exit()+'</header>'+
   '<div class="albumOverview"><progress value="'+captured+'" max="'+full+'"></progress><b>'+pct+'%</b></div>'+
   '<p class="albumHint">草花や虫、木をタップして撮影しよう。</p>'+
   '<div class="albumTabs"></div><div class="notesGrid"></div><p class="albumLocal">撮った写真とメモはこの端末に保存されます。</p>')
  const tabs=page.querySelector('.albumTabs'),grid=page.querySelector('.notesGrid')
  const categories=document.createElement('select')
  categories.setAttribute('aria-label','写真図鑑')
  categories.add(new Option('すべて','all'))
  for(const [name] of sections)categories.add(new Option(name,name))
  const filter=key=>{
   current=key;scroll=0
   for(const ctl of tabs.querySelectorAll('button'))ctl.setAttribute('aria-pressed',String(ctl.dataset.category===key))
   show();d.scrollTop=0
  }
  categories.onchange=()=>filter(categories.value)
  if(sections.some(([name])=>name===current))categories.value=current
  tabs.append(categories)
  const add=(key,caption,count,mark)=>{
   const b=document.createElement('button')
   b.dataset.category=key;b.setAttribute('aria-pressed',String(current===key))
   b.title=caption;b.setAttribute('aria-label',caption)
   b.innerHTML=mark+'<span>'+caption+'</span><small>'+count+'</small>'
   b.onclick=()=>{
    categories.value='all'
    filter(current===key?'all':key)
   }
   tabs.append(b)
  }
  add('taken','撮った写真',captured+history.length,icon('camera',16))
  add('loved','お気に入り',[...book.values()].filter(p=>p.loved).length,icon('heart',16))
  function show(){
   grid.replaceChildren()
   const keep=current==='taken'||current==='loved'
   const groups=keep?[[current,[...catalog,...history].filter(e=>seen(e)&&(current==='taken'||book.get(e.id).loved))]]:
    current==='all'?sections.slice().sort((a,b)=>Number(b[1].some(seen))-Number(a[1].some(seen))):sections.filter(([name])=>name===current)
   for(const [name,items] of groups){
    const photos=items.filter(seen).sort(byDate)
    if(!keep){
     const h=document.createElement('h3')
     h.innerHTML='<span>'+name+'</span>　<small>'+photos.length+' / '+items.length+'</small>'
     grid.append(h)
    }else if(!photos.length){
     const p=document.createElement('p')
     p.textContent=current==='taken'?'写真を登録するとここに並びます。':'写真のハートを押すとここに並びます。'
     grid.append(p)
    }
    for(const entry of photos){
     const b=document.createElement('button'),photo=book.get(entry.id)
     b.dataset.photo=entry.id
     b.innerHTML='<img alt="" loading="lazy" decoding="async"><span>'+(entry.rare?icon('star',13)+' ':'')+entry.name+'</span>'+
      (photo.loved?'<i>'+icon('heart',15)+'</i>':'')
     b.querySelector('img').src=photo.image
     b.onclick=()=>{scroll=d.scrollTop;entryPage(entry)}
     grid.append(b)
    }
    for(const e of items.filter(e=>!seen(e))){
     const card=document.createElement('div')
     card.className='unseen';card.setAttribute('aria-label','未撮影')
     card.innerHTML=FieldSilhouette(e.id,44)+'<small>'+(e.rare?icon('star',13)+' ':'')+label(e)+'</small>'
     grid.append(card)
    }
   }
  }
  show()
  d.scrollTop=scroll
 }
 draw()
}
