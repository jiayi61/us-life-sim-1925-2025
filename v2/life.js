// ═══════════════════════════════════════════════════════════════
// v2 第三阶段：消费档次 · 颜值 · 寿命（真实生命表）· 人寿保险 · 结局评分
// 依赖 engine.js / family.js；这里不碰页面（DOM），方便在 node 里测试
// ═══════════════════════════════════════════════════════════════

// ═════════ 同时代普通家庭的开支结构 ═════════
// 劳工统计局（BLS）消费调查。单位：占"不含个人保险和养老金"的总开支的百分比
//   1917–19、1934–36、1950、1960–61、1972–73、1984–85、1996–97、2002–03 年：BLS Report 991《美国消费 100 年》（2006）
//   2025 年：BLS 消费支出调查（CE）2025 年数据
// 服饰形象 = 服装 + 个人护理；教育培训 = 阅读 + 教育；其他 = 烟草 + 杂项；1917–19 年的杂项按 1934–36 年的比例拆分
// 旅行没有单独统计（分散在交通、住宿、餐饮里）：按 0.3%（1918）→ 2.8%（2025）估算，从交通、饮食、住房里拆出来（近似）
const CE_PTS = [1918.5, 1935, 1950, 1960.5, 1972.5, 1984.5, 1996.5, 2002.5, 2025];
const CE_LABEL = ['1917–19', '1934–36', '1950', '1960–61', '1972–73', '1984–85', '1996–97', '2002–03', '2025'];
const CE_RAW = {
  food:   [38.2, 33.6, 30.1, 24.6, 19.4, 17.8, 16.2, 15.5, 15.7],
  house:  [23.3, 32.0, 26.1, 27.9, 29.1, 33.2, 35.3, 36.4, 38.7],
  look:   [18.4, 12.6, 13.1, 12.5,  9.2,  8.0,  7.3,  6.1,  4.2],
  car:    [ 7.4,  8.3, 12.8, 13.9, 18.2, 21.4, 20.6, 21.2, 18.8],
  health: [ 3.5,  3.9,  5.0,  6.2,  6.0,  5.2,  5.8,  6.5,  9.0],
  fun:    [ 4.8,  5.4,  4.2,  3.8,  8.1,  5.2,  5.8,  5.7,  5.7],
  read:   [0.45,  0.5,  1.5,  1.9,  1.7,  2.2,  2.3,  2.3,  2.4],
  give:   [ 1.4,  1.6,  4.2,  5.3,  5.8,  3.5,  3.1,  3.6,  3.1],
  other:  [ 1.9,  2.1,  3.1,  3.8,  2.5,  3.4,  3.6,  2.7,  2.4],
};
const TRAVEL_EST = [0.3, 0.6, 1.2, 1.6, 2.0, 2.3, 2.5, 2.5, 2.8];
const CE_CACHE = {};
function ceShare(y){
  if (CE_CACHE[y]) return CE_CACHE[y];
  const f = arr => tbl(CE_PTS.map((x, i) => [x, arr[i]]), y);
  const tr = f(TRAVEL_EST);
  const sh = { house: f(CE_RAW.house) - 0.25 * tr, food: f(CE_RAW.food) - 0.25 * tr, car: f(CE_RAW.car) - 0.5 * tr, look: f(CE_RAW.look),
    health: f(CE_RAW.health), read: f(CE_RAW.read), fun: f(CE_RAW.fun), travel: tr, give: f(CE_RAW.give), other: f(CE_RAW.other) };
  const tot = Object.values(sh).reduce((a, b) => a + b, 0);
  for (const k in sh) sh[k] /= tot;
  return (CE_CACHE[y] = sh);
}
// 离某一年最近的那次调查
function ceNear(y){
  let i = 0; for (let j = 1; j < CE_PTS.length; j++) if (Math.abs(CE_PTS[j] - y) < Math.abs(CE_PTS[i] - y)) i = j;
  return { label: CE_LABEL[i], exact: Math.abs(CE_PTS[i] - y) <= 1 };
}

