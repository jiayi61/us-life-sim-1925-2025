// ═══════════════════════════════════════════════════════════════
// v2 引擎：状态 · 季度结算 · 精力 · 时间 · 行动 · 事件调度 · 传承
// 这里不碰页面（DOM），方便在 node 里自动测试
// ═══════════════════════════════════════════════════════════════
const SAVE_KEY2 = 'ushist_v2_quarterly';
let S = null;

const fmt = n => Math.round(n).toLocaleString('en-US');
const money = n => (n < 0 ? '-$' : '$') + fmt(Math.abs(n));
const pct = (n, sign = true) => (sign && n > 0 ? '+' : '') + n.toFixed(1) + '%';
const r1 = n => Math.round(n * 10) / 10;

// —— 行动消耗的精力
const ECOST = { trade:10, time:10, apply:16, interview:20, enroll:20, house:40, quit:10, drop:10, move:20,
  date:16, propose:20, circle:10, family:10, divorce:40, kid:6, treat:6, favor:8 };
// 精力：健康满分时每季 E_BASE × 年龄系数（25–30 岁最高 1.05），加上休息的影响，最多 110；
// 不够时最多透支到 −E_OD，每透支 E_ODH 点健康 −1
const E_BASE = 100, E_OD = 20, E_ODH = 5;
// 年龄系数：参考最大摄氧量的长期追踪研究（Fleg 等 2005，Circulation）——
// 20、30 多岁每十年降 3–6%，之后越降越快，70 岁以后每十年降 20% 以上
const AGE_E = [[18, 1.0], [25, 1.05], [30, 1.05], [40, 1.0], [50, 0.93], [60, 0.84], [70, 0.72], [80, 0.58], [90, 0.45]];

// ═════════ 与经典版事件卡兼容的函数 ═════════
function payFrom(st, amt){
  const fromCash = Math.min(Math.max(st.cash, 0), amt);
  st.cash -= fromCash; amt -= fromCash;
  const fromSav = Math.min(st.savings, amt);
  st.savings -= fromSav; amt -= fromSav;
  st.cash -= amt;                      // 不够就变成负数，季度结算时自动变卖/举债
}
function goldPx(){ return goldQ(S.year, S.q); }
function goldVal(){ return S.goldOz * goldPx(); }
function annuity(bal, r, n){ return n <= 0 ? bal : r === 0 ? bal / n : bal * r / (1 - Math.pow(1 + r, -n)); }

// ═════════ 资产 ═════════
function houseVal(){ return S.props.reduce((a, p) => a + p.value, 0); }
function mortBal(){ return S.props.reduce((a, p) => a + (p.mort ? p.mort.bal : 0), 0); }
function hasHome(){ return S.props.some(p => p.kind === 'home'); }
function rentals(){ return S.props.filter(p => p.kind === 'rent'); }
function stuBal(){ return S.stu ? S.stu.bal : 0; }
function netWorth(){
  return S.cash + S.savings + S.mmf + S.bonds + S.stocks - S.loan + goldVal()
       + houseVal() - mortBal() - S.debt - stuBal() + (S.flags.florida || 0) + pickVal() + otherInvVal();
}
const realNW = () => netWorth() / S.cpiIdx;

// ═════════ 角色 ═════════
function rollInnate(parent){
  const g = pv => clamp(Math.round(parent ? 0.5 * pv + 0.5 * (50 + 15 * randn()) : 50 + 15 * randn()), 5, 95);
  return { math: g(parent && parent.math), looks: g(parent && parent.looks), body: g(parent && parent.body) };
}
function namesFor(born, gender){
  const k = born < 1920 ? 1907 : born < 1950 ? 1937 : born < 1982 ? 1967 : born < 2005 ? 1997 : 2015;
  return NAMES[k][gender];
}
function makePerson(st, o){
  const B = BACKGROUNDS[o.bg], inn = o.innate, nz = () => randn() * 6;
  const born = o.born ?? GENS2[o.gen].born, hs = o.hs !== false;
  Object.assign(st, {
    gen:o.gen, born, age:st.year - born, gender:o.gender, bg:o.bg, name:o.name, innate:inn,
    edu: o.heir ? (hs ? 1 : 0) : B.edu, creds: o.heir ? (hs ? ['hs'] : []) : [...B.creds],
    exp:{}, school:null, job:null, apps:[], unempQ:0, lastWage:0,
    married:false, spouse:null, withParents:true, cv:[],
    time:{ study:0, focus:'math', social:5, exercise:2, overtime:false, tutor:0 },
    kids:[], pending:[], dating:newDating(), family:newFamily(), mil:null, ex:null, divorces:0, widowed:null, dead:null,
  });
  const finBase = o.heir ? clamp(30 + 0.35 * (o.parentFin - 30), 25, 60) : B.a.fin;
  st.a = {
    math: clamp(B.a.math + (inn.math - 50) * 0.4 + nz(), 5, 95),
    comm: clamp(B.a.comm + nz(), 5, 95),
    create: clamp(50 + randn() * 12, 5, 95),
    lead: clamp(B.a.lead + nz(), 5, 95),
    fin: clamp(finBase + nz(), 5, 95),
    health: clamp(55 + (inn.body - 50) * 0.6 + nz(), 10, 95),
    mood: 62, looks: inn.looks,
    net: clamp(B.a.net + nz(), 5, 95),
    rep: clamp(B.a.rep + nz(), 5, 95),
  };
  if (o.kidA) Object.assign(st.a, o.kidA);                  // 亲手养大的孩子：能力来自天赋 + 成长环境
  for (const k in st.a) st.a[k] = r1(st.a[k]);
  st.sk = { trade:0, farm:0, office:0, teach:0, med:0, finance:0, eng:0, code:0, law:0, home: Math.round(o.home ?? homeSkill0(o.gender, st.year)) };
  if (!o.heir) Object.assign(st.sk, B.sk);
  if (!o.heir && B.job){                      // 工人家庭：14 岁进厂，已经干了 4 年
    st.exp.trade = 16;
    hireInto(st, B.job, 0, 0.95, { y0: st.year - 4, note:'14 岁读完 8 年级后进厂' });
  }
}
function newState(o){
  const st = {
    v:2, year:START_YEAR, q:1, stage:'pending',
    cash:0, savings:0, mmf:0, bonds:0, stocks:0, loan:0, goldOz:0, goldHidden:false, props:[], debt:0, stu:null,
    flags:{}, votes:{}, concepts:[], unlocked:{ cash:true, savings:true },
    cpiIdx:1, spIdx:100, housePx:5000, hist:[], genLog:[],
    energy:E_BASE, energyMax:E_BASE, eDrain:[], ecap:{}, stats:{ apps:0, interviews:0, offers:0 },
    yacc:{}, yStartNW:0, lastReport:null, oneoff:[], genFrom:START_YEAR,
  };
  makePerson(st, { ...o, gen:0 });
  const B = BACKGROUNDS[o.bg];
  st.cash = B.cash; st.savings = B.savings;
  return st;
}
function startGame(o){
  S = newState(o);
  S.startNW = netWorth(); S.genStart = S.startNW; S.yStartNW = S.startNW;
  S.hist.push({ t:START_YEAR, sp:100, nw:S.startNW, real:S.startNW });
  return S;
}
function curTitle(st = S){ return st.mil ? `${BRANCH[st.mil.branch].name}${st.mil.branch === 'co' ? '' : '士兵'}` : st.job ? OCC[st.job.key].titles[st.job.level] + (st.job.suspended ? '（服役中保留职位）' : '') : st.school && st.school.active ? '学生' : '无业'; }

// ═════════ 工作 ═════════
function hireInto(st, key, level, pf, opt = {}){
  st.job = { key, level, pf, since: qi(st.year, st.q), levelSince: qi(st.year, st.q), partTime:false, union: !!opt.union };
  st.unempQ = 0;
  st.cv.push({ t:'job', key, level, y0: opt.y0 ?? st.year, q0: st.q, y1:null, note: opt.note || '', union: !!opt.union });
  st.lastWage = occWage(st, key, level, st.year, pf);
}
function closeJobCV(why){
  const e = [...S.cv].reverse().find(c => c.t === 'job' && c.y1 == null);
  if (e){ e.y1 = S.year; e.q1 = S.q; e.level1 = S.job ? S.job.level : e.level; e.why = why; }
}
function jobWageAnnual(){
  const j = S.job; if (!j || j.suspended) return 0;
  let w = occWage(S, j.key, j.level, S.year, j.pf) * (typeof unionWageMult === 'function' ? unionWageMult(S) : 1);   // 工会会员的工资溢价（deals.js）
  if (j.partTime) w *= 0.45;
  return w;
}
function loseJob(why){
  S.lastWage = why === 'quit' ? 0 : jobWageAnnual();
  closeJobCV(why);
  S.job = null; S.unempQ = 0; S.time.overtime = false;
}

