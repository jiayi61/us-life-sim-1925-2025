// ═══════════════════════════════════════════════════════════════
// v2 第四阶段的页面：个股 · REITs · 比特币 · 季度简报的投资部分
// ═══════════════════════════════════════════════════════════════
Object.assign(LOCK_YEAR, { picks:1970, reit:1972, btc:2010 });
Object.assign(LOCK_NAME, { picks:'📊 个股', reit:'🏢 REITs（房地产信托）', btc:'₿ 比特币' });
Object.assign(LOCK_HINT, { picks:'1970 年（游戏里有逐年数据的公司）', reit:'1972 年（REIT 指数从这一年开始）',
  btc:'2013 年；会编程（编程技能 30+）或财商 75+ 的人，2010 年就能接触到' });

const reitDY = () => tbl(REIT_DY, S.year);
const btcPxTxt = p => p < 1 ? '$' + p.toFixed(2) : p < 100 ? '$' + p.toFixed(1) : '$' + fmt(p);
const btcUnits = u => u < 0.01 ? u.toFixed(4) : u < 10 ? u.toFixed(3) : u < 1000 ? u.toFixed(1) : fmt(u);
const pkCost = () => Object.values(S.pk || {}).reduce((a, x) => a + x.c, 0);
const pkBench = () => Object.values(S.pk || {}).reduce((a, x) => a + x.b, 0);

Object.assign(UNLOCK_TEXT, {
  picks: () => ({ icon:'📊', title:'个股：挑选单只公司的股票', html:`
    <p>游戏里的"股票"一直是一篮子大公司（相当于指数基金）。从现在起，你也可以挑<b>单只公司</b>的股票。1970 年代初，华尔街最流行的说法是"<b>漂亮 50</b>"：IBM、施乐、可口可乐、柯达、宝丽来这些高速成长的好公司，"买了就永远不用卖"，市盈率高达 40–90 倍。</p>
    ${termsBox([
      ['市盈率', '股价 ÷ 公司每股一年的利润。40 倍表示：利润不变的话，要 40 年才能把买入的价钱赚回来；大家愿意出这么高的价，是押注利润会快速增长。'],
      ['国库券', '美国政府几个月就到期的短期借条，几乎没有风险，常被当作"把钱放着不冒险"能得到的回报。']])}
    <p>⚠️ <b>单只股票的风险比大盘大得多</b>：一家公司可能因为一项新技术、一次丑闻、一个错误的决定而一蹶不振，甚至破产归零。</p>
    <p>📊 研究者 Bessembinder（2018）统计了 1926–2016 年约 2.6 万只美国股票：<b>一半以上</b>整个上市期间的回报还不如国库券，全部的财富增长几乎都来自表现最好的约 <b>4%</b>。</p>
    <p>🧭 游戏里的名单是一些有名的公司，后来的命运各不相同。每只股票都附有"现在大家知道的情况"和<b>截至现在</b>的历史数据，不剧透未来。现实中你能挑的有几千只。</p>
    <p>💸 佣金和大盘股票一样（现在约 ${(commission(S.year, S.q) * 100).toFixed(1)}%）。⚡ 每次买卖 ${ECOST.trade} 点精力。</p>` }),
  reit: () => ({ icon:'🏢', title:'REITs：房地产投资信托', html:`
    <p>1960 年国会立法设立了 REIT：公司只要把至少 90% 的应税利润分给股东，就不用交公司所得税。你可以像买股票一样，买下一篮子写字楼、商场、公寓、仓库的一小部分。现在的股息率约 <b>${reitDY().toFixed(1)}%</b>（普通股票约 ${divYield(S.year).toFixed(1)}%）。</p>
    ${termsBox([
      ['REIT 的股息率', `每年分给你的现金 ÷ 现在的价格。现在约 ${reitDY().toFixed(1)}%：$1,000 的 REIT 一年约分到 ${per1k(reitDY())}。法律要求它把大部分利润分掉，所以股息率比普通股票高。`]])}
    <p>💡 和自己买出租房比：不用当房东、找租客、修水管；随时可以卖；一点钱就能分散到几百栋楼。代价是它的价格每天在交易所里波动，经济不好时会和股票一起大跌。</p>
    <p>⚠️ 1970 年代初还有很多专做建筑贷款的 REIT，1973–74 年大量违约。游戏里用的是只持有物业的"权益型 REIT"指数（FTSE Nareit，1972 年起）。</p>
    <p>💸 佣金和股票一样。⚡ 每次买卖 ${ECOST.trade} 点精力。</p>` }),
  etf: () => ({ icon:'🕸️', title:'第一只 ETF（交易所交易基金）', info:true, html:`
    <p>1993 年 1 月，跟踪标普 500 指数的 SPDR（代码 SPY）上市了。它和指数基金一样买下整个市场，但可以像股票一样随时买卖，费用也很低。</p>
    <p>💡 后来 ETF 越来越多：债券、黄金、各个行业、各个国家……到 2020 年代，美国 ETF 的资产超过了 10 万亿美元。</p>
    <p>（游戏里的"股票"一直按大盘计算，相当于你已经在用指数基金了。）</p>` }),
  btc: () => ({ icon:'₿', title:'比特币', html:`
    <p>${btcStory()}</p>
    <p>现在一个比特币约 <b>${btcPxTxt(btcPx())}</b>。${qi(S.year, S.q) < qi(2013, 1) ? '你因为懂编程（或者对金融特别敏感），比大多数人更早听说了它。' : ''}</p>
    <p>⚠️ 比特币<b>没有利息、没有分红、没有利润</b>，价格完全取决于有多少人愿意买。它的波动比股票大得多：一个季度涨几倍、跌一大半都很常见。</p>
    <p>🔐 <b>放在哪里</b>是个大问题：放在交易所最方便，但交易所可能被盗或倒闭；自己保管不怕交易所出事，但私钥丢了就永远拿不回来。</p>
    ${termsBox([
      ['私钥', '一长串只有你知道的密码，谁拿到它谁就能动这些比特币；丢了就再也找不回来。'],
      ['交易所', '替你买卖、保管比特币的公司，像券商，但没有存款保险，被盗或倒闭时钱可能拿不回来。']])}
    <p>💸 现在买卖的手续费约 ${(btcFee() * 100).toFixed(1)}%。⚡ 每次买卖 ${ECOST.trade} 点精力。</p>` }),
  zerocomm: () => ({ icon:'0️⃣', title:'零佣金时代', info:true, html:`
    <p>2019 年 10 月，嘉信理财、德美利、亿创理财等大券商在几天之内相继把网上买卖股票的佣金降到了 <b>0</b>（2013 年成立的罗宾汉 Robinhood 最早主打零佣金）。</p>
    <p>💡 券商改为靠客户现金的利息、把订单卖给做市商（"订单流付费"）等方式赚钱。</p>
    <p>🧭 买卖一次不花钱了，但频繁交易的人往往赚得更少——成本最高的不是佣金，而是追涨杀跌。</p>` }),
  btcetf: () => ({ icon:'📑', title:'现货比特币 ETF', info:true, html:`
    <p>2024 年 1 月，美国证交会批准了第一批现货比特币 ETF（贝莱德、富达等）。现在可以在普通券商账户里买比特币，由大机构托管，不怕交易所倒闭或丢私钥，每年管理费约 0.25%。</p>
    <p>（你可以在资产面板里把比特币的保管方式改成"现货比特币 ETF"。）</p>` }),
});

