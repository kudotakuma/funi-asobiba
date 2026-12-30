/* ほしぽん（シューティング）の見せ方。決まりは rules.js の Shoot */
'use strict';
class ShootView {
  constructor(level, W, H, from) { this.en = !!from; this.g = new Rules.Shoot(level, Math.max(320, W / H * 600), undefined, from); this.funi = new Funi.Body('sun', 'n'); this.look = new Map(); this.t = 0; this.fresh = true; this.light = 0; this.size = 1; this.keys = {}; this.flash = 0; }
  get song() { return 'shoot'; } get dawn() { return this.light; } get over() { return this.g.phase === 'over' ? 'over' : this.g.phase === 'win' && this.won > 2.2 ? 'win' : ''; } get score() { return this.g.score; }
  layout(W, H) { this.W = W; this.H = H; this.k = H / 600; const w = W / this.k; if (Math.abs(w - this.g.W) > 1) this.g.resize(w); this.one = W - Math.max(140, this.g.full * 27 + 18) - 74 > 230; this.g.top = (this.one ? 70 : 132) / this.k; }
  see(f) { let b = this.look.get(f.id); if (!b) { b = new Funi.Body(f.boss ? 'sun' : f.kind, 'z'); b.wokeAt = 0; this.look.set(f.id, b); } return b; }
  eat() {
    const g = this.g, k = this.k, ticks = [];
    for (const [e, a, b] of g.ev.splice(0)) {
      if (e === 'shot') Sound.fx.shot(); if (e === 'tick') { const l = this.see(a); l.kick(a.boss ? 1.6 : 5); ticks.push(1); Scene.add({ x: b.x * k, y: b.y * k, k: 'r', color: '#fff6b8', size: 13 * k, life: .16 }); }
      if (e === 'wake') { if (a.ok && this.en && !(g.q && g.q.voice) && /[a-z]/i.test(a.label)) Koe.say([{ t: a.label }], { rate: .9 }); const l = this.see(a); l.face('o'); l.kick(-12); l.wokeAt = .18; const c = a.boss ? '#ffffff' : Funi.COLOR[a.kind]; Scene.burst(a.x * k, a.y * k, c, a.boss ? 26 : a.r > 30 ? 14 : 8, a.boss ? 420 : 200, (a.boss ? 20 : 9) * k); Sound.fx.wake(g.woke); if (a.boss) { Scene.quake(1); buzz(160); Sound.fx.big(); } else if (a.r > 30) { Scene.quake(.35); buzz(40); } else buzz(10); if (!g.p.inv) this.funi.face('j', .5); }
      if (e === 'star') { Sound.fx.star(g.got); this.funi.kick(-4); if (g.got % 5 === 0 && g.got <= 10) Scene.word(g.p.x * k, g.p.y * k - 50, '★', 40, '#ffd91f'); }
      if (e === 'big') { Sound.fx.big(); this.funi.face('j', 5).kick(-18); Scene.quake(.4); buzz(80); Scene.word(g.p.x * k, g.p.y * k - 90, 'でっかい！', 40, '#ffd91f'); }
      if (e === 'hit') { Sound.fx.hit(); this.funi.face('o', 1.1).kick(16); Scene.quake(.6); buzz(90); this.flash = .25; } if (e === 'over') { this.funi.rest = 'z'; this.funi.face('z'); this.fall = 0; }
      if (e === 'ask') { this.ask = a; this.askAt = 0; this.miss = null; Sound.fx.lap(); this.call = a.voice ? .35 : 0; }
      if (e === 'round') { if (this.learn) this.learn(a, a === 'miss' && b && !b.voice ? Drill.quiz(b, Math.random) : null); if (a === 'first') Scene.word(this.W / 2, this.H * .42, ['ぴったり！', 'さすが！', 'そのとおり！'][g.n % 3], 40, '#ffd91f'); this.askOff = 1; if (this.en && g.hitWord) Koe.say([{ t: g.hitWord }]); }
      if (e === 'late') this.miss = [`${a.label} も 合う子だったよ`, 0]; if (e === 'dull' && (this.dt = (this.dt || 0) - 1) < 0) { this.dt = 3; this.see(a).kick(4); Scene.add({ x: b.x * k, y: b.y * k, k: 'r', color: '#b9bde0', size: 9 * k, life: .16 }); }
      if (e === 'crack') { this.see(a).kick(14).face('o', .5); Scene.quake(.5); buzz(50); Sound.fx.chain(g.bosses - a.hp); }
      if (e === 'boss') { this.ask = null; this.funi.face('o', 1.2); Sound.fx.lap(); } if (e === 'yawn') { this.see(a).kick(9); if (!a.boss) { this.see(a).face('o', .5); this.miss = ['その子は ちがうみたい', 0]; } }
      if (e === 'win') { this.won = 0; this.funi.rest = 'j'; this.funi.face('j').kick(-16); }
    }
    if (ticks.length) Sound.fx.tick();
  }
  step(dt) {
    this.t += dt; const g = this.g, d = 420 * dt; if (this.keys.ArrowLeft) g.move(-d, 0); if (this.keys.ArrowRight) g.move(d, 0); if (this.keys.ArrowUp) g.move(0, -d); if (this.keys.ArrowDown) g.move(0, d);
    /* 聞く問い：合う子が全部起きるまで、3秒ごとに呼ぶ */
    g.step(dt); this.eat(); if (g.q && g.q.voice && this.call && (this.call -= dt) <= 0) { this.call = 3.2; Koe.say([{ t: g.q.voice }], { rate: g.lv < 3 ? .75 : .88 }); } this.askAt = (this.askAt || 0) + dt; if (this.miss && (this.miss[1] += dt) > 1.8) this.miss = null; this.light += (g.dawn - this.light) * Math.min(1, dt * 1.6); this.flash = Math.max(0, this.flash - dt); this.size += ((g.p.big > 0 ? 2.5 : 1) - this.size) * Math.min(1, dt * 9);
    if (this.won !== undefined) { this.won += dt; g.p.x += (g.W / 2 - g.p.x) * dt * 2; g.p.y += (330 - g.p.y) * dt * 1.6; this.size += (3 - this.size) * dt * 2; if (Math.random() < dt * 14) Scene.burst(Math.random() * this.W, Math.random() * this.H * .7, Object.values(Funi.COLOR)[Math.random() * 5 | 0], 7, 170, 9); }
    const v = (g.p.x - (this.px || g.p.x)) / dt / 300; this.px = g.p.x; this.funi.lean[2] = Rules.clamp(-v * 16, -22, 22); this.funi.step(dt);
    const live = new Set(); for (const f of g.foes) { const b = this.see(f); live.add(f.id); if (b.wokeAt && (b.wokeAt -= dt) <= 0) { b.wokeAt = 0; b.rest = 'j'; b.face('j'); } b.step(dt); } for (const id of this.look.keys()) if (!live.has(id)) this.look.delete(id);
  }
  cloud(c, x, y, r, color) { c.fillStyle = color; c.beginPath(); for (const [a, b, q] of [[-.72, .2, .48], [-.3, -.28, .6], [.32, -.3, .58], [.76, .16, .46], [0, .3, .72]]) { c.moveTo(x + (a + q) * r, y + b * r); c.arc(x + a * r, y + b * r, q * r, 0, 7); } c.fill(); }
  draw(c) {
    const { g, W, H, k } = this, C = Scene, sh = C.shake * 9; C.sky(c, W, H, this.light, this.t); c.save(); if (sh) c.translate((Math.random() - .5) * sh, (Math.random() - .5) * sh);
    c.fillStyle = `rgba(255,255,255,${.09 + this.light * .5})`; for (let i = 0; i < 7; i++) { const s = 26 + i * 11, y = ((this.t * (26 + i * 13) + i * 211) % (H + 200)) - 100, x = ((i * .37 + .1) % 1) * W; c.beginPath(); for (const [a, b, q] of [[-1, 0, .7], [0, -.3, 1], [1, 0, .75]]) { c.moveTo(x + a * s * .8 + s * q, y + b * s); c.arc(x + a * s * .8, y + b * s, s * q, 0, 7); } c.fill(); }
    C.hills(c, W, H, this.light, H + 34 - (this.won ? Math.min(1, this.won / 1.6) * H * .2 : 0), this.t * 12);
    for (const f of g.foes) {
      const b = this.see(f), x = f.x * k, y = f.y * k, r = f.r * k, sleepy = f.gone ? 0 : f.boss ? f.hp / f.max : 1;
      if (f.boss) { this.cloud(c, x, y, r * (1 + b.sq[0] * .03) + 4, 'rgba(255,255,255,.25)'); this.cloud(c, x, y, r * (1 + b.sq[0] * .03), C.rgb(C.mix([255, 255, 255], [74, 72, 140], f.gone ? 0 : .35 + .65 * sleepy))); c.save(); c.translate(x, y + r * .02); const q = r / 95; c.scale(q, q); b.eyes(c, 1.5, 0); c.restore(); if (!f.gone) { for (let i = 0; i < f.max; i++) { const q = 9 * k, bx = x + (i - (f.max - 1) / 2) * q * 2.9, by = y + r * .74; c.fillStyle = i < f.max - f.hp ? '#ffd91f' : 'rgba(255,255,255,.3)'; C.star(c, bx, by, q); } } }
      else { const a = (f.gone ? Math.max(0, 1 - f.gone / 1.5) : 1) * Rules.clamp((f.y - g.top + 16) / 30, 0, 1); c.globalAlpha = Math.min(1, a * 1.6); const col = f.gone ? Funi.COLOR[f.kind] : C.rgb(C.mix(C.hex(Funi.COLOR[f.kind]), f.mad > 1.2 ? [226, 80, 70] : [104, 106, 160], f.ok ? .58 * f.hp / f.max : .58)); b.draw(c, x, y, r * (f.gone ? 1.12 : 1), { color: col, snow: f.gone ? '#fff' : '#c8cae6', eyes: 1.3, rot: f.gone ? Math.sin(f.gone * 9) * .25 : 0 }); c.globalAlpha = f.bye ? 0 : c.globalAlpha; if (f.label) this.tag(c, f, x, y + r * 1.12, k); if (!f.gone) C.text(c, 'z', x + r * .95 + Math.sin(f.t * 2) * 3, y - r * .95 - (f.t * 14 % 10), 15 * k, 'rgba(255,255,255,.8)', null); c.globalAlpha = 1; }
    }
    c.lineCap = 'round'; for (const s of g.shots) { const r = s.r * k; c.fillStyle = 'rgba(90,70,140,.28)'; c.beginPath(); c.ellipse(s.x * k, s.y * k, r * .8 + 1.5, r * 1.25 + 1.5, 0, 0, 7); c.fill(); c.fillStyle = '#fff6d2'; c.beginPath(); c.ellipse(s.x * k, s.y * k, r * .72, r * 1.2, 0, 0, 7); c.fill(); }
    /* 集める物は、濃い黄に白い縁。光より手前 */
    for (const s of g.stars) { const a = Math.sin(s.t * 4) * .4, r = (15 + Math.sin(s.t * 9)) * k * .8; c.fillStyle = '#fff'; C.star(c, s.x * k, s.y * k, r * 1.28, a); c.fillStyle = '#ffc400'; C.star(c, s.x * k, s.y * k, r, a); }
    for (const z of g.zs) { const x = z.x * k, y = z.y * k; c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, 13 * k, 0, 7); c.fill(); c.fillStyle = '#6a3fd0'; c.beginPath(); c.arc(x, y, 10.5 * k, 0, 7); c.fill(); C.text(c, 'z', x, y - 1, 14 * k, '#fff', null); }
    const p = g.p, on = this.over === 'over' || p.inv <= 0 || g.phase === 'win' || Math.sin(this.t * 30) > -.3; if (g.phase === 'over') this.fall = Math.min(1, (this.fall || 0) + .012);
    if (p.big > 0 || this.won) { c.fillStyle = 'rgba(255,240,150,.35)'; c.beginPath(); c.arc(p.x * k, p.y * k, 27 * k * this.size * (1.35 + .1 * Math.sin(this.t * 12)), 0, 7); c.fill(); }
    if (on) this.funi.draw(c, p.x * k, (p.y + Math.sin(this.t * 5) * 3) * k + (this.fall || 0) * 40, 27 * k * this.size); C.draw(c); c.restore();
    if (this.flash > 0) { c.fillStyle = `rgba(106,63,208,${this.flash})`; c.fillRect(0, 0, W, H); }
    for (let i = 0; i < g.full; i++) C.heart(c, W - 24 - i * 27, 32, 11, i < g.hearts); const n = g.got % 16, big = p.big > 0; c.fillStyle = 'rgba(20,23,60,.35)'; C.box(c, W - 128, 52, 112, 12, 6); c.fill(); c.fillStyle = '#ffd91f'; const fw = 112 * (big ? p.big / 5.5 : n / 16); if (fw > 5) { C.box(c, W - 128, 52, Math.max(12, fw), 12, 6); c.fill(); } C.star(c, W - 130, 58, 9);
    this.banner(c); if (this.miss) { const w = Math.min(W - 30, 30 + this.miss[0].length * 19); c.globalAlpha = Math.min(1, (1.8 - this.miss[1]) * 4); c.fillStyle = 'rgba(20,23,60,.82)'; C.box(c, W / 2 - w / 2, H * .72, w, 42, 21); c.fill(); C.text(c, this.miss[0], W / 2, H * .72 + 22, Math.min(18, (w - 24) / this.miss[0].length), '#fff', null); c.globalAlpha = 1; }
    if (this.fresh && this.t > .5) C.hand(c, this.t - .5, u => [p.x * k + Math.sin(u * 6.28) * 90, p.y * k + 40, true]);
  }
  /* 名札。向きを変えず、いつも読める大きさで */
  tag(c, f, x, y, k) { const n = f.label.length, wide = [...f.label].reduce((a, q) => a + (q.charCodeAt(0) > 255 ? 1 : .6), 0), z = Math.min(wide < 2.5 ? 27 : 21, 96 / wide * 1.0) * k, w = Math.max(40 * k, wide * z + 16 * k), h = z * 1.42, hint = this.g.show && f.ok && !f.gone; c.fillStyle = f.gone ? '#ffd91f' : '#fff'; Scene.box(c, x - w / 2, y - h * .3, w, h, h * .36); c.fill(); if (hint) { c.strokeStyle = '#ffd91f'; c.lineWidth = 4 * k; c.stroke(); } Scene.text(c, f.label, x, y + h * .22, z, '#14171a', null); }
  /* 問い。いつも同じ場所に、大きく */
  banner(c) { const a = this.g.q || this.askOff && null; if (!a) return; const { W } = this, x0 = 74, x1 = W - Math.max(140, this.g.full * 27 + 18), one = this.one, w = one ? Math.min(520, x1 - x0) : W - 24, x = one ? (x0 + x1) / 2 : W / 2, y = one ? 40 : 98, u = Math.min(1, this.askAt * 4), n = [...a.ask].reduce((s, q) => s + (q.charCodeAt(0) > 255 ? 1 : .58), 0), z = Math.min(29, (w - 26) / n); c.save(); c.translate(x, y); c.scale(1 + .25 * (1 - u), 1 + .25 * (1 - u)); c.globalAlpha = u; c.fillStyle = '#fff'; Scene.box(c, -w / 2, -27, w, 54, 27); c.fill(); Scene.text(c, a.ask, 0, 1, z, '#14171a', null); c.restore(); c.globalAlpha = 1; }
  down(id, x, y) { this.fresh = false; if (!this.f) this.f = { id, x, y }; } move(id, x, y) { const f = this.f; if (!f || f.id !== id) return; this.g.move((x - f.x) / this.k * 1.25, (y - f.y) / this.k * 1.25); f.x = x; f.y = y; } up1(id) { if (this.f && this.f.id === id) this.f = null; } key(k, on) { this.keys[k] = on; this.fresh = false; } lost() { this.f = null; this.keys = {}; }
}
