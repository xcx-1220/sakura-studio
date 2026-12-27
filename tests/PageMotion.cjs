// Offline interaction checks for the shipped sample. No client, account or files from the user.
'use strict'
const assert=require('node:assert/strict')
const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const {execFileSync}=require('node:child_process'),{pathToFileURL}=require('node:url')
const {design}=require('../src/Design.cjs')
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'SakuraPages-'))
const html=fs.readFileSync(path.join(__dirname,'../preview/output','花笺细节.html'),'utf8')
const engine=path.join(process.env['ProgramFiles(x86)'],'Microsoft/Edge/Application/msedge.exe')
const page=path.join(dir,'run.html')
const off=[design({effects:0}),design({lite:true,effects:3}),design({},false),design({pause:true})]
for(const v of off)assert.doesNotMatch(v.style,/sakura53(Select|Menu|Underline|List)/)
for(const k of ['Select','Menu','Underline','List'])assert.ok(design().style.includes('@keyframes sakura53'+k))

function checkSample(win,width,height,mode){
 const d=win.document,root=d.documentElement
 const $=id=>d.getElementById(id),one=s=>d.querySelector(s),all=s=>Array.from(d.querySelectorAll(s))
 const row=n=>one('[data-page="'+n+'"]'),go=n=>row(n).click(),look=k=>one('[data-look="'+k+'"]').click()
 const cs=(el,p=null)=>win.getComputedStyle(el,p),after=el=>cs(el,'::after')
 const name=el=>after(el).animationName,anim=(el,n)=>el.getAnimations({subtree:true}).find(a=>a.animationName===n&&a.effect.target===el)
 const added=()=>d.getAnimations().filter(a=>a.animationName?.startsWith('sakura'))
 const keys=(el,key,extra={})=>el.dispatchEvent(new win.KeyboardEvent('keydown',{key,bubbles:true,cancelable:true,...extra}))
 const number=x=>Math.round(x*100)/100
 const rect=el=>{const b=el.getBoundingClientRect();return [b.x,b.y,b.width,b.height].map(number).join(',')}
 const fits=el=>{const b=el.getBoundingClientRect();return b.width>0&&b.left>=-1&&b.right<=width+1&&b.top>=-1&&b.bottom<=height+1}
 let count=0
 const test=(v,k)=>{if(!v)throw Error(k);count++}
 const suppressed=win.matchMedia('(prefers-reduced-motion:reduce)').matches||win.matchMedia('(forced-colors:active)').matches
 test(win.innerWidth===width&&win.innerHeight===height,'size')
 test(!!$('power')&&$('effort').textContent==='高','preview startup')
 test(suppressed===(mode!=='motion'),'system flags')
 const box=one('textarea'),menu=$('threadMenu'),plus=$('addMenu'),picker=$('picker')
 function sample(el,k,ms){
   const id='sakura53'+k,move=anim(el,id),edge=after(el)
   test(name(el)===id&&!!move,k+' started '+name(el)+' '+el.id)
   const timing=move.effect.getTiming()
   test(timing.duration===ms&&timing.iterations===1&&timing.delay===0,k+' timing')
   test(edge.pointerEvents==='none'&&edge.position==='absolute',k+' pointer')
   test(move.effect.getKeyframes().every(f=>Object.keys(f).every(x=>
     ['offset','computedOffset','composite','easing','opacity','transform'].includes(x))),k+' properties')
   const before=rect(el)
   move.pause();move.currentTime=0
   const first=edge.transform
   test(Number(edge.opacity)===0,k+' initial')
   move.currentTime=.5*ms
   test(Number(edge.opacity)>.25&&edge.transform!==first,k+' midpoint')
   move.currentTime=.96*ms
   test(rect(el)===before,k+' stable geometry')
   return move
 }
 function safe(){
   test(!added().length&&[row('swatch'),$('title'),menu,plus,picker].every(el=>!name(el).includes('sakura')),'motion suppressed')
 }
 if(suppressed){
   go('swatch');$('more').click();safe()
   $('plus').click();safe()
   $('model').click();safe()
   $('label').click();safe()
   go('search');safe()
   go('settings');$('strength').click();safe()
   go('new');safe()
   return count
 }
 function nav(key){
   go(key)
   test(all('[data-page][aria-current=page]').length===1&&row(key).getAttribute('aria-current')==='page',key+' selection')
   test($('title').textContent===row(key).textContent&&one('#pages > [data-sample]').dataset.sample===key,key+' title')
   test(d.body.scrollWidth<=width+1&&$('pages').scrollWidth<=$('pages').clientWidth+1,key+' width')
   test(added().filter(a=>a.animationName==='sakura53Select').length===1,key+' only new row')
 }
 nav('swatch')
 const sel=sample(row('swatch'),'Select',315)
 for(const h of [26,30,36,48]){
   const selected=row('swatch')
   selected.style.cssText='height:'+h+'px;min-height:0;padding-block:0'
   test(Math.abs(parseFloat(after(selected).height)-Math.min(9,h*.2))<.06,'compact row '+h)
 }
 row('swatch').removeAttribute('style')
 sample($('title'),'Underline',235)
 test(!one('.answer').getAnimations({subtree:true}).length,'no chat entry animation')
 box.value='色卡草稿'
 const heightShim=d.createElement('div')
 heightShim.style.height='1250px';one('[data-sample=swatch]').append(heightShim)
 $('pages').scrollTop=180
 test($('pages').scrollTop===180,'scrolled')
 $('more').click()
 const enter=sample(menu,'Menu',185)
 test(fits(menu)&&after(menu).top==='0px','menu anchored below')
 test(menu.scrollHeight<=menu.clientHeight+1,'menu choices visible without scroll')
 test($('more').getAttribute('aria-expanded')==='true'&&!menu.hidden&&picker.hidden,'visible now')
 test(d.activeElement.dataset.jump==='swatch','focused checked item')
 keys(d.activeElement,'ArrowDown');test(d.activeElement.dataset.jump==='walk','menu arrow')
 keys(d.activeElement,'End');test(d.activeElement.dataset.jump==='settings'&&fits(d.activeElement),'menu end')
 keys(d.activeElement,'Home');test(d.activeElement.dataset.jump==='chat','menu home')
 keys(d.activeElement,'ArrowUp');test(d.activeElement.dataset.jump==='settings','menu wrap')
 test(anim(menu,'sakura53Menu')===enter&&anim(row('swatch'),'sakura53Select')===sel,'no retrigger')
 keys(d.activeElement,'Escape')
 test(menu.hidden&&d.activeElement===$('more')&&name(menu)==='none','esc and focus')
 keys($('more'),'ArrowDown')
 test(!!anim(menu,'sakura53Menu')&&anim(menu,'sakura53Menu')!==enter,'menu replay')
 menu.querySelector('[data-jump=walk]').click()
 test(menu.hidden&&box.value===''&&row('walk').getAttribute('aria-current')==='page','menu jump')
 $('plus').click()
 const up=sample(plus,'Menu',185)
 test(fits(plus)&&after(plus).bottom==='0px'&&after(plus).scale.includes('-1'),'menu anchored above')
 up.finish()
 test(after(plus).opacity==='0','no scroll overlay')
 plus.querySelector('[data-attach="1"]').click()
 test(plus.hidden&&!$('filePill').hidden&&$('filename').textContent==='窗边草图.png','attachment')
 box.value='散步草稿'
 nav('swatch')
 test(box.value==='色卡草稿'&&$('pages').scrollTop===180&&$('filePill').hidden,'draft and scroll')
 heightShim.remove()
 nav('walk');test(box.value==='散步草稿'&&!$('filePill').hidden,'attachment retained per chat')
 $('filePill').click()
 test($('filePill').hidden&&d.activeElement===box,'remove attachment')
 for(let j=0;j<24;j++){
   const key=['walk','chat','swatch'][j%3]
   go(key);void row(key).offsetHeight
   test(all('[data-sidebar-cycle-item]').filter(b=>name(b)==='sakura53Select').length===1,'rapid switch '+j)
   $('more').click();void menu.offsetHeight
   test(added().filter(a=>a.animationName==='sakura53Menu').length===1,'rapid open '+j)
   $('more').click();test(menu.hidden&&name(menu)==='none','rapid close '+j)
 }
 nav('chat')
 $('model').click()
 sample(picker,'Menu',185)
 test(fits(picker)&&after(picker).bottom==='0px','picker anchor')
 const levelCount=d.querySelectorAll('[data-level]').length
 test(levelCount===7&&one('[data-level="4"]').textContent==='Max','Max before Ultra')
 for(let i=0;i<levelCount;i++){
   const b=one('[data-level="'+i+'"]')
   b.click()
   test($('power').value===String(i)&&$('effort').textContent===b.textContent,'step '+i)
   test(fits(b),'step bounds '+i)
 }
 $('speed').click()
 test($('current').textContent.includes('Fast'),'speed on')
 const rail=one('#visual > .Track-preview'),sliderField=one('#visual .Field-preview')
 for(let i=0;i<levelCount;i++){
   one('[data-level="'+i+'"]').click()
   const normal=i<levelCount-2,ultra=i===levelCount-2
   const target=normal?rail:sliderField,petals=normal?'sakura53Breeze':ultra?'sakura52Stars':'sakura53Orbit'
   const first=anim(target,petals),streak=normal?'sakura52Rush':'sakura52Comet'
   test(first&&anim(target,streak),'Fast pair '+i)
   if(i<4)test(Math.abs(parseFloat(cs(rail,'::before').backgroundPositionY)-i*100/3)<.01,'Fast row '+i)
   if(i===4)test(first.effect.getTiming().duration===3450&&cs(rail,'::before').backgroundSize==='144px 100%','Max branch')
   $('speed').click()
   test(!anim(target,streak)&&anim(target,ultra?'sakura52Bloom':petals),'normal pair '+i)
   $('speed').click()
   test(anim(target,streak)&&anim(target,petals)&&(!normal||anim(target,petals)===first),'Fast returns '+i)
 }
 $('power').dispatchEvent(new win.PointerEvent('pointerdown',{bubbles:true}))
 test($('rail').dataset.dragging==='true','drag')
 win.dispatchEvent(new win.PointerEvent('pointercancel'))
 test($('rail').dataset.dragging==='false','cancel')
 $('label').click();sample(picker,'List',185)
 test(!added().some(a=>/Orbit|Stars|Comet|Breeze|Rush/.test(a.animationName)),'advanced stops slider')
 all('[data-model-selected]')[1].click()
 test(name(picker)==='sakura53Menu'&&$('name').textContent===$('which').textContent,'model and back')
 keys(picker,'Escape')
 test(picker.hidden&&d.activeElement===$('model'),'picker focus')
 nav('search')
 const surface=one('.unified-search-surface'),search=sample(surface,'Menu',185)
 const query=$('query'),results=()=>all('[data-hit]:not([hidden])')
 function type(s){query.value=s;query.dispatchEvent(new win.Event('input',{bubbles:true}))}
 type('春日')
 test(results().length===2&&anim(surface,'sakura53Menu')===search,'typing keeps menu stable')
 one('[data-filter=file]').click()
 test(results().length===1&&results()[0].dataset.hit==='file','file filter')
 type('没有这条示例')
 test(!$('noMatches').hidden&&results().length===0,'empty')
 type('');one('[data-filter=chat]').click();keys(query,'ArrowDown')
 test(results().length===3&&results()[1].dataset.selected==='true','selected result')
 keys(query,'Enter',{isComposing:true})
 test(query.isConnected,'composition guard')
 keys(query,'Enter')
 test(!query.isConnected&&row('swatch').getAttribute('aria-current')==='page','search jump')
 nav('library')
 const tile=one('[data-library-card]'),art=tile.querySelector('[data-library-card-artwork]')
 const paint=cs(art).backgroundImage,txt=tile.querySelector('[data-library-item-title]')
 const resting=cs(txt).color
 tile.focus()
 test(cs(txt).color!==resting&&cs(art).backgroundImage===paint,'library focus preserves artwork')
 tile.click()
 test(!$('filePill').hidden&&box.value==='色卡草稿','library to draft')
 nav('profile')
 const saved=one('[data-shelf=saved]')
 keys(one('[data-shelf=work]'),'ArrowRight')
 test(saved.getAttribute('aria-selected')==='true'&&$('colWork').hidden&&!$('colSaved').hidden,'profile tab')
 for(const k of ['clock','dots','new','settings'])nav(k)
 const strength=$('strength'),level=$('levelMenu')
 strength.click()
 sample(level,'Menu',185)
 test(fits(level)&&d.activeElement.dataset.optionId==='1','setting focus')
 for(const i of [3,2,0,1]){
   if(level.hidden)strength.click()
   const option=one('[data-option-id="'+i+'"]')
   test(fits(option),'intensity option bounds '+i)
   option.click()
   test(level.hidden&&d.activeElement===strength,'setting restore '+i)
   $('more').click()
   const peak=parseFloat(cs(root).getPropertyValue('--preview-peak'))
   test(peak===[0,.55,.76,.98][i],'intensity '+i)
   if(i===0)test(!added().length,'effect off')
   else{
     const m=anim(menu,'sakura53Menu')
     m.pause();m.currentTime=92.5
     test(Math.abs(+after(menu).opacity-peak)<.001,'opacity '+i)
   }
   keys(menu,'Escape')
 }
 $('demoLite').click();$('more').click()
 test($('lite').checked&&!added().length,'lite sync')
 keys(menu,'Escape');$('lite').click()
 test(!$('demoLite').checked,'restore sync')
 nav('swatch')
 for(const [k,color] of [['night','rgb(48, 36, 50)'],['cream','rgb(255, 252, 246)'],['pink','rgb(255, 250, 253)']]){
   look(k);$('more').click()
   test(cs(menu).backgroundColor===color&&name(menu)==='sakura53Menu','look '+k)
   keys(menu,'Tab')
   test(menu.hidden,'tab '+k)
 }
 $('more').click()
 for(const [k,v] of [['reducedMotion','true'],['documentHidden',''],['dotHighContrast','true']]){
   root.dataset[k]=v
   safe()
   delete root.dataset[k]
   test(name(menu)==='sakura53Menu','restore '+k)
 }
 keys(menu,'Escape')
 const themeRow=row('swatch')
 themeRow.dataset.theme='dark'
 test(name(themeRow)==='none','inverse sidebar')
 look('night')
 test(name(themeRow)==='sakura53Select','night sidebar')
 delete themeRow.dataset.theme
 look('pink')
 root.dir='rtl'
 test(after(themeRow).scale.includes('-1')&&parseFloat(after($('title')).transformOrigin)>0,'mirrored accents')
 root.dir='ltr'
 for(const [el,key,v] of [[themeRow,'aria-disabled','true'],[themeRow,'data-drop-target','true'],
    [themeRow,'data-destructive',''],[themeRow.parentElement,'inert',''],[themeRow.parentElement,'data-sidebar-thread-drag-overlay','true'],
    [themeRow.parentElement,'data-reduced-motion','true'],[themeRow.parentElement,'data-app-shell-active-page','false']]){
   el.setAttribute(key,v);test(name(themeRow)==='none','exclude '+key);el.removeAttribute(key)
 }
 $('plus').click();$('more').click()
 test(plus.hidden&&!menu.hidden&&picker.hidden,'exclusive popups')
 const item=menu.querySelector('button')
 item.setAttribute('data-highlighted','');item.setAttribute('aria-checked','true')
 const base=cs(item).backgroundImage
 test(base.includes('gradient'),'checked item')
 for(const [k,v] of [['data-disabled',''],['data-variant','destructive'],['aria-disabled','true'],['data-destructive',''],['data-variant','warning'],
   ['data-color','danger'],['data-color','warning'],['data-color','caution'],['data-color','success']]){
   item.setAttribute(k,v)
   test(cs(item).backgroundImage==='none','native item '+k+v)
   item.removeAttribute(k)
 }
 menu.dataset.exiting=''
 test(name(menu)==='none','exit untouched')
 delete menu.dataset.exiting
 const nested=d.createElement('div')
 nested.setAttribute('data-model-picker-view','simple')
 menu.append(nested)
 test(name(menu)==='none'&&name(nested)==='sakura53Menu','one nested edge')
 menu.dataset.side='top'
 test(after(nested).bottom==='0px','inherited anchor')
 nested.remove()
 keys(menu,'Escape')
 const testPage=d.createElement('div')
 testPage.setAttribute('data-settings-page','')
 testPage.innerHTML='<div data-settings-panel="general"><div data-settings-standard-rows><section class="rounded-xl border" data-settings-card data-settings-search-entry="choice" style="background-color:rgb(255,235,180);color:rgb(127,0,0)"><input type="text" style="border-color:rgb(200,0,0)"><button type="button">示例</button></section></div></div>'
 d.body.append(testPage)
 const pref=testPage.querySelector('section'),field=pref.querySelector('input'),control=pref.querySelector('button')
 const nativeCard=()=>cs(pref).backgroundColor==='rgb(255, 235, 180)'&&cs(pref).backgroundImage==='none'
 test(!nativeCard(),'normal setting is themed')
 for(const k of ['security','billing','account'])for(const marker of ['settingsPanel','settingsSection']){
   testPage.firstElementChild.dataset[marker]=k
   control.focus()
   test(nativeCard()&&cs(field).borderTopColor==='rgb(200, 0, 0)','preserve '+k+marker)
   delete testPage.firstElementChild.dataset[marker]
   testPage.firstElementChild.dataset.settingsPanel='general'
 }
 field.setAttribute('aria-invalid','true')
 test(nativeCard()&&cs(field).borderTopColor==='rgb(200, 0, 0)','invalid row')
 field.removeAttribute('aria-invalid')
 for(const k of ['danger','caution','warning']){
   control.dataset.color=k
   test(nativeCard(),'preserve warning '+k)
 }
 testPage.remove()
 return count
}

