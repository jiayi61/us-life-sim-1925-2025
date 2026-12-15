// ═══════════════════════════════════════════════════════════════
// v2 第七阶段：豪门与人脉
//   财富阶层 · 具体的熟人（人脉）和他们能帮的忙 · 有钱以后才会碰到的随机事件 · 逐年真实的联邦遗产税
// 依赖 engine.js / family.js / deals.js；这里不碰页面（DOM）
// ═══════════════════════════════════════════════════════════════

const DW = y => (D[y] || D[y > 2000 ? 2025 : 1925]).wage;   // 游戏结束后（2026 年）也不出错
const EW = () => DW(S.year);
const rnd$ = x => x >= 1e6 ? Math.round(x / 1e4) * 1e4 : x >= 1e4 ? Math.round(x / 100) * 100 : Math.round(x / 10) * 10;
const investableE = () => typeof investable === 'function' ? investable() : Math.max(0, S.cash) + S.savings + S.mmf + S.bonds + Math.max(0, S.stocks - S.loan);
const canPayE = x => investableE() >= x;
function payE(x, label){ if (typeof dealPay === 'function') dealPay(x); else payFrom(S, x); oneoff(label, -x); }   // 现金、储蓄、货币基金依次扣；不够就变成负数，季度结算时自动变卖
function gainE(x, label){ S.cash += x; oneoff(label, x); }
const kidById = id => (S.kids || []).find(k => k.id === id);
const taG = g => g === 'F' ? '她' : '他';
const pcE = p => Math.round(p * 100) + '%';

// ═════════ 财富阶层 ═════════
// 门槛来自美联储 2022 年《消费者金融调查》（SCF）的家庭净资产分位数：前 25% 约 $658,000、前 10% 约 $1,938,000、
// 前 1% 约 $13,670,000、前 0.1% 约 $61,800,000。游戏把它们换算成"当年平均工资的多少倍"，再用到每一年
// （近似：1920 年代的财富比现在还集中，1950–70 年代平均得多）
const SCF22 = [0, 658000, 1938000, 13670000, 61800000];
const WTIER = [
  { name:'普通人家', icon:'🏠', pct:'' },
  { name:'殷实人家', icon:'🏡', pct:'约前 25%' },
  { name:'富裕阶层', icon:'💰', pct:'约前 10%' },
  { name:'豪门', icon:'🏛️', pct:'约前 1%' },
  { name:'顶级豪门', icon:'👑', pct:'约前 0.1%' },
];
const tierLine = (i, y = S.year) => SCF22[i] / D[2022].wage * DW(y);
function eliteTier(nw = netWorth()){ let t = 0; for (let i = 1; i < SCF22.length; i++) if (nw >= tierLine(i)) t = i; return t; }

// ═════════ 存档字段 ═════════
function ensureElite(st = S){
  if (!st) return;
  const E = st.elite = st.elite || {};
  E.seen = E.seen || {}; E.contacts = E.contacts || []; E.nextC = E.nextC || 1; E.todo = E.todo || []; E.boards = E.boards || []; E.log = E.log || [];
  if (E.maxTier == null) E.maxTier = 0;
}

// ═════════ 人脉：具体的熟人 ═════════
// 社会学家格兰诺维特（Granovetter）1970 年代初调查波士顿郊区换工作的专业和管理人员：一半以上靠熟人介绍找到新工作，
// 这些熟人里只有约 17% 是经常见面的，其余是"偶尔见面"或"一年见一次"的人——"弱关系的力量"
const CROLE = {
  exec:    { name:'企业高管', icon:'👔', t:['部门经理','公司副总裁','董事长'], occ:['manager','sales','finance','accountant','engineer','adman','consultant','clerk','insurance','coder','datasci'], fav:['job','deal'] },
  banker:  { name:'银行家', icon:'🏦', t:['分行经理','银行副总裁','银行行长'], occ:['banker','finance','accountant','clerk','insurance','realtor'], fav:['job','deal'] },
  lawyer:  { name:'律师', icon:'⚖️', t:['律师','律所合伙人','知名大律师'], occ:['lawyer','clerk'], fav:['job','legal'] },
  doctor:  { name:'医生', icon:'🩺', t:['医生','主任医师','名医'], occ:['doctor','nurse','pharmacist','dentist'], fav:['job','health'] },
  pol:     { name:'政界人士', icon:'🏛️', t:['市议员','州议员','国会议员'], occ:['postal','police','firefighter','teacher','clerk','wpa'], fav:['job','pol'] },
  prof:    { name:'大学教授', icon:'🎓', t:['教授','系主任','名校校董'], occ:['professor','scientist','teacher','journalist'], fav:['job','school'] },
  society: { name:'社交名流', icon:'🥂', t:['俱乐部会员','社交名媛','名门望族的家长'], occ:['adman','journalist','realtor','architect'], fav:['intro','job'] },
  foreman: { name:'工头', icon:'🏭', t:['工头','车间主任','厂长'], occ:['worker','electrician','trucker','miner','operator','farmhand'], fav:['job'] },
  owner:   { name:'生意人', icon:'🏪', t:['店主','连锁店老板','本地富商'], occ:['retail','restaurant','sales','clerk','realtor'], fav:['job','deal'] },
};
const SURN = ['史密斯','约翰逊','威廉斯','布朗','米勒','戴维斯','威尔逊','安德森','泰勒','摩尔','马丁','怀特','哈里斯','克拉克','刘易斯','沃克','霍尔','艾伦','赖特','斯科特',
  '格林','贝克','亚当斯','纳尔逊','希尔','坎贝尔','米切尔','罗伯茨','卡特','菲利普斯','埃文斯','特纳','帕克','柯林斯','斯图尔特','墨菲','库克','摩根','库珀','里德',
  '贝利','凯利','霍华德','沃德','理查森','伍德','沃森','布鲁克斯','班尼特','格雷','休斯','普莱斯','桑德斯','罗斯','福斯特','惠特曼','卡伯特','洛厄尔','温斯洛普','范伦'];
const cTitle = c => CROLE[c.role].t[c.lvl - 1];
const cLabel = c => `${CROLE[c.role].icon} ${c.name}（${cTitle(c)}）`;
const occNames = role => CROLE[role].occ.filter(k => OCC[k]).slice(0, 4).map(k => OCC[k].name).join('、');
const femShare = (role, y) => role === 'society' ? 0.7 : tbl([[1925,0.03],[1970,0.08],[2000,0.3],[2025,0.4]], y);
function addContact(role, lvl, from, close = 50, g){
  ensureElite(S);
  const E = S.elite, y = S.year;
  g = g || (RNG() < femShare(role, y) ? 'F' : 'M');
  const born = y - clamp(Math.round(S.age + 3 + randn() * 8), 24, 80);
  const used = E.contacts.map(c => c.name);
  let name; for (let i = 0; i < 6; i++){ name = `${pick(namesFor(born, g))}·${pick(SURN)}`; if (!used.includes(name)) break; }
  const c = { id: E.nextC++, name, g, role, lvl: clamp(lvl, 1, 3), from, close: clamp(Math.round(close), 10, 100), met: nowQ(), used: -99, tq: -1 };
  E.contacts.push(c);
  if (E.contacts.length > 12){ E.contacts.sort((a, b) => b.close - a.close); E.contacts.length = 12; }
  return c;
}
const contactBy = id => S.elite.contacts.find(c => c.id === id);
const treatCost = c => rnd$((0.004 + 0.006 * c.lvl) * EW());
function treatContact(id){
  ensureElite(S);
  const c = contactBy(id); if (!c) return { ok:false, msg:'找不到这个人' };
  if (c.tq === nowQ()) return { ok:false, msg:'这一季已经请过了' };
  const cost = treatCost(c);
  if (Math.max(0, S.cash) + S.savings < cost) return { ok:false, msg:`现金和储蓄不够（要 ${money(cost)}）` };
  if (!spend(3)) return { ok:false, msg:'精力不够了' };
  payE(cost, `🍽️ 请${c.name}吃饭、送礼`);
  c.tq = nowQ(); c.close = Math.min(100, c.close + 12);
  return { ok:true, msg:`你请${c.name}吃了顿饭，关系近了一些（${Math.round(c.close)}）` };
}
// 请熟人帮忙：关系要够近（50 以上），每个人两年最多帮一次，会用掉一些情分
const FAVOR = {
  job:    { name:'推荐工作', icon:'💼' },
  deal:   { name:'介绍投资机会', icon:'📈' },
  health: { name:'找最好的专家看病', icon:'🩺' },
  legal:  { name:'帮你做遗产规划', icon:'📜' },
  pol:    { name:'推荐你进政府顾问委员会', icon:'🏛️' },
  school: { name:'给孩子写推荐信', icon:'✉️' },
  intro:  { name:'介绍上流社会的朋友', icon:'🥂' },
};
// 地位高的熟人（第 2、3 级）帮忙找工作，不只是"推荐"：直接安排一个职位（本季有效的录用通知），不用投简历、不用面试。
// 生意圈的：第 2 级按你自己能进的级别安排，第 3 级（董事长、行长、名医……）对在这一行干过两年以上的人能高一级，但最多到中间一级（最高一级要靠自己干出来）。
// 政界的：打个招呼，各行业的大公司都会给面子，按你自己能进的级别保证录用；
// 公职（政府机关、公立学校、警察局……）还能往上提：州议员高一级、国会议员高两级，按资历排队的单位也能插进去——这就是"政治任命"
// （1970 年以前，各地邮政局长由总统根据本地国会议员的推荐任命）。
const GOV_OCC = ['postal', 'teacher', 'police', 'firefighter', 'clerk', 'lawyer'];
const favPF = (k, lv) => clamp(Math.exp(0.012 * (jobScore(S, k, lv).s - levelMu(k, lv))), 0.75, 1.55) * 1.05;
function favorJobPlan(c){
  if (!c || c.lvl < 2 || S.mil) return null;
  const pol = c.role === 'pol';
  const keys = pol ? Object.keys(OCC) : CROLE[c.role].occ;
  const curW = S.job ? jobWageAnnual() : 0;
  let best = null;
  for (const k of keys){
    const o = OCC[k]; if (!o || occCheck(S, k)) continue;
    if (k === 'doctor' && !S.flags.residencyDone) continue;
    const gov = pol && GOV_OCC.includes(k);
    const base = targetLevel(S, k);
    let lv = base + (o.noLateral && !gov ? 0 : pol ? (gov ? (c.lvl >= 3 ? 2 : 1) : 0) : fieldYears(S, o.field) >= 2 ? c.lvl - 2 : 0);
    if (!gov && !(typeof bestLevel === 'function' && bestLevel(S, k) >= lv)) lv = Math.min(lv, Math.max(base, o.titles.length - 2));
    if (o.licLv && !(typeof bestLevel === 'function' && bestLevel(S, k) >= o.licLv)) lv = Math.min(lv, o.licLv - 1);
    lv = clamp(lv, 0, o.titles.length - 1);
    if (S.job && S.job.key === k && lv <= S.job.level) continue;
    const pf = favPF(k, lv), w = occWage(S, k, lv, S.year, pf);
    if (w <= curW * 1.05) continue;
    if (!best || w > best.w) best = { k, lv, pf, w };
  }
  return best;
}
// 孩子在私立幼儿园、私立学校（培养方式"精英"、3–17 岁）或寄宿学校：家长圈子
function schoolCircle(){
  const ks = (typeof kidsHome === 'function' ? kidsHome() : []).filter(k => kidAge(k) >= 3 && kidAge(k) < 18 && (k.inv === 'elite' || (k.prep && k.prep.fee)));
  return { n: ks.length, prep: ks.some(k => k.prep && k.prep.fee), kid: ks.length ? ks[0].name : '' };
}
function favorCheck(c, f){
  if (!c) return '找不到这个人';
  if (!CROLE[c.role].fav.includes(f)) return '这个人帮不了这个忙';
  if (c.close < 50) return `关系还不够近（${Math.round(c.close)}，要 50 以上）`;
  if (nowQ() - c.used < 8) return `${c.name}最近刚帮过你，过一阵再开口吧`;
  switch (f){
    case 'deal': return S.unlocked.stocks && investableE() >= 0.6 * EW() ? null : '要先了解股票，手头还要有一笔闲钱（至少半年工资）';
    case 'school': return liveKids().some(k => kidAge(k) >= 12 && kidAge(k) < 18) ? null : '家里要有 12–17 岁的孩子';
    case 'legal': return S.elite.trust ? '你已经做过遗产规划了' : eliteTier() >= 1 ? null : '家产不多，用不着';
    case 'job': return S.mil ? '服役期间用不上' : c.lvl >= 2 && !favorJobPlan(c) ? `以你现在的学历和经历，${c.g === 'F' ? '她' : '他'}能安排的职位都不比你现在的好` : null;
  }
  return null;
}
function askFavor(id, f){
  ensureElite(S);
  const c = contactBy(id), bad = favorCheck(c, f); if (bad) return { ok:false, msg:bad };
  if (!spend(4)) return { ok:false, msg:'精力不够了' };
  c.used = nowQ(); c.close = Math.max(10, c.close - 20);
  const E = S.elite, b = 4 + 4 * c.lvl;
  switch (f){
    case 'job':
      if (c.lvl >= 2){
        const pl = favorJobPlan(c), un = typeof drawUnion === 'function' ? drawUnion(pl.k) : false;
        S.stats.apps++; S.stats.offers++;
        S.apps = S.apps.filter(a => a.key !== pl.k);
        S.apps.push({ id: S.stats.apps, key: pl.k, level: pl.lv, stage:'offer', pf: pl.pf, union: un, via: c.name,
          salary: pl.w * (un && typeof unionPrem === 'function' ? 1 + unionPrem(pl.k) : 1), odds: { pScreen: 1, pInterview: 1 } });
        return { ok:true, msg:`${c.name}打了几个电话：${OCC[pl.k].name}直接给你发了录用通知——${OCC[pl.k].titles[pl.lv]}，年薪约 ${money(pl.w)}。这一季内去"💼 事业"里决定接不接。` };
      }
      E.ref = { id:c.id, name:c.name, occ: CROLE[c.role].occ.filter(k => OCC[k]), b, until: nowQ() + 4 };
      return { ok:true, msg:`${c.name}答应帮你留意：一年内应聘${occNames(c.role)}等工作，"熟人推荐"可以加 ${b} 分` };
    case 'deal': E.dealTip = { name:c.name, title:cTitle(c), role:c.role, until: nowQ() + 2 }; return { ok:true, msg:`${c.name}说有好项目会先想到你（未来两个季度内）` };
    case 'health': { const g = Math.max(0, Math.min(3 * c.lvl, 95 - S.a.health)); addA('health', g); addA('mood', 2); return { ok:true, msg:`${c.name}帮你约到了最好的专家，做了一次全面检查（健康 +${g.toFixed(0)}）` }; }
    case 'legal': E.trust = { relief: trustRelief(), y: S.year, by: c.name }; return { ok:true, msg:`${c.name}没收律师费，帮你设计了家族信托和每年的免税赠与：以后交班时，遗产税大约能少交 ${Math.round(trustRelief() * 100)}%` };
    case 'pol': addA('rep', 2 + c.lvl); addA('net', 2); return { ok:true, msg:`${c.name}推荐你进了一个政府顾问委员会：声誉 +${2 + c.lvl}` };
    case 'school': E.letter = { b: 2 + 2 * c.lvl, until: nowQ() + 28, name: c.name }; return { ok:true, msg:`${c.name}答应给你的孩子写推荐信：以后申请名校或研究生院时加 ${2 + 2 * c.lvl} 分` };
    case 'intro':
      if (!S.married && S.unlocked.dating && S.dating && typeof makeCandidate === 'function'){
        const cand = makeCandidate('club'); cand.know = Math.max(cand.know, 0.6); cand.chem += 4; S.dating.pool.push(cand);
        return { ok:true, msg:`${c.name}在家里办了个小晚宴，介绍你认识了${cand.name}（${cand.age} 岁，${candJob(cand)}）——去"💞 恋爱"里看看` };
      }
      addA('rep', 1); addA('mood', 3); addA('net', 2);
      return { ok:true, msg:`${c.name}带你去了几场私人晚宴，你认识了不少城里的体面人家（人脉 +2）` };
  }
  return { ok:false, msg:'未知' };
}
// 求职时熟人带来的推荐分（careers.js 的"熟人推荐"渠道取最好的一个）
function contactRefBonus(key){
  if (!S.elite) return { b:0, src:null };
  const E = S.elite, now = nowQ(); let best = { b:0, src:null };
  if (E.ref && now <= E.ref.until && E.ref.occ.includes(key)) best = { b:E.ref.b, src:`${E.ref.name}的推荐` };
  for (const c of E.contacts) if (c.close >= 50 && CROLE[c.role].occ.includes(key)){ const b = 2 + 2 * c.lvl; if (b > best.b) best = { b, src:`熟人${c.name}` }; }
  return best;
}
// 申请名校、研究生院时的加分：校友子女、捐款、寄宿学校、推荐信
function eliteAdmitParts(key){
  const out = [];
  if (!S.elite) return out;
  const E = S.elite, now = nowQ();
  if (key === 'elite'){
    const last = S.genLog && S.genLog[S.genLog.length - 1];
    if (S.gen >= 1 && last && (last.creds || []).includes('elite')) out.push(['校友子女', 6]);
    if (E.heirFx && E.heirFx.name === S.name && E.heirFx.born === S.born){ if (E.heirFx.legacy) out.push(['家里给学校捐过大钱', 10]); if (E.heirFx.prep) out.push(['寄宿学校毕业', 4]); }
  }
  if (E.letter && now <= E.letter.until && ['elite','law','med','mba','ms','phd'].includes(key)) out.push([`${E.letter.name}的推荐信`, E.letter.b]);
  return out;
}
function eliteAdmitBonus(key){ return eliteAdmitParts(key).reduce((a, x) => a + x[1], 0); }
const eliteAdmitWhy = key => eliteAdmitParts(key).map(([t, b]) => `${t} +${b}`).join('、');

