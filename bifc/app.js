{
const $ = id => document.getElementById(id);
const KEY = 'bifc-maps-1';
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const COLORS = ['#ff4f3e', '#ffc53d', '#2e9a50', '#2b7fe0', '#9a6bff', '#16324f', '#ffffff'];
const SVGNS = 'http://www.w3.org/2000/svg';
const copy = o => JSON.parse(JSON.stringify(o));

// ---- 저장한 지도 ----
// 지도 하나: {id, fav, own, back, items:[{i,t,k,x,y,s,m}], ink:[{c,w,d}], go, step, prize}
// t: start 출발, chest 보물상자, place 장소, deco 스티커
let maps = [], cur = null, view = 'home';
try { maps = JSON.parse(localStorage.getItem(KEY)) || []; } catch { }
let past = [], tab = 'place', sel = null, pen = COLORS[0], rub = false, moving = false;
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(maps)); } catch { } };
const mark = () => { past.push(copy({ items: cur.items, ink: cur.ink, back: cur.back })); if (past.length > 60) past.shift(); };

// ---- 그림 ----
const inkSvg = (list, tag = '') => list.map((s, i) => `<path ${tag && `data-ink="${i}"`} d="${s.d}" fill="none" stroke="${s.c}" stroke-width="${s.w}" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
const favArt = m => m.fav === 'own' ? inkSvg(m.own) : CHARS[m.fav].d;
const favBook = m => m.fav === 'own' ? '내 그림과 닮은 책' : CHARS[m.fav].book;
const mission = (m, it) => { const a = PLACES[it.k].m[it.m || 0]; return { n: a[0], text: a[1] || favBook(m) + '을 찾아요', pic: a[2] === 'fav' ? favArt(m) : MI[a[2]] }; };
const at = (x, y, size, d) => `<g transform="translate(${x - size / 2} ${y - size / 2}) scale(${size / 100})">${d}</g>`;
const SIZE = { start: 110, chest: 150, place: 165, deco: 105 };
const word = (x, y, t, size = 30) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Jua,sans-serif" font-size="${size}" fill="${INK}" stroke="#fff" stroke-width="9" stroke-linejoin="round" paint-order="stroke">${t}</text>`;

const stops = m => [m.items.find(i => i.t === 'start'), ...m.items.filter(i => i.t === 'place'), m.items.find(i => i.t === 'chest')];
// 정류장 사이를 부드러운 곡선으로 잇는다
function legs(m) {
  const s = stops(m), q = [s[0], ...s, s[s.length - 1]], out = [];
  for (let i = 1; i < q.length - 2; i++) {
    const [a, b, c2, d] = [q[i - 1], q[i], q[i + 1], q[i + 2]];
    out.push(`M${b.x} ${b.y}C${b.x + (c2.x - a.x) / 6} ${b.y + (c2.y - a.y) / 6} ${c2.x - (d.x - b.x) / 6} ${c2.y - (d.y - b.y) / 6} ${c2.x} ${c2.y}`);
  }
  return out;
}
function itemSvg(m, it, no) {
  const z = SIZE[it.t] * it.s, done = m.go && no <= m.step;
  let d = '';
  if (it.t === 'start') d = `<ellipse cx="0" cy="0" rx="${z * .5}" ry="${z * .3}" fill="#fff" stroke="${INK}" stroke-width="4"/>` + word(0, 9, '출발', 28 * it.s) + (m.go ? '' : at(0, -z * .5, z, favArt(m)));
  if (it.t === 'chest') d = at(0, 0, z, chest(m.go && m.step > m.items.filter(i => i.t === 'place').length)) + word(0, z * .62, '보물', 32 * it.s) + (m.prize ? at(0, -z * .72, z * .8, inkSvg(m.prize)) : '');
  if (it.t === 'deco') d = at(0, 0, z, it.k === 'own' ? inkSvg(m.own) : (CHARS[it.k] || DECOS[it.k]).d);
  if (it.t === 'place') {
    d = at(0, 0, z, PLACES[it.k].d) + word(0, z * .66, PLACES[it.k].n, 31 * it.s) +
      `<circle cx="${-z * .46}" cy="${-z * .42}" r="${z * .15}" fill="#ff4f3e" stroke="#fff" stroke-width="5"/><text x="${-z * .46}" y="${-z * .42 + z * .065}" text-anchor="middle" font-family="Jua,sans-serif" font-size="${z * .19}" fill="#fff">${no}</text>` +
      `<circle cx="${z * .46}" cy="${-z * .36}" r="${z * .23}" fill="#fff" stroke="${INK}" stroke-width="4"/>` + at(z * .46, -z * .36, z * .31, mission(m, it).pic) +
      (done ? `<g transform="rotate(-14)"><circle r="${z * .4}" fill="#ffffffcc" stroke="#ff4f3e" stroke-width="9"/><text y="${z * .075}" text-anchor="middle" font-family="Jua,sans-serif" font-size="${z * .21}" fill="#ff4f3e">찾았다!</text></g>` : '');
  }
  const ring = `<circle class="ring" r="${z * .72}" fill="none" stroke="#fff" stroke-width="7" stroke-dasharray="16 12"/>`;
  const label = { start: '출발', chest: '보물상자' }[it.t] || (PLACES[it.k] || CHARS[it.k] || DECOS[it.k] || { n: '내 그림' }).n;
  return { d, ring, label };
}
function mapSvg(m, edit) {
  const order = m.items.filter(i => i.t === 'place');
  const route = legs(m).map((d, i) => `<path d="${d}" fill="none" stroke="#fff" stroke-width="18" stroke-linecap="round" opacity=".85"/><path class="leg" d="${d}" fill="none" stroke="${m.go && i < m.step ? '#ff4f3e' : INK}" stroke-width="9" stroke-linecap="round" stroke-dasharray="2 24"/>`).join('');
  const rank = { deco: 0, start: 1, place: 1, chest: 1 };
  const items = [...m.items].sort((a, b) => rank[a.t] - rank[b.t]).map(it => {
    const a = itemSvg(m, it, order.indexOf(it) + 1);
    return `<g class="it${edit && sel === it.i ? ' sel' : ''}" ${edit ? `data-i="${it.i}" tabindex="0" role="button" aria-label="${a.label}"` : ''} transform="translate(${it.x} ${it.y})">${edit ? a.ring : ''}${a.d}</g>`;
  }).join('');
  let hero = '';
  if (m.go) { const s = stops(m)[Math.min(m.step, order.length + 1)]; hero = `<g id="walker" transform="translate(${m.step > order.length ? s.x + (s.x > 400 ? -125 : 125) : s.x} ${m.step > order.length ? s.y + 85 : s.y})">${at(0, -62, 104, favArt(m))}</g>`; }
  return `<g>${BACKS[m.back].d}</g><g>${inkSvg(m.ink, 'y')}</g><g>${route}</g>${items}${hero}`;
}

// ---- 화면 ----
function show(v) {
  view = v;
  if (v !== 'board') hush();
  for (const s of ['home', 'pick', 'board']) $(s).hidden = s !== v;
  if (v === 'home') drawHome();
  if (v === 'board') draw();
  scrollTo(0, 0);
}
function drawHome() {
  $('maps').innerHTML = maps.map(m => `<div><button class="open" data-open="${m.id}" aria-label="지도 열기"><svg viewBox="0 0 800 1000">${mapSvg(m)}</svg></button><button class="del" data-del="${m.id}" aria-label="지도 지우기"><svg viewBox="0 0 40 40" width="22" style="margin:auto"><path d="M9 9l22 22M31 9L9 31" stroke="${INK}" stroke-width="6" stroke-linecap="round"/></svg></button></div>`).join('');
}
const FIXED = ['money', 'book']; // 정해진 갈 곳. 이 순서로 간다
const TABS = { place: '찾을 것', deco: '스티커', pen: '그리기', back: '바탕' };
function draw() {
  const edit = !cur.go;
  $('map').innerHTML = mapSvg(cur, edit);
  $('map').classList.toggle('edit', edit);
  $('make').hidden = !edit; $('play').hidden = edit; $('undo').hidden = !edit;
  $('undo').disabled = !past.length;
  $('next').textContent = edit ? '출발!' : '지도 고치기';
  $('next').className = edit ? 'main' : '';
  if (edit) drawTray(); else drawAsk();
}
function drawTray() {
  const it = cur.items.find(i => i.i === sel);
  $('tabs').hidden = !!it; $('edit').hidden = !it;
  if (it) { $('del').disabled = it.t === 'start' || it.t === 'chest' || FIXED.includes(it.k) && it.t === 'place'; $('change').disabled = it.t !== 'place'; }
  $('tabs').innerHTML = Object.entries(TABS).map(([k, n]) => `<button data-tab="${k}" aria-pressed="${k === tab}">${n}</button>`).join('');
  const t = $('tray'); t.className = tab;
  const pic = (d, n, x) => `<button ${x}><svg viewBox="0 0 100 100">${d}</svg>${n}</button>`;
  if (tab === 'place') t.innerHTML = cur.items.filter(i => i.t === 'place').map(i => { const q = mission(cur, i); return `<button data-ask="${i.i}"><span><svg viewBox="0 0 100 100">${PLACES[i.k].d}</svg><svg viewBox="0 0 100 100">${q.pic}</svg></span>${PLACES[i.k].n}<b>${q.n}</b></button>`; }).join('');
  if (tab === 'deco') {
    const all = { ...CHARS, ...DECOS }; if (cur.fav === 'own') delete all.ship;
    t.innerHTML = (cur.fav === 'own' ? pic(inkSvg(cur.own), '', 'class="drag" data-add="deco:own" aria-label="내 그림"') : '') + Object.entries(all).map(([k, a]) => pic(a.d, '', `class="drag" data-add="deco:${k}" aria-label="${a.n}"`)).join('');
  }
  if (tab === 'back') t.innerHTML = Object.entries(BACKS).map(([k, a]) => `<button data-back="${k}" aria-pressed="${k === cur.back}"><svg viewBox="0 0 800 1000">${a.d}</svg>${a.n}</button>`).join('');
  if (tab === 'pen') t.innerHTML = COLORS.map((f, i) => `<button data-pen="${f}" class="${!rub && f === pen ? 'on' : ''}" aria-label="크레용 ${i + 1}"><i style="background:${f}"></i></button>`).join('') + `<button data-rub="1" class="${rub ? 'on' : ''}">지우개</button>`;
}

// ---- 탐험 ----
function drawAsk() {
  const ps = cur.items.filter(i => i.t === 'place'), n = cur.step;
  let text, pic, btn = '찾았다!';
  if (n < ps.length) { const a = mission(cur, ps[n]); text = `${PLACES[ps[n].k].n}에서 ${a.text}`; pic = a.pic; }
  else if (n === ps.length) { text = '다 찾았어요! 이제 보물상자를 열어요'; pic = chest(); btn = '보물상자 열기'; }
  else { text = '보물지도 완성! 오늘 찾은 것 중에 뭐가 제일 좋았나요?'; pic = cur.prize ? inkSvg(cur.prize) : chest(1); btn = cur.prize ? '지도 저장하기' : '내 보물 그리기'; }
  $('askText').textContent = text; $('askPic').innerHTML = pic; $('found').textContent = btn;
  $('back').disabled = !n || moving; $('found').disabled = moving;
  if (speaking) speak();
}
function walk(i, then) {
  const w = $('walker'), leg = $('map').querySelectorAll('.leg')[i];
  if (calm || !w || !leg) return then();
  moving = true; $('found').disabled = $('back').disabled = true;
  const len = leg.getTotalLength(), me = cur, t0 = performance.now(), T = Math.min(1900, 500 + len * 2.2);
  const tick = t => {
    if (cur !== me || view !== 'board' || !me.go) { moving = false; return; }
    const q = Math.min(1, Math.max(0, (t - t0) / T)), e = q * q * (3 - 2 * q), a = leg.getPointAtLength(len * e);
    w.setAttribute('transform', `translate(${a.x} ${a.y - Math.abs(Math.sin(q * 14)) * 12})`);
    if (q < 1) requestAnimationFrame(tick); else { moving = false; then(); }
  };
  requestAnimationFrame(tick);
}
function party() {
  if (calm) return;
  for (let i = 0; i < 50; i++) { const d = document.createElement('div'); d.className = 'conf'; d.style.cssText = `left:${Math.random() * 100}%;background:${COLORS[i % 5]};animation-delay:${Math.random() * .7}s`; document.body.append(d); setTimeout(() => d.remove(), 3600); }
}
$('found').onclick = () => {
  const n = cur.items.filter(i => i.t === 'place').length;
  if (cur.step > n) return cur.prize ? snapshot() : drawPrize();
  const m = cur;
  // step 은 '찍은 도장 수'. 친구는 도장을 찍으려고 다음 장소까지 걸어간다
  walk(m.step, () => { m.step++; keep(); draw(); if (m.step > n) { party(); setTimeout(() => cur === m && view === 'board' && m.go && !m.prize && m.step > n && !document.querySelector('dialog[open]') && drawPrize(), 1700); } });
};
$('back').onclick = () => { cur.step--; cur.prize = null; keep(); draw(); };
const drawPrize = () => { const m = cur; openPad('내가 찾은 보물을 그려 봐!', s => { m.prize = s; keep(); draw(); }); };

// ---- 화폐박물관 미리 보기 ----
const SEE = [
  ['hole', '옛날 돈', '아주 먼 옛날 사람들이 쓰던 돈이 있어요. 가운데에 구멍이 뻥 뚫린 돈도 있을까요?'],
  ['world', '다른 나라 돈', '다른 나라 사람들은 어떤 돈을 쓸까요? 색깔도 그림도 달라요.'],
  ['busan', '부산이 나오는 돈', '우리 동네 부산의 모습이 담긴 돈을 모아 둔 곳이 있어요.'],
  ['light', '진짜 돈의 비밀', '진짜 돈에는 비밀 그림이 숨어 있어요. 가짜 돈을 찾아내는 놀이도 해 봐요.'],
  ['press', '책갈피 만들기', '기계로 꾹 눌러 동전 무늬 책갈피를 만들어요.'],
];
$('seeList').innerHTML = SEE.map(([k, n, t]) => `<li><svg viewBox="0 0 100 100">${MI[k]}</svg><div><b>${n}</b><p>${t}</p></div></li>`).join('');
$('seePic').innerHTML = PLACES.money.d;
const openSee = () => { $('see').showModal(); $('see').scrollTop = 0; say('화폐박물관에는 뭐가 있을까? ' + SEE.map(a => a[1] + '. ' + a[2]).join(' ')); };
$('peek').onclick = $('missionSee').onclick = openSee;
$('see').addEventListener('close', hush);

// ---- 읽어 주기 ----
const voice = window.speechSynthesis; let speaking = false;
$('say').hidden = !voice;
function hush() { if (voice) voice.cancel(); }
function speak() {
  const t = cur && cur.go ? $('askText').textContent : { place: '무엇을 찾을지 골라요', deco: '스티커를 눌러 지도를 꾸며요', pen: '크레용으로 지도에 그림을 그려요', back: '마음에 드는 바탕을 골라요' }[tab];
  say(t);
}
function say(t) { if (!speaking || !voice) return; voice.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'ko-KR'; u.rate = .9; voice.speak(u); }
$('say').onclick = () => { speaking = !speaking; $('say').setAttribute('aria-pressed', speaking); $('say').textContent = speaking ? '그만 읽어' : '읽어 줘'; speaking ? speak() : hush(); };

// ---- 놓고, 끌고, 그리기 ----
const svgPt = e => { const q = $('map').getScreenCTM().inverse(), z = new DOMPoint(e.clientX, e.clientY).matrixTransform(q); return [z.x, z.y]; };
const clampX = x => Math.max(75, Math.min(725, Math.round(x))), clampY = y => Math.max(85, Math.min(915, Math.round(y)));
const SPOTS = [[230, 660], [560, 720], [560, 470], [240, 400], [250, 170], [420, 290], [400, 560], [620, 330], [130, 540], [420, 850], [660, 600], [130, 290], [420, 130], [640, 880]];
function freeSpot() {
  let best = SPOTS[0], far = -1;
  for (const s of SPOTS) { const d = Math.min(...cur.items.map(i => Math.hypot(i.x - s[0], i.y - s[1]))); if (d > 200) return s; if (d > far) { far = d; best = s; } }
  return best;
}
function add(key, x, y) {
  const [t, k] = key.split(':'); mark();
  const it = { i: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), t, k, x: clampX(x), y: clampY(y), s: 1 };
  if (t === 'place') it.m = 0;
  cur.items.push(it); return it;
}
function askMission(it, then) {
  $('missionSee').hidden = it.k !== 'money';
  $('missionT').textContent = `${PLACES[it.k].n}에서 뭘 할까?`;
  $('missionC').innerHTML = PLACES[it.k].m.map((a, i) => { const q = mission(cur, { k: it.k, m: i }); return `<button data-m="${i}"><svg viewBox="0 0 100 100">${q.pic}</svg>${q.n}</button>`; }).join('');
  $('missionC').onclick = e => { const b = e.target.closest('[data-m]'); if (!b) return; it.m = +b.dataset.m; keep(); $('mission').close(); draw(); if (then) then(); };
  $('mission').showModal(); say($('missionT').textContent);
}
let trayDrag = null;
$('tray').addEventListener('pointerdown', e => {
  const b = e.target.closest('[data-add]'); if (!b || b.disabled) return;
  trayDrag = { key: b.dataset.add, x: e.clientX, y: e.clientY, id: e.pointerId, it: null };
});
addEventListener('pointermove', e => {
  const d = trayDrag; if (!d || e.pointerId !== d.id) return;
  if (!d.it && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 14) return;
  const b = $('map').getBoundingClientRect(), on = e.clientX > b.left && e.clientX < b.right && e.clientY > b.top && e.clientY < b.bottom;
  const [x, y] = svgPt(e);
  if (!d.it) { if (!on) return; d.it = add(d.key, x, y); }
  d.it.x = clampX(x); d.it.y = clampY(y); $('map').innerHTML = mapSvg(cur, true);
});
addEventListener('pointerup', e => {
  const d = trayDrag; if (!d || e.pointerId !== d.id) return; trayDrag = null;
  if (d.it) { d.done = true; placed(d.it); }
  else if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 14) return; // 콕 누르기는 click 에서
});
addEventListener('pointercancel', e => { if (trayDrag && trayDrag.id === e.pointerId) { const it = trayDrag.it; trayDrag = null; if (it) placed(it); } });
const placed = it => { keep(); sel = null; draw(); if (it.t === 'place') askMission(it); };
$('tray').onclick = e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.ask) return askMission(cur.items.find(i => i.i === d.ask));
  if (d.add) return placed(add(d.add, ...freeSpot()));
  if (d.back && d.back !== cur.back) { mark(); cur.back = d.back; }
  if (d.pen) { pen = d.pen; rub = false; }
  if (d.rub) rub = true;
  keep(); draw();
};
$('tabs').onclick = e => { const b = e.target.closest('[data-tab]'); if (b) { tab = b.dataset.tab; sel = null; draw(); if (speaking) speak(); } };

