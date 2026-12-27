{
const $ = i => document.getElementById(i), room = $('room'), { cv, rnd } = Scene, TAU = Math.PI * 2;
// three ways to lay out the room: a phone, a tablet held upright, and a wide screen (a tablet on its side, or a computer)
const mouse = matchMedia('(hover:hover) and (pointer:fine)').matches && !(navigator.maxTouchPoints > 1 && /iPad|Android|Mac/.test(navigator.userAgent)); let fit;
function refit() { const w = innerWidth, h = innerHeight, f = w >= 900 && h >= 500 && w / h >= 1.12 ? 'wide' : w >= 600 && h >= 760 ? 'tall' : 'phone', was = fit; fit = f; document.documentElement.dataset.fit = f; document.documentElement.dataset.hand = mouse ? 'mouse' : 'touch'; return was !== f; }
refit(); const wide = () => fit === 'wide';
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const PLACES = { cottage: ['산속 오두막집', '종이문 너머 소나무와 대숲'], office: ['변호사 사무실', '법서 가득한 서가와 큰 창'], sea: ['바닷가 정자', '난간 너머 물결과 돛배'], temple: ['산중 사찰', '목탁 소리와 향 한 자루'] };
const WX = {
  rain: ['비 오는 날', '<path d="M7 14a4 4 0 0 1 .5-8 5 5 0 0 1 9.5 1.5A3.3 3.3 0 0 1 17 14zM8 17l-1 3M12 17l-1 3M16 17l-1 3"/>'],
  wind: ['바람 부는 날', '<path d="M3 9h11a3 3 0 1 0-3-3M3 13h15a3 3 0 1 1-3 3M3 17h7a2 2 0 1 1-2 2"/>'],
  birds: ['새 우는 날', '<path d="M3 13c4 0 5-2 7-5 1.500-2.500 6-3 7 0l4 1-3.500 1.500C17 16 13 18 9 17l-4 3 1-4z"/><path d="M14.500 8.500v.1"/>']
};
const PAPERS = { dubang: ['두방', '정사각, 한 손 크기', 27, 24], banjeol: ['반절', '세로로 길게 35×135', 35, 118], jeonji: ['국전지', '넉넉한 세로 70×100', 70, 100], hoeng: ['횡액', '가로로 펼친 현판', 110, 40], yeopseo: ['엽서', '작은 선물용', 10, 15] };
const TONES = { white: ['맑은 흰빛', [.972, .962, .935]], cream: ['우린 미색', [.958, .926, .855]], old: ['묵은 누런빛', [.905, .838, .715]] };
const FONTS = {
  strong: [['East Sea Dokdo', '동해독도체', '거친 붓결이 살아 있음'], ['Dokdo', '독도체', '굵고 꿋꿋함'], ['Yeon Sung', '연성체', '또박또박 눌러 쓴 붓']],
  soft: [['Nanum Brush Script', '나눔손글씨 붓', '흐르듯 이어짐'], ['Song Myung', '송명체', '단정하고 고움']]
};
const HANJA = {
  strong: [['Yuji Boku', '유지 먹글씨체', '붓끝이 살아 있는 해서'], ['Zen Antique', '젠 앤티크체', '굵고 예스러운 획']],
  soft: [['LXGW WenKai TC', '샤우 문해체', '맑고 가는 해서'], ['Iansui', '연수체', '고운 손글씨 결'], ['Zen Kurenaido', '젠 구레나이체', '가늘게 흐르는 붓']]
};
const WORDS = { // gathered by the mood one sits down in, not by where the scroll will hang
  '고단할 제': [['고진감래', '苦盡甘來', '쓴 것이 다하면 단 것이 온다'], ['전화위복', '轉禍爲福', '화가 바뀌어 복이 된다'], ['새옹지마', '塞翁之馬', '길흉은 미리 알 수 없다'], ['상선약수', '上善若水', '가장 좋은 것은 물과 같다'], ['대기만성', '大器晩成', '큰 그릇은 늦게 이루어진다'], ['안분지족', '安分知足', '제 분수에 만족할 줄 안다'], ['우공이산', '愚公移山', '꾸준하면 산도 옮긴다'], ['수적천석', '水滴穿石', '물방울이 바위를 뚫는다'], ['마부작침', '磨斧作針', '도끼를 갈아 바늘을 만든다'], ['초지일관', '初志一貫', '처음 뜻을 끝까지 지킨다'], ['임중도원', '任重道遠', '맡은 일은 무겁고 갈 길은 멀다']],
  '송사할 제': [['사필귀정', '事必歸正', '모든 일은 바르게 돌아간다'], ['파사현정', '破邪顯正', '그릇됨을 깨고 바름을 드러낸다'], ['승승장구', '乘勝長驅', '이긴 기세로 나아간다'], ['백전백승', '百戰百勝', '싸울 때마다 반드시 이긴다'], ['정정당당', '正正堂堂', '바르고 떳떳하다'], ['파죽지세', '破竹之勢', '대나무를 쪼개는 기세'], ['권토중래', '捲土重來', '힘을 길러 다시 일어선다'], ['기사회생', '起死回生', '다 진 판을 되살린다'], ['유비무환', '有備無患', '준비하면 근심이 없다']],
  '뜻 세울 제': [['신의성실', '信義誠實', '믿음과 성실이 먼저다'], ['공명정대', '公明正大', '떳떳하고 바르다'], ['선공후사', '先公後私', '공을 먼저, 사를 나중에'], ['시시비비', '是是非非', '옳고 그름을 분명히 가린다'], ['수처작주', '隨處作主', '어디서든 주인으로 산다'], ['견리사의', '見利思義', '이익 앞에서 의를 생각한다'], ['불편부당', '不偏不黨', '어느 쪽에도 치우치지 않는다'], ['실사구시', '實事求是', '사실에서 옳음을 찾는다'], ['정본청원', '正本淸源', '근본을 바로잡고 근원을 맑힌다'], ['극기복례', '克己復禮', '나를 이기고 예로 돌아간다'], ['호연지기', '浩然之氣', '거침없이 넓고 큰 기개'], ['거안사위', '居安思危', '편할 때 위태로움을 생각한다'], ['무치지치', '無恥之恥', '부끄러움 모름이 곧 부끄러움이다'], ['면기난부', '免飢難富', '굶주림은 면하지만 부자 되기는 어렵다']],
  '벗 사귈 제': [['역지사지', '易地思之', '처지를 바꾸어 생각한다'], ['화이부동', '和而不同', '어울리되 휩쓸리지 않는다'], ['해불양수', '海不讓水', '바다는 어떤 물도 마다하지 않는다'], ['경천애인', '敬天愛人', '하늘을 공경하고 사람을 사랑한다'], ['무신불립', '無信不立', '믿음이 없으면 설 수 없다'], ['언행일치', '言行一致', '말과 행동이 같다'], ['과유불급', '過猶不及', '지나침은 모자람과 같다'], ['결자해지', '結者解之', '맺은 사람이 풀어야 한다'], ['타산지석', '他山之石', '남의 잘못도 내 거울이 된다'], ['교학상장', '敎學相長', '가르치고 배우며 함께 자란다']],
  '글 읽을 제': [['온고지신', '溫故知新', '옛것을 익혀 새것을 안다'], ['절차탁마', '切磋琢磨', '옥을 다듬듯 갈고닦는다'], ['격물치지', '格物致知', '이치를 파고들어 앎에 이른다'], ['법고창신', '法古創新', '옛것을 본받아 새것을 만든다'], ['일이관지', '一以貫之', '하나로 꿰뚫는다'], ['지행합일', '知行合一', '아는 대로 행한다'], ['심사숙고', '深思熟考', '깊이 생각하고 거듭 살핀다'], ['전미개오', '轉迷開悟', '헤매던 마음이 깨달음에 이른다'], ['변동불거', '變動不居', '세상은 멈추지 않고 변한다']],
  '축하할 제': [['개업대길', '開業大吉', '문을 열어 크게 길하다'], ['사업번창', '事業繁昌', '하는 일이 번성한다'], ['일취월장', '日就月將', '날로 달로 나아간다'], ['전도양양', '前途洋洋', '앞길이 넓고 밝다'], ['문전성시', '門前成市', '문 앞이 장터처럼 붐빈다'], ['만사여의', '萬事如意', '모든 일이 뜻과 같다'], ['금상첨화', '錦上添花', '비단 위에 꽃을 더한다']],
  '해 바뀔 제': [['근하신년', '謹賀新年', '삼가 새해를 축하합니다'], ['송구영신', '送舊迎新', '묵은해를 보내고 새해를 맞는다'], ['만사형통', '萬事亨通', '모든 일이 뜻대로 풀린다'], ['소원성취', '所願成就', '바라는 바를 이룬다'], ['입춘대길', '立春大吉', '봄을 맞아 크게 길하다'], ['건양다경', '建陽多慶', '맑은 날에 경사가 많다'], ['무병장수', '無病長壽', '병 없이 오래 산다'], ['운수대통', '運數大通', '운이 크게 트인다'], ['삼양개태', '三陽開泰', '봄기운이 일어 좋은 운이 열린다'], ['제구포신', '除舊布新', '묵은 것을 덜고 새것을 편다'], ['운외창천', '雲外蒼天', '구름 너머에 푸른 하늘이 있다'], ['봉산개도', '逢山開道', '산을 만나면 길을 연다'], ['시화연풍', '時和年豊', '시절이 평화롭고 해마다 풍년이 든다'], ['수복강녕', '壽福康寧', '오래 살고 복되며 건강하고 평안하다'], ['국태민안', '國泰民安', '나라가 태평하고 백성이 편안하다']]
};
const COL = { ink: ['먹', [.075, .068, .07], 1.02], red: ['연지', [.74, .10, .19], .95], yellow: ['등황', [.94, .66, .10], .95], green: ['녹', [.33, .50, .24], .95], blue: ['쪽', [.13, .30, .54], .9], brown: ['대자', [.60, .31, .17], .9], water: ['물', [1, 1, 1], 0] };
const CONC = { ink: [1, .42, .16], etc: [1.05, .6, .3] };

const def = { place: 'cottage', wx: 'rain', tool: { stone: 1, stick: 1, brush: 1, weight: 1 }, paper: 'dubang', tone: 'white', kind: 'word', word: '대기만성', own: '', art: 'plum', script: 'hanja', font: 'East Sea Dokdo', hfont: 'Yuji Boku', v: 2, name: '', ho: '', nm: '', job: '', who: 'yubi', met: false, sign: true, easy: true };
let st = { ...def }; try { const s = JSON.parse(localStorage.getItem('seoye') || '{}'); if (s.v !== 2) delete s.script; st = { ...def, ...s, v: 2, tool: { ...def.tool, ...s.tool } }; } catch { }
for (const k in def) if (typeof st[k] !== typeof def[k]) st[k] = def[k]; if (!['word', 'art', 'free'].includes(st.kind)) st.kind = 'word';
if (!PAPERS[st.paper]) st.paper = 'dubang'; if (!TONES[st.tone]) st.tone = 'white'; if (!Art.ITEMS[st.art]) st.art = 'plum'; if (!PLACES[st.place]) st.place = 'cottage'; if (!WX[st.wx]) st.wx = 'rain';
const save = () => { try { localStorage.setItem('seoye', JSON.stringify(st)); } catch { } };
const allFonts = [...FONTS.strong, ...FONTS.soft], allWords = Object.values(WORDS).flat(); if (!allWords.some(w => w[0] === st.word)) st.word = def.word;
if (!Teacher.WHO[st.who]) st.who = 'yubi';
if (!allFonts.some(f => f[0] === st.font)) st.font = def.font;
if (![...HANJA.strong, ...HANJA.soft].some(f => f[0] === st.hfont)) st.hfont = def.hfont;
const hanjaOn = () => st.own ? /[\u3400-\u9fff\uf900-\ufaff]/.test(st.own) : st.script === 'hanja';
const typeName = () => { const hj = hanjaOn(), L = hj ? HANJA : FONTS; return ([...L.strong, ...L.soft].find(f => f[0] === (hj ? st.hfont : st.font)) || L.strong[0])[1]; };
const isStrong = () => hanjaOn() ? HANJA.strong.some(f => f[0] === st.hfont) : FONTS.strong.some(f => f[0] === st.font);

const JOBS = ['변호사', '판사', '검사', '선생'], job = () => st.job || '선생', named = () => st.nm && `${st.nm} ${job()}`; // nobody is taken for a lawyer without saying so
if (!JOBS.includes(st.job)) st.job = '';
const placeName = k => k !== 'office' ? PLACES[k][0] : { 변호사: '변호사 사무실', 판사: '판사실', 검사: '검사실' }[st.job] || '고요한 사무실';
const byName = () => job() === '선생' ? [st.ho, st.nm].filter(Boolean).join(' ') : title(); // nobody signs with an honorific
const title = () => [st.ho, named()].filter(Boolean).join(' '), me = () => title() || Teacher.call(st.who, job()), line = k => Teacher.line(st.who, k, me(), job()), sealName = () => (st.name || st.ho || st.nm || '묵향').slice(0, 4);
const talk = (k, t) => `<div class="talk"><canvas data-face="${st.who}" aria-hidden="true"></canvas><p><b>${Teacher.WHO[st.who][0]} 선생</b><span class="line-t">${esc(t || line(k))}</span></p></div>`, faces = el => el.querySelectorAll('[data-face]').forEach(c => Teacher.draw(c, c.dataset.face));
let step = 'setup', page = st.met ? 5 : 0, from = 5, fresh = !st.met, trip = false, group, greet = 'hello', level = 0, ink, tool = { c: 'ink', k: 0, size: 1, firm: true, wet: 1, guide: true }, artStep = 0, base = 20, cells = [], view = { x: 0, y: 0, z: 1, w: 0, h: 0 }, sealAt = null, sealed = false, silk = 0, wood = 0, demo = null, sayT;
const say = (t, ms) => { $('say').textContent = t; clearTimeout(sayT); if (ms) sayT = setTimeout(() => { $('say').textContent = ''; }, ms); };
const smell = () => { $('incense').setAttribute('aria-pressed', Scene.lit); $('incense').setAttribute('aria-label', Scene.lit ? '향 끄기' : '향 피우기'); };
const sea = () => st.place === 'sea', temple = () => st.place === 'temple'; let was; // the pavilion has no walls: what is written there becomes a name board
function seat() { if (sea() && !st.pb) { st.pb = st.paper; if (st.kind === 'word') st.paper = 'hoeng'; save(); } else if (!sea() && st.pb) { if (st.paper === 'hoeng') st.paper = st.pb; st.pb = ''; save(); } }
function air() { room.classList.toggle('board', sea()); if (was && was !== st.place) { wall = []; Scene.hang([]); showWall(); } was = st.place; Scene.set(st.place, st.wx); Sound.mood(st.wx, st.place); $('incense').hidden = st.place !== 'temple'; if (st.place !== 'temple') Scene.light(false); smell(); $('weather').innerHTML = `<svg viewBox="0 0 24 24">${WX[st.wx][1]}</svg>`; $('weather').setAttribute('aria-label', `날씨 바꾸기, 지금은 ${WX[st.wx][0]}`); }
const muteIcon = () => { $('mute').innerHTML = `<svg viewBox="0 0 24 24"><path d="M4 10v4h3l5 4V6L7 10z"/>${Sound.on ? '<path d="M15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>' : '<path d="M16 10l5 5M21 10l-5 5"/>'}</svg>`; };
function go(s) { if (s === 'setup' && step !== 'setup') say(''); step = s; if (s !== 'write') { $('tip').classList.remove('on'); $('tray').classList.remove('open', 'help'); } room.dataset.step = s; Scene.calm(s === 'write' || s === 'seal'); if (s !== 'hang') Scene.look(s === 'look'); mine(); }
function mine() { $('mine').hidden = !(step === 'setup' && wall.length && (Scene.wall || sea())); $('mine').textContent = sea() ? '내 현판' : '내 족자'; }
function home() { page = 5; fresh = trip = false; sheet(); go('setup'); }

/* ---------- choosing ---------- */
const press = (on, attr, inner, cls = 'card') => `<button class="${cls}" ${attr} aria-pressed="${on}">${inner}</button>`;
// one phrase is offered each day; the rest wait behind the name of their group
const MOODS = ['오늘의 글', ...Object.keys(WORDS)], ASIDE = ['서체', '직접 쓰기', '내 이름'];
const dawn = () => { const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
const daily = () => { // six for the day, one from each mood (13 shares no factor with any list, so each phrase gets its day); new year's greetings only around the new year
  const n = dawn(), d = new Date(), ny = d.getMonth() === 0 || (d.getMonth() === 11 && d.getDate() > 19), K = Object.keys(WORDS).filter(k => k !== '축하할 제' && (ny || k !== '해 바뀔 제')), L = K.map((k, i) => WORDS[k][(n * 13 + i * 3) % WORDS[k].length]), r = n % L.length; return [...L.slice(r), ...L.slice(0, r)];
};
const today = () => daily()[0];
const names = () => [byName(), job() === '선생' ? st.nm : named(), st.ho].filter((v, i, L) => v && L.indexOf(v) === i);
const kin = () => st.own ? (names().includes(st.own) ? '내 이름' : '직접 쓰기') : daily().some(w => w[0] === st.word) ? MOODS[0] : Object.keys(WORDS).find(k => WORDS[k].some(w => w[0] === st.word)) || MOODS[0];
const PAGES = [
  () => `<h1>묵향 서예방</h1><p>법조인을 위한 고요한 글방</p>${talk(greet)}<div class="who2"><div><label for="ho">호</label><button id="noho">아직 없습니다</button><input type="text" id="ho" maxlength="4" autocomplete="off" placeholder="예: 묵향" value="${esc(st.ho)}"></div><div><label for="nmv">성함</label><span class="nmw"><input type="text" id="nmv" maxlength="5" autocomplete="off" placeholder="홍길동" value="${esc(st.nm)}"><select id="job" aria-label="직함">${st.job ? '' : '<option value="" selected>직함</option>'}${JOBS.map(j => `<option${j === st.job ? ' selected' : ''}>${j}</option>`).join('')}</select></span></div></div><h2>모실 서예 선생님</h2><div class="pair three">${Object.entries(Teacher.WHO).map(([k, v]) => press(st.who === k, `data-who="${k}"`, `<canvas data-face="${k}"></canvas><b>${v[0]}</b><small>${v[1]}</small>`)).join('')}</div>`,
  () => `${talk('room')}<h2>어디에 앉을까요</h2><div class="pair">${Object.entries(PLACES).map(([k, v]) => press(st.place === k, `data-set="place:${k}"`, `<canvas class="mini" data-mini="${k}"></canvas><b>${placeName(k)}</b>`)).join('')}</div><h2>바깥 날씨</h2><div class="pair">${Object.entries(WX).map(([k, v]) => press(st.wx === k, `data-set="wx:${k}"`, `<canvas class="mini" data-mini="${k}"></canvas><b>${v[0]}</b>`)).join('')}</div>
  ${trip ? '' : `<details><summary>소리와 서체의 출처</summary><ul><li>소리는 모두 CC0(저작권 포기) 녹음입니다. 빗소리 hoshisato, 산바람 kyles, 숲새 pborel, 돌 가는 소리 j1987, 연적 물소리 KVV_Audio, 계곡물 TRP, 풀벌레 leonelmail, 먼 천둥 Kragnour, 댓잎 csargent9, 풍경 WilliamJMeyer, 올빼미 sound368, 파도와 갈매기 bruno.auzet, 목탁 jonopodmore(이상 Freesound), 종이 넘기는 소리와 낙관 소리 Kenney.</li><li>서체는 모두 SIL 오픈폰트 라이선스로, 상업적 이용이 가능한 무료 서체입니다. 동해독도체(윤디자인), 독도체(폰트릭스), 연성체(배달의민족), 나눔손글씨 붓(네이버), 송명체, 고운바탕, 한자는 Yuji Boku(기누타 폰트), Zen Antique·Zen Kurenaido(와타나베 요시미치), LXGW WenKai TC, Iansui(버트슨). </li><li>뜻을 세우고 궁리한 이는 사람이오. 그림과 만듦새에는 AI의 손을 빌렸음을 밝혀 두오.</li></ul></details>`}`,
  () => `${talk('tools')}<h2>서예 용품 한 벌</h2><div class="row">${Tools.SETS.map((s, i) => press(Object.values(st.tool).every(v => v === i), `data-kit="${i}"`, `<b>${s}</b><small>${['가장 단출한 한 벌', '손때 묻은 살림', '공들여 만든 한 벌', '더없이 귀한 한 벌'][i]}</small>`)).join('')}</div>${Object.entries(Tools.INFO).map(([k, v]) => `<h2>${v.name}</h2><div class="row">${v.items.map((t, i) => press(st.tool[k] === i, `data-tool="${k}:${i}"`, `<canvas data-thumb="${k}:${i}"></canvas><b>${t[0]}</b><small>${t[1]}</small>`)).join('')}</div>`).join('')}`,
  () => `${talk('paper')}<h2>한지 크기</h2><div class="row">${Object.entries(PAPERS).map(([k, v]) => { const m = 84 / Math.max(v[2], v[3]) * (k === 'yeopseo' ? .6 : k === 'dubang' ? .75 : 1); return press(st.paper === k, `data-set="paper:${k}"`, `<span class="sz"><i style="width:${v[2] * m}px;height:${v[3] * m}px;background:rgb(${TONES[st.tone][1].map(c => c * 255 | 0)})"></i></span><b>${v[0]}</b><small>${v[1]}</small>`); }).join('')}</div><h2>종이 빛깔</h2><div class="pair">${Object.entries(TONES).map(([k, v]) => press(st.tone === k, `data-set="tone:${k}"`, `<span style="height:34px;border-radius:3px;background:rgb(${v[1].map(c => c * 255 | 0)});box-shadow:inset 0 0 0 1px #cdbd9c"></span><b>${v[0]}</b>`)).join('')}</div>`,
  () => {
    const K = [['word', '글씨 쓰기'], ['art', '난·사군자'], ['free', '마음대로']]; let h = `${talk({ word: 'word', art: 'draw', free: 'free' }[st.kind])}<div class="pair kinds">${K.map(([k, n]) => press(st.kind === k, `data-set="kind:${k}"`, `<b>${n}</b>`)).join('')}</div>`;
    if (st.kind === 'word') {
      const han = st.script === 'han', g = group || kin(), card = w => press(st.word === w[0] && !st.own, `data-word="${w[0]}"`, `<em style='font-family:${face()}'>${han ? w[0] : w[1]}</em><b>${han ? w[1] : w[0]}</b><small>${w[2]}</small>`, 'card word');
      h += `<div class="moods">${MOODS.map(k => `<button data-group="${k}" aria-pressed="${k === g}">${k}</button>`).join('')}</div>`;
      h += `<div class="aside">${ASIDE.filter(k => k !== '내 이름' || names().length).map(k => `<button data-group="${k}" aria-pressed="${k === g}"${k === '서체' ? ` class="face"><b>서체</b><span>${typeName()}</span>` : `>${k}`}</button>`).join('')}</div>`;
      const L = g === MOODS[0] ? daily() : WORDS[g]; if (L) h += `<div class="words">${L.map(card).join('')}</div>`;
      if (g === '내 이름') h += `<div class="stack">${names().map(w => press(st.own === w, `data-own="${esc(w)}"`, `<em style='font-family:${face()};font-size:22px'>${esc(w)}</em>`, 'card word wide')).join('')}</div>`;
      if (g === '직접 쓰기') h += `<div class="field"><label for="own">한자·한글 12자까지</label><input type="text" id="own" maxlength="13" placeholder="예: 平安, 봄이 온다" value="${esc(st.own)}"></div>`;
      if (g === '서체') { const hj = hanjaOn(), sample = [...text().replace(/\s/g, '')].slice(0, 4).join(''); h += `<div class="go" style="padding-block:4px"><div class="seg">${[['hanja', '한자'], ['han', '한글']].map(([k, n]) => `<button data-set="script:${k}" aria-pressed="${st.script === k}">${n}</button>`).join('')}</div></div>`; for (const [k, n] of [['strong', '강한 서체'], ['soft', '부드러운 서체']]) h += `<h2>${n}</h2><div class="words fonts">${(hj ? HANJA : FONTS)[k].map(x => press((hj ? st.hfont : st.font) === x[0], `data-font="${x[0]}"`, `<em style='font-family:${hj ? face(x[0]) : face('', x[0])}'>${esc(sample)}</em><b>${x[1]}</b>`, 'card fnt')).join('')}</div>`; }
    } else if (st.kind === 'art') h += `<div class="arts">${Object.entries(Art.ITEMS).map(([k, v]) => press(st.art === k, `data-set="art:${k}"`, `<canvas data-art="${k}"></canvas><b>${v[0]}</b><small>${v[1]}</small>`)).join('')}</div>`;
    return h;
  },
  () => { // 5: where a returning lawyer starts
    const n = shelf().length, card = (id, a, b, c, hj) => `<button class="card big" id="${id}"><span><b>${a}</b><small>${b}</small></span><em${hj ? ` style='font-family:${face()}'` : ''}>${esc(c)}</em></button>`;
    return `<h1>묵향 서예방</h1>${talk('home')}<div class="stack">${draft ? card('resume', '이어 쓰기', `${when(draft.at)} 쓰던 글`, draft.t, draft.st.kind === 'word') : ''}${card('begin', '글 쓰러 가기', '앉을 자리부터 고르기', '')}${card('album', '작품첩', n ? '그동안 완성한 작품' : '완성하면 여기 모입니다', n ? n + '점' : '')}${card('change', '바꾸기', '글감과 방, 용품, 선생님', '')}</div><p class="by">글방 주인 <em>法大君</em><small>뜻은 사람이 세우고, 손은 AI에게 빌렸소</small></p>`;
  },
  () => { const L = shelf(); return `<h1>작품첩</h1>${talk('album', L.length ? '' : line('empty'))}<div class="grid">${L.map(w => `<button class="card work" data-work="${esc(w.id)}"><img src="${esc(w.th)}" alt=""><b>${esc(w.t)}</b><small>${day(w.at)}${w.hung ? ' · 걸림' : w.gave ? ' · 선물' : ''}</small></button>`).join('')}</div>`; },
  () => { // 7: everything that can be changed, with what is chosen now
    const v = Object.values(st.tool), L = [[4, '글감', subject()], [1, '방과 날씨', `${placeName(st.place)}, ${WX[st.wx][0]}`], [2, '용품', v.every(x => x === v[0]) ? Tools.SETS[v[0]] : '손수 고른 한 벌'], [3, '한지', `${PAPERS[st.paper][0]}, ${TONES[st.tone][0]}`], [0, '호와 선생님', `${title() ? title() + ', ' : ''}${Teacher.WHO[st.who][0]} 선생`]];
    if (anew) return `${talk('reset')}<div class="stack list"><button class="card big" id="renew"><b>처음으로 되돌리기</b><small>호와 방, 용품을 새로 고르기</small></button><button class="card big" id="keepall"><b>그대로 두기</b><small>아무것도 바꾸지 않기</small></button></div>`;
    return `${talk('change', how && HOW())}<div class="stack list">${L.map(([p, a, b]) => `<button class="card big" data-page="${p}"><b>${a}</b><small>${esc(b)}</small></button>`).join('')}<div class="duo">${asApp() ? '' : '<button class="card big" id="toHome"><b>홈 화면에 추가</b></button>'}<button class="card big" data-page="8"><b>길잡이</b></button><button class="card big" id="reset"><b>초기화</b></button></div></div>`;
  },
  () => `<h1>글방 길잡이</h1>${talk('tour')}<ol class="tour">${TOUR.map(([n, a, b]) => `<li><em>${n}</em><p><b>${a}</b><span class="line-t">${b}</span></p></li>`).join('')}</ol>`, // 8: the way through, shown once at the start
  () => `<h1>묵향 서예방</h1><p>법조인을 위한 고요한 글방</p>${talk('door')}<div class="stack list"><button class="card big" id="goout"><b>바깥 창으로 옮기기</b><small>그림을 저장할 수 있소</small></button><button class="card big" id="stayin"><b>여기서 쓰기</b><small>화면을 찍어 간직하오</small></button></div>` // 9: the door, only for those who come through KakaoTalk
];
const TOUR = [['一', '자리와 글감을 고르오', '앉을 곳을 정하고, 마음에 닿는 글귀나 사군자를 고르시오.'], ['二', '먹을 가오', '벼루에 천천히 원을 그리면 먹빛이 깊어지오.'], ['三', '붓을 드오', '흐린 본을 따라 그으시오. 틀려도 되돌릴 수 있소.'], ['四', '낙관을 찍소', '이름을 새겨 맺고, 족자나 현판으로 거시오.'], ['五', '길이 간직하시오', '다 쓴 글과 그림은 작품첩에 남소. ‘출력·저장’을 눌러 그림으로 남기거나, 종이에 옮겨 벗에게 건네시오.']];
// put on the home screen: the browser's own prompt where there is one, otherwise the teacher tells the way
let offer = null, how = false, anew = false; addEventListener('beforeinstallprompt', e => { e.preventDefault(); offer = e; }); addEventListener('appinstalled', () => { offer = null; say('홈 화면에 놓았습니다', 4000); if (step === 'setup' && page === 7) sheet(true); });
const asApp = () => navigator.standalone || matchMedia('(display-mode: standalone)').matches, ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1);
// KakaoTalk opens links in a window of its own, where files cannot be saved: say so at the door, and lead the way out
const chat = /KAKAOTALK/i.test(navigator.userAgent);
function leaveChat() {
  location.href = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(location.href.split('#')[0]);
  setTimeout(() => { const t = page === 9 && $('sheet').querySelector('.line-t'); if (t && !document.hidden) t.textContent = ios ? '창이 열리지 않으면, 공유 단추를 누르고 사파리로 여시면 됩니다.' : '창이 열리지 않으면, 점 세 개를 누르고 다른 브라우저로 여시면 됩니다.'; }, 2500);
}
const HOW = () => { // Samsung's own browser keeps this under another name than Chrome does; KakaoTalk's window cannot do it at all
  const A = navigator.userAgent;
  const t = ios ? `${window.claude || chat ? '이 화면을 사파리로 여신 뒤, ' : ''}공유 단추를 누르고, ‘홈 화면에 추가’를 고르시면 됩니다.`
    : chat ? '카카오톡 안에서는 어렵습니다. 아래쪽 점 세 개를 누르고, ‘다른 브라우저로’ 여시지요.'
    : /SamsungBrowser/i.test(A) ? '아래쪽 줄 세 개를 누르고, ‘현재 페이지 추가’를 고른 뒤, ‘홈 화면’을 누르시면 됩니다.'
    : window.claude ? '이 화면을 인터넷 창으로 여시지요. 삼성 인터넷은 ‘현재 페이지 추가’, 크롬은 ‘홈 화면에 추가’입니다.'
    : '오른쪽 위 점 세 개를 누르고, ‘홈 화면에 추가’를 고르시면 됩니다.';
  return t.replace(/‘[^’]*’/g, q => q.replaceAll(' ', '\u00a0'));
};
const day = t => { const d = new Date(t); return `${d.getMonth() + 1}월\u00a0${d.getDate()}일`; }, when = t => new Date(t).toDateString() === new Date().toDateString() ? '오늘' : day(t) + '에';
function sheet(keep) { drawnAt = performance.now(); if (page !== 7) anew = false; $('sheet').dataset.page = page;
  const old = $('body')?.scrollTop, rows = keep ? [...$('sheet').querySelectorAll('.row')].map(r => r.scrollLeft) : [];
  $('sheet').innerHTML = `<div id="body">${PAGES[page]()}</div>${page === 5 || page === 9 ? '' : `<div class="go">${page === 4 || page > 5 || (page === 1 && trip) ? `<button class="sub" id="prev">${page > 5 && !(page === 8 && fresh) ? '돌아가기' : '이전'}</button>` : ''}${page === 4 && !fresh ? '<button class="sub" id="quick">바로 쓰기</button>' : ''}${page > 5 && !(page === 8 && fresh) ? '' : `<button class="main" id="next">${page === 8 ? '글귀 고르기' : page === 4 ? '먹 갈기' : page === 1 && trip ? '여기에 앉겠습니다' : fresh ? '가르침을 청합니다' : '이대로 하겠습니다'}</button>`}</div>`}`;
  if (keep) { $('body').scrollTop = old; $('sheet').querySelectorAll('.row').forEach((r, i) => { r.scrollLeft = rows[i] || 0; }); }
  $('sheet').querySelectorAll('[data-thumb]').forEach(c => { const [k, t] = c.dataset.thumb.split(':'); Tools.thumb(c, k, +t); });
  faces($('sheet')); $('sheet').querySelectorAll('[data-mini]').forEach(c => Scene.mini(c, c.dataset.mini));
  $('sheet').querySelectorAll('[data-art]').forEach(c => { c.width = 216; c.height = 270; const g = c.getContext('2d'); g.fillStyle = '#fdf9ee'; g.fillRect(0, 0, 216, 270); Art.steps(c.dataset.art).forEach(s => s[2].forEach(q => flat(g, q, .216, 0, 0, 1))); });
}
// leaving the choosing page takes a press of its own: one that began on that very button, a moment after the last choice
let drawnAt = 0, pressed = null, pressAt = 0; addEventListener('pointerdown', e => { pressed = e.target.closest?.('button')?.id || ''; pressAt = e.timeStamp; }, true);
$('sheet').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (page === 4 && (b.id === 'next' || b.id === 'quick') && e.detail && (pressed !== b.id || pressAt - drawnAt < 500)) return;
  if (b.id === 'goout') { leaveChat(); return; } if (b.id === 'stayin') { page = 0; Sound.play('page1', .7); sheet(); return; }
  if (b.id === 'quick') { const o = $('own'); if (o) { st.own = o.value.trim(); save(); } level = .85; startWrite(); return; } if (b.id === 'resume') { resume(); return; } if (b.id === 'album') { page = 6; sheet(); Sound.play('page1', .7); return; }
  if (b.id === 'toHome') { if (offer) { const o = offer; offer = null; o.prompt(); o.userChoice?.catch(() => { }); } else { how = true; sheet(true); $('body').scrollTop = 0; how = false; } return; }
  if (b.id === 'begin') { trip = true; page = 1; group = undefined; Sound.play('page1', .7); sheet(); return; }
  if (b.id === 'change') { page = 7; sheet(); Sound.play('page1', .7); return; } if (d.group) { const o = $('own'); if (o) { st.own = o.value.trim(); save(); } group = d.group; Sound.play('page2', .4, 1.2); sheet(true); const B = $('body'), at = group === '서체' && $('sheet').querySelector('.aside'); B.scrollTop = 0; if (at) B.scrollTop = at.getBoundingClientRect().top - B.getBoundingClientRect().top - 4; return; }
  if (b.id === 'reset' || b.id === 'keepall') { anew = b.id === 'reset'; Sound.play('page2', .6); sheet(); return; }
  if (b.id === 'renew') { for (const k in st) delete st[k]; Object.assign(st, structuredClone(def)); save(); air(); greet = 'hello'; page = 0; from = 5; fresh = true; group = undefined; Sound.play('page1', .8); sheet(); return; }
  if (d.page) { trip = false; page = +d.page; from = 7; group = undefined; if (!page) greet = st.ho ? 'ho' : 'noho'; sheet(); Sound.play('page1', .7); return; } if (d.work) { const w = works.find(x => x.id === d.work); if (w) openWork(w, 'album'); return; }
  if (!page) grab(); if (b.id === 'noho') { st.ho = ''; greet = 'noho'; save(); sheet(true); return; } if (d.who) { st.who = d.who; greet = greet === 'noho' ? 'noho' : st.ho ? 'ho' : 'hello'; save(); sheet(true); return; }
  if (d.own) { group = '내 이름'; st.own = d.own; save(); sheet(true); return; }
  if (b.id === 'next') { Sound.play('page1', .7); if (!page) { welcome(); trip = fresh; page = fresh ? 1 : 7; from = 0; group = undefined; sheet(); return; } if (page === 8) { page = 4; from = 8; sheet(); } else if (page === 1 && trip) { page = fresh ? 8 : 4; from = 1; group = undefined; sheet(); } else if (page < 4) { page = 7; sheet(); } else startGrind(); return; }
  if (b.id === 'prev') { Sound.play('page2', .7); if (page === 1 ? !fresh : (page > 5 && page !== 8) || from === 5) { home(); return; } if (page === 8 || page === 1) { page = page === 1 ? 0 : fresh ? 1 : 7; if (!page) greet = st.ho ? 'ho' : 'noho'; } else { page = from; if (page === 8) from = 0; if (page === 1) trip = true; } sheet(); return; }
  if (d.set) { const [k, v] = d.set.split(':'); st[k] = v; if (k === 'place') seat(); if (k === 'place' || k === 'wx') air(); if (k === 'paper' || k === 'tone') Sound.play('page2', .8); }
  if (d.kit) Object.keys(st.tool).forEach(k => { st.tool[k] = +d.kit; }); if (d.tool) { const [k, v] = d.tool.split(':'); st.tool[k] = +v; } if (d.word) { group ??= kin(); st.word = d.word; st.own = ''; } if (d.font) st[hanjaOn() ? 'hfont' : 'font'] = d.font;
  if (d.set || d.kit || d.tool || d.word || d.font) { save(); sheet(true); }
});
const welcome = () => { if (!st.met && st.word === def.word) st.word = today()[0]; st.met = true; save(); };
const grab = () => { if (!$('ho')) return; st.ho = $('ho').value.replace(/\s/g, ''); st.nm = $('nmv').value.replace(/\s/g, '').replace(new RegExp(`(${JOBS.join('|')})$`), ''); st.job = $('job').value; };
$('sheet').addEventListener('change', e => { if (e.target.id === 'ho' || e.target.id === 'nmv' || e.target.id === 'job') { grab(); greet = st.ho ? 'ho' : greet === 'noho' ? 'noho' : 'hello'; save(); const t = $('sheet').querySelector('.line-t'); if (t) t.textContent = line(greet); } if (e.target.id === 'own') { st.own = e.target.value.trim(); save(); $('sheet').querySelectorAll('[data-word]').forEach(x => x.setAttribute('aria-pressed', !st.own && x.dataset.word === st.word)); } });

