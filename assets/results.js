// The full index: filters, the gap map, the table and the boards.
import {$, T, chrome, load, enrich, tally, num, size, sizeOf, day, esc, href, bars, fail, REPO, ROOT} from './core.js';
chrome('results'); document.body.insertAdjacentHTML('beforeend', '<div id="tip" role="tooltip" hidden></div>');
const DOMAINS = {vision: T('Vision', '视觉'), games: T('Games', '游戏'), control: T('Control', '控制'), robotics: T('Robotics', '机器人'), nlp: T('Language', '语言'), audio: T('Audio', '音频'), science: T('Science', '科学'), forecasting: T('Forecasting', '预测'), generation: T('Generation', '生成'), tabular: T('Tabular', '表格'), reasoning: T('Reasoning', '推理')};
const KIND = {neural: 'neural net', classical: 'classical method', engine: 'engine', program: 'program', llm: 'LLM playing directly', human: 'human'};
const EVIDENCE = {code: 'Code', paper: 'Paper', post: 'Post'}, TIE = {named: 'Named in the source', cited: 'Builds on Weng’s work', endorsed: 'Shared by Weng as an example'};
const median = a => { a = a.filter(x => x != null).sort((x, y) => x - y); const n = a.length; return !n ? null : n % 2 ? a[n >> 1] : (a[n / 2 - 1] + a[n / 2]) / 2; };
function relText(r) {
  if (r == null) return '';
  if (r >= 2) return `${r >= 10 ? Math.round(r) : r.toFixed(1)}×`;
  const p = r * 100;
  return `${Math.abs(p - 100) < .1 && p !== 100 ? p.toFixed(2) : p < 10 || Math.abs(p - 100) < 10 ? p.toFixed(1) : Math.round(p)}%`;
}
const opt = (v, t) => `<option value="${v}">${t}</option>`;
$('#main').innerHTML = `<section class="wrap" id="results"><h1>${T('All results', '全部结果')}</h1><p class="lede">${T('Each score is divided by the strongest neural baseline its own source reports. 100% means level with that network.', '每个成绩除以原文给出的最强神经网络基线，100% 表示持平。')}</p>
  <div class="filters" role="group" aria-label="${T('Filters', '筛选')}"><div class="chips" id="domains"></div><div class="selects">
    <label>${T('Source', '来源')} <select id="f-origin">${opt('', T('Everyone', '全部'))}${opt('official', 'Jiayi Weng')}${opt('third-party', T('Community', '社区'))}</select></label>
    <label>${T('Outcome', '结果')} <select id="f-outcome">${opt('', T('Any', '不限'))}${opt('ahead', T('Ahead of the network', '领先网络'))}${opt('level', T('Level', '持平'))}${opt('behind', T('Behind the network', '落后网络'))}${opt('none', T('No neural baseline', '无网络基线'))}</select></label>
    <label>${T('Sort', '排序')} <select id="f-sort">${opt('overview', T('Overview', '总览'))}${opt('rel', T('Relative score', '相对得分'))}${opt('date', T('Newest', '最新'))}${opt('bytes', T('Smallest program', '最小程序'))}</select></label>
    <label class="search">${T('Search', '搜索')} <input id="f-q" type="search" placeholder="${T('Task, author, model', '任务、作者、模型')}" autocomplete="off"></label></div></div>
  <figure class="card" id="map-card"><figcaption><strong>${T('Score relative to the strongest neural baseline', '相对最强神经网络基线的得分')}</strong><span class="legend"><span><i class="k ahead"></i>${T('Ahead', '领先')}</span><span><i class="k level"></i>${T('Level', '持平')}</span><span><i class="k behind"></i>${T('Behind', '落后')}</span><span><i class="k ring"></i>${T('Hollow: community', '空心：社区')}</span></span></figcaption><div id="map"></div><p class="fine">${T('The scale is stretched around 100%, where most results are. Select a dot to open its row.', '刻度在 100% 附近拉宽，多数结果在那里。点圆点可打开对应条目。')}</p></figure>
  <div id="count" class="count" aria-live="polite"></div><div id="table" class="table"></div></section>
<section class="wrap" id="boards"><h2 class="big">${T('Contests', '分榜')}</h2><div class="grid" id="board-grid"></div></section>
<section class="wrap" id="checks"><h2 class="big">${T('Checks and limits', '质疑与审计')}</h2><p class="sub">${T('Audits, corrections and critiques that change how the numbers should be read.', '这些审计、更正和批评会影响你怎么看这些数字。')}</p><div class="audits" id="audits"></div></section>
<section class="wrap prose" id="method"><h2 class="big">${T('How to read this index', '怎么看这份索引')}</h2><div class="cols">
  <div><h3>${T('What counts', '收录标准')}</h3><p>${T('The program that makes the prediction must contain no neural network. Closed-form fits such as ridge regression, decision trees, lookup tables and search are allowed. An AI agent must have written or revised it using feedback from its runs.', '做预测的程序里不能有神经网络。岭回归等闭式拟合、决策树、查表和搜索可以用。程序须由 AI 智能体根据运行反馈编写或修改。')}</p><p>${T('A community entry must name heuristic learning or build on Weng’s posts. Programs that hide a small network are left out, however small they are.', '社区条目必须写明 heuristic learning，或基于翁家翌的文章。藏了小网络的程序不收，再小也不收。')}</p></div>
  <div><h3>${T('Relative score', '相对得分')}</h3><p>${T('For accuracy, return or win rate it is the program’s score divided by the baseline’s. For errors it is the baseline divided by the program. In a match, an even 50% is the baseline.', '准确率、回报、胜率用程序成绩除以基线；误差类反过来。对弈以 50% 为基线。')}</p><p>${T('A ratio puts different tasks on one page. It does not make them equally hard, and a baseline can be old or weak. Open a row to see every baseline and the caveats.', '比值能把不同任务放在一张图里，但不代表难度相同，基线也可能旧或弱。展开条目可看全部基线和说明。')}</p></div>
  <div><h3>${T('Evidence', '证据')}</h3><p>${T('<b>Code</b> means the program is public. <b>Paper</b> and <b>Post</b> mean we found a paper, or a post or article, and no public code. <b>Rechecked</b> means someone other than the author ran it again.', '<b>Code</b> 表示程序公开；<b>Paper</b> 和 <b>Post</b> 表示只找到论文或帖子；<b>Rechecked</b> 表示他人复测过。')}</p><p>${T('We copy numbers from the sources and do not rerun them.', '数字抄自原文，我们没有重跑。')}</p></div></div>
  <p class="actions"><a class="btn primary" href="${REPO}/issues/new?template=new-result.yml">${T('Add a result', '提交结果')}</a><a class="btn" href="${REPO}/blob/main/data/results.json">${T('Open the data file', '打开数据文件')}</a><a class="btn" href="${REPO}/issues/new?template=correction.yml">${T('Report an error', '报告错误')}</a></p></section>`;
