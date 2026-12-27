// Offline-only fixtures for the desktop's separate backing and fill layers.
// No connection to a signed-in client. Probe the paint order, not just animation names.
'use strict'
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {execFileSync}=require('node:child_process'),{pathToFileURL}=require('node:url')
const {design}=require('../src/Design.cjs')
const engine=path.join(process.env['ProgramFiles(x86)'],'Microsoft/Edge/Application/msedge.exe')
const layout=`
 *{box-sizing:border-box}
 .fixture{position:relative;width:230px;height:28px}
 .Track-demo,.Track-overlay{position:absolute;inset:2px 0;overflow:hidden;border-radius:12px}
 .fixture>.Track-demo{right:36px;pointer-events:none}
 .visual{position:absolute;inset:0;pointer-events:none}
 .Range-demo,.Field-demo{position:absolute;inset:0}
 .Range-demo{overflow:hidden;transform:translateX(calc(var(--at) - 100%))}
 .Field-demo{transform:translateX(calc(100% - var(--at)))}
 .Thumb-demo{position:absolute;width:28px;height:28px;left:var(--at);translate:-50%;z-index:4}
`
function fixture(css,stop){
 const end=stop===6
 const data=css?'data-joined="'+end+'"':'data-model-picker-power-slider-orbit-field data-unhighlighted="'+(stop<5)+'"'
 return `<div data-model-picker-power-slider>
 <div class="fixture" data-css-animations="${css}" data-has-orbit="true" data-lenses="${!css&&end}"
 data-fast-mode="false" data-highlighted="${stop===5}" data-locked="false" data-reduced-motion="false"
 style="--at:${end?'calc(100% - 14px)':'calc(13px + (100% - 62px) * '+stop/5+')'}">
 ${css&&end?'':'<span class="Track-demo"></span>'}
 <div class="visual" ${data}><div class="Track-overlay" aria-hidden="true"><div class="Range-demo"><div class="Field-demo"></div></div></div></div>
 <div class="TickRail-demo">${Array.from({length:6},(_,n)=>'<i data-selected="'+(n<=stop)+'"></i>').join('')}</div>
 <div data-variant="orbit" data-single-tick="6"><span data-selected="${end}"></span></div>
 <span class="Thumb-demo"></span></div></div>`
}
function inspect(){
 const main=document.querySelector('main'),root=document.documentElement
 const sheets=[...document.querySelectorAll('style[data-tone]')]
 const set=id=>{for(const el of sheets)el.media=el.dataset.tone===id?'all':'not all'}
 let count=0,context
 const ok=(v,s)=>{if(!v)throw Error(context+' '+s);count++}
 const quiet=matchMedia('(prefers-reduced-motion:reduce)').matches||matchMedia('(forced-colors:active)').matches
 const time=[7200,5800,4600,3900,3450]
 const css=(el,p='::before')=>getComputedStyle(el,p)
 for(const [n,t] of [...document.querySelectorAll('template')].entries()){
  main.replaceChildren(t.content.cloneNode(true))
  const state=main.querySelector('[data-css-animations]'),ds=state.dataset,level=n%7
  context=(ds.cssAnimations==='true'?'joined':'separate')+' stop '+level
  const animations=()=>state.getAnimations({subtree:true}).filter(a=>a.animationName?.startsWith('sakura'))
  const find=name=>animations().find(a=>a.animationName===name)
  const field=state.querySelector('[class*="Field-"]'),range=field.parentElement
  const back=state.querySelector(':scope > [class*="Track-"]')
  const original=()=>[range.getBoundingClientRect().right,state.offsetWidth,state.offsetHeight].join()
  set('off');const geometry=original()
  set('day')
  if(quiet){
   for(const fast of [false,true]){ds.fastMode=fast;ok(!animations().length,'motion policy')}
   continue
  }
  const first=find('sakura53Breeze')
  for(const fast of [false,true,false]){
   ds.fastMode=fast
   const mode=level<5?'sakura53Breeze':level===5?(fast?'sakura52Stars':'sakura52Bloom'):'sakura53Orbit'
   const trail=level<5?'sakura52Rush':'sakura52Comet'
   const anim=find(mode)
   ok(!!anim,'missing '+mode)
   const art=anim.effect.target
   ok(animations().filter(a=>a.animationName===mode).length===1,'single artwork')
   ok(animations().filter(a=>a.effect.getTiming().iterations===Infinity).length===(fast?2:1),'loop count')
   ok(fast?find(trail)?.effect.target===art:!find(trail),'speed layer')
   ok(original()===geometry,'client geometry')
   ok(css(art).pointerEvents==='none'&&(!fast||css(art,'::after').pointerEvents==='none'),'pointer input')
   if(level<5){
    ok(anim===first&&anim.effect.getTiming().duration===time[level],'preserve timing on Fast toggle')
    ok(art===back&&back.offsetWidth===state.offsetWidth-36,'clip to regular rail')
    ok(css(art).backgroundSize===(level===4?'144px 100%':'144px 400%'),'pattern')
    // Only inside this fixture, let the pseudo-element and actual range
    // receive a hit. The top hit must be the petals even above filled pink.
    main.dataset.probe=''
    const r=back.getBoundingClientRect(),y=r.top+7
    const hit=x=>document.elementFromPoint(r.left+x,y)
    ok(hit(7)===back,'petals obscured by '+(hit(7)?.className||hit(7)?.tagName))
    ok(hit(r.width-8)===back,'petals missing at the far end')
    ok(hit(r.width+4)!==back,'gap before infinity')
    delete main.dataset.probe
   }else if(level===6){
    ok(art===field&&anim.effect.getTiming().duration===(fast?3200:5600),'persistent field')
   }
   ds.dragging=true
   ok(css(art).animationPlayState.split(', ').every(s=>s==='paused'),'drag pause')
   ds.dragging=false
   ok(css(art).animationPlayState.split(', ').every(s=>s==='running'),'drag end')
  }
  for(const [el,key,value] of [[state,'locked',true],[state,'disabled',''],[state,'reducedMotion',true],
    [main,'modelPickerView','advanced'],[main,'state','closed'],[root,'documentHidden','']]){
   const old=el.dataset[key]
   el.dataset[key]=value;ok(!animations().length,key)
   if(old==null)delete el.dataset[key];else el.dataset[key]=old
  }
  root.dataset.theme='dark'
  ok(animations().length>0,'night')
  root.dataset.theme='light'
  for(const tone of ['lite','off','basic']){set(tone);ok(!animations().length,tone)}
 }
 return count
}
function run({make=design,sample=fixture,styles=layout,flags=[],late=false}={}){
 const pages=Array.from({length:14},(_,n)=>'<template>'+sample(n>=7,n%7)+'</template>').join('')
 const sheets=Object.entries({day:make({night:true}),lite:make({lite:true}),off:make({effects:0}),basic:make({},false)})
  .map(([id,v])=>'<style data-tone="'+id+'" media="not all">'+v.style+'</style>').join('')
 const host='<style>'+styles.replace(/<\/style/gi,'<\\/style')+'</style>'
 const probe='<style>#mock[data-probe] *,#mock[data-probe] *::before,#mock[data-probe] *::after{pointer-events:none!important}#mock[data-probe] [class*="Range-"],#mock[data-probe] [class*="Track-"]::before{pointer-events:auto!important}</style>'
 const script='let message;try{message="ok "+('+inspect+')()}catch(e){message="failed "+e.message}document.head.replaceChildren();document.body.textContent=message'
 const html='<!doctype html><html data-contrast="high"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\';style-src \'unsafe-inline\';script-src \'unsafe-inline\';img-src data:">'+(late?sheets+host:host+sheets)+probe+'</head><body><main data-app-shell-workspace id="mock"></main>'+pages+'<script>'+script+'</script></body></html>'
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'PetalRails-')),file=path.join(dir,'test.html')
 fs.writeFileSync(file,html)
 const output=execFileSync(engine,['--headless=new','--no-first-run','--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND','--user-data-dir='+path.join(dir,'profile'),'--window-size=1030,750',...flags,'--dump-dom',pathToFileURL(file).href],{timeout:28000,windowsHide:true,encoding:'utf8',maxBuffer:8000000,stdio:['ignore','pipe','ignore']})
 const report=output.match(/<body>([^<]{1,140})<\/body>/)?.[1]
 if(!report?.startsWith('ok '))throw Error(report||'Missing test report')
 console.log('Rails',flags[0]||'standard',late?'late':'early',report)
}
module.exports=run
if(require.main===module){
 run();run({flags:['--force-prefers-reduced-motion']});run({flags:['--force-high-contrast']})
}
