import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
import Tesseract from 'tesseract.js';
import JSZip from 'jszip';
import * as C from './core.js';

const $ = id => document.getElementById(id);
const embedded = id => $(id).textContent.trim();
const bytes = b64 => { const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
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
    const p = prompt(`${file.name}\n${why === 2 ? '비밀번호가 맞지 않습니다. 다시 입력하세요.' : '비밀번호가 걸린 PDF입니다. 비밀번호를 입력하세요.'}`);
    p === null ? task.destroy() : cb(p);
  };
  try {
    const pdf = await task.promise;
    const a = Math.max(1, opt.from || 1), b = Math.min(pdf.numPages, opt.to || pdf.numPages);
    if (a > b) throw new Error(`쪽 범위가 맞지 않습니다 (이 PDF는 ${pdf.numPages}쪽).`);
    const out = [], jobs = new Set(); let done = 0;
    for (let n = a; n <= b && !stop; n++) {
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
            c.width = 0; tell(++done, `글자 인식 중 (PDF ${p.pdf}쪽)`, b - a + 1);
          }).finally(() => jobs.delete(j));
          jobs.add(j);
          const pool = await ocrPool;
          while (jobs.size > pool.size) await Promise.race(jobs);
        }
        cv.width = 0;
      } else tell(++done, `읽는 중 (PDF ${n}쪽)`, b - a + 1);
      pg.cleanup();
    }
    await Promise.all(jobs);
    return { pages: out };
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

/* ---------- 한 파일 처리 ---------- */
async function processFile(it, tell) {
  const ext = it.file.name.split('.').pop().toLowerCase(), o = it.opt, review = [];
  let paras, sample;
  const src = ext === 'pdf' ? await readPdf(it.file, o, tell) : /^(jpe?g|png|webp|bmp)$/.test(ext) ? await readImage(it.file, tell) : await readOther(it.file, ext);
  if (src.pages) {
    const scanned = src.pages.filter(p => p.ocr), low = scanned.filter(p => p.conf < 75), empty = src.pages.filter(p => !p.lines.length);
    const { removed, basis } = C.cleanPages(src.pages, o.first);
    paras = C.buildParagraphs(src.pages);
    review.push(`- 쪽수 기준: ${basis}${basis === 'PDF 순서' && !/other|mine/.test(it.type) ? ' (인쇄된 쪽번호를 찾지 못했습니다. 인용 전에 책 쪽수를 확인하세요)' : ''}`);
    if (scanned.length) review.push(`- 글자 인식(OCR)을 한 쪽: ${scanned.length}쪽. 숫자·한자·이름은 원본과 대조하세요.`);
    if (low.length) review.push(`- **인식이 불확실한 쪽**: ${low.map(p => p.label).join(', ')}`);
    if (empty.length) review.push(`- 글자가 없는 쪽: ${empty.map(p => p.label).join(', ')}`);
    if (removed.length) review.push(`- 머리말·쪽번호로 보고 지운 줄 ${removed.length}개:\n${removed.slice(0, 400).map(r => '  - ' + r).join('\n')}`);
    it.stat = { scanned: scanned.length, low: low.length };
  } else paras = C.plainParagraphs(src.texts);
  if (!paras.length) throw new Error('글자를 찾지 못했습니다. 글자 인식을 "모든 쪽"으로 바꿔 다시 해 보세요.');
  sample = paras.slice(0, 60).map(p => p.t).join('\n');
  if (it.type === 'auto') it.found = C.isJudgment(sample) ? 'other' : ext === 'pdf' ? 'book' : 'note'; else it.found = it.type;
  const type = it.found, jud = type === 'mine' || type === 'other';
  if (jud) { const k = paras.findIndex(p => p.lvl && p.t.replace(/\s/g, '') === '주문'); paras.slice(0, Math.max(0, k)).forEach(p => { p.lvl = 0; }); }
  // 이름 가리기는 판결문이면 기본, 나머지는 고른 경우만
  const mask = o.mask === 'yes' || (o.mask === 'auto' && jud);
  let names = new Map(), m = t => t, j = null, title = o.title || it.file.name.replace(/\.[^.]+$/, '');
  if (mask) {
    names = C.findNames(paras, $('extra').value); m = C.makeMasker(names);
    for (const p of paras) { p.t = m(p.t); p.fns.forEach(f => { f.t = m(f.t); }); }
  }
  if (jud) {
    j = C.judgmentInfo(paras);
    if (!o.title && j.no) title = [j.court, j.date, j.no].filter(Boolean).join(' ');
    if (!j.no) review.push('- **사건번호를 찾지 못했습니다.** 파일 맨 위 칸을 직접 채우세요.');
  }
  title = m(title);
  it.names = names; it.hits = mask ? m.hits : null;
  if (mask) review.push(`- 개인정보 가림: ${Object.entries(m.hits).filter(x => x[1]).map(([k, v]) => `${k} ${v}곳`).join(', ') || '찾은 것 없음'}. 자동으로 찾은 것이라 빠진 이름이 있을 수 있습니다.`);
  const doc = { type, title, author: o.author, edition: o.edition, j, chunks: C.splitChunks(paras, { whole: jud }) };
  if (stop) review.push('- **중간에 멈춰서 앞부분만 들어 있습니다.**');
  return { ...C.renderDoc(doc), title, review: review.map(m) };
}

