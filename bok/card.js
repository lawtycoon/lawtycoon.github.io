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
function onCover() { const s = Math.max(390 / 941, (reel < 0 ? H : PH) / 1672); return { x: 195 + (150 + 510 / 1.5 - 470.5) * s, y: (130 + 455 / 1.5) * s, k: s / 1.5 }; }
let lift = P;                                                                   // 배경이 아래로 내려가 있는 만큼
const perch = () => ({ x: X, y: B + 3 + lift * DOWN, k: K, face: -1 });
const rest = o => ({ tilt: 0, face: 1, open: 0, flap: 0, hand: 0, lag: 0, tuck: 0, squash: 0, blink: false, head: 0, tail: 0, sweep: 0, ...o });
let mode = 'cover', act = null, last = null;
const bez = (p, k) => [0, 1].map(i => (1 - k) ** 3 * p[0][i] + 3 * (1 - k) ** 2 * k * p[1][i] + 3 * (1 - k) * k * k * p[2][i] + k ** 3 * p[3][i]);
let phase = 0, clock = 0, reel = -1;                                             // reel: 연하장을 찍는 동안의 시각(0 이상이면 찍는 중)
const clk = () => reel < 0 ? performance.now() : reel;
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
  const t0 = clk(), jump = .34, dur = 1.25; let done; const end = new Promise(r => { done = r; });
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
  const t0 = clk(), dur = 2.1; let done; const end = new Promise(r => { done = r; });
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
  const t0 = clk(); let done; const end = new Promise(r => { done = r; }); roll.up = true;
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
  if (reel >= 0) { requestAnimationFrame(tick); return; }
  const dt = Math.max(.001, Math.min(.04, (now - clock) / 1000 || .016)); clock = now; phase += dt * 6.283 * 5.4;
  const m = getComputedStyle($('world')).transform; lift = m === 'none' ? 0 : +m.split(',')[5].replace(')', '') / u;
  const b = pose(now); ctx.clearRect(0, 0, 390, H);
  if (b) Bird.draw(ctx, im, b);
  if (roll && (b || roll.at === 'hook')) { swingRoll(b, dt); hang(ctx, roll); }
  last = b; requestAnimationFrame(tick);
}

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

/* ---------- 쪽지 ---------- */
let bag = [], cur = 0;
const store = { get() { try { return JSON.parse(localStorage.getItem('bok.bag')); } catch (e) { return null; } }, set(v) { try { localStorage.setItem('bok.bag', JSON.stringify(v)); } catch (e) { /* 저장 안 됨 */ } } };
function draw() {                                                               // 40장이 다 나올 때까지 겹치지 않게
  bag = store.get(); if (!Array.isArray(bag) || !bag.length || bag.some(i => !N[i])) { bag = N.map((_, i) => i); for (let i = bag.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [bag[i], bag[j]] = [bag[j], bag[i]]; } }
  const i = bag.pop(); store.set(bag); return i;
}
const title = i => N[i][0].replace('/', ' '), lines = i => N[i][1].split('|');
function fill(i) { cur = i; $('name').textContent = title(i); $('text').replaceChildren(...lines(i).map(l => { const s = document.createElement('span'); s.textContent = l + ' '; return s; })); }
const next = i => { fill(N[i] ? i : draw()); paint(); };
const opened = () => new Promise(r => { roll.open = r; });

/* ---------- 순서 ---------- */
let busy = true;
async function begin(i) {                                                        // i: 다른 브라우저에서 이어 온 글. 있으면 날아오는 장면을 건너뜀
  if (busy) return; busy = true; card.className = mine ? 'open' : 'open giving';
  next(i);
  if (calm || N[i]) { card.classList.add('part'); mode = 'perch'; roll = Object.assign(fresh(), { at: 'hook', u: 1, tie: 1, drop: 1 }); await wait(60); }
  else { setTimeout(() => card.classList.add('part'), 1000); await depart(onCover()); await wait(500); await arrive(); if (roll.u < 1) await opened(); await wait(900); }
  $('cover').style.visibility = 'hidden';
  card.classList.add('greet'); if (!mine) { card.classList.add('ready'); busy = false; return; }
  await wait(calm || N[i] ? 60 : 1700); card.classList.add('ready'); busy = false;
}
const lock = v => { busy = v; for (const k of ['send', 'again', 'top', 'swap', 'go', 'home']) $(k).disabled = v; };
$('again').onclick = async () => {
  if (busy) return; lock(true); $('msg').textContent = '';
  if (calm) next(); else { await leave(); next(); await wait(250); await arrive(); if (roll.u < 1) await opened(); await wait(300); }
  lock(false);
};

