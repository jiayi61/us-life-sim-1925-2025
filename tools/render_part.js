function render(){
  if (!S) return;
  renderTop();
  const Y = Math.min(S.year, END_YEAR), p = D[Y-1], job = JOBS[S.job];
  // 仪表盘
  $('#dash').innerHTML = `
    <h3>📰 经济仪表盘 <small>${Y-1} 年数据</small></h3>
    <div class="ind-grid">
      ${ind('📈 股市回报', pct(p.sp), p.sp>=0?'pos':'neg', '大公司股票一年的总回报（含分红）')}
      ${ind('🛒 通胀率', pct(p.cpi), p.cpi<0?'neg':p.cpi>5?'neg':'', '物价一年变化多少；负数是通缩')}
      ${ind('👷 失业率', p.unemp+'%', p.unemp>10?'neg':'', '想工作但找不到的人占比')}
      ${ind('💲 短期利率', p.bill.toFixed(1)+'%', '', '短期国债利率，反映"钱的价格"')}
    </div>
    <div class="rules">
      ${Y<1972?`<span class="${Y<1933||Y>=1945?'':'off'}">🪙 ${Y<1933?'金本位 ✓':Y<1945?'金本位 ✗':'布雷顿森林体系 ✓'}</span>`:`<span class="off">🪙 美元与黄金脱钩</span>`}
      <span class="${Y>=1934?'':'off'}">🛡️ 存款保险 ${Y>=1934?'✓':'✗'}</span>
      <span>📞 最高借款 ${maxLeverage(Y)}×</span>
      <span>🧾 税率 ${Math.round(taxRate(Y)*100)}%</span>
    </div>
    <canvas id="chart" width="520" height="190"></canvas>`;
  drawChart($('#chart'), S.history.map(h=>h.year), [
    { data:S.history.map(h=>h.sp), color:'#e85d75', label:'股市指数（1925=100）' },
    { data:S.history.map(h=>h.real/15), color:'#2f7de1', label:'你的实际净资产（÷15）' },
  ]);
  // 人生
  const g = GENS[S.gen||0];
  $('#life').innerHTML = `
    <h3>👤 人生 <small>${g.label} · 生于 ${g.born}</small></h3>
    <div class="life-row"><span class="big-icon">${job.icon}</span><div><b>${job.name}</b> · ${S.lastStatus}<br><small>${job.desc}</small></div></div>
    <div class="life-row"><span class="big-icon">${S.married?'💑':'🧍'}</span><div>${S.married?'已婚':'单身'}${S.house?' · 🏡 有房':' · 租房'}${S.flags.car?' · 🚗':''}</div></div>
    <button class="btn small" ${S.jobTried||S.year>END_YEAR?'disabled':''} onclick="showJobs()">🔎 换工作${S.jobTried?'（今年已试过）':''}</button>`;
  // 资产（每项都显示年初就能知道的利率/收益信息）
  const sr = savingsRate(Y), by = bondYield(Y), dy = divYield(Y);
  const per1000 = r => `存 $1,000 一年约得 $${Math.round(r*10)}`;
  const hp = housePriceNow(), mt = mortgageTerms(Y), dr = downRatio(Y);
  const capNote = (Y>1950 && Y<1986 && sr < D[Y].bill+1.0) ? '（被 Q 条例封顶）' : '';
  $('#assets').innerHTML = `
    <h3>💼 资产 <small>点名称看说明</small></h3>
    <div class="asset cash"><div class="a-name">${ASSETS.cash.icon} 现金</div><div class="a-val">${money(S.cash)}</div>
      <div class="rate">利息 0% · 工资结余会自动存进这里</div></div>
    ${arow('savings', S.savings, '存入','取出', `<b>年利率 ${sr.toFixed(1)}%</b>${capNote} · ${per1000(sr)}${Y<1934?' · ⚠️ 没有存款保险':''}`)}
    ${Y>=1972 ? arow('mmf', S.mmf||0, '买入','卖出', `<b>收益约 ${D[Y].bill.toFixed(1)}%</b>（随短期利率浮动）· ${per1000(D[Y].bill)}`) : ''}
    ${arow('bonds', S.bonds, '买入','卖出', `<b>票面利率约 ${by.toFixed(1)}%</b> · 利率上升时债券价格会下跌`)}
    <div class="asset">
      <div class="a-name" onclick="toast(ASSETS.stocks.desc)">${ASSETS.stocks.icon} 股票</div>
      <div class="a-val">${money(S.stocks)}${S.loan>0?`<br><small class="neg">借款 ${money(S.loan)} · 权益 ${money(S.stocks-S.loan)}</small>`:''}</div>
      <div class="rate"><b>股息率约 ${dy.toFixed(1)}%</b> · 去年总回报 ${pct(p.sp)} · 股价涨跌无法预知 · 借钱利率 ${callRate(Y).toFixed(1)}%</div>
      <div class="a-ctl">
        <input id="amt-stocks" type="number" min="0" placeholder="金额"><button class="chip" onclick="fillMax('stocks')">全部现金</button>
        <button class="btn small" onclick="trade('stocks','buy')">买入</button>
        <button class="btn small" onclick="trade('stocks','sell')">卖出</button>
        <button class="btn small warn" onclick="trade('stocks','borrow')" title="借钱买股票">借钱买入</button>
        ${S.loan>0?`<button class="btn small" onclick="trade('stocks','repay')">还款</button>`:''}
      </div>
    </div>
    ${goldLegal(Y) ? arow('gold', goldVal(), '买入','卖出', `${S.goldOz.toFixed(2)} 盎司 × $${fmt(goldPrice(Y))} · 没有利息${Y<1933?' · 官方固定价格':' · 价格自由浮动'}`)
         : `<div class="asset"><div class="a-name">🪙 黄金</div><div class="a-val">${S.goldOz>0?`${S.goldOz.toFixed(1)} 盎司（偷藏）≈ ${money(goldVal())}`:'—'}</div><div class="rate">私人持有黄金违法（1933–1974）</div></div>`}
    <div class="asset">
      <div class="a-name">🏡 房产</div>
      ${S.house ? `<div class="a-val">${money(S.house.value)}${S.mortgage?`<br><small>房贷 ${money(S.mortgage.bal)}（${S.mortgage.type==='balloon'?'气球贷':'分期'} ${(S.mortgage.rate*100).toFixed(1)}%）</small>`:''}</div>
                   <div class="rate">自住省房租（生活开支 -20%），维护费每年约房价的 1%</div>
                   <div class="a-ctl"><button class="btn small" onclick="sellHouse()">卖房（-5%）</button></div>`
                : `<div class="a-val">普通住宅约 ${money(hp)}</div>
                   <div class="rate">房贷：首付 ${Math.round(dr*100)}%，${mt.label}</div>
                   <div class="a-ctl"><button class="btn small" onclick="buyHouse('cash')">全款买</button><button class="btn small" onclick="buyHouse('loan')">贷款买（首付 ${money(hp*dr)}）</button></div>`}
    </div>
    ${S.debt>0?`<div class="asset"><div class="a-name neg">💸 欠债</div><div class="a-val neg">${money(S.debt)}</div><div class="rate">年息 ${Math.round(debtRate(Y)*100)}%，有现金时自动偿还</div></div>`:''}
    ${S.flags.florida?`<div class="asset"><div class="a-name">🌴 佛罗里达地皮</div><div class="a-val">${money(S.flags.florida)}</div></div>`:''}`;
  // 底部
  $('#bottom').innerHTML = S.year>END_YEAR ? '' : `
    <div class="pred">🔮 预测今年股市：
      <button class="chip ${S.pred==='up'?'on':''}" onclick="S.pred=S.pred==='up'?null:'up';render()">📈 涨</button>
      <button class="chip ${S.pred==='down'?'on':''}" onclick="S.pred=S.pred==='down'?null:'down';render()">📉 跌</button>
    </div>
    <button class="btn primary big" onclick="advance()">过完 ${S.year} 年 ▶</button>`;
}
function ind(label, val, cls, tip){ return `<div class="ind" title="${tip}"><div class="ind-l">${label}</div><div class="ind-v ${cls}">${val}</div></div>`; }
function arow(k, val, buy, sell, rate=''){
  return `<div class="asset">
    <div class="a-name" onclick="toast(ASSETS['${k}'].desc)">${ASSETS[k].icon} ${ASSETS[k].name}</div>
    <div class="a-val">${money(val)}</div>
    ${rate?`<div class="rate">${rate}</div>`:''}
    <div class="a-ctl"><input id="amt-${k}" type="number" min="0" placeholder="金额"><button class="chip" onclick="fillMax('${k}')">全部现金</button>
      <button class="btn small" onclick="trade('${k}','buy')">${buy}</button><button class="btn small" onclick="trade('${k}','sell')">${sell}</button></div>
  </div>`;
}

