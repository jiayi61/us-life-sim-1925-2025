// ═══════════════════════════════════════════════════════════════
// 💼 事业页：直接铺在页面上，分两个子页
//  · 我的工作：现在这份工作和它的升职路线；右边一小块简历，加上三个去向（求职、读书、辞职）
//  · 求职市场：左边是岗位表（可以筛选；按起薪、升到顶的年薪、工时、时薪、录取机会排序），
//    右边是选中岗位的详情：录取概率、三级晋升路线、入行渠道
// ═══════════════════════════════════════════════════════════════
function careerPage(){
  const n = S.apps.filter(a => a.stage === 'offer' || a.stage === 'interview').length;
  const nav = subnav('career', [['me', '💼 我的工作'], ['jobs', '🔎 求职市场', n || '']],
    `⚡ 精力还剩 ${Math.round(S.energy)} · 投简历 ⚡${ECOST.apply} · 面试 ⚡${ECOST.interview}`);
  return `<div class="pg">${nav}${SUB.career === 'jobs' ? jobsPage() : careerMe()}</div>`;
}
// 现在最有把握的岗位
function bestJob(){
  if (S.mil) return null;
  const Y = S.year;
  return Object.keys(OCC).filter(k => occOpen(k, Y) && !occCheck(S, k)).map(k => ({ k, p: jobOdds(S, k, Y, S.q).p })).sort((a, b) => b.p - a.p)[0] || null;
}