/* ---------- grinding ---------- */
function startGrind() {
  const o = $('own'); if (o) { st.own = o.value.trim(); save(); } go('grind'); say('');
  $('tray').innerHTML = `${talk('pour')}<h3 id="gt">물 붓는 중</h3><div class="bar" role="progressbar" aria-label="먹빛"><i id="gb"></i></div><div class="line"><button class="sub" id="gauto" aria-pressed="false">저절로 갈기</button><button class="main" id="gdone" disabled>종이 펴기</button></div>`;
  faces($('tray')); $('gauto').onclick = () => { $('gauto').setAttribute('aria-pressed', Grind.auto()); }; $('gdone').onclick = startWrite; let txt = '';
  requestAnimationFrame(() => Grind.open(st.tool, (l, fast, pour) => {
    level = l; $('gb').style.width = l * 100 + '%'; $('gauto').setAttribute('aria-pressed', Grind.isAuto); $('gdone').disabled = l < .18; $('gdone').style.opacity = l < .18 ? .45 : 1;
    const t = pour < 1 ? ['pour', '물 붓는 중'] : fast ? ['fast', '너무 빠름'] : l < .02 ? ['g0', '맑은 물'] : l < .18 ? ['g1', '흐린 물'] : l < .5 ? ['g2', '옅은 먹'] : l < .85 ? ['g3', '알맞은 먹'] : ['g4', '짙은 먹'];
    if (txt !== t[0]) { txt = t[0]; $('gt').textContent = t[1]; $('tray').querySelector('.line-t').textContent = line(t[0]); }
  }));
}

