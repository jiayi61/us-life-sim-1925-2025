// ═════════ 🔎 市场情报（界面）：放在资产页股票的上面 ═════════
function intelHTML(){
  if (!S.unlocked || !S.unlocked.stocks || typeof intelSer !== 'function') return '';
  const f = Math.round(S.a.fin || 0), lv = intelLevel(), t = qi(S.year, S.q), nx = INTEL_TIER[lv + 1], s = intelSer(), d = intelData(t);
  let h = `<div class="asset intel"><div class="a-name">🔎 市场情报 <small>理财能力 ${f} · ${INTEL_TIER[lv][1]}</small></div>`;
  h += `<div class="rate">📰 ${intelHeadline(s.r4[t], s.dd[t])}</div>`;
  if (lv >= 1 && d){
    h += `<div class="rate">📊 截至上一季：过去一年股市 ${d.r4 == null ? '—' : `<b class="${d.r4 >= 0 ? 'pos' : 'neg'}">${pct(d.r4)}</b>`}；`
      + (d.dd > -1 ? '现在就在最高点附近' : `比 ${START_YEAR} 年以来的最高点低 <b class="neg">${Math.round(-d.dd)}%</b>`)
      + `；短期利率（3 个月国库券）${d.rf.toFixed(1)}%` + (d.rfA != null ? `（一年前 ${d.rfA.toFixed(1)}%${d.rf - d.rfA >= 0.75 ? '，在加息' : d.rfA - d.rf >= 0.75 ? '，在降息' : ''}）` : '')
      + (d.cpi4 != null ? `；过去一年物价 ${pct(d.cpi4)}` : '') + (d.un != null ? `；失业率 ${d.un.toFixed(1)}%` : '') + '。</div>';
  }
  if (lv >= 2){
    for (const key of ['dd', 'r4']){
      const b = intelBase(t, key); if (!b) continue;
      h += `<div class="rate">📚 ${START_YEAR} 年以来，像现在这样<b>${b.label}</b>的季度有 ${b.n} 个`
        + (b.n ? `：之后一年股市平均 <b class="${b.avg >= 0 ? 'pos' : 'neg'}">${pct(b.avg)}</b>，${Math.round(b.up * 100)}% 的时候是涨的（所有季度平均 ${pct(b.allAvg)}）${b.n < 8 ? '。样本太少，参考价值有限' : ''}。` : '，以前还没出现过。')
        + '</div>';
    }
    h += '<div class="rate"><small>历史规律只说明以前发生过什么，不保证这次一样；相邻季度的"之后一年"互相重叠，真正独立的样本更少。</small></div>';
  }
  if (lv >= 3){
    const tip = intelTip();
    if (tip) h += `<div class="rate">🗝️ ${esc(tip.who)}对这一季的股市<b class="${tip.up ? 'pos' : 'neg'}">${tip.say}</b>。<small>这类风声说对涨跌方向的概率约 ${Math.round(tip.p * 100)}%，大涨大跌（±12% 以上）之前约 ${Math.round(tip.pBig * 100)}%。理财能力越高、在银行或金融公司上班、有关系好的银行家朋友，风声越准（游戏设定）。</small></div>`;
    if (S.year >= 1933) h += '<div class="rate"><small>真实世界里猜大盘非常难：1933 年，经济学家阿尔弗雷德·考尔斯统计了 1928–1932 年几十家专业荐股机构和财经刊物的预测，发现整体上并不比随便猜更准（《股市预测者能预测吗？》）。</small></div>';
  }
  if (nx) h += `<div class="rate">🔒 理财能力到 <b>${nx[0]}</b> 能看到：${nx[2]}。提高办法：学习时把重点放在理财上，做银行、金融、会计类工作，参与投资机会。</div>`;
  return h + '</div>';
}
