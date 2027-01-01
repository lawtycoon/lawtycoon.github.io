// 문서 형식을 유지한 채 글자만 가린다 (docx, hwpx) + 옛 한글 파일(hwp) 읽기 + 간단한 docx 만들기
import JSZip from 'jszip';
import * as CFB from 'cfb';
import { Inflate } from 'pako';

const parse = s => new DOMParser().parseFromString(s, 'application/xml');
const text = d => { const s = new XMLSerializer().serializeToString(d); return /^<\?xml/.test(s) ? s : '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' + s; };
const PNG1 = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg=='), c => c.charCodeAt(0));

// 한 이름이 여러 조각(글꼴 단위)으로 나뉘어 있어도 이어 붙여서 가린다
function maskXml(doc, f) {
  const T = new Set(['t', 'delText', 'instrText']), BR = new Set(['tab', 'br', 'cr', 'ptab', 'lineBreak']);
  const cur = new Map(), segs = [], up = (n, names) => { while (n && n.nodeType === 1 || n && n.nodeType === 3) { if (n.nodeType === 1 && names.has(n.localName)) return n; n = n.parentNode; } return null; };
  const P = new Set(['p']), w = doc.createTreeWalker(doc, 5);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    if (n.nodeType === 1) { if (BR.has(n.localName)) { const p = up(n.parentNode, P); if (p && up(n.parentNode, new Set(['r', 't', 'run']))) cur.delete(p); } continue; }
    if (!up(n.parentNode, T)) continue;
    const p = up(n.parentNode, P); if (!p) continue;
    if (!cur.has(p)) { const s = { p, nodes: [] }; cur.set(p, s); segs.push(s); }
    cur.get(p).nodes.push(n);
  }
  let changed = 0;
  for (const { p, nodes } of segs) {
    const a = nodes.map(n => n.data).join(''), b = f(a); if (a === b) continue; changed++;
    let i = 0, j = 0; const m = Math.min(a.length, b.length);
    while (i < m && a[i] === b[i]) i++;
    while (j < m - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
    const mid = b.slice(i, b.length - j), tail = a.length - j; let s = 0, put = false;
    nodes.forEach((n, k) => {
      const e = s + n.data.length, here = !put && (i < e || k === nodes.length - 1); let v = a.slice(s, Math.max(s, Math.min(e, i)));
      if (here) { v += mid; put = true; }
      v += a.slice(Math.max(s, tail), Math.max(e, tail)); s = e; n.data = v;
      if (n.parentNode.namespaceURI?.includes('wordprocessingml')) n.parentNode.setAttributeNS('http://www.w3.org/XML/1998/namespace', 'xml:space', 'preserve');
    });
    // 한글이 줄 배치를 다시 계산하도록 저장된 배치를 지운다
    for (const c of [...p.children]) if (c.localName === 'linesegarray') c.remove();
  }
  return changed;
}
const blank = (doc, names) => { for (const e of doc.getElementsByTagName('*')) if (names.has(e.localName)) e.textContent = ''; };

