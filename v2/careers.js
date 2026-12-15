// ═══════════════════════════════════════════════════════════════
// v2 第七阶段：更多职业 · 每个职业的晋升路线（怎么升、要几年、多少人能升上去）· 入行渠道
// 这里不碰页面（DOM）。工资按当年"平均工资"的倍数（2023 年按劳工统计局 OES 的职业工资中位数校准，早年按人口普查和行业史估计，近似值）
// ═══════════════════════════════════════════════════════════════

// ═════════ 新的职业方向（也是可以练的技能） ═════════
Object.assign(FIELDS, {
  pub:   { name:'公共安全', icon:'🚓' },
  svc:   { name:'服务/零售', icon:'🛎️' },
  media: { name:'传媒/创意', icon:'🗞️' },
  sci:   { name:'科研/学术', icon:'🔬' },
  avi:   { name:'飞行', icon:'✈️', noStudy:true },     // 只能在飞行学校或军队里学
});
// 新专业；文科、理科多给一项技能
MAJORS.arch = { name:'建筑', fields:{ eng:25 }, attrs:{ create:10, math:5 }, from:1925 };
MAJORS.arts.fields = { media:20 };
MAJORS.sci.fields = { med:18, sci:20 };
// 最高学历的名称：读完博士项目（PhD）、牙医学院也算博士
EDU_NAMES[5] = '博士（法学/医学/PhD）';

// ═════════ 新的教育项目 ═════════
Object.assign(PROGRAMS, {
  pharm: { name:'药学院', icon:'💊', n:16, hours:45, ft:true, board:true, from:1925, to:2025,
    req:S=> S.year < 2000 ? (hasCred(S,'hs') ? null : '需要高中文凭') : (S.edu >= 2 || hasCred(S,'ba')) ? null : '2000 年以后要先读两年大学的预科课程（社区学院或本科都行）',
    cost:y=>tbl(PUBLIC_COST, y) * 1.15, mu:52, r:y=>tbl([[1925,0.7],[2000,0.55],[2012,0.4],[2025,0.8]], y),
    w:{ math:.5, med:.2, comm:.15, rep:.15 }, fAccess:[[1925,0.5],[1970,0.8],[1985,1]],
    gives:{ cred:'pharm', edu:3, fields:{ med:40 }, attrs:{ math:5 } },
    desc:'2000 年代初以前是四五年的药学学士；2004 年起新毕业生都要读药学博士（PharmD）。毕业后考药剂师执照。' },
  dds: { name:'牙医学院', icon:'🦷', n:16, hours:55, ft:true, board:true, from:1925, to:2025,
    req:S=> S.edu < 3 ? '需要本科学历' : (hasCred(S,'ba:sci') || S.a.math >= 58) ? null : '需要理科/医预专业，或数理 58 以上',
    cost:y=>tbl(PRIVATE_COST, y) * 1.15, mu:64, r:y=>tbl([[1925,0.6],[1975,0.4],[1990,0.6],[2005,0.4],[2025,0.5]], y),
    w:{ math:.4, med:.25, comm:.15, rep:.1, create:.1 }, fAccess:[[1925,0.3],[1970,0.4],[1975,0.85],[1990,1]],
    gives:{ cred:'dds', edu:5, fields:{ med:45 }, attrs:{ rep:8 } },
    desc:'四年制牙医博士（DDS/DMD），毕业考执照就能执业。手要巧，所以也看创造力。' },
  phd: { name:'博士项目（PhD）', icon:'🔭', n:22, hours:50, ft:true, board:false, from:1925, to:2025, pickMajor:true, defMajor:'sci',
    req:S=> S.edu >= 3 ? null : '需要本科学历',
    // 1950 年代起，多数博士生学费全免，还有助教/助研津贴（负数 = 学校给你钱）；之前要自己付学费
    cost:y=> y < 1950 ? tbl(PUBLIC_COST, y) * 0.8 : -tbl([[1950,0.25],[1970,0.35],[2000,0.4],[2025,0.45]], y),
    mu:60, r:y=>tbl([[1925,0.5],[1960,0.4],[1990,0.25],[2025,0.15]], y),
    w:{ math:.45, comm:.2, create:.2, rep:.15 }, fAccess:[[1925,0.45],[1970,0.55],[1980,0.85],[1995,1]],
    gives:{ cred:'phd', edu:5, majorScale:0.6, fields:{ sci:40 }, attrs:{ math:5, create:6, rep:6 } },
    desc:'五六年：先上两年课、过资格考试，再做几年研究、写博士论文。1950 年代以后大多学费全免，还发一点助教或助研津贴。毕业后去大学当教授，或者去企业、政府的实验室做研究。' },
  flight: { name:'飞行学校（商用飞行执照）', icon:'✈️', n:4, hours:45, ft:true, board:false, from:1927, to:2025,
    req:S=> !hasCred(S,'hs') ? '需要高中文凭' : S.a.health < 50 ? '要通过航空体检（健康 50 以上）' : null,
    cost:y=>tbl([[1927,1.2],[1960,0.9],[1990,1.0],[2010,1.4],[2025,1.3]], y), mu:40, r:()=>0.9,
    w:{ math:.4, health:.3, create:.3 }, fAccess:[[1927,0.8],[1973,1]],
    gives:{ cred:'pilot', fields:{ avi:45 }, attrs:{ math:3 } },
    desc:'学飞行、考商用飞行执照，还要攒够飞行小时（很多人先当飞行教练攒时间）。2020 年代全部读下来约 8–10 万美元。2013 年起，航空公司的副驾驶要有 1,500 小时飞行经验。' },
  cdl: { name:'卡车驾驶学校（商用驾照）', icon:'🚚', n:1, hours:40, ft:true, board:false, from:1960, to:2025,
    req:S=> S.age < 21 ? '跨州运输的卡车司机要年满 21 岁' : hasCred(S,'cdl') ? '你已经有商用驾照了' : null,
    cost:y=>0.3, mu:0, r:()=>1, w:{},
    gives:{ cred:'cdl', fields:{ trade:8 } },
    desc:'几个星期的培训，考商用驾照。1992 年 4 月起开大卡车必须有联邦统一的商用驾照（CDL）；以前各州发"司机执照"，很多人在工作中跟老司机学。' },
});

