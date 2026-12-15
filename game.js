// ═════════ 状态 ═════════
const SAVE_KEY = 'ushist_1925_v2';
let S = null;

function newState(job){
  return {
    year:START_YEAR, age:25, gen:0, job, married:false, mmf:0,
    cash:300, savings:1200, bonds:0, stocks:0, loan:0, goldOz:0, goldHidden:false,
    props:[], house:null, mortgage:null, debt:0,
    flags:{}, votes:{}, preds:{}, predOk:0, predN:0,
    concepts:[], cpiIdx:1, spIdx:100,
    history:[{ year:START_YEAR, sp:100, nw:1500, real:1500 }],
    jobTried:null, pred:null, lastStatus:'刚刚开始工作',
  };
}
const fmt = n => Math.round(n).toLocaleString('en-US');
const money = n => (n<0?'-$':'$') + fmt(Math.abs(n));
const pct = (n,sign=true) => (sign&&n>0?'+':'') + n.toFixed(1) + '%';
const $ = s => document.querySelector(s);

function payFrom(S, amt){
  const fromCash = Math.min(Math.max(S.cash,0), amt);
  S.cash -= fromCash; amt -= fromCash;
  const fromSav = Math.min(S.savings, amt);
  S.savings -= fromSav; amt -= fromSav;
  S.cash -= amt; // 不够就变成负数，年底自动变卖/举债
}
function goldVal(){ return S.goldOz * goldPrice(S.year); }
// 房产列表：{ kind:'home'|'rent', value, bought, mort:{bal,rate,type,years}|null }
function migrateProps(){
  S.props = S.props || [];
  if (S.house){ S.props.push({ kind:'home', value:S.house.value, bought:S.house.bought, mort:S.mortgage||null }); S.house=null; S.mortgage=null; }
}
function houseVal(){ return (S.props||[]).reduce((a,p)=>a+p.value, 0); }
function mortBal(){ return (S.props||[]).reduce((a,p)=>a+(p.mort?p.mort.bal:0), 0); }
function hasHome(){ return (S.props||[]).some(p=>p.kind==='home'); }
function rentals(){ return (S.props||[]).filter(p=>p.kind==='rent'); }
function netWorth(){
  return S.cash + S.savings + (S.mmf||0) + S.bonds + S.stocks - S.loan + goldVal()
       + houseVal() - mortBal() - S.debt + (S.flags.florida||0);
}
function housePriceNow(){
  let idx = 1; for (let y=START_YEAR; y<S.year; y++) idx *= 1 + D[y].house/100;
  return 5000 * idx;
}
function annuity(bal, r, n){ return n<=0 ? bal : bal*r/(1-Math.pow(1+r,-n)); }

function save(){ try{ localStorage.setItem(SAVE_KEY, JSON.stringify(S)); }catch(e){} }
function load(){ try{ return JSON.parse(localStorage.getItem(SAVE_KEY)); }catch(e){ return null; } }

