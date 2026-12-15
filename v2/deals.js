// ═══════════════════════════════════════════════════════════════
// v2 第六阶段：圈子与组织（工会、扶轮社、兄弟会、妇女组织、家长会、投资俱乐部、天使投资人）
//             · 私人投资机会（小生意入股、天使投资、对冲基金、麦道夫的"联接基金"、1929 年的投资信托）
// 这里不碰页面（DOM）
// ═══════════════════════════════════════════════════════════════

// ═════════ 合格投资人 ═════════
// 1982 年证交会的 D 条例：净资产 100 万美元以上（2011 年《多德—弗兰克法》起不算自住房），或者年收入 20 万（1988 年起夫妻合计 30 万也行）
// 这条门槛从来没有随通胀调整：1983 年约 2% 的家庭够格，2022 年约 18%（证交会 2023 年的报告）
// 1982 年以前只有"能承担风险的成熟投资者"这类模糊说法，游戏里按很有钱来近似
function accredInfo(){
  const Y = S.year, W = D[Y].wage, home = Y >= 2011 ? Math.max(0, homeEquity()) : 0;
  const nw = netWorth() - home, inc = jobWageAnnual(), joint = annualIncomeEst();
  if (Y >= 1982){
    const okNW = nw >= 1e6, okInc = inc >= 2e5 || (Y >= 1988 && S.married && joint >= 3e5);
    return { ok: okNW || okInc, reg:true, nw, inc, joint, home, okNW, okInc };
  }
  return { ok: nw >= 40 * W || inc >= 8 * W, reg:false, nw, inc, needNW: 40 * W, needInc: 8 * W };
}
// 能拿出来投资的钱（不含房子、黄金、已经在私人投资里的钱）
function investable(){ return S.cash + S.savings + S.mmf + S.bonds + Math.max(0, S.stocks - S.loan) + (typeof invLiquidVal === 'function' ? invLiquidVal() : 0); }
const payable = () => Math.max(0, S.cash) + S.savings + S.mmf;
function dealPay(amt){
  for (const k of ['cash', 'savings', 'mmf']){ const x = Math.min(Math.max(S[k], 0), amt); S[k] -= x; amt -= x; }
  S.cash -= amt;
}

// ═════════ 存档字段 ═════════
function ensureDeals(st = S){
  if (!st) return;
  st.orgs = st.orgs || {};             // 参加的组织：{ key: { since } }
  st.deals = st.deals || [];           // 持有的私人投资
  if (st.dealOffer === undefined) st.dealOffer = null;   // 本季的投资机会（只在本季有效）
  st.dealSeq = st.dealSeq || 0;
  st.dealLog = st.dealLog || [];       // 已经结束的私人投资
  if (st.job && st.job.union === undefined) st.job.union = false;
}
function dealHandover(){ S.orgs = {}; S.dealOffer = null; }