// ═════════ 资产面板里的三行 ═════════
function invAssetsHTML(){ return Object.values(invAssetBlocks()).join(''); }
function invAssetBlocks(){
  const B = {};
  if (typeof ensureInv !== 'function') return B;
  ensureInv(S);
  const U = S.unlocked, Y = S.year, Q = S.q, c = commission(Y, Q), [py, pq] = prevQ(Y, Q);
  if (U.picks){
    const tot = pickTotal(), cost = pkCost(), bench = pkBench(), n = Object.keys(S.pk).length, avail = pkList().length;
    B.picks = `<div class="asset">
      <div class="a-name" onclick="showPicks()">📊 个股 ${n ? `<small>${n} 只</small>` : ''}</div><div class="a-val">${money(tot)}</div>
      <div class="rate">${n ? `投入 ${money(cost)} · ${tot >= cost ? '赚了' : '亏了'} ${money(Math.abs(tot - cost))}（${pct(cost > 0 ? (tot / cost - 1) * 100 : 0)}）· 同样的钱买大盘现在约 ${money(bench)}`
        : `现在可以挑 ${avail} 家公司的股票。单只股票的涨跌比大盘大得多：可能翻几十倍，也可能归零。`}</div>
      <div class="a-ctl"><button class="btn small" onclick="showPicks()">看个股 ▸</button></div></div>`;
  }
  if (U.reit){
    const st = reitStats(), lr = reitQ(py, pq);
    B.reit = `<div class="asset">
      <div class="a-name" onclick="toast(CONCEPTS['房地产信托（REITs）'].why)">🏢 REITs</div><div class="a-val">${money(S.reit)}</div>
      <div class="rate"><b>股息率约 ${reitDY().toFixed(1)}%</b>${lr != null ? ` · 上一季 ${pct(lr)}` : ''} · 一篮子写字楼、商场、公寓、仓库 · 佣金 ${(c * 100).toFixed(1)}%${st && st.yrs >= 1 ? ` · ${REIT_Y0} 年以来年化 ${pct(st.ann)}，最差的一季 ${pct(st.worst)}（${st.wq}）` : ''}</div>
      <div class="a-ctl">${amtInput('reit')}<button class="chip" onclick="fillAmt('reit', S.cash)">全部现金</button><button class="chip" onclick="fillAmt('reit', ${S.reit})">全部持有</button>
        <button class="btn small" onclick="doInvTrade('reit','buy')">买入</button><button class="btn small" onclick="doInvTrade('reit','sell')">卖出</button></div></div>`;
  }
  if (U.btc){
    const px = btcPx(), u = S.btc / px, lr = btcQ(py, pq), fee = btcFee(), etfOK = qi(Y, Q) >= qi(2024, 1);
    B.btc = `<div class="asset">
      <div class="a-name" onclick="showBtcInfo()">₿ 比特币</div><div class="a-val">${money(S.btc)}${S.btc > 0 ? `<br><small>${btcUnits(u)} 个</small>` : ''}</div>
      <div class="rate">现价约 <b>${btcPxTxt(px)}</b>/个${lr != null ? ` · 上一季 ${pct(lr)}` : ''} · 没有利息和分红，涨跌极大 · ${S.btcCust === 'etf' ? '现货 ETF：买卖免手续费，每年管理费 0.25%' : `买卖手续费约 ${(fee * 100).toFixed(1)}%`}</div>
      <div class="rate">🔐 保管：${Object.keys(BTC_CUST).filter(k => k !== 'etf' || etfOK).map(k => `<button class="chip ${S.btcCust === k ? 'on' : ''}" onclick="doBtcCust('${k}')" title="${esc(BTC_CUST[k].desc)}">${BTC_CUST[k].icon} ${BTC_CUST[k].name}</button>`).join(' ')} <small>${BTC_CUST[S.btcCust].desc} 换方式 ⚡${ECOST.trade}</small></div>
      ${S.claims.length ? `<div class="rate">📜 ${S.claims.map(x => x.what).join('、')}：还在破产程序里，能拿回多少不知道（不计入净资产）</div>` : ''}
      <div class="a-ctl">${amtInput('btc')}<button class="chip" onclick="fillAmt('btc', S.cash)">全部现金</button><button class="chip" onclick="fillAmt('btc', ${S.btc})">全部持有</button>
        <button class="btn small" onclick="doInvTrade('btc','buy')">买入</button><button class="btn small" onclick="doInvTrade('btc','sell')">卖出</button>
        <button class="btn small" onclick="showBtcInfo()">历史</button></div></div>`;
  }
  return B;
}
function doInvTrade(asset, action){
  const el = document.getElementById('amt-' + asset), amt = el ? +el.value : 0;
  const r = asset === 'reit' ? tradeReit(action, amt) : tradeBtc(action, amt);
  toast(r.ok ? `✅ 完成${r.msg ? '（' + r.msg + '）' : ''} · ⚡ −${ECOST.trade}` : '⚠️ ' + r.msg);
  render();
}
function doBtcCust(k){ const r = setBtcCust(k); toast(r.ok ? `🔐 ${r.msg} · ⚡ −${ECOST.trade}` : '⚠️ ' + r.msg); render(); }
function showBtcInfo(){
  const st = btcStats(), px = btcPx();
  openModal(`<h2>₿ 比特币</h2>
    <p>📰 ${btcStory()}</p>
    <p>现价约 <b>${btcPxTxt(px)}</b>/个。${st && st.yrs >= 0.5 ? `从 2010 年 7 月的约 6 美分算起，已经涨了 ${fmt(st.mult)} 倍（年化 ${pct(st.ann)}）；最好的一季 ${pct(st.best)}（${st.bq}），最差的一季 ${pct(st.worst)}（${st.wq}），从高点最大跌幅 ${pct(st.mdd)}。` : ''}</p>
    <h3>🔐 三种保管方式</h3>
    ${Object.keys(BTC_CUST).map(k => `<div class="note">${BTC_CUST[k].icon} <b>${BTC_CUST[k].name}</b>：${BTC_CUST[k].desc}</div>`).join('')}
    <p class="hint">${CONCEPTS['托管风险'].why}</p>
    <p class="hint">数据：2010–2014 年 StatMuse、2015–2025 年 MSB Intel 的季度涨跌（与 CryptoRank 的季末价格核对过）。早期的价格来自很小的交易所，误差较大。</p>
    <button class="btn primary" onclick="closeModal()">关闭</button>`, 'wide', 'btc');
}