// ═════════ 时间与精力 ═════════
function schoolHours(){ return S.school && S.school.active ? PROGRAMS[S.school.key].hours : 0; }
function workHours(){
  const j = S.job; if (!j || j.suspended) return 0;
  return j.partTime ? 20 : occHours(j.key, S.year, j.level) + (S.time.overtime ? 10 : 0);
}
function timeBudget(t = S.time){
  const work = workHours(), school = schoolHours(), house = houseworkHours(), care = careHours(t), circle = circleHours();
  const mil = S.mil ? 84 : 0;                                              // 服役：训练、值勤、营房生活
  const study = mil ? 0 : t.study, social = mil ? Math.min(t.social, 4) : t.social, exercise = mil ? 0 : t.exercise;
  const commute = (work > 0 || school > 0) ? 5 : 0;
  const used = work + school + mil + study + social + exercise + house + care + circle + commute;
  return { work, school, mil, study, social, exercise, house, care, circle, commute, rest: 112 - used };
}
// 新工作/开学后，如果休息时间不够，自动压缩自学、社交、运动
function fitTime(){
  let tb = timeBudget();
  for (const k of ['tutor','study','social','exercise']){
    while (tb.rest < 12 && S.time[k] > 0){ S.time[k] = Math.max(0, S.time[k] - 1); tb = timeBudget(); }
  }
  if (tb.rest < 12 && S.time.overtime){ S.time.overtime = false; }
}
function annualIncomeEst(){ return jobWageAnnual() + spouseIncomeAnnual(); }
// 休息不够：每周休息（清醒的 112 小时里，除去上班、上课、通勤、家务、带孩子、自学、社交、运动）少于 20 小时，
// 少得越多扣得越多（游戏近似：差 10 小时 = 每季健康 −0.3、精神 −1.5、精力上限 −6）
const REST_MIN = 20;
function restPen(rest){ const s = Math.max(0, REST_MIN - rest); return { s, health: -0.03 * s, mood: -0.15 * s, cap: s > 0 ? -Math.round(0.6 * s) : 0 }; }
function energyInfo(){
  const tb = timeBudget();
  const hf = 0.5 + 0.5 * Math.min(1, S.a.health / 60);
  const af = tbl(AGE_E, S.age);
  const restB = tb.rest >= 35 ? 5 : restPen(tb.rest).cap;
  const cap = Math.min(110, Math.max(20, Math.round(E_BASE * hf * af) + restB));
  const drains = [];
  const over = Math.max(0, tb.work + tb.school - 40);
  if (over > 0) drains.push([`每周工作+上课 ${tb.work + tb.school} 小时（超过 40 小时的部分）`, over]);
  const homemaker = isHomemaker();
  if (!S.job && !(S.school && S.school.active) && !homemaker && !S.mil && S.age < 65) drains.push(['没有工作的焦虑', 10]);
  if (S.mil) drains.push([warOn() ? '在战时服役' : '服兵役', warOn() ? 20 : 8]);
  if (S.family && S.family.preg && S.family.preg.by === 'me') drains.push(['怀孕', 15]);
  if (S.flags.grief != null && nowQ() - S.flags.grief < 4) drains.push(['失去亲人的悲痛', 10]);
  if (S.married && S.spouse && S.spouse.sat < 35) drains.push(['婚姻不和', 6]);
  const debts = S.debt + stuBal();
  if (debts > 0.5 * Math.max(annualIncomeEst(), 500)) drains.push(['债务压力', 8]);
  if (S.a.mood < 30) drains.push(['精神状态差', 10]);
  if (S.a.health < 25) drains.push(['身体不好', 15]);
  if (typeof lifeDrains === 'function') drains.push(...lifeDrains());
  for (const d of drains) d[1] = Math.max(1, Math.round(d[1] * E_BASE / 100));   // 上面按 100 点写的，按比例缩到 E_BASE
  const total = drains.reduce((a, d) => a + d[1], 0);
  return { cap, hf, af, restB, rest:tb.rest, drains, energy: Math.max(0, cap - total) };
}
// 花精力：不够时可以透支（最多 −E_OD），每透支 E_ODH 点健康 −1
function spend(cost){
  if (S.energy - cost < -E_OD) return false;
  const before = Math.min(0, S.energy);
  S.energy -= cost;
  const over = before - Math.min(0, S.energy);
  if (over > 0){ S.a.health = clamp(S.a.health - over / E_ODH, 1, 99); S.flags.overdrawn = (S.flags.overdrawn || 0) + over; }
  return true;
}
const canSpend = cost => S.energy - cost >= -E_OD;

function setTime(t){
  const nt = { ...S.time, ...t };
  for (const k of ['study','social','exercise']) nt[k] = clamp(Math.round(nt[k] || 0), 0, 40);
  nt.tutor = kidsHome().length ? clamp(Math.round(nt.tutor || 0), 0, 20) : 0;
  const tb = timeBudget(nt);
  if (tb.rest < 8) return { ok:false, msg:`时间不够：休息只剩 ${tb.rest} 小时（每周清醒时间一共 112 小时）` };
  if (nt.overtime && !S.job) nt.overtime = false;
  if (!spend(ECOST.time)) return { ok:false, msg:'精力不够了' };
  S.time = nt;
  return { ok:true };
}

// ═════════ 收入与开销（季度） ═════════
// —— 生活开支：按"同样收入的家庭通常花多少"估算（第三阶段改成自己选择各项消费的档次）
// 普通家庭（收入 = 当年平均工资 × 家庭人数系数）的储蓄率：参考 BEA 个人储蓄率的走势，按普通家庭打了折扣（近似）
// 1932–33 年大萧条时人们在吃老本；1942–45 年物资配给、买不到东西，加上战争债券，储蓄率飙升
const SAVE_TYP = [[1925,0.06],[1929,0.05],[1930,0.04],[1931,0.03],[1932,-0.01],[1933,-0.01],[1934,0.01],[1936,0.05],[1938,0.02],[1940,0.05],
  [1941,0.10],[1942,0.20],[1944,0.22],[1945,0.17],[1946,0.08],[1947,0.04],[1950,0.07],[1960,0.08],[1975,0.09],[1985,0.07],[1995,0.05],
  [2005,0.03],[2008,0.05],[2012,0.06],[2019,0.06],[2020,0.14],[2021,0.10],[2022,0.03],[2025,0.04]];
// 第三阶段：最后再套上你选的消费档次（life.js）
function livingInfo(){ const li = livingBase(); return typeof applySpend === 'function' ? applySpend(li) : li; }
function livingBase(){
  const Y = S.year, W = D[Y].wage, tx = taxRate(Y);
  const own = S.job && !S.job.suspended ? jobWageAnnual() : (!S.mil && S.lastWage > 0 && S.unempQ < 8 && !(S.school && S.school.active) ? S.lastWage * reliefRate(Y) : 0);
  const inc = own + spouseIncomeAnnual() + (S.mil ? milPayAnnual() : 0);
  // 家庭的固定支出（托育、请人做家务、培养孩子、给伴侣的补偿、赡养费、社交圈年费……）先从收入里扣掉，剩下的才按"同类家庭"的习惯花和存
  const fp = familyPre(), famNet = 4 * (fp.cost - fp.inc);
  const at = Math.max(0, inc * (1 - tx) - famNet);
  // 两个成年人的开销约是一个人的 1.6 倍，每个孩子再加 0.3（OECD 修正等价尺度）；服役期间本人吃住在军队
  const eq = Math.max(0.4, (S.married ? 1.6 : 1) + kidsEq() - (S.mil ? 0.6 : 0));
  const sTyp = tbl(SAVE_TYP, Y);
  // 和"同类家庭"比收入：一家人的典型收入不会随人口同比例增加（一份工资养一家四口在 1950 年代很普遍），所以用人口系数的平方根
  const r = Math.max(at, 1) / (Math.sqrt(eq) * W);
  let s = clamp(sTyp + 0.12 * Math.log(r), -0.3, 0.45);                  // 收入越高的家庭存得越多（Dynan、Skinner、Zeldes 2004）
  const tight = S.debt > 1;
  if (tight) s = Math.max(s, 0.15);                                        // 欠着债：勒紧裤腰带，至少存下 15% 来还债
  const floor = 0.35 * W * eq;                                             // 最低生活水平：约等于官方贫困线（1963 年单身约为平均工资的 35%，四口之家约 70%）
  const base = Math.max(floor, at * (1 - s));                              // 这样的家庭一年的总消费（含住房）
  const rentEq = rentFor(base, eq * W * (1 - tx) * (1 - sTyp));            // 自己租房的话要交多少房租
  if (S.mil && !S.married && !kidsHome().length){                         // 单身服役：吃住都在军队，只剩零花钱
    const C = 0.1 * W;
    return { C, kind:'mil', housing:'mil', rent:0, rentEq, other:C, wealthC:0, inc, at, eq, sTyp, s:null, r:null, floor:0 };
  }
  if (S.school && S.school.active && PROGRAMS[S.school.key].board && !S.married && !kidsHome().length){
    const C = 0.15 * W;
    return { C, kind:'board', housing:'board', rent:0, rentEq, other:C, wealthC:0, inc, at, eq, sTyp, s:null, r:null, floor:0 };
  }
  if (S.withParents){                                                     // 住在家里：交一大半工资给家里当伙食费；没收入时父母管饭，只有零花钱
    const C = Math.max(0.12 * W, 0.6 * at);
    return { C, kind:'parents', housing:'parents', rent:0, rentEq, other:C, wealthC:0, inc, at, eq, sTyp, s:null, r:null, floor:0.12 * W };
  }
  const housing = hasHome() ? 'own' : S.job && S.job.key === 'farmhand' ? 'farm' : 'rent';
  const rent = housing === 'rent' ? rentEq : 0, other = base - rentEq;
  // 财富效应：家底（不含自住房）超过"舒适线"的部分会多花一些，但越有钱，多花的比例越低
  const comfy = 4 * W * eq, fin = Math.max(0, netWorth() - homeEquity());
  const wealthC = wealthSpend(fin - comfy, W * eq);
  const C = other + rent + wealthC;
  return { C, kind: at * (1 - s) < floor ? 'floor' : 'normal', inc, at, eq, sTyp, s, r, floor, base, rent, rentEq, other, housing, wealthC, comfy, fin, tight };
}
// —— 房租：人口普查局公布的全美租房户房租中位数（每月，含水电："gross rent"）
//    1940–2000 年：历次人口普查；2010 年起：美国社区调查（ACS）。2025 年为第三方整理的 ACS 数字
//    换算成"占当年平均年薪的比例"再插值（这个比例一百年来一直在 17%–23% 之间）；1940 年以前按 1940 年的比例估算
const MED_RENT = [[1940,27],[1950,42],[1960,71],[1970,108],[1980,243],[1990,447],[2000,602],[2010,855],[2015,959],[2019,1097],[2021,1191],[2022,1300],[2023,1406],[2024,1487],[2025,1557]];
const RENT_RATIO = MED_RENT.map(([y, r]) => [y, r * 12 / D[y].wage]);
function medRent(y){ return tbl(RENT_RATIO, y) * D[y].wage / 12; }        // 当年全美房租中位数（每月）
// 你家要租的房子：单身租小一点（约中位数的 75%），夫妻按中位数，每个孩子多 12%；
// 消费水平越高租得越好，但房租比消费涨得慢（收入弹性约 0.6，近似）；最多占总消费的 45%
function rentFor(base, typ){
  const nk = typeof kidsHome === 'function' ? kidsHome().length : 0;
  const size = (S.married ? 1 : 0.75) + 0.12 * nk;
  return Math.min(0.45 * base, 12 * medRent(S.year) * size * clamp(Math.pow(base / Math.max(typ, 1), 0.6), 0.6, 3));
}
// 财富效应的分档（超出舒适线的部分，以"当年平均年薪 × 家庭人数系数"为单位）：
//   前 100 倍每年多花 2%，100–1000 倍多花 1%，再往上只多花 0.5%
// 依据：Di Maggio、Kermani、Majlesi 2020（瑞典数据）：财富排前 30% 的家庭，股票每多赚 $1，当年大约多花 3 美分；
//      但极富家庭的消费远远跟不上财富增长（消费是财富的凹函数）——上亿身家不会每年花掉几百万。分档比例是游戏的近似
const WEALTH_BANDS = [[100, 0.02], [1000, 0.01], [Infinity, 0.005]];
function wealthSpend(excess, unit){
  let c = 0, lo = 0;
  for (const [hi, r] of WEALTH_BANDS){
    if (excess <= lo) break;
    const top = hi * unit;
    c += (Math.min(excess, top) - lo) * r;
    lo = top;
  }
  return c;
}
function homeEquity(){ return S.props.filter(p => p.kind === 'home').reduce((a, p) => a + p.value - (p.mort ? p.mort.bal : 0), 0); }
function livingAnnual(){ return livingInfo().C; }
function programCostAnnual(){
  const sc = S.school; if (!sc || !sc.active) return { total:0, parents:0, own:0, gi:0 };
  const P = PROGRAMS[sc.key];
  const total = P.cost(S.year) * D[S.year].wage;
  if (total < 0) return { total, parents:0, own:total, gi:0, stipend:true };   // 博士生的助教/助研津贴
  const gi = typeof giInfo === 'function' ? giInfo() : null;
  if (gi && gi.tuition) return { total, parents:0, own:0, gi: total };   // GI Bill：学费由政府直接付给学校
  const share = S.gen === 0 ? BACKGROUNDS[S.bg].college : 0;          // 第一代：父母按家境出一部分学费
  return { total, parents: total * share, own: total * (1 - share), gi:0 };
}
function stuRate(y){ return y < 1965 ? 0.03 : y < 1981 ? 0.07 : y < 1993 ? 0.08 : y < 2006 ? 0.06 : y < 2013 ? 0.068 : Math.min(0.0825, bondYield(y) / 100 + 0.0205); }
const loansOpen = y => y >= 1958;

