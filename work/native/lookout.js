// The Windows pairing panel is a single scalable panorama, drawn once per room state.
function lookout(night){
 const sky=night?['#afa7f7','#a5a8e9','#ffe1c9','#6f74ab','#474c7e','#30345e','#202338','#161622']:
 ['#c0fa60','#d0ff7d','#f4ffa9','#a2cd64','#698f4f','#3d623e','#233b2f','#111e1b']
 let seed=342
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 // Fractured silhouettes, with an extra layer for the sunlit side of the peaks.
 function range(pts,color,rough=4){
  let path='M'+pts[0].join(' ')
  for(let i=1;i<pts.length;i++){
   const [x,y]=pts[i-1],[x2,y2]=pts[i],n=Math.ceil((x2-x)/2.4)
   for(let j=1;j<=n;j++)path+='L'+(x+(x2-x)*j/n).toFixed(1)+' '+(y+(y2-y)*j/n+(rand()-.5)*rough).toFixed(1)
  }
  return '<path d="'+path+'V462H-5Z" fill="'+color+'"/>'
 }
 function trees(x1,x2,y1,y2,height,tint){
  const n=Math.floor((x2-x1)/4)
  return '<g fill="'+tint+'">'+Array.from({length:n},(_,i)=>{
   const f=i/n,h=(height*(0.25+rand()*.78)).toFixed(1)
   return `<use href="#fir" transform="translate(${(x1+(x2-x1)*f+rand()*3).toFixed(1)} ${(y1+(y2-y1)*f+rand()*5).toFixed(1)}) scale(${h/100})"/>`
  }).join('')+'</g>'
 }
 const flare=night?'#ffe6ce':'#ffffd1',dark=sky[7]
 return `<svg viewBox="0 0 480 460" preserveAspectRatio="none" aria-hidden="true" class="lookout">
 <defs>
 <linearGradient id="air" x1="0" x2=".08" y1=".15" y2=".78"><stop stop-color="${sky[0]}"/><stop offset=".58" stop-color="${sky[1]}"/><stop offset="1" stop-color="${sky[2]}"/></linearGradient>
 <pattern id="shade" patternUnits="userSpaceOnUse" width="4" height="4" patternTransform="rotate(32)"><path d="M0 0v4" stroke="${dark}" stroke-width="1" opacity=".36"/></pattern>
 <path id="fir" d="M-2 0v-7l-16 3 10-11-8 1 8-8-6 1 8-12-6 3 7-13-6 3 8-15-5 2 6-15-4 2 4-12-2 1 4-23 4 23-2-1 4 12-4-2 6 15-5-2 8 15-6-3 7 13-6-3 8 12-6-1 8 8-8-1 10 11-16-3v7Z"/>
 <filter id="print"><feTurbulence type="fractalNoise" baseFrequency=".75" numOctaves="3" stitchTiles="stitch"/></filter>
 </defs>
 <path d="M0 0h480v460H0z" fill="url(#air)"/>
 <circle cx="345" cy="269" r="74" fill="${flare}"/>
 <circle cx="345" cy="269" r="86" stroke="${flare}" opacity=".75" fill="none"/>
 <g fill="${flare}" opacity=".77"><path d="M0 214h57l29 5 49 2 33 3H0zm480 26h-57l-7 3-55 2 23 2-82 3h178zm-480 5h99l-40 3H0zm103 11h130l-38 3-21 3z"/><path d="M218 201h62l-24 2zM391 176h89v7Z"/></g>
 ${star(147,196,6,dark)}${star(161,184,3,dark)}${star(443,205,5,dark)}
 <g fill="${dark}"><path d="M308 254q8-3 12 0 6-10 17-10-12 5-15 15-6-5-14-5m32-21q6-4 10 0 5-6 12-6-8 4-11 10-4-4-11-4m13 27q6-2 8 0 4-6 10-6-5 3-9 10-3-4-9-4"/></g>
 ${range([[-5,243],[28,258],[70,238],[117,285],[151,273],[204,299],[244,277],[317,316],[368,289],[397,301],[449,256],[485,272]],sky[3],6)}
 <path d="m-4 236 37 35 10 20 75 34 43 39H0zM449 256l-41 60 14-9-38 62h96V272Z" fill="url(#shade)"/>
 ${range([[-5,264],[40,281],[86,303],[122,300],[166,324],[200,320],[256,330],[290,348],[340,332],[398,318],[436,288],[484,276]],sky[4],5)}
 <path d="m484 286-38 8-47 36 35-14-55 54h103z" fill="url(#shade)"/>
 ${trees(0,125,309,347,38,sky[5])}
 ${trees(299,482,380,300,37,sky[5])}
 ${range([[-5,299],[43,319],[87,327],[142,351],[207,375],[282,390],[350,353],[426,326],[484,290]],sky[5],5)}
 ${trees(340,482,384,340,53,sky[6])}
 ${range([[-5,356],[82,343],[154,315],[203,305],[254,354],[301,377],[330,393],[429,348],[485,340]],sky[6],5)}
 <g fill="${dark}" stroke-linejoin="round">
 <path d="m211 244 2-93h3l-1 94z"/><circle cx="214.5" cy="152" r="3.3"/>
 <path d="M215 160c27-13 48 21 85 4l-13 22 11 17c-37 13-56-17-83-3z"/>
 <g transform="translate(236 164) rotate(10) scale(.57)">${mark.replace('<svg ','<svg width="56" height="48" ')}</g>
 <path d="M181 304l16-64h34l16 64h-6l-14-59h-26l-14 59Z"/>
 <path fill="none" stroke="${dark}" stroke-width="3.2" d="m192 264 46 25h-48l44-25zm15 0v31m12-31v31m-13-5 12 0m-12-6h12m-12-6h12m-12-6h12"/>
 <path d="M183 239h60v7h-60zM193 217h41v22h-41zM179 218l34-14 33 14v2h-67zM186 246l8 10v-12zm55 0-8 10v-12z"/>
 <path stroke="${dark}" fill="none" stroke-width="2" d="M184 240v-10h58v10m-54-10v10m51-10v10"/>
 <path fill="${sky[1]}" d="M197 222h9v6h-9zm12 0h9v6h-9zm12 0h9v6h-9z"/>
 <path d="m164 310 8-23 13-2 5 5 18-2 17 3h22l6 7 11-2 5 11-43 12-50 5z"/>
 </g>
 ${trees(85,165,356,308,53,dark)}${trees(259,310,344,368,37,dark)}
 ${range([[-5,366],[64,374],[109,335],[150,324],[173,297],[223,295],[268,306],[283,324],[300,355],[336,379],[376,396],[415,379],[485,365]],dark,6)}
 <path d="m224 298 39 12-12 4 24 24-6-18 13 10-10-18zm27 29 32 32-9-5 14 17-28-24 4 11-24-28 19 12zM152 329l22-25 13-4-19 16 4-1-14 12Z" fill="${sky[5]}" opacity=".86"/>
 ${trees(-4,90,402,394,120,dark)}${trees(384,492,407,388,118,dark)}
 <g fill="${dark}"><use href="#fir" transform="translate(20 395) scale(1.67)"/><use href="#fir" transform="translate(463 401) scale(1.54)"/><use href="#fir" transform="translate(433 408) scale(1.16)"/></g>
 <path d="M0 0h480v460H0z" filter="url(#print)" opacity=".13" style="mix-blend-mode:multiply"/>
 </svg>`
}
