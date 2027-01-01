// @ts-check
// 학습계획표 캐릭터 도감: 동물 친구, 이순신, 세종대왕과 꾸밈 그림. 한 칸에 하나씩, 바탕은 나중에 투명하게 뺄 색이다.
import { createApp, setFrame, withUrlEnv, bakeScene, rampFrom, buildPalette, registerPalette, sheetEnv,
  shapeEllipse, shapeCurve, shapePoly, shapeRect, shapeMove, shapeOp, formRound, formFlat, paintSurface } from './engine/pixelcore.js';

const W = 896, H = 384, KEY = [-0.5, -0.86], BG = 0xff00ff, INK = 0x3a2430;
setFrame(W, H);
const ramps = [], flats = new Set([BG, INK]);
const R = (...c) => { const r = rampFrom(c, 5); ramps.push(r); return r; };
const ORANGE = R(0x7a3018, 0xc85a1e, 0xf79a34, 0xffc060, 0xffe09a), CREAM = R(0x8a6048, 0xcc9c70, 0xf4d8a8, 0xfff0d0, 0xfffaf0), WHITE = R(0x7c7896, 0xb4b4d0, 0xe6e8f4, 0xfafaff, 0xffffff),
  GREEN = R(0x1c5a3a, 0x38904a, 0x6cc458, 0xa4e070, 0xd4f4a0), BROWN = R(0x4a281c, 0x7c4828, 0xb47440, 0xd89c60, 0xf0c490), GRAY = R(0x484c68, 0x70789a, 0xa4aec8, 0xc8d2e4, 0xe8eef8), BLACK = R(0x1c1828, 0x302c40, 0x4a465e, 0x6a6880, 0x9494aa),
  NAVY = R(0x1c2450, 0x2c4080, 0x4468b0, 0x6c98d8, 0xa0c8f0), RED = R(0x601828, 0xa02834, 0xdc4848, 0xf87c68, 0xffb0a0), BLUE = R(0x1c3878, 0x2c60b4, 0x4a94e4, 0x7cc0f8, 0xb8e4ff), YEL = R(0x8a5010, 0xc88a1c, 0xf8c838, 0xffe470, 0xfff6b8),
  SKIN = R(0xa06050, 0xdc9880, 0xfad0b0, 0xffe4cc, 0xfff4e6), GLASS = R(0x5c88b8, 0x8cb8dc, 0xc0e4f8, 0xe0f6ff, 0xffffff), PINK = R(0xa04868, 0xdc7890, 0xfcaab8, 0xffccd4, 0xffe8ec), STONE = R(0x50506c, 0x7c80a0, 0xb0b4cc, 0xd4d8e6, 0xf0f2f8), LEAF = R(0x1c5038, 0x2c7c44, 0x54b04c, 0x8cd460, 0xc4f090);

let P, cx, z, oy = 0;
const box = (s, k = 0) => [s.x - s.w * k, s.y - s.h * k, s.w * (1 + 2 * k), s.h * (1 + 2 * k)];
/** 모양 하나: 어두운 테두리 한 픽셀을 두르고, 둥근 형태와 재질을 준다 */
function put(s, ramp, o = {}) {
  z -= 0.004;
  if (o.line !== 0) for (const [x, y] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) flat(shapeMove(s, x, y), o.ink ?? INK, 1);
  const form = o.flat ? formFlat() : formRound({ of: o.of ?? 'sphere', box: o.box ?? box(s, o.round ? 0.02 : 0.24), light: KEY, tilt: o.tilt ?? [0.62, -0.5], depth: 0, bands: o.bands ?? 4 });
  paintSurface(P, s, form, { ramp, body: o.body ?? 2, occ: 0, light: { ramp: true, contrast: o.contrast ?? 1.5 } }, { z, clip: o.clip ?? null });
  return s;
}
function flat(s, c, keep = 0) { if (!keep) z -= 0.004; flats.add(c); paintSurface(P, s, formFlat(), { ramp: [c], body: 0, occ: 0, light: { unlit: true } }, { z }); }
const pts = (p) => p.map(([x, y]) => [cx + x, oy + y]);
const flip = (p, s) => p.map(([x, y]) => [x * s, y]);
const E = (x, y, rx, ry, r, o) => put(shapeEllipse(cx + x, oy + y, rx, ry), r, { round: 1, ...o });
const C = (p, r, o) => put(shapeCurve(pts(p), { closed: true }), r, o);
const G = (p, r, o) => put(shapePoly(pts(p).flat()), r, o);
const L = (p, w, r, o) => put(shapeCurve(pts(p), { width: w }), r, o);
const B = (x, y, w, h, r, o) => put(shapeRect(Math.round(cx + x), Math.round(oy + y), w, h), r, { of: 'cylinder', ...o });
const e = (x, y, rx, ry, c) => flat(shapeEllipse(cx + x, oy + y, rx, ry), c);
const b = (x, y, w, h, c) => flat(shapeRect(Math.round(cx + x), Math.round(oy + y), w, h), c);
const l = (p, w, c) => flat(shapeCurve(pts(p), { width: w }), c);
const two = (f) => { f(-1); f(1); };

