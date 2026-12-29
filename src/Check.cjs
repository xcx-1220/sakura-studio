// Read only packaged appearance markers. Never execute the bundle.
const fs=require('fs')
const limit=26214400
const groups={
 main:['data-app-shell-main-pane','data-app-shell-main-surface'],
 sidebar:['data-app-shell-leading-sidebar','data-sidebar-navigation-root','data-app-shell-workspace'],
 question:['data-user-message-bubble','data-chatgpt-conversation-turn'],
 answer:['data-turn-response','data-chatgpt-assistant-response','data-local-conversation-final-assistant'],
 compose:['data-composer-appearance','data-composer-surface-variant','ComposerSurface-'],
 model:['data-composer-model-picker','data-model-picker-power-slider','data-selected-reasoning-effort']
}
function inspect(file,detail=false){
 const fd=fs.openSync(file,'r')
 try{
  function read(at,n){
   if(!Number.isSafeInteger(at)||at<0||n<1||n>limit)throw Error('bundle')
   const b=Buffer.alloc(n)
   if(fs.readSync(fd,b,0,n,at)!==n)throw Error('truncated')
   return b
  }
  const head=read(0,16),base=8+head.readUInt32LE(4)
  const list=[],length=fs.fstatSync(fd).size
  function walk(d){for(const [name,f] of Object.entries(d.files)){
   if(f.files)walk(f)
   else if(!f.unpacked&&f.size>0&&/\.(css|m?js)$/.test(name))list.push({name,f})
  }}
  walk(JSON.parse(read(16,head.readUInt32LE(12))))
  // Look for stable shell, conversation and input markers, not a particular
  // optional slider implementation. A new picker cannot turn off the whole
  // desktop. The stylesheet gates its own components on the rendered markup.
  list.sort((a,b)=>b.f.size-a.f.size)
  let missing=Object.keys(groups),slider=false
  // Future clients may combine resources in a file larger than the old
  // per-file limit. Keep bounded reads with an overlap for split markers.
  scan: for(const {f} of list){
   const begin=base+Number(f.offset)
   if(!Number.isSafeInteger(begin)||begin<base||!Number.isSafeInteger(f.size)||begin+f.size>length)throw Error('truncated')
   for(let pos=0;pos<f.size;){
    const n=Math.min(4*1024*1024,f.size-pos),buf=read(begin+pos,n)
    missing=missing.filter(name=>!groups[name].some(k=>buf.includes(k)))
    if(detail&&!slider)slider=buf.includes('data-model-picker-power-slider')
    if(!missing.length&&(!detail||slider))break scan
    if(pos+n>=f.size)break
    pos+=n-96
   }
  }
  return {full:!missing.length,missing,slider:detail?slider:null}
 }finally{fs.closeSync(fd)}
}
module.exports=file=>inspect(file).full
module.exports.inspect=inspect
