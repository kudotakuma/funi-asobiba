/* なかま の見せ方：入口や問題の横に立つ姿、なかまの部屋、会った時と姿が変わる時の場面。決まりと絵は nakama.js */
'use strict';
const Mori = (() => {
  const N = Nakama, look = new Map(), el = (cls, html = '', tag = 'div') => { const e = document.createElement(tag); e.className = cls; if (typeof html === 'string') e.innerHTML = html; else e.append(...[].concat(html)); return e; };
  const body = id => { let b = look.get(id); if (!b) look.set(id, b = new N.Body(id)); b.f = keep.mon.own[id] ? keep.mon.own[id].f : 0; return b; }, team = () => keep.mon.party.map(body), lv = id => N.lvOf(keep.mon.own[id].x), nm = id => N.name(id, keep.mon.own[id].f);
  let pops = [], F = null, live = [];

  /* 育つ：連れている子が、解くたびに その場で跳ねる */
  function gain(spots, n) { for (const g of N.feed(keep.mon, spots, n)) { pops.push(g); body(g.id).face('j', 1.4).kick(g.up ? -16 : -9); } if (pops.some(g => g.up)) setTimeout(() => Sound.fx.star(4), 260); }
  const say = (id, x, y, fx = true) => { const g = pops.find(p => p.id === id); if (!g) return; pops = pops.filter(p => p !== g); Scene.word(x, y, g.up ? `Lv ${g.lv}！` : '+' + g.n, g.up ? 24 : 18, g.up ? '#ffd91f' : '#fff'); if (g.up) Scene.burst(x, y + 20, '#ffd91f', 9, 170, 7); };
  /* 問題の横（下のすみ） */
  function along(c, dt) { const wide = W > H * 1.05, r = wide ? 27 : 20, X = wide ? [48, 118, W - 52] : [32, 84, W - 36]; team().forEach((b, i) => { b.step(dt); const y = H - r - 10; b.draw(c, X[i], y, b.f > 1 ? r * .82 : r, { eyes: 1.25 }); say(b.id, Math.max(42, Math.min(W - 42, X[i])), y - r - 14 - (i === 1 ? 26 : 0)); }); }
  function beside(c, x, y, R, dt, win) { const tight = x < R * 2.5, X = tight ? [-1.12, 1.3] : [-1.45, 1.42, -2.02]; team().forEach((b, i) => { b.step(dt); if (win && Math.random() < dt * .8) b.kick(-9); const xx = tight && i > 1 ? 27 : x + X[i] * R, r = tight ? 23 : R * (i > 1 ? .25 : .32), yy = y + (i > 1 ? R * .12 : 0) - (win ? Math.abs(Math.sin(t * 4 + i)) * R * .1 : 0); b.draw(c, xx, yy, r, { eyes: 1.2 }); Scene.text(c, 'Lv ' + lv(b.id).lv, xx, yy - r * 1.75, Math.max(13, R * .13), '#fff'); say(b.id, Math.max(40, xx), yy - r * 2.6 - (i > 1 ? 24 : 0)); }); }
  function home(c, x, line, R, dt) { pops = []; const X = [-1.5, 1.28, -2.08], small = W < 700; team().forEach((b, i) => { b.step(dt); if (Math.random() < dt * .25) b.face('j', .9).kick(-10); const r = R * (i > 1 ? .24 : .3); b.draw(c, small ? x + X[i] * R : x + [-1.6, 1.4, .82][i] * R, line - r * .55 + (i > 1 ? r * .2 : 0) - Math.max(0, Math.sin(t * 2.2 + i * 2)) * 4, r, { eyes: 1.2 }); }); }

  /* 絵の札。live に入れた物だけ毎回描き直す */
  function chip(id, f, o = {}) { const v = el('nk-mc', '', 'canvas'), b = new N.Body(id, f); v.width = v.height = o.px || 180; v.b = b; v.o = o; v.draw = () => { const c = v.getContext('2d'), k = v.width / 180; c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, 180, 180); b.draw(c, 90, 100, 58, { flat: o.flat, eyes: 1.1 }); }; v.draw(); if (o.live) live.push(v); return v; }
  function funi() { const v = el('nk-mc', '', 'canvas'), b = new Funi.Body('sun', 'n'); v.width = v.height = 180; v.b = b; v.draw = () => { const c = v.getContext('2d'); c.clearRect(0, 0, 180, 180); b.draw(c, 90, 98, 60, { eyes: 1.1 }); }; v.draw(); live.push(v); return v; }
  /* おかわりで もらった たね は、石40こ分として足す */
  const stones = () => Object.values(keep.brain).reduce((a, b) => a + (b.n || 0), 0) + Okawari.seeds(keep) * 40, title = (id, f) => (f > 2 ? N.RANK[f] + 'の ' : '') + N.name(id, f);
  const btn = (cls, html, f) => { const b = el(cls, html, 'button'); b.addEventListener('click', e => { Sound.wake(); Sound.fx.tap(); buzz(8); f(e); }); return b; };
  const bar = id => { const l = lv(id); return `<i class="nk-mb" style="--p:${Math.round(l.part * 100)}%"></i>`; }, far = id => { const a = N.ALL[id], n = a.need - N.got(keep.mon, id, keep.days); return a.at === 'asa' ? `あと ${n}回` : `あと ${n}`; }, soon = id => !N.IDS.some(k => k !== id && !keep.mon.own[k] && N.ALL[k].at === N.ALL[id].at && N.ALL[k].need < N.ALL[id].need);
  /* シールちょう：もらった物と、つぎに もらえる 1まい。絵は えいごの絵と同じ物 */
  function seal(i, off) { const s = Okawari.seal(i), b = el('seal e' + s.edge + (off ? ' off' : ''), Asobi.ic(s.pic), 'span'); b.setAttribute('role', 'img'); b.setAttribute('aria-label', 'シール ' + s.pic); return b; }
  function album() { const n = Okawari.seals(keep), g = el('nk-seals', Array.from({ length: n }, (_, i) => { const b = el('nk-sl', [seal(i), el('', Okawari.seal(i).pic, 'small')]); return b; })); g.append(el('nk-sl next', [seal(n, true), el('', 'つぎ', 'small')])); return g; }
  /* おかわりの特典の絵 */
  function gift(k) { if (k === 2) return el('gift', [seal(Okawari.seals(keep))]); if (k === 1) return el('gift', '<svg viewBox="0 0 48 48" fill="none" stroke="#14171a" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M24 44q-15-2-13-17 2-11 13-15 11 4 13 15 2 15-13 17z" fill="#e0a868"/><path d="M24 12q-1-6 3-9 6-1 8 3-4 6-11 6zM18 27q1-6 5-8" fill="#8fdcb0"/></svg>'); const id = keep.mon.party[0]; return el('gift', [id ? chip(id, keep.mon.own[id].f, { px: 120 }) : funi(), el('', '×2', 'b')]); }
  function paint() {
    live = []; const m = keep.mon, own = N.IDS.filter(id => m.own[id]).length; const dex = N.dex(m), S = N.seeds(m, stones()), P = N.pairs(m), kids = Object.keys(m.own).filter(id => !N.isBase(id)).reverse(); $('#moncount').textContent = `ずかん ${dex}しゅるい`;
    const row = el('nk-team', [el('nk-nme', [funi(), el('nk-nnm', 'Funi')]), ...[0, 1, 2].map(i => { const id = m.party[i]; if (!id) return el('nk-nslot', '<span>あいてるよ</span>'); const b = btn('nk-nslot nk-has', '', () => open(id)); b.append(chip(id, m.own[id].f, { live: true }), el('nk-nnm', nm(id)), el('nk-nlv', `Lv ${lv(id).lv}${bar(id)}`)); return b; })]);
    const cell = id => { const o = m.own[id], a = N.info(id), b = btn('nk-mt' + (o ? m.party.includes(id) ? ' nk-incl' : '' : ' nk-hid'), '', () => open(id)); b.dataset.id = id; b.append(chip(id, o ? o.f : 0, { flat: o ? '' : '#8d93b8', px: 120 }), el('nk-nnm', o ? nm(id) : N.PLACE[a.at]), el('nk-nlv', o ? `Lv ${lv(id).lv}` : soon(id) ? `♥ ${far(id)}` : '？？？')); return b; };
    const can = S > 0 && P.length, seed = btn('nk-seed' + (can ? ' on' : ''), `<b>${N.adults(m).length < 2 ? 'ふたりの こ' : can ? 'あたらしい子が 生まれるよ！' : P.length ? 'つぎの たねまで' : 'ふたりの こ'}</b><span>${N.adults(m).length < 2 ? (S > 0 ? `たね ${S}こ もってるよ。` : '') + 'Lv 9の 子が 2人 そろうと、新しい子が 生まれる' : can ? `たね ${S}こ・ふたりを えらぼう` : P.length ? `石 あと ${40 - stones() % 40}こ` : 'もっと 育てると、くみあわせが ふえる'}</span>`, () => can && mate());
    const more = 10 - dex % 10, grid = el('nk-room', [seed, el('nk-nhd', `はじめの なかま ${own}／${N.IDS.length}`), el('nk-ngrid', N.IDS.map(cell)), el('nk-nhd', `シールちょう ${Okawari.seals(keep)}まい`), album(), ...kids.length ? [el('nk-nhd', `ふたりの こ ${kids.length}`), el('nk-ngrid', kids.map(cell))] : [], el('nk-nft', `ずかんが あと ${more}しゅるい ふえると、たねを 1こ もらえる`)]);
    $('#monin').replaceChildren(el('nk-tbox', [el('nk-nhd', 'つれていく なかま'), row]), grid); $('#card').hidden = true;
  }
  /* ふたりを えらぶ。まだ生まれていない組だけ えらべる */
  function mate(a) {
    const m = keep.mon, P = N.pairs(m), box = $('#card'), pick = a ? N.IDS.filter(b => P.includes(a + '+' + b)) : N.adults(m).filter(x => P.some(p => p.startsWith(x + '+'))), row = pick.map(id => { const b = btn('nk-fo', '', () => { if (!a) return mate(id); const ev = N.born(m, a + '+' + id, stones()); if (ev) { store.put(keep); fest('mons', ev); } }); b.append(chip(id, m.own[id].f, { px: 120 }), el('nk-fl', nm(id))); return b; });
    box.replaceChildren(el('nk-ci', [el('nk-cn', a ? 'だれの 色に する？' : 'だれの 体に する？'), el('nk-ct', a ? `${nm(a)}の 体に、えらんだ子の 色が つくよ` : 'ひとり目を えらぼう'), el('nk-nforms nk-pick nk-wrap', row), el('nk-cb', [btn('mini gray', a ? 'もどる' : 'とじる', () => a ? mate() : paint())])])); box.hidden = false;
  }
  /* 一人の札。会っていない子は、影と会い方だけ */
  function open(id, ask) {
    const m = keep.mon, o = m.own[id], a = N.info(id), box = $('#card'), inn = el('nk-ci'), close = btn('mini gray', 'とじる', paint), like = `${N.PLACE[a.at]}`; live = live.filter(v => !v.big);
    if (!o) { inn.append(chip(id, 0, { flat: '#8d93b8', px: 300 }), el('nk-cn', 'だれかな？'), el('nk-ct', !soon(id) ? `「${like}」の どこかに いるよ。<br>ほかの 子に 会ったら わかるよ` : a.at === 'asa' ? `「きょうの あさ」を ${far(id)} やると 会えるよ` : `「${like}」で ♥を ${far(id)}こ あつめると 会えるよ`), el('nk-cb', [close])); }
    else {
      const l = lv(id), big = chip(id, o.f, { px: 300, live: true }); big.big = true; const forms = el('nk-nforms nk-wrap', [0, 1, 2, 3, 4, 5, 6, 7, 8].map(f => { const open = f <= o.f; return el('nk-fo' + (f === o.f ? ' nk-cur' : ''), [chip(id, f, { flat: open ? '' : '#b9bdd6', px: 120 }), el('nk-fl', f ? `Lv ${N.UP[f - 1]}` : 'はじめ')]); })), on = m.party.includes(id), done = f => { if (f()) { store.put(keep); Sound.fx.chain(1); paint(); } };
      inn.append(big, el('nk-cn', title(id, o.f)), el('nk-cl', `Lv ${l.lv}${bar(id)}`), forms, el('nk-ct', `すきな ところ <b>${like}</b>（そこでは 2ばい 育つ）<br>${a.t}`));
      if (ask) inn.append(el('nk-ct', '<b>だれと かわる？</b>'), el('nk-nforms nk-pick', m.party.map(p => { const b = btn('nk-fo', '', () => done(() => N.swap(m, id, p))); b.append(chip(p, m.own[p].f, { px: 120 }), el('nk-fl', nm(p))); return b; })), el('nk-cb', [close]));
      else inn.append(el('nk-cb', [close, ...on ? m.party.length > 1 ? [btn('mini', 'おるすばん', () => done(() => N.swap(m, id)))] : [] : [btn('mini', 'つれていく', () => m.party.length < 3 ? done(() => N.swap(m, id)) : open(id, true))]]));
      big.b.face('j', 1.4).kick(-12);
    }
    box.replaceChildren(inn); box.hidden = false;
  }
  /* 入口の札に、そこで待っている子の影と残りを出す */
  function badges() {
    document.querySelectorAll('#home [data-p]').forEach(b => { b.querySelectorAll('.nk-bd').forEach(e => e.remove()); const p = b.dataset.p, a = N.ahead(keep.mon, p, keep.days); if (a && keep.mon.own.drop) { const e = el('nk-bd', '', 'span'); e.append(chip(a.id, 0, { flat: '#5a5f8c', px: 90 }), el('', p === 'asa' ? `あと<b>${a.n}</b>回` : `<i>♥</i>あと<b>${a.n}</b>`, 'span')); b.append(e); } });
    const z = N.nearest(keep.mon); $('#tomon').replaceChildren(el('', 'なかま', 'b'), el('', `${N.dex(keep.mon)}しゅ`, 'small')); if (N.seeds(keep.mon, stones()) && N.pairs(keep.mon).length) $('#tomon').append(el('nk-near nk-egg', el('', '新しい子が 生まれる！', 'span'), 'span')); else if (z) $('#tomon').append(el('nk-near', [chip(z.id, keep.mon.own[z.id].f, { px: 90 }), el('', `Lv ${z.lv}で <s>へんしん</s>`, 'span')], 'span'));
  }
  /* さそいに来た仲間。i＝何番目の誘いか */
  const guest = (i, px = 90) => { const P = keep.mon.party; return P.length ? chip(P[i % P.length], keep.mon.own[P[i % P.length]].f, { px }) : Asobi.chip('sun', { rest: 'j' }); };
  /* 一日の終わりに、あしたの楽しみを一つ */
  function ato() { const d = Asobi.day() + 1, a = N.ahead(keep.mon, 'asa', keep.days), id = a && a.n ? a.id : null, fog = N.due(keep.miss, d).length; return `<i class="nk-ato"><b>あした</b>${id && a.n < 4 ? `あさを あと ${a.n}回で 新しい子に 会える` : fog ? `もやもや ${fog}もん。はらすと よく 育つ` : 'なかまが また あそびに さそいに 来る'}</i>`; }
  const shut = () => { if ($('#card').hidden) return false; paint(); return true; };
  function step(dt) { for (const v of live) { if (Math.random() < dt * .35) v.b.face('j', .8).kick(-9); v.b.step(dt); v.draw(); } }

  /* 会った時・姿が変わる時の場面。わけの分からない くじは無く、全部 自分の遊びの結果 */
  function fest(back, given) { const ev = given || N.next(keep.mon, keep.days); if (!ev) return show(back); store.put(keep); Sound.play(''); Scene.clear(); const a = new N.Body(ev.id, ev.from || 0), b = ev.k === 'evo' ? new N.Body(ev.id, ev.to, 'j') : a; F = { ev, back, t: 0, a, b, said: false, me: new Funi.Body('sun', 'n') }; show('fest'); $('#fest').classList.remove('on'); }
  const BEAT = 2.7, over = () => F.t > (F.ev.k === 'evo' ? BEAT + .5 : 1.5);
  function nextFest() { if (!F) return; if (!over()) { F.t = F.ev.k === 'evo' ? Math.max(F.t, BEAT - .05) : Math.max(F.t, 1.2); return; } const back = F.back; if (N.waiting(keep.mon, keep.days)) return fest(back); F = null; show(back); }
  function drawFest(dt) {
    if (!F) return; const f = F, evo = f.ev.k === 'evo', wide = W > H * 1.05, R = Math.min(W * .27, H * (wide ? .22 : .19)), x = W / 2, y = H * (wide ? .42 : .4), was = f.t; f.t += dt; const u = f.t, hit = v => was < v && u >= v, base = y + R * 1.05;
    Scene.sky(c, W, H, evo ? .12 + .6 * Math.max(0, Math.min(1, (u - BEAT) * 1.4)) : .62, t); c.save(); c.translate(x, y); if (u > (evo ? BEAT : 1.1)) { c.rotate(t * .14); c.fillStyle = 'rgba(255,255,255,.2)'; for (let i = 0; i < 12; i++) { c.rotate(Math.PI / 6); c.beginPath(); c.moveTo(-R * .1, 0); c.lineTo(R * .1, 0); c.lineTo(R * .6, -H); c.lineTo(-R * .6, -H); c.fill(); } } c.restore();
    Scene.hills(c, W, H, evo ? Math.min(.5, .1 + Math.max(0, u - BEAT)) : .62, base + 10); f.a.step(dt); if (f.b !== f.a) f.b.step(dt); f.me.step(dt);
    const mr = R * .42, mx = Math.max(mr * 1.1, x - R * 1.75), my = base + mr * .6; f.me.draw(c, mx, my - Math.abs(Math.sin(t * 5)) * (u > (evo ? BEAT : 1.1) ? mr * .35 : 0), mr, { eyes: 1.2 });
    if (evo) {
      const k = Math.max(0, u - .7), go = Math.min(1, k / (BEAT - .7)), ang = go * go * go * 40; if (hit(.35)) { f.a.face('o', 9).kick(8); f.me.face('o', 2); Sound.fx.help ? Sound.fx.help() : 0; } if (hit(.75) || hit(1.35) || hit(1.85) || hit(2.2) || hit(2.45)) { Sound.fx.pop(1 + (u * 3 | 0), 0); buzz(10); }
      if (u < BEAT) { const s = Math.cos(ang), swap = go > .45 && Math.floor(ang / Math.PI + .5) % 2, b = swap ? f.b : f.a, g = Math.min(1, k * 1.2); if (g) { const q = c.createRadialGradient(x, y, 0, x, y, R * (1.2 + go)); q.addColorStop(0, `rgba(255,246,190,${.85 * g})`); q.addColorStop(1, 'rgba(255,246,190,0)'); c.fillStyle = q; c.fillRect(0, 0, W, H); } b.draw(c, x + (u < .7 ? Math.sin(u * 60) * 2.5 : 0), y, R, { spin: k ? s : undefined, flat: go > .3 ? '#ffffff' : '' }); if (Math.random() < dt * 30 * g) { const a = Math.random() * 6.28; Scene.add({ x: x + Math.cos(a) * R * 1.8, y: y + Math.sin(a) * R * 1.8, vx: -Math.cos(a) * R * 2.6, vy: -Math.sin(a) * R * 2.6, k: 's', color: '#fff3b0', size: 5, life: .6 }); } }
      else { if (hit(BEAT)) { f.b.kick(-24); f.me.face('j').kick(-14); Sound.fx.win(); buzz(120); for (let i = 0; i < 4; i++) Scene.burst(x + (i - 1.5) * R * .6, y, Object.values(Funi.COLOR)[i], 12, 340, 11); } f.b.draw(c, x, y - Math.abs(Math.sin((u - BEAT) * 4)) * R * .2 * Math.exp(-(u - BEAT) * .5), R); const w = 1 - (u - BEAT) / .35; if (w > 0) { c.fillStyle = `rgba(255,255,255,${w})`; c.fillRect(0, 0, W, H); } }
    } else { const e = Math.min(1, u / 1.1), xx = x + (1 - e) * (W / 2 + R * 1.3), hop = e < 1 ? Math.abs(Math.sin(e * 12)) * R * .4 : Math.abs(Math.sin((u - 1.1) * 4)) * R * .2 * Math.exp(-(u - 1.1) * .6); f.a.draw(c, xx, y - hop, R); if (hit(1.1)) { f.a.face('j', 99).kick(-14); f.me.face('j').kick(-14); Sound.fx.win(); buzz(80); for (let i = 0; i < 3; i++) Scene.burst(x + (i - 1) * R, y - R * .4, ['#ff86b0', '#ffd91f', '#7cc8ff'][i], 11, 300, 10); } if (u > 1.1 && u < 3) { const h = (u * 2) % 1; Scene.heart(c, (x + mx) / 2, y + R * .3 - h * R * .5, 13, true); } }
    Scene.draw(c); const nmA = N.name(f.ev.id, f.ev.from || 0), nmB = N.name(f.ev.id, f.ev.to || 0), big = Math.min(38, W / 11), ty = Math.max(46, y - R * 1.95), fit = (s, yy, z, col) => { c.font = `900 ${z}px system-ui`; const w = c.measureText(s).width; Scene.text(c, s, x, yy, w > W - 36 ? z * (W - 36) / w : z, col); };
    if (evo && u > .4 && u < BEAT) fit(`${nmA}が ひかりだした！`, ty + big * .5, big * .8, '#fff'); if (evo && u > BEAT + .15) { fit(f.ev.to > 2 ? `${N.RANK[f.ev.to]}に なった！` : `${nmA}が`, ty, big * .66, '#fff'); fit(f.ev.to > 2 ? nmB : `${nmB}に なった！`, ty + big * 1.05, big, '#ffd91f'); } if (!evo && u > 1.15) { fit(`${nmB}が`, ty, big, '#ffd91f'); fit(f.ev.two ? '生まれた！' : 'なかまに なった！', ty + big * 1.05, big * .8, '#fff'); }
    if (!f.said && over()) { f.said = true; const a = N.info(f.ev.id); $('#fest p').innerHTML = f.ev.k === 'get' ? `${f.ev.join ? 'いっしょに いくよ！' : '「なかま」の へやで 入れかえできるよ'}<br><b>${N.PLACE[a.at]}</b>で あそぶと 2ばい 育つ` : a.t; $('#fest').classList.add('on'); }
  }
  document.querySelector('#fest button').addEventListener('click', () => { Sound.wake(); Sound.fx.tap(); buzz(8); nextFest(); });
  return { gift, seal, badges, guest, ato, gain, along, beside, home, paint, open, shut, step, fest, nextFest, drawFest };
})();