/* ---------- paper ---------- */
function layout() {
  const T = $('table'), tray = wide() ? 0 : step === 'write' ? $('dock').offsetHeight + (fit === 'tall' ? $('drawer').offsetHeight + 22 : 14) : $('tray').offsetHeight; room.style.setProperty('--tray', tray + 'px'); const p = PAPERS[st.paper], A = p[2] / p[3], W = T.clientWidth, H = T.clientHeight, m = st.paper === 'yeopseo' ? .8 : 1; let h = Math.min(H - 26, (W - 24) / A) * m, w = h * A; view.w = w; view.h = h; view.z = 1; view.x = (W - w) / 2; view.y = (H - h) / 2 + 3; $('paper').style.width = w + 'px'; $('paper').style.height = h + 'px'; place(); if (step === 'write' && near) focus();
}
// the parts of the paper to work on, one at a time: a letter, the painting, or a stretch of a long sheet
let near = true, spot = 0;
const ZMAX = 7;
function spots() {
  const k = $('guide').width / ink.w; if (st.kind === 'word' && cells.length) return cells.map(([x, y, s]) => [x / k, y / k, s / k, s / k]);
  if (st.kind === 'art') { const [s, x, y] = field(); return [[x, y, 1000 * s, 1250 * s]]; }
  const T = $('table'), a = T.clientWidth / T.clientHeight, A = ink.w / ink.h, tall = A < a, long = tall ? ink.h : ink.w, win = tall ? ink.w / a : ink.h * a, n = long / win > 1.35 ? Math.ceil(long / win * 1.12) : 1;
  return n < 2 ? [[0, 0, ink.w, ink.h]] : Array.from({ length: n }, (_, i) => { const o = (long - win) * i / (n - 1); return tall ? [0, o, ink.w, win] : [o, 0, win, ink.h]; });
}
function focus(glide) {
  const T = $('table'), L = spots(); spot = Math.max(0, Math.min(L.length - 1, spot)); const [x, y, w, h] = L[spot], k = view.w / ink.w, W = T.clientWidth, H = T.clientHeight; near = true;
  view.z = Math.max(1, Math.min(ZMAX, (W - 16) / (w * k), (H - 12) / (h * k))); view.x = W / 2 - (x + w / 2) * k * view.z; view.y = H / 2 - (y + h / 2) * k * view.z; slide(glide); place();
}
// seen from afar, a tap on a letter goes to it; `wrote` remembers which letters the brush has touched
let wrote = new Set(), tapAt = null; const afar = () => { const s = spots()[spot], k = view.w / ink.w; return !!s && view.z < Math.max(1, Math.min(ZMAX, ($('table').clientWidth - 16) / (s[2] * k), ($('table').clientHeight - 12) / (s[3] * k))) * .75; }, cellAt = (x, y) => st.kind === 'word' && cells.length ? spots().findIndex(([X, Y, w, h]) => x >= X && x <= X + w && y >= Y && y <= Y + h) : -1;
function whole() { near = false; view.z = 1; slide(true); place(); }
function slide(on) { const p = $('paper'); p.style.transition = on ? 'transform .45s cubic-bezier(.3,.7,.2,1)' : 'none'; }
function place() { const T = $('table'), W = T.clientWidth, H = T.clientHeight, w = view.w * view.z, h = view.h * view.z; view.x = w < W ? (W - w) / 2 : Math.max(W - w - 30, Math.min(30, view.x)); view.y = h < H ? (H - h) / 2 + 3 : Math.max(H - h - 30, Math.min(30, view.y)); $('paper').style.transform = `translate(${view.x}px,${view.y}px) scale(${view.z})`; $('wt').style.transform = `translateX(-50%) scale(${Math.pow(view.z, -.75)})`; }
const toPaper = e => { const r = $('table').getBoundingClientRect(); return [(e.clientX - r.left - view.x) / view.z / view.w * ink.w, (e.clientY - r.top - view.y) / view.z / view.h * ink.h]; };
const text = () => st.own || (st.script === 'han' ? st.word : allWords.find(w => w[0] === st.word)?.[1] || st.word), face = (a, b) => `"${a || st.hfont}","Yuji Boku","${b || st.font}"`;
async function startWrite(from) {
  const d = from?.px ? from : null;
  if (!ink) { try { ink = Ink.make($('ink')); } catch (e) { console.error(e); } if (!ink) { say('이 기기에서는 먹 번짐을 그릴 수 없습니다. 브라우저를 최신으로 바꿔 주세요.'); return; } const im = new Image(); im.onload = () => ink.setPaper(im); im.src = 'img/hanji.jpg'; }
  Grind.auto(false); Grind.close(); sealed = false; sealAt = null; artStep = 0; tool = { ...tool, c: 'ink', k: 0, size: 1, wet: 1, firm: st.kind === 'word' ? isStrong() : true, guide: true }; go('write');
  const p = PAPERS[st.paper]; ink.size(p[2] / p[3], TONES[st.tone][1]); for (const k of ['guide', 'seal']) { $(k).width = $('ink').width; $(k).height = $('ink').height; } spot = 0; near = true; wrote = new Set(); done = {}; past = []; inked = false; dirty = 0; cur = null; if (d && ink.unpack(d.px, d.w, d.h)) { for (const [k, v] of d.done) done[k] = new Set(v); artStep = d.artStep; spot = d.spot; inked = true; } painting() ? pick() : easyWord(); tray(); const wt = $('wt'); wt.width = 440; wt.height = 96; Tools.weight(wt.getContext('2d'), 12, 8, 416, 38, st.tool.weight);
  $('paper').classList.remove('lay'); void $('paper').offsetWidth; $('paper').classList.add('lay'); Sound.play('page1', .9); say('');
  if (st.kind === 'word') { const f = `100px ${face()}`, t = text(); let late = true; facesIn(f, t).then(() => { if (late || step !== 'write' || inked || text() !== t) return; guide(); }).catch(() => { }); try { await typed(f, t); } catch { } late = false; } guide(); layout(); tray(); tip();
}
function guide() {
  const c = $('guide'), g = c.getContext('2d'), W = c.width, H = c.height, k = W / ink.w; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); cells = []; base = Math.min(ink.w, ink.h) * .03;
  if (st.kind === 'word') {
    const s = [...text().replace(/\s/g, '')], n = s.length || 1, A = W / H; let cols = A < .62 ? 1 : A > 1.6 ? n : n <= 2 ? 1 : Math.ceil(n / Math.ceil(Math.sqrt(n) - .01)), rows = Math.ceil(n / cols); if (A < .62 && n > 5) { cols = 2; rows = Math.ceil(n / 2); }
    const pad = Math.min(W, H) * .07, foot = A < .62 ? H * .07 : 0, side = A > 1.6 ? W * .05 : A >= .62 ? W * .06 : 0, size = Math.min((W - pad * 2 - side) / cols, (H - pad * 2 - foot) / rows), sx = (W - side - size * cols) / 2 + side, gap = A < .62 && cols === 1 ? Math.min(size * .12, (H - pad * 2 - foot - size * rows) / Math.max(1, rows - 1)) : 0, sy = (H - foot - size * rows - gap * (rows - 1)) / 2; base = size / k * (hanjaOn() ? .036 : .048);
    s.forEach((ch, i) => { const x = sx + (i % cols) * size, y = sy + (i / cols | 0) * (size + gap); cells.push([x, y, size]); g.strokeStyle = 'rgba(163,39,29,.16)'; g.lineWidth = 1.5; g.strokeRect(x + 4, y + 4, size - 8, size - 8); g.setLineDash([7, 8]); g.beginPath(); g.moveTo(x + size / 2, y + 6); g.lineTo(x + size / 2, y + size - 6); g.moveTo(x + 6, y + size / 2); g.lineTo(x + size - 6, y + size / 2); g.stroke(); g.setLineDash([]); glyph(g, ch, x, y, size, 'rgba(163,60,40,.26)'); });
  }
  if (st.kind === 'art') { const [s, ox, oy] = field(), S = Art.steps(st.art); S.forEach((q, i) => { if (i === artStep) q[2].forEach((z, n) => { if (!did(i).has(n)) flat(g, z, s * k, ox * k, oy * k, .30); }); else if (i > artStep) q[2].forEach(z => flat(g, z, s * k, ox * k, oy * k, .07)); });
    if (st.easy && S[artStep][2].length <= 8) { const n = S[artStep][2].findIndex((_, i) => !did(artStep).has(i)); if (n >= 0) { const q = S[artStep][2][n].p, p = q[0], X = (ox + p[0] * s) * k, Y = (oy + p[1] * s) * k, R = Math.max(13, p[2] * .5) * s * k; g.fillStyle = 'rgba(178,44,32,.80)'; g.beginPath(); g.arc(X, Y, R, 0, TAU); g.fill(); g.strokeStyle = 'rgba(178,44,32,.35)'; g.lineWidth = R * .5; g.beginPath(); g.arc(X, Y, R * 1.7, 0, TAU); g.stroke(); } } }
  ink.setMask(easyMask());
  c.style.opacity = tool.guide ? 1 : 0;
}
function easyMask() { // the letters, a hair wider than drawn, so ink rubbed beside them does not take
  if (!st.easy || st.kind !== 'word' || !cells.length) return null; const W = $('guide').width, c = cv(ink.w, ink.h), g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, ink.w, ink.h); g.scale(ink.w / W, ink.w / W); g.strokeStyle = '#fff'; g.lineJoin = 'round';
  [...text().replace(/\s/g, '')].forEach((ch, i) => { const [x, y, z] = cells[i]; g.lineWidth = z * .018; glyph(g, ch, x, y, z, '#fff', true); }); return c;
}
function glyph(g, ch, x, y, size, col, wide) { g.font = `200px ${face()}`; g.textBaseline = 'alphabetic'; g.textAlign = 'left'; const m = g.measureText(ch), w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, k = Math.min(size * .8 / w, size * .8 / h, size * .8 / 130); g.font = `${200 * k}px ${face()}`; g.fillStyle = col; const at = [ch, x + size / 2 - (w / 2 - m.actualBoundingBoxLeft) * k, y + size / 2 + (h / 2 - m.actualBoundingBoxDescent) * k]; g.fillText(...at); if (wide) g.strokeText(...at); }
const field = () => { const s = Math.min(ink.w / 1000, ink.h / 1250) * .95; return [s, (ink.w - 1000 * s) / 2, (ink.h - 1250 * s) / 2]; };
function flat(g, Q, s, ox, oy, a) { const q = Q.g ? { ...Q, p: Q.g } : Q; const [r, G, b] = COL[q.c][1].map(v => v * 255 | 0), k = q.c === 'ink' ? .25 + .75 * q.k : .35 + .6 * q.k; g.strokeStyle = `rgba(${r},${G},${b},${a >= 1 ? k : a * (.55 + .45 * k)})`; g.fillStyle = g.strokeStyle; if (q.p.length < 3) { g.beginPath(); g.arc(ox + q.p[0][0] * s, oy + q.p[0][1] * s, q.p[0][2] * s, 0, TAU); g.fill(); return; } g.beginPath(); const L = [], R = []; for (let i = 0; i < q.p.length; i++) { const p = q.p[i], A = q.p[Math.max(0, i - 1)], B = q.p[Math.min(q.p.length - 1, i + 1)], d = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, nx = -(B[1] - A[1]) / d * p[2], ny = (B[0] - A[0]) / d * p[2]; L.push([p[0] + nx, p[1] + ny]); R.unshift([p[0] - nx, p[1] - ny]); } [...L, ...R].forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](ox + p[0] * s, oy + p[1] * s)); g.fill(); }

