// ═══════════════════════════════════════════════════════════════
// v2 界面：开局 · 主界面（简报 / 人生 / 资产）· 求职 · 教育 · 时间 · 简历 · 季度报告 · 传承 · 结局
// ═══════════════════════════════════════════════════════════════
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]));
const pc = (p, d = 0) => (p * 100).toFixed(d) + '%';
const qName = (y, q) => `${y} 年${SEASON[q]}`;
const qOf = i => [START_YEAR + Math.floor(i / 4), i % 4 + 1];
const sgn = v => (v > 0 ? '+' : v < 0 ? '−' : '') + money(Math.abs(v)).replace('-', '');

let toastT;
function toast(m){ const t = $('#toast'); t.innerHTML = m; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 3400); }
let modalKind = null;
function openModal(html, cls = '', kind = null){
  const m = $('#modal'); m.className = 'modal show ' + cls; modalKind = kind;
  $('#modal-body').innerHTML = html; $('#modal-body').scrollTop = 0;
}
function closeModal(){ $('#modal').className = 'modal'; modalKind = null; }
// 重画同一个弹窗时保留滚动位置
function reopen(fn){ const st = $('#modal-body').scrollTop; fn(); $('#modal-body').scrollTop = st; }
function runQueue(items, done){
  const next = () => { const f = items.shift(); if (f) f(next); else { closeModal(); if (done) done(); } };
  next();
}
function unlockConcept(name){
  if (!S || !name || !CONCEPTS[name] || S.concepts.includes(name)) return false;
  S.concepts.push(name); renderTop(); return true;
}
const CRED_NAMES = { hs:'高中文凭', biz:'商业学校证书', teach:'师范文凭', rn:'护士执照', aa:'副学士（两年制）', ba:'学士', jd:'法学博士（JD）', md:'医学博士（MD）', mba:'MBA', ms:'理工科硕士', bootcamp:'编程训练营证书', elite:'名校毕业' };
function credName(c){ return c.startsWith('ba:') ? `${MAJORS[c.slice(3)].name}学士` : c.startsWith('phd:') ? `${MAJORS[c.slice(4)].name.replace('/医预', '')}博士（PhD）` : CRED_NAMES[c] || c; }
const credList = () => S.creds.filter(c => (c !== 'ba' || !S.creds.some(x => x.startsWith('ba:'))) && (c !== 'phd' || !S.creds.some(x => x.startsWith('phd:')))).map(credName);

// ═════════ 开局 ═════════
const START = { gender:'M', bg:'mid', name:null, custom:false, innate:null, confirm:false };
const GENDER_NOTE = {
  M: '1920–50 年代，大多数家庭只靠丈夫一份收入。1940–1973 年有征兵：二战、朝鲜战争、越南战争期间，适龄男性随时可能接到入伍通知；读大学、结婚生子、某些职业可以缓召，规则随年代变化。',
  F: '你会经历真实的历史规则：很多学区、银行和办公室有"婚姻禁令"（结婚就得辞职）；工程、金融、法律等职业几十年里几乎不招女性；同一岗位工资也低一截；1975 年以前申请贷款时收入常被打折。二战期间工厂向女性敞开大门，1960–70 年代的几部法律逐步改变了这一切。',
};
function innBar(label, v, tip){ return `<div class="attr" title="${esc(tip)}"><span class="al">${label}</span><span class="ab"><i style="width:${clamp(v, 0, 100)}%"></i></span><span class="av">${Math.round(v)}</span></div>`; }
function showStart(){
  const saved = load();
  const hasSave = saved && saved.v === 2 && saved.year;
  if (!START.innate) START.innate = rollInnate(null);
  const names = NAMES[1907][START.gender];
  if (!START.custom && !names.includes(START.name)) START.name = names[0];
  const inn = START.innate;
  openModal(`<div class="start">
    <div class="logo">🇺🇸📈</div>
    <h1>美国百年 · 季度版</h1>
    <h2 class="sub">1925–2025：一个家族、四百个季度的经济史</h2>
    <p class="left">你生于 1907 年，1925 年 1 月刚满 18 岁。每个季度（❄️冬 🌸春 ☀️夏 🍂秋）你都可以花<b>精力</b>做决定：找工作、读书、安排时间、存钱和投资。投资方式会随着历史一步步出现。你会恋爱、结婚、生孩子；你选定的孩子 18 岁那年夏天接手家业（没有孩子的话，65 岁时交给侄子或侄女）。</p>
    ${hasSave ? `<button class="btn primary big" id="cont">▶ 继续：${esc(saved.name)}，${saved.year > END_YEAR ? '一百年已结束' : qName(saved.year, saved.q)}</button>` : ''}
    <h3>① 性别</h3>
    <div class="seg">${['M', 'F'].map(g => `<button class="chip big ${START.gender === g ? 'on' : ''}" data-g="${g}">${g === 'M' ? '👨 男' : '👩 女'}</button>`).join('')}</div>
    <p class="hint left">${GENDER_NOTE[START.gender]}</p>
    <h3>② 出身</h3>
    <div class="bgs">${Object.entries(BACKGROUNDS).map(([k, b]) => `<button class="btn job ${START.bg === k ? 'sel' : ''}" data-bg="${k}"><span class="jicon">${b.icon}</span><b>${b.name}</b><br><small>${b.desc}</small><br>
      <small>💵 ${money(b.cash)}${b.savings ? ' + 存款 ' + money(b.savings) : ''} · 🎓 ${EDU_NAMES[b.edu]} · 读大学时父母出 ${Math.round(b.college * 100)}% 学费</small></button>`).join('')}</div>
    <h3>③ 名字</h3>
    <div class="seg">${names.map(n => `<button class="chip ${START.name === n && !START.custom ? 'on' : ''}" data-n="${n}">${n}</button>`).join('')}
      <input id="nm" class="nm" maxlength="10" placeholder="或者自己取名" value="${START.custom ? esc(START.name) : ''}"></div>
    <h3>④ 天赋 <small>遗传而来；0–100 = 在同龄人中的百分位</small></h3>
    <div class="attrs innate">
      ${innBar('🧮 数理天赋', inn.math, '影响学数理、编程、金融等技能的速度，也影响起始数理能力')}
      ${innBar('✨ 颜值', inn.looks, '外貌在前 30% 左右的人收入约高 5%，后 10% 左右约低 5–10%（Hamermesh & Biddle 1994）')}
      ${innBar('💪 体质', inn.body, '影响健康，健康决定每季的精力上限')}
    </div>
    <p class="hint">下一代的天赋一半来自父母、一半随机。</p>
    <button class="btn" id="reroll">🎲 重新投胎</button>
    <div class="startgo"><button class="btn primary big" id="go">${hasSave ? (START.confirm ? '⚠️ 再点一次：覆盖旧存档并开始' : '开始新的人生（会覆盖上面的存档）') : '开始人生 ▶'}</button></div>
    <p class="hint">经典版（按年）的存档是分开保存的，不受影响。</p>
  </div>`, 'start', 'start');
  $$('[data-g]').forEach(b => b.onclick = () => { START.gender = b.dataset.g; if (!START.custom) START.name = null; START.confirm = false; showStart(); });
  $$('[data-bg]').forEach(b => b.onclick = () => { START.bg = b.dataset.bg; START.confirm = false; showStart(); });
  $$('[data-n]').forEach(b => b.onclick = () => { START.name = b.dataset.n; START.custom = false; showStart(); });
  $('#nm').oninput = e => { const v = e.target.value.trim(); START.custom = !!v; START.name = v || null; };
  $('#reroll').onclick = () => { START.innate = rollInnate(null); showStart(); };
  $('#go').onclick = () => { if (hasSave && !START.confirm){ START.confirm = true; return showStart(); } beginNew(); };
  if ($('#cont')) $('#cont').onclick = () => resume(saved);
}
function beginNew(){
  const name = (START.name || '').trim() || NAMES[1907][START.gender][0];
  startGame({ gender:START.gender, bg:START.bg, name, innate:START.innate });
  START.innate = null; START.confirm = false;
  render();
  showWelcome(() => startQuarter());
}
function resume(saved){
  S = saved;
  S.flags = S.flags || {};
  if (S.year > END_YEAR){ render(); return showEnd(); }
  if (S.stage === 'pending') return startQuarter();
  closeModal(); render();
}
function showWelcome(next){
  const B = BACKGROUNDS[S.bg];
  openModal(`<div class="ev">
    <div class="ev-tag">1925 年冬 · 欢迎</div>
    <div class="ev-icon">${S.gender === 'F' ? '👩' : '👨'}</div>
    <h2>${esc(S.name)}，18 岁</h2>
    <div class="ev-text">
      <p>${B.desc}</p>
      <ul class="help">
        <li>🗓️ <b>每回合是一个季度</b>：❄️冬（1–3 月）、🌸春（4–6 月）、☀️夏（7–9 月）、🍂秋（10–12 月）。季度结束时，工资、开销、利息和股价涨跌一起结算。</li>
        <li>⚡ <b>精力</b>：每季约 100 点，做事要花精力（投简历 8、面试 10、交易 5……）。加班、失业的焦虑、欠债都会提前吃掉一部分精力。精力不够也能透支，但会伤身体。</li>
        <li>⏰ <b>时间</b>：每周清醒时间 112 小时。工作、上课、家务是固定的，剩下的分给自学、社交、运动和休息。</li>
        <li>📊 <b>能力</b>：0–100 = 你在同龄人中的百分位。找工作时看能力、经验、学历和人脉，结果是一个概率，不是保证。</li>
        <li>💰 现在你只有<b>现金</b>和<b>银行储蓄</b>。国债、股票、房子……会随着历史和你的财商一步步出现，每出现一种都会先给你讲清楚。</li>
        <li>📰 每季开始先看左上角的<b>本季简报</b>：上一季的经济数据和你的待办事项。这一季股市会怎样，要等季度结束才知道。</li>
        <li>🛒 <b>消费</b>：吃穿住行、娱乐、旅行、慈善……每一项都可以选节省、普通、讲究或奢侈，旁边写着同时代普通家庭花多少。花得多更快乐、更健康，但存下的钱就少了。</li>
        <li>🕯️ <b>寿命</b>：按真实的历史生命表，每年都有一定的死亡风险（1925 年的 18 岁男性活到 65 岁的概率约六成）。保持健康能降低风险；早逝的话，家产由信托代管到继承人成年。</li>
        <li>💞 <b>恋爱和家庭</b>：从第二个季度起，你会在家人介绍、朋友、同学、同事、教会、舞厅等地方认识人。结婚后，家务、带孩子和理财可以分工；你亲手养大的孩子会在 18 岁那年接班。${S.gender === 'M' ? '1940–1973 年还有征兵。' : ''}</li>
      </ul>
    </div>
    <button class="btn primary" id="ev-next">开始第一个季度 ▶</button></div>`, 'event');
  $('#ev-next').onclick = next;
}

// ═════════ 季度流程 ═════════
function startQuarter(){ afterBegin(beginQuarter()); }
function afterBegin(br){
  if (!br || br.end){ render(); return showEnd(); }
  if (br.death){ render(); return showDeath(); }
  if (br.handover){ render(); return showHandover(br.handover); }
  const q = [];
  if (br.important && br.important.length) q.push(next => showNotice(br.important, next));
  (br.events || []).forEach(e => q.push(next => showEventCard(e, next)));
  (br.unlocks || []).forEach(k => q.push(next => showUnlock(k, next)));
  q.push(next => showCards(next));                 // 等你做决定的事：求婚、婚礼、取名、产后安排、入伍通知
  render();
  runQueue(q, render);
}
const cardsThen = () => showCards(() => { closeModal(); render(); });
function endTurn(){
  if (!S || S.stage !== 'act') return;
  if (S.pending.length) return cardsThen();
  closeModal();
  afterEnd(endQuarter());
}
function afterEnd(er){
  const q = [];
  er.events.forEach(e => q.push(next => showEventCard(e, next)));
  q.push(next => showReport(er.report, next));
  render();
  runQueue(q, startQuarter);
}
function doFF(){
  if (!S || S.stage !== 'act') return;
  if (S.pending.length) return cardsThen();
  closeModal();
  const r = fastForward(40);
  const after = () => {
    if (r.end){ render(); return showEnd(); }
    if (r.er) return afterEnd(r.er);
    if (r.br) return afterBegin(r.br);
    render();
  };
  if (r.n === 1 && r.er) return after();
  showFFSummary(r, after);
}
function showFFSummary(r, next){
  const y1 = Math.min(S.year, END_YEAR);
  openModal(`<div class="report">
    <h2>⏩ 快进了 ${r.n} 个季度</h2>
    <p>${qName(r.y0, r.q0)} → ${S.year > END_YEAR ? '2025 年底' : qName(y1, S.q)}</p>
    <div class="nw-line">💰 净资产 ${money(r.nw0)} → <b>${money(netWorth())}</b><br><small>扣除通胀（1925 年美元）：${money(r.real0)} → ${money(realNW())}</small></div>
    ${r.log.length ? `<h3>这段时间里</h3>${r.log.map(m => `<div class="note imp">${m}</div>`).join('')}` : '<p class="hint">风平浪静，没有特别的事。</p>'}
    ${r.idle ? '<div class="note">你现在没有工作，也没在读书，快进先停下来。去求职市场或教育里看看吧。</div>' : ''}
    ${r.er ? '<p class="hint">下面是最后一季的详细结算。</p>' : ''}
    <button class="btn primary big" id="ff-next">继续 ▶</button></div>`, 'report');
  $('#ff-next').onclick = () => { closeModal(); next(); };
}
function showNotice(list, next){
  openModal(`<div class="ev"><div class="ev-tag">${qName(S.year, S.q)} · 新的季度</div>
    <div class="ev-text">${list.map(m => `<div class="note imp">${m}</div>`).join('')}</div>
    <button class="btn primary" id="ev-next">继续 ▶</button></div>`, 'event');
  $('#ev-next').onclick = next;
}

// ═════════ 事件卡 ═════════
function showEventCard(e, next){
  const effectMsg = e.effect ? e.effect(S) : '';
  const choices = (e.choices || []).filter(c => !c.cond || c.cond(S));
  const tag = `${e.year} 年${SEASON[evQ(e)]} · ${e.phase === 'pre' ? '新闻' : '这一季发生了……'}`;
  openModal(`<div class="ev">
    <div class="ev-tag ${e.phase}">${tag}</div>
    <div class="ev-icon">${e.icon}</div>
    <h2>${e.title}</h2>
    <p class="ev-text">${evText(e)}</p>
    ${effectMsg ? `<div class="ev-effect">${effectMsg}</div>` : ''}
    ${e.why ? `<button class="why-btn" id="why-btn">🤔 为什么会这样？</button>
    <div class="why" id="why" hidden>${e.why}${e.concept ? `<div class="concept-tag">📘 知识点：${e.concept}</div>` : ''}</div>` : ''}
    <div class="choices" id="choices">
      ${choices.length ? choices.map((c, i) => `<button class="btn choice" data-i="${i}">${c.label}</button>`).join('')
                       : `<button class="btn primary" id="ev-next">继续 ▶</button>`}
    </div></div>`, 'event');
  if ($('#why-btn')) $('#why-btn').onclick = () => {
    $('#why').hidden = false; $('#why-btn').hidden = true;
    if (unlockConcept(e.concept)) $('#why').insertAdjacentHTML('beforeend', '<div class="new-k">✨ 新知识点 +1</div>');
  };
  const fin = () => { render(); next(); };
  if (choices.length){
    $$('.choice').forEach(b => b.onclick = () => {
      let msg = choices[+b.dataset.i].fx(S) || '';
      $('#choices').innerHTML = `<div class="ev-effect">${msg}</div><button class="btn primary" id="ev-next">继续 ▶</button>`;
      $('#ev-next').onclick = fin; render();
    });
  } else $('#ev-next').onclick = fin;
}

