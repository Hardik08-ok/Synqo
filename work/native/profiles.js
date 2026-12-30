// Physical IDs identify positions on the original board. Outputs are Xbox actions.
const profileNames={original:'Synqo Original',ps:'PlayStation',ns:'Nintendo',custom:'Custom'}
const keys=['A','B','X','Y','LB','RB','LT','RT','Up','Down','Left','Right','L','R','View','Menu']
const letters={A:'B',B:'A',X:'Y',Y:'X'}
const psLabels={A:'×',B:'○',X:'□',Y:'△',LB:'L1',RB:'R1',LT:'L2',RT:'R2',View:'Share',Menu:'Options'}
const symbols={A:'<path d="M4 4L20 20M20 4L4 20"/>',B:'<circle cx="12" cy="12" r="9"/>',X:'<rect x="4" y="4" width="16" height="16"/>',Y:'<path d="M12 3L22 20H2Z"/>'}
function faceSymbol(k){
 return '<svg class="faceSymbol" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round">'+symbols[k]+'</svg>'
}
const nsLabels={...letters,LT:'ZL',RT:'ZR',LB:'L',RB:'R',View:'−',Menu:'+'}
const xboxLabel=k=>({L:'L3',R:'R3',Up:'↑',Down:'↓',Left:'←',Right:'→'}[k]||k)
const sourceLabel=(id,k)=>(id==='ps'?psLabels[k]:id==='ns'?nsLabels[k]:null)||xboxLabel(k)
function defaults(id){
 return Object.fromEntries(keys.map(k=>[k,id==='ns'&&letters[k]||k]))
}
function readProfiles(swapped){
 let saved={}
 try{saved=JSON.parse(Phone.read('profiles')||'{}')||{}}catch(_){}
 // Users upgrading with a saved layout keep their exact positions in Custom.
 const legacy=Object.keys(loadLayout(swapped)).length>0
 const id=Object.keys(profileNames).includes(saved.id)?saved.id:legacy?'custom':'original'
 const maps={}
 for(const name of Object.keys(profileNames)){
  const map=saved.maps&&saved.maps[name]
  maps[name]=map&&keys.every(k=>keys.includes(map[k]))&&new Set(keys.map(k=>map[k])).size===keys.length?map:defaults(name)
 }
 return {id,maps}
}
let panel=null
function styleBoard(root,id,swapped,mapping,preview=false){
 const pad=root.querySelector('.board')
 pad.dataset.profile=id
 pad.classList.toggle('swap',id==='ps'||swapped)
 if(id==='custom')applyLayout(loadLayout(swapped),root)
 const standard=defaults(id)
 for(const el of pad.querySelectorAll('.key,.stick')){
  const k=el.dataset.key||el.dataset.stick
  const label=sourceLabel(id,k),dest=mapping[k]
  if(id==='ps'&&symbols[k])el.innerHTML=faceSymbol(k)
  else if((id==='ps'&&psLabels[k])||(id==='ns'&&nsLabels[k]))el.textContent=label
  el.setAttribute('aria-label',label+' sends Xbox '+xboxLabel(dest))
  if(!preview&&dest!==standard[k]){
   const badge=document.createElement('span')
   badge.className='outputBadge'
   badge.textContent=xboxLabel(dest)
   el.appendChild(badge)
  }
 }
}
function profileCards(){
 return '<div class="cards">'+Object.entries(profileNames).map(([id,name])=>
  '<button class="profileCard" data-act="preset-'+id+'" aria-label="'+name+'"><span class="mini" aria-hidden="true" inert></span><span class="cardLabel">'+name+'<i>'+ic('check',13)+'</i></span></button>'
 ).join('')+'</div>'
}
function drawCards(){
 const swapped=optionOn('swap')
 for(const [id,name] of Object.entries(profileNames)){
  const card=$('[data-act="preset-'+id+'"]')
  card.setAttribute('aria-pressed',panel.id===id)
  const root=card.querySelector('.mini')
  // Use the same board and custom positions as gameplay, without nested buttons.
  root.innerHTML=board(0,false,{name:'',ms:0}).replace(/<button /g,'<span ').replace(/<\/button>/g,'</span>')
  root.querySelector('.identity').replaceChildren()
  root.querySelector('.padtools').remove()
  styleBoard(root,id,swapped,panel.maps[id],true)
  const canvas=root.querySelector('.board')
  canvas.style.transform='translate(-50%,-50%) scale('+Math.min(root.clientWidth/918,root.clientHeight/424)+')'
 }
 updateSelection()
}
function updateSelection(){
 for(const c of $$('.profileCard'))c.setAttribute('aria-pressed',c.dataset.act==='preset-'+panel.id)
 const toggle=$('[data-act="swap"]')
 toggle.disabled=panel.id==='ps'
 toggle.firstChild.nodeValue=toggle.disabled?'Symmetric sticks':'Swap left stick & D-pad'
 toggle.setAttribute('aria-checked',toggle.disabled||panel.values[0])
}
function controllerOptions(previous){
 panel=previous||{id:profiles.id,maps:JSON.parse(JSON.stringify(profiles.maps)),values:[swap,vibe,sensitivity,fixed,stickClicks]}
 const v=panel.values
 dialog('Controller',
  '<div class="configGrid"><div>'+profileCards()+'<div class="profileActions">'+
  btn('editLayout','Edit custom','sliders','secondary')+btn('remap','Remap buttons','','secondary')+'</div></div>'+
  '<div class="preferences">'+setting('fixed','Fixed sticks · drag to move',v[3])+setting('stickClicks','Tap centre for L3 / R3',v[4])+
  setting('swap','Swap left stick & D-pad',v[0])+setting('vibe','Touch vibration',v[1])+
  '<label class="sensitivity">Stick sensitivity <output>'+v[2]+'%</output></label><input id="sensitivity" aria-label="Stick sensitivity" type="range" min="50" max="150" step="5" value="'+v[2]+'">'+
  btn('done','Done','','wide accent')+'</div></div>','opts profileOptions')
 drawCards()
}
function startRemap(){
 panel.values=readOptions()
 panel.source=null
 const id=panel.id
 dialog('Remap buttons',
  '<div class="mapLead"><b>'+profileNames[id]+'</b> · Phone → Xbox</div>'+
  '<div class="mapHint" role="status"></div><div class="mapGrid">'+
  keys.map(k=>'<button class="binding" data-act="map-'+k+'"><b>'+(id==='ps'&&symbols[k]?faceSymbol(k):sourceLabel(id,k))+'</b>'+ic('arrow',13)+'<span></span></button>').join('')+
  '</div><div class="mapFooter">'+btn('mapBack','Layouts','back','plain')+btn('mapReset','Reset','','secondary')+btn('mapSave','Save','check','accent')+'</div>','mapDialog')
 updateMapping()
}
function updateMapping(){
 const {id,maps,source}=panel,map=maps[id],base=defaults(id)
 for(const k of keys){
  const b=$('[data-act="map-'+k+'"]')
  b.lastElementChild.textContent=xboxLabel(map[k])
  b.setAttribute('aria-pressed',source===k)
  b.setAttribute('aria-label',sourceLabel(id,k)+' sends Xbox '+xboxLabel(map[k]))
  b.classList.toggle('changed',map[k]!==base[k])
 }
 $('.mapHint').textContent=source?'Tap another button to swap with '+sourceLabel(id,source)+'.':panel.values[4]?'Tap two buttons to swap their Xbox actions.':'Tap two buttons to swap. Stick taps are off.'
 $('[data-act="mapReset"]').disabled=keys.every(k=>map[k]===base[k])
}
function pickBinding(k){
 const src=panel.source,map=panel.maps[panel.id]
 if(src){
  const previous=map[src]
  map[src]=map[k]
  map[k]=previous
  panel.source=null
 }else panel.source=k
 updateMapping()
}