// ═════════ 模拟一年 ═════════
function simulateYear(){
  const Y = S.year, d = D[Y], job = JOBS[S.job];
  const notes = [], lessons = [];
  const before = { cash:S.cash, savings:S.savings, mmf:S.mmf||0, bonds:S.bonds, stocks:S.stocks-S.loan, gold:goldVal(), house:houseVal()-mortBal(), nw:netWorth(), real:netWorth()/S.cpiIdx };

  // —— 收入
  const adj = job.adj ? job.adj(Y) : {};
  let wage = d.wage * job.wage * (adj.w ?? 1);
  if (S.job==='farmer') wage *= d.farm;
  if (S.job==='teacher' && Y>=1932 && Y<=1934){ wage *= 0.85; notes.push('🍎 地方政府税收锐减，教师减薪 15%。'); }
  let unemployed = false;
  if (job.risk>0 && Math.random() < d.unemp/100*job.risk*(adj.r ?? 1)){
    unemployed = true; wage *= reliefRate(Y);
    notes.push(`😞 你今年失业了，只拿到正常收入的 ${Math.round(reliefRate(Y)*100)}%（${Y<1933?'靠打零工和教会救济':Y<1935?'靠新政的紧急救济':Y<1951?'靠失业保险和公共工程':Y===2020?'疫情期间失业救济每周额外加 $600':'靠失业保险'}）。`);
  }
  if (S.job==='farmer' && d.farm<0.8) notes.push('🌾 农产品价格低迷，农场收入大减。');
  let spouse = 0;
  if (S.married) spouse = d.wage*spouseShare(Y);
  const tax = (wage+spouse) * taxRate(Y);

  // —— 支出
  const midCpi = S.cpiIdx * (1 + d.cpi/200);
  // 1950 年后生活水平随社会平均收入一起提高（"和邻居看齐"）
  const baseLiving = Y<=1950 ? 1000*midCpi : 0.72*d.wage;
  let living = baseLiving * (S.married?1.3:1) * (S.job==='farmer'?0.8:1) * (hasHome()?0.8:1);
  let upkeep = 0, mortPay = 0, rentIn = 0, rentCost = 0;
  const vacancy = Math.min(0.6, d.unemp/100*1.5);   // 失业越多，空置和欠租越多
  S.props.forEach(p=>{
    if (p.kind==='home') upkeep += p.value*0.01;
    else { rentIn += p.value*rentYield(Y)/100*(1-vacancy); rentCost += p.value*0.02; }  // 房产税+维修+管理约 2%
    const m = p.mort; if (!m) return;
    const interest = m.bal*m.rate;
    if (m.type==='amort'){ const pay = Math.min(annuity(m.bal,m.rate,m.years), m.bal+interest); mortPay += pay; m.bal = m.bal + interest - pay; m.years--; if (m.bal<1) p.mort=null; }
    else mortPay += interest;
  });
  if (rentals().length && vacancy>0.15) notes.push(`🏚️ 经济萧条，你的出租房有约 ${Math.round(vacancy*100)}% 的租金收不上来（空置或租客付不起房租）。`);
  if (rentals().length && Y>=1943 && Y<=1946) notes.push('📋 战时房租管制：租金被冻结，房价却在涨，房东的回报率被压低了。');
  const marginInt = S.loan * callRate(Y)/100;
  const debtInt = S.debt * debtRate(Y); S.debt += debtInt;
  const net = wage + spouse + rentIn - tax - living - upkeep - rentCost - mortPay - marginInt;
  S.cash += net;

  // —— 资产回报
  // 储蓄 + 银行倒闭
  const savRate = savingsRate(Y)/100;
  if (S.savings>0 && BANK_FAIL[Y] && Math.random() < BANK_FAIL[Y]){
    const loss = S.savings*0.35; S.savings -= loss;
    notes.push(`🏚️ 你存钱的银行倒闭了！清算后你损失了 ${money(loss)}（35%）。没有存款保险。`);
    lessons.push('部分准备金与银行挤兑');
  }
  S.savings *= 1 + savRate;
  S.mmf = (S.mmf||0) * (1 + d.bill/100);
  S.bonds *= 1 + d.bond/100;
  // 股票 + 保证金爆仓
  let marginCalled = false;
  if (S.stocks>0){
    if (S.loan>0){
      const trough = S.stocks * (1 + d.dd/100);
      if (trough - S.loan < 0.3*trough){
        marginCalled = true;
        const left = trough - S.loan;
        notes.push(`📞 追加保证金！股价盘中下跌 ${Math.abs(d.dd)}%，券商在低点强制卖出了你全部股票，还清 ${money(S.loan)} 贷款后你只剩 ${money(left)}。`);
        S.cash += left; S.stocks = 0; S.loan = 0;
        lessons.push('杠杆螺旋');
      }
    }
    if (!marginCalled) S.stocks *= 1 + d.sp/100;
  }
  // 房子
  S.props.forEach(p=> p.value *= 1 + d.house/100);
  // 气球贷危机：银行自己都缺钱，到期不肯续贷
  S.props = S.props.filter(p=>{
    const m = p.mort, name = p.kind==='home'?'自住房':'出租房';
    if (m && m.type==='balloon' && Y>=1930 && Y<=1933 && Math.random()<0.35){
      lessons.push('房贷制度与郊区化');
      if (S.cash + S.savings >= m.bal){ payFrom(S,m.bal); notes.push(`🏠 银行拒绝为你的${name}续贷，要求一次还清 ${money(m.bal)}。你咬牙还上了。`); p.mort=null; return true; }
      S.cash += p.value*0.8 - m.bal;
      notes.push(`🏠 银行拒绝为你的${name}续贷，你还不上 ${money(m.bal)}，房子被收回拍卖（按市价 8 折）。`);
      return false;
    }
    if (m && m.type==='balloon' && Y===1934){ m.type='amort'; m.rate=0.05; m.years=15;
      notes.push(`🏠 新政的"房主贷款公司"（HOLC）把你${name}的气球贷换成了 15 年分期贷款，利率 5%。`); }
    return true;
  });

  // —— 现金不足：自动变卖 → 借债
  if (S.cash < 0){
    let need = -S.cash;
    const take = (k)=>{ const x=Math.min(S[k],need); S[k]-=x; need-=x; S.cash+=x; };
    take('savings'); take('mmf'); take('bonds');
    if (need>0 && S.stocks>S.loan){ const x=Math.min(S.stocks-S.loan,need); S.stocks-=x; need-=x; S.cash+=x; }
    if (need>0){ S.debt += need; S.cash = 0; notes.push(`💸 入不敷出，你欠下了 ${money(need)} 的债务（年息 ${Math.round(debtRate(Y)*100)}%）。`); }
    else notes.push('💸 收入不够开销，自动动用了储蓄或变卖了资产。');
  } else if (S.debt>0){ const x=Math.min(S.cash,S.debt); S.cash-=x; S.debt-=x; }
  if (S.flags.florida && Y===1926){ /* 由事件结算 */ }

  // —— 指数
  S.cpiIdx *= 1 + d.cpi/100;
  S.spIdx *= 1 + d.sp/100;

  // —— 预测
  let predMsg = '';
  if (S.pred){
    const up = d.sp > 0, ok = (S.pred==='up')===up;
    S.preds[Y] = S.pred; S.predN++; if (ok) S.predOk++;
    predMsg = ok ? `🎯 你预测${S.pred==='up'?'上涨':'下跌'}，猜对了！` : `❌ 你预测${S.pred==='up'?'上涨':'下跌'}，猜错了。`;
  }
  S.pred = null;

  // —— 自动教训
  if (d.cpi < -3) lessons.push(`通缩年：物价跌了 ${Math.abs(d.cpi)}%，床垫下的现金实际购买力反而上升。欠债的人实际负担更重了。`);
  if (d.cpi > 5) lessons.push(`通胀 ${d.cpi}%：储蓄利率只有 ${(savRate*100).toFixed(1)}%，存款的实际收益为 ${(savRate*100-d.cpi).toFixed(1)}%。`);
  if (d.sp < -15 && d.bond < -10) lessons.push(`股票和债券同时大跌（股 ${d.sp}%、债 ${d.bond}%）。通胀推高利率时，"股债互补"会失灵。`);
  if (d.sp < -20 && before.stocks>0 && !marginCalled) lessons.push(`股市跌了 ${Math.abs(d.sp)}%。你没有借钱，所以至少没有被迫在最低点卖出——"能熬住"本身就是一种优势。`);
  if (d.sp > 25 && before.stocks<=0) lessons.push(`股市涨了 ${d.sp}%，你却没有持股。错过上涨也是一种代价（机会成本）。`);

  const after = { cash:S.cash, savings:S.savings, mmf:S.mmf, bonds:S.bonds, stocks:S.stocks-S.loan, gold:S.goldOz*goldPrice(Y+1), house:houseVal()-mortBal() };
  S.lastStatus = unemployed ? '失业中' : '在职';
  S.year++; S.age++; S.jobTried = null;
  const nw = netWorth();
  S.history.push({ year:S.year, sp:S.spIdx, nw, real:nw/S.cpiIdx });

  return { Y, d, wage, spouse, rentIn, rentCost, tax, living, upkeep, mortPay, marginInt, debtInt, net, before, after, nw, real:nw/S.cpiIdx, notes, lessons, predMsg };
}