/* ---------- tray while writing ---------- */
function tray() { asking = false;
  const S = st.kind === 'art' && Art.steps(st.art), rgb = c => `rgb(${COL[c][1].map(v => v * 255 | 0)})`, soft = tool.c === 'ink' ? [1, .5, .22] : [1, .6, .32];
  const pal = Object.entries(COL).map(([k, v]) => `<button class="ink" data-c="${k}" aria-pressed="${tool.c === k}" aria-label="${v[0]}" style="background:${k === 'water' ? '#dfeef0;color:#345' : rgb(k)}">${v[0]}</button>`).join('');
  const L = spots(), n = L.length, ch = st.kind === 'word' ? [...text().replace(/\s/g, '')] : [], open = $('tray').classList.contains('open'), step2 = (id, t, ok) => `<button class="sub" id="${id}" ${ok ? '' : 'disabled'}>${t}</button>`;
  const last = S ? st.easy || artStep >= S.length - 1 : spot >= n - 1, nx = S ? 'an' : 'sn', what = S ? '다음 획' : ch.length ? '다음 글자' : '다음 칸', seal = c => `<button class="${c}" id="done">낙관 찍기</button>`;
  const now = S ? `${artStep + 1}. ${S[artStep][0]}` : ch.length ? `<em style='font-family:${face()}'>${esc(ch[spot])}</em> <small>${spot + 1}/${n}</small>` : n > 1 ? `빈 한지 <small>${spot + 1}/${n}</small>` : '빈 한지';
  $('tray').innerHTML = `<div class="beside">${talk('write')}</div><div id="drawer">
  ${st.kind === 'word' ? '' : `<div class="line">${pal}</div>`}
  <div class="line"><div class="seg" role="group" aria-label="짙기">${['짙게', '중간', '옅게'].map((n, i) => `<button data-k="${i}" aria-pressed="${tool.k === i}">${n}</button>`).join('')}</div><div class="seg" role="group" aria-label="붓놀림">${[['1', '강하게'], ['', '부드럽게']].map(([v, n]) => `<button data-firm="${v}" aria-pressed="${tool.firm === !!v}">${n}</button>`).join('')}</div></div>
  <div class="line"><div class="seg" role="group" aria-label="물기">${[['.5', '마른 붓'], ['1', '보통'], ['1.7', '촉촉']].map(([v, n]) => `<button data-wet="${v}" aria-pressed="${tool.wet == v}">${n}</button>`).join('')}</div></div>
  <div class="line"><label class="sl" for="size">굵기<input type="range" id="size" min=".25" max="2.6" step=".05" value="${tool.size}"></label></div></div>
  <div id="help"><div class="line"><span class="now">${now}</span>${S ? '<button class="sub" id="demo">시범</button>' : ''}</div>
  <div class="line fit">${S ? step2('ap', '이전 획', artStep) + step2('an', '다음 획', artStep < S.length - 1) : n > 1 && spot ? step2('sp', ch.length ? '이전 글자' : '이전 칸', 1) : ''}<button class="sub" id="all" aria-pressed="${!near}">${S ? '' : '종이 '}전체 보기</button></div>
  ${S || ch.length ? `<div class="line fit"><button class="sub" id="gd" aria-pressed="${tool.guide}">흐린 본 보기</button><button class="sub" id="easy" aria-pressed="${!!st.easy}">${S ? '본 따라 그리기' : '본 안에만 쓰기'}</button></div>` : ''}<div class="line fit"><button class="sub" id="fresh">새 종이</button><button class="sub" id="quit">그만 쓰기</button>${last ? '' : seal('sub')}</div></div>
  <div id="dock">
  <div class="line"><button class="sub pot" id="pot" aria-expanded="${open}" aria-controls="drawer"><i style="background:${tool.c === 'water' ? '#dfeef0' : rgb(tool.c)};opacity:${tool.c === 'water' ? 1 : [1, .62, .36][tool.k]}"></i>${st.kind === 'word' ? '붓' : '붓·색'}</button><button class="sub" id="undo" aria-label="되돌리기"><svg viewBox="0 0 24 24"><path d="M8 5L4 9l4 4M4 9h10a5.5 5.5 0 0 1 0 11h-3"/></svg></button><button class="sub" id="aid" aria-expanded="${$('tray').classList.contains('help')}" aria-controls="help">도움</button>${last ? seal('main') : `<button class="main" data-go="${nx}">${what}</button>`}<button class="main" id="goback">${S ? '그리러 가기' : ch.length ? '글 쓰러 가기' : '종이로 가기'}</button></div>${mouse ? `<p class="keys"><span>Ctrl+Z 되돌리기</span><span>[ ] 붓 굵기</span><span>← → ${S ? '획' : '글자'} 옮기기</span><span>바퀴로 크게 보기</span></p>` : ''}</div>`; faces($('tray')); hand();
}
// before the seal, or on leaving: go on, keep it for later, or let it go
let asking = false;
function askTray(k) {
  if (demo) finish(); clearTimeout(nextT); asking = true; drawer(false); $('tip').classList.remove('on'); $('tray').innerHTML = `<div id="dock" class="ask">${talk(k)}${k === 'wash' ? '<div class="line"><button class="sub" id="pour">씻어 지우기</button><button class="main" id="goon">그대로 두기</button></div>' : `<div class="line"><button class="sub" id="letgo">먹 씻어 지우기</button><button class="sub" id="later">두었다 쓰기</button></div><div class="line">${k === 'sign' ? '<button class="sub" id="goon">더 쓰기</button><button class="main" id="sealit">낙관 찍기</button>' : '<button class="main" id="goon">더 쓰기</button>'}</div>`}</div>`; faces($('tray'));
}
// the drawer of colours and brushes slides over the paper and closes when the brush touches down
function drawer(on, k = 'open') { for (const [c, id] of [['open', 'pot'], ['help', 'aid']]) { const v = !!on && c === k; $('tray').classList.toggle(c, v); $(id)?.setAttribute('aria-expanded', v); } if (on) $('tip').classList.remove('on'); }
const move = () => spot || !matchMedia('(pointer:coarse)').matches ? '' : '<small>두 손가락으로 종이를 옮길 수 있소.</small>';
let tipT; function tip(k) { clearTimeout(tipT); const t = $('tip'); t.innerHTML = st.kind === 'art' && !k ? `<p><span class="line-t">${Art.steps(st.art)[artStep][1]}</span>${st.easy ? `<small>${Art.steps(st.art)[artStep][2].length > 8 ? '흐린 자리를 문지르면 하나씩 그려지오.' : '붉은 점에서 흐린 획을 따라가시오.'}</small>` : ''}</p>` : st.easy && st.kind === 'word' && !k ? '<p><span class="line-t">흐린 글자 위에 천천히 먹을 입히시오. 본을 벗어난 먹은 묻지 않소.</span>' + move() + '</p>' : talk(k || 'write').replace('</p></div>', (k ? '' : move()) + '</p></div>'); faces(t); t.classList.add('on'); }
$('tray').addEventListener('input', e => { if (e.target.id === 'size') { tool.size = +e.target.value; tool.mine = true; } });
$('tray').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (step === 'write' && asking) {
    if (b.id === 'letgo') { askTray('wash'); return; } asking = false; if (b.id === 'goon') tray(); if (b.id === 'later') { keepDraft(); home(); } if (b.id === 'pour') { inked = false; dirty = 0; dropDraft(); Sound.play('pour', .4); home(); } if (b.id === 'sealit') startSeal();
  } else if (step === 'write') {
    if (b.id === 'goback') { drawer(false); if (afar() && !painting()) { const i = wrote.size ? cells.findIndex((_, i) => !wrote.has(i)) : -1; if (i >= 0) spot = i; focus(true); tray(); } return; }
    const act = d.go || b.id; if (act === 'aid') { drawer(!$('tray').classList.contains('help'), 'help'); return; } if (b.closest('#help') && !['easy', 'gd'].includes(act)) drawer(false);
    if (d.c || d.k) tool.ink = true; if (b.id === 'easy') { st.easy = !st.easy; save(); if (!painting() && st.kind === 'word') easyWord(); tray(); guide(); tip(); return; }
    if (d.c) { tool.c = d.c; Sound.play('page2', .25, 1.2); } if (b.id === 'pot') { drawer(!$('tray').classList.contains('open')); return; }
    if (b.id === 'all') { near ? whole() : focus(true); b.setAttribute('aria-pressed', !near); } if (act === 'sn' || act === 'sp') { spot += act === 'sn' ? 1 : -1; focus(true); tray(); $('tip').classList.remove('on'); }
    if (d.k) tool.k = +d.k; if (d.firm !== undefined) tool.firm = !!d.firm; if (d.wet) tool.wet = +d.wet;
    if (d.c || d.k || d.wet || d.firm !== undefined) { const L = [...$('tray').querySelectorAll('.line')].map(l => l.scrollLeft); tray(); $('tray').querySelectorAll('.line').forEach((l, i) => { l.scrollLeft = L[i] || 0; }); }
    if (b.id === 'gd') { tool.guide = !tool.guide; b.setAttribute('aria-pressed', tool.guide); $('guide').style.opacity = tool.guide ? 1 : 0; }
    if (b.id === 'undo') { demo = null; hand(false); if (ink.canUndo) undo(); else say('되돌릴 획이 없습니다', 1800); }
    if (b.id === 'fresh') { demo = null; wrote = new Set(); done = {}; past = []; inked = false; dirty = 0; dropDraft(); if (painting() && artStep) { artStep = 0; pick(); tray(); } ink.clear(); guide(); Sound.play('page1', 1); $('paper').classList.remove('lay'); void $('paper').offsetWidth; $('paper').classList.add('lay'); }
    if (act === 'an' || act === 'ap') { if (demo) finish(); turn(artStep + (act === 'an' ? 1 : -1)); }
    if (b.id === 'demo') { drawer(false); $('tip').classList.remove('on'); if (!near) { focus(true); $('all').setAttribute('aria-pressed', false); } play(); } if (b.id === 'done') askTray('sign'); if (b.id === 'quit') inked ? askTray('quit') : home();
  } else if (step === 'seal') { if (b.id === 'stamp') stamp(); if (b.id === 'hangit') startHang(); if (b.id === 'more2') unseal(); if (b.id === 'reseal') { $('seal').getContext('2d').clearRect(0, 0, 9999, 9999); sealed = false; sealTray(); ghost(); } }
  else if (step === 'hang' || step === 'look') { if (b.id === 'pin') pin(cur); if (b.id === 'more3') { reopen(); unseal(); say(''); } if (b.id === 'drop') hangTray(true); if (b.id === 'toss') { const w = cur; cur = null; inked = false; bin(w); dropDraft(); home(); } if (b.id === 'stay') { page = 6; sheet(); go('setup'); } if (b.id === 'up') pin(opened); if (b.id === 'shut') shut(); if (b.id === 'ask') openTray(true); if (b.id === 'spare') openTray(); if (b.id === 'erase') erase(); if (b.id === 'turn') look(b.textContent === '족자 보기'); if (b.id === 'down') { opened.hung = 0; keepWork(opened); showWall().then(shut); } if (d.silk) { sea() ? wood = +d.silk : silk = +d.silk; $('tray').querySelectorAll('[data-silk]').forEach(x => x.setAttribute('aria-pressed', x === b)); cur.silk = silk; cur.wood = wood; cur.th = shrink(trim(compose(1, live)), 260, .8); keepWork(cur); } if (b.id === 'keep') keep(); if (b.id === 'send') mail(); if (b.id === 'out') outTray(); if (b.id === 'outback') opened ? openTray() : hangTray(); if (d.out) { const [k, v] = d.out.split(':'); out[k] = v; outTray(); } if (b.id === 'again') { page = 4; from = 5; group = undefined; opened = null; sheet(); go('setup'); Sound.play('page1', .8); } }
});
/* easy painting: the finger only has to come near a pale stroke and move along it; the brush keeps to the true path */
let done = {}, past = [], nextT;
const painting = () => st.kind === 'art', did = i => done[i] ||= new Set();
function easyWord() { tool.size = st.easy ? 1.6 : 1; }
function turn(i) { clearTimeout(nextT); artStep = i; pick(); tray(); guide(); tip(); }
function mark() { inked = true; dirty = performance.now() + 1200; ink.snap(); past.push({ s: artStep, n: [] }); if (past.length > 6) past.shift(); }
function undo() { clearTimeout(nextT); ink.undo(); dirty = performance.now() + 1200; const p = past.pop(); if (!p || !painting()) return; p.n.forEach(n => did(p.s).delete(n)); if (p.s !== artStep) turn(p.s); else guide(); }
// what is on the paper is kept a moment after each stroke, so a phone call never costs the work
let inked = false, dirty = 0, cur = null, draft = null;
function keepDraft() { dirty = 0; if (!ink || !inked) return; const { place: a, wx, met, ho, nm, name, sign, who, ...s } = st; draft = { at: Date.now(), t: subject(), px: ink.pack(), w: ink.w, h: ink.h, level, st: s, done: Object.entries(done).map(([k, v]) => [k, [...v]]), artStep, spot }; DB.put('draft', 'd', draft).catch(() => { }); }
function dropDraft() { draft = null; DB.del('draft', 'd').catch(() => { }); }
function resume() { const d = draft; if (!d) return; Object.assign(st, d.st); save(); level = d.level; startWrite(d); }
const subject = () => st.kind === 'art' ? Art.ITEMS[st.art][0] : st.kind === 'free' ? '마음대로' : text();
function finish() { if (!demo) return; demo.hold = false; demo.lim = 1e9; perform(1e4); }
const inField = e => { const [x, y] = toPaper(e), [s, ox, oy] = field(); return [(x - ox) / s, (y - oy) / s]; };
const closest = (p, x, y) => { let b = 1e9, n = 0; p.forEach((q, i) => { const d = Math.hypot(q[0] - x, q[1] - y) - Math.min(q[2], 30) * .5; if (d < b) { b = d; n = i; } }); return [b, n]; };
function queue(n) { const q = Art.steps(st.art)[artStep][2][n], c = tool.ink ? { c: tool.c, k: tool.c === 'water' ? 0 : (tool.c === 'ink' ? CONC.ink : CONC.etc)[tool.k], ...(tool.c === 'water' ? { water: .6, dry: 0 } : {}) } : {}, w = tool.mine ? Math.max(.5, Math.min(2, tool.size / tool.own)) : 1; did(artStep).add(n); past.at(-1).n.push(n); demo.q.push({ ...q, ...c, p: q.p.map(p => [p[0], p[1], p[2] * w]) }); }
function trace(e) {
  finish(); const A = Art.steps(st.art)[artStep][2], D = did(artStep), [x, y] = inField(e); let b = 1e9, m = -1, at = 0; A.forEach((q, n) => { if (D.has(n)) return; const [d, i] = closest(q.p, x, y); if (d < b) { b = d; m = n; at = i; } });
  if (m < 0) { artStep < Art.steps(st.art).length - 1 ? turn(artStep + 1) : say('낙관을 찍어 주세요', 2500); return; } if (b > 260) { say('흐린 획 가까이에 대 보세요', 2500); return; }
  clearTimeout(nextT); mark(); const [s, ox, oy] = field(); demo = { q: [], i: 0, j: 0, s, ox, oy, o: null, fast: 3.4, hold: true, easy: true, rub: A.length > 8, lim: at }; queue(m); const P = demo.q[0].p; if (!demo.rub && at > P.length * .6) { P.reverse(); demo.lim = P.length - 1 - at; } if (demo.rub) demo.lim = 1e9;
}
function lead(e) {
  const [x, y] = inField(e); if (demo.rub) { const A = Art.steps(st.art)[artStep][2], D = did(artStep), L = []; A.forEach((q, n) => { if (!D.has(n)) { const [d] = closest(q.p, x, y); if (d < 45) L.push([d, n]); } }); L.sort((a, b) => a[0] - b[0]).forEach(l => queue(l[1])); return; }
  const P = demo.q[0].p, from = demo.lim, [, n] = closest(P.slice(from, from + Math.ceil(P.length * .4) + 1), x, y); demo.lim = Math.max(from, from + n);
}
function settle() { // a stroke of the easy hand is complete
  guide(); const S = Art.steps(st.art), all = did(artStep).size >= S[artStep][2].length; if (!all) return; if (artStep < S.length - 1) { const i = artStep; nextT = setTimeout(() => { if (step === 'write' && artStep === i && !demo) { Sound.play('page2', .25, 1.2); turn(i + 1); } }, 900); } else say('다 그렸습니다', 4000);
}
function pick() { tool.ink = tool.mine = false; const q = Art.steps(st.art)[artStep][2], m = q[0], [s] = field(), w = q.map(z => Math.max(...z.p.map(p => p[2]))).sort((a, b) => a - b)[q.length >> 1]; tool.c = m.c; tool.k = m.c === 'ink' ? (m.k > .6 ? 0 : m.k > .3 ? 1 : 2) : m.k > .8 ? 0 : m.k > .45 ? 1 : 2; tool.wet = m.water > .65 ? 1.7 : m.dry > .25 ? .5 : 1; tool.size = Math.max(.25, Math.min(2.6, w * s / base)); tool.own = tool.size; }

