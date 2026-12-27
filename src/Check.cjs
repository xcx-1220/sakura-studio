// Read only packaged appearance markers. Never execute the bundle.
const fs=require('fs')
const limit=26214400
module.exports=function compatible(file){
 const fd=fs.openSync(file,'r')
 try{
  function read(at,n){
   if(!Number.isSafeInteger(at)||at<0||n<1||n>limit)throw Error('bundle')
   const b=Buffer.alloc(n)
   if(fs.readSync(fd,b,0,n,at)!==n)throw Error('truncated')
   return b
  }
  const head=read(0,16),base=8+head.readUInt32LE(4)
  const list=[]
  function walk(d){for(const [name,f] of Object.entries(d.files)){
   if(f.files)walk(f)
   else if(!f.unpacked&&f.size>0&&f.size<=limit&&/\.(css|js)$/.test(name))list.push({name,f})
  }}
  walk(JSON.parse(read(16,head.readUInt32LE(12))))
  // Look for stable shell, conversation and input markers, not a particular
  // optional slider implementation. A new picker cannot turn off the whole
  // desktop. The stylesheet gates its own components on the rendered markup.
  list.sort((a,b)=>b.f.size-a.f.size)
  let groups=[
   ['data-app-shell-main-pane','data-app-shell-main-surface'],
   ['data-app-shell-leading-sidebar','data-sidebar-navigation-root','data-app-shell-workspace'],
   ['data-user-message-bubble','data-chatgpt-conversation-turn'],
   ['data-turn-response','data-chatgpt-assistant-response','data-local-conversation-final-assistant'],
   ['data-composer-appearance','data-composer-surface-variant','ComposerSurface-'],
   ['data-composer-model-picker','data-model-picker-power-slider','data-selected-reasoning-effort']
  ]
  for(const {f} of list){
   const buf=read(base+Number(f.offset),f.size)
   groups=groups.filter(keys=>!keys.some(k=>buf.includes(k)))
   if(!groups.length)return true
  }
  return false
 }finally{fs.closeSync(fd)}
}
