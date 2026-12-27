// The brush in the hand: a painted handle, and a tuft of hair that is drawn afresh at every moment,
// so that it presses down, spreads, drags behind the hand and draws together again when it is lifted.
const Brush = (() => {
  const W = 300, H = 440, OX = 108, OY = 318, TILT = .46, U = [Math.sin(TILT), -Math.cos(TILT)], N = [Math.cos(TILT), Math.sin(TILT)], TAU = Math.PI * 2;
  const rnd = s => () => (s = Math.imul(s ^ s >>> 15, 1 | s), s ^= s + Math.imul(s ^ s >>> 7, 61 | s), ((s ^ s >>> 14) >>> 0) / 4294967296);
  // handle: light, body, shade, outline; ferrule; bare hair
  const LOOK = [
    { h: ['#d8c79c', '#bfa673', '#8d7748', '#574527'], f: ['#a08a5e', '#6d5938'], hair: '#b9a37c', rough: 1 },
    { h: ['#c9ab7c', '#a78353', '#755633', '#432f1b'], f: ['#6a5a4a', '#362c24'], hair: '#e6dcc4', rough: .45 },
    { h: ['#a8685a', '#82402f', '#562318', '#33130d'], f: ['#c4bda9', '#867d69'], hair: '#b98350', rough: .3 },
    { h: ['#6b6562', '#3e3836', '#231f1f', '#141112'], f: ['#cfae66', '#8d6c30'], hair: '#e2d2b2', rough: .4 }
  ];
  let c, g, dpr = 2, type = 1, ink = [19, 17, 18], deep = 1, pole, on = false, raf;
  const S = { x: 0, y: 0, r: 8, p: 0, bx: 0, by: 0, vx: 0, vy: 0, dry: 0, up: 0, a: 0, B: 16, T: 0 };
  const hairs = Array.from({ length: 34 }, (_, i) => { const r = rnd(i * 91 + 7); r(); return { u: (i + .5) / 34 * 2 - 1, l: .86 + r() * .2, k: r() - .5, s: r() }; });
  // the handle is painted once, upright, in layered washes with a broken contour
  function paintPole() {
    const w = 26, h = 330, L = LOOK[type], r = rnd(type * 17 + 5); pole = document.createElement('canvas'); pole.width = w * 3; pole.height = h * 3; const q = pole.getContext('2d'); q.scale(3, 3);
    const half = y => 5.1 + 1.1 * (y / h) + (type < 2 ? .35 * Math.exp(-Math.pow(((y + 34) % 74 - 37) / 3.2, 2)) : .5 * Math.sin(y / h * Math.PI)), side = (s, k = 1, j = 0) => { for (let y = 0; y <= h; y += 3) q.lineTo(13 + s * half(y) * k + (r() - .5) * j, y); };
    q.beginPath(); q.moveTo(13 - half(0), 0); side(-1); for (let y = h; y >= 0; y -= 3) q.lineTo(13 + half(y), y); q.closePath(); q.save(); q.clip(); q.fillStyle = L.h[1]; q.fillRect(0, 0, w, h);
    for (let i = 0; i < 150; i++) { const y = r() * h, x = 7 + r() * 12, l = 14 + r() * 60; q.strokeStyle = r() < .5 ? L.h[0] : L.h[2]; q.globalAlpha = .05 + r() * .13; q.lineWidth = .3 + r() * 1.1; q.beginPath(); q.moveTo(x, y); q.lineTo(x + (r() - .5) * .8, y + l); q.stroke(); } // grain
    for (let i = 0; i < 26; i++) { const y = r() * h, x = 8 + r() * 10, R = 4 + r() * 13, G = q.createRadialGradient(x, y, 0, x, y, R); q.globalAlpha = .16; G.addColorStop(0, r() < .5 ? L.h[0] : L.h[2]); G.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = G; q.fillRect(0, y - R, w, R * 2); } // pooled wash
    let G = q.createLinearGradient(7, 0, 19.5, 0); G.addColorStop(0, L.h[2]); G.addColorStop(.22, 'rgba(0,0,0,0)'); G.addColorStop(.52, 'rgba(0,0,0,0)'); G.addColorStop(1, L.h[3]); q.globalAlpha = .62; q.fillStyle = G; q.fillRect(0, 0, w, h); q.globalAlpha = .28; G = q.createLinearGradient(8, 0, 14, 0); G.addColorStop(0, 'rgba(0,0,0,0)'); G.addColorStop(.5, L.h[0]); G.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = G; q.fillRect(0, 0, w, h);
    if (type < 2) for (let y = 40; y < h; y += 74) { q.globalAlpha = .55; q.strokeStyle = L.h[3]; q.lineWidth = 1; q.beginPath(); q.moveTo(6, y - .4); q.quadraticCurveTo(13, y + 1.6, 20, y - .4); q.stroke(); q.globalAlpha = .4; q.strokeStyle = L.h[0]; q.lineWidth = 1.2; q.beginPath(); q.moveTo(6, y + 1.8); q.quadraticCurveTo(13, y + 3.6, 20, y + 1.8); q.stroke(); }
    if (type === 3) for (let i = 0; i < 46; i++) { q.globalAlpha = .5; q.fillStyle = ['#b9cfc4', '#cfc0cf', '#d8cfae'][i % 3]; q.beginPath(); q.ellipse(9 + r() * 8, 150 + r() * 130, .5 + r() * 1.1, .4 + r() * .6, r() * 3, 0, TAU); q.fill(); }
    q.restore(); q.lineCap = 'round'; q.strokeStyle = L.h[3]; for (const s of [-1, 1]) for (let y = 0; y < h; y += 9) { if (r() < .16) continue; q.globalAlpha = (s > 0 ? .5 : .28) * (.5 + r() * .5); q.lineWidth = .35 + r() * .5; q.beginPath(); q.moveTo(13 + s * half(y), y); q.lineTo(13 + s * half(y + 9), y + 9); q.stroke(); }
    q.globalAlpha = 1; q.globalCompositeOperation = 'destination-out'; G = q.createLinearGradient(0, 0, 0, 120); G.addColorStop(0, 'rgba(0,0,0,1)'); G.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = G; q.fillRect(0, 0, w, 120); // it fades out where the hand would be
  }
  const mixc = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k | 0), hex = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), css = (v, a = 1) => `rgba(${v[0]},${v[1]},${v[2]},${a})`;
  function draw(ox = 0, oy = 0) {
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); if (S.a < .01) return; g.save(); g.translate(ox, oy); g.translate(OX, OY); g.globalAlpha = 1; g.lineCap = 'round'; g.lineJoin = 'round';
    const L = LOOK[type], B = S.B, p = S.p, len = B * 3.7, wf = B * .62, up = S.up, lift = up * B * 2.2; // the ferrule comes down as the hair gives way
    const D = len * (1 - .40 * p) + lift, F = [U[0] * D + S.bx * -.12, U[1] * D + S.by * -.12], tipUp = [U[0] * lift, U[1] * lift], tip = [tipUp[0] + S.bx, tipUp[1] + S.by], bn = Math.hypot(S.bx, S.by) || 1, bd = [S.bx / bn, S.by / bn];
    const belly = Math.max(wf * .9, S.r * (.66 + .22 * p) * (1 - up)), K = [tipUp[0] + U[0] * B * (.55 - .25 * p) - S.bx * .55, tipUp[1] + U[1] * B * (.55 - .25 * p) - S.by * .55];
    // shadow on the paper: tight and dark when pressed, wide and faint when lifted
    const o = lift * .8; for (const [len2, wid, al, off] of [[3.6, 1.05, .20, 2.1], [1.5, 1.0, .26, .5]]) { g.save(); g.translate(o + B * .1, o * .4 + B * .3); g.rotate(-.2); g.translate(B * off, 0); g.scale(B * (len2 + up), B * (wid + up * .8)); const R = g.createRadialGradient(-.35, 0, 0, 0, 0, 1), k = al * (1 - up * .75) * (.7 + .5 * p); R.addColorStop(0, `rgba(48,34,22,${k})`); R.addColorStop(.45, `rgba(48,34,22,${k * .45})`); R.addColorStop(1, 'rgba(48,34,22,0)'); g.fillStyle = R; g.fillRect(-1, -1, 2, 2); g.restore(); }
    const n = 16, at = (t, u = 0) => { const m = 1 - t, x = m * m * F[0] + 2 * m * t * K[0] + t * t * tip[0], y = m * m * F[1] + 2 * m * t * K[1] + t * t * tip[1]; let dx = 2 * m * (K[0] - F[0]) + 2 * t * (tip[0] - K[0]), dy = 2 * m * (K[1] - F[1]) + 2 * t * (tip[1] - K[1]); const q = Math.hypot(dx, dy) || 1; dx /= q; dy /= q; const mid = .55 + .12 * p, w = t < mid ? wf + (belly - wf) * Math.sin(t / mid * Math.PI / 2) : belly * Math.pow(Math.max(0, Math.cos((t - mid) / (1 - mid) * Math.PI / 2)), 1.3 - .25 * p); return [x - dy * w * u, y + dx * w * u]; };
    const bare = hex(L.hair), wet = mixc(bare, ink, deep), dark = mixc(wet, [8, 7, 8], .35), body = () => { g.beginPath(); for (let i = 0; i <= n; i++) g.lineTo(...at(i / n, -1)); for (let i = n; i >= 0; i--) g.lineTo(...at(i / n, 1)); g.closePath(); };
    body(); let G = g.createLinearGradient(F[0], F[1], tip[0], tip[1]); G.addColorStop(0, css(mixc(bare, wet, .35))); G.addColorStop(.16, css(mixc(bare, wet, .72))); G.addColorStop(.34, css(wet)); G.addColorStop(1, css(dark)); g.fillStyle = G; g.fill();
    // single hairs: they follow the bend, part from each other at the point, and catch a little light
    const part = (.04 + .16 * p + .5 * S.dry) * (.5 + L.rough * .8) * (1 - up * .8);
    for (const h of hairs) { const e = Math.min(1, h.l + .1), P = []; for (let i = 0; i <= 7; i++) { const t = i / 7 * e, u = h.u * (.93 + part * .16 * t); P.push(t <= 1 ? at(t * .985, u) : null); } const Q = P.filter(Boolean), z = Q.at(-1), a = part * B * .55, hx = bd[0] * p * a * h.l * 1.5 - bd[1] * h.k * a * p, hy = bd[1] * p * a * h.l * 1.5 + bd[0] * h.k * a * p;
      const lit = h.u < -.1 && h.s > .35; g.strokeStyle = lit ? css(mixc(wet, [214, 204, 188], .30), .5) : css(mixc(dark, bare, h.s * .12), .75); g.lineWidth = Math.max(.35, B * (.03 + h.s * .035)); g.beginPath(); g.moveTo(...Q[0]); for (let i = 1; i < Q.length; i++) g.lineTo(...Q[i]); g.stroke(); if (p > .05) { g.strokeStyle = css(dark, .85); g.lineWidth *= 1.2; g.beginPath(); g.moveTo(...z); g.lineTo(z[0] + hx, z[1] + hy); g.stroke(); } }
    // ferrule and handle
    g.save(); g.translate(F[0], F[1]); g.rotate(TILT); const fh = B * .78; G = g.createLinearGradient(-wf, 0, wf, 0); G.addColorStop(0, L.f[1]); G.addColorStop(.35, L.f[0]); G.addColorStop(1, L.f[1]); g.fillStyle = G; g.beginPath(); g.moveTo(-wf * 1.06, B * .1); g.quadraticCurveTo(0, B * .26, wf * 1.06, B * .1); g.lineTo(wf * .82, -fh); g.lineTo(-wf * .82, -fh); g.closePath(); g.fill(); g.strokeStyle = 'rgba(20,14,10,.30)'; g.lineWidth = .7; for (let i = 1; i < 4; i++) { const y = -fh * i / 4, k = wf * (1.02 - .2 * i / 4); g.beginPath(); g.moveTo(-k, y); g.quadraticCurveTo(0, y + B * .12, k, y); g.stroke(); }
    const ph = B * 15, pw = wf * 1.55 / 12.4 * 26; g.drawImage(pole, -pw / 2, -fh - ph + 1, pw, ph); g.restore(); g.restore(); c.style.opacity = S.a;
  }
  const spring = dt => { const n = Math.max(1, Math.ceil(dt / .008)), d = dt / n; for (let i = 0; i < n; i++) { S.vx += ((S.gx - S.bx) * 520 - S.vx * 30) * d; S.vy += ((S.gy - S.by) * 520 - S.vy * 30) * d; S.bx += S.vx * d; S.by += S.vy * d; } };
  function after(t) { // lifted: the hair springs together as the brush leaves the paper
    if (on) return; const dt = Math.min(.04, (t - (S.t || t)) / 1000 || .016); S.t = t; S.up += (1 - S.up) * Math.min(1, dt * 9); S.p += (0 - S.p) * Math.min(1, dt * 22); S.gx = S.gy = 0; spring(dt); S.hold -= dt; if (S.hold < 0) S.a = Math.max(0, S.a - dt * 4); draw(); if (S.a > 0) raf = requestAnimationFrame(after); else c.style.opacity = 0;
  }
  return {
    init(canvas) { c = canvas; dpr = Math.min(2, window.devicePixelRatio || 1); c.width = W * dpr; c.height = H * dpr; g = c.getContext('2d'); },
    dress(t, colour, load) { type = t; ink = colour; deep = load; paintPole(); },
    down() { cancelAnimationFrame(raf); if (!on) { S.p = 0; S.up = S.a > .3 ? S.up : .5; S.bx = S.by = S.vx = S.vy = S.gx = S.gy = 0; S.fresh = true; } on = true; },
    // x, y on the screen; r: half the width being drawn; B: the brush's own half width; p: how hard; d: heading; v: speed 0..1; dry 0..1
    move(x, y, r, B, p, dx, dy, v, dry, dt) {
      if (!on) return; S.B += (Math.max(8, Math.min(27, B)) - S.B) * (S.fresh ? 1 : .2); S.fresh = false; S.r = Math.min(r, S.B * 1.9); S.p += (p - S.p) * Math.min(1, dt * 18); S.up += (0 - S.up) * Math.min(1, dt * 20); S.a = Math.min(1, S.a + dt * 12); S.dry += (dry - S.dry) * Math.min(1, dt * 6);
      const k = S.B * (.4 + 2.1 * Math.min(1, v * 2.2)) * (.55 + .6 * p); S.gx = -dx * k; S.gy = -dy * k; spring(dt); c.style.transform = `translate(${x - OX}px,${y - OY}px)`; draw();
    },
    // a brush at rest for the shelf, its hair still clean
    rest(canvas, t) {
      const keep = { c, g, dpr, type, ink, deep, pole, S: { ...S } }; c = canvas; g = canvas.getContext('2d'); dpr = canvas.width / 72; type = t; ink = [70, 58, 48]; deep = .12; paintPole(); Object.assign(S, { bx: 0, by: 0, p: 0, up: 0, a: 1, B: 5.4, r: 5.4, dry: 0 }); draw(14 - OX, 64 - OY); const { S: s, ...v } = keep; ({ c, g, dpr, type, ink, deep, pole } = v); Object.assign(S, s); canvas.style.opacity = '';
    },
    lift() { if (!on) return; on = false; S.t = 0; S.hold = .16; raf = requestAnimationFrame(after); },
    gone() { on = false; cancelAnimationFrame(raf); S.a = 0; if (c) c.style.opacity = 0; }
  };
})();