// ═════════ 季度结算 ═════════
function simulateQuarter(){
  const Y = S.year, Q = S.q, M = QM(Y, Q), d = D[Y];
  const notes = [], lessons = [], important = [];
  const nwBefore = netWorth(), realBefore = nwBefore / S.cpiIdx;
  const before = snap();
  const oz0 = S.goldOz, px0 = goldPx();
  const tb = timeBudget();
  const attrsBefore = { ...S.a }, skBefore = { ...S.sk };

  // —— 收入
  let wage = 0, relief = 0;
  if (S.job && !S.job.suspended){
    wage = jobWageAnnual() / 4;
    const o = OCC[S.job.key];
    if (S.job.key === 'teacher' && Y >= 1932 && Y <= 1934){ wage *= 0.85; if (Q === 1) notes.push('🍎 地方政府税收锐减，教师普遍减薪 15%。'); }
    if (o.bonus){ const f = clamp(1 + M.stk / 40, 0.5, 1.6); wage *= f; if (f < 0.85) notes.push(`📉 股市本季 ${pct(M.stk)}，你的奖金大幅缩水。`); }
    if (o.cyc){ wage *= clamp(1 - (M.un - 5) / 40, 0.55, 1.1); }
    S.lastWage = jobWageAnnual();
  } else if (!S.mil && S.lastWage > 0 && S.unempQ < 8 && !(S.school && S.school.active)){
    relief = S.lastWage / 4 * reliefRate(Y) * (S.unempQ < 2 || Y < 1935 ? 1 : 0.5);
  }
  if (!S.job && !S.mil) S.unempQ++;
  const spouse = S.married && S.spouse ? spouseIncomeAnnual() / 4 : 0;   // 配偶被裁员、升职在 family.js 里处理
  const fam = familyPre();                                                 // 军饷、托育、请人、培养孩子、给伴侣的补偿、赡养费……
  const tax = (wage + spouse + fam.milPay) * taxRate(Y);

  // —— 支出
  const li = livingInfo(), rentPay = li.rent / 4, wealthC = (li.wealthC || 0) / 4, insPay = (li.ins || 0) / 4, btxPay = (li.botox || 0) / 4;
  const living = li.C / 4 - rentPay - wealthC - insPay - btxPay;   // 房租、日常开支、家底带来的额外消费、保险分开记
  if (typeof lifeFxNow === 'function') lifeFxNow(li);              // 这一季消费档次的效果（学习速度、心情、健康……）
  const pc = programCostAnnual(); const school = { total: pc.total / 4, parents: pc.parents / 4, own: pc.own / 4, gi: (pc.gi || 0) / 4 };
  let schoolCash = school.own, schoolLoan = 0;
  if (S.school && S.school.loan && school.own > 0){ schoolLoan = school.own; schoolCash = 0;
    if (!S.stu) S.stu = { bal:0, rate:stuRate(Y), n:40, repaying:false };
    S.stu.bal += schoolLoan; }
  let upkeep = 0, mortPay = 0, rentIn = 0, rentCost = 0;
  const vacancy = Math.min(0.6, M.un / 100 * 1.5);
  S.props.forEach(p => {
    if (p.kind === 'home') upkeep += p.value * 0.01 / 4;
    else { rentIn += p.value * rentYield(Y) / 100 / 4 * (1 - vacancy); rentCost += p.value * 0.02 / 4; }
    const m = p.mort; if (!m) return;
    const r4 = m.rate / 4, interest = m.bal * r4;
    if (m.type === 'amort'){ const pay = Math.min(annuity(m.bal, r4, m.n), m.bal + interest); mortPay += pay; m.bal = m.bal + interest - pay; m.n--; if (m.bal < 1) p.mort = null; }
    else mortPay += interest;
  });
  if (rentals().length && vacancy > 0.15 && Q === 1) notes.push(`🏚️ 经济萧条，你的出租房有约 ${Math.round(vacancy * 100)}% 的租金收不上来。`);
  const marginInt = S.loan * callRate(Y) / 100 / 4;
  const debtInt = S.debt * debtRate(Y) / 4; S.debt += debtInt;
  let stuPay = 0;
  if (S.stu && S.stu.bal > 0){
    if (S.stu.repaying){
      const r4 = S.stu.rate / 4, int = S.stu.bal * r4;
      stuPay = Math.min(annuity(S.stu.bal, r4, Math.max(1, S.stu.n)), S.stu.bal + int);
      S.stu.bal += int - stuPay; S.stu.n--;
      if (S.stu.bal < 1){ S.stu = null; important.push('🎓 学生贷款还清了！'); }
    } else if (Y >= 1993) S.stu.bal *= 1 + S.stu.rate / 4;     // 1993 年后多数学生贷款在读书期间也计息
  }
  const net = wage + relief + spouse + fam.milPay + fam.inc + rentIn - tax - rentPay - living - wealthC - insPay - btxPay - fam.cost - schoolCash - upkeep - rentCost - mortPay - marginInt - stuPay;
  S.cash += net;
  if (fam.comp > 0 && S.spouse) S.spouse.savings = (S.spouse.savings || 0) + fam.comp;   // 给伴侣的补偿进了对方自己的账户
  // 理财交给了伴侣或顾问：每季按对方的风格重新配置（留够一个季度的开销）
  const mi = mgrInfo();
  let mgrLoss = 0;
  if (mi){ mgrRebalance(mi, Math.max(0, li.C / 4 + fam.cost)); mgrPanic(mi, M, important, lessons); }

  // —— 资产回报（前后各量一次净资产：差额就是"市场回报"，财富曲线用它区分"存下的钱"和"投资赚的钱"）
  const nwR0 = netWorth();
  const savRate = savingsRate(Y) / 100 / 4;
  const proMgd = S.family && S.family.mgrQ && S.family.mgrQ.pro;            // 专业的人把钱放在国库券里，不受银行倒闭影响
  if (S.savings > 0 && BANK_FAIL[Y] && RNG() < BANK_FAIL[Y] / 4 && !proMgd){
    const loss = S.savings * 0.35; S.savings -= loss;
    if (S.family && S.family.mgrQ) S.family.mgrQ.bankLoss = loss;
    important.push(`🏚️ 你存钱的银行倒闭了！清算后损失了 ${money(loss)}（35%）。没有存款保险。`);
    lessons.push('部分准备金与银行挤兑');
  }
  S.savings *= 1 + savRate;
  S.mmf *= 1 + M.rf / 100;
  S.bonds *= 1 + M.bond / 100;
  let marginCalled = false;
  const stocksBefore = S.stocks - S.loan;
  if (S.stocks > 0){
    if (S.loan > 0){
      const trough = S.stocks * (1 + M.dd / 100);
      if (trough - S.loan < maintMargin(Y) * trough){
        marginCalled = true;
        const left = trough - S.loan;
        important.push(`📞 追加保证金！股市在季度内一度下跌 ${Math.abs(M.dd).toFixed(0)}%，券商在低点强制卖出了你全部股票，还清 ${money(S.loan)} 借款后你只剩 ${money(left)}。`);
        S.cash += left; S.stocks = 0; S.loan = 0;
        addMark('margin', '追加保证金，股票在低点被强制卖出');
        lessons.push('杠杆螺旋');
      }
    }
    if (!marginCalled) S.stocks *= 1 + M.stk / 100;
  }
  let selfEdge = 0;
  if (mi) mgrLoss = -mgrSettle(mi, M);                                     // 交给别人管：按合同结算（a × 大盘 + b）
  else if (S.stocks > 0 && typeof stockEdge === 'function'){ selfEdge = S.stocks * stockEdge(S.a.fin) / 400; S.stocks += selfEdge; }   // 自己管：理财能力带来的多赚或少赚
  if (typeof invQuarter === 'function') invQuarter(M, notes, important, lessons);   // 个股、REITs、比特币、私人投资（invest.js、deals.js）
  S.props.forEach(p => p.value *= 1 + M.house / 100);
  S.housePx *= 1 + M.house / 100;
  // 气球贷危机：银行自己都缺钱，到期不肯续贷（1930–33 年，每年年底）
  if (Q === 4) S.props = S.props.filter(p => {
    const m = p.mort, name = p.kind === 'home' ? '自住房' : '出租房';
    if (m && m.type === 'balloon' && Y >= 1930 && Y <= 1933 && RNG() < 0.35){
      lessons.push('房贷制度与郊区化');
      if (S.cash + S.savings >= m.bal){ payFrom(S, m.bal); important.push(`🏠 银行拒绝为你的${name}续贷，要求一次还清 ${money(m.bal)}。你咬牙还上了。`); p.mort = null; return true; }
      S.cash += p.value * 0.8 - m.bal;
      important.push(`🏠 银行拒绝为你的${name}续贷，你还不上 ${money(m.bal)}，房子被收回拍卖（按市价 8 折）。`);
      return false;
    }
    return true;
  });
  if (Y === 1934 && Q === 1) S.props.forEach(p => { const m = p.mort;
    if (m && m.type === 'balloon'){ m.type = 'amort'; m.rate = 0.05; m.n = 60;
      important.push(`🏠 新政的"房主贷款公司"（HOLC）把你${p.kind === 'home' ? '自住房' : '出租房'}的气球贷换成了 15 年分期贷款，利率 5%。`); } });

  let mkt = netWorth() - nwR0;
  // —— 现金不足：自动变卖 → 借债
  if (S.cash < 0){
    let need = -S.cash;
    const take = k => { const x = Math.min(S[k], need); S[k] -= x; need -= x; S.cash += x; };
    take('savings'); take('mmf'); take('bonds');
    if (need > 0 && S.stocks > S.loan){ const x = Math.min(S.stocks - S.loan, need); S.stocks -= x; need -= x; S.cash += x; }
    if (need > 0 && typeof invLiquidate === 'function') need = invLiquidate(need);
    if (need > 0){ S.debt += need; S.cash = 0; notes.push(`💸 入不敷出，欠下了 ${money(need)} 的债务（年息 ${Math.round(debtRate(Y) * 100)}%）。`); }
    else notes.push('💸 收入不够开销，自动动用了储蓄或变卖了资产。');
  }
  if (S.debt > 0 && S.cash >= 0){
    // 有钱时先还高息欠债：现金 → 储蓄 → 货币基金 → 国债 → 股票
    let pay = S.debt;
    const fromCash = Math.min(S.cash, pay); S.cash -= fromCash; pay -= fromCash;
    for (const k of ['savings', 'mmf', 'bonds']){ const x = Math.min(Math.max(S[k], 0), pay); S[k] -= x; pay -= x; }
    if (pay > 0 && S.stocks > S.loan){ const x = Math.min(S.stocks - S.loan, pay); S.stocks -= x; pay -= x; }
    if (pay > 0 && typeof invLiquidate === 'function') pay = invLiquidate(pay, false);
    const sold = S.debt - pay - fromCash;
    S.debt = pay;
    if (sold > 0.5) notes.push(`💸 自动动用存款、变卖资产，还掉了 ${money(sold)} 的高息欠债（年息 ${Math.round(debtRate(Y) * 100)}%，比任何投资的预期回报都高）。`);
  }
  // —— 个人破产（1898 年《破产法》起就有）：债务远超偿还能力、能卖的都卖光了
  const incA = jobWageAnnual() + spouseIncomeAnnual();
  if (S.debt > Math.max(2 * incA, 1.5 * d.wage) && S.cash + S.savings + S.mmf + S.bonds + Math.max(0, S.stocks - S.loan) + (typeof invLiquidVal === 'function' ? invLiquidVal() : 0) < 1){
    const owed = S.debt, lost = rentals().length;
    S.props = S.props.filter(p => p.kind === 'home');                 // 出租房拿去抵债；自住房受"宅地豁免"保护（简化）
    S.goldOz = 0; S.debt = 0;
    if (S.stu && Y < 1976) S.stu = null;                              // 1976 年以后学生贷款很难通过破产免除
    S.flags.bankrupt = Y;
    addMark('bk', '申请个人破产');
    addA('rep', -10); addA('mood', -10);
    important.push(`⚖️ 你欠下的 ${money(owed)} 已经远远超过还款能力，只好申请个人破产。债务一笔勾销${lost ? '，出租房被拿去抵债' : ''}（自住房受保护）${S.stu ? '，但学生贷款不能免除' : ''}。之后 7 年里银行和券商都不会借钱给你，声誉也受了影响。`);
    lessons.push('个人破产');
  }

  // —— 指数
  S.cpiIdx *= 1 + M.cpi / 100;
  S.spIdx *= 1 + M.stk / 100;

  // —— 人：能力成长、学业、工作
  growAttrs(tb);
  schoolProgress(notes, important);
  jobProgress(M, notes, important, lessons);
  familyPost(M, notes, important, lessons);                                // 恋爱、配偶、生育、孩子、征兵、服役
  if (typeof lifeQuarter === 'function' && !S.dead) lifeQuarter(M, li, notes, important, lessons);   // 消费的效果、颜值、寿命
  if (typeof orgQuarter === 'function' && !S.dead) orgQuarter(M, notes, important, lessons);         // 组织的效果、工会罢工（deals.js）
  if (typeof eliteQuarter === 'function' && !S.dead) eliteQuarter(M, notes, important, lessons);     // 熟人、董事会、理事会、到期的事（elite.js）

  // —— 自动教训（每季最多一条）
  if (!lessons.length && S.unlocked.stocks){
    if (M.stk < -15 && stocksBefore > 0 && !marginCalled) lessons.push(`股市本季下跌 ${Math.abs(M.stk).toFixed(0)}%。你没有被强制卖出——只要不借钱、不恐慌，账面亏损就还有机会涨回来。`);
    else if (M.stk > 15 && stocksBefore <= 0 && S.age >= 21) lessons.push(`股市本季上涨 ${M.stk.toFixed(0)}%，你却没有持股。错过上涨也是一种代价（机会成本）。`);
  }
  if (!lessons.length && M.cpi > 2.5) lessons.push(`本季物价上涨 ${M.cpi.toFixed(1)}%（折合年率约 ${((Math.pow(1 + M.cpi / 100, 4) - 1) * 100).toFixed(0)}%）。现金和低息存款的购买力在缩水。`);
  if (!lessons.length && M.cpi < -2) lessons.push(`本季物价下跌 ${Math.abs(M.cpi).toFixed(1)}%（通缩）：现金的购买力反而在上升，欠债的人实际负担更重了。`);

  // —— 记录（先进入下一季度：这样黄金按本季季末的真实收盘价计入季末资产和净资产）
  if (Q === 4){ S.year++; S.q = 1; } else S.q++;
  const nw = netWorth();
  const after = snap();
  const oneoff = S.oneoff || []; S.oneoff = [];
  const rep = { Y, Q, M, wage, relief, spouse, tax, rentPay, living, wealthC, insPay, btxPay, housing: li.housing, fam, oneoff, mgr: mi ? { name:mi.name, adj:-mgrLoss, a:mi.a, b:mi.b, pro:!!mi.pro, stk:M.stk } : null, edge: selfEdge, inv: S.invLast || null,
    school, schoolLoan, upkeep, rentIn, rentCost, mortPay, marginInt, debtInt, stuPay, net,
    before, after, nwBefore, realBefore, nw, real: nw / S.cpiIdx, notes, lessons, important,
    dA: diffAttrs(attrsBefore, skBefore), energyLeft: S.energy };
  const ya = S.yacc;
  for (const k of ['wage','relief','spouse','tax','rentPay','living','wealthC','insPay','btxPay','upkeep','rentIn','rentCost','mortPay','marginInt','stuPay','net']) ya[k] = (ya[k] || 0) + rep[k];
  ya.school = (ya.school || 0) + schoolCash + schoolLoan;
  ya.famInc = (ya.famInc || 0) + fam.inc + fam.milPay; ya.famCost = (ya.famCost || 0) + fam.cost; ya.mgrLoss = (ya.mgrLoss || 0) + mgrLoss; ya.edge = (ya.edge || 0) + selfEdge;
  ya.oneoff = (ya.oneoff || 0) + oneoff.reduce((a, o) => a + o[1], 0);
  if (Q === 4){
    rep.annual = { ...ya, nwStart: S.yStartNW, nwEnd: nw, stk: yearReturn(Y, 'stk'), cpi: yearReturn(Y, 'cpi'), un: [1,2,3,4].reduce((a, q) => a + unempQ(Y, q), 0) / 4 };
    S.yacc = {}; S.yStartNW = nw;
  }
  mkt += oz0 * (goldPx() - px0) - marginInt + rentIn;                      // 金价涨跌、借钱买股的利息、房租收入也算投资的结果
  S.hist.push({ t: Y + Q / 4, sp: S.spIdx, nw, real: nw / S.cpiIdx, g: Math.round(mkt), c: compSnap(), gn: S.gen, ...histK() });
  S.lastReport = { Y, Q, net, nw, real: nw / S.cpiIdx, stk:M.stk, cpi:M.cpi, un:M.un };
  S.stage = 'pending';
  return rep;
}
// 维持保证金：权益跌破持仓市值的这个比例，券商就会强制平仓（1920 年代券商通常要求 10–20%；1934 年后交易所规则约 25%）
function maintMargin(y){ return y < 1934 ? 0.2 : 0.25; }
// 按现在的借款，股市在季度内跌多少会被强制平仓
function marginCallDrop(){
  if (!(S.loan > 0) || !(S.stocks > 0)) return null;
  const m = maintMargin(S.year), tr = S.loan / (1 - m);            // 持仓跌到 tr 时触发
  return Math.min(0, (tr / S.stocks - 1) * 100);
}
function yearReturn(y, k){ let f = 1; for (let q = 1; q <= 4; q++) f *= 1 + QM(y, q)[k] / 100; return (f - 1) * 100; }
// 资产构成（毛值，不扣负债），财富曲线用
function compSnap(){
  const r = Math.round;
  return { cs: r(S.cash + S.savings + S.mmf), bd: r(S.bonds), st: r(S.stocks + pickVal()), gd: r(goldVal()), re: r(houseVal()), ot: r(otherInvVal()),
           dt: r(S.loan + mortBal() + S.debt + stuBal()) };
}
// 个股（算进"股票"）· 其他投资：REITs、比特币、私人投资（第四阶段：invest.js、deals.js）
function pickVal(){ return typeof pickTotal === 'function' ? pickTotal() : 0; }
function otherInvVal(){ return typeof invOther === 'function' ? invOther() : 0; }
// 人生大事：画在财富曲线上
// 按比例分走的家产（交棒分给兄弟姐妹、离婚分财产）：记一个比例，财富曲线的参照线也按同样比例扣
function propK(f){ if (isFinite(f) && f >= 0) S.propK = (S.propK ?? 1) * Math.min(f, 5); }
function histK(){ const k = S.propK; delete S.propK; return k != null && Math.abs(k - 1) > 1e-4 ? { k: +k.toFixed(4) } : {}; }
function addMark(k, x){ (S.marks || (S.marks = [])).push({ t: +(S.year + (S.q - 0.5) / 4).toFixed(3), k, x: String(x).slice(0, 40) }); }
function snap(){ return { cash:S.cash, savings:S.savings, mmf:S.mmf, bonds:S.bonds, stocks:S.stocks - S.loan, picks:pickVal(), other:otherInvVal(), gold:goldVal(), house:houseVal() - mortBal(), debt:-(S.debt + stuBal()) }; }
function diffAttrs(a0, s0){
  const out = [];
  for (const k in S.a){ const d = S.a[k] - a0[k]; if (Math.abs(d) >= 0.3) out.push([k, d]); }
  for (const k in S.sk){ const d = S.sk[k] - (s0[k] || 0); if (Math.abs(d) >= 0.3) out.push([k, d]); }
  return out;
}