/** 눈, 볼: 크고 반짝이는 눈이 그림체의 중심이다 */
function eyes(y, dx = 14, o = {}) {
  two((s) => {
    e(s * dx, y, 5, 6.5, 0x2c1a2c); e(s * dx, y + 3, 3, 2.5, o.iris ?? 0x7a4a5a);
    b(s * dx - 3, y - 5, 3, 3, 0xffffff); b(s * dx + 1, y + 2, 2, 2, 0xffffff);
    if (o.blush !== 0) e(s * (dx + 9), y + 9, 5, 3, o.blush ?? 0xff9c98);
  });
}
function mouth(y, w = 4, c = 0x3a2430) { l([[-w * 2, y], [-w, y + 3], [0, y], [w, y + 3], [w * 2, y]], 1.6, c); }
function animal(c, o) {
  o.tail?.();
  two((s) => E(s * 11, 119, 9, 6, o.feet ?? c));
  E(0, 99, 20, 21, c); if (o.belly) E(0, 102, 13, 16, o.belly, { line: 0 });
  o.coat?.();
  two((s) => C(flip([[15, 84], [22, 86], [29, 98], [28, 106], [21, 106], [16, 97]], s), o.arms ?? c));
  o.ears?.(); E(0, 50, 36, 31, c, { bands: 5 });
  o.face?.();
}
const round = (c, i) => two((s) => { E(s * 28, 24, 12, 12, c); if (i) E(s * 28, 25, 7, 7, i, { line: 0 }); });
const pointy = (c, i) => two((s) => { C(flip([[10, 26], [20, 6], [31, 2], [36, 20], [35, 44]], s), c); G(flip([[19, 22], [28, 9], [32, 28]], s), i, { line: 0, flat: 1 }); });
const scarf = (r) => { C([[-21, 78], [0, 84], [21, 78], [22, 86], [0, 93], [-22, 86]], r); C([[8, 88], [16, 86], [20, 104], [12, 106]], r); };