// ═════════ 消费的 9 个板块（恋爱、孩子的开支在"💞 恋爱"和"🏠 家庭"里安排） ═════════
const SPEND = {
  house:  { name:'住房', icon:'🏠', tiers:{ low:'挤一点的房子、旧家具', norm:'和同等收入的家庭差不多', high:'更大更好的房子、像样的家具', lux:'豪宅、名贵家具、请佣人' },
            fx:'心情；健康只在住房条件差的年代受影响（1940 年 45% 的住房没有完整的室内卫生设施，1990 年只剩 1%）；租房的话房租跟着变' },
  food:   { name:'饮食', icon:'🍲', tiers:{ low:'精打细算，少吃肉', norm:'和同等收入的家庭差不多', high:'常下馆子，吃得讲究', lux:'高级餐厅、请厨师' },
            fx:'健康、心情' },
  car:    { name:'交通', icon:'🚗', tiers:{ low:'不买车，坐公交或走路', norm:'和同等收入的家庭差不多', high:'新车，几年一换', lux:'豪车、司机' },
            fx:'心情；1950 年以后没有车很费精力' },
  look:   { name:'服饰形象', icon:'👔', tiers:{ low:'旧衣服缝缝补补', norm:'和同等收入的家庭差不多', high:'体面的衣服，常去理发店', lux:'定制服装、名牌、美容院' },
            fx:'颜值（穿着打扮，花多少就有多少，停了就没了）' },
  health: { name:'健康医疗', icon:'💊', tiers:{ low:'能不看医生就不看', norm:'和同等收入的家庭差不多', high:'定期体检、找好医生', lux:'顶级医院、私人医生' },
            fx:'健康、寿命' },
  read:   { name:'教育培训', icon:'📚', tiers:{ low:'不买书报', norm:'和同等收入的家庭差不多', high:'订报刊、买书、上课', lux:'大量买书、请家教、上各种课' },
            fx:'学习速度（自学、读书、工作中长能力都更快）' },
  fun:    { name:'社交娱乐', icon:'🎭', tiers:{ low:'几乎不出去玩', norm:'和同等收入的家庭差不多', high:'常看电影、听音乐会、请客吃饭', lux:'俱乐部、派对、昂贵的爱好' },
            fx:'心情、人脉' },
  travel: { name:'旅行', icon:'✈️', tiers:{ low:'不出远门', norm:'和同等收入的家庭差不多', high:'每年去度假', lux:'出国旅行、豪华度假' },
            fx:'心情、人脉、创造力（见识）' },
  give:   { name:'慈善', icon:'🎁', tiers:{ none:'一分不捐', norm:'和同等收入的家庭差不多', high:'慷慨捐助', tithe:'税后收入的 10% 给教会或慈善（什一奉献）' },
            fx:'心情（助人的快乐）、声誉、人脉' },
};
const SPEND_KEYS = Object.keys(SPEND);
const TIERS = ['low', 'norm', 'high', 'lux'];
const TIER = { low:{ name:'节省', m:0.6 }, norm:{ name:'普通', m:1 }, high:{ name:'讲究', m:1.6 }, lux:{ name:'奢侈', m:3 } };
const GIVE_TIERS = ['none', 'norm', 'high', 'tithe'];
const GIVE_TIER = { none:{ name:'不捐', m:0 }, norm:{ name:'普通', m:1 }, high:{ name:'慷慨', m:2.5 }, tithe:{ name:'什一奉献', m:null } };
const tierName = (k, t) => (k === 'give' ? GIVE_TIER : TIER)[t].name;
// 租房的房租跟着住房档次变（房子大小、地段），但比其他开支变得少
const RENT_M = { low:0.72, norm:1, high:1.45, lux:2.4 };
// 住房开支里，房租（或自有住房的居住成本）约占六成，其余是水电、家具和家务用品（BLS 2025：住房 38.7% 中"居所"约 22.5%，近似）
const SHELTER = 0.58;
function defaultSpend(){ const o = {}; for (const k of SPEND_KEYS) o[k] = 'norm'; return o; }
const ECOST_SPEND = 3;

