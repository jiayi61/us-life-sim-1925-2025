// ═══════════════════════════════════════════════════════════════
// 新概念的出场节奏：什么时候介绍什么（只管界面，不改结算）
//   第 1 季：欢迎（精力、回合、目标）→ 人生第一个选择：工作还是读书
//   第 2 季：钱放在哪里（财富页开放）
//   第 3 季：时间与能力（生活页开放）
//   第 4 季：国债，有工作的话讲年终考评怎么升职；第 5 季：股票，快进按钮出现；第 6 季：恋爱（家庭页开放）；第 7 季起：自己当家以后的消费档次
//   每季最多两张"新概念"卡（新的投资方式也算在里面）；新开放的页面在导航上挂 NEW
// ═══════════════════════════════════════════════════════════════
const TUT_MAX = 2;
let TUT_GO = null;                         // 卡片上的"去看看"：这一季的卡片都看完以后再跳过去

function tutState(){ if (!S.tut) S.tut = { seen:{}, fresh:{} }; if (!S.tut.fresh) S.tut.fresh = {}; return S.tut; }
const tutSeen = k => !!(S && S.tut && S.tut.seen && S.tut.seen[k]);
function tutMark(k){ tutState().seen[k] = 1; }
function tutFresh(tab){ if (tab && tab !== TAB) tutState().fresh[tab] = 1; }
const tq = () => qi(S.year, S.q);
// 新的投资方式、人生阶段解锁以后，对应的页面挂 NEW
const UNLOCK_TAB = { bonds:'money', stocks:'money', home:'money', rental:'money', margin:'money', mmf:'money', gold:'money', picks:'money', reit:'money', btc:'money',
  dating:'family', family:'family', draft:'career', orgs:'net', union:'career' };
function tutUnlocked(k){ tutFresh(UNLOCK_TAB[k]); }
const isInfoUnlock = k => { const u = UNLOCKS.find(x => x.k === k); return !!(u && u.info); };

