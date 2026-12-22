/* Optional scroll camera. Right-handed world, Y up, degrees. No renderer required. */
(function (world) {
  'use strict';
  const api = world.ParallaxStudio ||= {};
  const rad = Math.PI / 180;
  const vec = v => Array.isArray(v) && v.length === 3 && [v[0],v[1],v[2]].every(Number.isFinite);
  const unit = v => {
    const n = Math.hypot(...v);
    if (n < 1e-10) throw RangeError('Camera needs a nonzero direction and up vector');
    return v.map(x => x/n);
  };
  const cross = ([a,b,c],[x,y,z]) => [b*z-c*y,c*x-a*z,a*y-b*x];
  const valid = n => Number.isFinite(n) && n > 0;
  function viewport(w,h) {
    if (!valid(w) || !valid(h)) throw RangeError('Camera needs a positive viewport');
  }

  // Interpolate each channel with a monotone cubic. Stop at extrema and hold repeated poses.
  api.camera = function camera(keys, {up=[0,1,0]}={}) {
    if (!Array.isArray(keys) || !keys.length || !vec(up)) throw TypeError('Expected camera keys and a 3D up vector');
    const axis = unit(up);
    const path = Array.from(keys, (key,i) => {
      const {p,position,target=[0,0,0],fov=45,roll=0} = key;
      if (!Number.isFinite(p) || p<0 || p>1 || (i && p<=keys[i-1].p) ||
          !vec(position) || !vec(target) || !valid(fov) || fov>=180 || !Number.isFinite(roll))
        throw RangeError('Invalid camera key #'+i+' (check p order, vectors, fov and roll)');
      if (position.every((v,j) => v===target[j])) throw RangeError('Camera and target coincide at key #'+i);
      return {p, v:[...position,...target,fov,roll]};
    });
    path.forEach((b,i) => {
      const a=path[i-1], c=path[i+1];
      b.slope=b.v.map((v,j) => {
        if (!a || !c) return 0;
        const l=b.p-a.p, r=c.p-b.p;
        const m=(v-a.v[j])/l, n=(c.v[j]-v)/r;
        return m*n <= 0 ? 0 : 3*(l+r)/((2*r+l)/m+(2*l+r)/n);
      });
    });
    function sample(p) {
      if (!Number.isFinite(p)) throw TypeError('Expected finite camera progress');
      const i=path.findIndex(k => k.p>=p);
      if (i<0) return path[path.length-1].v;
      const b=path[i];
      if (!i || b.p===p) return b.v;
      const a=path[i-1], d=b.p-a.p, u=(p-a.p)/d;
      return a.v.map((v,j) => v + (b.v[j]-v)*u*u*(3-2*u)
        + d*u*(1-u)*((1-u)*a.slope[j]-u*b.slope[j]));
    }
    function at(p) {
      const v=sample(p), position=v.slice(0,3), target=v.slice(3,6), fov=v[6], roll=v[7];
      const forward=unit(target.map((n,i)=>n-position[i]));
      let side=cross(forward,axis);
      if (Math.hypot(...side)<1e-8) side=cross(forward,Math.abs(forward[2])<.9 ? [0,0,-1] : [0,1,0]);
      side=unit(side);
      const top=cross(side,forward), c=Math.cos(roll*rad), s=Math.sin(roll*rad);
      const right=side.map((x,i)=>c*x-s*top[i]), up=top.map((x,i)=>c*x+s*side[i]);
      function projector(w,h,near=.01) {
        viewport(w,h);
        if (!valid(near)) throw RangeError('Expected positive near plane');
        const focal=.5*h/Math.tan(fov*rad*.5);
        const dot=(a,x,y,z)=>a[0]*x+a[1]*y+a[2]*z;
        const [ox,oy,oz]=position;
        function screen(x,y,z,depth) {
          const scale=focal/depth;
          return {x:w/2+dot(right,x,y,z)*scale, y:h/2-dot(up,x,y,z)*scale, depth, scale};
        }
        function project(x,y,z) {
          x-=ox; y-=oy; z-=oz;
          const depth=dot(forward,x,y,z);
          return depth>=near ? screen(x,y,z,depth) : null;
        }
        // Clip the line in 3D before dividing by depth.
        project.segment = (a,b) => {
          const u=a.map((n,i)=>n-position[i]), v=b.map((n,i)=>n-position[i]);
          const du=dot(forward,...u), dv=dot(forward,...v);
          if (du<near && dv<near) return null;
          const cut=()=>screen(...u.map((n,i)=>n+(v[i]-n)*(near-du)/(dv-du)),near);
          return [du<near ? cut() : screen(...u,du), dv<near ? cut() : screen(...v,dv)];
        };
        return project;
      }
      function applyTo(cam,w,h) {
        viewport(w,h);
        cam.position.set(...position);
        cam.up.set(...up);
        cam.lookAt(...target);
        if (cam.fov!==fov || cam.aspect!==w/h) {
          cam.fov=fov; cam.aspect=w/h; cam.updateProjectionMatrix();
        }
        cam.updateMatrixWorld();
        return cam;
      }
      return {position,target,fov,roll,forward,right,up,projector,applyTo};
    }
    return {at};
  };
})(window);
