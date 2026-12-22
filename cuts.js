// Each layer keeps the same geometry across both lighting states.
const root = document.querySelector('[data-ps]');
for (const section of root.querySelectorAll('.ps-scene')) {
  const line = (content,move) => section.insertAdjacentHTML('afterbegin',
    '<svg aria-hidden="true" viewBox="0 0 1440 900" preserveAspectRatio="none" data-move="'+move+'">'+content+'</svg>');
  const ridges = (base,amplitude,offset) => {
    const points=Array.from({length:241},(_,i)=>{
      const y=Math.sin(i*.043+offset)*.7+Math.cos(i*.021+offset)*.21+Math.sin(i*.136+offset)*.22+Math.cos(i*.83)*.025;
      return (i*6)+','+Math.min(536,base+amplitude*y).toFixed(2);
    });
    return points.join(' ');
  };
  line('<path fill="var(--land)" d="M0 700l127 -34 46 9 29 -18 156 66 64 58L580 900H0Z M1440 604l-171 68 -58 -4 -148 61 -155 171h532Z"/>','-8 6 1.12 1.14 20');
  line(Array.from({length:140},(_,i)=>{
    const f=i/140, x=977+Math.sin(i*743)*f*550+Math.cos(i*111)*74;
    return '<rect fill="var(--wave)" x="'+x+'" y="'+(553+f*350)+'" width="'+(Math.abs(Math.sin(i*32))*80+8)+'" height="'+(1+f*2.7)+'" opacity="'+(.8-.65*f)+'"/>';
  }).join(''),'3 0 1 1 0');
  line('<polygon fill="var(--land)" points="0,540 '+ridges(470,86,0)+' 1440,540"/>','2 0 1.06 1.06 0');
  line('<polygon fill="var(--land)" opacity=".61" points="0,540 '+ridges(406,100,1.4)+' 1440,540"/>','-2 0 1.03 1.03 0');
  const globe=document.createElement('div');
  globe.dataset.move='-5 -14 1 1.04 -5';
  const sky=document.createElement('div');
  sky.className='sky';globe.className='sun';
  sky.append(globe);
  section.prepend(sky);
}
const buttons=[...document.querySelectorAll('nav button')];
const range=document.querySelector('input'), flip=document.querySelector('#flip');
const panel=document.querySelector('aside'),night=document.querySelector('#night');
let story;
function refresh({p,still}) {
  range.value=Math.round(p*1000);
  flip.textContent=p>.5?'К рассвету ↑':'К закату ↓';
  panel.querySelector('p').hidden=!still;
  panel.querySelector('nav').hidden=panel.querySelector('.curve').hidden=still;
}
function selectCut(id,initial=false) {
  const p=story?.progress;
  story?.destroy();
  night.dataset.cut=id;
  story=ParallaxStudio.mount(root,{lag:0,render:refresh});
  buttons.forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.id===id)));
  document.querySelector('code').textContent='data-cut="'+id+'"';
  if(!initial)story.seek((p<.14 || p>.86) ? .5 : p,'instant');
}
buttons.forEach(btn=>btn.onclick=()=>selectCut(btn.dataset.id));
range.oninput=()=>story.seek(range.valueAsNumber/1000,'instant');
flip.onclick=()=>story.go(story.progress>.5?'day':'night');
selectCut('wave',true);
