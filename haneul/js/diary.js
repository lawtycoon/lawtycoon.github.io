/* 그림일기: 그날 간 곳, 찾은 것, 쓴 글씨, 고른 기분으로 일기 한 장을 만든다 */
const DIARY = {
  home: ['할머니 댁 마당', '할머니 댁에 놀러 왔다.', { }],
  night: ['', '밤에 할머니와 마당에 나갔다.', { 蟲: '반딧불이가 반짝였다.', 月: '달이 둥글게 떴다.', 星: '별이 아주 많았다.', 門: '대문이 삐걱 소리를 냈다.', 水: '수돗물이 시원했다.', 木: '감나무가 바람에 흔들렸다.' }],
  coop: ['', '아침 일찍 닭장에 갔다.', { 鷄: '암탉이 꼬꼬 하고 울었다.', 卵: '달걀이 아직 따뜻했다.', 光: '틈으로 햇살이 들어왔다.', 門: '나무 문을 살짝 열었다.', 木: '닭이 자는 나무를 보았다.' }],
  lee: ['', '이순신 훈장님 댁에 갔다.', { 龜: '바다에 거북선이 있었다.', 書: '훈장님 일기책을 보았다.', 筆: '훈장님 붓을 구경했다.', 松: '소나무가 아주 푸르렀다.', 矢: '화살이 과녁에 맞았다.', 弓: '활을 당겨 보고 싶었다.' }],
  rain: ['', '할머니와 마루에서 비를 보았다.', { 雨: '빗방울이 톡톡 떨어졌다.', 瓦: '기와에서 빗물이 떨어졌다.', 雲: '비구름이 산을 덮었다.', 門: '비가 와서 대문을 닫았다.', 水: '대야에 빗물이 고였다.', 木: '감나무도 비를 맞았다.' }],
  barn: ['', '할머니와 외양간에 갔다.', { 牛: '소가 음매 하고 울었다.', 草: '소에게 여물을 주었다.', 角: '소뿔이 참 멋졌다.', 食: '소가 밥을 잘 먹었다.', 木: '나무 기둥이 튼튼했다.' }],
  paddy: ['', '할머니와 개울가에 갔다.', { 川: '냇물이 졸졸 흘렀다.', 石: '징검다리를 폴짝 건넜다.', 田: '밭에 콩이 자라고 있었다.', 山: '산에서 뻐꾸기가 울었다.', 木: '버드나무가 흔들렸다.' }],
  jang: ['', '장보고 훈장님 댁에 갔다.', { 船: '아주 큰 배를 보았다.', 海: '바다가 넓고 넓었다.', 島: '바다에 섬이 떠 있었다.', 鳥: '갈매기가 끼룩끼룩 울었다.', 石: '돌담이 바람을 막아 주었다.', 木: '바닷가 나무가 멋졌다.' }],
  stream: ['', '할머니와 개울에서 피라미를 잡았다.', { 魚: '세 마리를 잡았다가 놓아주었다.', 流: '개울물이 졸졸 흘러갔다.', 淸: '물이 맑아서 조약돌이 보였다.', 石: '징검다리를 폴짝 건넜다.', 里: '할머니 마을이 보였다.', 草: '물가에 풀이 푸르렀다.' }],
  calf: ['', '송아지가 집 밖으로 달아났다.', { 牛: '송아지를 무사히 찾아왔다.', 走: '발자국을 따라 달려갔다.', 門: '대문이 열려 있었다.', 告: '내가 얼른 할머니께 알렸다.', 山: '산으로 안 가서 다행이었다.' }],
  bus: ['', '할머니와 버스를 타러 갔다.', { 車: '장에 가는 버스가 왔다.', 停: '버스가 정류장에 멈췄다.', 待: '의자에 앉아 버스를 기다렸다.', 布: '할머니가 보자기를 드셨다.', 路: '길이 구불구불했다.', 山: '버스가 산을 돌아서 갔다.' }],
  kite: ['', '할머니와 들판에서 연을 날렸다.', { 風: '연이 바람을 타고 날았다.', 天: '하늘이 파랗고 넓었다.', 絲: '얼레에서 실을 풀었다.', 家: '멀리 마을 집이 보였다.', 冬: '들판에 눈이 남아 있었다.' }],
  market: ['', '할머니와 오일장에 갔다.', { 人: '사람이 정말 많았다.', 菜: '할머니가 나물을 고르셨다.', 果: '빨간 과일이 예뻤다.', 布: '천막 밑이 시원했다.', 米: '뻥 소리에 깜짝 놀랐다.', 市: '장터가 시끌벅적했다.' }],
  river: ['', '작은방 창가에 앉았다.', { 窓: '창문으로 바람이 들어왔다.', 江: '강물이 천천히 흘러갔다.', 船: '작은 배가 지나갔다.', 橋: '멀리 다리가 보였다.', 山: '강 건너에 산이 있었다.', 冊: '오래된 책을 보았다.' }],
  fire: ['', '할머니와 모닥불을 쬐었다.', { 火: '불꽃이 타닥타닥 춤췄다.', 果: '구운 귤이 달콤했다.', 秋: '단풍이 빨갛게 물들었다.', 水: '불 옆에 물을 떠 놓았다.', 石: '돌담이 참 단단했다.', 山: '산 너머로 해가 졌다.' }],
  kang: ['', '강감찬 훈장님 댁에 갔다.', { 星: '별 하나가 아주 밝았다.', 家: '멀리 우리 집이 보였다.', 山: '산이 까맣게 잠들었다.', 草: '억새가 사각사각했다.', 夜: '깜깜한 밤도 안 무서웠다.' }],
  stove: ['', '할머니와 부엌에 갔다.', { 火: '장작불이 활활 탔다.', 飯: '밥 냄새가 구수했다.', 水: '물독에 물이 가득했다.', 米: '쌀을 한 줌 만져 보았다.', 豆: '밥에 콩을 넣었다.', 器: '내가 밥그릇을 꺼냈다.' }],
  snow: ['', '아침에 일어나니 눈이 왔다.', { 雪: '눈이 뽀드득 소리를 냈다.', 冬: '감나무가 하얀 옷을 입었다.', 松: '소나무는 그래도 푸르렀다.', 石: '장독에 눈이 쌓였다.', 白: '지붕이 온통 하얬다.', 電: '전깃줄에도 눈이 앉았다.' }],
  field: ['', '할머니와 가을 들판에 갔다.', { 稻: '벼가 고개를 숙였다.', 農: '허수아비가 웃는 것 같았다.', 雁: '기러기가 줄지어 날았다.', 紅: '감이 발갛게 익었다.', 穀: '볏단이 줄지어 서 있었다.', 路: '흙길을 오래 걸었다.' }],
  plant: ['', '할머니와 모내기를 보러 갔다.', { 苗: '어린 벼가 파릇파릇했다.', 植: '어른들이 모를 심었다.', 影: '논물에 구름이 비쳤다.', 樹: '느티나무 그늘이 시원했다.', 休: '누렁이는 나무 밑에서 쉬었다.', 靑: '산이 아주 푸르렀다.' }],
  spring: ['', '할머니와 꽃구경을 했다.', { 春: '개나리가 노랗게 피었다.', 花: '꽃잎이 나풀나풀 떨어졌다.', 燕: '제비가 처마에 집을 지었다.', 陽: '봄볕이 따뜻했다.', 開: '대문을 여니 봄바람이 왔다.', 庭: '마당에서 뛰어놀았다.' }],
  summer: ['', '할머니와 원두막에 갔다.', { 夏: '뭉게구름이 산처럼 컸다.', 樓: '원두막에 올라가 보았다.', 甘: '수박이 꿀처럼 달았다.', 井: '우물물이 아주 시원했다.', 葉: '옥수수 잎이 서걱거렸다.', 遠: '먼 산이 파랗게 보였다.' }],
  autumn: ['', '할머니와 단풍을 구경했다.', { 實: '처마 밑에 감이 매달렸다.', 丹: '단풍이 붉게 물들었다.', 菊: '노란 국화가 활짝 피었다.', 赤: '빨간 고추를 널어 말렸다.', 來: '대문으로 손님이 오셨다.', 落: '낙엽을 바스락 밟았다.' }],
  rail: ['해 질 녘 간이역', '할머니와 기차역에 갔다.', { 車: '저녁 기차가 들어왔다.', 驛: '작은 역이 참 예뻤다.', 鐵: '철길이 반짝반짝 빛났다.', 待: '의자에 앉아 기차를 기다렸다.', 夕: '저녁 해가 산을 넘어갔다.', 時: '벽에 걸린 시계를 보았다.' }],
  room: ['', '할머니 방에서 놀았다.', { 暖: '이불 속이 참 따뜻했다.', 夢: '베개를 베고 좋은 꿈을 꾸었다.', 寒: '창밖은 몹시 추웠다.', 話: '따르릉 전화가 왔다.', 針: '할머니 미싱이 드르륵 소리를 냈다.', 香: '귤 향기가 솔솔 났다.' }]
};
const MOOD = {
  sun: ['신나요', '참 신나는 하루였다.', '#e0a03a', 'M24 14a10 10 0 1 0 .01 0Z', 'M24 4v5M24 39v5M4 24h5M39 24h5M9.9 9.9l3.5 3.5M34.6 34.6l3.5 3.5M9.9 38.1l3.5-3.5M34.6 13.4l3.5-3.5'],
  cloud: ['느긋해요', '느긋한 하루였다.', '#c9cfcf', 'M14 36a8 8 0 0 1-.6-16A11 11 0 0 1 34.6 18 9 9 0 0 1 34 36Z', ''],
  rain: ['속상해요', '조금 속상한 하루였다.', '#9fb4c4', 'M14 30a8 8 0 0 1-.6-16A11 11 0 0 1 34.6 12 9 9 0 0 1 34 30Z', 'M16 35l-2.5 7M25 35l-2.5 7M34 35l-2.5 7']
}, NOTE = {
  '': ['우리 강아지,', '오늘도 애썼다.'], sun: ['네가 웃으니', '할미도 좋구나.', '또 놀러 가자.'], cloud: ['쉬엄쉬엄', '하는 것도 좋지.', '잘했다.'], rain: ['속상한 날도 있지.', '할미가 꼭', '안아 주마.']
};
const Diary = (() => {
  const N = 13, F = "'Gowun Batang',serif", T = "'Song Myung',serif", COUNT = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'];
  const lay = t => { const R = [[]]; for (const w of t.split(' ')) { let r = R.at(-1); if (r.length && r.length + 1 + w.length > N) R.push(r = []); if (r.length) r.push(''); r.push(...w); } return R; };
  function rows(w) { // 여섯 줄 안에 드는 가장 긴 글
    const D = w.diary, Q = DIARY[D.k] || DIARY.home, S = D.L.map(c => Q[2][c]).filter(Boolean), a = S[0], b = S.length > 1 ? S.at(-1) : '', n = w.chars.length, m = MOOD[D.mood]?.[1], c = `오늘은 ${COUNT[n] || n} 글자를 썼다.`;
    for (const L of [[Q[1], a, b, c, m], [Q[1], a, c, m], [Q[1], c, m]]) { const R = lay(L.filter(Boolean).join(' ')); if (R.length <= 6) return R; } return lay(Q[1]);
  }
  const title = w => DIARY[w.diary.k]?.[0] || SEEKS[w.diary.k]?.name || DIARY.home[0], photo = w => pic(`img/d-${DIARY[w.diary.k] ? w.diary.k : 'home'}.webp`);
  const sky = w => ({ rain: '비', snow: '눈', room: '눈', night: '맑은 밤', kang: '맑은 밤' })[w.diary.k] || (w.diary.k === 'home' && w.diary.wx === 'rain' ? '비' : '맑음');
  const ready = w => Promise.all([photo(w), grain, ...w.chars.map(q => pic(q.u))].map(p => p.complete ? 0 : new Promise(r => { p.addEventListener('load', r, { once: true }); p.addEventListener('error', r, { once: true }); })).concat((L => [`20px ${T}`, `20px ${F}`].map(f => document.fonts?.load(f, L).catch(() => { })))(words(w))));
  // 글꼴은 조각으로 나뉘어 있어, 일기에 나올 글자를 미리 다 불러 둔다
  const words = w => [...new Set([title(w), DIARY[w.diary.k]?.[1], ...Object.values(DIARY[w.diary.k]?.[2] || {}), ...Object.values(MOOD).map(m => m[1]), ...Object.values(NOTE).flat(), ...COUNT, ...w.chars.map(q => HUN[q.c][0] + HUN[q.c][1]), '할머니 한마디 오늘은 글자를 썼다. 0123456789월일·맑은밤음비눈'].join(''))].join('');
  const icon = k => `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="${MOOD[k][3]}" fill="${MOOD[k][2]}"/><path d="${MOOD[k][3]}${MOOD[k][4]}" fill="none" stroke="#4a3a2c" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  function draw(w) {
    const K = 1.4, W = 920, H = 1520, c = Scene.cv(W * K, H * K), g = c.getContext('2d'), D = w.diary, [, m, d] = w.day.split('-').map(Number), ok = p => p.complete && p.naturalWidth; g.scale(K, K);
    g.fillStyle = '#e9dfc8'; g.fillRect(0, 0, W, H); g.fillStyle = '#fbf6e8'; g.fillRect(32, 32, W - 64, H - 64); if (ok(grain)) { g.fillStyle = g.createPattern(grain, 'repeat'); g.fillRect(0, 0, W, H); } g.strokeStyle = '#8d7455'; g.lineWidth = 3; g.strokeRect(32, 32, W - 64, H - 64);
    g.textBaseline = 'alphabetic'; g.fillStyle = '#2b221a'; g.textAlign = 'left'; g.font = `50px ${T}`; g.fillText(title(w), 66, 110, 490); g.fillStyle = '#6d5a45'; g.textAlign = 'right'; g.font = `30px ${F}`; let x = 854; if (MOOD[D.mood]) { g.save(); g.translate(x - 54, 62); g.scale(1.12, 1.12); g.fillStyle = MOOD[D.mood][2]; const p = new Path2D(MOOD[D.mood][3]); g.fill(p); g.strokeStyle = '#4a3a2c'; g.lineWidth = 2.2; g.lineCap = g.lineJoin = 'round'; g.stroke(p); g.stroke(new Path2D(MOOD[D.mood][4])); g.restore(); x -= 70; } g.fillText(`${m}월 ${d}일 · ${sky(w)}`, x, 108);
    g.beginPath(); g.moveTo(66, 141); g.lineTo(854, 141); g.stroke(); const P = photo(w); if (ok(P)) g.drawImage(P, 66, 164, 788, 524); g.strokeRect(66, 164, 788, 524);
    const R = rows(w), s = 788 / N, y0 = 711; g.strokeStyle = '#b9c9a8'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i <= R.length; i++) { g.moveTo(66, y0 + i * s); g.lineTo(854, y0 + i * s); } for (let i = 0; i <= N; i++) { g.moveTo(66 + i * s, y0); g.lineTo(66 + i * s, y0 + R.length * s); } g.stroke();
    g.fillStyle = '#2b221a'; g.textAlign = 'center'; g.font = `38px ${F}`; R.forEach((r, j) => r.forEach((t, i) => t && g.fillText(t, 66 + (i + .5) * s, y0 + (j + .5) * s + 13)));
    // 아이가 쓴 글씨는 왼쪽, 할머니 한마디와 도장은 오른쪽
    const top = y0 + R.length * s + 34, h = 1466 - top, w0 = 540, n = w.chars.length; let C = 1, z = 0; for (let k = 1; k <= n; k++) { const q = Math.min(w0 / k, h / Math.ceil(n / k) / 1.26, 190); if (q > z + .5) { z = q; C = k; } }
    const rw = Math.ceil(n / C), bx = w0 / C, by = Math.min(h / rw, z * 1.42), oy = top + (h - by * rw) / 2; w.chars.forEach((q, i) => { const p = pic(q.u), cx = 60 + (i % C + .5) * bx, cy = oy + (i / C | 0) * by; if (ok(p)) g.drawImage(p, 6, 6, 372, 372, cx - z / 2, cy, z, z); g.fillStyle = '#4a3a2c'; g.font = `${Math.max(21, Math.min(29, z * .2))}px ${F}`; g.fillText(`${HUN[q.c][0]} ${HUN[q.c][1]}`, cx, cy + z * 1.17, bx - 6); });
    const L = ['할머니 한마디', ...NOTE[D.mood || '']], lh = 47, gh = L.length * lh + 122, gy = top + (h - gh) / 2; g.fillStyle = '#b3311f'; L.forEach((t, i) => { g.font = `${i ? 34 : 28}px ${T}`; g.fillText(t, 734, gy + 34 + i * lh, 236); }); g.save(); g.translate(734, gy + L.length * lh + 72); g.rotate(-.04); g.globalCompositeOperation = 'multiply'; g.globalAlpha = .93; g.drawImage(sealArt(w.seal, w.name, 260, w.ink), -48, -48, 96, 96); g.restore(); return c;
  }
  return { draw, ready, icon, title, photo, text: w => rows(w).map(r => r.map(t => t || ' ').join('')).join(' ') };
})();