// ═════════ 22 个新职业 ═════════
// 字段同 model.js 的 OCC；另外：civil 公务员（按考试录用）· noLateral 换单位要从头排资历 · licLv 中级岗位要执照 · hall 有工会学徒
//      campus 校园招聘 · hunt 猎头会挖人 · ladder 晋升规则（见下面的 LADDER_MODE）
Object.assign(OCC, {
  police: { name:'警察', icon:'👮', field:'pub', edu:0, titles:['巡警','巡佐（警长）','警督/分局长'],
    wl:[0.85,1.3,1.65], era:[[1925,1.35],[1950,1.25],[1970,1.15],[1990,1.05],[2025,1.0]], mu:40, sel:0.5, risk:0.1,
    w:{ pub:.3, health:.35, comm:.2, lead:.15 }, hours:y=> y<1940?48:40, from:1925, to:2025, civil:true, noLateral:true,
    req:S=> S.age < 21 ? '大多数警局要求年满 21 岁' : S.a.health < 45 ? '要通过体能测试（健康 45 以上）' : (S.year >= 1950 && !hasCred(S,'hs')) ? '1950 年代以后要有高中文凭' : null,
    fA:[[1925,0.05],[1968,0.1],[1972,0.35],[1990,0.45],[2025,0.45]], mA:1,
    desc:'录用后先上几个月警校（带薪）。工资不算高，但几乎不会被裁、退休金好。禁酒令时期（1920–33）腐败和暴力都很严重；1968 年才有女警上街巡逻，1972 年起联邦法律要求地方政府平等招聘女性。' },
  firefighter: { name:'消防员', icon:'🚒', field:'pub', edu:0, titles:['消防员','消防队长','消防站长'],
    wl:[0.75,1.1,1.4], era:[[1925,1.35],[1950,1.25],[1970,1.15],[1990,1.05],[2025,1.0]], mu:42, sel:0.3, risk:0.08,
    w:{ pub:.3, health:.5, trade:.1, lead:.1 }, hours:y=> y<1950?63 : y<1975?56 : 50, from:1925, to:2025, civil:true, noLateral:true,
    req:S=> S.a.health < 55 ? '要通过很严格的体能测试（健康 55 以上）' : (S.year >= 1960 && !hasCred(S,'hs')) ? '1960 年代以后要有高中文凭' : null,
    fA:y=> y < 1974 ? 0.02 : tbl([[1974,0.08],[1990,0.15],[2025,0.2]], y), mA:1,
    desc:'报名的人极多、录取率很低。轮班制：一次在消防站待 24 小时，很多时间在站里待命、睡觉，所以每周工时很长。1970 年代中期才出现第一批职业女消防员。' },
  trucker: { name:'卡车司机', icon:'🚛', field:'trade', edu:0, titles:['卡车司机','长途老司机','车队调度/车主司机'],
    wl:[0.7,0.85,1.1], era:[[1925,1.15],[1950,1.3],[1964,1.4],[1979,1.4],[1985,1.1],[2000,1.0],[2025,1.0]], mu:34, sel:1.3, risk:1.1, hall:true,
    w:{ trade:.45, health:.4, math:.15 }, hours:y=> y<1940?60:55, from:1925, to:2025,
    req:S=> S.age < 21 ? '跨州运输的卡车司机要年满 21 岁' : (S.year >= 1992 && !hasCred(S,'cdl')) ? '1992 年起要有联邦商用驾照（CDL）：先去卡车驾驶学校' : null,
    fA:[[1925,0.03],[1980,0.15],[2025,0.25]], mA:1,
    desc:'1956 年开始修州际高速公路，卡车取代火车成为主要的货运方式。卡车司机工会（Teamsters）1964 年谈成全国统一合同，工资一度很高；1980 年《汽车运输法》放松管制后，新公司大量涌入，工资明显下降。' },
  electrician: { name:'电工', icon:'⚡', field:'trade', edu:0, titles:['学徒电工','熟练电工','电工师傅/承包商'],
    wl:[0.5,0.85,1.25], era:[[1925,1.7],[1950,1.6],[1970,1.55],[1990,1.2],[2010,1.0],[2025,1.0]], mu:38, sel:0.6, risk:1.3, hall:true, licLv:true,
    w:{ trade:.5, math:.35, health:.15 }, hours:y=> y<1940?44:40, from:1925, to:2025,
    req:S=> (S.year >= 1950 && !hasCred(S,'hs')) ? '1950 年代以后学徒项目要求高中文凭' : null,
    fA:[[1925,0.02],[1978,0.1],[2025,0.15]], mA:1,
    desc:'先当 4–5 年学徒，工资从熟练电工的一半多起步，边干边学，期满考执照。建筑业一不景气就没活干。' },
  retail: { name:'零售店员', icon:'🛒', field:'svc', edu:0, titles:['店员','部门主管','店长'],
    wl:[0.45,0.65,0.95], era:[[1925,1.1],[1960,1.05],[1980,0.95],[2025,1.0]], mu:30, sel:1.6, risk:1.2,
    w:{ svc:.35, comm:.4, math:.15, looks:.1 }, hours:y=> y<1940?50:40, from:1925, to:2025,
    fA:1.2, mA:1,
    desc:'门槛低、好找，但工资也低。百货公司和连锁店（A&P、西尔斯，后来的沃尔玛）是最大的雇主；2010 年代网购兴起后，很多实体店关门。' },
  restaurant: { name:'餐馆', icon:'🍽️', field:'svc', edu:0, titles:['服务员/厨工','领班/厨师','餐厅经理'],
    wl:[0.42,0.52,0.82], era:[[1925,1.0],[2025,1.0]], mu:28, sel:1.8, risk:1.4,
    w:{ svc:.4, health:.25, comm:.25, looks:.1 }, hours:y=> y<1940?55:40, from:1925, to:2025,
    fA:1.1, mA:1,
    desc:'很多人的第一份工作，服务员收入的一大块是小费。1950 年代起快餐连锁（麦当劳 1955 年开始加盟）带来大量岗位；2020 年春天新冠疫情时，餐馆员工约一半失业。' },
  journalist: { name:'记者', icon:'🗞️', field:'media', edu:1, titles:['记者','资深记者/编辑','主编'],
    wl:[0.7,0.98,1.4], era:[[1925,1.0],[1960,1.15],[1980,1.1],[2000,1.05],[2010,0.95],[2025,0.9]], mu:48, sel:0.6, risk:0.9, campus:true,
    w:{ media:.45, comm:.35, create:.2 }, hours:y=>45, from:1925, to:2025,
    req:S=> S.year < 1965 ? (hasCred(S,'hs') ? null : '需要高中文凭') : (hasCred(S,'ba') ? null : '1960 年代以后，记者一般要有本科学历'),
    fA:[[1925,0.4],[1970,0.6],[2000,0.95]], mA:1,
    desc:'报纸最辉煌的时代在 1950–80 年代。2000 年以后广告转到网上，报业收入锐减：2008 到 2020 年，美国报社新闻编辑部的员工减少了一半以上（皮尤研究中心）。' },
  pharmacist: { name:'药剂师', icon:'💊', field:'med', edu:3, titles:['药剂师','资深药剂师','药房经理/药店老板'],
    wl:[1.5,1.75,2.1], era:[[1925,1.0],[1950,1.0],[1970,1.05],[2000,1.15],[2010,1.35],[2020,1.15],[2025,1.05]], mu:55, sel:1.2, risk:0.2, campus:true,
    w:{ med:.55, math:.35, comm:.1 }, hours:y=> y<1960?55:42, from:1925, to:2025,
    req:S=> hasCred(S,'pharm') ? null : '需要药学院学位（之后考药剂师执照）',
    fA:[[1925,0.3],[1970,0.5],[1990,1.0],[2025,1.1]], mA:1,
    desc:'早年很多药剂师自己开街角药店；1980 年代起连锁药店成为主要雇主。2004 年起新药剂师都要读药学博士（PharmD）。' },
  dentist: { name:'牙医', icon:'🦷', field:'med', edu:5, titles:['助理牙医','牙医（自己执业）','诊所老板'],
    wl:[1.4,2.1,2.8], era:[[1925,1.3],[1950,1.2],[1970,1.7],[2000,1.6],[2025,1.15]], mu:60, sel:1.4, risk:0.05,
    w:{ med:.6, comm:.2, create:.2 }, hours:y=>42, from:1925, to:2025,
    req:S=> hasCred(S,'dds') ? null : '需要牙医学院学位（DDS）',
    fA:[[1925,0.4],[1970,0.5],[1990,0.9],[2025,1.0]], mA:1,
    desc:'收入高、工作时间规律，几乎不受经济周期影响。大多数牙医自己开诊所，所以也要懂经营。1970 年代以前女牙医很少。' },
  professor: { name:'大学教授', icon:'🎓', field:'sci', edu:5, titles:['助理教授','副教授（终身教职）','正教授'],
    wl:[1.0,1.2,1.75], era:[[1925,1.6],[1950,1.3],[1970,1.35],[1990,1.25],[2025,1.1]], mu:62, sel:0.4, risk:0.15, licLv:true, expFields:['sci','teach'],
    w:{ sci:.45, create:.25, comm:.2, rep:.1 }, hours:y=>50, from:1925, to:2025,
    req:S=> hasCred(S,'phd') ? null : (S.year < 1950 && S.edu >= 4) ? null : (S.year < 1950 ? '需要硕士以上学历' : '需要博士学位（PhD）'),
    fA:[[1925,0.5],[1950,0.45],[1970,0.55],[1990,0.85],[2025,1.0]], mA:1,
    desc:'1940 年，美国大学教授协会和美国学院协会联合发表声明，确立了终身教职制度：试用期最多 7 年，评上以后除非严重失职不能被解雇。1970 年代起博士太多、教职太少，越来越多的人只能当按课时付费的兼职讲师。' },
  scientist: { name:'科学家（研究员）', icon:'🧪', field:'sci', edu:3, titles:['研究员','高级研究员','实验室主任'],
    wl:[1.1,1.5,2.2], era:[[1925,1.3],[1950,1.3],[1970,1.3],[2000,1.2],[2025,1.1]], mu:56, sel:0.7, risk:0.6, campus:true, hunt:true, expFields:['sci','eng','med'],
    w:{ sci:.5, math:.35, create:.15 }, hours:y=>45, from:1925, to:2025,
    req:S=> ['ba:sci','ba:eng','ba:cs','ms','phd'].some(c => hasCred(S, c)) ? null : '需要理工科本科、硕士或博士',
    fA:[[1925,0.25],[1970,0.35],[1990,0.65],[2025,0.85]], mA:1,
    desc:'在企业实验室（贝尔实验室、杜邦、通用电气）、政府或大学的实验室做研究。二战和 1957 年苏联发射人造卫星以后，联邦科研经费猛增；1970 年前后经费削减，很多科学家失业。学历越高起薪越高。' },
  pilot: { name:'航空公司飞行员', icon:'🧑‍✈️', field:'avi', edu:1, titles:['副驾驶','机长','资深机长（宽体机）'],
    wl:[1.2,2.8,3.8], era:[[1927,1.6],[1950,1.5],[1970,1.6],[1985,1.3],[2000,1.1],[2005,0.8],[2015,0.9],[2023,1.0],[2025,1.0]], mu:52, sel:0.8, risk:0.8, noLateral:true,
    w:{ avi:.6, math:.2, health:.2 }, hours:y=>45, from:1927, to:2025,
    req:S=> S.gender === 'F' && S.year < 1973 ? '1973 年以前，美国的定期航班航空公司不雇女飞行员'
      : !(hasCred(S,'pilot') || (S.flags.vet && S.flags.vet.pilot)) ? '需要商用飞行执照（先读飞行学校），或者当过军队飞行员'
      : S.a.health < 50 ? '要通过一级航空体检（健康 50 以上）'
      : S.age >= pilotAgeLimit(S.year) ? `超过了飞行员的年龄上限（${pilotAgeLimit(S.year)} 岁）` : null,
    fA:y=> tbl([[1973,0.15],[1990,0.3],[2025,0.4]], y), mA:1,
    desc:'1930 年代飞行员是收入最高的职业之一，但事故也多。工资和升机长的速度全看资历（进公司的先后），换一家公司就要从头排队。1960–2007 年联邦航空局规定 60 岁必须停飞（之后改为 65 岁）。2000 年代航空公司接连破产，飞行员工资一度大幅下降。' },
  stewardess: { name:'空乘', icon:'🛫', field:'svc', edu:1, titles:['空乘','乘务长','乘务督导'],
    wl:[0.75,0.95,1.25], era:[[1930,1.3],[1960,1.3],[1980,1.4],[2000,1.15],[2025,1.15]], mu:40, sel:0.25, risk:0.8, noLateral:true,
    w:{ svc:.3, comm:.3, looks:.25, health:.15 }, hours:y=>40, from:1930, to:2025,
    req:S=> S.gender === 'M' && S.year < 1971 ? '1971 年以前航空公司只招女空乘（"迪亚兹诉泛美航空案"以后才开始招男性）'
      : S.year < 1942 && !hasCred(S,'rn') ? '1930 年代的空乘必须是注册护士'
      : S.gender === 'F' && S.year < 1968 && S.married ? '1968 年以前航空公司不雇已婚女性当空乘（"不婚条款"）'
      : S.year < 1968 && S.age > 26 ? '1968 年以前航空公司只招年轻女性（大约 26 岁以下）'
      : !hasCred(S,'hs') ? '需要高中文凭' : null,
    fA:1, mA:y=> tbl([[1971,0.3],[1990,0.5],[2025,0.7]], y),
    desc:'1930 年，联合航空的前身雇了第一批"空中小姐"——8 位护士。之后几十年，航空公司要求空乘年轻、未婚、身材苗条：结婚就得辞职，很多公司 32 或 35 岁就强制"退休"；1960 年代末起这些规定才被平等就业委员会和法院陆续废除。录取率极低。' },
  operator: { name:'电话接线员', icon:'☎️', field:'office', edu:0, titles:['接线员','领班','接线主管'],
    wl:[0.65,0.8,1.05], era:[[1925,1.0],[1950,1.0],[1970,1.0],[2000,0.85]], mu:36, sel:1.2, risk:0.8,
    w:{ office:.35, comm:.4, math:.25 }, hours:y=> y<1940?48:40, from:1925, to:2000,
    fA:1.5, mA:y=> y < 1973 ? 0.03 : 0.3,
    desc:'1920 年代打电话都要靠接线员人工转接，贝尔电话系统是美国雇用女性最多的企业之一。之后自动拨号逐步普及，接线员越来越少。1973 年贝尔系统和平等就业委员会达成和解，开始让男性当接线员、女性当线路工。' },
  miner: { name:'煤矿工人', icon:'⛏️', field:'trade', edu:0, titles:['矿工','熟练矿工/机器操作手','矿井工头'],
    wl:[0.9,1.05,1.35], era:[[1925,1.0],[1933,0.75],[1940,1.05],[1950,1.15],[1970,1.35],[1980,1.6],[2000,1.3],[2025,1.0]], mu:30, sel:1.0, risk:1.6, hall:true,
    w:{ trade:.35, health:.55, math:.1 }, hours:y=> y<1934?48:40, from:1925, to:2025,
    req:S=> S.gender === 'F' && S.year < 1973 ? '1973 年以前，多数州的法律禁止女性下井' : S.a.health < 45 ? '要身体强壮（健康 45 以上）' : null,
    fA:y=> y < 1973 ? 0 : tbl([[1973,0.05],[1980,0.15],[2025,0.15]], y), mA:1,
    desc:'工资不低，但是美国最危险的工作之一：1925 年全国约有 2,500 名煤矿工人死于矿难，长年吸入煤尘还会得"黑肺病"（健康每季下降）。1969 年《联邦煤矿健康与安全法》以后死亡人数大幅下降。1950 年代机械化以后矿工人数减少了一半多，2010 年代天然气又让很多煤矿关门。' },
  domestic: { name:'家政工', icon:'🧹', field:'svc', edu:0, titles:['女佣/保姆','管家','家政主管'],
    wl:[0.35,0.45,0.65], era:[[1925,1.0],[1950,0.95],[1975,1.05],[2025,1.1]], mu:22, sel:1.8, risk:1.0,
    w:{ home:.5, health:.3, comm:.2 }, hours:y=> y<1940?65 : y<1970?50 : 40, from:1925, to:2025,
    fA:1.5, mA:0.1,
    desc:'1930 年前后是女性人数最多的职业之一：常常住在雇主家里，每周工作六七十个小时，很多是黑人女性和新移民。1935 年的《社会保障法》和 1938 年的《公平劳动标准法》都把家政工排除在外，1950 年代才纳入社保，1974 年才受最低工资保护。' },
  realtor: { name:'房产经纪人', icon:'🏡', field:'office', edu:1, titles:['房产经纪人','资深经纪人','经纪公司老板'],
    wl:[0.6,0.95,1.6], era:[[1925,1.0],[2025,1.0]], mu:35, sel:1.5, risk:1.0, cyc:true,
    w:{ comm:.4, net:.35, office:.15, looks:.1 }, hours:y=>45, from:1925, to:2025,
    req:S=> hasCred(S,'hs') ? null : '要考州里的房地产经纪执照（需要高中文凭）',
    fA:[[1925,0.5],[1970,0.9],[1990,1.3],[2025,1.3]], mA:1,
    desc:'收入全靠佣金（一般是房价的 5–6%，几方分），房市好的年份赚得多，冷的年份可能一单都没有。门槛低，很多人兼职做；人脉最重要。' },
  insurance: { name:'保险代理人', icon:'📑', field:'office', edu:1, titles:['保险代理人','资深代理人','分公司经理'],
    wl:[0.65,1.0,1.6], era:[[1925,1.0],[2025,1.0]], mu:34, sel:1.6, risk:0.7, hunt:true, campus:true,
    w:{ comm:.45, net:.25, fin:.15, office:.15 }, hours:y=>45, from:1925, to:2025,
    req:S=> hasCred(S,'hs') ? null : '要考州里的保险代理执照（需要高中文凭）',
    fA:[[1925,0.3],[1970,0.5],[2000,1.0]], mA:1,
    desc:'1920–50 年代，大都会人寿、保诚这些公司的"工业保险"代理人每周挨家挨户收几毛钱保费。收入主要靠佣金，新人流失很快；做久了、客户多了，续保的佣金很稳定。' },
  adman: { name:'广告人', icon:'📺', field:'media', edu:1, titles:['文案/客户专员','客户总监','创意总监/合伙人'],
    wl:[0.9,1.5,2.6], era:[[1925,1.0],[1960,1.15],[1990,1.1],[2025,1.0]], mu:50, sel:0.5, risk:1.1, hunt:true, campus:true,
    w:{ media:.4, create:.3, comm:.3 }, hours:y=>50, from:1925, to:2025,
    req:S=> S.year < 1960 ? (hasCred(S,'hs') ? null : '需要高中文凭') : (hasCred(S,'ba') ? null : '1960 年代以后广告公司一般要本科学历'),
    fA:[[1925,0.4],[1960,0.5],[1990,0.95]], mA:1,
    desc:'纽约麦迪逊大道的广告公司在 1950–60 年代电视普及时最风光（《广告狂人》的年代）。客户一走，整个组的人可能一起被裁。2000 年以后广告大量转到谷歌、脸书这些网络平台。' },
  consultant: { name:'管理咨询', icon:'🧭', field:'office', edu:3, titles:['咨询顾问','项目经理','合伙人'],
    wl:[1.35,2.4,5.0], era:[[1926,1.0],[1970,1.0],[2000,1.15],[2025,1.1]], mu:62, sel:0.25, risk:0.9, hunt:true, campus:true, expFields:['office','finance'],
    w:{ math:.35, comm:.3, lead:.2, office:.15 }, hours:y=>60, from:1926, to:2025,
    req:S=> S.edu >= 3 ? null : '需要本科学历（大咨询公司主要在名校和商学院招人）',
    fA:[[1926,0.05],[1965,0.1],[1980,0.5],[2000,0.85],[2025,0.95]], mA:1,
    desc:'麦肯锡 1926 年成立，波士顿咨询 1963 年、贝恩 1973 年。工资高、出差多（周一飞去客户那里，周四飞回来）。"非升即走"：每一级都要按时升上去，否则就得离开——离开的人很多去大公司当高管。' },
  datasci: { name:'数据科学家', icon:'📊', field:'code', edu:3, titles:['数据科学家','高级数据科学家','数据科学总监'],
    wl:[1.35,1.8,2.6], era:[[2010,1.05],[2025,1.0]], mu:56, sel:0.6, risk:0.7, hunt:true, campus:true, expFields:['code','sci'],
    w:{ code:.4, math:.5, comm:.1 }, hours:y=>45, from:2010, to:2025,
    req:S=> ((S.sk.code || 0) >= 35 && S.a.math >= 60) || hasCred(S,'ms') || hasCred(S,'phd') ? null : '需要编程 35 以上且数理 60 以上，或者理工科硕士/博士',
    fA:[[2010,0.4],[2025,0.45]], mA:1,
    desc:'2008 年前后才出现的职位名称，2012 年《哈佛商业评论》称它为"21 世纪最性感的工作"。用统计和编程从数据里找答案；2023 年以后科技公司裁员、AI 工具普及，新人越来越难找工作。' },
  architect: { name:'建筑师', icon:'🏛️', field:'eng', edu:3, titles:['实习建筑师','注册建筑师','事务所合伙人'],
    wl:[0.8,1.2,2.0], era:[[1925,1.3],[1950,1.2],[1970,1.15],[2000,1.05],[2025,1.0]], mu:54, sel:0.7, risk:1.2, licLv:true, campus:true, hunt:true,
    w:{ eng:.4, create:.4, math:.2 }, hours:y=>50, from:1925, to:2025,
    req:S=> hasCred(S,'ba:arch') ? null : (S.year < 1950 && (S.sk.eng || 0) >= 40 && S.a.create >= 55) ? null : '需要建筑专业本科（1950 年以前也可以在事务所当学徒入行：工程 40、创造力 55 以上）',
    fA:[[1925,0.15],[1970,0.25],[1990,0.6],[2025,0.85]], mA:1,
    desc:'大萧条时期建筑业几乎停摆，建筑师大批失业；二战后郊区和城市建设带来黄金时代。要实习约 3 年、考下执照，才能独立签图纸。' },
});
function pilotAgeLimit(y){ return y >= 2008 ? 65 : y >= 1960 ? 60 : 99; }

