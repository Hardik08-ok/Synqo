const fs=require('fs'),read=f=>fs.readFileSync(f,'utf8')
let fonts=''
for(let [face,n] of [['Space','space-grotesk'],['Manrope','manrope']]){
 fonts+='/*'+read(n+'-LICENSE.txt')+'*/\n@font-face{font-family:'+face+';src:url(data:font/woff2;base64,'+fs.readFileSync(n+'.woff2').toString('base64')+') format("woff2");font-weight:200 800;font-display:swap}\n'
}
const mark=read('mark.svg')
fs.mkdirSync('../build/assets',{recursive:true})
fs.mkdirSync('../build/res/drawable',{recursive:true})
fs.writeFileSync('../build/res/drawable/icon.xml','<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="96dp" android:height="96dp" android:viewportWidth="80" android:viewportHeight="80"><path android:fillColor="#141518" android:pathData="M0 0h80v80H0Z"/><group android:translateX="12" android:translateY="16"><path android:fillColor="#C1FA5B" android:pathData="'+mark.match(/ d="([^"]+)"/)[1]+'"/></group></vector>')
for(const n of ['windows','android']){
 const js='const mark='+JSON.stringify(mark)+';\n'+[read('art.js'),read('common.js'),...(n==='windows'?[read('lookout.js')]:[read('layout.js'),read('profiles.js')]),read(n+'.js')].join('\n')
 new Function(js)
 const html='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><meta http-equiv="Content-Security-Policy" content="default-src \'none\';font-src data:;img-src data:;script-src \'unsafe-inline\';style-src \'unsafe-inline\'"><title>Synqo</title><style>'+fonts+read('design.css')+read('live.css')+read(n+'.css')+'</style></head><body><div id="stage"><div id="frame"><main id="app"></main><div id="overlay"></div><div role="status" id="toast"></div></div></div><script>'+js+'</script></body></html>'
 fs.writeFileSync('../build/'+(n==='windows'?'hub.html':'assets/index.html'),html)
}