// 把消费档次套到"同类家庭的典型消费"上（engine.js 的 livingInfo 最后会调用这里）
function applySpend(li){
  ensureLife();
  const ins = insPremiumAnnual(), botox = botoxAnnual();
  if (li.kind !== 'normal' && li.kind !== 'floor') return ins + botox ? { ...li, ins, botox, C: li.C + ins + botox } : li;   // 住父母家、住校、单身服役：家里的开销不归你管
  const sel = S.spend, sh = ceShare(S.year);
  const w = {}; let wsum = 0;
  for (const k of SPEND_KEYS){ w[k] = k === 'house' ? sh.house * (1 - SHELTER) : sh[k]; wsum += w[k]; }
  wsum += sh.other;
  const cats = {}; let other = 0, num = 0, den = 0;
  for (const k of SPEND_KEYS){
    const base = li.other * w[k] / wsum;
    let m, amt;
    if (k === 'give' && sel.give === 'tithe'){ amt = 0.1 * Math.max(0, li.at); m = base > 0 ? amt / base : 1; }
    else { m = (k === 'give' ? GIVE_TIER : TIER)[sel[k]].m; amt = base * m; }
    cats[k] = { base, amt, m, share: sh[k], tier: sel[k] };
    other += amt;
    if (k !== 'give'){ num += w[k] * m; den += w[k]; }
  }
  const oth = li.other * sh.other / wsum; other += oth;
  const avgM = num / den, rentM = RENT_M[sel.house] || 1;
  const rent = li.rent * rentM, wealthC = (li.wealthC || 0) * avgM;
  return { ...li, rent, other, wealthC, ins, botox, C: other + rent + wealthC + ins + botox, cats, oth, avgM, rentM, rentBase: li.rent, otherBase: li.other, wealthBase: li.wealthC || 0 };
}
// 你家的消费水平，和"同样人口的普通家庭"比（对数）
function spendLevel(li){
  const W = D[S.year].wage, typ = Math.sqrt(li.eq || 1) * W * (1 - taxRate(S.year)) * (1 - (li.sTyp ?? tbl(SAVE_TYP, S.year)));
  const mine = (li.base ?? li.C) + (li.wealthBase ?? 0);
  return { typ, lvl: Math.log(Math.max(mine, 1) / Math.max(typ, 1)) };
}
// 住房对健康的影响主要来自"住得太差"：没有自来水和室内厕所、太挤（结核等传染病容易传开）。这样的房子越来越少——
// 缺完整室内卫生设施的住房：1940 年 45%，1950 年约三分之一，1960 年约六分之一，1970 年约 7%，1980 年 3%，1990 年 1%（人口普查局历史住房普查表）。
// 所以住得比同类家庭差，只在早年有一点健康代价；住得更好不会让人更健康
const NO_PLUMB = [[1940,45],[1950,35],[1960,17],[1970,7],[1980,3],[1990,1],[2025,1]];
function houseHealth(q){ return q < 0 ? 0.04 * q * tbl(NO_PLUMB, S.year) / 45 : 0; }
// 消费带来的每季变化。收入翻倍带来的快乐是固定的一截，越往上越不明显（快乐随收入的对数增长：Kahneman & Deaton 2010；Killingsworth 2021）
function spendFx(li){
  const fx = { on:false, mood:0, health:0, looks:0, rep:0, net:0, create:0, learn:1, hr:1, q:{}, lvl:0, qTot:0 };
  if (!li || !li.cats) return fx;
  fx.on = true;
  const sl = spendLevel(li); fx.lvl = sl.lvl;
  const Q = {};
  for (const k of SPEND_KEYS){ const m = li.cats[k].m; Q[k] = m > 0 ? clamp(sl.lvl + Math.log(m), -2.5, 2.5) : -2.5; }
  fx.q = Q;
  fx.qTot = clamp(Math.log(Math.max(li.C - (li.ins || 0) - (li.botox || 0), 1) / Math.max(sl.typ, 1)), -2.5, 2.5);
  const gives = li.cats.give.m > 0;
  fx.mood = clamp(0.1 * fx.qTot + 0.2 * Q.fun + 0.08 * Q.food + 0.1 * Q.house + 0.04 * Q.car + 0.1 * Q.travel + (gives ? 0.1 * Math.max(0, Q.give) : 0), -1.6, 1.6);
  let h = clamp(0.08 * Q.food + 0.1 * Q.health + houseHealth(Q.house), -0.5, 0.35);
  if (h > 0) h = Math.min(0.35, h * room(S.a.health) / room(50));          // 越健康越难再提高
  fx.health = h;
  fx.looks = 3 * clamp(Q.look / 1.1, -1, 1.3);
  fx.rep = gives ? clamp(0.25 * Math.max(0, Q.give - 0.2) * room(S.a.rep), 0, 0.3) : 0;
  fx.net = clamp((0.15 * Q.fun + 0.08 * Q.travel + (gives ? 0.08 * Math.max(0, Q.give) : 0)) * room(S.a.net), -0.4, 0.4);
  fx.create = Q.travel > 0 ? 0.06 * Q.travel * room(S.a.create) : 0;
  fx.learn = 1 + 0.12 * clamp(Q.read, -1, 2);
  fx.hr = Math.exp(-0.1 * clamp(Q.health, -1.5, 1.5) - 0.05 * Math.min(0, Q.food));
  return fx;
}
// 季度结算开始时记下这一季的消费效果（学习速度在 growAttrs 里用）
function lifeFxNow(li){ S.lifeFx = spendFx(li); return S.lifeFx; }
// 消费档次带来的精力消耗（每季开始时算）
function lifeDrains(){
  ensureLife();
  const out = [], sel = S.spend, li = livingInfo();
  if (!li.cats) return out;
  const busy = (S.job && !S.job.suspended) || (S.school && S.school.active) || kidsHome().length;
  if (sel.car === 'low' && S.year >= 1950 && busy) out.push(['没有车：上班、买东西、接送孩子都靠公交和走路（1950 年代郊区化以后尤其不方便）', 5]);
  const fx = spendFx(li);
  if (fx.q.food < -0.9) out.push(['吃得太差，没有力气', 6]);
  return out;
}
// 伴侣对消费习惯的看法（family.js 的满意度用）
function spendHabit(sp, li){
  if (li.s == null) return 0;
  const sv = li.at > 0 ? 1 - (li.C - (li.ins || 0) - (li.botox || 0)) / li.at : li.s, am = li.avgM ?? 1;
  if (sp.spend === 'spender') return sv > 0.2 || am < 0.8 ? -5 : am >= 1.5 ? 2 : 0;
  if (sp.spend === 'frugal') return sv < 0.03 || am > 1.5 ? -4 : am <= 0.8 ? 2 : 0;
  return am > 2.2 || am < 0.7 ? -3 : 0;
}
function setSpend(sel){
  ensureLife();
  const nx = { ...S.spend };
  for (const k of SPEND_KEYS){ const v = sel[k]; if (v && (k === 'give' ? GIVE_TIERS : TIERS).includes(v)) nx[k] = v; }
  if (SPEND_KEYS.every(k => nx[k] === S.spend[k])) return { ok:true, msg:'没有改动' };
  if (!spend(ECOST_SPEND)) return { ok:false, msg:'精力不够了' };
  S.spend = nx;
  return { ok:true, msg:'消费安排好了' };
}