// ═════════ 能力成长 ═════════
const JOB_GROWTH = {
  sales:[['comm',0.6]], clerk:[['comm',0.2],['math',0.1]], teacher:[['comm',0.4]], banker:[['fin',0.5],['math',0.1]],
  accountant:[['math',0.25],['fin',0.3]], finance:[['fin',0.8],['math',0.15],['comm',0.2]], engineer:[['math',0.2],['create',0.25]],
  coder:[['math',0.2],['create',0.3]], manager:[['lead',0.6],['comm',0.3]], lawyer:[['comm',0.5],['rep',0.2]], doctor:[['rep',0.25]],
  postal:[['comm',0.1]], worker:[], farmhand:[['health',0.1]], nurse:[['comm',0.2]],
};
function addA(k, d){
  if (k in S.a) S.a[k] = r1(clamp(S.a[k] + d, 1, 99));
  else S.sk[k] = r1(clamp((S.sk[k] || 0) + d, 0, 99));
}
function learnRate(k){
  const ageF = S.age < 25 ? 1.3 : S.age > 45 ? 0.7 : 1;
  const moodF = S.a.mood < 30 ? 0.7 : 1;
  const mathF = ['math','fin','code','eng','finance','med'].includes(k) ? 0.7 + S.innate.math / 250 : 1;
  return ageF * moodF * mathF * (S.lifeFx && S.lifeFx.learn || 1);       // 教育培训的消费档次（买书、上课）
}
function schoolFields(){
  const sc = S.school; if (!sc || !sc.active) return [];
  return Object.keys(programGains(sc));
}
function growAttrs(tb){
  const rm = k => room(av(S, k));
  if (tb.study > 0) addA(S.time.focus, 0.25 * tb.study * rm(S.time.focus) * learnRate(S.time.focus));
  addA('net', 0.25 * tb.social * rm('net') - 0.4 + (((S.job && !S.job.suspended) || (S.school && S.school.active) || S.mil) ? 0.3 * rm('net') : 0));
  addA('comm', 0.03 * tb.social * rm('comm'));
  const aging = S.age < 30 ? 0 : S.age < 50 ? 0.15 : S.age < 65 ? 0.35 : 0.6;
  addA('health', 0.3 * tb.exercise * rm('health') - aging + (S.innate.body - 50) / 500);
  const rp = restPen(tb.rest);
  if (rp.s > 0){ addA('health', rp.health); addA('mood', rp.mood); } else if (tb.rest >= 30) addA('mood', 1);
  if (tb.work + tb.school > 60) addA('health', -0.4);
  S.a.mood = r1(S.a.mood + (58 - S.a.mood) * 0.08);
  const homemaker = isHomemaker();
  if (!S.job && !(S.school && S.school.active) && !homemaker && !S.mil && S.age < 65) addA('mood', -3);
  if (tb.social >= 5) addA('mood', 0.5);
  if (S.mil){ addA('health', 0.6 * rm('health')); addA('lead', 0.4 * rm('lead')); addA('comm', 0.1 * rm('comm')); }   // 军训：体能、纪律、带队
  if (S.job && !S.job.suspended){
    const j = S.job, f = OCC[j.key].field, part = j.partTime ? 0.5 : 1;
    S.exp[f] = (S.exp[f] || 0) + part;
    addA(f, 1.6 * rm(f) * learnRate(f) * part + (S.time.overtime ? 0.4 * rm(f) : 0));
    (JOB_GROWTH[j.key] || []).forEach(([k, dd]) => addA(k, dd * (dd > 0 ? rm(k) : 1)));
    if (j.level >= 1) addA('lead', 0.3 * rm('lead'));
  }
  // 不用就会忘：3 年不碰的技能每年衰减约 5%
  const used = new Set([S.job && !S.job.suspended && OCC[S.job.key].field, ...schoolFields(), S.time.study > 0 && S.time.focus, houseworkHours() + careHours() >= 5 && 'home'].filter(Boolean));
  const now = qi(S.year, S.q); S.skUsed = S.skUsed || {};
  for (const f of used) S.skUsed[f] = now;
  for (const f in S.sk) if (S.sk[f] > 0 && !used.has(f)){
    if (S.skUsed[f] == null) S.skUsed[f] = now;
    if (now - S.skUsed[f] >= 12) S.sk[f] = r1(S.sk[f] * 0.9873);       // 连续 3 年没用过才开始生疏，之后每年约 −5%
  }
}

