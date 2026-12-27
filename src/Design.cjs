'use strict'
const fs=require('fs'), path=require('path'), crypto=require('crypto')
const digest=b=>crypto.createHash('sha256').update(b).digest('hex')
const controls=fs.readFileSync(path.join(__dirname,'spring.css'))
const pages=fs.readFileSync(path.join(__dirname,'Pages.css'),'utf8')
if(digest(pages)!=='9c04f98dc91656eda2db3d8805e1c71195ebccc551bec81ba2818b3afe3245e8')throw Error('page styles integrity')
if(digest(controls)!=='5ba6920bef680bc6519cd4e40c07161a5aa5de3cca8d5ef9cefc933928913bc6')throw Error('controls')
const bloom=fs.readFileSync(path.join(__dirname,'Bloom.css'),'utf8')
const transitions=fs.readFileSync(path.join(__dirname,'Transitions.css'),'utf8')
const desktop=fs.readFileSync(path.join(__dirname,'Desktop.css'),'utf8')
if(digest(desktop)!=='073e1165ff0961b6de58af4a12a9ec3c5ec01da8d5ccb55ff25af9744db9adf1')throw Error('desktop styles integrity')
if(digest(transitions)!=='48d89286adee0c6b994ea947e997c3f62bcd2713cf4bedb86e127b59fe1658ce')throw Error('transition styles integrity')
if(digest(bloom)!=='768e379e019cb430e1f4dba4b3bd7d2aee2943c045368d7c15012a5dd1f1ea73')throw Error('effects integrity')
const cache=new Map()
// A blank index.html can later become an overlay without changing its URL.
// Activate both sheets only while the document contains the desktop shell.
// A generic window frame alone is not evidence of a workspace.
// Blink walks an unrestricted :has() from the end of the subtree. On long
// threads that can mean visiting every code token before reaching the shell.
// Try bounded child paths first. Keep the unrestricted test for other layouts.
function near(selector,depth,prefix=''){
 return Array.from({length:depth},(_,i)=>prefix+'>'+'*>'.repeat(i)+selector).join(',')
}
const shellMarkers='[data-app-shell-workspace],[data-app-shell-main-pane],[data-app-shell-main-surface],[data-app-shell-leading-sidebar]'
const nearShell=near(':is('+shellMarkers+')',10,'>body')
const shellScope='html:root:has('+nearShell+','+shellMarkers+'){--sx-studio-window:main}@container style(--sx-studio-window:main){'
// On a chat pane only look at direct children, never search through old
// turns to decide whether to start another page-wide search. Inactive
// tabs and secondary chats can coexist with a different foreground page.
const otherPage=':not(:has(> :is(.thread-scroll-container,[data-thread-scroll-footer=true],[data-composer-appearance]):not([hidden],[inert],[aria-hidden=true],[data-app-shell-active-page=false],[data-app-shell-docked-side-chat=true],[data-floating],.messaging-root,[role=dialog])))'
let lastKey,lastData
// Use the file header's aspect ratio to keep the zoomed wallpaper covering narrow windows.
function aspect(bytes,type){
 if(type==='png')return bytes.readUInt32BE(16)/bytes.readUInt32BE(20)
 for(let p=2;p+9<bytes.length;){
  if(bytes[p++]!==255)break
  while(bytes[p]===255)p++
  const marker=bytes[p++],len=bytes.readUInt16BE(p)
  if(len<2||marker===218)break
  if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(marker))
   return bytes.readUInt16BE(p+5)/bytes.readUInt16BE(p+3)
  p+=len
 }
 return 0
}
// A local CSS wash keeps a fresh checkout usable without an image file.
// Keep the palette in sync with SpringWash in PaperLayer.cs.
const springWash={data:'linear-gradient(120deg,#ec8ba9,#ffe5bc 38%,#fff8f3 59%,#b7a0df)',ratio:0}
function image(id){
 if(!id||id==='builtin')return springWash
 if(cache.has(id))return cache.get(id)
 if(typeof id!=='string'||!/^[a-f0-9]{64}$/.test(id))throw Error('id')
 const file=path.join(process.env.LOCALAPPDATA,'SakuraStudio5','papers',id+'.img')
 const stat=fs.lstatSync(file)
 if(!stat.isFile()||stat.size>6*1024*1024)throw Error('size')
 const b=fs.readFileSync(file)
 if(digest(b)!==id)throw Error('digest')
 const mime=b.readUInt16BE(0)===0xffd8?'jpeg':b.readUInt32BE(0)===0x89504e47?'png':null
 if(!mime)throw Error('type')
 const data='url("data:image/'+mime+';base64,'+b.toString('base64')+'")'
 if(cache.size>=3)cache.delete(cache.keys().next().value)
 const asset={data,ratio:aspect(b,mime)};cache.set(id,asset);return asset
}
// Keep the chosen hue on fills. Darken very light accents on paper for labels/rings.
function readable(accent,cream){
 if(accent.toLowerCase()==='#bd3975')return cream?'#92344e':'#a62f64'
 const channels=accent.slice(1).match(/../g).map(x=>parseInt(x,16))
 const lum=rgb=>rgb.reduce((sum,c,i)=>{
   const x=c/255
   return sum+[.2126,.7152,.0722][i]*(x<=.04045?x/12.92:((x+.055)/1.055)**2.4)
 },0)
 for(let step=0;step<=20;step++){
   const rgb=channels.map(c=>Math.round(c*(1-step/20)))
   if((lum([246,219,233])+.05)/(lum(rgb)+.05)>=4.5)return '#'+rgb.map(c=>c.toString(16).padStart(2,'0')).join('')
 }
}
function design(o={},full=true){
 const n=(k,d,min,max)=>Number.isInteger(o[k])?Math.max(min,Math.min(max,o[k])):d
 if(o.pause===true)return {data:'',style:''}
 const key=JSON.stringify([full,o.light||'',o.night===true?o.dark||'':null])
 const cream=o.theme===1, bg=cream?'255 247 236':'255 237 244'
 const root='html:root:not(.dark,[data-theme="dark"],[data-dot-high-contrast])'
 const night='html:root:is(.dark,[data-theme="dark"]):not([data-dot-high-contrast])'
 // Night accents follow the existing opt-in. Share selectors rather than
 // duplicating the entire picker, page and animation sheets in dark mode.
 const ui=o.night===true?'html:root:not([data-dot-high-contrast])':root
 const color=(key,defaultColor)=>typeof o[key]==='string'&&/^#[a-f0-9]{6}$/i.test(o[key])?o[key]:defaultColor
 const accent=color('accent','#bd3975'),railColor=color('railColor',cream?'#ffefdf':'#ffe3ef')
 const light=o.lite===true,blur=light||o.glass===false?0:n('blur',6,0,12)
 const pink=n('userAlpha',75,0,100)/100,milk=n('replyAlpha',45,0,100)/100
 const rgb=railColor.slice(1).match(/../g).map(k=>parseInt(k,16)).join(' ')
 const fx=light?0:n('effects',1,0,3)
 const peak=[0,.55,.76,.98][fx]
 const day=image(o.light),evening=o.night===true?image(o.dark):day
 function surface(r,selector,rgb,intensity,pic,side=false){
 const dark=pic==='night'
 const size=dark?n('nightZoom',100,100,200):n('zoom',100,100,200)
 const pos=dark?n('nightX',50,0,100):n('pos',50,0,100)
 const y=dark?n('nightY',50,0,100):n('vertical',50,0,100)
 const asset=dark?evening:day,ratio=asset.ratio
 const cover=size===100?'cover':asset===springWash?size+'vw '+size+'vh':
   !Number.isFinite(ratio)||ratio<=0?'cover':'max('+size+'vw,'+(size*ratio).toFixed(4)+'vh) auto'
 const tint='rgb('+rgb+' / '+(100-intensity)+'%)'
 const shade=side&&!light?'inset 0 -120px 110px -70px rgb(235 211 251 / 36%),':''
 return targets(r,selector)+'{box-shadow:'+shade+'inset 0 0 0 150vmax '+tint+'!important;background-position:'+pos+'% '+y+'%!important;background-size:'+cover+'!important;background-repeat:no-repeat!important;background-attachment:fixed!important;background-color:rgb('+rgb+')!important;}'
 }
 // Paint the actual page, including settings wrappers that use display:contents.
 const settings='[data-settings-panel]:not([data-settings-panel="false"])'
 const messaging='.messaging-root:not(.messaging-attachments,[data-floating],[data-dot-high-contrast])'
 const composer=':not([data-composer-dark],[data-composer-drag-active],[data-composer-dark] *,[data-composer-drag-active] *):is([class^="ComposerSurface-"],[class*=" ComposerSurface-"],[data-composer-appearance]:not(:has([class^="ComposerSurface-"],[class*=" ComposerSurface-"])))'
 const scroll=':is([data-scroll-root],.overflow-y-auto,.overflow-auto,[role="tabpanel"])'
 const profile='[data-profile-scroll]:not([data-profile-scroll="false"])'
 const settingsBody=settings+' '+scroll+':not(nav,aside,[data-settings-nav-scroll-container],[role="alertdialog"] *,[role="menu"] *,[role="listbox"] *,pre,textarea,[data-code-block] *)'
 const main=full?[
   'body','.startup-loader','[data-app-shell-main-pane]','[data-app-shell-surface-backing]',
   '[data-app-shell-main-surface]',messaging,profile,settingsBody,settings+':not(.contents)',
   '[role="dialog"]:has([data-settings-nav-scroll-container])',
   settings+'.contents > :is(main,.flex-1,.h-full)',
   '[data-app-shell-active-page="true"]:not([data-app-shell-main-pane],[data-app-shell-main-surface])'+otherPage+':has('+settings+',[data-library-column],[data-settings-nav-scroll-container])'
 ]:['body']
 const sideSel=[
   '[data-app-shell-leading-sidebar]','[data-app-shell-left-panel-appearance="default"]',
   '[data-app-shell-page-sidebar]:not([data-app-shell-page-sidebar="false"])',
   '[data-settings-nav-scroll-container]','[data-dot-entity-sidebar]:not([data-dot-entity-sidebar="false"])'
 ]
 // Separate selectors let the renderer index each page by its own marker.
 function targets(r,parts){return parts.map(p=>r+' '+p).join(',')}
 const daySel=targets(root,full?main.concat(sideSel):main)
 const nightSel=targets(night,main)
 if(key!==lastKey){
  const a=day.data,b=evening.data
  let raw='@media (forced-colors:none){@media not (prefers-reduced-transparency: reduce){'
  if(o.night===true&&a===b)raw+=daySel+','+nightSel+'{background-image:'+a+'!important;}'
  else{
   raw+=daySel+'{background-image:'+a+'!important;}'
   if(o.night===true)raw+=nightSel+'{background-image:'+b+'!important;}'
  }
  lastData=shellScope+raw+'}}}';lastKey=key
 }
 const data=lastData
 let style=surface(root,main,bg,n('strength',22,0,45),'day')
 if(o.night===true)style+=surface(night,main,'29 24 35',n('dim',12,0,35),'night')
 if(full){
 // Only the active persistent timer, never elapsed text in chat or another timer.
 const legacyTimer=root+' :is([data-composer-timer-only],[data-above-composer-fixed-content-portal],[data-above-composer-progress-content]) [role="timer"].order-first:has(> .text-persistent[aria-hidden="true"])'
 const liveTimer=root+' [role="timer"].text-sm.leading-5.select-none:is(.pb-2,.flex):has(.relative.text-persistent[aria-hidden="true"])'
 const timer=':is('+legacyTimer+','+liveTimer+')'
 style+=`
 ${timer}{
   color:#733453!important;--sx-peak:${peak};--sx-rest:${(peak*.42).toFixed(3)};
   & .tabular-nums{color:#87576f!important}
   & .text-persistent{color:var(--sx-mark)!important}
 }
 /* The native wrapper already paints the pill. Leave the inner timer unframed. */
 ${root} [data-composer-timer-only] .rounded-3xl.border:has(> [role="timer"].order-first:only-child > .text-persistent[aria-hidden="true"]),
 ${root} [data-in-progress-fixed-content] .rounded-3xl.border:has(> [data-above-composer-fixed-content-portal]:only-child > [role="timer"].order-first:only-child > .text-persistent[aria-hidden="true"]){
   background:linear-gradient(108deg,#ffe3eff5,#fff9f9f5 52%,#f1e9fff0)!important;
   border-color:#ce699740!important;box-shadow:inset 0 1px 0 #ffffffbf
 }
 `
 if(!fx)style+=`
 ${timer} .text-persistent > svg[class*="trace-"]{animation:none!important;display:none!important}
 ${timer} .text-persistent > svg[class*="outline-"]{opacity:1!important}
 `
 // Suppress the blue/purple decorations without changing native input or track geometry.
 style+=`
 ${ui} [data-model-picker-power-slider]{--sx-rose:var(--sx-rail-color,${accent});--sx-peak:${peak};--sx-rest:${(peak*.42).toFixed(3)}}
 ${ui} [data-home-feed-viewport]{--sx-peak:${peak}}
 ${ui} > body{
   --sx-peak:${peak};--sx-content:${o.contentTheme===false?'off':'on'};
   ${n('contentAlpha',65,0,100)?'':'--sx-command-sheen:none;--sx-command-title:transparent;--sx-command-open:transparent;'}
 }
 ${ui} [data-model-picker-power-slider-max-burst]{display:none!important}
 ${ui} :is([data-model-picker-power-slider],[data-reasoning-slider]) :is([class*="MaxEffects-"],[class*="FastParticleClip-"],[class*="ParticleTransition-"],[class*="Particles-"],[class*="TintedMask-"]){visibility:hidden!important;will-change:auto!important}
 ${ui} [data-model-picker-power-slider] [class*="Fill-"]{--power-slider-fill-tint:0!important;--power-slider-fill-opacity:1!important}
 `
 style+=surface(root,sideSel,rgb,n('rail',12,0,35),'day',true)
 style+=`
 ${root} [data-app-shell-main-titlebar="true"]:not([aria-hidden="true"]){background-color:transparent!important;background-image:var(--hs-dot-title,linear-gradient(to bottom,rgba(255,241,247,.36),rgba(255,241,247,.20) 50%,rgba(255,241,247,0)))!important}
 ${root} ::selection{background:#f7bdd6;color:#51253c}
 ${root} :is([data-app-shell-main-pane],[data-app-shell-leading-sidebar]){scrollbar-color:var(--sx-scroll) transparent;scrollbar-width:thin}
 ${root} :is([data-app-shell-main-pane],[data-app-shell-leading-sidebar]) :is([data-scroll-root],.overflow-y-auto,pre){scrollbar-width:thin}
 ${root} [data-user-message-bubble]{background-color:rgb(${cream?'251 219 217':'250 219 234'} / var(--sx-mine))!important;color:var(--sx-ink);border-radius:18px!important}
 ${root} :is([data-local-conversation-final-assistant="true"],[data-message-author-role="assistant"]:not(:has([data-local-conversation-final-assistant]))){
   background-color:rgb(255 250 246 / var(--sx-reply));box-sizing:border-box;min-width:0;
   padding:10px 16px!important;border-radius:16px;box-shadow:${milk?'var(--sx-reply-edge)':'none'}
 }
 ${root} ${composer}{
   background-color:rgb(${cream?'255 248 238':'255 247 251'} / var(--sx-entry))!important;
   box-shadow:inset 0 0 0 1px var(--sx-line)${light?'':',0 5px 18px #7431530c'}!important;
   backdrop-filter:var(--sx-blur)!important;
   &:focus-within{box-shadow:inset 0 0 0 1px var(--sx-scroll)!important}
 }
 ${root} :is([data-composer-appearance],[data-app-shell-leading-sidebar]) button:enabled[aria-haspopup]:not([aria-disabled=true],[aria-pressed=true],[data-destructive],[data-color=danger],[data-color=warning],[data-color=caution],[type=submit]):hover{background-color:var(--sx-hover)}
 ${ui} :is([data-model-picker-power-slider],[data-reasoning-slider]) :not([data-locked=true] *,[data-disabled] *,[aria-disabled=true] *):is([class^="Range-"],[class*=" Range-"],[class^="Fill-"],[class*=" Fill-"]){background-color:var(--sx-rail-color,${accent})!important;background-image:${light?'none':'linear-gradient(96deg,color-mix(in srgb,var(--sx-rail-color,'+accent+') 78%,white),var(--sx-rail-color,'+accent+'))'}!important;}
 ${ui} :is([data-model-picker-power-slider],[data-reasoning-slider]) :is([class^="Thumb-"],[class*=" Thumb-"]):not([data-joining=true],[data-locked=true] *,[data-disabled] *,[aria-disabled=true] *){background-color:var(--sx-thumb,white)!important;box-shadow:${light?'none':'0 1px 5px #93265540'}!important}
 `
 }
 if(full){
 // Only page surfaces. Keep dialogs, warning colors and media intact.
 const msg=messaging+':not([data-theme="dark"])'
 const panels=':is([data-settings-panel]:not([data-settings-panel="false"]),[data-settings-standard-rows],[data-settings-nav-scroll-container],[data-app-shell-page-sidebar]:not([data-app-shell-page-sidebar="false"]),[data-library-column])'
 // The native footer paints two strips from the composer midpoint to the window edge.
 const footer=':is([class^="footer-"],[class*=" footer-"]):has(> [data-thread-scroll-footer="true"] [data-thread-composer-backdrop] [data-composer-body]):not(:has([data-thread-footer-opaque],[data-thread-focus-mode]))'
 const dotPane=':is([data-app-shell-main-pane],[data-app-shell-active-page="true"],[data-app-shell-main-surface])'+otherPage+':has('+msg+')'
 const card=n('contentAlpha',65,0,100)
 const mark=readable(accent,cream),ink=cream?'#493f48':'#57384a'
 style+=`
 ${root} > body{
   --sx-ink:${ink};--sx-sub:${cream?'#70515d':'#79566a'};--sx-mark:${mark};
   --sx-entry:.86;--sx-blur:${blur?'blur('+blur+'px)':'none'};--sx-mine:${pink};--sx-reply:${milk};
   --sx-reply-edge:${light?'none':'inset 0 0 0 1px color-mix(in srgb,var(--sx-mark) 13%,transparent)'};
   --sx-paper:${cream?'#fffcf6':'#fffafd'};--sx-card:rgb(${cream?'255 249 240':'255 248 251'} / ${card}%);
   --sx-line:${mark}30;--sx-scroll:${mark}96;--sx-hover:${mark}14;
   --sx-trough:${cream?'#f4e5dc':'#f6e6ef'};
   --sx-picked:color-mix(in srgb,${mark} 9%,${cream?'#fff2e6':'#ffeef5'});
   --sx-seam:${light?'none':'inset 0 0 0 1px var(--sx-line)'};
   --sx-edge:inset 3px 0 var(--sx-mark);
   --sx-sheen:${light?'none':'linear-gradient(110deg,transparent 15%,#fff9f480 58%,#eee6ffba)'};
   --sx-wash:${light?'none':'radial-gradient(ellipse 68% 95px at 8% 0%,var(--sx-picked),transparent),radial-gradient(ellipse 80% 130px at 100% 0%,#eee3ff99,transparent)'};
   ${light?'--sx-ornament:none;':''}
 }
 ${root}:dir(rtl) > body{--sx-edge:inset -3px 0 var(--sx-mark)}
 @media (prefers-reduced-transparency: reduce){
   ${root} > body{--sx-card:var(--sx-paper);--sx-entry:1;--sx-blur:none;--sx-mine:1;--sx-reply:1}
 }
 @media not (prefers-reduced-transparency: reduce){
   ${root} ${footer}::before,${root} ${footer}::after{background:transparent!important}
 }
 ${root} :is(${msg},${panels}){
   color:var(--sx-ink);--color-text-primary:var(--sx-ink);--color-text-secondary:var(--sx-sub);
   --color-token-text-primary:var(--sx-ink);--color-token-text-secondary:var(--sx-sub);
   --color-token-text-link:var(--sx-mark);--color-border-subtle:var(--sx-line);
 }
 ${root} ${msg} :is(.workspace,.conversation-viewport,.composer-disclaimer){
   background-color:transparent!important
 }
 /* Match Dots once on its owner, not as a dependency of every descendant. */
 ${root} ${dotPane},${root} ${msg}{
   --hs-dot-title:linear-gradient(to bottom,rgb(${bg} / 48%),rgb(${bg} / 0%));
   --hs-dot-fade:linear-gradient(to bottom,rgb(${bg} / 16%),rgb(${bg} / 0%));
 }
 @container style(--hs-dot-fade){
 ${root} [data-app-shell-titlebar]>:has([data-dot-activity-header-surface]){
   background:var(--hs-dot-title)!important
 }
 ${root} [data-app-shell-fade]{
   background:var(--hs-dot-fade)!important
 }
 }
 ${root} ${settings} :is(div,section,main,form):is(.bg-token-bg-primary,.bg-surface,.bg-token-main-surface-primary,.bg-token-bg-secondary,.bg-token-sidebar-surface-primary,.bg-background-primary,.bg-surface-primary,.bg-token-main-surface-secondary,.bg-token-bg-surface,main,[data-settings-standard-rows]):not(button,input,select,textarea,[role="switch"],[role="dialog"],[role="alertdialog"],[role="alertdialog"] *,[role="menu"] *){
   background-color:transparent!important
 }
 ${root} ${settings} ${scroll}{scrollbar-color:${accent}80 transparent;scrollbar-width:thin}
 /* Profile scroll surface owns the wallpaper. Preserve artwork and chart cells. */
 ${root} ${profile},${root} ${profile} > :is(main,div){scrollbar-color:${accent}70 transparent}
 ${root} ${profile} > :is(main,div):is(.bg-surface,.bg-token-bg-primary,.bg-background-primary):not([data-profile-artifact-kind]){background-color:transparent!important}
 ${root} ${msg} .thread-pane{background:transparent!important}
 ${root} ${msg} :is(.composer,[data-dot-answer-card]),
 ${root} [data-library-card]:not([aria-selected=true],[data-selected=true]):not(:hover){
   background-color:var(--sx-card)!important;border-color:var(--sx-line)
 }
 ${root} [data-settings-panel-slug]:is([aria-current=page],[data-active=true],:enabled:hover):not([aria-disabled=true],:disabled){
   background-color:var(--sx-hover)!important;color:var(--sx-mark)!important
 }
 /* Override only outgoing bubbles. Reactions and incoming cards keep native states. */
 ${root} ${msg} .message-row.self:not(.assistant) .message-bubble{
   --messaging-outgoing-background:rgb(${cream?'251 219 217':'250 219 234'} / var(--sx-mine))!important;
   --messaging-outgoing-foreground:${cream?'#493f48':'#57384a'}!important;
   background:var(--messaging-outgoing-background)!important;color:var(--messaging-outgoing-foreground)!important;
   box-shadow:${light||!pink?'none':'inset 0 0 0 1px '+accent+'24'}
 }
 ${root} [data-dot-composer=true]{--color-token-bg-primary:rgb(${bg} / 92%);caret-color:var(--sx-mark)}
 `
 }
 if(full&&o.night===true){
  // Use a denser paper under the menu. The main wallpaper, native syntax
  // highlighting, alerts and the user's chosen message opacity stay intact.
  style+=`
  ${night} > body{
    --sx-ink:#ffeaf4;--sx-sub:#d6bcd0;--sx-mark:#ffb3d6;--sx-thumb:#fff2f8;
    --sx-paper:#302432;--sx-card:rgb(62 45 64 / ${n('contentAlpha',65,0,100)}%);
    --sx-line:#e19bb44d;--sx-scroll:#ffb8d8ab;--sx-hover:#f795c721;
    --sx-trough:#4e394e;--sx-picked:#58334d;
    --sx-rail-color:color-mix(in srgb,${accent} 68%,#f3abdb);
    --sx-seam:${light?'none':'inset 0 0 0 1px var(--sx-line)'};
    --sx-edge:inset 3px 0 var(--sx-mark);
    --sx-sheen:${light?'none':'linear-gradient(108deg,transparent 10%,#ffafcf0a 55%,#a695e82b)'};
    --sx-wash:${light?'none':'radial-gradient(ellipse 78% 120px at 4% 0%,#73385770,transparent),radial-gradient(ellipse 70% 110px at 100% 0%,#9781df30,transparent)'};
    ${light?'--sx-ornament:none;':''}
  }
  ${night}:dir(rtl) > body{--sx-edge:inset -3px 0 var(--sx-mark)}
  ${night} ::selection{background:#784569;color:#fff4fb}
  ${night} :is([data-app-shell-main-pane],[data-app-shell-leading-sidebar]){
    scrollbar-color:var(--sx-scroll) transparent;scrollbar-width:thin
  }
  ${night} [data-app-shell-main-titlebar=true]:not([aria-hidden=true]){
    background-image:linear-gradient(180deg,#50344959,transparent)!important
  }
  ${night} [data-app-shell-leading-sidebar]{
    background-color:#29202d!important;
    ${light?'':'background-image:linear-gradient(160deg,#9e527526,transparent 48%,#8369a420)!important;'}
  }
  ${night} [data-user-message-bubble]{border-radius:18px!important}
  ${o.contentTheme===false?'':`${night} :is([data-local-conversation-final-assistant=true],[data-message-author-role=assistant]:not(:has([data-local-conversation-final-assistant]))){
    background-color:var(--hs14-reply);box-sizing:border-box;min-width:0;
    padding:10px 16px!important;border-radius:16px;
    ${light||!milk?'':'box-shadow:inset 0 0 0 1px var(--hs14-pearl);'}
  }`}
  @media (prefers-reduced-transparency:reduce){${night} > body{--sx-card:var(--sx-paper)}}
  `
 }
 if(full)style+=require('./Content.cjs')(root,o,light,cream,n,composer)
 const skin=full?controls.toString()+pages+desktop+(fx?bloom+transitions:''):''
 const rules=(ui===root?skin:skin.replaceAll(root,ui))+'\n@media (forced-colors:none){'+style+'}'
 return {data,style:shellScope+rules+'}'}
}
module.exports={design}
