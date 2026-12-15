// ═══════════════════════════════════════════════════════════════
// v2 第六阶段的页面：圈子与组织 · 工会 · 私人投资（尽调卡）
// ═══════════════════════════════════════════════════════════════
const occLabel = k => OCC[k] ? `${OCC[k].icon}${OCC[k].name}` : null;
const FX_NAME = { net:'人脉', rep:'声誉', lead:'领导力', fin:'财商', comm:'沟通', mood:'心情' };
const unionLaw = y => y < 1932 ? '老板可以让工人签"黄狗合同"（保证不加入工会），也可以解雇搞工会的人'
  : y < 1935 ? '1932 年《诺里斯—拉瓜迪亚法》禁止了"黄狗合同"，但公司还可以不承认工会'
  : y < 1947 ? '1935 年《瓦格纳法》保障工人组织工会、集体谈判和罢工的权利，公司必须和工会谈'
  : y < 1981 ? '1947 年《塔夫脱—哈特莱法》加了限制：各州可以立"工作权法"（不入会也能在工会企业工作），管理人员不受工会合同保护'
  : y < 2018 ? '1981 年里根解雇了 1 万多名罢工的空中交通管制员，之后企业更敢用"永久替补"对付罢工，罢工越来越少'
  : '2018 年最高法院（Janus 案）规定政府雇员不交会费也能享受工会合同，公共部门工会的收入受到冲击';

Object.assign(UNLOCK_TEXT, {
  orgs: () => ({ icon:'🤝', title:'圈子与组织', life:true, html:`
    <p>认识谁，常常和你会什么一样重要。1973 年劳工统计局的调查发现，约 <b>26%</b> 的人是靠亲友介绍找到工作的；社会学家 Granovetter 发现，很多好机会来自"不太熟的熟人"。</p>
    <p>你现在可以加入各种组织：<b>扶轮社、兄弟会、妇女俱乐部、家长会、投资俱乐部</b>……每个都要花时间和会费，能涨人脉、声誉，求职时有人推荐，有的还会带来<b>投资机会</b>（入股小生意、天使投资）。教会和乡村俱乐部也算在里面。</p>
    <p>📉 Putnam 在《独自打保龄》里发现：1960 年代以后，美国人参加这类组织的比例普遍下降。</p>
    <p>点"人生"里的 <b>🤝 圈子</b> 看看。</p>` }),
  union: () => { const j = S.job; return { icon:'✊', title:'你的岗位有工会', life:true, html:`
    <p>你现在是<b>工会会员</b>。${S.year} 年，${OCC[j.key].name}这一行约 <b>${pc(unionDensity(j.key))}</b> 的岗位有工会；全国约 ${pc(tbl(UNION_ALL, S.year))} 的非农劳动者是工会会员。</p>
    <ul class="help">
      <li>💵 工资比同类非会员高约 <b>${pc(unionPrem(j.key))}</b>（已经算在你的工资里）；要交约 <b>1.5%</b> 的会费。</li>
      <li>🪜 裁员按资历来（"后进先出"）：干满 5 年以后很少被裁，头两年反而最先被裁。</li>
      <li>🪧 工会和公司谈不拢就会罢工：罢工期间没有工资，只有一点罢工补助；谈成了通常能涨薪。</li>
      <li>⚖️ 现在的法律：${unionLaw(S.year)}。</li>
    </ul>` }; },
});

