// 界面冒烟测试：用假的 DOM 把 v2 界面从 1925 年跑到 2025 年，每季调用所有界面函数，抓模板里的运行时错误
// 用法：node tools/ui_smoke.js [种子]          开发副本：V2DIR=v2next node tools/ui_smoke.js
//       SAVE=存档.json node tools/ui_smoke.js   从一个旧存档继续玩（测试存档升级）
const fs = require('fs'), vm = require('vm'), path = require('path');
const root = path.join(__dirname, '..');
const V = process.env.V2DIR || 'v2';
const opt = f => fs.existsSync(path.join(root, V, f)) ? [V + '/' + f] : [];
const files = ['data.js', 'events.js', 'events2.js', V + '/qdata.js', V + '/model.js', V + '/events_v2.js', V + '/engine.js', ...opt('family.js'), ...opt('life.js'), ...opt('invest.js'), ...opt('deals.js'), ...opt('careers.js'), ...opt('elite.js'), ...opt('intel.js'), ...opt('partner.js'), V + '/ui.js', ...opt('ui_family.js'), ...opt('ui_life.js'), ...opt('ui_invest.js'), ...opt('ui_deals.js'), ...opt('ui_careers.js'), ...opt('ui_elite.js'), ...opt('ui_intel.js'), ...opt('ui_partner.js'), ...opt('chart.js'), ...opt('tutor.js'), ...opt('ui_shell.js'), ...opt('ui_pages.js'), ...opt('ui_money.js'), ...opt('ui_jobs.js')];
const SH = fs.existsSync(path.join(root, V, 'ui_shell.js'));
const P2 = fs.existsSync(path.join(root, V, 'family.js'));
const CH = fs.existsSync(path.join(root, V, 'chart.js'));
const LF = fs.existsSync(path.join(root, V, 'ui_life.js'));
const IV = fs.existsSync(path.join(root, V, 'ui_invest.js'));
const DL = fs.existsSync(path.join(root, V, 'ui_deals.js'));
const CR = fs.existsSync(path.join(root, V, 'ui_careers.js'));
const EL = fs.existsSync(path.join(root, V, 'ui_elite.js'));

const els = new Map();
const ctx2d = new Proxy({}, { get: (t, k) => k in t ? t[k] : () => {}, set: (t, k, v) => { t[k] = v; return true; } });
function el(sel){
  if (!els.has(sel)) els.set(sel, { sel, innerHTML:'', className:'', textContent:'', value:'', hidden:false, disabled:false, scrollTop:0, width:520, height:190,
    style:{}, dataset:{}, classList:{ add(){}, remove(){} }, getContext: () => ctx2d, insertAdjacentHTML(){}, scrollIntoView(){} });
  return els.get(sel);
}
const SAVE_KEY = 'ushist_v2_quarterly';
const store = {};
if (process.env.SAVE) store[SAVE_KEY] = fs.readFileSync(process.env.SAVE, 'utf8');
const sandbox = {
  console, Math, JSON, Object, Array, Number, String, Set, Map, Date, Proxy, setTimeout: () => 0, clearTimeout(){},
  document: { querySelector: el, querySelectorAll: () => [], getElementById: id => el('#' + id), body: el('body') },
  window: { addEventListener(){} },
  localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } },
};
vm.createContext(sandbox);
const code = files.map(f => fs.readFileSync(path.join(root, f), 'utf8')).join('\n;\n') + `
;globalThis.__T = { get S(){ return S; }, set S(v){ S = v; }, setRNG: f => { RNG = f; } };`;
vm.runInContext(code, sandbox, { filename: 'v2ui.js' });
const T = sandbox.__T;
const run = src => vm.runInContext(src, sandbox);
const G = { END_YEAR: run('END_YEAR'), OCC: run('OCC'), occCheck: run('occCheck'), netWorth: run('netWorth') };

function seeded(seed){ let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return (s + 0.5) / 4294967296; }; }
const seed = +(process.argv[2] || 7);
T.setRNG(seeded(seed));
const rnd = seeded(seed * 31 + 1);

