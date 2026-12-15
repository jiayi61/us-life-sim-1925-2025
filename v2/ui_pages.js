// ═══════════════════════════════════════════════════════════════
// 一屏页面：家庭、人脉直接铺在页面上，不再藏在按钮后面的弹窗里。
// 内容多的页分成几个子页（页面顶上那排标签），每个子页一屏放得下；
// 孩子、组织、熟人这种长列表用"左边列表 + 右边详情"；长的说明收进 ⓘ。
// ═══════════════════════════════════════════════════════════════
const SUB = {};      // 每个标签页现在显示哪个子页
const PICK = {};     // 列表里选中的那一项
function goSub(tab, k){ SUB[tab] = k; render(); }
function pickIt(kind, id){ PICK[kind] = id; render(); }
function subnav(tab, items, extra = ''){
  if (!items.some(it => it[0] === SUB[tab])) SUB[tab] = items[0][0];
  return `<div class="subnav" role="tablist">${items.map(([k, l, b]) => `<button role="tab" class="${SUB[tab] === k ? 'on' : ''}" aria-selected="${SUB[tab] === k}" onclick="goSub('${tab}','${k}')">${l}${b ? `<span class="nb">${b}</span>` : ''}</button>`).join('')}${extra ? `<span class="sn-x">${extra}</span>` : ''}</div>`;
}
// —— ⓘ：长的说明不占页面，点一下弹出来
const IBM = {};
function ib(key, title, html){ IBM[key] = [title, html]; return `<button class="ib" onclick="showIB('${key}')" title="说明：${esc(title)}" aria-label="说明：${esc(title)}">i</button>`; }
function showIB(key){ const x = IBM[key]; if (!x) return; openModal(`<h2>${x[0]}</h2><div class="ib-body">${x[1]}</div><button class="btn primary" onclick="closeModal()">知道了</button>`, '', 'info'); }
// 把一段现成的 HTML 放进面板：里面的说明段落（class="hint"）收进标题旁边的 ⓘ；keep = 留在页面上的前几段
function takeHints(html, keep = 0){
  const hs = []; let n = 0;
  const body = html.replace(/<p class="hint(?: left)?">([\s\S]*?)<\/p>/g, (m, inner) => (n++ < keep ? m : (hs.push(inner), '')));
  return [body, hs];
}
function panel(html, key, title, cls = '', keep = 0){
  const [body, hs] = takeHints(html, keep);
  let b = body;
  if (hs.length){
    const btn = ib(key, title, hs.map(x => `<p class="hint">${x}</p>`).join('<hr>'));
    b = b.includes('</h3>') ? b.replace('</h3>', ` ${btn}</h3>`) : `<div class="pn-h">${title} ${btn}</div>` + b;
  }
  return `<section class="pn ${cls}">${b}</section>`;
}
const liRow = (on, fn, icon, title, sub, val, cls = '') =>
  `<button class="li ${on ? 'on' : ''} ${cls}" onclick="${fn}"><span class="li-i">${icon}</span><span class="li-t"><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</span>${val ? `<span class="li-v">${val}</span>` : ''}</button>`;