// ═════════ 颜值 ═════════
// 颜值 = 先天 + 永久的改善（牙齿矫正、整形）+ 身材（运动）+ 穿着打扮（服饰形象的档次）+ 定期打肉毒素
const LOOK_BUY = {
  braces:  { name:'牙齿矫正', icon:'🦷', from:1925, e:5, cost: y => tbl([[1925,0.35],[1950,0.2],[1970,0.15],[1990,0.1],[2010,0.08],[2025,0.08]], y),
             desc:'戴 1–2 年牙套，把牙齿排整齐，效果是永久的。1950 年代以前只有少数富裕家庭做得起，后来越来越普遍' + '（隐形牙套 1998 年出现）。' },
  surgery: { name:'整形手术', icon:'💉', from:1950, e:15, cost: y => tbl([[1950,0.5],[1960,0.4],[1980,0.25],[1990,0.12],[2025,0.1]], y),
             desc:'鼻子、眼睛、下巴等。效果是永久的，但每多做一次，效果越小；有一定的并发症风险。1980 年以前很少见，被人知道了会被议论。' },
  botox:   { name:'定期打肉毒素', icon:'💧', from:2002, e:3, cost: y => 0.025,
             desc:'2002 年美国食品药品监督管理局批准用于美容。每 3–4 个月打一次，抚平皱纹；一停效果就没了（35 岁以后效果更明显）。按年付费。' },
};
const SURG_GAIN = [4, 2.5, 1.5];
function looksNow(fx = S.lifeFx){
  ensureLife();
  const ex = S.mil ? 6 : (S.time.exercise || 0);
  const fit = S.a.health >= 40 ? 2.5 * clamp((ex - 2) / 4, 0, 1) : S.a.health < 25 ? -1.5 : 0;
  const bt = S.botox && S.year >= 2002 ? (S.age >= 35 ? 1.5 : 0.5) : 0;
  const tmp = fx && fx.on ? fx.looks : 0;
  return { base:S.looksBase, perm:S.looksPerm, fit, tmp, bt, v: clamp(S.looksBase + S.looksPerm + fit + tmp + bt, 1, 99) };
}
function looksCheck(k){
  const L = LOOK_BUY[k];
  if (S.year < L.from) return `${L.from} 年以后才有`;
  if (k === 'braces' && S.braces) return '你已经矫正过牙齿了';
  if (k === 'surgery' && (S.surgN || 0) >= SURG_GAIN.length) return `已经做过 ${SURG_GAIN.length} 次，再做也没什么效果了`;
  if (k === 'braces' && S.looksBase + S.looksPerm >= 90) return '你的牙齿已经很整齐了';
  return null;
}
function buyLooks(k){
  ensureLife();
  const L = LOOK_BUY[k], W = D[S.year].wage, bad = looksCheck(k);
  if (bad) return { ok:false, msg:bad };
  if (k === 'botox'){
    if (!spend(L.e)) return { ok:false, msg:'精力不够了' };
    S.botox = !S.botox;
    return { ok:true, msg: S.botox ? `💧 开始定期打肉毒素，每年约 ${money(L.cost(S.year) * W)}` : '💧 停掉了肉毒素' };
  }
  const cost = L.cost(S.year) * W;
  if (S.cash + S.savings < cost) return { ok:false, msg:`现金和存款不够，需要 ${money(cost)}` };
  if (!canSpend(L.e)) return { ok:false, msg:'精力不够了' };
  spend(L.e); payFrom(S, cost); oneoff(`${L.icon} ${L.name}`, -cost);
  if (k === 'braces'){ S.braces = true; S.looksPerm += 3; addA('mood', 2); return { ok:true, msg:`🦷 牙齿矫正好了（花了 ${money(cost)}），颜值 +3` }; }
  const n = S.surgN || 0; S.surgN = n + 1;
  const risk = S.year < 1980 ? 0.08 : 0.05;
  if (S.year < 1980) addA('rep', -1);
  if (RNG() < risk){ S.looksPerm -= 2; addA('health', -8); addA('mood', -8); return { ok:true, msg:`😣 手术出了并发症（花了 ${money(cost)}）：颜值 −2，健康 −8。当时这类手术约有 ${pc(risk)} 的并发症风险。` }; }
  S.looksPerm += SURG_GAIN[n]; addA('mood', 3);
  return { ok:true, msg:`💉 手术很成功（花了 ${money(cost)}），颜值 +${SURG_GAIN[n]}${S.year < 1980 ? '；不过在当时，这种事被人知道了会被议论（声誉 −1）' : ''}` };
}
function botoxAnnual(){ return S.botox && S.year >= 2002 ? LOOK_BUY.botox.cost(S.year) * D[S.year].wage : 0; }

