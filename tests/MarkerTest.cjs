'use strict'
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict')
const compatible=require('../src/Check.cjs')
const folder=fs.mkdtempSync(path.join(os.tmpdir(),'studio-markers-'))
const file=path.join(folder,'sample.asar')
const groups='data-app-shell-main-pane data-user-message-bubble data-turn-response ComposerSurface- data-composer-model-picker '
function sample(size,body,rest=''){
 const list=Buffer.from(JSON.stringify({files:{'mock.mjs':{offset:'0',size}}}))
 const header=Buffer.alloc(16);header.writeUInt32LE(list.length+8,4);header.writeUInt32LE(list.length,12)
 const f=fs.openSync(file,'w')
 try{
  fs.writeSync(f,header);fs.writeSync(f,list);fs.writeSync(f,body)
  fs.ftruncateSync(f,16+list.length+size)
  if(rest)fs.writeSync(f,Buffer.from(rest),0,Buffer.byteLength(rest),16+list.length+4*1024*1024-10)
 }finally{fs.closeSync(f)}
}
try{
 sample(1024,groups)
 assert.deepEqual(compatible.inspect(file,true).missing,['sidebar'])
 sample(1024,groups+'data-app-shell-workspace')
 assert.equal(compatible(file),true)
 assert.equal(compatible.inspect(file,true).slider,false)
 sample(27*1024*1024,groups+'data-model-picker-power-slider','data-app-shell-leading-sidebar')
 assert.deepEqual(compatible.inspect(file,true),{full:true,missing:[],slider:true})
 fs.truncateSync(file,32);assert.throws(()=>compatible(file))
 console.log('Marker alternatives, large files, split markers and malformed resources OK')
}finally{fs.unlinkSync(file);fs.rmdirSync(folder)}
