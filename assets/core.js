// Shared pieces: data loading, language, number formats, header and footer.
export const ROOT = new URL('..', import.meta.url).href;
export const REPO = 'https://github.com/Everloom-129/heuristic-learning-index';
export const $ = (s, el = document) => el.querySelector(s);
export const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
export const href = u => /^https?:\/\//.test(u || '') ? esc(u) : '#';
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

const store = {get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} }};
export const lang = new URLSearchParams(location.search).get('lang') || store.get('hli-lang') || 'en';
document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
export const T = (en, zh) => lang === 'zh' ? zh : en;

const places = v => (String(v).split('.')[1] || '').length;
export function num(v, unit = '', dec = 0) {
  const n = Math.abs(v) >= 1000 ? Math.round(v).toLocaleString('en-US') : v.toFixed(Math.max(dec, places(v)));
  const s = n.replace(/^-/, '−');
  return !unit ? s : unit === '%' || unit === '°' ? s + unit : `${s} ${unit}`;
}
export const size = b => b >= 1e6 ? `${(b / 1e6).toFixed(1)} MB` : b >= 1e5 ? `${Math.round(b / 1e3)} kB` : `${b.toLocaleString('en-US')} B`;
export const sizeOf = r => r.bytes ? size(r.bytes) : r.lines ? `${r.lines.toLocaleString('en-US')} ${T('lines', '行')}` : '';
export const day = d => new Date(d + 'T12:00Z').toLocaleDateString(lang === 'zh' ? 'zh-CN' : 'en-US', {month: 'short', day: 'numeric', timeZone: 'UTC'});
export const load = (...names) => Promise.all(names.map(n => fetch(`${ROOT}data/${n}`).then(r => { if (!r.ok) throw new Error(`${n} returned ${r.status}`); return /json$/.test(n) ? r.json() : r.arrayBuffer(); })));

function ratio(h, b, lower) {
  if (lower) [h, b] = [b, h];
  if (h < 0 && b < 0) [h, b] = [-b, -h];
  return h > 0 && b > 0 ? h / b : null;
}
export function enrich(r) {
  const nets = (r.baselines || []).filter(b => b.kind === 'neural'), low = r.direction === 'lower';
  if (nets.length) {
    r.best = nets.reduce((a, b) => (low ? b.score < a.score : b.score > a.score) ? b : a);
    r.rel = ratio(r.score, r.best.score, low);
    r.out = r.score === r.best.score ? 'level' : (r.score > r.best.score) !== low ? 'ahead' : 'behind';
  } else r.out = 'none';
  r.dec = [r.score, ...(r.baselines || []).map(b => b.score)].some(places) || r.unit === '%' ? 1 : 0;
  return r;
}
export const tally = l => ['ahead', 'level', 'behind'].map(k => [k, l.filter(r => r.out === k).length]);
export const compared = R => R.filter(r => r.best && !r.aggregate);

export function bars(items, {unit = '', lab = '42%', max, show, dec = 0} = {}) {
  max = max || Math.max(...items.map(i => Math.abs(i.v)));
  return `<div class="bars" style="--lab:${lab}">${items.map(i => `<div class="br ${i.code ? 'code' : ''}"><div class="n">${i.html || esc(i.n)}${i.s ? `<small>${esc(i.s)}</small>` : ''}</div><div class="b"><i style="width:calc((100% - 78px) * ${Math.min(1, Math.abs(i.v) / max)})"></i><span>${show ? show(i) : num(i.v, unit, dec)}</span></div></div>`).join('')}</div>`;
}