// ═════════ 教育 ═════════
function programGains(sc){
  const P = PROGRAMS[sc.key], g = {};
  const addG = (obj, s = 1) => { for (const k in obj || {}) g[k] = (g[k] || 0) + obj[k] * s; };
  addG(P.gives.fields); addG(P.gives.attrs);
  if (P.gives.majorScale && sc.major){ const m = MAJORS[sc.major]; addG(m.fields, P.gives.majorScale); addG(m.attrs, P.gives.majorScale); }
  if (P.gives.field && sc.field) g[sc.field] = (g[sc.field] || 0) + P.gives.field;
  if (sc.key === 'ms'){ const f = hasCred(S,'ba:cs') || S.sk.code > S.sk.eng ? 'code' : 'eng'; delete g[f === 'code' ? 'eng' : 'code']; g[f] = 20; }
  return g;
}
// 入学申请：和求职同一套概率模型
function admitOdds(key, opts = {}){
  const P = PROGRAMS[key], Y = S.year;
  let score = 0; for (const [k, wt] of Object.entries(P.w)) score += wt * av(S, k);
  if (key === 'elite' && S.bg === 'rich' && S.gen === 0) score += 6;          // 校友子女、预科学校的推荐
  if (typeof eliteAdmitBonus === 'function') score += eliteAdmitBonus(key);  // 上一代是校友、家里捐过钱、寄宿学校、推荐信（elite.js）
  if (key === 'mba') score += 20 * (1 - Math.exp(-workYears(S) / 4)) - 6;      // 商学院看重工作经验
  let r = P.r(Y);
  if (S.gender === 'F' && P.fAccess) r *= tbl(P.fAccess, Y);
  if (S.gender === 'M' && key === 'nursing') r *= tbl(OCC.nurse.mA, Y);
  if (S.gender === 'F' && opts.major === 'eng') r *= tbl([[1925,0.35],[1970,0.6],[1990,0.9]], Y);
  r = clamp(r, 0.01, 0.98);
  if (!P.mu) return { p:1, score, r, T:0 };
  const T = P.mu + 15 * PhiInv(1 - r);
  const p = Phi((score - T) / 15);
  return { p, score, r, T, beat: Phi((score - P.mu) / 15) };
}
function nextStart(key){
  const P = PROGRAMS[key];
  if (P.n >= 8 && P.ft){                    // 学位项目：秋季（7–9 月这一季）开学
    if (S.q === 3) return qi(S.year, 3);
    return S.q < 3 ? qi(S.year, 3) : qi(S.year + 1, 3);
  }
  return qi(S.year, S.q);                   // 短期项目：本季就开始
}
function programCheck(key, opts = {}){
  const P = PROGRAMS[key];
  if (!programOpen(key, S.year)) return S.year < P.from ? `${P.from} 年才出现` : `${P.to} 年后就没有了`;
  if (S.mil) return '服役期间不能读书';
  if (S.school) return '你已经在读（或已录取）一个项目了';
  if (S.age >= 60 && P.n >= 8) return '年龄太大了';
  const r = P.req(S); if (r) return r;
  if (P.pickMajor && opts.major && MAJORS[opts.major].from > S.year) return `${MAJORS[opts.major].name}专业 ${MAJORS[opts.major].from} 年后才有`;
  return null;
}
function applyProgram(key, opts = {}){
  const P = PROGRAMS[key];
  const bad = programCheck(key, opts); if (bad) return { ok:false, msg:bad };
  if (P.pickMajor && !opts.major) return { ok:false, msg:'请先选专业' };
  if (P.pickField && !opts.field) return { ok:false, msg:'请先选方向' };
  if (!spend(ECOST.enroll)) return { ok:false, msg:'精力不够了' };
  const od = admitOdds(key, opts);
  const admitted = RNG() < od.p;
  if (!admitted) return { ok:true, admitted:false, odds:od };
  const startAt = nextStart(key);
  S.school = { key, major: opts.major || null, field: opts.field || null, startAt, active:false, done:0, perf:0,
               loan: !!opts.loan && loansOpen(S.year), jobPlan: opts.jobPlan || 'quit', y0:null, q0:null };
  if (startAt === qi(S.year, S.q)) startSchool();
  return { ok:true, admitted:true, odds:od, startAt };
}
function startSchool(){
  const sc = S.school, P = PROGRAMS[sc.key];
  sc.active = true; sc.y0 = S.year; sc.q0 = S.q;
  if (P.ft && S.job){
    if (sc.jobPlan === 'part' && !['doctor','lawyer','finance','manager'].includes(S.job.key)) S.job.partTime = true;
    else loseJob('quit');
  }
  if (P.board) S.withParents = false;
  fitTime();
}
function dropSchool(){
  if (!S.school) return { ok:false, msg:'你没有在读' };
  if (!spend(ECOST.drop)) return { ok:false, msg:'精力不够了' };
  const sc = S.school, P = PROGRAMS[sc.key];
  if (sc.active) S.cv.push({ t:'edu', key:sc.key, major:sc.major, field:sc.field, y0:sc.y0, q0:sc.q0, y1:S.year, q1:S.q, dropped:true });
  S.school = null;
  if (S.stu && !S.stu.repaying) S.stu.repaying = true;
  if (S.job) S.job.partTime = false;
  fitTime();
  return { ok:true, msg:`你退出了${P.name}` };
}
function schoolProgress(notes, important){
  const sc = S.school; if (!sc || !sc.active) return;
  const P = PROGRAMS[sc.key], g = programGains(sc);
  const eff = clamp(0.75 + S.time.study / 40 + (S.a.mood - 50) / 200 + (S.innate.math - 50) / 300, 0.5, 1.3);
  for (const k in g){ const cur = av(S, k); addA(k, g[k] / P.n * eff * Math.max(0.15, 1 - cur / 110)); }
  const perf = (S.a.math + S.a.comm) / 2 * 0.6 + S.innate.math * 0.2 + (S.a.mood - 50) * 0.2 + (S.time.study >= 5 ? 6 : 0) + randn() * 5;
  sc.perf = (sc.perf * sc.done + perf) / (sc.done + 1);
  sc.done++;
  if (sc.done >= P.n) graduate(important);
}
function graduate(important){
  const sc = S.school, P = PROGRAMS[sc.key], gv = P.gives;
  if (gv.cred){
    if (!S.creds.includes(gv.cred)) S.creds.push(gv.cred);
    if (gv.cred === 'ba' && sc.major) S.creds.push('ba:' + sc.major);
    if (gv.cred === 'phd' && sc.major && !S.creds.includes('phd:' + sc.major)) S.creds.push('phd:' + sc.major);
  }
  if (gv.elite && !S.creds.includes('elite')) S.creds.push('elite');
  if (gv.edu) S.edu = Math.max(S.edu, gv.edu);
  const honors = sc.perf >= 64 && P.n >= 4;
  if (honors) addA('rep', 4);
  S.cv.push({ t:'edu', key:sc.key, major:sc.major, field:sc.field, y0:sc.y0, q0:sc.q0, y1:S.year, q1:S.q, honors, elite:!!gv.elite, fem: S.gender === 'F' && sc.key === 'elite' && sc.y0 < 1969 });
  addMark('grad', `从${sc.key === 'elite' ? eliteName(S) : P.name}毕业`);
  important.push(`🎓 你从${sc.key === 'elite' ? eliteName(S) : P.name}${sc.major ? '（' + MAJORS[sc.major].name + '专业）' : ''}毕业了！${honors ? '成绩优异。' : ''}`);
  S.school = null;
  if (S.stu && !S.stu.repaying){ S.stu.repaying = true; S.stu.n = 40; }
  if (S.job) S.job.partTime = false;
  fitTime();
}