// ═════════ 💞 家庭 ═════════
function famPage(){
  const sp = S.married && S.spouse, nk = (S.kids || []).length;
  const items = [];
  if (sp) items.push(['sp', `💑 ${esc(sp.name)}`]);
  else if (S.unlocked.dating) items.push(['love', '💞 恋爱', !S.dating.rel && S.dating.pool.length ? S.dating.pool.length : 0]);
  items.push(['split', sp ? '🧺 分工与补偿' : '🧺 家务']);
  if (sp || nk) items.push(['kids', `🧒 孩子${nk ? ' ' + liveKids().length : ''}`]);
  const nav = subnav('family', items, `⚡ 精力还剩 ${Math.round(S.energy)}`);
  const k = SUB.family;
  const body = k === 'sp' ? famSpouse(sp) : k === 'love' ? famLove() : k === 'kids' ? famKids(sp) : famSplit(sp);
  return `<div class="pg">${nav}${body}</div>`;
}
function famSpouse(sp){
  const st = satTarget(), h = divorceHazard(), Y = S.year, inc = spouseIncomeAnnual(), yrs = Math.floor((nowQ() - sp.sinceQi) / 4), ta = taOf(sp.gender), ag = spAge();
  const prof = `<section class="pn pink"><h3>💑 ${esc(sp.name)} <small>${ag} 岁 · 结婚 ${yrs} 年</small></h3>
    <div class="sp-head"><span class="sp-ava">${avatarOf(sp.gender, ag)}</span><div>
      <div class="jr-info">💼 ${spJobTxt(sp)}${inc > 0 ? ` · 年收入约 <b>${money(inc)}</b>` : ''}</div>
      <div class="jr-info">🎓 ${EDU_NAMES[sp.edu]} · 🏠 ${sp.family.text}</div></div></div>
    ${starsHTML(spouseStars(sp))}
    <div class="jr-info small">理财能力 ${Math.round(sp.fin)} · 持家 ${Math.round(sp.home)} · 沟通 ${Math.round(sp.comm)} · 健康 ${Math.round(sp.health)}</div>
    <div class="jr-info">🧭 家庭观念${ATT_NAME[sp.att]} · 想要 ${sp.wantKids} 个孩子 · 花钱${SPEND_NAME[sp.spend]} · 投资风格${RISK_NAME[sp.risk]}</div>
    ${sp.savings > 0.5 ? `<div class="jr-info">👛 ${ta}自己的存款 ${money(sp.savings)}（你付的补偿，不算家庭资产）</div>` : ''}</section>`;
  const sat = `<section class="pn"><h3>😊 ${ta}对你的满意度 <b class="${sp.sat >= 60 ? 'pos' : sp.sat < 40 ? 'neg' : ''}">${Math.round(sp.sat)}</b> <small>正往 ${Math.round(st.v)} 变（每季走三成）</small>
      ${ib('sat', `${esc(sp.name)}的满意度`, `<p>满意度高，你的心情也会好；低于 35 会经常吵架、消耗你的精力。</p><p>离婚风险：${Y} 年全国每年约有 ${(tbl(DIV_RATE, Y) / 10).toFixed(1)}% 的已婚女性离婚；满意度每低 9 分，风险约乘 2.7；结婚头 5 年风险更高。</p><p>满意度由下面这些项目加起来：基础 62，再加减分工、补偿、收入、观念、孩子等。每季向目标走三成。</p>`)}</h3>
    ${meterHTML(sp.sat, 'sat')}
    <div class="factors"><span>基础 62</span>${st.parts.map(([n, x]) => `<span class="${x >= 0 ? 'pos' : 'neg'}">${n} ${x >= 0 ? '+' : '−'}${Math.abs(Math.round(x))}</span>`).join('')}</div>
    <div class="jr-info">⚠️ 这一季${ta}提出离婚的风险约 <b>${pc(h, 1)}</b>，一年约 ${pc(perYear(h), 1)}</div></section>`;
  const my = typeof mySatSec === 'function' ? panel(mySatSec(sp), 'mysat', '你对伴侣的满意度', 'grow') : '';
  return `<div class="pgb c2"><div class="col">${prof}${panel(divorceSec(sp), 'div', '离婚')}</div><div class="col">${sat}${my}</div></div>`;
}
function famSplit(sp){
  if (TAB === 'family') unlockConcept('家务分工与补偿');
  const pt = S.job && !S.job.suspended && (canPartTime() || S.job.partTime) ? panel(partTimeSec(), 'pt', '兼职') : '';
  const roles = panel(rolesSec(sp), 'roles', '家务和带孩子');
  if (!sp){
    const side = S.ex ? panel(exSec(), 'ex', '前任') : `<section class="pn"><h3>👪 一个人过</h3><p>家务每周约 ${Math.round(houseNeed())} 小时。${liveKids().length ? '孩子也要人照顾。' : ''}自己做省钱但占时间，请人做花钱但能把时间用在工作、学习和社交上。</p><p class="hint">结婚以后这里会出现伴侣的工作、两个人怎么分工和补偿。</p></section>`;
    return `<div class="pgb c2"><div class="col">${roles}${pt}</div><div class="col">${side}</div></div>`;
  }
  return `<div class="pgb c32"><div class="col">${roles}${panel(spWorkSec(sp), 'spw', '伴侣的工作')}</div><div class="col">${panel(paySec(sp), 'pay', '补偿怎么算')}${pt}</div></div>`;
}
function famKids(sp){
  const ks = S.kids || [], heir = heirKid();
  const sel = ks.find(k => k.id === PICK.kid) || heir || ks.find(k => k.alive) || ks[0];
  const list = ks.map(k => {
    const a = Math.floor(kidAge(k)), live = k.alive && !k.left && k.custody !== 'ex';
    const sub = !k.alive ? `${k.born} 年出生，已去世` : k.left ? `${a} 岁 · 已离家` : k.custody === 'ex' ? `${a} 岁 · 跟前任生活` : `${a} 岁 · ${INV[k.inv] ? INV[k.inv].name : ''}`;
    const env = live && a < 18 ? `环境 ${Math.round(kidEnv(k))}<span class="mini-m"><i style="width:${clamp(kidEnv(k), 0, 100)}%"></i></span>` : '';
    return liRow(sel && k.id === sel.id, `pickIt('kid',${k.id})`, k.alive ? avatarOf(k.gender, a) : '🕯️', `${esc(k.name)}${heir && heir.id === k.id ? ' ⭐' : ''}`, sub, env, live ? '' : 'off');
  }).join('');
  const [, kh] = takeHints(kidsSec());
  const left = `<section class="pn grow"><h3>🧒 孩子 <small>${ks.length ? `${liveKids().length} 个 · ⭐ 是继承人` : ''}</small>${kh.length ? ib('kids', '孩子的成长环境', kh.map(x => `<p>${x}</p>`).join('')) : ''}</h3>
    <div class="pn-b"><div class="lst ${ks.length > 9 ? 'two' : ''}">${list || '<div class="empty"><b>👶</b>还没有孩子</div>'}</div></div></section>`;
  const fert = sp ? panel(fertSec(sp), 'fert', '生孩子', 'sun', 1) : '';
  const det = sel ? `<section class="pn grow">${kidCard(sel, heir)}</section>` : '';
  return `<div class="pgb c23"><div class="col">${left}</div><div class="col">${fert}${det}</div></div>`;
}
function famLove(){
  if (TAB === 'family') unlockConcept('同类匹配');
  const D_ = S.dating, oldF = S.gender === 'F' && S.year < 1970, r = D_.rel;
  const top = `<section class="pn pink"><h3>💞 恋爱 <small>${marryAgeNote()}</small>
      ${ib('love', '恋爱怎么进行', `<p>${oldF ? '1970 年以前，通常由男方主动约会和求婚：只有对你有好感的人才会来约你，你决定答不答应。' : `约会花 ⚡${ECOST.date}。`}交往时每周社交时间越多，亲密度涨得越快；亲密度到 70、交往满半年才能谈婚论嫁。</p><p>你这一季认识新人的速度 ×${meetPers().toFixed(2)}：每周社交 ${S.time.social} 小时（7 小时算正常，越多越快）、颜值和沟通能力、年龄（30 岁以后变慢）。</p><p>最近认识的人最多记住 3 个；一年没联系就淡了。</p>`)}</h3>
    <div class="opt-row"><button class="btn small ${D_.looking ? '' : 'warn'}" onclick="doLooking()">${D_.looking ? '💡 正在留意合适的人（点一下暂停）' : '⏸️ 暂时不想谈恋爱（点一下恢复）'}</button>
      <small>认识新人的速度 ×${meetPers().toFixed(2)}（每周社交 ${S.time.social} 小时）</small></div>
    ${S.widowed ? `<div class="jr-info">🕯️ ${esc(S.widowed.name)}在 ${S.widowed.y} 年去世了。</div>` : ''}${S.ex ? `<div class="jr-info">📜 和${esc(S.ex.name)}在 ${S.ex.y} 年离婚（赡养费、抚养费在 🧺 家务页）。</div>` : ''}</section>`;
  let main;
  if (r) main = panel(relCard(), 'rel', '交往', 'grow');
  else {
    const pool = D_.pool, sel = pool.find(c => c.id === PICK.cand) || pool[0];
    const list = pool.map(c => liRow(sel && c.id === sel.id, `pickIt('cand',${c.id})`, avatarOf(c.gender, c.age), esc(c.name), `${c.age} 岁 · ${CH[c.ch] ? CH[c.ch].icon + ' ' + chName(c.ch) : ''}`, oldF ? '💌' : `${pc(dateOdds(c))}<small>约会成功率</small>`)).join('');
    main = `<section class="pn grow"><h3>💌 最近认识的人 <small>${pool.length ? `${pool.length} 位` : ''}</small></h3>
      ${pool.length ? `<div class="lst">${list}</div><div class="pn-b" style="margin-top:6px">${candCard(sel)}</div>`
        : `<div class="empty"><b>🫥</b>${D_.looking ? '还没有认识新的人。每个季度结束时，你可能在右边这些地方认识新的人。' : '你暂停了恋爱，不会认识新的人。'}</div>`}</section>`;
  }
  const rt = PICK.loveR === 'mkt' ? 'mkt' : 'chan';
  const chDesc = CH_ORDER.filter(ch => CH[ch] && (ch !== 'online' || S.year >= 1995)).map(ch => `<p>${CH[ch].icon} <b>${chName(ch)}</b>：${CH[ch].desc}</p>`).join('');
  const right = `<section class="pn grow"><div class="mt"><button class="${rt === 'chan' ? 'on' : ''}" onclick="pickIt('loveR','chan')">📍 在哪里认识人</button><button class="${rt === 'mkt' ? 'on' : ''}" onclick="pickIt('loveR','mkt')">🧭 择偶时看重什么</button>
      ${rt === 'chan' ? ib('chan', '各个渠道', chDesc + '<hr>' + takeHints(chanTable())[1].map(x => `<p>${x}</p>`).join('')) : ib('mkt', '择偶偏好', takeHints(marketTable())[1].map(x => `<p>${x}</p>`).join(''))}</div>
    <div class="pn-b">${takeHints(rt === 'chan' ? chanTable() : marketTable())[0]}</div></section>`;
  return `<div class="pgb c2"><div class="col">${top}${main}</div><div class="col">${right}</div></div>`;
}

