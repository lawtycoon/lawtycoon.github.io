import { ID, nos, sameRow } from './ledger.js';
// 이름 대조표 백업: 비밀번호로 잠근 파일 하나. 비밀번호 없이는 아무도(만든 사람도) 열 수 없다
const ITER = 600000, KIND = '또 하나의 나 이름 대조표', enc = new TextEncoder();
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); }, un = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
export const can = () => !!globalThis.crypto?.subtle;
// 열쇠는 밖으로 꺼낼 수 없게 만들어, 이 PC에 두어도 비밀번호를 되찾아 낼 수 없다
export async function makeKey(pw, salt = b64(crypto.getRandomValues(new Uint8Array(16))), iter = ITER) {
  const base = await crypto.subtle.importKey('raw', enc.encode(pw.normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
  return { salt, iter, key: await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: un(salt), iterations: iter }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']) };
}
export async function seal(k, data) {
  const iv = crypto.getRandomValues(new Uint8Array(12)), c = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k.key, enc.encode(JSON.stringify(data)));
  return JSON.stringify({ kind: KIND, v: 1, iter: k.iter, salt: k.salt, iv: b64(iv), data: b64(new Uint8Array(c)) });
}
export async function open(text, pw) {
  let f; try { f = JSON.parse(text); } catch {} if (f?.kind !== KIND || !(f.iter >= 1e5 && f.iter <= 1e7)) throw new Error('이름 대조표 백업 파일이 아닙니다.');
  const k = await makeKey(pw, f.salt, f.iter); let p;
  try { p = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un(f.iv) }, k.key, un(f.data)); } catch { throw new Error('비밀번호가 다르거나 파일이 손상되었습니다.'); }
  return { key: k, data: JSON.parse(new TextDecoder().decode(p)) };
}
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
// 지금 표에 백업을 합친다. 같은 번호를 서로 다른 뜻으로 쓰면 백업을 따르고, 빠지는 것은 lost로 알린다
export function merge(now, bak) {
  const ids = { ...bak.ids }, used = new Set(Object.values(ids)), lost = [], people = [], seqs = new Set(bak.people.map(t => t.seq)), taken = new Set();
  for (const k in now.ids) if (has(ids, k)) { if (ids[k] !== now.ids[k]) lost.push(k.replace(/^g:/, '')); } else if (used.has(now.ids[k])) lost.push(k.replace(/^g:/, '')); else { ids[k] = now.ids[k]; used.add(ids[k]); }
  // 별칭(사건번호1)은 PC마다 뜻이 다를 수 있어, 실제 사건번호나 사건 묶음 이름으로 같은 사건인지 본다
  const row = (o, k) => (o.ledger || []).find(r => 'g:' + r.id === k), real = (o, t) => new Set(t.keys.flatMap(k => /^g:/.test(k) ? (ID.test(k.slice(2)) && row(o, k) ? [...nos(row(o, k)), 'c:' + row(o, k).client] : [k]) : Object.keys(o.ids).filter(n => o.ids[n] === k))), same = (t, b) => { const r = real(now, t); return [...real(bak, b)].some(k => r.has(k)); };
  for (const b of bak.people) {
    const t = now.people.find(t => !taken.has(t) && t.seq === b.seq && same(t, b)); if (!t) { people.push(b); continue; }
    taken.add(t);
    // 백업한 뒤 이름이 더 늘어난 표면 지금 것이 최신이다
    if (Object.keys(b.n).every(n => t.n[n] === b.n[n] || t.n[n] && t.n[n] === t.moved?.[b.n[n]])) { people.push(t); continue; }
    const o = { ...b, n: { ...b.n } }, ls = new Set([...Object.values(b.n), ...Object.keys(b.moved || {}), ...Object.values(b.moved || {})]);
    for (const n in t.n) if (!has(b.n, n)) { if (ls.has(t.n[n])) lost.push(n); else o.n[n] = t.n[n]; } else if (t.n[n] !== b.n[n]) lost.push(n);
    people.push(o);
  }
  for (const t of now.people) if (!taken.has(t)) { if (seqs.has(t.seq) || bak.people.some(b => b.keys.some(k => t.keys.includes(k)))) lost.push(...Object.keys(t.n)); else { people.push(t); seqs.add(t.seq); } }
  const ledger = (bak.ledger || []).map(r => ({ ...r })); for (const r of now.ledger || []) { const t = ledger.find(x => x.id === r.id); if (!t) ledger.push(r); else if (sameRow(t, r)) for (const k in r) t[k] = r[k] || t[k]; else lost.push(`${r.id} ${r.client || r.nick || ''}`.trim()); }
  return { ids, people, ledger, keep: [...new Set([...(bak.keep || []), ...(now.keep || [])])], casedir: { ...(bak.casedir || {}), ...(now.casedir || {}) }, lost: [...new Set(lost)] };
}
