// Real recordings (all CC0) played through Web Audio. Long ones loop with a crossfade so no seam is heard.
const Sound = (() => {
  let ac, master, on = true, buf = {}, amb = null, grindN = null, hush = null, wantAmb = null;
  const load = n => buf[n] ||= fetch(`snd/${n}.mp3`).then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).catch(() => null);
  function start() {
    if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => { }); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    ac = new C(); master = ac.createGain(); master.gain.value = on ? 1 : 0; master.connect(ac.destination);
    ['grind', 'page1', 'page2', 'stamp', 'drip', 'cloth'].forEach(load); initGrind(); initHush(); if (wantAmb) ambience(...wantAmb);
  }
  async function ambience(name, vol = 1) {
    wantAmb = [name, vol]; if (!ac) return; const b = await load(name); if (!b || wantAmb[0] !== name) return;
    if (amb && amb.name === name) { amb.g.gain.linearRampToValueAtTime(vol, ac.currentTime + 1); return; }
    if (amb) { const o = amb; o.stop = true; o.g.gain.cancelScheduledValues(ac.currentTime); o.g.gain.setTargetAtTime(0, ac.currentTime, .8); setTimeout(() => o.g.disconnect(), 5000); }
    const me = amb = { name, g: ac.createGain(), stop: false }; me.g.gain.value = 0; me.g.gain.setTargetAtTime(vol, ac.currentTime, 1.4); me.g.connect(master);
    const X = 3, turn = t => { if (me.stop) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.connect(g).connect(me.g); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + X); g.gain.setValueAtTime(1, t + b.duration - X); g.gain.linearRampToValueAtTime(0, t + b.duration); s.start(t); s.stop(t + b.duration); const nx = t + b.duration - X; setTimeout(() => turn(Math.max(nx, ac.currentTime + .05)), Math.max(0, (nx - ac.currentTime - 1) * 1000)); };
    turn(ac.currentTime + .05);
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
    start, ambience, get on() { return on; },
    toggle() { on = !on; if (ac) master.gain.setTargetAtTime(on ? 1 : 0, ac.currentTime, .15); return on; },
    quiet(q) { if (ac) master.gain.setTargetAtTime(on ? (q ? .25 : 1) : 0, ac.currentTime, .6); },
    hide(h) { if (ac) h ? ac.suspend().catch(() => { }) : ac.resume().catch(() => { }); },
    async play(n, v = 1, rate = 1) { if (!ac) return; const b = await load(n); if (!b) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.playbackRate.value = rate * (.95 + Math.random() * .1); g.gain.value = v; s.connect(g).connect(master); s.start(); },
    grind(v) { if (!grindN) return; const t = ac.currentTime, k = Math.min(1, v); grindN.g.gain.setTargetAtTime(k < .02 ? 0 : .10 + .42 * k, t, .09); grindN.f.frequency.setTargetAtTime(800 + 1500 * k, t, .1); grindN.srcs.forEach(([s, r]) => s.playbackRate.setTargetAtTime(r * (.86 + .24 * k), t, .12)); },
    brush(v) { if (!hush) return; const t = ac.currentTime, k = Math.min(1, v); hush.g.gain.setTargetAtTime(k * .05, t, .06); hush.f.frequency.setTargetAtTime(1700 + 1800 * k, t, .08); }
  };
})();