// ═════════ 新投资方式的介绍卡 ═════════
function histLine(kind){
  const h = histStats(kind);
  if (!h || h.yrs < 1) return '';
  return `<p>📊 <b>游戏开始以来</b>（${h.yrs.toFixed(h.yrs < 3 ? 1 : 0)} 年）：年化 ${pct(h.ann)}，扣除通胀 ${pct(h.real)}；最差的一季 ${pct(h.worst)}（${h.wq}），最好的一季 ${pct(h.best)}（${h.bq}）；从高点算的最大跌幅 ${pct(h.mdd)}。</p>`;
}
const UNLOCK_TEXT = {
  bonds: () => ({ icon:'📜', title:'美国国债', html:`
    <p>把钱借给联邦政府，每年拿固定利息，到期还本。现在长期国债的收益率约 <b>${bondYield(S.year).toFixed(1)}%</b>，银行储蓄是 ${savingsRate(S.year).toFixed(1)}%。</p>
    <p>⚠️ <b>债券价格和利率反着走</b>：市场利率上升时，你手里低利率的旧债券就不值钱了；利率下降时则会涨价。所以国债也会亏钱，只是通常比股票温和得多。</p>
    ${histLine('bonds')}
    <p>🧭 <b>什么时候用它</b>：想比存款多赚一点、又不想承受股市大起大落的钱。利率处在高位时买长期国债，等于把高利率锁定很多年。</p>
    <p>⚡ 每次买卖花 ${ECOST.trade} 点精力。国债不会像 1930 年代的银行那样倒闭。</p>` }),
  stocks: () => ({ icon:'📈', title:'股票（大盘股票组合）', html:`
    <p>买入一篮子大公司的股票，相当于今天的指数基金。回报 = <b>分红</b>（现在股息率约 ${divYield(S.year).toFixed(1)}%）+ <b>股价涨跌</b>。</p>
    <p>📊 1871–1925 年，美国股票含分红的年化回报约 7%（Cowles 委员会与 Shiller 整理的数据），但经常一年就跌 20% 以上。</p>
    ${histLine('stocks')}
    <p>⚠️ <b>短期涨跌没人能预测</b>。你在这个游戏里会看到季度回报从 −40% 到 +90% 都出现过。每季简报只告诉你上一季发生了什么。</p>
    <p>🧭 <b>什么时候买、什么时候卖</b>：只把几年内用不到的钱放进股市；不要借钱买；跌的时候不要恐慌卖出。"什么时候卖"最好的答案通常是"需要用钱的时候"，而不是"害怕的时候"。长期持有、坚持定期买入，比猜涨跌可靠得多。</p>
    <p>💸 现在每笔交易的佣金约 <b>${(commission(S.year, S.q) * 100).toFixed(1)}%</b>（1975 年以前是固定佣金制，买卖都很贵）。⚡ 每次买卖 ${ECOST.trade} 点精力。</p>` }),
  margin: () => ({ icon:'📞', title:'借钱买股票（保证金交易）', html:`
    <p>券商允许你用股票做抵押借钱，买更多股票。现在的规则：借款最多是你自己股票权益的 <b>${maxLeverage(S.year)} 倍</b>，借款年利率约 <b>${callRate(S.year).toFixed(1)}%</b>。</p>
    <p>⚠️ <b>追加保证金</b>：如果季度内的某个时刻，股价跌到让你的权益低于持仓市值的 <b>${Math.round(maintMargin(S.year) * 100)}%</b>，券商会在最低点强制卖光你的股票。</p>
    <p>例子：$1,000 本金借 $2,000，持仓 $3,000。股价跌 17%，持仓只剩 $2,500，还掉 $2,000 借款后权益 $500，只占 20%，触发强制平仓。你的 $1,000 一个季度里就只剩 $500，而且错过了之后的反弹。</p>
    <p>🧭 杠杆会把涨跌都放大。1929 年的崩盘里，很多人就是这样被迫在最低点卖光的。</p>` }),
  home: () => ({ icon:'🏡', title:'买房自住', html:`
    <p>一套普通住宅现在约 <b>${money(S.housePx)}</b>，首付 <b>${Math.round(downRatio(S.year) * 100)}%</b>。今年的房贷：${mortgageTerms(S.year).label}。</p>
    ${S.year < 1935 ? '<p>⚠️ 1930 年代以前的房贷是<b>气球贷</b>：几年里只付利息，到期必须一次还清本金或者续贷。如果到期时银行自己缺钱、不肯续贷，房子就可能被收回。</p>' : ''}
    <p>💡 住自己的房子就<b>不用再交房租</b>（租房的话每年约 ${money(livingInfo().rentEq)}），改为付房贷；每年维护费约房价的 1%。房价长期大致跟着通胀走，但也会大起大落。</p>
    <p>🏦 银行最多按你收入的 ${loanMult(S.year)} 倍放贷${S.gender === 'F' && S.year < 1975 ? '，而且 1975 年以前通常只按一半计算女性的收入' : ''}。⚡ 买卖房子都要花 ${ECOST.house} 点精力。</p>` }),
  rental: () => ({ icon:'🏘️', title:'出租房（当房东）', html:`
    <p>买房出租：毛租金回报约 <b>${rentYield(S.year).toFixed(1)}%</b>，扣掉房产税和维修（约房价的 2%）后净回报约 <b>${(rentYield(S.year) - 2).toFixed(1)}%</b>，再加上房价本身的涨跌。</p>
    <p>⚠️ 经济萧条时会空置、收不上租；贷款买的出租房首付 ${Math.round(downRatioInvest(S.year) * 100)}%，利率比自住高一点。如果净租金回报低于贷款利率，每年都要倒贴，只能赌房价上涨。</p>
    <p>⚡ 买卖要花 ${ECOST.house} 点精力，还要付约 5% 的中介费。</p>` }),
  mmf: () => ({ icon:'🫙', title:'货币市场基金', html:`
    <p>1970 年代出现的新产品：把大家的钱集中起来买短期国债和大额存单，收益约等于短期利率（现在约 <b>${D[S.year].bill.toFixed(1)}%</b>）。</p>
    <p>💡 为什么它会火：Q 条例给银行存款利率设了上限（现在储蓄只有 ${savingsRate(S.year).toFixed(1)}%），而通胀越来越高。货币基金不受这个上限限制，1970 年代末大量存款从银行搬了过去。</p>
    <p>⚠️ 它不是银行存款，没有存款保险（不过历史上几乎没有亏过）。</p>` }),
  gold: () => ({ icon:'🪙', title:'黄金', html:`
    <p>从 1975 年 1 月 1 日起，美国人可以重新合法持有黄金了（1933 年起被禁止了四十多年）。现在金价约 <b>$${fmt(goldQ(S.year, S.q))}/盎司</b>。1971 年以前是 $35。</p>
    <p>⚠️ 黄金<b>没有利息、没有分红</b>，回报完全靠价格涨跌，而金价波动非常大：1974 年底到 1976 年跌了快一半，1980 年又冲到 $850。通胀失控、人们不信任纸币时，它往往表现最好。</p>
    <p>💸 买卖时金店收约 1% 的差价。⚡ 每次买卖 ${ECOST.trade} 点精力。</p>` }),
  mayday: () => ({ icon:'📉', title:'"五月节"：佣金自由化', info:true, html:`
    <p>1975 年 5 月 1 日起，证券交易委员会取消了延续 180 多年的<b>固定佣金制度</b>。券商可以自由定价，嘉信理财（Charles Schwab）等折扣券商开始大幅降价。</p>
    <p>💡 你买卖股票的佣金从约 1.5% 降到了约 <b>${(commission(S.year, S.q) * 100).toFixed(1)}%</b>，以后还会越来越低：1990 年代网上交易，2019 年起主要券商零佣金。</p>
    <p>🧭 交易成本越低，频繁买卖的代价越小——但"频繁买卖"本身通常就会拖累回报。</p>` }),
  index: () => ({ icon:'🧺', title:'第一只指数基金', info:true, html:`
    <p>1976 年 8 月，先锋集团（Vanguard）的约翰·博格尔推出了第一只面向普通人的指数基金，跟踪标准普尔 500 指数。首次募资只有约 1,100 万美元，被同行嘲笑为"博格尔的愚蠢"。</p>
    <p>💡 道理很简单：大多数主动管理的基金，扣掉费用后长期跑不赢大盘。与其花钱请人挑股票，不如以极低的费用买下整个市场。</p>
    <p>（游戏里的"股票"从一开始就是按大盘计算的，相当于你提前用上了指数基金。）</p>` }),
};
function showUnlock(k, next){
  const u = UNLOCK_TEXT[k] ? UNLOCK_TEXT[k]() : { icon:'🔓', title:k, html:'' };
  openModal(`<div class="ev unlock">
    <div class="ev-tag new">${u.life ? '🌱 人生的新阶段' : u.info ? '📰 市场的变化' : '🔓 新的投资方式'}</div>
    <div class="ev-icon">${u.icon}</div>
    <h2>${u.title}</h2>
    <div class="ev-text">${u.html}</div>
    <button class="btn primary" id="ev-next">知道了 ▶</button></div>`, 'event');
  $('#ev-next').onclick = () => { render(); next(); };
}

