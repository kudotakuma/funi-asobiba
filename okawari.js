/* おかわり：朝の6問のあと、3問ごとに特典が一つ。1日3回まで。もらえる物は先に見せ、くじ引きも 時間の せかしも しない。
   もらった印は got[日]＝回数 だけ。たね・シールの数は そこから数えるので、2台で同じ日に取っても 一つ、合わせても 消えない */
'use strict';
const Okawari = (() => {
  const web = typeof window !== 'undefined', Mi = web ? Michi : require('./michi.js'), W = web ? Waza : require('./waza.js'), EACH = 3, MAX = 3;
  const GIFT = [{ n: 'きょう ずっと 2ばい そだつ', s: '2ばい そだつ', got: 'つれている なかまが、きょうは ずっと 2ばい そだつよ' }, { n: 'たねを 1こ', s: 'たね 1こ', got: 'たねを 1こ もらった！ 新しい子が 生まれる もとに なるよ' }, { n: 'きょうの シール', s: 'シール', got: 'シールちょうに 1まい ふえたよ' }];
  /* シール：順番に出る。取りのがしても、つぎに取った時に その続きが出る。ひと回りしたら、ふちが変わる */
  const PICS = 'cat apple sun bike cake piano fish umbrella train flower book ball house milk guitar cloud bus cap camera egg door pencil present rain cup tv chair letter bag dog box snow bed phone pen'.split(' '), EDGE = ['きいろ', 'ぎん', 'きん', 'にじ'];
  const seal = i => ({ pic: PICS[i % PICS.length], edge: Math.min(3, Math.floor(i / PICS.length)), no: i + 1 });
  const got = r => r.oka && r.oka.got || {}, n = (r, day) => got(r)[day] || 0, past = (r, k) => Object.values(got(r)).filter(v => v >= k).length, seeds = r => past(r, 2), seals = r => past(r, 3), twice = (r, day) => n(r, day) > 0;
  /* とちゅうの分。日が変わるか、別の端末で その回が終わっていれば、まっさら */
  const now = (r, day) => { const o = r.oka && r.oka.now, k = n(r, day); return o && o.day === day && o.k === k ? o : null; }, left = (r, day) => { const o = now(r, day); return EACH - (o ? o.i : 0); };
  const hear = (t, voice) => W.LIST[t][2].filter(id => voice || W.canHear(t, id));
  /* 3問：つまずいた わざ・せのび・すきな力。おくれている目標を先に、受験と英語を まぜる */
  function plan(r, day, voice, E) {
    const k = n(r, day), box = r.waza || {}, P = Mi.powers(r.brain, day, voice, E).filter(x => x.open), mean = g => { const a = P.filter(x => x.goal === g); return a.length ? a.reduce((s, x) => s + x.gap + x.rest * .05, 0) / a.length : -9; }, a = mean('en') > mean('ju') ? 'en' : 'ju', b = a === 'en' ? 'ju' : 'en', G = [a, b, k % 2 ? b : a], ids = [], w = {}, used = [];
    const plain = g => { for (const x of Mi.next(r.brain, day, voice, E, g)) { const L = x.g.filter(id => !ids.includes(id)); if (L.length) return Mi.choose({ ...x, g: L }, r.brain, day, {}); } return g === 'en' ? 'tsuna' : 'kotoba'; }, put = (i, t) => { used.push(t); const id = hear(t, voice).find(q => !W.QUIZ[q]); ids[i] = id || 'kotoba'; };
    let t = W.targets(box, day, { goal: G[0], voice, early: true })[0]; if (!t && (t = W.targets(box, day, { goal: G[1], voice, early: true })[0])) { G.splice(0, 3, b, a, k % 2 ? b : a); } if (t) { put(0, t); w[0] = { k: 'd', t }; } else ids[0] = plain(G[0]);
    const up = g => W.IDS.filter(q => !used.includes(q) && W.goal(q) === g && hear(q, voice).length).map(q => W.reach(box, q, day + 1)).filter(x => x && !used.includes(x.t) && (!box[x.t] || box[x.t].sd !== day) && hear(x.t, voice).length).sort((x, y) => (box[x.t] && box[x.t].sd || 0) - (box[y.t] && box[y.t].sd || 0) || x.lv - y.lv || (x.t < y.t ? -1 : 1))[0]; const s = up(G[1]) || null; if (s) { put(1, s.t); w[1] = { k: 's', ...s }; } else ids[1] = plain(G[1]);
    const like = Mi.IDS.filter(p => Mi.POWER[p].goal === G[2]).flatMap(p => Mi.POWER[p].g).filter(id => !ids.includes(id) && (voice || !['heya', 'omise'].includes(id))), plays = r.plays || {}; ids[2] = like.sort((x, y) => (plays[y] || 0) - (plays[x] || 0) || (like.indexOf(x) * 7 + day + k * 3) % 11 - (like.indexOf(y) * 7 + day + k * 3) % 11 || (x < y ? -1 : 1))[0] || plain(G[2]);
    return { list: ids, w };
  }
  function start(r, day, voice, E) { const o = now(r, day); if (o) return o; r.oka = r.oka || {}; r.oka.got = got(r); return r.oka.now = { day, k: n(r, day), i: 0, ...plan(r, day, voice, E) }; }
  /* 1問 考えおわった。3問で特典の印が付く。返す物＝もらった特典の番号（まだなら -1） */
  function step(r, day) { const o = now(r, day); if (!o || o.k >= MAX) return -1; if (++o.i < EACH) return -1; r.oka.got[day] = o.k + 1; delete r.oka.now; return o.k; }
  /* 考えて答えたか。読むのに要る時間より早い まちがいの連打と、読めるはずのない早さの答えは 数えない */
  const need = len => Math.min(4200, 700 + 30 * Math.min(120, len)), quick = (ms, len, again) => ms < need(len) * (again ? .5 : 1), thought = o => !(o.how === 'first' && o.ms < need(o.len) * .4) && (!o.rush || o.since >= need(o.len) * .5);
  const merge = (a, b, pick) => { if (!a && !b) return undefined; const g = {}; for (const o of [a, b]) for (const d in o && o.got || {}) g[d] = Math.max(g[d] || 0, Math.min(MAX, o.got[d] || 0)); const now = pick(a && a.now, b && b.now, x => x.day, x => x.k, x => x.i), r = { got: g }; if (now && (g[now.day] || 0) <= now.k) r.now = now; return r; };
  return { EACH, MAX, GIFT, PICS, EDGE, seal, n, seeds, seals, twice, now, left, plan, start, step, need, quick, thought, merge };
})();
if (typeof module !== 'undefined') module.exports = Okawari;
