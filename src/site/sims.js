// მთავარი გვერდის სამი ანიმაცია, რომლებიც ერთმანეთს ყოველ 10 წამში ენაცვლება.
// როცა მომხმარებელი სცენას ირჩევს ან სლაიდერს ამოძრავებს, მონაცვლეობა ნახევარი წუთით ჩერდება.
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, k) => a + (b - a) * k, smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const noise = i => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const white = a => `rgba(255,255,255,${a})`;
const dot = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
const line = (g, x, y, X, Y) => { g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); };
function arrow(g, x, y, X, Y, q = 9) { line(g, x, y, X, Y); const a = Math.atan2(Y - y, X - x); g.beginPath(); g.moveTo(X + Math.cos(a) * q * .6, Y + Math.sin(a) * q * .6); g.lineTo(X + Math.cos(a + 2.5) * q, Y + Math.sin(a + 2.5) * q); g.lineTo(X + Math.cos(a - 2.5) * q, Y + Math.sin(a - 2.5) * q); g.fill(); }

const EVERY = 10000, PAUSE = 30000;
const TC = 92, B0 = 336, DB = 2.4;
const cold = T => 1 / (1 + Math.exp((T - TC) / .8)), absorb = B => 1 / (1 + ((B - B0) / DB) ** 2), yieldAt = p => (1 - Math.exp(-((Math.max(p, 0) * 2) ** 2))) / (1 - Math.exp(-4));

