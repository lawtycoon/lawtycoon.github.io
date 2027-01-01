// 동화책 배경. data-f 가 붙은 묶음은 한 덩어리로 물감을 칠한다.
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
const SCENES = {
  sea: [800, 1000, paper(800, 1000, '#3fbccb') + scatter(46, 77, [0, 0, 800, 1000], (x, y, q) => surf(x, y, .7 + q() * .6, '#a9ebe8', .55)) +
    `<path d="${ISLE}" fill="#7fdcd8" stroke="#7fdcd8" stroke-width="44" data-f="land"/><path d="${ISLE}" fill="#dff8ee" stroke="#dff8ee" stroke-width="20" data-f="land"/><path d="${ISLE}" fill="#fbdc9c" data-f="land"/>` +
    scatter(70, 5, [60, 100, 680, 830], (x, y, q) => c(x, y, 2 + q() * 2, '#e5b968')) +
    `<g transform="translate(64 78) scale(.84)"><path d="${ISLE}" fill="#a5d974" data-f="land"/></g>` +
    blob(ell(300, 330, 150, 60, '#b9e487') + ell(540, 560, 130, 70, '#b9e487') + ell(300, 760, 150, 60, '#b9e487'), 'mist') +
    scatter(26, 31, [150, 210, 500, 620], (x, y, q) => tuft(x, y, .55 + q() * .3, '#84bf5c')) + scatter(14, 1234, [150, 210, 500, 620], (x, y, q, i) => bloom(x, y, .7, PINKS[i % 4])) +
    pine(170, 225, .75) + round(222, 240, .72) + bush(270, 236, .6) + round(650, 560, .6) + bush(672, 600, .7, '#7cc766') + bush(150, 560, .7) + pine(136, 545, .6) + bush(480, 866, .7) + round(540, 872, .7) + pine(592, 850, .62) +
    shell(110, 850, .9, '#ff9d8a') + shell(690, 260, .7, '#ffb9cf') + shell(98, 300, .7, '#ffcf70')],
  town: [800, 1000, paper(800, 1000, '#bfe6f0') + c(690, 74, 40, '#ffd45c') + cloud(150, 66, .9) + cloud(470, 46, .7) +
    blob(p('M0 190Q120 90 260 160T540 130t260 40v200H0z', '#9ccfc0')) +
    [[10, 118, '#f7b38c'], [84, 150, '#fff0cf'], [156, 96, '#8fc6dc'], [226, 140, '#f59c8f'], [300, 170, '#ffdc8a'], [372, 84, '#7db8d8'], [436, 150, '#fff0cf'], [508, 120, '#c5b1e6'], [580, 160, '#f7b38c'], [652, 110, '#a8d8b4'], [724, 150, '#ffdc8a']].map(([x, y, f], i) => `<rect data-f="soft" x="${x}" y="${y}" width="68" height="200" rx="5" fill="${f}"/>` + (i % 3 ? `<path data-f="soft" d="M${x - 5} ${y + 4}l39-34 39 34z" fill="${i % 2 ? '#d9654f' : '#5f8fb8'}"/>` : '') + [0, 1, 2].map(a => [0, 1].map(b => r(x + 13 + b * 25, y + 20 + a * 32, 16, 18, a + b & 1 ? '#fff6d2' : '#e9fbff', 2)).join('')).join('')).join('') +
    bush(60, 268, 1, '#7cc766') + round(170, 272, .7) + bush(300, 268, .9) + round(430, 270, .65, '#7cc766') + bush(560, 270, 1, '#7cc766') + round(690, 272, .7) + bush(770, 268, .9) +
    `<path data-f="land" d="M-20 262q210-20 420 0t420-6v780H-20z" fill="#ffe7b8"/>` + scatter(60, 99, [20, 300, 760, 500], (x, y, q) => ell(x, y, 9 + q() * 9, 5 + q() * 3, '#f8d598')) +
    `<path data-f="land" d="M-20 830q250-60 430 0t410-16v210H-20z" fill="#a5d974"/>` + scatter(18, 7, [20, 872, 760, 110], (x, y, q) => tuft(x, y, .7)) + scatter(12, 18, [20, 880, 760, 100], (x, y, q, i) => bloom(x, y, .9, PINKS[i % 4])) + bush(40, 880, 1) + bush(764, 872, 1)],
  space: [800, 1000, paper(800, 1000, '#3d4c9e') + blob(ell(200, 260, 260, 120, '#6a63bd') + ell(620, 560, 280, 130, '#5a5fb8') + ell(240, 900, 260, 110, '#6a63bd'), 'mist') +
    scatter(90, 42, [0, 0, 800, 1000], (x, y, q) => c(x, y, 1.5 + q() * 3, '#ffeeb0')) + scatter(13, 2024, [30, 30, 740, 930], (x, y, q) => move(x, y, .5 + q() * .5, p('M0-20Q3-3 18 0 3 3 0 20-3 3-18 0-3-3 0-20z', '#ffe48a'))) +
    c(720, 90, 140, '#cfc4ee', 'data-f="land"') + [[668, 70, 20], [740, 150, 28], [750, 50, 15], [650, 140, 11]].map(a => c(...a, '#b3a5de', 'data-f="soft"')).join('') +
    `<g transform="rotate(-18 90 800)">${c(90, 800, 84, '#ff9db8', 'data-f="land"')}<path d="M16 774q74 26 148 0M10 820q80 28 160 0" stroke="#ffc4d2" stroke-width="12" fill="none"/><path data-f="soft" d="M-50 800a140 24 0 0 0 280 0" fill="none" stroke="#ffd45c" stroke-width="15" stroke-linecap="round"/></g>` +
    c(560, 1030, 130, '#56c0bd', 'data-f="land"') + blob(ell(520, 960, 46, 16, '#8adcc9') + ell(610, 985, 40, 14, '#8adcc9'), 'soft')],
  candy: [800, 1000, paper(800, 1000, '#ffd0de') + blob(ell(220, 340, 240, 110, '#ffdfe8') + ell(590, 600, 250, 120, '#ffdfe8'), 'mist') +
    scatter(64, 303, [20, 190, 760, 620], (x, y, q, i) => `<rect x="${x}" y="${y}" width="16" height="6" rx="3" fill="${['#ff8fb4', '#ffd45c', '#7fd0c4', '#fffaf0', '#b99cf0'][i % 5]}" transform="rotate(${q() * 180} ${x} ${y})"/>`) +
    `<path data-f="land" d="M-20-20h840v160q-20 60-58 0-30-34-62 10-4 66-46 60-40-4-36-62-30-40-70 0 0 30-30 32-34 0-32-38-34-34-72 0 2 92-44 90-44-4-36-88-30-36-70 0-4 44-38 42-32-4-28-44-36-34-72 4-2 70-44 62-36-6-28-68-30-30-54 0z" fill="#fffaf0"/>` +
    `<path data-f="land" d="M-20 880q120-76 240-10t230-6 210 4 160-8v170H-20z" fill="#9fdcc6"/><path data-f="land" d="M-20 940q180-50 330 0t290-4 220-4v100H-20z" fill="#c4ecd6"/>` +
    [[70, 900, '#ff8fb4'], [738, 890, '#8fc6ee'], [660, 930, '#ffc35c']].map(([x, y, f]) => `<path d="M${x} ${y + 50}V${y - 30}" stroke="#fffaf0" stroke-width="9" stroke-linecap="round"/>` + c(x, y - 50, 36, f, 'data-f="soft"') + `<path d="M${x} ${y - 50}q8-10 14 0t-14 14-22-16 24-22 28 24" stroke="#fffaf0" stroke-width="6" fill="none" stroke-linecap="round"/>`).join('') +
    [[160, 950, 34], [560, 966, 30]].map(([x, y, q]) => c(x, y, q, '#dca163', 'data-f="soft"') + [[-12, -8], [10, -12], [0, 10], [16, 8]].map(a => c(x + a[0], y + a[1], 5, '#7a4a32')).join('')).join('')],
  hero: [1200, 560, paper(1200, 560, '#b5e4ee') + c(850, 96, 46, '#ffd45c', 'data-f="soft"') + c(850, 96, 66, '#ffe9a0', 'opacity=".4"') + cloud(420, 90, 1) + cloud(150, 130, 1.1) + cloud(1040, 110, 1.1) + cloud(725, 58, .7) +
    `<path data-f="land" d="M-20 310q150-90 320-30t300-40 330 20 290 10v200H-20z" fill="#9ccfc0"/><path data-f="land" d="M-20 340q190-50 390-6t420-20 430 10v160H-20z" fill="#80c2ae"/>` +
    `<path data-f="land" d="M-20 388h1240v200H-20z" fill="#3fbccb"/>` + scatter(26, 64, [0, 410, 1200, 140], (x, y, q) => surf(x, y, .6 + q() * .4, '#b9efea', .7)) +
    ['#7fdcd8 36', '#dff8ee 16', '#fbdc9c 0'].map(s => s.split(' ')).map(([f, w]) => `<path data-f="land" d="M200 470q40-110 300-124 260-26 400 30 110 34 130 84 0 62-420 62T200 470z" fill="${f}" stroke="${f}" stroke-width="${w}"/>`).join('') +
    `<path data-f="land" d="M262 400q100-72 310-66 250-18 330 66-160 42-330 28-180 24-310-28z" fill="#a5d974"/>` +
    at(604, 226, 300, PLACES.tower.d) + pine(505, 372, .8) + pine(700, 372, .8) + round(345, 385, .95) + round(862, 385, .95) + bush(545, 376, .55) + bush(665, 376, .55, '#7cc766') + bush(300, 394, .7) + bush(908, 394, .7) +
    at(436, 322, 150, PLACES.money.d) + at(774, 324, 146, PLACES.book.d) + [[520, 402], [560, 414], [640, 408], [690, 416], [350, 410], [850, 410]].map(([x, y], i) => bloom(x, y, .7, PINKS[i % 4])).join('') + tuft(590, 405, .7) + tuft(730, 412, .7) +
    `<path d="M520 486q80-52 170-6" fill="none" stroke="#e8553f" stroke-width="9" stroke-linecap="round" stroke-dasharray="2 22"/>` + shell(900, 470, .8, '#ff9d8a') + shell(330, 470, .7, '#ffb9cf') +
    blob(ell(462, 512, 50, 8, '#c99a55') + ell(604, 512, 42, 8, '#c99a55') + ell(742, 514, 58, 8, '#c99a55'), 'shade') + at(742, 458, 122, chest(1)) + at(150, 420, 120, DECOS.ship.d)],
};