/* ---------- 보내는 사람 ---------- */
const clean = (t, max) => [...t.normalize('NFC').replace(/[^\p{L}\p{M} ·.]/gu, '').replace(/\s+/g, ' ').trim().replace(/\s*(드림|올림)$/, '')].slice(0, max).join('').trim();
const now = new Date(), year = now.getFullYear() + (now.getMonth() >= 10 ? 1 : 0), ganji = '갑을병정무기경신임계'[(year - 4) % 10] + '자축인묘진사오미신유술해'[(year - 4) % 12] + '년';
// 이름 칸에 직함까지 적었으면 한 번만 씀
const cut = (n, j) => { if (j && n.endsWith(j)) return n.slice(0, -j.length).trim(); const w = n.split(' '); return w.length > 1 && w[w.length - 1].length > 1 && j.endsWith(w[w.length - 1]) ? w.slice(0, -1).join(' ') : n; };
const join = (n, j) => { n = clean(n, 12); j = clean(j, 10); return (n = cut(n, j)) && [n, j]; };
const text = p => p.filter(Boolean).join(' ');
let who = [], mine = false;                                                     // mine: 내 복 뽑기
const foot = () => mine ? '내게 온 새해 복' : text(who) + ' 드림';
const nameSize = t => { ctx.font = '33px "Song Myung"'; return Math.min(33, 33 * 350 / ctx.measureText(t || foot()).width); };
function sign() { $('year').textContent = `${year}년 ${ganji}`; $('from').textContent = foot(); $('from').style.setProperty('--fs', nameSize()); }
function home() {                                                               // 첫 화면으로
  card.className = 'home'; $('cover').style.visibility = ''; $('msg').textContent = ''; act = null; roll = null; mode = 'cover'; busy = false;
}
function need() { const p = join($('who').value, $('job').value); who = p || []; $('tip').textContent = p ? '' : '보내는 분 이름을 적어 주세요.'; if (!p) $('who').focus(); return p; }
$('write').onsubmit = e => { e.preventDefault(); if (busy || !need()) return; $('who').value = who[0]; document.activeElement.blur(); make(cur); };
$('swap').onclick = async () => {                                               // 족자를 말아 올렸다가 다른 글로 다시 펼침
  if (busy) return; lock(true); $('tip').textContent = '';
  if (calm) next(); else { roll.up = true; roll.v = 0; while (roll.u > 0) await wait(30); next(); roll.up = false; roll.v = 0; roll.free = true; await opened(); await wait(250); }
  lock(false);
};
$('mine').onclick = () => { if (busy) return; mine = true; sign(); begin(); };
$('give').onclick = () => { if (busy) return; mine = false; begin(); };
$('home').onclick = $('top').onclick = () => { if (!busy) home(); };
$('who').onchange = () => { const p = join($('who').value, $('job').value); $('who').value = p ? p[0] : ''; };
$('who').oninput = $('job').oninput = () => { $('tip').textContent = ''; };
if (window.visualViewport) { const lift = () => { const f = $('write'); f.style.transform = ''; card.classList.remove('lift'); if (!typing()) return; const over = f.getBoundingClientRect().bottom - visualViewport.height - visualViewport.offsetTop; card.classList.toggle('lift', over > 0); if (over > 0) f.style.transform = `translateY(${-over - 8}px)`; }; visualViewport.addEventListener('resize', lift); for (const id of ['who', 'job']) $(id).addEventListener('blur', () => { setTimeout(lift, 50); setTimeout(size, 300); }); }

