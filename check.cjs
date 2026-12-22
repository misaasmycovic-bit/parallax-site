#!/usr/bin/env node
/* Capture a local instance of assets/stage.js. No downloads or external requests. */
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
function tools() {
  const paths = [process.cwd(), __dirname];
  for (const name of ['playwright','playwright-core']) {
    try { return require(require.resolve(name,{paths})).chromium; } catch {}
  }
  throw Error('Playwright not found. Run in a project with playwright or set NODE_PATH.');
}
const full = process.argv.includes('--full');
const [input, out, selector = '[data-ps]'] = process.argv.slice(2).filter(t=>t!=='--full');
if (!input || !out) throw Error('node check.cjs path/to/index.html work/captures [selector] [--full]');
const url = /^(file|https?):/.test(input) ? new URL(input) : pathToFileURL(path.resolve(input));
if (url.protocol !== 'file:' && !['localhost','127.0.0.1','[::1]'].includes(url.hostname))
  throw Error('Provide a local file or a loopback preview.');
url.searchParams.set('ps-test','1');
fs.mkdirSync(out,{recursive:true});
const issues = new Set();
let checks = 0, pictures = 0;
async function check(browser, width, height, reduced) {
  const key = width + 'x' + height + (reduced ? '-still' : '');
  const page = await browser.newPage({viewport:{width,height}, reducedMotion:reduced?'reduce':'no-preference',
    deviceScaleFactor:1, hasTouch:width<600, serviceWorkers:'block'});
  const issue = m => issues.add(key + ' ' + m);
  page.on('pageerror',e => issue(e.message));
  page.on('requestfailed', r => { if (r.failure()?.errorText !== 'net::ERR_ABORTED') issue('resource '+ r.url().slice(-95)); });
  await page.route(/^https?:/, r => new URL(r.request().url()).origin === url.origin ? r.continue() : r.abort());
  await page.goto(url.href,{waitUntil:'load'});
  const root = page.locator(selector).first();
  await page.waitForFunction(sel => !!document.querySelector(sel)?.ps,selector,{timeout:8000});
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].filter(i=>i.complete).map(i=>i.decode().catch(()=>{})));
  });
  const timeline = await root.evaluate(r=>r.ps.timeline);
  // An explicit short-screen fallback may use normal flow even with motion enabled.
  const staticView = await root.evaluate(r=>r.classList.contains('ps-still'));
  if (reduced && !staticView) issue('motion preference ignored');
  reduced = staticView;
  // DOM geometry cannot reveal a subject hidden under a fully opaque prop.
  async function checkSubject(i) {
    const subject = root.locator(':scope > .ps-stage > .ps-scene').nth(i).locator('.ps-hero').first();
    if (!await subject.count()) return;
    const rect = await subject.boundingBox();
    if (!rect) return issue('s'+(i+1)+' product has no geometry');
    const x = Math.max(0, Math.floor(rect.x)), y = Math.max(0, Math.floor(rect.y));
    const clip = {x, y, width:Math.min(width,Math.ceil(rect.x+rect.width))-x,
      height:Math.min(height,Math.ceil(rect.y+rect.height))-y};
    if (clip.width < 2 || clip.height < 2) return issue('s'+(i+1)+' product outside viewport');
    const sample = () => page.screenshot({clip, type:'png',timeout:8000});
    const on = await sample();
    const opacity = await subject.evaluate(el => {const a=el.style.opacity; el.style.opacity='0'; return a;});
    let off;
    try {off = await sample();}
    finally {await subject.evaluate((el,o)=>{el.style.opacity=o;},opacity);}
    if (on.equals(off)) issue('s'+(i+1)+' product is completely obscured');
  }
  async function capture(name, p, index, liveCount, save=true) {
    const result = await root.evaluate(async (r,{p,index,reduced,liveCount})=>{
      const stage = r.querySelector(':scope > .ps-stage');
      const scenes = [...stage.querySelectorAll(':scope > .ps-scene')];
      const pos = el => el.getBoundingClientRect().top + scrollY;
      const goal = reduced ? pos(scenes[index]) : pos(r) + p*(r.offsetHeight-stage.offsetHeight);
      window.scrollTo({top:goal,behavior:'instant'});
      for (let i=0;i<3;i++) await new Promise(requestAnimationFrame);
      const errors = [];
      const live = scenes.filter(s => getComputedStyle(s).visibility==='visible');
      if (live.length !== liveCount) errors.push('visible scenes '+live.length+' expected '+liveCount);
      if (document.documentElement.scrollWidth > innerWidth+2) errors.push('horizontal overflow');
      if (reduced) {
        if (!r.classList.contains('ps-still') || scenes.some(s=>s.inert)) errors.push('static content inaccessible');
      } else {
        if (Math.abs(p-r.ps.progress)>.0015) errors.push('scroll track offset');
        if (scenes.filter(s=>!s.inert).length!==1) errors.push('incorrect active scene count');
        if (index != null && scenes[index].inert) errors.push('expected scene inert');
      }
      const check = reduced ? [scenes[index]] : live;
      const signature = [];
      for (const s of check) {
        for (const img of s.querySelectorAll('img')) {
          if (img.currentSrc && (!img.complete || !img.naturalWidth)) errors.push('image '+img.currentSrc.slice(-55));
        }
        if (s.querySelector('.ps-hero[data-cylinder][data-label]:not(:has(canvas))')) errors.push('missing cylinder');
        if (index != null) for (const box of s.querySelectorAll('.ps-copy,[data-ps-check]')) {
          const b = box.getBoundingClientRect(), sr = s.getBoundingClientRect();
          if (b.width && (b.left<sr.left-2 || b.right>sr.right+2 || b.top<sr.top-2 || b.bottom>sr.bottom+2 ||
              box.scrollWidth > box.clientWidth+2)) errors.push('copy clipping '+box.textContent.trim().slice(0,35));
          if (Number(getComputedStyle(box).opacity)<.96) errors.push('copy faded');
        }
        signature.push([s.id,s.style.clipPath,s.style.opacity,...[...s.querySelectorAll('[data-move],.ps-hero,[data-orbit]')].map(n=>n.style.cssText)]);
      }
      if (!reduced && live.length===2) {
        const heroes = live.map(s=>s.querySelector('.ps-hero')?.getBoundingClientRect());
        if (heroes.every(Boolean) && Math.abs(heroes[0].x+heroes[0].width/2-heroes[1].x-heroes[1].width/2)>2)
          errors.push('product centres diverge');
      }
      return {errors,signature:JSON.stringify(signature)};
    },{p,index,liveCount,reduced});
    checks++;
    for (const msg of result.errors) issue(name+' '+msg);
    if (save) {
      name = name.replace(/[^a-zA-Z0-9_-]/g,'_');
      await page.screenshot({path:path.join(out,key+'-'+name+'.jpg'),type:'jpeg',quality:86,timeout:10000});
      pictures++;
    }
    return result.signature;
  }
  const rest=[];
  if (!reduced) await capture('start',0,0,1);
  for (const t of timeline) {
    const label = 's'+(t.index+1);
    if (t.index && !reduced) {
      const d = t.start-t.before;
      await capture(label+'-before',Math.max(0,t.before-.001),t.index-1,1,false);
      for (const f of [.25,.5,.75]) {
        const at = t.before+f*d;
        const sig = await capture(label+'-'+t.cut+'-'+Math.round(f*100),at,null,2);
        if (full) rest.push([at,null,sig]);
      }
      await capture(label+'-after',Math.min(1,t.start+.001),t.index,1,false);
    }
    if (full && !reduced) for (const part of [.2,.8]) {
      const at = t.start + part*(t.end-t.start);
      const sig = await capture(label+'-phase'+Math.round(part*100),at,t.index,1);
      rest.push([at,t.index,sig]);
    }
    const p=(t.start+t.end)/2;
    rest.push([p,t.index,await capture(label,p,t.index,reduced?timeline.length:1)]);
    await checkSubject(t.index);
  }
  if (!reduced) {
    await capture('end',1,timeline.length-1,1);
    rest.sort((a,b)=>b[0]-a[0]);
    for (const [p,i,sig] of rest) {
      const back = await capture('back-'+p.toFixed(3),p,i,i===null?2:1,false);
      if (back!==sig) issue('p='+p.toFixed(3)+' changed on reverse scroll');
    }
  }
  await page.close();
}
(async()=>{
  const browser = await tools().launch({headless:true, executablePath:process.env.PS_CHROME || undefined});
  try {
    const sizes = [[1366,768,false],[390,844,false],[390,844,true]];
    if (full) sizes.push([320,568,false],[844,390,false],[1024,650,false],[1440,900,true]);
    for (const v of sizes) await check(browser,...v);
    if (issues.size) {
      for (const message of issues) console.error(message);
      process.exitCode=1;
    }
    console.log(checks+' frames checked, '+pictures+' screenshots, '+issues.size+' issues');
  } finally {await browser.close();}
})().catch(e=>{console.error(e.message);process.exitCode=1});

