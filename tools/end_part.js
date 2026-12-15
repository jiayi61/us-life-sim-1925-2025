// ═════════ 结局 ═════════
function benchmarks(){
  let sp=1, bd=1, bl=1, cpi=1;
  for (let y=START_YEAR; y<=END_YEAR; y++){ sp*=1+D[y].sp/100; bd*=1+D[y].bond/100; bl*=1+savingsRate(y)/100; cpi*=1+D[y].cpi/100; }
  return { sp, bd, bl, cpi, gold: GOLD_END[END_YEAR]/20.67 };
}
function rankTitle(mult){
  return mult>400 ? '🏆 百年豪门' : mult>120 ? '🥇 家族财富奠基人' : mult>40 ? '🥈 稳健的中产之家' : mult>10 ? '🥉 熬过风暴的普通人家' : '🌧️ 被时代的浪潮拍打';
}
function showEnd(){
  const b = benchmarks();
  const bench = [['📈 股票（一直持有，分红再投）',b.sp],['📜 长期国债',b.bd],['🏦 银行储蓄',b.bl],['🪙 黄金（假设一直能合法持有）',b.gold],['💵 床垫现金',1]];
  const nw = netWorth(), real = nw/S.cpiIdx, mult = real/1500;
  const kn = S.concepts.length + S.predOk;
  const votes = Object.entries(S.votes).filter(([y,v])=>v!=='-');
  const wins = votes.filter(([y,v])=>WINNERS[y]===v).length;
  openModal(`<div class="report end">
    <h1>🎬 1925–2025：一个家族的百年</h1>
    <div class="title-badge">${rankTitle(mult)}</div>
    <p>1925 年，你的曾祖辈带着 $1,500 起步。一百年后，这个家族的净资产是 <b>${money(nw)}</b>。<br>
    这一百年物价涨了约 <b>${fmt(b.cpi)} 倍</b>。扣除通胀后，相当于 1925 年的 <b>${money(real)}</b>，是起点的 <b>${mult.toFixed(1)} 倍</b>。</p>
    ${(S.genLog||[]).length?`<h3>👨‍👩‍👧 三代人</h3><table class="tbl"><tr><th></th><th>接手时</th><th>交出时</th><th>遗产税</th></tr>
      ${S.genLog.map(g=>`<tr><td>${g.label}（${g.from}–${g.to}）</td><td>${money(g.start)}</td><td>${money(g.end)}</td><td>${g.tax?money(g.tax):'—'}</td></tr>`).join('')}</table>`:''}
    <h3>📊 对比：1925 年初把 $1,000 一次性放着不动……</h3>
    <table class="tbl"><tr><th></th><th>2025 年名义</th><th>扣除通胀</th></tr>
      ${bench.map(([n,m])=>`<tr><td>${n}</td><td>${money(1000*m)}</td><td>${money(1000*m/b.cpi)}</td></tr>`).join('')}
    </table>
    <p class="hint">复利的力量：股票年化约 10%，一百年后就是几千倍。代价是中间要熬过 1929–32 年的 -80%、1973–74 年的 -45%、2000–02 年和 2008 年各一次 -50%。床垫里的现金则被通胀吃掉了 90% 以上。</p>
    <h3>🧠 知识</h3>
    <p>解锁知识点 ${S.concepts.length}/${Object.keys(CONCEPTS).length}　·　股市预测 ${S.predOk}/${S.predN} 次正确　·　知识分 <b>${kn}</b></p>
    ${votes.length?`<p>🗳️ 你投了 ${votes.length} 次总统选举，其中 ${wins} 次投给了最终的赢家。</p>`:''}
    <canvas id="end-chart" width="640" height="240"></canvas>
    <button class="btn" onclick="showGlossary()">📘 复习知识图鉴</button>
    <button class="btn primary big" onclick="restart()">🔄 重新开始</button>
  </div>`, 'report');
  drawChart($('#end-chart'), S.history.map(h=>h.year), [
    { data:S.history.map(h=>h.sp*15), color:'#e85d75', label:'股市指数（缩放）' },
    { data:S.history.map(h=>h.real), color:'#2f7de1', label:'家族净资产（1925年美元）' },
  ]);
}

// ═════════ 传承 ═════════
function handOver(){
  const gi = (S.gen||0) + 1, g = GENS[gi], Y = S.year;
  const nw = netWorth(), tax = estateTax(Y, nw);
  S.genLog = S.genLog || [];
  const prev = GENS[gi-1];
  S.genLog.push({ label:prev.label, from:prev.from, to:Y-1, start:S.genStart ?? 1500, end:nw, tax });
  if (tax > 0) payFrom(S, tax);
  S.gen = gi; S.age = Y - g.born; S.married = false; S.flags.car = false;
  S.genStart = nw - tax; S.lastStatus = '刚刚接手家业';
  return { nw, tax, wasMarried: S.married };
}