/* ---------- 카드 그림 ---------- */
const PH = 660, PQ = 112, PB = 124;                                             // 카드 높이, 아래 판 높이, 가지 높이
function board(w) {                                                             // 새와 족자를 뺀 바탕
  const Z = w / 390, c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }); c.width = w; c.height = Math.round(PH * Z); g.scale(Z, Z); g.imageSmoothingQuality = 'high';
  const base = PH - PQ, sh = 390 * im.scene.height / im.scene.width; g.drawImage(im.scene, 0, base - sh + 60, 390, sh); g.drawImage(im.branch, 0, PB - 80, 390, 390 * im.branch.height / im.branch.width);
  const T = (t, y, z, k, f, col) => { g.font = `${z}px ${f}`; g.fillStyle = col; g.textAlign = 'center'; g.fillText(t, 195, y + z * k); };
  g.fillStyle = '#11483c'; g.fillRect(0, base, 390, PQ); g.fillStyle = '#fbdc92'; g.fillRect(0, base, 390, 3);
  T(`${year}년 ${ganji}`, base + 32, 16, .39, '"Gowun Dodum"', '#fff'); T(foot(), base + 70, nameSize(), .365, '"Song Myung"', '#fbdc92'); return [c, g];
}
function studio(f) { const was = [B, lift, act, roll, mode, phase, clock]; B = PB; lift = 0; const back = () => { [B, lift, act, roll, mode, phase, clock] = was; }; return [f(), back]; }
async function picture() {
  const [c, g] = board(1080), [, back] = studio(() => { Bird.draw(g, im, rest(perch())); hang(g, Object.assign(fresh(), { x: hook()[0], y: B - 1, u: 1, tie: 1 })); }); back();
  return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('blob')), 'image/png'));
}
const breathe = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); });
// 연하장의 첫 장면: 새가 앉은 매화 아래 한지에 인사말과 보내는 사람을 적은 연하장 겉면. 대화방에서 멈춰 보일 때 이 그림이 보임
function front(w) {
  const Z = w / 390, c = document.createElement('canvas'), g = c.getContext('2d'), z = 42; c.width = w; c.height = Math.round(PH * Z); g.scale(Z, Z); g.imageSmoothingQuality = 'high';
  g.drawImage(im.cover, 0, 0, im.cover.width, im.cover.width * PH / 390, 0, 0, 390, PH); g.textBaseline = 'alphabetic';
  const X0 = 38, Y0 = 262, CW = 314, CH = 262, edge = (d, k, col, lw) => {              // 모서리를 안으로 꺾은 테두리
    const a = X0 + d, b = Y0 + d, e = X0 + CW - d, f = Y0 + CH - d; g.beginPath(); [[a + k, b], [e - k, b], [e - k, b + k], [e, b + k], [e, f - k], [e - k, f - k], [e - k, f], [a + k, f], [a + k, f - k], [a, f - k], [a, b + k], [a + k, b + k]].forEach(p => g.lineTo(...p)); g.closePath(); g.strokeStyle = col; g.lineWidth = lw; g.stroke();
  };
  g.save(); g.shadowColor = 'rgba(0,20,12,.45)'; g.shadowBlur = 14 * Z; g.shadowOffsetY = 5 * Z; g.fillStyle = '#fcf4e2'; g.fillRect(X0, Y0, CW, CH); g.restore();
  g.drawImage(im.paper, 0, 0, im.paper.width, Math.min(im.paper.height, im.paper.width * CH / CW), X0, Y0, CW, CH); edge(9, 9, '#c39a4a', 1.6); edge(14, 9, '#dcc48e', .8);
  const mid = (t, y, f, col) => { g.font = f; g.fillStyle = col; g.textAlign = 'center'; g.fillText(t, 195, y); };
  mid(`${year}년 ${ganji}`, Y0 + 50, '17px "Gowun Dodum"', '#7a6136');
  g.font = `${z}px "Song Myung"`; g.fillStyle = '#0f2a34'; g.textAlign = 'left';
  const a = g.measureText('새해 ').width, bw = z * 1.36 * 920 / 960, x = 195 - (a + bw) / 2, y = Y0 + 112; g.fillText('새해 ', x, y);
  g.save(); g.translate(x + a, y + z * .24 - z * 1.36); g.scale(z * 1.36 / 960, z * 1.36 / 960); g.translate(-60, 60); g.transform(1, 0, 0, -1, 0, 840); g.fillStyle = '#cf3320'; g.fill(new Path2D($('make').querySelector('h1 svg path').getAttribute('d'))); g.restore();
  mid('많이 받으세요', y + 54, `${z}px "Song Myung"`, '#0f2a34');
  g.fillStyle = '#c39a4a'; g.fillRect(177, Y0 + 189, 36, 1.2); mid(foot(), Y0 + 225, `${Math.min(25, nameSize() * 256 / 350)}px "Song Myung"`, '#1d5a4a'); return c;
}
// 첫 장면의 새가 날아오르고 문이 열린 뒤, 새가 족자를 물고 와 거는 장면을 한 장씩 찍어 GIF로. 바탕은 한 번만 적고 달라진 점만 덧적음
async function shoot(onProgress) {
  const W = 540, STEP = 50, UP = 1000, COME = 2650, LAST = COME + 5300, [bg, bgx] = board(W), lid = front(W), HH = bg.height, n = W * HH, still = bgx.getImageData(0, 0, W, HH).data, c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }); c.width = W; c.height = HH; g.imageSmoothingQuality = 'high';
  const { GIFEncoder, quantize } = Gifenc, back = studio(() => {})[1], eyes = { ...look }; let stage = 0;   // stage 0: 첫 장면, 1: 날아오름, 2: 족자를 물고 옴
  const take = () => {
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(bg, 0, 0); const k = soft(span(reel, UP + 850, COME + 50));
    if (k < 1) { const h = W / 2, d = h * Math.cos(k * Math.PI / 2); g.drawImage(lid, 0, 0, h, HH, 0, 0, d, HH); g.drawImage(lid, h, 0, h, HH, W - d, 0, d, HH); }
    g.scale(W / 390, W / 390); if (last) Bird.draw(g, im, last); if (roll) hang(g, roll); return g.getImageData(0, 0, W, HH).data;
  };
  const start = () => { reel = 0; clock = 0; phase = 0; stage = 0; act = roll = null; last = rest(onCover()); look.from = look.to = 0; };
  const step = ms => {
    for (let k = 0; k < 4; k++) {
      if (stage === 0 && reel >= UP) { stage = 1; depart(onCover()); } if (stage === 1 && reel >= COME) { stage = 2; arrive(); }
      reel += ms / 4; phase += ms / 4000 * 6.283 * 4.4; look.next = look.flick = look.blink = 1e12; if (stage) last = pose(reel); if (roll) swingRoll(last, ms / 4000);
    }
  };
  try {
    start(); const mix = []; const add = (d, s, y0, y1) => { for (let i = y0 * W; i < y1 * W; i += s) mix.push(d[i * 4], d[i * 4 + 1], d[i * 4 + 2], 255); };   // 여러 장면에서 고루 골라 색 255가지를 정함
    const shut = take(); add(shut, 19, 0, HH); add(still, 23, 0, HH); while (reel < LAST) { step(STEP); if (reel === COME + 1500 || reel === COME + 2100) add(take(), 5, 60 * W / 390 | 0, 200 * W / 390 | 0); } add(take(), 7, 0, HH);
    const pal = quantize(new Uint8ClampedArray(mix), 255, { format: 'rgb565' }); while (pal.length < 256) pal.push([0, 0, 0]);
    const memo = new Int16Array(1 << 18).fill(-1), near = (r, q, b) => { const key = (r >> 2) << 12 | (q >> 2) << 6 | b >> 2; if (memo[key] >= 0) return memo[key]; let m = 0, e = 1e9; for (let i = 0; i < 255; i++) { const p = pal[i], v = 2 * (p[0] - r) ** 2 + 4 * (p[1] - q) ** 2 + 3 * (p[2] - b) ** 2; if (v < e) { e = v; m = i; } } return memo[key] = m; };
    const cl = v => v < 0 ? 0 : v > 255 ? 255 : v, grain = src => {                // 멈춰 있는 그림은 점을 섞어 색 띠가 안 보이게
      const out = new Uint8Array(n), er = new Float32Array((W + 2) * 6);
      for (let y = 0; y < HH; y++) { const a = (y & 1) * (W + 2) * 3, z = (W + 2) * 3 - a; er.fill(0, z, z + (W + 2) * 3); for (let x = 0; x < W; x++) { const i = y * W + x, o = a + (x + 1) * 3, d = z + (x + 1) * 3, v = [0, 1, 2].map(k => cl(src[i * 4 + k] + er[o + k])), m = near(v[0] | 0, v[1] | 0, v[2] | 0); out[i] = m; for (let k = 0; k < 3; k++) { const e = Math.max(-24, Math.min(24, v[k] - pal[m][k])); er[o + 3 + k] += e * .4375; er[d - 3 + k] += e * .1875; er[d + k] += e * .3125; er[d + 3 + k] += e * .0625; } } } return out;
    };
    const bare = lid.getContext('2d').getImageData(0, 0, W, HH).data, sets = [[shut, grain(shut)], [bare, grain(bare)], [still, grain(still)]];
    const gif = GIFEncoder(), seen = new Uint8Array(n); start(); let first = true, held = 0, wait = null;
    const flush = () => { if (wait) gif.writeFrame(wait.px, W, HH, { ...(wait.first ? { palette: pal } : {}), delay: held, transparent: !wait.first, transparentIndex: 255, dispose: 1, repeat: 0 }); };
    for (let t = 0; t < LAST; t += STEP) {
      if (t) step(STEP); const d = take(), px = new Uint8Array(n), use = reel > COME + 50 ? [sets[2]] : reel < UP + 900 ? [sets[0], sets[1]] : [sets[2], sets[1]]; let same = !first;
      for (let i = 0, k = 0; i < n; i++, k += 4) {
        let v = -1; for (const [s, q] of use) if (Math.abs(d[k] - s[k]) + Math.abs(d[k + 1] - s[k + 1]) + Math.abs(d[k + 2] - s[k + 2]) < 9) { v = q[i]; break; } if (v < 0) v = near(d[k], d[k + 1], d[k + 2]);
        if (!first && v === seen[i]) px[i] = 255; else { px[i] = seen[i] = v; same = false; }
      }
      if (!same) { flush(); wait = { px, first }; held = 0; first = false; } held += STEP; onProgress(t / LAST); await breathe();
    }
    held += 5000; flush(); gif.finish(); return new Blob([gif.bytes()], { type: 'image/gif' });
  } finally { reel = -1; back(); Object.assign(look, eyes, { at: 0, next: 0, flick: 0, blink: performance.now() + 900 }); }
}

