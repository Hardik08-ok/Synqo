let usbEnabled=false,usbPending=false
let page='lobby',testPlayer=0,state=null,qr='',ip='',last=-1
const send=s=>chrome.webview.postMessage(s)
const codeText=()=>state.pin.slice(0,3)+' '+state.pin.slice(3)
const count=()=>state.players.filter(Boolean).length
Object.assign(glyphs,{
 people:'<circle cx="9" cy="8" r="3.5"/><path d="M2 20v-1a6 5 0 0 1 6-5h2a6 5 0 0 1 6 5v1M16 5a3.5 3.5 0 0 1 0 6m2 3.5q4 1 4 5"/>',
 invite:'<circle cx="9" cy="7.5" r="3.5"/><path d="M2 20v-1a6 5 0 0 1 6-5h2a6 5 0 0 1 6 5v1m3-13v6m-3-3h6"/>',
 radio:'<path d="M5.1 5a10 10 0 0 0 0 14M8 8a5.7 5.7 0 0 0 0 8M18.9 5a10 10 0 0 1 0 14M16 8a5.7 5.7 0 0 1 0 8"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/>',
 help:'<circle cx="12" cy="12" r="9.5"/><path d="M9.2 9a2.85 2.85 0 1 1 4.3 2.5q-1.5.7-1.5 2.2M12 17h.01"/>',
 screen:'<rect x="2" y="4" width="20" height="13" rx="2.6"/><path d="M9 21h6m-3-4v4"/>'
})
function fit(){
 const monitorBox=$('.testarea')
 if(!monitorBox)return
 const shell=$('.monitor-wrap'),ratio=Math.min(shell.clientWidth/918,shell.clientHeight/424,innerWidth/1120,innerHeight/748,1.35)
 monitorBox.style.transform='translate(-50%,-50%) scale('+ratio+')'
}
function ping(p){return p.ms<0?'Waiting':p.ms?p.ms+' ms':'Online'}
function battery(p){
 const fill=p.power<0?0:Math.round(p.power*.14)
 return '<svg width="21" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><rect x="1" y="6.5" width="19" height="11" rx="2.3"/><path d="M23 10.5v3"/><rect x="3.5" y="9" rx=".8" width="'+fill+'" height="6" fill="currentColor" stroke="none"/></svg>'
}
function stats(p){
 return `<span class="value ${p.ms<0?'warn':''}" title="Network round trip">${ic('signal',16)}${ping(p)}</span><span class="value ${p.power>=0&&p.power<=15?'warn':''}" title="Phone battery">${battery(p)}${p.power<0?'—':p.power+'%'}</span>`
}
function usbBtn(){
 return '<button class="usb" data-act="usb" title="'+(usbEnabled?'Disable USB connection':'Connect phone by USB')+'" aria-pressed="'+usbEnabled+'">'+ic('phone',16)+(usbPending?'Wait…':usbEnabled?'USB ready':'USB')+'</button>'
}
function topbar(){
 const tab=(key,icon,text)=>`<button data-act="${key}" aria-label="${text}" ${key===page?'aria-current="page"':''}>${ic(icon,19)}${text}</button>`
 return `<header class="bar">${brand()}<nav aria-label="Hub">${tab('lobby','people','Lobby')}${tab('test','pad','Input test')}</nav>
 <div class="tools">${usbBtn()}<span class="online"><i></i>Hub online</span>${iconButton('settings','gear','Hub settings','gear',21)}</div></header>`
}
function ticket(){
 const {locked}=state,full=count()===4,offline=ip==="127.0.0.1"
 return `<section class="pass ${locked?'night':''}" aria-label="Room pairing">
 <div class="poster">${lookout(locked)}
 <div class="pass-label">${ic(locked?'lock':'radio',21)} ${locked?'Room locked':'Room code'}${locked?'':iconButton('confirmRotate','refresh','Generate a new room code','refresh',18)}</div>
 <div class="pin-code">${locked?'••• •••':codeText()}${locked?'':iconButton('copy','copy','Copy room code','copy-pin',23)}</div>
 </div>
 <div class="tear"></div>
 <div class="pair">
 ${offline&&!locked&&!full?`<div class="closed">${ic("phone",36)}</div><div><h2>USB only</h2><p>Select USB on both devices and enter the room code.</p></div>`:full?`<div class="closed">${ic("people",40)}</div><div><h2>Room full</h2><p>All four slots are in use. Select a player to manage their controller.</p></div>`:locked?`<div class="closed">${ic('lock',38)}</div><div><h2>Room locked</h2><p>Current players stay connected. Unlock to let others join.</p></div>`:
 `<button class="scan" data-act="invite" aria-label="Enlarge pairing code">${qr}</button>
 <div class="instructions"><button data-act="invite" class="scan-title">Scan to join ${ic('expand',16)}</button><p>Use Synqo on the same Wi‑Fi as your PC.</p><button class="ip" data-act="copyIp" title="Copy PC IP address">${ic('screen',16)} ${esc(ip)} ${ic('copy',14)}</button></div>`}
 </div></section>`
}
function xboxSlot(p){return p.xbox?"Xbox "+p.xbox:"Xbox slot unknown"}
function playerRow(p,i){
 const locked=state.locked,action=p?'player:'+i:locked?'unlock':'invite'
 const title=p?'Manage player '+(i+1)+', '+p.name+', '+xboxSlot(p):'Player '+(i+1)+(locked?' • Unlock room to invite players':' • Open slot, show pairing details')
 return `<button class="seat ${p?'occupied':'vacant'}" style="--tone:${tones[i]}" data-act="${action}" aria-label="${esc(title)}">
 <span class="face">${portrait(i)}</span>
 <span class="who">${p?`<span class="named"><b>P${i+1}</b><strong>${esc(p.name)}</strong></span><small>${xboxSlot(p)} · ${p.usb?"USB · ":""}${esc(p.device)}</small>`:`<strong>Player ${i+1}</strong>`}</span>
 ${p?`<span class="metrics" id="s${i}">${stats(p)}</span><span class="manage">${ic('dots',21)}</span>`:
 `<span class="free">${locked?'Locked':'Open slot'}</span><span class="add">${ic(locked?'lock':'plus',18)}</span>`}
 </button>`
}
function lobby(){
 const n=count(),locked=state.locked
 return `<div class="room">${ticket()}<section class="roster">
 <div class="line room-title"><div><h1>Party lobby</h1><div class="total"><div class="bars" aria-hidden="true">${state.players.map((p,i)=>'<i style="background:'+(p?tones[i]:'')+'"></i>').join('')}</div>${n} of 4 players connected</div></div>
 ${btn('lock',locked?'Unlock room':'Lock room',locked?'unlock':'lock','secondary')}</div>
 <div class="seats">${state.players.map(playerRow).join('')}</div>
 <div class="bottom-actions">${n===4?btn('test','Test controllers','pad','accent'):locked?btn('lock','Unlock to invite','unlock','accent'):btn('invite','Invite players','invite','accent')}
 ${n===4?btn('settings','Hub settings','gear','secondary'):btn('help','How to connect','help','secondary')}</div>
 </section></div>`
}
function testPage(){
 if(testPlayer<0)return `<section class="empty-test"><div class="squad">${tones.map((t,i)=>'<div class="avatar">'+portrait(i)+'</div>').join('')}</div><h1>No controllers connected</h1><p>Join the room with your phone to see live button and stick input.</p>${btn('lobby','Return to lobby','back','accent')}</section>`
 return `<section class="testing"><div class="line"><h1>Input test · ${xboxSlot(state.players[testPlayer])}</h1>
 <div class="switch-pad">${state.players.map((p,i)=>p?`<button style="--tone:${tones[i]}" aria-pressed="${testPlayer===i}" data-act="testp:${i}"><b>P${i+1}</b><span>${esc(p.name)}</span></button>`:'').join('')}</div></div>
 <div class="monitor-wrap"><div class="testarea" inert>${board(testPlayer,true)}</div></div>
 <div class="readout">${ic('wave')}<span id="readout"></span></div></section>`
}
function render(){
 if(!state.players[testPlayer])testPlayer=state.players.findIndex(Boolean)
 const focus=document.activeElement?.dataset.act
 frame.className='windows'
 app.innerHTML=topbar()+(page==='lobby'?lobby():testPage())
 fit()
 if(focus)app.querySelector('[data-act="'+focus+'"]')?.focus({preventScroll:true})
 if(page==='test'&&testPlayer>=0)monitor(state.players[testPlayer])
}
function invite(){
 if(count()===4)return dialog('Room full','<p>Disconnect a player from the lobby before inviting someone else.</p>'+btn('close','Done','','wide secondary'))
 if(state.locked)return action('unlock')
 if(ip==='127.0.0.1')return dialog('USB only','<p>Enable USB in the Hub, select USB on Android and enter the code on the left. To use Wi-Fi, reconnect the PC to a local network and restart Synqo.</p>'+btn('close','Done','','wide accent'))
 
 dialog('Invite players',`<p>On the same Wi-Fi, open Synqo on Android and tap <b>Scan QR code</b>.</p><div class="bigqr">${qr}</div>
 <div class="details"><button data-act="copyIp">PC IP <strong>${esc(ip)}</strong>${ic('copy',17)}</button><button data-act="copy">Room code <strong>${codeText()}</strong>${ic('copy',17)}</button></div>`, 'invite')
}
function action(a){
 let [k,v]=a.split(':'),i=Number(v),p=state.players[i]
 switch(k){
 case 'testp':testPlayer=i;k='test'
 case 'lobby':case 'test':page=k;closeDialog();render();send(k);break
 case 'lock':case 'rotate':case 'remove':closeDialog();send(a);break
 case 'usb':
  if(usbPending)return
  if(usbEnabled)dialog('Disable USB?', '<p>This disconnects the wired controller. Wireless players can keep playing.</p>'+btn('toggleUsb','Disable USB','phone','wide secondary'))
  else dialog('Connect by USB','<p>Use a data cable and allow USB debugging on this trusted PC. Then enable USB here, choose USB on Android and enter the room code.</p>'+btn('toggleUsb','Enable USB','phone','wide accent'))
  break
 case 'toggleUsb':closeDialog();usbPending=true;$('.usb').outerHTML=usbBtn();send('usb');break
 case 'copy':case 'copyIp':send(k);break
 case 'invite':invite();break
 case 'unlock':dialog('Unlock room?','<p>New players will be able to join with the room code.</p>'+btn('lock','Unlock room','unlock','wide accent'));break
 case 'confirmRotate':dialog('New room code?','<p>The old QR and room code will expire. Players already in the room will stay connected.</p>'+btn('rotate','Generate new code','refresh','wide accent')+btn('close','Cancel','','wide secondary'));break
 case 'help':dialog('How to connect',`<ol class="steps"><li>Connect your phone and PC to the same trusted network.</li><li>Open Synqo on Android. Scan the QR or enter the PC IP and room code.</li><li>Tap <b>Open gamepad</b>, then check <b>Input test</b> before launching your game.</li></ol>${btn(state.locked?'lock':'invite',state.locked?'Unlock room':'Show QR code',state.locked?'unlock':'scan','wide accent')}`);break
 case 'settings':dialog('Hub settings',`<div class="details"><button data-act="copyIp">PC IP <strong>${esc(ip)}</strong>${ic('copy',17)}</button><div>Network port <strong>UDP 38427</strong></div><div>Controller output <strong>Xbox 360</strong></div></div><p>Lock the room once everyone has joined. Changing the code keeps current players connected.</p>${btn('lock',state.locked?'Unlock room':'Lock room',state.locked?'unlock':'lock','wide secondary')}${btn('confirmRotate','Change room code','refresh','wide secondary')}`);break
 case 'player':if(p)dialog('Player '+(i+1),`<div class="profile"><div class="avatar">${portrait(i)}</div><div><h3>${esc(p.name)}</h3><p>${xboxSlot(p)} · ${p.usb?"USB":"Wi-Fi"} · ${esc(p.device)}</p></div></div><div class="metrics" id="details">${stats(p)}</div>${btn('testp:'+i,'Test controller','pad','wide accent')}${btn('remove:'+i,'Disconnect player','','wide danger')}`);break
 case 'close':closeDialog();break
 }
}
function monitor(p){
 const r=p.r,down=[]
 for(const el of $$('.key')){
  const k=el.dataset.key,on=!!(bits[k]&r.buttons||k==='LT'&&r.lt||k==='RT'&&r.rt)
  el.classList.toggle('down',on);if(on)down.push(k)
 }
 for(const k of ['L','R']){
  let x=r[k.toLowerCase()+'x']/32767,y=r[k.toLowerCase()+'y']/32767
  const el=$('.stick.'+k);el.classList.toggle('down',!!(x||y||r.buttons&bits[k]));el.firstElementChild.style.transform='translate('+x*42+'%,'+(-y*42)+'%)'
  if(r.buttons&bits[k])down.push(k+'3')
  if(x||y)down.push(k+' ('+x.toFixed(2)+', '+y.toFixed(2)+')')
 }
 $('.identity span').innerHTML=ic('signal',14)+ping(p)
 $('#readout').textContent=down.join('   ·   ')||'Press buttons or move the sticks on your phone.'
}