// ═════════ 遗产税：逐年的起征点和最高税率 ═════════
// Tax Foundation《联邦遗产税和赠与税 1916–2014》、国会研究处 2024 年报告；2025 年起征点 $1,399 万。
// 1942–1976 年按当时的累进税率表（$60,000 起征，3%–77%）；1977 年起按"统一税率表"（18% 起，最高税率逐年不同），
// 起征点是"统一抵免额"折算的免税额；1942 年以前按 1942 年税率表的形状、按当年的最高税率等比例缩放（近似）
const EST_EX = [[1925,50000],[1926,100000],[1932,50000],[1935,40000],[1942,60000],[1977,120667],[1978,134000],[1979,147333],[1980,161563],[1981,175625],
  [1982,225000],[1983,275000],[1984,325000],[1985,400000],[1986,500000],[1987,600000],[1998,625000],[1999,650000],[2000,675000],[2002,1000000],[2004,1500000],
  [2006,2000000],[2009,3500000],[2011,5000000],[2012,5120000],[2013,5250000],[2014,5340000],[2015,5430000],[2016,5450000],[2017,5490000],[2018,11180000],
  [2019,11400000],[2020,11580000],[2021,11700000],[2022,12060000],[2023,12920000],[2024,13610000],[2025,13990000]];
const EST_TOP = [[1925,0.40],[1926,0.20],[1932,0.45],[1934,0.60],[1935,0.70],[1941,0.77],[1977,0.70],[1982,0.65],[1983,0.60],[1984,0.55],[2002,0.50],[2003,0.49],
  [2004,0.48],[2005,0.47],[2006,0.46],[2007,0.45],[2010,0],[2011,0.35],[2013,0.40]];
const EST_42 = [[0,0.03],[5e3,0.07],[1e4,0.11],[2e4,0.14],[3e4,0.18],[4e4,0.22],[5e4,0.25],[6e4,0.28],[1e5,0.30],[2.5e5,0.32],[5e5,0.35],[7.5e5,0.37],[1e6,0.39],
  [1.25e6,0.42],[1.5e6,0.45],[2e6,0.49],[2.5e6,0.53],[3e6,0.56],[3.5e6,0.59],[4e6,0.63],[5e6,0.67],[6e6,0.70],[7e6,0.73],[8e6,0.76],[1e7,0.77]];
const EST_77 = [[0,0.18],[1e4,0.20],[2e4,0.22],[4e4,0.24],[6e4,0.26],[8e4,0.28],[1e5,0.30],[1.5e5,0.32],[2.5e5,0.34],[5e5,0.37],[7.5e5,0.39],[1e6,0.41],
  [1.25e6,0.43],[1.5e6,0.45],[2e6,0.49],[2.5e6,0.53],[3e6,0.57],[3.5e6,0.61],[4e6,0.65],[4.5e6,0.69],[5e6,0.70]];
const stepTbl = (tb, y) => { let v = tb[0][1]; for (const [yy, x] of tb) if (y >= yy) v = x; return v; };
const estEx = (y = S.year) => stepTbl(EST_EX, y), estTop = (y = S.year) => stepTbl(EST_TOP, y);
function schedTax(tb, x, cap = 1){
  let t = 0;
  for (let i = 0; i < tb.length; i++){ const lo = tb[i][0], hi = i + 1 < tb.length ? tb[i + 1][0] : Infinity; if (x <= lo) break; t += (Math.min(x, hi) - lo) * Math.min(tb[i][1], cap); }
  return t;
}
function estateTaxV2(y, nw){
  const ex = estEx(y), top = estTop(y);
  if (top <= 0 || nw <= ex) return 0;
  if (y < 1942) return schedTax(EST_42, nw - ex) * top / 0.77;
  if (y < 1977) return schedTax(EST_42, nw - ex);
  return Math.max(0, schedTax(EST_77, nw, top) - schedTax(EST_77, ex, top));
}
// 做过遗产规划（信托、每年的免税赠与）能少交的比例（游戏估计）：1977 年以前赠与税只有遗产税的四分之三；
// 1986 年以前还可以用"跳代信托"；之后靠设保留年金信托（GRAT）、家族有限合伙的估值折扣等办法
const trustRelief = (y = S.year) => y < 1977 ? 0.25 : y < 1987 ? 0.3 : 0.35;
function estateRelief(){ return S.elite && S.elite.trust ? 1 - S.elite.trust.relief : 1; }
const estWhy = () => '联邦遗产税 1916 年开征。最高税率：1926–1931 年 20%，1935 年 70%，1941–1976 年 77%（起征点只有 $60,000），1984–2001 年 55%，2013 年起 40%；起征点 2002 年 $100 万，2013 年 $525 万，2025 年 $1,399 万（Tax Foundation、国会研究处）。'
  + '有钱人家一直在用合法的办法少交：活着的时候每年给每个子孙一笔免税的赠与（1943–1981 年每人每年 $3,000，1982 年起 $10,000，2025 年 $19,000）、设立信托、把股份放进基金会……';

// ═════════ 选举（总统大选的两位主要候选人；前一位是当选的） ═════════
const ELECT = { 1928:['胡佛（共和党）','史密斯（民主党）'], 1932:['富兰克林·罗斯福（民主党）','胡佛（共和党）'], 1936:['富兰克林·罗斯福（民主党）','兰登（共和党）'],
  1940:['富兰克林·罗斯福（民主党）','威尔基（共和党）'], 1944:['富兰克林·罗斯福（民主党）','杜威（共和党）'], 1948:['杜鲁门（民主党）','杜威（共和党）'],
  1952:['艾森豪威尔（共和党）','史蒂文森（民主党）'], 1956:['艾森豪威尔（共和党）','史蒂文森（民主党）'], 1960:['肯尼迪（民主党）','尼克松（共和党）'],
  1964:['约翰逊（民主党）','戈德华特（共和党）'], 1968:['尼克松（共和党）','汉弗莱（民主党）'], 1972:['尼克松（共和党）','麦戈文（民主党）'],
  1976:['卡特（民主党）','福特（共和党）'], 1980:['里根（共和党）','卡特（民主党）'], 1984:['里根（共和党）','蒙代尔（民主党）'], 1988:['老布什（共和党）','杜卡基斯（民主党）'],
  1992:['克林顿（民主党）','老布什（共和党）'], 1996:['克林顿（民主党）','多尔（共和党）'], 2000:['小布什（共和党）','戈尔（民主党）'], 2004:['小布什（共和党）','克里（民主党）'],
  2008:['奥巴马（民主党）','麦凯恩（共和党）'], 2012:['奥巴马（民主党）','罗姆尼（共和党）'], 2016:['特朗普（共和党）','希拉里·克林顿（民主党）'],
  2020:['拜登（民主党）','特朗普（共和党）'], 2024:['特朗普（共和党）','哈里斯（民主党）'] };
const AMB_POSTS = ['卢森堡','比利时','荷兰','爱尔兰','瑞士','奥地利','丹麦','葡萄牙','新西兰','巴哈马','摩纳哥附近的法国里维埃拉领事馆'];
function ambWhy(y){
  const a = y < 1972 ? '1932 年，富商约瑟夫·肯尼迪为罗斯福的竞选捐款、募款，罗斯福上台后让他当了第一任证交会主席（1934），后来又派他出任驻英国大使（1938）。'
    : '1972 年尼克松连任时，百货公司老板的妻子露丝·法卡斯一家捐了 30 万美元，1973 年她被提名为驻卢森堡大使；尼克松的律师、筹款人卡姆巴赫 1974 年认罪，罪名之一是许诺用一个更好的大使职位换 10 万美元捐款，坐了 191 天牢。';
  const b = y < 1974 ? '那时个人给总统竞选捐多少钱都没有上限。' : y < 2002 ? '1974 年起，个人给一位候选人的捐款每次选举最多 $1,000，大金主改为替候选人"凑钱"（bundling），或者给政党捐不受限制的"软钱"（2002 年被禁止）。'
    : y < 2010 ? '2002 年起禁止给政党捐"软钱"，大金主主要靠替候选人"凑钱"（bundling）。' : '2010 年"联合公民案"以后，可以通过"超级政治行动委员会"（Super PAC）无上限地花钱。';
  return a + b + '历届总统都会把相当一部分大使职位给大金主和筹款人（美国公共诚信中心的调查《支票簿外交》）。';
}

