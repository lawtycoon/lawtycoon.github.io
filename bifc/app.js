{
const $ = id => document.getElementById(id);
const KEY = 'bifc-maps-1';
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const COLORS = ['#ff4f3e', '#ffc53d', '#2e9a50', '#2b7fe0', '#9a6bff', '#16324f', '#ffffff'];
const SVGNS = 'http://www.w3.org/2000/svg';
const copy = o => JSON.parse(JSON.stringify(o));

// ---- 저장한 지도 ----
// 지도 하나: {id, fav, own, seen:{bifc,money,영상 번호}, ok:{어른이 확인한 줄}, items:[{i,t,k,x,y,s,m}], ink:[{c,w,d}], go, step, prize}
// t: start 출발, chest 보물상자, place 장소, deco 스티커
let maps = [], cur = null, view = 'home';
try { maps = JSON.parse(localStorage.getItem(KEY)) || []; } catch { }
let past = [], tab = 'place', sel = null, pen = COLORS[0], rub = false, moving = false;
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(maps)); } catch { } };
const mark = () => { past.push(copy({ items: cur.items, ink: cur.ink })); if (past.length > 60) past.shift(); };

// ---- 그림 ----
const inkSvg = (list, tag = '') => list.map((s, i) => `<path ${tag && `data-ink="${i}"`} d="${s.d}" fill="none" stroke="${s.c}" stroke-width="${s.w}" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
const favArt = m => m.fav === 'own' ? inkSvg(m.own) : CHARS[m.fav].d;
const mission = (m, it) => {
  const a = PLACES[it.k].m[it.m || 0];
  if (!a) { const [n, text] = CHARS[m.fav] ? CHARS[m.fav].book : ['내 그림 책', '내 그림과 닮은 책을 찾아요']; return { n, text, pic: favArt(m) }; }
  return { n: a[0], text: a[1], pic: MI[a[2]] || CHARS[a[2]].d };
};
// 고를 미션 여섯 가지. 종로문고는 고른 친구의 책이 맨 앞이고, 같은 주제는 두 번 나오지 않는다
const choices = (m, it) => PLACES[it.k].m.map((a, i) => i).filter(i => { const a = PLACES[it.k].m[i]; return !a || a[2] !== m.fav; }).slice(0, 6);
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
  if (it.t === 'start') d = `<ellipse cx="0" cy="0" rx="${z * .5}" ry="${z * .3}" fill="#fff" stroke="${INK}" stroke-width="4"/>` + word(0, 9, '출발', 28 * it.s) + (m.go ? '' : at(0, -z * .74, z, favArt(m)));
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
  if (m.go) { const s = stops(m)[Math.min(m.step, order.length + 1)]; hero = `<g id="walker" transform="translate(${m.step > order.length ? s.x + (s.x > 400 ? -125 : 125) : s.x} ${m.step > order.length ? s.y + 85 : s.y})">${at(0, -84, 104, favArt(m))}</g>`; }
  return `<g>${GROUND}</g><g>${inkSvg(m.ink, 'y')}</g><g>${route}</g>${items}${hero}`;
}

// ---- 화면 ----
function show(v) {
  view = v;
  if (v !== 'board') hush();
  for (const s of ['home', 'pick', 'board']) $(s).hidden = s !== v;
  if (v === 'home') drawHome();
  if (v === 'board') draw();
  if (v === 'board') return unroll($('map'), 850);
  scrollTo(0, 0);
}
function drawHome() {
$('mineOpen').hidden = !maps.length; // 만든 지도는 작게 늘어놓지 않고 '내 지도 보기'에서 크게 보여 준다
  $('maps').classList.toggle('one', maps.length === 1);
  $('maps').innerHTML = maps.map(m => `<div><button class="open" data-open="${m.id}" aria-label="지도 열기"><svg viewBox="0 0 800 1000">${mapSvg(m)}</svg></button><p>${(CHARS[m.fav] || { n: '내 그림' }).n}</p><button class="del" data-del="${m.id}">지우기</button></div>`).join('');
  if (!maps.length) $('mine').close();
}
const FIXED = ['money', 'book']; // 정해진 갈 곳. 이 순서로 간다
const TABS = { place: '찾을 것', deco: '스티커', pen: '그리기' };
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
let pals = false; // 스티커 칸에서 친구 쪽을 보고 있는지
function drawTray() {
  const it = cur.items.find(i => i.i === sel);
  $('tabs').hidden = !!it; $('edit').hidden = !it;
  if (it) { $('del').disabled = it.t === 'start' || it.t === 'chest' || FIXED.includes(it.k) && it.t === 'place'; $('change').disabled = it.t !== 'place'; }
  $('tabs').innerHTML = Object.entries(TABS).map(([k, n]) => `<button data-tab="${k}" aria-pressed="${k === tab}">${n}</button>`).join('');
  const t = $('tray'); t.className = tab;
  const pic = (d, n, x) => `<button ${x}><svg viewBox="0 0 100 100">${d}</svg>${n}</button>`;
  if (tab === 'place') t.innerHTML = cur.items.filter(i => i.t === 'place').map(i => { const q = mission(cur, i); return `<button data-ask="${i.i}"><span><svg viewBox="0 0 100 100">${PLACES[i.k].d}</svg><svg viewBox="0 0 100 100">${q.pic}</svg></span>${PLACES[i.k].n}<b>${q.n}</b></button>`; }).join('');
  if (tab === 'deco') {
    // 스티커는 두 쪽: 보물지도 그림 먼저, 단추를 누르면 친구들
    const keys = pals ? [...Object.keys(CHARS), 'star', 'tree', 'flower'] : ['ship', 'island', 'spot', 'key', 'gem', 'crown', 'coins', 'glass', 'whale', 'octopus', 'gull'];
    if (pals && cur.fav === 'own') keys.splice(-1, 1, 'own');
    t.innerHTML = keys.map(k => { const a = k === 'own' ? { n: '내 그림', d: inkSvg(cur.own) } : CHARS[k] || DECOS[k]; return pic(a.d, '', `class="drag" data-add="deco:${k}" aria-label="${a.n}"`); }).join('') + `<button data-pals class="pals">${pals ? '보물<br>스티커' : '친구<br>스티커'}</button>`;
  }
  if (tab === 'pen') t.innerHTML = COLORS.map((f, i) => `<button data-pen="${f}" class="${!rub && f === pen ? 'on' : ''}" aria-label="크레용 ${i + 1}"><i style="background:${f}"></i></button>`).join('') + `<button data-rub="1" class="${rub ? 'on' : ''}">지우개</button>`;
}

// ---- 탐험 ----
function drawAsk() {
  const ps = cur.items.filter(i => i.t === 'place'), n = cur.step;
  let text, pic, btn = '찾았다!';
  if (n < ps.length) { const a = mission(cur, ps[n]); text = PLACES[ps[n].k].n + (a.text.includes('책에서') ? '의 ' : '에서 ') + a.text; pic = a.pic; }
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

// ---- 화폐전시관 미리 보기 ----
// ---- 한 장짜리 소개 (BIFC, 화폐전시관) ----
// 한 문장씩 줄을 바꾸고, | 로 나눈 덩어리 안에서는 줄이 끊기지 않는다
const lines = (...a) => a.map(s => `<span class="line">${s.split('|').map(t => `<span>${t}</span>`).join(' ')}</span>`).join(' ');
const video = (id, t, s) => `<a class="video" href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener"><svg viewBox="0 0 60 44"><rect width="60" height="44" rx="11" fill="#ff4f3e"/><path d="M24 12l18 10-18 10z" fill="#fff"/></svg><span>${t}<small>${s}</small></span></a>`;
// BIFC에 있는 기관: 줄을 누르면 영상이 열린다. 6살에게 읽어 줄 쉬운 말로 쓴다. 법 조문 원문은 어른 안내에 있다
const WHO = [
  ['g-4_WHlKVOo', 'HUG', '주택도시보증공사', '집 구할 때 낸 돈을 지켜 줘요.|집 짓는 일도 도와요.', '30초'],
  ['scahmduF8o4', 'HF', '한국주택금융공사', '집 살 돈을 빌려줘요.|집을 맡긴 어르신께 생활비도 드려요.', '30초'],
  ['lhvag7ms0Ak', '한국거래소', '', '주식을 사고파는 시장이에요.|주식은 회사를 나눈 조각이에요.', '8분'],
  ['kp1bCMJ5zx4', '한국예탁결제원', '', '주식을 안전하게 맡아 줘요.|사고판 돈도 잘 오가게 해요.', '30초'],
  ['Z6tutezBqG0', '캠코', '한국자산관리공사', '빚이 많은 사람과 회사를 도와요.|나라의 땅과 건물을 관리해요.', '30초'],
  ['g3Tp2Dh5k8c', '해양금융종합센터', '', '큰 배를 만들 돈을 빌려줘요.|배를 살 때도 도와줘요.', '1분'],
];
const play = t => `<span class="len"><svg viewBox="0 0 60 44"><rect width="60" height="44" rx="11" fill="#ff4f3e"/><path d="M24 12l18 10-18 10z" fill="#fff"/></svg><i>${t}</i></span>`;
const who = WHO.map(([id, n, full, d, t]) => `<a class="video" href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener">${play(t)}<span class="tell"><b>${n}</b>${full ? ` <em>${full}</em>` : ''}<small>${lines(d)}</small></span></a>`).join('');
// 여섯 곳을 다 보지 않아도 된다: 마음에 드는 세 곳이면 충분
const ENOUGH = 3, whoSeen = s => WHO.filter(([id]) => s && s[id]).length;
function markWho() { const s = view === 'board' ? cur.seen : seen; $('tourV').querySelectorAll('.video').forEach((a, i) => { if (s && s[WHO[i][0]]) { a.classList.add('on'); a.querySelector('i').textContent = '봤어요'; } }); }
const TOURS = {
  bifc: { six: 1, pic: '', t: 'BIFC 탐험하기', p: `<a class="intro" href="https://www.youtube.com/watch?v=te-7zLekgRE" target="_blank" rel="noopener">${play('30초')}<span class="tell">${lines('<b>63층</b> 높은 건물이에요.', '<b>금융 관련 기관</b>이 모였어요.')}</span><img src="tower.webp" alt=""></a><span class="three"><b>금융</b>은 돈을 맡아 주고 빌려주는 일이에요.</span><span class="three">마음에 드는 <b>세 곳</b>만 골라 봐요.</span>`, x: who },
  money: { pic: '<img src="money.webp" alt="옛날 돈과 요즘 돈">', t: '화폐전시관엔 뭐가 있을까?', p: lines('화폐는 <b>돈</b>이라는 뜻이에요.', '옛날 돈, 다른 나라 돈,|<b>부산이 그려진 돈</b>이 있어요.', '진짜 돈에 숨은|<b>비밀 그림</b>도 찾아봐요.'), x: video('WE13_hyKxPo', '누가 내 돈에 구멍을 냈어?', '우리나라 첫 돈 (재정경제부)') + video('BeRwr2sWxQ8', '화폐의 역사 대탐험!', '쌀에서 종이돈까지 (한국은행)') },
};
const readTour = () => say([...($('tour').classList.contains('six') ? $('tour').querySelectorAll('#tourT,.tell,.three') : [$('tourT'), $('tourP')])].map(e => e.textContent).join('. '));
function openTour(k) {
  const a = TOURS[k]; $('tour').classList.toggle('six', !!a.six); $('tourPic').innerHTML = a.pic; $('tourT').textContent = a.t; $('tourP').innerHTML = a.p; $('tourV').innerHTML = a.x; if (a.six) markWho();
  $('tour').showModal(); readTour(); saw(k);
}
$('tourNext').onclick = () => $('tour').close();
$('about').onclick = () => openTour('bifc');
$('peek').onclick = $('missionSee').onclick = () => openTour('money');
$('tour').addEventListener('close', hush);

// ---- 출발 전 체크리스트 (어른이 직접 눌러 확인한다. 앱은 해 본 기록만 옆에 알려 준다) ----
// 첫 화면에서 본 것은 SEEN 에 모았다가, 다음에 만들거나 여는 지도에 옮겨 적는다 (아이마다 따로 세려고)
const SEEN = 'bifc-seen-1'; let seen = {};
try { seen = JSON.parse(localStorage.getItem(SEEN)) || {}; } catch { }
const keepSeen = () => { try { localStorage.setItem(SEEN, JSON.stringify(seen)); } catch { } };
function saw(k) { if (view === 'board') { (cur.seen = cur.seen || {})[k] = 1; keep(); } else { seen[k] = 1; keepSeen(); } if ($('check').open) drawCheck(); }
function takeSeen(m) { if (!m.seen && maps.includes(m)) for (const i of m.items) i.p = 1; m.seen = { ...m.seen, ...seen }; seen = {}; keepSeen(); keep(); }
$('tourV').addEventListener('click', e => { const a = e.target.closest('.video'); if (!a) return; if ($('tour').classList.contains('six')) { saw(WHO[[...$('tourV').children].indexOf(a)][0]); markWho(); } });
const unpicked = m => m.items.find(i => i.t === 'place' && !i.p);
// 소개 가운데 아직 안 본 것 (BIFC 기관 세 곳, 화폐전시관)
const toSee = m => [whoSeen(m.seen) < ENOUGH && [`BIFC 기관 ${ENOUGH - whoSeen(m.seen)}곳`, 'bifc'], !m.seen.money && ['화폐전시관', 'money']].filter(Boolean);
const CHECKS = [
  ['소개와 영상 보기', m => !toSee(m).length, '보러 가기', () => openTour(toSee(cur)[0][1]), m => `남은 것: ${toSee(m).map(x => x[0]).join(', ')}`],
  ['찾을 것 고르기', m => !unpicked(m), '하러 가기', function next() { const it = unpicked(cur); if (it) askMission(it, next); else drawCheck(); }],
  ['지도 꾸미기', m => m.ink.length || m.items.some(i => i.t === 'deco'), '하러 가기', () => { $('check').close(); tab = 'deco'; sel = null; draw(); }],
];
function drawCheck() {
  const ok = cur.ok = cur.ok || {}, left = CHECKS.filter(c => !ok[c[0]]).length;
  $('checkL').innerHTML = CHECKS.map(([n, did, go, , note], i) => { const d = did(cur), on = ok[n]; return `<li class="${on ? 'ok' : ''}"><button class="tick" data-ok="${i}" role="checkbox" aria-checked="${!!on}"><svg viewBox="0 0 40 40"><rect x="4" y="4" width="32" height="32" rx="8"/>${on ? '<path d="M11 21l7 7 12-15"/>' : ''}</svg><span>${n}<small>${d ? '앱에서 했어요' : note ? note(cur) : '앱에서 아직 안 했어요'}</small></span></button>${d ? '' : `<button data-go="${i}">${go}</button>`}</li>`; }).join('');
$('checkPrint').className = left ? '' : 'go';
}
$('checkL').onclick = e => {
  const t = e.target.closest('[data-ok]'), b = e.target.closest('[data-go]');
  if (t) { const k = t.dataset.ok, n = CHECKS[k][0]; cur.ok[n] = cur.ok[n] ? 0 : 1; keep(); drawCheck(); document.querySelector(`[data-ok="${k}"]`).focus(); }
  if (b) CHECKS[b.dataset.go][3]();
};
$('checkPrint').onclick = async () => { const b = $('checkPrint'); b.disabled = true; b.textContent = '만드는 중…'; await snapshot(); b.disabled = false; b.textContent = '종이로 뽑기'; $('check').close(); };
$('checkGo').onclick = () => { $('check').close(); cur.go = true; cur.step = 0; cur.prize = null; sel = null; keep(); draw(); };

// ---- 두루마리처럼 펼쳐지는 지도 ----
function unroll(el, ms = 1100) {
  if (calm || !el.animate) return 0;
  const r = el.getBoundingClientRect(), mid = r.left + r.width / 2, ease = 'cubic-bezier(.5,.05,.2,1)';
  el.animate([{ clipPath: 'inset(0 49% 0 49%)' }, { clipPath: 'inset(0 0% 0 0%)' }], { duration: ms, easing: ease });
  for (const side of [-1, 1]) {
    const d = document.createElement('div'); d.className = 'roll'; d.style.cssText = `top:${Math.max(-6, r.top - 6)}px;height:${Math.min(innerHeight + 12, r.height + 12)}px;left:${mid - 15}px`; document.body.append(d);
    const end = side * (r.width / 2 - 8);
    d.animate([{ transform: 'translateX(0) scaleX(1.25)', opacity: 1 }, { transform: `translateX(${end}px) scaleX(.55)`, opacity: 1, offset: .86, easing: 'linear' }, { transform: `translateX(${end}px) scaleX(.2)`, opacity: 0 }], { duration: ms * 1.16, easing: ease }).onfinish = () => d.remove();
  }
  return ms;
}

// ---- 읽어 주기 ----
const voice = window.speechSynthesis; let speaking = false;
$('say').hidden = !voice;
function hush() { if (voice) voice.cancel(); }
function speak() {
  const t = cur && cur.go ? $('askText').textContent : { place: '무엇을 찾을지 골라요', deco: '스티커를 눌러 지도를 꾸며요', pen: '크레용으로 지도에 그림을 그려요' }[tab];
  say(t);
}
function say(t) { if (!speaking || !voice) return; voice.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'ko-KR'; u.rate = .9; voice.speak(u); }
function toggleSay() { speaking = !speaking; for (const b of [$('say'), $('tourSay')]) { b.setAttribute('aria-pressed', speaking); b.textContent = speaking ? '그만 읽어' : '읽어 줘'; } if (!speaking) hush(); else if ($('tour').open) readTour(); else speak(); }
$('say').onclick = $('tourSay').onclick = toggleSay; $('tourSay').hidden = !voice;

// ---- 놓고, 끌고, 그리기 ----
const svgPt = e => { const q = $('map').getScreenCTM().inverse(), z = new DOMPoint(e.clientX, e.clientY).matrixTransform(q); return [z.x, z.y]; };
const clampX = x => Math.max(75, Math.min(725, Math.round(x))), clampY = y => Math.max(85, Math.min(915, Math.round(y)));
const SPOTS = [[230, 650], [400, 855], [330, 130], [670, 880], [110, 330], [690, 310], [110, 560], [430, 260], [420, 440], [110, 700], [690, 640], [230, 300], [420, 130], [400, 680]]; // 나침반, 길, BIFC몰을 피한다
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
  $('missionT').textContent = it.k === 'book' ? '종로문고에서\n어떤 책을 찾을까?' : `${PLACES[it.k].n}에서\n뭘 찾을까?`;
  $('missionC').innerHTML = choices(cur, it).map(i => { const q = mission(cur, { k: it.k, m: i }); return `<button data-m="${i}"><svg viewBox="0 0 100 100">${q.pic}</svg>${q.n}</button>`; }).join('');
  $('missionC').onclick = e => { const b = e.target.closest('[data-m]'); if (!b) return; it.m = +b.dataset.m; it.p = 1; keep(); $('mission').close(); draw(); if (then) then(); };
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
  if (e.target.closest('[data-pals]')) { pals = !pals; drawTray(); return; }
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.ask) return askMission(cur.items.find(i => i.i === d.ask));
  if (d.add) return placed(add(d.add, ...freeSpot()));
  if (d.pen) { pen = d.pen; rub = false; }
  if (d.rub) rub = true;
  keep(); draw();
};
$('tabs').onclick = e => { const b = e.target.closest('[data-tab]'); if (b) { tab = b.dataset.tab; sel = null; draw(); if (speaking) speak(); } };