/* ---------- the brush ---------- */
const HAIR = [{ cap: 60, w: 1, d: .12, soak: .9 }, { cap: 150, w: 1.1, d: 0, soak: 1.25 }, { cap: 105, w: .95, d: .03, soak: .9 }, { cap: 170, w: 1, d: 0, soak: 1.05 }];
let S = null, ptr = new Map(), pinch = null, tick, ft = 16, steps = 3;
function mix(c, k, wet, firm) { const C = COL[c], strength = c === 'ink' ? k * (.34 + .66 * Math.min(1, level * 1.1)) : k; return [Ink.absorb(C[1], C[2] * strength), wet, firm]; }
function emit(o, x, y, r, dry) { // walk from the last touch to this one, laying overlapping dabs
  const dx = x - o.x, dy = y - o.y, L = Math.hypot(dx, dy); if (L > .01) { const a = Math.min(1, L / (r * .6)); o.dx += (dx / L - o.dx) * a; o.dy += (dy / L - o.dy) * a; const q = Math.hypot(o.dx, o.dy) || 1; o.dx /= q; o.dy /= q; } const gap = Math.max(.6, r * .085), n = Math.max(1, Math.ceil(L / gap)); for (let i = 1; i <= n; i++) { const t = i / n; ink.dab(o.x + dx * t, o.y + dy * t, o.r + (r - o.r) * t, o.dx, o.dy, dry, o.s + L * t); } o.s += L; o.x = x; o.y = y; o.r = r;
}
const thirst = d => d < .02 ? 0 : .3 + .42 * Math.min(1, d);
function begin(e) { if (painting() && st.easy) { trace(e); return; } if (demo) finish(); const [x, y] = toPaper(e); if (x < -20 || y < -20 || x > ink.w + 20 || y > ink.h + 20) return; mark(); const B = base * tool.size * HAIR[st.tool.brush].w; S = { x, y, r: B * .14, top: 0, p: 0, dry: 0, dx: .7, dy: .7, s: 0, tx: x, ty: y, px: x, py: y, B, v: 0, t: 0, still: 0, pen: e.pointerType === 'pen' && e.pressure ? e.pressure : 0, cx: e.clientX, cy: e.clientY }; hand(true); thud(); }
// A finger tells no pressure, so time and speed stand in for it: linger and the hair gives way and the ink spreads, hurry and the line thins and breaks.
function stroke(dt) {
  const h = HAIR[st.tool.brush], f = tool.firm, z = view.w * view.z / ink.w; const a = 1 - Math.exp(-dt * (f ? 34 : 24)); let nx = S.x + (S.tx - S.x) * a, ny = S.y + (S.ty - S.y) * a; const v = Math.min(1.6, Math.hypot(nx - S.x, ny - S.y) * z / dt / 480); S.v += (v - S.v) * Math.min(1, dt * 11); S.t += dt;
  if (!S.pen && S.v < .07 && S.t > .16) S.still = Math.min(1, S.still + dt * .75); else S.still *= Math.exp(-dt * 3.2);
  const q = Math.min(1, S.v), hard = S.pen ? Math.min(1, S.pen * 1.25) : Math.max(.2, .76 - .56 * Math.pow(q, .8) + S.still * .28); S.p += (hard - S.p) * Math.min(1, dt * (hard > S.p ? 9 : f ? 13 : 9)); const r = S.B * (.14 + (f ? 1.32 : 1.08) * S.p);
  let d = (st.easy ? .8 : 1) * (h.d + Math.max(0, S.s / S.B / (h.cap * tool.wet * .42) - .4) * .8 + Math.max(0, S.v - .42) * (f ? 1 : .5)) ; d = tool.wet < 1 ? .30 + d * .9 : tool.wet > 1 ? d * .22 : d; /* a dry brush scratches from the first, a wet one hardly ever */ if (tool.c === 'water') d = 0; S.dry = Math.min(.92, d); if (Math.hypot(nx - S.x, ny - S.y) > .12 || r > S.top) { S.top = Math.max(r, S.r); emit(S, nx, ny, r, thirst(S.dry)); lay(tool.c, (tool.c === 'ink' ? CONC.ink : CONC.etc)[tool.k]); } Sound.brush(S.v * 1.2, S.p, S.dry);
}
const thud = () => { if (Sound.on) try { navigator.vibrate?.(9); } catch { } }; // a short touch in the hand, on phones that can
function lay(c, k) { const water = (c === 'water' ? 1 : c === 'ink' ? [.30, .5, .72][tool.k] : [.95, 1.15, 1.3][tool.k]) * (tool.wet > 1 ? 3.4 : tool.wet) * HAIR[st.tool.brush].soak * (tool.firm ? .9 : 1.2); const m = mix(c, c === 'water' ? 0 : k * (tool.wet > 1 && c === 'ink' ? .86 : 1), Math.min(tool.wet > 1 ? 2.8 : c === "ink" ? 1.3 : 2.6, water), tool.firm ? 1 : .15); ink.flush(...m); }
function end() { if (!S) return; if (S.v > .16 && !S.pen) { let x = S.x, y = S.y, r = S.r; const L = r * (tool.firm ? 2.6 : 3.4) * Math.min(1.25, .35 + S.v * 1.7), n = 18, ux = S.dx, uy = S.dy, tail = tool.wet > 1 ? 0 : thirst(tool.firm && tool.c !== 'water' ? Math.max(S.dry, .3 + Math.min(.5, S.v * .4)) : .1); x = S.tx * .5 + S.x * .5; y = S.ty * .5 + S.y * .5; for (let i = 1; i <= n; i++) { const t = i / n; emit(S, x + ux * L * t, y + uy * L * t, Math.max(.7, r * (1 - t) * (1 - t * .3)), tail); } } else if (S.s < 1) emit(S, S.x + .1, S.y + .1, S.r, thirst(S.dry)); lay(tool.c, (tool.c === 'ink' ? CONC.ink : CONC.etc)[tool.k]); S = null; Sound.brush(0); hand(false); }
Brush.init($('hand')); const T = $('table');
// with a pen in hand, the palm that rests on the paper leaves no mark; two fingers still move the sheet
let penAt = 0, haul = null; const rested = new Set();
function rests(e) {
  if (e.pointerType === 'pen') { penAt = e.timeStamp; if (ptr.size) { if (S && !S.pen) { S = null; Sound.brush(0); hand(false); undo(); } if (demo?.hold) finish(); ptr.clear(); pinch = null; tapAt = null; } rested.clear(); return false; }
  if (e.pointerType !== 'touch' || !penAt || e.timeStamp - penAt > 20000) return false; if (S?.pen || (demo?.hold && ptr.size)) return true;
  rested.add(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); if (ptr.size === 2) { slide(false); const [a, b] = [...ptr.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: view.z, mx: (a[0] + b[0]) / 2, my: (a[1] + b[1]) / 2, x: view.x, y: view.y }; } return true;
}
T.addEventListener('contextmenu', e => e.preventDefault());
T.addEventListener('pointerdown', e => {
  if (step === 'seal') { if (!sealed) { sealAt = toPaper(e); ghost(); } return; } if (step === 'write' && e.button > 0) { T.setPointerCapture(e.pointerId); slide(false); haul = [e.clientX - view.x, e.clientY - view.y]; return; } if (step !== 'write') return; if (rests(e)) return; $('tip').classList.remove('on'); if (asking) { asking = false; tray(); return; } drawer(false); T.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]);
  if (ptr.size === 2) { slide(false); if (S) { const short = S.s < S.B * 5; S = null; Sound.brush(0); hand(false); if (short) undo(); } else if (demo?.easy && demo.hold) { if (demo.i === 0 && demo.j < demo.q[0].p.length * .4) { demo = null; hand(false); Sound.brush(0); undo(); } else finish(); } const [a, b] = [...ptr.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: view.z, mx: (a[0] + b[0]) / 2, my: (a[1] + b[1]) / 2, x: view.x, y: view.y }; return; } if (ptr.size === 1) { const i = cellAt(...toPaper(e)); tapAt = i >= 0 && afar() ? { i, x: e.clientX, y: e.clientY, t: e.timeStamp, was: inked } : null; begin(e); if (!tapAt && i >= 0) wrote.add(i); }
});
T.addEventListener('pointermove', e => {
  if (haul) { view.x = e.clientX - haul[0]; view.y = e.clientY - haul[1]; place(); return; } if (e.pointerType === 'pen' && S?.pen) penAt = e.timeStamp;
  if (!ptr.has(e.pointerId)) return; ptr.set(e.pointerId, [e.clientX, e.clientY]);
  if (pinch && ptr.size > 1) { const [a, b] = [...ptr.values()], r = T.getBoundingClientRect(), z = Math.max(1, Math.min(ZMAX, pinch.z * Math.hypot(a[0] - b[0], a[1] - b[1]) / pinch.d)), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; view.x = mx - r.left - (pinch.mx - r.left - pinch.x) * z / pinch.z; view.y = my - r.top - (pinch.my - r.top - pinch.y) * z / pinch.z; view.z = z; place(); return; }
  if (demo?.easy && demo.hold && !pinch) { for (const q of e.getCoalescedEvents?.() || []) lead(q); lead(e); return; }
  if (S && !pinch) { const L = e.getCoalescedEvents?.() || []; for (const q of L.length ? L : [e]) { const [x, y] = toPaper(q); S.px = S.tx; S.py = S.ty; S.tx = x; S.ty = y; if (L.length > 1) stroke(Math.max(.002, .012 / L.length)); } if (S.pen) S.pen = e.pressure || S.pen; S.cx = e.clientX; S.cy = e.clientY; }
});
for (const k of ['pointerup', 'pointercancel']) T.addEventListener(k, e => { haul = null; if (rested.delete(e.pointerId)) { ptr.delete(e.pointerId); if (!ptr.size) pinch = null; return; } if (!ptr.delete(e.pointerId)) return; const q = tapAt; tapAt = null; if (q && S && !pinch) { if (k === 'pointerup' && e.timeStamp - q.t < 350 && Math.hypot(e.clientX - q.x, e.clientY - q.y) < 9) { S = null; Sound.brush(0); hand(false); undo(); inked = q.was; spot = q.i; focus(true); tray(); return; } wrote.add(q.i); } if (pinch) { if (!ptr.size) pinch = null; } else if (demo?.easy && demo.hold) { demo.hold = false; demo.lim = 1e9; demo.fast = demo.rub ? 5 : 2.2; } else end(); });
T.addEventListener('wheel', e => { if (step !== 'write') return; e.preventDefault(); const r = T.getBoundingClientRect(), z = Math.max(1, Math.min(ZMAX, view.z * Math.exp(-e.deltaY * .0015))), x = e.clientX - r.left, y = e.clientY - r.top; view.x = x - (x - view.x) * z / view.z; view.y = y - (y - view.y) * z / view.z; view.z = z; place(); }, { passive: false });
// the drawn brush follows the ink: how wide, how hard, which way, how dry
function hand(on) { if (on === undefined) { const C = COL[tool.c][1]; Brush.dress(st.tool.brush, tool.c === 'water' ? [150, 165, 168] : C.map(v => v * 255 | 0), tool.c === 'water' ? .45 : tool.c === 'ink' ? [1, .8, .62][tool.k] : [.95, .8, .65][tool.k]); } else if (on) Brush.down(); else Brush.lift(); }
function moveHand(o, dt, p, v, dry) { const T = $('table'), k = view.w * view.z / ink.w; Brush.move(T.offsetLeft + view.x + o.x * k, T.offsetTop + view.y + o.y * k, o.r * k, (o.B || o.r) * k, p, o.dx, o.dy, v, dry, dt); }

/* ---------- demonstration ---------- */
function play() { if (demo) finish(); clearTimeout(nextT); const [s, ox, oy] = field(); mark(); Art.steps(st.art)[artStep][2].forEach((_, n) => { if (!did(artStep).has(n)) { did(artStep).add(n); past.at(-1).n.push(n); } }); demo = { q: Art.steps(st.art)[artStep][2], i: 0, j: 0, s, ox, oy, o: null, fast: Art.steps(st.art)[artStep][2].length > 14 ? 2.4 : 1 }; tip('demo'); clearTimeout(tipT); tipT = setTimeout(() => $('tip').classList.remove('on'), 3200); }
function perform(dt) {
  let left = dt * 760 * demo.fast; while (demo && left > 0) {
    const q = demo.q[demo.i]; if (!q) { Sound.brush(0); if (demo.hold) return; const easy = demo.easy; demo = null; hand(false); if (easy) settle(); else guide(); return; } const P = p => [demo.ox + p[0] * demo.s, demo.oy + p[1] * demo.s, Math.max(.8, p[2] * demo.s)]; if (!demo.o) { const [x, y, r] = P(q.p[0]); demo.o = { x, y, r: r * .6, dx: .7, dy: .7, s: 0, B: r, tx: x, ty: y }; demo.j = 0; hand(true); }
    if (demo.lim !== undefined && demo.j >= demo.lim) { Sound.brush(0); break; } demo.j++; const p = q.p[demo.j]; if (!p) { demo.i++; demo.o = null; left -= 110; continue; } const [x, y, r] = P(p); left -= Math.hypot(x - demo.o.x, y - demo.o.y) / demo.s + (q.p.length < 3 ? 60 : 2); emit(demo.o, x, y, r, thirst(q.dry + (q.dry > .2 ? .25 * Math.sin(demo.j * .8) * q.dry + demo.j / q.p.length * .15 : 0))); const m = mix(q.c, q.k, q.c === 'ink' ? q.water : q.water * 1.7, .4); ink.flush(...m); Sound.brush(.4);
  } if (demo?.o && demo.o !== true) { const o = demo.o, w = demo.q[demo.i]; o.B = w ? Math.max(...w.p.map(p => p[2])) * demo.s : o.r; const m = Math.hypot(o.x - (o.lx ?? o.x), o.y - (o.ly ?? o.y)) / (o.B || 1); o.lx = o.x; o.ly = o.y; moveHand(o, Math.min(.05, dt), Math.min(1, .25 + .6 * o.r / (o.B || 1)), Math.min(1, m * 1.2), w?.dry || 0); }
}
function loop(now) {
  requestAnimationFrame(loop); const dt = Math.min(.05, (now - (tick || now)) / 1000 || .016); tick = now; if (!ink || !(step === 'write' || step === 'seal')) return; ft += (dt * 1000 - ft) * .05; steps = ft > 30 ? 2 : ft > 21 ? 4 : 6;
  if (S) { stroke(dt); moveHand(S, dt, S.p, S.v, S.dry); } if (demo) perform(dt); if (dirty && now > dirty && !S && !demo && step === 'write') keepDraft(); if (ink.step(steps)) { ink.render(); if (!ink.wet && inked && step === 'write') dirty = now; }
}