// ═════════ 流程 ═════════
let queue = [];
function startYear(){
  migrateProps();
  if (S.year > END_YEAR){ save(); showEnd(); return; }
  save();
  queue = EVENTS.filter(e => e.year===S.year && e.phase==='pre' && (!e.cond || e.cond(S)));
  render();
  nextEvent(()=>{ render(); });
}
function nextEvent(done){
  if (!queue.length){ closeModal(); done(); return; }
  showEventCard(queue.shift(), ()=>nextEvent(done));
}
function advance(){
  const rep = simulateYear();
  queue = EVENTS.filter(e => e.year===rep.Y && e.phase==='post' && (!e.cond || e.cond(S)));
  render();
  nextEvent(()=> showReport(rep));
}

// ═════════ 弹窗 ═════════
function openModal(html, cls=''){
  const m = $('#modal'); m.className = 'modal show '+cls;
  $('#modal-body').innerHTML = html; $('#modal-body').scrollTop = 0;
}
function closeModal(){ $('#modal').className = 'modal'; }

function unlockConcept(name){
  if (!name || S.concepts.includes(name)) return false;
  S.concepts.push(name); renderTop(); return true;
}

function showEventCard(e, next){
  const effectMsg = e.effect ? e.effect(S) : '';
  const choices = (e.choices||[]).filter(c=>!c.cond || c.cond(S));
  openModal(`
    <div class="ev">
      <div class="ev-tag ${e.phase}">${e.year} · ${e.phase==='pre'?'年初':'这一年发生了……'}</div>
      <div class="ev-icon">${e.icon}</div>
      <h2>${e.title}</h2>
      <p class="ev-text">${e.text}</p>
      ${effectMsg?`<div class="ev-effect">${effectMsg}</div>`:''}
      <button class="why-btn" id="why-btn">🤔 为什么会这样？</button>
      <div class="why" id="why" hidden>${e.why}<div class="concept-tag">📘 知识点：${e.concept}</div></div>
      <div class="choices" id="choices">
        ${choices.length ? choices.map((c,i)=>`<button class="btn choice" data-i="${i}">${c.label}</button>`).join('')
                         : `<button class="btn primary" id="ev-next">继续 ▶</button>`}
      </div>
    </div>`, 'event');
  $('#why-btn').onclick = ()=>{
    $('#why').hidden = false; $('#why-btn').hidden = true;
    if (unlockConcept(e.concept)) $('#why').insertAdjacentHTML('beforeend','<div class="new-k">✨ 新知识点 +1</div>');
  };
  if (choices.length){
    document.querySelectorAll('.choice').forEach(b=> b.onclick = ()=>{
      const msg = choices[+b.dataset.i].fx(S);
      $('#choices').innerHTML = `<div class="ev-effect">${msg}</div><button class="btn primary" id="ev-next">继续 ▶</button>`;
      $('#ev-next').onclick = next; render();
    });
  } else $('#ev-next').onclick = next;
}

function showReport(r){
  const row = (k,label)=>{
    const b=r.before[k], a=r.after[k]; if (Math.abs(b)<1 && Math.abs(a)<1) return '';
    const ch = a-b; return `<tr><td>${label}</td><td>${money(b)}</td><td>${money(a)}</td><td class="${ch>=0?'pos':'neg'}">${ch>=0?'+':''}${money(ch)}</td></tr>`;
  };
  const realCh = (r.real/r.before.real - 1)*100;
  openModal(`
    <div class="report">
      <h2>📒 ${r.Y} 年度结算</h2>
      <div class="macro-strip">
        <span>股市 <b class="${r.d.sp>=0?'pos':'neg'}">${pct(r.d.sp)}</b></span>
        <span>国债 <b>${pct(r.d.bond)}</b></span>
        <span>通胀 <b class="${r.d.cpi>3?'neg':''}">${pct(r.d.cpi)}</b></span>
        <span>失业率 <b>${r.d.unemp}%</b></span>
      </div>
      ${r.predMsg?`<div class="ev-effect">${r.predMsg}</div>`:''}
      ${r.notes.map(n=>`<div class="note">${n}</div>`).join('')}
      <h3>💵 收支</h3>
      <table class="tbl">
        <tr><td>工资收入</td><td class="pos">+${money(r.wage)}</td></tr>
        ${r.spouse?`<tr><td>配偶工厂收入</td><td class="pos">+${money(r.spouse)}</td></tr>`:''}
        ${r.tax?`<tr><td>所得税</td><td class="neg">-${money(r.tax)}</td></tr>`:''}
        <tr><td>生活开支</td><td class="neg">-${money(r.living)}</td></tr>
        ${r.rentIn?`<tr><td>房租收入</td><td class="pos">+${money(r.rentIn)}</td></tr>`:''}
        ${r.rentCost?`<tr><td>出租房税费维修</td><td class="neg">-${money(r.rentCost)}</td></tr>`:''}
        ${r.upkeep?`<tr><td>房屋维护</td><td class="neg">-${money(r.upkeep)}</td></tr>`:''}
        ${r.mortPay?`<tr><td>房贷还款</td><td class="neg">-${money(r.mortPay)}</td></tr>`:''}
        ${r.marginInt?`<tr><td>保证金贷款利息（${callRate(r.Y)}%）</td><td class="neg">-${money(r.marginInt)}</td></tr>`:''}
        ${r.debtInt?`<tr><td>债务利息</td><td class="neg">-${money(r.debtInt)}</td></tr>`:''}
        <tr class="sum"><td>结余</td><td class="${r.net>=0?'pos':'neg'}">${r.net>=0?'+':''}${money(r.net)}</td></tr>
      </table>
      <h3>💼 资产变化 <small>（含当年结余）</small></h3>
      <table class="tbl"><tr><th></th><th>年初</th><th>年末</th><th>变化</th></tr>
        ${row('cash','💵 现金')}${row('savings','🏦 储蓄')}${row('mmf','🫙 货币基金')}${row('bonds','📜 国债')}${row('stocks','📈 股票（扣除借款）')}${row('gold','🪙 黄金')}${row('house','🏡 房产（扣除房贷）')}
      </table>
      <div class="nw-line">净资产 <b>${money(r.before.nw)} → ${money(r.nw)}</b><br>
        <small>按 1925 年美元算（扣除通胀）：${money(r.before.real)} → ${money(r.real)}（<span class="${realCh>=0?'pos':'neg'}">${pct(realCh)}</span>）</small></div>
      ${r.lessons.length?`<h3>📘 这一年的教训</h3>`+r.lessons.map(l=> CONCEPTS[l] ? `<div class="lesson">回顾「${l}」：${CONCEPTS[l].why}</div>` : `<div class="lesson">${l}</div>`).join(''):''}
      <button class="btn primary big" id="rep-next">${S.year>END_YEAR?'查看人生总结 ▶':`进入 ${S.year} 年 ▶`}</button>
    </div>`, 'report');
  $('#rep-next').onclick = ()=>{ closeModal(); startYear(); };
}

