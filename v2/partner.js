// ═════════ 你对伴侣的满意度：伴侣也会让你不满意（双向） ═════════
// 看四件事：两人谁干得多（总劳动时间，和补偿同一套算法）· ta 挣的钱比 ta 全职能挣的少多少、家里钱紧不紧 ·
// ta 平时对你的态度（ta 不满意就会挑剔、吵架）· ta 会不会沟通。
// 你不满意会影响心情；可以"和 ta 谈谈"：希望 ta 全职工作，或者争取加薪、升职——成不成看年代、观念、有没有小孩和运气。
const taE = g => g === 'F' ? '她' : '他';

// ta 全职能挣多少：按 ta 现在或上一份工作；从没工作过的，按同学历的人一般做的工作估算（抽一次，记下来）
function spPotential(sp = S.spouse){
  if (!sp) return 0;
  if (!(sp.occ && OCC[sp.occ.key]) && !(sp.potOcc && OCC[sp.potOcc.key])) sp.potOcc = { key: drawOcc(sp.gender, sp.edu), level:0, pf:0.95 };
  return wageOf(sp, sp.occ && OCC[sp.occ.key] ? sp.occ : sp.potOcc) * Math.exp(-0.035 * (sp.gapQ || 0) / 4);
}
// 家里钱紧不紧（0 = 够用，1 = 很紧）：存不下钱，或者欠着债
function moneyStrain(){
  const li = livingInfo(), sv = li.s == null ? 0.1 : li.s, inc = Math.max(1, annualIncomeEst());
  return clamp(Math.max((0.08 - sv) / 0.15, S.debt > 1 ? clamp(S.debt / inc, 0.3, 1) : 0), 0, 1);
}
function mySatTarget(){
  const sp = S.spouse, parts = [], info = {};
  let v = 62;
  const add = (name, x) => { if (Math.abs(x) >= 0.5){ parts.push([name, x]); v += x; } };
  // 1. 分担：你每周的总劳动时间比 ta 多 5 小时以上就会不满；ta 比你多干，你会感激
  const w = typeof workloads === 'function' ? workloads() : null;
  if (w){
    const gap = w.me.tot - w.so.tot; Object.assign(info, { gap, me: w.me.tot, so: w.so.tot });
    add('分担', gap > 5 ? -Math.min(12, (gap - 5) / 3) : gap < -5 ? 2 : 0);
  }
  // 2. 收入：家里钱紧、ta 又挣得比全职能挣的少，才会怪 ta；ta 在带 6 岁以下的孩子（带一半以上）、正在失业，你能体谅一些
  const pot = spPotential(sp), act = spouseIncomeAnnual(), strain = moneyStrain();
  let lost = pot > 0 ? clamp(1 - act / pot, 0, 1) : 0;
  const kidsWhy = !!(youngKids() && w && w.Hk > 0 && w.so.kids >= 0.5 * w.Hk), unemp = sp.unempQ > 0;
  if (kidsWhy) lost *= 0.3;
  if (unemp) lost *= 0.5;
  const myW = S.job && !S.job.suspended ? jobWageAnnual() : 0, share = act / Math.max(1, act + myW);
  Object.assign(info, { pot, act, strain, lost, kidsWhy, unemp, share });
  add('收入', lost * strain > 0.05 ? -10 * strain * lost : share >= 0.4 && strain < 0.3 ? 2 : 0);
  // 3. ta 平时对你的态度
  add('ta 的态度', clamp((sp.sat - 55) / 5, -6, 4));
  // 4. 沟通：会沟通的人，矛盾更容易说开
  add('沟通', clamp(((sp.comm || 50) - 50) / 12, -3, 3));
  return { v: clamp(v, 5, 95), parts, info };
}
// 每季：你对 ta 的满意度向目标靠拢（旧存档第一次直接用目标值）
function mySatQuarter(sp, notes){
  const t = mySatTarget();
  sp.myParts = t.parts; sp.myTarget = t.v;
  if (sp.mySat == null) sp.mySat = t.v;
  sp.mySat = clamp(sp.mySat + 0.3 * (t.v - sp.mySat) + randn() * 1.2, 0, 100);
  if (sp.mySat < 30 && RNG() < 0.4){
    const worst = t.parts.slice().sort((a, b) => a[1] - b[1])[0];
    notes.push(`😒 你对${sp.name}越来越不满${worst ? `（主要是"${worst[0]}"）` : ''}：可以在"🏠 家庭"里和${taE(sp.gender)}谈谈，实在过不下去也可以离婚。`);
  }
}

// ═════════ 💬 和 ta 谈谈：一季一次，花精力 ═════════
// 希望 ta 全职工作：妻子按当年已婚女性外出工作的比例、观念、有没有 6 岁以下的孩子；丈夫在家的大多自己也想工作
// 希望 ta 争取加薪、升职：看 ta 的表现、沟通能力和失业率（游戏估计）
function talkOdds(kind, sp = S.spouse){
  const Y = S.year, kidsY = youngKids();
  if (kind === 'work'){
    if (sp.gender === 'F') return clamp(0.15 + 0.9 * tbl(MW_LFP, Y) + { trad:-0.15, modern:0, egal:0.15 }[sp.att] - (kidsY ? 0.2 : 0), 0.05, 0.9);
    return clamp(0.7 + (sp.att === 'trad' ? 0.15 : 0) - (kidsY ? 0.15 : 0), 0.1, 0.95);
  }
  if (kind === 'raise') return clamp(0.2 + (((sp.occ && sp.occ.pf) || 1) - 1) + ((sp.comm || 50) - 50) / 200 - Math.max(0, unempQ(Y, S.q) - 6) * 0.02, 0.05, 0.45);
  return 0;
}
function talkSpouse(kind){
  const sp = S.married && S.spouse; if (!sp) return { ok:false, msg:'你还没有伴侣' };
  if (sp.talkQ === nowQ()) return { ok:false, msg:'这一季已经谈过了，过一阵再说' };
  if (kind === 'work' && (sp.work === 'full' || sp.unempQ > 0)) return { ok:false, msg: sp.unempQ > 0 ? `${sp.name}正在找工作` : `${sp.name}已经全职上班了` };
  if (kind === 'raise' && (sp.work !== 'full' || sp.unempQ > 0 || !(sp.occ && OCC[sp.occ.key]))) return { ok:false, msg:`${sp.name}现在没有全职工作` };
  if (kind !== 'work' && kind !== 'raise') return { ok:false, msg:'没有这个选项' };
  if (!spend(ECOST.family)) return { ok:false, msg:'精力不够了' };
  sp.talkQ = nowQ();
  const t = taE(sp.gender);
  if (RNG() >= talkOdds(kind, sp)){ sp.sat = clamp(sp.sat - 3, 0, 100); return { ok:true, msg:`${sp.name}不太高兴，觉得你在逼${t}（${t}的满意度 −3）。这次没谈成。` }; }
  if (kind === 'work'){ const r = applySpouseWork('full'); return { ok:true, msg:`${sp.name}答应全职工作。${r.msg && r.msg !== '好的' ? r.msg : ''}` }; }
  const O = OCC[sp.occ.key], top = O.titles.length - 1;
  if (sp.occ.level < top){ sp.occ.level++; sp.levelSince = nowQ(); return { ok:true, msg:`${sp.name}争取到了升职：${O.titles[sp.occ.level]}。` }; }
  sp.occ.pf = (sp.occ.pf || 1) + 0.08;
  return { ok:true, msg:`${sp.name}争取到了加薪（约 +8%）。` };
}
