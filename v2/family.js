// ═══════════════════════════════════════════════════════════════
// v2 第二阶段：恋爱（认识人的渠道）· 婚姻与家庭分工 · 伴侣补偿与满意度 · 离婚
//             · 生育与子女培养 · 征兵与服役 · 去世与家族托管 · 交棒给亲手养大的孩子
// 这里不碰页面（DOM），方便在 node 里自动测试
// ═══════════════════════════════════════════════════════════════

// ═════════ 历史数据 ═════════
// 异性伴侣是怎么认识的：当年认识的夫妻里，各渠道的占比（%；一对夫妻可以同时算几个渠道，所以合计超过 100）
// 1995、2017 年：Rosenfeld, Thomas & Hausen 2019（PNAS）附录表 S3
// 1940 年：Rosenfeld & Thomas 2012（家人约 24%、朋友 21%、中学 21%、大学 5%；同事、教会、邻居、酒吧是从图上读出的近似值）
// 其他年份是插值；2017 年"酒吧/餐厅"的 27% 里，有一部分是网上认识、第一次见面约在酒吧的，这里扣掉了（估计值）
// "上流社交圈"不在调查的分类里，是游戏加的小渠道（估计值）
const MEET = {
  family:  [[1925,25],[1940,24],[1960,20],[1985,17],[1995,15],[2009,10],[2017,7],[2025,6]],
  friends: [[1925,20],[1940,21],[1960,28],[1985,34],[1995,33],[2009,28],[2017,20],[2025,19]],
  school:  [[1925,21],[1940,21],[1960,16],[1985,12],[1995,10],[2009,7],[2017,5],[2025,5]],
  college: [[1925,4],[1940,5],[1960,8],[1985,10],[1995,9],[2009,7],[2017,4],[2025,4]],
  work:    [[1925,9],[1940,10],[1960,14],[1985,19],[1995,19],[2009,16],[2017,11],[2025,10]],
  church:  [[1925,14],[1940,13],[1960,11],[1985,8],[1995,7],[2009,5],[2017,4],[2025,4]],
  hood:    [[1925,14],[1940,13],[1960,11],[1985,9],[1995,8],[2009,5],[2017,3],[2025,3]],
  bar:     [[1925,7],[1940,8],[1960,12],[1985,18],[1995,19],[2009,17],[2017,14],[2025,13]],
  online:  [[1925,0],[1994,0],[1995,2],[2000,7],[2009,22],[2017,39],[2025,40]],
  club:    [[1925,2],[2025,2]],
};
const CH = {
  family:  { name:'家人介绍', icon:'👪', k:0.55, bond:4, desc:'父母、亲戚牵线。对方的家境和你家相近。' },
  friends: { name:'朋友介绍', icon:'🤝', k:0.5, bond:2, desc:'朋友圈里认识。人脉越广机会越多；对方的学历、阶层和你的朋友圈相近。' },
  school:  { name:'中学同学', icon:'🏫', k:0.8, bond:6, desc:'高中时就认识的人，只在 20 岁以前有。' },
  college: { name:'大学', icon:'🎓', k:0.6, bond:2, desc:'在读大学、师范、护士学校或研究生院时认识。对方学历和你相近，家境偏好。' },
  work:    { name:'同事', icon:'💼', k:0.7, bond:3, desc:'在单位里认识。对方的职业、收入和你接近；单位里异性越多，机会越多。' },
  church:  { name:'教会', icon:'⛪', k:0.55, bond:3, join:true, hours:3, desc:'每周礼拜和教会活动约 3 小时，不花钱。各个阶层都有，观念偏传统，想要的孩子偏多。' },
  hood:    { name:'邻居', icon:'🏘️', k:0.55, bond:2, desc:'住得近的人。对方的阶层和你住的地方相近。' },
  bar:     { name:'舞厅/酒吧/餐厅', icon:'💃', k:0.3, bond:0, join:true, hours:4, desc:'出去玩要花时间也花钱。什么人都有，第一印象主要看外貌。' },
  online:  { name:'交友网站/软件', icon:'🌐', k:0.2, bond:-2, join:true, hours:3, desc:'人选最多、范围最广；但资料可能有水分，见面后才知道真实情况。' },
  club:    { name:'上流社交圈', icon:'🎩', k:0.45, bond:0, join:true, hours:3, desc:'乡村俱乐部、社交舞会、慈善晚宴。入会费和年费很贵，里面主要是富裕家庭。' },
};
const CH_ORDER = ['family','friends','school','college','work','church','hood','bar','online','club'];
const COLLEGE_PROGS = ['normal','nursing','cc','state','elite','law','med','mba','ms','bizcol'];
// 初婚年龄中位数（人口普查局 MS-2 表）
const MARRY_AGE = {
  M:[[1920,24.6],[1930,24.3],[1940,24.3],[1950,22.8],[1956,22.5],[1960,22.8],[1970,23.2],[1980,24.7],[1990,26.1],[2000,26.8],[2010,28.2],[2020,30.5],[2025,30.2]],
  F:[[1920,21.2],[1930,21.3],[1940,21.5],[1950,20.3],[1956,20.1],[1960,20.3],[1970,20.8],[1980,22.0],[1990,23.9],[2000,25.1],[2010,26.1],[2020,28.1],[2025,28.6]],
};
// 已婚女性就业率（1920–1970：Goldin，已婚白人女性；之后：劳工统计局）· 未婚女性就业率（近似）
const MW_LFP = [[1925,0.08],[1930,0.098],[1940,0.125],[1944,0.22],[1946,0.18],[1950,0.2],[1960,0.298],[1970,0.385],[1980,0.5],[1990,0.58],[2000,0.61],[2010,0.61],[2025,0.6]];
const SINGLE_F_LFP = [[1925,0.47],[1950,0.5],[1960,0.48],[1970,0.53],[1980,0.62],[1990,0.67],[2000,0.69],[2025,0.64]];
// 分工观念：认为"男主外、女主内"更好的人（1977 年起：综合社会调查 GSS；之前按盖洛普 1936–38 年约八成人反对已婚女性外出工作估计）
const TRAD = [[1925,0.82],[1945,0.8],[1960,0.78],[1970,0.72],[1977,0.66],[1985,0.48],[1994,0.34],[2010,0.3],[2018,0.25],[2025,0.24]];
const EGAL = [[1925,0.03],[1960,0.05],[1977,0.14],[1994,0.32],[2010,0.4],[2025,0.45]];
// 想要几个孩子（平均；按盖洛普"理想的子女数"调查和总和生育率的走势估计）
const WANT_KIDS = [[1925,3.0],[1936,2.6],[1945,3.2],[1957,3.6],[1967,3.2],[1973,2.5],[2025,2.4]];
// 离婚率：每 1000 个已婚女性每年离婚的人数（国家卫生统计中心 NCHS；鲍林格林州立大学 NCFMR）
const DIV_RATE = [[1925,7.2],[1935,7.8],[1940,8.8],[1945,14.4],[1946,17.9],[1950,10.3],[1958,8.9],[1965,10.6],[1970,14.9],[1975,20.3],[1979,22.8],[1985,21.7],[1990,20.9],[1995,19.8],[2000,18.8],[2005,17.6],[2010,17.9],[2015,16.9],[2019,15.5],[2022,14.6],[2025,14.4]];
// 孕产妇死亡率（每 10 万次活产）· 婴儿死亡率（每 1000 个活产婴儿，一岁以内）· 1–4 岁儿童每年死亡概率（CDC/NCHS，近似）
const MMR = [[1925,650],[1930,673],[1935,582],[1940,376],[1945,207],[1950,83],[1955,47],[1960,37],[1970,22],[1980,9.2],[1990,8.2],[2000,9.8],[2010,16],[2019,20],[2021,33],[2023,19],[2025,19]];
const IMR = [[1925,71.7],[1930,64.6],[1935,55.7],[1940,47.0],[1945,38.3],[1950,29.2],[1955,26.4],[1960,26.0],[1965,24.7],[1970,20.0],[1975,16.1],[1980,12.6],[1985,10.6],[1990,9.2],[1995,7.6],[2000,6.9],[2010,6.1],[2020,5.4],[2025,5.5]];
const CHILD_MR = [[1925,0.008],[1940,0.003],[1950,0.0014],[1970,0.0008],[2000,0.0003],[2025,0.00025]];
// 一场普通婚礼约为当年平均年薪的多少（估计值；2023 年 The Knot 调查的平均花费约 $35,000）
const WEDDING = [[1925,0.25],[1945,0.25],[1960,0.3],[1980,0.35],[2000,0.5],[2025,0.55]];
const WED_STYLES = {
  court:  { name:'法院登记', flat:0.02, desc:'只请几个亲友到市政厅登记。' },
  simple: { name:'简单婚礼', f:0.5, desc:'教堂仪式加一顿家宴。' },
  normal: { name:'普通婚礼', f:1, desc:'和同时代大多数人差不多。' },
  grand:  { name:'体面的大婚礼', f:2.2, desc:'大酒店、乐队、几百位宾客。' },
};
// 生孩子自己掏的钱（医院、医生；约为平均年薪的多少，估计值）
const BIRTH_COST = [[1925,0.04],[1940,0.05],[1950,0.07],[1965,0.08],[1980,0.06],[2000,0.05],[2025,0.05]];
// 托育：一个 6 岁以下孩子全职托育一年约为平均年薪的多少（2024 年全国平均 $13,128，Child Care Aware；早年主要是雇保姆，估计值）
const CC_RATIO = [[1925,0.16],[1950,0.15],[1970,0.15],[1990,0.17],[2010,0.2],[2025,0.2]];
const DOM_WAGE = 0.45;          // 家政工的时薪约为平均时薪的 45%（劳工统计局；近似）
// 一个家庭每周的家务时间（不含育儿；按 Vanek 1974、Bianchi 等人的时间日志研究整理，近似）· 单身自己住
const HOUSEWORK = [[1925,44],[1945,40],[1965,34],[1985,28],[2005,25],[2025,24]];
const SINGLE_HW = [[1925,12],[1965,10],[2025,8]];
// 培养孩子的投入（每个孩子每年，占平均年薪的比例）：0–5 岁 / 6–17 岁
const INV = {
  basic: { name:'基本', y0:0, y6:0, add:0, desc:'公立学校，没有额外开销。' },
  plus:  { name:'用心', y0:0.03, y6:0.06, add:6, desc:'书、兴趣班、夏令营。' },
  elite: { name:'精英', y0:0.1, y6:0.25, add:14, desc:'私立学校、家教、各种特长班。家长圈子：会认识别的家长（多是老板、高管、律师、医生），偶尔有人拉你入股生意。' },
};
// 理财：伴侣按自己的观念，认为"本来就该自己管"的份额（家务和带孩子的份额按两人的总劳动时间算，见 fairDomShare）
const EXPECT = {
  F: { trad:{ house:1, kids:1, money:0 }, modern:{ house:0.7, kids:0.7, money:0.3 }, egal:{ house:0.5, kids:0.5, money:0.5 } },
  M: { trad:{ house:0, kids:0, money:1 }, modern:{ house:0.3, kids:0.3, money:0.7 }, egal:{ house:0.5, kids:0.5, money:0.5 } },
};
const ATT_NAME = { trad:'传统（男主外、女主内）', modern:'折中', egal:'平等（两人都工作、家务对半）' };
const SPEND_NAME = { frugal:'节俭', normal:'普通', spender:'爱花钱' };
const RISK_NAME = { cons:'保守', mid:'中等', aggr:'激进' };
// 各职业的女性占比（人口普查各年职业统计，近似）
const OCC_FS = {
  farmhand:[[1925,0.08],[1970,0.12],[2025,0.25]], worker:[[1925,0.2],[1942,0.25],[1944,0.33],[1946,0.22],[1970,0.28],[2000,0.3],[2025,0.28]],
  clerk:[[1925,0.5],[1950,0.62],[1970,0.75],[2000,0.79],[2025,0.73]], sales:[[1925,0.25],[1970,0.38],[2025,0.49]],
  postal:[[1925,0.08],[1970,0.25],[2025,0.42]], teacher:[[1925,0.82],[1960,0.7],[1990,0.73],[2025,0.76]], nurse:[[1925,0.97],[1970,0.97],[2025,0.87]],
  banker:[[1925,0.1],[1960,0.2],[1990,0.5],[2025,0.6]], accountant:[[1925,0.08],[1950,0.15],[1970,0.25],[1990,0.5],[2025,0.6]],
  engineer:[[1925,0.005],[1960,0.008],[1980,0.06],[2000,0.11],[2025,0.16]], coder:[[1925,0.25],[1990,0.35],[2010,0.24],[2025,0.23]],
  manager:[[1925,0.1],[1970,0.17],[1990,0.35],[2025,0.42]], finance:[[1925,0.05],[1970,0.1],[1990,0.3],[2025,0.38]],
  lawyer:[[1925,0.015],[1970,0.05],[1990,0.24],[2025,0.39]], doctor:[[1925,0.05],[1970,0.08],[1990,0.17],[2025,0.38]], wpa:[[1925,0.15],[2025,0.15]],
};
const F_LF = [[1925,0.21],[1940,0.25],[1944,0.35],[1946,0.28],[1950,0.29],[1960,0.33],[1970,0.38],[1980,0.42],[1990,0.45],[2000,0.47],[2025,0.47]];  // 劳动力中女性的比例
const OCC_SIZE = { farmhand:[[1925,1.6],[1950,0.6],[1980,0.15],[2025,0.1]], worker:3, sales:1.2, clerk:2, postal:0.3, nurse:0.5, teacher:0.9,
  banker:0.4, accountant:0.5, engineer:0.5, coder:0.6, manager:0.9, finance:0.3, lawyer:0.25, doctor:0.25 };
const OCC_EDU = { farmhand:0, worker:0, sales:0, clerk:1, postal:1, banker:1, nurse:2, teacher:2, manager:2, accountant:2, engineer:3, coder:3, finance:3, lawyer:5, doctor:5 };
const WORKPLACE = { farmhand:'farm', worker:'factory', wpa:'factory', clerk:'office', sales:'office', banker:'office', accountant:'office', manager:'office',
  finance:'office', lawyer:'office', postal:'office', teacher:'school', nurse:'hospital', doctor:'hospital', engineer:'tech', coder:'tech' };
const WP_OCCS = { farm:['farmhand','worker'], factory:['worker','clerk','engineer','manager'], office:['clerk','sales','banker','accountant','manager','finance','lawyer'],
  school:['teacher','clerk'], hospital:['nurse','doctor','clerk'], tech:['engineer','coder','manager','clerk'] };
// 25–29 岁的人里：读完高中的比例 · 有本科学历的比例（人口普查局；1925 年为估计值）
const HS_SHARE = [[1925,0.27],[1940,0.38],[1950,0.52],[1960,0.61],[1970,0.75],[1980,0.85],[2000,0.88],[2020,0.93],[2025,0.93]];
const BA_SHARE = { M:[[1925,0.05],[1940,0.069],[1950,0.096],[1960,0.144],[1970,0.2],[1980,0.24],[1990,0.237],[2000,0.279],[2010,0.28],[2020,0.356],[2025,0.36]],
                   F:[[1925,0.03],[1940,0.049],[1950,0.059],[1960,0.075],[1970,0.12],[1980,0.209],[1990,0.228],[2000,0.301],[2010,0.357],[2020,0.419],[2025,0.42]] };
const COLLEGE_ATTEND = [[1925,0.07],[1940,0.09],[1950,0.14],[1960,0.22],[1970,0.32],[1980,0.31],[1990,0.36],[2000,0.36],[2010,0.41],[2025,0.4]];   // 18–24 岁在读大学的比例
// 择偶时看重什么（0–1 权重；1940 → 2010 线性变化）
// 参考 Buss 等 2001《半个世纪的择偶偏好》（1939–1996 年六次调查）：两性都越来越看重相互吸引；
// 男性越来越看重女方的经济前景和学历；"会做家务"的重要性下降；女性一直比男性更看重对方的经济前景
const PREF = {
  F: { earn:[0.36,0.28], looks:[0.12,0.18], edu:[0.10,0.14], char:[0.24,0.28], home:[0.00,0.05], cls:[0.18,0.07] },   // 女性看男性
  M: { earn:[0.05,0.18], looks:[0.35,0.28], edu:[0.05,0.14], char:[0.25,0.28], home:[0.20,0.07], cls:[0.10,0.05] },   // 男性看女性
};
const COMP_NAME = { earn:'收入', looks:'颜值', edu:'学历', char:'性格和健康', home:'会持家', cls:'家境' };
const compWhy = k => k === 'home' ? '持家本领' : COMP_NAME[k];
const FAMILY_TEXT = {
  work: ['父亲是钢铁厂工人', '父亲是铁路工人', '父亲在农场干活', '父亲是卡车司机', '父母都在纺织厂做工'],
  mid:  ['父亲是五金店主', '父亲是中学校长', '父亲是保险经纪人', '父亲是药剂师', '父亲是工程师'],
  rich: ['父亲是银行董事', '父亲是律师事务所合伙人', '父亲是工厂老板', '父亲是外科医生', '家里有好几处出租的房产'],
};