// ═════════ 组织 ═════════
const W_ = () => D[S.year].wage;
const ORG = {
  rotary: { name:'扶轮社 / 狮子会', icon:'⚙️', from:1925, hours:2, fee:0.02, fx:{ net:0.35, rep:0.15 },
    desc:'商人和专业人士的"服务俱乐部"：每周一次午餐会，一起做社区公益。会员按行业分名额，每个行业只收一两个人，所以里面是本地的银行家、律师、医生、店主。',
    data:'扶轮社 1905 年在芝加哥创立，狮子会 1917 年。1987 年最高法院判决（扶轮国际诉杜阿特扶轮社）以后，才开始收女性会员。' },
  frat: { name:'共济会 / 麋鹿会（兄弟会）', icon:'🦌', from:1925, hours:2, fee:0.008, fx:{ net:0.25, rep:0.05, mood:0.2 },
    desc:'有入会仪式、会所和互助基金的兄弟会。会员之间互相照顾生意、介绍工作；早年还有疾病和丧葬互助，相当于最早的保险。',
    data:'1920 年代是兄弟会的黄金时代。共济会在美国的会员 1959 年达到顶峰（约 410 万人），之后一路下降；麋鹿会 1995 年才开始收女性。' },
  jl: { name:'青年联盟（Junior League）', icon:'🎀', from:1925, hours:4, fee:0.012, fx:{ net:0.3, rep:0.2, lead:0.15 },
    desc:'中上层女性的志愿服务组织：办慈善募捐、帮医院和学校做项目。很多女性在这里第一次学会管预算、主持会议、带团队。',
    data:'1901 年在纽约创立，要有会员推荐才能加入。' },
  gfwc: { name:'妇女俱乐部（GFWC）', icon:'🌸', from:1925, hours:2, fee:0.004, fx:{ net:0.2, rep:0.1, comm:0.04 },
    desc:'各地妇女俱乐部的全国联合会：读书会、社区公益，推动建图书馆、公园和儿童福利立法。',
    data:'1890 年成立；20 世纪上半叶会员上百万。' },
  pta: { name:'家长教师协会（PTA）', icon:'🍎', from:1925, hours:1, fee:0.0005, fx:{ net:0.1, rep:0.05 },
    desc:'家长和老师的组织：开会、办募捐、参与学校的事。',
    data:'1897 年成立；1960 年代初会员超过 1,200 万人，之后大幅减少。政治学家 Putnam 在《独自打保龄》里用它说明美国社团生活的衰落。' },
  invclub: { name:'投资俱乐部', icon:'📈', from:1951, hours:1, fee:0.003, fx:{ fin:0.35, net:0.05 },
    desc:'十几个朋友每月各出一点钱，一起研究、投票买股票。能学到很多东西。',
    data:'1951 年全美投资俱乐部协会在底特律成立，1990 年代末最热闹。研究发现俱乐部的平均业绩每年比指数低约 3.8 个百分点，六成跑输大盘（Barber & Odean 2000）——学到的知识比赚到的钱更值钱。' },
  angels: { name:'天使投资人俱乐部', icon:'🚀', from:1980, hours:2, fee:0.01, fx:{ net:0.2 },
    desc:'有钱的个人一起看创业公司路演、凑钱投资。每隔一段时间就会有项目找上门。',
    data:'第一个正式的天使投资人组织 Band of Angels 1994 年在硅谷成立，之前多是熟人之间的私下投资。只收"合格投资人"。' },
};
const ORG_ORDER = ['rotary', 'frat', 'jl', 'gfwc', 'pta', 'invclub', 'angels'];
// 谁能帮你介绍哪些工作（求职时的"熟人推荐"加分；教会、乡村俱乐部在恋爱的渠道里）
const ORG_REF = {
  club:    { b:10, occ:['finance','lawyer','manager','banker','consultant','adman','realtor','architect'] },
  rotary:  { b:8,  occ:['sales','banker','accountant','manager','finance','lawyer','realtor','insurance','adman','consultant','engineer','architect','pharmacist','journalist'] },
  frat:    { b:6,  occ:['worker','sales','postal','police','firefighter','trucker','electrician','realtor','insurance','banker','miner','retail'] },
  jl:      { b:5,  occ:['teacher','nurse','clerk','journalist','adman','realtor','sales'] },
  angels:  { b:5,  occ:['coder','datasci','manager','finance','consultant'] },
  church:  { b:4,  occ:['teacher','nurse','clerk','retail','sales','postal','domestic','restaurant','insurance','realtor'] },
  gfwc:    { b:3,  occ:['teacher','clerk','nurse','journalist','retail'] },
  pta:     { b:3,  occ:['teacher'] },
  invclub: { b:2,  occ:['finance','banker'] },
};
const orgOn = k => k === 'church' || k === 'club' ? !!(S.dating && S.dating.ch[k]) : !!(S.orgs && S.orgs[k]);
const orgName = k => ORG[k] ? ORG[k].name : CH[k] ? CH[k].name : k;
const orgIcon = k => ORG[k] ? ORG[k].icon : CH[k] ? CH[k].icon : '🤝';
// 企业主、经理或专业人士（扶轮社按行业名额邀请的那种人）
function bizPro(){
  const j = S.job;
  if ((S.deals || []).some(d => d.type === 'biz')) return true;
  if (!j || j.suspended) return false;
  if (['doctor','lawyer','dentist','pharmacist','architect','professor'].includes(j.key)) return true;
  if (['accountant','finance','banker','manager','consultant','adman','realtor','insurance','journalist','engineer','scientist','pilot','coder','datasci','sales'].includes(j.key)) return j.level >= 1;
  return j.level >= 2;
}
function orgElig(k){
  const o = ORG[k], Y = S.year; if (!o) return '没有这个组织';
  if (Y < o.from) return `${o.from} 年才有`;
  if (S.mil) return '服役期间参加不了';
  switch (k){
    case 'rotary':
      if (S.gender === 'F' && Y < 1987) return '1987 年以前只收男性（女性可以加入"扶轮社妻子会"之类的附属组织）';
      return bizPro() ? null : '按行业名额邀请：要是企业主、经理或专业人士（多数行业要做到中级以上），或者入股了一门生意';
    case 'frat': return S.gender === 'F' && Y < 1995 ? '只收男性（麋鹿会 1995 年才开始收女性；共济会至今只收男性）' : null;
    case 'jl':
      if (S.gender !== 'F') return '只收女性';
      if (S.age > 40) return '活跃会员一般在 40 岁以下';
      return S.bg === 'work' && netWorth() < 5 * W_() && S.edu < 3 ? '要有会员推荐：多是中上层家庭、读过大学的女性' : null;
    case 'gfwc': return S.gender !== 'F' ? '只收女性' : null;
    case 'pta': return kidsHome().some(k => kidAge(k) >= 5 && kidAge(k) < 18) ? null : '家里要有上学的孩子（5–17 岁）';
    case 'invclub': return S.unlocked.stocks ? null : '先要了解股票';
    case 'angels': return accredInfo().ok ? null : '只收"合格投资人"';
  }
  return null;
}
const orgFee = k => ORG[k].fee * W_();
function orgHours(){ if (S.mil || !S.orgs) return 0; let h = 0; for (const k in S.orgs) if (ORG[k]) h += ORG[k].hours; return h; }
function orgFees(){ let f = 0; for (const k in S.orgs || {}) if (ORG[k]) f += orgFee(k); return f + unionDues(); }
function toggleOrg(k){
  ensureDeals(S);
  const o = ORG[k]; if (!o) return { ok:false, msg:'没有这个组织' };
  if (S.orgs[k]){ delete S.orgs[k]; fitTime(); return { ok:true, msg:`你退出了${o.name}` }; }
  const bad = orgElig(k); if (bad) return { ok:false, msg:bad };
  if (timeBudget().rest - o.hours < 8) return { ok:false, msg:`时间不够：每周要 ${o.hours} 小时，休息会少于 8 小时` };
  if (!spend(ECOST.circle)) return { ok:false, msg:'精力不够了' };
  S.orgs[k] = { since: nowQ() };
  fitTime();
  return { ok:true, msg:`你加入了${o.name}：每周约 ${o.hours} 小时，年费约 ${money(orgFee(k))}` };
}
// 求职时组织带来的熟人推荐（取最好的一个）
function orgRefBonus(key){
  let best = { b:0, src:null };
  for (const k in ORG_REF) if (orgOn(k) && ORG_REF[k].occ.includes(key) && ORG_REF[k].b > best.b) best = { b:ORG_REF[k].b, src:k };
  return best;
}