// ═════════ 晋升规则 ═════════
// mode：merit 论表现（和同级同事比）· seniority 论资历（按工龄排队）· exam 考试/执照 · upout 非升即走（只评一次，评不上就离开）· auto 满年限自动升
// base / off / lo / hi：晋升概率 = clamp(base × Φ((你的竞争力 − (行业平均 + off)) ÷ 15), lo, hi)；考试用 ÷12；资历制只要表现不太差就按 base
// how：怎么升 · share：多少人能升上去（有出处的写出处，估计的注明"估计"）· done / out：晋升 / 出局时的说法 · grace：出局后还能留几个季度 · lic：考过就算拿到执照
const LADDERS = {
  farmhand: [{ how:'懂行、肯干，农场主让你带其他雇工' }, { how:'替农场主经营整个农场；很多人攒钱、贷款自己买地' }],
  worker: [{ union:'seniority', how:'技术好就升熟练技工；有工会的工厂按工龄排队（资历制）', share:'有工会时：岗位空出来按工龄先后补上' },
           { how:'升为车间工头：进入管理层（1947 年起不再受工会合同保护）' }],
  clerk: [{ how:'打字快、少出错、会做事，升为主管文员' }, { how:'管理整个办公室' }],
  sales: [{ how:'业绩说话：卖得多就升' }, { how:'带一个销售团队' }],
  postal: [{ mode:'seniority', yrs:3, base:0.5, off:0, lo:0.05, hi:0.6, how:'公务员按工龄定级：干满年限、考评合格就升' },
           { mode:'exam', yrs:4, base:0.15, off:30, lo:0.01, hi:0.15, how:'参加主管的晋升考试，按成绩排名', done:'通过了主管晋升考试' }],
  teacher: [{ mode:'seniority', yrs:3, base:0.6, off:0, lo:0.05, hi:0.6, how:'公立学校按"工资表"涨薪：工龄每多一年加一级；试用 3 年左右转正' },
            { how:'当校长：要有管理经验，1950 年代以后一般还要有教育管理硕士和校长资格证', share:'全国约 9 万名公立学校校长、350 万名教师，大约 1 : 35（教育统计中心）' }],
  nurse: [{ how:'经验和临床能力' }, { how:'当护士长，管理一个病区' }],
  banker: [{ how:'柜员干得好升信贷员' }, { how:'管理一家分行' }],
  accountant: [{ mode:'exam', yrs:2, base:0.9, off:12, lo:0.05, hi:0.9, lic:true, done:'通过了注册会计师（CPA）考试',
                 how:'先工作一两年，再考注册会计师（CPA）：一共四科，考过才算正式的会计师', share:'2010 年代每科的通过率约一半（美国注册会计师协会）' },
               { how:'会计师事务所升合伙人：业务能力之外，还要能带来客户' }],
  engineer: [{ how:'项目做得好就升；考下职业工程师执照（PE）有帮助' }, { how:'负责整个部门或大项目的技术' }],
  coder: [{ how:'技术能力和做出来的东西' }, { how:'带技术团队，或者成为最资深的技术专家' }],
  manager: [{ how:'带好团队、完成业绩' }, { how:'进入公司高层：名额很少' }],
  finance: [{ how:'分析师干两三年，表现好的升职，其他人多数去读 MBA 或者转行' }, { how:'董事总经理：要能拉来大生意' }],
  lawyer: [{ yrs:3, how:'经验和能力' },
           { mode:'upout', yrs:5, base:0.5, off:36, lo:0.03, hi:0.5, grace:2, done:'被选为合伙人',
             out:'你没能升为合伙人。按律所"非升即走"的惯例（Cravath 制度），半年内要离开，去别的律所或公司做法务',
             how:'做满七八年律师后评一次合伙人，评不上就得离开（非升即走）', share:'大律所里只有一成多的新律师最终成为合伙人（估计）' }],
  wpa: [{ how:'干得好当工长' }, { how:'管理一个项目' }],
  doctor: [{ mode:'auto', yrs:3, done:'住院医师培训结束', how:'住院医师满 3 年自动成为主治医生', share:'1952 年起医学院毕业生通过全国"住院医师匹配"分配医院' },
           { how:'当科室主任：医术、科研和管理' }],
  police: [{ mode:'exam', yrs:4, base:0.55, off:12, lo:0.03, hi:0.55, done:'通过了巡佐晋升考试',
             how:'干满几年后参加公务员晋升考试：笔试成绩加上工龄、考评，按名次晋升', share:'大城市警局里大约每 7 名警员有 1 名巡佐（估计）' },
           { mode:'exam', yrs:5, base:0.12, off:30, lo:0.01, hi:0.12, done:'通过了警督考试', how:'再考警督；更高的职位（局长）由市长任命' }],
  firefighter: [{ mode:'exam', yrs:5, base:0.45, off:12, lo:0.03, hi:0.45, done:'通过了消防队长晋升考试', how:'干满年限后参加晋升考试，按名次和工龄晋升' },
                { mode:'exam', yrs:5, base:0.12, off:30, lo:0.01, hi:0.12, done:'通过了消防站长考试', how:'再考消防站长' }],
  trucker: [{ mode:'seniority', yrs:2, base:0.5, off:0, lo:0.05, hi:0.6, how:'车队按资历挑线路：老司机跑收入高的长途线' },
            { yrs:4, base:0.06, off:30, lo:0.005, hi:0.06, how:'当车队调度，或者贷款买自己的卡车当"车主司机"' }],
  electrician: [{ mode:'exam', yrs:4, base:1.1, off:0, lo:0.2, hi:0.95, lic:true, done:'学徒期满，考下了电工执照',
                  how:'学徒 4–5 年：白天跟师傅干活，晚上上课，期满考执照成为熟练电工', share:'1937 年《国家学徒法》建立了劳工部的注册学徒制度' },
                { mode:'exam', yrs:4, base:0.35, off:24, lo:0.03, hi:0.35, done:'考下了电工师傅执照', how:'再干几年可以考电工师傅执照，自己接工程、开公司' }],
  retail: [{ yrs:1, base:0.6, off:8, how:'零售业人员流动快，干得好一两年就能当部门主管' },
           { yrs:3, base:0.15, off:30, lo:0.01, hi:0.15, how:'当店长：管整家店的业绩和员工' }],
  restaurant: [{ yrs:1, base:0.6, off:8, how:'干得好就当领班，或者从厨工升厨师', share:'约三分之一的美国人第一份工作是在餐馆（全国餐馆协会）' },
               { yrs:3, base:0.15, off:30, lo:0.01, hi:0.15, how:'当餐厅经理；很多人攒钱自己开店' }],
  journalist: [{ yrs:3, how:'跑出好新闻、写出有名的报道就升' }, { yrs:5, how:'当主编：一家报社只有一个' }],
  pharmacist: [{ yrs:3, how:'积累经验：熟悉更多药物和病人，几年后成为资深药剂师' }, { yrs:4, base:0.15, off:30, lo:0.01, hi:0.15, how:'管理一家药房，或者自己开药店（1960 年代以前很多药剂师是自己开店的店主）' }],
  dentist: [{ yrs:2, base:0.7, off:0, lo:0.1, hi:0.7, how:'先在别人的诊所当助理牙医，攒够经验和钱就自己开业或买下诊所', share:'长期以来大多数牙医自己开诊所' },
            { yrs:5, base:0.15, off:24, lo:0.01, hi:0.15, how:'诊所做大，雇别的牙医' }],
  professor: [{ mode:'upout', yrs:6, base:1.1, off:12, lo:0.05, hi:0.9, grace:4, lic:true, done:'拿到了终身教职',
                out:'你没有拿到终身教职。按惯例你还能再教一年，之后必须离开这所大学（可以去别的学校重新开始，或者离开学术界）',
                how:'非升即走：入职第 6 年左右评终身教职，看论文和教学，评不上就得离开', share:'研究型大学里大约一半到三分之二的助理教授能拿到终身教职（估计）' },
              { yrs:6, base:0.4, off:30, lo:0.03, hi:0.4, how:'再过几年，学术成就够了就升正教授' }],
  scientist: [{ yrs:3, how:'研究做出成果就升' }, { yrs:5, base:0.06, off:36, lo:0.005, hi:0.06, how:'当实验室主任' }],
  pilot: [{ mode:'seniority', yrs:5, base:0.3, off:0, lo:0.05, hi:0.6, shock:true, done:'按资历排到了',
            how:'按资历（进公司的先后）排名：前面的人升完才轮到你。航空公司扩张时快，裁员时慢', share:'美国大航空公司的副驾驶通常要等 5–10 年才能升机长（估计）' },
          { mode:'seniority', yrs:8, base:0.25, off:12, lo:0.03, hi:0.4, shock:true, done:'资历够老了', how:'资历更老以后，可以挑飞宽体客机的国际航线（工资最高）' }],
  stewardess: [{ mode:'seniority', yrs:3, base:0.4, off:0, lo:0.05, hi:0.5, how:'按资历：老空乘先挑航线、当乘务长' },
               { yrs:5, base:0.05, off:30, lo:0.005, hi:0.05, how:'当乘务督导或培训主管' }],
  operator: [{ how:'接得快、少出错就升领班' }, { base:0.05, off:30, lo:0.005, hi:0.05, how:'管理整个电话局的接线员' }],
  miner: [{ mode:'seniority', yrs:2, base:0.5, off:0, lo:0.05, hi:0.6, how:'跟着老矿工学，按工龄升为熟练矿工或机器操作手' },
          { yrs:5, base:0.05, off:30, lo:0.005, hi:0.05, how:'当矿井工头（管理层，不再是工会会员）' }],
  domestic: [{ yrs:3, base:0.4, off:12, lo:0.02, hi:0.4, how:'在大户人家做久了、得到信任，升为管家' }, { yrs:5, how:'管理一个家政服务公司' }],
  realtor: [{ how:'看成交量：认识的人越多、口碑越好，成交越多' },
            { mode:'exam', yrs:3, base:0.4, off:24, lo:0.03, hi:0.4, done:'考下了房地产经纪商执照', how:'有几年经验以后可以考经纪商执照，自己开经纪公司' }],
  insurance: [{ how:'业绩说话：卖出去的保单越多越好' }, { yrs:5, base:0.06, off:30, lo:0.005, hi:0.06, how:'当分公司经理，带一队代理人' }],
  adman: [{ yrs:3, how:'拿下大客户、做出叫好的广告就升' }, { yrs:5, base:0.05, off:30, lo:0.005, hi:0.05, how:'当创意总监或合伙人' }],
  consultant: [{ mode:'upout', yrs:3, base:1.2, off:12, lo:0.05, hi:0.85, grace:2, done:'升为项目经理',
                 out:'你没有升上去。按咨询公司"非升即走"的惯例，半年内要离开（很多人去读 MBA，或者去客户公司做管理）',
                 how:'非升即走：两三年后评一次，评不上就得走', share:'大咨询公司每年约有两成员工离开，大多是没升上去的（估计）' },
               { mode:'upout', yrs:5, base:0.6, off:36, lo:0.03, hi:0.45, grace:2, done:'被选为合伙人',
                 out:'你没能升为合伙人，只能离开（很多人去大公司当高管）', how:'再过五六年评合伙人，评不上也得走', share:'大咨询公司只有不到一成的新人最终成为合伙人（估计）' }],
  datasci: [{ how:'做出能影响业务的模型和分析' }, { base:0.06, off:30, lo:0.005, hi:0.06, how:'带一个数据团队' }],
  architect: [{ mode:'exam', yrs:3, base:0.9, off:12, lo:0.05, hi:0.85, lic:true, done:'考下了注册建筑师执照',
                how:'在事务所实习约 3 年，再考注册建筑师执照（全国统一考试）', share:'执照考试各科的通过率约一半到三分之二（全国建筑师注册委员会）' },
              { yrs:6, base:0.05, off:30, lo:0.005, hi:0.05, how:'当事务所合伙人，或者自己开事务所' }],
};
for (const k in LADDERS) if (OCC[k]) OCC[k].ladder = LADDERS[k];
// 渠道相关的标记（老职业）
Object.assign(OCC.postal, { civil:true, noLateral:true });
Object.assign(OCC.accountant, { licLv:true, campus:true, hunt:true });
for (const k of ['sales','banker','engineer','coder','manager','finance','lawyer']) Object.assign(OCC[k], { campus:true, hunt:true });
for (const k of ['teacher','nurse','clerk']) OCC[k].campus = true;
OCC.worker.hall = true;

