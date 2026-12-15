// ═════════ 🔎 市场情报：理财能力决定你看得到什么 ═════════
// 理财能力 40 分以下只看得懂报纸标题；40 分起看得懂数据（过去一年涨跌、离最高点跌了多少、利率、通胀、失业率，都截至上一季）；
// 60 分起会查历史规律（只用已经过去的季度算）；75 分起能听到"圈内风声"：这一季大盘偏涨还是偏跌——不一定准，准确率写明在旁边。
// 风声的准确率（游戏设定）：理财能力 75 分时说对涨跌方向的概率 55%，每多 1 分 +0.6 个百分点；在银行、金融公司上班 +4，
// 有关系好的银行家朋友 +4，最高 75%；这一季如果大涨大跌（±12% 以上）再 +10（最高 85%）——出大事之前，圈里总会先有些动静。
const INTEL_TIER = [
  [0,  '📰 报纸标题',     '报纸标题和身边人的议论'],
  [40, '📊 看得懂数据',   '过去一年股市涨跌、离最高点跌了多少、利率和通胀的变化'],
  [60, '📚 会查历史规律', '历史上类似情形之后一年，股市平均涨跌多少、有多少次是涨的'],
  [75, '🗝️ 圈内风声',    '这一季大盘偏涨还是偏跌的风声（不一定准，会写明准确率）']];
function intelLevel(f){ if (f == null) f = S.a.fin || 0; let l = 0; INTEL_TIER.forEach(([m], i) => { if (f >= m) l = i; }); return l; }
const intelYQ = i => [START_YEAR + Math.floor(i / 4), i % 4 + 1];

// 每个季度的股市总回报 %；截至每个季度开始时（不含这一季）离最高点跌了多少、过去 4 个季度涨跌多少
let INTEL_SER = null;
function intelSer(){
  if (INTEL_SER) return INTEL_SER;
  const R = [], dd = [], r4 = [];
  for (let i = 0; i < QN; i++) R.push(QM(...intelYQ(i)).stk);
  let L = 1, peak = 1;
  for (let i = 0; i < QN; i++){
    dd.push((L / peak - 1) * 100);
    if (i >= 4){ let f = 1; for (let k = i - 4; k < i; k++) f *= 1 + R[k] / 100; r4.push((f - 1) * 100); } else r4.push(null);
    L *= 1 + R[i] / 100; if (L > peak) peak = L;
  }
  return (INTEL_SER = { R, dd, r4 });
}
// 分组：[上限, 说法]
const INTEL_DD = [[-30, '离最高点跌了 30% 以上'], [-15, '离最高点跌了 15%–30%'], [-5, '离最高点跌了 5%–15%'], [Infinity, '离最高点不到 5%']];
const INTEL_R4 = [[-10, '过去一年跌了 10% 以上'], [10, '过去一年涨跌在 ±10% 以内'], [30, '过去一年涨了 10%–30%'], [Infinity, '过去一年涨了 30% 以上']];
const intelBucket = (tb, x) => tb.findIndex(([hi]) => x <= hi);

// 看得懂数据：截至上一季的真实数据（这一季的短期国债利率买的时候就知道）
function intelData(t){
  if (t < 1) return null;
  const s = intelSer();
  let cpi = 1, n = 0;
  for (let i = Math.max(0, t - 4); i < t; i++) if (QCPI[i] != null){ cpi *= 1 + QCPI[i] / 100; n++; }
  const Mn = QM(...intelYQ(t)), Mp = QM(...intelYQ(t - 1)), Ma = t >= 4 ? QM(...intelYQ(t - 4)) : null;
  return { r4: s.r4[t], dd: s.dd[t], rf: Mn.rf * 4, rfA: Ma ? Ma.rf * 4 : null, cpi4: n >= 4 ? (cpi - 1) * 100 : null, un: Mp.un != null ? Mp.un : null };
}

// 历史规律：只用已经过去的季度——"之后一年"的涨跌也必须在这一季之前就已经发生完
function intelBase(t, key){
  const s = intelSer(), tb = key === 'dd' ? INTEL_DD : INTEL_R4, cur = s[key][t];
  if (cur == null) return null;
  const cb = intelBucket(tb, cur);
  let n = 0, sum = 0, up = 0, all = 0, allN = 0;
  for (let j = 4; j + 4 <= t; j++){
    let f = 1; for (let k = j; k < j + 4; k++) f *= 1 + s.R[k] / 100;
    f = (f - 1) * 100; all += f; allN++;
    if (s[key][j] != null && intelBucket(tb, s[key][j]) === cb){ n++; sum += f; if (f > 0) up++; }
  }
  return { label: tb[cb][1], n, avg: n ? sum / n : null, up: n ? up / n : null, allAvg: allN ? all / allN : null, allN };
}

// 报纸标题：谁都看得到（只用已经发生的事）
function intelHeadline(r4, dd){
  if (r4 == null) return '股市的数据还不多，报纸财经版没什么大新闻。';
  if (dd <= -30) return '报纸上满是破产、裁员的消息，身边的人都说再也不碰股票了。';
  if (r4 >= 30) return '报纸上都在讲谁炒股发了财，街坊邻居都在谈股票，好像只会涨不会跌。';
  if (r4 <= -10) return '股市过去一年跌了不少，财经版的口气越来越悲观。';
  if (r4 >= 10) return '股市过去一年涨得不错，财经版的口气很乐观。';
  return '股市过去一年没什么大起大落，财经版没什么大新闻。';
}

// 圈内风声：消息从哪来、有多准
function intelSource(){
  const jk = S.job && !S.job.suspended ? S.job.key : '';
  const bk = S.elite && Object.values(S.elite.contacts || {}).find(c => c && c.role === 'banker' && (c.close || 0) >= 50);
  let bonus = 0, who = '投资圈的朋友';
  if (jk === 'finance' || jk === 'banker'){ bonus += 0.04; who = '交易室里的同事'; }
  if (bk){ bonus += 0.04; who = `银行家朋友${bk.name}`; }
  return { bonus, who };
}
function intelTipP(big){
  const p = 0.55 + Math.max(0, (S.a.fin || 0) - 75) * 0.006 + intelSource().bonus;
  return big ? Math.min(0.85, p + 0.1) : Math.min(0.75, p);
}
// 每季开始时抽好这一季的随机数，这一季里反复打开看到的风声都一样
function intelBegin(){ S.intel = { t: qi(S.year, S.q), u: RNG(), v: RNG() }; }
function intelTip(){
  const t = qi(S.year, S.q), r = intelSer().R[t];
  if (r == null || intelLevel() < 3) return null;
  let u, v;
  if (S.intel && S.intel.t === t){ u = S.intel.u; v = S.intel.v; }
  else { const h = Math.abs(Math.sin((t + 1) * 12.9898) * 43758.5453); u = h % 1; v = (h * 7.31) % 1; }   // 旧存档这一季还没抽过：用固定的伪随机数
  const right = u < intelTipP(Math.abs(r) >= 12), up = (r >= 0) === right, strong = right ? Math.abs(r) >= 8 : v < 0.3;
  return { up, strong, say: up ? (strong ? '很乐观' : '偏乐观') : (strong ? '很悲观' : '偏谨慎'), p: intelTipP(false), pBig: intelTipP(true), who: intelSource().who };
}
