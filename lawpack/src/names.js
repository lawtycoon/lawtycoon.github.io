// 파일 이름: 270102_준비서면(원)김땡땡외2-이땡땡. 낸 쪽을 앞에 쓴다. 가린 문서에는 이름 대신 이름표(원고1-1)를 쓴다
import { sideFor } from './people.js';
const MARK = { 원고: '원', 피고: '피', 신청인: '신', 피신청인: '피신', 청구인: '청', '피청구인·처분청': '피청', '피고인·피의자 변호인': '피고인', '고소인·피해자 대리인': '고소인', '피해학생 쪽': '피해', '가해·관련학생 쪽': '관련' };
const PAIRS = [['원고', '피고'], ['신청인', '피신청인'], ['청구인', '피청구인·처분청'], ['고소인·피해자 대리인', '피고인·피의자 변호인'], ['피해학생 쪽', '가해·관련학생 쪽']];
export const across = s => { const p = PAIRS.find(p => p.includes(s)); return p ? p[1 - p.indexOf(s)] : ''; };
const clean = (s, n = 40) => (s || '').normalize('NFC').replace(/[\\/:*?"<>|\n\r\t]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n).trim();
const party = l => l.length ? clean(l[0], 20) + (l.length > 1 ? `외${l.length - 1}` : '') : '';
export const ymd = s => { const m = String(s || '').match(/((?:19|20)\d{2})\D{1,3}(\d{1,2})\D{1,3}(\d{1,2})(?!\d)/) || String(s || '').trim().match(/^((?:19|20)?\d{2})(\d{2})(\d{2})$/); return m && +m[2] > 0 && +m[2] < 13 && +m[3] > 0 && +m[3] < 32 ? m[1].slice(-2) + m[2].padStart(2, '0') + m[3].padStart(2, '0') : ''; };
export const dated = s => /^\d{6}(?!\d)/.test(s) && !!ymd(s.slice(0, 6)) || /^(?:19|20)\d{6}(?!\d)/.test(s) && !!ymd(s.slice(0, 8));
// 이미 이 모양으로 지은 이름이면 가운데 서류 이름만 남긴다
const marks = Object.values(MARK).join('|');
export const core = s => { s = s.normalize('NFC'); return clean((dated(s) ? s.replace(/^\d{6,8}[\s_.-]*/, '') : s).replace(new RegExp(`\\((?:${marks}|상대방)\\).*$`), '').replace(/_비식별$/, '').replace(/^(?:상대방|증거|대표님)\s(?=.)/, '')) || clean(s); };
// 긴 죄명과 법원 이름은 흔히 쓰는 줄임말로 적는다
const SHORT = [['특정경제범죄가중처벌등에관한법률', '특경법'], ['특정범죄가중처벌등에관한법률', '특가법'], ['성폭력범죄의처벌등에관한특례법', '성폭법'], ['아동[·ㆍ]?청소년의성보호에관한법률', '청소년성보호법'], ['폭력행위등처벌에관한법률', '폭처법'], ['정보통신망이용촉진및정보보호등에관한법률', '정통망법'], ['교통사고처리특례법', '교특법'], ['도로교통법', '도교법'], ['마약류관리에관한법률', '마약류관리법'], ['아동학대범죄의처벌등에관한특례법', '아동학대처벌법'], ['가정폭력범죄의처벌등에관한특례법', '가정폭력처벌법'], ['스토킹범죄의처벌등에관한법률', '스토킹처벌법'], ['보건범죄단속에관한특별조치법', '보건범죄단속법'], ['전기통신사업법', '전기통신사업법']].map(([a, b]) => [new RegExp([...a.replace('[·ㆍ]?', '·')].map(c => c === '·' ? '[·ㆍ]?' : c).join('\\s*'), 'g'), b]);
export const shortCase = (s, max = 18) => { s = clean(SHORT.reduce((x, [re, to]) => x.replace(re, to), s || ''), 80); if (s.length <= max) return s; s = s.slice(0, max); const a = s.lastIndexOf('('), b = s.lastIndexOf(')'); return (a > b && a > 2 ? s.slice(0, a) : s).replace(/[\s,·ㆍ]+$/, ''); };
export const shortCourt = s => (s || '').replace(/지방법원/, '지법').replace(/고등법원/, '고법').replace(/가정법원/, '가법').replace(/행정법원/, '행법').replace(/^중앙행정심판위원회$/, '중앙행심위').replace(/행정심판위원회/, '행심위').trim();
// 사건의 당사자를 [실명들], [이름표들]로. 목록에 적은 이름이 먼저고, 없으면 그 사건의 이름표에서 찾는다
export function parties(row, tab, side = '') {
  const n = tab?.n || {}, names = s => (s || '').split(/[,\n]/).map(x => x.trim()).filter(Boolean), num = l => +l.match(/(\d+)$/)?.[1] || 0;
  const of = (s, other) => [...new Set(Object.values(n))].filter(l => s && sideFor(l) === s || l.startsWith(other)).sort((a, b) => num(a) - num(b));
  const full = l => Object.keys(n).filter(k => n[k] === l).sort((a, b) => b.length - a.length)[0];
  let us = MARK[side] ? side : MARK[row?.side] ? row.side : '', sure = !!us; if (!us) us = PAIRS.map(p => p[0]).find(s => of(s, '의뢰인').length) || '';
  const one = (typed, s, other) => { const l = of(s, other), real = names(typed), key = k => k.replace(/\s/g, ''), by = Object.fromEntries(Object.keys(n).map(k => [key(k), n[k]])); return { real: real.length ? real : l.map(full), mask: real.length ? [...new Set(real.map((r, i) => by[key(r)] || l[i] || `${other}${i + 1}`))] : l }; };
  const u = one(row?.client, us, '의뢰인'), t = one(row?.foe, across(us), '상대방'), both = t.mask.map((m, i) => u.mask.includes(m) || u.real.includes(t.real[i])); // 같은 사람을 양쪽에 쓰지 않는다
  return { sure, us: { side: us, ...u }, them: { side: across(us), real: t.real.filter((_, i) => !both[i]), mask: t.mask.filter((_, i) => !both[i]) } };
}
export function build(date, what, p, { theirs = false, masked = false } = {}) {
  const k = masked ? 'mask' : 'real', [a, b] = !p ? [] : theirs ? [p.them, p.us] : [p.us, p.them], x = a?.[k] || [], y = b?.[k] || [], m = p?.sure && MARK[a.side];
  // 가린 문서에는 당사자 가명을 적지 않는다. 누구인지 알 수 없는 말이라 이름만 길어진다
  if (masked) return `${date}_${clean(what, 40)}${m ? `(${m})` : theirs && !/^상대방/.test(what) ? '(상대방)' : ''}`;
  const mark = m ? `(${m})` : theirs && !/^상대방/.test(what) ? '(상대방)' : x.length ? ' ' : ''; return `${date}_${clean(what, 50)}${x.length || y.length || theirs ? mark : ''}${party(x)}${y.length ? '-' + party(y) : ''}`;
}
export const safeName = s => clean(s, 50);