const SCENES = {
  /* მაისნერის ეფექტი: ველის წირები ცილინდრის გარშემო, ψ = x(1 − a²/r²) */
  sc: { min: 60, max: 130, from: 124, rest: 68, out: v => `${v.toFixed(0)} K`, curve: T => (.1 + T / 130 * .8) * (1 - cold(T)) + .04,
    draw(g, W, H, T, t, hot) {
      const k = cold(T), a = Math.min(W * .27, H * .31), cx = W / 2, cy = H / 2, a2 = a * a * k;
      const gap = Math.max(a / 3, W / 24), n = Math.max(4, Math.floor(W / 2 / gap)); g.lineWidth = 1.6; g.strokeStyle = g.fillStyle = white(.62);
      for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
        const x0 = (i + .5) * gap; g.beginPath();
        for (let y = -H / 2; y <= H / 2 + 3; y += 3) { let lo = x0, hi = x0 + a * 1.2; for (let j = 0; j < 18; j++) { const m = (lo + hi) / 2; m * (1 - a2 / (m * m + y * y)) < x0 ? lo = m : hi = m; } y === -H / 2 ? g.moveTo(cx + s * lo, cy + y) : g.lineTo(cx + s * lo, cy + y); }
        g.stroke(); const X = cx + s * x0 * 1.0, Y = 20; let m = x0; for (let j = 0; j < 30; j++) m = x0 + a2 * m / (m * m + (Y - cy) ** 2); g.beginPath(); g.moveTo(cx + s * m, Y - 7); g.lineTo(cx + s * m - 5, Y + 4); g.lineTo(cx + s * m + 5, Y + 4); g.fill();
      }
      g.save(); g.beginPath(); g.arc(cx, cy, a - 2, 0, 7); g.fillStyle = white(mix(.1, .2, k)); g.fill(); g.lineWidth = 2.5; g.strokeStyle = white(.95); g.stroke(); g.clip();
      for (let i = 0; i < 9; i++) {
        const span = a * 2.3, x = ((noise(i) * span + t * 26) % span) - span / 2, y = ((i + .5) / 9 - .5) * a * 1.7, w = 1 - k, p = [];
        for (const s of [-1, 1]) p.push([cx + x + s * mix(a * (.2 + .3 * noise(i + 20 * s)), a * .062, k) + Math.sin(t * (2 + noise(i + s)) + i * s) * 13 * w, cy + y + s * mix(a * .22 * (noise(i + 5 + s) - .5), a * .05, k) + Math.cos(t * (2.4 + noise(i * 3 + s)) + i) * 13 * w]);
        g.strokeStyle = white(.9 * k); g.lineWidth = 2; line(g, ...p[0], ...p[1]); g.fillStyle = hot; for (const q of p) dot(g, q[0], q[1], Math.max(4, a * .037));
      }
      g.restore();
    } },
  /* სპინების პრეცესია და მიკროტალღის შთანთქმა */
  epr: { min: 318, max: 354, from: 321, rest: B0, out: v => `${v.toFixed(1)} mT`, curve: B => { const x = (B - B0) / DB; return .5 - .7 * 2 * x / (1 + x * x) ** 2; },
    draw(g, W, H, B, t, hot) {
      const k = absorb(B), cols = 5, sw = Math.min(W * .7, H * 2.1), x0 = (W - sw) / 2, L = H * .15, q = Math.max(6, H * .035), top = H * .06, bh = H * .88;
      g.fillStyle = white(.1); g.fillRect(x0, top, sw, bh); g.strokeStyle = white(.95); g.lineWidth = 2.5; g.strokeRect(x0, top, sw, bh);
      g.strokeStyle = white(.95); g.lineWidth = 2.5; g.lineJoin = 'round'; g.beginPath();
      for (let x = 0; x <= W; x += 2) { const pass = smooth((x - x0) / sw), A = H * .075 * (1 - .85 * k * pass), y = H / 2 + Math.sin(x / Math.max(9, H * .032) - t * 5) * A; x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
      for (let r = 0; r < 2; r++) for (let c = 0; c < cols; c++) {
        const i = r * cols + c, x = x0 + sw * (c + .5) / cols, y = top + bh * (r ? .8 : .2), th = mix(.22, .88, k), ph = t * 2.6 + noise(i) * 6.28 * (1 - k) + .9, rx = Math.sin(th) * L, ty = Math.cos(th) * L;
        g.strokeStyle = white(.38); g.lineWidth = 1.2; g.beginPath(); g.ellipse(x, y - ty, rx, rx * .3, 0, 0, 7); g.stroke();
        const dx = Math.cos(ph) * rx, dy = -ty + Math.sin(ph) * rx * .3; g.strokeStyle = g.fillStyle = '#fff'; g.lineCap = 'round'; g.lineWidth = Math.max(2.2, H * .011);
        if (k > .05) { arrow(g, x - dx, y - dy, x + dx, y + dy, q); g.globalAlpha = smooth(k * 1.4); g.strokeStyle = g.fillStyle = hot; }
        arrow(g, x - dx, y - dy, x + dx, y + dy, q); dot(g, x, y, q * .45); g.globalAlpha = 1;
      }
      const f = (B - 318) / 36, bx = Math.min(W - 22, x0 + sw + (W - x0 - sw) * .5), by = H * .9; g.strokeStyle = g.fillStyle = white(.95); g.lineWidth = 3; if (W - x0 - sw > 70) { arrow(g, bx, by, bx, by - H * mix(.14, .26, f), 10); g.font = '600 17px FiraGO,sans-serif'; g.fillText('B', bx + 11, by); }
    } },
  /* ორი ოქსიდის ატომები სინათლის ქვეშ ერთ მესერად ლაგდება */
  photo: { min: 0, max: 1, from: 0, rest: 1, out: v => `${Math.round(yieldAt(v) * 100)} %`, curve: p => .08 + .84 * yieldAt(Math.min(p, 1.3) > 1 ? 1 : p), product: true,
    draw(g, W, H, v, t, hot) {
      const p = yieldAt(v), R = 4, C = 12, s = Math.min(W / (C + 1.4), H * .7 / (R - .4)), ox = W / 2 - (C - 1) / 2 * s, oy = H * .3, at = [];
      const beam = g.createLinearGradient(0, 0, 0, H * .95), on = mix(.34, .12, smooth((v - .8) * 5)); beam.addColorStop(0, white(on)); beam.addColorStop(1, white(0)); g.fillStyle = beam; g.beginPath(); g.moveTo(W * .3, 0); g.lineTo(W * .7, 0); g.lineTo(W * .98, H); g.lineTo(W * .02, H); g.fill();
      for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
        const A = (r + c) % 2 === 0, m = Math.floor(c / 2), q = smooth(p * 1.7 - .7 * (r * .75 + noise(r * C + c)) / R), half = C / 2;
        const lx = (A ? -1 : 1) * (half * .5 + .45) + (m - (half - 1) / 2) * .82, ly = (r - (R - 1) / 2) * .82, an = A ? -.16 : .2, o = (A ? -1 : 1) * (half * .5 + .45);
        const sx = W / 2 + (o + (lx - o) * Math.cos(an) - ly * Math.sin(an)) * s, sy = oy + ((R - 1) / 2 + (lx - o) * Math.sin(an) + ly * Math.cos(an)) * s;
        at.push({ x: mix(sx, ox + c * s, q) + Math.sin(t * 3 + r * 7 + c) * 2.5 * q * (1 - q) * 4, y: mix(sy, oy + r * s, q), q, A, r, c });
      }
      g.lineWidth = 2; for (const a of at) for (const [dr, dc] of [[0, 1], [1, 0]]) { const b = a.c + dc < C && a.r + dr < R && at[(a.r + dr) * C + a.c + dc]; if (!b) continue; const k = smooth((Math.min(a.q, b.q) - .75) * 4); if (k) { g.strokeStyle = white(.6 * k); line(g, a.x, a.y, b.x, b.y); } }
      for (const a of at) { g.fillStyle = a.A ? '#fff' : hot; dot(g, a.x, a.y, s * (a.A ? .2 : .15)); }
      g.strokeStyle = white(.95 * (1 - smooth((v - .85) * 7))); g.lineWidth = 2.2; g.lineCap = 'round';
      for (let i = 0; i < 5; i++) { const x = W * (.34 + .08 * i), y = ((noise(i + 3) + t * .35) % 1) * H * .1; g.beginPath(); for (let d = 0; d <= 22; d += 2) { const X = x + (x - W / 2) * (y + d) / H * .8 + Math.sin(d * .62) * 4.5; d ? g.lineTo(X, y + d) : g.moveTo(X, y + d); } g.stroke(); }
    } }
};

