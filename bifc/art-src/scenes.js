// 동양화 느낌의 배경. 새해 福 앱(../bok)의 매화, 산, 비단, 한지를 함께 쓴다. data-f 가 붙은 묶음은 한 덩어리로 물감을 칠한다.
const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const blob = (s, f = 'land') => `<g data-f="${f}">${s}</g>`;
const ell = (x, y, a, b, f) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}"/>`;
const move = (x, y, s, d) => `<g transform="translate(${x} ${y}) scale(${s})">${d}</g>`;
const cloud = (x, y, s, f = '#fffdf6') => move(x, y, s, blob(ell(0, 0, 70, 20, f) + c(-28, -12, 24, f) + c(8, -24, 32, f) + c(40, -8, 20, f), 'soft'));
const bush = (x, y, s, f = '#6fbf5e') => move(x, y, s, blob(c(-26, -14, 20, f) + c(0, -24, 26, f) + c(27, -13, 19, f) + ell(0, -4, 46, 12, f), 'soft'));
const round = (x, y, s, f = '#62b657') => move(x, y, s, blob(p('M-6 0l2-44h8l3 44z', '#9a6640'), 'soft') + blob(c(-20, -56, 24, f) + c(18, -60, 26, f) + c(0, -84, 27, f) + c(0, -50, 24, f), 'soft') + [[-16, -62], [12, -50], [4, -86], [24, -68]].map(a => c(...a, 4, '#f2604c')).join(''));
const pine = (x, y, s, f = '#3f9a6a') => move(x, y, s, blob(p('M-5 0v-24H5V0z', '#9a6640'), 'soft') + blob(p('M0-112Q-14-84-26-72q10 2 14 0-12 20-26 28 12 3 18 0-10 16-20 26 40 10 80 0Q30-28 22-44q8 3 16 0-14-10-24-28 6 2 12 0Q14-84 0-112z', f), 'soft'));
const tuft = (x, y, s = 1, f = '#6fb353') => move(x, y, s, `<path d="M-10 0q-2-12-9-17M0 0q0-16-1-24M10 0q2-12 9-17" fill="none" stroke="${f}" stroke-width="5" stroke-linecap="round"/>`);
const bloom = (x, y, s, f, y2 = '#ffd45c') => move(x, y, s, [0, 72, 144, 216, 288].map(a => `<ellipse cx="0" cy="-9" rx="6" ry="8" fill="${f}" transform="rotate(${a})"/>`).join('') + c(0, 0, 5, y2));
const surf = (x, y, s = 1, f = '#d9f7f2', o = .8) => move(x, y, s, `<path d="M-34 0q12-14 24 0t24 0 20-2" fill="none" stroke="${f}" stroke-width="6" stroke-linecap="round" opacity="${o}"/>`);
const shell = (x, y, s, f) => move(x, y, s, blob(p('M0 12L-16-4q2-14 16-14T16-4z', f), 'soft') + `<path d="M0 10V-14M-3 9L-10-9M3 9L10-9" stroke="#fff6e6" stroke-width="2.5" fill="none"/>`);
const paper = (w, h, f) => `<rect data-f="wash" x="-20" y="-20" width="${w + 40}" height="${h + 40}" fill="${f}"/>`;
const PINKS = ['#ff8fb4', '#fff4e2', '#ffb054', '#b99cf0'];
const scatter = (n, seed, box, fn) => { const q = rnd(seed); return Array.from({ length: n }, (_, i) => fn(box[0] + q() * box[2], box[1] + q() * box[3], q, i)).join(''); };

