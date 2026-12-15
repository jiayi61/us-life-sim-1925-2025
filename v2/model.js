// ═══════════════════════════════════════════════════════════════
// v2 模型：季度数据接口 · 能力 · 教育 · 职业 · 求职概率
// 依赖：../data.js（年度数据 D、各种年度规则函数）、qdata.js（季度真实数据）
// ═══════════════════════════════════════════════════════════════

// —— 小工具
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
// 分段线性插值（两端外推为端点值）；tb = [[x, v], ...] 按 x 升序
function tbl(tb, x){
  if (typeof tb === 'number') return tb;
  if (typeof tb === 'function') return tb(x);
  if (x <= tb[0][0]) return tb[0][1];
  for (let i = 0; i < tb.length - 1; i++){
    const [a, va] = tb[i], [b, vb] = tb[i + 1];
    if (x <= b) return va + (vb - va) * (x - a) / (b - a);
  }
  return tb[tb.length - 1][1];
}
// 标准正态分布：Φ 与 Φ⁻¹
function Phi(z){
  const t = 1 / (1 + 0.3275911 * Math.abs(z) / Math.SQRT2);
  const e = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-z * z / 2);
  return z >= 0 ? (1 + e) / 2 : (1 - e) / 2;
}
function PhiInv(p){
  p = clamp(p, 1e-6, 1 - 1e-6);
  const a = [-3.969683028665376e+01, 2.209460984245205e+02, -2.759285104469687e+02, 1.383577518672690e+02, -3.066479806614716e+01, 2.506628277459239e+00];
  const b = [-5.447609879822406e+01, 1.615858368580409e+02, -1.556989798598866e+02, 6.680131188771972e+01, -1.328068155288572e+01];
  const c = [-7.784894002430293e-03, -3.223964580411365e-01, -2.400758277161838e+00, -2.549732539343734e+00, 4.374664141464968e+00, 2.938163982698783e+00];
  const d = [7.784695709041462e-03, 3.224671290700398e-01, 2.445134137142996e+00, 3.754408661907416e+00];
  const lo = 0.02425;
  if (p < lo){ const q = Math.sqrt(-2 * Math.log(p)); return (((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5]) / ((((d[0]*q+d[1])*q+d[2])*q+d[3])*q+1); }
  if (p > 1 - lo){ const q = Math.sqrt(-2 * Math.log(1 - p)); return -(((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5]) / ((((d[0]*q+d[1])*q+d[2])*q+d[3])*q+1); }
  const q = p - 0.5, r = q * q;
  return (((((a[0]*r+a[1])*r+a[2])*r+a[3])*r+a[4])*r+a[5]) * q / (((((b[0]*r+b[1])*r+b[2])*r+b[3])*r+b[4])*r+1);
}
let RNG = Math.random;                       // 测试时可以替换成固定种子的随机数
function randn(){ let u = 0, v = 0; while (!u) u = RNG(); while (!v) v = RNG(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
const pick = arr => arr[Math.floor(RNG() * arr.length)];

// ═════════ 季度数据 ═════════
const QN = (END_YEAR - START_YEAR + 1) * 4;
const qi = (y, q) => (y - START_YEAR) * 4 + (q - 1);
const SEASON = ['', '冬', '春', '夏', '秋'];
const SEASON_ICON = ['', '❄️', '🌸', '☀️', '🍂'];
const QMONTH = ['', '1–3 月', '4–6 月', '7–9 月', '10–12 月'];
const qLabel = (y, q) => `${y} 年${SEASON[q]}（${QMONTH[q]}）`;

// 几次著名的"月中暴跌"：只看月末价格会漏掉，这里按收盘价补上季度内最低点（%）
const DD_OVERRIDE = {
  [qi(1926,1)]: -13,     // 1926 年 3 月的急跌（道指从年初约 157 点跌到 135 点）
  [qi(1929,4)]: -40,     // 1929 年 11 月 13 日的低点
  [qi(1987,4)]: -30.4,   // 黑色星期一（10/19）及 12 月 4 日低点
  [qi(2008,4)]: -35.5,   // 2008 年 11 月 20 日
  [qi(2009,1)]: -25.1,   // 2009 年 3 月 9 日
  [qi(2020,1)]: -30.7,   // 2020 年 3 月 23 日
  [qi(2025,2)]: -11.2,   // 2025 年 4 月 8 日
};
// 1925 年和 1926 年上半年没有月度数据：1925 年按年度回报平均拆分；1926 年第 1 季度按道指的跌幅近似
const EARLY_STK = (() => {
  const r25 = Math.pow(1 + D[1925].sp / 100, 1 / 4) - 1;
  const h2 = (1 + QSTK[qi(1926,3)] / 100) * (1 + QSTK[qi(1926,4)] / 100);
  const q1 = -0.08, q2 = (1 + D[1926].sp / 100) / h2 / (1 + q1) - 1;
  return { [qi(1925,1)]: r25, [qi(1925,2)]: r25, [qi(1925,3)]: r25, [qi(1925,4)]: r25, [qi(1926,1)]: q1, [qi(1926,2)]: q2 };
})();

function unempQ(y, q){
  const v = QUN[qi(y, q)];
  if (v != null) return v;
  // 1948 年以前只有年度数据：以年中为锚点线性插值
  const t = y + (q - 0.5) / 4;
  const a = Math.floor(t - 0.5), w = t - 0.5 - a;
  const ua = (D[a] || D[y]).unemp, ub = (D[a + 1] || D[y]).unemp;
  return ua * (1 - w) + ub * w;
}
// 真实的季末金价：伦敦金银市场协会（LBMA）下午定盘价，取每季度最后一个交易日（美元/盎司）
// 1971 年以前美元与黄金挂钩，用官方价；之后每季季初价 = 上一季季末的真实收盘价
const GOLD_QE = {1970:[35.3,35.49,36.4,37.38],1971:[38.88,40.1,42.6,43.63],1972:[48.38,64.65,64.2,64.9],1973:[90,123.25,100,112.25],
  1974:[173,144.25,151.25,186.5],1975:[177.25,166.25,141.25,140.25],1976:[129.6,123.8,116,134.5],1977:[148.9,143,154.05,164.95],
  1978:[181.6,183.05,217.1,226],1979:[240.1,277.5,397.25,512],1980:[494.5,653.5,666.75,589.75],1981:[513.75,426,428.75,397.5],
  1982:[320,317.5,397,456.9],1983:[414.75,416,405,382.4],1984:[388.5,373.05,343.75,308.3],1985:[329.25,317.75,325.75,326.8],
  1986:[344,346.75,423.2,388.75],1987:[421,447.3,459.5,484.1],1988:[456.95,436.55,396.7,410.25],1989:[383.2,373,366.5,398.6],
  1990:[368.5,352.2,408.4,386.2],1991:[355.65,368.35,354.9,353.15],1992:[341.7,343.4,349,332.9],1993:[337.8,378.45,355.5,391.75],
  1994:[389.2,388.25,394.85,383.25],1995:[392,387.05,384,387],1996:[396.35,382,379,369.25],1997:[348.15,334.55,332.1,290.2],
  1998:[301,296.3,293.85,287.8],1999:[279.45,261,299,290.25],2000:[276.75,288.15,273.65,274.45],2001:[257.7,270.6,293.1,276.5],
  2002:[301.4,318.5,323.7,347.2],2003:[334.85,346,388,416.25],2004:[423.7,395.8,415.65,435.6],2005:[427.5,437.1,473.25,513],
  2006:[582,613.5,599.25,632],2007:[661.75,650.5,743,833.75],2008:[933.5,930.25,884.5,869.75],2009:[916.5,934.5,995.75,1087.5],
  2010:[1115.5,1244,1307,1405.5],2011:[1439,1505.5,1620,1531],2012:[1662.5,1598.5,1776,1657.5],2013:[1598.25,1192,1326.5,1204.5],
  2014:[1291.75,1315,1216.5,1206],2015:[1187,1171,1114,1060],2016:[1237,1320.75,1322.5,1145.9],2017:[1244.85,1242.25,1283.1,1291],
  2018:[1323.85,1250.45,1187.25,1279],2019:[1295.4,1409,1485.3,1514.75],2020:[1608.95,1768.1,1886.9,1887.6],2021:[1691.05,1763.15,1742.8,1805.85],
  2022:[1942.15,1817,1671.75,1813.75],2023:[1979.7,1912.25,1870.5,2078.4],2024:[2214.35,2330.9,2629.95,2609.1],2025:[3115.1,3287.45,3825.3,4367.8]};
const GOLD_LAST = 2025;
// 季度内的著名极端行情（只看季末价格看不到的部分）
const GOLD_NOTE = {
  [qi(1980,1)]: '1 月 21 日金价一度冲到 $850 的纪录（这个名义高点保持了将近 28 年），季末已跌回 $494.50',
  [qi(2011,3)]: '9 月初金价一度冲到约 $1,900 的纪录，月底就跌回 $1,620',
  [qi(2013,2)]: '4 月 12 日和 15 日两天金价暴跌约 $200，是三十年来最大的两日跌幅',
  [qi(2020,3)]: '8 月初金价冲到约 $2,067 的新纪录，之后回落',
};
function goldQ(y, q){                     // 季初金价
  if (y < 1934 || (y === 1934 && q === 1)) return 20.67;
  if (y < 1971) return 35;
  let [py, pq] = q === 1 ? [y - 1, 4] : [y, q - 1];
  if (py > GOLD_LAST) [py, pq] = [GOLD_LAST, 4];
  return GOLD_QE[py][pq - 1];
}
// 某个季度的全部市场数据（百分比）
function QM(y, q){
  const i = qi(y, q), d = D[y];
  const stk = QSTK[i] != null ? QSTK[i] : EARLY_STK[i] * 100;
  let dd = DD_OVERRIDE[i] ?? (QDD[i] != null ? QDD[i] : Math.min(0, stk) - 3);
  const rf = QRF[i] != null ? QRF[i] : d.bill / 4;
  const ny = q === 4 ? y + 1 : y, nq = q === 4 ? 1 : q + 1;
  return {
    y, q, stk, dd, rf,
    cpi: QCPI[i],
    un: unempQ(y, q),
    bond: (Math.pow(1 + d.bond / 100, 1 / 4) - 1) * 100,
    house: (Math.pow(1 + d.house / 100, 1 / 4) - 1) * 100,
    gold0: goldQ(y, q), gold1: goldQ(ny, nq), goldNote: GOLD_NOTE[i],
    estStk: QSTK[i] == null,            // 是否为年度拆分的近似值
  };
}
// 上一个季度
function prevQ(y, q){ return q === 1 ? [y - 1, 4] : [y, q - 1]; }

// 股票交易佣金（近似）：1975 年 5 月 1 日以前是固定佣金制；之后折扣券商、网上交易，2019 年起零佣金
function commission(y, q){
  const t = y + (q - 1) / 4;
  return t < 1975.25 ? 0.015 : t < 1990 ? 0.008 : t < 2000 ? 0.004 : t < 2019.75 ? 0.001 : 0;
}

// ═════════ 能力属性 ═════════
// 0–100 = 你在同年代、同龄人中的百分位（专业技能：0 外行，50 有几年经验的普通从业者，80+ 行业高手）
const ATTRS = {
  math:   { name:'数理', icon:'🧮', desc:'计算、逻辑、分析能力。工程、编程、金融、会计都看重它。' },
  comm:   { name:'沟通', icon:'🗣️', desc:'表达、说服、写作。面试发挥稳不稳主要看它；销售、管理、法律尤其重要。' },
  create: { name:'创造力', icon:'💡', desc:'想出新点子的能力。编程、工程看重它。' },
  lead:   { name:'领导力', icon:'👔', desc:'组织和带领他人的能力。决定你能不能升到管理岗位。' },
  fin:    { name:'财商', icon:'💰', desc:'理解利率、风险、复利和市场的能力。读懂事件卡的"为什么"、在金融行业工作、专门学习都会提高它。' },
  health: { name:'健康', icon:'❤️', desc:'决定每季度的精力上限。运动提高它；过劳、休息太少和年龄会降低它。' },
  mood:   { name:'精神状态', icon:'😊', desc:'压力和幸福感。休息太少、失业、负债会让它下降；太低会降低学习效率和精力。' },
  looks:  { name:'颜值', icon:'✨', desc:'先天来自父母。外貌在后 10% 左右的人收入低 5–10%，前 30% 左右高约 5%（Hamermesh & Biddle 1994）。花钱提升颜值在第三阶段加入。' },
  net:    { name:'人脉', icon:'🤝', desc:'认识的人的数量和质量。人脉 60 以上求职时会有熟人推荐。社交时间少了会慢慢流失。' },
  rep:    { name:'声誉', icon:'⭐', desc:'业内口碑。来自学历、晋升和工作表现。' },
};
const FIELDS = {
  trade:   { name:'机械/手艺', icon:'🔧' },
  farm:    { name:'农业', icon:'🌾' },
  office:  { name:'商务/文书', icon:'🗂️' },
  teach:   { name:'教育', icon:'🍎' },
  med:     { name:'医疗', icon:'🩺' },
  finance: { name:'金融', icon:'💹' },
  eng:     { name:'工程', icon:'📐' },
  code:    { name:'编程', icon:'💻' },
  law:     { name:'法律', icon:'⚖️' },
};
// 读取某项能力（属性或专业技能）
function av(S, k){ return S.a[k] ?? S.sk[k] ?? 0; }
// 不属于职业方向、但也会随练习增长的技能
const SKILL_EXTRA = { home:{ name:'家务育儿', icon:'🧺' } };
function labelOf(k){ const f = FIELDS[k] || SKILL_EXTRA[k]; return ATTRS[k] ? ATTRS[k].icon + ATTRS[k].name : f ? f.icon + f.name : k; }
// 成长空间：越高越难涨
const room = v => Math.pow(clamp(1 - v / 100, 0, 1), 1.3);

// ═════════ 出身 ═════════
const BACKGROUNDS = {
  work: { name:'工人家庭', icon:'🔧', desc:'父亲在钢铁厂做工。你 14 岁读完 8 年级就进了工厂，已经干了 4 年。',
          edu:0, creds:[], cash:150, savings:0, college:0, home:0.45,
          a:{ math:38, comm:40, fin:25, net:25, rep:40, lead:45 }, sk:{ trade:22 }, job:'worker' },
  mid:  { name:'中产家庭', icon:'🏪', desc:'父亲开了一家五金店。你刚刚高中毕业——1920 年代只有约四分之一的年轻人能读完高中。',
          edu:1, creds:['hs'], cash:400, savings:0, college:0.5, home:0.45,
          a:{ math:52, comm:52, fin:35, net:40, rep:50, lead:50 }, sk:{ office:6 }, job:null },
  rich: { name:'富裕家庭', icon:'🏛️', desc:'父亲是银行董事。你从寄宿制预科学校毕业，家里愿意承担你全部的学费。',
          edu:1, creds:['hs'], cash:500, savings:2500, college:1, home:0.45,
          a:{ math:60, comm:62, fin:48, net:65, rep:62, lead:56 }, sk:{ office:6, finance:6 }, job:null },
};
// 各年代常见名字（社保局出生年份热门名字）
const NAMES = {
  1907: { M:['约翰','威廉','詹姆斯','乔治','查尔斯','罗伯特','约瑟夫','弗兰克','爱德华','托马斯'], F:['玛丽','海伦','玛格丽特','安娜','露丝','伊丽莎白','多萝西','弗朗西丝','米尔德丽德','爱丽丝'] },
  1937: { M:['罗伯特','詹姆斯','约翰','威廉','理查德','查尔斯','唐纳德','托马斯','罗纳德','大卫'], F:['玛丽','芭芭拉','帕特里夏','贝蒂','雪莉','多萝西','琼','卡罗尔','南希','朱迪丝'] },
  1967: { M:['迈克尔','大卫','詹姆斯','约翰','罗伯特','威廉','马克','理查德','托马斯','史蒂文'], F:['丽莎','玛丽','苏珊','凯伦','金伯莉','帕特里夏','唐娜','米歇尔','珍妮弗','黛博拉'] },
  1997: { M:['迈克尔','克里斯托弗','马修','约书亚','雅各布','尼古拉斯','安德鲁','丹尼尔','泰勒','约瑟夫'], F:['杰西卡','阿什莉','艾米丽','莎拉','萨曼莎','阿曼达','布列塔尼','伊丽莎白','汉娜','梅根'] },
  2015: { M:['诺亚','利亚姆','梅森','雅各布','威廉','伊森','詹姆斯','亚历山大','迈克尔','本杰明'], F:['艾玛','奥利维亚','索菲亚','艾娃','伊莎贝拉','米娅','阿比盖尔','艾米丽','夏洛特','哈珀'] },
};
// 三代：第一代 1907 年生，18 岁（1925 年）开始；1955 年、1985 年由 18 岁的下一代接班
const GENS2 = [
  { from:1925, born:1907, label:'第一代' },
  { from:1955, born:1937, label:'第二代' },
  { from:1985, born:1967, label:'第三代' },
];

// ═════════ 学历与教育项目 ═════════
const EDU_NAMES = ['未读完高中', '高中毕业', '专科/职业证书', '本科', '硕士/MBA', '法学/医学博士'];
const MAJORS = {
  eng:  { name:'工程', fields:{ eng:42 }, attrs:{ math:8 }, from:1925 },
  biz:  { name:'商科', fields:{ office:30, finance:15 }, attrs:{ math:4, comm:5 }, from:1925 },
  econ: { name:'经济', fields:{ finance:30, office:10 }, attrs:{ math:7, fin:10 }, from:1925 },
  edu:  { name:'教育', fields:{ teach:42 }, attrs:{ comm:7 }, from:1925 },
  sci:  { name:'理科/医预', fields:{ med:18 }, attrs:{ math:10 }, from:1925 },
  arts: { name:'文科', fields:{}, attrs:{ comm:12, create:7 }, from:1925 },
  cs:   { name:'计算机', fields:{ code:42 }, attrs:{ math:8, create:3 }, from:1965 },
};
// 大学一年的学费 + 食宿，折算成当年平均工资的比例（按 NCES 与 College Board 的历史数据粗略折算，近似值）
const PUBLIC_COST = [[1925,0.31],[1940,0.33],[1950,0.25],[1964,0.18],[1980,0.17],[1990,0.2],[2000,0.23],[2010,0.29],[2022,0.31],[2025,0.31]];
const PRIVATE_COST = [[1925,0.6],[1940,0.6],[1950,0.45],[1964,0.36],[1980,0.38],[1990,0.5],[2000,0.58],[2010,0.68],[2022,0.71],[2025,0.7]];

// gives：毕业时获得；fields / attrs 在读书期间按季度逐步增长
const PROGRAMS = {
  nighths: { name:'夜校补读高中', icon:'🌙', n:8, hours:10, ft:false, board:false, from:1925, to:2025,
    req:S=> !hasCred(S,'hs') ? null : '你已经有高中文凭了',
    cost:y=>0.02, mu:30, r:()=>0.95, w:{ math:.5, comm:.5 },
    gives:{ cred:'hs', edu:1, attrs:{ math:5, comm:5 } },
    desc:'白天照常上班，每周 3 个晚上上课，两年拿到高中文凭。' },
  course: { name:'夜校 / 函授短期课程', icon:'✉️', n:2, hours:6, ft:false, board:false, from:1925, to:2025, pickField:true,
    req:S=>null, cost:y=>0.1, mu:0, r:()=>1, w:{},
    gives:{ field:9 },
    desc:'挑一个方向（机械、会计、绘图、编程……）在家或晚上学半年。1920 年代很流行"国际函授学校"。' },
  bizcol: { name:'商业学校（打字·速记·簿记）', icon:'⌨️', n:4, hours:30, ft:true, board:false, from:1925, to:1975,
    req:S=>null, cost:y=>0.12, mu:35, r:()=>0.9, w:{ math:.5, comm:.5 },
    gives:{ cred:'biz', edu:2, fields:{ office:28 }, attrs:{ math:2 } },
    desc:'一年速成，学打字、速记和记账；毕业后去办公室当文员、秘书或记账员。' },
  normal: { name:'师范学校', icon:'🍎', n:8, hours:40, ft:true, board:true, from:1925, to:1959,
    req:S=> hasCred(S,'hs') ? null : '需要高中文凭',
    cost:y=>0.16, mu:42, r:()=>0.8, w:{ comm:.5, math:.5 },
    gives:{ cred:'teach', edu:2, fields:{ teach:36 }, attrs:{ comm:4 } },
    desc:'两年制，专门培养中小学教师。1960 年前后大多升格成了州立大学，之后当老师需要本科学历。' },
  nursing: { name:'医院护士学校', icon:'🩺', n:12, hours:45, ft:true, board:true, from:1925, to:1985,
    req:S=> hasCred(S,'hs') ? null : '需要高中文凭',
    cost:y=>0.03, mu:40, r:()=>0.7, w:{ math:.3, comm:.3, health:.4 },
    gives:{ cred:'rn', edu:2, fields:{ med:40 } },
    desc:'三年制，边学边在病房轮班。学生护士用劳动换食宿，几乎不用学费。' },
  cc: { name:'社区学院（两年制）', icon:'🏫', n:8, hours:30, ft:true, board:false, from:1960, to:2025, pickMajor:true,
    req:S=> hasCred(S,'hs') ? null : '需要高中文凭',
    cost:y=>0.07, mu:30, r:()=>0.97, w:{ math:.5, comm:.5 },
    gives:{ cred:'aa', edu:2, majorScale:0.5 },
    desc:'学费便宜、离家近，读完可以就业，也可以转入四年制大学。1960 年代起大规模普及。' },
  state: { name:'州立大学（本科）', icon:'🎓', n:16, hours:40, ft:true, board:true, from:1925, to:2025, pickMajor:true,
    req:S=> hasCred(S,'hs') ? null : '需要高中文凭（可以先读夜校补读）',
    cost:y=>tbl(PUBLIC_COST, y), mu:50, r:y=>0.75, w:{ math:.45, comm:.45, rep:.1 },
    gives:{ cred:'ba', edu:3, majorScale:1, attrs:{ net:5, rep:5 } },
    desc:'四年制公立大学，学费比私立便宜很多。' },
  elite: { name:'名校（常春藤等私立大学）', icon:'🏛️', n:16, hours:45, ft:true, board:true, from:1925, to:2025, pickMajor:true,
    req:S=> hasCred(S,'hs') ? null : '需要高中文凭',
    cost:y=>tbl(PRIVATE_COST, y) * 1.2, mu:66, r:y=>tbl([[1925,0.5],[1950,0.4],[1970,0.25],[1990,0.2],[2010,0.1],[2025,0.05]], y),
    w:{ math:.4, comm:.4, rep:.1, net:.1 },
    gives:{ cred:'ba', edu:3, majorScale:1.05, elite:true, attrs:{ net:15, rep:12 } },
    desc:'学费贵、录取难，但同学和校友就是将来最值钱的人脉。' },
  law: { name:'法学院', icon:'⚖️', n:12, hours:45, ft:true, board:true, from:1925, to:2025,
    req:S=> S.edu >= 3 ? null : '需要本科学历',
    cost:y=>tbl(PRIVATE_COST, y), mu:60, r:y=>tbl([[1925,0.8],[1960,0.6],[1975,0.35],[2000,0.4],[2025,0.45]], y),
    w:{ comm:.45, math:.25, rep:.2, law:.1 }, fAccess:[[1925,0.35],[1950,0.45],[1970,0.85],[1980,1]],
    gives:{ cred:'jd', edu:5, fields:{ law:50 }, attrs:{ comm:5, rep:8 } },
    desc:'三年制。毕业才能考律师执照。' },
  med: { name:'医学院', icon:'🩻', n:16, hours:60, ft:true, board:true, from:1925, to:2025,
    req:S=> S.edu < 3 ? '需要本科学历' : (hasCred(S,'ba:sci') || S.a.math >= 60) ? null : '需要理科/医预专业，或数理 60 以上',
    cost:y=>tbl(PRIVATE_COST, y) * 1.1, mu:70, r:y=>tbl([[1925,0.6],[1960,0.5],[1975,0.35],[2000,0.45],[2025,0.4]], y),
    w:{ math:.45, med:.25, comm:.15, rep:.15 }, fAccess:[[1925,0.4],[1969,0.5],[1975,0.85],[1980,1]],
    gives:{ cred:'md', edu:5, fields:{ med:50 }, attrs:{ rep:10 } },
    desc:'四年制，毕业后还要做三年住院医师才能独立行医。' },
  mba: { name:'商学院 MBA', icon:'💼', n:8, hours:45, ft:true, board:true, from:1925, to:2025,
    req:S=> S.edu >= 3 ? null : '需要本科学历',
    cost:y=>tbl(PRIVATE_COST, y) * 1.1, mu:58, r:y=>tbl([[1925,0.6],[1970,0.4],[2000,0.25],[2025,0.25]], y),
    w:{ math:.3, comm:.3, lead:.2, rep:.2 }, fAccess:[[1925,0.15],[1962,0.2],[1963,0.5],[1975,0.9],[1985,1]],
    gives:{ cred:'mba', edu:4, fields:{ finance:20, office:15 }, attrs:{ lead:8, net:12, rep:6 } },
    desc:'两年制。哈佛商学院 1963 年才开始招收女生。' },
  ms: { name:'工程/理科硕士', icon:'🔬', n:8, hours:45, ft:true, board:true, from:1925, to:2025,
    req:S=> S.edu < 3 ? '需要本科学历' : (['ba:eng','ba:sci','ba:cs','ba:econ'].some(c=>hasCred(S,c)) || S.a.math >= 65) ? null : '需要理工科本科，或数理 65 以上',
    cost:y=>tbl(PUBLIC_COST, y) * 1.2, mu:58, r:y=>0.5, w:{ math:.6, eng:.2, code:.2 },
    gives:{ cred:'ms', edu:4, fields:{ eng:12, code:12 }, attrs:{ math:5 } },
    desc:'两年制。工程师、研究员和早期程序员的常见路径。' },
  bootcamp: { name:'编程训练营', icon:'🧑‍💻', n:1, hours:55, ft:true, board:false, from:2012, to:2025,
    req:S=>null, cost:y=>0.72, mu:45, r:y=>0.6, w:{ math:.6, create:.2, code:.2 },   // 一季度全职，按年费率×1/4 ≈ 平均工资 18%
    gives:{ cred:'bootcamp', fields:{ code:26 } },
    desc:'三个月全职速成编程。2010 年代兴起，费用约 $13,000–15,000。' },
};
function hasCred(S, c){ return (S.creds || []).includes(c) || (c === 'ba' && (S.creds || []).some(x => x.startsWith('ba'))); }
function programOpen(key, y){ const p = PROGRAMS[key]; return y >= p.from && y <= p.to; }
// 女性入学门槛（名校在 1969 年前对女性关闭——女性改读"七姐妹"女子学院）
function eliteName(S){ return S.gender === 'F' && S.year < 1969 ? '名校（"七姐妹"女子学院）' : PROGRAMS.elite.name; }

// ═════════ 职业 ═════════
// wl：入门/中级/高级 三档工资，相对于当年平均工资；era：工资随年代的变化（近似，参考人口普查局与劳工统计局 OES 的职业工资）
// mu：该岗位入门级应聘者的平均水平；sel：竞争激烈程度（相对于整体劳动力市场的录取率乘数）
// risk：裁员风险系数；w：看重的能力（含专业技能）
const OCC = {
  farmhand: { name:'农场雇工', icon:'🌾', field:'farm', edu:0, titles:['农场雇工','农场工头','农场经理'],
    wl:[0.55,0.7,0.95], era:[[1925,1],[2025,1]], mu:36, sel:1.2, risk:0.3, farm:true,
    w:{ farm:.4, health:.5, math:.1 }, hours:y=>55, from:1925, to:2025, fA:0.3, mA:1,
    desc:'收入随农产品价格大起大落。1930 年代农产品价格暴跌，雇工最先受影响。' },
  worker: { name:'工厂工人', icon:'🏭', field:'trade', edu:0, titles:['普工','熟练技工','车间工头'],
    wl:[0.9,1.1,1.4], era:[[1925,1],[1950,1.05],[1970,1.05],[1985,0.95],[2000,0.85],[2025,0.8]], mu:35, sel:1.0, risk:1.5,
    w:{ trade:.4, health:.35, math:.15, comm:.1 }, hours:y=> y<1939?48 : y<1941?42 : (y<=1945?46:40), from:1925, to:2025,
    fA:y=> (y>=1942&&y<=1945)?1.6 : (y>=1946&&y<=1947)?0.35 : y<1965?0.55 : y<1980?0.7 : 0.8, mA:1,
    desc:'经济一差最先被裁；1938 年《公平劳动标准法》之后每周工时逐步降到 40 小时。1980 年后受去工业化冲击。' },
  clerk: { name:'文员/秘书', icon:'🗂️', field:'office', edu:1, titles:['打字员/文员','主管文员','办公室经理'],
    wl:[0.9,1.15,1.5], era:[[1925,1.25],[1950,1.0],[1970,0.85],[2000,0.75],[2025,0.72]], mu:42, sel:0.9, risk:0.8,
    w:{ office:.4, comm:.3, math:.2, looks:.1 }, hours:y=> y<1940?44:40, from:1925, to:2025,
    req:S=> (S.edu>=1 || hasCred(S,'biz')) ? null : '需要高中文凭或商业学校证书',
    fA:1.2, mA:[[1925,1],[1950,0.8],[2025,0.85]],
    desc:'办公室工作，1930 年代起大部分由女性担任。' },
  sales: { name:'推销员', icon:'🧳', field:'office', edu:0, titles:['推销员','资深销售','销售经理'],
    wl:[0.95,1.35,2.0], era:[[1925,1],[2025,1]], mu:40, sel:1.1, risk:1.2, cyc:true,
    w:{ comm:.5, looks:.15, net:.15, office:.2 }, hours:y=>45, from:1925, to:2025,
    fA:[[1925,0.5],[1964,0.6],[1980,0.85],[2000,0.95]], mA:1,
    desc:'收入一部分是提成，经济好时赚得多，萧条时很难卖。沟通能力最重要。' },
  postal: { name:'邮局/政府职员', icon:'📮', field:'office', edu:1, titles:['邮递员/办事员','资深职员','科长'],
    wl:[1.0,1.15,1.45], era:[[1925,1.3],[1950,1.1],[1975,1.05],[2000,0.95],[2025,0.85]], mu:38, sel:0.6, risk:0.1,
    w:{ math:.35, comm:.3, office:.35 }, hours:y=> y<1936?44:40, from:1925, to:2025,
    req:S=> S.edu>=1 ? null : '公务员考试要求高中文凭',
    fA:[[1925,0.5],[1964,0.6],[1975,0.9]], mA:1,
    desc:'要考公务员考试。工资不高但几乎不会被裁，萧条年代报考的人挤破头。' },
  teacher: { name:'中小学教师', icon:'🍎', field:'teach', edu:2, titles:['教师','资深教师','校长'],
    wl:[0.85,1.0,1.45], era:[[1925,0.9],[1950,0.95],[1970,1.0],[2000,1.05],[2025,1.05]], mu:45, sel:0.8, risk:0.3,
    w:{ teach:.45, comm:.35, math:.2 }, hours:y=>45, from:1925, to:2025,
    req:S=> S.year < 1960 ? ((hasCred(S,'teach')||hasCred(S,'ba:edu')) ? null : '需要师范学校或教育专业本科')
                          : (hasCred(S,'ba:edu') || (hasCred(S,'ba') && hasCred(S,'teach'))) ? null : '1960 年后需要教育专业本科',
    fA:1.15, mA:0.95,
    desc:'最稳定的工作之一；1932–34 年地方财政枯竭时普遍减薪。' },
  nurse: { name:'护士', icon:'🩺', field:'med', edu:2, titles:['护士','资深护士','护士长'],
    wl:[0.95,1.15,1.4], era:[[1925,0.8],[1950,0.85],[1970,0.95],[1990,1.15],[2025,1.25]], mu:44, sel:1.2, risk:0.15,
    w:{ med:.55, comm:.25, health:.2 }, hours:y=> y<1950?48:40, from:1925, to:2025,
    req:S=> (hasCred(S,'rn') || hasCred(S,'ba:sci')) ? null : '需要护士学校文凭或理科本科',
    fA:1.3, mA:[[1925,0.15],[1970,0.3],[1990,0.7],[2010,0.85]],
    desc:'需求稳定，几乎不受经济周期影响。1970 年代以前男护士极少。' },
  banker: { name:'银行职员', icon:'🏦', field:'finance', edu:1, titles:['柜员','信贷员','分行经理'],
    wl:[0.95,1.45,2.2], era:[[1925,1.05],[1960,1],[2000,0.95],[2025,0.95]], mu:40, sel:0.8, risk:0.9,
    w:{ finance:.3, math:.3, comm:.3, rep:.1 }, hours:y=> y<1940?44:40, from:1925, to:2025,
    req:S=> S.edu>=1 ? null : '需要高中文凭',
    fA:[[1925,0.45],[1964,0.55],[1980,0.9],[2000,1]], mA:1,
    desc:'1930–33 年银行倒闭潮时非常危险；之后有存款保险，银行变成了稳定的行业。' },
  accountant: { name:'会计', icon:'🧾', field:'office', edu:2, titles:['记账员','注册会计师','合伙人'],
    wl:[1.1,1.55,2.4], era:[[1925,1],[2025,1]], mu:44, sel:0.75, risk:0.5,
    w:{ math:.45, office:.3, comm:.15, finance:.1 }, hours:y=>45, from:1925, to:2025,
    req:S=> S.year < 1955 ? ((hasCred(S,'biz')||hasCred(S,'ba:biz')||hasCred(S,'ba:econ')) ? null : '需要商业学校证书或商科/经济本科')
                          : ((hasCred(S,'ba:biz')||hasCred(S,'ba:econ')||hasCred(S,'mba')) ? null : '1955 年后需要商科或经济本科'),
    fA:[[1925,0.35],[1964,0.45],[1980,0.8],[1995,1]], mA:1,
    desc:'每年报税季特别忙。考下注册会计师（CPA）以后收入明显提高。' },
  engineer: { name:'工程师', icon:'📐', field:'eng', edu:3, titles:['助理工程师','工程师','总工程师'],
    wl:[1.4,1.8,2.6], era:[[1925,1],[2025,1]], mu:52, sel:0.8, risk:0.6,
    w:{ eng:.45, math:.4, create:.15 }, hours:y=>45, from:1925, to:2025,
    req:S=> (hasCred(S,'ba:eng') || hasCred(S,'ms')) ? null : '需要工程专业本科或理工科硕士',
    fA:[[1925,0.08],[1964,0.12],[1975,0.35],[1990,0.65],[2010,0.85]], mA:1,
    desc:'二战和太空竞赛的宠儿；1970 年航天预算削减时大批失业。' },
  coder: { name:'程序员', icon:'💻', field:'code', edu:1, titles:['初级程序员','高级工程师','技术总监'],
    wl:[1.35,1.95,2.8], era:[[1957,0.9],[1980,1],[2000,1.1],[2025,1.1]], mu:48, sel:0.8, risk:0.6,
    w:{ code:.5, math:.35, create:.15 }, hours:y=>45, from:1957, to:2025,
    req:S=> (S.sk.code >= 35 || hasCred(S,'ba:cs') || hasCred(S,'bootcamp') || (S.year < 1985 && S.a.math >= 60)) ? null
           : (S.year < 1985 ? '需要编程技能 35 以上，或数理 60 以上（当年靠能力测验招人）' : '需要编程技能 35 以上，或计算机本科/训练营'),
    fA:[[1957,0.8],[1984,0.75],[1995,0.55],[2025,0.6]], mA:1,
    desc:'1950 年代末出现的新职业，早期很多程序员是女性。2001 年互联网泡沫破裂时裁员严重。' },
  manager: { name:'企业管理', icon:'👔', field:'office', edu:1, titles:['部门经理','总监','副总裁'],
    wl:[1.6,2.4,4.0], era:[[1925,1],[1980,1],[2025,1.1]], mu:55, sel:0.45, risk:0.7,
    w:{ lead:.4, comm:.3, office:.15, math:.15 }, hours:y=>50, from:1925, to:2025, expFields:['office','finance'],
    req:S=> (fieldYears(S,'office') + fieldYears(S,'finance') >= 5 || hasCred(S,'mba')) ? null : '需要 5 年以上办公室/金融工作经验，或 MBA',
    fA:[[1925,0.2],[1964,0.25],[1980,0.55],[2000,0.8],[2025,0.9]], mA:1,
    desc:'带团队。晋升主要看领导力。' },
  finance: { name:'华尔街（券商/投行）', icon:'📈', field:'finance', edu:1, titles:['分析师','副总裁','董事总经理'],
    wl:[1.7,3.0,5.5], era:[[1925,1],[1970,0.9],[1985,1.15],[2025,1.2]], mu:54, sel:0.35, risk:1.0, bonus:true,
    w:{ math:.4, finance:.35, comm:.15, net:.1 }, hours:y=> y<1980?55:70, from:1925, to:2025,
    req:S=> (S.year < 1960 || S.edu >= 3) ? null : '1960 年后需要本科学历',
    fA:[[1925,0.08],[1964,0.15],[1980,0.4],[2000,0.65],[2025,0.75]], mA:1,
    desc:'收入最高，奖金随股市大起大落；1930 年代和 2008 年首当其冲。' },
  lawyer: { name:'律师', icon:'⚖️', field:'law', edu:5, titles:['初级律师','资深律师','合伙人'],
    wl:[1.5,2.5,4.5], era:[[1925,1],[1980,1],[2025,1.1]], mu:54, sel:0.65, risk:0.3,
    w:{ law:.5, comm:.35, rep:.15 }, hours:y=> y<1980?50:58, from:1925, to:2025,
    req:S=> hasCred(S,'jd') ? null : '需要法学院学位',
    fA:[[1925,0.25],[1964,0.35],[1975,0.7],[1990,0.95]], mA:1,
    desc:'工作时间长，升合伙人以后收入很高。' },
  wpa: { name:'公共工程（WPA）', icon:'🏗️', field:'trade', edu:0, titles:['WPA 工人','WPA 工长','WPA 项目主管'],
    wl:[0.5,0.6,0.75], era:[[1935,1],[1943,1]], mu:25, sel:4, risk:0.4,
    w:{ health:.5, trade:.3, math:.2 }, hours:y=>30, from:1935, to:1943,
    req:S=> S.job ? '只招收失业的人' : null,
    fA:0.45, mA:1,
    desc:'1935 年起，罗斯福的"公共事业振兴署"雇用失业者修路、建学校、桥梁和公园，高峰时超过 300 万人（女性多在缝纫等项目）。工资比私营企业低，但比领救济强。1943 年战时就业充分后结束。' },
  doctor: { name:'医生', icon:'👩‍⚕️', field:'med', edu:5, titles:['住院医师','主治医生','科室主任'],
    wl:[0.95,3.0,4.2], era:[[1925,0.9],[1960,1],[2025,1.1]], mu:62, sel:1.5, risk:0.05,
    w:{ med:.6, math:.2, comm:.2 }, hours:(y,l)=> l===0 ? (y<2003?80:70) : 55, from:1925, to:2025,
    req:S=> hasCred(S,'md') ? null : '需要医学院学位',
    fA:[[1925,0.45],[1964,0.55],[1980,0.9],[1995,1]], mA:1,
    desc:'先做三年住院医师（工资低、工时极长），之后收入很高、几乎不会失业。' },
};
function occOpen(key, y){ const o = OCC[key]; return y >= o.from && y <= o.to; }
// 行业冲击：对某职业在某年的"招聘机会"乘数（基于历史事件，近似）
function occShock(key, y, q){
  const t = y + (q - 1) / 4, inR = (a, b) => t >= a && t < b + 1;
  switch (key){
    case 'worker':   return inR(1930,1933)?0.5 : inR(1942,1944)?2.0 : inR(1980,1982)?0.6 : inR(2001,2002)?0.7 : inR(2008,2009)?0.6 : t>=1985?0.85 : 1;
    case 'farmhand': return inR(1930,1939)?0.6 : t>=1950?0.7 : 1;
    case 'engineer': return inR(1942,1944)?1.6 : inR(1957,1968)?1.4 : inR(1970,1971)?0.35 : inR(2001,2002)?0.7 : 1;
    case 'coder':    return inR(1995,1999)?1.6 : inR(2001,2003)?0.4 : inR(2010,2021)?1.3 : inR(2023,2024)?0.6 : 1;
    case 'finance':  return inR(1928,1928)?1.4 : inR(1930,1938)?0.3 : inR(1969,1974)?0.6 : inR(1982,1986)?1.5 : inR(2008,2009)?0.35 : 1;
    case 'banker':   return inR(1930,1933)?0.3 : inR(1986,1991)?0.7 : inR(2008,2009)?0.6 : 1;
    case 'teacher':  return inR(1932,1934)?0.6 : inR(1955,1969)?1.5 : inR(2010,2011)?0.7 : 1;
    case 'nurse':    return inR(1942,1945)?1.6 : t>=2000?1.2 : 1;
    case 'clerk':    return inR(1942,1945)?1.5 : 1;
    case 'postal':   return inR(1930,1939)?0.5 : 1;
    case 'lawyer':   return inR(1970,1989)?1.2 : 1;
    case 'doctor':   return 1.3;
    case 'manager':  return inR(2008,2009)?0.6 : 1;
    default: return typeof occShock2 === 'function' ? occShock2(key, t, inR) : 1;   // 新职业（careers.js）
  }
}
// 某职业在某季度的额外裁员风险（历史上的裁员潮）
function occLayoff(key, y, q, S){
  const t = y + (q - 1) / 4, inR = (a, b) => t >= a && t < b + 1;
  let m = 1;
  if (key === 'banker' && inR(1930,1933)) m = 3;
  if (key === 'engineer' && inR(1970,1971)) m = 4;
  if (key === 'coder' && inR(2001,2002)) m = 4;
  if (key === 'coder' && inR(2023,2023)) m = 1.8;
  if (key === 'finance') m = inR(2008,2009) ? 4 : inR(1930,1932) ? 3 : inR(2001,2002) || inR(1990,1990) ? 2 : 1;
  if (key === 'worker' && inR(1980,1983)) m = 1.4;
  if (key === 'worker' && S.gender === 'F' && t >= 1945.5 && t < 1946.5) m = 8;   // 战后把工作"还给"退伍军人
  if (typeof occLayoff2 === 'function') m *= occLayoff2(key, t, inR);          // 新职业（careers.js）
  return m;
}
// 性别规则：女性/男性进入某职业的录取率乘数（按各职业女性占比的历史数据估计，近似）
function genderAccess(S, key, y){
  const o = OCC[key];
  return tbl(S.gender === 'F' ? o.fA : o.mA, y);
}
// 婚姻禁令：已婚女性 → 录取率乘数、结婚时被解雇的概率（教师数据来自 Goldin 引用的全国教育协会调查）
function marriageBar(y, key){
  if (typeof marriageBar2 === 'function'){ const m2 = marriageBar2(y, key); if (m2) return m2; }   // 空乘的"不婚条款"、接线员（careers.js）
  if (key === 'teacher') return {
    hire: 1 - tbl([[1925,0.55],[1928,0.61],[1942,0.87],[1946,0.6],[1951,0.18],[1956,0]], y),
    fire: tbl([[1925,0.5],[1928,0.52],[1942,0.70],[1946,0.4],[1951,0.10],[1956,0]], y) };
  if (['clerk','banker','postal','accountant'].includes(key)) return {          // 办公室、银行也普遍有类似规定（比例为估计值）
    hire: 1 - tbl([[1925,0.3],[1931,0.45],[1940,0.45],[1946,0.25],[1955,0]], y),
    fire: tbl([[1925,0.25],[1931,0.35],[1940,0.35],[1946,0.15],[1955,0]], y) };
  return { hire:1, fire:0 };
}
// 女性全职全年收入 / 男性（人口普查局；1955 年以前为估计值）
const F_RAW = [[1925,0.56],[1940,0.58],[1950,0.62],[1955,0.639],[1960,0.607],[1965,0.599],[1970,0.594],[1975,0.588],[1980,0.602],[1985,0.646],[1990,0.716],[1995,0.714],[2000,0.737],[2005,0.77],[2010,0.77],[2015,0.796],[2020,0.823],[2022,0.84],[2023,0.827],[2024,0.809],[2025,0.81]];
const femaleRaw = y => tbl(F_RAW, y);
// 同一岗位、同等能力下的差距：大约一半的总差距来自职业隔离，剩下一半在岗位内部（参考 Blau & Kahn 2017 的分解思路，近似）
const femaleInJob = y => 1 - 0.5 * (1 - femaleRaw(y));

// 整体劳动力市场：失业者每月找到工作的概率（Shimer：战后平均约 45%/月）
// 用失业率近似：f = 0.45 × (u / 5.7)^(-1.1)；失业率越高，工作越难找（u=10% 时约 24%，u=25% 时约 9%）
function jobFinding(u){ return clamp(0.45 * Math.pow(Math.max(u, 0.8) / 5.7, -1.1), 0.04, 0.92); }

// 在某职业里干了多少年（含相关领域）
function fieldYears(S, field){ return (S.exp && S.exp[field] || 0) / 4; }
function workYears(S){ return Object.values(S.exp || {}).reduce((a, b) => a + b, 0) / 4; }

// 你应聘某职业会被放在哪一档（看相关经验）
function targetLevel(S, key){
  if (key === 'doctor') return S.flags.residencyDone ? 1 : 0;
  const o = OCC[key];
  if (o.noLateral) return 0;            // 按资历排队的单位（航空公司、警察局、消防局、邮局）：换单位要从最底层排起
  if (o.licLv) return typeof bestLevel === 'function' && bestLevel(S, key) >= 1 ? 1 : 0;   // 中级岗位要执照（注册会计师、注册建筑师、熟练电工、终身教职）
  const yrs = fieldYears(S, o.field);
  return yrs >= 4 ? 1 : 0;              // 外部应聘最多进到中级岗位；高级岗位基本靠内部晋升（猎头除外）
}
const levelMu = (key, level) => OCC[key].mu + 15 * level;
// 你对某职业的竞争力（和应聘者同一把尺子）
function jobScore(S, key, level = 0, opt = {}){
  const o = OCC[key];
  let base = 0; const parts = [];
  for (const [k, wt] of Object.entries(o.w)){ const v = av(S, k); base += wt * v; parts.push({ k, wt, v }); }
  const yrs = (o.expFields || [o.field]).reduce((a, f) => a + fieldYears(S, f), 0);
  const exp = 20 * (1 - Math.exp(-yrs / 4));
  const eduB = clamp((S.edu - o.edu) * 4, 0, 8) + (hasCred(S, 'elite') ? 5 : 0);
  let ref = S.a.net >= 80 ? 10 : S.a.net >= 60 ? 5 : 0, ch = null;
  if (!opt.promo && typeof bestJobChan === 'function'){ ch = bestJobChan(S, key); ref = ch ? ch.b : 0; }   // 求职：自动走最有利的渠道（careers.js）
  const lk = (S.a.looks - 50) / 50 * 3;
  const agePen = S.age >= 60 ? -10 : S.age >= 50 ? -5 : 0;
  const moodPen = S.a.mood < 25 ? -4 : 0;
  return { s: base + exp + eduB + ref + lk + agePen + moodPen, base, exp, eduB, ref, ch, lk, agePen, moodPen, parts, yrs };
}
// 求职概率模型：岗位"求职指数" r（大约每多少个应聘者录取 1 个）+ 你的竞争力 → 录取概率
function jobOdds(S, key, y, q, lvl){
  const o = OCC[key], level = lvl ?? targetLevel(S, key);
  const u = unempQ(y, q);
  let r = jobFinding(u) * o.sel * occShock(key, y, q);
  const ga = genderAccess(S, key, y);
  const mb = (S.gender === 'F' && S.married) ? marriageBar(y, key) : { hire:1, fire:0 };
  r = clamp(r * ga * mb.hire, 0.005, 0.92);
  const mu = levelMu(key, level);
  const sc = jobScore(S, key, level);
  const T = mu + 15 * PhiInv(1 - r);                        // 录取线：应聘者分布 N(μ, 15) 中前 r 的分数线
  const sigma = 15 * (1.2 - 0.4 * S.a.comm / 100);          // 面试发挥的波动：沟通越好越稳定
  const p = Phi((sc.s - T) / sigma);
  const pLo = Phi((sc.s - 5 - T) / sigma), pHi = Phi((sc.s + 5 - T) / sigma);
  const pRef = sc.ref > 0 ? null : Phi((sc.s + 10 - T) / sigma);
  const beat = Phi((sc.s - mu) / 15);                        // 你比多少应聘者强
  return { key, level, u, r, ga, mb, mu, T, sigma, p, pLo, pHi, pRef, beat, sc,
           pScreen: Math.pow(p, 0.4), pInterview: Math.pow(p, 0.6), gaps: jobGaps(S, key) };
}
// 差距最大的几项（按"权重 × 与 80 分的差距"排序）
function jobGaps(S, key){
  const o = OCC[key];
  return Object.entries(o.w).map(([k, wt]) => ({ k, v: av(S, k), loss: wt * Math.max(0, 75 - av(S, k)) }))
    .sort((a, b) => b.loss - a.loss).slice(0, 2).filter(g => g.loss > 2);
}
// 年薪（名义美元）
function occWage(S, key, level, y, pf = 1){
  const o = OCC[key];
  let w = D[y].wage * tbl(o.era, y) * o.wl[level] * pf;
  if (o.farm) w *= D[y].farm;
  if (S.gender === 'F') w *= femaleInJob(y);
  w *= 1 + 0.05 * clamp((S.a.looks - 50) / 25, -1.4, 1);    // 颜值溢价/惩罚
  return w;
}
// 录用时的"个人工资系数"：你在应聘者中排得越前，起薪越高
function offerPF(S, key, level){
  const o = OCC[key], sc = jobScore(S, key, level).s, mu = levelMu(key, level);
  return clamp(Math.exp(0.012 * (sc - mu) + 0.05 * randn()), 0.75, 1.55);
}
// 工时（每周）
function occHours(key, y, level){ const h = OCC[key].hours; return h(y, level); }
// 职业的可选状态
function occCheck(S, key){
  const o = OCC[key];
  if (!occOpen(key, S.year)) return `${o.from} 年以后才有这个职业`;
  if (o.req) return o.req(S);
  if (S.edu < o.edu) return `需要${EDU_NAMES[o.edu]}`;
  return null;
}
