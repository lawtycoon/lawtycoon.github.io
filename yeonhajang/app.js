// 신년휘호: 버튼을 누르면 붓이 네 글자를 쓰고, 같은 장면을 움직이는 GIF로 묶습니다. 입력한 이름은 기기 밖으로 나가지 않습니다.
(function () {
'use strict';
const $ = id => document.getElementById(id);
const FPS = 12.5, LENGTH = 6.8, HOLD = 4, FRONT = 1, FADE = 5, W = 390, H = 390 * 16 / 9;
const CELL = 100, INK = [62, 450], PX = 330;                                      // 글자 칸(그림 단위), 먹이 놓일 위아래 끝, 글자 원본 크기
const WRITE = .35, WROTE = 4.1, READ = WROTE + .1, HAIL = WROTE + .55, SIGN = WROTE + 1.15, SEAL = SIGN + .95;

/* ---------- 해 이름: 11월부터는 다음 해 ---------- */
const now = new Date(), year = now.getFullYear() + (now.getMonth() >= 10 ? 1 : 0), yearIn = [(year + 6) % 10, (year + 8) % 12];
const ganji = '갑을병정무기경신임계'[yearIn[0]] + '자축인묘진사오미신유술해'[yearIn[1]] + '년';

const clamp = v => Math.max(0, Math.min(1, v)), mix = (a, b, k) => a + (b - a) * k;
const span = (t, a, b) => clamp((t - a) / (b - a)), soft = k => k * k * (3 - 2 * k);
const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function dice(seed) { return () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ---------- 종이: 매화와 산이 그려진 한지. 움직이지 않아야 GIF가 가볍습니다 ---------- */
const paper = new Image();

/* ---------- 붓글씨 ---------- */
const place = ([x, y]) => [x / 1024 * PX, (900 - y) / 1024 * PX];
const grain = (function () {                                                    // 붓 자국 결: 길게 늘어난 잡음
  const n = 256, r = dice(21), a = new Float32Array(n * n).map(() => r()), at = (x, y) => a[(y & 255) * n + (x & 255)];
  return (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j; return mix(mix(at(i, j), at(i + 1, j), u), mix(at(i, j + 1), at(i + 1, j + 1), u), v); };
})();
const inks = new Map();
function inkStroke(ch, n) {                                                     // 획 하나를 먹 번짐과 갈필을 넣어 미리 그림
  const key = ch + n; if (inks.has(key)) return inks.get(key);
  const [shapes, mids] = GLYPHS[ch], c = sheet(PX, PX), x = c.getContext('2d', { willReadFrequently: true });
  x.setTransform(PX / 1024, 0, 0, -PX / 1024, 0, 900 / 1024 * PX);
  x.fill(new Path2D(shapes[n])); x.lineWidth = 9; x.lineJoin = 'round'; x.stroke(new Path2D(shapes[n]));
  const src = x.getImageData(0, 0, PX, PX), out = x.createImageData(PX, PX), m = mids[n].map(place), seed = ch.charCodeAt(0) % 97 * 13 + n * 31;
  const lens = [0]; for (let i = 1; i < m.length; i++) lens.push(lens[i - 1] + Math.hypot(m[i][0] - m[i - 1][0], m[i][1] - m[i - 1][1]));
  const len = lens[lens.length - 1], dry = len > PX * .3 ? .34 : .08;
  for (let py = 0; py < PX; py++) for (let px = 0; px < PX; px++) {
    const ox = Math.round(px + (grain(px * .16 + seed, py * .16) - .5) * 2.4), oy = Math.round(py + (grain(px * .16, py * .16 + seed + 40) - .5) * 2.4);
    const a = ox < 0 || oy < 0 || ox >= PX || oy >= PX ? 0 : src.data[(oy * PX + ox) * 4 + 3];
    if (!a) continue;
    let best = 1e9, along = 0, side = 0;                                         // 획 중심선에서의 위치
    for (let i = 1; i < m.length; i++) {
      const [x0, y0] = m[i - 1], dx = m[i][0] - x0, dy = m[i][1] - y0, l = Math.hypot(dx, dy) || 1, k = clamp(((px - x0) * dx + (py - y0) * dy) / l / l);
      const d = Math.hypot(px - x0 - dx * k, py - y0 - dy * k);
      if (d < best) { best = d; along = lens[i - 1] + l * k; side = ((px - x0) * dy - (py - y0) * dx) / l; }
    }
    const u = along / (len || 1), hair = grain(along * .035 + seed, side * .75 + 90), v = dry * clamp((u - .45) / .4) * clamp((hair - .5) * 5);
    const tone = grain(px * .03 + seed, py * .03) * 16, i = (py * PX + px) * 4;
    out.data[i] = 20 + tone; out.data[i + 1] = 18 + tone; out.data[i + 2] = 20 + tone; out.data[i + 3] = a * (.97 - v);
  }
  x.setTransform(1, 0, 0, 1, 0, 0); x.putImageData(out, 0, 0);
  const res = { c, m, lens, len }; inks.set(key, res); return res;
}
const plans = new Map();
function plan(word) {                                                           // 획마다 시작·끝 시각
  if (plans.has(word)) return plans.get(word);
  const list = []; let t = 0;
  [...word].forEach((ch, i) => { GLYPHS[ch][0].forEach((_, n) => { const s = inkStroke(ch, n), d = .35 + (s.len / PX) ** .8; list.push({ s, i, a: t, b: t + d }); t += d + .22; }); t += .75; });
  const k = (WROTE - WRITE) / (t - .97); for (const q of list) { q.a = WRITE + q.a * k; q.b = WRITE + q.b * k; }
  // 글자마다 먹이 실제로 앉은 자리를 재어 가운데 줄에 세우고, 글자 사이를 고르게 벌림
  const box = [...word].map((_, i) => {
    let l = PX, r = 0, u = PX, d = 0, sum = 0, n = 0;
    for (const { s } of list.filter(q => q.i === i)) { const a = s.c.getContext('2d').getImageData(0, 0, PX, PX).data; for (let y = 0; y < PX; y += 2) for (let x = 0; x < PX; x += 2) if (a[(y * PX + x) * 4 + 3] > 90) { l = Math.min(l, x); r = Math.max(r, x); u = Math.min(u, y); d = Math.max(d, y); sum += x; n++; } }
    return { mid: ((l + r) / 2 * .5 + sum / n * .5) * CELL / PX, u: u * CELL / PX, h: (d - u) * CELL / PX };
  });
  const gap = (INK[1] - INK[0] - box.reduce((a, b) => a + b.h, 0)) / 3; let y = INK[0];
  for (const b of box) { b.x = W / 2 - b.mid; b.y = y - b.u; y += b.h + gap; }
  for (const q of list) { q.x = box[q.i].x; q.y = box[q.i].y; }
  plans.set(word, list); return list;
}
function point(s, d) { let i = 1; while (i < s.lens.length - 1 && s.lens[i] < d) i++; const k = clamp((d - s.lens[i - 1]) / (s.lens[i] - s.lens[i - 1] || 1)); return [mix(s.m[i - 1][0], s.m[i][0], k), mix(s.m[i - 1][1], s.m[i][1], k)]; }
const part = sheet(PX, PX), pctx = part.getContext('2d');
const S = CELL / PX, onPage = (q, p) => [q.x + p[0] * S, q.y + p[1] * S];
function drawStroke(ctx, q, t) {
  const { s } = q, k = span(t, q.a, q.b), { x, y } = q;
  if (k <= 0) return;
  if (k >= 1) { ctx.drawImage(s.c, x, y, CELL, CELL); return; }
  const d = s.len * soft(k);
  pctx.globalCompositeOperation = 'source-over'; pctx.clearRect(0, 0, PX, PX);
  pctx.lineWidth = PX * .17; pctx.lineCap = pctx.lineJoin = 'round'; pctx.beginPath(); pctx.moveTo(...s.m[0]);
  for (let i = 1; i < s.m.length && s.lens[i] < d; i++) pctx.lineTo(...s.m[i]);
  pctx.lineTo(...point(s, d)); pctx.stroke();
  pctx.globalCompositeOperation = 'source-in'; pctx.drawImage(s.c, 0, 0);
  ctx.drawImage(part, x, y, CELL, CELL);
}
function brushAt(list, t) {                                                     // 붓끝 자리와 종이에서 떨어진 높이
  const first = list[0], last = list[list.length - 1], p0 = onPage(first, first.s.m[0]), pe = onPage(last, last.s.m[last.s.m.length - 1]);
  if (t < first.a) { const k = soft(span(t, 0, first.a)); return [mix(W + 60, p0[0], k), mix(p0[1] - 60, p0[1], k), 26 * (1 - k)]; }
  if (t >= last.b) { const k = soft(span(t, last.b, last.b + .6)); return k >= 1 ? null : [mix(pe[0], W + 90, k), mix(pe[1], pe[1] - 40, k), 26 * Math.min(1, k * 4)]; }
  for (let i = 0; i < list.length; i++) {
    const q = list[i], n = list[i + 1];
    if (t <= q.b) return [...onPage(q, point(q.s, q.s.len * soft(span(t, q.a, q.b)))), 0];
    if (t < n.a) { const k = soft(span(t, q.b, n.a)), a = onPage(q, q.s.m[q.s.m.length - 1]), b = onPage(n, n.s.m[0]); return [mix(a[0], b[0], k), mix(a[1], b[1], k), 7 * Math.sin(Math.PI * k)]; }
  }
}
function drawBrush(ctx, [x, y, up]) {
  const shape = () => {                                                          // 붓끝이 (0,0), 자루는 위로
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(-3, -9, -10, -20, -8, -40); ctx.lineTo(8, -40); ctx.bezierCurveTo(10, -20, 4, -9, 0, 0);
  };
  ctx.save(); ctx.translate(x + 7 + up * .9, y + 5 + up * .5); ctx.rotate(1.02); ctx.globalAlpha = .13; ctx.fillStyle = '#3a2410'; ctx.filter = 'none';
  shape(); ctx.fill(); ctx.fillRect(-6, -250, 12, 212); ctx.restore();
  ctx.save(); ctx.translate(x, y - up); ctx.rotate(.62);
  const hair = ctx.createLinearGradient(0, -40, 0, 0); hair.addColorStop(0, '#6b4a30'); hair.addColorStop(.35, '#2c211c'); hair.addColorStop(1, '#141214');
  shape(); ctx.fillStyle = hair; ctx.fill();
  ctx.strokeStyle = 'rgba(255,235,205,.16)'; ctx.lineWidth = .6; ctx.beginPath(); for (const o of [-4, -1, 2, 5]) { ctx.moveTo(o, -39); ctx.quadraticCurveTo(o * 1.1, -20, o * .2, -6); } ctx.stroke();
  const rod = (y0, h, w, cols) => { const g = ctx.createLinearGradient(-w, 0, w, 0); cols.forEach((c, i) => g.addColorStop(i / (cols.length - 1), c)); ctx.fillStyle = g; ctx.fillRect(-w, y0, w * 2, h); };
  rod(-50, 11, 8.6, ['#5a3a16', '#d9b264', '#f6e2a8', '#a97a30', '#4c2f10']);
  rod(-250, 200, 6.2, ['#5b2c18', '#a3603a', '#d59a68', '#8d4a2a', '#4a2212']);
  for (const j of [-112, -176]) rod(j, 1.6, 6.8, ['#3d1d0f', '#a86c44', '#3d1d0f']);
  rod(-262, 13, 7, ['#5a3a16', '#d9b264', '#f6e2a8', '#a97a30', '#4c2f10']);
  ctx.strokeStyle = '#b0301f'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(0, -270, 4, 9, 0, 0, 7); ctx.stroke();
  ctx.restore();
}

/* ---------- 해돋이: 어스름한 새벽에서 지평선이 물들고, 산 너머로 해가 솟으며 온 화면이 밝아짐 ---------- */
const RIDGE = [596.9, 595.1, 592.2, 589.7, 588.6, 589.3, 591.1, 592.9, 595.8, 594.8, 588.6, 583.6, 580.7, 581.4, 577.1, 570.9, 570.2, 574.2, 580.3, 582.8, 586.4, 587.2, 589.3, 590.1, 592.9, 596.9, 602.3, 605.9, 603.1, 600.5, 601.6, 604.9, 606.7, 609.9, 612.8, 612.8, 610.3, 608.8, 608.8];   // 배경 그림의 산 능선 높이(가로 10칸마다)
const SUN = { x: 262, y: [664, 164], r: [62, 70], rise: [.5, 5.1] }, SY = 60, SH = 590, SK = 1080 / W;   // SY~SY+SH: 해가 다니는 높이
function disc(top, low) {                                                       // 물감이 스민 듯한 해. top: 위쪽 색, low: 아래쪽 색
  const n = 300, c = sheet(n, n), x = c.getContext('2d', { willReadFrequently: true }), d = x.createImageData(n, n);
  for (let py = 0; py < n; py++) for (let px = 0; px < n; px++) {
    const u = px - 150, v = py - 150, a = Math.atan2(v, u), wob = (grain(Math.cos(a) * 2.2 + 40, Math.sin(a) * 2.2 + 40) - .5) * 5 + (grain(px * .045, py * .045 + 30) - .5) * 3, e = (Math.hypot(u, v) + wob) / 128;
    if (e > 1.03) continue;
    const edge = soft(clamp((1.03 - e) / .075)), rim = clamp((e - .86) / .13) * .12, pool = (grain(px * .022 + 9, py * .022) - .5) * .26 + (grain(px * .16, py * .16 + 77) - .5) * .09, lo = clamp(v / 256 + .5), i = (py * n + px) * 4;
    d.data[i] = mix(top[0], low[0], lo); d.data[i + 1] = mix(top[1], low[1], lo); d.data[i + 2] = mix(top[2], low[2], lo); d.data[i + 3] = 255 * edge * clamp(.93 + rim + pool * .6);
  }
  x.putImageData(d, 0, 0); return c;
}
const redSun = disc([232, 84, 44], [250, 150, 72]);
const veil = (function () {                                                    // 해를 가리는 산. 그림의 능선을 그대로 따라감
  const c = sheet(1080, SH * SK), x = c.getContext('2d'); x.scale(SK, SK); x.translate(0, -SY); x.fillStyle = x.shadowColor = '#000'; x.shadowBlur = 4;
  x.beginPath(); x.moveTo(-20, 700); x.lineTo(-20, RIDGE[0]); RIDGE.forEach((y, i) => x.lineTo(i * 10, y + 1)); x.lineTo(W + 20, RIDGE[38]); x.lineTo(W + 20, 700); x.fill(); return c;
})();
const dawn = sheet(1080, SH * SK), dctx = dawn.getContext('2d');
const wash = (ctx, g, a, how = 'multiply') => { ctx.save(); ctx.globalCompositeOperation = how; ctx.globalAlpha = a; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore(); };
const stops = (g, list) => { for (const [p, c] of list) g.addColorStop(p, c); return g; };
function drawSun(ctx, t) {
  const p = span(t, ...SUN.rise), k = .5 * p + .5 * soft(p), x = SUN.x, y = mix(...SUN.y, k), r = mix(...SUN.r, k), night = 1 - soft(span(t, .3, 4.3)), gold = soft(span(t, 2, 4.9)), glow = soft(span(t, 0, 2.2));
  if (night > 0) wash(ctx, stops(ctx.createLinearGradient(0, 0, 0, H), [[0, '#93a0c6'], [.42, '#bba9c4'], [.7, '#eab3a0'], [.84, '#f6bd8c'], [.9, '#8d8fae'], [1, '#7f8bab']]), night);   // 새벽 하늘과 어두운 산
  const g = ctx.createRadialGradient(x, y, r * .6, x, y, 330), o = mix(1, .78, gold);
  wash(ctx, stops(g, [[0, `rgba(250,150,70,${.8 * o})`], [.14, `rgba(251,172,92,${.6 * o})`], [.36, `rgba(252,196,132,${.34 * o})`], [.66, `rgba(253,220,176,${.14 * o})`], [1, 'rgba(255,240,214,0)']]), glow);   // 해에서 퍼지는 빛
  dctx.setTransform(1, 0, 0, 1, 0, 0); dctx.globalCompositeOperation = 'source-over'; dctx.clearRect(0, 0, dawn.width, dawn.height); dctx.setTransform(SK, 0, 0, SK, 0, -SY * SK);
  const q = r * 1.17; dctx.drawImage(redSun, x - q, y - q, q * 2, q * 2);
  dctx.globalCompositeOperation = 'destination-out'; dctx.drawImage(veil, 0, SY, W, SH); ctx.drawImage(dawn, 0, SY, W, SH);
  const s = ctx.createRadialGradient(x, y + 26, 0, x, y + 26, 150); wash(ctx, stops(s, [[0, 'rgba(255,214,140,.5)'], [.45, 'rgba(255,206,140,.2)'], [1, 'rgba(255,206,140,0)']]), glow * k, 'screen');   // 능선과 안개에 닿는 빛
}

/* ---------- 이름 도장 ---------- */
const stamps = new Map();
function stampOf(name) {                                                        // 마지막 낱말이 두 자에서 네 자면 이름으로 보고 새김
  const w = name.split(' ').pop(), text = w.length === 3 ? w + '인' : w;
  if (!/^[가-힣]{2,4}$/.test(w)) return null;
  if (stamps.has(text)) return stamps.get(text);
  const n = text.length, wide = n === 2 ? 128 : 240, stamp = sheet(wide, 240), c = stamp.getContext('2d', { willReadFrequently: true });
  c.fillStyle = '#b8301f'; c.beginPath(); c.roundRect ? c.roundRect(5, 5, wide - 10, 230, 18) : c.rect(5, 5, wide - 10, 230); c.fill();
  c.globalCompositeOperation = 'destination-out'; c.font = '112px "Song Myung",serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 3.5; c.lineJoin = 'round';
  [...text].forEach((ch, i) => { const x = n === 2 ? 64 : i < 2 ? 172 : 68, y = i % 2 ? 176 : 70; c.fillText(ch, x, y); c.strokeText(ch, x, y); });
  const d = c.getImageData(0, 0, wide, 240);
  for (let i = 0; i < wide * 240; i++) { const x = i % wide, y = i / wide | 0; d.data[i * 4 + 3] *= .96 - .5 * clamp((grain(x * .22, y * .22 + 60) - .76) * 6); }
  c.putImageData(d, 0, 0); stamps.set(text, stamp); return stamp;
}

const EDGE = W - 30;                                                            // 연도·이름·도장은 오른쪽 아래에 나란히 맞춤
function yearLine(ctx, y) {                                                    // 이 글꼴은 숫자가 한글보다 작고 낮아서 키를 맞춤
  const parts = [[String(year), 22], [`년 ${ganji}`, 19]], font = z => { ctx.font = `${z}px "Song Myung",serif`; }, w = parts.map(([s, z]) => { font(z); return ctx.measureText(s).width; });
  let x = EDGE - w[0] - w[1]; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; parts.forEach(([s, z], i) => { font(z); ctx.fillText(s, x, y + 7); x += w[i]; }); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
}

/* ---------- 한 장면 ---------- */
function drawFrame(ctx, t, d) {
  const s = ctx.canvas.width / W, [word, read, mean] = d.phrase, list = plan(word);
  ctx.setTransform(s, 0, 0, s, 0, 0); ctx.imageSmoothingQuality = 'high'; ctx.globalAlpha = 1;
  ctx.drawImage(paper, 0, 0, W, H);
  ctx.fillStyle = stops(ctx.createLinearGradient(0, 596, 0, 626), [[0, 'rgba(253,243,226,0)'], [.5, 'rgba(253,243,226,.6)'], [1, 'rgba(253,243,226,.95)']]); ctx.fillRect(0, 596, W, H - 596);   // 이름 자리는 안개로 비움
  drawSun(ctx, d.sun ?? t);
  for (const q of list) drawStroke(ctx, q, t);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const a = soft(span(t, READ, READ + .7));
  if (a > 0) {
    ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = '#8f2a1b'; ctx.font = '30px "Song Myung",serif'; ctx.fillText(read, W / 2, 486);                // 읽기와 뜻: 휴대폰에서도 읽히는 크기
    ctx.fillStyle = '#2f2318'; ctx.font = '21.5px "Gowun Dodum",sans-serif'; ctx.fillText(mean, W / 2, 522);
    ctx.restore();
  }
  const b1 = soft(span(t, HAIL, HAIL + .8));
  if (b1 > 0) {
    const dy = 8 * (1 - b1);
    ctx.save(); ctx.globalAlpha = b1; ctx.fillStyle = '#a52b1b'; yearLine(ctx, 626 + dy); ctx.restore();
  }
  if (d.name) {                                                                 // 이름과 도장
    const sign = `${d.who} 드림`, face = z => `${z}px "Song Myung","Gowun Dodum",serif`, mark = stampOf(d.name), mw = mark ? 30 * mark.width / 240 : 0, gap = mark ? 9 : 0;
    ctx.font = face(26); const w0 = ctx.measureText(sign).width, w = Math.min(w0, EDGE - 30 - mw - gap), k = soft(span(t, SIGN, SIGN + .85)), x = EDGE - w - mw - gap;
    if (k > 0) {
      ctx.save(); const e = x - 8 + (w + 20) * k;
      if (k < 1) { ctx.beginPath(); ctx.moveTo(x - 8, 637); ctx.lineTo(e + 7, 637); ctx.lineTo(e - 7, 682); ctx.lineTo(x - 8, 682); ctx.clip(); }
      ctx.fillStyle = '#17130f'; ctx.font = face(26 * w / w0); ctx.fillText(sign, x + w / 2, 656); ctx.restore();
    }
    const p = span(t, SEAL, SEAL + .16);
    if (mark && p > 0) { const z = mix(1.35, 1, p * p); ctx.save(); ctx.globalAlpha = mix(.3, 1, p); ctx.translate(x + w + gap + mw / 2, 654); ctx.scale(z, z); ctx.drawImage(mark, -mw / 2, -15, mw, 30); ctx.restore(); }
  }
  const b = brushAt(list, t); if (b) drawBrush(ctx, b);
}

/* ---------- 화면에서 쓰기 ---------- */
const view = $('view'), vctx = view.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)');
let playing = 0, phrase = null, bag = [];
const tidy = id => $(id).value.replace(/\s+/g, ' ').trim().replace(/\s*(드림|올림)$/, '').trim(), cleanJob = () => tidy('job');
const cleanName = () => { const n = tidy('name'), j = cleanJob(); if (j && n.endsWith(j)) return n.slice(0, -j.length).trim(); const w = n.split(' '); return w.length > 1 && w[w.length - 1].length > 1 && j.endsWith(w[w.length - 1]) ? w.slice(0, -1).join(' ') : n; };   // 이름 칸에 직함까지 적었으면 한 번만 씀
const data = () => ({ name: cleanName(), who: [cleanName(), cleanJob()].filter(Boolean).join(' '), phrase });
function blank() { vctx.setTransform(view.width / W, 0, 0, view.width / W, 0, 0); vctx.drawImage(paper, 0, 0, W, H); drawBrush(vctx, [128, 402, 0]); }
function still() { cancelAnimationFrame(playing); playing = 0; phrase ? drawFrame(vctx, LENGTH, data()) : blank(); }
function next() {                                                               // 다 나올 때까지 겹치지 않게
  if (!bag.length) { bag = PHRASES.slice(); for (let i = bag.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [bag[i], bag[j]] = [bag[j], bag[i]]; } if (bag[bag.length - 1] === phrase) bag.unshift(bag.pop()); }
  return bag.pop();
}
async function write() {
  await ready;
  phrase = next(); $('say').textContent = ''; plan(phrase[0]);
  view.setAttribute('aria-label', `${phrase[0]} ${phrase[1]}. ${phrase[2]}`);
  $('start').hidden = true; $('after').hidden = false;
  const tell = () => { $('say').textContent = `${phrase[1]}. ${phrase[2]} ${year}년 ${ganji}.`; };
  cancelAnimationFrame(playing);
  if (calm.matches) { still(); tell(); return; }
  const from = performance.now();
  (function tick() {
    const t = (performance.now() - from) / 1000; drawFrame(vctx, Math.min(t, LENGTH), data());
    if (t < LENGTH) playing = requestAnimationFrame(tick); else { playing = 0; tell(); }
  })();
}

/* ---------- GIF ---------- */
let stop = false;
const rest = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); });
// 첫 장면은 완성된 휘호(대화방에서 멈춰 보일 때 이 그림이 보임). 잠시 뒤 새벽으로 돌아가 붓이 쓰기 시작함.
// 색 256가지로 줄이고, 앞 장과 달라진 점만 적어 파일을 가볍게 합니다.
async function encode(d, onProgress) {
  const { GIFEncoder, quantize, applyPalette } = Gifenc, w = 540, h = 960, cv = sheet(w, h), ctx = cv.getContext('2d', { willReadFrequently: true }), total = Math.ceil(LENGTH * FPS);
  const shot = t => { drawFrame(ctx, t, d); return ctx.getImageData(0, 0, w, h).data; };
  const whole = sheet(w, h); drawFrame(whole.getContext('2d'), LENGTH, { ...d, sun: LENGTH });
  const front = k => { drawFrame(ctx, 0, { ...d, sun: 0 }); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = k; ctx.drawImage(whole, 0, 0); ctx.globalAlpha = 1; return ctx.getImageData(0, 0, w, h).data; };
  const table = raw => {                                                        // 이 장에 맞는 색 255가지(점을 띄엄띄엄 골라 셈)
    const n = 9, m = Math.floor(raw.length / 4 / n), few = new Uint8ClampedArray(m * 4); for (let i = 0; i < m; i++) { const j = i * n * 4; few[i * 4] = raw[j]; few[i * 4 + 1] = raw[j + 1]; few[i * 4 + 2] = raw[j + 2]; few[i * 4 + 3] = 255; }
    const pal = quantize(few, 255, { format: 'rgb565' }); while (pal.length < 256) pal.push([0, 0, 0]); return pal;
  };
  const gif = GIFEncoder(), seen = new Uint8Array(w * h * 3); let held = 0, wait = null, pal = null;      // seen: 지금 화면에 보이는 색, wait: 아직 적지 않은 장(똑같은 장은 시간만 늘림)
  const flush = () => { if (wait) gif.writeFrame(wait.px, w, h, { palette: wait.pal, delay: held, transparent: !wait.first, transparentIndex: wait.first ? 0 : 255, dispose: 1, repeat: 0 }); };
  for (let i = -FADE; i <= total; i++) {
    if (stop) return null;
    const t = Math.max(0, Math.min(i / FPS, LENGTH)); d.sun = Math.max(0, (i >> 1) * 2 / FPS); const raw = i < 0 ? front(soft(-i / FADE)) : shot(t);   // 하늘빛은 두 장에 한 번만 바꿔 파일을 가볍게 함
    if (!pal || t < SUN.rise[1] + .1) pal = table(i > 0 && t > SUN.rise[1] ? shot(LENGTH).slice() : raw);
    const now = applyPalette(raw, pal.slice(0, 255), 'rgb565'), first = i === -FADE, near = i === total ? 2 : 6; let same = !first;
    for (let j = 0, n = 0, m = 0; j < now.length; j++, n += 4, m += 3) {        // 눈에 안 띄는 차이는 앞 장 색을 그대로 두어 파일을 가볍게 함
      const c = pal[now[j]];
      if (!first && ((c[0] === seen[m] && c[1] === seen[m + 1] && c[2] === seen[m + 2]) || (Math.abs(raw[n] - seen[m]) < near && Math.abs(raw[n + 1] - seen[m + 1]) < near && Math.abs(raw[n + 2] - seen[m + 2]) < near))) now[j] = 255;
      else { seen[m] = c[0]; seen[m + 1] = c[1]; seen[m + 2] = c[2]; same = false; }
    }
    if (!same) { flush(); wait = { px: now, pal, first }; held = 0; }
    held += first ? FRONT * 1000 : 1000 / FPS; onProgress((i + FADE) / (total + FADE)); await rest();
  }
  held += HOLD * 1000; flush(); gif.finish();
  return new Blob([gif.bytes()], { type: 'image/gif' });
}

