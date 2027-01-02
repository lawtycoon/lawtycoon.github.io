import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
import Tesseract from 'tesseract.js';
import JSZip from 'jszip';
import * as P from './people.js';
import * as C from './core.js';
import * as O from './office.js';
import * as D from './store.js';
import * as X from './diff.js';
import * as A from './ask.js';
import * as B from './backup.js';
import { hear } from './say.js';
import * as G from './ledger.js';
import * as T from './tree.js';
import * as N from './names.js';
import * as L from './learn.js';
import * as K from './cal.js';
import { setWords, JOSA, nounOrWord } from './words.js';

const $ = id => document.getElementById(id);
const embedded = id => $(id).textContent.trim();
const bytes = b64 => { const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
setWords(bytes(embedded('d-words'))); // 이름을 가리는 데 쓰는 낱말 사전
const blobUrl = id => URL.createObjectURL(new Blob([bytes(embedded(id))], { type: 'text/javascript' }));
const cmaps = JSON.parse(embedded('d-cmaps'));
class CMaps { async fetch({ name }) { if (!cmaps[name]) throw new Error('CMap ' + name); return { cMapData: bytes(cmaps[name]), isCompressed: true }; } }

/* ---------- 글자 인식(OCR) ---------- */
let ocrPool = null;
async function ocr(canvas) {
  if (!ocrPool) ocrPool = (async () => {
    // 언어 데이터를 인터넷이 아니라 이 파일 안에서 읽게 한다
    const lang = { kor: embedded('d-kor') };
const pre = `{const L=${JSON.stringify(lang)},F=self.fetch.bind(self);self.fetch=async u=>{const k=(String(u).match(/(kor)\\.traineddata/)||[])[1];if(!k)return F(u);const s=atob(L[k]),b=new Uint8Array(s.length);for(let i=0;i<s.length;i++)b[i]=s.charCodeAt(i);return new Response(b)}}\n`;
    const url = URL.createObjectURL(new Blob([pre, bytes(embedded('d-ocr'))], { type: 'text/javascript' }));
    const phone = /Android|iPhone|iPad/i.test(navigator.userAgent);
    const n = phone ? 1 : Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1));
    const s = Tesseract.createScheduler();
    await Promise.all(Array.from({ length: n }, async () => {
      const w = await new Promise((ok, no) => Tesseract.createWorker('kor', 1, { workerPath: url, workerBlobURL: false, langPath: 'x', cacheMethod: 'none', gzip: true,
        errorHandler: e => { console.error(e); no(new Error('글자 인식을 시작하지 못했습니다. 크롬이나 엣지 최신판에서 열어 주세요.')); } }).then(ok, no));
      await w.setParameters({ preserve_interword_spaces: '1' }); s.addWorker(w);
    }));
    s.size = n; return s;
  })();
  const s = await ocrPool;
  const { data } = await s.addJob('recognize', canvas);
  const lines = (data.lines || []).filter(l => /[가-힣0-9A-Za-z]/.test(l.text) && l.confidence > (/[가-힣0-9]/.test(l.text) ? 20 : 70)).map(l => ({
    t: l.text.replace(/\s+/g, ' ').trim(), x0: l.bbox.x0, x1: l.bbox.x1, y: l.bbox.y1, h: l.bbox.y1 - l.bbox.y0 }));
  // 줄 상자 높이는 들쭉날쭉하므로 글자 폭으로 글자 크기를 어림한다 (각주 구별용)
  const est = lines.map(l => { const n = [...l.t].reduce((a, c) => a + (/[가-힣一-龥]/.test(c) ? 1 : c === ' ' ? 0.3 : 0.55), 0); return n >= 10 ? (l.x1 - l.x0) / n : 0; });
  const rs = est.map((e, i) => e / lines[i].h).filter(Boolean).sort((a, b) => a - b), k = rs.length ? rs[rs.length >> 1] : 1;
  lines.forEach((l, i) => { l.h = est[i] || l.h * k; });
  return { lines: lines.sort((a, b) => a.y - b.y), conf: data.confidence || 0 };
}

/* ---------- 파일 읽기 ---------- */
const halves = (w, h, mode) => mode === 'yes' || (mode === 'auto' && w > h * 1.2) ? [1, 2] : [0];
async function readPdf(file, opt, tell) {
  const port = new Worker(blobUrl('d-pdfw'));
  const worker = new pdfjs.PDFWorker({ port });
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), worker, CMapReaderFactory: CMaps, cMapPacked: true, useWorkerFetch: false, isEvalSupported: false });
  task.onPassword = (cb, why) => {
    if (opt.quiet) return task.destroy();
    const p = prompt(`${file.name}\n${why === 2 ? '비밀번호가 맞지 않습니다. 다시 입력하세요.' : '비밀번호가 걸린 PDF입니다. 비밀번호를 입력하세요.'}`);
    p === null ? task.destroy() : cb(p);
  };
  try {
    const pdf = await task.promise;
    const a = Math.max(1, opt.from || 1), b = Math.min(pdf.numPages, opt.to || pdf.numPages);
    if (a > b) throw new Error(`쪽 범위가 맞지 않습니다 (이 PDF는 ${pdf.numPages}쪽).`);
    const list = opt.part ? C.pageList(opt.pages, pdf.numPages) : Array.from({ length: b - a + 1 }, (_, i) => a + i);
    if (!list.length) throw new Error(`"일부 쪽만"을 골랐는데 쪽이 비어 있습니다. 쪽을 고르거나 "전체"로 바꿔 주세요 (이 PDF는 ${pdf.numPages}쪽).`);
    const out = [], jobs = new Set(); let done = 0;
    for (const n of list) {
      if (stop) break;
      const pg = await pdf.getPage(n), vp = pg.getViewport({ scale: 1 });
      const hs = halves(vp.width, vp.height, opt.spread);
      const tc = await pg.getTextContent();
      const items = tc.items.filter(i => i.str).map(i => {
        const m = pdfjs.Util.transform(vp.transform, i.transform);
        return { s: i.str, x: m[4], y: m[5], w: i.width, h: Math.hypot(m[2], m[3]) };
      });
      const parts = hs.map(half => {
        const W = half ? vp.width / 2 : vp.width, off = half === 2 ? W : 0;
        return { pdf: n, half, w: W, h: vp.height, off, lines: C.itemsToLines(items.filter(i => !half || (half === 1 ? i.x < W : i.x >= W)).map(i => ({ ...i, x: i.x - off }))) };
      });
      out.push(...parts);
      const need = opt.ocr === 'never' ? [] : parts.filter(p => opt.ocr === 'always' || C.looksBroken(p.lines));
      // 글자가 적은 쪽(간지·빈 쪽)은 그림이 있을 때만 인식
      if (need.length && opt.ocr !== 'always') {
        const ops = (await pg.getOperatorList()).fnArray, O = pdfjs.OPS;
        if (!ops.some(f => [O.paintImageXObject, O.paintInlineImageXObject, O.paintImageMaskXObject].includes(f)) && need.every(p => !p.lines.length || p.lines.map(l => l.t).join('').length < 25)) need.length = 0;
      }
      if (need.length) {
        const scale = Math.min(4, 1800 / parts[0].w), v = pg.getViewport({ scale });
        const cv = document.createElement('canvas'); cv.width = v.width; cv.height = v.height;
        await pg.render({ canvasContext: cv.getContext('2d', { willReadFrequently: true }), viewport: v, background: '#fff' }).promise;
        for (const p of need) {
          const c = document.createElement('canvas'); c.width = p.w * scale; c.height = cv.height;
          c.getContext('2d').drawImage(cv, -p.off * scale, 0);
          const j = ocr(c).then(r => {
            p.ocr = true; p.conf = r.conf; p.lines = r.lines.map(l => ({ t: l.t, x0: l.x0 / scale, x1: l.x1 / scale, y: l.y / scale, h: l.h / scale }));
            c.width = 0; tell(++done, `글자 인식 중 (PDF ${p.pdf}쪽)`, list.length);
          }).finally(() => jobs.delete(j));
          jobs.add(j);
          const pool = await ocrPool;
          while (jobs.size > pool.size) await Promise.race(jobs);
        }
        cv.width = 0;
      } else tell(++done, `읽는 중 (PDF ${n}쪽)`, list.length);
      pg.cleanup();
    }
    await Promise.all(jobs);
    return { pages: out, total: pdf.numPages };
  } finally { await task.destroy(); port.terminate(); }
}
async function readImage(file, tell) {
  const bmp = await createImageBitmap(file).catch(() => { throw new Error('이 사진 형식은 열 수 없습니다. JPG나 PNG로 바꿔 주세요.'); });
  const k = Math.min(3, Math.max(0.3, 1800 / bmp.width)), c = document.createElement('canvas');
  c.width = bmp.width * k; c.height = bmp.height * k; c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  tell(0, '사진 글자 인식 중', 1);
  const r = await ocr(c);
  return { pages: [{ pdf: 1, half: 0, w: c.width, h: c.height, lines: r.lines, ocr: true, conf: r.conf }] };
}
const xml = s => new DOMParser().parseFromString(s, 'application/xml');
function xmlParas(doc, P, T) {
  const ps = new Map();
  for (const p of doc.getElementsByTagName('*')) if (p.localName === P) ps.set(p, '');
  for (const t of doc.getElementsByTagName('*')) {
    if (t.localName !== T && !(T === 't' && /^(tab|br|lineBreak)$/.test(t.localName))) continue;
    let a = t.parentNode; while (a && a.localName !== P) a = a.parentNode;
    if (a) ps.set(a, ps.get(a) + (t.localName === T ? [...t.childNodes].map(n => n.nodeType === 3 ? n.data : n.localName === 'fwSpace' || n.localName === 'nbSpace' || n.localName === 'tab' ? ' ' : '').join('') : ' '));
  }
  return [...ps.values()];
}
async function readOther(file, ext) {
  if (ext === 'hwp') return { texts: await O.readHwp(await file.arrayBuffer()) };
  if (ext === 'docx' || ext === 'hwpx') {
    const z = await JSZip.loadAsync(file).catch(() => { throw new Error('파일이 손상되었거나 암호가 걸려 있습니다.'); });
    const names = ext === 'docx' ? ['word/document.xml', 'word/footnotes.xml'] : Object.keys(z.files).filter(n => /^Contents\/section\d+\.xml$/i.test(n)).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
    const out = [];
    for (const n of names) if (z.file(n)) out.push(...xmlParas(xml(await z.file(n).async('string')), 'p', 't'));
    if (!out.length) throw new Error('글을 찾지 못했습니다. PDF로 저장해서 넣어 주세요.');
    return { texts: out };
  }
  const buf = await file.arrayBuffer(); let s;
  try { s = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch { s = new TextDecoder('euc-kr').decode(buf); }
  return { texts: s.split(/\r?\n/) };
}

/* ---------- 종류 미리 짐작 ---------- */
// 판결문은 내 것인지 얻은 것인지 알 수 없으므로 비워 두고 사람이 고르게 한다
let mode = 'solo';
const exIn = [...document.querySelectorAll('[data-ex]')], typedRaw = () => Object.fromEntries(exIn.map(e => [e.dataset.ex, e.value])), typed = () => C.typedNames(typedRaw(), aliasOf);
// 칸을 비우거나 다른 사건을 적어도, 이미 넣은 파일에서 가린 말은 계속 가린다
const pastNames = () => new Map(items.flatMap(i => [...(i.past || [])])), newTyped = it => [...C.typedNames(typedRaw(), k => k).keys()].filter(n => !it.past?.has(n));
const extraNames = () => [$('me').value, $('boss').value].filter(x => x.trim()).join(',');
async function guess(it) {
  const ext = it.file.name.split('.').pop().toLowerCase(), nm = it.file.name;
  let text = '', total = 0;
  try {
    if (ext === 'pdf') { const s = await readPdf(it.file, { from: 1, to: 4, ocr: 'never', spread: 'no', quiet: true }, () => {}); total = it.total = s.total; text = s.pages.flatMap(p => p.lines.map(l => l.t)).join('\n'); }
    else if (!/^(jpe?g|png|webp|bmp)$/.test(ext)) text = (await readOther(it.file, ext)).texts.map(t => t.trim()).filter(Boolean).join('\n');
  } catch {}
  const me = $('me').value.replace(/\s/g, ''), side = C.sideOf(text, me), brief = C.isBrief(text); it.peek = text.replace(/\s/g, ''); it.looks = brief ? 'brief' : C.isJudgment(text) ? 'jud' : '';
  if (it.step === 'ref' && /(?:자료|판례|법령|예규|선례|결정|재결|해석|사례)집|편람|매뉴얼/.test(nm)) return ['coll', '이름을 보고 법률자료집으로 골랐습니다. 학습 방향을 확인해 주세요.'];
  const no = it.headNo = C.findCases(text.slice(0, 1500))[0] || '', set = () => { it.opt.kind ||= C.kindOf(text.slice(0, 3000) + text.slice(-400), no); if (side) it.opt.side ||= side; };
  if (!brief && (C.isJudgment(text) || /판결|결정문|재결서/.test(nm.normalize('NFC')))) { it.looks = 'jud'; set(); return side !== null ? ['mine', '내 이름이 있어 내 사건으로 골랐습니다. 다르면 바꿔 주세요.'] : it.step === 'ref' ? ['other', '참고할 판결문으로 골랐습니다. 내 사건 판결문이면 바꿔 주세요.'] : ['', '판결문으로 보입니다. 내 사건인지 골라 주세요.']; }
  if (brief || /준비서면|답변서|소장|이유서|요지서|의견서|신문사항/.test(nm)) {
    set(); if (ext === 'pdf' && total > 4 || !brief) { const t = await lastPage(it, ext, total); if (me && C.sideOf(t, me) !== null) { it.opt.side ||= C.sideOf(t, me); return ['brief', '내 이름이 있어 내가 쓴 서면으로 골랐습니다.']; } }
    const bn = mode === 'asso' ? $('boss').value.trim() : '';
    if (bn && side === null && C.sideOf(text, bn) === null && ext === 'pdf' && total > 4) text += await lastPage(it, ext, total);
    if (bn && side === null && C.sideOf(text, bn) !== null) { it.opt.side ||= C.sideOf(text, bn); return ['boss', '대표님 이름만 있어 대표님 서면으로 골랐습니다. 다르면 바꿔 주세요.']; }
    if (!me) return ['', '서면으로 보입니다. 내가 쓴 것인지 상대방이 쓴 것인지 골라 주세요.'];
    if (side !== null) return ['brief', '내 이름이 있어 내가 쓴 서면으로 골랐습니다.'];
    return brief && text ? ['opp', '내 이름이 없어 상대방 서면으로 골랐습니다. 다르면 바꿔 주세요.'] : ['', '서면으로 보입니다. 내가 쓴 것인지 상대방이 쓴 것인지 골라 주세요.'];
  }
  if (/변시|변호사시험|모의고사|기출|사례형|기록형|선택형/.test(nm)) return ['exam', '이름을 보고 미리 골랐습니다. 다르면 바꿔 주세요.'];
  if (total >= 60) return ['book', '쪽수를 보고 미리 골랐습니다. 다르면 바꿔 주세요.'];
  if (text.trim() && /^(txt|md|docx|hwpx|hwp)$/.test(ext)) return ['note', '미리 골랐습니다. 다르면 바꿔 주세요.'];
  return ['', '종류를 골라 주세요.'];
}
// 서명은 마지막 쪽에 있으므로 긴 PDF는 끝도 본다
async function lastPage(it, ext, total) {
  if (ext !== 'pdf' || !total) return '';
  try { return (await readPdf(it.file, { from: Math.max(1, total - 1), to: total, ocr: 'never', spread: 'no', quiet: true }, () => {})).pages.flatMap(p => p.lines.map(l => l.t)).join('\n'); } catch { return ''; }
}
async function fileId(f) {
  const n = 1 << 20, u = new Uint8Array(await new Blob([f.slice(0, n), f.slice(Math.max(0, f.size - n))]).arrayBuffer()); let h = 2166136261 ^ f.size;
  for (let i = 0; i < u.length; i++) h = Math.imul(h ^ u[i], 16777619); return (h >>> 0).toString(36) + f.size.toString(36);
}

/* ---------- 사건번호·법원 별칭 ---------- */
// 같은 사건은 늘 같은 별칭이 되도록 이 브라우저에만 적어 둔다
const aliasOf = (key, kind) => {
  const ids = stored('ids', {}); if (ids[key]) return ids[key];
  const used = [...Object.values(ids), ...Object.keys(lib), ...Object.values(lib)].join('\n'); let n = 1;
  for (const m of used.matchAll(new RegExp(kind + '(\\d+)', 'g'))) n = Math.max(n, +m[1] + 1);
  ids[key] = kind + n; try { localStorage.setItem('lawpack-ids', JSON.stringify(ids)); } catch {} return ids[key];
};
queueMicrotask(() => { if (people.some(t => !t.seq)) { people.forEach(numberTab); try { localStorage.setItem('lawpack-people', JSON.stringify(people)); } catch {} } });
// 가린 번호가 실제 어느 사건인지 본인만 보는 표
function drawIds() {
  const q = $('idq').value.replace(/\s/g, ''), all = Object.entries(stored('ids', {})).sort((a, b) => a[1].localeCompare(b[1], 'ko', { numeric: true })), rows = all.filter(([k, l]) => !q || (k + l).includes(q));
  const ps = people.filter(t => t.keys.length && Object.keys(t.n).length);
  $('people').replaceChildren(...ps.map(t => el('details', { className: 'mk', open: !!q }, el('summary', { textContent: t.keys.map(k => k.replace(/^g:/, '')).join(', ') }), el('ul', {}, ...[...new Set(Object.values(t.n))].sort((a, b) => a.localeCompare(b, 'ko', { numeric: true })).map(l => el('li', {}, el('b', { textContent: l }), ` ${Object.keys(t.n).filter(n => t.n[n] === l).join(', ')}`))), el('button', { type: 'button', className: 'x', textContent: '이 사건 이름표 지우기', onclick: () => { if (!confirm('이 사건의 이름표를 지울까요?\n지우면 다음에 넣는 서면과 증거의 이름표가 앞서 저장한 것과 달라질 수 있습니다.')) return; people = people.filter(x => x !== t); try { localStorage.setItem('lawpack-people', JSON.stringify(stored('people', []).filter(x => !x.keys.some(k => t.keys.includes(k))))); } catch {} drawIds(); } }))));
  $('idlist').replaceChildren(...(rows.length ? rows.map(([k, l]) => el('li', {}, el('b', { textContent: l }), ` ${k.replace(/^g:(.*)/, '$1 (사건 묶음)')}`)) : [el('li', { textContent: all.length ? '찾는 번호가 없습니다.' : '아직 가린 번호가 없습니다.' })]));
}
$('idq').oninput = drawIds; $('idbox').ontoggle = drawIds;
const keeps = () => new Set(stored('keep', []));
const keepNo = (n, on) => { const k = keeps(); on ? k.add(n) : k.delete(n); try { localStorage.setItem('lawpack-keep', JSON.stringify([...k])); } catch {} };
const hideIds = t => C.maskIds(t, aliasOf, keeps());
// 사건마다 이름표를 하나 둔다. 저장을 누를 때만 이 PC에 적어 둔다
const stored = (k, d) => { try { return JSON.parse(localStorage.getItem('lawpack-' + k)) || d; } catch { return d; } };
// 바탕화면의 "폴더에 바로 넣기"로 연 작은 창. 파일만 넣고, 적어 둔 글은 읽거나 바꾸지 않는다
const MINI = location.hash === '#put';
let people = stored('people', []);
const tabBy = (...keys) => { for (const k of keys) { const t = k && people.find(t => t.keys.includes(k)); if (t) return t; } };
// 이름표의 앞 숫자는 사건번호1의 숫자와 같다. 사건번호가 없는 묶음도 번호 하나를 따로 받는다
function numberTab(t) {
  if (t.seq || !t.keys.length) return; const taken = n => people.some(x => x !== t && x.seq === n);
  let n = +(t.keys.map(k => k.match(/^사건번호(\d+)$/)).find(Boolean) || [])[1]; if (!n || taken(n)) n = +aliasOf('g:' + (t.keys.find(k => k.startsWith('g:')) || t.keys[0]).replace(/^g:/, ''), '사건번호').match(/\d+$/)[0];
  while (taken(n)) n++; P.setSeq(t, n);
}
const groupKey = g => g ? 'g:' + g : '';
const tabOfMeta = m => tabBy(groupKey(m['사건 묶음'] || m['사건']), m['사건번호']);
const aliasNo = n => C.isNo(n) ? aliasOf(/행심/.test(n) ? n.replace(/\s/g, '') : n.replace(/\s/g, ''), '사건번호') : n;
function savePeople() {
  const was = stored('people', []), mine = new Map();
  for (const it of items) if (it.done && it.tab?.keys.length) { const o = mine.get(it.tab) || { keep: new Set(), off: new Set() }; it.names.forEach((l, n) => o.keep.add(n)); extraFor(it).forEach(n => { P.learn(it.tab, [[n, '가림1']]); o.keep.add(n); }); it.off.forEach(n => o.off.add(n)); mine.set(it.tab, o); }
  people = people.filter(t => t.keys.length);
  const out = people.map(t => { const o = mine.get(t) || { keep: new Set(), off: new Set() }, old = was.filter(w => w.keys.some(k => t.keys.includes(k))); return { ...t, n: Object.fromEntries(Object.entries(t.n).filter(([n]) => !o.off.has(n) && (o.keep.has(n) || old.some(w => n in w.n)))) }; }).filter(t => Object.keys(t.n).length);
  try { localStorage.setItem('lawpack-people', JSON.stringify(out)); } catch {}
}

/* ---------- 한 파일 처리 ---------- */
async function processFile(it, tell) {
  const ext = it.file.name.split('.').pop().toLowerCase(), o = it.opt, review = [];
  let paras;
  const src = ext === 'pdf' ? await readPdf(it.file, o, tell) : /^(jpe?g|png|webp|bmp)$/.test(ext) ? await readImage(it.file, tell) : await readOther(it.file, ext);
  if (src.pages) {
    const scanned = src.pages.filter(p => p.ocr), low = scanned.filter(p => p.conf < 75), empty = src.pages.filter(p => !p.lines.length);
    const { removed, basis } = C.cleanPages(src.pages, o.first);
    paras = C.buildParagraphs(src.pages);
    review.push(`- 쪽수 기준: ${basis}${basis === 'PDF 순서' && !/other|mine|brief/.test(it.type) ? ' (인쇄된 쪽번호를 찾지 못했습니다. 인용 전에 책 쪽수를 확인하세요)' : ''}`);
    if (scanned.length) review.push(`- 글자 인식(OCR)을 한 쪽: ${scanned.length}쪽. 숫자·한자·이름은 원본과 대조하세요.`);
    if (low.length) review.push(`- **인식이 불확실한 쪽**: ${low.map(p => p.label).join(', ')}`);
    if (empty.length) review.push(`- 글자가 없는 쪽: ${empty.map(p => p.label).join(', ')}`);
    if (removed.length) review.push(`- 머리말·쪽번호로 보고 지운 줄 ${removed.length}개:\n${removed.slice(0, 400).map(r => '  - ' + r).join('\n')}`);
    it.stat = { scanned: scanned.length, low: low.length };
  } else paras = C.plainParagraphs(src.texts);
  if (!paras.length && it.type === 'evid') { paras = C.plainParagraphs(['(글자가 없는 증거입니다. 사진이나 그림은 원본을 보세요.)']); review.push('- 글자를 찾지 못한 증거입니다. 입증취지를 적어 두면 AI가 무엇인지 알 수 있습니다.'); }
  if (!paras.length) throw new Error('글자를 찾지 못했습니다. 글자 인식을 "모든 쪽"으로 바꿔 다시 해 보세요.');
  const sample = paras.slice(0, 60).map(p => p.t).join('\n'), type = it.type, jud = type === 'mine' || type === 'other', brief = C.isOurs(type);
  // 종류를 잘못 골라도 내용이 판결문·서면이거나 주민번호가 있으면 가린다
  const looks = C.isJudgment(sample) || C.isBrief(sample), rrn = paras.some(p => /\d{6}\s*[-–]\s*[1-8]\d{6}(?!\d)/.test(p.t));
  if (!jud && !brief && o.mask === 'auto' && (looks || rrn)) review.push(`- **${looks ? '판결문이나 서면처럼 보여서' : '주민번호가 있어서'}** 개인정보를 가렸습니다. 고른 종류(${C.TYPES[type].name})가 맞는지 확인하세요.`);
  if (jud) { const k = paras.findIndex(p => p.lvl && p.t.replace(/\s/g, '') === '주문'); paras.slice(0, Math.max(0, k)).forEach(p => { p.lvl = 0; }); }
  // 이름 가리기는 판결문이면 기본, 나머지는 고른 경우만
  const mask = o.mask === 'yes' || (o.mask === 'auto' && (jud || brief || type === 'evid' || looks || rrn));
  let names = new Map(), m = t => t, j = null, rawNo = '', title = o.title || it.file.name.replace(/\.[^.]+$/, '');
  if (mask) {
    const ty = typed(), flat = [title, o.group || '', o.what || '', ...paras.flatMap(p => [p.t, ...p.fns.map(f => f.t)])].join('\n').replace(/\s/g, ''); it.missing = [...ty.keys()].filter(n => !flat.includes(n.replace(/\s/g, '')));
    it.past = new Map([...(it.past || []), ...ty]); j = jud ? C.judgmentInfo(paras) : brief ? C.briefInfo(paras) : null; rawNo = j?.no; if (jud) it.caseName = j.name; it.realNo = (rawNo || '').replace(/\s/g, '');
    if (type === 'other' || !SUB[type] || o.blog) { it.tab = null; names = new Map([...C.findNames(paras, extraNames(), it.past, type === 'evid'), ...(it.pre || [])]); }
    else {
      const ev = type === 'evid', raw = C.findNames(paras, '', new Map(), ev), r = tabFor(it, rawNo ? aliasNo(rawNo) : '', (o.group || '').trim(), raw), t = it.tab = r.t, here = n => flat.includes(n.replace(/\s/g, '')); it.raw = flat; it.link = r.no;
      if (brief && !j.no && r.no) j.no = r.no;
      // "모란은"처럼 아는 이름에 조사만 붙은 말은 다른 사람이 아니다
      const base = [...raw.keys(), ...ty.keys(), ...Object.keys(t.n)]; for (const n of [...raw.keys()]) if (!ty.has(n) && base.some(k => k.length > 1 && k !== n && n.startsWith(k) && JOSA.test(n.slice(k.length)))) raw.delete(n);
      // 서면의 당사자 지위가 먼저, 다음이 직접 적은 항목, 마지막이 저절로 찾은 이름
      if (!ev) P.learn(t, [...raw].filter(([, l]) => P.rank(l) === 3));
      // 성을 뺀 이름만 나오는 서류도 있다: 사건에 김지원이 있으면 "지원이는"을 그 사람으로 본다
      const loud = [...paras.flatMap(p => [p.t, ...p.fns.map(f => f.t)])].join('\n'), calls = C.callNames(loud, new Map([...ty, ...P.seeds(t)])); for (const [n] of ty) if (t.n[n] && calls.has(n)) calls.delete(n);
      P.learn(t, [...ty].filter(([n]) => here(n) || [...calls.values()].some(x => x.of === n)));
      it.maybe = []; for (const [g, x] of calls) { if (ty.has(g) || t.n[g] || !t.n[x.of]) continue; if (x.sure) t.n[g] = x.l ? t.n[x.of] : P.mk(t, '가림', P.nextNo(t, '가림')); else it.maybe.push([g, x.of]); }
      P.learn(t, [...C.findNames(paras, extraNames(), P.seeds(t), ev)].filter(([n]) => here(n)).map(([n, l]) => [n, ev && !(n in t.n) && P.rank(l) === 3 ? l.replace(/^.*?(\d+)$/, '관련인9$1') : l]));
      for (const c of (typedRaw().client || '').split(/[,\n;、]/)) { const n = [...C.typedNames({ client: c }, k => k).keys()][0]; if (n && t.n[n]) t.side ||= P.sideFor(t.n[n]); }
      names = new Map([...P.seeds(t)].filter(([n]) => here(n)));
    }
    it.kept = []; if (type !== 'other') { const ids = C.findIds([...paras.flatMap(p => [p.t, ...p.fns.map(f => f.t)]), title, o.group || ''].join('\n'), aliasOf); ids.names.forEach((l, n) => names.set(n, l)); it.kept = ids.kept; }
    m = C.makeMasker(names); const mj = C.makeMasker(names); if (j) for (const k in j) j[k] = mj(j[k]);
    for (const p of paras) { p.t = m(p.t); p.fns.forEach(f => { f.t = m(f.t); }); }
  }
  if (jud) {
    if (!mask) { j = C.judgmentInfo(paras); rawNo = j.no; it.caseName = j.name; }
    it.readName = j.name; if (o.cname?.trim()) { j.name = m(o.cname.trim()); it.caseName = o.cname.trim(); }
    if (!j.name) review.push('- 사건명을 읽지 못해 파일 이름에 넣지 못했습니다. "사건명" 칸에 적으면 들어갑니다.');
    if (!o.title && j.no) title = [j.court, j.date, j.no].filter(Boolean).join(' ');
    if (!j.no) review.push('- **사건번호를 찾지 못했습니다.** 파일 맨 위 칸을 직접 채우세요.');
  }
  if (brief && o.blog) { j = { kind: BLOG, no: '', name: '', date: o.posted || '', court: '', order: '' }; rawNo = ''; }
  else if (brief) {
    if (!mask) { j = C.briefInfo(paras); rawNo = j.no; }
    if (!o.title && j.kind && (j.no || j.date)) title = [j.no, j.kind, j.date].filter(Boolean).join(' ');
    if (!j.no) review.push('- 사건번호를 찾지 못했습니다. 판결문과 묶으려면 "사건 묶음"을 적으세요.');
  }
  if (it.tab?.side && !o.side) o.side = it.tab.side;
  if ((type === 'mine' || brief) && !o.side && !o.blog) review.push('- "내 쪽"을 적지 않았습니다. AI가 내 전략과 상대방 전략을 헷갈릴 수 있습니다.');
  let exhibit = '', evNo = '';
  if (type === 'evid') {
    const nm = it.file.name.replace(/\.[^.]+$/, '').normalize('NFC'); exhibit = o.exhibit ? C.exhibitNo(o.exhibit) || o.exhibit : C.exhibitNo(nm) || C.exhibitNo(paras.slice(0, 3).map(p => p.t).join('\n').slice(0, 60));
    if (!o.title) { const rest = nm.replace(/^[\s\d._(\[-]*(?:소?갑|소?을|병|증)\s*(?:제\s*)?\d{1,3}\s*(?:호증|호)?(?:\s*(?:의|-|_(?=\d))\s*\d{1,2})?[\s._)\]-]*/, '').trim(); title = [exhibit, rest].filter(Boolean).join(' ') || nm; }
    const l = it.link || ''; if (l) { evNo = l; const no = Object.entries(stored('ids', {})).find(x => x[1] === l)?.[0] || '', k = items.find(i => i.caseNo === l)?.opt.kind; if (!o.kind) { const g = k || C.kindOf('', no); if (g) it.opt.kind = g; } }
    else if (!o.group) review.push('- 어느 사건의 증거인지 알 수 없습니다. 사건번호를 적거나 "사건 묶음"을 적으세요.');
  }
  title = m(title);
  const whole = paras.map(p => p.t).join('\n');
  if (C.hasKind(type) && !o.kind) { it.opt.kind = C.kindOf(whole.slice(0, 3000) + whole.slice(-400), rawNo); if (!o.kind) review.push('- 사건 분류를 정하지 못해 "그 밖"에 넣었습니다.'); }
  it.caseNo = type !== 'evid' && type !== 'other' && j?.no || '';
  it.names = names; it.hits = mask ? m.hits : null; it.mask0 = m;
  it.flat = paras.map(p => ({ t: p.t.replace(/\[(?:PDF )?p\.[^\]]*\]\s*/g, ''), b: !!p.lvl })).concat(paras.flatMap(p => p.fns.map(f => ({ t: `${f.n}) ${f.t}` }))));
  if (mask) review.push(`- 개인정보 가림: ${Object.entries(m.hits).filter(x => x[1]).map(([k, v]) => `${k} ${v}곳`).join(', ') || '찾은 것 없음'}. 자동으로 찾은 것이라 빠진 이름이 있을 수 있습니다.`);
  const doc = { type, id: await fileId(it.file), group: m(o.group || ''), side: o.side, outcome: o.outcome, kind: o.kind, use: C.useOf({ type, use: o.use }), learn: o.learn, from: o.from_, what: m(o.what || ''), exhibit, by: o.by, no: evNo, title, author: o.author, edition: o.edition, j, chunks: C.splitChunks(paras, { whole: jud || brief || type === 'evid' }) };
  if (type === 'digest' || type === 'fix') doc.chunks = [{ path: [], paras: [], raw: m(src.texts.join('\n')).trim() }];
  if (C.isBook(type) && doc.use === 'map') {
    const hs = paras.filter(p => p.lvl);
    if (hs.length > 2) { doc.chunks = [{ path: ['차례'], paras: hs.map(p => ({ ...p, lvl: 0, t: `${'  '.repeat(Math.max(0, p.lvl - 1))}- ${p.t}${p.pages[0] ? ` (${p.pages[0]})` : ''}`, fns: [] })) }]; }
    else review.push('- **차례로 쓸 제목을 찾지 못해** 본문을 모두 저장했습니다.');
  }
  if (stop) review.push('- **중간에 멈춰서 앞부분만 들어 있습니다.**');
  return { ...C.renderDoc(doc), title, review: review.map(m) };
}

/* ---------- 화면 ---------- */
let items = [], base = null, stop = false, running = false;
let step = 'in'; // 지금 단계: in 비식별화, ref 책·판결 학습
const OKEXT = /\.(pdf|docx|hwpx|hwp|txt|csv|md|jpe?g|png|webp|bmp)$/i;
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const f2 = it => it.file.name.split('.').pop();
// 증거가 어느 사건 것인지: 적은 사건번호, 없으면 함께 넣은 서면이 한 사건일 때 그 사건
const typedNo = () => { const t = [...C.typedNames({ no: typedRaw().no }, k => k).keys()]; return t.length === 1 ? t[0] : ''; };
const nearNo = () => { const ns = new Set(items.filter(i => i.done && i.caseNo).map(i => i.caseNo)); return !typedRaw().no.trim() && ns.size === 1 ? [...ns][0] : ''; };
const linkOf = it => it.link || typedNo() || nearNo();
// 이 파일의 사건 이름표를 찾거나 새로 만든다
function tabFor(it, no, group, raw) {
  const names = [...raw.keys()], live = [...new Set([...people, ...items.map(i => i.tab).filter(Boolean)])]; let t = tabBy(groupKey(group));
  // 고른 사건이 다르면 번호나 사람이 겹쳐도 다른 사건의 이름표를 쓰지 않는다
  const mine = x => x && !(group && x.keys.some(k => k.startsWith('g:') && k !== groupKey(group))) ? x : undefined, here = !group || group === caseName(); if (!no && group && !here) { const ns = G.nos(rowOf(group) || { no: '' }); if (ns.length === 1) no = aliasNo(ns[0]); }
  const t2 = mine(tabBy(no)); if (t && t2 && t !== t2) { P.merge(t, t2); people = people.filter(x => x !== t2); items.forEach(i => { if (i.tab === t2) i.tab = t; }); } t ||= t2;
  const noOf = x => x.keys.find(k => !k.startsWith('g:')) || '';
  // 사건번호 없는 소장을 먼저 넣고 번호 있는 서면을 나중에 넣어도 당사자가 같으면 같은 사건이다
  if (!t && no) { const x = mine(P.match(live, names)); if (x && !noOf(x) && !(group && x.keys.length)) t = x; }
  if (!t && !no && mine(it.tab) && noOf(it.tab)) { t = it.tab; no = noOf(t); }
  if (!t && !no) { const typed = here ? typedNo() : ''; if (it.link || typed) no = it.link || aliasNo(typed); else { t = mine(P.match(live, names)); if (t) no = t.keys.find(k => !k.startsWith('g:')) || ''; else if (it.type === 'evid' && here) no = nearNo(); } t ||= mine(tabBy(no)); }
  if (t && !no) no = noOf(t);
  if (!t) t = it.tab && !it.tab.keys.length ? it.tab : P.fresh();
  for (const k of [groupKey(group), no]) if (k && !tabBy(k)) t.keys.push(k);
  if (t.keys.length && !people.includes(t)) people.push(t); numberTab(t);
  return { t, no };
}
const note = s => { $('note').textContent = s; $('note').hidden = !s; };

