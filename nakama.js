/* なかま：Funi のまわりに集まる16組。会う・育つ・姿が変わる・連れて歩く の決まりと絵。
   Funi は主人公なので姿を変えない。くじ引きは無い（どこで何回やれば会えるかは決まっていて、画面に出す）。
   絵は全部ここで描く。目とばねは Funi.Body と同じ */
'use strict';
const Nakama = (() => {
  const F = typeof Funi !== 'undefined' ? Funi : require('./funi.js');
  /* at＝会える所と好きな所。need＝そこで集めるハート（asa は「きょうの あさ」の回数） */
  const PLACE = { atama: 'あたまの あそび', asa: 'きょうの あさ', maru: 'まるぽん', hoshi: 'ほしぽん', byun: 'びゅーん', eigo: 'えいご' };
  const ALL = {
    drop: { at: 'asa', need: 0, n: ['しずく', 'なみのこ', 'おおうなばら'], t: '雨の しずくが 川に なり、海に つづく。' },
    kumo: { at: 'atama', need: 4, n: ['ちぎれぐも', 'もこもこぐも', 'にじぐも'], t: '小さな 水の つぶが あつまると 雲に なる。' },
    saku: { at: 'asa', need: 2, n: ['さくら', 'はなふぶき', 'まんかい'], t: 'さくらの つぼみは、前の 年の 夏に できている。' },
    yuki: { at: 'eigo', need: 4, n: ['ゆきんこ', 'ゆきだるま', 'こおりのおう'], t: '雪の けっしょうは、六角形の なかまが 多い。' },
    sakana: { at: 'maru', need: 3, n: ['ちびうお', 'とびうお', 'おおくじら'], t: 'くじらは 魚ではなく、人と 同じ ほにゅうるい。' },
    hoshi: { at: 'hoshi', need: 3, n: ['ほしのこ', 'ながれぼし', 'わっかぼし'], t: '土星の わは、たくさんの 氷や 岩の つぶ。' },
    tori: { at: 'byun', need: 3, n: ['たまご', 'ひよこ', 'おおとり'], t: 'にわとりの たまごは、21日ほどで ひよこに なる。' },
    ishi: { at: 'atama', need: 14, n: ['こいし', 'ごろいわ', 'すいしょう'], t: 'すいしょうは、長い 時間を かけて 大きく なる。' },
    yama: { at: 'asa', need: 6, n: ['やま', 'たかね', 'ごらいこう'], t: '高い 山ほど 気おんが ひくい。100mで 0.6度くらい。' },
    hi: { at: 'eigo', need: 18, n: ['ともしび', 'たきび', 'おおかがり'], t: '火が もえるには、空気の 中の さんそが いる。' },
    leaf: { at: 'maru', need: 15, n: ['はっぱ', 'わかぎ', 'もりのぬし'], t: '木の 年は、切り口の わを 数えると わかる。' },
    tsuki: { at: 'hoshi', need: 15, n: ['みかづき', 'はんげつ', 'まんげつ'], t: '月の 形は、29日半くらいで ひとまわりする。' },
    kami: { at: 'byun', need: 15, n: ['ぱちぱち', 'いなずま', 'かみなりぐも'], t: '光ってから 音まで 3秒なら、かみなりは 1kmほど先。' },
    mushi: { at: 'atama', need: 40, n: ['あおむし', 'さなぎ', 'おおちょう'], t: 'ちょうは、さなぎの 中で 体を つくりかえる。' },
    ryu: { at: 'asa', need: 16, n: ['ちびりゅう', 'つばさりゅう', 'そらのりゅう'], t: 'りゅうは、いろいろな 国の むかし話に 出てくる。' },
    kinoko: { at: 'atama', need: 80, n: ['ちびきのこ', 'かさひろ', 'きのこのもり'], t: 'きのこは 木でも 草でもなく、「きん」の なかま。' },
  };
  const IDS = Object.keys(ALL), UP = [4, 9, 16, 22, 28, 35, 42, 50], TOP = 99;
  /* 姿が3つ出そろった後の くらい。4つ目から、同じ子が かざりと色を ふやしていく */
  const RANK = ['', '', '', 'きらきら', 'にじいろ', 'ほしぞら', 'おうさま', 'つばさ', 'でんせつ'];
  /* ふたりの こ：'a+b'＝a の体に b の色。b が頭に小さく のる。16×15＝240とおり */
  const combo = {}, isBase = id => !!ALL[id], info = id => { if (ALL[id]) return ALL[id]; if (combo[id]) return combo[id]; const [a, b] = id.split('+').map(k => ALL[k]); return combo[id] = { at: b.at, need: 0, n: a.n.map(x => `${b.n[0]}の ${x}`), t: `${a.n[0]}と ${b.n[0]}から 生まれた子。`, two: id.split('+') }; };
  /* 育ちの決まり。x＝たまった育ち。はじめは すぐ上がり、だんだん ゆっくりになる */
  const cost = l => 6 + 2 * l + Math.max(0, l - 8) * 6, floor = l => { let s = 0; for (let i = 1; i < l; i++) s += cost(i); return s; };
  const lvOf = x => { let l = 1; while (l < TOP && x >= cost(l)) { x -= cost(l); l++; } return { lv: l, part: l === TOP ? 1 : x / cost(l), left: l === TOP ? 0 : cost(l) - x }; };
  const form = lv => UP.filter(u => lv >= u).length, fresh = () => ({ own: {}, party: [], heart: {} });
  /* 連れている子が育つ。好きな所では2倍。どの子が何レベルになったかを返す */
  function feed(m, spots, n) { const out = []; for (const id of m.party) { const o = m.own[id], a = lvOf(o.x).lv; o.x += n * (spots.includes(info(id).at) ? 2 : 1); const b = lvOf(o.x).lv; out.push({ id, n: n * (spots.includes(info(id).at) ? 2 : 1), lv: b, up: b > a }); } return out; }
  const heart = (m, at, n) => { m.heart[at] = (m.heart[at] || 0) + n; }, got = (m, id, mornings) => ALL[id].at === 'asa' ? mornings : m.heart[ALL[id].at] || 0;
  /* まだ見せていない出来事を一つ取り出す：新しい仲間が先、次に姿の変わり目。取り出した時に記録へ書く */
  function next(m, mornings) {
    for (const id of IDS) if (!m.own[id] && got(m, id, mornings) >= ALL[id].need) { m.own[id] = { x: id === 'drop' ? floor(2) : 0, f: 0 }; const join = m.party.length < 3; if (join) m.party.push(id); return { k: 'get', id, join }; }
    for (const id of [...m.party, ...Object.keys(m.own).filter(i => !m.party.includes(i))]) { const o = m.own[id]; if (o && form(lvOf(o.x).lv) > o.f) { o.f++; return { k: 'evo', id, from: o.f - 1, to: o.f }; } }
    return null;
  }
  const waiting = (m, mornings) => IDS.some(id => !m.own[id] && got(m, id, mornings) >= ALL[id].need) || Object.values(m.own).some(o => form(lvOf(o.x).lv) > o.f);
  /* その場所で次に会える子 */
  const ahead = (m, at, mornings) => { const id = IDS.filter(i => ALL[i].at === at && !m.own[i]).sort((a, b) => ALL[a].need - ALL[b].need)[0]; return id ? { id, n: Math.max(0, ALL[id].need - got(m, id, mornings)) } : null; };
  /* 連れている子のうち、一番早く姿が変わる子 */
  const nearest = m => m.party.map(id => { const l = lvOf(m.own[id].x).lv, u = UP.find(v => v > l); return u ? { id, lv: u, left: floor(u) - m.own[id].x } : null; }).filter(Boolean).sort((a, b) => a.left - b.left)[0] || null;
  const name = (id, f) => info(id).n[Math.min(2, f)];
  /* 図鑑：見た姿の数。たね：石40こごとに一つ、図鑑10しゅるいごとに一つ。使った分だけ引く。もらえる数は減らない */
  const dex = m => Object.values(m.own).reduce((a, o) => a + o.f + 1, 0), seeds = (m, stones) => Math.max(0, Math.floor(stones / 40) + Math.floor(dex(m) / 10) - (m.used || 0));
  /* 親になれるのは、3つ目の姿（Lv 9）まで育った はじめの16組 */
  const adults = m => IDS.filter(id => m.own[id] && m.own[id].f >= 2), pairs = m => { const A = adults(m); return A.flatMap(a => A.filter(b => b !== a && !m.own[a + '+' + b]).map(b => a + '+' + b)); };
  function born(m, id, stones) { if (seeds(m, stones) < 1 || !pairs(m).includes(id)) return null; m.used = (m.used || 0) + 1; m.own[id] = { x: 0, f: 0 }; const join = m.party.length < 3; if (join) m.party.push(id); return { k: 'get', id, join, two: true }; }
  /* 出し入れ。いっぱいの時は out と入れかわる。最後の一人は残す */
  function swap(m, id, out) { const i = m.party.indexOf(id); if (!m.own[id]) return false; if (i >= 0) { if (m.party.length < 2) return false; m.party.splice(i, 1); return true; } if (m.party.length < 3) { m.party.push(id); return true; } const j = m.party.indexOf(out); if (j < 0) return false; m.party[j] = id; return true; }

  /* もやもや：まちがえた問題を、そのまま取っておいて別の日に出す。1日→3日→7日あけて3回できたら、晴れる */
  const GAP = [1, 3, 7], CAP = 40;
  const keyOf = q => q.quiz ? 'q' + q.quiz.ask + q.quiz.choices.join() : [q.id, q.lv, q.seed].join();
  function fog(list, q, day) { const k = keyOf(q), old = list.find(x => keyOf(x) === k); if (old) { old.s = 0; old.due = day + 1; return old; } const e = { ...q, s: 0, born: day, due: day + 1 }; list.push(e); while (list.length > CAP) list.shift(); return e; }
  const due = (list, day) => list.filter(x => x.due <= day).sort((a, b) => a.due - b.due || a.born - b.born);
  /* how：first＝一度で、hint＝ヒントで、miss＝まだ。晴れたら true */
  function clear(list, k, how, day) { const i = list.findIndex(x => keyOf(x) === k); if (i < 0) return false; const e = list[i]; if (how === 'first') e.s++; else if (how === 'miss') e.s = 0; if (e.s >= GAP.length) { list.splice(i, 1); return true; } e.due = day + (how === 'first' ? GAP[e.s] : 1); return false; }

  /* ───── 絵。座標は Funi と同じ（半径110、足もと93）。返す物＝目の［横, 縦, 倍率, ほお］ ───── */
  const W = '#ffffff', I = '#14171a';
  const ART = {
    drop: [
      g => { g.p('#35a7f5', DROP); g.c('rgba(255,255,255,.4)', -52, -8, 12, 24, .5); return [0, 10, 1]; },
      g => { g.m(() => g.p('#1c7fd0', 'M60 40C110 40 150 10 140 -30C176 10 160 93 80 93Z')); g.p('#35a7f5', 'M30 -132C26 -88 108 -50 108 18C108 70 62 93 0 93S-108 70 -108 18C-108 -36 -50 -64 -34 -100C-24 -122 4 -138 30 -132Z'); g.p('#bfe8ff', 'M-104 40C-70 20 -56 60 -28 44S20 24 44 44S86 56 105 38C98 76 58 93 0 93S-98 78 -104 40Z'); return [0, -8, 1.05]; },
      g => { g.p('#1668b8', 'M-170 93C-180 10 -150 -50 -96 -62C-116 -34 -100 -10 -74 -14C-70 -80 -30 -140 44 -146C20 -120 26 -96 50 -88C110 -84 170 -20 170 93Z'); g.p('#35a7f5', 'M-128 93C-134 10 -84 -56 0 -56S134 10 128 93Z'); g.p('#dff4ff', 'M-170 93C-160 62 -136 62 -120 78C-104 50 -76 52 -62 74C-44 48 -14 48 0 72C14 48 44 48 62 74C76 52 104 50 120 78C136 62 160 62 170 93Z'); g.c(W, 62, -116, 9); g.c(W, 88, -100, 6); g.c(W, -100, -44, 8); return [0, -2, 1.25, 1]; }],
    kumo: [
      g => { g.p('#ffffff', 'M-60 80C-116 80 -122 14 -74 4C-74 -62 14 -78 36 -28C96 -42 124 14 96 48C110 72 84 82 62 80Z'); g.c('#dbe7fb', -40, 66, 26, 9); return [0, 14, 1]; },
      g => { g.p('#cfdcf5', 'M-90 90C-150 88 -146 20 -104 10C-120 -56 -40 -90 -10 -54C20 -100 110 -76 100 -14C150 -4 148 88 92 90Z'); g.p(W, 'M-76 80C-124 78 -120 24 -84 16C-92 -36 -34 -64 -8 -32C22 -66 86 -48 80 0C122 10 118 78 76 80Z'); return [0, 12, 1.15, 1]; },
      g => { ['#ff6b6b', '#ffb03a', '#ffe14d', '#5fd08a', '#4cb2ff', '#a07bf0'].forEach((c, i) => g.l(c, 15, `M${-150 + i * 14} 40A${150 - i * 14} ${150 - i * 14} 0 0 1 ${150 - i * 14} 40`)); g.p(W, 'M-120 93C-176 92 -170 30 -126 26C-124 -22 -62 -36 -42 -4C-20 -50 54 -48 62 0C96 -28 140 -8 134 32C176 40 170 92 122 93Z'); g.c('#dbe7fb', -88, 78, 30, 9); g.c('#dbe7fb', 92, 78, 26, 8); return [0, 32, 1.25, 1]; }],
    saku: [
      g => { g.p('#ff86b0', FLOWER(93, 21)); return [0, 6, 1, 1]; },
      g => { [[-138, -40, .5], [128, -78, -.6], [146, 28, .9], [-126, 60, -.9]].forEach(([x, y, r]) => g.c('#ffc2d8', x, y, 20, 11, r)); g.p('#ffb3cd', FLOWER(118, 26, .63)); g.p('#ff86b0', FLOWER(90, 20)); return [0, 4, 1.05, 1]; },
      g => { g.p('#8a5a44', 'M-24 93C-14 50 -26 30 -58 0L-38 -10L0 24L38 -10L58 0C26 30 14 50 24 93Z'); [[-96, -26, 58], [96, -26, 58], [-54, -92, 60], [54, -92, 60], [0, -40, 86]].forEach(([x, y, r]) => g.c('#ff9dc0', x, y, r)); [[-118, -40], [-66, -122], [-6, -140], [62, -112], [122, -30], [-92, 14], [92, 16]].forEach(([x, y]) => g.p('#ffe3ed', FLOWER(17, 5, 0, x, y))); return [0, -40, 1.25, 1]; }],
    yuki: [
      g => { g.p('#eaf6ff', 'M0 -96C70 -96 104 -40 104 10C104 66 62 93 0 93S-104 66 -104 10C-104 -40 -70 -96 0 -96Z'); g.p('#8fd0ff', 'M-92 -30C-80 -84 -40 -108 0 -108S80 -84 92 -30C50 -52 -50 -52 -92 -30Z'); g.c(W, 0, -112, 18); return [0, 14, 1, 1]; },
      g => { g.m(() => g.l('#8a6240', 9, 'M78 36L138 -4M116 10L134 22')); g.c('#e3f1ff', 0, 40, 92, 58); g.c('#f7fcff', 0, -40, 72, 64); g.p('#e2445c', 'M-66 2C-30 22 30 22 66 2L70 20C30 40 -30 40 -70 20Z'); g.p('#e2445c', 'M34 22L62 18L70 70L42 72Z'); g.p('#4a5bd0', 'M-52 -88H52L42 -140H-42Z'); g.p('#4a5bd0', 'M-74 -92H74V-78H-74Z'); g.c(I, 0, 62, 6); return [0, -40, 1.05, 1]; },
      g => { g.m(() => g.p('#7cc4f7', 'M40 93L160 93L140 10L108 40L112 -50L66 -6Z')); g.p('#bfe5ff', 'M-104 93L-116 0L-70 -66L0 -92L70 -66L116 0L104 93Z'); g.p(W, 'M-70 -66L0 -92L0 -20L-60 10Z', .5); g.p('#ffd91f', 'M-62 -74L-74 -150L-34 -116L0 -164L34 -116L74 -150L62 -74Z'); g.c('#e2445c', 0, -100, 10); return [0, 6, 1.3, 1]; }],
    sakana: [
      g => { g.p('#ff9d3a', 'M66 10L130 -44C122 -6 122 30 130 70Z'); g.p('#ffb648', 'M-104 10C-90 -50 -20 -74 32 -48C66 -32 86 -8 92 10C80 50 40 80 -14 76C-60 74 -96 50 -104 10Z'); g.p('#ff9d3a', 'M-10 -60C10 -104 46 -100 56 -84C46 -70 40 -56 38 -44Z'); g.c('#fff0d0', -20, 58, 44, 12); return [-26, 2, 1]; },
      g => { g.p('#2c8fd6', 'M76 14L152 -50C142 -8 140 20 158 76Z'); g.p('#cdefff', 'M-10 -20C10 -130 90 -140 132 -116C110 -80 70 -30 40 0Z'); g.l('#7cc8ff', 5, 'M8 -24C30 -80 70 -110 116 -112M22 -14C50 -56 84 -80 112 -92'); g.p('#49a9ee', 'M-122 14C-100 -40 -30 -58 30 -42C70 -30 96 -4 102 14C90 48 50 70 -8 68C-66 66 -110 46 -122 14Z'); g.p('#eaf8ff', 'M-116 28C-80 44 30 48 88 36C64 60 30 69 -8 68C-60 66 -100 52 -116 28Z'); return [-40, 0, 1.05]; },
      g => { g.l('#a5dcff', 11, 'M-34 -98C-34 -140 -76 -150 -82 -122M-34 -98C-34 -142 10 -152 16 -122'); g.p('#2f6fc4', 'M110 20C130 -10 130 -50 104 -76C140 -78 156 -56 158 -40C170 -60 184 -62 196 -54C196 -14 176 40 130 62Z'); g.p('#3f86de', 'M-160 20C-156 -60 -90 -98 -20 -94C60 -90 108 -40 140 10C132 66 60 96 -30 93C-110 92 -160 72 -160 20Z'); g.p('#e8f3ff', 'M-158 36C-110 56 -20 58 70 44C40 84 0 94 -40 93C-108 91 -152 76 -158 36Z'); g.l('#a9c8ee', 4, 'M-120 62C-90 70 -50 72 -10 70M-96 78C-66 84 -40 84 -14 82'); g.p('#2f6fc4', 'M20 40C44 60 50 90 36 112C12 104 -8 80 -10 54Z'); return [-66, 0, 1.2, 1]; }],
    hoshi: [
      g => { g.p('#ffcf33', STAR(104, .62)); return [0, 10, 1, 1]; },
      g => { ['#ff8fb4', '#ffb648', '#7fd0ff'].forEach((c, i) => g.l(c, 22, `M0 ${-14 + i * 24}C70 ${-44 + i * 24} 120 ${-60 + i * 22} 168 ${-120 + i * 34}`)); g.p('#ffcf33', STAR(100, .6, -.2, -22, 4)); g.c('#fff0a8', -62, -8, 9, 14, .4); return [-20, 12, 1.1, 1]; },
      g => { g.l('#c9a3ff', 20, 'M-96 -4C-190 -50 -190 -90 -110 -78M96 -14C190 40 186 84 112 66'); g.c('#ffb648', 0, 0, 104); g.p('#ff9a3c', 'M-100 -26C-50 -4 40 -10 98 -36L103 -10C50 16 -46 20 -104 2Z'); g.p('#ffd98a', 'M-90 -54C-50 -44 30 -50 78 -70C40 -112 -50 -114 -90 -54Z'); g.l('#c9a3ff', 20, 'M-156 -62C-120 -10 70 74 156 72'); g.p('#fff', STAR(16, .5, 0, 126, -96)); g.p('#fff', STAR(12, .5, .3, -120, 80)); return [0, 4, 1.25, 1]; }],
    tori: [
      g => { g.p('#fff6e0', 'M0 -112C58 -112 96 -30 96 20C96 68 56 93 0 93S-96 68 -96 20C-96 -30 -58 -112 0 -112Z'); g.l('#d8b98a', 6, 'M-60 -40L-36 -24L-18 -48L4 -26L26 -50'); [[60, 0], [-64, 40], [40, 62]].forEach(([x, y]) => g.c('#ffd37a', x, y, 11)); return [0, 14, 1]; },
      g => { g.m(() => { g.p('#ffc22e', 'M80 0C130 0 140 40 118 58C100 60 84 50 76 40Z'); g.l('#ff8a3a', 9, 'M28 88V112M28 112L12 118M28 112L46 118'); }); g.p('#ffdf4f', 'M0 -92C66 -92 100 -40 100 6C100 62 60 93 0 93S-100 62 -100 6C-100 -40 -66 -92 0 -92Z'); g.l('#ffc22e', 10, 'M0 -90C-6 -118 -26 -120 -32 -112M0 -90C6 -122 26 -126 32 -114'); g.p('#ff8a3a', 'M-18 28L18 28L0 48Z'); return [0, 0, 1.05, 1]; },
      g => { g.m(() => { g.p('#e2445c', 'M50 10C80 -100 150 -120 196 -106C186 -92 188 -84 192 -72C180 -66 178 -52 178 -40C166 -36 160 -20 156 -8C140 -8 128 8 118 24C96 28 76 40 60 50Z'); g.p('#ffb648', 'M54 16C80 -50 116 -70 146 -72C136 -40 100 0 66 36Z'); g.l('#ffb648', 9, 'M26 88V116M26 116L8 122M26 116L46 122'); }); g.p('#ff6a4d', 'M0 -110C60 -110 88 -60 84 0C80 60 50 93 0 93S-80 60 -84 0C-88 -60 -60 -110 0 -110Z'); g.p('#ffe9c0', 'M0 10C40 10 56 34 50 56C42 82 24 92 0 92S-42 82 -50 56C-56 34 -40 10 0 10Z'); g.p('#ffd91f', 'M-6 -104C-40 -130 -36 -160 -14 -168C-14 -150 -4 -142 4 -138C4 -160 20 -172 40 -166C34 -140 26 -120 10 -104Z'); g.p('#ffb648', 'M-18 -24L18 -24L0 2Z'); return [0, -56, 1.15, 1]; }],
    ishi: [
      g => { g.p('#a9adbd', 'M-60 -62L20 -80L82 -40L106 30L78 93H-80L-106 36Z'); g.p('#c6cad8', 'M-60 -62L20 -80L30 -46L-50 -26Z'); return [0, 18, 1]; },
      g => { g.p('#7d8296', 'M-150 93C-156 50 -120 34 -96 46L-84 93ZM150 93C156 40 116 30 94 46L84 93Z'); g.p('#989db2', 'M-90 -70L-20 -112L70 -92L116 -20L110 93H-112L-120 -4Z'); g.p('#b9bed0', 'M-90 -70L-20 -112L70 -92L40 -52L-50 -44Z'); g.l('#7d8296', 6, 'M70 -10L88 16L76 38M-96 30L-80 48'); g.p('#6fbf73', 'M-30 -108C-6 -128 40 -122 62 -94C40 -84 10 -86 -30 -108Z'); return [0, 10, 1.15]; },
      g => { g.m(() => { g.p('#a78bfa', 'M60 93L96 -40L130 -66L152 -30L146 93Z'); g.p('#c9b6ff', 'M96 -40L130 -66L122 93H92Z'); }); g.p('#8f6df2', 'M-88 93L-82 -70L0 -164L82 -70L88 93Z'); g.p('#b9a2ff', 'M-82 -70L0 -164L-10 -60L-30 93H-88Z'); g.p('#dccfff', 'M0 -164L82 -70L-10 -60Z'); g.p(W, STAR(15, .4, 0, 112, -104)); g.p(W, STAR(11, .4, 0, -118, -88)); return [0, 14, 1.25, 1]; }],
    yama: [
      g => { g.p('#9b78ee', YAMA); g.in(YAMA, () => g.p(W, SNOW)); return [0, 28, 1]; },
      g => { const d = 'M-14 -140C-4 -158 14 -156 24 -138L74 -40L92 -62C98 -70 108 -68 112 -58L158 58C164 80 152 93 132 93H-122C-146 93 -154 76 -144 56L-88 -40C-82 -50 -72 -50 -66 -42L-60 -34Z'; g.p('#7c5fd6', d); g.in(d, () => { g.p(W, 'M-60 -170H70V-78L44 -92L24 -66L4 -92L-20 -66L-40 -90Z'); g.p(W, 'M60 -80H160V-26L132 -18L112 -34L94 -14L78 -36Z'); }); return [0, 24, 1.15, 1]; },
      g => { g.c('#ffcf4a', 0, -96, 74); for (let i = 0; i < 9; i++) { const a = Math.PI * (1 + i / 8); g.l('#ffb648', 10, `M${Math.cos(a) * 90} ${-96 + Math.sin(a) * 90}L${Math.cos(a) * 114} ${-96 + Math.sin(a) * 114}`); } const d = 'M-34 -80C-18 -106 18 -106 34 -80L160 56C176 78 166 93 140 93H-140C-166 93 -176 78 -160 56Z'; g.p('#e0566f', d); g.in(d, () => g.p('#fff1e0', 'M-160 -130H160V-40L84 -26L56 -44L28 -20L0 -44L-30 -18L-56 -42L-84 -24L-160 -40Z')); g.m(() => { g.c(W, 124, 82, 42, 16); g.c(W, 96, 74, 26, 16); }); return [0, 24, 1.3, 1]; }],
    hi: [
      g => { g.p('#ff7a45', 'M10 -124C16 -80 88 -50 88 20C88 68 50 93 0 93S-88 68 -88 20C-88 -14 -66 -36 -56 -60C-40 -44 -30 -40 -22 -40C-24 -74 -16 -104 10 -124Z'); g.p('#ffcf4a', 'M4 -40C16 -14 54 0 54 42C54 74 30 90 0 90S-54 74 -54 42C-54 8 -14 -4 4 -40Z'); return [0, 36, 1]; },
      g => { g.l('#8a5a44', 24, 'M-96 88L92 62M96 88L-92 62'); g.p('#f0503c', 'M0 -146C10 -96 70 -84 74 -30C88 -40 92 -56 92 -72C120 -30 116 72 0 74C-116 72 -120 -30 -88 -78C-86 -58 -78 -46 -66 -36C-62 -84 -20 -100 0 -146Z'); g.p('#ff9d3a', 'M0 -84C8 -52 54 -40 56 8C58 48 30 66 0 66S-58 48 -56 8C-54 -30 -12 -46 0 -84Z'); g.p('#ffe27a', 'M0 -26C8 -8 32 4 32 30C32 52 18 62 0 62S-32 52 -32 30C-32 4 -8 -8 0 -26Z'); return [0, 22, 1.1, 1]; },
      g => { g.p('#5a4a78', 'M-104 30H104L74 78H-74ZM-22 78H22L36 106H-36Z'); g.p('#e2342e', 'M0 -176C14 -128 60 -124 66 -76C88 -88 100 -110 98 -132C150 -86 150 30 90 40H-90C-150 30 -150 -86 -98 -132C-100 -110 -88 -88 -66 -76C-60 -124 -14 -128 0 -176Z'); g.p('#ff8a2e', 'M0 -118C10 -84 74 -64 78 -10C80 26 40 38 0 38S-80 26 -78 -10C-74 -64 -10 -84 0 -118Z'); g.p('#ffe27a', 'M0 -56C10 -34 46 -20 46 8C46 30 24 38 0 38S-46 30 -46 8C-46 -20 -10 -34 0 -56Z'); g.p('#ffd91f', 'M-112 24H112V40H-112Z'); return [0, -10, 1.25, 1]; }],
    leaf: [
      g => { g.p('#1f9e5c', SPROUT); g.p('#35c27a', LEAF); return [0, 6, 1]; },
      g => { g.p('#a8744a', 'M-34 93C-28 60 -30 40 -34 10H34C30 40 28 60 34 93Z'); g.c('#22a35f', -56, -14, 56); g.c('#22a35f', 56, -14, 56); g.c('#35c27a', 0, -56, 76); g.c('#35c27a', 0, -4, 70, 52); g.c('#8fe0ac', -30, -98, 16, 10, -.5); return [0, -14, 1.1, 1]; },
      g => { g.m(() => g.p('#a8744a', 'M30 93C60 92 76 80 96 93ZM60 -6L128 -34L134 -18L70 14Z')); g.p('#a8744a', 'M-62 93C-50 50 -56 20 -64 -20H64C56 20 50 50 62 93Z'); [[-110, -56, 50], [110, -56, 50], [-66, -106, 60], [66, -106, 60], [0, -124, 62], [0, -66, 84]].forEach(([x, y, r], i) => g.c(i < 2 ? '#1c8a50' : i < 5 ? '#22a35f' : '#35c27a', x, y, r)); [[-86, -110], [72, -128], [112, -50], [-118, -46], [6, -146]].forEach(([x, y]) => g.c('#ff5d5d', x, y, 12)); g.p('#f6ead6', 'M-40 38C-20 28 20 28 40 38C36 70 14 86 0 90C-14 86 -36 70 -40 38Z'); return [0, -52, 1.25, 1]; }],
    tsuki: [
      g => { g.p('#ffe066', 'M44 -104C-20 -110 -92 -64 -92 4C-92 66 -40 100 30 90C62 84 86 68 98 46C40 60 -4 40 -6 -8C-8 -52 14 -84 44 -104Z'); return [-44, 10, .9]; },
      g => { g.c('#4a4f8f', 0, 0, 98); g.p('#ffe066', 'M0 -98A98 98 0 0 0 0 98C20 60 20 -60 0 -98Z'); g.c('#f3c63a', -58, -46, 13); g.c('#f3c63a', -62, 48, 9); g.p(W, STAR(13, .45, 0, 54, -40)); g.p(W, STAR(9, .45, .3, 40, 50)); return [-6, 6, 1.05, 1]; },
      g => { g.c('rgba(255,240,170,.35)', 0, -4, 146); g.c('#ffe88a', 0, -4, 116); [[-60, -62, 20], [66, -50, 14], [72, 44, 20], [-70, 46, 13]].forEach(([x, y, r]) => g.c('#f3cf55', x, y, r)); g.m(() => { g.p('#fff', 'M34 -104C24 -170 52 -190 66 -178C80 -164 74 -126 60 -96Z'); g.p('#ffb3cd', 'M44 -108C40 -150 54 -168 60 -160C66 -150 62 -124 54 -104Z'); }); return [0, 2, 1.3, 1]; }],
    kami: [
      g => { g.p('#ffd91f', 'M-20 -110L60 -96L30 -44L92 -40L-10 93L4 24L-72 28Z'); return [2, -14, .95]; },
      g => { g.m(() => g.p('#ffae2e', 'M66 -20L120 -58L108 -22L150 -20L88 40L96 8Z')); g.p('#ffd91f', 'M-64 -112L36 -136L22 -84L98 -90L56 -18L102 -12L-20 112L2 40L-88 44L-52 -20L-98 -16Z'); g.p('#fff3a0', 'M-40 -96L6 -108L-14 -58L-62 -40Z'); return [4, -18, 1.15]; },
      g => { g.p('#ffd91f', 'M-76 40L-20 40L-44 84L-8 84L-92 164L-74 108L-112 108ZM34 40L92 40L72 78L112 78L24 156L42 104L4 104Z'); g.p('#5d5a9e', 'M-110 62C-172 58 -166 -8 -120 -14C-134 -84 -52 -112 -26 -76C2 -126 96 -106 92 -44C152 -56 172 56 112 62Z'); g.p('#8480c9', 'M-94 46C-140 42 -134 0 -100 -4C-106 -56 -50 -78 -22 -46C4 -84 72 -70 72 -20C122 -28 132 42 94 46Z'); g.m(() => g.p('#ffd91f', 'M44 -86L64 -140L72 -118L96 -132L76 -78Z')); return [0, 0, 1.3]; }],
    mushi: [
      g => { g.c('#5fb84a', 74, 60, 40, 33); g.c('#7ccf5c', 34, 56, 46, 38); g.l('#3b7a34', 6, 'M-50 -60C-56 -92 -76 -98 -84 -92M-22 -62C-20 -96 -2 -102 6 -94'); g.c('#93de6c', -34, 12, 72, 78); g.c('#ffcf4a', 74, 44, 7); return [-36, 10, .95, 1]; },
      g => { g.l('#8a6240', 12, 'M-90 -132H90'); g.l('#d8c9a0', 5, 'M0 -130V-96'); g.p('#b7cf6a', 'M0 -104C50 -104 82 -60 76 -10C72 40 30 93 0 100C-30 93 -72 40 -76 -10C-82 -60 -50 -104 0 -104Z'); g.l('#8fab48', 7, 'M-62 28C-20 48 20 48 62 28M-48 56C-16 72 16 72 48 56M-72 -44C-30 -66 30 -66 72 -44'); return [0, -8, 1.05]; },
      g => { g.m(() => { g.p('#2f6fe4', 'M16 -16C40 -120 130 -150 170 -112C190 -70 140 -6 20 6Z'); g.p('#35a7f5', 'M18 6C90 -4 142 30 126 76C104 110 40 90 14 40Z'); g.p('#ffd91f', 'M64 -44C84 -84 122 -100 142 -88C146 -62 110 -34 64 -44Z'); g.c('#fff', 92, 52, 15); g.l(I, 5, 'M12 -62C20 -108 44 -120 52 -112'); }); g.p('#3b3f66', 'M0 -70C34 -70 42 -40 38 -14C30 40 16 90 0 100C-16 90 -30 40 -38 -14C-42 -40 -34 -70 0 -70Z'); g.c('#ffe9c0', 0, -28, 36, 30); return [0, -36, 1.05, 1]; }],
    ryu: [
      g => { g.p('#ffe27a', 'M-56 -80L-70 -126L-28 -96ZM56 -80L70 -126L28 -96Z'); g.p('#2fb8a0', 'M60 60C110 70 140 40 128 6C160 40 150 96 76 93Z'); g.p('#45d0b4', 'M0 -98C64 -98 98 -50 98 4C98 62 60 93 0 93S-98 62 -98 4C-98 -50 -64 -98 0 -98Z'); g.p('#e9fbd0', 'M0 34C32 34 48 52 44 70C36 88 18 93 0 93S-36 88 -44 70C-48 52 -32 34 0 34Z'); return [0, -2, 1, 1]; },
      g => { g.m(() => { g.p('#1f9c8a', 'M58 -6C80 -90 134 -112 172 -96C160 -78 162 -60 166 -44C146 -46 136 -32 134 -14C112 -20 98 -4 92 18Z'); g.p('#ffe27a', 'M30 -92C32 -124 50 -140 72 -144C66 -122 64 -102 58 -78Z'); }); g.p('#1f9c8a', 'M50 70C110 90 150 60 142 20L166 6L168 40C166 96 110 112 40 93Z'); g.p('#45d0b4', 'M0 -104C62 -104 92 -56 88 0C86 60 56 93 0 93S-86 60 -88 0C-92 -56 -62 -104 0 -104Z'); g.p('#e9fbd0', 'M0 30C34 30 50 50 46 70C38 88 18 93 0 93S-38 88 -46 70C-50 50 -34 30 0 30Z'); g.l('#a5dcae', 5, 'M-34 56C-12 64 12 64 34 56M-28 74C-10 80 10 80 28 74'); return [0, -20, 1.15, 1]; },
      g => { g.l('#1f9c8a', 60, 'M10 60C120 90 170 20 110 -30C70 -66 90 -120 140 -128'); g.l('#45d0b4', 40, 'M10 60C120 90 170 20 110 -30C70 -66 90 -120 140 -128'); g.p('#ffd91f', 'M126 -160L170 -166L156 -138L186 -122L148 -104Z'); g.m(() => { g.p('#ffd91f', 'M26 -84C24 -132 56 -160 92 -166C84 -150 88 -140 98 -134C78 -126 66 -104 58 -70Z'); g.l('#ffe9a8', 7, 'M50 30C90 26 100 60 130 54'); }); g.p('#ffe9a8', 'M-104 -20C-128 -40 -120 -60 -130 -76C-90 -76 -80 -90 -60 -94C-20 -110 20 -110 60 -94C80 -90 90 -76 130 -76C120 -60 128 -40 104 -20C116 10 100 30 104 50C70 60 50 93 0 93S-70 60 -104 50C-100 30 -116 10 -104 -20Z'); g.p('#45d0b4', 'M0 -88C58 -88 82 -46 78 -2C74 56 46 84 0 84S-74 56 -78 -2C-82 -46 -58 -88 0 -88Z'); g.c('#e9fbd0', 0, 48, 44, 28); g.c(I, -12, 38, 4); g.c(I, 12, 38, 4); return [0, -10, 1.3, 1]; }],
    kinoko: [
      g => { g.p('#fff0d6', 'M-46 0H46C50 40 60 60 54 80C40 96 -40 96 -54 80C-60 60 -50 40 -46 0Z'); g.p('#e8604c', 'M0 -104C66 -104 104 -56 104 -14C104 8 60 14 0 14S-104 8 -104 -14C-104 -56 -66 -104 0 -104Z'); g.c(W, -46, -50, 15); g.c(W, 26, -70, 18); g.c(W, 62, -20, 11); return [0, 42, .85, 1]; },
      g => { g.p('#fff0d6', 'M-52 -10H52C54 40 70 66 62 84C44 98 -44 98 -62 84C-70 66 -54 40 -52 -10Z'); g.p('#c9584c', 'M-150 6C-140 -20 140 -20 150 6C130 26 -130 26 -150 6Z'); g.p('#e8604c', 'M0 -120C80 -120 150 -50 152 2C130 -14 -130 -14 -152 2C-150 -50 -80 -120 0 -120Z'); g.c(W, -80, -48, 17); g.c(W, -14, -82, 21); g.c(W, 60, -60, 15); g.c(W, 104, -26, 11); return [0, 44, 1.05, 1]; },
      g => { const one = (x, y, s, a, b) => { g.p('#fff0d6', `M${x - 22 * s} ${y}H${x + 22 * s}L${x + 28 * s} 93H${x - 28 * s}Z`); g.p(a, `M${x} ${y - 70 * s}C${x + 50 * s} ${y - 70 * s} ${x + 74 * s} ${y - 30 * s} ${x + 72 * s} ${y}C${x + 40 * s} ${y + 12 * s} ${x - 40 * s} ${y + 12 * s} ${x - 72 * s} ${y}C${x - 74 * s} ${y - 30 * s} ${x - 50 * s} ${y - 70 * s} ${x} ${y - 70 * s}Z`); g.c(b, x - 22 * s, y - 34 * s, 11 * s); g.c(b, x + 26 * s, y - 28 * s, 8 * s); }; one(-112, 24, .85, '#7a5fd0', '#ffe27a'); one(116, 34, .8, '#35a77f', W); one(-60, -74, .8, '#ffb648', W); one(66, -66, .75, '#ff86b0', W); g.p('#fff0d6', 'M-60 -6H60C62 40 78 66 72 84C50 100 -50 100 -72 84C-78 66 -62 40 -60 -6Z'); g.p('#e8604c', 'M0 -112C78 -112 122 -56 122 -10C122 14 70 20 0 20S-122 14 -122 -10C-122 -56 -78 -112 0 -112Z'); g.c(W, -58, -48, 18); g.c(W, 22, -74, 22); g.c(W, 78, -22, 13); return [0, 50, 1.15, 1]; }],
  };
  const DROP = 'M26 -124C30 -84 104 -44 104 18C104 68 62 93 0 93C-62 93 -104 68 -104 18C-104 -44 -22 -62 26 -124Z', LEAF = 'M-38 -78H38C82 -78 100 -58 100 -18V32C100 76 80 93 38 93H-38C-80 93 -100 76 -100 32V-18C-100 -58 -82 -78 -38 -78Z', YAMA = 'M-34 -88C-18 -118 18 -118 34 -88L108 42C124 72 106 93 74 93H-74C-106 93 -124 72 -108 42Z', SPROUT = 'M0 -72C-8 -112 -46 -126 -70 -112C-62 -82 -32 -70 0 -72C10 -106 40 -122 66 -110C60 -80 30 -68 0 -72Z', SNOW = 'M-140 -130H140V-36L62 -36Q46 -14 28 -34Q12 -52 -4 -30Q-22 -8 -40 -34L-62 -36H-140Z';
  function FLOWER(r, a, rot = 0, x = 0, y = 0) { let s = ''; for (let i = 0; i < 100; i++) { const q = i / 100 * 6.2832, d = ((q / 6.2832 * 5 + .5) % 1 - .5) / 5 * 6.2832, R = r + a * Math.cos(5 * q) - a * .8 * Math.exp(-((d / .1) ** 2)); s += `${i ? 'L' : 'M'}${(x + R * Math.sin(q + rot)).toFixed(1)} ${(y + 2 - R * Math.cos(q + rot)).toFixed(1)}`; } return s + 'Z'; }
  /* 角の丸い星 */
  function STAR(r, k, rot = 0, x = 0, y = 0) { const P = Array.from({ length: 10 }, (_, i) => { const a = rot + i * Math.PI / 5, q = i % 2 ? r * k : r * 1.12; return [x + Math.sin(a) * q, y - Math.cos(a) * q]; }), mid = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], f = p => p.map(v => v.toFixed(1)).join(' '); return P.map((p, i) => { const a = P[(i + 9) % 10], b = P[(i + 1) % 10], t = i % 2 ? .2 : .32; return `${i ? 'L' : 'M'}${f(mid(p, a, t))}Q${f(p)} ${f(mid(p, b, t))}`; }).join('') + 'Z'; }
  const cache = new Map(), P2 = d => { let p = cache.get(d); if (!p) cache.set(d, p = new Path2D(d)); return p; };
  /* きらきら：同じ形のまま、色の輪を回す（Safari では canvas の filter が使えないので、色を計算する） */
  const turned = new Map(); function turn(c, deg) { if (!deg || c[0] !== '#') return c; const k = c + deg; if (turned.has(k)) return turned.get(k); const h = c.length === 4 ? c.replace(/([^#])/g, '$1$1') : c, [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m, L = (M + m) / 2; let H = d ? M === r ? (g - b) / d % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4 : 0; const s = d ? d / (1 - Math.abs(2 * L - 1)) : 0, o = L > .97 || L < .12 ? c : `hsl(${Math.round(H * 60 + deg + 360) % 360} ${Math.round(s * 100)}% ${Math.round(L * 100)}%)`; turned.set(k, o); return o; }
  const SHIFT = { drop: 65, kumo: 0, saku: -70, yuki: 110, sakana: 150, hoshi: 170, tori: 200, ishi: 90, yama: 160, hi: 210, leaf: -75, tsuki: 150, kami: 60, mushi: 170, ryu: 175, kinoko: 215 }, SIZE = [.8, .84, .8, .8];
  const HUE = { drop: 205, kumo: 320, saku: 335, yuki: 190, sakana: 225, hoshi: 52, tori: 38, ishi: 255, yama: 262, hi: 14, leaf: 145, tsuki: 60, kami: 285, mushi: 95, ryu: 168, kinoko: 6 };
  /* くらいの かざり。後ろ（にじ・星空・つばさ）と 前（かんむり） */
  function aura(c, x, y, r, f, t) {
    c.save(); c.translate(x, y); c.lineCap = 'round'; if (f === 8) { c.rotate(t * .3); c.fillStyle = 'rgba(255,217,31,.5)'; for (let i = 0; i < 10; i++) { c.rotate(.6283); c.beginPath(); c.moveTo(-r * .1, 0); c.lineTo(r * .1, 0); c.lineTo(r * .26, -r * 1.55); c.lineTo(-r * .26, -r * 1.55); c.fill(); } c.rotate(-t * .3); }
    if (f === 4 || f === 8) ['#ff5d5d', '#ffb400', '#ffe95c', '#4fd08a', '#4aa8ff', '#a06be8'].forEach((v, i) => { c.strokeStyle = v; c.lineWidth = r * .1; c.beginPath(); c.arc(0, r * .35, r * (1.45 - i * .1), Math.PI, 0); c.stroke(); });
    if (f === 5) { c.fillStyle = 'rgba(28,30,92,.78)'; c.beginPath(); c.arc(0, 0, r * 1.32, 0, 7); c.fill(); for (let i = 0; i < 14; i++) { const a = i * 2.4 + t * .12, q = r * (.75 + i * .618 % .5); c.fillStyle = i % 3 ? '#fff' : '#ffe95c'; c.beginPath(); c.arc(Math.cos(a) * q, Math.sin(a) * q, r * (.025 + .025 * (1 + Math.sin(t * 3 + i))), 0, 7); c.fill(); } }
    if (f === 7 || f === 8) { const w = Math.sin(t * 5) * .14; for (const s of [-1, 1]) { c.save(); c.scale(s, 1); c.rotate(w); c.fillStyle = '#fff'; c.strokeStyle = '#bcd6ff'; c.lineWidth = r * .03; for (const [a, l] of [[-.75, 1.62], [-.4, 1.5], [-.05, 1.28]]) { c.save(); c.rotate(a); c.beginPath(); c.ellipse(r * l * .55, 0, r * l * .48, r * .2, 0, 0, 7); c.fill(); c.stroke(); c.restore(); } c.restore(); } } c.restore();
  }
  function crown(c, x, y, r, f, t) { if (f !== 6 && f !== 8) return; c.save(); c.translate(x, y - r * 1.02 + Math.sin(t * 2.2) * r * .04); c.lineJoin = 'round'; c.fillStyle = '#ffd91f'; c.strokeStyle = '#c98a00'; c.lineWidth = r * .05; c.beginPath(); [[-.42, .2], [-.5, -.28], [-.22, -.04], [0, -.42], [.22, -.04], [.5, -.28], [.42, .2]].forEach(([a, b]) => c.lineTo(a * r, b * r)); c.closePath(); c.fill(); c.stroke(); for (const [a, v] of [[-.22, '#ff5d5d'], [0, '#4aa8ff'], [.22, '#4fd08a']]) { c.fillStyle = v; c.beginPath(); c.arc(a * r, r * .08, r * .06, 0, 7); c.fill(); } c.restore(); }
  class Body extends F.Body {
    constructor(id, f = 0, rest = 'n') { super('sun', rest); this.id = id; this.f = f; }
    /* o：flat＝影絵の色、eyes＝目の倍率、rot、spin＝横に回った向き（-1〜1） */
    draw(c, x, y, r, o = {}) { const f = this.f, fx = f > 3 && !o.flat, T = this.t; if (fx) aura(c, x, y, r, f, T); this.paint(c, x, y, r, o); if (fx) crown(c, x, y, r, f, T); const two = info(this.id).two; if (two) { const b = this.kid || (this.kid = new Body(two[1])), q = r * .36; b.paint(c, x + r * (f === 6 || f === 8 ? .72 : .5), y - r * (f > 1 ? .98 : .9) + this.sq[0] * r * .1, q, { flat: o.flat, eyes: 1.5, even: true }); } }
    paint(c, x, y, r, o = {}) {
      const k = r / 110 * SIZE[Math.min(3, this.f)] * (o.even ? 1 : [.92, 1, 1.12, 1.12][Math.min(3, this.f)]), q = Math.max(-2.2, Math.min(2.2, this.sq[0])), two = info(this.id).two, art = two ? two[0] : this.id, kira = this.f >= 3 && !o.flat, deg = (two ? Math.round(HUE[two[1]] - HUE[two[0]] || 60) : 0) + (this.f >= 3 ? SHIFT[art] + (this.f - 3) * 47 : 0), pale = two ? `hsl(${HUE[two[1]] + (this.f > 2 ? (this.f - 2) * 47 : 0)},90%,86%)` : this.f > 3 && art === 'kumo' ? `hsl(${(this.f - 3) * 60},95%,86%)` : this.f === 3 && art === 'kumo' ? '#fff0a0' : W; c.save(); c.translate(x, y); if (kira) { const g = c.createRadialGradient(0, 0, r * .3, 0, 0, r * 1.5); g.addColorStop(0, 'rgba(255,244,170,.75)'); g.addColorStop(1, 'rgba(255,244,170,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r * 1.5, 0, 7); c.fill(); }
      if (o.rot) c.rotate(o.rot); c.scale(k * (o.spin === undefined ? 1 : Math.abs(o.spin) < .05 ? .05 : o.spin), k); c.translate(0, 90); c.transform(1, 0, Math.tan(this.lean[0] * Math.PI / 180), 1, 0, 0); c.scale(1 + q * .16, 1 - q * .2); c.translate(0, -90); c.lineCap = c.lineJoin = 'round';
      const col = v => o.flat || (v === W ? pale : turn(v, deg)), g = { p: (v, d, a) => { if (a && o.flat) return; c.fillStyle = col(v); if (a) c.globalAlpha = a; c.fill(P2(d)); if (a) c.globalAlpha = 1; }, c: (v, X, Y, a, b = a, R = 0) => { if (o.flat && v.startsWith('rgba')) return; c.fillStyle = col(v); c.beginPath(); c.ellipse(X, Y, a, b, R, 0, 7); c.fill(); }, l: (v, w, d) => { c.strokeStyle = col(v); c.lineWidth = w; c.stroke(P2(d)); }, m: f => { f(); c.save(); c.scale(-1, 1); f(); c.restore(); }, in: (d, f) => { if (o.flat) return; c.save(); c.clip(P2(d)); f(); c.restore(); } };
      const [ex, ey, es, cheek] = ART[art][Math.min(2, this.f)](g);
      if (!o.flat) { c.translate(ex, ey - 6); const s = es * (o.eyes || 1); if (cheek) { c.fillStyle = 'rgba(226,44,104,.3)'; for (const d of [-1, 1]) { c.beginPath(); c.ellipse(d * 42 * s, 26 * s, 11 * s, 7 * s, 0, 0, 7); c.fill(); } } this.eyes(c, s, 0); }
      c.restore(); if (kira) { c.save(); c.fillStyle = '#fff8c8'; for (let i = 0; i < 4; i++) { const a = this.t * .7 + i * 1.571, w = .5 + .5 * Math.sin(this.t * 3 + i * 2), R = r * (1.02 + .1 * (i % 2)); c.save(); c.translate(x + Math.cos(a) * R, y + Math.sin(a) * R * .86); const s = r * .13 * (.4 + w); c.beginPath(); for (let j = 0; j < 8; j++) { const b = j * Math.PI / 4, Q = j % 2 ? s * .3 : s; c.lineTo(Math.cos(b) * Q, Math.sin(b) * Q); } c.fill(); c.restore(); } c.restore(); }
    }
  }
  /* もやもや：まよった問題の数だけ、小さく重なる灰色の雲 */
  function moya(c, x, y, r, t, eye) { c.save(); c.translate(x, y + Math.sin(t * 1.4) * r * .06); c.scale(r / 110, r / 110); c.fillStyle = '#b9bdd6'; c.fill(P2('M-70 74C-124 72 -122 12 -84 4C-92 -48 -34 -76 -6 -44C24 -80 90 -60 84 -8C126 4 120 72 74 74Z')); c.strokeStyle = '#8287ad'; c.lineWidth = 9; c.lineCap = 'round'; c.stroke(P2('M-50 -14C-36 -34 -8 -22 -18 -4M30 -30C50 -40 66 -18 48 -8')); eye.eyes(c, 1.15, 0); c.restore(); }
  return { RANK, info, isBase, dex, seeds, adults, pairs, born, ALL, IDS, PLACE, UP, TOP, ART, cost, floor, lvOf, form, fresh, feed, heart, got, next, waiting, ahead, nearest, name, swap, fog, due, clear, keyOf, GAP, CAP, Body, moya };
})();
if (typeof module !== 'undefined') module.exports = Nakama;
