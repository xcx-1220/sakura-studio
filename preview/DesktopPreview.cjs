// A synthetic desktop scene. All examples stay offline and use the theme's actual sheets.
'use strict'
const fs=require('node:fs'),path=require('node:path')
const {design}=require('../src/Design.cjs')
const shapes={
 plus:'M12 4v16M4 12h16',search:'M18 18l4 4M19 11a8 8 0 1 1-16 0 8 8 0 1 1 16 0',
 edit:'M12 4H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-7M9 15l.7-4.1L18.6 2l3.4 3.4-8.9 8.9L9 15z',
 chat:'M6 19l-3 2 1.1-5A9 9 0 1 1 6 19Z',folder:'M2 7a2 2 0 0 1 2-2h5l3 3h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2Z',
 grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 page:'M5 3h14v18H5zM8 8h8M8 12h8M8 16h4',globe:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M3 12h18M12 3c-5 4-5 14 0 18 5-4 5-14 0-18',
 console:'M3 4h18v16H3zM6.5 9l3 3-3 3M12 15h5',check:'M4 13l5 5L20 6',
 arrow:'M6 9l6 6 6-6',sidebar:'M3 4h18v16H3zM15 4v16',paper:'M8 3h13v14H8zM4 7H3v14h13v-1',
 infinity:'M12 12c-3-4-5-5-7-4C1 9 1 15 5 16c3 1 5-2 7-4s4-5 7-4c4 1 4 7 0 8-2 1-4 0-7-4',
 table:'M3 4h18v16H3zM3 9h18M3 14.5h18M9 9v11M15 9v11',
 send:'M12 20V4M5 11l7-7 7 7',image:'M3 4h18v16H3zM3 16l6-6 6 6 4-4 2 2M17 8h-1',
 dots:'M5 12h.1M12 12h.1M19 12h.1',contrast:'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18ZM12 3v18M15 4v16M18 6v12'
}
function icon(k){return '<svg aria-hidden="true" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="'+(k==='dots'?3:1.65)+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+shapes[k]+'"/></svg>'}
const topics=['春日随笔','樱花图鉴','画室的窗台','整理旅行手帐','一周阅读计划','城市漫步路线','春季配色方案','山野写生清单','整理灵感笔记','小径与落樱','纸张纹理试验','夏天的明信片','晚霞记录','冬日摄影集','自然观察笔记','周末出行','咖啡与诗','雨后的花园']
const base=`
*{box-sizing:border-box}
html,body{margin:0;height:100%;overflow:hidden;font:15px/1.55 "Segoe UI","Microsoft YaHei UI",sans-serif;color:#52394b}
button{color:inherit;font:inherit;display:flex;align-items:center;gap:9px;padding:0;border:0;background:none;text-align:left}
svg{flex:none;vertical-align:middle}
.demo{height:100%;display:grid;grid-template-columns:clamp(208px,16vw,274px) minmax(0,1fr) clamp(250px,19vw,332px)}
.demo nav,.demo main,.summary{display:flex;flex-direction:column;min-height:0;min-width:0}
.demo nav{padding:0 10px 12px;border-right:1px solid #ac71892e}
.demo header{height:49px;display:flex;padding:0 18px;align-items:center;gap:8px;flex:none}
.demo nav header{font-size:20px;font-weight:650;padding:0 9px 0 12px;margin-bottom:6px}
.grow{flex:1}
.demo nav button{padding:0 11px;height:36px;width:100%;border-radius:11px;white-space:nowrap;flex:none}
.demo nav button span{overflow:hidden;text-overflow:ellipsis}
.demo small{color:#825e75;font-size:13px}
#appearance,#cmdTitle,[data-activity-disclosure],#chats button{cursor:pointer}
#appearance{gap:6px;padding:4px 7px;border-radius:9px}
#appearance:hover,#appearance:focus-visible{background:var(--sx-hover)}
#appearance:focus-visible,#cmdTitle:focus-visible,[data-activity-disclosure]:focus-visible{outline:2px solid currentColor;outline-offset:2px}
#cmdTitle[aria-expanded=false] svg:last-child,[data-activity-disclosure][aria-expanded=false]~svg:last-child{transform:rotate(-90deg)}
.demo nav small{display:block;padding:24px 11px 6px}
.relative{position:relative}
.overflow-y-auto{overflow-y:auto}.overflow-x-auto{overflow-x:auto}
[data-contrast=high] :is(.overflow-y-auto,.overflow-x-auto){scrollbar-color:CanvasText Canvas}
#chats{margin-right:-9px;padding-right:7px;flex:1;min-height:0}
.me{display:flex;gap:9px;align-items:center;padding:12px 10px 4px}
.flower{background:#ffdae7;color:#ae3064;border-radius:50%;display:grid;place-content:center;width:26px;height:26px}
#thread{border-radius:12px 0 0 12px;overflow:hidden}
#feed{padding:12px 26px 16px;flex:1;min-height:0}
.copy{max-width:786px;margin:auto}
#question{margin:0 0 23px auto;width:fit-content;max-width:94%;padding:10px 18px}
#log{margin:12px 5px 16px;padding:10px 15px}
#cmdTitle{display:flex;align-items:center;gap:8px}
[class~="group/activity-header"]{display:flex;position:relative;align-items:center;gap:8px;width:fit-content;max-width:100%;margin-block:11px;font-size:14px;color:#876b78}
[data-activity-disclosure]{position:absolute;inset:0;width:100%;height:100%}
.indented-sample{position:relative;padding-inline-start:26px}
.indented-sample:before{content:"";position:absolute;top:0;bottom:0;left:8px;border-inline-start:1px solid #ccaab6}
#shell{background:#70495e12;border:1px solid #78506730;border-radius:9px;overflow:hidden;font-size:14px}
#shellTop,#status{display:flex;align-items:center;justify-content:space-between;padding:6px 12px;color:#82667a;font-size:13px}
#status{justify-content:flex-end;gap:4px;padding-block:4px}
#status svg{height:15px;width:15px}
.font-code{font:13px/1.65 Consolas,"Microsoft YaHei UI",monospace;color:#7b6672}
#command{padding:9px 13px 5px}
#out{height:94px;white-space:pre;padding:3px 13px 6px}
#reply{line-height:1.8}
#reply p{margin:0}
#reply p+p{margin-top:6px}
#entry{margin:0 auto 16px;width:min(786px,calc(100% - 52px))}
.pill{width:fit-content;display:flex;border:1px solid #99446a22;border-radius:24px;margin:0 auto 9px;padding:5px 13px;font-size:13px}
.pill [role=timer]{display:flex;align-items:center;gap:6px}
#compose{border-radius:23px;padding:13px 15px 10px}
#composerText{color:#9c8391;height:50px;outline:none}
.tools{display:flex;align-items:center;gap:12px;font-size:14px}
#reason{padding:5px 7px;border-radius:10px;gap:5px}
#effort{color:#5729bb}
#send{width:34px;height:34px;border-radius:50%;display:grid;place-content:center}
.summary{border-left:1px solid #aa6b842e}
.summary section{padding:13px 15px}
.summary .grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;margin-top:12px}
.summary .grid button{width:100%;border-radius:16px}
.summary .bg-secondary-soft{width:100%;display:flex;flex-direction:column;justify-content:center;gap:10px;height:88px;border-radius:16px;background:#77405c0e;padding-left:14px;font-size:14px}
.file{display:flex;align-items:center;gap:9px;border-radius:10px;padding:9px;font-size:14px;margin-top:6px;width:100%}
.file small{font-size:12px}
.hint{margin:auto 20px 18px;display:block}
[data-theme=dark] .demo{color:#ffeaf4}
[data-theme=dark] .demo small{color:#d6bcd0}
@media(max-width:1040px){.demo{grid-template-columns:212px minmax(0,1fr)}.summary{display:none}}
@media(max-width:740px){.demo{display:block}.demo nav{display:none}.demo main{height:100%}#feed{padding:10px 13px}#entry{width:calc(100% - 26px)}}
@media(max-width:500px){.tools{gap:5px;font-size:12px}.tools small,.caption{display:none}#composerText{height:36px}#log{padding:8px}.indented-sample{padding-inline-start:13px}.indented-sample:before{left:3px}}
`
const shell=`
<div class="demo" data-app-shell-frame data-app-shell-workspace>
<nav data-app-shell-leading-sidebar data-sidebar-navigation-root>
<header>Codex<span class="grow"></span>${icon('search')}</header>
${[['edit','新聊天'],['folder','资料空间'],['grid','插件'],['dots','更多']].map(([k,v])=>'<button data-sidebar-destination>'+icon(k)+v+'</button>').join('')}
<div class="overflow-y-auto" id="chats"><small>置顶</small>${topics.map((t,i)=>(i===4?'<small>最近会话</small>':'')+'<div '+(i===0?'data-sidebar-active-conversation=true':'')+'><button class="relative" data-sidebar-cycle-item '+(i===0?'aria-current="page"':'')+'>'+icon('chat')+'<span>'+t+'</span></button></div>').join('')}</div>
<div class="me"><div class="flower">✿</div>花间画室<span class="grow"></span>${icon('dots')}</div></nav>
<main data-app-shell-main-pane id="thread" data-app-shell-active-page=true>
<header data-app-shell-main-titlebar=true><span data-thread-title>春日随笔</span>${icon('arrow')}<span class="grow"></span><button id="appearance" aria-label="夜间预览" title="切换日间与夜间预览" aria-pressed="false"><small class="caption">花笺 · 离线示例</small>${icon('contrast')}</button></header>
<div id="feed" class="thread-scroll-container overflow-y-auto"><div class="copy" data-turn-key="example">
<div id="question" data-user-message-bubble=true>帮我整理一下春日花园的观察记录。</div>
<div data-turn-transcript="live">
<div data-turn-section="disclosure"><button id="cmdTitle" data-turn-disclosure-button aria-expanded=true>${icon('folder')}已整理 2 份记录，运行了 1 条命令 ${icon('arrow')}</button></div>
<div data-turn-activity-window data-open="true" id="log">
<div data-history-section="disclosure" data-open=true>
<div class="activityRow-sample" data-transcript-key="first"><div class="group/activity-header">${icon('page')}已读取花期记录与地点清单</div></div>
<div class="commandRow-sample" data-transcript-key="second"><div class="group/activity-header" id="cmdRow"><button data-activity-disclosure="example" aria-label="显示或隐藏输出" aria-expanded="true"></button>${icon('console')}已按日期整理观察记录 ${icon('arrow')}</div>
<div class="indented-sample steps-sample" id="details">
<div id="shell" class="group flex flex-col overflow-hidden rounded-lg border border-strong bg-secondary-soft-alpha">
<div class="flex flex-col overflow-clip rounded-none border-none"><div class="text-codex-description select-none" id="shellTop">Shell ${icon('paper')}</div>
<div class="relative overflow-hidden"><div class="relative">
<div class="group/command"><div id="command" class="font-code text-codex-description">$ node garden.cjs --sort date</div></div>
<div class="group/output"><div id="out" class="font-code overflow-x-auto overflow-y-auto"><div class="text-codex-description">03.16   迎春花    南侧石阶
03.22   玉兰花    林间小径
03.28   染井吉野  湖畔长椅
04.06   晚樱      东门草坪
04.15   紫藤花    木廊
04.23   蔷薇花    红砖小屋
05.01   鸢尾花    池塘边
已生成   春日花园观察手册 / 三月和四月的花期与地点 / 赏花路线、手绘地图与拍摄建议 / 导出为可打印的观察表格</div></div></div></div></div></div>
<div class="text-tertiary" id="status">${icon('check')}成功</div></div></div></div></div></div>
<div data-turn-response="answer" data-local-conversation-final-assistant="true" id="reply"><div data-markdown-text-style="assistant-message"><p><strong>春日花期表已经整理好了。</strong></p><p>三月下旬可以先去湖边看樱花，四月中旬沿着木廊走，正好能赶上紫藤盛开。两条路线都放进了手册。</p></div></div>
</div></div></div>
<div data-thread-scroll-footer="true" id="entry"><div data-composer-timer-only>
<div class="rounded-3xl border pill"><div role=timer class="order-first"><span class="relative text-persistent" aria-hidden="true">${icon('infinity')}</span>处理中 <span class="tabular-nums">1 分 26 秒</span></div></div></div>
<div data-composer-appearance="default" data-composer-surface-variant="standard">
<div class="ComposerSurface-sample" id="compose"><div id="composerText" role="textbox" contenteditable="true">和 Codex 一起工作</div>
<div class="tools">${icon('plus')}<small>询问</small><span class="grow"></span>
<button id="reason" data-composer-navigation-target="reasoning" data-selected-reasoning-effort="persistent"><span class="ModelPickerTriggerModelLabel-demo">示例模型</span><span id="effort" class="ModelPickerTriggerEffortText-A0zjPh" data-reasoning-effort="persistent">Persistent</span></button>
<button id="send" data-testid="send-button" aria-label="发送">${icon('send')}</button></div>
</div></div></div></main>
<aside class="summary" data-summary-panel-variant="standalone" data-summary-panel-density="default"><header>摘要<span class="grow"></span>${icon('sidebar')}</header>
<section aria-label="打开"><small>打开</small><div class="grid grid-cols-2">${[['globe','浏览器'],['page','页面'],['folder','文件'],['table','表格']].map(([k,t])=>'<button class="rounded-2xl"><div class="rounded-2xl bg-secondary-soft">'+icon(k)+'<span data-tooltip-enablement-target>'+t+'</span></div></button>').join('')}</div></section>
<section><small>本次生成</small><button class="file" data-summary-row="file" aria-current=true>${icon('table')}春日花期表</button><button class="file" data-summary-row="file">${icon('page')}花园观察手册</button></section>
<small class="hint">示例数据 · 仅供预览</small></aside></div>`
const demo=`
 const button=document.querySelector('[data-activity-disclosure]')
 function toggle(owner,target){
   const open=owner.getAttribute('aria-expanded')!=='true'
   owner.setAttribute('aria-expanded',String(open));target.hidden=!open
 }
 button.onclick=()=>toggle(button,document.getElementById('details'))
 document.getElementById('cmdTitle').onclick=e=>toggle(e.currentTarget,document.getElementById('log'))
 document.querySelectorAll('#chats button').forEach(b=>b.onclick=()=>{
   const old=document.querySelector('#chats [aria-current]')
   old.removeAttribute('aria-current');delete old.parentElement.dataset.sidebarActiveConversation
   b.setAttribute('aria-current','page');b.parentElement.dataset.sidebarActiveConversation=true
   document.querySelector('[data-thread-title]').textContent=b.textContent
 })
  const appearance=document.getElementById('appearance')
  function showNight(night){
    document.documentElement.dataset.theme=night?'dark':'light'
    appearance.setAttribute('aria-pressed',String(night))
  }
  showNight(location.hash==='#night')
  appearance.onclick=()=>showNight(document.documentElement.dataset.theme!=='dark')
  window.onhashchange=()=>showNight(location.hash==='#night')
`
function render(make=design){
 const {style,data}=make({night:true})
 return `<!doctype html><html lang="zh-CN" data-theme="light" data-codex-window-type="electron" data-codex-os="win32" data-contrast="high">
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'">
<title>花笺 · 桌面工作区离线预览</title><style>${base}</style><style>${data}</style><style>${style}</style><body>${shell}<script>${demo}</script></body></html>`
}
function build(){
 const file=path.join(__dirname,'output','桌面工作区.html')
 fs.mkdirSync(path.dirname(file),{recursive:true})
 fs.writeFileSync(file,render());console.log(file)
}
module.exports={build,render,shell,base}
if(require.main===module)build()
