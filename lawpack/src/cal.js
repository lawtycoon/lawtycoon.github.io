// 날짜 고르기: 오늘이 먼저 적혀 있고, 누르면 달력이 뜬다
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const WEEK = '일월화수목금토', iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, at = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export { iso };
export const now = () => iso(new Date());
export const full = s => s.length === 6 ? `${+s.slice(0, 2) > 69 ? 19 : 20}${s.slice(0, 2)}-${s.slice(2, 4)}-${s.slice(4)}` : s;
export const say = s => { const d = at(s); return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일 (${WEEK[d.getDay()]})`; };
let shut = () => {};
// 달력을 연다. paper: 서류에 적힌 날짜가 있으면 한 번에 고르게 한다
export function open(from, value, done, paper = '') {
  const again = from.getAttribute('aria-expanded') === 'true'; shut(); if (again) return;
  let day = at(value), see = new Date(day.getFullYear(), day.getMonth(), 1); const box = el('div', { className: 'cal' }); box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', '날짜 고르기'); from.setAttribute('aria-expanded', 'true');
  const end = focus => { box.remove(); from.setAttribute('aria-expanded', 'false'); document.removeEventListener('pointerdown', out, true); removeEventListener('resize', place); shut = () => {}; if (focus) from.focus(); }; shut = end;
  const out = e => { if (!box.contains(e.target) && !from.contains(e.target)) end(); }, take = s => { end(true); done(s); };
  const place = () => { const r = from.getBoundingClientRect(), w = box.offsetWidth; box.style.left = `${Math.max(8, Math.min(r.left, document.documentElement.clientWidth - w - 8)) + scrollX}px`; box.style.top = `${r.bottom + 6 + scrollY}px`; };
  const go = (y, m) => { see = new Date(see.getFullYear() + y, see.getMonth() + m, 1); draw(); };
  const arrow = (t, name, y, m) => { const b = el('button', { type: 'button', className: 'ca', textContent: t, title: name, onclick: () => { go(y, m); box.querySelector(`[title="${name}"]`).focus(); } }); b.setAttribute('aria-label', name); return b; };
  function draw(focus) {
    const y = see.getFullYear(), m = see.getMonth(), last = new Date(y, m + 1, 0).getDate(), t = now(), days = [];
    for (let i = 0; i < see.getDay(); i++) days.push(el('span'));
    for (let d = 1; d <= last; d++) { const x = new Date(y, m, d), s = iso(x), b = el('button', { type: 'button', textContent: d, className: 'cd' + (s === t ? ' now' : '') + (x.getDay() ? '' : ' sun'), tabIndex: s === iso(day) ? 0 : -1, onclick: () => take(s) }); b.dataset.d = s; b.setAttribute('aria-label', say(s) + (s === t ? ' 오늘' : '')); b.setAttribute('aria-pressed', String(s === value)); days.push(b); }
    const quick = [el('button', { type: 'button', className: 'x', textContent: '오늘', onclick: () => take(t) })]; if (paper && paper !== t) quick.push(el('button', { type: 'button', className: 'x', textContent: `서류 날짜 ${+paper.slice(0, 4)}. ${+paper.slice(5, 7)}. ${+paper.slice(8)}.`, onclick: () => take(paper) }));
    box.replaceChildren(el('div', { className: 'ch' }, arrow('«', '지난해', -1, 0), arrow('‹', '지난달', 0, -1), el('b', { textContent: `${y}년 ${m + 1}월` }), arrow('›', '다음 달', 0, 1), arrow('»', '다음 해', 1, 0)), el('div', { className: 'cw', ariaHidden: 'true' }, ...[...WEEK].map(w => el('span', { textContent: w, className: w === '일' ? 'sun' : '' }))), el('div', { className: 'cg' }, ...days), el('div', { className: 'btns' }, ...quick));
    if (!box.querySelector('.cd[tabindex="0"]')) box.querySelector('.cd').tabIndex = 0; if (focus) box.querySelector(`[data-d="${iso(day)}"]`)?.focus();
  }
  box.onkeydown = e => {
    if (e.key === 'Escape') { e.preventDefault(); return end(true); } const n = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key]; if (!n || !e.target.dataset.d) return;
    e.preventDefault(); day = at(e.target.dataset.d); day.setDate(day.getDate() + n); see = new Date(day.getFullYear(), day.getMonth(), 1); draw(true);
  };
  document.body.append(box); draw(true); place(); box.scrollIntoView({ block: 'nearest' }); document.addEventListener('pointerdown', out, true); addEventListener('resize', place);
}
export const close = () => shut();
// 날짜가 적힌 단추. get: 지금 날짜, set: 고른 뒤, paper: 서류에 적힌 날짜
export function button(get, set, paper = () => '', small = false) {
  const b = el('button', { type: 'button', className: small ? 'dt sm' : 'dt' }), name = () => { const s = get(); b.replaceChildren(el('span', { textContent: (small ? s.slice(2).replace(/-/g, '') : say(s) + (s === now() ? ' 오늘' : '')) })); b.setAttribute('aria-label', `파일 이름의 날짜 ${say(s)}. 누르면 달력이 열립니다`); };
  b.setAttribute('aria-haspopup', 'dialog'); b.setAttribute('aria-expanded', 'false'); b.onclick = e => { e.preventDefault(); open(b, get(), s => { set(s); name(); }, paper()); }; b.fresh = name; name(); return b;
}