// ═════════ 工会 ═════════
// 各行业有工会的岗位比例（近似：1983 年以后按劳工统计局，之前按 Troy、Hirsch 等人整理的历史数据和各行业的工会史估计）
const UNION_DENS = {
  worker:     [[1925,0.08],[1933,0.07],[1937,0.22],[1941,0.35],[1945,0.42],[1953,0.42],[1970,0.38],[1980,0.32],[1990,0.21],[2000,0.15],[2010,0.11],[2025,0.08]],
  miner:      [[1925,0.3],[1932,0.15],[1934,0.7],[1945,0.85],[1970,0.75],[1980,0.55],[1990,0.35],[2000,0.15],[2025,0.1]],
  trucker:    [[1925,0.1],[1935,0.2],[1945,0.45],[1955,0.6],[1978,0.6],[1985,0.3],[2000,0.15],[2025,0.12]],
  electrician:[[1925,0.35],[1933,0.25],[1945,0.5],[1970,0.45],[1985,0.3],[2000,0.25],[2025,0.22]],
  postal:     [[1925,0.45],[1962,0.6],[1971,0.85],[2025,0.65]],
  police:     [[1925,0],[1959,0.05],[1970,0.4],[1980,0.55],[2025,0.5]],
  firefighter:[[1925,0.15],[1950,0.35],[1970,0.6],[1980,0.7],[2025,0.65]],
  teacher:    [[1925,0.03],[1960,0.06],[1970,0.4],[1980,0.55],[2000,0.48],[2025,0.4]],
  professor:  [[1925,0],[1970,0.08],[1990,0.18],[2025,0.2]],
  nurse:      [[1925,0],[1946,0.02],[1975,0.12],[2000,0.17],[2025,0.17]],
  operator:   [[1925,0.05],[1937,0.3],[1947,0.55],[1985,0.6],[2000,0.5]],
  stewardess: [[1930,0],[1945,0.2],[1955,0.6],[1980,0.8],[2025,0.75]],
  pilot:      [[1930,0.1],[1935,0.6],[1945,0.85],[1980,0.9],[2025,0.85]],
  journalist: [[1925,0],[1934,0.05],[1950,0.25],[1970,0.25],[2000,0.12],[2025,0.1]],
  clerk:      [[1925,0.02],[1960,0.05],[1980,0.12],[2025,0.07]],
  retail:     [[1925,0.02],[1950,0.08],[1970,0.1],[2000,0.05],[2025,0.04]],
  restaurant: [[1925,0.05],[1950,0.12],[1970,0.06],[2000,0.02],[2025,0.02]],
};
// 全国：工会会员占非农就业的比例（1983 年起劳工统计局；之前为历史估计）
const UNION_ALL = [[1925,0.11],[1933,0.11],[1937,0.22],[1945,0.355],[1954,0.348],[1960,0.31],[1970,0.27],[1983,0.201],[1990,0.161],[2000,0.135],[2010,0.119],[2024,0.099],[2025,0.099]];
// 工会会员比同类非会员高出的工资（Lewis 1963 的历史估计；1970 年代起按 Hirsch & Macpherson 等人的研究，近似）
const UNION_PREM = [[1925,0.15],[1931,0.25],[1933,0.25],[1946,0.06],[1955,0.12],[1975,0.18],[1990,0.15],[2010,0.12],[2025,0.1]];
const UNION_OCCF = { police:0.5, firefighter:0.5, teacher:0.5, postal:0.5, professor:0.4, nurse:0.7, clerk:0.6, miner:1.1, pilot:1.2 };
const unionDensity = (key, y = S.year) => UNION_DENS[key] ? tbl(UNION_DENS[key], y) : 0;
const unionPrem = (key, y = S.year) => tbl(UNION_PREM, y) * (UNION_OCCF[key] ?? 1);
function unionWageMult(st = S){ const j = st.job; return j && j.union ? 1 + unionPrem(j.key, st.year) : 1; }
function unionDues(){ const j = S.job; return j && j.union && !j.suspended ? 0.015 * jobWageAnnual() : 0; }
// 按资历裁员（"后进先出"）：老会员很少被裁，新会员反而最先被裁
function unionLayoffMult(){ const j = S.job; if (!j || !j.union) return 1; const yrs = (nowQ() - j.since) / 4; return yrs >= 5 ? 0.5 : yrs < 2 ? 1.3 : 0.9; }
function drawUnion(key){ return RNG() < unionDensity(key); }
// 大罢工（工会会员这一季被卷进去的概率；loss = 这一季少拿的工资比例，已扣掉工会的罢工补助）
const STRIKES = [
  { y:1934, q:2, p:0.15, occ:['trucker','worker'], loss:0.35, txt:'1934 年罢工潮：明尼阿波利斯的卡车司机、托莱多的汽车零件工人、西海岸的码头工人相继罢工，好几处爆发流血冲突。' },
  { y:1937, q:1, p:0.25, occ:['worker'], loss:0.45, txt:'弗林特静坐罢工：汽车工人占领通用汽车的工厂 44 天，通用最后承认了联合汽车工会（UAW）。' },
  { y:1943, q:2, p:0.4, occ:['miner'], loss:0.3, txt:'约翰·刘易斯领导煤矿工人在战时罢工，罗斯福一度下令政府接管煤矿。' },
  { y:1946, q:1, p:0.35, occ:['worker','electrician'], loss:0.5, txt:'1946 年罢工潮：一年里约 460 万工人罢工，是美国历史上规模最大的一次（通用汽车 113 天、钢铁、电气……）。' },
  { y:1946, q:2, p:0.6, occ:['miner'], loss:0.55, txt:'煤矿工人 59 天大罢工。' },
  { y:1949, q:4, p:0.3, occ:['worker','miner'], loss:0.35, txt:'钢铁工人和煤矿工人罢工。' },
  { y:1952, q:2, p:0.2, occ:['worker'], loss:0.4, txt:'钢铁大罢工：杜鲁门下令政府接管钢厂，被最高法院判定违宪，工人随即罢工 53 天。' },
  { y:1959, q:3, p:0.25, occ:['worker'], loss:0.75, txt:'116 天的钢铁大罢工，最后联邦法院按《塔夫脱—哈特莱法》下令复工。' },
  { y:1968, q:4, p:0.12, occ:['teacher'], loss:0.4, txt:'纽约教师大罢工（1968 年秋，前后约 36 天）。1960 年代末起，教师罢工在各地越来越常见。' },
  { y:1970, q:1, p:0.6, occ:['postal'], loss:0.08, txt:'邮政工人大罢工：约 20 万邮递员非法罢工 8 天，尼克松派军队去送信。之后国会给邮政工人加薪，并让他们有了集体谈判权。' },
  { y:1970, q:4, p:0.15, occ:['worker'], loss:0.6, txt:'通用汽车 67 天大罢工。' },
  { y:1978, q:1, p:0.7, occ:['miner'], loss:0.85, txt:'1977–78 年煤矿工人 110 天大罢工。' },
  { y:1997, q:3, p:0.35, occ:['trucker'], loss:0.15, txt:'UPS 卡车司机大罢工：18.5 万人罢工 15 天，赢得了把兼职工转成全职的承诺。' },
  { y:2018, q:1, p:0.12, occ:['teacher'], loss:0.1, txt:'"为教育穿红衣"：西弗吉尼亚、俄克拉何马、亚利桑那等州的教师接连罢工，要求加薪。' },
  { y:2023, q:4, p:0.15, occ:['worker'], loss:0.3, txt:'联合汽车工会对三大车厂的"站立罢工"（46 天），赢得约 25% 的加薪。' },
];
// 平常年份的地方性罢工（每季的概率；1950–70 年代每年约有一成工会会员卷入罢工，1980 年代以后大幅减少）
const STRIKE_BASE = [[1925,0.012],[1945,0.02],[1955,0.02],[1975,0.018],[1982,0.008],[1990,0.005],[2000,0.003],[2025,0.003]];
function strikeNow(){
  const j = S.job; if (!j || !j.union || j.suspended) return null;
  const big = STRIKES.find(s => s.y === S.year && s.q === S.q && s.occ.includes(j.key));
  if (big && RNG() < big.p) return big;
  if (RNG() < tbl(STRIKE_BASE, S.year)) return { loss:0.25, txt:'工会和公司谈不拢新合同，你们罢工了几个星期。' };
  return null;
}