// ═════════ 主界面 ═════════
function render(){
  if (!S) return;
  renderTop();
  if (S.year > END_YEAR){
    $('#brief').innerHTML = `<h3>🎬 一百年结束了</h3><button class="btn primary" onclick="showEnd()">看结局</button> <button class="btn" onclick="showStart()">重新开始</button>`;
    $('#life').innerHTML = ''; $('#assets').innerHTML = ''; $('#bottom').innerHTML = '';
    save(); return;
  }
  renderBrief(); renderLife(); renderAssets(); renderBottom();
  save();
}
function renderTop(){
  const end = S.year > END_YEAR, nw = netWorth();
  const e = Math.round(S.energy), mx = Math.max(1, S.energyMax);
  $('#top').innerHTML = `
    <div class="pill year">${end ? '🎬 2025 年终' : `${SEASON_ICON[S.q]} ${S.year} 年${SEASON[S.q]} <small>${QMONTH[S.q]}</small>`}</div>
    <div class="pill">${genLabel(S.gen)} · ${esc(S.name)} · ${S.age} 岁</div>
    ${end ? '' : `<button class="pill btnpill energy ${e < 15 ? 'low' : ''}" onclick="showEnergy()" title="点击查看精力怎么算">⚡ ${e}/${mx}<span class="ebar"><i style="width:${clamp(e / mx * 100, 0, 100)}%"></i></span></button>`}
    <button class="pill btnpill money" onclick="showWealth()" title="点击查看家族财富曲线">💰 ${money(nw)}</button>
    <div class="pill real" title="扣除通胀后，相当于 1925 年的购买力">🧺 1925$ ${money(nw / S.cpiIdx)}</div>
    <button class="pill btnpill" onclick="showResume()">📄 简历</button>
    <button class="pill btnpill" onclick="showGlossary()">📘 ${S.concepts.length}</button>
    <button class="pill btnpill" onclick="showHelp()">❓</button>`;
}
function prevMarket(){
  const [py, pq] = prevQ(S.year, S.q);
  return py < START_YEAR ? null : QM(py, pq);
}
function renderBrief(){
  const Y = S.year, Q = S.q, d = D[Y], pm = prevMarket(), [py, pq] = prevQ(Y, Q);
  const ind = (l, v, cls, tip) => `<div class="ind" title="${esc(tip)}"><div class="ind-l">${l}</div><div class="ind-v ${cls}">${v}</div></div>`;
  let inds, sub;
  if (pm){
    sub = `${qName(py, pq)}的数据`;
    inds = ind('📈 股市', pct(pm.stk), pm.stk >= 0 ? 'pos' : 'neg', `${qName(py, pq)}大盘股票的总回报（含分红）；季度内最低点 ${pct(pm.dd)}${pm.estStk ? '。1926 年年中以前没有月度数据，这是用全年数据拆分的近似值' : ''}`)
      + ind('🛒 物价', pct(pm.cpi), pm.cpi > 1.5 || pm.cpi < -1 ? 'neg' : '', `消费者物价指数这一季的变化（折合年率约 ${pct((Math.pow(1 + pm.cpi / 100, 4) - 1) * 100)}）`)
      + ind('👷 失业率', pm.un.toFixed(1) + '%', pm.un > 8 ? 'neg' : '', '想工作但找不到工作的人占劳动力的比例' + (py < 1948 ? '。1948 年以前只有年度数据，季度值是插值' : ''))
      + ind('💲 短期利率', d.bill.toFixed(1) + '%', '', '3 个月期国债的年利率，代表"钱的价格"');
  } else {
    const d0 = D[1924]; sub = '1924 年全年的数据';
    inds = ind('📈 股市', pct(d0.sp), d0.sp >= 0 ? 'pos' : 'neg', '1924 年大盘股票的总回报（含分红）')
      + ind('🛒 物价', pct(d0.cpi), '', '1924 年全年物价变化') + ind('👷 失业率', d0.unemp + '%', '', '1924 年')
      + ind('💲 短期利率', d.bill.toFixed(1) + '%', '', '3 个月期国债的年利率');
  }
  const ml = maxLeverage(Y);
  const rules = [
    Y < 1933 ? ['🪙 金本位', true, '美元可以按 $20.67/盎司兑换黄金'] : Y < 1971 ? ['🪙 美元挂钩黄金 $35', true, '1934 年起金价定为 $35/盎司；1933–1974 年私人持有黄金违法'] : ['🪙 美元与黄金脱钩', false, '1971 年尼克松关闭黄金兑换窗口，金价自由浮动'],
    ['🛡️ 存款保险', Y >= 1934, Y >= 1934 ? '联邦存款保险公司（FDIC）保护你的银行存款' : '银行倒闭时，存款可能拿不回来'],
    S.unlocked.stocks ? [`📞 借钱买股 ≤ ${ml}×`, ml > 0, '借款最多是你自己股票权益的几倍'] : null,
    [`🧾 平均税率 ${Math.round(taxRate(Y) * 100)}%`, true, '工资收入的平均税负（含社保工资税，近似）'],
    S.unlocked.stocks ? [`💸 股票佣金 ${(commission(Y, Q) * 100).toFixed(1)}%`, true, '每笔买卖的佣金'] : null,
    [`🎓 学生贷款${loansOpen(Y) ? '' : '（还没有）'}`, loansOpen(Y), '1958 年起联邦政府提供学生贷款'],
  ].filter(Boolean);
  const todos = todoList();
  $('#brief').innerHTML = `
    <h3>📰 本季简报 <small>${sub}</small></h3>
    <div class="ind-grid">${inds}${pm && typeof invBriefInds === 'function' ? invBriefInds(py, pq, ind) : ''}</div>
    ${typeof invBriefLine === 'function' ? invBriefLine() : ''}
    <div class="rules">${rules.map(([t, on, tip]) => `<span class="${on ? '' : 'off'}" title="${esc(tip)}">${t}</span>`).join('')}</div>
    <h4 class="sec">✅ 这一季可以做的事</h4>
    <ul class="todo">${todos.map(t => `<li><span class="ti">${t.icon}</span><span class="tt">${t.text}</span>${t.btn ? `<button class="btn small" onclick="${t.fn}">${t.btn}</button>` : ''}</li>`).join('')}</ul>
    <div class="ecosts">⚡ 精力花费：交易 ${ECOST.trade} · 调整时间 ${ECOST.time} · 投简历 ${ECOST.apply} · 面试 ${ECOST.interview} · 报名读书 ${ECOST.enroll} · 买卖房子 ${ECOST.house} · 辞职/退学 ${ECOST.quit} · 约会 ${ECOST.date} · 求婚 ${ECOST.propose} · 家庭安排 ${ECOST.family}</div>
    ${wcMiniHTML()}`;
  wcMini();
}
function todoList(){
  const t = [], Y = S.year, liv = livingAnnual();
  const offers = S.apps.filter(a => a.stage === 'offer'), ivs = S.apps.filter(a => a.stage === 'interview');
  const homemaker = isHomemaker(), sp = S.married && S.spouse;
  if (S.pending.length) t.push({ icon:'📨', text:`有 <b>${S.pending.length}</b> 件事等你决定。`, btn:'去决定', fn:'cardsThen()' });
  if (offers.length) t.push({ icon:'📩', text:`你有 <b>${offers.length}</b> 个录用通知，<b>只在本季有效</b>。`, btn:'去看看', fn:'showJobs()' });
  if (ivs.length) t.push({ icon:'🤝', text:`${ivs.length} 家单位请你去面试（每次 ⚡${ECOST.interview}）。`, btn:'去面试', fn:'showJobs()' });
  if (S.school && !S.school.active){ const [y, q] = qOf(S.school.startAt); t.push({ icon:'🎒', text:`你已被${S.school.key === 'elite' ? eliteName(S) : PROGRAMS[S.school.key].name}录取，${qName(y, q)}开学。` }); }
  if (!S.job && !(S.school && S.school.active) && !S.mil && S.age < 65 && !offers.length){
    const best = Object.keys(OCC).filter(k => !occCheck(S, k)).map(k => ({ k, p: jobOdds(S, k, Y, S.q).p })).sort((a, b) => b.p - a.p)[0];
    t.push({ icon:'🔎', text: homemaker ? `你${S.married ? `是${S.gender === 'F' ? '家庭主妇' : '家庭主夫'}` : '在家带孩子'}。想出去工作的话，可以看看求职市场。`
      : `你还没有工作${S.unempQ > 1 ? `（已经 ${S.unempQ} 个季度）` : ''}。本季失业率约 ${unempQ(Y, S.q).toFixed(1)}%${best ? `，你最有把握的是${OCC[best.k].icon}${OCC[best.k].titles[targetLevel(S, best.k)]}（约 ${pc(best.p)}）` : ''}。`, btn:'求职市场', fn:'showJobs()' });
  }
  if (!hasCred(S, 'hs') && !S.school) t.push({ icon:'🌙', text:'你没有高中文凭，很多工作进不去。可以上夜校补读，不用辞职。', btn:'教育', fn:'showEdu()' });
  else if (!S.school && S.age <= 26 && !hasCred(S, 'ba') && hasCred(S, 'hs')) t.push({ icon:'🎓', text:`要不要读大学？学位项目都在夏季（7–9 月）开学，${S.q <= 2 ? '现在申请正好' : '现在申请的话明年夏天开学'}。`, btn:'教育', fn:'showEdu()' });
  if (S.mil) t.push({ icon:'🪖', text:`你在${S.mil.branch === 'co' ? '做替代服务' : BRANCH[S.mil.branch].name + '服役'}，还有约 ${Math.max(0, S.mil.until - nowQ())} 个季度。`, btn:'兵役', fn:'showDraft()' });
  else { const di = draftInfo(); if (di && di.eligible && di.rate > 0.001) t.push({ icon:'🪖', text:`${di.P.label}：你这一季约有 ${pc(di.rate, 1)} 的可能接到入伍通知。`, btn:'看规则', fn:'showDraft()' }); }
  if (S.unlocked.dating && !S.married){
    const r = S.dating.rel;
    if (r) t.push({ icon:'💗', text:`你在和${esc(r.c.name)}交往（亲密度 ${Math.round(r.close)}）。${!canPropose() ? '可以考虑求婚了。' : ''}`, btn:'恋爱', fn:'showDating()' });
    else if (S.dating.pool.length) t.push({ icon:'💌', text:`你最近认识了 ${S.dating.pool.map(c => esc(c.name)).join('、')}。`, btn:'看看', fn:'showDating()' });
  }
  if (sp && sp.sat < 45) t.push({ icon:'😟', text:`${esc(sp.name)}的满意度只有 ${Math.round(sp.sat)}，离婚的风险在上升。`, btn:'家庭', fn:'showFamily()' });
  if (S.family.preg) t.push({ icon:'🤰', text:`${S.family.preg.by === 'me' ? '你' : esc(sp ? sp.name : '')}怀孕了，大约 ${Math.max(1, 3 - S.family.preg.q) * 3} 个月后出生。` });
  if (!S.flags.timeSet) t.push({ icon:'⏰', text:'安排每周的业余时间：自学能提高能力，社交积累人脉，运动保持健康。', btn:'时间安排', fn:'showTime()' });
  const spare = S.cash - liv / 4 - 50;
  if (spare > 100){
    const opts = ['savings', 'bonds', 'stocks'].filter(k => S.unlocked[k]).map(k => k === 'savings' ? `银行储蓄 ${savingsRate(Y).toFixed(1)}%` : k === 'bonds' ? `国债约 ${bondYield(Y).toFixed(1)}%` : '股票');
    t.push({ icon:'💵', text:`现金 ${money(S.cash)} 没有利息。留够一个季度的开销（约 ${money(liv / 4)}），其余可以放进：${opts.join('、')}。`, btn:'看资产', fn:"document.getElementById('assets').scrollIntoView({behavior:'smooth'})" });
  }
  if (S.debt > 1) t.push({ icon:'💸', text:`你欠了 ${money(S.debt)}，年息 ${Math.round(debtRate(Y) * 100)}%。有现金时会自动先还债。` });
  if (S.loan > 0){ const dd = marginCallDrop(); t.push({ icon:'📞', text:`你借了 ${money(S.loan)} 买股票。季度内只要跌 <b>${Math.abs(dd).toFixed(0)}%</b> 就会被强制平仓。` }); }
  if (S.q === 4 && S.job){ const p = promoOdds(); if (p && p.p > 0) t.push({ icon:'⬆️', text:`秋季是年终考评：这一季结束时，你有约 ${pc(p.p, p.p < 0.1 ? 1 : 0)} 的机会升为${OCC[S.job.key].titles[S.job.level + 1]}。加班或提高相关能力会有帮助。` }); }
  if (S.energy < 15) t.push({ icon:'😮‍💨', text:`精力只剩 ${Math.round(S.energy)}。还能透支到 −20，但每透支 5 点，健康 −1。` });
  if (typeof extraTodos === 'function') t.push(...extraTodos());
  if (typeof careerTodos === 'function') t.push(...careerTodos());
  if (!t.length) t.push({ icon:'☕', text:'没有特别要处理的事。可以直接结束本季，或者用"快进"跳到有事发生的时候。' });
  return t;
}
function attrRow(k, v, desc, delta){
  return `<div class="attr" title="${esc(desc)}" onclick="toast('${esc(labelOf(k))}：${esc(desc).replace(/'/g, '')}')"><span class="al">${labelOf(k)}</span><span class="ab"><i style="width:${clamp(v, 0, 100)}%"></i></span><span class="av">${Math.round(v)}</span></div>`;
}
const TCOL = { work:'#e85d75', mil:'#6b7d3a', school:'#ffb347', study:'#2f7de1', social:'#9b59b6', circle:'#c9a0dc', exercise:'#2fa84f', house:'#a0826d', care:'#f29bb8', commute:'#9a9a9a', rest:'#dcdcd0' };
const TNAME = { work:'工作', mil:'服役', school:'上课', study:'自学', social:'社交', circle:'社交圈', exercise:'运动', house:'家务', care:'带孩子', commute:'通勤', rest:'休息' };
function timeBar(tb){
  const keys = ['work', 'mil', 'school', 'study', 'social', 'circle', 'exercise', 'house', 'care', 'commute', 'rest'];
  return `<div class="tbar">${keys.filter(k => tb[k] > 0).map(k => `<i style="width:${tb[k] / 112 * 100}%;background:${TCOL[k]}" title="${TNAME[k]} ${tb[k]} 小时"></i>`).join('')}</div>
    <div class="tleg">${keys.filter(k => tb[k] > 0).map(k => `<span><b style="background:${TCOL[k]}"></b>${TNAME[k]} ${tb[k]}</span>`).join('')}</div>`;
}
function statusLine(){
  const j = S.job, sc = S.school;
  const parts = [];
  if (S.mil){
    const m = S.mil, left = Math.max(0, m.until - nowQ());
    parts.push(`<div class="life-row"><span class="big-icon">🪖</span><div><b>${m.branch === 'co' ? '替代服务（良心拒服兵役）' : BRANCH[m.branch].name + '士兵'}</b>${m.war ? ` <small>${WAR_NAME[m.war]}</small>` : ''}<br><small>还有约 ${left} 个季度${m.branch === 'co' ? '结束' : '退伍'}${milPayAnnual() > 0 ? ` · 军饷和家属津贴每年约 ${money(milPayAnnual())}` : ''}</small></div></div>`);
  }
  if (j && j.suspended) parts.push(`<div class="life-row small">💼 ${OCC[j.key].titles[j.level]} <small>服役期间保留职位</small></div>`);
  else if (j){
    const o = OCC[j.key], yrs = (qi(S.year, S.q) - j.since) / 4;
    const p = promoOdds();
    parts.push(`<div class="life-row"><span class="big-icon">${o.icon}</span><div><b>${o.titles[j.level]}</b>${j.partTime ? '（兼职）' : ''} <small>${o.name}</small><br>
      <small>年薪约 ${money(jobWageAnnual())} · 每周 ${workHours()} 小时 · 已做 ${yrs.toFixed(yrs < 1 ? 2 : 1)} 年${o.bonus ? ' · 奖金随股市浮动' : ''}${o.cyc ? ' · 提成随经济冷暖' : ''}</small><br>
      <small>${typeof ladderStatus === 'function' ? ladderStatus(p) : j.level >= 2 ? '⭐ 已经是这一行的最高一级' : p && p.why ? p.why : ''}</small></div></div>`);
  }
  if (sc){
    const P = PROGRAMS[sc.key], nm = sc.key === 'elite' ? eliteName(S) : P.name;
    if (sc.active) parts.push(`<div class="life-row"><span class="big-icon">${P.icon}</span><div><b>${nm}</b>${sc.major ? '·' + MAJORS[sc.major].name : ''}${sc.field ? '·' + FIELDS[sc.field].name : ''}<br><small>第 ${sc.done + 1}/${P.n} 季 · 每周 ${P.hours} 小时 · 平均成绩 ${sc.done ? Math.round(sc.perf) : '—'}${sc.loan ? ' · 学费用学生贷款' : ''}</small></div></div>`);
    else { const [y, q] = qOf(sc.startAt); parts.push(`<div class="life-row"><span class="big-icon">🎒</span><div>已被<b>${nm}</b>录取，${qName(y, q)}开学</div></div>`); }
  }
  if (!j && !(sc && sc.active) && !S.mil){
    const homemaker = isHomemaker(), retired = !homemaker && S.age >= 65;
    parts.push(`<div class="life-row"><span class="big-icon">${homemaker ? '🏠' : retired ? '🌅' : '🪑'}</span><div><b>${homemaker ? (S.married ? (S.gender === 'F' ? '家庭主妇' : '家庭主夫') : '在家带孩子') : retired ? '退休' : '没有工作'}</b>${!homemaker && !retired && S.unempQ > 0 ? ` <small>已经 ${S.unempQ} 个季度</small>` : ''}${S.lastWage > 0 && S.unempQ < 8 && !homemaker ? `<br><small>失业期间能拿到原来收入的约 ${Math.round(reliefRate(S.year) * 100)}%（最多 2 年）</small>` : ''}</div></div>`);
  }
  return parts.join('');
}
function renderLife(){
  const tb = timeBudget(), li = livingInfo(), B = BACKGROUNDS[S.bg];
  const fields = Object.keys(S.sk).filter(k => S.sk[k] >= 1).sort((a, b) => S.sk[b] - S.sk[a]);
  const spo = S.married && S.spouse, rel = S.dating && S.dating.rel, kids = liveKids();
  const sp = spo ? `💑 已婚（${esc(spo.name)}，${spo.work === 'home' ? '不外出工作' : spo.unempQ > 0 ? '正在找工作' : `年收入约 ${money(spouseIncomeAnnual())}`}，满意度 ${Math.round(spo.sat)}）`
    : rel ? `💗 在和${esc(rel.c.name)}交往` : S.widowed ? '🕯️ 丧偶' : S.ex ? '🧍 单身（离异）' : '🧍 单身';
  const kidTxt = kids.length ? `<div class="life-row small">👶 ${kids.map(k => `${esc(k.name)} ${Math.floor(kidAge(k))} 岁${k.left ? '（已离家）' : k.custody === 'ex' ? '（跟前任生活）' : ''}`).join('、')}</div>` : '';
  const fp = familyPre(), famItems = [['托育', fp.care], ['请人做家务', fp.help], ['培养孩子', fp.enrich], ['给伴侣的补偿', fp.comp], ['约会', fp.date], ['社交圈和组织会费', fp.circle], ['理财费', fp.mgrFee], ['赡养费', fp.alimonyOut], ['子女抚养费', fp.supportOut]].filter(x => x[1] > 0.5);
  const famIn = [['GI Bill 津贴', fp.gi], ['收到的赡养费', fp.alimonyIn], ['收到的子女抚养费', fp.supportIn]].filter(x => x[1] > 0.5);
  let livTxt = li.kind === 'board' ? '住校：食宿含在学费里，只剩零花钱'
    : li.kind === 'parents' ? '住在父母家：拿出税后收入的六成交给家里当伙食费（没收入时父母管饭）'
    : li.kind === 'mil' ? '单身服役：吃住都在军队，只剩零花钱'
    : li.kind === 'floor' ? (li.wealthC > li.other ? '工资收入只够最低生活水平（约等于官方贫困线），但家底带来的额外消费见下面' : '收入太低，只能维持最低生活（约当年平均工资的 35% × 家庭规模系数，约等于官方贫困线）')
    : `按同等收入家庭的典型消费估算：你家的储蓄率约 ${pc(li.s)}（这一年普通家庭约 ${pc(li.sTyp)}）${li.eq > 1.05 ? `；家庭规模系数 ${li.eq.toFixed(1)}（两个大人算 1.6，每个孩子 0.3–0.5）` : ''}`;
  const W = D[S.year].wage, unit = W * (li.eq || 1);
  $('#life').innerHTML = `
    <h3>👤 ${esc(S.name)} <small>${S.gender === 'F' ? '女' : '男'} · ${B.name} · 生于 ${S.born}</small></h3>
    ${statusLine()}
    <div class="life-row small">${sp} · ${housingTxt(li)}${rentals().length ? ` · 🏘️ 房东（${rentals().length} 套出租房）` : ''}</div>
    ${kidTxt}
    <div class="life-row small">🎓 ${EDU_NAMES[S.edu]}${credList().length ? ' · ' + credList().join('、') : ''}</div>
    <div class="btnrow">
      <button class="btn small" onclick="showJobs()">🔎 求职市场</button>
      <button class="btn small" onclick="showEdu()">🎓 教育</button>
      <button class="btn small" onclick="showTime()">⏰ 时间</button>
      <button class="btn small" onclick="showResume()">📄 简历</button>
      ${typeof showOrgs === 'function' && S.age >= 18 ? `<button class="btn small" onclick="showOrgs()">🤝 圈子</button>` : ''}
      ${typeof showCircle === 'function' && S.age >= 18 ? `<button class="btn small" onclick="showCircle()">💎 人脉与地位</button>` : ''}
      ${S.unlocked.dating && !S.married ? `<button class="btn small" onclick="showDating()">💞 恋爱${S.dating.pool.length ? `（${S.dating.pool.length}）` : ''}</button>` : ''}
      ${S.married || kids.length || S.ex ? `<button class="btn small" onclick="showFamily()">🏠 家庭</button>` : ''}
      ${S.gender === 'M' && (S.mil || S.flags.vet || S.unlocked.draft) ? `<button class="btn small" onclick="showDraft()">🪖 兵役</button>` : ''}
      ${S.job ? `<button class="btn small warn" onclick="doQuit()">辞职 ⚡${ECOST.quit}</button>` : ''}
    </div>
    <h4 class="sec">📊 能力 <small>0–100 = 同龄人中的百分位，点一下看说明</small></h4>
    <div class="attrs">${Object.keys(ATTRS).map(k => attrRow(k, S.a[k], ATTRS[k].desc)).join('')}</div>
    <h4 class="sec">🛠️ 专业技能 <small>0 外行 · 50 有几年经验的普通从业者 · 80+ 行业高手</small></h4>
    <div class="attrs">${fields.length ? fields.map(k => attrRow(k, S.sk[k], k === 'home' ? '家务育儿：做家务、带孩子会慢慢提高；越熟练，同样的家务花的时间越少，陪孩子的质量也越高' : '专业技能：靠工作、读书和自学积累；三年不用会慢慢生疏')).join('') : '<p class="hint">还没有任何专业技能。</p>'}</div>
    <h4 class="sec">⏰ 每周时间 <small>清醒时间共 112 小时</small> <button class="btn small" onclick="showTime()">调整 ⚡${ECOST.time}</button></h4>
    ${timeBar(tb)}
    <div class="living">
      ${li.rent > 0 ? `<div>🔑 房租约 <b>${money(li.rent)}</b>/年（每月 ${money(li.rent / 12)}） <small>${S.year} 年全美租房户的房租中位数约每月 ${money(medRent(S.year))}（人口普查局，含水电）。${S.married ? '' : '单身一般租小一点的房子。'}买了自住房就不用再交房租。</small></div>` : ''}
      ${li.housing === 'own' ? `<div>🏡 住自己的房子：<b>不交房租</b> <small>同样的房子租的话每年约 ${money(li.rentEq)}；房贷和维修费（每年约房价的 1%）在季度结算里单独列出。</small></div>` : ''}
      ${li.housing === 'farm' ? `<div>🌾 住在农场：雇主提供住处，不交房租</div>` : ''}
      <div>🍞 日常开支约 <b>${money(li.other)}</b>/年 <small>吃穿用行${li.housing === 'own' || li.housing === 'rent' || li.housing === 'farm' ? '，不含房租' : ''}。${livTxt}。开支会随收入提高。</small></div>
      ${typeof spendLifeHTML === 'function' ? spendLifeHTML(li) : ''}
      ${famItems.length ? `<div>👨‍👩‍👧 家庭的固定开支约 <b>${money(4 * fp.cost)}</b>/年 <small>${famItems.map(([l, v]) => `${l} ${money(4 * v)}`).join(' · ')}。这些先从收入里扣掉，剩下的才按同类家庭的习惯花和存。</small></div>` : ''}
      ${famIn.length ? `<div>📥 其他收入约 <b>${money(4 * fp.inc)}</b>/年 <small>${famIn.map(([l, v]) => `${l} ${money(4 * v)}`).join(' · ')}</small></div>` : ''}
      ${li.wealthC > 1 ? `<div>💎 家底带来的额外消费约 <b>${money(li.wealthC)}</b>/年 <small>家底（不算自住房）超过舒适线 ${money(li.comfy)} 的部分会多花一些，但越有钱，多花的比例越低：超出部分里，前 ${money(100 * unit)} 每年多花 2%，到 ${money(1000 * unit)} 为止多花 1%，再往上只多花 0.5%。你现在相当于家底的 ${(li.wealthC / li.fin * 100).toFixed(2)}%。（研究发现：较富裕的家庭，股票每多赚 $1，当年大约多花 3 美分；但身家上亿的人，花钱远远跟不上财富增长。）</small></div>` : ''}
    </div>`;
}
function doQuit(){
  if (!S.job) return;
  if (!S.flags.quitConfirm){ S.flags.quitConfirm = true; toast('确定要辞职吗？主动辞职拿不到失业救济。再点一次"辞职"确认。'); setTimeout(() => { if (S) S.flags.quitConfirm = false; }, 5000); return; }
  S.flags.quitConfirm = false;
  const r = quitJob(); toast(r.msg); render();
}

