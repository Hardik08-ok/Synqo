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
 await p.goto(page)
 const fits=async()=>assert.ok(await p.evaluate(()=>{let d=document.querySelector('.dialog');return d.scrollHeight<=d.clientHeight+1&&d.scrollWidth<=d.clientWidth+1}),'dialog clips')
 const expectOutput=async(from,to)=>assert.equal((await zones()).find(z=>z[0]===from)[6],to)
 const choose=async id=>{await click('options');await disabled();await click('preset-'+id);await click('done')}
 await click('options');await fits()
 assert.equal(await p.locator('.profileCard').count(),4)
 assert.equal(await p.getAttribute('[data-act="preset-original"]','aria-pressed'),'true')
 await click('preset-ps');await click('remap');await fits();await shot('ps-map-phone')
 await click('map-A');await click('map-RT');await click('mapSave')
 await p.reload();await play()
 await expectOutput(4096,131072);await expectOutput(131072,4096)
 let sticks=(await zones()).filter(z=>z[0]===64||z[0]===128)
 assert.equal(sticks[0][2],sticks[1][2])
 await shot('ps-remapped')
 await click('options');await fits();await click('remap');await fits();await shot('ps-map-pad')
 await click('mapReset');await click('close')
 await expectOutput(4096,131072)
 await click('options');await click('remap');await click('mapReset');await click('mapSave')
 await expectOutput(4096,4096)
 await choose('ns')
 await expectOutput(4096,8192);await expectOutput(8192,4096)
 await expectOutput(16384,32768);await expectOutput(32768,16384)
 await shot('ns')
 await click('options');await click('remap');await click('map-L');await click('map-Up')
 await click('mapBack');await click('done')
 await expectOutput(64,1);await expectOutput(1,64)
 await choose('original')
 let original=await zones()
 assert.equal(original.length,16)
 for(const z of original)assert.equal(z[0],z[6])
 await choose('ns');await expectOutput(64,1)
 await choose('custom');await expectOutput(64,64)
 await p.evaluate(()=>{localStorage.removeItem('profiles');localStorage.setItem('layout',JSON.stringify({B:[-4,20,85]}))})
 await p.reload();await size(390,794);await play()
 assert.equal(await p.getAttribute('#app .board','data-profile'),'custom')
 assert.ok(Math.abs((await zones()).find(z=>z[0]===8192)[2]*424-233)<1)
 await choose('original');assert.deepEqual(await zones(),original)
 await size(390,794)
 await p.evaluate(()=>{localStorage.setItem('transport','usb')})
 await p.reload()
 const result=await p.evaluate(()=>{
  let address
  Phone.join=ip=>{address=ip}
  scanned('SYNQO1/192.168.1.100/123456')
  const locked=document.querySelector('[data-act="options"]').disabled
  dropped('Try again')
  return {address,locked,retry:!document.querySelector('[data-act="join"]').disabled}
 })
 assert.deepEqual(result,{address:'192.168.1.100',locked:true,retry:true})
 await p.evaluate(()=>localStorage.setItem('options','{'))
 await p.reload()
 assert.equal(await p.locator('#pin').count(),1,'bad preferences must not block startup')
 await p.evaluate(()=>localStorage.setItem('options','[true,false,85]'))
 await p.reload()
 assert.deepEqual(await p.evaluate(()=>[swap,vibe,sensitivity,fixed,stickClicks]),[true,false,85,true,true])
 assert.equal(errors.length,0)
 console.log('PASS cards, 16 actions, symmetry, Nintendo labels, trigger remap, per-layout save, cancel, reset, edited layout upgrade')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