function showJobs(){
  const d = D[S.year-1];
  const p = Math.max(0.1, Math.min(0.95, 1 - d.unemp/100*3));
  openModal(`<h2>🔎 换工作</h2>
    <p>去年失业率 <b>${d.unemp}%</b>。现在找到新工作的成功率约 <b>${Math.round(p*100)}%</b>，每年只能尝试一次。</p>
    ${jobsAvailable(S.year).filter(([k])=>k!==S.job).map(([k,j])=>`
      <button class="btn job" data-k="${k}"><span class="jicon">${j.icon}</span><b>${j.name}</b><br><small>${j.desc}</small></button>`).join('')}
    <button class="btn" onclick="closeModal()">算了</button>`);
  document.querySelectorAll('.job').forEach(b=> b.onclick = ()=>{
    S.jobTried = true;
    const ok = Math.random() < p;
    if (ok) S.job = b.dataset.k;
    openModal(`<h2>${ok?'🎉 成功！':'😔 没找到'}</h2><p>${ok?`你现在是一名${JOBS[S.job].name}。`:'这年头工作不好找，明年再试试吧。'}</p><button class="btn primary" onclick="closeModal()">好的</button>`);
    render();
  });
}

function showGlossary(){
  const all = Object.keys(CONCEPTS);
  openModal(`<h2>📘 知识图鉴 <small>${S.concepts.length}/${all.length}</small></h2>
    <p class="hint">在事件卡上点击"为什么会这样？"就能解锁知识点。</p>
    ${all.map(k=> S.concepts.includes(k)
      ? `<details class="gl"><summary>${k} <small>${CONCEPTS[k].year}</small></summary><p>${CONCEPTS[k].why}</p></details>`
      : `<div class="gl locked">🔒 ？？？ <small>${CONCEPTS[k].year}</small></div>`).join('')}
    <button class="btn primary" onclick="closeModal()">关闭</button>`);
}

function showHelp(){
  openModal(`<h2>❓ 怎么玩</h2>
  <ul class="help">
    <li>每回合是 <b>1 年</b>。年初会弹出新闻；你在资产面板里调整投资，然后点"过完这一年"。</li>
    <li><b>现金</b>是中转站：买任何资产都要先有现金。工资结余会自动进入现金。</li>
    <li><b>借钱买股</b>（保证金）能放大收益，也会在暴跌时被强制平仓。</li>
    <li>1934 年以前<b>银行可能倒闭</b>；之后有存款保险。</li>
    <li>每年可以<b>预测</b>股市涨跌，猜对了加知识分。</li>
    <li>"1925 年美元"一栏扣除了通胀，代表你真正的购买力。</li>
    <li>数据是真实历史的<b>教学近似值</b>（Ibbotson / Shiller / 劳工统计局等），房价和部分工资为粗略估计。</li>
  </ul><button class="btn primary" onclick="closeModal()">明白了</button>`);
}