function run(check,src,mode,sizes){
 const results=[]
 function next(){
   if(!sizes.length){
     document.head.replaceChildren()
     document.body.textContent=JSON.stringify(results)
     return
   }
   const [w,h]=sizes.shift(),frame=document.createElement('iframe')
   frame.width=w;frame.height=h
   frame.onload=()=>{
     try{results.push({w,h,checks:check(frame.contentWindow,w,h,mode)})}
     catch(e){results.push({w,h,fail:e.message,at:e.stack?.split('\n')[1]?.split(':').slice(-2).join(':')})}
     frame.remove()
     next()
   }
   frame.srcdoc=src
   document.body.append(frame)
 }
 next()
}
const sizes=[[320,568],[320,700],[375,780],[520,740],[680,540],[761,715],[950,810],[1350,825]]
for(const [mode,flag] of [['motion',null],['reduced','--force-prefers-reduced-motion'],['contrast','--force-high-contrast']]){
 const cases=flag?[sizes[1],sizes.at(-1)]:sizes
 const source='('+run+')('+checkSample+','+JSON.stringify(html).replaceAll('<','\\u003c')+','+JSON.stringify(mode)+','+JSON.stringify(cases)+')'
 fs.writeFileSync(page,'<!doctype html><meta charset="utf-8"><body><script>'+source+'</script>')
 const out=execFileSync(engine,['--headless=new','--no-first-run','--window-size=1470,940','--disable-background-networking',
  '--host-resolver-rules=MAP * ~NOTFOUND','--user-data-dir='+path.join(dir,'edge'),...(flag?[flag]:[]),
  '--virtual-time-budget=2500','--dump-dom',pathToFileURL(page).href],{encoding:'utf8',windowsHide:true,timeout:45000,maxBuffer:8e6,stdio:['ignore','pipe','ignore']})
 const raw=out.match(/<body>(\[[^<]*\])<\/body>/)?.[1]
 if(!raw)throw Error('No offline sample results')
 const results=JSON.parse(raw)
 assert.equal(results.length,cases.length)
 console.log(mode)
 console.table(results)
 if(results.some(row=>row.fail||!row.checks))process.exitCode=1
}