/* ---------- 화면 ---------- */
let items = [], base = null, stop = false, zipBlob = null, running = false;
const OKEXT = /\.(pdf|docx|hwpx|txt|md|jpe?g|png|webp|bmp)$/i;
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const note = s => { $('note').textContent = s; $('note').hidden = !s; };

async function addFiles(list) {
  const msgs = [];
  for (const f of list) {
    if (/\.zip$/i.test(f.name)) {
      try {
        const z = await JSZip.loadAsync(f), files = {};
        for (const n in z.files) if (!z.files[n].dir && /\.md$/.test(n)) files[n.replace(/^법률자료\//, '')] = await z.files[n].async('string');
        if (!files['00_목차.md']) { msgs.push(`${f.name}: 이 프로그램으로 만든 묶음이 아닙니다.`); continue; }
        takeMine(files);
        base = files; msgs.push(`기존 묶음에 이어서 넣습니다. 자료 파일 ${C.buildIndex(files).count}개, 노하우 ${cards.length}개, 진행 사건 ${cases.length}건이 있습니다.`);
      } catch { msgs.push(`${f.name}: 열 수 없는 압축 파일입니다.`); }
    } else if (/\.hwp$/i.test(f.name)) msgs.push(`${f.name}: 한글에서 PDF나 HWPX로 저장한 뒤 넣어 주세요.`);
    else if (!OKEXT.test(f.name)) msgs.push(`${f.name}: 넣을 수 없는 형식입니다.`);
    else items.push({ file: f, type: 'auto', opt: { ocr: 'auto', spread: 'auto', mask: 'auto' }, state: '' });
  }
  note(msgs.join('\n')); draw();
}
const field = (it, label, key, props = {}) => el('label', {}, label, el('input', { value: it.opt[key] ?? '', ...props, oninput: e => { it.opt[key] = props.type === 'number' ? +e.target.value || 0 : e.target.value; } }));
const choose = (label, val, opts, on) => { const s = el('select', { onchange: e => on(e.target.value) }, ...opts.map(([v, t]) => el('option', { value: v, textContent: t }))); s.value = val; return el('label', {}, label, s); };
function draw() {
  $('list').replaceChildren(...items.map((it, i) => {
    const row = el('li', { className: it.err ? 'bad' : it.done ? 'ok' : '' },
      el('div', { className: 'top' }, el('strong', { textContent: it.file.name }),
        el('button', { type: 'button', className: 'x', textContent: '빼기', disabled: running, onclick: () => { items.splice(i, 1); draw(); } })),
      choose('종류', it.type, [['auto', '알아서 구분'], ...Object.entries(C.TYPES).map(([k, t]) => [k, t.name])], v => { it.type = v; }),
      el('details', { open: !!it.open, ontoggle: e => { it.open = e.target.open; } }, el('summary', { textContent: '자세히 정하기 (안 해도 됩니다)' }), el('div', { className: 'grid' },
        field(it, '제목', 'title', { placeholder: '비우면 파일 이름이나 사건번호' }), field(it, '저자', 'author'), field(it, '판·발행연도', 'edition', { placeholder: '예: 제5판, 2024' }),
        field(it, '몇 쪽부터 (PDF 순서)', 'from', { type: 'number', min: 1 }), field(it, '몇 쪽까지 (PDF 순서)', 'to', { type: 'number', min: 1 }),
        field(it, '첫 쪽의 실제 책 쪽수', 'first', { type: 'number', min: 1, placeholder: '비우면 자동' }),
        choose('글자 인식', it.opt.ocr, [['auto', '필요한 쪽만'], ['always', '모든 쪽'], ['never', '안 함']], v => { it.opt.ocr = v; }),
        choose('두 쪽 펼침 스캔', it.opt.spread, [['auto', '알아서 구분'], ['yes', '둘로 나누기'], ['no', '나누지 않기']], v => { it.opt.spread = v; }),
        choose('개인정보 가리기', it.opt.mask, [['auto', '판결문만'], ['yes', '가리기'], ['no', '가리지 않기']], v => { it.opt.mask = v; }))),
      el('p', { className: 'state', textContent: it.err || it.state }));
    row.querySelectorAll('input,select').forEach(x => { x.disabled = running; });
    it.row = row; return row;
  }));
  $('go').disabled = !(items.length || base || hasMine()) || running; $('go').hidden = running; $('stop').hidden = !running;
}
async function run() {
  running = true; stop = false; zipBlob = null; $('result').hidden = true; note(''); items.forEach(i => { i.err = i.state = ''; i.done = false; }); draw();
  let lock = null; try { lock = await navigator.wakeLock.request('screen'); } catch {}
  const files = { ...(base || {}) }, reviews = [];
  const used = new Set();
  for (const it of items) {
    if (stop) { it.state = '멈춰서 처리하지 않았습니다.'; continue; }
    const t0 = Date.now();
    try {
      const r = await processFile(it, (n, msg, total) => {
        const left = n > 2 ? Math.round((Date.now() - t0) / n * (total - n) / 1000) : 0;
        it.state = `${msg} ${n}/${total}${left > 5 ? ` · 약 ${left > 90 ? Math.round(left / 60) + '분' : left + '초'} 남음` : ''}`;
        it.row.querySelector('.state').textContent = it.state;
      });
      let dir = r.dir, k = 2; while (used.has(dir)) dir = `${r.dir} (${k++})`; used.add(dir);
      // 같은 제목을 다시 넣으면 예전 것을 바꾼다
      for (const p in files) if (p.startsWith(dir + '/')) delete files[p];
      r.files.forEach(([p, t]) => { files[dir + p.slice(r.dir.length)] = t; });
      reviews.push(`## ${dir}\n\n${r.review.join('\n') || '- 특이사항 없음'}`);
      it.done = true; it.state = `완료 · ${C.TYPES[it.found].name} · 파일 ${r.files.length}개${it.stat?.low ? ` · 확인할 쪽 ${it.stat.low}` : ''}`;
    } catch (e) { console.error(e); it.err = '처리하지 못했습니다: ' + (/[가-힣]/.test(e.message) ? e.message : '파일이 손상되었거나 열 수 없습니다.'); }
    draw();
  }
  try { lock?.release(); } catch {}
  if (ocrPool) { const p = ocrPool; ocrPool = null; (await p.catch(() => null))?.terminate(); }
  running = false; draw();
  if (!items.some(i => i.done) && !base && !hasMine()) return;
  const cm = C.makeMasker(C.findNames([], $('extra').value));
  const hide = c => Object.fromEntries(Object.entries(c).map(([k, v]) => [k, k === 'id' || k === 'date' ? v : cm(v || '')]));
  cards.forEach((c, i) => { const [p, t] = C.renderCard(hide(c), i); files[p] = t; });
  cases.forEach((c, i) => { const [p, t] = C.renderCase(hide(c), i); files[p] = t; });
  if (hasStyle()) files[C.STYLE_FILE] = C.renderStyle(hide(style));
  const ix = C.buildIndex(files);
  files['00_목차.md'] = ix.toc; files['00_찾아보기.md'] = ix.find; files['CLAUDE.md'] = C.RULES; files['AI에게_먼저_시킬_일.md'] = C.FIRST;
  files['00_확인할_것.md'] = `# 확인할 것\n\n이번에 넣은 자료에서 사람이 봐야 할 부분입니다.\n\n${reviews.join('\n\n')}\n`;
  const z = new JSZip(); for (const p of Object.keys(files).sort()) z.file('법률자료/' + p, files[p]);
  zipBlob = await z.generateAsync({ type: 'blob', compression: 'DEFLATE' });
  const all = items.filter(i => i.done && i.names?.size);
  $('names').replaceChildren(...all.flatMap(i => [el('h3', { textContent: i.file.name }), el('p', { textContent: [...i.names].map(([a, b]) => `${a} → ${b}`).join(', ') })]));
  $('maskbox').hidden = !items.some(i => i.done && i.hits);
  if (!all.length) $('names').append(el('p', { textContent: '자동으로 찾은 이름이 없습니다. 이미 가려진 판결문이면 정상입니다.' }));
  $('sum').textContent = `자료 ${items.filter(i => i.done).length}건과 노하우 ${cards.length}개, 진행 사건 ${cases.length}건${hasStyle() ? ', 나의 스타일' : ''}을 정리했습니다. 묶음 안의 파일은 모두 ${ix.count}개입니다.`;
  $('result').hidden = false; $('result').scrollIntoView({ behavior: 'smooth', block: 'start' });
}
/* ---------- 나의 노하우 ---------- */
let editing = null, qi = 0;
const stored = (k, d) => { try { return JSON.parse(localStorage.getItem('lawpack-' + k)) || d; } catch { return d; } };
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
  const same = (a, b, F) => F.every(k => (a[k] || '').trim() === (b[k] || '').trim());
  const ck = ['area', 'sure', ...C.CARD.map(x => x[0])], sk = ['name', 'area', 'side', 'stage', 'done', 'date', ...C.CASE.map(x => x[0])], yk = C.STYLE.map(x => x[0]);
  const clash = (mine, theirs, F) => theirs.some(t => { const m = mine.find(x => x.id === t.id); return m && !same(m, t, F); });
  const styleClash = got.style && hasStyle() && !same(style, got.style, yk);
  const useZip = (clash(cards, got.cards, ck) || clash(cases, got.cases, sk) || styleClash) && confirm('묶음에 든 내 글(스타일·노하우·사건 계획)이 이 화면의 글과 다릅니다.\n\n확인: 묶음의 글로 바꾸기\n취소: 이 화면의 글 그대로 두기');
  const merge = (mine, theirs) => { for (const t of theirs) { const i = mine.findIndex(x => x.id === t.id); if (i < 0) mine.push(t); else if (useZip) mine[i] = t; } };
  merge(cards, got.cards); merge(cases, got.cases);
  if (got.style && (useZip || !hasStyle())) style = got.style;
  fill(); fillCase(); drawStyle(); saveCards(); drawCards(); drawCases();
}
const ASK = ['사건을 처음 받으면 무엇부터 확인하나요?', '받지 말아야 할 사건은 어떻게 알아보나요?', '불리한 사실은 먼저 밝히나요, 기다리나요?', '주위적 주장과 예비적 주장은 어떻게 나누나요?', '상대방 서면에서 가장 먼저 찾는 약점은 무엇인가요?', '증인신문에서 꼭 지키는 것은 무엇인가요?', '석명이나 문서제출명령은 언제 신청하나요?', '조정을 받아들일지는 무엇으로 정하나요?', '재판부의 태도를 보고 전략을 바꾼 적이 있나요?', '서면에서 일부러 쓰지 않는 말은 무엇인가요?', '항소할지 말지는 무엇으로 정하나요?', '졌던 사건에서 배워 지금은 다르게 하는 것은 무엇인가요?'];
const ask = () => { $('ask').textContent = ASK[qi % ASK.length]; };
const fill = c => { ['area', ...C.CARD.map(x => x[0])].forEach(k => { $('k-' + k).value = c?.[k] || ''; }); $('k-sure').value = c?.sure || C.SURE[1]; editing = c || null; $('k-save').textContent = c ? '고친 내용 저장' : '노하우 저장'; $('k-cancel').hidden = !c; };
function drawCards() {
  $('cards').replaceChildren(...cards.map(c => el('li', {}, el('div', { className: 'top' }, el('strong', { textContent: c.when }), el('span', { className: 'acts' },
    el('button', { type: 'button', className: 'x', textContent: '고치기', onclick: () => { fill(c); $('k-when').focus(); } }),
    el('button', { type: 'button', className: 'x', textContent: '지우기', onclick: () => { if (confirm('이 노하우를 지울까요?')) { cards = cards.filter(x => x !== c); if (editing === c) fill(); saveCards(); drawCards(); } } }))),
    el('p', { className: 'sub', textContent: c.how }))));
  $('kcount').textContent = cards.length ? `저장한 노하우 ${cards.length}개` : ''; draw();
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
  $('style').replaceChildren(...C.STYLE.map(([k, t, ph]) => el('label', {}, t, el('textarea', { rows: 3, value: style[k] || '', placeholder: ph, oninput: e => { style[k] = e.target.value; saveCards(); draw(); } }))));
}

/* ---------- 사건별 진행 계획 ---------- */
let editCase = null;
const CF = ['name', 'area', 'side', 'stage', 'done', 'date', ...C.CASE.map(x => x[0])];
const MAIN = ['goal', 'issue', 'plan', 'todo'];
for (const [k, t, ph] of C.CASE) $(MAIN.includes(k) ? 'c-main' : 'c-more').append(el('label', {}, t, el('textarea', { id: 'c-' + k, rows: k === 'plan' ? 5 : 3, placeholder: ph, required: k === 'plan' })));
for (const [id, list] of [['c-side', C.SIDES], ['c-stage', C.STAGES]]) $(id).append(...list.map(t => el('option', { value: t, textContent: t })));
function fillCase(c) {
  CF.forEach(k => { $('c-' + k).value = c?.[k] || ''; });
  if (!c?.side) $('c-side').value = C.SIDES[0]; if (!c?.stage) $('c-stage').value = C.STAGES[0]; $('c-done').value = c?.done || 'no';
  editCase = c || null; $('c-save').textContent = c ? '고친 내용 저장' : '사건 저장'; $('c-cancel').hidden = !c;
}
function drawCases() {
  $('cases').replaceChildren(...cases.map(c => el('li', {}, el('div', { className: 'top' }, el('strong', { textContent: c.name }), el('span', { className: 'acts' },
    el('button', { type: 'button', className: 'x', textContent: '고치기', onclick: () => { fillCase(c); $('c-name').focus(); } }),
    el('button', { type: 'button', className: 'x', textContent: '지우기', onclick: () => { if (confirm(`"${c.name}" 계획을 지울까요?`)) { cases = cases.filter(x => x !== c); if (editCase === c) fillCase(); saveCards(); drawCases(); } } }))),
    el('p', { className: 'sub', textContent: [c.side, c.stage, c.done === 'yes' ? '끝남' : '진행 중', c.date && `다음 기일 ${c.date}`].filter(Boolean).join(' · ') }), el('p', { textContent: c.plan }))));
  $('ccount').textContent = cases.length ? `저장한 사건 ${cases.length}건` : ''; draw();
}
$('case').onsubmit = e => {
  e.preventDefault(); const c = editCase || { id: 'C' + Date.now().toString(36) };
  CF.forEach(k => { c[k] = $('c-' + k).value.trim(); });
  if (!editCase) cases.push(c);
  saveCards(); fillCase(); drawCases();
};
$('c-cancel').onclick = () => fillCase();
$('wipe').onclick = () => {
  if (!confirm('이 브라우저에 저장된 나의 스타일, 노하우, 사건 계획을 모두 지울까요?\n내려받은 묶음(zip)은 지워지지 않습니다.')) return;
  cards = []; cases = []; style = {}; saveCards(); fill(); fillCase(); drawStyle(); drawCards(); drawCases();
};
$('pick').onchange = e => { addFiles([...e.target.files]); e.target.value = ''; };
const drop = $('drop');
addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('on'); });
addEventListener('dragleave', e => { if (!e.relatedTarget) drop.classList.remove('on'); });
addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('on'); if (!running) addFiles([...e.dataTransfer.files]); });
$('go').onclick = run;
$('stop').onclick = () => { stop = true; $('stop').hidden = true; };
$('save').onclick = () => { const a = el('a', { href: URL.createObjectURL(zipBlob), download: '법률자료.zip' }); document.body.append(a); a.click(); a.remove(); };
addEventListener('beforeunload', e => { if (running) e.preventDefault(); });
fill(); fillCase(); drawStyle(); drawCards(); drawCases();
