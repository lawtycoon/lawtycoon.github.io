// 연하장 만들기: 그림을 한 장씩 그려(drawFrame) 화면에 보여 주거나 mp4로 묶습니다. 입력한 내용은 기기 밖으로 나가지 않습니다.
(function () {
'use strict';
const $ = id => document.getElementById(id);
const FPS = 30, LENGTH = 11, W = 390, H = 390 * 16 / 9;
const WISHES = [
  '새해에는 날마다 웃을 일이 많으시고, 온 가족 모두 건강하시길 바랍니다.',
  '지난 한 해 보내 주신 마음에 깊이 감사드립니다. 새해에도 늘 건강하시길 바랍니다.',
  '새해 아침의 맑은 마음이 한 해 내내 이어지시길 바랍니다.',
  '뜻하신 일 차근차근 이루어 가시고, 몸도 마음도 평안하시길 바랍니다.',
  '바쁜 하루에도 잠시 숨 고르는 여유가 있는 한 해 되시길 바랍니다.',
  '가까운 분들과 따뜻한 밥 한 끼 나누는 날이 많으시길 바랍니다.',
  '걱정은 줄고 웃음은 느는, 포근한 한 해 보내시길 바랍니다.',
  '사철 푸른 소나무처럼 늘 건강하시길 바랍니다.',
  '아침마다 가벼운 마음으로 하루를 여는 새해 되시길 바랍니다.',
  '새해에는 좋은 소식을 자주 듣고, 반가운 얼굴을 자주 만나시길 바랍니다.',
  '애쓰신 만큼 충분히 쉬고, 쉬신 만큼 더 즐거운 한 해 되시길 바랍니다.',
  '한 해 동안 고맙습니다. 새해에도 댁내 두루 평안하시길 바랍니다.',
];

/* ---------- 해 이름: 11월부터는 다음 해 ---------- */
const now = new Date(), year = now.getFullYear() + (now.getMonth() >= 10 ? 1 : 0);
const ganji = '갑을병정무기경신임계'[(year + 6) % 10] + '자축인묘진사오미신유술해'[(year + 8) % 12] + '년';

/* ---------- 그리기 ---------- */
const scene = new Image(), birds = new Image();
const clamp = v => Math.max(0, Math.min(1, v)), mix = (a, b, k) => a + (b - a) * k;
const span = (t, a, b) => clamp((t - a) / (b - a)), ease = k => 1 - (1 - k) ** 3, soft = k => k * k * (3 - 2 * k);
const BIRD_IN = .5, REL = BIRD_IN + BIRD.rel / 30, OPEN = REL + .75, SIGN = OPEN + 2.3;
const NOTE = { x: 195, y: 218, w: 330, h: 172 };

function wrap(ctx, text, width) {
  const lines = [];
  for (const para of text.split('\n')) {
    let line = '';
    for (let word of para.trim().split(/\s+/)) {
      if (line && ctx.measureText(line + ' ' + word).width > width) { lines.push(line); line = ''; }
      line = line ? line + ' ' + word : word;
      while (ctx.measureText(line).width > width && line.length > 1) {           // 띄어쓰기 없는 긴 글
        let n = line.length - 1;
        while (n > 1 && ctx.measureText(line.slice(0, n)).width > width) n--;
        lines.push(line.slice(0, n)); line = line.slice(n);
      }
    }
    lines.push(line);
  }
  while (lines.length && !lines[lines.length - 1]) lines.pop();
  return lines;
}
let laid = { key: '' };
function layout(ctx, text) {                                                    // 쪽지에 들어가는 가장 큰 글씨
  if (laid.key === text) return laid;
  for (let size = 25; ; size--) {
    ctx.font = `${size}px "Song Myung","Gowun Dodum",serif`;
    let lines = wrap(ctx, text, NOTE.w - 52);
    if (lines.length * size * 1.5 <= NOTE.h - 34 || size <= 9) {
      let lo = 60, hi = NOTE.w - 52;                                             // 줄 길이를 고르게: 줄 수가 그대로인 가장 좁은 폭
      while (hi - lo > 2) { const m = (lo + hi) / 2; wrap(ctx, text, m).length <= lines.length ? hi = m : lo = m; }
      return laid = { key: text, size, lines: wrap(ctx, text, hi) };
    }
  }
}
function seqAt(t) {
  const f = Math.floor((t - BIRD_IN) * 30 + 1e-6);
  if (f < 0) return null;
  if (f <= BIRD.still) return BIRD.seq[f];
  const s = t - BIRD_IN - BIRD.still / 30;
  for (const b of [2.4, 4.9, 6.6]) if (s >= b && s < b + .12) return BIRD.seq[BIRD.blink];
  for (const b of [1.2, 3.5, 5.6]) { const k = Math.floor((s - b) * 30 + 1e-6); if (k >= 0 && k < BIRD.blink - BIRD.tilt) return BIRD.seq[BIRD.tilt + k]; }
  return BIRD.seq[BIRD.still];
}
function drawNote(ctx, t, wish) {
  const go = soft(span(t, REL, OPEN)), open = soft(span(t, OPEN, OPEN + 1));
  if (t < REL) return;
  const x = mix(301, NOTE.x, go), y = mix(341, NOTE.y, go) - 26 * Math.sin(Math.PI * go);
  const w = mix(47, NOTE.w, soft(span(t, REL + .1, OPEN))), h = mix(15, 20, go) + (NOTE.h - 20) * open;
  ctx.save();
  ctx.translate(x, y); ctx.rotate(mix(.03, 0, go) - .14 * Math.sin(Math.PI * go));
  ctx.save(); ctx.shadowColor = 'rgba(90,50,20,.28)'; ctx.shadowBlur = 14 * ctx.canvas.width / W * go; ctx.shadowOffsetY = 5 * ctx.canvas.width / W * go;
  ctx.fillStyle = '#fdf8e8'; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.restore();
  ctx.save(); ctx.beginPath(); ctx.rect(-w / 2, -h / 2, w, h); ctx.clip();
  if (open > 0) {
    const L = layout(ctx, wish);
    ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 1; ctx.strokeRect(-NOTE.w / 2 + 9, -NOTE.h / 2 + 15, NOTE.w - 18, NOTE.h - 30);
    ctx.fillStyle = '#0f2a33'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `${L.size}px "Song Myung","Gowun Dodum",serif`;
    L.lines.forEach((s, i) => ctx.fillText(s, 0, (i - (L.lines.length - 1) / 2) * L.size * 1.5 + 1));
  }
  ctx.restore();
  const roll = mix(0, 5, span(t, REL, REL + .3));                                // 말린 위아래 끝
  if (roll > 0) for (const s of [-1, 1]) {
    const g = ctx.createLinearGradient(0, s * h / 2 - roll, 0, s * h / 2 + roll);
    g.addColorStop(0, '#fffdf4'); g.addColorStop(.55, '#f3e6c4'); g.addColorStop(1, '#cfae78');
    ctx.fillStyle = g; ctx.fillRect(-w / 2 - 2, s * h / 2 - roll, w + 4, roll * 2);
    ctx.strokeStyle = '#8a6a3c'; ctx.lineWidth = .7; ctx.strokeRect(-w / 2 - 2, s * h / 2 - roll, w + 4, roll * 2);
  }
  ctx.restore();
}
function reveal(ctx, k, x, w, y, h, draw) {                                     // 붓이 지나가듯 왼쪽부터
  if (k <= 0) return;
  ctx.save();
  if (k < 1) { ctx.beginPath(); const e = x + w * k; ctx.moveTo(x, y); ctx.lineTo(e + 8, y); ctx.lineTo(e - 8, y + h); ctx.lineTo(x, y + h); ctx.clip(); }
  draw(); ctx.restore();
}
function drawFrame(ctx, t, data) {
  const s = ctx.canvas.width / W;
  ctx.setTransform(s, 0, 0, s, 0, 0);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(scene, 0, 0, W, H);
  for (let i = 0; i < 34; i++) {                                                 // 눈
    const v = 16 + (i * 7) % 15, y = ((i * 97.3 + t * v) % 575) - 8, x = (i * 61.8 + 9 * Math.sin(t * .9 + i * 2.1)) % W;
    ctx.globalAlpha = .75 * clamp((556 - y) / 30); ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(x < 0 ? x + W : x, y, 1.1 + (i * .37) % 1.5, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const a = ease(span(t, 0, .7));
  ctx.save(); ctx.globalAlpha = mix(.0, 1, a);
  ctx.fillStyle = '#285c4e'; ctx.font = '19px "Song Myung",serif'; ctx.fillText(`${year}년 ${ganji}`, W / 2, 50);
  ctx.fillStyle = '#0f2a33'; ctx.font = '37px "Song Myung",serif'; ctx.fillText('새해 복 많이 받으세요', W / 2, 88);
  ctx.restore();
  const q = seqAt(t);
  if (q) { const c = BIRD.cells[q[0]]; ctx.drawImage(birds, c[0], c[1], c[2], c[3], q[1] + c[4], q[2] - 7 + c[5], c[2] / BIRD.k, c[3] / BIRD.k); }
  drawNote(ctx, t, data.wish);
  const sign = `${data.name} 변호사 드림`;
  let size = 38; const face = n => `${n}px "Song Myung","Gowun Dodum",serif`;
  ctx.font = face(size); const wide = ctx.measureText(sign).width;
  if (wide > W - 44) size = size * (W - 44) / wide;
  ctx.font = face(size); const w = Math.min(wide, W - 44) + 12;
  reveal(ctx, soft(span(t, SIGN, SIGN + 1.1)), W / 2 - w / 2, w, 595, 70, () => { ctx.fillStyle = '#fdf0a6'; ctx.fillText(sign, W / 2, 630); });
}

/* ---------- 미리보기 ---------- */
const view = $('view'), vctx = view.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let playing = 0, from = 0;
const cleanName = () => $('name').value.replace(/\s+/g, ' ').trim().replace(/\s*(변호사)?\s*(드림|올림)?$/, '').trim();
const data = () => ({ name: cleanName() || '김땡땡', wish: $('wish').value.trim() || WISHES[0] });
function still(t = LENGTH) { cancelAnimationFrame(playing); playing = 0; drawFrame(vctx, t, data()); }
function play() {
  if (calm.matches) return still();
  cancelAnimationFrame(playing); from = performance.now();
  (function tick() {
    const t = (performance.now() - from) / 1000;
    drawFrame(vctx, Math.min(t, LENGTH), data());
    playing = t < LENGTH ? requestAnimationFrame(tick) : 0;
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
async function make(e) {
  e.preventDefault();
  if ($('edit').hidden) return;
  if (!cleanName()) { $('err').textContent = '변호사 이름을 적어 주세요.'; $('name').setAttribute('aria-invalid', 'true'); $('name').focus(); return; }
  document.activeElement && document.activeElement.blur();
  const d = data(); stop = false; still(); $('bar').value = 0; show('busy');
  try {
    await ready;
    const blob = await encode(d, k => { $('bar').value = k; });
    if (!blob) { show('edit'); return; }
    const ext = blob.type.includes('webm') ? 'webm' : 'mp4';
    file = new File([blob], `${year} 연하장 ${d.name} 변호사.${ext}`, { type: blob.type });
    if (url) URL.revokeObjectURL(url);
    url = URL.createObjectURL(file);
    $('film').src = url; $('save').href = url; $('save').download = file.name;
    let can = false; try { can = !!navigator.canShare && navigator.canShare({ files: [file] }); } catch (x) { /* 저장만 */ }
    $('send').hidden = !can;
    $('save').className = can ? 'btn sub' : 'btn main';
    show('done');
    $('film').play().catch(() => {});
  } catch (x) {
    console.error(x); show('edit');
    $('err').textContent = '이 브라우저에서는 동영상을 만들지 못했습니다. 크롬이나 사파리 최신 버전으로 열어 주세요.';
  }
}
const okName = () => { $('err').textContent = ''; $('name').removeAttribute('aria-invalid'); };
$('form').addEventListener('submit', make);
$('name').addEventListener('input', () => { okName(); still(); });
$('wish').addEventListener('input', () => still());
let turn = 0;
$('other').addEventListener('click', () => { turn = (turn + 1) % WISHES.length; $('wish').value = WISHES[turn]; still(); });
$('again').addEventListener('click', play);
$('cancel').addEventListener('click', () => { stop = true; });
$('back').addEventListener('click', () => { $('film').pause(); show('edit'); still(); });
$('send').addEventListener('click', async () => {
  try { await navigator.share({ files: [file] }); } catch (x) { if (x.name !== 'AbortError') { $('send').hidden = true; $('save').className = 'btn main'; } }
});
$('wish').value = WISHES[0];
if (/KAKAOTALK/i.test(navigator.userAgent)) {
  $('inapp').hidden = false;
  $('outside').href = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(location.href);
}
const load = (img, src) => new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = src; });
const ready = Promise.all([load(scene, window.SCENE_SRC || 'scene.webp'), load(birds, window.BIRD_SRC || 'bird.webp'),
  document.fonts.load('30px "Song Myung"', '새해'), document.fonts.load('30px "Gowun Dodum"', '새해')]);
ready.then(() => { laid.key = ''; play(); }, () => { $('err').textContent = '그림을 불러오지 못했습니다. 새로 고침해 주세요.'; });
window.CARD = { drawFrame, encode, ready, LENGTH, FPS, layout, WISHES };
})();
