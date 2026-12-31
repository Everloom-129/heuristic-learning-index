import {$, T, chrome, load, enrich, bars, size, sizeOf, num, day, esc, href, lang, TRACKS, ROOT, REPO, loop, calm, fail} from './core.js';
import {penStage, letterStage} from './stage.js';
import {Walker, trials, drawWalker} from './walker.js';
const key = document.body.dataset.track, L = a => a[lang === 'zh' ? 1 : 0]; chrome(key);

/* ---------- write a walking rule ---------- */
function lab(el) {
  const p = {a: .2, T: .36, fast: .36, max: .45}, S = [['a', 0, .5, .01, T('Step gain', '步长系数')], ['T', .14, .5, .01, T('Step time', '步频周期')], ['fast', .14, .5, .01, T('Step time when pushed', '受推时周期')], ['max', .2, .6, .01, T('Longest step', '最大步长')]];
  el.innerHTML = `<div class="stage-main"><canvas aria-label="${T('A walking sheet of code', '会走路的代码纸')}"></canvas><div class="hud"><b class="clock"></b><span class="say"></span></div><div class="ctl"><button class="btn l" type="button">${T('Shove left', '往左推')}</button><button class="btn r" type="button">${T('Shove right', '往右推')}</button><button class="btn primary go" type="button">${T('Let it learn', '让它自己学')}</button></div></div>
    <div class="stage-side"><h3>${T('Your rule', '你的规则')}</h3><pre class="prog small"><code class="src"></code></pre><div class="knobs">${S.map(([k, a, b, s, n]) => `<label>${n}<input type="range" data-k="${k}" min="${a}" max="${b}" step="${s}"><output></output></label>`).join('')}</div>
    <div class="dots" role="img"></div><ol class="log" aria-live="polite"></ol><p class="fine">${T('A toy: a point mass on one leg at a time, 40 fixed shoves of up to 5.5 m/s. "Let it learn" changes one number, reruns the shoves and keeps what helps. It is not one of the listed entries.', '这是玩具模型：质点加单腿支撑，40 次固定推力，最大 5.5 m/s。"让它自己学"每次改一个数，重跑推力测试，有用就留下。它不是榜单里的条目。')}</p></div>`;
  const cv = $('canvas', el); let w = new Walker({...p}), score = 0, down = 0, timer = 0;
  const f = v => v.toFixed(2).replace(/^0/, ''), src = () => `foot = x + ${f(p.a)}*v\nT = ${f(p.fast)} if pushed else ${f(p.T)}\nstep = min(step, ${f(p.max)})`;
  const test = q => { const r = trials(q); return [r.filter(Boolean).length, r]; };
  const show = r => { $('.src', el).textContent = src(); el.querySelectorAll('input').forEach(i => { i.value = p[i.dataset.k]; i.nextElementSibling.value = p[i.dataset.k].toFixed(2); }); $('.dots', el).innerHTML = r.map(o => `<i class="${o ? 'ok' : ''}"></i>`).join(''); $('.dots', el).setAttribute('aria-label', `${score} / 40`); $('.clock', el).textContent = `${score} / 40`; $('.say', el).textContent = T('shoves survived', '次推力挺住了'); };
  const apply = () => { let r; [score, r] = test(p); Object.assign(w.p, p); show(r); };
  const say = t => { $('.log', el).insertAdjacentHTML('afterbegin', `<li>${t}</li>`); while ($('.log', el).children.length > 5) $('.log', el).lastChild.remove(); };
  el.querySelectorAll('input').forEach(i => { i.oninput = () => { stop(); p[i.dataset.k] = +i.value; apply(); }; });
  const stop = () => { clearInterval(timer); timer = 0; $('.go', el).textContent = T('Let it learn', '让它自己学'); };
  $('.go', el).onclick = () => {
    if (timer) return stop(); let miss = 0; $('.go', el).textContent = T('Stop', '停'); $('.log', el).innerHTML = '';
    timer = setInterval(() => {
      const [k, a, b, , n] = S[Math.floor(Math.random() * S.length)], q = {...p}; q[k] = Math.round(Math.max(a, Math.min(b, p[k] + (Math.random() - .5) * (b - a) * .7)) * 100) / 100; if (q[k] === p[k]) return; const [s] = test(q);
      if (s > score) { say(`${n} ${f(p[k])} → ${f(q[k])}: <b>${s} / 40</b>, ${T('kept', '保留')}`); Object.assign(p, q); apply(); w.shove(Math.random() < .5 ? 2 : -2); miss = 0; } else { say(`${n} ${f(p[k])} → ${f(q[k])}: ${s} / 40, ${T('undone', '撤销')}`); miss++; }
      if (score === 40 || miss > 45) { say(score === 40 ? T('Nothing knocks it over now. Your turn.', '现在推不倒了，换你来。') : T('No single change helps any more.', '再改哪个数都没有提升了。')); stop(); }
    }, 260);
  };
  const go = d => { cv.dataset.go = 1; w.shove(d * 2.2); }; $('.l', el).onclick = () => go(-1); $('.r', el).onclick = () => go(1); cv.onclick = e => go(e.offsetX < cv.clientWidth / 2 ? 1 : -1);
  apply(); loop(cv, dt => { if (!(calm && !cv.dataset.go)) w.tick(dt); if (w.fallen && (down += dt) > 1.3) { down = 0; w = new Walker({...p}); } drawWalker(cv, w, {floor: cv.clientWidth < 420 ? 148 : 112, scale: Math.min(cv.clientWidth / 3.4, (cv.clientHeight - 190) / 1.75)}); });
}