// ═════════ 🤝 人脉 ═════════
function netPage(){
  const E = S.elite || {}, nc = (E.contacts || []).length;
  const items = [['orgs', '🎖️ 组织'], ['people', `👥 熟人${nc ? ' ' + nc : ''}`], ['status', '💎 地位']];
  const nav = subnav('net', items, `🤝 人脉 <b>${Math.round(S.a.net)}</b> · ⭐ 声誉 <b>${Math.round(S.a.rep)}</b> · ⚡ ${Math.round(S.energy)}`);
  const k = SUB.net;
  return `<div class="pg">${nav}${k === 'people' ? netPeople() : k === 'status' ? netStatus() : netOrgs()}</div>`;
}
function netOrgs(){
  if (typeof ensureDeals === 'function') ensureDeals(S);
  if (TAB === 'net') unlockConcept('社会资本');
  const Y = S.year, j = S.job, tb = timeBudget();
  const keys = ['union', 'church', 'club', ...ORG_ORDER.filter(k => Y >= ORG[k].from - 5)];
  if (Y >= 1966 && typeof accredHTML === 'function') keys.push('accred');
  const on = k => k === 'union' ? !!(j && j.union) : k === 'accred' ? accredInfo().ok : orgOn(k);
  const sel = keys.includes(PICK.org) ? PICK.org : keys.find(k => k !== 'union' && k !== 'accred' && on(k)) || 'church';
  const row = k => {
    if (k === 'union') return liRow(sel === k, "pickIt('org','union')", '✊', '工会', j && j.union ? '你是会员' : '跟着岗位走，不能自己报名', on(k) ? '✔' : '');
    if (k === 'accred') return liRow(sel === k, "pickIt('org','accred')", '🎫', '合格投资人', '能不能买私募、对冲基金', on(k) ? '✔ 够格' : '还不够');
    const isCh = k === 'church' || k === 'club', W = D[Y].wage;
    const name = isCh ? chName(k) : ORG[k].name, icon = isCh ? CH[k].icon : ORG[k].icon;
    const bad = isCh ? chanAvail(k) : Y < ORG[k].from ? `${ORG[k].from} 年才有` : orgElig(k);
    const cost = isCh ? (k === 'club' ? `每周 3 小时 · 年费约 ${money(chanFee('club') * W)}` : '每周 3 小时 · 不花钱') : `每周 ${ORG[k].hours} 小时 · 年费约 ${money(orgFee(k))}`;
    return liRow(sel === k, `pickIt('org','${k}')`, icon, name, bad && !on(k) ? '🔒 ' + bad : cost, on(k) ? '✔ 已加入' : '', bad && !on(k) ? 'off' : '');
  };
  const det = sel === 'union' ? unionHTML() : sel === 'accred' ? accredHTML() : orgCard(sel);
  const hint = `<p>加入一个组织 ⚡${ECOST.circle}，之后每季自动产生效果（人脉、声誉等慢慢上涨），时间和会费也每季扣。求职时，同一个岗位只算最好的一个推荐。</p><p>1973 年劳工统计局的调查：约 26% 的人靠亲友介绍找到工作，约三分之一是直接上门应聘。Putnam 在《独自打保龄》里发现：1960 年代以后，美国人参加这类组织的比例普遍下降。</p>`;
  return `<div class="pgb c23"><section class="pn grow"><h3>🎖️ 社团、教会与工会 <small>每周 ${tb.circle} 小时 · 会费每年约 ${money(circleFees())}</small> ${ib('orgs', '组织怎么起作用', hint)}</h3>
      <div class="pn-b"><div class="lst one">${keys.map(row).join('')}</div></div></section>
    <section class="pn grow sky"><div class="pn-b">${det}</div></section></div>`;
}
function netPeople(){
  ensureElite(S);
  if (TAB === 'net') unlockConcept('弱关系的力量');
  const cs = S.elite.contacts.slice().sort((a, b) => b.close - a.close), sel = cs.find(c => c.id === PICK.contact) || cs[0];
  const list = cs.map(c => { const R = CROLE[c.role]; return liRow(sel && c.id === sel.id, `pickIt('contact',${c.id})`, R.icon, esc(c.name), `${cTitle(c)} · ${esc(c.from)}认识的`, `关系 ${Math.round(c.close)}<span class="mini-m"><i style="width:${clamp(c.close, 0, 100)}%"></i></span>`); }).join('');
  const hint = '<p>请人帮忙要关系 50 以上，每人两年最多帮一次，会用掉一些情分（关系 −20）；平时不联系，关系每季会淡一点（每周社交时间 8 小时以上、或者同在乡村俱乐部，淡得慢）。关系低于 8 就断了联系。最多记 12 位。</p>';
  return `<div class="pgb c23"><section class="pn grow"><h3>👥 熟人 <small>${cs.length} 位</small> ${ib('people', '熟人怎么帮忙', hint)}</h3>
      <div class="pn-b">${cs.length ? `<div class="lst ${cs.length > 8 ? 'two' : ''}">${list}</div>` : '<div class="empty"><b>🤝</b>还没有记下来的熟人。<br>老同学聚会、乡村俱乐部、慈善晚宴、董事会……都会认识人。</div>'}</div></section>
    <section class="pn grow sky"><div class="pn-b">${sel ? contactCard(sel) : '<div class="empty">认识的人会出现在这里：能帮你推荐工作、介绍生意，也会找你借钱、拉你捐款。</div>'}</div></section></div>`;
}
function netStatus(){
  ensureElite(S);
  const E = S.elite, Y = S.year, nw = netWorth(), t = eliteTier(nw), W = D[Y].wage;
  const cur = i => i === t ? ' class="cur"' : '';
  const ladder = WTIER.map((w, i) => `<tr><td${cur(i)}>${w.icon} ${w.name}${i === t ? ' ←' : ''}</td><td${cur(i)}>${i ? `${money(tierLine(i))} 以上` : `${money(tierLine(1))} 以下`}</td><td${cur(i)}>${w.pct || '其余约 75%'}</td></tr>`).join('');
  const fx = WTIER.map((w, i) => `<p>${w.icon} <b>${w.name}</b>：${TIER_FX[i]}</p>`).join('');
  const tax = estateTaxV2(Y, Math.max(0, nw)), taxR = estateTaxDue(nw);
  const log = E.log.slice(0, 6).map(l => `<li>${qName(...qOf(l.q))} ${l.icon} ${l.title}：${l.msg}</li>`).join('');
  const lhint = `<p>门槛来自美联储 2022 年《消费者金融调查》：家庭净资产前 25% 约 $658,000，前 10% 约 $194 万，前 1% 约 $1,367 万，前 0.1% 约 $6,180 万；游戏按"相当于多少年的平均工资"换算到 ${Y} 年（${Y} 年平均年薪 ${money(W)}）。</p><p>阶层越高，每季碰到一件"有钱人才会碰到的事"的机会越大（你家现在每季约 ${pc(EV_P[t])}，人脉高还会多一点）。</p><hr>${fx}`;
  return `<div class="pgb c2"><div class="col">
      <section class="pn"><h3>${WTIER[t].icon} 财富阶层：${WTIER[t].name} <small>净资产 ${money(nw)}</small> ${ib('tier', '财富阶层', lhint)}</h3>
        <table class="tbl"><tr><th>阶层</th><th>${Y} 年的家庭净资产</th><th>大约在全国</th></tr>${ladder}</table>
        <div class="jr-info small">这一层会碰到的事：${TIER_FX[t]}</div></section>
      <section class="pn sun"><h3>🕯️ 如果现在交班 ${ib('tax', '遗产税', `<p>${estWhy()}</p>`)}</h3>
        <p>按 ${Y} 年的税法（起征点 ${money(estEx(Y))}，最高税率 ${pc(estTop(Y))}），家产 ${money(nw)} 要交联邦遗产税约 <b>${money(taxR)}</b>${taxR < tax - 1 ? `（原本约 ${money(tax)}${E.trust ? '；做过遗产规划' : ''}${E.swiss ? `；瑞士账户里的 ${money(E.swiss.bal)} 不在账上` : ''}）` : ''}。</p></section></div>
    <div class="col"><section class="pn grow"><h3>🏛️ 家族的地位和安排</h3><div class="pn-b">${standingHTML()}</div></section>
      ${log ? `<section class="pn grow"><h3>🗞️ 最近的事</h3><div class="pn-b"><ul class="help">${log}</ul></div></section>` : ''}</div></div>`;
}

