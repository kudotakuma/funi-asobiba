/* 三つのゲームが一緒に使う絵：夜から朝への空、粒、字、心 */
'use strict';
const Scene = (() => {
  const mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t), hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), rgb = c => `rgb(${c.map(Math.round).join()})`;
  const KEY = [['#232559', '#4a3f8c', '#8a63a8'], ['#4d4f9e', '#c77fa6', '#ffb68a'], ['#58b4ee', '#a8def5', '#fff0c2']].map(k => k.map(hex)), HILL = [['#2c2f6b', '#23255a'], ['#7a5a96', '#5c4a88'], ['#7fd08e', '#5fbf7c']].map(k => k.map(hex));
  const at = (K, t) => { const s = Math.min(1.9999, Math.max(0, t) * 2), i = s | 0; return K[i].map((c, j) => mix(c, K[i + 1][j], s - i)); };
  const stars = Array.from({ length: 70 }, (_, i) => [(i * .618034) % 1, (i * .3819 + .07 * (i % 5)) % .8, 1 + i % 3 * .6, i]);
  let grad = null, gk = '';
  function sky(c, W, H, t, time) {
    const key = `${W},${H},${Math.round(t * 120)}`; if (key !== gk) { gk = key; const [a, b, d] = at(KEY, t); grad = c.createLinearGradient(0, 0, 0, H); grad.addColorStop(0, rgb(a)); grad.addColorStop(.62, rgb(b)); grad.addColorStop(1, rgb(d)); }
    c.fillStyle = grad; c.fillRect(0, 0, W, H); const dim = Math.max(0, 1 - t * 1.8); if (dim > 0) { c.fillStyle = '#fff'; for (const [x, y, r, i] of stars) { c.globalAlpha = dim * (.45 + .4 * Math.sin(time * 1.6 + i)); c.fillRect(x * W, y * H, r * 1.4, r * 1.4); } c.globalAlpha = 1; }
  }
  function hills(c, W, H, t, y, shift = 0) { const [a, b] = at(HILL, t); [[a, 0, 34, .9], [b, 26, 26, 1.7]].forEach(([col, dy, amp, f], j) => { c.fillStyle = rgb(col); c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W + 12; x += 12) { const u = (x + shift * (j + 1)) / 130 * f; c.lineTo(x, y + dy - amp * (.5 + .5 * Math.sin(u + j * 2)) - amp * .35 * Math.sin(u * 2.3 + 1)); } c.lineTo(W, H); c.fill(); }); }
  /* 粒：p＝花びら、r＝輪、s＝星、t＝字 */
  const bits = []; let shake = 0;
  const add = o => { if (bits.length < 240) bits.push({ vx: 0, vy: 0, g: 0, life: .7, age: 0, size: 8, rot: 0, spin: 0, k: 'p', ...o }); };
  function burst(x, y, color, n = 8, v = 190, size = 9) { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + Math.random() * .5, s = v * (.6 + Math.random() * .6); add({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, g: 420, color, size: size * (.7 + Math.random() * .6), rot: a, spin: 6 * (Math.random() - .5), life: .55 + Math.random() * .3 }); } add({ x, y, k: 'r', color, size: size * 4.6, life: .34 }); }
  const word = (x, y, text, size = 34, color = '#fff') => add({ x, y, k: 't', text, size, color, vy: -46, life: 1.05 });
  function star(c, x, y, r, rot = 0) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = rot - Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .56 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.lineJoin = 'round'; c.lineWidth = r * .34; c.strokeStyle = c.fillStyle; c.stroke(); c.fill(); }
  function text(c, s, x, y, size, color = '#fff', edge = 'rgba(20,23,26,.55)', align = 'center') { c.font = `900 ${size}px system-ui,sans-serif`; c.textAlign = align; c.textBaseline = 'middle'; c.lineJoin = 'round'; if (edge) { c.strokeStyle = edge; c.lineWidth = size * .16; c.strokeText(s, x, y); } c.fillStyle = color; c.fillText(s, x, y); }
  function step(dt) { shake = Math.max(0, shake - dt * 2.6); for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.age += dt; if (b.age >= b.life) { bits.splice(i, 1); continue; } b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.rot += b.spin * dt; } }
  function draw(c) { for (const b of bits) { const u = b.age / b.life; c.globalAlpha = Math.min(1, (1 - u) * 2.2); if (b.k === 'r') { c.strokeStyle = b.color; c.lineWidth = b.size * .22 * (1 - u); c.beginPath(); c.arc(b.x, b.y, b.size * (.35 + u * .85), 0, 7); c.stroke(); } else if (b.k === 't') { const s = b.size * (1 + .35 * Math.exp(-u * 9) * Math.cos(u * 26)); text(c, b.text, b.x, b.y, s, b.color); } else if (b.k === 's') { c.fillStyle = b.color; star(c, b.x, b.y, b.size, b.rot); } else { c.save(); c.translate(b.x, b.y); c.rotate(b.rot); c.fillStyle = b.color; c.beginPath(); c.ellipse(0, 0, b.size, b.size * .58, 0, 0, 7); c.fill(); c.restore(); } } c.globalAlpha = 1; }
  function heart(c, x, y, r, full) { c.save(); c.translate(x, y); c.scale(r / 10, r / 10); c.beginPath(); c.moveTo(0, 9); c.bezierCurveTo(-15, -2, -8, -13, 0, -5); c.bezierCurveTo(8, -13, 15, -2, 0, 9); c.fillStyle = full ? '#ff5d7e' : 'rgba(255,255,255,.28)'; c.fill(); c.restore(); }
  function box(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
  /* 初めての時だけ出る、指の見本。path＝0〜1 の時刻から指の場所を返す */
  function hand(c, t, path) { const u = (t % 1.9) / 1.9, [x, y, down] = path(u), s = down ? .86 : 1; c.save(); c.globalAlpha = Math.min(1, t * 3); c.translate(x, y); if (down) { c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, 24, 0, 7); c.stroke(); } c.scale(s, s); c.rotate(-.35); c.fillStyle = '#fff'; c.strokeStyle = '#14171a'; c.lineWidth = 3; c.beginPath(); c.moveTo(-8, 4); c.arc(0, 4, 8, Math.PI, 0); c.lineTo(8, 32); c.arc(21, 34, 9, -2.2, .2); c.lineTo(29, 54); c.quadraticCurveTo(26, 74, 8, 74); c.quadraticCurveTo(-8, 74, -14, 60); c.lineTo(-24, 44); c.quadraticCurveTo(-22, 34, -8, 44); c.closePath(); c.fill(); c.stroke(); c.restore(); }
  return { sky, hills, burst, word, star, text, step, draw, add, heart, box, hand, at, mix, hex, rgb, clear: () => { bits.length = 0; shake = 0; }, quake: v => { shake = Math.max(shake, v); }, get shake() { return shake; }, get count() { return bits.length; } };
})();