// ═════════ 小工具 ═════════
const genLabel = n => `第${'一二三四五六七八九十'[n] || n + 1}代`;
const otherG = g => g === 'M' ? 'F' : 'M';
const nowQ = () => qi(S.year, S.q);
const ru = () => RNG() * 2 - 1;
function wpick(opts){ const tot = opts.reduce((a, o) => a + o[1], 0); let r = RNG() * tot; for (const o of opts){ r -= o[1]; if (r <= 0) return o[0]; } return opts.length ? opts[opts.length - 1][0] : null; }
function oneoff(label, amt){ (S.oneoff = S.oneoff || []).push([label, amt]); }
function pushCard(c){ S.family.cardId = (S.family.cardId || 0) + 1; c.id = S.family.cardId; S.pending.push(c); return c; }
function newDating(){ return { ch:{ church:false, bar:false, online:false, club:false }, pool:[], rel:null, looking:true, nextId:1 }; }
function newFamily(){ return { plan:'avoid', roles:{ house:'me', kids:'me', money:'me' }, preg:null, post:0, heirId:null, nextKid:1, cardId:0 }; }
function homeSkill0(g, y){ return g === 'F' ? tbl([[1925,38],[1960,32],[1990,20],[2025,16]], y) : tbl([[1925,6],[1990,10],[2025,12]], y); }
// 同性别、同龄人平均的持家本领（技能分）：18 岁时和刚开局的主角一样，24 岁左右到达同年代的一般水平，之后再慢慢涨一点
const HOME_M = { F:[[1925,55],[1960,50],[1990,38],[2025,32]], M:[[1925,12],[1960,15],[1990,25],[2025,30]] };
function homeNorm(g, y, age){ const h0 = homeSkill0(g, y), h1 = tbl(HOME_M[g], y); return h0 + (h1 - h0) * clamp((age - 18) / 6, 0, 1.5); }
// 持家本领在同性别、同龄人里排第几（择偶时，男方拿你和别的女性比，女方拿你和别的男性比）
function homePct(v, g, y, age){ return clamp(100 * Phi((v - homeNorm(g, y, age)) / 12), 1, 99); }
function marryAgeNote(){ return `同年代人的初婚年龄中位数：男 ${tbl(MARRY_AGE.M, S.year).toFixed(1)} 岁 · 女 ${tbl(MARRY_AGE.F, S.year).toFixed(1)} 岁（人口普查局）`; }

// ═════════ 婚恋市场上的"条件" ═════════
// 学历在同性别、同年代的年轻人里排第几（0–100）
function eduPct(level, g, y){
  const hs = tbl(HS_SHARE, y), ba = tbl(BA_SHARE[g], y), sc = Math.min(hs, ba * 1.8);
  const L = [1 - hs, hs - sc, sc - ba, ba * 0.75, ba * 0.18, ba * 0.07];
  let below = 0; for (let i = 0; i < level; i++) below += L[i];
  return clamp(100 * (below + L[clamp(level, 0, 5)] / 2), 1, 99);
}
// 一般人的理财能力（同性别、同年代）：和约会对象用同一个公式，按人口里的学历、家境比例平均
function finNorm(g, y){
  const hs = tbl(HS_SHARE, y), ba = tbl(BA_SHARE[g], y), sc = Math.min(hs, ba * 1.8);
  const L = [1 - hs, hs - sc, sc - ba, ba * 0.75, ba * 0.18, ba * 0.07];
  let e = 0; L.forEach((p, i) => { e += p * i; });
  return 30 + 5 * e + 0.35 * 4 + 0.1 * 12 - (g === 'F' && y < 1975 ? 5 : 0);
}
// 收入在同性别里排第几
function incomePct(inc, g, y){
  const ref = D[y].wage * (g === 'F' ? femaleRaw(y) : 1);
  return clamp(100 * Phi(Math.log(Math.max(inc, ref * 0.05) / ref) / 0.55), 1, 99);
}
const EDU_MULT = [0.8, 1.0, 1.15, 1.45, 1.75, 2.4];
function potentialInc(edu, g, y){ return D[y].wage * EDU_MULT[clamp(edu, 0, 5)] * (g === 'F' ? femaleRaw(y) : 1) * 0.85; }
function nwPctOf(nw, y){ const W = D[y].wage; return clamp(100 * Phi(Math.log(Math.max(nw, 0.05 * W) / (1.5 * W)) / 1.2), 1, 99); }
const BG_SCORE = { work:30, mid:55, rich:80 };
function prefW(evalG, y){
  const P = PREF[evalG], t = clamp((y - 1940) / 70, 0, 1), w = {}; let s = 0;
  for (const k in P){ w[k] = P[k][0] + (P[k][1] - P[k][0]) * t; s += w[k]; }
  for (const k in w) w[k] /= s;
  return w;
}
function compsOf(p, y){
  return { earn: incomePct(p.inc, p.g, y), looks: p.looks, edu: eduPct(p.edu, p.g, y), char: (p.comm + p.mood + p.health) / 3,
           home: p.age != null ? homePct(p.home, p.g, y, p.age) : p.home,
           cls: p.nw != null ? Math.max(BG_SCORE[p.bg], 0.5 * BG_SCORE[p.bg] + 0.5 * nwPctOf(p.nw, y)) : BG_SCORE[p.bg] + (p.clsAdj || 0) };
}
function mateValue(p, evalG, y){ const w = prefW(evalG, y), c = compsOf(p, y); let v = 0; for (const k in w) v += w[k] * c[k]; return v; }
function playerInc(){
  if (S.mil) return D[S.year].wage * 0.6;
  if (S.job && !S.job.suspended) return jobWageAnnual();
  if (S.school && S.school.active){ const g = PROGRAMS[S.school.key].gives; return potentialInc(Math.max(S.edu, g.edu || 0), S.gender, S.year) * 1.05; }
  return S.lastWage > 0 && S.unempQ < 4 ? S.lastWage * 0.7 : potentialInc(S.edu, S.gender, S.year) * 0.5;
}
function playerP(){ return { g:S.gender, age:S.age, inc:playerInc(), edu:S.edu, looks:S.a.looks, comm:S.a.comm, mood:S.a.mood, health:S.a.health, home:S.sk.home || 0, bg:S.bg, nw:netWorth() }; }
// 对方的工资：和你用同一套工资公式（职业、级别、年代、性别工资差距、颜值溢价）
const wageOf = (p, occ) => occWage({ gender:p.gender, a:{ looks:p.looks } }, occ.key, occ.level, S.year, occ.pf);
function candWage(c){ return wageOf(c, c.occ); }
function candInc(c){ return c.occ && c.work === 'full' ? candWage(c) : potentialInc(c.edu, c.gender, S.year) * (c.work === 'student' ? 1.05 : 0.9); }
function candP(c){ return { g:c.gender, age:c.age, inc:candInc(c), edu:c.edu, looks:c.looks, comm:c.comm, mood:c.mood, health:c.health, home:c.home, bg:c.bg, clsAdj:c.clsAdj }; }
// 对方对你的好感：对方眼里你的条件 − 对方自己在婚恋市场上的位置 + 缘分 + 认识渠道带来的信任
function interestOf(c){
  const vp = mateValue(playerP(), c.gender, S.year), vc = mateValue(candP(c), S.gender, S.year);
  return clamp(50 + 1.3 * (vp - vc) + c.chem + (CH[c.ch] ? CH[c.ch].bond : 0) + simOf(c).v, 3, 97);
}
// 同类相吸：学历、圈子相近的人更容易互相看对眼，差得远的不容易（Hitsch、Hortaçsu、Ariely 2010 对网上约会的研究：人们明显偏好学历和自己相近的对象）
function simOf(c){
  const de = Math.abs(myEdu() - c.edu), sc = myClass() === c.bg;
  return { v: (de === 0 ? 3 : de === 1 ? 0 : -3) + (sc ? 2 : -2), de, sc };
}
// 好感从哪来：对方按自己看重的东西给你打分，再和对方自己的分数比（两边都是 50 分 = 同龄人里的普通人）
function interestWhy(c){
  const ta = c.gender === 'F' ? '她' : '他', pp = playerP(), cp = candP(c);
  const wTa = prefW(c.gender, S.year), wMe = prefW(S.gender, S.year), pc = compsOf(pp, S.year), cc = compsOf(cp, S.year);
  const vp = mateValue(pp, c.gender, S.year), vc = mateValue(cp, S.gender, S.year), gap = vp - vc;
  const top = (w, x) => Object.keys(w).map(k => [k, w[k] * (x[k] - 50)]).sort((a, b) => b[1] - a[1]).filter(z => z[1] > 2).slice(0, 2).map(z => compWhy(z[0]));
  const mine = top(wTa, pc), his = top(wMe, cc);
  const verdict = Math.abs(gap) < 5 ? '条件相当' : gap > 0 ? `你的条件比${ta}好` : `${ta}的条件比你好`;
  const s = simOf(c), simTxt = `；你们${s.de === 0 ? '学历相同' : s.de === 1 ? '学历相近' : '学历差得多'}、${s.sc ? '圈子相同' : '圈子不同'}（${s.v > 0 ? '+' : ''}${s.v}）`;
  return `${ta}眼里你的条件 ${Math.round(vp)} 分${mine.length ? `（看中你的${mine.join('、')}）` : ''}；${ta}自己的条件 ${Math.round(vc)} 分${his.length ? `（${ta}的${his.join('、')}不错）` : ''}——${verdict}${simTxt}`;
}
function prefTop(g){ const w = prefW(g, S.year); return Object.keys(w).sort((a, b) => w[b] - w[a]).slice(0, 3).map(k => `${COMP_NAME[k]} ${Math.round(w[k] * 100)}%`).join('、'); }

// ═════════ 认识人的渠道 ═════════
function chName(ch){
  const y = S.year;
  if (ch === 'bar') return y < 1934 ? '舞厅/地下酒吧' : y < 1960 ? '舞厅/酒吧' : '酒吧/餐厅/夜店';
  if (ch === 'online') return y < 2012 ? '交友网站' : '交友软件';
  if (ch === 'club' && S.gender === 'F' && y < 1970) return '社交季与舞会';
  return CH[ch].name;
}
function clubOK(){ return netWorth() >= 3 * D[S.year].wage || (S.bg === 'rich' && S.a.net >= 45); }
function chanAvail(ch){
  const y = S.year;
  switch (ch){
    case 'school': return S.age <= 20 ? null : '只有 20 岁以前才有（高中同学）';
    case 'college': return S.school && S.school.active && COLLEGE_PROGS.includes(S.school.key) ? null : '在读大学、师范、护士学校或研究生时才有';
    case 'work': return S.job && !S.job.suspended ? null : '有工作才有';
    case 'online': return y >= 1995 ? null : '1995 年才出现（Match.com 1995 年上线）';
    case 'club': return clubOK() ? null : `需要家底：净资产至少 ${money(3 * D[y].wage)}，或者出身富裕家庭`;
  }
  return null;
}
function oppShareAtWork(){
  if (!S.job) return 0;
  const fs = 0.5 * tbl(OCC_FS[S.job.key] || 0.3, S.year) + 0.5 * tbl(F_LF, S.year);
  return S.gender === 'M' ? fs : 1 - fs;
}
function chanPart(ch){
  if (chanAvail(ch)) return 0;
  switch (ch){
    case 'family': return S.bg === 'rich' ? 1.3 : S.bg === 'work' ? 0.9 : 1;
    case 'friends': return clamp(0.4 + S.a.net / 80, 0.4, 1.6);
    case 'school': return S.age <= 19 ? 2 : 1;
    case 'college': return clamp(1 / tbl(COLLEGE_ATTEND, S.year), 2.5, 8);
    case 'work': return clamp(oppShareAtWork() / 0.25, 0.3, 1.8);
    case 'church': return S.dating.ch.church ? 2.2 : 0.15;
    case 'hood': return 1;
    case 'bar': return S.dating.ch.bar ? 2.2 : 0.2;
    case 'online': return S.dating.ch.online ? (S.year >= 2012 ? 2.5 : 2) : 0;
    case 'club': return S.dating.ch.club ? 3 : 0;
  }
  return 0;
}
function meetPers(){
  const ageF = S.age <= 30 ? 1 : S.age <= 40 ? 0.75 : S.age <= 50 ? 0.5 : 0.35;
  return clamp(S.time.social / 7, 0.3, 1.6) * (0.75 + 0.5 * (S.a.looks + S.a.comm) / 200) * ageF;
}
const MEET_BASE = 0.75;
function meetRate(ch){ return MEET_BASE * tbl(MEET[ch], S.year) / 100 * chanPart(ch) * meetPers() * (S.gender === 'F' && S.year < 1970 ? 1.4 : 1); }
// 渠道的年费（占平均年薪的比例）
function chanFee(ch){ return ch === 'bar' ? 0.04 : ch === 'online' ? (S.year < 2012 ? 0.012 : 0.004) : ch === 'club' ? 0.15 : 0; }
function circleHours(){
  if (S.mil) return 0;
  let h = 0;
  for (const ch of ['church','bar','online','club']) if (S.dating.ch[ch] && !(S.married && (ch === 'bar' || ch === 'online'))) h += CH[ch].hours;
  return h + (typeof orgHours === 'function' ? orgHours() : 0);            // 扶轮社、兄弟会、家长会……（deals.js）
}
function circleFees(){
  let f = 0;
  for (const ch of ['bar','online','club']) if (S.dating.ch[ch]) f += chanFee(ch) * D[S.year].wage;
  return f + (typeof orgFees === 'function' ? orgFees() : 0);              // 组织的年费、工会会费（deals.js）
}
function chanInfo(ch){
  const c = CH[ch], avail = chanAvail(ch), on = c.join ? !!S.dating.ch[ch] : !avail, rate = meetRate(ch);
  return { key:ch, name:chName(ch), icon:c.icon, share:tbl(MEET[ch], S.year), share40:tbl(MEET[ch], 1940), avail, on, join:!!c.join,
           p: 1 - Math.exp(-rate), hours:c.hours || 0, fee: chanFee(ch) * D[S.year].wage, desc:c.desc };
}
function toggleChannel(ch){
  const c = CH[ch]; if (!c.join) return { ok:false, msg:'这个渠道不用报名' };
  const on = !S.dating.ch[ch];
  if (on){
    const bad = chanAvail(ch); if (bad) return { ok:false, msg:bad };
    if (S.married && (ch === 'bar' || ch === 'online')) return { ok:false, msg:'你已经结婚了' };
    if (!canSpend(ECOST.circle)) return { ok:false, msg:'精力不够了' };
    if (ch === 'club' && !S.flags.clubPaid){
      const fee = 0.5 * D[S.year].wage;
      if (S.cash + S.savings < fee) return { ok:false, msg:`入会费要 ${money(fee)}，现金和储蓄不够` };
      payFrom(S, fee); oneoff('🎩 俱乐部入会费', -fee); S.flags.clubPaid = S.year;
    }
    spend(ECOST.circle);
  }
  S.dating.ch[ch] = on; fitTime();
  return { ok:true, msg: on ? `你开始参加${chName(ch)}` : `你不再参加${chName(ch)}` };
}