// —— 资产面板
function amtInput(k){ return `<input id="amt-${k}" type="number" min="0" step="any" placeholder="金额">`; }
function fillAmt(k, v){ const el = document.getElementById('amt-' + k); if (el) el.value = Math.max(0, Math.floor(v)); }
function doTrade(asset, action){
  const el = document.getElementById('amt-' + asset);
  const amt = el ? +el.value : 0;
  const r = trade(asset, action, amt);
  toast(r.ok ? `✅ 完成${r.msg ? '（' + r.msg + '）' : ''} · ⚡ −${ECOST.trade}` : '⚠️ ' + r.msg);
  render();
}
function doBuyHouse(kind, mode){ const r = buyHouse(kind, mode); toast(r.ok ? r.msg + ` · ⚡ −${ECOST.house}` : '⚠️ ' + r.msg); render(); }
function doSellHouse(i){ const r = sellHouse(i); toast(r.ok ? r.msg : '⚠️ ' + r.msg); render(); }
function doSwitchUse(i){ const r = switchUse(i); toast(r.ok ? r.msg + ` · ⚡ −${ECOST.move}` : '⚠️ ' + r.msg); render(); }
function housingTxt(li){
  switch (li.housing){
    case 'board': return '🏫 住校（食宿含在学费里）';
    case 'parents': return '🏠 住在父母家';
    case 'own': return '🏡 住自己的房子（不交房租）';
    case 'farm': return '🌾 住在农场（雇主提供住处）';
    case 'mil': return '🪖 住在军营';
  }
  return `🔑 租房住（每月约 ${money(li.rent / 12)}）`;
}
function arow(k, val, rate, btns){
  const A = ASSETS[k];
  return `<div class="asset">
    <div class="a-name" onclick="toast(ASSETS['${k}'].desc)">${A.icon} ${A.name}</div><div class="a-val">${money(val)}</div>
    ${rate ? `<div class="rate">${rate}</div>` : ''}
    <div class="a-ctl">${amtInput(k)}<button class="chip" onclick="fillAmt('${k}', S.cash)">全部现金</button><button class="chip" onclick="fillAmt('${k}', ${val})">全部持有</button>${btns}</div></div>`;
}
const LOCK_HINT = {
  bonds:'1925 年夏，或财商达到 40', stocks:'1926 年冬，或财商达到 45', home:'21 岁、结婚，或攒够半套房的钱',
  rental:'能买房之后，1927 年起或财商达到 50', margin:'股票出现后，1927 年春', mmf:'1972 年（货币市场基金诞生）', gold:'1975 年（美国人重新可以合法持有黄金）',
};
const LOCK_NAME = { bonds:'📜 国债', stocks:'📈 股票', home:'🏡 买房自住', rental:'🏘️ 出租房', margin:'📞 借钱买股票', mmf:'🫙 货币市场基金', gold:'🪙 黄金' };
function renderAssets(){
  const Y = S.year, Q = S.q, U = S.unlocked, pm = prevMarket();
  const sr = savingsRate(Y), by = bondYield(Y), dy = divYield(Y), c = commission(Y, Q);
  const per1000 = r => `存 $1,000 一年约得 $${Math.round(r * 10)}`;
  const capNote = (Y > 1950 && Y < 1986 && sr < D[Y].bill + 1.0) ? '（被 Q 条例封顶）' : '';
  let h = `<h3>💼 资产 <small>点名称看说明 · 每次买卖 ⚡${ECOST.trade}</small></h3>
    <div class="asset cash"><div class="a-name">💵 现金</div><div class="a-val">${money(S.cash)}</div>
      <div class="rate">没有利息 · 工资结余自动进入这里 · 现金不够付开销时会自动动用存款、变卖资产，最后才借债</div></div>`;
  const mi = mgrInfo();
  if (mi) h += `<div class="note">💼 投资交给了${esc(mi.name)}：每年回报 = <b>${Math.round(mi.a * 100)}% × 大盘 ${mi.b >= 0 ? '+' : '−'} ${Math.abs(mi.b).toFixed(1)}%</b>${mi.pro ? `（一年合同，到 ${START_YEAR + Math.floor((mi.locked.until - 1) / 4)} 年第 ${(mi.locked.until - 1) % 4 + 1} 季）` : `（不是承诺${mi.panic ? '；股市大跌时可能慌了卖在低点' : ''}）`}。每季结算时把储蓄、国债和股票重新配成这个比例，你在这里的买卖会被调整回去。 <button class="btn small" onclick="showFamily()">改</button></div>`;
  else if (U.stocks && typeof stockEdge === 'function'){ const e = stockEdge(S.a.fin); h += `<div class="note">📈 你自己管钱：理财能力 ${Math.round(S.a.fin)}，股票部分每年大约比大盘 <b class="${e >= 0 ? 'pos' : 'neg'}">${e >= 0 ? '+' : '−'}${Math.abs(e).toFixed(1)}%</b>（选股、选基金、买卖时机和交易成本${U.index ? '；有了指数基金，吃亏的部分减半' : ''}）。80 分才和大盘持平。</div>`; }
  h += arow('savings', S.savings, `<b>年利率 ${sr.toFixed(1)}%</b>${capNote} · ${per1000(sr)}${Y < 1934 ? ' · ⚠️ 没有存款保险，银行可能倒闭' : ' · 🛡️ 有存款保险'}`,
    `<button class="btn small" onclick="doTrade('savings','buy')">存入</button><button class="btn small" onclick="doTrade('savings','sell')">取出</button>`);
  if (U.mmf) h += arow('mmf', S.mmf, `<b>收益约 ${D[Y].bill.toFixed(1)}%</b>（随短期利率浮动）· ${per1000(D[Y].bill)}`,
    `<button class="btn small" onclick="doTrade('mmf','buy')">买入</button><button class="btn small" onclick="doTrade('mmf','sell')">卖出</button>`);
  if (U.bonds) h += arow('bonds', S.bonds, `<b>收益率约 ${by.toFixed(1)}%</b> · 利率上升时债券价格下跌，利率下降时上涨`,
    `<button class="btn small" onclick="doTrade('bonds','buy')">买入</button><button class="btn small" onclick="doTrade('bonds','sell')">卖出</button>`);
  if (U.stocks && typeof intelHTML === 'function') h += intelHTML();      // 🔎 市场情报：理财能力决定看得到什么（ui_intel.js）
  if (U.stocks){
    const dd = marginCallDrop(), ml = maxLeverage(Y), eq = S.stocks - S.loan;
    h += `<div class="asset">
      <div class="a-name" onclick="toast(ASSETS.stocks.desc)">📈 股票（大盘）</div>
      <div class="a-val">${money(S.stocks)}${S.loan > 0 ? `<br><small class="neg">借款 ${money(S.loan)} · 你的权益 ${money(eq)}</small>` : ''}</div>
      <div class="rate"><b>股息率约 ${dy.toFixed(1)}%</b>${pm ? ` · 上一季 ${pct(pm.stk)}` : ''} · 佣金 ${(c * 100).toFixed(1)}% · 这一季的涨跌要到季末才知道</div>
      ${U.margin ? `<div class="rate">📞 借钱买股：最多借权益的 <b>${ml}×</b>（还能借 ${money(Math.max(0, ml * eq - S.loan))}）· 年利率 ${callRate(Y).toFixed(1)}% · 季度内权益跌破持仓的 ${Math.round(maintMargin(Y) * 100)}% 就会被强制平仓${dd != null ? ` · <b class="neg">按现在的借款，季度内跌 ${Math.abs(dd).toFixed(0)}% 就会爆仓</b>` : ''}</div>` : ''}
      <div class="a-ctl">${amtInput('stocks')}<button class="chip" onclick="fillAmt('stocks', S.cash)">全部现金</button><button class="chip" onclick="fillAmt('stocks', S.stocks)">全部持有</button>
        <button class="btn small" onclick="doTrade('stocks','buy')">买入</button><button class="btn small" onclick="doTrade('stocks','sell')">卖出</button>
        ${U.margin && ml > 0 ? `<button class="btn small warn" onclick="doTrade('stocks','borrow')">借钱买入</button>` : ''}
        ${S.loan > 0 ? `<button class="btn small" onclick="doTrade('stocks','repay')">还借款</button>` : ''}</div></div>`;
  }
  if (U.gold) h += arow('gold', goldVal(), `${S.goldOz.toFixed(2)} 盎司 × $${fmt(goldQ(Y, Q))} · 没有利息 · 价格可能大涨大跌 · 金店差价 1%`,
    `<button class="btn small" onclick="doTrade('gold','buy')">买入</button><button class="btn small" onclick="doTrade('gold','sell')">卖出</button>`);
  else if (S.goldOz > 0) h += `<div class="asset"><div class="a-name">🪙 黄金</div><div class="a-val">${S.goldOz.toFixed(1)} 盎司 ≈ ${money(goldVal())}</div><div class="rate">${Y <= 1932 ? '金本位：价格固定为 $20.67' : '偷偷藏着（1933–1974 年私人持有黄金违法）'}</div></div>`;
  if (U.home || U.rental){
    const mt = mortgageTerms(Y), lim = mortgageLimit(), hp = S.housePx, dr = downRatio(Y), dri = downRatioInvest(Y);
    h += `<div class="asset props">
      <div class="a-name">🏘️ 房地产 <small>买卖 ⚡${ECOST.house}</small></div><div class="a-val">${money(houseVal() - mortBal())}${S.props.length ? `<br><small>房产 ${money(houseVal())} − 房贷 ${money(mortBal())}</small>` : ''}</div>
      ${S.props.map((p, i) => `<div class="prop"><span>${p.kind === 'home' ? '🏡 自住房' : '🏘️ 出租房'} <small>${p.bought} 年买入</small></span>
        <span>${money(p.value)}${p.mort ? ` <small>· 房贷 ${money(p.mort.bal)}（${p.mort.type === 'balloon' ? '气球贷' : '分期'} ${(p.mort.rate * 100).toFixed(1)}%）</small>` : ''}</span>
        <span>${p.kind === 'rent' && !hasHome() ? `<button class="btn small" onclick="doSwitchUse(${i})" title="搬进去以后不用交房租，也不再收这套房的租金">搬进去自住 ⚡${ECOST.move}</button>` : ''}${p.kind === 'home' ? `<button class="btn small" onclick="doSwitchUse(${i})" title="搬出去以后这套房子出租收租金，你自己改成租房住">搬出去，改成出租 ⚡${ECOST.move}</button>` : ''}<button class="btn small" onclick="doSellHouse(${i})">卖出（−5% 中介费）</button></span></div>`).join('')}
      <div class="rate">一套普通住宅现价约 <b>${money(hp)}</b> · 今年的房贷：${mt.label}</div>
      <div class="rate">🏦 银行最多按收入的 ${loanMult(Y)} 倍放贷：你还能贷 <b>${money(Math.max(0, lim.max))}</b>${lim.pre && S.gender === 'F' ? '（1975 年以前，银行通常只按一半计算女性的收入）' : lim.pre && S.married && lim.sp > 0 ? '（1975 年以前，妻子的收入通常只算一半）' : ''}</div>
      ${U.home && !hasHome() ? `<div class="rate">🏡 <b>自住</b>：不用再交房租（租房的话每年约 ${money(livingInfo().rentEq)}），维护费每年约房价 1%。首付 ${Math.round(dr * 100)}% = ${money(hp * dr)}</div>` : ''}
      ${U.rental ? `<div class="rate">🏘️ <b>出租</b>：毛租金回报约 <b>${rentYield(Y).toFixed(1)}%</b>，扣掉房产税和维修约 2% 后净回报约 <b>${(rentYield(Y) - 2).toFixed(1)}%</b>；萧条时会空置。首付 ${Math.round(dri * 100)}%，贷款利率约 ${((mt.rate + 0.005) * 100).toFixed(1)}%${(rentYield(Y) - 2) < (mt.rate + 0.005) * 100 ? ' · ⚠️ 净租金回报低于贷款利率：贷款买的话每年要倒贴' : ''}</div>` : ''}
      <div class="a-ctl">
        ${U.home && !hasHome() ? `<button class="btn small" onclick="doBuyHouse('home','loan')">自住·贷款</button><button class="btn small" onclick="doBuyHouse('home','cash')">自住·全款 ${money(hp)}</button>` : ''}
        ${U.rental ? `<button class="btn small" onclick="doBuyHouse('rent','loan')">出租·贷款（首付 ${money(hp * dri)}）</button><button class="btn small" onclick="doBuyHouse('rent','cash')">出租·全款</button>` : ''}
      </div></div>`;
  }
  if (typeof invAssetsHTML === 'function') h += invAssetsHTML();
  if (typeof dealAssetsHTML === 'function') h += dealAssetsHTML();
  if (S.debt > 0.5) h += `<div class="asset"><div class="a-name neg">💸 欠债</div><div class="a-val neg">${money(S.debt)}</div><div class="rate">年息 ${Math.round(debtRate(Y) * 100)}%，有现金时自动偿还</div></div>`;
  if (S.stu && S.stu.bal > 0.5) h += `<div class="asset"><div class="a-name neg">🎓 学生贷款</div><div class="a-val neg">${money(S.stu.bal)}</div><div class="rate">年利率 ${(S.stu.rate * 100).toFixed(1)}% · ${S.stu.repaying ? `正在还款，还剩约 ${Math.max(1, S.stu.n)} 个季度` : '毕业或退学后开始还，分 10 年还清'}</div></div>`;
  if (S.flags.florida) h += `<div class="asset"><div class="a-name">🌴 佛罗里达地皮</div><div class="a-val">${money(S.flags.florida)}</div></div>`;
  const locked = Object.keys(LOCK_NAME).filter(k => !U[k]);
  if (locked.length) h += `<div class="locked"><b>🔒 以后会出现的投资方式</b>${locked.map(k => `<div>${LOCK_NAME[k]}：${LOCK_HINT[k]}</div>`).join('')}</div>`;
  $('#assets').innerHTML = h;
}
function renderBottom(){
  $('#bottom').innerHTML = `
    <button class="btn" onclick="doFF()" title="什么都不做，直到出现新闻、重要变化或需要你做决定">⏩ 快进到有事发生</button>
    <button class="btn primary big" onclick="endTurn()">结束 ${qName(S.year, S.q)} ▶</button>`;
}

