'use strict'
// Only static styling of rendered answers. No text extraction.
module.exports=function content(root,o,light,cream,n){
 if(o.contentTheme===false)return ''
 const opacity=n('contentAlpha',65,0,100)/100, blur=light||opacity===1?0:n('contentBlur',3,0,8)
 const night=o.night===true
 const scope=(night?'html:root:not([data-dot-high-contrast])':root)+' :is([data-turn-response],[data-message-author-role],[data-local-conversation-final-assistant="true"])'
 const tags=words=>':is('+words.split(' ').flatMap(w=>['[data-language="'+w+'" i]','[data-code-block-info~="'+w+'" i]','[class~="language-'+w+'" i]']).join(',')+')'
 // Newer code blocks identify the language on the container itself. Only old
 // markup needs a descendant search. Never inspect the contents of the code.
 const plain=tags('text plaintext txt plain none')
 const host=words=>':is('+words.split(' ').map(w=>'[data-language="'+w+'" i]').join(',')+')'
 const md='md markdown mdx',config='json jsonc json5 toml ini yaml yml xml conf config properties'
 const diff=tags('diff patch udiff git-diff')
 const card=scope+' [data-code-block]:has(> [data-code-block-source]:not([hidden])):not([data-source-visible="false"],[data-theme="dark"],'+diff+',:has('+diff+', [data-diff], [data-diff-line], [data-code-block-preview]:not([hidden])))'
 const tone=(name,day)=>night?'var(--petal-'+name+','+day+')':day
 const text=tone('text',cream?'255 249 240':'255 245 249')
 const title=tone('title',cream?'255 236 219':'252 222 235')
 const code=tone('code','248 243 247'),note=tone('note','255 250 242'),data=tone('data','250 240 244')
 const source='[data-code-block-source]'
 const exclude=':not([data-code-block] *,[data-diff] *,[data-diff-line] *,[data-theme=dark]:not(html) *,[role=alert],[role=alertdialog],[role=alert] *,[role=alertdialog] *,[data-destructive],[data-color=danger],[data-color=warning],[data-color=caution],[contenteditable=true] *)'
 const table=scope+' table'+exclude
 const paper=night?'html:root:not([data-dot-high-contrast])':root
 const wash=light?'none':'linear-gradient(112deg,transparent 24%,color-mix(in srgb,var(--hs14-pearl) 58%,transparent) 63%,color-mix(in srgb,var(--hs14-lilac) 36%,transparent))'
 const mine=n('userAlpha',75,0,100),reply=n('replyAlpha',45,0,100)
 return `
 ${night?`html:root:is(.dark,[data-theme=dark]):not([data-dot-high-contrast]) > body{
   --petal-text:53 39 56;--petal-title:84 52 76;--petal-code:41 32 49;
   --petal-note:62 48 50;--petal-data:60 39 54;
 }`:''}
 /* Small fixed-size details on the paper itself. No extra DOM or per-turn animation. */
 ${light?'':`@media not (prefers-reduced-transparency:reduce){
  ${mine?`${paper} [data-user-message-bubble]${exclude}:not([data-user-message-has-prompt=false],[data-message-image],[data-theme=dark],[data-message-send-animating=true]){
    background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 34 14'%3E%3Cpath fill='%23e785ad' fill-opacity='.73' d='M15 11Q14 5 21 2L21 4L24 4Q23 10 15 11M12 10Q7 12 4 8L6 8L6 6Q10 6 12 10'/%3E%3Cpath fill='%23fff8e9' d='M23 10Q27 10 27 6Q27 10 31 10Q27 10 27 14Q27 10 23 10'/%3E%3C/svg%3E"),linear-gradient(127deg,color-mix(in srgb,var(--hs14-pearl) ${Math.round(mine*.67)}%,transparent),transparent 46%,color-mix(in srgb,var(--hs14-lilac) ${Math.round(mine*.37)}%,transparent));
    background-size:26px 11px,100% 100%;background-position:right 7px top 1px,center;background-repeat:no-repeat;
    &:dir(rtl){background-position:left 7px top 1px,center}
  }`:''}
  ${reply?`${paper} :is([data-local-conversation-final-assistant=true],[data-message-author-role=assistant]:not(:has([data-local-conversation-final-assistant])))${exclude}{
    background-image:linear-gradient(90deg,transparent,var(--sx-scroll) 20%,#e89cba99 56%,transparent),
      url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 30 10'%3E%3Cpath fill='%23dd77a2' opacity='.78' d='M14 8Q8 9 6 4L9 4L10 2Q14 3 14 8M16 8Q15 2 22 1L21 3L24 4Q22 8 16 8'/%3E%3Ccircle cx='27' cy='6' r='1.3' fill='%23d5a064'/%3E%3Ccircle cx='3' cy='7' r='1.2' fill='%23bd8dcc'/%3E%3C/svg%3E");
    background-position:37px 0,14px 1px;background-size:min(26%,105px) 2px,24px 8px;background-repeat:no-repeat;
    &:dir(rtl){background-position:right 37px top,right 14px top 1px}
  }`:''}
 }`}
 ${scope} [data-code-block]{--petal-a:initial}
 ${card}{
   --petal-body:${text};--petal-a:${opacity};
   background:transparent!important;border-radius:18px!important;
   border:1px solid rgb(220 145 178 / .32)!important;box-sizing:border-box;
   &[data-language]:not([data-language=""],${host('text plaintext txt plain none')}){--petal-body:${code}}
   &[data-language]${host(md)}{--petal-body:${note}}
   &[data-language]${host(config)}{--petal-body:${data}}
   &:not([data-language]){
     &:has(:is([data-language],[data-code-block-info],[class*="language-"]):where(:not(${plain}))){--petal-body:${code}}
     &:has(${tags(md)}){--petal-body:${note}}
     &:has(${tags(config)}){--petal-body:${data}}
   }
 }
 /* Match the language and preview flags once per card, never on each code line. */
 @container style(--petal-a){
   [data-code-block] > :first-child:not(${source},[data-code-block-preview]){
     background:rgb(${title} / .76) ${wash}!important;border-radius:17px 17px 0 0!important;
     box-shadow:inset 0 -1px var(--sx-line)
   }
   [data-code-block] [data-code-block-controls] button:enabled:not([aria-disabled=true],[data-disabled],[data-color=danger],[data-destructive],[aria-pressed=true]){
     &:is(:hover,:focus-visible){background-color:var(--sx-hover)}
     &:focus-visible{outline:2px solid var(--sx-mark);outline-offset:-2px}
   }
   [data-code-block] > ${source}{
     background:rgb(var(--petal-body) / var(--petal-a))!important;
     padding:14px 18px!important;box-sizing:border-box;min-width:0;
     border-radius:0 0 17px 17px!important;
     ${blur?'@media not (prefers-reduced-transparency: reduce){backdrop-filter:blur('+blur+'px)!important}':'backdrop-filter:none!important;'}
   }
   [data-code-block] > ${source}:first-child{border-radius:17px!important}
   ${source} > :is(pre,code),${source} > pre > code{
     padding:0!important;margin:0!important;border-radius:0!important;background-color:transparent!important
   }
 }
 ${table}{
   & > thead > tr > th{background-color:rgb(${title} / .76)!important;border-color:var(--sx-line);box-shadow:inset 0 -2px var(--sx-line)}
   & > tbody > tr > td{background-color:rgb(${text} / ${(opacity*.78).toFixed(3)})!important;border-color:var(--sx-line)}
   & > tbody > tr:nth-child(even) > td{background-color:rgb(${title} / ${(opacity*.5).toFixed(3)})!important}
   & > tbody > tr:is(:hover,:focus-within):not([aria-selected=true],[data-selected=true],[aria-disabled=true]) > td:not([aria-selected=true],[data-selected=true]){
     background-color:var(--sx-picked)!important
   }
 }
 ${scope}{
   & :is(p,li) > code${exclude}:not(pre *,[data-language],[class*="language-"]){
     background-color:var(--sx-hover);border-radius:5px;color:var(--sx-ink);box-shadow:var(--sx-seam)
   }
   & blockquote${exclude}{
     border-inline-start-color:var(--sx-scroll);background-color:var(--sx-hover);
     border-start-end-radius:10px;border-end-end-radius:10px;
     ${light?'':'background-image:linear-gradient(110deg,var(--sx-hover),transparent 56%,color-mix(in srgb,var(--hs14-lilac) 18%,transparent));'}
     & blockquote{background-image:none;background-color:transparent}
   }
   & :is(ol,ul) > li${exclude}:not([role=menuitem],[role=option],[data-task-list-item])::marker{color:var(--sx-mark);font-weight:600}
   & :is(p,li) > kbd${exclude}{background-color:var(--sx-paper);border-color:var(--sx-line);border-radius:5px;box-shadow:inset 0 -2px var(--sx-line)}
   & :is(p,li) > strong${exclude}{color:var(--hs14-title)}
   & :is(h2,h3)${exclude}{color:var(--sx-ink)}
   & hr${exclude}{border-color:var(--sx-line)}
   & :is(p,li,blockquote) > a[href]${exclude}:not([role=button],[data-disabled],[aria-disabled=true]){
     text-decoration-color:var(--sx-scroll);text-underline-offset:.18em;
     &:is(:hover,:focus-visible){text-decoration-line:underline;text-decoration-color:var(--sx-mark)}
     &:focus-visible{outline:2px solid var(--sx-mark);outline-offset:2px;border-radius:4px}
   }
 }
 `
}