// ═════════ 候选人 ═════════
// 门当户对：你认识的人里，有多大比例和你在同一个圈子（学历、阶层相近）。其余的人按渠道从整个人口里抽。
// 美国夫妻学历的相关系数约 0.5–0.6（Mare 1991；Schwartz & Mare 2005），外貌的相关约 0.4（Feingold 1988 的元分析）
const ASSORT = { family:0.65, friends:0.6, school:0.5, college:0.5, work:0.55, church:0.45, hood:0.5, bar:0.3, online:0.5, club:0.5 };
const CLS_OF = ['work', 'mid', 'rich'], CLS_RANK = { work:0, mid:1, rich:2 };
// 你现在所在的圈子：出身，或者自己挣来的（读了大学、收入高、有家底）
function myClass(){
  const W = D[S.year].wage, nw = netWorth(), inc = playerInc();
  const got = nw > 20 * W || inc > 3.5 * W ? 2 : (S.edu >= 3 || inc > 1.4 * W || nw > 3 * W) ? 1 : 0;
  return CLS_OF[Math.max(CLS_RANK[S.bg] ?? 1, got)];
}
// 你的学历（在读的话按毕业后的算）
function myEdu(){ const sc = S.school; return sc && sc.active ? Math.max(S.edu, PROGRAMS[sc.key].gives.edu || 0) : S.edu; }
function drawBg(ch){
  const pop = () => { const r = RNG(); return r < 0.55 ? 'work' : r < 0.9 ? 'mid' : 'rich'; };
  const near = b => RNG() < 0.7 ? b : pop();
  const W = D[S.year].wage, nw = netWorth();
  switch (ch){
    case 'family': return RNG() < 0.8 ? S.bg : pop();
    case 'school': return S.bg === 'rich' ? (RNG() < 0.6 ? 'rich' : near('mid')) : near(S.bg);
    case 'college': { const r = RNG(); return r < 0.35 ? 'rich' : r < 0.9 ? 'mid' : 'work'; }
    case 'work': {
      if (!S.job) return pop();
      if (S.job.level >= 2 || ['doctor','lawyer','finance'].includes(S.job.key)) return RNG() < 0.5 ? 'rich' : 'mid';
      return ['worker','farmhand','wpa'].includes(S.job.key) ? near('work') : near('mid');
    }
    case 'hood': return near(nw > 20 * W ? 'rich' : hasHome() || nw > 3 * W ? 'mid' : S.withParents ? S.bg : 'work');
    case 'club': return RNG() < 0.85 ? 'rich' : 'mid';
    case 'friends': return near(S.edu >= 3 ? (S.bg === 'rich' ? 'rich' : 'mid') : S.bg);
  }
  return pop();
}
function drawEdu(g, bg, ch, age){
  const y = S.year;
  if (ch === 'college') return g === 'F' && y < 1950 && RNG() < 0.4 ? 2 : 3;
  const hs = tbl(HS_SHARE, y), ba = tbl(BA_SHARE[g], y);
  const fHS = bg === 'rich' ? 0.97 : bg === 'mid' ? Math.min(0.97, hs * 1.35 + 0.08) : hs * 0.65;
  const fBA = Math.min(0.9, ba * (bg === 'rich' ? 3.2 : bg === 'mid' ? 1.4 : 0.35));
  const r = RNG();
  let e;
  if (r < fBA){ const r2 = RNG(); e = r2 < 0.1 ? 5 : r2 < 0.28 ? 4 : 3; }
  else if (r < fBA + (fHS - fBA) * 0.3) e = 2;
  else if (r < fHS) e = 1;
  else e = 0;
  if (g === 'F' && y < 1970 && e === 5) e = 3;
  if (age < 25 && e >= 4) e = 3;
  return e;
}
function drawOcc(g, edu, gap = 2){
  const y = S.year, opts = [];
  for (const k in OCC_EDU){
    if (!occOpen(k, y)) continue;
    const need = k === 'teacher' && y >= 1960 ? 3 : OCC_EDU[k];
    if (need > edu || edu - need > gap) continue;
    const fs = tbl(OCC_FS[k], y), w = (g === 'F' ? fs : 1 - fs) * tbl(OCC_SIZE[k], y);
    if (w > 0.001) opts.push([k, w]);
  }
  return wpick(opts) || (g === 'F' ? 'clerk' : 'worker');
}
function coworkerOcc(g){
  const wp = WORKPLACE[S.job.key] || 'office', y = S.year;
  const opts = WP_OCCS[wp].filter(k => occOpen(k, y)).map(k => { const fs = tbl(OCC_FS[k], y); return [k, (g === 'F' ? fs : 1 - fs) * tbl(OCC_SIZE[k], y) * (k === S.job.key ? 2 : 1)]; });
  return wpick(opts.filter(o => o[1] > 0.001)) || drawOcc(g, 1);
}
function drawAtt(g, ch){
  const y = S.year;
  let t = tbl(TRAD, y) + (g === 'M' ? 0.04 : -0.04), e = tbl(EGAL, y) + (g === 'M' ? -0.03 : 0.03);
  if (ch === 'church'){ t = Math.min(0.95, t * 1.25); e *= 0.6; }
  if (ch === 'college' || ch === 'online'){ t *= 0.85; e = Math.min(0.9, e * 1.25); }
  const r = RNG();
  return r < t ? 'trad' : r < t + e ? 'egal' : 'modern';
}
function makeCandidate(ch){
  const y = S.year, g = otherG(S.gender);
  let age;
  if (ch === 'school') age = S.age + Math.round(randn() * 0.8) - (g === 'F' ? 1 : 0);
  else if (ch === 'college') age = S.age + Math.round(randn() * 1.5) - (g === 'F' ? 1 : 0);
  else age = Math.round(S.age + (g === 'F' ? -2.2 : 2.4) + randn() * (S.age > 30 ? 4 : 2.5));
  age = clamp(age, 18, Math.max(19, S.age + 12));
  const as = ASSORT[ch] ?? 0.4;
  let bg = drawBg(ch);
  if (ch !== 'club' && RNG() < as) bg = ch === 'family' ? S.bg : myClass();                 // 同一个圈子
  let edu = drawEdu(g, bg, ch, age);
  if (ch !== 'college' && RNG() < as) edu = clamp(myEdu() + Math.round(randn() * 0.6), 0, g === 'F' && y < 1970 ? 3 : 5);   // 学历相近
  if (age < 25 && edu >= 4) edu = 3;
  const inCollege = ch === 'college' || (edu >= 3 && age < 22);           // 在读大学的人，以后想做的工作要用得上学历
  let occKey = ch === 'work' && S.job ? coworkerOcc(g) : drawOcc(g, edu, inCollege ? 1 : 2);
  const need = occKey === 'teacher' && y >= 1960 ? 3 : OCC_EDU[occKey] ?? 0;
  if (ch === 'work') edu = Math.max(edu, need);
  const student = ch === 'college' || (edu >= 3 && age < 22);
  const lvR = RNG(), level = age < 26 ? 0 : age < 36 ? (lvR < 0.4 ? 1 : 0) : (lvR < 0.15 ? 2 : lvR < 0.65 ? 1 : 0);
  const fWork = clamp(tbl(SINGLE_F_LFP, y) * (edu >= 3 ? 1.15 : 1), 0.2, 0.95);
  const work = student ? 'student' : ch === 'work' ? 'full' : RNG() < (g === 'F' ? fWork : 0.95) ? 'full' : 'home';
  const bgAdj = bg === 'rich' ? 6 : bg === 'work' ? -4 : 0;
  const n = (m, s, lo = 5, hi = 95) => Math.round(clamp(m + s * randn(), lo, hi));
  const homeM = homeNorm(g, y, age);
  const att = drawAtt(g, ch);
  const wk = tbl(WANT_KIDS, y) + (ch === 'church' ? 0.6 : 0) + (att === 'trad' ? 0.4 : att === 'egal' ? -0.3 : 0);
  const sr = RNG(), spendP = ch === 'bar' ? [0.2, 0.45] : ch === 'church' ? [0.4, 0.5] : [0.3, 0.5];
  const fin = n(30 + 5 * edu + (bg === 'rich' ? 12 : bg === 'mid' ? 4 : 0) - (g === 'F' && y < 1975 ? 5 : 0), 12);
  const rr = RNG(), aggrP = clamp((fin - 30) / 100 + (g === 'M' ? 0.08 : 0), 0.05, 0.5);
  const id = S.dating.nextId++;
  const born = y - age;
  const used = [S.name, ...(S.dating.pool || []).map(c => c.name)];
  const names = namesFor(born, g).filter(x => !used.includes(x));
  const c = {
    id, ch, gender:g, name: pick(names.length ? names : namesFor(born, g)), age, born, bg, edu, student, work,
    occ: { key:occKey, level: student ? 0 : level, pf: clamp(Math.exp(0.1 * randn() + (edu - (OCC_EDU[occKey] || 0)) * 0.03), 0.75, 1.45) },
    looks: n(50 + 0.4 * (S.a.looks - 50) + (ch === 'bar' || ch === 'club' ? 4 : 0), 13),
    comm: n(50 + bgAdj + 2 * (edu - 1), 13), math: n(46 + 4 * edu, 13), fin, health: n(58, 12), mood: n(62, 10),
    net: n(40 + bgAdj * 1.5 + (ch === 'club' ? 15 : 0), 12), home: n(homeM, 12, 1, 95), lead: n(50, 12), create: n(50, 12),
    att, wantKids: clamp(Math.round(wk + randn() * 1.1), 0, 6),
    spend: sr < spendP[0] ? 'frugal' : sr < spendP[0] + spendP[1] ? 'normal' : 'spender',
    risk: rr < aggrP ? 'aggr' : rr < aggrP + 0.45 ? 'mid' : 'cons',
    chem: Math.round(randn() * 8), clsAdj: Math.round(randn() * 8),
    family: { bg, text: pick(FAMILY_TEXT[bg]), mult: (bg === 'rich' ? 20 : bg === 'mid' ? 2.5 : 0.3) * Math.exp(0.6 * randn() - 0.18) },
    know: CH[ch].k, ns: { looks:ru(), inc:ru(), fin:ru(), home:ru(), comm:ru() }, metQ: nowQ(), metY: y,
  };
  return c;
}
// 显示给玩家看的信息：了解得越少，误差越大；网上的资料普遍"往好里说"
function candShown(c){
  const u = 1 - c.know, inflate = c.ch === 'online' ? u : 0;
  const sh = (v, k, s) => Math.round(clamp(v + u * s * c.ns[k] + inflate * s * 0.6, 1, 99));
  const inc = candInc(c) * (1 + u * 0.25 * c.ns.inc + inflate * 0.2);
  const looks = sh(c.looks, 'looks', 15), fin = sh(c.fin, 'fin', 15), home = sh(c.home, 'home', 15), comm = sh(c.comm, 'comm', 12);
  const st = v => clamp(Math.round(v / 20), 1, 5);
  const earnP = incomePct(inc, c.gender, S.year);
  return { looks, fin, home, comm, inc, err: Math.round(u * 15), traitsKnown: c.know >= 0.5,
    stars: { care: st(home * 0.6 + comm * 0.2 + c.mood * 0.2), fin: st(fin), home: st(home), social: st((comm + c.net) / 2), earn: st(earnP) } };
}
function candJob(c){
  if (c.work === 'student') return c.ch === 'college' || c.edu >= 3 ? `在读大学（以后想当${OCC[c.occ.key].titles[0]}）` : '在读';
  if (c.work === 'home') return c.gender === 'F' ? '在家帮忙，没有工作' : '待业';
  return OCC[c.occ.key].titles[c.occ.level];
}
function candWarn(c){
  const out = [];
  if (c.gender === 'F' && c.work === 'full' && c.occ){
    const mb = marriageBar(S.year, c.occ.key);
    if (mb.fire > 0.05) out.push(`${S.year} 年前后，约 ${Math.round(mb.fire * 100)}% 的${OCC[c.occ.key].name}单位会解雇结婚的女性员工——婚后她很可能失去工作`);
  }
  if (c.ch === 'online' && c.know < 0.5) out.push('网上的资料可能有水分：多约会几次才知道真实情况');
  if (c.age > S.age + 8 || c.age < S.age - 8) out.push(`年龄相差 ${Math.abs(c.age - S.age)} 岁`);
  return out;
}

// ═════════ 恋爱 ═════════
function dateOdds(c){ return S.gender === 'F' && S.year < 1970 ? 1 : clamp(Phi((interestOf(c) - 40) / 15), 0.03, 0.97); }
// 对方觉得自己到没到结婚的年纪：比同年代、同性别的初婚年龄中位数小很多的人，多半还不想结婚
function readyOf(c){ return clamp(Phi((c.age - tbl(MARRY_AGE[c.gender], S.year) + 4) / 3), 0.05, 1); }
function proposeOdds(){ const r = S.dating.rel; if (!r) return 0; return clamp(Phi((interestOf(r.c) - 55 + (r.close - 60) / 2) / 12) * readyOf(r.c), 0.02, 0.98); }
function canPropose(){
  const r = S.dating.rel; if (!r) return '你现在没有交往对象';
  if (S.gender === 'F' && S.year < 1970) return '1970 年以前，女方主动求婚会被认为不合礼数——多花时间相处，等他开口';
  if (r.close < 70) return `亲密度到 70 才能谈婚论嫁（现在 ${Math.round(r.close)}）`;
  if (r.q < 2) return '至少交往半年';
  if (S.pending.some(p => p.type === 'wedding')) return '婚礼已经在筹备了';
  return null;
}
function askOut(id){
  const D_ = S.dating, c = D_.pool.find(x => x.id === id);
  if (!c) return { ok:false, msg:'找不到这个人' };
  if (S.married) return { ok:false, msg:'你已经结婚了' };
  if (D_.rel) return { ok:false, msg:`你正在和${D_.rel.c.name}交往，要先分手才能和别人约会` };
  if (!spend(ECOST.date)) return { ok:false, msg:'精力不够了' };
  const p = dateOdds(c);
  D_.pool = D_.pool.filter(x => x !== c);
  if (RNG() < p){ D_.rel = { c, close:15, q:0, since:nowQ() }; return { ok:true, yes:true, msg:`${c.name}答应了！你们开始约会了。` }; }
  addA('mood', -2);
  return { ok:true, yes:false, msg:`${c.name}婉拒了你（成功率本来约 ${Math.round(p * 100)}%）。` };
}
function dismiss(id){ S.dating.pool = S.dating.pool.filter(x => x.id !== id); return { ok:true }; }
function toggleLooking(){
  S.dating.looking = !S.dating.looking;
  return { ok:true, msg: S.dating.looking ? '你开始留意身边合适的人了' : '你暂时不想谈恋爱：不会再认识新的人（已经认识的人一年内还能联系）' };
}
function propose(){
  const bad = canPropose(); if (bad) return { ok:false, msg:bad };
  if (!spend(ECOST.propose)) return { ok:false, msg:'精力不够了' };
  const p = proposeOdds(), r = S.dating.rel;
  if (RNG() < p){ pushCard({ type:'wedding' }); return { ok:true, yes:true, msg:`${r.c.name}答应了你的求婚！💍 接下来商量婚礼。` }; }
  r.close -= 25; addA('mood', -6);
  if (RNG() < 0.3){ S.dating.rel = null; return { ok:true, yes:false, msg:`${r.c.name}拒绝了你的求婚，你们分手了（成功率本来约 ${Math.round(p * 100)}%）。` }; }
  return { ok:true, yes:false, msg:`${r.c.name}说还没准备好（成功率本来约 ${Math.round(p * 100)}%）。亲密度下降了。` };
}
function breakUp(){
  if (!S.dating.rel) return { ok:false, msg:'你没有在交往' };
  const nm = S.dating.rel.c.name; S.dating.rel = null; addA('mood', -3);
  S.pending = S.pending.filter(p => p.type !== 'wedding' && p.type !== 'proposal');
  return { ok:true, msg:`你和${nm}分手了。` };
}
function meetQuarter(important, notes){
  const D_ = S.dating;
  D_.pool = D_.pool.filter(c => nowQ() - c.metQ < 4);            // 一年没联系，就淡了
  if (S.married || S.mil || S.age < 16 || !D_.looking || !S.unlocked.dating) return;   // 恋爱这一项出现以前不认识新的人
  const order = CH_ORDER.map(ch => [ch, RNG()]).sort((a, b) => a[1] - b[1]).map(x => x[0]);
  let met = 0;
  for (const ch of order){
    if (D_.pool.length >= 3 || met >= 2) break;
    const lam = meetRate(ch);
    if (lam <= 0 || RNG() >= 1 - Math.exp(-lam)) continue;
    const c = makeCandidate(ch);
    if (S.gender === 'F' && S.year < 1970 && interestOf(c) < 45) continue;   // 那个年代由男方主动，只有对你有好感的人才会来约你
    D_.pool.push(c); met++;
    const msg = `💌 ${CH[ch].icon} ${chName(ch)}：你认识了${c.name}（${c.age} 岁，${candJob(c)}）。`;
    (D_.looking && !D_.rel ? important : notes).push(msg);
  }
}
function relQuarter(important, notes){
  const r = S.dating.rel; if (!r || S.married) return;
  const c = r.c;
  r.q++; c.know = Math.min(1, c.know + 0.25); c.age = S.year - c.born;
  const I = interestOf(c), soc = S.mil ? 0 : S.time.social;
  if (S.mil) r.close -= 4;                                       // 服役：只能写信
  else if (soc < 3) r.close -= 6;
  else r.close += 6 + Math.min(soc, 12) + (I - 50) / 6 + randn() * 4;
  r.close = clamp(r.close, 0, 100);
  if ((I < 30 && RNG() < 0.25) || r.close < 4){
    important.push(`💔 ${c.name}和你分手了${I < 30 ? '（对方对你的好感越来越低）' : '（你们很久没好好相处了）'}。`);
    S.dating.rel = null; S.pending = S.pending.filter(p => p.type !== 'wedding' && p.type !== 'proposal');
    addA('mood', -6); return;
  }
  // 那个年代由男方求婚
  if (S.gender === 'F' && r.close >= 70 && r.q >= 2 && !S.pending.some(p => p.type === 'proposal' || p.type === 'wedding') && RNG() < 0.5 * proposeOdds()){
    pushCard({ type:'proposal' });
    important.push(`💍 ${c.name}向你求婚了！`);
  }
}