// ═════════ 历史上的行业冲击（招聘机会的乘数）和裁员潮（model.js 的 occShock / occLayoff 会调用） ═════════
function occShock2(key, t, inR){
  const pan = t >= 2020.25 && t < 2021;
  switch (key){
    case 'police':      return inR(1932,1934)?0.7 : inR(1965,1975)?1.3 : inR(1995,1999)?1.4 : inR(2020,2023)?1.3 : 1;   // 1994 年"10 万警察"计划；2020 年后招不到人
    case 'firefighter': return inR(1932,1934)?0.7 : 1;
    case 'trucker':     return inR(1930,1933)?0.6 : inR(1942,1945)?1.3 : inR(1956,1972)?1.3 : inR(1980,1982)?0.7 : inR(2008,2009)?0.6 : inR(2021,2022)?1.4 : 1;
    case 'electrician': return inR(1930,1935)?0.4 : inR(1942,1944)?1.3 : inR(1946,1960)?1.3 : inR(1974,1975)?0.7 : inR(1980,1982)?0.7 : inR(2008,2011)?0.5 : inR(2021,2024)?1.3 : 1;
    case 'retail':      return inR(1930,1933)?0.7 : inR(1950,1979)?1.2 : inR(2008,2009)?0.7 : inR(2017,2019)?0.8 : pan ? 0.5 : 1;
    case 'restaurant':  return inR(1930,1933)?0.6 : inR(1955,1999)?1.2 : pan ? 0.3 : inR(2021,2022)?1.5 : 1;
    case 'journalist':  return inR(1930,1933)?0.7 : inR(1946,1970)?1.1 : inR(2001,2002)?0.8 : t >= 2008 ? 0.5 : 1;
    case 'pharmacist':  return inR(1990,2010)?1.3 : t >= 2016 ? 0.85 : 1;
    case 'dentist':     return 1.2;
    case 'professor':   return inR(1930,1935)?0.7 : inR(1946,1949)?1.4 : inR(1955,1972)?1.6 : inR(1973,1985)?0.6 : inR(2008,2012)?0.7 : t >= 2013 ? 0.75 : 1;
    case 'scientist':   return inR(1942,1945)?1.5 : inR(1957,1968)?1.6 : inR(1970,1972)?0.5 : inR(1990,1993)?0.8 : 1;
    case 'pilot':       return inR(1942,1945)?0.3 : inR(1946,1948)?1.3 : inR(1960,1968)?1.6 : inR(1970,1972)?0.4 : inR(1978,1980)?1.3 : inR(1981,1982)?0.6
                             : inR(1991,1992)?0.6 : inR(2001,2005)?0.3 : inR(2008,2010)?0.5 : inR(2015,2019)?1.4 : t >= 2020.25 && t < 2022 ? 0.2 : inR(2022,2023)?1.8 : 1;
    case 'stewardess':  return inR(1942,1945)?0.6 : inR(1960,1968)?1.5 : inR(1970,1972)?0.5 : inR(1978,1980)?1.3 : inR(2001,2005)?0.4 : inR(2008,2010)?0.6 : t >= 2020.25 && t < 2022 ? 0.2 : inR(2022,2023)?1.6 : 1;
    case 'operator':    return t < 1950 ? 1 : t < 1965 ? 0.75 : t < 1980 ? 0.5 : 0.3;
    case 'miner':       return inR(1930,1939)?0.5 : inR(1942,1945)?1.3 : inR(1950,1960)?0.5 : inR(1974,1979)?1.4 : inR(1983,1999)?0.7 : inR(2012,2016)?0.4 : t >= 2017 ? 0.6 : 1;
    case 'domestic':    return inR(1942,1945)?0.6 : t >= 1960 ? 0.8 : 1;
    case 'realtor':     return inR(1930,1935)?0.3 : inR(1946,1960)?1.3 : inR(1980,1982)?0.6 : inR(2003,2006)?1.6 : inR(2007,2011)?0.4 : inR(2020,2021)?1.4 : inR(2023,2024)?0.6 : 1;
    case 'insurance':   return inR(1930,1933)?0.8 : inR(1946,1970)?1.2 : 1;
    case 'adman':       return inR(1930,1933)?0.6 : inR(1950,1970)?1.4 : inR(2001,2002)?0.6 : inR(2008,2009)?0.6 : 1;
    case 'consultant':  return inR(1930,1938)?0.6 : inR(1960,1970)?1.3 : inR(1980,2000)?1.4 : inR(2001,2002)?0.6 : inR(2008,2009)?0.6 : inR(2023,2024)?0.6 : 1;
    case 'datasci':     return inR(2012,2021)?1.5 : inR(2023,2024)?0.7 : 1;
    case 'architect':   return inR(1930,1935)?0.3 : inR(1946,1960)?1.4 : inR(1974,1975)?0.7 : inR(1980,1982)?0.7 : inR(2008,2011)?0.4 : 1;
  }
  return 1;
}
function occLayoff2(key, t, inR){
  const pan = t >= 2020.25 && t < 2020.75;
  switch (key){
    case 'realtor':     return inR(1930,1933)?2.5 : inR(2007,2010)?2.5 : 1;
    case 'architect':   return inR(1930,1933)?3 : inR(2008,2010)?2.5 : 1;
    case 'journalist':  return t >= 2008 ? 2.5 : 1;
    case 'pilot': case 'stewardess': return inR(1970,1971)?2 : inR(2001,2002)?3 : pan ? 3 : 1;
    case 'miner':       return inR(1950,1960)?2 : inR(2012,2016)?2 : 1;
    case 'operator':    return t >= 1960 ? 1.5 : 1;
    case 'consultant':  return inR(2001,2002)?2 : 1;
    case 'datasci':     return inR(2023,2023)?1.8 : 1;
    case 'electrician': return inR(1930,1933)?2.5 : inR(2008,2010)?2 : 1;
    case 'restaurant':  return pan ? 5 : 1;
    case 'retail':      return pan ? 3 : 1;
    case 'trucker':     return inR(1980,1982)?1.6 : 1;
    case 'adman':       return inR(2001,2002)?2 : inR(2008,2009)?1.8 : 1;
  }
  return 1;
}
// 婚姻禁令（model.js 的 marriageBar 会先问这里）
function marriageBar2(y, key){
  if (key === 'stewardess') return y < 1968 ? { hire:0, fire:1 } : { hire:1, fire:0 };
  if (key === 'operator') return { hire: 1 - tbl([[1925,0.3],[1931,0.45],[1940,0.45],[1946,0.25],[1955,0]], y), fire: tbl([[1925,0.25],[1931,0.35],[1940,0.35],[1946,0.15],[1955,0]], y) };
  return null;
}