const OUT = {ahead: T('ahead', '领先'), level: T('level', '持平'), behind: T('behind', '落后')};
// Position on a scale that is stretched around parity.
const K = 12, warp = r => Math.asinh(K * Math.log(r));

const state = {domain: '', origin: '', outcome: '', sort: 'overview', q: '', open: new Set(), all: false};
let R = [], S = {};

function visible() {
  const words = state.q.toLowerCase().split(/\s+/).filter(Boolean);
  return R.filter(r => (!state.domain || r.domain === state.domain) && (!state.origin || r.origin === state.origin)
    && (!state.outcome || r.out === state.outcome) && words.every(w => r.text.includes(w)));
}

/* ---------- gap map ---------- */
function drawMap(list) {
  const box = $('#map'), W = Math.max(300, box.clientWidth), narrow = W < 560, L = narrow ? 82 : 112, Rm = 16, r = narrow ? 4.2 : 5, gap = 1.6;
  const pts = list.filter(x => x.rel != null && !x.aggregate);
  if (!pts.length) { box.innerHTML = '<p class="fine">No result in this selection has a neural baseline.</p>'; return; }
  const lo = warp(.01), hi = warp(50), X = v => L + (warp(Math.min(50, Math.max(.01, v))) - lo) / (hi - lo) * (W - L - Rm);
  const rows = Object.keys(DOMAINS).filter(d => pts.some(p => p.domain === d));
  let y = 14, body = '', labels = '';
  for (const d of rows) {
    const P = pts.filter(p => p.domain === d).map(p => ({p, x: X(p.rel)})).sort((a, b) => a.x - b.x), placed = [];
    for (const a of P) for (let k = 0; ; k++) {
      const off = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (r + gap / 2);
      if (placed.every(q => (q.x - a.x) ** 2 + (q.off - off) ** 2 >= (2 * r + gap) ** 2)) { a.off = off; placed.push(a); break; }
    }
    const h = Math.max(...P.map(a => Math.abs(a.off))) + r + 9, cy = y + h;
    labels += `<text x="0" y="${cy + 4.5}" font-size="${narrow ? 12.5 : 14}" fill="var(--ink)">${DOMAINS[d]}</text>`;
    body += P.map(({p, x, off}) => {
      const c = `var(--${p.out})`, mark = p.origin === 'official' ? `fill="${c}" stroke="var(--card)" stroke-width="1"` : `fill="var(--card)" stroke="${c}" stroke-width="2"`;
      return `<g class="dot" data-id="${esc(p.id)}"><circle cx="${x.toFixed(1)}" cy="${(cy + off).toFixed(1)}" r="${p.origin === 'official' ? r + .5 : r - .5}" ${mark}/><circle cx="${x.toFixed(1)}" cy="${(cy + off).toFixed(1)}" r="${r + 3}" fill="transparent"/></g>`;
    }).join('');
    y = cy + h; labels += `<line x1="0" x2="${W}" y1="${y}" y2="${y}" stroke="var(--line)"/>`;
  }
  const T = narrow ? [[.01, '1%'], [.5, '50%'], [1, '100%'], [2, '2×'], [40, '40×']] : [[.01, '1%'], [.1, '10%'], [.5, '50%'], [.8, '80%'], [.95, '95%'], [1, '100%'], [1.05, '105%'], [1.25, '125%'], [2, '2×'], [10, '10×'], [40, '40×']];
  const grid = T.map(([v, t]) => `<line x1="${X(v)}" x2="${X(v)}" y1="4" y2="${y}" stroke="var(--${v === 1 ? 'ink2' : 'line'})" stroke-width="${v === 1 ? 1.5 : 1}" ${v === 1 ? 'stroke-dasharray="6 4"' : ''}/><text x="${X(v)}" y="${y + 18}" font-size="12.5" text-anchor="middle" fill="var(--ink2)">${t}</text>`).join('');
  box.innerHTML = `<svg viewBox="0 0 ${W} ${y + 26}" role="img" aria-label="Relative score of ${pts.length} results by field. The same values are in the table below.">${grid}${labels}${body}</svg>`;
}