/* ---------- 카카오톡 ---------- */
// 카카오톡 안에서는 저장이 막혀 있어 다른 브라우저로 넘김. 고른 글과 이름은 주소의 # 뒤에 적어 기기 밖으로 나가지 않음
const KAKAO = /KAKAOTALK/i.test(navigator.userAgent), ANDROID = /Android/i.test(navigator.userAgent);
function goOut(state) {                                                         // 저장을 눌렀을 때만 나옴
  const d = $('out'), hint = $('outhint'); hint.hidden = true;
  hint.textContent = /iPhone|iPad|iPod/.test(navigator.userAgent) ? '창이 안 열리면 공유 단추를 누르고 사파리로 여세요.' : '창이 안 열리면 화면 아래 점 세 개를 누르고 다른 브라우저로 여세요.';
  const bare = location.href.split('#')[0], full = bare + '#' + new URLSearchParams(state), put = u => { try { history.replaceState(null, '', u); } catch (e) { /* 그대로 둠 */ } };
  put(full); d.onclose = () => put(bare);                                       // 카카오톡 메뉴로 직접 열어도 이어지도록 창이 떠 있는 동안 주소에도 적어 둠
  $('outgo').href = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(full);
  $('outgo').onclick = () => setTimeout(() => { if (d.open && !document.hidden) hint.hidden = false; }, 2000);
  $('outno').onclick = () => d.close(); d.showModal();
}
const handed = new URLSearchParams(location.hash.slice(1)); if (handed.has('go')) { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* 그대로 둠 */ } }
const state = () => ({ go: 'card', i: PHRASES.indexOf(phrase), n: cleanName(), j: cleanJob() });

