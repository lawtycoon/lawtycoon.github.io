// Claude 초안과 내가 고친 최종본을 문장끼리 맞춰 고친 곳을 찾는다
// 서면 뒤에 붙은 점검표와 마크다운 표시는 서면이 아니므로 뺀다
export function cleanDraft(t) {
  const ls = t.replace(/\r/g, '').split('\n'), bare = l => l.replace(/[#*>\s]/g, '').replace(/^\d+[).]/, '');
  const a = ls.findIndex(l => bare(l) === '서면전문'); let b = ls.findIndex((l, i) => i > a && l.length < 60 && /^의뢰인요청사항점검표/.test(bare(l))); if (b < 0) b = ls.length;
  return ls.slice(a + 1, b).filter(l => !/^\s*-{3,}\s*$/.test(l)).map(l => l.replace(/^\s*#{1,6}\s+/, '').replace(/\*\*([^*]+)\*\*/g, '$1')).join('\n').trim();
}
export const split = t => t.split(/\n+/).flatMap(l => l.trim().split(/(?<=[다요음함임까]\.|[?!])\s+/)).map(s => s.replace(/\s+/g, ' ').trim()).filter(Boolean);
// 가린 번호는 자료마다 달라 번호 차이는 고친 것으로 보지 않는다
const key = s => s.replace(/(원고|피고인|피고|관련인|변호사|신청인|피신청인|청구인|피청구인|고소인|피의자|사건번호|법원|검찰청|경찰서|가림[A-Z]?)\d+(?:-\d+)?/g, '$1').replace(/[\s.,·"'“”‘’]/g, '');
const grams = s => { const k = key(s), g = new Map(); for (let i = 0; i < k.length - 1; i++) { const x = k.slice(i, i + 2); g.set(x, (g.get(x) || 0) + 1); } return g; };
function alike(a, b) { let n = 0, x = 0, y = 0; a.forEach((v, k) => { x += v; n += Math.min(v, b.get(k) || 0); }); b.forEach(v => { y += v; }); return x + y ? 2 * n / (x + y) : 0; }
function lcs(a, b) { // 같은 것끼리 짝지은 [i, j]
  const w = b.length + 1, d = new Uint16Array((a.length + 1) * w), out = [];
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) d[i * w + j] = a[i] === b[j] ? d[(i + 1) * w + j + 1] + 1 : Math.max(d[(i + 1) * w + j], d[i * w + j + 1]);
  for (let i = 0, j = 0; i < a.length && j < b.length;) if (a[i] === b[j]) out.push([i++, j++]); else if (d[(i + 1) * w + j] >= d[i * w + j + 1]) i++; else j++;
  return out;
}
// 낱말 단위로 [종류, 글]: 0 그대로, -1 뺀 말, 1 넣은 말
export function wordDiff(a, b) {
  const x = a.split(' '), y = b.split(' '), out = [], put = (k, t) => { if (!t.length) return; const l = out[out.length - 1]; if (l && l[0] === k) l[1] += ' ' + t.join(' '); else out.push([k, t.join(' ')]); }; let i = 0, j = 0;
  for (const [p, q] of [...lcs(x.map(key), y.map(key)), [x.length, y.length]]) { put(-1, x.slice(i, p)); put(1, y.slice(j, q)); if (p < x.length) put(0, [y[q]]); i = p + 1; j = q + 1; }
  return out;
}
export function compare(draft, final) {
  const a = split(draft), b = split(final), ka = a.map(key), kb = b.map(key), ga = a.map(grams), gb = b.map(grams), rows = [], same = lcs(ka, kb); let i = 0, j = 0;
  for (const [p, q] of [...same, [a.length, b.length]]) {
    const A = []; for (let y = j; y < q; y++) A.push(y); let lo = 0; const gap = [];
    for (let x = i; x < p; x++) { let best = -1, s = .35; for (let y = lo; y < A.length; y++) { const v = alike(ga[x], gb[A[y]]); if (v > s) { s = v; best = y; } } if (best < 0) gap.push([a[x], '']); else { A.slice(lo, best).forEach(y => gap.push(['', b[y]])); gap.push([a[x], b[A[best]]]); lo = best + 1; } }
    A.slice(lo).forEach(y => gap.push(['', b[y]])); rows.push(...gap); i = p + 1; j = q + 1;
  }
  // 자리만 옮긴 문장은 고친 것으로 세지 않는다
  let moved = 0; for (const r of rows) if (r[0] && !r[1]) { const k = key(r[0]), o = rows.find(x => !x[0] && x[1] && key(x[1]) === k); if (o && k) { r[0] = ''; o[1] = ''; moved++; } }
  const list = rows.filter(r => (r[0] || r[1]) && key(r[0]) !== key(r[1])), swaps = new Map();
  for (const [x, y] of list) if (x && y) { const w = wordDiff(x, y); w.forEach((s, n) => { const t = w[n + 1]; if (s[0] === -1 && t?.[0] === 1 && s[1].split(' ').length < 4 && t[1].split(' ').length < 4) { const k = `${s[1]} → ${t[1]}`; swaps.set(k, (swaps.get(k) || 0) + 1); } }); }
  const avg = l => l.length ? Math.round(l.reduce((n, s) => n + s.length, 0) / l.length) : 0;
  return { list, same: same.length, moved, changed: list.filter(r => r[0] && r[1]).length, cut: list.filter(r => !r[1]).length, added: list.filter(r => !r[0]).length, before: { n: a.length, avg: avg(a), all: draft.replace(/\s/g, '').length }, after: { n: b.length, avg: avg(b), all: final.replace(/\s/g, '').length }, swaps: [...swaps].filter(x => x[1] > 1).sort((p, q) => q[1] - p[1]).slice(0, 10) };
}
export const summary = d => `그대로 둔 문장 ${d.same}개, 고친 문장 ${d.changed}개, 뺀 문장 ${d.cut}개, 더한 문장 ${d.added}개${d.moved ? `, 자리를 옮긴 문장 ${d.moved}개` : ''}. 문장 길이는 평균 ${d.before.avg}자에서 ${d.after.avg}자로, 전체 분량은 ${d.before.all.toLocaleString()}자에서 ${d.after.all.toLocaleString()}자로 바뀌었습니다.`;
export function record(d, why) {
  const pick = (t, l, f) => l.length ? `## ${t}\n\n${l.slice(0, 60).map(f).join('\n\n')}${l.length > 60 ? `\n\n(그 밖에 ${l.length - 60}곳은 줄임)` : ''}` : '';
  return [why && `## 내가 밝힌 고친 이유\n\n${why}`, `## 한눈에\n\n${summary(d)}`, d.swaps.length && `## 되풀이해 바꾼 말\n\n${d.swaps.map(([k, n]) => `- ${k} (${n}번)`).join('\n')}`,
    pick('고친 문장', d.list.filter(r => r[0] && r[1]), ([a, b]) => `- 초안: ${a}\n- 최종: ${b}`), pick('뺀 문장', d.list.filter(r => !r[1]), r => `- ${r[0]}`), pick('더한 문장', d.list.filter(r => !r[0]), r => `- ${r[1]}`)].filter(Boolean).join('\n\n');
}