// ═════════ 随机事件 ═════════
// tier：最低的财富阶层 · w：权重 · cd：同一件事隔几年才会再出现 · from/to：年代 · ok()：其他条件 · make()：抽出这一次的具体情况（返回 null 就跳过）
// text(d)：发生了什么 · why：真实的数据和历史 · opts(d)：[键, 选项, 说明] · pick(d, 键)：结果（返回一句话）
function insiderLaw(y){
  if (y < 1934) return '1934 年以前，美国没有禁止内幕交易的联邦法律：公司董事、大户组成"资金池"炒作股票是常事。1929 年崩盘以后，参议院的佩科拉听证会揭露了大量这类操作，国会随即通过了《证券交易法》。';
  if (y < 1961) return '1934 年《证券交易法》禁止操纵市场，1942 年证交会又制定了反欺诈的 10b-5 规则——但很多年里，很少有人因为"听消息买股票"被追究。';
  if (y < 1984) return '1961 年，证交会在 Cady, Roberts 案中确立"要么公开、要么回避"：掌握重大未公开消息的人，要么先公布，要么别交易；1968 年德州海湾硫磺公司案，法院判决提前买进股票的高管和员工违法。';
  if (y < 2002) return '1984 年《内幕交易制裁法》规定，民事罚款最高可达获利的三倍；1988 年起刑期最高 10 年。1986 年，套利大王伊万·博斯基认罪，罚款 1 亿美元，坐了约两年牢。';
  return '2004 年，玛莎·斯图尔特因为一笔卖出 ImClone 股票的交易（避免了约 $45,000 的损失）被调查，最后因为在调查中撒谎、妨碍司法入狱 5 个月；2011 年，帆船集团（Galleon）的创始人拉贾拉特南因内幕交易被判 11 年，是当时最重的刑期。证交会会用数据监控收购公告前的异常交易。';
}
const insiderCatch = y => y < 1934 ? 0 : y < 1961 ? 0.01 : y < 1984 ? 0.05 : y < 2002 ? 0.12 : 0.15;
const IPO_DAY = { 1995:0.21, 1996:0.17, 1997:0.14, 1998:0.22, 1999:0.71, 2000:0.56 };
const galaCauses = () => S.year < 1950 ? ['儿童医院','交响乐团','红十字会'] : S.year < 1990 ? ['癌症研究','艺术博物馆','儿童医院','母校的奖学金'] : ['癌症研究','艺术博物馆','儿童医院','母校的奖学金','环保组织'];
const pickRole = opts => wpick(opts);
function reunionRole(){
  const e = S.edu;
  if (e <= 1) return pickRole([['foreman', 4], ['owner', 3], ['pol', 1], ['exec', 1]]);
  if (e <= 3) return pickRole([['exec', 3], ['banker', 2], ['owner', 2], ['prof', 1], ['pol', 1], ['lawyer', 1]]);
  return pickRole([['lawyer', 3], ['doctor', 3], ['exec', 2], ['prof', 2], ['banker', 1], ['pol', 1]]);
}
const richRole = () => pickRole([['exec', 3], ['banker', 3], ['lawyer', 2], ['society', 2], ['pol', 1], ['doctor', 1]]);
function bigTodo(kind, at, d){ S.elite.todo.push({ kind, at, ...d }); }

