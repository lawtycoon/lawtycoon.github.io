(function () {
'use strict';
const $ = id => document.getElementById(id), N = window.NOTES;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const store = { get(k) { try { return localStorage.getItem('saejeom.' + k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem('saejeom.' + k, v); } catch (e) {} } };
// 11월부터는 다가오는 새해의 쪽지로 보여 줍니다.
const now = new Date(), YEAR = now.getFullYear() + (now.getMonth() >= 10 ? 1 : 0);

/* ---------- 상 위의 쪽지와 새의 솜털 ---------- */
(function () {
  // 배경 그림은 art/scene.html에서 구운 scene.webp입니다.
  let s = '';
  for (let i = 0; i < 110; i++) {
    const u = (i * .618) % 1, v = (i * .382 + i * i * .013) % 1, x = -38 + 80 * u, top = -30 - 12 * u, y = top + (-6 - 10 * Math.max(0, u - .7) * 3 - top) * v;
    s += `<path d="M${x.toFixed(1)} ${y.toFixed(1)}q-4 3.500-${(7 + 4 * v).toFixed(1)} 4" stroke="${i % 3 ? '#7d3113' : '#fbe0b4'}" stroke-width=".65" opacity="${i % 3 ? .45 : .75}"/>`;
  }
  $('down').innerHTML = s;
})();
const SPOTS = [[96, 604, -8], [136, 616, 7], [150, 595, -14], [186, 606, 4], [222, 617, -6], [236, 595, 10], [272, 605, -4], [304, 611, 9]];
const TIES = ['#c8412a', '#e8b53a', '#2f6fa3', '#3e8a55', '#d9789a'];
$('tray').innerHTML = SPOTS.map(([x, y, r], i) =>
  `<g transform="translate(${x} ${y}) rotate(${r})"><use href="#slip"/><path d="M-3-7.500 3-8 5 6.500-1 7z" fill="${TIES[i % 5]}" stroke="#3a2a20" stroke-width=".6"/></g>`).join('');

/* ---------- 새 ---------- */
const HOME = { x: 200, y: 413, s: 1, f: 1 };
let at = { ...HOME };
function place(p) {
  at = p;
  $('bird').setAttribute('transform', `translate(${p.x} ${p.y}) scale(${p.s * p.f} ${p.s})`);
}
function flying(on) {
  $('wing').setAttribute('display', on ? 'none' : ''); $('legs').setAttribute('display', '');
  $('wingNear').setAttribute('display', on ? '' : 'none'); $('wingFar').setAttribute('display', on ? '' : 'none');
  if (!on) $('pose').removeAttribute('transform');
}
// 날개: 어깨-손목-깃 끝. a는 팔, b는 늦게 따라오는 손깃의 각도(라디안, 위가 +)입니다.
function wingShape(x, y, a, b, size, colors) {
  const reach = .72 + .28 * Math.cos((a - b) * 1.1);     // 올릴 때는 살짝 접힘
  const wx = x + 3, wy = y - 38 * size * Math.sin(a);     // 손목
  const tx = wx - 34 - 10 * Math.abs(Math.sin(b)), ty = wy - 74 * size * reach * Math.sin(b); // 깃 끝
  const rx = x - 42, ry = y + 13;                         // 몸 쪽 뒤 가장자리
  const mx = wx - 44, my = wy + 13 + (ty - wy) * .22;     // 날개 뒤 가운데
  const f = v => v.toFixed(1), at = (k, ox, oy) => `${f(wx + (tx - wx) * k + ox)} ${f(wy + (ty - wy) * k + oy)}`;
  let lines = '';
  for (const k of [.2, .36, .52, .68, .84]) lines += `M${at(k * .5, -4, 3)}L${at(k + .06, -25 * (1 - k * .5), 9 * (1 - k))}`;
  return `<path d="M${x + 6} ${y - 3}Q${f(wx + 9)} ${f((y + wy) / 2)} ${f(wx)} ${f(wy)}Q${at(.55, 7, 0)} ${f(tx)} ${f(ty)}` +
    `Q${at(.8, -22, 5)} ${at(.62, -27, 8)}T${f(mx)} ${f(my)}Q${f((mx + rx) / 2 - 5)} ${f((my + ry) / 2)} ${rx} ${ry}Q${x - 12} ${y + 14} ${x + 6} ${y - 3}z" fill="url(#${colors[0]})" stroke="#20292d" stroke-width="1.1" stroke-linejoin="round"/>` +
    `<path d="${lines}M${x - 6} ${y + 4}L${f(mx + 8)} ${f(my)}" stroke="#20292d" stroke-width=".9" stroke-linecap="round" fill="none"/><path d="${lines}" transform="translate(1.500 -1.800)" stroke="${colors[1]}" stroke-width=".7" stroke-linecap="round" fill="none"/>`;
}
const BEAT = 150;                                         // 날갯짓 한 번(밀리초)
function flap(t, power) {
  const p = t / BEAT * 2 * Math.PI, q = p + .35 * Math.sin(p);  // 내려칠 때 더 빠르게
  const a = .16 + .95 * power * Math.cos(q), b = .1 + 1.2 * power * Math.cos(q - .85);
  $('wingNear').innerHTML = wingShape(8, -42, a, b, 1, ['slate', '#cfdde0']);
  $('wingFar').innerHTML = wingShape(17, -46, a, b, .9, ['slate2', '#8fa5ae']);
  return Math.sin(q - .5) * 3 * power;                    // 내려칠 때 몸이 떠오름
}
const wait = ms => new Promise(r => setTimeout(r, calm.matches ? 0 : ms));
function tween(ms, step) {
  if (calm.matches) { step(1, 0); return Promise.resolve(); }
  return new Promise(done => {
    const t0 = performance.now();
    (function tick() {
      const t = performance.now() - t0, k = Math.min(1, t / ms);
      step(k, t); k < 1 ? requestAnimationFrame(tick) : done();
    })();
  });
}
const mix = (a, b, k) => a + (b - a) * Math.max(0, Math.min(1, k));
async function fly(to, ms, lift, hover) {
  const a = { ...at }, dx = to.x - a.x, f = Math.abs(dx) < 4 ? a.f : Math.sign(dx);
  place({ ...a, f });
  // 웅크렸다가 뛰어오르기
  await tween(150, k => { const s = Math.sin(Math.PI * k * .8); $('pose').setAttribute('transform', `translate(0 ${4 * s}) rotate(${-9 * s}) scale(${1 + .05 * s} ${1 - .13 * s})`); });
  flying(true);
  const c1 = [a.x + dx * .08 + f * 12, a.y - lift * 1.5], c2 = [to.x - f * 34, to.y - lift * 1.7];
  const bez = (p, q, r, s, u) => (1 - u) ** 3 * p + 3 * (1 - u) ** 2 * u * q + 3 * (1 - u) * u * u * r + u ** 3 * s;
  let tilt = -9;
  await tween(ms, (k, t) => {
    const e = k < .5 ? 2 * k * k * (1.5 - k) : 1 - 2 * (1 - k) ** 2 * (.5 + k);
    const pos = u => [bez(a.x, c1[0], c2[0], to.x, u), bez(a.y, c1[1], c2[1], to.y, u)];
    const [x, y] = pos(e), [x2, y2] = pos(Math.min(1, e + .02)), [x1, y1] = pos(Math.max(0, e - .02));
    const course = Math.atan2(y2 - y1, Math.abs(x2 - x1) + 3) * 180 / Math.PI;
    const flare = hover ? Math.max(0, (k - .6) / .4) * .45 : Math.max(0, (k - .62) / .38);   // 내려앉기 전 몸 세우기
    const want = mix(Math.max(-22, Math.min(20, course * .45)), hover ? -26 : -38, flare * 1.3);
    tilt += (want - tilt) * .16;
    const settle = hover ? 1 : Math.min(1, (1 - k) / .08);                     // 발이 닿으면 몸을 바로
    const bob = flap(t, mix(1, .72, 1 - Math.abs(k - .45) * 4) * (.35 + .65 * settle));
    place({ x, y, s: a.s + ((to.s || 1) - a.s) * e, f });
    $('pose').setAttribute('transform', `translate(0 ${(bob * settle).toFixed(2)}) rotate(${(tilt * settle).toFixed(2)} 0 -34)`);
    $('legs').setAttribute('display', k < .1 || (!hover && k > .72) ? '' : 'none');
  });
  if (hover) return;
  flying(false);
  await tween(170, k => { const s = Math.sin(Math.PI * k); $('pose').setAttribute('transform', `translate(0 ${2.5 * s}) scale(${1 + .03 * s} ${1 - .08 * s})`); });
}
const bow = (deg, ms) => tween(ms, k => $('pose').setAttribute('transform', `rotate(${deg * Math.sin(Math.PI * k)})`));

/* ---------- 새소리 ---------- */
let audio, on = store.get('mute') !== '1';
$('sound').setAttribute('aria-pressed', on);
$('sound').onclick = () => { on = !on; $('sound').setAttribute('aria-pressed', on); store.set('mute', on ? '0' : '1'); if (on) chirp(); };
function chirp() {
  if (!on) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume();
    [0, .13, .3].forEach((d, i) => {
      const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + d;
      o.frequency.setValueAtTime(i < 2 ? 3100 : 3900, t); o.frequency.exponentialRampToValueAtTime(i < 2 ? 4300 : 2700, t + .09);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.09, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .11);
      o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .13);
    });
  } catch (e) {}
}

