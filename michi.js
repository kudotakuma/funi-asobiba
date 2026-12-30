/* ごうかくへの道：二つの目標（中学受験・5級）に要る力を数え、おくれている力の遊びへ、仲間がさそう */
'use strict';
var Michi = (() => {
  /* g＝その力がつく遊び。from＝英語の道のりの何番目から始めるか。test＝本番と同じ形の遊び（その時期が来てから） */
  const POWER = {
    kazu: { goal: 'ju', n: 'かず', g: ['kazu', 'kimari', 'omosa', 'zenbu'], w: '計算・規則性・場合の数' }, katachi: { goal: 'ju', n: 'かたち', g: ['katachi', 'hito'], w: '図形' }, suji: { goal: 'ju', n: 'すじみち', g: ['dare', 'juni', 'meirei'], w: '条件整理・推理' }, shirabe: { goal: 'ju', n: 'しらべる', g: ['hyou', 'jikken', 'hakaru', 'mizu'], w: '資料・理科の比較・単位' }, yomu: { goal: 'ju', n: 'よむ', g: ['ohanashi', 'kotoba'], w: '長い文・語彙' },
    tango: { goal: 'en', n: 'たんご', g: ['tsuna'], test: { tango: 0 }, from: 0, w: '単語とつづり' }, kiku: { goal: 'en', n: 'きく', g: ['heya', 'omise'], test: { miru: 2, henji: 3, kiku: 3 }, from: 0, w: 'リスニング' }, bun: { goal: 'en', n: 'ぶん', g: ['hashi'], test: { erabi: 2, narabe: 3 }, from: 1, w: '筆記の大問1・3' }, kaiwa: { goal: 'en', n: 'へんじ', g: ['kawa'], test: { kaiwa: 3 }, from: 2, w: '筆記の大問2' } };
  const IDS = Object.keys(POWER), FAV = ['puzzle', 'shoot', 'race'], FAR = 14;
  /* 予定の段（AIが置いた めやす）。受験＝小3の始めから、1年で1学年と少し。英語＝試験の日に 8 */
  const plan = (p, day, E) => { const P = POWER[p]; if (P.goal === 'ju') return Math.min(12, 3 + Math.max(0, day - E.START) / 365 * 3.6); const s = E.START + E.ROAD.slice(0, P.from).reduce((a, x) => a + x.w * 7, 0); return Math.max(2, Math.min(8, 2 + (day - s) / (E.EXAM - s) * 6)); };
  const games = (p, k, voice, E) => { const P = POWER[p], ok = id => voice || ![...E.EAR, 'heya', 'omise'].includes(id); return [...P.g, ...Object.entries(P.test || {}).filter(([, at]) => k >= at).map(x => x[0])].filter(ok); };
  const st = (brain, id, en) => brain[id] || { lv: en ? 2 : 3, n: 0, day: 0 };
  /* いまの力。gap＝予定より どれだけ後ろか、rest＝何日さわっていないか */
  function powers(brain, day, voice, E) {
    const k = E.reach(brain, day, voice); return IDS.map(p => { const en = POWER[p].goal === 'en', g = games(p, k, voice, E), a = g.map(id => st(brain, id, en)), n = a.reduce((s, x) => s + x.n, 0), lv = a.length ? a.reduce((s, x) => s + x.lv, 0) / a.length : 0, pl = plan(p, day, E), last = Math.max(0, ...a.map(x => x.day || 0)); return { p, goal: POWER[p].goal, g, n, lv, plan: pl, gap: pl - lv, rest: Math.min(FAR, last ? day - last : FAR), open: g.length > 0 && (!en || k >= POWER[p].from) }; });
  }
  const want = x => Math.max(-1.2, Math.min(1.2, x.gap)) + x.rest * .4; /* 苦手でも 毎日は さそわない。間が空いた力が必ず回ってくる */
  /* 力の中から一つ。しばらく触っていない物・段が低い物から。断られた物は後ろへ回し、同じ力の別の遊びにする */
  const choose = (x, brain, day, skip) => [...x.g].map((id, i) => { const s = st(brain, id, x.goal === 'en'), r = Math.min(FAR, s.day ? day - s.day : FAR); return [id, r * .3 + (x.plan - s.lv) * .5 - (skip[id] || 0) * 2.5 - (r < 1 ? 4 : 0) + ((day * 7 + i * 5) % 11) * .02]; }).sort((a, b) => b[1] - a[1])[0][0];
  /* 棚に並ぶ全部の遊び。どれも同じ扱い。三つのゲームには英語版もある */
  const SHELF = [...IDS.filter(p => POWER[p].goal === 'ju').flatMap(p => [...POWER[p].g, ...({ kazu: ['puzzle'], suji: ['shoot'], shirabe: ['race'] }[p] || [])]), ...IDS.filter(p => POWER[p].goal === 'en').flatMap(p => POWER[p].g)];
  /* きょうの おさそい三つ：受験の力・英語の力・その子が自分で よく選ぶ遊び（まだ分からない時は、全部の遊びを順ぐりに）。英語版のある物は、英語がおくれている日と一日おきに英語版 */
  function invite({ brain, day, voice, plays = {}, skip = {} }, E) {
    const all = powers(brain, day, voice, E).filter(x => x.open), top = goal => all.filter(x => x.goal === goal).sort((a, b) => want(b) - want(a))[0], ju = top('ju'), en = top('en'), late = Math.max(0, ...all.filter(x => x.goal === 'en').map(x => x.gap)) > .8;
    const out = [{ p: ju.p, id: choose(ju, brain, day, skip) }]; if (en) out.push({ p: en.p, id: choose(en, brain, day, skip) });
    const N = SHELF.length, pool = SHELF.filter(id => !out.some(x => x.id === id) && (voice || !['heya', 'omise'].includes(id))), turn = id => (SHELF.indexOf(id) * 7 + day * 5) % N, val = id => (plays[id] || 0) - (skip[id] || 0) * 4, best = pool.sort((a, b) => val(b) - val(a) || turn(a) - turn(b))[0]; out.push({ p: 'fav', id: best, en: FAV.includes(best) && (late || day % 2 === 0) }); return out.map(x => ({ ...x, done: false }));
  }
  /* 日が変わった時：やった物は断りを消し、遊んだ日に残した物は断りを一つ足す */
  function turnover(old, skip) { const s = { ...skip }; if (old && old.list.some(x => x.done)) old.list.forEach(x => { s[x.id] = x.done ? 0 : Math.min(3, (s[x.id] || 0) + 1); }); return s; }
  const weak = (brain, day, E) => { const x = powers(brain, day, true, E).filter(q => q.goal === 'ju' && q.p !== 'yomu').sort((a, b) => want(b) - want(a))[0]; return choose(x, brain, day, {}); };
  /* つみあげ：やった問いの数だけ石がつもる（まちがえても減らない）。だん：むずかしい所に届くか、石が60こ たまるごとに のぼる */
  const ACT = { kazu: 'maru', suji: 'hoshi', shirabe: 'byun' }, STEPS = 50, TIER = [5, 10, 15, 20];
  const stones = (brain, p) => [...POWER[p].g, ...Object.keys(POWER[p].test || {}), ACT[p]].reduce((a, id) => a + (brain[id] ? brain[id].n : 0), 0);
  /* 石8こで一列。いっぱいになると、下から次の色に ぬりかわる。もどらない */
  const tower = n => { let c = 0; while (c < TIER.length - 1 && n >= TIER[c] * 8) n -= TIER[c++] * 8; return { tier: c, row: Math.min(8, Math.floor(n / TIER[c])), more: n % TIER[c] / TIER[c] }; };
  function climb(brain, goal) { const lo = goal === 'en' ? 2 : 3, hi = goal === 'en' ? 8 : 12, ps = IDS.filter(p => POWER[p].goal === goal), part = ps.reduce((a, p) => a + POWER[p].g.reduce((s, id) => s + Math.max(0, Math.min(1, ((brain[id] ? brain[id].top || brain[id].lv : lo) - lo) / (hi - lo))), 0) / POWER[p].g.length, 0) / ps.length, all = ps.reduce((a, p) => a + stones(brain, p), 0), x = Math.min(STEPS, part * 35 + Math.min(15, all / 60) + 1e-9); return { part: x / STEPS, step: Math.floor(x), next: x >= STEPS ? 1 : x % 1, stones: all }; } /* 50だんのうち 35は むずかしさ、15は石60こごとに一つ */
  const next = (brain, day, voice, E, goal) => powers(brain, day, voice, E).filter(x => x.open && x.goal === goal).sort((a, b) => want(b) - want(a));
  /* きょうの じゅけん：のびどきの力を2問、ほかの力を3問 */
  function juken(brain, day, E) { const L = next(brain, day, true, E, 'ju'), a = L.map(x => choose(x, brain, day, {})), again = L[0].g.find(id => id !== a[0]) || a[0]; return [a[0], a[1], again, a[2], a[3]]; }
  return { SHELF, ACT, STEPS, stones, tower, climb, next, choose, juken, POWER, IDS, FAV, plan, powers, invite, turnover, weak };
})();
if (typeof module !== 'undefined') module.exports = Michi;
