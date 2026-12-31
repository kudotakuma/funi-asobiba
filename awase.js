/* あわせ：Fold と iPad の記録をそろえる。端末は自分の引き出しだけに書き、ほかの端末の引き出しは読むだけ。
   数えて増える物（石・ハート・育ち・朝の回数）は、どの端末で いくつ増えたかを別々に持って足す。同じ記録を何度あわせても増えず、どちらで遊んだ分も消えない */
'use strict';
const Awase = (() => {
  /* 受け取り口。空の間は、何も外へ出ない */
  const SAKI = 'https://script.google.com/macros/s/AKfycbzEjkut-v0u54AreS2bTPjdWXrLmbABawjpjFl2g2LJNX9CAyZ6Ii5Y4vAvap5JKSFILw/exec';
  const cp = o => JSON.parse(JSON.stringify(o)), num = v => typeof v === 'number' && isFinite(v) ? v : 0, keys = (...o) => [...new Set(o.flatMap(x => Object.keys(x || {})))].filter(k => k !== '__proto__').sort(), fog = q => typeof Nakama !== 'undefined' ? Nakama.keyOf(q) : require('./nakama.js').keyOf(q);
  /* 増えるだけの数：名前→値 */
  function counts(r) { const c = {}, put = (k, v) => { if (num(v) > 0) c[k] = v; }; put('days', r.days); put('hill', r.hill); put('eng', r.eng && r.eng.days); put('used', r.mon && r.mon.used); for (const k of keys(r.brain)) put('n|' + k, r.brain[k].n); for (const k of keys(r.plays)) put('p|' + k, r.plays[k]); for (const k of keys(r.mon && r.mon.heart)) put('h|' + k, r.mon.heart[k]); for (const k of keys(r.waza)) { const w = r.waza[k] || {}; put('w|' + k, w.n); put('wm|' + k, w.m); put('wo|' + k, w.ov); for (const q of keys(w.c)) put(`wc|${k}|${q}`, w.c[q]); } for (const k of keys(r.mon && r.mon.own)) put('x|' + k, r.mon.own[k].x); return c; }
  /* 送る前の支度：この端末で増えた分を数え直し、晴れた もやもやに印を付ける */
  function ready(r, dev, day, now) {
    r.parts = r.parts || {}; const c = counts(r), mine = r.parts[dev] = r.parts[dev] || {}; let grew = false;
    for (const k in c) { let other = 0; for (const d in r.parts) if (d !== dev) other += num(r.parts[d][k]); const v = Math.max(num(mine[k]), c[k] - other); if (v !== num(mine[k])) { mine[k] = v; grew = true; } } if (grew || !r.at) r.at = now;
    const have = new Set((r.miss || []).map(fog)); r.gone = r.gone || {}; for (const k of r.seen || []) if (!have.has(k)) r.gone[k] = day; for (const k in r.gone) if (r.gone[k] < day - 90) delete r.gone[k]; r.seen = [...have]; return r;
  }
  const str = o => JSON.stringify(o) || '';
  /* どちらを採るか。順番を入れかえても同じ答えになる */
  function pick(a, b, ...by) { if (!a) return b; if (!b) return a; for (const f of by) { const x = num(f(a)), y = num(f(b)); if (x !== y) return x > y ? a : b; } return str(a) >= str(b) ? a : b; }
  function merge(A, B) {
    const a = cp(A), b = cp(B), hi = num(a.at) !== num(b.at) ? num(a.at) > num(b.at) ? a : b : str(a) >= str(b) ? a : b, lo = hi === a ? b : a, r = { ...lo, ...hi };
    r.at = Math.max(num(a.at), num(b.at)); r.v = Math.max(num(a.v), num(b.v)) || 2;
    r.parts = {}; for (const d of keys(a.parts, b.parts)) { r.parts[d] = {}; const x = (a.parts || {})[d] || {}, y = (b.parts || {})[d] || {}; for (const k of keys(x, y)) r.parts[d][k] = Math.max(num(x[k]), num(y[k])); }
    const T = {}; for (const d in r.parts) for (const k in r.parts[d]) T[k] = num(T[k]) + r.parts[d][k]; const tot = k => num(T[k]);
    r.days = tot('days'); r.hill = tot('hill');
    r.brain = {}; for (const k of keys(a.brain, b.brain)) { const x = (a.brain || {})[k], y = (b.brain || {})[k], p = r.brain[k] = { ...pick(x, y, s => s.day, s => s.n) }; if (x && y) { p.top = Math.max(num(x.top), num(y.top)); if (x.from !== undefined || y.from !== undefined) p.from = Math.min(x.from ?? 99, y.from ?? 99); p.s = Math.max(num(x.s), num(y.s)); } p.n = tot('n|' + k); }
    r.words = {}; for (const k of keys(a.words, b.words)) r.words[k] = pick((a.words || {})[k], (b.words || {})[k], w => w.due, w => w.n);
    r.sun = { ...a.sun, ...b.sun }; for (const k in r.sun) r.sun[k] = Boolean((a.sun || {})[k] || (b.sun || {})[k]);
    r.plays = {}; for (const k of keys(a.plays, b.plays)) r.plays[k] = tot('p|' + k);
    const ea = a.eng || {}, eb = b.eng || {}, seen = new Set(); r.eng = { ...lo.eng, ...hi.eng, days: tot('eng'), mock: [...ea.mock || [], ...eb.mock || []].filter(m => !seen.has(str(m)) && seen.add(str(m))).sort((x, y) => x.d - y.d || (str(x) < str(y) ? -1 : 1)).slice(-12) }; if (ea.day || eb.day) r.eng.day = Math.max(num(ea.day), num(eb.day));
    r.today = pick(a.today, b.today, t => t.day, t => t.done ? 1 : 0, t => t.i) || null; r.koto = pick(a.koto, b.koto, t => t.day, t => t.i); r.saso = pick(a.saso, b.saso, t => t.day, t => (t.list || []).filter(x => x.done).length); for (const k of ['koto', 'saso']) if (!r[k]) delete r[k];
    const ma = a.mon || {}, mb = b.mon || {}, own = {}; for (const k of keys(ma.own, mb.own)) { const x = (ma.own || {})[k], y = (mb.own || {})[k]; own[k] = { ...x, ...y, x: tot('x|' + k), f: Math.max(num(x && x.f), num(y && y.f)) }; } const heart = {}; for (const k of keys(ma.heart, mb.heart)) heart[k] = tot('h|' + k);
    const party = ((hi.mon || {}).party || []).length ? hi.mon.party : (lo.mon || {}).party || []; r.mon = { ...lo.mon, ...hi.mon, own, heart, party: party.filter(k => own[k]).slice(0, 3) }; if (T.used) r.mon.used = tot('used');
    /* わざ：数は端末ごとに数えて足す。できぐあいと段は、新しく やった側 */
    if (a.waza || b.waza) { r.waza = {}; for (const k of keys(a.waza, b.waza)) { const x = (a.waza || {})[k], y = (b.waza || {})[k], w = r.waza[k] = { ...pick(x, y, s => s.day, s => s.n) }, c = {}; w.n = tot('w|' + k); w.m = tot('wm|' + k); w.lo = Math.min(x ? num(x.lo) : 99, y ? num(y.lo) : 99); if (tot('wo|' + k)) { w.ov = tot('wo|' + k); w.od = Math.max(num(x && x.od), num(y && y.od)); } for (const q of keys(x && x.c, y && y.c)) c[q] = tot(`wc|${k}|${q}`); if (keys(c).length) w.c = c; } }
    const oka = (typeof Okawari !== 'undefined' ? Okawari : require('./okawari.js')).merge(a.oka, b.oka, pick); if (oka) r.oka = oka; if (a.toi || b.toi) { const day = Math.max(num(a.toi && a.toi.day), num(b.toi && b.toi.day)), by = {}; for (const o of [a.toi, b.toi]) if (o && o.day === day) for (const d in o.by || {}) by[d] = Math.max(num(by[d]), num(o.by[d])); r.toi = { day, by }; }
    r.gone = {}; for (const k of keys(a.gone, b.gone)) r.gone[k] = Math.max(num((a.gone || {})[k]), num((b.gone || {})[k])); const M = {}; for (const e of [...a.miss || [], ...b.miss || []]) { const k = fog(e); if (num(r.gone[k]) > num(e.born)) continue; M[k] = pick(M[k], e, q => q.born, q => q.due); } r.miss = Object.keys(M).sort((x, y) => num(M[x].born) - num(M[y].born) || (x < y ? -1 : 1)).map(k => M[k]).slice(-40); r.seen = r.miss.map(fog);
    return r;
  }
  /* 外へ出すのは、遊びの記録だけ。合言葉・音・控えの日付は出さない */
  const out = r => { const o = cp(r); for (const k of ['awase', 'sound', 'bk']) delete o[k]; return o; }, valid = o => o && typeof o === 'object' && !Array.isArray(o) && o.brain && typeof o.brain === 'object' && o.mon && typeof o.mon === 'object' && o.parts && typeof o.parts === 'object';

  let busy = false, wait = null, told = '', lastTry = 0; const jobs = {}; let no = 0;
  function send(o) {
    const s = JSON.stringify(o); if (typeof window !== 'undefined' && window.AWASE_TEST) return window.AWASE_TEST(s); if (!SAKI) return Promise.reject(new Error('saki'));
    if (window.Box) return new Promise((ok, ng) => { if (!Box.net) return ng(new Error('old')); const id = ++no, tm = setTimeout(() => { delete jobs[id]; ng(new Error('time')); }, 40000); jobs[id] = t => { clearTimeout(tm); delete jobs[id]; try { ok(JSON.parse(t)); } catch (e) { ng(e); } }; Box.net(id, SAKI, s); });
    const c = new AbortController(), tm = setTimeout(() => c.abort(), 40000); return fetch(SAKI, { method: 'POST', body: s, signal: c.signal, credentials: 'omit', referrerPolicy: 'no-referrer' }).then(r => r.json()).finally(() => clearTimeout(tm));
  }
  const day = () => Asobi.day(), on = () => !!(keep.awase && keep.awase.k), playing = () => mode === 'play' || mode === 'pause' || mode === 'moshi' || mode === 'fest' || mode === 'hito';
  /* 受け取った記録を、遊んでいない時に合わせる */
  function apply(L) { ready(keep, keep.awase.dev, day(), Date.now()); let r = cp(keep); for (const o of L) r = merge(r, o); const { sound, awase, bk } = keep; Object.assign(keep, r, { sound, awase, bk }); store.put(keep); }
  /* quiet＝裏での見直し。画面の言葉は変えない。相手とほぼ同時につなぐと、相手の分が後から届くので、開いている間は何度か見直す */
  async function run(hand, quiet) {
    if (!on() || busy || (!hand && Date.now() - lastTry < 4000)) return false; if (playing()) { wait = true; return false; } busy = true; lastTry = Date.now(); wait = null; if (!quiet) { told = 'そろえています…'; paint(); }
    try {
      const g = await send({ k: keep.awase.k, op: 'get' }); if (!g || !g.ok) throw new Error(g && g.e === 'key' ? 'key' : 'net'); const L = Object.values(g.d || {}).map(s => { try { return JSON.parse(s); } catch (e) { return null; } }).filter(valid);
      if (playing()) { wait = true; told = ''; return false; } const was = str(out(keep)); apply(L); const body = str(out(keep)); if (body !== (g.d || {})[keep.awase.dev]) { const p = await send({ k: keep.awase.k, op: 'put', dev: keep.awase.dev, d: body }); if (!p || !p.ok) throw new Error(p && p.e === 'key' ? 'key' : 'net'); }
      keep.awase.last = Date.now(); keep.awase.n = new Set([...Object.keys(g.d || {}), keep.awase.dev]).size; store.put(keep); told = ''; if (!quiet || body !== was) fresh(); if (!quiet) look(0); return true;
    } catch (e) { if (!quiet) told = e.message === 'key' ? 'あいことばが ちがいます' : 'いまは つながりません。記録は この端末に あります。つながった時に そろえます'; return false; } finally { busy = false; paint(); }
  }
  /* 届いた数を、いま見ている画面にも出す */
  function fresh() { if (mode === 'home') show('home'); else if (mode === 'mons' && document.querySelector('#card').hidden) Mori.paint(); }
  const LOOK = [6, 15, 30, 60, 120]; let eye = 0; function look(i) { clearTimeout(eye); eye = setTimeout(async () => { if (!document.hidden) await run(false, true); look(i + 1); }, (LOOK[i] || 180) * 1000); }
  function status() { if (told) return told; const a = keep.awase || {}; if (!a.last) return 'まだ つないでいません'; const d = new Date(a.last); return `さいごに そろえた時：${d.getMonth() + 1}月${d.getDate()}日 ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}（${a.n || 1}台）　ずかん ${Nakama.dex(keep.mon)}しゅるい`; }
  const html = () => !SAKI && !window.AWASE_TEST ? '' : `<div id="awase"><h2>FoldとiPadを そろえる</h2>${on() ? '<p>学習の記録も なかまも、開いた時と 遊び終わった時に 自動でそろいます。両方で 遊んだ分は たし合わせます。下の「ずかん」の数が 両方で同じなら、そろっています。</p>' : '<p>好きな「あいことば」を決めて、両方の端末に 同じ物を 1回だけ 入れてください（ひらがなで8文字から。人に 当てられにくい言葉で）。あとは 自動でそろいます。送るのは 遊びの記録だけで、名前は 入りません。</p><input id="awk" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="あいことば">'}<button class="mini" id="awb">${on() ? 'いま そろえる' : 'つなぐ'}</button><p id="aws">${status()}</p></div>`;
  function paint() { const e = typeof document !== 'undefined' && document.querySelector('#awase'); if (!e) return; const typed = document.querySelector('#awk'); if (typed && !on()) { document.querySelector('#aws').textContent = status(); return; } e.outerHTML = html(); }
  async function join() { const v = document.querySelector('#awk').value.normalize('NFKC').toLowerCase().replace(/[\u30a1-\u30f6]/g, c => String.fromCharCode(c.charCodeAt(0) - 96)).replace(/[\s\p{P}]/gu, ''); if (v.length < 8) { told = 'もう少し 長い ことばに してください（8文字から）'; return paint(); } const dev = [...crypto.getRandomValues(new Uint8Array(6))].map(x => x.toString(16).padStart(2, '0')).join(''); keep.awase = { k: v, dev }; const ok = await run(true); if (!ok && told.includes('ちがいます')) { delete keep.awase; } store.put(keep); paint(); }
  function start() { window.onNet = (id, t) => jobs[id] && jobs[id](t); document.addEventListener('visibilitychange', () => { if (!document.hidden) run(); }); addEventListener('online', () => run()); document.addEventListener('click', e => { if (e.target.id === 'awb') on() ? run(true) : join(); }); setTimeout(run, 300); }
  /* 頁が変わるたびに呼ばれる：遊び終わったら そろえる */
  let old = ''; const moved = m => { const was = old; old = m; if (m === 'mons' && was !== 'mons') setTimeout(() => run(false, true), 50); if (m === 'end' || (wait && m === 'home') || (m === 'home' && (was === 'play' || was === 'pause' || was === 'fest'))) setTimeout(run, 500); };
  return { SAKI, counts, ready, merge, out, valid, run, html, start, moved, on };
})();
if (typeof module !== 'undefined') module.exports = Awase;
