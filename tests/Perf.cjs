// Offline synchronous style + layout timings only. Model, network and frame times are not measured.
'use strict'
const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const {execFileSync}=require('node:child_process'),{pathToFileURL}=require('node:url')
const here=require('../src/Design.cjs').design()
const versions={current:here.style}
const fast=process.argv.includes('--fast')
const desktop=process.argv.includes('--desktop')
const split=process.argv.includes('--split')
const long=process.argv.includes('--long')
let otherPaper=''
if(process.argv[2]&&process.argv[2]!=='-'){
 // Pass only a trusted local copy of the previous release.
 const old=require(path.resolve(process.argv[2],'Design.cjs')).design()
 versions.baseline=old.style
 if(old.data!==here.data)otherPaper=old.data
}
if(process.argv.includes('--lite'))versions.lite=require('../src/Design.cjs').design({lite:true}).style
const engine=path.join(process.env['ProgramFiles(x86)'],'Microsoft/Edge/Application/msedge.exe')
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'PetalPerf-'))
function run(styles){
 const $=id=>document.getElementById(id)
 const sheet=$('theme'),box=$('box'),input=$('editor'),last=$('last'),state=$('state'),knob=$('knob')
 const regular=$('regular'),tracks=$('ordinary'),moving=$('range'),visual=$('visual')
 const sidebar=[$('s0'),$('s1')],header=$('header'),popup=$('popup'),trigger=$('trigger')
 const ticks=[...regular.querySelectorAll('[data-selected]')]
 function setPosition(x,container=visual){
   container.style.setProperty('--position',x+'%')
   const level=Math.round(x*(ticks.length-1)/100)
   for(let j=0;j<ticks.length;j++){
     const selected=String(j<=level)
     if(ticks[j].dataset.selected!==selected)ticks[j].dataset.selected=selected
   }
 }
 const measure=(n,f)=>{const t=performance.now();for(let i=0;i<n;i++){f(i);void last.offsetHeight}return +(performance.now()-t).toFixed(2)}
 const out={},order=Object.keys(styles)
 for(let j=0;j<10;j++)for(const name of (j%2?[...order].reverse():order)){
   // The workspace check belongs to BOTH sheets. Compare each release with
   // its own wallpaper rules, switching them outside the measured batch.
   if($('previous')){
     $('previous').media=name==='baseline'?'all':'not all'
     $('paper').media=name==='baseline'?'not all':'all'
   }
   sheet.textContent='';last.replaceChildren();input.replaceChildren();void last.offsetHeight
   const apply=measure(1,()=>sheet.textContent=styles[name])
   const active=getComputedStyle($('fill'),'::before').animationName==='sakura53Orbit'
   if(active!==(name!=='lite'))throw Error(name+' orbit')
   if(getComputedStyle($('content')).paddingTop!=='14px')throw Error(name+' code')
   const drag=measure(160,i=>{
     knob.style.transform='translateX('+i+'px)';state.dataset.dragging=!!(i%2)
     knob.setAttribute('aria-valuenow',i%6)
   })
   // A single press, 160 moves, one release. Keep the older stress case
   // above to distinguish state toggles from steady pointer movement.
   state.dataset.dragging=true;void knob.offsetHeight
   const hold=measure(160,i=>{
     knob.style.transform='translateX('+(159-i)+'px)'
     knob.setAttribute('aria-valuenow',i%6)
   })
   state.dataset.dragging=false
   state.parentElement.hidden=true;regular.parentElement.hidden=false
   const animated=getComputedStyle(tracks,'::before').animationName==='sakura53Breeze'
   if(name!=='baseline'&&animated!==(name!=='lite'))throw Error(name+' breeze')
   if(name!=='baseline'&&(getComputedStyle(tracks,'::after').animationName==='sakura52Rush')!==(regular.dataset.fastMode==='true'&&name!=='lite'))throw Error(name+' flash')
   regular.dataset.dragging=true;visual.dataset.dragging=true;setPosition(0);void moving.offsetHeight
   const sweep=measure(160,i=>setPosition(100-Math.abs(i%80-40)*2.5))
   // Wider invalidation for implementations setting position on the root.
   visual.style.removeProperty('--position');setPosition(0,regular);void moving.offsetHeight
   const broad=measure(160,i=>setPosition(100-Math.abs(i%80-40)*2.5,regular))
   regular.style.removeProperty('--position');regular.dataset.dragging=false;visual.dataset.dragging=false
   setPosition(0);void moving.offsetHeight
   const steps=measure(160,i=>setPosition((i%(ticks.length-1))*100/(ticks.length-1)))
   if(ticks.length===6&&name==='current'&&getComputedStyle(tracks,'::before').animationDuration!=='3.45s')throw Error('Max timing')
   regular.parentElement.hidden=true;state.parentElement.hidden=false
   void last.offsetHeight
   const type=measure(160,i=>{input.textContent='花间画室'.repeat(i%18+1);input.classList.toggle('typing')})
   const text=measure(160,()=>last.append(document.createTextNode(' 测试')))
   last.replaceChildren();void last.offsetHeight
   const stream=measure(160,i=>{last.append(document.createTextNode(' 春日'));last.classList.toggle('streaming')})
   const insert=measure(100,i=>{const el=box.firstElementChild.cloneNode(true);box.append(el);void el.offsetHeight;el.remove()})
   const scroll=measure(160,i=>{box.scrollTop=i*35;void box.scrollTop})
   // Update only the selection and a newly mounted title. Message rendering
   // and conversation loading belong to the client and are not simulated.
   const swap=measure(160,i=>{
     const next=sidebar[i%2],prev=sidebar[1-i%2]
     prev.parentElement.removeAttribute('data-sidebar-active-conversation')
     prev.removeAttribute('aria-current')
     next.parentElement.dataset.sidebarActiveConversation='true'
     next.setAttribute('aria-current','page')
     const title=document.createElement('span')
     title.dataset.threadTitle='true';title.textContent=next.textContent
     header.replaceChildren(title)
     void next.offsetWidth
   })
   if(name==='current'&&getComputedStyle(sidebar[1],'::after').animationName!=='sakura53Select')throw Error('sidebar')
   const menu=measure(160,i=>{
     const open=i%2===0
     trigger.setAttribute('aria-expanded',String(open))
     popup.hidden=!open;popup.dataset.state=open?'open':'closed'
     void popup.offsetWidth
   })
   const batch={apply,drag,hold,sweep,broad,steps,type,text,stream,insert,scroll,swap,menu}
   if(box.classList.contains('thread-scroll-container')){
     const start=box.scrollTop,height=box.scrollHeight,color=getComputedStyle(box).scrollbarColor
     box.focus({preventScroll:true})
     if(document.activeElement!==box)throw Error('focus')
     if(name==='current'&&getComputedStyle(box).scrollbarColor!==color)throw Error('unstable scrollbar')
     box.blur();void box.offsetHeight
     batch.focus=measure(32,i=>i%2?box.blur():box.focus({preventScroll:true}))
     if(box.scrollTop!==start||box.scrollHeight!==height)throw Error('history moved')
   }
   if($('output')){
     const output=$('output'),card=$('command'),detail=$('disclosure')
     if(name==='current'&&getComputedStyle(card).borderRadius!=='13px')throw Error('desktop card')
     output.replaceChildren()
     batch.output=measure(160,i=>output.append(document.createTextNode('log '+i+'\n')))
     batch.expand=measure(80,i=>{detail.setAttribute('aria-expanded',String(i%2===1));card.hidden=i%2===0;void card.offsetWidth})
   }
   if(j>0)(out[name]??=[]).push(batch)
 }
 const mid={}
 for(const [name,rows] of Object.entries(out)){
   mid[name]={}
   for(const k in rows[0])mid[name][k]=rows.map(r=>r[k]).sort((a,b)=>a-b)[4]
 }
 document.head.innerHTML='';document.body.textContent=JSON.stringify({mid,out})
}
function benchmark(count){
 const page=path.join(dir,'perf.html')
 const command=i=>`<div data-turn-transcript="live"><div data-turn-activity-window data-open=true>
  <div data-history-section="disclosure" data-open=true><div data-transcript-key class="commandRow-demo">
   <div class="group/activity-header"><button data-activity-disclosure aria-expanded=true ${i?'':'id="disclosure"'}></button>已整理记录</div>
   <div class="group flex-col overflow-hidden border-strong" ${i?'':'id="command"'}>
    <div class="group/output"><pre style="max-height:108px" class="font-code overflow-y-auto" ${i?'':'id="output"'}>示例输出</pre></div>
   </div></div></div></div></div>`
 const rows=Array.from({length:count},(_,i)=>`${desktop&&i%4===0?command(i):''}<article data-message-author-role="assistant" data-turn-response>
 <div data-local-conversation-final-assistant="true"><p>春日的画室，窗外花开。</p>
 ${i%3?'':'<div data-code-block data-language="python"><div>Python</div><div data-code-block-source'+(i===0?' id="content"':'')+'><pre><code class="language-python"><span>print</span>(42)</code></pre></div></div>'}
 <button data-turn-disclosure-button aria-expanded="false">查看</button></div></article>`).join('')
 fs.writeFileSync(page,`<!doctype html><meta charset="utf-8"><style>#box{height:520px;overflow:auto}#editor{width:520px}#fill{width:240px;height:24px;overflow:hidden;position:relative}</style>
 <style>
 #regular,#ordinary{position:relative;width:240px;height:24px;overflow:hidden}
 #range,#field{position:absolute;inset:0;overflow:hidden}
 #range{transform:translateX(calc(var(--position) - 100%))}
 #field{transform:translateX(calc(100% - var(--position)))}
 #regular .ThumbRail-test{position:absolute;inset:0;transform:translateX(var(--position))}
 #regular .Thumb-test{position:absolute;top:0;width:28px;height:28px}
 aside{position:fixed;right:0;top:0;height:80vh;overflow:auto;width:220px}
 aside .relative{position:relative;display:block;width:200px;height:33px}
 #popup{position:fixed;top:75px;right:80px;border-radius:14px;padding:6px;width:240px;overflow:auto}
 #popup button{display:block;width:100%;height:32px}
 </style><style id="paper">${here.data}</style>${otherPaper?'<style id="previous" media="not all">'+otherPaper+'</style>':''}<style id="theme"></style><body>
 ${long?'<div style="display:contents">'.repeat(5):''}
 <main data-app-shell-active-page="true" data-app-shell-main-pane data-app-shell-main-surface="default"><header data-app-shell-main-titlebar="true"><strong id="header"><span data-thread-title>春日随笔</span></strong><button aria-haspopup="menu" id="trigger" aria-expanded="false">…</button></header><div data-app-shell-fade></div>
 ${long?'<div style="display:contents">'.repeat(6):''}
 <section id="box" data-scroll-root ${long?'class="thread-scroll-container" tabindex="0"':''}>${rows}<article data-message-author-role="assistant" data-turn-response><div data-local-conversation-final-assistant="true"><p id="last"></p></div></article></section>
 ${long?'</div>'.repeat(6):''}
 <div data-composer-appearance><div class="ComposerSurface-test"><div data-composer-input><div contenteditable="true" role="textbox" id="editor"></div></div>
 <div data-composer-model-picker><button><span class="ModelPickerTriggerEffortLabel-test" data-reasoning-effort>高</span></button></div></div></div>
 <div data-model-picker-view="simple"><div data-model-picker-power-slider><div id="state" data-fast-mode="false" data-lenses="true" data-has-orbit="true"><div data-model-picker-power-slider-orbit-field><div id="fill" class="Fill-test"></div></div><span class="Thumb-test" role="slider" id="knob"></span></div></div></div>
 <div data-model-picker-power-slider hidden><div id="regular" data-css-animations="${!split}" data-fast-mode="${fast}" data-lenses="false" data-highlighted="false">
 <div class="Track-test" ${split?'id="ordinary"':''}></div><div id="visual" ${split?'data-model-picker-power-slider-orbit-field data-unhighlighted="false" style="position:absolute;inset:0"':'data-joined="false"'}><div ${split?'style="position:absolute;inset:0;overflow:hidden"':'id="ordinary"'} class="Track-test"><div id="range" class="Range-test"><div id="field" class="Field-test"></div></div></div><div class="ThumbRail-test"><span class="Thumb-test"></span></div></div>
 <div class="Section-test"><div class="TickRail-test">${'<i class="Tick-test" data-selected="false"></i>'.repeat(split?6:5)}</div></div>
 </div></div>
 </main><aside data-sidebar-navigation-root>${Array.from({length:60},(_,i)=>'<div style="display:contents"><button id="s'+i+'" class="relative sidebar-item" data-sidebar-cycle-item>示例会话 '+i+'</button></div>').join('')}</aside>
 <div data-radix-menu-content role="menu" id="popup" data-state="closed" data-side="bottom" hidden>${'<button role="menuitem"><span data-menu-row-content>菜单选项</span></button>'.repeat(10)}</div>
 ${long?'</div>'.repeat(5):''}
 <script>(${run})(${JSON.stringify(versions)})</script>`)
 const out=execFileSync(engine,['--headless=new','--no-first-run','--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND','--user-data-dir='+path.join(dir,'edge-'+count),'--dump-dom',pathToFileURL(page).href],{encoding:'utf8',windowsHide:true,timeout:120000,maxBuffer:10000000,stdio:['ignore','pipe','ignore']})
 const result=out.match(/<body>(\{[^<]+\})<\/body>/)?.[1]
 if(!result)throw Error('Missing timings')
 const {mid}=JSON.parse(result)
 fs.writeFileSync(path.join(dir,'raw-'+count+'.json'),result)
 console.log(count,'messages, median batch times (ms), 1 warmup + 9 runs')
 console.table(mid)
}
console.log('Slider Fast:',fast,'Desktop:',desktop,'Split rail:',split,'Raw timing files:',dir)
for(const count of long?[600]:[180,360])benchmark(count)