const checkHTML = (where) => {
  for (const s of ['#top', '#brief', '#quests', '#life', '#assets', '#bottom', '#modal-body', '#scene', '#career', '#fam', '#net', '#nav', '#wc-mini', '#wc-line', '#wc-bar', '#wc-end', '#wc-end-bar']){
    const h = el(s).innerHTML;
    if (/undefined|NaN|\[object Object\]|Infinity/.test(h)){
      const i = h.search(/undefined|NaN|\[object Object\]|Infinity/);
      throw new Error(`${where}: bad text in ${s}: …${h.slice(Math.max(0, i - 160), i + 60)}…`);
    }
  }
};
const seen = { cards:{}, deaths:0, handovers:0, hunter:0, cmap:0, newJobs:{}, newEdu:{} };
// 把弹窗队列一路点完
function drain(limit = 120){
  for (let i = 0; i < limit; i++){
    const mb = el('#modal-body').innerHTML;
    checkHTML('modal');
    if (!el('#modal').className.includes('show')) return;
    // 决定卡：选第一个选项
    if (mb.includes('cardPick(')){
      const t = run('S.pending[0] && S.pending[0].type'); seen.cards[t] = (seen.cards[t] || 0) + 1;
      run('cardPick(0)'); continue;
    }
    if (mb.includes('id="dz-next"')) seen.deaths++;
    if (mb.includes('id="ho-go"')) seen.handovers++;
    const btns = ['#ev-next', '#rep-next', '#ff-next', '#ho-go', '#dz-next'];
    const hit = btns.find(b => mb.includes(`id="${b.slice(1)}"`));
    if (mb.includes('class="btn choice"')){
      // 事件卡的选项：界面闭包拿不到，这里直接关掉，进入下一步
      const b = el('#ev-next'); if (b._clicked !== mb && b.onclick && mb.includes('id="ev-next"')){ b._clicked = mb; b.onclick(); continue; }
      run('closeModal()');
      return 'choice';
    }
    if (!hit) return;
    const f = el(hit).onclick; el(hit).onclick = null;
    if (!f) return;
    f();
  }
}

if (process.env.SAVE){
  run('showStart()');
  if (!el('#modal-body').innerHTML.includes('继续')) throw new Error('continue button missing for old save');
  run('resume(load())');
  drain();
} else {
  run('showStart()');
  run(`START.gender = '${seed % 2 ? 'F' : 'M'}'; START.bg = '${['work', 'mid', 'rich'][seed % 3]}'; beginNew();`);
  if (!el('#modal-body').innerHTML.includes('欢迎')) throw new Error('welcome missing');
  el('#ev-next').onclick();                    // 开始第一个季度
}