const EEV = {
  reunion: { icon:'🎓', title:'老同学聚会', tier:0, w:3, cd:5,
    ok: () => S.age >= 28 && S.age <= 70,
    make: () => { const role = reunionRole(); return { role, lvl: S.age >= 45 && RNG() < 0.4 ? 2 : 1, yrs: S.age - 18, g: RNG() < femShare(role, S.year) ? 'F' : 'M' }; },
    text: d => `${d.yrs} 年没见的老同学聚会上，你碰到了当年坐在后排的同学——${taG(d.g)}现在是${CROLE[d.role].t[d.lvl - 1]}了，递给你一张名片："以后常联系。"`,
    why: () => '社会学家格兰诺维特 1970 年代初调查波士顿郊区换工作的专业和管理人员：一半以上靠熟人介绍找到新工作，而这些熟人里只有约 17% 是经常见面的好朋友，其余都是"偶尔见面"甚至"一年见一次"的人。好朋友知道的消息你多半也知道，泛泛之交才会带来新消息——他把这叫做"弱关系的力量"。2022 年《科学》杂志发表的领英 2,000 万用户实验也发现，不太熟的关系对换工作帮助最大。',
    opts: d => [['keep', '留下联系方式，以后常联系', `多一位人脉：${CROLE[d.role].name}，以后能帮你推荐${occNames(d.role)}等工作`], ['skip', '寒暄几句就算了']],
    pick: (d, k) => { if (k !== 'keep') return '你们聊了几句，各自回家了。'; const c = addContact(d.role, d.lvl, '老同学', 45, d.g); return `你和${cLabel(c)}约好以后常联系。去"💎 人脉与地位"里可以看到${taG(c.g)}。`; } },

  tipjob: { icon:'📞', title:'熟人透露了一个工作机会', tier:0, w:3, cd:3,
    ok: () => S.age >= 20 && S.age < 62 && S.elite.contacts.some(c => c.close >= 35),
    make: () => { const c = pick(S.elite.contacts.filter(x => x.close >= 35)); const occ = CROLE[c.role].occ.filter(k => OCC[k] && occOpen(k, S.year) && !(S.job && S.job.key === k)); return occ.length ? { cid:c.id, occ: pick(occ) } : null; },
    text: d => { const c = contactBy(d.cid); return c ? `${cLabel(c)}打电话给你：${taG(c.g)}那里要招一个${OCC[d.occ].name}，问你有没有兴趣——${taG(c.g)}可以帮你说句话。` : '一位熟人打电话给你，说有个工作机会。'; },
    why: () => '1973 年劳工统计局的调查：约 26% 的人是靠亲友介绍找到工作的。经济学家还发现，靠员工推荐进来的人，离职率比其他渠道招来的人低（Burks 等 2015）——雇主更信任推荐来的人，你也能事先知道这份工作的真实情况。',
    opts: d => [['yes', '请他帮忙推荐（关系 −10）', `一年内应聘${OCC[d.occ].name}，"熟人推荐"加 ${tipB(d)} 分。去"💼 找工作"里申请`], ['no', '谢谢，暂时不需要']],
    pick: (d, k) => { const c = contactBy(d.cid); if (!c) return '这个人已经联系不上了。'; if (k !== 'yes') return `你谢过了${c.name}。`; c.close = Math.max(10, c.close - 10); S.elite.ref = { id:c.id, name:c.name, occ:[d.occ], b:tipB(d), until: nowQ() + 4 }; return `${c.name}说会帮你递简历。一年内应聘${OCC[d.occ].name}，"熟人推荐"加 ${tipB(d)} 分。`; } },

  cosign: { icon:'✍️', title:'朋友请你做担保人', tier:0, w:2, cd:8,
    ok: () => S.age >= 25 && netWorth() > 0.5 * EW(),
    make: () => ({ amt: rnd$((0.8 + 1.7 * RNG()) * EW()), what: pick(S.year < 1950 ? ['买一辆卡车跑运输','开一家小店','买农机'] : S.year < 1990 ? ['买车','开一家小餐馆','买拖车房'] : ['买车','开一家健身工作室','付学费']), p: 0.18 + 0.14 * RNG() }),
    text: d => `一个老朋友想借 ${money(d.amt)} ${d.what}，银行说他的信用不够，要有人做共同签名的担保人。"就是签个名，我肯定按时还。"`,
    why: () => '联邦贸易委员会（FTC）1997 年的消费者指南说：有些贷款机构的统计显示，担保的贷款出了问题的，多达四分之三的担保人被要求替人还钱。担保人和借款人负一样的法律责任，银行可以不先找借款人、直接找你要钱。1985 年起，FTC 规定贷款机构必须事先给担保人一份书面通知，讲清这些风险。银行要求担保，本身就说明它认为这笔贷款有风险。',
    opts: d => [['sign', '签字担保', `如果他还不上，你可能要替他还一大部分（最多 ${money(d.amt)}）`], ['no', '婉拒（老朋友可能会不高兴）']],
    pick: (d, k) => { if (k !== 'sign'){ addA('mood', -1); return '你婉拒了。他嘴上说没关系，之后来往少了一些。'; } addA('net', 1); bigTodo('cosign', nowQ() + 4 + Math.floor(RNG() * 8), { amt:d.amt, p:d.p }); return '你签了字。朋友很感激。'; } },

  kinloan: { icon:'👪', title:'亲戚来借钱', tier:1, w:3, cd:6,
    ok: () => S.age >= 25,
    make: () => ({ who: pick(['表哥','小舅子','姐夫','远房叔叔','堂妹']), amt: rnd$((0.25 + 0.6 * RNG()) * EW()), why: pick(S.year < 1945 ? ['家里的农场欠了银行的钱','做生意赔了','孩子病了要做手术'] : ['做生意赔了','孩子病了要做手术','想付房子的首付','信用卡欠了一屁股债']), p: 0.3 + 0.35 * RNG() }),
    text: d => `你的${d.who}来找你：${d.why}，想借 ${money(d.amt)}，说一年内一定还。家里人都知道你手头宽裕。`,
    why: () => '有了点钱以后，最常见的"人情账"是亲戚朋友来借钱。理财顾问的老规矩：借给亲友的钱，最好当作送出去的——要不回来也不至于伤感情。很多有钱人家干脆"只送不借"：给一笔自己送得起的小钱，比借一大笔、最后闹翻好。',
    opts: d => [['lend', `借给他 ${money(d.amt)}（写个借条）`], ['gift', `不借，直接送他 ${money(rnd$(d.amt * 0.25))}`], ['no', '委婉拒绝']],
    pick: (d, k) => {
      if (k === 'lend'){ if (!canPayE(d.amt)) return '你手头的钱一时周转不开，只好婉拒。'; payE(d.amt, `👪 借给${d.who}`); bigTodo('kinloan', nowQ() + 3 + Math.floor(RNG() * 6), { amt:d.amt, p:d.p, who:d.who }); return `你借给了${d.who} ${money(d.amt)}。`; }
      if (k === 'gift'){ const g = rnd$(d.amt * 0.25); payE(g, `👪 送给${d.who}`); addA('mood', 1); addA('rep', 0.5); return `你送了${d.who} ${money(g)}，说不用还了。${d.who}很感激。`; }
      addA('mood', -2); return `你委婉地拒绝了。之后的家庭聚会上，${d.who}一直不太自在。`; } },

  charity: { icon:'🎗️', title:'募捐', tier:1, w:3, cd:4,
    make: () => { const t = eliteTier(), alma = S.edu >= 3 && RNG() < 0.5; return { org: alma ? '你的母校' : pick(S.year < 1950 ? ['本地医院','教会','红十字会'] : ['本地医院','教会','癌症研究基金会','红十字会']), alma, amt: rnd$(EW() * [0.05, 0.08, 0.3, 1.5, 6][t]) }; },
    text: d => `${d.org}来找你募捐，希望你能捐 ${money(d.amt)}。捐款人的名字会印在年报上。`,
    why: () => '美国人每年的慈善捐款约占个人可支配收入的 2%，几十年来变化不大（Giving USA）。捐款可以从应税收入里扣除，所以对高收入的人来说，捐款的实际成本比面额低。对有钱人来说，捐款也是进入"圈子"的门票：大学、医院、博物馆的理事会，都优先邀请大捐款人。',
    opts: d => [['big', `捐 ${money(d.amt)}`, d.alma ? '声誉 +2，很可能结识学校的人' : '声誉 +2'], ['small', `捐 ${money(rnd$(d.amt * 0.2))}`], ['no', '这次不捐']],
    pick: (d, k) => {
      if (k === 'big'){ if (!canPayE(d.amt)) return '你这阵子手头紧，只捐了一点。'; payE(d.amt, `🎗️ 捐给${d.org}`); addA('rep', 2); addA('mood', 1);
        if (d.alma && RNG() < 0.6){ const c = addContact('prof', eliteTier() >= 3 ? 3 : 2, '母校的募捐活动', 50); return `感谢信寄来了，你还被请去参加了捐款人晚宴，认识了${cLabel(c)}。`; }
        return `${d.org}给你寄来了感谢信。`; }
      if (k === 'small'){ const x = rnd$(d.amt * 0.2); payE(x, `🎗️ 捐给${d.org}`); addA('rep', 0.5); return '你捐了一点心意。'; }
      return '你这次没有捐。'; } },

  club: { icon:'🏌️', title:'乡村俱乐部邀请你入会', tier:2, w:3, cd:8,
    ok: () => S.dating && !S.dating.ch.club && !S.mil,
    make: () => ({ fee: 0.5 * EW() }),
    text: d => `一位做生意的朋友愿意当你的推荐人，介绍你加入本地的乡村俱乐部：高尔夫、网球、周末的舞会和晚宴，本地的银行家、律师、企业主都在这里。入会费约 ${money(d.fee)}，另有年费。`,
    why: () => '美国私人俱乐部经理协会 2024 年的调查：私人俱乐部的入会费平均约 $58,000（中位数约 $34,000），年费平均约 $10,700。入会一般要有老会员推荐，再由委员会审核。' + (S.gender === 'F' ? '很多俱乐部长期只让女性当"附属会员"——不能投票，周末上午不能开球；奥古斯塔国家高尔夫俱乐部 2012 年才接纳第一批女会员。' : '') + '俱乐部里谈成的生意、介绍的工作和婚事，一直是"老钱"圈子运转的方式。',
    opts: d => [['join', '入会', '"上流社交圈"打开：私人投资机会、熟人推荐更多；单身的话，会认识有钱人家的子女。每周约 3 小时'], ['no', '暂时不了']],
    pick: (d, k) => { if (k !== 'join') return '你说再考虑考虑。'; const r = toggleChannel('club'); if (!r.ok) return `没能入会：${r.msg}`; const c = addContact(pick(['exec','banker','lawyer']), 2, '乡村俱乐部', 50); return `你成了俱乐部的会员。第一次打球就认识了${cLabel(c)}。`; } },

  gala: { icon:'💃', title:'慈善晚宴的请柬', tier:2, w:3, cd:3,
    make: () => ({ cause: pick(galaCauses()), tk: rnd$(EW() * [0, 0, 0.012, 0.05, 0.25][eliteTier()]) }),
    text: d => `你收到一张烫金请柬：为${d.cause}募款的慈善晚宴，黑领结着装。一张票 ${money(d.tk)}；买一整桌，节目单上会印上你家的名字。`,
    why: () => '纽约大都会艺术博物馆的慈善晚宴（Met Gala）1948 年第一次举办时，一张票 $50；1995 年约 $1,000；2024 年涨到 $75,000，一整桌 $350,000（《纽约时报》）。这种晚宴卖的其实是"在场"：和谁同桌、被谁看见。',
    opts: d => [['table', `买一整桌，请朋友和生意伙伴（${money(d.tk * 8)}）`, '声誉 +3，很可能结识新朋友'], ['one', `自己去（${money(d.tk)}）`, '声誉 +1，可能结识新朋友'], ['no', '捐一点钱，人就不去了']],
    pick: (d, k) => {
      if (k === 'no'){ const x = rnd$(d.tk * 0.5); payE(x, '💃 慈善捐款'); return '你寄去了一张支票。'; }
      const cost = k === 'table' ? d.tk * 8 : d.tk; if (!canPayE(cost)) return '算了算手头的钱，你还是没去。';
      payE(cost, '💃 慈善晚宴'); addA('rep', k === 'table' ? 3 : 1); addA('mood', 2);
      if (RNG() < (k === 'table' ? 0.8 : 0.45)){ const c = addContact(richRole(), eliteTier() >= 3 ? 3 : 2, '慈善晚宴', 45); return `晚宴上，你和${cLabel(c)}聊得很投机。`; }
      return '晚宴很热闹，你的名字上了第二天报纸的社交版。'; } },

  insider: { icon:'🤫', title:'高尔夫球场上的"内部消息"', tier:2, w:2, cd:6,
    ok: () => S.unlocked.stocks && !S.mil && investableE() >= EW(),
    make: () => ({ co: pick(['一家大化工公司','一家铁路公司','一家制药公司','一家大银行','一家科技公司']), up: RNG() < 0.7, amt: rnd$(Math.min(investableE() * 0.3, 5 * EW())), g: 0.25 + 0.15 * RNG(), l: 0.1 + 0.1 * RNG() }),
    text: d => `一位上市公司的董事在第九洞压低声音告诉你：他们公司下个月要被${d.co}高价收购，消息还没公布。"现在买进，公布那天至少涨三成。"`,
    why: () => insiderLaw(S.year),
    opts: d => [['buy', `悄悄买进 ${money(d.amt)} 的这家公司股票`, S.year < 1934 ? '当时并不违法；消息也可能是假的' : `违法。被查出来要交出获利、交罚款、名誉扫地（游戏估计被查的概率约 ${pcE(insiderCatch(S.year))}）；消息也可能是假的`], ['no', '当作没听见']],
    pick: (d, k) => {
      if (k !== 'buy') return S.year < 1934 ? '你没有跟进。' : '你没有碰这只股票。几个月后，你听说证交会在查那次收购前的异常交易。';
      if (!canPayE(d.amt)) return '你手头的钱不够，作罢。';
      const r = d.up ? d.g : -d.l, gain = d.amt * r;
      S.cash += gain; oneoff(d.up ? '🤫 "内部消息"的获利' : '🤫 "内部消息"的亏损', gain);
      if (!d.up) return `收购的消息一直没有公布，股价反而跌了。你卖出时亏了 ${money(-gain)}。`;
      if (RNG() < insiderCatch(S.year)){
        const fine = gain * (S.year >= 1984 ? 2 : 0.5);
        payE(gain + fine, '⚖️ 退还获利和罚款'); addA('rep', -15); addA('mood', -12);
        if (S.job && ['finance','banker','lawyer','accountant','consultant','manager'].includes(S.job.key)) loseJob('fired');
        return `收购宣布当天你赚了 ${money(gain)}——半年后，证交会的调查员找上门来。你交出了全部获利，又交了 ${money(fine)} 的罚款，报纸上登了你的名字。`;
      }
      return `收购宣布那天，股价一下子涨了 ${Math.round(d.g * 100)}%。你赚了 ${money(gain)}。${S.year >= 1961 ? '这件事你最好永远别提。' : ''}`; } },

  prep: { icon:'🏫', title:'送孩子去寄宿学校？', tier:2, w:3, cd:2,
    ok: () => kidsHome().some(k => kidAge(k) >= 13 && kidAge(k) < 15 && !k.prep),
    make: () => { const k = kidsHome().find(x => kidAge(x) >= 13 && kidAge(x) < 15 && !x.prep); return { kid:k.id, fee: rnd$(0.8 * EW()) }; },
    text: d => { const k = kidById(d.kid); return `${k ? k.name : '孩子'}今年 ${k ? Math.floor(kidAge(k)) : 13} 岁。新英格兰一所老牌寄宿学校发来了面试邀请：学生住校，小班上课，毕业生很多进了常春藤。学费加住宿每年约 ${money(d.fee)}。`; },
    why: () => '经济学家切蒂、德明、弗里德曼 2023 年用顶尖私立大学的招生记录和报税数据研究发现：考试成绩相同的学生，读非宗教私立高中的，被常春藤等 12 所顶尖私立大学录取的概率，是读条件好的公立高中的两倍——私校的升学顾问、推荐信和课外活动更合名校的口味。',
    opts: d => [['go', `送去（每年 ${money(d.fee)}，读到 18 岁）`, '孩子的成长环境更好；以后申请名校加分'], ['no', '留在家里，上本地的学校']],
    pick: (d, k) => { const kid = kidById(d.kid); if (!kid) return '孩子已经不在家了。'; if (k !== 'go'){ kid.prep = 'no'; return `${kid.name}留在本地上学。`; } kid.prep = { fee:d.fee, since: nowQ() }; return `${kid.name}秋天就要去寄宿学校了。学费每季从家里的账上扣。`; } },

  debut: { icon:'👗', title:'女儿进入社交界', tier:2, w:3, cd:2, from:1925, to:1995,
    ok: () => kidsHome().some(k => k.gender === 'F' && kidAge(k) >= 16.5 && !k.debut),
    make: () => { const k = kidsHome().find(x => x.gender === 'F' && kidAge(x) >= 16.5 && !x.debut); const t = eliteTier(); return { kid:k.id, grand: rnd$(EW() * (t >= 4 ? 40 : t >= 3 ? 12 : 3)), cot: rnd$(EW() * (t >= 3 ? 1 : 0.4)) }; },
    text: d => { const k = kidById(d.kid); return `${k ? k.name : '女儿'}快 18 岁了。按上流社会的规矩，女孩要在"社交季"里正式亮相（debut）：穿白色礼服，在舞会上由父亲引见给各家的年轻人——从此可以参加社交活动、谈婚论嫁。`; },
    why: () => `1930 年 12 月，大萧条之中，伍尔沃斯百货的女继承人芭芭拉·赫顿在纽约丽思卡尔顿酒店办了一场约 1,000 位客人的社交舞会，请来鲁迪·瓦利和莫里斯·雪佛莱表演，据说花了约 6 万美元——当年一个普通工人的年薪约 ${money(D[1930].wage)}。舆论哗然，她从此被叫做"可怜的小富家女"。1938 年布伦达·弗雷泽的舞会请了约 2,000 人。二战以后，单独办的大舞会越来越少，多改成集体的慈善舞会（比如 1954 年开始的纽约国际社交舞会）。`,
    opts: d => [['grand', `办一场盛大的舞会（约 ${money(d.grand)}）`, '她的人脉、声誉大涨（如果她以后接班）；你的声誉 +3' + (S.year >= 1930 && S.year <= 1939 ? '；但大萧条期间可能招来骂名' : '')], ['cot', `参加集体的慈善舞会（约 ${money(d.cot)}）`, '她的人脉、声誉小涨'], ['no', '不搞这一套']],
    pick: (d, k) => {
      const kid = kidById(d.kid); if (!kid) return '女儿已经不在家了。';
      if (k === 'no'){ kid.debut = 'no'; return `${kid.name}松了一口气。`; }
      const cost = k === 'grand' ? d.grand : d.cot; if (!canPayE(cost)){ kid.debut = 'no'; return '算了算账，这笔钱拿不出来。'; }
      payE(cost, k === 'grand' ? '👗 女儿的社交舞会' : '👗 慈善社交舞会'); kid.debut = k;
      if (k === 'grand'){ const backlash = S.year >= 1930 && S.year <= 1939; addA('rep', backlash ? -2 : 3); addA('mood', 3); return backlash ? `舞会办得金碧辉煌，可是第二天的报纸登出了排队领救济的人群和你家舞会的照片。${kid.name}的社交日程排满了，你家的名声却受了点损。` : `${kid.name}的舞会成了这一季社交版的头条，邀请信像雪片一样飞来。`; }
      addA('rep', 1); return `${kid.name}和几十位同龄的姑娘一起亮相，舞会的收入捐给了慈善机构。`; } },

  estate: { icon:'📜', title:'律师谈遗产规划', tier:2, w:3, cd:8,
    ok: () => S.age >= 55 && !S.elite.trust && liveKids().length > 0,
    make: () => ({ fee: rnd$(Math.max(0.3 * EW(), 0.004 * netWorth())) }),
    text: d => { const nw = netWorth(), tax = estateTaxV2(S.year, Math.max(0, nw)); return `你的律师算了一笔账：按 ${S.year} 年的税法，你的家产（${money(nw)}）交给下一代时，要交约 ${money(tax)} 的联邦遗产税（起征点 ${money(estEx())}，最高税率 ${Math.round(estTop() * 100)}%）。他建议早做安排。`; },
    why: () => estWhy(),
    opts: d => [['trust', `设立家族信托、每年给子孙免税赠与（律师费约 ${money(d.fee)}）`, `交班时遗产税大约少交 ${Math.round(trustRelief() * 100)}%（游戏估计）`], ['no', '以后再说']],
    pick: (d, k) => { if (k !== 'trust') return '你说以后再说。'; if (!canPayE(d.fee)) return '律师费一时拿不出来。'; payE(d.fee, '📜 遗产规划的律师费'); S.elite.trust = { relief: trustRelief(), y: S.year, by:'律师' }; return '信托文件签好了。以后交班时，遗产税会少交不少。'; } },

  shelter: { icon:'🛢️', title:'会计师推荐的"避税投资"', tier:2, w:2, cd:6, from:1965, to:1986,
    ok: () => annualIncomeEst() >= 1.5 * EW(),
    make: () => ({ kind: pick(S.year < 1975 ? ['石油天然气勘探合伙','养牛场合伙','公寓楼有限合伙'] : ['石油天然气勘探合伙','房地产有限合伙','电影投资合伙','设备租赁合伙']), amt: rnd$(Math.min(0.25 * annualIncomeEst(), 3 * EW())) }),
    text: d => `你的会计师推荐了一个${d.kind}：投 ${money(d.amt)} 进去，头两年账面上能"亏损"约两倍于投资的金额，正好抵掉你的工资收入——等于政府替你出了一大部分钱。`,
    why: () => `${S.year} 年联邦个人所得税的最高边际税率是 ${S.year < 1982 ? '70%' : '50%'}。1970 年代到 1980 年代初，高收入的人流行用有限合伙的账面亏损抵税，很多项目本身根本不赚钱。国税局从 1980 年代初开始严查"滥用的避税项目"；1986 年《税制改革法》用"被动亏损"规则基本终结了这类投资，并把最高税率降到 28%。`,
    opts: d => [['buy', `投 ${money(d.amt)}`, `今年大约少交 ${money(shelterSave(d))} 的税（最多抵掉你今年要交的所得税）；项目本身多半不赚钱；以后有可能被国税局查账、补税加罚款`], ['no', '算了，老老实实交税']],
    pick: (d, k) => { if (k !== 'buy') return '你没有投。'; if (!canPayE(d.amt)) return '手头的钱不够。'; payE(d.amt, `🛢️ 投资${d.kind}`); const sv = shelterSave(d); gainE(sv, '🛢️ 账面亏损抵掉的所得税'); bigTodo('shelter', nowQ() + 12 + Math.floor(RNG() * 8), { amt:d.amt, sv, kind:d.kind, audit: S.year >= 1978 ? 0.3 : 0.12 }); return `你投了 ${money(d.amt)}，今年少交了约 ${money(sv)} 的税。`; } },

  stratton: { icon:'☎️', title:'经纪人的推销电话', tier:1, w:3, cd:10, from:1990, to:1996,
    ok: () => S.unlocked.stocks && investableE() >= EW(),
    make: () => ({ amt: rnd$(Math.min(investableE() * 0.15, 2 * EW())) }),
    text: d => `一家长岛的券商打来电话，语速飞快："有一只小盘科技股，我们内部研究说下个月要翻倍，只给最好的客户留了额度，${money(d.amt)} 就能上车……"`,
    why: () => '1989–1996 年，长岛的斯特拉顿·奥克蒙特（Stratton Oakmont）就是这样做的："锅炉房"里的年轻经纪人照着话术给有钱人打电话，推销公司自己控盘的小公司股票，把价格炒高后自己卖出。创始人乔丹·贝尔福特 1999 年认罪，投资人一共损失约 2 亿美元（电影《华尔街之狼》）。真正的好机会不会靠陌生电话找上你。',
    opts: d => [['buy', `买 ${money(d.amt)}`], ['no', '挂掉电话']],
    pick: (d, k) => { if (k !== 'buy') return '你挂掉了电话。'; if (!canPayE(d.amt)) return '你手头的钱不够，作罢。'; payE(d.amt, '☎️ 买入推销的小盘股'); bigTodo('pump', nowQ() + 1 + Math.floor(RNG() * 3), { amt:d.amt }); return '你买进了。经纪人说"恭喜，您做了一个明智的决定"。'; } },

  ipo: { icon:'📈', title:'热门新股的配售额度', tier:2, w:4, cd:2, from:1995, to:2000,
    ok: () => S.unlocked.stocks && investableE() >= 10 * EW(),
    make: () => ({ co: pick(['一家网上书店','一家门户网站','一家网络设备公司','一家宽带公司','一家网上商城','一家网络广告公司']), amt: rnd$(clamp(0.04 * investableE(), 0.3 * EW(), 3 * EW())), r: clamp(IPO_DAY[S.year] * Math.exp(0.8 * randn() - 0.3) - (RNG() < 0.12 ? 0.3 : 0), -0.25, 6) }),
    text: d => `你的经纪人打来电话：作为大客户，你可以按发行价认购${d.co}的新股，额度 ${money(d.amt)}。普通散户只能等上市以后在市场上买。`,
    why: () => '杰伊·里特（Jay Ritter）的统计：美国新股上市第一天的平均涨幅，1980 年代约 7%，1990–1998 年约 15%，1999 年约 71%，2000 年约 56%；1999 年 12 月，VA Linux 上市当天涨了 698%。热门新股按发行价分给谁，由承销的投行决定，大客户优先。2003 年，十家投行因为研究报告的利益冲突和新股分配问题，和监管部门达成"全球和解"，共付了约 14 亿美元。可是 1999–2000 年上市的很多公司，几年后都跌得所剩无几。',
    opts: d => [['flip', '认购，上市当天就卖掉', '赚第一天的涨幅（也可能跌破发行价）'], ['hold', '认购，长期持有', '赌这家公司的未来'], ['no', '不要']],
    pick: (d, k) => {
      if (k === 'no') return '你没有认购。';
      if (!canPayE(d.amt)) return '你手头的现金不够，额度给了别人。';
      const day = d.amt * d.r;
      if (k === 'flip'){ S.cash += day; oneoff('📈 新股上市当天卖出', day); return `${d.co}上市第一天${d.r >= 0 ? `涨了 ${Math.round(d.r * 100)}%，你当天卖掉，赚了 ${money(day)}` : `跌破了发行价，你卖掉时亏了 ${money(-day)}`}。`; }
      payE(d.amt, `📈 认购${d.co}的新股`);
      const m = S.year >= 1999 ? clamp(Math.exp(1.1 * randn() - 1.6), 0, 5) : clamp(Math.exp(1.0 * randn() - 0.4), 0, 8);
      bigTodo('ipohold', Math.max(qi(2002, 4), nowQ() + 8), { amt:d.amt, m, co:d.co, day:d.r, t0: nowQ() });
      return `你拿到了 ${money(d.amt)} 的新股。上市第一天${d.r >= 0 ? `就涨了 ${Math.round(d.r * 100)}%` : '跌破了发行价'}——你决定长期持有。`; } },

  board: { icon:'🏛️', title:'请你当董事', tier:2, w:3, cd:4,
    ok: () => S.age >= 35 && S.elite.boards.length < 3 && (eliteTier() >= 3 || (S.job && S.job.level >= 2)),
    make: () => { const pub = eliteTier() >= 3 && RNG() < 0.5; return { pub, co: pub ? pick(['一家上市的制造企业','一家上市银行','一家上市零售连锁','一家上市的保险公司']) : pick(['本地一家银行','本市医院','一家家族企业','本地一家保险公司']), fee: rnd$(EW() * (pub ? (S.year >= 2000 ? 4 : S.year >= 1980 ? 1.5 : 0.6) : 0.15)) }; },
    text: d => `${d.co}请你加入董事会：每年开几次会，审批大的投资、收购和高管的薪酬。董事每年的酬金约 ${money(d.fee)}。`,
    why: () => 'Spencer Stuart 的统计：2024 年标普 500 公司的独立董事平均年薪约 32.7 万美元（大部分是股票），早年要少得多。当董事的好处不只是钱：董事会是有钱人最核心的社交圈子。风险是出了事要担责：1985 年特拉华州最高法院在"史密斯诉范戈科姆案"中判决环联公司的董事们没有尽到注意义务，最后和解赔偿 2,350 万美元；安然、世通破产后，十几位独立董事 2005 年自掏腰包赔了投资人几千万美元。',
    opts: d => [['yes', `接受（每年约 ${money(d.fee)}，声誉 +4）`, '结识更多高管和银行家；每年有很小的概率赶上公司丑闻，要赔钱、名誉受损'], ['no', '婉拒']],
    pick: (d, k) => { if (k !== 'yes') return '你婉拒了邀请。'; S.elite.boards.push({ co:d.co, fee:d.fee, pub:d.pub, since: nowQ() }); addA('rep', 4); const c = addContact(pick(['exec','banker']), d.pub ? 3 : 2, `${d.co}的董事会`, 50); return `你成了${d.co}的董事。第一次开会，你和${cLabel(c)}坐在一起。`; } },

  amb: { icon:'🇺🇸', title:'总统竞选的大金主', tier:3, w:6, cd:3,
    ok: () => !!ELECT[S.year] && S.q >= 2 && S.q <= 3 && S.age >= 35 && !S.elite.amb,
    make: () => ({ y:S.year, flip: RNG() < 0.5, amt: rnd$(clamp(0.03 * netWorth(), 5 * EW(), 60 * EW())) }),
    text: d => { const [a, b] = d.flip ? [ELECT[d.y][1], ELECT[d.y][0]] : ELECT[d.y]; return `${d.y} 年总统大选，两边的筹款人都找上门来：${a}和${b}的竞选团队都暗示，大金主在当选以后"会被记住"。`; },
    why: () => ambWhy(S.year),
    opts: d => { const [a, b] = d.flip ? [ELECT[d.y][1], ELECT[d.y][0]] : ELECT[d.y]; return [['a', `支持${a}（约 ${money(d.amt)}）`, '押对了，明年有机会被任命为驻外大使'], ['b', `支持${b}（约 ${money(d.amt)}）`, '押对了，明年有机会被任命为驻外大使'], ['no', '不掺和政治']]; },
    pick: (d, k) => {
      if (k === 'no') return '你没有表态。';
      if (!canPayE(d.amt)) return '这笔钱一时拿不出来。';
      const name = (d.flip ? (k === 'a' ? 1 : 0) : (k === 'a' ? 0 : 1)), win = name === 0;
      payE(d.amt, '🇺🇸 竞选捐款');
      const c = addContact('pol', 2, '竞选筹款晚宴', 50);
      if (win){ bigTodo('amb', qi(d.y + 1, 2), { p: clamp(0.25 + 2 * d.amt / Math.max(1, netWorth()) + (S.a.rep - 50) / 200, 0.15, 0.6), who: ELECT[d.y][0] }); return `你成了${ELECT[d.y][name]}的大金主之一，还在筹款晚宴上认识了${cLabel(c)}。11 月就见分晓。`; }
      return `你成了${ELECT[d.y][name]}的大金主之一，在筹款晚宴上认识了${cLabel(c)}。（11 月：${ELECT[d.y][0]}当选。）`; } },

  amb2: { icon:'🇺🇸', title:'白宫的电话', hidden:true,
    text: d => `${d.who}的幕僚打来电话：总统想提名你出任驻${d.post}大使，任期大约三年。参议院的确认听证会上，可能会有人问起你的捐款。`,
    why: () => '驻外大使有一部分是职业外交官，另一部分由总统政治任命，后者常常是大金主和筹款人。被任命的人要在参议院外交委员会接受质询、投票确认。',
    opts: d => [['yes', '接受任命', `${S.job ? '要辞去现在的工作；' : ''}声誉大涨，结识华盛顿的权贵；任期内心情好`], ['no', '婉拒']],
    pick: (d, k) => {
      if (k !== 'yes') return '你婉拒了提名。总统的幕僚说"我们会记住你的"。';
      if (S.job) loseJob('quit');
      S.elite.amb = { post:d.post, from: nowQ(), to: nowQ() + 12 }; addA('rep', 8); addA('net', 4); addA('mood', 6);
      const c = addContact('pol', 3, '华盛顿', 55); return `参议院确认了你的任命。你带着家人去了${d.post}。临行前，${cLabel(c)}为你饯行。`; } },

  museum: { icon:'🖼️', title:'请你当理事', tier:3, w:3, cd:10,
    ok: () => !S.elite.museum && S.age >= 35,
    make: () => ({ inst: pick(['本市的艺术博物馆','交响乐团','歌剧院','自然历史博物馆']), give: rnd$(EW() * (eliteTier() >= 4 ? 8 : 1.5)) }),
    text: d => `${d.inst}的理事会想请你当理事。理事没有报酬，反而要"要么捐、要么募"：每年自己捐或者帮忙募到约 ${money(d.give)}。`,
    why: () => '美国的博物馆、交响乐团、歌剧院几乎都靠私人捐款，理事会就是城里最有钱的人聚在一起的地方。纽约大都会歌剧院 1883 年开张，就是因为范德比尔特这些"新钱"家族在老牌的音乐学院歌剧院订不到包厢，干脆自己盖了一座。',
    opts: d => [['yes', `接受（每年约 ${money(d.give)}）`, '声誉每年都涨，结识城里的老钱家族'], ['no', '婉拒']],
    pick: (d, k) => { if (k !== 'yes') return '你婉拒了。'; S.elite.museum = { inst:d.inst, give:d.give, since: nowQ() }; addA('rep', 3); const c = addContact('society', 3, d.inst, 50); return `你成了${d.inst}的理事。在第一次理事会上，你认识了${cLabel(c)}。`; } },

  legacy: { icon:'🎓', title:'名校的募款副校长来访', tier:3, w:4, cd:3,
    ok: () => kidsHome().some(k => kidAge(k) >= 15 && kidAge(k) < 18 && !k.legacy),
    make: () => { const k = kidsHome().find(x => kidAge(x) >= 15 && kidAge(x) < 18 && !x.legacy); return { kid:k.id, amt: rnd$(clamp(0.01 * netWorth(), 10 * EW(), 40 * EW())) }; },
    text: d => { const k = kidById(d.kid); return `${k ? k.name : '孩子'}再过一两年就要申请大学了。一所常春藤大学负责募款的副校长约你吃饭，聊起学校正在筹建的新图书馆。他没有明说，但你听得懂：大额捐款人的孩子，申请时会被"特别关注"。`; },
    why: () => '切蒂、德明、弗里德曼 2023 年用常春藤等 12 所顶尖私立大学的招生记录研究发现：考试成绩相同的情况下，收入最高 1% 家庭的孩子进这些学校的概率是中产家庭孩子的 2.3 倍；高收入家庭的校友子女，被录取的概率是条件相当的非校友子女的 5 倍。"捐款入学"并不违法，学校也从不公开承认，记者 Golden 2006 年的《录取的代价》记录了很多实例。',
    opts: d => [['give', `捐 ${money(d.amt)}`, '孩子接班后申请名校时大幅加分（不保证录取）'], ['no', '靠孩子自己']],
    pick: (d, k) => { const kid = kidById(d.kid); if (!kid) return '孩子已经不在家了。'; if (k !== 'give'){ kid.legacy = 'no'; return '你说孩子要靠自己。'; } if (!canPayE(d.amt)){ kid.legacy = 'no'; return '这笔钱一时拿不出来。'; } payE(d.amt, '🎓 给名校的捐款'); kid.legacy = true; addA('rep', 2); return `新图书馆的一个阅览室将以你家的名字命名。${kid.name}以后申请这所学校时，会被"特别关注"。`; } },

  fdn: { icon:'🏛️', title:'设立家族基金会', tier:3, w:3, cd:12,
    ok: () => !S.elite.fdn && S.age >= 40,
    text: () => '你的律师和私人银行家建议你设立一个以家族命名的私人基金会：把一部分财产捐进去，家族成员当理事，决定钱捐给谁。',
    why: () => '1936 年 1 月，福特汽车的埃兹尔·福特设立了福特基金会，起因是 1935 年的税法把大额遗产的税率提高到了 70%：福特家族把公司股票分成没有投票权的（95%）和有投票权的（5%）两类，前者留给基金会，后者留给家人——遗产税大大减少，家族也保住了对公司的控制权。1969 年《税制改革法》以后，私人基金会每年至少要把资产的一定比例（1981 年起为 5%）捐出去，投资收益还要交一点消费税。捐进基金会的钱就不再是你的了：它不算你的净资产，也不用交遗产税。',
    opts: () => [['10', `捐进去 10%（${money(0.1 * Math.max(0, netWorth()))}）`, '声誉 +4，每年基金会捐款还会涨声誉；今年少交一些所得税'], ['25', `捐进去 25%（${money(0.25 * Math.max(0, netWorth()))}）`, '声誉 +8，每年涨得更多'], ['no', '不了']],
    pick: (d, k) => {
      if (k === 'no') return '你说再想想。';
      const f = k === '25' ? 0.25 : 0.1, amt = rnd$(f * Math.max(0, netWorth()));
      if (!canPayE(amt)) return '能马上动用的钱不够，律师建议过一阵再说。';
      payE(amt, '🏛️ 捐给家族基金会'); const sv = Math.min(amt, 0.3 * annualIncomeEst()) * (typeof taxRate === 'function' ? taxRate(S.year) : 0.15);
      gainE(sv, '🏛️ 捐款抵掉的所得税');
      S.elite.fdn = { amt, size: amt, y: S.year }; addA('rep', f > 0.2 ? 8 : 4);
      return `${S.name.slice(-2)}家族基金会成立了，规模 ${money(amt)}。今年少交了约 ${money(sv)} 的所得税。`; } },

  register: { icon:'📘', title:'《社交名人录》', tier:3, w:2, cd:15, from:1925, to:1995,
    ok: () => !S.elite.reg && !S.elite.regNo,
    make: () => ({ p: clamp(0.25 + (S.bg === 'rich' ? 0.25 : 0) + (S.a.rep - 50) / 100 + (S.dating && S.dating.ch.club ? 0.1 : 0) + (S.elite.museum ? 0.1 : 0), 0.1, 0.85) }),
    text: () => '一位世交的老太太暗示，可以替你家写推荐信，申请登上《社交名人录》（Social Register）。',
    why: () => '1887 年起出版的《社交名人录》只收"老钱"家族：每家一行，写着住址、所属的俱乐部、子女读的学校。申请要有几户已经在册的人家写推荐信；暴发户常被拒之门外，闹上报纸的离婚、和演员结婚都可能被除名。二战以后它的影响力慢慢减弱，但直到今天还在出版。',
    opts: d => [['apply', '申请', `成功率约 ${pcE(d.p)}：在册的人家互相走动，子女更容易进入上流社交圈`], ['no', '不稀罕']],
    pick: (d, k) => { if (k !== 'apply') return '你说不稀罕。'; if (RNG() < d.p){ S.elite.reg = S.year; addA('rep', 5); addA('net', 3); return `第二年的《社交名人录》上，出现了你家的名字。`; } S.elite.regNo = S.year; addA('mood', -3); return '申请被婉拒了——"这样的人家还要再等一代"。'; } },

  yacht: { icon:'🛥️', title:'游艇经纪人的电话', tier:3, w:2, cd:10,
    ok: () => !S.elite.yacht,
    make: () => ({ px: rnd$(clamp(0.03 * netWorth(), 5 * EW(), 100 * EW())) }),
    text: d => `游艇经纪人发来一艘${d.px > 40 * EW() ? '远洋大游艇' : '机动游艇'}的照片：售价 ${money(d.px)}。周末可以带家人朋友出海，加入游艇俱乐部。`,
    why: () => '相传有人问银行家 J.P. 摩根，养一艘游艇要花多少钱，他回答："如果你需要问价钱，那你就养不起。"行内的经验是：游艇每年的维护、停泊、保险和船员费用约为售价的 10%，转手时往往只能卖回一半左右。这是一笔消费，不是投资。',
    opts: d => [['buy', `买下（${money(d.px)}，以后每年约 ${money(0.1 * d.px)}）`, '心情和声誉上涨，结识游艇俱乐部的会员；以后可以在"💎 人脉与地位"里卖掉'], ['no', '算了']],
    pick: (d, k) => { if (k !== 'buy') return '你说再看看。'; if (!canPayE(d.px)) return '手头能动用的钱不够。'; payE(d.px, '🛥️ 买游艇'); S.elite.yacht = { px:d.px, since: nowQ() }; addA('mood', 6); addA('rep', 2); const c = addContact(richRole(), 3, '游艇俱乐部', 45); return `你的游艇下水了。第一次出海，邻船的${cLabel(c)}过来打招呼。`; } },

  extort: { icon:'✉️', title:'一封勒索信', tier:3, w:2, cd:20,
    ok: () => (S.year >= 1932 && S.year <= 1936) || (S.year >= 1970 && S.year <= 1979),
    make: () => ({ amt: rnd$(clamp(0.02 * netWorth(), 2 * EW(), 40 * EW())), guard: rnd$(0.6 * EW()) }),
    text: d => `你收到一封没有署名的信，要你准备 ${money(d.amt)} 的现金，否则就要对你的家人下手。`,
    why: () => S.year < 1950 ? '1932 年 3 月，飞行英雄林德伯格的儿子被绑架，震惊全国。同年 6 月，国会通过《联邦绑架法》（"林德伯格法"），跨州绑架由联邦调查局（FBI）负责。1933 年前后又发生了好几起针对富人的绑架案，有钱人家开始雇保镖。'
      : '1970 年代是另一个高峰：1973 年，石油大亨保罗·盖蒂的孙子在罗马被绑架，祖父最后付了约 220 万美元赎金；1974 年，报业大王赫斯特的孙女帕蒂被绑架。有钱人家开始雇保镖、买"绑架险"。',
    opts: d => [['fbi', '报警，交给联邦调查局', '大多数勒索最后都破案了，但会担惊受怕一阵'], ['pay', `悄悄付钱（${money(d.amt)}）`], ['guard', `报警，并雇保镖、加强安保（每年约 ${money(d.guard)}）`, '以后安心得多']],
    pick: (d, k) => {
      if (k === 'pay'){ if (!canPayE(d.amt)) return '这么多现金一时凑不出来，你只好报了警。'; payE(d.amt, '✉️ 付给勒索者'); addA('mood', -6); return '你按信上的要求把钱放到了指定地点，之后再也没有消息。你一直不知道这是不是一场骗局。'; }
      if (k === 'guard'){ S.elite.guard = { fee:d.guard, until: nowQ() + 8 }; addA('mood', -2); return 'FBI 介入后，勒索者没有再出现。你雇了两名保镖，家里装了警报。'; }
      addA('mood', -5); return RNG() < 0.85 ? '几周后，FBI 在交接赎金的地方抓到了写信的人——是你家以前的一个司机。' : '勒索者再也没有出现，案子一直没有破。你们一家担惊受怕了好几个月。'; } },
};