/* ---------- 화면 ---------- */
let file = null, url = '';
function show(which) {
  for (const id of ['edit', 'busy', 'done']) $(id).hidden = id !== which;
  $('film').hidden = which !== 'done'; view.hidden = which === 'done';
}
async function make() {
  if (!cleanName()) { $('err').textContent = '연하장에 넣을 이름을 적어 주세요.'; $('name').setAttribute('aria-invalid', 'true'); $('name').focus(); return; }
  const d = data(); stop = false; still(); $('bar').value = 0; show('busy');
  try {
    await ready;
    const blob = await encode(d, k => { $('bar').value = k; });
    if (!blob) { show('edit'); return; }
    file = new File([blob], `${year} 신년휘호 ${d.phrase[1]} ${d.who}.gif`, { type: blob.type });
    if (url) URL.revokeObjectURL(url);
    url = URL.createObjectURL(file);
    $('film').src = url; $('save').href = url; $('save').download = file.name;
    let can = false; try { can = !!navigator.canShare && navigator.canShare({ files: [file] }); } catch (x) { /* 저장만 */ }
    $('send').hidden = !can; $('save').className = can ? 'btn sub' : 'btn main';
    $('kept').textContent = '연하장이 완성되었습니다.'; show('done');
  } catch (x) {
    console.error(x); show('edit');
    $('err').textContent = '연하장을 만들지 못했습니다. 크롬이나 사파리 최신 버전으로 열어 주세요.';
  }
}
$('form').addEventListener('submit', e => { e.preventDefault(); document.activeElement && document.activeElement.blur(); if (!$('edit').hidden && !phrase) write(); });
$('name').addEventListener('change', () => { $('name').value = cleanName(); });
for (const id of ['name', 'job']) $(id).addEventListener('input', () => { $('err').textContent = ''; $('name').removeAttribute('aria-invalid'); still(); });
$('seal').src = stampOf('법대군').toDataURL();
const enter = () => { $('cover').className = 'off'; document.querySelector('main').inert = false; };
$('enter').addEventListener('click', () => { enter(); write(); });
$('save').addEventListener('click', e => { if (KAKAO) { e.preventDefault(); goOut(state()); } else $('kept').textContent = '저장이 안 되면 그림을 길게 눌러 주세요.'; });
// 글자판이 올라와도 그림이 줄지 않게 높이를 고정하고, 이름 칸을 글자판 위로 올림
const typing = () => document.activeElement.tagName === 'INPUT', tall = () => { if (!typing()) document.documentElement.style.setProperty('--vh', innerHeight + 'px'); };
const lift = () => { const f = $('form'), v = window.visualViewport; f.style.transform = ''; f.classList.remove('up'); if (!v || !typing()) return; const over = f.getBoundingClientRect().bottom - v.height - v.offsetTop; if (over > 0) { f.style.transform = `translateY(${-over - 10}px)`; f.classList.add('up'); } };
addEventListener('resize', tall); tall(); if (window.visualViewport) visualViewport.addEventListener('resize', lift);
for (const id of ['name', 'job']) $(id).addEventListener('blur', () => { setTimeout(lift, 50); setTimeout(tall, 300); });
$('start').addEventListener('click', write); $('redo').addEventListener('click', write); $('make').addEventListener('click', make);
view.addEventListener('click', () => { if (!playing && !$('edit').hidden) write(); });
$('cancel').addEventListener('click', () => { stop = true; });
$('back').addEventListener('click', () => { show('edit'); still(); });
$('send').addEventListener('click', async () => {
  try { await navigator.share({ files: [file] }); } catch (x) { if (x.name !== 'AbortError') { $('send').hidden = true; $('save').className = 'btn main'; } }
});
const ready = Promise.all([new Promise((ok, no) => { paper.onload = ok; paper.onerror = no; paper.src = window.PAPER || 'paper.webp'; }), document.fonts.load('30px "Song Myung"', '새해'), document.fonts.load('30px "Gowun Dodum"', '새해')]);
ready.then(() => {
  if (handed.get('go') === 'card') {                                            // 카카오톡에서 넘어왔으면 같은 글, 같은 이름으로 바로 만듦
    $('name').value = handed.get('n') || ''; $('job').value = handed.get('j') || ''; $('name').value = cleanName().slice(0, 20); $('job').value = cleanJob().slice(0, 12);
    phrase = PHRASES[/^\d+$/.test(handed.get('i') || '') ? +handed.get('i') : -1] || next(); plan(phrase[0]); view.setAttribute('aria-label', `${phrase[0]} ${phrase[1]}. ${phrase[2]}`);
    $('start').hidden = true; $('after').hidden = false; enter(); if (cleanName()) { make(); return; }
  }
  if (!playing) still(); }).catch(() => { $('err').textContent = '그림을 불러오지 못했습니다. 새로고침해 주세요.'; });
window.CARD = { drawFrame, ready, encode, LENGTH };
})();