// ═════════ 结婚 ═════════
function weddingCost(style){ const W = D[S.year].wage, s = WED_STYLES[style]; return s.flat ? s.flat * W : s.f * tbl(WEDDING, S.year) * W; }
function weddingShare(){
  // 1980 年以前，婚礼通常由新娘家出大头
  if (S.year < 1980) return S.gender === 'M' ? 0.3 : S.gen === 0 ? 1 - 0.7 * BACKGROUNDS[S.bg].college : 1;
  return S.gen === 0 ? 1 - 0.4 * BACKGROUNDS[S.bg].college : 0.7;
}
function keepsWork(sp){
  if (sp.gender === 'M') return true;
  const base = tbl(MW_LFP, S.year) / tbl(SINGLE_F_LFP, S.year), f = { trad:0.6, modern:1.2, egal:1.5 }[sp.att];
  return RNG() < clamp(base * f, 0.03, 0.97);
}
function makeSpouse(c){
  const sp = { ...c, since:S.year, sinceQi:nowQ(), sat:75, mySat:75, pay:0, gapQ:0, unempQ:0, lastWage:0, savings:0, know:1,
    nwAtMarriage:netWorth(), cpiAtMarriage:S.cpiIdx, innate:{ math:c.math, looks:c.looks, body:c.health }, panicUntil:0 };
  delete sp.ns; delete sp.metQ;
  if (sp.work === 'student') sp.work = 'full';
  sp.inherit = { y: sp.born + Math.round(52 + randn() * 7), mult: c.family.mult, done:false };
  return sp;
}
function wedding(style){
  const r = S.dating.rel; if (!r) return '对象不在了，婚礼取消。';
  const cost = weddingCost(style) * weddingShare();
  payFrom(S, cost); oneoff(`💒 婚礼（${WED_STYLES[style].name}）`, -cost);
  const sp = makeSpouse(r.c);
  S.married = true; S.spouse = sp; S.dating.rel = null; S.dating.pool = [];
  S.dating.ch.bar = false; S.dating.ch.online = false;
  S.withParents = false; S.widowed = null;
  if (style === 'grand') addA('rep', 2);
  sp.sat = clamp(75 + (style === 'grand' ? (sp.spend === 'spender' ? 5 : sp.spend === 'frugal' ? -4 : 1) : style === 'court' ? (sp.spend === 'spender' ? -5 : sp.spend === 'frugal' ? 2 : -2) : 0), 40, 95);
  addMark('wed', `和${sp.name}结婚`);
  let msg = `你和${sp.name}结婚了！`;
  // 配偶婚后还工作吗
  if (sp.gender === 'F' && sp.work === 'full'){
    const mb = marriageBar(S.year, sp.occ.key);
    if (mb.fire > 0 && RNG() < mb.fire){ sp.work = 'home'; msg += ` ⚠️ 婚姻禁令：${sp.name}的单位不留已婚女性，她只好辞职了。`; }
    else if (!keepsWork(sp)){ sp.work = 'home'; msg += ` ${sp.name}婚后辞去了工作，专心持家（${S.year} 年只有约 ${Math.round(tbl(MW_LFP, S.year) * 100)}% 的已婚女性外出工作）。`; }
    else msg += ` ${sp.name}婚后继续工作。`;
  }
  // 女性玩家：婚姻禁令
  if (S.gender === 'F' && S.job){
    const mb = marriageBar(S.year, S.job.key);
    if (mb.fire > 0 && RNG() < mb.fire){
      const t = curTitle(); loseJob('marriage-bar');
      msg += ` ⚠️ 婚姻禁令：单位规定已婚女性不能继续担任${t}，你被要求辞职了。（${S.year} 年前后，约 ${Math.round(mb.fire * 100)}% 的这类单位会解雇结婚的女性员工。）`;
    } else if (mb.fire > 0) msg += ` 你的单位有"婚姻禁令"的传统，但这次你保住了工作（当年约 ${Math.round(mb.fire * 100)}% 的这类单位会解雇结婚的女性）。`;
  }
  // 家务分工的默认值：按当年的社会习惯（之后可以在"家庭"里改）
  const def = S.gender === 'F' ? 'me' : sp.work === 'home' ? 'spouse' : sp.att === 'egal' ? 'both' : 'spouse';
  S.family.roles = { house:def, kids:def, money: sp.gender === 'M' && sp.att === 'trad' ? 'spouse' : 'me' };
  S.family.plan = S.year < 1960 ? 'natural' : 'avoid';
  fitTime();
  return msg;
}
function spAge(){ return S.spouse ? S.year - S.spouse.born : 0; }
function femaleAge(){ return S.gender === 'F' ? S.age : spAge(); }

// ═════════ 配偶：收入、工作、分工 ═════════
function spouseWage(sp){
  if (!OCC[sp.occ && sp.occ.key]) return 0;
  return wageOf(sp, sp.occ) * Math.exp(-0.035 * (sp.gapQ || 0) / 4);   // 离开职场越久，回来以后工资越低（"育儿惩罚"的一部分）
}
function spouseIncomeAnnual(){
  if (!S.married || !S.spouse) return 0;
  const sp = S.spouse;
  if (sp.work === 'home' || !sp.occ) return 0;
  if (sp.unempQ > 0) return (sp.lastWage || 0) * reliefRate(S.year);
  return spouseWage(sp) * (sp.work === 'part' ? 0.45 : 1);
}
function spouseWorkHours(){ const sp = S.spouse; if (!sp || sp.work === 'home' || sp.unempQ > 0) return 0; return sp.work === 'part' ? 20 : S.year < 1940 ? 48 : 40; }
function kidAge(k){ return (nowQ() - qi(k.born, k.bq)) / 4; }
function liveKids(){ return (S.kids || []).filter(k => k.alive); }
function kidsHome(){ return liveKids().filter(k => kidAge(k) < 18 && k.custody !== 'ex' && !k.left); }
function youngKids(){ return kidsHome().some(k => kidAge(k) < 6); }
// 孩子在生活开支里算几个"成人"（经合组织等价规模：14 岁以下 0.3，14 岁以上 0.5；共同抚养算一半）
function kidsEq(){ return kidsHome().reduce((s, k) => s + (kidAge(k) < 14 ? 0.3 : 0.5) * (k.custody === 'joint' ? 0.5 : 1), 0); }
// 全职在家：没有工作、没在上学或服役；伴侣在外面挣钱、你管家务或孩子，或者单亲在家带小孩
function isHomemaker(){
  if (S.job || (S.school && S.school.active) || S.mil || S.age >= 65) return false;
  const sp = S.married && S.spouse, r = S.family.roles;
  if (sp) return sp.work !== 'home' && ['me', 'both'].some(v => r.house === v || r.kids === v);
  return kidsHome().some(k => kidAge(k) < 13);
}
// 读完高中的概率：同一批人的高中毕业率（25–29 岁时的统计，约在 18 岁后 9 年），再按成长环境调整（每高 10 分，几率比约 ×1.8）
function hsBase(born){ return tbl(HS_SHARE, born + 27); }
const logit = p => Math.log(p / (1 - p)), unlogit = x => 1 / (1 + Math.exp(-x));
function kidHSProb(k){ return clamp(unlogit(logit(clamp(hsBase(k.born), 0.05, 0.98)) + 0.06 * (kidEnv(k) - 50)), 0.03, 0.99); }
function kinHSProb(born, bg){ return clamp(unlogit(logit(clamp(hsBase(born), 0.05, 0.98)) + (bg === 'rich' ? 1.6 : bg === 'mid' ? 0.6 : -0.4)), 0.03, 0.99); }
// 孩子带来的家务：6 岁以下每个约 3 小时；大一点的孩子自己也会帮忙（1997 年 6–12 岁的孩子每周约做 3 小时家务，不含购物：Hofferth 2009），
// 所以 6–12 岁只多 1.5 小时，13 岁以上基本自己顾自己（游戏近似）
function kidHW(){ return kidsHome().reduce((s, k) => { const a = kidAge(k); return s + (a < 6 ? 3 : a < 13 ? 1.5 : 0); }, 0); }
function houseNeed(){
  const Y = S.year, n = kidsHome().length;
  if (!S.married && !n) return S.withParents ? 4 : tbl(SINGLE_HW, Y);
  return (S.married ? tbl(HOUSEWORK, Y) : tbl(SINGLE_HW, Y) + 6) + kidHW();
}
function careNeed(){
  const hs = kidsHome().map(k => { const a = kidAge(k); return (a < 1 ? 20 : a < 6 ? 14 : a < 13 ? 6 : 2) * (k.custody === 'joint' ? 0.5 : 1); }).sort((a, b) => b - a);
  const era = S.year < 1965 ? 0.85 : S.year < 1995 ? 0.9 : 1.1;    // 1990 年代以后父母花在孩子身上的时间明显增加（"密集育儿"）
  return Math.round(hs.reduce((s, h, i) => s + h * (i ? 0.6 : 1), 0) * era);
}
function roleShares(d){
  const r = S.family.roles[d], sp = S.married && S.spouse;
  if (r === 'spouse' && sp) return { me:0, sp:1, hire:0 };
  if (r === 'both' && sp) return { me:0.5, sp:0.5, hire:0 };
  if (r === 'hire'){                                     // 请人以后剩下约四成（接送、管理、晚上和周末），按两人上班的时间分：谁在家谁多做
    if (!sp) return { me:0.4, sp:0, hire:0.6 };
    const f = fairDomShare(); return { me:0.4 * (1 - f), sp:0.4 * f, hire:0.6 };
  }
  return { me:1, sp:0, hire:0 };
}
function homeEff(){ return clamp(1.15 - (S.sk.home || 0) / 300, 0.8, 1.15); }
// 有工作的人家务做得少得多：买现成的、降低标准、能省就省。时间日志：1960 年代有工作的已婚女性每周家务约 26 小时，不工作的约 55 小时
// （Vanek 1974；这里面也有两类家庭本身不同的原因）；跟踪同一批妻子，自愿不工作的那些年比上班的年份每周多做约 9.7 小时（Gough & Killewald 2011）。
// 游戏取中间：全职上班（含通勤每周 40 小时以上）的人，自己那份家务少做 35%，兼职、上学按时间比例
const HW_CUT = 0.35;
function hwCut(paid){ return 1 - HW_CUT * clamp(paid / 40, 0, 1); }
function houseHoursMe(){ return houseNeed() * roleShares('house').me * hwCut(myPaidHours()); }
function houseHoursSp(){ return houseNeed() * roleShares('house').sp * hwCut(spPaidHours()); }
function houseworkHours(){ if (S.mil) return 0; return Math.round(houseHoursMe() * homeEff()); }
function careHours(t = S.time){ if (S.mil) return 0; return Math.round(careNeed() * roleShares('kids').me) + (kidsHome().length ? (t.tutor || 0) : 0); }
function spouseLoad(){
  if (!S.married || !S.spouse) return 0;
  return spouseWorkHours() + houseHoursSp() + careNeed() * roleShares('kids').sp;
}
function domHourly(){ return DOM_WAGE * D[S.year].wage / 2000; }
function ccCost(k){ const a = kidAge(k), cc = tbl(CC_RATIO, S.year) * D[S.year].wage; return (a < 6 ? cc : a < 13 ? 0.35 * cc : 0.1 * cc) * (k.custody === 'joint' ? 0.5 : 1); }
function kidsCareFull(){ return kidsHome().reduce((s, k) => s + ccCost(k), 0); }
function hireCosts(){
  const r = S.family.roles;
  return { house: r.house === 'hire' ? houseNeed() * 0.6 * 50 * domHourly() : 0, kids: r.kids === 'hire' ? kidsCareFull() : 0 };
}
function enrichCost(){
  const W = D[S.year].wage;
  return kidsHome().reduce((s, k) => { const v = INV[k.inv] || INV.basic; return s + W * (kidAge(k) < 6 ? v.y0 : v.y6) * (k.custody === 'joint' ? 0.5 : 1); }, 0);
}
function advisorFee(){ return S.year >= 2010 ? 0.0025 : 0.01; }
function aum(){ return Math.max(0, S.savings + S.mmf + S.bonds + Math.max(0, S.stocks - S.loan) + goldVal()); }
// 两人每周的"有偿劳动"时间：上班、上课、服役，加通勤
function myPaidHours(){ const w = workHours(), sc = schoolHours(); return (S.mil ? 84 : 0) + w + sc + (w + sc > 0 ? 5 : 0); }
function spPaidHours(){ const h = spouseWorkHours(); return h > 0 ? h + 5 : 0; }
// 公平份额：两人的总劳动时间（有偿劳动 + 家务 + 带孩子）大致相等时，伴侣该承担的家务、育儿比例
// 谁在外面工作的时间少，谁就多做家务（"时间可得性"）。时间日志研究：双职工夫妻和"男主外、女主内"的夫妻，两人每周的总劳动时间都差不多（Bianchi 等 2006；皮尤研究中心 2013）
function fairDomShare(){
  const H = houseNeed() + careNeed();
  if (!S.married || !S.spouse || H <= 0) return 0.5;
  return clamp((myPaidHours() - spPaidHours() + H) / (2 * H), 0, 1);
}
// 观念让人愿意多做或少做：传统观念的妻子认为家务本来就是自己的事，传统观念的丈夫不愿意碰家务
const ATT_SHIFT = { F:{ trad:0.5, modern:0.15, egal:0 }, M:{ trad:-0.5, modern:-0.15, egal:0 } };
function acceptShare(sp = S.spouse){ return clamp(fairDomShare() + ATT_SHIFT[sp.gender][sp.att], 0, 1); }
// 管钱花的时间（每周小时，游戏估计）：记账、交账单、报税、打理投资。钱越多越费事，但时间不会跟着资产成比例增加
function moneyHours(){ return Math.round(clamp(1 + 1.5 * Math.log10(Math.max(1, aum() / D[S.year].wage)), 1, 6) * 2) / 2; }
const BOOK_WAGE = 0.75;        // 记账员的时薪约为平均时薪的四分之三（近似）
// 两人每周的总劳动时间：上班、上课、服役和通勤 + 家务 + 带孩子 + 管钱（家务、带孩子按需要的时间和分工算）
function workloads(){
  if (!S.married || !S.spouse) return null;
  const Hh = houseNeed(), Hk = careNeed(), Hm = moneyHours(), rk = roleShares('kids'), m = S.family.roles.money;
  const me = { paid: myPaidHours(), house: houseHoursMe(), kids: Hk * rk.me, money: m === 'me' ? Hm : 0 };
  const so = { paid: spPaidHours(), house: houseHoursSp(), kids: Hk * rk.sp, money: m === 'spouse' ? Hm : 0 };
  for (const o of [me, so]){ o.dom = o.house + o.kids + o.money; o.tot = o.paid + o.dom; }
  return { me, so, Hh, Hk, Hm };
}
// "公平价"：只看两人每周的总劳动时间。伴侣比你多干的时间，拉平所需的那一半按市场价折成钱——家务、带孩子按家政工的时薪，
// 管钱按记账员的时薪；伴侣上班多出来的时间有工资，不算。观念不改变什么是公平，只影响满意度（见 satTarget 的"分工观念"和补偿的权重）
function fairPay(){
  const w = workloads(); if (!w) return { total:0, x:0, p:0 };
  const dh = domHourly(), mh = BOOK_WAGE * D[S.year].wage / 2000, so = w.so;
  const x = Math.min(so.dom, Math.max(0, (so.tot - w.me.tot) / 2));
  const p = so.dom > 0 ? ((so.house + so.kids) * dh + so.money * mh) / so.dom : dh;
  return { total: x * 50 * p, x, p, dh, mh, ...w, fair: fairDomShare(), H: w.Hh + w.Hk };
}
// 观念：传统、折中观念的丈夫不喜欢做家务、带孩子——做得比他觉得"男人该做的"多，会不高兴（这不是钱能补的）
function domNorm(sp, fp){
  if (sp.gender !== 'M' || sp.att === 'egal' || !fp.so) return 0;
  const H = fp.Hh + fp.Hk; if (H <= 0) return 0;
  const s = (fp.so.house + fp.so.kids) / H, e = EXPECT.M[sp.att].house;
  return -Math.min(6, 12 * Math.max(0, s - e - 0.1)) * (sp.att === 'trad' ? 1 : 0.6);
}
function workNorm(sp){
  const war = S.year >= 1942 && S.year <= 1945;
  if (sp.gender === 'F'){
    if (sp.att === 'trad') return war ? 0 : sp.work === 'full' ? -8 : sp.work === 'part' ? -3 : 0;
    if (sp.att === 'egal') return sp.work === 'home' ? -10 : 0;
    return sp.work === 'home' && !youngKids() ? -4 : 0;
  }
  if (sp.work === 'home') return sp.att === 'trad' ? -15 : sp.att === 'modern' ? -8 : -2;
  if (sp.work === 'part') return sp.att === 'trad' ? -6 : -2;
  if (sp.att === 'trad' && S.job && !war && S.year < 1975) return -5;     // "养家是男人的事"：传统的丈夫不喜欢妻子出去工作
  return 0;
}
function kidsNorm(sp){
  const n = liveKids().length, want = sp.wantKids;
  if (n < want && S.family.plan === 'avoid' && femaleAge() < 42) return -Math.min(8, 2 * (want - n));
  if (n > want + 1) return -3;
  if (n >= want && want > 0) return 3;
  return 0;
}
function satTarget(){
  const sp = S.spouse, parts = [];
  let v = 62;
  const add = (name, x) => { if (Math.abs(x) >= 0.5){ parts.push([name, x]); v += x; } };
  const fp = fairPay(), paidA = (sp.pay || 0) * 4, attW = { trad:0.5, modern:0.8, egal:1 }[sp.att];
  const wq = clamp((fp.x - 1) / 9, 0, 1);      // 每周差 1 小时以内算扯平；差得越多，给不给补偿影响越大（差 10 小时以上完全算）
  add('补偿', fp.total > 1 ? 3 * (1 - wq) + wq * clamp(18 * (paidA / fp.total - 0.5), -12, 9) * attW : 3);
  add('分工观念', domNorm(sp, fp));
  const tb = timeBudget(), leisure = tb.rest + tb.social;
  // 你忙得没空陪 ta，如果是因为家里的事大多是你在做（你每周比 ta 多干 5 小时以上），ta 心里有数，抱怨会少很多
  const gapW = fp.me ? fp.me.tot - fp.so.tot : 0, busyF = gapW > 5 ? clamp(1 - (gapW - 5) / 30, 0.3, 1) : 1, lt = clamp((leisure - 40) / 2.5, -10, 6);
  add('相处时间', S.mil ? -8 : lt < 0 ? lt * busyF : lt);
  add('工作安排', workNorm(sp));
  const load = spouseLoad(); add('太累了', load > 70 ? -Math.min(12, (load - 70) / 3) : 0);
  add('孩子', kidsNorm(sp));
  const li = livingInfo();
  add('消费习惯', typeof spendHabit === 'function' ? spendHabit(sp, li) : li.s == null ? 0 : sp.spend === 'spender' && li.s > 0.2 ? -5 : sp.spend === 'frugal' && li.s < 0.03 ? -4 : 0);
  let x7 = 0;
  if (S.debt > 1) x7 -= 4;
  if (S.gender === 'M' && !S.job && !S.mil && !(S.school && S.school.active) && sp.att !== 'egal' && S.age < 65) x7 -= 6;
  add('经济压力', x7);
  if (sp.gender === 'M' && sp.att === 'trad' && S.family.roles.money !== 'spouse') add('谁管钱', -4);
  return { v: clamp(v, 5, 95), parts };
}
function setRole(d, v){
  const sp = S.married && S.spouse;
  if ((v === 'spouse' || v === 'both') && !sp) return { ok:false, msg:'你还没有伴侣' };
  if (d === 'money' && !['me','spouse','advisor','robo'].includes(v)) return { ok:false, msg:'无效选项' };
  if (d === 'money' && v === 'robo' && S.year < 2010) return { ok:false, msg:'智能投顾 2010 年前后才出现' };
  if (S.family.roles[d] === v) return { ok:true, msg:'没有变化' };
  if (!spend(ECOST.family)) return { ok:false, msg:'精力不够了' };
  S.family.roles[d] = v; fitTime();
  if (d === 'money') S.family.mgrK = null;
  return { ok:true, msg:'分工改好了' };
}
function setSpouseWork(v){
  const sp = S.married && S.spouse; if (!sp) return { ok:false, msg:'你还没有伴侣' };
  if (sp.work === v) return { ok:true, msg:'没有变化' };
  if (!spend(ECOST.family)) return { ok:false, msg:'精力不够了' };
  return applySpouseWork(v);
}
// 伴侣换工作安排（不花精力；"和 ta 谈谈"谈成了也走这里）
function applySpouseWork(v){
  const sp = S.spouse;
  let msg = '';
  if (sp.work === 'home' && v !== 'home'){
    // 重新找工作：失业率越高越慢；有婚姻禁令的职业不收已婚女性
    if (sp.gender === 'F' && sp.occ && marriageBar(S.year, sp.occ.key).hire < 0.5){
      sp.occ = { key: S.year >= 1942 && S.year <= 1945 ? 'worker' : 'sales', level:0, pf:0.95 };
      msg = `原来的行业不收已婚女性，${sp.name}改做${OCC[sp.occ.key].titles[0]}。`;
    }
    if (!sp.occ) sp.occ = { key: drawOcc(sp.gender, sp.edu), level:0, pf:0.95 };
    sp.unempQ = clamp(Math.round(unempQ(S.year, S.q) / 5), 0, 4);
    if (sp.unempQ) { sp.lastWage = 0; msg += `${sp.name}开始找工作，大概要 ${sp.unempQ} 个季度。`; }
  }
  sp.work = v; fitTime();
  return { ok:true, msg: msg || '好的' };
}
function setPay(q){ const sp = S.married && S.spouse; if (!sp) return { ok:false, msg:'你还没有伴侣' }; sp.pay = Math.max(0, Math.round(+q || 0)); return { ok:true, msg:`每季给${sp.name} ${money(sp.pay)}` }; }
function setPlan(v){
  if (!['avoid','natural','try'].includes(v)) return { ok:false, msg:'无效选项' };
  if (S.family.plan === v) return { ok:true, msg:'没有变化' };
  if (!spend(ECOST.kid)) return { ok:false, msg:'精力不够了' };
  S.family.plan = v; return { ok:true, msg:'生育计划改好了' };
}
function contraNote(y){
  return y < 1960 ? '那时还没有避孕药，主要靠避孕套、安全期和体外射精，按实际使用情况，一年大约有一成多的夫妇会意外怀孕'
    : y < 1965 ? '1960 年避孕药获批，但一些州还限制已婚夫妇避孕（1965 年 Griswold 案才全国合法），一年约 8% 的夫妇会意外怀孕'
    : y < 1973 ? '避孕药已经普及，但按实际使用情况，一年仍有约 6% 的夫妇会意外怀孕' : '按实际使用情况（包括很多夫妇生完孩子后做的绝育手术），一年仍有约 3% 的夫妇会意外怀孕';
}