// ═════════ 组织的季度效果 ═════════
function orgQuarter(M, notes, important, lessons){
  ensureDeals(S);
  for (const k of Object.keys(S.orgs)){
    const bad = orgElig(k);
    if (bad && !(k === 'angels' && S.year >= ORG[k].from)){ delete S.orgs[k]; notes.push(`${ORG[k].icon} 你不再参加${ORG[k].name}（${bad}）。`); continue; }
    for (const [a, v] of Object.entries(ORG[k].fx)) addA(a, a === 'mood' ? v : v * room(av(S, a)));
  }
  fitTime();
  const j = S.job;
  if (!j || !j.union || j.suspended) return;
  // 升为工头、经理以后不再受工会合同保护（1947 年《塔夫脱—哈特莱法》把管理人员排除在外）
  if (j.level >= 2 && S.year >= 1947){ j.union = false; notes.push('✊ 你升为管理人员，不再是工会会员（1947 年起法律规定主管不受工会合同保护）。'); return; }
  const st = strikeNow();
  if (st){
    const lost = st.loss * jobWageAnnual() / 4;
    S.cash -= lost; oneoff('✊ 罢工期间停发的工资', -lost);
    addA('mood', -4);
    let msg = `✊ ${st.txt}你跟着工会罢工，这一季少拿了约 ${money(lost)} 工资（工会发了一点罢工补助）。`;
    if (RNG() < 0.65){ j.pf = clamp(j.pf * 1.03, 0.7, 1.8); msg += '新合同谈下来了：你的工资涨了约 3%。'; }
    else msg += '这次没谈出什么结果。';
    important.push(msg);
    lessons.push('工会与集体谈判');
  }
}

// ═════════ 私人投资：数据 ═════════
const BIZ_NAMES = [
  [1925, ['街角杂货店','加油站','理发店','面包房','洗衣店','小餐馆','五金店','汽车修理铺','电影院']],
  [1946, ['汽车餐厅','自助洗衣房','保龄球馆','电视维修店','加油站','汽车旅馆','冰淇淋店','五金店']],
  [1955, ['麦当劳加盟店','汽车旅馆','保龄球馆','自助洗衣房','加油站','社区超市','肯德基加盟店']],
  [1978, ['录像带出租店','披萨加盟店','健身房','干洗店','电脑店','照片冲印店','便利店']],
  [1995, ['咖啡馆','网店','美甲店','手机店','快餐加盟店','健身房','宠物店']],
  [2010, ['精酿啤酒馆','网店','健身工作室','外卖餐厅','美甲店','咖啡馆','奶茶店']],
];
const bizChain = y => y < 1960 ? '附近马上要开一家 A&P 连锁超市' : y < 2005 ? '附近马上要开一家沃尔玛' : '越来越多的顾客改在亚马逊上买东西';
const BIZ_FLAGS = y => ['店面的租约只剩一年，房东可能大幅涨租', '原来的老板急着脱手，说不清为什么', '账本是手写的，很多现金收入没有记录',
  bizChain(y), '这一带同类的店已经有好几家', '生意主要靠一两个大客户', '找你出钱的人自己没投多少钱'];
const ANGEL_NAMES = [
  [1980, ['个人电脑软件公司','生物科技公司','电脑硬件公司','有线电视频道']],
  [1993, ['互联网公司','电子商务网站','网络设备公司','门户网站']],
  [2001, ['网络软件公司','搜索广告公司','生物科技公司']],
  [2005, ['社交网络','手机应用','网络视频公司','清洁能源公司']],
  [2012, ['软件服务（SaaS）公司','共享经济平台','金融科技公司','网上品牌']],
  [2020, ['人工智能公司','金融科技公司','远程办公软件','电动车配件公司']],
];
const ANGEL_FLAGS = ['创始人以前没在这个行业做过', '估值已经很高，你的钱只买到很小一点', '已经有几家大公司在做同样的东西', '还没有一个付费的客户', '创始团队只有一个人'];
// 天使投资的结果（Wiltbank & Boeker 2007：平均约 2.6 倍，但 52% 的项目连本钱都拿不回来；游戏按"幸存者偏差"打了点折扣）
const ANGEL_M = [0, 0.4, 1.8, 5, 13, 35];
const ANGEL_REST = [0.2, 0.44, 0.22, 0.11, 0.03];       // 不归零时，其余几档的相对比例
const ANGEL_YRS = [[1.5, 4], [2, 5], [3, 6], [4, 8], [5, 9], [6, 10]];   // 多少年后见分晓
// 对冲基金：扣费前、在"一半大盘 + 国库券"之外的超额收益（年率，%；按 HFRI 指数各年代的表现近似）
const HEDGE_ALPHA = [[1966,4],[1989,4],[1990,5],[1999,5],[2000,3],[2007,3],[2008,0],[2025,0]];
const HEDGE_GATE = [qi(2008, 4), qi(2009, 2)];          // 2008 年第四季度到 2009 年第二季度，很多基金暂停赎回
// 麦道夫：联接基金对外公布的季度收益（每年约 10–11%，几乎从不亏损），每季的数字所有投资人都一样
const madoffQ = (y, q) => clamp(2.5 + 0.7 * hashN('madoff' + y + '.' + q), 0.8, 4.2);
const MADOFF_COLLAPSE = qi(2008, 4);
// 受害者拿回钱的时间表（简化）：2024 年 12 月最后一笔，累计拿回约 93.7% 的"净本金"（存进去的钱减去取出来的钱；司法部）
const MADOFF_PAY = [[qi(2012, 1), 0.15, '破产信托人的第一轮分配和联接基金的清算'], [qi(2018, 1), 0.4, '司法部"麦道夫受害者基金"的第一轮赔付'],
  [qi(2020, 1), 0.2, '受害者基金的又一轮赔付'], [qi(2022, 1), 0.1, '受害者基金的又一轮赔付'], [qi(2025, 1), 0.0871, '2024 年 12 月受害者基金的最后一轮赔付']];
const MADOFF_FLAGS = t => ['收益太平稳：十几年里几乎每个月都赚钱，连股市大跌的时候也一样',
  '给这个几十亿美元的基金做审计的，是纽约郊区一家只有三个人的小会计师事务所',
  '钱不在独立的托管银行，而是由麦道夫自己的券商公司保管、自己出对账单',
  '号称用的"价差转换"期权策略，需要的期权数量比整个市场的成交量还多',
  ...(t >= qi(2001, 3) ? ['2001 年 5 月，《巴伦周刊》和对冲基金杂志 MARHedge 先后发文质疑：没人能复制他的收益，他也不肯解释'] : []),
  ...(t >= qi(2006, 1) ? ['有人向证交会举报过：2005 年哈里·马科波罗斯写了一份《世界上最大的对冲基金是个骗局》（没有公开，要深入打听才知道）'] : [])];
