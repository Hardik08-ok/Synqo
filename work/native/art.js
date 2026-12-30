const glyphs={
 windows:'<path fill="currentColor" stroke="none" d="M2 2h9v9H2zm11 0h9v9h-9zM2 13h9v9H2zm11 0h9v9h-9z"/>',
 phone:'<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M11 18.7h2"/>',
 pad:'<path d="M8 5h8q4.2 0 5 5l1.4 7q.3 4.8-4 2l-3.1-3H8.7l-3.1 3q-4.3 2.8-4-2L3 10q.8-5 5-5Z"/><path d="M6 10.5h4M8 8.5v4m7-1h.2M18 9h.2"/>',
 wifi:'<path d="M2 8a16 16 0 0 1 20 0M5.5 12a10 10 0 0 1 13 0m-9.5 4a5 5 0 0 1 6 0M12 20h.01"/>',
 gear:'<path d="m10 2-.6 2.4-2 .99L5 4.7 2.7 8.5l1.8 1.8v3.4l-1.8 1.8L5 19.3l2.4-.69 2 .99.6 2.4h4l.6-2.4 2-.99 2.4.69 2.3-3.8-1.8-1.8v-3.4l1.8-1.8L19 4.7l-2.4.69-2-.99L14 2Z"/><circle cx="12" cy="12" r="3.3"/>',
 copy:'<rect x="8" y="8" width="13" height="13" rx="3"/><path d="M15 5q0-2-2-2H5q-2 0-2 2v8q0 2 2 2"/>',
 unlock:'<rect x="4.5" y="10" width="15" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8-1M12 15v2"/>',
 lock:'<rect x="4.5" y="10" width="15" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 15v2"/>',
 dots:'<path stroke-width="3.1" d="M12 5h.01M12 12h.01M12 19h.01"/>',
 battery:'<rect x="1" y="7" width="19" height="10" rx="2"/><path d="M23 11v2"/><path fill="currentColor" stroke="none" d="M3.5 9.5h12v5h-12z"/>',
 plus:'<path d="M5 12h14M12 5v14"/>',close:'<path d="m6 6 12 12M6 18 18 6"/>',
 back:'<path d="M21 12H3m8-8-8 8 8 8"/>',arrow:'<path d="M3 12h18m-8-8 8 8-8 8"/>',
 check:'<path d="m4 12 5 5L20 6"/>',refresh:'<path d="M3 4v6h6M3 10a9 9 0 1 1 2 8"/>',
 scan:'<path d="M3 9V5q0-2 2-2h4m6 0h4q2 0 2 2v4M3 15v4q0 2 2 2h4m6 0h4q2 0 2-2v-4M3 12h18"/>',
 wave:'<path d="M1 12h5l3-8 5 16 3-8h6"/>',
 lobby:'<rect x="3" y="3" width="7" height="7" rx="1.6"/><rect x="14" y="3" width="7" height="7" rx="1.6"/><rect x="3" y="14" width="7" height="7" rx="1.6"/><rect x="14" y="14" width="7" height="7" rx="1.6"/>',
 menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',view:'<rect x="8" y="8" width="13" height="11" rx="2"/><path d="M15 5H3v10h2"/>',
 sliders:'<path d="M3 7h5m4 0h9M3 17h10m4 0h4"/><circle cx="10" cy="7" r="2"/><circle cx="15" cy="17" r="2"/>',
 up:'<path d="m6 15 6-6 6 6"/>',expand:'<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
 signal:'<path stroke-width="3" d="M4 19v-2m5 2v-6m5 6V9m5 10V5"/>'
}
function ic(k,s=20){return '<svg aria-hidden="true" width="'+s+'" height="'+s+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.85">'+glyphs[k]+'</svg>'}
const ink='#131419',paper='#fff9df',lime='#c1fa5b'
function star(x,y,r,c=paper){return `<path transform="translate(${x} ${y}) scale(${r/10})" fill="${c}" d="M0-11Q1-1 9 0 1 1 0 11-1 1-9 0-1-1 0-11"/>`}
let serial=0
function horizon(){
 const n='sc'+serial++
 let seed=7891,r=()=>((seed=seed*16807%2147483647)/2147483647)
 const row=(y,color,amp,start,end)=>{let path='M'+start+' 260'
 for(let x=start;x<=end;x+=3)path+=' L'+x+' '+(y+amp*(Math.sin(x*.021)+.6*Math.cos(x*.037)+.23*Math.cos(x*.113)+.13*r())).toFixed(1)
 return '<path fill="'+color+'" d="'+path+'V260Z"/>'}
 function pines(x1,x2,y,h){
 let a=''
 for(let x=x1;x<x2;x+=4){
 let hi=(.16+r()*.84)*h*(1-.65*Math.sin((x-x1)/(x2-x1)*3.14))
 a+=`<path transform="translate(${x} ${y+9*Math.cos(x*.034)}) scale(${hi/100})" d="M0-100l-10 40 5-3-10 27 7-2-12 31 13-4L-18 5h36L7-11l13 4-12-31 7 2L5-63l5 3Z"/>`
 }return '<g fill="#111817">'+a+'</g>'}
 return `<svg class="scenery" viewBox="0 0 1060 244" preserveAspectRatio="none" aria-hidden="true"><defs>
 <linearGradient id="${n}sky" x2="0" y2="1"><stop stop-color="#19272b"/><stop offset=".48" stop-color="#516849"/><stop offset=".78" stop-color="#bce975"/><stop offset="1" stop-color="#ddff9b"/></linearGradient>
 <linearGradient id="${n}fade"><stop stop-color="#1b211e"/><stop offset=".2" stop-color="#1b211e" stop-opacity=".96"/><stop offset=".53" stop-color="#18211f" stop-opacity="0"/></linearGradient>
 <linearGradient id="${n}sun" x2=".12" y2="1"><stop stop-color="#edffad"/><stop offset=".58" stop-color="#c3fa61"/><stop offset="1" stop-color="#83a854"/></linearGradient>
 <radialGradient id="${n}glow"><stop stop-color="#bafb60" stop-opacity=".48"/><stop offset="1" stop-color="#c6ff5f" stop-opacity="0"/></radialGradient></defs>
 <path fill="url(#${n}sky)" d="M0 0h1060v244H0z"/><ellipse cx="665" cy="117" rx="256" ry="208" fill="url(#${n}glow)"/>
 ${Array.from({length:114},()=>`<circle cx="${r()*1060}" cy="${r()*152}" fill="#f6ffd5" opacity="${r()}" r="${r()+.24}"/>`).join('')}
 <g transform="rotate(-18 671 132)" fill="none" stroke="#d6ff94"><ellipse cx="671" cy="132" rx="247" ry="34" opacity=".62"/><ellipse cx="671" cy="132" rx="264" ry="41" opacity=".28"/><circle cx="499" cy="107" r="4.5" fill="#e7ffb9"/></g>
 <circle cx="670" cy="143" r="102" fill="url(#${n}sun)"/>
 <path fill="none" stroke="#ffffdf" stroke-width="1.4" d="M437 208c72 10 388-97 446-161" opacity=".75"/>
 <path fill="#f3ffd2" opacity=".37" d="m417 123 130-4 44 3zm274-10 132-6 39 5zm-16 7 96-3-18 3zm-239-29 47-3 20 3z"/>
 ${star(544,53,7)}${star(798,31,5)}${star(440,111,4)}${star(749,87,5,'white')}
 <path d="m448 74 91-53-87 56z" fill="#deffab" opacity=".58"/>${star(449,76,4)}
 ${row(166,'#819d5e',16,0,1065)}
 <path fill="#556b46" d="M0 245V81l329 36 64 43 108-23 36 6 34 22 22-3 68 35 109-49 27-21 16 3 67-48 180 10v153Z"/>
 ${row(193,'#354c39',19,0,1065)}
 <path fill="#22362c" d="M0 244V80l384 55 84 11 45 29 60 17 45 26 49 2 60-23 30-2 44-20 39 2 99-78 121 5v140Z"/>
 <path fill="#111817" d="M0 244V173l398 5 85 15 52 4 19 10 71 8 61 17 64-12 45-22 96-8 169-77v131Z"/>
 ${pines(360,546,198,75)}${pines(782,1062,200,100)}
 <path fill="#111817" d="m356 243 31-61 98 21 38 4 33 19 25-4 31 6 43 16zm324 1 57-18 33-3 27-22 111-12 78-43 74 46v52z"/>
 <g fill="#101716"><path d="m603 218 6-43h5l7 43zm-4-43 13-9 14 9zm2 2h22v4h-22zM610 167v-10h2v10z"/><path fill="#cbfa75" d="M605 174h14v3h-14z"/><path d="m615 217 22-5 24 4 10 8-16 8-28-4z"/></g>
 <path fill="url(#${n}fade)" d="M0 0h1060v244H0z"/></svg>`
}
const tones=['#91b4ff','#ff965d','#bea1fc','#f8ce60']
function portrait(i){
 const b=tones[i],d=ink,w=paper
 const eyes=(x,y)=>`<g fill="${w}" stroke="${d}" stroke-width="3.5"><ellipse cx="${x-17}" cy="${y}" rx="16" ry="21"/><ellipse cx="${x+16}" cy="${y}" rx="16" ry="21"/></g><g fill="${d}"><ellipse cx="${x-12}" cy="${y+2}" rx="7" ry="12"/><ellipse cx="${x+21}" cy="${y+2}" rx="7" ry="12"/></g>`
 let chars=[
 `<g transform="rotate(-8 128 80)" stroke="${d}" stroke-width="4" stroke-linejoin="round">
 <path fill="#4776e8" d="M57 158q3-42 40-49h59q40 9 44 49"/>
 <path fill="${d}" d="M67 89Q64 54 79 20q4-11 39 18 18-4 34 1 36-30 38-14l-3 60q10 45-52 45T67 89Z"/>
 <path fill="#7d9ff4" stroke="none" d="m79 56 5-27 19 17zm83-9 20-15-3 28z"/>
 ${eyes(133,80)}
 <path stroke="${w}" stroke-width="3" fill="none" d="M125 108q6 8 12-1 7 8 13-2"/>
 <path fill="#d2e4ff" d="M61 81q-3-61 64-61t68 66h-8q-1-55-60-55T69 81z"/>
 <rect x="179" y="71" width="20" height="39" rx="9" fill="#6594ef"/><rect x="52" y="68" width="24" height="42" rx="10" fill="#6898f9"/><rect x="48" y="74" width="16" height="29" rx="7" fill="#dfedff"/><path d="M64 110q7 11 34 7" fill="none"/><rect x="94" y="112" width="18" height="9" rx="4" fill="#e5f2ff"/>
 </g>`,
 `<g transform="rotate(9 125 85)" stroke="${d}" stroke-width="4" stroke-linejoin="round">
 <path fill="#ffedc8" d="M63 156q-4-22 16-45l-18-6 10-12-11-3 12-12-7-7 10-7Q42 46 64 20q1 24 26 22 15-11 29-11l-5-15 17 12 11-17 2 21 15 6q26 4 28-22 21 27-9 44l13 9-9 8 10 10-9 6 12 14-16 5q22 23 17 44Z"/>
 <path fill="#f9763e" d="M76 61Q44 48 64 20q2 23 28 22zm83-23q26 4 28-22 19 31-9 44Z"/>
 <rect x="76" y="53" width="97" height="54" rx="26" fill="${d}"/>
 <circle cx="120" cy="80" r="23" fill="white"/><circle cx="114" cy="80" r="12" fill="${d}"/><circle cx="118" cy="76" r="4" stroke="none" fill="white"/>
 <path d="M95 112q23 24 53 0" fill="none"/><path d="M104 118l2 12 10-8" fill="white" stroke-width="3"/>
 <path stroke-width="3" d="M68 138q59 12 118-6" fill="none"/></g>`,
 `<g stroke="${d}" stroke-width="4" stroke-linejoin="round" transform="rotate(-6 128 80)">
 <path fill="#855fe1" d="M52 161q6-37 46-46h51q45 2 51 46"/>
 <path fill="#d7c6ff" d="M68 103Q58 73 70 50t40-21l9-15 9 9 13-13 1 17q44 4 46 48l-2 31q-14 32-66 27-44-3-52-30Z"/>
 <path fill="#fff5de" d="M70 78q-3 37 36 50 56 13 78-27l1-21-30 5-29-9z"/>
 <path fill="${d}" d="m58 60 137 3-8 33-47-1-11-14-12 13-43-2Z"/>
 <path fill="#fff" stroke="none" d="M79 67h10l-6 15zm16 0h6l-8 20h-6zm49 1h10l-6 15zm16 0h6l-8 20h-6z"/>
 <path fill="none" stroke-linecap="round" d="M120 107q18 10 32-3"/>
 <path fill="#d7c6ff" d="M77 145q-40-12-42-35l-6-26q0-14 10-9l10 15-1-26q6-11 12 2l6 32q22-5 17 15l-7 10 17 10Z"/>
 <path d="M52 107q6-13 16-9l-6 12" fill="none"/></g>`,
 `<g stroke="${d}" stroke-width="4" transform="rotate(6 125 90)"><path d="M127 53V19" fill="none"/><circle cx="127" cy="19" r="9" fill="#fff9db"/><rect x="81" y="112" width="95" height="60" rx="28" fill="#e99e35"/><rect x="60" y="38" width="135" height="91" rx="36" fill="#fff6da"/><rect x="72" y="54" width="110" height="58" rx="23" fill="${d}"/><path stroke="#ffdb6c" stroke-width="9" stroke-linecap="round" d="M100 73v15m54-15v15"/><path stroke="#ffdb6c" stroke-width="3" fill="none" d="M119 91q9 10 17 0"/></g>`
 ]
 return `<svg viewBox="0 0 250 144" preserveAspectRatio="xMidYMax slice" class="portrait" aria-hidden="true"><path d="M0 0h250v144H0z" fill="${b}"/><path fill="white" opacity=".14" d="M0 100 113 0h31L0 127zm165 44 85-80v33l-51 47zm-18 0 103-97v5l-98 92z"/>${star(25,77,8,d)}${star(218,92,12,d)}${star(207,36,6,w)}${star(30,119,5,w)}<g transform="translate(12.5 15) scale(.9)">${chars[i]}</g></svg>`
}
