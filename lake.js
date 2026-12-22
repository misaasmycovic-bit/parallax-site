// Одна проекция для всех планов. Силуэты строятся один раз и не меняются при возврате.
const view = document.querySelector('.view');
let seed = 119;
const rand = n => ((seed = (seed * 16807) % 2147483647) / 2147483647 * n) | 0;
const repeat = (n,make) => Array.from({length:n},(_,i)=>make(i)).join('');
const pine = (x,y,h) => `<use href="#fir" transform="translate(${x} ${y}) scale(${h/100})"/>`;
function branch(side) {
  return repeat(33,i=>{
    const y = -98 + i*2.35, x = side*(1.2+i*.55)*(.46+rand(70)/100);
    return `M0 ${y}l${x*.42} 4 ${x*.58} 2 -1 1 ${-x*.21} 0 ${x*.23} 2 ${-x*.58} -2 L0 ${y+6}Z`;
  });
}
function ridge(points,noise=8) {
  let d = '';
  for(let i=1;i<points.length;i++) {
    const [x,y]=points[i-1], [X,Y]=points[i], count=Math.ceil((X-x)/7);
    d += repeat(count,j=>`L${Math.round(x+(X-x)*j/count)} ${Math.round(y+(Y-y)*j/count)+rand(noise)}`);
  }
  return d+'L2050 840H-420Z';
}
view.innerHTML = `
<defs>
 <linearGradient id="sky" x2="0" y2="366" gradientUnits="userSpaceOnUse" y1="-200">
   <stop stop-color="#adc8bf"/><stop offset="1" stop-color="#f5e9ca"/>
 </linearGradient>
 <filter id="noise"><feTurbulence type="fractalNoise" baseFrequency=".74" numOctaves="3" stitchTiles="stitch"/></filter>
 <pattern id="paper" width="160" height="160" patternUnits="userSpaceOnUse"><rect width="160" height="160" filter="url(#noise)"/></pattern>
 <linearGradient id="mist" x2="0" y2="1"><stop stop-color="#faf0d2" stop-opacity="0"/><stop offset="1" stop-color="#f3b577"/></linearGradient>
 <linearGradient id="water" x2="0" y2="1"><stop stop-color="#f8ca89"/><stop stop-color="#618b85" offset=".16"/><stop stop-color="#112f3b" offset=".48"/></linearGradient>
 <linearGradient id="glass" x2=".18" y2="1"><stop stop-color="#152b2c"/><stop stop-color="#658581" offset=".34"/><stop stop-color="#f6be73"/></linearGradient>
 <linearGradient id="light"><stop stop-color="#ffc067"/><stop stop-color="#ffe2a0" offset=".55"/><stop stop-color="#a55f37" offset="1"/></linearGradient>
 <linearGradient id="sun" x2="0" y2="1"><stop stop-color="#de572e"/><stop stop-color="#f49a57" offset="1"/></linearGradient>
 <pattern id="cedar" width="8" height="10" patternUnits="userSpaceOnUse"><path fill="#b6683b" d="M0 0H8V10H0Z"/><path stroke="#44291c" stroke-width="2" d="M1 0V10"/><path stroke="#f4ad6c" d="M3 0V10"/></pattern>
 <path id="fir" d="M-.8 0L0-100 .9 0Z${branch(1)+branch(-1)}"/>
</defs>
<rect fill="url(#sky)" x="-500" width="2600" y="-1200" height="1900"/>
<rect fill="url(#mist)" x="-500" width="2600" y="200" height="460"/>
<g id="sunrise">
 <circle cx="875" cy="300" r="104" fill="url(#sun)"/>
 <g fill="#fff1d3" opacity=".75"><path d="M842 265q69-5 87-3t159 4ZM715 315q74-6 145-2t157 2ZM1057 193l122-6 21 3 130 4Z"/></g>
 <path id="birds" d="M624 217q15-3 20 9 1-11 19-15M674 195q8 0 13 7 6-9 15-8M680 254q7 0 11 6 6-9 12-8" stroke="#323c32" fill="none" stroke-width="2"/>
</g>
<g id="peaks">
 <path fill="#bbb7a0" d="M-420 498${ridge([[-420,496],[195,490],[347,513],[496,489],[555,452],[640,455],[807,324],[895,361],[968,327],[1008,338],[1164,270],[1192,296],[1332,154],[1391,194],[1423,179],[1715,338],[2050,373]])}"/>
 <path fill="#f9e3b5" d="M1204 286l127-131 62 43 31-17 86 47-41-3-9 12-38-34-15 13-28-11-3 16-39-37-14 16-12-1-9 32-4-21-33 45 8-26Z M748 377l57-53 41 22-24-2-17-8-23 28 3-12Z"/>
 <path fill="#858f81" d="M1331 157l46 56 21-5 62 77-66-39 24 35-43-27-23-42-8 16ZM1230 341l57-86 20-10-23 89Z"/>
 <path fill="#899885" d="M-420 509${ridge([[-420,416],[12,452],[242,538],[448,511],[547,485],[612,495],[760,411],[867,439],[965,378],[1024,383],[1130,335],[1174,341],[1240,305],[1410,350],[1608,286],[2050,440]],6)}"/>
 <path fill="#557771" d="M-420 541${ridge([[-420,425],[83,514],[197,558],[350,570],[507,547],[620,508],[710,521],[945,425],[1058,444],[1169,392],[1380,340],[1666,438],[2050,315]],11)}"/>
 <path fill="#365a54" d="M-420 505${ridge([[-420,548],[89,562],[320,599],[512,579],[758,537],[1040,565],[1430,395],[2050,398]],16)}"/>
 <path fill="#264744" d="M-420 575${ridge([[-420,597],[75,562],[380,609],[540,612],[853,595],[2050,605]],6)}"/>
 <rect x="-420" width="2500" fill="url(#water)" y="626" height="1100"/>
 <path stroke="#f6d5a0" opacity=".65" d="${repeat(230,()=>`M${rand(1830)-270} ${rand(420)+629}h${rand(130)+5}`)}"/>
 <path fill="#264744" opacity=".34" d="M-420 626H740L420 641 0 686l620-37-520 58-520 25ZM707 707l573-30 756-42v490L969 853 1190 844 686 793 1032 786 640 756 1124 733Z"/>
</g>
<g id="shore">
 <g fill="#284946">${repeat(29,()=>pine(700+rand(182),538,55+rand(77)))}</g>
 <g fill="#2d4d44">${repeat(66,()=>pine(1240+rand(540),570,140+rand(177)))}</g>
 <g fill="#1b3731">${pine(1385,595,365)+pine(1450,586,252)+pine(1530,587,390)}</g>
 <path fill="#102a2c" d="M679 742l58-47 47-13 89-78 97-5 41-35 297-9 452-102 280 80v900L1475 892 1185 860 920 794Z"/>
 <path fill="#666054" d="M678 742l69-61 59-9 48-59 140-18-80 76-130 32-32 51ZM803 768l103-76 124-23 58 27-128 6-62 77ZM1122 716l49-32 106-20-55 64-53 17-38 78-146-34Z"/>
 <path fill="#b28a60" d="M679 741l69-61 46-10-32 21-24 2ZM775 738l77-125 66-4-90 65ZM803 767l106-78 44-3-53 27ZM1007 775l169-94 28-3-84 65Z"/>
 <path stroke="#272f28" opacity=".55" stroke-width="2" d="M821 746l63-35 9-13M888 708l42-12 33 1M1032 789l50-39-10 15 19-11M1159 731l19-26 41-27" fill="none"/>
 <path fill="#45443c" d="M679 742l254 19-47 23ZM1003 798l135-80-45 101ZM1214 680l57-34 135 8-155 93Z"/>
 <!-- Несущая плита, опоры и настил -->
 <path fill="#172623" d="M659 565l565 29 241-29-225 112-364-58Z"/>
 <path fill="#353a32" d="M817 581h27v84h-27ZM1173 625h37v74h-37Z"/>
 <path fill="#c19570" d="M817 584h8v80h-8ZM1173 628h13v68h-13Z"/>
 <path fill="#e8bc85" d="M654 554L1287 607V638L654 572Z"/>
 <path fill="#9d6542" d="M1287 607l178-50v22l-178 59Z"/>
 <path fill="#29332b" d="M654 554l150-23 661 26-178 56Z"/>
 <!-- Дом в двухточечной перспективе -->
 <path fill="#152425" d="M707 446l533-61 196 60v121l-196 32-533-43Z"/>
 <path fill="url(#glass)" d="M721 452l352-30v154l-352-26Z"/>
 <path fill="url(#light)" d="M884 437l185-14v149l-185-14Z"/>
 <path fill="url(#cedar)" d="M1080 407l157-18v200l-157-13Z M1244 389l192 56v121l-192 26Z"/>
 <path fill="#152425" opacity=".53" d="M1244 389l192 56v121l-192 26Z"/>
 <path fill="#14221e" d="M1283 463l76 12v37l-76-5Z"/>
 <path fill="#e68234" d="M1288 468l67 11v28l-67-5Z"/>
 <path fill="#2f4a41" opacity=".6" d="M721 485l37-8 31 23 33-8 41 25 51-16v57l-193-8Z"/>
 <path fill="#6d4229" d="M884 447l24-2v115l-24-2ZM1023 427l45-3v146l-45-3Z"/>
 <path fill="#3d3023" d="M903 532h71v32l-71-6ZM989 512h26v55h-26Z"/>
 <path stroke="#162c2b" stroke-width="4" d="${repeat(8,i=>`M${721+i*50} ${450-i*5}V${553+i*4}`)}"/>
 <path stroke="#40372d" d="M946 430V500"/><path fill="#f9edc6" d="M930 505q17-24 33 0Z"/>
 <path fill="#0c1517" opacity=".6" d="M707 442L1239 387l197 57v36l-196-35-533 29Z"/>
 <path fill="#a15b36" d="M650 438l608-83 211 92-33 9-196-42-533 39Z"/>
 <path fill="#182627" d="M650 424l608-96 211 99v23l-211-81-608 74Z"/>
 <path stroke="#f5c58b" d="M650 424l608-96" stroke-width="3"/>
 <path stroke="#182627" d="M652 516L1287 539 1460 520M1287 539V612${repeat(9,i=>`M${652+i*70} ${516+i*2.5}V${554+i*6.3}`)}" fill="none" stroke-width="2"/>
</g>
<g id="frame" fill="#0c2829">
 ${pine(1573,830,692)+pine(1670,896,850)+pine(1441,790,331)+pine(1366,811,233)}
 <path d="M800 1120l550-375 698-102v1150H-420V804L70 770l70 54 178 57Z"/>
 ${repeat(30,()=>pine(1160+rand(680),917,75+rand(125)))}
 ${pine(7,889,312)+pine(89,878,203)+pine(177,926,185)+pine(210,885,105)}
</g>
<rect x="-420" y="-1350" width="2500" height="2950" opacity=".14" fill="url(#paper)" style="mix-blend-mode:multiply"/>`;