// 高盛交易公司：每季季末的股价（按拆股前的一股算）。已知的点：1928 年 12 月发行价 $104、1929 年 2 月 7 日 $222.50、
// 1930 年 1 月约 $82、1932 年年中约 $3.50（加尔布雷思《1929 年大崩盘》、高盛公司史）；其他季度按大盘走势估计
const GSTC_QE = { [qi(1928,4)]:120, [qi(1929,1)]:185, [qi(1929,2)]:165, [qi(1929,3)]:150, [qi(1929,4)]:85, [qi(1930,1)]:82, [qi(1930,2)]:52, [qi(1930,3)]:42,
  [qi(1930,4)]:24, [qi(1931,1)]:26, [qi(1931,2)]:18, [qi(1931,3)]:10, [qi(1931,4)]:6, [qi(1932,1)]:5, [qi(1932,2)]:3.5, [qi(1932,3)]:5, [qi(1932,4)]:4,
  [qi(1933,1)]:3.5, [qi(1933,2)]:6 };
const GSTC_OPEN = qi(1928, 4), GSTC_LAST = qi(1929, 3), GSTC_END = qi(1933, 2);
const gstcPx = t => t <= GSTC_OPEN ? 104 : GSTC_QE[t - 1] ?? 6;      // 某季季初的价格
const eraPick = (tb, y) => { let r = tb[0][1]; for (const [yy, a] of tb) if (y >= yy) r = a; return pick(r); };

const DEAL_TYPE = {
  biz:    { name:'小生意入股', icon:'🏪' },
  angel:  { name:'天使投资', icon:'🚀' },
  hedge:  { name:'对冲基金', icon:'🦔' },
  madoff: { name:'"联接基金"', icon:'💎' },
  gstc:   { name:'投资信托', icon:'🎩' },
};

