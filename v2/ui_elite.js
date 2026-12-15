// ═══════════════════════════════════════════════════════════════
// v2 第七阶段界面：💎 人脉与地位 · 豪门事件卡
// ═══════════════════════════════════════════════════════════════

// 事件卡的正文：发生了什么 + 你家现在的家底 + 真实的历史和数据（做决定之前先看到）
function eliteCardHTML(c){
  const t = eliteCardText(c), nw = netWorth(), tr = eliteTier(nw);
  return `<p>${t.text}</p>
    <div class="macro-strip"><span>${WTIER[tr].icon} ${WTIER[tr].name}</span><span>💰 净资产 <b>${money(nw)}</b></span><span>💵 能马上动用的钱 <b>${money(investableE())}</b></span><span>📅 ${S.year} 年平均年薪 ${money(D[S.year].wage)}</span></div>
    ${t.why ? `<div class="why">📖 ${t.why}</div>` : ''}`;
}

// 每个阶层会碰到的事
const TIER_FX = [
  '老同学聚会、熟人介绍工作、朋友请你做担保',
  '再加上：亲戚来借钱、募捐、推销电话',
  '再加上：乡村俱乐部、慈善晚宴、寄宿学校、遗产规划、当董事、"内部消息"、新股配售、避税投资、小报流言',
  '再加上：总统竞选的大金主和大使、博物馆理事、名校捐款、家族基金会、游艇、《社交名人录》、勒索信、瑞士银行、拍卖会、私人飞机',
  '再加上："捐赠誓言"（2010 年起）；事情来得更勤、金额更大',
];
const TODO_NAME = {
  cosign: x => `✍️ 替朋友担保的贷款 ${money(x.amt)}`,
  kinloan: x => `👪 借给${x.who}的 ${money(x.amt)}`,
  shelter: x => `🛢️ ${x.kind}（投了 ${money(x.amt)}，已少交税 ${money(x.sv)}）`,
  pump: x => `☎️ 推销电话里买的小盘股（${money(x.amt)}）`,
  ipohold: x => `📈 ${x.co}的新股（认购 ${money(x.amt)}，打算持有到 ${qOf(x.at)[0]} 年）`,
  amb: () => '🇺🇸 等新总统公布大使名单',
};

function showRefPick(id){
  const c = contactBy(id); if (!c) return;
  const os = refOptions(c).slice(0, 8), ta = taG(c.g);
  openModal(`<h2>💼 请${esc(c.name)}推荐工作</h2>
    <p class="hint">${cTitle(c)}能推荐${ta}那一行、和${ta}同级或低一级的职位：不用过简历筛选，这一季直接面试，"熟人推荐"加 ${os.length ? os[0].b : 0} 分。用掉一些情分（关系 −20），两年内不能再请${ta}帮忙。</p>
    <table class="tbl">${os.map(o => `<tr><td>${OCC[o.k].icon} <b>${OCC[o.k].titles[o.lv]}</b> <small>${OCC[o.k].name}</small></td><td>年薪约 ${money(o.w)}</td><td>面试通过 <b>${pc(o.p)}</b></td><td><button class="btn small primary" onclick="doRefer(${c.id},'${o.k}',${o.lv})">推荐这个 ⚡${ECOST.favor}</button></td></tr>`).join('')}</table>
    <button class="btn" onclick="closeModal()">算了</button>`, '', 'info');
}
function doRefer(id, k, lv){ closeModal(); circleDo(askFavor(id, 'job', k, lv)); }
function contactCard(c){
  const R = CROLE[c.role], treated = c.tq === nowQ(), cost = treatCost(c);
  const favs = R.fav.map(f => { const bad = favorCheck(c, f);
    return `<button class="btn small ${bad ? '' : 'primary'}" ${bad ? `disabled title="${esc(bad)}"` : `onclick="${f === 'job' ? `showRefPick(${c.id})` : `doFavor(${c.id},'${f}')`}"`}>${FAVOR[f].icon} 请${taG(c.g)}${FAVOR[f].name} ⚡${ECOST.favor}</button>`; }).join(' ');
  const why = [...new Set(R.fav.map(f => favorCheck(c, f)).filter(Boolean))];
  return `<div class="org-card ${c.close >= 50 ? 'on' : ''}">
    <div class="org-h"><span class="org-ic">${R.icon}</span><b>${esc(c.name)}</b>&nbsp;<small>${cTitle(c)} · ${esc(c.from)}认识的</small><span class="org-st">关系 ${Math.round(c.close)}</span></div>
    ${meterHTML(c.close, c.close >= 50 ? 'sat' : '')}
    <div class="jr-info small">💼 能推荐：${occNames(c.role)}等，${c.lvl > 1 ? `第 ${c.lvl - 1}–${c.lvl} 级` : '第 1 级'}的职位，直接面试</div>
    <div class="opt-row"><button class="btn small" ${treated ? 'disabled title="这一季已经请过了"' : `onclick="doTreat(${c.id})"`}>🍽️ 请${taG(c.g)}吃饭、送礼 ${money(cost)} ⚡${ECOST.treat}</button> ${favs}</div>
    ${why.length ? `<div class="jr-info small">${why.map(esc).join('；')}</div>` : ''}
  </div>`;
}

