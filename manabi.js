/* あたまの遊び15種の「問題を作る所」だけ（絵は asobi.js）。難しさ lv は 0〜12：0〜2＝小2、3〜6＝小3（ここから始める）、7〜9＝小4の入口、10〜12＝小5へ。
   どの問題も、答えが決まる事を総当たりで確かめてから出す。試験は test.js */
'use strict';
const Manabi = (() => {
  const K = typeof Kotoba !== 'undefined' ? Kotoba : require('./kotoba.js'), KINDS = ['sun', 'drop', 'saku', 'leaf', 'yama'], NAME = { sun: 'Funi', drop: 'しずく', saku: 'さくら', leaf: 'はっぱ', yama: 'やま' };
  const D = r => ({ i: (a, b) => a + Math.floor(r() * (b - a + 1)), of: a => a[Math.floor(r() * a.length)], mix: a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }, yes: p => r() < p });
  const perms = a => a.length < 2 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map(p => [x, ...p])), pairs = a => a.flatMap((x, i) => a.slice(i + 1).map(y => [x, y])), forever = f => { for (let i = 0; i < 5000; i++) { const p = f(i); if (p) return p; } throw new Error('作れない'); };
  /* 選ぶ物：正しい一つと、まぎらわしい物 */
  const pick = (d, right, wrong) => { const all = d.mix([right, ...wrong]); return { choices: all, answer: all.indexOf(right) }; };

  /* 1 かずぽん：となりへ指をつなげて、ちょうどの数を作る */
  const KZ = [{ op: '+', n: 4, hi: 5, t: [6, 10], len: 3 }, { op: '+', n: 4, hi: 9, t: [10, 18], len: 3 }, { op: '+', n: 5, hi: 9, t: [18, 28], len: 4 }, { op: '×', n: 4, hi: 9, len: 2 }, { op: '+', n: 5, tens: true, t: [100, 100], len: 3 }, { op: '×', n: 5, hi: 9, len: 2 }, { op: '+', n: 5, hi: 9, t: [20, 34], len: 4, just: true }, { op: '×', n: 5, hi: 5, len: 3, just: true }, { op: '+', n: 5, tens: true, t: [150, 250], len: 4, just: true }, { op: '×', n: 5, hi: 6, len: 4, just: true },
    { op: '×', n: 5, hi: 9, len: 3, just: true, cap: 240 }, { op: '+', n: 5, tens: true, t: [250, 350], len: 5, just: true }, { op: '×', n: 5, hi: 9, len: 4, just: true, cap: 480 }];
  const near = (a, b, n) => Math.abs(a % n - b % n) + Math.abs(Math.floor(a / n) - Math.floor(b / n)) === 1;
  const val = (op, a) => a.reduce((x, y) => op === '×' ? x * y : x + y);
  function paths(cells, n, len) { const out = []; const go = p => { if (p.length > 1) out.push(p); if (p.length === len) return; const e = p[p.length - 1]; for (const q of [e - n, e + n, e % n ? e - 1 : -1, e % n < n - 1 ? e + 1 : -1]) if (q >= 0 && q < n * n && !p.includes(q)) go([...p, q]); }; for (let i = 0; i < n * n; i++) go([i]); return out; }
  const tile = (d, s) => s.tens ? d.i(1, 9) * 10 + (d.yes(.35) ? 5 : 0) : d.i(s.op === '×' ? 2 : 1, s.hi);
  function kazuTarget(d, s, cells) { const all = d.mix(paths(cells, s.n, s.len).filter(p => !s.just || p.length === s.len)), hit = all.find(p => { const v = val(s.op, p.map(i => cells[i])); return s.op === '×' ? v <= (s.cap || 150) && (!s.just || p.length === s.len) : v >= s.t[0] && v <= s.t[1]; }); return hit ? { target: val(s.op, hit.map(i => cells[i])), sample: hit } : null; }
  function kazu(lv, r) { const d = D(r), s = KZ[lv]; return forever(() => { const cells = Array.from({ length: s.n * s.n }, () => tile(d, s)), t = kazuTarget(d, s, cells); return t && { ...s, cells, ...t, rounds: 3, ask: s.op === '×' ? `かけて ${t.target} に なる子を つなごう` : `あわせて ${t.target} に なる子を つなごう`, sub: s.just ? `${s.len}つ ちょうど つかう` : '' }; }); }
  function kazuNext(p, path, r) { const d = D(r), n = p.n; const c = p.cells.map((x, i) => path.includes(i) ? null : x); for (let x = 0; x < n; x++) { const col = []; for (let y = n - 1; y >= 0; y--) if (c[y * n + x] !== null) col.push(c[y * n + x]); for (let y = n - 1, k = 0; y >= 0; y--, k++) c[y * n + x] = col[k] ?? null; } return forever(i => { let cells = c.map(x => x === null ? tile(d, p) : x), t = kazuTarget(d, p, cells) || i > 200 && kazuTarget(d, p, cells = cells.map(() => tile(d, p))); return t && { cells, ...t, ask: p.op === '×' ? `かけて ${t.target} に なる子を つなごう` : `あわせて ${t.target} に なる子を つなごう` }; }); }
  const kazuOk = (p, path) => path.length > 1 && (!p.just || path.length === p.len) && path.every((x, i) => !i || near(x, path[i - 1], p.n)) && new Set(path).size === path.length && val(p.op, path.map(i => p.cells[i])) === p.target;

  /* 2 だれかな：手がかりに合う、たった一人を起こす。上の方では、うそつきを見やぶる */
  const FACT = [
    ...KINDS.slice(1).map(k => [`${NAME[k]} です`, `${NAME[k]} では ありません`, f => f.k === k]), ['ぼうしを かぶっています', 'ぼうしは かぶって いません', f => f.hat], ['マフラーを しています', 'マフラーは して いません', f => f.scarf], ['大きい 子です', '大きく ありません', f => f.big],
    ['いちばん 上の だんに います', '上の だんには いません', (f, a) => f.y === 0], ['いちばん 左に います', '左はしには いません', f => f.x === 0], ['いちばん 右に います', '右はしには いません', (f, a) => f.x === a.w - 1],
  ];
  const BESIDE = KINDS.slice(1).map(k => [`${NAME[k]}の すぐ となり（よこ）に います`, '', (f, a) => a.list.some(o => o.k === k && o.y === f.y && Math.abs(o.x - f.x) === 1)]);
  function dare(lv, r) {
    const d = D(r); if (lv >= 6 && (lv > 7 || d.yes(.5))) return uso(lv, d);
    const w = lv < 2 ? 3 : lv < 5 ? 3 : 4, h = lv < 1 ? 1 : lv < 4 ? 2 : 3, want = Math.min(4, 2 + (lv > 1) + (lv > 4));
    return forever(() => {
      const list = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) list.push({ x, y, k: d.of(KINDS.slice(1)), hat: d.yes(.5), scarf: lv > 0 && d.yes(.5), big: lv > 1 && d.yes(.4) }); const a = { list, w, h }, me = d.i(0, list.length - 1), f = list[me];
      const pool = d.mix(FACT.slice(0, lv < 1 ? 5 : lv < 2 ? 6 : h > 1 ? 10 : 7).concat(lv > 2 ? BESIDE : [])).map(([yes, no, t]) => t(f, a) ? [yes, t] : no && lv > 0 ? [no, x => !t(x, a)] : null).filter(Boolean); let left = list, clues = [];
      for (const [say, t] of pool) { if (/ません/.test(say) && clues.some(c => /ません/.test(c.say))) continue; const next = left.filter(x => t(x, a)); if (next.length < left.length) { clues.push({ say, ok: list.map(x => t(x, a)) }); left = next; } if (left.length === 1) break; }
      if (left.length !== 1 || clues.length !== want && !(lv < 1 && clues.length === 1)) return null; if (clues.some((c, i) => list.filter((x, j) => clues.every((q, m) => m === i || q.ok[j])).length === 1)) return null;   // どの手がかりも要る
      return { list, w, h, clues, answer: me, ask: 'この子を さがして おこそう' };
    });
  }
  function uso(lv, d) {
    const n = lv > 9 ? 5 : lv > 8 ? 4 : 3, bad = lv > 10 ? 2 : 1; return forever(() => {
      const who = d.mix(n > 4 ? KINDS : KINDS.slice(1)).slice(0, n), star = d.i(0, n - 1), liar = d.i(0, n - 1), say = who.map((k, i) => { const t = d.i(0, n - 1), not = d.yes(.5); return { t, not }; }), truth = (s, st) => (s.t === st) !== s.not;
      const sol = []; for (let s = 0; s < n; s++) { const lies = say.filter(x => !truth(x, s)).length; if (lies === bad) sol.push(s); } if (sol.length !== 1 || sol[0] !== star) return null; const liars = [...say.keys()].filter(i => !truth(say[i], star)); if (new Set(say.map(x => x.t + '' + x.not)).size < n) return null;
      const list = who.map((k, i) => ({ x: n > 4 ? i % 3 : i, y: n > 4 ? i / 3 | 0 : 0, k, says: say[i].t === i ? (say[i].not ? 'ここには ないよ' : 'ここに あるよ') : `${NAME[who[say[i].t]]}は ${say[i].not ? 'もってないよ' : 'もってるよ'}` })); return { list, w: n > 4 ? 3 : n, h: n > 4 ? 2 : 1, clues: [], liars, answer: star, uso: true, say, ask: '★を もっているのは だれ？', sub: bad > 1 ? 'うそつきは 二人。あとは ほんとう' : 'うそつきは 一人だけ。あとは ほんとう' };
    });
  }

  /* 3 じゅんばん：レースの順位を、話から組み立てる */
  function juni(lv, r) {
    const d = D(r), n = lv < 2 ? 3 : lv < 6 ? 4 : 5; return forever(() => {
      const who = d.mix(KINDS).slice(0, n), all = perms(who), at = (p, k) => p.indexOf(k), pool = [];
      for (const [a, b] of pairs(who)) { for (const [x, y] of [[a, b], [b, a]]) { if (at(who, x) < at(who, y)) { pool.push([`${NAME[x]}は ${NAME[y]}より 先に ゴール`, p => at(p, x) < at(p, y), 1]); if (at(who, y) - at(who, x) === 1) pool.push([`${NAME[x]}の すぐ つぎに ${NAME[y]}が ゴール`, p => at(p, y) - at(p, x) === 1, 2]); if (lv > 3 && at(who, y) - at(who, x) === 2) pool.push([`${NAME[x]}と ${NAME[y]}の 間に 一人 いる`, p => Math.abs(at(p, y) - at(p, x)) === 2, 3]); if (lv > 9 && at(who, y) - at(who, x) === 3) pool.push([`${NAME[x]}と ${NAME[y]}の 間に 二人 いる`, p => Math.abs(at(p, y) - at(p, x)) === 3, 3]); } } }
      who.forEach((k, i) => { pool.push([`${NAME[k]}は ${i + 1}ばん`, p => at(p, k) === i, 0]); for (let j = 0; j < n; j++) if (j !== i) pool.push([`${NAME[k]}は ${j + 1}ばんでは ない`, p => at(p, k) !== j, 2]); if (lv > 5 && i > 0 && i < n - 1) pool.push([`${NAME[k]}は 1ばんでも さいごでも ない`, p => at(p, k) > 0 && at(p, k) < n - 1, 3]); });
      let left = all; const clues = [], many = lv < 1 ? 2 : lv < 3 ? 3 : lv < 7 ? 4 : 5; for (const [say, t, hard] of d.mix(pool)) { if (hard === 0 && (lv > 2 || clues.some(c => c.hard === 0))) continue; if (hard > lv / 2 + 1) continue; if (lv > 9 && hard < 2 && clues.some(c => c.hard < 2)) continue; if (lv > 11 && hard < 2) continue; const next = left.filter(t); if (next.length < left.length) { clues.push({ say, t, hard }); left = next; } if (left.length === 1 || clues.length === many) break; }
      if (left.length !== 1 || clues.length < 2) return null; for (let i = 0; i < clues.length; i++) if (all.filter(p => clues.every((c, j) => j === i || c.t(p))).length === 1) return null; return { who: d.mix(who), clues, answer: left[0], ask: 'ゴールした じゅんに ならべよう' };
    });
  }

  /* 4 ひとふで：空いている所を、一度ずつ全部通る */
  function hito(lv, r) {
    const d = D(r), [w, h, fill] = [[3, 3, 7], [3, 3, 9], [4, 3, 11], [4, 4, 13], [4, 4, 15], [5, 4, 18], [5, 5, 21], [5, 5, 24], [6, 5, 27], [6, 6, 33], [6, 6, 35], [7, 6, 40], [7, 7, 46]][lv]; return forever(() => {
      let best = [d.i(0, w * h - 1)]; const step = c => [c - w, c + w, c % w ? c - 1 : -1, c % w < w - 1 ? c + 1 : -1].filter(q => q >= 0 && q < w * h); let p = [...best], used = new Set(p);
      for (let i = 0; i < 400 && p.length < fill; i++) { const e = p[p.length - 1], o = step(e).filter(q => !used.has(q)); if (o.length) { o.sort((a, b) => step(a).filter(q => !used.has(q)).length - step(b).filter(q => !used.has(q)).length); const q = d.yes(.75) ? o[0] : d.of(o); p.push(q); used.add(q); } else { const q = d.of(step(e)), k = p.indexOf(q); p = [...p.slice(0, k + 1), ...p.slice(k + 1).reverse()]; } }
      return p.length === fill && { w, h, start: p[0], open: [...p].sort((a, b) => a - b), sample: p, ask: 'ぜんぶの マスを 一どずつ 通ろう' };
    });
  }

  /* 5 めいれい：進む・右を向く・左を向く・くりかえす を並べて、Funi の車を動かす */
  const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
  function drive(p, prog) { let { x, y, d } = p.start; const trail = [[x, y, d]], got = new Set(), stars = p.stars.map(s => s.join()); let crash = false; const flat = prog.flatMap(c => c.length > 1 ? Array(+c[1]).fill(c[0]) : [c]); for (const c of flat) { if (c === 'F') { const a = x + DX[d], b = y + DY[d]; if (a < 0 || b < 0 || a >= p.w || b >= p.h || p.rocks.includes(b * p.w + a)) { crash = true; trail.push([x, y, d, 'x']); break; } x = a; y = b; if (stars.includes([x, y].join())) got.add([x, y].join()); } else d = (d + (c === 'R' ? 1 : 3)) % 4; trail.push([x, y, d]); } return { trail, crash, ok: !crash && got.size === stars.length }; }
  function meirei(lv, r) {
    const d = D(r), w = lv < 2 ? 3 : lv < 5 ? 4 : lv < 11 ? 5 : 6, h = w, legs = lv < 1 ? 1 : lv < 3 ? 2 : lv < 6 ? 3 : lv < 10 ? 4 : lv < 12 ? 5 : 6, loop = lv > 2; return forever(() => {
      let x = d.i(0, w - 1), y = d.i(0, h - 1), dir = d.i(0, 3); const start = { x, y, d: dir }, prog = [], seen = [y * w + x], stars = []; for (let i = 0; i < legs; i++) { if (i || lv > 0 && d.yes(.4)) { const t = d.yes(.5) ? 'R' : 'L'; prog.push(t); dir = (dir + (t === 'R' ? 1 : 3)) % 4; } const go = d.i(lv < 1 ? 2 : 1, Math.min(4, w - 1)); for (let k = 0; k < go; k++) { x += DX[dir]; y += DY[dir]; const c = y * w + x; if (x < 0 || y < 0 || x >= w || y >= h || seen.includes(c)) return null; seen.push(c); } loop && go > 1 ? prog.push('F' + go) : prog.push(...Array(go).fill('F')); if (i === legs - 1 || d.yes(.5)) stars.push([x, y]); }
      const rocks = d.mix(Array.from({ length: w * h }, (_, i) => i).filter(i => !seen.includes(i))).slice(0, lv < 1 ? 1 : lv + 1), p = { w, h, start, stars, rocks, max: prog.length, loop, sample: prog, ask: loop ? 'めいれいを ならべて ★を ぜんぶ とろう' : 'めいれいを ならべて ★まで 行こう', sub: loop ? `カード ${prog.length}まいまで` : '' }; if (!loop) p.max = prog.length + 2; return drive(p, prog).ok && prog.length >= 2 && prog.length <= (lv < 10 ? 9 : 11) && p;
    });
  }

  /* 6 くるくる：頭の中で、回す・うつす・ひらく・数える */
  const norm = c => { const x = Math.min(...c.map(p => p[0])), y = Math.min(...c.map(p => p[1])); return c.map(p => [p[0] - x, p[1] - y]).sort((a, b) => a[1] - b[1] || a[0] - b[0]); }, key = c => JSON.stringify(norm(c)), turn = c => c.map(([x, y]) => [-y, x]), flip = c => c.map(([x, y]) => [-x, y]), spins = c => { const o = [c]; for (let i = 0; i < 3; i++) o.push(turn(o[i])); return o.map(norm); };
  function blob(d, n) { const c = [[0, 0]]; while (c.length < n) { const [x, y] = d.of(c), k = d.i(0, 3), q = [x + DX[k], y + DY[k]]; if (!c.some(p => p[0] === q[0] && p[1] === q[1])) c.push(q); } return norm(c); }
  const wide = c => Math.max(...c.map(p => Math.max(p[0], p[1]))) + 1;
  const NETS = [['.0..', '1234', '.5..'], ['0...', '1234', '5...'], ['.0..', '1234', '5...'], ['0...', '1234', '..5.'], ['..0.', '1234', '.5..'], ['0...', '1234', '...5']];
  function opposite(net) { const at = {}; net.forEach((s, y) => [...s].forEach((c, x) => { if (c !== '.') at[c] = [x, y]; })); const n = { 0: [0, 0, 1] }, seen = {}, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], neg = a => a.map(v => -v); const go = (c, up, rt) => { const N = cross(rt, up); seen[c] = N; const [x, y] = at[c]; for (const [dx, dy, u, rr] of [[1, 0, up, neg(N)], [-1, 0, up, N], [0, -1, neg(N), rt], [0, 1, N, rt]]) { const q = Object.keys(at).find(k => at[k][0] === x + dx && at[k][1] === y + dy); if (q && !seen[q]) go(q, u, rr); } }; go('1', [0, 1, 0], [1, 0, 0]); const o = {}; for (const a in seen) o[a] = Object.keys(seen).find(b => seen[a].every((v, i) => v + seen[b][i] === 0)); return o; }
  function katachi(lv, r) {
    const d = D(r), type = d.of([['same'], ['same', 'mirror'], ['mirror', 'count'], ['turn', 'count'], ['turn', 'hole'], ['hole', 'count'], ['turn', 'hole2'], ['net', 'hole2'], ['net', 'count'], ['net', 'hole2', 'turn'], ['count', 'net', 'turn'], ['skin', 'hole2', 'turn'], ['skin', 'net', 'turn']][lv]);
    if (type === 'count' || type === 'skin') { const skin = type === 'skin', n = skin ? lv < 12 ? 2 : 3 : lv < 4 ? 2 : lv < 10 ? 3 : 4, m = skin ? 3 : lv > 7 && lv < 10 ? 4 : 3; const g = Array.from({ length: n }, () => Array.from({ length: n }, () => d.i(1, m))); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { if (y) g[y][x] = Math.min(g[y][x], g[y - 1][x]); if (x) g[y][x] = Math.min(g[y][x], g[y][x - 1]); } if (skin) { const front = g[0].map((_, x) => Math.max(...g.map(q => q[x]))).reduce((a, b) => a + b), side = g.map(q => Math.max(...q)).reduce((a, b) => a + b), up = n * n; return { type: 'count', skin: [up, front, side], g, num: 2 * (up + front + side), ask: '外がわの 四角い めんは ぜんぶで 何まい？', sub: 'うしろと、下の めんも 数えるよ', unit: 'まい' }; }
      return { type, g, num: g.flat().reduce((a, b) => a + b), ask: 'つみ木は ぜんぶで 何こ？', sub: 'かくれた 木も あるよ', unit: 'こ' }; }
    if (type === 'net') { const net = d.of(NETS), faces = d.mix(['sun', 'drop', 'saku', 'leaf', 'yama', 'star']), o = opposite(net), q = d.i(0, 5), a = +o[q]; const c = pick(d, a, d.mix([0, 1, 2, 3, 4, 5].filter(i => i !== a && i !== q)).slice(0, 3)); return { type, net, faces, q, face: true, choices: c.choices.map(i => faces[i]), answer: c.answer, ask: `くみ立てると、${{ star: '★', ...NAME }[faces[q]]}の むかいに 来るのは？` }; }
    if (type === 'hole' || type === 'hole2') { return forever(() => { const n = 4, two = type === 'hole2', spots = d.mix((two ? [[2, 2], [3, 2], [2, 3], [3, 3]] : [[2, 0], [3, 0], [2, 1], [3, 1], [2, 2], [3, 2], [2, 3], [3, 3]])).slice(0, two ? d.i(1, 2) : d.i(1, 2)), open = (s, a, b) => { let o = [...s]; if (a) o = o.concat(o.map(([x, y]) => [3 - x, y])); if (b) o = o.concat(o.map(([x, y]) => [x, 3 - y])); return o; }, right = open(spots, true, two), wrong = [open(spots, false, true), open(spots, true, !two), open(spots.map(([x, y]) => [5 - x, y]), true, two), open(spots.map(([x, y]) => [x, two ? 5 - y : 3 - y]), true, two), spots]; const seen = new Set([key2(right)]), w = wrong.filter(x => { const k = key2(x); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 3); return w.length === 3 && { type, spots, two, n, ...pick(d, right, w), ask: 'おって あなを あけた。ひらくと？', holes: true }; }); }
    return forever(() => {
      const c = blob(d, lv < 2 ? 4 : lv < 7 ? 5 : lv < 10 ? 6 : 7), m = norm(flip(c)); if (wide(c) > 4 || spins(c).some(s => key(s) === key(m)) || new Set(spins(c).map(key)).size < 4) return null; const other = []; for (let i = 0; i < 60 && other.length < 3; i++) { const b = blob(d, c.length); if (wide(b) <= 4 && ![...spins(c), ...spins(m), ...other.flatMap(o => [...spins(o), ...spins(norm(flip(o)))])].some(s => key(s) === key(b))) other.push(b); } if (other.length < 3) return null; const k = d.i(1, 3);
      if (type === 'same') return { type, c, ...pick(d, spins(c)[k], other.map(o => spins(o)[d.i(0, 3)])), ask: 'まわすと ぴったり 同じに なるのは？', blocks: true };
      if (type === 'mirror') return { type, c, ...pick(d, m, [c, norm(turn(turn(m))), other[0]]), ask: 'かがみに うつすと どれ？', blocks: true };
      return { type, c, ...pick(d, spins(c)[k], [m, spins(m)[1], spins(m)[2]].sort(() => 0)), ask: 'まわすと 同じに なるのは？', sub: 'うらがえしは ちがうよ', blocks: true };
    });
  }
  const key2 = h => JSON.stringify([...new Set(h.map(String))].sort());

  /* 7 きまり：並び方のきまりを見つけて、先を当てる */
  function kimari(lv, r) {
    const d = D(r), ks = d.mix(KINDS); if (lv < 3 || lv < 6 && d.yes(.35)) { const base = [[0, 1], [0, 0, 1], [0, 1, 1, 2], [0, 1, 2, 1], [0, 1, 0, 2], [0, 0, 1, 2, 2]][Math.min(5, d.i(lv, lv + 2))], n = lv < 2 ? 8 : 10, seq = Array.from({ length: n }, (_, i) => ks[base[i % base.length]]);
      if (lv > 1) { const at = lv < 4 ? d.i(12, 20) : d.i(24, 45); return { row: seq, choices: [...new Set(seq)], answer: [...new Set(seq)].indexOf(ks[base[(at - 1) % base.length]]), nth: at, unitlen: base.length, base: base.map(i => ks[i]), face: true, ask: `このまま つづくと ${at}ばんめは だれ？` }; } const hole = d.i(4, n - 1); return { row: seq.map((k, i) => i === hole ? null : k), choices: d.mix([...new Set([...seq, ks[4]])]).slice(0, 4).includes(seq[hole]) ? (() => { const c = pick(d, seq[hole], [...new Set([...seq, ks[4]])].filter(k => k !== seq[hole])); p0 = c.answer; return c.choices; })() : (() => { const c = pick(d, seq[hole], [...new Set([...seq, ks[4]])].filter(k => k !== seq[hole])); p0 = c.answer; return c.choices; })(), answer: p0, unitlen: base.length, base: base.map(i => ks[i]), face: true, ask: '？に 入るのは だれ？' }; }
    if (lv > 3 && d.yes(.4)) { const n = lv < 7 ? d.i(4, 6) : lv < 10 ? d.i(8, 12) : d.i(13, 20), type = d.of(['stairs', 'square', 'fence']), f = { stairs: k => k * (k + 1) / 2, square: k => k * k, fence: k => 3 * k + 1 }[type]; return { grow: type, show: [1, 2, 3], num: f(n), nth: n, f: [1, 2, 3, 4].map(f), ask: `${n}ばんめは 何こ？`, sub: '1つ ふえる たびに 何こ ふえる？', unit: 'こ' }; }
    return forever(() => { const a = d.i(1, 12), s = d.i(2, lv < 5 ? 6 : 9), kind = lv < 5 ? d.of(['add', 'sub']) : lv < 10 ? d.of(['add', 'two', 'up', 'mul']) : d.of(['fib', 'square', 'even', 'mul3', 'two']), n = 6, v = [kind === 'mul3' ? d.i(1, 3) : kind === 'square' ? a * a : a]; if (kind === 'fib') v.push(s); for (let i = v.length; i < n; i++) v.push(kind === 'fib' ? v[i - 1] + v[i - 2] : kind === 'square' ? (a + i) ** 2 : kind === 'even' ? v[i - 1] + s + i * 2 : kind === 'mul3' ? v[i - 1] * 3 : kind === 'add' ? v[i - 1] + s : kind === 'sub' ? v[i - 1] - s : kind === 'two' ? (i % 2 ? v[i - 1] + s : v[i - 1] - (s - 1)) : kind === 'up' ? v[i - 1] + i : v[i - 1] * 2); if (kind === 'sub') { const up = s * 5 + d.i(0, 20); v.forEach((_, i) => { v[i] = up - s * i; }); } const hole = kind === 'two' ? 5 : kind === 'fib' ? d.i(3, 5) : d.i(2, 5); if (Math.max(...v) > (lv < 10 ? 400 : 800) || kind === 'two' && s < 3) return null; return { kind, nums: v.map((x, i) => i === hole ? null : x), full: v, hole, num: v[hole], tip: { fib: '前の 二つを あわせると？', square: '同じ 数を 2回 かけた 数だよ', mul3: '前の 数を 何ばい？' }[kind], ask: '？に 入る 数は？', unit: '' }; });
  }
  let p0 = 0;

  /* 8 ぜんぶ：もれなく、かさなりなく、全部の組み合わせを見つける */
  function zenbu(lv, r) {
    const d = D(r), ks = d.mix(KINDS); const [type, a, b] = [['wear', 2, 2], ['wear', 2, 3], ['line', 3], ['two', 4], ['wear', 3, 3], ['coin', 30], ['line4', 4], ['two', 5], ['coin', 60], ['num', 3], ['num', 4], ['zero', 4], ['even', 5]][lv];
    if (type === 'wear') return { type, slots: [[...Array(a).keys()], [...Array(b).keys()]], who: ks[0], all: Array.from({ length: a * b }, (_, i) => `${Math.floor(i / b)},${i % b}`), ask: 'ちがう きせかえを ぜんぶ 見つけよう' };
    if (type === 'line' || type === 'line4') { const w = ks.slice(0, a), first = type === 'line4' ? w[0] : null; const all = perms(w).filter(p => !first || p[0] === first).map(p => p.join()); return { type: 'line', who: w, first, n: w.length, all, ask: first ? `先頭は ${NAME[first]}。ならび方を ぜんぶ` : 'ちがう ならび方を ぜんぶ 見つけよう' }; }
    if (type === 'two') { const w = ks.slice(0, a); return { type, who: w, all: pairs(w).map(p => [...p].sort().join()), ask: '二人組を ぜんぶ 見つけよう', sub: 'じゅんばんが ちがっても 同じ 組' }; }
    if (type === 'coin') { const all = []; for (let i = 0; i * 50 <= a; i++) for (let j = 0; i * 50 + j * 10 <= a; j++) { const k = (a - i * 50 - j * 10) / 5; if (k <= 12) all.push([i, j, k].join()); } return { type, sum: a, coins: [50, 10, 5], all, ask: `${a}円に なる 出し方を ぜんぶ` }; }
    return forever(() => { const zero = type !== 'num', c = d.mix([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, zero ? a - 1 : a).concat(zero ? [0] : []).sort(), all = c.flatMap(x => c.filter(y => y !== x).map(y => `${x}${y}`)).filter(x => x[0] !== '0' && (type !== 'even' || x[1] % 2 === 0)); if (type === 'even' && (all.length < 7 || all.length > 12)) return null;
      return { type: 'num', cards: c, all, rule: type, no: type === 'even' ? 'ぐう数は、一の くらいが 0・2・4・6・8' : '十の くらいに 0は おけないよ', ask: `${a}まいの カードで できる 2けたの ${type === 'even' ? 'ぐう数' : '数'}を ぜんぶ`, two: true }; });
  }

  /* 9 てんびん：重さくらべから、見えない事を言い当てる */
  function omosa(lv, r) {
    const d = D(r), k = d.mix(KINDS); if (lv < 2 || lv === 3) { const n = lv < 1 ? 3 : 4, w = k.slice(0, n), top = lv === 3 || d.yes(.5); const show = []; for (let i = 0; i < n - 1; i++) show.push(d.yes(.5) ? { a: [w[i]], b: [w[i + 1]], s: -1 } : { a: [w[i + 1]], b: [w[i]], s: 1 }); return { scales: d.mix(show), choices: d.mix(w), get answer() { return this.choices.indexOf(top ? w[0] : w[n - 1]); }, face: true, order: w, ask: top ? 'いちばん おもい子は だれ？' : 'いちばん かるい子は だれ？' }; }
    if (lv < 6) { const m = d.i(2, lv < 4 ? 4 : 6), q = d.i(2, lv < 4 ? 3 : 5); return lv === 2 ? { scales: [{ a: [k[0]], b: Array(m).fill(k[1]), s: 0 }], q: Array(q).fill(k[0]), to: k[1], num: m * q, ask: `${NAME[k[0]]} ${q}人と つりあうのは ${NAME[k[1]]} 何人？`, unit: '人', steps: [m, q] } : { scales: [{ a: [k[0]], b: Array(m).fill(k[1]), s: 0 }, { a: [k[1]], b: Array(q).fill(k[2]), s: 0 }], num: m * q, to: k[2], ask: `${NAME[k[0]]} 1人と つりあうのは ${NAME[k[2]]} 何人？`, unit: '人', steps: [m, q] }; }
    if (lv > 9) { const x = d.i(4, 18), y = d.i(3, 15), n = lv < 11 ? 3 : 4, b = lv > 11 ? k[1] : k[0], df = (n - 1) * x; if (x === y) return omosa(lv, r); return { scales: [{ a: [...Array(n).fill(k[0]), k[1]], b: [n * x + y], s: 0 }, { a: [k[0], k[1]], b: [x + y], s: 0 }], w: { [k[0]]: x, [k[1]]: y }, who: b, num: b === k[0] ? x : y, ask: `${NAME[b]} 1人は 何グラム？`, sub: '二つの てんびんを くらべよう', unit: 'g', solve: [n - 1, 0, df], tip: `上と 下の ちがいは ${NAME[k[0]]} ${n - 1}人ぶん`, tip2: `ちがいは ${n * x + y} − ${x + y} ＝ ${df}g`, why: `${NAME[k[0]]}は ${df} ÷ ${n - 1} ＝ ${x}g` + (b === k[0] ? '' : `。${NAME[b]}は ${x + y} − ${x} ＝ ${y}g`) }; }
    const x = d.i(3, 9 + lv), n = lv < 8 ? 2 : 3, e = d.i(2, 9), g = lv > 8 ? d.i(1, n - 1) : 0; return { scales: [{ a: Array(n).fill(k[0]).concat([e]), b: g ? Array(g).fill(k[0]).concat([(n - g) * x + e]) : [n * x + e], s: 0 }], num: x, ask: `${NAME[k[0]]} 1人は 何グラム？`, unit: 'g', solve: [n - g, e, (n - g) * x] };
  }

  /* 10 ちょうど：入れ物二つで、ちょうどの水を作る */
  const POUR = [[2, 3, 1], [3, 5, 2], [2, 5, 3], [3, 4, 1], [3, 5, 1], [4, 7, 3], [3, 5, 4], [3, 7, 5], [4, 9, 6], [5, 8, 6], [4, 9, 2], [5, 7, 6], [5, 9, 7]];
  function pour(p, s, a, b) { const v = [...s], cap = p.cap; if (a === 'tap') v[b] = cap[b]; else if (b === 'out') v[a] = 0; else { const m = Math.min(v[a], cap[b] - v[b]); v[a] -= m; v[b] += m; } return v; }
  function solvePour(p, from = [0, 0]) { const q = [[from, []]], seen = new Set([from.join()]); while (q.length) { const [s, way] = q.shift(); if (s.includes(p.goal)) return way; for (const m of [['tap', 0], ['tap', 1], [0, 1], [1, 0], [0, 'out'], [1, 'out']]) { const n = pour(p, s, ...m), k = n.join(); if (!seen.has(k)) { seen.add(k); q.push([n, [...way, m]]); } } } return null; }
  function mizu(lv, r) { const d = D(r), near = POUR.map(([a, b, g]) => { const p = { cap: [a, b], goal: g }; return [p, solvePour(p).length]; }).sort((a, b) => a[1] - b[1]), [p, n] = near[Math.max(0, Math.min(POUR.length - 1, lv + d.i(-1, 0)))]; return { ...p, best: n, ask: `ちょうど ${p.goal}リットルを 作ろう` }; }

  /* 11 おはなし：読んで、いる物だけを取り出す。lv で 一手 → 二手 → 特別な考え方 へ */
  const WHO = ['Funi', 'しずく', 'さくら', 'はっぱ', 'やま'], THING = [['どんぐり', 'こ'], ['まつぼっくり', 'こ'], ['シール', 'まい'], ['おはじき', 'こ'], ['カード', 'まい']];
  function ohanashi(lv, r, more) { /* more＝'+'：上の段まで来た人の、数の大きい問題 */
    const d = D(r), [a, b] = d.mix(WHO), [t, u] = d.of(THING), x = d.i(12, 48), y = d.i(5, 19), m = d.i(3, 9), n = d.i(3, 9), up = more === '+', away = d.of([`外の きおんは  ${d.i(3, 15)}どです。`, `${a}は ${d.i(7, 9)}さいです。`, `家から 公園まで ${d.i(5, 20)}分 かかりました。`, `きのうは ${d.i(2, 9)}人で あそびました。`]);
    const S = [
      () => ({ say: [`${a}は ${t}を ${x}${u} もっています。`, `${y}${u} ひろいました。`], q: `ぜんぶで 何${u}？`, num: x + y, unit: u, bar: [[x, a], [y, 'ひろった']], total: '？' }),
      () => ({ say: [`${a}は ${t}を ${x + y}${u} もっています。`, away, `${b}に ${y}${u} あげました。`], q: `のこりは 何${u}？`, num: x, unit: u, bar: [[x, '？'], [y, 'あげた']], total: x + y }),
      () => ({ say: [`${a}は ${t}を ${x}${u} もっています。`, `${b}は ${a}より ${y}${u} 多く もっています。`, away], q: `${b}は 何${u}？`, num: x + y, unit: u, bar: [[x, a + 'と 同じ'], [y, '多い']], total: '？' }),
      () => ({ say: [`${t}が ${m}${u}ずつ 入った ふくろが ${n}つ あります。`, away, `そのうち ${Math.min(y, m * n - 1)}${u} つかいました。`], q: `のこりは 何${u}？`, num: m * n - Math.min(y, m * n - 1), unit: u, bar: Array(n).fill([m, '']), total: `${m}×${n}` }),
      () => ({ say: [`${t}が ${m * n}${u} あります。`, away, `${n}人で 同じ数ずつ 分けます。`], q: `一人 何${u}？`, num: m, unit: u, bar: Array(n).fill([m, '？']), total: m * n }),
      () => { const g = d.i(1, m - 1), all = m * n + g; return { say: [`${all}人が 長いすに すわります。`, `1つの いすには ${m}人 すわれます。`, away], q: 'みんなが すわるには いすが いくつ いる？', num: n + 1, unit: 'つ', bar: [...Array(n).fill([m, m + '人']), [g, 'あまり']], total: all }; },
      () => { const low = up ? d.i(35, 90) : d.i(6, 20), df = up ? d.i(15, 48) : d.i(2, 12); return { say: [`${a}と ${b}の ${t}は あわせて ${low * 2 + df}${u}です。`, `${a}の 方が ${df}${u} 多く もっています。`, away], q: `${b}は 何${u}？`, num: low, unit: u, bar: [[low, b], [low, b + 'と 同じ'], [df, 'ちがい']], total: low * 2 + df }; },
      () => { const g = up ? d.i(12, 35) : d.i(3, 9), k = d.i(5, 12); return { say: [`まっすぐな 道に、木を ${g}メートルおきに ${k}本 うえました。`, `道の はしから はしまで うえました。`], q: 'はしから はしまで 何メートル？', num: g * (k - 1), unit: 'm', bar: Array(k - 1).fill([g, '']), total: '？', trees: k }; },
      () => { const o = up ? d.i(15, 45) : d.i(4, 12), k = up ? d.i(4, 7) : d.i(2, 4); return { say: [`${a}と ${b}の ${t}は あわせて ${o * (k + 1)}${u}です。`, `${a}は ${b}の ${k}ばい もっています。`, away], q: `${b}は 何${u}？`, num: o, unit: u, bar: [[o, b], ...Array(k).fill([o, ''])], total: o * (k + 1) }; },
      () => { const c = up ? d.i(9, 24) : d.i(3, 7), k = up ? d.i(9, 24) : d.i(3, 7), tot = c + k; return { say: [`つると かめが あわせて ${tot}ひき います。`, `足の 数は ぜんぶで ${c * 4 + k * 2}本です。`, 'つるの 足は 2本、かめの 足は 4本です。'], q: 'かめは 何びき？', num: c, unit: 'ひき', bar: [[tot * 2, 'みんな つるなら'], [c * 2, 'たりない 足']], total: c * 4 + k * 2, crane: [tot, c * 4 + k * 2] }; },
      () => { const v = up ? d.i(11, 19) * 5 : d.i(5, 9) * 10, w = up ? d.i(9, 17) * 5 : d.i(3, 8) * 10, k = up ? d.i(12, 25) : d.i(4, 12); return { say: [`${a}と ${b}が ${(v + w) * k}メートル はなれて 立っています。`, '二人 同時に、むかいあって 歩き出します。', `${a}は 1分に ${v}メートル、${b}は 1分に ${w}メートル 進みます。`], q: '二人が 出会うのは 何分あと？', num: k, unit: '分', bar: [[v * k, '？'], [w * k, '？']], total: (v + w) * k, len: 'm', tip: '1分で、二人 あわせて 何メートル 近づく？', why: `1分で ${v} ＋ ${w} ＝ ${v + w}m。${(v + w) * k} ÷ ${v + w} ＝ ${k}`, meet: [v, w] }; },
      () => { const kids = up ? d.i(14, 32) : d.i(4, 12), k = up ? d.i(3, 5) : d.i(2, 3), one = d.i(3, 6), g = d.i(1, kids * k - 1), h = kids * k - g; return { say: [`${t}を 子どもに 配ります。`, `1人に ${one}${u}ずつだと ${g}${u} あまります。`, `1人に ${one + k}${u}ずつだと ${h}${u} たりません。`], q: '子どもは 何人？', num: kids, unit: '人', bar: [[g, 'あまり'], [h, 'たりない']], total: 'ちがい', tip: `1人ぶんの ちがいは ${k}${u}。ぜんぶの ちがいは？`, why: `（${g} ＋ ${h}）÷ ${k} ＝ ${kids}`, share: [one, g, one + k, h] }; },
      () => forever(() => { const kid = d.i(6, 11), y = d.i(2, 12), k = d.i(2, 4), old = k * (kid + y) - y; return old > 27 && old < 49 && { say: [`いま、${a}は ${kid}さい、お母さんは ${old}さい。`, '二人とも、1年に 1つずつ 年を とります。'], q: `お母さんの 年が ${a}の ${k}ばいに なるのは 何年あと？`, num: y, unit: '年', bar: [[kid + y, '？'], ...Array(k - 1).fill([kid + y, ''])], total: `${k}ばいの とき`, hide: true, tip: `年の ちがいは いつも ${old - kid}`, why: `ちがい ${old - kid} ÷ ${k - 1} ＝ ${kid + y}さいの とき。${kid + y} − ${kid} ＝ ${y}`, age: [kid, old, k] }; }),
    ]; const at = Math.max(0, lv - (lv > 0 && d.yes(.3) ? 1 : 0)), o = S[at](); return { ...o, k: at, ask: o.q, story: true };
  }

  /* 12 とけい・お金・ながさ */
  function hakaru(lv, r, more) {
    const d = D(r), up = more === '+', hm = m => `${Math.floor(m / 60) % 12 || 12}時${m % 60 ? m % 60 + '分' : ''}`; const type = d.of([['read'], ['read', 'money'], ['after', 'money'], ['after', 'len'], ['span', 'len'], ['span', 'gram'], ['back', 'money2'], ['back', 'gram'], ['span', 'speed'], ['speed', 'back'], ['area', 'mean'], ['kmh', 'cut'], ['off', 'map']][lv]);
    const c4 = (ok, make) => { const w = new Set(); for (let i = 0; i < 99 && w.size < 3; i++) { const v = make(); if (v !== ok) w.add(v); } return pick(d, ok, [...w]); };
    if (type === 'read') { const m = d.i(1, 11) * 60 + d.i(0, 11) * 5; return { k: 'read', clock: m, ...c4(hm(m), () => hm(d.of([m + 60, m + 660, m + 5, m + 30, m + 715]))), ask: 'なんじ なんぷん？' }; }
    if (type === 'after' || type === 'back') { const m = d.i(1, 10) * 60 + d.i(1, 11) * 5, k = d.i(lv < 4 ? 2 : 5, lv < 4 ? 8 : 19) * 5, s = type === 'after' ? 1 : -1; const t = (m + s * k + 720) % 720; return { k: type, clock: m, ...c4(hm(t), () => hm((t + d.of([5, -5, 10, 60, -60, 30]) + 720) % 720)), ask: `いまから ${k}分${s > 0 ? 'あと' : 'まえ'}は？`, jump: [m, s * k] }; }
    if (type === 'span') { const a = d.i(7, 10) * 60 + d.i(1, 11) * 5, k = d.i(5, 23) * 5; return { k: 'span', clock: a, clock2: a + k, num: k, unit: '分', ask: '左から 右まで 何分 たった？', jump: [a, k] }; }
    if (type === 'money' || type === 'money2') { const two = type === 'money2', a = d.i(6, 28) * 10 + (two ? d.i(1, 9) : 0), b = d.i(6, 20) * 10 + (two ? d.i(1, 9) : 0), pay = a + b <= 500 && !two ? 500 : 1000; return { k: type, goods: [a, b], num: pay - a - b, unit: '円', ask: `${pay}円で 二つ 買うと おつりは？`, pay }; }
    if (type === 'len') { const m = d.i(1, 3), c = d.i(5, 95); return { k: 'len', text: `${m}m${c}cm`, num: m * 100 + c, unit: 'cm', ask: '何センチメートル？', rule: '1m ＝ 100cm' }; }
    if (type === 'gram') { const k = d.i(1, 4), g = d.i(5, 95) * 10, box = d.i(1, 4) * 100; return { k: 'gram', text: `はこごと ${k}kg${g}g\nはこだけ ${box}g`, num: k * 1000 + g - box, unit: 'g', ask: '中みは 何グラム？', rule: '1kg ＝ 1000g' }; }
    if (type === 'area') { const a = up ? d.i(16, 48) : d.i(4, 15), b = up ? d.i(12, 45) : d.i(6, 25); return { k: 'area', text: `たて ${a}cm\nよこ ${b}cm`, num: a * b, unit: 'cm²', ask: 'この 長方形の 面せきは？', rule: 'たて × よこ' }; }
    if (type === 'cut') { const a = up ? d.i(18, 40) : d.i(7, 20), b = d.i(2, a - 4); return { k: 'cut', text: `1辺 ${a}cmの 正方形から\n1辺 ${b}cmの 正方形を 切りとる`, num: a * a - b * b, unit: 'cm²', ask: 'のこりの 面せきは？', rule: '大きい 面せき − 小さい 面せき' }; }
    if (type === 'mean') return forever(() => { const n = d.i(3, 4), v = Array.from({ length: n }, () => d.i(12, 20) * 5 - d.i(0, 4)), s = v.reduce((a, b) => a + b); return s % n === 0 && new Set(v).size > 2 && { k: 'mean', text: v.join('点　') + '点', num: s / n, unit: '点', ask: 'テストの 平きんは 何点？', rule: `ぜんぶ たして ${n}で わる` }; });
    if (type === 'kmh') { const v = up ? d.i(6, 24) * 6 : d.i(2, 9) * 10, h = up ? d.i(3, 7) : d.i(1, 3); return { k: 'kmh', text: `時速 ${v}km`, num: v * h + v / 2, unit: 'km', ask: `${h}時間30分で 何キロメートル？`, rule: `1時間で ${v}km、30分は その 半分` }; }
    if (type === 'off') { const c = up ? d.i(24, 98) * 50 : d.i(4, 30) * 100, w = d.i(1, up ? 8 : 5); return { k: 'off', text: `${c}円の ${w}わり引き`, num: c * (10 - w) / 10, unit: '円', ask: 'はらうのは 何円？', rule: `1わりは 10分の1。のこりは ${10 - w}わり` }; }
    if (type === 'map') { const s = d.of([1000, 2000, 5000, 10000]), c = up ? d.i(13, 48) : d.i(3, 12); return { k: 'map', text: `${s}分の1の 地図で\n${c}cm`, num: s * c / 100, unit: 'm', ask: '本当は 何メートル？', rule: `1cmが ${s}cm（${s / 100}m）` }; }
    const v = up ? d.i(13, 38) * 5 : d.i(4, 9) * 10, t = up ? d.i(12, 25) : d.i(3, 8); return { k: 'speed', text: `1分で ${v}m 歩く`, num: v * t, unit: 'm', ask: `${t}分で 何メートル？`, rule: '1分ごとに 同じだけ 進む' };
  }

  /* 13 しらべる：グラフを読む。上の方では、いちばん安い買い方をさがす */
  function hyou(lv, r) {
    const d = D(r); if (lv > 9 && d.yes(.5)) return forever(() => { const step = d.of([2, 5, 10]), n = lv < 11 ? 4 : 5, who = d.mix(KINDS).slice(0, n), v = who.map(() => d.i(2, 9) * step), s = v.reduce((a, b) => a + b); return new Set(v).size === n && s % n === 0 && { who, v, step, mean: true, num: s / n, use: [...who.keys()], ask: '1人 平きん 何こ？', sub: 'みんな 同じ 数に ならすと？', unit: 'こ' }; });
    if (lv > 6 || lv > 4 && d.yes(.5)) return forever(() => {
      const a = d.i(3, 9) * 10, k = d.i(3, 6), b = a * k - d.i(1, 4) * 10, n = d.i(k + 1, k * (lv > 9 ? 5 : lv > 7 ? 4 : 3) - 1), plan = []; for (let j = 0; j <= Math.ceil(n / k); j++) plan.push([j, Math.max(0, n - j * k), j * b + Math.max(0, n - j * k) * a]); const best = [...plan].sort((x, y) => x[2] - y[2]); if (best[0][2] === best[1][2] || b <= a * (k - 2) || n % k === 0 || lv < 9 && best[0][0] * k > n) return null;
      return { shop: { a, k, b, n }, plan, best: best[0], num: best[0][2], unit: '円', ask: `シールを ${n}まい。いちばん 安いと 何円？`, sub: lv > 8 ? '多めに 買う方が 安い ことも あるよ' : 'くみあわせて 買っても いいよ' };
    });
    return forever(() => { const step = [1, 1, 2, 2, 5, 10, 10][lv], n = lv < 2 ? 4 : 5, who = d.mix(KINDS).slice(0, n), v = who.map(() => d.i(2, 9) * step - (lv > 1 && step % 2 === 0 && d.yes(.4) ? step / 2 : 0)); if (new Set(v).size < n) return null; const [i, j] = d.mix([...who.keys()]), t = lv < 1 ? 'diff' : d.of(lv < 3 ? ['diff', 'sum'] : ['diff', 'all', 'more']), hi = Math.max(...v), lo = Math.min(...v); if (t === 'diff' && v[i] < v[j]) return null;
      const q = t === 'diff' ? [`${NAME[who[i]]}は ${NAME[who[j]]}より 何こ 多い？`, v[i] - v[j], [i, j]] : t === 'sum' ? [`${NAME[who[i]]}と ${NAME[who[j]]}で 何こ？`, v[i] + v[j], [i, j]] : t === 'all' ? ['みんなで 何こ？', v.reduce((a, b) => a + b), [...who.keys()]] : ['いちばん 多い子と 少ない子の ちがいは？', hi - lo, [v.indexOf(hi), v.indexOf(lo)]]; return { who, v, step, ask: q[0], num: q[1], use: q[2], minus: t === 'diff' || t === 'more', unit: 'こ', sub: step > 1 ? '1目もりは いくつ？' : 'ひろった どんぐりの 数' }; });
  }

  /* 14 じっけん：一つだけ変えて比べる。上の方では、結果から分け方を言い当てる */
  const ATTR = [['日光', '日なた', '日かげ'], ['水', '水 あり', '水 なし'], ['土', '黒い 土', 'すな'], ['ひりょう', 'ひりょう あり', 'ひりょう なし']];
  function jikken(lv, r) {
    const d = D(r), key3 = a => a.join(''), all = n => Array.from({ length: 2 ** n }, (_, i) => Array.from({ length: n }, (_, k) => i >> k & 1)); if (lv < 4 || lv < 6 && d.yes(.4) || lv === 10) { const n = lv < 1 ? 2 : lv < 10 ? 3 : 4, m = lv < 1 ? 3 : lv < 3 ? 4 : lv < 10 ? 5 : 6; return forever(() => { const pots = d.mix(all(n)).slice(0, m), t = d.i(0, n - 1), hit = pairs([...pots.keys()]).filter(([a, b]) => pots[a].every((x, k) => (x !== pots[b][k]) === (k === t))); return hit.length === 1 && { type: 'pair', pots, t, attr: ATTR.slice(0, n), pair: hit[0], ask: `ふしぎな花が さくのに ${ATTR[t][0]}は いる？どの 2つを くらべる？` }; }); }
    const two = lv > 6, na = lv > 10 ? 4 : 3, one = Array.from({ length: na }, (_, i) => [i]), sets = [...one, ...(two ? pairs([...one.keys()]) : [])], m = lv < 6 ? 3 : lv < 11 ? 4 : lv < 12 ? 5 : 6; return forever(() => { const pots = d.mix(all(na)).slice(0, m), c = two && d.yes(.7) ? d.of(sets.slice(na)) : d.of(sets), grow = (p, s) => s.every(k => p[k]), res = pots.map(p => grow(p, c)), fit = sets.filter(s => pots.every((p, i) => grow(p, s) === res[i])); if (fit.length !== 1 || !res.includes(true) || !res.includes(false)) return null; const name = s => s.map(k => ATTR[k][0]).join('と '); const show = na < 4 ? sets : d.mix([c, ...d.mix(sets.filter(s => s !== c)).slice(0, 5)]); return { type: 'cause', pots, res, attr: ATTR.slice(0, na), cause: c, choices: show.map(name), answer: show.indexOf(c), ask: 'ふしぎな花が さくのに いるのは？', sub: two ? '1つの ことも 2つの ことも ある' : '' }; });
  }

  /* ことば：思い出してから選ぶ。間ちがえた語は、日をあけてまた出る */
  const list = (o, g) => o[g].split(' ').map(s => s.split(':'));
  function kotoba(lv, r, due) {
    const d = D(r), g = lv < 3 ? 2 : lv < 7 ? 3 : lv < 10 && d.yes(.5) ? 3 : 4; let type = d.of(lv < 1 ? ['nakama', 'hantai'] : lv < 3 ? ['yomi', 'hantai', 'nakama', 'tunagu'] : lv < 5 ? ['yomi', 'yomi', 'hantai', 'nakama', 'tunagu'] : ['yomi', 'yomi', 'kotowaza', 'kotowaza', 'tunagu', 'nakama', 'hantai']), want = null; if (due) { const [a, b] = due.split('|'); if (K[a]) { type = a; want = b; } }
    if (type === 'yomi') { const all = [2, 3, 4].flatMap(x => list(K.yomi, x)), pool = list(K.yomi, g), [w, y] = want && all.find(x => x[0] === want) || d.of(pool), wrong = d.mix(all.filter(x => x[1] !== y)).sort((a, b) => Math.abs(a[1].length - y.length) - Math.abs(b[1].length - y.length) || (b[1][0] === y[0]) - (a[1][0] === y[0])).slice(0, 3).map(x => x[1]); return { item: 'yomi|' + w, word: w, ...pick(d, y, wrong), ask: 'なんと 読む？', think: true }; }
    if (type === 'hantai') { const all = [2, 3, 4].flatMap(x => list(K.hantai, x)), [a, b] = want && all.find(x => x[0] === want) || d.of(list(K.hantai, g)); return { item: 'hantai|' + a, word: a, ...pick(d, b, d.mix(all.filter(x => x[0] !== a).map(x => x[1]).filter(x => x !== b)).slice(0, 3)), ask: 'はんたいの ことばは？', think: true }; }
    if (type === 'kotowaza') { const q = want && [...K.kotowaza[3], ...K.kotowaza[4]].find(x => x[0] === want) || d.of(K.kotowaza[Math.max(3, g)]); return { item: 'kotowaza|' + q[0], word: q[0], ...pick(d, q[1], q.slice(2)), ask: 'どういう いみ？', think: true, long: true }; }
    if (type === 'tunagu') { const all = [2, 3, 4].flatMap(x => K.tunagu[x]), q = want && all.find(x => x[0] === want) || d.of(K.tunagu[g]); const same = [...(K.tunagu[4].includes(q) ? [['つまり'], ['ところで'], ['ただし']] : []), ['だから', 'そのため', 'その 結果'], ['でも', 'しかし', 'それなのに'], ['なぜなら'], ['たとえば'], ['それとも']], bad = { そして: ['だから'], たとえば: ['だから', 'なぜなら'], ところで: ['でも', 'だから'], ただし: ['でも'], いっぽう: ['でも', 'ただし'] }[q[1]] || []; return { item: 'tunagu|' + q[0], word: q[0] + '\n（　　　）\n' + q[2], ...pick(d, q[1], d.mix(same.filter(s => !s.includes(q[1]) && !bad.includes(s[0])).map(s => s[0])).slice(0, 3)), ask: '（　）に 入るのは？', long: true }; }
    const gs = K.nakama[g].split('|').map(s => { const [n, w] = s.split('='), [a, o] = w.split(';'); return [n, a.split(','), o && o.split(',')]; }), [a, b] = d.mix(gs), odd = d.of(a[2] || b[1]); return { item: 'nakama|' + a[0], ...pick(d, odd, d.mix(a[1]).slice(0, 3)), ask: 'なかまはずれは どれ？', why: `ほかの 三つは「${a[0]}」` };
  }

  const GAMES = { kazu, dare, juni, hito, meirei, katachi, kimari, zenbu, omosa, mizu, ohanashi, hakaru, hyou, jikken, kotoba };
  const INFO = {
    kazu: ['かずぽん', '数の感覚・九九・逆算'], dare: ['だれかな', '条件を読んで絞る・うそつき推理'], juni: ['じゅんばん', '話から順序を組み立てる'], hito: ['ひとふで', '先を読む・試して直す'], meirei: ['めいれい', '手順を組む・相手の向きで考える'], katachi: ['くるくる', '図形を頭の中で動かす'], kimari: ['きまり', '規則を見つけて先を当てる'],
    hyou: ['しらべる', '表やグラフを読む・一番よい方法を選ぶ'], jikken: ['じっけん', '一つだけ変えて比べる'],
    zenbu: ['ぜんぶ', 'もれなく重なりなく数える'], omosa: ['てんびん', '関係から見えない事を導く'], mizu: ['ちょうど', '試行錯誤・量の感覚'], ohanashi: ['おはなし', '読んで要る事だけ取り出す'], hakaru: ['はかる', '時間・お金・長さ・重さ'], kotoba: ['ことば', '漢字の読み・語彙・つなぐ言葉'],
  };
  /* 力の見積もり：一度で解けたら少し上げ、つまずいたら下げる。だいたい8割できる所に落ち着く。はじめの8問は早く動かす */
  const MAX = 12, START = 3, fresh = (lv = START) => ({ lv, n: 0, day: 0, from: lv });
  function learn(s, how, max = MAX, w = 1) { const k = s.n - (s.s || 0) < 8 ? 2.2 : 1; if (s.from === undefined) s.from = s.lv; s.n++; s.lv = Math.max(0, Math.min(max + .4, s.lv + (how === 'first' ? .14 : how === 'hint' ? -.35 : -.8) * k * w)); s.top = Math.max(s.top || 0, s.lv); return s; }
  /* 前の版の記録を引きつぐ：考える遊びは小3の段から、英語は一段だけ上げて始め直す。数えた回数と前の最高は消さない */
  function lift(brain, eng) { for (const id in brain) { const b = brain[id], e = eng(id); b.lv = e ? Math.min(9.4, b.lv + 1) : Math.max(START, b.lv); b.top = Math.max(b.top || 0, b.lv); b.from = b.top; b.s = b.n; } }
  /* 全体のレベル（1〜100）：どの遊びでも、前より上の段に届いた分だけ進む。下がらない */
  const STEP = 1.6, gain = brain => Object.values(brain).reduce((a, b) => a + (b.from === undefined ? 0 : Math.max(0, (b.top || 0) - b.from)), 0), climb = brain => { const g = gain(brain) / STEP + 1e-9, lv = Math.min(100, 1 + Math.floor(g)); return { lv, part: lv > 99 ? 1 : g % 1 }; };
  const GAP = [0, 1, 3, 7, 21, 60]; function recall(box, item, ok, day) { const b = box[item] || { s: 0 }; b.s = ok ? Math.min(5, b.s + 1) : 0; b.due = day + (ok ? GAP[b.s] : 0) ; box[item] = b; return b; }
  const dueItem = (box, day) => Object.keys(box).filter(k => box[k].due <= day).sort((a, b) => box[a].due - box[b].due)[0];
  /* きょうのあさ：6問。苦手を2つ、しばらく出ていない物を2つ、得意を1つ、ことばを1つ。同じ物は続けない */
  function today(state, day, r) { const d = D(r), ids = Object.keys(GAMES).filter(k => k !== 'kotoba'), st = k => state[k] || fresh(), low = [...d.mix(ids)].sort((a, b) => st(a).lv - st(b).lv).slice(0, 2), rest = d.mix(ids.filter(k => !low.includes(k))).sort((a, b) => (st(a).day || 0) - (st(b).day || 0)), old = rest.slice(0, 2), good = rest.slice(2).sort((a, b) => st(b).lv - st(a).lv)[0]; return [old[0], low[0], 'kotoba', old[1], low[1], good]; }
  return { GAMES, INFO, NAME, KINDS, kazuOk, kazuNext, drive, pour, solvePour, opposite, NETS, MAX, START, fresh, lift, climb, learn, recall, dueItem, today, perms, key, spins, norm, flip, key2 };
})();
if (typeof module !== 'undefined') module.exports = Manabi;