/* Sakura Studio : Petal Pages : component styles */
;(() => {
'use strict';
const cards=module.exports;
// Shared confirmed selector families; wrappers used by earlier project releases remain valid.
const PETAL_DOT_THREAD=':is([data-dot-conversation],[data-dots-conversation],[data-dot-thread],[data-testid="dot-conversation"],[data-testid="dots-conversation"],[data-testid="dot-thread"])';
const PETAL_SEND_ID=':is([data-testid="composer-send-button"],[data-testid="dot-send-button"],[data-composer-action="send"],#composer-submit-button)';
function petalNonSend(labels){return ':is([data-testid="stop-button"],[data-testid="composer-stop-button"],[data-testid*="voice" i],[data-testid*="dictation" i],[data-testid*="record" i],[data-composer-action="stop"],[data-composer-action="voice"],[data-composer-action="record"],[data-composer-action="cancel"],[data-composer-action="pause"],[data-stop-generation],[formaction],[data-destructive],[data-variant="destructive"],[aria-label^="Stop " i],[aria-label^="停止"],[aria-label^="语音"],[aria-label^="語音"],[aria-label^="Voice " i],[aria-label^="Record " i],[aria-label^="Start voice" i],[aria-label^="Cancel " i],[aria-label^="Pause " i],[aria-label^="听写"],[aria-label^="聽寫"],[aria-label^="录音"],[aria-label^="錄音"],[aria-label^="取消"],[aria-label^="暂停"],[aria-label^="暫停"],'+labels('Stop|Stop generating|Stop streaming|Cancel|Pause|Voice|Start voice mode|Voice mode|Dictate|Record|停止|停止生成|停止回答|停止回复|语音|进入语音模式|开始语音模式|听写|录音|停止錄音')+')'}
function blossomSheets(root,options,lite,cream,number,composer) {
  'use strict';
  const o=options||{};
  if(o.pause===true||o.contentTheme===false) return '';
  const n=(key,fallback,lo,hi)=>{
    const x=typeof number==='function'?number(key,fallback,lo,hi):o[key];
    return Number.isInteger(x)?Math.max(lo,Math.min(hi,x)):fallback;
  };
  const night='html:root:is(.dark,[data-theme="dark"]):not([data-dot-high-contrast])';
  const ui=':is('+root+','+night+')';
  const minimal=lite===true||o.lite===true;
  const blur=minimal||o.glass===false?0:n('blur',6,0,12);
  const paper=n('contentAlpha',65,0,100),mine=n('userAlpha',75,0,100),reply=n('replyAlpha',45,0,100);
  const accent=typeof o.accent==='string'&&/^#[a-f0-9]{6}$/i.test(o.accent)?o.accent:'#bd3975';
  const luminance=accent.slice(1).match(/../g).map(s=>parseInt(s,16)/255)
    .map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4)
    .reduce((t,x,i)=>t+x*[.2126,.7152,.0722][i],0);
  const icon=1.05/(luminance+.05)>=(luminance+.05)/.05?'#fff':'#000';

  // A single owner for each sheet's paint. Opacity is applied to backgrounds only.
  const theme=(r,dark)=>{
    const [base,card,edge,ink,head,muted,pink,lilac,line,marker,send,remote,inner,ring,pear]=dark?
      ['48 35 52','64 46 66','#91678782','#ffeaf4','#ffdbeb','#e0ccda','#653a55','#4e3b64','#9a6b8590','#ffb3d6','98 50 77','62 45 64','47 35 52','#ffb8d8','#ffd7ef18']:
      cream?['255 247 236','255 253 248','#a4565960','#493f48','#733941','#70515d','#ffdfd8','#f1e5fa','#bd78815b','#a63354','251 219 217','255 250 246','255 250 245','#8b2349','#fffefaab']:
      ['255 245 248','255 253 251','#aa477048','#57384a','#702846','#744d61','#ffdaea','#eee4ff','#c483a353','#aa3367','250 219 234','255 250 246','255 247 251','#922350','#fffefca6'];
    const solid=(s)=>'rgb('+s+')',glass=(s,a)=>'rgb('+s+' / '+a+')';
    const vars={
      'ink':ink,'title':head,'sub':muted,'edge':edge,'line':line,'pearl':pear,'focus':ring,'mark':marker,
      'accent':accent,'switch':dark?'#ab437a':marker,'icon':icon,'mine':glass(send,mine+'%'),'reply':glass(remote,reply+'%'),
      'rose':pink,'lilac':lilac,'active':'color-mix(in srgb,'+accent+' 8%,'+pink+')',
      'sheet':solid(base),'card':solid(card),'entry':solid(inner),'rail':solid(base),'blur':'none',
      'shade':minimal?'none':'inset 0 1px '+pear+',0 6px 20px '+(dark?'#12071729':'#79345312'),
      'edgewash':minimal?'none':'linear-gradient(123deg,'+pear+',transparent 31%,transparent 66%,color-mix(in srgb,'+lilac+' 32%,transparent))',
      'lift':minimal?'none':'inset 0 0 0 1px '+edge+',0 3px 9px '+(dark?'#17081c23':'#70263c09')
    };
    const write=x=>r+' > body{'+Object.entries(x).map(([k,v])=>'--hs14-'+k+':'+v+';').join('')+'}\n';
    let css=write(vars);
    css+='@media (prefers-reduced-transparency: reduce){'+write({
      'mine':solid(send),'reply':solid(remote),'shade':'none','edgewash':'none','lift':'none'
    })+'}';
    if(blur) css+='@supports (backdrop-filter:blur(1px)) {\n@media not (prefers-reduced-transparency: reduce) {\n'+write({
      'sheet':glass(base,((dark ? .82 : .73)+paper*.0015).toFixed(3)),
      'card':glass(card,((dark ? .56 : .46)+paper*.0032).toFixed(3)),
      'entry':glass(inner,dark?'.89':'.79'),'rail':glass(base,dark?'.50':'.37'),
      'blur':'blur('+blur+'px) saturate(1.075)'
    })+'}}\n';
    return css;
  };
  const labels=a=>':is('+a.split('|').map(t=>'[aria-label="'+t+'" i]').join(',')+')';
  // Match named components directly. Keep exclusions local to the component.
  const dots=':is(.messaging-root:not([data-floating],.messaging-attachments,[data-dot-high-contrast]),'+PETAL_DOT_THREAD+')';
  const directSettings=':is([data-settings-page],[data-settings-dialog],[data-layout="settings"],[data-testid="settings-modal"],[data-testid="settings-dialog"],[data-testid="settings-page"])';
  const appFlags=':is([data-testid="library-page"],[data-testid="plugins-page"],[data-testid="apps-page"],[data-testid="automations-page"])';
  const dotFlags=':is([data-dots-page],[data-dot-list],[data-dot-profile],[data-dot-profile-panel],[data-dot-details],[data-testid="dots-page"],[data-testid="dots-list"],[data-testid="dot-list"],[data-testid="dot-picker"],[data-testid="dot-profile"],[data-testid="dot-profile-panel"],[data-testid="dot-details"])';
  const sheet=':is('+directSettings+','+appFlags+','+dotFlags+',[data-settings-content],[data-apps-page],[data-app-list])';
  const safe=':not([inert] *,[hidden] *,[aria-hidden="true"] *,[role="alertdialog"] *,[role="alert"] *,[data-destructive],[data-variant="destructive"],[data-settings-section="security"] *,[data-settings-section="billing"] *,[data-settings-section="account"] *)';
  const setting=':not([role=alert],[role=alertdialog],[aria-invalid=true],[data-color=danger],[data-color=warning],[data-color=caution],:is([data-settings-panel=security],[data-settings-panel=billing],[data-settings-panel=account]) *)'+safe;
  const field=':is(input[type="search"],input[type="text"],select,textarea):not(:disabled,[aria-disabled=true],[readonly])'+setting;
  const active=':is([aria-current="page"],[aria-selected="true"],[data-state="active"],[data-active="true"])';
  const tab=':is([role="tab"],[data-dot-list-item],[data-settings-panel-slug],nav button,nav a)';
  const entry=':is('+composer+',[data-testid="composer-background"])';
  const box=':is(textarea,[role="textbox"][contenteditable=true],[contenteditable="plaintext-only"],#prompt-textarea)';
  const sender='button:is([data-testid="send-button"],'+PETAL_SEND_ID+','+labels('Send|Send message|发送|发送消息|傳送|傳送訊息')+'):not('+petalNonSend(labels)+')';
  const inactive=night+' '+dots+' button[data-testid="dot-send-button"]:disabled';
  return theme(root,false)+theme(night,true)+`
  ${ui} ${sheet}${safe}{
    background-color:var(--hs14-sheet)!important;background-image:var(--hs14-edgewash)!important;
    border-color:var(--hs14-edge)!important;box-shadow:var(--hs14-shade)!important;
    & :is(nav,aside,[role="navigation"]){background-color:var(--hs14-rail)!important;border-color:var(--hs14-line)!important}
    & :is(h1,h2,h3,[data-settings-title])${safe}{color:var(--hs14-title)!important}
    & :is([data-settings-description],[data-settings-section-description]){color:var(--hs14-sub)!important}
    & :is(hr,[role="separator"]){border-color:var(--hs14-line)!important}
    & :is([data-settings-group],[data-settings-card],[data-slot="card"],[data-dot-card],[data-dot-profile-card],.rounded-xl.border,.rounded-2xl.border)${setting}:not(:has([role=alert],[aria-invalid=true],[data-color=danger],[data-color=warning],[data-color=caution],[data-destructive],[data-variant=destructive])){
      background-color:var(--hs14-card)!important;border-color:var(--hs14-line)!important;border-radius:15px;box-shadow:var(--hs14-lift)
    }
    & ${field}{background-color:var(--hs14-card)!important;color:var(--hs14-ink)!important;border-color:var(--hs14-edge)!important}
    & ${field}:hover{border-color:var(--hs14-mark)!important}
    & :is(input[type=checkbox],input[type=radio],input[type=range]):not(:disabled,[aria-disabled=true])${setting}{accent-color:var(--hs14-switch)!important}
    & button[role=switch][aria-checked=true]:not(:disabled,[aria-disabled=true],:has(svg,[role=img]))${setting}{background-color:var(--hs14-switch)!important}
    & :is([data-dot-avatar],[data-testid="dot-avatar"]){outline:1px solid var(--hs14-line);outline-offset:1px}
    & ${tab}:hover:not(${active})${safe}{background-color:color-mix(in srgb,var(--hs14-active) 62%,var(--hs14-card))!important}
    & ${tab}${active}${safe}{
      background-color:var(--hs14-active)!important;
      ${minimal?'':'background-image:linear-gradient(108deg,var(--hs14-active),var(--hs14-lilac))!important;'}
      color:var(--hs14-title)!important;box-shadow:inset 3px 0 var(--hs14-mark)!important;border-radius:11px
    }
    & [role=tablist]:not([aria-orientation=vertical]) [role=tab]${active}{box-shadow:inset 0 -2px var(--hs14-mark)!important}
    & :is(${field},[role=tab],[role=switch]):focus-visible{outline:2px solid var(--hs14-focus)!important;outline-offset:2px}
  }
  ${ui} :is([data-app-shell-main-pane],main[data-app-shell-main-surface],${dots}){
    & [data-user-message-bubble]${safe}{
      background-color:var(--hs14-mine)!important;color:var(--hs14-ink)!important;
      ${mine&&!minimal?'box-shadow:inset 0 0 0 1px var(--hs14-line);':''}
    }
    & ${entry}:has(${box})${safe}{
      background-color:var(--hs14-entry)!important;background-image:var(--hs14-edgewash)!important;
      backdrop-filter:var(--hs14-blur)!important;border-color:var(--hs14-edge)!important;
      box-shadow:inset 0 0 0 1px var(--hs14-edge)${minimal?'':',0 6px 20px #74315314'}!important;
      &:focus-within{border-color:var(--hs14-mark)!important;box-shadow:inset 0 0 0 1px var(--hs14-mark)${minimal?'':',0 0 0 3px color-mix(in srgb,var(--hs14-mark) 15%,transparent)'}!important}
      & ${box}:not([aria-invalid=true]){color:var(--hs14-ink)!important;caret-color:var(--hs14-focus)}
    }
    & :is([data-composer-appearance],[class*="ComposerSurface-"],[data-dot-composer=true]) ${sender}:enabled:not([aria-disabled=true],[aria-pressed=true],[aria-busy=true],[data-disabled=true])${safe}{
      color:var(--hs14-icon)!important;background-color:var(--hs14-accent)!important;background-image:none!important;
      ${minimal?'':`&:is(:hover,:focus-visible){box-shadow:0 0 0 3px color-mix(in srgb,var(--hs14-accent) 17%,transparent),inset 0 1px #ffffff52}
      &:active{box-shadow:inset 0 1px 3px #52133352}
      ${n('effects',1,0,3)?'@media (prefers-reduced-motion:no-preference){&:not([data-reduced-motion=true],[data-reduced-motion=true] *,[data-document-hidden] *):hover{transition:box-shadow 115ms ease-out}}':''}`}
      &:focus-visible{outline:2px solid var(--hs14-focus)!important;outline-offset:2px}
    }
  }
  ${root} ${dots} button[data-testid="dot-send-button"]:disabled{background-color:${cream?'#efd9d7':'#efd9e5'}!important;color:${cream?'#744658':'#74485b'}!important}
  ${inactive}{background-color:#704960!important;color:#ead0df!important}
  ${ui} ${dots} [data-message-author-role=user] [data-message-bubble]{background-color:var(--hs14-mine)!important;color:var(--hs14-ink)!important}
  ${ui} ${dots} [data-message-author-role=assistant] > [data-message-bubble]{
    background-color:var(--hs14-reply)!important;${reply&&!minimal?'box-shadow:inset 0 1px var(--hs14-pearl);':''}
  }`;
}
module.exports=function(root,o,lite,cream,n,composer){
 const extra=blossomSheets(root,o,lite,cream,n,composer)
 return cards(root,o,lite,cream,n)+(extra?'\n@media (forced-colors:none){'+extra+'}':'')
}
})()
