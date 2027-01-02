// 그림을 칠해서 ../sprites.js 로 굽는다:  node art-src/paint.mjs   (Playwright 필요)
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path';
const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const here = path.dirname(new URL(import.meta.url).pathname);
const bok = Object.fromEntries(['branch', 'scene', 'cover', 'paper'].map(k => [k, 'data:image/webp;base64,' + fs.readFileSync(`${here}/../../bok/${k}.webp`).toString('base64')]));
for (const [k, f] of [['map', '/../map.webp'], ['mall', '/canva/b_hero.webp'], ['font', '/../title.woff2']]) bok[k] = `data:${k === 'font' ? 'font/woff2' : 'image/webp'};base64,` + fs.readFileSync(here + f).toString('base64');
const src = `const BOK = ${JSON.stringify(bok)};\n` + fs.readFileSync(here + '/shapes.js', 'utf8') + "\nconst at = (x, y, s, d) => `<g transform=\"translate(${x - s / 2} ${y - s / 2}) scale(${s / 100})\">${d}</g>`;\n" + fs.readFileSync(here + '/scenes.js', 'utf8');
// u: 물감 결의 크기 (100칸 그림은 1, 800칸 배경은 크게)
const filter = (id, u, { wob = 1.5, dark = .3, lite = .42, mott = .5, grain = .1 }) => `<filter id="${id}" filterUnits="userSpaceOnUse" x="-300" y="-300" width="1900" height="1700" color-interpolation-filters="sRGB">
<feTurbulence type="fractalNoise" baseFrequency="${.05 / u}" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="${wob * u}" xChannelSelector="R" yChannelSelector="G" result="w"/>
<feOffset in="w" dx="${-4 * u}" dy="${-5 * u}"/><feGaussianBlur stdDeviation="${4.5 * u}" result="o1"/><feFlood flood-color="#a8325a" flood-opacity="${dark}"/><feComposite in2="w" operator="in"/><feComposite in2="o1" operator="out" result="sh"/>
<feOffset in="w" dx="${4 * u}" dy="${5 * u}"/><feGaussianBlur stdDeviation="${4 * u}" result="o2"/><feFlood flood-color="#fffbe0" flood-opacity="${lite}"/><feComposite in2="w" operator="in"/><feComposite in2="o2" operator="out" result="li"/>
<feTurbulence type="fractalNoise" baseFrequency="${.03 / u} ${.075 / u}" numOctaves="4" seed="9"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 .98  0 0 0 0 .88  ${2.4 * mott} 0 0 0 ${-1.15 * mott}"/><feComposite in2="w" operator="in" result="m1"/>
<feTurbulence type="fractalNoise" baseFrequency="${.06 / u} ${.03 / u}" numOctaves="4" seed="21"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 .62  0 0 0 0 .42  ${.9 * mott} 0 0 0 ${-.45 * mott}"/><feComposite in2="w" operator="in" result="m2"/>
<feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="2" seed="2"/><feColorMatrix values="0 0 0 0 .3  0 0 0 0 .2  0 0 0 0 .2  ${2 * grain} 0 0 0 ${-.85 * grain}"/><feComposite in2="w" operator="in" result="gr"/>
<feMerge><feMergeNode in="w"/><feMergeNode in="sh"/><feMergeNode in="li"/><feMergeNode in="m1"/><feMergeNode in="m2"/><feMergeNode in="gr"/></feMerge></filter>`;
const defs = '<defs>' + filter('paint', 1, {}) + filter('tiny', .5, { dark: .16, lite: .2, mott: .3 }) + filter('soft', 1.6, { wob: 1.8, dark: .26 }) + filter('land', 5, { wob: 1.6, dark: .2, lite: .3, mott: .42 }) + filter('wash', 9, { wob: 0, dark: 0, lite: 0, mott: .36 }) +
  '<filter id="ink" filterUnits="userSpaceOnUse" x="-20" y="-20" width="140" height="140"><feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="1.5" xChannelSelector="R" yChannelSelector="G" result="w"/><feTurbulence type="fractalNoise" baseFrequency=".35" numOctaves="2" seed="6"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -3 0 0 0 2.5"/><feComposite in="w" operator="in"/></filter>' +
  '<filter id="shade" x="-20%" y="-100%" width="140%" height="300%"><feGaussianBlur stdDeviation="4"/></filter><filter id="mist" filterUnits="userSpaceOnUse" x="-300" y="-300" width="1600" height="1700"><feGaussianBlur stdDeviation="38"/></filter>' +
  '<linearGradient id="gT" x2="0" y2="1"><stop offset="0" stop-color="#000"/><stop offset=".3" stop-color="#fff"/></linearGradient><linearGradient id="gS" x2="0" y2="1"><stop offset=".1" stop-color="#000"/><stop offset=".4" stop-color="#fff"/></linearGradient>' +
  ['fadeT gT', 'sea gS'].map(a => a.split(' ')).map(([m, g]) => `<mask id="${m}" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="url(#${g})"/></mask>`).join('') +
  '<linearGradient id="dawn" x2="0" y2="1"><stop offset="0" stop-color="#c6dde0"/><stop offset=".5" stop-color="#f5e3c4"/><stop offset=".8" stop-color="#f9c99b"/><stop offset="1" stop-color="#f9c99b" stop-opacity="0"/></linearGradient><radialGradient id="glow"><stop offset=".4" stop-color="#fbe7ae" stop-opacity=".55"/><stop offset="1" stop-color="#fbe7ae" stop-opacity="0"/></radialGradient></defs>';
