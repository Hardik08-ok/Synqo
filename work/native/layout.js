// Positions are offsets in the same 918 by 424 space as the live gamepad.
// A D-pad moves as one piece so its directional hit areas stay aligned.
let editor=null
const layoutKey=swapped=>swapped?'layoutSwap':'layout'
const controlName=id=>({L:'Left stick',R:'Right stick',Dpad:'D-pad',View:'View',Menu:'Menu'}[id]||id)
function loadLayout(swapped){
 try{
  const data=JSON.parse(Phone.read(layoutKey(swapped))||'{}')
  const result={}
  for(const [k,v] of Object.entries(data)){
   if(Array.isArray(v)&&v.length===3&&v.every(Number.isFinite)&&Math.abs(v[0])<918&&Math.abs(v[1])<424&&v[2]>=70&&v[2]<=150)result[k]=v
  }
  return result
 }catch(_){return {}}
}
function placeControl(el,v){
 el.style.transform=v?'translate('+v[0]+'px,'+v[1]+'px) scale('+v[2]/100+')':''
}
function applyLayout(data,root=app){
 for(const el of root.querySelectorAll('.stick,.dpad,.shoulder,.abxy .key,.aux')){
  const id=el.dataset.stick||el.dataset.key||'Dpad'
  el.dataset.part=id
  placeControl(el,data[id])
 }
}
function openEditor(options){
 const swapped=options[0],draft=loadLayout(swapped)
 editor={draft,options,selected:'L',history:[],drag:null}
 closeDialog()
 if(!playing)Phone.landscape(true)
 const preview=players[mine]||{name:playerName||'Player',ms:0}
 app.innerHTML='<div class="layoutBar">'+
  btn('cancelEdit','Cancel','','plain')+
  '<div class="editorTitle"><b>Edit layout</b><span>Drag controls to move</span></div>'+
  '<div class="sizeTool"><b id="partName"></b><button data-act="smaller" aria-label="Make smaller">−</button><output id="sizeValue"></output><button data-act="bigger" aria-label="Make larger">+</button></div>'+
  btn('undoEdit','Undo','','plain')+btn('resetEdit','Reset','refresh','secondary')+btn('saveEdit','Save','check','accent')+
  '</div>'+board(Math.max(0,mine),false,preview)
 const canvas=$('.board')
 canvas.classList.toggle('swap',swapped)
 canvas.querySelector('.identity').innerHTML='<div class="editorBadge">'+ic('pad',19)+(swapped?'Swapped':'Standard')+' · Preview</div>'
 for(const el of $$('.padtools button'))el.disabled=true
 fit()
 applyLayout({})
 editor.parts=new Map($$('[data-part]').map(el=>[el.dataset.part,el]))
 // Measure before applying transforms. These bounds are independent of phone density.
 editor.bounds=new Map()
 const box=canvas.getBoundingClientRect(),s=box.width/918
 for(const [id,el] of editor.parts){
  const b=el.getBoundingClientRect()
  editor.bounds.set(id,[(b.left+b.width/2-box.left)/s,(b.top+b.height/2-box.top)/s,b.width/2/s,b.height/2/s])
 }
 applyLayout(draft)
 for(const [id,el] of editor.parts){
  el.addEventListener('pointerdown',e=>beginDrag(e,id,el))
  el.addEventListener('pointermove',movePart)
  el.addEventListener('pointerup',endDrag)
  el.addEventListener('pointercancel',cancelDrag)
  el.addEventListener('lostpointercapture',cancelDrag)
 }
 updateEditor()
}
function beginDrag(e,id,el){
 if(!editor||editor.drag||e.button!==0)return
 e.preventDefault()
 editor.selected=id
 el.setPointerCapture(e.pointerId)
 const [x,y,z]=editor.draft[id]||[0,0,100]
 editor.drag={id,pointer:e.pointerId,x,y,z,px:e.clientX,py:e.clientY,scale:$('.board').getBoundingClientRect().width/918,before:JSON.stringify(editor.draft)}
 updateEditor()
}
function positionPart(x,y,z){
 const {selected:id,bounds,draft,parts}=editor
 const [cx,cy,rx,ry]=bounds.get(id)
 const clamp=(v,min,max)=>Math.max(Math.ceil(min),Math.min(Math.floor(max),Math.round(v)))
 x=clamp(x,12+rx*z/100-cx,906-rx*z/100-cx)
 y=clamp(y,12+ry*z/100-cy,412-ry*z/100-cy)
 if(x===0&&y===0&&z===100)delete draft[id]
 else draft[id]=[x,y,z]
 placeControl(parts.get(id),draft[id])
}
function movePart(e){
 const d=editor&&editor.drag
 if(!d||e.pointerId!==d.pointer)return
 positionPart(d.x+(e.clientX-d.px)/d.scale,d.y+(e.clientY-d.py)/d.scale,d.z)
}
function endDrag(e){
 const d=editor&&editor.drag
 if(!d||e.pointerId!==d.pointer)return
 movePart(e)
 editor.drag=null
 remember(d.before)
}
function cancelDrag(e){
 const d=editor&&editor.drag
 if(!d||e.pointerId!==d.pointer)return
 editor.drag=null
 restoreDraft(d.before)
}
function restoreDraft(value){
 editor.draft=JSON.parse(value)
 applyLayout(editor.draft)
 updateEditor()
}
function remember(before){
 if(before!==JSON.stringify(editor.draft)){
  editor.history.push(before)
  if(editor.history.length>40)editor.history.shift()
 }
 updateEditor()
}
function hitShapes(){
 const boardBox=$('.board').getBoundingClientRect(),scale=boardBox.width/918
 const shapes=[]
 function add(el,id,inset=0,round=false){
  const b=el.getBoundingClientRect()
  shapes.push({id,x:(b.left+b.width/2-boardBox.left)/scale,y:(b.top+b.height/2-boardBox.top)/scale,w:b.width/(2*scale)-inset,h:b.height/(2*scale)-inset,round})
 }
 for(const [id,el] of editor.parts){
  if(id==='Dpad')for(const k of el.querySelectorAll('.key'))add(k,id)
  else add(el,id,0,el.matches('.stick,.abxy .key'))
 }
 // Leave space for the live player's name, the logo and the bottom toolbar.
 shapes.push({id:'Header',x:459,y:52,w:135,h:20})
 add($('.stamp'),'Logo')
 for(const b of $$('.padtools button'))add(b,'Toolbar',10)
 return shapes
}
function touches(a,b){
 const x=Math.abs(a.x-b.x),y=Math.abs(a.y-b.y)
 if(a.round&&b.round)return Math.hypot(x,y)<a.w+b.w
 if(!a.round&&!b.round)return x<a.w+b.w&&y<a.h+b.h
 const [c,r]=a.round?[a,b]:[b,a]
 return Math.hypot(Math.max(0,x-r.w),Math.max(0,y-r.h))<c.w
}
function updateEditor(){
 const {parts,draft,selected,history}=editor
 const size=draft[selected]?draft[selected][2]:100
 $('#partName').textContent=controlName(selected)
 $('#sizeValue').textContent=size+'%'
 $('[data-act="smaller"]').disabled=size<=70
 $('[data-act="bigger"]').disabled=size>=150
 $('[data-act="undoEdit"]').disabled=!history.length
 $('[data-act="resetEdit"]').disabled=!Object.keys(draft).length
 const boxes=hitShapes(),conflicts=new Set()
 for(let i=0;i<boxes.length;i++){
  for(const b of boxes.slice(i+1)){
   const a=boxes[i]
   if(a.id!==b.id&&touches(a,b)){conflicts.add(a.id);conflicts.add(b.id)}
  }
 }
 for(const [id,el] of parts){
  el.classList.toggle('picked',selected===id)
  el.classList.toggle('collision',conflicts.has(id))
 }
 $('.editorTitle span').textContent=conflicts.size?'Separate red controls':'Drag controls to move'
 $('.editorTitle').classList.toggle('warning',!!conflicts.size)
 $('[data-act="saveEdit"]').disabled=!!conflicts.size
}
function editorAction(a){
 const {draft,selected,history,options,drag}=editor
 if(drag)return
 const before=JSON.stringify(draft)
 switch(a){
 case 'smaller':case 'bigger':{
  const [x,y,z]=draft[selected]||[0,0,100]
  positionPart(x,y,Math.max(70,Math.min(150,z+(a==='smaller'?-5:5))))
  remember(before);break
 }
 case 'undoEdit':if(history.length)restoreDraft(history.pop());break
 case 'resetEdit':restoreDraft('{}');remember(before);break
 case 'saveEdit':case 'cancelEdit':{
  const save=a==='saveEdit'
  if(save){
   if($('[data-act="saveEdit"]').disabled)return
   Phone.save(layoutKey(options[0]),before)
   saveOptions(options)
  }
  editor=null
  if(!playing)Phone.landscape(false)
  render()
  if(save)toast('Layout saved')
  else controllerOptions(panel)
  break
 }
 }
}
