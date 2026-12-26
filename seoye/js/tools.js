// The scholar's things, drawn from plain to precious (tier 0..3).
const Tools = (() => {
  const TAU = Math.PI * 2, { rnd, cv, wood } = Scene;
  const SETS = ['서당 학동', '글방 선비', '이름난 장인', '임금님 어전'];
  const INFO = {
    stone: { name: '벼루', items: [['막돌 벼루', '꾸밈없는 회색 돌'], ['남포 오석 벼루', '까맣고 결이 고운 돌'], ['단양 자석 벼루', '붉은 돌결을 그대로 살림'], ['금선 벼루', '자줏빛 돌에 금실 한 줄']] },
    stick: { name: '먹', items: [['민먹', '글자 없는 막먹'], ['송연먹', '소나무 그을음으로 만든 먹'], ['유연먹', '기름 그을음, 윤이 도는 먹'], ['금니 용향먹', '금칠에 은은한 향']] },
    brush: { name: '붓', items: [['대나무 막붓', '털이 거칠고 갈라짐이 많음'], ['양털 붓', '부드럽고 물을 많이 머금음'], ['족제비털 붓', '탄력 있고 끝이 모임'], ['자개 겸호 붓', '강약이 고름']] },
    weight: { name: '문진', items: [['냇가 조약돌', '손에 맞는 둥근 돌'], ['참나무 문진', '반듯한 나무토막'], ['놋쇠 문진', '묵직한 놋쇠 막대'], ['백자 청화 문진', '푸른 무늬 백자']] }
  };
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  const speck = (g, x, y, w, h, n, a, s) => { const r = rnd(s); for (let i = 0; i < n; i++) { g.fillStyle = r() < .5 ? `rgba(0,0,0,${a * r()})` : `rgba(255,255,255,${a * .7 * r()})`; g.fillRect(x + r() * w, y + r() * h, 1 + r() * 1.4, 1 + r() * 1.4); } };
  // carved line: dark cut with a lit lower lip
  const carve = (g, path, lw, gold) => { g.lineCap = g.lineJoin = 'round'; g.save(); g.translate(0, lw * .55); g.strokeStyle = 'rgba(255,235,215,.28)'; g.lineWidth = lw; path(); g.stroke(); g.restore(); g.strokeStyle = gold ? '#d8b25c' : 'rgba(0,0,0,.55)'; g.lineWidth = lw; path(); g.stroke(); };
  const cloud = (g, x, y, s) => () => { g.beginPath(); g.moveTo(x - s * 1.6, y + s * .5); g.quadraticCurveTo(x - s * 1.9, y - s * .3, x - s, y - s * .2); g.quadraticCurveTo(x - s * .7, y - s * 1.1, x, y - s * .7); g.quadraticCurveTo(x + s * .8, y - s * 1.1, x + s, y - s * .1); g.quadraticCurveTo(x + s * 1.9, y - s * .2, x + s * 1.6, y + s * .5); g.quadraticCurveTo(x, y + s * .8, x - s * 1.6, y + s * .5); g.moveTo(x - s * .35, y); g.arc(x - s * .05, y + s * .02, s * .3, Math.PI, Math.PI * 2.5); };
  /* The inkstone is carved, not outlined: a height field (body, rounded shoulders, worn sloping floor, deep well)
     lit by one window. Units are stone widths, origin at the middle, y towards the writer. */
  const ss = (a, b, x) => { x = (x - a) / (b - a); x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); };
  const BODY = [ // half height, corner, unevenness, bed corner, base colour, polish, grain
    { hh: .635, r: .30, un: .020, br: .33, col: [128, 128, 124], pol: .05, gr: .0042 }, { hh: .65, r: .085, un: .0035, br: .20, col: [64, 67, 71], pol: .26, gr: .00022 },
    { hh: .65, r: .13, un: .005, br: .30, col: [118, 72, 64], pol: .20, gr: .00026 }, { hh: .65, r: .19, un: .004, br: .33, col: [72, 58, 68], pol: .30, gr: .0002 }];
  const hash = (i, j) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
  const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v - .5; };
  const box = (x, y, a, b, r) => { const p = Math.abs(x) - a + r, q = Math.abs(y) - b + r; return Math.hypot(Math.max(p, 0), Math.max(q, 0)) + Math.min(Math.max(p, q), 0) - r; };
  const outer = (B, x, y) => box(x, y, .49, B.hh, B.r) + B.un * (noise(x * 3.1 + 7, y * 3.1) * 2 + noise(x * 8 + 3, y * 8) * .7);
  const inner = (B, x, y) => box(x, y - .035, .365 - .02 * ss(.1, .55, y), .50, B.br) + B.un * .6 * noise(x * 4 + 20, y * 4) * 2;
  // how far the floor lies below the rim
  const depth = (t, x, y, e = inner(BODY[t], x, y)) => { if (e > .02) return 0; const lip = y + .22 + .55 * x * x; return ss(.012, -.075, e) * (.022 + .030 * ss(.52, -.16, y) + .016 * Math.max(0, 1 - 6 * x * x - 5 * (y - .1) * (y - .1)) + .10 * ss(.03, -.12, lip)); };
  const BAKED = {};
  function bake(t, w) {
    const key = t + ':' + w; if (BAKED[key]) return BAKED[key]; const B = BODY[t], h = Math.round(w * 1.34), k = cv(w, h), g = k.getContext('2d'), im = g.createImageData(w, h), D = im.data, H = new Float32Array(w * h), E = new Float32Array(w * h), I = new Float32Array(w * h), P = new Float32Array(w * h), bev = [.10, .055, .06, .065][t];
    for (let j = 0, n = 0; j < h; j++) for (let i = 0; i < w; i++, n++) { const x = (i + .5 - w / 2) / w, y = (j + .5 - h / 2) / w, o = E[n] = outer(B, x, y); if (o > .01) continue; const q = Math.min(1, Math.max(0, -o / bev)), e = I[n] = inner(B, x, y), dp = P[n] = depth(t, x, y, e); H[n] = bev * .8 * Math.sqrt(Math.max(0, 1 - (1 - q) * (1 - q))) - dp + .004 * Math.exp(-Math.pow((e - .030) / .016, 2)) + B.gr * (noise(x * 38, y * 38) + .6 * noise(x * 90, y * 90)) * (dp > .01 ? .45 : 1); }
    const lx = -.38, ly = -.62, lz = .69, S = Math.max(1, w / 150);
    for (let j = 0, n = 0; j < h; j++) for (let i = 0; i < w; i++, n++) {
      const o = E[n]; if (o > .004) continue; const l = H[i ? n - 1 : n], r = H[i < w - 1 ? n + 1 : n], u = H[j ? n - w : n], b = H[j < h - 1 ? n + w : n]; let nx = (l - r) * w * .5, ny = (u - b) * w * .5; const m = 1 / Math.hypot(nx, ny, 1); nx *= m; ny *= m; const dif = Math.max(0, nx * lx + ny * ly + m * lz);
      let sh = 0; for (let q = 1; q < 9; q++) { const st = q * q * .55 * S, a = Math.round(i + lx * st), c = Math.round(j + ly * st); if (a < 0 || c < 0 || a >= w || c >= h) break; sh = Math.max(sh, (H[c * w + a] - H[n] - st / w * .78) * 26 / (1 + q * .35)); } sh = 1 - .62 * Math.min(1, Math.max(0, sh));
      const x = (i + .5 - w / 2) / w, y = (j + .5 - h / 2) / w, dp = P[n], ao = 1 - .42 * ss(.03, .16, dp) - .16 * ss(.0, .03, dp) * ss(-.09, 0, I[n]); // light falls off into the well
      let c = 1 + .34 * noise(x * 5 + 40, y * 5) + (t ? .08 : .20) * noise(x * 17, y * 17 + 9) + (t ? .09 : .16) * noise(x * 150, y * 150); const vein = t ? 9 : Math.abs(noise(x * 3.2 + noise(x * 7, y * 7) * 1.2 + 11, y * 5.5 + x * 2)); c += .20 * Math.exp(-vein * 90); if (t) c += [0, .07, .20, .12][t] * noise(x * 2.2 + 3 * noise(x * 1.7 + 5, y * 1.7), y * 9 + x * 5 + 4 * noise(x * 2.3, y * 2.3 + 8)); // bedding lines of the rock
      const fl = hash(i * 7 + 13, j * 5 + 1); if (fl > .9975) c += .35; else if (fl < .003) c -= .25;
      const gold = t === 3 ? Math.exp(-Math.pow((I[n] - .047) / .0036, 2) * 1.2) * Math.min(1, .82 + .7 * noise(x * 26, y * 26)) : 0, li = (.34 + .86 * dif) * sh * ao, hx = lx * .55, hy = ly * .55 - .12, hz = .9, hn = 1 / Math.hypot(hx, hy, hz), sp = Math.pow(Math.max(0, (nx * hx + ny * hy + m * hz) * hn), 26) * (B.pol + gold * .5) * sh * ao * (1 + .25 * noise(x * 90, y * 90)), z = n * 4, al = Math.min(1, Math.max(0, .5 - o * w));
      for (let q = 0; q < 3; q++) { const base = B.col[q] * (1 - gold) + [206, 162, 84][q] * gold, tint = q === 0 ? 1.02 : q === 2 ? .97 : 1; D[z + q] = Math.min(255, base * c * li * tint + 225 * sp); } D[z + 3] = al * 255;
    } g.putImageData(im, 0, 0); return BAKED[key] = k;
  }
  function stone(g, x, y, w, h, t) {
    const T = g.getTransform().a || 1, k = bake(t, Math.min(460, Math.round(w * T))), hh = w * 1.34; y += (h - hh) / 2; g.save();
    for (const [b, oy, a] of [[.16, .075, .34], [.04, .018, .5]]) { g.shadowColor = `rgba(38,20,8,${a})`; g.shadowBlur = w * b * T; g.shadowOffsetY = w * oy * T; g.shadowOffsetX = w * oy * .45 * T; g.drawImage(k, x, y, w, hh); } g.restore();
    return { b: [x + w * .12, y + hh / 2 - w * .475, w * .76, w * 1.02], depth: (u, v) => depth(t, (u - .5) * .76, v * 1.02 - .475) };
  }
  // the carved front of an ink stick, painted once and then laid onto its moving face
  const FACE = {}, MARK = ['', '松煙', '墨香', '龍香'];
  function face(t) {
    if (FACE[t]) return FACE[t]; const w = 160, h = 400, k = cv(w, h), g = k.getContext('2d'), metal = ['', '#b9bcc0', '#cba765', '#e2bd63'][t], r = rnd(20 + t); FACE[t] = k;
    const paint = () => {
      let q = g.createLinearGradient(0, 0, w, 0); q.addColorStop(0, '#46474a'); q.addColorStop(.1, '#2c2d2f'); q.addColorStop(.55, '#232426'); q.addColorStop(1, '#151517'); g.fillStyle = q; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(${r() < .5 ? '255,255,255' : '0,0,0'},${r() * .06})`; g.fillRect(r() * w, r() * h, 1 + r() * 2, 2 + r() * 14); }
      if (t) { g.strokeStyle = metal; g.globalAlpha = .75; g.lineWidth = 3; rr(g, 20, 22, w - 40, h * .66, 12); g.stroke(); g.globalAlpha = .92; g.fillStyle = metal; g.font = '84px "Yuji Boku",serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; const y0 = t === 3 ? 122 : 100; [...MARK[t]].forEach((c, i) => g.fillText(c, w / 2, y0 + i * 92)); if (t === 3) { g.lineWidth = 3; cloud(g, w / 2, 56, 18)(); g.stroke(); } g.globalAlpha = 1; }
    }; paint(); if (t) document.fonts.load('84px "Yuji Boku"', MARK[t]).then(paint).catch(() => { }); return k;
  }
  // ink stick as a real block standing on (0,0). yaw turns it, tx/ty lean its top; len 0..1 is what is left of it
  function held(g, t, s, o) {
    const w = s * .125, d = s * .072, L = s * .80 * (o.len || 1), ca = Math.cos(o.yaw), sa = Math.sin(o.yaw), P = (x, y, z) => [x * ca - y * sa + o.tx * z, (x * sa + y * ca) * .88 + o.ty * z - z * .54];
    const quad = q => { g.beginPath(); q.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.closePath(); }, area = q => (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]); g.save(); g.lineJoin = 'round';
    const edge = s * .016, sides = [[[w, d, L], [w, -d, L], [w, -d, 0], [w, d, 0], ['#1d1e20', '#0b0b0c']], [[-w, -d, L], [-w, d, L], [-w, d, 0], [-w, -d, 0], ['#5a5c60', '#2b2c2e']]];
    for (const f of sides) { const q = f.slice(0, 4).map(p => P(...p)); if (area(q) <= 0) continue; const G = g.createLinearGradient(...q[0], ...q[3]); G.addColorStop(0, f[4][0]); G.addColorStop(1, f[4][1]); g.fillStyle = g.strokeStyle = G; g.lineWidth = edge; quad(q); g.fill(); g.stroke(); }
    const a = P(-w, d, L), b = P(w, d, L), c = P(-w, d, 0), e = P(w, d, 0), F = face(t); g.strokeStyle = '#1c1d1f'; g.fillStyle = '#1c1d1f'; g.lineWidth = edge; quad([a, b, e, c]); g.fill(); g.stroke(); g.save(); g.transform((b[0] - a[0]) / F.width, (b[1] - a[1]) / F.width, (c[0] - a[0]) / F.height, (c[1] - a[1]) / F.height, a[0], a[1]); g.drawImage(F, 0, 0);
    let G = g.createLinearGradient(0, 0, 0, F.height); G.addColorStop(0, 'rgba(255,250,240,.10)'); G.addColorStop(.3, 'rgba(0,0,0,0)'); G.addColorStop(1, 'rgba(0,0,0,.45)'); g.fillStyle = G; g.fillRect(0, 0, F.width, F.height);
    if (o.wet) { G = g.createLinearGradient(0, F.height * .80, 0, F.height); G.addColorStop(0, 'rgba(4,4,6,0)'); G.addColorStop(.25, `rgba(4,4,6,${.8 * o.wet})`); G.addColorStop(1, `rgba(2,2,3,${.95 * o.wet})`); g.fillStyle = G; g.fillRect(0, F.height * .8, F.width, F.height * .2); } g.restore();
    const top = [P(-w, -d, L), P(w, -d, L), b, a]; G = g.createLinearGradient(...top[0], ...top[2]); const lid = t === 3 ? ['#e6c77c', '#a67f35'] : ['#77797d', '#46484b']; G.addColorStop(0, lid[0]); G.addColorStop(1, lid[1]); g.fillStyle = g.strokeStyle = G; quad(top); g.fill(); g.stroke();
    g.lineCap = 'round'; g.lineWidth = s * .006; g.strokeStyle = 'rgba(255,252,244,.34)'; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); G = g.createLinearGradient(...a, ...c); G.addColorStop(0, 'rgba(255,252,244,.34)'); G.addColorStop(.8, 'rgba(255,252,244,.03)'); g.strokeStyle = G; g.beginPath(); g.moveTo(...a); g.lineTo(...c); g.stroke(); g.restore();
  }
  // brush with its tip at (0,0), handle rising along -y; tint = ink on the hair
  function brush(g, t, L, tint, load = 1) {
    const w = L * .042, hair = L * .2, fer = L * .05; g.save(); let q = g.createLinearGradient(-w, 0, w, 0); q.addColorStop(0, '#d9c7a4'); q.addColorStop(.4, ['#e9dfc8', '#f8f3e6', '#c98f55', '#f3e8d2'][t]); q.addColorStop(1, '#8d7652'); const hp = () => { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-w * .5, -hair * .3, -w * 1.25, -hair * .5, -w * .95, -hair); g.lineTo(w * .95, -hair); g.bezierCurveTo(w * 1.25, -hair * .5, w * .5, -hair * .3, 0, 0); }; hp(); g.fillStyle = q; g.fill();
    if (tint) { g.save(); hp(); g.clip(); q = g.createLinearGradient(0, 0, 0, -hair); q.addColorStop(0, tint); q.addColorStop(.35 + .4 * load, tint); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(-w * 2, -hair, w * 4, hair); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(-w * .45, -hair * .75, w * .16, hair * .45); g.restore(); }
    q = g.createLinearGradient(-w, 0, w, 0); const fc = [['#6d5632', '#a98a56', '#4b3a20'], ['#2c2a28', '#6b6762', '#141312'], ['#8a8f94', '#f2f4f5', '#5c6166'], ['#9b742a', '#f6dd96', '#6f4f17']][t]; [0, .35, 1].forEach((s, i) => q.addColorStop(s, fc[i])); g.fillStyle = q; g.beginPath(); g.moveTo(-w, -hair); g.lineTo(-w * .8, -hair - fer); g.lineTo(w * .8, -hair - fer); g.lineTo(w, -hair); g.fill();
    const y0 = -hair - fer, y1 = -L; q = g.createLinearGradient(-w * .7, 0, w * .7, 0); const hc = [['#b0935a', '#e6cf96', '#7d6434'], ['#8c6a3c', '#cfa86c', '#5b4121'], ['#4e1a14', '#9c4433', '#2c0d09'], ['#0d0c10', '#4a4852', '#050406']][t];[0, .33, 1].forEach((s, i) => q.addColorStop(s, hc[i])); g.fillStyle = q; g.beginPath(); g.moveTo(-w * .7, y0); g.lineTo(-w * .52, y1); g.lineTo(w * .52, y1); g.lineTo(w * .7, y0); g.fill();
    if (t < 2) for (let i = 1; i < 4; i++) { g.fillStyle = 'rgba(60,35,10,.55)'; g.fillRect(-w * .66, y0 + (y1 - y0) * i / 4, w * 1.32, L * .005); }
    if (t === 3) { const r = rnd(3); for (let i = 0; i < 60; i++) { const Y = y0 + (y1 - y0) * (.04 + r() * .5); g.fillStyle = `hsla(${150 + r() * 170},55%,${70 + r() * 18}%,.9)`; g.beginPath(); g.ellipse((r() - .5) * w * .95, Y, w * .13, w * .07, r() * 3, 0, TAU); g.fill(); } }
    if (t >= 2) { g.fillStyle = q = t === 3 ? '#e4c06a' : '#d5d9dc'; g.fillRect(-w * .56, y1, w * 1.12, L * .03); g.strokeStyle = t === 3 ? '#b3261e' : '#7b5a3a'; g.lineWidth = L * .007; g.beginPath(); g.ellipse(0, y1 - L * .035, w * .35, L * .035, 0, 0, TAU); g.stroke(); } g.restore();
  }
  function weight(g, x, y, w, h, t) {
    g.save(); g.shadowColor = 'rgba(20,8,0,.5)'; g.shadowBlur = h * .6; g.shadowOffsetY = h * .28; let q;
    if (!t) { q = g.createRadialGradient(x + w * .4, y + h * .2, 1, x + w * .5, y + h * .5, w * .4); q.addColorStop(0, '#c9c5bb'); q.addColorStop(1, '#6e6b65'); g.fillStyle = q; g.beginPath(); g.ellipse(x + w / 2, y + h / 2, w * .3, h * .72, .06, 0, TAU); g.fill(); g.restore(); return; }
    q = g.createLinearGradient(0, y, 0, y + h); const cs = { 1: ['#a87b4c', '#86592f', '#5c3a1b'], 2: ['#f4dc93', '#bd9444', '#7b5a1f'], 3: ['#ffffff', '#eef1ef', '#b9c3c6'] }[t]; [0, .5, 1].forEach((s, i) => q.addColorStop(s, cs[i])); g.fillStyle = q; rr(g, x, y, w, h, t === 1 ? h * .12 : h * .4); g.fill(); g.restore();
    if (t === 3) { g.save(); g.strokeStyle = '#34599b'; g.lineWidth = h * .07; rr(g, x + h * .2, y + h * .16, w - h * .4, h * .68, h * .28); g.stroke(); for (let i = 0; i < 4; i++) { cloud(g, x + w * (.2 + i * .2), y + h * .52, h * .17)(); g.stroke(); } g.restore(); }
    if (t === 2) { g.strokeStyle = 'rgba(80,50,10,.5)'; g.lineWidth = 1; rr(g, x + h * .25, y + h * .22, w - h * .5, h * .56, h * .2); g.stroke(); }
    if (t === 1) { g.save(); rr(g, x, y, w, h, h * .12); g.clip(); g.strokeStyle = 'rgba(50,25,5,.35)'; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(x, y + h * (.15 + i * .18)); g.quadraticCurveTo(x + w / 2, y + h * (.22 + i * .15), x + w, y + h * (.12 + i * .19)); g.stroke(); } g.restore(); }
  }
  function thumb(canvas, kind, t) { const s = 72, d = 2; canvas.width = canvas.height = s * d; const g = canvas.getContext('2d'); g.scale(d, d); if (kind === 'stone') stone(g, 16, 7, 40, 56, t); if (kind === 'stick') { g.translate(32, 57); held(g, t, 92, { yaw: -.22, tx: .06, ty: 0 }); } if (kind === 'brush') { g.translate(16, 64); g.rotate(.62); brush(g, t, 72); } if (kind === 'weight') weight(g, 8, 29, 56, 14, t); }
  return { SETS, INFO, stone, held, brush, weight, thumb, rr };
})();