// ═════════ 结局 ═════════
function benchmarks(){
  let sp=1, bd=1, bl=1, cpi=1;
  for (let y=START_YEAR; y<=END_YEAR; y++){ sp*=1+D[y].sp/100; bd*=1+D[y].bond/100; bl*=1+savingsRate(y)/100; cpi*=1+D[y].cpi/100; }
  return { sp, bd, bl, cpi, gold: GOLD_END[END_YEAR]/20.67 };
}
function rankTitle(mult){
  // 参考：全放床垫 ≈ ×18，全存银行 ≈ ×35，全买股票 ≈ ×3000+（工人）
  return mult>2500 ? '🏆 百年豪门' : mult>800 ? '🥇 家族财富奠基人' : mult>150 ? '🥈 稳健的中产之家' : mult>30 ? '🥉 熬过风暴的普通人家' : '🌧️ 被时代的浪潮拍打';
}
function showEnd(){
  const b = benchmarks();
  const bench = [['📈 股票（一直持有，分红再投）',b.sp],['📜 长期国债',b.bd],['🏦 银行储蓄',b.bl],['🪙 黄金（假设一直能合法持有）',b.gold],['💵 床垫现金',1]];
  const nw = netWorth(), real = nw/S.cpiIdx, mult = real/1500;
  const kn = S.concepts.length + S.predOk;
  const votes = Object.entries(S.votes).filter(([y,v])=>v!=='-');
  const wins = votes.filter(([y,v])=>WINNERS[y]===v).length;
  const cg = GENS[S.gen||0];
  const gens = [...(S.genLog||[]), { label:cg.label, from:cg.from, to:END_YEAR, start:S.genStart ?? 1500, end:nw, tax:0 }];
  openModal(`<div class="report end">
    <h1>🎬 1925–2025：一个家族的百年</h1>
    <div class="title-badge">${rankTitle(mult)}</div>
    <p>1925 年，你的曾祖辈带着 $1,500 起步。一百年后，这个家族的净资产是 <b>${money(nw)}</b>。<br>
    这一百年物价涨了约 <b>${fmt(b.cpi)} 倍</b>。扣除通胀后，相当于 1925 年的 <b>${money(real)}</b>，是起点的 <b>${mult.toFixed(1)} 倍</b>。</p>
    ${gens.length>1?`<h3>👨‍👩‍👧 三代人</h3><table class="tbl"><tr><th></th><th>接手时</th><th>交出时</th><th>遗产税</th></tr>
      ${gens.map(g=>`<tr><td>${g.label}（${g.from}–${g.to}）</td><td>${money(g.start)}</td><td>${money(g.end)}</td><td>${g.tax?money(g.tax):'—'}</td></tr>`).join('')}</table>`:''}
    <h3>📊 对比：1925 年初把 $1,000 一次性放着不动……</h3>
    <table class="tbl"><tr><th></th><th>2025 年名义</th><th>扣除通胀</th></tr>
      ${bench.map(([n,m])=>`<tr><td>${n}</td><td>${money(1000*m)}</td><td>${money(1000*m/b.cpi)}</td></tr>`).join('')}
    </table>
    <p class="hint">复利的力量：股票年化约 10%，一百年后就是几千倍。代价是中间要熬过 1929–32 年的 -80%、1973–74 年的 -45%、2000–02 年和 2008 年各一次 -50%。床垫里的现金则被通胀吃掉了 90% 以上。</p>
    <h3>🧠 知识</h3>
    <p>解锁知识点 ${S.concepts.length}/${Object.keys(CONCEPTS).length}　·　股市预测 ${S.predOk}/${S.predN} 次正确　·　知识分 <b>${kn}</b></p>
    ${votes.length?`<p>🗳️ 你投了 ${votes.length} 次总统选举，其中 ${wins} 次投给了最终的赢家。</p>`:''}
    <canvas id="end-chart" width="640" height="240"></canvas>
    <button class="btn" onclick="showGlossary()">📘 复习知识图鉴</button>
    <button class="btn primary big" onclick="restart()">🔄 重新开始</button>
  </div>`, 'report');
  drawChart($('#end-chart'), S.history.map(h=>h.year), [
    { data:S.history.map(h=>h.sp*15), color:'#e85d75', label:'股市指数（缩放）' },
    { data:S.history.map(h=>h.real), color:'#2f7de1', label:'家族净资产（1925年美元）' },
  ]);
}

// ═════════ 传承 ═════════
function handOver(){
  const gi = (S.gen||0) + 1, g = GENS[gi], Y = S.year;
  const nw = netWorth(), tax = estateTax(Y, nw);
  S.genLog = S.genLog || [];
  const prev = GENS[gi-1];
  S.genLog.push({ label:prev.label, from:prev.from, to:Y-1, start:S.genStart ?? 1500, end:nw, tax });
  if (tax > 0) payFrom(S, tax);
  S.gen = gi; S.age = Y - g.born; S.married = false; S.flags.car = false;
  S.genStart = nw - tax; S.lastStatus = '刚刚接手家业';
  return { nw, tax, wasMarried: S.married };
}

// ═════════ 交易 ═════════
function trade(asset, action){
  const inp = $(`#amt-${asset}`); let amt = parseFloat(inp?.value);
  const Y = S.year;
  const fail = m => { toast(m); };
  if (!(amt>0) && !['sellall'].includes(action)) return fail('请输入金额');
  switch(asset){
    case 'savings':
      if (action==='buy'){ if (amt>S.cash) return fail('现金不够'); S.cash-=amt; S.savings+=amt; }
      else { amt=Math.min(amt,S.savings); S.savings-=amt; S.cash+=amt; } break;
    case 'mmf':
      if (Y<1972) return fail('货币市场基金 1972 年才出现');
      if (action==='buy'){ if (amt>S.cash) return fail('现金不够'); S.cash-=amt; S.mmf+=amt; }
      else { amt=Math.min(amt,S.mmf); S.mmf-=amt; S.cash+=amt; } break;
    case 'bonds':
      if (action==='buy'){ if (amt>S.cash) return fail('现金不够'); S.cash-=amt; S.bonds+=amt; }
      else { amt=Math.min(amt,S.bonds); S.bonds-=amt; S.cash+=amt; } break;
    case 'stocks':
      if (action==='buy'){ if (amt>S.cash) return fail('现金不够'); S.cash-=amt; S.stocks+=amt; }
      else if (action==='sell'){ const eq=S.stocks-S.loan; amt=Math.min(amt,S.stocks);
        // 卖出时先按比例还贷
        const repay = S.loan>0 ? Math.min(S.loan, amt*S.loan/S.stocks) : 0;
        S.stocks-=amt; S.loan-=repay; S.cash+=amt-repay; }
      else if (action==='borrow'){ const eq=S.stocks-S.loan, lim=maxLeverage(Y)*(eq+0);
        if (S.loan+amt > lim + 0.01) return fail(`最多还能借 ${money(Math.max(0,lim-S.loan))}（当前规则：借款 ≤ ${maxLeverage(Y)} × 你的股票权益）`);
        S.loan+=amt; S.stocks+=amt; }
      else if (action==='repay'){ amt=Math.min(amt,S.loan); if (amt>S.cash) return fail('现金不够'); S.cash-=amt; S.loan-=amt; }
      break;
    case 'gold':
      if (Y < 1975) return fail('1975 年起才能买卖黄金');
      if (action==='buy'){ if (amt>S.cash) return fail('现金不够'); S.cash-=amt; S.goldOz+=amt/goldPrice(Y); }
      else { amt=Math.min(amt,goldVal()); S.goldOz-=amt/goldPrice(Y); S.cash+=amt; } break;
  }
  inp.value=''; render();
}
function buyHouse(kind, mode){
  const price = housePriceNow(), Y=S.year;
  if (kind==='home' && hasHome()) return toast('你已经有自住房了，可以再买出租房');
  const dr = kind==='home' ? downRatio(Y) : downRatioInvest(Y);
  const down = mode==='cash' ? price : price*dr;
  if (S.cash < down) return toast(`现金不够，需要 ${money(down)}`);
  S.cash -= down;
  const p = { kind, value:price, bought:Y, mort:null };
  if (mode==='loan'){ const t = mortgageTerms(Y); p.mort = { bal:price-down, rate:t.rate + (kind==='rent'?0.005:0), type:t.type, years:t.years }; }
  S.props.push(p);
  toast(kind==='home' ? '🏡 你买下了自己的房子！' : `🏘️ 你成了房东！现在有 ${rentals().length} 套出租房`); render();
}
function sellHouse(i){
  const p = S.props[i]; if (!p) return;
  const v = p.value*0.95 - (p.mort?p.mort.bal:0);
  S.cash += v; S.props.splice(i,1); toast(`卖房到手 ${money(v)}（扣 5% 中介费）`); render();
}
function fillMax(asset){ $(`#amt-${asset}`).value = Math.floor(Math.max(0,S.cash)); }