// —— 卡片
function goJobs(){ goTab('career'); showJobs(); }
function goEdu(){ goTab('career'); showEdu(); }
function tutFirst(){
  const Y = S.year, Q = S.q, B = BACKGROUNDS[S.bg], j = S.job;
  // 和求职市场里的算法一样：按你的竞争力估计起薪
  const all = Object.keys(OCC).filter(k => occOpen(k, Y) && !occCheck(S, k) && !(j && j.key === k))
    .map(k => { const od = jobOdds(S, k, Y, Q), lv = od.level; return { k, lv, p: od.p, w: occWage(S, k, lv, Y, clamp(Math.exp(0.012 * (od.sc.s - od.mu)), 0.75, 1.55)) }; });
  const good = all.filter(t => t.p >= 0.5).sort((a, b) => b.w - a.w);
  const top = (good.length ? good : all.sort((a, b) => b.p - a.p)).slice(0, 3);
  const jobs = top.map(t => `<li>${OCC[t.k].icon} ${OCC[t.k].titles[t.lv]}：录取约 <b>${pc(t.p)}</b>，年薪约 ${money(t.w)}</li>`).join('');
  const st = PROGRAMS.state, sel = eduSel('state'), bad = programCheck('state', sel), od = admitOdds('state', sel);
  const cost = st.cost(Y) * D[Y].wage, share = S.gen === 0 ? B.college : 0, [sy, sq] = qOf(nextStart('state'));
  const uni = bad ? `<p class="hint">🎓 读大学：${bad}。${hasCred(S, 'hs') ? '' : '可以先上夜校补读高中（不用辞职）。'}</p>`
    : `<div class="pick-col"><h4>🎓 先读大学</h4><ul class="help">
        <li>州立大学 4 年，每年约 <b>${money(cost)}</b>（含食宿）${share ? `，父母出 ${pc(share)}` : '，要自己出'}</li>
        <li>录取概率约 <b>${pc(od.p)}</b>；${qName(sy, sq)}开学，现在就可以报名（⚡${ECOST.enroll}）</li>
        <li>代价：四年少赚的工资；回报：工程师、教师、会计、律师这些岗位要文凭</li></ul></div>`;
  return { icon: j ? OCC[j.key].icon : '🧭', title: j ? '这一季做什么？' : '人生第一个选择：工作，还是读书？', html:`
    ${j ? `<p>你已经是${OCC[j.key].titles[j.level]}，年薪约 <b>${money(jobWageAnnual())}</b>。可以照常上班攒钱，也可以看看别的路：</p>` : `<p>${B.desc}</p>`}
    <div class="pick2">
      <div class="pick-col"><h4>💼 ${j ? '换一份工作' : '现在去工作'}</h4>${good.length ? '<small>录取概率过半的岗位里，工资最高的几个：</small>' : ''}<ul class="help">${jobs || '<li>现在没有你能应聘的岗位</li>'}</ul>
        <small>概率来自你的能力、学历、经验和这一季的失业率。投简历 ⚡${ECOST.apply}，面试 ⚡${ECOST.interview}。</small></div>
      ${uni}
    </div>
    <p class="hint">⚡ 这一季你有 ${Math.round(S.energy)} 点精力。做完决定，点右下角的 <b>结束本季 ▶</b>。</p>`,
    go: [{ label:'🔎 去求职市场', fn: goJobs }, ...(bad ? (hasCred(S, 'hs') ? [] : [{ label:'🌙 看看夜校', fn: goEdu }]) : [{ label:'🎓 看看读书', fn: goEdu }])], ok:'我先想想' };
}
function tutMoney(){
  const Y = S.year, sr = savingsRate(Y), lr = S.lastReport, net = lr ? lr.net : 0;
  return { icon:'🏦', title:'钱放在哪里？', html:`
    <p>${lr ? (net >= 0 ? `上一季你攒下了 <b>${money(net)}</b>。` : `上一季入不敷出，少了 <b>${money(-net)}</b>。`) : ''}现在手头有现金 <b>${money(S.cash)}</b>${S.savings > 0.5 ? `，银行里存着 ${money(S.savings)}` : ''}。</p>
    <ul class="help">
      <li>💵 <b>现金</b>：没有利息；物价上涨的时候还会悄悄缩水。</li>
      <li>🏦 <b>银行储蓄</b>：年利率约 <b>${sr.toFixed(1)}%</b>，存 $1,000 一年约得 $${Math.round(sr * 10)}。</li>
      <li>${Y < 1934 ? '⚠️ 现在还<b>没有存款保险</b>：银行倒闭，存款可能拿不回来。1921–1929 年一共倒闭了五千多家银行，大多是农村的小银行。' : '🛡️ 存款有联邦存款保险（FDIC）保护。'}</li>
      <li>🧭 留够一个季度的开销（约 ${money(livingAnnual() / 4)}）放在手边，其余可以存起来。现金不够付开销时，会自动先动用存款。</li>
    </ul>
    ${typeof termsBox === 'function' ? termsBox([
      ['年利率', `银行按一年算给你的利息比例。现在约 ${sr.toFixed(1)}%：存 $1,000 整整一年，多出 ${per1k(sr)}。游戏里每个季度给四分之一，利息自动加进存款，下一季连利息一起生利息（这叫<b>复利</b>，也叫利滚利）。`],
      ['通胀', '物价一年涨了多少。物价涨 3%，同样的 $1,000 能买的东西就少了约 3%。'],
      ['实际利率', '年利率减去通胀，才是存款真正多出来的购买力。利率 2%、通胀 5% 的年份，存款其实在"变少"。']]) : ''}
    <p>国债、股票、房子……会随着历史一样一样出现，每出现一种都会先讲清楚。</p>`,
    go: [{ label:'💰 去财富页', fn: () => goTab('money') }] };
}
function tutTime(){
  const tb = timeBudget(), fixed = ['work', 'mil', 'school', 'house', 'care', 'circle', 'commute'].reduce((s, k) => s + (tb[k] || 0), 0), m = Math.round(S.a.math);
  return { icon:'⏰', title:'时间和能力', html:`
    <p>每周清醒的时间约 <b>112 小时</b>。工作、上课、通勤、家务是固定的（你现在约 <b>${fixed} 小时</b>），剩下的由你分配：</p>
    <ul class="help">
      <li>📚 <b>自学</b>：提高一项能力或技能。越高越难再涨，25 岁以前学得最快。</li>
      <li>🤝 <b>社交</b>：积累人脉（人脉 60 以上，找工作时会有熟人推荐），也更容易认识人。</li>
      <li>🏃 <b>运动</b>：提高健康；健康决定每季精力的上限。</li>
      <li>😴 <b>休息</b>：每周不到 20 小时会伤身体、拖累精神状态。</li>
    </ul>
    <p>📊 <b>能力</b>都是 0–100 的<b>百分位</b>：你的数理 ${m}，表示比约 ${m}% 的同龄人强。找工作、升职看的就是这些能力，再加上学历、经验和人脉。</p>`,
    go: [{ label:'⏰ 安排时间', fn: () => { goTab('me'); showTime(); } }, { label:'🧍 去生活页', fn: () => goTab('me') }] };
}
function tutSpend(){
  return { icon:'🛒', title:'自己当家：钱怎么花', html:`
    <p>你现在自己过日子了。吃、住、穿、行、医疗、读书看报、娱乐、旅行、捐赠，每一项都可以选<b>节省、普通、讲究、奢侈</b>，旁边按当年的物价标价。</p>
    <ul class="help">
      <li>💡 "普通"就是和同等收入、同样人口的家庭差不多（劳工统计局的家庭开支调查）。</li>
      <li>😊 花得多更开心、更健康，但快乐大约随消费的<b>对数</b>增长：从 $1 万到 $2 万，和从 $10 万到 $20 万，带来的快乐差不多。</li>
      <li>💰 省下来的钱就是储蓄，投资以后复利会让它越滚越大。</li>
    </ul>`,
    go: [{ label:'🛒 调整消费', fn: () => { goTab('me'); showSpend(); } }] };
}
function tutPromo(){
  const j = S.job, o = OCC[j.key], p = promoOdds();
  const ws = Object.entries(o.w || {}).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k]) => `${labelOf(k)} ${Math.round(av(S, k))}`);
  const nw = j.level < 2 ? occWage(S, j.key, j.level + 1, S.year, j.pf || 1) : 0;
  return { icon:'🪜', title:'年终考评：怎么升职', html:`
    <p>每年<b>秋季结束时</b>考评一次。你现在是<b>${o.titles[j.level]}</b>，年薪约 ${money(jobWageAnnual())}。</p>
    <div class="coach">${typeof ladderStatus === 'function' ? ladderStatus(p) : ''}</div>
    <ul class="help">
      <li>📊 考评是和同样资历的同事比<b>竞争力</b>：这一行最看重 ${ws.join('、')}，再加上这一行的经验和学历。</li>
      ${nw ? `<li>⬆️ 升到${o.titles[j.level + 1]}，年薪约 <b>${money(nw)}</b>，声誉也会提高。</li>` : ''}
      <li>⏱️ 在<b>时间安排</b>里勾选"主动加班"：考评 +4 分、技能涨得快、裁员时更安全，但每周少 10 小时休息。</li>
      <li>📚 自学这一行看重的能力，或者读夜校拿文凭，见效慢但更持久。</li>
    </ul>`,
    go: [{ label:'⏰ 安排时间', fn: () => { goTab('me'); showTime(); } }, ...(typeof showCareerMap === 'function' ? [{ label:'🗺️ 职业路线图', fn: () => { goTab('career'); showCareerMap(); } }] : [])] };
}
// 按顺序出现；quiet 的不弹卡，只在界面上出现（快进按钮）；opt 的要满足条件才出，不挡后面的
const TUT = [
  { k:'t_first', when: () => true, card: tutFirst, tab:'career' },
  { k:'t_money', when: () => tq() >= 1, card: tutMoney, tab:'money' },
  { k:'t_time',  when: () => tq() >= 2, card: tutTime, tab:'me' },
  { k:'t_promo', when: () => tq() >= 3 && S.q === 4 && !!S.job && !S.job.suspended && !S.job.partTime && S.job.level < 2 && !!promoOdds(), card: tutPromo, tab:'career', opt:true },
  { k:'t_ff',    when: () => tq() >= 4, quiet:true, toast:'⏩ 右下角多了一个「快进」：什么都不做，一直到有新闻、有变化或者要你做决定的时候' },
  { k:'t_spend', when: () => tq() >= 6 && !!livingInfo().cats && typeof showSpend === 'function', card: tutSpend, tab:'me', opt:true },
];
function tutDue(nCards){
  const st = tutState(), out = [];
  let room = Math.max(0, TUT_MAX - nCards);
  for (const T of TUT){
    if (st.seen[T.k]) continue;
    if (!T.when()){ if (T.opt) continue; break; }     // 按顺序：前一个还没到，后面的也不出（opt 的除外）
    if (T.quiet){ st.seen[T.k] = 1; if (T.toast) setTimeout(() => toast(T.toast), 900); continue; }
    if (room <= 0) break;
    out.push(T.k); room--;
  }
  return out;
}
function showTut(k, next){
  const T = TUT.find(x => x.k === k), c = T.card();
  tutMark(k); tutFresh(T.tab);
  openModal(`<div class="ev tut">
    <div class="ev-tag tut">🧭 新玩法</div>
    <div class="ev-icon">${c.icon}</div>
    <h2>${c.title}</h2>
    <div class="ev-text">${c.html}</div>
    <div class="tut-go">${(c.go || []).map((g, i) => `<button class="btn" data-go="${i}">${g.label}</button>`).join('')}
      <button class="btn primary" id="ev-next">${c.ok || '知道了 ▶'}</button></div></div>`, 'event tutc');
  $$('[data-go]').forEach(b => b.onclick = () => { TUT_GO = c.go[+b.dataset.go].fn; render(); next(); });
  $('#ev-next').onclick = () => { render(); next(); };
}
function tutGo(){ const f = TUT_GO; TUT_GO = null; if (f) f(); }