let act = null;
const rubAt = e => { const q = document.elementsFromPoint(e.clientX, e.clientY).find(x => x.dataset && x.dataset.ink); if (!q) return; if (!act.cut) { mark(); act.cut = 1; } cur.ink.splice(+q.dataset.ink, 1); $('map').innerHTML = mapSvg(cur, true); };
$('map').addEventListener('pointerdown', e => {
  if (!cur || cur.go || act) return;
  const [x, y] = svgPt(e); $('map').setPointerCapture(e.pointerId);
  if (tab === 'pen') {
    act = { id: e.pointerId, pen: 1 };
    if (rub) return rubAt(e);
    mark(); const s = { c: pen, w: 13, d: `M${x | 0} ${y | 0}l.1 0` }; cur.ink.push(s);
    act.s = s; act.el = document.createElementNS(SVGNS, 'path');
    for (const [k, v] of Object.entries({ fill: 'none', stroke: s.c, 'stroke-width': s.w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: s.d })) act.el.setAttribute(k, v);
    $('map').append(act.el); return;
  }
  const el = e.target.closest('.it'), it = el && cur.items.find(i => i.i === el.dataset.i);
  if (!it) { if (sel) { sel = null; draw(); } return; }
  act = { id: e.pointerId, it, dx: it.x - x, dy: it.y - y, was: sel, x, y };
});
$('map').addEventListener('pointermove', e => {
  if (!act || act.id !== e.pointerId) return;
  const [x, y] = svgPt(e);
  if (act.pen) { if (rub) return rubAt(e); act.s.d += `L${x | 0} ${y | 0}`; act.el.setAttribute('d', act.s.d); return; }
  if (!act.moved && Math.hypot(x - act.x, y - act.y) < 12) return;
  if (!act.moved) { mark(); act.moved = 1; sel = act.it.i; }
  act.it.x = clampX(x + act.dx); act.it.y = clampY(y + act.dy); $('map').innerHTML = mapSvg(cur, true);
});
const drop = e => {
  if (!act || act.id !== e.pointerId) return; const a = act; act = null;
  if (a.it && !a.moved) sel = a.was === a.it.i ? null : a.it.i;
  if (a.moved) sel = null;
  keep(); draw();
};
$('map').addEventListener('pointerup', drop); $('map').addEventListener('pointercancel', drop);
$('map').addEventListener('keydown', e => {
  const el = e.target.closest('.it'), it = el && !cur.go && cur.items.find(i => i.i === el.dataset.i); if (!it) return;
  const k = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] }[e.key];
  if (k) { mark(); it.x = clampX(it.x + k[0]); it.y = clampY(it.y + k[1]); } else if (e.key === 'Enter' || e.key === ' ') sel = sel === it.i ? null : it.i; else return;
  e.preventDefault(); keep(); draw(); $('map').querySelector(`[data-i="${it.i}"]`).focus();
});
const onSel = f => () => { const it = cur.items.find(i => i.i === sel); if (!it) return; f(it); keep(); draw(); };
$('small').onclick = onSel(it => { mark(); it.s = Math.max(.6, +(it.s - .2).toFixed(1)); });
$('large').onclick = onSel(it => { mark(); it.s = Math.min(1.8, +(it.s + .2).toFixed(1)); });
$('del').onclick = onSel(it => { mark(); cur.items = cur.items.filter(i => i !== it); sel = null; });
$('change').onclick = onSel(it => { mark(); askMission(it); });
$('undo').onclick = () => { const a = past.pop(); if (a) Object.assign(cur, a); sel = null; keep(); draw(); };

