import * as W from './words.js';
import { JOSA } from './words.js';
// 글자 처리 규칙 모음. 화면(DOM)과 무관한 순수 함수만 둔다.
export const TYPES = {
  book: { dir: '1_책', name: '책' },
  coll: { dir: 'D_법률자료집', name: '법률자료집' },
  note: { dir: '2_배운것', name: '배운 것' },
  mine: { dir: '3_내판결문', name: '내가 받은 판결문' },
  other: { dir: '4_수집판결문', name: '다른 데서 얻은 판결문' },
  exam: { dir: '5_변시자료', name: '변시·시험 공부 자료' },
  brief: { dir: '7_내서면', name: '내가 쓴 서면' },
  opp: { dir: '8_상대방서면', name: '상대방이 쓴 서면' },
  evid: { dir: 'C_증거', name: '증거' },
  digest: { dir: '9_학습노트', name: '학습 노트' },
  fix: { dir: 'B_고친기록', name: '초안을 고친 기록' },
  boss: { dir: 'A_대표님서면', name: '대표님이 쓴 서면' },
};
// 책처럼 나눠 배우는 자료
export const isBook = t => t === 'book' || t === 'coll';
export const SUB = { brief: '내 서면', opp: '상대방 서면', evid: '증거', mine: '판결문', boss: '대표님 서면' };
// 사건 분류: 폴더를 나누고, 분류마다 진행 단계가 다르다
export const KINDS = {
  민사: { dir: '민사' },
  형사: { dir: '형사' },
  가사: { dir: '가사' },
  행정소송: { dir: '행정/소송' },
  행정심판: { dir: '행정/심판' },
  학폭위: { dir: '학폭위' },
  '그 밖': { dir: '그 밖' },
};
export const hasKind = t => ['mine', 'other', 'brief', 'opp', 'boss', 'evid'].includes(t);
export const isOurs = t => ['brief', 'opp', 'boss'].includes(t);
// 사건번호의 부호가 가장 확실하고, 없으면 제출처와 낱말로 짐작한다
export function kindOf(text, no = '') {
  const c = (no.match(/^\d+([가-힣]+)/) || [])[1] || '', q = text.replace(/\s+/g, '');
  if (/행심/.test(no)) return '행정심판';
  if (/^(드|드합|드단|르|므|스|느합|느단|브|너|즈합|즈단|즈기)$/.test(c)) return '가사';
  if (/^(구합|구단|누|두|루|무|아)$/.test(c)) return '행정소송';
  if (/^(고합|고단|고정|고약|노|도|로|모|보|오|초기)$/.test(c)) return '형사';
  if (/^헌/.test(c)) return '그 밖';
  if (c) return '민사';
  if (/행정심판위원회|행정심판청구/.test(q)) return '행정심판';
  if (/행정법원/.test(q)) return '행정소송';
  if (/학교폭력|학폭/.test(q)) return '학폭위';
  if (/가정법원|이혼|양육비|친권|상속재산분할|사건본인/.test(q)) return '가사';
  if (/피의자|피고인|고소장|고소인|변론요지서|경찰서|검찰청/.test(q)) return '형사';
  if (/원고|피고|채권자|채무자|내용증명|임대|손해배상/.test(q)) return '민사';
  return '';
}
// 내 이름 바로 앞에 나온 당사자 표시가 내 쪽이다
export function sideOf(text, me) {
  const i = me ? text.search(new RegExp(me.split('').join('\\s*'))) : -1; if (i < 0) return null;
  const m = [...text.slice(0, i).matchAll(/피\s*고\s*인|피\s*의\s*자|원\s*고|피\s*고\s*소\s*인|고\s*소\s*인|피\s*신\s*청\s*인|신\s*청\s*인|채\s*권\s*자|채\s*무\s*자|피\s*청\s*구\s*인|청\s*구\s*인|피\s*고|피\s*해\s*학\s*생|가\s*해\s*학\s*생|관\s*련\s*학\s*생/g)].pop();
  const k = m ? squash(m[0]) : '';
  return { 원고: '원고', 피고: '피고', 피고인: '피고인·피의자 변호인', 피의자: '피고인·피의자 변호인', 고소인: '고소인·피해자 대리인', 신청인: '신청인', 채권자: '신청인', 피신청인: '피신청인', 채무자: '피신청인', 청구인: '청구인', 피청구인: '피청구인·처분청', 피해학생: '피해학생 쪽', 가해학생: '가해·관련학생 쪽', 관련학생: '가해·관련학생 쪽' }[k] || '';
}
export const learnOf = d => d.learn || (d.type === 'coll' ? ['cases', 'law'] : ['issue', 'cases']);
export const useOf = d => d.use || (d.type === 'coll' ? 'always' : 'gap');
export const KNOW = '0_나의노하우';
const median = a => { if (!a.length) return 0; const b = [...a].sort((x, y) => x - y); return b[b.length >> 1]; };
const pct = (a, p) => { const b = [...a].sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.floor(b.length * p))]; };
const squash = s => s.replace(/\s+/g, '');

/* ---------- PDF 글자 조각 → 줄 ---------- */
// item: {s, x, y(기준선, 위에서부터), w, h}
export function itemsToLines(items) {
  const lines = [];
  for (const it of items.filter(i => i.s.trim()).sort((a, b) => a.y - b.y)) {
    let best = null;
    for (let k = lines.length - 1; k >= 0 && k > lines.length - 6; k--) {
      const l = lines[k];
      if (Math.abs(it.y - l.y) < 0.55 * Math.max(it.h, l.h)) { best = l; break; }
    }
    if (best) {
      best.items.push(it);
      if (it.h > best.h) { best.h = it.h; best.y = it.y; }
    } else lines.push({ y: it.y, h: it.h, items: [it] });
  }
  return lines.map(l => {
    l.items.sort((a, b) => a.x - b.x);
    const hs = []; l.items.forEach(i => { for (let n = 0; n < i.s.length; n++) hs.push(i.h); });
    const h = median(hs);
    let t = '', end = null;
    for (const i of l.items) {
      let s = i.s;
      const sup = i.h < 0.78 * h && s.trim().match(/^[(\[]?(\d{1,3})\s*[)\]]?$/);
      if (sup) s = `[각주 ${sup[1]}]`;
      if (end !== null && i.x - end > 0.2 * h && !/\s$/.test(t) && !/^\s/.test(s) && !sup) t += ' ';
      t += s; end = i.x + i.w;
    }
    return { t: t.replace(/\s+/g, ' ').trim(), x0: l.items[0].x, x1: Math.max(...l.items.map(i => i.x + i.w)), y: l.y, h };
  }).filter(l => l.t).sort((a, b) => a.y - b.y);
}

export function looksBroken(lines) {
  const s = lines.map(l => l.t).join('').replace(/\s/g, '');
  if (s.length < 25) return true;
  const bad = (s.match(/[\uE000-\uF8FF\uFFFD\u0000-\u001f]/g) || []).length;
  const ok = (s.match(/[가-힣0-9A-Za-z\u4e00-\u9fff]/g) || []).length;
  return bad / s.length > 0.05 || ok / s.length < 0.5;
}

/* ---------- 쪽번호·머리말 ---------- */
const pageNumOf = t => {
  let m = t.match(/^[-–—\s·|]*(\d{1,4})[-–—\s·|]*(?:쪽|면)?$/) || t.match(/^(\d{1,4})\s+\D/) || t.match(/\D\s+(\d{1,4})$/);
  return m ? +m[1] : null;
};
// "3-10, 25" → [3,4,…,10,25]. 이 PDF에 없는 쪽은 뺀다
export function pageList(s, total) {
  const o = new Set(); for (const m of String(s || '').matchAll(/(\d+)(?:\s*(?:[-–—~∼〜]|부터|에서)\s*(\d+)?)?/g)) { const a = +m[1], b = m[0] === m[1] ? a : +(m[2] || total), [x, y] = a < b ? [a, b] : [b, a]; for (let n = Math.max(1, x); n <= Math.min(total, y); n++) o.add(n); }
  return [...o].sort((a, b) => a - b);
}
export const pageText = l => { const o = []; for (const n of [...l].sort((a, b) => a - b)) { const e = o.at(-1); if (e && e[1] === n - 1) e[1] = n; else o.push([n, n]); } return o.map(([a, b]) => a === b ? a : `${a}-${b}`).join(', '); };
export function cleanPages(pages, firstPage) {
  // 쪽을 띄엄띄엄 골랐으면 건너뛴 만큼 세어 인쇄된 쪽번호와 맞춘다
  const pos = []; pages.forEach((p, i) => { const q = pages[i - 1]; pos.push(!q ? 0 : pos[i - 1] + 1 + (p.pdf > q.pdf + 1 ? (p.pdf - q.pdf - 1) * (q.half ? 2 : 1) : 0)); if (q && p.pdf > q.pdf + 1) p.gap = true; });
  const removed = [], keyCount = new Map(), votes = new Map();
  const edge = p => p.lines.filter((l, i) => (i < 2 && l.y < p.h * 0.14) || (i >= p.lines.length - 2 && l.y > p.h * 0.86));
  const key = t => squash(t).replace(/\d+/g, '');
  const body = median(pages.flatMap(p => p.lines.map(l => l.h)));
  // 본문과 떨어져 있는 줄만 머리말·꼬리말로 본다 (각주를 지우지 않기 위해)
  const apart = (p, l) => { const i = p.all.indexOf(l), up = p.all[i - 1], dn = p.all[i + 1]; return l.y < p.h / 2 ? !dn || dn.y - dn.h - l.y > 0.9 * l.h : !up || l.y - l.h - up.y > 0.9 * l.h; };
  const isNote = t => /^(\[각주|\d{1,3}\s*\))/.test(t);
  pages.forEach((p, i) => {
    p.all = p.lines; p.edge = edge(p); const seen = new Set();
    for (const l of p.edge) {
      const k = key(l.t); if (k.length > 1) seen.add(k);
      const n = pageNumOf(l.t); if (n !== null) votes.set(n - pos[i], (votes.get(n - pos[i]) || 0) + 1);
    }
    seen.forEach(k => keyCount.set(k, (keyCount.get(k) || 0) + 1));
  });
  let off = null, basis = 'PDF 순서';
  const top = [...votes].sort((a, b) => b[1] - a[1])[0];
  if (top && (top[1] >= Math.max(3, pages.length * 0.3) || (pages.length < 6 && top[1] >= 2 && top[1] >= pages.length * 0.6))) { off = top[0]; basis = '인쇄된 쪽번호'; }
  const seen = off;
  if (firstPage) { off = firstPage - 1; basis = '직접 입력'; }
  pages.forEach((p, i) => {
    p.label = off !== null && pos[i] + off > 0 ? `p.${pos[i] + off}` : `PDF p.${p.pdf}${p.half ? (p.half === 1 ? '왼쪽' : '오른쪽') : ''}`;
    p.lines = p.lines.filter(l => {
      if (!p.edge.includes(l)) return true;
      const n = pageNumOf(l.t), k = key(l.t);
      const isNo = n !== null && !isNote(l.t) && ((seen !== null && n === pos[i] + seen && l.t.length < 50) || /^[-–—\s]*\d{1,4}[-–—\s]*$/.test(l.t));
      const isRepeat = l.t.length < 60 && !isNote(l.t) && apart(p, l) && (keyCount.get(k) || 0) >= (l.h < body * 0.95 ? 2 : 3) && !/[다요]\.$/.test(l.t);
      if (isNo || isRepeat) { removed.push(`${p.label}: ${l.t}`); return false; }
      return true;
    });
  });
  return { removed, basis };
}

/* ---------- 제목 판별 ---------- */
const JUDG = /^(주문|이유|청구취지|항소취지|상고취지|청구취지및항소취지|제1심판결|원심판결|범죄사실|증거의요지|법령의적용|양형의이유|무죄부분|유죄부분|별지|결론|판시사항|판결요지|참조조문|참조판례|전문)$/;
export function headingLevel(t) {
  const s = t.trim();
  if (s.length > 48 || /(니다|[가-힣][다라까]|[요함음임됨])\.$|[,;:]$/.test(s) || /[.·…]{4,}|(?:[.·…]\s){4,}/.test(s)) return 0;
  const q = squash(s).replace(/^[【\[<〈]|[】\]>〉]$/g, '');
  if (JUDG.test(q)) return 3;
  let m = s.match(/^제\s*\d+\s*(편|장|절|관|항)(?:\s+\S|$)/);
  if (m) return { 편: 1, 장: 2, 절: 3, 관: 4, 항: 5 }[m[1]];
  if (/선고|결정|판결|참조/.test(s) && /\d{4}|\d{2}[가-힣]/.test(s)) return 0;
  if (/^[Ⅰ-Ⅻ]\s*[.．]?\s*\S/.test(s) || /^(?:I{1,3}|IV|VI{0,3}|IX|X)\s*[.．]\s*\S/.test(s)) return 4;
  if (/^\d{1,2}\s*[.．]\s+?[^\d\s]/.test(s) || /^\d{1,2}[.．][가-힣]/.test(s)) return 5;
  if (/^[가나다라마바사아자차카타파하]\s*[.．]\s*\S/.test(s)) return 6;
  return 0;
}
const ENUM = /^(?:\d{1,2}\s*[.．)]|[가나다라마바사아자차카타파하]\s*[.．)]|\(\d{1,2}\)|\([가-하]\)|[①-⑳■□▶●○◆◇※•]|제\s*\d+\s*[편장절관]\s|【)/;

