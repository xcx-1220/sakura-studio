// The only live actions are setting, checking and removing the bundled stylesheet.
// Inherit an anonymous transport from a new desktop process. No socket listener.
'use strict'
const {spawn,execFileSync}=require('node:child_process')
const path=require('node:path'),fs=require('node:fs'),os=require('node:os')
const {connect,delay}=require('./Session.cjs')
const portable=process.argv[2]==='--portable'
const studio=portable?path.join(__dirname,'..','SakuraStudio.exe'):path.join(__dirname,'Sakura53.exe')
const options={cwd:__dirname,windowsHide:true,stdio:'ignore'}
const journal=path.join(os.tmpdir(),'Sakura53-launch.log')
function note(text){try{fs.appendFileSync(journal,new Date().toISOString()+' '+text+'\n')}catch{}}
function diagnostic(e){
 if(e&&/^(Target|DOM|CSS|Page)\.[A-Za-z]+$/.test(e.method)&&/^(timeout|unsupported|closed|rejected|no-main)$/.test(e.code))
  return e.method+' '+e.code
 if(/integrity|controls|digest|size|type/.test(String(e?.message)))return 'design integrity'
 return e?.message==='mismatch'?'CSS.mismatch':'startup'
}
function standalone(){
 const p=spawn(studio,['--notice'],{...options,windowsHide:false,detached:true});p.unref()
}
async function run(){
 try{fs.writeFileSync(journal,'')}catch{}
 note('start')
 const {design}=require('./Design.cjs')
 const shell=path.join(process.env.SystemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe')
 const query="if(Get-Process -Name ChatGPT -ErrorAction SilentlyContinue){'running'}else{$a=Get-Item -LiteralPath (Join-Path $env:LOCALAPPDATA 'Microsoft/WindowsApps/OpenAI.Codex_2p2nqsd0c76g0/chatgpt-desktop.exe') -Force -ErrorAction SilentlyContinue;if($a -and !($a.Attributes -band [IO.FileAttributes]::ReparsePoint)){throw 'Invalid alias'};(Get-AppxPackage -Name OpenAI.Codex|Where-Object PackageFamilyName -eq 'OpenAI.Codex_2p2nqsd0c76g0'|Select-Object -First 1).InstallLocation}"
 const root=execFileSync(shell,['-NoProfile','-NonInteractive','-Command',query],{windowsHide:true,encoding:'utf8',timeout:10000}).trim()
 if(root==='running'){standalone();return}
 if(!/^[a-z]:\\Program Files\\WindowsApps\\OpenAI\.Codex_[\d.]+_x64__2p2nqsd0c76g0$/i.test(root))throw Error('unsupported package')
 const exe=path.join(root,'app','ChatGPT.exe')
 if(!fs.existsSync(exe))throw Error('missing desktop')
 const ver=path.basename(root).split('_')[1]
 let full=false
 try{
  const bundle=path.join(root,'app','resources','webview.asar')
  full=require('./Check.cjs')(bundle) }catch{}
 const home=path.join(process.env.LOCALAPPDATA,'SakuraStudio5')
 const prefs=path.join(home,fs.existsSync(path.join(home,'settings53.json'))?'settings53.json':fs.existsSync(path.join(home,'settings52.json'))?'settings52.json':fs.existsSync(path.join(home,'settings51.json'))?'settings51.json':'settings.json')
 let saved={}
 try{saved=JSON.parse(fs.readFileSync(prefs,'utf8').replace(/^\uFEFF/,''))}catch{}
 let css
 try{css=design({...saved,pause:false},full)}catch{css=design({},full)}
 note('full '+full+' '+ver)
 // The package-specific Windows execution alias preserves the registered
 // identity required by Skydive. Never search PATH or retry a started client.
 const child=await startDesktop(exe)
 note('child '+child.pid)
 child.once('error',()=>{standalone();process.exit(1)})
 const conn=connect(child,css,{onEvent:(kind,count)=>note(kind+(count?' '+count:''))})
 let revision=0,invalid=false,panel,watchdog,closed=false,reload,queue=Promise.resolve()
 child.once('exit',()=>{
  if(panel?.stdin.writable)panel.stdin.end('exit\n')

  process.exit()
 })
 function send(value){if(panel?.stdin.writable)panel.stdin.write(value+'\n')}
function schedule(fn){
 queue=queue.then(fn).catch(async(error)=>{note('schedule error '+diagnostic(error));try{await conn.remove()}catch{}send('failed');invalid=true})
 return queue
}
function refreshStyle(check,retry,changedSessions=null){
 schedule(async()=>{
  if(closed||invalid)return
  try{await conn.refresh(check,changedSessions);send('applied');note('refreshed '+JSON.stringify(await conn.status()))}
  catch(error){
   note('refresh error '+diagnostic(error))
   if(retry>0)setTimeout(()=>refreshStyle(check,retry-1),250)
   else send('disconnected')
  }
 })
}
 function stop(){
  if(closed)return
  closed=true;clearTimeout(reload);clearTimeout(watchdog)
  conn.watch(null)
  schedule(async()=>{try{await conn.remove()}finally{await conn.detach()}})
  // A disconnect can terminate some Electron versions. Keep the idle private
  // pipe until the associated desktop process itself exits.
 }
 try{
  // Give the new window its registered Windows taskbar identity once.
  // This optional helper never blocks the theme connection.
  try{
   const icon=spawn(path.join(__dirname,'ShellIcon.exe'),[String(child.pid)],options)
   icon.on('error',()=>{})
   icon.unref()
  }catch{}
  await conn.open()
  note('opened')
  try{await conn.apply()}
  catch(error){
   note('apply retry '+diagnostic(error))
   await delay(250)
   await conn.refresh(true)
  }
  note('applied')
  panel=spawn(studio,['--native-css',String(child.pid)],{...options,windowsHide:false,stdio:['pipe','pipe','ignore']})
  note('panel '+(panel.pid||'?'))
  require('node:readline').createInterface({input:panel.stdout}).on('line',line=>{
   if(closed||line.length>4096)return
   if(line===':refresh'){
    schedule(async()=>{
     if(closed)return
     try{await conn.refresh(true);invalid=false;note('reloaded');send('reloaded')}
     catch(error){note('refresh error '+diagnostic(error));send('disconnected')}
    })
    return
   }
   const ticket=++revision
   schedule(async()=>{
    if(closed||ticket!==revision)return
    let next
    try{next=design(JSON.parse(line),full)}catch{send('invalid');return}
    if(invalid){await conn.apply();invalid=false}
    await conn.change(next);send('applied')
   })
  })
  panel.stdin.on('error',()=>{})
  send((full?'full ':'basic ')+ver)
  panel.once('exit',(code,signal)=>{note('panel exit '+code+' '+signal);stop()})
  panel.once('error',(error)=>{note('panel error '+String(error&&error.message||error));stop()})
  let changedSessions=new Set()
  conn.watch((changed,sessionId)=>{
   if(closed)return
   if(changed)changedSessions.add(sessionId)
   clearTimeout(reload)
   reload=setTimeout(()=>{
    // New windows get both sheets. A reload in one window must not read
    // the wallpaper back from every other open conversation.
    const batch=changedSessions
    changedSessions=new Set()
    refreshStyle(true,2,batch)
   },60)
  })
  // A bounded recheck covers startup navigation between attachment and watch.
  watchdog=setTimeout(()=>{if(!closed)refreshStyle(false,2)},3500)
 }catch(error){
  note('error '+diagnostic(error))
  stop()
  standalone()
 }
}
function startDesktop(exe,extra=[],env=process.env){
 const alias=path.join(process.env.LOCALAPPDATA,'Microsoft','WindowsApps','OpenAI.Codex_2p2nqsd0c76g0','chatgpt-desktop.exe')
 const launch=file=>new Promise((resolve,reject)=>{
  const p=spawn(file,['--remote-debugging-pipe',...extra],{
   cwd:path.dirname(exe),env,windowsHide:false,stdio:['ignore','ignore','ignore','pipe','pipe']
  })
  p.once('error',reject)
  p.once('spawn',()=>resolve(p))
 })
 // Older packages without an alias can still use the original appearance.
 try{fs.lstatSync(alias)}catch(e){if(e.code==='ENOENT')return launch(exe);throw e}
 return launch(alias).catch(e=>{
  if(e.code==='ENOENT')return launch(exe)
  throw e
 })
}
function checkPackage(){
 const assert=require('node:assert/strict')
 assert.ok(portable && process.platform==='win32' && process.arch==='x64')
 assert.equal(fs.realpathSync(process.execPath),fs.realpathSync(path.join(__dirname,'runtime','node.exe')))
 for(const file of [studio,path.join(__dirname,'ShellIcon.exe'),path.join(__dirname,'runtime','LICENSE')]){
  assert.ok(fs.statSync(file).size>0)
 }
 assert.equal(typeof require('./Check.cjs'),'function')
 assert.equal(typeof require('./Health.cjs').probe,'function')
 const {design}=require('./Design.cjs')
 assert.ok(design().data.includes('linear-gradient('))
 assert.ok(design({night:true}).style.includes('data-model-picker-power-slider'))
 assert.ok(!design({lite:true}).style.includes('@keyframes'))
 assert.deepEqual(design({pause:true}),{data:'',style:''})
}
if(require.main===module){
 if(process.argv.includes('--check-package'))checkPackage()
 else run().catch(e=>{note('boot error '+diagnostic(e));standalone()})
}
module.exports={startDesktop}
