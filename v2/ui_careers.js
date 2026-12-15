// ═══════════════════════════════════════════════════════════════
// v2 第七阶段界面：每个岗位的晋升路线和入行渠道、按方向筛选岗位、猎头、职业路线图
// ═══════════════════════════════════════════════════════════════
const LADDER_MODE = {
  merit:     { icon:'📈', name:'论表现', txt:'每年秋季考评，和同级的同事比能力和业绩' },
  seniority: { icon:'⏳', name:'论资历', txt:'按工龄排队：干满年限、表现过得去就能升，能力的影响不大' },
  exam:      { icon:'📝', name:'考试/执照', txt:'干满年限后每年可以考一次，考过就升（看相关能力）' },
  upout:     { icon:'🚪', name:'非升即走', txt:'只评一次：评上就升，评不上就得离开' },
  auto:      { icon:'✅', name:'满年限自动', txt:'满年限自动晋升' },
};
Object.assign(WHY_END, { upout:'没评上，按"非升即走"离开', agelimit:'到了年龄限制被迫离职', retired:'到龄强制退休' });
Object.assign(CRED_NAMES, { pharm:'药学学位', dds:'牙医博士（DDS）', phd:'博士（PhD）', pilot:'商用飞行执照', cdl:'商用驾照（CDL）' });

