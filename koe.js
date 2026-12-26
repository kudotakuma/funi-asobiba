/* 英語の声。端末に入っている読み上げだけを使う（通信はしない）。声が無い端末では on が false になり、聞く遊びは出さない */
'use strict';
const Koe = (() => {
  const V = window.Voice; let n = 0, wait = null, timer = 0, run = 0, females = [0], males = [0], hear = [];
  /* 声の人を分ける。名前から見分けられない時は、別の声を順に当てる */
  function look() { const c = V ? V.count() : 0; if (c < 1) return hear.forEach(f => f()); const a = (V.names().split('|')[1] || '').split(' '), f = [], m = []; a.forEach((s, i) => { if (/-(tpf|sfg|tpc|iob|iog)-|smtf|female/i.test(s)) f.push(i); if (/-(tpd|iol|iom)-|smtm|(^|[^e])male/i.test(s)) m.push(i); }); females = f.length ? f : [0]; males = m.length ? m : [f[0] === c - 1 ? 0 : c - 1]; hear.forEach(g => g()); }
  window.onVoice = (id, what) => { if (what === 'voices') return look(); if (what !== 'start' && wait && id === wait.id) { const w = wait; wait = null; clearTimeout(timer); setTimeout(w.go, w.gap); } };
  const pick = who => who === 1 ? males[0] : who === 2 ? females[females.length - 1] : females[0];
  function one(t, who, rate, gap) { return new Promise(go => { const id = 'u' + ++n; wait = { id, go, gap }; clearTimeout(timer); timer = setTimeout(() => { if (wait && wait.id === id) { wait = null; go(); } }, 3500 + t.length * 160 / rate); if (!V.say(id, t.replace(/’/g, "'"), pick(who), rate, 1)) { wait = null; clearTimeout(timer); go(); } }); }
  /* list＝[{t, who, gap}]。each(i)＝何番めを読んでいるか。途中で別の物を読み始めたら、前の物は止まる */
  async function say(list, { rate = .85, each } = {}) { if (!api.on) return false; const me = ++run; V.hush(); wait = null; const quiet = Sound.duck; if (quiet) quiet(true); for (let i = 0; i < list.length; i++) { if (me !== run) return false; if (each) each(i); if (list[i].t) await one(list[i].t, list[i].who || 0, list[i].rate || rate, list[i].gap === undefined ? 260 : list[i].gap); else await new Promise(r => setTimeout(r, list[i].gap)); } if (me !== run) return false; if (each) each(-1); if (quiet) quiet(false); return true; }
  const api = { say, hush() { run++; wait = null; clearTimeout(timer); if (V) V.hush(); if (Sound.duck) Sound.duck(false); }, get on() { return !!V && V.count() > 0; }, get waiting() { return !!V && V.count() < 0; }, settings() { if (V) V.settings(); }, listen(f) { hear.push(f); }, get who() { return V ? V.names() : ''; } }; look(); return api;
})();
