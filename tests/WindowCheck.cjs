// Private-pipe simulation. It never starts or attaches to a desktop client.
'use strict'
const assert=require('node:assert/strict')
const {PassThrough}=require('node:stream')
const {connect}=require('../src/Session.cjs')
const base='app://-/index.html'
const page=(targetId,url=base,type='page')=>({targetId,url,type})
const main=page('main'),second=page('second',base+'?initialRoute=%2Fthread%2Fexample')
const extras=[
 page('pet',base+'?initialRoute=%2Favatar-overlay'),
 page('pet2',base+'?source=window&initialRoute=/avatar-overlay%3Fpanel%3D1'),
 page('hash',base+'#/avatar-overlay'),page('nested',base+'?initialRoute=%2Favatar-overlay%2Fcompact'),
 page('spot',base+'?initialRoute=/spotlight'),page('mic',base+'?initialRoute=/global-dictation/demo'),
 page('frame','app://-/assets/orbit-character-xyz/123/frame.html','iframe'),
 page('other','app://-/nux-avatar.html'),page('remote','https://example.invalid/index.html'),
 page('worker',base,'worker'),page('sibling','app://-/index.html.bak'),
 page('child',base,'iframe')
]
async function run(){
 const input=new PassThrough(),output=new PassThrough(),targets=[...extras,main],sheets=new Map(),writes=[],attached=[]
 let next=0,wakes=0,oldImageReads=0,closeDuringChange=false
 const reads=[],dirty=new Set()
 const notify=m=>output.write(JSON.stringify(m)+'\0')
 const info=t=>notify({method:'Target.targetInfoChanged',params:{targetInfo:t}})
 input.setEncoding('utf8').on('data',chunk=>{
   for(const s of chunk.split('\0').filter(Boolean)){
    const {id,method,params,sessionId}=JSON.parse(s),target=targets.find(t=>'s-'+t.targetId===sessionId)
    let result={}
    switch(method){
     case 'Target.setDiscoverTargets':case 'DOM.enable':case 'CSS.enable':case 'Target.detachFromTarget':break
     case 'Target.getTargets':result={targetInfos:targets};break
     case 'Target.attachToTarget':attached.push(params.targetId);result={sessionId:'s-'+params.targetId};break
     case 'Page.getFrameTree':result={frameTree:{frame:{id:'f-'+sessionId,url:target.url}}};break
     case 'CSS.createStyleSheet':result={styleSheetId:++next};sheets.set(next,'');break
     case 'CSS.setStyleSheetText':
      if(closeDuringChange&&target===second){
       closeDuringChange=false
       targets.splice(targets.indexOf(second),1)
       queueMicrotask(()=>notify({id,error:{message:'target closed'}}))
       continue
      }
      sheets.set(params.styleSheetId,params.text);writes.push([sessionId,params.text]);break
     case 'CSS.getStyleSheetText':
      reads.push([sessionId,params.styleSheetId])
      if(sessionId==='s-main'&&params.styleSheetId===1)oldImageReads++
      result={text:sheets.get(params.styleSheetId)};break
     default:throw Error(method)
    }
    queueMicrotask(()=>notify({id,result}))
   }
 })
 const c=connect({stdio:[null,null,null,input,output]},{style:'style-1',data:'image-1'})
 await c.open();await c.apply()
 assert.deepEqual(attached,['main'],'Only the desktop window should receive a sheet')
 const status=await c.status()
 assert.equal(status.attached,1)
 assert.ok(!JSON.stringify(status).includes('initialRoute'))
 c.watch((reload,sid)=>{wakes++;if(reload)dirty.add(sid)})
 for(const t of extras)info(t)
 assert.equal(wakes,0)
 targets.push(second);info(second)
 assert.equal(wakes,1)
 reads.length=0
 await c.refresh(true,new Set())
 assert.deepEqual(reads.map(r=>r[0]),['s-second','s-second'],'new window alone needs its two sheets')
 assert.equal(oldImageReads,1,'No extra wallpaper read when opening another window')
 assert.equal((await c.status()).attached,2)
 assert.equal(writes.filter(([id,v])=>id==='s-second'&&v).length,2)
 const reload=sessionId=>notify({method:'DOM.documentUpdated',sessionId})
 reads.length=0;reload('s-pet');reload('s-second');reload('s-second')
 assert.deepEqual([...dirty],['s-second'])
 sheets.set(3,'')
 await c.refresh(true,dirty)
 assert.equal(sheets.get(3),'image-1','restore just the reloaded wallpaper')
 assert.ok(reads.length===3&&reads.every(([id])=>id==='s-second'))
 assert.equal(oldImageReads,1,'unchanged main wallpaper is not read')
 dirty.clear();reads.length=0;reload('s-main');reload('s-second')
 await c.refresh(true,dirty)
 assert.deepEqual(reads.map(x=>x[1]).sort(),[1,2,3,4],'coalesced reloads')
 dirty.clear();reads.length=0;wakes=0
 const start=writes.length
 second.url=extras[0].url;info(second)
 assert.equal(wakes,1)
 await c.change({style:'style-2',data:'image-2'})
 await c.refresh()
 assert.equal((await c.status()).attached,1)
 assert.ok(!writes.slice(start).some(([id,v])=>id==='s-second'&&v))
 assert.ok(writes.slice(start).some(([id,v])=>id==='s-second'&&!v))
 second.url=base;info(second)
 await c.refresh()
 assert.equal((await c.status()).attached,2)
 assert.ok(writes.some(([id,v])=>id==='s-second'&&v==='image-2'))
 closeDuringChange=true
 await c.change({style:'style-3',data:'image-2'})
 assert.equal(closeDuringChange,false)
 assert.equal((await c.status()).attached,1)
 assert.equal(sheets.get(2),'style-3','closing another window must not clear the main window')
 const calls=writes.length
 notify({method:'Target.detachedFromTarget',params:{sessionId:'s-main'}})
 await c.refresh(false)
 assert.equal((await c.status()).attached,1)
 assert.deepEqual(writes.slice(calls).map(x=>x[1]),['style-3','image-2'])
 sheets.clear()
 await c.refresh(true)
 assert.ok([...sheets.values()].includes('image-2'))
 await c.remove();await c.detach()
 assert.equal((await c.status()).attached,0)
 assert.deepEqual(writes.slice(-2).map(x=>x[1]),['',''])
 console.log('Window routing OK: 2 main windows, '+extras.length+' ignored targets, route changes, closing, clearing and detaching')
}
run().catch(e=>{console.error(e);process.exitCode=1})