const stepMode = (k, lv) => { const st = ladderStep(k, lv); return { st, m: LADDER_MODE[st.mode] || LADDER_MODE.merit }; };
// 能力和同期差不多时，每年（每次）晋升的概率
function stepAvgP(st){ return st.mode === 'auto' ? 1 : st.mode === 'seniority' ? clamp(st.base, st.lo, st.hi) : clamp(st.base * 0.5, st.lo, st.hi); }
function stepChance(st){
  const a = stepAvgP(st);
  switch (st.mode){
    case 'auto': return '';
    case 'seniority': return `表现过得去，每年约有 ${pc(a)} 的机会排到${st.shock ? '（航空公司扩张时更快，裁员时更慢）' : ''}`;
    case 'exam': return `能力和同期的人差不多时，每次约 ${pc(a, a < 0.1 ? 1 : 0)} 能考过（能力越强越容易，最高约 ${pc(st.hi)}）`;
    case 'upout': return `能力和同期的人差不多时约 ${pc(a, a < 0.1 ? 1 : 0)} 能评上（最高约 ${pc(st.hi)}）；评不上要在 ${st.grace || 2} 个季度内离开`;
    default: return `能力和同事差不多时每年约 ${pc(a, a < 0.1 ? 1 : 0)}（最高约 ${pc(st.hi, st.hi < 0.1 ? 1 : 0)}）`;
  }
}
// 三级阶梯：职位 · 年薪 · 怎么升 · 要几年
// pf：个人工资系数（录用时按你在应聘者里的排名定下，之后升职一直跟着你）
function ladderHTML(k, pf = 1){
  const o = OCC[k], Y = S.year, j = S.job && S.job.key === k ? S.job : null;
  const cell = lv => {
    let sub = '入行';
    if (lv > 0){ const { st, m } = stepMode(k, lv - 1); sub = `${m.icon} ${m.name}${st.union === 'seniority' ? '（有工会时论资历）' : ''} · 满 ${st.yrs} 年`; }
    return `<li class="${j && j.level === lv ? 'cur' : ''}"><b>${o.titles[lv]}</b><span>约 ${money(occWage(S, k, lv, Y, pf))}/年</span><small>${sub}</small></li>`;
  };
  return `<ol class="ladder">${cell(0)}<li class="arr">→</li>${cell(1)}<li class="arr">→</li>${cell(2)}</ol>`;
}
function ladderDetail(k){
  const o = OCC[k];
  return [0, 1].map(lv => {
    const { st, m } = stepMode(k, lv), ch = stepChance(st);
    return `<div class="lad-step"><b>${o.titles[lv]} → ${o.titles[lv + 1]}</b>　${m.icon} ${m.name}<br>${st.how || m.txt}。至少在本级满 ${st.yrs} 年${ch ? '；' + ch : ''}。${st.lic ? (st.mode === 'exam' ? '考过就算拿到执照：以后换单位可以直接按这一级应聘。' : '评上以后，换单位也可以直接按这一级应聘。') : ''}${st.share ? `<br><small>📊 ${st.share}</small>` : ''}</div>`;
  }).join('');
}
// 入行渠道：能用的打 ✔，加几分；用不了的写原因
function chanHTML(k, best){
  return `<div class="chans">${jobChans(S, k).map(c => `<span class="chan ${c.ok ? 'ok' : 'no'} ${best && best.k === c.k && c.b > 0 ? 'best' : ''}" title="${esc(c.note)}">${c.icon} ${c.name} ${c.ok ? (c.b ? `<b>+${c.b}</b>` : '✔') : '✖'}</span>`).join('')}</div>`;
}
function chanDetail(k){
  return jobChans(S, k).map(c => `<div class="lad-step">${c.icon} <b>${c.name}</b>：${c.ok ? '✔ ' : '✖ '}${c.note}<br><small>📊 ${c.data}</small></div>`).join('');
}
// 岗位卡片里的"晋升路线 / 入行渠道"两块（求职市场调用）
function careerBits(k, od){
  const o = OCC[k], Y = S.year, best = od && od.sc ? od.sc.ch : bestJobChan(S, k);
  const pf = S.job && S.job.key === k ? S.job.pf : od && od.sc ? clamp(Math.exp(0.012 * (od.sc.s - od.mu)), 0.75, 1.55) : 1;
  const ud = typeof unionDensity === 'function' ? unionDensity(k, Y) : 0, dr = occDeathRate(k, Y);
  const extra = [];
  if (ud >= 0.05) extra.push(`✊ 这一行约 ${pc(ud)} 的岗位有工会（会员工资高约 ${pc(unionPrem(k))}，裁员按资历）`);
  if (dr) extra.push(`☠️ 因工死亡：每年每 10 万人约 ${Math.round(dr * 1e5)} 人`);
  if (o.noLateral) extra.push('↩️ 换单位要从最底层重新排资历');
  if (o.licLv) extra.push(ladderStep(k, 0).mode === 'exam' ? `🪪 中级岗位要执照：没考过只能从${o.titles[0]}做起` : `🪪 换单位时，只有评上过${o.titles[1]}的人能直接按这一级应聘，否则从${o.titles[0]}做起`);
  return `<div class="jr-sec"><div class="jr-sec-h">🪜 晋升路线 <small>${Y} 年的年薪，按你${S.job && S.job.key === k ? '现在的工资水平' : '现在的竞争力'}估计（以后的涨薪不算在内）</small></div>${ladderHTML(k, pf)}</div>
    <div class="jr-sec"><div class="jr-sec-h">🚪 入行渠道 <small>${best ? `自动走最有利的：${best.icon} ${best.name}${best.b ? ` +${best.b} 分` : ''}` : ''}</small></div>${chanHTML(k, best)}</div>
    ${extra.length ? `<div class="jr-info small">${extra.join(' · ')}</div>` : ''}
    <details><summary>📖 每一级怎么升、每个渠道是什么（含真实数据）</summary>${ladderDetail(k)}<hr class="soft">${chanDetail(k)}<p class="hint">${o.desc}</p></details>`;
}
// 猎头：直接应聘高级岗位
function hunterHTML(k, applied){
  if (hunterLv(S, k) < 2 || targetLevel(S, k) >= 2 || (S.job && S.job.key === k && S.job.level >= 2)) return '';
  const od = jobOdds(S, k, S.year, S.q, 2), w = occWage(S, k, 2, S.year, clamp(Math.exp(0.012 * (od.sc.s - od.mu)), 0.75, 1.55));
  return `<div class="jr-info">🎯 猎头渠道：你可以直接应聘<b>${OCC[k].titles[2]}</b>（年薪约 ${money(w)}），录取概率约 <b>${pc(od.p, od.p < 0.1 ? 1 : 0)}</b></div>
    <button class="btn small" ${applied ? 'disabled' : ''} onclick="doApply('${k}', 2)">${applied ? '本季已投' : `通过猎头应聘${OCC[k].titles[2]} ⚡${ECOST.apply}`}</button>`;
}
// 生活页的状态栏：现在在第几级、下一步怎么升
function ladderStatus(p){
  const j = S.job, o = OCC[j.key];
  const path = o.titles.map((t, i) => i === j.level ? `<b>${t}</b>` : t).join(' → ');
  if (j.level >= 2 || !p) return `🪜 ${path} · ⭐ 已经是这一行的最高一级`;
  const st = p.st || ladderStep(j.key, j.level), m = LADDER_MODE[p.mode || st.mode] || LADDER_MODE.merit;
  let s = `🪜 ${path}<br>`;
  if (j.terminal){ const [y, q] = qOf(j.terminal); s += `🚪 没有评上：合同做到 ${qName(y, q)}，之后要离开`; }
  else if (p.denied || p.pIf == null && p.mode !== 'auto') s += p.why || '';
  else if (p.mode === 'auto') s += `${m.icon} ${p.why}${p.yrsLv < p.need ? `（还差 ${(p.need - p.yrsLv).toFixed(2)} 年）` : ''}`;
  else {
    const how = { exam:'可以考一次', upout:'评一次（只有一次机会）', seniority:'按资历排一次' }[p.mode] || '考评';
    const when = p.yrsLv < p.need ? `在本级满 ${p.need} 年后才有资格（还差 ${(p.need - p.yrsLv).toFixed(2)} 年）` : `每年秋季${how}，目前约 ${pc(p.pIf, p.pIf < 0.1 ? 1 : 0)}`;
    s += `${m.icon} 下一步：${o.titles[j.level + 1]}（${m.name}）· ${when}${p.glass ? '（"玻璃天花板"：1980 年以前女性升高层的机会减半）' : ''}${p.partTime ? '（兼职不参加晋升）' : ''}`;
    if (p.mode === 'upout') s += ' · ⚠️ 评不上就得离开';
  }
  return s;
}
// 待办
function careerTodos(){
  const t = [], j = S.job;
  if (j && j.terminal){ const [y, q] = qOf(j.terminal); t.push({ icon:'🚪', text:`没有评上，你的合同做到 <b>${qName(y, q)}</b>。趁现在找下一份工作。`, btn:'求职市场', fn:'showJobs()' }); }
  else if (!S.mil && S.year >= 1950 && recentGrad(S) && !(j && !j.partTime)) t.push({ icon:'🎓', text:'你刚毕业：这一年里可以参加校园招聘，不少岗位更容易进（看岗位的"入行渠道"）。', btn:'求职市场', fn:'showJobs()' });
  return t;
}

