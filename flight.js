(() => {
  const root=document.querySelector('[data-ps]');
  const canvas=root.querySelector('canvas'), ctx=canvas.getContext('2d');
  const cards=[...root.querySelectorAll('article')], nav=[...root.querySelectorAll('nav button')];
  const output=root.querySelector('output'), bar=root.querySelector('.meter i');
  const next=root.querySelector('#next');
  const rng=generator(3321);
  const TAU=Math.PI*2;
  const worlds=[
    {z:5.6, radius:2.04, color:'94,169,255', start:0},
    {z:21, radius:1.58, color:'197,191,178', start:.46},
    {z:40, radius:2.01, color:'255,129,77', start:1}
  ];
  const globe=sphereRenderer(innerWidth<680?624:920);
  const stars=Array.from({length:1600},()=>[rng(),rng(),rng(),rng()]);
  const dust=Array.from({length:960},()=>[(rng()-.5)*24,(rng()-.5)*16,rng()*44,rng()]);
  const dark=document.createElement('canvas');
  let current=-1, target=0, staticMode=false;
  const ease=(a,b,v)=>{const x=Math.min(1,Math.max(0,(v-a)/(b-a)));return x*x*(3-2*x)};
  const text=['Начать полёт','К Марсу','К Земле'];
  // Единственная координата маршрута управляет и кнопками, и прокруткой.
  function go(i) {
    target=worlds[i].start;
    if(staticMode) return stillFrame();
    root.ps.seek(target);
  }
  nav.forEach((el,i)=>el.addEventListener('click',()=>go(i)));
  next.addEventListener('click',()=>go((current+1)%3));
  function stillFrame(){
    const scene=root.querySelector('.ps-scene');
    paint({p:target,x:0,y:0,w:scene.clientWidth,h:scene.clientHeight,still:true});
  }
  function sky(w,h) {
    dark.width=w; dark.height=h;
    const b=dark.getContext('2d');
    const g=b.createLinearGradient(0,h,w,0);
    g.addColorStop(0,'#040712');g.addColorStop(.6,'#090d19');g.addColorStop(1,'#111523');
    b.fillStyle=g;b.fillRect(0,0,w,h);
    for(const [sx,sy,r,k]of stars) {
      const x=sx*w, y=sy*h;
      b.fillStyle=k<.78?'#cce2ff':'#ffdcc9';
      b.globalAlpha=.11+.73*r*r;
      const size=(.44+r*r*r*1.1);
      b.fillRect(x,y,size,size);
      if(k>.978&&r>.6) {
        const glow=b.createRadialGradient(x,y,0,x,y,7);
        glow.addColorStop(0,'#96b5ff5a');glow.addColorStop(1,'#accaff00');
        b.fillStyle=glow;b.fillRect(x-7,y-7,14,14);
      }
    }
  }
  function orbit(x,y,r,front,turn,color) {
    ctx.save();
    ctx.translate(x,y);ctx.rotate(-.42);
    const rx=r*1.58, ry=r*.96;
    ctx.beginPath();
    ctx.ellipse(0,0,rx,ry,0,front?0:Math.PI,front?Math.PI:TAU);
    ctx.lineWidth=.75;ctx.strokeStyle='rgba(218,232,255,.37)';ctx.stroke();
    if(front===(Math.sin(turn)>0)) {
      ctx.beginPath();
      ctx.arc(rx*Math.cos(turn),ry*Math.sin(turn),Math.max(2,r*.012),0,TAU);
      ctx.fillStyle='white';ctx.shadowColor='rgb('+color+')';ctx.shadowBlur=9;ctx.fill();
    }
    ctx.restore();
  }
  function paint({p,x,y,w,h,still}){
    if(still && !staticMode && current>=0)target=worlds[current].start;
    staticMode=still;
    if(still)p=target;
    const scale=Math.min(2,devicePixelRatio,2200/Math.max(w,h));
    const width=Math.round(w*scale), height=Math.round(h*scale);
    if(width!==canvas.width || height!==canvas.height) {
      canvas.width=width;canvas.height=height;sky(width,height);
    }
    const mobile=w/h<=.93;
    const i=p<.245?0:p<.72?1:2;
    if(current!==i) {
      current=i;
      root.style.setProperty('--accent','rgb('+worlds[i].color+')');
      cards.forEach((c,n)=>{
        c.style.visibility=n===i?'visible':'hidden';
        if(n===i)nav[n].setAttribute('aria-current','step');
        else nav[n].removeAttribute('aria-current');
      });
      next.classList.toggle('last',i===2);
      next.querySelector('span').textContent=text[i];
    }
    const tr= i===0?ease(.08,.235,p):i===1?1-ease(.245,.4,p)+ease(.54,.708,p):1-ease(.72,.895,p);
    cards[i].style.opacity=1-tr;
    cards[i].style.transform='translateY('+ (tr*13)+'px)';
    bar.style.transform='scaleX('+p+')';output.textContent=String(Math.round(p*100)).padStart(3,'0')+'%';

    // Камера проезжает мимо двух тел и останавливается у третьего.
    const z=.9*p + 14.75*ease(.125,.365,p) + 18.75*ease(.565,.875,p);
    const f=mobile?Math.min(.95*w,.451*h):Math.min(1.02*h,.574*w);
    const vx=w*.50, vy=h*(mobile ? .45 : .515);
    const cx=x*.06, cy=y*.045;
    ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(dark,0,0);
    ctx.setTransform(scale,0,0,scale,0,0);
    // Перспективное деление. Частицы между камерой и диском рисуются поверх него.
    const speed=Math.sin(Math.PI*ease(.125,.365,p)) + Math.sin(Math.PI*ease(.565,.875,p));
    function particles(near,far) {
      ctx.fillStyle='#e1eeff';
      for(const [dx,dy,dz,a] of dust) {
        const d=dz-z;
        if(d<=near || d>far || d<.1) continue;
        const k=f/d, px=vx+(dx-cx)*k, py=vy+(dy-cy)*k;
        if(px<0||px>w||py<0||py>h)continue;
        ctx.globalAlpha=a*.6*Math.min(1,d*2);
        const s=Math.min(3.5,.4+k*.004);
        ctx.fillRect(px,py,s,s);
        if(speed>.02 && d<17) {
          const blur=Math.min(.36,speed/d*.74);
          ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(px+(px-vx)*blur,py+(py-vy)*blur);
          ctx.lineWidth=.6;ctx.strokeStyle='rgba(180,210,255,.6)';ctx.stroke();
        }
      }
      ctx.globalAlpha=1;
    }
    let far=45;
    for(let j=2;j>=0;j--) {
      const body=worlds[j], d=body.z-z;
      if(d<=.03 || d>=18) continue;
      const k=f/d;
      const pad=mobile?2.42:Math.max(2.22,1.3*w/f);
      const px=vx+((mobile?0:pad)-cx)*k;
      const py=vy+((mobile?pad:0)-cy)*k;
      const r=body.radius*k;
      if(px-r>w*1.1||py-r>h*1.1) continue;
      particles(d,far);far=d;
      const c=body.color;
      const fade=1-ease(11,18,d);
      // Погаси ореол до выхода диска. Вблизи он шире экрана.
      ctx.globalAlpha=fade*ease(.35,3.3,d);
      const halo=ctx.createRadialGradient(px,py,r*.98,px,py,r*1.85);
      const alpha=j===1 ? .22 : 1;
      for(const [t,a] of [[0,.8],[.018,.53],[.05,.18],[.21,.06],[1,0]])
        halo.addColorStop(t,'rgba('+c+','+a*alpha+')');
      ctx.fillStyle=halo;ctx.fillRect(px-2*r,py-2*r,4*r,4*r);
      const turn=p*TAU*1.65+2.31+j;
      const ring=ease(2.5,4.8,d)*(1-ease(9,12,d));
      ctx.globalAlpha=ring;if(ring)orbit(px,py,r,false,turn,c);
      ctx.globalAlpha=fade;
      ctx.drawImage(globe(j,.05+.34*p+x*.003),px-r,py-r,r*2,r*2);
      ctx.globalAlpha=ring;if(ring)orbit(px,py,r,true,turn,c);
      ctx.globalAlpha=1;
    }
    particles(0,far);
  }
  ParallaxStudio.mount(root,{render:paint});
})();