/* ---------- table ---------- */
const chev = '<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
function relCell(rel, out, extra = '') {
  if (rel == null) return '<div class="rel c-rel"><div class="top"><small>No neural baseline</small></div></div>';
  const half = Math.min(1, Math.abs(warp(rel)) / warp(50)) * 50, left = rel < 1 ? 50 - half : 50;
  return `<div class="rel c-rel"><div class="top"><i class="k ${out}"></i>${relText(rel)} <small>${extra || OUT[out]}</small></div><div class="track"><i style="left:${left}%;width:${Math.max(half, .8)}%;background:var(--${out})"></i><b></b></div></div>`;
}
const tags = r => (r.recheck ? '<span class="tag">Rechecked</span>' : '') + (r.evidence !== 'code' ? `<span class="tag">${EVIDENCE[r.evidence]} only</span>` : '');
const short = day;
function row(r) {
  const open = state.open.has(r.id), base = r.best || (r.baselines || [])[0];
  return `<button type="button" class="tr${r.rel == null ? ' norel' : ''}" id="r-${esc(r.id)}" data-row="${esc(r.id)}" aria-expanded="${open}">
    <span class="c-task"><span class="t">${esc(r.task)}</span>${tags(r)}<span class="m" style="display:block">${esc(r.metric)}. ${esc(r.by)}${r.model ? ` with ${esc(r.model)}` : ''}, ${short(r.date)}</span></span>
    <span class="c-score num"><span class="lab">Code</span><span class="v">${num(r.score, r.unit, r.dec)}</span></span>
    <span class="c-base">${base ? `<span class="lab">${r.best ? 'Strongest network' : 'Baseline'}</span><span class="num">${num(base.score, r.unit, r.dec)}</span> <span class="m" style="display:block">${esc(base.name)}</span>` : '<span class="m">None reported</span>'}</span>
    ${relCell(r.rel, r.out)}<span class="c-size m num">${esc(sizeOf(r))}</span>${chev}</button>${open ? detail(r) : ''}`;
}
function detail(r) {
  const B = (r.baselines || []).map(b => ({n: b.name, s: KIND[b.kind], v: b.score}));
  const items = [{n: 'This program', v: r.score, code: true}, ...B].sort((a, b) => r.direction === 'lower' ? a.v - b.v : b.v - a.v);
  const facts = [['Author', r.by], ['Written by', r.model], ['Size', [r.bytes && `${r.bytes.toLocaleString('en-US')} bytes`, r.lines && `${r.lines.toLocaleString('en-US')} lines`, r.size].filter(Boolean).join(', ')], ['Language', r.language], ['Input', r.input], ['Trials', r.trials && r.trials.toLocaleString('en-US')], ['Cost', r.cost], ['Date', r.date], ['Evidence', EVIDENCE[r.evidence]], ['Link to heuristic learning', r.tie && TIE[r.tie]], ['Robot', r.hardware && 'Real robot']].filter(f => f[1]);
  const links = [['Source', r.source], ['Post', r.post], ['Code', r.code]].filter((l, i, a) => l[1] && a.findIndex(m => m[1] === l[1]) === i);
  return `<div class="detail"><div>${B.length ? `<p><b>${esc(r.metric)}</b>${r.direction === 'lower' ? ', lower is better' : ''}</p>${bars(items, {unit: r.unit, dec: r.dec})}` : `<p><b>${esc(r.metric)}</b>: ${num(r.score, r.unit)}</p>`}</div>
    <div>${r.note ? `<p>${esc(r.note)}</p>` : ''}${r.caveat ? `<p class="cav">${esc(r.caveat)}</p>` : ''}${r.recheck ? `<p>Rechecked by <a href="${href(r.recheck.url)}">${esc(r.recheck.by)}</a>: ${esc(r.recheck.result)}.</p>` : ''}
    <dl>${facts.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl><div class="links">${links.map(([k, u]) => `<a href="${href(u)}">${k}</a>`).join('')}</div></div></div>`;
}
const SORT = {
  // Large suites first, then the original results, then the rest by score.
  overview: (a, b) => (b.l?.length || 0) - (a.l?.length || 0) || (b.origin === 'official') - (a.origin === 'official') || SORT.rel(a, b),
  rel: (a, b) => (b.rel ?? -1) - (a.rel ?? -1) || a.task.localeCompare(b.task),
  date: (a, b) => b.date.localeCompare(a.date) || (b.rel ?? -1) - (a.rel ?? -1),
  bytes: (a, b) => (a.bytes ?? 1e12) - (b.bytes ?? 1e12)
};
function drawTable(list) {
  const flat = !!state.q || state.sort === 'bytes', groups = {}, items = [];
  for (const r of list) if (!flat && S[r.suite]) (groups[r.suite] ||= []).push(r); else items.push(r);
  for (const [id, l] of Object.entries(groups)) {
    if (l.length < 3) { items.push(...l); continue; }
    items.push({group: id, l: l.sort(state.sort === 'overview' ? SORT.rel : SORT[state.sort]), rel: median(l.map(r => r.rel)), date: l.map(r => r.date).sort().pop(), task: S[id].name});
  }
  items.sort(SORT[state.sort]);
  const LIMIT = innerWidth < 640 ? 20 : 28, cut = state.all ? items : items.slice(0, LIMIT);
  $('#count').textContent = `${list.length} ${list.length === 1 ? 'result' : 'results'}${Object.values(groups).some(l => l.length > 2) ? '. Results from one suite share a row.' : ''}`;
  $('#table').innerHTML = !items.length ? '<div class="empty">Nothing matches these filters. Clear the search or choose another field.</div>' :
    `<div class="tr th"><span>Task</span><span>Code</span><span>Strongest network</span><span>Relative score</span><span class="c-size">Size</span><span></span></div>` + cut.map(i => {
      if (!i.group) return row(i);
      const key = 'g:' + i.group, open = state.open.has(key), counts = tally(i.l).filter(x => x[1]), nets = counts.reduce((a, x) => a + x[1], 0),
        t = nets ? [...counts.map(([k, n]) => `${n} ${OUT[k]}`), nets < i.l.length && `${i.l.length - nets} without a network`].filter(Boolean).join(', ') : 'None reported';
      return `<button type="button" class="tr group" data-row="${key}" aria-expanded="${open}"><span class="c-task"><span class="t">${esc(i.task)}</span><span class="tag">${i.l.length} results</span><span class="m" style="display:block">${esc(S[i.group].blurb)}</span></span>
        <span class="c-score m"></span><span class="c-base m">${t}</span>${i.rel == null ? relCell(null) : relCell(i.rel, i.rel > 1 ? 'ahead' : i.rel < 1 ? 'behind' : 'level', `${T('median', '中位数')}<span class="mob">: ${t}</span>`)}<span class="c-size"></span>${chev}</button>${open ? `<div class="kids">${i.l.map(row).join('')}</div>` : ''}`;
    }).join('') + (items.length > cut.length ? `<button type="button" class="more" data-more>Show ${items.length - cut.length} more rows</button>` : '');
}