// ═════════ 本季的投资机会 ═════════
function dealOdds(){
  const t = nowQ(), Y = S.year, W = W_(), inv = investable(), acc = accredInfo().ok, out = [];
  const has = ty => S.deals.some(d => d.type === ty);
  const src = (pairs, dflt) => { const on = pairs.filter(([k]) => orgOn(k)); return on.length ? on[0][1] : dflt; };
  if (t >= GSTC_OPEN && t <= GSTC_LAST && S.unlocked.stocks && inv >= 0.3 * W && !has('gstc'))
    out.push(['gstc', 0.35, '你的股票经纪人']);
  const sch = typeof schoolCircle === 'function' ? schoolCircle() : { n:0 }, so = typeof socialOdds === 'function' ? socialOdds() : { deal:0 };   // 孩子在私立学校：家长圈子里有人拉你入股
  if (inv >= 0.6 * W){
    const p = 0.01 + (orgOn('rotary') ? 0.05 : 0) + (orgOn('frat') ? 0.03 : 0) + (orgOn('church') ? 0.015 : 0) + (orgOn('club') ? 0.03 : 0) + (S.a.net >= 60 ? 0.01 : 0) + (sch.n ? 0.04 : 0) + so.deal;
    out.push(['biz', p, sch.n ? `${sch.kid}学校的一位家长` : src([['rotary','扶轮社的一位会员'],['frat','会里的一位弟兄'],['club','俱乐部的球友'],['church','教会里的熟人']], so.deal ? '朋友聚会上认识的一位老板' : '一个朋友')]);
  }
  if (Y >= 1980 && acc && inv >= 0.5 * W){
    const tech = S.job && ['coder','datasci','engineer','finance','consultant','scientist'].includes(S.job.key);
    const p = 0.01 + (orgOn('angels') ? 0.12 : 0) + (hasCred(S, 'elite') ? 0.015 : 0) + (tech ? 0.02 : 0) + (orgOn('club') ? 0.01 : 0) + (sch.n ? 0.01 : 0);
    out.push(['angel', p, orgOn('angels') ? '天使投资人俱乐部的路演' : tech ? '以前的同事' : sch.n ? `${sch.kid}学校的一位家长（自己开公司的）` : '一位校友']);
  }
  if (Y >= 1966 && acc && inv >= 10 * W && !has('hedge'))
    out.push(['hedge', 0.015 + (orgOn('club') ? 0.04 : 0) + (orgOn('rotary') ? 0.01 : 0), orgOn('club') ? '乡村俱乐部的一位球友（一家对冲基金的合伙人）' : '你的私人银行家']);
  if (t >= qi(1992, 1) && t < MADOFF_COLLAPSE && acc && inv >= 5 * W && !has('madoff'))
    out.push(['madoff', 0.01 + (orgOn('club') ? 0.05 : 0) + (orgOn('rotary') ? 0.01 : 0), orgOn('club') ? '俱乐部里一位很有面子的老会员' : '一位很有名望的慈善家朋友']);
  return out;
}
function dealBegin(important){
  ensureDeals(S);
  S.dealOffer = null;
  if (S.mil || S.dead || S.age < 21) return;
  const opts = dealOdds().sort(() => RNG() - 0.5);
  for (const [type, p, src] of opts) if (RNG() < p){
    S.dealOffer = makeOffer(type, src);
    important.push(`${DEAL_TYPE[type].icon} ${src}向你推荐了一个投资机会：${S.dealOffer.name}。只在本季有效，去"私人投资"里看看。`);
    return;
  }
}
// 看出问题的概率：财商越高越容易看出来；深入尽调以后大多能看出来
const seeP = () => clamp(0.15 + S.a.fin / 110, 0.15, 0.85);
function makeOffer(type, src){
  const Y = S.year, W = W_(), o = { id: ++S.dealSeq, type, src, t: nowQ(), dd:false };
  const flagsOf = (list, p) => list.map(txt => ({ txt, bad: RNG() < p, seen:false })).filter(f => f.bad).map(f => ({ ...f, seen: RNG() < seeP() }));
  switch (type){
    case 'biz': {
      o.name = `入股一家${eraPick(BIZ_NAMES, Y)}`;
      o.flags = flagsOf(BIZ_FLAGS(Y), 0.25);                                     // 平均约 1.75 个问题
      o.y = clamp(0.22 + 0.08 * randn() - 0.025 * (o.flags.length - 1.75), -0.05, 0.45);   // 每年的分红率（相对你投的钱）
      o.hz = Math.pow(1.3, o.flags.length - 1.75);                               // 关门风险的倍数（问题数一般的店 = 1）
      o.noise = 0.08 * (1 - S.a.fin / 130);
      o.est = o.y + o.noise * randn();
      o.min = Math.round(0.3 * W); o.sug = Math.round(W); o.max = Math.round(5 * W);
      break;
    }
    case 'angel': {
      o.name = `天使轮：一家${eraPick(ANGEL_NAMES, Y)}`;
      o.flags = flagsOf(ANGEL_FLAGS, 0.35);
      o.min = Math.round(Math.max(0.4 * W, Y >= 1995 ? 25000 : 0)); o.sug = Math.round(Math.max(0.75 * W, o.min)); o.max = Math.round(3 * W);
      break;
    }
    case 'hedge': {
      const ltcm = Y >= 1994 && Y <= 1997 && RNG() < 0.25;
      o.ltcm = ltcm;
      o.name = ltcm ? '长期资本管理公司（LTCM）' : `一家${pick(['多空股票','宏观','套利','量化'])}对冲基金`;
      o.alpha = tbl(HEDGE_ALPHA, Y) + 3 * randn() + (ltcm ? 6 : 0);
      o.flags = ltcm ? [{ txt:'杠杆超过 25 倍：赚的是很多笔"捡硬币"的小钱，遇到极端行情可能一次亏光', bad:true, seen: RNG() < seeP() * 0.8 }]
                     : flagsOf(['基金经理以前在大银行做交易，自己出来单干才两年', '费率是"2 加 20"：每年收 2% 管理费，再拿走 20% 的盈利', '每年只能赎回一次，要提前 90 天通知'], 0.5);
      o.min = Math.round(10 * W); o.sug = Math.round(15 * W); o.max = Math.round(60 * W);
      break;
    }
    case 'madoff': {
      o.name = '费尔菲尔德哨兵基金（投给伯纳德·麦道夫管理）';
      o.flags = MADOFF_FLAGS(nowQ()).map(txt => ({ txt, bad:true, seen: /马科波罗斯/.test(txt) ? (S.a.fin >= 75 && RNG() < 0.5) : RNG() < seeP() * 0.7 }));
      o.min = Math.round(5 * W); o.sug = Math.round(10 * W); o.max = Math.round(50 * W);
      break;
    }
    case 'gstc': {
      o.name = '高盛交易公司（Goldman Sachs Trading Corporation）';
      o.px = gstcPx(nowQ());
      o.flags = [{ txt: o.t === GSTC_OPEN ? '发行价 $104，而它手里的股票、现金只值约 $100：一上市你就多付了钱' : '股价已经是它手里资产净值的将近两倍', bad:true, seen: RNG() < seeP() },
                 { txt:'公司在用股东的钱买自己的股票，把股价往上托', bad:true, seen: RNG() < seeP() * 0.6 },
                 { txt:'它又借钱成立了好几家"子信托"层层投资：涨的时候赚得多，跌的时候亏得快', bad:true, seen: RNG() < seeP() * 0.6 }];
      o.min = Math.round(0.1 * W); o.sug = Math.round(0.5 * W); o.max = Math.round(20 * W);
      break;
    }
  }
  return o;
}
const DD_COST = 10;
function ddOffer(){
  const o = S.dealOffer; if (!o) return { ok:false, msg:'这个机会已经没了' };
  if (o.dd) return { ok:false, msg:'已经深入调查过了' };
  if (!spend(DD_COST)) return { ok:false, msg:'精力不够了' };
  o.dd = true;
  let n = 0;
  for (const f of o.flags) if (!f.seen && RNG() < (/马科波罗斯/.test(f.txt) ? 0.6 : 0.88)){ f.seen = true; n++; }
  if (o.type === 'biz'){ o.noise /= 2; o.est = o.y + o.noise * randn(); }
  addA('fin', 0.3 * room(S.a.fin));
  return { ok:true, msg: n ? `你花了不少时间翻账本、打电话、找人打听，又发现了 ${n} 个问题` : '你花了不少时间调查，没发现新的问题' };
}
function declineOffer(){ if (S.dealOffer){ S.dealOffer = null; return { ok:true, msg:'你婉拒了' }; } return { ok:false, msg:'没有待定的机会' }; }
// 天使投资的结果分布（问题越多越容易归零；深入尽调、懂行能少踩坑；泡沫年代投进去的更容易归零）
function angelDist(o){
  const nBad = o.flags.length, skill = (S.sk.code || 0) >= 40 || (S.job && ['coder','datasci','engineer','scientist'].includes(S.job.key));
  const bubble = (S.year >= 1998 && S.year <= 2000) || S.year === 2021;
  const p0 = clamp(0.5 + 0.06 * (nBad - 1.75) - (o.dd ? 0.08 : 0) - (skill ? 0.04 : 0) + (bubble ? 0.15 : 0), 0.3, 0.85);
  return [p0, ...ANGEL_REST.map(x => x * (1 - p0))];
}
function investDeal(amt){
  ensureDeals(S);
  const o = S.dealOffer; if (!o) return { ok:false, msg:'这个机会已经没了' };
  amt = Math.round(+amt || 0);
  if (amt < o.min) return { ok:false, msg:`最少要投 ${money(o.min)}` };
  if (amt > o.max) return { ok:false, msg:`最多只能投 ${money(o.max)}` };
  if (payable() < amt) return { ok:false, msg:`现金、储蓄和货币基金一共只有 ${money(payable())}，不够（可以先卖掉一些股票或债券）` };
  if (!spend(ECOST.trade)) return { ok:false, msg:'精力不够了' };
  dealPay(amt);
  const d = { id:o.id, type:o.type, name:o.name, src:o.src, t0:nowQ(), cost:amt, v:amt, paid:0 };
  switch (o.type){
    case 'biz': Object.assign(d, { y:o.y, hz:o.hz }); break;
    case 'angel': {
      const dist = angelDist(o); let r = RNG(), i = 0;
      while (i < dist.length - 1 && r >= dist[i]){ r -= dist[i]; i++; }
      const [a, b] = ANGEL_YRS[i];
      Object.assign(d, { m:ANGEL_M[i], exitQ: nowQ() + Math.round((a + (b - a) * RNG()) * 4) });
      break;
    }
    case 'hedge': Object.assign(d, { alpha:o.alpha, ltcm:!!o.ltcm }); break;
    case 'madoff': Object.assign(d, { inv:amt, out:0, out2:0 }); break;
    case 'gstc': { const c = commission(S.year, S.q); Object.assign(d, { u: amt * (1 - c) / o.px, v: amt * (1 - c) }); break; }
  }
  S.deals.push(d);
  S.dealOffer = null;
  addMark('deal', `${DEAL_TYPE[o.type].name}：${o.name}`.slice(0, 40));
  return { ok:true, msg:`你投了 ${money(amt)}：${o.name}` };
}
// 能不能卖、能卖多少钱
function dealExit(d){
  const t = nowQ();
  switch (d.type){
    case 'biz': { const v = 3.5 * d.cost * Math.max(0, d.y); return v > 0 ? { ok:true, v, how:`按年利润的 3.5 倍把股份卖给其他合伙人` } : { ok:false, why:'生意不赚钱，没人愿意接手' }; }
    case 'angel': return { ok:false, why:'创业公司的股份没有地方卖，要等公司被收购或者上市' };
    case 'hedge':
      if (t < d.t0 + 4) return { ok:false, why:'第一年是锁定期，不能赎回' };
      if (t >= HEDGE_GATE[0] && t <= HEDGE_GATE[1]) return { ok:false, why:'基金暂停赎回（2008 年金融危机期间，很多对冲基金都这样做）' };
      return { ok:true, v:d.v, how:'按净值赎回' };
    case 'madoff':
      if (t >= MADOFF_COLLAPSE) return { ok:false, why:'基金暂停赎回' };
      return { ok:true, v:d.v, how:'按对账单上的净值赎回' };
    case 'gstc': { const c = commission(S.year, S.q); return { ok:true, v:d.v * (1 - c), how:`在交易所卖出（佣金 ${(c * 100).toFixed(1)}%）` }; }
  }
  return { ok:false, why:'' };
}
function sellDeal(id){
  const d = S.deals.find(x => x.id === id); if (!d) return { ok:false, msg:'找不到这笔投资' };
  const ex = dealExit(d); if (!ex.ok) return { ok:false, msg:ex.why };
  if (!spend(ECOST.trade)) return { ok:false, msg:'精力不够了' };
  S.cash += ex.v;
  if (d.type === 'madoff'){ d.out += ex.v; if (nowQ() >= qi(2006, 4)) d.out2 += ex.v; S.dealLog.push({ ...d, end:nowQ(), got:ex.v + d.paid, how:'赎回' }); S.madoffOut = { inv:d.inv, out:d.out, out2:d.out2 }; }
  else S.dealLog.push({ ...d, end:nowQ(), got:ex.v + d.paid, how:'卖出' });
  S.deals = S.deals.filter(x => x !== d);
  return { ok:true, msg:`${ex.how}，拿回 ${money(ex.v)}` };
}
function dealVal(st = S){ let v = 0; for (const d of (st && st.deals) || []) v += d.v; return v; }
// 分家、离婚时按比例分走
function dealTake(need){
  const tot = dealVal(); if (need <= 0 || tot <= 0) return need;
  const f = Math.min(1, need / tot);
  for (const d of S.deals){ d.v *= 1 - f; d.cost *= 1 - f; if (d.u) d.u *= 1 - f; if (d.inv) d.inv *= 1 - f; if (d.out) d.out *= 1 - f; }
  S.deals = S.deals.filter(d => d.cost > 0.5 || d.v > 0.5);
  return need - f * tot;
}

