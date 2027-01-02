// 사건 목록: 내가 매긴 번호(민사 2027-01)와 실제 사건번호, 의뢰인, 지위. 실명이 있어 이 PC와 잠근 백업에만 둔다
export const ID = /^(.+?) ((?:19|20)\d{2})-(\d{2,})$/;
const flat = s => (s || '').replace(/\s/g, ''), split = s => (s || '').split(/[,\n]/).map(x => x.trim()).filter(Boolean);
export const nos = r => split(r.no).map(flat), people = r => [...split(r.client), ...split(r.foe)];
// 한 번 쓴 번호는 다시 쓰지 않는다. used: 저장한 자료와 이름표에 남은 사건 이름까지 모은 것
export function nextId(kind, year, used) {
  let n = 0; for (const u of used) { const m = ID.exec(u); if (m && m[1] === kind && +m[2] === year) n = Math.max(n, +m[3]); }
  return `${kind} ${year}-${String(n + 1).padStart(2, '0')}`;
}
// 상담만 한 사건은 따로 센다: 상담_민사_2027_01
export const TALK = /^상담_(.+)_((?:19|20)\d{2})_(\d{2,})$/, isTalk = id => TALK.test(id || '');
export function nextTalk(kind, year, used) {
  let n = 0; for (const u of used) { const m = TALK.exec(u || ''); if (m && m[1] === kind && +m[2] === year) n = Math.max(n, +m[3]); }
  return `상담_${kind}_${year}_${String(n + 1).padStart(2, '0')}`;
}
const yearOf = r => +(ID.exec(r.id)?.[2] || 0);
// 사건은 가까운 해의 새 번호부터, 상담은 상담한 날이 가까운 것부터
export const sorted = rows => [rows.filter(r => !isTalk(r.id)).reverse().sort((a, b) => yearOf(b) - yearOf(a)), rows.filter(r => isTalk(r.id)).sort((a, b) => (b.day || '').localeCompare(a.day || '') || b.id.localeCompare(a.id))];
export const sameRow = (a, b) => { const x = nos(a), y = nos(b); return x.length && y.length ? x.some(n => y.includes(n)) : !!flat(a.client) && flat(a.client) === flat(b.client) && (!a.foe || !b.foe || flat(a.foe) === flat(b.foe)); };
// 한마디에서 사건을 찾는다: 번호 → 실제 사건번호 → 사건 이름이나 사람 이름. 둘 이상이면 고르게 한다
export function find(rows, text) {
  const t = text.normalize('NFC'), K = '(민사|형사|가사|행정소송|행정심판|행정|학폭위|학폭|그 밖)', q = t.match(new RegExp(`(?:상담[_\\s]*${K}?|${K}\\s?상담)[_\\s]*((?:19|20)\\d{2})[\\s_–-]+(\\d{1,3})(?!\\d)`));
  // 사건으로 옮긴 뒤에도 옛 상담 번호로 찾을 수 있다
  if (q) { const k = q[1] || q[2] || '', end = `_${q[3]}_${q[4].padStart(2, '0')}`; return { hit: rows.filter(r => [r.id, r.was].some(i => isTalk(i) && i.endsWith(end) && i.startsWith('상담_' + k))), said: q[0].trim() }; }
  const m = t.match(/(민사|형사|가사|행정소송|행정심판|행정|학폭위|학폭|그 밖)?\s?((?:19|20)\d{2})\s?[-–]\s?(\d{1,3})(?![\d-])/);
  if (m) { const end = ` ${m[2]}-${m[3].padStart(2, '0')}`, hit = rows.filter(r => r.id.endsWith(end) && (!m[1] || r.id.startsWith(m[1]))); return { hit, said: m[0].trim() }; }
  const f = flat(t); let hit = rows.filter(r => nos(r).some(n => f.includes(n))); if (hit.length) return { hit };
  hit = rows.filter(r => flat(r.nick).length > 1 && f.includes(flat(r.nick))); if (hit.length > 1) { const top = Math.max(...hit.map(r => flat(r.nick).length)); hit = hit.filter(r => flat(r.nick).length === top); } if (hit.length) return { hit };
  return { hit: rows.filter(r => people(r).some(n => n.length > 2 ? f.includes(flat(n)) : new RegExp(`(?<![가-힣])${n.replace(/[^가-힣A-Za-z0-9]/g, '')}(?![가-힣])`).test(t))) };
}
const cell = v => { v = String(v ?? ''); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return `"${v.replace(/"/g, '""')}"`; };
export const csv = rows => '\ufeff' + [['번호', '실제 사건번호', '의뢰인', '원고/피고', '상대방', '사건 이름', '분류', '상담한 날', '옛 상담 번호'], ...sorted(rows).flat().map(r => [r.id, r.no, r.client, r.side, r.foe, r.nick, r.kind, r.day, r.was])].map(l => l.map(cell).join(',')).join('\r\n');
