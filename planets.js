/* Небесные тела с процедурными текстурами. География условна.
   Проекция сферы, освещение и развёртки считаются один раз.
   При вращении меняется только долгота выборки цвета. */
function generator(seed) {
  return () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296);
}

// Линии берега заданы вручную долготой и широтой, крупные формы.
function continents(w,h) {
  const map=document.createElement('canvas');
  map.width=w;map.height=h;
  const c=map.getContext('2d');
  c.translate(w/2,h/2);c.scale(w/360,-h/180);
  for(const points of [
    // Африка, Мадагаскар и Аравия
    [-17,20,-9,29,-6,36,10,37,12,33,19,30,20,33,31,31,43,12,51,12,50,7,41,-3,40,-12,34,-19,36,-24,28,-33,18,-35,12,-19,14,-11,9,-2,9,4,1,5,-9,4,-16,10],
    [43,-17,50,-12,47,-24,44,-25], [34,31,47,32,52,25,56,27,59,22,47,13,44,13,39,21],
    // Европа и Азия
    [-10,37,-8,44,-2,44,-5,49,8,54,10,58,12,55,22,55,25,60,23,64,18,59,10,56,5,60,15,69,29,71,42,67,40,64,48,67,65,71,84,69,98,77,117,72,139,72,167,68,179,62,159,58,156,51,143,48,131,41,121,38,122,30,118,23,110,21,107,17,109,9,104,11,101,2,98,14,93,21,89,22,81,15,78,7,72,20,67,24,55,26,48,30,36,32,35,36,26,36,30,41,25,41,22,36,18,44,14,46,17,39,9,44,3,43,-1,38],
    [-7,50,2,52,-5,59,-7,56],[-10,52,-7,52,-6,55,-10,55],
    // Америка и Гренландия
    [-117,58,-125,30,-101,15,-82,9,-82,17,-91,19,-93,29,-83,28,-80,24,-78,33,-69,42,-57,47,-59,53,-72,61,-80,55,-89,57,-93,65,-76,67,-75,74,-114,71],
    [-83,8,-68,12,-49,1,-35,-8,-41,-22,-51,-29,-64,-41,-67,-56,-74,-53,-70,-20,-82,-5],
    [-52,59,-42,61,-21,73,-22,82,-68,83,-70,75],
    [113,-35,114,-23,130,-13,138,-17,142,-11,154,-28,146,-38,132,-32]
  ]){
    c.beginPath();
    for(let n=0;n<points.length;n+=2)c.lineTo(points[n],points[n+1]);
    c.fill();
  }
  return c.getImageData(0,0,w,h).data;
}

