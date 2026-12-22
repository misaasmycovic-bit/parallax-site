/* Optional cylindrical label. The source image supplies the silhouette and trim. */
(function (world) {
  'use strict';
  const api = world.ParallaxStudio ||= {};
  api.cylinder = function cylinder(el) {
    const photo = el.querySelector(':scope > img');
    if (!photo || !el.dataset.cylinder || !el.dataset.label) return null;
    const [x0,y0,x1,y1] = el.dataset.cylinder.trim().split(/[,\s]+/).map(Number);
    if (!(x0 >= 0 && x1 <= 1 && x1>x0 && y0 >= 0 && y1 <= 1 && y1>y0)) {
      throw Error('data-cylinder expects left top right bottom, normalised to 0..1');
    }
    const repeats = Math.max(1, Math.round(Number(el.dataset.repeat) || 1));
    const offset = Number(el.dataset.offset) || 0;
    const arch = Number(el.dataset.arch) || 0;
    const saved = photo.style.opacity;
    const art = new Image();
    let canvas, ctx, shade, map, top, height, left, width, tiling;
    let last, requested, disposed = false;
    function prepare() {
      const ratio = Math.min(1, (innerWidth < 700 ? 950 : 1440)/photo.naturalHeight, 840/photo.naturalWidth);
      const W = Math.max(2,Math.round(photo.naturalWidth*ratio));
      const H = Math.max(2,Math.round(photo.naturalHeight*ratio));
      canvas = document.createElement('canvas');
      canvas.setAttribute('aria-hidden','true');
      canvas.width = W;
      canvas.height = H;
      ctx = canvas.getContext('2d');
      if (!ctx) return;
      left = Math.round(W*x0);
      top = Math.round(H*y0);
      width = Math.max(1, Math.round(W*x1)-left);
      height = Math.max(1, Math.round(H*y1)-top);
      // Pad both ends with the next tile. A seam can pass through a single strip.
      tiling = document.createElement('canvas');
      const tw = Math.min(3072, art.naturalWidth);
      tiling.width = tw*2;
      tiling.height = Math.min(1800,art.naturalHeight);
      const tc = tiling.getContext('2d');
      if (!tc) {ctx=null; return;}
      for (let i=0;i<2;i++) tc.drawImage(art,i*tw,0,tw,tiling.height);
      const project = u => Math.asin(2*u/width-1)*repeats/(Math.PI*2);
      map = Array.from({length:width}, (_, j) => {
        const v = 2*(j+.5)/width-1;
        const dx = project(j+1)-project(j);
        const dy = Math.round(arch*H*(1-Math.sqrt(1-v*v)));
        return [project(j)+.5+offset, Math.max(.5,dx*tw), top+dy, height-2*dy];
      });
      shade = ctx.createLinearGradient(left,0,left+width,0);
      for (const [pos,color] of [[0,'#0206127a'],[.08,'#10132625'],[.24,'#ffffff28'],
        [.39,'#ffffff00'],[.65,'#00000000'],[.86,'#0610253a'],[.94,'#ffffff14'],[1,'#090d1f61']]) {
        shade.addColorStop(pos,color);
      }
      el.append(canvas);
    }
    function paint(turn) {
      requested = turn;
      if (disposed || turn == null || !photo.naturalWidth || !art.naturalWidth) return;
      if (!canvas) prepare();
      if (!ctx) return;
      const shift = turn*repeats;
      if (last !== undefined && Math.abs(last - shift) < .00022) return;
      last = shift;
      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0,0,canvas.width,canvas.height);
      ctx.drawImage(photo,0,0,canvas.width,canvas.height);
      ctx.globalCompositeOperation = 'source-atop';
      for (let j=0;j<width;j++) {
        const [origin,sw,dy,dh] = map[j];
        const f = origin-shift;
        const sx = (f-Math.floor(f))*tiling.width*.5;
        ctx.drawImage(tiling,sx,0,sw,tiling.height,left+j,dy,1,dh);
      }
      ctx.fillStyle = shade;
      ctx.fillRect(left,top,width,height);
      ctx.globalCompositeOperation = 'source-over';
      photo.style.opacity = '0';
    }
    const ready = () => paint(requested);
    photo.addEventListener('load',ready);
    art.onload = ready;
    art.onerror = () => console.warn('Using product photo. Missing label',el.dataset.label);
    art.src = el.dataset.label;
    return {paint, destroy() {
      disposed = true;
      art.onload = art.onerror = null;
      photo.removeEventListener('load',ready);
      photo.style.opacity = saved;
      canvas?.remove();
      tiling = map = ctx = null;
    }};
  };
})(window);

