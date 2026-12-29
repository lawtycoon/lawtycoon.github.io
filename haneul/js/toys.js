// 장에서 산 물건을 마당에서 갖고 논다: 팽이 치기, 바람개비, 구슬치기, 고무신으로 돌 쓰러뜨리기, 병아리와 나눠 먹기.
// 점수도 시간도 없다. 손짓에 따라 움직이고, 할머니가 한마디 거든다.
const TOYS = {
  top: ['팽이 치기', '팽이를 옆으로 휙 쳐 보렴. 자꾸 쳐 주면 쓰러지지 않는단다.'], wheel: ['바람개비', '바람개비를 들고 이리저리 달려 보렴.'],
  marble: ['구슬치기', '앞에 있는 구슬을 위로 튕겨서 동그라미 안의 구슬을 맞혀 보렴.'], shoe: ['고무신 날리기', '고무신을 휙 날려서 저기 세워 둔 돌을 쓰러뜨려 보렴.'],
  pop: ['뻥튀기 나눠 먹기', '마당을 누르면 뻥튀기를 뿌린단다. 닭이랑 병아리도 좀 주렴.'], kwa: ['꽈배기 나눠 먹기', '마당을 누르면 꽈배기를 떼어 준단다. 닭이랑 병아리도 좀 주렴.']
};
const Toys = (() => {
  const TAU = Math.PI * 2, R = Math.random, cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, I = n => Scene.img(n), ok = i => i.complete && i.naturalWidth;
  let key = '', T = 0, tell = () => { }, hold = null, s = {}, said = '';
  const word = (id, t) => { if (said === id) return; said = id; tell(t); };
  const span = () => { const v = Scene.view; return [Math.max(120, -v.x / v.k), Math.min(1700, (v.vw - v.x) / v.k)]; }, mid = () => { const [a, b] = span(); return (a + b) / 2; };
  const shade = (g, x, y, w, a = .2) => { g.fillStyle = `rgba(60,44,28,${a})`; g.beginPath(); g.ellipse(x, y, w, w * .24, 0, 0, TAU); g.fill(); };
  const put = (g, n, x, y, h, d = 1) => { const i = I(n); if (!ok(i)) return; const w = h * i.naturalWidth / i.naturalHeight; g.save(); g.translate(x, y); g.scale(d, 1); g.drawImage(i, -w / 2, -h, w, h); g.restore(); };
  const cut = (g, i, P) => { g.beginPath(); P.forEach(p => g.lineTo(...p)); g.closePath(); g.clip(); g.drawImage(i, 0, 0); };

  // 뜯은 조각: 뻥튀기는 튀긴 쌀알이 뭉친 모양, 꽈배기는 설탕 묻은 도톰한 조각
  const crumb = (g, z) => { const P = key === 'pop', B = P ? [[-.5, .1, .5], [.1, -.35, .55], [.55, .15, .48], [0, .35, .5]] : [[-.45, .05, .55], [.3, -.05, .62]]; g.fillStyle = P ? '#a98a5a' : '#7d4a1e'; for (const [x, y, r] of B) { g.beginPath(); g.arc(x * z, y * z, r * z + 2, 0, TAU); g.fill(); } g.fillStyle = P ? '#f6e6c2' : '#cf8840'; for (const [x, y, r] of B) { g.beginPath(); g.arc(x * z, y * z, r * z, 0, TAU); g.fill(); } g.fillStyle = P ? 'rgba(190,150,92,.55)' : 'rgba(255,244,220,.85)'; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(Math.cos(i * 2.4) * z * .55, Math.sin(i * 2.4) * z * .4, z * (P ? .13 : .07), 0, TAU); g.fill(); } };

  const K = {
    top: {
      init() { s = { x: mid(), y: 930, vx: 0, w: .85, a: -.49, dust: [] }; },
      up(x, y, dx, dy) { const L = Math.hypot(dx, dy); if (L < 12 && Math.hypot(x - s.x, y - (s.y - 130)) > 260) return; const was = s.w; s.w = Math.min(1, s.w + .3 + Math.min(.4, L / 500)); s.vx = cl(s.vx + (L < 12 ? (R() - .5) * 200 : dx * 1.6), -520, 520); Sound.play('page1', .5, 1.5); for (let i = 0; i < 7; i++) s.dust.push({ x: s.x + (R() - .5) * 60, y: s.y, v: (R() - .5) * 130, t: 0 }); if (was < .12) word('up' + T, '옳지, 다시 도는구나!'); else if (s.w > .95) word('fast', '아이고, 쌩쌩 잘도 돈다!'); },
      draw(g, dt) {
        const i = I('g-top'), [a, b] = span(); s.w = Math.max(0, s.w - dt * .085); s.x += s.vx * dt; s.vx *= Math.exp(-dt * 1.3); if (s.x < a + 130) { s.x = a + 130; s.vx = Math.abs(s.vx); } if (s.x > b - 130) { s.x = b - 130; s.vx = -Math.abs(s.vx); }
        if (s.w < .02) word('down', '팽이가 잠들었네. 한 번 쳐서 깨워 보렴.'); const low = cl(1 - s.w / .3), lie = s.w < .02, to = lie ? .98 : -.49 + low * .2 * Math.sin(T * 5) + .025 * Math.sin(T * 31); s.a += (to - s.a) * Math.min(1, dt * (lie ? 5 : 14)); shade(g, s.x + (lie ? 70 : 0), s.y + 2, lie ? 120 : 84); g.save(); g.translate(s.x + low * 12 * Math.sin(T * 3), s.y); g.rotate(s.a); g.scale(.86, .86); g.translate(-21, -268);
        if (ok(i)) { g.save(); cut(g, i, [[0, 0], [236, 0], [236, 156], [214, 194], [78, 266], [21, 285], [0, 279]]); g.restore(); } g.restore();
        if (!lie) { g.save(); g.translate(s.x + low * 12 * Math.sin(T * 3), s.y); g.rotate(s.a + .49); const q = cl(s.w * 1.6); g.lineCap = 'round'; for (let j = 0; j < 4; j++) { const e = T * (9 + 17 * s.w) + j * 1.7; g.strokeStyle = j % 2 ? `rgba(255,240,205,${.6 * q})` : `rgba(96,62,28,${.5 * q})`; g.lineWidth = 4; g.beginPath(); g.ellipse(0, -188 + j * 27, 92 - j * 12, 20 - j * 3, 0, e % Math.PI * .5, e % Math.PI * .5 + 1.5); g.stroke(); } g.restore(); }
        for (const p of s.dust) { p.t += dt; g.fillStyle = `rgba(170,140,96,${.4 * cl(1 - p.t / .7)})`; g.beginPath(); g.arc(p.x + p.v * p.t, p.y - 26 * p.t, 9 + 22 * p.t, 0, TAU); g.fill(); } s.dust = s.dust.filter(p => p.t < .7);
      }
    },
    wheel: {
      init() { s = { x: mid(), y: 520, tx: mid(), ty: 520, w: 2, a: 0, lean: 0 }; },
      down(x, y) { s.w += 5; Sound.play('leaves1', .3); }, move(x, y) { const [a, b] = span(); s.tx = cl(x, a + 150, b - 150); s.ty = cl(y - 60, 380, 660); },
      draw(g, dt) {
        const k = Math.min(1, dt * 9), dx = (s.tx - s.x) * k, dy = (s.ty - s.y) * k; s.x += dx; s.y += dy; const v = Math.hypot(dx, dy) / Math.max(dt, .008); s.w += (Math.min(26, v * .03) + 1.2 - s.w) * Math.min(1, dt * (v * .03 > s.w ? 6 : .7)); s.a += s.w * dt; s.lean += (cl(dx / Math.max(dt, .008) / 2400, -.3, .3) - s.lean) * Math.min(1, dt * 6); if (s.w > 14) word('w', '쌩쌩 돈다! 온 마당에 바람이 이는구나.');
        const b = I('g-wheel-b'), st = I('g-wheel-s'); shade(g, s.x, 985, 60, .14); g.save(); g.translate(s.x, s.y); g.rotate(s.lean); if (ok(st)) g.drawImage(st, -14, 0, 28, 440); g.rotate(s.a); if (ok(b)) { g.drawImage(b, -180, -180, 360, 360); const q = cl((s.w - 7) / 12); if (q) for (let j = 1; j < 4; j++) { g.globalAlpha = .22 * q; g.rotate(-.16); g.drawImage(b, -180, -180, 360, 360); } } g.restore();
      }
    },
    marble: { // 땅은 비스듬히 본다: 세로는 가로의 절반
      init() { const cx = mid(); s = { cx, me: { x: 0, z: 250, vx: 0, vz: 0, r: 36, c: 0, a: 0 }, L: [[-70, -20], [62, -50], [0, 50], [-10, -100], [105, 45]].map(([x, z], i) => ({ x, z, vx: 0, vz: 0, r: 31, c: i % 3 + 1, a: i })), go: 0, rest: 0 }; },
      up(x, y, dx, dy) { if (s.go || dy > -14) return; const L = Math.hypot(dx, dy * 2), v = cl(L * 3.2, 420, 1500); s.me.vx = dx / L * v; s.me.vz = dy * 2 / L * v; s.go = 1; Sound.play('page2', .5, 1.6); },
      draw(g, dt) {
        const A = [s.me, ...s.L], Y = z => 850 + z * .42; g.save(); g.strokeStyle = 'rgba(120,86,50,.6)'; g.lineWidth = 6; g.setLineDash([26, 9, 14, 7]); g.beginPath(); g.ellipse(s.cx, 850, 190, 80, 0, 0, TAU); g.stroke(); g.restore();
        for (let n = 0; n < 3; n++) { const d = dt / 3; for (const p of A) { p.x += p.vx * d; p.z += p.vz * d; const v = Math.hypot(p.vx, p.vz), f = Math.max(0, v - 420 * d) / (v || 1); p.vx *= f; p.vz *= f; p.a += v * d / p.r; if (p.z < -330) { p.z = -330; p.vz *= -.4; } if (Math.abs(p.x) > 420) { p.x = Math.sign(p.x) * 420; p.vx *= -.5; } } for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) { const p = A[i], q = A[j], X = q.x - p.x, Z = q.z - p.z, D = Math.hypot(X, Z) || 1, m = p.r + q.r - D; if (m <= 0) continue; const u = X / D, w = Z / D, h = (p.vx - q.vx) * u + (p.vz - q.vz) * w; p.x -= u * m / 2; p.z -= w * m / 2; q.x += u * m / 2; q.z += w * m / 2; if (h > 0) { p.vx -= u * h * .95; p.vz -= w * h * .95; q.vx += u * h * .95; q.vz += w * h * .95; if (h > 60) { Sound.play('jar', Math.min(.6, h / 900), 2.4); s.hit = 1; } } } }
        if (s.go && A.every(p => Math.hypot(p.vx, p.vz) < 2)) { s.rest += dt; if (s.rest > .5) { const left = s.L.filter(p => Math.hypot(p.x, p.z) < 190); s.L = left; Object.assign(s.me, { x: 0, z: 250, vx: 0, vz: 0 }); s.go = s.rest = 0; if (!left.length) { word('all' + T, '구슬을 다 내보냈네! 한 판 더 해 볼까?'); K.marble.init(); } else word('m' + T, s.hit ? '딱! 맞았구나. 동그라미 밖으로 나갈 때까지 쳐 보렴.' : '아깝다! 구슬 쪽으로 곧게 튕겨 보렴.'); s.hit = 0; } }
        if (hold && !s.go) { const dx = hold.x - hold.x0, dy = hold.y - hold.y0; if (dy < -14) { const L = Math.hypot(dx, dy); g.fillStyle = 'rgba(158,45,32,.7)'; for (let i = 1; i < 6; i++) { g.beginPath(); g.arc(s.cx + s.me.x + dx / L * (30 + i * 34), Y(s.me.z) - 20 + dy / L * (20 + i * 24), 8 - i, 0, TAU); g.fill(); } } }
        for (const p of A.slice().sort((a, b) => a.z - b.z)) { const x = s.cx + p.x, y = Y(p.z), r = p.r * (1 + p.z / 1600), C = [['#f1b3a0', '#a8402c'], ['#8fc6d8', '#3f7f9b'], ['#9fcf94', '#4b8250'], ['#e9c777', '#a0742a']][p.c]; shade(g, x + 4, y + 2, r * 1.05, .3); g.save(); g.translate(x, y - r * .9); const G = g.createRadialGradient(-r * .35, -r * .4, 1, 0, 0, r); G.addColorStop(0, '#fff'); G.addColorStop(.4, C[0]); G.addColorStop(1, C[1]); g.fillStyle = G; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.strokeStyle = 'rgba(60,42,28,.55)'; g.lineWidth = 2.5; g.stroke(); g.rotate(p.a); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = r * .2; g.lineCap = 'round'; g.beginPath(); g.arc(0, r * .12, r * .5, .3, 2.2); g.stroke(); g.restore(); }
      }
    },
    shoe: { // 고무신을 날려 세워 둔 돌을 쓰러뜨린다. z는 멀어지는 깊이(0 마루 앞 … 1 담 밑)
      init() { s = { L: [[735, .5, 0], [850, .44, 1], [962, .52, 2]].map(([x, z, n]) => ({ x, z, n, on: 1, f: 0, v: 0, d: 1 })), tries: 0 }; K.shoe.back(); }, back() { Object.assign(s, { x: 850, z: -.13, h: 0, vx: 0, vz: 0, vh: 0, a: 0, va: 0, fly: 0, rest: 0, hit: 0 }); },
      up(x, y, dx, dy) { if (s.fly || s.rest) return; if (dy > -20) return word('hint' + T, '고무신을 위로 휙 밀어 보렴.'); const p = cl(-dy / 260, .3, 1); Object.assign(s, { vx: cl(dx * 1.15, -420, 420), vz: .35 + p * .9, vh: 330 + 120 * p, va: 6 + R() * 4, fly: 1 }); s.tries++; Sound.play('leaves1', .5, 1.4); },
      stone(g, o) { const y = 935 - o.z * 175, k = 1 - o.z * .5, W = [58, 66, 60][o.n], H = [168, 150, 178][o.n], P = [[-W, 0], [-W * .98, -H * .55], [-W * .78, -H * .93], [-W * .2, -H], [W * .55, -H * .96], [W * .92, -H * .7], [W, -H * .3], [W * .94, 0]], fall = o.f; shade(g, o.x + 6, y + 1, W * k * (1.15 + fall * .3), .28); g.save(); g.translate(o.x, y - fall * 4); g.scale(k, k); g.rotate(o.d * .34 * fall); g.scale(1, 1 - .7 * fall);
        const out = () => { g.beginPath(); P.forEach((p, i) => { const q = P[(i + 1) % P.length], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; i ? g.quadraticCurveTo(p[0], p[1], m[0], m[1]) : g.moveTo(-W, 0); }); g.closePath(); }; g.save(); g.translate(13, -5); out(); g.fillStyle = '#7f7a6c'; g.fill(); g.restore(); out(); const G = g.createLinearGradient(-W, -H, W, 0); G.addColorStop(0, '#d9d3c2'); G.addColorStop(.5, '#b9b3a2'); G.addColorStop(1, '#928c7c'); g.fillStyle = G; g.fill(); g.save(); g.clip();
        for (let i = 0; i < 26; i++) { const a = Math.sin(i * 12.99 + o.n * 7) * 43758.5, b = Math.sin(i * 78.23 + o.n * 3) * 24634.6, u = a - Math.floor(a), v = b - Math.floor(b); g.fillStyle = i % 3 ? `rgba(96,90,76,${.08 + .1 * u})` : 'rgba(246,242,230,.28)'; g.beginPath(); g.ellipse((u * 2 - 1) * W, -v * H, 5 + 15 * v, 3 + 8 * u, i, 0, TAU); g.fill(); } g.strokeStyle = 'rgba(70,62,50,.4)'; g.lineWidth = 2; g.beginPath(); g.moveTo(-W * .3, -H * .9); g.lineTo(-W * .1, -H * .62); g.lineTo(-W * .32, -H * .4); g.stroke(); g.fillStyle = 'rgba(112,128,74,.35)'; g.beginPath(); g.ellipse(-W * .6, -6, W * .6, 20, 0, 0, TAU); g.fill(); g.restore(); out(); g.strokeStyle = 'rgba(58,48,38,.85)'; g.lineWidth = 4; g.lineJoin = 'round'; g.stroke(); g.restore(); },
      draw(g, dt) {
        const [l, r] = span(); if (s.fly) { const z0 = s.z; s.vh -= 1150 * dt; s.x = cl(s.x + s.vx * dt, l + 60, r - 60); s.z = Math.min(1, s.z + s.vz * dt); s.h += s.vh * dt; s.a += s.va * dt;
          for (const o of s.L) if (o.on && s.h < 165 && z0 <= o.z + .03 && s.z >= o.z - .03 && Math.abs(s.x - o.x) < 88) { o.on = 0; o.v = 1.5; o.d = o.x >= s.x ? 1 : -1; s.hit++; s.vz *= .45; s.vh = Math.min(s.vh, 60); s.va *= -.5; Sound.play('chop', .4, .8); }
          const deck = s.x > 1010 && s.x < 1335 && s.z > .34 && s.z < .78 ? 62 : 0; if (s.vh < 0 && s.h <= deck) { s.h = deck; if (s.fly < 2) { s.vh = Math.abs(s.vh) * .3; s.vz *= .4; s.vx *= .4; s.va *= .4; s.fly = 2; Sound.play('stamp', .35); } else { s.fly = 0; s.rest = 1.7; s.to = Math.round(s.a / TAU) * TAU + [0, .5, -.4][s.tries % 3]; const n = s.L.filter(o => o.on).length; word('s' + T, !n ? '와, 돌을 다 쓰러뜨렸구나! 할미가 다시 세워 주마.' : s.hit > 1 ? `한 번에 ${['', '', '두', '세'][s.hit]} 개나! 이제 ${['', '하나', '둘'][n]} 남았다.` : s.hit ? `딱! 맞았구나. 이제 ${['', '하나', '둘'][n]} 남았다.` : deck ? '어이쿠, 평상 위에 올라갔네!' : s.z > .42 ? '아깝다, 살짝 비껴갔네. 돌 쪽으로 밀어 보렴.' : '조금 더 힘껏 밀어 보렴.'); } } }
        else if (s.rest) { s.a += (s.to - s.a) * Math.min(1, dt * 10); s.rest = Math.max(0, s.rest - dt); if (!s.rest) { if (s.L.every(o => !o.on)) for (const o of s.L) o.on = 2; K.shoe.back(); } }
        for (const o of s.L) { if (o.on === 2) { o.f -= dt * 2.2; if (o.f <= 0) { o.f = 0; o.on = 1; } } else if (!o.on && o.f < 1) { o.v += 9 * dt; o.f = Math.min(1, o.f + o.v * dt); if (o.f === 1) Sound.play('stamp', .3, .8); } }
        const i = I('g-shoe'), y = 935 - s.z * 175, k = (1 - s.z * .5) * .8, me = () => { shade(g, s.x, y, 95 * k * (1 - Math.min(.5, s.h / 900)), .22); g.save(); g.translate(s.x, y - s.h - 62 * k); g.rotate(s.a); g.scale(k, k); g.translate(-258, -210); if (ok(i)) cut(g, i, [[262, 36], [300, 30], [380, 30], [380, 336], [140, 336], [140, 240], [184, 176], [214, 122], [228, 70]]); g.restore(); };
        const D = [...s.L.map(o => [o.z, () => K.shoe.stone(g, o)]), [s.z - .04, me]]; D.sort((a, b) => b[0] - a[0]).forEach(q => q[1]());
      }
    },
    food: { // 어미 닭이 먼저 알아채고 부르면 병아리들이 종종걸음으로 따라온다
      init() { const [l, r] = span(), at = Math.min(r - 170, 1180); s = { bits: [], C: [[1, 0, 850], [0, -150, 905], [0, -70, 835], [0, 105, 915]].map(([hen, d, y], i) => ({ hen, i, x: at + d, y, tx: at + d, ty: y, v: 0, d: -1, f: -1, ph: i, t: 1 + i * .9, see: 0, bow: 0, nod: 0, pk: 0, look: 0 })), ate: 0, peep: 1.5 + R(), cluck: 0 }; Sound.play('chick', .5); },
      up(x, y) { const [a, b] = span(); if (Math.hypot(x - (a + 150), y - 880) < 130) { Sound.play('page2', .3, 1.4); return word('eat' + T, '냠냠, 너도 많이 먹으렴.'); } y = cl(y, 800, 945); const fresh = !s.bits.length; for (let i = 0; i < 4 && s.bits.length < 16; i++) s.bits.push({ x: cl(x + (i - 1.5) * 74 + (R() - .5) * 30, a + 60, b - 60), y: cl(y + [16, -24, 26, -12][i] + (R() - .5) * 16, 795, 955), t: -i * .06, n: 1, a: R() * 6 }); Sound.play('page1', .3, 1.7); if (fresh) { for (const c of s.C) c.see = c.hen ? .25 : .55 + R() * .7; if (T > s.cluck) { s.cluck = T + 6; setTimeout(() => view === 'play' && Sound.play('hen', .4), 250); } setTimeout(() => view === 'play' && Sound.play('chick', .9, 1.04), 700); s.peep = 3.4; } },
      bird(g, c, dt) {
        const hen = c.hen, im = I(hen ? 'hen-r' : 'chick1-r'), w = hen ? 462 : 253, h = hen ? 560 : 320, cut = hen ? 440 : 236, hip = hen ? [[204 + 76, cut], [204, cut]] : [[137, cut], [89, cut]], neck = hen ? [360, 172] : [163, 116], H = (hen ? 235 : 118) * (.8 + (c.y - 780) / 700), k = H / h; if (!ok(im)) return;
        const go = cl(c.v / (hen ? 90 : 60)), leg = i => { const a = c.ph + i * Math.PI, sw = Math.cos(a), up = Math.max(0, Math.sin(a)); return [-.52 * sw * go, up * go * (hen ? 34 : 24)]; }, bob = Math.abs(Math.sin(c.ph)) * go * (hen ? 9 : 8), thrust = Math.sin(c.ph * 2) * go * (hen ? 10 : 5), roll = Math.sin(c.ph) * .035 * go;
        g.save(); g.translate(c.x, c.y); g.scale(k * Math.sign(c.f || 1) * Math.max(.45, Math.abs(c.f)), k); g.translate(-w * .47, -h * .985);
        const part = (n, px, py, a, dx, dy) => { g.save(); g.translate(px + dx, py + dy); g.rotate(a); g.drawImage(im, n * w, 0, w, h, -px, -py, w, h); g.restore(); };
        [0, 1].forEach(i => { const [a, u] = leg(i); part(i, hip[i][0], hip[i][1], a, 0, -u - bob * .5); });
        const lean = c.bow * (hen ? .95 : .88) + .07 * go + roll, cx = (hip[0][0] + hip[1][0]) / 2, cy = cut - (hen ? 60 : 40), by = -bob + Math.sin(T * 2.6 + c.i) * 1.2 + c.bow * (hen ? 16 : 10); g.translate(cx, cy + by); g.rotate(lean); g.translate(-cx, -cy); part(2, 0, 0, 0, 0, 0); part(3, neck[0], neck[1], c.bow * (hen ? .85 : .72) + c.nod * .25 + c.look, thrust + c.bow * (hen ? 16 : 10), c.bow * (hen ? 26 : 14)); g.restore();
      },
      draw(g, dt) {
        const [l, r] = span(); s.peep -= dt; if (s.peep < 0) { const busy = s.bits.length; s.peep = busy ? 2.6 + R() * 1.4 : 5 + R() * 5; Sound.play('chick', busy ? .75 : .35, .96 + R() * .14); }
        for (const c of s.C) shade(g, c.x, c.y - 2, (c.hen ? 235 : 118) * .28, .24);
        for (const b of s.bits) { b.t += dt; b.by = b.by && s.C.includes(b.by) ? b.by : null; if (b.t < 0) continue; const q = cl(b.t / .35), y = b.y - 150 * Math.sin(q * Math.PI) * (1 - q * .4), z = (key === 'pop' ? 15 : 12) * (.45 + .55 * b.n); shade(g, b.x, b.y + 6, z, .16); g.save(); g.translate(b.x + (b.j || 0), y); g.rotate(b.a); crumb(g, z); g.restore(); }
        for (const c of s.C) {
          c.see -= dt; c.t -= dt; const H = c.hen ? 235 : 118, reach = H * (c.hen ? .57 : .37); let b = c.b && s.bits.includes(c.b) ? c.b : null;
          if (!b && c.see <= 0) { let m = 1e9; for (const q of s.bits) if (q.t > .3 && !q.by) { const d = Math.hypot(q.x - c.x, (q.y - c.y) * 1.6); if (d < m) { m = d; b = q; } } if (b) { b.by = c; c.side = c.x < b.x ? 1 : -1; if (b.x - reach < l + 40) c.side = -1; if (b.x + reach > r - 40) c.side = 1; } } c.b = b;
          if (b) { c.tx = b.x - c.side * reach; c.ty = b.y + 4; } else if (c.t < 0) { c.t = 2.5 + R() * 4; if (R() < .55) { const o = s.C[0]; c.tx = cl(o.x + (R() - .5) * (c.hen ? 340 : 420), l + 320, r - 110); c.ty = cl(o.y + (R() - .5) * 110, 805, 940); } else c.pk = 1 + R() * 1.4; }
          for (const o of s.C) if (o !== c) { const X = c.x - o.x, Y = (c.y - o.y) * 2, D = Math.hypot(X, Y) || 1, m = (c.hen || o.hen ? 105 : 72) - D; if (m > 0 && !c.b) { c.x += X / D * m * dt * 2.4; c.y += Y / D * m * dt * 1.2; } } // 서로 겹치지 않게 비켜 선다
          const dx = c.tx - c.x, dy = c.ty - c.y, D = Math.hypot(dx, dy), near = D < 9, top = b ? (c.hen ? 235 : 215) : c.hen ? 62 : 80, want = near || c.bow > .3 ? 0 : Math.min(top, 30 + D * 2.6); c.v += (want - c.v) * Math.min(1, dt * (want > c.v ? 5 : 9)); if (!near) { const m = Math.min(D, c.v * dt); c.x += dx / D * m; c.y += dy / D * m; c.ph += m / (H * (c.hen ? .115 : .13)) * Math.PI / 1.9; } else if (c.v < 12) c.ph += (Math.round(c.ph / Math.PI) * Math.PI - c.ph) * Math.min(1, dt * 8);
          if (near && b) c.d = c.side; else if (Math.abs(dx) > 14 && c.v > 14) c.d = dx > 0 ? 1 : -1; c.f += (c.d - c.f) * Math.min(1, dt * 20);
          // 쪼기: 고개를 콕 숙였다가 들고 잠깐 삼킨다
          const eat = near && b && Math.abs(c.f - c.d) < .2; if (eat || (c.pk > 0 && c.v < 10)) { if (!eat) c.pk -= dt; c.q = (c.q || 0) + dt * (c.hen ? 1.5 : 2) * (eat ? 1 : .7); const e = c.q % 1, to = e < .16 ? e / .16 : e < .34 ? 1 - .22 * Math.sin((e - .16) / .18 * Math.PI * 2) ** 2 : e < .44 ? 1 : e < .62 ? 1 - (e - .44) / .18 : 0; c.bow += (to - c.bow) * Math.min(1, dt * 26); if (eat && c.last < .16 && e >= .16) { b.n -= c.hen ? .5 : .36; b.a += .7; b.j = c.side * 4; Sound.play('page2', .12, 2.1); if (b.n <= 0) { s.bits.splice(s.bits.indexOf(b), 1); c.b = null; c.see = .25 + R() * .35; if (++s.ate === 3) word('c', '삐악삐악, 고맙다고 하는구나.'); if (s.ate === 9) word('h', '어미 닭이 새끼들부터 먹이는구나.'); } } c.last = e; } else { c.bow += (0 - c.bow) * Math.min(1, dt * 12); c.q = 0; c.last = 0; }
          const want2 = c.v < 10 && c.bow < .1 ? [0, .16, -.14, .05][Math.floor(T * .8 + c.i * 1.7) % 4] : 0; c.look += (want2 - c.look) * Math.min(1, dt * 16); // 두리번거림은 뚝뚝 끊어 움직인다
        }
        const L = [[958, () => { shade(g, l + 150, 958, 90); put(g, 'g-' + key, l + 150, 965, 210); }], ...s.C.map(c => [c.y, () => K.food.bird(g, c, dt)])]; L.sort((a, b) => a[0] - b[0]).forEach(q => q[1]());
      }
    }
  };
  const at = () => K[key] || K.food;
  return {
    start(k, on) { key = k; tell = on; said = ''; hold = null; T = 0; let set = 0; for (const n of ['g-' + k, 'g-wheel-b', 'g-wheel-s', 'chick1-r', 'hen-r']) I(n); return (g, dt) => { if (!set) { set = 1; at().init(); } T += dt; at().draw(g, Math.min(dt, .05)); }; },
    press(x, y) { hold = { x, y, x0: x, y0: y }; at().down?.(x, y); at().move?.(x, y); }, move(x, y) { if (hold) { hold.x = x; hold.y = y; at().move?.(x, y); } }, up() { const h = hold; hold = null; if (h) at().up?.(h.x, h.y, h.x - h.x0, h.y - h.y0); },
    get s() { return s; }
  };
})();