// ═════════ 工作中的能力成长、配偶的职业分布 ═════════
Object.assign(JOB_GROWTH, {
  police:[['health',0.1],['comm',0.1]], firefighter:[['health',0.3]], trucker:[], electrician:[['math',0.1]], retail:[['comm',0.2]], restaurant:[['comm',0.15]],
  journalist:[['comm',0.4],['create',0.2],['net',0.2]], pharmacist:[['math',0.1]], dentist:[['rep',0.2]], professor:[['create',0.3],['comm',0.2],['rep',0.2]],
  scientist:[['math',0.2],['create',0.3]], pilot:[['lead',0.1]], stewardess:[['comm',0.3]], operator:[['comm',0.1]], miner:[], domestic:[['home',0.5]],
  realtor:[['comm',0.4],['net',0.3],['fin',0.1]], insurance:[['comm',0.4],['fin',0.2]], adman:[['create',0.4],['comm',0.3]],
  consultant:[['lead',0.3],['comm',0.3],['math',0.15]], datasci:[['math',0.25],['create',0.1]], architect:[['create',0.4],['math',0.1]],
});
// 各职业的女性占比（人口普查各年职业统计，近似）、相对的从业人数、学历
Object.assign(OCC_FS, {
  police:[[1925,0.01],[1970,0.02],[1980,0.06],[2000,0.12],[2025,0.14]], firefighter:[[1925,0.001],[1980,0.01],[2000,0.03],[2025,0.05]],
  trucker:[[1925,0.01],[1980,0.03],[2000,0.05],[2025,0.08]], electrician:[[1925,0.003],[1980,0.01],[2000,0.02],[2025,0.03]],
  retail:[[1925,0.35],[1950,0.5],[1980,0.55],[2025,0.5]], restaurant:[[1925,0.5],[1950,0.6],[2025,0.55]],
  journalist:[[1925,0.2],[1970,0.3],[1990,0.45],[2025,0.5]], pharmacist:[[1925,0.03],[1970,0.12],[1990,0.35],[2010,0.55],[2025,0.6]],
  dentist:[[1925,0.03],[1970,0.03],[1990,0.1],[2010,0.25],[2025,0.37]], professor:[[1925,0.3],[1950,0.23],[1970,0.25],[1990,0.35],[2010,0.45],[2025,0.5]],
  scientist:[[1925,0.05],[1970,0.1],[1990,0.25],[2025,0.4]], pilot:[[1925,0],[1973,0.001],[1990,0.03],[2025,0.06]],
  stewardess:[[1925,1],[1971,1],[1980,0.85],[2000,0.75],[2025,0.75]], operator:[[1925,0.98],[1973,0.95],[2000,0.85]],
  miner:[[1925,0],[1973,0.005],[1980,0.02],[2025,0.05]], domestic:[[1925,0.9],[1970,0.95],[2025,0.9]],
  realtor:[[1925,0.1],[1970,0.35],[1990,0.5],[2025,0.6]], insurance:[[1925,0.08],[1970,0.15],[1990,0.4],[2025,0.5]],
  adman:[[1925,0.15],[1970,0.25],[2000,0.5],[2025,0.55]], consultant:[[1925,0.01],[1970,0.05],[1990,0.25],[2025,0.4]],
  datasci:[[2010,0.25],[2025,0.3]], architect:[[1925,0.02],[1970,0.04],[1990,0.15],[2025,0.3]],
});
Object.assign(OCC_SIZE, { police:0.15, firefighter:0.08, trucker:0.6, electrician:0.25, retail:1.0, restaurant:0.9, journalist:0.06, pharmacist:0.08, dentist:0.07,
  professor:[[1925,0.05],[1970,0.15],[2025,0.2]], scientist:0.12, pilot:0.04, stewardess:0.03, operator:[[1925,0.5],[1950,0.5],[1970,0.2],[1990,0.05],[2000,0.02]],
  miner:[[1925,0.5],[1950,0.3],[1980,0.15],[2025,0.04]], domestic:[[1925,1.2],[1940,1.2],[1960,0.6],[1980,0.25],[2025,0.15]], realtor:0.2, insurance:0.2, adman:0.08,
  consultant:[[1925,0.01],[1970,0.05],[2000,0.15],[2025,0.2]], datasci:0.05, architect:0.06 });