/* ---------- 연하장 보내기 ---------- */
let file = null, url;
const page = id => { for (const k of ['busy', 'done']) $(k).hidden = k !== id; };
async function make(i) {
  busy = true; $('bar').value = 0; $('kept').textContent = ''; page('busy'); next(i);
  try {
    const b = await shoot(k => { $('bar').value = k; }); file = new File([b], `${year} 새해인사 ${text(who)}.gif`, { type: 'image/gif' });
    if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(file); $('film').src = url; $('film').alt = `완성된 움직이는 연하장. ${title(cur)}. ${lines(cur).join(' ')} ${foot()}`;
    let can = false; try { can = !!navigator.canShare && navigator.canShare({ files: [file] }); } catch (e) { /* 저장만 */ } $('pass').hidden = !can; page('done');
  } catch (e) { console.error(e); page(''); $('tip').textContent = '연하장을 만들지 못했습니다. 크롬이나 사파리로 열어 주세요.'; }
  busy = false;
}
async function keep(f, still) {
  if (KAKAO) { goOut(still ? { go: 'mine', i: cur } : { go: 'card', i: cur, n: who[0], j: who[1] }); return ''; }
  if (still && !ANDROID && matchMedia('(pointer: coarse)').matches) { $('shot').querySelector('img').src = URL.createObjectURL(f); $('shot').showModal(); return ''; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); return still ? '저장했습니다.' : '저장이 안 되면 그림을 길게 눌러 주세요.';
}
$('keep').onclick = async () => { $('kept').textContent = await keep(file); };
$('pass').onclick = async () => { try { await navigator.share({ files: [file] }); } catch (e) { if (e.name !== 'AbortError') { $('pass').hidden = true; $('kept').textContent = '저장한 뒤 대화창에서 사진으로 보내 주세요.'; } } };
$('other').onclick = () => make(); $('edit').onclick = () => page(''); $('end').onclick = () => { page(''); home(); };
$('send').onclick = async () => {
  if (busy) return; $('msg').textContent = '';
  try {
    const b = await picture(), f = new File([b], '새해인사.png', { type: 'image/png' });
    if (!KAKAO && !ANDROID && navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    $('msg').textContent = await keep(f, true);
  } catch (e) { console.error(e); $('msg').textContent = '그림을 만들지 못했어요. 화면을 캡처해 주세요.'; }
};
$('shot').querySelector('button').onclick = () => $('shot').close();
function resume() {                                                             // 카카오톡에서 넘어왔으면 하던 데서 이어 함
  const go = handed.get('go'), i = /^\d+$/.test(handed.get('i') || '') ? +handed.get('i') : -1;
  if (go === 'mine' && N[i]) { mine = true; sign(); begin(i); }
  if (go === 'card') { const p = join(handed.get('n') || '', handed.get('j') || ''); if (!p) return; who = p; $('who').value = p[0]; $('job').value = p[1]; mine = false; $('bar').value = 0; page('busy'); begin(N[i] ? i : 0).then(() => make(i)); }
}
addEventListener('resize', size); size();
Promise.all([...['sit', 'fly', 'paper', 'scene', 'cover', 'branch'].map(k => load(src(k)).then(i => { im[k] = i; })), document.fonts.load('30px "Song Myung"', '새'), document.fonts.load('20px "Gowun Dodum"', '새')]).then(() => { sign(); home(); requestAnimationFrame(tick); resume(); window.READY = { picture, fill, width: () => N.map((_, i) => { fill(i); ctx.font = '30px "Song Myung"'; let w = ctx.measureText(title(i)).width; ctx.font = '21px "Gowun Dodum"'; for (const l of lines(i)) w = Math.max(w, ctx.measureText(l).width); return w / SW; }) }; });
})();
