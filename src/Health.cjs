'use strict'
// Read packaged interface markers and a bounded, redacted launch outcome.
// Never inspect messages, account settings, a browser profile or a live page.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {execFileSync}=require('node:child_process')
const family='OpenAI.Codex_2p2nqsd0c76g0'
function aliasPath(){
 return path.join(process.env.LOCALAPPDATA,'Microsoft','WindowsApps',family,'chatgpt-desktop.exe')
}
function desktop(){
 const shell=path.join(process.env.SystemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe')
 const query=[
  "$ErrorActionPreference='Stop'",
  "$package=Get-AppxPackage -Name OpenAI.Codex | Where-Object PackageFamilyName -eq '"+family+"' | Select-Object -First 1",
  "if($package){$package.InstallLocation}"
 ].join(';')
 const root=execFileSync(shell,['-NoProfile','-NonInteractive','-Command',query],{
  windowsHide:true,encoding:'utf8',timeout:12000,stdio:['ignore','pipe','ignore'],maxBuffer:8192
 }).trim()
 if(!root)return {state:'absent'}
 const match=/^[a-z]:\\Program Files\\WindowsApps\\OpenAI\.Codex_(\d+\.\d+\.\d+\.\d+)_x64__2p2nqsd0c76g0$/i.exec(root)
 if(!match)return {state:'unsupported'}
 const app=path.join(root,'app')
 let alias='missing'
 try{alias=fs.lstatSync(aliasPath()).isSymbolicLink()?'ready':'present'}catch(e){if(e.code!=='ENOENT')alias='unknown'}
 return {state:fs.existsSync(path.join(app,'ChatGPT.exe'))?'ok':'missing',version:match[1],app,alias}
}
function readOutcome(lines){
 let code='none',version='',retries=0,at='',reason=''
 for(const line of lines.split(/\r?\n/)){
  const m=/^(\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z) (.*)$/.exec(line)
  if(!m)continue
  const s=m[2]
  if(s==='start'){code='starting';reason='';version='';retries=0}
  else if(/^full (true|false) \d+\.\d+\.\d+\.\d+$/.test(s))version=s.split(' ')[2]
  else if(s.startsWith('window-timeout '))retries++
  else if(/^applied\b|^refreshed\b|^reloaded\b/.test(s)){code='ok';reason=''}
  else if(/^panel exit\b/.test(s))code='stopped'
  else if(/^(?:error|refresh error|schedule error|boot error|disconnected)\b/.test(s)){
   code='failed'
   reason=/closed|disconnected/.test(s)?'closed':/unsupported/.test(s)?'unsupported':
    /no-main|no local main/.test(s)?'no-main':/Target\.getTargets|window-timeout/.test(s)?'window':
    /CSS\.|mismatch/.test(s)?'styles':/integrity|design/.test(s)?'files':'startup'
  }else continue
  at=m[1]
 }
 return {code,version,at,retries,reason}
}
function outcome(){
 try{
  const file=path.join(os.tmpdir(),'Sakura53-launch.log'),stat=fs.lstatSync(file)
  if(stat.isFile()&&stat.size>0&&stat.size<1024*1024)return readOutcome(fs.readFileSync(file,'utf8'))
 }catch{}
 return readOutcome('')
}
function probe(){
 const result={engine:process.versions.node,desktop:'unknown',version:'',alias:'unknown',
  markers:'unknown',missing:[],slider:false,theme:'error',last:outcome()}
 try{
  const d=desktop()
  result.desktop=d.state;result.version=d.version||'';result.alias=d.alias||'unknown'
  if(d.state==='ok'){
   const i=require('./Check.cjs').inspect(path.join(d.app,'resources','webview.asar'),true)
   result.markers=i.full?'full':'basic'
   result.missing=i.missing;result.slider=i.slider
  }
 }catch{}
 try{
  const {design}=require('./Design.cjs')
  const d=design({})
  if(d.style.includes('data-model-picker-power-slider')&&d.data&&design({lite:true}).style&&!design({pause:true}).style)result.theme='ok'
 }catch{}
 return result
}
if(require.main===module)process.stdout.write(JSON.stringify(probe())+'\n')
module.exports={probe,aliasPath,readOutcome}
