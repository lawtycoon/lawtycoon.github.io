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
async function write0(root, path, data) {
  const ps = path.split('/'), name = ps.pop(), d = await dirOf(root, ps, true), w = await (await d.getFileHandle(name, { create: true })).createWritable();
  await w.write(data); await w.close();
}
// 이미 고친 파일을 덮어쓰지 않도록, 같은 이름이 있으면 번호를 붙여 새로 만든다
async function writeNew0(root, path, data) {
  const ps = path.split('/'), name = ps.pop(), d = await dirOf(root, ps, true), [, a, b] = name.match(/^(.*?)(\.[^.]+)?$/); let n = name, k = 2;
  for (;;) { try { await d.getFileHandle(n); } catch (e) { if (e.name === 'NotFoundError') break; throw e; } n = `${a} (${k++})${b || ''}`; }
  // 새로 만들던 파일을 다 쓰지 못하면 빈 파일을 남기지 않는다
  try { const w = await (await d.getFileHandle(n, { create: true })).createWritable(); await w.write(data); await w.close(); } catch (e) { await d.removeEntry(n).catch(() => {}); throw e; }
  return [...ps, n].join('/');
}
async function remove0(root, path) {
  const ps = path.split('/');
  try { await (await dirOf(root, ps.slice(0, -1), false)).removeEntry(ps.pop()); } catch { return; }
  // 비게 된 폴더만 지운다 (비어 있지 않으면 지워지지 않는다)
  while (ps.length > 1) { const n = ps.pop(); try { await (await dirOf(root, ps, false)).removeEntry(n); } catch { return; } }
}
async function readMd0(root, top) {
  const out = {}; let d; try { d = await dirOf(root, top.split('/'), false); } catch { return out; }
  const walk = async (h, pre) => { for await (const [n, e] of h.entries()) { if (e.kind === 'directory') await walk(e, pre + n + '/'); else if (/\.md$/i.test(n)) out[pre + n] = await (await e.getFile()).text(); } };
  await walk(d, ''); return out;
}
// 한 폴더 안의 모든 파일: [[하위 경로, 파일], ...]
async function list0(root, path) {
  const out = []; let d; try { d = await dirOf(root, path.split('/'), false); } catch { return out; }
  const walk = async (h, pre) => { for await (const [n, e] of h.entries()) e.kind === 'directory' ? await walk(e, pre + n + '/') : out.push([pre + n, await e.getFile()]); };
  await walk(d, ''); return out;
}
async function mkdirs0(root, paths) { for (const p of paths) await dirOf(root, p.split('/'), true); }
export async function names(root) { const o = []; for await (const [n] of root.entries()) o.push(n); return o; }
export const has = async (root, path) => { const ps = path.split('/'), n = ps.pop(); try { return await (await (await dirOf(root, ps, false)).getFileHandle(n)).getFile(); } catch { return null; } };
// 같은 이름에 내용까지 같은 파일이 있으면 이미 넣은 것으로 본다. 내용이 다르면 둘 다 남긴다
const same = async (a, b) => { if (a.size !== b.size) return false; const [x, y] = (await Promise.all([a.arrayBuffer(), b.arrayBuffer()])).map(v => new Uint8Array(v)); return x.every((v, i) => v === y[i]); };
export async function writeOnce(root, path, file) {
  const [, a, b] = path.match(/^(.*?)(\.[^./]+)?$/);
  for (let k = 1, p = path; ; p = `${a} (${++k})${b || ''}`) { const old = await has(root, p); if (!old) return [await writeNew(root, path, file), true]; if (await same(old, file)) return [p, false]; }
}
// 그 폴더에 이름이 달라도 내용이 똑같은 파일이 있으면 그 자리를 돌려준다
export async function twin(root, dir, file) { try { for await (const [n, h] of (await dirOf(root, dir.split('/'), false)).entries()) if (h.kind === 'file' && await same(await h.getFile(), file)) return `${dir}/${n}`; } catch {} return ''; }
export async function dirs(root, path) { try { const o = []; for await (const [n, h] of (path ? await dirOf(root, path.split('/'), false) : root).entries()) if (h.kind === 'directory') o.push(n); return o; } catch { return []; } }
// 안이 모두 빈 폴더일 때만 치운다. 파일이 하나라도 있으면 그 폴더는 남는다
async function prune0(root, path) {
  const ps = path.split('/'), name = ps.pop(); let up, d; try { up = ps.length ? await dirOf(root, ps, false) : root; d = await up.getDirectoryHandle(name); } catch { return; }
  const inside = []; for await (const [n, h] of d.entries()) if (h.kind === 'directory') inside.push(n); for (const n of inside) await prune0(root, `${path}/${n}`); try { await up.removeEntry(name); } catch {}
}
// 쓰는 일과 빈 폴더를 치우는 일이 겹치면 방금 만든 폴더가 사라질 수 있어, 파일 작업은 한 번에 하나씩 한다
let last = Promise.resolve(); const turn = f => (...a) => { const r = last.then(() => f(...a)); last = r.catch(() => {}); return r; };
export const write = turn(write0), writeNew = turn(writeNew0), remove = turn(remove0), list = turn(list0), readMd = turn(readMd0), mkdirs = turn(mkdirs0), prune = turn(prune0);
