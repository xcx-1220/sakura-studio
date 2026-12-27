// Regenerate the offline sample using the shipped styles. No user preferences or embedded client files.
'use strict'
const fs=require('node:fs'),path=require('node:path')
const {design}=require('../src/Design.cjs')
const output=path.join(__dirname,'output','花笺细节.html')
fs.mkdirSync(path.dirname(output),{recursive:true})
const paper=design({night:true}).data
const themes=[{},{theme:1},{lite:true},{theme:1,lite:true},{effects:0},{effects:0,theme:1}].map((config,i)=>{
 const css=design({...config,night:true}).style.replaceAll('--sx-peak:0.55','--sx-peak:var(--preview-peak,.55)')
   .replaceAll('--sx-rest:0.231','--sx-rest:calc(var(--preview-peak,.55) * .42)')
 return '<style id="look'+i+'" media="'+(i?'not all':'all')+'">'+css+'</style>'
}).join('\n')
const strengths=['关闭','轻柔','标准','华丽']
const steps=['低','中','高','超高','Max','Ultra','持续']
const glyph={
 flower:'M12 12C-2 9 6-2 12 6C18-2 26 9 12 12C26 15 18 26 12 18C6 26-2 15 12 12ZM10.5 12a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0',
 new:'M5 4h7M5 4Q3 4 3 6v13q0 2 2 2h13q2 0 2-2v-7M10 14l1-4 8-8 3 3-8 8-4 1',
 search:'M18 10a8 8 0 1 0-16 0a8 8 0 1 0 16 0M16 16l6 6',
 library:'M4 4v16M8 4v16M13 5l3-1 5 15-3 1z',dots:'M4 4a8 8 0 1 1 1 14L2 20l1-5A8 8 0 0 1 4 4ZM8 11h.2M12 11h.2M16 11h.2',
 clock:'M21 12a9 9 0 1 0-18 0 9 9 0 1 0 18 0M12 7v5l4 2',chat:'M4 4h16v13H9l-5 4V4',
 settings:'M3 7h5m4 0h9M3 17h10m4 0h4M8 5h4v4H8zM13 15h4v4h-4z',
 profile:'M16 8a4 4 0 1 0-8 0 4 4 0 1 0 8 0M4 21v-1a8 6 0 0 1 16 0v1',
 down:'M6 9l6 6 6-6',fast:'M14 2 4 14h7l-1 8 10-12h-7z',check:'M4 12l5 5L20 6',up:'M5 12l7-7 7 7M12 5v15',
 plus:'M5 12h14M12 5v14',file:'M6 3h8l5 5v13H6zM14 3v6h5M9 13h7M9 17h5',
 more:'M5 12a.7 .7 0 1 0 1.4 0A.7 .7 0 1 0 5 12M11.3 12a.7 .7 0 1 0 1.4 0A.7 .7 0 1 0 11.3 12M17.6 12a.7 .7 0 1 0 1.4 0A.7 .7 0 1 0 17.6 12',
 close:'M6 6l12 12M18 6L6 18',swatch:'M4 4h6v14a3 3 0 0 1-6 0ZM10 10l5-5 4 4-10 11M13 15h8v6H7M7 17h.1',
 walk:'M3 18q5-9 10-14l8 14ZM8 10l3 3 4-3M3 21h18M4 4a1.4 1.4 0 1 0 2.8 0A1.4 1.4 0 1 0 4 4'
}
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="'+glyph[k]+'"/></svg>'
const nav=(key,title)=>'<button class="relative" data-sidebar-destination data-sidebar-cycle-item data-page="'+key+'">'+icon(key)+title+'</button>'
const threads=[['chat','春日随笔'],['swatch','窗边色卡'],['walk','周末散步']]
const chats=threads.map(([key,title])=>'<div class="thread" data-sidebar-chatgpt-conversation-key="'+key+'"><div data-sidebar-active-conversation="false"><button data-sidebar-cycle-item class="sidebar-item relative" data-page="'+key+'">'+icon('chat')+title+'</button></div></div>').join('')
const destinations=threads.map(([key,title])=>'<button role="menuitemradio" data-jump="'+key+'" aria-checked=false>'+icon(key)+title+icon('check')+'</button>').join('')
const examples=['春日色卡.png','窗边草图.png','出门清单.txt']
const files=examples.map((name,i)=>'<button role="menuitem" data-attach="'+i+'">'+icon(['swatch','walk','file'][i])+name+'</button>').join('')
function interact(){
 const $=id=>document.getElementById(id),all=sel=>Array.from(document.querySelectorAll(sel))
 const panel=$('picker'),model=$('model'),range=$('power'),track=$('rail')
 const pages=all('[data-sample]')
 const labels=all('[data-level]'),names=labels.map(b=>b.textContent)
 const looks=all('[data-look]')
 const strengthName=$('strengthName'),demoLite=$('demoLite'),levelOptions=all('[data-option-id]')
 const status=$('motionStatus')
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),forced=matchMedia('(forced-colors: active)')
 let level=1
 const changeLook=()=>{
   const chosen=looks.find(b=>b.getAttribute('aria-pressed')==='true').dataset.look
   document.documentElement.dataset.theme=chosen==='night'?'dark':'light'
   document.documentElement.style.setProperty('--preview-peak',[0,.55,.76,.98][level])
   const light=$('lite').checked,idx=Number(chosen==='cream')+(light?2:level===0?4:0)
   for(let i=0;i<6;i++)$('look'+i).media=i===idx?'all':'not all'
   demoLite.checked=light
   status.textContent=forced.matches?'系统强制颜色已开启，主题外观已暂停。':reduced.matches?'系统已减少动态效果，预览保留静态配色。':
     light?'轻量模式暂停动效和柔焦，关闭后恢复所选强度。':
     level===0?'动效已关闭，保留配色和柔焦。':'试试切换会话或打开菜单。强度只影响这次预览。'
 }
 reduced.onchange=forced.onchange=changeLook
 const box=document.querySelector('textarea'),drafts=new Map(),popups=all('[data-trigger]')
 const main=document.querySelector('main')
 let current,attachment='',lastChat='chat'
 function closeMenus(restore=false){
   for(const el of popups){
    if(el.hidden)continue
    const trigger=$(el.dataset.trigger)
    el.hidden=true;el.dataset.state='closed'
    trigger.setAttribute('aria-expanded','false')
    if(restore)trigger.focus({preventScroll:true})
   }
 }
 function showMenu(el,keyboard=false){
   closeMenus();open(false)
   el.hidden=false;el.dataset.state='open'
   $(el.dataset.trigger).setAttribute('aria-expanded','true')
   if(el.id==='levelMenu')el.scrollIntoView({block:'nearest',inline:'nearest'})
   if(keyboard)(el.querySelector('[aria-checked=true],[aria-selected=true]')||el.querySelector('button')).focus({preventScroll:true})
 }
 function attach(name){
   attachment=name
   $('filePill').hidden=!name;$('filename').textContent=name
 }
 function choosePage(page){
   closeMenus();open(false)
   if(current===page)return
   if(current)drafts.set(current,{text:box.value,attachment,scroll:$('pages').scrollTop})
   all('[data-page]').forEach(b=>{
    const active=b.dataset.page===page
    b.setAttribute('aria-current',active?'page':'false')
    if(b.parentElement.hasAttribute('data-sidebar-active-conversation'))b.parentElement.dataset.sidebarActiveConversation=active
   })
   all('[data-jump][role=menuitemradio]').forEach(b=>b.setAttribute('aria-checked',String(b.dataset.jump===page)))
   const selected=pages.find(s=>s.dataset.sample===page)
   selected.hidden=false
   main.toggleAttribute('data-profile-scroll',page==='profile')
   main.classList.toggle('messaging-root',page==='dots')
   $('pages').replaceChildren(selected)
   const title=$('title').cloneNode(false)
   title.textContent=document.querySelector('[data-page="'+page+'"]').textContent
   $('title').replaceWith(title)
   $('conversation').hidden=!['chat','new','swatch','walk'].includes(page)
   if(!$('conversation').hidden)lastChat=page
   const stored=drafts.get(page)
   box.value=stored?.text||'';attach(stored?.attachment||'')
   $('pages').scrollTop=stored?.scroll||0
   current=page
 }
 function open(value){
   if(value)closeMenus()
   panel.hidden=!value
   model.setAttribute('aria-expanded',String(value))
   if(value)list(false)
 }
 function list(value){
   $('models').hidden=!value;$('powers').hidden=value
   panel.dataset.modelPickerView=value?'advanced':'simple'
 }
 function adjust(){
   const i=Number(range.value),label=names[i],fast=$('speed').getAttribute('aria-checked')==='true'
   $('effort').textContent=label
   $('current').textContent=label+(fast?' · Fast':'')
   range.setAttribute('aria-valuetext',label)
   const persistent=i===names.length-1
   $('effort').dataset.orbit=persistent
   $('fastFlag').dataset.fastModeEnabled=fast
   track.dataset.fastMode=fast;track.dataset.highlighted=i===names.length-2
   track.dataset.lenses=persistent;$('visual').dataset.joined=persistent
   track.style.setProperty('--at',5+i*90/(names.length-1)+'%')
   all('.Tick-preview').forEach((t,j)=>t.dataset.selected=j<=i)
   labels.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
 }
 all('[data-page]').forEach(b=>b.onclick=()=>choosePage(b.dataset.page))
 for(const popup of popups){
   const b=$(popup.dataset.trigger)
   b.onclick=e=>popup.hidden?showMenu(popup,e.detail===0):closeMenus(true)
   b.onkeydown=e=>{
     if(e.key==='ArrowDown'||e.key==='ArrowUp'){
       e.preventDefault();showMenu(popup,true)
       if(e.key==='ArrowUp')Array.from(popup.querySelectorAll('button')).at(-1).focus()
     }
   }
   popup.onkeydown=e=>{
    if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return
    e.preventDefault()
    const items=Array.from(popup.querySelectorAll('button:enabled')),n=items.length
    const i=items.indexOf(document.activeElement)
    const index=e.key==='Home'?0:e.key==='End'?n-1:(i+(e.key==='ArrowDown'?1:-1)+n)%n
    items[index].focus({preventScroll:true})
    if(popup.scrollHeight>popup.clientHeight)items[index].scrollIntoView({block:'nearest'})
   }
 }
 levelOptions.forEach((el,i)=>{
   el.onfocus=()=>levelOptions.forEach(b=>b.toggleAttribute('data-highlight',b===el))
   el.onblur=()=>el.removeAttribute('data-highlight')
   el.onclick=()=>{
     level=i
     levelOptions.forEach(b=>b.setAttribute('aria-selected',String(b===el)))
     strengthName.textContent=el.textContent
     closeMenus(true);changeLook()
   }
 })
 demoLite.onchange=()=>{$('lite').checked=demoLite.checked;changeLook()}
 all('[data-library-card]').forEach(b=>b.onclick=()=>{
   choosePage(lastChat);attach(b.dataset.filename);box.focus()
 })
 const tabs=all('[data-shelf]'),shelves=all('[data-collection]')
 function showShelf(selected){
   tabs.forEach(b=>{b.setAttribute('aria-selected',String(b===selected));b.tabIndex=b===selected?0:-1})
   shelves.forEach(el=>el.hidden=el.dataset.collection!==selected.dataset.shelf)
 }
 tabs.forEach((b,i)=>{
   b.onclick=()=>showShelf(b)
   b.onkeydown=e=>{
     if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
       e.preventDefault()
       const next=tabs[(i+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length]
       showShelf(next);next.focus()
     }
   }
 })
 all('[data-jump]').forEach(b=>b.onclick=()=>{
   choosePage(b.dataset.jump)
   if(b.dataset.jump==='search')$('query').focus()
   else if(b.closest('[role=menu]'))$('more').focus({preventScroll:true})
 })
 all('[data-attach]').forEach(b=>b.onclick=()=>{attach(b.textContent);closeMenus();box.focus()})
 $('filePill').onclick=()=>{attach('');box.focus()}
 const resultPage=pages.find(p=>p.dataset.sample==='search')
 const filters=all('[data-filter]'),matches=all('[data-hit]'),query=$('query'),empty=$('noMatches')
 function filter(){
   const category=filters.find(b=>b.getAttribute('aria-selected')==='true').dataset.filter
   const word=query.value.trim().toLowerCase()
   let first=true
   for(const row of matches){
    row.hidden=(category!=='all'&&row.dataset.hit!==category)||!row.textContent.toLowerCase().includes(word)
    row.dataset.selected=String(!row.hidden&&first)
    row.setAttribute('aria-selected',row.dataset.selected)
    if(!row.hidden)first=false
   }
   empty.hidden=!first
 }
 filters.forEach(b=>b.onclick=()=>{filters.forEach(t=>t.setAttribute('aria-selected',String(t===b)));filter()})
 query.oninput=filter
 query.onkeydown=e=>{
   if(e.isComposing)return
   const rows=matches.filter(b=>!b.hidden)
   if(!rows.length)return
   const i=rows.findIndex(b=>b.dataset.selected==='true')
   if(e.key==='Enter')return rows[i]?.click()
   if(e.key!=='ArrowDown'&&e.key!=='ArrowUp')return
   e.preventDefault()
   const next=rows[(i+(e.key==='ArrowDown'?1:-1)+rows.length)%rows.length]
   rows.forEach(b=>{b.dataset.selected=String(b===next);b.setAttribute('aria-selected',b.dataset.selected)})
   if(resultPage.isConnected)next.scrollIntoView({block:'nearest'})
 }
 filter()
 looks.forEach(b=>b.onclick=()=>{
   looks.forEach(el=>el.setAttribute('aria-pressed',String(b===el)))
   changeLook()
 })
 $('lite').onchange=changeLook
 all('[data-home-suggestion-id]').forEach(b=>b.onclick=()=>{
   const input=document.querySelector('textarea')
   if(!input.value)input.value=b.textContent
   input.focus()
 })
 labels.forEach(b=>b.onclick=()=>{range.value=b.dataset.level;adjust()})
 model.onclick=()=>open(panel.hidden)
 $('label').onclick=()=>list(true)
 $('back').onclick=()=>list(false)
 all('[data-model-selected]').forEach(b=>b.onclick=()=>{
   all('[data-model-selected]').forEach(n=>{n.dataset.modelSelected=n===b;n.setAttribute('aria-checked',String(n===b))})
   $('which').textContent=$('name').textContent=b.textContent
   list(false)
 })
 $('speed').onclick=()=>{
   $('speed').setAttribute('aria-checked',String($('speed').getAttribute('aria-checked')!=='true'))
   adjust()
 }
 range.oninput=adjust
 range.onpointerdown=()=>track.dataset.dragging='true'
 window.onpointerup=window.onpointercancel=range.onblur=()=>track.dataset.dragging='false'
 document.onkeydown=e=>{
   if(e.key==='Escape'){
    if(!panel.hidden){open(false);model.focus({preventScroll:true})}
    closeMenus(true)
   }
   if(e.key==='Tab'&&popups.some(p=>!p.hidden))closeMenus(true)
 }
 document.addEventListener('pointerdown',e=>{
   if(e.target.closest('.ribbon'))return
   if(!panel.contains(e.target)&&!model.contains(e.target))open(false)
   if(!e.target.closest('[data-trigger],[aria-haspopup]'))closeMenus()
 })
 choosePage('chat');changeLook();adjust();open(true)
 if(location.hash==='#max'){range.value=names.indexOf('Max');adjust()}
 if(location.hash==='#menu')showMenu($('threadMenu'))
 if(location.hash==='#plus')showMenu($('addMenu'))
 if(location.hash==='#search')choosePage('search')
 if(location.hash==='#settings')choosePage('settings')
 if(location.hash==='#chat')open(false)
}
fs.writeFileSync(output,`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src 'self' data: file:; style-src 'unsafe-inline'; script-src 'unsafe-inline'">
<title>花笺细节 · 离线主题预览</title>
<style>
*{box-sizing:border-box}body{margin:0;color:#57384a;font:15px/1.6 "Segoe UI","Microsoft YaHei UI",sans-serif}
button,input{font:inherit;color:inherit;accent-color:#a62f64}button{border:0;padding:0;background:none;cursor:pointer}button:focus-visible{outline:2px solid #a62f64;outline-offset:1px}
[hidden]{display:none!important}svg{width:18px;height:18px;vertical-align:middle;flex:none}
.ribbon,header,.tools,.line,.top,.sampleRow,.labelRow{display:flex;align-items:center;gap:12px}
.ribbon{flex-wrap:wrap;min-height:52px;padding:8px 24px;background:#fffafc;border-bottom:1px solid #ad527423;font-size:14px}
.ribbon strong{color:#922350}.ribbon svg{width:24px;height:24px;color:#bd3975}
.ribbon small{color:#79566a;font-size:13px;flex:auto}.ribbon label{display:flex;align-items:center;gap:5px;cursor:pointer}
.looks{display:flex;background:#efdae54f;border-radius:20px;padding:2px;gap:1px}.looks button{display:flex;align-items:center;gap:6px;padding:4px 10px;font-size:13px;border-radius:20px}
.looks button[aria-pressed=true]{background:var(--sx-paper);color:var(--sx-mark);box-shadow:0 1px 5px #8e416225}
.looks button::before{content:"";background:var(--tone);width:11px;height:11px;border-radius:50%;box-shadow:0 0 0 1px #96527544}
body{display:flex;flex-direction:column;height:max(100dvh,540px)}
.frame{display:grid;grid-template-columns:225px minmax(0,1fr);flex:1;min-height:0;grid-template-rows:minmax(0,1fr)}
aside{display:flex;flex-direction:column;padding:18px 14px;gap:4px;border-right:1px solid #bd397522;overflow:auto}
.thread,.thread>div{display:contents}.relative{position:relative}
aside h3{margin:0 12px 14px}aside button{display:flex;align-items:center;gap:12px;text-align:left;width:100%;min-height:40px;border-radius:11px;padding:7px 12px}
aside small{margin:24px 12px 4px;color:#775065}aside [data-page=settings]{margin-top:auto}
main{position:relative;display:flex;flex-direction:column;min-width:0}
header{padding:10px 28px;justify-content:space-between;font-weight:600;font-size:17px;position:relative;z-index:3}
#title{padding-bottom:3px}
.sheet{position:absolute;width:min(234px,92%);z-index:3;padding:7px;border-radius:17px;font-weight:400;font-size:14px;color:var(--sx-ink);box-shadow:0 10px 32px #57234320,0 0 0 1px var(--sx-line)}
.sheet [data-menu-section-label]{padding:6px 10px;font-size:12px}
.sheet button{display:flex;align-items:center;gap:12px;text-align:start;padding:9px 11px;border-radius:10px;width:100%}
.sheet button svg{flex:none;width:17px;height:17px}
.sheet [role=menuitemradio] svg:last-child{margin-left:auto;color:var(--sx-mark)}
.sheet [aria-checked=false] svg:last-child{visibility:hidden}
.sheet [role=separator]{border-top:1px solid;margin:5px 7px}
#threadMenu{right:24px;top:calc(100% - 4px)}
#addMenu{bottom:calc(100% + 12px);left:0}
#more,#plus{padding:5px;display:grid;place-items:center;width:34px;height:34px;border-radius:50%}
#more:hover,#plus:hover{background:var(--sx-hover)}
#more svg,#plus svg{width:21px;height:21px}
#filePill{display:flex;align-items:center;gap:8px;padding:6px 10px;background:var(--sx-card);font-size:13px;border-radius:12px;margin-bottom:8px}
#filePill svg:last-child{width:14px}
.palette{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:12px 0}
.palette span{display:flex;align-items:end;justify-content:center;height:78px;padding-bottom:8px;background:var(--swatch);color:#57384a;font-size:13px;border-radius:12px}
.answer table{border-collapse:collapse;width:100%}.answer :is(td,th){padding:7px 11px;text-align:left;border:1px solid var(--sx-line)}
.unified-search-surface{width:min(100%,620px);margin:4vh auto;padding:16px;border-radius:20px;box-shadow:0 0 0 1px var(--sx-line),0 9px 26px #57234312}
.searchBox{padding:8px 12px;gap:10px;border:1px solid var(--sx-line);border-radius:13px}
.searchBox:focus-within{border-color:var(--sx-mark)}
.searchBox input{width:100%;min-width:0;outline:0;background:none;border:0}
.result{width:100%;font-size:14px;padding:10px;border-radius:10px}
.result:hover{background-color:var(--sx-hover)}.result small{margin-left:auto}
#noMatches{font-size:14px;color:var(--sx-sub)}
#pages{flex:1;overflow:auto;min-height:0;padding:12px clamp(18px,5vw,100px) 24px}
section{width:min(100%,900px);margin:auto}
h2,h3,h4,p,blockquote{margin:0 0 12px}section h2{margin-top:18px;font-size:24px}h3{font-size:19px}small{color:#79566a}
[data-user-message-bubble]{margin:8px 0 25px auto;padding:12px 20px;width:fit-content;max-width:92%}
.answer{max-width:522px;width:calc(100% - 330px);min-width:315px}
.answer>div{padding:8px 4px 5px}.answer h3{font-size:18px}.answer p{text-wrap:pretty}
blockquote{padding:6px 12px;border-inline-start:3px solid;line-height:1.75}
[data-code-block]{margin-top:17px}[data-code-block] > :first-child{font-size:13px;padding:7px 16px}
pre{font:14px/1.7 Consolas,monospace;overflow:auto}pre span{color:#a04482}
#conversation{position:relative;width:min(90%,900px);margin:0 auto 32px}
.ComposerSurface-preview{border-radius:24px;padding:18px 20px 14px}
textarea{height:50px;width:100%;background:transparent;color:inherit;font:inherit;outline:none;border:0;resize:none}
textarea::placeholder{color:#80596d}.tools{gap:8px}.tools>div{margin-inline-start:auto}
.tools button,#label{display:flex;gap:8px;align-items:center;padding:5px 10px;font-size:14px;border-radius:10px}
.circle{width:34px;height:34px;display:grid;place-items:center;background:#bd3975;color:white;border-radius:100%}
#picker{position:absolute;right:0;bottom:calc(100% + 12px);width:min(316px,100%);padding:13px 14px 12px;filter:drop-shadow(0 7px 14px #7130441e)}
#picker small{font-size:12px}.top{justify-content:space-between}.top svg{width:17px;height:17px}
#fastFlag{display:flex;align-items:center;gap:4px;border-radius:9px;padding:3px 7px;font-size:13px}
#label{margin:0 auto;display:grid;gap:0}#effort{font-size:19px;font-weight:600}#name{font-size:13px}#label svg{width:14px;height:14px;margin-left:3px}
#rail{position:relative;display:block;margin:13px 11px 0;height:28px;--at:55%}
.Track-preview{position:absolute;inset:2px 0;overflow:hidden;border-radius:100px}
.Range-preview,.Field-preview{position:absolute;inset:0;overflow:hidden}
.Range-preview{transform:translateX(calc(var(--at) - 100%))}.Field-preview{transform:translateX(calc(100% - var(--at)))}
.Thumb-preview,.Tick-preview{position:absolute;left:var(--at);top:50%;width:28px;height:28px;border:.5px solid;border-radius:50%;transform:translate(-50%,-50%)}
.Tick-preview{width:4px;height:4px;background:currentColor;border:0}#power{position:absolute;top:0;left:calc(5% - 8px);width:calc(90% + 16px);height:100%;cursor:pointer;margin:0;opacity:0}
#rail:has(:focus-visible) .Thumb-preview{outline:2px solid var(--sx-mark)}
.efforts{display:grid;grid-template-columns:repeat(${steps.length},minmax(0,1fr));margin-top:6px;gap:1px}
.efforts button{font-size:12px;color:var(--sx-sub);border-radius:8px;min-height:26px;padding-inline:0}
.efforts button:is([aria-pressed=true],:hover){background:var(--sx-hover);color:var(--sx-mark)}
.efforts button[aria-pressed=true]{font-weight:650}
#models button{display:flex;align-items:center;gap:8px;width:100%;padding:7px 10px;border-radius:9px}
[data-model-selected] svg{margin-left:auto}[data-model-selected=false] svg{visibility:hidden}
.sampleRow,[data-settings-standard-rows] section,[data-home-suggestion-id],[data-library-card],[data-dot-link-card]{padding:14px 18px;border:1px solid #ad52742e;border-radius:15px;margin:10px 0}
.sampleRow{background:#fffafca8}.sampleRow span{margin-left:auto;font-size:13px;color:#79566a}
.tabs{display:flex;gap:22px;margin:14px 0}.tabs [role=tab]{padding:5px}
[data-library-column]{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
[data-settings-standard-rows] section{display:flex;justify-content:space-between}
[data-dot-link-card]{background:#fff7fbca;max-width:400px}
[data-sample=new]{text-align:center;height:100%;position:relative;overflow:hidden;padding-block-start:min(11vh,90px)}
[data-sample=new] .line{flex-wrap:wrap;justify-content:center;gap:10px}
[data-sample=new] [data-home-suggestion-id]{margin:0;font-size:14px}
html[data-theme=dark]{color-scheme:dark}
html[data-theme=dark] body{color:var(--sx-ink)}
html[data-theme=dark] :is(.ribbon,.sampleRow,[data-dot-link-card]){background-color:#302432ed}
html[data-theme=dark] :is(.ribbon strong,.ribbon svg,pre span){color:var(--sx-mark)}
html[data-theme=dark] :is(.sampleRow span,small){color:var(--sx-sub)}
html[data-theme=dark] textarea::placeholder{color:var(--sx-sub)}
html[data-theme=dark] .looks{background:#1c1724}
html[data-theme=dark] button:focus-visible{outline-color:var(--sx-mark)}
html[data-theme=dark] input{accent-color:var(--sx-mark)}
@media(max-width:1000px){.frame{grid-template-columns:174px minmax(0,1fr)}#pages{padding-inline:18px}.ribbon{gap:8px}}
.answer ol{padding-inline-start:1.55em;margin:8px 0 14px}
.answer li+li{margin-top:4px}.answer :is(p,li) code{padding:.1em .35em;font: .93em Consolas,monospace}
.answer kbd{font:inherit;font-size:.88em;padding:2px 6px;border:1px solid}
.answer [data-code-block]{min-width:0;max-width:100%}
.answer pre{max-width:100%;overflow-x:auto}
@media(max-width:875px){.answer{width:100%;max-width:100%}#pages{padding-top:0}}
@media(max-width:730px){
 .frame{display:flex;flex-direction:column}
 aside{flex:none;display:grid;grid-template-columns:repeat(5,1fr);gap:2px;padding:6px 9px}
 aside h3,aside small,aside svg{display:none}
 aside button{min-height:31px;justify-content:center;font-size:13px;white-space:nowrap;padding:3px}
 main{flex:1;min-height:0}
 .ribbon{padding:8px 12px;gap:5px}.ribbon small{margin-inline-start:auto;flex:none;font-size:12px}
 .ribbon label{margin-left:auto;font-size:13px}
 .looks{order:2}.looks button{padding:4px 9px}
 #conversation{margin-bottom:16px}.answer{width:100%;min-width:0}
 .tools button{gap:4px;padding:3px}#picker{right:0}
 header{padding:10px 19px}.ComposerSurface-preview{padding:10px 14px}textarea{height:40px}
}
@media(max-width:595px){
 .ribbon{display:grid;grid-template-columns:24px 1fr auto;padding:7px 12px}
 .ribbon small{grid-column:1/-1;grid-row:3;margin:0 auto}
 .ribbon label{grid-column:3;grid-row:1}.looks{grid-column:1/-1;grid-row:2;justify-content:space-evenly}
 .looks button{flex:1;justify-content:center}.ribbon svg{align-self:center}
}
@media(max-width:460px){.ribbon small{font-size:11px}#threadMenu{right:14px}.answer table{font-size:13px}.answer :is(td,th){padding:6px}}
@media(max-width:360px){.ribbon small{font-size:10px}.looks button{padding-inline:5px}.tools button{font-size:12px}#picker{padding-inline:8px}aside button{font-size:12px;padding:2px}#plus{width:25px}#model{gap:3px}}
@media(max-height:770px) and (max-width:595px){.ribbon small{display:none}.answer p{font-size:14px}}
[data-sample=settings],[data-sample=profile]{max-width:630px}
[data-sample=settings]{padding:18px}
[data-sample=settings] .contents{display:contents}
[data-sample=library]{max-width:720px}
[data-library-card]{text-align:start;background-color:var(--sx-card);min-width:0}
[data-library-item-title]{overflow-wrap:anywhere}
[data-library-card-artwork]{height:96px;border-radius:10px;margin-bottom:10px}
[data-library-card] small{display:block}
[data-settings-standard-rows] section{position:relative;align-items:center;gap:10px;background-color:var(--sx-card);min-height:62px}
#strength{display:flex;align-items:center;padding:5px 10px;gap:10px;color:var(--sx-mark);border-radius:10px}
#strength:is(:hover,[aria-expanded=true]){background:var(--sx-hover)}
#levelMenu{position:absolute;top:calc(100% - 1px);right:6px;width:min(180px,100%);padding:8px;z-index:5;border-radius:15px;box-shadow:0 7px 25px #57234325,0 0 0 1px var(--sx-line)}
#levelMenu [role=option]{display:flex;width:100%;align-items:center;padding:6px 12px;justify-content:space-between;border-radius:9px;font-size:14px}
#levelMenu [aria-selected=false] svg{visibility:hidden}
#levelMenu [role=option]:is(:hover,[data-highlight]){background-color:var(--menu-item-background-color,var(--sx-hover))}
[data-sample=settings] p{font-size:14px;color:var(--sx-sub);line-height:1.8}
#demoLite{accent-color:var(--sx-mark);width:18px;height:18px;margin-right:10px;cursor:pointer}
[data-profile-scroll] .sampleRow{width:100%}
@media(max-width:490px){[data-library-column]{gap:8px}[data-library-card]{padding:10px;margin-bottom:0;font-size:14px}[data-library-card-artwork]{height:60px}[data-settings-standard-rows] section{padding:10px 11px}}
@media(max-height:660px){
 .ribbon{min-height:40px;padding-block:5px}.ribbon small{display:none}
 #conversation{margin-bottom:10px}.ComposerSurface-preview{padding:9px 12px}textarea{height:32px}
 header{padding-block:5px}aside{padding-block:6px}aside small{margin-top:4px}aside h3{margin-bottom:4px}
 #threadMenu,#addMenu{max-height:calc(100dvh - 286px);overflow-y:auto;overscroll-behavior:contain}
 .sheet button{padding-block:5px}.sheet [data-menu-section-label]{padding-block:4px}.sheet [role=separator]{margin-block:3px}
 #pages{padding-bottom:10px}#pages h2{margin-top:4px;font-size:20px}
 [data-sample=settings]{padding:4px}
}
</style>
<style>${paper}</style>${themes}</head><body>
<div class="ribbon">${icon('flower')}<strong>花间画室 · 花笺</strong><small>离线示例 · 切换会话，试试右上角的 ··· 和输入框的 ＋</small>
<div class="looks" role="group" aria-label="预览配色"><button data-look="pink" aria-pressed=true style="--tone:#ee8db8">樱花粉</button><button data-look="cream" aria-pressed=false style="--tone:#ffefd9">奶油白</button><button data-look="night" aria-pressed=false style="--tone:#6f4b75">夜间</button></div>
<label><input type="checkbox" id="lite">轻量模式</label></div>
<div class="frame"><aside data-app-shell-leading-sidebar data-sidebar-navigation-root><h3>ChatGPT</h3>
${nav('new','新聊天')}${nav('search','搜索')}${nav('dots','Dots')}${nav('library','资料库')}${nav('clock','自动化')}
<small>会话</small>${chats}${nav('settings','设置')}${nav('profile','个人资料')}</aside>
<main data-app-shell-main-pane>
<header data-app-shell-main-titlebar=true><span id="title" data-thread-title></span>
<button id="more" aria-label="更多操作" aria-haspopup="menu" aria-controls="threadMenu" aria-expanded="false">${icon('more')}</button>
<div class="sheet" id="threadMenu" data-trigger="more" role="menu" aria-label="会话操作" data-side="bottom" data-state="closed" data-radix-menu-content hidden>
<div data-menu-section-label>切换会话</div>${destinations}<div role="separator"></div>
<button role="menuitem" data-jump="new">${icon('new')}新聊天</button>
<button role="menuitem" data-jump="search">${icon('search')}搜索会话</button>
<button role="menuitem" data-jump="settings">${icon('settings')}设置</button></div></header>
<div id="pages" data-scroll-root>
<section data-sample="chat">
<div data-user-message-bubble>想画窗边的春天，先从哪里开始？</div>
<div data-local-conversation-final-assistant=true class="answer"><div>
<h3>先画光落下来的地方。</h3>
<ol><li>用<strong>奶油白</strong>铺底，给窗框留一道亮边。</li><li>用樱花粉 <code>#FADBEA</code> 轻轻点出远处的花。</li></ol>
<blockquote>最后添两片落在桌上的花瓣。</blockquote>
<div data-code-block data-language="python"><div>Python</div><div data-code-block-source><pre><code><span>paper</span> = "#FFF2DD"
<span>petal</span> = "#FADBEA"
<span>ink</span>   = "#57384A"</code></pre></div></div>
</div></div></section>
<section data-sample="swatch" hidden>
<div data-user-message-bubble>窗边的光，适合用哪几种颜色？</div>
<div data-local-conversation-final-assistant=true class="answer"><div>
<h3>用三种浅色留住午后的光。</h3><p>先铺奶油白，再用樱花粉画花瓣，阴影里添一点浅藤紫。</p>
<div class="palette"><span style="--swatch:#ffdfec">樱花粉</span><span style="--swatch:#fff2dd">奶油白</span><span style="--swatch:#e4d9f4">浅藤紫</span></div>
<blockquote>窗框边缘留一条白线，让光透进来。</blockquote><p>涂得太深时，可以按 <kbd>Ctrl</kbd> + <kbd>Z</kbd> 撤销上一笔。</p></div></div></section>
<section data-sample="walk" hidden>
<div data-user-message-bubble>周末想带上速写本，去哪里走走？</div>
<div data-local-conversation-final-assistant=true class="answer"><div>
<h3>沿河走到那家旧书店。</h3><p>从小桥出发，先在河边画几笔倒影，再去书店等一阵午后的风。</p>
<table><thead><tr><th>停靠点</th><th>画面</th></tr></thead><tbody><tr><td>石桥</td><td>树影和水纹</td></tr><tr><td>旧书店</td><td>窗边翻开的书</td></tr><tr><td>回家路上</td><td>路灯下的晚樱</td></tr></tbody></table></div></div></section>
<section data-sample="new" data-home-feed-viewport class="relative overflow-hidden" hidden><h2>今天想画点什么？</h2><div class="line"><button data-home-suggestion-id data-highlighted=true>想个开头</button><button data-home-suggestion-id>给春天配色</button></div></section>
<section data-sample="search" hidden><div class="unified-search-surface relative" data-desktop-search cmdk-root>
<label class="line searchBox">${icon('search')}<input type="search" id="query" cmdk-input autocomplete="off" placeholder="搜索示例会话和文件" aria-label="搜索示例会话和文件"></label>
<div class="tabs" data-search-tabs role="tablist" aria-label="筛选类型"><button role=tab data-filter="all" aria-selected=true>全部</button><button role=tab data-filter="chat" aria-selected=false>聊天</button><button role=tab data-filter="file" aria-selected=false>文件</button></div>
<div cmdk-list role="listbox" aria-label="搜索结果">${threads.map(([key,name])=>'<button cmdk-item data-hit="chat" role="option" data-jump="'+key+'" class="line result">'+icon('chat')+name+'<small>聊天</small></button>').join('')}
${examples.map(name=>'<button cmdk-item data-hit="file" role="option" data-jump="library" class="line result">'+icon('file')+name+'<small>文件</small></button>').join('')}</div>
<p id="noMatches" hidden>没找到匹配的示例，试试“春日”。</p></div></section>
<section data-sample="dots" hidden><h2>小樱的画室</h2><div style="padding:20px"><div class="message-row self"><div class="message-bubble" style="width:fit-content;padding:12px 18px;margin-left:auto;border-radius:20px">有适合窗边写生的颜色吗？</div></div><div data-dot-link-card>${icon('file')}　春日色卡 · 奶白、樱粉与浅藤紫</div></div></section>
<section data-sample="library" hidden><h2>资料库</h2><div data-library-date-heading><div role="gridcell">今天 · 选择示例文件，添加到输入框</div></div><div data-library-column>${[...examples,'小径与落花.png'].map((name,i)=>'<button data-library-card data-filename="'+name+'"><div style="background:linear-gradient(120deg,'+['#fadbea,#f4edf9','#fff7d6,#ffdbd1','#e3f1e5,#fffaec','#f4e8fc,#f9ded8'][i]+')" data-library-card-artwork></div><span data-library-item-title>'+name.split('.')[0]+'</span><small>'+name.split('.')[1].toUpperCase()+'</small></button>').join('')}</div></section>
<section data-sample="clock" hidden><h2>自动化</h2><ul data-automation-list style="padding:0"><li data-automation-card class="sampleRow">${icon('clock')}整理本周的画室笔记<span>示例 · 周五</span></li><li data-automation-card class="sampleRow">${icon('clock')}准备明天的速写题目<span>示例 · 每晚</span></li></ul></section>
<section data-sample="settings" hidden><div data-settings-panel="general" class="contents">
<h2>预览设置</h2><p>这里只调整离线示例。要更改画室设置，请在托盘菜单里选择「星樱流光」。</p>
<div data-settings-standard-rows>
<section data-settings-search-entry="strength"><span id="strengthLabel">特效强度</span><button id="strength" aria-haspopup="listbox" aria-expanded="false" aria-controls="levelList" aria-labelledby="strengthLabel strengthName"><span id="strengthName">轻柔</span>${icon('down')}</button>
<div id="levelMenu" class="MenuList-preview" data-state="closed" data-trigger="strength" data-side="bottom" hidden>
<div class="MenuInner-preview"><div id="levelList" role="listbox" aria-label="特效强度">${strengths.map((t,i)=>'<button role="option" aria-selected="'+(i===1)+'" data-option-id="'+i+'">'+t+'<span data-select-option-indicator>'+icon('check')+'</span></button>').join('')}</div></div></div></section>
<section data-settings-search-entry="lite"><label for="demoLite">轻量模式</label><input id="demoLite" type="checkbox"></section></div><p id="motionStatus" role="status"></p></div></section>
<section data-sample="profile" hidden><div style="padding:28px"><h2>春日画室</h2><p>窗边写生和配色笔记</p>
<div class="tabs" role="tablist" aria-label="示例内容"><button role="tab" data-shelf="work" aria-selected=true aria-controls="colWork">作品</button><button role="tab" data-shelf="saved" tabindex="-1" aria-selected=false aria-controls="colSaved">收藏</button></div>
<button data-jump="chat" id="colWork" class="sampleRow" data-collection="work" data-profile-artifact-kind="site">${icon('flower')}春日信笺</button>
<button data-jump="swatch" id="colSaved" class="sampleRow" data-collection="saved" data-profile-artifact-kind="site" hidden>${icon('swatch')}窗边色卡</button></div></section>
</div>
<div id="conversation"><div data-composer-appearance class="ComposerSurface-preview"><button id="filePill" data-composer-attachment-pill aria-label="移除示例附件" hidden>${icon('file')}<span id="filename"></span>${icon('close')}</button><textarea placeholder="输入示例文字…" aria-label="示例输入框"></textarea>
<div class="tools"><button id="plus" aria-label="添加示例文件" aria-haspopup="menu" aria-controls="addMenu" aria-expanded="false">${icon('plus')}</button><div data-composer-model-picker><button id="model" aria-expanded=true aria-controls="picker"><span class="ModelPickerTriggerModelLabel-preview" id="which">示例模型</span><span class="ModelPickerTriggerEffortLabel-preview" id="current" data-reasoning-effort></span>${icon('down')}</button></div><span class="circle" title="离线示例，不会发送">${icon('up')}</span></div></div>
<div class="sheet" id="addMenu" data-trigger="plus" role="menu" aria-label="选择示例文件" data-side="top" data-state="closed" data-radix-menu-content hidden>
<div data-menu-section-label>添加示例文件</div>${files}<div role="separator"></div>
<button role="menuitem" data-jump="library">${icon('library')}浏览资料库</button></div>
<div id="picker" data-model-picker-view="simple" role="group" aria-label="思考程度" data-side="top">
<div id="powers"><div class="top"><small>思考程度</small><div class="HeaderShortcuts-demo"><button id="speed" role=switch aria-checked=false><span id="fastFlag" class="FastModeToggleContent-demo">${icon('fast')}Fast</span></button></div></div>
<button id="label" data-model-picker-view-toggle data-interactive=true aria-controls="models" title="切换示例模型"><span class="ViewToggleEffortLabel-demo" id="effort"></span><span><span class="ViewToggleModelLabel-demo" id="name">示例模型</span>${icon('down')}</span></button>
<div data-model-picker-power-slider><div id="rail" data-css-animations=true data-fast-mode=false data-lenses=false data-has-orbit=true>
<div class="Track-preview"></div><div id="visual" data-joined=false><div class="Track-preview"><div class="Range-preview"><div class="Field-preview"></div></div></div></div>
<div class="TickRail-preview">${steps.map((_,i)=>'<i class="Tick-preview" style="left:'+(5+i*90/(steps.length-1))+'%"></i>').join('')}</div>
<span class="Thumb-preview"></span><input id="power" type="range" min="0" max="${steps.length-1}" value="2" aria-label="示例思考程度"></div></div>
<div class="efforts" role="group" aria-label="切换示例档位">${steps.map((s,i)=>'<button data-level="'+i+'">'+s+'</button>').join('')}</div></div>
<div id="models" data-model-picker-list hidden><button id="back">‹　返回思考程度</button><button role=menuitemradio aria-checked=true data-model-selected=true>示例模型${icon('check')}</button><button role=menuitemradio aria-checked=false data-model-selected=false>备选模型${icon('check')}</button></div>
</div></div></main></div><script>(${interact})()</script></body></html>`)
console.log(output)