// ═════════ 第二批事件：瑞士账户、拍卖会、小报、捐赠誓言、私人飞机 ═════════
const swissBal = () => S.elite && S.elite.swiss ? S.elite.swiss.bal : 0;
const swissRisk = y => y < 1970 ? 0.005 : y < 2008 ? 0.01 : y < 2010 ? 0.15 : 0.08;     // 每年被查出来的概率（游戏估计）
const ovdpCost = () => { const w = S.elite && S.elite.swiss; return w ? rnd$(0.2 * Math.max(w.max || 0, w.bal) + 0.1 * w.bal) : 0; };
function swissWhy(y){
  const a = '1934 年，瑞士的银行法把替客户保密写进了法律，瑞士银行从此成了全世界有钱人藏钱的地方。美国人在海外开户本身不违法，但账户里赚的钱不报税就是逃税'
    + (y >= 1970 ? '；1970 年的《银行保密法》还要求美国人每年申报自己的海外账户（FBAR）。' : '。');
  if (y < 2009) return a + '藏起来的钱，交班时也不会出现在遗产税的账上。';
  return a + '2009 年 2 月，瑞士最大的银行瑞银（UBS）和美国司法部达成暂缓起诉协议，承认帮美国客户逃税，付了 7.8 亿美元；8 月又同意交出约 4,450 个美国客户的账户资料。国税局同时推出"自愿披露计划"：主动坦白的人补税、补利息，再按这几年的最高余额交 20% 的罚款，就不会被起诉；被查出来的，"故意不申报"的罚款最高可以是账户余额的 50%。'
    + (y >= 2010 ? '2010 年的《海外账户税收合规法》（FATCA）又要求外国银行直接向国税局报告美国客户。' : '');
}
// 艺术品市场每季额外的涨跌（游戏按指数的大起大落估计）：1985–1990 年泡沫、1991 年暴跌、2008 年底到 2009 年上半年下跌
const artIdx = () => { const y = S.year; return y >= 1985 && y <= 1989 ? 0.06 : y === 1990 ? 0.02 : y === 1991 ? -0.1 : (y === 2008 && S.q === 4) || (y === 2009 && S.q <= 2) ? -0.07 : 0; };
function artWhy(){
  return '经济学家梅建平和摩西（Mei & Moses 2002）用同一幅画在拍卖会上的多次成交价编了一个艺术品价格指数：1875–1999 年，艺术品平均每年的回报约 5.6%，比国债（约 4%）高，但明显不如股票；而且越贵的"名作"，之后的回报越差（"赢家的诅咒"）。'
    + (S.year > 1991 ? '1985–1990 年，日本泡沫经济时期艺术品价格每年涨约 30%；1990 年，日本商人齐藤了英花 8,250 万美元买下梵高的《加歇医生的肖像》；1991 年指数暴跌约 36%，印象派画作十年后还没涨回来。' : '')
    + '买卖都要付给拍卖行佣金：游戏按买的时候多付约 12%、卖的时候到手约八成估计。';
}
const jetVal = (j, now) => j.px * 0.6 * Math.pow(0.92, (now - j.since) / 4);
Object.assign(EEV, {
  swiss: { icon:'🏔️', title:'瑞士私人银行家来访', tier:3, w:2, cd:15, from:1934,
    ok: () => !S.elite.swiss,
    make: () => ({ amt: rnd$(clamp(0.1 * investableE(), 5 * EW(), 80 * EW())) }),
    text: d => `日内瓦一家私人银行的客户经理来访：把一部分钱（比如 ${money(d.amt)}）存进他们那里的编号账户，银行替你严格保密——账户里赚的钱不用告诉国税局，将来交班时，这笔钱也不在遗产税的账上。`,
    why: () => swissWhy(S.year),
    opts: d => [['open', `开户，存进 ${money(d.amt)}`, `这是逃税。好处：交班时这笔钱不算遗产税；坏处：被查出来要补税、交罚款、名誉扫地（游戏估计每年被查的机会约 ${pcE(swissRisk(S.year))}）`], ['no', '婉拒']],
    pick: (d, k) => { if (k !== 'open') return '你婉拒了。'; if (!canPayE(d.amt)) return '能马上动用的钱不够。'; payE(d.amt, '🏔️ 转进瑞士的账户'); S.elite.swiss = { bal: d.amt, max: d.amt, since: nowQ() }; return `${money(d.amt)} 悄悄转到了日内瓦。在"💎 人脉与地位"里能看到这个账户。`; } },
  ovdp: { icon:'🏔️', title:'国税局的"自愿披露计划"', hidden:true,
    text: () => `瑞银案爆发了，你在瑞士的账户（现在约 ${money(swissBal())}）随时可能被交给美国政府。你的律师说：国税局正在推出"自愿披露计划"，主动坦白的人不会被起诉。`,
    why: () => swissWhy(S.year),
    opts: () => [['come', `主动坦白：补税、补利息，再交最高余额 20% 的罚款（共约 ${money(ovdpCost())}）`, '剩下的钱转回国内，以后不用再提心吊胆'], ['hide', '赌一把，继续藏着', `游戏估计：今年被查出来的机会约 ${pcE(swissRisk(S.year))}；被查出来要罚余额的一半`]],
    pick: (d, k) => {
      const E = S.elite; if (!E.swiss) return '账户已经不在了。';
      if (k !== 'come') return '你决定继续藏着。律师叹了口气。';
      const bal = E.swiss.bal, cost = ovdpCost(); E.swiss = null;
      gainE(bal, '🏔️ 瑞士账户的钱转回国内'); payE(cost, '🏔️ 自愿披露：补税、利息和罚款');
      return `你签了自愿披露的文件，交了 ${money(cost)}，剩下的钱转回了美国的银行。`; } },
  art: { icon:'🖼️', title:'拍卖会的晚间专场', tier:3, w:3, cd:5, from:1950,
    ok: () => (S.elite.art || []).length < 4,
    make: () => ({ kind: pick(S.year < 1970 ? ['法国印象派','美国风景画','荷兰老大师'] : ['法国印象派','现代艺术','美国画家','当代艺术']), px: rnd$(clamp(0.02 * netWorth(), 3 * EW(), 400 * EW())) }),
    text: d => `纽约一家大拍卖行的晚间专场：一幅${d.kind}的画作，估价约 ${money(d.px)}。你的艺术顾问说，这位画家的作品这几年很抢手。`,
    why: () => artWhy(),
    opts: d => [['buy', `举牌买下（约 ${money(d.px * 1.12)}，含买方佣金）`, '挂在家里；价值随艺术品市场涨跌（算进净资产），可以在"💎 人脉与地位"里送拍卖会卖掉'], ['no', '只看不买']],
    pick: (d, k) => { if (k !== 'buy') return '你只是来看看。'; const cost = rnd$(d.px * 1.12); if (!canPayE(cost)) return '能马上动用的钱不够。';
      payE(cost, `🖼️ 拍下一幅${d.kind}的画`); (S.elite.art = S.elite.art || []).push({ kind:d.kind, px:cost, v:d.px, big: d.px > 100 * EW(), since: nowQ() }); addA('rep', 1); addA('mood', 2);
      return `落槌！这幅${d.kind}的画归你了（连佣金 ${money(cost)}）。`; } },
  tabloid: { icon:'📰', title:'小报上的流言', tier:2, w:2, cd:8,
    make: () => ({ story: pick(['你的生意靠贿赂官员','你们夫妻正在闹离婚','你家的钱来路不正','你的孩子在学校闯了大祸']), fee: rnd$(Math.max(1.5 * EW(), 0.002 * netWorth())) }),
    text: d => `一份小报的社交版登了一篇文章，说${d.story}。大部分是编的，可是你的朋友和生意伙伴都看到了。`,
    why: () => (S.year < 1964 ? '1964 年以前，各州的诽谤法对告状的人很有利：只要证明报道是假的、损害了你的名誉，报社是不是故意的并不重要，很多报社宁可登报道歉、赔钱了事。'
      : '1964 年，最高法院在《纽约时报》诉沙利文案中一致裁定：公职人员告媒体诽谤，必须证明对方"明知是假的，或者毫不在乎真假"（"实际恶意"）；1967 年起，有名的公众人物也适用这个标准。从此有钱有名的人很难告赢诽谤官司。')
      + (S.year > 2016 ? '2016 年，摔角明星"浩克"霍根告八卦网站 Gawker 侵犯隐私（不是诽谤），陪审团判赔 1.4 亿美元，Gawker 随后破产；后来人们才知道，是亿万富翁彼得·蒂尔替他出了约 1,000 万美元的律师费。' : ''),
    opts: d => [['sue', `告他们诽谤（律师费约 ${money(d.fee)}）`, `赢的机会约 ${pcE(S.year < 1964 ? 0.55 : 0.15)}（游戏估计）；输了反而让更多人知道这件事`], ['pr', `请公关公司发声明（约 ${money(rnd$(d.fee * 0.2))}）`, '把影响压下去一些'], ['no', '不理会']],
    pick: (d, k) => {
      if (k === 'no'){ addA('rep', -2); addA('mood', -2); return '你没有理会。过了一阵，大家就去议论别的事了，可还是有人记得。'; }
      if (k === 'pr'){ payE(rnd$(d.fee * 0.2), '📰 公关公司'); addA('rep', -0.5); return '声明发出去了，几家大报纸登了你的回应。'; }
      if (!canPayE(d.fee)) return '律师费一时拿不出来，只好作罢。';
      payE(d.fee, '⚖️ 诽谤官司的律师费');
      if (RNG() < (S.year < 1964 ? 0.55 : 0.15)){ const dm = rnd$(d.fee * 2); gainE(dm, '⚖️ 诽谤官司的赔偿'); addA('rep', 3); return `你赢了官司，报社登报道歉，还赔了 ${money(dm)}。`; }
      addA('rep', -3); addA('mood', -3);
      return S.year < 1964 ? '陪审团认为报道"大体属实"，你输了官司。' : '法院认为你是公众人物，你证明不了报社"明知是假的还要登"，官司输了。审判期间，这件事又被各家报纸翻出来登了一遍。'; } },
  pledge: { icon:'🤝', title:'"捐赠誓言"', tier:4, w:4, cd:99, from:2010,
    ok: () => !S.elite.pledge && !S.elite.pledged,
    text: () => '比尔·盖茨和沃伦·巴菲特写信邀请你签署"捐赠誓言"（The Giving Pledge）：承诺在生前或者遗嘱里，把一半以上的财产捐给慈善事业。',
    why: () => '2010 年 6 月，盖茨夫妇和巴菲特发起"捐赠誓言"，8 月 4 日公布了第一批 40 个签署的家庭（合计约 1,250 亿美元）。它不是法律合同，只是道德承诺：签了以后不捐，也没有任何处罚。2025 年美国政策研究所的报告发现，2010 年签字、现在还在世的人里，只有一对夫妇真的捐出了一半的财产。',
    opts: () => [['sign', '签署', '声誉 +8；之后每年第四季度捐出净资产的 2%（可以在"💎 人脉与地位"里反悔，但名声会受损）'], ['no', '婉拒']],
    pick: (d, k) => { if (k !== 'sign') return '你客气地回信婉拒了。'; S.elite.pledge = { y: S.year }; S.elite.pledged = true; addA('rep', 8); return '你的名字出现在了"捐赠誓言"的网站上，还附了一封你写的公开信。'; } },
  jet: { icon:'✈️', title:'私人飞机', tier:3, w:2, cd:10, from:1965,
    ok: () => !S.elite.jet,
    make: () => { const full = rnd$(140 * EW()); return { full, frac: rnd$(full / 16 * 1.15) }; },
    text: d => `飞机经纪人来推销：一架公务机约 ${money(d.full)}。` + (S.year >= 1987 ? `也可以只买十六分之一的份额（约 ${money(d.frac)}），每年能飞几十个小时，飞机和机组由公司打理。` : '有了它，去哪儿都不用排队、不用转机。'),
    why: () => '1964 年 10 月，第一架量产的里尔喷气机（Learjet 23）交付，售价约 60 万美元，是最早的小型公务机之一。'
      + (S.year >= 1987 ? '1986 年，前高盛高管桑图利的公司推出"分时共享"（NetJets）：几个人合买一架飞机，按份额分摊费用和飞行时间；1998 年，巴菲特的伯克希尔·哈撒韦以约 7.25 亿美元收购了这家公司。' : '')
      + '买飞机只是开始：机组、机库、保养和燃油每年还要花一大笔（游戏估计约为整架飞机价格的 10%），转手时通常只能卖回一半多一点。',
    opts: d => [['full', `买一架（${money(d.full)}，以后每年约 ${money(0.1 * d.full)}）`, '心情、人脉每季慢慢涨；可以在"💎 人脉与地位"里卖掉'], ...(S.year >= 1987 ? [['frac', `买十六分之一的份额（${money(d.frac)}，以后每年约 ${money(0.012 * d.full)}）`, '好处小一些，花费也小得多']] : []), ['no', '算了']],
    pick: (d, k) => { if (k === 'no') return '你说再看看。'; const px = k === 'full' ? d.full : d.frac; if (!canPayE(px)) return '能马上动用的钱不够。';
      payE(px, k === 'full' ? '✈️ 买公务机' : '✈️ 买公务机的份额'); S.elite.jet = { kind:k, px, up: k === 'full' ? 0.1 * d.full : 0.012 * d.full, since: nowQ() }; addA('rep', 1);
      return k === 'full' ? '你的公务机交付了，机身上漆着你家的姓氏缩写。' : '你成了分时共享计划的会员：提前几个小时打电话，飞机就在机场等你。'; } },
});
function estateTaxDue(nw){ return Math.round(estateTaxV2(S.year, Math.max(0, nw - swissBal())) * estateRelief()); }   // 藏在瑞士的钱不在遗产税的账上
function closeSwiss(){ ensureElite(S); const w = S.elite.swiss; if (!w) return { ok:false, msg:'没有这个账户' }; S.elite.swiss = null; gainE(w.bal, '🏔️ 瑞士账户的钱转回国内'); return { ok:true, msg:`账户关了，${money(w.bal)} 转回了国内。以前没报的税，并不会因此一笔勾销。` }; }
function sellArt(i){ ensureElite(S); const a = (S.elite.art || [])[i]; if (!a) return { ok:false, msg:'找不到这幅画' }; S.elite.art.splice(i, 1); const net = rnd$(a.v * 0.8); gainE(net, `🖼️ 卖掉${a.kind}的画（扣掉佣金）`); return { ok:true, msg:`画在拍卖会上卖了 ${money(rnd$(a.v))}，扣掉佣金到手 ${money(net)}（当初花了 ${money(a.px)}）。` }; }
function sellJet(){ ensureElite(S); const j = S.elite.jet; if (!j) return { ok:false, msg:'你没有飞机' }; const v = rnd$(jetVal(j, nowQ())); S.elite.jet = null; gainE(v, '✈️ 卖掉公务机'); return { ok:true, msg:`${j.kind === 'full' ? '飞机' : '份额'}卖了 ${money(v)}。` }; }
function dropPledge(){ ensureElite(S); if (!S.elite.pledge) return { ok:false, msg:'你没有签过' }; S.elite.pledge = null; addA('rep', -5); return { ok:true, msg:'你悄悄停止了按誓言捐款。有记者注意到了。' }; }
const tipB = d => { const c = contactBy(d.cid); return c ? 4 + 3 * c.lvl : 6; };
function shelterSave(d){ return Math.min(d.amt * 2 * (S.year < 1982 ? 0.7 : 0.5), (typeof taxRate === 'function' ? taxRate(S.year) : 0.17) * annualIncomeEst()); }