// ---- 그림판 (내 친구, 내 보물) ----
let strokes = [], padPen = COLORS[0], padLine = null, padDone = null;
const drawPad = () => { $('pad').innerHTML = inkSvg(strokes); $('padOk').disabled = $('padUndo').disabled = !strokes.length; $('inks').innerHTML = COLORS.slice(0, 6).map((f, i) => `<button data-c="${f}" class="${f === padPen ? 'on' : ''}" style="background:${f}" aria-label="색 ${i + 1}"></button>`).join(''); };
function openPad(title, done) { strokes = []; padDone = done; $('drawT').textContent = title; drawPad(); $('draw').showModal(); say(title); }
const padPt = e => { const z = new DOMPoint(e.clientX, e.clientY).matrixTransform($('pad').getScreenCTM().inverse()); return [z.x, z.y].map(v => Math.max(3, Math.min(97, v)).toFixed(1)).join(' '); };
$('pad').addEventListener('pointerdown', e => { if (padLine) return; $('pad').setPointerCapture(e.pointerId); padLine = { id: e.pointerId, s: { c: padPen, w: 6, d: `M${padPt(e)}l.1 0` } }; strokes.push(padLine.s); drawPad(); });
$('pad').addEventListener('pointermove', e => { if (padLine && padLine.id === e.pointerId) { padLine.s.d += 'L' + padPt(e); $('pad').lastChild.setAttribute('d', padLine.s.d); } });
for (const n of ['pointerup', 'pointercancel']) $('pad').addEventListener(n, e => { if (padLine && padLine.id === e.pointerId) padLine = null; });
$('inks').onclick = e => { const b = e.target.closest('[data-c]'); if (b) { padPen = b.dataset.c; drawPad(); } };
$('padUndo').onclick = () => { strokes.pop(); drawPad(); };
$('padNo').onclick = () => $('draw').close();
$('padOk').onclick = () => { $('draw').close(); padDone(strokes); };