// Refresh the ordinary levels including the new Max stop before Ultra.
const demo=path.join(__dirname,'output','滑杆动效.html')
const template=fs.readFileSync(path.join(__dirname,'SliderPreview.html.in'),'utf8')
const ordinary=['一两片花瓣随风飘过','花瓣成双，带一缕微光','小樱花和星点相伴','花间多一道暖金弧线','两朵樱花沿着金色细枝流动']
const early=ordinary.map((description,i)=>{
 const marks=[5,23,41,59,77,95]
 const ticks=marks.map((n,j)=>'<i class="Tick-demo" data-selected="'+(j<=i)+'" style="left:'+n+'%"></i>').join('')
 return `<div class="sample"><div><b>${steps[i]}</b><small>${description}</small></div>
<div data-model-picker-power-slider><div class="rail" data-css-animations="false" data-fast-mode="false" data-highlighted="false" style="--at:${marks[i]}%">
<div class="Track-test"><div class="Range-test"></div></div>
<div class="TickRail-demo">${ticks}</div><div class="Thumb-test"></div></div></div></div>`
}).join('\n')
const intro=`<!-- steps --><style>
#steps .Range-test{transform:translateX(calc(var(--at) - 100%))}
#steps .Thumb-test,#steps .Tick-demo{position:absolute;left:var(--at);top:50%;transform:translate(-50%,-50%);right:auto}
#steps .Tick-demo{display:block;height:4px;width:4px;border-radius:100%;background:currentColor}
#steps .line small{font-size:12px}
@media(min-width:541px){#steps .sample{padding-block:13px}}
</style>
<section id="steps"><div class="line"><h2>思考程度</h2><button type="button" id="stepFast" aria-pressed="false">Fast · 关</button></div>
${early}
</section><script>
const stepFast=document.getElementById('stepFast')
stepFast.onclick=()=>{
 const on=stepFast.getAttribute('aria-pressed')!=='true'
 stepFast.setAttribute('aria-pressed',String(on))
 stepFast.textContent=on?'Fast · 开':'Fast · 关'
 for(const rail of document.querySelectorAll('#steps .rail'))rail.dataset.fastMode=on
}
if(location.hash==='#fast')stepFast.click()
</script><!-- end steps -->`
const compare=template.replace('<!-- steps -->',()=>intro)
if(!compare.includes('<main data-app-shell-workspace>')||!compare.includes('<!-- styles -->'))throw Error('Missing slider template marker')
const enabled=design().style.replaceAll('--sx-peak:0.55;--sx-rest:0.231','--sx-peak:var(--level);--sx-rest:calc(var(--level) * .42)')
const disabled=design({effects:0}).style
const backdrop='@layer demoPaper {body{background:radial-gradient(ellipse at 100% 12%,#f1e9fc,transparent 53%),linear-gradient(135deg,#ffedf4,#fff9f6)!important;box-shadow:none!important}}'
fs.writeFileSync(demo,compare.replace('<!-- styles -->',()=>'<style id="on">'+enabled+backdrop+'</style><style id="off" media="not all">'+disabled+backdrop+'</style>'))
console.log(demo)
require('./DesktopPreview.cjs').build()