addEventListener('dragstart', e => e.preventDefault()); // 그림이 통째로 끌려 나오지 않게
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
const embedded = !!window.claude; let saver = null, png = null, pdf = null;
if (embedded) Promise.resolve(window.claude.use && window.claude.use('downloads')).then(d => { saver = d; $('shotSave').hidden = $('shotPdf').hidden = !d; }).catch(() => { });
$('shotSave').hidden = embedded; $('shotPdf').hidden = embedded;
let fontData = null;
async function getFont() {
  if (fontData === null) fontData = (await Promise.all([['jua.woff2', 'U+AC00-D7A3'], ['jua-basic.woff2', 'U+20-7E']].map(a => oneFont(...a)))).join('');
  return fontData;
}
async function oneFont(url, range) {
  try { const b = await (await fetch(url)).blob(), data = await new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = no; f.readAsDataURL(b); }); return `@font-face{font-family:Jua;src:url(${data.replace(/^data:[^;]*/, 'data:font/woff2')});unicode-range:${range}}`; } catch { return ''; }
}
// 지도를 아래부터 차례로 캔버스에 옮긴다. 사파리는 SVG 속 그림을 빼먹어서, 그림은 직접 그리고 글자와 선만 SVG로 그린다.
async function paintMap(m, x) {
  const f = await getFont(), svg = document.createElementNS(SVGNS, 'svg');
  for (const [k, v] of [['viewBox', '0 0 800 1000'], ['width', 1600], ['height', 2000]]) svg.setAttribute(k, v);
  svg.style.cssText = 'position:fixed;left:-9999px;top:0;width:1600px;height:2000px;max-width:none'; svg.innerHTML = mapSvg(m); document.body.append(svg);
  const all = [...svg.querySelectorAll('image,path,circle,ellipse,rect,text,line')], runs = [];
  for (const e of all) {
    if (e.localName === 'image') { const q = e.getCTM(), n = a => +e.getAttribute(a); runs.push({ src: e.getAttribute('href'), q, box: [n('x'), n('y'), n('width'), n('height')] }); }
    else { const l = runs[runs.length - 1]; if (l && l.els) l.els.push(e); else runs.push({ els: [e] }); }
  }
  for (const u of runs) if (u.els) {
    const on = new Set(u.els); for (const e of all) e.style.display = on.has(e) ? '' : 'none';
    const copy = svg.cloneNode(true); copy.removeAttribute('style'); copy.querySelectorAll('image').forEach(e => e.remove());
    const st = document.createElementNS(SVGNS, 'style'); st.textContent = u.els.some(e => e.localName === 'text') ? f : ''; copy.prepend(st);
    u.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(copy));
  }
  svg.remove();
  const imgs = await Promise.all(runs.map(async u => { const i = new Image(); i.src = u.src; await i.decode(); return i; }));
  const go = () => runs.forEach((u, i) => {
    if (u.els) { x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(imgs[i], 0, 0, 1600, 2000); }
    else { x.setTransform(u.q.a, u.q.b, u.q.c, u.q.d, u.q.e, u.q.f); x.drawImage(imgs[i], ...u.box); }
  });
  go(); await new Promise(r => setTimeout(r, 150)); go(); // 사파리는 첫 번에 글꼴을 빼먹는다
}
// A4 한 장 (1860 x 2631 = 210 x 297mm): 제목, 이름 칸, 지도, 찾을 것과 스티커 칸
async function paintA4(map, m) {
  await Promise.all([document.fonts.load('96px "Yeon Sung"', '내가 만드는 보물지도'), document.fonts.load('44px Jua', '이름 화폐전시관')]);
  const c = document.createElement('canvas'); c.width = 1860; c.height = 2631; const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, 1860, 2631); x.fillStyle = INK; x.strokeStyle = '#b8935f'; x.textBaseline = 'alphabetic';
  x.font = '112px "Yeon Sung",Jua'; x.textAlign = 'left'; x.fillText('내가 만드는 보물지도', 130, 220);
  x.font = '46px Jua'; x.textAlign = 'right'; x.fillText('이름', 1290, 218); x.lineWidth = 4; x.beginPath(); x.moveTo(1315, 226); x.lineTo(1730, 226); x.stroke();
  x.drawImage(map, 130, 270, 1600, 2000);
  m.items.filter(i => i.t === 'place').forEach((it, n) => {
    const q = mission(m, it), l = 130 + n * 810, y = 2315; x.textAlign = 'left';
    x.lineWidth = 5; x.setLineDash([16, 12]); x.beginPath(); x.roundRect ? x.roundRect(l + 3, y, 180, 180, 26) : x.rect(l + 3, y, 180, 180); x.stroke(); x.setLineDash([]);
    x.font = '50px Jua'; x.fillText(`${n + 1}. ${PLACES[it.k].n}`, l + 210, y + 78); x.font = '36px Jua'; x.fillText(q.text, l + 210, y + 138, 580);
  });
  return c;
}
// 그림 한 장을 담은 A4 PDF
async function toPdf(c) {
  const jpg = new Uint8Array(await (await new Promise(r => c.toBlob(r, 'image/jpeg', .92))).arrayBuffer());
  const enc = t => new TextEncoder().encode(t), parts = [], at = []; let n = 0;
  const put = b => { const u = typeof b === 'string' ? enc(b) : b; parts.push(u); n += u.length; }, obj = (i, ...b) => { at[i] = n; put(`${i} 0 obj\n`); b.forEach(put); put('\nendobj\n'); };
  const draw = 'q 595.28 0 0 841.89 0 0 cm /M Do Q';
  put('%PDF-1.4\n'); obj(1, '<</Type/Catalog/Pages 2 0 R>>'); obj(2, '<</Type/Pages/Kids[3 0 R]/Count 1>>');
  obj(3, '<</Type/Page/Parent 2 0 R/MediaBox[0 0 595.28 841.89]/Resources<</XObject<</M 4 0 R>>>>/Contents 5 0 R>>');
  obj(4, `<</Type/XObject/Subtype/Image/Width ${c.width}/Height ${c.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpg.length}>>stream\n`, jpg, '\nendstream');
  obj(5, `<</Length ${draw.length}>>stream\n${draw}\nendstream`);
  const x = n; put('xref\n0 6\n0000000000 65535 f \n' + at.slice(1).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('') + `trailer\n<</Size 6/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
  return new Blob(parts, { type: 'application/pdf' });
}
async function snapshot() {
  try {
    const c = document.createElement('canvas'); c.width = 1600; c.height = 2000;
    await paintMap(cur, c.getContext('2d'));
    png = await new Promise(r => c.toBlob(r, 'image/png'));
    const a4 = await paintA4(c, cur); pdf = await toPdf(a4); $('shotImg').src = a4.toDataURL('image/jpeg', .85);
    $('shotMsg').textContent = '종이에 뽑을 때는 A4 PDF로 저장하세요.';
  } catch { png = pdf = null; $('shotImg').removeAttribute('src'); $('shotMsg').textContent = '그림 파일을 만들지 못했어요. 화면을 캡처해 주세요.'; }
  $('shotSave').disabled = !png; $('shotPdf').disabled = !pdf; $('shot').showModal();
}
$('save').onclick = snapshot;
async function saveFile(filename, data) {
  try {
    if (saver) { await saver.save({ filename, data }); $('shotMsg').textContent = '저장했어요!'; }
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); }
  } catch (e) {
    const code = e && e.code;
    $('shotMsg').textContent = code === 'declined' ? '저장하지 않았어요.' : code === 'rate_limited' ? '조금 뒤에 다시 눌러 주세요.' : '이 앱에서는 저장할 수 없어요. 인터넷 브라우저나 컴퓨터에서 열어 저장해 주세요.';
  }
}
$('shotPdf').onclick = () => saveFile('내-보물지도-A4.pdf', pdf);
$('shotSave').onclick = () => saveFile('내-보물지도.png', png);

// ---- 처음, 고르기 ----
$('favs').innerHTML = Object.entries(CHARS).map(([k, a]) => `<button data-f="${k}"><svg viewBox="0 0 100 100">${a.d}</svg>${a.n}</button>`).join('');
const fresh = (fav, own = null) => ({ id: Date.now().toString(36), fav, own, ink: [], go: false, step: 0, prize: null, items: [{ i: 'start', t: 'start', x: 210, y: 850, s: 1 }, { i: 'money', t: 'place', k: 'money', x: 570, y: 680, s: 1, m: 0 }, { i: 'book', t: 'place', k: 'book', x: 250, y: 430, s: 1, m: 0 }, { i: 'chest', t: 'chest', x: 570, y: 190, s: 1 }] });
const begin = m => { takeSeen(m); cur = m; maps.unshift(m); past = []; sel = null; tab = 'place'; keep(); const wait = show('board'), [a, b] = m.items.filter(i => i.t === 'place'), ask = () => cur === m && view === 'board' && askMission(a, () => askMission(b)); wait ? setTimeout(ask, wait + 100) : ask(); };
$('favs').onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; begin(fresh(b.dataset.f)); };
$('mineOpen').onclick = () => $('mine').showModal();
$('new').onclick = () => show('pick');
$('pickBack').onclick = $('toHome').onclick = () => show('home');
$('next').onclick = () => {
  if (!cur.go && !cur.items.some(i => i.t === 'place')) { tab = 'place'; sel = null; draw(); $('tray').animate && !calm && $('tray').animate([{ transform: 'scale(1)' }, { transform: 'scale(1.06)' }, { transform: 'scale(1)' }], 400); return; }
  if (!cur.go) { sel = null; draw(); drawCheck(); $('check').showModal(); return; }
  cur.go = false; sel = null; keep(); draw();
};
let doomed = null;
$('maps').onclick = e => {
  const o = e.target.closest('[data-open]'), d = e.target.closest('[data-del]');
  if (o) { $('mine').close(); cur = maps.find(m => m.id === o.dataset.open); takeSeen(cur); past = []; sel = null; tab = 'place'; show('board'); }
  if (d) { doomed = d.dataset.del; $('sure').showModal(); }
};
$('sureOk').onclick = () => { maps = maps.filter(m => m.id !== doomed); keep(); $('sure').close(); drawHome(); };
$('adult').onclick = () => $('guide').showModal();
// 닫기(X)가 없는 창에는 오른쪽 위에 똑같은 X를 넣는다
document.querySelectorAll('dialog').forEach(d => { if (d.querySelector('.x,#tourX')) return; const b = $('tourX').cloneNode(true); b.removeAttribute('id'); b.className = 'x stay'; d.prepend(b); });
document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => b.closest('dialog').close());

// 첫 화면 그림: 길 끝에서 보물상자가 열리며 빛난다
const spark = (x, y, q, d) => `<path class="spark" style="animation-delay:${d}s" d="M${x} ${y - q}q${q * .14} ${q * .86} ${q} ${q}q${-q * .86} ${q * .14} ${-q} ${q}q${-q * .14} ${-q * .86} ${-q} ${-q}q${q * .86} ${-q * .14} ${q} ${-q}z" fill="#f6c64a" stroke="#b9822f" stroke-width="3"/>`;
$('hero').innerHTML = `<svg viewBox="150 0 900 930" role="img" aria-label="BIFC몰로 가는 보물지도">${pic('b_hero', 0, 0, 1146, 768)}<text x="600" y="495" text-anchor="middle" font-family="Yeon Sung,Jua" font-size="46" letter-spacing="3" fill="#4d3027">BIFC몰</text>
 <g fill="none" stroke-linecap="round" stroke-linejoin="round"><mask id="way" maskUnits="userSpaceOnUse" x="150" y="600" width="900" height="330"><path class="way" pathLength="1" d="M262 868C350 780 420 925 540 896S890 900 882 812 800 762 716 786" stroke="#fff" stroke-width="30"/></mask><path mask="url(#way)" d="M262 868C350 780 420 925 540 896S890 900 882 812 800 762 716 786" stroke="#c8402f" stroke-width="11" stroke-dasharray="22 21"/>
 <radialGradient id="shine"><stop offset=".2" stop-color="#ffe48a" stop-opacity=".95"/><stop offset="1" stop-color="#ffe48a" stop-opacity="0"/></radialGradient><g class="rays">${[...Array(12)].map((_, i) => `<path d="M600 750L${582} 560h36z" fill="url(#shine)" transform="rotate(${i * 30} 600 750)"/>`).join('')}<circle cx="600" cy="750" r="130" fill="url(#shine)"/></g>
 <g class="goal"><g class="shut">${pic('x_shut', 488, 640, 224, 224)}</g><g class="open">${pic('x_open', 488, 640, 224, 224)}</g></g>
 ${[[462, 690, 26, 0], [742, 668, 32, .5], [600, 606, 24, .9], [440, 780, 16, 1.2], [778, 734, 15, .2]].map(a => spark(...a)).join('')}<circle cx="240" cy="888" r="17" fill="#fff6e0" stroke="#c8402f" stroke-width="9"/>
 <g stroke="#5f86a8" stroke-width="5" opacity=".75"><path d="M392 800q12-14 24 0t24 0 24 0M960 872q12-14 24 0t24 0M700 906q12-14 24 0t24 0 24 0M200 790q12-14 24 0t24 0"/></g></g>
 <g transform="translate(934 150)" stroke="#8a5a2e" stroke-width="4" stroke-linejoin="round"><circle r="62" fill="none"/><circle r="52" fill="none" stroke-width="1.5"/><path d="M0-84L13-13 84 0 13 13 0 84-13 13-84 0-13-13z" fill="#f4dca6"/><path d="M0-84L13-13 0 0zM84 0L13 13 0 0zM0 84L-13 13 0 0zM-84 0L-13-13 0 0z" fill="#c8402f" stroke-width="2"/></g></svg>`;

// 새 판으로 바뀌어도 하던 화면을 이어서 연다
const start = d => {
  if (d && d.maps) { maps = d.maps; cur = maps.find(m => m.id === d.id) || null; }
  show(d && d.view && (d.view !== 'board' || cur) ? d.view : 'home');
};
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => ({ maps, id: cur && cur.id, view }));
show('home');
if (hot && hot.ready) hot.ready(start); else if (hot && hot.data) start(hot.data);
unroll($('home'), 1200);
}
