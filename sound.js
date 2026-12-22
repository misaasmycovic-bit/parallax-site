// A ribbon of cross sections in world space. Project each ring, then draw far to near.
const canvas=document.querySelector('canvas'), brush=canvas.getContext('2d');
const scene=document.querySelector('#sound'), hint=document.querySelector('.hint');
const tabs=[...document.querySelectorAll('nav button')], listen=document.querySelector('.listen');
const camera=ParallaxStudio.camera([
  {p:0,position:[.4,1.4,8],roll:-18,fov:41},
  {p:.29,position:[4,2.6,6.2],roll:17,fov:40},
  {p:.58,position:[6.2,2,3.8],roll:49,fov:45},
  {p:.82,position:[3,-3,6.5],roll:2,fov:42},
  {p:1,position:[-.4,-1.7,8.2],roll:-21,fov:38}
]);
const shape=ParallaxStudio.track([[0,2,.48,.51],[.48,3,.87,.27],[1,1,.19,.8]]);
const tau=2*Math.PI, sin=Math.sin,cos=Math.cos;
function sculpture(p,w,h,small) {
  const dpr=Math.min(devicePixelRatio,2,2200/w);
  const W=Math.round(w*dpr),H=Math.round(h*dpr);
  if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
  brush.setTransform(dpr,0,0,dpr,0,0); brush.clearRect(0,0,w,h);
  const size=small?Math.min(w*1.04,h*.428):Math.min(w*.526,h*.76);
  const cx=w*(small ? .5 : .693),cy=h*(small ? .646 : .49);
  brush.translate(cx,cy);
  const view=camera.at(p),project=view.projector(size,size);
  const [lobes,bend,radius]=shape(p);
  // Interpolate periodic curves to keep the closing seam smooth at fractional positions.
  const a=Math.floor(lobes), f=lobes-a;
  const wave=(t,phase=0)=>cos(a*t+phase)*(1-f)+cos((a+1)*t+phase)*f;
  const center=t=>{
    const r=1.59+bend*wave(t);
    return [r*cos(t),r*sin(t),.89*wave(t,Math.PI/2)+.34*sin(t*3+p*tau)];
  };
  const faces=[];
  const count=168;
  for(let i=0;i<count;i++) {
    const t=tau*i/count;
    const at=center(t),next=center(t+.001);
    const dx=next[0]-at[0],dy=next[1]-at[1],dz=next[2]-at[2];
    const theta=Math.atan2(dy,dx),phi=Math.atan2(dz,Math.hypot(dx,dy));
    const width=radius*(1+.27*sin(4*t+p*7));
    const c=project(...at);
    const contour=new Path2D();
    for(let j=0;j<=40;j++){
      const b=j*tau/40;
      const u=width*cos(b), v=width*sin(b);
      const hit=project(at[0]-sin(theta)*u-cos(theta)*sin(phi)*v,
        at[1]+cos(theta)*u-sin(theta)*sin(phi)*v,at[2]+cos(phi)*v);
      contour.lineTo(hit.x-size/2,hit.y-size/2);
    }
    contour.closePath();
    faces.push({depth:c.depth,contour,x:c.x-size/2,y:c.y-size/2,r:width*c.scale,t});
  }
  faces.sort((a,b)=>b.depth-a.depth);
  for (const {contour,x,y,r,t} of faces) {
    const g=brush.createLinearGradient(x-r*.98,y-r*.56,x+r*.94,y+r*.63);
    g.addColorStop(0,'#050875');g.addColorStop(.21,'#1241fc');
    g.addColorStop(.31+.055*sin(t*4),'#9acaff');g.addColorStop(.47,'#244aff');
    g.addColorStop(.67,'#0816b0');g.addColorStop(1,'#030636');
    brush.fillStyle=g;brush.fill(contour);
    brush.lineWidth=Math.max(.5,size*.00135);
    brush.strokeStyle='rgba(228,247,255,.81)';brush.stroke(contour);
  }
}
// Sound is optional. No autoplay, network, samples or microphone.
let audio,master,voices=[],value=0,manual=0,latest;
function tune(){
  if(!audio)return;
  const chord=ParallaxStudio.track([[0,130.81,196,246.94,329.63],[.5,110,164.81,220,277.18],[1,98,146.83,196,293.66]])(value);
  voices.forEach((v,i)=>v.frequency.setTargetAtTime(chord[i],audio.currentTime,.06));
}
function stop(){
  if(!audio)return;
  const ac=audio;audio=null;
  master.gain.setTargetAtTime(0,ac.currentTime,.02);
  setTimeout(()=>ac.close(),180);
  listen.setAttribute('aria-pressed','false');
  listen.querySelector('span').textContent='Слушать';
  listen.querySelector('path').setAttribute('d','M5 3 21 12 5 21Z');
}
listen.onclick=async()=>{
  if(audio){stop();return}
  if(!window.AudioContext){listen.textContent='Звук недоступен';return}
  try{
    const ac=audio=new AudioContext();master=ac.createGain();master.gain.value=0;master.connect(ac.destination);
    voices=Array.from({length:4},(_,i)=>{
      const wave=ac.createOscillator();wave.type=i===0?'triangle':'sine';wave.connect(master);wave.start();return wave;
    });
    tune();await ac.resume();if(audio!==ac)return;
    master.gain.setTargetAtTime(.042,ac.currentTime,.08);
    listen.setAttribute('aria-pressed','true');
    listen.querySelector('span').textContent='Пауза';
    listen.querySelector('path').setAttribute('d','M5 4H10V20H5ZM14 4H19V20H14Z');
  }catch{stop();listen.querySelector('span').textContent='Звук недоступен'}
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
window.addEventListener('pagehide',stop);
let lastKey='';
function paint(frame){
  latest=frame;
  const {p,still,w,h}=frame,small=(w<=700||w<=h)&&!(h<=479&&w>h);
  value=still?manual:p;
  const key=[w,h,still,value,devicePixelRatio].join('/');
  if(key===lastKey||!w||!h)return;
  lastKey=key;
  sculpture(value,w,h,small);
  scene.style.setProperty('--p',(value*100)+'%');
  document.querySelector('output').textContent=Math.round(value*100)+'%';
  tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===Math.round(value*2))));
  hint.textContent=still?'Выбери форму →':value>.95?'Вернись вверх ↑':'Прокрути вниз ↓';
  tune();
}
const story=ParallaxStudio.mount('[data-ps]',{render:paint});
tabs.forEach((tab,i)=>tab.onclick=()=>{
  manual=i/2;
  if(story.still)paint(latest);else story.seek(manual);
});