/* ---------- charts ---------- */
function race(R, start) {
  const t0 = Date.parse(start), P = R.filter(r => r.time && r.bytes && r.score >= 99).map(r => ({r, h: (Date.parse(r.time) - t0) / 36e5})).filter(p => p.h > 0).sort((a, b) => a.h - b.h), W = 900, H = 340, l = 58, b = 34, top = 24, end = Math.ceil(P[P.length - 1].h / 6) * 6 + 5;
  const x = h => l + h / end * (W - l - 24), lo = Math.log(700), hi = Math.log(12000), y = v => top + (hi - Math.log(v)) / (hi - lo) * (H - top - b); let best = 1e9; const rec = P.filter(p => p.r.bytes < best && (best = p.r.bytes));
  let d = `M${x(rec[0].h)} ${y(rec[0].r.bytes)}`; rec.slice(1).forEach(p => { d += `H${x(p.h)}V${y(p.r.bytes)}`; }); d += `H${x(end - 1)}`;
  return `<div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${T('Program size against hours since the challenge', '程序大小随挑战发布后时间的变化')}">${[1000, 2000, 5000, 10000].map(v => `<line x1="${l}" x2="${W - 10}" y1="${y(v)}" y2="${y(v)}" class="grid"/><text x="${l - 9}" y="${y(v) + 4}" text-anchor="end">${v / 1000} kB</text>`).join('')}${Array.from({length: Math.floor(end / 6) + 1}, (_, i) => `<text x="${x(i * 6)}" y="${H - 8}" text-anchor="middle">${i * 6} h</text>`).join('')}
    <path d="${d}" class="record" pathLength="1"/>${P.map(p => { const top3 = rec.includes(p); return `<g class="pt${top3 ? ' rec' : ''}" style="--i:${(p.h / end).toFixed(3)}"><circle cx="${x(p.h)}" cy="${y(p.r.bytes)}" r="${top3 ? 7.5 : 5}"/><title>${esc(p.r.by)}: ${size(p.r.bytes)}, ${p.h.toFixed(1)} h</title>${top3 ? `<text x="${x(p.h) + (x(p.h) > W * .7 ? -12 : 12)}" y="${y(p.r.bytes) - 11}" text-anchor="${x(p.h) > W * .7 ? 'end' : 'start'}" class="lab">${esc(p.r.by)}, ${size(p.r.bytes)}</text>` : ''}</g>`; }).join('')}</svg></div><p class="fine">${T('Hours after the challenge was posted. The size axis is logarithmic. Entries without a dated post are only in the table.', '横轴是挑战发布后的小时数，纵轴为对数刻度。没有带时间的帖子的条目只列在下表。')}</p>`;
}
const cellText = {yes: T('Yes', '是'), no: T('No', '否'), part: T('Partly', '部分')}, sign = {yes: '<path d="M5 13l4.5 4.5L19 7"/>', no: '<path d="M6 6l12 12M18 6L6 18"/>', part: '<path d="M5 12h14"/>'};
const barTable = (B, R) => `<div class="scroll"><table class="bar-table"><thead><tr><th>${T('Attempt', '尝试')}</th>${B.columns.map(c => `<th>${L(c)}</th>`).join('')}</tr></thead><tbody>${B.rows.map(r => { const e = R.find(x => x.id === r.id); return `<tr><th><a href="${href(e?.source)}">${L(r.name)}</a><small>${esc(e?.by || '')}</small></th>${r.cells.map(c => { const [k, a, z] = Array.isArray(c) ? c : [c]; return `<td class="${k}"><svg viewBox="0 0 24 24" aria-hidden="true">${sign[k]}</svg><span>${esc((lang === 'zh' ? z || a : a) || cellText[k])}</span></td>`; }).join('')}</tr>`; }).join('')}</tbody></table></div>`;