// ═════════ 个股 ═════════
function pickCard(k){
  const o = STK[k], h = S.pk[k], st = pkStats(k), [py, pq] = prevQ(S.year, S.q), lq = pkQ(k, py, pq), can = pkAvail(k);
  const since = st ? (st.from >= S.year - 1 ? '上市以来' : `${st.from} 年以来`) : '';
  return `<div class="pk ${h ? 'held' : ''}">
    <div class="pk-h"><span class="pk-ic">${o.icon}</span><b>${o.n}</b> <small>${o.full !== o.n ? esc(o.full) + ' · ' : ''}${o.sec}${o.tag ? ' · ' + o.tag : ''}</small>
      ${h ? `<span class="pk-v">持有 <b>${money(h.v)}</b> <small class="${h.v >= h.c ? 'pos' : 'neg'}">${pct(h.c > 0 ? (h.v / h.c - 1) * 100 : 0)}</small></span>` : ''}</div>
    <div class="pk-story">📰 ${pkStory(k)}</div>
    <div class="pk-st">${st ? `📊 ${since}（${st.yrs.toFixed(st.yrs < 2 ? 1 : 0)} 年）：年化 <b>${pct(st.ann)}</b>，同期大盘 ${pct(st.annM)}${st.r4 != null ? ` · 过去一年 ${pct(st.r4)}（大盘 ${pct(st.m4)}）` : lq != null ? ` · 上一季 ${pct(lq)}` : ''}${st.worst ? ` · 最差的一年 ${pct(st.worst.r)}（${st.worst.y}）` : ''}${st.best ? ` · 最好的一年 ${pct(st.best.r)}（${st.best.y}）` : ''} · 从高点最大跌幅 ${pct(st.mdd)}` : '📊 刚上市，还没有历史数据。'}</div>
    ${h ? `<div class="pk-st">💡 你一共投入 ${money(h.c)}；同样的钱如果买大盘，现在约 ${money(h.b)}</div>` : ''}
    <div class="a-ctl">${amtInput('pk-' + k)}<button class="chip" onclick="fillAmt('pk-${k}', S.cash)">全部现金</button>${h ? `<button class="chip" onclick="fillAmt('pk-${k}', ${h.v})">全部持有</button>` : ''}
      ${can ? `<button class="btn small" onclick="doPick('${k}','buy')">买入</button>` : ''}${h ? `<button class="btn small" onclick="doPick('${k}','sell')">卖出</button>` : ''}</div>
  </div>`;
}
function showPicks(){
  ensureInv(S);
  const held = Object.keys(S.pk), list = pkList(), keys = [...held, ...list.filter(k => !held.includes(k))];
  const tot = pickTotal(), cost = pkCost(), bench = pkBench(), c = commission(S.year, S.q);
  const dead = (S.pkDead || []);
  const html = `<h2>📊 个股 <small>每次买卖 ⚡${ECOST.trade} · 佣金 ${(c * 100).toFixed(1)}%</small></h2>
    ${held.length ? `<div class="note">你持有 ${held.length} 只股票，市值 <b>${money(tot)}</b>，一共投入 ${money(cost)}（${pct(cost > 0 ? (tot / cost - 1) * 100 : 0)}）。同样的钱、同样的时间买大盘，现在约 <b>${money(bench)}</b>。${held.length < 5 ? ' ⚠️ 只有几只股票，一家公司出事就会伤筋动骨。' : ''}</div>`
      : `<p class="hint">游戏里的"股票"是一篮子大公司（大盘）。这里可以挑单只公司：涨得多的可能翻几十倍，跌的也可能归零。年化回报超过大盘的公司，事后看起来都"很明显"——但当时没人知道是哪几家。</p>`}
    ${keys.map(pickCard).join('')}
    ${dead.length ? `<h3>🪦 你持有过、已经破产的公司</h3>${dead.map(d => `<div class="note">${STK[d.k].icon} ${STK[d.k].n}：${d.y} 年${SEASON[d.q]}破产，你投入的 ${money(d.c)} 归零。</div>`).join('')}` : ''}
    <p class="hint">📚 数据：年度回报来自 companiesmarketcap（复权价，大致含分红）、1stock1（只算股价，另加了估计的股息）和伯克希尔致股东信，都是近似值；每个季度的走势是按大盘拆分的近似值，全年数字是真实的。名单是事后挑的有名公司——既有后来的大赢家，也有破产的，现实中你在当时能选的有几千只。</p>
    <button class="btn primary" onclick="closeModal()">关闭</button>`;
  if (modalKind === 'picks') reopen(() => openModal(html, 'wide', 'picks')); else openModal(html, 'wide', 'picks');
}
function doPick(k, action){
  const el = document.getElementById('amt-pk-' + k), amt = el ? +el.value : 0;
  const r = tradePick(k, action, amt);
  toast(r.ok ? `✅ 完成${r.msg ? '（' + r.msg + '）' : ''} · ⚡ −${ECOST.trade}` : '⚠️ ' + r.msg);
  render(); if (r.ok) showPicks();
}

