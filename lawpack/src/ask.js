// "Claude에 묻기": 확인을 마치고 저장한(비식별화된) 자료만 골라 질문글 하나로 묶는다
import * as C from './core.js';
const COMMON = `너는 이 자료의 주인인 변호사를 돕는다. 일반론이 아니라 이 변호사라면 어떻게 판단할지를 자료에 근거해서 답해 줘.
- 자료에 없는 내용은 "자료에 없음"이라고 하고 짐작으로 채우지 마. 내 방식이라고 말할 때는 어느 노하우인지 밝혀 줘.
- 판례와 조문은 지금 유효한지 원문으로 확인하고, 확인하지 못한 것은 [확인 필요]라고 표시해 줘. 판례번호를 지어내지 마.
- 상대방 서면과 당사자 주장은 법원의 판단과 구별해 줘.
- 원고1, 피고1, [전화 가림] 같은 표시는 비식별화한 것이다. 그대로 두고 실제 이름을 추측하지 마. 번호는 자료마다 따로 매긴 것이다.`;
export const TASKS = [
  ['reuse', '기존 서면 고쳐 쓰기', '예전에 쓴 비슷한 서면에서 시작합니다', '아래 "내가 쓴 서면"을 틀로 삼아 이번 사건의 서면 초안을 써 줘.\n1) 먼저 틀에서 그대로 쓸 부분, 바꿀 부분, 뺄 부분을 짧게 표로 보여 줘.\n2) 관련 최신 판례를 찾아 원문을 확인하고 알맞은 자리에 넣어 줘.\n3) 내 글투를 따르고, 예전 사건의 사실이 섞이지 않게 해 줘.', ['7', '6']],
  ['rebut', '상대방 서면 반박', '주장마다 반박과 약점을 정리합니다', '상대방 서면의 주장을 하나씩 나눠 "상대방 주장 / 근거 / 인정할지 다툴지 / 우리 반박 / 필요한 증거"로 정리하고, 1~2쪽 반박 뼈대를 만들어 줘.\n우리에게 가장 아픈 주장 세 가지와 대비책도 적어 줘.', ['8', '7', '6']],
  ['plan', '진행 계획 점검', '빠진 쟁점과 다음 할 일을 봅니다', '진행 계획을 점검해 줘. 빠진 쟁점, 상대방이 찌를 가장 아픈 곳, 모자란 증거, 확인할 기간, 다음에 할 일을 순서대로 적어 줘.\n내 계획과 다른 제안은 따로 표시해 줘.', ['6', '8', '7']],
  ['learn', '노하우 뽑기', '서면과 판결을 비교해 배웁니다', '내 주장, 상대방의 반박, 법원의 판단, 이유를 표로 정리하고 무엇이 통했고 무엇이 통하지 않았는지 알려 줘.\n거기서 보이는 내 전략을 노하우 카드 초안으로 써 줘. 카드는 "어떤 상황에서 / 나는 이렇게 한다 / 그렇게 하는 이유 / 이럴 때는 하지 않는다 / 겪은 사건이나 근거" 순서로 쓰고, 추측은 추측이라고 표시해 줘.', ['7', '8', '3']],
  ['voice', '내 글투 배우기', '서면에서 내 글쓰기 버릇을 찾습니다', '내가 쓴 서면에서 첫머리, 주장을 펴는 순서, 반박하는 방법, 자주 쓰는 표현, 쓰지 않는 표현을 실제 문장과 함께 정리해 줘. "나의 스타일"에 적은 것과 다른 점도 알려 줘.', ['7']],
  ['book', '책 학습하기', '정한 방향대로 학습 노트를 만듭니다', '', []],
  ['free', '직접 묻기', '자료만 골라 마음대로 묻습니다', '', ['6']],
];
const body = t => t.replace(/^---[\s\S]*?\n---\s*/, '');
export function groups(lib) {
  const own = Object.keys(lib).filter(p => /^[3678]_/.test(p)).map(p => ({ p, m: C.parseMeta(lib[p]) })), byNo = new Map(), g = new Map();
  own.forEach(({ m }) => { if (m['사건 묶음'] && m['사건번호']) byNo.set(m['사건번호'], m['사건 묶음']); });
  own.forEach(({ p, m }) => { const k = m['사건 묶음'] || byNo.get(m['사건번호']) || (p[0] === '6' ? m['사건'] : m['사건번호']); if (!k) return; const o = g.get(k) || { kind: '', paths: [] }; o.kind ||= m['분류'] || ''; o.paths.push(p); g.set(k, o); });
  return g;
}
// 할 일과 사건에 맞춰 먼저 골라 둘 자료. 책과 시험 자료는 스스로 고르지 않는다
export function suggest(lib, task, group) {
  if (task === 'book') { // 아직 노트를 만들지 않은 첫 부분부터
    const done = new Set(Object.keys(lib).filter(p => p[0] === '9').flatMap(p => (C.parseMeta(lib[p])['출처 파일'] || '').split('; ')));
    const next = Object.keys(lib).filter(p => p[0] === '1').sort().find(p => !done.has(p)); return new Set(next ? [next] : []);
  }
  const want = TASKS.find(t => t[0] === task)[4], g = group && groups(lib).get(group), out = new Set();
  for (const p in lib) if (p === C.STYLE_FILE || (p.startsWith(C.KNOW + '/') && task !== 'voice')) out.add(p);
  if (g) g.paths.filter(p => want.includes(p[0])).forEach(p => out.add(p));
  const mine = Object.keys(lib).filter(p => p[0] === '7' && !(g && g.paths.includes(p)) && (!g || C.parseMeta(lib[p])['분류'] === g.kind));
  if (task === 'reuse') mine.slice(-2).forEach(p => out.add(p));
  if (task === 'voice') mine.slice(-4).forEach(p => out.add(p));
  return out;
}
function learnPrompt(lib, paths) {
  const books = new Map(); for (const p of paths) if (p[0] === '1' && lib[p]) { const m = C.parseMeta(lib[p]); books.set(m['서명'], m); }
  const dir = [...books].map(([n, m]) => {
    const ks = (m['학습 방향'] || '').split(', '), ls = Object.values(C.LEARN).filter(l => ks.includes(l[0]));
    return `"${n}"에서 배울 것\n${ls.map(l => `- ${l[0]}: ${l[1]}`).join('\n')}${m['특히 배울 점'] ? `\n- 특히: ${m['특히 배울 점']}` : ''}`;
  }).join('\n\n');
  return `아래 책 부분을 읽고 정해 둔 방향대로 학습 노트를 만들어 줘.\n\n${dir}\n\n지킬 것\n- 책을 줄여 옮기지 말고, 위 방향에 필요한 것만 네 말로 정리해 줘. 방향과 상관없는 내용은 빼 줘.\n- 항목마다 근거 쪽수를 [p.123]처럼 적어 줘. 쪽수 표시가 없으면 쪽수를 지어내지 마.\n- 저자의 견해, 판례, 법령을 구별해 줘. 책이 나온 뒤 바뀌었을 수 있는 것은 [확인 필요]로 표시해 줘.\n- 마지막에 "이럴 때 이 노트를 본다"를 세 줄로 적어 줘.`;
}
export function build(lib, task, paths, words) {
  const t = [...TASKS.find(x => x[0] === task)];
  if (task === 'book') t[3] = learnPrompt(lib, paths);
  const docs = [...paths].filter(p => lib[p]).sort().map(p => { const m = C.parseMeta(lib[p]), info = ['종류', '쓰는 때', '학습 방향', '분류', '내 쪽', '결과', '확신', '단계', '상태'].filter(k => m[k]).map(k => `${k}: ${m[k]}`).join(', '); return `<자료 파일="${p}">\n${info ? `(${info})\n` : ''}${body(lib[p]).trim()}\n</자료>`; });
  return [COMMON, [t[3] && `# 할 일\n${t[3]}`, words.trim() && `# ${t[3] ? '내가 덧붙이는 말' : '질문'}\n${words.trim()}`].filter(Boolean).join('\n\n'), docs.length ? `# 자료\n${docs.join('\n\n')}` : ''].filter(Boolean).join('\n\n');
}