/* ---------- seal ---------- */
function sealArt(size) {
  const nm = [...sealName()], t = nm.length === 1 ? [...nm, '인'] : nm.length === 3 ? [...nm, '인'] : nm, c = cv(size, size), g = c.getContext('2d'), m = size * .06, two = t.length > 2, bw = (size - 2 * m) * (two ? 1 : .56), bx = (size - bw) / 2; /* two letters get an upright seal, so neither is squashed */ g.fillStyle = '#b0281c'; g.beginPath(); g.roundRect(bx, m, bw, size - 2 * m, size * .07); g.fill(); g.globalCompositeOperation = 'destination-out'; g.textAlign = 'center'; g.textBaseline = 'middle'; const cw = (size - 2 * m) * .88 / 2, ch = (size - 2 * m) * .88 / 2, x0 = size / 2 + (two ? cw / 2 : 0), y0 = size / 2 - ch / 2;
  t.forEach((s, i) => { const x = x0 - (i / 2 | 0) * cw, y = y0 + (i % 2) * ch; g.save(); g.translate(x, y + ch * .04); g.font = `${ch * .98}px "Song Myung",serif`; g.fillText(s, 0, 0); g.lineWidth = size * .012; g.strokeText(s, 0, 0); g.restore(); }); const r = rnd(size + 5); for (let i = 0; i < 340; i++) { g.globalAlpha = r() * .75; g.beginPath(); g.arc(r() * size, r() * size, r() * size * .010, 0, TAU); g.fill(); } for (let i = 0; i < 46; i++) { const e = r() * size, far = r() < .5; g.globalAlpha = .9; g.beginPath(); r() < .5 ? g.arc(e, far ? m : size - m, r() * size * .022, 0, TAU) : g.arc(far ? bx : bx + bw, e, r() * size * .022, 0, TAU); g.fill(); } return c;
}
const sealSize = () => Math.min($('seal').width, $('seal').height) * (Math.abs(Math.log(ink.w / ink.h)) > .6 ? .2 : .13);
function draw1(a) { const c = $('seal'), g = c.getContext('2d'), s = Math.round(sealSize()), k = c.width / ink.w; g.clearRect(0, 0, c.width, c.height); g.globalAlpha = a; signature(g, s, k, a); g.drawImage(sealArt(s), sealAt[0] * k - s / 2, sealAt[1] * k - s / 2); g.globalAlpha = 1; }
const signed = () => st.sign && byName() ? byName() + ' 씀' : '';
function signature(g, s, k) { const t = [...signed()]; if (!t.length) return; const z = Math.min(s * .46, (sealAt[1] * k - s * .75) / t.length / .86); if (z < 6) return; g.save(); g.font = `${z}px "Nanum Brush Script","Yuji Boku"`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgb(30,26,26)'; let y = sealAt[1] * k - s * .66 - z * .4; for (const ch of t.reverse()) { if (ch === ' ') { y -= z * .4; continue; } g.fillText(ch, sealAt[0] * k, y); y -= z * .86; } g.restore(); }
const ghost = () => draw1(.35);
function startSeal() { finish(); clearTimeout(nextT); drawer(false); $('tip').classList.remove('on'); slide(false); demo = null; S = null; view.z = 1; go('seal'); $('guide').style.opacity = 0; hand(false); const s = sealSize() / $('seal').width * ink.w, col = ink.w / ink.h < .62; sealAt = col ? [ink.w * .2, ink.h - s * 1.1] : [s * .9, ink.h - s * .95]; if (st.kind === 'art') sealAt = [ink.w - s, ink.h - s * 1.0]; sealed = false; sealTray(); layout(); Promise.all([typed('40px "Song Myung"', sealName() + '인'), typed('40px "Nanum Brush Script"', byName() + ' 씀')]).catch(() => { }).then(() => { if (!sealed) ghost(); }); say(''); }
function sealTray() { $('tray').innerHTML = sealed ? `${talk('done', remark)}<div class="line"><button class="sub" id="more2">${more()}</button><button class="sub" id="reseal">다시 찍기</button><button class="main" id="hangit">${sea() ? '현판으로' : '족자로'} ${temple() ? '꾸미기' : '걸기'}</button></div>` : `${talk('seal')}<div class="field" style="padding:6px 16px"><label for="nm">낙관에 새길 이름 (네 글자까지)</label><input type="text" id="nm" maxlength="4" placeholder="${esc(sealName())}" value="${esc(st.name)}"></div><div class="line">${title() ? `<button class="sub" id="sg" aria-pressed="${st.sign}">서명도 쓰기</button>` : ''}<button class="sub" id="more2">${more()}</button><button class="main" id="stamp">낙관 찍기</button></div>`; faces($('tray')); const sg = $('sg'); if (sg) sg.onclick = () => { st.sign = !st.sign; save(); sg.setAttribute('aria-pressed', st.sign); ghost(); }; const n = $('nm'); if (n) n.oninput = () => { st.name = n.value.replace(/\s/g, ''); save(); if (!sealed) ghost(); }; }
let remark = '';
const more = () => st.kind === 'word' ? '더 쓰기' : '더 그리기';
function unseal() { $('seal').getContext('2d').clearRect(0, 0, 9999, 9999); sealed = false; go('write'); tray(); layout(); $('guide').style.opacity = tool.guide ? 1 : 0; }
// taking back a finished work: it leaves the album and is unfinished again
function reopen() { const w = cur; cur = null; if (w) bin(w); keepDraft(); }
function stamp() { sealed = true; remark = review(); draw1(.96); Sound.play('stamp', .9); const c = $('seal'); if (c.animate) c.animate([{ transform: 'scale(1.02)', opacity: .3 }, { transform: 'scale(1)', opacity: 1 }], { duration: 160 }); sealTray(); layout(); say(''); }
function review() { // what the teacher sees: how full each letter is, how dark the ink, where the picture leans
  const say2 = (a, b, c) => (line(a) + ' ' + line(b)).replace('{c}', c), w = 180, h = Math.round(w * ink.h / ink.w), a = cv(w, h), g = a.getContext('2d', { willReadFrequently: true }); ink.render(); g.drawImage($('ink'), 0, 0, w, h);
  const A = g.getImageData(0, 0, w, h).data, tone = TONES[st.tone][1], N = w * h, I = new Uint8Array(N); let n = 0, dark = 0, mx = 0; for (let i = 0; i < N; i++) if (A[i * 4 + 3] > 200 && A[i * 4 + 1] < tone[1] * 255 * .72) { I[i] = 1; n++; dark += A[i * 4 + 1]; mx += i % w; } if (n < 20) return line('a_blank'); dark /= n; mx = mx / n / w;
  if (st.kind === 'art') { const L = Art.steps(st.art), i = st.easy ? L.findIndex((q, i) => did(i).size < q[2].length) : -1; return i < 0 ? say2('p_art', 'a_none') : say2('p_art', 'a_more', L[i][0]); }
  if (st.kind === 'free') return say2('p_free', Math.abs(mx - .5) > .17 ? 'a_side' : 'a_none');
  const b = cv(w, h), q = b.getContext('2d', { willReadFrequently: true }), k = w / $('ink').width; q.scale(k, k); const T = [...text().replace(/\s/g, '')]; T.forEach((ch, i) => cells[i] && glyph(q, ch, ...cells[i], '#000')); const B = q.getImageData(0, 0, w, h).data, R = Math.max(1, Math.round(w * .008)), hit = (f, i) => { const x = i % w, y = i / w | 0; for (let Y = Math.max(0, y - R); Y <= Math.min(h - 1, y + R); Y++) for (let X = Math.max(0, x - R); X <= Math.min(w - 1, x + R); X++) if (f(X + Y * w)) return 1; return 0; }, M = i => B[i * 4 + 3] > 90;
  const cov = cells.map(([X, Y, z]) => { let m = 0, c = 0; for (let y = Math.max(0, Y * k | 0); y < Math.min(h, (Y + z) * k); y++) for (let x = Math.max(0, X * k | 0); x < Math.min(w, (X + z) * k); x++) if (M(x + y * w)) { m++; c += hit(j => I[j], x + y * w); } return m ? c / m : 1; }); let out = 0; for (let i = 0; i < N; i++) if (I[i]) out += !hit(M, i); out /= n;
  const low = cov.indexOf(Math.min(...cov)), all = cov.reduce((a, b) => a + b, 0) / cov.length; return say2(all > .9 ? 'p_full' : dark < 75 ? 'p_dark' : 'p_calm', cov[low] < .78 ? 'a_thin' : out > .3 ? 'a_out' : dark > 118 ? 'a_pale' : 'a_none', T[low]);
}

/* ---------- hanging scroll ---------- */
const SILK = [['쪽빛 비단', '#33475a', '#50677b', '#c9b27a'], ['옥빛 비단', '#7d9385', '#9bb0a1', '#e6dcb8'], ['밤빛 비단', '#6a4030', '#865846', '#d9bd84']];
function sheetArt(z) { // the finished sheet with its seal, redrawn finely enough for paper
  const I = $('ink'), Q = $('seal'), w0 = I.width, h0 = I.height, k = Math.max(1, Math.min(z, 4000 / Math.max(w0, h0))), W = Math.round(w0 * k), H = Math.round(h0 * k), c = cv(W, H), g = c.getContext('2d');
  I.width = Q.width = W; I.height = Q.height = H; ink.render(); g.drawImage(I, 0, 0); if (sealed) { draw1(.96); g.globalCompositeOperation = 'multiply'; g.drawImage(Q, 0, 0); g.globalCompositeOperation = 'source-over'; }
  I.width = Q.width = w0; I.height = Q.height = h0; ink.render(); if (sealed) draw1(.96); return c;
}
function compose(z = 1, sheet) { const r = dress(sheet || sheetArt(z), ink.w / ink.h, z, { silk, wood }); if (z > 1) return r.C; $('work').src = r.C.toDataURL('image/png'); return r; }
const dress = (sheet, A, z, w, crop) => (sea() ? board(sheet, A, z, w.wood || 0, crop) : scroll(sheet, A, z, w.silk, crop));
const WOOD = [['금빛 글자', '#4a423a', [216, 184, 118]], ['먹빛 글자', '#c0a07a', [38, 31, 26]], ['흰빛 글자', '#5a7276', [244, 238, 222]]];
function board(sheet, A, z, k, crop = 0) { // the same writing on an old plank, painted like the pavilion itself: loose ink line, pale washes
  const pw = A > 1.6 ? 1500 : A > .8 ? 900 : A > .5 ? 760 : 460, ph = Math.round(pw / A), u = Math.min(pw, ph), m = Math.round(u * .05), f = Math.round(u * .10 + 14), W = pw + (m + f) * 2, B = ph + (m + f) * 2, pad = 40, C = cv((W + pad * 2) * z, (B + pad * 2) * z), g = C.getContext('2d'), [, base, paint] = WOOD[k] || WOOD[0], r = rnd(7); crop = Math.max(crop, .035); g.scale(z, z); g.translate(pad, pad); g.lineCap = g.lineJoin = 'round';
  const path = P => { g.beginPath(); P.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.closePath(); };
  // a brush line: it swells, thins and wanders a little, and never runs quite true
  const line = (x0, y0, x1, y1, w, a = .85) => { const l = Math.hypot(x1 - x0, y1 - y0), n = Math.max(8, l / 14 | 0), nx = (y1 - y0) / l, ny = -(x1 - x0) / l, p = r() * 6, q = r() * 6, E = [[], []]; for (let i = 0; i <= n; i++) { const t = i / n, o = (Math.sin(t * l * .006 + p) + Math.sin(t * l * .015 + q) * .4) * w * .3, h = w * (.3 + .2 * Math.sin(t * l * .009 + q) + .06 * Math.sin(t * l * .05 + p)) * (w < 3 ? Math.sin(t * Math.PI) : .75 + .25 * Math.sin(t * Math.PI)) + .15; for (const d of [0, 1]) E[d].push([x0 + (x1 - x0) * t + nx * (o + (d ? -h : h)), y0 + (y1 - y0) * t + ny * (o + (d ? -h : h))]); } path([...E[0], ...E[1].reverse()]); g.fillStyle = `rgba(46,36,28,${a})`; g.fill(); };
  // pigment laid wet: pools of darker and lighter colour, then long soft grain
  const wet = (P, col, up, dark) => { const xs = P.map(p => p[0]), ys = P.map(p => p[1]), x = Math.min(...xs), y = Math.min(...ys), w = Math.max(...xs) - x, h = Math.max(...ys) - y, L = up ? h : w, D = up ? w : h; g.save(); path(P); g.fillStyle = col; g.fill(); g.clip(); for (let i = 0, n = 14 + L / 45; i < n; i++) { const cx = x + r() * w, cy = y + r() * h, R = Math.min(D, 260) * (.4 + r() * .8), a = (.025 + r() * .05) * (dark || 1), v = r() < .6; g.save(); g.translate(cx, cy); g.scale(up ? 1 : 4 + r() * 4, up ? 4 + r() * 4 : 1); const q = g.createRadialGradient(0, 0, 0, 0, 0, R); q.addColorStop(0, v ? `rgba(58,40,26,${a})` : `rgba(255,244,222,${a * .7})`); q.addColorStop(.75, v ? `rgba(58,40,26,${a * .7})` : `rgba(255,244,222,${a * .45})`); q.addColorStop(1, 'rgba(120,90,60,0)'); g.fillStyle = q; g.fillRect(-R, -R, R * 2, R * 2); g.restore(); }
    for (const [w0, a0] of [[26, .05], [13, .07], [6, .09]]) { path(P); g.strokeStyle = `rgba(52,36,24,${a0})`; g.lineWidth = w0; g.stroke(); }
    for (let i = 0, n = D / 13; i < n; i++) { const o = r() * D, s0 = r() * .6 * L, s1 = s0 + (.15 + r() * .5) * L; up ? line(x + o, y + s0, x + o + (r() - .5) * 8, y + Math.min(L, s1), 1.6, .10 + r() * .16) : line(x + s0, y + o, x + Math.min(L, s1), y + o + (r() - .5) * 8, 1.6, .10 + r() * .16); } g.restore(); };
  const e = f * .5, rim = '#927859', T = [[-e * .3, e * .2], [W + e * .3, e * .2], [W - f + 4, f], [f - 4, f]], U = [[f - 4, B - f], [W - f + 4, B - f], [W + e * .3, B - e * .2], [-e * .3, B - e * .2]], l0 = [[e * .4, f * .5], [f, f - 2], [f, B - f + 2], [e * .4, B - f * .5]], r0 = l0.map(([x, y]) => [W - x, y]);
  const face = [[f - 3, f - 3], [W - f + 3, f - 3], [W - f + 3, B - f + 3], [f - 3, B - f + 3]]; wet(face, base, false, 1); wet(l0, rim, true); wet(r0, '#846b50', true); wet(T, '#9c8263', false); wet(U, '#7d654b', false);
  { const q = g.createLinearGradient(0, f, 0, f + u * .13); q.addColorStop(0, 'rgba(40,28,18,.38)'); q.addColorStop(1, 'rgba(40,28,18,0)'); g.fillStyle = q; g.fillRect(f, f, W - f * 2, u * .13); }
  const lw = Math.max(4.5, u * .015); for (const [P, w] of [[l0, .9], [r0, .9], [T, 1.1], [U, 1.1]]) P.forEach(([x, y], i) => { const [X, Y] = P[(i + 1) % 4]; line(x, y, X, Y, lw * w); });
  // the ink is lifted off its paper: whatever differs from the bare sheet is cut and painted, and the seal stays red
  const L = cv(pw * z, ph * z), l = L.getContext('2d', { willReadFrequently: true }), c = crop * Math.min(sheet.width, sheet.height); l.imageSmoothingQuality = 'high'; l.drawImage(sheet, c, c, sheet.width - c * 2, sheet.height - c * 2, 0, 0, L.width, L.height);
  const D = l.getImageData(0, 0, L.width, L.height), d = D.data, H = new Uint32Array(256), lum = i => (d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8; for (let i = 0; i < d.length; i += 64) H[lum(i)]++; let P = 0, best = 0; for (let i = 2; i < 254; i++) { const v = H[i - 2] + H[i - 1] + H[i] + H[i + 1] + H[i + 2]; if (v > best) { best = v; P = i; } }
  for (let i = 0; i < d.length; i += 4) { const red = d[i] - d[i + 1] > 70 && d[i] > 120, t = Math.min(1, Math.max(0, (Math.abs(P - lum(i)) / Math.max(P, 90) - .16) / .34)), a = t * t * (3 - 2 * t); d[i + 3] = a * 255; if (red) { d[i] = 184; d[i + 1] = 52; d[i + 2] = 38; } else { const n = .9 + .1 * Math.sin((i >> 2) % L.width * .011 / z + 1) * Math.sin((i >> 2) / L.width * .017 / z); d[i] = paint[0] * n; d[i + 1] = paint[1] * n; d[i + 2] = paint[2] * n; } } l.putImageData(D, 0, 0);
  const tint = (col, dx, dy) => { const s = cv(L.width, L.height), t = s.getContext('2d'); t.drawImage(L, 0, 0); t.globalCompositeOperation = 'source-in'; t.fillStyle = col; t.fillRect(0, 0, s.width, s.height); g.drawImage(s, f + m + dx, f + m + dy, pw, ph); }, o = Math.max(1.6, u * .0065); tint('rgba(255,240,212,.16)', o, o); tint('rgba(30,20,12,.42)', -o * .8, -o * .8); g.globalAlpha = .94; g.drawImage(L, f + m, f + m, pw, ph); g.globalAlpha = 1;
  return { C, body: [pad - 12, pad - 4, W + 24, B + 8].map(v => v * z) };
}
function scroll(sheet, A, z, sk, crop = 0) {
  const pw = A > 1.6 ? 1500 : A > .8 ? 1000 : A > .5 ? 860 : 520, ph = Math.round(pw / A), mx = Math.round(Math.max(60, pw * .09)), mt = Math.round(ph * .15 + 90), mb = Math.round(ph * .1 + 70), W = pw + mx * 2, B = ph + mt + mb, pad = 46, C = cv((W + pad * 2) * z, (B + 210) * z), g = C.getContext('2d'), [, c0, c1, gold] = SILK[sk] || SILK[0], top = 120; g.scale(z, z); g.translate(pad, top);
  g.strokeStyle = '#7c2b20'; g.lineWidth = 5; g.beginPath(); g.moveTo(W * .3, 0); g.lineTo(W / 2, -96); g.lineTo(W * .7, 0); g.stroke(); g.fillStyle = '#4a3a2a'; g.beginPath(); g.arc(W / 2, -98, 8, 0, TAU); g.fill();
  g.fillStyle = c0; g.fillRect(0, 0, W, B); g.save(); g.beginPath(); g.rect(0, 0, W, B); g.clip(); g.strokeStyle = c1; g.lineWidth = 2; const u = 54; for (let y = 0, j = 0; y < B + u; y += u * .5, j++) for (let x = (j % 2) * u / 2; x < W + u; x += u) { g.globalAlpha = .55; g.beginPath(); g.moveTo(x, y - u * .22); g.lineTo(x + u * .22, y); g.lineTo(x, y + u * .22); g.lineTo(x - u * .22, y); g.closePath(); g.moveTo(x + 5, y); g.arc(x, y, 5, 0, TAU); g.stroke(); } g.globalAlpha = 1; const r = rnd(2); for (let i = 0; i < B; i += 2) { g.fillStyle = `rgba(${r() < .5 ? 0 : 255},${r() < .5 ? 0 : 245},200,${r() * .05})`; g.fillRect(0, i, W, 1); } g.restore();
  g.fillStyle = gold; g.fillRect(mx - 16, mt - 26, pw + 32, 14); g.fillRect(mx - 16, mt + ph + 12, pw + 32, 14); g.fillStyle = '#efe6cf'; g.fillRect(mx - 7, mt - 7, pw + 14, ph + 14); g.imageSmoothingQuality = 'high'; { const w = sheet.width, h = sheet.height, e = crop * Math.min(w, h); g.drawImage(sheet, e, e, w - e * 2, h - e * 2, mx, mt, pw, ph); }
  const bar = (y, h, ex) => { let q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, '#6d4a33'); q.addColorStop(.35, '#9a7050'); q.addColorStop(1, '#2f1c10'); g.fillStyle = q; g.fillRect(-ex, y, W + ex * 2, h); if (ex > 10) for (const x of [-ex - 16, W + ex - 6]) { q = g.createLinearGradient(0, y - 6, 0, y + h + 6); q.addColorStop(0, '#caa254'); q.addColorStop(.35, '#f4dea0'); q.addColorStop(1, '#6f5118'); g.fillStyle = q; g.beginPath(); g.roundRect(x, y - 6, 22, h + 12, 6); g.fill(); } }; bar(-8, 20, 4); bar(B - 6, 42, 22); return { C, body: [pad, top - 8, W, B + 44].map(v => v * z) };
}
/* ---------- the album: every finished work is kept ---------- */
// Kept on this device, and in the reader's own private corner of the artifact's store when there is one,
// so clearing the browser does not lose the work. A work: { id, at, mod, t, A, silk, wood, hung, gave, th, full, gone }.
const DB = (() => {
  let p; const open = () => p ||= new Promise((ok, no) => { const r = indexedDB.open('seoye', 1); r.onupgradeneeded = () => { for (const k of ['works', 'sheets', 'draft']) r.result.createObjectStore(k); }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const run = async (s, mode, f) => { const d = await open(); return new Promise((ok, no) => { const t = d.transaction(s, mode), q = f(t.objectStore(s)); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error); }); };
  return { get: (s, k) => run(s, 'readonly', o => o.get(k)), all: s => run(s, 'readonly', o => o.getAll()), put: (s, k, v) => run(s, 'readwrite', o => o.put(v, k)), del: (s, k) => run(s, 'readwrite', o => o.delete(k)) };
})();
let works = [], wall = [], far = null, opened = null, origin = 'look', live = null, chain = Promise.resolve(); const held = new Map();
const shelf = () => works.filter(w => !w.gone).sort((a, b) => b.at - a.at), picture = u => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; });
const shrink = (c, m, q = .85) => { const k = Math.min(1, m / Math.max(c.width, c.height)), o = cv(c.width * k, c.height * k), g = o.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, o.width, o.height); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, o.width, o.height); return o.toDataURL('image/jpeg', q); };
const trim = ({ C, body: [x, y, w, h] }) => { const o = cv(w, h); o.getContext('2d').drawImage(C, x, y, w, h, 0, 0, o.width, o.height); return o; };
async function sheetOf(w) { let u = held.get(w.id); if (!u) { try { u = await DB.get('sheets', w.id); } catch { } } if (!u && far) { const d = await far.sheets.doc(w.id).get(); u = d.data()?.img; if (u) DB.put('sheets', w.id, u).catch(() => { }); } if (typeof u !== 'string' || !u.startsWith('data:image/')) throw Error('no picture'); held.set(w.id, u); return picture(u); }
async function keepWork(w, img) {
  w.mod = Date.now(); if (!works.includes(w)) works.push(w); let ok = true; if (img) held.set(w.id, img); try { if (img) await DB.put('sheets', w.id, img); await DB.put('works', w.id, w); } catch { ok = false; } send(w, !!img); return ok || !!far;
}
function send(w, img) { if (!far) return; const { ...m } = w; chain = chain.then(async () => { if (!far) return; if (m.gone) await far.sheets.doc(m.id).delete(); else if (img) { const i = await sheetOf(m); let u = ''; for (const [z, q] of [[1500, .82], [1300, .76], [1100, .7], [900, .64]]) { u = shrink(i, z, q); if (u.length < 235e3) break; } await far.sheets.doc(m.id).set({ img: u }); } await far.works.doc(m.id).set(m); }).catch(e => { if (e?.code === 'quota_exceeded') say('저장 공간이 찼습니다. 작품을 정리해 주세요', 6000); }); }
async function sync() { // the newer record of each work wins, on either side
  const r = await far.works.get(), there = new Map(r.docs.map(d => [d.id, d.data()])); let news = false;
  for (const [id, d] of there) { const w = works.find(x => x.id === id); if (!d || typeof d.mod !== 'number' || (d.th && !String(d.th).startsWith('data:image/')) || (w && w.mod >= d.mod)) continue; const n = { ...d, id }; if (w) works[works.indexOf(w)] = n; else works.push(n); news = true; DB.put('works', id, n).catch(() => { }); if (n.gone) { held.delete(id); DB.del('sheets', id).catch(() => { }); } }
  if (!r.metadata.fromCache) for (const w of [...works]) { const d = there.get(w.id); if (!d || d.mod < w.mod) { if (d || !w.gone) send(w, !d && !w.gone); } } if (news) await refresh();
}
async function load() {
  try { works = (await DB.all('works')).filter(w => w?.id && !works.some(x => x.id === w.id)).concat(works); draft ||= await DB.get('draft', 'd') || null; } catch { }
  try { // scrolls hung before there was an album
    const L = JSON.parse(localStorage.getItem('seoye-wall') || '[]').filter(x => typeof x === 'string' && x.startsWith('data:image/')); let ok = true; for (const [i, u] of L.entries()) { const id = `old-${u.length}-${i}`; if (works.some(w => w.id === id)) continue; const im = await picture(u), t = Date.now() - i * 1000; ok = await keepWork({ id, at: t, t: '벽에 걸었던 글', A: im.width / im.height, silk: 0, hung: t, th: shrink(im, 260, .8), full: true }, u) && ok; } if (L.length && ok) localStorage.removeItem('seoye-wall');
  } catch { }
  await refresh();
}
async function refresh() { await showWall(); if (step === 'setup' && page > 4) sheet(true); }
async function showWall() { const here = st.place, L = shelf().filter(w => w.hung && !temple()).sort((a, b) => b.hung - a.hung).filter(w => !(sea() && w.full)).slice(0, sea() ? 1 : 2), P = await Promise.all(L.map(w => sheetOf(w).then(i => w.full ? i : trim(dress(i, w.A, .62, w, .008))).catch(() => null))); if (here !== st.place) return; wall = L.filter((_, i) => P[i]); Scene.hang(P.filter(Boolean)); mine(); }
async function hangUp(w) { const up = shelf().filter(x => x.hung && x !== w).sort((a, b) => b.hung - a.hung); for (const x of up.slice(1)) { x.hung = 0; keepWork(x); } w.hung = Date.now(); keepWork(w); await showWall(); return up.length > 1; }
// the temple keeps nothing on its walls: a child monk learning to write takes the sheet, and a copy stays in the album
const THANKS = ['우와, 정말 제게 주시는 겁니까? 오늘부터 이 글을 따라 쓰겠습니다!', '고맙습니다! 큰스님께 자랑하고 제 방에 붙여 두겠습니다.', '저도 매일 쓰면 이렇게 쓸 수 있을까요? 하루 한 장씩 꼭 쓰겠습니다!', '글에서 먹 향기가 납니다. 베개 밑에 두고 자겠습니다!', '획이 참 곧습니다! 저는 아직 한 일 자도 삐뚤삐뚤합니다.'];
function give(w) { w.gave = Date.now(); keepWork(w); opened = null; go('look'); Scene.gift(); Sound.play('chime1', .4); const t = THANKS[shelf().filter(x => x.gave).length % THANKS.length]; $('tray').innerHTML = `<div class="talk child"><img src="${Scene.FACE}" alt=""><p><b>동자승</b><span class="line-t">${t}</span></p></div><div class="line"><button class="main" id="again">새 작품 쓰기</button></div>`; say('작품첩에도 남겨 두었습니다', 4000); }
async function pin(w) { if (temple()) { give(w); return; } Sound.play('stamp', .5, .8); const swapped = await hangUp(w); opened = null; look(); if (swapped) say('먼저 건 글은 작품첩에 있습니다', 5000); }
function look(at = true) { if (!wall.length) { home(); return; }
  go('look'); Scene.look(at); $('tray').innerHTML = `${talk(sea() ? 'lookb' : 'look')}<div class="line">${Scene.wall ? `<button class="sub" id="turn">${at ? '창가 보기' : '족자 보기'}</button>` : ''}<button class="main" id="again">새 작품 쓰기</button></div>`; faces($('tray')); say(at && !sea() ? '누르면 커집니다' : '', 4500); }
