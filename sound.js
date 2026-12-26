/* 音は全部その場で作る（録音した素材は使わない）。 */
'use strict';
const Sound = (() => {
  let ac, out, bus, on = true, timer = 0, song = null, at = 0, n = 0;
  const PENTA = [0, 2, 4, 7, 9], hz = (d, base = 261.6) => base * 2 ** (Math.floor(d / 5) + PENTA[((d % 5) + 5) % 5] / 12);
  function start() {
    if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return false; ac = new A(); out = ac.createGain(); const lim = ac.createDynamicsCompressor(); out.connect(lim); lim.connect(ac.destination); bus = ac.createGain(); bus.gain.value = .55; bus.connect(out); out.gain.value = on ? .8 : 0; }
    if (ac.state !== 'running' && ac.state !== 'closed' && !document.hidden) ac.resume(); return true;
  }
  function tone(f, when, len, vol, { type = 'sine', to = f, bus: b = out, soft = .004 } = {}) {
    if (!ac || !on) return; const t = Math.max(ac.currentTime, when), o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to !== f) o.frequency.exponentialRampToValueAtTime(to, t + len * .7);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + soft); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g); g.connect(b); o.start(t); o.stop(t + len + .02);
  }
  let hiss; function noise(when, len, vol, f, to = f, b = out) {
    if (!ac || !on) return; if (!hiss) { hiss = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const t = Math.max(ac.currentTime, when), s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = hiss; s.loop = true; q.type = 'bandpass'; q.Q.value = 1.2; q.frequency.setValueAtTime(f, t); q.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(q); q.connect(g); g.connect(b); s.start(t); s.stop(t + len);
  }
  const now = () => ac ? ac.currentTime : 0;
  /* ぽん：木の玉を打つような音。下から上へ少し持ち上げて、お腹の弾みにする */
  const pon = (d, vol = .3, w = 0) => { const f = hz(d); tone(f * .72, now() + w, .16, vol, { to: f * 1.02 }); tone(f * 2.76, now() + w, .06, vol * .22); };
  const fx = {
    tap: () => pon(7, .22), move: () => tone(420, now(), .05, .09, { to: 520 }), spin: () => tone(520, now(), .09, .13, { to: 860 }), land: () => { tone(170, now(), .12, .3, { to: 90 }); },
    drop: () => { noise(now(), .12, .1, 1600, 500); tone(210, now() + .05, .16, .34, { to: 80 }); },
    pop: (chain, i) => pon(3 + chain * 2 + i, .27, i * .055), chain: n => [0, 2, 4, 5].forEach((d, i) => pon(5 + n + d, .24, .1 + i * .07)),
    wake: d => pon(6 + d % 6, .26), shot: () => tone(980, now(), .045, .035, { to: 1300 }), tick: () => tone(700, now(), .03, .06, { to: 900 }), star: i => { const d = 10 + i % 6; tone(hz(d), now(), .14, .13); tone(hz(d + 2), now() + .05, .18, .1); },
    big: () => [0, 1, 2, 3, 4, 5].forEach(i => pon(3 + i * 2, .26, i * .06)), hit: () => { tone(330, now(), .4, .3, { to: 110, type: 'triangle' }); tone(247, now() + .12, .4, .2, { to: 82, type: 'triangle' }); },
    boost: () => { noise(now(), .55, .22, 400, 3400); tone(220, now(), .5, .16, { to: 880, type: 'triangle' }); }, bump: () => { tone(260, now(), .2, .34, { to: 120 }); tone(390, now() + .02, .1, .16, { to: 200 }); }, wet: () => { noise(now(), .35, .22, 900, 250); tone(500, now(), .5, .16, { to: 150 }); },
    pass: () => [0, 2, 4].forEach((d, i) => pon(8 + d, .27, i * .065)), count: go => tone(go ? 880 : 440, now(), go ? .5 : .18, .24, { type: 'triangle' }), lap: () => [0, 2, 5].forEach((d, i) => pon(7 + d, .27, i * .1)),
    win: () => [0, 2, 4, 5, 4, 5, 7, 9].forEach((d, i) => pon(5 + d, .32, i * .12)), lose: () => [4, 2, 1, 0].forEach((d, i) => tone(hz(d), now() + i * .24, .5, .2, { type: 'triangle' })), help: () => { noise(now(), .5, .16, 300, 2600); [0, 2, 4, 6, 8].forEach((d, i) => pon(4 + d, .22, i * .05)); },
  };
  /* 曲：32拍の輪。数字は五音の高さ、-は休み */
  const SONGS = {
    puzzle: { bpm: 104, top: '4-2-3--1 2-4-5--- 5-4-2--3 1-0-2---', low: '0---2--- 3---1--- 0---3--- 1---2---', vol: .085 },
    shoot: { bpm: 126, top: '0-2-4-5- 7--5--4- 2-4-5-7- 9--7--5-', low: '0--0--2- 3--3--1- 0--0--2- 1--1--3-', vol: .07, beat: 1 },
    think: { bpm: 72, top: '4---2--- 5---4--- 2---1--- 2-------', low: '0------- 3------- 1------- 0-------', vol: .032 },
    race: { bpm: 148, top: '5-54-2-4 5---7-5- 4-42-1-2 4---5---', low: '0-0-2-2- 3-3-3-1- 0-0-2-2- 1-1-3-3-', vol: .075, beat: 1 },
  };
  const read = s => [...s.replace(/ /g, '')].map(x => x === '-' ? null : +x);
  function beat() { if (!song || !ac || ac.state !== 'running') return; const len = 60 / song.bpm / 2; if (at < ac.currentTime - .3) at = ac.currentTime + .05; while (at < ac.currentTime + .25) { const i = n % 32, a = song.T[i], b = song.L[i], lift = (n >> 5) % 4 === 2 ? 1 : 0; if (a !== null) { tone(hz(a + lift + 5), at, .3, song.vol, { bus, type: 'triangle' }); tone(hz(a + lift + 10), at, .12, song.vol * .4, { bus }); } if (b !== null) tone(hz(b, 130.8), at, .34, song.vol * 1.9, { bus }); if (song.beat && i % 2) noise(at, .04, .035, 6500, 6500, bus); at += len; n++; } }
  return {
    fx: new Proxy(fx, { get: (o, k) => (...a) => { if (on && start()) o[k](...a); } }),
    play(name) { clearInterval(timer); const s = SONGS[name]; song = s ? { ...s, T: read(s.top), L: read(s.low) } : null; n = 0; at = 0; if (song && start()) timer = setInterval(beat, 80); },
    duck(q) { if (ac) bus.gain.setTargetAtTime(q ? .07 : .55, ac.currentTime, .12); },
    hush(q) { if (!ac) return; q ? ac.suspend() : start(); }, wake: start,
    get on() { return on; }, set on(v) { on = v; if (ac) out.gain.setTargetAtTime(v ? .8 : 0, ac.currentTime, .03); },
  };
})();