/** 콧수염은 끝이 살짝 올라가고, 그 아래 웃는 입과 턱수염 */
function beard(y, k = 1, c = BLACK) {
  two((s) => C(flip([[0, y], [5, y - 2], [12, y - 3], [11, y + 1], [5, y + 2]], s), c, { line: 0, flat: 1 }));
  C([[-5, y + 4], [5, y + 4], [2, y + 8], [-2, y + 8]], RED, { ink: 0x3a2430, flat: 1 }); C([[-4, y + 11], [4, y + 11], [3, y + 13 + k * 3], [0, y + 15 + k * 4], [-3, y + 13 + k * 3]], c, { line: 0, flat: 1 });
}
const brow = (y, w, t, c = 0x3a2430) => two((s) => l(flip([[9, y + t], [19, y]], s), w, c));
const smile = (y) => l([[-6, y], [-3, y + 3], [3, y + 3], [6, y]], 1.8, 0xa03848);
const collar = (c) => { two((s) => G(flip([[-2, 90], [-2, 84], [11, 76], [15, 79]], s), c, { flat: 1, body: 3 })); };
const ribbon = (c, y = 90) => { C([[1, y], [6, y], [9, y + 22], [3, y + 21]], c); C([[0, y], [-5, y], [-9, y + 17], [-3, y + 17]], c); C([[0, y], [9, y - 5], [12, y], [9, y + 4]], c); };
/** 한복 입은 사람: 치마나 도포 자락, 소매, 얼굴까지 */
function person(o) {
  two((s) => E(s * 9, 120, 8, 5, o.shoe ?? BLACK)); o.back?.();
  C([[-15, 82], [15, 82], [o.w ?? 27, 114], [0, 120], [-(o.w ?? 27), 114]], o.skirt); o.fold?.(); C([[-17, 79], [17, 79], [19, 90], [0, o.top2 ?? 96], [-19, 90]], o.top);
  o.body?.(); two((s) => { E(s * 28, 106, 5, 5, SKIN); C(flip([[13, 80], [23, 82], [34, 99], [28, 106], [17, 99]], s), o.sleeve ?? o.top); }); o.hand?.();
  o.hairBack?.(); two((s) => E(s * 31, 56, 5, 6, SKIN)); E(0, 52, 31, 28, SKIN, { bands: 5 }); eyes(56, 13);
}
const CAST = {
  dino() {
    L([[14, 108], [32, 112], [42, 96]], 11, GREEN);
    two((s) => E(s * 12, 118, 10, 7, GREEN)); E(0, 98, 21, 22, GREEN); E(0, 101, 14, 18, CREAM, { line: 0 }); for (const y of [92, 99, 106]) l([[-10, y], [0, y + 2], [10, y]], 1.4, 0xd8a878);
    two((s) => C(flip([[16, 86], [25, 84], [32, 91], [28, 97], [19, 97]], s), GREEN));
    for (const [x, y, s] of [[-31, 32, 1], [-20, 19, 1.1], [-3, 14, 1.2], [14, 18, 1.1]]) G([[x - 7 * s, y + 7], [x - 1, y - 9 * s], [x + 8 * s, y + 7]], ORANGE, { flat: 1, body: 3 });
    C([[-35, 46], [-28, 24], [0, 16], [26, 24], [36, 44], [38, 62], [24, 77], [-4, 80], [-28, 72]], GREEN, { bands: 5 });
    eyes(44, 15, { blush: 0xf0a070 }); b(-4, 54, 2, 2, 0x1c5a3a); b(4, 54, 2, 2, 0x1c5a3a);
    l([[-18, 62], [-8, 69], [4, 70], [20, 62]], 1.8, INK); G([[-11, 67], [-8, 72], [-5, 68]], WHITE, { flat: 1, line: 0, body: 5 }); G([[9, 68], [12, 71], [14, 65]], WHITE, { flat: 1, line: 0, body: 5 });
  },
  space() {
    B(-24, 80, 48, 32, GRAY); two((s) => { E(s * 11, 119, 10, 6, ORANGE); B(s * 11 - 7, 104, 14, 11, WHITE); });
    E(0, 97, 20, 19, WHITE); B(-10, 92, 20, 13, BLUE); e(-5, 98, 2.5, 2.5, 0xf87c68); e(4, 98, 2.5, 2.5, 0xffe470);
    two((s) => { C(flip([[15, 84], [23, 86], [30, 98], [28, 104], [21, 104], [16, 96]], s), WHITE); E(s * 26, 104, 6, 6, ORANGE); });
    two((s) => { C(flip([[5, 30], [6, 8], [12, 1], [19, 6], [18, 30]], s), WHITE); C(flip([[9, 26], [10, 11], [13, 6], [16, 11], [15, 26]], s), PINK, { line: 0 }); });
    E(0, 50, 37, 33, WHITE, { bands: 5 }); E(0, 51, 32, 28, GLASS, { ink: 0x7890b8 }); E(0, 56, 26, 22, WHITE, { ink: 0x98a8cc });
    eyes(55, 11, { iris: 0xa05068 }); E(0, 62, 3, 2, PINK, { line: 0 }); mouth(64, 3);
    l([[-26, 42], [-21, 33], [-14, 28]], 3, 0xffffff); two((s) => E(s * 37, 52, 5, 8, ORANGE));
  },
  tiger() {
    const K = 0x50283a;
    animal(ORANGE, { belly: CREAM, tail() { L([[14, 110], [34, 112], [38, 92]], 8, ORANGE); b(32, 98, 9, 3, K); b(33, 91, 9, 3, K); }, ears: () => round(ORANGE, CREAM), coat: () => two((s) => { b(s * 16 - 3, 95, 6, 2, K); b(s * 16 - 3, 102, 6, 2, K); }),
      face() { G([[-3, 20], [3, 20], [0, 33]], BLACK, { flat: 1, line: 0, body: 1 }); two((s) => { G(flip([[8, 20], [13, 22], [8, 31]], s), BLACK, { flat: 1, line: 0, body: 1 }); G(flip([[35, 42], [35, 47], [27, 46]], s), BLACK, { flat: 1, line: 0, body: 1 }); G(flip([[35, 52], [34, 57], [27, 53]], s), BLACK, { flat: 1, line: 0, body: 1 }); });
        E(0, 65, 15, 10, CREAM, { line: 0 }); eyes(51, 15); E(0, 60, 4, 2.5, PINK, { line: 0, body: 1 }); mouth(63, 3.5); scarf(RED); } });
  },
  puppy() {
    animal(CREAM, { belly: WHITE, tail() { C([[16, 104], [28, 98], [37, 88], [38, 100], [28, 112]], CREAM); }, coat: () => two((s) => L(flip([[13, 79], [16, 92], [14, 108]], s), 5, BLUE)),
      face() { C([[4, 22], [26, 24], [34, 42], [26, 58], [12, 58], [3, 42]], BROWN, { line: 0 }); two((s) => C(flip([[22, 22], [36, 20], [46, 38], [44, 60], [35, 64], [31, 44]], s), BROWN)); E(0, 65, 16, 11, WHITE, { line: 0 }); eyes(50, 14); E(0, 60, 5, 3.5, BLACK, { line: 0 }); b(-2, 58, 2, 1, 0xffffff); C([[-4, 67], [4, 67], [3, 74], [-3, 74]], PINK, { ink: 0xa04868 }); mouth(64, 4); } });
  },
  cat() {
    animal(GRAY, { belly: WHITE, feet: WHITE, arms: GRAY, tail() { L([[12, 112], [32, 114], [39, 98], [34, 86]], 8, GRAY); }, ears: () => pointy(GRAY, PINK),
      face() { for (const x of [-9, 0, 9]) l([[x, 21], [x * 0.9, 31]], 3, 0x70789a); E(0, 65, 14, 9, WHITE, { line: 0 }); eyes(51, 15, { iris: 0x4a9a78 }); E(0, 60, 3, 2, PINK, { line: 0, body: 1 }); mouth(63, 3.5); two((s) => { l(flip([[27, 60], [41, 57]], s), 1.2, 0x606888); l(flip([[27, 65], [41, 66]], s), 1.2, 0x606888); });
        two((s) => C(flip([[2, 85], [14, 79], [16, 92]], s), YEL)); E(0, 86, 4, 4, YEL); } });
  },
  panda() {
    animal(WHITE, { feet: BLACK, arms: BLACK, coat: () => C([[-20, 88], [-14, 79], [14, 79], [20, 88], [0, 93]], BLACK, { line: 0 }), ears: () => round(BLACK),
      face() { two((s) => C(flip([[8, 46], [16, 40], [25, 48], [25, 60], [16, 61], [9, 55]], s), BLACK, { line: 0 })); two((s) => { e(s * 15, 51, 5, 6, 0xffffff); e(s * 15, 51.5, 4, 5, 0x241828); b(s * 15 - 2, 47, 3, 3, 0xffffff); b(s * 15 + 1, 53, 2, 2, 0xffffff); e(s * 27, 65, 5, 3, 0xffa8a8); }); E(0, 61, 4, 2.5, BLACK, { line: 0 }); mouth(64, 3.5);
        L([[33, 82], [28, 118]], 5, LEAF); C([[32, 84], [22, 79], [18, 68], [29, 73]], LEAF); C([[33, 82], [35, 70], [46, 66], [43, 78]], LEAF); E(29, 104, 5, 5, BLACK); } });
  },
  penguin() {
    two((s) => E(s * 11, 120, 11, 5, ORANGE)); E(0, 97, 23, 24, NAVY); E(0, 101, 16, 20, WHITE, { line: 0 });
    two((s) => C(flip([[18, 82], [26, 88], [34, 104], [29, 108], [20, 99]], s), NAVY));
    E(0, 51, 36, 31, NAVY, { bands: 5 }); two((s) => E(s * 11, 52, 17, 20, WHITE, { line: 0 })); E(0, 64, 23, 15, WHITE, { line: 0 });
    eyes(53, 13); C([[-7, 61], [0, 58], [7, 61], [0, 68]], ORANGE); l([[-4, 62], [0, 63], [4, 62]], 1.2, 0xa04818);
    C([[-33, 38], [-26, 16], [0, 7], [26, 16], [33, 38]], BLUE); for (const x of [-16, 0, 16]) l([[x * 0.6, 12], [x, 32]], 1.5, 0x2c60b4); C([[-36, 32], [0, 25], [36, 32], [36, 41], [0, 34], [-36, 41]], WHITE); E(0, 7, 8, 7, WHITE);
  },
  fox() {
    animal(ORANGE, { belly: CREAM, feet: BROWN, arms: ORANGE, tail() { C([[12, 108], [26, 104], [32, 84], [44, 80], [47, 98], [36, 114], [20, 118]], ORANGE); C([[35, 86], [44, 79], [47, 93], [40, 98]], CREAM, { line: 0 }); }, ears: () => pointy(ORANGE, BROWN),
      face() { two((s) => C(flip([[0, 62], [12, 56], [33, 50], [31, 66], [16, 78], [0, 80]], s), CREAM, { line: 0 })); eyes(51, 14); two((s) => { const o = shapeEllipse(cx + s * 14, oy + 51, 11, 11), i = shapeEllipse(cx + s * 14, oy + 51, 9, 9); flat(shapeOp(o, i, 'sub'), 0x5a3038); }); b(-3, 49, 6, 2, 0x5a3038); E(0, 64, 4, 3, BLACK, { line: 0 }); mouth(67, 3.5);
        G([[-20, 92], [0, 96], [0, 113], [-20, 109]], BLUE, { flat: 1 }); G([[0, 96], [20, 92], [20, 109], [0, 113]], BLUE, { flat: 1, body: 4 }); b(-14, 97, 9, 2, 0xffe470); two((s) => E(s * 21, 102, 5, 5, ORANGE)); } });
  },
  yi() {
    two((s) => E(s * 10, 120, 9, 5, BLACK)); L([[28, 78], [31, 118]], 5, BROWN); B(25, 88, 11, 4, YEL);
    C([[-16, 80], [16, 80], [26, 114], [0, 119], [-26, 114]], NAVY); for (let y = 88; y < 114; y += 6) for (let x = -18 + (y % 12 ? 0 : 3); x < 20; x += 6) b(x, y, 3, 2, 0x6c98d8); B(-20, 98, 40, 6, RED); E(0, 101, 5, 5, YEL);
    two((s) => { C(flip([[14, 82], [27, 84], [32, 98], [26, 103], [18, 98]], s), RED); E(s * 27, 102, 5, 5, SKIN); C(flip([[10, 80], [24, 79], [31, 88], [20, 92]], s), YEL); });
    two((s) => C(flip([[22, 34], [36, 38], [37, 66], [28, 76], [22, 62]], s), NAVY)); E(0, 52, 31, 28, SKIN, { bands: 5 });
    eyes(55, 13); l([[-20, 45], [-9, 47]], 3, 0x3a2430); l([[9, 47], [20, 45]], 3, 0x3a2430); beard(66, 1);
    C([[-35, 42], [-28, 20], [0, 11], [28, 20], [35, 42], [0, 37]], NAVY, { bands: 5 }); B(-3, 11, 6, 26, YEL); C([[-36, 38], [0, 32], [36, 38], [36, 46], [0, 40], [-36, 46]], YEL); E(0, 37, 5, 5, RED); two((s) => C(flip([[0, 8], [10, 0], [15, 5], [8, 11]], s), RED)); E(0, 9, 4, 4, YEL);
  },
  sejong() {
    two((s) => E(s * 10, 120, 9, 5, BLACK)); C([[-17, 80], [17, 80], [28, 116], [0, 120], [-28, 116]], RED);
    two((s) => C(flip([[13, 82], [24, 83], [35, 102], [28, 110], [17, 102]], s), RED)); C([[-9, 79], [0, 84], [9, 79], [6, 76], [-6, 76]], WHITE); E(0, 95, 9, 9, YEL); E(0, 95, 5, 5, ORANGE, { line: 0 }); b(-2, 93, 3, 3, 0xfff6b8);
    G([[10, 98], [26, 94], [29, 110], [13, 114]], BLUE, { flat: 1 }); b(16, 101, 7, 2, 0xfff6b8); two((s) => E(s * (s > 0 ? 29 : 27), 107, 5, 5, SKIN));
    two((s) => E(s * 31, 56, 5, 7, SKIN)); E(0, 52, 31, 28, SKIN, { bands: 5 }); eyes(54, 13); l([[-18, 44], [-9, 44]], 2, 0x3a2430); l([[9, 44], [18, 44]], 2, 0x3a2430);
    beard(65, 2);
    two((s) => C(flip([[26, 24], [38, 12], [46, 18], [40, 30], [28, 34]], s), BLACK)); C([[-33, 40], [-29, 22], [0, 17], [29, 22], [33, 40], [0, 35]], BLACK); C([[-18, 24], [-16, 8], [0, 3], [16, 8], [18, 24], [0, 21]], BLACK);
  },
};
/** 꾸밈 그림. 한 칸 140 × 100, 바닥은 y = 92 */
Object.assign(CAST, {
  saimdang() {
    person({ skirt: PINK, top: YEL, w: 31, shoe: WHITE, fold: () => { for (const x of [-14, 0, 14]) l([[x * 0.6, 96], [x, 115]], 1.4, 0xdc7890); }, body: () => { collar(WHITE); ribbon(RED); },
      hairBack() { E(0, 28, 11, 9, BLACK); B(-22, 23, 44, 4, YEL, { of: 'cylinderX' }); two((s) => E(s * 22, 25, 4, 4, RED)); },
      hand() { G([[18, 92], [38, 88], [41, 108], [21, 112]], WHITE, { flat: 1, body: 3 }); l([[25, 108], [28, 100], [27, 95]], 1.5, 0x2c7c44); e(27, 95, 3.4, 3.4, 0xdc4848); e(33, 98, 3, 3, 0xf8c838); L([[-27, 110], [-33, 90]], 3, BROWN); C([[-35, 91], [-31, 90], [-35, 81]], BLACK); two((s) => E(s * (s > 0 ? 30 : 29), 108, 5, 5, SKIN)); } });
    two((s) => C(flip([[0, 23], [20, 27], [32, 42], [32, 56], [26, 46], [14, 36], [0, 29]], s), BLACK)); brow(46, 1.6, 0); smile(68);
  },
  jang() {
    person({ skirt: GREEN, top: GREEN, top2: 90, body: () => { collar(WHITE); B(-20, 98, 40, 5, BROWN); },
      hand() { B(8, 92, 23, 22, STONE, { of: 'cylinder' }); B(5, 88, 29, 6, STONE); B(12, 98, 15, 11, YEL, { flat: 1, body: 3 }); l([[19, 104], [19, 100]], 1.6, 0x3a2430); l([[19, 104], [23, 104]], 1.6, 0x3a2430); E(9, 105, 5, 5, SKIN); E(33, 105, 5, 5, SKIN); } });
    brow(46, 2, 0); beard(66, 0.3); C([[-32, 42], [-28, 27], [0, 20], [28, 27], [32, 42], [0, 36]], BLACK); B(-15, 6, 30, 20, BLACK); C([[-38, 34], [0, 23], [38, 34], [34, 39], [0, 32], [-34, 39]], BLACK); E(0, 29, 4, 3.5, YEL);
  },
  yugwansun() {
    person({ skirt: BLACK, top: WHITE, w: 25, shoe: WHITE, fold: () => { for (const x of [-12, 0, 12]) l([[x * 0.7, 98], [x, 115]], 1.4, 0x302c40); }, body: () => { collar(WHITE); ribbon(BLACK); }, hairBack() { L([[25, 62], [30, 78], [27, 92]], 8, BLACK); E(27, 94, 5, 5, RED); },
      hand() { L([[-32, 114], [-37, 62]], 2.6, BROWN); G([[-54, 62], [-36, 60], [-35, 80], [-53, 82]], WHITE, { flat: 1, body: 4 }); e(-45, 71, 5, 5, 0xdc4848); flat(shapeRect(Math.round(cx - 50), oy + 71, 11, 6), 0x2c60b4); e(-47.5, 71, 2.5, 2.5, 0xdc4848); e(-42.5, 71, 2.5, 2.5, 0x2c60b4); for (const [x, y] of [[-52, 64], [-40, 63], [-52, 77], [-40, 76]]) b(x, y, 3, 1, 0x3a2430); two((s) => E(s * (s > 0 ? 29 : 32), 106, 5, 5, SKIN)); } });
    two((s) => C(flip([[0, 23], [20, 27], [32, 42], [33, 62], [27, 50], [18, 37], [0, 30]], s), BLACK)); brow(46, 2, 0); smile(68);
  },
  gwanggaeto() {
    two((s) => E(s * 10, 120, 9, 5, BROWN)); C([[-22, 82], [22, 82], [37, 114], [0, 117], [-37, 114]], RED); C([[-16, 80], [16, 80], [24, 112], [0, 118], [-24, 112]], GRAY);
    for (let y = 90; y < 112; y += 6) for (let x = -15 + (y % 12 ? 3 : 0); x < 16; x += 6) b(x, y, 3, 2, 0x70789a); B(-20, 99, 40, 5, BROWN); E(0, 101, 5, 5, YEL);
    L([[35, 118], [35, 60]], 3, BROWN); C([[31, 62], [35, 46], [39, 62]], STONE); E(35, 65, 5, 3, RED);
    two((s) => { C(flip([[14, 82], [26, 84], [34, 98], [28, 104], [18, 98]], s), GRAY); E(s * 31, 102, 5, 5, SKIN); C(flip([[10, 80], [24, 79], [31, 88], [20, 92]], s), ORANGE); });
    two((s) => C(flip([[22, 34], [36, 38], [37, 64], [28, 74], [22, 62]], s), GRAY)); E(0, 52, 31, 28, SKIN, { bands: 5 }); eyes(56, 13); brow(45, 3, 2); beard(66, 0.6);
    two((s) => C(flip([[3, 16], [10, 2], [20, 3], [12, 18]], s), WHITE)); C([[-35, 42], [-28, 20], [0, 11], [28, 20], [35, 42], [0, 37]], ORANGE, { bands: 5 }); two((s) => l(flip([[12, 16], [17, 35]], s), 1.6, 0x7c4828));
    C([[-36, 38], [0, 32], [36, 38], [36, 45], [0, 39], [-36, 45]], GRAY); G([[0, 20], [7, 29], [0, 38], [-7, 29]], RED, { flat: 1 });
  },
  heojun() {
    person({ skirt: BLUE, top: BLUE, top2: 90, body: () => { collar(WHITE); B(-20, 97, 40, 4, NAVY); },
      hand() { G([[6, 95], [22, 92], [25, 110], [9, 113]], BROWN, { flat: 1 }); b(11, 99, 7, 2, 0xfff6b8); E(24, 105, 5, 5, SKIN); for (const [x, y] of [[-34, 88], [-27, 85], [-22, 91]]) { L([[-27, 106], [x, y + 3]], 2, LEAF); E(x, y, 5, 6, LEAF); } E(-27, 105, 5, 5, SKIN); } });
    brow(46, 2, 0, 0x606888); beard(66, 1.6, GRAY); B(-15, 4, 30, 24, BLACK); C([[-43, 31], [0, 22], [43, 31], [38, 37], [0, 32], [-38, 37]], BLACK); two((s) => l(flip([[29, 36], [31, 62]], s), 1.6, 0x3a2430)); B(-14, 22, 28, 3, BLUE, { of: 'cylinderX', line: 0 });
  },
  kimgu() {
    person({ skirt: WHITE, top: WHITE, w: 25, body: () => { collar(WHITE); l([[4, 88], [4, 114]], 1.5, 0xb4b4d0); for (const y of [92, 100]) e(0, y, 1.8, 1.8, 0x3a2430); },
      hand() { G([[3, 97], [18, 94], [20, 110], [6, 113]], NAVY, { flat: 1 }); b(8, 100, 6, 2, 0xfff6b8); E(19, 105, 5, 5, SKIN); } });
    two((s) => C(flip([[0, 24], [20, 27], [31, 40], [32, 50], [25, 40], [0, 32]], s), BLACK)); brow(44, 2, 0); smile(69);
    two((s) => { const o = shapeEllipse(cx + s * 13, oy + 56, 11, 11), i = shapeEllipse(cx + s * 13, oy + 56, 9, 9); flat(shapeOp(o, i, 'sub'), 0x3a2430); l(flip([[24, 55], [31, 54]], s), 1.6, 0x3a2430); }); b(-3, 54, 6, 2, 0x3a2430);
  },
});
const PROPS = {
  yi() {
    for (const [x, h, r] of [[-20, 46, 15], [16, 50, 17]]) { B(x - 1, 50 - h / 2 - 12, 3, 46, BROWN); C([[x - r, 12], [x, 9], [x + r, 12], [x + r - 1, 24], [x + r, 38], [x, 41], [x - r, 38], [x - r + 2, 24]], CREAM); for (const y of [19, 26, 33]) l([[x - r + 2, y], [x, y - 1], [x + r - 2, y]], 1.4, 0xcc9c70); e(x, 26, 5.5, 5.5, 0x2c60b4); flat(shapeOp(shapeEllipse(cx + x, oy + 26, 5.5, 5.5), shapeRect(Math.round(cx + x - 7), oy + 19, 14, 7), 'and'), 0xdc4848); e(x - 3, 26, 2, 2, 0xdc4848); e(x + 2.5, 25.5, 2, 2, 0x2c60b4); }
    C([[-46, 64], [-38, 48], [0, 40], [38, 46], [50, 62], [0, 66]], GREEN, { bands: 5 }); for (let r = 0; r < 3; r++) for (let i = -4; i < 5; i++) { const x = i * 10 + (r % 2 ? 5 : 0), y = 47 + r * 6 + Math.abs(x) * 0.1; if (Math.abs(x) < 24 + r * 9) { G([[x - 3, y + 1], [x, y - 3], [x + 3, y + 1]], YEL, { flat: 1, line: 0, body: 4 }); } }
    C([[-50, 64], [0, 62], [54, 60], [44, 82], [34, 88], [-32, 88], [-44, 80]], BROWN, { bands: 5 }); for (const y of [70, 77]) l([[-46, y], [0, y], [48, y - 2]], 1.4, 0x7c4828); for (let x = -30; x < 40; x += 14) { E(x, 74, 4, 4, BLACK); L([[x + 4, 82], [x - 4, 92]], 3, CREAM); }
    L([[-44, 64], [-56, 52], [-54, 38]], 9, GREEN); C([[-48, 30], [-56, 24], [-67, 32], [-68, 40], [-56, 42], [-47, 38]], GREEN); two((s) => G([[-54 + s * 4, 27], [-50 + s * 5, 18], [-50 + s * 4, 28]], YEL, { flat: 1 })); e(-58, 32, 2, 2.5, 0x2c1a2c); L([[-67, 40], [-63, 42], [-58, 42]], 2, RED, { line: 0 });
    C([[-64, 92], [-48, 86], [-32, 91], [-16, 86], [0, 91], [16, 86], [32, 91], [48, 86], [64, 92], [50, 97], [0, 98], [-50, 97]], BLUE); for (const x of [-46, -14, 18, 50]) l([[x - 6, 91], [x, 89], [x + 6, 91]], 2, 0xffffff);
  },
  sejong() {
    B(-50, 82, 100, 9, STONE); B(-42, 76, 84, 7, STONE);
    B(-34, 46, 68, 30, CREAM); for (const x of [-34, -14, 9, 29]) B(x, 46, 5, 30, RED); for (const x of [-27, 16]) { B(x, 52, 11, 20, BROWN); b(x + 2, 55, 3, 14, 0xffe470); b(x + 6, 55, 3, 14, 0xffe470); } B(-7, 50, 14, 26, BROWN); b(-5, 53, 4, 21, 0xfff6b8); b(1, 53, 4, 21, 0xfff6b8); B(-38, 41, 76, 6, LEAF);
    C([[-58, 40], [-36, 32], [-24, 20], [24, 20], [36, 32], [58, 40], [40, 43], [0, 42], [-40, 43]], NAVY, { bands: 5 }); for (let x = -40; x <= 40; x += 8) l([[x * 0.55, 24], [x, 40]], 1.4, 0x1c2450); B(-26, 16, 52, 6, STONE); two((s) => E(s * 27, 17, 4, 5, STONE));
    for (const [x, y, w, r] of [[-62, 84, 26, RED], [-60, 77, 23, BLUE], [-61, 70, 24, YEL]]) { B(x, y, w, 7, r, { of: 'cylinderX' }); b(x + w - 5, y + 2, 4, 3, 0xfffaf0); }
    L([[50, 90], [54, 70], [47, 56]], 4, BROWN); L([[54, 72], [63, 60]], 3, BROWN); for (const [x, y] of [[47, 54], [56, 62], [64, 57], [58, 76], [46, 68]]) { E(x, y, 5, 5, PINK); e(x, y, 1.6, 1.6, 0xffe470); }
  },
  dino() {
    C([[-8, 90], [6, 50], [12, 32], [32, 32], [40, 52], [60, 90]], BROWN, { bands: 5 }); C([[10, 36], [14, 30], [32, 30], [36, 38], [31, 48], [27, 42], [22, 54], [17, 42]], RED); for (const [x, y, r] of [[22, 20, 9], [31, 13, 8], [18, 9, 7]]) E(x, y, r, r - 1, STONE);
    L([[-46, 90], [-42, 66], [-46, 48]], 6, BROWN); for (const [a, c] of [[-1, 0], [1, 0], [-0.7, -1], [0.7, -1]]) C([[-46, 48], [-46 + a * 12, 38 + c * 8], [-46 + a * 23, 46 + c * 9], [-46 + a * 12, 46 + c * 2]], LEAF);
    C([[-64, 92], [-40, 84], [0, 87], [40, 84], [66, 92], [0, 97]], LEAF);
    for (const [x, y, r, m] of [[-18, 76, CREAM, 0x6cc458], [2, 80, GLASS, 0x4a94e4], [22, 78, PINK, 0xdc4848]]) { C([[x, y - 16], [x + 10, y], [x + 7, y + 11], [x, y + 13], [x - 7, y + 11], [x - 10, y]], r); e(x - 3, y - 3, 3, 3, m); e(x + 4, y + 4, 2.5, 2.5, m); e(x - 4, y + 7, 2, 2, m); }
  },
  space() {
    E(42, 30, 17, 16, YEL, { bands: 5 }); e(36, 26, 3, 2.5, 0xc88a1c); e(47, 36, 4, 3, 0xc88a1c); { const o = shapeEllipse(cx + 42, oy + 32, 28, 7), i = shapeEllipse(cx + 42, oy + 30, 22, 4); put(shapeOp(o, i, 'sub'), PINK, { flat: 1 }); } C([[26, 24], [42, 15], [58, 24], [57, 30], [42, 33], [27, 30]], YEL, { line: 0, box: [cx + 25, oy + 14, 34, 33] });
    G([[-22, 84], [-13, 97], [-4, 84]], ORANGE, { flat: 1 }); G([[-17, 84], [-13, 92], [-9, 84]], YEL, { flat: 1, line: 0, body: 4 }); two((s) => C([[-13 + s * 10, 58], [-13 + s * 25, 76], [-13 + s * 24, 86], [-13 + s * 11, 80]], RED));
    C([[-13, 8], [2, 30], [3, 62], [-3, 84], [-23, 84], [-29, 62], [-28, 30]], WHITE, { bands: 5 }); C([[-13, 8], [-2, 23], [0, 29], [-13, 31], [-26, 29], [-24, 23]], RED, { line: 0 }); E(-13, 48, 9, 9, BLUE); E(-13, 48, 6, 6, GLASS, { line: 0 }); b(-17, 44, 4, 3, 0xffffff); B(-26, 71, 26, 4, BLUE, { line: 0 });
    for (const [x, y, r] of [[-50, 24, 7], [22, 70, 6], [-52, 66, 5], [56, 74, 5]]) { const p = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.5 : r; p.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); } G(p, YEL, { flat: 1, body: 4 }); }
  },
};
const CELLS = [];
Object.keys(CAST).forEach((k, i) => CELLS.push({ name: 'hero-' + k, x: (i % 8) * 112, y: Math.floor(i / 8) * 132, w: 112, h: 132, f: CAST[k] }));
Object.keys(PROPS).forEach((k, i) => CELLS.push({ name: 'foot-' + k, x: i * 150, y: 272, w: 150, h: 104, f: PROPS[k] }));