// ═════════ ⏰ 时间安排：直接在 🧍 生活页里调（先拖，再保存） ═════════
let TD = null;      // 还没保存的草稿
function meNav(){ return subnav('me', [['me', '🧍 我'], ['time', `⏰ 时间安排${S.flags.timeSet ? '' : ' ❗'}`]], `⚡ 精力还剩 ${Math.round(S.energy)}`); }
function timePage(){
  const t = TD || (TD = { ...S.time });
  const focusKeys = [...Object.keys(ATTRS).filter(k => ['math', 'comm', 'create', 'lead', 'fin'].includes(k)), ...Object.keys(FIELDS).filter(f => !FIELDS[f].noStudy)];
  const sl = (k, label, tip, max = 30) => `<label>${label}</label><input type="range" min="0" max="${max}" value="${t[k] || 0}" oninput="tdSet('${k}', this.value)" aria-label="${label}"><span class="tv" id="tv-${k}">${t[k] || 0} 时</span><small>${tip}</small>`;
  return `<div class="pgb c2"><div class="col"><section class="pn grow"><h3>⏰ 每周的业余时间 <small>保存一次 ⚡${ECOST.time}，之后每季都按这个安排</small>
      ${ib('time', '时间怎么算', '<p>每周清醒时间 112 小时。工作、上课、家务、带孩子、社交圈和通勤是固定的（家务和带孩子的分工在 💞 家庭页改），剩下的由你分配。</p><p>能力越高越难再涨；25 岁以前学得快，45 岁以后慢；精神状态太差时学习效率下降。完全不社交，人脉会慢慢流失。</p>')}</h3>
    <div class="tsl">
      ${sl('study', '📚 自学', '提高你选的一项能力或技能')}
      <label>自学方向</label><select onchange="tdFocus(this.value)" style="grid-column:2 / 4">${focusKeys.map(k => `<option value="${k}" ${t.focus === k ? 'selected' : ''}>${labelOf(k)}（现在 ${Math.round(av(S, k))}）</option>`).join('')}</select>
      ${sl('social', '🤝 社交', '人脉、沟通和心情；恋爱时社交越多，亲密度涨得越快')}
      ${sl('exercise', '🏃 运动', '提高健康，健康决定精力上限')}
      ${kidsHome().length ? sl('tutor', '📖 陪孩子学习', '孩子的成长环境更好（每小时的效果约是日常照顾的 1.5 倍）', 20) : ''}
    </div>
    ${S.job ? `<label class="jr-info" style="display:block;margin-top:8px"><input type="checkbox" ${t.overtime ? 'checked' : ''} onchange="tdOT(this.checked)"> 主动加班（每周 +10 小时）：技能涨得更快、晋升评分 +4、裁员时更安全，但更累</label>` : ''}
    <div class="opt-row" style="margin-top:auto"><button class="btn primary" id="td-save" onclick="tdSave()">保存 ⚡${ECOST.time}</button><button class="btn" onclick="tdReset()">还原</button></div></section></div>
    <div class="col"><section class="pn grow"><h3>📊 这样安排的话</h3><div id="td-fixed">${timeBar(timeBudget(t))}</div><div id="td-prev">${tdPrevHTML(t)}</div></section></div></div>`;
}
// 社交时间换来的机会（时间页用）
function socialLine(h){
  const so = socialOdds(h), need = 0.6 * W_(), rich = investable() >= need;
  if (!so.meet) return `🍻 社交每周 ${h} 小时：太少，基本认识不了新的人`;
  return `🍻 社交每周 ${h} 小时 → 每季 <b>${pc(so.meet)}</b> 认识新熟人 · <b>${pc(so.deal)}</b> 有人拉你入股${rich ? '' : `（手头要有 ${money(need)} 闲钱）`}`;
}
function tdPrevHTML(t){
  const tb = timeBudget(t), f = t.focus, aging = S.age < 30 ? 0 : S.age < 50 ? 0.15 : S.age < 65 ? 0.35 : 0.6;
  const studyG = 0.25 * t.study * room(av(S, f)) * learnRate(f);
  const netG = 0.25 * t.social * room(S.a.net) - 0.4 + ((S.job || (S.school && S.school.active)) ? 0.3 * room(S.a.net) : 0);
  const rp = restPen(tb.rest), hG = 0.3 * t.exercise * room(S.a.health) - aging + (S.innate.body - 50) / 500 + rp.health;
  const restTxt = tb.rest < 8 ? '<b class="neg">休息不到 8 小时，不能这样安排</b>' : tb.rest < 20 ? `<b class="neg">休息太少（不到 20 小时）：每季健康 −${(-rp.health).toFixed(2)}、精神 −${(-rp.mood).toFixed(1)}，精力上限 ${rp.cap}</b>` : tb.rest >= 35 ? '<b class="pos">休息充足：精力上限 +5</b>' : '休息正常';
  const sg = v => (v >= 0 ? '+' : '') + v.toFixed(1);
  return `<div class="living"><div>😴 每周休息 <b>${tb.rest}</b> 小时：${restTxt}</div>
    <div>每季预计：${labelOf(f)} <b>${sg(studyG)}</b> · 人脉 <b>${sg(netG)}</b> · 健康 <b>${sg(hG)}</b></div>
    <div>${socialLine(t.social)}</div></div>`;
}
function tdUpd(){
  const tb = timeBudget(TD), a = document.getElementById('td-fixed'), b = document.getElementById('td-prev'), s = document.getElementById('td-save');
  if (a) a.innerHTML = timeBar(tb); if (b) b.innerHTML = tdPrevHTML(TD); if (s) s.disabled = tb.rest < 8;
}
function tdSet(k, v){ if (!TD) TD = { ...S.time }; TD[k] = +v; const e = document.getElementById('tv-' + k); if (e) e.textContent = v + ' 时'; tdUpd(); }
function tdFocus(v){ if (!TD) TD = { ...S.time }; TD.focus = v; tdUpd(); }
function tdOT(v){ if (!TD) TD = { ...S.time }; TD.overtime = v; tdUpd(); }
function tdReset(){ TD = null; render(); }
function tdSave(){
  const r = setTime(TD || S.time);
  if (!r.ok) return toast('⚠️ ' + r.msg);
  S.flags.timeSet = true; TD = null; toast(`✅ 时间安排好了 · ⚡ −${ECOST.time}`); render();
}