// ═════════ 求职 ═════════
function applyJob(key, lvl){
  if (S.mil) return { ok:false, msg:'服役期间不能找工作' };
  const bad = occCheck(S, key); if (bad) return { ok:false, msg:bad };
  if (S.job && S.job.key === key && !(lvl > S.job.level)) return { ok:false, msg:'你已经在做这份工作了' };
  if (S.apps.some(a => a.key === key)) return { ok:false, msg:'这一季已经投过这个岗位了' };
  if (lvl != null && lvl !== targetLevel(S, key) && !(typeof hunterLv === 'function' && hunterLv(S, key) >= lvl)) return { ok:false, msg:'这个级别的岗位只能通过猎头应聘' };
  if (!spend(ECOST.apply)) return { ok:false, msg:'精力不够了' };
  const od = jobOdds(S, key, S.year, S.q, lvl);
  S.stats.apps++;
  const app = { id: S.stats.apps, key, level: od.level, odds: od, stage:'screen' };
  if (RNG() < od.pScreen){ app.stage = 'interview'; }
  else app.stage = 'rejected';
  S.apps.push(app);
  return { ok:true, app };
}
function interview(id){
  const app = S.apps.find(a => a.id === id && a.stage === 'interview');
  if (!app) return { ok:false, msg:'找不到这次面试' };
  if (!spend(ECOST.interview)) return { ok:false, msg:'精力不够了' };
  S.stats.interviews++;
  // 面试当场重新计算（这一季的能力可能变了）
  const od = jobOdds(S, app.key, S.year, S.q, app.level);
  if (RNG() < od.pInterview){
    app.stage = 'offer'; S.stats.offers++;
    app.pf = offerPF(S, app.key, app.level);
    app.union = typeof drawUnion === 'function' ? drawUnion(app.key) : false;         // 这个岗位有没有工会（按行业的工会覆盖率）
    app.salary = occWage(S, app.key, app.level, S.year, app.pf) * (app.union ? 1 + unionPrem(app.key) : 1);
  } else app.stage = 'failed';
  return { ok:true, app };
}
function acceptOffer(id){
  const app = S.apps.find(a => a.id === id && a.stage === 'offer');
  if (!app) return { ok:false, msg:'这个录用通知已经失效了' };
  if (S.job) loseJob('quit');
  const sc = S.school;
  hireInto(S, app.key, app.level, app.pf, { union: app.union });
  if (sc && sc.active && PROGRAMS[sc.key].ft) S.job.partTime = true;
  app.stage = 'accepted';
  S.apps.filter(a => a.stage === 'offer').forEach(a => a.stage = 'declined');
  if (S.withParents && S.age >= 22) S.withParents = false;
  fitTime();
  return { ok:true, msg:`你成为了一名${OCC[app.key].titles[app.level]}！` };
}
function quitJob(){
  if (!S.job) return { ok:false, msg:'你没有工作' };
  if (!spend(ECOST.quit)) return { ok:false, msg:'精力不够了' };
  const t = curTitle(); loseJob('quit'); fitTime();
  return { ok:true, msg:`你辞去了${t}的工作（主动辞职拿不到失业救济）` };
}
function jobProgress(M, notes, important, lessons){
  if (!S.job || S.job.suspended) return;
  const j = S.job, o = OCC[j.key];
  if (o.to < END_YEAR && !occOpen(j.key, S.year + (S.q === 4 ? 1 : 0))){
    const t = curTitle(); loseJob('ended'); fitTime();
    important.push(`📭 ${o.name}到这里就结束了，你（${t}）需要另找工作。`);
    return;
  }
  if (typeof jobRules === 'function' && jobRules(M, notes, important, lessons)) return;   // 各职业的特殊规定：合同到期、年龄限制……（careers.js）
  const sc = jobScore(S, j.key, j.level, { promo:true }).s, mu = levelMu(j.key, j.level), z = (sc - mu) / 15;
  // 裁员：失业率 × 行业风险 × 历史裁员潮 × 表现
  const perfAdj = clamp(1 - 0.35 * z - (S.time.overtime ? 0.15 : 0), 0.35, 1.8);
  const pLay = M.un / 100 * o.risk * occLayoff(j.key, S.year, S.q, S) / 4 * perfAdj * (typeof unionLayoffMult === 'function' ? unionLayoffMult() : 1);
  if (RNG() < pLay){
    const t = curTitle();
    loseJob('laid-off'); addA('mood', -10); addA('rep', -2); fitTime();
    important.push(`😞 你被裁员了（${t}）。本季失业率 ${M.un.toFixed(1)}%。失业期间能拿到正常收入的 ${Math.round(reliefRate(S.year) * 100)}%（${S.year < 1933 ? '靠打零工和教会救济' : S.year < 1935 ? '靠新政的紧急救济' : '靠失业保险'}）。`);
    return;
  }
  // 满年限自动晋升（住院医师 3 年后成为主治医生）
  const yrsLv = (qi(S.year, S.q) - j.levelSince + 1) / 4;
  const st = j.level < 2 ? ladderStep(j.key, j.level) : null;
  if (st && st.mode === 'auto'){
    if (yrsLv >= st.yrs) promote(important, st.done);
    return;
  }
  if (S.q !== 4) return;
  j.pf = clamp(j.pf * (1 + 0.015 * clamp(z, -1.5, 2)), 0.7, 1.8);      // 年度调薪：表现越好涨得越多
  if (j.level >= 2 || j.partTime || j.denied) return;
  if (yrsLv < st.yrs) return;
  const p = promoOdds();
  if (RNG() < p.p){
    promote(important, st.done);
    if (st.lic && lessons) lessons.push('执照与职业门槛');
    if (st.mode === 'upout' && lessons) lessons.push('非升即走');
  } else if (p.mode === 'upout'){
    // 非升即走：评不上就得离开（还能再留几个季度找下家）
    j.denied = nowQ(); j.terminal = nowQ() + (st.grace || 2);
    addA('mood', -8);
    important.push(`🚪 ${st.out || '这次没有升上去，按惯例你得离开'}。合同做到 ${START_YEAR + Math.floor(j.terminal / 4)} 年${SEASON[j.terminal % 4 + 1]}季。`);
    if (lessons) lessons.push('非升即走');
  }
}
// 晋升的阶梯：每个职业每一级怎么升。careers.js 给各职业填写；没写的用默认值（和最初的规则一样：入门级满 2 年、中级满 4 年，和同级同事比）
const LADDER_DEF = [{ yrs:2, mode:'merit', base:0.6, off:12, lo:0.02, hi:0.6 }, { yrs:4, mode:'merit', base:0.03, off:36, lo:0.002, hi:0.03 }];
function ladderStep(key, level){ const L = OCC[key].ladder || []; return { ...(LADDER_DEF[level] || LADDER_DEF[1]), ...(L[level] || {}) }; }
// 有工会的工厂按资历晋升
const ladderMode = (j, st) => st.mode === 'merit' && st.union === 'seniority' && j.union ? 'seniority' : st.mode;
// 晋升概率（每年第 4 季度评一次）：金字塔越往上越窄
function promoOdds(){
  const j = S.job; if (!j) return null;
  const yrsLv = (qi(S.year, S.q) - j.levelSince + 1) / 4;
  if (j.level >= 2) return { p:0, why:'已经是最高一级' };
  const st = ladderStep(j.key, j.level), mode = ladderMode(j, st), need = st.yrs;
  if (mode === 'auto') return { p: yrsLv >= need ? 1 : 0, why: st.how || `满 ${need} 年自动晋升`, need, yrsLv, mode, st };
  if (j.denied) return { p:0, why:'这次没有评上，合同到期后就要离开', need, yrsLv, mode, st, denied:true };
  const o = OCC[j.key], sc = jobScore(S, j.key, j.level, { promo:true }).s + (S.time.overtime ? 4 : 0);
  // 和同样资历的同事比：默认入门级同事的平均竞争力约为 μ+12，中级同事约为 μ+36（多年经验 + 技能成长）；考试的区分度更高
  const z = (sc - (o.mu + st.off)) / (mode === 'exam' ? 12 : 15);
  let p = mode === 'seniority' ? st.base * (z > -1 ? 1 : 0.3) * (st.shock ? clamp(occShock(j.key, S.year, S.q), 0.4, 1.6) : 1)   // 资历制：表现不太差就按工龄升；航空公司扩张时快
        : st.base * Phi(z);
  p = clamp(p, st.lo, st.hi);
  const glass = S.gender === 'F' && j.level === 1 && S.year < 1980 && (mode === 'merit' || mode === 'upout');
  if (glass) p *= 0.5;                                                    // "玻璃天花板"
  if (j.partTime) p = 0;
  return { p: yrsLv >= need ? p : 0, pIf:p, z, need, yrsLv, glass, partTime:j.partTime, mode, st };
}
function promote(important, why){
  const j = S.job; j.level++; j.levelSince = qi(S.year, S.q); j.pf = clamp(j.pf * 1.03, 0.7, 1.8);
  if (j.key === 'doctor') S.flags.residencyDone = true;
  addA('rep', 4); addA('mood', 5);
  const t = OCC[j.key].titles[j.level];
  S.cv.push({ t:'award', y:S.year, q:S.q, text:`晋升为${t}` });
  important.push(`⬆️ ${why ? why + '，' : ''}你晋升为${t}！年薪约 ${money(jobWageAnnual())}。`);
}