let toastT;
function toast(m){ const t=$('#toast'); t.textContent=m; t.classList.add('show'); clearTimeout(toastT); toastT=setTimeout(()=>t.classList.remove('show'),2600); }

// ═════════ 渲染 ═════════
function renderTop(){
  const nw = netWorth();
  $('#top').innerHTML = `
    <div class="pill year">⏳ ${S.year>END_YEAR?END_YEAR:S.year}</div>
    <div class="pill">${GENS[S.gen||0].label} · 🎂 ${S.year>END_YEAR?S.age-1:S.age} 岁</div>
    <div class="pill money">💰 ${money(nw)}</div>
    <div class="pill real" title="扣除通胀后，相当于1925年的购买力">🧺 1925$ ${money(nw/S.cpiIdx)}</div>
    <button class="pill btnpill" onclick="showGlossary()">📘 ${S.concepts.length}</button>
    <button class="pill btnpill" onclick="showHelp()">❓</button>`;
}
function render(){
  if (!S) return;
  renderTop();
  const Y = Math.min(S.year, END_YEAR), p = D[Y-1], job = JOBS[S.job];
  // 仪表盘
  $('#dash').innerHTML = `
    <h3>📰 经济仪表盘 <small>${Y-1} 年数据</small></h3>
    <div class="ind-grid">
      ${ind('📈 股市回报', pct(p.sp), p.sp>=0?'pos':'neg', '大公司股票一年的总回报（含分红）')}
      ${ind('🛒 通胀率', pct(p.cpi), p.cpi<0?'neg':p.cpi>5?'neg':'', '物价一年变化多少；负数是通缩')}
      ${ind('👷 失业率', p.unemp+'%', p.unemp>10?'neg':'', '想工作但找不到的人占比')}
      ${ind('💲 短期利率', p.bill.toFixed(1)+'%', '', '短期国债利率，反映"钱的价格"')}
    </div>
    <div class="rules">
      ${Y<1972?`<span class="${Y<1933||Y>=1945?'':'off'}">🪙 ${Y<1933?'金本位 ✓':Y<1945?'金本位 ✗':'布雷顿森林体系 ✓'}</span>`:`<span class="off">🪙 美元与黄金脱钩</span>`}
      <span class="${Y>=1934?'':'off'}">🛡️ 存款保险 ${Y>=1934?'✓':'✗'}</span>
      <span>📞 最高借款 ${maxLeverage(Y)}×</span>
      <span>🧾 税率 ${Math.round(taxRate(Y)*100)}%</span>
    </div>
    <canvas id="chart" width="520" height="190"></canvas>`;
  drawChart($('#chart'), S.history.map(h=>h.year), [
    { data:S.history.map(h=>h.sp), color:'#e85d75', label:'股市指数（1925=100）' },
    { data:S.history.map(h=>h.real/15), color:'#2f7de1', label:'你的实际净资产（÷15）' },
  ]);
  // 人生
  const g = GENS[S.gen||0];
  $('#life').innerHTML = `
    <h3>👤 人生 <small>${g.label} · 生于 ${g.born}</small></h3>
    <div class="life-row"><span class="big-icon">${job.icon}</span><div><b>${job.name}</b> · ${S.lastStatus}<br><small>${job.desc}</small></div></div>
    <div class="life-row"><span class="big-icon">${S.married?'💑':'🧍'}</span><div>${S.married?'已婚':'单身'}${hasHome()?' · 🏡 有房':' · 租房'}${rentals().length?` · 🏘️ 房东（${rentals().length} 套）`:''}${S.flags.car?' · 🚗':''}</div></div>
    <button class="btn small" ${S.jobTried||S.year>END_YEAR?'disabled':''} onclick="showJobs()">🔎 换工作${S.jobTried?'（今年已试过）':''}</button>`;
  // 资产（每项都显示年初就能知道的利率/收益信息）
  const sr = savingsRate(Y), by = bondYield(Y), dy = divYield(Y);
  const per1000 = r => `存 $1,000 一年约得 $${Math.round(r*10)}`;
  const hp = housePriceNow(), mt = mortgageTerms(Y), dr = downRatio(Y);
  const capNote = (Y>1950 && Y<1986 && sr < D[Y].bill+1.0) ? '（被 Q 条例封顶）' : '';
  $('#assets').innerHTML = `
    <h3>💼 资产 <small>点名称看说明</small></h3>
    <div class="asset cash"><div class="a-name">${ASSETS.cash.icon} 现金</div><div class="a-val">${money(S.cash)}</div>
      <div class="rate">利息 0% · 工资结余会自动存进这里</div></div>
    ${arow('savings', S.savings, '存入','取出', `<b>年利率 ${sr.toFixed(1)}%</b>${capNote} · ${per1000(sr)}${Y<1934?' · ⚠️ 没有存款保险':''}`)}
    ${Y>=1972 ? arow('mmf', S.mmf||0, '买入','卖出', `<b>收益约 ${D[Y].bill.toFixed(1)}%</b>（随短期利率浮动）· ${per1000(D[Y].bill)}`) : ''}
    ${arow('bonds', S.bonds, '买入','卖出', `<b>票面利率约 ${by.toFixed(1)}%</b> · 利率上升时债券价格会下跌`)}
    <div class="asset">
      <div class="a-name" onclick="toast(ASSETS.stocks.desc)">${ASSETS.stocks.icon} 股票</div>
      <div class="a-val">${money(S.stocks)}${S.loan>0?`<br><small class="neg">借款 ${money(S.loan)} · 权益 ${money(S.stocks-S.loan)}</small>`:''}</div>
      <div class="rate"><b>股息率约 ${dy.toFixed(1)}%</b> · 去年总回报 ${pct(p.sp)} · 股价涨跌无法预知 · 借钱利率 ${callRate(Y).toFixed(1)}%</div>
      <div class="a-ctl">
        <input id="amt-stocks" type="number" min="0" placeholder="金额"><button class="chip" onclick="fillMax('stocks')">全部现金</button>
        <button class="btn small" onclick="trade('stocks','buy')">买入</button>
        <button class="btn small" onclick="trade('stocks','sell')">卖出</button>
        <button class="btn small warn" onclick="trade('stocks','borrow')" title="借钱买股票">借钱买入</button>
        ${S.loan>0?`<button class="btn small" onclick="trade('stocks','repay')">还款</button>`:''}
      </div>
    </div>
    ${Y>=1975 ? arow('gold', goldVal(), '买入','卖出', `${S.goldOz.toFixed(2)} 盎司 × $${fmt(goldPrice(Y))} · 没有利息 · 价格自由浮动，可能大涨也可能大跌`)
      : S.goldOz>0 ? `<div class="asset"><div class="a-name">🪙 黄金</div><div class="a-val">${S.goldOz.toFixed(1)} 盎司 ≈ ${money(goldVal())}</div><div class="rate">${Y<=1932?'金本位：价格固定为 $20.67':'偷偷藏着（1933–1974 年私人持有违法）'}</div></div>` : ''}
    <div class="asset props">
      <div class="a-name">🏘️ 房地产</div><div class="a-val">${money(houseVal()-mortBal())}<br><small>房产 ${money(houseVal())} − 房贷 ${money(mortBal())}</small></div>
      ${rentals().length>4 ? (()=>{ const rs=rentals(), v=rs.reduce((a,p)=>a+p.value,0), m=rs.reduce((a,p)=>a+(p.mort?p.mort.bal:0),0), first=S.props.findIndex(p=>p.kind==='rent');
        return `<div class="prop"><span>🏘️ 出租房 × ${rs.length}</span><span>${money(v)}${m?` <small>· 房贷合计 ${money(m)}</small>`:''}</span><button class="btn small" onclick="sellHouse(${first})">卖出一套（-5%）</button></div>`; })() : ''}
      ${S.props.map((p,i)=> (p.kind==='rent' && rentals().length>4) ? '' : `<div class="prop">
        <span>${p.kind==='home'?'🏡 自住房':'🏘️ 出租房'} <small>${p.bought} 年买入</small></span>
        <span>${money(p.value)}${p.mort?` <small>· 房贷 ${money(p.mort.bal)}（${p.mort.type==='balloon'?'气球贷':'分期'} ${(p.mort.rate*100).toFixed(1)}%）</small>`:''}</span>
        <button class="btn small" onclick="sellHouse(${i})">卖出（-5%）</button></div>`).join('')}
      <div class="rate">一套普通住宅现价约 <b>${money(hp)}</b> · 今年房贷：${mt.label}</div>
      <div class="rate">🏡 <b>自住</b>：省房租（生活开支 -20%），维护费每年约房价 1%。首付 ${Math.round(dr*100)}%</div>
      <div class="rate">🏘️ <b>出租</b>：毛租金回报约 <b>${rentYield(Y).toFixed(1)}%</b>，扣除房产税、维修约 2% 后净回报约 <b>${(rentYield(Y)-2).toFixed(1)}%</b>；萧条时会空置欠租。首付 ${Math.round(downRatioInvest(Y)*100)}%，贷款利率约 ${((mt.rate+0.005)*100).toFixed(1)}%${(rentYield(Y)-2) < (mt.rate+0.005)*100 ? ' · ⚠️ 净租金回报低于贷款利率：贷款买的话，每年要倒贴，只能赌房价上涨':''}</div>
      <div class="a-ctl">
        ${hasHome()?'':`<button class="btn small" onclick="buyHouse('home','cash')">自住·全款</button><button class="btn small" onclick="buyHouse('home','loan')">自住·贷款（首付 ${money(hp*dr)}）</button>`}
        <button class="btn small" onclick="buyHouse('rent','cash')">出租·全款</button>
        <button class="btn small" onclick="buyHouse('rent','loan')">出租·贷款（首付 ${money(hp*downRatioInvest(Y))}）</button>
      </div>
    </div>
    ${S.debt>0?`<div class="asset"><div class="a-name neg">💸 欠债</div><div class="a-val neg">${money(S.debt)}</div><div class="rate">年息 ${Math.round(debtRate(Y)*100)}%，有现金时自动偿还</div></div>`:''}
    ${S.flags.florida?`<div class="asset"><div class="a-name">🌴 佛罗里达地皮</div><div class="a-val">${money(S.flags.florida)}</div></div>`:''}`;
  // 底部
  $('#bottom').innerHTML = S.year>END_YEAR ? '' : `
    <div class="pred">🔮 预测今年股市：
      <button class="chip ${S.pred==='up'?'on':''}" onclick="S.pred=S.pred==='up'?null:'up';render()">📈 涨</button>
      <button class="chip ${S.pred==='down'?'on':''}" onclick="S.pred=S.pred==='down'?null:'down';render()">📉 跌</button>
    </div>
    <button class="btn primary big" onclick="advance()">过完 ${S.year} 年 ▶</button>`;
}
function ind(label, val, cls, tip){ return `<div class="ind" title="${tip}"><div class="ind-l">${label}</div><div class="ind-v ${cls}">${val}</div></div>`; }
function arow(k, val, buy, sell, rate=''){
  return `<div class="asset">
    <div class="a-name" onclick="toast(ASSETS['${k}'].desc)">${ASSETS[k].icon} ${ASSETS[k].name}</div>
    <div class="a-val">${money(val)}</div>
    ${rate?`<div class="rate">${rate}</div>`:''}
    <div class="a-ctl"><input id="amt-${k}" type="number" min="0" placeholder="金额"><button class="chip" onclick="fillMax('${k}')">全部现金</button>
      <button class="btn small" onclick="trade('${k}','buy')">${buy}</button><button class="btn small" onclick="trade('${k}','sell')">${sell}</button></div>
  </div>`;
}