async function openWork(w, from) {
  let i; try { i = await sheetOf(w); } catch { say('작품을 불러오지 못했습니다', 4000); return; } opened = w; origin = from; $('work').src = w.full ? i.src : dress(i, w.A, 1, w, .008).C.toDataURL('image/png'); go('hang'); say(''); openTray(); Sound.play('page1', .7, .8);
}
function openTray(ask) {
  const w = opened; $('tray').innerHTML = (ask ? `${talk('wash')}<div class="line"><button class="sub" id="erase">씻어 지우기</button><button class="main" id="spare">그대로 두기</button></div>` : `<h3>${esc(w.t)}</h3><p>${new Date(w.at).getFullYear()}년 ${day(w.at)}</p><div class="line"><button class="sub" id="${w.hung && !temple() ? 'down' : 'up'}">${temple() ? '동자승에게 주기' : w.hung ? '내리기' : sea() ? '들보에 걸기' : '벽에 걸기'}</button><button class="sub" id="out">출력·저장</button><button class="sub" id="ask">먹 씻어 지우기</button></div><div class="line"><button class="main" id="shut">닫기</button></div>`); faces($('tray'));
}
function shut() { opened = null; if (origin === 'album' || !wall.length) { page = 6; sheet(); go('setup'); } else look(); }
async function erase() { bin(opened); await showWall(); shut(); }
function bin(w) { w.gone = true; w.hung = 0; w.th = ''; held.delete(w.id); DB.del('sheets', w.id).catch(() => { }); keepWork(w); }
$('mine').onclick = () => { Sound.play('page1', .7); look(); };
$('scene').addEventListener('click', e => { if (step !== 'setup' && step !== 'look') return; const r = $('room').getBoundingClientRect(), i = Scene.hit(e.clientX - r.left, e.clientY - r.top); if (i >= 0 && wall[i]) openWork(wall[i], 'look'); });
async function reach() { if (!cl?.use) return; const [db, user] = await Promise.all([cl.use('db'), cl.use('user')]), id = db && await user?.id?.(); if (!id) return; far = { works: db.collection(`data/users/${id}/lists/works`), sheets: db.collection(`data/users/${id}/lists/sheets`) }; await sync(); }
let dl = null; const cl = window.claude; if (cl?.use) cl.use('downloads').then(d => { dl = d; }).catch(() => { });
function hangTray(ask) { $('tray').innerHTML = ask ? `${talk('wash')}<div class="line"><button class="sub" id="toss">씻어 지우기</button><button class="main" id="outback">그대로 두기</button></div>` : `${talk(st.told ? sea() ? 'hangb' : temple() ? 'hangt' : 'hang' : 'print')}<div class="line"><div class="seg" role="group" aria-label="${sea() ? '글자 빛깔' : '비단 빛깔'}">${(sea() ? WOOD : SILK).map((s, i) => `<button data-silk="${i}" aria-pressed="${(sea() ? wood : silk) === i}">${s[0]}</button>`).join('')}</div></div><div class="line"><button class="sub" id="more3">${more()}</button><button class="sub" id="out">출력·저장</button><button class="sub" id="drop">먹 씻어 지우기</button></div><div class="line"><button class="sub" id="stay">작품첩에만 두기</button><button class="main" id="pin">${temple() ? '동자승에게 주기' : sea() ? '들보에 걸기' : '벽에 걸기'}</button></div>`; faces($('tray')); }
function startHang() { go('hang'); hangTray(); opened = null; const art = sheetArt(1.6), r = compose(1, art), now = Date.now(); Sound.play('page1', .8, .8); say('');
  const w = cur ||= { id: `w${now}-${Math.random().toString(36).slice(2, 7)}`, at: now, hung: 0 }; Object.assign(w, { t: subject(), A: ink.w / ink.h, silk, wood, th: shrink(trim(r), 260, .8) }); live = art; keepWork(w, shrink(art, 2600, .88)).then(ok => { if (cur !== w) return; if (ok) dropDraft(); say(ok ? '작품첩에 담았습니다' : '이 기기에는 담지 못했습니다. 출력·저장을 눌러 주세요', ok ? 3500 : 9000); });
}
/* ---------- printing and saving ---------- */
const PAGE = { a4: ['A4 출력', 210, 297], a3: ['A3 출력', 297, 420], png: ['그림 파일'] }; let out = { look: 'art', to: chat ? 'png' : 'a4' };
function outTray() {
  if (!st.told) { st.told = true; save(); }
  const seg = (k, L, n) => `<div class="seg" role="group" aria-label="${n}">${L.map(([v, t]) => `<button data-out="${k}:${v}" aria-pressed="${out[k] === v}">${t}</button>`).join('')}</div>`;
  $('tray').innerHTML = `<h3>출력·저장</h3><p><span class="line-t">${chat ? '카톡 창에서는 그림을 크게 펴 드리오. 길게 눌러 간직하시오.' : out.to === 'png' ? '사진처럼 보내거나 간직하는 파일이오.' : 'PDF로 내보내오. 파일을 열어 인쇄를 누르시오.'}</span></p>${opened?.full ? '' : `<div class="line">${seg('look', [['art', '작품만'], ['scroll', sea() ? '현판째로' : '족자째로']], '모양')}</div>`}${chat ? '' : `<div class="line">${seg('to', Object.entries(PAGE).map(([k, v]) => [k, v[0]]), '용지')}</div>`}<div class="line"><button class="sub" id="outback">뒤로</button><button class="${canSend ? 'sub' : 'main'}" id="keep">${chat ? '그림 펴기' : '내보내기'}</button>${canSend ? '<button class="main" id="send">벗에게 보내기</button>' : ''}</div>`; ready = null;
}
// one page holding one picture, turned to suit its shape and centred within a printer's margin
async function pdf(c, w, h) {
  if (c.width > c.height) [w, h] = [h, w]; const mm = 72 / 25.4, W = w * mm, H = h * mm, m = 10 * mm, k = Math.min((W - 2 * m) / c.width, (H - 2 * m) / c.height), iw = c.width * k, ih = c.height * k, jpg = new Uint8Array(await (await new Promise(r => c.toBlob(r, 'image/jpeg', .94))).arrayBuffer()), E = new TextEncoder(), parts = [], at = []; let n = 0; const put = x => { const b = typeof x === 'string' ? E.encode(x) : x; parts.push(b); n += b.length; }, obj = (i, d, st) => { at[i] = n; put(`${i} 0 obj\n${d}\n`); if (st) { put('stream\n'); put(st); put('\nendstream\n'); } put('endobj\n'); }, f = v => v.toFixed(2);
  put('%PDF-1.4\n'); obj(1, '<</Type/Catalog/Pages 2 0 R>>'); obj(2, '<</Type/Pages/Kids[3 0 R]/Count 1>>'); obj(3, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${f(W)} ${f(H)}]/Resources<</XObject<</P 4 0 R>>>>/Contents 5 0 R>>`); obj(4, `<</Type/XObject/Subtype/Image/Width ${c.width}/Height ${c.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpg.length}>>`, jpg);
  const t = `q ${f(iw)} 0 0 ${f(ih)} ${f((W - iw) / 2)} ${f((H - ih) / 2)} cm /P Do Q`; obj(5, `<</Length ${t.length}>>`, t); const x = n; put(`xref\n0 6\n0000000000 65535 f \n${[1, 2, 3, 4, 5].map(i => String(at[i]).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size 6/Root 1 0 R>>\nstartxref\n${x}\n%%EOF\n`); return new Blob(parts, { type: 'application/pdf' });
}
const SITE = /\.(vercel|netlify)\.app$/.test(location.hostname) ? location.hostname : 'mukhyanglaw.vercel.app';
function marked(c, bare) { // a warm sheet around the work, with the name of the room small beneath it
  const u = Math.max(c.width * .9, c.height * .5) / 100, m = Math.round(u * (bare ? 5 : 2)), b = Math.round(u * 9), k = cv(c.width + m * 2, c.height + m + b), g = k.getContext('2d'); g.fillStyle = '#f4eee0'; g.fillRect(0, 0, k.width, k.height); g.drawImage(c, m, m);
  const f = u * 2.6, y = k.height - b * .63, t = '묵향 서예방'; g.font = `400 ${f}px "Song Myung","Gowun Batang",serif`; g.textBaseline = 'middle'; const w = g.measureText(t).width, q = f * 1.25, x = (k.width - w - q - f * .5) / 2; g.fillStyle = '#a8322a'; g.beginPath(); g.roundRect(x, y - q / 2, q, q, q * .14); g.fill(); g.fillStyle = '#6b5c4c'; g.fillText(t, x + q + f * .5, y + f * .04); g.fillStyle = '#f8efe0'; g.font = `400 ${q * .74}px "Zen Antique","Yuji Boku",serif`; g.textAlign = 'center'; g.fillText('墨', x + q / 2, y + q * .02); g.fillStyle = '#7d6d5a'; g.font = `400 ${u * 2.1}px "Gowun Batang",serif`; g.fillText(SITE, k.width / 2, k.height - b * .25); return k;
}
// hand the picture to the phone's own share sheet; the frame inside Claude has none
const canSend = !window.claude && (() => { try { return navigator.canShare?.({ files: [new File([new Uint8Array(1)], 'a.jpg', { type: 'image/jpeg' })] }) || false; } catch { return false; } })(); let ready = null;
async function mail() {
  const b = $('send'); b.disabled = true; try {
    if (!ready) { const c = await page1(true); ready = new File([await new Promise(r => c.toBlob(r, 'image/jpeg', .92))], '묵향서예방.jpg', { type: 'image/jpeg' }); }
    await navigator.share({ files: [ready], text: `묵향 서예방에서 쓴 글이오. https://${SITE}` }); say('벗에게 건넸습니다', 3000);
  } catch (e) { if (e?.name === 'NotAllowedError' && ready) say('그림이 다 되었소. 한 번 더 누르시오', 5000); else if (e?.name !== 'AbortError') say('보내지 못했습니다. 내보내기를 눌러 주세요', 6000); } finally { b.disabled = false; }
}
async function page1(png) {
    const z = png ? 1.6 : 2.4; const w = opened; let c; if (w) { const i = await sheetOf(w); if (!w.full && out.look === 'scroll') c = dress(i, w.A, png ? 1.5 : 2, w, .008).C; else { c = cv(i.width, i.height); c.getContext('2d').drawImage(i, 0, 0); } } else c = out.look === 'art' ? sheetArt(z) : compose(png ? 1.5 : 2); if (!png) { const q = cv(c.width, c.height), g = q.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, q.width, q.height); g.drawImage(c, 0, 0); c = q; } return marked(c, out.look === 'art' || w?.full);
}
// the finished picture, as large as the screen allows, to be held down or photographed
function photo(c) {
  const k = Math.min(1, 1600 / Math.max(c.width, c.height)), s = cv(Math.round(c.width * k), Math.round(c.height * k)); s.getContext('2d').drawImage(c, 0, 0, s.width, s.height);
  const P = document.createElement('section'); P.id = 'photo'; P.innerHTML = `<img alt="완성한 작품"><div>${talk('photo')}<button class="main" id="fold">접기</button></div>`; P.querySelector('img').src = s.toDataURL('image/jpeg', .92); room.append(P); faces(P); $('fold').onclick = () => P.remove();
}
async function keep() {
  const b = $('keep'); b.disabled = true; try {
    const png = out.to === 'png', c = await page1(png); if (chat) { photo(c); return; }
    const blob = png ? await new Promise(r => c.toBlob(r, 'image/png')) : await pdf(c, ...PAGE[out.to].slice(1)), d = new Date(), name = `묵향서예방-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, 0)}${String(d.getDate()).padStart(2, 0)}.${png ? 'png' : 'pdf'}`;
    if (dl) { try { await dl.save({ filename: name, data: blob }); say('내보냈습니다', 3000); } catch (e) { say(e?.code === 'host_unavailable' ? '이 앱에서는 안 됩니다. 브라우저로 열어 주세요' : e?.code === 'declined' ? '저장을 그만두었습니다' : '저장하지 못했습니다. 다시 눌러 주세요', 6000); } return; }
    if (window.claude) { say('여기서는 저장이 안 됩니다. 그림을 길게 눌러 주세요', 7000); return; } const u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 9000); say('내보냈습니다', 3000);
  } finally { b.disabled = false; }
}