// При смене пропорций кадра оставляем на экране террасу и освобождаем небо под текст.
const layers = ['sunrise','peaks','shore','frame'].map(id=>view.querySelector('#'+id));
const birds = document.querySelector('#birds');
const disk = document.querySelector('#sunrise circle');
let oldW,oldH;
ParallaxStudio.mount('[data-ps]', {
  render({index,phase,x,y,w,h}) {
    if (index) return;
    if (w!==oldW || h!==oldH) {
      oldW=w; oldH=h;
      const portrait = w/h<=1.2;
      const width = portrait ? Math.max(970,1350*w/h) : 1600;
      const height = portrait ? Math.min(2080,width*h/w) : Math.max(810,Math.min(1035,width*h/w));
      const box = portrait ? [1040-width/2,500-height*.635] : [0,450-height/2];
      view.setAttribute('viewBox',[...box,width,height].join(' '));
      birds.setAttribute('transform',portrait ? 'translate(-30 13)' : 'translate(98 -45)');
      disk.setAttribute('transform',`translate(875 300) scale(${width*h/(w*height)} 1) translate(-875 -300)`);
    }
    layers.forEach((layer,i)=>{
      const z = [0.015,.035,.12,.24][i];
      const dx = (x*65-phase*220)*z, dy = (y*45-phase*95)*z;
      layer.setAttribute('transform',`translate(${1050+dx} ${540+dy}) scale(${1+z*phase}) translate(-1050 -540)`);
    });
  }
});

const notes = [
  document.querySelector('.rooms p').textContent,
  'Спальня занимает дальний угол дома. Из окна у кровати видны сосны на берегу.',
  'Открытый настил тянется вдоль южного фасада. Под ним скала обрывается к воде.'
];
const zones = document.querySelectorAll('.zones path');
const buttons = document.querySelectorAll('.rooms button');
buttons.forEach((button,i)=>button.onclick=()=>{
  buttons.forEach((b,j)=>{
    b.setAttribute('aria-pressed',String(i===j));
    zones[j].style.opacity=Number(i===j);
  });
  document.querySelector('.rooms p').textContent=notes[i];
});