// ═════════ 季度简报、季度报告里的投资部分 ═════════
// 简报的指标格子：解锁了就加上 REITs、比特币上一季的涨跌
function invBriefInds(py, pq, ind){
  if (typeof reitQ !== 'function') return '';
  let s = '';
  const r = S.unlocked.reit && reitQ(py, pq), b = S.unlocked.btc && btcQ(py, pq);
  if (r != null && r !== false) s += ind('🏢 REITs', pct(r), r >= 0 ? 'pos' : 'neg', `${qName(py, pq)}权益型 REITs 指数的总回报（年度数据按季度拆分的近似值）`);
  if (b != null && b !== false) s += ind('₿ 比特币', pct(b), b >= 0 ? 'pos' : 'neg', `${qName(py, pq)}比特币价格的涨跌；现价约 ${btcPxTxt(btcPx())}`);
  return s;
}
// 简报：上一季你的投资赚了多少、和大盘比怎么样
function invBriefLine(){
  const h = S.hist, p = h[h.length - 1], p0 = h[h.length - 2];
  if (!p || !p0 || p.g == null || p.trust) return '';
  const base = Math.max(1, p0.nw);
  const inv = (p0.c ? p0.c.st + p0.c.bd + p0.c.gd + p0.c.ot : 0);
  if (inv < Math.max(100, 0.05 * D[S.year].wage)) return '';
  const pm = prevMarket();
  return `<div class="brief-inv">📌 上一季你的投资${p.g >= 0 ? '赚了' : '亏了'} <b class="${p.g >= 0 ? 'pos' : 'neg'}">${money(Math.abs(p.g))}</b>（约占季初净资产的 ${pct(p.g / base * 100)}${pm ? `；同期大盘 ${pct(pm.stk)}` : ''}）。包括股票、债券、黄金、房价、房租和其他投资。</div>`;
}
// 季度报告：每只持仓这一季的表现
function invReportHTML(rep){
  const iv = rep.inv; if (!iv) return '';
  const rows = [];
  for (const [k, r, d] of iv.pk || []) rows.push([`${STK[k].icon} ${STK[k].n}`, r, d]);
  if (iv.reit) rows.push(['🏢 REITs', iv.reit[0], iv.reit[1]]);
  if (iv.btc) rows.push(['₿ 比特币', iv.btc[0], iv.btc[1]]);
  if (!rows.length) return '';
  return `<h3>📊 你的其他投资这一季</h3><table class="tbl"><tr><th></th><th>涨跌</th><th>赚/亏</th></tr>${rows.map(([n, r, d]) => `<tr><td>${n}</td><td class="${r >= 0 ? 'pos' : 'neg'}">${pct(r)}</td><td class="${d >= 0 ? 'pos' : 'neg'}">${sgn(d)}</td></tr>`).join('')}</table>`;
}
function invMacro(rep){
  if (typeof reitQ !== 'function') return '';
  const Y = rep.Y, Q = rep.Q, r = S.unlocked.reit ? reitQ(Y, Q) : null, b = S.unlocked.btc ? btcQ(Y, Q) : null;
  return (r != null ? `<span>🏢 REITs <b class="${r >= 0 ? 'pos' : 'neg'}">${pct(r)}</b></span>` : '') + (b != null ? `<span>₿ 比特币 <b class="${b >= 0 ? 'pos' : 'neg'}">${pct(b)}</b></span>` : '');
}
