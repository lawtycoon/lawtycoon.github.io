// Grinding: the water in the bed is a small fluid grid stirred by the ink stick.
const Grind = (() => {
  const N = 56, M = 80, S = N * M, at = (i, j) => i + j * N; let c, g, W, H, dpr, geo, stoneImg, ink = cvs(N, M), ig = ink.getContext('2d'), im = ig.createImageData(N, M);
  function cvs(w, h) { const k = document.createElement('canvas'); k.width = w; k.height = h; return k; }
  let u, v, d, p, dv, h, hv, t0, t1, level = 0, auto = false, run = false, raf, last, tier = { stone: 0, stick: 0 }, S0 = { x: 0, y: 0, vx: 0, vy: 0, lx: 0, ly: 0 }, aim = null, sp = 0, cb, pour = 0, drops = [], T = 0, fast = 0;
  const F = () => new Float32Array(S);
  function reset() { u = F(); v = F(); d = F(); p = F(); dv = F(); h = F(); hv = F(); t0 = F(); t1 = F(); level = 0; pour = 0; drops = []; aim = null; auto = false; }
  function adv(q, o, k) { for (let j = 1; j < M - 1; j++) for (let i = 1; i < N - 1; i++) { const n = at(i, j); let x = i - u[n] * k, y = j - v[n] * k; x = x < .5 ? .5 : x > N - 1.5 ? N - 1.5 : x; y = y < .5 ? .5 : y > M - 1.5 ? M - 1.5 : y; const a = x | 0, b = y | 0, fx = x - a, fy = y - b, m = at(a, b); o[n] = (q[m] * (1 - fx) + q[m + 1] * fx) * (1 - fy) + (q[m + N] * (1 - fx) + q[m + N + 1] * fx) * fy; } }
  function fluid(dt) {
    const k = dt; adv(u, t0, k); adv(v, t1, k);[u, t0] = [t0, u];[v, t1] = [t1, v]; const f = Math.exp(-1.5 * dt); for (let i = 0; i < S; i++) { u[i] *= f; v[i] *= f; }
    for (let j = 1; j < M - 1; j++) for (let i = 1; i < N - 1; i++) { const n = at(i, j); dv[n] = -.5 * (u[n + 1] - u[n - 1] + v[n + N] - v[n - N]); p[n] *= .8; }
    for (let q = 0; q < 9; q++) for (let j = 1; j < M - 1; j++) for (let i = 1; i < N - 1; i++) { const n = at(i, j); p[n] = (dv[n] + p[n - 1] + p[n + 1] + p[n - N] + p[n + N]) * .25; }
    for (let j = 1; j < M - 1; j++) for (let i = 1; i < N - 1; i++) { const n = at(i, j); u[n] -= .5 * (p[n + 1] - p[n - 1]); v[n] -= .5 * (p[n + N] - p[n - N]); }
    adv(d, t0, k); for (let j = 1; j < M - 1; j++) for (let i = 1; i < N - 1; i++) { const n = at(i, j); d[n] = t0[n] + .035 * (t0[n - 1] + t0[n + 1] + t0[n - N] + t0[n + N] - 4 * t0[n]); }
    for (let j = 0; j < M; j++) { d[at(0, j)] = d[at(1, j)]; d[at(N - 1, j)] = d[at(N - 2, j)]; } for (let i = 0; i < N; i++) { d[i] = d[i + N]; d[at(i, M - 1)] = d[at(i, M - 2)]; }
    for (let s = 0; s < 2; s++) { for (let j = 1; j < M - 1; j++) for (let i = 1; i < N - 1; i++) { const n = at(i, j); hv[n] = (hv[n] + (h[n - 1] + h[n + 1] + h[n - N] + h[n + N] - 4 * h[n]) * .2) * .972; } for (let i = 0; i < S; i++) h[i] += hv[i]; }
  }
  const poke = (x, y, r, fn) => { for (let j = Math.max(1, y - r | 0); j < Math.min(M - 1, y + r + 1); j++) for (let i = Math.max(1, x - r | 0); i < Math.min(N - 1, x + r + 1); i++) { const q = 1 - Math.hypot(i - x, j - y) / r; if (q > 0) fn(at(i, j), q); } };
  function paint() {
    const D = im.data, wet = Math.min(1, pour); let avg = 0; for (let i = 0; i < S; i++) avg += d[i]; avg /= S;
    for (let j = 0; j < M; j++) { const deep = 1 - Math.min(1, Math.max(0, (j / M - .16) / .22)); for (let i = 0; i < N; i++) { const n = at(i, j), I = i && i < N - 1, J = j && j < M - 1, nx = I ? h[n + 1] - h[n - 1] : 0, ny = J ? h[n + N] - h[n - N] : 0; const k = d[n] * (1 + deep * .9), a = 1 - Math.exp(-k * 3.1); let gl = Math.max(0, -(nx * .8 + ny)) * 1.7; gl += Math.max(0, .12 - Math.abs((i / N) * .7 + (j / M) - .62 + (nx + ny) * .9)) * (.7 + 1.0 * a); gl = Math.min(.85, gl) * wet; const al = wet * (.10 + .88 * a), o = n * 4, A = Math.min(1, al + gl * .8), w = gl / (A + .001); D[o] = 14 + 205 * w; D[o + 1] = 15 + 212 * w; D[o + 2] = 18 + 218 * w; D[o + 3] = A * 255; } }
    ig.putImageData(im, 0, 0); return avg;
  }
  function frame(now) {
    if (!run) return; raf = requestAnimationFrame(frame); const dt = Math.min(.033, (now - (last || now)) / 1000 || .016); last = now; T += dt; const [bx, by, bw, bh] = geo.b, s = geo.s;
    if (pour < 1) { pour = Math.min(1, pour + dt / 2.6); if (Math.random() < dt * 4.2 && pour < .9) drops.push({ x: bx + bw * (.42 + Math.random() * .16), y: by - 40, z: by + bh * (.2 + Math.random() * .25), v: 0 }); }
    let tx, ty; const m = s * .16;
    if (auto) { const k = T * 2.5, r = 1 + .16 * Math.sin(T * .43); tx = bx + bw * (.5 + .22 * r * Math.cos(k) + .035 * Math.sin(T * .7)); ty = by + bh * (.61 + .165 * r * Math.sin(k) + .03 * Math.sin(T * .31)); } else if (aim) { tx = aim.x; ty = aim.y; } else { tx = S0.x; ty = S0.y; }
    tx = Math.max(bx + m * 1.7, Math.min(bx + bw - m * 1.7, tx)); ty = Math.max(by + bh * .24, Math.min(by + bh - m * .9, ty));
    // spring with friction: the stick drags behind the hand
    const ox = S0.x, oy = S0.y, K = 120, C = 19; S0.vx += ((tx - S0.x) * K - S0.vx * C) * dt; S0.vy += ((ty - S0.y) * K - S0.vy * C) * dt; S0.x += S0.vx * dt; S0.y += S0.vy * dt;
    const V = Math.hypot(S0.vx, S0.vy) / bw, on = auto || aim; sp += ((on ? V : 0) - sp) * Math.min(1, dt * 9); S0.lx += (S0.vx * .085 + s * .05 - S0.lx) * Math.min(1, dt * 6); S0.ly += (S0.vy * .05 - S0.ly) * Math.min(1, dt * 6);
    const gx = (S0.x - bx) / bw * N, gy = (S0.y - by) / bh * M, dx = (S0.x - ox) / bw * N, dy = (S0.y - oy) / bh * M;
    if (pour > .5) {
      const mv = Math.min(1, sp / 1.6); if (mv > .02) {
        const steps = 3; for (let q = 0; q < steps; q++) { const f = q / steps, X = gx - dx * f, Y = gy - dy * f; poke(X, Y, 8.5, (n, w) => { u[n] += (dx / dt - u[n]) * w * .3; v[n] += (dy / dt - v[n]) * w * .3; d[n] += w * mv * dt * .62 / steps; h[n] -= w * .012 * mv; }); }
        level = Math.min(1, level + mv * dt / 26);
      }
      fast = sp > 3.4 ? fast + dt : Math.max(0, fast - dt * 2);
      // the whole bed darkens towards what has been ground so far
      const goal = level * 1.15; for (let i = 0; i < S; i++) d[i] += (goal - d[i]) * dt * .55;
    }
    fluid(dt); Sound.grind(pour > .5 ? Math.min(1, sp / 2.6) : 0);
    draw(); cb && cb(level, fast > .7, pour);
  }
  function draw() {
    const [bx, by, bw, bh] = geo.b, s = geo.s; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); g.drawImage(stoneImg, 0, 0, W, H); paint(); g.save(); Tools.rr(g, bx + 1.5, by + 1.5, bw - 3, bh - 3, geo.br); g.clip(); g.imageSmoothingQuality = 'high'; g.drawImage(ink, bx, by, bw, bh);
    g.restore();
    for (const q of drops) { q.v += 16; q.y += q.v * .016; if (q.y > q.z) { q.done = 1; poke((q.x - bx) / bw * N, (q.z - by) / bh * M, 4, (n, w) => { hv[n] -= w * .3; }); Sound.play('drip', .5, .9); } else { g.fillStyle = 'rgba(225,238,242,.85)'; g.beginPath(); g.ellipse(q.x, q.y, 3, 5.5, 0, 0, 7); g.fill(); } } drops = drops.filter(q => !q.done);
    // stick: soft shadow, then body
    if (pour > .45) { const a = Math.min(1, (pour - .45) * 3); g.save(); g.globalAlpha = a; g.translate(S0.x, S0.y - (1 - a) * 40); g.save(); g.transform(1, 0, .9, .32, 0, 0); const q = g.createLinearGradient(0, 0, 0, -s * 1.1); q.addColorStop(0, 'rgba(0,0,0,.42)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(-s * .25, -s * 1.1, s * .52, s * 1.12); g.restore(); g.rotate(S0.lx / s * .10); Tools.stick(g, tier.stick, s, S0.lx, S0.ly, level > .02); g.restore(); }
  }
  return {
    init(canvas) { c = canvas; g = c.getContext('2d'); reset(); const pos = e => { const r = c.getBoundingClientRect(); aim = { x: e.clientX - r.left, y: e.clientY - r.top + geo.s * .32 }; }; c.addEventListener('pointerdown', e => { c.setPointerCapture(e.pointerId); auto = false; pos(e); cb && cb(level, false, pour); }); c.addEventListener('pointermove', e => { if (aim) pos(e); }); for (const k of ['pointerup', 'pointercancel']) c.addEventListener(k, () => { aim = null; }); },
    size() { W = c.clientWidth; H = c.clientHeight; if (!W) return; dpr = Math.min(2, devicePixelRatio || 1); c.width = W * dpr; c.height = H * dpr; const w = Math.min(W * .7, H * .62, 360), hh = Math.min(w * 1.32, H * .86), x = (W - w) / 2, y = (H - hh) * .62; stoneImg = cvs(c.width, c.height); const q = stoneImg.getContext('2d'); q.scale(dpr, dpr); const o = Tools.stone(q, x, y, w, hh, tier.stone); geo = { ...o, s: w * .5 }; S0.x = x + w / 2; S0.y = y + hh * .62; },
    open(t, f) { tier = t; cb = f; reset(); this.size(); run = true; last = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); },
    close() { run = false; Sound.grind(0); }, pause(b) { if (b) { this._r = run; run = false; Sound.grind(0); } else if (this._r) { run = true; last = 0; raf = requestAnimationFrame(frame); } },
    auto(b) { auto = b === undefined ? !auto : b; return auto; }, get isAuto() { return auto; }, get level() { return level; }, set level(x) { level = x; }
  };
})();
