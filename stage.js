/* Parallax Studio · vanilla JS. Use a classic script so file:// works. */
(function (world) {
  'use strict';
  const clamp = v => Math.max(0, Math.min(1, v));
  const ease = v => (v = clamp(v), v * v * (3 - 2 * v));
  const mix = (a, b, f) => a + (b - a) * f;
  const vec = s => (s || '').trim().split(/[,\s]+/).filter(Boolean).map(Number);
  const duration = (s, d) => Number(s) > 0 && Number.isFinite(Number(s)) ? Number(s) : d;
  const rad = Math.PI / 180;
  // A pure multi-channel curve. Keys are [progress, x, y, ...].
  // Freeze the first/last values outside the supplied interval.
  function track(keys, easing = ease) {
    if (!Array.isArray(keys) || keys.length < 2 || typeof easing !== 'function' ||
        keys.some((row,i) => !Array.isArray(row) || row.length < 2 ||
          row.length !== keys[0].length || !row.every(Number.isFinite) ||
          (i && row[0] <= keys[i-1][0]))) {
      throw TypeError('track: provide ordered [progress, ...values] rows of the same length');
    }
    const stops = keys.map(row => row.slice());
    return value => {
      if (!Number.isFinite(value)) throw TypeError('track: progress must be finite');
      const i = stops.findIndex(key => key[0] >= value);
      if (i < 1) return stops[i < 0 ? stops.length-1 : 0].slice(1);
      const a = stops[i-1], b = stops[i];
      const f = easing((value-a[0])/(b[0]-a[0]));
      return a.slice(1).map((x,j) => mix(x,b[j+1],f));
    };
  }
  function mount(root, opts = {}) {
    if (typeof root === 'string') root = document.querySelector(root);
    if (!root || !root.matches('[data-ps]')) throw Error('Expected a [data-ps] element');
    if (root.ps) return root.ps;
    const stage = root.querySelector(':scope > .ps-stage');
    const shots = stage && Array.from(stage.querySelectorAll(':scope > .ps-scene'));
    if (!shots || !shots.length) throw Error('Expected .ps-stage > .ps-scene');
    const testing = new URLSearchParams(location.search).get('ps-test') === '1';
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const fine = matchMedia('(hover:hover) and (pointer:fine)');
    const controller = new AbortController();
    const listen = (el, type, fn, passive = true) =>
      el.addEventListener(type, fn, {passive, signal:controller.signal});
    const fx = ['edge','pier','left','right','veil'].map(name => {
      const el = document.createElement('div');
      el.className = 'ps-fx ps-' + name;
      el.setAttribute('aria-hidden','true');
      stage.append(el);
      return el;
    });
    const [edge, pier, left, right, veil] = fx;
    let total = 0;
    const data = shots.map((el, index) => {
      const before = total;
      if (index) total += duration(el.dataset.blend, 0.48);
      const start = total;
      total += duration(el.dataset.hold, 0.94);
      const hero = el.querySelector('.ps-hero');
      const layers = Array.from(el.querySelectorAll('[data-move]'), node => {
        const wide = vec(node.dataset.move);
        return {node, wide, small:node.dataset.moveSm ? vec(node.dataset.moveSm) : wide};
      });
      return {el, index, before, start, end:total, cut:el.dataset.cut || 'slice',
        origin:vec(el.dataset.origin), originSm:vec(el.dataset.originSm),
        baseOpacity:el.style.opacity, clip:el.style.clipPath,
        hero, spin:hero && world.ParallaxStudio.cylinder?.(hero),
        pose:vec(el.dataset.pose), mobile:vec(el.dataset.poseSm),
        copy:Array.from(el.querySelectorAll('.ps-copy')), layers,
        props:Array.from(el.querySelectorAll('[data-orbit]'), node => ({node, orbit:vec(node.dataset.orbit)}))};
    });
    const timeline = data.map(s => ({id:s.el.id, index:s.index, before:s.before/total,
      start:s.start/total, end:s.end/total, cut:s.cut}));
    const lag = testing ? 0 : Math.max(0, opts.lag ?? 48);
    let w, h, length, small, still, frame = 0, last = 0, prev = -1, p = 0, goal = 0;
    let mx = 0, my = 0, x = 0, y = 0;
    let active = [];
    const poseAt = s => {
      const v = small && s.mobile.length ? s.mobile : s.pose;
      return [v[0] ?? 50, v[1] ?? 50, v[2] ?? 68, v[3] ?? 0];
    };
    function content(s, phase, pose, turn, opacity, current, blend = 0, role = "hold") {
      const {el, hero} = s;
      el.inert = !current;
      for (const box of s.copy) {
        box.style.opacity = opacity;
        box.inert = opacity < .1;
      }
      for (const {node,wide,small:mobile} of s.layers) {
        const [dx=0,dy=0,k0=1,k1=k0,px=0] = small ? mobile : wide;
        const f = phase - 0.5;
        node.style.translate = 'calc(' + dx*f + '% + ' + x*px + 'px) calc(' + dy*f + '% + ' + y*px + 'px)';
        node.style.scale = mix(k0,k1,phase);
      }
      const [cx,cy,size,tilt] = pose;
      const X = cx*w/100 + x*9, Y = cy*h/100 + y*7;
      if (hero) {
        hero.style.transform = 'translate3d(' + X + 'px,' + Y + 'px,0) translate(-50%,-50%) rotate(' +
          (tilt + x*2.5) + 'deg) scale(' + size/100 + ')';
        if (s.spin) s.spin.paint(turn + x*0.045);
      }
      if (!still) for (const {node,orbit} of s.props) {
        const [a=0,rx=.4,ry=.17,loops=.3,axis=-24] = orbit;
        const u = a*rad + (phase*loops + .25*turn)*Math.PI*2;
        const radius = Math.min(size*h/100, w*.84);
        const z = Math.sin(u), lx = Math.cos(u)*rx*radius, ly = z*ry*radius;
        const cr = Math.cos(axis*rad), sr = Math.sin(axis*rad);
        const dx = X + cr*lx - sr*ly + x*z*16, dy = Y + sr*lx + cr*ly + y*z*14;
        node.style.zIndex = z > 0 ? 5 : 3;
        node.style.transform = 'translate3d('+dx+'px,'+dy+'px,0) translate(-50%,-50%) rotate('+
          (a + phase*130 + z*24)+'deg) scale(' + (.87+.26*z) + ')';
      }
      opts.render?.({scene:el,index:s.index,phase,pose,turn,opacity,p,x,y,w,h,small,still,current,
        role, blend, entry:role === 'in' ? blend : 1, exit:role === 'out' ? blend : 0});
    }
    function mask(incoming, t) {
      const {el,cut} = incoming;
      const k = ease(t);
      const custom = opts.cuts && Object.prototype.hasOwnProperty.call(opts.cuts,cut) && opts.cuts[cut];
      if (typeof custom === 'function') {
        el.style.clipPath = custom({t, k, w, h, small, scene:el}) || 'none';
      } else if (cut === 'iris') {
        const o = small && incoming.originSm.length ? incoming.originSm : incoming.origin;
        const cx = clamp((Number.isFinite(o[0]) ? o[0] : 50)/100)*w;
        const cy = clamp((Number.isFinite(o[1]) ? o[1] : 50)/100)*h;
        const radius = Math.hypot(Math.max(cx,w-cx), Math.max(cy,h-cy)) + 2;
        el.style.clipPath = 'circle(' + radius*k + 'px at ' + cx + 'px ' + cy + 'px)';
      } else if (cut === 'fade') {
        // Only fade the upper layer. Cross-fading both leaks the stage backdrop.
        el.style.opacity = k;
        el.style.clipPath = 'none';
      } else if (cut === 'wave') {
        const amp = Math.min(w*.07,h*.13);
        const base = mix(h+amp+2,-amp-2,k);
        const points = ['0 100%'];
        for (let j=0;j<=40;j++) {
          const y = base + amp*Math.sin((j/40+k*.36)*Math.PI*2);
          points.push(j*2.5 + '% ' + y.toFixed(2) + 'px');
        }
        el.style.clipPath = 'polygon(' + points.join(',') + ',100% 100%)';
      } else if (cut === 'veil') {
        // A textured moving foreground hides the seam along its opaque centre.
        const cy = mix(1.51,-.51,k);
        veil.style.display = 'block';
        veil.style.transform = 'translateY('+((cy-.5)*100)+'%)';
        el.style.clipPath = 'inset('+(clamp(cy)*100)+'% 0 0 0)';
      } else if (cut === 'doors') {
        const gap = 1 - ease(Math.min(t,1-t)/.46);
        left.style.display = right.style.display = 'block';
        left.style.transform = 'translateX(' + (-101*gap) + '%)';
        right.style.transform = 'translateX(' + (101*gap) + '%)';
        el.style.clipPath = t < .5 ? 'inset(0 100% 0 0)' : 'none';
      } else if (cut === 'pier') {
        const location = 100 - 200*ease(t);
        pier.style.display = 'block';
        pier.style.transform = 'translateX(calc(' + (w*(.5+location/100)) + 'px - 50%))';
        el.style.clipPath = 'inset(0 0 0 ' + (100*clamp(.5+location/100)) + '%)';
      } else {
        const d = Math.min(h*.14, w*.062);
        const cy = mix(h+d+12, -d-12, ease(t));
        const angle = Math.atan2(-2*d,w);
        el.style.clipPath = 'polygon(0 '+(cy+d)+'px,100% '+(cy-d)+'px,100% 125%,0 125%)';
        edge.style.display = 'block';
        edge.style.transform = 'translate(-50%,calc('+cy+'px - 50%)) rotate('+angle+'rad)';
      }
    }
    function draw() {
      const time = p*total;
      const i = Math.max(0, data.findLastIndex(s => s.start <= time));
      const a = data[i], b = time > a.end ? data[i+1] : null;
      const u = b ? clamp((time-a.end)/(b.start-a.end)) : 0;
      const k = ease(u);
      const phase = clamp((time-a.start)/(a.end-a.start));
      const chosen = b && u >= .5 ? b : a;
      const shown = b ? [a,b] : [a];
      for (const old of active) if (!shown.includes(old)) {
        old.el.removeAttribute('data-live');
        old.el.inert = true;
        old.el.style.clipPath = old.clip;
        old.el.style.opacity = old.baseOpacity;
      }
      active = shown;
      for (const node of fx) node.style.display = 'none';
      a.el.style.clipPath = 'none';
      a.el.style.opacity = a.baseOpacity;
      if (b) mask(b,u);
      const startPose = poseAt(a), endPose = b && poseAt(b);
      const pose = b && a.hero && b.hero ? startPose.map((v,j) => mix(v,endPose[j],k)) : null;
      const turn = (b ? mix(.04,.96,k) : .08*(phase-.5)) + i;
      content(a, phase, pose || startPose, pose ? turn : i+.08*(phase-.5), 1-ease(u/.37), chosen === a, u, b ? 'out' : 'hold');
      if (b) content(b, 0, pose || endPose, pose ? turn : i+.96, ease((u-.63)/.37), chosen === b, u, 'in');
      for (const s of shown) s.el.setAttribute('data-live','');
      select(chosen);
    }
    function select(chosen) {
      if (chosen.index === prev) return;
      prev = chosen.index;
      root.dataset.psActive = chosen.el.id || String(prev);
      opts.change?.(prev,chosen.el);
    }
    function followDocument() {
      // In normal flow all sections stay interactive. Track the one at screen centre.
      const line = innerHeight/2;
      let lo = 0, hi = shots.length;
      while (lo+1 < hi) {
        const mid = (lo+hi) >> 1;
        if (shots[mid].getBoundingClientRect().top <= line) lo = mid;
        else hi = mid;
      }
      select(data[lo]);
    }
    function tick(now) {
      frame = 0;
      if (still) return;
      const dt = Math.min(64, last ? now - last : 16);
      last = now;
      const alpha = lag ? 1-Math.exp(-dt/lag) : 1;
      p = mix(p,goal,alpha);
      x = mix(x,mx,alpha);
      y = mix(y,my,alpha);
      if (Math.abs(p-goal) < .000025) p = goal;
      if (Math.abs(x-mx) < .001) x = mx;
      if (Math.abs(y-my) < .001) y = my;
      draw();
      if (p !== goal || mx !== x || my !== y) wake();
      else last = 0;
    }
    function wake() { if (!still && !frame) frame = requestAnimationFrame(tick); }
    function scroll() {
      if (still) return followDocument();
      if (w !== stage.clientWidth) return;
      const value = clamp(-root.getBoundingClientRect().top/length);
      if (value === goal) return;
      goal = value;
      if (goal === 0 || goal === 1 || Math.abs(goal-p) > .25) p = goal;
      wake();
    }
    function layout() {
      const wasStill = still, oldHeight = h, oldWidth = w;
      const preserve = wasStill === false && goal > 0 && goal < 1;
      const short = Number(opts.minHeight ?? root.dataset.staticHeight);
      const nextStill = reduced.matches || opts.static === true || (short > 0 && innerHeight < short);
      let restore = -1;
      if (wasStill && !nextStill) {
        restore = shots.findIndex(el => {
          const rect = el.getBoundingClientRect();
          return rect.top <= innerHeight/2 && rect.bottom > innerHeight/2;
        });
      }
      still = nextStill;
      root.classList.toggle('ps-on', !still);
      root.classList.toggle('ps-still', still);
      root.classList.toggle('ps-test', testing);
      root.style.setProperty('--ps-run',total);
      w = stage.clientWidth;
      h = still ? shots[0].clientHeight : stage.clientHeight;
      small = w <= (opts.breakpoint ?? 700) || w/h < .93;
      length = Math.max(1,root.offsetHeight-stage.offsetHeight);
      // Resizing the track changes its physical length. Keep the current shot
      // across rotation, but leave ordinary address-bar changes to the browser.
      if (!still && preserve && oldWidth !== w && oldHeight !== h) {
        world.scrollTo({top:scrollY+root.getBoundingClientRect().top+goal*length,behavior:'instant'});
      } else if (still && preserve && prev >= 0) {
        go(prev,'instant');
      } else if (restore >= 0) {
        go(restore,'instant');
      }
      p = goal = still ? 0 : clamp(-root.getBoundingClientRect().top/length);
      x = mx = y = my = 0;
      prev = -1;
      active = [];
      for (const s of data) {
        s.el.removeAttribute('data-live');
        s.el.style.clipPath = s.clip;
        s.el.style.opacity = s.baseOpacity;
        s.el.inert = !still;
      }
      if (still) {
        delete root.dataset.psActive;
        for (const s of data) {
          h = s.el.clientHeight;
          content(s,.5,poseAt(s),0,1,true);
        }
        followDocument();
      } else draw();
    }
    function seek(value, behavior) {
      if (still || !Number.isFinite(value)) return false;
      const top = scrollY + root.getBoundingClientRect().top + clamp(value)*length;
      world.scrollTo({top,behavior:testing ? 'instant' : behavior || 'smooth'});
      return true;
    }
    function go(id, behavior) {
      const i = typeof id === 'number' ? id : shots.findIndex(el => el.id === id);
      if (!shots[i]) return false;
      const t = timeline[i];
      const target = i === 0 ? 0 : i === shots.length-1 ? 1 : (t.start + t.end)/2;
      if (!still) return seek(target,behavior);
      world.scrollTo({top:scrollY+shots[i].getBoundingClientRect().top,behavior:'instant'});
      return true;
    }
    function pointer(e) {
      if (still || testing || !fine.matches || e.pointerType === 'touch') return;
      const box = stage.getBoundingClientRect();
      mx = clamp((e.clientX-box.left)/w)*2-1;
      my = clamp((e.clientY-box.top)/h)*2-1;
      wake();
    }
    function reset() { mx = my = 0; wake(); }
    listen(world,'scroll',scroll);
    listen(world,'resize',layout);
    listen(world,'pageshow',layout);
    listen(reduced,'change',layout);
    listen(stage,'pointermove',pointer);
    listen(stage,'pointerleave',reset);
    listen(root,'click',e => {
      const trigger = e.target.closest('[data-ps-to]');
      if (trigger && !e.defaultPrevented && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey &&
          go(trigger.dataset.psTo)) e.preventDefault();
    },false);
    const resize = new ResizeObserver(layout);
    resize.observe(stage);
    root.ps = {timeline, go, seek, refresh:layout, get still(){return still;}, get progress(){return p;}, destroy() {
      controller.abort();
      resize.disconnect();
      cancelAnimationFrame(frame);
      for (const node of fx) node.remove();
      for (const s of data) {
        s.el.inert = false;
        s.el.removeAttribute('data-live');
        s.el.style.clipPath = s.clip;
        s.el.style.opacity = s.baseOpacity;
        s.spin?.destroy();
        if (s.hero) s.hero.style.transform = '';
        for (const box of s.copy) { box.style.opacity = ''; box.inert = false; }
        for (const {node} of s.layers) {node.style.translate = ''; node.style.scale = '';}
        for (const {node} of s.props) {node.style.transform = ''; node.style.zIndex = '';}
      }
      root.style.removeProperty('--ps-run');
      root.classList.remove('ps-on','ps-test','ps-still');
      delete root.dataset.psActive;
      delete root.ps;
    }};
    layout();
    return root.ps;
  }
  world.ParallaxStudio = Object.assign(world.ParallaxStudio || {}, {mount,track});
})(window);

