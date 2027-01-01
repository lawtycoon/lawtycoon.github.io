import { paintLobes } from './engine/lobes.js';
import { mottled } from './engine/lobes/mottled.js';
import plan from './plan.json' with { type: 'json' };
const K = globalThis.location.pathname.includes('x') ? 0 : 0;
export const EXTRA = { hero: [0xffffff, 0xe6f6fa, 0xc4e6f0, 0xffe27a, 0xfff3b8, 0x8fe3ea, 0x157f9c, 0xfff6dc], sea: [0x8fe3ea, 0x15859f, 0x6fb04c, 0xffffff, 0xffd84a, 0xff9dc4, 0xfff6dc], town: [0xffffff, 0xe6f6fa, 0xc4e6f0, 0x6fb04c, 0xffd84a, 0xff9dc4], space: [0xffe9a0, 0xffffff, 0x8f9be0, 0xffd84a, 0xd99a2e, 0x6c78b0], candy: [0xffffff, 0xff7db0, 0xffd84a, 0x4cc3ea, 0x9a6bff, 0xe693b4, 0xfff6dc] }[NAME];
export const stage = { name: 'extra', paint(ctx) {
  const [W, H] = plan.size, L = ctx.layers, names = Object.keys(L), sky = L[names[0]], top = L[names[names.length - 1]];
  sky.brush({ z: 1, mat: { unlit: true }, ztest: false }); const rng = (i, j = 0) => { const v = Math.sin(i * 127.1 + j * 311.7 + 3.3) * 43758.5; return v - Math.floor(v); };
  const ink = (pb, unlit, z) => pb.brush({ z: 0.3, nx: 0, ny: 0, occ: 0, emis: 0, ztest: false });
  const row = (pb, x, y, w, col) => { for (let i = 0; i < w; i++) if (x + i >= 0 && x + i < W && y >= 0 && y < H) pb.put(x + i | 0, y | 0, col); };
  const is = (pb, x, y, set) => set.has(pb.colorAt(x, y));
  if (NAME === 'hero' || NAME === 'town') {
    const disc = (cx, cy, r, col) => { for (let y = -r; y <= r; y++) { const w = Math.round(Math.sqrt(r * r - y * y + r * .6)); row(sky, cx - w, cy + y, 2 * w + 1, col); } };
    if (NAME === 'hero') { disc(226, 38, 11, 0xfff3b8); disc(226, 38, 9, 0xffe27a); }
    paintLobes(sky, { laid: mottled({ cell: NAME === 'hero' ? [64, 20] : [50, 14], cover: .4, belly: 3 }), box: [0, 4, W, NAME === 'hero' ? 46 : 22], colors: [0xffffff, 0xffffff, 0xe6f6fa, 0xc4e6f0], sun: [1, .8], seed: 11 });
  }
  const waves = (y0, y1, n, free) => { ink(top, 0, .5); for (let i = 0; i < n; i++) { const t = rng(i), y = Math.round(y0 + (y1 - y0) * t), x = Math.round(rng(i, 1) * W), w = 4 + Math.round(rng(i, 2) * 7); let ok = 1; for (let k = -2; k < w + 3; k++) if (x + k < 0 || x + k >= W || !free(x + k, y) || !free(x + k, y + 1)) ok = 0; if (!ok) continue; row(top, x + 1, y, w - 2, 0x8fe3ea); row(top, x, y + 1, 1, 0x8fe3ea); row(top, x + w - 1, y + 1, 1, 0x8fe3ea); } };
  const same = (x0, y0) => { const c0 = top.colorAt(x0, y0); return (x, y) => top.colorAt(x, y) === c0; };
  if (NAME === 'hero') waves(103, 138, 90, same(2, 136));
  if (NAME === 'sea') waves(3, 246, 150, same(1, 1));
  const petals = (n, free) => { ink(top, 0, .5); const cs = [0xffffff, 0xffd84a, 0xff9dc4]; for (let i = 0; i < n; i++) { const x = Math.round(rng(i, 5) * W), y = Math.round(rng(i, 6) * H); if (x < 4 || y < 4 || x > W - 5 || y > H - 5 || !free(x, y) || !free(x + 3, y + 3) || !free(x - 3, y - 3)) continue; const k = i % 5; if (k < 2) { const c = cs[i % 3]; row(top, x, y - 1, 1, c); row(top, x - 1, y, 3, c); row(top, x, y + 1, 1, c); row(top, x, y, 1, c === 0xffd84a ? 0xffffff : 0xffd84a); } else { row(top, x, y, 1, 0x6fb04c); row(top, x + 2, y, 1, 0x6fb04c); row(top, x + 1, y + 1, 1, 0x6fb04c); } } };
  const green = (x, y) => { const v = top.colorAt(x, y); return ((v >> 8) & 255) > ((v >> 16) & 255) + 20 && ((v >> 8) & 255) > (v & 255) + 40; };
  if (NAME === 'sea') petals(150, green); if (NAME === 'town') petals(260, green);
  if (NAME === 'space') {
    for (let i = 0; i < 130; i++) { const x = Math.round(rng(i) * W), y = Math.round(rng(i, 1) * H), c = [0xffe9a0, 0xffffff, 0x8f9be0][i % 3]; row(sky, x, y, 1, c); if (i % 9 === 0) { row(sky, x - 1, y, 3, c); row(sky, x, y - 1, 1, c); row(sky, x, y + 1, 1, c); } }
    ink(top, 0, .5); // 고리: 뒤쪽은 별에 가린다
    for (let a = 0; a < 720; a++) { const q = a / 360 * Math.PI, X = Math.cos(q) * 36, Y = Math.sin(q) * 7, x = 25 + X * .95 + Y * .3, y = 190 - X * .3 + Y * .95; if (Y < 0 && Math.hypot(x - 25, y - 190) < 23) continue; row(top, Math.round(x), Math.round(y), 2, 0xffd84a); row(top, Math.round(x), Math.round(y) + 1, 2, 0xd99a2e); }
    for (const [x, y, r] of [[160, 20, 6], [178, 42, 8], [152, 44, 4], [186, 16, 4]]) for (let j = -r; j <= r; j++) { const w = Math.round(Math.sqrt(r * r - j * j)); row(top, x - w, y + j, 2 * w, 0x6c78b0); }
  }
  if (NAME === 'candy') { ink(top, 0, .5); const cs = [0xffffff, 0xffd84a, 0x4cc3ea, 0xff7db0, 0x9a6bff]; for (let i = 0; i < 120; i++) { const x = Math.round(rng(i) * W), y = Math.round(44 + rng(i, 1) * 160), c = cs[i % 5]; if (i % 2) { row(top, x, y, 4, c); row(top, x, y + 1, 4, c); } else for (let k = 0; k < 4; k++) row(top, x, y + k, 2, c); } }
} };