const GOLD = '#e0b25a', HANJI = '#fbf1dc', PINE = '#11483c';
// 새해 福 앱의 그림에서 [x, y, 너비, 높이] 만큼 오려 붙인다
const crop = (k, [w0, h0], [a, b, w, h], x, y, W, H, o = '') => `<svg x="${x}" y="${y}" width="${W}" height="${H}" viewBox="${a} ${b} ${w} ${h}" preserveAspectRatio="none" ${o}><image href="${BOK[k]}" width="${w0}" height="${h0}"/></svg>`;
const sheet = (W, H) => crop('paper', [990, 520], [0, 0, 990, 520], 0, 0, W, H);
const silk = (W, H) => crop('cover', [941, 1672], [60, 640, 820, 560], 0, 0, W, H);
let maskNo = 0;
// 오려 붙인 그림의 위아래를 안개처럼 흐린다 (up, down: 흐려지는 높이의 비율)
const misty = (x, y, W, H, up, down, d, o = '') => { const k = 'mk' + maskNo++; return `<defs><linearGradient id="g${k}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${y}" y2="${y + H}"><stop offset="0" stop-color="#000"/><stop offset="${up}" stop-color="#fff"/><stop offset="${1 - down}" stop-color="#fff"/><stop offset="1" stop-color="${down ? '#000' : '#fff'}"/></linearGradient><mask id="${k}" maskUnits="userSpaceOnUse" x="${x}" y="${y}" width="${W}" height="${H}"><rect x="${x}" y="${y}" width="${W}" height="${H}" fill="url(#g${k})"/></mask></defs><g mask="url(#${k})" ${o}>${d}</g>`; };
const hills = (x, y, W, H) => misty(x, y, W, H, .3, .3, crop('scene', [1170, 2598], [0, 2215, 1170, 383], x, y, W, H), 'style="mix-blend-mode:multiply"');
const plum = (x, y, W, flip) => `<g transform="translate(${x} ${y})${flip ? ` translate(${W} 0) scale(-1 1)` : ''}">${crop('branch', [941, 310], [0, 0, 941, 310], 0, 0, W, W * 310 / 941)}</g>`;
const swirl = (x, y, s, f = GOLD, o = .9) => move(x, y, s, `<path d="M-64 0H22q17 0 17-12T26-25 15-14M-30-12H2q12 0 12-10T3-31-6-23M-40 12H70M-4 23H44" fill="none" stroke="${f}" stroke-width="3" stroke-linecap="round" opacity="${o}"/>`);
// 구름처럼 층진 소나무
const sol = (x, y, s, f = '#3f6f57') => move(x, y, s, blob(`<path d="M-4 0Q4-22-6-40T6-82" fill="none" stroke="#7a5238" stroke-width="10" stroke-linecap="round"/><path d="M-4-36Q-22-42-32-50M0-58Q20-60 30-70" fill="none" stroke="#7a5238" stroke-width="6" stroke-linecap="round"/>`, 'soft') +
  [[-36, -54, 30, 11], [34, -74, 30, 11], [-8, -84, 34, 13], [12, -102, 25, 11]].map(([a, b, c1, d]) => blob(ell(a, b, c1, d, f) + ell(a - 8, b - 6, c1 * .6, d * .8, f) + ell(a + 10, b - 5, c1 * .5, d * .8, f), 'soft') + `<path d="M${a - c1 * .6} ${b - d * .4}q${c1 * .6}-${d} ${c1 * 1.2} 0" fill="none" stroke="#dcc27a" stroke-width="1.6" opacity=".8"/>`).join(''));
