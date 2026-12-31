import {$, T, chrome, load, enrich, tally, compared, size, day, esc, href, TRACKS, ROOT, REPO, loop, calm, fail} from './core.js';
import {Walker, VERSIONS, bench, drawWalker} from './walker.js';
if (/^#r-/.test(location.hash)) { location.replace(`${ROOT}results/${location.hash}`); await new Promise(() => {}); }
chrome('home');
$('#main').innerHTML = `
<section class="hero"><div class="wrap"><h1>Heuristic<br>Learning<br>Index</h1><p class="lede">${T('A coding agent writes a program. It falls over. The agent edits the code. No neural network inside, ever.', '编程智能体写一个程序，摔倒，改代码，再来。程序里始终没有神经网络。')}</p></div>
  <div class="walkway"><canvas id="walk" role="img" aria-label="${T('A walking sheet of code. Select it to push it.', '一张会走路的代码纸，点它就能推。')}"></canvas>
    <div class="wrap walk-in"><div class="rule"><span id="ver"></span><code id="rule"></code><small id="why"></small></div><div class="shoves"><button class="btn" id="left" type="button">${T('Shove left', '往左推')}</button><button class="btn primary" id="right" type="button">${T('Shove right', '往右推')}</button></div></div></div></section>
<section class="wrap"><h2 class="big">${T('Three tracks', '三条赛道')}</h2><div class="panels" id="panels"></div></section>
<section class="wrap versus"><img src="${ROOT}assets/art/race.webp" alt="" width="900" height="666" loading="lazy"><div><h2 class="big">${T('Code against nets', '代码对网络')}</h2><div id="score"></div><p><a class="btn" href="${ROOT}results/">${T('See all results', '查看全部结果')}</a></p></div></section>
<section class="wrap two"><div><h2>${T('Just in', '最新')}</h2><ul class="new" id="new"></ul></div><div><h2>${T('Add yours', '提交你的结果')}</h2><p>${T('Name heuristic learning in your post or README, publish the code, and send the link. Losses count too.', '在帖子或 README 里写明 heuristic learning，公开代码，把链接发来。输给网络的结果也收。')}</p><p class="actions"><a class="btn primary" href="${REPO}/issues/new?template=new-result.yml">${T('Fill in the form', '填写表单')}</a><a class="btn" href="${REPO}#add-a-result">${T('Open a pull request', '提 PR')}</a></p></div></section>`;

/* the walking code */
let v = 0, w = new Walker(VERSIONS[0]), note = '', wait = 0, best = 0;
const max = VERSIONS.map(p => bench(p));
function show() { const p = VERSIONS[v]; $('#ver').textContent = `${T('Version', '第')} ${v + 1}${T('', ' 版')}`; $('#rule').textContent = p.rule; $('#why').textContent = note || T(`Survives ${max[v]} of 40 test shoves. ${v === VERSIONS.length - 1 ? 'Try to knock it over.' : v < 2 ? '' : 'Push it.'}`, `40 次测试推力挺住 ${max[v]} 次。${v === VERSIONS.length - 1 ? '试试把它推倒。' : v < 2 ? '' : '推它一把。'}`); }
function shove(d) { if (w.fallen) return; const k = d * (v < 3 ? 1.9 : v < 4 ? 2.9 : 3.2); best = Math.max(best, Math.abs(k)); w.shove(k); }
const cv = $('#walk');
loop(cv, dt => {
  if (calm && !cv.dataset.go) { if (!cv.dataset.once) { v = VERSIONS.length - 1; w = new Walker(VERSIONS[v]); w.t = .1; show(); cv.dataset.once = 1; } drawWalker(cv, w); return; }
  w.tick(dt);
  if (w.fallen && !wait) { wait = 1.5; note = VERSIONS[v].why[T(0, 1)]; if (v === VERSIONS.length - 1) note = T('You knocked over the last version. Same code, another try.', '最后一版也被你推倒了。代码不变，再来一次。'); show(); }
  if (wait) { wait -= dt; if (wait <= 0) { wait = 0; note = ''; v = Math.min(VERSIONS.length - 1, v + 1); w = new Walker(VERSIONS[v]); show(); } }
  drawWalker(cv, w);
});
const go = d => { cv.dataset.go = 1; shove(d); };
$('#left').onclick = () => go(-1); $('#right').onclick = () => go(1); cv.onclick = e => go(e.offsetX < cv.clientWidth / 2 ? 1 : -1); show();

try {
  const [all, tr] = await load('results.json', 'tracks.json'), R = all.map(enrich), of = k => R.filter(r => r.track === k);
  const small = (l, min) => l.filter(r => r.bytes && r.unit === '%' && r.score >= min).sort((a, b) => a.bytes - b.bytes)[0];
  const pen = R.find(r => r.id === 'weng-pen-spin'), five = small(of('jepa'), 99);
  const facts = {hands: [size(pen.bytes), T(`spin a pen for a minute, ${pen.score}% of the time`, `就能把笔转满一分钟，成功率 ${pen.score}%`)], jepa: [size(five.bytes), T('do five two-arm tasks in simulation', '在仿真里完成五个双臂任务')], locomotion: [T(`${tr.locomotion.bar.rows.length} real-robot attempts.`, `${tr.locomotion.bar.rows.length} 次真机尝试。`), T('Nobody has cleared the full bar yet', '完整标准还没人达到')]};
  $('#panels').innerHTML = Object.entries(TRACKS).map(([k, t]) => `<a class="panel" href="${ROOT}${t.path}"><img src="${ROOT}assets/art/${t.art}.webp" alt="" loading="lazy"><h3>${t.name}</h3><p><b>${facts[k][0]}</b> ${facts[k][1]}</p><span class="go">${T(tr[k].cta[0], tr[k].cta[1])}</span><small>${of(k).length} ${T('results', '条结果')}</small></a>`).join('');
  const C = compared(R), t = Object.fromEntries(tally(C)), off = R.filter(r => r.origin === 'official').length;
  $('#score').innerHTML = `<p class="head">${T(`Code is ahead of the strongest neural baseline in ${t.ahead} of ${C.length} comparisons.`, `和最强的神经网络基线比，${C.length} 组对比中代码领先 ${t.ahead} 组。`)}</p><div class="seg" role="img" aria-label="${t.ahead} / ${t.level} / ${t.behind}">${Object.entries(t).map(([k, n]) => `<span class="${k}" style="flex:${n}">${n}</span>`).join('')}</div><div class="legend"><span><i class="k ahead"></i>${T('Ahead', '领先')}</span><span><i class="k level"></i>${T('Level', '持平')}</span><span><i class="k behind"></i>${T('Behind', '落后')}</span></div><p class="fine">${T(`${R.length} results: ${off} by Jiayi Weng, ${R.length - off} by the community. Each one links to its source.`, `共 ${R.length} 条结果：翁家翌 ${off} 条，社区 ${R.length - off} 条，每条都有出处。`)}</p>`;
  const seen = {}, title = r => r.track === 'jepa' ? T(`Five robot tasks in ${size(r.bytes || 0)}`, `${size(r.bytes || 0)} 完成五个机器人任务`) : r.task;
  $('#new').innerHTML = R.filter(r => r.origin !== 'official' && !r.aggregate).sort((a, b) => b.date.localeCompare(a.date) || (a.bytes || 1e9) - (b.bytes || 1e9)).filter(r => { const k = r.suite || r.by; seen[k] = (seen[k] || 0) + 1; return seen[k] <= (r.track === 'locomotion' ? 2 : 1); }).slice(0, 7).map(r => `<li><a href="${ROOT}results/#r-${esc(r.id)}">${esc(title(r))}</a><span>${esc(r.by)}, ${day(r.date)}</span></li>`).join('');
} catch (e) { fail($('#panels'), e); }