// 사건 폴더 이름: 한 번 적으면 그 뒤에 넣는 파일이 모두 그 폴더로 간다
/* ---------- 사건 목록 ---------- */
let doing = 'mask', ledger = stored('ledger', []), rowEdit = null, waitFor = null; // waitFor: 사건을 정하면 이어서 넣을 파일
const rowOf = id => ledger.find(r => r.id === id);
const keepLedger = () => { try { localStorage.setItem('lawpack-ledger', JSON.stringify(ledger)); return true; } catch { note('이 브라우저에 사건 목록을 적지 못했습니다.'); return false; } };
const usedIds = () => [...ledger.flatMap(r => [r.id, r.was || '']), ...caseNames(), ...people.flatMap(t => t.keys.map(k => k.replace(/^g:/, ''))), ...Object.keys(stored('casedir', {}))];
const SIDEOF = { 형사: ['피고인·피의자 변호인', '고소인·피해자 대리인'], 행정심판: ['청구인', '피청구인·처분청'], 행정소송: ['원고', '피고'], 학폭위: ['피해학생 쪽', '가해·관련학생 쪽'] };
const sides = (k, v) => { const l = [...new Set([...(SIDEOF[k] || ['원고', '피고']), ...C.SIDES])]; $('n-side').replaceChildren(...l.map(t => el('option', { value: t, textContent: t }))); $('n-side').value = l.includes(v) ? v : l[0]; };
// 사건을 고르면 그 사건의 이름과 번호가 가릴 말이 된다
function pick(id) {
  const r = rowOf(id); exIn.forEach(x => { x.value = r ? { client: r.client, foe: r.foe, no: r.no }[x.dataset.ex] || '' : ''; }); $('cname').value = id; byTalk = false; drawName(); exCheck();
}
function drawLedger() {
  const q = $('lq').value.replace(/\s/g, ''), now = caseName(), hit = r => !q || Object.values(r).join(' ').replace(/\s/g, '').includes(q), [real, talks] = G.sorted(ledger).map(l => l.filter(hit));
  $('lqb').hidden = ledger.length < 7; $('l-csv').hidden = !ledger.length; $('l-none').hidden = !!ledger.length; $('l-box').hidden = !ledger.length;
  const c = (t, v) => el('span', {}, el('i', { textContent: t }), v || '–');
  const li1 = r => { const li = el('li', { className: r.id === now ? 'on' : '' }, el('button', { type: 'button', className: 'lr', onclick: () => { pick(r.id); goOn(); } }, el('span', {}, el('b', { textContent: r.id }), r.nick ? el('em', { textContent: r.nick }) : '', r.day ? el('em', { textContent: `상담 ${r.day}` }) : ''), c('실제 사건번호', r.no), c('의뢰인', r.client), c('원고/피고', r.side), c('상대방', r.foe)), el('span', { className: 'acts' }, el('button', { type: 'button', className: 'link', textContent: '고치기', onclick: () => openRow(r) }), G.isTalk(r.id) ? el('button', { type: 'button', className: 'link mv', textContent: '옮기기', title: '사건으로 옮기기', ariaLabel: `${r.id}을 사건으로 옮기기`, onclick: () => openRow(r, {}, 'move') }) : '')); li.firstChild.setAttribute('aria-pressed', String(r.id === now)); return li; };
  $('l-rows').replaceChildren(...real.map(li1), ...(talks.length ? [el('li', { className: 'lsep' }, el('b', { textContent: '상담' }), el('span', { className: 'sub', textContent: '상담한 날짜순. 수임하면 "옮기기"를 눌러 사건으로 바꾸세요.' })), ...talks.map(li1)] : []));
  $('l-now').textContent = now ? `지금 고른 사건: ${now}. 넣는 파일은 이 사건 폴더에 모입니다.` : ''; $('l-now').hidden = !now; $('l-off').hidden = !now; if (doing === 'put') drawRecent(); nameDay();
}
// how: 새 사건 '', 상담 'talk', 상담을 사건으로 'move'
let rowHow = '', talkDay = '';
function openRow(r, pre = {}, how = r && G.isTalk(r.id) ? 'talk' : pre.talk ? 'talk' : '') {
  rowEdit = r || null; rowHow = how; const v = r || pre, move = how === 'move', talk = how === 'talk'; $('n-kind').value = C.KINDS[v.kind] ? v.kind : '민사'; $('n-kind').disabled = !!r && !move; sides($('n-kind').value, v.side); for (const k of ['no', 'client', 'foe', 'nick']) $('n-' + k).value = v[k] || '';
  talkDay = v.day || today(); $('n-dayb').hidden = !talk; $('n-day').replaceChildren(K.button(() => talkDay, s => { talkDay = K.full(s); drawNext(); }));
  $('n-go').textContent = move ? '사건으로 옮기기' : r ? '고친 내용 저장' : talk ? '상담 번호 매기기' : '번호 매기기'; $('n-del').hidden = !r || move; $('n-t').textContent = move ? `${r.id}을 사건으로 옮기기` : r ? r.id : talk ? '새 상담' : '새 사건'; $('n-mv').hidden = !move; $('n-mv').className = 'hint'; $('n-mv').textContent = '분류를 확인하고 누르면, 상담 폴더의 파일과 기록이 모두 새 사건 번호로 옮겨 갑니다.'; $('newcase').hidden = false; drawNext(); $('newcase').scrollIntoView({ block: 'center' }); $(move ? 'n-kind' : 'n-client').focus({ preventScroll: true });
}
const idFor = (kind, talk, day, year) => talk ? G.nextTalk(kind, +(day || today()).slice(0, 4), usedIds()) : G.nextId(kind, +year || new Date().getFullYear(), usedIds());
const nextNow = () => idFor($('n-kind').value, rowHow === 'talk', talkDay), drawNext = () => { const on = !rowEdit || rowHow === 'move'; $('n-id').textContent = on ? `새 번호: ${nextNow()}` : ''; $('n-id').hidden = !on; };
function addRow(v) { const r = { id: idFor(v.kind, v.talk, v.day, v.year), kind: v.kind, no: v.no || '', client: v.client || '', side: v.side || (SIDEOF[v.kind] || ['원고'])[0], foe: v.foe || '', nick: v.nick || '', ...(v.talk ? { day: v.day || today() } : {}) }; ledger.push(r); keepLedger(); if (folder && !v.year) caseBoxes([caseDir(r.id)]); return r; }
// 번호만으로는 알아보기 어려워 화면에는 목록의 이름을 곁들인다. 저장하는 글에는 넣지 않는다
const whoIs = id => { const r = rowOf(id); return r ? r.nick || r.client : ''; }, named = id => whoIs(id) ? `${id} · ${whoIs(id)}` : id;
// 사건을 정하기 전에 넣은 파일을 이어서 넣는다
function goOn() { const w = waitFor; waitFor = null; $('l-ask').hidden = true; if (w && !running) { byTalk = true; w(); } }
function whichCase(why, go) { if (caseName()) pick(''); waitFor = go; $('l-askt').textContent = why; $('l-ask').hidden = false; $('cases1').scrollIntoView({ block: 'start', behavior: 'smooth' }); }
const caseName = () => C.safe($('cname').value.trim() || ' ', 40).replace(/^자료$/, '');
const unnamed = () => items.filter(i => i.step === 'in' && !i.docAt && i.opt.group !== caseName());
function drawName() {
  drawLedger(); const n = caseName(), ps = n ? unnamed() : []; $('cbtn').hidden = !ps.length || running; $('capply').textContent = `이미 넣은 파일 ${ps.length}개도 "${n}" 폴더로`;
  $('cnames').replaceChildren(...[...new Set([...ledger.map(r => r.id), ...caseNames()])].map(v => el('option', { value: v })));
}
$('n-kind').append(...Object.keys(C.KINDS).map(k => el('option', { value: k, textContent: k }))); $('n-kind').onchange = () => { sides($('n-kind').value, $('n-side').value === '원고' || $('n-side').value === '피고' ? '' : $('n-side').value); drawNext(); };
$('l-new').onclick = () => openRow(null); $('l-talk').onclick = () => openRow(null, { talk: true }); $('n-x').onclick = () => { $('newcase').hidden = true; }; $('lq').oninput = drawLedger; $('l-off').onclick = () => pick('');
$('l-skip').onclick = () => { pick(''); $('newcase').hidden = true; goOn(); };
$('newcase').onsubmit = async e => {
  e.preventDefault(); const how = rowHow, v = Object.fromEntries(['kind', 'no', 'client', 'side', 'foe', 'nick'].map(k => [k, $('n-' + k).value.trim()])); v.no = v.no.split(',').map(x => x.replace(/\s/g, '')).filter(Boolean).join(', ');
  const same = ledger.find(r => r !== rowEdit && v.no && G.nos(r).some(n => G.nos(v).includes(n))); if (same && !confirm(`${same.id}에 같은 사건번호가 있습니다. 그래도 따로 둘까요?`)) return;
  let r = rowEdit; if (how === 'talk') { v.day = talkDay; if (!r) v.talk = true; } if (how === 'move') { $('n-go').disabled = true; try { if (!await moveTalk(r, v)) return; } finally { $('n-go').disabled = false; } return; }
  if (r) Object.assign(r, v), keepLedger(); else r = addRow(v); $('newcase').hidden = true; rowEdit = null; pick(r.id); goOn();
};
$('n-del').onclick = () => { if (!rowEdit || !confirm(`${rowEdit.id}을 목록에서 뺄까요?\n저장한 서면은 그대로지만, 이 번호가 누구의 사건인지는 목록에서 사라집니다.`)) return; const id = rowEdit.id; ledger = ledger.filter(r => r !== rowEdit); rowEdit = null; keepLedger(); $('newcase').hidden = true; caseName() === id ? pick('') : drawLedger(); };
$('l-csv').onclick = () => { const a = el('a', { href: URL.createObjectURL(new Blob([G.csv(ledger)], { type: 'text/csv' })), download: '사건목록_실명포함.csv' }); document.body.append(a); a.click(); a.remove(); };
$('cname').oninput = () => { byTalk = false; drawName(); };
$('capply').onclick = async () => { const ps = unnamed(); ps.forEach(i => { i.opt.group = caseName(); }); await run(ps); drawName(); };
// 상담을 사건으로 옮긴다: 새 번호를 매기고 폴더, 비식별 문서, 사건 기록, 이름 대조표, 초안을 모두 새 번호로 잇는다.
// 새 자리에 다 복사하고 저장까지 끝난 뒤에만 옛 자리를 치운다
async function moveTalk(r, v) {
  const bad = t => { say0(t, true); $('n-mv').textContent = t; $('n-mv').className = 'need'; return false; };
  if (running || items.some(i => i.done && i.okRes !== i.res && SUB[i.type])) return bad('앞에서 넣은 파일을 먼저 확인하고 저장해 주세요. 그다음에 옮길 수 있습니다.');
  const from = r.id, g0 = A.groups(lib).get(from); if (!folder && waiting) await connect(waiting); if (!folder && (waiting || g0)) return bad('저장 폴더를 먼저 연결해 주세요. 폴더도 함께 옮겨야 합니다.');
  const to = idFor(v.kind, false), a = caseDir(from), b = `${C.KINDS[v.kind].dir}/${C.safe(to, 50)}`, ha = T.home(a), hb = T.home(b), sw = s => s.replaceAll(from, to), put = [], gone = [];
  try {
    if (folder) {
      for (const [p, f] of await D.list(folder, ha)) { const [q, fresh] = await D.writeOnce(folder, `${hb}/${p}`, new Blob([await f.arrayBuffer()])); if (fresh) put.push(q); gone.push([`${ha}/${p}`, q]); }
      for (const top of COPY) for (const [p, f] of await D.list(folder, top)) { const q = p.split('/'), n = q.pop(); if (!T.belongs(n, T.tag(a))) continue; const [at, fresh] = await D.writeOnce(folder, [top, ...q, T.recase(n, T.tag(a), T.tag(b))].join('/'), new Blob([await f.arrayBuffer()])); if (fresh) put.push(at); gone.push([`${top}/${p}`, at]); }
    }
  } catch (e) { console.error(e); for (const p of put) await D.remove(folder, p).catch(() => {}); return bad('옮기지 못했습니다. 상담 폴더는 그대로 있습니다. 워드나 한글에서 열어 둔 파일을 닫고 다시 눌러 주세요.'); }
  // 프로그램이 읽는 자료: 사건 이름과 분류, 이 상담을 "활용할 사건"으로 지정한 책까지
  const mine = new Set(g0?.paths || []), d0 = `(?:${T.TALK}|${C.KINDS[r.kind].dir})`, d1 = C.KINDS[v.kind].dir, next = {};
  for (const [p, t] of Object.entries(lib)) { if (isOwn(p)) continue; const on = mine.has(p), hd = t.match(/^---[\s\S]*?\n---/)?.[0] || ''; next[sw(on ? p.replace(new RegExp(`^([^/]+)/${d0}/`), `$1/${d1}/`) : p)] = (on ? hd.replace(/\n분류: [^\n]*/, `\n분류: ${v.kind}`).replace(/\n내 쪽: [^\n]+/, `\n내 쪽: ${v.side}`) : hd).replaceAll(from, to) + t.slice(hd.length); }
  const c = cases.find(c => c.name === from); if (c) { Object.assign(c, { name: to, kind: v.kind, side: v.side || c.side, stage: C.steps(v.kind, v.side)[0] }); addLog(c, '상담을 사건으로 옮김'); saveCards(); }
  for (const x of cards) for (const k in x) if (typeof x[k] === 'string') x[k] = sw(x[k]);
  const t = tabBy(groupKey(from)); if (t) { t.keys = t.keys.map(k => k === groupKey(from) ? groupKey(to) : k); t.side = v.side || t.side; }
  items = items.filter(i => i.opt.group !== from || !i.done); for (const i of items) { if (i.opt.group === from) Object.assign(i.opt, { group: to, kind: v.kind, side: v.side }); if (i.opt.uses) i.opt.uses = i.opt.uses.map(u => u === from ? to : u); }
  const at = Object.fromEntries(gone), set = (k, x) => { try { localStorage.setItem('lawpack-' + k, JSON.stringify(x)); } catch {} }, cd = stored('casedir', {}); delete cd[from]; delete docDirs[from]; cd[to] = docDirs[to] = b; set('casedir', cd);
  set('people', stored('people', []).map(o => ({ ...o, keys: o.keys.map(k => k === groupKey(from) ? groupKey(to) : k) }))); set('named', Object.fromEntries(Object.entries(stored('named', {})).map(([k, h]) => [at[k] || k, h]))); set('putdirs', [...new Set(recent().map(p => p.startsWith(ha + '/') ? hb + p.slice(ha.length) : p))]);
  Object.assign(r, v, { id: to, was: from }); keepLedger(); rowEdit = null; rowHow = ''; $('newcase').hidden = true; const moved = myDrafts.filter(d => d.name === from), oldD = moved.map(draftFile); moved.forEach(d => { d.name = to; }); keepDrafts(myDrafts);
  lib = { ...next, ...Object.fromEntries(Object.entries(lib).filter(([p]) => isOwn(p)).map(([p, t]) => [p, t])) }; let ok = true;
  if (folder) {
    for (const d of moved) await D.write(folder, draftFile(d), draftMd(d)).catch(e => { console.error(e); ok = false; });
    base = next; ask3 = []; await saveAll(); ok = ok && /^저장했/.test($('saved').textContent);
    if (ok) { for (const [p, q] of gone) if (p !== q) await D.remove(folder, p).catch(() => {}); for (const p of oldD) if (!moved.some(d => draftFile(d) === p)) await D.remove(folder, p).catch(() => {}); await D.prune(folder, ha).catch(() => {}); await caseBoxes([b]); }
  }
  pick(to); goOn(); drawCases(); say0(ok ? `"${from}"을 "${to}"으로 옮겼습니다.${folder ? ` 폴더: ${show(hb)}${gone.length ? ` (파일 ${gone.length}개)` : ''}.` : ''} 앞으로는 "${to}"으로 찾으세요. 옛 상담 번호로도 찾을 수 있습니다.` : `"${to}"으로 바꾸었지만 저장을 마치지 못했습니다. 열어 둔 파일을 닫고 저장을 다시 눌러 주세요. 옛 상담 폴더는 그대로 남아 있습니다.`, !ok); return ok;
}
const dateOf = new WeakMap();
// 블로그 글은 사건과 상관없이 따로 모아 문체를 배운다. 서면 문체와 섞지 않는다
const BLOG = '블로그 글', isBlog = f => /블로그|칼럼|홍보\s?글|마케팅\s?글/.test(f.name.normalize('NFC'));
const typeOf = it => it.type === 'brief' && it.opt.blog ? 'blog' : it.type;
function setType(it, v) { it.type = v === 'blog' ? 'brief' : v; if (v === 'blog') { it.opt.blog = true; it.opt.kind = '그 밖'; for (const k of ['group', 'side']) delete it.opt[k]; } else delete it.opt.blog; }
/* ---------- 분류가 애매하면 묻기 ---------- */
const EVID = /계약서|영수증|카톡|카카오톡|내역|진단서|확인서|녹취|통장|등기|사진|문자|견적|합의서|각서|차용증|통지|고지서|세금계산서|소견서|오전 \d|오후 \d/;
const clsKey = it => JSON.stringify([it.type, it.opt.group || '', it.opt.group ? '' : it.opt.kind || '']);
// 왜 애매한지와, 권하는 답을 돌려준다. 분명하면 null
function unsure(it) {
  if (it.step !== 'in' || it.opt.blog || !SUB[it.type] || it.clsOk === clsKey(it)) return null;
  const t = it.raw || it.peek || '', r = rowOf(it.opt.group), why = [], tip = {}, has = r => G.people(r).filter(n => n.length > 2 && t.includes(n.replace(/\s/g, ''))).length;
  if (it.looks === 'jud' && ['brief', 'opp', 'boss'].includes(it.type)) { why.push(`"${C.TYPES[it.type].name}"으로 넣었는데 판결문처럼 보입니다.`); tip.type = 'mine'; }
  else if (it.looks === 'brief' && it.type === 'mine') { why.push('"판결문"으로 넣었는데 서면처럼 보입니다.'); tip.type = 'brief'; }
  else if (it.vague) why.push('무슨 서류인지 확실하지 않습니다.');
  if (r && t) {
    const no = (it.headNo || '').replace(/\s/g, ''), nos = G.nos(r), same = no && nos.includes(no), names = G.people(r).filter(n => n.length > 2), other = ledger.filter(x => x !== r && has(x) > has(r)).sort((a, b) => has(b) - has(a))[0];
    if (!same && no && nos.length && it.type !== 'evid') why.push(`서류에 적힌 사건번호(${no})가 고른 사건의 번호(${nos.join(', ')})와 다릅니다. 1심과 2심처럼 이어진 사건이면 그대로 두세요.`);
    if (!same && other) { why.push(`서류 속 이름은 "${other.id}" 사건 사람과 더 맞습니다.`); tip.group = other.id; }
    else if (!same && names.length && !has(r) && it.type !== 'evid' && t.length > 60) why.push('고른 사건의 의뢰인이나 상대방 이름이 서류에 보이지 않습니다.');
  }
  if (!it.opt.group && ledger.length && !(it.tab?.keys.length) && !/자문|법률검토|검토보고/.test(t.slice(0, 200) + it.file.name.normalize('NFC'))) { const no = (it.headNo || '').replace(/\s/g, ''); if (!no || ledger.some(has)) { why.push('어느 사건 서류인지 알 수 없습니다.'); tip.group = ledger.find(has)?.id || ''; } }
  return why.length ? { why, tip } : null;
}
// 애매한 파일을 하나씩 묻는다. 'changed': 바꾼 것이 있음, 'closed': 답하지 않고 닫음
async function sortOut(its) {
  let changed = false; const l = its.filter(i => items.includes(i) && unsure(i)); if (!l.length) return '';
  for (let k = 0; k < l.length; k++) {
    const it = l[k], u = unsure(it); if (!u) continue; const a = await askClass(it, u, k + 1, l.length); if (!a) return 'closed';
    for (const i of a.all ? l.slice(k) : [it]) {
      const was = clsKey(i), ro = rowOf(a.group), t0 = i.tab, old = i.opt.group; setType(i, a.type); i.vague = false; if (i.opt.blog) { /* 사건에 묶지 않는다 */ } else if (ro) Object.assign(i.opt, { group: ro.id, kind: ro.kind, side: ro.side }); else if (a.group) i.opt.group = a.group; else { delete i.opt.group; i.opt.kind = a.kind; }
      i.clsOk = clsKey(i); if (was === i.clsOk) continue; changed = true; i.hint = '';
      // 잘못 골랐던 사건에 이 서류의 번호가 붙었으면 떼어 낸다. 두 사건의 이름표가 섞이면 안 된다
      if (t0 && old && old !== i.opt.group) { const no = i.headNo && aliasNo(i.headNo.replace(/\s/g, '')), r0 = rowOf(old); if (no && !(r0 && G.nos(r0).includes(i.headNo.replace(/\s/g, '')))) t0.keys = t0.keys.filter(x => x !== no); i.tab = null; i.link = ''; }
    }
    if (a.all) break;
  }
  if (changed) { const g = new Set(its.map(i => i.opt.group || '')); if (g.size === 1 && [...g][0] && [...g][0] !== caseName()) pick([...g][0]); }
  draw(); return changed ? 'changed' : 'ok';
}
function askClass(it, { why, tip }, k, all) {
  const d = $('cl'), opts = (s, l, v) => { s.replaceChildren(...l.map(([a, t]) => el('option', { value: a, textContent: t }))); s.value = l.some(x => x[0] === v) ? v : l[0][0]; };
  $('cl-h').textContent = all > 1 ? `분류를 확인해 주세요 (${k}/${all})` : '분류를 확인해 주세요'; $('cl-f').textContent = it.file.name; $('cl-w').replaceChildren(...why.map(w => el('li', { textContent: w })));
  opts($('cl-type'), [...[...['brief', 'opp', 'evid', 'mine'], ...(mode === 'asso' ? ['boss'] : [])].map(t => [t, C.TYPES[t].name]), ['blog', '내 블로그 글']], tip.type || it.type);
  opts($('cl-case'), [...G.sorted(ledger).flat().map(r => [r.id, `${r.id}${r.nick ? ' ' + r.nick : ''}${r.client ? ` (${r.client})` : ''}`]), ...(it.opt.group && !rowOf(it.opt.group) ? [[it.opt.group, `${it.opt.group} (직접 적은 사건)`]] : []), ['', '목록에 없는 사건 (분류만 고르기)']], tip.group || it.opt.group || '');
  opts($('cl-kind'), Object.keys(C.KINDS).map(x => [x, x]), it.opt.kind || '그 밖'); const kd = () => { $('cl-kindb').hidden = !!$('cl-case').value; }; $('cl-case').onchange = kd; kd();
  $('cl-allb').hidden = k >= all; $('cl-all').checked = false; $('cl-allt').textContent = `남은 파일 ${all - k}개도 모두 이렇게 분류`;
  return new Promise(ok => { let a = null; $('cl-ok').onclick = () => { a = { type: $('cl-type').value, group: $('cl-case').value, kind: $('cl-kind').value, all: $('cl-all').checked }; d.close(); }; d.onclose = () => ok(a); d.showModal(); $('cl-type').focus(); });
}
// 폴더에 그대로 넣을 때: 단추 가운데 하나를 고르게 한다. 닫으면 undefined
function pickOne(title, text, l) {
  const d = $('wh'); $('wh-h').textContent = title; $('wh-t').textContent = text;
  return new Promise(ok => { let a; $('wh-l').replaceChildren(...l.map(([v, t], i) => el('button', { type: 'button', className: i ? 'x' : 'solid', textContent: t, onclick: () => { a = v; d.close(); } }))); d.onclose = () => ok(a); d.showModal(); });
}
async function surePath(path, said, fs) {
  const rows = ledger.filter(r => path.startsWith(T.home(caseDir(r.id)) + '/')), r = rows[0], RAW = r && `${T.home(caseDir(r.id))}/${T.RAW}`;
  const box = async id => { const h = `${T.home(caseDir(id))}/${T.RAW}`; const b = await pickOne(`${id}의 어디에 넣을까요?`, '폴더를 골라 주세요.', [...(G.isTalk(id) ? T.BOX.slice(0, 1) : T.BOX).map(b => [b, b.split('/').pop()]), ['.', '고르지 않고 사건 폴더에']]); return b === undefined ? undefined : b === '.' ? h : `${h}/${b}`; };
  // 파일 이름에 다른 사건 번호나 사람 이름이 있으면 확인한다
  const o = new Set(); for (const f of fs) { const x = G.find(ledger, stemOf(f)).hit; if (x.length === 1) o.add(x[0]); }
  if (r && o.size === 1 && ![...o][0].id.includes(r.id) && [...o][0] !== r) {
    const q = [...o][0], a = await pickOne('어느 사건에 넣을까요?', `"${r.id}"에 넣으려 하는데, 파일 이름은 "${q.id}" 사건 것으로 보입니다.`, [[q.id, `${q.id}에 넣기`], [r.id, `${r.id}에 그대로 넣기`]]); if (!a) return; if (a !== r.id) { const rest = path.slice(RAW.length); return rest && !(G.isTalk(q.id) && !/상담/.test(rest)) ? `${T.home(caseDir(q.id))}/${T.RAW}${rest}` : box(q.id); }
  }
  if (!said) return path; if (r && path === RAW) return box(r.id);
  // 처음 보는 폴더 이름은 잘못 적은 것일 수 있다. "폴더"나 "새"라고 적었으면 묻지 않는다
  const ps = path.split('/'), nm = ps.pop(); if (/폴더|(?:^|\s)새\s/.test(said) || T.TOP.some(t => t === path || t.startsWith(path + '/')) || (await D.dirs(folder, ps.join('/')).catch(() => [])).includes(nm) || r && T.BOX.some(b => path === `${RAW}/${b}`)) return path;
  const a = await pickOne('없는 폴더입니다', `"${nm}"${r ? ` 폴더가 ${r.id} 안에` : ' 폴더가'} 없습니다. 새로 만들까요?`, [['.', `"${nm}" 폴더 새로 만들기`], ...(r ? [[r.id, `${r.id}의 다른 폴더 고르기`]] : G.sorted(ledger).flat().slice(0, 6).map(r => [r.id, `${r.id}에 넣기`]))]);
  return a === undefined ? undefined : a === '.' ? path : box(a);
}
async function addFiles(list, quick, kind = '', told = null) {
  // 사건 서류는 어느 사건인지 먼저 정한다. 사건이 섞이지 않게 하는 가장 확실한 방법이다
  if (quick && !caseName() && !told?.skip && !told?.blog && ![...list].every(isBlog)) { list = [...list]; if (!list.some(f => OKEXT.test(f.name) && !/\.zip$/i.test(f.name))) { /* 묶음은 사건이 필요 없다 */ } else { view('in'); return whichCase(`파일 ${list.length}개를 받았습니다. 어느 사건인지 고르거나 새 번호를 매겨 주세요.`, () => addFiles(list, quick, kind, { ...told, skip: true })); } }
  const spoken = !!told; if (told) { told = { ...told }; delete told.skip; for (const [f, d] of told.dates || []) if (d) dateOf.set(f, d); delete told.dates; if (!Object.keys(told).length) told = null; }
  const row = quick && rowOf(caseName()); if (row) told = { kind: row.kind, side: row.side, ...told };
  const msgs = [], fresh = []; view(quick ? 'in' : 'ref');
  for (const f of list) {
    if (/\.zip$/i.test(f.name)) {
      try {
        const z = await JSZip.loadAsync(f), files = {};
        for (const n in z.files) if (!z.files[n].dir && /\.md$/.test(n)) files[C.memPath(n.replace(/^법률자료\//, ''))] = await z.files[n].async('string');
        if (!files['00_목차.md']) { msgs.push(`${f.name}: 이 프로그램으로 만든 묶음이 아닙니다.`); continue; }
        C.fillKeys(files); lib = { ...files }; takeMine(files); drawAsk();
        base = files; msgs.push(`기존 묶음에 이어서 넣습니다. 자료 파일 ${C.buildIndex(files).count}개, 노하우 ${myself().know}개, 진행 사건 ${cases.length}건이 있습니다.`);
      } catch { msgs.push(`${f.name}: 열 수 없는 압축 파일입니다.`); }
    } else if (!OKEXT.test(f.name)) msgs.push(`${f.name}: 넣을 수 없는 형식입니다.`);
    else { const it = { file: f, type: quick ? '' : kind, hint: '살펴보는 중…', opt: { ocr: 'auto', spread: 'auto', mask: 'auto', ...(quick && caseName() ? { group: caseName() } : {}), ...told }, state: '', step: quick ? 'in' : 'ref' }; if (quick && (told?.blog || !kind && isBlog(f))) { setType(it, 'blog'); delete it.opt.exhibit; } items.push(it); fresh.push(it); }
  }
  note(msgs.join('\n')); draw(); const moved = [];
  for (const it of fresh) {
    const [t, h] = await guess(it); if (it.opt.blog) { it.vague = false; it.headNo = ''; it.hint = '내 블로그 글로 넣었습니다. 사건과 섞지 않고 글 쓰는 법만 배웁니다.'; it.opt = { ...it.opt, mask: 'yes', kind: '그 밖', side: '' }; draw(); continue; }
    if (quick) {
      // 고른 칸이 있으면 그 종류로, 없으면 증거번호나 사진인지 먼저 본다
      const ev = /^(?:jpe?g|png|webp|bmp|csv)$/i.test(f2(it)) || t === 'note' || /^[\s\d._(\[-]*(?:소?갑|소?을|병|증)\s*(?:제\s*)?\d/.test(it.file.name.normalize('NFC'));
      it.type = kind || (ev ? 'evid' : ['mine', 'brief', 'opp', 'boss'].includes(t) ? t : /판결문으로/.test(h) ? 'mine' : 'brief');
      it.hint = kind || t === it.type ? (kind ? '' : h) : `"${C.TYPES[it.type].name}"으로 넣었습니다. 다르면 바꾼 뒤 "한 번에 정리하기"를 누르세요.`; if (kind) it.opt.side = ''; Object.assign(it.opt, told); it.opt.mask = 'yes';
      // 종류를 확실히 알 수 없어 짐작으로 정한 것은 저장하기 전에 묻는다
      it.vague = !kind && (ev ? t === 'note' && !/^[\s\d._(\[-]*(?:소?갑|소?을|병|증)\s*(?:제\s*)?\d/.test(it.file.name.normalize('NFC')) && !EVID.test(it.file.name.normalize('NFC') + it.peek?.slice(0, 400)) : t !== it.type && it.looks !== 'jud');
      // 서류 맨 앞의 사건번호가 목록의 다른 사건 것이면 그 사건으로 넣는다. 다른 사건 폴더에 섞이면 안 된다
      const own = it.headNo && ledger.find(r => G.nos(r).includes(it.headNo.replace(/\s/g, ''))); if (own && own.id !== it.opt.group) { if (it.opt.group) moved.push(`${it.file.name}: 서류 속 사건번호가 "${own.id}"의 것이라 그 사건으로 넣었습니다.`); Object.assign(it.opt, { group: own.id, kind: own.kind, side: own.side }); } }  else { if (!it.type) it.type = t; it.hint = kind ? '' : h; }
    draw();
  }
  if (moved.length) { note([...msgs, ...moved].join('\n')); say0(moved.join(' '), true); const g = new Set(fresh.map(i => i.opt.group)); if (g.size === 1) pick([...g][0]); }
  // 증거는 사건번호가 없으니 서면을 먼저 정리해 같은 사건에 묶는다
  if (quick && fresh.length) { await sortOut(fresh); const late = i => i.type === 'evid'; await run([...fresh.filter(i => !late(i)), ...items.filter(i => late(i) && (fresh.includes(i) || i.done))]);
    const again = items.filter(i => i.done && i.tab && !i.link && i.tab.keys.some(k => !k.startsWith('g:'))); if (again.length) { again.forEach(i => { i.key = ''; }); await run(again); }
    if (await sortOut(fresh) === 'changed') await run(fresh); }
  // 목록에 비어 있는 실제 사건번호는 서면에서 찾아 채우고, 적힌 것과 다르면 알린다
  if (quick) { const odd = []; for (const it of fresh) { const r = rowOf(it.opt.group), n = (it.headNo || '').replace(/\s/g, ''); if (!r || !n || !C.isOurs(it.type) && it.type !== 'mine') continue; if (!r.no && it.realNo === n) { r.no = n; keepLedger(); } else if (r.no && !G.nos(r).includes(n) && it.realNo === n) odd.push(`${it.file.name}: 서류 속 사건번호(${n})가 "${r.id}" 목록에 적힌 번호와 다릅니다. 항소심처럼 같은 사건이면 목록에서 "고치기"를 눌러 쉼표로 더해 주세요.`); } drawLedger(); if (odd.length || moved.length) { note([...msgs, ...moved, ...odd].join('\n')); say0([...moved, ...odd].join(' '), true); } }
  else if (spoken && fresh.length && fresh.every(i => i.type)) await run(fresh);
}
/* ---------- 파일과 한마디 ---------- */
let held = [], oneTap = false, byTalk = false; // byTalk: 칸이 앞의 한마디로 채워졌다
const isName = n => /^[가-힣]{3}$/.test(n) && C.ownNames(`${n} 사건`).some(x => x.n === n);
const caseNames = () => [...new Set([...Object.values(lib).map(t => C.parseMeta(t)['사건 묶음']), ...cases.map(c => c.name), ...items.map(i => i.opt.group)].filter(Boolean))];
const realNo = l => { const e = Object.entries(stored('ids', {})).find(([k, v]) => v === l && C.isNo(k)); return e ? e[0] : ''; };
const say0 = (t, bad) => { $('t-say').textContent = t; $('t-say').className = bad ? 'need' : 'good'; $('t-say').hidden = !t; };
/* ---------- 할 일 고르기: 가리기, 되돌리기, 폴더에 넣기 ---------- */
const DO = {
  mask: ['한마디', '민사 2027-01', '가려서 저장하기', '사건을 고르거나 "민사 2027-01 답변서"처럼 적으세요. 의심되는 말만 묻고, 확인하면 그 사건 폴더에 저장합니다.'],
  back: ['', '', '실명으로 되돌려 저장하기', '원고1-1 같은 이름표를 보고 어느 사건인지 알아냅니다. 되돌린 파일에는 실명이 있으니 AI에 올리지 마세요.'],
  put: ['폴더 이름', '민사 2027-01', '이 폴더에 넣기', '"민사 2027-01 증거"나 "홍보"처럼 적으세요. 가리지 않은 원본 그대로 들어가니, 넣은 파일은 AI에 올리지 마세요. 없는 폴더면 만들지 물어봅니다.'] };
function setDo(d) {
  if (d !== 'again') $('r-box').hidden = true; else { doing = d; $('one').dataset.do = d; document.querySelectorAll('.seg [data-do]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.do === d))); waitFor = null; say0(''); $('r-box').hidden = false; return drawAgain(); }
  doing = d; $('one').dataset.do = d; document.querySelectorAll('.seg [data-do]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.do === d)));
  const [l, p, g, t] = DO[d]; $('t-lab').textContent = l; $('t-text').placeholder = p; $('t-go').textContent = g; $('t-hint').textContent = t; $('t-textb').hidden = $('cases1').hidden = d === 'back'; $('t-pasteb').hidden = d !== 'back'; waitFor = null; $('l-ask').hidden = true; say0(''); drawRecent(); nameDay();
}
// 어느 화면에서든 한 번에 온다. 파일을 이 단추 위에 바로 놓아도 된다
const recent = () => stored('putdirs', []);
function drawRecent() { const l = recent(); $('t-recent').hidden = doing !== 'put' || !l.length; $('t-recent').querySelector('.btns').replaceChildren(...l.map(p => el('button', { type: 'button', className: 'x', textContent: T.spoken(p), onclick: () => putFiles(p) })));
  const r = rowOf(caseName()), box = r ? (G.isTalk(r.id) ? T.BOX.slice(0, 2) : T.BOX).map(b => [b.split('/').pop(), `${T.home(caseDir(r.id))}/${T.RAW}/${b}`]) : []; $('t-box').hidden = doing !== 'put'; $('t-boxt').textContent = r ? `${r.id}의 어디에 넣을까요?` : '자주 쓰는 곳 (사건을 고르면 그 사건의 칸이 나옵니다)';
  $('t-box').querySelector('.btns').replaceChildren(...[...box, ...(r ? [] : [['홍보 › 업로드 전', T.POST[0]], ['홍보 › 업로드', T.POST[1]], ['승소', T.WIN], ['패소', T.LOSE], ['수집 판결문', T.GOT], ['법률자료집', T.LAW]])].map(([t, p]) => el('button', { type: 'button', className: 'x', textContent: t, onclick: () => putFiles(p) }))); }
const fastPut = fs => { view('in'); setDo('put'); if (fs?.length) hold(fs); scrollTo(0, 0); $('t-text').focus({ preventScroll: true }); };
$('fast').onclick = () => fastPut();
document.querySelectorAll('.seg [data-do]').forEach(b => { b.onclick = () => setDo(b.dataset.do); });
// "민사 2027-01 증거 폴더에 넣어줘" → 그 사건 폴더 안의 "증거". 사건이 아니면 적은 이름 그대로
function rawPath(text) {
  const t = text.normalize('NFC').trim().replace(/\s*(?:이라는|라는)?\s*(?:폴더)?(?:에다가|에다|에|으로|로)?\s*(?:좀\s*)?(?:넣어|저장해|보관해|옮겨)\s*(?:줘|주세요|놔|둬)?\s*[.!]?$/, '').replace(/\s*폴더$/, '').trim(), f = G.find(ledger, t);
  if (f.hit.length > 1) return { many: f.hit }; if (f.said && !f.hit.length) return { none: f.said };
  const r = f.hit[0] || (!t || T.boxOf(t) && !T.topOf(t) && t.length < 12) && rowOf(caseName()); if (!r && T.topOf(t)) return { path: T.topOf(t) }; if (!r) return t ? { path: T.renum(t.split(/[\/\\]/).map(x => C.safe(x, 50)).filter(Boolean).join('/')) } : {};
  let rest = f.hit[0] ? t.replace(f.said || '', ' ') : t; for (const w of f.said ? [] : [...G.nos(r), r.nick, ...G.people(r)]) if (w) rest = rest.replace(w, ' '); rest = rest.replace(/(?<![가-힣])사건(?![가-힣])/g, ' ').replace(/\s+/g, ' ').trim();
  const b = T.boxOf(rest) || (!rest && G.isTalk(r.id) ? T.BOX[0] : ''); return { path: `${T.home(caseDir(r.id))}/${T.RAW}${b ? '/' + b : rest ? '/' + C.safe(rest, 50) : ''}` };
}
// 그대로 넣는 파일도 날짜로 시작하게 하고, 사건 폴더면 당사자를 붙인다. 이미 날짜로 시작하는 이름은 그대로 둔다
function putName(f, path) {
  const ext = f.name.match(/\.[^.]+$/)?.[0] || '', s = stemOf(f).replace(/[\\/:*?"<>|]/g, ' '), r = ledger.find(r => path.startsWith(T.home(caseDir(r.id)) + '/')); d = chosen(f); if (N.dated(s) && !d) return s + ext;
  return N.build(N.ymd(d) || now6(), d ? N.core(s) : s, r ? N.parties(r, null) : null, { theirs: path.includes('/' + T.BOX[5]) }) + ext;
}
async function putFiles(to) {
  const p = to ? { path: to } : rawPath($('t-text').value), fs = held; if (!fs.length) return say0('먼저 파일을 놓아 주세요.', true);
  if (p.many) return say0(`맞는 사건이 여럿입니다: ${p.many.map(r => r.id).join(', ')}. 번호로 적어 주세요.`, true); if (p.none) return say0(`"${p.none}" 사건이 목록에 없습니다. 번호를 확인하거나 새 사건 번호를 매겨 주세요.`, true); if (!p.path) return say0('폴더 이름을 적거나 사건을 골라 주세요.', true);
  if (!folder && waiting) await connect(waiting); // 지난번에 정한 폴더를 다시 쓰도록 허락받는다
  if (!folder) return say0(MINI ? '저장 폴더를 먼저 정해 주세요.' : '저장 폴더를 먼저 정해 주세요. 설정에서 정할 수 있습니다.', true);
  { const q = await surePath(p.path, to ? '' : $('t-text').value.trim() || ' ', fs); if (!q) return say0('넣지 않았습니다. 넣을 곳을 정하고 다시 눌러 주세요.', true); p.path = q; }
  const bad = []; let n = 0, at = ''; for (const f of fs) try { at = await D.writeNew(folder, `${p.path}/${putName(f, p.path)}`, f); n++; } catch (e) { console.error(e); bad.push(f); }
  if (n) { try { localStorage.setItem('lawpack-putdirs', JSON.stringify([p.path, ...recent().filter(x => x !== p.path)].slice(0, 6))); } catch {} drawRecent(); }
  held = bad; bad.length ? drawHeld() : noDay(); if (!bad.length) $('t-text').value = ''; say0(`${n ? `파일 ${n}개를 넣었습니다: ${folder.name} > ${at.split('/').slice(0, -1).join(' > ')}. 파일 이름: ${at.split('/').pop()}${n > 1 ? ' 등' : ''}` : ''}${bad.length ? ` ${bad.map(f => f.name).join(', ')}은(는) 넣지 못했습니다. 저장 폴더를 다시 연결해 주세요.` : ''}`, bad.length);
}
function hold(list) {
  const ok = f => doing === 'put' || OKEXT.test(f.name) && !/\.zip$/i.test(f.name); held.push(...[...list].filter(ok)); drawHeld();
  const no = [...list].filter(f => !ok(f)); $('t-say').hidden = !no.length; $('t-say').className = 'need'; if (no.length) $('t-say').textContent = `여기에 넣을 수 없는 형식입니다: ${no.map(f => f.name).join(', ')}`;
}
let day = ''; const days = new WeakMap(), chosen = f => days.get(f) || day, dayFor = f => chosen(f) || (N.dated(f.name) ? K.full(N.ymd(f.name.match(/^\d+/)[0])) : ''); // day: 달력에서 고른 날. 안 고르면 오늘
function drawHeld() {
  $('t-list').replaceChildren(...held.map((f, i) => el('li', {}, el('span', { textContent: f.name }), held.length > 1 ? K.button(() => dayFor(f) || K.now(), s => { days.set(f, s); nameDay(); }, undefined, true) : '', el('button', { type: 'button', className: 'link', textContent: '빼기', onclick: () => { held.splice(i, 1); drawHeld(); } })))); $('t-list').hidden = !held.length; nameDay();
}
const dayB = K.button(() => held.length === 1 && dayFor(held[0]) || day || K.now(), s => { day = s; for (const f of held) days.delete(f); drawHeld(); }); $('t-day').append(dayB);
// 고른 날짜로 이름이 어떻게 시작하는지 바로 보여 준다
function nameDay() {
  dayB.fresh(); const r = rowOf(caseName()), d = held.length === 1 ? dayFor(held[0]) : day, who = r && doing !== 'back' ? N.parties(r, null) : null, f = held[0], x = doing === 'put' && f && N.dated(f.name) && !chosen(f) ? stemOf(f) : N.build(N.ymd(d || K.now()), doing === 'put' && f ? N.core(stemOf(f)) : '준비서면', who);
  $('t-dayl').textContent = held.length > 1 ? '모든 파일을 같은 날짜로 (하나만 바꾸려면 파일 옆 날짜를 누르세요)' : '파일 이름의 날짜 (누르면 달력)';
  $('t-name').textContent = doing === 'put' && f ? x : `예: ${x}`;
}
$('t-file').onchange = e => { hold(e.target.files); e.target.value = ''; }; const noDay = () => { day = ''; drawHeld(); }; setDo('mask');
// 알아들은 대로 칸을 채우고 바로 처리한다. 사건이 바뀌면 앞 사건에 적어 둔 이름은 비운다
$('talk').onsubmit = async e => {
  e.preventDefault(); const paste = $('t-paste').value.trim();
  if (running) return say0('앞에 넣은 파일을 처리하는 중입니다. 끝나면 다시 눌러 주세요.', true); if (!held.length && !(doing === 'back' && paste)) return say0('먼저 파일을 놓아 주세요.', true);
  if (doing === 'put') return putFiles();
  // AI가 써 준 초안이면 가리는 것이 아니라 실명으로 되돌린다
  if (doing === 'back' || /초안|실명(?:으로|화)|실제\s?이름으로|되돌/.test($('t-text').value) || await allDrafts(held)) { const l = held; $('t-text').value = ''; $('t-paste').value = ''; if (paste && doing === 'back') l.push(new File([paste], '붙여 넣은 초안.md')); const dates = new Map(l.map(f => [f, dayFor(f)])); held = []; noDay(); say0('실명으로 되돌리는 중…'); return takeDrafts(l, dates); }
  const text = $('t-text').value, o = hear(text, { cases: caseNames().filter(c => !rowOf(c)), people, realNo, isName }), ref = ['coll', 'other', 'exam', 'book', 'note'].includes(o.type), fs = held; if (!o.type && fs.every(isBlog)) { o.type = 'brief'; o.blog = true; }
  if (o.type === 'boss' && mode !== 'asso') o.type = 'brief';
  const opt = { ...(o.blog ? { blog: true } : {}), ...(o.kind ? { kind: o.kind } : {}), ...(o.side ? { side: o.side } : {}), ...(o.outcome ? { outcome: o.outcome } : {}), ...(o.by ? { by: o.by } : {}), ...(o.exhibit && fs.length === 1 ? { exhibit: o.exhibit } : {}) };
  const go = async () => {
    const cs = caseName(), r = rowOf(cs), dates = new Map(fs.map(f => [f, dayFor(f)])); held = []; noDay(); $('t-text').value = '';
    const got = o.blog ? ['내 블로그 글'] : [o.type && C.TYPES[o.type].name, !ref && cs && `"${cs}" 사건`, !ref && (r?.side || o.side) && `의뢰인 ${r?.side || o.side}`, !ref && o.outcome, !ref && o.by && `${o.by} 쪽이 낸 것`, !ref && fs.length === 1 && o.exhibit].filter(Boolean);
    say0(`${got.length ? `이렇게 알아들었습니다: ${got.join(', ')}. ` : ''}${o.type ? '' : '종류는 파일을 보고 정합니다. '}${!ref && !cs && !o.blog ? '사건은 서면 속 사건번호로 묶습니다. ' : ''}다르면 아래 목록에서 바꿔 주세요.`);
    oneTap = true; if (r) { delete opt.kind; delete opt.side; } await addFiles(fs, !ref, o.type || '', { ...opt, skip: true, dates });
    if (ref) note($('t-say').textContent); // 자료 화면으로 옮겨 가므로 거기서도 알려 준다
    // 책처럼 가릴 것이 없으면 확인할 것도 없으니 바로 저장한다
    if (folder && !$('result').hidden && $('maskbox').hidden && items.some(i => i.done)) await saveAll();
  };
  if (ref || o.blog) return go();
  // 사건: 말한 번호나 이름으로 찾고, 처음 듣는 사건이면 번호를 새로 매긴다. 앞 파일의 사건은 이어 가지 않는다
  const fresh = /(?:새|신규|새로운)\s?(?:민사|형사|가사|행정\s?(?:소송|심판)?|학폭위?)?\s?사건|신건/.test(text), talk = /(?:새|신규|새로운|첫)\s?(?:민사|형사|가사|행정\s?(?:소송|심판)?|학폭위?)?\s?상담/.test(text), f = fresh || talk ? { hit: [] } : G.find(ledger, text), named = { client: o.names.client?.join(', ') || o.real?.join(', ') || '', foe: o.names.foe?.join(', ') || '' };
  if (f.hit.length === 1) { const r = f.hit[0]; for (const k of ['client', 'foe']) if (!r[k] && named[k] && !o.real) r[k] = named[k]; if (!r.no && o.no) r.no = o.no; keepLedger(); pick(r.id); byTalk = true; return go(); }
  if (!fresh && !talk && o.group && o.old) { pick(o.group); byTalk = true; return go(); }
  const pre = { kind: o.kind, side: o.side, no: o.no, ...named, nick: o.old ? '' : o.group || '', talk }, says = fresh || talk || o.group || o.real || o.no || named.client;
  if (f.hit.length > 1) { say0('그 말에 맞는 사건이 여럿입니다. 위의 목록에서 골라 주세요.', true); return whichCase(`맞는 사건이 여럿입니다: ${f.hit.map(r => r.id).join(', ')}. 목록에서 골라 주세요.`, go); }
  if (f.said) { say0(`"${f.said}" 사건이 목록에 없습니다. 위에서 고르거나 새로 만들어 주세요.`, true); return whichCase(`"${f.said}" 사건이 목록에 없습니다. 고르거나 새 번호를 매겨 주세요.`, go); }
  if (says && o.kind) { const r = addRow(pre); pick(r.id); byTalk = true; await go(); return say0(`새 ${talk ? '상담' : '사건'} 번호 "${r.id}"을 매겼습니다. ${$('t-say').textContent}`); }
  if (caseName() && !byTalk && !says) return go();
  say0(says ? '처음 듣는 사건입니다. 위에서 분류와 원고·피고를 확인하고 번호를 매겨 주세요.' : '어느 사건인지 위에서 골라 주세요.'); pick(''); whichCase(says ? '처음 듣는 사건입니다. 확인하고 "번호 매기기"를 누르면 이어서 넣습니다.' : `파일 ${fs.length}개를 받았습니다. 어느 사건인지 고르거나 새 번호를 매겨 주세요.`, go); if (says) openRow(null, pre);
};
// 책과 판결을 읽고 나면 키워드를 저절로 넣는다. 열어 보면 끄거나 더할 수 있다
const KEYED = new Set(['book', 'coll', 'note', 'other', 'exam', 'digest']);
const keysOf = it => it.opt.keys || (it.keys ||= C.keywords(it.res.files.map(f => f[1])));
function keyBox(it) {
  const tip = (it.keys ||= C.keywords(it.res.files.map(f => f[1]))), on = keysOf(it), all = [...new Set([...tip, ...on])];
  const set = ks => { it.opt.keys = ks; touched(); const at = it.row, n = keyBox(it); at.querySelector('.keys').replaceWith(n); return n; };
  const inp = el('input', { placeholder: '키워드 더하기', ariaLabel: '키워드 더하기', onkeydown: e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); add(); } } });
  const add = () => { const w = inp.value.split(/[,;]/).map(x => x.trim()).filter(Boolean); if (w.length) set([...new Set([...on, ...w])]).querySelector('input').focus(); };
  return el('details', { className: 'keys', open: !!it.keyOpen, ontoggle: e => { it.keyOpen = e.target.open; } }, el('summary', {}, el('b', { textContent: '키워드를 자동으로 넣었습니다' }), on.length ? `: ${on.slice(0, 5).join(', ')}${on.length > 5 ? ' 등' : ''}` : ''), el('p', { className: 'hint', textContent: '그대로 저장하면 됩니다. 장마다 그 장의 키워드가 따로 붙고, 같은 말이 나오는 사건에서 먼저 꺼냅니다. 아래는 이 자료 전체의 대표 키워드입니다. 누르면 빠집니다.' }),
    all.length ? el('div', { className: 'chips' }, ...all.map(k => el('button', { type: 'button', textContent: k, ariaPressed: String(on.includes(k)), onclick: () => set(on.includes(k) ? on.filter(x => x !== k) : [...on, k]) }))) : el('p', { className: 'hint', textContent: '권할 만한 말을 찾지 못했습니다. 직접 적어 주세요.' }),
    el('div', { className: 'addkey' }, inp, el('button', { type: 'button', textContent: '더하기', onclick: add })));
}
// 어떤 사건에서 쓸지 정한다. 사건번호나 사람 이름을 적으면 내가 매긴 번호로 바꿔 둔다 (실제 번호와 이름은 자료에 남기지 않는다)
function useWord(x) {
  const f = s => s.replace(/\s/g, ''), r = ledger.find(r => [r.id, r.was, r.nick, ...G.nos(r), ...G.people(r)].some(v => v && f(v) === f(x))); if (r) return r.id;
  const g = G.find(ledger, x); if (g.said && g.hit.length === 1 && f(g.said) === f(x)) return g.hit[0].id;
  const ns = new Map([...ledger.flatMap(G.people), ...people.flatMap(t => Object.keys(t.n))].filter(n => n.length > 1 && !C.isId(n)).map(n => [n, '○○'])); return hideIds(ns.size ? C.makeNameMasker(ns)(x) : x).replace(/;/g, ' ').trim();
}
function usesBox(it) {
  const on = it.opt.uses || [], set = (v, typing) => { it.opt.uses = [...new Set(v)]; if (it.done) touched(); const n = usesBox(it); box.replaceWith(n); if (typing) n.querySelector('input').focus(); };
  const inp = el('input', { placeholder: '예: 상가 명도, 민사 2027-01, 2024가단1234', ariaLabel: '활용할 사건', autocomplete: 'off', spellcheck: false, onkeydown: e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); add(); } }, onchange: () => add(true) });
  const add = quiet => { const w = inp.value.split(/[,;\n]/).map(x => x.trim()).filter(x => x.length > 1).map(useWord).filter(Boolean); inp.value = ''; if (w.length) set([...on, ...w], !quiet); };
  const rows = G.sorted(ledger).flat().filter(r => !on.includes(r.id)).slice(0, 6);
  const box = el('fieldset', { className: 'uses' }, el('legend', { textContent: '어떤 사건에서 활용할까요?' }), el('p', { className: 'hint', textContent: '키워드나 사건번호로 지정하세요. 지정한 사건에서는 이 자료를 가장 먼저 꺼냅니다. 비워 두면 알아서 고릅니다.' }),
    on.length ? el('div', { className: 'chips' }, ...on.map(u => el('button', { type: 'button', ariaPressed: 'true', title: '누르면 뺍니다', ariaLabel: `${u} 빼기`, textContent: `${realNo(u) || u}${rowOf(u)?.nick ? ` ${rowOf(u).nick}` : ''} ×`, onclick: () => set(on.filter(x => x !== u)) }))) : '',
    el('div', { className: 'addkey' }, inp, el('button', { type: 'button', textContent: '더하기', onmousedown: e => e.preventDefault(), onclick: () => add() })),
    rows.length ? el('div', { className: 'chips' }, el('span', { className: 'sub', textContent: '내 사건에서 고르기' }), ...rows.map(r => el('button', { type: 'button', textContent: `${r.id}${r.nick ? ' ' + r.nick : ''}`, onclick: () => set([...on, r.id]) }))) : '');
  return box;
}
// PDF에서 넣을 쪽: 전체 또는 일부. 일부를 고르면 쪽 그림이 나오고, 누르거나 번호를 적어 고른다
async function openPages(file) {
  const port = new Worker(blobUrl('d-pdfw')), worker = new pdfjs.PDFWorker({ port }), task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), worker, CMapReaderFactory: CMaps, cMapPacked: true, useWorkerFetch: false, isEvalSupported: false });
  task.onPassword = (cb, why) => { const p = prompt(`${file.name}\n${why === 2 ? '비밀번호가 맞지 않습니다. 다시 입력하세요.' : '비밀번호가 걸린 PDF입니다. 비밀번호를 입력하세요.'}`); p === null ? task.destroy() : cb(p); };
  const end = () => { task.destroy().catch(() => {}).then(() => port.terminate()); }; try { return { pdf: await task.promise, end }; } catch (e) { end(); throw e; }
}
let shown = null; // 쪽 그림은 한 번에 한 파일만 펼쳐 메모리를 아낀다
function pagesBox(it) {
  const o = it.opt, box = el('fieldset', { className: 'pages' }), nm = 'pg' + (it.pid ||= ++pagesBox.n), all = it.total ? ` (${it.total}쪽)` : '', redo = () => { if (it.done) { it.done = false; it.state = '쪽을 바꿨습니다. "한 번에 정리하기"를 다시 눌러 주세요.'; const s = it.row?.querySelector('.state'); if (s) s.textContent = it.state; } };
  const pick = (v, t) => el('label', { className: 'chk' }, el('input', { type: 'radio', name: nm, checked: !!o.part === v, onchange: () => { o.part = v; redo(); const n = pagesBox(it); box.replaceWith(n); n.querySelectorAll('input[type=radio]')[+v].focus(); } }), el('span', { textContent: t }));
  box.append(el('legend', { textContent: 'PDF에서 넣을 쪽' }), el('div', { className: 'picks' }, pick(false, '전체' + all), pick(true, '일부 쪽만')));
  if (!o.part) { if (shown?.it === it) { shown.end(); shown = null; } return box; }
  const inp = el('input', { value: o.pages || '', placeholder: '예: 3-10, 25', ariaLabel: '넣을 쪽 번호', autocomplete: 'off', oninput: () => { o.pages = inp.value; redo(); paint(); } }), sum = el('p', { className: 'hint', role: 'status' }), grid = el('div', { className: 'thumbs', role: 'group', ariaLabel: '쪽 고르기' });
  const on = () => C.pageList(o.pages, it.total || 9999), put = l => { o.pages = inp.value = C.pageText(l); redo(); paint(); };
  const paint = () => { const s = new Set(on()); sum.textContent = s.size ? `${it.total ? `${it.total}쪽 가운데 ` : ''}${s.size}쪽을 넣습니다.` : '쪽을 누르거나 번호를 적어 주세요. 번호는 PDF에서 몇 번째 쪽인지입니다.'; grid.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(s.has(+b.dataset.n)))); };
  box.append(el('label', {}, '쪽 번호 (쉼표와 -로 여러 쪽)', inp), el('div', { className: 'btns' }, el('button', { type: 'button', className: 'x', textContent: '모두 지우기', onclick: () => put([]) })), sum, el('p', { className: 'hint', textContent: '그림을 누르면 고르고, 한 번 더 누르면 빠집니다. 첫 쪽을 누른 뒤 Shift를 누른 채 끝 쪽을 누르면 그 사이를 모두 고릅니다.' }), grid); paint();
  // 화면에 보이는 쪽만 그린다
  const fill = ({ pdf }) => {
    it.total = pdf.numPages; let last = 0; const jobs = []; let busy = false;
    const next = async () => { if (busy) return; busy = true; while (jobs.length && shown?.it === it) { const b = jobs.shift(); if (!b.isConnected) continue; try { const pg = await pdf.getPage(+b.dataset.n), v0 = pg.getViewport({ scale: 1 }), v = pg.getViewport({ scale: 220 / Math.max(v0.width, v0.height * .7) }), cv = document.createElement('canvas'); cv.width = v.width; cv.height = v.height; await pg.render({ canvasContext: cv.getContext('2d'), viewport: v, background: '#fff' }).promise; b.firstChild.replaceWith(cv); pg.cleanup(); } catch (e) { if (shown?.it === it) console.warn(e); } } busy = false; };
    const see = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { see.unobserve(e.target); jobs.push(e.target); } next(); }, { root: grid, rootMargin: '300px' });
    grid.replaceChildren(...Array.from({ length: pdf.numPages }, (_, i) => { const n = i + 1, b = el('button', { type: 'button', ariaLabel: `${n}쪽`, disabled: running, onclick: e => { const s = new Set(on()); if (e.shiftKey && last) for (let k = Math.min(last, n); k <= Math.max(last, n); k++) s.add(k); else s.has(n) ? s.delete(n) : s.add(n); last = n; put([...s]); } }, el('i'), el('span', { textContent: String(n) })); b.dataset.n = n; see.observe(b); return b; })); paint();
  };
  if (shown?.it === it) fill(shown); else { shown?.end(); const me = shown = { it, end: () => {} }; grid.textContent = '쪽 그림을 여는 중…'; openPages(it.file).then(x => { if (shown !== me) return x.end(); Object.assign(me, x); const g = it.row?.querySelector('.thumbs'); if (g === grid || !g) fill(me); else { const b = it.row.querySelector('.pages'); b.replaceWith(pagesBox(it)); } }).catch(e => { console.warn(e); if (shown === me) shown = null; grid.textContent = '쪽 그림을 열지 못했습니다. 위 칸에 쪽 번호를 적으면 됩니다.'; }); }
  return box;
}
pagesBox.n = 0;
const typeList = now => Object.entries(C.TYPES).filter(([k]) => k === now || (k !== 'digest' && k !== 'fix' && (k !== 'boss' || mode === 'asso'))).map(([k, t]) => [k, t.name]);
const field = (it, label, key, props = {}) => el('label', {}, label, el('input', { value: it.opt[key] ?? '', ...props, oninput: e => { it.opt[key] = props.type === 'number' ? +e.target.value || 0 : e.target.value; } }));
const choose = (label, val, opts, on) => { const s = el('select', { onchange: e => on(e.target.value) }, ...opts.map(([v, t]) => el('option', { value: v, textContent: t }))); s.value = val; return el('label', {}, label, s); };
function draw() {
  drawName();
  $('list').replaceChildren(...items.map((it, i) => {
    const row = el('li', { className: it.err ? 'bad' : it.done ? 'ok' : '' },
      el('div', { className: 'top' }, el('strong', { textContent: it.file.name }),
        el('button', { type: 'button', className: 'x', textContent: '빼기', disabled: running, onclick: () => { items.splice(i, 1); draw(); } })),
      choose('종류', typeOf(it), [['', '골라 주세요'], ...typeList(it.type).flatMap(x => x[0] === 'brief' ? [x, ['blog', '내 블로그 글']] : [x])], v => { setType(it, v); it.hint = ''; draw(); }),
      it.hint ? el('p', { className: it.type ? 'hint' : 'hint need', textContent: it.hint }) : '',
      C.hasKind(it.type) && !it.opt.blog ? choose('분류', it.opt.kind || '', [['', '알아서 구분'], ...Object.keys(C.KINDS).map(k => [k, k])], v => { it.opt.kind = v; }) : '',
      C.isBook(it.type) ? el('fieldset', {}, el('legend', { textContent: `학습 방향: 이 ${it.type === 'coll' ? '자료집' : '책'}에서 무엇을 배울까요` }), el('div', { className: 'picks' }, ...Object.entries(C.LEARN).map(([k, t]) => {
        const on = () => (it.opt.learn || C.learnOf(it));
        return el('label', { className: 'chk', title: t[1] }, el('input', { type: 'checkbox', checked: on().includes(k), onchange: e => { it.opt.learn = e.target.checked ? [...on(), k] : on().filter(x => x !== k); } }), el('span', { textContent: t[0] }));
      }))) : '',
      KEYED.has(it.type) ? usesBox(it) : '',
      /\.pdf$/i.test(it.file.name) ? pagesBox(it) : '',

      it.done && it.res && KEYED.has(it.type) && !it.pre ? keyBox(it) : '',
      it.type === 'evid' && it.done && !it.link && !it.opt.group ? el('p', { className: 'hint need', style: 'margin:12px 0', textContent: '어느 사건의 증거인지 정하지 못했습니다. 위의 사건번호 칸이나 아래 사건 묶음을 적고 "한 번에 정리하기"를 눌러 주세요.' }) : '',
      it.type === 'evid' ? el('div', { className: 'exgrid' },
        field(it, '증거번호', 'exhibit', { placeholder: '예: 갑 3 (비워도 됨)' }),
        choose('누가 낸 증거', it.opt.by || '', [['', '고르지 않음'], ['우리', '우리'], ['상대방', '상대방']], v => { it.opt.by = v; }),
        choose('어디서 나온 증거', it.opt.src || '', [['', '저절로 구분'], ['당사자 제출', '당사자 제출'], ['소송절차', '소송절차 (사실조회, 감정 등)']], v => { it.opt.src = v; }),
        field(it, '입증취지 (무엇을 보여 주는 증거인지)', 'what', { placeholder: '예: 보증금을 모두 낸 사실' }),
        field(it, '사건 묶음 (같은 사건은 같은 이름)', 'group', { placeholder: '비우면 사건번호로 묶음' })) : '',
      it.type === 'opp' ? field(it, '사건 묶음 (같은 사건은 같은 이름)', 'group', { placeholder: '예: 상가 명도 A' }) : '',
      it.type === 'mine' || it.type === 'brief' || it.type === 'boss' ? el('div', { className: 'grid' },
        field(it, '사건 묶음 (같은 사건은 같은 이름)', 'group', { placeholder: '예: 상가 명도 A' }),
        choose('의뢰인', it.opt.side || '', [['', '고르지 않음'], ...C.SIDES.map(t => [t, t])], v => { it.opt.side = v; }),
        choose('결과 (의뢰인 기준)', it.opt.outcome || '', [['', '고르지 않음'], ...['이김', '일부 이김', '짐', '조정·화해', '진행 중'].map(t => [t, t])], v => { it.opt.outcome = v; })) : '',
      it.type === 'brief' && it.done && it.res && it.hits && !it.pre ? nameBox(it) : '',
      it.type === 'mine' || it.type === 'other' ? field(it, '사건명 (파일 이름에 들어갑니다)', 'cname', { placeholder: it.readName || '비우면 판결문에서 읽습니다' }) : '',
      el('div', { className: 'dayrow' }, el('span', { className: 'lab', textContent: '파일 이름의 날짜' }), K.button(() => it.opt.date || dateOf.get(it.file) || K.full(it.day || now6()), s => { it.opt.date = s; if (it.done && !it.pre) { touched(); note('날짜를 바꿨습니다. 아래에서 "확인한 것으로 저장"을 누르면 파일 이름이 바뀝니다.'); } }, () => paperDay(it))),
      el('details', { open: !!it.open, ontoggle: e => { it.open = e.target.open; } }, el('summary', { textContent: '자세히 정하기 (안 해도 됩니다)' }), el('div', { className: 'grid' },
        C.isBook(it.type) ? choose('원문을 꺼내 볼 때', C.useOf({ type: it.type, use: it.opt.use }), Object.entries(C.BOOK_USE).map(([k, t]) => [k, t[0]]), v => { it.opt.use = v; }) : '',
        field(it, '제목', 'title', { placeholder: '비워도 됩니다' }), field(it, '저자', 'author'), field(it, '판·발행연도', 'edition', { placeholder: '예: 제5판, 2024' }),
        field(it, '넣은 첫 쪽의 실제 책 쪽수', 'first', { type: 'number', min: 1, placeholder: '비우면 자동' }),
        choose('글자 인식', it.opt.ocr, [['auto', '필요한 쪽만'], ['always', '모든 쪽'], ['never', '안 함']], v => { it.opt.ocr = v; }),
        choose('두 쪽 펼침 스캔', it.opt.spread, [['auto', '알아서 구분'], ['yes', '둘로 나누기'], ['no', '나누지 않기']], v => { it.opt.spread = v; }),
        choose('개인정보 가리기', it.opt.mask, [['auto', '판결문, 서면, 증거'], ['yes', '가리기'], ['no', '가리지 않기']], v => { it.opt.mask = v; }))),
      el('p', { className: 'state', textContent: it.err || it.state }));
    row.querySelectorAll('input,select').forEach(x => { x.disabled = running; });
    row.hidden = !!it.type && !!it.step && it.step !== step; it.row = row; return row;
  }));
  const need = items.filter(i => !i.type).length;
  $('bulk').hidden = need < 2 || running; $('need').hidden = !need; $('need').textContent = need ? `종류를 고르지 않은 파일이 ${need}개 있습니다. 고르면 시작할 수 있습니다.` : '';
  drawDirty();
  $('go').disabled = need > 0 || !(items.length || base || hasMine()) || running; $('go').hidden = running; $('stop').hidden = !running;
}
const keyOf = it => JSON.stringify([it.type, { ...it.opt, fname: undefined, pick: undefined }, extraNames(), newTyped(it), it.type === 'evid' && (it.link ? 'ok' : linkOf(it))]);
async function run(only) {
  // 이미 정리했고 설정이 그대로인 파일은 다시 읽지 않는다
  const todo = (only || items).filter(i => !(i.done && i.key === keyOf(i))); view(step);
  running = true; stop = false; $('result').hidden = true; note(''); todo.forEach(i => { i.err = i.state = ''; i.done = false; }); draw();
  let lock = null; try { lock = await navigator.wakeLock.request('screen'); } catch {}
  for (const it of todo) {
    if (stop) { it.state = '멈춰서 처리하지 않았습니다.'; continue; }
    const t0 = Date.now();
    try {
      const r = await processFile(it, (n, msg, total) => {
        const left = n > 2 ? Math.round((Date.now() - t0) / n * (total - n) / 1000) : 0;
        it.state = `${msg} ${n}/${total}${left > 5 ? ` · 약 ${left > 90 ? Math.round(left / 60) + '분' : left + '초'} 남음` : ''}`;
        it.row.querySelector('.state').textContent = it.state;
      });
      it.res = r; { const k = keeps(); it.off = new Set([...(it.names || [])].map(x => x[0]).filter(n => C.isNo(n) && k.has(n))); } it.sus = it.hits ? C.suspects(r.files.map(f => f[1].replace(/^---[\s\S]*?\n---/, '')).join('\n'), it.names) : [];
      if (it.hits) for (const [g, of] of it.maybe || []) { const x = r.files.map(f => f[1]).join('\n'), i = x.search(new RegExp(`(?<![가-힣])${g}`)); if (i >= 0 && !it.sus.some(y => y.n === g) && !it.names.has(g)) it.sus.unshift({ n: g, k: 1, why: `"${of}"에서 성을 뺀 이름일 수 있는 말`, ask: true, count: x.split(g).length - 1, ctx: x.slice(Math.max(0, i - 12), i + g.length + 14).replace(/\s+/g, ' ') }); }
      if (it.hits) lookAgain(it, r.files.map(f => f[1].replace(/^---[\s\S]*?\n---/, '')).join('\n'));
      it.key = stop ? '' : keyOf(it); it.done = true; it.state = `완료 · ${C.TYPES[it.type].name} · 파일 ${r.files.length}개${it.stat?.low ? ` · 확인할 쪽 ${it.stat.low}` : ''}`;
    } catch (e) { console.error(e); it.err = '처리하지 못했습니다: ' + (/[가-힣]/.test(e.message) ? e.message : '파일이 손상되었거나 열 수 없습니다.'); }
    draw();
  }
  try { lock?.release(); } catch {}
  if (ocrPool) { const p = ocrPool; ocrPool = null; (await p.catch(() => null))?.terminate(); }
  running = false; draw();
  if (!items.some(i => i.done) && !base && !hasMine()) return;
  mineText = ownFiles(); own = { own: true, hits: true, names: new Map(), off: new Set(), sus: C.suspects(mineText.map(f => f[1].replace(IDLINE, '')).join('\n')) };
  // 직접 적은 글도 서류처럼 두 번 훑고, 그래도 이름처럼 보이는 말은 확인 목록에 올린다
  { const txt = mineText.map(f => f[1].replace(/^---[\s\S]*?\n---\s*/, '')).join('\n'); lookAgain(own, txt); const more1 = C.ownNames(txt).filter(x => !own.sus.some(y => y.n.includes(x.n) || x.n.includes(y.n))); own.sus = [...more1, ...own.sus]; }
  const n = items.filter(i => i.done).length;
  $('sum').textContent = `자료 ${n}건, 노하우 ${myself().know}개, 진행 사건 ${cases.length}건${hasStyle() ? ', 나의 스타일' : ''}을 정리했습니다.`;
  { const ms = maskedItems().filter(i => i.hits && i.names), a = ms.reduce((t, i) => t + Object.values(i.hits).reduce((x, y) => x + y, 0), 0), b = ms.reduce((t, i) => t + i.sus.filter(x => x.second).length, 0); if (ms.length) $('sum').textContent += ` 두 번 훑었습니다. 첫 번째에 ${a}곳을 가렸고, 두 번째에 놓친 말 ${b}개를 더 찾았습니다.`; }
  // 적었지만 어느 파일에도 없는 말은 오타일 수 있다
  { const ms = items.filter(i => i.missing), miss = ms.length ? ms[0].missing.filter(n => ms.every(i => i.missing.includes(n))) : []; $('exmiss').textContent = miss.length ? `적으셨지만 글에 없는 말: ${miss.join(', ')}. 오타가 아닌지 확인해 주세요.` : ''; $('exmiss').hidden = !miss.length; }
  $('sure').checked = false; drawMask(); $('saved').hidden = true;
  $('result').hidden = false; $('result').scrollIntoView({ behavior: 'smooth', block: 'start' });
  await saveDraft();
}

