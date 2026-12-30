let playerName=Phone.read('name')||'Player',ip=Phone.read('ip'),typed='',mine=-1,players=[],playing=false,busy=false
let fixed=true,stickClicks=true,usb=Phone.read('transport')==='usb'
try{
 const saved=JSON.parse(Phone.read('options')||'null')
 if(Array.isArray(saved)){
  swap=saved[0]===true
  vibe=saved[1]!==false
  if(Number.isInteger(saved[2])&&saved[2]>=50&&saved[2]<=150)sensitivity=saved[2]
  fixed=saved[3]!==false
  stickClicks=saved[4]!==false
 }
}catch(_){/* Use defaults if the preferences are unreadable. */}
let profiles=readProfiles(swap)
function fit(){
 if(editor)scale(918,496,'pad editing')
 else if(playing)scale(918,424,'pad')
 else scale(390,794,'phone')
 syncControls()
}
function render(){
 closeDialog()
 let p=players[mine]
 app.innerHTML=playing?board(mine):`<div class="sky">${horizon()}</div><div class="phonehead">${brand()}${iconButton('options','sliders','Controller settings')}</div>
 <section class="join"><h1>${p?'You’re in!':'Join a room'}</h1><p>${p?(usb?'Connected over USB':'Connected to '+esc(ip)):(usb?'Enable USB in the Hub, then enter its code.':'Scan the QR or enter the details on your PC.')}</p>
 ${p?`<div class="joinedArt">${portrait(mine)}<div class="num">P${mine+1}</div></div><div class="joinedName"><h2>${esc(p.name)}</h2><span id="ping"></span></div>
 ${btn('play','Open gamepad '+ic('arrow'),'','accent wide')}${btn('leave','Leave room','','wide secondary')}<p style="margin-top:24px">${fixed?"Both sticks start at neutral. Drag to move.":"Touch either stick to steer."} ${stickClicks?"Tap the centre for L3 or R3.":""}</p>`:
 `<div class="transport"><button data-act="wireless" aria-pressed="${!usb}">${ic("wifi",16)} Wi-Fi</button><button data-act="usb" aria-pressed="${usb}">${ic("phone",16)} USB</button></div>
 <label class="field" for="name">Player name</label><input class="namefield" id="name" autocomplete="off" maxlength="14" value="${esc(playerName)}" placeholder="Your name">
 <div ${usb?"hidden":""}><label class="field" for="ip">PC IP address</label><input class="namefield" id="ip" autocomplete="off" maxlength="15" inputmode="decimal" value="${esc(ip)}" placeholder="192.168.0.102"></div>
 <label for="pin" class="field">Room code</label><div class="pin"><input id="pin" aria-label="Room code" maxlength="6" inputmode="numeric" autocomplete="off" value="${typed}"><div id="boxes">${boxes()}</div></div>
 <div id="hint" role="status"></div>
 ${btn('join','Join room '+ic('arrow'),'','accent wide')}${btn('scan',usb?'Scan Wi-Fi QR code':'Scan QR code','scan','wide secondary')}`}</section>`
 if(playing)styleBoard(app,profiles.id,swap,profiles.maps[profiles.id])
 fit()
}
function pairing(pending,message){
 busy=pending
 if(!$('#hint'))return
 $('#hint').textContent=message
 for(const b of $$('#app button,#app input'))b.disabled=pending
}
function problem(s){pairing(false,s)}
function join(){
 if(busy||mine>=0)return
 playerName=$('#name').value.trim();ip=$('#ip').value.trim()
 if(!playerName)return problem('Choose a player name first.')
 if(!usb&&!/^([0-9]{1,3}\.){3}[0-9]{1,3}$/.test(ip)||typed.length!==6)return problem(usb?'Enter the six-digit room code.':'Enter the PC IP and six-digit code.')
 document.activeElement.blur();pairing(true,'Connecting…')
 Phone.join(usb?'USB':ip,typed,playerName)
}
function scanned(s){
 if(busy||mine>=0)return
 usb=false
 ;[,ip,typed]=s.split('/')
 render();join()
}
function connected(i,device,power){
 busy=false;mine=i;players[i]={device,power,ms:0,name:playerName}
 Phone.save('transport',usb?'usb':'wifi');if(!usb)Phone.save('ip',ip);Phone.save('name',playerName);render()
}
function ping(ms,power){
 if(mine<0)return
 players[mine].ms=ms;players[mine].power=power
 if(!editor)showPing(ms)
}
function showPing(ms){
 const t=$('.identity span')||$('#ping');if(t)t.innerHTML=ic('signal',14)+(ms?ms+' ms':'Online')
}
function dropped(why){
 const active=mine>=0
 mine=-1;players=[];busy=false;playing=false
 if(active)typed=''
 if(editor){toast('Disconnected · You can still save your layout');return}
 Phone.landscape(false)
 render();if(why)problem(why)
}
function action(a){
 if(editor)return editorAction(a)
 switch(a){
 case 'usb':case 'wireless':usb=a==='usb';render();break
 case 'join':join();break
 case 'scan':document.activeElement.blur();Phone.scan();break
 case 'play':case 'home':playing=a==='play';Phone.landscape(playing);render();break
 case 'full':Phone.toggle();break
 case 'options':controllerOptions();break
 case 'fixed':case 'stickClicks':case 'swap':case 'vibe':{
  const b=$('[data-act="'+a+'"]')
  b.setAttribute('aria-checked',b.getAttribute('aria-checked')!=='true')
  panel.values=readOptions()
  if(a==='swap')drawCards()
  break
 }
 case 'editLayout':panel.values=readOptions();openEditor(panel.values);break
 case 'remap':startRemap();break
 case 'mapReset':panel.maps[panel.id]=defaults(panel.id);panel.source=null;updateMapping();break
 case 'mapBack':controllerOptions(panel);break
 case 'mapSave':saveOptions(panel.values);render();toast('Button mapping saved');break
 case 'done':saveOptions(readOptions());render();break
 case 'leave':Phone.leave();dropped('');break
 case 'close':closeDialog();break
 default:
  if(a.startsWith('preset-')){
   panel.values=readOptions()
   panel.id=a.slice(7)
   updateSelection()
  }else if(a.startsWith('map-'))pickBinding(a.slice(4))
 }
}
function goBack(){if(activeDialog)closeDialog();else if(editor)editorAction('cancelEdit');else if(playing)action('home');else if(mine>=0)action('leave');else Phone.exit()}
document.addEventListener('input',e=>{
 const el=e.target
 if(el.id==='pin'){typed=el.value.replace(/\D/g,'').slice(0,6);el.value=typed;$('#boxes').innerHTML=boxes()}
 if(el.id==='name')playerName=el.value
 if(el.id==='ip')ip=el.value
 if(el.id==='sensitivity')$('output').textContent=el.value+'%'
})
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='pin')join()})
function optionOn(id){return $('[data-act="'+id+'"]').getAttribute('aria-checked')==='true'}
function readOptions(){
 return [panel.id==='ps'?panel.values[0]:optionOn('swap'),optionOn('vibe'),Number($('#sensitivity').value),optionOn('fixed'),optionOn('stickClicks')]
}
function saveOptions(values){
 ;[swap,vibe,sensitivity,fixed,stickClicks]=values
 profiles={id:editor?'custom':panel.id,maps:panel.maps}
 Phone.save('profiles',JSON.stringify(profiles))
 Phone.save('options',JSON.stringify(values))
}
// Publish geometry at layout changes only. Touch processing does not wait on the renderer.
const masks={...bits,LT:65536,RT:131072}
let visuals=[],lastZones=null
function syncControls(){
 const zones=[]
 visuals=[]
 if(playing&&!activeDialog&&!editor){
  for(const el of $$('.key,.stick')){
   const r=el.getBoundingClientRect(),stick=el.dataset.stick,key=stick||el.dataset.key
   const mask=masks[key]
   const output=masks[profiles.maps[profiles.id][key]]
   zones.push([mask,(r.left+r.width/2)/innerWidth,(r.top+r.height/2)/innerHeight,r.width/2/innerWidth,r.height/2/innerHeight,!!stick||el.matches('.abxy .key'),output])
   visuals.push({el,stick,mask})
  }
 }
 const json=JSON.stringify(zones)
 if(lastZones!==json){Phone.controls(json,fixed,stickClicks,vibe,sensitivity);lastZones=json}
}
function paintPad(held,lx,ly,rx,ry){
 for(const {el,stick,mask} of visuals){
  el.classList.toggle('down',!!(held&mask))
  if(!stick)continue
  const x=stick==='L'?lx:rx,y=stick==='L'?ly:ry
  el.firstElementChild.style.transform=x||y?'translate3d('+x*42/32767+'%,'+(-y*42/32767)+'%,0)':''
 }
}
new MutationObserver(syncControls).observe(overlay,{childList:true})
document.addEventListener('contextmenu',e=>e.preventDefault())
render()
