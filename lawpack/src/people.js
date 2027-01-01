// 사건 이름표: 한 사건의 모든 서면과 증거에서 같은 사람은 언제나 같은 이름으로 가린다
// { keys: 사건번호 별칭이나 사건 묶음, n: { 이름: 이름표 }, moved: { 옛 이름표: 새 이름표 }, side: 내 쪽 }
import { isId } from './core.js';
const STRONG = /^(?:원고|피고|피고인|채권자|채무자|신청인|피신청인|청구인|피청구인|고소인|피고소인|피의자|보조참가인|사건본인|피해학생|가해학생|관련학생|피상속인)(?:회사)?\d+(?:-\d+)?$/;
const MID = /^(?:의뢰인|상대방|가족|증인|회사|변호사|판사|검사|소송수행자|보호자|교사|담임교사|담임|학생)\d+(?:-\d+)?$/;
// 서면에 적힌 당사자 지위가 가장 앞서고, 직접 적은 항목, 저절로 찾은 이름 순이다
export const rank = l => STRONG.test(l) ? 3 : MID.test(l) ? 2 : 1;
const baseOf = l => l.replace(/\d+(?:-\d+)?$/, ''), lastNo = l => +l.match(/\d+$/)[0];
// 앞 숫자는 사건, 뒤 숫자는 그 사건 안의 차례: 사건번호2의 첫 원고는 원고2-1
export const mk = (t, base, n) => `${base}${t.seq ? t.seq + '-' : ''}${n}`;
export const fresh = () => ({ keys: [], n: {}, moved: {}, side: '' });
const labels = t => [...Object.values(t.n), ...Object.keys(t.moved), ...Object.values(t.moved)];
// 한 번 쓴 번호는 다른 사람에게 다시 쓰지 않는다
export const nextNo = (t, base) => Math.max(0, ...labels(t).filter(l => baseOf(l) === base).map(lastNo)) + 1;
function raise(t, have, base) {
  const now = mk(t, base, nextNo(t, base));
  for (const n in t.n) if (t.n[n] === have) t.n[n] = now;
  for (const k in t.moved) if (t.moved[k] === have) t.moved[k] = now;
  t.moved[have] = now; return now;
}
// 한 파일에서 찾은 [이름, 이름표]를 사건 이름표에 맞춘다. 같은 이름표를 나눠 쓰던 말(홍길동·길동)은 계속 같이 쓴다
export function learn(t, found) {
  const own = Object.prototype.hasOwnProperty, groups = new Map();
  for (const [n, l] of found) if (!isId(n) && /\d$/.test(l)) groups.set(l, [...(groups.get(l) || []), n]);
  for (const [l, ns] of groups) {
    const had = ns.filter(n => own.call(t.n, n)).map(n => t.n[n]); let label = had.sort((a, b) => rank(b) - rank(a))[0];
    if (!label) label = mk(t, baseOf(l), nextNo(t, baseOf(l))); else if (rank(l) > rank(label)) label = raise(t, label, baseOf(l));
    for (const n of ns) if (!own.call(t.n, n)) t.n[n] = label;
  }
  return t;
}
// 사건 번호가 정해지면 그때까지 쓴 이름표에도 번호를 넣는다
export function setSeq(t, seq) {
  const was = new Set([...Object.values(t.n), ...Object.values(t.moved)]), map = {}; t.seq = seq; for (const l of was) map[l] = mk(t, baseOf(l), lastNo(l));
  for (const n in t.n) t.n[n] = map[t.n[n]]; for (const k in t.moved) t.moved[k] = map[t.moved[k]]; for (const l of was) if (map[l] !== l) t.moved[l] = map[l];
}
// 따로 세던 두 사건을 하나로 묶는다 (1심과 항소심). b의 이름표는 a의 것으로 바뀐다
export function merge(a, b) {
  const before = { ...b.n }, was = new Set([...Object.values(b.n), ...Object.values(b.moved)]); a.keys.push(...b.keys.filter(k => !a.keys.includes(k)));
  learn(a, Object.entries(b.n)); const to = {}; for (const n in before) to[before[n]] = a.n[n];
  for (const l of was) a.moved[l] = to[l] || l; for (const k in b.moved) a.moved[k] = to[b.moved[k]] || b.moved[k]; for (const k in a.moved) if (a.moved[k] === k) delete a.moved[k];
  a.side ||= b.side; a.redone = [...new Set([...(a.redone || []), ...(b.redone || [])])]; return a;
}
export const seeds = t => new Map(Object.entries(t.n));
// 옛 이름표를 새 이름표로 한꺼번에 바꾼다
export function relabel(map) {
  const ks = Object.keys(map).filter(k => map[k] !== k).sort((a, b) => b.length - a.length); if (!ks.length) return s => s;
  const re = new RegExp(`(?<![가-힣])(${ks.join('|')})(?!-?\\d)`, 'g'); return s => s.replace(re, (m, k) => map[k]);
}
const SIDE = { 원고: '원고', 피고: '피고', 신청인: '신청인', 피신청인: '피신청인', 청구인: '청구인', 피청구인: '피청구인·처분청', 피고인: '피고인·피의자 변호인', 피의자: '피고인·피의자 변호인', 고소인: '고소인·피해자 대리인', 피해학생: '피해학생 쪽', 가해학생: '가해·관련학생 쪽', 관련학생: '가해·관련학생 쪽' };
export const sideFor = l => SIDE[baseOf(l || '').replace(/회사$/, '')] || '';
// 당사자 이름 둘 이상이 겹치는 사건이 하나뿐이면 그 사건으로 본다
export function match(tabs, names) {
  const ns = names.filter(n => n.length > 2 && !isId(n)), hit = tabs.map(t => [t, ns.filter(n => Object.prototype.hasOwnProperty.call(t.n, n) && rank(t.n[n]) > 1).length]).filter(x => x[1] > 1).sort((a, b) => b[1] - a[1]);
  return hit.length && (hit.length === 1 || hit[0][1] > hit[1][1]) ? hit[0][0] : null;
}
// 이름표 끝 숫자의 소리에 맞춰 조사를 고친다 (관련인2이 → 관련인2가)
const PAIR = { 은: '은는', 는: '은는', 이: '이가', 가: '이가', 을: '을를', 를: '을를', 과: '과와', 와: '과와' };
export const josa = s => s.replace(/((?:원고|피고|피고인|채권자|채무자|신청인|청구인|고소인|피의자|참가인|본인|학생|의뢰인|상대방|가족|증인|회사|관련인|대화자|대표자|상속인|변호사|보호자|교사|담임|가림)[\d-]*(\d))(으로|[은는이가을를과와로])(?![가-힣])/g, (m, l, d, j) => {
  const end = '013678'.includes(d); if (/로$/.test(j)) return l + ('036'.includes(d) ? '으로' : '로'); return l + PAIR[j][end ? 0 : 1];
});
// 이름표를 실제 이름으로 되돌린다 (내 PC에서 만드는 워드 초안에만 쓴다). 이름이 여럿이면 성까지 적힌 긴 이름을 쓴다
export function realNames(tabs) {
  const out = new Map();
  for (const t of tabs) if (t.seq) for (const l of new Set(Object.values(t.n))) { const ns = Object.keys(t.n).filter(n => t.n[n] === l), ko = ns.filter(n => /^[가-힣]+$/.test(n)); out.set(l, (ko.length ? ko : ns).sort((a, b) => b.length - a.length)[0]); }
  return out;
}
const JO = '으로|[은는이가을를과와로](?![가-힣])';
export function unmask(text, map) {
  const ks = [...map.keys()].sort((a, b) => b.length - a.length); if (!ks.length) return text;
  return text.replace(new RegExp(`(${ks.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?!-?\\d)(${JO})?`, 'g'), (m, l, j, i) => {
    const name = map.get(l), role = STRONG.test(l) ? baseOf(l).replace(/회사$/, '') : '', had = new RegExp(`${role}(?:\\([^)]*\\))?\\s*\\(?\\s*$`).test(text.slice(Math.max(0, i - 30), i));
    let out = (role && !had ? role + ' ' : '') + name; if (!j) return out;
    const c = name.charCodeAt(name.length - 1) - 0xac00; if (c < 0 || c > 11171) return out + j;
    const f = c % 28; return out + (/로$/.test(j) ? (f && f !== 8 ? '으로' : '로') : PAIR[j][f ? 0 : 1]);
  });
}