/** 칸마다 제자리에 그린다: 모양의 y 는 칸 위에서 잰다 */
function paintAll(ctx) {
  const base = ctx.layers.surface; P = base; P.brush({ z: 0.99, occ: 0 }); P.rect(0, 0, W, H, BG);
  for (const c of CELLS) { oy = c.y + 3; cx = c.x + Math.round(c.w / 2); z = 0.9; c.f(); }
}
// 색 등록은 그리기 전에 끝나야 하므로 한 번 헛그리기로 쓰는 색을 모은다
const FLATS = [BG, INK, 0x2c1a2c, 0x7a4a5a, 0xffffff, 0xff9c98, 0xf0a070, 0xa05068, 0x4a9a78, 0xffa8a8, 0x241828, 0x5a3038, 0x1c5a3a, 0xd8a878, 0xf87c68, 0xffe470, 0x50283a, 0x70789a, 0x606888, 0xa04818, 0x2c60b4, 0x6c98d8, 0xc05050, 0xfff6b8, 0xcc9c70, 0x7c4828, 0x1c2450, 0xfffaf0, 0x6cc458, 0x4a94e4, 0xdc4848, 0xc88a1c, 0x3a2430, 0x7890b8, 0x98a8cc, 0xa04868, 0xa03848, 0xdc7890, 0x302c40, 0x2c7c44, 0xf8c838, 0xb4b4d0];
registerPalette('sheet', buildPalette({ exact: [FLATS], ramps }));
const ENV = withUrlEnv({ palette: 'sheet', ...sheetEnv({ key: KEY }), lights: { dither: 0 } });

const scene = (app) => ({
  camera: { x: 0, y: 0 },
  enter() {
    const baked = bakeScene({ seed: 1, view: [W, H], size: [W, H], layers: [{ name: 'surface', z: 0.5, parallax: 1 }], stages: [{ name: 'cast', paint: paintAll }] });
    app.renderer.setEnvironment(ENV); app.renderer.preloadPalette('sheet'); app.setLayers(baked);
  },
  render() {}, time() {}, inspect: () => ({ warnings: [] }), boxes: () => CELLS.map(({ name, x, y, w, h }) => ({ name, x, y, w, h })),
});
const app = await createApp({ canvas: /** @type {HTMLCanvasElement} */ (document.getElementById('view')), width: W, height: H, seed: 1, scenes: { main: scene }, initial: 'main' });
app.start();
