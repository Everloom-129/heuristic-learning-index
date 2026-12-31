// A small walking toy. The body is a point on a massless leg (the linear inverted pendulum),
// and the whole controller is the one line in step(). Nothing here comes from a listed entry.
import {colors, fit} from './core.js';
const G = 9.81, H = .9, W2 = G / H, REACH = .62;

// Each version is one edit of the rule. The bench numbers shown on the page are measured from these.
export const VERSIONS = [
  {rule: 'foot = x', a: 0, T: .42, max: .5, why: ['A foot under the body stops nothing.', '脚只落在身体正下方，挡不住任何推力。']},
  {rule: 'foot = x + .15*v', a: .15, T: .42, max: .5, why: ['Step where you are going. Too short.', '往要倒的方向迈步，但迈得太短。']},
  {rule: 'foot = x + .30*v', a: .30, T: .42, max: .5, why: ['Longer step. Still slow.', '步子够长了，但出脚太慢。']},
  {rule: 'foot = x + .30*v;  T = .28', a: .30, T: .28, max: .5, why: ['Step sooner.', '更早出脚。']},
  {rule: 'foot = x + .31*v;  T = .18 if abs(v) > .9', a: .31, T: .28, fast: .18, max: .6, why: ['Hurry only when pushed hard.', '只在被推得狠时加快。']}
];
export class Walker {
  constructor(p, goal = .55) { this.p = p; this.goal = goal; this.reset(); }
  reset() { Object.assign(this, {x: 0, v: this.goal, foot: 0, t: 0, from: -.3, to: .2, side: 1, fallen: 0, lean: 0, steps: 0}); this.plan(); }
  T() { const p = this.p; return p.fast && Math.abs(this.v - this.goal) > .9 ? p.fast : p.T; }
  // The controller: where to put the next foot.
  step() {
    const p = this.p, T = this.T(), k = Math.sqrt(W2), drift = this.goal * T / (Math.exp(k * T) - 1);
    return Math.max(-p.max, Math.min(p.max, p.a ? p.a * this.v - drift : this.goal * T / 2)) + this.x;
  }
  plan() { this.to = this.step(); }
  shove(dv) { if (!this.fallen) { this.v += dv; this.hit = dv; } }
  tick(dt) {
    if (this.fallen) { this.fallen += dt; this.lean += Math.sign(this.dir) * dt * 4.2 * Math.min(1, this.fallen * 3); this.lean = Math.max(-1.5, Math.min(1.5, this.lean)); this.v *= .94; this.x += this.v * dt; return; }
    const n = Math.max(1, Math.ceil(dt / .004)), h = dt / n;
    for (let i = 0; i < n; i++) {
      this.v += W2 * (this.x - this.foot) * h; this.x += this.v * h; this.t += h;
      if (this.t >= this.T()) { this.plan(); this.from = this.foot; this.foot = this.to; this.t = 0; this.side *= -1; this.steps++; }
      if (Math.abs(this.x - this.foot) > REACH) { this.fallen = .001; this.dir = this.x - this.foot; return; }
    }
    this.plan(); this.lean += ((this.v - this.goal) * .16 - this.lean) * Math.min(1, dt * 9);
  }
}
// Shoves survived out of n, the same shoves for every rule.
export const bench = (p, n = 40, top = 5.5) => trials(p, n, top).filter(Boolean).length;
export function trials(p, n = 40, top = 5.5) {
  let s = 7; const ok = []; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) {
    const w = new Walker(p), at = 1 + rnd() * .6, dv = (rnd() < .5 ? -1 : 1) * top * (i + 1) / n; let t = 0, done = false;
    while (t < 5 && !w.fallen) { if (!done && t >= at) { w.shove(dv); done = true; } w.tick(.01); t += .01; }
    ok.push(!w.fallen);
  }
  return ok;
}
export function drawWalker(cv, w, o = {}) {
  const c = colors(), {g, w: W, h: HH} = fit(cv), S = o.scale || Math.min(W / 5.2, HH / 2.35), gy = HH - (o.floor ?? 46), cam = w.x, X = x => W * (o.at ?? .5) + (x - cam) * S, Y = y => gy - y * S, ink = Math.max(2.2, S * .018);
  g.clearRect(0, 0, W, HH); g.lineCap = g.lineJoin = 'round';
  // ground
  g.strokeStyle = c.ink; g.lineWidth = ink; g.beginPath(); g.moveTo(0, gy + ink); g.lineTo(W, gy + ink); g.stroke();
  g.fillStyle = c.mute; g.font = `600 ${Math.max(11, S * .075)}px ui-monospace,Menlo,monospace`; g.textAlign = 'center';
  for (let k = Math.ceil(cam - W / S); k < cam + W / S; k++) { g.lineWidth = 1.6; g.beginPath(); g.moveTo(X(k), gy + ink); g.lineTo(X(k), gy + 11); g.stroke(); if (k >= 0) g.fillText(`${k} m`, X(k), gy + 28); }
  const u = Math.min(1, w.t / w.T()), arc = Math.sin(Math.PI * u) * .13, sw = w.from + (w.to - w.from) * (u * u * (3 - 2 * u)), bob = .02 * Math.cos(2 * Math.PI * u), drop = w.fallen ? Math.min(.5, w.fallen * w.fallen * 2.4) : 0;
  const hip = [w.x, H * .62 + bob - drop], lean = w.lean;
  const leg = (fx, fy, dx, dim) => {
    const a = [hip[0] + dx, hip[1]], b = [w.fallen ? w.x + (fx - w.x) * .8 : fx, fy + .05], d = Math.hypot(b[0] - a[0], b[1] - a[1]), L = Math.max(.33, d / 2 + .004), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], q = Math.sqrt(Math.max(0, L * L - d * d / 4)), nx = (b[1] - a[1]) / d, ny = -(b[0] - a[0]) / d, kn = [m[0] - nx * q, m[1] - ny * q];
    const path = () => { g.beginPath(); g.moveTo(X(a[0]), Y(a[1])); g.quadraticCurveTo(X(kn[0] * 1.0), Y(kn[1]), X(b[0]), Y(b[1])); g.stroke(); };
    g.strokeStyle = '#111'; g.lineWidth = S * .1 + 2 * ink; path(); g.strokeStyle = dim ? '#1b62b4' : '#257de0'; g.lineWidth = S * .1; path();
    g.fillStyle = dim ? '#1b62b4' : '#257de0'; g.strokeStyle = '#111'; g.lineWidth = ink; g.beginPath(); g.ellipse(X(b[0] + .055), Y(b[1] - .012), S * .115, S * .055, 0, 0, 7); g.fill(); g.stroke();
  };
  const st = [w.foot, 0, .06], sg = [w.fallen ? w.foot + .2 : sw, w.fallen ? 0 : arc, -.06];
  (w.side > 0 ? [[sg, 1], [st, 0]] : [[st, 1], [sg, 0]]).forEach(([l, d], i) => { if (i === 0) leg(l[0], l[1], l[2], d); });
  // body
  g.save(); g.translate(X(hip[0]), Y(hip[1] - .02)); g.rotate(lean); const bw = S * .56, bh = S * .78, f = S * .15, swing = Math.sin(Math.PI * u) * w.side;
  const arm = (sx, dir, front) => { const p = () => { g.beginPath(); g.moveTo(sx, -bh * .5); g.quadraticCurveTo(sx + dir * S * .16, -bh * .3, sx + dir * S * .1 + swing * dir * S * .1 * (front ? 1 : -1) + S * .06, -bh * .36 - Math.abs(swing) * S * .06); g.stroke(); }; g.strokeStyle = '#111'; g.lineWidth = S * .075 + 2 * ink; p(); g.strokeStyle = front ? '#257de0' : '#1b62b4'; g.lineWidth = S * .075; p(); };
  arm(-bw / 2 + 2, -1, false);
  g.fillStyle = '#fff'; g.strokeStyle = '#111'; g.lineWidth = ink; g.beginPath(); g.moveTo(-bw / 2, 0); g.lineTo(-bw / 2, -bh); g.lineTo(bw / 2 - f, -bh); g.lineTo(bw / 2, -bh + f); g.lineTo(bw / 2, 0); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#d9dde3'; g.beginPath(); g.moveTo(bw / 2 - f, -bh); g.lineTo(bw / 2 - f, -bh + f); g.lineTo(bw / 2, -bh + f); g.closePath(); g.fill(); g.stroke();
  g.strokeStyle = '#257de0'; g.lineWidth = S * .036; [[.1, .74], [.1, .52], [.22, .82], [.1, .6]].forEach(([a, b], i) => { g.beginPath(); g.moveTo(-bw / 2 + bw * a + S * .02, -bh * (.4 - i * .1)); g.lineTo(-bw / 2 + bw * b, -bh * (.4 - i * .1)); g.stroke(); });
  g.fillStyle = '#111'; const ex = bw * .08, ey = -bh * .66;
  if (w.fallen) { g.strokeStyle = '#111'; g.lineWidth = ink * 1.1; for (const k of [0, 1]) for (const s of [1, -1]) { g.beginPath(); g.moveTo(ex + k * S * .15 - S * .03, ey - s * S * .03); g.lineTo(ex + k * S * .15 + S * .03, ey + s * S * .03); g.stroke(); } }
  else for (const k of [0, 1]) { g.beginPath(); g.ellipse(ex + k * S * .15, ey, S * .026, S * .042, 0, 0, 7); g.fill(); }
  g.strokeStyle = '#111'; g.lineWidth = ink; g.beginPath(); if (w.fallen) g.arc(ex + S * .075, ey + S * .14, S * .05, Math.PI * 1.15, Math.PI * 1.85); else g.arc(ex + S * .075, ey + S * .045, S * .06, .3, Math.PI - .5); g.stroke();
  arm(bw / 2 - 2, 1, true); g.restore();
  (w.side > 0 ? [[sg, 1], [st, 0]] : [[st, 1], [sg, 0]]).forEach(([l, d], i) => { if (i === 1) leg(l[0], l[1], l[2], d); });
  return {X, Y, S, body: [X(w.x), Y(hip[1] + .35)]};
}
