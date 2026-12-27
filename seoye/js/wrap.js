// 서체는 화면을 붙잡지 않고 뒤에서 불러온다. typed()는 서체가 오기를 기다리되 5초를 넘기지 않는다.
const FACES = new Promise(ok => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.onload = l.onerror = ok; l.href = document.getElementById('faces').href; document.head.append(l); });
const facesIn = (f, t) => FACES.then(() => document.fonts.load(f, t)), typed = (f, t) => Promise.race([facesIn(f, t), new Promise(ok => setTimeout(ok, 5000))]);
// 줄바꿈 원칙: 어절 중간에서 끊지 않고, 한 글자 낱말은 다음 말에 붙이고, 문장은 되도록 통째로 다음 줄로 넘긴다.
(() => {
  const NB = '\u00a0', bind = s => s.replace(/(^|[\s\u00a0(])([가-힣一-鿿]) (?=\S)/g, `$1$2${NB}`);
  const fix = n => {
    if (n.nodeType === 3) {
      const p = n.parentElement; if (!p || /^(SCRIPT|STYLE|TEXTAREA)$/.test(p.tagName) || !/\S/.test(n.data)) return;
      if (p.classList.contains('line-t')) { const L = n.data.trim().match(/[^.?!]+[.?!]*/g) || []; p.replaceChildren(...L.flatMap((t, i) => { const e = document.createElement('span'); e.className = 'sen'; t.trim().split(/(?<=,) /).forEach((q, j) => { const f = document.createElement('span'); f.className = 'sen'; f.textContent = bind(q); if (j) e.append(' '); e.append(f); }); return i ? [' ', e] : [e]; })); return; }
      const t = bind(n.data); if (t !== n.data) n.data = t; return;
    }
    if (n.nodeType === 1 && !(n.classList.contains('line-t') && n.querySelector('.sen'))) [...n.childNodes].forEach(fix);
  };
  new MutationObserver(L => L.forEach(m => m.type === 'characterData' ? fix(m.target) : m.addedNodes.forEach(n => { if (!(n.parentElement?.classList.contains('line-t') && n.parentElement.querySelector('.sen'))) fix(n); }))).observe(document.body, { childList: true, subtree: true, characterData: true });
  fix(document.body);
})();
