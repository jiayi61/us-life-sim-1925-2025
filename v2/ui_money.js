// ═══════════════════════════════════════════════════════════════
// 💰 财富页：上面一排小计；左边资产列表，右边是选中那一项的说明、历史曲线和买卖。
// 历史曲线只画到上一季（今年的利率除外：那是现在就公布了的），财商 40 以上才看得懂、查得到；
// 财商 60 以上再给年化回报、最好和最差的年份、最大跌幅这些统计。
// ═══════════════════════════════════════════════════════════════
const HIST_FIN = 40, HIST_FIN2 = 60;
function moneyPage(){
  const U = S.unlocked, items = [['assets', '💼 资产']];
  if (U.stocks && typeof intelHTML === 'function') items.push(['intel', '🔎 市场情报']);
  items.push(['mgr', '🧑‍💼 谁来管钱']);
  const nav = subnav('money', items, `⚡ 精力还剩 ${Math.round(S.energy)} · 每次买卖 ⚡${ECOST.trade}`);
  const k = SUB.money;
  return `<div class="pg">${nav}${k === 'intel' ? moneyIntel() : k === 'mgr' ? moneyMgr() : moneyAssets()}</div>`;
}
function moneySumHTML(){
  const nw = netWorth(), liq = S.cash + S.savings + S.mmf, invd = S.bonds + S.stocks - S.loan + goldVal() + pickVal() + otherInvVal() + (S.flags.florida || 0);
  const debt = S.debt + mortBal() + stuBal();
  return `<div class="msum">
    <button class="ms big ${nw < 0 ? 'neg' : ''}" onclick="showWealth()" title="点一下看家族财富曲线"><small>💰 净资产 · 📈 看曲线</small><b>${money(nw)}</b></button>
    <div class="ms"><small>💵 现金和存款</small><b>${money(liq)}</b></div>
    <div class="ms"><small>📈 投资</small><b>${money(invd)}</b></div>
    ${S.props.length ? `<div class="ms"><small>🏘️ 房产（扣掉房贷）</small><b>${money(houseVal() - mortBal())}</b></div>` : ''}
    ${debt > 0.5 ? `<div class="ms neg"><small>💸 负债</small><b>${money(debt)}</b></div>` : ''}</div>`;
}
function assetList(){
  const U = S.unlocked, L = [];
  L.push(['g', '💵 现金和存款'], 'cash', 'savings'); if (U.mmf || S.mmf > 0.5) L.push('mmf');
  const inv = [];
  if (U.bonds || S.bonds > 0.5) inv.push('bonds'); if (U.stocks || S.stocks > 0.5) inv.push('stocks'); if (U.gold || S.goldOz > 0) inv.push('gold');
  if (U.reit) inv.push('reit'); if (U.picks) inv.push('picks'); if (U.btc) inv.push('btc');
  if (typeof ensureDeals === 'function'){ ensureDeals(S); if (S.deals.length || S.dealOffer || S.dealLog.length) inv.push('deals'); }
  if (S.flags.florida) inv.push('florida');
  if (inv.length) L.push(['g', '📈 投资'], ...inv);
  if (U.home || U.rental || S.props.length) L.push(['g', '🏘️ 房子'], 'house');
  const dbt = []; if (S.debt > 0.5) dbt.push('debt'); if (S.stu && S.stu.bal > 0.5) dbt.push('stu');
  if (dbt.length) L.push(['g', '💸 欠的钱'], ...dbt);
  if (Object.keys(LOCK_NAME).some(k => !U[k])) L.push('locked');
  return L;
}
function assetInfo(k){
  const Y = S.year, pm = prevMarket();
  switch (k){
    case 'cash': return ['💵', '现金', S.cash, '没有利息'];
    case 'savings': return ['🏦', '银行储蓄', S.savings, `年利率 ${savingsRate(Y).toFixed(1)}%`];
    case 'mmf': return ['🫙', '货币市场基金', S.mmf, `收益约 ${D[Y].bill.toFixed(1)}%`];
    case 'bonds': return ['📜', '国债', S.bonds, `收益率约 ${bondYield(Y).toFixed(1)}%`];
    case 'stocks': return ['📈', '股票（大盘）', S.stocks, S.loan > 0 ? `借款 ${money(S.loan)}` : pm ? `上一季 ${pct(pm.stk)}` : `股息率约 ${divYield(Y).toFixed(1)}%`];
    case 'gold': return ['🪙', '黄金', goldVal(), `${S.goldOz.toFixed(2)} 盎司`];
    case 'reit': return ['🏢', 'REITs', S.reit, typeof reitDY === 'function' ? `股息率约 ${reitDY().toFixed(1)}%` : ''];
    case 'picks': return ['📊', '个股', pickTotal(), `${Object.keys(S.pk || {}).length} 只`];
    case 'btc': return ['₿', '比特币', S.btc, ''];
    case 'deals': return ['💼', '私人投资', dealVal(), `${S.deals.length} 笔${S.dealOffer ? ' · 有新机会' : ''}`];
    case 'florida': return ['🌴', '佛罗里达地皮', S.flags.florida, ''];
    case 'house': return ['🏘️', '房地产', houseVal() - mortBal(), S.props.length ? `${S.props.length} 套 · 已扣房贷` : `一套约 ${money(S.housePx)}`];
    case 'debt': return ['💸', '欠债', -S.debt, `年息 ${Math.round(debtRate(Y) * 100)}%`];
    case 'stu': return ['🎓', '学生贷款', -S.stu.bal, `年利率 ${(S.stu.rate * 100).toFixed(1)}%`];
    case 'locked': return ['🔒', '以后会出现的', null, ''];
  }
  return ['❔', k, 0, ''];
}
function moneyAssets(){
  const L = assetList(), keys = L.filter(x => typeof x === 'string');
  const sel = keys.includes(PICK.asset) ? PICK.asset : 'savings';
  const rows = L.map(x => {
    if (typeof x !== 'string') return `<div class="li-g">${x[1]}</div>`;
    const [i, n, v, sub] = assetInfo(x);
    return liRow(sel === x, `pickIt('asset','${x}')`, i, n, sub, v == null ? '' : money(v), (v != null && v < 0 ? 'neg' : '') + (x === 'locked' ? ' off' : ''));
  }).join('');
  return `${moneySumHTML()}<div class="pgb c12"><section class="pn grow"><div class="pn-b"><div class="lst one">${rows}</div></div></section>
    <section class="pn grow"><div class="pn-b fx">${assetDetail(sel)}</div></section></div>`;
}
// —— 右边：选中的那一项
const adCtl = (k, val, btns) => `<div class="ad-ctl">${amtInput(k)}<button class="chip" onclick="fillAmt('${k}', S.cash)">全部现金</button><button class="chip" onclick="fillAmt('${k}', ${Math.max(0, Math.floor(val))})">全部持有</button>${btns}</div>`;
const adBtn = (k, a, l, cls = '') => `<button class="btn small ${cls}" onclick="doTrade('${k}','${a}')">${l}</button>`;
function adHead(icon, name, val, sub = ''){ return `<div class="ad-top"><h3 style="margin:0">${icon} ${name}</h3><span class="big-v ${val < 0 ? 'neg' : ''}">${money(val)}</span>${sub ? `<small>${sub}</small>` : ''}</div>`; }
function mgrNote(){
  const mi = mgrInfo(); if (!mi) return '';
  return `<div class="note mg">💼 交给了${esc(mi.name)}打理：每年回报 ≈ <b>${Math.round(mi.a * 100)}% × 大盘 ${mi.b >= 0 ? '+' : '−'} ${Math.abs(mi.b).toFixed(1)}%</b> <button class="btn small" onclick="goSub('money','mgr')">改</button> ${ib('mgr-note', '交给别人管钱', '<p class="hint">每季结算时，会把储蓄、国债和股票重新配成管钱的人定的比例，所以你在这里的买卖会被调整回去。想自己管，点"改"。</p>')}</div>`;
}
function assetDetail(k){
  const Y = S.year, Q = S.q, U = S.unlocked, pm = prevMarket();
  const A = ASSETS[k], desc = A && A.desc ? `<div class="ad-desc">${A.desc}</div>` : '';
  switch (k){
    case 'cash': return `${adHead('💵', '现金', S.cash)}<div class="ad-desc">放在手边的钱：<b>没有利息</b>。工资扣掉开销以后的结余自动进这里；现金不够付开销时，会自动动用存款、变卖资产，最后才借债。</div>
      <div class="ad-desc">现金放着不动，物价一涨就"变少"了：${pm ? `上一季物价 ${pct(pm.cpi)}。` : ''}一般留够一个季度的开销（约 ${money(livingAnnual() / 4)}）就够了，其余可以存银行或者投资。</div>`;
    case 'savings': { const r = savingsRate(Y), cap = (Y > 1950 && Y < 1986 && r < D[Y].bill + 1.0) ? '（被 Q 条例封顶）' : '';
      return `${adHead('🏦', '银行储蓄', S.savings)}${desc}
      <div class="ad-rate"><span>📆 <b>年利率 ${r.toFixed(1)}%</b>${cap}</span><span>存 $1,000，一年后多 <b>$${Math.round(r * 10)}</b></span><span>${Y < 1934 ? '⚠️ 没有存款保险，银行可能倒闭' : '🛡️ 有存款保险'}</span></div>
      <div class="ad-desc"><b>年利率</b>就是存一年银行多给你的百分比；每个季度给四分之一，利息自动加进存款里（利滚利）。利率每年随市场变化，存进去的钱随时可以取。</div>
      ${mgrNote()}${histBox('savings')}${adCtl('savings', S.savings, adBtn('savings', 'buy', '存入') + adBtn('savings', 'sell', '取出'))}`; }
    case 'mmf': return `${adHead('🫙', '货币市场基金', S.mmf)}${desc}
      <div class="ad-rate"><span>📆 <b>收益约 ${D[Y].bill.toFixed(1)}%</b>/年</span><span>$1,000 一年约得 <b>$${Math.round(D[Y].bill * 10)}</b></span></div>
      <div class="ad-desc">基金把大家的钱借给政府和大公司几个月（短期国库券、商业票据），收益跟着短期利率每季变；不保本，但几乎不亏。</div>
      ${mgrNote()}${histBox('mmf')}${adCtl('mmf', S.mmf, adBtn('mmf', 'buy', '买入') + adBtn('mmf', 'sell', '卖出'))}`;
    case 'bonds': { const by = bondYield(Y);
      return `${adHead('📜', '美国国债', S.bonds)}${desc}
      <div class="ad-rate"><span>📆 <b>收益率约 ${by.toFixed(1)}%</b>/年</span><span>$1,000 一年约得 <b>$${Math.round(by * 10)}</b> 利息</span></div>
      <div class="ad-desc"><b>收益率</b>：按现在的价格买进、一直拿着，每年大约能得到的利息比例。<b>利率上升时，手里的旧国债价格会下跌</b>（新发的利息更高，旧的就不值钱了）；利率下降时反过来。所以国债的季度回报 = 利息 + 价格涨跌。</div>
      ${mgrNote()}${histBox('bonds')}${adCtl('bonds', S.bonds, adBtn('bonds', 'buy', '买入') + adBtn('bonds', 'sell', '卖出'))}`; }
    case 'stocks': { const dd = marginCallDrop(), ml = maxLeverage(Y), eq = S.stocks - S.loan, dy = divYield(Y), c = commission(Y, Q);
      const e = !mgrInfo() && typeof stockEdge === 'function' ? stockEdge(S.a.fin) : null;
      return `${adHead('📈', '股票（大盘）', S.stocks, S.loan > 0 ? `借款 ${money(S.loan)} · 你的权益 ${money(eq)}` : '')}${desc}
      <div class="ad-rate"><span>💵 <b>股息率约 ${dy.toFixed(1)}%</b></span>${pm ? `<span>上一季 <b class="${pm.stk >= 0 ? 'pos' : 'neg'}">${pct(pm.stk)}</b></span>` : ''}<span>佣金 ${(c * 100).toFixed(1)}%</span></div>
      <div class="ad-desc"><b>股息率</b>：公司每年把一部分利润分给股东，按现在的股价算是 ${dy.toFixed(1)}%——$1,000 的股票一年约分到 $${Math.round(dy * 10)}。股票的回报 = 股息 + 股价涨跌；涨跌每季都不一样，<b>要到季末才知道</b>。<b>佣金</b>：每买或卖 $1,000，付 $${Math.round(c * 1000)} 给券商。</div>
      ${e != null ? `<div class="ad-desc">📈 你自己管：理财能力 ${Math.round(S.a.fin)}，股票部分每年大约比大盘 <b class="${e >= 0 ? 'pos' : 'neg'}">${e >= 0 ? '+' : '−'}${Math.abs(e).toFixed(1)}%</b>（选股、买卖时机和交易成本${U.index ? '；有了指数基金，吃亏的部分减半' : ''}）。80 分才和大盘持平。</div>` : mgrNote()}
      ${U.margin ? `<div class="ad-desc">📞 <b>借钱买股</b>：还能借 <b>${money(Math.max(0, ml * eq - S.loan))}</b>，年利率 ${callRate(Y).toFixed(1)}%${dd != null ? ` · <b class="neg">季度内跌 ${Math.abs(dd).toFixed(0)}% 就会爆仓</b>` : ''} ${ib('margin-info', '借钱买股（保证金交易）', `<p class="hint">最多借你自己那部分（<b>权益</b> = 股票市值 − 借款）的 <b>${ml}</b> 倍，年利率 ${callRate(Y).toFixed(1)}%：借 $1,000 一年付约 $${Math.round(callRate(Y) * 10)} 利息，不管股票涨跌。</p><p class="hint">季度内只要权益跌破持仓市值的 ${Math.round(maintMargin(Y) * 100)}%，券商就会不等你同意、在低点强制卖掉股票还债（<b>爆仓</b>）。${dd != null ? `按现在的借款，股价季度内跌 ${Math.abs(dd).toFixed(0)}% 就会爆仓。` : ''}</p>`)}</div>` : ''}
      ${histBox('stocks')}
      ${adCtl('stocks', S.stocks, adBtn('stocks', 'buy', '买入') + adBtn('stocks', 'sell', '卖出') + (U.margin && ml > 0 ? adBtn('stocks', 'borrow', '借钱买入', 'warn') : '') + (S.loan > 0 ? adBtn('stocks', 'repay', '还借款') : ''))}`; }
    case 'gold': return `${adHead('🪙', '黄金', goldVal(), `${S.goldOz.toFixed(2)} 盎司`)}${desc}
      ${U.gold ? `<div class="ad-rate"><span>现价 <b>$${fmt(goldQ(Y, Q))}</b>/盎司</span><span>没有利息</span><span>金店差价 1%</span></div>
      <div class="ad-desc">黄金不生利息，赚的全是价格变化：通胀高、人心慌的时候往往涨，平时可能十几年不动甚至下跌。</div>${histBox('gold')}
      ${adCtl('gold', goldVal(), adBtn('gold', 'buy', '买入') + adBtn('gold', 'sell', '卖出'))}` : `<div class="ad-desc">${Y <= 1932 ? '金本位：价格固定为 $20.67。' : '偷偷藏着（1933–1974 年私人持有黄金违法）。'}</div>`}`;
    case 'reit': case 'picks': case 'btc': { const B = typeof invAssetBlocks === 'function' ? invAssetBlocks() : {}; return B[k] || ''; }
    case 'deals': return typeof dealAssetsHTML === 'function' ? dealAssetsHTML() : '';
    case 'florida': return `${adHead('🌴', '佛罗里达地皮', S.flags.florida)}<div class="ad-desc">1920 年代佛罗里达地产热的时候买的地。</div>`;
    case 'house': return houseDetail();
    case 'debt': return `${adHead('💸', '欠债', -S.debt)}<div class="ad-desc">年息 <b>${Math.round(debtRate(Y) * 100)}%</b>：欠 $1,000，一年要多还 $${Math.round(debtRate(Y) * 1000)}。手里一有现金就会自动先还债。</div>`;
    case 'stu': return `${adHead('🎓', '学生贷款', -S.stu.bal)}<div class="ad-desc">年利率 ${(S.stu.rate * 100).toFixed(1)}% · ${S.stu.repaying ? `正在还款，还剩约 ${Math.max(1, S.stu.n)} 个季度` : '毕业或退学后开始还，分 10 年还清'}。</div>`;
    case 'locked': { const locked = Object.keys(LOCK_NAME).filter(x => !U[x]), soon = locked.filter(x => !LOCK_YEAR[x] || Y >= LOCK_YEAR[x] - 3), later = locked.length - soon.length;
      return `<h3 style="margin-top:0">🔒 以后会出现的投资方式</h3>${soon.map(x => `<div class="jr-info">${LOCK_NAME[x]}：${LOCK_HINT[x]}</div>`).join('')}${later ? `<div class="jr-info">❔ 还有 ${later} 种要到以后的年代才会出现，到时候会先弹一张卡讲清楚。</div>` : ''}`; }
  }
  return '';
}
function houseDetail(){
  const Y = S.year, U = S.unlocked, mt = mortgageTerms(Y), lim = mortgageLimit(), hp = S.housePx, dr = downRatio(Y), dri = downRatioInvest(Y);
  const ry = rentYield(Y), rRate = (mt.rate + 0.005) * 100, upside = U.rental && (ry - 2) < rRate;
  const info = `<p class="hint">🏦 <b>房贷</b>：银行最多按收入的 ${loanMult(Y)} 倍放贷${lim.pre && S.gender === 'F' ? '（1975 年以前，银行通常只按一半计算女性的收入）' : lim.pre && S.married && lim.sp > 0 ? '（1975 年以前，妻子的收入通常只算一半）' : ''}。今年的条件：${mt.label}。</p>
    ${U.home ? `<p class="hint">🏡 <b>自住</b>：不用再交房租（租房的话每年约 ${money(livingInfo().rentEq)}），改为付房贷；维护费每年约房价的 1%。首付 ${Math.round(dr * 100)}% = ${money(hp * dr)}。</p>` : ''}
    ${U.rental ? `<p class="hint">🏘️ <b>出租</b>：毛租金回报约 ${ry.toFixed(1)}%（一年房租 ÷ 房价），扣掉房产税和维修约 2% 后净回报约 ${(ry - 2).toFixed(1)}%；萧条时会空置、收不上租。贷款买的首付 ${Math.round(dri * 100)}%，利率约 ${rRate.toFixed(1)}%。</p>` : ''}
    <p class="hint">💸 卖房要付约 5% 的中介费。房价长期大致跟着通胀走，但也会大起大落（看下面的曲线）。</p>`;
  return `${adHead('🏘️', '房地产', houseVal() - mortBal(), S.props.length ? `房产 ${money(houseVal())} − 房贷 ${money(mortBal())}` : '')}
    ${S.props.map((p, i) => `<div class="hp-row"><span><b>${p.kind === 'home' ? '🏡 自住房' : '🏘️ 出租房'}</b> <small>${p.bought} 年买入</small> · ${money(p.value)}${p.mort ? ` <small>· 房贷 ${money(p.mort.bal)}（${p.mort.type === 'balloon' ? '气球贷' : '分期'} ${(p.mort.rate * 100).toFixed(1)}%）</small>` : ''}</span>
      ${p.kind === 'rent' && !hasHome() ? `<button class="btn small" onclick="doSwitchUse(${i})">搬进去自住 ⚡${ECOST.move}</button>` : ''}${p.kind === 'home' ? `<button class="btn small" onclick="doSwitchUse(${i})">改成出租 ⚡${ECOST.move}</button>` : ''}<button class="btn small" onclick="doSellHouse(${i})">卖出（−5%）</button></div>`).join('')}
    <div class="ad-rate"><span>一套普通住宅约 <b>${money(hp)}</b></span><span>房贷 ${mt.type === 'balloon' ? '气球贷' : mt.years + ' 年'} <b>${+(mt.rate * 100).toFixed(2)}%</b></span><span>🏦 还能贷 <b>${money(Math.max(0, lim.max))}</b></span>${U.rental ? `<span>出租毛回报 <b>${ry.toFixed(1)}%</b> · 净约 ${(ry - 2).toFixed(1)}%</span>` : ''}</div>
    <div class="ad-desc"><b>首付</b>：买房时自己先付的部分${U.home && !hasHome() ? `（自住 ${Math.round(dr * 100)}% = ${money(hp * dr)}）` : ''}，其余向银行借（房贷），按月连本带息还。${upside ? ' ⚠️ 净租金回报低于贷款利率：贷款买出租房每年要倒贴。' : ''} ${ib('house-info', '买房、出租怎么算', info)}</div>
    ${histBox('house')}
    <div class="ad-ctl">${U.home && !hasHome() ? `<button class="btn small" onclick="doBuyHouse('home','loan')">自住·贷款 ⚡${ECOST.house}</button><button class="btn small" onclick="doBuyHouse('home','cash')">自住·全款 ${money(hp)}</button>` : ''}
      ${U.rental ? `<button class="btn small" onclick="doBuyHouse('rent','loan')">出租·贷款（首付 ${money(hp * dri)}）</button><button class="btn small" onclick="doBuyHouse('rent','cash')">出租·全款</button>` : ''}</div>`;
}
function moneyMgr(){
  const sp = S.married && S.spouse;
  return `<div class="pgb c1">${panel(mgrNote() + moneySec(sp), 'mgr', '交给别人管钱是怎么算的', 'grow')}</div>`;
}
function moneyIntel(){
  return `<div class="pgb c2"><section class="pn grow dark"><div class="pn-b">${intelHTML()}</div></section>
    <section class="pn grow"><h3>📈 股市的历史</h3><div class="pn-b fx">${histBox('stocks')}</div></section></div>`;
}

