// Real recordings (all CC0) played through Web Audio. Long ones loop with a crossfade so no seam is heard.
const Sound = (() => {
  const FADE = Float32Array.from({ length: 33 }, (_, i) => Math.sin(i / 32 * Math.PI / 2)), EDAF = FADE.slice().reverse(); // equal power, so the seam neither dips nor swells
  let voice = null, turnV = 0, ac, master, on = true, buf = {}, beds = [null, null, null], grindN = null, hush = null, want = null, cur = '', timers = [];
  const packs = {}, bytes = n => { // 새 한자 목소리는 마흔여덟 개씩 한 묶음: 'v/@묶음:시작:길이'
    const m = /@(\d+):(\d+):(\d+)$/.exec(n); if (!m) return fetch(`snd/${n}.mp3`).then(r => r.arrayBuffer());
    return (packs[m[1]] ||= fetch(`snd/h/${m[1]}.mp3`).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).catch(e => { delete packs[m[1]]; throw e; })).then(b => b.slice(+m[2], +m[2] + +m[3]));
  };
  const load = n => buf[n] ||= bytes(n).then(b => ac.decodeAudioData(b)).catch(() => null);
  function start() {
    if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => { }); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    ac = new C(); master = ac.createGain(); master.gain.value = on ? 1 : 0; master.connect(ac.destination);
    ['grind', 'page1', 'page2', 'stamp', 'pour', 'gate'].forEach(load); initGrind(); initHush(); if (want) mood(...want);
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
  // now = [sounds, loudness, shortest and longest wait in seconds]
  // every place has its own ground sound, and the weather is laid over it
  function score(wx, place) {
    const cow = [['cow'], .18, 60, 130], hens = [['hen'], .10, 70, 150], cock = [['rooster'], .08, 110, 220], cuckoo = [['cuckoo'], .5, 14, 38], chop = [['chop'], .3, 25, 80], jar = [['jar'], .12, 80, 170], leaf = [['leaves1', 'leaves2'], .4, 6, 15], gull = [['gull1', 'gull2'], .15, 16, 45], none = ['', 0];
    const base = { yard: ['birds', wx === 'rain' ? .18 : .5], ground: ['birds', .5], sea: ['waves', .55], 'h-lee': ['waves', .45], paddy: ['stream', .6], river: ['birds', wx === 'rain' ? .1 : .3], barn: ['birds', .2], coop: ['birds', .2], hill: ['wind', .7], fire: ['fire', .75], stove: ['fire', .6], snow: ['wind', .22], field: ['wind', .3], plant: ['frogs', .3], summer: ['birds', .4], autumn: ['wind', .28], stream: ['stream', .6], calf: ['birds', .35], bus: ['birds', .35], kite: ['wind', .45], room: ['wind', .16], spring: ['birds', .55], market: ['birds', .22] }[place] || none;
    const inside = place === 'river' ? .6 : ['barn', 'coop', 'room'].includes(place) ? .5 : 1, out = ['hill', 'fire', 'stove', 'snow', 'field', 'plant', 'spring', 'summer', 'autumn', 'market', 'stream', 'calf', 'bus', 'kite'].includes(place);
    const over = place === 'market' ? ['murmur', .5] : out ? (place === 'hill' && wx === 'bugs' ? ['crickets', .5] : none) : wx === 'rain' ? ['rain', .46 * inside] : wx === 'wind' ? ['wind', .5 * inside] : ['crickets', .5 * inside];
    const more = place === 'paddy' && wx !== 'wind' ? ['frogs', wx === 'rain' ? .5 : .22] : none;
    const now = { yard: wx === 'rain' ? [chop, jar, cow] : wx === 'bugs' ? [chop, cow] : [cuckoo, chop, jar, cow, hens, cock], sea: wx === 'rain' ? [] : [gull], 'h-lee': wx === 'rain' ? [] : [gull], paddy: wx === 'rain' ? [] : [[['cow'], .09, 50, 110]], barn: [[['cow'], .30, 14, 34]], coop: [[['hen'], .3, 10, 24]], market: [hens], stove: [hens, cock], snow: [chop, jar], field: [leaf, cuckoo], plant: [[['cow'], .1, 40, 90], cuckoo], spring: [cuckoo, jar, hens], summer: [leaf, cuckoo, cow], autumn: [leaf, jar, hens], stream: [leaf, cuckoo], calf: [cuckoo, hens], bus: [cuckoo, leaf], kite: [leaf] }[place] || [];
    return { beds: [base, over, more], now: [...now, ...(wx === 'wind' && !out ? [leaf] : [])] };
  }
  function mood(wx, place) {
    want = [wx, place]; if (!ac) return; const key = [wx, place].join(); if (key === cur) return; cur = key; const m = score(wx, place);
    m.beds.forEach((b, i) => ambience(i, ...b)); timers.forEach(clearTimeout); timers = [];
    m.now.forEach(([L, v, a, b], i) => { [].concat(L).forEach(load); const wait = () => { timers[i] = setTimeout(() => { if (ac.state === 'running' && on) far(L[Math.random() * L.length | 0], v); wait(); }, (a + Math.random() * (b - a)) * (Math.random() < .5 ? 1 : .6) * 1000); }; wait(); });
  }
  async function far(n, v) { // somewhere outside: never twice from the same spot
    const b = await load(n); if (!b) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.playbackRate.value = .93 + Math.random() * .14; g.gain.value = v * (.55 + Math.random() * .45);
    if (ac.createStereoPanner) { const q = ac.createStereoPanner(); q.pan.value = Math.random() * 1.3 - .65; s.connect(g).connect(q).connect(master); } else s.connect(g).connect(master); s.start();
  }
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
    start, mood, score, get on() { return on; },
    toggle() { on = !on; if (!on) this.hushVoice(); if (ac) master.gain.setTargetAtTime(on ? 1 : 0, ac.currentTime, .15); return on; },
    quiet(q) { if (ac) master.gain.setTargetAtTime(on ? (q ? .25 : 1) : 0, ac.currentTime, .6); },
    hide(h) { if (ac) h ? ac.suspend().catch(() => { }) : ac.resume().catch(() => { }); },
    async play(n, v = 1, rate = 1) { if (!ac) return; const b = await load(n); if (!b) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.playbackRate.value = rate * (.95 + Math.random() * .1); g.gain.value = v; s.connect(g).connect(master); s.start(); },
    // 사람 목소리: 다른 소리를 낮추고 그 위로 또렷하게 들려준다
    async say(n) { start(); if (!ac || !on) return false; const mine = ++turnV, b = await load('v/' + n); if (!b) { delete buf['v/' + n]; return false; } if (mine !== turnV) return true; if (ac.state === 'suspended') await ac.resume().catch(() => { }); try { voice?.stop(); } catch { } const s = voice = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.value = 1; s.connect(g).connect(ac.destination); Sound.quiet(true); s.onended = () => { if (voice === s) Sound.quiet(false); }; s.start(); return true; },
    hushVoice() { turnV++; try { voice?.stop(); } catch { } },
    grind(v) { if (!grindN) return; const t = ac.currentTime, k = Math.min(1, v); grindN.g.gain.setTargetAtTime(k < .02 ? 0 : .10 + .42 * k, t, .09); grindN.f.frequency.setTargetAtTime(800 + 1500 * k, t, .1); grindN.srcs.forEach(([s, r]) => s.playbackRate.setTargetAtTime(r * (.86 + .24 * k), t, .12)); },
    brush(v, p = .5, dry = 0) { if (!hush) return; const t = ac.currentTime, k = Math.min(1, v); hush.g.gain.setTargetAtTime(Math.pow(k, .7) * (.034 + .034 * p + .03 * dry), t, .04); hush.f.frequency.setTargetAtTime(1250 + 1500 * k + 1500 * dry - 350 * p, t, .06); }
  };
})();