function surface(body, W, H) {
  const rng = generator(7455 + body), pixels = new Uint32Array(W*H);
  const cloud = new Float32Array(W*H), rock = new Float32Array(W*H);
  const wrap=W-1, continentsMap=body===0?continents(W,H):null;
  const at = (x,y) => (x & wrap) + (y & (H-1))*W;
  // Периодическая карта высот со швом между 0° и 360°.
  function noise(map,roughness) {
    for (let s=128, a=.5; s>=1; s/=2, a*=roughness) {
      const grid = new Float32Array((W/s)*(H/s)).map(()=>rng()-.5);
      const n = W/s, m = H/s;
      for (let y=0;y<H;y++) {
        const v=(y/s|0)*n, next=(v+n)%(n*m);
        let t=(y%s)/s; t=t*t*(3-2*t);
        for(let x=0;x<W;x+=s) {
          const u=x/s, q=(u+1)%n;
          const l=grid[v+u]*(1-t)+grid[next+u]*t, r=grid[v+q]*(1-t)+grid[next+q]*t;
          for(let j=0;j<s;j++) {
            const k=j/s;
            map[y*W+x+j]+=a*(l+(r-l)*k*k*(3-2*k));
          }
        }
      }
    }
  }
  noise(rock,.68); noise(cloud,.80);
  if (body===1) {
    for(let k=0;k<4200;k++) {
      const cx=rng()*W|0, cy=rng()*H|0, r=1+21*Math.pow(rng(),18), pad=Math.ceil(r*1.4);
      for(let y=-pad;y<=pad;y++) for(let x=-pad;x<=pad;x++) {
        const d=(x*x+y*y)/(r*r);
        if(d<1.8) {
          const index=at(cx+x,cy+y);
          rock[index]+=Math.sqrt(r)*(.025*Math.exp(-32*(d-.93)**2) - .037*Math.max(1-d,0));
        }
      }
    }
  }
  const sat=v=>Math.max(0,Math.min(1,v));
  for(let y=0;y<H;y++) for(let x=0;x<W;x++) {
    const i=y*W+x, fine=cloud[i], h=rock[at(x+fine*29,y+fine*20)], lat=Math.abs(2*y/H-1);
    const slope=rock[i]-rock[at(x-1,y-1)];
    let r,g,b;
    if(body===0) {
      const ice=sat((lat-.82+h*.13)*18), sun=sat(1-Math.abs(y/H-.6)*9);
      const land=continentsMap[4*at(x+fine*10,y+h*8)+3]/255;
      const desert=sat(1.5-Math.abs(lat-.25+fine*.21)*10);
      const alt=sat(1.15*h+desert*.86+slope*1.3+.19);
      const sea=1-land;
      r=(9+sun*8)*sea+(47+alt*164)*land;
      g=(51+h*67+sun*15)*sea+(90+alt*76)*land;
      b=(112+h*95)*sea+(63+alt*48)*land;
      // Длинные облачные полосы закручены вихрями у средних широт.
      const high=cloud[at(x+rock[i]*46+fine*8,y*1.6+rock[i]*32+fine*6)];
      const vapor=sat((high-.055)*3.5+fine*.58+ice);
      const light=228+47*fine;
      r+=(light-r)*vapor;g+=(light+6-g)*vapor;b+=(light+19-b)*vapor;
    } else if (body===1) {
      const a=155+132*rock[i]+34*fine+slope*394;
      r=a;g=a*.97;b=a*.92;
    } else {
      const trench=sat(1-Math.abs(y-H*(.44+.036*Math.sin(3*Math.PI*2*x/W))-fine*15)*.13);
      const a=sat(.58+h*1.24+fine*.42-trench*.37+slope*.55);
      const ice=sat((lat-.875+fine*.08)*28);
      r=105+148*a+95*ice;g=29+117*a+114*ice;b=13+85*a+126*ice;
    }
    pixels[i]=Math.min(255,Math.max(0,r)) | Math.min(255,Math.max(0,g))<<8 | Math.min(255,Math.max(0,b))<<16;
  }
  return pixels;
}

function sphereRenderer(size) {
  const W=1024,H=512, N=size*size;
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d'), image=ctx.createImageData(size,size);
  const uv=new Uint32Array(N), light=new Float32Array(N), air=new Float32Array(N);
  for(let j=0;j<size;j++) for(let i=0;i<size;i++) {
    const x=2*(i+.5)/size-1, y=2*(j+.5)/size-1, z2=1-x*x-y*y;
    if(z2<0)continue;
    const k=j*size+i, z=Math.sqrt(z2), lam=Math.atan2(x,z), phi=Math.asin(y);
    uv[k]=((phi/Math.PI+.5)*H|0)*W+((lam/(2*Math.PI)+.5)*W|0);
    const dot=-.75*x-.44*y+.225*z;
    light[k]=.038+1.16*Math.pow(Math.max(0,dot),.62);
    air[k]=Math.pow(1-z,3.6)*Math.min(1,Math.max(.02,dot+.22))*1.6;
    image.data[4*k+3]=Math.min(255,z2*size*64);
  }
  const maps=[], atm=[[90,177,250],[20,19,18],[204,118,56]];
  let last=-1;
  // Загружаем в промежутках между кадрами, без ожидания сети.
  function preload(body) {
    (window.requestIdleCallback || setTimeout)(()=>{
      maps[body] ||= surface(body,W,H);
      if(body===1)preload(2);
    });
  }
  preload(1);
  return (body,longitude)=>{
    const shift=Math.round(W*longitude*8)/8;
    if(last===body*W+shift)return canvas;
    const offset=Math.floor(shift), blend=shift-offset;
    const map=maps[body] ||= surface(body,W,H);
    const out=image.data, [r,g,b]=atm[body];
    for(let k=0;k<N;k++) {
      if(!uv[k]) continue;
      const base=uv[k]&-W, u=uv[k]+offset;
      const v=map[base|(u&(W-1))], q=map[base|((u+1)&(W-1))];
      const a=light[k]*(1-blend), b1=light[k]*blend, t=air[k];
      out[k*4]=(v&255)*a+(q&255)*b1+t*r+3;
      out[k*4+1]=((v>>>8)&255)*a+((q>>>8)&255)*b1+t*g+5;
      out[k*4+2]=(v>>>16)*a+(q>>>16)*b1+t*b+10;
    }
    ctx.putImageData(image,0,0);
    last=body*W+shift;
    return canvas;
  };
}
