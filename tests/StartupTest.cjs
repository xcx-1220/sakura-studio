'use strict'
const assert=require('node:assert/strict')
const {PassThrough}=require('node:stream')
const {connect}=require('../src/Session.cjs')
const {readOutcome}=require('../src/Health.cjs')
async function run(){
 const input=new PassThrough(),output=new PassThrough(),events=[]
 const c=connect({stdio:[,,,input,output]},{data:'x',style:'y'},{startupTimeout:2300,listTimeout:25,onEvent:k=>events.push(k)})
 let n=0
 input.on('data',s=>{
  const {method,id}=JSON.parse(s.toString().slice(0,-1))
  const send=result=>output.write(JSON.stringify({id,result})+'\0')
  switch(method){
   case 'Target.getTargets':
    if(++n===5){setTimeout(()=>send({targetInfos:[]}),230);return}
    return send({targetInfos:n<5?[]:[{url:'app://-/index.html',type:'page',targetId:'test'}]})
   case 'Target.attachToTarget':return send({sessionId:'test'})
   case 'Page.getFrameTree':return send({frameTree:{frame:{id:'1',url:'app://-/index.html'}}})
   case 'CSS.createStyleSheet':return send({styleSheetId:String(id)})
   default:send({})
  }
 })
 await c.open()
 assert.equal(n,6)
 assert.deepEqual(events,['window-timeout','recovered'])
 await c.detach()
 for(const mode of ['closed','unsupported','timeout','no-main']){
  const a=new PassThrough(),b=new PassThrough()
  a.on('data',s=>{
   const {method,id}=JSON.parse(s.toString().slice(0,-1))
   if(method==='Target.getTargets'){
    if(mode==='closed')return b.end()
    if(mode==='unsupported')return b.write(JSON.stringify({id,error:{code:-32601,message:'private'}})+'\0')
    if(mode==='timeout')return
   }
   b.write(JSON.stringify({id,result:{targetInfos:[]}})+'\0')
  })
  const start=Date.now()
  await assert.rejects(connect({stdio:[,,,a,b]},{},{startupTimeout:180,listTimeout:30}).open(),e=>e.code===mode&&!e.message.includes('private'))
  assert.ok(Date.now()-start<1100)
 }
 const date='2026-12-29T00:00:00.000Z '
 const report=readOutcome([date+'start',date+'full true 26.1218.14179.0',date+'window-timeout 1',date+'error Target.getTargets private'].join('\n'))
 assert.equal(report.reason,'window');assert.ok(!JSON.stringify(report).includes('private'))
 assert.equal(readOutcome(date+'window-timeout 1\n'+date+'applied').code,'ok')
 assert.equal(readOutcome(date+'start\n'+date+'applied\n'+date+'panel exit 0').code,'stopped')
 console.log('Delayed fifth reply, stale messages, closed pipe, deadline, unsupported protocol and safe reporting OK')
}
run().catch(e=>{console.error(e);process.exitCode=1})