Object.assign(OCC_EDU, { police:1, firefighter:1, trucker:0, electrician:1, retail:0, restaurant:0, journalist:3, pharmacist:3, dentist:5, professor:5, scientist:3,
  pilot:2, stewardess:1, operator:0, miner:0, domestic:0, realtor:1, insurance:1, adman:3, consultant:3, datasci:4, architect:3 });
Object.assign(WORKPLACE, { police:'public', firefighter:'public', trucker:'road', electrician:'build', retail:'store', restaurant:'store', journalist:'media', adman:'media',
  pharmacist:'hospital', dentist:'hospital', professor:'campus', scientist:'tech', datasci:'tech', pilot:'air', stewardess:'air', operator:'office', miner:'mine',
  domestic:'house', realtor:'office', insurance:'office', consultant:'office', architect:'build' });
Object.assign(WP_OCCS, { public:['police','firefighter','clerk','postal'], road:['trucker','worker','clerk'], build:['electrician','worker','architect','engineer'],
  store:['retail','restaurant','clerk','manager','sales'], media:['journalist','adman','clerk','sales'], campus:['professor','scientist','clerk','teacher'],
  air:['pilot','stewardess','clerk','engineer'], mine:['miner','worker','engineer'], house:['domestic','trucker'] });
WP_OCCS.office.push('operator', 'realtor', 'insurance', 'consultant');
WP_OCCS.hospital.push('pharmacist', 'dentist');
WP_OCCS.tech.push('scientist', 'datasci');

