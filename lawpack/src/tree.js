// 저장 폴더의 짜임. 사람이 보는 폴더는 0~4, 프로그램이 읽고 쓰는 것은 모두 "_프로그램" 안에 둔다
export const LAW = '0_법률자료집', CASE = '1_사건', JUDG = '2_판결문 모음', STYLE = '3_나의 스타일', ME = '4_내일의 나', SYS = '_프로그램';
export const WIN = `${JUDG}/내 판결문/승소`, LOSE = `${JUDG}/내 판결문/패소`, MINE = `${JUDG}/내 판결문`, GOT = `${JUDG}/수집 판결문`, POST = [`${JUDG}/내 판결문/홍보/업로드 전`, `${JUDG}/내 판결문/홍보/업로드`];
export const RAW = '원본_실명포함', DOC = '비식별문서', WAIT = `${DOC}/확인전`, DONE = `${DOC}/확인후`;
export const BOX = ['상담자료', '증거/당사자 제출', '증거/소송절차', '서면/서면초안', '서면/제출본', '상대방서면', '판결문'];
export const MY = { strong: `${ME}/1_내 강점`, know: `${ME}/2_내 노하우`, past: `${ME}/3_끝난 사건 기록`, learn: `${ME}/4_배운 것` };
export const TALK = '상담';
// 탐색기에서 이 차례로 보이게 번호를 붙인다: 0_상담, 1_학폭, 2_민사 …
export const KINDS = [TALK, '학폭', '민사', '형사', '행정', '가사', '그 밖'];
// 번호 없이 만들었던 "1_사건/민사/…"의 새 자리. 이미 번호가 있거나 사건 폴더가 아니면 그대로 돌려준다
export const renum = p => p.replace(/^1_사건\/([^/]+)(?=\/|$)/, (m, k) => KINDS.includes(k) ? `1_사건/${KINDS.indexOf(k)}_${k}` : m);
export const TOP = [LAW, ...KINDS.slice(0, 6).map((k, i) => `${CASE}/${i}_${k}`), ...POST, WIN, LOSE, GOT, STYLE, ...Object.values(MY)];
export const isOurs = n => TOP.some(t => t.split('/')[0] === n) || [SYS, '법률자료', '비식별문서'].includes(n);
export const INSIDE = [LAW, CASE, JUDG, STYLE, ME, SYS, RAW, DOC, '법률자료', '서면초안_실명포함', 'AI에게_보낼_파일', 'Claude에게_보낼_파일', '이름대조표_백업', '초안보관'];
// 번호를 매긴 사건은 분류 폴더 안에서 번호로 시작한다: 민사/민사 2027-01 → 1_사건/2_민사/2027-01
const short = dir => { const p = dir.split('/'), n = p.pop(), m = n.match(/^(.+) ((?:19|20)\d{2}-\d{2,})$/); return m && m[1] === p.join('') ? [...p, m[2]].join('/') : dir; };
export const home = dir => renum(`${CASE}/${short(dir).replace(/^학폭위(?=\/|$)/, '학폭')}`);
// 잠시 "민사/민사 2027-01"로 만들었던 폴더의 새 자리. 바꿀 것이 없으면 그대로 돌려준다
export const renamed = (k, n) => home(`${k}/${n}`);
export const spoken = p => { const m = p.match(new RegExp(`^${CASE}/(.+?)/([^/]+)(/${RAW}.*)$`)); return (m ? (/^(?:19|20)\d{2}-\d{2,}$/.test(m[2]) ? m[1].replace(/^\d_/, '').replace('/', '') + ' ' : '') + m[2] + m[3].replace(`/${RAW}`, '') : p.replace(/^\d_/, '')).split('/').join(' › '); };
export const caseFolders = dir => [...(dir.startsWith(TALK + '/') ? BOX.slice(0, 1) : BOX).map(b => `${home(dir)}/${RAW}/${b}`), `${home(dir)}/${WAIT}`, `${home(dir)}/${DONE}`];
// 프로그램 안의 이름(민사/민사 2027-01/증거/갑1_비식별.docx)을 실제 자리로 바꾼다
export function docPath(n, stage = DONE, old = false) {
  const p = n.split('/'), file = p.pop(), sub = p.pop(); if (p[0] === '참고 자료') return `${/판결문/.test(sub) ? GOT : /블로그/.test(sub) ? `${STYLE}/블로그 글` : /고친 기록/.test(sub) ? `${STYLE}/고친 기록` : /배운 것|공부/.test(sub) ? MY.learn : LAW}/${file}`;
  return `${home(p.join('/'))}/${stage}/${old ? sub.replace(/\s/g, '') + '_' : ''}${file}`;
}
export const tag = dir => { const p = dir.split('/'), n = p.pop(); return n === '사건 미정' ? `${p.join('')} ${n}` : n; };
const caseName = n => tag(n.split('/').slice(0, -2).join('/')), flat = s => (s || '').replace(/[\\/:*?"<>|]/g, ' ').trim();
// 사본 이름에서 어느 사건 것인지 알아보고, 사건 이름이 바뀌면 그 자리만 바꾼다 (예전에는 사건 이름이 맨 앞에 있었다)
export const belongs = (f, x) => f.startsWith(x + '_') || f.includes(`_${x}_비식별.`);
export const recase = (f, x, y) => f.startsWith(x + '_') ? y + f.slice(x.length) : f.replace(`_${x}_비식별.`, `_${y}_비식별.`);
export const winBox = o => /^(?:이김|일부 이김)$/.test(o) ? WIN : o === '짐' ? LOSE : MINE;
// 사건 폴더 말고도 한 벌 더 두는 자리: 내 판결문은 승소·패소로, 문체를 익힐 서면은 종류별로
export function copies(n, type, { outcome = '', kind = '' } = {}) {
  const f = n.split('/').pop().replace(/_비식별(\.[^.]+)$/, `_${caseName(n)}_비식별$1`), k = flat(kind) || '그 밖의 서면';
  return type === 'mine' ? [`${winBox(outcome)}/${f}`] : type === 'brief' ? [`${STYLE}/${k}/${f}`] : type === 'boss' ? [`${STYLE}/대표님 서면/${k}/${f}`] : [];
}
// 사실조회 회신처럼 법원을 거쳐 나온 증거와 당사자가 낸 증거를 나눈다
export const fromCourt = t => /사실\s?조회|회신(?:서|문)|문서\s?제출\s?명령|(?:문서|기록|인증등본)\s?송부|송부\s?촉탁|촉탁\s?(?:결과|회신)|감정\s?(?:결과|회보|촉탁)|신체\s?감정|필적\s?감정|증인\s?신문\s?조서|변론\s?조서|검증\s?조서|금융\s?거래\s?정보/.test(t);
export const rawBox = (type, src) => ({ evid: src === '소송절차' ? BOX[2] : BOX[1], brief: BOX[4], boss: BOX[4], opp: BOX[5], mine: BOX[6] })[type];
// 사람이 적은 말("증거", "사실조회", "초안")을 정해진 칸으로
export function boxOf(t) {
  t = t.replace(/\s/g, ''); return !t ? '' : /상담/.test(t) ? BOX[0] : /소송절차|사실조회|회신|감정|촉탁|조서/.test(t) ? BOX[2] : /증거|갑\d|을\d/.test(t) ? BOX[1] : /초안/.test(t) ? BOX[3] : /상대방/.test(t) ? BOX[5] : /제출본|서면|답변서|소장|이유서|요지서|의견서/.test(t) ? BOX[4] : /판결|결정/.test(t) ? BOX[6] : null;
}
export function topOf(t) {
  const s = t.replace(/\s/g, ''); if (/^(?:홍보|판결문홍보|홍보업로드전|업로드전)$/.test(s)) return POST[0]; if (/^(?:업로드|홍보업로드|업로드완료)$/.test(s)) return POST[1];
  return { 법률자료집: LAW, 자료집: LAW, 법률자료: LAW, 승소: WIN, 승소판결문: WIN, 패소: LOSE, 패소판결문: LOSE, 수집판결문: GOT, 판결문모음: JUDG, 나의스타일: STYLE, 내스타일: STYLE, 내강점: MY.strong, 내노하우: MY.know, 노하우: MY.know, 끝난사건기록: MY.past, 배운것: MY.learn, 내일의나: ME }[s] || null;
}
// 내일의 나와 나의 스타일에는 적어 둔 글을 읽기 좋은 워드로 한 벌 둔다
export function mirror(p, meta, strongArea) {
  const f = p.split('/').pop().replace(/\.md$/, '') + '.docx';
  if (p === '00_나의_스타일.md') return `${STYLE}/나의 스타일.docx`; if (p.startsWith('0_나의노하우/')) return `${meta['분야'] === strongArea ? MY.strong : MY.know}/${f}`;
  if (p.startsWith('6_진행사건/')) return ['이김', '일부 이김', '짐', '조정·화해'].includes(meta['결과']) ? `${MY.past}/${f}` : ''; return p.startsWith('9_학습노트/') ? `${MY.learn}/${p.split('/').slice(1, -1).join('/') ? p.split('/').slice(1, -1).join('/') + '/' : ''}${f}` : '';
}
// 예전 짜임의 파일이 새 짜임에서 갈 자리
export function fromOld(top, p, kinds) {
  if (['법률자료', '초안보관', '이름대조표_백업'].includes(top)) return `${SYS}/${top}/${p}`;
  const k = kinds.find(k => p.startsWith(k + '/')), r = k && p.slice(k.length + 1).split('/');
  if (top === '비식별문서') return p.startsWith('확인전/') ? '' : p.startsWith('참고 자료/') ? docPath(p) : r?.length > 2 ? docPath(p, DONE, true) : '';
  if (top === '서면초안_실명포함') return r?.length > 1 ? `${home(`${k}/${r[0]}`)}/${RAW}/${BOX[3]}/${r.slice(1).join('/')}` : `${SYS}/옛 서면초안_실명포함/${p}`;
  if (top === '원본_실명포함') { if (!(r?.length > 1)) return p; const b = r.length > 2 ? boxOf(r[1]) : ''; return `${home(`${k}/${r[0]}`)}/${RAW}/${b ? [b, ...r.slice(2)].join('/') : r.slice(1).join('/')}`; }
  return '';
}