// ═════════ 求职市场：按方向筛选 ═════════
const JOBF = { f:'ok' };
function setJobF(f){ JOBF.f = f; showJobs(); }
function jobFilter(all){
  if (JOBF.f === 'all') return all;
  if (JOBF.f === 'ok'){ const ok = all.filter(r => !r.bad); return ok.length ? ok : all; }
  return all.filter(r => OCC[r.k].field === JOBF.f);
}
function jobFilterHTML(all){
  const nOk = all.filter(r => !r.bad).length, cnt = {};
  for (const r of all) cnt[OCC[r.k].field] = (cnt[OCC[r.k].field] || 0) + 1;
  if (JOBF.f !== 'ok' && JOBF.f !== 'all' && !cnt[JOBF.f]) JOBF.f = 'ok';
  const chip = (f, label) => `<button class="chip ${JOBF.f === f ? 'on' : ''}" onclick="setJobF('${f}')">${label}</button>`;
  return `<div class="jf-chips">${chip('ok', `✔ 能申请的 ${nOk}`)}${chip('all', `全部 ${all.length}`)}${Object.keys(FIELDS).filter(f => cnt[f]).map(f => chip(f, `${FIELDS[f].icon}${FIELDS[f].name} ${cnt[f]}`)).join('')}<button class="chip map" onclick="showCareerMap()">🗺️ 职业路线图</button></div>
    ${JOBF.f === 'ok' && !nOk ? '<p class="hint">你现在还没有能直接申请的岗位，下面列出全部岗位和它们的要求。</p>' : ''}`;
}

