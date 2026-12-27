// Offline regression test for the theme, not a client conversation.
const fs=require('fs'),path=require('path'),os=require('os'),cp=require('child_process')
const {pathToFileURL}=require('url')
const {design}=require('../src/Design.cjs')
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'Sakura-css-'))
const page=path.join(dir,'test.html')
const engine=path.join(process.env['ProgramFiles(x86)'],'Microsoft/Edge/Application/msedge.exe')
const light=design({night:true,pos:100,zoom:120})
const plain=design({glass:false,theme:1,pos:0,vertical:83,lite:true,accent:'#674b90',userAlpha:34,replyAlpha:20,railColor:'#abcdef'})
const assert=require('node:assert/strict')
const basic=design({},false),off=design({effects:0}),opaque=design({accent:'#fffdfb',contentAlpha:100})
assert.deepEqual(design({pause:true}),{style:'',data:''})
assert.equal(basic.style.includes('model-picker'),false)
assert.equal(basic.style.includes('data-sidebar-cycle-item'),false)
assert.equal(design({accent:'red;}bad{'}).style,design().style)
assert.equal(design({contentTheme:false}).style.includes('--petal-body'),false)
assert.equal(off.style.includes('@keyframes'),false)
assert.equal(plain.style.includes('@keyframes'),false)
assert.equal(opaque.data,off.data)
assert.equal(design({userAlpha:0,replyAlpha:0}).style.includes('background-size:26px 11px'),false)
assert.equal(design({userAlpha:0,replyAlpha:0}).style.includes('background-size:min(26%,105px)'),false)
assert.equal(design({contentTheme:false}).style.includes('background-size:26px 11px'),false)
function test(){
 const $=id=>document.getElementById(id),cs=id=>getComputedStyle($(id))
 const tests={}
 function ok(name,value){tests[name]=!!value}
 const box=$('fill')
 for(let i=0;i<=6;i++){
  box.style.width=i*40+'px'
  $('label').dataset.maximum=String(i===6)
  $('slider').dataset.pointerDown=String(i%2===0)
  ok('step'+i,cs('fill').backgroundImage.includes('189, 57, 117')&&cs('label').color==='rgb(166, 47, 100)'&&box.offsetWidth===i*40&&cs('burst').display==='none'&&cs('knob').backgroundColor==='rgb(255, 255, 255)')
 }
 const state=$('state').dataset,fx=p=>getComputedStyle($('track'),'::'+p)
 const has=(p,name)=>fx(p).animationName.split(', ').includes(name)&&fx(p).pointerEvents==='none'
 ok('ordinary fallback',has('before','sakura53Breeze')&&fx('before').animationDuration==='7.2s'&&fx('after').animationName==='none')
 function breeze(owner,track,ticks,kind,other){
  const state=owner.dataset
  const read=()=>getComputedStyle(track,'::before')
  const quiet=()=>[track,...other].every(el=>['::before','::after'].every(p=>getComputedStyle(el,p).animationName==='none'))
  ticks.innerHTML='<span class="Tick-demo" data-locked=false data-selected=false></span>'.repeat(5)
  for(const [i,seconds] of [7.2,5.8,4.6,3.9,3.9].entries()){
   ticks.children[i].dataset.selected='true'
   const css=read()
   ok(kind+' rhythm '+i,css.animationName==='sakura53Breeze'&&css.animationDuration===seconds+'s'&&css.pointerEvents==='none'&&css.opacity==='0.55')
   ok(kind+' details '+i,css.backgroundImage.split('data:image/svg+xml').length===2&&css.backgroundSize==='144px 400%'&&Math.abs(parseFloat(css.backgroundPositionY)-Math.min(i,3)*100/3)<.001)
   ok(kind+' one rail '+i,owner.getAnimations({subtree:true}).filter(a=>a.animationName==='sakura53Breeze').length===1)
   const breeze=()=>owner.getAnimations({subtree:true}).find(a=>a.animationName==='sakura53Breeze')
   const original=breeze(),rush=()=>getComputedStyle(track,'::after')
   state.fastMode=true
   ok(kind+' Fast petals '+i,breeze()===original&&read().animationDuration===seconds+'s'&&Math.abs(parseFloat(read().backgroundPositionY)-Math.min(i,3)*100/3)<.001)
   ok(kind+' Fast flash '+i,rush().animationName==='sakura52Rush'&&rush().pointerEvents==='none')
   state.dragging=true
   ok(kind+' Fast pause '+i,read().animationPlayState==='paused'&&rush().animationPlayState==='paused')
   state.dragging=false
   state.fastMode=false
   ok(kind+' Fast off '+i,breeze()===original&&rush().animationName==='none'&&read().animationPlayState==='running')
  }
  for(let i=4;i>0;i--)ticks.children[i].dataset.selected='false'
  ok(kind+' return',read().animationDuration==='7.2s')
  for(const k of ['pointerDown','dragging']){
   state[k]=true
   ok(kind+' hold '+k,read().animationPlayState==='paused')
   state[k]=false
   ok(kind+' release '+k,read().animationPlayState==='running')
  }
  for(const [el,key,value] of [[owner,'locked',true],[owner,'disabled',''],[owner,'reducedMotion',true],
    [owner.parentElement,'disabled',''],[owner.parentElement,'state','closed'],[owner.parentElement,'modelPickerView','advanced'],
    [document.documentElement,'documentHidden',''],[document.documentElement,'dotHighContrast','']]){
   const prev=el.dataset[key]
   el.dataset[key]=value
   ok(kind+' stop '+el.id+' '+key,quiet())
   if(prev===undefined)delete el.dataset[key];else el.dataset[key]=prev
   ok(kind+' resume '+el.id+' '+key,read().animationName==='sakura53Breeze')
  }
  ticks.replaceChildren()
 }
 box.style.width='0px'
 breeze($('state'),$('track'),$('secondary'),'classic',[$('tint'),$('secondary')])
 ok('lowest visible',box.offsetWidth===0&&parseFloat(fx('before').width)>144)
 box.style.width='240px'
 state.highlighted='true'
 ok('Ultra',has('before','sakura52Bloom')&&fx('after').animationName==='none')
 state.highlighted='false';state.fastMode='true'
 ok('Fast',has('after','sakura52Rush')&&has('before','sakura53Breeze'))
 state.highlighted='true'
 ok('both',has('before','sakura52Stars')&&has('after','sakura52Comet')&&box.offsetWidth===240)
 ok('timings',fx('before').animationDuration==='0.35s, 3.6s'&&fx('after').animationDuration==='2.4s')
 ok('no double stack',!has('before','sakura52Bloom')&&!has('after','sakura52Rush'))
 $('slider').parentElement.dataset.state='closed'
 ok('closed',fx('before').animationName==='none'&&fx('after').animationName==='none')
 $('slider').parentElement.dataset.state='open'
 box.style.width='2px'
 ok('short fill',parseFloat(fx('after').width)>100&&box.offsetWidth===2)
 box.style.width='240px'
 state.locked='true'
 ok('locked',fx('before').animationName==='none'&&fx('after').animationName==='none')
 state.locked='false'
 state.dragging='true'
 ok('drag',fx('before').animationPlayState==='paused'&&fx('after').animationPlayState==='paused')
 state.dragging='false';ok('resume',[fx('before'),fx('after')].every(v=>v.animationPlayState.split(', ').every(x=>x==='running'))&&has('before','sakura52Stars')&&has('after','sakura52Comet'));state.reducedMotion='true'
 ok('reduced',fx('before').animationName==='none'&&fx('after').animationName==='none')
 state.reducedMotion='false'
 ok('no purple', ['max','fast','particles','mask'].every(id=>cs(id).visibility==='hidden'))
 ok('gentle',cs('slider').getPropertyValue('--sx-peak').trim()==='0.55')
 state.highlighted='false'
 $('track').className='Fill-cLAqBM'
 ok('alternate track',has('after','sakura52Rush'))
 $('track').className='Track-eoFI82';state.highlighted='true'
 const orbit=$('tint'),anim=(el,p='before')=>getComputedStyle(el,'::'+p)
 const none=el=>['before','after'].every(p=>anim(el,p).animationName==='none')
 const still=()=>[orbit,$('track'),$('secondary')].every(none)
 const persistent=()=>anim(orbit).animationName==='sakura53Orbit'
 ok('no extra rails',none($('secondary'))&&none(orbit))
 state.hasOrbit='true';state.fastMode='false';state.highlighted='false'
 const rail=document.createElement('div')
 rail.dataset.joined='true'
 rail.innerHTML='<div class="Track-tn5hVX"><div class="Range-Vt7erK"><div class="Field-yhYNmY" id="cssField"><div class="Highlight-bMWmjp" id="cssTint"></div></div></div></div>'
 $('state').append(rail)
 state.cssAnimations='true';state.lenses='false'
 ok('css joined',anim($('cssField')).animationName==='sakura53Orbit'&&cs('cssTint').display==='none')
 rail.dataset.joined='false'
 ok('css minimum',none($('cssField'))&&anim(rail.firstElementChild).animationName==='sakura53Breeze')
 rail.remove();delete state.cssAnimations;delete state.lenses
 ok('available only',!persistent())
 orbit.parentElement.dataset.modelPickerPowerSliderOrbitField='true'
 ok('new persistent',persistent()&&none($('track')))
 state.dragging='true'
 ok('new drag',anim(orbit).animationPlayState==='paused')
 state.dragging='false';state.fastMode='true'
 ok('new fast',anim(orbit).animationDuration==='3.2s')
 state.lenses='false';state.fastMode='false'
 ok('preview without orbit',!persistent())
 const section=document.createElement('div')
 section.dataset.variant='orbit'
 section.innerHTML='<span data-selected="true"></span>'
 $('state').append(section)
 const savedClass=orbit.className
 orbit.dataset.unhighlighted='false';orbit.className='native-fill'
 ok('persistent selected tick',persistent()&&anim(orbit).backgroundImage.includes('data:image/svg+xml')&&cs('tint').backgroundImage.includes('gradient'))
 state.dragging='true'
 ok('selected tick drag',anim(orbit).animationPlayState==='paused')
 state.dragging='false'
 state.fastMode='true'
 ok('selected fast',anim(orbit).animationDuration==='3.2s'&&anim(orbit,'after').animationName==='sakura52Comet')
 state.fastMode='false'
 section.firstChild.dataset.selected='false'
 ok('tick preview quiet',none(orbit))
 section.remove();orbit.className=savedClass;delete orbit.dataset.unhighlighted
 state.lenses='true'
 delete state.hasOrbit;delete state.fastMode
 ok('independent selected',persistent())
 state.fastMode='false';state.hasOrbit='true'
 ok('engaged lenses',persistent())
 state.reducedMotion='true'
 ok('still rail when reduced',none(orbit)&&anim(orbit).backgroundImage.includes('data:image/svg+xml'))
 state.reducedMotion='false'
 ok('moving rail restored',persistent()&&anim(orbit).animationDuration==='5.6s')
 state.dragging='true'
 ok('engaged drag pause',anim(orbit).animationPlayState==='paused')
 state.dragging='false'
 ok('engaged resume',anim(orbit).animationPlayState==='running')
 delete state.lenses
 ok('settings scroll paper',cs('settingsScroll').backgroundImage.startsWith('linear-gradient(120deg,'))
 ok('settings inner clear',cs('settingsInner').backgroundColor==='rgba(0, 0, 0, 0)')
 ok('danger unchanged',cs('danger').backgroundColor==='rgb(255, 0, 0)')
 ok('petal settings card',cs('petalCard').borderRadius==='15px')
 ok('petal tab gradient',cs('petalTab').backgroundImage.includes('gradient'))
 ok('petal entry',cs('petalEntry').backgroundImage.includes('gradient')&&cs('petalEntry').backdropFilter.includes('blur'))
 ok('petal send',cs('sendDemo').backgroundColor==='rgb(189, 57, 117)')
 ok('stop unchanged',cs('stopDemo').backgroundColor==='rgb(255, 0, 0)')
 ok('dots title',cs('dotTitle').backgroundImage.includes('0.48'))
 const dots=$('dots')
 dots.remove()
 ok('chat fade restored',cs('dotFade').backgroundImage==='none'&&cs('dotFade').backgroundColor==='rgb(255, 255, 255)')
 ok('chat title restored',cs('dotTitle').backgroundImage.includes('0.36'))
 $('pageOwner').append(dots)
 ok('dots title restored',cs('dotTitle').backgroundImage.includes('0.48'))
 ok('dot bubble',cs('mineDot').backgroundColor==='rgba(250, 219, 234, 0.75)'&&cs('mineDot').color==='rgb(87, 56, 74)')
 ok('dot assistant',cs('otherDot').backgroundColor==='rgb(0, 0, 255)')
 ok('dot glass',cs('dotInput').backdropFilter==='blur(6px) saturate(1.075)')
 ok('dots soft fade',cs('dotFade').backgroundImage.includes('0.16'))
 delete orbit.parentElement.dataset.modelPickerPowerSliderOrbitField
 delete state.hasOrbit
 ok('dots wallpaper',cs('dots').backgroundImage.startsWith('linear-gradient(120deg,')&&cs('thread').backgroundColor==='rgba(0, 0, 0, 0)')
 ok('settings paper',cs('settings').backgroundImage.startsWith('linear-gradient(120deg,')&&cs('nav').backgroundImage.startsWith('linear-gradient(120deg,'))
 ok('floating excluded',cs('floating').backgroundImage==='none')
 ok('settings wrapper',cs('wrap').backgroundImage.startsWith('linear-gradient(120deg,'))
 ok('profile paper',cs('profile').backgroundImage===cs('main').backgroundImage&&cs('profile').backgroundPosition===cs('main').backgroundPosition&&cs('profile').backgroundSize===cs('main').backgroundSize)
 ok('profile body',cs('profileBody').backgroundColor==='rgba(0, 0, 0, 0)')
 ok('profile artwork',cs('site').backgroundColor==='rgb(255, 0, 0)')
 ok('profile excluded',cs('notProfile').backgroundImage==='none')
 ok('library',cs('library').backgroundColor.includes('0.65'))
 state.orbit='true';state.fastMode='false';state.highlighted='false'
 ok('persistent',persistent()&&anim(orbit,'after').animationName==='sakura53Join'&&none($('track')))
 ok('persistent clip',cs('tint').clipPath!=='none'&&cs('tint').height==='24px'&&anim(orbit).pointerEvents==='none'&&anim(orbit,'after').pointerEvents==='none')
 ok('persistent pattern',anim(orbit).backgroundImage.includes('data:image/svg+xml')&&anim(orbit).backgroundSize==='160px 24px'&&anim(orbit).animationDuration==='5.6s')
 state.fastMode='true'
 ok('persistent fast',persistent()&&anim(orbit).animationDuration==='3.2s'&&anim(orbit,'after').animationName==='sakura52Comet'&&anim(orbit,'after').animationDuration==='1.6s')
 state.highlighted='true'
 ok('orbit takes priority',none($('track'))&&none($('secondary'))&&persistent()&&anim(orbit,'after').animationName==='sakura52Comet')
 state.highlighted='false'
 for(const flag of ['dragging','pointerDown']){
  state[flag]='true'
  ok('pause '+flag,['before','after'].every(p=>anim(orbit,p).animationPlayState==='paused'))
  state[flag]='false'
  ok('resume '+flag,['before','after'].every(p=>anim(orbit,p).animationPlayState==='running'))
 }
 for(const [el,attr,value] of [
  [$('state'),'data-disabled',''],[$('state'),'aria-disabled','true'],[$('state'),'data-locked','true'],
  [$('state'),'data-reduced-motion','true'],[$('slider'),'aria-hidden','true'],[$('slider'),'hidden',''],
  [$('panel'),'data-active','false'],[$('panel'),'data-state','closed'],[$('panel'),'data-model-picker-view','advanced'],
  [document.documentElement,'data-document-hidden',''],[document.documentElement,'data-reduced-motion','true']
 ]){
  const prev=el.getAttribute(attr)
  el.setAttribute(attr,value)
  ok('stop '+(el.id||'html')+' '+attr,still())
  if(prev===null)el.removeAttribute(attr);else el.setAttribute(attr,prev)
  ok('restart '+(el.id||'html')+' '+attr,persistent())
 }
 const halo=()=>anim($('infinity')).animationName==='sakura53Halo'
 const icon=$('infinity'),elapsed=$('elapsed')
 ok('native pill preserved',cs('outerPill').borderRadius==='30px'&&cs('outerPill').borderTopWidth==='1px')
 for(const id of ['innerPill','flexPill'])ok(id+' no duplicate',cs(id).backgroundImage==='none'&&cs(id).boxShadow==='none')
 ok('round halo',anim($('liveInfinity')).borderRadius==='50%'&&anim($('liveInfinity')).top==='0px')
 ok('working nested',anim($('liveInfinity')).animationName==='sakura53Halo'&&cs('liveTime').color==='rgb(135, 87, 111)')
 ok('working flex',anim($('flexInfinity')).animationName==='sakura53Halo')
 ok('sleeping native',none($('sleepInfinity')))
 ok('timer',halo()&&anim(icon).pointerEvents==='none'&&cs('pill').backgroundImage.includes('gradient')&&cs('elapsed').color==='rgb(135, 87, 111)')
 ok('portal',anim($('portal')).animationName==='sakura53Halo'&&anim($('progress')).animationName==='sakura53Halo'&&cs('shared').backgroundImage==='none')
 ok('unrelated timers',none($('unrelated'))&&none($('other')))
 elapsed.textContent='10分 23秒'
 ok('timer stable',elapsed.textContent==='10分 23秒'&&cs('elapsed').animationName==='none'&&cs('working').animationName==='none'&&cs('elapsed').fontVariantNumeric==='tabular-nums')
 icon.classList.replace('text-persistent','text-secondary')
 ok('sleep',none(icon)&&cs('pill').backgroundImage==='none'&&cs('elapsed').color!=='rgb(135, 87, 111)')
 icon.classList.replace('text-secondary','text-persistent')
 document.documentElement.dataset.documentHidden=''
 ok('working nested hidden',none($('liveInfinity'))&&none($('flexInfinity')))
 ok('hidden timer',none(icon));delete document.documentElement.dataset.documentHidden
 document.documentElement.dataset.reducedMotion='true'
 ok('reduced timer',none(icon));delete document.documentElement.dataset.reducedMotion
 for(let i=0;i<4;i++){
  $('theme').disabled=true;const sheet=$('level'+i);sheet.media='all'
  ok('persistent intensity '+i,i===0?still()&&none(icon)&&cs('trace').display==='none':persistent()&&halo()&&+anim(orbit).opacity===[0,.55,.76,.98][i])
  sheet.media='not all';$('theme').disabled=false
 }
 state.orbit='false';state.highlighted='true'
 for(let i=0;i<4;i++){
  $('theme').disabled=true;const sheet=$('level'+i);sheet.media='all'
  ok('intensity'+i,i===0?fx('after').animationName==='none':has('after','sakura52Comet')&&parseFloat(cs('slider').getPropertyValue('--sx-peak'))===[0,.55,.76,.98][i])
  sheet.media='not all';$('theme').disabled=false
 }
 ok('selection',getComputedStyle($('user'),'::selection').backgroundColor==='rgb(247, 189, 214)')
 ok('scroll',cs('scroll').scrollbarWidth==='thin')
 ok('reply spacing',cs('reply').paddingTop==='10px'&&cs('reply').paddingLeft==='16px'&&cs('reply').boxSizing==='border-box')
 const topBar=$('top')
 function fades(){
  const c=cs('top')
  return c.backgroundColor==='rgba(0, 0, 0, 0)'&&c.backgroundImage.startsWith('linear-gradient(')&&
    c.backgroundImage.includes('rgba(255, 241, 247, 0.36)')&&c.backgroundImage.endsWith('rgba(255, 241, 247, 0))')&&c.backdropFilter==='none'
 }
 ok('empty titlebar',fades())
 topBar.innerHTML='<span>Studio</span><button id="action" style="-webkit-app-region:no-drag">Menu</button>'
 const action=$('action'),r=action.getBoundingClientRect()
 ok('titled bar',fades()&&cs('top').webkitAppRegion==='drag'&&cs('action').webkitAppRegion==='no-drag'&&document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)===action)
 topBar.setAttribute('aria-hidden','true')
 ok('hidden titlebar',cs('top').backgroundImage==='none')
 topBar.removeAttribute('aria-hidden')
 ok('input',cs('composer').backgroundColor.startsWith('rgba(255, 247, 251,'))
 ok('bubble alpha',cs('reply').backgroundColor.includes('0.45')&&cs('user').backgroundColor.includes('0.75'))
 ok('bubble',cs('user').borderRadius==='18px'&&cs('reply').backgroundColor.includes('255, 250, 246'))
 ok('sidebar',cs('side').boxShadow.includes('0.88')&&cs('side').backgroundImage.startsWith('linear-gradient(120deg,'))
 const strips=()=>['::before','::after'].map(p=>getComputedStyle($('footer'),p).backgroundColor)
 ok('footer clear',strips().every(c=>c==='rgba(0, 0, 0, 0)'))
 for(const attr of ['data-thread-footer-opaque','data-thread-focus-mode']){
   $('outer').setAttribute(attr,'true')
   ok(attr+' preserved',strips().every(c=>c==='rgb(255, 192, 203)'))
   $('outer').removeAttribute(attr)
 }
 ok('glass',cs('composer').backdropFilter==='blur(6px)'&&cs('outer').backdropFilter==='none')
 ok('plain',cs('code').backgroundColor==='rgba(255, 245, 249, 0.65)'&&cs('code').backdropFilter==='blur(3px)')
 ok('header',cs('head').backgroundColor.includes('252, 222, 235')&&cs('head').borderBottomLeftRadius==='0px')
 ok('inset',cs('code').padding==='14px 18px'&&cs('code').borderTopLeftRadius==='0px'&&cs('lang').padding==='0px')
 ok('table',cs('th').backgroundColor.includes('252, 222, 235')&&cs('td').backgroundColor.includes('255, 245, 249'))
 ok('chat petals',cs('user').backgroundImage.includes('data:image/svg+xml')&&cs('user').backgroundRepeat.includes('no-repeat'))
 ok('answer rule',cs('reply').backgroundImage.includes('gradient')&&cs('reply').animationName==='none')
 ok('header shimmer still',cs('head').backgroundImage.includes('gradient')&&cs('head').animationName==='none')
 const cellAction=document.createElement('button'),restingCell=cs('td').backgroundColor
 $('td').append(cellAction);cellAction.focus()
 ok('table focus row',cs('td').backgroundColor!==restingCell&&cs('td').backgroundColor!=='rgba(0, 0, 0, 0)')
 cellAction.remove()
 ok('row after focus',cs('td').backgroundColor.includes('255, 245, 249'))
 $('user').dataset.userMessageHasPrompt='false'
 ok('file only',cs('user').backgroundImage==='none')
 delete $('user').dataset.userMessageHasPrompt
 for(const [language,expected] of [['python','248, 243, 247'],['c++','248, 243, 247'],['markdown','255, 250, 242'],['json','250, 240, 244'],['diff','0, 0, 0, 0']]){
  $('lang').dataset.language=language;ok(language,cs('code').backgroundColor.includes(expected))
 }
 $('lang').dataset.language='plaintext'
 ok('zoom',(parseFloat(cs('main').backgroundSize)>=innerWidth*1.2-1)&&cs('main').backgroundPosition.startsWith('100%'))
 ok('model',cs('model').color==='rgb(121, 86, 106)')
 const samples=document.createElement('section')
 samples.innerHTML=`
 <div data-composer-model-picker><button id="trigger" aria-expanded=true>
   <span id="modelName" class="ModelPickerTriggerModelLabel-a" style="color:blue">Model</span>
   <span id="modelEffort" class="ModelPickerTriggerEffortLabel-x" style="color:blue"><span data-reasoning-effort id="effortText">高</span></span>
   <span id="lock" data-reasoning-effort class="LockedEffort-demo" style="color:gray">锁定</span>
 </button></div>
 <div data-model-picker-view="simple" id="choices" role="group">
   <div data-model-picker-view-toggle id="toggle" data-interactive=true>
     <span class="ViewToggleEffortLabel-x" data-orbit=true id="orbitLabel" style="color:blue"><span class="HoldLabel-z" id="hold" style="-webkit-text-fill-color:transparent">持续</span></span>
     <span class="ViewToggleEffortLabel-x" data-power-disabled=true id="dimLabel" style="color:gray">不可用</span>
   </div>
   <div class="HeaderShortcuts-example"><div class="FastModeToggleContent-demo" data-fast-mode-enabled=true id="fastIcon" style="color:blue"></div></div>
   <div data-model-picker-list>
     <button role="menuitemradio" data-model-selected=true id="chosen">Model</button>
     <button role="menuitemradio" data-model-selected=true disabled id="locked" style="background:gray">Locked</button>
   </div>
   <div data-model-picker-power-slider id="modernPower">
     <span data-css-animations=true data-fast-mode=false data-has-orbit=true data-lenses=false data-highlighted=false id="modern">
       <span class="Track-demo" id="backTrack" style="background-color:gray"></span>
       <div data-joined=false id="visual"><div class="Track-test" style="position:relative;overflow:hidden;height:24px;width:220px">
         <div class="Range-test Range-new" id="moving" style="transform:translateX(-30%);overflow:hidden">
           <div class="Field-test" id="paint" style="transform:translateX(30%)">
             <div class="Highlight-native" id="nativeGlow" style="background:blue"></div>
             <div class="Dots-native" id="nativeDots"></div>
           </div>
         </div>
       </div></div>
       <span class="Tick-test" data-selected=false id="tick"></span>
       <span class="Thumb-test" id="bud" style="height:28px;width:28px;display:block"></span>
       <span class="Thumb-test SingleTick-demo" id="symbol" data-joining=true style="background-color:transparent"><svg></svg></span>
     </span>
   </div>
 </div>
 <div data-app-shell-leading-sidebar>
   <button data-sidebar-destination aria-current=page id="dest"></button>
   <div data-sidebar-active-conversation=true><button data-sidebar-cycle-item id="selectedChat"></button></div>
   <button data-sidebar-cycle-item id="idleChat"></button>
   <button data-sidebar-destination aria-current=page data-destructive id="dangerNav" style="background:red"></button>
 </div>
 <div data-settings-nav-scroll-container><button data-settings-panel-slug="general" data-active=true id="general"></button></div>
 <div data-settings-panel="general"><input type=search id="find"><div role=alertdialog><input type=text id="warning" style="border-color:red"></div></div>
 <div data-app-shell-tab-row><button role=tab aria-selected=true id="tabNav"></button></div>
 <button data-home-suggestion-id data-highlighted=true id="suggest"></button>
 <button data-home-suggestion-id data-highlighted=true class="absolute inset-0" style="background:transparent" id="overSuggestion"><span class="sr-only">Sample</span></button>
 <button data-home-suggestion-id data-highlighted=true style="background:transparent" id="onlySuggestion"><span class="sr-only">Sample</span></button>
 <div data-search-result-key aria-selected=true id="searchChoice"></div>
 <div data-search-tabs><button role=tab aria-selected=true id="searchTab"></button></div>
 <div data-library-card><span data-library-item-title id="book"></span><div data-library-card-artwork style="background:red" id="art"></div></div>
 <div data-library-card aria-selected=true id="fileSelected" style="background:blue"></div>
 <div class="messaging-root"><div data-dot-link-card id="dotLink"></div><div data-dot-file-card id="dotFile"></div></div>
 <div class="messaging-root" data-dot-high-contrast=true id="contrastDot"></div>
 <div data-turn-response><button data-turn-disclosure-button aria-expanded=true id="disclosure"></button>
   <p><code id="inline">sample</code></p><blockquote id="quote">sample</blockquote>
   <ol><li id="listItem">One <strong id="important">重点</strong><kbd id="keyCap">Ctrl</kbd><a href="#quote" id="readLink">阅读</a></li></ol>
   <div role=alert><blockquote id="warningQuote">提示</blockquote><p><strong id="warningStrong" style="color:red">警告</strong></p></div>
   <div data-diff><p><code id="diffInline">保持原色</code></p></div>
   <div data-code-block data-language="python" id="host"><div data-code-block-source id="hostSource"><pre><code id="syntax" style="color:blue"></code></pre></div></div>
   <div data-code-block data-language="md"><div data-code-block-source id="mdSource"></div></div>
   <div data-code-block data-language="toml"><div data-code-block-source id="configSource"></div></div>
   <div data-code-block data-language="diff"><div data-code-block-source id="diffSource"></div></div>
   <div data-code-block data-language="python"><div data-code-block-source id="previewSource"></div><div data-code-block-preview></div></div>
 </div>
 <div data-composer-appearance data-composer-drag-active style="background:red" id="dragTarget"><textarea></textarea></div>
 <div data-composer-appearance class="HomeComposer-x AnimateComposerSurface-x" id="homeOuter"><div class="Body-x ComposerSurface-x" id="homeInner"><textarea></textarea></div></div>`
 $('main').append(samples)
 const mark='rgb(166, 47, 100)',ink='rgb(87, 56, 74)',blue='rgb(0, 0, 255)',gray='rgb(128, 128, 128)',red='rgb(255, 0, 0)'
 const gradient=id=>cs(id).backgroundImage.includes('gradient')
 const transparent=id=>cs(id).backgroundColor==='rgba(0, 0, 0, 0)'
 ok('trigger and fitted effort',cs('modelName').color===ink&&cs('modelEffort').color===mark&&cs('effortText').color===mark)
 ok('disabled and locked effort retained',cs('lock').color===gray&&cs('dimLabel').color===gray)
 ok('persistent label and fast',cs('orbitLabel').color===mark&&cs('fastIcon').color===mark)
 ok('activation progress intact',cs('hold').webkitTextFillColor==='rgba(0, 0, 0, 0)')
 ok('model choice',gradient('chosen')&&cs('locked').backgroundColor===gray&&gradient('choices'))
 ok('bud decoration',cs('bud').backgroundImage.includes('data:image/svg+xml')&&$('bud').offsetHeight===28)
 ok('native icon visible',transparent('symbol')&&cs('symbol').backgroundImage==='none')
 document.documentElement.dataset.dotHighContrast=''
 ok('client contrast opt-out',cs('modelEffort').color===blue&&!gradient('choices')&&cs('main').backgroundImage==='none'&&none(orbit)&&none(icon))
 delete document.documentElement.dataset.dotHighContrast
 ok('track underlay',cs('backTrack').backgroundColor!=='rgb(128, 128, 128)'&&cs('tick').color.includes('166, 47, 100'))
 ok('one set of decorations',cs('nativeGlow').display==='none'&&cs('nativeDots').display==='none')
 const modes=[
   [false,false,false,'sakura53Breeze','none'],[true,false,false,'sakura52Bloom','none'],
   [false,true,false,'sakura53Breeze','sakura52Rush'],[true,true,false,'sakura52Stars','sakura52Comet'],
   [false,false,true,'sakura53Orbit','sakura53Join'],[false,true,true,'sakura53Orbit','sakura52Comet']
 ]
 const move=cs('moving').transform,paint=$('paint'),modern=$('modern').dataset
 const visibleTrack=$('moving').parentElement,tickRail=document.createElement('div')
 tickRail.className='TickRail-test Track-test'
 $('modern').append(tickRail)
 $('moving').style.transform='translateX(-100%)'
 breeze($('modern'),visibleTrack,tickRail,'modern',[paint,$('backTrack'),tickRail])
 ok('current minimum',cs('moving').transform.includes('-220')&&parseFloat(anim(visibleTrack).width)===364)
 modern.fastMode='true'
 ok('current minimum Fast',anim(visibleTrack).animationName==='sakura53Breeze'&&anim(visibleTrack,'after').animationName==='sakura52Rush'&&none(paint)&&none($('backTrack')))
 modern.fastMode='false'
 $('moving').style.transform='translateX(-30%)'
 tickRail.remove()
 for(const [i,[highlighted,fastMode,joined,before,after]] of modes.entries()){
   Object.assign(modern,{highlighted,fastMode})
   $('visual').dataset.joined=joined
   const onTrack=!highlighted&&!joined,target=onTrack?visibleTrack:paint,effect=before==='none'?'after':'before'
   ok('current rail '+i,anim(target).animationName.includes(before)&&anim(target,'after').animationName===after&&none($('backTrack'))&&none(onTrack?paint:visibleTrack))
   ok('current clip '+i,cs('moving').transform===move&&cs('moving').overflow==='hidden'&&anim(target,effect).pointerEvents==='none')
   modern.pointerDown='true'
   ok('current drag '+i,anim(target).animationPlayState==='paused'&&anim(target,'after').animationPlayState==='paused')
   modern.pointerDown='false'
   ok('current resume '+i,anim(target,effect).animationPlayState==='running')
 }
 $('choices').dataset.modelPickerView='advanced'
 ok('current list stops',none(paint))
 $('choices').dataset.modelPickerView='simple'
 modern.locked=true
 ok('current lock stops',none(paint)&&cs('bud').backgroundImage==='none'&&cs('backTrack').backgroundColor===gray&&cs('moving').backgroundImage==='none')
 modern.locked=false
 for(const id of ['dest','selectedChat','general','suggest'])ok('selected '+id,gradient(id))
 for(const id of ['overSuggestion','onlySuggestion'])ok('transparent home '+id,transparent(id)&&!gradient(id))
 ok('search and tab feedback',gradient('searchChoice')&&cs('searchTab').transitionDuration.includes('0.16s'))
 ok('other rows untouched',!gradient('idleChat')&&cs('dangerNav').backgroundColor===red)
 const times=id=>cs(id).transitionDuration
 ok('navigation feedback',times('dest').includes('0.185s')&&times('selectedChat').includes('0.185s')&&!times('dangerNav').includes('0.185s'))
 const entry=$('homeInner').querySelector('textarea')
 entry.focus()
 ok('focus border',times('homeInner').includes('0.155s')&&cs('homeInner').transitionProperty==='box-shadow, border-color')
 ok('fast edge',times('fastIcon').includes('0.135s'))
 document.documentElement.dataset.reducedMotion='true'
 ok('still feedback',times('homeInner')==='0s'&&times('dest')==='0s'&&times('fastIcon')==='0s')
 delete document.documentElement.dataset.reducedMotion
 entry.blur()
 ok('search selected',!transparent('searchChoice')&&cs('searchTab').color===mark&&cs('tabNav').color===mark)
 ok('settings field',cs('find').caretColor===mark&&cs('warning').borderTopColor===red)
 ok('library title',cs('book').color===ink&&cs('art').backgroundColor===red&&cs('fileSelected').backgroundColor===blue)
 ok('dots link and file',cs('dotLink').boxShadow!=='none'&&cs('dotFile').boxShadow!=='none')
 ok('dots high contrast',cs('contrastDot').backgroundImage==='none')
 ok('quote and inline',!transparent('quote')&&!transparent('inline')&&cs('disclosure').color===mark)
 ok('reading quote',gradient('quote')&&cs('inline').boxShadow!=='none')
 ok('reading marker',getComputedStyle($('listItem'),'::marker').color===mark)
 ok('reading shortcuts',cs('keyCap').boxShadow!=='none'&&cs('important').color==='rgb(112, 40, 70)')
 ok('reading exclusions',transparent('warningQuote')&&cs('warningStrong').color===red&&transparent('diffInline'))
 ok('reading link',parseFloat(cs('readLink').textUnderlineOffset)>0)
 ok('quiet chat',!$('reply').getAnimations({subtree:true}).length)
 ok('code host',cs('hostSource').backgroundColor.includes('248, 243, 247')&&cs('syntax').color===blue)
 ok('md host',cs('mdSource').backgroundColor.includes('255, 250, 242'))
 ok('config host',cs('configSource').backgroundColor.includes('250, 240, 244'))
 ok('native preview and diff',transparent('diffSource')&&transparent('previewSource'))
 ok('one home surface',cs('homeOuter').backdropFilter==='none'&&cs('homeInner').backdropFilter.startsWith('blur(6px)'))
 ok('drag target retained',cs('dragTarget').backgroundColor===red&&cs('dragTarget').backdropFilter==='none')
 $('theme').disabled=true;$('opaque').media='all'
 ok('opaque code no wasted blur',cs('hostSource').backdropFilter==='none')
 ok('pale accent readable',parseInt(cs('modelEffort').color.slice(4))<120&&cs('moving').backgroundColor==='rgb(255, 253, 251)')
 $('opaque').media='not all';$('theme').disabled=false
 ok('hoverRule',[...$('theme').sheet.cssRules].some(r=>r.cssText.includes('button:enabled')&&r.cssText.includes(':hover')))
 document.documentElement.dataset.theme='dark'
 state.orbit='true'
 ok('night rail',persistent()&&none(icon)&&cs('pill').backgroundImage==='none')
 ok('night model',gradient('choices')&&cs('modelName').color==='rgb(255, 234, 244)'&&cs('modelEffort').color==='rgb(255, 179, 214)')
 ok('night titlebar',gradient('top')&&gradient('dest')&&gradient('side'))
 ok('night code',cs('hostSource').backgroundColor.includes('41, 32, 49')&&cs('syntax').color===blue&&transparent('previewSource')&&transparent('diffSource'))
 ok('night reading',!transparent('quote')&&!transparent('inline')&&cs('mdSource').backgroundColor.includes('62, 48, 50'))
 ok('night details',gradient('quote')&&gradient('reply')&&cs('user').backgroundImage.includes('data:image/svg+xml')&&cs('important').color==='rgb(255, 219, 235)')
 ok('night safety',cs('dangerNav').backgroundColor===red&&cs('warning').borderTopColor===red&&cs('locked').backgroundColor===gray)
 modern.fastMode=false;$('visual').dataset.joined='false'
 ok('night breeze',anim(visibleTrack).animationName==='sakura53Breeze'&&none(paint))
 document.documentElement.dataset.dotHighContrast=''
 ok('night contrast',!gradient('choices')&&!gradient('dest')&&none(visibleTrack)&&transparent('hostSource'))
 delete document.documentElement.dataset.dotHighContrast
 ok('native dot dark',cs('mineDot').backgroundColor==='rgb(0, 0, 255)')
 ok('night pages',['dots','wrap','profile'].every(id=>cs(id).backgroundImage.startsWith('linear-gradient(120deg,')&&cs(id).boxShadow.includes('0.88')))
 ok('dark',cs('main').backgroundImage.startsWith('linear-gradient(120deg,')&&cs('main').boxShadow.includes('0.88')&&gradient('fill'))
 $('theme').disabled=true;$('opaque').media='all'
 ok('native dark orbit',still()&&none(icon)&&cs('pill').backgroundImage==='none')
 ok('native dark model',none(visibleTrack)&&none(paint)&&!gradient('choices')&&cs('modelName').color===blue&&cs('modelEffort').color===blue)
 ok('native dark titlebar',!gradient('top')&&!gradient('side')&&!gradient('dest'))
 ok('native dark code',transparent('hostSource')&&cs('fill').backgroundImage==='none')
 ok('no optional dark details',!gradient('quote')&&!gradient('reply')&&!cs('user').backgroundImage.includes('data:image/svg+xml'))
 $('opaque').media='not all';$('theme').disabled=false
 document.documentElement.dataset.theme='light'
 $('theme').disabled=true;$('plain').disabled=false
 ok('lite orbit',still()&&none(icon)&&cs('trace').display==='none'&&cs('outline').opacity==='1')
 ok('lite plain picker',none(visibleTrack)&&none(paint)&&!gradient('choices')&&!gradient('dest')&&cs('bud').backgroundImage==='none'&&times('dest')==='0s')
 ok('custom model accent',cs('modelEffort').color==='rgb(103, 75, 144)'&&cs('orbitLabel').color===cs('modelEffort').color)
 state.orbit='false'
 ok('noGlass',cs('composer').backdropFilter==='none')
 ok('left',cs('main').backgroundPosition.startsWith('0%')&&cs('main').backgroundSize==='cover')
 ok('vertical',cs('main').backgroundPositionY==='83%')
 ok('custom rail',cs('side').backgroundColor==='rgb(171, 205, 239)')
 ok('custom fill',cs('fill').backgroundColor==='rgb(103, 75, 144)')
 ok('no custom motion',fx('before').animationName==='none'&&fx('after').animationName==='none')
 ok('lite effects',cs('burst').display==='none'&&['max','fast','particles','mask'].every(id=>cs(id).visibility==='hidden'))
 ok('lite titlebar',fades())
 ok('lite',cs('knob').boxShadow==='none'&&cs('fill').backgroundImage==='none')
 ok('opacity',cs('user').backgroundColor.includes('0.34')&&cs('reply').backgroundColor.includes('0.2'))
 ok('lite cards',cs('code').backdropFilter==='none'&&cs('code').backgroundColor.includes('255, 249, 240'))
 ok('lightweight reading',!gradient('quote')&&!gradient('head')&&!gradient('reply')&&cs('user').backgroundImage==='none')
 ok('dot cream opacity',cs('mineDot').backgroundColor==='rgba(251, 219, 217, 0.34)')
 ok('dot lite',cs('dotInput').backdropFilter==='none')
 ok('cream pages',['dots','wrap','profile'].every(id=>cs(id).backgroundColor==='rgb(255, 247, 236)'))
 ok('cream footer',strips().every(c=>c==='rgba(0, 0, 0, 0)'))
 ok('cream',cs('main').backgroundColor==='rgb(255, 247, 236)')
 document.body.textContent=JSON.stringify(tests);document.head.innerHTML=''
}
fs.writeFileSync(page,`<!doctype html><style>.Range-CJS9gM{background-color:blue}.ComposerSurface-kBJVbE{backdrop-filter:blur(20px)}</style>
<style media="not all" id="opaque">${opaque.style}</style>
<style>${light.data}</style>${[0,1,2,3].map(i=>'<style media="not all" id="level'+i+'">'+design({effects:i}).style+'</style>').join('')}<style id="theme">${light.style}</style><style id="plain" media="not all">${plain.style}</style>
<header data-app-shell-main-titlebar="true" id="top" style="-webkit-app-region:drag;height:42px"></header><aside id="side" data-app-shell-leading-sidebar></aside><main id="main" data-app-shell-main-pane>
<div data-app-shell-main-pane id="pageOwner"><header id="dotTitle" data-app-shell-main-titlebar="true"></header><div data-app-shell-fade id="dotFade" style="background:white"></div><div class="messaging-root messaging-embedded" id="dots"><div class="thread-pane" id="thread" style="background:white"><div class="message-row self"><div class="message-bubble" id="mineDot" style="background:blue;color:white"></div></div><div class="message-row self assistant"><div class="message-bubble" id="otherDot" style="background:blue"></div></div><div data-dot-composer="true"><div class="ComposerSurface-test" id="dotInput"><textarea></textarea></div></div></div></div></div>
<div class="messaging-root" data-floating id="floating"></div>
<div data-settings-page><div data-settings-card id="petalCard"></div><nav><button role="tab" aria-selected="true" id="petalTab"></button></nav></div>
<div data-composer-appearance><div class="ComposerSurface-demo" id="petalEntry"><textarea></textarea><button data-testid="send-button" id="sendDemo"></button><button data-testid="stop-button" id="stopDemo" style="background:red"></button></div></div>
<div data-settings-panel id="settings"><div data-settings-nav-scroll-container id="nav"></div></div>
<div data-settings-panel="general" class="contents"><div class="flex-1" id="wrap"><div class="overflow-y-auto" id="settingsScroll" style="background:white"><main class="bg-surface" style="background:pink" id="settingsInner"><button style="background:red" id="danger"></button></main></div></div></div><div data-profile-scroll="true" id="profile" style="background:pink"><main class="bg-surface" id="profileBody" style="background:white"><button data-profile-artifact-kind="site" id="site" style="background:red"></button></main></div><div data-profile-scroll="false" id="notProfile"></div><div data-library-card id="library"></div>
<section id="scroll" class="overflow-y-auto"><div id="user" data-user-message-bubble></div>
<div id="reply" data-turn-response data-local-conversation-final-assistant="true"><div id="card" data-code-block><div id="head">Text</div><div id="code" data-code-block-source><pre><code id="lang" data-language="plaintext"></code></pre></div></div><table><thead><tr><th id="th">A</th></tr></thead><tbody><tr><td id="td">B</td></tr></tbody></table></div></section>
<style>.footer-demo::before,.footer-demo::after{content:"";position:absolute;pointer-events:none;background:pink}</style><div id="footer" class="relative footer-demo"><div data-thread-scroll-footer="true"><div data-thread-composer-backdrop><div data-composer-body><div id="outer" data-composer-appearance><div class="ComposerSurface-kBJVbE" id="composer"></div></div></div></div></div></div>
<div data-model-picker-view-toggle><span class="ViewToggleEffortLabel-mpNoee" id="label"></span><span class="ViewToggleModelLabel-test" id="model"></span></div>
<div id="panel" class="SliderMotion-test" data-active="true"><div data-model-picker-power-slider id="slider"><div id="state" data-fast-mode="false" data-highlighted="false">
<div id="track" class="Track-eoFI82" style="position:relative;overflow:hidden;width:260px;height:24px"><div class="Range-CJS9gM" id="fill"></div></div>
<span data-model-picker-power-slider-max-burst id="burst"></span><span id="max" class="MaxEffects-UlPrfl"></span><span id="fast" class="FastParticleClip-Xnp9Xs"><canvas id="particles" class="Particles-P4KylU"></canvas></span>
<div class="Orbit-test" aria-hidden="true"><div id="tint" class="Fill-cLAqBM" style="--power-slider-fill-tint:0.75;position:relative;width:240px;height:24px;overflow:hidden;clip-path:inset(0 14px 0 0 round 12px 0 0 12px)"><span class="TintedMask-okl5cz" id="mask"></span></div></div>
<div class="Section-test"><span id="secondary" class="TickRail-test Track-test"></span></div><span id="knob" class="Thumb-hwJ5wX"></span></div></div></div>
<div id="outerPill" style="border:1px solid pink;border-radius:30px;background:mistyrose"><div role="timer" class="pb-2 text-sm leading-5 select-none"><div id="innerPill"><span id="liveInfinity" class="relative block text-persistent" aria-hidden="true"></span><span id="liveTime" class="text-secondary tabular-nums"></span></div></div></div>
<div id="flexPill" role="timer" class="flex text-sm leading-5 select-none"><span id="flexInfinity" class="relative text-persistent" aria-hidden="true"></span></div>
<div role="timer" class="pb-2 text-sm leading-5 select-none"><span id="sleepInfinity" class="relative text-secondary" aria-hidden="true"></span></div>
<div data-composer-timer-only><div class="rounded-3xl border" id="pill"><div class="order-first" role="timer" id="working"><span aria-hidden="true" class="relative text-persistent" id="infinity"><svg class="outline-test" id="outline"></svg><svg class="trace-test" id="trace"></svg></span>Working <span id="elapsed" class="tabular-nums" style="font-variant-numeric:tabular-nums">12秒</span></div></div></div>
<div data-in-progress-fixed-content><div class="rounded-3xl border" id="shared"><button>Action</button><div data-above-composer-fixed-content-portal><div class="order-first" role="timer"><span aria-hidden="true" class="relative text-persistent" id="portal"></span></div></div></div></div>
<div data-above-composer-progress-content><div class="order-first" role="timer"><span aria-hidden="true" class="relative text-persistent" id="progress"></span></div><div role="timer"><span id="other" class="relative text-persistent" aria-hidden="true"></span></div></div>
<div role="timer" class="order-first"><span id="unrelated" class="relative text-persistent" aria-hidden="true"></span></div>
</main><script>document.getElementById('plain').disabled=true;document.getElementById('plain').media='all';(${test})();</script>`)
const out=cp.execFileSync(engine,['--headless=new','--no-first-run','--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND','--user-data-dir='+path.join(dir,'profile'),'--dump-dom',pathToFileURL(page).href],{encoding:'utf8',windowsHide:true,timeout:22000,maxBuffer:9000000,stdio:['ignore','pipe','ignore']})
const m=out.match(/<body>(\{[^<]+\})<\/body>/)
if(!m)throw Error('No results')
const results=JSON.parse(m[1]);console.log(results)
console.log(Object.keys(results).length,'offline browser checks + 11 generator checks')
if(Object.values(results).includes(false))process.exitCode=1
