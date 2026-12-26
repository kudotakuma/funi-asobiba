/* Funi（不二）ちゃんと仲間を canvas に描く。体の輪郭・目・ばねの値は FuniNote（today/web/app.js の touBody・TOU）の写しで、変えない。
   仲間は形でも見分けられる：sun＝Funi、drop＝しずく、leaf＝はっぱ、saku＝さくら、yama＝やま */
'use strict';
const Funi = (() => {
  const INK = '#14171a', COLOR = { sun: '#ffd91f', drop: '#35a7f5', leaf: '#35c27a', saku: '#ff86b0', yama: '#9b78ee' }, KINDS = Object.keys(COLOR);
  function touBody(gap, lift) {
    const A = -62, N = 19, pts = [], rad = a => a * Math.PI / 180, ease = u => u * u * (3 - 2 * u) * .35 + u * .65, r = t => 85 + 25 * ease(t / 360);
    const P = (q, a) => { const m = q * (1 + .01 * (Math.sin(2 * rad(a) + .6) + .7 * Math.sin(3 * rad(a) + 2.1))), y = m * Math.sin(rad(a)); return [m * Math.cos(rad(a)), y - 3.6 * Math.log1p(Math.exp((y - 92) / 4))]; };
    const inn = s => r(s) + gap * (s / N) ** 1.1, out = s => 110 + lift * (s / N) ** 2, h = (out(N) - inn(N)) / 2, c = inn(N) + h;
    for (let i = 0; i <= 90; i++) pts.push(P(r(4 * i), A + 4 * i));
    for (let i = 1; i <= 8; i++) pts.push(P(out(N * i / 8), A + N * i / 8));
    for (let i = 1; i < 12; i++) { const q = Math.PI * i / 12; pts.push(P(c + h * Math.cos(q), A + N + h / c * 57.3 * Math.sin(q))); }
    for (let i = 8; i > 0; i--) pts.push(P(inn(N * i / 8), A + N * i / 8));
    return pts;
  }
  const TOU = { n: [[0, 0, 15, 14, 0, 0], [0, 0, 15, 14, 0, 0], [0, 9, 1]], z: [[-2, 6, 6, 20, 94, 0], [2, 6, 6, 20, 86, 0], [.42, 1.5, -3]], j: [[-1, 2, 6.5, 18, 90, -9], [1, 2, 6.5, 18, 90, -9], [-.1, 12, 5]], o: [[0, -3, 15, 14, 0, 0], [0, -3, 15, 14, 0, 0], [-.17, 16, 9]] };

  const shapes = {}, poly = pts => { const p = new Path2D(); pts.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); p.closePath(); return p; };
  function shape(kind, gap, lift) {
    if (kind === 'sun') { const g = Math.round(Math.max(0, Math.min(24, gap))), l = Math.round(Math.max(-6, Math.min(20, lift))), key = g * 100 + l; return shapes[key] || (shapes[key] = poly(touBody(g, l))); }
    if (shapes[kind]) return shapes[kind];
    if (kind === 'drop') return shapes.drop = new Path2D('M26 -124C30 -84 104 -44 104 18C104 68 62 93 0 93C-62 93 -104 68 -104 18C-104 -44 -22 -62 26 -124Z');
    if (kind === 'leaf') return shapes.leaf = new Path2D('M-38 -78H38C82 -78 100 -58 100 -18V32C100 76 80 93 38 93H-38C-80 93 -100 76 -100 32V-18C-100 -58 -82 -78 -38 -78Z');
    if (kind === 'yama') return shapes.yama = new Path2D('M-34 -88C-18 -118 18 -118 34 -88L108 42C124 72 106 93 74 93H-74C-106 93 -124 72 -108 42Z');
    const pts = []; for (let i = 0; i < 200; i++) { const a = i / 200 * Math.PI * 2, d = ((a / (Math.PI * 2) * 5 + .5) % 1 - .5) / 5 * Math.PI * 2, r = 93 + 21 * Math.cos(5 * a) - 17 * Math.exp(-((d / .1) ** 2)); pts.push([r * Math.sin(a), 2 - r * Math.cos(a)]); }
    return shapes.saku = poly(pts);
  }
  const SPROUT = typeof Path2D === 'undefined' ? null : new Path2D('M0 -72C-8 -112 -46 -126 -70 -112C-62 -82 -32 -70 0 -72C10 -106 40 -122 66 -110C60 -80 30 -68 0 -72Z');
  const SNOW = typeof Path2D === 'undefined' ? null : new Path2D('M-140 -130H140V-36L62 -36Q46 -14 28 -34Q12 -52 -4 -30Q-22 -8 -40 -34L-62 -36H-140Z');

  class Body {
    constructor(kind = 'sun', rest = 'n') {
      this.kind = kind; this.rest = rest; this.t = 0; this.next = null;
      const f = TOU[rest]; this.eye = [0, 1].map(i => f[i].map((x, k) => [x, 0, x, k === 4 ? 240 : 420, k === 4 ? 17 : 30]));
      this.sq = [f[2][0], 0, f[2][0], 420, 17]; this.gap = [f[2][1], 0, f[2][1], 200, 9]; this.lift = [f[2][2], 0, f[2][2], 200, 9]; this.lean = [0, 0, 0, 300, 15]; this.white = [0, 0, 0, 620, 24]; this.turn = [0, 0, 0, 160, 18];
      this.all = [...this.eye[0], ...this.eye[1], this.sq, this.gap, this.lift, this.lean, this.white, this.turn];
    }
    /* 表情。hold 秒たつと、いつもの顔へ戻る。二つめの目は少し遅れて動く（驚きだけは同時） */
    face(k, hold = 0) {
      if (this.k === k && this.back > this.t && hold) { this.back = this.t + hold; return this; }
      this.k = k; this.back = hold ? this.t + hold : 0; const put = i => TOU[k][i].forEach((x, n) => { this.eye[i][n][2] = x; });
      this.sq[2] = TOU[k][2][0]; this.gap[2] = TOU[k][2][1]; this.lift[2] = TOU[k][2][2]; this.white[2] = 0; put(0);
      this.next = k === 'o' ? { at: this.t + .07, go: () => { this.white[2] = 1; } } : { at: this.t + .09, go: () => put(1) }; if (k === 'o') put(1);
      return this;
    }
    kick(v) { this.sq[1] += v; this.gap[1] += Math.abs(v) * 6; return this; }           // ＋でつぶれ、−でのびる
    step(dt) {
      this.t += dt; if (this.next && this.t >= this.next.at) { this.next.go(); this.next = null; } if (this.back && this.t >= this.back) { this.back = 0; this.face(this.rest); }
      const h = dt / 4; for (const s of this.all) { if (s[0] === s[2] && !s[1]) continue; for (let i = 0; i < 4; i++) { s[1] += ((s[2] - s[0]) * s[3] - s[1] * s[4]) * h; s[0] += s[1] * h; } if (Math.abs(s[2] - s[0]) < .001 && Math.abs(s[1]) < .01) { s[0] = s[2]; s[1] = 0; } }
      return this;
    }
    /* o：eyes＝目の倍率（小さく出す時 1.35）、color、rot、back＝後ろ姿（turn が 1 でこちらを向く）、flat＝影絵 */
    draw(c, x, y, r, o = {}) {
      const k = r / 110, q = Math.max(-2.2, Math.min(2.2, this.sq[0])); c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); c.scale(k, k); c.translate(0, 90); c.transform(1, 0, Math.tan(this.lean[0] * Math.PI / 180), 1, 0, 0); c.scale(1 + q * .16, 1 - q * .2); c.translate(0, -90);
      const p = shape(this.kind, this.gap[0], this.lift[0]), col = o.color || COLOR[this.kind];
      if (this.kind === 'leaf') { c.fillStyle = o.color || '#1f9e5c'; c.fill(SPROUT); }
      c.fillStyle = col; c.fill(p);
      if (!o.flat) {
        if (this.kind === 'yama') { c.save(); c.clip(p); c.fillStyle = o.snow || '#fff'; c.fill(SNOW); c.restore(); }
        const turn = o.back ? this.turn[0] : 1;
        if (turn > .05) { if (turn < .99) { c.save(); c.clip(p); } this.eyes(c, o.eyes || 1, (1 - turn) * 150); if (turn < .99) c.restore(); }
      }
      c.restore();
    }
    eyes(c, big, dx0) {
      const w = Math.max(0, Math.min(1.25, this.white[0])); c.save(); c.translate(1 + dx0, 6 + (this.kind === 'yama' ? 22 : this.kind === 'drop' ? 10 : 0)); c.scale(big, big); c.lineCap = 'round';
      if (this.kind === 'saku') { c.fillStyle = 'rgba(226,44,104,.38)'; c.beginPath(); c.ellipse(-42, 26, 11, 7, 0, 0, 7); c.ellipse(42, 26, 11, 7, 0, 0, 7); c.fill(); }
      const lines = this.eye.map((e, i) => { const x = (i ? 15.5 : -15.5) + e[0][0], y = e[1][0], L = e[3][0], a = e[4][0] * Math.PI / 180, b = e[5][0], P = (t, n) => [x + Math.sin(a) * t + Math.cos(a) * n, y - Math.cos(a) * t + Math.sin(a) * n], l = new Path2D(); l.moveTo(...P(L / 2, -b / 2)); l.quadraticCurveTo(...P(0, b * 1.5), ...P(-L / 2, -b / 2)); return [l, Math.max(big > 1 ? 7 : 3, e[2][0])]; });
      if (w > .02) { c.strokeStyle = '#fff'; for (const [l, f] of lines) { c.lineWidth = f + 9.5 * w; c.stroke(l); } }
      c.strokeStyle = INK; for (const [l, f] of lines) { c.lineWidth = f; c.stroke(l); } c.restore();
    }
  }
  return { Body, COLOR, KINDS, INK, touBody, TOU };
})();
if (typeof module !== 'undefined') module.exports = Funi;