// ═════════ 我的工作 ═════════
function careerMe(){
  const best = bestJob();
  const st = `<section class="pn sun"><h3>💼 现在 <small>工作、读书、兵役</small></h3>${statusLine(true)}</section>`;
  const apps = S.apps.length ? `<section class="pn"><h3>📮 本季的申请</h3><div class="pn-b">${S.apps.map(appRow).join('')}</div></section>` : '';
  return `<div class="pgb c32"><div class="col">${st}${ladderPanel(best)}</div><div class="col">${cvBox()}${apps}${careerBtns(best)}</div></div>`;
}
// 现在这份工作的升职路线：三级阶梯、下一步怎么升、升到顶能拿多少
function ladderPanel(best){
  const j = S.job, Y = S.year;
  if (!j){
    return `<section class="pn grow"><h3>🪜 升职路线</h3><div class="pn-b">
      <p>你现在没有工作。每个职业都分三级：入门 → 中级 → 高级；怎么升、要几年，每一行都不一样。</p>
      ${best ? `<p>现在最有把握的是 ${OCC[best.k].icon} <b>${OCC[best.k].name}</b>（录取约 ${pc(best.p)}）：</p>${ladderHTML(best.k)}` : ''}
      <button class="btn small" onclick="goSub('career','jobs')">🔎 去求职市场，看每个职业的路线</button></div></section>`;
  }
  const o = OCC[j.key], pf = j.pf || 1, p = promoOdds();
  const ls = typeof ladderStatus === 'function' ? ladderStatus(p) : '';
  const next = ls.includes('<br>') ? ls.slice(ls.indexOf('<br>') + 4) : '⭐ 已经是这一行的最高一级';
  const cur = occWage(S, j.key, j.level, Y, pf), top = occWage(S, j.key, 2, Y, pf);
  const extra = jobExtras(j.key);
  return `<section class="pn grow"><h3>🪜 升职路线 <small>${o.icon} ${o.name} · ${Y} 年的年薪，以后会跟着工资水平涨</small></h3><div class="pn-b">
    ${ladderHTML(j.key, pf)}
    ${j.suspended ? '<p>🪖 服役期间保留职位，退伍以后回到原来这一级。</p>' : `<p>${next}</p>`}
    ${j.level < 2 ? `<p>💹 升到最高一级（${o.titles[2]}）年薪约 <b>${money(top)}</b>，是现在这一级的 <b>${(top / cur).toFixed(1)} 倍</b>。</p>` : ''}
    ${ladderDetail(j.key)}
    ${extra.length ? `<div class="jr-info">${extra.join(' · ')}</div>` : ''}</div></section>`;
}
// 一小块简历
function cvBox(){
  const jobs = (S.cv || []).filter(c => c.t === 'job').length, creds = credList();
  const sk = Object.keys(S.sk).filter(k => S.sk[k] >= 1 && k !== 'home').sort((a, b) => S.sk[b] - S.sk[a]).slice(0, 3);
  const ab = Object.keys(ATTRS).filter(k => !['health', 'mood', 'looks'].includes(k)).sort((a, b) => S.a[b] - S.a[a]).slice(0, 2);
  const draft = S.gender === 'M' && S.job && !S.job.suspended && (S.flags.vet || S.unlocked.draft);
  const row = (l, v) => `<div class="cvl"><span>${l}</span><b>${v}</b></div>`;
  return `<section class="pn"><h3>📄 简历 ${ib('cv-sk', '专业技能和能力', '<p class="hint">专业技能：0 = 外行，50 = 有几年经验的普通从业者，80 以上 = 行业高手。靠工作、读书和自学积累；三年不用会慢慢生疏。</p><p class="hint">能力是 0–100 的百分位：60 表示比约 60% 的同龄人强。</p><p class="hint">雇主看不到你真实的能力，只看简历上能证明的东西：学历、证书、经历、推荐人。</p>')}<button class="btn small" onclick="showResume()">完整简历</button></h3>
    ${row('🎓 学历', creds.length ? creds.slice(0, 2).join('、') : EDU_NAMES[S.edu])}
    ${row('💼 经历', `${jobs} 段工作 · 共 ${workYears(S).toFixed(1)} 年`)}
    ${row('🛠️ 技能', sk.length ? sk.map(k => `${labelOf(k)} ${Math.round(S.sk[k])}`).join('、') : '还没有')}
    ${row('🧠 能力', ab.map(k => `${labelOf(k)} ${Math.round(S.a[k])}`).join('、'))}
    ${draft ? `<div class="cvl"><span>🪖 兵役</span><b>${S.flags.vet ? '退伍军人' : '适龄'} · <button class="lnk" onclick="showDraft()">看看${S.flags.vet ? '待遇' : '被征召的概率'}</button></b></div>` : ''}</section>`;
}
// 三个去向：求职 / 读书 / 辞职（没有工作时换成兵役或职业路线图）
function careerBtns(best){
  const Y = S.year, j = S.job, sc = S.school, u = unempQ(Y, S.q);
  const offers = S.apps.filter(a => a.stage === 'offer').length, ivs = S.apps.filter(a => a.stage === 'interview').length;
  const jobSub = offers ? `<b class="pos">${offers} 个录用通知等你回复</b>` : ivs ? `<b>${ivs} 个面试邀请</b>` : `失业率 ${u.toFixed(1)}%${best ? ` · 最有把握：${OCC[best.k].icon}${OCC[best.k].name} ${pc(best.p)}` : ''}`;
  const [sy, sq] = qOf(nextStart('state'));
  const eduSub = sc ? (sc.active ? `正在读 · 第 ${sc.done + 1}/${PROGRAMS[sc.key].n} 季` : `已录取 · ${qName(...qOf(sc.startAt))}开学`) : hasCred(S, 'hs') ? `大学在夏季开学：下一次 ${qName(sy, sq)}` : '没有高中文凭：夜校可以补读，不用辞职';
  const third = j && !j.suspended ? tile('🚪', `辞职 ⚡${ECOST.quit}`, '主动辞职拿不到失业救济；要连点两次确认', 'doQuit()', 'quit')
    : S.gender === 'M' && (S.mil || S.flags.vet || S.unlocked.draft) ? tile('🪖', '兵役', S.mil ? `服役中，还有约 ${Math.max(0, S.mil.until - nowQ())} 季` : S.flags.vet ? '退伍军人：GI Bill、VA 房贷' : '看看现在被征召的概率', 'showDraft()')
    : tile('🗺️', '职业路线图', '所有职业（包括以后才出现的）的三级阶梯', 'showCareerMap()');
  return `<div class="tiles one">${tile('🔎', j ? '换工作 / 求职' : '求职', jobSub, "goSub('career','jobs')", offers || ivs ? 'hot' : '')}${tile('🎓', '读书 / 培训', eduSub, 'showEdu()')}${third}</div>`;
}
// 这一行的特别之处：工会、工伤、换单位要不要从头排
function jobExtras(k){
  const o = OCC[k], Y = S.year, out = [];
  const ud = typeof unionDensity === 'function' ? unionDensity(k, Y) : 0, dr = typeof occDeathRate === 'function' ? occDeathRate(k, Y) : 0;
  if (ud >= 0.05) out.push(`✊ 约 ${pc(ud)} 的岗位有工会（会员工资高约 ${pc(unionPrem(k))}，裁员按资历）`);
  if (dr) out.push(`☠️ 因工死亡：每年每 10 万人约 ${Math.round(dr * 1e5)} 人`);
  if (o.noLateral) out.push('↩️ 换单位要从最底层重新排资历');
  if (o.licLv) out.push(ladderStep(k, 0).mode === 'exam' ? `🪪 中级岗位要执照：没考过只能从${o.titles[0]}做起` : `🪪 换单位时，只有评上过${o.titles[1]}的人能直接按这一级应聘`);
  return out;
}