/* ---------- boards ---------- */
const openBoards = new Set();
function drawBoards() {
  const by = id => R.find(r => r.id === id), base = (r, n) => r.baselines.find(b => b.name.includes(n));
  const out = [], key = '<div class="legend"><span><i class="k sq ahead"></i>Program</span><span><i class="k sq net"></i>Baseline</span></div>';
  const card = (t, say, body, legend = true, cls = '') => out.push(`<article class="card board ${cls}"><h3>${t}</h3><p class="say">${say}</p>${legend ? key : ''}${body}</article>`);
  const i63 = by('weng-imagenet-63'), i62 = by('weng-imagenet-62'), ix = by('yan-imagenet-fusion');
  if (i63 && i62 && ix) card('ImageNet-1K, top-1 accuracy', 'Past AlexNet, and still short of ResNet-18. Weng bets that a program by the next model will pass it.', bars([
    {n: 'ResNet-18', v: base(i63, 'ResNet-18').score}, {n: 'Extended program', s: ix.by, v: +ix.score.toFixed(1), code: true}, {n: 'Program by GPT-6.3 Astra', s: i63.by, v: i63.score, code: true},
    {n: 'Program by GPT-6.2 Astra', s: i62.by, v: i62.score, code: true}, {n: 'AlexNet', v: base(i63, 'AlexNet').score}], {unit: '%', max: 100, dec: 1}));
  const g63 = by('weng-go-63-pachi'), g62 = by('weng-go-62-pachi');
  if (g63 && g62) card('19×19 Go, win rate against Pachi 500', 'The program plays far better than the model that wrote it. An even match is 50%.', bars([
    {n: 'Program by GPT-6.3 Astra', s: '512 games', v: g63.score, code: true}, {n: 'GPT-6.3 Astra itself', s: '32 games, model picks each move', v: base(g63, 'itself').score}, {n: 'Program by GPT-6.2 Astra', s: '512 games', v: g62.score, code: true}], {unit: '%', max: 100, dec: 1}));
  const race = (suite, id, title, say, sub, head) => {
    const L = R.filter(r => r.suite === suite && r.bytes).sort((a, b) => a.bytes - b.bytes), n = openBoards.has(id) ? L.length : 10;
    if (L.length) card(title, say, bars(L.slice(0, n).map(r => ({n: r.by, s: sub(r), v: r.bytes, code: true})), {show: i => size(i.v), max: L[L.length - 1].bytes}) + (L.length > 10 ? `<button type="button" class="more" data-board="${id}">${n > 10 ? 'Show fewer' : `Show all ${L.length}`}</button>` : ''), false);
  };
  race('mnist-95', 'mnist', 'MNIST in the fewest bytes', 'Every entry passes 95% on the 10,000 test digits. The language decides much of the size, so compare within one.', r => `${r.language}, ${r.score}%`);
  const ag = R.filter(r => r.suite === 'heuristic-nlp-agents').sort((a, b) => b.score - a.score);
  if (ag.length) card('Which model writes the best language programs?', 'Mean share of a fine-tuned Transformer’s score over 15 benchmarks. Each model had three rounds.', bars(ag.map(r => ({n: r.model, v: r.score, code: true})), {unit: '%', max: 100, dec: 1}), false);
  const fam = [['Text classification', ['ag-news', 'imdb', 'sst2']], ['Sentence pairs', ['snli', 'mrpc', 'stsb']], ['Sequence labeling', ['conll2003', 'ud-ewt-pos', 'wnut17']], ['Machine translation', ['multi30k-en-de', 'iwslt2017-en-de', 'opus-books-en-fr']], ['Extractive QA', ['squad-v1', 'squad-v2', 'adversarial-qa']]]
    .map(([n, ids]) => { const l = ids.map(i => by('nlp-' + i)).filter(Boolean); return {n, s: l.map(r => r.task).join(', '), v: +(l.reduce((a, r) => a + r.rel, 0) / l.length * 100).toFixed(1), code: true}; }).filter(f => !isNaN(f.v)).sort((a, b) => b.v - a.v);
  if (fam.length) card('Where language programs hold up', 'Share of the neural score by task family, for programs by Claude Opus 5.6. Counting words goes far in classification and not in question answering.', bars(fam, {unit: '%', max: 100, dec: 1}), false);
  $('#board-grid').innerHTML = out.join('');
}
function drawAudits(A) {
  $('#audits').innerHTML = A.map(a => `<article><h3>${esc(a.title)}</h3><p>${esc(a.text)}</p><a class="by" href="${href(a.url)}">${esc(a.by)}, ${short(a.date)}</a></article>`).join('');
}