// ═════════ 理财：自己管 / 交给伴侣 / 外包 ═════════
// 行为损耗：Morningstar 2024《Mind the Gap》：普通投资者因为买卖时机不对，每年比基金本身少赚约 1.1 个百分点
function behaviorGap(fin){ return tbl([[0,3.2],[20,2.6],[50,1.1],[90,0.05],[100,0]], fin); }
// 理财能力 → 股票部分每年比大盘多赚或少赚多少（百分点）：选股、选基金、买卖时机、交易成本合在一起
//   低分一端：Barber & Odean 2000：1991–96 年普通家庭的股票账户扣掉交易成本后，每年比市场少赚约 1.5 个百分点，交易最频繁的少赚 6.5 个；
//             晨星《Mind the Gap》：基金投资者光是买卖时机不对，每年就少赚约 1.1 个百分点
//   高分一端：Fama & French 2010：主动管理基金扣费前大体和市场持平，能长期跑赢的极少。所以 80 分才持平，满分也只多赚 1% 左右
const FIN_EDGE = [[0,-3.2],[20,-2.6],[50,-1.1],[65,-0.5],[80,0],[90,0.4],[100,1]];
function finEdge(fin){ return tbl(FIN_EDGE, fin); }
// 1976 年有了指数基金（先锋第一指数投资信托）以后，不会选股的人买指数就行：吃亏的部分减半（买卖时机的损耗还在）
function stockEdge(fin){ const e = finEdge(fin); return e < 0 && S.unlocked.index ? e / 2 : e; }
const STYLE = { cons:{ stocks:0.3 }, mid:{ stocks:0.6 }, aggr:{ stocks:0.85 } };
// 专业的人：理财顾问（全权委托账户，每年约收资产的 1%）；2010 年以后有智能投顾（约 0.25%）。扣费前大体和市场持平（理财能力按 80 算），
// 好处是不会追涨杀跌，而且回报按合同算
const MGR = { advisor:{ name:'理财顾问', fee:0.01, fin:80 }, robo:{ name:'智能投顾', fee:0.0025, fin:80 } };
// 合同里"固定的部分"来自利息：其余 (1−a) 放在现在就知道利率的地方——国库券（专业的人可以直接买）或者银行储蓄
function safeYield(pro){
  const bill = QM(S.year, S.q).rf * 4, sv = savingsRate(S.year);
  return pro || S.unlocked.mmf ? Math.max(bill, sv) : sv;
}
// 交出去的投资每年回报 = a × 大盘（全市场指数，含分红）+ b
//   a = 放在股票里的比例；b = (1−a) × 利率 + a × 管钱的人的理财能力带来的多赚或少赚 − 管理费
function mgrTerms(who, st){
  const sp = S.married && S.spouse, pro = who !== 'spouse', m = MGR[who];
  if (pro ? !m : !sp) return null;
  st = pro ? (st || S.family.mgrStyle || 'mid') : (STYLE[sp.risk] ? sp.risk : 'mid');
  const a = S.unlocked.stocks ? STYLE[st].stocks : 0, y = safeYield(pro), fin = pro ? m.fin : sp.fin;
  const edge = a * stockEdge(fin), fee = pro ? m.fee * 100 : 0;
  return { who, st, a, y, fin, edge, fee, pro, b: (1 - a) * y + edge - fee };
}
// 专业的人签一年合同：b 在签约时按当时的利率定下来，一年之内不变（利率变了由他们承担）；到期按新的利率续签
function mgrContract(){
  const r = S.family.roles.money;
  if (!MGR[r]) return null;
  const now = nowQ(), st = S.family.mgrStyle || 'mid';
  let k = S.family.mgrK;
  if (!k || k.who !== r || k.st !== st || now >= k.until){
    const t = mgrTerms(r, st);
    k = S.family.mgrK = { who:r, st, a:t.a, b:t.b, y:t.y, from:now, until:now + 4 };
  }
  return { ...mgrTerms(r, st), a:k.a, b:k.b, y:k.y, locked:k };
}
function mgrInfo(){
  const r = S.family.roles.money;
  if (!r || r === 'me') return null;
  if (r === 'spouse'){ const sp = S.married && S.spouse; if (!sp) return null; return { ...mgrTerms('spouse'), name:sp.name, style:sp.risk, panic: sp.fin < 45 }; }
  const k = mgrContract(); if (!k) return null;
  return { ...k, name:MGR[r].name, style:k.st, panic:false };
}
// 每季开始：把储蓄、国债、股票和多出来的现金合在一起，按 a 重新配置（留够一个季度的开销）；国债换成国库券或储蓄，这样固定部分是确定的
function mgrRebalance(mi, buffer){
  S.family.mgrQ = null;
  if (S.loan > 0){ const x = Math.min(S.loan, S.stocks); S.stocks -= x; S.loan -= x; }
  const excess = Math.max(0, S.cash - buffer);
  const pool = S.savings + S.mmf + S.bonds + S.stocks + excess;
  if (pool <= 1) return;
  S.cash -= excess;
  const panicNow = mi.who === 'spouse' && S.spouse.panicUntil > nowQ();
  const a = panicNow ? 0 : mi.a, b = panicNow ? mi.y - mi.fee : mi.b;
  const tgt = pool * a, c = commission(S.year, S.q), fee = mi.pro ? 0 : Math.abs(tgt - S.stocks) * c;   // 专业的人的交易成本算在合同里
  S.stocks = Math.max(0, tgt - fee);
  S.bonds = 0;
  const side = pool - tgt;
  if (S.unlocked.mmf && QM(S.year, S.q).rf * 4 > savingsRate(S.year)){ S.mmf = side; S.savings = 0; } else { S.savings = side; S.mmf = 0; }
  S.family.mgrQ = { q: nowQ(), pool: mi.pro ? pool : S.stocks + side, a, b, pro: !!mi.pro };
}
function mgrPanic(mi, M, important, lessons){
  if (!mi.panic || !(S.stocks > 0)) return false;
  if (!(M.dd <= -20 || M.stk <= -15)) return false;
  const sp = S.spouse;
  if (RNG() >= (45 - sp.fin) / 45 * 0.7) return false;
  const before = S.stocks;
  S.stocks *= 1 + M.dd / 100;
  S.savings += S.stocks; S.stocks = 0;
  sp.panicUntil = nowQ() + 3;
  if (S.family.mgrQ) S.family.mgrQ.panicked = true;
  important.push(`😱 股市本季一度下跌 ${Math.abs(M.dd).toFixed(0)}%，${sp.name}慌了，在低点附近把 ${money(before)} 的股票全卖了，之后三个季度都不敢再买。`);
  lessons.push('行为损耗');
  return true;
}
// 季末按合同结算：账户回报 = a × 大盘 + b/4。实际拿到的利息和合同的差额，由管钱的人补上或扣掉（伴侣没有替你挡银行倒闭的能力）
function mgrSettle(mi, M){
  const r = S.family.mgrQ; S.family.mgrQ = null;
  if (!r || r.q !== nowQ() || r.panicked) return 0;
  const now = S.savings + S.mmf + S.bonds + S.stocks;
  const tgt = r.pool * (1 + r.a * M.stk / 100 + r.b / 400) - (r.pro ? 0 : (r.bankLoss || 0));
  const adj = tgt - now;
  if (adj >= 0){ if (S.mmf > 0) S.mmf += adj; else S.savings += adj; }
  else { let x = -adj; for (const k of ['mmf', 'savings', 'bonds', 'stocks']){ const d = Math.min(x, Math.max(0, S[k])); S[k] -= d; x -= d; if (x <= 0) break; } }
  return adj;
}
function setMgr(who, st){
  if (!MGR[who] || !STYLE[st]) return { ok:false, msg:'无效选项' };
  if (who === 'robo' && S.year < 2010) return { ok:false, msg:'智能投顾 2010 年前后才出现' };
  if (S.family.roles.money === who && (S.family.mgrStyle || 'mid') === st) return { ok:true, msg:'没有变化' };
  if (!spend(ECOST.family)) return { ok:false, msg:'精力不够了' };
  S.family.roles.money = who; S.family.mgrStyle = st; S.family.mgrK = null;
  const k = mgrContract();
  return { ok:true, msg:`和${MGR[who].name}签好了一年的合同：每年回报 = ${Math.round(k.a * 100)}% × 大盘 ${k.b >= 0 ? '+' : '−'} ${Math.abs(k.b).toFixed(1)}%` };
}

// ═════════ 孩子 ═════════
function makeKid(){
  const sp = S.spouse, g = RNG() < 0.512 ? 'M' : 'F';
  const pa = S.innate, pb = sp && sp.innate ? sp.innate : { math:50, looks:50, body:50 };
  const mix = k => clamp(Math.round(50 + 0.6 * ((pa[k] + pb[k]) / 2 - 50) + 12 * randn()), 5, 95);
  const used = liveKids().map(k => k.name).concat([S.name, sp ? sp.name : '']);
  const names = namesFor(S.year, g).filter(n => !used.includes(n));
  return { id: S.family.nextKid++, name: pick(names.length ? names : namesFor(S.year, g)), gender:g, born:S.year, bq:S.q,
           innate:{ math:mix('math'), looks:mix('looks'), body:mix('body') }, env:0, envN:0, inv:'basic', alive:true, custody:'home',
           other: sp ? sp.name : null };
}
function householdIncome(){ return (S.job && !S.job.suspended ? jobWageAnnual() : 0) + spouseIncomeAnnual() + (S.mil ? milPayAnnual() : 0); }
function careQuality(a, home){ return 0.45 + (a.math + a.comm + (home || 0)) / 500; }
// 这一季孩子成长的环境（0–100，平均家庭约 50）：父母陪伴的时间和质量、花在培养上的钱、家庭收入、父母的学历
function kidEnvQ(k){
  const n = Math.max(1, kidsHome().length), need = careNeed(), ks = roleShares('kids');
  const sp = S.married && S.spouse;
  const away = S.dead || S.mil;
  const me = away ? 0 : need * ks.me + (S.time.tutor || 0) * 1.5;
  const spH = sp ? need * (away ? Math.max(ks.sp, 0.8) : ks.sp) : 0;
  const hired = need * ks.hire;
  const qP = careQuality(S.a, S.sk.home), qS = sp ? careQuality(sp, sp.home) : 0;
  const Teff = (me * qP + spH * qS + hired * 0.6) / n;
  const SES = incomePct(householdIncome(), 'M', S.year);
  const eduB = 2 * (Math.max(S.edu, sp ? sp.edu : 0) - 1);
  let v = 38 + 1.4 * Teff + (INV[k.inv] || INV.basic).add + 0.3 * (SES - 50) + eduB;
  if (k.custody === 'ex') v = 46 + (INV[k.inv] || INV.basic).add;
  else if (k.custody === 'joint') v = (v + 46) / 2;
  return clamp(v, 5, 98);
}
function kidEnv(k){ return k.envN ? k.env / k.envN : 50; }
// 孩子成年后的能力（预计值；交棒时再加上随机波动）
function kidAdult(k, noise = false){
  const e = kidEnv(k) - 50, inn = k.innate, nz = s => noise ? randn() * s : 0;
  const pFin = S.a.fin, sp = S.spouse;
  return {
    math: clamp(50 + 0.55 * (inn.math - 50) + 0.45 * e + nz(6), 5, 95),
    comm: clamp(50 + 0.6 * e + nz(9), 5, 95),
    create: clamp(50 + 0.25 * e + nz(11), 5, 95),
    lead: clamp(50 + 0.35 * e + nz(9), 5, 95),
    fin: clamp(30 + 0.3 * e + 0.25 * (Math.max(pFin, sp ? sp.fin : 0) - 30) + nz(6), 5, 75),
    health: clamp(55 + 0.6 * (inn.body - 50) + 0.15 * e + nz(6), 10, 95),
    mood: 62, looks: inn.looks,
    net: clamp(38 + 0.3 * e + nz(8), 5, 95),
    rep: clamp(46 + 0.2 * e + nz(6), 5, 95),
  };
}
function setInv(id, v){
  const k = S.kids.find(x => x.id === id); if (!k || !INV[v]) return { ok:false, msg:'找不到' };
  if (k.inv === v) return { ok:true, msg:'没有变化' };
  if (!spend(ECOST.kid)) return { ok:false, msg:'精力不够了' };
  k.inv = v; return { ok:true, msg:`${k.name}的培养方式改成了"${INV[v].name}"` };
}
function heirKid(){
  const ks = liveKids().filter(k => !k.left);
  return ks.find(k => k.id === S.family.heirId) || ks.slice().sort((a, b) => qi(a.born, a.bq) - qi(b.born, b.bq))[0] || null;
}
function setHeir(id){
  const k = liveKids().find(x => x.id === id && !x.left); if (!k) return { ok:false, msg:'这个孩子不能做继承人' };
  S.family.heirId = id; return { ok:true, msg:`${k.name}是你的继承人了` };
}
function kidDies(k, important, lessons){
  k.alive = false; addA('mood', -25); S.flags.grief = nowQ();
  const a = kidAge(k);
  important.push(a < 1 ? `💔 ${k.name}没能活过一岁。（${S.year} 年，美国每 1000 个婴儿里约有 ${Math.round(tbl(IMR, S.year))} 个夭折。）`
                       : `💔 ${k.name}（${Math.floor(a)} 岁）因病去世了。`);
  lessons.push('婴儿死亡率');
  if (S.family.heirId === k.id) S.family.heirId = null;
}
function kidsQuarter(important, notes, lessons){
  for (const k of liveKids()){
    const a = kidAge(k);
    if (a < 1){ if (RNG() < 1 - Math.pow(1 - tbl(IMR, S.year) / 1000, 0.25)){ kidDies(k, important, lessons); continue; } }
    else if (a < 5 && RNG() < tbl(CHILD_MR, S.year) / 4){ kidDies(k, important, lessons); continue; }
    if (a < 18 && !k.left){ k.env += kidEnvQ(k); k.envN++; }
    if (a >= 6 && a < 6.25) notes.push(`🎒 ${k.name}上小学了。`);
    if (a >= 18 && !k.left && (heirKid() !== k)){ k.left = true; notes.push(`🎓 ${k.name} 18 岁了，高中毕业后离开家，开始自己的生活（继承人是${heirKid() ? heirKid().name : '……'}）。`); }
  }
}