export async function maskOffice(file, ext, f) {
  const z = await JSZip.loadAsync(file), warn = []; const names = Object.keys(z.files).filter(n => !z.files[n].dir);
  // 도장, 신분증, 캡처에는 이름이 들어 있을 수 있어 그림은 빈 그림으로 바꾼다
  let pics = 0; const swap = new Map(), RASTER = /\.(png|jpe?g|gif|bmp|tiff?|emf|wmf|svg|webp|heic)$/i;
  for (const n of names) if (RASTER.test(n) && /^(?:word\/media|BinData)\//i.test(n)) { const to = n.replace(/\.([^.]+)$/, '_$1.png'); swap.set(n.split('/').pop(), to.split('/').pop()); z.remove(n); z.file(to, PNG1); pics++; } else if (/^docProps\/thumbnail/i.test(n)) z.file(n, PNG1);
  const fix = s => { for (const [a, b] of swap) s = s.split(a + '"').join(b + '"'); return s; };
  const edit = async (n, fn) => { const d = parse(await z.file(n).async('string')); if (d.getElementsByTagName('parsererror').length) throw new Error('문서 안을 읽지 못했습니다.'); fn(d); z.file(n, text(d)); };
  for (const n of names) {
    if (!z.file(n)) continue;
    if (ext === 'docx') {
      if (/^word\/(document|header\d*|footer\d*|footnotes|endnotes|comments)\.xml$/.test(n)) await edit(n, d => {
        maskXml(d, f); for (const e of d.getElementsByTagName('*')) for (const a of [...e.attributes]) if (/^(author|initials)$/.test(a.localName)) a.value = '가림'; else if (/^(descr|title|alias|tag)$/.test(a.localName)) a.value = f(a.value);
      });
      else if (/^word\/people\.xml$/.test(n)) await edit(n, d => { for (const e of d.getElementsByTagName('*')) for (const a of [...e.attributes]) if (/^(author|userId)$/.test(a.localName)) a.value = '가림'; });
      else if (/^docProps\/(core|app)\.xml$/.test(n)) await edit(n, d => blank(d, new Set(['creator', 'lastModifiedBy', 'title', 'subject', 'keywords', 'description', 'Company', 'Manager'])));
      else if (/^docProps\/custom\.xml$/.test(n)) await edit(n, d => blank(d, new Set(['lpwstr', 'lpstr', 'bstr'])));
      else if (/\.rels$/.test(n)) { const s = await z.file(n).async('string'); z.file(n, fix(s).replace(/mailto:[^"]*/g, 'mailto:hidden')); }
      else if (/^word\/media\//.test(n)) warn.push('그림');
      else if (/^word\/(embeddings|charts|diagrams)\//.test(n)) warn.push('끼워 넣은 표·도형');
    } else {
      if (/^Contents\/(section\d+|masterpage\d+)\.xml$/i.test(n)) await edit(n, d => maskXml(d, f));
      else if (/^Contents\/content\.hpf$/i.test(n)) await edit(n, d => { for (const e of d.getElementsByTagName('*')) if (e.localName === 'title' || (e.localName === 'meta' && /^(creator|subject|description|lastsaveby|keyword)$/i.test(e.getAttribute('name') || ''))) e.textContent = ''; });
      else if (/^Preview\/PrvText\.txt$/i.test(n)) z.file(n, f(await z.file(n).async('string')));
      else if (/^Preview\/PrvImage/i.test(n)) z.file(n, PNG1);
      else if (/^BinData\//i.test(n)) warn.push('그림');
      else if (/^(DocHistory|Contents\/history)/i.test(n)) warn.push('문서 이력');
    }
  }
  if (pics && ext === 'docx') { const c = '[Content_Types].xml', s = await z.file(c).async('string'); if (!/Extension="png"/i.test(s)) z.file(c, s.replace(/(<Types[^>]*>)/, '$1<Default Extension="png" ContentType="image/png"/>')); }
  if (pics && ext === 'hwpx') for (const n of names) if (/content\.hpf$/i.test(n)) z.file(n, fix(await z.file(n).async('string')).replace(/(href="BinData\/[^"]*\.png"[^>]*?media-type=")[^"]*/g, '$1image/png').replace(/(media-type=")[^"]*("[^>]*?href="BinData\/[^"]*\.png")/g, '$1image/png$2'));
  if (z.file('mimetype')) z.file('mimetype', await z.file('mimetype').async('uint8array'), { compression: 'STORE' });
  const mime = ext === 'docx' ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' : 'application/hwp+zip';
  return { blob: await z.generateAsync({ type: 'blob', compression: 'DEFLATE', mimeType: mime }), warn: [...new Set(warn)], pics };
}
// 저장하기 직전, 만든 파일 안을 다시 뒤져 남은 이름을 찾는다
export async function leftovers(blob, names) {
  const z = await JSZip.loadAsync(blob); let all = '';
  for (const n in z.files) if (/\.(xml|txt|hpf|rels)$/i.test(n)) all += (await z.file(n).async('string')).replace(/<[^>]+>/g, '') + '\n';
  return names.filter(n => all.includes(n));
}

const esc = s => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export async function makeDocx(paras) {
  const z = new JSZip(), W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main', R = 'http://schemas.openxmlformats.org/package/2006/relationships', H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  z.file('[Content_Types].xml', H + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
  z.file('_rels/.rels', `${H}<Relationships xmlns="${R}"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`);
  const font = '<w:rFonts w:ascii="바탕" w:hAnsi="바탕" w:eastAsia="바탕"/>';
  z.file('word/document.xml', `${H}<w:document xmlns:w="${W}"><w:body>${paras.map(p => `<w:p><w:pPr><w:spacing w:after="120" w:line="384" w:lineRule="auto"/></w:pPr><w:r><w:rPr>${font}${p.b ? '<w:b/>' : ''}<w:sz w:val="24"/></w:rPr><w:t xml:space="preserve">${esc(p.t)}</w:t></w:r></w:p>`).join('')}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1701" w:right="1417" w:bottom="1417" w:left="1417" w:header="851" w:footer="851" w:gutter="0"/></w:sectPr></w:body></w:document>`);
  return z.generateAsync({ type: 'blob', compression: 'DEFLATE', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
}

/* 옛 한글 파일(HWP 5.0): 본문 글자만 꺼낸다 */
export async function readHwp(buf) {
  let c; try { c = CFB.read(new Uint8Array(buf), { type: 'array' }); } catch { throw new Error('아주 오래된 한글 파일(3.0 이하)이거나 손상된 파일입니다. 한글에서 hwpx로 저장해 주세요.'); }
  const get = n => { const e = CFB.find(c, n); return e && new Uint8Array(e.content); }, head = get('/FileHeader');
  if (!head) throw new Error('한글 파일이 아닙니다.');
  const flags = head[36];
  if (flags & 2) throw new Error('암호가 걸린 한글 파일입니다. 암호를 풀고 저장해서 넣어 주세요.');
  if (flags & 4) throw new Error('배포용 한글 문서라 읽을 수 없습니다. PDF로 저장해서 넣어 주세요.');
  const out = [];
  for (let i = 0; ; i++) {
    let d = get(`/BodyText/Section${i}`); if (!d) break;
    if (flags & 1) { const inf = new Inflate({ raw: true }); inf.push(d, 2); if (inf.err || !inf.result?.length) throw new Error('한글 파일의 본문을 풀지 못했습니다. hwpx로 저장해서 넣어 주세요.'); d = inf.result; }
    const v = new DataView(d.buffer, d.byteOffset, d.byteLength);
    for (let p = 0; p + 4 <= d.length;) {
      const h = v.getUint32(p, true); p += 4; let size = h >>> 20; if (size === 0xfff) { size = v.getUint32(p, true); p += 4; }
      if ((h & 0x3ff) === 67) {
        let s = '';
        for (let q = p; q + 2 <= p + size && q + 2 <= d.length; q += 2) {
          const ch = v.getUint16(q, true);
          if (ch >= 32) s += String.fromCharCode(ch); else if (ch === 10) s += '\n'; else if (ch === 30 || ch === 31) s += ' '; else if (ch === 24) s += '-';
          else if (ch === 0 || ch === 13 || ch > 24) ; else { if (ch === 9) s += '\t'; q += 14; }
        }
        out.push(...s.split('\n'));
      }
      p += size;
    }
  }
  if (!out.some(t => t.trim())) throw new Error('한글 파일에서 글을 찾지 못했습니다. PDF로 저장해서 넣어 주세요.');
  return out;
}

// 가린 초안 파일을 모양 그대로 두고 글자만 실명으로 되돌린다
export async function backOffice(file, ext, f) {
  const z = await JSZip.loadAsync(file), re = ext === 'docx' ? /^word\/(document|header\d*|footer\d*|footnotes|endnotes)\.xml$/ : /^Contents\/(section\d+|masterpage\d+)\.xml$/i;
  for (const n of Object.keys(z.files)) if (re.test(n)) { const d = parse(await z.file(n).async('string')); if (d.getElementsByTagName('parsererror').length) throw new Error('문서 안을 읽지 못했습니다.'); maskXml(d, f); z.file(n, text(d)); } else if (/^Preview\/PrvText\.txt$/i.test(n)) z.file(n, f(await z.file(n).async('string')));
  return z.generateAsync({ type: 'blob', compression: 'DEFLATE', mimeType: file.type || 'application/octet-stream' });
}
