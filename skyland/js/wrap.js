// 서체는 화면을 붙잡지 않고 뒤에서 불러온다. typed()는 서체가 오기를 기다리되 5초를 넘기지 않는다.
const FACES = new Promise(ok => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.onload = l.onerror = ok; l.href = document.getElementById('faces').href; document.head.append(l); });
const facesIn = (f, t) => FACES.then(() => document.fonts.load(f, t)), typed = (f, t) => Promise.race([facesIn(f, t), new Promise(ok => setTimeout(ok, 5000))]);
// 줄바꿈 원칙: 어절 중간에서 끊지 않고, 한 글자 낱말은 다음 말에 붙이고, 문장은 되도록 통째로 다음 줄로 넘긴다.
(() => {
  const NB = '\u00a0', bind = s => s.replace(/(^|[\s\u00a0(])([가-힣一-鿿]) (?=\S)/g, `$1$2${NB}`).replace(/\)(?=[가-힣])/g, ')\u2060').replace(TIE, m => m.replace(/ /g, NB)).replace(/(\S{1,7}) (\S{1,4}[.?!]+)(?=\s|$)/g, `$1${NB}$2`); // 문장 끝 짧은 말은 홀로 남기지 않는다
  const WHOLE = '.line-t,p.sub,#head>p,#say'; // 문장째 넘기는 곳
  // 한 덩어리로 읽는 말
  const TIE = /별이 떨어졌다는|약속한 만큼|다 쓰면|간식을 주신대요|인공지능으로 만들었어요|실제로 녹음했어요|인공지능이 읽었고|장에서 고른 물건이|모두 지워져요|이야기가 전해 온단다|당나라와 일본까지|배를 보냈단다|먼 나라 친구와도|오늘 쓴 글자를|일기처럼 모아 보렴|이 기기에만 남아요|조금 다를 수 있어요|사진첩에 저장할 수 있어요|글 쓴 날이?|이 글자부터 써 보자|한번 불러 보자|몇 글자를 써 볼까|가르치러 오신단다|넓게 펼쳐진 하늘이에요|딛고 서 있는 땅이에요|졸졸 흐르는 시내예요|그린 글자예요|부모님이 나를 부르시면|얼른 대답해요|하나씩 써요|제일 마음에 드/g;
  const fix = n => {
    if (n.nodeType === 3) {
      const p = n.parentElement; if (!p || /^(SCRIPT|STYLE|TEXTAREA)$/.test(p.tagName) || !/\S/.test(n.data)) return;
      if (p.matches(WHOLE)) { const L = n.data.trim().match(/[^.?!]+[.?!]*/g) || []; p.replaceChildren(...L.flatMap((t, i) => { const e = document.createElement('span'); e.className = 'sen'; t.trim().split(/(?<=,) /).forEach((q, j) => { const f = document.createElement('span'); f.className = 'sen'; f.textContent = bind(q); if (j) e.append(' '); e.append(f); }); return i ? [' ', e] : [e]; })); return; }
      const t = bind(n.data); if (t !== n.data) n.data = t; return;
    }
    if (n.nodeType === 1 && !(n.matches(WHOLE) && n.querySelector('.sen'))) [...n.childNodes].forEach(fix);
  };
  new MutationObserver(L => L.forEach(m => m.type === 'characterData' ? fix(m.target) : m.addedNodes.forEach(n => { if (!(n.parentElement?.matches(WHOLE) && n.parentElement.querySelector('.sen'))) fix(n); }))).observe(document.body, { childList: true, subtree: true, characterData: true });
  fix(document.body);
})();