// ═════════ 生育 ═════════
// "暂时不要孩子"时每季意外怀孕的概率（按实际使用情况估计；1973 年以后包括很多夫妇生完孩子后选择的绝育手术）
function avoidFail(y){ return y < 1960 ? 0.03 : y < 1965 ? 0.022 : y < 1973 ? 0.015 : 0.008; }
function pregFire(y, key){
  if (key === 'teacher' && y < 1974) return 0.8;                       // 很多学区强制怀孕的教师停职（1974 年 LaFleur 案才判违宪）
  return tbl([[1925,0.6],[1963,0.6],[1964,0.45],[1977,0.4],[1978,0.12],[1992,0.1],[1993,0.06],[2025,0.05]], y);
}
function fertOdds(){
  const F = S.family;
  if (!S.married || !S.spouse || S.mil || F.preg || (F.post && nowQ() < F.post)) return 0;
  const fa = femaleAge();
  const ageF = fa <= 29 ? 1 : fa <= 34 ? 0.85 : fa <= 39 ? 0.6 : fa <= 42 ? 0.3 : fa <= 44 ? 0.12 : 0.01;
  return (F.plan === 'try' ? 0.5 : F.plan === 'natural' ? 0.35 : avoidFail(S.year)) * ageF;
}
function fertQuarter(important, notes, lessons){
  const F = S.family;
  if (F.preg){
    F.preg.q++;
    if (F.preg.q === 1) pregJob(important, lessons);
    if (F.preg.q >= 3) birth(important, notes, lessons);
    return;
  }
  const p = fertOdds();
  if (p > 0 && RNG() < p){
    F.preg = { by: S.gender === 'F' ? 'me' : 'spouse', q:0, planned: F.plan === 'try' };
    const acc = F.plan === 'avoid' ? `（意外怀孕。${contraNote(S.year)}。）` : '';
    important.push(S.gender === 'F' ? `🤰 你怀孕了！大约 9 个月后出生。${acc}` : `🤰 ${S.spouse.name}怀孕了！大约 9 个月后出生。${acc}`);
  }
}
function pregJob(important, lessons){
  const F = S.family, Y = S.year;
  if (F.preg.by === 'me' && S.job && !S.job.suspended){
    const p = pregFire(Y, S.job.key);
    if (RNG() < p){
      const t = curTitle(); loseJob('pregnancy'); fitTime();
      important.push(`⚠️ 单位知道你怀孕后，让你离职了（${t}）。${Y < 1978 ? `1978 年《怀孕歧视法》之前这是合法的，当年大约 ${Math.round(p * 100)}% 的单位会这样做。` : '虽然 1978 年起这是违法的，但仍时有发生。'}`);
      lessons.push('怀孕歧视');
    }
  }
  if (F.preg.by === 'spouse' && S.spouse && S.spouse.work !== 'home'){
    const sp = S.spouse, p = Math.max(pregFire(Y, sp.occ && sp.occ.key), sp.att === 'trad' ? 0.7 : 0);
    if (RNG() < p){ sp.work = 'home'; important.push(`🤰 ${sp.name}怀孕后离开了工作${Y < 1978 ? '（1978 年以前，单位可以因为怀孕辞退员工）' : ''}。`); }
  }
}
function birth(important, notes, lessons){
  const F = S.family, pg = F.preg, Y = S.year, W = D[Y].wage;
  F.preg = null; F.post = nowQ() + 2;
  const cost = tbl(BIRTH_COST, Y) * W;
  payFrom(S, cost); oneoff('🍼 生孩子（医院、医生）', -cost);
  const kid = makeKid(); S.kids.push(kid);
  if (S.family.heirId == null) S.family.heirId = kid.id;
  important.push(`👶 ${kid.gender === 'M' ? '儿子' : '女儿'}出生了！`);
  addMark('kid', `${kid.gender === 'M' ? '儿子' : '女儿'}出生`);
  const opts = namesFor(Y, kid.gender).filter(n => n !== kid.name && !liveKids().some(k => k.name === n) && n !== S.name).slice(0, 3);
  pushCard({ type:'name', kidId:kid.id, opts:[kid.name, ...opts] });
  // 孕产妇死亡
  const momAge = pg.by === 'me' ? S.age : spAge();
  const pDie = tbl(MMR, Y) / 1e5 * (momAge >= 35 ? 1.6 : 1);
  if (RNG() < pDie){
    lessons.push('孕产妇死亡率');
    if (pg.by === 'me'){ S.dead = { cause:'birth', y:Y, q:S.q, age:S.age }; addMark('death', '在生产时去世'); return; }
    spouseDies('birth', important);
    return;
  }
  // 产后：自己生的、还在工作 → 决定怎么安排
  if (pg.by === 'me' && S.job && !S.job.suspended) pushCard({ type:'postpartum' });
  if (pg.by === 'spouse' && S.spouse && S.spouse.work === 'full' && S.spouse.att !== 'egal' && S.family.roles.kids !== 'hire'){
    if (S.spouse.att === 'trad' || RNG() < 0.5){ S.spouse.work = S.spouse.att === 'trad' ? 'home' : 'part'; notes.push(`${S.spouse.name}产后${S.spouse.work === 'home' ? '辞去工作，在家带孩子' : '改做兼职'}。`); }
  }
}
function spouseDies(cause, important, what){
  const sp = S.spouse;
  important.push(`🕯️ ${sp.name}${cause === 'birth' ? '在生产时去世了。（' + S.year + ' 年，每 10 万次分娩约有 ' + Math.round(tbl(MMR, S.year)) + ' 位母亲死亡。）' : cause === 'natural' ? `因${what || '病'}去世了，终年 ${S.year - sp.born} 岁。` : '去世了。'}`);
  S.widowed = { name:sp.name, y:S.year };
  addMark('widow', `${sp.name}去世`);
  S.married = false; S.spouse = null;
  S.family.roles = { house: S.family.roles.house === 'hire' ? 'hire' : 'me', kids: S.family.roles.kids === 'hire' ? 'hire' : 'me', money: S.family.roles.money === 'spouse' ? 'me' : S.family.roles.money };
  addA('mood', -25); S.flags.grief = nowQ();
  S.dating.looking = true;
  fitTime();
}

// ═════════ 配偶的每个季度 ═════════
function spouseQuarter(M, important, notes, lessons){
  const sp = S.spouse; if (!S.married || !sp) return;
  const Y = S.year;
  if (sp.work !== 'home' && sp.occ){
    if (sp.unempQ > 0){ sp.unempQ--; if (!sp.unempQ) notes.push(`💼 ${sp.name}找到了工作。`); }
    else {
      const o = OCC[sp.occ.key], pL = M.un / 100 / 4 * (o ? o.risk : 1);
      if (RNG() < pL){ sp.lastWage = spouseWage(sp) * (sp.work === 'part' ? 0.45 : 1); sp.unempQ = clamp(Math.round(1 + M.un / 5), 1, 6); important.push(`😞 ${sp.name}被裁员了（失业率 ${M.un.toFixed(1)}%）。`); }
    }
    if (S.q === 4 && !sp.unempQ && sp.work === 'full'){
      sp.occ.pf = clamp(sp.occ.pf * 1.01, 0.7, 1.8);
      const yrs = (nowQ() - (sp.levelSince ?? sp.sinceQi)) / 4;
      const p = sp.occ.level === 0 ? (yrs >= 2 ? 0.25 : 0) : sp.occ.level === 1 ? (yrs >= 4 ? 0.03 * (sp.gender === 'F' && Y < 1980 ? 0.5 : 1) : 0) : 0;
      if (RNG() < p){ sp.occ.level++; sp.levelSince = nowQ(); notes.push(`⬆️ ${sp.name}升职为${OCC[sp.occ.key].titles[sp.occ.level]}。`); }
    }
    if (sp.work === 'part') sp.gapQ += 0.5;
  } else sp.gapQ++;
  sp.savings = (sp.savings || 0) * (1 + savingsRate(Y) / 400);
  // 满意度：每季向"目标值"靠拢
  const t = satTarget();
  sp.satParts = t.parts; sp.satTarget = t.v;
  sp.sat = clamp(sp.sat + 0.3 * (t.v - sp.sat) + randn() * 1.5, 0, 100);
  if (typeof mySatQuarter === 'function') mySatQuarter(sp, notes);      // 你对 ta 的满意度（partner.js）
  addA('mood', clamp(((sp.sat + (sp.mySat ?? sp.sat)) / 2 - 50) / 25, -2, 2));   // 两个人互相满不满意，都会影响你的心情
  if (sp.sat < 30 && RNG() < 0.5) notes.push(`😤 你和${sp.name}这一季吵了好几次架（满意度 ${Math.round(sp.sat)}）。`);
  // 遗产：岳父母/公婆去世
  if (sp.inherit && !sp.inherit.done && Y >= sp.inherit.y){
    sp.inherit.done = true;
    const amt = sp.inherit.mult * D[Y].wage;
    S.cash += amt;
    important.push(`🕯️ ${sp.name}的父母去世了，留下了 ${money(amt)} 的遗产（${sp.family.text}）。`);
  }
  // 离婚：以当年全国的离婚率为基准，满意度每低 9 分，风险约翻 2.7 倍；高的话相应降低
  const h = divorceHazard();
  if (RNG() < h){ const m = divorce('spouse'); important.push(m); lessons.push(Y >= 1970 ? '无过错离婚' : '离婚'); }
}

// ═════════ 离婚 ═════════
// 伴侣这一季提出离婚的概率
function divorceHazard(){
  const sp = S.spouse; if (!S.married || !sp) return 0;
  const yrs = (nowQ() - sp.sinceQi) / 4, dur = yrs < 5 ? 1.3 : yrs > 20 ? 0.6 : 1;
  return Math.min(0.5, tbl(DIV_RATE, S.year) / 1000 / 4 * Math.exp((55 - sp.sat) / 9) * dur);
}
function takeAssets(amt){
  let need = Math.max(0, amt);
  const take = k => { const x = Math.min(Math.max(S[k], 0), need); S[k] -= x; need -= x; };
  take('cash'); take('savings'); take('mmf'); take('bonds');
  if (need > 0 && S.stocks > S.loan){ const eq = S.stocks - S.loan, x = Math.min(eq, need), f = x / eq; S.stocks -= S.stocks * f; S.loan -= S.loan * f; need -= x; }
  if (need > 0 && S.goldOz > 0){ const x = Math.min(goldVal(), need); S.goldOz -= x / goldPx(); need -= x; }
  if (need > 0 && typeof invLiquidate === 'function') need = invLiquidate(need, false);
  if (need > 0 && typeof dealTake === 'function') need = dealTake(need);   // 私人投资按比例分走
  while (need > 0 && S.props.length){
    let i = S.props.findIndex(p => p.kind !== 'home'); if (i < 0) i = 0;
    const p = S.props.splice(i, 1)[0];
    S.cash += p.value * 0.95 - (p.mort ? p.mort.bal : 0);
    take('cash');
  }
  if (need > 0) S.debt += need;
}
function divorceInfo(){
  const sp = S.spouse; if (!sp) return null;
  const Y = S.year, W = D[Y].wage, yrs = (nowQ() - sp.sinceQi) / 4;
  const fees = (Y < 1970 ? 0.35 : 0.12) * W;
  const marital = Math.max(0, netWorth() - sp.nwAtMarriage * S.cpiIdx / sp.cpiAtMarriage);
  return { fees, marital, give: 0.5 * marital, yrs, nofault: Y >= 1970 };
}
function divorce(by){
  const sp = S.spouse, Y = S.year, di = divorceInfo();
  addMark('div', `和${sp.name}离婚`);
  payFrom(S, di.fees); oneoff('⚖️ 离婚的律师费', -di.fees);
  const nwD = netWorth(); takeAssets(di.give); if (nwD > 0) propK(Math.max(0, netWorth()) / nwD);
  if (di.give > 0.5) oneoff('⚖️ 分给前任的婚后财产（一半）', -di.give);
  const myInc = (S.job && !S.job.suspended ? jobWageAnnual() : 0), spInc = spouseIncomeAnnual() || (sp.work === 'home' ? 0 : spouseWage(sp));
  const pre = Y < 1980;                                   // 1979 年 Orr v. Orr 案之后，赡养费不再只由丈夫付
  let alimony = 0, aYears = 0;
  if (di.yrs >= 3){
    if (myInc > spInc && (!pre || S.gender === 'M')){ alimony = -(pre ? 0.3 : 0.2) * (myInc - spInc); aYears = di.yrs * (pre ? 0.7 : 0.4); }
    else if (spInc > myInc && (!pre || S.gender === 'F')){ alimony = (pre ? 0.3 : 0.2) * (spInc - myInc); aYears = di.yrs * (pre ? 0.7 : 0.4); }
  }
  const kids = kidsHome();
  let custody = 'home';
  if (kids.length){
    const mom = Y < 1975 ? 0.9 : Y < 1995 ? 0.75 : 0.6, joint = Y >= 1990 ? 0.3 : 0;
    custody = RNG() < joint ? 'joint' : (RNG() < mom) === (S.gender === 'F') ? 'home' : 'ex';
    kids.forEach(k => k.custody = custody);
  }
  const n = kids.length, rate = [0, 0.17, 0.25, 0.29, 0.31][Math.min(n, 4)];
  const support = !n ? 0 : custody === 'ex' ? -rate * myInc : custody === 'home' ? rate * spInc : 0;
  S.ex = { name:sp.name, gender:sp.gender, alimony, aUntil: Y + Math.ceil(aYears), support, kids: kids.map(k => k.id), y:Y };
  S.married = false; S.spouse = null; S.divorces = (S.divorces || 0) + 1;
  S.family.roles = { house:'me', kids: custody === 'ex' ? 'me' : 'me', money: S.family.roles.money === 'spouse' ? 'me' : S.family.roles.money };
  S.family.preg = null;
  addA('mood', -20); addA('rep', Y < 1970 ? (S.gender === 'F' ? -8 : -5) : -2);
  S.dating.looking = true;
  fitTime();
  const cTxt = !n ? '' : custody === 'home' ? '孩子跟你生活。' : custody === 'ex' ? `孩子跟${sp.name}生活${Y < 1975 ? '（那时法院几乎总把孩子判给母亲）' : ''}。` : '你们共同抚养孩子。';
  return `⚖️ ${by === 'me' ? '你提出了离婚' : `${sp.name}提出了离婚`}${Y < 1970 ? '（1970 年以前必须证明对方有过错，官司又贵又难看）' : '（加州 1970 年起实行"无过错离婚"，各州随后跟进）'}。婚后财产一人一半，你分给对方 ${money(di.give)}。`
    + (alimony < 0 ? ` 你每年要付赡养费约 ${money(-alimony)}，付 ${Math.ceil(aYears)} 年。` : alimony > 0 ? ` 对方每年付你赡养费约 ${money(alimony)}，付 ${Math.ceil(aYears)} 年。` : '')
    + cTxt + (support < 0 ? ` 你每年付子女抚养费约 ${money(-support)}。` : support > 0 ? ` 对方每年付子女抚养费约 ${money(support)}。` : '');
}
function fileDivorce(){
  if (!S.married || !S.spouse) return { ok:false, msg:'你没有结婚' };
  if (!spend(ECOST.divorce)) return { ok:false, msg:`精力不够了（离婚要 ${ECOST.divorce} 点精力）` };
  return { ok:true, msg: divorce('me') };
}