// ═════════ 寿命：真实的历史生命表 ═════════
// 死亡率 μ(年龄) = A + B·e^{c(年龄−65)}（Gompertz–Makeham 模型），每一年的 A、B 用真实数据拟合：
//   65 岁时的预期余命：1950 年以后用疾控中心《美国健康》2018 年表 4，2019–2024 年用国家卫生统计中心的生命表报告；
//   1950 年以前用美国人寿保险协会的数据和社保局精算报告；工作年龄（20→65 岁）的存活率用社保局"活到 65 岁"的统计和 2019 年美国生命表。
// c：男 0.088、女 0.097。女性的数字扣除了生孩子的风险（游戏里单独算）。2020–2022 年的新冠疫情也在里面
const MORT_C = { M:0.088, F:0.097 };
const MORT_GM = {
  M: [[1920,0.005920,0.03078],[1925,0.005033,0.03249],[1930,0.003991,0.03435],[1935,0.003439,0.03356],[1940,0.002930,0.03278],[1945,0.002675,0.03119],[1950,0.002371,0.02974],[1955,0.001580,0.03012],[1960,0.000784,0.03052],[1965,0.000155,0.03016],[1970,0,0.02959],[1975,0.000234,0.02669],[1980,0.000251,0.02559],[1985,0.000440,0.02381],[1990,0.000592,0.02219],[1995,0.000712,0.02071],[2000,0.000733,0.01965],[2005,0.001056,0.01737],[2010,0.001250,0.01562],[2015,0.001146,0.01509],[2019,0.001041,0.01476],[2020,0.001041,0.01715],[2021,0.001041,0.01715],[2022,0.001041,0.01610],[2023,0.001041,0.01476],[2024,0.001139,0.01436]],
  F: [[1920,0.003890,0.02694],[1925,0.003130,0.02708],[1930,0.002337,0.02723],[1935,0.001846,0.02582],[1940,0.001375,0.02451],[1945,0.001182,0.02218],[1950,0.000995,0.02014],[1955,0.000671,0.01916],[1960,0.000413,0.01823],[1965,0.000370,0.01682],[1970,0.000400,0.01551],[1975,0.000773,0.01330],[1980,0.000719,0.01297],[1985,0.000703,0.01249],[1990,0.000682,0.01202],[1995,0.000547,0.01207],[2000,0.000450,0.01195],[2005,0.000530,0.01105],[2010,0.000622,0.01010],[2015,0.000551,0.00988],[2019,0.000534,0.00952],[2020,0.000534,0.01078],[2021,0.000534,0.01091],[2022,0.000534,0.01026],[2023,0.000505,0.00965],[2024,0.000534,0.00952]],
};
function gmAB(sex, y){
  const t = MORT_GM[sex === 'F' ? 'F' : 'M'];
  if (y <= t[0][0]) return [t[0][1], t[0][2]];
  for (let i = 0; i < t.length - 1; i++){
    const [y0, a0, b0] = t[i], [y1, a1, b1] = t[i + 1];
    if (y <= y1){ const f = (y - y0) / (y1 - y0); return [a0 + f * (a1 - a0), b0 + f * (b1 - b0)]; }
  }
  const e = t[t.length - 1]; return [e[1], e[2]];
}
// 某年、某性别、某年龄的年死亡率（瞬时）
function mortRate(sex, age, y){ const [A, B] = gmAB(sex, y); return A + B * Math.exp(MORT_C[sex === 'F' ? 'F' : 'M'] * (age - 65)); }
function deathProbYear(sex, age, y, hr = 1){ return 1 - Math.exp(-mortRate(sex, age, y) * hr); }
// 按今年的生命表（假设以后的死亡率不再变）还能活多少年
function lifeExp(sex, age, y, hr = 1){
  let s = 1, e = 0;
  for (let a = age; a < 115; a++){ const s1 = s * Math.exp(-mortRate(sex, a, y) * hr); e += (s + s1) / 2; s = s1; if (s < 1e-4) break; }
  return e;
}
// 默认生活方式（每周运动 2 小时、普通消费、体质中等）下健康随年龄的变化：健康和它一样，死亡率就等于全国平均
const HEALTH_REF = [[18,55],[25,60.5],[30,64],[50,64.5],[55,60.8],[60,57.6],[65,54.7],[70,47.4],[75,41],[80,35.4],[85,30.5],[90,26.3],[95,22.6],[100,19.5]];
// 健康每比同龄人的典型水平低 10 分，死亡风险约高 28%（自评健康"差"的人死亡风险约是"很好"的 2–3 倍：Idler & Benyamini 1997，近似）
function healthHR(h, age){ return clamp(Math.exp(-0.025 * (h - tbl(HEALTH_REF, age))), 0.4, 3); }
function myHR(){ const fx = S.lifeFx; return clamp(healthHR(S.a.health, S.age) * (fx && fx.hr || 1), 0.35, 3.5); }
function lifeInfo(){
  const avg = deathProbYear(S.gender, S.age, S.year), hr = myHR();
  return { hr, p: deathProbYear(S.gender, S.age, S.year, hr), avg, e: lifeExp(S.gender, S.age, S.year, hr), eAvg: lifeExp(S.gender, S.age, S.year),
           hHR: healthHR(S.a.health, S.age), cHR: S.lifeFx ? S.lifeFx.hr : 1, ref: tbl(HEALTH_REF, S.age) };
}
// 死因：按当时这个年龄段最常见的几种死因的大致比例抽取（疾控中心历年主要死因统计，近似）
function deathCause(sex, age, y){
  const o = [], add = (w, t) => { if (w > 0) o.push([w, t]); };
  const covid = y >= 2020 && y <= 2022;
  if (age < 45){
    add(y < 1935 ? 22 : y < 1950 ? 14 : y < 1960 ? 4 : 0.3, '肺结核');
    add(y < 1940 ? 12 : y < 1950 ? 7 : 2, '肺炎');
    add(y < 1930 ? 10 : y < 1975 ? 18 : y < 2000 ? 15 : 11, '车祸');
    add(y < 1950 ? 14 : 8, '意外事故');
    add(y < 1950 ? 8 : 9, '心脏病');
    add(y < 1950 ? 7 : 10, '癌症');
    if (y >= 1987 && y <= 1996) add(sex === 'M' ? 25 : 6, '艾滋病'); else if (y > 1996 && y <= 2005) add(sex === 'M' ? 4 : 2, '艾滋病');
    add(y < 1970 ? 0.5 : y < 2000 ? 3 : y < 2015 ? 10 : 22, '药物过量');
    add(covid ? 6 : 0, '新冠肺炎');
    add(2, '肝硬化');
  } else if (age < 65){
    add(y < 1980 ? 38 : y < 2000 ? 30 : 23, '心脏病');
    add(y < 1950 ? 16 : y < 1980 ? 26 : y < 2000 ? 32 : 30, '癌症');
    add(y < 1970 ? 10 : 5, '中风');
    add(y < 1940 ? 8 : y < 1955 ? 4 : 0.2, '肺结核');
    add(y < 1945 ? 8 : 3, '肺炎');
    add(6, '意外事故');
    add(4, '肝硬化'); add(3, '糖尿病');
    add(y >= 2015 ? 6 : y >= 2000 ? 3 : 0.5, '药物过量');
    add(covid ? 8 : 0, '新冠肺炎');
    add(y >= 1970 ? 4 : 1, '慢性肺病');
  } else {
    add(y < 1980 ? 44 : y < 2000 ? 37 : 27, '心脏病');
    add(y < 1950 ? 12 : y < 1980 ? 17 : 22, '癌症');
    add(y < 1970 ? 16 : 8, '中风');
    add(8, '肺炎');
    add(y >= 1990 ? 6 : 0, '阿尔茨海默病');
    add(y >= 1970 ? 6 : 2, '慢性肺病');
    add(3, '糖尿病'); add(2, '肾病');
    add(covid ? 12 : 0, '新冠肺炎');
  }
  const tot = o.reduce((a, x) => a + x[0], 0);
  let r = RNG() * tot;
  for (const [w, t] of o){ r -= w; if (r <= 0) return t; }
  return o[0][1];
}
function deathTitle(d){
  if (!d) return '';
  return d.cause === 'war' ? '在战争中牺牲' : d.cause === 'birth' ? '因难产去世' : d.cause === 'work' ? `${d.age} 岁${d.what}` : `${d.age} 岁因${d.what || '病'}去世`;
}