const ripple = (x, y, s, f = '#fffaf0', o = .7) => move(x, y, s, `<path d="M-40 0q13-16 26 0t26 0 26 0M-20 11q11-12 22 0t22 0" fill="none" stroke="${f}" stroke-width="3.5" stroke-linecap="round" opacity="${o}"/>`);
const petal = (x, y, s, a, f = '#fffaf2') => `<path transform="translate(${x} ${y}) rotate(${a}) scale(${s})" d="M0 9Q-11 1-5-8L0-5 5-8Q11 1 0 9z" fill="${f}" stroke="#e7a9a0" stroke-width="1"/>`;
const frame = (W, H, f = GOLD) => `<g data-raw="1"><rect x="14" y="14" width="${W - 28}" height="${H - 28}" rx="4" fill="none" stroke="${f}" stroke-width="4"/><rect x="23" y="23" width="${W - 46}" height="${H - 46}" rx="2" fill="none" stroke="${f}" stroke-width="1.5"/></g>`;
const SCENES = {
  sea: [800, 1000, paper(800, 1000, '#8fc3ba') + scatter(54, 77, [0, 0, 800, 1000], (x, y, q) => ripple(x, y, .7 + q() * .5)) +
    `<path d="${ISLE}" fill="#c9e3d6" stroke="#c9e3d6" stroke-width="40" data-f="land"/><path d="${ISLE}" fill="#f6e5bf" data-f="land"/><path d="${ISLE}" fill="none" stroke="${GOLD}" stroke-width="3" opacity=".8"/>` +
    `<g transform="translate(64 78) scale(.84)"><path d="${ISLE}" fill="#c5d59c" data-f="land"/></g>` +
    blob(ell(300, 330, 150, 60, '#e6e6bd') + ell(540, 560, 130, 70, '#e6e6bd') + ell(300, 760, 150, 60, '#e6e6bd'), 'mist') +
    scatter(22, 31, [150, 230, 500, 600], (x, y, q) => tuft(x, y, .5 + q() * .3, '#9db273')) + scatter(12, 1234, [150, 230, 500, 600], (x, y, q, i) => bloom(x, y, .7, ['#fffaf2', '#f2b3ac', '#fffaf2', '#e98b7c'][i % 4], '#e0a63c')) +
    sol(170, 236, .8) + sol(262, 222, .62, '#5b8666') + sol(668, 590, .66) + sol(140, 590, .6, '#5b8666') + sol(480, 882, .62, '#5b8666') + sol(560, 888, .74) +
    swirl(350, 318, .8, '#c99a45', .55) + swirl(520, 430, .8, '#c99a45', .55) + swirl(330, 640, .8, '#c99a45', .5) + frame(800, 1000)],
  town: [800, 1000, sheet(800, 1000) + `<rect data-raw="1" width="800" height="330" fill="url(#dawn)"/>` + `<circle data-raw="1" cx="640" cy="82" r="38" fill="#e8674c" opacity=".88"/>` + hills(0, 78, 800, 262) +
    swirl(190, 92, 1.1) + swirl(440, 60, .8) +
    [[92, 372, .9], [226, 352, .72], [340, 380, .8], [716, 384, .86]].map(([x, y, s]) => move(x, y, s, `<rect data-f="soft" x="-44" y="-34" width="88" height="36" fill="#fbeed2"/><path d="M-44-34V2M-15-34V2M15-34V2M44-34V2M-44-16H44" stroke="#8a5a3c" stroke-width="4" fill="none"/><path data-f="soft" d="M-66-32Q-52-38-38-62H38Q52-38 66-32 30-38 0-38T-66-32z" fill="#55616b"/><path d="M-40-63H40M-22-60l-8 20M0-61v21M22-60l8 20" stroke="#3b454d" stroke-width="4" stroke-linecap="round" fill="none"/>`)).join('') +
    sol(28, 384, .7) + sol(160, 372, .55, '#5b8666') + sol(776, 372, .7) +
    scatter(16, 7, [40, 440, 720, 420], (x, y, q) => tuft(x, y, .5, '#c5bd8b')) + `<g mask="url(#fadeT)"><path data-f="land" d="M-20 830q250-60 430 0t410-16v210H-20z" fill="#b9cc93"/></g>` + scatter(16, 18, [40, 890, 720, 76], (x, y, q, i) => bloom(x, y, .9, ['#fffaf2', '#f2b3ac', '#e98b7c'][i % 3], '#e0a63c')) +
    sol(748, 958, .8) + sol(52, 966, .7, '#5b8666') + frame(800, 1000)],
  space: [800, 1000, silk(800, 1000) + `<circle data-raw="1" cx="250" cy="170" r="150" fill="url(#glow)"/>` + c(250, 170, 74, '#fbe7ae', 'data-f="land"') +
    scatter(70, 42, [30, 30, 740, 700], (x, y, q) => c(x, y, 1.3 + q() * 2, '#f3d68d')) + scatter(11, 2024, [50, 50, 700, 640], (x, y, q) => move(x, y, .5 + q() * .4, p('M0-20Q3-3 18 0 3 3 0 20-3 3-18 0-3-3 0-20z', '#fbdc92'))) +
    swirl(170, 236, 1.3) + swirl(350, 120, 1) + swirl(690, 330, 1) + swirl(110, 560, 1) + swirl(420, 610, .9) +
    misty(0, 700, 800, 300, .25, 0, crop('cover', [941, 1672], [0, 1330, 941, 342], 0, 700, 800, 300)) + frame(800, 1000)],
  candy: [800, 1000, sheet(800, 1000) + `<rect data-raw="1" width="800" height="1000" fill="#f4b9b2" opacity=".42"/>` + blob(ell(300, 420, 260, 130, '#fbe3da') + ell(560, 700, 240, 130, '#fbe3da'), 'mist') +
    `<g mask="url(#fadeT)"><path data-f="land" d="M-20 850q150-70 330-10t300-20 210 10v200H-20z" fill="#c3d2a2"/></g>` + swirl(620, 400, .9, '#c99a45', .6) + swirl(140, 690, .9, '#c99a45', .6) + swirl(420, 560, .8, '#c99a45', .5) +
    plum(-30, 12, 500, 1) + plum(470, 800, 360) + scatter(34, 303, [30, 170, 740, 760], (x, y, q, i) => petal(x, y, 1.1 + q() * .7, q() * 360, i % 3 ? '#fffaf2' : '#f7c5bd')) + sol(60, 950, .8) + sol(150, 966, .6, '#5b8666') + frame(800, 1000)],
  hero: [1200, 560, sheet(1200, 560) + `<rect data-raw="1" width="1200" height="430" fill="url(#dawn)"/>` + `<circle data-raw="1" cx="480" cy="98" r="40" fill="#e8674c" opacity=".9"/>` + hills(-10, 110, 1220, 330) +
    swirl(430, 150, .9) + swirl(190, 90, 1.2) + swirl(730, 196, .7) + swirl(980, 200, 1) +
    `<g mask="url(#sea)"><rect data-f="wash" x="-20" y="380" width="1240" height="200" fill="#1c5647"/></g>` + scatter(30, 64, [0, 440, 1200, 84], (x, y, q) => ripple(x, y, .6 + q() * .3, '#e9cf8e', .55)) +
    ['#9cc2ae 30', '#f6e5bf 0'].map(s => s.split(' ')).map(([f, w]) => `<path data-f="land" d="M200 470q40-110 300-124 260-26 400 30 110 34 130 84 0 62-420 62T200 470z" fill="${f}" stroke="${f}" stroke-width="${w}"/>`).join('') + `<path d="M200 470q40-110 300-124 260-26 400 30 110 34 130 84 0 62-420 62T200 470z" fill="none" stroke="${GOLD}" stroke-width="2.5"/>` +
    `<path data-f="land" d="M262 400q100-72 310-66 250-18 330 66-160 42-330 28-180 24-310-28z" fill="#b5c98c"/>` +
    `<g data-thin="1" style="filter:saturate(.62) hue-rotate(-22deg)">${at(604, 226, 300, PLACES.tower.d)}</g>` + sol(322, 388, 1.15) + sol(890, 388, 1.15) + sol(520, 380, .6, '#5b8666') + sol(688, 380, .6, '#5b8666') +
    blob(ell(436, 391, 78, 9, '#7d9658') + ell(774, 391, 74, 9, '#7d9658'), 'shade') + [[520, 404], [560, 414], [640, 408], [690, 416], [350, 410], [850, 410]].map(([x, y], i) => bloom(x, y, .7, ['#fffaf2', '#f2b3ac', '#e98b7c'][i % 3], '#e0a63c')).join('') + tuft(590, 405, .7, '#8fa763') + tuft(730, 412, .7, '#8fa763') +
    `<path d="M520 486q80-52 170-6" fill="none" stroke="#c8402f" stroke-width="9" stroke-linecap="round" stroke-dasharray="2 22"/>` + blob(ell(462, 512, 50, 8, '#c99a55') + ell(604, 512, 42, 8, '#c99a55') + ell(742, 514, 52, 8, '#c99a55'), 'shade') +
    plum(690, -14, 540)],
};
