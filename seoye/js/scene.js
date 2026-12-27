// The room: far view, swaying trees, weather, then the room itself in front with a hole for the window.
const Scene = (() => {
  const rnd = s => () => (s = s + 0x6D2B79F5 | 0, ((t => ((t = Math.imul(t ^ t >>> 15, t | 1), t ^= t + Math.imul(t ^ t >>> 7, t | 61)), ((t ^ t >>> 14) >>> 0) / 4294967296))(s)));
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); return c; };
  const TAU = Math.PI * 2;
  const SKY = {
    rain: ['#a9b5b8', '#c9cfcb', '#8d9b9b'], wind: ['#b9cbd0', '#ecdfc2', '#8b9688'], birds: ['#b5d3d6', '#f3ead0', '#7f9f93']
  };
  let c, x, W, H, dpr, place = 'cottage', wx = 'rain', back, front, sprites = [], hole, desk, parts = [], birds = [], raf, last = 0, calm = false, still = matchMedia('(prefers-reduced-motion:reduce)').matches;

  function grain(g, w, h, r, n, a) { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${r() < .5 ? '0,0,0' : '255,240,210'},${a * r()})`; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); } }
  function mountain(g, w, base, amp, col, seed, mist) {
    const r = rnd(seed), k = [r() * 6, r() * 6, r() * 6]; g.beginPath(); g.moveTo(0, base + amp);
    for (let i = 0; i <= w; i += 3) { const t = i / Math.max(w, 420); g.lineTo(i, base - amp * (.5 + .32 * Math.sin(t * 5 + k[0]) + .2 * Math.sin(t * 11 + k[1]) + .05 * Math.sin(t * 37 + k[2]) + .02 * Math.sin(t * 90))); }
    g.lineTo(w, base + amp); g.closePath(); const q = g.createLinearGradient(0, base - amp, 0, base + amp * .55); q.addColorStop(0, col); q.addColorStop(1, mist); g.fillStyle = q; g.fill(); g.save(); g.clip(); for (let i = 0; i < w * 1.3; i++) { const X = r() * w, Y = base - amp * .9 + Math.pow(r(), 1.5) * amp * 1.2; g.fillStyle = `rgba(45,58,58,${.02 + r() * .07})`; g.beginPath(); g.ellipse(X, Y, 2 + r() * 7, 1 + r() * 2.4, -.2 + r() * .4, 0, TAU); g.fill(); } g.restore();
  }
  function wood(g, X, Y, w, h, base, seed, vert) {
    const r = rnd(seed); g.save(); g.beginPath(); g.rect(X, Y, w, h); g.clip(); g.fillStyle = base; g.fillRect(X, Y, w, h);
    const L = vert ? h : w, T = vert ? w : h, n = Math.max(6, T / 2.4 | 0);
    for (let i = 0; i < n; i++) { const o = r() * T, p = r() * 6, a = 1 + r() * 4; g.strokeStyle = r() < .6 ? `rgba(20,8,0,${.05 + r() * .13})` : `rgba(255,214,160,${.03 + r() * .07})`; g.lineWidth = .5 + r() * 1.6; g.beginPath(); for (let j = 0; j <= L; j += 14) { const d = o + Math.sin(j / 120 + p) * a + Math.sin(j / 37 + p) * .6; vert ? g.lineTo(X + d, Y + j) : g.lineTo(X + j, Y + d); } g.stroke(); }
    g.restore();
  }
  // --- things that sway: each is a sprite pinned at its foot
  function bamboo(h, seed, dark) {
    const w = h * .62, s = cv(w * dpr, h * dpr), g = s.getContext('2d'), r = rnd(seed); g.scale(dpr, dpr); const n = 3 + (r() * 2 | 0);
    for (let k = 0; k < n; k++) {
      const bx = w * (.3 + .4 * (k + r() * .6) / n), top = h * (.04 + r() * .2), lean = (r() - .5) * w * .3, col = dark ? [62, 88, 70] : [96, 124, 92]; const sh = 1 - k * .1; const at = t => [bx + lean * (1 - t) * (1 - t), top + (h - top) * t];
      const m = 8; for (let i = 0; i < m; i++) { const a = at(i / m), b = at((i + .94) / m), lw = Math.max(1.2, h * .011 * (.55 + .5 * i / m)); g.strokeStyle = `rgb(${col.map(v => v * sh | 0)})`; g.lineWidth = lw; g.lineCap = 'butt'; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); g.strokeStyle = 'rgba(235,245,215,.25)'; g.lineWidth = lw * .25; g.beginPath(); g.moveTo(a[0] - lw * .2, a[1]); g.lineTo(b[0] - lw * .2, b[1]); g.stroke(); }
      for (let i = 0; i < 26; i++) { const t = Math.pow(r(), 1.3) * .75, p = at(t), dir = r() < .5 ? -1 : 1, tw = h * (.03 + r() * .07), qx = p[0] + dir * tw, qy = p[1] + tw * (.1 + r() * .5); for (let j = 0; j < 4; j++) leaf(g, qx, qy, Math.PI / 2 - dir * (.15 + j * .32 + r() * .2), h * (.05 + r() * .05), h * .007 + 1, `rgba(${[col[0] + r() * 30 - 22, col[1] + r() * 30 - 18, col[2] + r() * 18 - 18].map(v => v | 0)},${.72 + r() * .28})`); }
    }
    return s;
  }
  function leaf(g, X, Y, a, l, w, col) { g.save(); g.translate(X, Y); g.rotate(a); g.fillStyle = col; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * .3, -w, l, 0); g.quadraticCurveTo(l * .3, w, 0, 0); g.fill(); g.restore(); }
  function pine(h, seed) {
    const w = h * 1.1, s = cv(w * dpr, h * dpr), g = s.getContext('2d'), r = rnd(seed); g.scale(dpr, dpr); const P = [[.42, 1], [.45, .78], [.38, .6], [.5, .42], [.46, .24]].map(p => [p[0] * w, p[1] * h]);
    g.lineCap = 'round'; g.lineJoin = 'round'; for (const [lw, col] of [[.055, '#4b3a30'], [.034, '#66503f']]) { for (let i = 0; i < 4; i++) { g.strokeStyle = col; g.lineWidth = h * lw * (1 - i * .19); g.beginPath(); g.moveTo(...P[i]); g.lineTo(...P[i + 1]); g.stroke(); } }
    const pad = (X, Y, R) => { for (let i = 0; i < 150; i++) { const a = r() * TAU, d = Math.sqrt(r()), px = X + Math.cos(a) * R * d, py = Y + Math.sin(a) * R * .3 * d, up = -Math.PI / 2 + (px - X) / R * .9 + (r() - .5) * .8, L = h * (.025 + r() * .025), k = .5 + r() * .5 - (py - Y) / R; g.strokeStyle = `rgba(${40 + 45 * k | 0},${70 + 48 * k | 0},${56 + 26 * k | 0},.85)`; g.lineWidth = 1; g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(up) * L, py + Math.sin(up) * L); g.stroke(); } };
    for (const [i, X, Y, R] of [[1, .2, .62, .17], [2, .7, .52, .2], [2, .16, .42, .14], [3, .74, .3, .17], [4, .3, .24, .17], [4, .52, .13, .18]]) { g.strokeStyle = '#523f33'; g.lineWidth = h * .010; g.beginPath(); g.moveTo(...P[i]); g.quadraticCurveTo((P[i][0] + X * w) / 2, P[i][1], X * w, Y * h); g.stroke(); pad(X * w, Y * h, R * w); }
    return s;
  }
  function tree(h, seed, pal) {
    const w = h * .95, s = cv(w * dpr, h * dpr), g = s.getContext('2d'), r = rnd(seed); g.scale(dpr, dpr); g.lineCap = 'round';
    const br = (X, Y, a, l, lw, d) => { const nx = X + Math.cos(a) * l, ny = Y + Math.sin(a) * l; g.strokeStyle = '#54453a'; g.lineWidth = lw; g.beginPath(); g.moveTo(X, Y); g.lineTo(nx, ny); g.stroke(); if (d) for (let i = 0; i < 3; i++) br(nx, ny, a + (i - 1) * .5 + (r() - .5) * .4, l * .72, lw * .6, d - 1); };
    br(w / 2, h, -Math.PI / 2, h * .3, h * .035, 3);
    for (let i = 0; i < 900; i++) { const a = r() * TAU, d = Math.sqrt(r()), X = w / 2 + Math.cos(a) * w * .43 * d, Y = h * .36 + Math.sin(a) * h * .31 * d, q = pal[Math.min(pal.length - 1, ((Y / h - .05) / .62 + (r() - .5) * .5) * pal.length | 0)] || pal[0]; g.fillStyle = q; g.globalAlpha = .55 + r() * .4; g.beginPath(); g.ellipse(X, Y, h * .012 + r() * h * .014, h * .007 + r() * h * .01, r() * 3, 0, TAU); g.fill(); }
    return s;
  }
  // Turn a drawn layer into a light-colour ink painting: colour bleeds softly, edges become brush lines, pulp shows through.
  let grit; function wash(k, o) {
    const w = k.width, h = k.height, g = k.getContext('2d', { willReadFrequently: true }), a = g.getImageData(0, 0, w, h), A = a.data, q = Math.max(3, Math.round(4 * dpr)), m = cv(w / q, h / q), mg = m.getContext('2d'), n = cv(w, h), ng = n.getContext('2d', { willReadFrequently: true }); mg.imageSmoothingQuality = ng.imageSmoothingQuality = 'high'; mg.drawImage(k, 0, 0, m.width, m.height); ng.drawImage(m, 0, 0, w, h); const B = ng.getImageData(0, 0, w, h).data;
    if (!grit) { const r = rnd(12), S = 256, f = new Float32Array(S * S); for (const [z, v] of [[4, .5], [16, .7], [64, .9]]) { const L = Array.from({ length: z * z }, () => r() - .5), e = S / z; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const X = x / e, Y = y / e, i = X | 0, j = Y | 0; let u = X - i, t = Y - j; u = u * u * (3 - 2 * u); t = t * t * (3 - 2 * t); const p = (I, J) => L[I % z + (J % z) * z]; f[x + y * S] += v * ((p(i, j) * (1 - u) + p(i + 1, j) * u) * (1 - t) + (p(i, j + 1) * (1 - u) + p(i + 1, j + 1) * u) * t); } } for (let i = 0; i < f.length; i++) f[i] += (r() - .5) * .5; grit = f; }
    const P = [246, 238, 219], lum = i => A[i] * .3 + A[i + 1] * .59 + A[i + 2] * .11;
    for (let y = 0; y < h; y++) for (let x0 = 0; x0 < w; x0++) {
      const i = (x0 + y * w) * 4; if (!A[i + 3]) continue; const ba = B[i + 3] || 1, low = o.deskY && y > o.deskY, mixS = low ? .5 : o.sharp, N = grit[(x0 & 255) + (y & 255) * 256];
      let R = B[i] * (1 - mixS) + A[i] * mixS, G = B[i + 1] * (1 - mixS) + A[i + 1] * mixS, C = B[i + 2] * (1 - mixS) + A[i + 2] * mixS; const L = R * .3 + G * .59 + C * .11, ds = low ? .25 : o.gray; R += (L - R) * ds; G += (L - G) * ds; C += (L - C) * ds; const e = low ? .72 : o.lift, t = 1 + N * (low ? .05 : .055);
      let ink = 0; if (!low && x0 < w - 1 && y < h - 1 && A[i + 7] && A[i + w * 4 + 3]) { const l = lum(i); ink = Math.min(1, Math.max(0, Math.hypot(lum(i + 4) - l, lum(i + w * 4) - l) - o.th) * o.line) * (.7 + N * .8); }
      const d = 1 - ink * .72; A[i] = P[0] * Math.pow(R / 255, e) * t * d; A[i + 1] = P[1] * Math.pow(G / 255, e) * t * d; A[i + 2] = P[2] * Math.pow(C / 255, e) * t * d;
    } g.putImageData(a, 0, 0);
  }
  // rooms painted with Gemini. box: the part of the painting used, in its own units; holes: the panes cut out so
  // weather moves behind them; culms: x, foot, height, lean, curve, thickness, depth (0 far .. 1 near)
  const ROOM = {
    cottage: { img: new Image(), box: [62, 432, 1066, 1330], holes: [[[0.3157, 0.1904], [0.6982, 0.1904], [0.6982, 0.8686], [0.7799, 0.9243], [0.7799, 0.9376], [0.2371, 0.9376], [0.2371, 0.9243], [0.3157, 0.8686]]], soft: .2, edge: .07, sun: [.60, .36], desk: '#b08e69', line: '#6b4c36',
      culms: [[440, 1290, 470, .03, .16, 4, .15], [712, 1290, 400, -.04, -.22, 4, .2], [402, 1290, 610, .01, .26, 6.5, .75], [746, 1290, 480, -.03, -.34, 6, .7], [380, 1290, 400, .06, .50, 5.5, 1]] },
    office: { img: new Image(), box: [0, 530, 1125, 1502], holes: [[[0.3342, 0.0556], [0.6676, 0.0556], [0.6676, 0.2305], [0.3342, 0.2305]], [[0.3422, 0.2654], [0.4844, 0.2654], [0.4844, 0.7335], [0.3422, 0.7335]], [[0.5173, 0.2654], [0.6596, 0.2654], [0.6596, 0.7335], [0.5173, 0.7335]]], soft: .02, edge: .014, shelf: [.8015, .738, .866], sun: [.585, .335], desk: '#b98d62', line: '#5d4030', hang: .5,
      culms: [[418, 1262, 330, .02, .14, 3.4, .2], [716, 1262, 300, -.03, -.20, 3.4, .25], [392, 1262, 455, .01, .20, 5, .75], [738, 1262, 400, -.02, -.24, 5, .7]] }
  };
  // two open rooms painted whole: a pavilion by the sea, and a mountain temple
  // paintings are files of their own: the place one sits in comes first, the others once it has arrived
  const bring = i => { if (i.later) { const u = i.later; i.later = ''; i.src = u; } return i; };
  function supply() {
    const now = [(HALL[place] || ROOM[place]).img, ...(place === 'temple' ? [STATUE] : [])].map(bring), rest = () => [...Object.values(CARD), ...Object.values(ROOM).map(v => v.img), ...Object.values(HALL).map(v => v.img), STATUE, CHILD].forEach(bring);
    Promise.race([Promise.all(now.map(i => i.complete && i.naturalWidth || new Promise(ok => { i.addEventListener('load', ok, { once: true }); i.addEventListener('error', ok, { once: true }); }))), new Promise(ok => setTimeout(ok, 6000))]).then(rest);
  }
  const HALL = {
    // painted whole, in units of its own, 2000 wide and h high: the opening, the land before the water, the horizon, the sun
    sea: { img: new Image(), box: [0, 0, 1000, 1000], culms: [], desk: '#a98d70', line: '#4d3b2c', h: 855, right: 1800, sun: [935, 400], sky: 566, water: 604,
      hole: [[330, 262], [1672, 262], [1672, 746], [330, 746]], land: [[1108, 580], [1236, 548], [1440, 452], [1680, 452], [1680, 750], [1362, 750], [1402, 664], [1330, 642], [1212, 652], [1108, 622]] },
    temple: { img: new Image(), box: [0, 0, 1000, 1000], culms: [], desk: '#a28465', line: '#4d3b2c', h: 893, right: 1558, sun: [1165, 300], sky: 470, statue: 1462, sill: 882,
      hole: [[443, 208], [1558, 208], [1558, 858], [443, 858]] }
  };
  const room = () => HALL[place] || ROOM[place], painted = () => ROOM[place]?.img.naturalWidth > 0;
  for (const k in ROOM) ROOM[k].img.onload = () => { if (c && (place === k || wall.length)) build(); };
  for (const k in HALL) HALL[k].img.onload = () => { if (c && place === k) build(); };
  HALL.sea.img.later = 'img/room-sea.webp';
  HALL.temple.img.later = 'img/room-temple.webp';
  const STATUE = new Image(); STATUE.onload = () => { if (c && place === 'temple') build(); }; STATUE.later = 'img/statue.webp';
  ROOM.cottage.img.later = 'img/room-cottage.webp';
  ROOM.office.img.later = 'img/room-office.webp';
  /* Living bamboo. Wind travels across the window as a field; every culm is a slow, lightly damped spring,
     every twig a quicker one hung on it, every leaf quicker still. Each is pushed by the wind and by the
     movement of what carries it, so motion runs from stem to leaf tip with a natural lag. */
  let grove = null;
  function plant(ix, iw) {
    const [bx, by, bx1, by1] = room().box, r = rnd(31), u = desk / (by1 - by), X = v => ix + (v - bx) / (bx1 - bx) * iw, Y = v => (v - by) * u, L = [];
    for (const [x, y, h, lean, cur, th, z] of room().culms) {
      const twigs = [], n = 3 + (h / 75 | 0); for (let i = 0; i < n; i++) { const s = .34 + .66 * (i + .4 * r()) / (n - .6), d = i === n - 1 ? 0 : (i % 2 ? 1 : -1), leaves = [], m = 4 + (r() * 3 | 0); for (let k = 0; k < m; k++) leaves.push({ a: (k - (m - 1) / 2) * .46 + (r() - .5) * .22, l: (44 + r() * 26) * u * (.78 + .3 * z) * (1 - .16 * Math.abs(k - (m - 1) / 2)), w: (4.6 + r() * 1.8) * u * (.8 + .3 * z), at: .62 + .38 * r(), q: 0, v: 0, f: 13 + r() * 9, z: 1.6 + r() * 1.6, p: r() * 6.3, t: .82 + r() * .18, g: r() });
        twigs.push({ s: Math.min(1, s), d, l: (d ? 26 + r() * 26 : 12) * u, a: d ? d * (.75 + r() * .35) : 0, q: 0, v: 0, f: 6.2 + r() * 2.6, z: .9 + r() * .5, p: r() * 6.3, leaves }); }
      L.push({ x: X(x), y: Y(y), h: h * u, lean, cur, th: th * u, z, q: 0, v: 0, f: 2.3 + 60 / h + r() * .5, d: .42 + r() * .16, p: r() * 6.3, twigs });
    }
    return { L, u };
  }
  const swell = (t, s) => Math.sin(t * .37 + s) * .5 + Math.sin(t * .83 + s * 1.7) * .3 + Math.sin(t * 1.71 + s * .6) * .2; // slow, never quite repeating
  const windAt = (X, T) => { const t = T - X / 240, g = Math.max(0, swell(t * 1.15, 1.3) + .28); return wx === 'wind' ? .34 + 1.25 * g * g + .10 * swell(t * 3.1, 4) : wx === 'rain' ? .10 + .30 * g * g + .05 * swell(t * 2.6, 2) : .05 + .20 * g * g + .04 * swell(t * 1.9, 5); };
  function drawGrove(T, dt) {
    const { L, u } = grove, N = 14, sub = Math.max(1, Math.ceil(dt / .012)), h = dt / sub;
    for (const b of L) {
      const w = windAt(b.x, T);
      if (!still) for (let k = 0; k < sub; k++) {
        const acc = b.f * b.f * (w * .42 - b.q) - b.d * 2 * b.v; b.v += acc * h; b.q += b.v * h; // stem
        for (const t of b.twigs) {
          const tw = windAt(b.x + t.s * 40, T + .05 * t.p), ta = t.f * t.f * (tw * .55 - b.v * .10 * t.s - t.q) - t.z * 2 * t.v; t.v += ta * h; t.q += t.v * h;
          for (const f of t.leaves) { const flut = tw * (.16 * Math.sin(T * (7.5 + f.g * 3) + f.p) + .09 * Math.sin(T * (12.1 + f.g * 4) + f.p * 2)), fa = f.f * f.f * (tw * .5 + flut - (t.v + b.v * t.s) * .035 - f.q) - f.z * 2 * f.v; f.v += fa * h; f.q += f.v * h; }
        }
      }
      if (wx === 'rain' && !still) for (const t of b.twigs) for (const f of t.leaves) if (Math.random() < dt * .11) { f.v += (Math.cos(f.a) > 0 ? 1 : -1) * (f.a < 0 ? -1 : 1) * (2.2 + Math.random() * 2.4); t.v += (t.d || 1) * .35; } // a drop lands
      const far = 1 - b.z, C = (d, a) => `rgba(${62 + far * 74 + d | 0},${84 + far * 66 + d | 0},${72 + far * 72 + d | 0},${a * (.94 - far * .48)})`, P = [[b.x, b.y, b.lean]]; let X = b.x, Y = b.y;
      for (let i = 1; i <= N; i++) { const s = i / N, a = b.lean + b.cur * s * s + b.q * (.25 * s + .75 * s * s) * .85; X += Math.sin(a) * b.h / N; Y -= Math.cos(a) * b.h / N; P.push([X, Y, a]); }
      const at = s => { const k = Math.min(N - 1e-6, s * N), i = k | 0, q = k - i; return [0, 1, 2].map(j => P[i][j] * (1 - q) + P[i + 1][j] * q); };
      x.lineCap = 'butt'; for (let j = 0, J = 7; j < J; j++) { const s0 = j / J, s1 = (j + 1) / J - .012, A = at(s0), M = at((s0 + s1) / 2), B = at(s1), t0 = b.th * (1 - s0 * .72), t1 = b.th * (1 - s1 * .72), e = (p, w, d) => [p[0] + Math.cos(p[2]) * w * d, p[1] + Math.sin(p[2]) * w * d]; x.fillStyle = C(20, .8); x.beginPath(); x.moveTo(...e(A, t0 / 2, -1)); x.quadraticCurveTo(...e(M, t0 * .43, -1), ...e(B, t1 / 2, -1)); x.lineTo(...e(B, t1 / 2, 1)); x.quadraticCurveTo(...e(M, t0 * .43, 1), ...e(A, t0 / 2, 1)); x.fill(); x.strokeStyle = C(-22, .75); x.lineWidth = Math.max(.6, t1 * .28); x.beginPath(); x.moveTo(...e(B, t1 * .62, -1)); x.lineTo(...e(B, t1 * .62, 1)); x.stroke(); }
      for (const t of b.twigs) {
        const [X0, Y0, a0] = at(t.s), a = a0 + t.a + t.q * .55, xe = X0 + Math.sin(a) * t.l, ye = Y0 - Math.cos(a) * t.l + t.l * .10, xm = X0 + Math.sin(a0 + t.a * .55) * t.l * .5, ym = Y0 - Math.cos(a0 + t.a * .55) * t.l * .5; x.strokeStyle = C(4, .8); x.lineWidth = Math.max(.6, 1.7 * u * (.6 + .4 * b.z)); x.lineCap = 'round'; x.beginPath(); x.moveTo(X0, Y0); x.quadraticCurveTo(xm, ym, xe, ye); x.stroke();
        for (const f of t.leaves) { // leaves hang outward and down, and are combed downwind as it rises
          const k = f.at, q = 1 - k, lx = q * q * X0 + 2 * q * k * xm + k * k * xe, ly = q * q * Y0 + 2 * q * k * ym + k * k * ye, hang = Math.PI / 2 - (t.d || b.cur * 2) * .62 + f.a, dir = hang - (f.q * 1.15 + t.q * .35) * (.55 + .45 * Math.sin(hang)), l = f.l, bend = (.16 + f.g * .10) * l * (Math.cos(dir) >= 0 ? 1 : -1) - f.v * .012 * l, wd = f.w * (.62 + .38 * Math.abs(Math.cos(f.p + f.q * 1.8 + f.v * .05)));
          x.save(); x.translate(lx, ly); x.rotate(dir); x.fillStyle = C(f.g * 26 - 6, .62 * f.t); x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(l * .18, -wd * 1.15, l * .55, -wd * .8 + bend * .25, l, bend); x.bezierCurveTo(l * .55, wd * .7 + bend * .3, l * .2, wd * 1.05, 0, 0); x.fill();
          x.fillStyle = C(f.g * 20 - 24, .42 * f.t); x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(l * .18, -wd * 1.15, l * .55, -wd * .8 + bend * .25, l, bend); x.quadraticCurveTo(l * .5, bend * .22, 0, 0); x.fill(); x.restore();
        }
      }
    }
  }
  function paintRoom() {
    const M = ROOM[place], S = M.img, iw = Math.min(W, desk * 1.27), ix = (W - iw) / 2, at = ([a, b]) => [ix + a * iw, b * desk]; let g = back.getContext('2d');
    // wide screens: stretch the wall's plain edge outward, mirrored so the seam meets itself; a shelf repeats instead
    const side = g => {
      if (ix < 1) return; const sw = S.width * M.edge; g.save(); g.translate(ix + 1, 0); g.scale(-1, 1); g.drawImage(S, 0, 0, sw, S.height, 0, 0, ix + 1, desk); g.restore(); g.save(); g.translate(W, 0); g.scale(-1, 1); g.drawImage(S, S.width - sw, 0, sw, S.height, 0, 0, ix + 1, desk); g.restore();
      if (M.shelf) { const [fy, fx, fe] = M.shelf, tw = iw * (fe - fx); for (let d = 0, X = ix + iw; X < W; d++, X += tw - .5) { g.save(); g.translate(d % 2 ? X : X + tw, 0); g.scale(d % 2 ? 1 : -1, 1); g.drawImage(S, S.width * fx, S.height * fy, S.width * (fe - fx), S.height * (1 - fy), 0, desk * fy, tw, desk * (1 - fy)); g.restore(); } }
    };
    g.drawImage(S, ix, 0, iw, desk); sprites = []; grove = plant(ix, iw); g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = { rain: '#d9e0df', wind: '#f8f5ea', birds: '#fef5e4' }[wx]; g.fillRect(ix, 0, iw, desk); g.restore();
    if (wx === 'birds') { const [sx, sy] = at(M.sun), q = g.createRadialGradient(sx, sy, 2, sx, sy, desk * .2); q.addColorStop(0, 'rgba(226,120,74,.75)'); q.addColorStop(.16, 'rgba(230,132,86,.62)'); q.addColorStop(.21, 'rgba(240,176,130,.25)'); q.addColorStop(1, 'rgba(246,206,160,0)'); g.fillStyle = q; g.fillRect(ix, 0, iw, desk); }
    front = cv(W * dpr, H * dpr); g = front.getContext('2d'); g.scale(dpr, dpr); deskTop(g, M.desk, 6, M.line); wash(front, { sharp: .3, gray: .15, lift: .3, line: .035, th: 7, deskY: (desk - 5) * dpr });
    g.save(); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, desk - 1); side(g); g.drawImage(S, ix, 0, iw, desk); if (wx === 'rain') { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(96,104,104,.13)'; g.fillRect(0, 0, W, desk); }
    g.globalCompositeOperation = 'destination-out'; const y0 = M.holes[0][0][1] * desk, m = g.createLinearGradient(0, y0, 0, y0 + desk * M.soft); m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(.5, 'rgba(0,0,0,.6)'); m.addColorStop(1, '#000'); g.fillStyle = m; for (const h of M.holes) { g.beginPath(); h.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...at(p))); g.closePath(); g.fill(); } g.restore();
    const a = at(M.holes[0][0]), b = at(M.holes[0][1]); hole = [a[0], a[1] - 12, b[0] - a[0], desk * .75];
  }
  // --- brush pieces shared by the halls and their cards
  const blot = (g, X, Y, R, col, a, sq, r) => { for (let i = 0; i < 5; i++) { const q = R * (.6 + r() * .5); g.save(); g.translate(X + (r() - .5) * R, Y + (r() - .5) * R * sq); g.scale(1, sq); const u = g.createRadialGradient(0, 0, q * .05, 0, 0, q); u.addColorStop(0, `rgba(${col},${a})`); u.addColorStop(.7, `rgba(${col},${a * .55})`); u.addColorStop(1, `rgba(${col},0)`); g.fillStyle = u; g.fillRect(-q, -q, q * 2, q * 2); g.restore(); } };
  // a painted room fills the width and sits on the desk; on a narrow screen it keeps to its right-hand side
  let eye = { s: 1, x: 0 }; const X_ = v => (v - eye.x) * eye.s, Y_ = v => desk - (room().h - v) * eye.s, trace = (g, L) => { L.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](X_(a), Y_(b))); g.closePath(); };
  function paintInside() {
    const M = HALL[place], S = M.img, s = Math.max(desk / M.h, W / 2000), vis = W / s; eye = { s, x: Math.max(0, Math.min(2000 - vis, M.right - vis)) }; const tint = { rain: '#d3dcdc', wind: '#f8f5ea', birds: '#fef5e4' }[wx], put = g => { g.imageSmoothingQuality = 'high'; g.fillStyle = '#f4f1e6'; g.fillRect(0, 0, W, desk); if (S.naturalWidth) g.drawImage(S, X_(0), Y_(0), 2000 * s, M.h * s); g.globalCompositeOperation = 'multiply'; g.fillStyle = tint; g.fillRect(0, 0, W, desk); g.globalCompositeOperation = 'source-over'; };
    let g = back.getContext('2d'); g.save(); g.setTransform(dpr, 0, 0, dpr, 0, 0); put(g); if (wx === 'birds') { const x0 = X_(M.sun[0]), y0 = Y_(M.sun[1]), q = g.createRadialGradient(x0, y0, 2, x0, y0, desk * .2); q.addColorStop(0, 'rgba(226,120,74,.72)'); q.addColorStop(.16, 'rgba(230,132,86,.6)'); q.addColorStop(.21, 'rgba(240,176,130,.24)'); q.addColorStop(1, 'rgba(246,206,160,0)'); g.globalCompositeOperation = 'multiply'; g.fillStyle = q; g.fillRect(0, 0, W, Y_(M.sky)); } g.restore();
    const full = cv(W * dpr, desk * dpr); g = full.getContext('2d'); g.scale(dpr, dpr); put(g); shore = null; if (M.land) { const k = cv(W * dpr, desk * dpr); g = k.getContext('2d'); g.scale(dpr, dpr); g.beginPath(); trace(g, M.land); g.clip(); g.drawImage(full, 0, 0, W, desk); shore = { c: k, x: 0, w: W }; }
    sprites = []; burner = null; grove = { L: [], u: 1 }; front = cv(W * dpr, H * dpr); g = front.getContext('2d'); g.scale(dpr, dpr); deskTop(g, M.desk, 6, M.line); wash(front, { sharp: .3, gray: .15, lift: .3, line: .035, th: 7, deskY: (desk - 5) * dpr }); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, desk - 1); g.drawImage(full, 0, 0, W, desk); g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.beginPath(); trace(g, M.hole); g.fill(); g.restore();
    const a = Math.max(0, X_(M.hole[0][0])), b = Math.min(W, X_(M.hole[1][0])); hole = [a, Y_(M.hole[0][1]) - 26, b - a, desk * .7]; posts = [a, b];
    if (M.statue && STATUE.naturalWidth) { // a small bronze of the pensive bodhisattva on its own wooden stand by the pillar, the burner before it
      const h = desk * .38, w = h * STATUE.width / STATUE.height, X = Math.min(X_(M.statue), W - w * .72), Y = Y_(M.sill), sh = h * .13, sw = w * 1.34, k = cv(w * dpr, h * dpr), q = k.getContext('2d'); q.imageSmoothingQuality = 'high'; q.filter = 'saturate(1) contrast(.9) brightness(1.06)'; q.drawImage(STATUE, 0, 0, k.width, k.height); q.filter = 'none'; q.globalCompositeOperation = 'source-atop'; let u = q.createLinearGradient(0, 0, k.width, 0); u.addColorStop(0, 'rgba(255,240,206,.12)'); u.addColorStop(.55, 'rgba(120,94,62,.05)'); u.addColorStop(1, 'rgba(84,58,34,.24)'); q.fillStyle = u; q.fillRect(0, 0, k.width, k.height); u = q.createLinearGradient(0, k.height * .6, 0, k.height); u.addColorStop(0, 'rgba(70,50,32,0)'); u.addColorStop(1, 'rgba(70,48,28,.2)'); q.fillStyle = u; q.fillRect(0, 0, k.width, k.height); if (wx === 'rain') { q.fillStyle = 'rgba(112,126,130,.2)'; q.fillRect(0, 0, k.width, k.height); }
      g.save(); g.lineJoin = g.lineCap = 'round'; const shade = (X0, Y0, rx, ry, a) => { g.save(); g.translate(X0, Y0); g.scale(1, ry / rx); const v = g.createRadialGradient(0, 0, 0, 0, 0, rx); v.addColorStop(0, `rgba(52,34,20,${a})`); v.addColorStop(.6, `rgba(52,34,20,${a * .6})`); v.addColorStop(1, 'rgba(52,34,20,0)'); g.fillStyle = v; g.fillRect(-rx, -rx, rx * 2, rx * 2); g.restore(); }; shade(X + sw * .12, Y, sw * .74, sh * .42, .5);
      const T = Y - sh, edge = 'rgba(46,34,26,.85)', dep = sh * .52; for (const d of [-1, 1]) { g.fillStyle = '#6a4d36'; g.beginPath(); g.moveTo(X + d * sw * .47, T + sh * .34); g.lineTo(X + d * sw * .45, Y); g.lineTo(X + d * sw * .33, Y); g.quadraticCurveTo(X + d * sw * .35, T + sh * .62, X + d * sw * .24, T + sh * .56); g.lineTo(X + d * sw * .24, T + sh * .34); g.closePath(); g.fill(); g.strokeStyle = edge; g.lineWidth = 1.1; g.stroke(); }
      g.fillStyle = '#7d5d42'; g.fillRect(X - sw * .47, T + sh * .1, sw * .94, sh * .3); g.strokeRect(X - sw * .47, T + sh * .1, sw * .94, sh * .3); g.fillStyle = '#9a7a59'; g.beginPath(); g.moveTo(X - sw * .43, T - dep * .5); g.lineTo(X + sw * .43, T - dep * .5); g.lineTo(X + sw * .5, T + sh * .12); g.lineTo(X - sw * .5, T + sh * .12); g.closePath(); g.fill(); g.stroke(); shade(X + w * .05, T - dep * .05, w * .56, dep * .34, .55);
      g.drawImage(k, X - w / 2, T + dep * .06 - h, w, h); g.restore(); burner = { x: X - sw * .5 - desk * .085, y: Y + 1, s: Math.max(24, Math.min(40, desk * .088)) }; censer(g, burner, rnd(3));
    }
  }
  let posts = [0, 0], burner = null, shore = null;
  function censer(g, { x: X, y: Y, s }, r) { // a small bronze burner on three feet, standing on the sill
    const col = '#8a7a5c', ink = 'rgba(44,34,26,.9)'; g.fillStyle = 'rgba(50,34,20,.25)'; g.beginPath(); g.ellipse(X + s * .08, Y, s * .55, s * .08, 0, 0, TAU); g.fill(); g.fillStyle = '#6f6048'; for (const d of [-.28, 0, .28]) { g.beginPath(); g.moveTo(X + (d - .06) * s, Y - s * .16); g.lineTo(X + (d + .06) * s, Y - s * .16); g.lineTo(X + d * s * 1.12, Y); g.fill(); }
    const q = g.createLinearGradient(X - s * .45, 0, X + s * .45, 0); q.addColorStop(0, '#a99a78'); q.addColorStop(.3, '#c5b792'); q.addColorStop(1, '#6d5e46'); g.fillStyle = q; g.beginPath(); g.moveTo(X - s * .40, Y - s * .50); g.bezierCurveTo(X - s * .52, Y - s * .12, X - s * .26, Y - s * .10, X, Y - s * .10); g.bezierCurveTo(X + s * .26, Y - s * .10, X + s * .52, Y - s * .12, X + s * .40, Y - s * .50); g.closePath(); g.fill(); g.strokeStyle = ink; g.lineWidth = 1.5; g.stroke(); for (const d of [-1, 1]) { g.strokeStyle = ink; g.lineWidth = s * .07; g.beginPath(); g.arc(X + d * s * .44, Y - s * .48, s * .09, 0, TAU); g.stroke(); g.strokeStyle = col; g.lineWidth = s * .04; g.stroke(); }
    g.fillStyle = '#d9cfb4'; g.beginPath(); g.ellipse(X, Y - s * .50, s * .42, s * .085, 0, 0, TAU); g.fill(); g.strokeStyle = ink; g.lineWidth = 1.4; g.stroke(); g.fillStyle = '#a7a196'; g.beginPath(); g.ellipse(X, Y - s * .49, s * .34, s * .055, 0, 0, TAU); g.fill();
  }
  // incense: three sticks that burn down over twenty minutes while the smoke climbs, folds and drifts with the wind
  const BURN = 20 * 60e3; let lit = 0;
  function incense(t, T) {
    if (!burner || !lit) return; const { x: X, y: Y, s } = burner, left = 1 - (Date.now() - lit) / BURN; if (left <= 0) { lit = 0; return; } const L = s * (.16 + .85 * left), gust = still ? 0 : windAt(X, T);
    [-.10, .01, .11].forEach((d, i) => { const h = L * (1 - i * .05), a = [X + d * s, Y - s * .5], b = [a[0] + d * h * .5, a[1] - h]; x.lineCap = 'round'; x.strokeStyle = '#8b5a3c'; x.lineWidth = 2; x.beginPath(); x.moveTo(...a); x.lineTo(...b); x.stroke(); x.fillStyle = `rgba(226,96,46,${.75 + .25 * Math.sin(T * 2.1 + i * 2)})`; x.beginPath(); x.arc(...b, 1.9, 0, TAU); x.fill();
      const top = b[1] - 8, N = 40, P = []; for (let k = 0; k < 2; k++) { P.length = 0; for (let j = 0; j <= N; j++) { const u = j / N, amp = 2 + 26 * u * u; P.push([b[0] + Math.sin(u * (5.5 + i) - T * (.85 + i * .13) + i * 2.1 + k * .9) * amp * .6 + Math.sin(u * 11 - T * 1.7 + i * 4 + k * 2) * amp * .22 + gust * 95 * u * u, b[1] - top * u * .92]); }
        const puff = .75 + .25 * Math.sin(T * .7 + i * 2 + k); for (const [lw, c, a, lo] of [[1.6, '120,128,132', .42, 0], [5, '176,182,184', .26, .12], [13, '236,238,236', .12, .32], [22, '244,244,240', .06, .5]]) { const q = x.createLinearGradient(0, b[1], 0, b[1] - top * .92); q.addColorStop(0, `rgba(${c},0)`); q.addColorStop(Math.min(.95, lo + .08), `rgba(${c},${a * puff})`); q.addColorStop(Math.min(.97, lo + .3), `rgba(${c},${a * puff * .7})`); q.addColorStop(1, `rgba(${c},0)`); x.strokeStyle = q; x.lineWidth = lw; x.lineJoin = 'round'; x.lineCap = 'butt'; x.beginPath(); x.moveTo(...P[0]); for (let j = 1; j < N; j++) x.quadraticCurveTo(...P[j], (P[j][0] + P[j + 1][0]) / 2, (P[j][1] + P[j + 1][1]) / 2); x.stroke(); } } });
  }
  // the living parts of a hall's view: swell on the sea, a sail, or the wind bell under the temple eave
  function stir(T) {
    if (place === 'sea') {
      const M = HALL.sea, y0 = Y_(M.water), D = Y_(750) - y0, amp = wx === 'wind' ? 1.6 : wx === 'rain' ? 1.15 : .8, N = 14; x.lineCap = 'round';
      const bx = X_(985 + 75 * Math.sin(T * .021 + .6)), by = Y_(600) + Math.sin(T * .9) * 1.1 * amp, b = Math.max(8, desk * .042); x.save(); x.translate(bx, by); x.rotate(Math.sin(T * .8) * .03 * amp); x.strokeStyle = 'rgba(52,44,40,.75)'; x.lineWidth = 1; x.fillStyle = 'rgba(84,70,58,.85)'; x.beginPath(); x.moveTo(-b * .8, -b * .12); x.quadraticCurveTo(0, b * .4, b * .9, -b * .2); x.quadraticCurveTo(0, b * .05, -b * .8, -b * .12); x.fill(); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -b * 1.7); x.stroke(); x.fillStyle = 'rgba(226,208,172,.9)'; x.beginPath(); x.moveTo(b * .04, -b * 1.65); x.quadraticCurveTo(b * .75, -b * 1.1, b * .62, -b * .25); x.lineTo(b * .04, -b * .3); x.fill(); x.stroke(); x.restore();
      for (let i = 0; i < N; i++) { const t = (i + .5) / N, y = y0 + D * Math.pow(t, 1.45), z = .25 + t, n = Math.ceil(W / (150 * z)) + 1; for (let k = 0; k < n; k++) { const seed = i * 7.3 + k * 3.1, sp = (3 + 9 * t) * (i % 2 ? 1 : .7), span = n * 150 * z, X = ((k * 150 * z + seed * 37 + T * sp) % span) - 60 * z, L = (46 + 40 * Math.sin(seed)) * z, br = .5 + .5 * Math.sin(T * (.5 + .1 * (i % 3)) + seed), dy = Math.sin(T * .7 + seed) * 2.2 * amp * z, h = (1.2 + 3.4 * z) * amp * (.4 + br * .6); for (const [o, c, a] of [[0, '58,92,104', .26], [-h * .55, '250,251,246', .5]]) { x.fillStyle = `rgba(${c},${a * (.35 + br * .65) * (.45 + t * .55)})`; x.beginPath(); x.moveTo(X, y + dy + o); x.quadraticCurveTo(X + L * .5, y + dy + o - h * 1.6, X + L, y + dy + o); x.quadraticCurveTo(X + L * .5, y + dy + o - h * .55, X, y + dy + o); x.fill(); } } }
      if (wx === 'birds') { const sx = X_(M.sun[0]); for (let i = 0; i < 13; i++) { const t = i / 13, w = (5 + 20 * t) * (.55 + .45 * Math.sin(T * 1.3 + i * 1.9)); x.strokeStyle = `rgba(226,128,84,${.42 * (1 - t)})`; x.lineWidth = 1.2 + t * 2.4; x.beginPath(); x.moveTo(sx - w + Math.sin(T + i) * 4, y0 - 6 + D * .85 * t); x.lineTo(sx + w + Math.sin(T + i) * 4, y0 - 6 + D * .85 * t); x.stroke(); } }
      if (shore) x.drawImage(shore.c, shore.x, 0, shore.w, desk);
    }
  }
  // the child monk who is given the writing carries it home across the yard, growing small
  const CHILD = new Image(), FACE = 'img/child-face.webp'; CHILD.later = 'img/child.webp'; let walk = 0;
  function stroll(t) {
    if (!walk || place !== 'temple' || !CHILD.naturalWidth) return; if (walk === 1) walk = t; const k = (t - walk) / 15000; if (k >= 1) { walk = 0; return; } const u = still ? .15 : k, h = (225 - 128 * u) * eye.s, w = h / 2, p = still ? 0 : (t - walk) / 1000 * 5.2, X = X_(1010 - 172 * u), Y = Y_(872 - 104 * u) - Math.abs(Math.sin(p)) * h * .018;
    x.save(); x.globalAlpha = Math.min(1, k * 14, (1 - k) * 9); x.fillStyle = 'rgba(60,44,28,.22)'; x.beginPath(); x.ellipse(X, Y_(872 - 104 * u), w * .52, h * .028, 0, 0, TAU); x.fill(); x.translate(X, Y); x.rotate(Math.sin(p) * .022); x.scale(-1, 1); x.imageSmoothingQuality = 'high'; x.drawImage(CHILD, -w / 2, -h * .985, w, h); x.restore();
  }
  function bell(T) {
    if (place !== 'temple') return; const X = posts[0] + (posts[1] - posts[0]) * .16, Y = Math.max(8, Y_(206)), a = still ? 0 : windAt(X, T) * .32 * Math.sin(T * 2.3) + Math.sin(T * 1.1) * .03, k = Math.max(9, desk * .034); x.save(); x.translate(X, Y); x.rotate(a); x.strokeStyle = 'rgba(48,38,30,.9)'; x.lineWidth = 1.1; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, k); x.stroke(); const q = x.createLinearGradient(-k, 0, k, 0); q.addColorStop(0, '#9c9468'); q.addColorStop(.4, '#c9bd8a'); q.addColorStop(1, '#6d6644'); x.fillStyle = q; x.beginPath(); x.moveTo(-k * .3, k); x.quadraticCurveTo(-k * .62, k * 1.2, -k * .74, k * 2.3); x.quadraticCurveTo(0, k * 2.05, k * .74, k * 2.3); x.quadraticCurveTo(k * .62, k * 1.2, k * .3, k); x.closePath(); x.fill(); x.stroke(); x.translate(0, k * 2.1); x.rotate(a * 1.6); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, k * 1.3); x.stroke(); x.translate(0, k * 1.3); x.scale(Math.cos(T * .9 + a * 6) * .35 + .65, 1); x.fillStyle = '#a99c6c'; x.beginPath(); x.moveTo(-k * .9, k * .4); x.quadraticCurveTo(-k * .1, -k * .25, k * .55, k * .4); x.lineTo(k, k * .02); x.lineTo(k * .95, k * .8); x.lineTo(k * .55, k * .4); x.quadraticCurveTo(-k * .1, k * 1.05, -k * .9, k * .4); x.fill(); x.stroke(); x.restore();
  }
  function build() {
    grove = null; const S = SKY[wx], hh = desk + 10; back = cv(W * dpr, hh * dpr); let g = back.getContext('2d'); g.scale(dpr, dpr); let q = g.createLinearGradient(0, 0, 0, hh); q.addColorStop(0, S[0]); q.addColorStop(.75, S[1]); g.fillStyle = q; g.fillRect(0, 0, W, hh);
    if (wx === 'birds') { q = g.createRadialGradient(W * .68, hh * .25, 4, W * .68, hh * .25, hh * .6); q.addColorStop(0, 'rgba(255,248,220,.95)'); q.addColorStop(.12, 'rgba(255,240,200,.5)'); q.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = q; g.fillRect(0, 0, W, hh); }
    const mist = wx === 'rain' ? 'rgba(200,208,205,.95)' : 'rgba(240,230,205,.9)', far = { rain: ['#94a3a6', '#7b8d8f', '#61767a'], wind: ['#a9b8b2', '#8ba096', '#728a7c'], birds: ['#a3bfb8', '#7fa598', '#5f8a7a'] }[wx];
    mountain(g, W, hh * .5, hh * .2, far[0], 5, mist); mountain(g, W, hh * .64, hh * .2, far[1], 11, mist); sprites = []; const r = rnd(77);
    const add = (s, X, Y, h, amp, sp) => sprites.push({ s, x: X, y: Y, w: s.width / s.height * h, h, amp, sp, p: r() * 6 });
    if (place === 'office') {
      for (let i = 0, X = -10; X < W; i++) { const w = 26 + r() * 46, h = hh * (.1 + r() * .2), Y = hh * .78 - h, v = 150 + r() * 50 | 0; g.fillStyle = wx === 'rain' ? `rgb(${v - 24},${v - 14},${v - 12})` : `rgb(${v + 28},${v + 16},${v - 8})`; g.fillRect(X, Y, w, h + 60); g.fillStyle = 'rgba(60,75,85,.32)'; for (let a = Y + 6; a < hh * .78; a += 9) for (let b = X + 4; b < X + w - 5; b += 8) if (r() < .75) g.fillRect(b, a, 4, 5); X += w + 2 + r() * 8; }
      const pal = wx === 'wind' ? ['#c9a877', '#b58b5c', '#93704f', '#6d5a48'] : ['#8fb07a', '#6c9465', '#4c7755', '#38604a'], th = hh * .62; for (let i = 0; i < Math.ceil(W / 130) + 1; i++) add(tree(th, 20 + i, pal), i * 130 - 10 + r() * 30, hh * 1.05, th * (.8 + r() * .3), .03, .8 + r() * .4);
    } else {
      mountain(g, W, hh * .8, hh * .13, far[2], 23, mist); q = g.createLinearGradient(0, hh * .78, 0, hh); q.addColorStop(0, wx === 'rain' ? '#8d9a83' : '#b3b382'); q.addColorStop(1, wx === 'rain' ? '#66735c' : '#7f8a58'); g.fillStyle = q; g.fillRect(0, hh * .8, W, hh);
      for (let i = 0; i < 26; i++) { const X = W * (.35 + r() * .3) + (r() - .5) * i * 4, Y = hh * (.81 + i / 26 * .19); g.fillStyle = `rgba(${150 + r() * 40 | 0},${146 + r() * 34 | 0},${130 + r() * 24 | 0},.95)`; g.beginPath(); g.ellipse(X, Y, 6 + i * .5, 2 + i * .16, 0, 0, TAU); g.fill(); }
      add(pine(hh * .78, 9), W * .61, hh * .99, hh * .84, .012, .7); for (let i = 0; i < 3; i++) add(bamboo(hh * .92, 40 + i, i % 2), W * (.41 - i * .06), hh * (1.02 - i * .03), hh * (.95 - i * .12), .045, 1 + r() * .4);
    }
    if (HALL[place]) paintInside(); else if (painted()) paintRoom(); else {
    wash(back, { sharp: .35, gray: .3, lift: .55, line: .02, th: 10 }); { const seen = new Set(); for (const q of sprites) if (!seen.has(q.s)) { seen.add(q.s); wash(q.s, { sharp: .8, gray: .3, lift: .6, line: 0, th: 9 }); } }
    front = cv(W * dpr, H * dpr); g = front.getContext('2d'); g.scale(dpr, dpr); (place === 'office' ? office : cottage)(g); wash(front, { sharp: .3, gray: .25, lift: .45, line: .035, th: 7, deskY: (desk - 5) * dpr }); }
    paintWall(); parts = []; const n = wx === 'rain' ? Math.round(Math.max(60, Math.min(120, W * .18))) : wx === 'wind' ? 26 : 0; for (let i = 0; i < n; i++) parts.push(seedPart({}, true)); drops = []; birds = []; if (wx === 'birds') for (let i = 0; i < 5; i++) birds.push({ x: Math.random() * W, y: desk * (.12 + Math.random() * .3), v: 22 + Math.random() * 20, p: Math.random() * 6, s: 3.4 + Math.random() * 3, w: Math.random() * 9 });
  }
  let drops = [], wall = [], spots = [], gallery = null, floor = 0, nail = 0, pan = 0, from = 0, to = 0, began = 0, now = 0;
  // On a narrow screen there is no bare wall beside the window, so the head turns to the wall next to it.
  const roomy = () => { if (HALL[place]) return true; const iw = Math.min(W, desk * 1.27); return Math.min(W * .2, 260) <= (W - iw) / 2 + iw * .1; };
  function paintWall() {
    gallery = null; if (!wall.length || roomy() || !ROOM.office.img.naturalWidth) return; const vh = c.parentNode.clientHeight, S = ROOM.office.img; floor = Math.min(vh * .8, vh - 172); nail = 78;
    const k = cv(W * dpr, vh * dpr), g = k.getContext('2d'); g.scale(dpr, dpr); g.imageSmoothingQuality = 'high'; const bw = S.width * .27, bh = S.height * .68, z = Math.max(W / bw, floor / bh); g.drawImage(S, S.width * .02, S.height * .02, W / z, floor / z, 0, 0, W, floor);
    let q = g.createLinearGradient(0, 0, W, floor * .5); q.addColorStop(0, 'rgba(255,252,240,.34)'); q.addColorStop(.55, 'rgba(255,252,240,.06)'); q.addColorStop(1, 'rgba(120,92,58,.13)'); g.fillStyle = q; g.fillRect(0, 0, W, floor);
    if (place === 'cottage' && ROOM.cottage.img.naturalWidth) { const B = ROOM.cottage.img, h = Math.max(24, W * .062); g.fillStyle = 'rgba(214,178,128,.16)'; g.fillRect(0, 0, W, floor); g.drawImage(B, B.width * .17, B.height * .052, B.width * .66, B.height * .036, 0, 60, W, h); q = g.createLinearGradient(0, 60 + h, 0, 78 + h); q.addColorStop(0, 'rgba(70,46,26,.28)'); q.addColorStop(1, 'rgba(70,46,26,0)'); g.fillStyle = q; g.fillRect(0, 60 + h, W, 18); nail = 60 + h * .6; }
    if (wx === 'rain') { g.fillStyle = 'rgba(96,104,104,.11)'; g.fillRect(0, 0, W, floor); }
    q = g.createLinearGradient(0, floor - 26, 0, floor); q.addColorStop(0, 'rgba(80,56,32,0)'); q.addColorStop(1, 'rgba(80,56,32,.2)'); g.fillStyle = q; g.fillRect(0, floor - 26, W, 26); g.drawImage(front, 0, (desk + 3) * dpr, W * dpr, (vh - floor) * dpr, 0, floor, W, vh - floor); g.fillStyle = 'rgba(70,46,28,.6)'; g.fillRect(0, floor, W, 1.6); gallery = k;
  }
  // where each scroll hangs on that wall: one alone, two side by side, or one above the other when they are wide
  function places() {
    const top = nail + 20, hh = floor - top - 26, n = wall.length, wide = n > 1 && wall.some(m => m.width > m.height * 1.25), L = []; if (n === 1 || wide) { const each = (hh - (n - 1) * 34) / n; wall.forEach((m, i) => { const k = Math.min(W * .8 / m.width, each / m.height), h = m.height * k; L.push([W / 2, top + i * (each + 34) + (each - h) * (wide ? .5 : .3), m.width * k, h]); }); return L; }
    const r = wall.map(m => m.width / m.height), h = Math.min(hh, (W - 32 - 26) / (r[0] + r[1])), all = h * (r[0] + r[1]) + 26; let X = (W - all) / 2; wall.forEach((m, i) => { const w = h * r[i]; L.push([X + w / 2, top + (hh - h) * .3, w, h]); X += w + 26; }); return L;
  }
  function scroll(m, i, X, Y, w, h, T, up = 14) {
    x.save(); x.translate(X, Y - up); x.rotate(Math.sin(T * .8 + i * 2) * (wx === 'wind' ? .012 : .003)); x.translate(-X, up - Y); x.strokeStyle = '#7c2b20'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(X - w * .25, Y); x.lineTo(X, Y - up); x.lineTo(X + w * .25, Y); x.stroke(); x.fillStyle = '#3a2a1e'; x.beginPath(); x.arc(X, Y - up, 2.4, 0, TAU); x.fill(); x.shadowColor = 'rgba(40,22,8,.5)'; x.shadowBlur = 9; x.shadowOffsetX = 3; x.shadowOffsetY = 4; x.drawImage(m, X - w / 2, Y, w, h); x.shadowColor = 'transparent'; x.fillStyle = '#5c3d28'; x.fillRect(X - w / 2 - 4, Y + h - 5, w + 8, 6); x.fillStyle = '#cfa95c'; x.fillRect(X - w / 2 - 6, Y + h - 6, 4, 8); x.fillRect(X + w / 2 + 2, Y + h - 6, 4, 8); x.restore();
  }
  const seedPart = (p, any) => { p.z = .4 + Math.random() * .6; p.x = Math.random() * (W + 80) - 40; p.y = any ? Math.random() * desk : -20; p.r = Math.random() * 6; p.c = Math.random(); if (wx === 'wind' && !any) { p.x = -20; p.y = Math.random() * desk * .8; } return p; };

  function deskTop(g, col, seed, edge) {
    wood(g, 0, desk, W, H - desk, col, seed); let q = g.createLinearGradient(0, desk, 0, desk + H * .4); q.addColorStop(0, 'rgba(255,236,200,.20)'); q.addColorStop(1, 'rgba(0,0,0,.10)'); g.fillStyle = q; g.fillRect(0, desk, W, H - desk); g.fillStyle = edge; g.fillRect(0, desk - 5, W, 6); g.fillStyle = 'rgba(255,230,190,.35)'; g.fillRect(0, desk + 1, W, 1.5);
    q = g.createRadialGradient(W / 2, desk + H * .3, H * .15, W / 2, desk + H * .3, Math.max(W, H) * .8); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(1, 'rgba(15,6,0,.42)'); g.fillStyle = q; g.fillRect(0, desk, W, H - desk);
  }
  function office(g) {
    const r = rnd(8), side = Math.min(W * .21, 250), top = desk * .13, bot = desk * .86; hole = [side, top, W - side * 2, bot - top];
    g.fillStyle = '#d6cdb9'; g.fillRect(0, 0, W, desk); grain(g, W, desk, r, 900, .03);
    // shelves of law books
    for (const X of [0, W - side]) {
      wood(g, X, 0, side, desk, '#4a3022', 3 + X); const rows = 4, rh = desk / rows; for (let k = 0; k < rows; k++) {
        const y0 = k * rh + 5, y1 = (k + 1) * rh - 7; let q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, '#1c110b'); q.addColorStop(1, '#33211a'); g.fillStyle = q; g.fillRect(X + 6, y0, side - 12, y1 - y0);
        let b = X + 8, run = 0, col = '#5b2424', bw = 9; const isScale = (X > 0 && k === 1);
        while (b < X + side - 14 && !isScale) {
          if (!run--) { run = 2 + r() * 5 | 0; col = ['#5e2623', '#2f4438', '#7a5a34', '#2b3545', '#83715a', '#3f2a2a'][r() * 6 | 0]; bw = 7 + r() * 6; if (r() < .12) { b += 8; } }
          const bh = (y1 - y0) * (.72 + (run % 2) * .015); q = g.createLinearGradient(b, 0, b + bw, 0); q.addColorStop(0, 'rgba(0,0,0,.45)'); q.addColorStop(.35, 'rgba(255,240,210,.16)'); q.addColorStop(1, 'rgba(0,0,0,.4)'); g.fillStyle = col; g.fillRect(b, y1 - bh, bw - .8, bh); g.fillStyle = q; g.fillRect(b, y1 - bh, bw - .8, bh); g.fillStyle = 'rgba(222,190,120,.75)'; g.fillRect(b + 1, y1 - bh * .86, bw - 3, 1.2); g.fillRect(b + 1, y1 - bh * .74, bw - 3, 1.2); g.fillRect(b + 1, y1 - bh * .16, bw - 3, 1); b += bw;
        }
        if (isScale) scale(g, X + side / 2, y1, Math.min(side * .7, (y1 - y0) * .95));
        g.fillStyle = '#6b4731'; g.fillRect(X, y1, side, 6); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(X, y1 + 6, side, 3);
      }
    }
    g.clearRect(...hole); const [hx, hy, hw, hb] = hole, f = 9; g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(hx, hy + hb, hw, 14);
    wood(g, hx, hy - f, hw, f, '#54382a', 1); wood(g, hx, hy + hb - 2, hw, f + 3, '#6b4835', 2); for (const X of [hx, hx + hw - f, ...(hw > 420 ? [hx + hw / 3, hx + hw * 2 / 3] : [hx + hw / 2 - f / 2])]) wood(g, X, hy, f * .9, hb, '#54382a', X | 0, true);
    g.fillStyle = 'rgba(255,255,255,.07)'; g.beginPath(); g.moveTo(hx + hw * .1, hy); g.lineTo(hx + hw * .34, hy); g.lineTo(hx + hw * .1, hy + hb); g.lineTo(hx, hy + hb); g.lineTo(hx, hy + hb * .5); g.fill();
    // framed plaque and plant on the sill
    const px = hx + hw * .78, py = hy + hb; g.fillStyle = '#b4b0a2'; g.beginPath(); g.moveTo(px - 13, py - 22); g.lineTo(px + 13, py - 22); g.lineTo(px + 9, py); g.lineTo(px - 9, py); g.fill(); for (let i = 0; i < 16; i++) { const a = -Math.PI / 2 + (r() - .5) * 2.3, l = 26 + r() * 32; g.strokeStyle = `rgb(${50 + r() * 40 | 0},${92 + r() * 40 | 0},${62 + r() * 20 | 0})`; g.lineWidth = 2; g.beginPath(); g.moveTo(px, py - 22); g.quadraticCurveTo(px + Math.cos(a) * l * .6, py - 22 + Math.sin(a) * l, px + Math.cos(a) * l, py - 22 + Math.sin(a) * l * .6); g.stroke(); }
    deskTop(g, '#4d3022', 4, '#2e1b12');
  }
  function scale(g, X, Y, s) {
    g.save(); g.translate(X, Y); g.strokeStyle = g.fillStyle = '#c59a4d'; g.lineWidth = s * .035; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -s * .85); g.stroke(); g.beginPath(); g.ellipse(0, 0, s * .2, s * .05, 0, Math.PI, 0); g.fill(); g.beginPath(); g.moveTo(-s * .38, -s * .72); g.quadraticCurveTo(0, -s * .86, s * .38, -s * .72); g.stroke(); g.lineWidth = 1; for (const d of [-1, 1]) { const px = d * s * .38; g.beginPath(); g.moveTo(px, -s * .72); g.lineTo(px - s * .13, -s * .3); g.moveTo(px, -s * .72); g.lineTo(px + s * .13, -s * .3); g.stroke(); g.beginPath(); g.arc(px, -s * .31, s * .14, 0, Math.PI); g.fill(); } g.restore();
  }
  function cottage(g) {
    const r = rnd(14), side = Math.min(W * .2, 260), top = desk * .15, bot = desk * .93; hole = [side, top, W - side * 2, bot - top]; const [hx, hy, hw, hb] = hole;
    let q = g.createLinearGradient(0, 0, 0, desk); q.addColorStop(0, '#a98c66'); q.addColorStop(1, '#c6aa80'); g.fillStyle = q; g.fillRect(0, 0, W, desk); for (let i = 0; i < 420; i++) { g.strokeStyle = r() < .5 ? `rgba(90,60,25,${r() * .22})` : `rgba(245,225,180,${r() * .25})`; g.lineWidth = .8; const X = r() * W, Y = r() * desk, a = r() * 6, l = 4 + r() * 9; g.beginPath(); g.moveTo(X, Y); g.lineTo(X + Math.cos(a) * l, Y + Math.sin(a) * l); g.stroke(); } grain(g, W, desk, r, 1500, .08);
    // log beam and posts
    q = g.createLinearGradient(0, 0, 0, top); wood(g, 0, 0, W, top * .8, '#5a3c27', 5); q.addColorStop(0, 'rgba(0,0,0,.5)'); q.addColorStop(.4, 'rgba(255,220,170,.16)'); q.addColorStop(1, 'rgba(0,0,0,.5)'); g.fillStyle = q; g.fillRect(0, 0, W, top * .8);
    g.clearRect(...hole);
    // thatched eave seen through the opening
    g.save(); g.beginPath(); g.rect(...hole); g.clip(); for (let i = 0; i < hw * 1.6; i++) { const X = hx + r() * hw, l = 8 + r() * 20; g.strokeStyle = `rgba(${105 + r() * 70 | 0},${82 + r() * 50 | 0},${42 + r() * 30 | 0},.95)`; g.lineWidth = 1.3; g.beginPath(); g.moveTo(X, hy - 2); g.lineTo(X + (r() - .5) * 5, hy + l); g.stroke(); } g.restore();
    // lattice doors slid open at either side, paper glowing
    const dw = Math.min(hw * .2, 120); for (const [X, dir] of [[hx, 1], [hx + hw - dw, -1]]) { g.fillStyle = wx === 'rain' ? '#ddd6c2' : '#f3e6c6'; g.fillRect(X, hy, dw, hb); const nx = 3, ny = 9; for (let i = 0; i <= nx; i++) wood(g, X + (dw - 4) * i / nx, hy, 4, hb, '#5b3e29', 60 + i, true); for (let j = 0; j <= ny; j++) wood(g, X, hy + (hb - 4) * j / ny, dw, 3.4, '#5b3e29', 80 + j); q = g.createLinearGradient(X, 0, X + dw, 0); q.addColorStop(dir > 0 ? 0 : 1, 'rgba(60,35,10,.28)'); q.addColorStop(dir > 0 ? 1 : 0, 'rgba(60,35,10,0)'); g.fillStyle = q; g.fillRect(X, hy, dw, hb); }
    for (const X of [hx - 13, hx + hw]) { wood(g, X, 0, 13, desk, '#4c321f', X | 0, true); g.fillStyle = 'rgba(255,220,170,.12)'; g.fillRect(X + 3, 0, 2, desk); } wood(g, hx - 13, hy - 9, hw + 26, 10, '#4c321f', 9); wood(g, hx, hy + hb - 2, hw, desk - hy - hb + 4, '#7a5636', 10);
    // herbs drying on the wall, a gourd
    const by = top * .85; for (const [X, n] of [[side * .4, 1], [W - side * .45, 0]]) { if (wall[n ? 0 : 1]) continue; g.strokeStyle = '#6d5231'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(X, by); g.lineTo(X, by + desk * .13); g.stroke(); const Y = by + desk * .13; if (n) for (let i = 0; i < 46; i++) leaf(g, X + (r() - .5) * 5, Y, Math.PI / 2 + (r() - .5) * .9, desk * (.12 + r() * .12), 2.6, `rgba(${110 + r() * 40 | 0},${108 + r() * 40 | 0},${62 + r() * 20 | 0},.9)`); else { const R = Math.min(side * .17, desk * .07); for (const [dy, k] of [[R * .5, .62], [R * 2, 1]]) { q = g.createRadialGradient(X - R * .3, Y + dy - R * .3, 1, X, Y + dy, R * k * 1.1); q.addColorStop(0, '#e6bd77'); q.addColorStop(1, '#8a5a28'); g.fillStyle = q; g.beginPath(); g.arc(X, Y + dy, R * k, 0, TAU); g.fill(); } } }
    deskTop(g, '#875c39', 6, '#51341e');
  }
  function frame(t) {
    raf = requestAnimationFrame(frame); if (t - last < (calm ? 48 : 30)) return; const dt = Math.min(.08, (t - last) / 1000); last = t; const T = still ? 0 : t / 1000; x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(back, 0, 0); x.setTransform(dpr, 0, 0, dpr, 0, 0);
    const gust = wx === 'wind' ? 1.2 + Math.sin(T * .5) * .7 + Math.sin(T * 1.3) * .4 : wx === 'rain' ? .5 : .32;
    for (const s of sprites) { const k = s.amp * gust * (Math.sin(T * s.sp * (wx === 'wind' ? 2 : 1.1) + s.p) + (wx === 'wind' ? 1.1 : 0) + .3 * Math.sin(T * 3.1 + s.p * 3)); x.save(); x.translate(s.x, s.y); x.transform(1, 0, -k, 1, 0, 0); x.drawImage(s.s, -s.w / 2, -s.h, s.w, s.h); x.restore(); }
    if (HALL[place]) stir(T); if (grove) drawGrove(T, dt);
    stroll(t); if (wx === 'rain') {
      x.lineCap = 'round'; for (const z of [.55, .8, 1]) { x.strokeStyle = grove ? `rgba(92,110,116,${.10 + z * .22})` : `rgba(232,240,240,${.15 + z * .21})`; x.lineWidth = z * 1.1; x.beginPath(); for (const p of parts) { if (Math.abs(p.z - z) > .15 && !(z === .55 && p.z < .55)) continue; if (!still) { p.y += (330 + 250 * p.z) * dt; p.x -= 22 * p.z * dt; } if (p.y > desk) seedPart(p); const l = 11 + 13 * p.z; x.moveTo(p.x, p.y); x.lineTo(p.x + l * .06, p.y - l); } x.stroke(); }
      if (place !== 'office' && !still) { if (Math.random() < dt * 5) drops.push({ x: hole[0] + Math.random() * hole[2], y: hole[1] + 22, v: 0 }); x.fillStyle = grove ? 'rgba(104,122,128,.32)' : 'rgba(238,246,246,.85)'; for (const d of drops) { d.v += 900 * dt; d.y += d.v * dt; x.fillRect(d.x, d.y, 1.6, 5 + d.v * .012); } drops = drops.filter(d => d.y < desk); }
      if (place === 'office') { if (!still && drops.length < 36 && Math.random() < dt * 7) drops.push({ x: hole[0] + Math.random() * hole[2], y: hole[1] + Math.random() * hole[3] * .8, s: .8 + Math.random() * 1.8, v: 0, a: Math.random() * 14 }); for (const d of drops) { d.a -= dt; if (d.a < 0) { d.v = Math.min(70, d.v + 60 * dt * Math.random()); d.y += d.v * dt; } x.fillStyle = grove ? 'rgba(150,166,170,.5)' : 'rgba(245,250,250,.6)'; x.beginPath(); x.ellipse(d.x, d.y, d.s, d.s * (1.15 + d.v * .015), 0, 0, TAU); x.fill(); x.fillStyle = 'rgba(50,70,75,.28)'; x.beginPath(); x.arc(d.x, d.y - d.s * .4, d.s * .6, 0, TAU); x.fill(); } drops = drops.filter(d => d.y < hole[1] + hole[3]); }
    }
    if (wx === 'wind') { // long pale brush sweeps that swell and thin like a breath
      for (let i = 0; i < 4; i++) { const k = (T * .09 * (1 + i * .13) + i * .27) % 1, y0 = desk * (.2 + i * .17), L = W * .55, X = -L + k * (W + L), a = Math.sin(k * Math.PI) * .20; x.fillStyle = `rgba(70,74,70,${a})`; x.beginPath(); for (let j = 0; j <= 24; j++) { const t = j / 24; x[j ? 'lineTo' : 'moveTo'](X + L * t, y0 + Math.sin(t * 5 + i * 2 + T * .3) * 9 - Math.pow(t, 6) * 16 - Math.sin(t * Math.PI) * 2.2); } for (let j = 24; j >= 0; j--) { const t = j / 24; x.lineTo(X + L * t, y0 + Math.sin(t * 5 + i * 2 + T * .3) * 9 - Math.pow(t, 6) * 16 + Math.sin(t * Math.PI) * 1.6); } x.fill(); }
    }
    if (wx === 'wind' && place !== 'sea') for (const p of parts) { if (!still) { p.x += (70 + 90 * gust) * p.z * dt; p.y += (18 + 26 * Math.sin(T * 2.2 + p.r)) * p.z * dt; p.r += dt * 2.4; } if (p.x > W + 20 || p.y > desk) seedPart(p); x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.scale(1, Math.cos(p.r * 1.7)); leaf(x, -5 * p.z, 0, 0, 13 * p.z, 3.6 * p.z, ['#9a7550', '#6e5a49', '#7d7a5a'][p.c * 3 | 0]); x.restore(); }
    for (const b of birds) { if (!still) { b.x += b.v * dt; b.w += dt; } if (b.x > W + 60) { b.x = -60 - Math.random() * 200; b.y = desk * (.12 + Math.random() * .3); } const glide = Math.sin(b.w * .7 + b.p) > .35, f = glide ? .25 : Math.sin(b.w * 11 + b.p), y = b.y + Math.sin(b.w + b.p) * 6; x.strokeStyle = 'rgba(52,62,62,.8)'; x.lineWidth = b.s * .32; x.lineCap = 'round'; x.beginPath(); x.moveTo(b.x - b.s * 2, y - f * b.s * 1.2); x.quadraticCurveTo(b.x - b.s * .8, y - b.s * .7 * Math.max(0, f + .4), b.x, y); x.quadraticCurveTo(b.x + b.s * .8, y - b.s * .7 * Math.max(0, f + .4), b.x + b.s * 2, y - f * b.s * 1.2); x.stroke(); }
    x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(front, 0, 0); x.setTransform(dpr, 0, 0, dpr, 0, 0); spots = []; bell(T); incense(t, T);
    now = t; if (gallery) {
      const e = Math.min(1, (t - began) / 900); pan = from + (to - from) * e * e * (3 - 2 * e); if (pan > .001) { const o = Math.round(pan * W); x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(c, -o * dpr, 0); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.save(); x.translate(W - o, 0); x.drawImage(gallery, 0, 0, W, gallery.height / dpr); const P = places(); wall.forEach((m, i) => { scroll(m, i, ...P[i], T, 18); if (pan > .99) spots.push([P[i][0] - P[i][2] / 2, P[i][1] - 18, P[i][2], P[i][3] + 26]); }); x.restore(); } return;
    }
    if (HALL[place]) { const m = wall[0]; if (!m || place !== 'sea') return; const top = Math.max(16, Y_(196)), mh = desk * .25, mw = hole[2] * .66, k = Math.min(mw / m.width, mh / m.height), w = m.width * k, h = m.height * k, X = hole[0] + hole[2] / 2 - w / 2; // the name board, fixed under the beam
      x.strokeStyle = '#2b211a'; x.lineWidth = 3; x.beginPath(); for (const p of [.16, .84]) { x.moveTo(X + w * p, top - 12); x.lineTo(X + w * p, top + 3); } x.stroke(); x.save(); x.shadowColor = 'rgba(30,18,8,.5)'; x.shadowBlur = 10; x.shadowOffsetY = 5; x.imageSmoothingQuality = 'high'; x.drawImage(m, X, top, w, h); x.restore(); spots.push([X, top, w, h]); return; }
    wall.forEach((m, i) => { // the owner's own scrolls, stirring very slightly
      const side = Math.min(W * .2, 260), mw = Math.max(side * .86, Math.min(W * .27, 150)), mh = desk * (grove && room().hang || .66), k = Math.min(mw / m.width, mh / m.height), w = m.width * k, h = m.height * k, X = i ? Math.min(W - w / 2 - 8, W - side / 2) : Math.max(w / 2 + 8, side / 2), Y = desk * (i ? .24 : .2); spots.push([X - w / 2, Y - 16, w, h + 26]);
      scroll(m, i, X, Y, w, h, T);
    });
  }
  // small ink-and-light-colour paintings for the choice cards
  const CARD = {}; for (const [k, src] of Object.entries({
    cottage: 'img/card-cottage.webp',
    rain: 'img/card-rain.webp',
    wind: 'img/card-wind.webp',
    birds: 'img/card-birds.webp'
  })) (CARD[k] = new Image()).later = src;
  CARD.sea = new Image(); CARD.sea.later = 'img/card-sea.webp'; CARD.temple = new Image(); CARD.temple.later = 'img/card-temple.webp';
  function mini(k, key) {
    const w = 300, h = 170, g = k.getContext('2d'), r = rnd(key.length * 7 + 3); k.width = w * 2; k.height = h * 2; g.scale(2, 2); g.fillStyle = '#f7f0df'; g.fillRect(0, 0, w, h); g.lineCap = g.lineJoin = 'round';
    const blot = (X, Y, R, c, a, sq = .5) => { for (let i = 0; i < 5; i++) { const q = R * (.6 + r() * .5), px = X + (r() - .5) * R, py = Y + (r() - .5) * R * sq; g.save(); g.translate(px, py); g.scale(1, sq); const u = g.createRadialGradient(0, 0, q * .1, 0, 0, q); u.addColorStop(0, `rgba(${c},${a})`); u.addColorStop(.75, `rgba(${c},${a * .6})`); u.addColorStop(1, `rgba(${c},0)`); g.fillStyle = u; g.fillRect(-q, -q, q * 2, q * 2); g.restore(); } };
    const br = (P, lw, c) => { g.strokeStyle = c; for (let i = 0; i < P.length - 1; i++) { g.lineWidth = lw * (1 - i / P.length * .7); g.beginPath(); g.moveTo(...P[i]); g.lineTo(...P[i + 1]); g.stroke(); } };
    const hills = (y, a) => { g.save(); mountain(g, w, y, 46, `rgba(88,104,104,${a})`, 31 + y, 'rgba(247,240,223,0)'); g.restore(); };
    if (key === 'rain') { hills(108, .55); hills(140, .4); blot(80, 24, 62, '70,82,86', .34); blot(200, 18, 74, '60,72,78', .38); for (let i = 0; i < 9; i++) { const X = 250 + i * 6, l = 50 + r() * 60; g.strokeStyle = 'rgba(66,92,70,.8)'; g.lineWidth = 1; g.beginPath(); g.moveTo(X, 0); g.quadraticCurveTo(X - 8, l * .5, X - 14, l); g.stroke(); for (let j = 1; j < 9; j++) leaf(g, X - 14 * (j / 9) * (j / 9), l * j / 9, 1.6 + r() * .7, 11, 2, 'rgba(74,104,76,.75)'); } g.strokeStyle = 'rgba(60,72,76,.5)'; g.lineWidth = 1; for (let i = 0; i < 46; i++) { const X = r() * w, Y = 26 + r() * 130, l = 9 + r() * 15; g.beginPath(); g.moveTo(X, Y); g.lineTo(X - l * .28, Y + l); g.stroke(); } }
    if (key === 'wind') { hills(128, .35); for (const [X, a, d] of [[40, .95, 0], [74, .5, 18], [16, .32, 30]]) { const P = []; for (let i = 0; i <= 8; i++) { const t = i / 8; P.push([X + 92 * t * t, 176 - (160 - d) * t]); } br(P, 6.5, `rgba(48,58,50,${a})`); for (let i = 3; i < 9; i++) for (let j = 0; j < 4; j++) leaf(g, P[i][0] + 6 + j * 5, P[i][1] + r() * 5, -.12 + j * .16 + r() * .2, 34 + r() * 22, 4.6, `rgba(${46 + r() * 24 | 0},${64 + r() * 26 | 0},52,${a * (.65 + r() * .35)})`); } for (const [y, a] of [[44, .3], [86, .22], [122, .18]]) { g.strokeStyle = `rgba(70,76,74,${a})`; g.lineWidth = 2.6; g.beginPath(); g.moveTo(150, y); g.bezierCurveTo(200, y - 16, 226, y + 14, 262, y - 4); g.bezierCurveTo(288, y - 18, 270, y - 30, 258, y - 20); g.stroke(); } for (let i = 0; i < 7; i++) leaf(g, 170 + r() * 110, 26 + r() * 110, -.4 + r() * .9, 13, 3, 'rgba(150,104,62,.8)'); }
    if (key === 'birds') { blot(236, 38, 30, '214,120,84', .30, 1); hills(140, .3); br([[-6, 140], [50, 112], [96, 116], [150, 88], [205, 84], [262, 56]], 11, 'rgba(56,46,42,.88)'); br([[96, 116], [120, 78], [112, 40]], 5, 'rgba(56,46,42,.85)'); br([[205, 84], [240, 104], [282, 100]], 4, 'rgba(56,46,42,.8)'); for (const [X, Y] of [[112, 42], [122, 74], [60, 104], [262, 56], [282, 100], [238, 102]]) { for (let i = 0; i < 5; i++) { g.fillStyle = `rgba(196,62,84,${.42 + r() * .25})`; g.beginPath(); g.arc(X + Math.cos(i * 1.257) * 6, Y + Math.sin(i * 1.257) * 6, 5, 0, TAU); g.fill(); } g.fillStyle = 'rgba(90,30,30,.8)'; g.beginPath(); g.arc(X, Y, 1.5, 0, TAU); g.fill(); } g.fillStyle = 'rgba(52,56,60,.92)'; g.beginPath(); g.moveTo(190, 52); g.bezierCurveTo(182, 40, 166, 42, 163, 54); g.bezierCurveTo(158, 74, 146, 82, 126, 100); g.lineTo(134, 102); g.bezierCurveTo(158, 90, 186, 92, 190, 64); g.closePath(); g.fill(); g.fillStyle = 'rgba(247,238,218,.95)'; g.beginPath(); g.ellipse(181, 72, 8, 14, .35, 0, TAU); g.fill(); g.fillStyle = '#2a2623'; g.beginPath(); g.moveTo(189, 52); g.lineTo(199, 55); g.lineTo(189, 58); g.fill(); g.fillStyle = '#f7f0df'; g.beginPath(); g.arc(181, 51, 2, 0, TAU); g.fill(); g.strokeStyle = '#4a3a30'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(172, 86); g.lineTo(170, 94); g.moveTo(180, 86); g.lineTo(180, 92); g.stroke(); }
    if (key === 'cottage') { hills(82, .5); hills(118, .35); blot(150, 158, 90, '128,138,96', .26, .2); g.fillStyle = 'rgba(214,188,142,.9)'; g.fillRect(104, 98, 96, 46); for (let i = 0; i < 260; i++) { const t = r(), u = r(), X = 152 + (t - .5) * (66 + u * 74), Y = 62 + u * 38 + Math.pow(Math.abs(t - .5) * 2, 2) * 6; g.strokeStyle = `rgba(${120 + r() * 50 | 0},${92 + r() * 34 | 0},56,.6)`; g.lineWidth = 1.3; g.beginPath(); g.moveTo(X, Y); g.lineTo(X + (t - .5) * 14, Y + 11); g.stroke(); } g.strokeStyle = 'rgba(48,38,32,.9)'; g.lineWidth = 2; g.strokeRect(104, 104, 96, 40); g.strokeRect(134, 110, 18, 34); g.strokeRect(152, 110, 18, 34); g.lineWidth = .8; for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(134, 110 + i * 7); g.lineTo(170, 110 + i * 7); g.stroke(); } br([[238, 160], [232, 118], [244, 84], [234, 50]], 7, 'rgba(64,50,42,.85)'); for (const [X, Y] of [[222, 58], [252, 48], [262, 82], [214, 90]]) for (let i = 0; i < 34; i++) { const a = -Math.PI / 2 + (r() - .5) * 2.4; g.strokeStyle = 'rgba(56,84,66,.6)'; g.lineWidth = 1; g.beginPath(); g.moveTo(X + (r() - .5) * 26, Y); g.lineTo(X + (r() - .5) * 20 + Math.cos(a) * 15, Y + Math.sin(a) * 11); g.stroke(); } }
    const C = CARD[key]; if (C) { bring(C); const put = () => g.drawImage(C, 0, 0, w, h); if (C.naturalWidth) { put(); return; } C.addEventListener('load', put, { once: true }); }
    if (key === 'office' && !bring(ROOM.office.img).naturalWidth) ROOM.office.img.addEventListener('load', () => mini(k, key), { once: true });
    if (key === 'office' && ROOM.office.img.naturalWidth) { const S = ROOM.office.img, sh = S.width * h / w; g.drawImage(S, 0, S.height - sh, S.width, sh, 0, 0, w, h); return; }
    if (key === 'office') { g.strokeStyle = 'rgba(62,46,38,.85)'; g.lineWidth = 3; g.fillStyle = 'rgba(158,122,90,.22)'; g.fillRect(8, 8, 284, 154); g.strokeRect(8, 8, 284, 154); g.beginPath(); g.moveTo(8, 88); g.lineTo(292, 88); g.moveTo(104, 8); g.lineTo(104, 88); g.moveTo(196, 88); g.lineTo(196, 162); g.moveTo(206, 8); g.lineTo(206, 88); g.stroke(); const col = ['142,72,62', '74,98,118', '98,118,90', '176,140,82']; const stack = (X, B, n, bw) => { for (let i = 0; i < n; i++) { const y = B - (i + 1) * 11, o = (r() - .5) * 8; g.fillStyle = `rgba(${col[(i + n) % 4]},.62)`; g.fillRect(X + o, y, bw, 9.5); g.fillStyle = 'rgba(250,244,228,.9)'; g.fillRect(X + o + bw * .8, y + 1.5, bw * .2, 6.5); g.strokeStyle = 'rgba(52,40,34,.75)'; g.lineWidth = 1; g.strokeRect(X + o, y, bw, 9.5); } }; stack(20, 86, 5, 70); stack(212, 86, 4, 68); stack(24, 160, 4, 74); stack(108, 160, 3, 74); scale(g, 155, 84, 78); g.fillStyle = 'rgba(92,122,128,.7)'; g.beginPath(); g.roundRect(222, 122, 34, 38, 4); g.fill(); g.strokeStyle = 'rgba(52,40,34,.8)'; g.stroke(); for (const [a, l] of [[-1.9, 34], [-1.6, 42], [-1.25, 36]]) br([[239, 122], [239 + Math.cos(a) * l, 122 + Math.sin(a) * l]], 3.4, 'rgba(110,78,48,.9)'); }
    for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(${r() < .5 ? '110,86,50' : '255,252,240'},${r() * .10})`; g.fillRect(r() * w, r() * h, 1.5, 1.5); }
  }
  return {
    rnd, cv, leaf, wood, mini, FACE, gift() { walk = 1; }, get lit() { return lit > 0 && Date.now() - lit < BURN; }, light(on) { lit = on ? Date.now() : 0; },
    init(canvas) { c = canvas; x = c.getContext('2d'); this.resize(); raf = requestAnimationFrame(frame); },
    resize() { const vw = c.parentNode.clientWidth, vh = c.parentNode.clientHeight; if (!vw || !vh) return; W = vw; H = Math.round(vh * 1.36); desk = Math.round(vh * .46); dpr = Math.min(1.5, devicePixelRatio || 1); c.width = W * dpr; c.height = H * dpr; c.style.height = H + 'px'; build(); },
    set(p, w) { const same = p === place && w === wx; place = p; wx = w; supply(); if (!same) build(); },
    hang(list) { wall = list; if (c) build(); }, hit(px, py) { return spots.findIndex(s => px > s[0] && px < s[0] + s[2] && py > s[1] && py < s[1] + s[3]); },
    look(v) { v = v ? 1 : 0; if (v === to) return; from = pan; to = v; began = still ? -1e4 : now; }, get wall() { return !!gallery; },
    calm(v) { calm = v; }, pause(v) { cancelAnimationFrame(raf); if (!v) raf = requestAnimationFrame(frame); }
  };
})();
