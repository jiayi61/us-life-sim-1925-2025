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

function contactCard(c){
  const R = CROLE[c.role], treated = c.tq === nowQ(), cost = treatCost(c);
  const favs = R.fav.map(f => { const bad = favorCheck(c, f);
    return `<button class="btn small ${bad ? '' : 'primary'}" ${bad ? `disabled title="${esc(bad)}"` : `onclick="doFavor(${c.id},'${f}')"`}>${FAVOR[f].icon} 请${taG(c.g)}${FAVOR[f].name} ⚡4</button>`; }).join(' ');
  const why = [...new Set(R.fav.map(f => favorCheck(c, f)).filter(Boolean))];
  return `<div class="org-card ${c.close >= 50 ? 'on' : ''}">
    <div class="org-h"><span class="org-ic">${R.icon}</span><b>${esc(c.name)}</b>&nbsp;<small>${cTitle(c)} · ${esc(c.from)}认识的</small><span class="org-st">关系 ${Math.round(c.close)}</span></div>
    ${meterHTML(c.close, c.close >= 50 ? 'sat' : '')}
    <div class="jr-info small">能帮忙推荐的工作：${occNames(c.role)}${c.close >= 50 ? `（关系在 50 以上：应聘这些工作时，"熟人推荐"自动加 ${2 + 2 * c.lvl} 分）` : '（关系 50 以上才会帮你说话）'}</div>
    <div class="opt-row"><button class="btn small" ${treated ? 'disabled title="这一季已经请过了"' : `onclick="doTreat(${c.id})"`}>🍽️ 请${taG(c.g)}吃饭、送礼 ${money(cost)} ⚡3</button> ${favs}</div>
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

function showCircle(){
  ensureElite(S);
  if (typeof unlockConcept === 'function') unlockConcept('弱关系的力量');
  const E = S.elite, Y = S.year, nw = netWorth(), t = eliteTier(nw), W = D[Y].wage;
  const cur = i => i === t ? ' class="cur"' : '';
  const ladder = WTIER.map((w, i) => `<tr><td${cur(i)}>${w.icon} ${w.name}${i === t ? ' ← 你家' : ''}</td><td${cur(i)}>${i ? `${money(tierLine(i))} 以上` : `${money(tierLine(1))} 以下`}</td><td${cur(i)}>${w.pct || '其余约 75%'}</td><td${cur(i)} style="text-align:left">${TIER_FX[i]}</td></tr>`).join('');
  const tax = estateTaxV2(Y, Math.max(0, nw)), taxR = estateTaxDue(nw);
  const cs = E.contacts.slice().sort((a, b) => b.close - a.close);
  const log = E.log.slice(0, 8).map(l => `<li>${qName(...qOf(l.q))} ${l.icon} ${l.title}：${l.msg}</li>`).join('');
  const html = `<div class="jobs2">
    <h2>💎 人脉与地位 <small>${qName(Y, S.q)}</small></h2>
    <div class="macro-strip"><span>${WTIER[t].icon} <b>${WTIER[t].name}</b></span><span>💰 净资产 <b>${money(nw)}</b></span><span>🤝 人脉 <b>${Math.round(S.a.net)}</b></span><span>⭐ 声誉 <b>${Math.round(S.a.rep)}</b></span><span>⚡ 剩余 ${Math.round(S.energy)}</span></div>
    <h3>财富阶层</h3>
    <table class="tbl"><tr><th>阶层</th><th>${Y} 年的家庭净资产</th><th>大约在全国</th><th>会碰到的事</th></tr>${ladder}</table>
    <p class="hint">门槛来自美联储 2022 年《消费者金融调查》：家庭净资产前 25% 约 $658,000，前 10% 约 $194 万，前 1% 约 $1,367 万，前 0.1% 约 $6,180 万；游戏按"相当于多少年的平均工资"换算到 ${Y} 年（${Y} 年平均年薪 ${money(W)}）。阶层越高，每季碰到一件"有钱人才会碰到的事"的机会越大（你家现在每季约 ${pc(EV_P[t])}，人脉高还会多一点）。</p>
    <h3>熟人（${cs.length} 位）</h3>
    <p class="hint">请人帮忙要关系 50 以上，每人两年最多帮一次，会用掉一些情分（关系 −20）；平时不联系，关系每季会淡一点（每周社交时间 8 小时以上、或者同在乡村俱乐部，淡得慢）。关系低于 8 就断了联系。最多记 12 位。</p>
    ${cs.length ? cs.map(contactCard).join('') : '<p class="hint">你还没有记下来的熟人。老同学聚会、乡村俱乐部、慈善晚宴、董事会……都会认识人。</p>'}
    <h3>家族的地位和安排</h3>
    ${standingHTML()}
    <h3>如果现在交班</h3>
    <p>按 ${Y} 年的税法（起征点 ${money(estEx(Y))}，最高税率 ${pc(estTop(Y))}），家产 ${money(nw)} 要交联邦遗产税约 <b>${money(taxR)}</b>${taxR < tax - 1 ? `（原本约 ${money(tax)}${E.trust ? '；做过遗产规划' : ''}${E.swiss ? `；瑞士账户里的 ${money(E.swiss.bal)} 不在账上` : ''}）` : ''}。</p>
    <p class="hint">${estWhy()}</p>
    ${log ? `<h3>最近的事</h3><ul class="help">${log}</ul>` : ''}
    <button class="btn primary" onclick="closeModal()">关闭</button></div>`;
  if (modalKind === 'circle') reopen(() => openModal(html, 'wide', 'circle')); else openModal(html, 'wide', 'circle');
}
function circleDo(r){ toast(r.ok ? r.msg : '⚠️ ' + r.msg); render(); showCircle(); }
function doTreat(id){ circleDo(treatContact(id)); }
function doFavor(id, f){ circleDo(askFavor(id, f)); }
function doSellYacht(){ circleDo(sellYacht()); }
function doLeaveBoard(i){ circleDo(leaveBoard(i)); }
function doLeaveMuseum(){ circleDo(leaveMuseum()); }
function doCloseSwiss(){ circleDo(closeSwiss()); }
function doSellArt(i){ circleDo(sellArt(i)); }
function doSellJet(){ circleDo(sellJet()); }
function doDropPledge(){ circleDo(dropPledge()); }