// 还没了结的资产，算进净资产的"其他投资"（invest.js 的 invOther）：长期持有的新股按估值（从上市第一天的价格慢慢走到最后的结局），
// 避税合伙按约三成（大多不赚钱），借给亲戚的钱、推销来的小盘股按面值
function todoVal(x, now){
  if (x.kind === 'ipohold'){ const n = Math.max(1, x.at - (x.t0 ?? x.at - 8)), k = clamp((now - (x.t0 ?? x.at - 8)) / n, 0, 1);
    return x.amt * Math.exp(Math.log(Math.max(0.01, 1 + x.day)) * (1 - k) + Math.log(Math.max(0.01, x.m)) * k); }
  if (x.kind === 'shelter') return x.amt * 0.3;
  if (x.kind === 'kinloan' || x.kind === 'pump') return x.amt;
  return 0;
}
function eliteVal(st = S){
  if (!st || !st.elite || !st.elite.todo) return 0;
  const now = qi(st.year, st.q); let v = 0;
  for (const x of st.elite.todo) v += todoVal(x, now);
  const E = st.elite;
  if (E.swiss) v += E.swiss.bal;
  for (const a of E.art || []) v += a.v;
  if (E.jet) v += jetVal(E.jet, now);
  return v;
}

// ═════════ 每季开始：抽事件、熟人介绍的投资 ═════════
const EV_P = [0.06, 0.12, 0.2, 0.28, 0.35];   // 每季碰到一件事的概率（按财富阶层）
function eliteBegin(important){
  ensureElite(S);
  const E = S.elite;
  if (S.mil || S.dead || S.age < 21) return;
  // 熟人答应介绍的投资机会
  if (E.dealTip && nowQ() <= E.dealTip.until && !S.dealOffer && typeof makeOffer === 'function' && RNG() < 0.6){
    const acc = typeof accredInfo === 'function' && accredInfo().ok, Y = S.year, has = ty => (S.deals || []).some(x => x.type === ty);
    const ty = E.dealTip.role === 'banker' && Y >= 1966 && acc && investableE() >= 10 * EW() && !has('hedge') ? 'hedge' : E.dealTip.role === 'exec' && Y >= 1980 && acc ? 'angel' : 'biz';
    S.dealOffer = makeOffer(ty, `${E.dealTip.name}（${E.dealTip.title}）`);
    important.push(`${DEAL_TYPE[ty].icon} ${E.dealTip.name}向你推荐了一个投资机会：${S.dealOffer.name}。只在本季有效，去"私人投资"里看看。`);
    E.dealTip = null;
  }
  if (S.pending.some(c => c.type === 'elite')) return;
  if (E.swiss && S.year === 2009 && S.q >= 2 && !E.ovdpSeen){ E.ovdpSeen = true; pushCard({ type:'elite', ev:'ovdp', d:{} }); important.push('🏔️ 瑞银案和国税局的"自愿披露计划"——有件事等你决定。'); return; }
  const t = eliteTier(), p = EV_P[t] + clamp((S.a.net - 50) / 500, -0.03, 0.05);
  if (RNG() >= p) return;
  const now = nowQ();
  const pool = Object.keys(EEV).filter(k => { const e = EEV[k]; return !e.hidden && t >= e.tier && S.year >= (e.from || 0) && S.year <= (e.to || 9999)
    && !(E.seen[k] != null && now - E.seen[k] < (e.cd ?? 99) * 4) && (!e.ok || e.ok()); });
  if (!pool.length) return;
  // 阶层越高，越容易碰到这个阶层才有的事
  const k = wpick(pool.map(x => [x, (EEV[x].w || 1) * (t >= 3 ? 1 + EEV[x].tier : t >= 2 ? 1 + 0.5 * EEV[x].tier : 1)]));
  const d = EEV[k].make ? EEV[k].make() : {};
  if (!d) return;
  E.seen[k] = now;
  pushCard({ type:'elite', ev:k, d });
  important.push(`${EEV[k].icon} ${EEV[k].title}——有件事等你决定。`);
}
function eliteCardInfo(c){ const e = EEV[c.ev]; return e ? { icon:e.icon, title:e.title, opts: e.opts(c.d) } : { icon:'❓', title:'', opts:[['ok', '知道了']] }; }
function eliteCardText(c){ const e = EEV[c.ev]; return e ? { text: e.text(c.d), why: e.why ? e.why(c.d) : '' } : { text:'', why:'' }; }
function eliteDecide(c, key){
  ensureElite(S);
  const e = EEV[c.ev]; if (!e) return '这件事已经过去了。';
  const msg = e.pick(c.d, key);
  S.elite.log.unshift({ q: nowQ(), icon: e.icon, title: e.title, msg }); if (S.elite.log.length > 30) S.elite.log.length = 30;
  return msg;
}

