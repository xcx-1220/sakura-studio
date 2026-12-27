// Offline only. Seek the CSS timeline without recording a desktop or a conversation.
'use strict'
const fs=require('fs'),os=require('os'),path=require('path'),cp=require('child_process')
const {design}=require('../src/Design.cjs')
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'SakuraMotion-'))
const page=path.join(dir,'probe.html')
function inspect(){
 const root=document.querySelector('#state'),reports=[]
 const check=(condition,why)=>{if(!condition)throw Error(why)}
 const quiet=matchMedia('(prefers-reduced-motion:reduce)').matches||matchMedia('(forced-colors:active)').matches
 const badge=document.querySelector('#badge')
 check((getComputedStyle(badge,'::before').animationName==='sakura53Halo')===!quiet,'timer motion policy')
 const home=document.getElementById('home')
 const falling=home.getAnimations({subtree:true})
 check(falling.length===(quiet?0:2),'welcome count')
 for(const a of falling){
  const timing=a.effect.getComputedTiming()
  check(timing.iterations===1&&timing.endTime<=3120,'finite welcome')
  const c=getComputedStyle(home,a.effect.pseudoElement)
  check(c.pointerEvents==='none'&&c.width==='54px'&&c.height==='48px','small welcome')
  a.pause()
  a.currentTime=900
  check(parseFloat(getComputedStyle(home,a.effect.pseudoElement).opacity)>.3,'visible welcome')
  a.currentTime=3200
  check(getComputedStyle(home,a.effect.pseudoElement).opacity==='0','finished welcome')
 }
 home.inert=true
 check(!home.getAnimations({subtree:true}).length,'inert welcome')
 const modes=[
  ...[7200,5800,4600,3900,3450].map((ms,i)=>[i===4?'Max':'step '+(i+1),false,false,false,['sakura53Breeze'],i+1,ms]),
  ['Ultra',true,false,false,['sakura52Open','sakura52Bloom']],
  ...[7200,5800,4600,3900,3450].map((ms,i)=>[(i===4?'Max':'step '+(i+1))+'+Fast',false,true,false,['sakura53Breeze','sakura52Rush'],i+1,ms]),
  ['Fast',false,true,false,['sakura53Breeze','sakura52Rush']],['Ultra+Fast',true,true,false,['sakura52Open','sakura52Stars','sakura52Comet']],
  ['persistent',false,false,true,['sakura53Orbit','sakura53Join']],
  ['persistent+Fast',false,true,true,['sakura53Orbit','sakura52Comet']]
 ]
 const sample=(bar,animations,t)=>{
  for(const a of animations)a.currentTime=t
  return ['::before','::after'].map(p=>{
   const c=getComputedStyle(bar,p)
   return c.content==='none'?['none',0]:[c.transform,Number(c.opacity)]
  })
 }
 for(const modern of [false,true])for(const [mode,ultra,fast,orbit,expected,level,ms] of modes){
  Object.assign(root.dataset,{highlighted:ultra,fastMode:fast,orbit:!modern&&orbit,cssAnimations:modern})
  let bar=document.createElement('div')
  bar.className=modern?'Field-test':orbit?'Fill-test':'Track-test'
  if(modern){
   root.innerHTML='<div class="Track-test"></div><div data-joined="'+orbit+'"><div class="Track-test"><div class="Range-test"></div></div></div>'
   bar.innerHTML='<div class="Highlight-native"></div><div class="Dots-native"></div>'
   root.querySelector('.Range-test').append(bar)
  }else if(orbit){
   const wrap=document.createElement('div')
   wrap.className='Orbit-test';wrap.setAttribute('aria-hidden','true');wrap.append(bar)
   root.replaceChildren(wrap)
  }else{
   bar.innerHTML='<span class="Range-test"></span>'
   root.replaceChildren(bar)
  }
  root.insertAdjacentHTML('beforeend','<div class="Section-test"><span class="TickRail-test Track-test"></span></div>')
  if(modern&&!ultra&&!orbit)bar=bar.closest('.Track-test')
  if(level){
   const rail=root.querySelector('.TickRail-test')
   rail.innerHTML=Array.from({length:6},(_,i)=>'<span class="Tick-test" data-selected="'+(i<level)+'"></span>').join('')
   bar.querySelector('.Range-test').style.transform='translateX('+((level-1)*20-100)+'%)'
  }
  if(modern&&mode==='Fast')bar.querySelector('.Range-test').style.transform='translateX(-100%)'
  const animations=root.getAnimations({subtree:true})
  if(quiet){
   check(animations.length===0,mode+' must be still')
   continue
  }
  check(animations.map(a=>a.animationName).sort().join()===expected.sort().join(),mode+' layers')
  for(const a of animations){
   a.pause()
   const allowed=['offset','computedOffset','easing','composite','transform','opacity']
   check(a.effect.getKeyframes().every(frame=>Object.keys(frame).every(k=>allowed.includes(k))),mode+' repaint property')
  }
  const poses=new Set()
  let peak=0
  for(let i=0;i<336;i++){
   const values=sample(bar,animations,i*1000/60)
   check(bar.offsetWidth===260&&bar.offsetHeight===24,mode+' geometry')
   peak=Math.max(peak,...values.map(v=>v[1]))
   poses.add(JSON.stringify(values))
  }
  if(expected.length)check(poses.size>30&&peak>.54&&peak<.56,mode+' motion or intensity')
  if(orbit||level){
   const period=ms||(fast?3200:5600)
   const strip=animations.find(a=>a.animationName===(orbit?'sakura53Orbit':'sakura53Breeze'))
   check(strip.effect.getTiming().duration===period,mode+' period')
   for(const width of [96,193,260,431]){
    bar.style.width=width+'px'
    const x=t=>new DOMMatrix(sample(bar,animations,t)[0][0]).m41
    const tile=parseFloat(getComputedStyle(bar,'::before').backgroundSize)
    check(Math.abs(x(0)+tile)<.01&&Math.abs(x(period/2)+tile/2)<.01&&Math.abs(x(period-.1))<.01,mode+' seam')
    check(parseFloat(getComputedStyle(bar,'::before').width)===width+tile,mode+' coverage')
    check(x(period+325)===x(325),mode+' loop')
   }
   if(orbit&&!fast)check(sample(bar,animations,1000)[1][1]===0,'entry must finish')
   if(level){
    check(animations.length===(fast?2:1)&&strip.effect.getTiming().iterations===Infinity,mode+' single strip')
    if(level===5)check(getComputedStyle(bar,'::before').backgroundSize==='144px 100%',mode+' branch')
    else check(Math.abs(parseFloat(getComputedStyle(bar,'::before').backgroundPositionY)-(level-1)*100/3)<.01,mode+' petals')
    if(fast)check(getComputedStyle(bar,'::after').animationDuration==='1.8s',mode+' rush')
    for(const t of [0,450,1500,1800])check(sample(bar,animations,t)[0][1]>.54,mode+' missing petals')
   }
  }
  reports.push({rail:modern?'current':'classic',mode,poses:poses.size,peak,loops:animations.filter(a=>a.effect.getTiming().iterations===Infinity).length})
  const panel=root.closest('.SliderMotion-test')
  panel.dataset.active='false'
  check(!root.getAnimations({subtree:true}).length,mode+' inactive')
  panel.dataset.active='true'
 }
 return reports
}
const markup='<div class="SliderMotion-test" data-app-shell-workspace><div data-model-picker-power-slider><div id="state"></div></div></div>'+
 '<div id="home" data-home-feed-viewport class="relative overflow-hidden" style="height:190px;position:relative;overflow:hidden"></div>'+
 '<div data-composer-timer-only><div role="timer" class="order-first"><span id="badge" class="relative text-persistent" aria-hidden="true"></span></div></div>'
