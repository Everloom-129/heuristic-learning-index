// Ink-style 3D drawing on a 2D canvas, and the two recorded replays that use it.
import {$, T, colors, fit, loop, load, esc, calm, num} from './core.js';

export class Ink {
  constructor(cv, {yaw = 0, pitch = -.9, dist = .66, at = [0, 0, 0], zoom = 1} = {}) {
    cv.ink = this; Object.assign(this, {cv, yaw, pitch, dist, at, zoom, items: []});
    let p = null; cv.style.touchAction = 'pan-y';
    cv.addEventListener('pointerdown', e => { if (this.locked) return; p = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', e => { if (!p) return; this.yaw -= (e.clientX - p[0]) * .008; this.pitch = Math.max(-1.5, Math.min(-.12, this.pitch - (e.clientY - p[1]) * .006)); p = [e.clientX, e.clientY]; });
    for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, () => { p = null; });
  }
  begin() {
    const {g, w, h} = fit(this.cv), [cy, sy, cp, sp] = [Math.cos(this.yaw), Math.sin(this.yaw), Math.cos(this.pitch), Math.sin(this.pitch)];
    this.f = [cp * cy, cp * sy, sp]; this.r = [sy, -cy, 0]; this.u = [this.r[1] * this.f[2], -this.r[0] * this.f[2], this.r[0] * this.f[1] - this.r[1] * this.f[0]];
    this.g = g; this.w = w; this.h = h; this.k = Math.min(w * 1.15, h * 1.25) * this.zoom; this.items = []; this.c = colors(); g.clearRect(0, 0, w, h); g.lineCap = g.lineJoin = 'round';
  }
  // Screen x, y, depth and pixels per metre.
  p(v) {
    const d = [v[0] - this.at[0], v[1] - this.at[1], v[2] - this.at[2]], dot = a => a[0] * d[0] + a[1] * d[1] + a[2] * d[2], z = this.dist + dot(this.f), s = this.k / Math.max(.05, z);
    return [this.w / 2 + dot(this.r) * s, this.h / 2 - dot(this.u) * s, z, s];
  }
  add(z, fn) { this.items.push([z, fn]); }
  rod(a, b, r, fill, ink = 2.2) {
    const A = this.p(a), B = this.p(b), w = Math.max(2, r * (A[3] + B[3])), g = this.g;
    this.add((A[2] + B[2]) / 2, () => { const d = () => { g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); g.stroke(); }; g.strokeStyle = this.c.line3; g.lineWidth = w + 2 * ink; d(); g.strokeStyle = fill; g.lineWidth = w; d(); });
  }
  ball(a, r, fill, ink = 2) { const A = this.p(a), g = this.g; this.add(A[2] - r * .6, () => { g.fillStyle = fill; g.strokeStyle = this.c.line3; g.lineWidth = ink; g.beginPath(); g.arc(A[0], A[1], Math.max(2, r * A[3]), 0, 7); g.fill(); g.stroke(); }); }
  poly(P, fill, ink = 2, bias = 0, holes = []) {
    const Q = P.map(v => this.p(v)), H = holes.map(h => h.map(v => this.p(v))), g = this.g;
    this.add(Q.reduce((s, q) => s + q[2], 0) / Q.length + bias, () => { g.beginPath(); for (const R of [Q, ...H]) { R.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); } g.fillStyle = fill; g.fill('evenodd'); if (ink) { g.strokeStyle = this.c.line3; g.lineWidth = ink; g.stroke(); } });
  }
  end() { this.items.sort((a, b) => b[0] - a[0]).forEach(i => i[1]()); }
}
function hull(P) {
  P = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = Q => { const o = []; for (const p of Q) { while (o.length > 1 && cr(o[o.length - 2], o[o.length - 1], p) <= 0) o.pop(); o.push(p); } o.pop(); return o; };
  return [...half(P), ...half(P.reverse())];
}