/* ---------- 뽑기: 64장을 다 볼 때까지 같은 쪽지가 나오지 않습니다 ---------- */
function draw() {
  let seen = [];
  try { seen = JSON.parse(store.get('seen')) || []; } catch (e) {}
  let left = N.map((_, i) => i).filter(i => !seen.includes(i));
  if (!left.length) { const last = seen[seen.length - 1]; seen = []; left = N.map((_, i) => i).filter(i => i !== last); }
  const i = left[Math.floor(Math.random() * left.length)];
  store.set('seen', JSON.stringify(seen.concat(i)));
  return i;
}
let busy = false, cur = 0;
async function ask() {
  if (busy) return;
  busy = true; $('ask').disabled = true; $('ask').textContent = '새가 고르는 중';
  chirp();
  await bow(-10, 320);
  const k = [0, 1, 6, 7][Math.floor(Math.random() * 4)], [sx, sy] = SPOTS[k], slip = $('tray').children[k];
  const side = sx > at.x ? -1 : 1;                       // 부리가 쪽지에 닿는 자리
  await fly({ x: sx + side * 58, y: sy + 6 }, 1150, 34);
  place({ ...at, f: -side });
  await wait(260); await bow(-side * 6 * at.f, 240); await wait(120);
  const peck = bow(48, 480); await wait(240);
  slip.style.visibility = 'hidden'; $('held').setAttribute('display', '');
  await peck; chirp();
  await fly({ x: 195, y: 440, s: 1.9 }, 1250, 24, true);
  cur = draw(); show(cur, true);
  $('held').setAttribute('display', 'none'); slip.style.visibility = '';
  flying(false); place({ ...HOME });
  busy = false; $('ask').disabled = false; $('ask').textContent = '쪽지 부탁하기';
}
$('ask').onclick = ask;
$('bird').onclick = ask;
$('bird').onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ask(); } };