const rules='.Track-test,.Fill-test,.Field-test{position:relative;width:260px;height:24px;overflow:hidden}.Range-test{position:absolute;inset:0}'
const script='try{document.body.textContent=JSON.stringify(('+inspect+')())}catch(e){document.body.textContent=e.message}document.head.innerHTML=""'
fs.writeFileSync(page,'<!doctype html><style>'+rules+design().style+'</style>'+markup+'<script>'+script+'</script>')
const engine=path.join(process.env['ProgramFiles(x86)'],'Microsoft/Edge/Application/msedge.exe')
for(const extra of [[],['--force-prefers-reduced-motion'],['--force-high-contrast']]){
 const out=cp.execFileSync(engine,['--headless=new','--window-size=1080,760','--no-first-run','--disable-background-networking',
  '--host-resolver-rules=MAP * ~NOTFOUND','--user-data-dir='+path.join(dir,'profile'),...extra,
  '--dump-dom',require('url').pathToFileURL(page).href],{encoding:'utf8',windowsHide:true,timeout:25000,stdio:['ignore','pipe','ignore']})
 const result=out.match(/<body>([^<]*)<\/body>/)?.[1]
 if(!result?.startsWith('['))throw Error(result||'No animation results')
 const reports=JSON.parse(result)
 if(extra.length&&reports.length)throw Error('Edge did not enable '+extra[0])
 if(!reports.length)console.log(extra[0]||'System motion policy','No added motion in any mode')
 else console.table(reports)
}