/* ---------- 두 번 훑기 ---------- */
// 가린 글을 처음부터 다시 읽어 놓친 말을 확인 목록에 더한다
function lookAgain(it, text, names = it.names) {
  const fresh = C.secondLook(text, names, new Set(it.sus.map(x => x.n))).filter(x => !it.sus.some(y => y.n.includes(x.n) || x.n.includes(y.n)));
  it.sus = [...fresh, ...it.sus]; it.sus.forEach(hideFirst); return fresh;
}
// 이름으로 보이는 말은 묻지 않고 먼저 가린다. 사람이 표시를 푼 말은 다시 가리지 않는다
const declined = new Set(), auto = new Set();
// 뺀 파일에서만 나온 말은 더 가리지 않는다
const hidden = () => [...more].filter(n => !auto.has(n) || [...items, own].some(i => i?.sus?.some(x => x.n === n)));
function hideFirst(x) { if (!C.preMask(x)) return; x.auto = true; if (!declined.has(x.n)) { if (!more.has(x.n)) auto.add(x.n); more.add(x.n); } }
// 저장 직전: 표시하고 적은 말까지 가린 글을 한 번 더 훑는다. 새로 찾은 것이 있으면 저장하지 않고 보여 준다
function lastLook() {
  const typed = $('extra2').value.split(/[,\n]/).map(x => x.trim()).filter(x => x.length > 1); let n = 0;
  for (const it of maskedItems()) {
    if (!it.names) continue;
    const t = touch(it)((it.own ? mineText : it.res.files).map(f => f[1].replace(/^---[\s\S]*?\n---/, '')).join('\n'));
    const names = new Map([...it.names, ...[...more, ...typed].map(x => [x, '가림'])]), shown = [...it.sus.map(x => x.n), ...it.names.keys(), ...typed];
    const fresh = [...C.secondLook(t, names), ...C.suspects(t, names).filter(x => x.k === 1)].filter((x, i, a) => !shown.some(y => y.includes(x.n) || x.n.includes(y)) && a.findIndex(y => y.n === x.n) === i);
    it.sus = [...fresh.map(x => ({ ...x, second: true, last: true })), ...it.sus]; fresh.forEach(hideFirst); n += fresh.length;
  }
  if (!n) return true;
  $('sure').checked = false; drawMask(); say(`저장하기 전에 한 번 더 훑어 놓친 말 ${n}개를 더 찾았습니다. 이름으로 보이는 말은 가려 두었습니다. 아래를 보고 확인한 뒤 다시 저장해 주세요.`, true); $('maskbox').scrollIntoView({ behavior: 'smooth', block: 'start' }); return false;
}

