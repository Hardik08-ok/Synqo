// Run node pack.cjs in work/native, then this script with playwright-core installed.
const assert=require('node:assert/strict'),path=require('node:path'),url=require('node:url')
const {chromium}=require('playwright-core')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true})
 try{
 const p=await browser.newPage({viewport:{width:390,height:794},hasTouch:true,isMobile:true}),errors=[]
 p.on('pageerror',e=>{console.error(e);errors.push(e)})
 await p.addInitScript(()=>{
  window.zones=[]
  window.Phone={read:k=>localStorage.getItem(k)||'',save:(k,v)=>localStorage.setItem(k,v),controls:s=>{window.zones=JSON.parse(s)},landscape(){},join(){connected(0,'Test',80)}}
 })
 const page=url.pathToFileURL(path.join(__dirname,'../build/assets/index.html')).href
 const click=async a=>{await p.locator('[data-act="'+a+'"]').first().tap({timeout:1800});await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))}
 const shot=name=>p.screenshot({path:path.join(__dirname,name+'.png')})
 const size=async(width,height)=>{await p.setViewportSize({width,height});await p.waitForFunction(w=>innerWidth===w,width,{timeout:2000});await p.evaluate(()=>fit())}
 const canSave=()=>p.locator('[data-act="saveEdit"]').isEnabled()
 const zones=()=>p.evaluate(()=>window.zones)
 const disabled=async()=>assert.deepEqual(await zones(),[])
 const edit=async()=>{await click('options');await click('editLayout');await size(918,496);await disabled()}
 const play=async()=>{await p.fill('#ip','192.168.1.100');await p.fill('#pin','123456');await click('join');await click('play');await size(918,424)}
 const c=await p.context().newCDPSession(p)
 const touch=async(type,x,y)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]})
 const move=async(id,dx,dy)=>{
  const b=await p.locator('[data-part="'+id+'"]').boundingBox()
  const x=b.x+b.width/2,y=b.y+b.height/2
  await touch('touchStart',x,y)
  await touch('touchMove',x+dx,y+dy)
  await p.waitForTimeout(90);await touch('touchEnd')
  await p.waitForFunction(()=>!editor.drag,null,{timeout:1000})
  assert.equal(await p.evaluate(()=>editor.selected),id)
 }
 await p.goto(page);await p.evaluate(()=>document.fonts.ready)
 await click('options');await shot('layout-phone');await click('editLayout');await size(918,496);await disabled()
 await shot('editor')
 assert.equal(await canSave(),true,'standard conflicts')
 await move('A',36,42);await click('bigger');await click('bigger')
 assert.deepEqual(await p.evaluate(()=>editor.draft.A),[36,42,110])
 await shot('layout-edit')
 await click('undoEdit');assert.equal(await p.innerText('#sizeValue'),'105%')
 await click('saveEdit');await size(390,794)
 await p.reload();await play()
 const z=await zones();assert.equal(z.length,16)
 let a=z.find(v=>v[0]===4096)
 assert.ok(Math.abs(a[1]*918-799)<1&&Math.abs(a[2]*424-326)<1&&Math.abs(a[3]*918-39.9)<1)
 console.log('PASS offline edit, resize, undo, save, reload, native hit geometry')
 await edit()
 await move('A',-107,-113);assert.equal(await canSave(),false,'collision')
 await click('undoEdit');assert.equal(await canSave(),true)
 await move('L',-400,0);assert.ok((await p.locator('.stick.L').boundingBox()).x>=11.9)
 await move('Dpad',-27,8);await move('R',0,-13);await move('View',0,8);await move('LT',0,8)
 await disabled();await click('cancelEdit');await size(918,424);await click('close')
 assert.deepEqual(await zones(),z)
 await click('options');await click('swap');await click('editLayout');await size(918,496)
 assert.equal(await canSave(),true,'swapped conflicts')
 assert.deepEqual(await p.evaluate(()=>editor.draft),{})
 await move('R',9,-15);await click('saveEdit');await size(918,424)
 assert.ok((await zones()).find(v=>v[0]===64)[1]*918>300)
 await click('options');await click('swap');await click('done')
 assert.deepEqual(await zones(),z)
 await edit();await click('resetEdit');await click('saveEdit');await size(918,424)
 assert.ok(Math.abs((await zones()).find(v=>v[0]===4096)[1]*918-763)<1)
 console.log('PASS collision guard, bounds, cancel, independent swapped profile, default reset')
 await edit();await size(1000,450)
 await move('B',17,0);await disabled()
 await p.evaluate(()=>dropped('Lost'));await disabled();await click('saveEdit');await size(390,794)
 assert.ok(await p.locator('#pin').isVisible())
 assert.equal(await p.inputValue('#pin'),'','clear old code after disconnect in editor')
 assert.equal(errors.length,0)
 console.log('PASS scaled touch drag, neutral input and saving after disconnection')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})





