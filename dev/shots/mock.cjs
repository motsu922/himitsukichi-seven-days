// Proposal pictures: the running game with the proposed panels drawn over it.
const {chromium,fs,out,say,log,page,start,snap,step,cut}=require('./lib.cjs')
const css=`
.mk *{box-sizing:border-box}
.mkShelf{background:#ebe7d6!important;backdrop-filter:none!important;display:block!important;padding:9px!important;max-height:none!important}
.mkShelf .big{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-bottom:7px}
.mkShelf .big button{min-height:96px!important;flex-direction:column!important;gap:3px!important;font-size:18px!important;font-weight:800;border-radius:16px!important}
.mkShelf .big small{font-size:12px;font-weight:600;opacity:.85;letter-spacing:0}
.mkShelf .big .m{background:#ffbf54!important;color:#4a2e0c!important}
.mkShelf .big .a{background:#24584a!important;color:#fffbed!important}
.mkShelf .big svg{width:30px!important;height:30px!important}
.mkShelf .sm{display:grid;grid-template-columns:repeat(4,1fr);gap:5px}
.mkShelf .sm button{min-height:50px!important;font-size:11.5px!important;letter-spacing:0!important;white-space:nowrap}
.mkMake{position:fixed;inset:66px 8px 10px;z-index:60;border-radius:24px;background:#fbf6e4;color:#223e35;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 10px 40px #0a1f1980}
.mkMake header{display:flex;align-items:center;gap:8px;padding:12px 14px 8px}
.mkMake header b{font-size:22px;flex:1}
.mkMake .x{width:38px;height:38px;border-radius:50%;background:#e9e6d3;display:grid;place-items:center}
.mkStock{display:flex;gap:6px;padding:0 14px 8px;font-size:13px;font-weight:700}
.mkStock span{display:flex;align-items:center;gap:4px;background:#efe7cf;border-radius:99px;padding:4px 11px 4px 7px}
.mkTabs{display:grid;grid-template-columns:repeat(5,1fr);gap:3px;margin:0 12px 8px;background:#eae5d0;padding:4px;border-radius:15px}
.mkTabs i{font-style:normal;text-align:center;padding:9px 0;border-radius:12px;font-weight:700;font-size:13.5px;white-space:nowrap}
.mkTabs .on{background:#215444;color:#fff}
.mkGrid{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;padding:2px 12px;flex:1;overflow:hidden;align-content:start}
.mkCard{background:#fffef7;border:1.5px solid #dfdac3;border-radius:15px;padding:6px 4px 8px;text-align:center;position:relative;display:flex;flex-direction:column;align-items:center;gap:3px}
.mkCard .p{height:62px;width:100%;display:grid;place-items:center}
.mkCard .p img,.mkCard .p svg{height:62px;width:auto;max-width:96%;object-fit:contain}
.mkCard b{font-size:13px;line-height:1.2;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis}
.mkCard small{font-size:12px;font-weight:700;color:#6a5434;display:flex;align-items:center;gap:3px}
.mkCard.no .p{filter:grayscale(.7);opacity:.5}
.mkCard.no small{color:#b3341f}
.mkCard.on{border:3px solid #2f7a5b;background:#e6f6e0;padding:4.5px 2.5px 6.5px}
.mkCard.own{border:2px dashed #d59a3a;background:#fff3d6}
.mkFoot{padding:12px 14px 14px;background:#fffdf3;border-top:1px solid #ddd6bd;box-shadow:0 -6px 18px #3a2f1018}
.mkFoot .t{display:flex;align-items:baseline;gap:8px;font-size:17px;font-weight:800}
.mkFoot .t small{font-size:12.5px;font-weight:600;color:#5d6752}
.mkNeed{display:flex;align-items:center;gap:6px;font-weight:700;font-size:14px;margin:6px 0 9px}
.mkNeed em{font-style:normal;color:#b3341f}
.mkNeed .ok{color:#2b7a55}
.mkGo{display:flex;align-items:center;justify-content:center;gap:7px;width:100%;min-height:52px;border-radius:16px;background:#ffbf54;color:#46300f;font-size:17px;font-weight:800;box-shadow:0 3px 0 #dd922c}
.mkGo.g{background:#215444;color:#fff;box-shadow:0 3px 0 #123a2e}
.mkBar{position:fixed;left:8px;right:8px;bottom:10px;z-index:60;background:#fbf6e4;color:#223e35;border-radius:22px;padding:13px;box-shadow:0 8px 30px #0a1f1970}
.mkBtns{display:grid;gap:7px;margin:9px 0 10px}
.mkBtns button{min-height:64px;border-radius:14px;background:#ebe8d7;color:#223e35;font-weight:700;font-size:13px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px}
.mkBtns .r{background:#fae1cf;color:#a63c26}
.mkTop{position:fixed;left:10px;top:10px;z-index:60;display:flex;gap:6px;align-items:center;background:#fbf6e4;color:#223e35;border-radius:18px;padding:8px 14px 8px 8px;font-weight:800;font-size:16px}
.mkTop span{width:32px;height:32px;border-radius:50%;background:#e4e0cc;display:grid;place-items:center}
.mkHint{position:fixed;left:50%;transform:translateX(-50%);z-index:60;background:#10352bea;color:#fff;font-weight:700;font-size:13.5px;border-radius:99px;padding:8px 16px;white-space:nowrap}
.mkStow{display:flex;gap:6px;align-items:center;font-size:12.5px;font-weight:700;margin-bottom:10px}
.mkStow .c{border-radius:12px;background:#e4efe0;padding:4px 9px;display:flex;gap:4px;align-items:center;min-height:42px}
.mkStow img{height:34px}
`
const lib=`
window.mk={
 ic:(d,n=24)=>'<svg width="'+n+'" height="'+n+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>',
 move:'M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3',
 turn:'M20 5v6h-6M20 11a8 8 0 10-2 7',copy:'M8 8h13v13H8ZM4 16H3V3h13v1',box:'M3 8h18v13H3ZM2 4h20v4H2ZM9 12h6',x:'M6 6l12 12M18 6 6 18',back:'M15 5l-7 7 7 7',
 brush:'M4 20c4 0 6-1 6-4a3 3 0 00-5-2c-2 2 0 4-3 6M10 14 20 4',ruler:'M3 17 17 3l4 4L7 21ZM7 13l2 2m1-5 2 2m1-5 2 2',
 add(html,cls){const d=document.createElement('div');d.className='mk '+cls;d.innerHTML=html;document.body.append(d);return d},
 clear(){document.querySelectorAll('.mk').forEach(e=>e.remove())}
}`
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--ignore-gpu-blocklist']})
 const p=await page(b,390,844)
 await start(p,{wood:12,lumber:6,stone:4})
 await p.evaluate(()=>{ // a table and chair that already stand in the camp
  const plan=Layout.initial(s),{pieces}=Layout.diningLesson(s,plan)
  s.layout=[...plan,...pieces.map(q=>({...q,woodPaid:Layout.woodFor(q,s)}))];s.woodVersion=2;s.salvage={...s.salvage,radio:1};save();hud();world.set(area,s)
 })
 await p.addStyleTag({content:css});await p.evaluate(lib)
 p.setDefaultTimeout(45000);const edit=a=>p.evaluate(a=>{const e=document.querySelector('#designer [data-edit="'+a+'"]');if(e&&!e.hidden&&!e.disabled)e.click()},a).then(()=>p.waitForTimeout(250))
 const plot=async(x,y)=>{const r=await p.locator('#plot').boundingBox();await p.touchscreen.tap(r.x+r.width*x,r.y+r.height*y);await p.waitForTimeout(400)}
 const nav=async a=>{await p.locator('#campDock [data-group=build]').tap();await p.waitForTimeout(300);if(a){await p.locator('#campShelf [data-a='+a+']').tap();await p.waitForTimeout(1200)}}
 // --- today
 await nav();await snap(p,'now-1')
 await p.locator('#campShelf [data-a=layout]').tap();await p.waitForTimeout(1500);await edit('group2');await snap(p,'now-2')
 // Catalogue pictures, taken from the game's own cards.
 await edit('group0');await p.waitForTimeout(1500)
 await p.evaluate(()=>{mk.pic={};document.querySelectorAll('#buildItems [data-kind]').forEach(e=>{const t=e.dataset.kind;mk.pic[t]=(['table','bench','chest','stool','campChair','armchair','roundTable','lowTable','longTable'].includes(t)||Layout.spa[t])&&world.thumbnail(t)?'<img src="'+world.thumbnail(t)+'">':e.querySelector('i').innerHTML})})
 await edit('group2')
 await p.locator('#buildItems [data-kind=table]').tap();await p.waitForTimeout(300);await plot(.76,.3);await snap(p,'now-3')
 await edit('undo')
 // short of planks
 await p.locator('#buildItems [data-kind=campDiner]').scrollIntoViewIfNeeded();await p.locator('#buildItems [data-kind=campDiner]').tap();await p.waitForTimeout(500);await snap(p,'now-5')
 await edit('endBrush');await edit('placed')
 await p.locator('#buildItems [data-kind=table]').tap();await p.waitForTimeout(400);await snap(p,'now-4')
 await edit('cancel');await p.waitForTimeout(800)
 // --- A1
 await nav()
 await p.evaluate(()=>{const t=document.getElementById('campShelf');t.classList.add('mkShelf');const B=(c,i,a,b)=>'<button class="'+c+'">'+i+a+(b?'<small>'+b+'</small>':'')+'</button>'
  t.innerHTML='<div class="big">'+B('m',icon('hammer',30),'作る','家具・建物・素材')+B('a',mk.ic(mk.move,30),'並べ替え','動かす・回す・片付ける')+'</div><div class="sm">'+B('',icon('steps',21),'整地・階段')+B('',icon('trail',21),'道・手すり')+B('',icon('pack',21),'発見品')+B('',icon('pin',21),'拠点管理')+'</div>'})
 await snap(p,'a-1')
 await p.evaluate(()=>CampNav.close())
 // --- A2 / A5
 const make=sel=>p.evaluate(sel=>{mk.clear();const A=Pictos.art,L=s.lumber
  const W=t=>Layout.woodFor({type:t},s),N=t=>Layout.catalog[t][0]
  const card=t=>{const n=W(t),no=n>L;return '<div class="mkCard'+(no?' no':'')+(t===sel?' on':'')+'"><div class="p">'+(mk.pic[t]||'')+'</div><b>'+N(t)+'</b><small>'+A('lumber',17)+(no?'あと'+(n-L):n)+'</small></div>'}
  const types=['stool','table','campChair','armchair','roundTable','campDiner','bench','chest','longTable','jarShelf','lowTable'].sort((a,b)=>W(a)-W(b))
  const n=W(sel),short=n-L,min=Game.durationText(Layout.assemblyMinutes({type:sel}))
  const own='<div class="mkCard own"><div class="p">'+mk.ic(mk.ruler,38)+'</div><b>自分で設計</b><small>オリジナル家具</small></div>'
  mk.add('<header>'+icon('hammer',24)+'<b>作る</b><span class="x">'+mk.ic(mk.x,20)+'</span></header>'+
   '<div class="mkStock"><span>'+A('wood',20)+'丸太 '+s.wood+'</span><span>'+A('lumber',20)+'板材 '+L+'</span><span>'+A('stone',20)+'石 '+s.stone+'</span></div>'+
   '<div class="mkTabs"><i class="on">家具</i><i>建物</i><i>くつろぎ</i><i>飾り</i><i>素材</i></div>'+
   '<div class="mkGrid">'+types.slice(0,8).map(card).join('')+own+types.slice(8).map(card).join('')+'</div>'+
   '<div class="mkFoot"><div class="t">'+N(sel)+'<small>組み立て '+min+'</small></div><div class="mkNeed">'+A('lumber',20)+'板材 '+L+' / '+n+(short>0?'　<em>あと'+short+'束足りない</em>':'　<span class="ok">材料はそろっています</span>')+'</div>'+
   (short>0?'<div class="mkGo g">'+A('wood',22)+'丸太から板材を'+short+'束作る</div>':'<div class="mkGo">置く場所を選ぶ '+icon('next',20)+'</div>')+'</div>','mkMake')},sel)
 await p.addStyleTag({content:'body:has(.mkMake) #tempoRoot{visibility:hidden!important}'});await make('table');await snap(p,'a-2')
 await make('campDiner');await snap(p,'a-5')
 await p.evaluate(()=>mk.clear())
 // --- A3
 await nav('layout');await edit('group2');await p.locator('#buildItems [data-kind=table]').tap();await p.waitForTimeout(300)
 await p.addStyleTag({content:'body.mkPlace #designer :is(.buildShelf,.buildSub,.buildBar,.buildHeader),body.mkPlace #tempoRoot{visibility:hidden!important}'})
 await plot(.76,.3)
 await p.evaluate(()=>{document.body.classList.add('mkPlace');const A=Pictos.art
  mk.add('<span>'+mk.ic(mk.back,20)+'</span>置く場所を選ぶ','mkTop');const r=document.getElementById('plot').getBoundingClientRect();mk.add('指でずらせます','mkHint').style.top=(r.bottom+12)+'px'
  mk.add('<div class="mkFoot" style="all:unset"><div class="t">テーブル<small>組み立て 30分　板材 5束</small></div></div><div class="mkBtns" style="grid-template-columns:repeat(3,1fr)"><button>'+mk.ic(mk.turn)+'回す</button><button>'+mk.ic(mk.copy)+'もう1つ置く</button><button>'+mk.ic(mk.x)+'やめる</button></div><div class="mkGo">'+icon('hammer',22)+'ここに作る（30分）</div>','mkBar')})
 await snap(p,'a-3')
 await p.evaluate(()=>{mk.clear();document.body.classList.remove('mkPlace')})
 await edit('undo');await edit('placed');await p.locator('#buildItems [data-kind=table]').tap();await p.waitForTimeout(300)
 // --- A4
 await p.evaluate(()=>{document.body.classList.add('mkPlace')
  mk.add('<span>'+mk.ic(mk.back,20)+'</span>並べ替え','mkTop');const r=document.getElementById('plot').getBoundingClientRect();mk.add('物をタップして、指で動かす','mkHint').style.top=(r.bottom+12)+'px'
  mk.add('<div class="mkFoot" style="all:unset"><div class="t">テーブル<small>1.5 × 1 m</small></div></div><div class="mkBtns" style="grid-template-columns:repeat(3,1fr)"><button>'+mk.ic(mk.turn)+'回す</button><button>'+mk.ic(mk.brush)+'色</button><button class="r">'+mk.ic(mk.box)+'片付ける<small style="font-size:11px;margin-top:-2px">板材 +5</small></button></div><div class="mkStow">しまってある物<div class="c"><img src="'+world.thumbnail('radio')+'">ラジオ 1</div></div><div class="mkGo">'+icon('check',22)+'これで決定</div>','mkBar')})
 await snap(p,'a-4')
 await p.evaluate(()=>{mk.clear();document.body.classList.remove('mkPlace')});await edit('cancel');await p.waitForTimeout(800)
 // --- B
 await nav()
 await p.evaluate(()=>{const t=document.getElementById('campShelf');t.innerHTML=[['',icon('hammer',21),'家具を作る'],['',icon('home',21),'建物を建てる'],['',icon('axe',21),'素材を加工'],['',mk.ic(mk.ruler,21),'自分で設計'],['',mk.ic(mk.move,21),'並べ替え'],['',icon('steps',21),'整地・階段'],['',icon('trail',21),'道・手すり'],['',icon('pack',21),'発見品'],['',icon('pin',21),'拠点管理']].map(([c,i,n],k)=>'<button'+(k<4?' style="background:#ffdf9b"':k===4?' style="background:#cfe6d3"':'')+'>'+i+'<span>'+n+'</span></button>').join('')})
 await snap(p,'b-1')
 await p.evaluate(()=>CampNav.close())
 await nav('layout');await edit('group2');await p.locator('#buildItems [data-kind=table]').tap()
 await p.addStyleTag({content:'body.mkB #designer :is(.buildTabs,.buildFilters,.buildExtras){display:none!important}body.mkB #designer .buildBrand{grid-column:1/-1!important;justify-content:start!important}body.mkB #designer .buildBrand>b{display:block!important;font-size:16px!important}'})
 await p.evaluate(()=>{document.body.classList.add('mkB');document.querySelector('.buildBrand b').textContent='家具を作る';const v=document.querySelector('[data-edit=save]');v.querySelector('span').firstChild.textContent='作る';window.dispatchEvent(new Event('resize'))})
 await p.waitForTimeout(500);await plot(.76,.3)
 await p.evaluate(()=>{document.querySelector('[data-edit=save] span').firstChild.textContent='作る'})
 await snap(p,'b-2')
 // --- side by side, with captions large enough for a phone
 const url=n=>'data:image/png;base64,'+fs.readFileSync(out+'/'+n+'.png').toString('base64')
 const c=await (await b.newContext({viewport:{width:1080,height:1320},deviceScaleFactor:1})).newPage()
 const board=async(file,title,items)=>{
  await c.setContent('<style>*{box-sizing:border-box;margin:0}body{font-family:"Noto Sans CJK JP",sans-serif;background:#f4efdf;color:#1f3a31;padding:30px 30px 34px;width:1080px}h1{font-size:42px;margin-bottom:20px;line-height:1.3}.r{display:grid;grid-template-columns:1fr 1fr;gap:30px}.c b{display:inline-block;font-size:30px;border-radius:99px;padding:6px 26px;margin-bottom:12px}.c p{font-size:29px;line-height:1.45;font-weight:600;margin-top:14px;min-height:84px}.c img{width:100%;border-radius:30px;display:block;border:4px solid #c9c2a8}.now b{background:#d8d3c0}.new b{background:#215444;color:#fff}.new img{border-color:#2f7a5b}</style><h1>'+title+'</h1><div class="r">'+items.map(([k,l,n,t])=>'<div class="c '+k+'"><b>'+l+'</b><img src="'+url(n)+'"><p>'+t+'</p></div>').join('')+'</div>')
  await c.waitForTimeout(300);await c.screenshot({path:out+'/'+file+'.png',fullPage:true});say('board '+file)
 }
 const A='直したあと（案A）'
 await board('build-a1-menu','① 建築メニューの入口',[['now','今','now-1','家具やシェルターを作る入口がなく、「レイアウト編集」の奥にある'],['new',A,'a-1','「作る」と「並べ替え」を最初に分ける']])
 await board('build-a2-make','② 作る物を選ぶ',[['now','今','now-2','地図の下の細い列を横に送って探す'],['new',A,'a-2','一覧から選ぶ。足りない材料は「あと◯」と出る']])
 await board('build-a3-place','③ 置く',[['now','今','now-3','「保存」を押すと組み立てが始まる'],['new',A,'a-3','「ここに作る（30分）」で、何が起きるか分かる']])
 await board('build-a4-arrange','④ 並べ替え',[['now','今','now-4','作る物の一覧と同じ画面で、ボタンは絵だけ'],['new',A,'a-4','今ある物だけの画面。ボタンに名前を付ける']])
 await board('build-a5-short','⑤ 材料が足りないとき',[['now','今','now-5','別の「素材を加工」へ移って作り、また探し直す'],['new',A,'a-5','その場で丸太から板材を作れる']])
 await board('build-b','案B：種類から直接選ぶ',[['new','入口','b-1','作る物の種類をメニューに全部並べる'],['new','作る画面','b-2','画面は今のまま、余分なタブだけ外す']])
 await b.close();fs.writeFileSync(out+'/log-mock.txt',log.join('\n'))
})().catch(e=>{say('CRASH '+e.stack);fs.writeFileSync(out+'/log-mock.txt',log.join('\n'));process.exit(1)})
