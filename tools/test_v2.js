// 无界面自动测试：用几种"自动玩家"把 v2 引擎从 1925 年跑到 2025 年
// 用法：node tools/test_v2.js [局数] [策略]      开发副本：V2DIR=v2next node tools/test_v2.js
const fs = require('fs'), vm = require('vm'), path = require('path');
const root = path.join(__dirname, '..');
const V = process.env.V2DIR || 'v2';
const opt = f => fs.existsSync(path.join(root, V, f)) ? [V + '/' + f] : [];
const P2 = opt('family.js').length > 0;          // 第二阶段：恋爱、家庭、征兵
const files = ['data.js', 'events.js', 'events2.js', V + '/qdata.js', V + '/model.js', V + '/events_v2.js', V + '/engine.js', ...opt('family.js'), ...opt('life.js'), ...opt('invest.js'), ...opt('deals.js'), ...opt('careers.js'), ...opt('elite.js'), ...opt('intel.js'), ...opt('partner.js')];
const P2API = P2 ? `, runTrust, handoverDue, heirKid, liveKids, kidsHome, decide, cardInfo, askOut, propose, canPropose, dateOdds, interestOf, toggleChannel,
  setRole, setPay, fairPay, setPlan, setInv, spouseIncomeAnnual, isHomemaker, kidHSProb, kidAge, femaleAge, draftInfo, divorceInfo, fileDivorce, chanInfo, CH_ORDER` : ', onMarried';
const code = files.map(f => fs.readFileSync(path.join(root, f), 'utf8')).join('\n;\n') + `
;globalThis.__api = { get S(){ return S; }, set S(v){ S = v; }, startGame, beginQuarter, endQuarter, doHandover, heirInfo, applyProgram, applyJob,
  interview, acceptOffer, quitJob, trade, buyHouse, sellHouse, setTime, netWorth, realNW, jobOdds, admitOdds, OCC, PROGRAMS,
  occCheck, programCheck, QM, qi, setRNG: f => { RNG = f; }, fastForward, EVENTS, CONCEPTS, evText, timeBudget, energyInfo, livingAnnual,
  jobWageAnnual, histStats, mortgageLimit, UNLOCKS, unempQ, jobFinding, livingInfo, taxRate, D${P2API} };`;
const ctx = { console, Math, JSON, Object, Array, Number, String, Set, Map, Date };
vm.createContext(ctx);
vm.runInContext(code, ctx, { filename: 'v2bundle.js' });
const A = ctx.__api;

function seeded(seed){ let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return (s + 0.5) / 4294967296; }; }

const STRATS = {
  // 中产、读州立大学经济专业、毕业找金融/银行工作、闲钱买股票
  college: { gender:'M', bg:'mid', edu:['state','econ'], jobs:['finance','banker','accountant','clerk','sales','worker'], stockShare:0.8, ch:['online'], draft:'navy', pp:'back' },
  // 工人家庭女性，一直工作，钱存银行
  worker:  { gender:'F', bg:'work', edu:null, jobs:['worker','clerk','sales'], stockShare:0, ch:['church'], draft:'army', pp:'back', hire:true },
  // 富裕家庭，读名校工程，股票加杠杆
  rich:    { gender:'M', bg:'rich', edu:['elite','eng'], jobs:['engineer','manager','finance'], stockShare:1, margin:true, ch:['club'], draft:'guard', pp:'back', pay:true },
  // 女性读护士学校
  nurse:   { gender:'F', bg:'mid', edu:['nursing',null], jobs:['nurse','clerk'], stockShare:0.5, ch:['church','online'], draft:'army', pp:'part' },
};

function cardChoice(c, st, S){
  switch (c.type){
    case 'proposal': return 'yes';
    case 'wedding': return st.bg === 'rich' ? 'normal' : 'simple';
    case 'name': return c.opts[0];
    case 'postpartum': return st.pp;
    case 'draft': { const o = A.cardInfo(c).opts.map(x => x[0]); return o.includes(st.draft) ? st.draft : 'army'; }
    case 'elite': { const o = A.cardInfo(c).opts.map(x => x[0]); return o[(S.year * 4 + S.q) % o.length]; }
  }
  return null;
}