function standingHTML(){
  const E = S.elite, now = nowQ(), li = [];
  E.boards.forEach((b, i) => li.push(`<li>🏛️ ${b.co}的董事 · 每年酬金约 ${money(b.fee)}（税前）${b.pub ? ' · 上市公司' : ''} <button class="btn small" onclick="doLeaveBoard(${i})">辞去</button></li>`));
  if (E.museum) li.push(`<li>🖼️ ${E.museum.inst}的理事 · 每年第四季度捐 ${money(E.museum.give)} <button class="btn small" onclick="doLeaveMuseum()">辞去</button></li>`);
  if (E.fdn) li.push(`<li>🏛️ 家族基金会 · ${E.fdn.y} 年设立，现在规模约 ${money(E.fdn.size)}（不算你的净资产，也不用交遗产税）</li>`);
  if (E.trust) li.push(`<li>📜 家族信托（${E.trust.y} 年，${esc(E.trust.by)}经手）：交班时遗产税少交约 ${pc(E.trust.relief)}</li>`);
  if (E.reg) li.push(`<li>📘 ${E.reg} 年登上《社交名人录》</li>`);
  if (E.yacht) li.push(`<li>🛥️ 游艇 · 每年开销约 ${money(E.yacht.px * 0.1)} · 现在卖掉约能拿回 ${money(yachtResale())} <button class="btn small" onclick="doSellYacht()">卖掉</button></li>`);
  if (E.swiss) li.push(`<li>🏔️ 瑞士编号账户 · 余额约 ${money(E.swiss.bal)}（交班时不算遗产税）· 游戏估计每年被查的机会约 ${pc(swissRisk(S.year))} <button class="btn small" onclick="doCloseSwiss()">关掉账户，钱转回国内</button></li>`);
  (E.art || []).forEach((a, i) => li.push(`<li>🖼️ ${a.kind}的画 · 买入 ${money(a.px)}，现在估值约 ${money(a.v)} <button class="btn small" onclick="doSellArt(${i})">送拍卖会卖掉（到手约 ${money(a.v * 0.8)}）</button></li>`));
  if (E.jet) li.push(`<li>✈️ ${E.jet.kind === 'full' ? '公务机' : '公务机的十六分之一份额'} · 每年开销约 ${money(E.jet.up)} · 现在卖掉约 ${money(jetVal(E.jet, now))} <button class="btn small" onclick="doSellJet()">卖掉</button></li>`);
  if (E.pledge) li.push(`<li>🤝 ${E.pledge.y} 年签了"捐赠誓言"：每年第四季度捐出净资产的 2% <button class="btn small" onclick="doDropPledge()">不再履行</button></li>`);
  if (E.amb) li.push(`<li>🇺🇸 驻${E.amb.post}大使（任期到 ${qOf(E.amb.to)[0]} 年）</li>`);
  if (E.ambDone) li.push(`<li>🇺🇸 前驻${E.ambDone}大使</li>`);
  if (E.guard) li.push(`<li>🛡️ 保镖和安保 · 每年约 ${money(E.guard.fee)}（到 ${qOf(E.guard.until)[0]} 年）</li>`);
  if (E.ref && now <= E.ref.until) li.push(`<li>💼 ${esc(E.ref.name)}答应推荐你：${E.ref.occ.filter(k => OCC[k]).map(k => OCC[k].name).join('、')}（"熟人推荐" +${E.ref.b} 分，到 ${qName(...qOf(E.ref.until))}）</li>`);
  if (E.letter && now <= E.letter.until) li.push(`<li>✉️ ${esc(E.letter.name)}的推荐信：申请名校、研究生院时 +${E.letter.b} 分</li>`);
  if (E.dealTip && now <= E.dealTip.until) li.push(`<li>📈 ${esc(E.dealTip.name)}说有好项目会先想到你</li>`);
  for (const k of kidsHome()) if (k.prep && k.prep.fee) li.push(`<li>🏫 ${esc(k.name)}在读寄宿学校 · 每年 ${money(k.prep.fee)}</li>`);
  for (const x of E.todo) if (TODO_NAME[x.kind]){ const v = todoVal(x, now); li.push(`<li>⏳ ${TODO_NAME[x.kind](x)}${v > 0 ? `（算进净资产：约 ${money(v)}）` : ''}</li>`); }
  return li.length ? `<ul class="help">${li.join('')}</ul>` : '<p class="hint">还没有。当董事、做理事、设基金会、做遗产规划……都会列在这里。</p>';
}

function showCircle(){ if (!S) return; ensureElite(S); closeModalIfPanel(); SUB.net = 'people'; goTab('net'); }
function circleDo(r){ toast(r.ok ? r.msg : '⚠️ ' + r.msg); render(); }
function doTreat(id){ circleDo(treatContact(id)); }
function doFavor(id, f){ circleDo(askFavor(id, f)); }
function doSellYacht(){ circleDo(sellYacht()); }
function doLeaveBoard(i){ circleDo(leaveBoard(i)); }
function doLeaveMuseum(){ circleDo(leaveMuseum()); }
function doCloseSwiss(){ circleDo(closeSwiss()); }
function doSellArt(i){ circleDo(sellArt(i)); }
function doSellJet(){ circleDo(sellJet()); }
function doDropPledge(){ circleDo(dropPledge()); }
