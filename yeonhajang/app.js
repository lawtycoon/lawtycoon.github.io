// 새해 네 글자: 버튼을 누르면 붓이 네 글자를 쓰고, 같은 장면을 mp4로 묶습니다. 입력한 이름은 기기 밖으로 나가지 않습니다.
(function () {
'use strict';
const $ = id => document.getElementById(id);
const FPS = 30, LENGTH = 10, W = 390, H = 390 * 16 / 9;
const CELL = 104, TOP = 32, LEFT = (W - CELL) / 2, PX = 330;                     // 글자 칸(그림 단위), 글자 원본 크기
const WRITE = .35, WROTE = 5.2, READ = WROTE + .2, HAIL = WROTE + .9, SIGN = WROTE + 1.9, SEAL = SIGN + 1.15;

/* ---------- 해 이름: 11월부터는 다음 해 ---------- */
const now = new Date(), year = now.getFullYear() + (now.getMonth() >= 10 ? 1 : 0), yearIn = [(year + 6) % 10, (year + 8) % 12];
const ganji = '갑을병정무기경신임계'[yearIn[0]] + '자축인묘진사오미신유술해'[yearIn[1]] + '년';
const seal = '甲乙丙丁戊己庚辛壬癸'[yearIn[0]] + '子丑寅卯辰巳午未申酉戌亥'[yearIn[1]] + '元旦';

const clamp = v => Math.max(0, Math.min(1, v)), mix = (a, b, k) => a + (b - a) * k;
const span = (t, a, b) => clamp((t - a) / (b - a)), soft = k => k * k * (3 - 2 * k);
const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function dice(seed) { return () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ---------- 종이: 닥 섬유와 금박을 뿌린 한지 ---------- */
const paper = sheet(1080, 1920);
(function () {
  const c = paper.getContext('2d'), r = dice(7), g = c.createRadialGradient(540, 860, 200, 540, 960, 1250);
  g.addColorStop(0, '#fbf5e3'); g.addColorStop(.7, '#f6ecd3'); g.addColorStop(1, '#ecdcb9');
  c.fillStyle = g; c.fillRect(0, 0, 1080, 1920);
  for (let i = 0; i < 1500; i++) {
    const x = r() * 1080, y = r() * 1920, a = r() * 6.3, l = 15 + r() * 70, b = (r() - .5) * 40;
    c.strokeStyle = r() < .55 ? `rgba(255,255,250,${.2 + r() * .35})` : `rgba(140,105,55,${.05 + r() * .12})`; c.lineWidth = .7 + r() * 1.5;
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * l / 2 - Math.sin(a) * b, y + Math.sin(a) * l / 2 + Math.cos(a) * b, x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke();
  }
  for (let i = 0; i < 420; i++) {                                                // 금박: 가장자리에 많고 글자 자리에는 적게
    const x = r() * 1080, y = r() * 1920, edge = Math.max(Math.abs(x - 540) / 540, Math.abs(y - 960) / 960);
    if (r() > edge ** 5 || (Math.abs(x - 540) < 440 && y > 70 && y < 1850)) continue;
    const s = 2.5 + r() ** 3 * 11; c.fillStyle = ['#c99a3d', '#dcb868', '#b98a2f'][r() * 3 | 0]; c.globalAlpha = .55 + r() * .4;
    c.beginPath(); for (let k = 0, n = 4 + (r() * 3 | 0), o = r() * 6; k < n; k++) c.lineTo(x + Math.cos(o + k / n * 6.28) * s * (.5 + r() * .6), y + Math.sin(o + k / n * 6.28) * s * (.5 + r() * .6)); c.fill();
  }
  c.globalAlpha = 1;
})();

/* ---------- 새해 첫 해와 산 ---------- */
const hills = sheet(1080, 1920);
(function () {
  const c = hills.getContext('2d');
  [[1395, 105, .0042, 1.2, '#eadfc4', '#b9b39c'], [1475, 80, .0061, 3.7, '#efe5cb', '#a3a28f'], [1560, 62, .0083, .4, '#f3ead3', '#8f9283']].forEach(([y, h, f, o, low, top]) => {
    const line = x => y - h * (Math.sin(x * f + o) * .6 + Math.sin(x * f * 2.3 + o * 2) * .28 + Math.sin(x * f * 6.1 + o) * .07) + Math.abs(x - 540) * -.08;
    const g = c.createLinearGradient(0, y - h * 1.3, 0, y + 190); g.addColorStop(0, top); g.addColorStop(.3, mixHex(top, low, .55)); g.addColorStop(1, low);
    c.fillStyle = g; c.beginPath(); c.moveTo(0, 1920); for (let x = 0; x <= 1080; x += 6) c.lineTo(x, line(x)); c.lineTo(1080, 1920); c.fill();
  });
  const fade = c.createLinearGradient(0, 1480, 0, 1800); fade.addColorStop(0, 'rgba(0,0,0,0)'); fade.addColorStop(1, 'rgba(0,0,0,1)');  // 아래는 안개처럼 종이로
  c.globalCompositeOperation = 'destination-out'; c.fillStyle = fade; c.fillRect(0, 1480, 1080, 440);
})();
function mixHex(a, b, k) { const v = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), p = v(a), q = v(b); return `rgb(${p.map((x, i) => Math.round(mix(x, q[i], k)))})`; }
function drawDawn(ctx, t) {
  const k = 1 - (1 - span(t, 0, WROTE + .4)) ** 2, x = 262, y = mix(560, 118, k), r = 76;
  let g = ctx.createRadialGradient(x, y, r * .8, x, y, 330); g.addColorStop(0, 'rgba(238,120,70,.34)'); g.addColorStop(.5, 'rgba(244,170,110,.13)'); g.addColorStop(1, 'rgba(250,210,160,0)');
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, 532); ctx.clip();                 // 산 아래로는 비치지 않게
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  g = ctx.createLinearGradient(0, y - r, 0, y + r); g.addColorStop(0, '#d63f2a'); g.addColorStop(1, '#ee8450');
  ctx.globalAlpha = .92; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.restore();
  ctx.save(); ctx.beginPath(); ctx.rect(0, 440, W, H); ctx.clip(); ctx.drawImage(hills, 0, 0, W, H); ctx.restore();
}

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
  plans.set(word, list); return list;
}
function point(s, d) { let i = 1; while (i < s.lens.length - 1 && s.lens[i] < d) i++; const k = clamp((d - s.lens[i - 1]) / (s.lens[i] - s.lens[i - 1] || 1)); return [mix(s.m[i - 1][0], s.m[i][0], k), mix(s.m[i - 1][1], s.m[i][1], k)]; }
const part = sheet(PX, PX), pctx = part.getContext('2d');
const S = CELL / PX, onPage = (q, p) => [LEFT + p[0] * S, TOP + q.i * CELL + p[1] * S];
function drawStroke(ctx, q, t) {
  const { s } = q, k = span(t, q.a, q.b), x = LEFT, y = TOP + q.i * CELL;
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

/* ---------- 낙관 ---------- */
const stamp = sheet(240, 240);
(function () {
  const c = stamp.getContext('2d', { willReadFrequently: true });
  c.fillStyle = '#b8301f'; c.beginPath(); c.roundRect ? c.roundRect(6, 6, 228, 228, 16) : c.rect(6, 6, 228, 228); c.fill();
  c.globalCompositeOperation = 'destination-out'; c.lineWidth = 34; c.lineJoin = 'round';
  [...seal].forEach((ch, i) => { const x = i < 2 ? 122 : 16, y = i % 2 ? 122 : 16, k = 102 / 1024; c.setTransform(k, 0, 0, -k, x, y + 900 * k); for (const p of GLYPHS[ch][0]) { const q = new Path2D(p); c.fill(q); c.stroke(q); } });
  c.setTransform(1, 0, 0, 1, 0, 0);
  const d = c.getImageData(0, 0, 240, 240);
  for (let i = 0; i < 57600; i++) { const x = i % 240, y = i / 240 | 0; d.data[i * 4 + 3] *= .96 - .6 * clamp((grain(x * .22, y * .22 + 60) - .74) * 6); }
  c.putImageData(d, 0, 0);
})();

/* ---------- 한 장면 ---------- */
function drawFrame(ctx, t, d) {
  const s = ctx.canvas.width / W, [word, read, mean] = d.phrase, list = plan(word);
  ctx.setTransform(s, 0, 0, s, 0, 0); ctx.imageSmoothingQuality = 'high'; ctx.globalAlpha = 1;
  ctx.drawImage(paper, 0, 0, W, H);
  drawDawn(ctx, t);
  for (const q of list) drawStroke(ctx, q, t);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const a = soft(span(t, READ, READ + .7));
  if (a > 0) {
    ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = '#8f2a1b'; ctx.font = '25px "Song Myung",serif'; ctx.fillText(read, W / 2, 472);
    ctx.fillStyle = '#3b2c1e'; let z = 16.5; ctx.font = `${z}px "Gowun Dodum",sans-serif`; const w = ctx.measureText(mean).width;
    if (w > W - 40) ctx.font = `${z * (W - 40) / w}px "Gowun Dodum",sans-serif`;
    ctx.fillText(mean, W / 2, 499);
    ctx.restore();
  }
  const b1 = soft(span(t, HAIL, HAIL + .8));
  if (b1 > 0) {
    const dy = (d.name ? 0 : 22) + 8 * (1 - b1);
    ctx.save(); ctx.globalAlpha = b1; ctx.fillStyle = '#6a4d2c'; ctx.font = '15px "Song Myung",serif'; ctx.fillText(`${year}년 ${ganji}`, W / 2, 543 + dy);
    ctx.fillStyle = '#a52b1b'; ctx.font = '35px "Song Myung",serif'; ctx.fillText('새해 복 많이 받으세요', W / 2, 575 + dy); ctx.restore();
  }
  if (d.name) {
    const sign = `${d.name} 변호사 드림`, face = z => `${z}px "Song Myung","Gowun Dodum",serif`;
    ctx.font = face(30); const w0 = ctx.measureText(sign).width, w = Math.min(w0, W - 40), k = soft(span(t, SIGN, SIGN + 1));
    if (k > 0) {
      ctx.save(); const x = (W - w) / 2 - 8, e = x + (w + 20) * k;
      if (k < 1) { ctx.beginPath(); ctx.moveTo(x, 600); ctx.lineTo(e + 7, 600); ctx.lineTo(e - 7, 672); ctx.lineTo(x, 672); ctx.clip(); }
      ctx.fillStyle = '#17130f'; ctx.font = face(30 * w / w0); ctx.fillText(sign, W / 2, 637); ctx.restore();
    }
  }
  const at = d.name ? SEAL : SIGN, p = span(t, at, at + .16);                    // 낙관: 넷째 글자 왼쪽
  if (p > 0) { const z = 46 * mix(1.35, 1, p * p); ctx.save(); ctx.globalAlpha = mix(.3, 1, p); ctx.translate(92, 420); ctx.rotate(-.03); ctx.drawImage(stamp, -z / 2, -z / 2, z, z); ctx.restore(); }
  const b = brushAt(list, t); if (b) drawBrush(ctx, b);
}

/* ---------- 화면에서 쓰기 ---------- */
const view = $('view'), vctx = view.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)');
let playing = 0, phrase = null, bag = [];
const cleanName = () => $('name').value.replace(/\s+/g, ' ').trim().replace(/\s*(변호사)?\s*(드림|올림)?$/, '').trim();
const data = () => ({ name: cleanName(), phrase });
function blank() { vctx.setTransform(view.width / W, 0, 0, view.width / W, 0, 0); vctx.drawImage(paper, 0, 0, W, H); drawDawn(vctx, .9); drawBrush(vctx, [128, 402, 0]); }
function still() { cancelAnimationFrame(playing); playing = 0; phrase ? drawFrame(vctx, LENGTH, data()) : blank(); }
function next() {                                                               // 다 나올 때까지 겹치지 않게
  if (!bag.length) { bag = PHRASES.slice(); for (let i = bag.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [bag[i], bag[j]] = [bag[j], bag[i]]; } if (bag[bag.length - 1] === phrase) bag.unshift(bag.pop()); }
  return bag.pop();
}
function write() {
  phrase = next(); $('say').textContent = ''; plan(phrase[0]);
  view.setAttribute('aria-label', `${phrase[0]} ${phrase[1]}. ${phrase[2]}`);
  $('start').hidden = true; $('after').hidden = false; $('hint').hidden = true;
  const tell = () => { $('say').textContent = `${phrase[1]}. ${phrase[2]} 새해 복 많이 받으세요.`; };
  cancelAnimationFrame(playing);
  if (calm.matches) { still(); tell(); return; }
  const from = performance.now();
  (function tick() {
    const t = (performance.now() - from) / 1000; drawFrame(vctx, Math.min(t, LENGTH), data());
    if (t < LENGTH) playing = requestAnimationFrame(tick); else { playing = 0; tell(); }
  })();
}