// ═════════ 精力 ═════════
function showEnergy(){
  const ei = energyInfo();
  openModal(`<h2>⚡ 精力</h2>
    <p>这一季你还剩 <b>${Math.round(S.energy)}</b> 点（上限 ${S.energyMax}）。每个季度开始时恢复。</p>
    <h3>上限怎么算</h3>
    <table class="tbl">
      <tr><td>基础</td><td>100</td></tr>
      <tr><td>健康 ${Math.round(S.a.health)}（低于 60 会降低上限）</td><td>× ${ei.hf.toFixed(2)}</td></tr>
      <tr><td>年龄 ${S.age} 岁（40 岁以后逐年下降）</td><td>× ${ei.af.toFixed(2)}</td></tr>
      <tr><td>每周休息 ${ei.rest} 小时（≥35 小时 +5；不到 20 小时，每少 1 小时 −0.6）</td><td>${ei.restB >= 0 ? '+' : ''}${ei.restB}</td></tr>
      <tr class="sum"><td>本季上限</td><td>${ei.cap}</td></tr>
    </table>
    <h3>本季被提前消耗的</h3>
    ${S.eDrain.length ? `<table class="tbl">${S.eDrain.map(([l, v]) => `<tr><td>${l}</td><td class="neg">−${v}</td></tr>`).join('')}</table>` : '<p class="hint">没有。</p>'}
    <h3>做事的花费</h3>
    <p>交易 ${ECOST.trade} · 调整时间 ${ECOST.time} · 投简历 ${ECOST.apply} · 面试 ${ECOST.interview} · 报名读书 ${ECOST.enroll} · 买卖房子 ${ECOST.house} · 辞职、退学 ${ECOST.quit}<br>约会 ${ECOST.date} · 求婚 ${ECOST.propose} · 参加或退出社交圈 ${ECOST.circle} · 家庭安排 ${ECOST.family} · 生育计划、培养孩子 ${ECOST.kid} · 离婚 ${ECOST.divorce}</p>
    <p class="hint">精力不够时还能透支到 −20，但每透支 5 点，健康 −1。</p>
    <button class="btn primary" onclick="closeModal()">关闭</button>`);
}

// ═════════ 求职市场 ═════════
function distSVG(od){
  const W = 460, H = 70, base = H - 16, mu = od.mu, sd = 15;
  const lo = Math.min(mu - 45, od.sc.s - 6), hi = Math.max(mu + 45, od.sc.s + 6);
  const X = v => ((v - lo) / (hi - lo) * W).toFixed(1);
  const Yp = v => (base - Math.exp(-((v - mu) ** 2) / (2 * sd * sd)) * (base - 8)).toFixed(1);
  let path = '';
  for (let i = 0; i <= 60; i++){ const v = lo + (hi - lo) * i / 60; path += (i ? 'L' : 'M') + X(v) + ',' + Yp(v); }
  const t0 = clamp(od.T, lo, hi);
  let area = `M${X(t0)},${base}`;
  for (let i = 0; i <= 30; i++){ const v = t0 + (hi - t0) * i / 30; area += `L${X(v)},${Yp(v)}`; }
  area += `L${X(hi)},${base}Z`;
  const xs = X(od.sc.s), xt = X(t0);
  return `<svg viewBox="0 0 ${W} ${H}" class="dist">
    <path d="${area}" fill="#bfe7c8"/><path d="${path}" fill="none" stroke="#1f1f1f" stroke-width="1.4"/>
    <line x1="${xt}" y1="6" x2="${xt}" y2="${base}" stroke="#2fa84f" stroke-width="1.5" stroke-dasharray="3 2"/>
    <line x1="${xs}" y1="2" x2="${xs}" y2="${base}" stroke="#2f7de1" stroke-width="2.5"/>
    <text x="${Math.min(+xs + 3, W - 16)}" y="11" font-size="10" fill="#2f7de1" font-weight="700">你</text>
    <text x="${Math.min(+xt + 3, W - 40)}" y="${base - 3}" font-size="9" fill="#1a6e33">录取线</text>
    <text x="2" y="${H - 3}" font-size="9" fill="#777">应聘者竞争力的分布 · 绿色 = 能被录取的前 ${pc(od.r)}</text></svg>`;
}
const riskName = r => r < 0.3 ? '很低' : r < 0.7 ? '低' : r < 1.1 ? '中' : '高';
function jobRow(k){
  const o = OCC[k], Y = S.year, Q = S.q, bad = occCheck(S, k);
  const od = jobOdds(S, k, Y, Q), lv = od.level;
  const pfE = clamp(Math.exp(0.012 * (od.sc.s - od.mu)), 0.75, 1.55);
  const w = occWage(S, k, lv, Y, pfE);
  const shock = occShock(k, Y, Q);
  const notes = [];
  if (shock >= 1.2) notes.push('🔥 这个行业正在抢人');
  else if (shock <= 0.8) notes.push('❄️ 这个行业正在收缩、很少招人');
  if (od.ga < 0.9) notes.push(`${S.gender === 'F' ? '👩 女性' : '👨 男性'}在这一行很少，录取机会 ×${od.ga.toFixed(2)}`);
  else if (od.ga > 1.1) notes.push(`${S.gender === 'F' ? '👩 这一行以女性为主' : '👨 这一行偏爱男性'}，录取机会 ×${od.ga.toFixed(2)}`);
  if (od.mb.hire < 1) notes.push(`💍 婚姻禁令：很多单位不聘用已婚女性，录取机会 ×${od.mb.hire.toFixed(2)}`);
  else if (S.gender === 'F' && !S.married && marriageBar(Y, k).fire > 0) notes.push(`💍 注意：这类单位约 ${pc(marriageBar(Y, k).fire)} 会解雇结婚的女员工`);
  if (S.gender === 'F') notes.push(`💵 同岗位女性工资约为男性的 ${pc(femaleInJob(Y))}`);
  const odds = bad ? '🔒' : pc(od.p, od.p < 0.1 ? 1 : 0);
  const cls = bad ? 'lk' : od.p >= 0.5 ? 'hi' : od.p >= 0.15 ? 'mid' : 'lo';
  const applied = S.apps.some(a => a.key === k);
  return `<div class="jobrow ${bad ? 'locked' : ''}">
    <div class="jr-head"><span class="jicon">${o.icon}</span><div><b>${o.titles[lv]}</b> <small>${o.name}${lv ? ' · 有经验，按中级岗位应聘' : ''}</small></div><span class="odds ${cls}">${odds}</span></div>
    <div class="jr-info">💵 年薪约 <b>${money(w)}</b> · ⏱️ 每周 ${occHours(k, Y, lv)} 小时 · 📉 裁员风险${riskName(o.risk)}${o.bonus ? ' · 奖金随股市' : ''}${o.cyc ? ' · 提成随经济' : ''}</div>
    <div class="jr-info">📊 求职指数：这一季约 <b>${pc(od.r, od.r < 0.1 ? 1 : 0)}</b> 的应聘者能被录取（约每 ${(1 / od.r).toFixed(1)} 人录 1 人）</div>
    ${notes.length ? `<div class="jr-info">${notes.join(' · ')}</div>` : ''}
    ${typeof careerBits === 'function' ? careerBits(k, od) : ''}
    ${bad ? `<div class="jr-bad">🔒 ${bad}</div>` : `
    ${distSVG(od)}
    <div class="jr-info">你的竞争力 <b>${od.sc.s.toFixed(0)}</b>（应聘者平均 ${od.mu}，录取线约 ${od.T.toFixed(0)}）· 你比约 ${pc(od.beat)} 的应聘者强 · 录取概率 <b>${pc(od.pLo)}–${pc(od.pHi)}</b></div>
    ${od.gaps.length ? `<div class="jr-info">🧩 最拖后腿：${od.gaps.map(g => `${labelOf(g.k)} ${Math.round(g.v)}`).join('、')}</div>` : ''}
    <details><summary>🔍 竞争力和概率是怎么算的</summary>
      <table class="tbl">
        ${od.sc.parts.map(p => `<tr><td>${labelOf(p.k)} ${Math.round(p.v)} × 权重 ${p.wt}</td><td>${(p.v * p.wt).toFixed(1)}</td></tr>`).join('')}
        <tr><td>相关经验 ${od.sc.yrs.toFixed(1)} 年（最多 +20）</td><td>+${od.sc.exp.toFixed(1)}</td></tr>
        ${od.sc.eduB ? `<tr><td>学历高于要求${hasCred(S, 'elite') ? '、名校' : ''}</td><td>+${od.sc.eduB}</td></tr>` : ''}
        ${od.sc.ref ? `<tr><td>${od.sc.ch ? `入行渠道：${od.sc.ch.icon} ${od.sc.ch.name}${od.sc.ch.src ? '（' + od.sc.ch.src + '）' : ''}` : `熟人推荐（人脉 ${Math.round(S.a.net)}）`}</td><td>+${od.sc.ref}</td></tr>` : ''}
        ${Math.abs(od.sc.lk) >= 0.5 ? `<tr><td>颜值</td><td>${od.sc.lk > 0 ? '+' : ''}${od.sc.lk.toFixed(1)}</td></tr>` : ''}
        ${od.sc.agePen ? `<tr><td>年龄</td><td>${od.sc.agePen}</td></tr>` : ''}
        ${od.sc.moodPen ? `<tr><td>精神状态差</td><td>${od.sc.moodPen}</td></tr>` : ''}
        <tr class="sum"><td>你的竞争力</td><td>${od.sc.s.toFixed(1)}</td></tr>
      </table>
      <p class="hint">应聘者的竞争力大致是平均 ${od.mu}、标准差 15 的正态分布。这一季这个岗位只录取约前 ${pc(od.r)}，所以录取线约 ${od.T.toFixed(0)} 分。面试发挥有波动（沟通越好越稳定，现在的波动是 ±${od.sigma.toFixed(1)} 分），所以录取概率 = Φ((你的分数 − 录取线) ÷ ${od.sigma.toFixed(1)}) ≈ <b>${pc(od.p)}</b>。分两步：简历筛选约 ${pc(od.pScreen)}，面试约 ${pc(od.pInterview)}。</p>
      ${od.pRef != null ? `<p class="hint">如果有熟人推荐（人脉 80 以上 +10 分），概率会升到约 ${pc(od.pRef)}。</p>` : ''}
      <p class="hint">"求职指数"来自三件事：整体失业率（失业率越高，每个岗位的竞争者越多）、这个行业当时的景气、以及当时对${S.gender === 'F' ? '女性' : '男性'}的接纳程度。</p>
    </details>
    <button class="btn small" ${applied ? 'disabled' : ''} onclick="doApply('${k}')">${applied ? '本季已投' : `投简历 ⚡${ECOST.apply}`}</button>
    ${typeof hunterHTML === 'function' ? hunterHTML(k, applied) : ''}`}
  </div>`;
}
function appRow(a){
  const o = OCC[a.key], t = o.titles[a.level];
  const s = {
    rejected: `❌ 简历没通过筛选 <small>（通过的概率是 ${pc(a.odds.pScreen)}）</small>`,
    interview: `🤝 收到面试邀请！面试通过的概率约 ${pc(a.odds.pInterview)} <button class="btn small" onclick="doInterview(${a.id})">去面试 ⚡${ECOST.interview}</button>`,
    failed: '😞 面试没通过',
    offer: `🎉 <b>录用！</b>年薪 <b>${money(a.salary)}</b>${a.union ? ' ✊ <b>工会岗位</b>（工资高一些，要交约 1.5% 的会费，按资历裁员）' : ''}${S.job ? `（现在的工作年薪 ${money(jobWageAnnual())}，接受就要辞职）` : ''} <button class="btn small primary" onclick="doAccept(${a.id})">接受</button><button class="btn small" onclick="doDecline(${a.id})">放弃</button>`,
    accepted: '✅ 已入职', declined: '已放弃',
  }[a.stage];
  return `<div class="app">${o.icon} <b>${t}</b> <small>${o.name}</small> — ${s}</div>`;
}
function showJobs(){
  unlockConcept('劳动力市场的松紧');
  const Y = S.year, Q = S.q, u = unempQ(Y, Q);
  const keys = Object.keys(OCC).filter(k => occOpen(k, Y));
  const all = keys.map(k => ({ k, bad: occCheck(S, k), p: jobOdds(S, k, Y, Q).p }))
    .sort((a, b) => (!!a.bad - !!b.bad) || b.p - a.p);
  const rows = typeof jobFilter === 'function' ? jobFilter(all) : all;
  const html = `<div class="jobs2">
    <h2>🔎 求职市场 <small>${qName(Y, Q)}</small></h2>
    <div class="macro-strip"><span>👷 本季失业率约 <b>${u.toFixed(1)}%</b></span><span>失业者平均每月约 <b>${pc(jobFinding(u))}</b> 能找到工作</span><span>⚡ 剩余 ${Math.round(S.energy)}</span></div>
    <p class="hint">每个岗位都有当时的"求职指数"（大约多少比例的应聘者能被录取），再按你的能力、经验、学历和人脉算出你的概率。投简历 ⚡${ECOST.apply}，过了筛选再去面试 ⚡${ECOST.interview}。录用通知只在本季有效。</p>
    ${S.apps.length ? `<h3>📮 本季的申请</h3>${S.apps.map(appRow).join('')}` : ''}
    <h3>📋 岗位</h3>
    ${typeof jobFilterHTML === 'function' ? jobFilterHTML(all) : ''}
    ${rows.map(r => jobRow(r.k)).join('')}
    <button class="btn primary" onclick="closeModal()">关闭</button></div>`;
  if (modalKind === 'jobs') reopen(() => openModal(html, 'wide', 'jobs')); else openModal(html, 'wide', 'jobs');
}
function doApply(k, lvl){
  const r = applyJob(k, lvl);
  if (!r.ok) toast('⚠️ ' + r.msg);
  else toast(r.app.stage === 'interview' ? `📨 ${OCC[k].titles[r.app.level]}：简历通过了，可以去面试！` : `📭 ${OCC[k].titles[r.app.level]}：简历没通过筛选。`);
  render(); showJobs();
}
function doInterview(id){
  const r = interview(id);
  if (!r.ok) toast('⚠️ ' + r.msg);
  else toast(r.app.stage === 'offer' ? `🎉 面试通过！年薪 ${money(r.app.salary)}` : '😞 面试没通过。');
  render(); showJobs();
}
function doAccept(id){ const r = acceptOffer(id); toast(r.ok ? '🎉 ' + r.msg : '⚠️ ' + r.msg); render(); showJobs(); }
function doDecline(id){ const a = S.apps.find(x => x.id === id); if (a) a.stage = 'declined'; render(); showJobs(); }

