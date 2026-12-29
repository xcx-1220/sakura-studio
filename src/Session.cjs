// Restricted to a private inherited pipe and local desktop pages.
// No script evaluation, input, network monitoring, DOM inspection or arbitrary CSS.
const delay=ms=>new Promise(r=>setTimeout(r,ms))
// The transparent companion, search and dictation windows can all use index.html.
// Classify the route only. Never retain or log parameters, titles or paths.
function localPage(url){
 if(typeof url!=='string'||!/^app:\/\/-\/index\.html(?:[?#]|$)/.test(url))return false
 try{
  const u=new URL(url)
  const routes=[...u.searchParams.getAll('initialRoute'),decodeURIComponent(u.hash.slice(1))]
  return !routes.some(s=>/^\/?(?:avatar-overlay|spotlight|global-dictation)(?:[/?#]|$)/i.test(s))
 }catch{return false}
}
function pageTarget(t){return ['page','webview','other'].includes(t.type)&&localPage(t.url)}
function connect(child,css,options={}){
 const {startupTimeout=24000,listTimeout=1500,onEvent=()=>{}}=options
 let b=[],id=0,pending=new Map(),pages=new Map(),sessions=new Set(),listener
 const input=child.stdio[3],output=child.stdio[4]
 let ended=false,deadline=Infinity
 function fault(method,code){
  return Object.assign(Error(method+' '+code),{code,method})
 }
 function disconnected(){
  if(ended)return
  ended=true
  for(const done of pending.values())done(null)
  if(listener)onEvent('disconnected')
 }
 input.on('error',disconnected);output.on('error',disconnected)
 output.once('end',disconnected);output.once('close',disconnected)
 output.setEncoding('utf8').on('data',s=>{

  let i
  while((i=s.indexOf('\0'))>=0){
   let m;try{m=JSON.parse(b.join('')+s.slice(0,i))}catch{}b=[];s=s.slice(i+1)
   if(m&&pending.has(m.id))pending.get(m.id)(m)
   else if(listener&&m?.method==='DOM.documentUpdated'&&sessions.has(m.sessionId))listener(true,m.sessionId)
   else if(m?.method==='Target.targetCreated'||m?.method==='Target.targetInfoChanged'){
    const t=m.params?.targetInfo
    if(!t)continue
    const p=pages.get(t.targetId),main=pageTarget(t)
    if(p&&!main)p.excluded=true
    if(main!==!!p||p?.excluded)listener?.(false)
   }else if(m?.method==='Target.targetDestroyed'||m?.method==='Target.detachedFromTarget'){
    const p=pages.get(m.params?.targetId)||[...pages.values()].find(v=>v.sessionId===m.params?.sessionId)
    if(p&&(!m.params.sessionId||m.params.sessionId===p.sessionId)){
     pages.delete(p.targetId);sessions.delete(p.sessionId)
     if(m.method==='Target.detachedFromTarget')listener?.(false)
    }
   }
  }
  if(s)b.push(s)
 })
 function call(method,params={},sid,timeout=9000){
  return new Promise((resolve,reject)=>{
   if(ended||input.destroyed||input.writableEnded){reject(fault(method,'closed'));return}
   const remaining=deadline-performance.now()
   if(remaining<=0){reject(fault(method,'timeout'));return}
   let n=++id
   const timer=setTimeout(()=>{pending.delete(n);reject(fault(method,'timeout'))},Math.min(timeout,remaining))
   pending.set(n,m=>{
    clearTimeout(timer);pending.delete(n)
    if(!m)reject(fault(method,'closed'))
    else if(m.error)reject(fault(method,[-32601,-32602].includes(m.error.code)?'unsupported':'rejected'))
    else resolve(m.result)
   })
   try{input.write(JSON.stringify({id:n,method,params,sessionId:sid||undefined})+'\0')}
   catch{disconnected()}
  })
 }
 async function fresh(p){
  const frame=(await call('Page.getFrameTree',{},p.sessionId)).frameTree.frame
  if(frame.parentId||!localPage(frame.url))throw Error('wrong frame')
  p.frameId=frame.id
  p.applied=false
  p.images=(await call('CSS.createStyleSheet',{frameId:p.frameId,force:true},p.sessionId)).styleSheetId
  p.sheet=(await call('CSS.createStyleSheet',{frameId:p.frameId,force:true},p.sessionId)).styleSheetId
  if(p.images===p.sheet)throw Error('shared sheet')
 }
 async function attach(target){
  const sessionId=(await call('Target.attachToTarget',{targetId:target.targetId,flatten:true},undefined)).sessionId
  const p={targetId:target.targetId,sessionId,frameId:null,sheet:null,images:null}
  try{
   await call('DOM.enable',{},sessionId)
   await call('CSS.enable',{},sessionId)
   await fresh(p)
  }catch(error){try{await call('Target.detachFromTarget',{sessionId},undefined)}catch{}throw error}
  pages.set(target.targetId,p);sessions.add(sessionId)
 }
 async function sync(){
  const targets=(await call('Target.getTargets',{},undefined,1500)).targetInfos
  const live=new Map(targets.map(t=>[t.targetId,t]))
  for(const [id,p] of pages){
   const t=live.get(id)
   if(t&&pageTarget(t)&&!p.excluded)continue
   pages.delete(id);sessions.delete(p.sessionId)
   if(t){
    await clear(p)
    try{await call('Target.detachFromTarget',{sessionId:p.sessionId})}catch{}
   }
  }
  let failure
  for(const t of targets){
   if(!pageTarget(t)||pages.has(t.targetId))continue
   try{await attach(t)}catch(error){failure=error}
  }
  if(failure&&!pages.size)throw failure
 }
 async function open(){
  const started=performance.now()
  deadline=started+startupTimeout
  let lastError,failures=0,retries=0
  try{
   try{await call('Target.setDiscoverTargets',{discover:true},undefined,listTimeout)}
   catch(e){if(e.code==='closed')throw e}
   while(performance.now()<deadline){
    // Empty responses mean the window is still starting. They must not
    // consume the retry budget for a later, genuinely slow response.
    try{
     const list=await call('Target.getTargets',{},undefined,Math.min(4000,listTimeout*(1+failures)))
     if(!Array.isArray(list?.targetInfos))throw fault('Target.getTargets','unsupported')
     failures=0
     for(const t of list.targetInfos.filter(pageTarget)){
      if(pages.has(t.targetId))continue
      try{await attach(t)}catch(error){
       if(error.code==='closed'||error.code==='unsupported')throw error
       lastError=error
      }
     }
     if(pages.size){
      if(retries)onEvent('recovered',retries)
      return
     }
    }catch(e){
     if(e.code==='closed'||e.code==='unsupported')throw e
     failures++;retries++;lastError=e
     onEvent(e.code==='timeout'?'window-timeout':'window-retry',retries)
    }
    const pause=failures?Math.min(900,100*failures):performance.now()-started<3200?80:220
    await delay(Math.min(pause,Math.max(0,deadline-performance.now())))
   }
   throw lastError||fault('Target.getTargets','no-main')
  }finally{deadline=Infinity}
 }
 async function set(p,styleSheetId,text){
  if(text&&p.excluded)return
  await call('CSS.setStyleSheetText',{styleSheetId,text},p.sessionId)
  if((await call('CSS.getStyleSheetText',{styleSheetId},p.sessionId)).text!==text)throw Error('mismatch')
 }
 async function applyOne(p){
  await Promise.all([set(p,p.sheet,css.style),set(p,p.images,css.data)])
  p.applied=true
 }
 async function apply(){await Promise.all([...pages.values()].map(applyOne))}
 async function clear(p){
  p.applied=false
  try{await set(p,p.images,'')}catch{}
  try{await set(p,p.sheet,'')}catch{}
 }
 async function remove(){await Promise.all([...pages.values()].map(clear))}
 async function writeChanges(next){
  for(const p of pages.values()){
   if(p.excluded)continue
   if(!next.data&&css.data)await set(p,p.images,'')
   if(next.style!==css.style)await set(p,p.sheet,next.style)
   if(next.data&&next.data!==css.data)await set(p,p.images,next.data)
  }
 }
 async function change(next){
  try{await writeChanges(next)}
  catch{
   // A second main window can close or reload between a write and its
   // readback. Reconcile the live pages once before reporting a failure.
   // An empty set is valid while only the companion is on the desktop.
   try{await refresh(true)}catch(error){if(pages.size)throw error}
   await writeChanges(next)
  }
  css=next
 }
 // Watcher batches identify the documents that actually reloaded. Manual
 // refresh, recovery and the startup watchdog still verify all live windows.
 async function refresh(checkImage=true,changedSessions=null){
  try{await sync()}catch(error){if(!pages.size)throw error}
  if(!pages.size)throw Error('no local main page')
  let ok=0,lastError
  for(const p of pages.values()){
   try{
    const f=(await call('Page.getFrameTree',{},p.sessionId)).frameTree.frame
    if(f.parentId||!localPage(f.url)||p.excluded)throw Error('wrong frame')
    if(f.id===p.frameId){
     try{
      if(!p.applied){await applyOne(p);ok++;continue}
      if(changedSessions&&!changedSessions.has(p.sessionId)){ok++;continue}
      const current=(await call('CSS.getStyleSheetText',{styleSheetId:p.sheet},p.sessionId)).text
      if(current!==css.style)await set(p,p.sheet,css.style)
      if(checkImage&&(await call('CSS.getStyleSheetText',{styleSheetId:p.images},p.sessionId)).text!==css.data)await set(p,p.images,css.data)
      ok++;continue
     }catch{}
    }
    await fresh(p);await applyOne(p);ok++
   }catch(error){lastError=error}
  }
  if(!ok&&lastError)throw lastError
 }
 async function status(){
  try{
   const ts=(await call('Target.getTargets',{},undefined,1500)).targetInfos
   return {attached:pages.size,seen:ts.filter(t=>['page','webview','iframe','other'].includes(t.type))
    .map(t=>t.type+':'+(pageTarget(t)?'local':'other')+(pages.has(t.targetId)?'*':''))}
  }catch(error){return String(error&&error.message||error)}
 }
 return {open,apply,change,refresh,remove,status,watch:fn=>{listener=fn},
  detach:async()=>{
   listener=null
   for(const p of pages.values())try{await call('Target.detachFromTarget',{sessionId:p.sessionId},undefined)}catch{}
   pages.clear();sessions.clear()
  }}
}
module.exports={connect,delay}