// ═════════ 🤝 圈子与组织 ═════════
function unionHTML(){
  const Y = S.year, j = S.job, all = tbl(UNION_ALL, Y);
  let me;
  if (j && !j.suspended){
    const dens = unionDensity(j.key), o = OCC[j.key];
    if (j.union){
      const yrs = (nowQ() - j.since) / 4;
      me = `你是<b>工会会员</b>（${o.name}这一行约 ${pc(dens)} 的岗位有工会）。工资高约 <b>${pc(unionPrem(j.key))}</b>，会费每年约 <b>${money(unionDues())}</b>。你在这里干了 ${yrs.toFixed(1)} 年：${yrs >= 5 ? '资历够老，裁员很少轮到你' : yrs < 2 ? '资历最浅，裁员时最先轮到你' : '资历一般'}。`;
    } else if (dens > 0.005) me = `你的单位没有工会。${o.name}这一行约 <b>${pc(dens)}</b> 的岗位有工会，工会岗位的工资高约 ${pc(unionPrem(j.key))}——换工作时拿到工会岗位的机会就是这么大。`;
    else me = `${o.name}这一行基本没有工会${j.key === 'farmhand' ? '（农业工人被排除在《瓦格纳法》的保护之外）' : j.key === 'domestic' ? '（家政工被排除在劳动法的保护之外，直到 1974 年才有最低工资）' : ''}。`;
  } else me = '你现在没有工作。工会是跟着岗位走的：拿到有工会的岗位，就自动成为会员。';
  return `<div class="org-card ${j && j.union ? 'on' : ''}"><div class="org-h"><span class="org-ic">✊</span><b>工会</b> <small>全国约 ${pc(all)} 的非农劳动者是会员</small></div>
    <div class="jr-info">${me}</div>
    <div class="jr-info small">⚖️ ${unionLaw(Y)}。</div></div>`;
}
function orgCard(k){
  const isCh = k === 'church' || k === 'club', on = orgOn(k), W = D[S.year].wage;
  let name, icon, cost, fx, desc, data, bad, btn;
  if (isCh){
    const c = CH[k]; name = chName(k); icon = c.icon; bad = chanAvail(k);
    cost = k === 'club' ? `每周约 3 小时 · 年费约 ${money(chanFee('club') * W)}${S.flags.clubPaid ? '' : `，入会费约 ${money(0.5 * W)}`}` : '每周约 3 小时 · 不花钱';
    fx = k === 'club' ? '人脉 ↑↑ · 恋爱渠道' : '人脉 ↑ · 恋爱渠道';
    desc = c.desc; data = k === 'church' ? '1950 年代约一半的美国人每周去教堂，之后逐渐下降（盖洛普）。' : '';
    btn = on ? `<button class="btn small" onclick="doOrgChan('${k}')">退出</button>` : bad ? '' : `<button class="btn small primary" onclick="doOrgChan('${k}')">加入 ⚡${ECOST.circle}</button>`;
  } else {
    const o = ORG[k]; name = o.name; icon = o.icon; bad = S.year < o.from ? `${o.from} 年才有` : orgElig(k);
    cost = `每周约 ${o.hours} 小时 · 年费约 ${money(orgFee(k))}`;
    fx = Object.entries(o.fx).map(([a, v]) => `${FX_NAME[a] || a} ${v >= 0.3 ? '↑↑' : '↑'}`).join(' · ');
    desc = o.desc; data = o.data;
    btn = on ? `<button class="btn small" onclick="doOrg('${k}')">退出</button>` : bad ? '' : `<button class="btn small primary" onclick="doOrg('${k}')">加入 ⚡${ECOST.circle}</button>`;
  }
  const ref = ORG_REF[k], jobs = ref ? ref.occ.map(occLabel).filter(Boolean) : [];
  const deal = { rotary:'常有人找你入股小生意；有时还有对冲基金、"稳赚"基金', frat:'偶尔有弟兄找你入股小生意', church:'偶尔有人找你入股小生意',
    club:'经常有人找你入股小生意、投对冲基金和各种"稳赚"的基金', angels:'定期有创业公司来路演（天使投资）' }[k];
  const since = on && !isCh && S.orgs[k] ? ` <small>${qOf(S.orgs[k].since)[0]} 年加入</small>` : '';
  return `<div class="org-card ${on ? 'on' : bad ? 'locked' : ''}">
    <div class="org-h"><span class="org-ic">${icon}</span><b>${name}</b>${since}<span class="org-st">${on ? '✔ 已加入' : bad ? '🔒' : ''}</span></div>
    <div class="jr-info">${desc}</div>
    <div class="jr-info">⏱️💵 ${cost} · 📈 ${fx}</div>
    ${jobs.length ? `<div class="jr-info">🔎 求职时有人推荐（+${ref.b} 分）：${jobs.join('、')}</div>` : ''}
    ${deal ? `<div class="jr-info">💼 ${deal}</div>` : ''}
    ${data ? `<div class="jr-info small">📚 ${data}</div>` : ''}
    ${bad && !on ? `<div class="jr-bad">🔒 ${bad}</div>` : ''}
    ${btn}</div>`;
}
function accredHTML(){
  const a = accredInfo();
  return `<div class="org-card ${a.ok ? 'on' : ''}"><div class="org-h"><span class="org-ic">🎫</span><b>合格投资人</b><span class="org-st">${a.ok ? '✔ 你够格' : '还不够'}</span></div>
    <div class="jr-info">${a.reg ? `1982 年证交会的 D 条例：净资产 ${money(1e6)} 以上${S.year >= 2011 ? '（不算自住房）' : ''}，或者年收入 ${money(2e5)} 以上${S.year >= 1988 ? `（夫妻合计 ${money(3e5)} 也行）` : ''}。你的净资产${S.year >= 2011 ? '（不算自住房）' : ''}约 <b>${money(a.nw)}</b>，工资约 <b>${money(a.inc)}</b>${S.married ? `，夫妻合计约 ${money(a.joint)}` : ''}。`
      : `1982 年以前没有明确的门槛，私募投资只卖给"能承担风险的有钱人"。游戏里按净资产约 ${money(a.needNW)}（平均年薪的 40 倍）或年收入约 ${money(a.needInc)} 算。你的净资产约 <b>${money(a.nw)}</b>，工资约 <b>${money(a.inc)}</b>。`}</div>
    <div class="jr-info small">📚 对冲基金、创业公司股份这类投资不用在证交会注册、信息很少，所以只卖给合格投资人。这条门槛 40 多年没有随通胀调整：1983 年约 2% 的家庭够格，2022 年约 18%（证交会 2023 年的报告）。</div></div>`;
}
function showOrgs(){
  ensureDeals(S);
  unlockConcept('社会资本');
  const keys = ['church', 'club', ...ORG_ORDER].filter(k => k === 'church' || k === 'club' || S.year >= ORG[k].from - 5);
  const tb = timeBudget();
  const html = `<div class="jobs2">
    <h2>🤝 圈子与组织 <small>${qName(S.year, S.q)}</small></h2>
    <div class="macro-strip"><span>🤝 人脉 <b>${Math.round(S.a.net)}</b></span><span>⭐ 声誉 <b>${Math.round(S.a.rep)}</b></span><span>⏱️ 社交圈和组织每周 <b>${tb.circle}</b> 小时</span><span>💵 会费每年约 <b>${money(circleFees())}</b></span><span>⚡ 剩余 ${Math.round(S.energy)}</span></div>
    <p class="hint">加入一个组织 ⚡${ECOST.circle}，之后每季自动产生效果（人脉、声誉等慢慢上涨），时间和会费也每季扣。求职时，同一个岗位只算最好的一个推荐。1973 年劳工统计局的调查：约 26% 的人靠亲友介绍找到工作，约三分之一是直接上门应聘。</p>
    ${unionHTML()}
    ${keys.map(orgCard).join('')}
    ${S.year >= 1966 ? accredHTML() : ''}
    <button class="btn primary" onclick="closeModal()">关闭</button></div>`;
  if (modalKind === 'orgs') reopen(() => openModal(html, 'wide', 'orgs')); else openModal(html, 'wide', 'orgs');
}
function doOrg(k){ const r = toggleOrg(k); toast(r.ok ? r.msg : '⚠️ ' + r.msg); render(); showOrgs(); }
function doOrgChan(k){ const r = toggleChannel(k); toast(r.ok ? r.msg : '⚠️ ' + r.msg); render(); showOrgs(); }