// —— 旧存档：已经出现过的介绍都算看过；第一次打开时说明一下新界面
function tutResume(){
  if (S.tut) return false;
  tutState();
  for (const T of TUT){ if (T.opt){ if (tq() >= 4) S.tut.seen[T.k] = 1; continue; } if (!T.when()) break; S.tut.seen[T.k] = 1; }
  if (tq() >= 1) S.tut.seen.t_report = 1;              // 结算画面已经见过了
  if (tq() >= 4) S.tut.seen.t_infl = 1;
  return true;
}
function showUiNews(next){
  openModal(`<div class="ev tut">
    <div class="ev-tag tut">🎮 界面更新了</div>
    <div class="ev-icon">🗺️</div>
    <h2>欢迎回来，${esc(S.name)}</h2>
    <div class="ev-text"><ul class="help">
      <li>⬆️ <b>顶部</b>：头像、健康、精神状态、精力、净资产、季节和年代。点它们能看详细说明。</li>
      <li>⬅️ <b>导航</b>（手机上在底部）：🏠 本季 · 💼 事业 · 💰 财富 · 🧍 生活 · 💞 家庭 · 🤝 人脉，一页一页看，不用来回翻。</li>
      <li>🏠 <b>本季</b>页：你家的样子、上一季的行情和这一季要做的事。</li>
      <li>↘️ <b>右下角</b>：结束本季、快进。窗口右上角有 ✕，按 Esc 也能关。</li>
      <li>🧭 以后出现新玩法时，会先弹一张卡讲清楚；新开放的页面会挂 <b>NEW</b>。</li>
    </ul></div>
    <button class="btn primary" id="ev-next">开始玩 ▶</button></div>`, 'event tutc');
  $('#ev-next').onclick = next;
}
