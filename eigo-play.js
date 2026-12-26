/* えいごの遊び「はし・かわ・へや・おみせ・ほしつなぎ」と、まるぽん英語版の問題。英語が分かる事が、そのまま遊びの手になる。
   lv は 0〜9。w＝覚えた印を付ける単語。絵の名前は asobi.js の I と同じ */
'use strict';
(E => {
  const T = typeof Tane !== 'undefined' ? Tane : require('./eigo-tane.js'), D = E.D, JA = w => E.JP[w] || { cup: 'カップ', dog: '犬', phone: '電話', camera: 'カメラ', sun: 'たいよう', cloud: 'くも', rain: '雨', snow: '雪' }[w] || E.YO(w), an = w => (/^[aeiou]/.test(w) ? 'an ' : 'a ') + w, one = w => w === 'milk' ? 'milk' : w === 'rain' || w === 'snow' ? w : an(w);
  /* 聞き分けにくい cap・cup・cat は、上の段までは いっしょに出さない */
  const apart = (a, lv, keep) => { if (lv > 6) return a; const near = ['cap', 'cup', 'cat'], one = near.includes(keep) ? keep : a.find(x => near.includes(x)); return a.filter(x => !near.includes(x) || x === one); };
  const PICS = 'cat dog fish apple egg milk cup cake book bag ball cap umbrella pen box chair table bed door house bike bus train piano guitar phone camera sun cloud rain snow flower'.split(' ');

  /* はし：語の石を、文の順に踏んで渡る。はじめは絵の通りに、あとは大問3と同じ形 */
  const cut = s => { const m = s.match(/^(Ken|Emi|Tom) is (\w+)(?: (.+))?$/); if (m) return [m[1], 'is', ...(m[3] ? [m[2], m[3]] : [m[2]])]; if (/ is (on|under|by) /.test(s)) { const [a, p, b] = s.split(/ is (on|under|by) /); return [a, 'is', p, b]; } return s.split(' '); };
  function hashi(lv, r) {
    const d = D(r); if (lv > 3 && d.yes(.35 + lv * .07)) { const p = E.GAMES.narabe(lv, r); return { item: p.item, stones: p.chunks, order: p.order, pre: p.pre, post: p.post, jp: p.jp, ask: p.jp, sub: 'ことばの 石を じゅんに ふもう', after: p.after, why: p.why }; }
    let s; do s = E.scene(Math.min(lv, 9), r); while (/yen|^Today/.test(s.ok)); const cuts = cut(s.ok), o = cuts.length > 5 ? [...cuts.slice(0, 2), cuts.slice(2, -2).join(' '), ...cuts.slice(-2)] : cuts, bad = s.no.flatMap(cut).filter(x => !o.includes(x) && x.replace('.', '') !== o[o.length - 1].replace('.', '')), form = { is: 'are', likes: 'like', has: 'have' }[o[1]], extra = lv < 1 ? [] : lv < 4 && bad.length ? [d.of(bad)] : form ? [form] : [];
    let m; do m = d.mix([...o, ...extra]); while (m.join() === [...o, ...extra].join()); return { item: 'hashi:' + s.ok.slice(0, 20), pic: s.pic, stones: m, order: o, pre: '', post: '', jp: s.jp, ask: s.jp, sub: extra.length ? 'つかわない 石も あるよ' : '石を じゅんに ふんで わたろう', after: s.ok, why: s.ok };
  }

  /* かわ：話しかけられて、合う返事の石へ跳ぶ。三回つづけて向こう岸へ */
  function kawa(lv, r) { const d = D(r), n = Math.min(T.kaiwa.length, 10 + lv * 2), all = d.mix(T.kaiwa.slice(0, n)).slice(0, 3).map(s => s.split('|')), k = lv < 5 ? 1 : 2; return { item: 'kawa:' + all[0][0].slice(0, 20), rounds: all.map(q => { const c = d.mix([q[1], ...d.mix(q.slice(2, 5)).slice(0, k)]); return { q: q[0], choices: c, answer: c.indexOf(q[1]), jp: q[5], pic: E.P(q[6]) }; }), read: lv < 4, ask: '合う へんじの 石へ ジャンプ！', why: '' }; }

  /* へや：聞こえた通りに、物を動かす・さわる・さがす */
  const THINGS = ['ball', 'book', 'cat', 'cap', 'bag', 'apple', 'cup', 'pen', 'egg', 'umbrella', 'camera', 'dog'], BASE = { table: ['on', 'under', 'by'], chair: ['on', 'under', 'by'], bed: ['on', 'under', 'by'], box: ['in', 'by'] }, JPOS = { on: '上', under: '下', by: 'そば', in: '中' };
  function heya(lv, r, due) {
    const d = D(r), low = lv < 1 ? 1 : .15, dueW = due && due.slice(6), first = PICS.includes(dueW) ? dueW : null;
    if (d.yes(low)) { const all = apart(d.mix(PICS.filter(x => x !== first)), lv, first), n = lv < 1 ? 4 : 6, o = first ? [first, ...all.slice(0, n - 1)] : all.slice(0, n), w = o[0], sky = ['sun', 'rain', 'snow', 'cloud'].includes(w); return { kind: 'touch', item: 'tango:' + w, things: d.mix(o), want: w, say: [{ t: sky ? `Find the ${w}.` : d.of([`Touch the ${w}.`, `Where is the ${w}?`, `Find the ${w}.`]) }], ask: '聞こえた 物を タッチ！', why: `${w} ＝ ${JA(w)}`, see: w }; }
    if (lv > 1 && d.yes(.3)) { const a = d.mix(Object.keys(E.ACT)).slice(0, 3), who = d.mix(['drop', 'saku', 'leaf']), k = d.i(0, 2), t = `Who is ${E.ACT[a[k]][0]}?`; return { kind: 'who', item: 'who:' + a[k], acts: a.map((x, i) => ({ act: x, who: who[i] })), want: k, say: [{ t }], ask: '聞こえた 子を タッチ！', why: `${E.ACT[a[k]][0]} ＝ ${E.ACT[a[k]][1]}`, see: t }; }
    const bases = d.mix(Object.keys(BASE)).slice(0, 2), all = apart(d.mix(THINGS), lv, first), things = (first && THINGS.includes(first) ? [first, ...all.filter(x => x !== first)] : all).slice(0, lv < 3 ? 2 : 3), many = lv > 6 ? 2 : 1, used = new Set(), want = things.slice(0, many).map(t => { let b, p; do { b = d.of(bases); p = d.of(lv < 3 ? BASE[b].filter(x => x !== 'by') : BASE[b]); } while (used.has(b + p)); used.add(b + p); return { t, p, b }; }), w = q => `the ${q.t} ${q.p} the ${q.b}`, test = lv > 4 && d.yes(.5);
    const t = test ? want.map(q => `The ${q.t} is ${q.p} the ${q.b}.`) : [`Put ${want.map(w).join(' and ')}.`]; return { kind: 'put', item: 'tango:' + want[0].t, bases, things: d.mix(things), want, say: t.map(x => ({ t: x, gap: 500 })), ask: test ? '聞こえた とおりの へやに しよう' : '聞こえた とおりに うごかそう', why: `${t.join(' ')}（${want.map(q => `${JA(q.t)}を ${JA(q.b)}の ${JPOS[q.p]}に`).join('、')}）`, see: t.join(' ') };
  }

  /* じゆうな へや：正解は無い。置くたびに、へやが英語で しゃべる */
  function jiyuu(lv, r) { const d = D(r); return { kind: 'free', bases: d.mix(Object.keys(BASE)).slice(0, 2), things: d.mix(THINGS).slice(0, 4), ask: 'すきな 所に おいてみよう', sub: 'へやが えいごで しゃべるよ', why: 'へやで きいた 英語を、まねして 言ってみよう' }; }
  const tell = (t, p, b) => ({ en: `The ${t} is ${p} the ${b}.`, jp: `${JA(t)}が ${JA(b)}の ${JPOS[p]}` });

  /* おみせ：お客さんの言う通りの物を、言う数だけ わたす */
  const GOODS = ['apple', 'egg', 'cake', 'pen', 'book', 'cup', 'ball', 'cap', 'bag', 'umbrella', 'flower', 'fish'];
  function omise(lv, r) {
    const d = D(r), g = apart(d.mix(GOODS), lv).slice(0, lv < 2 ? 3 : 4), kinds = lv < 4 ? 1 : 2, top = lv < 2 ? 3 : kinds > 1 ? 4 : 5, want = {}; g.slice(0, kinds).forEach(k => { want[k] = d.i(1, top); }); const ph = k => want[k] === 1 ? an(k) : `${E.T.num[want[k]]} ${k === 'fish' ? 'fish' : k + 's'}`, list = Object.keys(want).map(ph).join(' and '), off = g[g.length - 1];
    const t = lv > 6 && d.yes(.5) ? `I don’t want ${an(off)}. I want ${list}, please.` : lv < 2 ? `${E.up(list)}, please.` : d.of([`Can I have ${list}, please?`, `I want ${list}, please.`, `${E.up(list)}, please.`]); return { item: 'omise:' + list, goods: d.mix(g), want, who: d.of(['drop', 'saku', 'leaf', 'yama']), say: [{ t }], ask: 'お客さんは 何を いくつ？', why: `${t}（${Object.keys(want).map(k => `${JA(k)} ×${want[k]}`).join('、')}）`, see: t, ph };
  }

  /* ほしつなぎ：文字の星を、順番に・つづりの通りに つなぐ */
  const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  function tsuna(lv, r, due) {
    const d = D(r); if (lv < 2 && !due && d.yes(lv ? .5 : 1) || lv < 5 && !due && d.yes(.15)) { const n = lv < 1 ? 4 : 6, k = d.i(0, 26 - n), low = lv > 0 && d.yes(.5), s = [...(low ? ABC.toLowerCase() : ABC).slice(k, k + n)]; return { item: 'moji:' + s[0], order: s, stars: d.mix(s), abc: true, ask: `${s[0]} から ${s[n - 1]} まで じゅんに つなごう`, why: s.join(' '), done: s.join(' ') }; }
    const ok = x => /^[a-z]{3,}$/.test(x.w) && x.w.length <= 3 + Math.ceil(lv / 2), all = E.pool(lv).filter(ok), pics = all.filter(x => PICS.includes(x.w)), dw = due && E.WORDS.find(x => 'tango:' + x.w === due), x = dw && /^[a-z]{3,8}$/.test(dw.w) ? dw : d.of(lv < 4 && pics.length > 3 ? pics : all), extra = d.mix([...'abcdefghilmnoprstuwy'].filter(c => !x.w.includes(c))).slice(0, Math.min(3, lv >> 1)); return { item: 'tango:' + x.w, order: [...x.w], stars: d.mix([...x.w, ...extra]), icon: PICS.includes(x.w) ? x.w : '', say: [{ t: x.w + '.' }], ask: `「${x.j}」を 星で つなごう`, show: lv < 2 ? x.w : '', why: `${x.w} ＝ ${x.j}`, see: x.w };
  }

  /* まるぽん英語版の「なかま」。2と3、4と5…が なかま */
  function maru(lv, r = Math.random) {
    const d = D(r), n = lv < 4 ? 4 : 5, k = lv < 1 ? 'moji' : lv < 3 ? d.of(['moji', 'pic', 'pic']) : lv < 6 ? d.of(['pic', 'pic', 'num']) : d.of(['pic', 'num', 'num2', 'opp']), short = PICS.filter(w => w.length < 6), num = a => d.mix(a).slice(0, n).map(v => [E.number(v), String(v), E.number(v)]);
    const pairs = k === 'moji' ? d.mix([...(lv < 1 ? 'ABDEGHLMNQRTY' : 'ABDEGHLMNQRTYFIJ')]).slice(0, n).map(c => [c, c.toLowerCase(), c]) : k === 'pic' ? d.mix(short).slice(0, n).map(w => [w, 'img:' + w, w]) : k === 'num' ? num([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12]) : k === 'num2' ? num([11, 12, 15, 16, 20, 30, 40, 50, 60, 80, 90]) : d.mix([['big', 'small'], ['new', 'old'], ['long', 'short'], ['hot', 'cold'], ['open', 'close'], ['happy', 'sad'], ['yes', 'no'], ['up', 'down'], ['day', 'night']]).slice(0, n).map(([a, b]) => [a, b, `${a}, ${b}`]);
    const show = {}, voice = {}, eq = {}; pairs.forEach(([a, b, v], i) => { show[i * 2 + 2] = a; show[i * 2 + 3] = b; voice[i * 2 + 2] = voice[i * 2 + 3] = v; eq[i * 2 + 2] = `${a} ${k === 'opp' ? '⇔' : '＝'} ${k === 'pic' ? JA(a) : b}`; }); return { op: 'pair', kind: k, set: pairs.flatMap((_, i) => [i * 2 + 2, i * 2 + 3]), targets: [1], show, voice, eq, title: { moji: ['おなじ 文字', 'A＝a'], pic: ['ことばと 絵', 'abc＝絵'], num: ['ことばと 数', 'one＝1'], num2: ['ことばと 数', 'ten＝10'], opp: ['はんたい', 'up⇔down'] }[k] };
  }

  const PLAYS = { tsuna, heya, hashi, omise, kawa };
  const PINFO = { tsuna: ['ほしつなぎ', '文字の順番とつづりを、星でつなぐ', '土台（文字・単語）'], heya: ['きいて うごかす', '英語を聞いて、へやの物を動かす', 'リスニング第3部・単語'], hashi: ['ことばの はし', '語の石を、文の順にふんで渡る', '筆記 大問3・文の形'], omise: ['おみせやさん', '英語の注文を聞いて、数だけ渡す', 'リスニング第2・3部、数'], kawa: ['おへんじ ジャンプ', '話しかけられて、合う返事へ跳ぶ', '筆記 大問2、リスニング第1部'] };
  Object.assign(E, { PLAYS, PINFO, ALL: { ...E.GAMES, ...PLAYS, jiyuu }, NAME: { ...E.INFO, ...PINFO, jiyuu: ['じゆうな へや', '置いた物の場所を、へやが英語で言う', ''] }, maru, tell, PICS, BASE });
})(typeof Eigo !== 'undefined' ? Eigo : require('./eigo.js'));
if (typeof module !== 'undefined') module.exports = require('./eigo.js');