// ---- 그림으로 저장 ----
const embedded = !!window.claude; let saver = null, png = null;
if (embedded) Promise.resolve(window.claude.use && window.claude.use('downloads')).then(d => { saver = d; $('shotSave').hidden = !d; }).catch(() => { });
$('shotSave').hidden = embedded; $('shotPrint').hidden = embedded;
let fontData = null;
async function getFont() {
  if (fontData === null) fontData = (await Promise.all([['jua.woff2', 'U+AC00-D7A3'], ['jua-basic.woff2', 'U+20-7E']].map(a => oneFont(...a)))).join('');
  return fontData;
}
async function oneFont(url, range) {
  try { const b = await (await fetch(url)).blob(), data = await new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = no; f.readAsDataURL(b); }); return `@font-face{font-family:Jua;src:url(${data.replace(/^data:[^;]*/, 'data:font/woff2')});unicode-range:${range}}`; } catch { return ''; }
}
async function snapshot() {
  const m = cur, f = await getFont();
  const s = `<svg xmlns="${SVGNS}" viewBox="0 0 800 1000" width="1600" height="2000"><style>${f}</style>${mapSvg(m)}</svg>`;
  const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
  try {
    await img.decode();
    const c = document.createElement('canvas'); c.width = 1600; c.height = 2000; const x = c.getContext('2d');
    x.drawImage(img, 0, 0); await new Promise(r => setTimeout(r, 150)); x.drawImage(img, 0, 0); // 사파리는 첫 번에 글꼴을 빼먹는다
    png = await new Promise(r => c.toBlob(r, 'image/png'));
    $('shotImg').src = c.toDataURL('image/png');
    $('shotMsg').textContent = '저장 단추가 안 되면 그림을 길게 눌러 저장하세요.';
  } catch { png = null; $('shotImg').src = img.src; $('shotMsg').textContent = '그림 파일을 만들지 못했어요. 화면을 캡처해 주세요.'; }
  $('shotSave').disabled = !png; $('shot').showModal();
}
$('save').onclick = snapshot;
$('shotSave').onclick = async () => {
  const filename = '내-보물지도.png';
  try {
    if (saver) await saver.save({ filename, data: png });
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(png); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); }
  } catch { $('shotMsg').textContent = '저장하지 않았어요. 그림을 길게 눌러 저장할 수도 있어요.'; }
};
$('shotPrint').onclick = () => print();