/* ---------- leaderboard ---------- */
const TIE = {named: T('names heuristic learning', '写明 heuristic learning'), cited: T('cites Weng’s work', '引用翁家翌的工作'), endorsed: T('shared by Weng as an example', '翁家翌转发为例')};
const pct = r => r.unit === '%' ? r.score : -1, SORTS = {top: (a, b) => pct(b) - pct(a) || (b.trials || 0) - (a.trials || 0), small: (a, b) => (a.bytes || 1e12) - (b.bytes || 1e12), new: (a, b) => b.date.localeCompare(a.date), real: (a, b) => !!b.hardware - !!a.hardware || SORTS.top(a, b)};
function board(el, R, first) {
  const names = {top: T('Highest success', '成功率'), small: T('Smallest', '最小'), new: T('Newest', '最新'), ...(R.some(r => r.hardware) ? {real: T('Real robots first', '真机优先')} : {})}; let sort = first, all = false;
  const draw = () => {
    const l = R.slice().sort(SORTS[sort]), N = all ? l.length : 12;
    el.innerHTML = `<div class="chips">${Object.entries(names).map(([k, n]) => `<button type="button" data-s="${k}" aria-pressed="${k === sort}">${n}</button>`).join('')}</div><ol class="lb">${l.slice(0, N).map((r, i) => `<li><span class="rank">${i + 1}</span><div class="who"><a href="${href(r.source)}">${esc(r.by)}</a>${r.hardware ? `<span class="tag hot">${T('Real robot', '真机')}</span>` : ''}${r.recheck ? `<span class="tag">${T('Rerun by others', '他人复测')}</span>` : ''}${r.origin === 'official' ? `<span class="tag">${T('Original', '原作')}</span>` : ''}<small>${key === 'jepa' ? [r.model, day(r.date)].filter(Boolean).map(esc).join(', ') : `${esc(r.task)}. ${esc(r.metric)}`}</small></div>
      <div class="val"><b>${num(r.score, r.unit, r.dec)}</b>${r.unit === '%' ? `<i class="mini"><u style="width:${Math.min(100, r.score)}%"></u></i>` : ''}</div><div class="meta"><b>${esc(sizeOf(r) || r.size || '')}</b><small>${[r.input && `${T('Sees', '输入')}: ${esc(r.input)}`, r.trials && `${r.trials.toLocaleString('en-US')} ${T('trials', '次试验')}`].filter(Boolean).join('<br>')}</small></div>
      <details><summary>${T('Details', '详情')}</summary><div>${r.note ? `<p>${esc(r.note)}</p>` : ''}${r.caveat ? `<p class="cav">${esc(r.caveat)}</p>` : ''}${r.recheck ? `<p>${T('Rerun by', '复测')} <a href="${href(r.recheck.url)}">${esc(r.recheck.by)}</a>: ${esc(r.recheck.result)}.</p>` : ''}<p class="fine">${[r.model && `${T('Written by', '编写模型')} ${esc(r.model)}`, day(r.date), r.evidence === 'code' ? T('code is public', '代码公开') : T('post only', '仅有帖子'), r.tie && TIE[r.tie]].filter(Boolean).join(', ')}. ${[['Source', '出处', r.source], ['Post', '帖子', r.post], ['Code', '代码', r.code]].filter((x, i, a) => x[2] && a.findIndex(y => y[2] === x[2]) === i).map(x => `<a href="${href(x[2])}">${T(x[0], x[1])}</a>`).join(' ')}</p></div></details></li>`).join('')}</ol>${l.length > N ? `<button type="button" class="btn all">${T(`Show all ${l.length}`, `显示全部 ${l.length} 条`)}</button>` : ''}`;
    el.querySelectorAll('[data-s]').forEach(b => { b.onclick = () => { sort = b.dataset.s; draw(); }; }); const a = $('.all', el); if (a) a.onclick = () => { all = true; draw(); };
  }; draw();
}