// 对数坐标：100 年里数字相差几万倍；在对数图上，同样的百分比涨跌 = 同样的高度
function drawChart(cv, xs, series){
  if (!cv) return;
  const ctx = cv.getContext('2d'), W=cv.width, H=cv.height, pad={l:46,r:10,t:26,b:22};
  ctx.clearRect(0,0,W,H);
  const all = series.flatMap(s=>s.data).filter(v=>v>0);
  const lo = Math.log10(Math.max(1, Math.min(...all)*0.8)), hi = Math.log10(Math.max(...all)*1.25);
  const x0 = START_YEAR, x1 = Math.min(END_YEAR+1, Math.max(xs[xs.length-1]+10, 1951));
  const X = x => pad.l + (x-x0)/(x1-x0)*(W-pad.l-pad.r);
  const Yv = v => H-pad.b - (Math.log10(Math.max(v,1))-lo)/((hi-lo)||1)*(H-pad.t-pad.b);
  ctx.font='11px sans-serif'; ctx.strokeStyle='#e3e3d3'; ctx.lineWidth=1;
  const step = (x1-x0) > 60 ? 20 : (x1-x0) > 30 ? 10 : 5;
  for (let y=1925; y<=x1; y+=step){ ctx.beginPath(); ctx.moveTo(X(y),pad.t); ctx.lineTo(X(y),H-pad.b); ctx.stroke(); ctx.fillStyle='#888'; ctx.fillText(y, X(y)-12, H-6); }
  for (let e=Math.ceil(lo); e<=hi; e++){
    const yy=Yv(10**e); ctx.beginPath(); ctx.moveTo(pad.l,yy); ctx.lineTo(W-pad.r,yy); ctx.stroke();
    ctx.fillStyle='#999'; ctx.fillText(e>=6?(10**(e-6))+'M':e>=3?(10**(e-3))+'K':String(10**e), 4, yy+4);
  }
  // 危机阴影：大萧条、石油危机、互联网泡沫、金融危机
  ctx.fillStyle='rgba(0,0,0,0.05)';
  [[1929.8,1933],[1973.8,1975],[2000.2,2003],[2007.8,2009.3]].forEach(([a,b])=>{ if (a<x1) ctx.fillRect(X(a),pad.t,X(Math.min(b,x1))-X(a),H-pad.t-pad.b); });
  series.forEach((s,i)=>{
    ctx.strokeStyle=s.color; ctx.lineWidth=2.5; ctx.beginPath();
    s.data.forEach((v,j)=>{ const px=X(xs[j]), py=Yv(v); j?ctx.lineTo(px,py):ctx.moveTo(px,py); }); ctx.stroke();
    ctx.fillStyle=s.color; ctx.fillRect(pad.l+i*190,6,10,10); ctx.fillStyle='#444'; ctx.fillText(s.label, pad.l+14+i*190, 15);
  });
  ctx.fillStyle='#aaa'; ctx.fillText('对数坐标', W-58, 15);
}