/* ---------- the pen: twelve real drops ---------- */
export async function penStage(el) {
  const [meta, buf] = await load('replays/pen.json', 'replays/pen.bin'), D = new Int16Array(buf), {frames: F, points: P, scale: K, fps} = meta;
  const lit = meta.program.match(/^([\s\S]*?c in')([\s\S]*)('\[int[\s\S]*)$/), chars = [...lit[2]];
  el.innerHTML = `<div class="stage-main"><canvas aria-label="${T('Three-dimensional replay of a robot hand spinning a pen', '机械手转笔的三维回放')}"></canvas><div class="hud"><b class="clock">0.0 s</b><span class="say"></span></div>
    <div class="ctl"><button class="btn primary drop" type="button">${T('Drop the pen', '再落一次笔')}</button><button class="btn slow" type="button" aria-pressed="false">${T('Slow motion', '慢放')}</button></div></div>
    <div class="stage-side"><h3>${T('This is the whole program', '这就是整个程序')}</h3><pre class="prog" aria-label="365 bytes of Python"><code>${esc(lit[1])}<span class="lits">${chars.map(c => `<i>${esc(c)}</i>`).join('')}</span>${esc(lit[3])}</code></pre>
    <p class="fine">${T('365 bytes. Each pose is 22 characters, one per joint. The highlighted ones are moving the hand right now.', '共 365 字节。每个手势由 22 个字符给出，一个字符管一个关节。高亮的字符正在驱动这只手。')}</p>
    <div class="pips" role="group" aria-label="${T('Choose a drop', '选择一次落笔')}">${meta.runs.map((r, i) => `<button type="button" data-i="${i}" class="${r.floor == null ? 'ok' : 'no'}" aria-label="${T('Drop', '第')} ${i + 1}${T('', ' 次')}: ${r.floor == null ? T('spins', '转稳') : T('falls', '掉落')}"></button>`).join('')}</div>
    <p class="fine">${T(`The first twelve drops of the author's test, in order. Ten keep spinning, two hit the floor. Over 1,024 drops the author counts 913.`, '作者测试集的前 12 次落笔，顺序未改。10 次转稳，2 次落地。作者在 1,024 次落笔中成功 913 次。')}</p></div>`;
  const cv = $('canvas', el), ink = new Ink(cv, {yaw: 2.0, pitch: -.98, dist: .62, at: [-.075, 0, .172], zoom: 1.62}), I = [...el.querySelectorAll('.lits i')], pips = [...el.querySelectorAll('.pips button')];
  let run = 0, t = 0, slow = false, pose = -1;
  const at = (f, k) => { const i = Math.min(F - 1, Math.floor(f)), j = Math.min(F - 1, i + 1), u = f - i, o = (run * F + i) * P * 3 + k * 3, q = (run * F + j) * P * 3 + k * 3; return [0, 1, 2].map(n => (D[o + n] * (1 - u) + D[q + n] * u) * K); };
  const start = i => { run = i; t = 0; pips.forEach((p, k) => p.toggleAttribute('data-on', k === i)); };
  const draw = () => {
    ink.begin(); ink.c.line3 = '#111'; const f = Math.min(F - 1, t * fps), Q = Array.from({length: P}, (_, k) => at(f, k)), g = ink.g, par = meta.parent, W = '#fff', J = '#c9ced6';
    // palm
    const base = par.map((p, i) => p === 0 && i < 23 ? i : -1).filter(i => i > 0), pts = [Q[0], ...base.map(i => Q[i])], c = pts.reduce((a, p) => a.map((v, n) => v + p[n] / pts.length), [0, 0, 0]);
    const back = u => Q[0].map((v, n) => v + (Q[0][n] - c[n]) * u); ink.rod(back(.1), back(1.1), .021, J); const S = pts.map(v => ink.p(v)), h = hull(S), z = S.reduce((s, q) => s + q[2], 0) / S.length, px = S[0][3];
    ink.add(z + .03, () => { const path = () => { g.beginPath(); h.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); }; path(); g.strokeStyle = '#111'; g.lineWidth = px * .04 + 4.5; g.stroke(); g.strokeStyle = W; g.lineWidth = px * .04; g.stroke(); g.fillStyle = W; g.fill(); });
    for (let i = 1; i < P - 2; i++) if (par[i] > 0) { const last = i >= 23; ink.rod(Q[par[i]], Q[i], last ? .0085 : .0092, W); if (!last) ink.ball(Q[i], .0092, J); }
    base.forEach(i => ink.ball(Q[i], .0095, J));
    // pen
    const a = Q[P - 2], b = Q[P - 1], m = u => a.map((v, n) => v + (b[n] - v) * u), r = meta.penRadius; ink.rod(m(.3), m(1), r, W); ink.rod(m(.03), m(.3), r, '#257de0'); ink.rod(m(.88), m(1), r, '#ec4647'); 
    ink.end();
    const R = meta.runs[run], fell = R.floor != null && t >= R.floor, k = Math.floor(((R.base + t * 50) % 48) / 6);
    if (k !== pose) { pose = k; I.forEach((e, i) => e.classList.toggle('on', i % 8 === k)); }
    $('.clock', el).textContent = `${t.toFixed(1)} s`; $('.say', el).textContent = fell ? T(`Dropped at ${R.floor} s`, `${R.floor} 秒时落地`) : t < .35 ? T('Falling. One look, then no more.', '笔在下落。只看这一眼。') : T('Spinning without looking', '不再看笔，继续转');
    el.classList.toggle('bad', fell);
  };
  let hold = 0; loop(cv, dt => { const R = meta.runs[run], end = R.floor != null ? Math.min(6, R.floor + .5) : 5.9; if (t < end) t += dt * (slow ? .2 : 1); else if ((hold += dt) > 1) { hold = 0; start((run + 1) % meta.runs.length); } if (calm && !el.dataset.play) t = Math.min(t, 1.5); draw(); });
  $('.drop', el).onclick = () => { el.dataset.play = 1; start((run + 1) % meta.runs.length); }; $('.slow', el).onclick = e => { slow = !slow; e.currentTarget.setAttribute('aria-pressed', slow); };
  pips.forEach((p, i) => { p.onclick = () => { el.dataset.play = 1; start(i); }; }); start(0);
}

