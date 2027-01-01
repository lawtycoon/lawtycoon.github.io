// npm install && npm run build → ../index.html 한 파일로 묶는다 (인터넷 없이도 동작)
import { build } from 'esbuild';
import { readFileSync as rd, writeFileSync, readdirSync } from 'fs';
const nm = 'node_modules/', b64 = b => Buffer.from(b).toString('base64');
const bundle = async f => (await build({ entryPoints: [f], bundle: true, minify: true, write: false, format: 'iife', target: 'es2022', charset: 'ascii', legalComments: 'none', define: { 'import.meta.url': '"about:blank"' }, external: ['module', 'fs', 'url', 'canvas', 'path2d'], logLevel: 'error' })).outputFiles[0].text;
const cm = {};
for (const f of readdirSync(nm + 'pdfjs-dist/cmaps')) if (/^(KSC|UniKS|Adobe-Korea|[HV]\.)/.test(f)) cm[f.replace('.bcmap', '')] = b64(rd(nm + 'pdfjs-dist/cmaps/' + f));
const data = {
  'd-cmaps': JSON.stringify(cm),
  'd-pdfw': b64(await bundle(nm + 'pdfjs-dist/legacy/build/pdf.worker.mjs')),
  'd-ocr': b64(rd(nm + 'tesseract.js-core/tesseract-core-simd-lstm.wasm.js', 'utf8') + '\n;self.TesseractCore=TesseractCore;\n' + rd(nm + 'tesseract.js/dist/worker.min.js', 'utf8')),
  'd-words': b64(rd('words.gz')), // 낱말 사전 (mecab-ko-dic, Apache-2.0)
  'd-kor': b64(rd(nm + '@tesseract.js-data/kor/4.0.0_best_int/kor.traineddata.gz')),
};
const app = (await bundle('app.js')).replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
const tags = Object.entries(data).map(([k, v]) => `<script type="text/plain" id="${k}">${v}</script>`).join('\n');
const html = rd('page.html', 'utf8').replace('/*INK*/', () => ':root{' + ['mount', 'bamboo', 'plum', 'pine', 'orchid'].map(n => `--i-${n}:url(data:image/webp;base64,${b64(rd('ink/' + n + '.webp'))})`).join(';') + '}' + [['ko', ''], ['la', ';unicode-range:U+0-24F,U+2000-206F']].map(([f, r]) => `@font-face{font-family:GB;font-weight:700;src:url(data:font/woff2;base64,${b64(rd('font/' + f + '.woff2'))}) format("woff2")${r}}`).join('').replace(/^/, '/* Gowun Batang, SIL Open Font License 1.1 https://openfontlicense.org */')).replace('<!--DATA-->', () => tags + '\n<script>' + app + '</script>');
writeFileSync('../index.html', html);
console.log((html.length / 1e6).toFixed(1) + 'MB');