/* ---------- 줄 → 문단 ---------- */
export function buildParagraphs(pages) {
  const all = pages.flatMap(p => p.lines);
  if (!all.length) return [];
  const wt = new Map(); all.forEach(l => { const k = Math.round(l.h * 2) / 2; wt.set(k, (wt.get(k) || 0) + l.t.length); });
  const anyOcr = pages.some(p => p.ocr);
  const bodyText = [...wt].sort((a, b) => b[1] - a[1])[0][0];
  const vocab = new Map();
  all.forEach(l => { const w = l.t.split(' '); w.slice(1, -1).forEach(x => vocab.set(x, (vocab.get(x) || 0) + 1)); });
  const paras = [];
  let cur = null;
  const close = () => { if (cur) { paras.push(cur); cur = null; } };

  let prevShort = true;
  for (const p of pages) {
    if (p.gap) { close(); prevShort = true; } // 건너뛴 쪽의 글과 이어 붙이지 않는다
    const body = p.ocr ? median(p.lines.filter(l => l.t.length > 12).map(l => l.h)) || bodyText : anyOcr ? pct(p.lines.map(l => l.h), 0.6) || bodyText : bodyText;
    // 각주 분리: 아래쪽에서 번호로 시작하고 본문보다 작은 글자
    const isFn = t => t.match(/^(?:\[각주 (\d{1,3})\]|(\d{1,3})\s*\))\s*(.*)$/);
    const notes = []; let cut = -1;
    for (let i = 0; i < p.lines.length; i++) {
      const l = p.lines[i];
      if (l.y < p.h * 0.3 || !isFn(l.t)) continue;
      if (median(p.lines.slice(i).map(x => x.h)) < body * 0.92 && l.h < body * 0.95) { cut = i; break; }
    }
    if (cut >= 0) {
      for (const l of p.lines.slice(cut)) {
        const m = isFn(l.t);
        if (m) notes.push({ n: m[1] || m[2], t: m[3] }); else notes[notes.length - 1].t += ' ' + l.t;
      }
    }
    const lines = cut >= 0 ? p.lines.slice(0, cut) : p.lines;
    const long = lines.filter(l => l.t.length > 12);
    const R = long.length ? pct(long.map(l => l.x1), 0.85) : 0, L = long.length ? pct(long.map(l => l.x0), 0.2) : 0;
    const first = paras.length; let marked = false;
    const startIdx = cur ? paras.length : first;
    lines.forEach((l, i) => {
      const prev = lines[i - 1];
      const short = l.x1 < R - 1.8 * l.h;
      const prevEnds = !cur || prevShort || /[.다\]】]$/.test(cur.t);
      const dateWrap = cur && /\d{4}\s*\.(\s*\d{1,2}\s*\.)?$/.test(cur.t);
      let lvl = prevEnds && !dateWrap && (short || l.h > body * 1.1) ? headingLevel(l.t) : 0;
      if (!lvl && short && l.h > body * 1.1 && /^제\s*\d+\s*[편장절]\s/.test(l.t)) lvl = headingLevel(l.t);
      const gap = prev ? l.y - prev.y : 0;
      const isEnum = prevEnds && !dateWrap && ENUM.test(l.t);
      const indent = l.x0 > L + 0.6 * l.h && !(prev && Math.abs(prev.x0 - l.x0) < 0.4 * l.h);
      const brk = !cur || lvl || cur.lvl || isEnum || prevShort || (indent && prevEnds) || (prev && gap > 2.6 * l.h && prevEnds);
      // "제1장" 다음 줄에 제목이 따로 있는 경우 합치기
      if (cur && cur.lvl && cur.lvl <= 4 && /^제\s*\d+\s*[편장절관]$/.test(cur.t) && !lvl && l.t.length < 40 && short) {
        cur.t += ' ' + l.t; prevShort = true; return;
      }
      if (brk) {
        close(); cur = { t: l.t, lvl, pages: [p.label], fns: [] };
        if (!marked) { if (!lvl) { cur.t = `[${p.label}] ` + cur.t; marked = true; } }
      } else {
        const a = cur.t.match(/\S*$/)[0], b = l.t.match(/^\S*/)[0];
        const glue = /^(은|는|을|를|의|에|에서|에게|와|과|으로|다[.,)]?)$/.test(b) || (/(^|[^가-힣])제$/.test(a) && /^\d/.test(b)) || (vocab.get(a + b) || 0) > Math.min(vocab.get(a) || 0, vocab.get(b) || 0);
        const mark = marked ? '' : `[${p.label}] `; marked = true;
        if (glue) cur.t += b + (mark || l.t.length > b.length ? ' ' : '') + mark + l.t.slice(b.length).trim();
        else cur.t += ' ' + mark + l.t;
        if (!cur.pages.includes(p.label)) cur.pages.push(p.label);
      }
      prevShort = short || !!lvl;
    });
    // 각주를 해당 문단에 붙이기
    const here = paras.slice(startIdx).concat(cur ? [cur] : []);
    for (const f of notes) {
      let tgt = here.find(q => q.t.includes(`[각주 ${f.n}]`));
      if (!tgt) {
        const re = new RegExp(`([가-힣.,”"’」』)])${f.n}\\)`);
        tgt = here.find(q => !q.lvl && re.test(q.t));
        if (tgt) tgt.t = tgt.t.replace(re, `$1[각주 ${f.n}]`);
      }
      (tgt || here[here.length - 1] || (cur = { t: `[${p.label}]`, lvl: 0, pages: [p.label], fns: [] })).fns.push(f);
    }
  }
  close();
  return paras;
}
export function plainParagraphs(texts) {
  return texts.map(t => t.replace(/[ \t\u00a0]+/g, ' ').trim()).filter(Boolean).map(t => {
    const m = t.match(/^(#{1,6})\s+(.*)/);
    return { t: m ? m[2] : t, lvl: m ? m[1].length : headingLevel(t), pages: [], fns: [] };
  });
}

/* ---------- 조문·판례 ---------- */
const CASE_NO = /(?<![\d가-힣])((?:19|20)?\d{2})\s?(가합|가단|가소|나|다|라|마|그|카합|카단|카기|카불|고합|고단|고정|고약|노|도|로|모|보|오|초기|구합|구단|누|두|루|무|아|드합|드단|드|너|즈합|즈단|즈기|르|므|스|느합|느단|브|허|후|재다|재나|재두|재도|헌가|헌나|헌다|헌라|헌마|헌바|헌사|차|차전|타경|타채|타기|하합|하단|개회|회합|회단|비합|비단)\s?(\d{1,7})(?!\d|\s*[조항호년월일원])/g;
export const findCases = t => [...new Set([...[...t.matchAll(CASE_NO)].map(m => m[1] + m[2] + m[3]), ...[...t.matchAll(/([가-힣]{2})\s?행심\s?(?:제\s?)?(\d{2,4}-\d{2,6})/g)].map(m => `${m[1]}행심 ${m[2]}`)])];
export function findLaws(t) {
  const out = new Set();
  const re = /(?:「([^」]{2,40})」|((?:상가건물 임대차보호법|집합건물의 소유 및 관리에 관한 법률|도시 및 주거환경정비법|특정범죄 가중처벌 등에 관한 법률|특정경제범죄 가중처벌 등에 관한 법률|성폭력범죄의 처벌 등에 관한 특례법|아동·청소년의 성보호에 관한 법률|부동산 실권리자명의 등기에 관한 법률|채무자 회생 및 파산에 관한 법률|독점규제 및 공정거래에 관한 법률|국토의 계획 및 이용에 관한 법률|부정경쟁방지 및 영업비밀보호에 관한 법률|약관의 규제에 관한 법률|소송촉진 등에 관한 특례법|학교폭력예방 및 대책에 관한 법률|정보통신망 이용촉진 및 정보보호 등에 관한 법률|공익사업을 위한 토지 등의 취득 및 보상에 관한 법률)(?: 시행령| 시행규칙)?|(?:[가-힣]{1,20}(?:에\s관한|등에\s관한|및|의)\s)*[가-힣]{0,18}(?:법률|법|시행령|시행규칙|규칙|헌법)(?:\s시행령|\s시행규칙)?))\s*제\s*(\d+)\s*조(?:\s*의\s*(\d+))?/g;
  for (const m of t.matchAll(re)) {
    let n = (m[1] || m[2]).trim().replace(/^(?:구|및|또는|그리고|현행|개정)\s/, '');
    if (/^(같은|이|동|위|본|그|방법|불법|적법)\s?법?$|^(같은|위|이|동)\s?(법|시행)/.test(n) || n === '법') continue;
    out.add(`${n} 제${m[3]}조${m[4] ? '의' + m[4] : ''}`);
  }
  return [...out];
}

/* ---------- 판결문 ---------- */
export function isJudgment(text) {
  const h = squash(text.slice(0, 6000));
  if (/행정심판위원회/.test(h) && /재결/.test(h.slice(0, 300)) && /주문/.test(h)) return true;
  if (/학교폭력/.test(h) && /(조치결정|조치사항|심의의결|처분서)/.test(h.slice(0, 500)) && !/의견서|청구서|신청서/.test(h.slice(0, 200))) return true;
  return /(법원|헌법재판소)/.test(h) && findCases(text.slice(0, 1500)).length > 0 && /주문/.test(h) && /(이유|청구취지|범죄사실|판시사항|선고)/.test(h);
}
// 판결문 첫머리에서 사건명을 읽는다: "사 건 2023가단1(본소) 손해배상(기)", 다음 줄로 넘어간 것, "가. 사기 나. 횡령", "선고 … 판결 [대여금]"
const NOHEAD = /^(?:제?\s*\d{2,4}\s*[가-힣]{1,4}\s*\d+(?:-\d+)?|[가-힣]{2,4}\s?행심\s?(?:제\s?)?\d{2,4}-\d+|(?:제\s*)?\d{4}-\d+)\s*호?\s*(?:[(\[][^)\]]{1,12}[)\]])?\s*[,·ㆍ]?\s*/;
const PARTY = /(?:^|\s+)(?:\(?(?:본소|반소)?\)?\s*(?:원\s*고|피\s*고|항\s*소\s*인|상\s*고\s*인|항\s*고\s*인|재\s*항\s*고|신\s*청\s*인|청\s*구\s*인|채\s*권\s*자|채\s*무\s*자|피\s*(?:신\s*청|청\s*구|항\s*소|상\s*고)\s*인|검\s*사|변\s*호\s*인|사\s*건\s*본\s*인|주\s*문|이\s*유|판\s*결|재\s*결|변\s*론|배\s*상\s*신\s*청|제\s*1\s*심|원\s*심|환\s*송))(?=[\s(:,]|$)[\s\S]*$/;
export function caseTitle(text) {
  const ls = text.replace(/\[(?:PDF )?p\.[^\]]*\]\s*/g, '').split('\n').map(l => l.trim()).filter(Boolean).slice(0, 45), LAB = /^[【\[(]?\s*사\s*건\s*(?:명|번\s*호(?:\s*및\s*사\s*건\s*명)?)?\s*[】\])]?\s*[:：]?(?=[\s\d]|$)\s*/;
  const bare = l => { for (let b; (b = l.replace(NOHEAD, '')) !== l;) l = b; return l.replace(PARTY, '').trim(); }, item = /(?:^|\s)[가나다라마바사아자차카타파하]\s*\.\s*/;
  const tidy = s => { s = s.replace(/[\[【](?:전자|본소|반소|병합)[\]】]/g, '').replace(/\s+/g, ' ').replace(/^[,·ㆍ:.\s]+|[,·ㆍ:\s]+$/g, ''); if (/^(?:[가-힣]\s){2,}[가-힣](?:\s?\(|$|\s[가-힣](?:\s|$|\())/.test(s)) s = s.replace(/(?<=[가-힣])\s(?=[가-힣](?:\s|$|\())/g, ''); return s.replace(/\s+(?=\()/g, ''); };
  const fit = s => s.length > 1 && s.length < 70 && /[가-힣]{2}/.test(s) && !/(?:니다|[가-힣]다)\.?$/.test(s);
  let got = [];
  const named = ls.findIndex(l => /^[【\[(]?\s*사\s*건\s*명/.test(l)), from = named >= 0 ? named : ls.findIndex(l => LAB.test(l) && (NOHEAD.test(l.replace(LAB, '')) || NOHEAD.test(ls[ls.indexOf(l) + 1] || '')));
  if (from >= 0) {
    const first = ls[from].replace(LAB, ''); let t = bare(first), k = from + 1; const ended = PARTY.test(first.replace(NOHEAD, ''));
    while (!t && !ended && k < ls.length && k < from + 4 && !PARTY.test(' ' + ls[k])) t = bare(ls[k++]);
    got = [t]; while (t && !ended && k < ls.length && k < from + 12 && (/^[나다라마바사아자차카타파하]\s*\.\s*\S/.test(ls[k]) || NOHEAD.test(ls[k]))) got.push(bare(ls[k++]));
  }
  if (!got.map(tidy).some(fit)) { const m = text.slice(0, 2500).match(/(?:판결|결정|명령|재결)\s*[\[【〔(]([^\]】〕\n]{2,60})[\]】〕]/); got = m ? [m[1]] : []; }
  // 여럿이면 짧을 때는 모두, 길면 "○○ 등"으로 적는다
  const all = [...new Set(got.flatMap(g => g.split(item)).flatMap(g => g.split(/,(?![^(]*\))/)).map(tidy).filter(fit))]; if (!all.length) return '';
  const s = all.join(', '); return s.length <= 24 || all.length === 1 ? s : `${all[0].replace(/\s등$/, '')} 등`;
}
export function judgmentInfo(paras) {
  const txt = paras.map(p => p.t.replace(/\[(?:PDF )?p\.[^\]]*\]\s*/g, '')).join('\n'), head = txt.slice(0, 2500);
  const court = (head.match(/대\s*법\s*원|(?:중앙|[가-힣]{2,8})행정심판위원회|[가-힣]{2,12}교육지원청|헌\s*법\s*재\s*판\s*소|[가-힣]{2,4}\s?(?:지방|고등|가정|행정|회생)\s?법\s?원(?:\s[가-힣]{2,4}지원)?|특\s*허\s*법\s*원|[가-힣](?:\s+[가-힣]){4,10}\s+원(?=\s|$)/) || [''])[0];
  const no = findCases(head)[0] || '';
  const d = head.match(/(?:판\s*결\s*선\s*고|선\s*고)[^\d]{0,12}(\d{4}\s*\.\s*\d{1,2}\s*\.\s*\d{1,2})/) || head.match(/(\d{4}\s*\.\s*\d{1,2}\s*\.\s*\d{1,2})\s*\.?\s*선고/);
  const name = caseTitle(txt);
  const i = paras.findIndex(p => p.lvl && squash(p.t) === '주문');
  let order = '';
  if (i >= 0) for (let k = i + 1; k < paras.length && !paras[k].lvl3 && !(JUDG.test(squash(paras[k].t))); k++) order += paras[k].t + ' ';
  return { court: squash(court).replace(/법원(?=.+지원)/, '법원 '), no, date: d ? d[1].replace(/\s/g, '') : '', name, order: order.trim().slice(0, 400) };
}

/* ---------- 내가 쓴 서면 ---------- */
const KIND = /^(?:소장|(?:반소|항소|상고|고소|고발|청구|신청|재심소)장|.{0,10}준비서면.{0,6}|.{0,4}보충서면|행정심판청구서|.{0,8}심판청구서|.{0,8}확인서|답변서|항소이유서|상고이유서|항소이유보충서|변론요지서|.{0,8}의견서|.{0,10}신청서?|.{0,8}검토보고서|.{0,6}자문서|.{0,8}질의회신서?|.{0,6}신문사항|참고서면|내용증명|통지서|탄원서|증거설명서|.{0,8}변경신청서?)$/;
const strip = p => p.t.replace(/\[(?:PDF )?p\.[^\]]*\]\s*/g, '');
export function isBrief(text) {
  return text.split('\n').slice(0, 12).some(l => KIND.test(squash(l.replace(/\[(?:PDF )?p\.[^\]]*\]\s*/g, '')))) && /(사\s*건|원\s*고|피\s*고|고\s*소\s*인|신\s*청\s*인|청\s*구\s*인|피\s*의\s*자|학\s*생|수\s*신|재\s*판\s*부|귀\s*중)/.test(text);
}
export function briefInfo(paras) {
  const ls = paras.map(strip), head = ls.slice(0, 25).join('\n'), tail = ls.slice(-12).join('\n');
  const k = ls.slice(0, 12).map(squash).find(l => KIND.test(l)) || '';
  const no = findCases(head)[0] || '';
  const nm = no && head.match(/사\s*건\s+\S*?\d+\s*(?:\([^)]*\)\s*)?([가-힣()·, ]{2,30}?)(?=\s*(?:\n|$))/);
  const d = [...tail.matchAll(/\d{4}\s*\.\s*\d{1,2}\s*\.(?:\s*\d{1,2})?/g)].pop();
  const c = tail.match(/([가-힣][가-힣 ]{2,20}(?:법원|지원|검찰청|경찰서|위원회|교육지원청|교육청))[^\n]{0,20}귀\s*중/);
  return { kind: k, no, name: nm ? nm[1].trim() : '', date: d ? d[0].replace(/\s/g, '') : '', court: c ? c[1].trim() : '', order: '' };
}

/* ---------- 개인정보 가리기 ---------- */
const SUR = '김이박최정강조윤장임한오서신권황안송전홍유고문양손배백허남심노하곽성차주우구민류나진지엄채원천방공현함변염여추도소석선설마길연위표명기반왕금옥육인맹제모탁국봉';
const STOP = new Set('원이요 원이고 원입니다 조사관 이체확인증 받는분 받는사람 보낸사람 님과 님을 님이 소송대리 대리인 법정대리 대표이사 대표자 사내이사 주식회사 유한회사 법무법인 변호사 담당변호 선정당사 항소인 피항소인 상고인 상고 피상고인 항소 신청인 검사 검찰 공판 주문 이유 원고 피고 피고인 주소 주거 본적 등록기준 대한민국 이사 이사장 조합장 성명불상 기소 기각 지위 주장 진술 신문 지분 고의 이의 성명 소유 전부 일부 모두 사이 에게 정본 입증 증언 전화 전화번호 연락처 이메일 우편번호 송달장소 청구 답변 항변 패소 승소 표시 적격 본인 측 쪽 귀중 귀하'.split(' '));
const spaced = n => n.split('').map(c => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s*');
// 항목별로 적은 말. 적은 차례대로 번호를 매겨 모든 파일에서 같은 사람이 같은 이름이 된다
export const TYPED = { client: '의뢰인', foe: '상대방', family: '가족', wit: '증인', firm: '회사', court: '기관', no: '번호', etc: '가림' };
export function typedNames(f, alias) {
  const map = new Map(), cnt = {};
  for (const k in TYPED) for (let n of (f[k] || '').replace(/\([^)]*\)/g, '').split(/[,\n;、]/)) {
    n = n.trim().replace(/\s+/g, ' ');
    if (/client|foe|family|wit/.test(k)) n = n.replace(/^(?:원고|피고인|피고|증인|참고인|의뢰인|상대방|배우자|아들|딸)\s+(?=\S{2})/, '').replace(/\s?씨$/, '');
    if (k === 'firm') n = n.replace(/^(?:주식회사|유한회사|㈜)\s*|\s*(?:주식회사|유한회사|㈜)$/g, '');
    const q = squash(n); if (q.length < 2 || map.has(n)) continue;
    if (isNo(q)) map.set(q, alias(q, '사건번호')); else if (isOrg(n)) map.set(n, alias(orgKey(n), orgKind(orgKey(n))));
    else { const l = TYPED[k]; cnt[l] = (cnt[l] || 0) + 1; map.set(n, l + cnt[l]); }
  }
  return map;
}
// 증거번호: "갑 제3호증의 1", "을2", "증 제5호", "소갑 1"
export function exhibitNo(t) {
  const m = t.normalize('NFC').match(/(?<![가-힣])(소갑|소을|갑|을|병|증)\s*(?:제\s*)?(\d{1,3})\s*(?:호증|호)?(?:\s*(?:의|-|_(?=\d{1,2}(?!\d)))\s*(\d{1,2})(?!\d))?(?!\d|\s*(?:원|년|월|일|명|개|차|심))/);
  return m ? `${m[1]} 제${+m[2]}호증${m[3] ? `의 ${+m[3]}` : ''}`.replace(/^증 (제\d+)호증/, '증 $1호') : '';
}
const KIN = /^(?:엄마|아빠|어머니|아버지|형|누나|언니|오빠|동생|아들|딸|남편|아내|와이프|신랑|할머니|할아버지|이모|고모|삼촌|나|본인|문|답|질문|답변|사장님?|대표님?|선생님|관리자|알림|공지)$/;
// 증거(카톡, 문자, 녹취록, 계약서, 거래내역)에서 자리로 이름을 찾는다
function evidNames(txt, add, map) {
  const who = (n, l = '대화자') => { n = n.trim().replace(/\s*(?:님|씨)$/, ''); if (n.length < 2 || n.length > 20 || KIN.test(n) || /^[\d\s:.,-]+$/.test(n) || LABEL.test(n)) return; add(n, l); };
  // 합의서의 "갑: 홍길동", "(예금주 홍길동)"
  for (const m of txt.matchAll(/^\s*["'“‘(]?(?:갑|을|병|정)["'”’)]?\s*[:：]\s*([가-힣]{2,4})(?=\s*(?:$|\n|[(（,]))/gm)) if (!ROLE.has(m[1]) && !LABEL.test(m[1])) add(m[1], '관련인');
  for (const m of txt.matchAll(/예금주\s*[:：]?\s*([가-힣]{2,4})(?=\s*[)）\]])/g)) if (!ROLE.has(m[1]) && !LABEL.test(m[1]) && !/^(?:본인|동일|상동|미상|불명)$/.test(m[1])) add(m[1], '관련인');
  // 날짜가 따로 있고 줄마다 시각만 있는 카톡: "오전 8:12, 홍길동 : 말"
  for (const m of txt.matchAll(/^\s*(?:오전|오후)\s*\d{1,2}:\d{2}\s*,\s*([^:\n]{1,24}?)\s*:\s/gm)) who(m[1]);
  for (const m of txt.matchAll(/(?<![가-힣])([가-힣]{2,10}?)(?:영농조합법인|농업회사법인|어촌계|협동조합|새마을금고)(?![가-힣]*(?:법|연합))/g)) if (!/^(?:이|그|본|해당|같은|지역|단위|농업|수산업|축산업|산림|신용|중소기업|소비자|생활|주택)$/.test(m[1])) add(m[0], '상호');
  // 카톡 내보내기(PC, 휴대폰), 들어오고 나간 표시, 대화방 제목
  for (const m of txt.matchAll(/^\s*\[([^\]\n]{1,24})\]\s*\[(?:오전|오후)?\s*\d{1,2}:\d{2}/gm)) who(m[1]);
  for (const m of txt.matchAll(/^\s*\d{4}\s*[년.]\s*\d{1,2}\s*[월.]\s*\d{1,2}\s*[일.]?\s*(?:오전|오후)?\s*\d{1,2}:\d{2}\s*,\s*([^:\n]{1,24}?)\s*:\s/gm)) who(m[1]);
  for (const m of txt.matchAll(/^\s*((?:(?!님)[^\n,\d]){1,20})님(?:이|을|과|께서)\s+(?:들어왔|나갔|초대|카카오톡|대화)/gm)) who(m[1]);
  for (const m of txt.matchAll(/님이\s+([^\n]{1,40}?)님을\s*초대/g)) m[1].split(/님,\s*|,\s*/).forEach(x => who(x));
  // 문자 화면 맨 위 이름: "< 호두아빠"
  for (const m of txt.matchAll(/^\s*[<〈‹←]\s*([가-힣A-Za-z][^\n<>\d]{1,14})\s*$/gm)) who(m[1]);
  // 녹취록: 같은 말이 줄 앞에서 쌍점과 함께 두 번 넘게 나온다
  const lead = new Map(); for (const m of txt.matchAll(/^\s*([가-힣A-Za-z][가-힣A-Za-z ]{1,9}?)\s*[:：]\s*\S/gm)) lead.set(m[1], (lead.get(m[1]) || 0) + 1);
  for (const [n, c] of lead) if (c > 1 && !W.common(n) && !/일시|장소|주소|번호|금액|내용|날짜|성명|전화|제목|첨부|비고/.test(n)) who(n);
  // 서명란: "홍길동 (인)", "홍 길 동 (서명)"
  for (const m of txt.matchAll(/([가-힣](?:[ \t]?[가-힣]){1,4})[ \t]*[(（]\s*(?:인|印|서명|날인|서명\s*또는\s*(?:날인|인))\s*[)）]/g)) {
    const raw = m[1].trim(), ws = raw.split(/[ \t]+/), n = ws.every(w => w.length === 1) ? ws.join('') : ws.length > 1 && ws.slice(-3).every(w => w.length === 1) ? ws.slice(-3).join('') : ws[ws.length - 1].length > 1 ? ws[ws.length - 1] : ws.slice(-2).join('');
    if (n.length > 1 && n.length < 6 && !/^(?:서명|날인|성명|대표|대표자|대표이사|본인|귀하|이름|임대인|임차인|매도인|매수인|채권자|채무자|차용인|보증인|연대보증인|간인|직인|사용인감|법인인감)$/.test(n)) add(n, '관련인');
  }
  // 이름 칸 뒤의 말: 보통 낱말과 같아도 이름으로 본다
  for (const m of txt.matchAll(/(?<![가-힣])(?:성\s*명|예금주|입금자|송금인|받는\s*분|보내는\s*분|보낸\s*분|받은\s*분|환자명|고객명|작성자|속기사|차용인|대여인|보증인|연대보증인|위임인|수임인)\s*[:：]?\s*([가-힣](?:[ \t][가-힣]){1,3}(?![가-힣])|[가-힣]{2,4})(?=\s*(?:$|\n|[(（,]|성별|생년|주민|전화|연락|면허|계좌|님|귀하))/gm)) { const n = squash(m[1]); if (SUR.includes(n[0]) && !KIN.test(n) && !/(?:인|자|번호|성별|주소|전화|은행)$/.test(n)) add(n, '관련인'); }
  // 한 사람 몫의 칸: 어떤 말이 적혀 있어도 이름이나 상호로 본다
  const SKIP = /^(?:성명|이름|주소|전화|연락처|번호|생년월일|주민|등록|성별|관계|구분|내용|금액|은행|계좌|날짜|일시|제목|본인|배우자|자녀|부|모|부모|없음|미상|불명|동일|위와|상동|기타|해당|진술|서명|날인|대리|과장|부장|대표|사원|직원|참조|회사|담당자?|및|또는|통장|메모)/;
  for (const m of txt.matchAll(/(?<![가-힣])(?:(?:받는|보내는)\s?분\s?통장\s?표시(?:내용)?|보내는\s?(?:분|사람)|보낸\s?(?:분|사람|이)|받는\s?(?:분|사람|이)|받은\s?(?:분|사람)|통화\s?상대방?|통화자|상대방\s?성명|세대주(?:\s?성명)?|참조|담당자|작성자|신고자|운전자|차주|계약자|피보험자|수익자|목격자|진술자|환자|보호자|입금자명?|송금인|수취인|예금주|대화\s?상대|사업체명|회사명|상호명?|업체명)\s*(?:\([^)\n]{1,6}\))?\s*[:：]?[ \t]*["'“]?([가-힣A-Za-z]{2,12})(?=["'”]?\s*(?:$|\n|[<(,]|[\d\[]|출금|입금|계좌|전화|연락|성별|생년|주민|님|씨|진술|메모))/gm)) if (!SKIP.test(m[1]) && !KIN.test(m[1]) && !ROLE.has(m[1]) && !/(?:는|은|을|를|에게|에서|으로)$/.test(m[1])) add(m[1], /사업체|회사|상호|업체/.test(m[0]) ? '상호' : '관련인');
  for (const m of txt.matchAll(/(?<![가-힣])([가-힣A-Za-z0-9]{2,15})\s*\(\s*이하\s*["'“‘「]/g)) if (!ROLE.has(m[1]) && !SKIP.test(m[1]) && !/계약|법률|약관|부동산|물건|토지|건물|목적물/.test(m[1])) add(m[1], W.person(m[1]) ? '관련인' : '상호');
  for (const m of txt.matchAll(/^\s*([가-힣][가-힣 ]{1,9}?)\s*(?:드림|올림|배상|拜上)\s*$/gm)) { const n = m[1].trim(); if (!SKIP.test(n) && !ROLE.has(n)) add(n, '관련인'); }
  for (const m of txt.matchAll(/(?<![가-힣])(?:직원|종업원|목격자|운전자|친구|사촌|이웃|동료|손님|아르바이트생|알바생)\s+([가-힣]{2,4})(?=\s*(?:진술|[:：(]|에게|한테|씨|님))/g)) if (!ROLE.has(m[1]) && !SKIP.test(m[1]) && !KIN.test(m[1])) add(m[1], '관련인');
  for (const m of txt.matchAll(/(?<![가-힣A-Za-z])(?!(?:의류|식품|수산|농산|건축|종합|해외|국내|일반|대형|온라인|중고|토목|반도체|동네|인근|근처|전문|재활|개인|공인중개사?)(?:테크|유통|무역|물류|상회|상사|산업|건설|전자|식품|포차|빵집|공방|부동산|컴퍼니))([가-힣A-Za-z]{2,8}(?:테크|유통|무역|물류|상회|상사|산업|건설|전자|식품|포차|빵집|공방|부동산|컴퍼니))(?![가-힣]{3})/g)) if (!W.noun(m[1])) add(m[1], '상호');
  // 상호 칸
  for (const m of txt.matchAll(/(?<![가-힣])(?:상호|상호명|업체명|가맹점|가맹점명|매장명|판매처|장소)\s*[:：]?\s*(?:[가-힣]{1,4}[시군구]\s+)?([가-힣A-Za-z0-9]{2,15})(?=\s|$|[,()])/gm)) if (!W.common(m[1]) && !/^(?:사업자|대표자?|주소|전화|번호)/.test(m[1])) add(m[1], '상호');
  // 거래내역: 날짜와 금액이 함께 있는 줄의 적요
  for (const l of txt.split('\n')) if (/^\s*(?:\d{4}|\d{2})\s*[./-]\s*\d{1,2}\s*[./-]\s*\d{1,2}/.test(l) && /\d{1,3}(?:,\d{3})+/.test(l)) for (const m of l.matchAll(/(?<![가-힣])[가-힣]{2,8}(?![가-힣])/g)) { const n = m[0]; if (!W.common(n) && !W.known(n) || W.person(n)?.[1] === 2 || !W.common(n) && /이$/.test(n) && !W.noun(n)) if (!/(?:은행|이체|카드|출금|입금|모바일|뱅킹|페이|보험|통신|요금|관리비|이자|급여|월급|편의점|마트|전기|가스|수도)$/.test(n)) add(n, /^.{2,4}$/.test(n) ? '관련인' : '상호'); }
  // 부르는 말: "김실장", "박대리", "수경이한테"
  for (const m of txt.matchAll(new RegExp(`(?<![가-힣])([${SUR}](?:실장|부장|과장|차장|대리|팀장|소장|사장|원장|상무|전무|반장|주임|계장|대표|선생|교수|기사|집사|여사|프로|쌤))(?=님|이|가|은|는|을|를|한테|에게|의|와|과|도|[\\s,.!?\\]:)]|$)`, 'g'))) if (!W.nounOrWord(m[1]) || /실장|부장|대리|팀장|상무|전무/.test(m[1]) && !/^(?:이사장|고대리|조대리)$/.test(m[1])) add(m[1], '관련인');
  // "가람이가", "수경이한테도": 받침 뒤에 '이'가 붙은 부르는 이름
  for (const m of txt.matchAll(/(?<![가-힣])([가-힣]([가-힣]))이(한테|랑|에게|네|가|는|도|를|야)(?:도|는|만)?(?![가-힣])/g)) if ((m[2].charCodeAt(0) - 0xAC00) % 28 && !W.common(m[1] + '이') && !ROLE.has(m[1]) && !/없$|있$|같$/.test(m[1]) && (!/랑|도|야/.test(m[3]) || W.given(m[1]) === 2)) add(m[1], '관련인');
  for (const m of txt.matchAll(/(?<![가-힣])([가-힣]{2})(?:가|는|를|이는|이가)(?=\s)/g)) if (W.given(m[1]) === 2 && !W.common(m[1]) && !ROLE.has(m[1]) && !KIN.test(m[1])) add(m[1], '관련인');
  for (const m of txt.matchAll(/(?<![가-힣])([가-힣]{2,4})(?=\s?씨(?:가|는|를|의|도|와|한테|에게|랑)?(?![가-힣]))/g)) if (!KIN.test(m[1]) && !/^(?:아저|아가|날|글|말|불)$/.test(m[1]) && !W.strip(m[1]).match(/아저|아가/)) who(m[1], '관련인');
  for (const m of txt.matchAll(/(?<![가-힣])([가-힣]{2})(?:랑|한테|에게)(?:도|는|만)?(?![가-힣])/g)) if (W.given(m[1]) === 2 && !KIN.test(m[1]) && !ROLE.has(m[1])) add(m[1], '관련인');
  for (const m of txt.matchAll(/(?<![A-Za-z0-9])(?:인스타(?:그램)?|카톡|카카오톡|텔레그램|라인|페이스북|아이디|ID|닉네임)\s*(?:아이디|ID|계정)?\s*(?:은|는|:|：)?\s*@?([A-Za-z][\w.]{3,24})/g)) add(m[1], '계정');
}
export function findNames(paras, extra = '', typed = new Map(), evid = false) {
  const map = new Map(typed), cnt = {}; for (const l of typed.values()) { const m = l.match(/^(.*?)(\d+)$/); cnt[m[1]] = Math.max(cnt[m[1]] || 0, +m[2]); }
  const add = (n, role) => { n = n.trim(); if (/^[가-힣]{2}이$/.test(n) && [...map.keys()].some(k => /^[가-힣]{3,4}$/.test(k) && k.endsWith(n.slice(0, 2)))) return; if (/^원(?:이요|이고|이며|이라|이었|인데|정도|이에|이야)/.test(n)) return; if ([...typed.keys()].some(k => n.startsWith(k) && W.JOSA.test(n.slice(k.length)))) return; if (W.hasWords() && /^[가-힣]{4,5}$/.test(n) && role !== '가림') { const p = W.person(n); if (p && p[0].length < n.length && !W.TWO.some(t => n.startsWith(t) && p[0].length < 4 && W.given(n.slice(2)))) n = p[0]; } if (!n || map.has(n) || STOP.has(n) || /(시장|군수|구청장|청장|도지사|교육장|교육감|장관|총장|위원장)$/.test(n)) return; cnt[role] = (cnt[role] || 0) + 1; map.set(n, `${role}${cnt[role]}`); };
  const txt = paras.map(p => p.t.replace(/\[(?:PDF )?p\.[^\]]*\]\s*/g, '')).join('\n');
  const end = txt.search(/(?:^|\n)\s*주\s*문\s*(?:\n|$)/);
  const start = txt.search(/위\s*사건에|다음과\s*같이|청\s*구\s*취\s*지|고\s*소\s*취\s*지|신\s*청\s*취\s*지/);
  const head = txt.slice(0, end > 0 ? end : start > 0 ? Math.min(start, 3000) : 2000);
  const role = /(피\s*고\s*소\s*인|피\s*고\s*인|원\s*고|피\s*고|채\s*권\s*자|채\s*무\s*자|신\s*청\s*인|피\s*신\s*청\s*인|피\s*청\s*구\s*인|청\s*구\s*인|보조참가인|고\s*소\s*인|피\s*의\s*자|사\s*건\s*본\s*인|피\s*해\s*학\s*생|가\s*해\s*학\s*생|관\s*련\s*학\s*생|보\s*호\s*자|항\s*소\s*인|피\s*항\s*소\s*인|상\s*대\s*방|피\s*상\s*속\s*인)(?:\s*\([^)]*\))?(?:\s*[,겸]?\s*(?:피?항소인|피?상고인|반소(?:원고|피고)))*/g;
  const ms = [...head.matchAll(role)];
  const add0 = add; const headAdd = (n, r) => { if (n.length === 4 && W.hasWords() && W.common(n.slice(0, 2)) && W.common(n.slice(2)) && !W.TWO.some(t => n.startsWith(t)) || !SUR.includes(n[0]) && (W.hasWords() ? W.noun(n) : true) || /(?:법원|판결|결정)$/.test(n) || isOrg(n)) return; add0(n, r); };
  ms.forEach((m, i) => {
    const r = squash(m[1]), seg = head.slice(m.index + m[0].length, ms[i + 1] ? ms[i + 1].index : head.length).split(/소\s*송\s*대\s*리\s*인|변\s*호\s*인|변\s*론\s*종\s*결|검\s*사|판\s*결\s*선\s*고|제\s*1\s*심\s*판\s*결/)[0];
    for (const c of seg.matchAll(/(?:주식회사|유한회사)\s+([가-힣A-Za-z0-9]{2,20})|([가-힣A-Za-z0-9]{2,20})\s+(?:주식회사|유한회사)/g)) if (!STOP.has(c[1] || c[2])) add(c[1] || c[2], r + '회사');
    for (const c of seg.matchAll(new RegExp(`(?:^|\\n)\\s*(?:\\d{1,2}\\s*\\.\\s*)?([${W.SUR}](?:[ \\t]?[가-힣]){1,3})(?=\\s*(?:\\n|$|\\(|,|\\d))`, 'g'))) headAdd(squash(c[1]), r);
    // 한 줄에 여러 명: "1. 김가영 2. 박나래", "최다솜, 정라온 외 2명"
    const one = `[${W.SUR}](?:[ \\t]?[가-힣]){1,3}`, many = new RegExp(`^\\s*(?:\\d{1,2}\\s*\\.\\s*)?${one}(?:\\s*(?:,|·|및|\\s\\d{1,2}\\s*\\.)\\s*${one})+(?:\\s*외\\s*\\d+\\s*(?:명|인)?)?\\s*$`);
    for (const line of seg.split('\n')) if (many.test(line)) line.replace(/\s*외\s*\d+\s*(?:명|인)?\s*$/, '').split(/,|·|\s및\s|\d{1,2}\s*\./).map(squash).filter(n => n.length > 1 && n.length < 5).forEach(n => headAdd(n, r));
    // 외국인 이름이나 상호: 줄 전체가 "피고 ○○○"인 경우
    if (/(?:^|\n)\s*$/.test(head.slice(0, m.index))) {
      const c = seg.match(/^[ \t:]+(?:\d{1,2}\s*\.\s*)?([A-Za-z][A-Za-z.'\- ]{2,40}|[가-힣A-Za-z0-9]{2,15})\s*(?:\([^)\n]*\)?\s*)?(?:\n|$)/);
      if (c && !map.has(c[1].trim()) && !/^(?:주식회사|유한회사|대한민국|[가-힣]{2,4}(?:특별시|광역시|도|시|군|구))$|(?:의|은|는|을|를)$/.test(c[1].trim())) add(c[1], r);
    }
    for (const c of seg.matchAll(/(?:대표이사|사내이사|대표자|이사장|법정대리인(?:\s*친권자)?(?:\s*[부모])?)\s+([가-힣]{2,4})(?=\s|,|$)/g)) add(c[1], '대표자');
  });
  for (const c of txt.matchAll(/변\s*호\s*사\s+([가-힣]{2,4}(?:\s*,\s*[가-힣]{2,4})*)(?=\s|$|[,.()은는이가의])/g))
    for (const n of c[1].split(/\s*,\s*/)) if (n.length === 3 && SUR.includes(n[0]) && !/[을를은는의]$/.test(n)) add(n, '변호사');
  for (const c of txt.matchAll(new RegExp(`(?:소외|소외인|증인|피해자|공소외|공소외인|참고인|망)\\s+([${SUR}][가-힣][가-힣])(?=[\\s,.(은는이가의을를과와에])`, 'g')))
    if (!/[을를는과와의]$/.test(c[1]) && !STOP.has(c[1].slice(0, 2))) add(c[1], '관련인');
  for (const c of txt.matchAll(new RegExp(`(피해학생|가해학생|관련학생|목격학생|신고학생|학생|보호자|담임교사|담임|교사|사건본인)(?:의|인)?\\s+([${SUR}][가-힣][가-힣])(?=[\\s,.(은는이가의을를과와에도]|$)`, 'g')))
    if (!/[을를는과와의도]$/.test(c[2]) && !STOP.has(c[2].slice(0, 2)) && !NOTNAME.has(c[2])) add(c[2], c[1]);
  extra.split(/[,\n]/).map(s => s.trim()).filter(s => s.length > 1).forEach(n => { if (!map.has(n)) { cnt['가림'] = (cnt['가림'] || 0) + 1; map.set(n, `가림${cnt['가림']}`); } });
  // 증거의 별명은 보통 낱말과 같을 때가 많아 거르지 않고 넣는다
  if (evid && W.hasWords()) evidNames(txt, (n, l) => { if (map.has(n) || [...map.keys()].some(k => n.startsWith(k) && W.JOSA.test(n.slice(k.length)))) return; cnt[l] = (cnt[l] || 0) + 1; map.set(n, l + cnt[l]); }, map);
  if (W.hasWords()) moreNames(txt, map, add);
  for (const [n, l] of [...map]) if (/^[가-힣]{2,4}$/.test(n)) for (const m of txt.matchAll(new RegExp(`${n}\\s*[(（]\\s*([\\u4e00-\\u9fff](?:\\s?[\\u4e00-\\u9fff]){1,3})\\s*[)）]`, 'g'))) if (!map.has(m[1])) map.set(m[1], l);
  return map;
}
const TAGS = '성명|이름|보호자|학생|수신인|발신인|수신|발신|받는 사람|보내는 사람|예금주|작성자|진술자|진술인|참석자|담당자|임대인|임차인|매도인|매수인|대표자|대표|대리인|신고자|목격자|입회인|증인|통지인|최고인|위임인|수임인|채권자|채무자';
const LAW = '소송수행자|담당변호사|변호사|재판장|판사|대법관|검사|검찰수사관|사법경찰관|사법경찰리|법무사|세무사|공증인';
// 낱말 사전으로 이름을 더 찾는다
function moreNames(txt, map, add) {
  const ok = n => /^[가-힣]{2,5}$/.test(n) && !W.nounOrWord(n) && !NOTNAME.has(n) && !STOP.has(n) && !map.has(n);
  const role = r => /변호사/.test(r) ? '변호사' : /판사|재판장|대법관/.test(r) ? '판사' : /검사|검찰/.test(r) ? '검사' : /보호자|학생/.test(r) ? r.match(/보호자|학생/)[0] : '관련인';
  // "이름: 홍길동, 김철수"
  for (const m of txt.matchAll(new RegExp(`(?<![가-힣])(${TAGS})(?:의)?\\s*(?:이름|성명)?\\s*[:：]\\s*([^\\n]{2,60})`, 'g')))
    for (const c of m[2].split(/[,、·\/]|\s및\s/)) { const n = (c.trim().match(/^[가-힣]{2,5}(?=\s*(?:$|[(\d]|귀하|님|씨))/) || [])[0]; if (n && ok(n) && (SUR.includes(n[0]))) add(n, role(m[1])); else if (!n) continue; }
  // 변호사·판사 이름이 이어지는 줄
  const lines = txt.split('\n'); let on = '';
  for (const l of lines) {
    const m = l.match(new RegExp(`(?:^|[\\s,(】])(${LAW})\\s*[:：]?\\s+([가-힣(),·\\s]+)$`)), only = on && /^\s*[가-힣](?:\s?[가-힣]){1,3}\s*(?:\([^)]*\))?\s*$/.test(l) && l;
    if (!m && !only) { if (!/^\s*(?:담당)?변호사\s*$/.test(l)) on = ''; else on = '변호사'; continue; }
    if (m) on = role(m[1]);
    const ns = (m ? m[2].replace(/\([^)]*\)/g, ' ') : squash(l.replace(/\([^)]*\)/g, ''))).split(/[\s,·]+/).filter(Boolean);
    if (ns.length && ns.every(n => n.length < 5 && SUR.includes(n[0])) || /재판장/.test(l)) for (const n of ns) if (n.length > 1 && n.length < 5 && SUR.includes(n[0]) && (ok(n) || (n.length === 3 && W.given(n.slice(1)) && !map.has(n) && !STOP.has(n) && !NOTNAME.has(n)))) add(n, on);
  }
  for (const m of txt.matchAll(/(?<![가-힣])(재판장|판사|변호사|검사|법무사|공증인)\s+([가-힣]{3})(?=\s*(?:$|\n|,|\(|(?:재판장|판사|변호사|검사)\s))/g)) if (SUR.includes(m[2][0]) && ok(m[2]) && W.given(m[2].slice(1))) add(m[2], role(m[1]));
  // 본문 전체
  for (const m of txt.matchAll(/(?<![가-힣])[가-힣]{3,}/g)) {
    const p = W.person(m[0]); if (!p || p[1] < 2 || map.has(p[0]) || NOTNAME.has(p[0]) || STOP.has(p[0])) continue;
    const a = txt.slice(0, m.index).match(/(보호자|학생|담임|교사|판사|검사)\s*$/); add(p[0], a ? a[1] : '관련인');
  }
  for (const m of txt.matchAll(/(?:가명|본명|별명|일명|개명 전|개명 후|개명전|개명후)(?:(?:은|는)\s+|\s*[:：]\s*|\s*)['‘"“]?([가-힣]{2,5})(?=\s*[)\],'’"”]|으로|로|이라|라|에서|에게)/g)) { const n = W.strip(m[1]); if (!STOP.has(n) && !/^(?:으로|이라)/.test(n)) add(n, '관련인'); }
  // 상호: ㈜가나다, 가나다㈜, '가나다'라는 상호
  const firm = n => { if (n.length > 1 && !W.nounOrWord(n) && !STOP.has(n) && !/^(?:이하|위|본|같은)|회사\d*$/.test(n) && ![...map.keys()].some(k => k === n)) add(n, '상호'); };
  for (const m of txt.matchAll(/(?:주식회사|유한회사|합자회사|㈜|\(주\)|\(유\))\s?([가-힣A-Za-z0-9&]{2,20})/g)) firm(/^[가-힣]+$/.test(m[1]) ? trimFirm(m[1]) : m[1].replace(/(?<=[A-Za-z0-9])[가-힣]{1,2}$/, ''));
  for (const m of txt.matchAll(/(?<![가-힣A-Za-z0-9])([가-힣A-Za-z0-9&]{2,20})(?:\s?(?:주식회사|유한회사|합자회사)|㈜|\(주\)|\(유\))/g)) if (!W.known(m[1]) || /(?:㈜|\))$/.test(m[0]) || m[1].length > 3 && /^\s*(?:[(（,.\n]|$|대표|[은는이가을를의와과](?=[\s,.]))/.test(txt.slice(m.index + m[0].length)) || /(?:건설|산업|상사|물산|개발|전자|테크|에너지|시스템|솔루션|컴퍼니|그룹|푸드|유통|엔지니어링|홀딩스|로지스|네트웍스|디자인|투자|자산|금융|캐피탈|저축은행)$/.test(m[1])) firm(m[1]);
  for (const m of txt.matchAll(/['‘"“]([가-힣A-Za-z0-9&][가-힣A-Za-z0-9& ]{1,19})['’"”](?=\s*(?:\([^)\n]*\)\s*)?(?:이?라는|이란)\s*(?:상호|간판|상표|이름|명칭|식당|업체|카페|가게|매장|점포|브랜드))|(?:상호|상호명|업체명|매장명|요양기관|중개사무소|음식점|식당|카페|학원|병원|점포|업소|가게|매장|주점|업체)\s*[:：]?\s*['‘"“]([가-힣A-Za-z0-9&][가-힣A-Za-z0-9& ]{1,19})['’"”]/g)) add((m[1] || m[2]).trim(), '상호');
  // 성을 뺀 이름: "예진이는", "예진 엄마"
  for (const [g, x] of callNames(txt, map)) if (x.sure) x.l ? map.set(g, x.l) : add(g, '가림');
}
// 아는 이름에서 성을 뺀 말을 글에서 찾는다. sure: 묻지 않고 가려도 되는 것. l이 비면 같은 이름을 쓰는 사람이 둘이라 누구인지 모르는 것
const KINW = '(?:엄마|아빠|어머니|아버지|모친|부친|할머니|할아버지|오빠|언니|누나|형|동생|선배|후배)', PARTYL = /^(?:원고|피고|피고인|채권자|채무자|신청인|피신청인|청구인|고소인|피고소인|피의자|의뢰인|상대방|가족|증인|사건본인|피해학생|가해학생|관련학생|학생|보호자)\d+(?:-\d+)?$/;
export function callNames(text, names) {
  const out = new Map(), pre = '(?<![가-힣])', J = '은|는|이|가|을|를|의|와|과|도|만|네|맘|야|아|에게|에게서|한테|한테서|께서|랑|하고';
  for (const [n, l] of names) {
    if (!/^[가-힣]{2,4}$/.test(n) || /회사|상호|기관/.test(l) || isId(n) || !SUR.includes(n[0])) continue;
    if (n.length === 2) { // 외자 이름: 김솔 → 솔이가
      const g = n[1] + '이'; if (!PARTYL.test(l) || names.has(g) || out.has(g) || STOP.has(g)) continue;
      if (new RegExp(`${pre}${g}(?=(?:는|가|를|와|도|랑|네|의|야|한테|에게)(?![가-힣]))`).test(text)) out.set(g, { l, sure: !W.nounOrWord(n[1]) && !W.nounOrWord(g), of: n }); continue;
    }
    const g = n.slice(-2); if (names.has(g) || STOP.has(g)) continue; const sure0 = W.given(g) || CALL.has(g) || PARTYL.test(l);
    if (out.has(g)) { if (out.get(g).l !== l) out.get(g).l = ''; continue; }
    const strict = new RegExp(`${pre}${g}(?:이(?:는|가|를|와|도|랑|네|만|한테|에게|에게서|한테서|하고)|이?\\s?${KINW}(?:${J})?|맘|에게서?|한테서?|\\s?(?:씨|양|군)(?:${J})?)(?![가-힣])`).test(text), loose = new RegExp(`${pre}${g}(?:이?(?:${J}))?(?![가-힣])`).test(text);
    if (!sure0 && !(strict && !W.nounOrWord(g))) continue;
    if (strict && !/^(?:우리|나라|사회|모두|상대|자신|본인|회사)$/.test(g) || loose && (!W.nounOrWord(g) || CALL.has(g))) out.set(g, { l, sure: true, of: n }); else if (loose) out.set(g, { l, sure: false, of: n });
  }
  return out;
}
const trimFirm = w => { for (const j of ['에게서', '으로부터', '로부터', '에서', '에게', '으로', '이라', '은', '는', '이', '가', '을', '를', '의', '와', '과', '도', '에', '로']) if (w.endsWith(j) && w.length - j.length > 2) return w.slice(0, -j.length); return w; };
// 자동으로 가리기에는 불확실하지만 이름일 수 있는 말. 사람이 고르게 보여 준다.
const NOTNAME = new Set('맘이 임차인 임대인 채권자 채무자 신청인 고소인 도급인 양수인 양도인 위임인 소유자 공무원 이용자 소비자 인수인 임직원 조합원 구매자 보증인 지배인 변호인 전문가 노동자 방문자 명의자 이사회 주주들 이웃들 유가족 차주들 공소외 주민들 이행자 제삼자 연대보 선정자 강제로 이사장 이사들 전득자 신탁자 수탁자 문의자 주택의 오로지 이러한 전혀는'.split(' '));
export function suspects(text, names = new Map()) {
  const found = new Map(), N = `([${SUR}][가-힣]{2})`;
  const put = (n, i) => {
    if (NOTNAME.has(n) || STOP.has(n) || /[을를은는의]$|습니$/.test(n)) return;
    const o = found.get(n) || { n, count: text.split(n).length - 1, ctx: text.slice(Math.max(0, i - 12), i + n.length + 14).replace(/\s+/g, ' ') }; found.set(n, o);
  };
  const A = new RegExp(`(?<![가-힣])(?:대표|이사|감사|부장|과장|차장|대리|팀장|실장|소장|사장|회장|원장|교수|기사|직원|배우자|처|남편|아들|딸|부친|모친|동생|형|누나|언니|자녀|중개사|공인중개사|매도인|매수인|임차인|임대인|소유자|명의자|세입자|연대보증인|보증인|상속인|의뢰인|목격자|참고인|증인|피해자|관련인|망|소외|직원인|감정인|성명|공범|공동피고인|중개인|중개보조원|친구|지인|동료|이웃|동거인|며느리|사위|장인|장모|시어머니|시아버지|할머니|할아버지|외삼촌|삼촌|이모|고모|조카|간호사|의사|경찰관|경위|경사|경장|순경|수사관|조사관|점장|매니저|반장|아동|원아|학부모)\\s*:?\\s+${N}(?=[은는이가을를의와과에도,.()\\s]|$)`, 'g');
  const B = new RegExp(`(?<![가-힣])${N}(?=\\s?씨(?:[\\s은는이가을를의,.]|$)|에게[\\s,]|(?:의|이|가)?\\s(?:진술|증언|명의|계좌|자필|서명|작성)|\\s?\\((?:이하|남|여|\\d))`, 'g');
  for (const re of [A, B]) for (const m of text.matchAll(re)) put(m[1], m.index + m[0].indexOf(m[1]));
  for (const m of text.matchAll(/(?:주식회사|유한회사|㈜|\(주\))\s?([가-힣A-Za-z0-9]{2,12}?)(?=(?:은|는|이|가|을|를|의|와|과|에|로)?[\s,.()]|$)/g)) if (!/회사\d+$|^가림/.test(m[1])) put2(m);
  function put2(m) { const n = m[1]; if (!found.has(n)) found.set(n, { n, count: text.split(n).length - 1, ctx: text.slice(Math.max(0, m.index - 6), m.index + m[0].length + 10).replace(/\s+/g, ' ') }); }
  // 상호, 건물, 기관 이름
  for (const m of text.matchAll(/(?<![가-힣])(?!(?:이|그|본|위|해당|같은|다른|동네|인근|종합|대학|개인|상가|공인중개)(?:상사|건설|산업|아파트|빌라|오피스텔|병원|의원|약국|학원|유치원|어린이집|교회|부동산|마트|식당))([가-힣A-Za-z0-9]{2,10}(?:상사|건설|산업|물산|개발|전자|아파트|빌라|오피스텔|병원|의원|약국|학원|유치원|어린이집|교회|부동산|마트|식당))(?=[은는이가을를의와과에로도,.()\s]|$)/g)) put2(m);
  // 로마자 이름
  for (const m of text.matchAll(/(?<![A-Za-z])([A-Z][a-z]+(?:[ ][A-Z][a-z]+){1,3})(?![A-Za-z])/g)) put2(m);
  if (!W.hasWords()) return [...found.values()].sort((a, b) => b.count - a.count).slice(0, 60);
  for (const [n, o] of found) { if (W.nounOrWord(n) && !W.alsoName(n) || /^(?:이하|위|본)\s|가림/.test(n) || LABEL.test(n)) found.delete(n); else o.k = 1; }
  const seen = (n, i, k) => { if (n.length < 2 || STOP.has(n) || NOTNAME.has(n) || found.has(n) || LABEL.test(n) || /습니다?$/.test(n)) return; found.set(n, { n, k, count: text.split(n).length - 1, ctx: text.slice(Math.max(0, i - 12), i + n.length + 14).replace(/\s+/g, ' ') }); };
  const PAIR = n => n.length === 4 && W.common(n.slice(0, 2)) && W.common(n.slice(2));
  const TITLE = /(?:개명 전|개명 후|본명|가명|별명|일명|대표|이사|감사|부장|과장|차장|대리|팀장|실장|소장|사장|회장|원장|교수|기사|직원|배우자|처|남편|아들|딸|부친|모친|부|모|동생|형|누나|언니|자녀|중개사|매도인|매수인|임차인|임대인|소유자|보증인|상속인|목격자|참고인|증인|피해자|고소인|피고소인|피의자|피고인|망|소외|공소외|공범|아내|남편|부인|언니|오빠|여동생|남동생|처남|처제|시누이|손자|손녀|집사|목사|권사|장로|주치의|당직의|이사장|친구|지인|동료|이웃|며느리|사위|시어머니|시누이|할머니|이모|고모|조카|의사|경위|경사|수사관|조사관|점장|반장|학생|교사|담임|선생님|주무관|세무사|법무사|회계사|감정인|통역인|간호사|담당자|계장|주임|조합원|입주민|세입자|변호인|변호사|판사|검사|소송수행자|통역|트레이너|강사|코치|감독관|요양보호사|상담사|장학사|간병인|경비원|요리사|배송기사|회계담당|담당|박사|교감|교장|전담사|전담공무원)\s*$/;
  let end = -9;
  for (const m of text.matchAll(/(?<![가-힣])[가-힣]{2,}/g)) {
    const w = m[0], next = m.index === end + 1 && text[end] === ' ', after = text.slice(m.index + w.length, m.index + w.length + 8), before = text.slice(Math.max(0, m.index - 12), m.index); if (/^\d|^\s?가림\]/.test(after) || /\[[^\]]*$/.test(before) || JOSA.test(w) && /[\d\]'’"”)A-Za-z㈜]$/.test(before)) continue;
    const p = W.person(w), near = TITLE.test(before) && !/^(?:등|외|및|측|겸)/.test(w) || /(?:관련인|원고|피고|피고인|학생|보호자)\d+\s*(?:,|·|및|와|과)\s*$/.test(before) || /^\s?(?:씨|님|군|양)(?![가-힣])|^\s?\((?:여|남|\d)/.test(after);
    // 두 낱말로 된 외국 이름: "원고 모하메드 살라는"
    const q = W.strip(w), role = /(?:^|[\s(])(?:원고|피고|피고인|청구인|신청인|상대방|통역인|증인|피해자|고소인)\s+$/.test(before);
    if ((next || role && !p) && !/^(?:등|외|및|측|하|되|이|그|본|위|각)/.test(w) && !W.common(q) && !W.common(w) && !PAIR(q) && (q === w || JOSA.test(w.slice(q.length))) && (role ? W.proper(q) && !/(?:시|도|구|군|동)$/.test(q) || !W.known(w) : !/[하되다며면서로게지]$/.test(q))) { seen(q, m.index, 1); if (q === w) end = m.index + w.length; continue; }
    if (p && p[3] && !near && /(?:시|도|구|군|동|읍|면|리|역|산|강)$/.test(p[0])) continue;
    if (p && (p[1] === 2 || near || !p[3])) seen(p[0], m.index, p[1] === 2 || near ? 1 : 3);
    else if (!W.known(w)) { const n = W.strip(w); if (!W.known(n)) seen(n, m.index, near || (n.length === 2 && SUR.includes(n[0])) ? 1 : 3); }
    else if (near && w.length < 8) { const n = w.length === 3 && SUR.includes(w[0]) && W.given(w.slice(1)) === 2 ? w : W.strip(w), g = SUR.includes(n[0]) && n.length === 3 ? W.given(n.slice(1)) : 0; if (n.length > 1 && (W.proper(n) && !/(?:시|도|구|군|동|읍|면|리)$/.test(n) || g === 2 || n.length < 5 && !W.common(n) && !PAIR(n) && (!W.noun(n) && !/[하되다며면서로]$/.test(n) || /^\s*[(,]/.test(after)))) seen(n, m.index, 1); }
    else if (/^(?:[가-힣]{2,})$/.test(w) && /(?:관련인|피고|원고|상호|가림[A-Z]?)\d+(?:-\d+)?\s$/.test(before) && w.length > 2 && !/^(?:등|외|및|측|하|되)/.test(w) && !W.common(W.strip(w)) && !PAIR(W.strip(w)) && JOSA.test(w.slice(W.strip(w).length)) && !/[하되다며면서로게지]$/.test(W.strip(w))) seen(W.strip(w), m.index, 1);
  }
  for (const [n, l] of [...names, ...[...found.values()].filter(x => x.k === 1 || W.given(x.n.slice(1))).map(x => [x.n, ''])]) { const g = /^[가-힣]{3}$/.test(n) && !isId(n) && !/상호|회사/.test(l) && n.slice(1); if (g && !names.has(g)) { const m = text.match(new RegExp(`(?<![가-힣])${g}(?=(?:이?[은는이가을를의와과도야아]|이?에게|이?한테|이?랑)(?![가-힣]))`)); if (m) { const had = found.has(g); seen(g, m.index, 1); if (!had && found.has(g)) found.get(g).why = `"${n}"에서 성을 뺀 이름일 수 있는 말`; } } }
  for (const m of text.matchAll(/['‘"“]([가-힣A-Za-z0-9 ]{2,10})['’"”]\s*(?:이?라는|이?란)\s*(?:분|사람|자|이름|별명|닉네임|아이디|여성|남성|여자|남자|직원|손님|고객|업체|곳|회사|친구)/g)) seen(m[1].trim(), m.index, 1);
  // 따옴표 안의 짧은 말, 남은 긴 번호, 로마자
  for (const m of text.matchAll(/['‘"“]([가-힣A-Za-z0-9& ]{2,14})['’"”](?!\s*(?:이?라\s*(?:한다|합니다|함|고\s*(?:한다|합니다|함))))/g)) { const q = m[1].trim(); if (!/\s.*\s/.test(q) && !q.split(/\s/).every(x => (q.includes(' ') ? W.known(x) : W.noun(x)) || !/[가-힣]/.test(x) && x.length < 3)) seen(q, m.index, 2); }
  for (const m of text.matchAll(/(?<![\d,.A-Za-z가-힣-])\d{5,}(?:-\d+)*(?!\d|,\d|\s*(?:원|주|㎡|평|명|달러|엔|년))/g)) seen(m[0], m.index, 2);
  for (const m of text.matchAll(/(?<![A-Za-z0-9@._-])[A-Za-z][A-Za-z0-9._-]{2,}(?:\s[A-Z][A-Za-z.-]+)*/g)) if (!COMMON_EN.test(m[0])) seen(m[0].replace(/[._-]+$/, ''), m.index, 2);
  return [...found.values()].sort((a, b) => (a.k || 1) - (b.k || 1) || b.count - a.count).slice(0, 150);
}
const LABEL = /^(?:원고|피고인|피고|채권자|채무자|신청인|피신청인|청구인|고소인|피고소인|피의자|항소인|피항소인|보조참가인|상대방|피상속인|사건본인|피해학생|가해학생|관련학생|목격학생|신고학생|학생|보호자|담임교사|담임|교사|대표자|관련인|대화자|계정|의뢰인|가족|증인|회사|기관|번호|변호사|판사|검사|소송수행자|상호|사건번호|가림[A-Z]?)(?:회사)?(?:\d+(?:-\d+)?)?$/;
const COMMON_EN = /^(?:p\.\d+|SKT|KT|LGU|LTE|Web|WEB|web|Wi-?Fi|[A-TV-Z]\d{2}(?:\.\d+)?|CCTV|SNS|PDF|USB|DNA|LED|CPU|CEO|CFO|ATM|ARS|SMS|MMS|LMS|KTX|SRT|TV|VAT|GPS|LTV|DSR|PF|MOU|NDA|API|URL|http|https|www|App|app|Email|email|e-mail|No|vs|Ver|ver|md|docx|hwp|hwpx|ID|id|mg|kg|cm|mm|km|ml|POS|IC|QR|AI|IT|OTP|NO|SUV|PC)$/;

/* ---------- 2차 점검 ---------- */
// 1차는 낱말의 생김새로 찾고, 2차는 가린 글을 처음부터 다시 읽으며 놓인 자리로 찾는다. skip은 이미 보여 준 말
const WHO = '(?:원고|피고인|피고|신청인|피신청인|청구인|고소인|피고소인|피의자|상대방|피상속인|사건본인|피해학생|가해학생|관련학생|학생|보호자|담임교사|담임|교사|대표자|관련인|대화자|의뢰인|가족|증인|회사|기관|변호사|판사|검사|소송수행자|가림[A-Z]?)\\d+(?:-\\d+)?';
const ROLE = new Set('원고 피고 피고인 피해자 가해자 증인 신청인 청구인 고소인 피고소인 피의자 상대방 당사자 본인 자신 회사 법원 검사 변호인 변호사 판사 대리인 소송대리인 의뢰인 임차인 임대인 매수인 매도인 채권자 채무자 학생 학교 교사 부모 자녀 남편 아내 배우자 직원 대표 이사 경찰 경찰관 수사관 은행 가족 친구 지인 동료 사람 누구 제삼자 타인 상대 서로 모두 각자 이들 그들 우리 저희 귀하 조합 관리인 상속인 망인 재판부 위원회 협회 공단 공사 보험사 병원 의사 환자 사용자 근로자 아들 딸 어머니 아버지 모친 부친 할머니 할아버지 형제 자매 동생 형 누나 언니 오빠 이웃 손님 고객 업체 업주 점주 점장 사장 사장님 선생님 공무원 목격자 참고인 관계자 담당자 책임자'.split(' '));
// 성 없이 써도 사람 이름으로 읽히는 흔한 이름
const CALL = new Set('민수 지영 서연 현우 정우 보라 수진 지훈 민준 서준 예준 도윤 시우 주원 하준 지호 지후 준서 준우 현준 도현 건우 우진 선우 서진 민재 현서 연우 유준 정민 승우 승현 시윤 준혁 은우 지환 승민 지우 유진 민성 준영 시현 진우 서윤 지유 하윤 민서 하은 윤서 지민 채원 수아 지아 지윤 다은 은서 예은 수빈 소율 예린 예원 지안 소윤 하린 유나 예진 시은 가은 윤아 서아 민지 영희 철수 영수 영호 영숙 정숙 미경 은주 은영 미영 현주 지현 혜진 은정 민정 혜영 경희 성민 성호 상훈 동현 재현 재훈 민호 태윤 태현 성훈 영철 영식 순자 영자 정희 미숙 경숙 명숙 태희 혜원 수현 재민 재원 태준 동훈 현정 은지 가람 다솜'.split(' '));
export function secondLook(text, names = new Map(), skip = new Set()) {
  if (!W.hasWords()) return [];
  const found = new Map(), real = [...names.keys()].filter(n => /^[가-힣]{3,4}$/.test(n) && !isId(n));
  const put = (n, i, why, k = 1, on = false) => {
    n = n.trim(); if (n.length < 2 || /습니다?$/.test(n) || skip.has(n) || found.has(n) || STOP.has(n) || NOTNAME.has(n) || ROLE.has(n) || LABEL.test(n) || /가림|^\d+$/.test(n) && n.length < 3) return;
    found.set(n, { n, k, on, why, second: true, count: text.split(n).length - 1, ctx: text.slice(Math.max(0, i - 12), i + n.length + 14).replace(/\s+/g, ' ') });
  };
  const odd = n => !W.common(n) && !ROLE.has(n) && !(n.length === 4 && W.common(n.slice(0, 2)) && W.common(n.slice(2))) && !(/들$|측$/.test(n) && W.known(n.slice(0, -1)));
  const like = n => n.length === 3 && SUR.includes(n[0]) && W.given(n.slice(1)) === 2;
  const clean = (n, i) => !/\[[^\]]*$/.test(text.slice(Math.max(0, i - 12), i)) && !/^(?:\d|\s?가림\])/.test(text.slice(i + n.length));
  // 1) 이 글에서 이름 앞에 붙던 직함 뒤의 다른 말
  const titles = new Set([...text.matchAll(new RegExp(`(?<![가-힣])([가-힣]{2,6})\\s${WHO}`, 'g'))].map(m => m[1]).filter(t => W.common(t) && !/(?:은|는|이|가|을|를|의|와|과|도|에|로|고|며|서|및|중|후|전|때|간|상|대한)$/.test(t) || ROLE.has(t)));
  for (const m of text.matchAll(/(?<![가-힣])([가-힣]{2,6})\s([가-힣]{2,7})(?![가-힣])/g)) {
    if (!titles.has(m[1])) continue; const i = m.index + m[0].length - m[2].length, n = like(m[2]) ? m[2] : W.strip(m[2]);
    if (clean(m[2], i) && n.length < 6 && (like(n) || odd(n) && !W.known(n))) put(n, i, '직함 뒤에 있는 말', 1, like(n) && !W.common(n));
  }
  // 2) 사람이 올 자리: "○○에게", "○○씨", "○○의 진술", "○○가 ~라고 말했다"
  const DO = '(?:진술|증언|말|연락|전화|서명|날인|송금|약속|폭행|욕설|고소|신고|자백|시인|부인|동의|거절|승낙|항의|사과|방문|퇴사|입사|근무|사망|동행|목격|빌려|갚|때리|때렸|밀었|보냈|받았|찾아|만났)';
  for (const re of [/(?<![가-힣])([가-힣]{2,6}?)(?=에게서?(?![가-힣])|한테서?(?![가-힣])|께서?(?![가-힣])|\s?씨(?![가-힣])|\s님(?![가-힣])|(?:와|과)\s(?:함께|같이))/g, new RegExp(`(?<![가-힣])([가-힣]{2,5})(?=의\\s(?:진술|증언|자필|서명|인감|계좌|통장|휴대전화|집|남편|아내|처|아들|딸|부친|모친|어머니|아버지|동생|친구))`, 'g'), new RegExp(`(?<![가-힣])([가-힣]{2,5})(?=(?:은|는|이|가|도)\\s[^\\n.]{0,24}?${DO})`, 'g')])
    for (const m of text.matchAll(re)) { const n = m[1]; if (!clean(n, m.index) || /^(?:하|되|그|이|저|위|본|각)/.test(n) && !like(n)) continue; if (n.length < 5 && (like(n) || odd(n) && (!W.known(n) || W.proper(n) && !/(?:시|도|구|군|동)$/.test(n)))) put(n, m.index, '사람이 올 자리에 있는 말'); }
  // 보통 낱말과 똑같은 이름: "세입자 지우개는", "직원 이슬은"
  for (const m of text.matchAll(/(?<![가-힣])[가-힣]{0,6}(?:부장|과장|차장|대리|팀장|실장|소장|점장|원장|기사|설계사|상담사|담당|담당자|세입자|배우자|남편|아내|아들|딸|동생|친구|지인|동료|이웃|이모|고모|삼촌|조카|장모|장인|며느리|사위|목격자|간호사|경비원|매니저|직원)\s([가-힣]{2,4}?)(?=(?:은|는|이|가|와|과|도|에게|씨|님)(?![가-힣]))/g)) { const i = m.index + m[0].length - m[1].length; if (!ROLE.has(m[1]) && clean(m[1], i) && W.nounOrWord(m[1]) && !/(?:자|인|원|장|금|비|들|서|권|증|성|률|액|수|것|등|하|되|점|사실|진술|주장|급여|업무|근무|관계|신분|지위|명의|회사|법인|사이|모두|전부|일부|본인|각각|여러|대부분)$/.test(m[1])) put(m[1], i, '사람 이름 자리에 있는 보통 낱말', 1); }
  // 3) 두 낱말 외국 이름: "원고 모하메드 살라는"
  for (const m of text.matchAll(/(?:^|[\s(])(?:원고|피고|피고인|청구인|신청인|상대방|통역인|증인|피해자|고소인|대표|직원)\s([가-힣]{2,6})\s([가-힣]{2,6})(?![가-힣])/g)) {
    const a = m[1], b = W.strip(m[2]), i = m.index + m[0].length - m[2].length; if (!clean(m[2], i) || b === m[2] && !/^\s*(?:$|\n|[,(])/.test(text.slice(i + b.length))) continue;
    if (W.strip(a) === a && !/[은는이가을를의와과도에로고며서한된할인]$/.test(a) && !ROLE.has(a) && odd(b) && !W.proper(b) && !/[하되다며면서로게지고있없었했]$/.test(b) && !['모두', '전부', '일부'].includes(a) && !/(?:하|되|들|측|등)$/.test(a)) { put(b, i, '외국 이름의 뒷부분일 수 있는 말'); put(a, i - a.length - 1, '외국 이름의 앞부분일 수 있는 말'); }
  }
  // 4) 가린 이름과 한 글자만 다른 말 (오타, 글자 인식 오류)
  for (const m of text.matchAll(/(?<![가-힣])[가-힣]{3,8}/g)) for (const r of real) {
    const n = m[0].slice(0, r.length); if (n.length < r.length || n === r || !(m[0].length === r.length || W.JOSA.test(m[0].slice(r.length))) || W.nounOrWord(n) || !clean(m[0], m.index)) continue;
    if ([...r].filter((c, i) => c !== n[i]).length === 1) put(n, m.index, `가린 이름과 한 글자만 다른 말`, 1, !W.known(n));
  }
  // 5) 가린 상호의 앞부분만 쓴 말
  for (const [n, l] of names) if (/상호|회사/.test(l)) { const s = n.replace(/(?:종합건설|건설|토건|건업|기업|산업|상사|물산|개발|전자|테크|에너지|시스템|솔루션|컴퍼니|그룹|푸드|식품|물류|무역|제약|유통|엔지니어링|홀딩스|로지스|네트웍스|하우징|바이오|디자인|투자|금융|캐피탈)$/, ''); if (s !== n && s.length > 1) { const m = text.match(new RegExp(`(?<![가-힣A-Za-z])${s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?=[은는이가을를의와과도에\\s,.()])`)); if (m) put(s, m.index, '가린 상호의 앞부분', 2); } }
  // 6) 남은 번호 조각과 호수, 동네 이름
  for (const m of text.matchAll(/(?<![\d,.-])\d{3,4}\s?-\s?\d{4}(?![\d-])|(?:끝자리|뒷자리|뒷번호|끝번호)\s*(?:가|는|은|이|:)?\s*\d{3,}|(?<!제)(?<![\d가-힣-])\d{2,4}호(?!증|\s*법정|\s*서식)|\*{2,}\d{3,}|\d{3,}\*{2,}/g)) if (!/^(?:19|20)\d{2}-\d{4}$/.test(m[0])) put(m[0], m.index, '번호나 호수일 수 있는 말', 2);
  for (const m of text.matchAll(/(?<![가-힣])([가-힣]{2,6}(?:동|읍|면|리))(?=\s|에|의|,|\)|소재)/g)) if (W.proper(m[1]) && clean(m[1], m.index)) put(m[1], m.index, '동네 이름', 2);
  // 7) 성을 빼고 부르는 이름: "수진이와", "보라는". 보통 낱말과 겹칠 수 있어 묻기만 한다
  for (const m of text.matchAll(/(?<![가-힣])([가-힣]{2})이(?=(?:가|는|를|랑|와|도|한테|에게|의)(?![가-힣]))/g)) if (W.given(m[1]) && !W.nounOrWord(m[0]) && !ROLE.has(m[1]) && !NOTNAME.has(m[1]) && clean(m[0], m.index)) put(m[0], m.index, '성을 빼고 부르는 이름일 수 있는 말', 3);
  for (const m of text.matchAll(/(?<![가-힣])([가-힣]{2})(?=(?:은|는|이|가|을|를|과|와|랑|도|의|한테|에게|네)?(?![가-힣]))/g)) if (CALL.has(m[1]) && clean(m[1], m.index)) put(m[1], m.index, '성을 빼고 부르는 이름일 수 있는 말', 3);
  return [...found.values()].sort((a, b) => a.k - b.k || b.count - a.count).slice(0, 80);
}
// 확인 목록 가운데 먼저 가려 둘 말인지: 보통 낱말, 낱말을 이은 말, 풀이말은 표시만 해 준다
export function preMask(x) {
  const n = x.n, k = x.k || 1; if (k === 3) return false;
  if (!/[가-힣]/.test(n)) return true;
  if (k === 2) return !/원고|피고|신청인|\s.*\s/.test(n) || /상호/.test(x.why || '');
  if (/낱말|상호|외국/.test(x.why || '')) return true;
  const own = SUR.includes(n[0]) && W.given(n.slice(1)) === 2 && n.length === 3; if (own && !W.common(n)) return true;
  const base = W.strip(n); if (W.common(n) || W.noun(n) && !W.alsoName(n) || base !== n && W.common(base)) return false;
  if (/(?:[하되다며면서로게지고한함]|에도|했던|하는|되는|들|을|를)$/.test(n)) return false;
  for (let i = 1; i < n.length; i++) { const a = n.slice(0, i), b = n.slice(i); if (a.length > 1 && W.noun(a) && (b.length > 1 && W.noun(b) || /^[서표들측적화성자인율액금비권장]$/.test(b) && n.length > 3)) return false; }
  return true;
}
/* ---------- 사건번호와 기관 이름 ---------- */
// 내 사건 번호와 법원·수사기관·교육청 이름은 가리고, 인용한 대법원·헌법재판소 판례번호는 남긴다
const AREA = ['서울중앙', '서울동부', '서울남부', '서울북부', '서울서부', '서울', '의정부', '인천', '수원', '춘천', '대전', '청주', '대구', '부산', '울산', '창원', '광주', '전주', '제주'];
const BRANCH = '성남 여주 평택 안산 안양 고양 남양주 부천 강릉 원주 속초 영월 홍성 공주 논산 서산 천안 충주 제천 영동 안동 경주 포항 김천 상주 의성 영덕 마산 진주 통영 밀양 거창 목포 장흥 순천 해남 군산 정읍 남원 서부 동부'.split(' ');
const alt = a => a.map(spaced).join('|'), WS = '[ \\t]*';
const ORG = new RegExp([
  `(?:${alt(AREA)})${WS}(?:${alt(['지방법원', '고등법원', '가정법원', '행정법원', '회생법원', '지방검찰청', '고등검찰청', '지법', '고법', '가법', '행법', '지검', '고검'])})(?:${WS}(?:${alt(BRANCH)})${WS}(?:${alt(['지원', '지청'])}))?`,
  `(?<![가-힣])(?:${alt(BRANCH)})(?:${alt(['지원', '지청'])})`,
  '(?<![가-힣])(?!(?:관할|해당|담당|인근|소재지|이|그|각)\\s*(?:경찰서|교육지원청|행정심판위원회))(?!중앙행정심판)[가-힣]{2,10}(?:경찰서|교육지원청|행정심판위원회)',
].join('|').replace(/\\s\*/g, WS), 'g');
const FILE_NO = /(?<!\d)(?:19|20)\d{2}\s?(?:년\s?)?형\s?제?\s?\d{1,7}(?!\d)/g;
const orgKey = t => squash(t).replace(/지법/, '지방법원').replace(/고법/, '고등법원').replace(/가법/, '가정법원').replace(/행법/, '행정법원').replace(/지검/, '지방검찰청').replace(/고검/, '고등검찰청');
const orgKind = k => (k.match(/고등법원|가정법원|행정법원|회생법원|검찰청|지청|경찰서|교육지원청|행정심판위원회/) || ['지방법원'])[0].replace('지청', '검찰청');
export const isNo = n => /^(?:19|20)?\d{2}\s?(?:년\s?)?[가-힣]{1,3}\s?제?\s?\d+$|행심\s/.test(n);
// "김지원"은 사람이고 "성남지원"은 법원이다: 지원·지청은 실제 있는 곳 이름이 앞에 올 때만 기관으로 본다
const BR = new RegExp(`(?:^|법원|검찰청|지법|지검)(?:${BRANCH.join('|')})(?:지원|지청)$`);
export const isOrg = n => { n = squash(n); return BR.test(n) || /(?:법원|검찰청|지법|고법|가법|행법|지검|고검|경찰서|교육지원청|행정심판위원회)$/.test(n); };
// 재비식별화에서만 쓰는 넓은 그물: 사람에게 붙는 말("에게", "씨") 앞이나 대화 줄 앞에 온 말, 사전에 없는 말을 모두 의심한다. 저절로 가리지는 않는다
export function wideLook(text) {
  const out = new Map(), put = (n, i) => { n = n.trim(); if (n.length < 2 || n.length > 12 || out.has(n) || ROLE.has(n) || STOP.has(n) || NOTNAME.has(n) || KIN.test(n) || isMark(n) || /(?:인|자|원|관|사|장|측|들|생|님|부|청|회)$/.test(n) && W.nounOrWord(n)) return; out.set(n, { n, k: 1 }); };
  for (const m of text.matchAll(/(?<![가-힣\d\]])([가-힣]{2,8}?)(?=(?:에게서?|한테서?|께서?|이랑|\s?씨|\s?님)(?![가-힣]{3}))/g)) put(m[1], m.index);
  for (const m of text.matchAll(/(?<![가-힣\d\]])([가-힣]{2,5})이(?=\s(?:봤|왔|갔|했|그랬|말했|때렸|전화|보냈))/g)) put(m[1], m.index);
  for (const m of text.matchAll(/(?<![가-힣])[가-힣]{3,10}/g)) { const w = m[0]; let b = w; for (let i = w.length - 1; i > 1; i--) if (W.JOSA.test(w.slice(i))) { b = w.slice(0, i); if (W.nounOrWord(b)) break; } if (b.length > 2 && !W.nounOrWord(b) && !W.nounOrWord(w) && !W.known(b) && !W.known(w)) put(b, m.index); }
  return [...out.values()];
}
/* ---------- 누구인지 짐작되는 내용 ---------- */
// 이름이 없어도 사람을 알아볼 수 있는 말을 찾아 알려 준다. [갈래, 찾는 말, 바꿔 쓸 말]. 가리지는 않고 사람이 정한다
const CLUE = [
  ['직책·직업', /(?<![가-힣])(?:(?:전|현)\s)?(?:국회의원|시의원|도의원|구의원|군의원|시의회 의장|도지사|구청장|군수|부시장)/g, '공직자'],
  ['직책·직업', /(?<![가-힣])(?:교장|교감|학교장|(?<!검찰)총장|부총장|학장|이사장|병원장|조합장|입주자대표회장|이장|통장협의회장)(?=\s|[은는이가을를의와과도으로에인,.)]|$)/g, '기관 책임자'],
  ['직책·직업', /(?<![가-힣])(?:목사|전도사|스님|주지|신부님|수녀)(?=\s|[은는이가을를의와과도로에인,.)]|$)/g, '종교인'],
  ['직책·직업', /(?<![가-힣])(?:아나운서|앵커|영화배우|연예인|배우(?!자|고|는\s(?:것|데|중|과정))|가수(?!금)|아이돌|개그맨|유튜버|인플루언서|스트리머|BJ|웹툰 작가|(?:영화|드라마|방송)\s?(?:감독|작가|PD))(?=\s|[은는이가을를의와과도로에인,.)]|$)/g, '방송·창작 종사자'],
  ['직책·직업', /(?<![가-힣])(?:국가대표|프로\s?(?:선수|골퍼|게이머)|(?:축구|야구|농구|배구|골프|수영|태권도|유도|빙상|육상|체조)\s?(?:선수|감독|코치))/g, '운동선수'],
  ['학교생활', /(?<![가-힣])(?:전교\s?(?:부?회장|1등)|학생회장|부?반장|(?:축구|야구|농구|배구|수영|태권도|유도|빙상|육상|양궁|펜싱|씨름)부(?:\s?(?:주장|에이스))?)(?=\s|[은는이가을를의와과도로에인,.)]|$)/g, '학생'],
  ['학교생활', /(?<![가-힣])(?:전학(?:을?\s?(?:온|간|왔|갔)|생)|특수학급|특수반|영재(?:반|원|학급)|유급(?:생|한)|교환학생)/g, ''],
  ['언론·온라인', /(?:언론|방송|뉴스|신문|기사|TV)(?:에|에서|로|를 통해)?\s?(?:보도|나온|나왔|소개|방영|실린|실렸|제보)[가-힣]{0,3}|구독자\s?(?:약\s?)?[\d,.]+\s?(?:만|천)?\s?명?|국민\s?청원|맘\s?카페|실시간 검색어|조회\s?수\s?[\d,.]+\s?(?:만|천)?\s?회?/g, ''],
  ['유일·최초', /(?<![가-힣])(?:국내|전국|세계|업계|도내|시내|관내|지역|아시아)(?:에서)?\s?(?:유일|최초|최대|1위|첫)[가-힣]{0,3}|최연소|최고령|(?:금|은|동)메달[가-힣]{0,2}|(?<![가-힣])(?:대상|최우수상|신인상|표창|훈장|공로상)(?:을|를)?\s?(?:수상|받은|받았)[가-힣]{0,2}|제\s?\d{1,3}\s?대\s?(?:회장|이사장|총장|의장|교장|위원장)/g, ''],
  ['건강', /(?<![가-힣])[가-힣]{0,8}(?:증후군|희귀(?:병|질환)|백혈병|루게릭|혈우병|뇌전증|조현병|양극성\s?장애|발달\s?장애|지적\s?장애|자폐(?:\s?스펙트럼)?|경계선\s?지능|이식\s?수술)|(?<![가-힣])(?:시각|청각|지체|뇌병변|언어)\s?장애(?:인|\s?\d급)?|장애\s?\d급/g, '질병·장애'],
  ['국적·출신', /(?<![가-힣])(?!(?:대한민국|한국|외국|이중|복수|무|국적|취득|당시|다른|같은|해당|그|상실|귀화)\s?국적)[가-힣]{2,8}\s?국적(?=\s|[의인을,.)]|$)|국적\s(?!취득|상실|회복|불명)[가-힣]{2,8}(?=[\s,.)])|북한이탈주민|탈북민|탈북자|난민(?!\s?(?:인정|불인정|법|전담|심사|위원회))|귀화(?:한|인)|결혼이주(?:여성|민)|고려인|조선족/g, '외국 출신'],
  ['가족', /(?<![가-힣])(?:일란성\s?|이란성\s?)?(?:세\s?)?쌍둥이|(?:삼|사|오|육)\s?(?:형제|남매|자매)|\d\s?남\s?\d\s?녀|입양(?:한|된|아|딸|아들)|다문화\s?가정|조손\s?가정/g, ''],
  ['장소', /(?<![가-힣])(?!(?:지하철|해당|인근|본|이|그|기차|전철)역)[가-힣]{1,6}역(?=\s?(?:인근|앞|부근|근처|사거리|광장|\d{1,2}번\s?출구|역사))|(?<![가-힣])[가-힣]{2,6}(?:해수욕장|공항|백화점|아울렛|면세점|리조트|컨트리클럽|CC|국립공원|놀이공원|테마파크|전통시장|휴게소)/g, '어느 장소'],
  ['알려진 사건', /(?<![가-힣])[가-힣]{2,8}\s?(?:참사|붕괴\s?사고|압사\s?사고|침몰\s?사고|추락\s?사고|폭발\s?사고|집단\s?(?:식중독|감염))|특별검사|국정\s?감사|공개\s?수배/g, '어느 사고'],
  ['규모', /(?:직원|근로자|종업원|조합원|병상|객실|세대|회원|학생)\s?(?:수\s?)?(?:약\s?|총\s?)?\d[\d,]*\s?(?:여\s?)?(?:명|개|실|세대|병상)|(?<!\d)\d[\d,]{1,6}\s?(?:여\s?)?(?:세대|병상)(?=\s|[의인규,.])/g, '일정 규모'],
];
export function clues(text) {
  const out = new Map(), t = text.replace(/\[[^\]\n]*가림\]/g, m => ' '.repeat(m.length));
  for (const [k, re, to] of CLUE) for (const m of t.matchAll(re)) {
    const s = m[0].trim(), i = m.index + m[0].indexOf(s); if (s.length < 2 || [...out.values()].some(o => o.spans.some(([a, b]) => i < b && i + s.length > a))) continue;
    const o = out.get(s) || { n: s, k, to, spans: [], ctx: [text.slice(Math.max(0, i - 26), i).replace(/\s+/g, ' '), text.slice(i + s.length, i + s.length + 30).replace(/\s+/g, ' ')] }; o.spans.push([i, i + s.length]); out.set(s, o);
  }
  return [...out.values()].map(({ spans, ...o }) => ({ ...o, count: spans.length }));
}
// 이미 가린 표시인지
export const isMark = n => LABEL.test(n) || /가림|^(?:지방법원|고등법원|가정법원|행정법원|경찰서|검찰청)\d/.test(n);
export const isId = n => isNo(n) || isOrg(n);
// 머리 부분의 사건번호는 종류를 가리지 않고 내 사건으로 본다
const ownNos = text => new Set(text.split('\n').slice(0, 30).map(l => l.replace(/^\s*(?:사\s*건\s*(?:번\s*호)?|사건명)\s*:?\s*/, '')).map(l => [findCases(l)[0], l]).filter(([n, l]) => n && squash(l).startsWith(n)).map(x => x[0]));
export function findIds(text, alias) {
  const names = new Map(), kept = new Set(), own = ownNos(text);
  const add = (raw, key, kind) => { if (!names.has(raw)) names.set(raw, alias(key, kind)); };
  for (const m of text.matchAll(ORG)) add(m[0].trim(), orgKey(m[0]), orgKind(orgKey(m[0])));
  for (const m of text.matchAll(FILE_NO)) add(squash(m[0]), squash(m[0]), '사건번호');
  for (const m of text.matchAll(CASE_NO)) {
    const no = m[1] + m[2] + m[3], before = text.slice(Math.max(0, m.index - 60), m.index);
    const top = /^(?:다|도|두|므|후|헌.)$/.test(m[2]) || (/^(?:마|모|스|그|누|재다|재도|재두)$/.test(m[2]) && /대\s*법\s*원[^\n]{0,40}$/.test(before));
    if (top && !own.has(no)) kept.add(no); else add(no, no, '사건번호');
  }
  // 위에서 놓친 꼴: "2022가합5555호", 목록에 없는 사건부호
  for (const m of text.matchAll(/(?<!\d)((?:19|20)\d{2})(?!년|월|학년|형제)([가-힣]{1,3})(\d{1,7})(?!\d)/g)) { const no = m[1] + m[2] + m[3]; if (!kept.has(no) && !names.has(no) && (!/^(?:다|도|두|므|후|헌.)$/.test(m[2]) || own.has(no))) add(no, no, '사건번호'); }
  for (const n of findCases(text)) if (/행심/.test(n)) add(n, squash(n), '사건번호');
  return { names, kept: [...kept] };
}
const CITE = /[\s\d.,자]*선\s*고\s*/.source;
// 공개 판례로 남기기로 한 번호 앞의 법원 이름은 되돌린다
export function showCite(t, names, no) {
  const label = names.get(no); if (!label) return t;
  for (const [n, l] of names) if (isOrg(n)) t = t.replace(new RegExp(`${l}(?!\\d)(${CITE})(?=${label}(?!\\d))`, 'g'), (m, a) => n + a);
  return t.replace(new RegExp(label + '(?!\\d)', 'g'), no);
}
// 직접 적은 글과 예전에 저장한 글을 한 번에 가린다
export function maskIds(text, alias, keep = new Set()) {
  const { names } = findIds(text, alias); if (!names.size) return text;
  let t = joined(makeNameMasker(names)(text)); for (const n of keep) t = showCite(t, names, n); return t;
}
const joined = t => t.replace(/(사건번호\d+(?:\s*\([^)\n]{1,8}\))?\s*,\s*)\d{2,7}(?=\s*\((?:병합|반소|본소|참가))/g, '$1[번호 가림]');
// 직접 적은 짧은 글에서 이름처럼 보이는 말 (알림용이라 넉넉하게 찾는다)
export const maybeNames = text => [...new Set([...text.matchAll(new RegExp(`(?<![가-힣])([${SUR}][가-힣]{2})(?=(?:은|는|이|가|을|를|의|와|과|도|씨|님|에게|한테)?(?:[\\s,.()]|$))`, 'g'))].map(m => m[1]).filter(n => !NOTNAME.has(n) && !STOP.has(n) && !/[을를은는의이가서고로면지다요음]$/.test(n)).concat(suspects(text).map(x => x.n)))].slice(0, 8);
// 직접 적은 글에서 이름처럼 보이는 말. 사전에 있는 보통 낱말은 뺀다
export const ownNames = text => [...new Set(text.split(/\n/).flatMap(l => maybeNames(l)))].filter(n => /^[가-힣]{2}[^된과안]$/.test(n) && (n === '홍길동' || !W.hasWords() || !W.nounOrWord(n) || W.alsoName(n)))
  .map(n => { const i = text.indexOf(n); return { n, k: 1, count: text.split(n).length - 1, ctx: text.slice(Math.max(0, i - 12), i + n.length + 14).replace(/\s+/g, ' ') }; });
// 직접 적는 칸의 이름 알림. 세 글자 이름에 더해 성을 뺀 이름, 성과 직함, 로마자 이름을 찾고, 풀이말 조각은 뺀다
const J2 = '님?(?:은|는|이|가|을|를|의|와|과|도|랑|만|네|께서?|에게서?|한테서?|하고)?(?![가-힣])', RANK = '부장|차장|과장|대리|팀장|실장|소장|계장|주임|상무|전무|본부장|지점장|점장|반장|원장|관장|사무장|국장|경위|경사|경감|순경|형사|검사|판사|변호사|교수|선생님?|교사|기자', RANK2 = '사장|회장|대표|이사|총무';
const PCALL = { has: n => CALL.has(n) || MORECALL.has(n) }, MORECALL = new Set('준호 진호 민규 민석 민혁 민경 민아 소희 소영 선영 선희 은희 은경 은정 은혜 은진 윤정 윤희 윤아 지은 지연 지선 지혜 지원 지나 수경 수연 수정 수민 미정 미라 미희 정은 정아 정훈 정호 정현 재윤 재호 재욱 영준 영민 영훈 영미 영선 상현 상민 상우 성진 성준 성우 세영 세진 세희 나연 나영 다영 다현 도영 도훈 동욱 동민 동건 병철 창민 창호 철민 태호 태우 태영 하영 하윤 한결 현아 현진 현석 형준 혜인 혜리 혜지 호준 희정 희진 규리 경민 경수 기현 기훈 명희 문희 숙희 승아 승호 시연 아영 아름 연희 예지 우빈 우성 원준 유정 유리 유나 이준 이안 인영 종현 종민 주희 주영 주연 준혁 준형 찬우 찬호'.split(' '));
const PEN = [
  [new RegExp(`(?<![가-힣])([가-힣]{2})이(?=(?:는|가|를|랑|와|도|의|네|한테|에게|하고)(?![가-힣]))`, 'g'), n => W.given(n) && !W.nounOrWord(n + '이') && (PCALL.has(n) || W.given(n) === 2 && !W.known(n + '이'))],
  [new RegExp(`(?<![가-힣])([가-힣]{2})(?=이?\\s?(?:${KINW}|남편|아내|아들|딸)${J2}|\\s?(?:씨|양|군|님)${J2}|\\s측${J2})`, 'g'), n => PCALL.has(n) || W.given(n) === 2 && !W.nounOrWord(n) && !W.common(n)],
  [new RegExp(`(?<![가-힣])([가-힣]{2})(?=(?:은|는|이|가|을|를|과|와|랑|의|한테|에게|네)(?![가-힣]))`, 'g'), (n, t) => PCALL.has(n) && !W.noun(n) && !(n === '보라' && /^보라는/.test(t))],
  [/(?<![가-힣])([가-힣]{2})(?=이?(?:한테|에게)(?:서|는|도|만)?(?![가-힣]))/g, n => PCALL.has(n)],
  [new RegExp(`(?<![가-힣])([${SUR}]\\s(?:${RANK}|${RANK2}))${J2}`, 'g'), n => !/^(?:[전현양한각총두제구신주원본타동모여남내외해]|이\s(?:사장|회장|대표|이사|총무|변호사|검사|판사|형사|교수|선생|교사|기자|원장|관장|소장))/.test(n)],
  [new RegExp(`(?<![가-힣])([김박최정강조윤장임오서권황안송홍유문손배백허](?:${RANK}|${RANK2}))${J2}`, 'g'), n => !W.nounOrWord(n) && !/^(?:조교|정교|정이사|정검사|배대표|안대표|조대리)/.test(n)],
  [new RegExp(`(?<![A-Za-z])([A-Z][a-z]+)(?=\\s?(?:${RANK}|${RANK2}|씨|님|측)${J2})`, 'g'), n => !COMMON_EN.test(n)],
];
export function penNames(text) {
  const out = new Set(), word = n => { const i = text.indexOf(n); return i < 0 ? n : text.slice(i).match(/^[가-힣]+/)?.[0] || n; };
  for (const n of [...ownNames(text), ...suspects(text).filter(x => (x.k || 1) === 1)].map(x => x.n)) {
    // "신청하는", "조사받는", "정리해"처럼 낱말로 풀리는 말의 조각
    if (/^[가-힣]{3}$/.test(n) && W.hasWords() && W.given(n.slice(1)) !== 2 && !TWOSUR(n) && /[하받해되한할된]$/.test(n) && W.known(n.slice(0, 2)) && (W.known(word(n)) || W.noun(n.slice(0, 2)))) continue;
    if (W.hasWords() && /^[가-힣]{3}$/.test(n) && W.noun(n.slice(0, 2)) && (/로$/.test(n) || /일$/.test(n) && W.known(word(n)) || /하$/.test(n) && /^(?:는|여|고|다|면|지|기|였|겠|던|려|도록|므로)/.test(word(n).slice(3)))) continue;
    if (/^[글말돈집법일책방땅차문몸손눈][은는이가을를도]$/.test(n)) continue;
    if (n === '유일한' || /[률율]$/.test(n) && W.hasWords() && W.noun(n.slice(0, -1))) continue;
    if (/책$/.test(n) && W.hasWords() && W.noun(n.slice(0, -1))) continue;
    out.add(n);
  }
  for (const n of [...out]) if (/^[가-힣]{2}[와과]$/.test(n) && PCALL.has(n.slice(0, 2))) { out.delete(n); out.add(n.slice(0, 2)); }
  if (W.hasWords()) for (const [re, ok] of PEN) for (const m of text.matchAll(re)) if (ok(m[1], text.slice(m.index)) && !ROLE.has(m[1]) && !STOP.has(m[1]) && !NOTNAME.has(m[1])) out.add(m[1]);
  return [...out].filter(n => ![...out].some(x => x !== n && n.startsWith(x) && /^(?:이|은|는|가)$/.test(n.slice(x.length))));
}
const TWOSUR = n => W.TWO.some(t => n.startsWith(t));
// 붙여 썼거나, 성만 떨어졌거나, 모두 띄어 쓴 이름
const wide = n => { const k = W.TWO.some(t => n.startsWith(t)) ? 2 : 1, B = '(?<![가-힣])', S = '[ \\t\\u00a0]+'; return `${n}|${B}${n.slice(0, k)}${S}${n.slice(k)}|${B}${[...n].join(S)}(?![가-힣]{3})`; };
const nameRules = names => [...names].sort((a, b) => b[0].length - a[0].length).map(([n, r]) => [new RegExp(n.length === 2 ? `(?<![가-힣])${spaced(n)}(?:이(?=(?:[는가를의와도랑네만]|에게|한테|하고)(?![가-힣])|\\s?${KINW}))?(?=[^가-힣]|(?:이(?=[는가를의와도랑네]|에게)|[은는이가의을를과와에도씨님군양야아]|(?:만|네|맘|이?(?:엄마|아빠|어머니|아버지|오빠|언니|누나|형|동생))(?![가-힣]{2})|에게|한테|께서|랑|하고|처럼|보다)|$)` : isNo(n) ? `(?<!\\d)${spaced(n)}(?!\\d)` : isOrg(n) ? spaced(squash(n)) : !/^[가-힣]{3,5}$/.test(n) ? spaced(n) : wide(n), 'g'), r, isId(n) ? '사건번호·기관' : '이름']);
export const makeNameMasker = names => { const rs = nameRules(names); return t => rs.reduce((x, [re, l]) => x.replace(re, l), t); };
export function makeMasker(names) {
  const hits = { 이름: 0, '사건번호·기관': 0, 주민번호: 0, 전화: 0, 이메일: 0, 계좌: 0, 주소: 0, 생년월일: 0, 차량번호: 0, 여권번호: 0, 학교: 0, '학년·반': 0, 건물: 0, 기관: 0, 아이디: 0, 누리집: 0, 번호: 0 };
  const rules = nameRules(names);
  const f = t => {
    const sub = (re, k, to) => { t = t.replace(re, (...a) => { hits[k]++; return typeof to === 'function' ? to(...a) : to; }); };
    sub(/(?<!\d)\d{6}\s*[-–]\s*[1-8][\d*]{6}(?!\d)/g, '주민번호', '[주민번호 가림]');
    sub(/(?<![가-힣])(?!(?:같은|해당|이|그|다른|관할|인근)\s*[초중고])[가-힣]{2,12}?(초등학교|중학교|고등학교|대학교)/g, '학교', (m, a) => `[학교 가림] ${a}`);
    sub(/(?<![가-힣])(?!최|당)[가-힣]{2,8}(초|중|고)(?=\s*\d\s*(?:학년|[-–]\s*\d))/g, '학교', (m, a) => `[학교 가림] ${a}`);
    sub(/\d\s*학년\s*\d{1,2}\s*반(?:\s*\d{1,2}\s*번)?/g, '학년·반', '[학년·반 가림]');
    sub(/\(\s*\d\s*[-–]\s*\d{1,2}\s*\)/g, '학년·반', '([학년·반 가림])'); sub(/((?:초|중|(?<!(?<![가-힣])[원피])고|학교)등?학?교?\]?\s*(?:초등학교|중학교|고등학교)?\s*)\d\s*[-–]\s*\d{1,2}(?![\d-])/g, '학년·반', (m, a) => a + '[학년·반 가림]');
    sub(/(?<![\d.])(?:(?:19|20)\d{2}|[3-9]\d|[012]\d)\s*[.년\-/]\s*\d{1,2}\s*[.월\-/]\s*\d{1,2}\s*[.일]?\s*(?:출?생)(?![가-힣]|$)(?!활)/g, '생년월일', '[생년월일 가림]');
    sub(/(?<![\d.])(?:(?:19|20)\d{2}|[3-9]\d|[012]\d)\s*[.년\-/]\s*\d{1,2}\s*[.월\-/]\s*\d{1,2}\s*[.일]?\s*(?:출생|생)(?=으로|인|이|일|자|의|아|$|[^가-힣])/g, '생년월일', '[생년월일 가림]');
    sub(/((?:생년월일|생일|출생일)\s*(?:은|는|이|:|：)?\s*)\d{2,4}\s*[.년\-/]?\s*\d{1,2}\s*[.월\-/]?\s*\d{1,2}\s*[.일]?/g, '생년월일', (m, a) => a + '[생년월일 가림]');
    sub(/((?:차량|승용차|화물차|승합차|자동차|차량번호)\s*[:(]?\s*)\d{2,3}\s?[가-힣]\s?\d{4}(?!\d)|(?<!\d)\d{2,3}\s?[가-힣]\s?\d{4}(?=\s*(?:호\s*)?(?:차량|승용|화물|승합|자동차))/g, '차량번호', (m, a) => (a || '') + '[차량번호 가림]');
    sub(/((?:접수|사안|민원|사고|증권|문서|관리|발급|승인|주문|송장|운송장|회원|고객|환자|차트|면허|허가|확인)\s?번호\s*[:：]?\s*(?:제\s*)?)(?=[A-Z\d-]*\d{3})[A-Z\d][A-Z\d-]{3,}/g, '번호', (m, a) => a + '[번호 가림]');
    sub(/(\d\s*일\s*(?:접수\s*)?제\s?)\d{3,}(?=\s?호)/g, '번호', (m, a) => a + '[번호 가림]');
    sub(/((?:카드|체크|신용)\s*[(（]\s*)[\d*]{4}(?=\s*[)）])/g, '번호', (m, a) => a + '[번호 가림]');
    sub(new RegExp(`(?<![가-힣])[${SUR}][*○〇]{1,2}[가-힣]?(?![가-힣*○〇])`, 'g'), '이름', '[이름 가림]');
    sub(/(?<![\d-])\d{2,3}\s?([가나다라마바사아자거너더러머버서어저고노도로모보소오조구누두루무부우주하허호배])(\s?)(\d{4})(?![\d-]|호)(?=\s|$|[,.)])/g, '차량번호', (m, c, sp, d) => sp && (/^(?:19|20)/.test(d) || /[조호도로부구두주]/.test(c)) ? m : '[차량번호 가림]');
    sub(/[\w.+-]+@[\w-]+\.[\w.]+/g, '이메일', '[이메일 가림]');
    sub(/(?<!\d)0\d{1,2}\s*[-).]\s*\d{3,4}\s*[-.]\s*\d{4}(?!\d)/g, '전화', '[전화 가림]');
    sub(/\+\s?82[\s.-]*(?:\(?0\)?)?\d{1,2}[\s.-]*\d{3,4}[\s.-]*\d{4}(?!\d)/g, '전화', '[전화 가림]');
    sub(/(?<!\d)01[016-9][\s.-]?\d{3,4}[\s.-]?\d{4}(?!\d)/g, '전화', '[전화 가림]');
    sub(/(?<![A-Za-z0-9])[MSRODG](?:\d{8}|\d{3}[A-Z]\d{4})(?![A-Za-z0-9])/g, '여권번호', '[여권번호 가림]');
    sub(/((?:계좌|은행|농협|수협|신협|새마을금고|카카오뱅크|토스뱅크|케이뱅크)[^\d\n]{0,12})\d{10,14}(?!\d)/g, '계좌', (m, a) => a + '[번호 가림]');
    sub(/(?<![\d-])(?!(?:19|20)\d{2}-\d{1,2}-\d{1,2}(?!\d))\d{2,6}-\d{2,6}-\d{2,8}(?:-\d{1,3})?(?![\d-])/g, '계좌', '[번호 가림]');
    sub(/((?:[가-힣]{2,7}(?:시|도)\s+|(?:서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|충북|충남|전북|전남|경북|경남|제주)\s+)?[가-힣]{1,4}(?:시|군|구)\s+(?:[가-힣]{1,4}구\s+)?)(?:[가-힣0-9]{1,10}(?:읍|면|동|리|로|길|가)\s*)+(?:산\s*)?\d+(?:-\d+)?(?:번지)?(?:\s*,?\s*(?:제?\d+동\s*)?(?:제?\d+층\s*)?제?\d+호)?/g, '주소', (m, a) => a + '[상세주소 가림]');
    // "피고 김철수"는 "피고 피고1"이 아니라 "피고1"로
    for (const [re, r, k] of rules) sub(re, k, r);
    if (W.hasWords()) {
      // 주소 뒤에 남은 건물 이름과 동·호수
      sub(/(\[상세주소 가림\])(?:\s*,?\s*[가-힣A-Za-z0-9]{2,14})?(?:\s*[\dA-Za-z가-힣]{1,4}동)?\s*,?\s*(?:제?(?:지하\s?)?\d{1,3}층\s*)?(?:제?[A-Z]?\d{1,4}호)(?!\s*(?:증|법정))/g, '주소', (m, a) => a);
      sub(/(\[상세주소 가림\])(?:\s*,?\s*[가-힣A-Za-z0-9]{2,14})?(?:\s*[\dA-Za-z가-힣]{1,4}동)?\s*,?\s*(?:지하\s?)?\d{1,3}층/g, '주소', (m, a) => a);
      sub(/(\[상세주소 가림\])\s*\([^()\n]*[가-힣\d]{1,8}(?:동|리|가|읍|면)(?![가-힣])[^()\n]*\)/g, '주소', (m, a) => a);
      sub(/(?<![가-힣])[가-힣]{1,6}(?:동|리)\s*(?:산\s*)?\d{1,4}-\d{1,4}(?:번지)?(?![\d-])/g, '주소', '[상세주소 가림]');
      sub(/((?:주택|빌라|오피스텔|아파트|건물|상가|맨션|빌딩)\s*(?:\d{1,4}동\s*)?(?:중\s*)?(?:제?\d{1,2}층\s*)?)제?[A-Z]?\d{2,4}호(?!\s*증)/g, '주소', (m, a) => a + '[호수 가림]');
      sub(/(?<![\d가-힣])(?:제?\d{2,4}동\s*제?\d{2,4}호)/g, '주소', '[상세주소 가림]');
      sub(/(?<![가-힣A-Za-z0-9])(?!(?:서비스|콜|고객|문화|주민|복지|상담|보건|건강|대형|고층|해당|인근|같은|본건|이건|그|위|옆|앞|유명|국제|종합|물류|데이터|재활|연구|교육|체육|행정복지|주차|쇼핑|지식산업)(?:빌딩|타워|센터|파크|상가|프라자|플라자))([가-힣A-Za-z0-9]{2,12})(빌딩|타워|스퀘어|프라자|플라자|파크|캐슬|팰리스|아이파크|맨션|아파트|빌라|오피스텔|지식산업센터|테크노밸리|주상복합)(?![가-힣]*관리법)/g, '건물', (m, a, b) => W.nounOrWord(m) && W.nounOrWord(a) && !/^[가-힣]+(?:동|산|강)$/.test(a) ? m : `[건물 이름 가림] ${b}`);
      sub(/(?<![가-힣A-Za-z0-9])([가-힣A-Za-z0-9]{2,12}?)(유치원|어린이집|의원|병원|한의원|치과|약국|학원|교회|요양원|산후조리원)(?![가-힣]*(?:법|회의|비))/g, '기관', (m, a, b) => W.nounOrWord(m) && !/병원|어린이집|유치원/.test(b) || GENERIC.test(a) ? m : `[기관 이름 가림] ${b}`);
      sub(/(법무법인|재단법인|사단법인|의료법인|학교법인|사회복지법인|종교법인|의료재단|복지재단|법률사무소|세무법인|회계법인|특허법인|노무법인|감정평가법인)(\s*\((?:유한|유|주|유한책임)\))?\s+(?!소속|담당|대표|측|및|의\s|변호사)([가-힣A-Za-z]{1,12})(?:\s*[&와]\s*[가-힣A-Za-z]+)?/g, '기관', (m, a, b) => `${a}${b || ''} [이름 가림]`);
      sub(/(?<![가-힣])(?!합동|개인|소재|담당)([가-힣A-Za-z]{2,12})\s?(법률사무소|세무회계사무소|세무회계|공인중개사사무소|부동산중개사무소|합동법률사무소)/g, '기관', (m, a, b) => /^(?:이|그|위|본|해당|변호사|세무사)$/.test(a) ? m : `[이름 가림] ${b}`);
      sub(/(?<![\d.])(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(?:\.(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}(?![\d.]*\d)/g, '번호', m => m.split('.').some(x => +x > 31) ? '[IP 가림]' : m);
      sub(/(?<![A-Za-z0-9._])@[A-Za-z0-9._]{3,}/g, '아이디', '[아이디 가림]');
      sub(/((?<![A-Za-z])(?:ID|Id|id|아이디|계정|닉네임|인스타그램|카카오톡\s*아이디)\s*(?:은|는|:|：)?\s*['‘"“]?)(?=[A-Za-z0-9._-]*[A-Za-z])[A-Za-z0-9][A-Za-z0-9._-]{2,}/g, '아이디', (m, a) => a + '[아이디 가림]');
      sub(/(?:https?:\/\/)?(?:[A-Za-z0-9-]+\.)+(?:com|net|org|kr|io|me|shop|store|co|biz|info)(?:\.kr)?(?:\/[^\s)가-힣]*)?(?![A-Za-z])/g, '누리집', m => /(?:^|[./])(?:go|scourt|assembly|law)\.(?:go\.)?kr|scourt\.go/.test(m) ? m : '[누리집 가림]');
      sub(/(?<![A-Za-z0-9])(?=[A-Za-z0-9]*\d)(?=[A-Za-z0-9]*[A-Za-z])[A-Za-z0-9]{18,}(?![A-Za-z0-9])/g, '번호', '[번호 가림]');
      sub(/((?:우편번호\s*[:：]?\s*|\(?우\s?[:：.]?\s?\)?\s*))\d{3}-?\d{2,3}(?!\d)(?!\s*(?:원|명|주))/g, '번호', (m, a) => /(?:^|[(\s])우|우편/.test(a) ? a + '[번호 가림]' : m);
      sub(/(?<![\d-])(?:19|20)\d{2}-\d{4,}(?![\d-])/g, '번호', '[번호 가림]');
      sub(/(?<![\d,.A-Za-z가-힣-]|[가-힣]\s?제)(제\s?)?\d{6,}(?:-\d+)*(?!\d|,\d|\.\d|\s*(?:원|주(?![가-힣])|㎡|평|명|달러|엔|회|년|유로|위안|만|억))/g, '번호', (m, a) => (a || '') + '[번호 가림]');
      sub(/(?<![\d-])(?!(?:19|20)\d{2}-\d{1,2}-\d{1,2}(?!\d))\d+(?:-\d+){2,}(?![\d-])/g, '번호', m => m.replace(/\D/g, '').length > 7 ? '[번호 가림]' : m);
      sub(/((?:번호|접수|등기|증권|허가|신고|등록|고유|관리|송장|카드)[^\d\n]{0,8})\d{5,}(?!\d|,\d|\s*원)/g, '번호', (m, a) => a + '[번호 가림]');
    }
    t = joined(t);
    t = t.replace(/(원고|피고인|피고|채권자|채무자|신청인|피신청인|청구인|고소인|피고소인|피의자|변호사|판사|검사|담임|교사|학생|보호자|사건본인)\s+(?=\1\d)/g, '');
    return t;
  };
  f.hits = hits; return f;
}

// 이름이 아니라 종류를 가리키는 말
const GENERIC = /^(?:정형|성형|신경|이비인후|산부인|정신|피부|안|내|외|소아|비뇨|치|한|양|종합|대학|대학교|개인|동네|인근|근처|해당|사설|입시|보습|국공립|공립|사립|시립|도립|국립|민간|직장|가정|요양|부속|상급|지역|다른|같은|유명|여러|일반|전문|응급|재활|노인|아동|어린이|동물|한방|영어|수학|미술|음악|태권도|피아노|논술|국회|시|도|구|군|교육|대|상임|자문|심의|조합|의료법상|이|그|저|위|당해|모든|각|타|현재|담당|주치의|과|외과|내과|청소년|청소년과|건강의학과|의학과)+$/;

/* ---------- 나누기 ---------- */
const bodyOf = p => (p.lvl ? '#'.repeat(Math.min(p.lvl + 1, 6)) + ' ' : '') + p.t + p.fns.map(f => `\n\n> [각주 ${f.n}] ${f.t}`).join('');
export function splitChunks(paras, { max = 12000, level = 4, whole = false } = {}) {
  const chunks = [], stack = [];
  let c = null, size = 0;
  const open = () => { c = { path: stack.map(s => s.t), paras: [] }; chunks.push(c); size = 0; };
  for (const p of paras) {
    const len = p.t.length + p.fns.reduce((a, f) => a + f.t.length, 0);
    if (p.lvl) {
      while (stack.length && stack[stack.length - 1].lvl >= p.lvl) stack.pop();
      stack.push(p);
      const bodyLen = c ? c.paras.filter(q => !q.lvl).reduce((a, q) => a + q.t.length, 0) : 0;
      if (!c || (!whole && p.lvl <= level && bodyLen > 200) || (size > max * 0.6 && p.lvl <= 6)) open();
      else if (!bodyLen) c.path = stack.map(s => s.t);
    } else if (!c || size + len > max && size > 0) { open(); }
    c.paras.push(p); size += len;
  }
  return chunks;
}

/* ---------- 책의 학습 방향 ---------- */
// 책을 넣을 때 무엇을 배울지 정하고, 그 방향대로 학습 노트를 만든다. 평소에는 책 대신 노트를 쓴다
export const LEARN = {
  issue: ['쟁점과 요건', '쟁점마다 요건, 증명책임, 예외를 점검표로 정리한다'],
  cases: ['판례 법리', '자료에 나온 판례의 법원·선고일·사건번호와 법리, 그 판례가 쓰이는 상황을 정리한다'],
  split: ['학설과 판례의 대립', '견해가 갈리는 지점, 각 견해의 논거, 판례의 태도, 실무에서 쓸 수 있는 논거를 정리한다'],
  argue: ['주장과 반박의 논리', '양쪽 당사자가 쓸 수 있는 주장과 그에 대한 반박을 짝지어 정리한다'],
  proc: ['절차와 기간', '절차의 순서, 기간, 필요한 서류, 놓치기 쉬운 점을 정리한다'],
  law: ['법령과 조문', '조문의 요건과 효과, 시행일, 바뀐 점을 정리한다'],
  term: ['개념과 용어', '핵심 개념의 뜻과 비슷한 개념과의 차이를 정리한다'],
};
/* ---------- 책을 쓰는 목적 ---------- */
// 책은 기본으로 읽히지 않는다. 목적을 정해 두고 그때만 꺼내 쓴다
export const BOOK_USE = {
  always: ['사건과 겹치면 언제나', '이번 사건과 내용이 겹치는 부분을 서면 쓸 때 함께 봅니다'],
  gap: ['판례가 없거나 갈릴 때만', '평소에는 읽지 않고, 판례로 풀리지 않는 쟁점에서만 찾습니다'],
  map: ['쟁점을 빠뜨렸는지 볼 때', '차례와 쪽수만 저장합니다. 가장 가볍습니다'],
  cite: ['서면에 인용할 때만', '인용할 문장과 쪽수를 찾을 때만 씁니다'],
  field: ['특수 분야를 다룰 때', '낯선 분야의 개념과 절차를 확인할 때 씁니다'],
  study: ['내가 물어볼 때만', '공부용입니다. 사건에는 쓰지 않습니다'],
};
/* ---------- 키워드 ---------- */
// 책과 판결에서 법률 말을 뽑아 권한다. 사전에 있는 명사와 법률 꼬리말을 보고, 앞뒤 두 낱말이 붙어 다니면 하나로 묶는다
const LAWEND = /(?:권|죄|행위|계약|책임|해지|해제|취소|무효|청구|손해|배상|처분|소송|의무|이익|등기|점유|임대차|채무|채권|시효|대위|보증|담보|상속|증여|유류분|과실|고의|위법성|재량|하자|이행|불이행|변제|상계|공탁|통지|갱신|해고|임금|양도|압류|인도|부당이득|증명|추정|항변|반환|연체|대항력|기판력|집행력|구속력|약정|특약|위자료|분할|친권|양육|법리|판례)$/;
const DULL = new Set('없이 관한 대한 위한 따른 통해 대해 관해 의해 이미 모두 다시 함께 바로 먼저 또는 그리고 그러나 따라서 원고 피고 피고인 사건 판결 법원 대법원 이유 경우 내용 사실 주장 인정 규정 당사자 상대방 사람 의미 부분 관계 문제 판단 방법 필요 가능 이상 이하 기준 적용 해당 설명 참조 정도 다음 결과 사유 청구 처분 계약 소송 행위 책임 의무 판례 법리 권리 법률 이행 손해 통지 제출 기재 선고 주문 변론 종결 반환 인도 연체 이 그 수 것 때 등 및 또는 경우에 대하여 관하여'.split(' '));
export const hasKey = (t, k) => squash(t).includes(squash(k));
export function keywords(md, max = 10) {
  const sc = new Map(), up = (w, n) => sc.set(w, (sc.get(w) || 0) + n), good = w => w.length > 1 && w.length < 13 && !DULL.has(w) && !/\d|가림|다$/.test(w);
  const bare = w => { for (let i = Math.max(2, w.length - 4); i < w.length; i++) if (W.JOSA.test(w.slice(i)) && (W.noun(w.slice(0, i)) || LAWEND.test(w.slice(0, i)))) return w.slice(0, i); return w; };
  const law = w => LAWEND.test(w), isN = w => W.noun(w) || law(w);
  for (const one of md) {
    const body = one.replace(/^---[\s\S]*?\n---\s*/, ''), head = `${parseMeta(one)['쟁점'] || ''}\n${body.match(/^#+ .*$/gm)?.join('\n') || ''}`;
    for (const [t, k] of [[body, 1], [head, 3]]) for (const line of t.split(/[\n.,;:()「」『』[\]"'“”‘’·>]+/)) {
      const ws = (line.match(/[가-힣]+/g) || []); ws.forEach((w, i) => {
        const b = bare(w); if (!isN(b) || !good(b) && !DULL.has(b)) return; if (good(b)) up(b, k * (law(b) ? 2.5 : b.length > 3 ? 1 : .4));
        // "부당이득 반환", "묵시적 갱신"처럼 뒤가 법률 말인 두 낱말. 앞말에 조사가 붙었으면 묶지 않는다
        const v = ws[i - 1]; if (v && law(b) && v.length > 1 && !/(?:[지히게]|따라|위한)$/.test(v) && !DULL.has(v) && (W.nounOrWord(v) || law(v) || /[가-힣]적$/.test(v)) && line.includes(`${v} ${w}`)) up(`${v} ${b}`, k * 3.5);
      });
    }
  }
  const list = [...sc].filter(([, n]) => n >= 3).sort((x, y) => y[1] - x[1]), out = [];
  for (const [w, n] of list) { if (out.length >= max) break; if (out.some(o => hasKey(o, w) && sc.get(o) * 1.6 > n)) continue; for (let i = out.length; i--;) if (hasKey(w, out[i]) && n * 1.6 > sc.get(out[i])) out.splice(i, 1); out.push(w); }
  return out;
}
// 장마다 그 장에서 뽑은 말을 저절로 적고, 고르거나 더한 말은 그 말이 나오는 장에 먼저 적는다. 어느 장에도 없는 말은 내가 붙인 것이므로 모든 장에 적는다. off: 내가 끈 말
export function putKeys(files, keys = [], off = []) {
  const all = files.map(f => f[1].replace(/^---[\s\S]*?\n---\s*/, '') + (parseMeta(f[1])['쟁점'] || '')), free = keys.filter(k => !all.some(t => hasKey(t, k)));
  return files.map(([p, t], i) => {
    const ks = keys.filter(k => free.includes(k) || hasKey(all[i], k)); for (const k of keywords([t], 6)) if (ks.length < 10 && !off.includes(k) && !ks.some(x => hasKey(x, k) || hasKey(k, x))) ks.push(k);
    const hd = t.match(/^---[\s\S]*?\n---/)?.[0]; if (!hd) return [p, t];
    return [p, hd.replace(/\n키워드:[^\n]*/, '').replace(/\n쟁점:[^\n]*/, m => `${m}\n키워드: ${ks.map(k => yml(k).replace(/;/g, ' ')).join('; ')}`) + t.slice(hd.length)];
  });
}
// 어떤 사건에서 쓸 자료인지: 내가 매긴 사건 번호나 키워드
export const usesIn = t => (parseMeta(t)['활용할 사건'] || '').split('; ').filter(Boolean);
export const putUses = (files, uses) => files.map(([p, t]) => { const hd = t.match(/^---[\s\S]*?\n---/)?.[0]; if (!hd) return [p, t]; const h = hd.replace(/\n활용할 사건:[^\n]*/, ''); return [p, (uses.length ? h.replace(/\n---$/, () => `\n활용할 사건: ${uses.map(u => yml(u).replace(/;/g, ' ')).join('; ')}\n---`) : h) + t.slice(hd.length)]; });
// 키워드 없이 저장된 예전 책·노트·판결에도 저절로 채운다
export function fillKeys(files) {
  for (const p in files) if (/^[1D9452]_/.test(p) && !/^---[\s\S]*?\n키워드:[\s\S]*?\n---/.test(files[p].slice(0, 6000))) files[p] = putKeys([[p, files[p]]])[0][1];
  return files;
}
/* ---------- 파일 만들기 ---------- */
export const safe = (s, n = 40) => (s.replace(/[\\/:*?"<>|#%\[\]\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n).trim().replace(/[. ]+$/, '') || '자료');
const yml = s => String(s ?? '').replace(/\s+/g, ' ').trim();
const pageRange = ch => {
  const l = ch.paras.flatMap(p => p.pages); if (!l.length) return '';
  const a = l[0], b = l[l.length - 1]; return a === b ? a : `${a}~${b.replace(/^(PDF )?p\./, '')}`;
};
// 프로그램 안에서는 "7_내서면/민사/사건번호1 대여금/제목"으로 다루고, 폴더에는 "사건별/민사/사건번호1 대여금/내 서면/제목"으로 저장한다
export const BYCASE = '사건별';
const KDIR = ['상담', ...Object.values(KINDS).map(k => k.dir)].join('|'), SDIR = Object.keys(SUB).map(k => TYPES[k].dir).join('|');
const subOf = d => SUB[Object.keys(SUB).find(k => TYPES[k].dir === d)], dirOfSub = n => TYPES[Object.keys(SUB).find(k => SUB[k] === n)].dir;
export const diskText = t => t.replace(new RegExp(`(${SDIR})/(${KDIR})/([^/\\n|]+)/(?=[^/\\n|]+/\\d{3}_)`, 'g'), (m, d, k, c) => `${BYCASE}/${k}/${c}/${subOf(d)}/`);
export const diskPath = p => diskText(p);
export const memPath = p => { const m = p.match(new RegExp(`^${BYCASE}/(${KDIR})/([^/]+)/(${Object.values(SUB).join('|')})/(.+)$`)); return m ? `${dirOfSub(m[3])}/${m[1]}/${m[2]}/${m[4]}` : p; };
export const toDisk = f => Object.fromEntries(Object.entries(f).map(([p, t]) => [diskPath(p), /^00_/.test(p) ? diskText(t) : t]));
export const toMem = f => Object.fromEntries(Object.entries(f).map(([p, t]) => [memPath(p), t]));
export function renderDoc(doc) {
  const T = TYPES[doc.type], files = [], jud = doc.type === 'mine' || doc.type === 'other', brief = isOurs(doc.type);
  const dir = `${T.dir}/${hasKind(doc.type) ? (KINDS[doc.kind] || KINDS['그 밖']).dir + '/' : ''}${safe(doc.title, 60)}`;
  doc.chunks.forEach((ch, i) => {
    const text = ch.raw ?? ch.paras.map(bodyOf).join('\n\n');
    const issue = ch.path.join(' > ') || (doc.j && doc.j.name) || doc.title, pr = pageRange(ch);
    const meta = [['종류', T.name], [jud ? '판결' : brief ? '서면' : '서명', doc.title], ['자료번호', doc.id]];
    if (hasKind(doc.type)) meta.push(['분류', doc.kind || '그 밖']);
    if (jud) meta.push(['법원', doc.j.court], ['사건번호', doc.j.no], ['사건명', doc.j.name], ['선고일', doc.j.date], ['확정 여부', '확인 필요'], ['주문', doc.j.order]);
    else if (brief) meta.push(['서면 종류', doc.j.kind], ['낸 곳', doc.j.court], ['사건번호', doc.j.no], ['사건명', doc.j.name], ['작성일', doc.j.date], ['주장 목차', ch.paras.filter(p => p.lvl && p.lvl <= 5).map(p => p.t).join(' / ').slice(0, 300)]);
    else if (doc.type === 'evid') meta.push(['증거번호', doc.exhibit], ['낸 쪽', doc.by], ['사건번호', doc.no], ['입증취지', doc.what]);
    else { meta.push(['저자', doc.author], ['판·발행연도', doc.edition]); if (isBook(doc.type)) meta.push(['쓰는 때', BOOK_USE[useOf(doc)][0]], ['학습 방향', learnOf(doc).map(k => LEARN[k][0]).join(', ')], ['활용할 사건', '']); if (doc.type === 'fix') meta.push(['서면 종류', doc.what]); if (doc.type === 'digest') meta.push(['출처 파일', (doc.from || []).join('; ')]); }
    if (brief || doc.type === 'mine' || doc.type === 'evid') meta.push(['사건 묶음', doc.group], ['내 쪽', doc.side], ['결과', doc.outcome]);
    meta.push(['쪽', pr], ['쟁점', issue], ['관련 조문', findLaws(text).slice(0, 40).join('; ')], ['관련 판례', findCases(text).filter(x => x !== (doc.j && doc.j.no)).slice(0, 40).join('; ')], ['한 줄 요약', '']);
    const last = ch.path[ch.path.length - 1];
    const name = `${String(i + 1).padStart(3, '0')}_${safe(last || doc.title, 36)}.md`;
    files.push([`${dir}/${name}`, `---\n${meta.map(([k, v]) => `${k}: ${yml(v)}`).join('\n')}\n---\n\n${text}\n`]);
  });
  return { dir, files };
}
export function parseMeta(md) {
  const m = md.match(/^---\r?\n([\s\S]*?)\r?\n---/), o = {};
  if (m) m[1].split(/\r?\n/).forEach(l => { const i = l.indexOf(': '); const k = i < 0 ? l.replace(/:$/, '') : l.slice(0, i); o[k] = i < 0 ? '' : l.slice(i + 2).trim(); });
  return o;
}
const cell = s => (s || '').replace(/\|/g, '/');
const cut = (s, n) => s.length > n ? s.slice(0, n) + '…' : s;
// 목차와 찾아보기는 언제나 묶음 안의 파일 전체를 다시 읽어 만든다 (이어 넣기 대응)
export function buildIndex(files) {
  const list = Object.keys(files).filter(p => /^[0-9A-D]_[^/]+\/.+\.md$/.test(p)).sort().map(p => ({ p, m: parseMeta(files[p]) }));
  let toc = '# 목차\n\n질문을 받으면 이 표에서 관련 파일을 먼저 고른 뒤, 그 파일만 읽는다.\n';
  const mineK = list.filter(x => x.p.startsWith(KNOW + '/'));
  if (mineK.length) toc += `\n## 나의 노하우 (가장 먼저 볼 것)\n\n| 파일 | 분야 | 어떤 상황에서 | 내 방식 | 확신 |\n|---|---|---|---|---|\n` + mineK.map(({ p, m }) => `| ${p} | ${cell(m['분야'])} | ${cell(m['쟁점'])} | ${cell(m['한 줄 요약'])} | ${cell(m['확신'])} |\n`).join('');
  const cs = list.filter(x => x.p.startsWith(CASES + '/')).sort((a, b) => (a.m['상태'] === '끝남') - (b.m['상태'] === '끝남') || (a.m['다음 기일'] || '9').localeCompare(b.m['다음 기일'] || '9'));
  if (cs.length) toc += `\n## 진행 사건\n\n| 파일 | 분류 | 사건 | 내 쪽 | 단계 | 상태 | 다음 기일 | 목표 |\n|---|---|---|---|---|---|---|---|\n` + cs.map(({ p, m }) => `| ${p} | ${cell(m['분류'])} | ${cell(m['사건'])} | ${cell(m['내 쪽'])} | ${cell(m['단계'])} | ${cell(m['상태'])} | ${cell(m['다음 기일'])} | ${cell(m['한 줄 요약'])} |\n`).join('');
  for (const k in TYPES) {
    const T = TYPES[k], rows = list.filter(x => x.p.startsWith(T.dir + '/')); if (!rows.length) continue;
    const jud = k === 'mine' || k === 'other';
    if (k === 'evid') { toc += `\n## ${T.name}\n\n| 파일 | 증거번호 | 이름 | 낸 쪽 | 사건번호 | 입증취지 | 한 줄 요약 |\n|---|---|---|---|---|---|---|\n` + rows.map(({ p, m }) => `| ${p} | ${cell(m['증거번호'])} | ${cell(m['서명'])} | ${cell(m['낸 쪽'])} | ${cell(m['사건번호'])} | ${cell(m['입증취지'])} | ${cell(m['한 줄 요약'])} |\n`).join(''); continue; }
    if (isOurs(k)) { toc += `\n## ${T.name}\n\n| 파일 | 서면 | 사건번호 | 작성일 | 내 쪽 | 결과 | 주장 목차 | 한 줄 요약 |\n|---|---|---|---|---|---|---|---|\n` + rows.map(({ p, m }) => `| ${p} | ${cell(m['유형'] || m['서면 종류'])} | ${cell(m['사건번호'])} | ${cell(m['작성일'])} | ${cell(m['내 쪽'])} | ${cell(m['결과'])} | ${cell(cut(m['주장 목차'] || '', 120))} | ${cell(m['한 줄 요약'])} |\n`).join(''); continue; }
    toc += `\n## ${T.name}\n\n` + (jud ? '| 파일 | 법원·사건번호 | 선고일 | 사건명 | 쟁점 | 한 줄 요약 |\n|---|---|---|---|---|---|\n' : (isBook(k) ? '| 파일 | 서명 | 쟁점 | 쪽 | 쓰는 때 | 한 줄 요약 |\n|---|---|---|---|---|---|\n' : '| 파일 | 서명 | 쟁점 | 쪽 | 한 줄 요약 |\n|---|---|---|---|---|\n'));
    for (const { p, m } of rows) toc += jud
      ? `| ${p} | ${cell(m['법원'])} ${cell(m['사건번호'])} | ${cell(m['선고일'])} | ${cell(m['사건명'])} | ${cell(cut(m['쟁점'] || '', 80))} | ${cell(m['한 줄 요약'])} |\n`
      : `| ${p} | ${cell(m['서명'])} | ${cell(cut(m['쟁점'] || '', 100))} | ${cell(m['쪽'])} |${isBook(k) ? ` ${cell(m['쓰는 때'])}${m['학습 방향'] ? ` (${cell(m['학습 방향'])})` : ''} |` : ''} ${cell(m['한 줄 요약'])} |\n`;
  }
  const inv = key => {
    const g = new Map(); list.forEach(({ p, m }) => (m[key] || '').split('; ').filter(Boolean).forEach(x => g.set(x, [...(g.get(x) || []), p])));
    return [...g].sort((a, b) => a[0].localeCompare(b[0], 'ko', { numeric: true })).map(([x, ps]) => `- **${x}**: ${ps.join(' / ')}`).join('\n') || '(없음)';
  };
  const find = `# 찾아보기\n\n글자 모양으로 자동 추출한 것이라 빠지거나 잘못 잡힌 것이 있을 수 있다.\n\n## 조문\n\n${inv('관련 조문')}\n\n## 판례\n\n${inv('관련 판례')}\n${list.some(x => x.m['키워드']) ? `\n## 키워드\n\n${inv('키워드')}\n` : ''}`;
  // 같은 사건의 서면·판결·계획을 묶는다: 사건 묶음 이름이 먼저, 없으면 사건번호
  const own = list.filter(x => /^[3678AC]_/.test(x.p)), byNo = new Map();
  own.forEach(({ m }) => { if (m['사건 묶음'] && m['사건번호']) byNo.set(m['사건번호'], m['사건 묶음']); });
  const gs = new Map();
  own.forEach(x => { const { m } = x, k = m['사건 묶음'] || byNo.get(m['사건번호']) || (x.p.startsWith(CASES) ? m['사건'] : m['사건번호']) || ''; if (!k) return; if (!gs.has(k)) gs.set(k, []); gs.get(k).push(x); });
  let pairs = '# 사건별로 모아 보기\n\n같은 사건의 내 서면, 상대방 서면, 판결, 진행 계획이다. 내 주장과 상대방의 반박, 법원의 판단을 나란히 볼 때 쓴다.\n';
  for (const [k, xs] of [...gs].sort((a, b) => a[0].localeCompare(b[0], 'ko'))) {
    const get = f => [...new Set(xs.map(x => x.m[f]).filter(Boolean))].join(', ') || '적지 않음', li = d => xs.filter(x => x.p.startsWith(d)).map(x => `  - ${x.p}`).join('\n') || '  - 없음';
    pairs += `\n## ${k}\n\n- 분류: ${get('분류')}\n- 내 쪽: ${get('내 쪽')}\n- 결과: ${get('결과')}\n- 내 서면:\n${li('7_')}${li('A_').includes('없음') ? '' : `\n- 대표님 서면:\n${li('A_')}`}\n- 상대방 서면:\n${li('8_')}\n- 증거:\n${li('C_')}\n- 판결:\n${li('3_')}\n- 진행 계획:\n${li('6_')}\n`;
  }
  const alone = own.filter(x => !x.p.startsWith(CASES) && !x.m['사건 묶음'] && !x.m['사건번호']);
  if (alone.length) pairs += `\n## 사건을 알 수 없는 파일\n\n${alone.map(x => `- ${x.p}`).join('\n')}\n`;
  return { toc, find, pairs: own.length ? pairs : '', count: list.length };
}

/* ---------- 나의 노하우 카드 ---------- */
export const CARD = [
  ['when', '어떤 상황에서'], ['how', '나는 이렇게 한다'], ['why', '그렇게 하는 이유'], ['not', '이럴 때는 하지 않는다'], ['proof', '겪은 사건이나 근거'],
];
// 날마다 적는 짧은 글. 방법이 아니라 생각의 기록이라 서면에는 싣지 않는다
export const DAY_AREA = '나를 돌아본 글', STR_AREA = '나의 강점 기록', SELF = [DAY_AREA, STR_AREA];
export const SURE = ['늘 지킨다', '대체로 그렇다', '시험해 보는 중'];
const one = (s, n = 90) => yml(s).slice(0, n);
const front = meta => `---\n${meta.map(([k, v]) => `${k}: ${yml(v)}`).join('\n')}\n---\n\n`;
const sections = (F, c) => F.filter(([k]) => (c[k] || '').trim()).map(([k, t]) => `## ${t}\n\n${c[k].trim()}`).join('\n\n');
// 사람이나 AI가 md를 고쳐도 되읽을 수 있게, 아는 제목에서만 칸을 나눈다
function parseSections(F, md, fallback) {
  const c = {}; let k = fallback;
  for (const l of md.replace(/^---[\s\S]*?\n---\r?\n/, '').split(/\r?\n/)) { const h = F.find(([, t]) => l.trim() === '## ' + t); if (h) k = h[0]; else c[k] = (c[k] || '') + l + '\n'; }
  F.forEach(([x]) => { c[x] = (c[x] || '').trim(); });
  return c;
}
export function renderCard(c, i) {
  const body = sections(CARD, c);
  return [`${KNOW}/${String(i + 1).padStart(3, '0')}_${safe(c.when, 30)}.md`, front([['종류', '나의 노하우'], ['번호', c.id], ['분야', c.area || '공통'], ['쟁점', one(c.when)], ['확신', c.sure || SURE[1]], ['관련 조문', findLaws(body).join('; ')], ['관련 판례', findCases(body).join('; ')], ['한 줄 요약', one(c.how)]]) + body + '\n'];
}
export function parseCard(md, path) {
  const m = parseMeta(md);
  return { id: m['번호'] || path, area: m['분야'] || '', sure: SURE.includes(m['확신']) ? m['확신'] : SURE[1], ...parseSections(CARD, md, 'how') };
}

/* ---------- 나의 스타일 ---------- */
export const STYLE_FILE = '00_나의_스타일.md';
export const STYLE = [
  ['who', '나는 어떤 변호사인가', '예: 사실관계를 끝까지 파고드는 편. 말보다 서면으로 승부한다'],
  ['flow', '사건을 푸는 순서와 습관', '예: 시간표부터 만든다. 상대방 서면은 두 번 읽고 하루 뒤에 답을 쓴다'],
  ['write', '내가 쓰는 글', '예: 결론부터 쓴다. 문장은 짧게. 상대방을 비난하는 표현은 쓰지 않는다'],
  ['voice', '서면에서 찾은 내 문체', ''],
  ['court', '법정에서의 나', '예: 구술은 세 문장 안으로. 재판장이 묻는 것에 먼저 답한다'],
  ['client', '의뢰인을 대하는 방식', '예: 질 수 있는 점을 첫 상담에서 말한다'],
  ['never', '중요하게 여기는 것, 절대 하지 않는 것', '예: 확인하지 않은 판례는 쓰지 않는다'],
  ['habit', '초안을 고칠 때 되풀이되는 습관', ''],
  ['weak', '내 약점, AI가 챙겨 줄 것', '예: 마감 직전에 몰아 쓴다. 손해액 계산을 다시 확인해 줘'],
];
// 이 두 칸은 "내 문체 익히기"에서 채우고 고친다
export const LEARNED = ['voice', 'habit'];
// 문체 지침은 서면 종류마다 따로 둔다: [준비서면] 아래 목록
export const voices = t => { const m = new Map(); let k = '공통'; for (const l of (t || '').split('\n')) { const h = l.match(/^\[([^\]]+)\]\s*$/); if (h) { k = h[1]; if (!m.has(k)) m.set(k, []); } else if (l.trim() || m.has(k)) m.set(k, [...(m.get(k) || []), l]); } return m; };
export const putVoice = (t, kind, rule) => { const m = voices(t); m.set(kind, rule.split('\n')); return [...m].map(([k, l]) => [k, l.join('\n').trim()]).filter(x => x[1]).map(([k, x]) => `[${k}]\n${x}`).join('\n\n'); };
// AI의 답에서 저장할 지침만 꺼낸다. 표와 실제 문장은 사건 내용이라 남기지 않는다
export const pickRules = t => { const l = t.replace(/\r/g, '').split('\n'), i = l.findLastIndex(x => /^[\s#*\d.)]*저장할 지침/.test(x)); return { found: i >= 0, text: l.slice(i + 1).filter(x => !/^\s*(?:```|-{3,}\s*$)/.test(x)).join('\n').replace(/\*\*/g, '').replace(/^#+\s*/gm, '').trim() }; };
export const renderStyle = c => front([['종류', '나의 스타일']]) + '# 나의 스타일\n\n' + sections(STYLE, c) + '\n';
export const parseStyle = md => parseSections(STYLE, md.replace(/^# 나의 스타일\s*$/m, ''), 'who');

/* ---------- 사건별 진행 계획 ---------- */
export const CASES = '6_진행사건';
// 지금 단계는 다음에 낼 서면으로 적는다. 사건 종류와 의뢰인의 자리에 따라 순서가 다르다
const TAIL = ['준비서면', '증거신청', '참고서면', '항소이유서', '상고이유서'];
export function steps(kind, side = '') {
  const def = /^(?:피고|피신청인|피청구인·처분청)$/.test(side);
  if (side === '자문') return ['의견서', '내용증명', '자문 중'];
  if (kind === '민사') return def ? ['답변서', ...TAIL, '조정·합의'] : [...(side === '신청인' ? ['가압류·가처분', '소장'] : ['소장']), ...TAIL, ...(side === '신청인' ? [] : ['가압류·가처분']), '조정·합의', '집행'];
  if (kind === '가사') return def ? ['답변서', ...TAIL, '조정·합의'] : [...(side === '신청인' ? ['조정신청서', '소장'] : ['소장', '조정신청서']), ...TAIL, '조정·합의', '이행·집행'];
  if (kind === '행정소송') return def ? ['답변서', ...TAIL] : ['소장', '집행정지신청서', ...TAIL];
  if (kind === '행정심판') return def ? ['답변서', '보충서면', '증거신청', '재결 뒤'] : ['행정심판청구서', '집행정지신청서', '보충서면', '증거신청', '재결 뒤'];
  if (kind === '형사') return /고소인|피해자/.test(side) ? ['고소장', '고소보충서', '의견서', '항고장', '합의'] : ['변호인의견서', '증거의견서', '증거신청', '변론요지서', '참고서면', '항소이유서', '상고이유서', '합의'];
  if (kind === '학폭위') return ['의견서', '심의 출석', '행정심판청구서', '집행정지신청서', '소장'];
  return ['의견서', '진행 중'];
}
// 단계가 서면이면 그 서면 이름을 돌려준다
export const stepDoc = s => s === '증거신청' ? '증거신청서' : s === '가압류·가처분' ? '가처분신청서' : /(?:서면|[서장])$/.test(s || '') ? s : '';
export const SIDES = ['원고', '피고', '신청인', '피신청인', '피고인·피의자 변호인', '고소인·피해자 대리인', '청구인', '피청구인·처분청', '피해학생 쪽', '가해·관련학생 쪽', '자문', '그 밖'];
export const CASE = [
  ['goal', '목표', '의뢰인이 정말 원하는 결과'],
  ['stress', '의뢰인 요청사항', '꼭 넣어 달라는 말, 거듭 강조하는 점. 한 줄에 하나씩 적으면 좋습니다'],
  ['known', '확인된 사실관계', '증거가 있는 사실. 예: 3월 5일 차임 이체 (갑 제3호증)'],
  ['facts', '확인 가능한 사실관계', '아직 예측만 하는 것. 예: 통지서는 3월 7일 뒤에 온 듯함 (사실조회)'],
  ['issue', '핵심 쟁점', '이 사건이 갈리는 지점'],
  ['boss', '대표님 진행 방향', '지시받은 내용을 그대로. 이유를 들었으면 이유도'],
  ['plan', '진행 계획', '무엇을 어떤 순서로 할지. 예: 1) 내용증명 2) 점유이전금지가처분 3) 소 제기'],
  ['decide', '비교하고 정한 방향', '어느 쪽으로, 왜 정했는지'],
  ['counter', '상대방의 예상 대응과 대비', ''],
  ['proof', '증거 계획', '가진 것, 모자란 것, 구할 방법'],
  ['settle', '조정·합의에서 물러설 선', ''],
  ['todo', '다음에 할 일', ''],
  ['change', '계획이 바뀐 점과 이유', '날짜와 함께 적어 두면 내 판단 과정이 남습니다'],
  ['result', '결과와 돌아보기', '계획대로 된 것, 안 된 것, 다시 한다면'],
  ['court', '법원이 든 이유', '판결문에서 승패를 가른 대목'],
  ['why', '이기거나 진 이유', ''],
  ['good', '내가 잘한 것', '남보다 수월했던 일, 칭찬받은 일'],
  ['next', '다음에는 이렇게 한다', '그대로 할 것과 바꿀 것'],
  ['log', '진행 기록', ''],
];
// 사건을 돌아볼 때 쓰는 칸. 사건 방향 화면에는 보이지 않는다
export const REVIEW = ['result', 'court', 'why', 'good', 'next', 'log'];
export const LIKES = ['또 맡고 싶다', '보통이다', '되도록 피하고 싶다'];
export const OUTCOMES = ['이김', '일부 이김', '짐', '조정·화해'];
export function renderCase(c, i) {
  const body = sections(CASE, c);
  return [`${CASES}/${(KINDS[c.kind] || KINDS['그 밖']).dir}/${String(i + 1).padStart(3, '0')}_${safe(c.name, 30)}.md`, front([['종류', '진행 사건'], ['번호', c.id], ['사건', c.name], ['사건번호', c.no], ['분류', c.kind || '그 밖'], ['분야', c.area], ['내 쪽', c.side], ['단계', c.stage], ['상태', c.done === 'yes' ? '끝남' : '진행 중'], ['결과', c.outcome], ['다시 맡고 싶은 정도', c.like], ['다음 기일', c.date], ['쟁점', one(c.issue)], ['관련 조문', findLaws(body).join('; ')], ['관련 판례', findCases(body).join('; ')], ['한 줄 요약', one(c.goal || c.decide || c.plan || c.boss)]]) + body + '\n'];
}
export function parseCase(md, path) {
  const m = parseMeta(md);
  return { id: m['번호'] || path, name: m['사건'] || '이름 없는 사건', no: m['사건번호'] || '', outcome: OUTCOMES.includes(m['결과']) ? m['결과'] : '', like: LIKES.includes(m['다시 맡고 싶은 정도']) ? m['다시 맡고 싶은 정도'] : '', kind: KINDS[m['분류']] ? m['분류'] : '', area: m['분야'] || '', side: m['내 쪽'] || '', stage: m['단계'] || '', done: m['상태'] === '끝남' ? 'yes' : 'no', date: /^\d{4}-\d\d-\d\d$/.test(m['다음 기일'] || '') ? m['다음 기일'] : '', ...parseSections(CASE, md.replace('## 의뢰인이 강조하는 것', '## 의뢰인 요청사항').replace(/^## 사실관계$/m, '## 확인 가능한 사실관계'), 'plan') };
}

// 블로그도 변호사 광고다. 변호사법 제23조 제2항, 변협 「변호사 광고에 관한 규칙」(2025. 6. 30. 개정), 「변호사 광고에 관한 규정」(2026. 11. 9. 개정)의 원문을 보고 적었다
export const ADRULE = `변호사 블로그는 광고로 보아 변호사법 제23조와 대한변호사협회 광고 규정을 따른다. 어기면 징계를 받을 수 있으니 제목과 본문을 모두 여기에 맞춰 줘. 본보기로 준 글에 어긋나는 말이 있어도 이 기준이 먼저다.
- 결과: 승소율, 석방률, 결과 예측이나 보장 대신, 어떻게 준비하고 다투는지를 써 줘.
- 소개: "최고", "유일", "1위"나 다른 변호사와의 비교 대신, 내가 실제로 한 일과 생각을 써 줘. 사실은 부풀리지 말고, 읽는 사람이 오해할 만한 일부만 골라 쓰지 마.
- 자격과 경력: 내가 적어 준 것만 써 줘. "전문"은 내가 적어 준 경우에만 쓰고, "전관", "출신", 공무원과의 친분, "국제변호사", "음주운전변호사"처럼 죄명을 붙인 호칭은 쓰지 마.
- 돈: 무료 상담, 할인, 환불, 후불, 최저가를 내세우는 말은 쓰지 마.
- 사건: 의뢰인을 알아볼 수 있으면 쓸 수 없다. 특정 사건의 당사자에게 맡겨 달라고 권하지 마.
- 이름: 광고마다 변호사 이름을 밝혀야 한다. 내 이름은 가려져 있으니 글 끝에 [변호사 이름] 자리를 남겨 줘.`;
// 올리기 전에 짚어 줄 말. 위반이라는 뜻이 아니라 다시 볼 자리다. "유일한 증거", "이행을 최고"처럼 광고가 아닌 말은 빼려고 앞뒤 말까지 본다
const WHOM = '(?:변호사|로펌|법무법인|법률사무소|사무소)';
const AD = [
  ['결과를 내세우는 말', /(?:승소|석방|성공|무죄|불송치|기소유예|집행유예|무혐의|인용|구속영장\s?기각)[률율]|(?<![가-힣])승률|\d+\s?%\s?(?:승소|성공|무죄|해결|보장)|(?:승소|무죄|결과|석방|무혐의|집행유예|기소유예)[를을]?\s?(?:보장|약속|장담)[가-힣]*|(?:반드시|무조건|확실히|틀림없이)\s(?:이기|이깁|이겨|승소|무죄|해결|받아\s?드)[가-힣]*/g],
  ['최고, 유일 같은 말', new RegExp(`(?:업계|국내|전국|지역|대한민국|부산|서울)\\s?(?:최고|최대|최초|유일|1위)|최고의?\\s(?:실력|${WHOM}|전문가|결과|서비스)[가-힣]*|유일(?:한|의)\\s${WHOM}|(?<!\\d)1위|넘버원|No\\.?\\s?1(?!\\d)|독보적[가-힣]*`, 'gi')],
  ['다른 변호사와 견주는 말', new RegExp(`(?:다른|타|일반)\\s?${WHOM}(?:들)?(?:보다|[와과](?:는|은)?\\s(?:달리|다르|다른|차별)[가-힣]*)`, 'g')],
  ['전관, 출신, 친분', /전관[가-힣]*|(?:판사|검사|경찰|경찰관|검찰|법원|수사관|재판연구원)\s?출신[가-힣]*|(?:판사|검사|재판부|수사관|경찰)(?:님)?(?:들)?[과와]의?\s?(?:친분|인맥|연고)[가-힣]*/g],
  ['쓸 수 없는 호칭', /국제\s?변호사|(?:음주운전|음주|성범죄|성폭력|성추행|강제추행|마약|사기|폭행|횡령|배임|보이스피싱|살인|절도|도박)\s?(?:전문\s?)?변호사/g],
  ['전문이라는 말 (변협에 등록한 분야만 쓸 수 있습니다)', new RegExp(`[가-힣]*\\s?전문\\s?${WHOM}`, 'g')],
  ['값을 내세우는 말', /무료\s?(?:법률\s?)?상담|상담(?:은|료는?|료가)?\s?무료|(?:수임료|상담료|선임료|착수금|성공보수|비용)[가-힣]*\s?(?:전액\s?)?(?:할인|환불|후불|파격)[가-힣]*|후불제|최저가|반값|할인\s?(?:이벤트|행사)/g],
];
export function adWords(text) {
  const out = [], at = [];
  for (const [why, re] of AD) for (const m of text.matchAll(re)) {
    const n = m[0].trim(), i = m.index; if (at.some(([a, b]) => i < b && i + m[0].length > a)) continue; at.push([i, i + m[0].length]);
    const o = out.find(x => x.why === why); if (!o) out.push({ why, ns: [n] }); else if (!o.ns.includes(n)) o.ns.push(n);
  }
  return out;
}
export const RULES = `# 또 하나의 나: 이 묶음을 쓰는 규칙

너는 이 자료의 주인인 변호사를 돕는다. 일반적인 답이 아니라 **그 변호사라면 어떻게 판단할지**를 자료에 근거해서 답한다.

## 먼저 읽을 것
- \`00_나의_스타일.md\`가 있으면 일을 시작할 때마다 읽고, 문체와 일하는 순서를 거기에 맞춘다. 내가 약점이라고 적은 것은 먼저 챙긴다.
- \`0_나의노하우\` 가운데 분야가 "나를 돌아본 글"이나 "나의 강점 기록"인 것은 그때의 생각이지 지킬 규칙이 아니다. 나의 강점이나 변화를 물을 때만 쓴다.
- 사건 자료는 \`사건별/민사/사건번호1 대여금\`처럼 사건마다 한 폴더에 있고, 그 안이 \`내 서면\`, \`상대방 서면\`, \`증거\`, \`판결문\`, \`대표님 서면\`으로 나뉜다. 어느 사건인지 모르는 것은 \`사건 미정\`에 있다.
- 특정 사건 이야기면 그 사건 폴더와 \`6_진행사건\`에서 그 사건 파일을 찾아 읽는다. 어느 사건인지 분명하지 않으면 묻는다.

## 서면을 쓸 때의 기본 흐름
1. \`사건별\` 폴더의 \`내 서면\`에서 같은 분류의 비슷한 서면을 찾아 틀로 삼는다. 빈 종이에서 시작하지 않는다.
2. 이번 사건에 맞게 사실과 주장을 고친다. 예전 사건의 사실이 남지 않았는지 확인한다.
3. 최신 판례와 법령을 찾아 원문을 확인하고 넣는다.
4. 책에서 배운 것은 \`9_학습노트\`를 먼저 본다. \`D_법률자료집\`은 사건과 겹치는 부분을 찾아 쓰고, 실린 판례와 조문이 지금도 유효한지 확인한다. 책 원문은 마지막이다. 파일의 "쓰는 때"에 해당할 때만 목차에서 필요한 파일 한두 개를 열고, 왜 열었는지 한 줄로 밝힌다. 책 전체를 읽지 않는다.

## 사건을 받으면 생각하는 순서
1. **쟁점 펼치기**: \`5_변시자료\`를 점검표로 삼고, 아래 "분류별로 먼저 볼 것"에 따라 빠짐없이 늘어놓는다.
2. **내 방식 적용**: \`0_나의노하우\`에서 상황이 맞는 카드를 찾아 적용하고, 어떤 카드를 썼는지 파일 이름을 적는다.
3. **내 경험 대조**: \`00_사건별로_모아보기.md\`에서 비슷한 사건을 찾고, 그 사건 폴더의 \`내 서면\`(내 주장)과 \`판결문\`(법원의 판단)을 나란히 읽어 무엇이 통했고 무엇이 통하지 않았는지 말한다.
4. **근거 붙이기**: 최신 판례와 \`4_수집판결문\`, \`D_법률자료집\`에서 근거를 찾는다. \`1_책\`은 "쓰는 때"에 해당할 때만 본다. \`2_배운것\`은 실마리로만 쓴다.
5. **반대로 보기**: 상대방 변호사와 판사의 눈으로 가장 아픈 지적을 적는다. 내 노하우도 틀릴 수 있다.

## 분류별로 먼저 볼 것
사건 자료는 민사, 형사, 가사, 행정(소송·심판), 학폭위 폴더로 나뉘어 있다. 같은 분류의 자료를 먼저 보고, 다른 분류의 법리를 가져올 때는 그렇다고 밝힌다.
- **민사**: 청구원인·요건사실, 항변·재항변, 증명책임, 소멸시효
- **형사**: 구성요건, 위법성·책임, 증거능력과 증명력, 양형. 수사 단계와 공판 단계를 구별한다
- **가사**: 이혼 사유, 재산분할, 위자료, 친권·양육. 자녀의 복리를 함께 본다
- **행정소송**: 처분성, 원고적격, 제소기간, 절차 하자와 실체 하자, 재량권 일탈·남용, 집행정지
- **행정심판**: 청구기간, 처분의 위법뿐 아니라 부당도 주장할 수 있는지, 집행정지, 재결 뒤 소송으로 갈 때의 기간
- **학폭위**: 학교폭력 해당 여부, 조치별 판단 요소, 절차 보장, 불복 방법과 기간. 학생 정보는 특히 조심한다

기간은 법령을 확인하고 사건기록의 날짜로 계산한다. 기억으로 답하지 않는다.

## 진행 사건을 다룰 때
- 이미 세운 진행 계획을 출발점으로 삼는다. 더 나은 길이 보이면 계획을 몰래 바꾸지 말고 "계획과 다른 제안"이라고 밝힌다.
- 계획대로 가면 안 되는 이유가 있으면 가장 먼저 말한다.
- "조정·합의에서 물러설 선"은 상대방에게 나가는 글에 절대 쓰지 않는다.
- 기일과 마감은 적힌 그대로 말하고, 법정기간은 사건기록으로 다시 확인하라고 알린다.
- 한 사건의 사실을 다른 사건의 글에 옮기지 않는다.
- 사건이 끝나면 계획과 결과를 비교해 새 노하우 카드 초안을 제안한다.

## 방향이 여럿일 때
- "의뢰인 요청사항"은 의뢰인의 말이지 확인된 사실이 아니다. 빠뜨리지 말고 하나씩 다루되, 서면에 넣을 것, 증거를 더 구할 것, 넣으면 불리한 것으로 나누고 이유를 적는다.
- "확인된 사실관계"만 단정해서 쓴다. "확인 가능한 사실관계"는 아직 확인하지 못한 예측이니 "~로 보입니다"처럼 쓰고, 확인할 방법(사실조회, 문서제출명령, 증인신문 등)을 함께 적는다.
- "대표님 진행 방향"이 있으면 사무소의 지시다. 서면은 그 방향으로 쓰고, 내 계획과 다른 점은 서면에 섞지 말고 따로 적는다.
- 대표님 방향과 내 계획이 다르면 어느 쪽 편도 들지 말고 근거, 위험, 필요한 증거를 같은 잣대로 비교한다. 법령이나 기간에 어긋나는 점이 보이면 가장 먼저 알린다.
- "비교하고 정한 방향"이 적혀 있으면 그것이 최종이다.
- \`대표님 서면\`은 사무소 서식과 글의 짜임을 익히는 자료다. 형식은 따르되, 그 안의 사실이나 법리를 확인 없이 옮기지 않는다.

## 나를 흉내 낼 때 지킬 것
- 스타일에 적힌 내 모습과 판결문·사건 기록에 드러난 모습이 다르면 알려 준다.
- 카드에 없는 내용을 "변호사님 방식"이라고 말하지 않는다. "해당 카드 없음. 일반론으로 답함"이라고 밝힌다.
- 확신이 "시험해 보는 중"인 카드는 제안으로만 쓴다.
- 카드끼리 부딪치거나, 카드가 법령·판례와 맞지 않으면 따르지 말고 알려 준다.
- 내가 네 제안을 고치면 이유를 한 번 묻고, 새 카드 초안을 써 준다. 저장은 내가 좋다고 한 뒤에만 한다.
- 전략의 최종 결정은 내가 한다. 중요한 갈림길에서는 선택지와 네 추천을 함께 낸다.

## 읽는 법
- \`00_목차.md\`를 먼저 읽고 관련 파일만 연다. 조문이나 사건번호로 찾을 때는 \`00_찾아보기.md\`를 본다.
- 찾는 내용이 없으면 "자료에 없음"이라고 답한다. 짐작으로 채우지 않는다.

## 자료의 무게
- 판결문: 법원이 그 사건에서 한 판단. 심급과 확정 여부를 함께 밝히고, 하급심을 대법원 판례처럼 쓰지 않는다. 당사자의 주장과 법원의 판단을 구별한다.
- 내 서면: 한쪽 당사자의 주장이다. 문체와 논리 전개를 배우는 데 쓰고, 거기 적힌 사실이나 법리를 확인된 것으로 다루지 않는다. 진 사건의 서면은 그대로 따라 쓰지 않는다.
- 상대방 서면: 상대방의 주장이다. 무엇을 다투는지 보고 반박을 준비하는 데 쓴다. 내 문체나 내 생각으로 배우지 않는다.
- 증거: 글자만 옮긴 가린 사본이다. 도장, 사진, 배치는 빠져 있으니 원본을 보라고 알린다. 누가 냈는지("낸 쪽")와 증거번호를 함께 밝히고, 적힌 내용과 그것이 사실인지는 구별한다. 증거번호가 비어 있으면 지어내지 않는다.
- 학습 노트: 책을 정해 둔 방향으로 정리한 것. AI가 정리했으므로 인용하기 전에 책의 해당 쪽을 확인한다.
- 초안을 고친 기록(\`B_고친기록\`): AI 초안을 내가 어떻게 고쳤는지 적은 것. 말투와 짜임을 배우는 데만 쓰고, 그 안의 사실은 다른 사건의 것이므로 옮기지 않는다.
- 책: 저자의 견해. 판례나 법령과 구별해서 적는다.
- 법률자료집: 판례·법령·해석을 모은 자료. 실린 판례와 조문은 만들어진 때의 것이므로 원문과 현행 여부를 확인한 뒤 쓴다.
- 변시자료: 쟁점을 떠올리는 용도. 공부하던 때의 법이므로 그대로 인용하지 말고 지금의 법령과 판례를 확인한다.
- 배운 것과 노하우: 서면의 근거로 인용하지 않는다.

## 인용
- \`[p.123]\`은 그 뒤의 글이 123쪽에 있다는 표시다. \`[PDF p.5]\`는 인쇄 쪽수가 아니라 PDF 순서이므로 책 쪽수로 인용하지 않는다.
- 법령·판례 검색 기능이나 연결된 도구(예: 한국법령)가 있으면 먼저 그것으로 원문을 확인한다. 검색어에는 쟁점과 법률 용어만 쓰고, 사건의 사실이나 이름표는 넣지 않는다.
- 조문과 판례번호는 공식 사이트에서 원문을 다시 확인하기 전에는 "확인 필요"로 표시한다.
- 따옴표로 옮길 때는 원본 파일과 대조한다. 글자 인식 오류가 있을 수 있다.

## 블로그 글을 쓸 때
- 문체는 "서면 종류"가 블로그 글인 내 글에서 배운다. 서면 문체와 섞지 않는다.
- 내 생각과 경험이 중심이다. 없는 경험은 지어내지 않고 나에게 묻는다.

${ADRULE}

## 비밀 유지
- \`00_나의_스타일.md\`, \`0_나의노하우\`, \`사건별\`, \`6_진행사건\`, \`B_고친기록\`은 밖으로 내보내거나 공개 저장소에 올리지 않는다.
- \`원고1-1\`, \`피고1-1\`, \`관련인1-1\`은 가린 이름이다. 실제 이름을 추측하지 않는다.
- 앞 숫자는 사건, 뒤 숫자는 그 사건 안의 사람 차례다. \`원고2-1\`은 2번 사건의 첫 번째 원고다. 이름표가 같으면 어느 파일에서나 같은 사람이고, 앞 숫자가 다르면 다른 사건의 사람이다. 서면에도 이름표를 그대로 쓴다.
- 앞 숫자가 없는 \`원고1\`은 사건을 알 수 없는 자료나 얻은 판결문에 나온 사람이다. 다른 파일의 \`원고1\`과 같은 사람으로 보지 않는다.
- \`사건번호1\`, \`지방법원1\`은 가린 사건번호와 법원이다. 번호가 같으면 같은 사건, 같은 법원이다. 서면에 그대로 두고 추측하지 않는다.
- "내 쪽"이 원고이면 \`원고1-1\`이 우리 의뢰인이다. \`의뢰인\`은 우리 의뢰인, \`상대방\`은 상대방, \`증인\`은 증인, \`가족\`은 가족, \`회사\`는 회사이다.
`;
export const FIRST = `# AI에게 먼저 시킬 일

필요한 것을 복사해서 붙여 넣으세요.

## 1. 요약 채우기 (처음 한 번)

CLAUDE.md의 규칙을 읽고, 사건별, 2_배운것, 4_수집판결문, 5_변시자료 폴더의 파일을 하나씩 읽어 줘. 1_책과 D_법률자료집은 양이 많으니 건너뛰어 줘.
각 파일 맨 위의 "한 줄 요약:"이 비어 있으면 60자 안으로 채우고, 같은 내용을 00_목차.md의 "한 줄 요약" 칸에도 넣어 줘.
판결문은 "어떤 쟁점에서 어떤 이유로 누가 이겼는지"를 적어 줘.
본문은 한 글자도 고치지 마. 깨진 글자로 보이는 곳은 고치지 말고 목록으로 알려 줘.

## 2. 내 서면과 판결문에서 노하우 뽑기

00_사건별로_모아보기.md를 보고 사건별 폴더에서 사건마다 내 서면, 상대방 서면, 판결문을 나란히 읽어 줘. "내 쪽"이 비어 있으면 먼저 물어봐 줘.
"내가 한 주장 / 상대방의 반박 / 법원의 판단 / 이유"를 표로 정리하고, 법원이 받아들인 주장과 받아들이지 않은 주장을 나눈 뒤, 거기서 보이는 내 소송 전략을 노하우 카드 초안으로 써 줘.
카드는 "어떤 상황에서 / 나는 이렇게 한다 / 그렇게 하는 이유 / 이럴 때는 하지 않는다 / 겪은 사건이나 근거" 순서로 써 줘.
추측한 부분은 추측이라고 표시하고, 내가 맞다고 한 카드만 0_나의노하우에 저장해 줘.

## 3. 나를 인터뷰하기

0_나의노하우를 읽고 비어 있는 분야를 찾아 나에게 한 번에 하나씩 질문해 줘.
일반론이 아니라 실제 사건에서 내가 어떻게 골랐는지를 물어봐 줘. 답을 들으면 카드 초안으로 정리해서 보여 줘.

## 4. 나와 얼마나 비슷한지 시험하기

사건별 폴더에서 판결문이 있는 사건 하나를 골라 줘. 이유 부분은 보지 말고 사실관계만으로 "나라면" 세웠을 전략을 먼저 써 줘.
그다음 실제 판결과 비교해서 맞은 것, 놓친 것, 필요한 새 카드를 알려 줘.

## 5. 진행 사건 계획 점검하기

6_진행사건에서 [사건 이름]을 읽고, 내 스타일과 노하우를 적용해서 진행 계획을 점검해 줘.
빠진 쟁점, 상대방이 찌를 가장 아픈 곳, 모자란 증거, 다음에 할 일을 순서대로 적어 줘. 내 계획과 다른 제안은 따로 표시해 줘.

## 6. 내 스타일 설명이 맞는지 확인하기

00_나의_스타일.md와 사건별 폴더의 판결문, 6_진행사건, 0_나의노하우를 비교해 줘.
내가 말한 나와 자료에 드러난 나가 다른 점을 근거 파일과 함께 알려 줘. 판결문에 적힌 것만으로 알 수 없으면 모른다고 해 줘.

## 7. 끝난 사건 돌아보기

6_진행사건에서 끝난 사건을 골라 진행 계획, 바뀐 점, 결과를 비교해 줘.
다음에도 쓸 만한 것은 노하우 카드 초안으로 써 줘. 내가 맞다고 한 것만 저장해 줘.

## 8. 내 서면에서 문체 배우기

사건별 폴더의 내 서면을 읽고 내가 글을 쓰는 방식을 정리해 줘. 첫머리, 주장을 펴는 순서, 상대방 주장을 반박하는 방법, 자주 쓰는 표현, 쓰지 않는 표현으로 나누고 실제 문장을 예로 들어 줘.
00_나의_스타일.md의 "내가 쓰는 글"과 다른 점도 알려 줘. 내가 맞다고 하면 그 칸에 더해 줘.

## 9. 책을 정한 방향대로 학습하기

1_책 또는 D_법률자료집에서 [책 이름]을 한 장씩 읽고, 파일 맨 위의 "학습 방향"과 "활용할 사건"에 맞춰 학습 노트를 써 줘. 책을 줄여 옮기지 말고 그 방향에 필요한 것만 네 말로 정리하고, 항목마다 쪽수를 적어 줘.
내가 확인하면 9_학습노트에 저장해 줘.
`;