/* ---------- stepping away ---------- */
let idle = Date.now(), awayRaf; const AWAY = 90000;
function teacup() { // one bowl, a few brush lines, celadon and tea washes
  const c = cv(560, 560), g = c.getContext('2d'), r = rnd(9); g.scale(2, 2); g.lineCap = 'round'; const blot = (X, Y, R, sq, col, a) => { for (let i = 0; i < 6; i++) { g.save(); g.translate(X + (r() - .5) * R * .7, Y + (r() - .5) * R * sq * .5); g.scale(1, sq); const R2 = R * (.7 + r() * .5), q = g.createRadialGradient(0, 0, R2 * .1, 0, 0, R2); q.addColorStop(0, `rgba(${col},${a})`); q.addColorStop(.8, `rgba(${col},${a * .55})`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; g.fillRect(-R2, -R2, R2 * 2, R2 * 2); g.restore(); } };
  const brush = (P, w, a = .9) => { const N = 44, B = t => { const m = 1 - t; return [0, 1].map(i => m * m * m * P[0][i] + 3 * m * m * t * P[1][i] + 3 * m * t * t * P[2][i] + t * t * t * P[3][i]); }; for (let i = 0; i < N; i++) { const t = i / N; g.strokeStyle = `rgba(38,32,30,${a * (.72 + r() * .28)})`; g.lineWidth = w * (.38 + .62 * Math.pow(Math.sin(Math.PI * (t * .86 + .1)), .7)) + r() * .35; g.beginPath(); g.moveTo(...B(t)); g.lineTo(...B(t + 1.2 / N)); g.stroke(); } };
  blot(150, 226, 86, .16, '92,88,82', .13); const bowl = () => { g.beginPath(); g.moveTo(78, 140); g.bezierCurveTo(80, 186, 104, 208, 120, 212); g.lineTo(160, 212); g.bezierCurveTo(176, 208, 200, 186, 202, 140); g.bezierCurveTo(186, 158, 96, 158, 78, 140); g.closePath(); }; g.save(); bowl(); g.clip(); blot(110, 176, 60, .9, '128,164,148', .16); blot(182, 180, 44, 1.1, '86,122,110', .20); g.restore(); g.save(); g.beginPath(); g.ellipse(140, 140, 56, 13, 0, 0, TAU); g.clip(); blot(140, 146, 60, .3, '186,142,66', .26); g.restore();
  brush([[78, 139], [92, 121], [186, 120], [203, 140]], 2.6); brush([[202, 140], [186, 158], [96, 158], [78, 140]], 3); brush([[77, 142], [80, 186], [102, 206], [122, 212]], 5); brush([[203, 142], [201, 184], [180, 206], [159, 212]], 3.6); brush([[118, 213], [118, 224], [160, 225], [163, 212]], 3.8); brush([[128, 200], [122, 184], [128, 172], [108, 164]], 2.6, .55); brush([[129, 200], [134, 180], [146, 170], [170, 172]], 3, .55); brush([[128, 200], [130, 188], [136, 176], [140, 166]], 2, .5);
  for (const [X, Y] of [[222, 222], [70, 228]]) for (let i = 0; i < 3; i++) { g.fillStyle = `rgba(196,70,90,${.35 + r() * .25})`; g.beginPath(); g.ellipse(X + Math.cos(i * 2.1) * 4, Y + Math.sin(i * 2.1) * 2.4, 4, 2.6, i, 0, TAU); g.fill(); } return c;
}
function away(on) {
  const A = $('away'); if (on === A.classList.contains('on')) return; A.classList.toggle('on', on); Grind.pause(on); Sound.quiet(on); idle = Date.now(); cancelAnimationFrame(awayRaf); if (!on) return; if (S) { S = null; Sound.brush(0); hand(false); } ptr.clear(); pinch = null;
  const c = $('tea'), g = c.getContext('2d'), still = matchMedia('(prefers-reduced-motion:reduce)').matches; c.width = c.height = 560; const cup = teacup(), sl = cv(110, 110), q = sl.getContext('2d'); q.drawImage(sealArt(110), 0, 0); let l = 0;
  const wisp = (x0, T, p, len, a) => { const N = 34, P = []; for (let i = 0; i <= N; i++) { const t = i / N; P.push([x0 + Math.sin(t * 5.2 - T * .75 + p) * (3 + 19 * t) + Math.sin(t * 2.1 - T * .3 + p * 2) * 11 * t, 128 - t * len]); } for (let k = 0; k < 3; k++) for (let i = 0; i < N; i++) { const t = i / N, f = Math.sin(Math.PI * Math.min(1, t * 1.02)) * (.75 + .25 * Math.sin(t * 7 - T + p)); g.strokeStyle = `rgba(84,82,80,${a * f * [.10, .16, .5][k]})`; g.lineWidth = [15, 8, 2][k] * (.35 + t * .9) * (.6 + f * .5); g.beginPath(); g.moveTo(...P[i]); g.lineTo(...P[i + 1]); g.stroke(); } };
  const f = n => { awayRaf = requestAnimationFrame(f); if (n - l < 40) return; l = n; const T = still ? 1 : n / 1000; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 560, 560); g.drawImage(cup, 0, 0); g.setTransform(2, 0, 0, 2, 0, 0); g.lineCap = 'butt'; wisp(126, T, 0, 112, .8); wisp(150, T, 2.1, 94, .6); wisp(138, T, 4.3, 122, .35); g.drawImage(sl, 226, 196, 34, 34); }; awayRaf = requestAnimationFrame(f);
}
$('away').onclick = () => { away(false); say(line('back'), 5000); }; $('leave').onclick = () => away(true);
for (const k of ['pointerdown', 'pointermove', 'keydown']) addEventListener(k, () => { idle = Date.now(); }, true);
addEventListener('pointerdown', () => Sound.start(), true); addEventListener('click', () => Sound.start(), true);
setInterval(() => { if (Grind.isAuto && step === 'grind' && level < 1) idle = Date.now(); if (Date.now() - idle > AWAY && !demo) away(true); }, 2000);
document.addEventListener('visibilitychange', () => { Sound.hide(document.hidden); Scene.pause(document.hidden); if (document.hidden) { if (dirty) keepDraft(); away(true); } });

// a keyboard at hand: undo, the size of the brush, the next letter or step, and back
addEventListener('keydown', e => {
  if (e.isComposing || /INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName) && document.activeElement.type !== 'range') return; if ($('away').classList.contains('on')) { e.preventDefault(); $('away').click(); return; }
  if (e.key === 'Escape' && step !== 'setup') { $('back').click(); return; } if (step !== 'write' || asking || S) return; const hit = q => { const b = $('tray').querySelector(q); if (b && !b.disabled) { b.click(); return true; } };
  if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') { e.preventDefault(); hit('#undo'); return; } if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === 'BracketLeft' || e.code === 'BracketRight') { const r = $('size'); r.value = +r.value + (e.code === 'BracketLeft' ? -.15 : .15); tool.size = +r.value; tool.mine = true; return; }
  if (document.activeElement?.type === 'range') return; if (e.key === 'ArrowRight') hit('[data-go]'); if (e.key === 'ArrowLeft') hit(painting() ? '#ap' : '#sp');
});
$('weather').onclick = () => { const k = Object.keys(WX); st.wx = k[(k.indexOf(st.wx) + 1) % 3]; save(); air(); say(st.wx === 'birds' && Sound.hour(new Date().getHours()) === 'night' ? '풀벌레 우는 밤' : WX[st.wx][0], 2200); if (step === 'setup' && page === 1) sheet(true); };
$('incense').onclick = () => { const on = !Scene.lit; Scene.light(on); smell(); say(on ? '향을 피웠습니다' : '향을 거두었습니다', 2600); if (on) Sound.play('chime1', .3); };
$('mute').onclick = () => { Sound.toggle(); muteIcon(); };
$('back').onclick = () => { Sound.play('page2', .7); if (step !== 'write') demo = null; if (step === 'grind') { Grind.close(); go('setup'); } else if (step === 'write') { finish(); clearTimeout(nextT); if (dirty) keepDraft(); home(); } else if (step === 'seal') unseal(); else if (step === 'look') home(); else if (step === 'hang' && opened) shut(); else if (step === 'hang') { reopen(); go('seal'); sealTray(); layout(); } say(''); };
let rs; addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(() => { if (document.activeElement?.type === 'text' && !mouse) return; if (refit()) { drawer(false); $('paper').style.transition = 'none'; } Scene.resize(); if (step === 'grind') Grind.size(); if (step === 'write' || step === 'seal') layout(); }, 150); });
seat(); Scene.tell = mine; Scene.init($('scene')); Grind.init($('grind')); muteIcon(); air(); if (chat && fresh) page = 9; sheet(); load().then(reach).catch(() => { far = null; }); requestAnimationFrame(loop);
if (location.hostname === 'localhost') window.__t = { st, tool, get ink() { return ink; }, setLevel(v) { level = v; }, get view() { return view; }, startWrite, play, go, get works() { return works; }, get draft() { return draft; }, set far(f) { far = f; }, sync, review, home, cv, shrink, keepWork, showWall, openWork, album() { page = 6; sheet(); } };
}