// ---- 처음, 고르기 ----
$('favs').innerHTML = Object.entries(CHARS).map(([k, a]) => `<button data-f="${k}"><svg viewBox="0 0 100 100">${a.d}</svg>${a.n}</button>`).join('') + `<button data-f="own"><svg viewBox="0 0 100 100">${g(p('M18 82l6-22L68 14l18 18-46 44z', '#ffd84a') + p('M18 82l6-22 16 16z', '#ffe0c7') + p('M58 24l18 18', 'none') + p('M50 90q20-12 40 0', 'none', 'stroke="#ff4f3e" stroke-width="6"'))}</svg>내가 그릴래</button>`;
const fresh = (fav, own = null) => ({ id: Date.now().toString(36), fav, own, back: 'sea', ink: [], go: false, step: 0, prize: null, items: [{ i: 'start', t: 'start', x: 210, y: 850, s: 1 }, { i: 'money', t: 'place', k: 'money', x: 570, y: 680, s: 1, m: 0 }, { i: 'book', t: 'place', k: 'book', x: 250, y: 430, s: 1, m: 0 }, { i: 'chest', t: 'chest', x: 570, y: 190, s: 1 }] });
const begin = m => { cur = m; maps.unshift(m); past = []; sel = null; tab = 'place'; keep(); show('board'); const [a, b] = m.items.filter(i => i.t === 'place'); askMission(a, () => askMission(b)); };
$('favs').onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; if (b.dataset.f === 'own') openPad('좋아하는 걸 그려 봐!', s => begin(fresh('own', s))); else begin(fresh(b.dataset.f)); };
$('new').onclick = () => show('pick');
$('pickBack').onclick = $('toHome').onclick = () => show('home');
$('next').onclick = () => {
  if (!cur.go && !cur.items.some(i => i.t === 'place')) { tab = 'place'; sel = null; draw(); $('tray').animate && !calm && $('tray').animate([{ transform: 'scale(1)' }, { transform: 'scale(1.06)' }, { transform: 'scale(1)' }], 400); return; }
  cur.go = !cur.go; if (cur.go) { cur.step = 0; cur.prize = null; } sel = null; keep(); draw();
};
let doomed = null;
$('maps').onclick = e => {
  const o = e.target.closest('[data-open]'), d = e.target.closest('[data-del]');
  if (o) { cur = maps.find(m => m.id === o.dataset.open); past = []; sel = null; tab = 'place'; show('board'); }
  if (d) { doomed = d.dataset.del; $('sure').showModal(); }
};
$('sureOk').onclick = () => { maps = maps.filter(m => m.id !== doomed); keep(); $('sure').close(); drawHome(); };
$('adult').onclick = () => $('guide').showModal();
document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => b.closest('dialog').close());