// ═════════ 职业路线图：所有职业的三级阶梯、晋升方式、入行渠道 ═════════
function showCareerMap(){
  unlockConcept('内部劳动力市场');
  const Y = S.year, groups = {};
  for (const k in OCC){ const f = OCC[k].field; (groups[f] = groups[f] || []).push(k); }
  const card = k => {
    const o = OCC[k], open = occOpen(k, Y), bad = open ? occCheck(S, k) : null;
    const state = !open ? (Y < o.from ? `⏳ ${o.from} 年才出现` : `📭 ${o.to} 年以后就没有了`) : bad ? `🔒 ${bad}` : '✔ 现在就能申请';
    const step = lv => { const { st, m } = stepMode(k, lv); return `<span class="cm-step">${m.icon} ${m.name} · ${st.yrs} 年</span>`; };
    const tl = lv => `<span class="cm-t"><b>${o.titles[lv]}</b>${open ? ` <small>${money(occWage(S, k, lv, Y, 1))}</small>` : ''}</span>`;
    const dr = occDeathRate(k, Y);
    return `<div class="cm-card ${open && !bad ? 'ok' : ''} ${open ? '' : 'off'}">
      <div class="cm-h">${o.icon} <b>${o.name}</b>${o.from > 1925 || o.to < 2025 ? ` <small>${o.from}–${o.to < 2025 ? o.to : ''}</small>` : ''}</div>
      <div class="cm-lad">${tl(0)}${step(0)}${tl(1)}${step(1)}${tl(2)}</div>
      <div class="cm-ch">🚪 ${jobChans(S, k).map(c => c.icon + ' ' + c.name).join(' · ')}</div>
      ${dr ? `<div class="cm-ch">☠️ 因工死亡 每年 ${Math.round(dr * 1e5)}/10 万</div>` : ''}
      <div class="cm-st">${state}</div>
    </div>`;
  };
  const html = `<div class="jobs2"><h2>🗺️ 职业路线图 <small>${qName(Y, S.q)} · 共 ${Object.keys(OCC).length} 个职业</small></h2>
    <p class="hint">每个职业分三级：入门 → 中级 → 高级。晋升有五种方式：📈 论表现（每年考评，和同事比）· ⏳ 论资历（按工龄排队）· 📝 考试/执照 · 🚪 非升即走（只评一次，评不上就离开）· ✅ 满年限自动。年薪是 ${Y} 年这一行的一般水平（美元；实际起薪还要看你在应聘者里排第几）。点"求职市场"里的岗位可以看每一步的细节和真实数据。</p>
    ${Object.keys(FIELDS).filter(f => groups[f]).map(f => `<h3>${FIELDS[f].icon} ${FIELDS[f].name}</h3><div class="cmap">${groups[f].map(card).join('')}</div>`).join('')}
    <button class="btn primary" onclick="showJobs()">← 回到求职市场</button> <button class="btn" onclick="closeModal()">关闭</button></div>`;
  if (modalKind === 'cmap') reopen(() => openModal(html, 'wide', 'cmap')); else openModal(html, 'wide', 'cmap');
}