// ═════════ 人寿保险（定期寿险） ═════════
// 保费 ≈ 保额 × 你这个年龄的年死亡率 × 1.35（保险公司的费用和利润）+ 少量固定费用；健康太差要加价
// 1920 年代保险公司挨家挨户卖"工业保险"；1950 年代起很多单位提供约一年工资的团体寿险（游戏里自动有）；这里是自己另外买的
const INS_OPTS = { none:0, x5:5, x10:10 };
function insBaseIncome(){ return Math.max(jobWageAnnual() + (S.mil ? milPayAnnual() : 0), 0.5 * D[S.year].wage); }
function insPremiumAnnual(cover = S.ins ? S.ins.cover : 0, age = S.age){
  if (!(cover > 0)) return 0;
  const rated = S.a.health < 35 ? 1.6 : S.a.health < 50 ? 1.2 : 1;
  return cover * deathProbYear(S.gender, age, S.year) * 1.35 * rated + 0.002 * D[S.year].wage;
}
function setIns(opt){
  ensureLife();
  if (!(opt in INS_OPTS)) return { ok:false, msg:'未知选项' };
  if (!spend(ECOST.family)) return { ok:false, msg:'精力不够了' };
  const mult = INS_OPTS[opt];
  S.ins = mult ? { opt, cover: mult * insBaseIncome(), y: S.year } : null;
  return { ok:true, msg: mult ? `🛡️ 买了保额 ${money(S.ins.cover)} 的定期寿险，每年保费约 ${money(insPremiumAnnual())}` : '🛡️ 退掉了人寿保险' };
}
// 去世时能拿到的保险金（战争期间阵亡通常不赔："战争条款"）
function privateInsPay(d){
  if (!S.ins || !d) return 0;
  if (d.cause === 'war') return 0;
  return S.ins.cover;
}

