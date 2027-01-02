// "AI에 시키기": 확인을 마치고 저장한(비식별화된) 자료만 골라 질문글 하나로 묶는다
import * as C from './core.js';
const COMMON = `너는 이 자료의 주인인 변호사를 돕는다. 일반론이 아니라 이 변호사라면 어떻게 판단할지를 자료에 근거해서 답해 줘.
- 자료에 없는 내용은 "자료에 없음"이라고 하고 짐작으로 채우지 마. 내 방식이라고 말할 때는 어느 노하우인지 밝혀 줘.
- 자료를 근거로 판단을 설명할 때는 먼저 그 대목을 짧게 그대로 옮기고 파일 이름을 적은 뒤에 말해 줘. 옮길 문장이 없으면 근거가 없다고 해 줘.
- 판례와 조문은 지금 유효한지 원문으로 확인하고, 확인하지 못한 것은 [확인 필요]라고 표시해 줘. 판례번호를 지어내지 마.
- 상대방 서면과 당사자 주장은 법원의 판단과 구별해 줘.
- 원고1-1, 피고1-1, [전화 가림] 같은 표시는 비식별화한 것이다. 그대로 두고 실제 이름을 추측하지 마. 앞 숫자는 사건, 뒤 숫자는 그 사건 안의 사람 차례라서 이름표가 같으면 같은 사람이고, 앞 숫자가 다르면 다른 사건의 사람이다. 앞 숫자가 없는 원고1은 자료마다 따로 매긴 것이다. 사건번호1, 지방법원1도 가린 것이고, 이것은 번호가 같으면 같은 사건, 같은 법원이다.`;
// 네 번째 칸은 하는 일, 다섯째는 먼저 고를 자료, 여섯째는 어느 버전에서 보이는지
export const TASKS = [
  ['write', '서면 쓰기', '방향과 요청사항, 자료를 묶어 초안을 씁니다', '', ['6', '7', '8', '3', 'C']],
  ['think', '또 하나의 나에게 묻기', '내 지식과 전략, 겪은 사건으로 판단을 묻습니다', `너는 지금부터 이 자료의 주인인 변호사, 곧 "또 하나의 나"다. 아래 질문에 내가 판단하듯이 답해 줘.
1) 결론: 나라면 어떻게 할지 한두 문장.
2) 내 방식에서 나온 근거: 어느 노하우, 스타일, 지난 사건에서 그렇게 판단했는지 이름을 대 줘. 지난 사건에서 진 이유가 이번에도 되풀이될 수 있으면 먼저 말해 줘.
3) 법리: 내 학습 노트, 책, 자료집, 판결문에 있는 것을 요건사실과 증명책임 순서로 정리하고 출처를 적어 줘.
4) 반대편의 나: 이 판단이 틀릴 수 있는 이유와, 상대방이라면 찌를 곳.
5) 내 자료만으로는 모르는 것: 일반 지식으로 채운 부분은 "내 자료에 없음, 일반론"이라고 구별해 줘. 내가 더 공부하거나 적어 둘 것도 한두 가지 알려 줘.
내 비위를 맞추지 말고, 자료에 있는 내 기준과 질문이 어긋나면 그렇다고 말해 줘.`, ['6', '7', '8', '3', 'C']],
  ['why', '이긴 이유·진 이유 찾기', '판결문과 내 서면을 맞춰 봅니다', `이 사건을 돌아보게 해 줘. 진행 사건 파일의 방향과 진행 기록, 내 서면, 상대방 서면, 판결문을 함께 봐 줘.
1) 결과와, 법원이 승패를 가른 대목을 판결문에서 찾아 [p.쪽수]와 함께 적어 줘.
2) "쟁점 / 내 주장 / 상대방 주장 / 법원의 판단 / 누가 통했나"를 표로 정리해 줘.
3) 이겼다면 왜 이겼는지, 졌다면 왜 졌는지를 나눠 적어 줘: 사실과 증거, 법리, 주장 방법, 내가 바꿀 수 없었던 사정.
4) 처음 정한 방향 가운데 맞은 것과 틀린 것, 의뢰인 요청사항 가운데 도움이 된 것과 해가 된 것을 알려 줘.
5) 다음에도 그대로 할 것과 바꿀 것을 세 가지 이내로 적어 줘.
판결문에 적힌 이유와 네 추측을 반드시 구별해 줘. 판결문이 없으면 이유를 단정하지 마. 듣기 좋게 쓰지 말고 냉정하게 써 줘.`, ['6', '7', '8', '3', 'C']],
  ['grow', '강점과 확장 방향 찾기', '쌓인 사건에서 내 강점을 찾습니다', `내가 쌓은 사건 기록, 노하우, 스타일, 나를 돌아본 글을 보고 변호사로서의 강점을 찾아 줘. 아래 다섯 제목으로만 나눠 써 줘.
1) 흥미: 나는 이런 사건에 끌린다. 분야뿐 아니라 하는 일(사실 파헤치기, 법리 다툼, 협상, 신문, 의뢰인 설득 등)로도 나눠 봐 줘.
2) 강점: 나는 이것을 잘한다. "내가 잘한 것"과 "이긴 이유"에서 되풀이되는 것을, 어느 사건에서 보이는지 사건마다 근거를 대 줘.
3) 강점 살리기: 지금 맡은 사건에서 바로 써먹을 방법 세 가지. 좋아하지만 아직 약한 것은 어떻게 키울지도.
4) 넓혀 갈 방향: 지금 강점에서 한 걸음 옆에 있는 분야나 일 세 가지. 각각 왜 맞는지, 모자란 것, 더 공부할 것, 석 달 안에 해 볼 작은 일 하나.
5) 못 보고 있는 것: 내 약점이나, 기록이 모자라 알 수 없는 것.
"나의 강점 기록"이 있으면 그때와 견주어 무엇이 자랐고 무엇이 그대로인지 맨 앞에 두세 문장으로 말해 줘.
사건 수가 적으면 적다고 먼저 말하고, 한두 건으로 강점이라고 단정하지 마. 승패는 사건 자체의 유불리에도 달렸으니 승률만으로 실력을 판단하지 마. 시장 전망처럼 기록에 없는 이야기는 일반론이라고 밝혀 줘. 칭찬하려 하지 말고 근거로 말해 줘.`, ['6']],
  ['compare', '방향 비교하기', '내 방향과 의뢰인 요청사항을 맞춰 봅니다', `진행 사건 파일의 "의뢰인 요청사항"과 "진행 계획"(내가 진행하려는 방향)을 비교해 줘.
1) 의뢰인 요청사항마다 "내 방향에 들어 있는지 / 법적으로 의미가 있는지 / 필요한 증거 / 서면에 넣으면 좋은지, 해로운지"를 표로 보여 줘.
2) 내 방향에서 빠진 것과, 의뢰인의 기대와 어긋나는 것을 짚어 줘.
3) 넣지 않기로 할 것은 의뢰인에게 어떻게 설명할지 두세 문장으로 써 줘.
4) 마지막에 하나로 합친 진행 방향을 제안해 줘.
적혀 있지 않은 칸은 비어 있다고 말하고 짐작으로 채우지 마.`, ['6', '8', '7', 'C'], 'solo'],
  ['compare2', '대표님 방향과 비교', '대표님 방향과 내 생각을 나란히 봅니다', `진행 사건 파일의 "대표님 진행 방향", "진행 계획"(내가 생각한 방향), "의뢰인 요청사항"을 비교해 줘.
1) "쟁점 / 대표님 방향 / 내 생각 / 같은지 다른지 / 각각의 근거와 위험 / 필요한 증거"를 표로 보여 줘. 한쪽 편을 들지 말고 같은 잣대로 봐 줘.
2) 대표님 방향에서 내가 놓친 점과, 대표님이 그렇게 정하셨을 만한 이유를 적어 줘. 이유가 적혀 있지 않으면 추측이라고 밝혀 줘.
3) 내 생각 가운데 말씀드릴 만한 것과, 근거가 약해 접는 게 나은 것을 나눠 줘.
4) 대표님께 여쭐 질문을 세 개 이내로, 짧고 공손하게 써 줘.
5) 이 사건에서 내가 배울 점을 한 줄로 적어 줘.
적혀 있지 않은 칸은 비어 있다고 말하고 짐작으로 채우지 마.`, ['6', 'A', '8', 'C'], 'asso'],
  ['form', '대표님 서식 익히기', '대표님 서면에서 서식 기준표를 만듭니다', `아래 "대표님이 쓴 서면"에서 서식과 글의 짜임만 뽑아 줘. 사건 내용은 옮기지 마.
1) 서식 기준표: 제목, 사건 표시, 당사자 표시, 첫머리 문장, 목차 번호 매기는 방식, 소제목 쓰는 법, 증거 적는 법, 판례 인용하는 법, 맺음말, 날짜와 서명. 칸마다 실제 표현을 짧게 들어 줘.
2) 글의 짜임: 결론을 어디에 두는지, 상대방 주장을 어떻게 옮기고 반박하는지, 문단 길이, 자주 쓰는 말과 쓰지 않는 말.
3) 바로 쓸 수 있는 빈 틀 하나. 채울 곳은 [  ]로 비워 줘.
4) 내기 전에 볼 점검표 열 줄.
여러 서면에서 같으면 "기준", 한 번만 나오면 "참고"라고 구별해 줘. 글만 있는 자료라 글꼴, 여백, 줄 간격은 알 수 없으니 그 부분은 지어내지 마.`, ['A'], 'asso'],
  ['polish', '대표님 서식에 맞추기', '내 초안을 대표님 서식으로 다듬습니다', `"내가 쓴 서면"을 대표님 서식 노트와 "대표님이 쓴 서면"의 서식에 맞게 고쳐 줘.
1) 먼저 "내 표현 / 고친 표현 / 이유"를 표로 보여 줘. 그래야 내가 배울 수 있어.
2) 고친 전문을 써 줘. 사실, 금액, 날짜, 증거번호, 법리는 바꾸지 마.
3) "대표님 진행 방향"과 어긋나는 내용이 있으면 고치지 말고 따로 알려 줘.
4) 다음에 혼자 쓸 때 기억할 점 세 가지를 적어 줘.`, ['7', '6'], 'asso'],
  ['reuse', '기존 서면 고쳐 쓰기', '예전에 쓴 비슷한 서면에서 시작합니다', '아래 "내가 쓴 서면"을 틀로 삼아 이번 사건의 서면 초안을 써 줘.\n1) 먼저 틀에서 그대로 쓸 부분, 바꿀 부분, 뺄 부분을 짧게 표로 보여 줘.\n2) 관련 최신 판례를 찾아 원문을 확인하고 알맞은 자리에 넣어 줘.\n3) 내 문체를 따르고, 예전 사건의 사실이 섞이지 않게 해 줘.', ['7', '6']],
  ['rebut', '상대방 서면 반박', '주장마다 반박과 약점을 정리합니다', '상대방 서면의 주장을 하나씩 나눠 "상대방 주장 / 근거 / 인정할지 다툴지 / 우리 반박 / 필요한 증거"로 정리하고, 1~2쪽 반박 뼈대를 만들어 줘.\n우리에게 가장 아픈 주장 세 가지와 대비책도 적어 줘.', ['8', '7', '6']],
  ['plan', '진행 계획 점검', '빠진 쟁점과 다음 할 일을 봅니다', '진행 계획을 점검해 줘. 빠진 쟁점, 상대방이 찌를 가장 아픈 곳, 모자란 증거, 확인할 기간, 다음에 할 일을 순서대로 적어 줘.\n내 계획과 다른 제안은 따로 표시해 줘.', ['6', '8', '7', 'C']],
  ['learn', '노하우 뽑기', '서면과 판결을 비교해 배웁니다', '내 주장, 상대방의 반박, 법원의 판단, 이유를 표로 정리하고 무엇이 통했고 무엇이 통하지 않았는지 알려 줘.\n거기서 보이는 내 전략을 노하우 카드 초안으로 써 줘. 카드는 "어떤 상황에서 / 나는 이렇게 한다 / 그렇게 하는 이유 / 이럴 때는 하지 않는다 / 겪은 사건이나 근거" 순서로 쓰고, 추측은 추측이라고 표시해 줘.', ['7', '8', '3']],
  ['habit', '고친 습관 찾기', '초안을 고친 기록에서 되풀이되는 것을 찾습니다', `"초안을 고친 기록"은 네가 쓴 초안을 내가 직접 고친 것이다. 여기서 내가 되풀이하는 고치는 습관을 찾아 줘.
- 서로 다른 서면 2건 이상에서 되풀이되는 것만 습관으로 보고, 한 번뿐인 것은 줄 끝에 (참고)라고 적어 줘. 기록이 1건뿐이면 모두 (참고)로 적어 줘.
- 말투, 문장 길이, 짜임과 순서, 주장의 세기, 빼는 내용, 더하는 내용을 살펴 줘. 사실을 바로잡았거나 그 사건에만 맞는 수정은 습관이 아니니 빼 줘.
- "내가 밝힌 고친 이유"가 있으면 네 추측보다 먼저 믿어 줘.
- "나의 스타일"에 이미 적힌 습관은 이번 기록과 맞으면 남기고, 어긋나면 고쳐서 하나의 목록으로 합쳐 줘.
답은 아래 꼴의 목록만 써 줘. 인사말이나 설명은 붙이지 마. 15줄을 넘기지 마.
- (이렇게 쓴다 / 이렇게 쓰지 않는다). 예: "초안 표현" → "최종 표현"
실제 이름, 사건번호, 사건 내용은 적지 마.`, ['B']],
  ['voice', '내 문체 배우기', '서면에서 내 글쓰기 버릇을 찾습니다', '내가 쓴 서면에서 첫머리, 주장을 펴는 순서, 반박하는 방법, 자주 쓰는 표현, 쓰지 않는 표현을 실제 문장과 함께 정리해 줘. "나의 스타일"에 적은 것과 다른 점도 알려 줘.\n- 서로 다른 서면 3건 이상에서 되풀이되는 것만 "내 문체"로 보고, 그보다 적으면 "참고"라고 표시해 줘.\n- 사건 내용이나 쟁점 때문에 나온 표현은 문체로 보지 마.\n- 서면이 3건보다 적으면 먼저 그렇다고 알려 줘.', ['7']],
  ['blogvoice', '블로그 문체 배우기', '내 블로그 글에서 글 쓰는 버릇을 찾습니다', '내가 쓴 블로그 글에서 제목 짓는 법, 첫 문장으로 눈길을 끄는 법, 어려운 법을 풀어 말하는 법, 문단과 소제목의 길이, 말끝(~해요, ~합니다), 자주 쓰는 표현과 쓰지 않는 표현, 글을 맺고 상담으로 잇는 법을 실제 문장과 함께 정리해 줘.\n- 서로 다른 글 3편 이상에서 되풀이되는 것만 "내 블로그 문체"로 보고, 그보다 적으면 "참고"라고 표시해 줘.\n- 서면 문체와 섞지 마. 주제 때문에 나온 표현은 문체로 보지 마.\n- 마지막에 다음 글을 쓸 때 그대로 따를 지침을 10줄 이내로 적어 줘.', ['7']],
  ['book', '책·자료집 학습하기', '정한 방향대로 학습 노트를 만듭니다', '', []],
  ['free', '직접 묻기', '자료만 골라 마음대로 묻습니다', '', ['6']],
];
const body = t => t.replace(/^---[\s\S]*?\n---\s*/, '');
// 내 사건 자료. 책과 공개 판결문은 인용할 번호가 있어 건드리지 않는다
export const HIDE = /^(?:[023678A-C]_|00_나의)/;
export function groups(lib) {
  const own = Object.keys(lib).filter(p => /^[3678AC]_/.test(p)).map(p => ({ p, m: C.parseMeta(lib[p]) })), byNo = new Map(), g = new Map();
  own.forEach(({ m }) => { if (m['사건 묶음'] && m['사건번호']) byNo.set(m['사건번호'], m['사건 묶음']); });
  own.forEach(({ p, m }) => { if (p[0] === '6' && m['사건번호']) byNo.set(m['사건번호'], m['사건']); });
  own.forEach(({ p, m }) => { const k = p[0] === '6' ? m['사건'] : m['사건 묶음'] || byNo.get(m['사건번호']) || m['사건번호']; if (!k) return; const o = g.get(k) || { kind: '', paths: [] }; o.kind ||= m['분류'] || ''; o.paths.push(p); g.set(k, o); });
  return g;
}
// 문체는 같은 종류끼리 배워야 하므로 서면 종류별로 센다: [[종류, 파일들], ...] 많은 순
export function briefKinds(lib, dir) {
  const g = new Map(), seen = new Set();
  for (const p of Object.keys(lib).filter(p => p.startsWith(dir)).sort()) { const m = C.parseMeta(lib[p]), k = m['서면 종류'] || '종류 모름', id = m['자료번호'] || p; if (!g.has(k)) g.set(k, { paths: [], n: 0 }); const o = g.get(k); o.paths.push(p); if (!seen.has(id)) { seen.add(id); o.n++; o.ids = [...(o.ids || []), id]; } }
  return [...g].sort((a, b) => b[1].n - a[1].n);
}
export const BLOG = '블로그 글', isBlog = (lib, p) => C.parseMeta(lib[p])['서면 종류'] === BLOG;
const sameKind = (lib, dir, blog = false) => { const t = briefKinds(lib, dir).find(x => (x[0] === BLOG) === blog); if (!t) return []; const ids = t[1].ids.slice(-5); return t[1].paths.filter(p => ids.includes(C.parseMeta(lib[p])['자료번호'] || p)); };
export const BRIEFS = { 민사: ['소장', '답변서', '준비서면', '항소이유서', '가처분신청서', '내용증명'], 형사: ['변호인의견서', '변론요지서', '고소장', '항소이유서', '반대신문사항'], 가사: ['소장', '답변서', '준비서면', '조정신청서'], 행정소송: ['소장', '집행정지신청서', '준비서면', '답변서'], 행정심판: ['행정심판청구서', '보충서면', '집행정지신청서', '답변서'], 학폭위: ['의견서', '행정심판청구서', '집행정지신청서', '소장'] };
// 사건에 적은 말과 많이 겹치는 판결문·노트·책을 고른다. 흔한 말은 덜 친다
const COMMON_WORDS = new Set('원고 피고 사건 판결 법원 주장 진행 계획 방향 의뢰인 상대방 한다 있다 없다 경우 대한 위한 그리고 먼저 다툰다 민사 형사 행정 가사 이유 사실 인정 제출 청구 요청사항 목표 기록'.split(' '));
const words = t => new Set((t.match(/[가-힣]{2,}/g) || []).map(w => w.length > 2 ? w.replace(/(?:으로|에서|에게|하고|하는|한다|했다|부터|까지|은|는|이|가|을|를|의|에|로|와|과|도|만)$/, '') : w).filter(w => w.length > 1 && !COMMON_WORDS.has(w)));
export function related(lib, text, max = 5, room = 60000, re = /^[1249D]_/, now = '') {
  const ps = Object.keys(lib).filter(p => re.test(p) && !p.startsWith(FORM) && (!/공부용|내가 물어볼 때만/.test(C.parseMeta(lib[p])['쓰는 때'] || '') || now && C.usesIn(lib[p]).includes(now))), ws = [...words(text)], has = ws.map(w => ps.filter(p => lib[p].includes(w)));
  const score = new Map(); has.forEach(l => l.forEach(p => { const o = score.get(p) || [0, 0]; o[0] += Math.log(1 + ps.length / l.length); o[1]++; score.set(p, o); }));
  // 자료에 붙인 키워드가 이번 사건에도 나오면 그 장을 앞세운다
  for (const p of ps) { const hit = (C.parseMeta(lib[p])['키워드'] || '').split('; ').filter(k => k && C.hasKey(text, k)); if (hit.length) { const o = score.get(p) || [0, 0]; o[0] += hit.length * 4; o[1] += hit.length * 2; score.set(p, o); } }
  // 이 사건에서 쓰겠다고 내가 지정한 자료가 가장 먼저다. 키워드로 지정했으면 그 말이 나오는 사건에서 앞세운다
  for (const p of ps) for (const u of C.usesIn(lib[p])) { const at = u === now ? 1000 : C.hasKey(text, u) ? 20 : 0; if (at) { const o = score.get(p) || [0, 0]; score.set(p, [o[0] + at, o[1] + 2]); } }
  const out = []; for (const [p, [, n]] of [...score].sort((a, b) => b[1][0] - a[1][0])) { if (out.length >= max) break; if (n < 2 || lib[p].length > room) continue; out.push(p); room -= lib[p].length; }
  return out;
}
// 책과 자료집마다 몇 부분을 배웠고 다음은 어디인지
export function progress(lib) {
  const done = new Set(Object.keys(lib).filter(p => p[0] === '9').flatMap(p => (C.parseMeta(lib[p])['출처 파일'] || '').split('; '))), by = new Map();
  for (const p of Object.keys(lib).filter(p => /^[D1]_.+\//.test(p)).sort((x, y) => (y[0] === 'D') - (x[0] === 'D') || x.localeCompare(y))) {
    const k = p.slice(0, p.lastIndexOf('/')), b = by.get(k) || { name: C.parseMeta(lib[p])['서명'] || k.split('/').pop(), total: 0, done: 0, next: '' };
    b.total++; if (done.has(C.diskPath(p))) b.done++; else b.next ||= p; by.set(k, b);
  }
  return [...by.values()];
}
// 같은 분류의 끝난 사건 가운데 이유를 적어 둔 것. 쟁점이 겹치는 순
const PAST = ['법원이 든 이유', '이기거나 진 이유', '내가 잘한 것', '다음에는 이렇게 한다'];
const secs = (md, ks) => body(md).split(/^(?=## )/m).filter(x => ks.some(k => x.startsWith('## ' + k)) && x.split('\n').slice(1).join('').trim()).join('').trim();
export function past(lib, g, max = 2, more = '') {
  const now = new Set(g?.paths || []), me = words([...now].filter(p => p[0] === '6').map(p => secs(lib[p], ['목표', '의뢰인 요청사항', '사실관계', '핵심 쟁점', '진행 계획', '비교하고 정한 방향', '대표님 진행 방향'])).join('\n') + '\n' + more);
  return Object.keys(lib).filter(p => p[0] === '6' && !now.has(p) && C.parseMeta(lib[p])['결과'] && (!g?.kind || C.parseMeta(lib[p])['분류'] === g.kind) && secs(lib[p], PAST))
    .map(p => [p, [...words(body(lib[p]))].filter(w => me.has(w)).length]).filter(x => x[1] > 0).sort((x, y) => y[1] - x[1]).slice(0, max).map(x => x[0]);
}
// 할 일과 사건에 맞춰 먼저 골라 둘 자료. 책과 시험 자료는 스스로 고르지 않는다
export const FORM = '9_학습노트/대표님 서식';
export function suggest(lib, task, group, mode, what = '', q = '') {
  if (task === 'book') { // 아직 노트를 만들지 않은 첫 부분부터
    const next = progress(lib).find(b => b.next)?.next; return new Set(next ? [next] : []);
  }
  // 블로그 글에는 사건 자료를 넣지 않는다. 내 블로그 글과 나의 스타일, 주제에 맞는 책·판결만 고른다
  if (task === 'write' && what === BLOG) { const ps = Object.keys(lib).filter(p => p[0] === '7' && isBlog(lib, p)).sort(); return new Set([...(lib[C.STYLE_FILE] ? [C.STYLE_FILE] : []), ...ps.slice(-5), ...(q.trim() ? related(lib, q, 4, 40000, /^[1249D]_/) : [])]); }
  const want = TASKS.find(t => t[0] === task)[4], g = group && groups(lib).get(group), out = new Set();
  for (const p in lib) if (p === C.STYLE_FILE || (p.startsWith(C.KNOW + '/') && task !== 'voice' && task !== 'blogvoice' && (task === 'grow' || !C.SELF.includes(C.parseMeta(lib[p])['분야'])))) out.add(p);
  if (g) g.paths.filter(p => want.includes(p[0])).forEach(p => out.add(p));
  const boss = Object.keys(lib).filter(p => p.startsWith('A_')).sort((a, b) => !!(g && C.parseMeta(lib[a])['분류'] === g.kind) - !!(g && C.parseMeta(lib[b])['분류'] === g.kind));
  if (task === 'form') return new Set(sameKind(lib, 'A_'));
  if (task === 'polish' || ((task === 'reuse' || task === 'write') && mode === 'asso')) { boss.slice(-2).forEach(p => out.add(p)); Object.keys(lib).filter(p => p.startsWith(FORM)).forEach(p => out.add(p)); }
  const mine = Object.keys(lib).filter(p => p[0] === '7' && !isBlog(lib, p) && !(g && g.paths.includes(p)) && (!g || C.parseMeta(lib[p])['분류'] === g.kind));
  const fixes = Object.keys(lib).filter(p => p.startsWith('B_')).sort();
  if (task === 'habit') return new Set([...(lib[C.STYLE_FILE] ? [C.STYLE_FILE] : []), ...fixes.slice(-8)]);
  if (task === 'write') {
    // 무죄를 다투는 사건에는 무죄주장 서면을, 선처를 구하는 사건에는 양형참작 서면을 본보기로
    const aim = q + (g ? g.paths.filter(p => p[0] === '6').map(p => lib[p]).join('\n') : ''), tone = p => { const u = C.parseMeta(lib[p])['유형'] || ''; return /무죄주장/.test(u) ? (/무죄|부인|다툰/.test(aim) ? 1 : 0) : /양형참작/.test(u) ? (/양형|선처|자백|인정/.test(aim) ? 1 : 0) : 0; };
    const sf = fixes.filter(p => what && C.parseMeta(lib[p])['서면 종류'] === what); (sf.length ? sf : fixes).slice(-2).forEach(p => out.add(p));
    const same = mine.filter(p => what && (C.parseMeta(lib[p])['서면 종류'] || '').includes(what)); (same.length ? same : mine).sort((x, y) => tone(x) - tone(y)).slice(-3).forEach(p => out.add(p));
    if (g) past(lib, g).forEach(p => out.add(p));
    if (g) related(lib, g.paths.filter(p => p[0] === '6').map(p => body(lib[p]).replace(/\n## 진행 기록[\s\S]*/, '').replace(/^## .*$/gm, '')).join('\n') + '\n' + q, 5, 60000, /^[1249D]_/, group).forEach(p => out.add(p));
    else if (q.trim()) related(lib, q).forEach(p => out.add(p));
  }
  if (task === 'think') {
    past(lib, g, 3, q).forEach(p => out.add(p)); Object.keys(lib).filter(p => p.startsWith('B_')).sort().slice(-1).forEach(p => out.add(p));
    related(lib, q + '\n' + (g ? g.paths.filter(p => p[0] === '6').map(p => body(lib[p]).replace(/\n## 진행 기록[\s\S]*/, '').replace(/^## .*$/gm, '')).join('\n') : ''), 6, 60000, /^[12459D]_/, group).forEach(p => out.add(p));
  }
  if (task === 'grow') Object.keys(lib).filter(p => p[0] === '6').forEach(p => out.add(p));
  if (task === 'reuse') mine.slice(-2).forEach(p => out.add(p));
  if (task === 'voice' || task === 'blogvoice') sameKind(lib, '7_', task === 'blogvoice').forEach(p => out.add(p));
  return out;
}
function learnPrompt(lib, paths) {
  const books = new Map(); for (const p of paths) if (/^[1D]/.test(p) && lib[p]) { const m = C.parseMeta(lib[p]); books.set(m['서명'], m); }
  const dir = [...books].map(([n, m]) => {
    const ks = (m['학습 방향'] || '').split(', '), ls = Object.values(C.LEARN).filter(l => ks.includes(l[0]));
    return `"${n}"에서 배울 것\n${ls.map(l => `- ${l[0]}: ${l[1]}`).join('\n')}${m['활용할 사건'] ? `\n- 활용할 사건: ${m['활용할 사건']}. 이런 사건에서 바로 꺼내 쓸 주장, 요건, 근거를 앞에 정리해 줘.` : ''}${m['특히 배울 점'] ? `\n- 특히: ${m['특히 배울 점']}` : ''}`;
  }).join('\n\n');
  return `아래 자료를 읽고 정해 둔 방향대로 학습 노트를 만들어 줘.\n\n${dir}\n\n지킬 것\n- 원문을 줄여 옮기지 말고, 위 방향에 필요한 것만 네 말로 정리해 줘. 방향과 상관없는 내용은 빼 줘.\n- 항목마다 근거 쪽수를 [p.123]처럼 적어 줘. 쪽수 표시가 없으면 쪽수를 지어내지 마.\n- 저자의 견해, 판례, 법령을 구별해 줘. 자료가 나온 뒤 바뀌었을 수 있는 것은 [확인 필요]로 표시해 줘.\n- 마지막에 "이럴 때 이 노트를 본다"를 세 줄로 적어 줘.\n- 맨 끝 줄에 "키워드: 말1, 말2"처럼, 나중에 비슷한 사건에서 이 노트를 찾을 때 쓸 법률 용어를 다섯 개에서 여덟 개까지 적어 줘. 쟁점, 요건, 청구 이름처럼 서면에 그대로 나올 말로 골라 줘.`;
}
const blogPrompt = role => role === 'check' ? `블로그 글을 쓰기 전에 아래 "내가 정한 내용"을 점검해 줘. 글을 대신 쓰지 마.
1) 이 글을 읽을 사람이 누구이고 무엇을 가장 궁금해할지
2) 법이나 판례가 틀렸거나 바뀌었을 수 있어 확인할 곳
3) 의뢰인이나 사건을 알아볼 수 있는 내용이 있는지
4) 광고 규정에 걸릴 수 있는 말(승소율, 최고·유일, 결과를 보장하는 말)이 있는지
5) 제목 후보 다섯 개` : `아래 "내가 정한 내용"으로 내 블로그에 올릴 글을 처음부터 끝까지 써 줘.
기준
- 문체는 "서면 종류: 블로그 글"인 내 글을 따라 줘. 제목 짓는 법, 첫 문장, 말끝, 문단 길이, 맺는 법까지 닮게 써 줘. 서면 같은 딱딱한 말투는 쓰지 마. 내 블로그 글이 3편보다 적으면 그렇다고 먼저 알려 줘.
- 읽는 사람은 법을 모르는 의뢰인이다. 어려운 말은 쉬운 말로 풀고, 꼭 필요한 법률 말은 한 번 설명해 줘.
- 내 결론과 경험이 글의 중심이다. 어디서나 볼 수 있는 일반론으로 채우지 마.
- 실제 사건을 알아볼 수 있는 내용(이름, 학교, 회사, 지역, 날짜, 특이한 사정)은 쓰지 말고, 필요하면 여러 사건을 섞은 예로 바꿔 줘.
- 승소율, "최고", "유일", 결과를 보장하는 말은 쓰지 마. 변호사 광고 규정에 걸릴 수 있다.
- 법 조문과 판례는 자료에 있는 것만 쓰고, 나머지는 [확인 필요: 무엇]으로 표시해 줘.
답하는 순서: 1) 제목 후보 세 개 2) 글 전문 3) 올리기 전에 내가 확인할 것`;
function writePrompt(what, mode) {
  return `이번 사건의 "${what || '서면'}" 초안을 처음부터 끝까지 완성된 글로 써 줘. 뼈대만 주지 마.
기준
- 이번 사건은 "진행 사건" 자료에 적힌 사건이다. 방향은 "비교하고 정한 방향"이 있으면 그것을, 없으면 ${mode === 'asso' ? '"대표님 진행 방향"을, 그것도 없으면 "진행 계획"을' : '"진행 계획"(내가 진행하려는 방향)을'} 따라 줘. 방향이 불리해 보이면 바꾸지 말고 서면 밖에 따로 알려 줘.
- "의뢰인 요청사항"은 하나도 빠뜨리지 말고 살펴서, 도움이 되면 법적 주장으로 바꿔 넣고, 해가 되거나 근거가 없으면 빼고 이유를 알려 줘. 확인된 사실처럼 쓰지 마.
- 상대방 서면이 있으면 주장마다 빠짐없이 답해 줘.
- 증거가 있으면 주장마다 뒷받침하는 증거를 증거번호로 적어 줘. 증거에 없는 내용을 있다고 쓰지 말고, 상대방이 낸 증거 가운데 우리에게 불리한 것은 서면 밖에 따로 알려 줘.
- 참고 판결문, 법률자료집, 책은 이번 사건에 맞는 부분만 써 줘. 하급심은 대법원 판례와 구별하고, 번호와 쪽수는 자료에 적힌 것만 써 줘. 다른 사건의 사실이 섞이지 않게 해 줘.
- 문체와 짜임은 "내가 쓴 서면"과 "나의 스타일"을 따라 줘.${mode === 'asso' ? ' 서식은 "대표님이 쓴 서면"과 대표님 서식 노트를 따라 줘.' : ''}
- "초안을 고칠 때 되풀이되는 습관"과 "초안을 고친 기록"이 있으면, 지난 초안을 내가 그렇게 고쳤다는 뜻이다. 같은 수정을 또 하지 않게 처음부터 그렇게 써 줘. 거기 적힌 사실은 다른 사건의 것이니 옮기지 마.
- "지난 사건"이라고 표시된 자료가 있으면, 거기서 통한 주장은 이번 사건에도 맞는지 살펴 쓰고, 진 이유는 되풀이하지 않게 해 줘. 어느 사건에서 배운 것을 어디에 썼는지 서면 밖에 한 줄로 알려 줘. 지난 사건의 사실은 옮기지 마.
- 쟁점마다 결론, 법리(요건), 이 사건의 사실과 증거, 맺음 순서로 생각을 정리한 뒤 써 줘. 글의 짜임은 내 문체를 따르고, 요건 가운데 사실이나 증거가 빠진 것은 서면 밖에 알려 줘.
- 모르는 사실, 날짜, 금액, 증거번호는 지어내지 말고 [확인 필요: 무엇]으로 비워 줘.
답하는 순서
1) 서면 전문
2) 의뢰인 요청사항 점검표: 요청 / 넣은 곳 또는 뺀 이유
3) 쓴 판례·책 목록과 출처 파일, 원문을 다시 확인할 것
4) 내가 채우거나 정해야 할 것`;
}
// 내가 먼저 적는 주요 내용: [열쇠, 물음, 보기]. 적은 것만 프롬프트에 들어간다
export const POINTS = [
  ['issue', '쟁점', '무엇을 다투나요', '예: 차임 2기 연체로 계약이 해지되었는지'],
  ['end', '내 결론', '나는 어떻게 보나요', '예: 통지 전에 다 냈으니 해지는 무효다'],
  ['why', '이유와 증거', '왜 그렇게 보나요', '예: 3월 5일에 모두 냈다. 갑 제3호증 이체내역'],
  ['must', '꼭 넣을 말', '강조할 점, 빠지면 안 되는 말', '예: 상대방이 영수증을 써 준 사실'],
  ['weak', '걱정되는 점', '약점, 상대방이 할 말', '예: 4월분이 사흘 늦었다'],
  ['not', '빼거나 조심할 것', '쓰면 안 되는 말', '예: 조정 때 오간 이야기'],
];
export const points = o => POINTS.filter(([k]) => o[k]?.trim()).map(([k, t]) => `## ${t}\n${o[k].trim()}`).join('\n');
const checkPrompt = what => `이번 사건의 "${what || '서면'}"을 쓰기 전에 아래 "내가 정한 내용"을 점검해 줘. 서면을 대신 쓰지 말고, 결론을 대신 정하지도 마. 판단은 내가 한다.
1) 내 판단을 두세 줄로 되짚기. 잘못 알아들은 곳이 없는지 보려는 것이다
2) 빈틈: 사실, 증거, 법리에서 근거가 약한 곳을 중요한 순서로 다섯 개까지. 왜 약한지, 무엇이 있으면 메워지는지
3) 상대방이라면 할 가장 강한 반박 세 개까지
4) 내가 답해야 할 질문 다섯 개까지. 답을 대신 적지 마
5) 내 노하우, 나의 스타일, 지난 사건과 어긋나거나 거기 있는데 빠뜨린 점. 어느 파일인지 적어 줘
항목마다 번호를 붙여 줘. 좋은 말로 감싸지 말고 바로 말해 줘.`;
// 자료가 길면 앞의 부탁이 흐려지므로 끝에서 한 번 더 말한다
function again(task, t, pts, role, words) {
  const w = task === 'write', first = pts.match(/## 내 결론\n([^\n]+)/)?.[1];
  return `# 다시 확인\n자료는 여기까지다. 이제 맨 위의 ${t[3] ? `"할 일"(${w && role === 'check' ? '내 판단 점검' : t[1]})` : '"질문"'}을 해 줘.${w && pts ? ` "내가 정한 내용"이 기준이다.${first ? ` 내 결론: ${first}` : ''}` : ''}${t[3] && words.trim() ? ' "내가 덧붙이는 말"도 지켜 줘.' : ''}`;
}
export function build(lib, task, paths, words, mode, hide = t => t, what = '', group = '', pts = '', role = '') {
  const t = [...TASKS.find(x => x[0] === task)];
  if (task === 'write') t[3] = what === BLOG ? blogPrompt(role) : role === 'check' ? checkPrompt(what) : writePrompt(what, mode) + (pts ? '\n\n"내가 정한 내용"이 이 서면의 뼈대다. 진행 계획과 다르면 이것을 따라 줘. 쟁점, 결론, 이유를 네 생각으로 바꾸지 말고, 꼭 넣을 말은 빠짐없이 넣고, 빼거나 조심할 것은 쓰지 마. 걱정되는 점은 서면에서 먼저 드러내지 말고 대비만 해 둔 뒤, 어떻게 대비했는지 서면 밖에 알려 줘. 다르게 보는 점이 있으면 서면 밖에 따로 적어 줘.' : '');
  if (task === 'book') t[3] = learnPrompt(lib, paths);
  if (task === 'reuse' && mode === 'asso') t[3] += '\n4) 서식은 "대표님이 쓴 서면"과 대표님 서식 노트를 따르고, 방향은 "대표님 진행 방향"을 따라 줘. 내 생각과 다른 점은 서면 밖에 따로 적어 줘.';
  const wt = task === 'write' || task === 'think', own = new Set(wt && groups(lib).get(group)?.paths || []), old = p => wt && p[0] === '6' && (own.size || task === 'think') && !own.has(p);
  const docs = [...paths].filter(p => lib[p]).sort().map(p => {
    const h = HIDE.test(p) ? hide : x => x; const m = C.parseMeta(lib[p]), info = ['종류', '유형', '활용할 사건', '키워드', '쓰는 때', '학습 방향', '분류', '내 쪽', '결과', '다시 맡고 싶은 정도', '확신', '단계', '상태'].filter(k => m[k]).map(k => `${k}: ${m[k]}`).join(', '); return `<자료 파일="${h(C.diskPath(p))}">\n${info ? `(${info})\n` : ''}${old(p) ? '(지난 사건이다. 이번 사건이 아니다)\n' : ''}${h(old(p) ? secs(lib[p], ['핵심 쟁점', ...PAST]) : body(lib[p]).trim())}\n</자료>`; });
  return [COMMON, [t[3] && `# 할 일\n${t[3]}`, task === 'write' && pts && `# 내가 정한 내용\n${pts}`, words.trim() && `# ${t[3] ? '내가 덧붙이는 말' : '질문'}\n${words.trim()}`].filter(Boolean).join('\n\n'), docs.length ? `# 자료\n${docs.join('\n\n')}` : '', docs.length ? again(task, t, pts, role, words) : ''].filter(Boolean).join('\n\n');
}
// 화면에 보여 주는 묶음
export const GROUPS = [['서면 쓰기', ['write', 'rebut', 'reuse', 'polish', 'free']], ['방향 정하기', ['think', 'compare', 'compare2', 'plan']], ['배우게 하기', ['why', 'grow', 'habit', 'voice', 'blogvoice', 'form', 'learn', 'book']]];