const b = await chromium.launch(), only = process.argv[2];
const jobs = [];
const pg0 = await b.newPage(); await pg0.addScriptTag({ content: src });
for (const [k, d] of await pg0.evaluate(() => [...Object.entries(CHARS).map(([k, a]) => ['c_' + k, a.d]), ...Object.entries(DECOS).map(([k, a]) => ['d_' + k, a.d]), ...Object.entries(PLACES).map(([k, a]) => ['p_' + k, a.d]), ...Object.entries(MI).map(([k, d]) => ['m_' + k, d]), ['x_shut', chest(0)], ['x_open', chest(1)]])) jobs.push([k, 100, 100, d, k[0] === 'm' ? 2.2 : 3.2, .86]);
for (const [k, [w, h, d]] of await pg0.evaluate(() => Object.entries(SCENES))) jobs.push(['b_' + k, w, h, d, k === 'hero' ? 1.5 : 1.25, .8]);
const out = {}, todo = jobs.filter(j => !only || j[0].startsWith(only));
await Promise.all([0, 1, 2, 3].map(async () => {
  const pg = await b.newPage(), enc = await b.newPage();
  for (let j; (j = todo.shift());) {
    const [k, w, h, d, s, q] = j;
    await pg.setViewportSize({ width: Math.round(w * s), height: Math.round(h * s) });
    await pg.setContent(`<style>@font-face{font-family:Yeon;src:url(${bok.font})}</style><body style="margin:0;background:transparent"><svg xmlns="http://www.w3.org/2000/svg" viewBox="${w === 100 ? '-3 -3 106 106' : `0 0 ${w} ${h}`}" width="100%" style="display:block;font-family:sans-serif;font-weight:800">${defs}${d}</svg>`);
    await pg.evaluate(async () => {
      await document.fonts.load('40px Yeon', 'BIFC 몰');
      await Promise.all([...document.querySelectorAll('image')].map(i => i.decode ? i.decode() : 0));
      const svg = document.querySelector('svg');
      for (const e of [...svg.querySelectorAll('[data-f]')]) e.setAttribute('filter', `url(#${e.dataset.f})`);
      for (const e of [...svg.querySelectorAll('path,circle,rect,ellipse')]) {
        if (e.closest('defs,[data-f],[data-raw]')) continue;
        const cs = getComputedStyle(e), bb = e.getBBox(), lined = cs.stroke !== 'none', big = Math.min(bb.width, bb.height) > 13;
        if (lined) { const i = e.cloneNode(); i.setAttribute('fill', 'none'); { const w = parseFloat(cs.strokeWidth); i.setAttribute('stroke-width', w > 4 && !e.closest('[data-thin]') ? w : w * (e.closest('[data-thin]') ? .3 : .58)); } i.setAttribute('filter', 'url(#ink)'); if (!i.closest('g[stroke-width]')) i.removeAttribute('filter'); e.after(i); }
        if (cs.fill === 'none') e.remove(); else { e.setAttribute('stroke', 'none'); e.setAttribute('filter', big ? 'url(#paint)' : 'url(#tiny)'); }
      }
    });
    const png = (await pg.screenshot({ omitBackground: true, timeout: 120000 })).toString('base64');
    out[k] = await enc.evaluate(async ([u, q, nogreen]) => { const i = new Image(); i.src = u; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); if (nogreen) { const m = g.getImageData(0, 0, c.width, c.height), a = m.data; for (let p = 0; p < a.length; p += 4) { const R = a[p], G = a[p + 1], B = a[p + 2], M = Math.max(R, G, B), N = Math.min(R, G, B), C = M - N; if (!C || M === R) continue; let h = M === G ? 60 * (2 + (B - R) / C) : 60 * (4 + (R - G) / C); if (h < 62 || h > 195) continue; const leaf = h < 125, k = leaf ? 38 : 212, s = leaf ? .95 : .8, L = leaf ? Math.min(255, M * 1.1) : M, q = L * (C / M) * s, f = (n => L - q * Math.max(0, Math.min(1, Math.min((n + k / 60) % 6, 4 - (n + k / 60) % 6)))); a[p] = f(5); a[p + 1] = f(3); a[p + 2] = f(1); } g.putImageData(m, 0, 0); } return c.toDataURL('image/webp', q); }, ['data:image/png;base64,' + png, q, k === 'b_space']); // 달밤의 짙은 초록 비단은 쪽빛으로
  }
}));
// 캔바에서 받은 그림이 있으면 그것을 쓴다
for (const f of fs.readdirSync(here + '/canva')) if (f.endsWith('.webp')) out[f.slice(0, -5)] = 'data:image/webp;base64,' + fs.readFileSync(here + '/canva/' + f).toString('base64');
// 색을 덜어 차분하게, 어두운 밤 바탕은 더 밝게
const tone = await b.newPage();
for (const k in out) out[k] = await tone.evaluate(async ([u, k]) => {
  const i = new Image(); i.src = u; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d');
  g.filter = k === 'b_old' ? 'none' : 'saturate(.68) brightness(1.05)'; g.drawImage(i, 0, 0); g.filter = 'none';
  g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(255,252,244,${k === 'b_space' ? .52 : k === 'b_old' ? 0 : k[0] === 'b' ? .16 : .06})`; g.fillRect(0, 0, c.width, c.height);
  return c.toDataURL('image/webp', .88);
}, [out[k], k]);
await b.close();
fs.writeFileSync(only ? process.argv[3] : here + '/../sprites.js', '// art-src/paint.mjs 가 만든 그림\nconst PX = {\n' + Object.keys(out).sort().map(k => `${k}: '${out[k]}'`).join(',\n') + '\n};\n');