// ═════════ 每季结算 ═════════
function dealQuarter(M, notes, important, lessons){
  ensureDeals(S);
  const t = qi(M.y, M.q), last = [], end = (d, got, how) => { S.dealLog.push({ ...d, end:t, got: got + d.paid, how }); };
  S.deals = S.deals.filter(d => {
    const yrs = (t - d.t0) / 4, v0 = d.v;
    switch (d.type){
      case 'biz': {
        const h = Math.min(0.9, (yrs < 1 ? 0.2 : yrs < 3 ? 0.12 : 0.08) * d.hz * (M.un > 6 ? 1 + (M.un - 6) / 8 : 1));
        if (RNG() < 1 - Math.pow(1 - h, 0.25)){
          const back = 0.15 * d.cost; S.cash += back;
          important.push(`🏚️ 你入股的${d.name.replace('入股一家', '')}关门了（开了约 ${yrs.toFixed(1)} 年）。清算以后只拿回 ${money(back)}；之前一共分到 ${money(d.paid)}。`);
          lessons.push('小企业的存活率'); addMark('biz', `${d.name.replace('入股一家', '')}关门`);
          end(d, back, '关门'); last.push([d.name, -100, 0]); return false;
        }
        const pr = d.cost * d.y / 4 * clamp(1 - (M.un - 5) / 25, 0.5, 1.15);
        S.cash += pr; d.paid += pr; last.push([d.name, null, pr]);
        return true;
      }
      case 'angel': {
        if (t < d.exitQ) return true;
        const got = d.cost * d.m; S.cash += got;
        important.push(d.m === 0 ? `🪦 你投的${d.name.replace('天使轮：一家', '')}没撑下去，钱全部亏光了。天使投资里，这是最常见的结局。`
          : d.m < 1 ? `😐 你投的${d.name.replace('天使轮：一家', '')}被低价卖掉了，你只拿回 ${money(got)}（${d.m} 倍）。`
          : d.m < 5 ? `🙂 你投的${d.name.replace('天使轮：一家', '')}被收购了，你拿回 ${money(got)}（${d.m} 倍，等了约 ${yrs.toFixed(0)} 年）。`
          : `🚀 大成功！你投的${d.name.replace('天使轮：一家', '')}${d.m >= 13 ? '上市了' : '被大公司收购了'}，${money(d.cost)} 变成了 ${money(got)}（${d.m} 倍）。少数几个大成功撑起了整个天使投资行业的回报。`);
        addMark('deal', `天使投资 ${d.m} 倍`);
        end(d, got, '退出'); last.push([d.name, (d.m - 1) * 100, got]); return false;
      }
      case 'hedge': {
        let r;
        if (d.ltcm && t === qi(1998, 3)){
          r = -92;
          important.push('💥 长期资本管理公司在俄罗斯国债违约后的几周里亏掉了九成以上的资本。纽约联储出面召集 14 家银行接管了它，你的份额几乎全没了。');
          lessons.push('杠杆的杠杆'); addMark('crash', 'LTCM 崩溃');
        } else if (d.ltcm && t > qi(1998, 3)){
          r = M.rf * 0.5;                                       // 银行团接管以后只是慢慢清盘
        } else {
          r = 0.5 * M.stk + M.rf + (d.alpha - 2) / 4;          // 一半大盘 + 国库券 + 基金经理的本事 − 2% 管理费
          if (r > 0) r *= 0.8;                                  // 20% 的业绩提成
        }
        d.v *= 1 + r / 100; last.push([d.name, r, d.v - v0]);
        if (d.ltcm && t >= qi(1999, 4)){ S.cash += d.v; important.push(`📬 LTCM 清盘结束，你拿回了最后的 ${money(d.v)}。`); end(d, d.v, '清盘'); return false; }
        return true;
      }
      case 'madoff': {
        if (t < MADOFF_COLLAPSE){ const r = madoffQ(M.y, M.q); d.v *= 1 + r / 100; last.push([d.name, r, d.v - v0]); return true; }
        const net = d.inv - d.out;
        important.push(`💥 2008 年 12 月 11 日，伯纳德·麦道夫被捕：他承认几十年来根本没有做投资，用新投资人的钱给老投资人"发收益"——这是历史上最大的庞氏骗局。你对账单上的 ${money(d.v)} 一夜归零。${net > 0 ? `你的"净本金"（存进去减去取出来）是 ${money(net)}，以后可以分几年拿回一部分。` : '你取出来的钱比存进去的还多，没有什么可以索赔的。'}`);
        lessons.push('庞氏骗局'); addMark('crash', '麦道夫骗局曝光');
        if (net > 0) for (const [pq, f, what] of MADOFF_PAY) S.claims.push({ kind:'cash', cash: net * f, pay: pq, what:`麦道夫案：${what}`, msg:`📬 麦道夫案：${what}，你拿回了 ${money(net * f)}（净本金的 ${(f * 100).toFixed(f < 0.1 ? 2 : 0)}%）。` });
        end(d, 0, '骗局曝光'); last.push([d.name, -100, -v0]); return false;
      }
      case 'gstc': {
        const px1 = GSTC_QE[t] ?? 6, px0 = gstcPx(t);
        d.v = d.u * px1; last.push([d.name, (px1 / px0 - 1) * 100, d.v - v0]);
        if (t === qi(1929, 4)) lessons.push('杠杆的杠杆');
        if (t >= GSTC_END){
          S.cash += d.v;
          important.push(`🎩 高盛交易公司被并入阿特拉斯公司（Atlas Corporation），你的股份折成现金 ${money(d.v)}——当初投的是 ${money(d.cost)}。`);
          end(d, d.v, '被合并'); return false;
        }
        return true;
      }
    }
    return true;
  });
  // 麦道夫的"净赢家"：信托人起诉追回虚假利润（2010 年 12 月前提起了约一千起诉讼；游戏只追溯倒闭前两年取出的钱）
  const mo = S.madoffOut;
  if (mo && t === qi(2010, 4) && mo.out > mo.inv && mo.out2 > 0){
    const claw = Math.min(mo.out - mo.inv, mo.out2);
    if (RNG() < 0.6){ S.cash -= claw; important.push(`⚖️ 麦道夫案的破产信托人起诉了很多提前赎回、赚到"虚假利润"的投资人。你也被告了，最后退回了 ${money(claw)}。`); lessons.push('庞氏骗局'); }
    delete S.madoffOut;
  }
  if (S.invLast) S.invLast.deals = last;
}