// ═════════ 教育 ═════════
const EDU_SEL = {};
function eduSel(k){
  const P = PROGRAMS[k];
  if (!EDU_SEL[k]) EDU_SEL[k] = { major: P.pickMajor ? (P.defMajor || 'biz') : null, field: P.pickField ? 'office' : null, loan:false, jobPlan:'part' };
  return EDU_SEL[k];
}
function setEdu(k, key, v){ eduSel(k)[key] = v; showEdu(); }
function eduRow(k){
  const P = PROGRAMS[k], Y = S.year, sel = eduSel(k);
  const bad = programCheck(k, sel);
  const od = admitOdds(k, sel);
  const share = S.gen === 0 ? BACKGROUNDS[S.bg].college : 0;
  const cost = P.cost(Y) * D[Y].wage, total = cost * P.n / 4;
  const gains = programGains({ key:k, major: sel.major, field: sel.field });
  const gtxt = Object.entries(gains).map(([g, v]) => `${labelOf(g)} +${Math.round(v)}`).join('、');
  const [sy, sq] = qOf(nextStart(k));
  const nm = k === 'elite' ? eliteName(S) : P.name;
  const dur = P.n >= 4 ? `${P.n / 4} 年` : `${P.n * 3} 个月`;
  const majors = P.pickMajor ? Object.keys(MAJORS).filter(m => MAJORS[m].from <= Y) : [];
  const ftJob = P.ft && S.job;
  const canPart = ftJob && !['doctor', 'lawyer', 'finance', 'manager'].includes(S.job.key);
  const odds = bad ? '🔒' : P.mu ? pc(od.p) : '直接入学';
  return `<div class="jobrow ${bad ? 'locked' : ''}">
    <div class="jr-head"><span class="jicon">${P.icon}</span><div><b>${nm}</b></div><span class="odds ${bad ? 'lk' : od.p >= 0.5 ? 'hi' : od.p >= 0.15 ? 'mid' : 'lo'}">${odds}</span></div>
    <div class="jr-info">⏳ ${dur} · 每周 ${P.hours} 小时${P.ft ? '（全日制）' : '（业余，不影响上班）'}${P.board ? ' · 住校' : ''} · 开学：${qName(sy, sq)}</div>
    ${cost < 0 ? `<div class="jr-info">💵 学费全免，每年还有约 <b>${money(-cost)}</b> 的助教/助研津贴（不够过上宽裕的日子，但不用借钱）</div>` : `<div class="jr-info">💵 每年约 ${money(cost)}${P.board ? '（含食宿）' : ''}${P.n > 4 ? `，${dur}共约 ${money(total)}` : P.n < 4 ? `，${dur}共约 ${money(total)}` : ''}${share ? `；父母出 ${Math.round(share * 100)}%，你自己总共付约 ${money(total * (1 - share))}` : ''}</div>`}
    ${giInfo() ? `<div class="jr-info">🎖️ 退伍军人：按${giInfo().name}，${giInfo().tuition ? '学费由政府直接付给学校，' : ''}读书期间每年还能领约 ${money(giInfo().stipend * D[Y].wage)} 津贴</div>` : ''}
    ${S.gender === 'F' && sel.major === 'eng' && Y < 1990 ? `<div class="jr-info">👩 当年工程专业很少招收女生，录取机会 ×${tbl([[1925,0.35],[1970,0.6],[1990,0.9]], Y).toFixed(2)}</div>` : ''}
    ${typeof eliteAdmitWhy === 'function' && P.mu && eliteAdmitWhy(k) ? `<div class="jr-info">💎 家族关系：录取加分 ${eliteAdmitWhy(k)}</div>` : ''}
    <div class="jr-info">🎁 ${P.gives.cred ? `毕业获得：<b>${credName(P.gives.cred)}</b>${P.gives.elite ? '（名校）' : ''}；` : ''}读书期间逐步提高：${gtxt || '—'}</div>
    ${ftJob ? `<div class="jr-info">⚠️ 机会成本：${canPart ? `你可以把现在的工作改成兼职（收入降到约 ${money(jobWageAnnual() * 0.45)}/年），或者辞职` : `全日制读书要辞掉现在年薪 ${money(jobWageAnnual())} 的工作`}</div>` : ''}
    <div class="jr-info"><small>${P.desc}</small></div>
    ${bad ? `<div class="jr-bad">🔒 ${bad}</div>` : `
    <div class="opts">
      ${majors.length ? `<label>专业 <select onchange="setEdu('${k}','major',this.value)">${majors.map(m => `<option value="${m}" ${sel.major === m ? 'selected' : ''}>${MAJORS[m].name}</option>`).join('')}</select></label>` : ''}
      ${P.pickField ? `<label>方向 <select onchange="setEdu('${k}','field',this.value)">${Object.keys(FIELDS).filter(f => !FIELDS[f].noStudy).map(f => `<option value="${f}" ${sel.field === f ? 'selected' : ''}>${FIELDS[f].icon}${FIELDS[f].name}</option>`).join('')}</select></label>` : ''}
      ${loansOpen(Y) && cost * (1 - share) > 0 ? `<label><input type="checkbox" ${sel.loan ? 'checked' : ''} onchange="setEdu('${k}','loan',this.checked)"> 用联邦学生贷款付学费（年利率约 ${(stuRate(Y) * 100).toFixed(1)}%，毕业后 10 年还清）</label>` : ''}
      ${canPart ? `<label>现在的工作 <select onchange="setEdu('${k}','jobPlan',this.value)"><option value="part" ${sel.jobPlan === 'part' ? 'selected' : ''}>改成兼职</option><option value="quit" ${sel.jobPlan === 'quit' ? 'selected' : ''}>辞职</option></select></label>` : ''}
    </div>
    ${P.mu ? `<div class="jr-info">📊 录取率约 ${pc(od.r)} · 你的分数 ${od.score.toFixed(0)}，录取线约 ${od.T.toFixed(0)} → 你被录取的概率约 <b>${pc(od.p)}</b></div>` : ''}
    <button class="btn small" onclick="doEnroll('${k}')">报名 ⚡${ECOST.enroll}</button>`}
  </div>`;
}
function showEdu(){
  unlockConcept('教育的回报');
  const Y = S.year, sc = S.school;
  const keys = Object.keys(PROGRAMS).filter(k => programOpen(k, Y));
  let cur = '';
  if (sc){
    const P = PROGRAMS[sc.key], nm = sc.key === 'elite' ? eliteName(S) : P.name;
    cur = `<div class="note imp">${sc.active ? `你正在读<b>${nm}</b>${sc.major ? '（' + MAJORS[sc.major].name + '）' : ''}，第 ${sc.done + 1}/${P.n} 季，平均成绩 ${sc.done ? Math.round(sc.perf) : '—'}。` : `你已被<b>${nm}</b>录取，${qName(...qOf(sc.startAt))}开学。`}
      <button class="btn small warn" onclick="doDrop()">${sc.active ? '退学' : '放弃入学'} ⚡${ECOST.drop}</button></div>`;
  }
  const html = `<div class="jobs2">
    <h2>🎓 教育与培训 <small>${qName(Y, S.q)}</small></h2>
    <p class="hint">读书是一种投资：花学费、少赚几年工资，换来更高的能力、文凭和人脉。学位项目在每年夏季（7–9 月）开学，短期课程当季就开始。报名 ⚡${ECOST.enroll}，同一时间只能读一个项目。</p>
    ${cur}
    ${sc ? '' : keys.map(eduRow).join('')}
    <button class="btn primary" onclick="closeModal()">关闭</button></div>`;
  if (modalKind === 'edu') reopen(() => openModal(html, 'wide', 'edu')); else openModal(html, 'wide', 'edu');
}
function doEnroll(k){
  const sel = eduSel(k);
  const r = applyProgram(k, sel);
  if (!r.ok) toast('⚠️ ' + r.msg);
  else if (r.admitted){ const [y, q] = qOf(r.startAt); toast(`🎉 被录取了！${r.startAt === qi(S.year, S.q) ? '这一季就开学' : qName(y, q) + '开学'}`); }
  else toast(`😞 没有被录取（录取概率约 ${pc(r.odds.p)}）。可以提高能力明年再试，或者换一个项目。`);
  render(); showEdu();
}
function doDrop(){ const r = dropSchool(); toast(r.ok ? r.msg : '⚠️ ' + r.msg); render(); showEdu(); }

