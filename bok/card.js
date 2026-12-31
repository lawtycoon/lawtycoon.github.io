(function () {
'use strict';
const $ = id => document.getElementById(id), N = window.NOTES, card = $('card'), sky = $('sky'), ctx = sky.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mix = (a, b, k) => a + (b - a) * k, clamp = v => Math.max(0, Math.min(1, v)), span = (t, a, b) => clamp((t - a) / (b - a)), soft = k => k * k * (3 - 2 * k);
const wait = ms => new Promise(r => setTimeout(r, ms));
const P = 176, K = .2, X = 277, DOWN = .42;                                     // 아래 판 높이, 가지에 앉은 새의 배율과 자리, 화면이 내려가 있을 때 가지가 따라 내려간 비율
let u = 1, H = 700, B = 110;                                                    // B: 매화 가지 높이
// 글자판이 올라와도 화면이 줄지 않게 높이를 고정해 둠
const typing = () => document.activeElement.tagName === 'INPUT';
function size() { if (!typing()) card.style.setProperty('--vh', innerHeight + 'px'); const r = card.getBoundingClientRect(), q = Math.min(3, devicePixelRatio || 1); u = r.width / 390; H = r.height / u; card.style.setProperty('--h', H); B = 104 + Math.max(0, H - 650) * .38; card.style.setProperty('--b', B); sky.width = Math.round(r.width * q); sky.height = Math.round(r.height * q); ctx.setTransform(sky.width / 390, 0, 0, sky.width / 390, 0, 0); }
const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const SRC = window.SRC || {}, src = k => SRC[k] || k + '.webp', im = {};

/* ---------- 새 ---------- */
// 표지 그림(941x1672)을 화면에 맞춘 배율에 따라 새의 처음 자리도 따라감
function onCover() { const s = Math.max(390 / 941, H / 1672); return { x: 195 + (150 + 510 / 1.5 - 470.5) * s, y: (130 + 455 / 1.5) * s, k: s / 1.5 }; }
let lift = P;                                                                   // 배경이 아래로 내려가 있는 만큼
const perch = () => ({ x: X, y: B + 3 + lift * DOWN, k: K, face: -1 });
const rest = o => ({ tilt: 0, face: 1, open: 0, flap: 0, hand: 0, lag: 0, tuck: 0, squash: 0, blink: false, head: 0, tail: 0, sweep: 0, ...o });
let mode = 'cover', act = null, last = null;
const bez = (p, k) => [0, 1].map(i => (1 - k) ** 3 * p[0][i] + 3 * (1 - k) ** 2 * k * p[1][i] + 3 * (1 - k) * k * k * p[2][i] + k ** 3 * p[3][i]);
let phase = 0, clock = 0;
// 날갯짓: 내려칠 때는 활짝 펴서 앞으로, 올릴 때는 손목을 접어 뒤로. fold가 1이면 날개를 몸에 붙임
function flap(b, amp, mid, fold = 0) {
  const p = phase % 6.2832, w = p < 3.6 ? p / 3.6 * Math.PI : Math.PI + (p - 3.6) / 2.6832 * Math.PI, rise = w > Math.PI ? Math.sin(w - Math.PI) : 0;
  b.flap = mix(mid + amp * Math.cos(w), -12, fold); b.hand = mix(amp * .6 * Math.cos(w - 1) - 4 - 26 * rise, 0, fold); b.lag = Math.sin(w) * amp / 50 * (1 - fold);
  b.sweep = -.26 * Math.cos(w) - .1 * rise; b.open = Math.min(b.open, mix(1 - .4 * rise, 0, fold)); b.tilt += 2.6 * Math.cos(w + .6) * (1 - fold); b.y += 24 * b.k * Math.cos(w - .5) * (1 - fold);
  return steady(b);
}
const steady = b => { b.head = Math.max(-17, Math.min(17, -b.tilt * .6)); return b; };   // 몸이 기울어도 눈높이는 지킴
const bump = (t, a, b, e = .06) => soft(span(t, a, a + e)) * (1 - soft(span(t, b - e, b)));

/* 앉아 있을 때: 고개를 톡톡 끊어 돌리고, 가끔 꼬리를 까딱 */
const look = { from: 0, to: 0, at: 0, next: 900, flick: 2200, flickAt: -999, blink: 1500 };
function idle(b, now) {
  if (now > look.next) { look.from = look.to; look.to = Math.random() < .3 ? 0 : Math.random() * 25 - 14; look.at = now; look.next = now + 350 + Math.random() ** 2 * 2300; }
  if (now > look.flick) { look.flickAt = now; look.flick = now + 1600 + Math.random() * 3600; } if (now > look.blink + 110) look.blink = now + 1200 + Math.random() * 3000;
  const h = mix(look.from, look.to, soft(clamp((now - look.at) / 85))), f = (now - look.flickAt) / 1000;
  b.head = h; b.tilt = h * .12; b.squash = .006 * Math.sin(now / 380); b.tail = f < .5 ? -9 * Math.sin(Math.PI * clamp(f / .13)) + 5 * Math.sin(Math.PI * clamp((f - .13) / .3)) : 0; b.blink = now > look.blink && now < look.blink + 110; return b;
}
function pose(now) {
  if (act) return act(now);
  return mode === 'gone' ? null : idle(rest(mode === 'cover' ? onCover() : perch()), now);
}
// 뛰어오르기 0.34초: 목표를 보고, 웅크리고, 다리로 차며 날개를 치켜듦
function spring(b, from, s) {
  const c = soft(span(s, .06, .22)), j = span(s, .24, .34); Object.assign(b, from); b.squash = .15 * c * (1 - j) - .07 * Math.sin(Math.PI * j * .5); b.tilt = mix(0, 9, c) - 24 * soft(j); b.head = mix(0, -11, soft(span(s, 0, .07))) - b.tilt * .4; b.tail = -8 * j; b.open = soft(span(s, .2, .32)); b.flap = mix(5, 64, soft(span(s, .2, .34))); b.hand = mix(-30, 18, soft(span(s, .2, .34))); b.sweep = -.2 * j; b.y -= 9 * from.k / .25 * j * j; phase = 0; return b;
}
// 표지 가지에서 뛰어올라 오른쪽 위로 날아 나감
function depart(from) {
  const t0 = performance.now(), jump = .34, dur = 1.25; let done; const end = new Promise(r => { done = r; });
  act = now => {
    const s = (now - t0) / 1000, b = rest({}); if (s < jump) return spring(b, from, s);
    const k = clamp((s - jump) / dur); if (k >= 1) { act = null; mode = 'gone'; done(); return null; }
    const y0 = from.y - 9 * from.k / .25, p = bez([[from.x, y0], [from.x + 22, y0 - 52], [from.x + 120, y0 - 58], [390 + 480 * from.k, y0 + 6]], k * .5 + k * k * .5);
    b.x = p[0]; b.y = p[1]; b.k = from.k * (1 - .12 * k); b.tuck = soft(span(k, .1, .34)); b.tilt = mix(-15, 13, soft(span(k, .05, .8))); b.tail = mix(-8, 3, soft(span(k, 0, .4))); b.open = 1; return flap(b, mix(62, 52, k), 8);
  };
  return end;
}
// 가지에 앉아 몸을 숙인 자세. 이때 부리 끝이 족자 고리가 걸릴 자리
const bow = (b, k) => { b.tilt = 36 * k; b.head = 15 * k; b.tail = 6 * k; b.squash = .03 * k; return b; };
// 말린 족자를 물고 오른쪽에서 날아와 앉고, 숙여서 고리를 가지에 걸고, 다시 몸을 세움
function arrive() {
  const t0 = performance.now(), dur = 2.1; let done; const end = new Promise(r => { done = r; });
  roll = fresh(); mode = 'come';
  act = now => {
    const s = (now - t0) / 1000, to = perch(), b = rest(to), k = clamp(s / dur);
    if (k < 1) {
      const v = k * .7 + (1 - (1 - k) ** 2) * .3, p = bez([[610, to.y + 34], [500, to.y + 62], [360, to.y + 30], [to.x, to.y]], v), flare = soft(span(k, .74, .92));
      b.x = p[0]; b.y = p[1]; b.tuck = 1 - soft(span(k, .78, .92)); b.tilt = mix(10, -30, flare); b.tail = mix(2, -13, flare); b.open = 1; return flap(b, mix(54, 42, flare), mix(12, 18, flare));
    }
    const r = s - dur, q = Math.exp(-7 * r), n = soft(span(r, .55, .95)) * (1 - soft(span(r, 1.12, 1.5)));
    b.open = 1 - soft(span(r, .06, .26)); b.flap = mix(48, -10, soft(span(r, 0, .24))); b.hand = mix(0, -30, span(r, 0, .24)); b.sweep = -.15;
    bow(b, n); b.tilt += -30 * q * Math.cos(14 * r); b.head += Math.max(-17, Math.min(17, 18 * q * Math.cos(14 * r))); b.tail += -13 * q * Math.cos(13 * r); b.squash += .13 * Math.sin(Math.PI * span(r, 0, .18));
    if (r > 1.04 && roll.at === 'beak') roll.at = 'hook';
    if (r > 1.3) roll.free = true;
    if (r > 1.6) { act = null; mode = 'perch'; look.from = look.to = 0; look.next = now + 500; done(); }
    return b;
  };
  return end;
}
// 족자가 도로 말려 올라가면 고리를 물고 왼쪽 위로 날아감
function leave() {
  const t0 = performance.now(); let done; const end = new Promise(r => { done = r; }); roll.up = true;
  act = now => {
    const s = (now - t0) / 1000, a = perch(), b = rest(a);
    if (s < 1.15) { bow(b, soft(span(s, .3, .68)) * (1 - soft(span(s, .8, 1.12)))); if (s > .74) roll.at = 'beak'; return b; }
    if (s < 1.49) return spring(b, a, s - 1.15);
    const k = span(s, 1.49, 2.75), y0 = a.y - 9 * a.k / .25; if (k >= 1) { act = null; mode = 'gone'; roll = null; done(); return null; }
    const p = bez([[a.x, y0], [a.x - 40, y0 - 34], [60, y0 - 30], [-230, y0 + 20]], k * .6 + k * k * .4);
    b.open = 1; b.tuck = soft(span(k, .1, .35)); b.x = p[0]; b.y = p[1]; b.tilt = mix(-15, 9, soft(k)); return flap(b, 57, 9);
  };
  return end;
}
function beak(b) {                                                              // 부리 끝 자리(화면 단위)
  const pv = [mix(510, 470, b.tuck), mix(455, 270, b.tuck)], a = b.tilt * Math.PI / 180, n = Bird.neck(b.head), h = b.head * Math.PI / 180, ex = Bird.BEAK[0] + 6 - n[0], ey = Bird.BEAK[1] + 23 - n[1], dx = n[0] + ex * Math.cos(h) - ey * Math.sin(h) - pv[0], dy = n[1] + ex * Math.sin(h) + ey * Math.cos(h) - pv[1];
  return [b.x + (pv[0] - 510) * b.k * b.face + (dx * Math.cos(a) - dy * Math.sin(a)) * b.k * b.face, b.y + (pv[1] - 455) * b.k + (dx * Math.sin(a) + dy * Math.cos(a)) * b.k];
}

/* ---------- 족자 ---------- */
const SW = 296, SH = 172, CORD = 44;                                            // 종이 너비와 길이, 끈 높이
let roll = null;                                                                // at: 부리에 물림/가지에 걸림, u: 풀린 정도
const fresh = () => ({ at: 'beak', u: 0, v: 0, free: false, up: false, tie: 0, x: 0, y: 0, vx: 0, ang: 0, av: 0, drop: 0, open: null });
const hook = () => { const b = bow(rest(perch()), 1), p = beak(b); return [p[0], B + lift * DOWN - 1]; };
function swingRoll(b, dt) {
  const r = roll, was = [r.x, r.y], p = r.at === 'beak' ? beak(b) : hook();
  if (r.at === 'beak') { r.x = p[0]; r.y = p[1]; r.drop = 0; } else { r.drop = Math.min(1, r.drop + dt * 7); r.x = mix(r.x, p[0], r.drop); r.y = mix(r.y, p[1], r.drop ** 2); if (r.drop < 1) r.av += .5 * dt; }
  const vx = was[0] ? (r.x - was[0]) / dt : 0, ax = was[0] ? Math.max(-700, Math.min(700, (vx - r.vx) / dt)) : 0; r.vx = vx;
  r.av += (-46 * r.ang - 5 * r.av + ax * .008) * dt; r.ang = Math.max(-.16, Math.min(.16, r.ang + r.av * dt));
  if (r.up) { r.v = Math.min(2.6, r.v + 7 * dt); r.u = Math.max(0, r.u - r.v * dt); r.free = false; }
  else if (r.free) {                                                            // 제 무게로 풀려 내려가고 끝에서 살짝 튐
    r.tie = Math.min(1, r.tie + dt * 1.5);
    if (r.tie > .16) { r.v += 3.6 * dt; r.u += r.v * dt; if (r.u >= 1) { r.u = 1; r.av += r.v * .16; r.v = r.v < .3 ? 0 : -.2 * r.v; if (r.open) { r.open(); r.open = null; } } }
  }
}
let face = null;                                                                // 글까지 적힌 종이
function paint() {
  const q = Math.max(2, sky.width / 390), c = document.createElement('canvas'), g = c.getContext('2d'), L = lines(cur); c.width = SW * q; c.height = SH * q; g.scale(q, q);
  g.fillStyle = '#fcf4e2'; g.fillRect(0, 0, SW, SH); g.drawImage(im.paper, 0, 0, im.paper.width, im.paper.width * SH / SW, 0, 0, SW, SH);
  g.fillStyle = '#c9a45a'; g.fillRect(0, 13, SW, 1.2); g.fillRect(0, SH - 14, SW, 1.2); g.fillStyle = '#1d5a4a'; g.fillRect(0, 0, SW, 13); g.fillRect(0, SH - 13, SW, 13);
  const T = (t, y, f, k, col) => { g.font = f; g.fillStyle = col; g.textAlign = 'center'; g.fillText(t, SW / 2, y + parseFloat(f) * k); };
  const all = 35 + 8 + L.length * 30, top = (SH - all) / 2; T(title(cur), top + 17.5, '30px "Song Myung"', .365, '#9c2c1c'); L.forEach((l, i) => T(l, top + 43 + 30 * (i + .5), '21px "Gowun Dodum"', .39, '#0f2a34')); face = c;
}
function rod(g, y, r, w, wood) {
  const l = g.createLinearGradient(0, y - r, 0, y + r); (wood ? [[0, '#8a5a34'], [.3, '#b98452'], [1, '#4d2c17']] : [[0, '#e2d3b0'], [.35, '#fff9ea'], [.8, '#dcc9a0'], [1, '#b39a6c']]).forEach(a => l.addColorStop(...a)); g.fillStyle = l; g.fillRect(-w / 2, y - r, w, r * 2);
}
const knobs = (g, y, r) => { for (const s of [-1, 1]) { g.fillStyle = '#5c1f16'; g.beginPath(); g.ellipse(s * (SW / 2 + 6), y, 4.5, r, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,214,170,.45)'; g.beginPath(); g.ellipse(s * (SW / 2 + 6), y - r * .4, 2.4, r * .3, 0, 0, 7); g.fill(); } };
function hang(g, r) {
  const e = r.u, len = SH * e, R = 3.4 + 6.2 * Math.sqrt(1 - e), top = CORD + 4, y = top + len + R;
  g.save(); g.translate(r.x, r.y); g.rotate(r.ang);
  g.lineCap = g.lineJoin = 'round'; for (const [w, c] of [[2.6, '#7c1c12'], [1.3, '#d0503c']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(-86, CORD); g.lineTo(0, 0); g.lineTo(86, CORD); g.stroke(); }
  g.beginPath(); g.arc(0, 0, 3.4, 0, 7); g.lineWidth = 2; g.strokeStyle = '#d9a94c'; g.stroke();
  g.save(); g.shadowColor = 'rgba(90,45,15,.3)'; g.shadowBlur = 16 * sky.width / 390 / 2; g.shadowOffsetY = 5; g.fillStyle = '#fcf4e2'; g.fillRect(-SW / 2, top, SW, len + 2 * R); g.restore();
  if (len > 1) {                                                                // 풀린 만큼만 보임. 말린 곳 가까이는 휘어 어두워짐
    const q = face.width / SW; g.drawImage(face, 0, 0, face.width, Math.max(1, len * q), -SW / 2, top, SW, len);
    if (e < 1) { const l = g.createLinearGradient(0, top + len - 20, 0, top + len); l.addColorStop(0, 'rgba(110,70,30,0)'); l.addColorStop(1, `rgba(110,70,30,${.3 * Math.min(1, (1 - e) * 6)})`); g.fillStyle = l; g.fillRect(-SW / 2, top + Math.max(0, len - 20), SW, Math.min(20, len)); }
  }
  knobs(g, CORD + 2, 4.6); rod(g, CORD + 2, 3.2, SW + 6, true); knobs(g, y, Math.max(4.6, R * .72)); rod(g, y, R, SW, e > .985);
  if (e < .985 && r.tie < 1) {                                                  // 묶은 띠: 걸리고 나면 풀려 흘러내림
    const f = r.tie, a = 1 - span(f, .55, 1), d = 46 * f * f; g.globalAlpha = a; g.fillStyle = '#b5301f'; if (f < .12) g.fillRect(-5, y - R - .6, 10, 2 * R + 1.2);
    const w = Math.sin(f * 9) * 7 * f, yy = CORD + 4 + 9.6 + d; g.strokeStyle = '#b5301f'; g.lineWidth = 5; g.lineCap = 'butt'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, yy); g.quadraticCurveTo(s * 9 + w, yy + 9, s * 7 + w * 1.6, yy + 24); g.stroke(); } if (f < .12) { g.fillStyle = '#d0503c'; g.beginPath(); g.arc(0, yy, 4.6, 0, 7); g.fill(); } g.globalAlpha = 1;
  }
  g.restore();
}
function tick(now) {
  const dt = Math.max(.001, Math.min(.04, (now - clock) / 1000 || .016)); clock = now; phase += dt * 6.283 * 5.4;
  const m = getComputedStyle($('world')).transform; lift = m === 'none' ? 0 : +m.split(',')[5].replace(')', '') / u;
  const b = pose(now); ctx.clearRect(0, 0, 390, H);
  if (b) Bird.draw(ctx, im, b);
  if (roll && (b || roll.at === 'hook')) { swingRoll(b, dt); hang(ctx, roll); }
  last = b; requestAnimationFrame(tick);
}

/* ---------- 쪽지 ---------- */
let bag = [], cur = 0;
const store = { get() { try { return JSON.parse(localStorage.getItem('bok.bag')); } catch (e) { return null; } }, set(v) { try { localStorage.setItem('bok.bag', JSON.stringify(v)); } catch (e) { /* 저장 안 됨 */ } } };
function draw() {                                                               // 40장이 다 나올 때까지 겹치지 않게
  bag = store.get(); if (!Array.isArray(bag) || !bag.length || bag.some(i => !N[i])) { bag = N.map((_, i) => i); for (let i = bag.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [bag[i], bag[j]] = [bag[j], bag[i]]; } }
  const i = bag.pop(); store.set(bag); return i;
}
const title = i => N[i][0].replace('/', ' '), lines = i => N[i][1].split('|');
function fill(i) { cur = i; $('name').textContent = title(i); $('text').replaceChildren(...lines(i).map(l => { const s = document.createElement('span'); s.textContent = l + ' '; return s; })); }
const next = () => { fill(draw()); paint(); };
const opened = () => new Promise(r => { roll.open = r; });

/* ---------- 순서 ---------- */
let busy = true;
$('words').onclick = async () => {
  if (busy) return; busy = true; card.classList.add('open'); $('words').blur();
  next();
  if (calm) { card.classList.add('part'); mode = 'perch'; roll = Object.assign(fresh(), { at: 'hook', u: 1, tie: 1, drop: 1 }); await wait(60); }
  else { setTimeout(() => card.classList.add('part'), 1000); await depart(onCover()); await wait(500); await arrive(); if (roll.u < 1) await opened(); await wait(900); }
  $('cover').style.visibility = 'hidden';
  card.classList.add('greet'); await wait(calm ? 60 : 1700); card.classList.add('ready'); busy = false;
};
const lock = v => { busy = v; $('send').disabled = $('again').disabled = $('top').disabled = v; };
$('again').onclick = async () => {
  if (busy) return; if (maker && !mine) return making(); lock(true); $('msg').textContent = '';
  if (calm) next(); else { await leave(); next(); await wait(250); await arrive(); if (roll.u < 1) await opened(); await wait(300); }
  lock(false);
};

/* ---------- 보내는 사람 ---------- */
// 이름은 주소의 # 뒤에만 담음. 이 부분은 서버로 전송되지 않음
const enc = t => btoa(String.fromCharCode(...new TextEncoder().encode(t))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const dec = t => { try { return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))); } catch (e) { return ''; } };
const clean = (t, max) => [...t.normalize('NFC').replace(/[^\p{L}\p{M} ·.]/gu, '').replace(/\s+/g, ' ').trim().replace(/\s*(드림|올림)$/, '')].slice(0, max).join('').trim();
const now = new Date(), year = now.getFullYear() + (now.getMonth() >= 10 ? 1 : 0), ganji = '갑을병정무기경신임계'[(year - 4) % 10] + '자축인묘진사오미신유술해'[(year - 4) % 12] + '년';
// 이름 칸에 직함까지 적었으면 한 번만 씀
const cut = (n, j) => { if (j && n.endsWith(j)) return n.slice(0, -j.length).trim(); const w = n.split(' '); return w.length > 1 && w[w.length - 1].length > 1 && j.endsWith(w[w.length - 1]) ? w.slice(0, -1).join(' ') : n; };
const join = (n, j) => { n = clean(n, 12); j = clean(j, 10); return (n = cut(n, j)) && [n, j]; };
const text = p => p.filter(Boolean).join(' ');
const got = join(...(dec(location.hash.slice(1)) + '\t').split('\t')), maker = !got; let who = got || [], mine = false;   // mine: 내 복 뽑기
const foot = () => mine ? '내게 온 새해 복' : text(who) + ' 드림';
const nameSize = t => { ctx.font = '33px "Song Myung"'; return Math.min(33, 33 * 350 / ctx.measureText(t || foot()).width); };
function sign() {
  $('send').textContent = !maker || mine ? '그림 저장' : '링크 보내기'; $('again').textContent = !maker || mine ? '한 장 더' : '이름 고치기'; $('top').hidden = !mine;
  const b = $('words').querySelector('b'), top = document.createElement('span'); top.textContent = text(who) + '의'; top.style.fontSize = Math.min(1, nameSize(text(who) + '의  ') / 33) + 'em'; b.replaceChildren(top, document.createElement('br'), '새해 인사');
  $('year').textContent = `${year}년 ${ganji}`; $('from').textContent = foot(); $('from').style.setProperty('--fs', nameSize());
}
function making(to = 'making') {                                                             // 이름 적는 첫 화면으로
  card.className = to; $('cover').style.visibility = ''; $('msg').textContent = ''; act = null; roll = null; mode = 'cover'; busy = false;
}
const link = () => (window.HOME || location.href.split('#')[0]) + '#' + enc(who.join('\t'));
function need() { who = join($('who').value, $('job').value); $('tip').textContent = who ? '' : '보내는 분 이름을 적어 주세요.'; if (!who) $('who').focus(); return who; }
async function pass(say) {
  const u = link(); say('');
  if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ title: '새해 福 많이 받으세요', text: `${text(who)}의 새해 인사입니다.`, url: u }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(u); say('링크를 복사했습니다. 대화창에 붙여 넣으세요.'); } catch (e) { const t = $('copy').querySelector('textarea'); t.value = u; $('copy').showModal(); t.select(); }
}
$('make').onsubmit = e => { e.preventDefault(); if (need()) { $('who').blur(); pass(t => { $('tip').textContent = t; }); } };
$('try').onclick = () => { if (!need() || busy) return; $('who').blur(); mine = false; sign(); card.className = 'got'; };
$('mine').onclick = () => { if (busy) return; mine = true; sign(); card.className = ''; $('words').onclick(); };
$('give').onclick = () => { card.className = 'making'; $('who').focus({ preventScroll: true }); };
$('home').onclick = () => { card.className = 'home'; }; $('top').onclick = () => { if (!busy) making('home'); };
$('who').onchange = () => { const p = join($('who').value, $('job').value); $('who').value = p ? p[0] : ''; };
$('who').oninput = $('job').oninput = () => { $('tip').textContent = ''; };
if (window.visualViewport) { const lift = () => { const f = $('make'); f.style.transform = ''; card.classList.remove('lift'); if (!typing()) return; const over = f.getBoundingClientRect().bottom - visualViewport.height - visualViewport.offsetTop; card.classList.toggle('lift', over > 0); if (over > 0) f.style.transform = `translateY(${-over - 8}px)`; }; visualViewport.addEventListener('resize', lift); for (const id of ['who', 'job']) $(id).addEventListener('blur', () => { setTimeout(lift, 50); setTimeout(size, 300); }); }
$('copy').querySelector('button').onclick = () => $('copy').close();
addEventListener('hashchange', () => location.reload());