// ═════════ 征兵与服役（男性） ═════════
const LOTTERY_CUT = { 1970:195, 1971:125, 1972:95 };
const LOTTERY_DRAW = [ { y:1969, q:4, from:1944, to:1950, year:1970 }, { y:1970, q:3, from:1951, to:1951, year:1971 }, { y:1971, q:3, from:1952, to:1952, year:1972 } ];
function draftPeriod(y, q){
  const t = y + (q - 1) / 4;
  if (t >= 1940.75 && t < 1942) return { key:'pre', war:null, lo:21, hi:35, rate:0.015, label:'和平时期征兵（1940 年《选征兵役法》）' };
  if (t >= 1942 && t < 1945.5) return { key:'ww2', war:'ww2', lo: t < 1943 ? 20 : 18, hi: t < 1943 ? 44 : 37, rate: t < 1943 ? 0.12 : t < 1944 ? 0.14 : t < 1945 ? 0.09 : 0.06, label:'第二次世界大战' };
  if (t >= 1945.5 && t < 1947.25) return { key:'post', war:null, lo:18, hi:29, rate: t < 1946 ? 0.03 : 0.01, label:'战后征兵' };
  if (t >= 1948.5 && t < 1950.5) return { key:'cold', war:null, lo:19, hi:25, rate:0.004, label:'1948 年《选征兵役法》' };
  if (t >= 1950.5 && t < 1953.75) return { key:'korea', war:'korea', lo:19, hi:26, rate:0.045, label:'朝鲜战争' };
  if (t >= 1953.75 && t < 1965) return { key:'cold', war:null, lo:19, hi:26, rate: t < 1958 ? 0.012 : 0.009, label:'和平时期征兵' };
  if (t >= 1965 && t < 1973) return { key:'vietnam', war:'vietnam', lo:19, hi:26, lottery: t >= 1970,
    rate: t < 1966 ? 0.018 : t < 1967 ? 0.035 : t < 1968 ? 0.024 : t < 1970 ? 0.03 : t < 1971 ? 0.05 : t < 1972 ? 0.04 : 0.025, label:'越南战争' };
  return null;
}
function warRisk(y, q){   // 每季阵亡概率（应征入伍的陆军士兵，近似：二战约 40 万人阵亡、朝鲜约 3.6 万、越南约 5.8 万）
  const t = y + (q - 1) / 4;
  if (t >= 1942 && t < 1945.5) return t < 1943 ? 0.0015 : t < 1944 ? 0.0025 : 0.004;
  if (t >= 1950.5 && t < 1953.5) return 0.0012;
  if (t >= 1965 && t < 1973) return t < 1966 ? 0.0006 : t < 1967 ? 0.0015 : t < 1970 ? 0.0022 : t < 1971 ? 0.0012 : t < 1972 ? 0.0005 : 0.0002;
  return 0.0001;
}
const BRANCH = {
  army:  { name:'陆军', risk:1 },
  navy:  { name:'海军/空军', risk:0.3 },
  guard: { name:'国民警卫队', risk:0.02 },
  co:    { name:'替代服务（良心拒服兵役）', risk:0 },
};
function draftInfo(){
  if (S.gender !== 'M' || S.mil || S.dead) return null;
  const P = draftPeriod(S.year, S.q); if (!P) return null;
  const out = { P, eligible:false, rate:0, why:[] };
  if (S.age < P.lo || S.age > P.hi){ out.why.push(`征召年龄是 ${P.lo}–${P.hi} 岁，你 ${S.age} 岁`); return out; }
  if (S.flags.f4){ out.why.push('体检不合格（4-F），不会被征召'); return out; }
  if (S.flags.vet){ out.why.push('你已经服过兵役'); return out; }
  const t = S.year + (S.q - 1) / 4;
  const kids = kidsHome().length, student = S.school && S.school.active && COLLEGE_PROGS.includes(S.school.key);
  let m = 1;
  if (P.key === 'pre'){ if (S.married || kids){ m *= 0.08; out.why.push('有家属要供养（III-A 缓召）'); } }
  if (P.key === 'ww2'){
    if (kids){ if (t < 1943.75){ m *= 0.03; out.why.push('有孩子：1943 年 10 月以前父亲基本缓召'); } else { m *= 0.35; out.why.push('有孩子：1943 年 10 月起父亲也开始被征召，但排在后面'); } }
    else if (S.married){ m *= t < 1943 ? 0.15 : 0.6; out.why.push(t < 1943 ? '已婚：1942 年已婚男性多数缓召' : '已婚但没有孩子：1943 年起照样征召'); }
    if (S.job && S.job.key === 'farmhand'){ m *= 0.25; out.why.push('农场工人：1942 年《泰丁斯修正案》让大部分农业工人缓召'); }
    else if (S.job && ['worker','engineer'].includes(S.job.key)){ m *= 0.5; out.why.push('军工生产的关键岗位：部分缓召'); }
  }
  if (['korea','cold','vietnam','post'].includes(P.key)){
    if (student && t >= 1951 && t < 1972){ m *= 0.03; out.why.push('全日制大学生（II-S 学生缓召，1951–1971 年）'); }
    if (kids && t < 1970.25){ m *= 0.05; out.why.push('有孩子（III-A 父亲缓召，1970 年 4 月起不再新批）'); }
    else if (S.married && !kids){
      if (t >= 1963.75 && t < 1965.75){ m *= 0.1; out.why.push('已婚（1963–1965 年已婚男性缓召）'); }
      else if (t < 1965.75){ m *= 0.6; out.why.push('已婚：排在单身男性后面'); }
      else out.why.push('已婚但没有孩子：1965 年 8 月起不再缓召');
    }
    if (S.job && ['engineer','teacher','doctor'].includes(S.job.key) && t < 1970){ m *= 0.6; out.why.push('关键职业（II-A，部分缓召）'); }
  }
  if (P.lottery){
    const lot = S.flags.lottery, cut = LOTTERY_CUT[S.year] || 0;
    if (!lot){ m = 0; out.why.push('你不在这一年的抽签范围内'); }
    else if (lot.year !== S.year){ m *= 0.05; out.why.push(`你的抽签号 ${lot.n} 只在 ${lot.year} 年有效，之后风险很低`); }
    else if (lot.n > cut){ m = 0; out.why.push(`你的抽签号 ${lot.n} 大于今年的征召线 ${cut}，不会被征召`); }
    else out.why.push(`你的抽签号 ${lot.n} 在今年的征召线 ${cut} 以内`);
  }
  if (!out.why.length) out.why.push('单身、没有缓召理由');
  out.eligible = true; out.rate = P.rate * m;
  return out;
}
function lotteryCheck(important){
  if (S.gender !== 'M' || S.flags.lottery || S.flags.vet || S.mil) return;
  const L = LOTTERY_DRAW.find(l => l.y === S.year && l.q === S.q && S.born >= l.from && S.born <= l.to);
  if (!L) return;
  const n = 1 + Math.floor(RNG() * 366);
  S.flags.lottery = { n, year:L.year };
  const cut = LOTTERY_CUT[L.year];
  important.push(`🎱 征兵抽签：电视直播里，按生日抽出 1–366 的号码。你的生日抽到了 <b>${n}</b> 号。${L.year} 年最后征召到 ${cut} 号——${n <= cut ? '你在征召范围内，很可能会接到入伍通知。' : '你不在征召范围内，松了一口气。'}`);
}
function draftQuarter(important, notes, lessons){
  const di = draftInfo();
  if (!di || !di.eligible || di.rate <= 0 || S.pending.some(p => p.type === 'draft')) return;
  if (RNG() >= di.rate) return;
  // 体检：二战和越战时期，大约三分之一的人体检不合格
  const reject = clamp(0.42 - S.a.health / 200, 0.05, 0.38);
  if (RNG() < reject){ S.flags.f4 = true; important.push(`🩺 你接到了征兵体检通知，但体检没通过，被列为 4-F（不适合服役）。（当时大约每三个人里就有一个体检不合格。）`); return; }
  const P = di.P, Y = S.year;
  const guardP = P.key === 'vietnam' ? clamp(0.15 + S.a.net / 200 + (S.bg === 'rich' ? 0.25 : 0) + (S.edu >= 3 ? 0.1 : 0), 0.1, 0.8) : 0;
  const coP = (S.dating.ch.church ? 0.6 : Y >= 1970 ? 0.4 : 0.15) * (P.key === 'ww2' ? 0.5 : 1);
  pushCard({ type:'draft', war:P.war, key:P.key, label:P.label, navy: !(P.key === 'ww2' && Y >= 1943), guardP, coP });
  important.push(`✉️ 你接到了入伍通知书（${P.label}）。`);
  lessons.push('征兵');
}
function serviceQuarters(branch, key){
  if (branch === 'guard') return 2;
  if (key === 'ww2' || (key === 'pre' && S.year >= 1941)) return Math.max(qi(1946, 1) - nowQ(), 6);
  return branch === 'navy' ? 16 : 8;
}
function enlist(card, choice){
  let b = choice, note = '';
  if (b === 'guard' && RNG() >= card.guardP){ b = 'army'; note = '国民警卫队的名额排满了，你还是进了陆军。'; }
  if (b === 'co' && RNG() >= card.coP){ b = 'army'; note = '征兵委员会驳回了你的良心拒服兵役申请，你还是进了陆军。'; }
  if (b === 'army' && card.key === 'ww2' && RNG() < 0.2) { b = 'navy'; note += '你被分配到了海军。'; }
  const n = serviceQuarters(b, card.key);
  S.mil = { branch:b, war:card.war, key:card.key, from:nowQ(), until:nowQ() + n };
  if (S.job){ S.job.suspended = true; }
  if (S.school && S.school.active){ S.cv.push({ t:'edu', key:S.school.key, major:S.school.major, field:S.school.field, y0:S.school.y0, q0:S.school.q0, y1:S.year, q1:S.q, dropped:true }); S.school = null; if (S.stu && !S.stu.repaying) S.stu.repaying = true; }
  else if (S.school){ S.school = null; }
  S.apps = [];
  S.cv.push({ t:'mil', branch:b, war:card.war, y0:S.year, q0:S.q, y1:null });
  addMark('war', b === 'co' ? '开始替代服务' : `加入${BRANCH[b].name}`);
  if (S.dating.rel) S.dating.rel.close -= 5;
  fitTime();
  return `${note}${note ? ' ' : ''}你${b === 'co' ? '开始了两年的替代服务（在医院、林场等地方工作）' : `加入了${BRANCH[b].name}`}，服役约 ${n >= 8 ? (n / 4).toFixed(n % 4 ? 1 : 0) + ' 年' : n * 3 + ' 个月'}。${S.job ? '按法律，退伍后你可以回到原来的工作岗位。' : ''}`;
}
function milPayAnnual(){
  if (!S.mil) return 0;
  const W = D[S.year].wage;
  if (S.mil.branch === 'co') return S.mil.key === 'ww2' ? 0 : 0.5 * W;      // 二战的"民间公共服务"没有工资
  return W * (0.28 + (S.married ? 0.2 : 0) + 0.05 * kidsHome().length);     // 军饷 + 家属津贴
}
function warOn(){ return warRisk(S.year, S.q) > 0.0002; }
function milQuarter(important, notes, lessons){
  const m = S.mil; if (!m) return;
  const r = warRisk(S.year, S.q) * BRANCH[m.branch].risk;
  if (RNG() < r){ S.dead = { cause:'war', war:m.war, y:S.year, q:S.q, age:S.age }; addMark('death', '在战争中阵亡'); return; }
  if (RNG() < 2 * r){
    addA('health', -25); addA('mood', -15); S.flags.purple = S.year;
    important.push(`🎖️ 你在战斗中负伤，获得了紫心勋章。伤好以后身体大不如前（健康 −25）。`);
  }
}
function discharge(important){
  const m = S.mil, war = m.war;
  S.mil = null;
  S.flags.vet = { war, y:S.year, branch:m.branch };
  if (typeof milPilotRoll === 'function' && milPilotRoll(m, important)) S.flags.vet.pilot = true;   // 军队飞行员（careers.js）
  const e = [...S.cv].reverse().find(c => c.t === 'mil' && c.y1 == null); if (e){ e.y1 = S.year; e.q1 = S.q; }
  if (S.job && S.job.suspended){ S.job.suspended = false; S.job.since = Math.min(S.job.since, nowQ()); }
  if (m.branch === 'co'){ addA('rep', S.year < 1970 ? -8 : -4); }
  else if (war === 'ww2'){ addA('rep', 5); addA('net', 4); }
  else if (war === 'korea'){ addA('rep', 3); addA('net', 3); }
  else if (war === 'vietnam'){ addA('mood', -5); addA('net', 2); }
  else addA('net', 2);
  const gi = giInfo();
  important.push(`🎖️ 你退伍了${S.job ? '，回到了原来的工作岗位' : ''}。${gi ? `按${gi.name}，你读书时${gi.tuition ? '学费由政府付，' : ''}每年还能领约 ${money(gi.stipend * D[S.year].wage)} 的津贴。` : ''}${vaLoan() ? '买自住房可以用退伍军人（VA）贷款，不用首付。' : ''}`);
  fitTime();
}
function giInfo(){
  const v = S.flags.vet; if (!v || v.branch === 'co') return null;
  if (v.war === 'ww2' && S.year <= 1956) return { name:'1944 年《退伍军人权利法》（GI Bill）', tuition:true, stipend:0.35 };
  if (v.war === 'korea' && S.year <= 1965) return { name:'1952 年朝鲜战争退伍军人法', tuition:true, stipend:0.15 };
  if (S.year >= 1966 && (v.war === 'vietnam' || v.y >= 1955)) return { name:'1966 年退伍军人教育法（"冷战 GI Bill"）', tuition:false, stipend:0.3 };
  return null;
}
function vaLoan(){
  const v = S.flags.vet; if (!v || v.branch === 'co') return false;
  return (v.war === 'ww2' && S.year >= 1944) || (v.war === 'korea' && S.year >= 1952) || S.year >= 1966;
}

// ═════════ 每季的家庭收支（季度结算时调用） ═════════
function familyPre(){
  const Y = S.year, W = D[Y].wage;
  const f = { milPay:0, gi:0, alimonyIn:0, alimonyOut:0, supportIn:0, supportOut:0, care:0, help:0, enrich:0, comp:0, date:0, circle:0, mgrFee:0 };
  if (S.mil) f.milPay = milPayAnnual() / 4;
  const gi = giInfo(); if (gi && S.school && S.school.active) f.gi = gi.stipend * W / 4;
  if (S.ex){
    if (S.ex.alimony && Y <= S.ex.aUntil){ if (S.ex.alimony > 0) f.alimonyIn = S.ex.alimony / 4; else f.alimonyOut = -S.ex.alimony / 4; }
    const kidsLeft = S.ex.kids.map(id => S.kids.find(k => k.id === id)).filter(k => k && k.alive && kidAge(k) < 18).length;
    if (S.ex.support && kidsLeft){ if (S.ex.support > 0) f.supportIn = S.ex.support / 4; else f.supportOut = -S.ex.support / 4; }
  }
  const hc = hireCosts(); f.care = hc.kids / 4; f.help = hc.house / 4;
  f.enrich = enrichCost() / 4;
  if (S.married && S.spouse) f.comp = Math.max(0, S.spouse.pay || 0);
  if (S.dating.rel && !S.married) f.date = W * 0.015 * (S.gender === 'F' && Y < 1975 ? 0.2 : 1);
  f.circle = circleFees() / 4;
  // 理财顾问、智能投顾的管理费已经扣在合同的固定部分 b 里（mgrTerms），不再从现金里另付
  f.inc = f.gi + f.alimonyIn + f.supportIn;
  f.cost = f.alimonyOut + f.supportOut + f.care + f.help + f.enrich + f.comp + f.date + f.circle + f.mgrFee;
  return f;
}
// 季度结算后：恋爱、配偶、生育、孩子、征兵、服役
function familyPost(M, notes, important, lessons){
  if (S.dead) return;
  meetQuarter(important, notes);
  relQuarter(important, notes);
  spouseQuarter(M, important, notes, lessons);
  fertQuarter(important, notes, lessons);
  if (S.dead) return;
  kidsQuarter(important, notes, lessons);
  draftQuarter(important, notes, lessons);
  milQuarter(important, notes, lessons);
  if (S.dead) return;
  // 单身的社会压力（1965 年以前）
  if (!S.married && S.year < 1965){
    if (S.gender === 'F' && S.age >= 25) addA('mood', -0.8);
    else if (S.gender === 'M' && S.age >= 30) addA('mood', -0.4);
  }
  // 做家务、带孩子会让你更会持家
  const hh = houseworkHours() + careHours();
  if (hh >= 5) addA('home', 0.02 * hh * room(S.sk.home || 0));
  if (S.dating.ch.club) addA('net', 0.4 * room(S.a.net));
  if (S.dating.ch.church) addA('net', 0.15 * room(S.a.net));
}
// 季初：退伍、抽签、继承人
function familyBegin(important){
  if (S.mil && nowQ() >= S.mil.until) discharge(important);
  lotteryCheck(important);
  const h = heirKid(); S.family.heirId = h ? h.id : null;
}

