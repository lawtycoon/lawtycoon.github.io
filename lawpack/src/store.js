// 저장 폴더: 한 번 정하면 그 폴더에 바로 쓰고, 다음에 켤 때 이어서 읽는다
const db = () => new Promise((ok, no) => { const r = indexedDB.open('lawpack', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const kv = async (mode, fn) => { const d = await db(); return new Promise((ok, no) => { const t = d.transaction('kv', mode), q = fn(t.objectStore('kv')); t.oncomplete = () => ok(q.result); t.onerror = () => no(t.error); }); };
export const canFolder = () => 'showDirectoryPicker' in window;
export const saved = () => kv('readonly', s => s.get('dir')).catch(() => null);
export const remember = h => kv('readwrite', s => s.put(h, 'dir')).catch(() => {});
export const put = (k, v) => kv('readwrite', s => v === undefined ? s.delete(k) : s.put(v, k));
export const get = k => kv('readonly', s => s.get(k)).catch(() => null);
export const state = async h => h.queryPermission ? h.queryPermission({ mode: 'readwrite' }) : 'granted';
export const allow = async h => h.requestPermission ? h.requestPermission({ mode: 'readwrite' }) : 'granted';
export const pick = () => window.showDirectoryPicker({ id: 'lawpack', mode: 'readwrite', startIn: 'documents' });

async function dirOf(root, parts, create) { let d = root; for (const p of parts) d = await d.getDirectoryHandle(p, { create }); return d; }
export async function write(root, path, data) {
  const ps = path.split('/'), name = ps.pop(), d = await dirOf(root, ps, true), w = await (await d.getFileHandle(name, { create: true })).createWritable();
  await w.write(data); await w.close();
}
// 이미 고친 파일을 덮어쓰지 않도록, 같은 이름이 있으면 번호를 붙여 새로 만든다
export async function writeNew(root, path, data) {
  const ps = path.split('/'), name = ps.pop(), d = await dirOf(root, ps, true), [, a, b] = name.match(/^(.*?)(\.[^.]+)?$/); let n = name, k = 2;
  for (;;) { try { await d.getFileHandle(n); } catch (e) { if (e.name === 'NotFoundError') break; throw e; } n = `${a} (${k++})${b || ''}`; }
  const w = await (await d.getFileHandle(n, { create: true })).createWritable(); await w.write(data); await w.close(); return [...ps, n].join('/');
}
export async function remove(root, path) {
  const ps = path.split('/');
  try { await (await dirOf(root, ps.slice(0, -1), false)).removeEntry(ps.pop()); } catch { return; }
  // 비게 된 폴더만 지운다 (비어 있지 않으면 지워지지 않는다)
  while (ps.length > 1) { const n = ps.pop(); try { await (await dirOf(root, ps, false)).removeEntry(n); } catch { return; } }
}
export async function readMd(root, top) {
  const out = {}; let d; try { d = await root.getDirectoryHandle(top); } catch { return out; }
  const walk = async (h, pre) => { for await (const [n, e] of h.entries()) { if (e.kind === 'directory') await walk(e, pre + n + '/'); else if (/\.md$/i.test(n)) out[pre + n] = await (await e.getFile()).text(); } };
  await walk(d, ''); return out;
}
// 한 폴더 안의 모든 파일: [[하위 경로, 파일], ...]
export async function list(root, path) {
  const out = []; let d; try { d = await dirOf(root, path.split('/'), false); } catch { return out; }
  const walk = async (h, pre) => { for await (const [n, e] of h.entries()) e.kind === 'directory' ? await walk(e, pre + n + '/') : out.push([pre + n, await e.getFile()]); };
  await walk(d, ''); return out;
}