// ═════════ 入行渠道 ═════════
const JCH = {
  ad:     { icon:'📰', name: y => y < 1995 ? '看招聘广告、直接上门' : y < 2003 ? '网上招聘网站' : '招聘网站和领英' },
  ref:    { icon:'🤝', name:'熟人推荐' },
  exam:   { icon:'📝', name:'公务员考试' },
  campus: { icon:'🎓', name:'校园招聘' },
  hall:   { icon:'✊', name:'工会学徒' },
  agency: { icon:'🏛️', name:'公共职业介绍所' },
  hunter: { icon:'🎯', name:'猎头' },
  mil:    { icon:'🎖️', name:'军队飞行员出身' },
};
const jchName = (k, y = S.year) => typeof JCH[k].name === 'function' ? JCH[k].name(y) : JCH[k].name;
// 在某一行做到过的最高一级（看简历）
function bestLevel(st, key){
  let b = st.job && st.job.key === key ? st.job.level : -1;
  for (const c of st.cv || []) if (c.t === 'job' && c.key === key) b = Math.max(b, c.level, c.level1 ?? c.level);
  return b;
}
// 毕业一年以内（校园招聘）
const GRAD_KEYS = ['state','elite','mba','ms','law','phd','pharm','dds','cc','nursing','normal','bizcol'];
function recentGrad(st){
  const e = [...(st.cv || [])].reverse().find(c => c.t === 'edu' && !c.dropped && GRAD_KEYS.includes(c.key));
  return e && qi(e.y1, e.q1) >= qi(st.year, st.q) - 4 ? e : null;
}
const isVet = st => !!(st.flags.vet && st.flags.vet.branch !== 'co');
const expYears = (st, key) => { const o = OCC[key]; return (o.expFields || [o.field]).reduce((a, f) => a + fieldYears(st, f), 0); };
// 猎头：在相关行业做满 8 年、现在在这一行（或相关行业）至少是中级，猎头会来挖你；做到过高级（或者做满 12 年）可以直接应聘高级岗位
// 要执照的行业（注册会计师、注册建筑师）：没考过执照，猎头也帮不了
function hunterLv(st, key){
  const o = OCC[key]; if (!o.hunt || o.noLateral || st.year < 1953) return 0;
  const j = st.job; if (!j || j.suspended || j.level < 1) return 0;
  if (!(o.expFields || [o.field]).includes(OCC[j.key].field)) return 0;
  if (o.licLv && bestLevel(st, key) < 1) return 0;
  const yrs = expYears(st, key); if (yrs < 8) return 0;
  return j.level >= 2 || bestLevel(st, key) >= 2 || yrs >= 12 ? 2 : 1;
}
function jobChans(st, key){
  const o = OCC[key], Y = st.year, out = [];
  if (o.civil){
    const vet = isVet(st), pur = vet && st.flags.purple;
    out.push({ k:'exam', ok:true, b: pur ? 10 : vet ? 5 : 0, note: vet ? (pur ? '负伤退伍军人 +10 分' : '退伍军人 +5 分') : '按考试成绩排名录取',
      data:'1883 年《彭德尔顿法》建立了按考试录用公务员的制度；1944 年《退伍军人优先法》规定退伍军人考试加 5 分、伤残退伍军人加 10 分。很多州的警察、消防员招聘也照此办理。' });
  } else out.push({ k:'ad', ok:true, b:0, note:'没有加分', data:'1973 年劳工统计局的调查：约三分之二的求职者直接上门找雇主，其中约一半靠这个找到了工作。' });
  // 熟人推荐：人脉或社团（取最好的一个）
  const netB = st.a.net >= 80 ? 10 : st.a.net >= 60 ? 5 : 0;
  const org = typeof orgRefBonus === 'function' ? orgRefBonus(key) : { b:0, src:null };
  const ctc = typeof contactRefBonus === 'function' ? contactRefBonus(key) : { b:0, src:null };   // 具体的熟人（elite.js）
  let rb = Math.max(netB, org.b, ctc.b);
  const src = rb === 0 ? null : ctc.b > Math.max(netB, org.b) ? ctc.src : org.b > netB ? (typeof orgName === 'function' ? orgName(org.src) : org.src) : `人脉 ${Math.round(st.a.net)}`;
  if (o.civil && Y >= 1940) rb = Math.round(rb / 2);
  out.push({ k:'ref', ok: rb > 0, b: rb, src, note: rb > 0 ? `+${rb} 分（${src}）` : '人脉 60 以上，或者参加和这一行有关的社团（🤝 圈子），或者有这一行的熟人（💎 人脉与地位）',
    data:'1973 年劳工统计局的调查：约 26% 的人是靠亲友介绍找到工作的。' + (o.civil ? '公务员按考试录用，1940 年代以后熟人的作用小了很多（之前警察局、消防局的职位常常靠政治关系）。' : '') });
  if (o.campus){
    const g = Y >= 1950 ? recentGrad(st) : null;
    const b = g ? 4 + (g.elite ? 4 : 0) + (['mba','law','phd','ms'].includes(g.key) ? 2 : 0) : 0;
    out.push({ k:'campus', ok: !!g, b, note: Y < 1950 ? '1950 年代以后才普遍' : g ? `+${b} 分${g.elite ? '（名校的招聘会最多）' : ''}` : '只有毕业一年以内的大学生、研究生能参加',
      data:'二战以后，大公司每年春天到大学开招聘会、面试应届生；1956 年成立了全国性的大学就业协会。名校和商学院的招聘最多。' });
  }
  if (o.hall){
    const d = typeof unionDensity === 'function' ? unionDensity(key, Y) : 0, ok = Y >= 1935 && d >= 0.2, past = st.cv.some(c => c.t === 'job' && c.union);
    const b = ok ? 4 + (st.bg === 'work' ? 2 : 0) + (past ? 3 : 0) : 0;
    out.push({ k:'hall', ok, b, note: ok ? `+${b} 分${st.bg === 'work' ? '（工人家庭：家里有人在工会）' : ''}${past ? '（你以前是工会会员）' : ''}` : Y < 1935 ? '1935 年《瓦格纳法》以后工会才普遍' : `这一行现在只有约 ${Math.round(d * 100)}% 的岗位有工会`,
      data:'1937 年《国家学徒法》建立了劳工部的注册学徒制度，建筑业等行业的学徒多由工会和雇主联合招收；很长一段时间里，老会员介绍自家子弟的情况很常见。' });
  }
  if (o.edu <= 1 && !o.civil && !o.hunt){
    const ok = Y >= 1933 && !st.job;
    out.push({ k:'agency', ok, b: ok ? 2 : 0, note: Y < 1933 ? '1933 年才建立' : ok ? '+2 分' : '失业的时候才去',
      data:'1933 年《瓦格纳—佩塞法》建立了全国的公共职业介绍所（"美国就业服务"）；领失业保险的人要到这里登记找工作。' });
  }
  if (o.hunt){
    const lv = hunterLv(st, key);
    out.push({ k:'hunter', ok: lv > 0, b: lv ? 3 : 0, lv, note: Y < 1953 ? '1953 年以后才有专门的猎头公司' : lv ? `+3 分${lv === 2 ? `，还能直接应聘${o.titles[2]}` : ''}` : o.licLv && Y >= 1953 && bestLevel(st, key) < 1 ? `要先考下执照、做到${o.titles[1]}` : '要在这一行（或相关行业）做满 8 年、现在至少是中级',
      data:'1953 年海德思哲（Heidrick & Struggles）成立，猎头逐渐成为一个行业，专门替公司挖已经在职的中高层。' });
  }
  if (key === 'pilot'){
    const ok = !!(st.flags.vet && st.flags.vet.pilot);
    out.push({ k:'mil', ok, b: ok ? 10 : 0, note: ok ? '+10 分（不用另考民航执照）' : '在海军/空军服役时被选去学飞行的人',
      data:'二战以后的几十年里，美国航空公司的飞行员大多来自空军和海军；1990 年代以后军队飞行员减少，民航飞行学校出身的越来越多。' });
  }
  for (const c of out){ c.icon = JCH[c.k].icon; c.name = jchName(c.k, Y); }
  return out;
}
function bestJobChan(st, key){
  let best = null;
  for (const c of jobChans(st, key)) if (c.ok && (!best || c.b > best.b)) best = c;
  return best;
}