// ═════════ 小规则：技能生疏、失业的声誉代价 ═════════
// 失业对声誉的打击：1970 年以前"男人养家"的观念最强（近似）
function unempRepHit(){
  if (S.job || (S.school && S.school.active) || S.mil || S.age >= 65 || isHomemaker() || S.unempQ < 2) return 0;
  if (S.gender === 'M') return S.year < 1970 ? -0.5 : S.year < 2000 ? -0.3 : -0.2;
  return -0.1;
}

// ═════════ 每个人物的状态（换代时重置） ═════════
function ensureLife(st = S){
  if (!st) return;
  if (st.looksGen !== st.gen){
    st.looksGen = st.gen; st.looksBase = st.innate ? st.innate.looks : st.a.looks; st.looksPerm = 0; st.looksTmp = 0;
    st.braces = false; st.surgN = 0; st.botox = false; st.spend = defaultSpend(); st.ins = null; st.skUsed = null;
  }
  if (!st.spend) st.spend = defaultSpend();
  for (const k of SPEND_KEYS) if (!st.spend[k]) st.spend[k] = 'norm';
  if (!st.skUsed){ st.skUsed = {}; const n = qi(st.year, st.q); for (const k in st.sk) st.skUsed[k] = n; }
  if (!st.score) st.score = { mood:0, n:0 };
}

