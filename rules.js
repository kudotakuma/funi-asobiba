/* 三つの学びのゲームの決まりだけ（画面も音も持たない）。起きた事は ev に積み、見せる側が受け取る。試験は test.js */
'use strict';
const Rules = (() => {
  const Q = typeof Drill !== 'undefined' ? Drill : require('./drill.js'), tier = lv => lv < 4 ? 0 : lv < 7 ? 1 : 2;
  const KINDS = ['sun', 'drop', 'saku', 'leaf', 'yama'];
  const dice = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), any = () => Math.random() * 2 ** 31 | 0;

  /* ── まるぽん：まっすぐ（たて・よこ）に並んだ2つ以上で、ちょうど target になると飛んでいく。goal まで消すと朝。いっぱいになったら、心を一つ使って上の半分を空ける ── */
  const COLS = 6, ROWS = 12, HIDE = 2, DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  const PUZ = [{ fall: 1.5, goal: 36, hearts: 3 }, { fall: 1.35, goal: 40, hearts: 2 }, { fall: 1.25, goal: 44, hearts: 2 }];
  class Puzzle {
    constructor(lv = 1, seed = any(), first = false, m = null) { Object.assign(this, PUZ[tier(lv)]); this.lv = lv; this.level = tier(lv); this.m = m || Q.MARU[lv]; this.long = lv < 3 || this.m.op !== '+' || lv === 8 || this.m.two ? 2 : 3; this.round = 0; this.rnd = dice(seed); this.id = 1; this.grid = Array.from({ length: ROWS }, () => Array(COLS).fill(null)); this.ev = []; this.cleared = this.score = this.chain = this.best = this.drops = this.helps = 0; this.next = []; do { for (let c = 0; c < COLS; c++) this.grid[ROWS - 1][c] = this.item(); } while (this.groups().length); if (first) this.lesson(); while (this.next.length < 2) this.next.push(this.pair()); this.spawn(); }
    get target() { return this.m.targets[this.round % this.m.targets.length]; }
    item(n = this.m.set[this.rnd() * this.m.set.length | 0]) { return { n, k: KINDS[this.m.set.indexOf(n) % (this.m.op === 'pair' ? 4 : 5)], id: this.id++ }; }
    up() { this.grid.shift(); let z = 0; const row = () => Array.from({ length: COLS }, () => this.item()); this.grid.push(row()); while (this.groups().length && z++ < 200) this.grid[ROWS - 1] = row(); this.ev.push(['rise']); this.settle(); }
    /* 相手になる数。無ければ 0 */
    mate(n, t = this.target) { if (this.m.op === 'pair') return n ^ 1; const v = this.m.op === '+' ? t - n : t / n; return this.m.set.includes(v) ? v : 0; }
    /* 初めての人へ：一手目はまっすぐ落とすだけ、二手目は一つ右へ寄せるだけで、必ず消える */
    lesson() { const f = ROWS - 1, good = this.m.set.filter(n => this.mate(n)), of = () => good[this.rnd() * good.length | 0]; for (let z = 0; z < 4000; z++) { const row = Array.from({ length: COLS }, () => of()), b = of(), b2 = of(), sim = new Array(ROWS); this.grid = Array.from({ length: ROWS }, () => Array(COLS).fill(null)); row.forEach((n, c) => { this.grid[f][c] = this.item(n); }); if (this.groups().length) continue; const a = this.mate(row[2]), a2 = this.mate(row[3]), test = (c, x, y) => { this.grid[f - 1][c] = this.item(x); this.grid[f - 2][c] = this.item(y); const g = this.groups().flat().map(String); const ok = g.length === 2 && g.includes([c, f].join()) && g.includes([c, f - 1].join()); this.grid[f][c] = this.grid[f - 2][c]; this.grid[f - 1][c] = this.grid[f - 2][c] = null; return ok && !this.groups().length; }; if (test(2, a, b) && test(3, a2, b2)) { this.grid[f][2] = this.item(row[2]); this.grid[f][3] = this.item(row[3]); this.next = [[this.item(a), this.item(b)], [this.item(a2), this.item(b2)]]; return; } } }
    /* 半分よりすこし多くは、いま上に出ている数の相手を配る。運だけで詰まらないように */
    pair() { const tops = Array.from({ length: COLS }, (_, c) => { let r = 0; while (r < ROWS && !this.grid[r][c]) r++; return r < ROWS ? this.mate(this.grid[r][c].n) : 0; }).filter(Boolean), one = () => this.item(tops.length && this.rnd() < .5 ? tops[this.rnd() * tops.length | 0] : undefined); return [one(), one()]; }
    free(c, r) { return c >= 0 && c < COLS && r < ROWS && (r < 0 || !this.grid[r][c]); }
    cells(p = this.cur) { const [x, y] = DIR[p.d]; return [[p.c, p.r, p.a], [p.c + x, p.r + y, p.b]]; }
    fits(p) { return this.cells(p).every(([c, r]) => this.free(c, r)); }
    spawn() {
      /* 何も消えなかった手のあとは、下から一段せり上がる。考えずに落とすと、たまる方が速い */
      if (this.drops && this.lift !== this.drops) { this.lift = this.drops; if (this.chain === 0 || this.grid.flat().filter(Boolean).length < COLS) { this.up(); return; } }
      const [a, b] = this.next.shift(); this.next.push(this.pair()); this.drops++; this.cur = { a, b, c: 2, r: 1, d: 0 }; this.acc = 0; this.rest = 0; this.phase = 'fall'; this.chain = 0;
      if (this.fits(this.cur)) { this.ev.push(['spawn']); return; }
      this.helps++; if (--this.hearts < 0) { this.hearts = 0; this.phase = 'over'; this.cur = null; this.ev.push(['over']); return; }
      const out = []; for (let r = 0; r < HIDE + 5; r++) for (let c = 0; c < COLS; c++) if (this.grid[r][c]) { out.push({ ...this.grid[r][c], c, r }); this.grid[r][c] = null; }
      this.ev.push(['help', out]);
    }
    move(dx) { if (this.phase !== 'fall') return false; const p = { ...this.cur, c: this.cur.c + dx }; if (!this.fits(p)) return false; this.cur = p; this.ev.push(['move']); return true; }
    turn() {
      if (this.phase !== 'fall') return false;
      for (const s of [1, 2]) { const d = (this.cur.d + s) % 4, [x, y] = DIR[d]; for (const [i, j] of [[0, 0], [-x, 0], [0, y > 0 ? -1 : 0]]) { const p = { ...this.cur, d, c: this.cur.c + i, r: this.cur.r + j }; if (this.fits(p)) { this.cur = p; this.ev.push(['turn']); return true; } } }
      return false;
    }
    get how() { return this.phase === 'over' || this.helps > 1 ? 'miss' : this.helps || this.drops > this.goal * .5 ? 'hint' : 'first'; }
    drop() { if (this.phase !== 'fall') return; let p = this.cur; const from = p.r; while (this.fits({ ...p, r: p.r + 1 })) p = { ...p, r: p.r + 1 }; this.cur = p; this.ev.push(['drop']); this.lock(p.r - from); }
    /* 落ちる先 */
    ghost() { if (this.phase !== 'fall') return []; const top = c => { let r = ROWS - 1; while (r >= 0 && this.grid[r][c]) r--; return r; }, [a, b] = this.cells(); if (a[0] !== b[0]) return [[a[0], top(a[0]), a[2]], [b[0], top(b[0]), b[2]]]; const t = top(a[0]), [low, up] = a[1] > b[1] ? [a, b] : [b, a]; return [[low[0], t, low[2]], [up[0], t - 1, up[2]]]; }
    lock(fell = 0) { for (const [c, r, x] of this.cells()) if (r >= 0) this.grid[r][c] = x; this.cur = null; this.settle(fell); }
    settle(fell = 0) {
      let far = 0; for (let c = 0; c < COLS; c++) { let w = ROWS - 1; for (let r = ROWS - 1; r >= 0; r--) if (this.grid[r][c]) { const x = this.grid[r][c]; this.grid[r][c] = null; this.grid[w][c] = x; far = Math.max(far, w - r); w--; } }
      this.phase = 'settle'; this.t = .07 + .182 * Math.sqrt(far + fell);       // 見せる側の落ち方（1秒ごとに 62升 速くなる）と同じ長さ
    }
    /* 英語版：なかま（2と3、4と5…）が となりどうし */
    twins() { const out = []; for (let r = HIDE; r < ROWS; r++) for (let c = 0; c < COLS; c++) for (const [x, y] of [[c + 1, r], [c, r + 1]]) { const a = this.grid[r][c], b = y < ROWS && x < COLS && this.grid[y][x]; if (a && b && (a.n ^ 1) === b.n) out.push([[c, r], [x, y]]); } return out; }
    /* ちょうどになる並び。たて・よこの、間の空かない2つ（たし算の上の段は3つも） */
    groups() {
      if (this.m.op === 'pair') return this.twins(); const out = [], t = this.target, mul = this.m.op !== '+'; for (let r = HIDE; r < ROWS; r++) for (let c = 0; c < COLS; c++) for (const [dx, dy] of [[1, 0], [0, 1]]) { let v = mul ? 1 : 0; const line = []; for (let k = 0; k < this.long; k++) { const y = r + dy * k, x = c + dx * k, q = y < ROWS && x < COLS && this.grid[y][x]; if (!q) break; v = mul ? v * q.n : v + q.n; line.push([x, y]); if (v > t) break; if (v === t && k) { out.push([...line]); break; } } } return out;
    }
    step(dt) {
      if (this.phase === 'fall') {
        this.acc += dt; const fall = Math.max(.16, this.fall * (1 - .35 * this.cleared / this.goal)), down = { ...this.cur, r: this.cur.r + 1 };
        if (this.fits(down)) { this.rest = 0; if (this.acc >= fall) { this.acc = 0; this.cur = down; } } else if ((this.rest += dt) > Math.max(.4, fall)) { this.ev.push(['land']); this.lock(); }
      } else if (this.phase === 'settle' && (this.t -= dt) <= 0) {
        const g = this.groups(); if (g.length) { this.pop = [...new Map(g.flat().map(q => [q.join(), q])).values()]; this.lines = g.map(l => l.map(([c, r]) => this.grid[r][c].n)); this.chain++; this.best = Math.max(this.best, this.chain); this.phase = 'pop'; this.t = .42; this.ev.push(['ready', this.pop.map(([c, r]) => this.grid[r][c].id), this.lines[0]]); }
        else if (this.cleared >= this.goal) { this.phase = 'win'; this.ev.push(['win']); } else this.spawn();
      } else if (this.phase === 'pop' && (this.t -= dt) <= 0) {
        const gone = this.pop.map(([c, r]) => { const x = this.grid[r][c]; this.grid[r][c] = null; return { ...x, c, r }; }); this.cleared += gone.length; this.score += gone.length * 10 * 2 ** Math.min(6, this.chain - 1); this.ev.push(['pop', gone, this.chain]); if (this.m.targets.length > 1 && this.cleared >= (this.round + 1) * 8 && this.cleared < this.goal) { this.round++; this.ev.push(['target', this.target]); } this.settle();
      }
    }
  }

  /* ── ほしぽん：上に出た言葉に合う子だけ、光を当てて起こす。合わない子に当て続けると、あくびが飛んでくる。さいごに大きな夜の問いに答えると朝。高さは600 ── */
  const SKY = [{ hearts: 5, rounds: 6, vy: 38, boss: 4, z: 95 }, { hearts: 5, rounds: 7, vy: 44, boss: 5, z: 115 }, { hearts: 4, rounds: 7, vy: 48, boss: 5, z: 135 }];
  class Shoot {
    constructor(lv = 1, W = 400, seed = any(), from) { Object.assign(this, SKY[tier(lv)]); this.from = from || Q; this.lv = lv; this.level = tier(lv); this.bosses = this.boss; this.boss = null; this.full = this.hearts; this.W = W; this.H = 600; this.rnd = dice(seed); this.p = { x: W / 2, y: 500, r: 15, inv: 0, big: 0, power: 1 }; this.foes = []; this.shots = []; this.zs = []; this.stars = []; this.ev = []; this.t = this.gun = this.score = this.got = this.woke = this.n = 0; this.wait = 1.4; this.top = -14; this.phase = 'fly'; this.bossed = false; this.id = 1; this.q = null; }
    /* 大きな夜の居場所。top＝問いの札の下の端 */
    get nest() { return Math.max(150, this.top + 78); }
    resize(W) { const k = W / this.W; this.W = W; for (const x of [this.p, ...this.foes, ...this.shots, ...this.zs, ...this.stars]) x.x *= k; for (const f of this.foes) f.x0 *= k; }
    move(dx, dy) { if (this.phase !== 'fly') return; if (Math.abs(dx) > .3) this.moved = this.t; this.p.x = clamp(this.p.x + dx, 24, this.W - 24); this.p.y = clamp(this.p.y + dy, 150, this.H - 50); }
    get dawn() { return this.phase === 'win' ? 1 : this.bossed ? .55 + .3 * (1 - (this.boss ? this.boss.hp / this.boss.max : 0)) : .55 * this.n / (this.rounds + 1); }
    foe(o) { const f = { id: this.id++, r: 24, hp: 2, vx: 0, vy: 90, t: 0, wob: 0, kind: KINDS[1 + (this.rnd() * 4 | 0)], fire: 1 + this.rnd() * 2, ...o }; f.max = f.hp; f.x0 = f.x; this.foes.push(f); return f; }
    /* 一つの問いにつき一組。合う子が全部起きるか、通り過ぎたら次の問い */
    send() {
      const W = this.W, n = clamp(Math.round(W / 118), 3, 6), rows = this.level ? 2 : W < 500 ? 2 : 1, total = n * rows - (rows - 1), mix = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = this.rnd() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }, ys = Math.max(1, Math.round(total * (.35 + this.rnd() * .2))), take = (a, k) => { const m = mix(a), o = []; while (o.length < k) o.push(m[o.length % m.length]); return o; };
      this.turn = (this.turn || 0) + 1; this.miss = 0; this.q = this.from.sora(this.lv, this.rnd); const cards = mix([...take(this.q.yes, ys).map(x => [x, true]), ...take(this.q.no, total - ys).map(x => [x, false])]); cards.forEach(([label, ok], i) => { const row = i < n ? 0 : 1; /* 後ろの列は半分ずらす。どの子にも、まっすぐ光が届く */ this.foe({ x: (i % n + (row ? 1 : .5)) * W / n, y: this.top - 10 - row * 130, label, ok, hp: 4, vy: this.vy, r: 27, wob: this.level > 1 ? 14 : 0, kind: KINDS[1 + (i + this.turn) % 4] }); }); this.ev.push(['ask', this.q]);
    }
    /* 大きな夜の問い：三人のうち、答えの子は一人 */
    ask3() { const W = this.W, w = Math.min(W / 3, 170), q = this.q = this.from.yoru(this.lv, this.rnd), a = [[q.yes, true], [q.no[0], false], [q.no[1], false]]; for (let i = 2; i > 0; i--) { const j = this.rnd() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } this.miss = 0; a.forEach(([label, ok], i) => this.foe({ x: W / 2 + (i - 1) * w, y: this.top + 90, stop: Math.max(285, this.top + 200), label, ok, hp: 4, vy: 160, r: 30, kind: KINDS[1 + i], trio: true })); this.ev.push(['ask', q]); }
    done(late) { if (!this.bossed && !late) this.n++; this.show = late || this.miss > 1; const how = this.miss ? this.miss > 1 ? 'miss' : 'hint' : 'first'; this.ev.push(['round', how, this.q]); this.foes.forEach(f => { if (!f.gone && !f.boss) { f.gone = .001; f.bye = true; f.vx = (f.x < this.W / 2 ? -1 : 1) * 90; } }); this.q = null; this.wait = .9; }
    nap(x, y, vx, vy) { this.zs.push({ id: this.id++, x, y, vx, vy, r: 9, t: 0 }); }
    aim(f, v) { const dx = this.p.x - f.x, dy = this.p.y - f.y, d = Math.hypot(dx, dy) || 1; this.nap(f.x, f.y + f.r * .6, dx / d * v, dy / d * v); }
    hurt() { if (this.q) this.miss++; const p = this.p; if (p.inv > 0 || p.big > 0 || this.phase !== 'fly') return; this.hearts--; p.inv = 2.2; this.zs = []; this.ev.push(['hit']); if (this.hearts <= 0) { this.phase = 'over'; this.ev.push(['over']); } }
    wake(f) {
      f.gone = .001; f.vx = (f.x < this.W / 2 ? -1 : 1) * 60; this.woke++; this.score += f.boss ? 1000 : 50; this.ev.push(['wake', f]);
      if (f.boss) { this.phase = 'win'; this.zs = []; this.foes.forEach(x => { if (!x.gone) { x.gone = .001; x.vx = 0; } }); this.ev.push(['win']); return; }
      for (let i = 0, n = f.trio ? 3 : 1; i < n + 1; i++) this.stars.push({ id: this.id++, x: f.x + (i - (n - 1) / 2) * 20, y: f.y, vy: -120 - 30 * (i % 2), r: 13, t: 0 });
    }
    step(dt) {
      const p = this.p, W = this.W, near = (a, b, e = 0) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2 < (a.r + b.r + e) ** 2; this.t += dt; p.inv = Math.max(0, p.inv - dt); if (p.big > 0 && (p.big -= dt) <= 0) { p.inv = 1.2; this.ev.push(['small']); }
      if (this.phase === 'fly') {
        if ((this.gun -= dt) <= 0) { this.gun = .15; const big = p.big > 0, xs = big ? [-34, 0, 34] : [[0], [-10, 10], [-18, 0, 18]][p.power - 1]; for (const x of xs) this.shots.push({ id: this.id++, x: p.x + x, y: p.y - (big ? 60 : 30), vx: x * (big ? 2 : 1.6), r: big ? 13 : 7, hit: big ? 3 : 1 }); this.ev.push(['shot']); }
        const live = this.foes.filter(f => !f.gone && !f.boss);
        if (this.q) { if (!live.some(f => f.ok)) { if (this.boss && this.hitBoss) { this.hitBoss = false; this.boss.hp--; this.ev.push(['crack', this.boss]); if (this.boss.hp <= 0) { this.done(); this.wake(this.boss); return; } } this.done(this.lost); this.lost = false; } }
        else if ((this.wait -= dt) <= 0) { if (this.n < this.rounds) this.send(); else if (!this.bossed) { this.bossed = true; this.boss = this.foe({ boss: true, x: W / 2, y: -110, r: Math.min(80, W * .18), hp: this.bosses, vy: 90, kind: 'yoru', fire: 6 }); this.ev.push(['boss']); this.wait = 2.2; } else this.ask3(); }
      }
      for (const s of this.shots) { s.y -= 640 * dt; s.x += s.vx * dt; }
      for (const f of this.foes) {
        f.t += dt; if (f.gone) { f.gone += dt; f.y -= (f.boss ? 20 : 210) * dt; f.x += f.vx * dt; continue; }
        if (f.boss) { f.y = Math.min(this.nest, f.y + f.vy * dt); f.x = W / 2; if (f.y >= this.nest && (f.fire -= dt) <= 0 && this.phase === 'fly') { const rage = 1 - f.hp / f.max, n = [1, 2, 3][this.level]; f.turn = (f.turn || 0) + 1; f.fire = [6, 4.6, 3.6][this.level] - rage; if (f.turn % 3) for (let i = 0; i < n; i++) { const a = Math.PI / 2 + (i - (n - 1) / 2) * .36; this.nap(f.x + Math.cos(a) * f.r * .6, f.y + f.r * .5, Math.cos(a) * this.z, Math.sin(a) * this.z); } else this.aim(f, this.z * 1.2); this.ev.push(['yawn', f]); } }
        else { f.y = f.stop ? Math.min(f.stop, f.y + f.vy * dt) : f.y + f.vy * dt; f.x = clamp(f.x0 + (f.wob ? Math.sin(f.t * 1.9) * f.wob : 0), f.r, W - f.r); if (f.ok && f.y > 640) { f.gone = 2; this.miss += 2; if (!this.lost) { this.hearts--; if (this.hearts <= 0) { this.phase = 'over'; this.ev.push(['over']); } } this.lost = true; this.ev.push(['late', f]); } }
        if (f.boss) continue;
        /* 狙って当て続けた時だけ、起きる／寝ぼける。通りすがりの光では、また眠る。だから、ばらまいても進まない */
        f.mad = Math.max(0, (f.mad || 0) - dt * 2.4); f.cool = (f.cool || 0) - dt; f.hp = Math.min(f.max, f.hp + dt * 1.2); for (const s of this.shots) if (!s.dead && f.y > this.top && near(f, s, 2)) { s.dead = true; if (f.ok) { if (f.cool <= 0) { f.cool = .12; f.hp -= 1 + (p.power - 1) * .25 + (p.big > 0 ? 3 : 0); } this.ev.push(['tick', f, s]); if (f.hp <= 0) { if (f.trio) this.hitBoss = true; this.wake(f); break; } } else if (p.big <= 0 && this.t - (this.moved || -9) < 1.6) { /* 止まって考えている間は、合わない子に当たっても寝ぼけない */ if (f.cool <= 0) { f.cool = .12; f.mad += 1; } this.ev.push(['dull', f, s]); if (f.mad >= 3.4) { f.mad = 0; this.miss++; this.ev.push(['yawn', f]); this.aim(f, this.z); } } }
      }
      for (const z of this.zs) { z.t += dt; z.x += z.vx * dt; z.y += z.vy * dt; if (near(z, p, p.big > 0 ? 30 : -3)) { z.dead = true; this.hurt(); } }
      for (const s of this.stars) { s.t += dt; s.vy = Math.min(130, s.vy + 260 * dt); s.y += s.vy * dt; const d = Math.hypot(p.x - s.x, p.y - s.y); if (d < 110) { s.x += (p.x - s.x) / d * 330 * dt; s.y += (p.y - s.y) / d * 330 * dt; } if (d < 34 && this.phase !== 'over') { s.dead = true; this.got++; this.score += 10; if (this.got % 5 === 0 && p.power < 3) p.power++; if (this.got % 16 === 0 && this.phase === 'fly') { p.big = 5.5; this.ev.push(['big']); } this.ev.push(['star', s]); } }
      this.shots = this.shots.filter(s => !s.dead && s.y > -20); this.zs = this.zs.filter(z => !z.dead && z.y < 640 && z.y > -40 && z.x > -30 && z.x < W + 30); this.stars = this.stars.filter(s => !s.dead && s.y < 630); this.foes = this.foes.filter(f => f.gone ? f.boss || f.gone < 1.6 : f.y < 660);
    }
  }

  /* ── びゅーん：道は輪になっていて、2周する。一周に3回、三つに分かれた門があり、問いに合う道だけが速い。x は道の真ん中が0、端が±1 ── */
  const RUN = [{ laps: 2, max: 42, pull: .16, slip: .6, foes: 1.03 }, { laps: 2, max: 47, pull: .3, slip: .5, foes: 1.05 }, { laps: 2, max: 51, pull: .42, slip: .45, foes: 1.07 }], GATES = 3, LANE = [-.64, 0, .64];
  const SEG = 6, ROAD = [[24, 0, 0], [26, .5, 0], [16, 0, 9], [30, -.8, 0], [18, 0, -9], [22, .9, 6], [24, -.45, 0], [20, 0, -6], [30, .65, 8], [26, -.7, -8], [24, 0, 0]];
  const TRACK = (() => { const s = []; let y = 0; for (const [n, c, h] of ROAD) { const y0 = y; for (let i = 0; i < n; i++) { const u = i / n; s.push({ curve: c * Math.sin(Math.PI * u) ** .7, y: y0 + h * (u * u * (3 - 2 * u)) }); } y = y0 + h; } return s; })();
  const LAP = TRACK.length * SEG;
  class Race {
    constructor(lv = 1, seed = any(), from) {
      this.from = from || Q;
      const level = tier(lv); Object.assign(this, RUN[level]); this.lv = lv; this.level = level; this.right = this.gate = 0; this.q = null; this.rnd = dice(seed); this.ev = []; this.phase = 'ready'; this.t = -3.2; this.p = { z: 0, x: 0, v: 0, tx: 0, boost: 0, slip: 0, hop: 0, stars: 0 };
      this.cars = KINDS.slice(1).map((k, i) => ({ k, z: 9 + i * 8, x: i % 2 ? .5 : -.5, v: 0, lane: i % 2 ? .5 : -.5, pace: this.foes * (1 - .022 * (3 - i)), push: 0, w: this.rnd() * 6 })); this.rank = 5; this.laps_done = 0; this.time = 0; this.next = 12;
      this.things = []; for (let g = 0; g < GATES; g++) { const z0 = LAP / GATES * g + 96; for (let i = 0; i < 3; i++) { const x = LANE[this.rnd() * 3 | 0]; for (let j = 0; j < 3; j++) this.things.push({ z: z0 + i * 58 + j * 7, x, k: 'star', lap: -1 }); } }
    }
    /* 次の門までの距離。門は一周を等分した所の少し手前 */
    get gateZ() { return LAP / GATES * (this.gate + 1) - 40; }
    static at(z) { const i = ((z % LAP) + LAP) % LAP, a = TRACK[i / SEG | 0]; return a; }
    steer(x) { this.p.tx = clamp(x, -1.25, 1.25); }
    /* 指を離したら、いま選んでいる道のまん中に落ち着く。答えを勝手に変えない */
    settle() { const x = this.p.tx; this.steer(LANE.reduce((b, v) => Math.abs(v - x) < Math.abs(b - x) ? v : b)); }
    /* いま向いている道 */
    get lane() { return LANE.reduce((b, x, k) => Math.abs(x - this.p.x) < Math.abs(LANE[b] - this.p.x) ? k : b, 0); }
    get dawn() { return clamp(this.p.z / (this.laps * LAP), 0, 1); }
    step(dt) {
      const p = this.p, was = this.t; this.t += dt;
      if (this.phase === 'ready') { for (const n of [-3, -2, -1]) if (was < n && this.t >= n) this.ev.push(['count', -n]); if (this.t >= 0) { this.phase = 'run'; this.ev.push(['go']); } else return; }
      const goal = this.phase === 'goal', pct = p.v / this.max, off = Math.abs(p.x) > 1.02; if (!goal) this.time += dt;
      p.boost = Math.max(0, p.boost - dt); p.slip = Math.max(0, p.slip - dt); p.hop = Math.max(0, p.hop - dt);
      const top = this.max * (goal ? .45 : p.slip > 0 ? this.slip : p.boost > 0 ? 1.38 : off ? .5 : 1); p.v += clamp(top - p.v, -(off || p.slip ? 46 : 26) * dt, (p.boost > 0 ? 70 : 19) * dt);
      p.x += clamp((p.tx - p.x) * 7, -2.6, 2.6) * dt - Race.at(p.z).curve * this.pull * pct * pct * dt; p.x = clamp(p.x, -1.45, 1.45);
      const z0 = p.z; p.z += p.v * dt;
      if (!goal && !this.q && this.gate < GATES * this.laps && p.z > this.gateZ - LAP / GATES + 34 && this.time >= (this.read || 0)) { this.askZ = p.z; this.q = this.from.michi(this.lv, this.rnd); this.ev.push(['ask', this.q]); }
      if (!goal && this.q && z0 < this.gateZ && p.z >= this.gateZ) { const i = this.lane, ok = i === this.q.ok; this.ev.push(['gate', ok, this.q, i]); if (ok) { this.right++; this.push(3.2); } else { p.slip = 1.1; p.boost = 0; this.ev.push(['wet']); } this.q = null; this.gate++; /* わけを読み終えるまで、次の問いは出さない */ this.read = this.time + (ok ? 1.7 : 3.3); }
      if (!goal) for (const t of this.things) { const lap = Math.floor(p.z / LAP), z = t.z + lap * LAP; if (t.lap < lap && z > z0 && z <= p.z && Math.abs(t.x - p.x) < (t.k === 'star' ? .34 : .3)) { t.lap = lap; if (t.k === 'star') { p.stars++; if (p.stars % 15 === 0) this.push(1); this.ev.push(['star', t]); } else if (t.k === 'pad') { this.push(1.7); this.ev.push(['pad']); } else if (p.boost <= 0) { p.slip = .8; this.ev.push(['wet']); } } }
      for (const c of this.cars) {
        const gap = c.z - p.z, rub = gap > 70 ? .8 : gap > 34 ? .92 : gap < -30 ? 1 + Math.min(.3, (-30 - gap) / 160) : 1; 
        c.v += clamp(this.max * c.pace * rub - c.v, -20 * dt, 17 * dt); c.z += c.v * dt; c.w += dt; c.push *= 1 - 4 * dt;
        c.lane = clamp(c.lane + Math.sin(c.w * .7 + c.pace * 90) * .25 * dt, -.7, .7); c.x = clamp(c.x + (c.lane - c.x) * 2 * dt + c.push * dt, -1.1, 1.1);
        const g = c.z - p.z; if (!goal && Math.abs(g) < 3.4 && Math.abs(c.x - p.x) < .36 && !(c.hit > 0)) { const s = c.x >= p.x ? 1 : -1; c.push = 2.4 * s; p.x = clamp(p.x - .12 * s, -1.4, 1.4); p.tx = clamp(p.tx - .1 * s, -1.2, 1.2); if (p.boost <= 0) p.v *= .93; c.hit = .6; this.ev.push(['bump', c]); } c.hit = Math.max(0, (c.hit || 0) - dt); if (c.ahead && g < 0 && !goal) this.ev.push(['pass', c]); c.ahead = g > 0;
      }
      if (goal) return; this.rank = 1 + this.cars.filter(c => c.z > p.z).length;
      const lap = Math.floor(p.z / LAP); if (lap > this.laps_done) { this.laps_done = lap; if (lap >= this.laps) { this.phase = 'goal'; this.ev.push(['goal', this.rank]); } else this.ev.push(['lap', lap]); }
    }
    push(s) { this.p.boost = Math.max(this.p.boost, s); this.ev.push(['boost']); }
  }
  return { Puzzle, Shoot, Race, tier, GATES, LANE, KINDS, COLS, ROWS, HIDE, TRACK, LAP, SEG, dice, clamp, PUZ, SKY, RUN };
})();
if (typeof module !== 'undefined') module.exports = Rules;