// ═════════ 每季结算：熟人、董事会、理事会、寄宿学校、游艇、到期的事 ═════════
function eliteQuarter(M, notes, important, lessons){
  ensureElite(S);
  const E = S.elite, now = nowQ(), W = EW(), tax = typeof taxRate === 'function' ? taxRate(S.year) : 0.15;
  // 财富阶层升级
  const t = eliteTier();
  if (t > E.maxTier){ E.maxTier = t; if (t >= 1) important.push(`${WTIER[t].icon} 你家的净资产进入了"${WTIER[t].name}"（${WTIER[t].pct}）。圈子变了，会有新的人和事找上门——见"💎 人脉与地位"。`); }
  // 熟人：不联系就慢慢疏远（每周社交时间多、在同一个俱乐部里，疏远得慢）
  const clubOn = S.dating && S.dating.ch.club;
  for (const c of E.contacts) c.close -= (S.time && S.time.social >= 8 ? 1 : 2) * (clubOn && ['exec','banker','lawyer','society'].includes(c.role) ? 0.5 : 1);
  const lost = E.contacts.filter(c => c.close < 8);
  if (lost.length){ E.contacts = E.contacts.filter(c => c.close >= 8); notes.push(`🤝 你和${lost.map(c => c.name).join('、')}渐渐断了联系。`); }
  // 孩子在私立学校、寄宿学校：家长会、募捐晚会上会认识别的家长（多是老板、高管、律师、医生）
  const sch = schoolCircle();
  if (sch.n && RNG() < 0.04 + 0.03 * sch.n + (sch.prep ? 0.05 : 0)){
    const c = addContact(sch.prep ? richRole() : pickRole([['owner', 3], ['exec', 3], ['lawyer', 2], ['doctor', 2], ['banker', 1], ['pol', 1], ['society', 1]]),
      sch.prep ? 2 + (RNG() < 0.4 ? 1 : 0) : 1 + (RNG() < 0.3 ? 1 : 0), `${sch.kid}学校的家长会上`, 45);
    if (E.contacts.includes(c)) important.push(`🏫 在${sch.kid}学校的家长会上，你认识了${c.name}（${cTitle(c)}）。去"🤝 人脉"里看看——关系到 50 以上就能请${c.g === 'F' ? '她' : '他'}帮忙。`);
  }
  // 董事会
  for (const b of [...E.boards]){
    const net = b.fee / 4 * (1 - tax); S.cash += net; oneoff(`🏛️ ${b.co}的董事酬金（税后）`, net);
    if (RNG() < (b.pub ? 0.0025 : 0.001)){
      const pay = W * (b.pub ? 1.5 : 0.3) * (S.year >= 1987 ? 0.3 : 1);
      payE(pay, '⚖️ 董事责任赔偿'); addA('rep', -6); E.boards = E.boards.filter(x => x !== b);
      important.push(`⚖️ ${b.co}爆出财务丑闻，投资人起诉全体董事。${S.year >= 1987 ? '董事责任险赔了大部分，' : ''}你自己掏了 ${money(pay)}，辞去了董事职务。`);
    }
  }
  // 理事会：每年第四季度兑现捐款承诺
  if (E.museum && S.q === 4){ payE(E.museum.give, `🖼️ 给${E.museum.inst}的年度捐款`); addA('rep', 1.5); }
  // 基金会：每年捐出约 5%，声誉慢慢涨；规模跟着股市走
  if (E.fdn){ E.fdn.size *= (1 + (M ? M.stk : 0) / 100) * (1 - 0.05 / 4); if (S.q === 4) addA('rep', E.fdn.amt > 0.2 * Math.max(1, netWorth()) ? 1 : 0.5); }
  // 寄宿学校
  for (const k of kidsHome()) if (k.prep && k.prep.fee){
    if (kidAge(k) >= 18){ k.prep = 'done'; continue; }
    payE(k.prep.fee / 4, `🏫 ${k.name}的寄宿学校学费`); k.env += 72; k.envN++;
  }
  // 游艇、保镖
  if (E.yacht){ payE(E.yacht.px * 0.1 / 4, '🛥️ 游艇的维护、停泊和船员'); if (S.q === 3) addA('mood', 1); }
  if (E.guard){ if (now > E.guard.until) E.guard = null; else payE(E.guard.fee / 4, '🛡️ 保镖和安保'); }
  // 大使任期
  if (E.amb){ if (now >= E.amb.to){ important.push(`🇺🇸 你在${E.amb.post}的大使任期结束了，回到了美国。以后人们都叫你"大使先生/女士"。`); E.ambDone = E.amb.post; E.amb = null; } else { addA('rep', 0.5); addA('mood', 0.5); } }
  // 瑞士账户：一部分股票、一部分存款，扣掉银行每年约 1% 的费用；每年有一定机会被查出来
  if (E.swiss){
    const r = (0.4 * ((M && M.stk) || 0) + ((M && M.rf) || 0)) / 100 - 0.0025;
    E.swiss.bal = Math.max(0, E.swiss.bal * (1 + r)); E.swiss.max = Math.max(E.swiss.max || 0, E.swiss.bal);
    if (RNG() < swissRisk(S.year) / 4){
      const bal = E.swiss.bal, pen = rnd$(bal * (S.year >= 2008 ? 0.5 : 0.3)); E.swiss = null;
      gainE(bal, '🏔️ 瑞士账户的钱被追回国内'); payE(pen, '⚖️ 逃税的补税和罚款'); addA('rep', -12); addA('mood', -10);
      important.push(`⚖️ 国税局查到了你在瑞士的账户：账户里的 ${money(bal)} 被追回国内，你交了 ${money(pen)} 的补税和罚款，名字上了报纸。`);
    }
  }
  // 画：随艺术品市场涨跌（游戏估计）
  for (const a of E.art || []) a.v = Math.max(0.05 * a.px, a.v * (1 + 0.012 + 0.3 * (((M && M.stk) || 0) / 100 - 0.02) + artIdx() - (a.big ? 0.003 : 0) + 0.05 * randn()));
  // 私人飞机
  if (E.jet){ payE(E.jet.up / 4, '✈️ 公务机的机组、机库、保养和燃油'); addA('mood', E.jet.kind === 'full' ? 0.6 : 0.3); addA('net', E.jet.kind === 'full' ? 0.3 : 0.15); }
  // 捐赠誓言：每年第四季度捐出净资产的 2%
  if (E.pledge && S.q === 4){ const g = rnd$(0.02 * Math.max(0, netWorth())); if (g > 0){ payE(g, '🤝 捐赠誓言的年度捐款'); addA('rep', 1); } }
  // 到期的事
  const due = E.todo.filter(x => x.at <= now); E.todo = E.todo.filter(x => x.at > now);
  for (const x of due) dueThing(x, important, notes);
}
function dueThing(x, important, notes){
  const W = EW();
  switch (x.kind){
    case 'cosign':
      if (RNG() < x.p){ const pay = rnd$(x.amt * 0.6); payE(pay, '✍️ 替朋友还贷款'); addA('mood', -5); important.push(`✍️ 你担保的那笔贷款，朋友还不上了。银行直接找上了你：你替他还了 ${money(pay)}。`); }
      else notes.push('✍️ 你担保的那笔贷款，朋友已经还清了，担保解除。');
      break;
    case 'kinloan':
      if (RNG() < x.p){ gainE(x.amt, `👪 ${x.who}还的钱`); notes.push(`👪 ${x.who}把借你的 ${money(x.amt)} 还上了。`); }
      else { important.push(`👪 ${x.who}借的 ${money(x.amt)} 一直没还。你没好意思再提。`); addA('mood', -2); }
      break;
    case 'shelter': {
      const back = rnd$(x.amt * clamp(0.3 + 0.25 * randn(), 0, 1.2));
      if (back > 0) gainE(back, `🛢️ ${x.kind}的清算`);
      let msg = `🛢️ 你投的${x.kind}清算了，只拿回 ${money(back)}（当初投了 ${money(x.amt)}）。`;
      if (RNG() < x.audit){ const pen = rnd$(x.sv * 1.45); payE(pen, '🛢️ 补税、罚款和利息'); msg += `国税局查账后不认这笔"亏损"，你补交了税款、罚款和利息共 ${money(pen)}。`; }
      important.push(msg); break;
    }
    case 'pump': { const left = rnd$(x.amt * (0.05 + 0.2 * RNG())); gainE(left, '☎️ 卖掉推销的小盘股'); important.push(`☎️ 那只"下个月翻倍"的小盘股一路暴跌，经纪人也不接电话了。你卖掉时只剩 ${money(left)}（买入 ${money(x.amt)}）。`); addA('mood', -4); break; }
    case 'ipohold': { const v = rnd$(x.amt * x.m); gainE(v, `📈 卖掉${x.co}的股票`); important.push(`📈 你长期持有的${x.co}股票，到现在值 ${money(v)}（认购时 ${money(x.amt)}）。${x.m < 0.3 ? '互联网泡沫破了，很多当年的明星公司跌得所剩无几。' : x.m > 1.5 ? '这家公司活了下来，还越做越大。' : ''}`); break; }
    case 'amb':
      if (RNG() < x.p && !S.elite.amb && !S.dead) pushCard({ type:'elite', ev:'amb2', d:{ who:x.who, post: pick(AMB_POSTS) } });
      else notes.push(`🇺🇸 新总统的大使名单公布了，上面没有你。`);
      break;
  }
}