// ═════════ 投资（每笔交易消耗精力） ═════════
function trade(asset, action, amt){
  const Y = S.year, Q = S.q;
  const mi = mgrInfo();
  if (mi) return { ok:false, msg:`理财现在交给了${mi.name}。想自己买卖，先在"🏠 家庭"里把理财收回来` };
  if (!(amt > 0) && action !== 'sellall') return { ok:false, msg:'请输入金额' };
  if (!S.unlocked[asset === 'stocks' && action === 'borrow' ? 'margin' : asset]) return { ok:false, msg:'还没解锁' };
  if (!canSpend(ECOST.trade)) return { ok:false, msg:'精力不够了，下季度再操作' };
  const c = commission(Y, Q);
  let msg = '';
  switch (asset){
    case 'savings':
      if (action === 'buy'){ if (amt > S.cash + 0.5) return { ok:false, msg:'现金不够' }; amt = Math.min(amt, S.cash); S.cash -= amt; S.savings += amt; }
      else { amt = Math.min(amt, S.savings); S.savings -= amt; S.cash += amt; } break;
    case 'mmf':
      if (action === 'buy'){ if (amt > S.cash + 0.5) return { ok:false, msg:'现金不够' }; amt = Math.min(amt, S.cash); S.cash -= amt; S.mmf += amt; }
      else { amt = Math.min(amt, S.mmf); S.mmf -= amt; S.cash += amt; } break;
    case 'bonds':
      if (action === 'buy'){ if (amt > S.cash + 0.5) return { ok:false, msg:'现金不够' }; amt = Math.min(amt, S.cash); S.cash -= amt; S.bonds += amt; }
      else { amt = Math.min(amt, S.bonds); S.bonds -= amt; S.cash += amt; } break;
    case 'stocks':
      if (action === 'buy'){ if (amt > S.cash + 0.5) return { ok:false, msg:'现金不够' }; amt = Math.min(amt, S.cash); S.cash -= amt; S.stocks += amt * (1 - c); if (c) msg = `佣金 ${money(amt * c)}`; }
      else if (action === 'sell'){
        amt = Math.min(amt, S.stocks); if (amt <= 0) return { ok:false, msg:'没有股票' };
        const repay = S.loan > 0 ? Math.min(S.loan, amt * S.loan / S.stocks) : 0;
        S.stocks -= amt; S.loan -= repay; S.cash += amt * (1 - c) - repay; if (c) msg = `佣金 ${money(amt * c)}`; }
      else if (action === 'borrow'){
        if (bankruptNow()) return { ok:false, msg:`你在 ${S.flags.bankrupt} 年破产过，7 年内券商不会借钱给你` };
        const eq = S.stocks - S.loan, lim = maxLeverage(Y) * eq;
        if (S.loan + amt > lim + 0.01) return { ok:false, msg:`最多还能借 ${money(Math.max(0, lim - S.loan))}（当前规则：借款 ≤ ${maxLeverage(Y)} × 你的股票权益）` };
        S.loan += amt; S.stocks += amt * (1 - c); }
      else if (action === 'repay'){ amt = Math.min(amt, S.loan); if (amt > S.cash + 0.5) return { ok:false, msg:'现金不够' }; S.cash -= amt; S.loan -= amt; }
      break;
    case 'gold': {
      if (Y < 1975) return { ok:false, msg:'1975 年起才能合法买卖黄金' };
      const px = goldQ(Y, Q);
      if (action === 'buy'){ if (amt > S.cash + 0.5) return { ok:false, msg:'现金不够' }; amt = Math.min(amt, S.cash); S.cash -= amt; S.goldOz += amt * 0.99 / px; msg = '金店差价 1%'; }
      else { amt = Math.min(amt, goldVal()); S.goldOz -= amt / px; S.cash += amt * 0.99; msg = '金店差价 1%'; }
      break; }
    default: return { ok:false, msg:'未知资产' };
  }
  spend(ECOST.trade);
  return { ok:true, msg };
}
// 房贷：首付比例 + 按收入的贷款上限（1975 年以前女性收入常被打折）
function loanMult(y){ return y < 1935 ? 2 : y < 1980 ? 2.5 : y < 2003 ? 3 : y <= 2007 ? 6 : 3.5; }
function creditIncome(){
  const pre = qi(S.year, S.q) < qi(1975, 4);
  let own = jobWageAnnual(), sp = spouseIncomeAnnual();
  if (pre && S.gender === 'F') own *= 0.5;          // 1975 年《平等信贷机会法》生效前：女性收入常常只算一半，单身女性往往需要男性联署
  if (pre && S.gender === 'M') sp *= 0.5;           // 妻子的收入同样被打折或不计
  const rent = rentals().reduce((a, p) => a + p.value * rentYield(S.year) / 100, 0) * 0.75;
  return { own, sp, rent, total: own + sp + rent, pre };
}
const bankruptNow = () => S.flags.bankrupt != null && S.year < S.flags.bankrupt + 7;
function mortgageLimit(){ const ci = creditIncome(); return { ...ci, bk: bankruptNow(), max: bankruptNow() ? 0 : ci.total * loanMult(S.year) - mortBal() }; }
function buyHouse(kind, mode){
  const price = S.housePx, Y = S.year;
  if (!S.unlocked[kind === 'home' ? 'home' : 'rental']) return { ok:false, msg:'还没解锁' };
  if (kind === 'home' && hasHome()) return { ok:false, msg:'你已经有自住房了，可以再买出租房' };
  if (!canSpend(ECOST.house)) return { ok:false, msg:`精力不够了（买房要 ${ECOST.house} 点精力）` };
  const va = kind === 'home' && mode === 'loan' && vaLoan();             // 退伍军人管理局（VA）担保的房贷：不用首付
  const dr = va ? 0 : kind === 'home' ? downRatio(Y) : downRatioInvest(Y);
  const down = mode === 'cash' ? price : price * dr;
  if (S.cash < down) return { ok:false, msg:`现金不够，需要 ${money(down)}` };
  if (mode === 'loan'){
    const lim = mortgageLimit();
    if (lim.bk) return { ok:false, msg:`你在 ${S.flags.bankrupt} 年破产过，7 年内银行不会给你房贷` };
    if (price - down > lim.max) return { ok:false, msg:`银行按你的收入最多再贷 ${money(Math.max(0, lim.max))}，这套房要贷 ${money(price - down)}${lim.pre && S.gender === 'F' ? '（1975 年以前，银行通常只按一半计算女性的收入）' : ''}` };
  }
  spend(ECOST.house);
  S.cash -= down;
  const p = { kind, value:price, bought:Y, mort:null };
  if (mode === 'loan'){ const t = mortgageTerms(Y); p.mort = { bal:price - down, rate:t.rate + (kind === 'rent' ? 0.005 : 0), type:t.type, n:t.years * 4 }; }
  S.props.push(p);
  addMark('house', kind === 'home' ? '买了自住房' : '买了一套出租房');
  if (kind === 'home') S.withParents = false;
  return { ok:true, msg: kind === 'home' ? `🏡 你买下了自己的房子！${va ? '（退伍军人 VA 贷款，零首付）' : ''}` : `🏘️ 你成了房东！现在有 ${rentals().length} 套出租房` };
}
// 换用途：搬进自己的出租房（不用再交房租，也不再收这套房的租金）；或者搬出自住房、把它租出去
function switchUse(i){
  const p = S.props[i]; if (!p) return { ok:false, msg:'没有这套房' };
  if (p.kind === 'rent' && hasHome()) return { ok:false, msg:'你已经有自住房了' };
  if (!canSpend(ECOST.move)) return { ok:false, msg:`精力不够了（搬家要 ${ECOST.move} 点精力）` };
  spend(ECOST.move);
  p.kind = p.kind === 'home' ? 'rent' : 'home';
  if (p.kind === 'home'){ S.withParents = false; return { ok:true, msg:'🏡 你搬进了这套房子：从此不用交房租，也不再收这套房的租金' }; }
  return { ok:true, msg:'🏘️ 你搬了出去，把这套房子租给别人收租金；你自己改成租房住' };
}
function sellHouse(i){
  const p = S.props[i]; if (!p) return { ok:false, msg:'没有这套房' };
  if (!canSpend(ECOST.house)) return { ok:false, msg:`精力不够了（卖房要 ${ECOST.house} 点精力）` };
  spend(ECOST.house);
  const v = p.value * 0.95 - (p.mort ? p.mort.bal : 0);
  S.cash += v; S.props.splice(i, 1);
  addMark('sell', p.kind === 'home' ? '卖掉了自住房' : '卖掉了一套出租房');
  return { ok:true, msg:`卖房到手 ${money(v)}（扣 5% 中介费）` };
}

