/* まるぽん（落ち物）の見せ方。決まりは rules.js の Puzzle */
'use strict';
class PuzzleView {
  constructor(level, first, m) { this.en = !!m; this.g = new Rules.Puzzle(level, undefined, first, m); this.lesson = first ? 0 : 9; this.look = new Map(); this.sun = new Funi.Body('sun', 'n'); this.up = 0; this.told = 0; this.held = null; this.t = 0; this.fresh = !first; this.gone = []; this.press = {}; this.eat(); }
  get song() { return 'puzzle'; } get dawn() { return this.g.phase === 'win' ? 1 : this.up * .8; } get over() { return this.g.phase === 'over' ? 'over' : this.g.phase === 'win' ? 'win' : ''; } get score() { return this.g.score; }
  layout(W, H) {
    this.W = W; this.H = H; const wide = W > H * 1.05, { COLS, ROWS, HIDE } = Rules, rows = ROWS - HIDE;
    if (wide) { const s = Math.min((H - 36) / rows, W * .46 / COLS); this.s = s; this.x = (W - s * COLS) / 2; this.y = (H - s * rows) / 2; const side = this.x, b = Math.min(104, side * .42), yb = H - b - 24, g = (side - 2 * b) / 3; this.btn = { left: [g, yb, b, b], right: [g * 2 + b, yb, b, b], turn: [W - side + g, yb, b, b], drop: [W - side + g * 2 + b, yb, b, b] }; this.bar = [side / 2, 96, yb - 40]; this.nx = [W - side / 2, 104, Math.min(30, s * .55)]; this.gl = [Math.max(84, side / 2) , 132, Math.min(150, side - 40), 120]; this.bar = [side / 2, 210, yb - 40]; }
    else { const bh = Math.min(96, H * .155), s = Math.min((H - bh - 30) / rows, (W - 118) / COLS); this.s = s; this.x = 12; this.y = (H - bh - 14 - s * rows) / 2; const sx = this.x + s * COLS, side = W - sx, gap = 10, b = (W - 24 - gap * 3) / 4; ['left', 'right', 'turn', 'drop'].reduce((o, k, i) => { o[k] = [12 + i * (b + gap), H - bh - 6, b, bh]; return o; }, this.btn = {}); this.gl = [sx + side / 2, 112, side - 14, 84]; this.nx = [sx + side / 2, 224, Math.min(23, side * .23)]; this.bar = [sx + side / 2, 296, this.y + s * rows - 8]; }
    this.look.forEach(b => { b.fresh = true; }); this.stop = wide ? null : [this.x + this.s * COLS + (W - this.x - this.s * COLS) / 2 - 26, 10];
  }
  px(c, r) { return [this.x + (c + .5) * this.s, this.y + (r - Rules.HIDE + .5) * this.s]; }
  see(x) { let b = this.look.get(x.id); if (!b) { b = new Funi.Body(PAL(x), 'n'); b.fresh = true; b.n = x.n; b.vy = 0; this.look.set(x.id, b); } return b; }
  /* 起きた事 → 音と動き */
  eat() {
    const g = this.g; for (const [k, a, b] of g.ev.splice(0)) {
      if (k === 'move') Sound.fx.move(); if (k === 'turn') Sound.fx.spin(); if (k === 'drop') { Sound.fx.drop(); buzz(12); } if (k === 'land') Sound.fx.land();
      if (k === 'rise') { if (this.told++ < 3) this.why = 1.9; Sound.fx.lap(); Scene.quake(.25); buzz(25); this.sun.face('o', .5); }
      if (k === 'target') { this.goalAt = this.t; Sound.fx.lap(); Scene.word(this.x + this.s * 3, this.y + this.s * 3, `つぎは ${Drill.label(g.m, a)}`, 38, '#ffd91f'); }
      if (k === 'ready') { if (this.en) Koe.say([{ t: g.m.voice[b[0]] }], { rate: .9 }); this.eq = [this.en ? g.m.eq[b[0] & ~1] : b.map(v => Drill.label(g.m, v)).join(g.m.op === '+' ? '＋' : '×') + ' ＝ ' + Drill.label(g.m, g.target), 0]; a.forEach(id => { const l = this.look.get(id); if (l) l.face('o').kick(-9); }); this.sun.face('o', .5); }
      if (k === 'pop') {
        const mid = a.reduce((m, x) => { const [px, py] = this.px(x.c, x.r); return [m[0] + px / a.length, m[1] + py / a.length]; }, [0, 0]);
        a.forEach((x, i) => { const [px, py] = this.px(x.c, x.r), l = this.look.get(x.id); this.look.delete(x.id); Scene.burst(px, py, Funi.COLOR[PAL(x)], 7, 170, this.s * .16); if (l) { l.face('j'); this.gone.push({ l, x: px, y: py, vx: (px - mid[0]) * 1.2 + (Math.random() - .5) * 50, vy: -230 - Math.random() * 80, a: 0, d: i * .035, k: PAL(x) }); } if (i < 6) Sound.fx.pop(b, i); });
        if (b > 1) { Scene.word(Math.max(this.x + 70, Math.min(this.x + this.s * 6 - 70, mid[0])), Math.max(this.y + 40, mid[1] - 10), b + 'れんさ', 30 + b * 5, '#ffd91f'); Sound.fx.chain(b); } Scene.quake(.1 + b * .1); buzz(18 + b * 10); this.sun.face('j', 1).kick(-10 - b * 3); this.hop = 1; }
      if (k === 'help') { a.forEach(x => { const [px, py] = this.px(x.c, x.r); this.look.delete(x.id); Scene.burst(px, py, Funi.COLOR[PAL(x)], 5, 260, this.s * .15); }); Sound.fx.help(); Scene.quake(.5); buzz(60); this.sun.face('o', .9).kick(12); }
      if (k === 'over') { this.sun.rest = 'z'; this.sun.face('z'); } if (k === 'spawn') { this.lesson++; this.tip = 0; }
    }
  }
  step(dt) {
    this.t += dt; if (this.why) this.why = Math.max(0, this.why - dt); this.tip = (this.tip || 0) + dt; if (this.eq && (this.eq[1] += dt) > 1.5) this.eq = null; if (this.held && (this.held.t -= dt) <= 0) { this.held.t = .085; this.g.move(this.held.dx); } this.g.step(dt); this.eat(); const g = this.g, live = new Set();
    this.up += (Math.max(0, Math.min(1, (g.cleared - this.gone.length) / g.goal)) - this.up) * Math.min(1, dt * 5); this.hop = Math.max(0, (this.hop || 0) - dt * 1.7); this.sun.step(dt);
    const go = (x, c, r, soft) => { const b = this.see(x), [tx, ty] = this.px(c, r); live.add(x.id); if (b.fresh) { b.fresh = false; b.x = tx; b.y = soft ? ty - this.s : ty; } b.x += (tx - b.x) * Math.min(1, dt * 26); if (soft) { b.y += (ty - b.y) * Math.min(1, dt * 15); b.vy = 0; } else if (b.y < ty - .5) { b.vy += this.s * 62 * dt; b.y += b.vy * dt; if (b.y >= ty) { b.y = ty; const v = Math.min(15, b.vy / this.s * .75); b.kick(v); this.nudge(c, r, v); if (v > 7) Sound.fx.land(); b.vy = 0; } } else { b.y += (ty - b.y) * Math.min(1, dt * 20); b.vy = 0; } b.step(dt); };
    if (g.cur) g.cells().forEach(([c, r, x]) => go(x, c, r, true)); g.grid.forEach((row, r) => row.forEach((x, c) => x && go(x, c, r))); for (const id of this.look.keys()) if (!live.has(id)) this.look.delete(id);
    /* 7秒まよっていたら、相手になる子がうれしそうに合図する */
    if (g.phase === 'fall' && (this.scan = (this.scan || 0) - dt) <= 0) { this.scan = .25; const pair = g.cur ? [g.cur.a.n, g.cur.b.n] : [], hot = new Set(this.tip > 7 ? g.grid.flat().filter(x => x && pair.includes(g.mate(x.n))).map(x => x.id) : []); this.hot = hot; g.grid.flat().forEach(x => { if (!x) return; const b = this.look.get(x.id), want = hot.has(x.id) ? 'j' : 'n'; if (b && b.rest !== want) { b.rest = want; b.face(want).kick(want === 'j' ? -5 : 0); } }); }
    /* 消えた子は、ひと跳ねしてから Funi の所へ飛んでいき、朝を押し上げる */
    for (const o of this.gone) {
      o.l.step(dt); if ((o.d -= dt) > 0) continue; o.a += dt; if (o.a < .26) { o.vy += 900 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.x1 = o.x; o.y1 = o.y; continue; }
      const u = Math.min(1, (o.a - .26) / .34), e = u * u * (2.2 - 1.2 * u), [bx, by, fr] = this.at; o.x = o.x1 + (bx - o.x1) * e; o.y = o.y1 + (by - o.y1) * e - Math.sin(u * Math.PI) * 46; o.r = 1 - .55 * e;
      if (u >= 1) { o.off = true; this.sun.kick(5); this.hop = Math.max(this.hop, .75); Scene.add({ x: bx, y: by, k: 'r', color: '#fff6b8', size: fr * 1.7, life: .3 }); for (let i = 0; i < 3; i++) Scene.add({ x: bx, y: by - fr * .5, vx: (i - 1) * 90, vy: -170, g: 420, color: Funi.COLOR[o.k], size: 6, life: .5 }); }
    } this.gone = this.gone.filter(o => !o.off);
  }
  nudge(c, r, v) { for (const [a, b, k] of [[0, 1, .5], [1, 0, .2], [-1, 0, .2]]) { const x = this.g.grid[r + b] && this.g.grid[r + b][c + a], l = x && this.look.get(x.id); if (l) l.kick(v * k); } }
  draw(c) {
    const { W, H, s, g } = this, { COLS, ROWS, HIDE } = Rules, bw = s * COLS, bh = s * (ROWS - HIDE); Scene.sky(c, W, H, this.dawn, this.t); Scene.hills(c, W, H, this.dawn, H * .84);
    c.fillStyle = 'rgba(22,22,62,.62)'; Scene.box(c, this.x - 6, this.y - 6, bw + 12, bh + 12, 20); c.fill();
    c.save(); Scene.box(c, this.x - 6, this.y - 6, bw + 12, bh + 12, 20); c.clip();
    if (g.cur) { c.fillStyle = 'rgba(255,255,255,.07)'; [...new Set(g.cells().map(x => x[0]))].forEach(x => c.fillRect(this.x + x * s, this.y - 6, s, bh + 12)); }
    c.fillStyle = 'rgba(255,255,255,.09)'; for (let r = 0; r < ROWS - HIDE; r++) for (let i = 0; i < COLS; i++) { c.beginPath(); c.arc(this.x + (i + .5) * s, this.y + (r + .5) * s, 2, 0, 7); c.fill(); }
    for (const [x, r, k] of g.ghost()) { const [px, py] = this.px(x, r); c.globalAlpha = .3; const pk = PAL(k); (this.ghosts = this.ghosts || {})[pk] = this.ghosts[pk] || new Funi.Body(pk); this.ghosts[pk].draw(c, px, py, s * .42, { flat: true }); c.globalAlpha = .75; digit(c, Drill.label(g.m, k.n), px, py, s * .42); c.globalAlpha = 1; }
    this.look.forEach((b, id) => { if (this.hot && this.hot.has(id)) { c.strokeStyle = '#ffd91f'; c.lineWidth = 4; c.beginPath(); c.arc(b.x, b.y, s * (.5 + .04 * Math.sin(this.t * 8)), 0, 7); c.stroke(); } face(c, b, b.x, b.y, s * .485, Drill.label(g.m, b.n)); }); c.restore();
    /* 次の二人 */
    const [nx, ny, nr] = this.nx; c.fillStyle = 'rgba(255,255,255,.86)'; Scene.box(c, nx - nr * 1.65, ny - nr * 2.5, nr * 3.3, nr * 5, nr * 1.2); c.fill(); g.next[0].slice().reverse().forEach((x, i) => { const pk = PAL(x), b = (this.nb = this.nb || {})[pk + i] = this.nb[pk + i] || new Funi.Body(pk); face(c, b, nx, ny + (i - .5) * nr * 2.2, nr, Drill.label(g.m, x.n)); });
    /* いま作る数 */
    { const [gx, gy, gw, gh] = this.gl, big = this.goalAt && this.t - this.goalAt < .6 ? 1.12 : 1, v = Drill.label(g.m, g.target); c.save(); c.translate(gx, gy); c.scale(big, big); c.fillStyle = '#ffd91f'; Scene.box(c, -gw / 2, -gh / 2, gw, gh, 18); c.fill(); const top = this.en ? g.m.title[0] : g.m.op === '+' ? 'たして' : 'かけて', low = this.en ? g.m.title[1] : v; Scene.text(c, top, 0, -gh * .27, Math.min(17, gh * .2, (gw - 8) / top.length), '#14171a', null); Scene.text(c, low, 0, gh * .14, Math.min(gh * .56, gw / ([...low].reduce((a, q) => a + (q.charCodeAt(0) > 255 ? 1.08 : .66), .2))), '#14171a', null); c.restore(); }
    /* Funi が下から昇る。上まで来たら朝 */
    const [bx, y0, y1] = this.bar, fr = Math.min(38, (W - this.x - bw) * .36, nr * 1.7), top = y0 + fr, low = y1 - fr, y = low + (top - low) * this.up; this.at = [bx, y, fr]; c.lineCap = 'round'; c.lineWidth = 12; c.strokeStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.moveTo(bx, top); c.lineTo(bx, low - fr * .2); c.stroke(); c.strokeStyle = '#ffd91f'; c.beginPath(); c.moveTo(bx, Math.min(y, low - fr * .2)); c.lineTo(bx, low - fr * .2); c.stroke();
    this.sun.draw(c, bx, y - Math.sin(Math.min(1, this.hop) * Math.PI) * 16, fr); const hx = bx - (PUZ_HEARTS(g) - 1) * 13; for (let i = 0; i < PUZ_HEARTS(g); i++) Scene.heart(c, hx + i * 26, y1 + (W > H * 1.05 ? 16 : 0) + 4, 10, i < g.hearts);
    for (const o of this.gone) { o.l.draw(c, o.x, o.y, s * .485 * (o.r || 1 + o.a * .8), { eyes: 1.45, rot: o.vx * .003 * Math.min(.3, o.a) }); }
    if (this.why && !this.eq) { const w = Math.min(bw - 6, 330); c.save(); c.globalAlpha = Math.min(1, this.why * 4); c.translate(this.x + bw / 2, this.y + s * 1.25); c.fillStyle = '#fff'; Scene.box(c, -w / 2, -33, w, 66, 20); c.fill(); Scene.text(c, this.en ? 'なかまが ならばなかったから' : 'ちょうどに ならなかったから', 0, -13, w / 16.5, '#14171a', null); Scene.text(c, '下から 1だん 上がるよ', 0, 13, w / 16.5, '#14171a', null); c.restore(); }
    if (this.eq) { const u = this.eq[1], w = Math.min(bw - 8, 40 + this.eq[0].length * 21), z = 1 + .3 * Math.exp(-u * 9); c.save(); c.globalAlpha = Math.min(1, (1.5 - u) * 4); c.translate(this.x + bw / 2, this.y + s * 1.1); c.scale(z, z); c.fillStyle = '#fff'; Scene.box(c, -w / 2, -24, w, 48, 24); c.fill(); Scene.text(c, this.eq[0], 0, 1, Math.min(28, w / this.eq[0].length * 1.25), '#14171a', null); c.restore(); }
    for (const k in this.btn) { const [x, y, w, h] = this.btn[k], on = this.press[k]; c.fillStyle = k === 'drop' ? '#ffd91f' : 'rgba(255,255,255,.92)'; const d = on ? 3 : 0; Scene.box(c, x + d, y + d, w - d * 2, h - d * 2, 26); c.fill(); icon(c, k, x + w / 2, y + h / 2, Math.min(w, h) * .27); }
    Scene.draw(c); if (this.lesson < 3 && g.phase === 'fall' && this.tip > .5) { const [cx, cy] = this.px(2.6, 5); Scene.hand(c, this.tip - .5, this.lesson === 1 ? u => [cx, cy + s * 3.4 * Math.min(1, Math.max(0, u - .2) / .35), u > .15 && u < .7] : g.cur.c < 3 ? u => [cx + s * Math.min(1, Math.max(0, u - .2) / .3), cy, u > .15 && u < .65] : u => [cx + s, cy + s * 3.4 * Math.min(1, Math.max(0, u - .2) / .35), u > .15 && u < .7]); }
    if (this.fresh && this.t > .6) { const [cx, cy] = this.px(2.5, 7); Scene.hand(c, this.t - .6, u => [cx + (u < .7 ? Math.sin(u / .7 * 6.28) * s * 1.7 : 0), cy, u < .7]); }
  }
  hit(x, y) { for (const k in this.btn) { const [a, b, w, h] = this.btn[k]; if (x >= a - 5 && x <= a + w + 5 && y >= b - 8 && y <= b + h + 12) return k; } }
  down(id, x, y) { this.fresh = false; const k = this.hit(x, y); if (k) { this.press[k] = id; if (k === 'turn') this.g.turn(); else if (k === 'drop') this.g.drop(); else { const dx = k === 'left' ? -1 : 1; this.g.move(dx); this.held = { dx, t: .24, id }; } return; } this.drag = { id, x, y, x0: x, y0: y, at: this.t, moved: false, log: [] }; }
  move(id, x, y) { const d = this.drag; if (!d || d.id !== id) return; while (Math.abs(x - d.x) > this.s * .72) { const s = Math.sign(x - d.x); this.g.move(s); d.x += s * this.s * .72; d.moved = true; d.y0 = y; }
    /* 寄せた指のまま下へはらっても落ちる。ゆっくり下がっただけの指では落とさない */
    d.log.push([this.t, x, y]); while (d.log[0][0] < this.t - .15) d.log.shift(); const [, lx, ly] = d.log[0]; if (!d.done && y - d.y0 > this.s * 1.3 && y - ly > this.s * .5 && y - ly > 2 * Math.abs(x - lx)) { d.done = true; this.g.drop(); } }
  up1(id, x, y) { for (const k in this.press) if (this.press[k] === id) delete this.press[k]; if (this.held && this.held.id === id) this.held = null; const d = this.drag; if (!d || d.id !== id) return; this.drag = null; if (!d.moved && !d.done && Math.hypot(x - d.x0, y - d.y0) < 16 && this.t - d.at < .45) this.g.turn(); }
  key(k, on) { if (!on) return; if (k === 'ArrowLeft') this.g.move(-1); if (k === 'ArrowRight') this.g.move(1); if (k === 'ArrowUp') this.g.turn(); if (k === 'ArrowDown' || k === ' ') this.g.drop(); this.fresh = false; }
  lost() { this.press = {}; this.held = this.drag = null; }
}
const PAL = x => Rules.KINDS[1 + Rules.KINDS.indexOf(x.k) % 4];
/* 数を持った仲間：目は上、数はお腹に大きく */
const PIC = {}, pic = k => { let i = PIC[k]; if (!i) { i = PIC[k] = new Image(); i.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="144" height="144" viewBox="0 0 48 48" fill="none" stroke="#14171a" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${Asobi.I[k]}</svg>`); } return i; };
function digit(c, v, x, y, r) { if (v.startsWith('img:')) { const i = pic(v.slice(4)), q = r * 1.16; c.fillStyle = '#fff'; Scene.box(c, x - q * .62, y - r * .34, q * 1.24, q * 1.1, r * .3); c.fill(); if (i.complete) c.drawImage(i, x - q / 2, y - r * .3, q, q); return; } if (/[A-Za-z]/.test(v)) { Scene.text(c, v, x, y + r * .3, Math.min(r * 1.14, r * 1.86 / (v.length * .56)), '#fff', '#14171a'); return; } const f = v.includes('/'); if (f) { const [a, b] = v.split('/'); Scene.text(c, a, x, y - r * .04, r * .68, '#fff', '#14171a'); Scene.text(c, b, x, y + r * .64, r * .68, '#fff', '#14171a'); c.fillStyle = '#14171a'; c.fillRect(x - r * .36, y + r * .27, r * .72, Math.max(2, r * .1)); } else Scene.text(c, v, x, y + r * .3, r * (/%|\d\.\d\d/.test(v) ? .7 : v.length > 2 ? .86 : 1.14), '#fff', '#14171a'); }
function face(c, b, x, y, r, v) { b.draw(c, x, y, r, { flat: true }); c.save(); c.translate(x, y - r * (v.includes('/') ? .68 : .56)); c.scale(r / 110, r / 110); b.eyes(c, 1.25, 0); c.restore(); digit(c, v, x, y, r); }
const PUZ_HEARTS = g => Rules.PUZ[g.level].hearts;
function icon(c, k, x, y, r) {
  c.strokeStyle = c.fillStyle = '#14171a'; c.lineWidth = r * .36; c.lineCap = c.lineJoin = 'round'; c.beginPath();
  if (k === 'left' || k === 'right') { const s = k === 'left' ? -1 : 1; c.moveTo(x - r * .4 * s, y - r * .8); c.lineTo(x + r * .5 * s, y); c.lineTo(x - r * .4 * s, y + r * .8); c.stroke(); }
  if (k === 'drop') { c.moveTo(x, y - r); c.lineTo(x, y + r * .45); c.moveTo(x - r * .7, y - r * .15); c.lineTo(x, y + r * .55); c.lineTo(x + r * .7, y - r * .15); c.moveTo(x - r * .8, y + r * 1.1); c.lineTo(x + r * .8, y + r * 1.1); c.stroke(); }
  if (k === 'turn') { c.arc(x, y, r * .85, -.3, 4.3); c.stroke(); c.beginPath(); c.moveTo(x + r * .3, y - r * .62); c.lineTo(x + r * 1.35, y - r * .75); c.lineTo(x + r * .95, y + r * .25); c.closePath(); c.fill(); }
}