// ═════════ 各职业的特殊规定（engine.js 的 jobProgress 每季先调用；返回 true 表示丢了工作） ═════════
function jobRules(M, notes, important, lessons){
  const j = S.job, Y = S.year;
  if (j.terminal && nowQ() >= j.terminal){
    const t = curTitle(); loseJob('upout'); fitTime();
    important.push(`🚪 你作为${t}的最后一段合同到期，离开了这家单位。去"求职市场"找下一份工作吧。`);
    return true;
  }
  if (j.key === 'stewardess' && S.gender === 'F' && Y >= 1953 && Y < 1968 && S.age >= 32){
    const t = curTitle(); loseJob('agelimit'); fitTime();
    important.push(`✈️ 航空公司规定空乘到 32 岁就要"退休"，你只好离开了${t}的岗位。（这类年龄限制 1968 年前后才被平等就业委员会认定为性别歧视、陆续取消。）`);
    return true;
  }
  if (j.key === 'pilot' && S.age >= pilotAgeLimit(Y)){
    const t = curTitle(); loseJob('retired'); fitTime();
    important.push(`✈️ 按联邦航空局的规定，航空公司飞行员 ${pilotAgeLimit(Y)} 岁必须停飞。你从${t}的位置上退了下来。`);
    return true;
  }
  if (j.key === 'miner') addA('health', Y < 1970 ? -0.15 : -0.06);          // 煤尘：黑肺病
  if (OCC_DEATH[j.key] && !S.flags.safetyLesson){ S.flags.safetyLesson = 1; if (lessons) lessons.push('职业安全'); }
  return false;
}

// ═════════ 因工死亡（life.js 每季调用） ═════════
// 每年每 10 万名从业者的因工死亡人数（煤矿：矿山安全与健康管理局的历年矿难死亡人数 ÷ 从业人数；其他为估计值）
const OCC_DEATH = {
  miner:       [[1925,0.0033],[1930,0.0032],[1940,0.0026],[1950,0.0014],[1960,0.0017],[1970,0.0018],[1977,0.0011],[1980,0.0006],[1990,0.00045],[2000,0.00035],[2010,0.00035],[2020,0.00012],[2025,0.0001]],
  police:      [[1925,0.0018],[1935,0.0012],[1950,0.0008],[1970,0.0005],[1990,0.0003],[2010,0.0002],[2025,0.0002]],
  firefighter: [[1925,0.001],[1970,0.0005],[2000,0.0003],[2025,0.0002]],
  trucker:     [[1925,0.0006],[1970,0.0004],[2000,0.0003],[2025,0.00025]],
  pilot:       [[1927,0.006],[1940,0.002],[1950,0.001],[1960,0.0006],[1980,0.0002],[2000,0.00005],[2025,0.00002]],
};
const OCC_DEATH_TXT = { miner:'在矿难中遇难', police:'因公殉职', firefighter:'在火场殉职', trucker:'死于车祸', pilot:'死于飞行事故' };
const occDeathRate = (key, y) => OCC_DEATH[key] ? tbl(OCC_DEATH[key], y) : 0;
function occDeath(important){
  const j = S.job; if (!j || j.suspended) return false;
  const r = occDeathRate(j.key, S.year); if (!r || RNG() >= r / 4) return false;
  const what = OCC_DEATH_TXT[j.key];
  S.dead = { cause:'work', what, key:j.key, y:S.year, q:S.q, age:S.age };
  addMark('death', what);
  important.push(`🕯️ ${S.name}${what}，终年 ${S.age} 岁。（${S.year} 年，美国的${OCC[j.key].name}每年每 10 万人中约有 ${Math.round(r * 1e5)} 人因工死亡。）`);
  return true;
}

// ═════════ 军队飞行员（family.js 的 discharge 调用） ═════════
// 海军/空军里，数理、健康够好、学历够的人有机会被选去学飞行（二战、朝鲜战争时高中毕业也行）
function milPilotRoll(m, important){
  if (m.branch !== 'navy') return false;
  const okEdu = S.edu >= 2 || hasCred(S, 'ba') || ((m.war === 'ww2' || m.war === 'korea') && hasCred(S, 'hs'));
  if (!okEdu || S.a.health < 55 || S.a.math < 55 || RNG() >= 0.25) return false;
  S.sk.avi = Math.max(S.sk.avi || 0, 55);
  important.push('✈️ 服役期间你被选去参加飞行训练，当了几年军队飞行员。退伍以后可以直接去航空公司应聘（"军队飞行员出身"渠道）。');
  return true;
}

// ═════════ 知识点 ═════════
Object.assign(CONCEPTS, {
  '内部劳动力市场': { year:1950, title:'晋升阶梯',
    why:'大公司、政府和有工会的单位里，大多数中高级职位不对外招人，而是从内部一级一级提拔，经济学家把这叫"内部劳动力市场"（Doeringer & Piore 1971）。提拔的规则各不相同：有的看表现，有的按资历排队（航空公司、有工会的工厂、公务员），有的要考执照（会计、建筑、电工），有的"非升即走"（大学、律所、咨询公司）。所以选职业时，除了起薪，还要看这一行往上走的路有多宽、靠什么往上走。' },
  '非升即走': { year:1940, title:'非升即走',
    why:'大学的终身教职、律所和咨询公司的合伙人都是"非升即走"：在规定的年限内升上去，就有长期的保障和高收入；升不上去就得离开。1940 年美国大学教授协会的声明把助理教授的试用期定为最多 7 年；律所的这套做法来自 20 世纪初纽约的 Cravath 律所。好处是逼着每个人拼命，坏处是很多人中途出局。' },
  '执照与职业门槛': { year:1950, title:'职业执照',
    why:'医生、律师、会计师、建筑师、电工、药剂师、房产经纪人……很多职业要考执照才能做。执照能保护消费者，也会把竞争者挡在门外、抬高这一行的收入。1950 年代约 5% 的美国劳动者需要执照，2000 年代后期约三成（Kleiner & Krueger）。' },
  '职业安全': { year:1970, title:'职业安全',
    why:'1925 年美国约有 2,500 名煤矿工人死于矿难。之后几十年，工会的抗争、1969 年《联邦煤矿健康与安全法》和 1970 年《职业安全与健康法》（成立了职业安全与健康管理局 OSHA）让工伤死亡大幅减少。危险职业的工资往往更高一些，经济学家把这叫"补偿性工资差异"。' },
});
