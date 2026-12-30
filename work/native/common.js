const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s))
const frame=$('#frame'),app=$('#app'),overlay=$('#overlay')
const brand=()=>'<div class="brand">'+mark+'Synqo</div>'
const iconButton=(a,k,label,cl='',s=20)=>`<button class="icon ${cl}" data-act="${a}" title="${label}" aria-label="${label}">${ic(k,s)}</button>`
const btn=(a,label,k='',cl='')=>`<button class="btn ${cl}" data-act="${a}">${k?ic(k,19):''}${label}</button>`
const esc=s=>String(s).replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]))
function toast(s){clearTimeout(toastTimer);$('#toast').textContent=s;$('#toast').classList.add('show');toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),2350)}
function boxes(){return Array.from({length:6},(_,i)=>`<b class="${i===typed.length?'cursor':''}">${typed[i]||'–'}</b>`).join('')}
function ctrl(k,cl='',label=k){return `<button data-key="${k}" aria-label="${k}" class="key ${cl}">${label}</button>`}
function stick(side){return `<div class="stick ${side}" data-stick="${side}" role="group" aria-label="${side==='L'?'Left':'Right'} stick"><div class="thumb"><span>${side}</span></div></div>`}
function board(i,monitor=false,preview=null){
 let p=preview||(monitor?state.players[i]:players[i])
 return `<div class="board ${swap?'swap':''}" style="--tone:${tones[i]}">
 <div class="grip g1"></div><div class="grip g2"></div>
 <div class="padtop">${ctrl('LT','shoulder trigger')}${ctrl('LB','shoulder')}<div class="identity"><div class="avatar">${portrait(i)}</div><b>P${i+1}</b><strong>${esc(p.name)}</strong>${latency?'<span>'+ic('signal',14)+p.ms+' ms</span>':''}</div>${ctrl('RB','shoulder')}${ctrl('RT','shoulder trigger')}</div>
 ${stick('L')}${stick('R')}
 <div class="dpad">${['Up','Right','Down','Left'].map(k=>ctrl(k,k,ic('up',26))).join('')}</div>
 <div class="abxy">${['Y','B','A','X'].map(k=>ctrl(k,k)).join('')}</div>
 <div class="mid">${ctrl('View','aux',ic('view',19))}<div class="stamp">${mark}</div>${ctrl('Menu','aux',ic('menu',19))}</div>
 <div class="padtools">${monitor?'':iconButton('home','back','Back to phone','',18)}${iconButton('options','sliders','Controller settings','',19)}${monitor?'':iconButton('full','expand','Toggle fullscreen','',18)}</div>
 <div class="gesture"></div></div>`
}
function dialog(title,body,cl=''){
 overlay.innerHTML=`<div class="scrim"><section class="dialog ${cl}" role="dialog" aria-modal="true" aria-label="${title}"><div class="line"><h2>${title}</h2>${iconButton('close','close','Close')}</div>${body}</section></div>`
 activeDialog=title;overlay.querySelector('button').focus({preventScroll:true})
 app.inert=true
}
function closeDialog(){overlay.innerHTML='';activeDialog='';app.inert=false}
const setting=(k,title,on)=>`<button class="setting" role="switch" aria-checked="${on}" data-act="${k}">${title}<i></i></button>`
function options(){
 dialog('Controller',setting('swap','Swap left stick & D-pad',swap)+setting('vibe','Touch vibration',vibe)+`<label class="sensitivity">Stick sensitivity <output>${sensitivity}%</output></label><input id="sensitivity" aria-label="Stick sensitivity" type="range" min="50" max="150" step="5" value="${sensitivity}">`+btn('done','Done','','wide accent'),'opts')
}
document.addEventListener('click',e=>{
 if(e.target.matches('.scrim'))return closeDialog()
 const b=e.target.closest('[data-act]');if(!b)return
 if(b.dataset.act.startsWith('testp:'))page='test'
 action(b.dataset.act)
})
const bits={Up:1,Down:2,Left:4,Right:8,Menu:16,View:32,L:64,R:128,LB:256,RB:512,A:4096,B:8192,X:16384,Y:32768}
let activeDialog='',toastTimer,swap=false,vibe=true,sensitivity=100,latency=true
function scale(w,h,cls){
 frame.className=cls
 frame.style.cssText='width:'+w+'px;height:'+h+'px;transform:scale('+Math.min(innerWidth/w,innerHeight/h)+')'
}
window.addEventListener('resize',()=>fit())