// ═════════ 每季结算（engine.js 在 familyPost 之后调用） ═════════
function lifeQuarter(M, li, notes, important, lessons){
  ensureLife();
  const fx = S.lifeFx || spendFx(li);
  // 消费的效果
  if (fx.on){
    if (fx.mood) addA('mood', fx.mood);
    if (fx.health) addA('health', fx.health);
    if (fx.rep) addA('rep', fx.rep);
    if (fx.net) addA('net', fx.net);
    if (fx.create) addA('create', fx.create);
  }
  // 颜值
  const L = looksNow(fx);
  S.looksTmp = r1(L.tmp);
  S.a.looks = r1(L.v);
  // 失业的声誉代价
  const hit = unempRepHit();
  if (hit < 0){
    addA('rep', hit);
    if (S.unempQ === 2) notes.push(S.gender === 'M' && S.year < 1970 ? '👀 一个大男人好几个月没有工作，邻居和亲戚开始议论了（声誉每季下降）。' : '👀 失业的时间长了，简历上的空白越来越难解释（声誉每季下降）。');
  }
  // 结局评分要用的幸福感记录
  S.score.mood += S.a.mood; S.score.n++;
  if (S.dead) return;
  // 自然死亡
  const p = 1 - Math.exp(-mortRate(S.gender, S.age, S.year) * myHR() / 4);
  if (RNG() < p){
    const what = deathCause(S.gender, S.age, S.year);
    S.dead = { cause:'natural', what, y:S.year, q:S.q, age:S.age, hr: +myHR().toFixed(2) };
    addMark('death', `因${what}去世`);
    important.push(`🕯️ ${S.name}因${what}去世了，终年 ${S.age} 岁。`);
    return;
  }
  if (typeof occDeath === 'function' && occDeath(important)) return;   // 矿难、殉职、车祸、飞行事故（careers.js）
  // 配偶的自然死亡
  if (S.married && S.spouse){
    const sp = S.spouse, a = spAge(), hrS = clamp(Math.exp(-0.015 * ((sp.health ?? 58) - 58)), 0.6, 1.8);
    if (a >= 18 && RNG() < 1 - Math.exp(-mortRate(sp.gender, a, S.year) * hrS / 4)) spouseDies('natural', important, deathCause(sp.gender, a, S.year));
  }
}

// ═════════ 结局评分 ═════════
// 财富（扣除通胀）35%、幸福 20%、家庭 20%、能力 15%、声誉 10%
const SCORE_W = { wealth:0.35, happy:0.20, family:0.20, ability:0.15, rep:0.10 };
function genSummaries(){
  const cur = { name:S.name, gen:S.gen, a:{ ...S.a }, married:S.married || !!S.widowed, kids:liveKids().length, divorces:S.divorces || 0, cur:true };
  return [...(S.genLog || []).map((g, i) => ({ name:g.name, gen:i, a:g.a || {}, married:g.married || !!g.spouse, kids:g.kids || 0, divorces:g.divorces || 0 })), cur];
}
function finalScore(){
  ensureLife();
  const nw = netWorth(), wp = typeof wealthPct === 'function' ? wealthPct(nw) : 50;
  const moodAvg = S.score.n ? S.score.mood / S.score.n : S.a.mood;
  const gens = genSummaries();
  const famOf = g => clamp((g.married ? 35 : 0) + Math.min(3, g.kids) * 17 + (g.kids > 0 && g.married ? 14 : 0) - 12 * g.divorces, 0, 100);
  const abOf = g => { const v = ['math','comm','create','lead','fin','net'].map(k => g.a[k] || 0).sort((a, b) => b - a).slice(0, 4); return v.reduce((a, b) => a + b, 0) / Math.max(1, v.length); };
  const avg = f => gens.reduce((a, g) => a + f(g), 0) / gens.length;
  const parts = {
    wealth: { v: wp, txt:`净资产在今天的美国家庭里排前 ${Math.max(0.1, 100 - wp).toFixed(wp >= 99 ? 1 : 0)}%` },
    happy: { v: clamp((moodAvg - 30) / 50 * 100, 0, 100), txt:`一百年里平均精神状态 ${Math.round(moodAvg)}（普通人约 58）` },
    family: { v: avg(famOf), txt:`${gens.length} 代人：${gens.filter(g => g.married).length} 代结了婚，一共 ${gens.reduce((a, g) => a + g.kids, 0)} 个孩子${gens.some(g => g.divorces) ? `，离婚 ${gens.reduce((a, g) => a + g.divorces, 0)} 次` : ''}` },
    ability: { v: avg(abOf), txt:'每一代最强的 4 项能力（数理、沟通、创造、领导、财商、人脉）的平均' },
    rep: { v: avg(g => g.a.rep || 0), txt:'每一代交班时的声誉平均' },
  };
  let total = 0; for (const k in SCORE_W) total += SCORE_W[k] * parts[k].v;
  return { total, parts };
}
function scoreGrade(t){ return t >= 85 ? 'S' : t >= 72 ? 'A' : t >= 60 ? 'B' : t >= 45 ? 'C' : 'D'; }