/* ---------- 쪽지 ---------- */
function show(i, closed) {
  const [name, text, lucky] = N[i];
  $('year').textContent = YEAR + '년';
  $('name').replaceChildren(...name.split('/').map(l => { const s = document.createElement('span'); s.textContent = l; return s; }));
  $('text').textContent = text; $('lucky').textContent = '곁에 두면 좋은 것: ' + lucky; $('msg').textContent = '';
  $('note').classList.toggle('closed', closed); $('sheet').classList.remove('open');
  if (!$('note').open) $('note').showModal();
}
$('folded').onclick = () => { $('note').classList.remove('closed'); $('sheet').classList.add('open'); $('name').focus({ preventScroll: true }); chirp(); };
$('again').onclick = () => { $('note').close(); ask(); };
$('note').addEventListener('close', () => { $('from').hidden = true; $('again').textContent = '한 장 더 부탁하기'; });
$('note').onclick = e => { if (e.target === $('note')) $('note').close(); };
$('about').onclick = () => $('info').showModal();
document.querySelectorAll('.plain button').forEach(b => b.onclick = () => b.closest('dialog').close());

/* ---------- 그림 저장, 보내기 ---------- */
async function picture() {
  await Promise.all([document.fonts.load('80px "Song Myung"', '승'), document.fonts.load('40px "Gowun Dodum"', '새')]);
  const [name, text, lucky] = N[cur], c = document.createElement('canvas'), g = c.getContext('2d');
  c.width = 1080; c.height = 1350;
  const sky = g.createLinearGradient(0, 0, 0, 1350);
  [[0, '#d3e5ea'], [.3, '#eff1e0'], [.6, '#fdeac3'], [1, '#fbb489']].forEach(s => sky.addColorStop(...s));
  g.fillStyle = sky; g.fillRect(0, 0, 1080, 1350);
  g.fillStyle = '#fdf8e8'; g.fillRect(90, 80, 900, 1190);
  g.fillStyle = 'rgba(120,100,50,.1)'; g.fillRect(388, 80, 5, 1190); g.fillRect(688, 80, 5, 1190);
  g.fillStyle = '#c8412a'; g.fillRect(146, 136, 110, 110);
  g.textAlign = 'center'; g.fillStyle = '#fbf7e6'; g.font = '76px "Song Myung"'; g.fillText('승', 201, 217);
  g.fillStyle = '#0f2a33'; g.font = '40px "Gowun Dodum"'; g.fillText(YEAR + '년', 540, 170);
  g.font = '74px "Song Myung"';
  name.split('/').forEach((line, i) => { let y = 250 + i * 90; for (const ch of line) { if (ch === ' ') y += 26; else { g.fillText(ch, 600 - i * 120, y); y += 74; } } });
  g.font = '39px "Gowun Dodum"';
  let y = 900, row = '';
  for (const w of text.split(' ')) { if (row && g.measureText(row + ' ' + w).width > 780) { g.fillText(row, 540, y); y += 60; row = w; } else row = row ? row + ' ' + w : w; }
  g.fillText(row, 540, y);
  g.fillStyle = '#c8412a'; g.font = '34px "Gowun Dodum"'; g.fillText('곁에 두면 좋은 것: ' + lucky, 540, 1034);
  g.fillStyle = 'rgba(15,42,51,.3)'; g.fillRect(300, 1078, 480, 2);
  g.fillStyle = '#0f2a33'; g.font = '44px "Song Myung"'; g.fillText('주  문', 540, 1136);
  g.font = '34px "Gowun Dodum"'; g.fillText('새해 복은 모두 변호사님께 귀속한다.', 540, 1188); g.fillText('이 쪽지는 가집행할 수 있다.', 540, 1236);
  return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('blob')), 'image/png'));
}
let url;
$('save').onclick = async () => {
  try {
    const b = await picture();
    if (url) URL.revokeObjectURL(url);
    url = URL.createObjectURL(b);
    // 휴대폰(카톡 안 브라우저 포함)은 내려받기가 막히는 일이 많아 길게 눌러 저장하게 합니다.
    if (matchMedia('(pointer: coarse)').matches) { $('shot').querySelector('img').src = url; $('shot').showModal(); }
    else { const a = document.createElement('a'); a.href = url; a.download = 'saejeom-' + (cur + 1) + '.png'; a.click(); $('msg').textContent = '그림을 저장했어요'; }
  } catch (e) { $('msg').textContent = '그림을 만들지 못했어요. 화면을 캡처해 주세요.'; }
};
$('send').onclick = async () => {
  const link = location.origin + location.pathname + '?s=' + (cur + 1), title = N[cur][0].replace('/', ' ');
  if (navigator.share) {
    try { await navigator.share({ title: '변호사 새점', text: `“${title}”\n새가 물어 온 변호사 새해 쪽지예요.`, url: link }); return; }
    catch (e) { if (e.name === 'AbortError') return; }
  }
  try { await navigator.clipboard.writeText(link); $('msg').textContent = '주소를 복사했어요. 동료에게 붙여 넣어 주세요.'; }
  catch (e) { $('msg').textContent = link; }
};

place({ ...HOME });
const m = /[?&]s=(\d{1,2})(?:&|$)/.exec(location.search);
if (m && N[m[1] - 1]) { cur = m[1] - 1; show(cur, false); $('from').hidden = false; $('again').textContent = '나도 쪽지 부탁하기'; history.replaceState(null, '', location.pathname); }
})();