// ═════════ 退出：卖游艇、辞去董事和理事 ═════════
const yachtResale = () => S.elite && S.elite.yacht ? rnd$(S.elite.yacht.px * 0.5 * Math.pow(0.95, (nowQ() - S.elite.yacht.since) / 4)) : 0;
function sellYacht(){
  ensureElite(S);
  if (!S.elite.yacht) return { ok:false, msg:'你没有游艇' };
  const v = yachtResale(); gainE(v, '🛥️ 卖掉游艇'); S.elite.yacht = null;
  return { ok:true, msg:`游艇卖了 ${money(v)}。` };
}
function leaveBoard(i){
  ensureElite(S);
  const b = S.elite.boards[i]; if (!b) return { ok:false, msg:'找不到这个董事会' };
  S.elite.boards.splice(i, 1);
  return { ok:true, msg:`你辞去了${b.co}的董事职务。` };
}
function leaveMuseum(){
  ensureElite(S);
  if (!S.elite.museum) return { ok:false, msg:'你不是理事' };
  const m = S.elite.museum; S.elite.museum = null; addA('rep', -1);
  return { ok:true, msg:`你辞去了${m.inst}的理事。` };
}

// ═════════ 交棒：家族的东西留下，个人的东西清掉 ═════════
function eliteHandover(kid){
  ensureElite(S);
  const E = S.elite;
  // 世交：关系很近的熟人会继续照顾下一代，但情分减半
  E.contacts = E.contacts.filter(c => c.close >= 60).map(c => ({ ...c, close: Math.round(c.close * 0.5), from: `世交（${c.from}）`, used: -99 }));
  E.boards = []; E.museum = null; E.amb = null; E.pledge = null; E.pledged = false; delete E.seen.pledge; E.guard = null; E.ref = null; E.dealTip = null; E.trust = null; E.todo = E.todo.filter(x => x.kind !== 'amb');   // 没了结的投资、借出去的钱、担保都跟着家产走
  E.heirFx = kid ? { name:kid.name, born:kid.born, legacy: kid.legacy === true, prep: !!(kid.prep && kid.prep !== 'no') } : null;
  if (kid && kid.debut === 'grand'){ addA('net', 8); addA('rep', 4); }
  if (kid && kid.debut === 'cot'){ addA('net', 4); addA('rep', 2); }
  if (E.reg) addA('net', 3);
  if (E.fdn){ addA('rep', 3); addA('net', 2); }
  E.maxTier = eliteTier();
}

// ═════════ 有钱人才会关心的历史事件 ═════════
const ELITE_EVENTS = [
{ year:1935, phase:'post', q2:3, icon:'🎩', title:'"向富人征税"',
  cond: S => eliteTier() >= 2,
  text:'8 月，罗斯福签署《1935 年税法》，人称"财富税法"：年收入超过 500 万美元的部分，所得税附加税率提高到 75%（加上 4% 的普通税共 79%）；大额遗产的税率提高到 70%。',
  why:'据说当时全美国只有一个人的年收入落在最高一档：小约翰·D·洛克菲勒（Tax Notes、杜克大学法学评论）。这部税法更大的影响在遗产税：福特家族担心交不起遗产税、被迫卖掉公司股票，于是在 1936 年 1 月设立了福特基金会，把没有投票权的股份留给基金会。从此，"基金会 + 信托"成了美国豪门传承财富的标准做法。',
  concept:'遗产税' },
{ year:1969, phase:'post', q2:4, icon:'🧾', title:'155 个不交税的富人',
  cond: S => eliteTier() >= 2,
  text:'12 月，尼克松签署《1969 年税制改革法》。这一年初，即将卸任的财政部长约瑟夫·巴尔在国会作证：1967 年有 155 个调整后总收入超过 20 万美元的人，没有交一分钱联邦所得税，其中 21 人的收入超过 100 万美元——而且全都合法。',
  why:'据说那一年议员们收到的选民来信里，抱怨这件事的比抱怨越战的还多。新法设立了"最低税"（后来演变成"替代性最低税" AMT），让靠各种减免把税基压到零的高收入者至少交一点税；还规定私人基金会每年必须捐出一部分资产，不能只当避税工具。',
  concept:'最低税' },
{ year:1981, phase:'post', q2:3, icon:'✂️', title:'里根减税',
  cond: S => eliteTier() >= 2,
  text:'8 月，里根签署《1981 年经济复苏税法》：个人所得税最高税率从 70% 降到 50%（1982 年起）；遗产税的免税额从 $175,625 逐年提高到 1987 年的 $600,000，最高税率从 70% 降到 55%；夫妻之间的遗产转移完全免税。',
  why:'高边际税率下，有钱人花大量精力避税（比如投资避税合伙）；降低税率、拓宽税基的思路在 1986 年的税改中走得更远。批评者则认为减税让收入差距迅速扩大：1980 年代以后，收入最高 1% 家庭的收入占比一路上升。',
  concept:'遗产税' },
{ year:1986, phase:'post', q2:4, icon:'📑', title:'1986 年税制改革',
  cond: S => eliteTier() >= 2,
  text:'10 月，里根签署《1986 年税制改革法》：个人所得税最高税率降到 28%（1988 年起），同时取消了大量减免；"被动亏损"规则基本终结了有限合伙避税投资；"隔代转移税"也收紧了，有钱人家不能再用跳过一代人的信托躲开一次遗产税。',
  why:'这是两党合作的大税改：用取消减免的钱换来更低的税率。避税合伙的市场几乎一夜之间消失。不过税率在 1990 年代又逐步回升（1993 年最高 39.6%）。',
  concept:'遗产税' },
{ year:2010, phase:'pre', q2:1, icon:'🕳️', title:'没有遗产税的一年',
  cond: S => eliteTier() >= 3,
  text:'按照 2001 年的减税法案，2010 年这一年联邦遗产税暂时取消，2011 年又会恢复——而国会迟迟没有修补。这一年去世的富豪，继承人可以一分钱遗产税都不交。',
  why:'2010 年 7 月，纽约洋基队老板乔治·斯坦布伦纳去世，他的继承人因此免交了巨额遗产税，媒体戏称这是"死得正是时候"。12 月，国会通过新法，2011–2012 年的遗产税定为免税额 $500 万、税率 35%，并允许 2010 年去世者的家属在"不交遗产税"和新规则之间选择。',
  concept:'遗产税' },
{ year:2017, phase:'post', q2:4, icon:'📈', title:'遗产税免税额翻倍',
  cond: S => eliteTier() >= 3,
  text:'12 月，特朗普签署《减税与就业法》：2018 年起，遗产税的免税额从约 $549 万翻倍到约 $1,118 万（夫妻合计约 $2,236 万），之后按通胀调整；2025 年为 $1,399 万。',
  why:'免税额这么高，每年需要交遗产税的家庭只剩一两千户。2025 年 7 月的新法又把 2026 年的免税额定为 $1,500 万。',
  concept:'遗产税' },
];
Object.assign(CONCEPTS, {
  '遗产税': { year:1935, title:'遗产税', why: estWhy() },
  '弱关系的力量': { year:1973, title:'弱关系的力量',
    why:'社会学家格兰诺维特 1973 年的论文《弱关系的力量》：他调查波士顿郊区换工作的专业和管理人员，发现一半以上靠熟人介绍找到新工作，而且帮上忙的大多是"偶尔见面"的泛泛之交，而不是天天见面的好朋友——好朋友知道的消息你多半也知道。2022 年《科学》杂志发表的领英 2,000 万用户实验也发现，不太熟的关系对换工作帮助最大（Rajkumar 等）。' },
  '最低税': { year:1969, title:'最低税',
    why:'1969 年，财政部长巴尔在国会作证：1967 年有 155 个年收入超过 20 万美元的人一分钱联邦所得税都没交。国会随即设立"最低税"，1978 年和 1982 年改成"替代性最低税"（AMT）：先按普通办法算一遍税，再把各种减免加回去按较低的税率算一遍，两者取高。' },
});
EVENTS.push(...ELITE_EVENTS);
for (const e of ELITE_EVENTS) if (e.concept && !CONCEPTS[e.concept]) CONCEPTS[e.concept] = { why:e.why, year:e.year, title:e.title };