// 对数坐标：100 年里数字相差几万倍；在对数图上，同样的百分比涨跌 = 同样的高度
function drawChart(cv, xs, series){
  if (!cv) return;
  const ctx = cv.getContext('2d'), W=cv.width, H=cv.height, pad={l:46,r:10,t:26,b:22};
  ctx.clearRect(0,0,W,H);
  const all = series.flatMap(s=>s.data).filter(v=>v>0);
  const lo = Math.log10(Math.max(1, Math.min(...all)*0.8)), hi = Math.log10(Math.max(...all)*1.25);
  const x0 = START_YEAR, x1 = Math.min(END_YEAR+1, Math.max(xs[xs.length-1]+10, 1951));
  const X = x => pad.l + (x-x0)/(x1-x0)*(W-pad.l-pad.r);
  const Yv = v => H-pad.b - (Math.log10(Math.max(v,1))-lo)/((hi-lo)||1)*(H-pad.t-pad.b);
  ctx.font='11px sans-serif'; ctx.strokeStyle='#e3e3d3'; ctx.lineWidth=1;
  const step = (x1-x0) > 60 ? 20 : (x1-x0) > 30 ? 10 : 5;
  for (let y=1925; y<=x1; y+=step){ ctx.beginPath(); ctx.moveTo(X(y),pad.t); ctx.lineTo(X(y),H-pad.b); ctx.stroke(); ctx.fillStyle='#888'; ctx.fillText(y, X(y)-12, H-6); }
  for (let e=Math.ceil(lo); e<=hi; e++){
    const yy=Yv(10**e); ctx.beginPath(); ctx.moveTo(pad.l,yy); ctx.lineTo(W-pad.r,yy); ctx.stroke();
    ctx.fillStyle='#999'; ctx.fillText(e>=6?(10**(e-6))+'M':e>=3?(10**(e-3))+'K':String(10**e), 4, yy+4);
  }
  // 危机阴影：大萧条、石油危机、互联网泡沫、金融危机
  ctx.fillStyle='rgba(0,0,0,0.05)';
  [[1929.8,1933],[1973.8,1975],[2000.2,2003],[2007.8,2009.3]].forEach(([a,b])=>{ if (a<x1) ctx.fillRect(X(a),pad.t,X(Math.min(b,x1))-X(a),H-pad.t-pad.b); });
  series.forEach((s,i)=>{
    ctx.strokeStyle=s.color; ctx.lineWidth=2.5; ctx.beginPath();
    s.data.forEach((v,j)=>{ const px=X(xs[j]), py=Yv(v); j?ctx.lineTo(px,py):ctx.moveTo(px,py); }); ctx.stroke();
    ctx.fillStyle=s.color; ctx.fillRect(pad.l+i*190,6,10,10); ctx.fillStyle='#444'; ctx.fillText(s.label, pad.l+14+i*190, 15);
  });
  ctx.fillStyle='#aaa'; ctx.fillText('对数坐标', W-58, 15);
}