// ═════════ 求职市场 ═════════
// 筛选和排序：f 能申请的/全部 · fld 方向 · edu 学历要求上限 · hrs 工时 · odds 录取机会下限 · sort 排序 · page 第几页 · per 每页几行（按屏幕高度量出来）
const JQ = { f:'ok', fld:'all', edu:'all', hrs:'all', odds:'all', sort:'p', page:0, per:12 };
function setJQ(k, v){ JQ[k] = v; if (k !== 'page') JQ.page = 0; render(); }
// 旧的入口：按方向筛选（测试脚本也在用）
function setJobF(f){ if (f === 'ok' || f === 'all'){ JQ.f = f; JQ.fld = 'all'; } else { JQ.f = 'all'; JQ.fld = f; } JQ.page = 0; showJobs(); }
const JSORT = {
  p:    ['录取机会', (a, b) => (!!a.bad - !!b.bad) || b.p - a.p],
  wage: ['起薪', (a, b) => b.w - a.w],
  top:  ['升到顶的年薪', (a, b) => b.top - a.top],
  hrs:  ['工时（少的在前）', (a, b) => a.h - b.h || b.hr - a.hr],
  hr:   ['时薪', (a, b) => b.hr - a.hr],
};
// 每个开放的职业：你会按哪一级应聘、起薪、升到顶的年薪、工时、时薪、录取概率
function jobRows(){
  const Y = S.year, Q = S.q;
  return Object.keys(OCC).filter(k => occOpen(k, Y)).map(k => {
    const od = jobOdds(S, k, Y, Q), lv = od.level;
    const pf = S.job && S.job.key === k ? S.job.pf || 1 : clamp(Math.exp(0.012 * (od.sc.s - od.mu)), 0.75, 1.55);
    const w = occWage(S, k, lv, Y, pf), h = occHours(k, Y, lv);
    return { k, od, lv, pf, bad: occCheck(S, k), p: od.p, w, top: occWage(S, k, 2, Y, pf), h, hr: w / (h * 52) };
  });
}
const kMoney = v => v >= 1e4 ? '$' + (v / 1e3).toFixed(v >= 1e5 ? 0 : 1) + 'k' : money(v);
function jobsPage(){
  if (TAB === 'career') unlockConcept('劳动力市场的松紧');
  const all = jobRows(), u = unempQ(S.year, S.q), nOk = all.filter(r => !r.bad).length;
  const cnt = {}; for (const r of all) cnt[OCC[r.k].field] = (cnt[OCC[r.k].field] || 0) + 1;
  if (JQ.fld !== 'all' && !cnt[JQ.fld]) JQ.fld = 'all';
  if (!JSORT[JQ.sort]) JQ.sort = 'p';
  const rows = all.filter(r => (JQ.f !== 'ok' || !r.bad || !nOk) && (JQ.fld === 'all' || OCC[r.k].field === JQ.fld)
    && (JQ.edu === 'all' || OCC[r.k].edu <= +JQ.edu) && (JQ.hrs === 'all' || (JQ.hrs === 'le40' ? r.h <= 40 : r.h > 40))
    && (JQ.odds === 'all' || (!r.bad && r.p >= +JQ.odds))).sort(JSORT[JQ.sort][1]);
  const per = jobsPerPage(), pages = Math.max(1, Math.ceil(rows.length / per));
  JQ.page = clamp(+JQ.page || 0, 0, pages - 1);
  const shown = rows.slice(JQ.page * per, JQ.page * per + per);
  const sel = rows.find(r => r.k === PICK.job) || shown[0] || null;
  const opt = (v, l, cur) => `<option value="${v}" ${String(cur) === String(v) ? 'selected' : ''}>${l}</option>`;
  const bar = `<div class="jq">
    <button class="chip ${JQ.f === 'ok' ? 'on' : ''}" onclick="setJQ('f','ok')">✔ 能申请的 ${nOk}</button><button class="chip ${JQ.f === 'all' ? 'on' : ''}" onclick="setJQ('f','all')">全部 ${all.length}</button>
    <select onchange="setJQ('fld',this.value)" aria-label="方向">${opt('all', '全部方向', JQ.fld)}${Object.keys(FIELDS).filter(f => cnt[f]).map(f => opt(f, `${FIELDS[f].icon} ${FIELDS[f].name}（${cnt[f]}）`, JQ.fld)).join('')}</select>
    <select onchange="setJQ('edu',this.value)" aria-label="学历要求">${opt('all', '学历要求：不限', JQ.edu)}${EDU_NAMES.map((n, i) => opt(i, i ? `最多要${n}` : '不要文凭', JQ.edu)).join('')}</select>
    <select onchange="setJQ('hrs',this.value)" aria-label="工时">${opt('all', '工时：不限', JQ.hrs)}${opt('le40', '每周不超过 40 小时', JQ.hrs)}${opt('gt40', '每周超过 40 小时', JQ.hrs)}</select>
    <select onchange="setJQ('odds',this.value)" aria-label="录取机会">${opt('all', '录取机会：不限', JQ.odds)}${opt('0.15', '录取机会 15% 以上', JQ.odds)}${opt('0.5', '录取机会 50% 以上', JQ.odds)}</select>
    <select onchange="setJQ('sort',this.value)" aria-label="排序">${Object.entries(JSORT).map(([k, [l]]) => opt(k, '按' + l + '排序', JQ.sort)).join('')}</select>
    <span class="jq-n">👷 失业率 ${u.toFixed(1)}% · ${rows.length} 个岗位 ${ib('jq-help', '求职市场怎么看', `<p class="hint">每个岗位都有当时的"求职指数"：大约多少比例的应聘者能被录取。它取决于整体失业率、这个行业当时的景气，以及当时对${S.gender === 'F' ? '女性' : '男性'}的接纳程度。再按你的能力、经验、学历和人脉，算出你被录取的概率。</p><p class="hint">起薪按你现在的竞争力估计；"最高"是升到这一行最高一级的年薪；时薪 = 起薪 ÷（每周工时 × 52 周）。都是 ${S.year} 年的美元，以后会跟着工资水平涨。</p><p class="hint">投简历 ⚡${ECOST.apply}，过了筛选再去面试 ⚡${ECOST.interview}。录用通知只在本季有效。</p>`)}</span></div>`;
  const hd = (k, l) => `<button class="jl-s ${JQ.sort === k ? 'on' : ''}" onclick="setJQ('sort','${k}')" title="按${JSORT[k][0]}排序">${l}${JQ.sort === k ? (k === 'hrs' ? '▲' : '▼') : ''}</button>`;
  const head = `<div class="jl jl-h"><span></span><span class="jl-t">职位</span>${hd('wage', '起薪')}${hd('top', '最高')}${hd('hrs', '工时')}${hd('hr', '时薪')}${hd('p', '录取')}</div>`;
  const row = r => { const o = OCC[r.k], c = r.bad ? 'lk' : r.p >= 0.5 ? 'hi' : r.p >= 0.15 ? 'mid' : 'lo';
    return `<button class="jl ${sel && sel.k === r.k ? 'on' : ''} ${r.bad ? 'off' : ''}" onclick="pickIt('job','${r.k}')"><span class="jl-i">${o.icon}</span><span class="jl-t"><b>${o.titles[r.lv]}</b><small>${o.name}</small></span><span>${kMoney(r.w)}</span><span>${kMoney(r.top)}</span><span>${r.h}</span><span>$${r.hr.toFixed(2)}</span><span class="jl-o ${c}">${r.bad ? '🔒' : pc(r.p, r.p < 0.1 ? 1 : 0)}</span></button>`; };
  const pager = `<div class="jl-pg">${pages > 1 ? `<button class="btn small" ${JQ.page ? '' : 'disabled'} onclick="setJQ('page',${JQ.page - 1})">‹ 上一页</button><span>${JQ.page + 1} / ${pages}</span><button class="btn small" ${JQ.page < pages - 1 ? '' : 'disabled'} onclick="setJQ('page',${JQ.page + 1})">下一页 ›</button>` : ''}</div>`;
  const apps = S.apps.length ? `<section class="pn"><h3>📮 本季的申请</h3><div class="pn-b">${S.apps.map(appRow).join('')}</div></section>` : '';
  return `${bar}<div class="pgb c23"><section class="pn grow"><div class="pn-b jl-box">${head}${shown.map(row).join('') || '<div class="empty"><b>🔎</b>没有符合条件的岗位，放宽一点筛选条件试试。</div>'}${pager}</div></section>
    <div class="col">${apps}<section class="pn grow"><div class="pn-b">${jobDetail(sel)}</div></section></div></div>`;
}
// 每页几行：电脑上按列表框的高度量（jobsFit），手机上固定 10 行
function jobsPerPage(){
  if (typeof window !== 'undefined' && window.matchMedia && !window.matchMedia('(min-width:761px)').matches) return 10;
  return Math.max(5, JQ.per || 12);
}
function jobsFit(){
  if (jobsFit.busy || typeof document === 'undefined' || typeof document.querySelector !== 'function') return;
  if (typeof window !== 'undefined' && window.matchMedia && !window.matchMedia('(min-width:761px)').matches) return;
  const box = document.querySelector('#career .jl-box'), r1 = box && typeof box.querySelector === 'function' ? box.querySelector('.jl:not(.jl-h)') : null;
  if (!box || !r1 || !(box.clientHeight > 0)) return;
  const h = box.querySelector('.jl-h'), pg = box.querySelector('.jl-pg');
  const gap = 3, rowH = r1.offsetHeight + gap, fixed = (h ? h.offsetHeight + gap : 0) + (pg ? Math.max(pg.offsetHeight, 30) + gap : 30);
  const fit = Math.max(5, Math.floor((box.clientHeight - fixed + gap) / rowH));
  if (fit !== JQ.per){ JQ.per = fit; jobsFit.busy = 1; renderCareer(); jobsFit.busy = 0; }
}
// 右边：选中岗位的详情
function jobNotes(k, od){
  const Y = S.year, shock = occShock(k, Y, S.q), out = [];
  if (shock >= 1.2) out.push('🔥 这个行业正在抢人');
  else if (shock <= 0.8) out.push('❄️ 这个行业正在收缩、很少招人');
  if (od.ga < 0.9) out.push(`${S.gender === 'F' ? '👩 女性' : '👨 男性'}在这一行很少，录取机会 ×${od.ga.toFixed(2)}`);
  else if (od.ga > 1.1) out.push(`${S.gender === 'F' ? '👩 这一行以女性为主' : '👨 这一行偏爱男性'}，录取机会 ×${od.ga.toFixed(2)}`);
  if (od.mb.hire < 1) out.push(`💍 婚姻禁令：很多单位不聘用已婚女性，录取机会 ×${od.mb.hire.toFixed(2)}`);
  else if (S.gender === 'F' && !S.married && marriageBar(Y, k).fire > 0) out.push(`💍 注意：这类单位约 ${pc(marriageBar(Y, k).fire)} 会解雇结婚的女员工`);
  if (S.gender === 'F') out.push(`💵 同岗位女性工资约为男性的 ${pc(femaleInJob(Y))}`);
  return out;
}
function jobCalcHTML(od){
  return `${distSVG(od)}<table class="tbl">
    ${od.sc.parts.map(p => `<tr><td>${labelOf(p.k)} ${Math.round(p.v)} × 权重 ${p.wt}</td><td>${(p.v * p.wt).toFixed(1)}</td></tr>`).join('')}
    <tr><td>相关经验 ${od.sc.yrs.toFixed(1)} 年（最多 +20）</td><td>+${od.sc.exp.toFixed(1)}</td></tr>
    ${od.sc.eduB ? `<tr><td>学历高于要求${hasCred(S, 'elite') ? '、名校' : ''}</td><td>+${od.sc.eduB}</td></tr>` : ''}
    ${od.sc.ref ? `<tr><td>${od.sc.ch ? `入行渠道：${od.sc.ch.icon} ${od.sc.ch.name}${od.sc.ch.src ? '（' + od.sc.ch.src + '）' : ''}` : `熟人推荐（人脉 ${Math.round(S.a.net)}）`}</td><td>+${od.sc.ref}</td></tr>` : ''}
    ${Math.abs(od.sc.lk) >= 0.5 ? `<tr><td>颜值</td><td>${od.sc.lk > 0 ? '+' : ''}${od.sc.lk.toFixed(1)}</td></tr>` : ''}
    ${od.sc.agePen ? `<tr><td>年龄</td><td>${od.sc.agePen}</td></tr>` : ''}
    ${od.sc.moodPen ? `<tr><td>精神状态差</td><td>${od.sc.moodPen}</td></tr>` : ''}
    <tr class="sum"><td>你的竞争力</td><td>${od.sc.s.toFixed(1)}</td></tr></table>
    <p class="hint">应聘者的竞争力大致是平均 ${od.mu}、标准差 15 的正态分布。这一季这个岗位只录取约前 ${pc(od.r)}，所以录取线约 ${od.T.toFixed(0)} 分。面试发挥有波动（沟通越好越稳定，现在是 ±${od.sigma.toFixed(1)} 分），所以录取概率 = Φ((你的分数 − 录取线) ÷ ${od.sigma.toFixed(1)}) ≈ <b>${pc(od.p)}</b>。分两步：简历筛选约 ${pc(od.pScreen)}，面试约 ${pc(od.pInterview)}。</p>
    ${od.pRef != null ? `<p class="hint">如果有熟人推荐（人脉 80 以上 +10 分），概率会升到约 ${pc(od.pRef)}。</p>` : ''}`;
}
function jobDetail(r){
  if (!r) return '<div class="empty"><b>🔎</b>没有符合条件的岗位。</div>';
  const k = r.k, o = OCC[k], od = r.od, bad = r.bad, applied = S.apps.some(a => a.key === k), best = od.sc.ch;
  const c = bad ? 'lk' : r.p >= 0.5 ? 'hi' : r.p >= 0.15 ? 'mid' : 'lo', notes = jobNotes(k, od), extra = jobExtras(k);
  return `<div class="jd-h"><span class="li-i">${o.icon}</span><h3>${o.titles[r.lv]} <small>${o.name}${r.lv ? ' · 有经验，按中级岗位应聘' : ''}</small></h3><span class="odds ${c}">${bad ? '🔒' : pc(r.p, r.p < 0.1 ? 1 : 0)}</span></div>
    <div class="ad-rate"><span>💵 起薪约 <b>${money(r.w)}</b>/年</span><span>⏱️ 每周 <b>${r.h}</b> 小时</span><span>💲 时薪约 <b>$${r.hr.toFixed(2)}</b></span><span>📉 裁员风险${riskName(o.risk)}</span>${o.bonus ? '<span>奖金随股市浮动</span>' : ''}${o.cyc ? '<span>提成随经济冷暖</span>' : ''}</div>
    ${bad ? `<div class="jr-bad">🔒 ${bad}</div>` : `<div class="jr-info">📊 这一季约 <b>${pc(od.r, od.r < 0.1 ? 1 : 0)}</b> 的应聘者能被录取（约每 ${(1 / od.r).toFixed(1)} 人录 1 人）· 你的竞争力 <b>${od.sc.s.toFixed(0)}</b>，应聘者平均 ${od.mu}，录取线约 ${od.T.toFixed(0)} · 你的录取概率 <b>${pc(od.pLo)}–${pc(od.pHi)}</b> ${ib('jcalc-' + k, `${o.titles[r.lv]}：竞争力和概率是怎么算的`, jobCalcHTML(od))}</div>
      ${od.gaps.length ? `<div class="jr-info">🧩 最拖后腿：${od.gaps.map(g => `${labelOf(g.k)} ${Math.round(g.v)}`).join('、')}</div>` : ''}`}
    ${notes.length ? `<div class="jr-info">${notes.join(' · ')}</div>` : ''}
    <div class="jr-sec"><div class="jr-sec-h">🪜 晋升路线 <small>按你${S.job && S.job.key === k ? '现在的工资水平' : '现在的竞争力'}估计的 ${S.year} 年年薪</small> ${ib('jlad-' + k, `${o.name}：每一级怎么升`, ladderDetail(k) + `<p class="hint">${o.desc}</p>`)}</div>${ladderHTML(k, r.pf)}</div>
    <div class="jr-sec"><div class="jr-sec-h">🚪 入行渠道 <small>${best ? `自动走最有利的：${best.icon} ${best.name}${best.b ? ` +${best.b} 分` : ''}` : ''}</small> ${ib('jch-' + k, `${o.name}：入行渠道`, chanDetail(k))}</div>${chanHTML(k, best)}</div>
    ${extra.length ? `<div class="jr-info">${extra.join(' · ')}</div>` : ''}
    ${bad ? '' : `<div class="jd-act"><button class="btn primary small" ${applied ? 'disabled' : ''} onclick="doApply('${k}')">${applied ? '本季已投' : `投简历 ⚡${ECOST.apply}`}</button>${typeof hunterHTML === 'function' ? hunterHTML(k, applied) : ''}</div>`}`;
}