// ═════════ 💼 私人投资 ═════════
function baseRates(o){
  const W = D[S.year].wage;
  switch (o.type){
    case 'biz': return `<li>劳工统计局追踪新开的企业：约 <b>20%</b> 撑不过第一年，约<b>一半</b>撑不过五年，十年后只剩约<b>三分之一</b>。经济不好（失业率高）时关门的更多。</li>
      <li>研究发现：私人企业主的平均回报<b>并不比买股票指数高</b>，风险却大得多（Moskowitz & Vissing-Jørgensen 2002）。</li>
      <li>入股以后很难中途卖掉：要找到愿意接手的合伙人，一般只能按年利润的约 3.5 倍卖。关门时本钱基本拿不回来（游戏里按 15%）。</li>`;
    case 'angel': return `<li>Wiltbank & Boeker（2007）调查了 500 多位天使投资人的上千笔已退出的投资：平均拿回约 <b>2.6 倍</b>、平均等 3.5 年，但 <b>52%</b> 的项目连本钱都拿不回来，回报主要来自少数几个大成功。</li>
      <li>游戏里的结果分布（问题一般的项目）：归零 50% · 拿回 0.4 倍 10% · 1.8 倍 22% · 5 倍 11% · 13 倍 5.5% · 35 倍 1.5%，平均约 2.2 倍。每多一个问题，归零的机会多约 6 个百分点；花时间深入尽调能少约 8 个百分点（研究发现尽调做得多的投资人结果明显更好）；懂技术的人也能少踩坑。${S.year >= 1998 && S.year <= 2000 ? '<b>现在是互联网泡沫的顶峰</b>，估值高得离谱，投进去的更容易归零。' : ''}</li>
      <li>钱投进去以后拿不出来，要等公司被收购或上市（一般 3–10 年）。在那之前按成本记账。</li>`;
    case 'hedge': return `<li>1966 年《财富》杂志报道了 A.W. 琼斯的"对冲基金"：一边买看好的股票，一边卖空不看好的，五年跑赢了最好的共同基金。之后对冲基金越来越多。</li>
      <li>HFRI 对冲基金指数（近似）：1990 年代平均每年约 18%，2000 年代前期约 8–9%，2008 年约 −19%，之后十几年平均每年约 5%，明显跑输标普 500。</li>
      <li>费用是"2 加 20"：每年收 2% 管理费，再拿走 20% 的盈利。第一年锁定不能赎回，危机时基金还可能暂停赎回。</li>`;
    case 'madoff': {
      const st = histStats('stocks');
      return `<li>这只基金对外公布的业绩：过去十几年<b>每年约 10–11%</b>，几乎每个月都是正收益，从来没有哪年亏过。</li>
      <li>对比：大盘股票${st ? `从 1925 年到现在平均每年约 ${st.ann.toFixed(1)}%，最大跌幅 ${st.mdd.toFixed(0)}%，最差的一个季度 ${st.worst.toFixed(0)}%（${st.wq}）` : '长期平均每年约 10%，但经常一年跌 20% 以上'}。真实的投资，收益不可能这么平稳。</li>
      <li>卖点：很多名人、慈善基金会和欧洲的大银行都投了；不是谁都能进，要熟人引荐。</li>`;
    }
    case 'gstc': return `<li>1928 年全美新成立了 186 家"投资信托"，1929 年又成立了 265 家，几乎每个工作日一家（加尔布雷思《1929 年大崩盘》）。它们发行自己的股票，拿钱去买别的股票，很多还借钱投资。</li>
      <li>投资信托的股价常常比它手里资产的价值高出一大截——大家愿意多付钱，是相信"专家"能赚得更多。</li>
      <li>过去一年股市上涨约 ${pct(yearReturn(S.year - 1, 'stk'))}。现在每股约 <b>$${fmt(o.px)}</b>（发行价 $104）。</li>`;
  }
  return '';
}
function offerHTML(o){
  const T = DEAL_TYPE[o.type], seen = o.flags.filter(f => f.seen);
  return `<div class="deal-card">
    <div class="org-h"><span class="org-ic">${T.icon}</span><b>${o.name}</b><span class="org-st">只在本季有效</span></div>
    <div class="jr-info">🗣️ ${o.src}向你推荐了这个机会（${T.name}）。</div>
    <h4>📊 先看看同类投资的真实情况</h4><ul class="help">${baseRates(o)}</ul>
    <h4>🚩 你看出来的问题 <small>财商 ${Math.round(S.a.fin)}${o.dd ? ' · 已经深入尽调' : ''}</small></h4>
    ${seen.length ? `<ul class="help">${seen.map(f => `<li>⚠️ ${f.txt}</li>`).join('')}</ul>` : '<p class="hint">你没看出什么明显的问题。</p>'}
    ${o.dd ? '<p class="hint">深入调查以后，大部分问题都能被发现（但不保证全部）。</p>' : `<p class="hint">财商越高，越容易看出问题；没看出来不代表没有。深入尽调（查账、打电话、找业内人打听）⚡${DD_COST}，能发现大部分隐藏的问题${o.type === 'angel' ? '，还能降低归零的机会' : ''}。</p>`}
    ${o.type === 'biz' ? `<p>💡 按你的判断，每年能分到投入的约 <b>${pc(o.est)}</b>（误差约 ±${pc(o.noise * 2)}）。</p>` : ''}
    <div class="opt-row">${amtInput('deal')}<button class="btn small" onclick="fillAmt('deal', ${o.min})">最少 ${money(o.min)}</button><button class="btn small" onclick="fillAmt('deal', ${o.sug})">${money(o.sug)}</button>
      <button class="btn small primary" onclick="doInvestDeal()">投资 ⚡${ECOST.trade}</button>
      ${o.dd ? '' : `<button class="btn small" onclick="doDD()">深入尽调 ⚡${DD_COST}</button>`}
      <button class="btn small" onclick="doDeclineDeal()">不投</button></div>
    <p class="hint">可以投 ${money(o.min)}–${money(o.max)}，从现金、储蓄和货币基金里出（现在一共 ${money(payable())}）。</p></div>`;
}
function holdHTML(d){
  const T = DEAL_TYPE[d.type], yrs = (nowQ() - d.t0) / 4, ex = dealExit(d), [y0] = qOf(d.t0);
  let st;
  switch (d.type){
    case 'biz': st = `投了 ${money(d.cost)}，每年约分红 ${pc(d.y)}（经济差时少一些），已经分到 <b>${money(d.paid)}</b>。按成本记账。`; break;
    case 'angel': st = `投了 ${money(d.cost)}，按成本记账。要等公司被收购、上市或倒闭才见分晓。`; break;
    case 'hedge': st = `投了 ${money(d.cost)}，现在净值 <b>${money(d.v)}</b>（${pct((d.v / d.cost - 1) * 100)}）。`; break;
    case 'madoff': st = `投了 ${money(d.inv)}，对账单上现在是 <b>${money(d.v)}</b>（${pct((d.v / d.inv - 1) * 100)}）。每季都在稳稳地涨。`; break;
    case 'gstc': st = `投了 ${money(d.cost)}，现在每股约 $${fmt(gstcPx(nowQ()))}，市值 <b>${money(d.v)}</b>（${pct((d.v / d.cost - 1) * 100)}）。`; break;
  }
  return `<div class="deal-hold"><div>${T.icon} <b>${d.name}</b> <small>${y0} 年起 · 第 ${yrs.toFixed(1)} 年 · ${d.src}介绍</small></div>
    <div class="jr-info">${st}</div>
    ${ex.ok ? `<button class="btn small" onclick="doSellDeal(${d.id})">${ex.how}：约 ${money(ex.v)} ⚡${ECOST.trade}</button>` : `<div class="jr-info small">🔒 ${ex.why}</div>`}</div>`;
}
function showDeals(){
  ensureDeals(S);
  const o = S.dealOffer, log = S.dealLog.slice(-8).reverse();
  const html = `<div class="jobs2">
    <h2>💼 私人投资 <small>${qName(S.year, S.q)}</small></h2>
    <p class="hint">私人投资不在交易所买卖：要靠熟人介绍，信息少、很难中途卖掉，所以更要先看真实的成功率、再看有没有危险信号。加入扶轮社、乡村俱乐部、天使投资人俱乐部，找上门的机会会多很多。</p>
    ${o ? offerHTML(o) : '<p>这一季没有人找你投资。</p>'}
    ${S.deals.length ? `<h3>📂 你持有的</h3>${S.deals.map(holdHTML).join('')}` : ''}
    ${log.length ? `<h3>🗂️ 结束了的</h3><table class="tbl">${log.map(d => `<tr><td>${DEAL_TYPE[d.type].icon} ${d.name} <small>${qOf(d.t0)[0]}–${qOf(d.end)[0]} · ${d.how}</small></td><td>投 ${money(d.type === 'madoff' ? d.inv : d.cost)} → 拿回 <b class="${d.got >= (d.type === 'madoff' ? d.inv : d.cost) ? 'pos' : 'neg'}">${money(d.got)}</b></td></tr>`).join('')}</table>` : ''}
    ${S.year >= 1966 ? accredHTML() : ''}
    <button class="btn primary" onclick="closeModal()">关闭</button></div>`;
  if (modalKind === 'deals') reopen(() => openModal(html, 'wide', 'deals')); else openModal(html, 'wide', 'deals');
}
function doDD(){ const r = ddOffer(); toast(r.ok ? `🔍 ${r.msg} · ⚡ −${DD_COST}` : '⚠️ ' + r.msg); render(); showDeals(); }
function doInvestDeal(){
  const el = document.getElementById('amt-deal'), r = investDeal(el ? el.value : 0);
  toast(r.ok ? `${r.msg} · ⚡ −${ECOST.trade}` : '⚠️ ' + r.msg); render(); showDeals();
}
function doDeclineDeal(){ const r = declineOffer(); toast(r.msg); render(); showDeals(); }
function doSellDeal(id){ const r = sellDeal(id); toast(r.ok ? `${r.msg} · ⚡ −${ECOST.trade}` : '⚠️ ' + r.msg); render(); showDeals(); }