// ═════════ 投资方式逐步解锁 ═════════
// 节奏：第 2 季讲储蓄，第 3 季讲时间，第 4 季国债，第 5 季股票，第 6 季恋爱（财商高的人国债、股票各早一季）
const UNLOCKS = [
  { k:'bonds',  when:()=> qi(S.year, S.q) >= qi(1925, 4) || (S.a.fin >= 40 && qi(S.year, S.q) >= 1) },
  { k:'stocks', when:()=> qi(S.year, S.q) >= qi(1926, 1) || (S.a.fin >= 45 && qi(S.year, S.q) >= 2) },
  { k:'home',   when:()=> S.age >= 21 || S.married || S.cash + S.savings > S.housePx * 0.5 },
  { k:'rental', when:()=> S.unlocked.home && (qi(S.year, S.q) >= qi(1927, 1) || S.a.fin >= 50) },
  { k:'margin', when:()=> S.unlocked.stocks && qi(S.year, S.q) >= qi(1927, 2) },
  { k:'mmf',    when:()=> S.year >= 1972 },
  { k:'gold',   when:()=> S.year >= 1975 },
  { k:'mayday', when:()=> qi(S.year, S.q) >= qi(1975, 2) && S.unlocked.stocks, info:true },
  { k:'index',  when:()=> qi(S.year, S.q) >= qi(1976, 3) && S.unlocked.stocks, info:true },
  { k:'dating', when:()=> qi(S.year, S.q) >= qi(START_YEAR + 1, 2) || S.gen > 0, life:true },
  { k:'family', when:()=> S.married, life:true },
  { k:'draft',  when:()=> S.gender === 'M' && !!draftPeriod(S.year, S.q), life:true },
];
// 新的投资方式：开局第一季不出现，头五年每季最多出现一种（一次只学一样）；人生阶段和市场新闻不受限制
function checkUnlocks(){
  const out = [], t = qi(S.year, S.q);
  let inv = 0;
  for (const u of UNLOCKS){
    if (S.unlocked[u.k] || !u.when()) continue;
    // 开局的头几年（第一代，1930 年以前）新的投资方式一季最多出一个，第一季一个都不出；之后完全按历史
    if (!u.life && !u.info && S.gen === 0 && t < qi(START_YEAR + 5, 1)){
      if (t === 0) continue;
      if (inv >= 1) continue;
      inv++;
    }
    S.unlocked[u.k] = true; out.push(u.k);
  }
  return out;
}
// 截至目前的历史统计（不剧透未来）
function histStats(kind){
  const end = qi(S.year, S.q); if (end < 4) return null;
  let f = 1, cpi = 1, peak = 1, mdd = 0, worst = 0, wq = '', best = 0, bq = '';
  for (let i = 0; i < end; i++){
    const y = START_YEAR + Math.floor(i / 4), q = i % 4 + 1, M = QM(y, q);
    const r = kind === 'stocks' ? M.stk : kind === 'bonds' ? M.bond : kind === 'savings' ? savingsRate(y) / 4 : kind === 'mmf' ? M.rf : kind === 'house' ? M.house : kind === 'gold' ? (M.gold1 / M.gold0 - 1) * 100 : 0;
    f *= 1 + r / 100; cpi *= 1 + M.cpi / 100;
    peak = Math.max(peak, f); mdd = Math.min(mdd, f / peak - 1);
    if (r < worst){ worst = r; wq = `${y} 年${SEASON[q]}`; }
    if (r > best){ best = r; bq = `${y} 年${SEASON[q]}`; }
  }
  const yrs = end / 4;
  return { yrs, ann: (Math.pow(f, 1 / yrs) - 1) * 100, real: (Math.pow(f / cpi, 1 / yrs) - 1) * 100, mdd: mdd * 100, worst, wq, best, bq, mult: f };
}

// ═════════ 事件调度 ═════════
function eventsFor(y, q, phase){
  return EVENTS.filter(e => e.year === y && e.phase === phase && evQ(e) === q && !e.skip2 && (!e.cond || e.cond(S)));
}

// ═════════ 季度流程 ═════════
function beginQuarter(){
  if (S.year > END_YEAR) return { end:true };
  if (S.dead) return { death:true };
  const hd = handoverDue(); if (hd) return { handover:hd };
  S.age = S.year - S.born;
  S.apps = [];
  const important = [];
  familyBegin(important);                                                  // 退伍、征兵抽签、继承人
  if (typeof dealBegin === 'function') dealBegin(important);               // 本季的私人投资机会（deals.js）
  if (typeof eliteBegin === 'function') eliteBegin(important);             // 有钱以后才会碰到的事、熟人介绍的投资（elite.js）
  if (typeof intelBegin === 'function') intelBegin();                        // 这一季圈内的市场风声（intel.js）
  if (S.school && !S.school.active && S.school.startAt <= qi(S.year, S.q)){
    startSchool();
    const P = PROGRAMS[S.school.key];
    important.push(`🎒 ${S.school.key === 'elite' ? eliteName(S) : P.name}开学了！每周上课约 ${P.hours} 小时。`);
  }
  if (S.year === 1940 && S.q === 4 && S.job && S.job.key === 'worker') important.push('⏱️ 《公平劳动标准法》的工时上限降到每周 40 小时，超出部分要付 1.5 倍加班费。');
  const ei = energyInfo();
  S.energyMax = ei.cap; S.energy = ei.energy; S.eDrain = ei.drains; S.ecap = ei;
  S.flags.overdrawn = 0;
  const unlocks = checkUnlocks();
  const events = eventsFor(S.year, S.q, 'pre');
  S.stage = 'act';
  return { events, unlocks, important };
}
function endQuarter(){
  const y = S.year, q = S.q;
  const report = simulateQuarter();
  const events = eventsFor(y, q, 'post');
  return { report, events };
}
// 快进：什么都不做，直到出现事件、重要变化或需要你做决定
function fastForward(maxQ = 404){
  const nw0 = netWorth(), real0 = realNW(), y0 = S.year, q0 = S.q, log = [];
  let n = 0, br = null;
  while (n < maxQ){
    const er = endQuarter(); n++;
    er.report.important.forEach(m => log.push(`${er.report.Y} 年${SEASON[er.report.Q]}：${m}`));
    if (S.year > END_YEAR) return { n, log, nw0, real0, y0, q0, er, end:true };
    if (er.events.length || er.report.important.length || S.pending.length || S.dead) return { n, log, nw0, real0, y0, q0, er };
    br = beginQuarter();
    if (br.death || br.handover || br.events.length || br.unlocks.length || br.important.length || S.pending.length) return { n, log, nw0, real0, y0, q0, br };
    if (!S.job && !S.school && !S.mil && !isHomemaker() && S.age < 65 && (S.unempQ <= 1 || S.unempQ % 4 === 0)) return { n, log, nw0, real0, y0, q0, br, idle:true };
  }
  return { n, log, nw0, real0, y0, q0, br };
}

// ═════════ 存档 ═════════
function save(){ try{ localStorage.setItem(SAVE_KEY2, JSON.stringify(S)); }catch(e){} }
function load(){ try{ const st = JSON.parse(localStorage.getItem(SAVE_KEY2)); return st ? migrateSave(st) : null; }catch(e){ return null; } }