try {
  const [tr, all] = await load('tracks.json', 'results.json'), t = tr[key], R = all.map(enrich), mine = R.filter(r => r.track === key), by = id => R.find(r => r.id === id);
  document.title = `${t.title[0]} | Heuristic Learning Index`;
  const nets = mine.filter(r => r.best && /^weng-mujoco/.test(r.id)), lead = key === 'locomotion' ? mine.filter(r => !r.best) : mine;
  const middle = {
    hands: () => { const L0 = [['weng-pen-spin', T('Jiayi Weng, 365 B', '翁家翌，365 B'), T('one look, 1,024 drops', '只看一眼，1,024 次')], ['hand-pen-1000', 'bingj1e, 1,000 B', T('one look, 1,024 drops', '只看一眼，1,024 次')], ['hand-rehearsal', 'ArtificialZeng', T('one look plus a short simulation, 256 drops', '一眼加短时仿真预演，256 次')], ['hand-rulf', 'AmingIn_AI', T('full simulator state', '完整仿真状态')]].map(([i, n, s]) => ({n, s, v: by(i).score, code: true})), u = by('weng-pen-spin').best; return `<h2 class="big">${T('One pen, four programs', '一支笔，四个程序')}</h2><p class="sub">${T('Share of drops that spin for a full minute.', '转满一分钟的落笔比例。')}</p><div class="card">${bars([...L0.sort((a, b) => b.v - a.v), {n: T('Unitree’s network', '宇树的网络'), s: T('trained for a different start, pen already in hand', '训练时笔已在手中，起点不同'), v: u.score}], {unit: '%', max: 100, dec: 1})}</div>`; },
    jepa: () => { const b = mine.filter(r => r.time && r.bytes && r.score >= 99).sort((a, c) => a.bytes - c.bytes || a.time.localeCompare(c.time))[0], h = Math.round((Date.parse(b.time) - Date.parse(t.start)) / 36e5); return `<h2 class="big">${T(`${b.bytes.toLocaleString('en-US')} bytes, and holding`, `${b.bytes.toLocaleString('en-US')} 字节，还没人打破`)}</h2><p class="sub">${T(`${esc(b.by)} set the record about ${h} hours after the challenge. Each dot is a program that passed at least 99% of its trials.`, `挑战发布约 ${h} 小时后，${esc(b.by)} 创下纪录。每个点都是一个成功率不低于 99% 的程序。`)}</p><div class="card">${race(mine, t.start)}</div>`; },
    locomotion: () => `<h2 class="big">${T('Who has done it for real?', '谁在真机上做到了？')}</h2><p class="sub">${T('Three attempts we could check, against the challenge’s own bar. Nobody has cleared all of it yet.', '我们能核实的三次尝试，按挑战自己的标准对照。目前还没有人全部达标。')}</p><div class="card">${barTable(t.bar, R)}</div><h2 class="big gap">${T('In simulation, against trained nets', '仿真里对训练好的网络')}</h2><p class="sub">${T('Weng’s MuJoCo programs, as a share of the trained policy’s return. 100% is level.', '翁家翌的 MuJoCo 程序得分占训练策略的比例，100% 为持平。')}</p><div class="card">${bars(nets.sort((a, b) => b.rel - a.rel).map(r => ({n: r.task.replace('MuJoCo ', ''), s: r.best.name.split(',')[0], v: +(r.rel * 100).toFixed(1), code: true})), {unit: '%', max: 125, dec: 1})}</div>`
  }[key]();
  $('#main').innerHTML = `<section class="wrap track-head"><div><h1>${L(t.title)}</h1><p class="lede">${L(t.lede)}</p><p class="origin"><a href="${href(t.origin.url)}">${L(t.origin.text)}</a><span>${mine.length} ${T('results', '条结果')}</span></p></div><img src="${ROOT}assets/art/${TRACKS[key].art}.webp" alt=""></section>
    <section class="wrap"><div class="stage" id="stage"></div></section><section class="wrap">${middle}</section>
    <section class="wrap"><h2 class="big">${T('Leaderboard', '榜单')}</h2><p class="sub">${T('Every entry names heuristic learning or builds on Weng’s work. We checked each one.', '每条都写明 heuristic learning，或基于翁家翌的工作。我们逐条核对过。')}</p>${key === 'hands' ? `<p class="sub">${T('Different tasks share this list, so read the task before the rank.', '榜单里混有不同任务，先看任务再看名次。')}</p>` : ''}<div id="board"></div></section>
    <section class="wrap two"><div><h2>${L(t.rules[0])}</h2><ul class="rules">${t.rules.slice(1).map(r => `<li>${L(r)}</li>`).join('')}</ul></div><div><h2>${T('Play the authors’ own demos', '玩作者自己的演示')}</h2><ul class="new">${t.play.map(p => `<li><a href="${href(p.url)}">${esc(p.name)}</a><span>${esc(p.by)}. ${L(p.what)}</span></li>`).join('')}</ul><p class="actions"><a class="btn primary" href="${REPO}/issues/new?template=new-result.yml">${T('Add your result', '提交你的结果')}</a></p></div></section>`;
  const ch = $('.chart'); if (ch) new IntersectionObserver(([e], o) => { if (e.isIntersecting) { ch.classList.add('go'); o.disconnect(); } }, {threshold: .4}).observe(ch);
  board($('#board'), lead, {hands: 'top', jepa: 'small', locomotion: 'real'}[key]);
  const st = $('#stage'); await {hands: penStage, jepa: letterStage, locomotion: lab}[key](st);
} catch (e) { fail($('#main'), e); }