/* ---------- 카드 그림 ---------- */
async function picture() {
  const Q = 112, h = 660, Z = 1080 / 390, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 1080; c.height = Math.round(h * Z); g.scale(Z, Z); g.imageSmoothingQuality = 'high';
  const base = h - Q, sh = 390 * im.scene.height / im.scene.width; g.drawImage(im.scene, 0, base - sh + 60, 390, sh);
  const by = 124; g.drawImage(im.branch, 0, by - 80, 390, 390 * im.branch.height / im.branch.width);
  const bird = rest({ x: X, y: by + 3, k: K, face: -1 }); Bird.draw(g, im, bird); hang(g, Object.assign(fresh(), { x: hook()[0], y: by - 1, u: 1, tie: 1 }));
  const T = (t, x, y, f, col) => { g.font = f; g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(t, x, y + parseFloat(f) * (/Song/.test(f) ? .365 : .39)); }, song = n => `${n}px "Song Myung"`, dodum = n => `${n}px "Gowun Dodum"`;
  g.fillStyle = '#11483c'; g.fillRect(0, base, 390, Q); g.fillStyle = '#fbdc92'; g.fillRect(0, base, 390, 3);
  T(`${year}년 ${ganji}`, 195, base + 32, dodum(16), '#fff'); T(foot(), 195, base + 70, song(nameSize()), '#fbdc92');
  return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('blob')), 'image/png'));
}
let url;
$('send').onclick = async () => {
  if (busy) return; $('msg').textContent = ''; if (maker && !mine) return pass(t => { $('msg').textContent = t; });
  try {
    const b = await picture(), f = new File([b], '새해인사.png', { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(b);
    if (matchMedia('(pointer: coarse)').matches) { $('shot').querySelector('img').src = url; $('shot').showModal(); } else { const a = document.createElement('a'); a.href = url; a.download = f.name; a.click(); }
  } catch (e) { console.error(e); $('msg').textContent = '그림을 만들지 못했어요. 화면을 캡처해 주세요.'; }
};
$('shot').querySelector('button').onclick = () => $('shot').close();
addEventListener('resize', size); size();
Promise.all([...['sit', 'fly', 'paper', 'scene', 'cover', 'branch'].map(k => load(src(k)).then(i => { im[k] = i; })), document.fonts.load('30px "Song Myung"', '새' + text(who)), document.fonts.load('20px "Gowun Dodum"', '새')]).then(() => { busy = false; if (maker) making('home'); else { sign(); card.className = 'got'; } requestAnimationFrame(tick); window.READY = { picture, fill, width: () => N.map((_, i) => { fill(i); ctx.font = '30px "Song Myung"'; let w = ctx.measureText(title(i)).width; ctx.font = '21px "Gowun Dodum"'; for (const l of lines(i)) w = Math.max(w, ctx.measureText(l).width); return w / SW; }) }; });
})();