// ═════════ 解锁 ═════════
UNLOCKS.push(
  { k:'orgs', when:()=> S.age >= 21 && (!!S.job || S.married), life:true },
  { k:'union', when:()=> !!(S.job && S.job.union), life:true },
);

// ═════════ 知识点 ═════════
Object.assign(CONCEPTS, {
  '小企业的存活率': { year:1925, title:'小企业的存活率',
    why:'劳工统计局追踪新开的企业：大约两成撑不过第一年，一半撑不过五年，十年后只剩约三分之一。入股一门生意，赚的时候每年能分到不少钱，但很难中途卖掉，关门时本钱基本拿不回来。研究还发现，私人企业主的平均回报并不比买股票指数高，风险却大得多（Moskowitz & Vissing-Jørgensen 2002，"私人股权溢价之谜"）——很多人开店，图的是"自己当老板"，而不是更高的回报。' },
  '庞氏骗局': { year:1920, title:'庞氏骗局',
    why:'用后来投资人的钱，给先来的投资人"发收益"，看起来就像投资在稳定赚钱。名字来自 1920 年波士顿的查尔斯·庞齐。只要新钱流进来的速度比老投资人取钱的速度快，骗局就能一直维持；一旦很多人同时要求赎回（比如 2008 年金融危机），立刻崩溃。麦道夫骗了约 4 万名投资人几十年。最大的危险信号是：收益"太稳定"，几十年几乎从不亏损——真实的投资不会这样。' },
  '合格投资人': { year:1982, title:'合格投资人',
    why:'私募基金、创业公司股份这类投资不用向证交会注册，信息披露少、风险大，所以法律只允许"合格投资人"参与：1982 年起，净资产 100 万美元以上（2011 年起不算自住房），或者年收入 20 万美元以上。这条门槛 40 多年没随通胀调整，1983 年只有约 2% 的家庭够格，2022 年约 18%。' },
  '杠杆的杠杆': { year:1929, title:'杠杆的杠杆',
    why:'1929 年的"投资信托"借钱买股票，又用借来的钱成立新的信托、再借钱买前一家信托的股票，一层套一层。股市涨的时候利润被成倍放大；股市一跌，每一层的亏损也被成倍放大，最上面的投资人几乎赔光。1998 年的长期资本管理公司也一样：靠 25 倍以上的杠杆把很小的价差放大成高收益，俄罗斯国债违约后几周内亏掉九成以上的资本。' },
  '工会与集体谈判': { year:1935, title:'工会',
    why:'一个工人很难跟公司讲价，全体工人一起谈（集体谈判）就不一样了。1935 年的《瓦格纳法》保障工人组织工会、罢工的权利；1947 年的《塔夫脱—哈特莱法》又加了限制（各州可以立法禁止"必须加入工会"的规定，主管不受工会合同保护）。工会会员的工资比同类非会员高约一到两成，裁员按资历来，但要交会费，罢工期间没有工资。工会会员占劳动力的比例在 1950 年代中期最高，约三分之一，2024 年降到 9.9%。' },
  '社会资本': { year:1960, title:'社会资本',
    why:'认识谁，常常和你会什么一样重要。1973 年劳工统计局的调查发现，约 26% 的人是靠亲友介绍找到工作的；社会学家 Granovetter 发现，很多好工作来自"弱关系"——不太熟的熟人，因为他们知道你圈子之外的机会。政治学家 Putnam 在《独自打保龄》（2000）里发现，1960 年代以后，美国人参加教会、工会、家长会、兄弟会和各种俱乐部的比例普遍下降。' },
});
