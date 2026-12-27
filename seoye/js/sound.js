// Real recordings (all CC0) played through Web Audio. Long ones loop with a crossfade so no seam is heard.
const Sound = (() => {
  const FADE = Float32Array.from({ length: 33 }, (_, i) => Math.sin(i / 32 * Math.PI / 2)), EDAF = FADE.slice().reverse(); // equal power, so the seam neither dips nor swells
  let ac, master, on = true, buf = {}, beds = [null, null], grindN = null, hush = null, want = null, cur = '', timers = [];
  const load = n => buf[n] ||= fetch(`snd/${n}.mp3`).then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).catch(() => null);
  function start() {
    if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => { }); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    ac = new C(); master = ac.createGain(); master.gain.value = on ? 1 : 0; master.connect(ac.destination);
    ['grind', 'page1', 'page2', 'stamp', 'pour', 'cloth'].forEach(load); initGrind(); initHush(); if (want) mood(...want);
  }
  // two looping beds (weather, and a softer one behind it) crossfade when the scene changes
  async function ambience(k, name, vol) {
    const old = beds[k]; if (old && old.name === name) { old.g.gain.setTargetAtTime(vol, ac.currentTime, .6); return; }
    if (old) { old.stop = true; old.g.gain.cancelScheduledValues(ac.currentTime); old.g.gain.setTargetAtTime(0, ac.currentTime, .8); setTimeout(() => old.g.disconnect(), 5000); }
    const o = beds[k] = { name, g: ac.createGain(), stop: false }; if (!name) return; const b = await load(name); if (!b || beds[k] !== o) return;
    o.g.gain.value = 0; o.g.gain.setTargetAtTime(vol, ac.currentTime, 1.4); o.g.connect(master);
    const X = 3, turn = t => { if (o.stop) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.connect(g).connect(o.g); g.gain.setValueCurveAtTime(FADE, t, X); g.gain.setValueCurveAtTime(EDAF, t + b.duration - X, X); s.start(t); s.stop(t + b.duration); const nx = t + b.duration - X; setTimeout(() => turn(Math.max(nx, ac.currentTime + .05)), Math.max(0, (nx - ac.currentTime - 1) * 1000)); };
    turn(ac.currentTime + .05);
  }
  // what is heard: weather, then the hour. now and then = [sounds, loudness, shortest and longest wait in seconds]
  const hour = h => h >= 5 && h < 10 ? 'dawn' : h >= 19 || h < 5 ? 'night' : 'day';
  function score(wx, place, t) {
    const owl = [['owl'], .07, 26, 60], roof = place !== 'office', sea = place === 'sea', temple = place === 'temple', night = t === 'night', gulls = night ? [] : [[['gull1', 'gull2'], .16, 16, 45]], own = temple ? [['moktak', .16, 18, 40]] : [];
    if (sea) return wx === 'rain' ? { bed: ['waves', .6], back: ['rain', .3], now: [[['thunder'], .11, 90, 200]] } : wx === 'wind' ? { bed: ['waves', .85], back: ['wind', .42], now: gulls } : { bed: ['waves', .7], back: night ? ['crickets', .16] : ['', 0], now: gulls };
    if (wx === 'rain') return { bed: ['rain', roof ? .48 : .34], back: night ? ['crickets', .14] : t === 'dawn' ? ['birds', .14] : ['', 0], now: [temple ? [['chime1', 'chime2'], .10, 18, 45] : [['thunder'], .12, 90, 200], ...own] };
    if (wx === 'wind') return { bed: ['wind', .7], back: night ? ['crickets', .22] : ['birds', t === 'dawn' ? .32 : .10], now: [[['leaves1', 'leaves2'], .42, 6, 15], [['chime1', 'chime2'], temple ? .2 : .13, temple ? 8 : 12, temple ? 22 : 32], ...(night ? [owl] : []), ...own] };
    return { ...(night ? { bed: ['crickets', .5], back: ['stream', .3] } : { bed: ['birds', t === 'dawn' ? 1 : .75], back: ['stream', .32] }), now: [...(night ? [owl] : []), ...(temple ? [[['chime1', 'chime2'], .10, 20, 50]] : []), ...own] };
  }
  function mood(wx, place) {
    want = [wx, place]; if (!ac) return; const t = hour(new Date().getHours()), key = [wx, place, t].join(); if (key === cur) return; cur = key; const m = score(wx, place, t);
    ambience(0, ...m.bed); ambience(1, ...m.back); timers.forEach(clearTimeout); timers = []; hush2();
    m.now.forEach(([L, v, a, b], i) => { [].concat(L).forEach(load); let first = L === 'moktak'; const wait = () => { timers[i] = setTimeout(() => { if (ac.state === 'running' && on) L === 'moktak' ? chant(v) : far(L[Math.random() * L.length | 0], v); wait(); }, first ? 3500 : (a + Math.random() * (b - a) + (L === 'moktak' ? 14 : 0)) * 1000); first = false; }; wait(); });
  }
  // a monk's wooden bell from the main hall: even strokes, then a roll that quickens and fades
  let strokes = []; const hush2 = () => { strokes.forEach(s => { try { s.stop(); } catch { } }); strokes = []; };
  async function chant(v) {
    const b = await load('moktak'); if (!b || want?.[1] !== 'temple') return; const o = ac.createGain(), f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2600; o.gain.value = v; f.connect(o).connect(master); let t = ac.currentTime + .1; strokes = []; const hit = (k, r) => { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.playbackRate.value = r; g.gain.value = k; s.connect(g).connect(f); s.start(t); strokes.push(s); };
    for (let i = 0; i < 14; i++) { hit((i % 4 ? .72 : 1) * (.92 + Math.random() * .16), .72 + Math.random() * .012); t += .72 + Math.random() * .025; } let d = .5; for (let i = 0; i < 15; i++) { hit(.85 * (1 - i / 16), .72 + Math.random() * .012); t += d; d = Math.max(.085, d * .83); }
  }
  async function far(n, v) { // somewhere outside: never twice from the same spot
    const b = await load(n); if (!b) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.playbackRate.value = .93 + Math.random() * .14; g.gain.value = v * (.55 + Math.random() * .45);
    if (ac.createStereoPanner) { const q = ac.createStereoPanner(); q.pan.value = Math.random() * 1.3 - .65; s.connect(g).connect(q).connect(master); } else s.connect(g).connect(master); s.start();
  }
  setInterval(() => { if (want) mood(...want); }, 60000);
  async function initGrind() {
    const b = await load('grind'); if (!b) return; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1500; f.Q.value = .3; const g = ac.createGain(); g.gain.value = 0; f.connect(g).connect(master); const srcs = [];
    for (const [r, o] of [[.92, 0], [.81, 2.7]]) { const s = ac.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = .2; s.loopEnd = b.duration - .2; s.playbackRate.value = r; s.connect(f); s.start(0, o); srcs.push([s, r]); }
    grindN = { f, g, srcs };
  }
  function initHush() { // the whisper of hair on paper
    const n = ac.sampleRate * 2, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < n; i++) { l = l * .6 + (Math.random() * 2 - 1) * .4; d[i] = l; }
    const s = ac.createBufferSource(); s.buffer = b; s.loop = true; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = .5; const g = ac.createGain(); g.gain.value = 0; s.connect(f).connect(g).connect(master); s.start(); hush = { f, g };
  }
  return {
    start, mood, score, hour, get on() { return on; },
    toggle() { on = !on; if (ac) master.gain.setTargetAtTime(on ? 1 : 0, ac.currentTime, .15); return on; },
    quiet(q) { if (ac) master.gain.setTargetAtTime(on ? (q ? .25 : 1) : 0, ac.currentTime, .6); },
    hide(h) { if (ac) h ? ac.suspend().catch(() => { }) : ac.resume().catch(() => { }); },
    async play(n, v = 1, rate = 1) { if (!ac) return; const b = await load(n); if (!b) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.playbackRate.value = rate * (.95 + Math.random() * .1); g.gain.value = v; s.connect(g).connect(master); s.start(); },
    grind(v) { if (!grindN) return; const t = ac.currentTime, k = Math.min(1, v); grindN.g.gain.setTargetAtTime(k < .02 ? 0 : .10 + .42 * k, t, .09); grindN.f.frequency.setTargetAtTime(800 + 1500 * k, t, .1); grindN.srcs.forEach(([s, r]) => s.playbackRate.setTargetAtTime(r * (.86 + .24 * k), t, .12)); },
    brush(v, p = .5, dry = 0) { if (!hush) return; const t = ac.currentTime, k = Math.min(1, v); hush.g.gain.setTargetAtTime(Math.pow(k, .7) * (.034 + .034 * p + .03 * dry), t, .04); hush.f.frequency.setTargetAtTime(1250 + 1500 * k + 1500 * dry - 350 * p, t, .06); }
  };
})();
