// A letter that has been written wakes in the yard for a few seconds: rain for 雨, a rising moon for 月.
// Painted in the picture's own measure (1870 x 1125), under the eaves and behind the porch.
const Alive = (() => {
  const TAU = Math.PI * 2, cl = x => x < 0 ? 0 : x > 1 ? 1 : x, ss = x => { x = cl(x); return x * x * (3 - 2 * x); }, bits = Array.from({ length: 220 }, () => [Math.random(), Math.random(), Math.random(), Math.random()]);
  // [painter, weather, sounds of the air: weather and place, one sound, words, who speaks, sound only]
  const L = {
    天: { p: 'geese', w: '하늘 높이 기러기가 날아가는구나.' }, 鳥: { p: 'burst', s: 'cuckoo', w: '네 글씨를 보고 새들이 날아오르는구나.' },
    日: { p: 'sun', s: 'rooster', w: '저기 보렴, 산 너머로 해가 떠오르는구나.' }, 月: { p: 'moon', air: ['bugs', 'yard'], w: '저기 보렴, 산 너머로 달이 떠오르는구나.' }, 星: { p: 'stars', air: ['bugs', 'yard'], w: '밤하늘에 별이 총총 떴구나.' },
    雨: { wx: 'rain', w: '하늘이 네 글씨를 보았나 보다. 비가 오는구나.' }, 水: { wx: 'rain', w: '처마 끝에서 빗물이 떨어지는구나. 저것도 물이란다.' },
    風: { p: 'leaves', wx: 'wind', s: 'leaves1', w: '바람이 휙 불어 나뭇잎이 날리는구나.' }, 木: { p: 'leaves', wx: 'wind', s: 'leaves2', w: '나무가 잎을 날려 인사하는구나.' }, 林: { p: 'leaves', wx: 'wind', s: 'leaves1', w: '앞산 숲에서 나뭇잎이 날아오는구나.' },
    雪: { p: 'snow', air: ['wind', 'yard'], w: '마당에 눈이 내리는구나!' }, 冬: { p: 'snow', air: ['wind', 'yard'], w: '마당에 겨울이 왔구나. 눈이 내린다!' }, 春: { p: 'petals', w: '마당에 봄이 왔구나. 꽃잎이 날린다!' }, 秋: { p: 'maple', s: 'leaves2', w: '마당에 가을이 왔구나. 단풍잎이 날린다!' },
    明: { p: 'sun', w: '해와 달이 만나니 마당이 환해졌구나.' }, 晴: { p: 'sun', w: '날이 활짝 개었구나. 저기 해 좀 보렴.' }, 花: { p: 'petals', w: '네 글씨에서 꽃이 피었구나. 꽃잎이 날린다!' }, 鳴: { p: 'burst', s: 'cuckoo', w: '네 글씨를 보고 새들이 노래하는구나.' }, 休: { p: 'leaves', wx: 'wind', s: 'leaves1', w: '나무 그늘에서 바람이 부는구나. 조금 쉬었다 하자.' },
    海: { air: ['wind', 'sea'], ear: 1, w: '가만히 들어 보렴. 바닷소리가 들리는구나.' }, 洋: { air: ['wind', 'sea'], ear: 1, w: '가만히 들어 보렴. 큰 바다 소리가 들리는구나.' }, 淸: { air: ['wind', 'paddy'], ear: 1, w: '가만히 들어 보렴. 맑은 냇물 소리가 들리는구나.' },
    蟲: { p: 'flies', air: ['bugs', 'yard'], g: 1, w: '네 엄마도 어릴 적에 반딧불이를 쫓아 마당을 뛰어다녔단다.' }, 光: { p: 'sun', w: '네 글씨에서 빛이 나는 것 같구나.' }, 鷄: { s: 'rooster', ear: 1, g: 1, w: '꼬끼오! 제 이름을 쓴 줄 아나 보다.' }, 卵: { s: 'hen', ear: 1, g: 1, w: '암탉이 꼬꼬댁 하고 알 자랑을 하는구나.' }, 門: { s: 'gate', ear: 1, g: 1, w: '대문이 삐걱하면 네가 왔나 하고 내다본단다.' },
    牛: { s: 'cow', ear: 1, w: '외양간에서 소가 대답하는구나.' }, 山: { s: 'cuckoo', ear: 1, w: '앞산에서 뻐꾸기가 대답하는구나.' }, 川: { air: ['wind', 'paddy'], ear: 1, w: '가만히 들어 보렴. 냇물 소리가 들리는구나.' }, 火: { air: ['wind', 'fire'], ear: 1, g: 1, w: '할미가 아궁이에 불을 지폈다. 타닥타닥 소리 들리지?' },
    父: { g: 1, w: '네 할아버지 생각이 나는구나. 글씨를 참 좋아하셨지.' }, 母: { g: 1, w: '네 엄마도 어릴 적에 이 마루에서 글씨를 썼단다.' }, 友: { g: 1, w: '다음에는 동무도 데려오렴. 마루에 나란히 앉아 쓰자.' }
  };
  const LEN = 9; let now = null, t = 0;
  const wing = (g, x, y, s, f, a = .78) => { const u = Math.sin(f) * .7; g.strokeStyle = `rgba(52,42,36,${a})`; g.lineCap = g.lineJoin = 'round'; g.lineWidth = s * .16; g.beginPath(); g.moveTo(x - s, y - u * s); g.quadraticCurveTo(x - s * .45, y - s * .34 - u * s * .4, x, y); g.quadraticCurveTo(x + s * .45, y - s * .34 - u * s * .4, x + s, y - u * s); g.stroke(); };
  const sky = g => { g.beginPath(); g.moveTo(268, 158); g.lineTo(1735, 158); for (const [x, y] of [[1735, 190], [1600, 180], [1440, 228], [1330, 238], [1270, 262], [1195, 318], [1110, 318], [1050, 314], [960, 340], [880, 372], [800, 402], [728, 434], [660, 398], [600, 372], [565, 330], [500, 270], [430, 258], [345, 295], [268, 300]]) g.lineTo(x, y); g.closePath(); };
  const yard = g => { g.beginPath(); g.rect(268, 158, 1467, 845); g.clip(); };
  // the sun or the moon comes up from behind the far hill
  function disc(g, day) {
    const y = 452 - 116 * ss(t / 3.2) + 130 * ss((t - LEN + 1.8) / 1.8), x = 812, r = day ? 40 : 38; g.save(); sky(g); g.clip(); const G = g.createRadialGradient(x, y, r * .8, x, y, r * 3.4); G.addColorStop(0, day ? 'rgba(240,150,92,.42)' : 'rgba(255,244,206,.42)'); G.addColorStop(1, day ? 'rgba(240,170,110,0)' : 'rgba(255,244,206,0)'); g.fillStyle = G; g.fillRect(x - 160, y - 160, 320, 320);
    g.fillStyle = day ? 'rgba(214,92,62,.88)' : 'rgba(250,240,208,.96)'; g.beginPath(); g.ellipse(x, y, r, r * .985, .4, 0, TAU); g.fill();
    if (!day) { g.fillStyle = 'rgba(196,184,148,.30)'; for (const [a, b, c] of [[-12, -8, 11], [10, 9, 13], [15, -15, 6]]) { g.beginPath(); g.ellipse(x + a, y + b, c, c * .7, .5, 0, TAU); g.fill(); } } g.restore();
  }
  const dark = () => ss(t / 1.6) * (1 - ss((t - LEN + 1.8) / 1.8)), night = g => { g.fillStyle = `rgba(30,42,74,${.56 * dark()})`; g.fillRect(-900, -600, 3700, 2400); };
  // things that come down: each has its own start, so the air fills and empties by itself
  function fall(g, n, span, one) { yard(g); for (let i = 0; i < n; i++) { const b = bits[i], at = b[0] * (LEN - span - .4), q = (t - at) / span; if (q > 0 && q < 1) { g.save(); one(b, q, i); g.restore(); } } }
  const blown = (cols, n, shape) => g => fall(g, n, 3.8, (b, q, i) => { const x = 60 + b[1] * 1250 + 620 * q, y = 175 + b[2] * 330 + (420 + 160 * b[3]) * q * (.5 + .5 * q) + 26 * Math.sin(q * 9 + i), s = 12 + 7 * b[3]; g.translate(x, y); g.rotate(q * (4 + 5 * b[1]) + i); g.scale(1, .3 + .7 * Math.abs(Math.cos(q * 9 + i))); g.globalAlpha = .92 * cl(q * 10) * cl((1 - q) * 7); g.fillStyle = cols[i % cols.length]; g.beginPath(); shape(g, s); g.fill(); g.strokeStyle = 'rgba(70,56,40,.32)'; g.lineWidth = .9; g.stroke(); });
  const leaf = (g, s) => { g.moveTo(0, -s); g.quadraticCurveTo(s * 1.05, -s * .4, s * .25, s); g.quadraticCurveTo(0, s * .7, -s * .25, s); g.quadraticCurveTo(-s * 1.05, -s * .4, 0, -s); };
  const petal = (g, s) => { s *= .8; g.moveTo(0, s); g.quadraticCurveTo(-s * 1.2, 0, -s * .35, -s); g.lineTo(0, -s * .68); g.lineTo(s * .35, -s); g.quadraticCurveTo(s * 1.2, 0, 0, s); };
  const star5 = (g, s) => { for (let j = 0; j < 14; j++) { const a = j / 14 * TAU - 1.57, r = j % 2 ? s * .5 : s * 1.15; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); };
  const P = {
    geese(g) { yard(g); const X = 1820 - 1750 * t / LEN, Y = 300 - 60 * Math.sin(t / LEN * 2.6); for (let i = 0; i < 9; i++) { const k = (i + 1) >> 1, d = i % 2 ? 1 : -1; wing(g, X + k * 56, Y + k * d * 18 + 4 * Math.sin(t * 1.3 + i), 23, t * 6.4 + i * .7); } },
    burst(g) { yard(g); for (let i = 0; i < 12; i++) { const b = bits[i], q = (t - b[0] * 1.3) / (3.6 + 1.4 * b[1]); if (q <= 0 || q >= 1) continue; const e = q * q * .6 + q * .4; wing(g, 1170 + b[1] * 230 - (820 + 260 * b[2]) * e, 540 - b[3] * 120 - (330 + 130 * b[0]) * e + 20 * Math.sin(q * 15 + i), 16 + 8 * b[2], t * 22 + i, .78 * cl(q * 12)); } },
    sun: g => disc(g, true), moon(g) { night(g); disc(g, false); },
    stars(g) { night(g); sky(g); g.clip(); const a = dark(); for (let i = 0; i < 96; i++) { const b = bits[i], x = 280 + b[0] * 1440, y = 172 + b[1] * 235, r = 2 + 2.8 * b[2] ** 3; if (x > 735 && x < 1095 && y < 285) continue; g.globalAlpha = a * (.62 + .38 * Math.sin(t * (1.4 + 2 * b[3]) + i)); g.fillStyle = '#fff6d8'; g.beginPath(); if (b[2] > .8) { for (let j = 0; j < 8; j++) { const c = j / 8 * TAU, q = j % 2 ? r * .7 : r * 2.4; g.lineTo(x + Math.cos(c) * q, y + Math.sin(c) * q); } } else g.arc(x, y, r, 0, TAU); g.fill(); } },
    flies(g) { night(g); const a = dark(); for (let i = 0; i < 26; i++) { const b = bits[i], x = 300 + b[0] * 1400 + 60 * Math.sin(t * .5 + i), y = 470 + b[1] * 500 + 36 * Math.sin(t * .7 + i * 2), q = a * (.25 + .75 * ss(.5 + .7 * Math.sin(t * 2.4 + i * 1.7))), G = g.createRadialGradient(x, y, 0, x, y, 42); G.addColorStop(0, `rgba(255,255,214,${q})`); G.addColorStop(.18, `rgba(226,240,120,${q * .75})`); G.addColorStop(1, 'rgba(226,240,120,0)'); g.fillStyle = G; g.fillRect(x - 42, y - 42, 84, 84); } },
    snow(g) { yard(g); for (let i = 0; i < 220; i++) { const b = bits[i], at = b[0] * 5.4, q = t - at; if (q < 0) continue; const land = 780 + 215 * b[3], v = 215 + 110 * b[2], y = Math.min(land, 150 + v * q), down = y >= land, x = 255 + b[1] * 1490 + (down ? 0 : 18 * Math.sin(q * 1.7 + i) * cl((land - y) / 90)), r = (3.6 + 4.6 * b[2]) * (down ? 1 - ss((t - LEN + 1.2) / 1.1) : 1) * cl((LEN - t) * 3); if (r < .2) continue; g.fillStyle = 'rgba(255,255,255,.95)'; g.strokeStyle = 'rgba(120,138,156,.42)'; g.lineWidth = 1; g.beginPath(); g.ellipse(x, y, r, down ? r * .5 : r, 0, 0, TAU); g.fill(); g.stroke(); } },
    leaves: blown(['#8ea06a', '#a9b27c', '#c2b374', '#7f9560'], 60, leaf), petals: blown(['#f3cdd0', '#eab4ba', '#f8e2df'], 84, petal), maple: blown(['#c9542f', '#d98a35', '#b23a34'], 60, star5)
  };
  return {
    of: (c, sound) => L[c] && (sound || !L[c].ear) ? L[c] : null,
    wake(o, home) { t = 0; now = o; o.end = home; if (o.p || o.wx) Scene.weather = o.wx || 'calm'; Sound.mood(...(o.air || [o.wx || 'wind', 'yard'])); if (o.s) Sound.play(o.s, { cow: .4, rooster: .22, cuckoo: .6 }[o.s] || .6); },
    stop() { if (!now) return; const f = now.end; now = null; f(); },
    draw(g, dt, last) { if (!now || last !== ['moon', 'stars', 'flies'].includes(now.p)) return; t += dt; if (t > LEN) return this.stop(); if (P[now.p]) { g.save(); P[now.p](g); g.restore(); } }, get on() { return !!now; }, set t(v) { t = v; }, L
  };
})();