/* ---------- 동영상 ---------- */
let stop = false;
const rest = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); });
async function pickCodec() {
  if (!window.VideoEncoder || !window.Mp4Muxer) return null;
  const sizes = [[1080, 1920, 6e6], [720, 1280, 3.5e6]];
  for (const [mux, list] of [['avc', ['avc1.640028', 'avc1.4d0028', 'avc1.42e028', 'avc1.42001f']], ['vp9', ['vp09.00.40.08']]])
    for (const [width, height, bitrate] of sizes) for (const codec of list) {
      const c = { codec, width, height, bitrate, framerate: FPS };
      try { if ((await VideoEncoder.isConfigSupported(c)).supported) return { mux, c }; } catch (e) { /* 다음 후보 */ }
    }
  return null;
}
async function encode(d, onProgress) {
  const pick = await pickCodec();
  if (!pick) return record(d, onProgress);
  const { c, mux } = pick, cv = document.createElement('canvas'); cv.width = c.width; cv.height = c.height;
  const ctx = cv.getContext('2d', { alpha: false }), target = new Mp4Muxer.ArrayBufferTarget();
  const muxer = new Mp4Muxer.Muxer({ target, video: { codec: mux, width: c.width, height: c.height, frameRate: FPS }, fastStart: 'in-memory' });
  let bad = null;
  const enc = new VideoEncoder({ output: (chunk, meta) => muxer.addVideoChunk(chunk, meta), error: e => { bad = e; } });
  enc.configure(c);
  const total = LENGTH * FPS;
  try {
    for (let i = 0; i < total; i++) {
      if (stop) return null;
      if (bad) throw bad;
      drawFrame(ctx, i / FPS, d);
      const f = new VideoFrame(cv, { timestamp: Math.round(i * 1e6 / FPS), duration: Math.round(1e6 / FPS) });
      enc.encode(f, { keyFrame: i % 60 === 0 }); f.close();
      while (enc.encodeQueueSize > 4 && !bad && !stop) await new Promise(r => setTimeout(r, 4));
      if (i % 3 === 0) { onProgress(i / total); await rest(); }
    }
    await enc.flush();
    if (bad) throw bad;
  } finally { if (enc.state !== 'closed') enc.close(); }
  muxer.finalize();
  return new Blob([target.buffer], { type: 'video/mp4' });
}
function record(d, onProgress) {                                                // 옛 브라우저: 화면을 실시간으로 녹화
  return new Promise((ok, no) => {
    const cv = document.createElement('canvas');
    if (!window.MediaRecorder || !cv.captureStream) return no(new Error('unsupported'));
    cv.width = 720; cv.height = 1280;
    const ctx = cv.getContext('2d', { alpha: false }), type = ['video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(m => MediaRecorder.isTypeSupported(m));
    if (!type) return no(new Error('unsupported'));
    drawFrame(ctx, 0, d);
    const rec = new MediaRecorder(cv.captureStream(FPS), { mimeType: type, videoBitsPerSecond: 4e6 }), parts = [], t0 = performance.now();
    rec.ondataavailable = e => parts.push(e.data); rec.onerror = e => no(e.error || e);
    rec.onstop = () => ok(stop ? null : new Blob(parts, { type: type.split(';')[0] }));
    rec.start();
    (function tick() {
      const t = (performance.now() - t0) / 1000; drawFrame(ctx, Math.min(t, LENGTH), d); onProgress(clamp(t / LENGTH));
      t < LENGTH && !stop ? requestAnimationFrame(tick) : rec.stop();
    })();
  });
}

/* ---------- 화면 ---------- */
let file = null, url = '';
function show(which) {
  for (const id of ['edit', 'busy', 'done']) $(id).hidden = id !== which;
  $('film').hidden = which !== 'done'; view.hidden = which === 'done';
}
async function make() {
  if (!cleanName()) { $('err').textContent = '연하장에 넣을 변호사 이름을 적어 주세요.'; $('name').setAttribute('aria-invalid', 'true'); $('name').focus(); return; }
  const d = data(); stop = false; still(); $('bar').value = 0; show('busy');
  try {
    await ready;
    const blob = await encode(d, k => { $('bar').value = k; });
    if (!blob) { show('edit'); return; }
    const ext = blob.type.includes('webm') ? 'webm' : 'mp4';
    file = new File([blob], `${year} 연하장 ${d.phrase[1]} ${d.name} 변호사.${ext}`, { type: blob.type });
    if (url) URL.revokeObjectURL(url);
    url = URL.createObjectURL(file);
    $('film').src = url; $('save').href = url; $('save').download = file.name;
    let can = false; try { can = !!navigator.canShare && navigator.canShare({ files: [file] }); } catch (x) { /* 저장만 */ }
    $('send').hidden = !can; $('save').className = can ? 'btn sub' : 'btn main';
    show('done'); $('film').play().catch(() => {});
  } catch (x) {
    console.error(x); show('edit');
    $('err').textContent = '이 브라우저에서는 동영상을 만들지 못했습니다. 크롬이나 사파리 최신 버전으로 열어 주세요.';
  }
}
$('form').addEventListener('submit', e => { e.preventDefault(); document.activeElement && document.activeElement.blur(); if (!$('edit').hidden && !phrase) write(); });
$('name').addEventListener('input', () => { $('err').textContent = ''; $('name').removeAttribute('aria-invalid'); still(); });
$('start').addEventListener('click', write); $('redo').addEventListener('click', write); $('make').addEventListener('click', make);
view.addEventListener('click', () => { if (!playing && !$('edit').hidden) write(); });
$('cancel').addEventListener('click', () => { stop = true; });
$('back').addEventListener('click', () => { $('film').pause(); show('edit'); still(); });
$('send').addEventListener('click', async () => {
  try { await navigator.share({ files: [file] }); } catch (x) { if (x.name !== 'AbortError') { $('send').hidden = true; $('save').className = 'btn main'; } }
});
if (/KAKAOTALK/i.test(navigator.userAgent)) { $('inapp').hidden = false; $('outside').href = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(location.href); }
const ready = Promise.all([document.fonts.load('30px "Song Myung"', '새해'), document.fonts.load('30px "Gowun Dodum"', '새해')]).catch(() => {});
blank(); ready.then(() => { if (!playing) still(); });
window.CARD = { drawFrame, ready, LENGTH };
})();