/* ---------- 가린 결과 확인 ---------- */
let own = null, mineText = []; const IDLINE = /^번호: .*$/m; // 글마다 붙는 내부 번호는 묻지도 가리지도 않는다. 바뀌면 기록과 이어지지 않는다
const more = new Set();
function ownFiles() {
  const cm = C.makeMasker(C.findNames([], extraNames(), new Map([...pastNames(), ...typed()]))), hide = c => Object.fromEntries(Object.entries(c).map(([k, v]) => [k, k === 'id' || k === 'date' ? v : hideIds(cm(v || ''))]));
  const out = [...cards.map((c, i) => C.renderCard(hide(c), i)), ...cases.map((c, i) => { const t = tabBy(groupKey(c.name), stored('ids', {})[(c.no || '').replace(/\s/g, '')] || c.no), f = t ? C.makeNameMasker(P.seeds(t)) : x => x; return C.renderCase(hide(Object.fromEntries(Object.entries(c).map(([k, v]) => [k, typeof v === 'string' && k !== 'id' && k !== 'date' ? f(v) : v]))), i); })];
  if (hasStyle()) out.push([C.STYLE_FILE, C.renderStyle(hide(style))]);
  return out;
}
// 글자 인식을 다시 하지 않고, 고른 이름만 더 가리거나 되돌린다
const labelOf = (it, n) => !C.isId(n) && it.tab?.n[n] || it.names.get(n);
// 이 사건 이름표에 아직 없는, 표시하거나 적은 말. 사건 안에서 차례가 같아야 번호가 같다
function extraFor(it, all) {
  all ||= [...new Set([...hidden(), ...$('extra2').value.split(/[,\n]/).map(x => x.trim()).filter(x => x.length > 1)])];
  const mates = items.filter(i => i.done && i.tab === it.tab && i.raw);
  return all.filter(n => !C.isId(n) && !(n in it.tab.n) && mates.some(i => i.raw.includes(n.replace(/\s/g, ''))));
}
function calledIn(it, add) {
  const k = [...add].filter(([n]) => /^[가-힣]{3,4}$/.test(n)).join(); if (it.calledK === k && it.calledR === it.res) return it.called;
  const t = (it.own ? mineText : it.res?.files || []).map(f => f[1]).join('\n'); it.calledK = k; it.calledR = it.res;
  return it.called = new Map(!k ? [] : [...C.callNames(t, new Map([...add, ...it.names]))].filter(([, x]) => x.sure).map(([g, x]) => [g, x.l || '[이름 가림]']));
}
const coveredBy = (it, n) => [...(it.called?.keys() || [])].some(g => n === g && !declined.has(g) || n.startsWith(g) && n.length > g.length && !declined.has(g) && /^이?[은는이가을를의와과도]?$/.test(n.slice(g.length)));
function touch(it) {
  const extra = $('extra2').value.split(/[,\n]/).map(x => x.trim()).filter(x => x.length > 1);
  // 표시한 이름과 다른 파일에서 찾은 이름은 모든 파일에 똑같이 적용한다
  const others = [...new Set(items.filter(i => i.done && i.names).flatMap(i => [...i.names.keys()].filter(n => n.length > 2 && !i.off.has(n) && !(C.isId(n) && it.type === 'other'))))];
  const all = [...new Set([...hidden(), ...extra, ...others])], t0 = it.tab, mine = t0 ? extraFor(it, all) : [], no0 = t0 ? P.nextNo(t0, '가림') : 0;
  const add = new Map(all.map((n, i) => [n, C.isNo(n) ? aliasOf(n, '사건번호') : t0 && !C.isId(n) && (t0.n[n] || (mine.includes(n) && P.mk(t0, '가림', no0 + mine.indexOf(n)))) || items.map(x => C.isOrg(n) && x.names?.get(n)).find(Boolean) || `가림${String.fromCharCode(65 + i % 26)}${i > 25 ? i : ''}`]));
  for (const n of [...it.names.keys(), ...it.off]) add.delete(n);
  // 표시한 이름에서 성을 뺀 말도 함께 가린다: 경수진을 가리면 "수진이는"도
  for (const [g, l] of calledIn(it, add)) if (!add.has(g) && !it.names.has(g) && !it.off.has(g) && !declined.has(g)) add.set(g, l);
  const f = C.makeNameMasker(add), now = P.relabel(t0 ? Object.fromEntries([...it.names].filter(([n, l]) => t0.n[n] && !C.isId(n)).map(([n, l]) => [l, t0.n[n]])) : {});
  const sw = it.swap?.size ? [...it.swap].sort((a, b) => b[0].length - a[0].length) : [];
  return t => { t = f(now(t)); for (const [a, b] of sw) t = t.replaceAll(a, b); for (const [n] of it.names) if (it.off.has(n)) t = C.isNo(n) ? C.showCite(t, it.names, n) : t.replace(new RegExp(labelOf(it, n) + '(?!-?\\d)', 'g'), n); return P.josa(t); };
}
const plain = it => !C.isBook(it.type) && it.opt.mask !== 'no' && !it.hits;
const known = it => { const t = it.res.files.map(f => f[1]).join('\n'); return items.some(i => i.done && i.names && [...i.names.keys()].some(n => n.length > 2 && t.includes(n))); };
const maskedItems = () => [...items.filter(i => i.done && (i.hits || (plain(i) && known(i)))), ...(own && mineText.length ? [own] : [])];
function idBoxes(it, box) {
  const ns = [...it.names], nos = ns.filter(x => C.isNo(x[0])), orgs = ns.filter(x => C.isOrg(x[0])), kept = it.kept || [];
  return [nos.length ? el('p', { className: 'lab', textContent: '가린 사건번호 (공개된 판례라면 표시를 푸세요)' }) : '',
    ...nos.map(([n, l]) => box(`${n} → ${l}`, !it.off.has(n), v => { v ? it.off.delete(n) : it.off.add(n); keepNo(n, !v); })),
    orgs.length ? el('p', { className: 'hint', textContent: `가린 기관: ${orgs.map(([n, l]) => `${n} → ${l}`).join(', ')}` }) : '',
    kept.length ? el('p', { className: 'lab', textContent: '판례로 보고 남긴 번호 (내 사건이면 표시하세요)' }) : '',
    ...kept.map(n => box(n, more.has(n), v => { v ? more.add(n) : more.delete(n); }, '', n))];
}
// 의심되는 말은 하나씩 "가림 / 그대로"로 답해야 저장할 수 있다. 답은 파일마다 기억해, 새 파일에 또 나오면 다시 묻는다
const ownSeen = new Set(), seenOf = it => it.own ? ownSeen : (it.seen ||= new Set()); let back = [];
const pending = () => {
  const m = new Map(), typed = $('extra2').value.split(/[,\n]/).map(x => x.trim());
  for (const it of maskedItems()) for (const x of it.sus || []) if (!x.auto && !seenOf(it).has(x.n) && !more.has(x.n) && !typed.includes(x.n) && !coveredBy(it, x.n)) { const o = m.get(x.n) || { n: x.n, k: x.k || 1, why: x.why, at: [] }; o.k = Math.min(o.k, x.k || 1); o.at.push([it, x]); m.set(x.n, o); }
  return [...m.values()].sort((a, b) => a.k - b.k);
};
const syncChk = (n, v) => document.querySelectorAll('.chk input').forEach(c => { if (c.dataset.n === n) c.checked = v; });
const mark = (n, v) => { v ? (more.add(n), declined.delete(n)) : (more.delete(n), declined.add(n)); };
const touched = () => { $('sure').checked = false; maskedItems().forEach(i => i.show?.()); gate(); };
function places(q) {
  const out = [];
  for (const [it, x] of q.at) {
    const t = (it.own ? mineText : it.res.files).map(f => f[1].replace(/^---[\s\S]*?\n---/, '')).join('\n'), name = it.own ? '직접 적은 글' : it.file.name; let i = -1, k = 0;
    while (out.length < 4 && k < 3 && (i = t.indexOf(q.n, i + 1)) >= 0) { out.push([t.slice(Math.max(0, i - 28), i), t.slice(i + q.n.length, i + q.n.length + 32), name]); k++; }
    if (!k && out.length < 4) { const [a, b = ''] = x.ctx.split(q.n); out.push([a, b, name]); }
  }
  return out;
}
const QK = ['', '사람 이름일 수 있는 말입니다.', '상호, 번호, 동네 이름일 수 있는 말입니다.', '사전에 없는 말입니다. 별명이나 상호가 아닌지 봐 주세요.'];
function drawQ() {
  const l = pending(), q = l[0], all = l.length + back.length; $('ask2').hidden = !all; $('q-b').hidden = !back.length; $('q-body').hidden = !q; $('q-ok').hidden = !!q;
  if (!q) return;
  $('q-n').textContent = `확인할 말 ${back.length + 1} / ${all}`; $('q-w').textContent = q.n; $('q-k').textContent = q.why ? `${q.why}입니다.` : QK[q.k];
  $('q-c').replaceChildren(...places(q).map(([a, b, f]) => el('li', {}, `…${a.replace(/\s+/g, ' ')}`, el('mark', { textContent: q.n }), `${b.replace(/\s+/g, ' ')}… `, el('span', { className: 'sub', textContent: f }))));
}
function answer(v) { const q = pending()[0]; if (!q) return; back.push([q.n, q.at.map(x => x[0]), declined.has(q.n)]); q.at.forEach(([it]) => seenOf(it).add(q.n)); mark(q.n, v); syncChk(q.n, v); touched(); }
$('q-y').onclick = () => answer(true); $('q-o').onclick = () => answer(false);
$('q-b').onclick = () => { const [n, its, no] = back.pop(); its.forEach(it => seenOf(it).delete(n)); more.delete(n); no ? declined.add(n) : declined.delete(n); syncChk(n, false); touched(); };
// 누구인지 짐작되는 내용: 막지는 않고 알려 준다. 두루뭉술한 말로 바꾸면 저장하는 문서에도 그렇게 적힌다
const cluesOf = it => { if (it.clueR !== (it.own ? mineText : it.res)) { it.clueR = it.own ? mineText : it.res; it.clue = C.clues((it.own ? mineText : it.res.files).map(f => f[1].replace(/^---[\s\S]*?\n---\s*/, '')).join('\n')); } return it.clue; };
let allClue = false;
function drawClues() {
  const m = new Map(); for (const it of $('maskbox').hidden ? [] : maskedItems()) for (const x of it.type === 'other' ? [] : cluesOf(it)) if (!it.clueOk?.has(x.n)) { const o = m.get(x.n) || { ...x, at: [], count: 0 }; o.at.push(it); o.count += x.count; m.set(x.n, o); }
  const l = [...m.values()], left = l.filter(x => !x.at.every(i => i.swap?.has(x.n))), ks = [...new Set(left.map(x => x.k))]; $('clue').hidden = !l.length; if (!l.length) return;
  $('clue-t').textContent = left.length ? `누구인지 짐작될 수 있는 내용 ${left.length}가지` : '누구인지 짐작될 수 있는 내용을 모두 살펴봤습니다';
  $('clue-s').textContent = ks.length > 2 ? `서로 다른 단서 ${ks.length}종류(${ks.join(', ')})가 함께 있습니다. 겹치면 이름이 없어도 누구인지 알 수 있으니 몇 개는 바꿔 주세요.` : '이름을 가려도 이런 내용으로 누구인지 알 수 있습니다. 두루뭉술한 말로 바꾸거나 그대로 두세요. 답하지 않아도 저장할 수 있습니다.';
  const li = x => {
    const done = x.at.every(i => i.swap?.has(x.n)), inp = el('input', { value: x.to, placeholder: '바꿀 말', ariaLabel: `"${x.n}" 대신 쓸 말`, autocomplete: 'off' }), put = () => { const v = inp.value.trim(); if (!v) return inp.focus(); x.at.forEach(i => (i.swap ||= new Map()).set(x.n, v)); touched(); };
    inp.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); put(); } };
    return el('li', {}, el('p', {}, el('span', { className: 'ck', textContent: x.k }), ` …${x.ctx[0]}`, el('mark', { textContent: x.n }), `${x.ctx[1]}…`, x.count > 1 ? el('span', { className: 'sub', textContent: ` ${x.count}곳` }) : ''),
      done ? el('p', { className: 'good' }, `"${x.at[0].swap.get(x.n)}"으로 바꿨습니다. `, el('button', { type: 'button', className: 'link', textContent: '되돌리기', onclick: () => { x.at.forEach(i => i.swap.delete(x.n)); touched(); } }))
        : el('div', { className: 'addkey' }, inp, el('button', { type: 'button', textContent: '바꾸기', onclick: put }), el('button', { type: 'button', className: 'x', textContent: '그대로', onclick: () => { x.at.forEach(i => (i.clueOk ||= new Set()).add(x.n)); drawClues(); } })));
  };
  $('clue-l').replaceChildren(...(allClue ? l : l.slice(0, 5)).map(li)); $('clue-m').hidden = allClue || l.length < 6; $('clue-m').textContent = `${l.length - 5}가지 더 보기`;
}
$('clue-m').onclick = () => { allClue = true; drawClues(); };
function drawMask() {
  const list = maskedItems(); $('maskbox').hidden = !list.length; back = [];
  $('names').replaceChildren(...list.map(it => {
    const pv = el('div', { className: 'preview', tabIndex: 0 });
    const show = () => {
      const t = touch(it)((it.own ? mineText : it.res.files).map(f => f[1].replace(/^---[\s\S]*?\n---\s*/, '')).join('\n\n'));
      pv.replaceChildren(...t.split(/(\[[^\]]* 가림\]|사건번호\d+|(?:지방법원|고등법원|가정법원|행정법원|회생법원|검찰청|경찰서|교육지원청|행정심판위원회)\d+|가림[A-Z]?[\d-]*|(?:원고|피고인|피고|채권자|채무자|신청인|피신청인|청구인|고소인|피고소인|피의자|항소인|피항소인|보조참가인|상대방|피상속인|사건본인|피해학생|가해학생|관련학생|목격학생|신고학생|학생|보호자|담임교사|담임|교사|대표자|관련인|의뢰인|가족|증인|회사|기관|번호|변호사|판사|검사|소송수행자|상호)(?:회사)?\d+(?:-\d+)?)/).map((x, i) => i % 2 ? el('mark', { textContent: x }) : x));
    };
    it.show = show; show();
    const tag = (n, p, q) => { const i = el('input', p); if (n) i.dataset.n = n; if (q) i.dataset.p = q; return i; };
    const box = (label, on, cb, ctx, n, q) => el('label', { className: 'chk' }, tag(n, {  type: 'checkbox', checked: on, onchange: e => { cb(e.target.checked); $('sure').checked = false; maskedItems().forEach(i => i.show?.()); gate(); } }, q), el('span', {}, el('b', { textContent: label }), ctx ? el('span', { className: 'sub', textContent: ' ' + ctx }) : ''));
    const susBox = x => box(x.n, more.has(x.n), v => { mark(x.n, v); syncChk(x.n, v); maskedItems().forEach(i => { if (i.sus?.some(y => y.n === x.n)) seenOf(i).add(x.n); }); }, `“…${x.ctx}…” ${x.count}곳${x.why ? ` · ${x.why}` : ''}`, x.n);
    const d = el('details', { className: 'mk two', open: list.length < 4 }, el('summary', { textContent: `${it.own ? '직접 적은 글' : it.file.name}${it.sus.length ? ` · 확인할 말 ${it.sus.length}개` : ''}` }),
      ...idBoxes(it, box),
      [...it.names.keys()].some(n => !C.isId(n)) ? el('p', { className: 'lab', textContent: '가린 이름 (이름이 아니면 표시를 푸세요)' }) : '', ...[...it.names].filter((x, i, a) => !C.isId(x[0]) && a.findIndex(y => y[1] === x[1]) === i).map(([n]) => box(`${n} → ${labelOf(it, n)}`, !it.off.has(n), v => { for (const i of it.tab ? items.filter(x => x.tab === it.tab && x.names?.has(n)) : [it]) v ? i.off.delete(n) : i.off.add(n); document.querySelectorAll('.chk input').forEach(c => { if (c.dataset.p === n + '|' + (it.tab?.keys[0] || '')) c.checked = v; }); }, '', '', n + '|' + (it.tab?.keys[0] || ''))),
      ...[['a', '알아서 더 가린 말 (가리지 않아도 되면 표시를 푸세요)'], [1, '이름일 수 있어 남겨 둔 말 (가려야 하면 표시하세요)'], [2, '상호·번호·동네 이름일 수 있는 말 (가려야 하면 표시하세요)'], [3, '사전에 없는 말 (대부분 보통 낱말입니다. 훑어보고 가릴 것만 표시하세요)']].flatMap(([k, t]) => { const xs = it.sus.filter(x => (x.auto ? 'a' : x.k || 1) === k); return xs.length ? [el('p', { className: 'lab', textContent: t }), ...xs.map(susBox)] : []; }),
      el('p', { className: 'lab', textContent: '가린 뒤의 글' }), pv);
    return d;
  }));
  gate();
}
const gate = () => { const left = !$('maskbox').hidden && pending().length; drawQ(); drawClues(); $('sure').disabled = !!left; if (left) $('sure').checked = false; $('suret').textContent = left ? `위의 확인할 말 ${left}개에 먼저 답해 주세요` : oneTap ? '가린 글을 읽어 보고 확인했습니다 (누르면 바로 저장합니다)' : '가린 글을 읽어 보고 확인했습니다'; $('save').disabled = $('zip').disabled = !$('maskbox').hidden && !$('sure').checked; };
$('sure').onchange = () => { gate(); if (oneTap && $('sure').checked && !$('save').disabled) saveAll(); };
$('extra2').oninput = () => { $('sure').checked = false; maskedItems().forEach(i => i.show?.()); gate(); };
function pack() {
  // 예전 버전으로 저장한 글에 남은 사건번호와 법원도 여기서 가린다
  const files = Object.fromEntries(Object.entries(base || {}).map(([p, t]) => A.HIDE.test(p) ? [hideIds(p), hideIds(t)] : [p, t])), reviews = [], used = new Set();
  for (const p of Object.keys(files)) if (/^[3678AC]_/.test(p)) { const t = tabOfMeta(C.parseMeta(files[p])); if (!t || !Object.keys(t.moved).length) continue; const g = P.relabel(t.moved), f = x => P.josa(g(x)), x = f(files[p]); delete files[p]; files[f(p)] = x; }
  // 사건 자료는 사건 폴더에 모은다. 예전 버전으로 저장한 자료도 여기서 옮긴다
  const cs = caseDirs(files), to = new Map(), taken = new Set();
  for (const p of Object.keys(files).filter(p => /^[378AC]_[^/]+\/.+\/[^/]+\.md$/.test(p)).sort()) {
    const from = p.slice(0, p.lastIndexOf('/')), s = from.split('/'); if (s.length < 2) continue;
    if (!to.has(from)) { const b = `${s[0]}/${cs.at(C.parseMeta(files[p]))}/${s.at(-1)}`; let d = b, k = 2; while (taken.has(d)) d = `${b} (${k++})`; taken.add(d); to.set(from, d); }
  }
  const all = Object.entries(files), dirOf = p => to.get(p.slice(0, p.lastIndexOf('/'))); all.forEach(([p]) => { if (dirOf(p)) delete files[p]; });
  for (const [p, t] of all) { const d = dirOf(p); if (d) files[d + p.slice(p.lastIndexOf('/'))] = t; }
  for (const it of items) {
    if (!it.done) continue;
    const f = it.hits || plain(it) ? touch(it) : t => t, r = it.res, want = SUB[it.type] ? `${C.TYPES[it.type].dir}/${cs.at(metaOf(it))}/${f(r.dir).split('/').pop()}` : f(r.dir), id = C.parseMeta(r.files[0][1])['자료번호'];
    const holder = d => { const p = Object.keys(files).find(x => x.startsWith(d + '/')); return p ? C.parseMeta(files[p])['자료번호'] ?? '' : null; };
    // 제목이 같아도 다른 파일이면 번호를 붙이고, 같은 파일이면 새것으로 바꾼다
    let dir = want, k = 2; while (used.has(dir) || (holder(dir) && holder(dir) !== id)) dir = `${want} (${k++})`; used.add(dir); it.dir = dir;
    const old = {}; // 분류나 제목이 바뀌어도 같은 자료면 옮기고, 채워 둔 요약은 이어 쓴다
    for (const p in files) { const h = C.parseMeta(files[p]); if (p.startsWith(dir + '/') || (id && h['자료번호'] === id && /^[1-9A-D]_/.test(p))) { old[dir + p.slice(p.lastIndexOf('/'))] = h['한 줄 요약']; delete files[p]; } }
    for (const [p, t] of KEYED.has(it.type) ? C.putUses(C.putKeys(r.files, keysOf(it), (it.keys || []).filter(k => !keysOf(it).includes(k))), it.opt.uses || []) : it.type === 'brief' && it.hits ? r.files.map(([p, t]) => [p, t.replace(/^(서면 종류:.*)$/m, m => `${m}\n유형: ${learnName(it).replace(/_/g, ' · ')}`)]) : r.files) { const q = dir + f(p.slice(r.dir.length)); files[q] = old[q] ? f(t).replace(/^한 줄 요약: *$/m, () => '한 줄 요약: ' + old[q]) : f(t); }
    reviews.push(`## ${C.diskPath(dir + '/001_').slice(0, -5)}\n\n${r.review.map(f).join('\n') || '- 특이사항 없음'}`);
  }
  if (own) { const f = touch(own); mineText.forEach(([p, t]) => { const id = t.match(IDLINE)?.[0]; files[f(p)] = id ? f(t).replace(IDLINE, () => id) : f(t); }); }
  const ix = C.buildIndex(files);
  files['00_목차.md'] = ix.toc; files['00_찾아보기.md'] = ix.find; files['CLAUDE.md'] = C.RULES; files['AI에게_먼저_시킬_일.md'] = C.FIRST;
  if (ix.pairs) files['00_사건별로_모아보기.md'] = ix.pairs;
  files['00_확인할_것.md'] = `# 확인할 것\n\n이번에 넣은 자료에서 사람이 봐야 할 부분입니다.\n\n${reviews.join('\n\n') || '(이번에 새로 넣은 자료 없음)'}\n`;
  return files;
}
/* ---------- 비식별 문서 만들기 ---------- */
// docx·hwpx는 모양을 유지하고, 나머지는 글만 담은 docx로 만든다
async function maskedDoc(it) {
  const ext = it.file.name.split('.').pop().toLowerCase(), g = touch(it), f = t => g(it.mask0(t));
  const names = [...new Set([...it.names.keys(), ...more, ...$('extra2').value.split(/[,\n]/).map(x => x.trim())])].filter(n => n.length > 2 && !it.off.has(n) && !(C.isOrg(n) && [...it.off].some(C.isNo)));
  let blob, warn = [], pics = 0, e = 'docx';
  if (ext === 'docx' || ext === 'hwpx') { ({ blob, warn, pics } = await O.maskOffice(it.file, ext, f)); e = ext; }
  else blob = await O.makeDocx(it.flat.map(p => ({ t: g(p.t), b: p.b })));
  const left = await O.leftovers(blob, names);
  if (left.length) warn.unshift(`남은 이름 ${left.join(', ')}`);
  return { blob, ext: e, warn, pics };
}
// 비식별 문서는 사건마다 한 폴더에 모은다: 민사/사건번호1 보증금반환/증거
const SUB = C.SUB;
const metaOf = it => C.parseMeta(touch(it)(it.res.files[0][1]));
function caseDirs(src) {
  const ms = [...items.filter(i => i.done && SUB[i.type]).map(metaOf), ...Object.keys(src).filter(p => /^[378AC]_/.test(p)).map(p => C.parseMeta(src[p]))], dirs = stored('casedir', {}), byNo = new Map();
  for (const m of ms) if (m['사건 묶음'] && m['사건번호'] && !byNo.has(m['사건번호'])) byNo.set(m['사건번호'], m['사건 묶음']);
  const keyOf = m => m['사건 묶음'] || byNo.get(m['사건번호']) || m['사건번호'] || '';
  for (const m of ms) {
    const k = keyOf(m); if (G.isTalk(k)) { dirs[k] = `${T.TALK}/${k}`; continue; } const kind = C.KINDS[m['분류']] && m['분류'] !== '그 밖' ? C.KINDS[m['분류']].dir : ''; if (!k) continue;
    const mates = () => ms.filter(x => keyOf(x) === k), name = mates().map(x => x['사건명']).find(Boolean) || '';
    // 한 번 정한 폴더는 그대로 쓴다. 분류를 몰랐던 사건만 알게 되면 옮긴다
    if (!dirs[k] || dirs[k].startsWith('그 밖/') && kind) dirs[k] = `${kind || mates().map(x => x['분류']).filter(x => x && x !== '그 밖').map(x => C.KINDS[x]?.dir).find(Boolean) || '그 밖'}/${C.safe(m['사건 묶음'] || byNo.get(m['사건번호']) ? k : `${k} ${name}`, 50)}`;
  }
  const at = m => dirs[keyOf(m)] || `${(C.KINDS[m['분류']] || C.KINDS['그 밖']).dir}/사건 미정`;
  return { dirs, at, byNo, of: it => it.opt.blog ? `참고 자료/${BLOG}` : !SUB[it.type] ? `참고 자료/${C.safe(C.TYPES[it.type].name)}` : `${at(metaOf(it))}/${SUB[it.type]}` };
}
// 달력에서 고른 날, 안 골랐으면 넣은 날. 서류에 적힌 날짜는 달력에서 한 번에 고를 수 있게 한다
const paperDay = it => { const d = it.done && it.res && N.ymd(metaOf(it)[it.type === 'mine' || it.type === 'other' ? '선고일' : '작성일']); return d ? K.full(d) : ''; };
const now6 = () => N.ymd(today()), dayOf = it => N.ymd(it.opt.date ||= dateOf.get(it.file) || '') || (it.day ||= now6());
const whoIn = it => N.parties(rowOf((it.opt.group || '').trim() || metaOf(it)['사건 묶음']), it.tab, it.type === 'opp' ? '' : it.opt.side);
// 상대방이 낸 서류인가: 상대방 서면, 상대방이 낸 증거, 우리 쪽과 다른 갑·을 번호
function theirs(it, p) {
  if (it.type !== 'evid') return it.type === 'opp'; if (it.opt.by) return it.opt.by === '상대방'; const m = `${it.opt.exhibit || ''} ${it.file.name.normalize('NFC')}`.match(/(?:^|[\s_(])(갑|을)\s?(?:제\s?)?\d/), s = p.us.side;
  return !!(m && p.sure && (s === '원고' || s === '피고') && (m[1] === '갑') !== (s === '원고'));
}
// 판결문은 읽어 낸 사건명을 이름에 넣는다: 판결문 손해배상(기). 수집한 판결문은 법원과 사건번호도 적는다
const titled = (it, masked) => { const s = N.shortCase(masked ? metaOf(it)['사건명'] : it.caseName); return s ? `판결문 ${s}` : '판결문'; };
const cited = it => { const m = metaOf(it); return !it.opt.title && m['사건번호'] ? `${N.shortCourt(m['법원'])} ${m['사건번호']}`.trim() : ''; };
const whatOf = (it, title, masked) => it.type === 'mine' ? titled(it, masked) : it.type === 'other' ? `${titled(it, masked)} ${cited(it) || title}` : C.isOurs(it.type) ? metaOf(it)['서면 종류'] || '서면' : N.core(title);
// 내 서면의 비식별 파일 이름: 날짜_형사_변호인의견서_무죄주장
const rawText = it => it.flat?.map(p => p.t).join('\n') || it.res?.files.map(f => f[1]).join('\n') || '';
const slotsOf = it => { const k = [it.opt.kind, it.opt.side, it.opt.group].join('|'); if (it.slotK !== k || it.slotR !== it.res) { it.slotK = k; it.slotR = it.res; const m = metaOf(it); it.slots = L.slots(rowOf(it.opt.group)?.kind || m['분류'], m['서면 종류'], it.opt.side || m['내 쪽'], rawText(it), N.core(stemOf(it.file))); } return it.slots; };
const learnName = it => L.nameOf(slotsOf(it), it.opt.pick, it.opt.fname);
function nameBox(it) {
  const l = slotsOf(it), pk = it.opt.pick || {}, redraw = () => { touched(); box.replaceWith(nameBox(it)); }, now = () => `${dayOf(it)}_${touch(it)(learnName(it))}`, see = el('b', { textContent: now() });
  const inp = el('input', { value: it.opt.fname || '', placeholder: '이름 직접 적기', ariaLabel: '파일 이름 직접 적기', autocomplete: 'off', oninput: () => { it.opt.fname = inp.value; see.textContent = now(); touched(); } });
  const box = el('fieldset', { className: 'fname' }, el('legend', { textContent: '저장될 이름' }), el('p', {}, see), L.missing(l, pk) && !it.opt.fname ? el('p', { className: 'hint need', textContent: '글만 보고는 알 수 없는 것이 있습니다. 아래에서 눌러 주세요.' }) : '',
    ...l.map(([v, c], i) => c ? el('div', { className: 'chips' }, ...c.map(x => el('button', { type: 'button', textContent: x, ariaPressed: String((pk[i] || v) === x), onclick: () => { it.opt.pick = { ...pk, [i]: x }; redraw(); } }))) : ''), inp);
  return box;
}
const stemOf = f => f.name.normalize('NFC').replace(/\.[^.]+$/, '');
// 가린 문서는 이름만 보고도 상대방 서면인지 증거인지 알 수 있게 앞에 밝힌다. 원본은 폴더가 이미 나뉘어 있다
const sayKind = (it, w) => { const k = { opp: '상대방', evid: '증거', boss: '대표님' }[it.type]; return k && !w.startsWith(k) ? `${k} ${w}` : w; };
// 안내에 쓰는 말: "상대방 준비서면 1개, 증거 2개"
const KINDOF = { 7: 'brief', 8: 'opp', C: 'evid', 3: 'mine', A: 'boss' };
const kindName = (type, m) => ({ brief: `내 ${m['서면 종류'] || '서면'}`, opp: `상대방 ${m['서면 종류'] || '서면'}`, evid: '증거', mine: '판결문', boss: `대표님 ${m['서면 종류'] || '서면'}` })[type] || C.TYPES[type]?.name || '그 밖의 문서';
const tally = l => { const c = new Map(); for (const k of l) c.set(k, (c.get(k) || 0) + 1); return [...c].map(([k, n]) => `${k} ${n}개`).join(', '); };
const kindsOf = its => tally(its.map(i => kindName(i.type, metaOf(i)))), kindsIn = ps => tally([...new Map(ps.map(p => [p.slice(0, p.lastIndexOf('/')), p])).values()].filter(p => KINDOF[p[0]]).map(p => kindName(KINDOF[p[0]], C.parseMeta(lib[p] || ''))));
function fileName(it, masked) { if (it.opt.blog) return `${dayOf(it)}_${N.safeName(learnName(it))}`; if (masked && it.type === 'brief') return `${dayOf(it)}_${N.safeName(learnName(it))}`; const p = SUB[it.type] ? whoIn(it) : null, say1 = w => masked ? sayKind(it, w) : w; return N.build(dayOf(it), say1(whatOf(it, masked ? touch(it)(it.res.dir).split('/').pop() : stemOf(it.file), masked)), p, { theirs: p && theirs(it, p), masked }); }
// 어느 이름이 어느 파일의 것인지 지문으로 기억한다 (이름표만 든 경로와 지문뿐이라 실명은 없다)
const hashOf = async f => [...new Uint8Array(await crypto.subtle.digest('SHA-256', await f.arrayBuffer()))].slice(0, 12).map(b => b.toString(16).padStart(2, '0')).join('');
const keepName = list => { const o = stored('named', {}); for (const [from, to, h] of list) { const v = h || o[from]; if (from) delete o[from]; if (v) o[to] = v; } try { localStorage.setItem('lawpack-named', JSON.stringify(o)); } catch {} };
async function maskedDocs(src = lib) {
  const owners = stored('named', {}), had = {}, there = async dir => had[dir] ||= folder ? (await D.list(folder, dir)).map(([p]) => p) : [];
  const cs = caseDirs(src); docDirs = cs.dirs; docNames = cs.byNo;
  const out = [], used = new Set(), warns = [];
  for (const it of items) {
    if (!it.done || !it.hits) continue;
    try {
      const d = await maskedDoc(it), at = cs.of(it), key = T.docPath(`${at}/x`).replace(/x$/, ''); let base = touch(it)(fileName(it, true));
      // 다시 넣은 같은 파일은 처음 이름을 그대로 쓰고, 이름만 같은 다른 파일은 덮어쓰지 않고 번호를 붙인다
      const tail = `_비식별.${d.ext}`, h = folder ? it.hash ||= await hashOf(it.file) : '', old = await there(key.slice(0, -1)), mineAt = f => owners[key + f] === h, like = f => f.endsWith(tail) && f.slice(6, -tail.length).replace(/ \d+$/, '') === base.slice(6);
      const again = old.find(f => mineAt(f) && like(f) && (!it.opt.date || f.startsWith(base.slice(0, 6))) && !used.has(key + f.slice(0, -tail.length))); if (again && !it.opt.date) { it.day = again.slice(0, 6); base = it.day + base.slice(6); }
      // 예전 방식의 이름으로 저장한 같은 파일은 새 이름으로 바꾼다
      if (!again) { const o = old.find(f => mineAt(f) && f.endsWith(tail) && !used.has(key + f.slice(0, -tail.length))); if (o) { it.docAt = [...(it.docAt || []), key + o, ...['이김', '짐', ''].flatMap(outcome => T.copies(`${at}/${o}`, it.opt.blog ? '' : it.type, { outcome, kind: metaOf(it)['서면 종류'] }))]; if (!it.opt.date) { it.day = o.slice(0, 6); base = it.day + base.slice(6); } } }
      let n = again ? again.slice(0, -tail.length) : base, k = 2; while (used.has(key + n) || old.includes(n + tail) && !mineAt(n + tail)) n = `${base} ${k++}`; used.add(key + n);
      it.docNew = `${at}/${n}_비식별.${d.ext}`;
      out.push([it.docNew, d.blob, it]);
      if (d.pics) warns.push(`${it.file.name}: 안에 든 그림 ${d.pics}개는 도장이나 얼굴이 보일 수 있어 비웠습니다. 원본은 그대로 있습니다.`);
      if (d.warn.length) warns.push(`${it.file.name}: ${d.warn.map(w => /^남은/.test(w) ? `가리지 못하고 ${w}. 직접 지워 주세요.` : `${w} 안의 글자는 가리지 못합니다. 확인해 주세요.`).join(' ')}`);
    } catch (e) { console.error(e); warns.push(`${it.file.name}: 비식별 문서를 만들지 못했습니다. ${/[가-힣]/.test(e.message) ? e.message : ''}`); }
  }
  $('warns').textContent = warns.join('\n'); $('warns').hidden = !warns.length;
  return out;
}

/* ---------- 저장 ---------- */
let docDirs = {}, docNames = new Map(), lib = {}, folder = null, waiting = null, drafts = [], disk = {};
const LIB = `${T.SYS}/법률자료`, SEND = `${T.SYS}/AI에게_보낼_파일`, KEEP = `${T.SYS}/초안보관`, BACK = `${T.SYS}/이름대조표_백업`, ROOT = '또 하나의 나';
const show = p => p.replaceAll('/', ' > '), put1 = (p, b) => D.write(folder, p, b);
// 폴더가 정해져 있으면 그 안에, 아니면 다운로드로. 어디에 두었는지 돌려준다
async function deliver(path, blob) {
  path = path.split('/').map(p => p.replace(/[\\:*?"<>|]/g, ' ').trim()).filter(Boolean).join('/');
  if (folder) try { return `${folder.name} > ${(await D.writeNew(folder, path, blob)).replaceAll('/', ' > ')}`; } catch (e) { console.error(e); }
  const n = path.split('/').pop(), a = el('a', { href: URL.createObjectURL(blob), download: n }); document.body.append(a); a.click(); a.remove(); return `다운로드 > ${n}`;
}
const isOwn = p => p.startsWith(C.KNOW + '/') || p.startsWith(C.CASES + '/') || p === C.STYLE_FILE;
const ownKey = f => JSON.stringify(Object.keys(f).filter(isOwn).sort().map(p => [p, f[p]]));
const say = (t, bad) => { $('saved').textContent = t; $('saved').className = bad ? 'need' : 'good'; $('saved').hidden = false; };
function drawFolder() {
  const can = D.canFolder(); $('fbox').hidden = !can; $('first').hidden = (folder || !can) && !!$('me').value.trim(); document.documentElement.classList.toggle('haves', !!folder); if (folder) $('firstt').textContent = '내 이름을 적어 두면 서면 끝의 대리인 이름을 보고, 내가 쓴 서면과 상대방 서면을 알아서 구분합니다.'; if (!$('v-me').hidden) drawMe();
  $('fname').textContent = folder ? `저장 폴더: ${folder.name}` : waiting ? `저장 폴더 "${waiting.name}"을 다시 연결해 주세요.` : '저장 폴더를 정하면 넣는 대로 그 폴더에 저장되고, 다음에 켤 때 이어집니다.';
  $('fopen2').hidden = !!folder || !can; $('fopen2').textContent = waiting ? '저장 폴더 다시 연결' : '저장 폴더 정하기'; $('fopen').textContent = folder ? '폴더 바꾸기' : waiting ? '다시 연결' : '저장 폴더 정하기'; $('fother').hidden = !(waiting && !folder);
  $('save').textContent = folder ? '확인한 것으로 저장' : can ? '저장 폴더를 정하고 저장' : '묶음 내려받기 (zip)'; $('zip').hidden = !can;
}
async function connect(h) {
  if (T.INSIDE.includes(h.name)) { note(`"${h.name}" 안이 아니라 그 바깥 폴더를 골라 주세요.`); return false; }
  if (await D.allow(h) !== 'granted') { note('폴더에 저장하도록 허용해야 쓸 수 있습니다.'); return false; }
  folder = h; waiting = null; await D.remember(h); await loadFolder(); drawFolder(); if (!MINI) await drawBack(); return true;
}
// 저절로 쌓이는 진행 기록은 빼고, 내가 적은 말이 저장한 것과 같은지 본다
const wordKey = l => ownKey(Object.fromEntries(l.map(([p, t]) => [p, t.replace(/\n## 진행 기록[\s\S]*/, '').replace(/^관련 (?:조문|판례):.*$/gm, '').trim()])));
const wordsSaved = () => { try { return !hasMine() || localStorage.getItem('lawpack-words') === wordKey(ownFiles()); } catch { return false; } };
async function loadFolder() {
  if (MINI) return;
  const moved = await fromOld().catch(e => { console.error(e); return '예전 폴더를 새 자리로 옮기다 멈췄습니다. 옛 폴더는 그대로 있습니다. 열어 둔 파일을 닫고 프로그램을 다시 열어 주세요.'; });
  await shortNames().catch(e => { console.error(e); note('사건 폴더 이름을 바꾸다 멈췄습니다. 파일은 그대로 있습니다. 열어 둔 파일을 닫고 프로그램을 다시 열어 주세요.'); });
  await D.mkdirs(folder, T.TOP); await caseBoxes(ledger.map(r => caseDir(r.id)));
  disk = await D.readMd(folder, LIB); const files = C.fillKeys(C.toMem(disk)); lib = { ...files }; drawAsk();
  await syncDrafts(); if (!Object.keys(files).length) return moved && note(moved);
  // 지난번 저장한 뒤 폴더의 내 글이 바뀌지 않았으면 화면의 글이 최신이다
  let same = false; try { same = localStorage.getItem('lawpack-synced') === ownKey(files) && hasMine(); } catch {}
  if (same) Object.keys(files).filter(isOwn).forEach(p => delete files[p]); else takeMine(files);
  base = files; note(`폴더에서 자료 파일 ${C.buildIndex(files).count}개, 노하우 ${myself().know}개, 진행 사건 ${cases.length}건을 불러왔습니다.${moved ? '\n' + moved : ''}`); draw();
}
// 비어 있거나 전에 쓰던 폴더면 그대로 쓰고, 다른 파일이 있는 폴더면 그 안에 새 폴더를 하나 만든다
async function rootIn(h) {
  if (T.INSIDE.includes(h.name) || await D.allow(h) !== 'granted') return h; const l = (await D.names(h)).filter(n => !/^(?:desktop\.ini|\.DS_Store|Thumbs\.db)$/i.test(n)), n = C.safe($('rootname').value || ROOT, 40);
  return !l.length || l.some(T.isOurs) || h.name === n ? h : h.getDirectoryHandle(n, { create: true });
}
// 예전 짜임으로 저장한 것이 있으면 새 자리에 한 벌 복사한다. 옛 폴더는 손대지 않는다
async function fromOld() {
  const mark = `${T.SYS}/옛 폴더에서 옮겨 온 날.txt`, top = await D.names(folder); if (!top.includes('법률자료') || await D.has(folder, mark)) return '';
  const kinds = Object.values(C.KINDS).map(k => k.dir); let n = 0; for (const t of ['법률자료', '초안보관', '이름대조표_백업', '비식별문서', '서면초안_실명포함', '원본_실명포함']) for (const [p, f] of await D.list(folder, t)) { const to = T.fromOld(t, p, kinds); if (to && to !== `${t}/${p}` && !await D.has(folder, to)) { await D.write(folder, to, f); n++; } }
  await D.write(folder, mark, today()); return `폴더 짜임이 바뀌어, 예전에 저장한 파일 ${n}개를 새 자리에 복사했습니다. 옛 폴더(법률자료, 비식별문서 등)는 그대로 두었으니 새 폴더를 확인한 뒤 지우셔도 됩니다. 실명이 든 파일도 있으니 AI에는 올리지 마세요.`;
}
// 번호 없는 분류 폴더(1_사건/민사)는 번호를 붙인 새 자리(1_사건/2_민사)로 옮긴다. 중간에 멈춰도 다음에 켤 때 이어서 옮긴다
async function numberKinds() {
  const have = await D.dirs(folder, T.CASE), at = {}; let n = 0;
  for (const k of T.KINDS) { if (!have.includes(k)) continue; const from = `${T.CASE}/${k}`, to = T.renum(from); for (const [p, f] of await D.list(folder, from)) { const [q] = await D.writeOnce(folder, `${to}/${p}`, new Blob([await f.arrayBuffer()])); at[`${from}/${p}`] = q; await D.remove(folder, `${from}/${p}`); n++; } await D.prune(folder, from); }
  const set = (k, x) => { try { localStorage.setItem('lawpack-' + k, JSON.stringify(x)); } catch {} }, old = stored('named', {}), dirs = recent();
  if (Object.keys(old).some(k => T.renum(k) !== k)) set('named', Object.fromEntries(Object.entries(old).map(([k, v]) => [at[k] || T.renum(k), v]))); if (dirs.some(d => T.renum(d) !== d)) { set('putdirs', [...new Set(dirs.map(T.renum))]); drawRecent(); }
  return n;
}
// "민사/민사 2027-01"로 만든 폴더는 "민사/2027-01"로 이름을 바꾼다. 새 자리에 쓴 뒤에만 옛 자리를 치운다
async function shortNames() {
  await numberKinds();
  const old = []; for (const { dir } of Object.values(C.KINDS)) for (const n of await D.dirs(folder, T.home(dir))) { const from = `${T.home(dir)}/${n}`, to = T.renamed(dir, n); if (from !== to) old.push([from, to]); }
  for (const [from, to] of old) { for (const [p, file] of await D.list(folder, from)) { await D.writeOnce(folder, `${to}/${p}`, new Blob([await file.arrayBuffer()])); await D.remove(folder, `${from}/${p}`); } await D.prune(folder, from); }
  if (old.length) { const l = recent().map(p => { const o = old.find(([a]) => p.startsWith(a + '/')); return o ? o[1] + p.slice(o[0].length) : p; }); try { localStorage.setItem('lawpack-putdirs', JSON.stringify([...new Set(l)])); } catch {} drawRecent(); }
}
const caseBoxes = dirs => D.mkdirs(folder, [...dirs].flatMap(T.caseFolders)).catch(e => console.error(e));
const choose2 = async () => { try { return await connect(await rootIn(await D.pick())); } catch (e) { if (e.name !== 'AbortError') { console.error(e); note('이 폴더는 쓸 수 없습니다. 바탕화면이나 문서 안에 새 폴더를 만들어 골라 주세요.'); } return false; } };
// 확인하기 전 사본: 넣자마자 저장되지만 "확인전" 폴더에 따로 둔다
const dirsOf = docs => new Set(docs.filter(d => !d[0].startsWith('참고 자료/')).map(d => d[0].split('/').slice(0, -2).join('/')));
async function saveDraft() {
  if (!folder || !items.some(i => i.done && i.hits)) return;
  try {
    const docs = (await maskedDocs()).filter(([, , it]) => it.okRes !== it.res); for (const p of drafts) await D.remove(folder, p); drafts = [];
    for (const [n, b] of docs) { const p = T.docPath(n, T.WAIT); if (!p.includes(T.WAIT)) continue; await put1(p, b); drafts.push(p); } await caseBoxes(dirsOf(docs)); if (!docs.length) return;
    say(`비식별한 문서 ${docs.length}개를 ${folder.name} > ${[...dirsOf(docs)].map(d => show(T.home(d))).slice(0, 3).join(', ') || show(T.GOT)} > 비식별문서 > 확인전에 저장했습니다. 아래를 확인하고 저장하면 "확인후"로 옮깁니다.`);
  } catch (e) { console.error(e); say('확인 전 사본을 저장하지 못했습니다. 폴더를 다시 연결하거나, 열려 있는 파일을 닫아 주세요.', true); }
}
// 이름표가 바뀐 사건은 앞서 저장한 비식별 문서의 이름표도 함께 바꾼다
const COPY = [T.MINE, T.STYLE];
async function moveDocs(now) {
  const was = stored('casedir', {}), todo = Object.keys(was).map(k => [k, was[k], docDirs[docNames.get(k) || k]]).filter(([, a, b]) => a && b && a !== b);
  for (const [k, a, b] of todo) {
    for (const [p, file] of await D.list(folder, T.home(a))) { const to = `${T.home(b)}/${p}`; if (p.startsWith(T.RAW)) await D.writeOnce(folder, to, file); else if (!now.has(to)) { await D.write(folder, to, new Blob([await file.arrayBuffer()])); keepName([[`${T.home(a)}/${p}`, to]]); } await D.remove(folder, `${T.home(a)}/${p}`); }
    const x = T.tag(a), y = T.tag(b); if (x !== y) for (const top of COPY) for (const [p, file] of await D.list(folder, top)) { const q = p.split('/'), f = q.pop(); if (!T.belongs(f, x)) continue; const to = [top, ...q, T.recase(f, x, y)].join('/'); if (!now.has(to)) await D.write(folder, to, new Blob([await file.arrayBuffer()])); await D.remove(folder, `${top}/${p}`); }
    if (docNames.get(k)) delete docDirs[k];
  }
}
async function redoDocs(now) {
  for (const t of people.filter(t => t.keys.length)) {
    const todo = Object.keys(t.moved).filter(k => !(t.redone || []).includes(k)); if (!todo.length) continue;
    const g = P.relabel(Object.fromEntries(todo.map(k => [k, t.moved[k]]))), f = x => P.josa(g(x));
    for (const d of new Set(t.keys.map(k => docDirs[k.replace(/^g:/, '')]).filter(Boolean))) {
      const mine = T.tag(d), all = [[`${T.home(d)}/${T.DONE}`, () => true], ...COPY.map(c => [c, p => T.belongs(p.split('/').pop(), mine)])];
      for (const [top, ok] of all) for (const [p, file] of await D.list(folder, top)) {
        const q = `${top}/${p}`, ext = p.split('.').pop().toLowerCase(); if (!ok(p) || now.has(q) || !/^(docx|hwpx)$/.test(ext)) continue;
        const { blob } = await O.maskOffice(file, ext, f), to = `${top}/${f(p)}`; await D.write(folder, to, blob); if (to !== q) { await D.remove(folder, q); keepName([[q, to]]); }
      }
    }
    t.redone = [...(t.redone || []), ...todo];
  }
}
// 원본도 사건 폴더의 제자리에 한 벌 둔다. 책과 자료집은 법률자료집에 둔다
const srcOf = it => it.opt.src || (T.fromCourt(`${it.file.name.normalize('NFC')}\n${(it.flat || []).slice(0, 12).map(x => x.t).join('\n')}`) ? '소송절차' : '당사자 제출');
async function saveOriginals(docs) {
  const at = new Map(items.filter(i => i.docNew).map(i => [i, i.docNew])); let n = 0;
  for (const it of items) {
    if (!it.done || it.pre || ['digest', 'fix'].includes(it.type)) continue;
    const box = T.rawBox(it.type, srcOf(it)), name = fileName(it, false) + (it.file.name.match(/\.[^.]+$/)?.[0] || ''), to = it.opt.blog ? `${T.STYLE}/${BLOG}/${T.RAW}` : box ? at.get(it) && `${T.home(at.get(it).split('/').slice(0, -2).join('/'))}/${T.RAW}/${box}` : it.type === 'coll' ? T.LAW : it.type === 'book' ? `${T.LAW}/책` : ['note', 'exam'].includes(it.type) ? T.MY.learn : '';
    if (to && box) n++; if (!to || it.rawTo === `${to}/${name}`) continue; const old = it.rawAt, twin = await D.twin(folder, to, it.file); let p = twin, fresh = false; if (!twin || twin === old) [p, fresh] = await D.writeOnce(folder, `${to}/${name}`, it.file); it.rawAt = fresh || p === old ? p : ''; it.rawTo = `${to}/${name}`; if (old && old !== p) await D.remove(folder, old); // 내가 넣은 것만 치운다
    
  }
  return n;
}
// 결과를 나중에 적은 사건의 판결문은 승소·패소로 옮긴다
async function sortWins(now) {
  const l = await D.list(folder, T.MINE); for (const c of cases.filter(c => C.OUTCOMES.includes(c.outcome))) { const pre = T.tag(caseDir(c.name)), to = T.winBox(c.outcome); for (const [p, file] of l) { const q = p.split('/'), f = q.pop(), at = `${T.MINE}/${p}`; if (q[0] === '홍보' || !T.belongs(f, pre) || now.has(at) || `${to}/${f}` === at) continue; await D.write(folder, `${to}/${f}`, new Blob([await file.arrayBuffer()])); await D.remove(folder, at); } }
}
const wordOf = t => O.makeDocx(t.replace(/^---[\s\S]*?\n---\s*/, '').split('\n').map(l => ({ b: /^\s*#{1,6}\s/.test(l), t: l.replace(/^\s*#{1,6}\s+/, '').replace(/\*\*([^*]+)\*\*/g, '$1').trimEnd() })));
// 새 비식별 문서를 저장하고 나면, 놓칠 수 있음을 알리고 재비식별화를 할지 묻는다
let ask3 = [];
function askAgain(l) {
  const gs = [...new Set(l.filter(i => SUB[i.type] && !i.opt.blog).map(i => metaOf(i)['사건 묶음'] || metaOf(i)['사건번호']).filter(Boolean))], d = $('rd'); if (!gs.length || d.open) return;
  $('rd-t').textContent = `${gs.length === 1 ? gs[0] : `사건 ${gs.length}건`}에서 ${kindsOf(l)}를 비식별화해 저장했습니다.`;
  $('rd-yes').onclick = () => { d.close(); goAgain(gs.length === 1 ? gs[0] : '*'); }; $('rd-no').onclick = () => d.close(); d.showModal(); $('rd-yes').focus();
}
async function saveAll() {
  { const a = await sortOut(items.filter(i => i.done)); if (a === 'closed') return say('분류를 확인하지 않아 저장하지 않았습니다. 다시 눌러 분류를 정해 주세요.', true); if (a === 'changed') { await run(items.filter(i => i.done)); return say('바꾼 분류로 다시 정리했습니다. 가린 글을 확인하고 저장해 주세요.'); } }
  if (!lastLook()) return;
  if (!folder && !await (waiting ? connect(waiting) : choose2())) return;
  $('save').disabled = true; say('저장하는 중…');
  try {
    mineText = ownFiles(); const files = pack(), docs = await maskedDocs(files), newly = docs.filter(([, , it]) => it.okRes !== it.res).map(x => x[2]);
    const out = C.toDisk(files); const mem = p => C.memPath(p), glass = (o, p) => o[p] ? T.mirror(mem(p), C.parseMeta(o[p]), C.STR_AREA) : '';
    for (const p in out) if (disk[p] !== out[p]) { await D.write(folder, `${LIB}/${p}`, out[p]); const g0 = glass(disk, p), g = glass(out, p); if (g0 && g0 !== g) await D.remove(folder, g0); if (g) await put1(g, await wordOf(out[p])); }
    for (const p in disk) if (!(p in out)) { await D.remove(folder, `${LIB}/${p}`); if (glass(disk, p)) await D.remove(folder, glass(disk, p)); }
    const spots = new Map(docs.map(([n, , it]) => [n, [T.docPath(n), ...T.copies(n, it.opt.blog ? '' : it.type, { outcome: it.opt.outcome || cases.find(c => c.name === it.opt.group)?.outcome, kind: metaOf(it)['서면 종류'] })]])); for (const [n, b] of docs) for (const p of spots.get(n)) await put1(p, b);
    // 분류나 사건을 고쳐 다시 저장하면 방금 만든 예전 자리의 사본은 치운다
    const now = new Set([...spots.values()].flat()); for (const it of items) if (spots.has(it.docNew)) { const l = spots.get(it.docNew); for (const p of it.docAt || []) if (!l.includes(p) && !now.has(p)) await D.remove(folder, p); it.docAt = l; keepName([['', l[0], it.hash]]); it.okRes = it.res; }
    await moveDocs(now); try { localStorage.setItem('lawpack-casedir', JSON.stringify(docDirs)); } catch {}
    for (const p of drafts) await D.remove(folder, p); drafts = [];
    await redoDocs(now); const raws = await saveOriginals(docs); await sortWins(now); await caseBoxes(dirsOf(docs)); await D.mkdirs(folder, T.TOP); savePeople(); const bk = await backup();
    disk = out; lib = { ...files }; drawAsk(); base = Object.fromEntries(Object.entries(files).filter(([p]) => !isOwn(p)));
    try { localStorage.setItem('lawpack-synced', ownKey(files)); localStorage.setItem('lawpack-own', ownKey(Object.fromEntries(mineText))); localStorage.setItem('lawpack-words', wordKey(mineText)); localStorage.removeItem('lawpack-gone'); } catch {}
    oneTap = false; ask3 = newly; $('r-after').hidden = !docs.length; chime(true); say(`저장했습니다. ${folder.name}${docs.length ? ` > ${[...new Set([...dirsOf(docs)].map(d => show(T.home(d))))].slice(0, 4).join(', ') || show(docs.some(x => x[2].opt.blog) ? `${T.STYLE}/${BLOG}` : T.GOT)} (비식별화: ${kindsOf(docs.map(x => x[2]))}${raws ? `, 원본 ${raws}개` : ''})` : ''}${bk ? ' ' + bk : ''}`);
  } catch (e) { console.error(e); say('저장하지 못했습니다. 워드나 한글에서 열어 둔 파일을 닫고 다시 눌러 주세요.', true); }
  gate(); drawDirty(); if (after && $('dirty').hidden) { const f = after; after = null; f(); }
  if (ask3.length) { const l = ask3; ask3 = []; askAgain(l); }
}
async function saveZip() {
  if (!lastLook()) return;
  mineText = ownFiles(); const files = pack(), docs = await maskedDocs(files), z = new JSZip();
  const out = C.toDisk(files); for (const p of Object.keys(out).sort()) z.file(`법률자료/${p}`, out[p]);
  for (const [n, b] of docs) z.file(`비식별문서/${n}`, b);
  const a = el('a', { href: URL.createObjectURL(await z.generateAsync({ type: 'blob', compression: 'DEFLATE' })), download: '법률자료.zip' }); document.body.append(a); a.click(); a.remove(); lib = { ...files }; drawAsk();
  savePeople(); try { localStorage.setItem('lawpack-own', ownKey(Object.fromEntries(mineText))); localStorage.setItem('lawpack-words', wordKey(mineText)); } catch {} drawDirty(); if (after) { const f = after; after = null; f(); }
}

/* ---------- 재비식별화 ---------- */
// 저장한 비식별 문서를 사건째로 다시 훑어, 놓친 말을 골라 가리고 그 자리에 다시 저장한다. 원본은 건드리지 않는다
const METAKEEP = /^(?:자료번호|번호|작성일|선고일|분류|종류|쪽|내 쪽|결과|쓰는 때|학습 방향): /;
let found2 = [], looked = null;
const againPaths = g => Object.keys(lib).filter(p => A.HIDE.test(p) && (g === '*' || (A.groups(lib).get(g)?.paths || []).includes(p)));
const tabOfGroup = g => tabBy(groupKey(g), g) || (A.groups(lib).get(g)?.paths || []).map(p => tabOfMeta(C.parseMeta(lib[p]))).find(Boolean);
const noHead = t => t.replace(/^---[\s\S]*?\n---\s*/, '');
function drawAgain(pick0) {
  const gs = [...A.groups(lib)].filter(([, g]) => g.paths.some(p => /^[378AC]_/.test(p))), s = $('r-case'), was = pick0 || s.value || caseName();
  s.replaceChildren(...gs.map(([k]) => el('option', { value: k, textContent: k })), ...(gs.length ? [el('option', { value: '*', textContent: '모든 사건과 메모' })] : [])); if ([...s.options].some(o => o.value === was)) s.value = was;
  $('r-none').hidden = !!gs.length; $('r-body').hidden = !gs.length; $('r-res').hidden = true; $('r-say').hidden = true; looked = null;
}
const sayR = (t, bad) => { $('r-say').textContent = t; $('r-say').className = bad ? 'need' : 'good'; $('r-say').hidden = !t; };
function lookAll() {
  const g = $('r-case').value, ps = againPaths(g), got = new Map(), known = new Set([...ledger.flatMap(G.people), ...people.flatMap(t => Object.keys(t.n))].filter(n => n.length > 1 && !C.isId(n)));
  let codes = 0; const blank = C.makeMasker(new Map());
  for (const p of ps) {
    const t = noHead(lib[p]), at = `${KINDOF[p[0]] ? kindName(KINDOF[p[0]], C.parseMeta(lib[p])) + ' · ' : ''}${p.split('/').pop().replace(/^\d+_|\.md$/g, '')}`, put = (n, on, why) => { const i = t.indexOf(n); if (i < 0 || n.length < 2) return; const o = got.get(n) || { n, on: false, why, n0: 0, ctx: [] }; o.on ||= on; o.n0 += t.split(n).length - 1; if (o.ctx.length < 2) o.ctx.push([t.slice(Math.max(0, i - 24), i).replace(/\s+/g, ' '), t.slice(i + n.length, i + n.length + 24).replace(/\s+/g, ' '), at]); got.set(n, o); };
    const one = new Map(), add1 = (n, on, why) => { if (!one.has(n)) one.set(n, [on, why]); else if (on) one.get(n)[0] = true; };
    for (const n of known) if (t.includes(n) && C.makeNameMasker(new Map([[n, '\u0001']]))(t).includes('\u0001')) add1(n, !(n.length === 2 && nounOrWord(n)), '이름 대조표에 있는 말');
    const names = new Map([...C.findNames(C.plainParagraphs(t.split('\n')), '', new Map(), /^C_/.test(p))].filter(([n]) => !C.isMark(n) && t.includes(n))); for (const n of names.keys()) add1(n, true, '이름이나 상호로 보이는 말');
    const s1 = C.suspects(t, names), s2 = C.secondLook(t, names, new Set(s1.map(x => x.n))); for (const x of [...s2, ...s1]) if (!C.isMark(x.n)) add1(x.n, C.preMask(x), QK[x.k || 1].replace(/\.$/, '')); for (const x of C.wideLook(t)) if (![...one.keys()].some(k => k.includes(x.n) || x.n.includes(k))) add1(x.n, false, '넓게 훑어 의심되는 말');
    for (const [n, [on, why]] of one) put(n, on, why);
    if (blank(t) !== t) codes++;
  }
  looked = { g, ps, codes }; found2 = [...got.values()].sort((a, b) => b.on - a.on || b.n0 - a.n0); drawFound();
}
function drawFound() {
  const { ps, codes } = looked, on = found2.filter(x => x.on).length;
  $('r-sum').textContent = found2.length || codes ? `${kindsIn(ps) || `문서 ${ps.length}개`}를 다시 훑어 확인할 말 ${found2.length}개를 찾았습니다. 이름이면 표시하세요. 보통 말도 섞여 나옵니다.${codes ? ` 전화·계좌·주소처럼 보이는 글자가 남은 문서 ${codes}개는 함께 가립니다.` : ''}` : `${kindsIn(ps) || `문서 ${ps.length}개`}를 다시 훑었습니다. 새로 찾은 말이 없습니다. 눈으로 읽다가 본 말이 있으면 아래에 적어 주세요.`;
  $('r-list').replaceChildren(...found2.map(x => el('label', { className: 'chk' }, el('input', { type: 'checkbox', checked: x.on, onchange: e => { x.on = e.target.checked; btn(); } }), el('span', {}, el('b', { textContent: x.n }), el('span', { className: 'sub', textContent: ` ${x.why} · ${x.n0}곳` }), ...x.ctx.map(([a, b, f]) => el('span', { className: 'ctx' }, `…${a}`, el('mark', { textContent: x.n }), `${b}… `, el('i', { textContent: f })))))));
  $('r-res').hidden = false; btn();
}
const typed2 = () => $('r-more').value.split(/[,\n]/).map(x => x.trim()).filter(x => x.length > 1);
const btn = () => { const n = new Set([...found2.filter(x => x.on).map(x => x.n), ...typed2()]).size; $('r-go').textContent = n ? `${n}개 말을 가리고 다시 저장` : '다시 저장'; $('r-go').disabled = !n && !looked?.codes; };
$('r-look').onclick = () => { sayR(''); $('r-look').disabled = true; $('r-look').textContent = '훑는 중…'; setTimeout(() => { try { lookAll(); } catch (e) { console.error(e); sayR('다시 훑지 못했습니다. 프로그램을 다시 열고 해 주세요.', true); } $('r-look').disabled = false; $('r-look').textContent = '다시 훑기'; }, 30); };
$('r-case').onchange = () => { $('r-res').hidden = true; looked = null; sayR(''); }; $('r-more').oninput = btn;
$('r-go').onclick = async () => {
  if (!folder) return sayR('저장 폴더를 먼저 연결해 주세요.', true);
  if (running || items.some(i => i.done && i.okRes !== i.res && SUB[i.type])) return sayR('앞에서 넣은 파일을 먼저 확인하고 저장해 주세요. 그다음에 다시 눌러 주세요.', true);
  const ns = [...new Set([...found2.filter(x => x.on).map(x => x.n), ...typed2()])], { g, ps } = looked, tabs2 = new Map(); $('r-go').disabled = true; sayR('가리는 중…');
  try {
    // 같은 말은 그 사건 이름표의 번호로 가려, 초안을 실명으로 되돌릴 때도 맞게 한다
    const maskFor = t => { if (tabs2.has(t)) return tabs2.get(t); const m = new Map(); for (const n of ns) { if (C.isNo(n)) { m.set(n, aliasOf(n, '사건번호')); continue; } if (t && !(n in t.n)) { const used = ps.some(p => tabOfMeta(C.parseMeta(lib[p])) === t && lib[p].includes(n)) || g !== '*'; if (used) P.learn(t, [[n, '가림1']]); } m.set(n, t?.n[n] || '[이름 가림]'); } const nm = C.makeNameMasker(m), full = C.makeMasker(m), o = { name: x => P.josa(nm(x)), full: x => P.josa(full(x)) }; tabs2.set(t, o); return o; };
    const t0 = g === '*' ? null : tabOfGroup(g), next = { ...lib }; let docs = 0, files = 0; const changed = [];
    for (const p of ps) {
      const m = maskFor(t0 || tabOfMeta(C.parseMeta(lib[p]))), hd = lib[p].match(/^---[\s\S]*?\n---\s*/)?.[0] || '', t = hd.split('\n').map(l => METAKEEP.test(l) ? l : m.name(l)).join('\n') + m.full(lib[p].slice(hd.length)), q = m.name(p);
      if (t !== lib[p] || q !== p) { delete next[p]; next[q] = t; files++; changed.push(p); }
    }
    // 워드·한글 비식별 문서와, 이미 만들어 둔 AI에게 보낼 파일
    const cd = caseDirs(lib), ds = new Map(ps.filter(p => /^[378AC]_/.test(p)).map(p => [cd.at(C.parseMeta(lib[p])), maskFor(t0 || tabOfMeta(C.parseMeta(lib[p])))]));
    for (const [d, m] of ds) for (const [top, ok] of [[`${T.home(d)}/${T.DONE}`, () => true], ...[...COPY, T.WIN, T.LOSE].map(c => [c, p => T.belongs(p.split('/').pop(), T.tag(d))])]) for (const [p, file] of await D.list(folder, top)) {
      const ext = p.split('.').pop().toLowerCase(), q = `${top}/${p}`; if (!ok(p) || !/^(docx|hwpx)$/.test(ext) || !/_비식별\.[a-z]+$/.test(p)) continue;
      let hit = false; const r = await O.maskOffice(file, ext, x => { const y = m.full(x); if (y !== x) hit = true; return y; }), to = `${top}/${p.split('/').map(x => m.name(x)).join('/')}`; if (!hit && to === q) continue;
      await D.write(folder, to, r.blob); docs++; if (to !== q) { await D.remove(folder, q); keepName([[q, to]]); }
    }
    const fixed = kindsIn(changed); let sent = 0; { const m = maskFor(t0); for (const [p, file] of await D.list(folder, SEND)) if (/\.md$/.test(p)) { const x = await file.text(), y = m.name(x); if (x !== y) { await D.write(folder, `${SEND}/${p}`, y); sent++; } } }
    ns.forEach(n => mark(n, true)); try { const live = new Set(tabs2.keys()); const old = stored('people', []).filter(o => ![...live].some(t => t?.keys.some(k => o.keys.includes(k)))); localStorage.setItem('lawpack-people', JSON.stringify([...old, ...[...live].filter(t => t?.keys.length)])); } catch {}
    base = Object.fromEntries(Object.entries(next).filter(([p]) => !isOwn(p))); await saveAll(); const ok = /^저장했/.test($('saved').textContent);
    $('r-more').value = ''; lookAll(); $('r-res').hidden = !found2.length;
    sayR(ok ? `다시 가려 저장했습니다. 고친 것: ${fixed || 'AI가 읽는 자료 ' + files + '개'} (파일 ${docs}개${sent ? `, AI에 보낼 파일 ${sent}개` : ''}).${found2.length ? ` 남은 말 ${found2.length}개는 그대로 두기로 한 말입니다. 아니면 표시하고 한 번 더 누르세요.` : ''} 이미 AI 대화에 붙여 넣은 글은 여기서 고칠 수 없으니, 그 대화는 지워 주세요.` : $('saved').textContent, !ok);
  } catch (e) { console.error(e); sayR('다시 저장하지 못했습니다. 워드나 한글에서 열어 둔 파일을 닫고 다시 눌러 주세요.', true); }
  btn();
};
const goAgain = g => { view('in'); setDo('again'); drawAgain(g); if ($('r-case').value) $('r-look').click(); scrollTo(0, 0); };
$('r-after').onclick = () => goAgain(docsGroup()); $('a-again').onclick = () => goAgain($('a-case').value);
const docsGroup = () => items.filter(i => i.done && SUB[i.type]).map(i => metaOf(i)['사건 묶음'] || metaOf(i)['사건번호']).pop() || caseName();
/* ---------- 이름 대조표 백업 ---------- */
// 저장할 때마다 비밀번호로 잠근 사본을 저장 폴더에 날짜별로 남긴다 (최근 10개)
const table = () => ({ ids: stored('ids', {}), people: stored('people', []), keep: stored('keep', []), casedir: stored('casedir', {}), ledger: stored('ledger', []) });
const count = t => [Object.values(t.ids).filter((l, i, a) => /^사건번호/.test(l) && a.indexOf(l) === i).length, t.people.reduce((n, p) => n + Object.keys(p.n).length, 0)], blank = t => !Object.keys(t.ids).length && !t.people.length && !t.ledger?.length, tell = ([a, b]) => `사건번호 ${a}개, 이름 ${b}개`;
const baks = async () => folder ? (await D.list(folder, BACK)).filter(([n]) => /^이름대조표_\d{4}-\d\d-\d\d\.backup$/.test(n)).sort((a, b) => b[0].localeCompare(a[0])) : [];
const bkSay = (t, bad) => { $('bk-say').textContent = t; $('bk-say').className = bad ? 'need' : 'good'; $('bk-say').hidden = !t; };
const sealed = async k => B.seal(k, { ...table(), made: new Date().toISOString(), me: stored('me', ''), boss: stored('boss', '') });
const bkName = () => { const d = new Date(), z = n => String(n).padStart(2, '0'); return `이름대조표_${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}.backup`; };
async function backup() {
  const t = table(); if (blank(t)) return '';
  const k = await D.get('bkey'); if (!k) return '이름 대조표 백업이 꺼져 있습니다. 설정에서 비밀번호를 정해 켜 주세요.';
  try {
    await D.write(folder, `${BACK}/${bkName()}`, await sealed(k)); for (const [n] of (await baks()).slice(10)) await D.remove(folder, `${BACK}/${n}`);
    await drawBack(); return '이름 대조표도 잠가서 백업했습니다.';
  } catch (e) { console.error(e); return '다만 이름 대조표 백업은 하지 못했습니다. 설정에서 다시 해 주세요.'; }
}
async function drawBack() {
  const k = B.can() && await D.get('bkey'), l = await baks(), none = blank(table());
  $('bk-no').hidden = B.can(); $('bk-main').hidden = !B.can();
  $('bk-st').textContent = k ? `백업이 켜져 있습니다. ${l.length ? `마지막 백업: ${l[0][0].slice(6, 16)} (저장 폴더 > ${show(BACK)})` : folder ? '다음에 저장할 때 백업합니다.' : '저장 폴더를 정하면 저장할 때마다 백업합니다.'}` : '백업이 꺼져 있습니다. 비밀번호를 정하면 켜집니다.';
  $('bk-st').className = k ? 'good' : 'need'; $('bk-down').hidden = !k; $('bk-downh').hidden = !k; $('bk-pwb').open = !k; $('bk-pws').textContent = k ? '비밀번호 바꾸기' : '비밀번호 정하기'; $('bk-go').textContent = k ? '새 비밀번호로 바꾸기' : '백업 켜기';
  const was = $('bk-pick').value; $('bk-pick').replaceChildren(...l.map(([n]) => el('option', { value: n, textContent: `저장 폴더의 백업 ${n.slice(6, 16)}` })), el('option', { value: '', textContent: '다른 곳의 파일 고르기' })); if (l.some(x => x[0] === was)) $('bk-pick').value = was; $('bk-pick').onchange();
  $('bk-undo').hidden = !stored('before', null); $('bk-al').hidden = !(none && l.length); if (none && l.length) $('bk-get').open = true;
}
$('bk-pick').onchange = () => { $('bk-fileb').hidden = !!$('bk-pick').value; };
$('bk-al').querySelector('button').onclick = () => { view('set'); $('bk').scrollIntoView({ block: 'start' }); $('bk-pw3').focus({ preventScroll: true }); };
$('bk-on').onsubmit = async e => {
  e.preventDefault(); const pw = $('bk-pw1').value; if (pw.length < 10) return bkSay('비밀번호는 열 글자 이상으로 정해 주세요. 짧은 문장이 좋습니다.', true); if (pw !== $('bk-pw2').value) return bkSay('두 번 적은 비밀번호가 서로 다릅니다.', true);
  if (blank(table()) && (await baks()).length && !confirm('저장 폴더에 예전 백업이 있습니다. 새 PC라면 취소를 누르고 아래 "백업 불러오기"를 먼저 해 주세요.\n\n불러오지 않고 새로 시작할까요?')) return;
  try { await D.put('bkey', await B.makeKey(pw)); } catch (x) { console.error(x); return bkSay('이 브라우저에서는 백업을 켤 수 없습니다.', true); }
  $('bk-pw1').value = $('bk-pw2').value = ''; const r = folder ? await backup() : ''; await drawBack(); bkSay(r || '백업을 켰습니다. 저장할 때마다 저절로 백업합니다.', /못했/.test(r));
};
$('bk-down').onclick = async () => {
  const k = await D.get('bkey'); if (!k) return; if (blank(table())) return bkSay('아직 담을 이름이 없습니다. 서면을 한 건 저장한 뒤 받아 주세요.', true);
  const a = el('a', { href: URL.createObjectURL(new Blob([await sealed(k)], { type: 'application/octet-stream' })), download: bkName() }); document.body.append(a); a.click(); a.remove(); bkSay('백업 파일을 내려받았습니다. USB처럼 이 PC가 아닌 곳에 옮겨 두세요.');
};
const putTable = t => { for (const k of ['ids', 'people', 'keep', 'casedir', 'ledger']) localStorage.setItem('lawpack-' + k, JSON.stringify(t[k] || [])); };
// 처리 중인 파일이 예전 번호를 쥐고 있을 수 있어 화면을 새로 연다
const again = m => { try { sessionStorage.setItem('lawpack-hello', m); } catch {} location.reload(); };
$('bk-in').onsubmit = async e => {
  e.preventDefault(); const n = $('bk-pick').value, f = n ? (await baks()).find(x => x[0] === n)?.[1] : $('bk-file').files[0]; if (!f) return bkSay('백업 파일을 골라 주세요.', true);
  bkSay('여는 중…'); let r; try { r = await B.open(await f.text(), $('bk-pw3').value); } catch (x) { return bkSay(x.message, true); }
  const now = table(), out = B.merge(now, r.data), day = new Date(r.data.made).toLocaleDateString('ko-KR');
  if (!confirm(`${day} 백업을 불러옵니다. (${tell(count(r.data))})\n${blank(now) ? '' : `이 PC의 대조표(${tell(count(now))})와 합칩니다.\n`}${out.lost.length ? `\n번호가 겹쳐 빠지는 것 ${out.lost.length}개: ${out.lost.slice(0, 8).join(', ')}${out.lost.length > 8 ? ' 등' : ''}\n이 PC에서 그 번호로 이미 저장한 서면은 이름을 되돌릴 때 틀릴 수 있습니다.\n` : ''}\n화면을 새로 여니, 저장하지 않은 파일이 있으면 취소하고 먼저 저장해 주세요.`)) return bkSay('불러오지 않았습니다.');
  try { localStorage.setItem('lawpack-before', JSON.stringify(now)); putTable(out); for (const k of ['me', 'boss']) if (!stored(k, '') && r.data[k]) localStorage.setItem('lawpack-' + k, JSON.stringify(r.data[k])); } catch (x) { console.error(x); try { putTable(now); } catch {} return bkSay('이 브라우저에 적지 못해 불러오지 않았습니다.', true); }
  await D.put('bkey', r.key).catch(() => {}); again(`이름 대조표를 불러왔습니다. 지금 ${tell(count(out))}입니다. 백업도 같은 비밀번호로 켜 두었습니다.`);
};
$('bk-undo').onclick = () => { const b = stored('before', null); if (!b || !confirm(`불러오기 전 대조표(${tell(count(b))})로 되돌릴까요?`)) return; putTable(b); localStorage.removeItem('lawpack-before'); again('이름 대조표를 불러오기 전으로 되돌렸습니다.'); };
try { const m = sessionStorage.getItem('lawpack-hello'); if (m) { sessionStorage.removeItem('lawpack-hello'); $('bk-hi').textContent = m; $('bk-hi').hidden = false; } } catch {}
queueMicrotask(() => drawBack().catch(console.error));

/* ---------- 나의 노하우 ---------- */
let editing = null, qi = 0;
let cards = stored('cards', []), cases = stored('cases', []), style = stored('style', {});
const hasStyle = () => C.STYLE.some(([k]) => style[k]?.trim()), hasMine = () => cards.length || cases.length || hasStyle();
const saveCards = () => { try { for (const [k, v] of Object.entries({ cards, cases, style })) localStorage.setItem('lawpack-' + k, JSON.stringify(v)); } catch { note('이 브라우저에서는 적은 내용이 자동 저장되지 않습니다. 묶음으로 내려받아 두세요.'); } };
// 묶음 안의 내 글을 화면으로 되읽는다. 화면 내용과 다르면 어느 쪽을 쓸지 묻는다.
function takeMine(files) {
  const got = { cards: [], cases: [], style: null };
  for (const n of Object.keys(files).sort()) {
    if (n.startsWith(C.KNOW + '/')) got.cards.push(C.parseCard(files[n], n));
    else if (n.startsWith(C.CASES + '/')) got.cases.push(C.parseCase(files[n], n));
    else if (n === C.STYLE_FILE) got.style = C.parseStyle(files[n]);
    else continue;
    delete files[n];
  }
  const gone = new Set(stored('gone', [])); got.cards = got.cards.filter(c => !gone.has(c.id)); got.cases = got.cases.filter(c => !gone.has(c.id));
  const same = (a, b, F) => F.every(k => (a[k] || '').trim() === (b[k] || '').trim());
  const ck = ['area', 'sure', ...C.CARD.map(x => x[0])], sk = ['name', 'no', 'outcome', 'like', 'kind', 'area', 'side', 'stage', 'done', 'date', ...C.CASE.map(x => x[0])], yk = C.STYLE.map(x => x[0]);
  const clash = (mine, theirs, F) => theirs.some(t => { const m = mine.find(x => x.id === t.id); return m && !same(m, t, F); });
  const styleClash = got.style && hasStyle() && !same(style, got.style, yk);
  const useZip = (clash(cards, got.cards, ck) || clash(cases, got.cases, sk) || styleClash) && confirm('묶음에 든 내 글(스타일·노하우·사건 계획)이 이 화면의 글과 다릅니다.\n\n확인: 묶음의 글로 바꾸기\n취소: 이 화면의 글 그대로 두기');
  const merge = (mine, theirs) => { for (const t of theirs) { const i = mine.findIndex(x => x.id === t.id); if (i < 0) mine.push(t); else if (useZip) mine[i] = t; } };
  merge(cards, got.cards); merge(cases, got.cases);
  if (got.style && (useZip || !hasStyle())) style = got.style;
  fill(); fillCase(); drawStyle(); saveCards(); drawCards(); drawCases();
}
const bury = c => { try { localStorage.setItem('lawpack-gone', JSON.stringify([...stored('gone', []), c.id])); } catch {} };
const ASK = ['사건을 처음 받으면 무엇부터 확인하나요?', '받지 말아야 할 사건은 어떻게 알아보나요?', '불리한 사실은 먼저 밝히나요, 기다리나요?', '주위적 주장과 예비적 주장은 어떻게 나누나요?', '상대방 서면에서 가장 먼저 찾는 약점은 무엇인가요?', '증인신문에서 꼭 지키는 것은 무엇인가요?', '석명이나 문서제출명령은 언제 신청하나요?', '조정을 받아들일지는 무엇으로 정하나요?', '재판부의 태도를 보고 전략을 바꾼 적이 있나요?', '서면에서 일부러 쓰지 않는 말은 무엇인가요?', '항소할지 말지는 무엇으로 정하나요?', '졌던 사건에서 배워 지금은 다르게 하는 것은 무엇인가요?'];
const ask = () => { $('ask').textContent = ASK[qi % ASK.length]; };
const fill = c => { ['area', ...C.CARD.map(x => x[0])].forEach(k => { $('k-' + k).value = c?.[k] || ''; }); $('k-sure').value = c?.sure || C.SURE[1]; editing = c || null; $('k-save').textContent = c ? '고친 내용 저장' : '노하우 저장'; $('k-cancel').hidden = !c; };
function drawCards() {
  const ks = cards.filter(c => !C.SELF.includes(c.area));
  $('cards').replaceChildren(...ks.map(c => el('li', {}, el('div', { className: 'top' }, el('strong', { textContent: c.when }), el('span', { className: 'acts' },
    el('button', { type: 'button', className: 'x', textContent: '고치기', onclick: () => { fill(c); $('k-when').focus(); } }),
    el('button', { type: 'button', className: 'x', textContent: '지우기', onclick: () => { if (confirm('이 노하우를 지울까요?')) { bury(c); cards = cards.filter(x => x !== c); if (editing === c) fill(); saveCards(); drawCards(); } } }))),
    el('p', { className: 'sub', textContent: c.how }))));
  $('kcount').textContent = ks.length ? `저장한 노하우 ${ks.length}개` : ''; draw();
}
$('k-sure').append(...C.SURE.map(t => el('option', { value: t, textContent: t })));
$('nextask').onclick = () => { qi++; ask(); };
$('know').onsubmit = e => {
  e.preventDefault(); const c = editing || { id: 'K' + Date.now().toString(36) };
  ['area', 'sure', ...C.CARD.map(x => x[0])].forEach(k => { c[k] = $('k-' + k).value.trim(); });
  if (!c.when) c.when = ASK[qi % ASK.length];
  if (!editing) { cards.push(c); qi++; ask(); }
  saveCards(); fill(); drawCards();
};
$('k-cancel').onclick = () => fill();
ask();

/* ---------- 나의 스타일 ---------- */
function drawStyle() {
  $('style').replaceChildren(...C.STYLE.filter(([k]) => !C.LEARNED.includes(k)).map(([k, t, ph]) => el('label', {}, t, el('textarea', { rows: 3, value: style[k] || '', placeholder: ph, oninput: e => { style[k] = e.target.value; saveCards(); draw(); } }))));
}

/* ---------- 사건별 진행 계획 ---------- */
let editCase = null;
const FORM = C.CASE.filter(x => !C.REVIEW.includes(x[0]));
const CF = ['name', 'no', 'kind', 'area', 'side', 'stage', 'done', 'date', ...FORM.map(x => x[0])];
const MAIN = ['stress', 'boss', 'plan', 'known', 'facts'], LATER = ['issue', 'goal', 'decide', 'todo']; // 꼭 적을 칸만 펴 두고 나머지는 "더 적기"에 둔다
const PLAN = { solo: '내가 진행하려는 방향', asso: '내가 생각한 방향' };
for (const [k, t, ph] of [...FORM].sort((a, b) => ((x, y) => x(a) - x(b))(z => { const l = [...MAIN, ...LATER], i = l.indexOf(z[0]); return i < 0 ? l.length : i; }))) $(MAIN.includes(k) ? 'c-main' : 'c-more').append(el('label', { id: 'l-' + k }, el('span', { textContent: t }), el('textarea', { id: 'c-' + k, rows: k === 'plan' ? 5 : 3, placeholder: ph, required: k === 'plan' })));
const opts = (id, list, v) => { $(id).replaceChildren(...[...new Set(v ? [...list, v] : list)].map(t => el('option', { value: t, textContent: t }))); if (v) $(id).value = v; };
opts('c-side', C.SIDES); opts('c-kind', Object.keys(C.KINDS));
// 맡은 사건에는 수임 전 단계가 없다. 상담 번호를 고른 때에만 상담 단계를 보인다
const stages = v => opts('c-stage', G.isTalk($('c-name').value) ? ['상담 중', '수임 검토'] : C.steps($('c-kind').value || '민사', $('c-side').value), v);
// 분류에 맞는 자리를 앞에 둔다
const caseSides = v => { const l = SIDEOF[$('c-kind').value] || ['원고', '피고']; opts('c-side', [...new Set([...l, ...C.SIDES])], v || l[0]); };
$('c-kind').onchange = () => { caseSides(); stages(); drawPick(); };
$('c-side').onchange = () => { const v = $('c-stage').value; stages(); if ([...$('c-stage').options].some(o => o.value === v)) $('c-stage').value = v; };
// 사건은 1번의 사건 목록에서 고른다. 새 사건은 저장할 때 번호가 저절로 붙는다
function drawPick() {
  const now = $('c-name').value, who = r => r.nick || [r.client, r.foe].filter(Boolean).join(' / '), rows = G.sorted(ledger).flat(), rest = cases.map(c => c.name).filter(n => !rowOf(n));
  $('c-pick').replaceChildren(el('option', { value: '', textContent: `새 사건: ${idFor($('c-kind').value || '민사')}` }), ...rows.map(r => el('option', { value: r.id, textContent: r.id + (who(r) ? ` · ${who(r)}` : '') })), ...[...new Set(now && !rowOf(now) ? [now, ...rest] : rest)].map(n => el('option', { value: n, textContent: n })));
  $('c-pick').value = now; $('c-kind').disabled = !!rowOf(now);
}
function pickCase(id) {
  const c = cases.find(x => x.name === id), r = rowOf(id); $('c-msg').hidden = true; if (c) return fillCase(c); if (editCase) fillCase();
  $('c-name').value = id; if (r) { $('c-kind').value = C.KINDS[r.kind] ? r.kind : '그 밖'; caseSides(C.SIDES.includes(r.side) ? r.side : ''); stages(); $('c-no').value = r.no.split(',')[0]; } drawPick();
}
$('c-pick').onchange = () => pickCase($('c-pick').value);
function fillCase(c) {
  CF.forEach(k => { $('c-' + k).value = c?.[k] || ''; });
  $('c-kind').value = c?.kind || (c ? '그 밖' : '민사'); caseSides(c?.side); stages(c?.stage); $('c-done').value = c?.done || 'no';
  $('c-morebox').open = !!c && FORM.some(([k]) => !MAIN.includes(k) && c[k]?.trim());
  editCase = c || null; $('c-save').textContent = c ? '고친 내용 저장' : '사건 저장'; $('c-cancel').hidden = !c; $('c-msg').hidden = true; drawPick();
}
// 방향을 나란히 놓고 본다. 어쏘 버전은 대표님 방향이 가운데 기준이 된다
function compareBox(c) {
  const cols = [['의뢰인 요청사항', c.stress], ...(mode === 'asso' || c.boss ? [['대표님 진행 방향', c.boss]] : []), [PLAN[mode], c.plan]];
  return el('div', {}, el('div', { className: 'cmp' }, ...cols.map(([t, v]) => el('div', { className: v?.trim() ? '' : 'none' }, el('b', { textContent: t }), el('p', { textContent: v?.trim() || '아직 적지 않았습니다' })))),
    c.decide?.trim() ? el('p', { className: 'decide' }, el('b', { textContent: '정한 방향  ' }), c.decide) : '',
    el('div', { className: 'btns' }, el('button', { type: 'button', className: 'solid', textContent: '이 사건 서면 쓰기', onclick: () => askCase(c, 'write') }),
      el('button', { type: 'button', className: 'x', textContent: '방향과 요청 비교 프롬프트', onclick: () => askCase(c, mode === 'asso' ? 'compare2' : 'compare') })));
}
// 저장한 글만 넘길 수 있으므로, 고친 내용이 있으면 확인하고 저장한 뒤 이어서 간다
function askCase(c, t) {
  const open = () => { const k = [...A.groups(lib)].find(([, g]) => g.paths.some(p => p[0] === '6' && C.parseMeta(lib[p])['번호'] === c.id))?.[0]; task = t; note(''); view('claude'); $('a-case').value = k || ''; $('a-what').value = t === 'write' ? C.stepDoc(c.stage) : ''; drawAsk(); };
  saved1(open);
}
function saved1(open) {
  if (wordsSaved() && Object.keys(lib).some(p => p[0] === '6')) return open();
  run([]).then(() => { after = open; note('적은 글에 실명이 없는지 확인하고 저장하면 다음 화면으로 넘어갑니다.'); scrollTo(0, 0); });
}
/* ---------- 사건 기록 ---------- */
const today = () => new Date().toLocaleDateString('sv'), short = t => { t = (t || '').trim(); return t.length > 300 ? t.slice(0, 300) + '…' : t; };
// 한 줄이 기록 하나. 줄바꿈은 " / "로 잇는다
function addLog(c, t) { const l = `- ${today()} ${t.trim().replace(/\s*\n\s*/g, ' / ')}`; if (!(c.log || '').split('\n').includes(l)) c.log = [(c.log || '').trim(), l].filter(Boolean).join('\n'); }
const WATCH = { plan: '내 방향', boss: '대표님 방향', decide: '정한 방향', stress: '의뢰인 요청사항' };
const WHY = { 이김: '왜 이겼나', 짐: '왜 졌나', '일부 이김': '왜 일부만 이겼나', '조정·화해': '왜 조정·화해로 끝냈나' };
let only = '', openLog = new Set();
function drawLogs() {
  const q = $('l-find').value.trim(), cnt = o => cases.filter(c => o === '진행 중' ? !c.outcome : c.outcome === o).length;
  $('l-findb').hidden = cases.length < 4;
  $('l-sum').replaceChildren(...[['', `전체 ${cases.length}`], ...[...C.OUTCOMES, '진행 중'].map(o => [o, `${o} ${cnt(o)}`])].map(([v, t]) => el('button', { type: 'button', textContent: t, ariaPressed: String(only === v), onclick: () => { only = v; drawLogs(); } })));
  const list = [...cases].reverse().filter(c => (!only || (only === '진행 중' ? !c.outcome : c.outcome === only)) && (!q || JSON.stringify(c).includes(q))), gs = A.groups(lib);
  $('logs').replaceChildren(...(list.length ? list.map(c => logCard(c, gs)) : [el('div', { className: 'card' }, el('p', { textContent: cases.length ? '해당하는 사건이 없습니다.' : '아직 사건이 없습니다. "3. 요청사항 및 소송 전략"에 사건을 적으면 여기에 쌓입니다.' }))]));
}
function logCard(c, gs) {
  const box = (k, label, ph, rows = 3) => { const t = el('textarea', { rows, value: c[k] || '', placeholder: ph }); inputs[k] = t; return el('label', {}, el('span', { textContent: label }), t); }, inputs = {};
  const res = el('select', {}, ...[['', '아직 진행 중'], ...C.OUTCOMES.map(o => [o, o])].map(([v, t]) => el('option', { value: v, textContent: t }))); res.value = c.outcome || '';
  const why = box('why', '', '증거, 법리, 주장 방법, 바꿀 수 없었던 사정을 나눠 적으면 좋습니다', 4), name = () => { why.querySelector('span').textContent = (WHY[res.value] || '이기거나 진 이유') + ' (내 생각)'; }; name(); res.onchange = name;
  const like = el('select', {}, ...['', ...C.LIKES].map(v => el('option', { value: v, textContent: v || '고르지 않음' }))); like.value = c.like || '';
  const line = el('input', { placeholder: '예: 2차 변론 출석', autocomplete: 'off' }), ok = el('p', { className: 'good', role: 'status', hidden: true });
  const keep = () => { const o = c.outcome || ''; for (const k in inputs) c[k] = inputs[k].value.trim(); c.outcome = res.value; c.like = like.value; if (c.outcome) c.done = 'yes'; else if (o) c.done = 'no'; if (c.outcome !== o) addLog(c, c.outcome ? `결과: ${c.outcome}` : '결과를 진행 중으로 되돌림'); if (line.value.trim()) addLog(c, line.value); saveCards(); drawCases(); };
  const docs = ([...gs].find(([, g]) => g.paths.some(p => p[0] === '6' && C.parseMeta(lib[p])['번호'] === c.id))?.[1].paths || []).filter(p => p[0] !== '6'), names = { 7: '내 서면', 8: '상대방 서면', 3: '판결문', A: '대표님 서면' };
  const logs = (c.log || '').split('\n').map(l => l.replace(/^- /, '').trim()).filter(Boolean);
  const d = el('details', { className: 'card', open: openLog.has(c.id), ontoggle: e => { e.target.open ? openLog.add(c.id) : openLog.delete(c.id); } }, el('summary', { textContent: `${named(c.name)} · ${c.outcome || '진행 중'}` }),
    el('p', { className: 'sub', textContent: [c.kind, c.side, c.stage].filter(Boolean).join(' · ') }),
    c.why && c.outcome ? el('p', { className: 'decide' }, el('b', { textContent: WHY[c.outcome] + '  ' }), c.why) : '',
    el('h3', { textContent: '이렇게 진행했습니다' }), logs.length ? el('ol', { className: 'tl' }, ...logs.map(l => { const m = l.match(/^(\d{4}-\d\d-\d\d)\s+([\s\S]*)/); return el('li', {}, el('b', { textContent: m ? m[1] + '  ' : '' }), m ? m[2] : l); })) : el('p', { className: 'sub', textContent: '아직 기록이 없습니다.' }),
    docs.length ? el('p', { className: 'hint', textContent: '넣은 서류: ' + [...new Set(docs.map(p => `${names[p[0]] || ''} ${p.split('/').slice(-2)[0]}`))].join(', ') }) : '',
    c.result ? el('p', {}, el('b', { textContent: '예전에 적은 돌아보기  ' }), c.result) : '',
    el('div', { className: 'stack' }, el('label', {}, '기록 한 줄 더하기', line), el('label', {}, '결과', res), box('court', '법원이 든 이유', '판결문에서 승패를 가른 대목'), why, box('good', '내가 잘한 것', '남보다 수월했던 일, 칭찬받은 일'), box('next', '다음에는 이렇게 한다', '그대로 할 것과 바꿀 것'), el('label', {}, '이런 사건을 다시 맡고 싶나요?', like)),
    el('div', { className: 'btns' }, el('button', { type: 'button', className: 'solid', textContent: '기록 저장', onclick: () => { openLog.add(c.id); keep(); drawLogs(); note(`"${c.name}" 기록을 남겼습니다. 폴더에도 남기려면 메뉴의 "적은 글 저장"을 눌러 주세요.`); } }),
      el('button', { type: 'button', textContent: 'AI에게 이유 찾아 달라고 하기', onclick: () => { keep(); askCase(c, 'why'); } }),
      el('button', { type: 'button', textContent: '노하우로 옮기기', onclick: () => { keep(); if (!c.next?.trim()) { ok.hidden = false; ok.textContent = '"다음에는 이렇게 한다"를 먼저 적어 주세요.'; return; } toKnow(c); } })), ok);
  return d;
}
$('l-find').oninput = drawLogs;
// 노하우 칸에 옮겨 담고, 저장은 읽어 본 뒤 직접 누른다
function toKnow(c) {
  fill(); $('k-when').value = c.issue?.trim() || `${c.name} 같은 사건에서`; $('k-how').value = c.next; $('k-why').value = c.why || ''; $('k-proof').value = [`${c.name}${c.outcome ? ` (${c.outcome})` : ''}`, c.court].filter(Boolean).join('\n'); $('k-area').value = c.area || c.kind || '';
  $('know').querySelector('details').open = true; view('know'); note('사건에서 배운 것을 옮겨 담았습니다. 읽어 보고 "노하우 저장"을 누르세요.');
}
/* ---------- 지금의 나 ---------- */
// 무엇이 얼마나 쌓였는지
function myself() {
  const uniq = d => new Set(Object.keys(lib).filter(p => p.startsWith(d)).map(p => C.parseMeta(lib[p])['자료번호'] || p)).size, reasons = c => ['why', 'court', 'good', 'next'].some(k => c[k]?.trim());
  return { brief: uniq('7_'), style: C.STYLE.filter(([k]) => !C.LEARNED.includes(k) && style[k]?.trim()).length, know: cards.filter(c => !C.SELF.includes(c.area)).length, fix: uniq('B_'), past: cases.filter(c => c.outcome && reasons(c)).length, wait: cases.filter(c => c.outcome && !reasons(c)) };
}
// 물음은 날마다 바뀐다. 답은 노하우와 같은 곳에 쌓되 "나를 돌아본 글"로 구별한다
const DAY = ['시간 가는 줄 모르고 한 일은 무엇인가요?', '남들은 어려워하는데 나는 수월한 일은 무엇인가요?', '동료 변호사가 나에게 자주 물어보는 것은 무엇인가요?', '최근 사건에서 판을 바꾼 내 판단은 무엇이었나요?', '의뢰인이 고맙다고 한 것은 무엇이었나요?', '앞으로 더 맡아 보고 싶은 사건은 어떤 사건인가요?', '하고 나면 기운이 빠지는 일은 무엇인가요?', '변호사시험 때 가장 자신 있던 과목과 쟁점은 무엇이고, 지금도 쓰고 있나요?', '질 것 같던 사건을 살려 낸 적이 있다면 무엇 덕분이었나요?', '요즘 더 배우고 싶은 법은 무엇인가요?'];
let di = Math.floor(Date.now() / 864e5), dedit = null;
const isDay = c => c.area === C.DAY_AREA, drawDay = () => { $('dq').textContent = dedit ? dedit.when : DAY[di % DAY.length]; };
$('dnext').onclick = () => { di++; dedit = null; drawDay(); $('dtext').focus(); };
$('day').onsubmit = e => {
  e.preventDefault(); const t = $('dtext').value.trim(); if (!t) return;
  if (dedit) dedit.how = t; else { cards.push({ id: 'R' + Date.now().toString(36), area: C.DAY_AREA, when: DAY[di % DAY.length], how: t, sure: C.SURE[1], why: '', not: '', proof: today() }); di++; }
  dedit = null; $('dtext').value = ''; saveCards(); drawCards(); drawDay(); told('dok', '쌓았습니다. 강점을 물을 때 함께 봅니다. "나에게 물어보기"의 "걸어온 길"에도 남습니다.', t);
};
$('mefirst').querySelector('button').onclick = () => view('in');
const link = (t, f) => el('button', { type: 'button', className: 'link', textContent: t, onclick: f }), to = v => () => { note(''); view(v); }, quoted = (t, q, ...x) => el('p', { className: 'say' }, el('span', {}, t, ...x), el('q', { textContent: q }));
const short1 = t => { t = t.replace(/^#+\s*|\*\*/gm, '').trim(); return t.length > 260 ? t.slice(0, 260) + '…' : t; };
const told = (i, ok, t) => { const ns = C.penNames(t); $(i).hidden = false; $(i).className = ns.length ? 'need' : 'good'; $(i).textContent = ok + (ns.length ? ` 사람 이름처럼 보이는 말이 있습니다: ${ns.join(', ')}. 실명이면 별칭으로 고쳐 주세요.` : ''); };
const strongs = () => cards.filter(c => c.area === C.STR_AREA);
const EX = ['이 사건, 나라면 어떻게 할까?', '상대방이라면 어디를 찌를까?', '비슷한 사건에서 내가 놓쳤던 것은?', '관련 법리를 변시 답안처럼 정리해 줘'];
$('a1ex').replaceChildren(...EX.map(t => el('button', { type: 'button', textContent: t, onclick: () => { $('a1q').value = t; $('a1q').focus(); } })));
$('ask1').onsubmit = e => {
  e.preventDefault(); const q = $('a1q').value.trim(), cs = $('a1c').value; if (!q) return;
  if (!Object.keys(lib).length && !hasMine()) { $('a1ok').hidden = false; $('a1ok').textContent = '아직 쌓인 것이 없습니다. 아래에서 하나라도 채운 뒤 물어보세요.'; return; }
  const go = () => { task = 'think'; note(''); $('a-words').value = q; view('claude'); $('a-case').value = A.groups(lib).has(cs) ? cs : ''; drawAsk(); };
  wordsSaved() ? go() : saved1(go);
};
function drawMe() {
  const m = myself(), cnt = re => new Set(Object.keys(lib).filter(p => re.test(p)).map(p => /^[1D]_/.test(p) ? p.slice(0, p.lastIndexOf('/')) : C.parseMeta(lib[p])['자료번호'] || p)).size;
  $('mefirst').hidden = $('first').hidden; $('a1ok').hidden = true;
  const cv = $('a1c').value; $('a1c').replaceChildren(el('option', { value: '', textContent: '특정 사건 아님' }), ...[...cases].reverse().map(c => el('option', { value: c.name, textContent: named(c.name) }))); $('a1c').value = cases.some(c => c.name === cv) ? cv : ''; $('a1cb').hidden = !cases.length;
  const done = [...cases].reverse().filter(c => c.outcome), L = [['why', c => WHY[c.outcome] || '이기거나 진 이유'], ['good', () => '내가 잘한 것'], ['next', () => '다음에는 이렇게']], learn = done.flatMap(c => L.filter(([k]) => c[k]?.trim()).map(([k, t]) => quoted(`${c.name} · ${t(c)}`, c[k].trim())));
  $('melearn').replaceChildren(...learn.slice(0, 6), m.wait.length ? el('p', { className: 'say' }, `끝난 사건 "${m.wait[0].name}"을 아직 돌아보지 않았습니다. `, link('돌아보기', () => { openLog.add(m.wait[0].id); view('log'); })) : learn.length ? link('모두 보기', to('log')) : el('p', { className: 'say' }, '사건이 끝나면 왜 이겼고 왜 졌는지 적어 두세요. 여기에 모입니다. ', link('끝난 사건 기록', to('log'))));
  const days = cards.filter(isDay), rows = [...cases.flatMap(c => (c.log || '').split('\n').map(l => l.match(/^- (\d{4}-\d\d-\d\d)\s+(.*)/)).filter(Boolean).map(x => [x[1], x[2], c.name])), ...days.map(c => [(c.proof || '').slice(0, 10), c.how, c.when, c])].map((x, i) => [x, i]).sort((x, y) => y[0][0].localeCompare(x[0][0]) || y[1] - x[1]).map(x => x[0]);
  $('mesay').textContent = rows.length ? [`${rows[rows.length - 1][0]}부터`, cases.length && `맡은 사건 ${cases.length}건`, done.length && `끝난 사건 ${done.length}건`, days.length && `돌아본 글 ${days.length}편`].filter(Boolean).join(' · ') : '아직 비어 있습니다. 위의 물음에 한 줄 적는 것으로 시작하세요.';
  const item = ([d, t, n, c]) => el('li', {}, el('b', { textContent: d + '  ' }), t, el('span', { className: 'sub' }, n, ...(c ? [link('고치기', () => { view('grow'); dedit = c; drawDay(); $('dok').hidden = true; $('dtext').value = c.how; $('dtext').focus(); }), link('지우기', () => { if (confirm('이 글을 지울까요?')) { bury(c); cards = cards.filter(x => x !== c); if (dedit === c) { dedit = null; $('dtext').value = ''; drawDay(); } saveCards(); drawCards(); drawMe(); } })] : [])));
  const st = strongs().slice(-1)[0]; $('mestr').replaceChildren(...(st ? [quoted(`${st.proof}에 찾은 것`, short1(st.how)), link('모두 보기', to('grow'))] : [el('p', { className: 'say' }, '내가 어떤 사건에 끌리고 무엇을 잘하는지 찾아보세요. "끝난 사건 기록"에 예전 사건을 넣으면 오늘부터 볼 수 있습니다. ', link('강점 찾기', to('grow')))]));
  const list = n => $('melog').replaceChildren(...(rows.length ? [el('ol', { className: 'tl' }, ...rows.slice(0, n).map(item)), ...(rows.length > n ? [el('button', { type: 'button', className: 'x', textContent: `더 보기 (${rows.length - n}개 남음)`, onclick: () => list(n + 20) })] : [])] : [])); list(8);
  const nz = l => l.filter(x => x[1]).map(([t, n, u]) => `${t} ${n}${u}`).join(', '), head = [['책·자료집', cnt(/^[1D]_/), '권'], ['배운 것', cnt(/^2_/), '개'], ['변시 자료', cnt(/^5_/), '개'], ['학습 노트', cnt(/^9_/), '개'], ['판결문', cnt(/^[34]_/), '건']], mind = [['노하우', m.know, '개'], ['나의 스타일', m.style, '칸'], ['방향을 정한 사건', cases.filter(c => (c.plan || c.decide)?.trim()).length, '건']], life = [['맡은 사건', cases.length, '건'], ['돌아본 사건', m.past, '건']], pen = [['내 서면', m.brief, '편'], ['고친 기록', m.fix, '건']];
  const own = [['아는 것', nz(head), '책, 배운 것, 판결문. 변시 칠 때만큼 채웁니다.', '채우기', to('ref')],
    ['판단하는 법', nz(mind), '내 노하우와 소송 전략, 사건마다 정한 방향입니다.', '적기', to(m.style < 2 ? 'style' : 'know')],
    ['겪은 것', nz(life), '어떻게 진행했고 왜 이기고 졌는지입니다.', '돌아보기', to('log')],
    ['쓰는 법', nz(pen), '내 서면의 문체와 고치는 습관입니다.', '문체 익히기', to('pen')]].map(([t, n, d, b, f]) => [t, n, n, d, b, f]);
  $('melist').replaceChildren(...own.map(([t, n, cnt, d, b, f]) => el('div', { className: 'mer' + (n ? ' on' : '') }, el('div', {}, el('h3', {}, t, el('span', { textContent: n ? cnt : '아직 없음' })), el('p', { textContent: d })), el('button', { type: 'button', className: 'x', textContent: b, onclick: f }))));
}
const meLine = () => {};
/* ---------- 나의 강점 ---------- */
function drawGrow() {
  const done = cases.filter(c => c.outcome), g = new Map(), put = (k, c) => { const o = g.get(k) || { n: 0, done: 0, win: 0, like: 0, no: 0 }; o.n++; if (c.outcome) o.done++; if (c.outcome === '이김') o.win++; if (c.like === C.LIKES[0]) o.like++; if (c.like === C.LIKES[2]) o.no++; g.set(k, o); };
  cases.forEach(c => put([c.kind || '그 밖', c.area?.trim()].filter(Boolean).join(' · '), c));
  const rows = [...g].sort((a, b) => b[1].n - a[1].n), liked = cases.filter(c => c.like === C.LIKES[0]), good = cases.filter(c => c.good?.trim());
  const list = (t, cs, f, none) => el('div', { className: 'card' }, el('h3', { textContent: t }), cs.length ? el('ul', {}, ...cs.map(c => el('li', {}, el('b', { textContent: named(c.name) + '  ' }), f(c)))) : el('p', { className: 'sub', textContent: none }));
  // 좋아하는지와 잘한 것이 적혔는지로 분야를 나눈다. 승률로는 나누지 않는다
  const byF = new Map(); cases.forEach(c => { const k = [c.kind || '그 밖', c.area?.trim()].filter(Boolean).join(' · '), o = byF.get(k) || { l: 0, g: 0, d: 0, n: 0 }; o.n++; if (c.like === C.LIKES[0]) o.l++; if (c.like === C.LIKES[2]) o.d++; if (c.good?.trim()) o.g++; byF.set(k, o); });
  const Q = [['끌리고 잘하는 일', '앞세워 키울 강점입니다', o => o.l > o.d && o.g], ['끌리지만 아직 배우는 일', '공부하고 경험을 더할 곳입니다', o => o.l > o.d && !o.g], ['잘하지만 끌리지 않는 일', '다른 분야에 옮겨 쓸 재주를 찾아보세요', o => o.l <= o.d && o.g]], quad = Q.map(([t, d, f]) => [t, d, [...byF].filter(([, o]) => f(o)).sort((x, y) => y[1].n - x[1].n)]);
  $('grow').replaceChildren(
    el('p', { className: 'sub', textContent: !done.length ? '아직 끝난 사건이 없습니다. "끝난 사건 기록"의 "예전 사건 넣기"에서 한 건씩 넣어 보세요.' : done.length < 5 ? `끝난 사건 ${done.length}건. ${5 - done.length}건을 더 넣으면 되풀이되는 모습이 보입니다. 지금은 참고로만 보세요.` : `끝난 사건 ${done.length}건에서 본 모습입니다.` }),
    cases.some(c => c.like || c.good?.trim()) ? el('div', { className: 'kinds' }, ...quad.map(([t, d, l]) => el('div', {}, el('h3', { textContent: t }), el('p', { textContent: d }), l.length ? el('ul', { className: 'qs' }, ...l.slice(0, 6).map(([k, o]) => el('li', { textContent: `${k} (${o.n}건)` }))) : el('p', { textContent: '아직 없음' })))) : '',
    good.length ? el('div', { className: 'card' }, el('h3', { textContent: '내가 잘한 것' }), el('ul', { className: 'qs' }, ...good.map(c => el('li', {}, c.good, el('span', { className: 'sub', textContent: `  ${named(c.name)}` }))))) : '',
    rows.length ? el('details', { className: 'card' }, el('summary', { textContent: '분야별 숫자 보기' }), el('div', { className: 'tw' }, el('table', {}, el('tr', {}, ...['분야', '맡은 사건', '끝난 사건', '이김', '끌림', '꺼림'].map(t => el('th', { textContent: t }))), ...rows.map(([k, o]) => el('tr', {}, el('th', { textContent: k }), ...[o.n, o.done, o.win, o.like, o.no].map(v => el('td', { textContent: v || '–' }))))))) : '');
  const ss = strongs().reverse(), rm = c => link('지우기', () => { if (confirm('이 기록을 지울까요?')) { bury(c); cards = cards.filter(x => x !== c); saveCards(); drawCards(); } });
  $('gnow').replaceChildren(...(ss.length ? ss.map((c, i) => el('details', { className: 'strong', open: !i }, el('summary', { textContent: `${c.proof}에 찾은 강점` }), el('p', { style: 'white-space:pre-wrap', textContent: c.how.replace(/^#+\s*|\*\*/gm, '') }), rm(c))) : [el('p', { textContent: '아직 남긴 것이 없습니다. 아래 단추로 물어보고, 받은 답을 남겨 두세요.' })]));
  $('gask').disabled = !cases.length && !cards.length; if (!dedit || !$('dtext').value) drawDay();
}
$('gask').onclick = () => { const go = () => { task = 'grow'; note(''); view('claude'); }; wordsSaved() ? go() : saved1(go); };
$('gkeep').onsubmit = e => {
  e.preventDefault(); const t = $('gtext').value.trim(); if (!t) return;
  cards.push({ id: 'S' + Date.now().toString(36), area: C.STR_AREA, when: '나의 강점', how: t.replace(/^#+/gm, '').trim(), sure: C.SURE[1], why: '', not: '', proof: today() }); $('gtext').value = ''; saveCards(); drawCards(); told('gtok', '남겼습니다.', t);
};
$('g-kind').append(...Object.keys(C.KINDS).map(k => el('option', { value: k, textContent: k }))); $('g-out').append(...C.OUTCOMES.map(k => el('option', { value: k, textContent: k }))); $('g-like').append(...['', ...C.LIKES].map(k => el('option', { value: k, textContent: k || '고르지 않음' })));
{ const y = new Date().getFullYear(); $('g-year').append(...Array.from({ length: 40 }, (_, i) => el('option', { value: y - i, textContent: `${y - i}년` }))); }
// 서면이나 판결문을 저장한 사건에서만 노하우를 뽑는다
function drawPull() {
  const ks = [...A.groups(lib)].filter(([, g]) => g.paths.some(p => /^[378]/.test(p))).map(([k]) => k), cur = $('k-case').value; $('k-caseb').hidden = !ks.length; $('k-learn').disabled = !ks.length;
  $('k-pullt').textContent = ks.length ? '저장한 서면과 판결문을 견주어, 다음에도 쓸 내 방법을 AI가 카드로 정리하게 합니다.' : '서면이나 판결문을 저장한 사건이 아직 없습니다. 1번에서 먼저 넣어 주세요.';
  $('k-case').replaceChildren(...ks.map(k => el('option', { value: k, textContent: named(k) }))); if (ks.includes(cur)) $('k-case').value = cur;
}
$('k-learn').onclick = () => {
  const k = $('k-case').value, go = () => { task = 'learn'; note(''); $('a-words').value = ''; $('a-done').hidden = true; view('claude'); $('a-case').value = A.groups(lib).has(k) ? k : ''; drawAsk(); };
  wordsSaved() ? go() : saved1(go);
};
const drawOld = () => { $('g-id').textContent = `번호: ${idFor($('g-kind').value, false, '', $('g-year').value)}`; };
$('g-year').onchange = $('g-kind').onchange = drawOld;
$('gadd').onsubmit = e => {
  e.preventDefault(); const v = k => $('g-' + k).value.trim(); $('gok').hidden = false;
  const n = addRow({ kind: v('kind'), year: v('year'), client: v('who') }).id;
  const c = { id: 'C' + Date.now().toString(36) + cases.length, name: n, no: '', kind: v('kind'), area: v('area'), side: '', stage: '', date: '', done: 'yes', outcome: v('out'), like: v('like') }; C.CASE.forEach(([k]) => { c[k] = ''; }); c.good = v('good'); addLog(c, '예전 사건을 기록함'); cases.push(c);
  saveCards(); drawCases(); drawLedger(); drawNext(); drawOld(); drawLogs(); ['who', 'area', 'good'].forEach(k => { $('g-' + k).value = ''; }); told('gok', `"${n}" 사건을 넣었습니다. 끝난 사건 ${cases.filter(x => x.outcome).length}건.`, c.good); $('g-who').focus();
};
function drawCases() {
  $('cases').replaceChildren(...cases.map(c => el('li', {}, el('div', { className: 'top' }, el('strong', {}, c.name, ...(r => r && (r.nick || r.client) ? [el('span', { className: 'sub', textContent: ` ${r.nick || r.client}` })] : [])(rowOf(c.name))), el('span', { className: 'acts' },
    el('button', { type: 'button', className: 'x', textContent: '고치기', onclick: () => { fillCase(c); $('c-plan').focus(); } }),
    el('button', { type: 'button', className: 'x', textContent: '지우기', onclick: () => { if (confirm(`"${c.name}" 계획을 지울까요?`)) { bury(c); cases = cases.filter(x => x !== c); if (editCase === c) fillCase(); saveCards(); drawCases(); } } }))),
    el('p', { className: 'sub', textContent: [c.kind, c.side, c.stage, c.done === 'yes' ? '끝남' : '진행 중', c.date && `다음 기일 ${c.date}`].filter(Boolean).join(' · ') }), compareBox(c))));
  $('ccount').textContent = cases.length ? `저장한 사건 ${cases.length}건` : ''; draw();
}
$('case').onsubmit = e => {
  e.preventDefault(); const no = $('c-no').value.replace(/\s/g, '');
  if (!$('c-name').value) {
    const same = no && ledger.find(r => G.nos(r).includes(no)); if (same && cases.some(x => x.name === same.id)) { $('c-msg').textContent = `이 사건번호는 ${same.id}에 이미 있습니다. 위에서 ${same.id}을 골라 고쳐 주세요.`; $('c-msg').hidden = false; $('c-pick').focus(); return; }
    $('c-name').value = (same || addRow({ kind: $('c-kind').value, no, side: $('c-side').value })).id; drawLedger(); drawNext();
  }
  { const r = rowOf($('c-name').value); if (r && no && !r.no) { r.no = no; keepLedger(); drawLedger(); } }
  const c = editCase || { id: 'C' + Date.now().toString(36) };
  const old = editCase ? { ...editCase } : null; CF.forEach(k => { c[k] = $('c-' + k).value.trim(); });
  if (!old) addLog(c, `사건 시작${c.stage ? ` (${c.stage})` : ''}`); else if (old.stage !== c.stage) addLog(c, `단계: ${old.stage || '없음'} → ${c.stage}`);
  for (const k in WATCH) if (c[k] && c[k] !== old?.[k]) addLog(c, old?.[k] ? `${WATCH[k]}을 바꿈: ${short(c[k])} (전에는: ${short(old[k])})` : `${WATCH[k]}: ${short(c[k])}`);
  if (!editCase) cases.push(c);
  saveCards(); fillCase(); drawCases();
};
$('c-cancel').onclick = () => fillCase();
/* ---------- 적는 즉시 이름 알림 ---------- */
// 이름을 적으면 안 되는 칸 바로 아래에 알려 준다. "이름 아님"이라고 답한 말은 다시 알리지 않지만, 저장 전 확인에서는 그대로 묻는다
const LIVE = '#v-case,#v-me,#v-grow,#v-log,#v-know,#v-style,#x-why,#n-now,#x-now,#cname', NOLIVE = '#c-no,#g-who,[readonly],[type=search],[type=date],[type=file],[type=checkbox],[type=password]', lives = new Map(); let liveT;
const liveNames = t => { const no = new Set(stored('notname', [])); return C.penNames(t).filter(n => !no.has(n)); };
function live(f) {
  let p = lives.get(f); const ns = f.isConnected && f.value.trim() ? liveNames(f.value) : []; if (!ns.length) { p?.remove(); lives.delete(f); return; }
  if (!p?.isConnected) { p = el('p', { className: 'need live' }); p.setAttribute('role', 'status'); lives.set(f, p); (f.closest('label') || f).after(p); }
  if (p.dataset.n === ns.join()) return; p.dataset.n = ns.join();
  p.replaceChildren(`이름처럼 보입니다: ${ns.join(', ')}. 실명이면 별칭으로 바꿔 주세요.`, el('button', { type: 'button', textContent: '이름 아님', onclick: () => { try { localStorage.setItem('lawpack-notname', JSON.stringify([...new Set([...stored('notname', []), ...ns])])); } catch {} [...lives.keys()].forEach(live); } }));
}
document.addEventListener('input', e => { const f = e.target; if (!/^(INPUT|TEXTAREA)$/.test(f.tagName) || !f.closest(LIVE) || f.matches(NOLIVE)) return; clearTimeout(liveT); liveT = setTimeout(() => { live(f); [...lives.keys()].forEach(live); }, 400); });
// 저장하거나 비워서 칸이 바뀌면 알림도 함께 고친다
for (const k of ['click', 'submit']) document.addEventListener(k, () => { if (lives.size) setTimeout(() => [...lives.keys()].forEach(live), 60); });
$('wipe').onclick = () => {
  if (!confirm('이 브라우저에 저장된 나의 스타일, 노하우, 사건 방향, 이름, 사건 목록, 가린 번호와 이름 대조표를 모두 지울까요?\n대조표를 지우면 사건번호1이 어느 사건인지, 원고1-1이 누구인지 다시 알 수 없습니다.\n비밀번호로 잠근 백업이 있으면 그것으로만 되살릴 수 있습니다.\n내려받은 묶음(zip)은 지워지지 않습니다.')) return;
  cards = []; cases = []; style = {}; try { ['synced', 'gone', 'own', 'me', 'boss', 'ids', 'keep', 'drafts', 'words', 'people', 'casedir', 'before', 'notname', 'ledger', 'putdirs', 'named', 'points'].forEach(k => localStorage.removeItem('lawpack-' + k)); } catch {} people = []; ledger = []; pick(''); D.put('bkey').catch(() => {}).then(drawBack); $('me').value = $('boss').value = ''; drawIds(); keepDrafts([]); saveCards(); fill(); fillCase(); drawStyle(); drawCards(); drawCases();
};
$('pick').onchange = e => { addFiles([...e.target.files]); e.target.value = ''; };
$('allto').onchange = e => { const v = e.target.value; if (v) items.forEach(i => { if (!i.type) { i.type = v; i.hint = ''; } }); e.target.value = ''; draw(); };
$('allto').append(...Object.entries(C.TYPES).filter(([k]) => k !== 'digest' && k !== 'fix').map(([k, t]) => el('option', { value: k, textContent: t.name })));
const drop = $('drop'), fastB = $('fast');
const qds = [...document.querySelectorAll('.qd')], over = t => t.closest?.('#fast') || t.closest?.('.qd') || (step === 'in' ? $('t-drop') : drop);
addEventListener('dragover', e => { e.preventDefault(); const o = over(e.target); [drop, fastB, $('t-drop'), ...qds].forEach(d => d.classList.toggle('on', d === o)); });
addEventListener('dragleave', e => { if (!e.relatedTarget) [drop, fastB, $('t-drop'), ...qds].forEach(d => d.classList.remove('on')); });
addEventListener('drop', e => { e.preventDefault(); const o = over(e.target); [drop, fastB, $('t-drop'), ...qds].forEach(d => d.classList.remove('on')); if (o === fastB) return fastPut(e.dataTransfer.files); if (o.id === 't-drop' && $('v-draft').hidden && !$('one').closest('[hidden]')) return hold(e.dataTransfer.files); if (!$('v-draft').hidden) return takeDrafts([...e.dataTransfer.files]); if (!running) addFiles([...e.dataTransfer.files], step === 'in', o.dataset.kind || ''); });
$('go').onclick = () => run();
const exCheck = () => { $('again').hidden = running || !items.some(i => i.done && i.hits && i.key !== keyOf(i)); };
exIn.forEach(e => { e.oninput = () => { byTalk = false; exCheck(); }; });
$('exclear').onclick = () => { pick(''); $('exmiss').hidden = true; exCheck(); exIn[0].focus(); };
$('again').onclick = () => { $('again').hidden = true; if (!running) run(); };

/* ---------- 화면 이동과 보기 설정 ---------- */
// 고른 사건의 번호와 지위를 요청사항 및 소송 전략 칸에 미리 채운다
function fillFromRow() { const r = rowOf(caseName()); if (!r || editCase || $('c-name').value || cases.some(c => c.name === r.id)) drawPick(); else pickCase(r.id); }
function view(v) {
  if (v === 'case') fillFromRow();
  const s = v === 'in' || v === 'ref'; if (s && step !== v) { step = v; draw(); }
  document.querySelectorAll('.view').forEach(x => { x.hidden = x.id !== 'v-' + (s ? 'in' : v); });
  if (s) { document.querySelectorAll('.st').forEach(x => { x.hidden = x.dataset.s !== v; }); $('nextb').textContent = v === 'in' ? '다음: 하급심·자료집·책 넣기' : '다음: 방향과 요청사항 적기'; $('nextb').onclick = () => view(v === 'in' ? 'ref' : 'case'); }
  if (v === 'log') { drawLogs(); drawOld(); if (!cases.some(c => c.outcome)) $('g-box').open = true; } if (v === 'grow') drawGrow(); if (v === 'know') drawPull(); if (v === 'me') drawMe(); if (v === 'fix') drawFix(); if (v === 'pen') drawPen(); if (v === 'draft') drawDrafts(); if (v === 'blog') drawBlog();
  // 나를 쌓기: 비슷한 화면은 한 메뉴 안의 갈래로 묶고, 갈래 단추를 지금 화면으로 옮겨 온다
  const top = { know: 'style', fix: 'pen' }[v] || v, strip = document.querySelector(`.sub2:has([data-v=${v}])`);
  if (v === 'ref') drawLearn();
  if (strip) { const on = strip.contains(document.activeElement) && document.activeElement; $('v-' + v).querySelector('.lead').after(strip); if (on) on.focus({ preventScroll: true }); strip.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === v))); }
  document.querySelectorAll('nav [data-v]').forEach(b => { b.dataset.v === top ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); });
  if (v === 'claude') drawAsk();
  scrollTo(0, 0);
}
document.querySelectorAll('[data-v]').forEach(b => { b.onclick = () => { after = null; note(''); $('a-done').hidden = true; if (b.dataset.v === 'claude') { task = 'write'; noBlog(); } view(b.dataset.v); }; });
// 메뉴를 처음 열면 설명을 펼쳐 보이고, 접은 뒤에는 "설명 보기"로 다시 연다
document.querySelectorAll('.intro').forEach(x => {
  const k = x.dataset.i, h = x.parentElement.querySelector('h2'), b = el('button', { type: 'button', className: 'x how', textContent: '설명 보기' });
  const set = (open, mark) => { x.hidden = !open; b.hidden = open; if (mark) try { localStorage.setItem('lawpack-seen', JSON.stringify({ ...stored('seen', {}), [k]: !open })); } catch {} };
  h.append(b); b.onclick = () => set(true, true); x.querySelector('button').onclick = () => { set(false, true); b.focus(); }; set(!stored('seen', {})[k]);
});
function drawDirty() {
  let d = false; try { d = hasMine() ? localStorage.getItem('lawpack-own') !== ownKey(Object.fromEntries(ownFiles())) : false; } catch {}
  $('dirty').hidden = !d || running; $('go2').classList.toggle('hot', d && !running); $('runbox').hidden = !items.some(i => !i.type || !i.step || i.step === step); $('ncase').textContent = cases.length || ''; $('nblog').textContent = `${blogWeek().n}/2`; if (!$('v-blog').hidden) drawBlog(); meLine(); if (!$('v-me').hidden) drawMe(); $('nknow').textContent = myself().know || ''; if (!$('v-grow').hidden) drawGrow();
}
$('go2').onclick = () => run([]);
let after = null; // 저장이 끝나면 이어서 갈 곳
const look = () => { const t = stored('theme', 'light') === 'dark' ? 'dark' : 'light', z = stored('zoom', '1'); document.documentElement.dataset.theme = t; $('main').style.zoom = z; $('theme').value = t; $('zoom').value = z;
  for (const [k, d] of [['pal', 'bok'], ['plant', 'bamboo']]) {
    const bs = [...document.querySelectorAll(`button[data-${k}]`)], v0 = stored(k, d), v = bs.some(b => b.dataset[k] === v0) ? v0 : d; document.documentElement.dataset[k] = v;
    bs.forEach(b => { b.setAttribute('aria-pressed', String(b.dataset[k] === v)); b.onclick = () => { try { localStorage.setItem('lawpack-' + k, JSON.stringify(b.dataset[k])); } catch {} look(); }; });
  }
};
/* ---------- 블로그: 7일에 2편 쓰고 쌓기 ---------- */
const noBlog = () => { if ($('a-what').value.trim() === A.BLOG) $('a-what').value = ''; };
// 올린 날을 아는 글만 7일 안의 글로 센다. 예전 글을 한꺼번에 넣어도 이번에 쓴 것이 되지 않는다
function blogWeek() {
  const l = A.blogs(lib), from = new Date(); from.setDate(from.getDate() - 6); const a = K.iso(from), b = K.now(), ds = l.map(x => x.day).filter(d => d && d <= b).sort().reverse();
  return { l, n: ds.filter(d => d >= a).length, ds };
}
function drawBlog() {
  const { l, n, ds } = blogWeek(); $('b-week').textContent = `최근 7일: ${n}편 / 2편`; if (!$('b-day').value) $('b-day').value = K.now();
  let s = n ? '한 편 더 쓰면 됩니다.' : '최근 7일 동안 올린 글이 없습니다. 2편을 써 주세요.'; if (n > 1) { const d = new Date(ds[1] + 'T00:00'); d.setDate(d.getDate() + 7); s = `지켰습니다. 다음 글은 ${K.say(K.iso(d))}까지 올리면 이어집니다.`; } $('b-say').textContent = s;
  $('b-n').textContent = `${l.length}편${l.length < 3 ? ` (문체를 배우려면 ${3 - l.length}편 더 필요합니다)` : ''}`;
  $('b-list').replaceChildren(...(l.length ? l.slice(0, 20).map(x => el('li', {}, el('b', { textContent: x.title }), el('span', { className: 'sub', textContent: x.day ? ` ${x.day}` : ' 예전 글' }))) : [el('li', { className: 'sub', textContent: '아직 쌓은 글이 없습니다.' })]), l.length > 20 ? el('li', { className: 'sub', textContent: `그 밖에 ${l.length - 20}편` }) : '');
}
const toBlog = t => { task = t; resetMats(); $('a-case').value = ''; if (t === 'write') $('a-what').value = A.BLOG; $('a-done').hidden = true; view('claude'); };
$('b-go').onclick = () => { const t = $('b-topic').value.trim(); toBlog('write'); if (t) { pts.issue = t; document.querySelector('[data-p=issue]').value = t; keepPts(); picked = suggestNow(); drawMats(); drawPrompt(); } };
$('b-idea').onclick = () => toBlog('topics'); $('b-voice').onclick = () => toBlog('blogvoice');
$('b-add').onclick = async () => {
  const t = $('b-title').value.trim(), x = $('b-text').value.trim(), d = $('b-day').value, say = m => { $('b-msg').textContent = m; $('b-msg').hidden = !m; };
  if (!t || !x) { say('제목과 글을 모두 넣어 주세요.'); (t ? $('b-text') : $('b-title')).focus(); return; } if (d > K.now()) return say('올린 날이 오늘보다 뒤입니다.'); say('');
  const f = new File([`${t}\n${x}`], `블로그 ${t.replace(/[\\/:*?"<>|.]+/g, ' ').trim()}.txt`, { type: 'text/plain' }); if (d) dateOf.set(f, d);
  $('b-title').value = ''; $('b-text').value = ''; drawAd(); $('b-topic').value = ''; $('b-day').value = '';
  const all = stored('points', {}); delete all['|' + A.BLOG]; try { localStorage.setItem('lawpack-points', JSON.stringify(all)); } catch {} if (ptKey === '|' + A.BLOG) ptKey = '|';
  for (const k in pts) pts[k] = ''; document.querySelectorAll('#a-pts textarea').forEach(y => { y.value = ''; }); noBlog();
  await addFiles([f], true, '', { blog: true, posted: d });
};
// 올리기 전에 광고 규정에 걸릴 만한 말과 의뢰인을 알아볼 만한 말을 짚는다
function drawAd() {
  const t = `${$('b-title').value}\n${$('b-text').value}`, me = $('me').value.replace(/\s/g, ''), box = $('b-ad'); box.hidden = !$('b-text').value.trim(); if (box.hidden) return;
  const l = C.adWords(t).map(x => [x.why, x.ns]), who = [...new Set([...liveNames(t).filter(n => !me || !me.includes(n)), ...C.clues(t).map(x => x.n)])]; if (who.length) l.push(['의뢰인이나 다른 사람을 알아볼 수 있는 말', who]);
  if (me && !t.replace(/\s/g, '').includes(me)) l.push(['글에 내 이름이 없습니다', ['광고에는 변호사 이름을 밝혀야 합니다']]);
  box.className = l.length ? 'adbox need' : 'adbox good'; box.replaceChildren(l.length ? el('b', { textContent: '올리기 전에 다시 볼 곳' }) : '걸릴 만한 말을 찾지 못했습니다. 그래도 한 번 읽어 보고 올려 주세요.', ...(l.length ? [el('ul', {}, ...l.map(([w, ns]) => el('li', {}, `${w}: `, el('b', { textContent: ns.join(', ') }))))] : []));
}
for (const i of ['b-title', 'b-text']) $(i).addEventListener('input', () => { clearTimeout(adT); adT = setTimeout(drawAd, 300); }); let adT;
$('b-files').onchange = async e => { const l = [...e.target.files]; e.target.value = ''; if (l.length) await addFiles(l, true, '', { blog: true, skip: true }); };
/* ---------- 1인사무소 / 어쏘 버전 ---------- */
function setMode(m) {
  mode = m === 'asso' ? 'asso' : 'solo'; try { localStorage.setItem('lawpack-mode', JSON.stringify(mode)); } catch {}
  const as = mode === 'asso'; document.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
  $('ver').textContent = as ? '어쏘 버전' : '1인사무소 버전'; $('bossb').hidden = !as;
  $('l-boss').hidden = !as; $('l-decide').querySelector('span').textContent = '비교하고 정한 방향'; $('l-plan').querySelector('span').textContent = PLAN[mode]; $('c-plan').required = !as;
  if (!A.TASKS.some(t => t[0] === task && (!t[5] || t[5] === mode))) task = 'write';
  drawCases(); drawAsk();
}
document.querySelectorAll('[data-mode]').forEach(b => { b.onclick = () => setMode(b.dataset.mode); });

/* ---------- 풍경 소리 ---------- */
// 녹음 파일 없이 작은 청동 종의 배음을 그때그때 만들어 낸다
let au = null;
function chime(soft) {
  const b = $('bell'); b.classList.remove('ring'); void b.offsetWidth; b.classList.add('ring');
  if ($('chime').value === 'off') return;
  try {
    au ||= new AudioContext(); au.resume(); let t = au.currentTime + .05;
    const base = 1480 * (1 + Math.random() * .03);
    for (let n = 0; n < (soft ? 2 : 3); n++) {
      const v = (soft ? .035 : .07) * [1, .55, .35][n];
      [[1, 1, 3.4], [1.006, .6, 3], [2.74, .5, 1.7], [5.38, .22, .8], [8.9, .08, .35]].forEach(([r, g, d]) => {
        const o = au.createOscillator(), a = au.createGain(); o.frequency.value = base * r; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v * g, t + .004); a.gain.exponentialRampToValueAtTime(.00005, t + d);
        o.connect(a).connect(au.destination); o.start(t); o.stop(t + d);
      });
      t += .38 + Math.random() * .5;
    }
  } catch {}
}
$('bell').onclick = () => chime(); $('bell').addEventListener('animationend', e => { if (e.animationName === 'ring' && e.target.classList.contains('clap')) $('bell').classList.remove('ring'); });
$('chime').value = stored('chime', 'on'); $('chime').onchange = e => { try { localStorage.setItem('lawpack-chime', JSON.stringify(e.target.value)); } catch {} chime(); };
(function air() { setTimeout(() => { if ($('chime').value === 'air' && !document.hidden && au) chime(true); air(); }, 45000 + Math.random() * 60000); })();
for (const k of ['theme', 'zoom']) $(k).onchange = e => { try { localStorage.setItem('lawpack-' + k, JSON.stringify(e.target.value)); } catch {} look(); };

/* ---------- AI에 묻기 ---------- */
let task = 'write', picked = new Set();
// 내가 직접 넣거나 뺀 자료. 사건이나 서면 종류를 바꿔도 남긴다
let matKey = '', matCase = '';
const onMats = new Set(), offMats = new Set(), resetMats = () => { onMats.clear(); offMats.clear(); }, suggestNow = () => A.suggest(lib, task, $('a-case').value, mode, $('a-what').value.trim(), task === 'write' ? `${A.POINTS.map(([k]) => pts[k] || '').join('\n')}\n${$('a-words').value}` : $('a-words').value);
// 주요 내용을 적고 나면 그 말과 겹치는 책·노트·판결을 더한다. 내가 뺀 자료는 다시 넣지 않는다
function pickMats() {
  const key = `${task}|${blogNow()}`, c = $('a-case').value; if (key !== matKey) resetMats(); matKey = key;
  // 사건을 바꾸면 다른 사건의 기록·상대방 서면·증거·판결문은 뺀다. 두 사건의 사실이 한 프롬프트에 섞이면 안 된다
  if (c !== matCase) for (const [k, g] of A.groups(lib)) if (k !== c) for (const p of g.paths) if (k === matCase || p[0] !== '7') onMats.delete(p); matCase = c;
  picked = suggestNow(); for (const p of onMats) if (lib[p]) picked.add(p); else onMats.delete(p); for (const p of offMats) picked.delete(p);
}
function drawKept() {
  const n = onMats.size, m = [...offMats].filter(p => lib[p]).length, x = $('a-kept'); x.hidden = !(n || m);
  x.replaceChildren(`직접 ${[n && `넣은 자료 ${n}개`, m && `뺀 자료 ${m}개`].filter(Boolean).join(', ')}는 사건이나 서면 종류를 바꿔도 그대로 둡니다. `, el('button', { type: 'button', className: 'link', textContent: '처음대로', onclick: () => { resetMats(); picked = suggestNow(); drawMats(); drawPrompt(); } }));
}
function moreMats() { if (task !== 'write') return; let n = 0; for (const x of suggestNow()) if (!picked.has(x) && !offMats.has(x)) { picked.add(x); n++; } if (n) { drawMats(); drawPrompt(); } }
// 답을 받은 뒤 남기러 갈 곳: [안내, 단추, 화면, 칸]
const TOSAVE = {
  grow: ['AI의 답을 복사해 "내 강점 찾기"에 남기면, 다음에 물을 때 그때와 견주어 봅니다.', '강점으로 남기러 가기', 'grow', 'gtext'],
  think: ['답에서 "맞아, 나는 이렇게 하지" 싶은 것은 노하우로 남기세요. 또 하나의 나가 그만큼 자랍니다.', '노하우로 남기러 가기', 'know', 'k-how'],
  learn: ['AI가 뽑은 것 가운데 정말 내 방법인 것만 골라 노하우로 남기세요.', '노하우로 남기러 가기', 'know', 'k-how'],
  why: ['AI가 찾은 이유에서 내가 보기에 맞는 것만 골라 사건 기록에 적으세요.', '끝난 사건 기록에 적으러 가기', 'log'],
};
const blogNow = () => task === 'write' && $('a-what').value.trim() === A.BLOG;
function drawAsk(keep) {
  drawLearn();
  const H = { think: ['또 하나의 나에게 묻기', '쌓아 둔 지식과 노하우, 겪은 사건을 묶어 나처럼 판단해 달라고 합니다.', 'me'], grow: ['강점과 넓혀 갈 방향 묻기', '겪은 사건과 적어 둔 글을 묶어 내 강점을 찾아 달라고 합니다.', 'grow'], blogvoice: ['블로그 문체 배우기', '쌓은 블로그 글에서 내 글버릇을 찾아 달라고 합니다.', 'blog'], topics: ['블로그 글감 찾기', '내 노하우와 겪은 사건에서 쓸 만한 주제를 찾아 달라고 합니다.', 'blog'], why: ['이긴 이유·진 이유 찾기', '판결문과 내 서면을 맞춰 보고 이유를 찾아 달라고 합니다.', 'log'], learn: ['노하우 뽑기', '한 사건의 서면과 판결문에서 다음에도 쓸 내 방법을 뽑아 달라고 합니다.', 'style'], book: ['책·자료집 학습하기', '정해 둔 방향대로 학습 노트를 만들어 달라고 합니다.', 'ref'], write: blogNow() && ['블로그 글쓰기', '주제와 전달할 정보를 적으면 내 블로그 문체로 쓰게 합니다. 다 쓴 글은 "블로그 쓰기"에 붙여 넣어 쌓으세요.', 'blog'] }[task], V = $('v-claude');
  V.querySelector('h2').firstChild.textContent = H ? H[0] : '내 문체로 쓰기'; V.querySelector('.lead').textContent = H ? H[1] : '주요 내용을 내가 적으면 그것으로 프롬프트를 만듭니다. 복사해서 쓰는 AI에 붙여 넣으세요.'; V.classList.toggle('mine', !!H && H[2] !== 'blog'); V.classList.toggle('blogging', H?.[2] === 'blog'); V.classList.toggle('only', !!H);
  if (!V.hidden) document.querySelectorAll('nav [data-v]').forEach(b => { b.dataset.v === (H ? H[2] : 'claude') ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); });
  const has = Object.keys(lib).some(p => /^[0-9A-D]_|^00_나의/.test(p)); $('a-empty').hidden = has; $('a-body').hidden = !has && task !== 'write'; if (!has && task !== 'write') return;
  const gs = A.groups(lib), cur = $('a-case').value;
  $('a-case').replaceChildren(el('option', { value: '', textContent: '사건을 고르지 않음' }), ...[...gs].map(([k, g]) => el('option', { value: k, textContent: g.kind ? `[${g.kind}] ${k}` : k }))); const live = cases.filter(c => !c.outcome && c.done !== 'yes' && gs.has(c.name)); $('a-case').value = gs.has(cur) ? cur : task === 'write' && live.length === 1 ? live[0].name : '';
  const card = ([k, t, d]) => el('button', { type: 'button', className: 'task', ariaPressed: String(task === k), onclick: () => { task = k; if (k === 'write') noBlog(); drawAsk(); } }, el('b', { textContent: t }), el('span', { textContent: d }));
  $('a-tasks').replaceChildren(...A.GROUPS.map(([h, ks]) => [h, ks.map(k => A.TASKS.find(x => x[0] === k)).filter(x => !x[5] || x[5] === mode)]).filter(x => x[1].length).map(([h, ts]) => el('div', { className: 'tg' }, el('h3', { textContent: h }), ...ts.map(card))));
  const w = task === 'write', g = gs.get($('a-case').value), now = A.TASKS.find(x => x[0] === task)[1];
  ['a-whatb', 'a-check', 'a-ptsb'].forEach(i => { $(i).hidden = !w || i !== 'a-ptsb' && blogNow(); }); document.querySelectorAll('#a-pts [data-p]').forEach(x => { x.parentNode.hidden = blogNow() && !A.BLOGPTS.some(([k]) => k === x.dataset.p); }); for (const [k, t, q, ph] of blogNow() ? A.BLOGPTS : A.POINTS) { const x = document.querySelector(`#a-pts [data-p=${k}]`); x.placeholder = ph; x.parentNode.querySelector('b').textContent = t; x.parentNode.querySelector('.sub').textContent = ` ${q}`; $('a-pts').append(x.parentNode); } $('a-ptsh').textContent = blogNow() ? '적은 것만 들어갑니다. 핵심 주제와 전달할 정보만 적어도 됩니다.' : '적은 것만 들어갑니다. 쟁점과 우리 주장만 적어도 됩니다. "요청사항 및 소송 전략"에 적은 것은 저절로 들어갑니다.'; $('a-words').hidden = $('a-wordsl').hidden = blogNow(); setRole(role); $('a-wordsl').textContent = w ? '그 밖에 덧붙일 말' : '덧붙일 말'; const me1 = TOSAVE[task]; $('a-self').hidden = !me1; if (me1) { $('a-selft').textContent = me1[0]; $('a-tome').textContent = me1[1]; } $('a-other').open = !w && !H || $('a-other').open && !!keep; $('a-now').textContent = w ? '다른 일 시키기 (상대방 반박, 방향 비교, 직접 묻기 등)' : `지금 고른 일: ${now}`; $('a-old').hidden = wordsSaved();
  if (w) $('a-chips').replaceChildren(...[...(A.BRIEFS[g?.kind] || ['준비서면', '답변서', '소장', '의견서', '내용증명'])].map(t => el('button', { type: 'button', textContent: t, ariaPressed: String($('a-what').value.trim() === t), onclick: () => { $('a-what').value = t; $('a-done').hidden = true; drawAsk(); } })));
  if (w) loadPts(); if (!keep) pickMats();
  const tip = task === 'voice' || task === 'form'; $('a-tip').hidden = !tip; $('a-tipboss').hidden = task !== 'form'; if (tip) $('a-count').textContent = countText(task === 'form' ? 'A_' : '7_');
  $('a-book').hidden = task !== 'book' && task !== 'form'; $('a-caseb').hidden = task === 'book' || task === 'topics' || task === 'blogvoice' || blogNow(); drawMats(); drawPrompt();
}
// 자료집과 책을 얼마나 배웠는지
function drawLearn() {
  const bs = A.progress(lib); 
  $('learnlist').replaceChildren(...(bs.length ? [] : [el('p', { className: 'sub', textContent: '아직 저장한 책이나 자료집이 없습니다. 위에 넣고 저장하면 여기에 학습 버튼이 생깁니다.' })]), ...bs.map(b => el('div', { className: 'learn' }, el('span', {}, el('b', { textContent: b.name }), ` ${b.total}부분 중 ${b.done}부분 학습`),
    b.next ? el('button', { type: 'button', className: 'x', textContent: b.done ? '이어서 학습시키기' : '학습시키기', onclick: () => { task = 'book'; view('claude'); picked = new Set([b.next]); drawMats(); drawPrompt(); } }) : el('span', { className: 'good', style: 'flex:none', textContent: '모두 배웠습니다' }))));
}
// 문체를 배우기에 서면이 충분한지 알려 준다
function countText(dir) {
  const ks = A.briefKinds(lib, dir); if (!ks.length) return '아직 저장한 서면이 없습니다. 같은 종류로 3건 이상 넣어 주세요.';
  const [k, { n }] = ks[0], all = ks.map(([t, o]) => `${t} ${o.n}건`).join(', ');
  return `모은 서면: ${all}. ` + (n < 3 ? `문체로 보려면 ${k} ${3 - n}건이 더 필요합니다.` : n < 5 ? `시작할 수 있습니다. ${k} ${5 - n}건을 더 넣으면 좋습니다.` : `${k} 문체를 배우기에 충분합니다.`);
}
function drawMats() {
  drawKept();
  const q = $('a-find').value.trim(), names = { 0: '나의 스타일·노하우', 9: '학습 노트', A: '대표님이 쓴 서면', B: '초안을 고친 기록', 6: '진행 사건', 7: '내가 쓴 서면', L: '내가 쓴 블로그 글', 8: '상대방이 쓴 서면', C: '증거', 3: '내가 받은 판결문', 4: '다른 데서 얻은 판결문', 2: '배운 것', 5: '변시·시험 공부 자료', D: task === 'book' ? '법률자료집에서 배울 부분 (한 번에 한두 장씩)' : '법률자료집', 1: task === 'book' ? '책에서 배울 부분 (한 번에 한두 장씩)' : '책 원문 (필요할 때만 고르세요)' };
  const all = Object.keys(lib).filter(p => /^[0-9A-D]_.+\/|^00_나의/.test(p) && (!q || (p + lib[p]).includes(q)));
  $('a-mats').replaceChildren(...(task === 'book' ? ['D', '1', '9'] : ['0', 'B', '6', 'A', '7', 'L', '8', 'C', '3', '4', '9', 'D', '2', '5', '1']).map(n => {
    const ps = all.filter(p => p[0] === '7' ? n === (A.isBlog(lib, p) ? 'L' : '7') : p[0] === n).sort(); if (!ps.length) return '';
    const on = ps.filter(p => picked.has(p)).length;
    return el('details', { className: 'mk', open: on > 0 || !!q }, el('summary', { textContent: `${names[n]} ${on}/${ps.length}` }), ...ps.slice(0, 200).map(p => {
      const m = C.parseMeta(lib[p]), t = p === C.STYLE_FILE ? '나의 스타일' : p.replace(/^[^/]+\//, '').replace(/\.md$/, '').replace(/\/\d{3}_/, ' › ').replace(/^\d{3}_/, '');
      return el('label', { className: 'chk' }, el('input', { type: 'checkbox', checked: picked.has(p), onchange: e => { const on = e.target.checked; picked[on ? 'add' : 'delete'](p); if (!(on ? offMats : onMats).delete(p)) (on ? onMats : offMats).add(p); drawKept(); drawPrompt(); } }), el('span', {}, t, m['쓰는 때'] ? el('span', { className: 'sub', textContent: ` · ${m['쓰는 때']}` }) : ''));
    }));
  }));
}
// 무엇이 묶이고 무엇이 빠졌는지 보여 준다
function drawCheck() {
  const ps = [...picked], n = re => ps.filter(p => re.test(p)).length, cf = ps.find(p => p[0] === '6'), c = cf ? C.parseCase(lib[cf], cf) : {}, g = A.groups(lib).get($('a-case').value), opp = ps.filter(p => p[0] === '8').length;
  const row = (ok, t, v, none) => el('li', {}, el('b', { textContent: ok ? '✓' : '–' }), el('span', {}, t, ' ', ok ? '' : el('button', { type: 'button', className: 'link', textContent: none, onclick: () => view(v) })));
  $('a-check').replaceChildren(row(!!(c.decide || c.boss || c.plan), '진행 방향', 'case', '적으러 가기'), row(!!c.stress, '의뢰인 요청사항', 'case', '적으러 가기'),
    row(opp > 0, opp ? `상대방 서면 ${opp}개` : '상대방 서면 없음', 'in', '넣으러 가기'), row(n(/^C_/) > 0, n(/^C_/) ? `증거 ${n(/^C_/)}개` : '증거 없음', 'in', '넣으러 가기'), row(n(/^[1249D]_/) > 0, n(/^[1249D]_/) ? `하급심·자료집·책·메모 ${n(/^[1249D]_/)}개 (사건 내용과 겹치는 것)` : '하급심·자료집·책 없음', 'ref', '넣으러 가기'),
    row(n(/^7_/) > 0, n(/^7_/) ? `내 서면 ${n(/^7_/)}개 (문체와 틀)` : '내 서면 없음', 'in', '넣으러 가기'),
    ((t, old) => row(!!(t || old), t || old ? `쌓아 둔 나: ${[t, old && `지난 사건에서 이기고 진 이유 ${old}건`].filter(Boolean).join(', ')}` : '쌓아 둔 노하우 없음', 'me', '쌓으러 가기'))([n(/^00_나의/) && '스타일', n(/^0_/) && `노하우 ${n(/^0_/)}개`, n(/^B_/) && `고친 기록 ${n(/^B_/)}건`].filter(Boolean).join(', '), ps.filter(p => p[0] === '6' && p !== cf).length));
}
// 주요 내용은 사건과 서면 종류마다 따로 이 PC의 브라우저에 둔다
let role = 'write', ptKey = '|'; const pts = {}, keyNow = () => `${$('a-case').value}|${$('a-what').value.trim()}`;
$('a-pts').append(...A.POINTS.map(([k, t, q, ph]) => { const x = el('textarea', { rows: 2, placeholder: ph, oninput: () => { pts[k] = x.value; keepPts(); $('a-done').hidden = true; drawPrompt(); }, onchange: moreMats }); x.dataset.p = k; return el('label', {}, el('b', { textContent: t }), el('span', { className: 'sub', textContent: ` ${q}` }), x); }));
const wrote = () => A.POINTS.some(([k]) => pts[k]?.trim());
function keepPts() { const all = stored('points', {}); delete all[ptKey]; if (wrote()) all[ptKey] = { ...pts }; try { localStorage.setItem('lawpack-points', JSON.stringify(Object.fromEntries(Object.entries(all).slice(-60)))); } catch {} }
// "요청사항 및 소송 전략"에 적어 둔 것으로 빈칸을 먼저 채운다. 여기서 고쳐도 사건 기록은 바뀌지 않는다
let pre = {};
function preNow() {
  const f = blogNow() ? null : A.groups(lib).get($('a-case').value)?.paths.find(p => p[0] === '6'), c = f ? C.parseCase(lib[f], f) : null; if (!c) return {};
  const v = { issue: c.issue, end: c.decide?.trim() ? c.decide : mode === 'asso' && c.boss?.trim() ? c.boss : c.plan, known: c.known, facts: c.facts, weak: c.counter }; return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, (x || '').trim()]).filter(x => x[1]));
}
function loadPts() {
  const k = keyNow(), now = preNow(), old = pre, asIs = p => (pts[p] || '') === (old[p] || ''); if (k === ptKey && JSON.stringify(now) === JSON.stringify(old)) return;
  const all = stored('points', {}), half = ptKey.startsWith('|') || ptKey.endsWith('|'), same = k === ptKey, oneCase = k.split('|')[0] === ptKey.split('|')[0]; pre = now;
  const typed = A.POINTS.some(([p]) => pts[p]?.trim() && !asIs(p));
  // 사건이나 서면 종류를 고르기 전에 적은 글은 고른 뒤에도 이어 간다. 다른 사건을 고르고 적은 글은 따라가지 않는다
  const carry = !same && half && typed && (oneCase || ptKey.startsWith('|')) && !all[k] && ![k, ptKey].some(x => x.endsWith(A.BLOG)); if (carry) { delete all[ptKey]; try { localStorage.setItem('lawpack-points', JSON.stringify(all)); } catch {} }
  for (const [p] of A.POINTS) pts[p] = same || carry ? asIs(p) || !oneCase && !pts[p]?.trim() ? now[p] || '' : pts[p] : all[k] ? all[k][p] || '' : now[p] || '';
  ptKey = k; if (carry) keepPts(); document.querySelectorAll('#a-pts textarea').forEach(x => { x.value = pts[x.dataset.p] || ''; });
}
const drawPre = () => { $('a-pre3').hidden = blogNow() || !Object.keys(pre).some(p => pts[p] === pre[p]); };
const setRole = r => { role = r = blogNow() ? 'write' : r; const w = task === 'write', c = w && r === 'check'; document.querySelectorAll('#a-role button').forEach(b => { b.hidden = b.dataset.role === r; }); $('a-role').hidden = !w || blogNow(); $('a-rolet').textContent = c ? '지금은 빈틈 점검 프롬프트입니다. 서면은 쓰지 않습니다.' : '쓰기 전에 빈틈과 예상 반박부터 물어볼 수도 있습니다.'; $('a-copy').textContent = c ? '점검 프롬프트 복사하기' : '프롬프트 복사하기'; $('a-back').hidden = !w || r === 'check' || blogNow(); $('a-next').hidden = !w || r !== 'check'; };
document.querySelectorAll('#a-role button').forEach(b => { b.onclick = () => { setRole(b.dataset.role); $('a-done').hidden = true; drawPrompt(); }; });
$('a-towrite').onclick = () => { setRole('write'); $('a-done').hidden = true; drawPrompt(); $('a-ptsb').scrollIntoView({ block: 'start' }); };
// 직접 적은 글을 가려서 돌려준다
function safeWords() {
  // 직접 적은 말에도 아는 이름과 번호가 있으면 가린다
  const ns = new Map(items.filter(i => i.names).flatMap(i => [...i.names.keys()]).concat([...more]).filter(n => n.length > 2 && !C.isId(n)).map(n => [n, '[이름 가림]']));
  for (const r of ledger) for (const n of G.people(r)) if (n.length > 2) ns.set(n, '[이름 가림]'); // 사건 목록에만 적어 둔 이름도 가린다
  const g = $('a-case').value, t = tabBy(groupKey(g), g) || (A.groups(lib).get(g)?.paths || []).map(p => tabOfMeta(C.parseMeta(lib[p]))).find(Boolean), row = rowOf(g), who = row && N.parties(row, t), known = new Map([...(who ? [who.us, who.them].flatMap(w => w.real.map((n, i) => [n, w.mask[i] || '[이름 가림]'])) : []), ...(t ? P.seeds(t) : [])]), f = known.size ? C.makeNameMasker(known) : x => x;
  const hide = C.makeMasker(ns), safe = x => hideIds(hide(f(x)));
  return { words: blogNow() ? '' : safe($('a-words').value), // 블로그는 '기타 참고사항' 칸을 쓴다
     what: safe($('a-what').value.trim()), pts: safe(A.points(pts, blogNow())), g };
}
// 마지막 문: 프롬프트 전체를 한 번 더 훑어, 이 PC가 아는 실명과 번호가 남았으면 가린다
let swept = [];
function sweep(t) {
  const names = new Map(); for (const n of [...ledger.flatMap(G.people), ...people.flatMap(t => [...P.seeds(t)].map(x => x[0]))]) if (n.length > 2 && !C.isId(n) && !nounOrWord(n)) names.set(n, '[이름 가림]');
  swept = []; const put = (re, to) => { t = t.replace(re, m => { swept.push(m); return to; }); };
  if (names.size) { const b = C.makeNameMasker(names)(t); if (b !== t) { for (const n of names.keys()) if (t.includes(n)) swept.push(n); t = b; } }
  for (const no of ledger.flatMap(G.nos)) if (no.length > 5) put(new RegExp([...no].map(c => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s*') + '(?!\\d)', 'g'), '[사건번호 가림]');
  put(/(?<!\d)\d{6}\s*[-–]\s*[1-8]\d{6}(?!\d)/g, '[주민번호 가림]'); put(/(?<!\d)01[016-9][\s.-]?\d{3,4}[\s.-]?\d{4}(?!\d)/g, '[전화 가림]'); put(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[이메일 가림]');
  return t;
}
const promptText = () => { const w = safeWords(); return sweep(A.build(lib, task, picked, w.words, mode, hideIds, w.what, w.g, w.pts, role)); };
// 복사하기 전에 빠진 것을 알려 준다. 막지는 않는다. [급한 정도, 말, 갈 곳]
function preCheck(text, warn) {
  const has = k => !!pts[k]?.trim(), ps = [...picked], n = re => ps.filter(p => re.test(p)).length, out = [], w = task === 'write', at = k => () => document.querySelector(`[data-p=${k}]`).focus();
  if (warn.length) out.push(['bad', `실명일 수 있는 말: ${warn.join(', ')}`]);
  if (swept.length) out.push(['ok', `남아 있던 이름·번호 ${new Set(swept).size}개를 마지막에 더 가렸습니다`]);
  if (blogNow()) {
    if (!has('issue')) out.push(['', '핵심 주제가 비었습니다', at('issue')]);
    if (!has('end')) out.push(['', '전달할 정보가 비었습니다. 어디서나 볼 수 있는 글이 되기 쉽습니다', at('end')]);
    if (!has('why')) out.push(['', '쓸 경험이 비었습니다. 한 줄만 적어도 내 글다워집니다', at('why')]);
    const k = [...picked].filter(p => A.isBlog(lib, p)).length; if (k < 3) out.push(['', `본보기가 될 내 블로그 글이 ${k}편입니다. 3편은 있어야 내 문체에 가까워집니다`]);
  } else if (w) {
    if (!has('issue')) out.push(['', '쟁점이 비었습니다. AI가 쟁점을 짐작합니다', at('issue')]);
    if (!has('end')) out.push(['', '우리 주장이 비었습니다. AI가 주장을 정하게 됩니다', at('end')]);
    if (!has('known') && !has('facts')) out.push(['', '사실관계가 비었습니다. 확인된 것과 아직 예측인 것을 나눠 적으면 AI가 함부로 단정하지 않습니다', at('known')]);
    if (!has('why')) out.push(['', '근거와 증거가 비었습니다', at('why')]);
    else if (!/[갑을병]\s?(?:제\s?)?\d|[갑을]호증|증거|증인|녹취|영수증|내역|계약서|진술|사진|문자|카톡|기록|확인서|진단서|등기|감정|판결/.test(pts.why)) out.push(['', '근거에 증거가 안 보입니다. 무엇으로 증명하는지 적으면 답이 단단해집니다', at('why')]);
    if (!has('weak')) out.push(['', role === 'check' ? '약점과 예상 반박을 적으면 그곳부터 점검합니다' : '약점과 예상 반박이 비었습니다. 상대방 반박에 대비하지 못합니다', at('weak')]);
    if (role === 'write' && n(/^7_/) < 3) out.push(['', `문체 본보기가 될 내 서면이 ${n(/^7_/)}개입니다. 3개는 있어야 내 문체에 가까워집니다`]);
  } else if (task === 'free' && !$('a-words').value.trim()) out.push(['', '물을 말이 비었습니다', () => $('a-words').focus()]);
  { const k = [...new Set(C.clues([blogNow() ? '' : $('a-words').value, task === 'write' ? A.points(pts) : ''].join('\n')).map(x => x.n))]; if (k.length) { const s = `이름이 없어도 누구인지 짐작될 수 있는 말: ${k.slice(0, 6).join(', ')}. 두루뭉술하게 바꿔 적으세요`; out.push(['', s]); $('a-warn').textContent += `${$('a-warn').hidden ? '' : ' / '}${s}`; $('a-warn').hidden = false; } }
  if (text.length > 120000) out.push(['', '자료가 아주 깁니다. 꼭 필요한 것만 남기면 답이 더 정확합니다']);
  const todo = out.filter(x => x[0] !== 'ok').length;
  $('a-pre').replaceChildren(el('p', { className: 'lab', textContent: todo ? `점검: 살펴볼 것 ${todo}가지` : '점검: 빠진 것이 없습니다' }), el('ul', { className: 'check' }, ...out.map(([k, t, go]) => el('li', { className: k === 'bad' ? 'need' : '' }, el('b', { textContent: k === 'ok' ? '✓' : k === 'bad' ? '!' : '–' }), el('span', {}, t, ' ', go ? el('button', { type: 'button', className: 'link', textContent: '적기', onclick: go }) : '')))));
  $('a-pre').querySelector('ul').hidden = !out.length;
}
function drawPrompt() {
  if (task === 'write') { loadPts(); drawPre(); drawCheck(); }
  const t = promptText(); $('a-out').value = t; const big = t.length > 120000;
  $('a-size').textContent = `자료 ${picked.size}개 · ${t.length.toLocaleString()}자${big ? ' · 아주 깁니다. 꼭 필요한 자료만 남기면 답이 더 정확합니다.' : t.length > LONG ? ' · 길어서 파일(md)로 전달합니다.' : ''}`; $('a-go').textContent = t.length > LONG ? '파일로 받고 클로드 열기' : '복사하고 클로드 열기'; $('a-size').className = big ? 'need' : 'sub';
  const sw = safeWords(), wt = [sw.words, task === 'write' ? sw.pts.replace(/^## .*$/gm, '') : ''].join('\n').replace(/\[[^\]]*가림\]/g, ''), ns = [...new Set([...liveNames(wt), ...ledger.flatMap(G.people).filter(n => n.length === 2 && new RegExp(`(?<![가-힣])${n}`).test(wt))])]; $('a-warn').hidden = !ns.length; $('a-warn').textContent = ns.length ? `실명이면 별칭으로 바꿔 주세요: ${ns.join(', ')}` : '';
  preCheck(t, ns);
}
// 서면 종류와 사건을 골랐는지 보고, 사건 기록에 남긴다
const ready = () => {
  if (task !== 'write') return true; const miss = blogNow() ? (pts.issue?.trim() ? '' : '무엇에 대해 쓸지 주제를 먼저 적어 주세요.') : !$('a-case').value && A.groups(lib).size ? '사건을 먼저 골라 주세요.' : !$('a-what').value.trim() ? '어떤 서면인지 골라 주세요.' : role === 'check' && !pts.issue?.trim() && !pts.end?.trim() ? '점검받을 내 판단이 없습니다. 쟁점이나 우리 주장을 먼저 적어 주세요.' : '';
  $('a-done').hidden = !miss; $('a-done').textContent = miss; if (miss) return false;
  logTo(`${$('a-what').value.trim()} ${role === 'check' ? '내 판단을 AI로 점검함' : '초안을 AI에 시킴'} (자료 ${picked.size}개)${pts.end?.trim() ? `. 우리 주장: ${short(pts.end)}` : ''}`); return true;
};
const logTo = t => { const cf = [...picked].find(p => p[0] === '6'), c = cf && cases.find(x => x.id === C.parseMeta(lib[cf])['번호']); if (c) { addLog(c, t); saveCards(); } };
$('a-what').oninput = () => { document.querySelectorAll('#a-chips button').forEach(b => b.setAttribute('aria-pressed', String(b.textContent === $('a-what').value.trim()))); drawPrompt(); }; $('a-what').onchange = () => drawAsk();
/* ---------- 고친 습관 ---------- */
// 초안은 가린 글 그대로 이 브라우저와 저장 폴더의 "초안보관"에 둔다. 새것이 앞에 온다
let myDrafts = stored('drafts', []).map(d => ({ no: 1, ...d }));
const keepDrafts = l => { myDrafts = l; for (let n = 60; n > 0; n = n >> 1) try { localStorage.setItem('lawpack-drafts', JSON.stringify(l.slice(0, n))); return; } catch {} };
const draftName = d => `${d.date} ${d.what.replace(/[\\/:*?"<>|]/g, ' ')}_초안${d.no}`, draftKey = d => [d.name, d.what, d.date, d.no].join('|');
// 사건 폴더 이름은 비식별문서와 똑같이 쓴다
const caseDir = n => { const c = cases.find(x => x.name === n), g = A.groups(lib).get(n); return !n ? '그 밖/사건 미정' : G.isTalk(n) ? `${T.TALK}/${n}` : { ...stored('casedir', {}), ...docDirs }[n] || `${(C.KINDS[rowOf(n)?.kind || c?.kind || g?.kind] || C.KINDS['그 밖']).dir}/${C.safe(n, 50)}`; };
const draftFile = d => `${KEEP}/${caseDir(d.name)}/${draftName(d)}.md`;
const draftMd = d => `---\n사건: ${d.name}\n서면 종류: ${d.what}\n날짜: ${d.date}\n차례: ${d.no}\n---\n\n${d.text}\n`;
async function syncDrafts() {
  const files = await D.readMd(folder, KEEP), got = Object.values(files).map(t => { const m = C.parseMeta(t); return m['날짜'] && { what: m['서면 종류'] || '서면', name: m['사건'] || '', date: m['날짜'], no: +m['차례'] || 1, text: t.replace(/^---[\s\S]*?\n---\s*/, '').trim() }; }).filter(Boolean), have = new Set(got.map(draftKey));
  const lost = myDrafts.filter(d => !have.has(draftKey(d))); for (const d of lost) try { await D.write(folder, draftFile(d), draftMd(d)); } catch (e) { console.error(e); }
  keepDrafts([...got, ...lost].sort((a, b) => b.date.localeCompare(a.date) || b.no - a.no)); drawDrafts();
}
// 이 화면에서 바로 복사하는 프롬프트. 4번에서 고르던 사건과 자료는 건드리지 않는다
const askText = (t, paths) => paths.size ? sweep(A.build(lib, t, paths, '', mode, hideIds)) : '', fixPaths = () => Object.keys(lib).some(p => p.startsWith('B_')) ? A.suggest(lib, 'habit', '', mode) : new Set();
const say4 = (id, t, bad) => { $(id).hidden = !t; $(id).className = bad ? 'need' : 'good'; $(id).textContent = t; };
async function copyAsk(out, done, none) { const t = $(out).value; if (!t) return say4(done, none, true); try { await navigator.clipboard.writeText(t); } catch { $(out).closest('details').open = true; $(out).select(); document.execCommand('copy'); } say4(done, `복사했습니다. AI 대화창에 붙여 넣으세요. (Ctrl+V)${t.length > LONG ? ' 길어서 잘 안 들어가면 "파일로 받기"를 쓰세요.' : ''}`); }
async function fileAsk(out, done, name, none) { const t = $(out).value; if (!t) return say4(done, none, true); const at = await deliver(`${SEND}/${today()} ${name}.md`, new Blob([t], { type: 'text/markdown' })); try { await navigator.clipboard.writeText(SAYFILE); } catch {} say4(done, `파일을 만들었습니다: ${at}. AI 창에 이 파일을 끌어다 놓고 붙여 넣기(Ctrl+V)를 한 뒤 보내세요. 부탁하는 말은 이미 복사해 두었습니다.`); }
// 저장된 지침은 그 자리에서 고칠 수 있다
const learned = (k, t) => style[k]?.trim() ? el('div', {}, el('h3', { textContent: t }), el('label', { className: 'sub' }, '직접 고쳐도 됩니다', el('textarea', { rows: Math.min(18, style[k].split('\n').length + 2), value: style[k], oninput: e => { style[k] = e.target.value; saveCards(); drawDirty(); } }))) : '';
/* ---------- 내 문체 익히기 ---------- */
let penKind = '', penOff = null; // 직접 고르기 전에는 가장 최근 다섯 건이다
const penDocs = ps => { const m = new Map(); for (const p of ps) { const x = C.parseMeta(lib[p]), id = x['자료번호'] || p; m.has(id) ? m.get(id).ps.push(p) : m.set(id, { ps: [p], t: [x['사건 묶음'], x['서면'] || x['유형'] || x['서면 종류']].filter(Boolean).join(' · ') || p.split('/').pop().replace(/\.md$/, ''), d: x['작성일'] || '' }); } return [...m].reverse(); };
function drawPen() {
  const ks = A.briefKinds(lib, '7_').filter(([k]) => k !== A.BLOG); if (!ks.some(([k]) => k === penKind)) { penKind = ks[0]?.[0] || ''; penOff = null; }
  $('n-kinds').replaceChildren(...ks.map(x => el('button', { type: 'button', textContent: `${x[0]} ${x[1].n}건`, ariaPressed: String(x[0] === penKind), onclick: () => { penKind = x[0]; penOff = null; say4('n-done', ''); drawPen(); } })));
  const k = ks.find(([t]) => t === penKind), ds = k ? penDocs(k[1].paths) : [], off = penOff || new Set(ds.slice(5).map(x => x[0])), on = ds.filter(([id]) => !off.has(id)), n = on.length;
  $('n-count').textContent = !k ? '아직 저장한 내 서면이 없습니다. 같은 종류로 3건 이상 넣어 주세요.' : `${penKind} ${n}건을 골랐습니다. ${n < 3 ? `3건은 있어야 문체를 믿을 만하게 찾습니다.` : n < 5 ? '시작할 수 있습니다. 5건이면 더 좋습니다.' : '충분합니다.'}`;
  $('n-list').replaceChildren(...ds.map(([id, d]) => el('label', { className: 'chk' }, el('input', { type: 'checkbox', checked: !off.has(id), onchange: e => { penOff = off; e.target.checked ? off.delete(id) : off.add(id); drawPen(); const b = [...$('n-list').querySelectorAll('input')][ds.findIndex(x => x[0] === id)]; b?.focus(); } }), el('span', { textContent: d.t + (d.d && !d.t.includes(d.d) ? ` (${d.d})` : '') }))));
  $('n-dir').hidden = !k || !folder; $('n-dir').textContent = `가린 사본은 저장 폴더의 "${T.STYLE} > ${penKind}"에 저절로 모입니다. 새 서면은 아래 "내 서면 더 넣기"로 넣어 주세요.`;
  $('n-out').value = n ? askText('voice', new Set([...(lib[C.STYLE_FILE] ? [C.STYLE_FILE] : []), ...on.flatMap(([, d]) => d.ps)])) : '';
  $('n-now').replaceChildren(learned('voice', '지금 저장된 내 문체'));
}
const NOPEN = '본보기로 삼을 서면을 먼저 골라 주세요.';
$('n-in').onclick = () => view('in'); $('n-copy').onclick = () => copyAsk('n-out', 'n-done', NOPEN); $('n-file').onclick = () => fileAsk('n-out', 'n-done', `내 문체 찾기 ${penKind}`, NOPEN);
$('n-keep').onclick = () => {
  const raw = $('n-ans').value.trim(); if (!raw) return say4('n-ok', 'AI의 답을 먼저 붙여 넣어 주세요.', true); const { found, text } = C.pickRules(raw), kind = penKind || '공통';
  if (!text) return say4('n-ok', '"저장할 지침" 아래에 적힌 것이 없습니다. AI의 답을 끝까지 복사했는지 확인해 주세요.', true);
  if (!found && text.length > 1500) return say4('n-ok', '"저장할 지침" 부분을 찾지 못했습니다. AI의 답에서 지침 목록만 복사해 붙여 넣어 주세요.', true);
  if (C.voices(style.voice).has(kind) && !confirm(`지금 저장된 ${kind} 문체를 새 지침으로 바꿀까요?`)) return;
  style.voice = C.putVoice(style.voice, kind, text); $('n-ans').value = ''; saveCards(); draw(); drawPen(); keepStyle('pen', 'n-ok', `${kind} 문체를 저장했습니다. 다음 서면부터 저절로 들어갑니다.`);
};
// 배운 것은 이름이 남지 않았는지 확인한 뒤 저장 폴더에 넣고 이 화면으로 돌아온다
const keepStyle = (v, ok, t) => run([]).then(() => { after = () => { note(''); view(v); say4(ok, t); $(ok).scrollIntoView({ block: 'center' }); }; note('실명이 없는지 확인하고 저장하면 문체 화면으로 돌아갑니다.'); scrollTo(0, 0); });

let diff = null;
function drawFix() {
  const ds = myDrafts, cur = $('x-pick').value, n = new Set(Object.keys(lib).filter(p => p.startsWith('B_')).map(p => C.parseMeta(lib[p])['자료번호'])).size;
  $('x-pick').replaceChildren(el('option', { value: '', textContent: '직접 붙여 넣기' }), ...ds.map((d, i) => el('option', { value: String(i), textContent: [d.date, `${d.what} ${d.no}번째`, d.name].filter(Boolean).join(' · ') }))); $('x-pick').value = ds[+cur] && cur ? cur : '';
  $('x-count').textContent = !n ? '쌓인 기록이 아직 없습니다.' : n < 2 ? '쌓인 기록 1건. 1건만 더 쌓이면 되풀이되는 습관을 찾을 수 있습니다.' : `쌓인 기록 ${n}건. 습관을 찾을 수 있습니다.${n < 5 ? ' 5건쯤 쌓이면 더 믿을 만합니다.' : ''}`; $('x-ask').disabled = $('x-get').disabled = !n;
  $('x-now').replaceChildren(learned('habit', '지금 저장된 습관')); $('x-out').value = askText('habit', fixPaths());
}
const say2 = t => { $('x-msg').hidden = !t; $('x-msg').textContent = t; };
$('x-pick').onchange = () => { const d = myDrafts[+$('x-pick').value]; if ($('x-pick').value && d) { $('x-draft').value = d.text; $('x-what').value = d.what; } };
$('x-file').onchange = async e => {
  const f = e.target.files[0]; if (!f) return; const ext = f.name.split('.').pop().toLowerCase(); say2('최종본을 읽는 중…');
  try {
    const t = ext === 'pdf' ? C.buildParagraphs(await readPdf(f, { ocr: 'auto', spread: 'no' }, () => {}).then(r => (C.cleanPages(r.pages), r.pages))).map(p => p.t.replace(/\[(?:PDF )?p\.[^\]]*\]\s*/g, '')) : (await readOther(f, ext)).texts;
    $('x-final').value = t.map(x => x.trim()).filter(Boolean).join('\n'); say2($('x-final').value ? '' : '글자를 찾지 못했습니다.');
  } catch (x) { console.error(x); say2('최종본을 읽지 못했습니다. 글을 복사해 붙여 넣어 주세요.'); }
};
['x-draft', 'x-final'].forEach(i => { $(i).oninput = () => { diff = null; $('x-res').hidden = true; }; });
$('x-go').onclick = () => {
  const d0 = X.cleanDraft($('x-draft').value), f0 = $('x-final').value.trim(); $('x-res').hidden = true; diff = null; if (!d0 || !f0) return say2(!d0 ? '받은 초안을 넣어 주세요.' : '최종본을 넣어 주세요.');
  // 최종본 전체에서 이름을 찾아 둬야, 고친 문장만 남겨도 이름이 빠짐없이 가려진다
  const names = C.findNames(C.plainParagraphs(f0.split('\n')), extraNames(), typed()); C.findIds(f0, aliasOf).names.forEach((l, n) => names.set(n, l)); const k = keeps(); for (const n of k) names.delete(n);
  const mk = C.makeMasker(names), d = X.compare(hideIds(mk(d0)), mk(f0)); d.names = names; diff = d; say2('');
  if (!d.list.length) return say2(d.moved ? '문장의 자리만 바뀌었습니다.' : '고친 곳이 없습니다. 같은 글을 넣지 않았는지 확인해 주세요.');
  if (d.same + d.changed < Math.min(d.before.n, d.after.n) * .15) say2('두 글이 거의 다릅니다. 같은 서면의 초안과 최종본이 맞는지 확인해 주세요.');
  $('x-sum').textContent = X.summary(d); $('x-swap').textContent = d.swaps.length ? '되풀이해 바꾼 말: ' + d.swaps.map(([t, n]) => `${t} (${n}번)`).join(', ') : ''; $('x-swap').hidden = !d.swaps.length;
  const row = ([a, b]) => el('div', { className: 'pair' }, el('small', { textContent: !a ? '더함' : !b ? '뺌' : '고침' }), el('p', {}, ...(a && b ? X.wordDiff(a, b) : [[a ? -1 : 1, a || b]]).flatMap(([t, s]) => [t ? el(t < 0 ? 'del' : 'ins', { textContent: s }) : s, ' '])));
  const first = d.list.slice(0, 12), rest = d.list.slice(12);
  $('x-list').replaceChildren(...first.map(row), rest.length ? el('details', {}, el('summary', { textContent: `나머지 ${rest.length}곳 더 보기` }), ...rest.map(row)) : ''); $('x-res').hidden = false;
};
$('x-save').onclick = async () => {
  if (!diff) return; const what = $('x-what').value.trim() || '서면', dr = myDrafts[+$('x-pick').value], name = $('x-pick').value ? dr?.name : '', title = `${today()} ${what}${name ? ` ${name}` : ''}`, d = diff;
  const it = { file: new File([X.record(d, $('x-why').value.trim())], title + '.md'), type: 'fix', step: step = 'in', hint: '', state: '', pre: d.names, opt: { ocr: 'auto', spread: 'auto', mask: 'yes', title, what } };
  const c = cases.find(x => x.name === name); if (c) { addLog(c, `${what} 최종본을 초안과 비교함 (고침 ${d.changed}, 뺌 ${d.cut}, 더함 ${d.added})`); saveCards(); }
  items.push(it); await run([it]); after = () => { ['x-draft', 'x-final', 'x-why', 'x-what', 'x-file'].forEach(i => { $(i).value = ''; }); $('x-pick').value = ''; $('x-res').hidden = true; diff = null; view('fix'); note('고친 기록을 저장했습니다. 다음 서면부터 함께 넘어갑니다.'); }; note('이름이 남지 않았는지 확인하고 저장하세요.'); scrollTo(0, 0);
};
const NOFIX = '고친 기록이 아직 없습니다. 위에서 비교한 뒤 기록을 저장해 주세요.'; $('x-ask').onclick = () => copyAsk('x-out', 'x-done', NOFIX); $('x-get').onclick = () => fileAsk('x-out', 'x-done', '고친 습관 찾기', NOFIX);
$('x-keep').onclick = () => {
  const t = $('x-ans').value.trim(); $('x-ok').hidden = false; if (!t) { $('x-ok').textContent = 'AI의 답을 먼저 붙여 넣어 주세요.'; return; }
  if (style.habit?.trim() && !confirm('지금 저장된 습관을 새 목록으로 바꿀까요?')) { $('x-ok').hidden = true; return; }
  style.habit = t.replace(/\*\*/g, ''); $('x-ans').value = ''; saveCards(); drawStyle(); draw(); drawFix(); keepStyle('fix', 'x-ok', '습관을 저장했습니다. 다음 서면부터 저절로 들어갑니다.');
};
/* ---------- 초안 저장 ---------- */
const say3 = (t, bad) => { $('d-msg').hidden = !t; $('d-msg').className = bad ? 'need' : 'good'; $('d-msg').textContent = t; };
// 가린 이름을 되돌려 워드로 만든다. 어디에 두었는지와 살펴볼 점을 돌려준다
async function draftWord(d, src) {
  const typedBack = $('a-names').value.split(',').map(x => x.split('=').map(y => y.trim())).filter(x => x[0] && x[1]);
  const names = new Map([...P.realNames(people), ...typedBack]), ids = new Map(Object.entries(stored('ids', {})).filter(([k]) => !k.startsWith('g:')).map(([k, l]) => [l, k.replace(/(법원|검찰청)(?=.+(?:지원|지청))/, '$1 ')]));
  const all = new Map([...ids, ...names]), t = P.unmask(d.text, all);
  const lone = [...new Set(t.match(/(?<![가-힣])(?:원고|피고인|피고|신청인|피신청인|청구인|고소인|피의자|의뢰인|상대방|관련인|증인|가족|회사|상호|대화자|가림)(?:회사)?\d+(?:-\d+)?/g) || [])];
  const ps = t.split('\n').map(l => ({ b: /^\s*#{1,6}\s/.test(l) || /^\s*\*\*[^*]+\*\*\s*$/.test(l), t: l.replace(/^\s*#{1,6}\s+/, '').replace(/\*\*([^*]+)\*\*/g, '$1').trimEnd() })).filter((l, i, a) => l.t || a[i - 1]?.t).filter(l => !/^\s*-{3,}\s*$/.test(l.t));
  const ext = src && /\.(docx|hwpx)$/i.exec(src.name)?.[1].toLowerCase(); let same = null; if (ext) try { same = await O.backOffice(src, ext, x => P.unmask(x, all)); } catch (e) { console.error(e); }
  const at = await deliver(`${T.home(caseDir(d.name || ''))}/${T.RAW}/${T.BOX[3]}/${N.build(N.ymd(draftDay || d.date) || now6(), d.what, N.parties(rowOf(d.name), tabBy(groupKey(d.name || ''), d.name)))}_초안${d.no}.${same ? ext : 'docx'}`, same || await O.makeDocx(ps)), left = (t.match(/\[확인 필요[^\]]*\]/g) || []).length;
  return `실명으로 되돌린 파일: ${at}.${left ? ` [확인 필요] 표시가 ${left}곳 있습니다.` : ''}${lone.length ? ` 실제 이름을 몰라 그대로 둔 이름표: ${lone.join(', ')}. "이름을 직접 정해서 되돌리기"에 적고 목록에서 다시 받으세요.` : ''} 이름이 맞게 돌아왔는지, 판례와 사실은 내기 전에 원문으로 확인하세요.`;
}
// 초안의 이름표(원고3-1)와 제목으로 어느 사건의 무슨 서면인지 알아낸다
const LABELS = /(?:원고|피고인|피고|채권자|채무자|신청인|피신청인|청구인|고소인|피의자|의뢰인|상대방|관련인|증인|사건본인|피해학생|가해학생|학생)(?:회사)?(\d+)-\d+/g;
function whose(text) {
  const c = {}; for (const m of text.matchAll(LABELS)) c[m[1]] = (c[m[1]] || 0) + 1; for (const m of text.matchAll(/사건번호(\d+)/g)) c[m[1]] = (c[m[1]] || 0) + 1;
  const seq = Object.keys(c).sort((a, b) => c[b] - c[a])[0], t = people.find(t => String(t.seq) === seq), g = t?.keys.find(k => k.startsWith('g:')), top = text.replace(/\s/g, '').slice(0, 400);
  return { name: g ? g.slice(2) : t?.keys[0] || '', what: [...new Set(Object.values(A.BRIEFS).flat())].filter(w => top.includes(w.replace(/\s/g, ''))).sort((a, b) => top.indexOf(a.replace(/\s/g, '')) - top.indexOf(b.replace(/\s/g, '')) || b.length - a.length)[0] || '' };
}
const DOCEXT = /\.(docx|hwpx|hwp|md|txt)$/i, textOf = async f => (await readOther(f, f.name.split('.').pop().toLowerCase())).texts.map(x => x.trim()).filter(Boolean).join('\n');
async function allDrafts(l) { if (!l.length) return false; for (const f of l) { if (!DOCEXT.test(f.name)) return false; try { const t = await textOf(f); if ((t.match(LABELS) || []).length < 2 || !whose(t).name) return false; } catch { return false; } } return true; }
let draftSrc = null;
const fillDraft = (t, f) => { $('a-ans').value = t; draftSrc = f || null; const w = whose(t); drawDrafts(w.name || undefined, w.what || undefined); return w; };
let draftDay = '';
async function takeDrafts(l, dates) {
  const out = [];
  for (const f of l) {
    if (!DOCEXT.test(f.name)) { out.push(`${f.name}: 워드, 한글, 글 파일만 되돌릴 수 있습니다.`); continue; }
    let t = ''; try { t = await textOf(f); } catch (e) { console.error(e); } if (!t) { out.push(`${f.name}: 글자를 찾지 못했습니다.`); continue; }
    $('d-what').value = ''; const w = fillDraft(t, f); if (!w.what) $('d-what').value = '서면'; draftDay = dates?.get(f) || ''; try { await $('a-docx').onclick(); } finally { draftDay = ''; } out.push($('d-msg').textContent);
  }
  const bad = /못했습니다|이름표:|만 되돌릴/.test(out.join()); say3(out.join('\n'), bad); say0(out.join('\n'), bad);
}
$('a-ans').oninput = () => { draftSrc = null; const w = whose($('a-ans').value); if (w.name && !$('d-case').value) drawDrafts(w.name); if (w.what) $('d-what').value = w.what; };
$('a-docx').onclick = async () => {
  const raw = $('a-ans').value.trim(), name = $('d-case').value, what = $('d-what').value.trim(); if (!raw) return say3('AI의 답을 붙여 넣거나 파일을 골라 주세요.', true); if (!what) return say3('서면 종류를 적어 주세요. 예: 준비서면', true);
  // 파일에 실제 이름이 섞여 있어도 목록에는 가린 글만 남긴다
  const mask = people.reduce((f, t) => { const g = C.makeNameMasker(new Map([...P.seeds(t)].filter(([n, l]) => n.length > 2 && P.rank(l) > 1))); return x => g(f(x)); }, x => x), tab = tabBy(groupKey(name), name), text = hideIds(mask(tab ? C.makeNameMasker(P.seeds(tab))(raw) : raw));
  const same = myDrafts.find(d => d.name === name && d.what === what && d.text === text), d = same || { what, name, date: draftDay || today(), text, no: Math.max(0, ...myDrafts.filter(x => x.name === name && x.what === what).map(x => x.no)) + 1 };
  $('a-docx').disabled = true;
  try {
    if (!same) { keepDrafts([d, ...myDrafts]); if (folder) await D.write(folder, draftFile(d), draftMd(d)); }
    const at = await draftWord(d, draftSrc), c = cases.find(x => x.name === name); if (c && !same) { addLog(c, `${what} ${d.no}번째 초안을 저장함`); saveCards(); }
    say3(`${same ? '이미 저장한 초안과 같아서 워드만 다시 만들었습니다.' : `${what} ${d.no}번째 초안을 저장했습니다.`} ${at}`); $('a-ans').value = ''; $('d-file').value = ''; draftSrc = null;
  } catch (e) { console.error(e); say3('저장하지 못했습니다. 저장 폴더를 다시 연결하거나, 열려 있는 파일을 닫아 주세요.', true); }
  $('a-docx').disabled = false; drawDrafts();
};
$('d-file').onchange = async e => {
  const f = e.target.files[0]; if (!f) return; say3('파일을 읽는 중…');
  try { const t = await textOf(f); fillDraft(t, f); say3(t ? '' : '글자를 찾지 못했습니다.', true); } catch (x) { console.error(x); say3('파일을 읽지 못했습니다. 글을 복사해 붙여 넣어 주세요.', true); }
};
$('a-todraft').onclick = () => { drawDrafts($('a-case').value, $('a-what').value.trim()); say3(''); view('draft'); scrollTo(0, 0); };
function drawDrafts(pick, what) {
  const gs = A.groups(lib), cur = pick ?? $('d-case').value, ns = [...new Set([...gs.keys(), ...cases.map(c => c.name), ...myDrafts.map(d => d.name)].filter(Boolean))];
  $('d-case').replaceChildren(el('option', { value: '', textContent: '사건을 고르지 않음' }), ...ns.map(n => el('option', { value: n, textContent: n }))); $('d-case').value = ns.includes(cur) ? cur : ''; if (what) $('d-what').value = what;
  const kind = cases.find(c => c.name === $('d-case').value)?.kind || gs.get($('d-case').value)?.kind; $('d-whats').replaceChildren(...(A.BRIEFS[kind] || A.BRIEFS.민사).map(v => el('option', { value: v })));
  const by = new Map(); myDrafts.forEach(d => by.set(d.name, [...(by.get(d.name) || []), d]));
  const row = d => el('div', { className: 'pair' }, el('small', { textContent: d.date }), el('div', {}, el('b', { textContent: `${d.what} ${d.no}번째 초안` }), el('details', {}, el('summary', { textContent: '글 보기' }), el('p', { style: 'white-space:pre-wrap', textContent: d.text })), el('div', { className: 'btns' },
    el('button', { type: 'button', className: 'x', textContent: '워드로 다시 받기', onclick: async () => { try { say3(await draftWord(d)); } catch (e) { console.error(e); say3('워드 파일을 만들지 못했습니다.', true); } $('d-msg').scrollIntoView({ block: 'center' }); } }),
    el('button', { type: 'button', className: 'x', textContent: '최종본과 비교', onclick: () => { view('fix'); $('x-pick').value = String(myDrafts.indexOf(d)); $('x-pick').onchange(); } }),
    el('button', { type: 'button', className: 'x', textContent: '지우기', onclick: async () => { if (!confirm(`${d.what} ${d.no}번째 초안을 목록에서 지울까요?\n이미 만든 워드 파일은 그대로 남습니다.`)) return; if (folder) for (const [p, f] of await D.list(folder, KEEP)) { const m = C.parseMeta(await f.text()); if (draftKey({ name: m['사건'] || '', what: m['서면 종류'], date: m['날짜'], no: +m['차례'] }) === draftKey(d)) await D.remove(folder, `${KEEP}/${p}`); } keepDrafts(myDrafts.filter(x => x !== d)); drawDrafts(); } }))));
  $('d-list').replaceChildren(...(by.size ? [...by].map(([n, ds]) => el('details', { className: 'mk', open: by.size < 4 || n === $('d-case').value }, el('summary', { textContent: `${n || '사건을 고르지 않음'} · 초안 ${ds.length}개` }), ...ds.map(row))) : [el('p', { className: 'sub', textContent: '아직 저장한 초안이 없습니다.' })]));
}
$('d-case').onchange = () => drawDrafts();
// 이보다 길면 붙여 넣기 대신 파일로 전달한다
const LONG = 20000, SAYFILE = '첨부한 파일을 끝까지 읽고, 그 안의 "할 일"을 그대로 해 줘.';
const copy = async () => { if (!ready()) return false; try { await navigator.clipboard.writeText(promptText()); } catch { $('a-out').select(); document.execCommand('copy'); } $('a-done').hidden = false; $('a-done').textContent = `복사했습니다. AI 대화창에 붙여 넣으세요. (Ctrl+V)${$('a-out').value.length > LONG ? ' 길어서 잘 안 들어가면 "파일로 받기"를 쓰세요.' : ''}`; return true; };
// AI가 정리한 답을 붙여 넣으면 학습 노트로 저장한다
$('a-note').onclick = async () => {
  const t = $('a-paste').value.trim(), form = task === 'form', from = [...picked].filter(p => (form ? /^A_/ : /^[1D]_/).test(p)); if (!t || !from.length) { $('a-done').hidden = false; $('a-done').textContent = t ? form ? '대표님 서면을 골라 주세요.' : '배운 부분을 골라 주세요.' : 'AI의 답을 먼저 붙여 넣어 주세요.'; return; }
  const m0 = C.parseMeta(lib[from[0]]), part = from[0].split('/').pop().replace(/^\d+_|\.md$/g, ''), title = form ? `대표님 서식 ${new Date().toLocaleDateString('sv')}` : `${m0['서명']} - ${part}${from.length > 1 ? ` 외 ${from.length - 1}` : ''}`;
  const it = { file: new File([t], title + '.md'), type: 'digest', step: step = 'ref', hint: '', state: '', opt: { ocr: 'auto', spread: 'auto', mask: 'no', title, from_: from.map(C.diskPath) } };
  // AI가 노트 끝에 적은 키워드를 먼저 쓰고, 없으면 배운 장의 키워드를 이어받는다
  { const ai = (t.match(/^[\s#*\->]*키워드[\s*]*[:：][\s*]*(.+)$/m)?.[1] || '').split(/[,;，、]/).map(x => x.replace(/[*\[\]."'`]/g, '').trim()).filter(x => x.length > 1 && x.length < 20).slice(0, 10), ks = ai.length ? ai : [...new Set(from.flatMap(p => (C.parseMeta(lib[p])['키워드'] || '').split('; ')).filter(Boolean))]; if (ks.length && !form) it.opt.keys = ks; if (!form) it.opt.uses = [...new Set(from.flatMap(p => C.usesIn(lib[p])))]; }
  items.push(it); $('a-paste').value = ''; await run([it]); if ($('maskbox').hidden) await ($('save').onclick)();
};
$('a-case').onchange = () => drawAsk(); $('a-words').onchange = () => { if (task === 'think') drawAsk(); else moreMats(); }; $('a-tome').onclick = () => { const [, , v, f] = TOSAVE[task]; view(v); if (f) $(f).focus(); }; $('a-find').oninput = drawMats; $('a-words').oninput = drawPrompt;
const sendFile = async () => {
  if (!ready()) return false; const name = `${today()} ${(task === 'write' ? $('a-what').value.trim() : A.TASKS.find(x => x[0] === task)[1]).replace(/\//g, ' ')}.md`, at = await deliver(`${SEND}/${name}`, new Blob([promptText()], { type: 'text/markdown' }));
  try { await navigator.clipboard.writeText(SAYFILE); } catch {}
  $('a-done').hidden = false; $('a-done').textContent = `파일을 만들었습니다: ${at}. 1) AI 창에 이 파일을 끌어다 놓고 2) 붙여 넣기(Ctrl+V)를 한 뒤 보내세요. 부탁하는 말은 이미 복사해 두었습니다.`; return true;
};
$('a-go').onclick = async () => { if (await (promptText().length > LONG ? sendFile() : copy())) window.open('https://claude.ai/new', '_blank', 'noopener'); };
$('a-copy').onclick = copy;
$('a-file').onclick = sendFile;
$('stop').onclick = () => { stop = true; $('stop').hidden = true; };
$('save').onclick = () => D.canFolder() ? saveAll() : saveZip();
$('zip').onclick = saveZip;
$('fopen').onclick = () => waiting && !folder ? connect(waiting) : choose2();
$('fother').onclick = choose2; $('fopen2').onclick = () => $('fopen').onclick();
qds.forEach(d => { d.querySelector('input').onchange = e => { const f = [...e.target.files]; e.target.value = ''; if (!running) addFiles(f, true, d.dataset.kind); }; });
addEventListener('beforeunload', e => { if (running) e.preventDefault(); });
$('me').value = stored('me', ''); $('me').oninput = e => { try { localStorage.setItem('lawpack-me', JSON.stringify(e.target.value.trim())); } catch {} drawFolder(); };
$('boss').value = stored('boss', ''); $('boss').oninput = e => { try { localStorage.setItem('lawpack-boss', JSON.stringify(e.target.value.trim())); } catch {} };
look();  setMode(stored('mode', 'solo')); fill(); fillCase(); drawStyle(); drawCards(); drawCases(); drawFolder(); drawAsk(); view('in');
if (D.canFolder()) D.saved().then(async h => { if (!h) return; if (await D.state(h) === 'granted') { folder = h; try { await loadFolder(); if (!MINI) await drawBack(); } catch { folder = null; waiting = null; note('지난번 저장 폴더를 찾지 못했습니다. 다시 정해 주세요.'); } } else waiting = h; drawFolder(); });

/* 고른 이름이 칸보다 길면 아래에 전체 이름을 보여 준다 */
const pen = document.createElement('canvas').getContext('2d');
function fitNames() {
  document.querySelectorAll('main select').forEach(x => {
    if (!x.offsetParent) return; let n = x.nextElementSibling; const c = getComputedStyle(x), t = x.selectedOptions[0]?.textContent || ''; pen.font = c.font;
    const long = pen.measureText(t).width * 1.1 > x.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight) - 20;
    if (!n?.classList.contains('fullname')) { if (!long) return; n = el('span', { className: 'fullname' }); x.after(n); }
    if (n.textContent !== t) n.textContent = t; n.hidden = !long;
  });
}
let fitAt = 0; const fitSoon = () => { cancelAnimationFrame(fitAt); fitAt = requestAnimationFrame(fitNames); };
new MutationObserver(fitSoon).observe($('main'), { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'open'] }); addEventListener('resize', fitSoon); document.addEventListener('change', fitSoon); fitSoon();
// 창을 두 개 열어 두어도 사건 목록은 한쪽에서 적으면 다른 쪽에 바로 보인다
addEventListener('storage', e => { if (e.key === 'lawpack-ledger') { ledger = stored('ledger', []); drawLedger(); drawNext(); } else if (e.key === 'lawpack-putdirs') drawRecent(); });
if (MINI) { document.documentElement.classList.add('mini'); document.title = '폴더에 바로 넣기'; document.querySelector('[data-s=in] h2').firstChild.data = '폴더에 바로 넣기'; setDo('put'); }