/* ---------- wiring ---------- */
function drawChips() {
  const c = d => R.filter(r => !d || r.domain === d).length;
  $('#domains').innerHTML = ['', ...Object.keys(DOMAINS).filter(c)].map(d => `<button type="button" data-d="${d}" aria-pressed="${state.domain === d}">${d ? DOMAINS[d] : 'All fields'}<span>${c(d)}</span></button>`).join('');
}
function draw() { const l = visible(); drawMap(l); drawTable(l); }
function toggle(id) { state.open.has(id) ? state.open.delete(id) : state.open.add(id); drawTable(visible()); document.querySelector(`[data-row="${CSS.escape(id)}"]`)?.focus({preventScroll: true}); }
function reveal(id) {
  const r = R.find(x => x.id === id); if (!r) return;
  state.all = true; state.open.add(id); if (r.suite) state.open.add('g:' + r.suite);
  drawTable(visible()); const el = document.getElementById('r-' + id); el?.scrollIntoView({block: 'center'}); el?.focus({preventScroll: true});
}
function wire() {
  $('#domains').onclick = e => { const b = e.target.closest('button'); if (!b) return; state.domain = b.dataset.d; state.all = false; drawChips(); draw(); };
  for (const [id, k] of [['#f-origin', 'origin'], ['#f-outcome', 'outcome'], ['#f-sort', 'sort']]) $(id).onchange = e => { state[k] = e.target.value; state.all = false; draw(); };
  $('#f-q').oninput = e => { state.q = e.target.value; state.all = false; draw(); };
  $('#table').onclick = e => { if (e.target.closest('[data-more]')) { state.all = true; return drawTable(visible()); } const b = e.target.closest('[data-row]'); if (b) toggle(b.dataset.row); };
  $('#board-grid').onclick = e => { const b = e.target.closest('[data-board]'); if (b) { openBoards.has(b.dataset.board) ? openBoards.delete(b.dataset.board) : openBoards.add(b.dataset.board); drawBoards(); } };
  const tip = $('#tip'), map = $('#map');
  map.onpointermove = e => {
    const g = e.target.closest('.dot'); if (!g) { tip.hidden = true; return; }
    const r = R.find(x => x.id === g.dataset.id);
    tip.innerHTML = `<b>${esc(r.task)}</b>${num(r.score, r.unit, r.dec)} against ${num(r.best.score, r.unit, r.dec)} for ${esc(r.best.name)}<br>${relText(r.rel)} of the baseline. ${esc(r.by)}`; tip.hidden = false;
    const b = tip.getBoundingClientRect(); tip.style.left = Math.min(innerWidth - b.width - 8, Math.max(8, e.clientX + 14)) + 'px'; tip.style.top = (e.clientY - b.height - 14 < 8 ? e.clientY + 18 : e.clientY - b.height - 14) + 'px';
  };
  map.onpointerleave = () => { tip.hidden = true; };
  map.onclick = e => { const g = e.target.closest('.dot'); if (g) { tip.hidden = true; reveal(g.dataset.id); } };
  const redraw = () => drawMap(visible()); addEventListener('themechange', redraw); let w = innerWidth, id; addEventListener('resize', () => { if (innerWidth === w) return; w = innerWidth; clearTimeout(id); id = setTimeout(() => drawMap(visible()), 120); });
}
try {
  const [a, b, c] = await load('results.json', 'suites.json', 'audits.json');
  R = a.map(enrich).map(r => { r.text = [r.task, r.by, r.model, r.metric, r.suite, r.track, DOMAINS[r.domain], r.note, ...(r.baselines || []).map(b => b.name)].join(' ').toLowerCase(); return r; }); S = b;
  drawChips(); wire(); draw(); drawBoards(); drawAudits(c);
  if (location.hash.startsWith('#r-')) reveal(location.hash.slice(3)); else if (location.hash) document.querySelector(location.hash)?.scrollIntoView();
} catch (e) {
  fail($('#table'), e);
}