// ═════════ 时间安排 ═════════
function showTime(){
  const t = { ...S.time };
  const focusKeys = [...Object.keys(ATTRS).filter(k => ['math', 'comm', 'create', 'lead', 'fin'].includes(k)), ...Object.keys(FIELDS).filter(f => !FIELDS[f].noStudy)];
  const slider = (k, label, tip, max = 30) => `<div class="slrow"><label>${label} <b id="v-${k}">${t[k] || 0}</b> 小时/周</label><input type="range" min="0" max="${max}" value="${t[k] || 0}" data-k="${k}"><small>${tip}</small></div>`;
  openModal(`<h2>⏰ 每周时间安排</h2>
    <p class="hint">每周清醒时间 112 小时。工作、上课、家务、带孩子、社交圈和通勤是固定的（家务和带孩子的分工在 🏠 家庭里改），剩下的由你分配。保存一次花 ⚡${ECOST.time}，之后每个季度都按这个安排。</p>
    <div id="t-fixed"></div>
    ${slider('study', '📚 自学', '提高你选择的一项能力或技能')}
    <div class="slrow"><label>自学方向 <select id="t-focus">${focusKeys.map(k => `<option value="${k}" ${t.focus === k ? 'selected' : ''}>${labelOf(k)}（现在 ${Math.round(av(S, k))}）</option>`).join('')}</select></label></div>
    ${slider('social', '🤝 社交', '积累人脉、改善沟通和心情，也更容易认识人；恋爱时社交时间越多，亲密度涨得越快。完全不社交人脉会慢慢流失')}
    ${slider('exercise', '🏃 运动', '提高健康，健康决定精力上限')}
    ${kidsHome().length ? slider('tutor', '📖 陪孩子学习', '辅导功课、读书、带孩子参加活动：孩子的成长环境更好（每小时的效果约是日常照顾的 1.5 倍）', 20) : ''}
    ${S.job ? `<div class="slrow"><label><input type="checkbox" id="t-ot" ${t.overtime ? 'checked' : ''}> 主动加班（每周 +10 小时）：技能涨得更快、晋升评分 +4、裁员时更安全，但更累</label></div>` : ''}
    <div id="t-prev"></div>
    <button class="btn primary" id="t-save">保存 ⚡${ECOST.time}</button> <button class="btn" onclick="closeModal()">取消</button>`, '', 'time');
  const upd = () => {
    const tb = timeBudget(t);
    $('#t-fixed').innerHTML = timeBar(tb);
    const f = t.focus, aging = S.age < 30 ? 0 : S.age < 50 ? 0.15 : S.age < 65 ? 0.35 : 0.6;
    const studyG = 0.25 * t.study * room(av(S, f)) * learnRate(f);
    const netG = 0.25 * t.social * room(S.a.net) - 0.4 + ((S.job || (S.school && S.school.active)) ? 0.3 * room(S.a.net) : 0);
    const rp = restPen(tb.rest);
    const hG = 0.3 * t.exercise * room(S.a.health) - aging + (S.innate.body - 50) / 500 + rp.health;
    const restTxt = tb.rest < 8 ? '<b class="neg">休息不到 8 小时，不能这样安排</b>' : tb.rest < 20 ? `<b class="neg">休息太少（不到 20 小时）：每季健康 −${(-rp.health).toFixed(2)}、精神 −${(-rp.mood).toFixed(1)}，精力上限 ${rp.cap}（差得越多扣得越多）</b>` : tb.rest >= 35 ? '<b class="pos">休息充足：精力上限 +5，精神 +1/季</b>' : tb.rest >= 30 ? '精神 +1/季' : '';
    $('#t-prev').innerHTML = `<div class="living"><b>每周休息 ${tb.rest} 小时</b> ${restTxt}<br>
      每季预计：${labelOf(f)} ${studyG >= 0 ? '+' : ''}${studyG.toFixed(1)} · 人脉 ${netG >= 0 ? '+' : ''}${netG.toFixed(1)} · 健康 ${hG >= 0 ? '+' : ''}${hG.toFixed(1)}
      <br><small>能力越高越难再涨；25 岁以前学得快，45 岁以后慢；精神状态太差时学习效率下降。</small></div>`;
    $('#t-save').disabled = tb.rest < 8;
  };
  $$('.slrow input[type=range]').forEach(el => el.oninput = () => { t[el.dataset.k] = +el.value; $('#v-' + el.dataset.k).textContent = el.value; upd(); });
  $('#t-focus').onchange = e => { t.focus = e.target.value; upd(); };
  if ($('#t-ot')) $('#t-ot').onchange = e => { t.overtime = e.target.checked; upd(); };
  $('#t-save').onclick = () => {
    const r = setTime(t);
    if (!r.ok) return toast('⚠️ ' + r.msg);
    S.flags.timeSet = true; closeModal(); toast(`✅ 时间安排好了 · ⚡ −${ECOST.time}`); render();
  };
  upd();
}

// ═════════ 简历 ═════════
const WHY_END = { quit:'辞职', 'laid-off':'被裁员', 'marriage-bar':'因婚姻禁令离职', pregnancy:'怀孕后被要求离职', ended:'项目结束', handover:'', death:'去世' };
function showResume(){
  unlockConcept('简历与信号');
  const cv = S.cv || [];
  const edu = cv.filter(c => c.t === 'edu'), jobs = cv.filter(c => c.t === 'job'), awards = cv.filter(c => c.t === 'award'), mil = cv.filter(c => c.t === 'mil');
  const top = [...Object.keys(ATTRS).filter(k => !['health', 'mood', 'looks'].includes(k)).map(k => [k, S.a[k]]), ...Object.keys(S.sk).filter(k => k !== 'home').map(k => [k, S.sk[k]])]
    .sort((a, b) => b[1] - a[1]).slice(0, 5);
  const pctTxt = v => v >= 50 ? `前 ${Math.max(1, Math.round(100 - v))}%` : `后 ${Math.max(1, Math.round(v))}%`;
  openModal(`<div class="resume">
    <h2>📄 ${esc(S.name)}</h2>
    <p>${S.gender === 'F' ? '女' : '男'} · ${S.age} 岁 · ${BACKGROUNDS[S.bg].name}出身${S.married ? ' · 已婚' : ''}${liveKids().length ? ` · ${liveKids().length} 个孩子` : ''}</p>
    <h3>🎓 教育</h3>
    <div class="cv">${S.creds.includes('hs') && !edu.some(e => PROGRAMS[e.key] && PROGRAMS[e.key].gives.cred === 'hs') ? '<div>高中毕业</div>' : ''}
      ${edu.map(e => `<div><b>${e.key === 'elite' ? (e.fem ? '名校（"七姐妹"女子学院）' : PROGRAMS.elite.name) : PROGRAMS[e.key].name}</b>${e.major ? ' · ' + MAJORS[e.major].name : ''}${e.field ? ' · ' + FIELDS[e.field].name : ''} <small>${e.y0}–${e.y1}</small>${e.dropped ? ' <small class="neg">（未读完）</small>' : ''}${e.honors ? ' 🏅 成绩优异' : ''}</div>`).join('') || (S.creds.includes('hs') ? '' : '<div class="hint">没有高中文凭</div>')}
      ${S.school && S.school.active ? `<div><b>${S.school.key === 'elite' ? eliteName(S) : PROGRAMS[S.school.key].name}</b> <small>${S.school.y0}–在读</small></div>` : ''}</div>
    <h3>💼 工作经历</h3>
    <div class="cv">${jobs.length ? jobs.slice().reverse().map(j => { const o = OCC[j.key], l1 = j.y1 == null && S.job ? S.job.level : (j.level1 ?? j.level);
      return `<div><b>${o.titles[l1]}</b> <small>${o.name}</small> <small>${j.y0}–${j.y1 == null ? '至今' : j.y1}${j.why && WHY_END[j.why] ? ' · ' + WHY_END[j.why] : ''}${j.note ? ' · ' + j.note : ''}</small></div>`; }).join('') : '<div class="hint">还没有工作经历。</div>'}</div>
    ${mil.length ? `<h3>🎖️ 兵役</h3><div class="cv">${mil.map(m => `<div><b>${m.branch === 'co' ? '替代服务（良心拒服兵役）' : BRANCH[m.branch].name}</b>${m.war ? ' · ' + WAR_NAME[m.war] : ''} <small>${m.y0}–${m.y1 == null ? '在役' : m.y1}</small></div>`).join('')}${S.flags.purple ? `<div>🎖️ 紫心勋章（${S.flags.purple} 年负伤）</div>` : ''}</div>` : ''}
    ${awards.length ? `<h3>🏅 荣誉</h3><div class="cv">${awards.map(a => `<div>${a.y} 年 ${a.text}</div>`).join('')}</div>` : ''}
    <h3>🧠 最突出的能力</h3>
    <div class="cv">${top.map(([k, v]) => `<div>${labelOf(k)} ${Math.round(v)} <small>（${ATTRS[k] ? '同龄人中' : '专业技能'}${ATTRS[k] ? pctTxt(v) : ''}）</small></div>`).join('')}</div>
    <p class="hint">雇主看不到你真实的能力，只能看简历上能证明的东西：学历、证书、经历、推荐人。经济学家 Spence 把这叫做"信号"。所以同样的能力，有没有那张"纸"，求职结果可能完全不同。</p>
    <button class="btn primary" onclick="closeModal()">关闭</button></div>`);
}

// ═════════ 季度报告 ═════════
function showReport(rep, next){
  const M = rep.M, a = rep.annual;
  const line = (l, v) => Math.abs(v) >= 0.5 ? `<tr><td>${l}</td><td class="${v < 0 ? 'neg' : 'pos'}">${sgn(v)}</td></tr>` : '';
  const sch = rep.school;
  const f = rep.fam || {}, fl = (l, k, s = 1) => line(l, s * (f[k] || 0));
  const rows = [
    line('💼 工资', rep.wage), line('🧾 失业救济 / 零工', rep.relief), line('💑 配偶收入', rep.spouse), fl('🎖️ 军饷和家属津贴', 'milPay'), fl('🎓 GI Bill 津贴', 'gi'), fl('⚖️ 收到的赡养费', 'alimonyIn'), fl('👶 收到的子女抚养费', 'supportIn'), line('🏘️ 租金收入', rep.rentIn),
    line('🧾 税', -rep.tax), line('🔑 房租', -(rep.rentPay || 0)), line(rep.rentPay != null ? '🍞 日常开支（吃穿用行）' : '🍞 生活开支', -rep.living), line('💎 家底带来的额外消费', -(rep.wealthC || 0)),
    fl('🧸 托儿所 / 保姆', 'care', -1), fl('🧹 请人做家务', 'help', -1), fl('📚 培养孩子', 'enrich', -1), fl('💵 给伴侣的补偿', 'comp', -1), fl('💗 约会', 'date', -1), fl('🎩 社交圈年费', 'circle', -1), fl('💼 理财顾问费', 'mgrFee', -1), fl('⚖️ 付出的赡养费', 'alimonyOut', -1), fl('👶 付出的子女抚养费', 'supportOut', -1),
    line(sch.own < 0 ? '🎓 博士生的助教/助研津贴' : '🎓 学费（现金）', -(sch.own - rep.schoolLoan)), rep.schoolLoan ? `<tr><td>🎓 学费（学生贷款，计入负债）</td><td>${money(rep.schoolLoan)}</td></tr>` : '',
    sch.parents ? `<tr><td>🎓 父母替你付的学费</td><td><small>${money(sch.parents)}</small></td></tr>` : '',
    sch.gi ? `<tr><td>🎓 GI Bill 替你付的学费</td><td><small>${money(sch.gi)}</small></td></tr>` : '',
    line('🛡️ 人寿保险保费', -(rep.insPay || 0)), line('💧 肉毒素', -(rep.btxPay || 0)),
    line('🔧 自住房维护', -rep.upkeep), line('🏘️ 出租房税费维修', -rep.rentCost), line('🏦 房贷还款', -rep.mortPay),
    line('📞 借钱买股的利息', -rep.marginInt), line('🎓 学生贷款还款', -rep.stuPay),
  ].join('');
  const AN = { cash:'💵 现金', savings:'🏦 储蓄', mmf:'🫙 货币基金', bonds:'📜 国债', stocks:'📈 股票（权益）', picks:'📊 个股', other:'🧩 REITs·比特币·私人投资', gold:'🪙 黄金', house:'🏘️ 房产（权益）', debt:'💸 负债' };
  const arows = Object.keys(AN).filter(k => Math.abs(rep.before[k] || 0) >= 0.5 || Math.abs(rep.after[k] || 0) >= 0.5)
    .map(k => `<tr><td>${AN[k]}</td><td>${money(rep.before[k] || 0)}</td><td>${money(rep.after[k] || 0)}</td></tr>`).join('');
  const dA = rep.dA.filter(([k, d]) => Math.abs(d) >= 0.5);
  const lessons = rep.lessons.map(l => CONCEPTS[l] ? `<div class="lesson">📘 相关知识点：<b>${l}</b> <button class="btn small" onclick="readConcept('${esc(l)}', this)">读一读</button></div>` : `<div class="lesson">💡 ${l}</div>`).join('');
  const [ny, nq] = rep.Q === 4 ? [rep.Y + 1, 1] : [rep.Y, rep.Q + 1];
  openModal(`<div class="report">
    <h2>${SEASON_ICON[rep.Q]} ${rep.Y} 年${SEASON[rep.Q]}（${QMONTH[rep.Q]}）结算</h2>
    <div class="macro-strip">
      <span>📈 股市 <b class="${M.stk >= 0 ? 'pos' : 'neg'}">${pct(M.stk)}</b>${M.dd < Math.min(0, M.stk) - 2 ? ` <small>季度内最低 ${pct(M.dd)}</small>` : ''}${M.estStk ? ' <small>（年度数据拆分的近似值）</small>' : ''}</span>
      <span>🛒 物价 ${pct(M.cpi)}</span><span>👷 失业率 ${M.un.toFixed(1)}%</span><span>💲 短期国债 ${pct(M.rf, false)}/季</span>${S.unlocked.gold ? `<span>🪙 金价 $${fmt(M.gold0)} → $${fmt(M.gold1)} <b class="${M.gold1 >= M.gold0 ? 'pos' : 'neg'}">${pct((M.gold1 / M.gold0 - 1) * 100)}</b></span>` : ''}${typeof invMacro === 'function' ? invMacro(rep) : ''}
    </div>${S.unlocked.gold && M.goldNote ? `<div class="note">🪙 ${M.goldNote}</div>` : ''}
    ${rep.important.map(m => `<div class="note imp">${m}</div>`).join('')}
    <h3>💵 这一季的现金流</h3>
    <table class="tbl">${rows}<tr class="sum"><td>净现金流</td><td class="${rep.net < 0 ? 'neg' : 'pos'}">${sgn(rep.net)}</td></tr></table>
    <h3>📊 资产变化</h3>
    <table class="tbl"><tr><th></th><th>季初</th><th>季末</th></tr>${arows}</table>
    ${typeof invReportHTML === 'function' ? invReportHTML(rep) : ''}
    ${typeof dealReportHTML === 'function' ? dealReportHTML(rep) : ''}
    <div class="nw-line">💰 净资产 ${money(rep.nwBefore)} → <b>${money(rep.nw)}</b> <span class="${rep.nw >= rep.nwBefore ? 'pos' : 'neg'}">(${sgn(rep.nw - rep.nwBefore)})</span><br>
      <small>扣除通胀（1925 年美元）：${money(rep.realBefore)} → ${money(rep.real)}</small></div>
    ${(rep.oneoff || []).length ? `<h3>🧾 一次性的开支和收入</h3><table class="tbl">${rep.oneoff.map(([l, v]) => `<tr><td>${l}</td><td class="${v < 0 ? 'neg' : 'pos'}">${sgn(v)}</td></tr>`).join('')}</table><p class="hint">这些当时就直接从现金或存款里付了，不计入上面的净现金流。</p>` : ''}
    ${rep.mgr && rep.mgr.a != null ? `<div class="note">💼 ${esc(rep.mgr.name)}管的投资：这一季回报 = ${Math.round(rep.mgr.a * 100)}% × 大盘（${pct(rep.mgr.stk).replace('-', '−')}）${rep.mgr.b >= 0 ? '+' : '−'} ${Math.abs(rep.mgr.b / 4).toFixed(2)}%${Math.abs(rep.mgr.adj) >= 0.5 ? (rep.mgr.adj >= 0 ? `（实际利息不够的部分，按合同补给你 ${money(rep.mgr.adj)}）` : `（${rep.mgr.pro ? '管理费' : '理财能力的差距'}扣掉 ${money(-rep.mgr.adj)}）`) : ''}。</div>` : rep.mgr && rep.mgr.loss >= 0.5 ? `<div class="note">💼 投资交给了${esc(rep.mgr.name)}：这一季因为买卖时机不对，大约少赚了 ${money(rep.mgr.loss)}。</div>` : rep.edge && Math.abs(rep.edge) >= 0.5 ? `<div class="note">📈 理财能力：你的股票这一季比大盘${rep.edge >= 0 ? '多赚' : '少赚'}约 ${money(Math.abs(rep.edge))}。</div>` : ''}
    ${dA.length ? `<h3>📈 能力变化</h3><div class="dA">${dA.map(([k, d]) => `<span class="${d > 0 ? 'pos' : 'neg'}">${labelOf(k)} ${d > 0 ? '+' : ''}${d.toFixed(1)}</span>`).join('')}</div>` : ''}
    ${rep.notes.map(n => `<div class="note">${n}</div>`).join('')}
    ${lessons}
    ${a ? `<h3>📅 ${rep.Y} 年全年</h3>
      <div class="macro-strip"><span>📈 股市全年 <b class="${a.stk >= 0 ? 'pos' : 'neg'}">${pct(a.stk)}</b></span><span>🛒 通胀 ${pct(a.cpi)}</span><span>👷 平均失业率 ${a.un.toFixed(1)}%</span></div>
      <table class="tbl">${[['工资', a.wage], ['配偶收入', a.spouse], ['失业救济', a.relief], ['军饷、赡养费等其他收入', a.famInc], ['税', -a.tax], ['房租', -(a.rentPay || 0)], ['日常开支', -a.living], ['家底带来的额外消费', -(a.wealthC || 0)], ['人寿保险保费', -(a.insPay || 0)], ['家庭的固定开支（托育、补偿、培养孩子……）', -(a.famCost || 0)], [a.school < 0 ? '博士津贴' : '学费', -a.school], ['净现金流', a.net], ['一次性开支（另外付的）', a.oneoff], ['理财的行为损耗（不在现金流里）', -(a.mgrLoss || 0)]].filter(([, v]) => Math.abs(v || 0) >= 0.5).map(([l, v]) => `<tr><td>${l}</td><td class="${v < 0 ? 'neg' : 'pos'}">${sgn(v)}</td></tr>`).join('')}
        <tr class="sum"><td>净资产（年初 → 年末）</td><td>${money(a.nwStart)} → ${money(a.nwEnd)}</td></tr></table>` : ''}
    <button class="btn primary big" id="rep-next">${ny > END_YEAR ? '看看这一百年 ▶' : `进入 ${qName(ny, nq)} ▶`}</button></div>`, 'report');
  $('#rep-next').onclick = next;
}
function readConcept(name, btn){
  const c = CONCEPTS[name]; if (!c) return;
  const fresh = unlockConcept(name);
  btn.outerHTML = `<div class="why">${c.why}${fresh ? '<div class="new-k">✨ 新知识点 +1</div>' : ''}</div>`;
}