function play(seed, strat, verbose){
  A.setRNG(seeded(seed));
  const crng = seeded(seed * 31 + 7);          // 事件选项也用固定种子，结果可复现
  const st = STRATS[strat];
  A.startGame({ gender:st.gender, bg:st.bg, name:'测试', innate:{ math:55, looks:50, body:55 } });
  let S = A.S;
  const stats = { apps:0, offers:0, events:0, choices:0, unlocks:0, layoffs:0, grads:0, margin:0, handovers:0, minCash:0, notes:[],
                  marryAge:[], kids:0, kidDeaths:0, divorces:0, drafted:0, deaths:[], homemakerQ:0, sat:[], spIncome:0, proposals:0, dates:0, rejects:0 };
  let guard = 0;
  const handleCards = () => {
    let n = 0;
    while (P2 && A.S.pending.length && n++ < 10){
      const c = A.S.pending[0], k = cardChoice(c, st, A.S);
      if (c.type === 'wedding') stats.marryAge.push(A.S.age);
      if (c.type === 'draft') stats.drafted++;
      const r = A.decide(c.id, k);
      if (verbose) console.log(`${A.S.year}Q${A.S.q} 决定 ${c.type} → ${k}：${r.msg}`);
    }
  };
  while (A.S.year <= 2025 && guard++ < 900){
    S = A.S;
    let br = A.beginQuarter();
    if (br.death){
      stats.deaths.push(`${S.year}:${S.dead.cause}:${S.age}`);
      const tr = A.runTrust();
      if (verbose) console.log('去世，托管', tr.n, '个季度', tr.log.slice(-3));
      if (A.S.year > 2025) break;
      const h = A.heirKid();
      A.doHandover(h && h.born + 18 <= A.S.year ? { kidId:h.id, split:'heir' } : { kin:{ gender: seed % 2 ? 'F' : 'M', name:'继承人' }, split:'heir' });
      stats.handovers++;
      br = A.beginQuarter();
    }
    if (br.handover){
      if (P2){
        const hd = br.handover;
        const r = A.doHandover(hd.kid ? { kidId:hd.kid.id, split:'heir' } : { kin:{ gender: seed % 2 ? 'F' : 'M', name:'继承人' }, split:'heir' });
        if (verbose) console.log(A.S.year, '交棒', hd.kid ? '给孩子 ' + hd.kid.name : '给亲戚', '高中', r.hs);
      } else A.doHandover(seed % 2 ? 'F' : 'M', '继承人');
      stats.handovers++;
      br = A.beginQuarter();
    }
    if (br.end) break;
    S = A.S;
    stats.unlocks += br.unlocks.length;
    for (const e of br.events){
      stats.events++;
      A.evText(e);
      if (e.effect) e.effect(S);
      const ch = (e.choices || []).filter(c => !c.cond || c.cond(S));
      if (ch.length){ const c = ch[Math.floor(crng() * ch.length)]; c.fx(S); stats.choices++; }
      if (!P2) A.onMarried();
    }
    handleCards();
    // —— 自动玩家的决定
    // 教育：18–20 岁申请
    if (st.edu && !S.school && !S.mil && S.edu < 3 && S.age <= 21 && S.q <= 2 && !S.creds.includes(st.edu[0] === 'nursing' ? 'rn' : 'ba')){
      const r = A.applyProgram(st.edu[0], { major: st.edu[1], loan:true, jobPlan:'part' });
      if (r.ok && !r.admitted && st.edu[0] === 'elite') A.applyProgram('state', { major: st.edu[1], loan:true, jobPlan:'part' });
    }
    // 求职
    const home = P2 && A.isHomemaker() && S.gender === 'F' && A.kidsHome().some(k => A.kidAge(k) < 6);
    if (home) stats.homemakerQ++;
    if (!S.job && !S.mil && !home && !(S.school && S.school.active && S.school.done < 14)){
      for (const k of [...st.jobs, ...['clerk','sales','worker','farmhand'].filter(x => !st.jobs.includes(x))]){
        if (S.job) break;
        if (A.occCheck(S, k)) continue;
        const r = A.applyJob(k); if (!r.ok) continue;
        stats.apps++;
        if (r.app.stage === 'interview'){
          const ir = A.interview(r.app.id);
          if (ir.ok && ir.app.stage === 'offer'){ A.acceptOffer(r.app.id); stats.offers++; }
        }
      }
    }
    // —— 恋爱与家庭
    if (P2 && !S.mil){
      if (!S.married && S.age >= 18 && S.age < 60){
        for (const ch of st.ch){ const ci = A.chanInfo(ch); if (!ci.on && !ci.avail) A.toggleChannel(ch); }
        if (!S.dating.rel && S.dating.pool.length){
          const best = S.dating.pool.slice().sort((a, b) => A.dateOdds(b) - A.dateOdds(a))[0];
          const r = A.askOut(best.id); stats.dates++; if (r.ok && !r.yes) stats.rejects++;
        } else if (S.dating.rel && !A.canPropose()){
          const r = A.propose(); stats.proposals++; handleCards();
          if (verbose) console.log(`${S.year}Q${S.q} 求婚：${r.msg}`);
        }
      }
      if (S.married && S.spouse){
        const want = A.liveKids().length < 2 && A.femaleAge() < 40 ? 'natural' : 'avoid';
        if (S.family.plan !== want) A.setPlan(want);
        if (st.hire && S.job && A.kidsHome().some(k => A.kidAge(k) < 6) && S.family.roles.kids !== 'hire') A.setRole('kids', 'hire');
        const fp = A.fairPay().total / 4;
        if (st.pay && Math.abs((S.spouse.pay || 0) - fp) > 0.2 * fp + 10) A.setPay(fp);
        stats.sat.push(S.spouse.sat);
        stats.spIncome += A.spouseIncomeAnnual() / 4;
      }
      const hhInc = A.jobWageAnnual() + A.spouseIncomeAnnual(), W = A.D[S.year].wage;
      for (const k of A.kidsHome()){ const want = st.bg === 'rich' ? (hhInc > 3 * W ? 'elite' : hhInc > 1.5 * W ? 'plus' : 'basic') : 'basic'; if (k.inv !== want) A.setInv(k.id, want); }
    }
    // 投资：保留半年开销的现金
    const keep = A.livingAnnual() / 2 + 200;
    if (S.cash > keep * 1.5){
      const spare = S.cash - keep;
      if (S.unlocked.stocks && st.stockShare > 0){
        A.trade('stocks', 'buy', spare * st.stockShare);
        if (st.margin && S.unlocked.margin && S.loan < 0.3 * S.stocks) A.trade('stocks', 'borrow', Math.max(0, (S.stocks - S.loan) * 0.3 - S.loan));
      }
      if (S.cash > keep) A.trade('savings', 'buy', S.cash - keep);
    }
    if (S.unlocked.home && !S.props.some(p => p.kind === 'home') && S.age >= 28){ const r = A.buyHouse('home', 'loan'); if (verbose && r.ok) console.log(S.year, r.msg); }
    // —— 结算
    const kids0 = P2 ? A.liveKids().length : 0, div0 = S.divorces || 0;
    const er = A.endQuarter();
    const rep = er.report;
    for (const m of rep.important){
      if (m.includes('裁员')) stats.layoffs++; if (m.includes('毕业')) stats.grads++; if (m.includes('追加保证金')) stats.margin++;
      if (m.includes('出生了')) stats.kids++; if (m.includes('没能活过') || m.includes('因病去世')) stats.kidDeaths++;
      if (verbose) console.log(`${rep.Y}Q${rep.Q}`, m.replace(/<[^>]+>/g, ''));
    }
    if (P2 && (A.S.divorces || 0) > div0) stats.divorces++;
    void kids0;
    for (const e of er.events){ stats.events++; if (e.effect) e.effect(A.S); const ch = (e.choices || []).filter(c => !c.cond || c.cond(A.S)); if (ch.length) ch[0].fx(A.S); if (!P2) A.onMarried(); }
    const nw = A.netWorth();
    if (process.env.TRACE && rep.Q === 4){
      const f = rep.fam || {}, x = v => Math.round(v || 0);
      console.log(rep.Y, 'gen', A.S.gen, 'age', A.S.age, 'NW', x(nw), 'cash', x(A.S.cash), 'sav', x(A.S.savings), 'stk', x(A.S.stocks - A.S.loan), 'debt', x(A.S.debt),
        'house', x(A.S.props.reduce((a, p) => a + p.value - (p.mort ? p.mort.bal : 0), 0)), '| wage', x(rep.wage * 4), 'sp', x(rep.spouse * 4), 'tax', x(rep.tax * 4), 'living', x(rep.living * 4), 'rent', x(rep.rentPay * 4),
        'fam', x((f.cost || 0) * 4), 'oneoff', x((rep.oneoff || []).reduce((a, o) => a + o[1], 0)), 'net', x(rep.net * 4), 'kids', P2 ? A.kidsHome().length : '-', 'job', A.S.job ? A.S.job.key : '-', A.S.married ? 'M' : 'S');
    }
    if (process.env.TRACE && rep.Q === 4 && A.S.year <= 1933){ const li = A.livingInfo(); console.log('   li', JSON.stringify(li, (k, v) => typeof v === 'number' ? Math.round(v * 100) / 100 : v), 'jobWage', Math.round(A.jobWageAnnual()), 'tax', A.taxRate(A.S.year)); }
    if (!isFinite(nw)) throw new Error(`NaN net worth at ${rep.Y}Q${rep.Q}`);
    for (const k of ['cash','savings','mmf','bonds','stocks','loan','debt']) if (!isFinite(A.S[k])) throw new Error(`NaN ${k} at ${rep.Y}Q${rep.Q}`);
    for (const k in A.S.a) if (!isFinite(A.S.a[k])) throw new Error(`NaN attr ${k} at ${rep.Y}Q${rep.Q}`);
    if (P2 && A.S.spouse && !isFinite(A.S.spouse.sat)) throw new Error(`NaN spouse sat at ${rep.Y}Q${rep.Q}`);
    for (const [k, v] of Object.entries(rep)) if (typeof v === 'number' && !isFinite(v)) throw new Error(`NaN report.${k} at ${rep.Y}Q${rep.Q}`);
  }
  const S2 = A.S;
  const avg = a => a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : null;
  const out = { strat, seed, year:S2.year, nw:A.netWorth(), real:A.realNW(), mult: A.realNW() / S2.startNW, gen:S2.gen, edu:S2.edu, job: S2.job && S2.job.key + ':' + S2.job.level,
           ...stats, genLog: S2.genLog.map(g => `${g.label} ${g.name} ${g.title} ${Math.round(g.end)}${g.married != null ? ` 婚${g.married ? '✓' : '✗'} 孩${g.kids} 离${g.divorces}${g.vet ? ' 兵' + g.vet : ''}${g.died ? ' 死' + g.died : ''}` : ''}`) };
  out.sat = avg(stats.sat); out.spIncome = Math.round(stats.spIncome);
  delete out.notes;
  return out;
}

const n = +(process.argv[2] || 3), only = process.argv[3];
for (const strat of Object.keys(STRATS)){
  if (only && only !== strat) continue;
  for (let i = 1; i <= n; i++){
    const r = play(1000 + i * 7, strat, n === 1);
    console.log(JSON.stringify(r));
  }
}