// ═════════ 资产面板、待办、季度报告 ═════════
function dealAssetsHTML(){
  if (typeof ensureDeals !== 'function') return '';
  ensureDeals(S);
  if (!S.deals.length && !S.dealOffer && !S.dealLog.length) return '';
  const v = dealVal(), n = S.deals.length, paid = S.deals.reduce((a, d) => a + d.paid, 0);
  return `<div class="asset">
    <div class="a-name" onclick="showDeals()">💼 私人投资 ${n ? `<small>${n} 笔</small>` : ''}</div><div class="a-val">${money(v)}</div>
    <div class="rate">${n ? `${S.deals.map(d => DEAL_TYPE[d.type].icon + d.name.replace(/^(入股一家|天使轮：一家)/, '')).join('、')}${paid > 0.5 ? ` · 已分到 ${money(paid)}` : ''}。小生意和天使投资按成本记账。` : '没有持有中的私人投资。'}${S.dealOffer ? ` <b>本季有一个新机会。</b>` : ''}</div>
    <div class="a-ctl"><button class="btn small" onclick="showDeals()">看看 ▸</button></div></div>`;
}
function extraTodos(){
  if (typeof ensureDeals !== 'function') return [];
  ensureDeals(S);
  const t = [], o = S.dealOffer;
  if (o) t.push({ icon: DEAL_TYPE[o.type].icon, text:`${o.src}向你推荐了一个投资机会：<b>${o.name}</b>（<b>只在本季有效</b>）。`, btn:'看看', fn:'showDeals()' });
  return t;
}
function dealReportHTML(rep){
  const ds = rep.inv && rep.inv.deals; if (!ds || !ds.length) return '';
  return `<h4 class="sec">💼 私人投资</h4><table class="tbl">${ds.map(([n, r, x]) => `<tr><td>${n}</td><td>${r == null ? `分红 ${money(x)}` : `<b class="${r >= 0 ? 'pos' : 'neg'}">${pct(r)}</b>${x ? `（${sgn(x)}）` : ''}`}</td></tr>`).join('')}</table>`;
}