chrome.webview.addEventListener('message',e=>{
 const data=e.data
 if('usbEnabled' in data){usbEnabled=data.usbEnabled;usbPending=false;if($('.usb'))$('.usb').outerHTML=usbBtn();if(data.notice)toast(data.notice);return}
 if(data.notice){toast(data.notice);return}
 if(data.address){ip=data.address;qr='<img alt="Synqo pairing" src="data:image/png;base64,'+data.qr+'">';return}
 const prev=state
 state=data
 if(last!==state.rev){
  const keepInvite=activeDialog==='Invite players'&&prev?.pin===state.pin&&!state.locked&&count()<4&&!state.error
  if(!keepInvite)closeDialog()
  last=state.rev;render()
 }else if(page==='lobby'){
  state.players.forEach((p,i)=>{
   const old=prev.players[i]
   if(!p||old&&old.ms===p.ms&&old.power===p.power)return
   if($('#s'+i))$('#s'+i).innerHTML=stats(p)
   if(activeDialog==='Player '+(i+1)&&$('#details'))$('#details').innerHTML=stats(p)
  })
 }else if(state.players[testPlayer])monitor(state.players[testPlayer])
 // The Hub sends each error once, and not every error changes the room.
 if(state.error)toast(state.error)
})
window.addEventListener('keydown',e=>{
 if(e.key==='Escape')closeDialog()
 if(e.key==='Tab'&&activeDialog){
  const items=$$('#overlay button'),first=items[0],last=items.at(-1)
  if(e.shiftKey&&document.activeElement===first){last.focus();e.preventDefault()}
  else if(!e.shiftKey&&document.activeElement===last){first.focus();e.preventDefault()}
 }
})
send('ready')