let loops = 0, choices = 0;
const pick = a => a[Math.floor(rnd() * a.length)];
while (true){
  if (T.S.year > G.END_YEAR) break;
  const r = drain();
  if (r === 'choice') choices++;
  if (T.S.year > G.END_YEAR) break;
  if (T.S.stage !== 'act'){ drain(); if (T.S.stage !== 'act'){ if (T.S.year > G.END_YEAR) break; run('startQuarter()'); drain(); continue; } }
  checkHTML(`${T.S.year}Q${T.S.q} main`);
  // DUMP=文件 DUMP_YEAR=年份：玩到这一年就把存档写出来（用来做"旧存档"）
  if (process.env.DUMP && T.S.year >= +process.env.DUMP_YEAR){ run('save()'); fs.writeFileSync(process.env.DUMP, store[SAVE_KEY]); console.log('dumped', T.S.year, T.S.q); process.exit(0); }
  // KILL=年份：这一年让主角去世（测试托管和交棒）
  if (process.env.KILL && T.S.year === +process.env.KILL && !T.S.dead && !seen.killed && (seen.killed = true)) run(`S.dead = S.gender === 'M' ? { cause:'war', war:'ww2', y:S.year, q:S.q, age:S.age } : { cause:'birth', y:S.year, q:S.q, age:S.age }`);
  // 打开各个界面
  const views = ['showJobs()', 'showEdu()', 'showResume()', 'showEnergy()', 'showGlossary()', 'showHelp()', 'showTime()'];
  if (P2) views.push('showDating()', 'showFamily()', 'showDraft()');
  if (LF) views.push('showSpend()');
  if (SH) views.push("goTab('career')", "goTab('money')", "goTab('me')", "goTab('family')", "goTab('net')", "goTab('home')", 'showMenu()');
  // 一屏页面的子页：每个子页都画一遍（家庭、人脉、财富、生活）
  if (fs.existsSync(path.join(root, V, 'ui_pages.js'))) views.push(
    "SUB.family = 'sp'; goTab('family')", "SUB.family = 'love'; goTab('family')", "SUB.family = 'split'; goTab('family')", "SUB.family = 'kids'; goTab('family')",
    "SUB.net = 'orgs'; goTab('net')", "SUB.net = 'people'; goTab('net')", "SUB.net = 'status'; goTab('net')",
    "SUB.money = 'intel'; goTab('money')", "SUB.money = 'mgr'; goTab('money')", "SUB.money = 'assets'; goTab('money')",
    "SUB.me = 'time'; goTab('me')", "SUB.me = 'me'; goTab('home')",
    "SUB.career = 'me'; goTab('career')", "SUB.career = 'jobs'; goTab('career')",
    ...['wage', 'top', 'hrs', 'hr', 'p'].map(k => `setJQ('sort','${k}')`), "setJQ('f','all')", "setJQ('edu','1')", "setJQ('hrs','le40')", "setJQ('odds','0.15')", "setJQ('page',1)",
    "PICK.job = Object.keys(OCC)[S.year % Object.keys(OCC).length]; render()",
    "setJQ('f','ok')", "setJQ('edu','all')", "setJQ('hrs','all')", "setJQ('odds','all')", "SUB.career = 'me'; goTab('home')",
    ...['cash', 'savings', 'mmf', 'bonds', 'stocks', 'gold', 'reit', 'picks', 'btc', 'deals', 'house', 'debt', 'stu', 'locked'].map(k => `PICK.asset = '${k}'; render()`));
  if (CH && rnd() < 0.15) views.push('showWealth()', "wcSet('range','gen')", "wcSet('unit','nom')", "wcSet('scale','lin')", "wcSet('table','y')", "wcSet('range','10y')", "wcSet('table','x')", "wcSet('range','all')", "wcSet('unit','real')", "wcSet('scale','log')");
  for (const f of views){ run(f); checkHTML(`${T.S.year}Q${T.S.q} ${f}`); }
  run('closeModal()');
  // 随机做点事
  const S2 = T.S;
  if (!S2.job && !S2.mil && rnd() < 0.6){
    const ok = Object.keys(G.OCC).filter(k => !G.occCheck(S2, k));
    if (ok.length){ const k = ok[Math.floor(rnd() * ok.length)]; run(`doApply('${k}')`); checkHTML('apply');
      const a = S2.apps.find(x => x.stage === 'interview'); if (a){ run(`doInterview(${a.id})`); const b = S2.apps.find(x => x.stage === 'offer'); if (b) run(`doAccept(${b.id})`); } }
  }
  if (!S2.school && !S2.mil && S2.age < 24 && rnd() < 0.3){ run(`doEnroll('state')`); checkHTML('enroll'); }
  if (rnd() < 0.3){ el('#amt-savings').value = String(Math.floor(S2.cash / 2)); run(`doTrade('savings','buy')`); }
  if (S2.unlocked.stocks && rnd() < 0.4){ el('#amt-stocks').value = String(Math.floor(S2.cash / 2)); run(`doTrade('stocks','buy')`); }
  if (S2.unlocked.margin && rnd() < 0.05){ el('#amt-stocks').value = String(Math.floor((S2.stocks - S2.loan) * 0.5)); run(`doTrade('stocks','borrow')`); }
  if (S2.unlocked.home && !S2.props.length && rnd() < 0.1) run(`doBuyHouse('home','loan')`);
  if (rnd() < 0.15){ run('showTime()'); el('#t-save').onclick && el('#t-save').onclick(); }
  // 第三阶段：消费档次、颜值、人寿保险
  if (LF && rnd() < 0.12){ run('showSpend()'); run(`spdSet('${pick(['house','food','car','look','health','read','fun','travel'])}', '${pick(['low','norm','high','lux'])}')`);
    if (rnd() < 0.3) run(`spdSet('give', '${pick(['none','norm','high','tithe'])}')`); checkHTML('spend-draft'); run('doSaveSpend()'); checkHTML('spend'); run('closeModal()'); }
  if (LF && rnd() < 0.02){ run(`doLooks('${pick(['braces','surgery','botox'])}')`); checkHTML('looks'); run('closeModal()'); }
  if (LF && rnd() < 0.02){ run(`doIns('${pick(['none','x5','x10'])}')`); checkHTML('ins'); run('closeModal()'); }
  // 第四阶段：个股、REITs、比特币
  if (IV && S2.unlocked.picks && rnd() < 0.15){ run('showPicks()'); checkHTML('picks'); const ks = run('pkList()'); if (ks.length){ const k = pick(ks); el('#amt-pk-' + k).value = String(Math.floor(S2.cash / 3)); run(`doPick('${k}','buy')`); checkHTML('pick-buy'); } run('closeModal()'); }
  if (IV && S2.pk && Object.keys(S2.pk).length && rnd() < 0.05){ const k = pick(Object.keys(S2.pk)); el('#amt-pk-' + k).value = String(Math.floor(S2.pk[k].v / 2)); run(`doPick('${k}','sell')`); run('closeModal()'); }
  if (IV && S2.unlocked.reit && rnd() < 0.1){ el('#amt-reit').value = String(Math.floor(S2.cash / 4)); run(`doInvTrade('reit','buy')`); }
  if (IV && S2.unlocked.btc && rnd() < 0.15){ el('#amt-btc').value = String(Math.floor(S2.cash / 5)); run(`doInvTrade('btc', '${pick(['buy','buy','sell'])}')`); if (rnd() < 0.3) run(`doBtcCust('${pick(['ex','self','etf'])}')`); run('showBtcInfo()'); checkHTML('btc'); run('closeModal()'); }
  // 第七阶段：人脉与地位（请吃饭、请人帮忙、卖游艇、辞去董事）
  if (EL && S2.age >= 18 && rnd() < 0.1){ run('showCircle()'); checkHTML('circle');
    const cs = run('S.elite.contacts.map(c => c.id)');
    if (cs.length){ const id = pick(cs); run(`doTreat(${id})`); checkHTML('treat'); const f = run(`(CROLE[contactBy(${id}).role].fav.find(f => !favorCheck(contactBy(${id}), f)) || '')`); if (f){ run(`doFavor(${id}, '${f}')`); checkHTML('favor'); } }
    if (run('!!S.elite.yacht') && rnd() < 0.2){ run('doSellYacht()'); checkHTML('yacht'); }
    if (run('S.elite.boards.length') && rnd() < 0.1){ run('doLeaveBoard(0)'); checkHTML('board'); }
    run('closeModal()'); }
  // 第六阶段：社团、工会、私人投资机会
  if (DL && rnd() < 0.08){ run('showOrgs()'); checkHTML('orgs'); const ks = run('ORG_ORDER.filter(k => !orgElig(k))');
    if (ks.length && rnd() < 0.6){ run(`doOrg('${pick(ks)}')`); checkHTML('org-toggle'); } run('closeModal()'); }
  if (DL && S2.dealOffer && rnd() < 0.7){ run('showDeals()'); checkHTML('deals');
    if (rnd() < 0.4){ run('doDD()'); checkHTML('dd'); }
    if (S2.dealOffer && rnd() < 0.6){ el('#amt-deal').value = String(Math.max(Math.floor(S2.dealOffer.min || 0), Math.floor((S2.cash + S2.savings) * pick([0.1, 0.3, 0.6])))); run('doInvestDeal()'); checkHTML('deal-invest'); }
    else if (S2.dealOffer && rnd() < 0.5){ run('doDeclineDeal()'); checkHTML('deal-decline'); }
    run('closeModal()'); }
  if (DL && S2.deals && S2.deals.length && rnd() < 0.04){ run('showDeals()'); const d = pick(S2.deals); run(`doSellDeal(${d.id})`); checkHTML('deal-sell'); run('closeModal()'); }
  // 第七阶段：职业路线图、岗位筛选、猎头、新的学校
  if (CR && rnd() < 0.05){ run('showCareerMap()'); checkHTML('career-map'); seen.cmap++; run('closeModal()'); }
  if (CR && rnd() < 0.08){ run('showJobs()'); const fs2 = run('Object.keys(FIELDS)'); run(`setJobF('${pick(['ok', 'all', ...fs2])}')`); checkHTML('job-filter'); run("setJobF('ok')"); run('closeModal()'); }
  if (CR && S2.job && !S2.mil && rnd() < 0.3){
    const hk = run('Object.keys(OCC).filter(k => !occCheck(S, k) && hunterLv(S, k) >= 2 && targetLevel(S, k) < 2 && !S.apps.some(a => a.key === k) && !(S.job && S.job.key === k && S.job.level >= 2))');
    if (hk.length){ const k = pick(hk); run('showJobs()'); run(`doApply('${k}', 2)`); checkHTML('hunter'); seen.hunter++;
      const a = S2.apps.find(x => x.key === k && x.stage === 'interview'); if (a && rnd() < 0.5){ run(`doInterview(${a.id})`); const b = S2.apps.find(x => x.key === k && x.stage === 'offer'); if (b) run(`doAccept(${b.id})`); }
      run('closeModal()'); }
  }
  if (CR && !S2.school && !S2.mil && S2.age < 32 && rnd() < 0.05){
    const ks = ['pharm', 'dds', 'phd', 'flight', 'cdl'].filter(k => run(`PROGRAMS['${k}'] && !programCheck('${k}', eduSel('${k}'))`));
    if (ks.length){ const k = pick(ks); run('showEdu()'); run(`doEnroll('${k}')`); checkHTML('enroll-' + k); if (S2.school && S2.school.key === k) seen.newEdu[k] = (seen.newEdu[k] || 0) + 1; run('closeModal()'); }
  }
  if (CR && S2.job && run(`!!OCC['${S2.job.key}'].ladder && ['police','firefighter','trucker','electrician','retail','restaurant','journalist','pharmacist','dentist','professor','scientist','pilot','stewardess','operator','miner','domestic','realtor','insurance','adman','consultant','datasci','architect'].includes('${S2.job.key}')`)) seen.newJobs[S2.job.key] = (seen.newJobs[S2.job.key] || 0) + 1;
  if (P2){
    // 恋爱
    if (S2.unlocked.dating && !S2.married){
      if (S2.dating.pool.length && !S2.dating.rel && rnd() < 0.5) run(`doAskOut(${S2.dating.pool[0].id})`);
      if (S2.dating.rel && run('canPropose()') === null && rnd() < 0.5){ run('doPropose()'); drain(); }
      if (rnd() < 0.04) run(`doToggleChannel('${pick(['church', 'bar', 'online', 'club'])}')`);
      if (rnd() < 0.02) run('doLooking()');
      if (S2.dating.rel && rnd() < 0.01){ run('doBreakUp()'); run('doBreakUp()'); }
    }
    // 家庭
    if (S2.married){
      if (rnd() < 0.08) run(`doRole('${pick(['house', 'kids'])}', '${pick(['me', 'spouse', 'both', 'hire'])}')`);
      if (rnd() < 0.04) run(`doRole('money', '${pick(['me', 'spouse', 'advisor', 'robo'])}')`);
      if (rnd() < 0.08) run(`doPay(${Math.round(run('fairPay().total') / 4 * pick([0, 0.5, 1]))})`);
      if (rnd() < 0.05) run("typeof doTalk === 'function' && S.spouse && doTalk(S.spouse.work === 'full' ? 'raise' : 'work')");
      if (rnd() < 0.08) run(`doPlan('${pick(['avoid', 'natural', 'try'])}')`);
      if (rnd() < 0.05) run(`doSpWork('${pick(['home', 'part', 'full'])}')`);
      if (rnd() < 0.004){ run('doDivorce()'); run('doDivorce()'); drain(); }
    }
    for (const k of run('liveKids()')) if (rnd() < 0.03) run(`doInv(${k.id}, '${pick(['basic', 'plus', 'elite'])}')`);
    if (S2.job && rnd() < 0.01) run('doPartTime()');
    if (run('kidsHome().length') && rnd() < 0.05) run(`S.time.tutor = ${pick([0, 3, 6])}`);
    for (const f of ['showDating()', 'showFamily()', 'showDraft()']){ run(f); checkHTML(`${T.S.year}Q${T.S.q} after ${f}`); }
    run('closeModal()');
  }
  checkHTML(`${S2.year}Q${S2.q} after actions`);
  // 结束本季或快进
  if (rnd() < 0.15) run('doFF()'); else run('endTurn()');
  loops++;
  if (loops > 2500) throw new Error('too many loops');
}
drain();
run('showEnd()'); checkHTML('end');
const S = T.S;
if (process.env.NWDBG) console.log(JSON.stringify(run('({ cash:S.cash, sav:S.savings, mmf:S.mmf, bonds:S.bonds, stocks:S.stocks, loan:S.loan, gold:goldVal(), house:houseVal(), mort:mortBal(), debt:S.debt, stu:stuBal(), pick:pickVal(), other:otherInvVal(), age:S.age, edu:S.edu, job:S.job && S.job.key, spend:S.spend, kids:S.kids.length })')));
const fam = P2 ? { gens: S.genLog.length + 1, genLog: S.genLog.map(g => `${g.name}(${g.born}-${g.to}${g.died ? ',' + g.died : ''}${g.kids != null ? ',孩子' + g.kids : ''})`), cards: seen.cards, deaths: seen.deaths, handoverScreens: seen.handovers } : {};
console.log(JSON.stringify({ seed, loops, choices, year: S.year, nw: Math.round(G.netWorth()), gen: S.gen, concepts: S.concepts.length, ...fam, ...(CR ? { hunter: seen.hunter, cmap: seen.cmap, newJobs: seen.newJobs, newEdu: seen.newEdu, job: S.job ? S.job.key + ':' + S.job.level : null } : {}), ...(DL ? { deals: (S.dealLog || []).length, holding: (S.deals || []).length, orgs: Object.keys(S.orgs || {}).filter(k => S.orgs[k]).join(',') } : {}), saved: Object.keys(store) }));