// 첫 화면 그림: 섬으로 난 보물길
{
  const sand = (d, f) => `<path d="${d}" fill="${f}"/>`;
  $('hero').innerHTML = `<svg viewBox="0 0 1200 560" preserveAspectRatio="xMidYMax slice" role="img" aria-label="빌딩과 박물관, 서점이 있는 보물섬"><rect width="1200" height="560" fill="#a5e8f2"/><circle cx="900" cy="200" r="50" fill="#ffd84a"/>
  <g fill="#fff" transform="translate(0 90)"><ellipse cx="330" cy="90" rx="80" ry="24"/><ellipse cx="380" cy="72" rx="46" ry="28"/><ellipse cx="1010" cy="180" rx="76" ry="20"/><ellipse cx="960" cy="164" rx="40" ry="24"/></g>
  ${sand('M0 330q160-70 330-20t330-30 540 40v240H0z', '#7ed3e0')}${sand('M0 400h1200v160H0z', '#19b0c8')}${[[60, 440], [1060, 450], [1120, 520], [20, 520]].map(a => wave(...a, '#8fe6ef')).join('')}
  ${sand('M170 480q30-110 310-130 300-40 420 40 110 40 130 90 0 60-430 62T170 480z', '#ffe3a1')}${sand('M250 400q100-70 300-64 240-20 340 66-160 50-330 30-180 26-310-32z', '#a9dd7c')}
  ${at(600, 246, 280, PLACES.tower.d)}${at(385, 315, 180, PLACES.money.d)}${at(800, 325, 170, PLACES.book.d)}${at(290, 372, 80, DECOS.tree.d)}${at(895, 382, 76, DECOS.tree.d)}
  <path d="M470 480C540 400 680 410 750 470" fill="none" stroke="#ff4f3e" stroke-width="10" stroke-linecap="round" stroke-dasharray="2 24"/>
  ${at(410, 475, 124, CHARS.dino.d)}${at(610, 478, 96, CHARS.cat.d)}${at(800, 470, 128, chest(1))}${at(130, 400, 110, DECOS.ship.d)}</svg>`;
}

// 새 판으로 바뀌어도 하던 화면을 이어서 연다
const start = d => {
  if (d && d.maps) { maps = d.maps; cur = maps.find(m => m.id === d.id) || null; }
  show(d && d.view && (d.view !== 'board' || cur) ? d.view : 'home');
};
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => ({ maps, id: cur && cur.id, view }));
show('home');
if (hot && hot.ready) hot.ready(start); else if (hot && hot.data) start(hot.data);
}