// ═════════ 传承：去世、托管、交棒在 ui_family.js ═════════

// ═════════ 结局 ═════════
// 2025 年美国家庭净资产的分位数（美联储消费者金融调查 SCF 2022，按资产价格粗略上调到 2025 年，近似值）
const NW_PCTL = [[0, 0], [25, 30000], [50, 215000], [75, 720000], [90, 2100000], [95, 4000000], [99, 14000000], [99.9, 65000000]];
function wealthPct(nw){
  if (nw <= 0) return 8;
  if (nw >= 65000000) return 99.9;
  for (let i = 0; i < NW_PCTL.length - 1; i++){
    const [p0, v0] = NW_PCTL[i], [p1, v1] = NW_PCTL[i + 1];
    if (nw <= v1) return i === 0 ? p1 * nw / v1 : p0 + (p1 - p0) * Math.log(nw / v0) / Math.log(v1 / v0);
  }
  return 99.9;
}
function rankTitle(p){ return p >= 99 ? '🏆 百年豪门' : p >= 90 ? '🥇 富裕家族' : p >= 75 ? '🥈 殷实的中上之家' : p >= 50 ? '🥉 普通中产之家' : '🌧️ 被时代的浪潮拍打'; }
function benchmarks(){
  let sp = 1, bd = 1, bl = 1, cpi = 1;
  for (let y = START_YEAR; y <= END_YEAR; y++) for (let q = 1; q <= 4; q++){ const m = QM(y, q); sp *= 1 + m.stk / 100; bd *= 1 + m.bond / 100; bl *= 1 + savingsRate(y) / 400; cpi *= 1 + m.cpi / 100; }
  return { sp, bd, bl, cpi, gold: goldQ(END_YEAR + 1, 1) / 20.67 };
}
function showEnd(){
  const b = benchmarks(), nw = netWorth(), real = realNW(), p = wealthPct(nw);
  const cur = { label:genLabel(S.gen), name:S.name, born:S.born, from:S.genFrom ?? START_YEAR, to:END_YEAR, start:S.genStart, end:nw, tax:0,
    title: S.dead ? `${deathTitle(S.dead)}（家产托管中）` : curTitle(), edu:S.edu,
    married:S.married, spouse:S.spouse && S.spouse.name, kids:liveKids().length, divorces:S.divorces || 0, vet:S.flags.vet ? (S.flags.vet.war || 'peace') : null };
  const gens = [...S.genLog, cur];
  const lifeTxt = g => [g.born ? `生于 ${g.born}` : '', g.spouse ? `配偶 ${esc(g.spouse)}` : g.married ? '已婚' : '', g.kids ? `${g.kids} 个孩子` : '', g.divorces ? `离婚 ${g.divorces} 次` : '', g.vet ? `${WAR_NAME[g.vet] || '和平时期'}老兵` : ''].filter(Boolean).join(' · ');
  const votes = Object.entries(S.votes || {}).filter(([, v]) => v !== '-');
  const wins = votes.filter(([y, v]) => WINNERS[y] === v).length;
  const bench = [['📈 股票（一直持有，分红再投）', b.sp], ['📜 长期国债', b.bd], ['🏦 银行储蓄（假设银行没倒）', b.bl], ['🪙 黄金（假设一直能合法持有）', b.gold], ['💵 床垫里的现金', 1]];
  openModal(`<div class="report end">
    <h1>🎬 1925–2025：一个家族的百年</h1>
    <div class="title-badge">${rankTitle(p)}</div>
    <p>2025 年底，这个家族的净资产是 <b>${money(nw)}</b>，在今天的美国家庭里大约排在<b>前 ${Math.max(0.1, 100 - p).toFixed(p >= 99 ? 1 : 0)}%</b>（按美联储消费者金融调查的分布估算）。</p>
    <p>这一百年物价涨了约 <b>${b.cpi.toFixed(1)} 倍</b>。扣除通胀后，相当于 1925 年的 <b>${money(real)}</b>，是起点（${money(S.startNW)}）的 <b>${(real / Math.max(1, S.startNW)).toFixed(1)} 倍</b>。</p>
    <h3>👨‍👩‍👧 ${gens.length} 代人</h3>
    <table class="tbl"><tr><th></th><th>职业</th><th>接手时</th><th>交出时</th><th>遗产税</th></tr>
      ${gens.map(g => `<tr><td>${g.label} ${esc(g.name || '')}<br><small>${g.from}–${g.to}${lifeTxt(g) ? '<br>' + lifeTxt(g) : ''}</small></td><td><small>${g.title || ''}</small></td><td>${money(g.start)}</td><td>${money(g.end)}</td><td>${g.tax ? money(g.tax) : '—'}</td></tr>`).join('')}</table>
    <h3>📊 对比：1925 年初把 $1,000 放着不动……</h3>
    <table class="tbl"><tr><th></th><th>2025 年</th><th>扣除通胀</th></tr>
      ${bench.map(([n, m]) => `<tr><td>${n}</td><td>${money(1000 * m)}</td><td>${money(1000 * m / b.cpi)}</td></tr>`).join('')}</table>
    <p class="hint">复利的力量：股票年化约 10%，一百年后就是上万倍。代价是中间要熬过 1929–32 年的 −80%、1973–74 年的 −45%、2000–02 年和 2008 年各一次 −50%。床垫里的现金则被通胀吃掉了九成以上。</p>
    ${typeof scoreHTML === 'function' ? scoreHTML() : ''}
    <h3>🧠 知识</h3>
    <p>解锁知识点 ${S.concepts.length}/${Object.keys(CONCEPTS).length}${votes.length ? `　·　🗳️ 投了 ${votes.length} 次总统选举，其中 ${wins} 次投给了最终的赢家` : ''}</p>
    <h3>📈 家族财富曲线 <small>按 2025 年底物价 · 对数坐标</small></h3>
    ${wcLegend(false)}<div id="wc-end" class="wchart"></div>
    <h4 class="sec">资产构成 <small>每年年底的占比</small></h4>${wcCompLegend()}<div id="wc-end-bar" class="wchart"></div>
    <button class="btn" onclick="showWealth()">📈 放大看财富曲线</button>
    <button class="btn" onclick="showGlossary()">📘 复习知识图鉴</button>
    <button class="btn primary big" onclick="showStart()">🔄 再活一次</button></div>`, 'report');
  wcLine('wc-end', { h:280, range:'all', unit:'real', scale:'log' }); wcBars('wc-end-bar', { h:170, range:'all', unit:'real' });
}

// ═════════ 知识图鉴 / 帮助 ═════════
function showGlossary(){
  const all = Object.keys(CONCEPTS).sort((a, b) => CONCEPTS[a].year - CONCEPTS[b].year);
  openModal(`<h2>📘 知识图鉴 <small>${S ? S.concepts.length : 0}/${all.length}</small></h2>
    <p class="hint">在事件卡上点"为什么会这样？"、打开求职市场、教育或简历，都能解锁知识点。</p>
    ${all.map(k => S && S.concepts.includes(k)
      ? `<details class="gl"><summary>${k} <small>${CONCEPTS[k].year}</small></summary><p>${CONCEPTS[k].why}</p></details>`
      : `<div class="gl locked">🔒 ？？？ <small>${CONCEPTS[k].year}</small></div>`).join('')}
    <button class="btn primary" onclick="closeModal()">关闭</button>`);
}
function showHelp(){
  openModal(`<h2>❓ 怎么玩</h2>
  <ul class="help">
    <li>每回合是<b>一个季度</b>：❄️冬（1–3 月）、🌸春（4–6 月）、☀️夏（7–9 月）、🍂秋（10–12 月）。季初看简报、做决定，点"结束本季"后结算。</li>
    <li><b>精力</b>（⚡）每季恢复。做事要花精力：交易 5、调整时间 5、投简历 8、面试 10、报名读书 10、买卖房子 20、约会 8、求婚 10、家庭安排 5、离婚 20。</li>
    <li><b>能力</b>是同龄人中的百分位（0–100）。自学、读书、工作都会提高能力；三年不用的专业技能会慢慢生疏。</li>
    <li><b>找工作</b>是概率：先看岗位当时的"求职指数"（失业率、行业景气、对你性别的接纳程度），再看你的竞争力在应聘者中排第几。录用通知只在本季有效。</li>
    <li><b>晋升</b>每年秋季评一次，越往上越难。加班、提高相关能力有帮助。</li>
    <li><b>生活开支</b>按同等收入家庭的典型消费估算：收入越高花得越多、存得也越多。在"🛒 消费"里可以给 9 个板块分别选档次（节省 / 普通 / 讲究 / 奢侈），每一档都按当年的物价标价，旁边是劳工统计局调查的同时代普通家庭的开支结构。快乐随消费的对数增长：从 $1 万到 $2 万和从 $10 万到 $20 万带来的快乐差不多。</li>
    <li><b>颜值</b>：先天的一半来自父母；运动能改善身材，穿着打扮（服饰形象的档次）有临时效果，牙齿矫正和整形手术是永久的。</li>
    <li><b>寿命</b>：按真实的历史生命表（每一年、男女分开），健康比同龄人好，死亡风险就低。人寿保险可以在你早逝时给家里留一笔钱。</li>
    <li>投资方式会<b>逐步出现</b>：储蓄 → 国债 → 股票 → 买房 → 借钱买股 → 货币基金（1972）→ 黄金（1975）。</li>
    <li>"<b>1925$</b>"一栏扣除了通胀，代表真正的购买力。</li>
    <li>"<b>快进</b>"会一直什么都不做，直到出现新闻、重要变化或需要你做决定。</li>
    <li><b>💞 恋爱</b>：每季可能在家人介绍、朋友、同学、同事、教会、舞厅、交友网站（1995 年起）等地方认识人，能看到对方擅长什么、对你有没有好感。约会、交往、求婚都是概率。</li>
    <li><b>🏠 家庭</b>：家务、带孩子、理财可以自己做、交给伴侣、两人分担或花钱请人；伴侣多承担的部分可以付补偿。伴侣满意度太低可能离婚。生育计划、孩子的培养方式和继承人也在这里。</li>
    <li><b>🪖 兵役</b>：1940–1973 年男性可能被征召，缓召规则随年代变化；服役期间工作保留，战时有危险，退伍后有 GI Bill 和 VA 房贷。</li>
    <li><b>传承</b>：继承人（默认最大的孩子）18 岁那年夏天接班；没有孩子的话，65 岁时交给侄子或侄女。如果你早逝，家产由信托代管到继承人成年。</li>
    <li>数据：股票、短期国债来自 Ken French 数据库（季度），物价、失业率来自美国劳工统计局 / FRED；国债、房价、工资等是年度数据拆分到季度的近似值，职业录取概率、工资倍数等是根据历史资料估算的教学近似值。</li>
  </ul><button class="btn primary" onclick="closeModal()">明白了</button>`);
}

// ═════════ 启动 ═════════
window.addEventListener('DOMContentLoaded', showStart);