// ═════════ 开始 ═════════
function showStart(){
  const saved = load();
  openModal(`<div class="start">
    <div class="logo">🇺🇸📈</div>
    <h1>美国百年</h1>
    <h2 class="sub">1925–2025：一个家族、三代人、一百年的经济史</h2>
    <p>你是一个生于 1900 年的普通美国人。从咆哮的二十年代开始，你和你的子孙要经历大萧条、二战、滞胀、互联网泡沫、金融危机和疫情。1965 年和 1995 年，家产会传给下一代。每个事件背后都有一个"为什么"。</p>
    ${saved && saved.year ? `<button class="btn primary big" id="cont">▶ 继续游戏（${Math.min(saved.year,END_YEAR)} 年）</button>`:''}
    <h3>选择你的职业</h3>
    <div class="jobs">${jobsAvailable(START_YEAR).map(([k,j])=>`
      <button class="btn job" data-k="${k}"><span class="jicon">${j.icon}</span><b>${j.name}</b><br><small>${j.desc}</small></button>`).join('')}</div>
    <p class="hint">起始资产：现金 $300 + 银行储蓄 $1,200。当时平均年薪约 $1,430。</p>
  </div>`, 'start');
  if ($('#cont')) $('#cont').onclick = ()=>{ S = Object.assign(newState(saved.job), saved); closeModal(); startYear(); };
  document.querySelectorAll('.job').forEach(b=> b.onclick = ()=>{ S = newState(b.dataset.k); closeModal(); startYear(); });
}
function restart(){ localStorage.removeItem(SAVE_KEY); S=null; showStart(); }

window.addEventListener('DOMContentLoaded', showStart);