let stop = null;
export function sim() {
  stop?.(); stop = null;
  const cs = document.getElementById('scene'), cp = document.getElementById('curve'), inp = document.getElementById('field'), out = document.getElementById('fout'), tabs = [...document.querySelectorAll('.tabs button')].filter(b => SCENES[b.dataset.kind]);
  if (!cs || !cp || !tabs.length) return;
  const hot = getComputedStyle(document.documentElement).getPropertyValue('--hot').trim() || '#dcaf6c', still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let S, tab, v, t = 0, act = 0, play = null, raf = 0, last = 0, seen = false, swap = 0, hold = 0, since = performance.now(), W, H, w, h;
  const size = c => { const r = c.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); c.width = r.width * d; c.height = r.height * d; c.getContext('2d').setTransform(d, 0, 0, d, 0, 0); return [r.width, r.height]; };
  const px = x => { const m = inp.getBoundingClientRect(), o = cp.getBoundingClientRect(); return m.left - o.left + 14 + x * (m.width - 28); };
  const pos = () => (v - S.min) / (S.max - S.min);
  function draw() {
    const g = cs.getContext('2d'); g.clearRect(0, 0, W, H); g.save(); S.draw(g, W, H, v, t, hot); g.restore();
    const e = cp.getContext('2d'), x0 = px(0), x1 = px(1), Y = u => h - 9 - S.curve(u) * (h - 18), xb = px(pos()); e.clearRect(0, 0, w, h);
    e.lineWidth = 2.5; e.lineJoin = 'round'; e.strokeStyle = '#fff'; e.beginPath(); for (let x = x0; x <= x1; x += 1.5) { const y = Y(S.min + (x - x0) / (x1 - x0) * (S.max - S.min)); x === x0 ? e.moveTo(x, y) : e.lineTo(x, y); } e.stroke();
    e.strokeStyle = white(.45); e.lineWidth = 1; line(e, xb, Y(v), xb, h); e.fillStyle = hot; dot(e, xb, Y(v), 6.5);
    e.fillStyle = '#fff'; e.font = '400 14px FiraGO,sans-serif'; const cap = S.product ? `${tab.dataset.curve}: ${S.out(v)}` : tab.dataset.curve; e.fillText(cap, x0 - 14, 14);
    out.textContent = S.product ? '' : S.out(v); inp.value = Math.round(pos() * 1000); inp.setAttribute('aria-valuetext', S.product ? cap : S.out(v));
  }
  function tick(now) {
    raf = 0; const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
    if (play) { play.p = Math.min(1, play.p + dt / 6); v = mix(S.from, S.rest, smooth(play.p)); act = 1; if (play.p === 1) play = null; } else act = Math.max(0, act - dt / 1.6);
    t += dt * smooth(act); draw(); if (act > 0) go();
  }
  const go = () => { if (!raf && seen && !document.hidden && (play || act > 0)) { if (performance.now() - last > 100) last = performance.now(); raf = requestAnimationFrame(tick); } };
  const user = x => { hold = performance.now() + PAUSE; play = null; v = mix(S.min, S.max, clamp(x)); if (still) draw(); else { act = 1; go(); } };
  function choose(b) {
    since = performance.now(); tab = b; S = SCENES[b.dataset.kind]; for (const x of tabs) x.setAttribute('aria-pressed', x === b);
    document.getElementById('flabel').textContent = b.dataset.label; document.querySelectorAll('.hints p').forEach((p, i) => p.classList.toggle('off', i !== +b.dataset.hint));
    if (still) { v = S.rest; play = null; } else { v = S.from; play = { p: 0 }; } if (W) draw(); go();
  }
  const show = b => { clearTimeout(swap); since = performance.now(); cs.style.opacity = 0; swap = setTimeout(() => { choose(b); cs.style.opacity = 1; }, still ? 0 : 200); };
  for (const b of tabs) b.onclick = () => { hold = performance.now() + PAUSE; show(b); };
  const turn = still || tabs.length < 2 ? 0 : setInterval(() => { const n = performance.now(); if (seen && !document.hidden && n > hold && n - since >= EVERY && document.activeElement !== inp) show(tabs[(tabs.indexOf(tab) + 1) % tabs.length]); }, 250);
  inp.oninput = () => user(inp.value / 1000);
  cp.onpointerdown = cp.onpointermove = e => { if (e.type === 'pointermove' && !e.buttons) return; user((e.clientX - cp.getBoundingClientRect().left - px(0)) / (px(1) - px(0))); };
  const fit = () => { [W, H] = size(cs); [w, h] = size(cp); draw(); };
  choose(tabs[0]);
  const ro = new ResizeObserver(fit); ro.observe(cs); ro.observe(cp);
  const io = new IntersectionObserver(e => { seen = e.at(-1).isIntersecting; go(); }); io.observe(cs);
  document.addEventListener('visibilitychange', go); document.fonts?.ready.then(() => W && draw());
  stop = () => { cancelAnimationFrame(raf); clearTimeout(swap); clearInterval(turn); ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', go); };
}
