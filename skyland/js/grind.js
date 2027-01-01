// Grinding. The ink is a thin film on the stone: the stick wipes it aside, it closes again behind, and each turn
// leaves it darker. A small grid carries thickness, darkness, flow and ripples; a shader lights it at full resolution.
const Grind = (() => {
  const N = 72, M = 104, S = N * M, at = (i, j) => i + j * N, F = () => new Float32Array(S);
  function cvs(w, h) { const k = document.createElement('canvas'); k.width = w; k.height = h; return k; }
  let c, g, W, H, dpr, geo, stoneImg, u, v, d, p, dv, h, hv, th, t0, t1, pool, pack = new Float32Array(S * 4);
  let rub = 0, level = 0, auto = false, run = false, raf, last, tier = { stone: 0, stick: 0 }, S0, aim = null, sp = 0, cb, pour = 0, wetted = false, drops = [], T = 0, fast = 0, ph = 0, gl, glc = cvs(8, 8), U, tex = [];
  const clamp = (x, a, b) => x < a ? a : x > b ? b : x, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  function reset() { u = F(); v = F(); d = F(); p = F(); dv = F(); h = F(); hv = F(); th = F(); t0 = F(); t1 = F(); level = 0; pour = 0; wetted = false; drops = []; aim = null; auto = false; ph = -.6; sp = 0; fast = 0; S0 = { x: 0, y: 0, vx: 0, vy: 0, lx: 0, ly: 0, yaw: -.12 }; }
  // where water lies if left alone: level, so its shore follows the carved floor
  function lay() { pool = F(); for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) pool[at(i, j)] = Math.min(1.3, Math.max(0, geo.depth((i + .5) / N, (j + .5) / M) - .031) * 12); }
  function adv(q, o, k) { for (let j = 1; j < M - 1; j++) for (let i = 1; i < N - 1; i++) { const n = at(i, j), x = clamp(i - u[n] * k, .5, N - 1.5), y = clamp(j - v[n] * k, .5, M - 1.5), a = x | 0, b = y | 0, fx = x - a, fy = y - b, m = at(a, b); o[n] = (q[m] * (1 - fx) + q[m + 1] * fx) * (1 - fy) + (q[m + N] * (1 - fx) + q[m + N + 1] * fx) * fy; } }
  const rim = q => { for (let j = 0; j < M; j++) { q[at(0, j)] = q[at(1, j)]; q[at(N - 1, j)] = q[at(N - 2, j)]; } for (let i = 0; i < N; i++) { q[i] = q[i + N]; q[at(i, M - 1)] = q[at(i, M - 2)]; } };
  function fluid(dt) {
    adv(u, t0, dt); adv(v, t1, dt);[u, t0] = [t0, u];[v, t1] = [t1, v]; const f = Math.exp(-(1.5 + level * 1.6) * dt); for (let i = 0; i < S; i++) { u[i] *= f; v[i] *= f; } // darker ink is thicker
    for (let j = 1; j < M - 1; j++) for (let i = 1; i < N - 1; i++) { const n = at(i, j); dv[n] = -.5 * (u[n + 1] - u[n - 1] + v[n + N] - v[n - N]); p[n] *= .8; }
    for (let q = 0; q < 8; q++) for (let j = 1; j < M - 1; j++) for (let i = 1; i < N - 1; i++) { const n = at(i, j); p[n] = (dv[n] + p[n - 1] + p[n + 1] + p[n - N] + p[n + N]) * .25; }
    for (let j = 1; j < M - 1; j++) for (let i = 1; i < N - 1; i++) { const n = at(i, j); u[n] -= .5 * (p[n + 1] - p[n - 1]); v[n] -= .5 * (p[n + N] - p[n - N]); }
    adv(d, t0, dt); for (let j = 1; j < M - 1; j++) for (let i = 1; i < N - 1; i++) { const n = at(i, j); d[n] = t0[n] + .02 * (t0[n - 1] + t0[n + 1] + t0[n - N] + t0[n + N] - 4 * t0[n]); } rim(d);
    const back = (.95 - level * .3) * dt; adv(th, t1, dt * .35); for (let j = 1; j < M - 1; j++) for (let i = 1; i < N - 1; i++) { const n = at(i, j), r = Math.hypot(i / N - .5, (j / M - .42) * 1.4), E = pool[n] * ss(r - .12, r + .1, pour * 1.15); th[n] = t1[n] + .045 * (t1[n - 1] + t1[n + 1] + t1[n - N] + t1[n + N] - 4 * t1[n]) + (E - t1[n]) * Math.min(1, back); } rim(th);
    for (let s = 0; s < 2; s++) { for (let j = 1; j < M - 1; j++) for (let i = 1; i < N - 1; i++) { const n = at(i, j); hv[n] = (hv[n] + (h[n - 1] + h[n + 1] + h[n - N] + h[n + N] - 4 * h[n]) * .16) * (.965 - level * .03) - h[n] * .004; } for (let i = 0; i < S; i++) h[i] += hv[i]; }
  }
  const poke = (x, y, r, fn) => { for (let j = Math.max(1, y - r | 0); j < Math.min(M - 1, y + r + 1); j++) for (let i = Math.max(1, x - r | 0); i < Math.min(N - 1, x + r + 1); i++) { const q = 1 - Math.hypot(i - x, j - y) / r; if (q > 0) fn(at(i, j), q, i - x, j - y); } };

  function initGL() {
    gl = glc.getContext('webgl2', { premultipliedAlpha: false, preserveDrawingBuffer: true }); if (!gl) return;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); return o; }, P = gl.createProgram();
    gl.attachShader(P, sh(gl.VERTEX_SHADER, `#version 300 es
void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); gl_Position=vec4(p,0,1); }`));
    gl.attachShader(P, sh(gl.FRAGMENT_SHADER, `#version 300 es
precision highp float; uniform sampler2D F,R; uniform vec2 res,grid,stick; uniform float wet,asp; out vec4 o;
vec4 cub(vec2 uv){ vec2 p=uv*grid-.5,i=floor(p),f=p-i; vec2 a=(1.-f)*(1.-f)*(1.-f)/6.,b=(4.-6.*f*f+3.*f*f*f)/6.,e=f*f*f/6.,c=1.-a-b-e; vec2 s=a+b,t=c+e; vec2 q=(i-.5+b/s)/grid+0./grid,r=(i+1.5+e/t)/grid; q+=0.; 
  return mix(mix(texture(F,vec2(r.x,r.y)),texture(F,vec2(q.x,r.y)),s.x),mix(texture(F,vec2(r.x,q.y)),texture(F,vec2(q.x,q.y)),s.x),s.y); }
float hs(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y); }
// what the wet surface mirrors: pale daylight from the window side, fading into the room
float room(vec2 p){ vec2 q=(p-vec2(.74,.26))*mat2(.94,.34,-.34,.94); return .24*exp(-dot(q*vec2(3.2,2.),q*vec2(3.2,2.)))+.05*smoothstep(1.,0.,p.y); }
void main(){
  vec2 uv=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y)/res, e=1.1/grid; vec4 s=cub(uv);
  float gx=0.,gy=0.; { vec4 a=cub(uv+vec2(e.x,0)),b=cub(uv-vec2(e.x,0)),c=cub(uv+vec2(0,e.y)),d=cub(uv-vec2(0,e.y)); gx=(a.w-b.w)*.85+(a.z-b.z); gy=(c.w-d.w)*.85+(c.z-d.z); }
  float film=max(0.,s.x), k=max(0.,s.y), w=smoothstep(.008,.045,film+.016*(ns(uv*vec2(60.,60./asp))-.5));
  vec3 stone=texture(R,uv).rgb; vec3 base=stone*mix(1.,.80,w);
  // ink sinks light quickly where it is deep, and lets the stone show where the stick has just passed
  float od=k*(film*11.5+.25*w); vec3 col=base*exp(-od*vec3(1.,1.04,1.08)); col+=vec3(.022,.023,.027)*(1.-exp(-od))*w;
  vec2 n=vec2(gx,gy)*2.6; float still=exp(-dot(n,n)*3.);
  vec2 q=uv-stick; q.y/=asp; float shade=smoothstep(.02,.16,length(vec2(q.x*1.15,q.y-clamp(q.y,0.,.30))));
  float m=room(uv+n*.42)*mix(.35,1.,shade); float fr=.30+.16*(1.-exp(-od*1.4));
  float sp=pow(max(0.,dot(normalize(vec3(-n*1.7,1.)),normalize(vec3(-.42,-.55,.72)))),38.)*(1.-still)*1.6;
  col+=vec3(.86,.93,.95)*(m*fr+sp*.42)*w; o=vec4(col,1.);
}`)); gl.linkProgram(P); gl.useProgram(P); U = n => gl.getUniformLocation(P, n); gl.bindVertexArray(gl.createVertexArray());
    for (const i of [0, 1]) { tex[i] = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[i]); for (const [k, x] of [['TEXTURE_MIN_FILTER', 'LINEAR'], ['TEXTURE_MAG_FILTER', 'LINEAR'], ['TEXTURE_WRAP_S', 'CLAMP_TO_EDGE'], ['TEXTURE_WRAP_T', 'CLAMP_TO_EDGE']]) gl.texParameteri(gl.TEXTURE_2D, gl[k], gl[x]); }
    gl.uniform1i(U('F'), 0); gl.uniform1i(U('R'), 1);
  }
  function film() {
    const [bx, by, bw, bh] = geo.b; for (let i = 0; i < S; i++) { const o = i * 4; pack[o] = th[i]; pack[o + 1] = d[i]; pack[o + 2] = h[i]; pack[o + 3] = th[i] - pool[i]; } gl.viewport(0, 0, glc.width, glc.height); gl.activeTexture(gl.TEXTURE0); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, N, M, 0, gl.RGBA, gl.FLOAT, pack);
    gl.uniform2f(U('res'), glc.width, glc.height); gl.uniform2f(U('grid'), N, M); gl.uniform2f(U('stick'), pour > .6 ? (S0.x - bx) / bw : -9, (S0.y - by) / bh); gl.uniform1f(U('asp'), bw / bh); gl.drawArrays(gl.TRIANGLES, 0, 3); g.drawImage(glc, bx, by, bw, bh);
  }

  function frame(now) {
    if (!run) return; raf = requestAnimationFrame(frame); const real = Math.min(.3, (now - (last || now)) / 1000 || .016), dt = Math.min(.033, real); last = now; // 느린 기기에서도 먹은 문지른 시간만큼 갈린다
    T += dt; const [bx, by, bw, bh] = geo.b, s = geo.s;
    if (pour < 1) { pour = Math.min(1, pour + real / (aim || auto ? .7 : 2.6)); if (pour < .62) for (let i = Math.random() < dt * 34 ? 1 : 0; i--;) drops.push({ x: bx + bw * (.5 + Math.sin(T * 3) * .006 + (Math.random() - .5) * .008), y: by - 40, z: by + bh * (.36 + Math.random() * .03), v: 90 }); } // a thin thread of water from the dropper
    let tx, ty; const m = s * .16;
    if (auto) { // an unhurried hand: pulls a little quicker towards the body, wanders, and now and then slows for a breath
      const breath = .72 + .28 * Math.min(1, 1.35 + Math.sin(T * .52)); ph += dt * (2.75 + .55 * Math.sin(ph + .5) + .22 * Math.sin(T * 1.3)) * breath; const r = 1 + .13 * Math.sin(T * .37) + .06 * Math.sin(T * .91 + 2);
      tx = bx + bw * (.5 + .205 * r * Math.cos(ph) + .03 * Math.sin(T * .29)); ty = by + bh * (.60 + .135 * r * Math.sin(ph) + .025 * Math.sin(T * .23 + 1));
    } else if (aim) { tx = aim.x; ty = aim.y; } else { tx = S0.x; ty = S0.y; }
    tx = clamp(tx, bx + m * 1.35, bx + bw - m * 1.35); ty = clamp(ty, by + bh * .25, by + bh - m * .8);
    const ox = S0.x, oy = S0.y, K = 130, C = 21; S0.vx += ((tx - S0.x) * K - S0.vx * C) * dt; S0.vy += ((ty - S0.y) * K - S0.vy * C) * dt; S0.x += S0.vx * dt; S0.y += S0.vy * dt;
    // the hand leads and the foot drags, so the stick leans into its path and turns slightly in the fingers
    const V = Math.hypot(S0.vx, S0.vy) / bw, on = auto || aim, e = Math.min(1, dt * 7); sp += ((on ? V : 0) - sp) * Math.min(1, dt * 9);
    S0.lx += (clamp(S0.vx / s * .022, -.05, .05) - S0.lx) * e; S0.ly += (clamp(S0.vy / s * .016, -.035, .035) - S0.ly) * e; S0.yaw += (-.15 + clamp(S0.vx / s * .016, -.045, .045) + .02 * Math.sin(T * .6) - S0.yaw) * e;
    const gx = (S0.x - bx) / bw * N, gy = (S0.y - by) / bh * M, dx = (S0.x - ox) / bw * N, dy = (S0.y - oy) / bh * M, cu = N / bw;
    if (pour > .6) {
      const mv = Math.min(1, sp / 1.5), hw = s * .125 * cu, hd = s * .072 * .88 * cu, ca = Math.cos(S0.yaw), sa = Math.sin(S0.yaw), L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, steps = Math.max(1, Math.ceil(L / 1.5));
      for (let q = 0; q < steps; q++) { const f = q / steps, X = gx - dx * f, Y = gy - dy * f; poke(X, Y, hw + 6, (n, w, i, j) => {
        const a = Math.abs(i * ca + j * sa) - hw, b = Math.abs(-i * sa + j * ca) - hd, out = Math.max(a, b), foot = 1 - ss(-1, 1.4, out), lip = Math.exp(-Math.pow((out - 1.8) / 1.5, 2)), lead = Math.max(0, (i * ux + j * uy) / (hw + 3)); // pressed thin beneath, piled up in front
        th[n] += (.008 - th[n]) * foot * (.3 + .55 * mv); if (mv > .02) { th[n] = Math.min(1.2, th[n] + lip * lead * mv * .05 / steps * (th[n] > .02 ? 1 : 0)); u[n] += (dx / dt - u[n]) * w * .26; v[n] += (dy / dt - v[n]) * w * .26; d[n] += (foot + lip * .8) * mv * dt * (1.5 + level) * (.45 + .55 * Math.sin(i * 1.7 + j * .8 + T * 3)) / steps; h[n] += (lip * lead * .05 - foot * .03) * mv / steps; }
      }); }
      const go = Math.max(mv, Math.min(1, rub / bw / real / 1.5)); rub = 0; if (go > .02) level = Math.min(1, level + go * real / 13); // 손가락이 실제로 움직인 만큼
      fast = sp > 3.4 ? fast + dt : Math.max(0, fast - dt * 2); const goal = level * 1.15; for (let i = 0; i < S; i++) d[i] += (goal - d[i]) * dt * .30; // slowly evens out
    }
    fluid(dt); Sound.grind(pour > .6 ? Math.min(1, sp / 2.6) : 0); draw(dt); cb && cb(level, fast > .7, pour);
  }
  function draw(dt) {
    const [bx, by, bw, bh] = geo.b, s = geo.s; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); g.drawImage(stoneImg, 0, 0, W, H); g.save(); if (gl) film();
    const a = Math.min(1, Math.max(0, pour - .6) * 3.4), up = (1 - ss(0, 1, a)) * s * .5;
    if (a > 0) { // soft shade gathered at the foot, longer away from the window
      for (const [ox, oy, rx, ry, k] of [[-.05, .05, .30, .17, .30], [0, .012, .17, .085, .5]]) { g.save(); g.translate(S0.x + ox * s, S0.y + oy * s); g.rotate(S0.yaw); g.scale(rx * s, ry * s); const q = g.createRadialGradient(0, 0, .2, 0, 0, 1); q.addColorStop(0, `rgba(0,0,0,${k * a})`); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); }
    } g.restore();
    for (const q of drops) { q.v += 1000 * dt; q.y += q.v * dt; if (q.y > q.z) { q.done = 1; poke((q.x - bx) / bw * N, (q.z - by) / bh * M, 5, (n, w) => { hv[n] -= w * .022; th[n] += w * .017; }); if (!wetted) { wetted = true; Sound.play('pour', .42); } } else { g.fillStyle = `rgba(222,235,239,${.62 * Math.min(1, Math.max(0, (q.y - by + 34) / (bh * .16)))})`; g.beginPath(); g.ellipse(q.x, q.y, 1.5, 5 + q.v * .011, 0, 0, 7); g.fill(); } } drops = drops.filter(q => !q.done);
    if (a > 0) { g.save(); g.globalAlpha = a; g.translate(S0.x, S0.y - up); Tools.held(g, tier.stick, s, { yaw: S0.yaw, tx: .045 + S0.lx, ty: S0.ly, len: 1 - level * .07, wet: a * Math.min(1, .35 + level * 3) }); g.restore(); }
  }
  return {
    init(canvas) { c = canvas; g = c.getContext('2d'); reset(); initGL(); let off = [0, 0]; const pos = e => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
      // take hold of the stick where the finger lands on it; elsewhere it comes to the finger
      c.addEventListener('pointerdown', e => { c.setPointerCapture(e.pointerId); auto = false; const [x, y] = pos(e), s = geo.s, near = Math.abs(x - S0.x) < s * .3 && y < S0.y + s * .15 && y > S0.y - s * .75; off = near ? [S0.x - x, S0.y - y] : [0, s * .3]; aim = { x: x + off[0], y: y + off[1] }; cb && cb(level, false, pour); });
      c.addEventListener('pointermove', e => { if (aim) { const [x, y] = pos(e); rub += Math.hypot(x + off[0] - aim.x, y + off[1] - aim.y); aim = { x: x + off[0], y: y + off[1] }; } }); for (const k of ['pointerup', 'pointercancel']) c.addEventListener(k, () => { aim = null; });
      // 화면을 담은 앱이 손짓을 가로채 창을 끌거나 새로 고치지 못하게
      for (const k of ['touchstart', 'touchmove']) c.addEventListener(k, e => e.preventDefault(), { passive: false }); c.addEventListener('contextmenu', e => e.preventDefault());
      let sz = ''; new ResizeObserver(() => { const q = c.clientWidth + 'x' + c.clientHeight; if (run && c.clientHeight > 40 && q !== sz) this.size(); sz = q; }).observe(c); },
    size() { W = c.clientWidth; H = c.clientHeight; if (!W) return; dpr = Math.min(2, devicePixelRatio || 1); c.width = W * dpr; c.height = H * dpr; const w = Math.min(W * .7, H * .62, W > 560 ? 480 : 360), hh = Math.min(w * 1.32, H * .86), x = (W - w) / 2, y = (H - hh) * .62; stoneImg = cvs(c.width, c.height); const q = stoneImg.getContext('2d'); q.scale(dpr, dpr); const o = Tools.stone(q, x, y, w, hh, tier.stone); geo = { ...o, s: w * .70 }; lay(); S0.x = x + w * .56; S0.y = y + hh * .58;
      const [bx, by, bw, bh] = geo.b; glc.width = Math.round(bw * dpr); glc.height = Math.round(bh * dpr); if (gl) { const k = cvs(glc.width, glc.height); k.getContext('2d').drawImage(stoneImg, bx * dpr, by * dpr, bw * dpr, bh * dpr, 0, 0, k.width, k.height); gl.activeTexture(gl.TEXTURE1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, k); } },
    open(t, f, left = 0) { tier = t; cb = f; reset(); this.size(); if (left > 0) { level = left; pour = 1; wetted = true; th.set(pool); d.fill(left * 1.15); } // 쓰고 남은 먹이 있으면 물은 다시 붓지 않는다
      run = true; last = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); },
    close() { run = false; this._r = false; Sound.grind(0); }, pause(b) { if (b) { this._r = run || this._r; run = false; Sound.grind(0); } else if (this._r) { this._r = false; run = true; cancelAnimationFrame(raf); last = 0; raf = requestAnimationFrame(frame); } },
    auto(b) { auto = b === undefined ? !auto : b; return auto; }, get isAuto() { return auto; }, get level() { return level; }, set level(x) { level = x; }
  };
})();
