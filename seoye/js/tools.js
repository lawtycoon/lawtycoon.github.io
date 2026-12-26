// The scholar's things, drawn from plain to precious (tier 0..3).
const Tools = (() => {
  const TAU = Math.PI * 2, { rnd, cv, wood } = Scene;
  const SETS = ['서당 학동', '글방 선비', '이름난 장인', '임금님 어전'];
  const INFO = {
    stone: { name: '벼루', items: [['막돌 벼루', '꾸밈없는 회색 돌'], ['남포 오석 벼루', '까맣고 결이 고운 돌'], ['단양 자석 벼루', '붉은 돌에 대나무를 새김'], ['구름 달 금장 벼루', '구름과 달을 새기고 금을 채움']] },
    stick: { name: '먹', items: [['민먹', '글자 없는 막먹'], ['송연먹', '소나무 그을음으로 만든 먹'], ['유연먹', '기름 그을음, 윤이 도는 먹'], ['금니 용향먹', '금칠에 은은한 향']] },
    brush: { name: '붓', items: [['대나무 막붓', '털이 거칠고 갈라짐이 많음'], ['양털 붓', '부드럽고 물을 많이 머금음'], ['족제비털 붓', '탄력 있고 끝이 모임'], ['자개 겸호 붓', '강약이 고르게 살아남']] },
    weight: { name: '문진', items: [['냇가 조약돌', '손에 맞는 둥근 돌'], ['참나무 문진', '반듯한 나무토막'], ['놋쇠 문진', '묵직한 놋쇠 막대'], ['백자 청화 문진', '푸른 무늬 백자']] }
  };
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  const speck = (g, x, y, w, h, n, a, s) => { const r = rnd(s); for (let i = 0; i < n; i++) { g.fillStyle = r() < .5 ? `rgba(0,0,0,${a * r()})` : `rgba(255,255,255,${a * .7 * r()})`; g.fillRect(x + r() * w, y + r() * h, 1 + r() * 1.4, 1 + r() * 1.4); } };
  // carved line: dark cut with a lit lower lip
  const carve = (g, path, lw, gold) => { g.lineCap = g.lineJoin = 'round'; g.save(); g.translate(0, lw * .55); g.strokeStyle = 'rgba(255,235,215,.28)'; g.lineWidth = lw; path(); g.stroke(); g.restore(); g.strokeStyle = gold ? '#d8b25c' : 'rgba(0,0,0,.55)'; g.lineWidth = lw; path(); g.stroke(); };
  const cloud = (g, x, y, s) => () => { g.beginPath(); g.moveTo(x - s * 1.6, y + s * .5); g.quadraticCurveTo(x - s * 1.9, y - s * .3, x - s, y - s * .2); g.quadraticCurveTo(x - s * .7, y - s * 1.1, x, y - s * .7); g.quadraticCurveTo(x + s * .8, y - s * 1.1, x + s, y - s * .1); g.quadraticCurveTo(x + s * 1.9, y - s * .2, x + s * 1.6, y + s * .5); g.quadraticCurveTo(x, y + s * .8, x - s * 1.6, y + s * .5); g.moveTo(x - s * .35, y); g.arc(x - s * .05, y + s * .02, s * .3, Math.PI, Math.PI * 2.5); };
  // inner ink bed of the stone, as fractions of its box
  const BED = { x: .13, y: .1, w: .74, h: .8 };
  function stone(g, x, y, w, h, t) {
    const base = ['#74777a', '#33363a', '#6d4242', '#40303c'][t], lite = ['#94979a', '#565b61', '#8f5d59', '#66505f'][t], R = [w * .035, w * .1, w * .14, w * .2][t], a = w / 200;
    g.save(); g.shadowColor = 'rgba(15,6,0,.6)'; g.shadowBlur = 26 * a; g.shadowOffsetY = 14 * a; rr(g, x, y, w, h, R); g.fillStyle = base; g.fill(); g.restore(); g.save(); rr(g, x, y, w, h, R); g.clip();
    let q = g.createLinearGradient(x, y, x + w, y + h); q.addColorStop(0, lite); q.addColorStop(.45, base); q.addColorStop(1, 'rgba(0,0,0,.55)'); g.fillStyle = q; g.fillRect(x, y, w, h); speck(g, x, y, w, h, 1300, t ? .16 : .3, 4 + t);
    if (t === 0) { const r = rnd(5); for (let i = 0; i < 9; i++) { g.strokeStyle = `rgba(255,255,255,${.04 + r() * .07})`; g.lineWidth = 1; g.beginPath(); const Y = y + r() * h; g.moveTo(x, Y); g.quadraticCurveTo(x + w / 2, Y + r() * 20 - 10, x + w, Y + r() * 30 - 15); g.stroke(); } }
    g.restore(); g.strokeStyle = 'rgba(255,245,230,.28)'; g.lineWidth = 1.6 * a; rr(g, x + 1.5 * a, y + 1.5 * a, w - 3 * a, h - 3 * a, R); g.stroke();
    if (t === 2) for (const s of [0, 1]) { const X = s ? x + w * .937 : x + w * .063; for (let i = 0; i < 6; i++) carve(g, () => { g.beginPath(); g.moveTo(X, y + h * (.13 + i * .125)); g.lineTo(X, y + h * (.13 + i * .125 + .11)); }, 3.2 * a); for (let i = 0; i < 9; i++) { const Y = y + h * (.16 + i * .08), d = i % 2 ? 1 : -1; carve(g, () => { g.beginPath(); g.moveTo(X, Y); g.quadraticCurveTo(X + d * 5 * a, Y + 3 * a, X + d * 8 * a, Y + 15 * a); }, 1.7 * a); } }
    if (t === 3) { for (const [X, Y, S] of [[.16, .05, 7], [.5, .05, 7], [.84, .05, 7], [.065, .3, 5.5], [.935, .3, 5.5], [.065, .52, 5.5], [.935, .52, 5.5], [.065, .74, 5.5], [.935, .74, 5.5], [.2, .95, 7], [.5, .95, 7], [.8, .95, 7]]) carve(g, cloud(g, x + X * w, y + Y * h, S * a), 1.5 * a, true); }
    if (t === 1) carve(g, () => rr(g, x + w * .06, y + h * .045, w * .88, h * .91, R * .7), 1.3 * a);
    // sunken bed: shallow slope below, deep well on top
    const b = [x + w * BED.x, y + h * BED.y, w * BED.w, h * BED.h], br = [w * .03, w * .12, w * .16, w * .2][t]; g.save(); rr(g, ...b, br); g.clip(); q = g.createLinearGradient(0, b[1], 0, b[1] + b[3]); q.addColorStop(0, 'rgba(0,0,0,.82)'); q.addColorStop(.2, 'rgba(0,0,0,.66)'); q.addColorStop(.36, 'rgba(0,0,0,.24)'); q.addColorStop(1, 'rgba(0,0,0,.10)'); g.fillStyle = base; g.fillRect(...b); g.fillStyle = q; g.fillRect(...b); speck(g, ...b, 700, .12, 9);
    g.shadowColor = 'rgba(0,0,0,.85)'; g.shadowBlur = 12 * a; g.shadowOffsetY = 5 * a; g.shadowOffsetX = 3 * a; g.strokeStyle = '#000'; g.lineWidth = 8 * a; rr(g, b[0] - 4 * a, b[1] - 4 * a, b[2] + 8 * a, b[3] + 8 * a, br + 4 * a); g.stroke(); g.restore(); g.strokeStyle = t === 3 ? 'rgba(216,178,92,.9)' : 'rgba(255,240,225,.22)'; g.lineWidth = (t === 3 ? 1.8 : 1.3) * a; rr(g, ...b, br); g.stroke();
    return { b, br };
  }
  // ink stick standing on (0,0): seen a little from above, leaning by (lx,ly)
  function stick(g, t, s, lx, ly, wet) {
    const w = s * .27, d = s * .13, H = s * 1.0, tx = lx, ty = -H + ly, col = ['#2b2b2c', '#1c1e21', '#17171b', '#141216'][t]; g.save(); g.lineJoin = 'round';
    let q = g.createLinearGradient(-w, 0, w, 0); q.addColorStop(0, '#4b4d51'); q.addColorStop(.18, col); q.addColorStop(.75, col); q.addColorStop(1, '#050505'); g.fillStyle = q; g.beginPath(); g.moveTo(-w, -d); g.lineTo(-w * .92, d * .6); g.quadraticCurveTo(0, d * 1.25, w * .92, d * .6); g.lineTo(w, -d); g.lineTo(w + tx, ty); g.lineTo(-w + tx, ty); g.closePath(); g.fill();
    g.save(); g.clip(); q = g.createLinearGradient(0, ty, 0, d); q.addColorStop(.7, 'rgba(0,0,0,0)'); q.addColorStop(1, 'rgba(0,0,0,.85)'); g.fillStyle = q; g.fillRect(-w * 2 + Math.min(0, tx), ty, w * 4 + Math.abs(tx), H * 1.3); if (wet) { g.fillStyle = 'rgba(200,215,225,.22)'; g.fillRect(-w * .8, -s * .12, w * .22, s * .16); } g.restore();
    const gold = t === 3 ? '#e2bd63' : t === 2 ? '#c2a162' : '#8d8f93'; g.save(); g.transform(1, 0, -tx / H * -1 * -1, 1, 0, 0);
    if (t) { g.strokeStyle = gold; g.lineWidth = s * .012; g.beginPath(); g.roundRect(-w * .72, -H * .9, w * 1.44, H * .62, w * .16); g.stroke(); }
    if (t === 1) { g.lineWidth = s * .014; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(0, -H * (.75 - i * .15), w * .34, Math.PI * 1.1, Math.PI * 1.9); g.moveTo(0, -H * (.75 - i * .15) - w * .3); g.lineTo(0, -H * (.75 - i * .15) + w * .2); g.stroke(); } }
    if (t >= 2) { g.lineWidth = s * .013; cloud(g, 0, -H * .74, w * .3)(); g.stroke(); cloud(g, 0, -H * .42, w * .3)(); g.stroke(); if (t === 3) { g.fillStyle = gold; g.beginPath(); g.arc(0, -H * .58, w * .24, 0, TAU); g.fill(); } } g.restore();
    q = g.createLinearGradient(-w + tx, ty, w + tx, ty); q.addColorStop(0, '#6a6d72'); q.addColorStop(1, '#2d2e31'); g.fillStyle = t === 3 ? '#c9a24c' : q; g.beginPath(); g.moveTo(-w + tx, ty); g.lineTo(-w * .86 + tx, ty - d * 1.1); g.lineTo(w * .86 + tx, ty - d * 1.1); g.lineTo(w + tx, ty); g.quadraticCurveTo(tx, ty + d * .7, -w + tx, ty); g.fill(); g.restore();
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
  function thumb(canvas, kind, t) { const s = 72, d = 2; canvas.width = canvas.height = s * d; const g = canvas.getContext('2d'); g.scale(d, d); if (kind === 'stone') stone(g, 16, 7, 40, 56, t); if (kind === 'stick') { g.translate(36, 61); stick(g, t, 48, 5, 0); } if (kind === 'brush') { g.translate(16, 64); g.rotate(.62); brush(g, t, 72); } if (kind === 'weight') weight(g, 8, 29, 56, 14, t); }
  return { SETS, INFO, BED, stone, stick, brush, weight, thumb, rr };
})();