// ═════════ 决定卡（求婚、婚礼、取名、产后、入伍） ═════════
function cardInfo(c){
  const r = S.dating.rel;
  switch (c.type){
    case 'proposal': return { icon:'💍', title:`${r ? r.c.name : '他'}向你求婚了`, opts:[['yes', '答应'], ['no', '拒绝（你们会分手）']] };
    case 'wedding': {
      const sh = weddingShare();
      return { icon:'💒', title:`和${r ? r.c.name : '对方'}的婚礼`, share:sh,
        opts: Object.keys(WED_STYLES).map(k => [k, `${WED_STYLES[k].name}：总共约 ${money(weddingCost(k))}，你出 ${money(weddingCost(k) * sh)}`, WED_STYLES[k].desc]) };
    }
    case 'name': { const k = S.kids.find(x => x.id === c.kidId); return { icon:'👶', title:`给${k && k.gender === 'F' ? '女儿' : '儿子'}取个名字`, opts: c.opts.map(n => [n, n]) }; }
    case 'postpartum': return { icon:'🍼', title:'孩子出生了，你的工作怎么办？', opts: [
      ['back', '休完产假回去全职上班', S.family.roles.kids === 'me' ? '注意：育儿目前是"我做"，全职上班会非常累。可以在家庭分工里交给伴侣或请人' : ''],
      ...(S.job && !['doctor','lawyer','finance','manager'].includes(S.job.key) ? [['part', '改成兼职（每周 20 小时，收入约原来的 45%，不参加晋升）']] : []),
      ['quit', '辞职，在家带孩子'] ] };
    case 'draft': {
      const o = [['army', `应召入伍：${BRANCH.army.name}（约 2 年${c.key === 'ww2' ? '，二战期间要服役到战争结束后半年' : ''}）`]];
      if (c.navy && c.key !== 'ww2') o.push(['navy', '主动报名海军或空军（服役 4 年，但上前线的危险小得多）', '✈️ 数理、健康 55 以上、读过大学（二战/朝鲜战争时高中毕业也行）的人，约四分之一会被选去学飞行，退伍后可以去航空公司当飞行员']);
      if (c.guardP > 0) o.push(['guard', `设法加入国民警卫队（6 年兼职，几乎不会被派往越南；名额紧张，成功率约 ${Math.round(c.guardP * 100)}%）`]);
      o.push(['co', `申请"良心拒服兵役"（${c.key === 'ww2' ? '在"民间公共服务"营地无偿劳动' : '在医院等地替代服务 2 年'}；批准率约 ${Math.round(c.coP * 100)}%，没批准就要入伍）`]);
      return { icon:'✉️', title:`入伍通知书：${c.label}`, opts:o };
    }
    case 'elite': if (typeof eliteCardInfo === 'function') return eliteCardInfo(c); break;   // 豪门与人脉（elite.js）
  }
  return { icon:'❓', title:'', opts:[] };
}
function decide(id, key){
  const c = S.pending.find(x => x.id === id); if (!c) return { ok:false, msg:'这件事已经处理过了' };
  S.pending = S.pending.filter(x => x !== c);
  switch (c.type){
    case 'proposal':
      if (key === 'yes'){ pushCard({ type:'wedding' }); return { ok:true, msg:'你答应了！💍 接下来商量婚礼。', chain:true }; }
      return breakUp();
    case 'wedding': return { ok:true, msg: wedding(key) };
    case 'name': { const k = S.kids.find(x => x.id === c.kidId); if (k) k.name = key; return { ok:true, msg:`${key}，欢迎来到这个世界。` }; }
    case 'postpartum':
      if (key === 'part' && S.job){ S.job.partTime = true; fitTime(); return { ok:true, msg:'你改成了兼职。' }; }
      if (key === 'quit' && S.job){ loseJob('quit'); fitTime(); return { ok:true, msg:'你辞去了工作，在家带孩子。' }; }
      return { ok:true, msg:'你回去上班了。' };
    case 'draft': return { ok:true, msg: enlist(c, key) };
    case 'elite': return { ok:true, msg: typeof eliteDecide === 'function' ? eliteDecide(c, key) : '' };
  }
  return { ok:false, msg:'未知' };
}

// ═════════ 兼职 ═════════
function canPartTime(){ return S.job && !S.job.suspended && !['doctor','lawyer','finance','manager'].includes(S.job.key); }
function togglePartTime(){
  if (!canPartTime()) return { ok:false, msg:'这份工作不能改兼职' };
  if (S.school && S.school.active && PROGRAMS[S.school.key].ft) return { ok:false, msg:'你在读全日制学位，只能兼职' };
  if (!spend(ECOST.family)) return { ok:false, msg:'精力不够了' };
  S.job.partTime = !S.job.partTime; fitTime();
  return { ok:true, msg: S.job.partTime ? '你改成了兼职：每周 20 小时，收入约原来的 45%，不参加晋升' : '你恢复了全职' };
}

// ═════════ 去世与家族托管 ═════════
function groupInsurance(d){
  if (d.cause === 'war') return 10000;                             // 国民服役人寿保险（二战）/ 军人团体人寿保险：$10,000
  return S.year >= 1950 && S.lastWage > 0 ? S.lastWage : 0;       // 单位的团体人寿保险：约一年工资
}
function lifeInsurance(){
  const d = S.dead; if (!d) return 0;
  return groupInsurance(d) + (typeof privateInsPay === 'function' ? privateInsPay(d) : 0);   // 再加上自己买的定期寿险（life.js）
}
function insuranceWhy(d){
  const g = groupInsurance(d), p = typeof privateInsPay === 'function' ? privateInsPay(d) : 0, parts = [];
  if (g > 0) parts.push(d.cause === 'war' ? `军人人寿保险 ${money(g)}` : `单位的团体寿险 ${money(g)}`);
  if (p > 0) parts.push(`自己买的定期寿险 ${money(p)}`);
  return parts.join(' + ') + (d.cause === 'war' && S.ins ? '；你自己买的寿险有"战争条款"，阵亡不赔' : '');
}
function trustQuarter(log){
  const Y = S.year, Q = S.q, M = QM(Y, Q), W = D[Y].wage, sp = S.married && S.spouse;
  const kids = kidsHome();
  let inc = 0;
  if (sp){ if (sp.work === 'home' && kids.length && RNG() < 0.15){ sp.work = 'full'; if (!sp.occ) sp.occ = { key: drawOcc(sp.gender, sp.edu), level:0, pf:0.95 }; } inc += spouseIncomeAnnual() / 4; }
  if (Y >= 1940 && kids.length) inc += 0.2 * W / 4;                // 社会保障的遗属福利（1939 年修正案）
  let rentIn = 0, mort = 0, upkeep = 0;
  S.props.forEach(p => {
    if (p.kind === 'home') upkeep += p.value * 0.01 / 4; else rentIn += p.value * (rentYield(Y) - 2) / 100 / 4 * (1 - Math.min(0.6, M.un / 100 * 1.5));
    const m = p.mort; if (!m) return;
    const r4 = m.rate / 4, it = m.bal * r4;
    if (m.type === 'amort'){ const pay = Math.min(annuity(m.bal, r4, m.n), m.bal + it); mort += pay; m.bal += it - pay; m.n--; if (m.bal < 1) p.mort = null; }
    else mort += it;
  });
  const eq = (sp ? 1 : 0.5) + 0.3 * kids.length;
  const living = Math.max(0.42 * W * eq, inc * 4 * 0.85) / 4 * (hasHome() ? 0.85 : 1);
  S.cash += inc + rentIn - living - enrichCost() / 4 - mort - upkeep - S.debt * debtRate(Y) / 4;
  if (S.savings > 0 && BANK_FAIL[Y] && RNG() < BANK_FAIL[Y] / 4){ const loss = S.savings * 0.35; S.savings -= loss; log.push(`${Y} 年${SEASON[Q]}：🏚️ 存钱的银行倒闭了，损失 ${money(loss)}。`); }
  const nwR0 = netWorth();
  S.savings *= 1 + savingsRate(Y) / 400; S.mmf *= 1 + M.rf / 100; S.bonds *= 1 + M.bond / 100; S.stocks *= 1 + M.stk / 100;
  S.props.forEach(p => p.value *= 1 + M.house / 100); S.housePx *= 1 + M.house / 100;
  if (typeof invQuarter === 'function'){ const ti = []; invQuarter(M, [], ti, []); ti.forEach(m => log.push(`${Y} 年${SEASON[Q]}：${m}`)); }
  const mkt = netWorth() - nwR0 + rentIn;
  if (S.cash < 0){ const need = -S.cash; S.cash = 0; takeAssets(need); }
  else if (S.cash > 0.5 * W){ S.savings += S.cash - 0.5 * W; S.cash = 0.5 * W; }
  if (S.debt > 0 && S.savings > 0){ const x = Math.min(S.debt, S.savings); S.debt -= x; S.savings -= x; }
  const imp = [], les = [];
  if (sp) spouseInheritOnly(imp);
  kidsQuarter(imp, [], les);
  imp.forEach(m => log.push(`${Y} 年${SEASON[Q]}：${m}`));
  S.cpiIdx *= 1 + M.cpi / 100; S.spIdx *= 1 + M.stk / 100;
  const nw = netWorth(); S.hist.push({ t: Y + Q / 4, sp:S.spIdx, nw, real: nw / S.cpiIdx, g: Math.round(mkt), c: compSnap(), gn: S.gen, trust: 1, ...histK() });
  if (Q === 4){ S.year++; S.q = 1; } else S.q++;
}
function spouseInheritOnly(important){
  const sp = S.spouse;
  if (sp && sp.inherit && !sp.inherit.done && S.year >= sp.inherit.y){
    sp.inherit.done = true; const amt = sp.inherit.mult * D[S.year].wage; S.cash += amt;
    important.push(`🕯️ ${sp.name}的父母去世了，留下 ${money(amt)} 的遗产。`);
  }
}
function runTrust(){
  const log = [], nw0 = netWorth(), y0 = S.year, q0 = S.q;
  if (S.job) closeJobCV('death');
  S.job = null; S.school = null; S.mil = null; S.apps = []; S.dating.rel = null; S.dating.pool = [];
  if (S.loan > 0){ const x = Math.min(S.loan, S.stocks); S.stocks -= x; S.loan -= x; if (S.loan > 0){ S.debt += S.loan; S.loan = 0; } }
  const ins = lifeInsurance();
  if (ins > 0){ S.cash += ins; log.push(`💵 人寿保险赔付 ${money(ins)}（${insuranceWhy(S.dead)}）。`); }
  S.family.preg = null; S.pending = [];
  // 家产托管到继承人 18 岁那年夏天；托管期间继承人如果夭折，就改由下一个孩子继承
  let n = 0;
  for (;;){
    const h = heirKid();
    if (!h || S.year > END_YEAR || (S.q === 3 && h.born + 18 <= S.year) || n >= 400) break;
    trustQuarter(log); n++;
    S.family.heirId = heirKid() ? heirKid().id : null;
  }
  return { log, nw0, y0, q0, n, ins, heir: heirKid() };
}

// ═════════ 交棒 ═════════
// 继承人（你选定的孩子，默认是最大的）18 岁那年的夏天（高中毕业）接班；没有孩子的话，65 岁时交给侄子或侄女
function handoverDue(){
  if (S.year > END_YEAR || S.dead) return null;
  const h = heirKid();
  if (h && S.q === 3 && h.born + 18 <= S.year) return { kid:h };
  if (!h && S.age >= 65 && S.q === 1) return { kin:true };
  if (S.age >= 85 && S.q === 1) return h && h.born + 18 <= S.year ? { kid:h } : { kin:true };
  return null;
}
function heirInfo(split = 'heir'){
  const nw = netWorth(), n = Math.max(1, liveKids().length);
  // 联邦遗产税：v2 按逐年的起征点和累进税率表算，做过遗产规划的少交一些、藏在瑞士的钱不在账上（elite.js）；没有的话用经典版的简化算法
  const tax = typeof estateTaxDue === 'function' ? estateTaxDue(nw) : estateTax(S.year, Math.max(0, nw));
  const share = n > 1 ? (split === 'equal' ? 1 / n : Math.max(0.5, 1 - 0.1 * (n - 1))) : 1;
  const left = Math.max(0, nw - tax) * share, real = left / S.cpiIdx;
  const bg = real > 20000 ? 'rich' : real > 3000 ? 'mid' : 'work';
  return { nw, tax, n, share, left, real, bg };
}
// 换继承人：更小的孩子接班，大的孩子离开家
function passOver(kidId, nextId){
  const k = S.kids.find(x => x.id === kidId), nx = S.kids.find(x => x.id === nextId && x.alive && !x.left && x.born + 18 > S.year);
  if (!k || !nx) return { ok:false, msg:'不能这样换' };
  k.left = true; S.family.heirId = nx.id;
  return { ok:true, msg:`${k.name}离开家去闯自己的路；${nx.name}成为继承人（${nx.born + 18} 年夏天接班）。` };
}
function doHandover(o){
  const Y = S.year, kid = o.kidId != null ? S.kids.find(k => k.id === o.kidId) : null;
  const h = heirInfo(o.split);
  if (S.job) closeJobCV('handover');
  S.genLog.push({ label:genLabel(S.gen), name:S.name, gender:S.gender, born:S.born, from:S.genFrom, to:Y, start:S.genStart, end:h.nw, tax:h.tax, share:h.share,
                  edu:S.edu, creds:[...S.creds], title: S.dead ? deathTitle(S.dead) : curTitle(), married:S.married || !!S.widowed,
                  spouse:S.spouse && S.spouse.name, kids:liveKids().length, divorces:S.divorces || 0, vet:S.flags.vet ? (S.flags.vet.war || 'peace') : null, a:{ ...S.a }, died:S.dead ? S.dead.cause : null,
                  cv: S.cv.map(c => ({ ...c })) });
  if (h.tax > 0) payFrom(S, h.tax);
  if (S.stu) S.stu = null;
  if (S.loan > 0){ const x = Math.min(S.loan, S.stocks); S.stocks -= x; S.loan -= x; if (S.loan > 0){ S.debt += S.loan; S.loan = 0; } }
  if (S.cash < 0){ S.debt -= S.cash; S.cash = 0; }
  const short = netWorth(); if (short < 0) S.debt = Math.max(0, S.debt + short);
  if (h.share < 1) takeAssets(Math.max(0, netWorth()) * (1 - h.share));
  delete S.flags.bankrupt;
  const parentInnate = S.innate, parentA = { ...S.a };
  // 分完以后，按留给继承人的家产（换算成 1925 年美元）决定出身
  const real = Math.max(0, netWorth()) / S.cpiIdx, bg = real > 20000 ? 'rich' : real > 3000 ? 'mid' : 'work';
  let p, hs;
  if (kid){
    hs = RNG() < kidHSProb(kid);
    p = { gender:kid.gender, name:kid.name, bg, innate:kid.innate, born:kid.born, gen:S.gen + 1, heir:true, kidA:kidAdult(kid, true), hs,
          home: clamp(homeSkill0(kid.gender, Y) + (kidEnv(kid) - 50) * 0.2, 1, 80), parentFin:parentA.fin };
  } else {
    hs = RNG() < kinHSProb(Y - 18, bg);
    p = { gender:o.kin.gender, name:o.kin.name, bg, innate:rollInnate(parentInnate), born:Y - 18, gen:S.gen + 1, heir:true, kin:true, hs, parentFin:parentA.fin };
  }
  makePerson(S, p);
  if (typeof dealHandover === 'function') dealHandover();                 // 组织是个人的，不跟着传给下一代
  if (typeof eliteHandover === 'function') eliteHandover(kid);            // 世交、基金会、名人录留下；董事会、信托等清掉（elite.js）
  S.genStart = netWorth(); S.genFrom = Y;
  if (h.nw > 0) propK(Math.max(0, S.genStart) / h.nw);
  for (const f of ['residencyDone','vet','f4','lottery','clubPaid','purple','grief','timeSet','overdrawn']) delete S.flags[f];
  return { ...h, kid, hs };
}

// ═════════ 旧存档升级（第一阶段的存档） ═════════
function migrateSave(st){
  if (!st) return st;
  st.kids = st.kids || []; st.pending = st.pending || []; st.oneoff = st.oneoff || [];
  st.dating = st.dating || newDating();
  st.family = st.family || newFamily();
  st.time = st.time || {}; if (st.time.tutor == null) st.time.tutor = 0;
  st.sk = st.sk || {}; if (st.sk.home == null) st.sk.home = Math.round(homeSkill0(st.gender, st.year));
  if (st.genFrom == null) st.genFrom = GENS2[st.gen] ? GENS2[st.gen].from : st.year;
  if (st.married && st.spouse && !st.spouse.occ){
    // 第一阶段的配偶只有名字：按当年的情况补全
    const prev = S; S = st;
    const c = makeCandidate('family');
    S = prev;
    const old = st.spouse;
    c.name = old.name; c.age = Math.max(18, st.age + (c.gender === 'F' ? -2 : 2)); c.born = st.year - c.age; c.know = 1;
    if (c.work === 'student') c.work = 'full';
    if (c.gender === 'F' && st.year < 1942) c.work = 'home';
    const sp = { ...c, since: old.since || st.year, sinceQi: qi(old.since || st.year, 1), sat:70, pay:0, gapQ:0, unempQ:0, lastWage:0, savings:0,
      nwAtMarriage:0, cpiAtMarriage:1, innate:{ math:c.math, looks:c.looks, body:c.health }, panicUntil:0,
      inherit:{ y: c.born + 55, mult: c.family.mult, done:false } };
    delete sp.ns; delete sp.metQ;
    st.spouse = sp;
    st.family.roles = { house: st.gender === 'F' ? 'me' : 'spouse', kids: st.gender === 'F' ? 'me' : 'spouse', money:'me' };
  }
  if (typeof ensureLife === 'function') ensureLife(st);
  if (typeof ensureInv === 'function') ensureInv(st);                   // 第四阶段：个股、REITs、比特币
  if (typeof ensureDeals === 'function') ensureDeals(st);               // 第六阶段：圈子、工会、私人投资
  return st;
}
