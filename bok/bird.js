// 표지의 새를 그대로 날게 하는 부분: 몸은 그림, 날개와 다리는 깃 하나하나를 그때그때 그립니다. 단위는 새 그림 픽셀(780x495).
window.Bird = (function () {
  'use strict';
  const S = [552, 214], FAR = [574, 196], FOOT = [510, 455], BEAK = [748, 98], C = [470, 270], SPAN = 500;
  const mix = (a, b, k) => a + (b - a) * k, rad = d => d * Math.PI / 180;
  function wing(g, far, o) {                                                   // o: flap, hand(도), open(0~1), lag
    const s0 = far ? FAR : S, sg = far ? -1 : 1, L = SPAN * (far ? .92 : 1) * mix(.62, 1, o.open), th = rad(o.flap), hh = rad(o.flap + o.hand);
    const P = (s, c, lift) => {                                                // 날개면 위 자리 -> 화면
      const w = .4 * L, a = Math.min(s, w), b = Math.max(0, s - w), y = a * Math.sin(th) + b * Math.sin(hh) + lift, z = sg * (a * Math.cos(th) + b * Math.cos(hh));
      return [s0[0] + c * .97 + s * (o.sweep || 0) - z * .30 - y * .10, s0[1] - y * .97 + z * .20 - c * .12];
    };
    const e1 = P(.7 * L, 0, 0), e2 = P(.7 * L, -50, 0), e0 = P(.3 * L, 0, 0);
    const top = ((e1[0] - e0[0]) * (e2[1] - e1[1]) - (e1[1] - e0[1]) * (e2[0] - e1[0])) * sg > 0;   // 윗면이 보이는지
    const feather = (s, c, ang, len, wid, kind, i) => {
      const d = [Math.sin(ang), -Math.cos(ang)], n = [Math.cos(ang), Math.sin(ang)], pt = (t, v) => { const x = s + d[0] * len * t + n[0] * v * wid, y = c + d[1] * len * t + n[1] * v * wid; return P(x, y, o.lag * 46 * t * t * (len / SPAN)); };
      const edge = v => [[.12, .55], [.35, .95], [.62, 1], [.84, .8], [.95, .42]].map(([t, w]) => pt(t, v * w)), a = edge(.5), b = edge(-.5).reverse(), p0 = pt(0, 0), tip = pt(1, 0);
      const path = q => { g.moveTo(...p0); for (let j = 0; j < q.length; j++) { const u = q[j], w = q[j + 1] || (q === a ? tip : p0); g.quadraticCurveTo(...u, (u[0] + w[0]) / 2, (u[1] + w[1]) / 2); } };
      g.beginPath(); path([...a, tip, ...b]); g.closePath();
      const gr = g.createLinearGradient(...p0, ...tip), sh = i % 2 ? 1 : .94, col = (r, q, w) => `rgb(${r * sh | 0},${q * sh | 0},${w * sh | 0})`;
      if (kind === 'cover') { gr.addColorStop(0, top ? col(122, 141, 166) : col(226, 212, 188)); gr.addColorStop(1, top ? col(92, 110, 136) : col(196, 186, 172)); }
      else if (top) { gr.addColorStop(0, col(84, 98, 120)); gr.addColorStop(.5, col(66, 76, 94)); gr.addColorStop(1, col(44, 50, 62)); }
      else { gr.addColorStop(0, col(186, 182, 176)); gr.addColorStop(.55, col(142, 146, 154)); gr.addColorStop(1, col(98, 104, 116)); }
      g.fillStyle = gr; g.fill();
      if (kind !== 'cover') {                                                  // 바깥 깃가지의 푸른 띠와 깃결
        g.beginPath(); g.moveTo(...p0); for (const [t, w] of [[.2, .42], [.5, .48], [.8, .4]]) g.lineTo(...pt(t, w)); g.lineTo(...tip); g.lineTo(...pt(.5, .16)); g.closePath(); g.fillStyle = top ? 'rgba(134,156,186,.75)' : 'rgba(214,212,208,.5)'; g.fill();
        g.beginPath(); for (let t = .16; t < .95; t += .07) { g.moveTo(...pt(t, .02)); g.lineTo(...pt(t + .07, .4)); g.moveTo(...pt(t, -.02)); g.lineTo(...pt(t + .07, -.4)); } g.strokeStyle = top ? 'rgba(20,26,38,.22)' : 'rgba(60,62,70,.16)'; g.lineWidth = 1.1; g.stroke();
      }
      g.beginPath(); g.moveTo(...p0); g.lineTo(...tip); g.strokeStyle = top ? 'rgba(22,26,34,.8)' : 'rgba(96,90,84,.6)'; g.lineWidth = 1.7; g.stroke();
      g.beginPath(); path([...a, tip, ...b]); g.strokeStyle = kind === 'cover' ? 'rgba(70,62,56,.22)' : 'rgba(38,36,38,.5)'; g.lineWidth = 2.4; g.stroke();
      g.beginPath(); path(a); g.strokeStyle = top ? 'rgba(231,206,160,.95)' : 'rgba(246,232,206,.9)'; g.lineWidth = 1.7; g.stroke();
    };
    const op = mix(.42, 1, o.open), F = [];
    for (let i = 0; i < 9; i++) { const k = i / 8; F.push([mix(.40, .56, k) * L, mix(20, 12, k), rad(mix(36, 84, k) * op), mix(.40, .49, Math.sin(k * 2.2)) * L, 35, 'long', i]); }   // 첫째날개깃
    const G = []; for (let i = 0; i < 8; i++) { const k = i / 7; G.push([mix(.03, .37, k) * L, mix(4, 18, k), rad(mix(2, 31, k) * op), mix(.33, .39, k) * L, 44, 'long', i]); }       // 둘째날개깃
    const K = []; for (let i = 0; i < 13; i++) { const k = i / 12; K.push([mix(.0, .57, k) * L, mix(12, 20, Math.sin(k * 2.6)), rad(mix(4, 66, k) * op), mix(.17, .15, k) * L, 33, 'cover', i]); }   // 덮깃
    const M = []; for (let i = 0; i < 12; i++) { const k = i / 11; M.push([mix(-.02, .52, k) * L, mix(24, 27, Math.sin(k * 2.6)), rad(mix(8, 60, k) * op), .085 * L, 31, 'cover', i]); }
    const all = [...G, ...F]; if (top) all.reverse();
    all.forEach(f => feather(...f)); (top ? K.reverse() : K).forEach(f => feather(...f)); (top ? M.reverse() : M).forEach(f => feather(...f));
    g.beginPath(); g.moveTo(...P(-.02 * L, 22, 0)); g.quadraticCurveTo(...P(.3 * L, 44, 0), ...P(.42 * L, 34, 0)); g.quadraticCurveTo(...P(.52 * L, 28, 0), ...P(.6 * L, 14, 0)); g.strokeStyle = top ? '#8093ad' : '#e9dcc4'; g.lineWidth = 11; g.lineCap = 'round'; g.stroke(); g.strokeStyle = 'rgba(231,206,160,.7)'; g.lineWidth = 1.6; g.stroke();
  }
  function legs(g, tuck) {                                                     // tuck 0: 서 있음, 1: 배에 붙임
    for (const [hip, ank] of [[[412, 392], [457, 442]], [[502, 402], [560, 441]]]) {
      const a = [mix(ank[0], hip[0] - 52, tuck), mix(ank[1], hip[1] + 20, tuck)], q = (x, y) => [a[0] + mix(x, -x * .7 - 8, tuck), a[1] + mix(y, y * .35, tuck)];
      g.lineCap = g.lineJoin = 'round';
      for (const [w, c] of [[11, '#2e2a29'], [7, '#6e6560'], [2.4, '#a39a92']]) {
        g.strokeStyle = c; g.beginPath(); g.moveTo(...hip); g.lineTo(...a); g.lineWidth = w; g.stroke();
        g.beginPath(); for (const [x1, y1, x2, y2] of [[14, 4, 23, 24], [6, 8, 10, 30], [-3, 8, -7, 27], [-12, 4, -20, 16]]) { g.moveTo(...a); g.quadraticCurveTo(...q(x1, y1), ...q(x2, y2)); } g.lineWidth = w * .78; g.stroke();
      }
    }
  }
  // 머리와 꼬리를 떼어 따로 돌림. 이음새는 서로 겹치며 옅어지게
  const NECK = [590, 183], TAIL = [250, 338];
  function part(img, p, n, from, to) {                                          // p를 지나 n 방향으로 from에서 옅어지기 시작해 to에서 사라짐
    const c = document.createElement('canvas'); c.width = 780; c.height = 495; const g = c.getContext('2d'); g.drawImage(img, 0, 0); g.globalCompositeOperation = 'destination-in';
    const l = g.createLinearGradient(p[0] + n[0] * from, p[1] + n[1] * from, p[0] + n[0] * to, p[1] + n[1] * to); l.addColorStop(0, '#000'); l.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = l; g.fillRect(0, 0, 780, 495); return c;
  }
  const up = [.31, -.95], back = [-.9, .42], neg = v => [-v[0], -v[1]];
  function split(img) { return { head: part(img, NECK, neg(up), 8, 36), tail: part(img, TAIL, neg(back), 0, 30), body: part(part(img, NECK, up, 6, 24), TAIL, back, 12, 32) }; }
  const cut = new Map(), parts = img => { if (!cut.has(img)) cut.set(img, split(img)); return cut.get(img); };
  const neck = h => h > 0 ? [508, 168] : NECK;                                  // 숙일 때는 목덜미, 들 때는 목 가운데가 축
  const turn = (g, p, a, f) => { g.save(); g.translate(...p); g.rotate(rad(a)); g.translate(-p[0], -p[1]); f(); g.restore(); };
  // b: x,y(발 자리), k(배율), tilt(도), face(-1~1), open, flap, hand, lag, tuck, squash, blink
  function draw(g, im, b) {
    const pv = [mix(FOOT[0], C[0], b.tuck), mix(FOOT[1], C[1], b.tuck)], face = Math.abs(b.face) < .16 ? .16 * (b.face < 0 ? -1 : 1) : b.face;
    g.save(); g.translate(b.x + (pv[0] - FOOT[0]) * b.k * face, b.y + (pv[1] - FOOT[1]) * b.k); g.scale(b.k * face * (1 + b.squash * .4), b.k * (1 - b.squash)); g.rotate(rad(b.tilt)); g.translate(-pv[0], -pv[1]);
    g.imageSmoothingQuality = 'high';
    const o = { flap: b.flap, hand: b.hand, open: b.open, lag: b.lag, sweep: b.sweep };
    if (b.open > .06) { g.globalAlpha = Math.min(1, b.open * 4); wing(g, true, o); g.globalAlpha = 1; }
    legs(g, b.tuck);
    const f = Math.min(1, b.open * 5), hd = b.head || 0, tl = b.tail || 0;
    const each = k => { if (f < 1) g.drawImage(parts(im.sit)[k], 0, 0); if (f > 0) { g.globalAlpha = f; g.drawImage(parts(im.fly)[k], 0, 0); g.globalAlpha = 1; } };
    turn(g, TAIL, tl, () => each('tail'));
    each('body');
    turn(g, neck(hd), hd, () => {
      g.drawImage(parts(im.sit).head, 0, 0);
      if (b.blink) { g.fillStyle = '#17171a'; g.beginPath(); g.arc(657, 90, 14, 0, 7); g.fill(); g.strokeStyle = '#8d8272'; g.lineWidth = 2; g.beginPath(); g.arc(657, 86, 12, .5, 2.6); g.stroke(); }
    });
    if (b.open > .06) { g.globalAlpha = Math.min(1, b.open * 4); wing(g, false, o); g.globalAlpha = 1; }
    g.restore();
  }
  return { draw, FOOT, BEAK, neck };
})();
