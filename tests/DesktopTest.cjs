// Synthetic fixtures only. No logged-in window, network, wallpaper file or conversation.
'use strict'
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {execFileSync}=require('node:child_process'),{pathToFileURL}=require('node:url')
const {design}=require('../src/Design.cjs'),{shell,base}=require('../preview/DesktopPreview.cjs')
const engine=path.join(process.env['ProgramFiles(x86)'],'Microsoft/Edge/Application/msedge.exe')
const styles={day:design({night:true}),cream:design({theme:1}),lite:design({lite:true}),off:design({contentTheme:false}),
 plain:design({},false),paused:design({pause:true}),custom:design({accent:'#674b90'}),clear:design({userAlpha:0,replyAlpha:0,contentAlpha:0})}
const sample='<div id="host">'+shell+'</div>'
const extra='<div id="overlay" data-avatar-overlay-backing-canvas="true"><div data-avatar-overlay-hit-region="mascot" data-avatar-mascot=true></div><div data-composer-appearance class="ComposerSurface-demo" id="overlayEntry"></div></div>'
function inspect(){
 const $=id=>document.getElementById(id),css=id=>getComputedStyle($(id))
 const root=document.documentElement,ui=$('host'),pet=$('overlay'),holder=ui.parentElement
 let checks=0
 const test=(v,k)=>{if(!v)throw Error(k);checks++}
 const mark=()=>css('effort').color
 const paper=()=>getComputedStyle(document.body).backgroundImage.startsWith('linear-gradient(120deg,')
 const transparent=c=>c==='transparent'||/^rgba\(\d+, \d+, \d+, 0\)$/.test(c)
 // In forced-colour mode the browser can supply an opaque system canvas.
 // Compare against the exact same window without any theme applied.
 const paint=()=>[document.body,pet,$('overlayEntry')].map(el=>{
   const c=getComputedStyle(el)
   return [c.backgroundColor,c.backgroundImage,c.boxShadow,c.backdropFilter,c.color].join('|')
 }).join('/')
 const set=id=>{for(const el of document.querySelectorAll('style[data-sample]'))el.media=el.dataset.sample===id?'all':'not all'}
 const forced=matchMedia('(forced-colors:active)').matches
 ui.remove()
 const original=paint()
 const none=(reference=original)=>!paper()&&!getComputedStyle(document.body).getPropertyValue('--sx-mark')&&
   !getComputedStyle(root).getPropertyValue('--sx-studio-window')&&paint()===reference
 if(!forced)test(transparent(getComputedStyle(document.body).backgroundColor),'native transparent body')
 for(const id of ['day','cream','plain','lite','custom','paused']){
   set(id);test(none(),id+' overlay stays clear')
 }
 set('paused')
 pet.setAttribute('data-app-shell-frame','')
 const nativeFrame=paint()
 set('day')
 test(none(nativeFrame),'generic frame does not turn a companion into a workspace')
 pet.removeAttribute('data-app-shell-frame')
 pet.remove()
 set('day');test(!paper(),'empty document')
 // Check both bounded and deep lookups. A shell can be mounted or removed
 // without the client changing its URL, even inside display:contents layers.
 const add=(parent,attrs={})=>{
   const e=document.createElement('div')
   for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v)
   parent.append(e)
   return e
 }
 const stack=(p,n)=>{for(let i=0;i<n;i++)p=add(p,{style:'display:contents'});return p}
 if(!forced){
  const frame=add(holder,{'data-app-shell-frame':''})
  for(const depth of [1,5,10,16]){
   const slot=stack(frame,depth-1)
   for(const key of ['workspace','main-pane','main-surface','leading-sidebar']){
    const name='data-app-shell-'+key
    slot.setAttribute(name,'true')
    test(paper()&&!!getComputedStyle(document.body).getPropertyValue('--sx-mark'),'main '+depth+' '+key)
    slot.removeAttribute(name)
    test(!paper()&&!getComputedStyle(document.body).getPropertyValue('--sx-mark'),'overlay '+depth+' '+key)
   }
   frame.replaceChildren()
  }
  frame.remove()
 }
 holder.append(ui)
 if(forced){
  test(!paper()&&!getComputedStyle(document.body).getPropertyValue('--sx-mark'),'Windows forced colors')
  test(!document.getAnimations().some(a=>a.animationName?.startsWith('sakura')),'forced motion')
  return checks
 }
 test(paper(),'main shell')
 const rose='rgb(166, 47, 100)'
 test(mark()===rose,'persistent label '+mark())
 const normal=css('compose').backgroundColor
 test(!transparent(normal),'input background')
 const checkRails=label=>{
   for(const id of ['chats','out','feed']){
    const bar=css(id)
    test(bar.scrollbarWidth==='thin'&&bar.scrollbarColor.includes('rgba(0, 0, 0, 0)')&&bar.scrollbarColor!=='auto',label+' '+id+' scroll '+bar.scrollbarColor)
   }
 }
 checkRails('high')
 // The tone must stay constant while focus moves through a long history.
 for(const id of ['feed','chats','out']){
   const rail=$(id),old=rail.getAttribute('tabindex'),color=css(id).scrollbarColor
   rail.tabIndex=0;rail.focus({preventScroll:true})
   test(document.activeElement===rail&&css(id).scrollbarColor===color,'stable focused rail '+id)
   rail.blur()
   if(old===null)rail.removeAttribute('tabindex');else rail.setAttribute('tabindex',old)
 }
 // Simulate a hidden conversation retained while switching between Dots,
 // settings and a chat, including a detached side chat next to a main page.
 const surface=add(ui,{'data-app-shell-active-page':'true'})
 const dots=add(surface,{class:'messaging-root'})
 const library=add(surface,{'data-library-column':''})
 const tab=add(surface)
 const feed=add(stack(tab,5),{class:'thread-scroll-container'})
 const tint=()=>getComputedStyle(surface).getPropertyValue('--hs-dot-title').includes('linear-gradient')
 const backed=()=>getComputedStyle(surface).backgroundImage.startsWith('linear-gradient(120deg,')
 dots.remove();library.remove()
 test(!tint()&&!backed(),'active chat skips other page decoration')
 for(const [name,value] of Object.entries({hidden:'',inert:'','aria-hidden':'true','data-app-shell-active-page':'false','data-app-shell-docked-side-chat':'true',role:'dialog'})){
   tab.setAttribute(name,value)
   surface.append(dots,library)
   test(tint()&&backed(),'retained chat '+name+' tint='+tint()+' paper='+backed())
   dots.remove();library.remove()
   tab.removeAttribute(name)
   test(!tint()&&!backed(),'chat restored '+name)
 }
 surface.append(dots,library)
 feed.hidden=true;test(tint()&&backed(),'hidden scroller')
 feed.remove();test(tint()&&backed(),'unmounted scroller')
 // A direct chat landmark short-circuits unrelated page lookups, without
 // making a retained side chat override Dots, Library or Settings.
 for(const attrs of [{class:'thread-scroll-container'},{'data-thread-scroll-footer':'true'},{'data-composer-appearance':'default'}]){
   const marker=add(surface,attrs)
   test(!tint()&&!backed(),'foreground chat '+Object.keys(attrs)[0])
   for(const [k,v] of Object.entries({hidden:'',inert:'','aria-hidden':'true','data-app-shell-active-page':'false','data-app-shell-docked-side-chat':'true','data-floating':'',role:'dialog'})){
    marker.setAttribute(k,v)
    test(tint()&&backed(),'inactive chat '+k)
    marker.removeAttribute(k)
   }
   marker.remove()
   test(tint()&&backed(),'surface restored')
 }
 library.remove();test(tint()&&!backed(),'Dots only')
 dots.remove();test(!tint()&&!backed(),'empty main pane')
 const settings=add(stack(surface,15),{'data-settings-panel':'general'})
 test(backed(),'deep settings page')
 settings.remove();surface.remove()
 test($('out').scrollWidth>$('out').clientWidth&&$('out').scrollHeight>$('out').clientHeight,'both axes')
 $('out').scrollLeft=23;$('out').scrollTop=11
 test($('out').scrollLeft>0&&$('out').scrollTop>0,'scroll control')
 test(!transparent(css('log').backgroundColor),'activity paper')
 test(css('shell').borderRadius==='13px'&&css('shellTop').color===rose,'shell card')
 test(!css('shell').backgroundImage.includes('gradient')&&css('shellTop').backgroundImage.includes('gradient'),'sheen only in header')
 test(css('reply').backgroundImage.includes('data:image/svg+xml')&&css('reply').animationName==='none','static response detail')
 test(css('reason').boxShadow!=='none'&&css('reason').backgroundImage.includes('gradient'),'model and effort control')
 const tile=()=>getComputedStyle(document.querySelector('.summary .grid button div'))
 test(tile().backgroundImage.includes('data:image/svg+xml'),'summary blossom')
 test(css('cmdRow').color===rose&&css('cmdRow').backgroundColor!==css('log').backgroundColor,'current command')
 test(!transparent(getComputedStyle(document.querySelector('.summary')).backgroundColor),'summary panel')
 test(getComputedStyle(document.querySelector('.summary .grid button div')).backgroundImage.includes('gradient'),'summary tile')
 test(getComputedStyle(document.querySelector('[data-summary-row=file]')).boxShadow!=='none','current summary')
 test(!document.querySelector('#log').getAnimations({subtree:true}).some(a=>a.animationName?.startsWith('sakura')),'no work log motion')
 const history=$('log').querySelector('[data-history-section]'),details=$('details')
 test(transparent(getComputedStyle(history).backgroundColor),'no second history background')
 $('log').setAttribute('data-turn-activity-spacer','')
 test(transparent(css('log').backgroundColor),'virtual activity spacer')
 $('log').removeAttribute('data-turn-activity-spacer')
 $('log').before(history)
 test(!transparent(getComputedStyle(history).backgroundColor),'direct history background')
 history.dataset.open='false'
 test(transparent(getComputedStyle(history).backgroundColor),'collapsed history')
 history.dataset.open='true';$('log').append(history)
 const height=history.offsetHeight, outHeight=$('out').clientHeight
 details.hidden=true
 test(history.offsetHeight<height,'details collapse')
 details.hidden=false
 test(history.offsetHeight===height&&$('out').clientHeight===outHeight,'details restore')
 root.dataset.contrast='normal';checkRails('normal')
 root.dataset.contrast='high'
 const note=document.createElement('div')
 note.dataset.transcriptKey='note'
 note.innerHTML='<div data-markdown-text-style="assistant-message" id="textOnly">示例进度</div>'
 $('reply').before(note)
 test(!transparent(css('textOnly').backgroundColor),'standalone progress')
 test(transparent(getComputedStyle($('reply').firstElementChild).backgroundColor),'no second reply card')
 note.remove()
 $('reason').disabled=true
 test(mark()!==rose,'disabled effort')
 test(!css('reason').backgroundImage.includes('gradient'),'no tinted disabled control')
 $('reason').disabled=false
 $('effort').dataset.reasoningEffort='ultra'
 test(mark()===rose,'ultra')
 $('effort').classList.add('LockedEffort-test')
 test(mark()!==rose,'locked effort')
 $('effort').classList.remove('LockedEffort-test')
 $('shell').dataset.color='danger'
 test(css('shell').borderRadius!=='13px','danger preserved')
 delete $('shell').dataset.color
 $('shell').querySelector('[class~="group/output"]').dataset.diff=''
 test(css('shell').borderRadius!=='13px','diff preserved')
 delete $('shell').querySelector('[class~="group/output"]').dataset.diff
 for(const id of ['day','cream','lite','custom']){
   set(id);test(paper(),id+' wallpaper');checkRails(id)
   test(css('shell').borderRadius==='13px'&&css('shellTop').color===mark(),id+' headings')
 }
 test(mark()==='rgb(103, 75, 144)','custom accent')
 set('lite');test(css('shell').backgroundImage==='none'&&css('compose').backdropFilter==='none','lite')
 test(!tile().backgroundImage.includes('url(')&&!css('reply').backgroundImage.includes('url(')&&!css('reason').backgroundImage.includes('gradient'),'lightweight details')
 set('off');test(css('shell').borderRadius!=='13px'&&transparent(css('log').backgroundColor),'content opt-out')
 set('clear')
 test(css('reply').backgroundImage==='none'&&css('reply').boxShadow==='none','transparent answer trim')
 test(transparent(css('reply').backgroundColor)&&transparent(css('question').backgroundColor),'transparent chat '+css('reply').backgroundColor+' '+css('question').backgroundColor)
 test(transparent(css('shell').backgroundColor)&&css('shell').backgroundImage==='none','transparent shell')
 test(transparent(css('log').backgroundColor),'transparent activity')
 test(transparent(css('cmdRow').backgroundColor),'transparent command heading')
 set('plain');test(paper()&&mark()!==rose&&css('shell').borderRadius!=='13px','fallback')
 set('day');root.dataset.theme='dark'
 test(paper()&&mark()==='rgb(255, 179, 214)'&&css('shellTop').color===mark(),'night heading')
 test(css('status').color==='rgb(214, 188, 208)','night footer')
 set('cream');test(!paper()&&mark()!=='rgb(255, 179, 214)','native dark')
 root.dataset.theme='light';set('paused')
 test(!paper()&&css('shell').borderRadius!=='13px','paused')
 set('day')
 const parent=ui.parentElement
 for(let i=0;i<4;i++){
   parent.replaceChild(pet,ui);test(none(),'companion after main '+i)
   parent.replaceChild(ui,pet);test(paper()&&mark()===rose,'main after companion '+i)
 }
 return checks
}
function run(native='',order='early',extraFlags=[]){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'SakuraDesk-')),file=path.join(dir,'check.html')
 const css=Object.entries(styles).map(([id,v])=>'<style data-sample="'+id+'" media="not all">'+v.data+v.style+'</style>').join('')
 const client=native?'<style>'+native.replace(/<\/style/gi,'<\\/style')+'</style>':''
 const script='let report;try{report={checks:('+inspect+')()}}catch(e){report={failure:e.message}}document.head.replaceChildren();document.body.textContent=JSON.stringify(report)'
 fs.writeFileSync(file,'<!doctype html><html data-codex-window-type="electron" data-codex-os="win32" data-contrast="high" data-theme="light"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\';style-src \'unsafe-inline\';script-src \'unsafe-inline\';img-src data:"><style>'+base+'</style>'+(order==='early'?client+css:css+client)+'</head><body>'+sample+extra+'<script>'+script+'</script></body></html>')
 const out=execFileSync(engine,['--headless=new','--no-first-run','--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND','--user-data-dir='+path.join(dir,'profile'),'--window-size=1180,790',...extraFlags,'--dump-dom',pathToFileURL(file).href],{timeout:35000,encoding:'utf8',maxBuffer:12000000,stdio:['ignore','pipe','ignore'],windowsHide:true})
 const r=out.match(/<body>(\{[^<]+\})<\/body>/)?.[1]
 if(!r)throw Error('No desktop results')
 const report=JSON.parse(r)
 if(report.failure)throw Error(report.failure)
 console.log(order,extraFlags[0]||'standard',report.checks,'desktop checks')
}
module.exports=run
if(require.main===module){
 run();run('','early',['--force-prefers-reduced-motion']);run('','early',['--force-high-contrast'])
}