const mark = `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M8 5h17l8 8v18H8z" fill="#fff" stroke="#111" stroke-width="2.6" stroke-linejoin="round"/><path d="M25 5v8h8" fill="#d9dde3" stroke="#111" stroke-width="2.6" stroke-linejoin="round"/><path d="M13 21h11M13 26h15" stroke="#257de0" stroke-width="2.8" stroke-linecap="round"/><circle cx="16" cy="14.5" r="1.9" fill="#111"/><circle cx="22" cy="14.5" r="1.9" fill="#111"/><path d="M15 31l-3 6h-4M25 31l3 6h4" fill="none" stroke="#257de0" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
export const TRACKS = {
  hands: {path: 'hands/', art: 'hands', name: T('Dexterous hands', '灵巧手'), nav: T('Hands', '灵巧手')},
  jepa: {path: 'jepa/', art: 'jepa', name: 'Solved JEPA', nav: 'Solved JEPA'},
  locomotion: {path: 'locomotion/', art: 'walk', name: T('Locomotion', '行走'), nav: T('Locomotion', '行走')}
};
export function chrome(active) {
  const link = (p, t, k) => `<a href="${ROOT}${p}"${active === k ? ' aria-current="page"' : ''}>${t}</a>`;
  document.body.insertAdjacentHTML('afterbegin', `<a class="skip" href="#main">${T('Skip to content', '跳到正文')}</a><header class="bar"><div class="wrap bar-in"><a class="brand" href="${ROOT}">${mark}<span>Heuristic Learning Index</span></a>
    <nav aria-label="${T('Pages', '页面')}">${Object.entries(TRACKS).map(([k, t]) => link(t.path, t.nav, k)).join('')}${link('results/', T('All results', '全部结果'), 'results')}</nav>
    <div class="tools"><button id="lang" type="button">${T('中文', 'EN')}</button><button id="theme" type="button" aria-label="${T('Switch between light and dark', '切换深浅色')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18z"/><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/></svg></button></div></div></header>`);
  document.body.insertAdjacentHTML('beforeend', `<footer class="wrap foot"><p>${T(`Heuristic learning was proposed by <a href="https://trinkle23897.github.io/cv/">Jiayi Weng</a> in <a href="https://trinkle23897.github.io/learning-beyond-gradients/">Learning Beyond Gradients</a> and <a href="https://trinkle23897.github.io/beating-neural-nets/">Beating Neural Nets with Code</a>. <a href="https://x.com/wenhaocha1">Wenhao Chai</a> asked for an index, and his <a href="https://wenhaochai.com/blogs/penalty-bench.html">Penalty Bench</a> showed that a benchmark can be played.`, `启发式学习由<a href="https://trinkle23897.github.io/cv/">翁家翌</a>在 <a href="https://trinkle23897.github.io/learning-beyond-gradients/">Learning Beyond Gradients</a> 和 <a href="https://trinkle23897.github.io/beating-neural-nets/">Beating Neural Nets with Code</a> 中提出。<a href="https://x.com/wenhaocha1">Wenhao Chai</a> 说该有一个 Index，他的 <a href="https://wenhaochai.com/blogs/penalty-bench.html">Penalty Bench</a> 示范了榜单也可以玩。`)}</p>
    <p>${T(`Lists by <a href="https://github.com/LV-Robotics-Lab/awesome-heuristic-learning">LV-Robotics-Lab</a> and <a href="https://github.com/Sonder4/Awesome-Heuristic-Learning">Sonder4</a> helped us find entries. Illustrations were drawn with an image model. This is an independent project, not affiliated with the authors it lists. Code is MIT, data is CC BY 4.0. <a href="${REPO}">Source on GitHub</a>.`, `部分条目线索来自 <a href="https://github.com/LV-Robotics-Lab/awesome-heuristic-learning">LV-Robotics-Lab</a> 和 <a href="https://github.com/Sonder4/Awesome-Heuristic-Learning">Sonder4</a> 的列表。插画由图像模型绘制。本站为独立项目，与所列作者没有隶属关系。代码 MIT，数据 CC BY 4.0。<a href="${REPO}">GitHub 源码</a>。`)}</p></footer>`);
  $('#lang').onclick = () => { store.set('hli-lang', lang === 'zh' ? 'en' : 'zh'); const u = new URL(location.href); u.searchParams.delete('lang'); location.href = u; location.reload(); };
  $('#theme').onclick = () => {
    const now = document.documentElement.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'), t = now === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = t; store.set('hli-theme', t); dispatchEvent(new Event('themechange'));
  };
}
export const colors = () => { const c = getComputedStyle(document.documentElement), g = n => c.getPropertyValue(n).trim(); return {ink: g('--ink'), paper: g('--paper'), fill: g('--fill'), blue: g('--blue'), red: g('--red'), gray: g('--joint'), mute: g('--ink2'), line: g('--line')}; };
// Run fn(dt) on each frame while the element is on screen.
export function loop(el, fn) {
  let on = false, last = 0;
  const tick = t => { if (!on) return; const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; fn(dt); requestAnimationFrame(tick); };
  new IntersectionObserver(([e]) => { if (e.isIntersecting && !on) { on = true; last = performance.now(); requestAnimationFrame(tick); } else if (!e.isIntersecting) on = false; }, {rootMargin: '80px'}).observe(el);
}
// Keep a canvas sharp at its CSS size.
export function fit(cv) {
  const d = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight;
  if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
  const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); return {g, w, h};
}
export const fail = (el, e) => { console.error(e); el.innerHTML = `<p class="empty">${T('This part did not load.', '这一部分没有加载成功。')} ${esc(e.message)}</p>`; };