/* ---------- the letters: recorded trial, and place them yourself ---------- */
const GLYPH = {
  J: [[[16, 40], [30, 40], [30, -18], [14, -40], [-14, -40], [-30, -22], [-30, -8], [-16, -8], [-16, -18], [-8, -26], [8, -26], [16, -16]]],
  E: [[[-30, 40], [30, 40], [30, 26], [-16, 26], [-16, 7], [22, 7], [22, -7], [-16, -7], [-16, -26], [30, -26], [30, -40], [-30, -40]]],
  P: [[[-30, -40], [-30, 40], [14, 40], [30, 26], [30, 4], [14, -10], [-16, -10], [-16, -40]], [[-16, 26], [9, 26], [16, 20], [16, 10], [9, 4], [-16, 4]]],
  A: [[[-30, -40], [-9, 40], [9, 40], [30, -40], [15, -40], [10, -22], [-10, -22], [-15, -40]], [[-6, -8], [6, -8], [0, 16]]]
};
const INKS = {J: '#257de0', E: '#ec4647', P: '#257de0', A: '#ec4647'}, SIDE = {J: '#1b5fae', E: '#b93233', P: '#1b5fae', A: '#b93233'};
export async function letterStage(el) {
  const [meta, buf] = await load('replays/letters.json', 'replays/letters.bin'), D = new Int16Array(buf), names = [...meta.letters], off = [0, meta.runs[0].frames * 28], GOAL = [-.135, -.045, .045, .135], GY = -.075;
  el.innerHTML = `<div class="stage-main"><canvas></canvas><div class="hud"><b class="clock"></b><span class="say"></span></div><div class="ctl"><button class="btn primary play" type="button">${T('Beat its aim', '和它比准头')}</button><button class="btn watch" type="button">${T('Watch it work', '看它做')}</button><button class="btn push" type="button">${T('Watch it get pushed', '看它被推')}</button></div></div>
    <div class="stage-side"><h3 class="ttl"></h3><p class="body"></p><div class="looks"></div><p class="fine credit">${T('Poses and camera frames recorded by YQ from the 1,593-byte program in MuJoCo (MIT license). The robot arms are not drawn.', '位姿和相机画面由 YQ 在 MuJoCo 中录制，来自其 1,593 字节的程序（MIT 许可）。机械臂未画出。')}</p></div>`;
  const cv = $('canvas', el), ink = new Ink(cv, {yaw: Math.PI / 2, pitch: -.95, dist: .95, at: [0, -.02, 0], zoom: 1.2}); let mode = 'watch', run = 0, t = 0, G = null, drag = null;
  const pose = (r, f, k) => { const i = off[r] + Math.min(meta.runs[r].frames - 1, f) * 28 + k * 7, d = D.subarray(i, i + 7); return {p: [d[0], d[1], d[2]].map(v => v * meta.scale), q: [d[3], d[4], d[5], d[6]].map(v => v * meta.qscale)}; };
  const rot = (q, v) => { const [w, x, y, z] = q, [a, b, c] = v, tx = 2 * (y * c - z * b), ty = 2 * (z * a - x * c), tz = 2 * (x * b - y * a); return [a + w * tx + y * tz - z * ty, b + w * ty + z * tx - x * tz, c + w * tz + x * ty - y * tx]; };
  const letter = (n, {p, q}, lift = 0) => {
    const at = (x, y, z) => { const v = rot(q, [x / 1000, y / 1000, z]); return [p[0] + v[0], p[1] + v[1], p[2] + v[2] + lift]; }, h = .007;
    for (const R of GLYPH[n]) R.forEach((a, i) => { const b = R[(i + 1) % R.length]; ink.poly([at(...a, -h), at(...b, -h), at(...b, h), at(...a, h)], SIDE[n], 1.4); });
    ink.poly(GLYPH[n][0].map(a => at(...a, h)), INKS[n], 2.4, -.02, GLYPH[n].slice(1).map(R => R.map(a => at(...a, h))));
    if (p[2] + lift > .012) { const s = [[-.03, -.04], [.03, -.04], [.03, .04], [-.03, .04]].map(([x, y]) => [p[0] + x, p[1] + y, 0]); ink.poly(s, 'rgb(17 17 17 / .12)', 0, .2); }
  };
  const table = () => { const q = [[-.36, -.2], [.36, -.2], [.36, .19], [-.36, .19]].map(v => [...v, -.007]); ink.poly(q, colors().fill, 2.4, 9); const y = GY - .052; ink.rod([-.19, y, -.006], [.19, y, -.006], .0008, '#8b9099', 0); };
  const looks = () => { const r = meta.runs[run], n = r.looks.length; $('.looks', el).innerHTML = `<div class="strip" style="--n:${n}">${r.looks.map((s, i) => `<span data-t="${s}" style="background-image:url(${new URL(`../data/replays/${r.name}.webp`, import.meta.url)});background-position:${i / (n - 1) * 100}% 0"><em>${s.toFixed(1)} s</em></span>`).join('')}</div>`; };
  const set = m => {
    mode = m; t = 0; ink.locked = m === 'play'; el.dataset.play = 1; for (const [b, k] of [['.play', 'play'], ['.watch', 'watch'], ['.push', 'push']]) $(b, el).classList.toggle('on', m === k);
    if (m === 'play') { G = names.map((n, k) => ({n, ...pose(0, 0, k)})); G.forEach(g => { g.yaw0 = 2 * Math.atan2(g.q[3], g.q[0]); g.moved = false; }); ink.yaw = Math.PI / 2; ink.pitch = -1.45; ink.dist = .9; } else { run = m === 'push' ? 1 : 0; ink.pitch = -.95; ink.dist = .95; ink.yaw = Math.PI / 2; }
    const r = meta.runs[0]; $('.ttl', el).textContent = m === 'play' ? T('Spell J E P A by eye', '凭眼力摆出 J E P A') : m === 'push' ? T('A letter gets knocked away', '有个字母被推走了') : T('What the program sees', '程序看到的画面');
    $('.body', el).innerHTML = m === 'play' ? T(`Drag the letters onto the line, evenly spaced, 90 mm apart and centered. We turn them upright for you. The program's worst letter in this trial was <b>${r.worst_mm.toFixed(1)} mm</b> off.`, `把字母拖到线上，居中排开，间隔 90 毫米，方向由我们摆正。这一局里程序最偏的字母差 <b>${r.worst_mm.toFixed(1)} 毫米</b>。`) : m === 'push' ? T('After its first success the letter E is moved by hand. The program asks for one more picture, sees the gap and puts it back.', '第一次摆好后，E 被人推开。程序再要一张图，发现空位，把它放了回去。') : T('It asks for a picture only when it needs one: seven times in 24 seconds. No object poses, no task name.', '它只在需要时要一张图，24 秒里共 7 次。没有物体位姿，也不告诉它是哪个任务。');
    $('.looks', el).innerHTML = ''; if (m !== 'play') looks();
  };
  // screen to table, for dragging
  const pick = e => { const b = cv.getBoundingClientRect(), x = e.clientX - b.left - ink.w / 2, y = -(e.clientY - b.top - ink.h / 2), d = [0, 1, 2].map(n => ink.f[n] * ink.k + ink.r[n] * x + ink.u[n] * y), o = [0, 1, 2].map(n => ink.at[n] - ink.f[n] * ink.dist), s = -o[2] / d[2]; return [o[0] + d[0] * s, o[1] + d[1] * s]; };
  cv.addEventListener('pointerdown', e => { if (mode !== 'play' || !ink.f) return; const [x, y] = pick(e), g = G.map(g => [Math.hypot(g.p[0] - x, g.p[1] - y), g]).sort((a, b) => a[0] - b[0])[0]; if (g[0] < .06) { drag = {g: g[1], dx: g[1].p[0] - x, dy: g[1].p[1] - y}; cv.setPointerCapture(e.pointerId); cv.style.touchAction = 'none'; if (!t) t = .001; e.preventDefault(); } });
  cv.addEventListener('pointermove', e => { if (!drag) return; const [x, y] = pick(e); drag.g.p[0] = Math.max(-.33, Math.min(.33, x + drag.dx)); drag.g.p[1] = Math.max(-.17, Math.min(.16, y + drag.dy)); drag.g.moved = true; });
  cv.addEventListener('touchstart', e => { if (mode === 'play') e.preventDefault(); }, {passive: false});
  for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, () => { drag = null; });
  const err = () => G.map((g, k) => Math.hypot(g.p[0] - GOAL[k], g.p[1] - GY) * 1000);
  loop(cv, dt => {
    ink.begin(); ink.c.line3 = '#111'; table(); const clock = $('.clock', el), say = $('.say', el);
    if (mode === 'play') {
      G.forEach(g => { const y = g.yaw0 = g.moved ? g.yaw0 * (1 - Math.min(1, dt * 9)) : g.yaw0; g.q = [Math.cos(y / 2), 0, 0, Math.sin(y / 2)]; letter(g.n, g, drag?.g === g ? .012 : 0); });
      const E = err(), all = G.every(g => g.moved) && E.every(v => v < 40), w = Math.max(...E); if (t && !(all && !drag)) t += dt; clock.textContent = `${t.toFixed(1)} s`;
      say.textContent = !all ? T('Drag a letter', '拖动字母') : drag ? T('Let go to score', '松手计分') : w < meta.runs[0].worst_mm ? T(`Worst letter ${w.toFixed(1)} mm. You beat it.`, `最偏 ${w.toFixed(1)} 毫米，你赢了。`) : T(`Worst letter ${w.toFixed(1)} mm. It had ${meta.runs[0].worst_mm.toFixed(1)}.`, `最偏 ${w.toFixed(1)} 毫米，它是 ${meta.runs[0].worst_mm.toFixed(1)}。`); el.classList.toggle('good', all && !drag && w < meta.runs[0].worst_mm);
    } else {
      const r = meta.runs[run], len = r.frames / meta.fps; if (!(calm && !el.dataset.user)) t += dt * 2; if (t > len + 1.5) t = 0; names.forEach((n, k) => letter(n, pose(run, Math.floor(t * meta.fps), k))); clock.textContent = `${Math.min(t, len).toFixed(1)} s`; el.classList.remove('good');
      const spans = [...el.querySelectorAll('.strip span')]; let cur = 0; spans.forEach((s, i) => { const on = t >= +s.dataset.t; s.classList.toggle('on', on); if (on) cur = i + 1; }); say.textContent = t > r.looks[r.looks.length - 1] ? T(`Done. Worst letter ${r.worst_mm.toFixed(1)} mm off. Shown at 2× speed`, `完成。最偏的字母差 ${r.worst_mm.toFixed(1)} 毫米。2 倍速`) : T(`Picture ${cur} of ${r.looks.length}. Shown at 2× speed`, `第 ${cur} / ${r.looks.length} 张图。2 倍速`);
    }
    ink.end();
  });
  $('.play', el).onclick = () => set('play'); $('.watch', el).onclick = () => { el.dataset.user = 1; set('watch'); }; $('.push', el).onclick = () => { el.dataset.user = 1; set('push'); }; set('watch');
}
