/* まるぽん・ほしぽん・びゅーん の「考える所」。lv は 0〜12（あたまの遊びと同じ段）。答えの正しさは test.js が別の計算で確かめる */
'use strict';
const Drill = (() => {
  const K = typeof Kotoba !== 'undefined' ? Kotoba : require('./kotoba.js');
  const D = r => ({ i: (a, b) => a + Math.floor(r() * (b - a + 1)), of: a => a[Math.floor(r() * a.length)], mix: a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }, yes: p => r() < p }), span = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  /* まるぽん：まっすぐ並んだ2つ以上で、ちょうどの数。targets は8つ消すごとに替わる */
  const MARU = [
    { op: '+', targets: [5], set: [1, 2, 3, 4] }, { op: '+', targets: [10], set: [3, 4, 5, 6, 7] }, { op: '+', targets: [10], set: span(1, 9) }, { op: '+', targets: [10, 12, 9], set: span(1, 9) }, { op: '×', targets: [12], set: [1, 2, 3, 4, 6, 12] },
    { op: '+', targets: [100], set: [10, 20, 30, 40, 50, 60, 70, 80, 90] }, { op: '×', targets: [24], set: [2, 3, 4, 6, 8, 12] }, { op: '×', targets: [36], set: [2, 3, 4, 6, 9, 12, 18] }, { op: '+', targets: [12], set: [3, 4, 6, 8, 9], show: { 3: '1/4', 4: '1/3', 6: '1/2', 8: '2/3', 9: '3/4', 12: '1' } }, { op: '+', targets: [10], set: span(1, 9), show: Object.fromEntries(span(1, 10).map(i => [i, i === 10 ? '1' : '0.' + i])) },
    { op: '×', targets: [48], set: [2, 3, 4, 6, 8, 12, 16, 24] }, { op: '+', targets: [24], two: true, set: [4, 6, 8, 12, 16, 18, 20], show: { 4: '1/6', 6: '1/4', 8: '1/3', 12: '1/2', 16: '2/3', 18: '3/4', 20: '5/6', 24: '1' } }, { op: '+', targets: [100], two: true, set: [10, 90, 20, 80, 25, 75, 40, 60], show: { 10: '0.1', 90: '90%', 20: '1/5', 80: '0.8', 25: '1/4', 75: '0.75', 40: '2/5', 60: '60%', 100: '1' } },
  ].map(m => ({ show: {}, ...m }));
  const label = (m, n) => m.show[n] || String(n);

  /* ほしぽん：合う子だけを起こす。yes＝合う札、no＝合わない札 */
  const HEN = { さんずい: ['海池汽活湖港深流油', '林村校晴明時体作'], にんべん: ['体作何休他住使係', '林村海池校明時'], きへん: ['林村校植根柱橋横', '海池体作明時休'], ごんべん: ['話語読計記詩談調', '海体林明時校組'], いとへん: ['絵線紙組細級終緑', '海体話林明時計'] };
  function sora(lv, r) {
    const d = D(r), dan = n => span(1, 9).map(i => n * i), Q = (ask, yes, no) => ({ ask, yes: yes.map(String), no: no.map(String) });
    const word = g => { const gs = K.nakama[g].split('|').map(s => { const [n, w] = s.split('='), [a, o] = w.split(';'); return [n, a.split(','), o && o.split(',')]; }).filter(x => g === 2 || x[2]), a = d.of(gs), b = d.of(gs.filter(x => x !== a)); const s = x => x.filter(w => w.length < 7); return Q(`${a[0].replace(/（.*）/, '')}の なかま`.replace('ことばの なかま', 'ことば'), s(a[1]), s(g === 2 ? b[1] : a[2])); };
    const hen = () => { const k = d.of(Object.keys(HEN)); return Q(`${k}の 漢字`, [...HEN[k][0]], [...HEN[k][1]]); };
    const eq = (t, lo, hi) => { const y = [], n = []; for (let a = lo; a <= hi; a++) for (let b = lo; b <= hi; b++) (a + b === t ? y : Math.abs(a + b - t) < 4 ? n : []).push(`${a}+${b}`); return Q(`こたえが ${t}`, y, n); }, kuku = t => { const y = [], n = []; for (let a = 2; a < 10; a++) for (let b = 2; b < 10; b++) (a * b === t ? y : Math.abs(a * b - t) < 7 ? n : []).push(`${a}×${b}`); return Q(`こたえが ${t}`, y, n); };
    const T = [
      () => { const n = d.i(3, 6); return d.yes(.5) ? Q(`${n}より 大きい`, span(n + 1, 9), span(1, n)) : Q(`${n}より 小さい`, span(1, n - 1), span(n, 9)); }, () => d.yes(.5) ? eq(10, 1, 9) : word(2), () => { const n = d.of([2, 5]); return d.yes(.6) ? Q(`${n}のだん`, dan(n), span(1, n * 9).filter(x => x % n)) : word(2); }, () => { const n = d.of([3, 4]); return d.yes(.6) ? Q(`${n}のだん`, dan(n), span(4, n * 9).filter(x => x % n)) : hen(); }, () => { const n = d.of([6, 7, 8, 9]); return d.yes(.6) ? Q(`${n}のだん`, dan(n), span(6, n * 9).filter(x => x % n)) : word(3); },
      () => d.yes(.6) ? kuku(d.of([12, 18, 24])) : hen(), () => { const n = d.of([3, 4, 6]), m = d.of([10, 15]); return Q(`${n}のだんで ${m}より 大きい`, dan(n).filter(x => x > m), [...dan(n).filter(x => x <= m), ...span(m + 1, n * 9).filter(x => x % n)]); }, () => { const n = d.i(3, 7); return Q(`${n}で わると あまる`, span(n + 1, n * 6).filter(x => x % n), span(2, 6).map(i => n * i)); },
      () => d.yes(.5) ? Q('2でも 3でも わりきれる', [6, 12, 18, 24, 30, 36], [4, 8, 9, 10, 14, 15, 16, 20, 21, 27]) : Q('1/2と 同じ', ['2/4', '3/6', '4/8', '5/10'], ['1/3', '2/3', '3/4', '2/6', '2/8', '4/6']), () => Q('0.5より 大きい', ['0.6', '0.9', '3/4', '2/3', '1.2', '0.75'], ['0.4', '0.1', '1/4', '1/3', '0.35', '0.05']),
      () => { const n = d.of([12, 18, 24, 36]); return d.yes(.6) ? Q(`${n}を わりきれる`, span(2, n).filter(x => n % x === 0), span(5, n - 1).filter(x => n % x)) : word(4); }, () => d.yes(.6) ? Q('2/3と 同じ', ['4/6', '6/9', '8/12', '10/15'], ['3/4', '2/6', '5/6', '4/9', '6/8', '3/5']) : Q('3でも 4でも わりきれる', [12, 24, 36, 48, 60], [8, 9, 15, 16, 18, 20, 27, 28, 30, 32]), () => d.yes(.5) ? Q('0.25と 同じ', ['1/4', '2/8', '3/12', '25%', '5/20'], ['2/5', '1/5', '2.5', '20%', '1/2', '5/2']) : Q('1/3より 大きい', ['1/2', '2/5', '0.4', '3/8', '3/4', '50%'], ['1/4', '0.3', '2/9', '1/5', '30%', '2/7']),
    ]; return T[lv]();
  }
  /* 大きな夜の問い：答えの子は一人 */
  function yoru(lv, r) {
    const d = D(r), C = (ask, v, step = [1, -1, 2, -2, 10]) => { const w = d.mix([...new Set(step)]).map(s => v + s).filter(x => x >= 0 && x !== v); return { ask: `${ask} ＝ ？`, yes: String(v), no: w.slice(0, 2).map(String) }; }, a = d.i(2, 9), b = d.i(2, 9);
    return [() => { const x = d.i(1, 6), y = d.i(1, 9 - x); return C(`${x} ＋ ${y}`, x + y, [1, -1, 2]); }, () => C(`${a} ＋ ${b}`, a + b, [1, -1, 2]), () => { const x = d.i(11, 18), y = d.i(3, 9); return C(`${x} − ${y}`, x - y, [1, -1, 2]); }, () => { const x = d.of([2, 3, 4, 5]); return C(`${x} × ${b}`, x * b, [x, -x, 1]); }, () => { const x = d.i(6, 9); return C(`${x} × ${b}`, x * b, [x, -x, b]); }, () => C(`${a * b} ÷ ${a}`, b, [1, -1, 2]), () => { const x = d.i(12, 34); return C(`${x} × ${d.last = d.i(2, 4)}`, x * d.last, [10, -10, d.last]); }, () => { const n = d.i(4, 9), m = d.i(1, n - 1), q = d.i(2, 8); return { ask: `${n * q + m} ÷ ${n} の あまり`, yes: String(m), no: d.mix(span(0, n - 1).filter(x => x !== m)).slice(0, 2).map(String) }; }, () => { const x = d.i(13, 48), y = d.i(15, 49); return { ask: `□ ＋ ${x} ＝ ${x + y}`, yes: String(y), no: [String(y + 10), String(y + (d.yes(.5) ? 1 : -1))] }; }, () => { const x = d.of([4, 8, 12, 16]); return C(`25 × ${x}`, 25 * x, [25, -25, 50]); }, () => { const x = d.i(12, 19); return C(`${x} × 11`, x * 11, [11, -11, 10]); }, () => { const x = d.i(2, 9), y = d.i(3, 9), v = x * y; return { ask: `0.${x} × ${y} ＝ ？`, yes: String(v / 10), no: [String(v), String((v + (d.yes(.5) ? x : -x)) / 10)] }; }, () => { const m = d.i(3, 8), n = d.i(2, m - 1), q = d.i(3, 9) * 10; return { ask: `${m * q}の ${n}/${m} は？`, yes: String(n * q), no: [String((n + 1) * q), String(n * q + 10 === (n + 1) * q ? n * q - 10 : n * q + 10)] }; }][lv]();
  }
  /* びゅーん：三つに分かれた道から選ぶ。lanes＝左・まん中・右 */
  const HOU = ['北', '東', '南', '西'];
  /* 同じ大きさの、二通りの書き方 */
  const CM = v => [v + 'cm', v < 100 ? v + 'cm' : `${v / 100 | 0}m${v % 100 ? v % 100 + 'cm' : ''}`], KM = v => [v + 'm', v < 1000 ? v + 'm' : `1km${v - 1000 ? v - 1000 + 'm' : ''}`], JI = v => [v + '分', v < 60 ? v + '分' : `${v / 60 | 0}時間${v % 60 ? v % 60 + '分' : ''}`];
  function michi(lv, r) {
    const d = D(r), three = (ask, ok, no, why) => { const l = d.mix([ok, ...d.mix([...new Set(no)].filter(x => x !== ok)).slice(0, 2)]); return { ask, lanes: l, ok: l.indexOf(ok), why }; }, hm = m => `${(Math.floor(m / 60) + 11) % 12 + 1}時${m % 60 ? m % 60 + '分' : ''}`;
    const best = (ask, vals, show, low, both) => { const s = [...vals].sort((a, b) => low ? a - b : b - a)[0], l = d.mix(vals); return { ask, lanes: l.map(show), ok: l.indexOf(s), why: '答えは ' + (both ? [...new Set(both(s))].join(' ＝ ') : show(s)) }; }, uniq = (n, f) => { const s = new Set(); while (s.size < n) s.add(f()); return [...s]; };
    const near = f => f('いちばん 近い 道', true), dir = (h, back) => { const t = d.of([0, 1, 3]), to = HOU[(h + t) % 4]; return { ask: `${HOU[h]}へ 走っている。${to}は どっち？`, compass: h, lanes: ['← 左', 'まっすぐ', '右 →'], ok: { 0: 1, 1: 2, 3: 0 }[t], why: `${HOU[h]}を むくと、右は ${HOU[(h + 1) % 4]}、左は ${HOU[(h + 3) % 4]}` }; };
    const T = [
      () => d.yes(.5) ? near((a, l) => best(a, uniq(3, () => d.i(2, 19) * 5), v => v + 'm', l)) : best('いちばん 長いのは？', uniq(3, () => d.i(3, 30)), v => v + 'cm', false),
      () => { const m = d.i(1, 10) * 60; return d.yes(.5) ? three(`${hm(m)}の 30分あと`, hm(m + 30), [hm(m + 60), hm(m + 3), hm(m - 30), hm(m + 90)], `${hm(m + 30)}だよ`) : best('いちばん 近い 道', uniq(3, () => d.i(11, 99) * 10), v => v + 'm', true); },
      () => d.yes(.5) ? dir(0) : best('いちばん 長いのは？', uniq(3, () => d.i(90, 260)), v => d.of(CM(v)), false, CM),
      () => { const m = d.i(2, 9) * 60, k = d.of([10, 15, 20, 25, 40]); return d.yes(.6) ? three(`${hm(m)}に 着きたい。${k}分 かかる。出るのは？`, hm(m - k), [hm(m + k), hm(m - 60 + k), hm(m - k - 10), hm(m - k + 5)], `${hm(m)}の ${k}分まえ`) : dir(d.of([0, 1])); },
      () => d.yes(.5) ? near((a, l) => best(a, uniq(3, () => d.i(80, 140) * 10), v => d.of(KM(v)), l, KM)) : dir(d.of([1, 3])),
      () => { const m = d.i(1, 9) * 60 + d.of([20, 35, 40, 50]), k = d.of([25, 30, 45]); return d.yes(.5) ? three(`${hm(m)}に 出て ${k}分。着くのは？`, hm(m + k), [hm(m + k + 10), hm(m + k - 10), hm(m + k + 60), hm(m + k - 60)], `${hm(m)}の ${k}分あと`) : dir(d.i(0, 3)); },
      () => d.yes(.5) ? best('いちばん 早く 着く', uniq(3, () => d.i(12, 26) * 5), v => d.of(JI(v)), true, JI) : dir(d.of([1, 2, 3])),
      () => { const v = d.i(5, 9) * 10, t = d.i(3, 9); return three(`1分に ${v}m 進む。${t}分で？`, v * t + 'm', [v * t + v + 'm', v * t - v + 'm', v * t + 100 + 'm', v + t + 'm'], `${v} × ${t} ＝ ${v * t}`); },
      () => { const v = d.i(4, 9) * 10, t = d.i(4, 12); return three(`${v * t}mの 道。1分に ${v}m 進むと？`, t + '分', [t + 1 + '分', t - 1 + '分', t + 10 + '分'], `${v * t} ÷ ${v} ＝ ${t}`); },
      () => { const a = d.of([[600, 60], [900, 100], [480, 60], [800, 80], [1200, 100], [350, 50]]), xs = d.mix([[600, 60], [900, 100], [480, 60], [800, 100], [1200, 100], [350, 50], [1000, 200]]).filter((x, i, s) => s.findIndex(y => y[0] / y[1] === x[0] / x[1]) === i).slice(0, 3), s = [...xs].sort((p, q) => p[0] / p[1] - q[0] / q[1])[0]; return { ask: 'いちばん 早く 着く（道のり／1分に 進む）', lanes: xs.map(x => `${x[0]}m／${x[1]}m`), ok: xs.indexOf(s), why: `${s[0]} ÷ ${s[1]} ＝ ${s[0] / s[1]}分` }; },
      () => { const v = d.i(5, 9) * 10, t = d.i(4, 12); return three(`${v * t}mを ${t}分で 進んだ。1分に？`, v + 'm', [v + 10 + 'm', v - 10 + 'm', v + 5 + 'm'], `${v * t} ÷ ${t} ＝ ${v}`); },
      () => { const v = d.of([30, 60, 90, 120]), t = d.of([10, 20, 30, 40, 50]), s = v * t / 60; return three(`時速 ${v}kmで ${t}分 走ると？`, s + 'km', [s * 2 + 'km', s + v / 6 + 'km', s + v / 3 + 'km', v + t + 'km'], `10分で ${v / 6}km。その ${t / 10}ばい`); },
      () => { const s = d.of([1000, 5000, 10000, 20000, 50000]), c = d.i(2, 8), f = m => m < 1000 ? m + 'm' : m / 1000 + 'km', m = s * c / 100; return three(`${s}分の1の 地図で ${c}cm。本当は？`, f(m), [f(m * 10), f(m / 10), f(m * 2), f(m + s / 100)], `1cmが ${f(s / 100)}。その ${c}ばい`); },
    ]; let q; do q = T[lv](); while (new Set(q.lanes).size < 3); return q;
  }
  const INFO = { maru: ['まるぽん', 'ちょうどの数を作る・逆算', '計算の工夫'], hoshi: ['ほしぽん', '条件に合う物だけを選ぶ', '条件整理・九九・漢字'], byun: ['びゅーん', '長さ・時こく・方位から道を選ぶ', '単位・時間・地図'] };
  /* ほしぽんで まよった問いを、三つから選ぶ形にして取っておく */
  function quiz(q, r) { const d = D(r), one = !Array.isArray(q.yes), yes = one ? q.yes : d.of(q.yes), choices = d.mix([yes, ...d.mix([...new Set(q.no)].filter(x => x !== yes)).slice(0, 2)]); return { ask: one ? q.ask : `「${q.ask}」は どれ？`, choices, answer: choices.indexOf(yes), why: one ? q.ask.replace('？', yes) : `「${q.ask}」は ${yes}` }; }
  return { MARU, label, sora, yoru, michi, quiz, HOU, INFO };
})();
if (typeof module !== 'undefined') module.exports = Drill;