// ═════════ 历史曲线 ═════════
function histData(kind){
  const Y = S.year, tn = qi(Y, S.q), yrs = (a, b) => { const r = []; for (let y = a; y <= b; y++) r.push(y); return r; };
  const infl = { n:'通胀（物价一年涨了多少）', p: yrs(START_YEAR, Y - 1).map(y => [y, D[y].cpi, `${y} 年`]) };
  const pctF = v => (v < 0 ? '−' : '') + Math.abs(v).toFixed(1) + '%';
  const cum = (f, lab) => { let v = 100; const p = [[START_YEAR, 100, `${START_YEAR} 年初`]]; for (let t = 0; t < tn; t++){ const [y, q] = qOf(t); v *= 1 + f(QM(y, q)) / 100; p.push([y + q / 4, v, `${y} 年${SEASON[q]}末`]); } return { n:lab, p }; };
  switch (kind){
    case 'savings': return { s:[{ n:'储蓄年利率', p: yrs(START_YEAR, Y).map(y => [y, savingsRate(y), `${y} 年`]) }, infl], fmt:pctF, pctAx:1 };
    case 'mmf': return { s:[{ n:'短期利率（货币基金的收益）', p: yrs(START_YEAR, Y).map(y => [y, D[y].bill, `${y} 年`]) }, infl], fmt:pctF, pctAx:1 };
    case 'bonds': return { s:[{ n:'国债收益率', p: yrs(START_YEAR, Y).map(y => [y, bondYield(y), `${y} 年`]) }, infl], fmt:pctF, pctAx:1 };
    case 'stocks': return { s:[cum(m => m.stk, `${START_YEAR} 年初的 $100（股息再投进去）`)], fmt: v => money(v), log:1 };
    case 'house': return { s:[cum(m => m.house, `${START_YEAR} 年初 $100 的房子`)], fmt: v => money(v), log:1 };
    case 'gold': { const p = []; for (let t = 0; t <= tn; t++){ const [y, q] = qOf(t); p.push([y + (q - 1) / 4, goldQ(y, q), `${y} 年${SEASON[q]}初`]); } return { s:[{ n:'金价（美元/盎司）', p }], fmt: v => '$' + fmt(v), log:1 }; }
  }
  return null;
}
function hcStats(kind, H){
  const s = H.s[0].p, Y = S.year, out = [];
  if (kind === 'stocks' || kind === 'house' || kind === 'gold'){
    const a = s[0], b = s[s.length - 1], yrs = b[0] - a[0];
    if (yrs >= 1) out.push(`年化 <b>${pct((Math.pow(b[1] / a[1], 1 / yrs) - 1) * 100)}</b>`);
    let pk = s[0][1], mdd = 0, at = null;
    for (const p of s){ pk = Math.max(pk, p[1]); const d = p[1] / pk - 1; if (d < mdd){ mdd = d; at = p[2]; } }
    if (mdd < -0.005) out.push(`最大跌幅 <b class="neg">${pct(mdd * 100)}</b>（${at}）`);
    if (kind === 'stocks'){
      const byY = {}; for (const p of s.slice(1)){ const y = Math.floor(p[0] - 1e-6); byY[y] = (byY[y] || 1) * 1; }
      const ys = []; for (let y = START_YEAR; y < Y; y++){ let v = 1; for (let q = 1; q <= 4; q++) v *= 1 + QM(y, q).stk / 100; ys.push([y, (v - 1) * 100]); }
      if (ys.length){ const best = ys.reduce((m, x) => x[1] > m[1] ? x : m), worst = ys.reduce((m, x) => x[1] < m[1] ? x : m); out.push(`最好的一年 ${best[0]} <b class="pos">${pct(best[1])}</b>`, `最差的一年 ${worst[0]} <b class="neg">${pct(worst[1])}</b>`); }
    }
  } else {
    const r = H.s[0].p.filter(p => p[0] >= Y - 10 && p[0] < Y), inf = H.s[1].p.filter(p => p[0] >= Y - 10);
    if (r.length && inf.length){ const ar = r.reduce((x, p) => x + p[1], 0) / r.length, ai = inf.reduce((x, p) => x + p[1], 0) / inf.length;
      out.push(`近 ${r.length} 年平均利率 <b>${ar.toFixed(1)}%</b>`, `平均通胀 <b>${ai.toFixed(1)}%</b>`, `扣掉通胀的"实际利率" <b class="${ar - ai >= 0 ? 'pos' : 'neg'}">${(ar - ai).toFixed(1)}%</b>`); }
  }
  return out.length ? `<div class="hc-stats">📚 ${out.join(' · ')}</div>` : '';
}
function histBox(kind){
  const f = Math.round(S.a.fin || 0);
  if (f < HIST_FIN) return `<div class="ad-lock">📈 <b>历史曲线</b>：财商（理财能力）到 <b>${HIST_FIN}</b> 才看得懂、查得到，你现在 ${f}。到 ${HIST_FIN2} 还能看到年化回报、最好和最差的年份、最大跌幅。提高办法：自学时把重点放在理财上，做银行、金融、会计类工作。</div>`;
  const H = histData(kind);
  if (!H || H.s[0].p.length < 2) return `<div class="ad-lock">📈 历史曲线：数据从 ${START_YEAR} 年开始记，要等过完至少一个季度才画得出来。</div>`;
  const note = { savings:'今年的利率现在就知道；通胀画到去年为止。两条线的差就是存款"真正"赚到的。', mmf:'今年的利率现在就知道；通胀画到去年为止。', bonds:'今年的收益率现在就知道；通胀画到去年为止。收益率上升的那些年，手里旧国债的价格在跌。',
    stocks:'画到上一季末。纵轴是对数刻度：同样的高度代表同样的涨幅（翻一倍）。', house:'画到上一季末，只算房价，不含房租。纵轴是对数刻度。', gold:'每季季初的金价。纵轴是对数刻度。' }[kind];
  return `<div class="hc-box"><div class="hc-leg">${H.s.map((s, i) => `<span><i class="l${i}"></i>${s.n}</span>`).join('')}${H.log ? '<span class="hc-x">纵轴是对数刻度</span>' : ''} ${ib('hc-' + kind, '这条曲线怎么看', `<p class="hint">${note}</p>`)}</div>${histSVG('hc-' + kind, H)}
    ${f >= HIST_FIN2 ? hcStats(kind, H) : `<div class="hc-stats"><small>📚 财商到 ${HIST_FIN2} 能看到年化回报、最大跌幅这些统计</small></div>`}</div>`;
}
const HCD = {};
function niceStep(span, n){ const raw = span / n, p = Math.pow(10, Math.floor(Math.log10(raw))), m = raw / p; return (m < 1.5 ? 1 : m < 3 ? 2 : m < 7 ? 5 : 10) * p; }
function axMoney(v){ return v >= 1e6 ? '$' + +(v / 1e6).toFixed(1) + 'M' : v >= 1e3 ? '$' + +(v / 1e3).toFixed(1) + 'k' : '$' + +v.toFixed(v < 10 ? 1 : 0); }
function histSVG(id, H, W = 560, h = 160){
  const L = 46, R = 18, T = 8, B = 20, iw = W - L - R, ih = h - T - B;
  const all = H.s.flatMap(s => s.p), tf = v => H.log ? Math.log10(Math.max(v, 1e-6)) : v;
  let x0 = Math.min(...all.map(p => p[0])), x1 = Math.max(...all.map(p => p[0])); if (x1 - x0 < 1) x1 = x0 + 1;
  let y0 = Math.min(...all.map(p => tf(p[1]))), y1 = Math.max(...all.map(p => tf(p[1])));
  if (!H.log){ y0 = Math.min(0, y0); y1 = Math.max(0, y1); }
  if (y1 - y0 < 1e-9) y1 = y0 + 1;
  const pad = (y1 - y0) * 0.08; y1 += pad; if (H.log || y0 < 0) y0 -= pad;
  const X = x => L + (x - x0) / (x1 - x0) * iw, Yp = v => T + (1 - (tf(v) - y0) / (y1 - y0)) * ih;
  let yt = [];
  if (H.log){
    for (const ms of [[1], [1, 2, 5], [1, 1.5, 2, 3, 5, 7]]){ yt = []; for (let e = Math.floor(y0) - 1; e <= Math.ceil(y1); e++) for (const m of ms){ const v = m * Math.pow(10, e), lv = Math.log10(v); if (lv >= y0 && lv <= y1) yt.push(v); } if (yt.length >= 3) break; }
    if (yt.length > 7) yt = yt.filter((v, i) => i % Math.ceil(yt.length / 6) === 0);
  } else { const st = niceStep(y1 - y0, 4); for (let v = Math.ceil(y0 / st) * st; v <= y1 + 1e-9; v += st) yt.push(+v.toFixed(6)); }
  const xs = [1, 2, 5, 10, 20, 25, 50].find(s => (x1 - x0) / s <= 7) || 50, xt = [];
  for (let x = Math.ceil(x0 / xs) * xs; x <= x1 + 1e-9; x += xs) xt.push(x);
  const yl = v => H.pctAx ? `${+v.toFixed(1)}%` : axMoney(v);
  const lines = H.s.map((s, i) => `<polyline class="s${i}" points="${s.p.map(p => `${X(p[0]).toFixed(1)},${Yp(p[1]).toFixed(1)}`).join(' ')}"/>`).join('');
  HCD[id] = { H, W, h, L, T, iw, ih, x0, x1, X, Yp };
  return `<div class="hc" id="${id}"><svg viewBox="0 0 ${W} ${h}" role="img" aria-label="${esc(H.s.map(s => s.n).join('、'))}的历史曲线">
    ${yt.map(v => `<line class="gl" x1="${L}" x2="${W - R}" y1="${Yp(v).toFixed(1)}" y2="${Yp(v).toFixed(1)}"/><text class="ax" x="${L - 5}" y="${(Yp(v) + 3.5).toFixed(1)}" text-anchor="end">${yl(v)}</text>`).join('')}
    ${!H.log && y0 < 0 ? `<line class="z" x1="${L}" x2="${W - R}" y1="${Yp(0).toFixed(1)}" y2="${Yp(0).toFixed(1)}"/>` : ''}
    ${xt.map(x => `<text class="ax" x="${X(x).toFixed(1)}" y="${h - 5}" text-anchor="middle">${x}</text>`).join('')}
    ${lines}
    <line class="xh" id="${id}-x" y1="${T}" y2="${T + ih}" x1="0" x2="0" style="display:none"/>
    ${H.s.map((s, i) => `<circle class="dot${i}" id="${id}-d${i}" r="4" cx="0" cy="0" style="display:none"/>`).join('')}
    <rect x="${L}" y="${T}" width="${iw}" height="${ih}" fill="transparent" onmousemove="hcMove(event,'${id}')" onmouseleave="hcOut('${id}')"/>
  </svg><div class="hc-tip" id="${id}-t"></div></div>`;
}
function hcNear(p, x){ let b = p[0]; for (const q of p) if (Math.abs(q[0] - x) < Math.abs(b[0] - x)) b = q; return b; }
function hcMove(ev, id){
  const d = HCD[id], box = document.getElementById(id); if (!d || !box) return;
  const svg = box.querySelector('svg'), r = svg.getBoundingClientRect(), k = d.W / r.width;
  const x = d.x0 + ((ev.clientX - r.left) * k - d.L) / d.iw * (d.x1 - d.x0);
  const p0 = hcNear(d.H.s[0].p, x), px = d.X(p0[0]);
  const xl = document.getElementById(id + '-x'); xl.setAttribute('x1', px); xl.setAttribute('x2', px); xl.style.display = '';
  const vals = d.H.s.map((s, i) => { const p = i ? hcNear(s.p, p0[0]) : p0, dot = document.getElementById(`${id}-d${i}`); if (p && Math.abs(p[0] - p0[0]) <= 0.5){ dot.setAttribute('cx', d.X(p[0])); dot.setAttribute('cy', d.Yp(p[1])); dot.style.display = ''; return `${s.n.replace(/（.*）/, '')} <b>${d.H.fmt(p[1])}</b>`; } dot.style.display = 'none'; return ''; }).filter(Boolean);
  const tip = document.getElementById(id + '-t'); tip.innerHTML = `${p0[2]}<br>${vals.join('<br>')}`; tip.style.display = 'block';
  tip.style.left = (px / k) + 'px'; tip.style.top = (d.Yp(p0[1]) / k) + 'px';
}
// 曲线的框（电脑上占满详情里剩下的高度，手机上固定高度）画好以后量一下大小，按实际像素重画一次（字不会被拉变形）
function hcFit(){
  if (typeof document === 'undefined' || typeof document.querySelectorAll !== 'function') return;
  document.querySelectorAll('.fx .hc').forEach(el => {
    const d = HCD[el.id], w = Math.round(el.clientWidth), h = Math.round(el.clientHeight);
    if (!d || !(w >= 120) || !(h >= 60) || (Math.abs(w - d.W) < 2 && Math.abs(h - d.h) < 2)) return;
    el.outerHTML = histSVG(el.id, d.H, w, h);
  });
}
let hcFitT = 0;
if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('resize', () => { clearTimeout(hcFitT); hcFitT = setTimeout(hcFit, 150); });
function hcOut(id){ for (const s of ['-x', '-t', '-d0', '-d1']){ const e = document.getElementById(id + s); if (e) e.style.display = 'none'; } }
