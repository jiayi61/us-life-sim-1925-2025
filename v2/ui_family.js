// ═══════════════════════════════════════════════════════════════
// v2 第二阶段界面：💞 恋爱 · 🏠 家庭 · 🪖 兵役 · 决定卡 · 去世与托管 · 交棒
// ═══════════════════════════════════════════════════════════════
const WAR_NAME = { ww2:'第二次世界大战', korea:'朝鲜战争', vietnam:'越南战争' };
const ROLE_NAME = { me:'我做', spouse:'交给伴侣', both:'两人分担', hire:'花钱请人' };
const PLAN_NAME = { avoid:['暂时不要', '避孕'], natural:['顺其自然', '不刻意避孕'], try:['想要孩子', '积极备孕'] };
const perYear = p => 1 - Math.pow(1 - p, 4);                    // 每季的概率 → 一年里至少发生一次的概率
const STAR = n => '★'.repeat(n) + '☆'.repeat(5 - n);
const SKILL_STARS = [['care', '👶 带孩子'], ['home', '🧹 家务'], ['fin', '💹 理财'], ['earn', '💵 挣钱'], ['social', '🤝 社交']];
const taOf = g => g === 'F' ? '她' : '他';
function starsHTML(st){ return `<div class="stars">${SKILL_STARS.map(([k, l]) => `<span>${l} <b>${STAR(st[k])}</b></span>`).join('')}</div>`; }
function meterHTML(v, cls = ''){ return `<div class="meter ${cls}"><i style="width:${clamp(v, 0, 100)}%"></i></div>`; }
const styleTxt = k => `股票 ${Math.round(STYLE[k].stocks * 100)}%，其余放储蓄或国库券`;
function openWide(kind, html){ if (modalKind === kind) reopen(() => openModal(html, 'wide', kind)); else openModal(html, 'wide', kind); }
// 危险操作点两次才生效
const CONFIRM = {};
function confirmTwice(key, msg){
  const now = Date.now();
  if (CONFIRM[key] && now - CONFIRM[key] < 6000){ CONFIRM[key] = 0; return true; }
  CONFIRM[key] = now; toast(msg); return false;
}
// 预览：临时换一个选项，算出结果后换回来（引擎函数都是纯计算）
function tryRole(d, v, fn){ const r0 = S.family.roles[d]; S.family.roles[d] = v; try { return fn(); } finally { S.family.roles[d] = r0; } }
function trySpWork(v, fn){ const sp = S.spouse, w0 = sp.work; sp.work = v; try { return fn(); } finally { sp.work = w0; } }
function tryPlan(v, fn){ const p0 = S.family.plan; S.family.plan = v; try { return fn(); } finally { S.family.plan = p0; } }

// ═════════ 人生的新阶段：介绍卡 ═════════
Object.assign(UNLOCK_TEXT, {
  dating: () => {
    const Y = S.year, sh = ch => Math.round(tbl(MEET[ch], Y)), oldF = S.gender === 'F' && Y < 1970;
    return { icon:'💞', title:'恋爱与婚姻', life:true, html:`
      <p>从现在起，你会在生活里认识各种各样的人。<b>在哪里认识，决定了你会认识什么样的人</b>：家人介绍的，家境和你家相近；大学里认识的，学历相近、家境偏好；同事的职业和收入跟你接近；教会里的人观念偏传统；舞厅里第一印象主要看外貌。</p>
      <p>📊 ${Y} 年新婚的夫妻里，约 ${sh('family')}% 是家人介绍的，${sh('friends')}% 是朋友介绍的，${sh('school')}% 是中学同学，${sh('work')}% 是同事，${sh('church')}% 在教会认识（社会学家 Rosenfeld 等人的调查；一对夫妻可以同时算几个渠道）。</p>
      <ul class="help">
        <li>🔍 每认识一个人，都能看到对方擅长什么（带孩子、家务、理财、挣钱、社交）、对方对你有没有好感、为什么。了解得越少，误差越大。</li>
        <li>💗 ${oldF ? '1970 年以前，通常由男方主动约会和求婚：只有对你有好感的人才会来约你，你决定答不答应。' : `约会花 ⚡${ECOST.date}。`}交往时每周社交时间越多，亲密度涨得越快；亲密度到 70、交往满半年才能谈婚论嫁。</li>
        <li>📅 ${marryAgeNote()}。</li>
      </ul>
      <p>点"人生"里的 <b>💞 恋爱</b> 看看。</p>` };
  },
  family: () => ({ icon:'🏠', title:'婚后的家庭分工', life:true, html:`
    <p>结婚以后，家里有三件事要分工：</p>
    <ul class="help">
      <li>🧹 <b>家务</b>：${S.year} 年一个家庭每周约 ${Math.round(tbl(HOUSEWORK, S.year))} 小时（做饭、打扫、洗衣、采购）。${S.year < 1960 ? '那时洗衣机、冰箱还没普及，家务很重。' : ''}</li>
      <li>👶 <b>带孩子</b>：一岁以内每周约 20 小时，学龄前约 14 小时，上小学以后少很多。</li>
      <li>💹 <b>理财</b>：自己管，交给伴侣（按对方的能力和风格），或者请理财顾问。</li>
    </ul>
    <p>每件事都可以自己做、交给伴侣、两人分担，或者花钱请人。什么叫公平，看两人每周的<b>总劳动时间</b>（上班、通勤 + 家务、带孩子）：一方全职上班、另一方全职在家，家务全归在家的一方本来就是公平的，不用另外给钱；只有伴侣做得比公平份额（再按对方的观念调整）还多，多出来的部分才按市场价算"公平价"，你可以每季付给对方补偿。伴侣的满意度太低，可能会提出离婚。</p>
    <p>生育计划、孩子的培养和继承人，都在"人生"里的 <b>🏠 家庭</b>。</p>` }),
  draft: () => {
    const P = draftPeriod(S.year, S.q);
    return { icon:'🪖', title:'征兵', life:true, html:`
      <p>${P ? `现在：<b>${P.label}</b>，征召 ${P.lo}–${P.hi} 岁的男性。` : ''}1940 年 9 月，美国通过了第一部和平时期的《选征兵役法》：适龄男性都要登记，由抽签和地方征兵委员会决定谁去服役。之后三十多年里，征兵年龄和缓召规则一直在变：</p>
      <ul class="help">
        <li>有家属要供养、在关键岗位（农场、军工）、全日制大学生（1951–1971 年）可以缓召，但各个时期规则不同。</li>
        <li>接到通知后可以：应召入伍、主动报名海军或空军（服役更久，但危险小得多）、越战时设法进国民警卫队，或者申请"良心拒服兵役"。</li>
        <li>服役期间原来的工作岗位按法律保留，有军饷和家属津贴；战时有阵亡的危险。退伍后有读书补助（GI Bill）和 VA 房贷（不用首付）。</li>
      </ul>
      <p>点"人生"里的 <b>🪖 兵役</b> 看你现在被征召的概率。</p>` };
  },
});

// ═════════ 💞 恋爱 ═════════
function candCard(c, inRel){
  const cs = candShown(c), oldF = S.gender === 'F' && S.year < 1970, p = dateOdds(c), gw = c.gender === 'F' ? '女性' : '男性';
  const incErr = Math.round((1 - c.know) * 25);
  const head = inRel ? '' : `<div class="cand-head"><span class="cicon">${c.gender === 'F' ? '👩' : '👨'}</span>
      <div><b>${esc(c.name)}</b> <small>${c.age} 岁 · ${CH[c.ch].icon} ${chName(c.ch)}认识的 · 了解程度 ${pc(c.know)}</small></div>
      ${oldF ? '<span class="odds hi" title="那个年代由男方开口约会：他已经来约你了，你答应就能约会"><small>他来约你</small> 💌</span>' : `<span class="odds ${p >= 0.5 ? 'hi' : p >= 0.15 ? 'mid' : 'lo'}" title="你约${taOf(c.gender)}，${taOf(c.gender)}答应的概率"><small>约会成功率</small> ${pc(p)}</span>`}</div>`;
  return `<div class="${inRel ? '' : 'cand'}">${head}
    <div class="jr-info">💼 ${candJob(c)} · 🎓 ${EDU_NAMES[c.edu]} · 💵 ${c.work === 'full' ? '年收入约' : c.work === 'student' ? '毕业后预计年收入约' : '如果去工作，预计年收入约'} ${money(cs.inc)}${incErr ? `（误差约 ±${incErr}%）` : ''}</div>
    <div class="jr-info">🏠 ${c.family.text}（${BACKGROUNDS[c.bg].name}）</div>
    ${starsHTML(cs.stars)}
    <div class="jr-info"><small>颜值 ${cs.looks} · 沟通 ${cs.comm}（50 = 中等）· 理财能力 ${cs.fin}（${S.year} 年一般${gw}约 ${Math.round(finNorm(c.gender, S.year))}）· 持家本领 ${cs.home}（${S.year} 年同龄${gw}平均约 ${Math.round(homeNorm(c.gender, S.year, c.age))}；0 = 外行，50 = 熟手）${cs.err ? `<br>了解还不深，误差约 ±${cs.err}` : ''}</small></div>
    ${inRel ? '' : matchLine(c)}
    <div class="jr-info">🧭 ${cs.traitsKnown ? `家庭观念：${ATT_NAME[c.att]} · 想要 ${c.wantKids} 个孩子 · 花钱${SPEND_NAME[c.spend]} · 投资风格${RISK_NAME[c.risk]}` : '观念、想要几个孩子、花钱和投资习惯：还不了解，多相处才知道'}</div>
    <div class="jr-info">💭 ${inRel ? '' : `${taOf(c.gender)}对你的好感 ${Math.round(interestOf(c))}（50 = 一般）：`}${interestWhy(c)}</div>
    ${candWarn(c).map(x => `<div class="jr-bad">⚠️ ${x}</div>`).join('')}
    ${inRel ? '' : `<div class="opt-row"><button class="btn small" ${S.dating.rel || S.married ? 'disabled' : ''} onclick="doAskOut(${c.id})">${oldF ? '答应和他约会' : `约${taOf(c.gender)}出去`} ⚡${ECOST.date}</button><button class="btn small" onclick="doDismiss(${c.id})">不考虑</button></div>`}
  </div>`;
}
// 和你比一比：学历、家境、年龄、颜值
function matchLine(c){
  const ta = taOf(c.gender), mc = myClass(), cs = candShown(c);
  const same = (a, b) => a === b ? '✔ 相同' : '';
  const eduTxt = `学历：你${EDU_NAMES[myEdu()]}，${ta}${EDU_NAMES[c.edu]} ${same(myEdu(), c.edu)}`;
  const clsTxt = `圈子：你${BACKGROUNDS[mc].name}，${ta}${BACKGROUNDS[c.bg].name} ${same(mc, c.bg)}`;
  const d = c.age - S.age, ageTxt = `年龄：${ta}${d === 0 ? '和你同岁' : d > 0 ? `比你大 ${d} 岁` : `比你小 ${-d} 岁`}`;
  return `<div class="jr-info">🪞 和你比：${eduTxt} · ${clsTxt} · ${ageTxt} · 颜值：你 ${Math.round(S.a.looks)}，${ta}约 ${cs.looks}</div>`;
}
function relCard(){
  const r = S.dating.rel, c = r.c, I = interestOf(c), bad = canPropose(), po = proposeOdds(), oldF = S.gender === 'F' && S.year < 1970;
  const fee = familyPre().date;
  const ask = oldF
    ? (r.close < 70 || r.q < 2 ? `<p>亲密度到 70、交往满半年以后，他才可能向你求婚。</p>` : `<p>他每季约有 <b>${pc(0.5 * po)}</b> 的可能向你求婚。</p>`)
    : `<p>求婚成功率约 <b>${pc(po)}</b>${bad ? `<br><small>${bad}</small>` : ''}</p>`;
  return `<div class="cand rel">
    <h3>💗 正在交往：${esc(c.name)} <small>${c.age} 岁 · 第 ${r.q + 1} 个季度</small></h3>
    <div>亲密度 <b>${Math.round(r.close)}</b>/100 ${meterHTML(r.close)}<small>每季：每周社交时间越多、${taOf(c.gender)}对你的好感越高，涨得越快；每周社交不到 3 小时会下降。${S.mil ? '服役期间只能写信，亲密度每季 −4。' : ''}</small></div>
    <p>${taOf(c.gender)}对你的好感 <b>${Math.round(I)}</b>（低于 30 时${taOf(c.gender)}可能提分手）· ${taOf(c.gender)}觉得自己到了结婚的年纪：约 ${pc(readyOf(c))}</p>
    ${candCard(c, true)}
    ${ask}
    <div class="opt-row">${oldF ? '' : `<button class="btn small" ${bad ? 'disabled' : ''} onclick="doPropose()">💍 求婚 ⚡${ECOST.propose}</button>`}<button class="btn small warn" onclick="doBreakUp()">分手</button></div>
    ${fee > 0.5 ? `<p class="hint">约会开销每季约 ${money(fee)}${S.gender === 'F' && S.year < 1975 ? '（那个年代通常由男方付账）' : ''}。</p>` : ''}
  </div>`;
}
function marketTable(){
  const og = otherG(S.gender), mp = compsOf(playerP(), S.year), w = prefW(og, S.year);
  const keys = Object.keys(w).sort((a, b) => w[b] - w[a]);
  return `<table class="tbl"><tr><th>条件</th><th>${og === 'F' ? '女性' : '男性'}看重的程度</th><th>你在同龄${S.gender === 'F' ? '女性' : '男性'}里的位置<br><small>（百分位，50 = 中等）</small></th></tr>
    ${keys.map(k => `<tr><td>${COMP_NAME[k]}</td><td>${Math.round(w[k] * 100)}%</td><td>${Math.round(mp[k])}</td></tr>`).join('')}</table>
    <p class="hint">权重参考 Buss 等人 2001 年《半个世纪的择偶偏好》（1939–1996 年六次调查）的变化趋势：两性都越来越看重相互吸引；男性越来越看重女方的经济前景和学历；"会持家"越来越不重要。对方对你的好感 = 对方眼里你的条件 − 对方自己的条件 + 缘分 + 认识渠道带来的信任 + 同类相吸（学历、圈子相近的加分，差得远的减分；Hitsch 等 2010），所以条件相当的人最容易走到一起（"同类匹配"）。你认识的人大多来自自己的圈子：家人、朋友、同事介绍的人，一半以上和你学历、家境相近；酒吧、舞厅里遇到的人最杂。美国夫妻学历的相关系数约 0.5–0.6（Mare 1991），外貌约 0.4（Feingold 1988）。持家本领按同性别、同龄人的百分位算。</p>`;
}
function chanTable(only){
  const Y = S.year, rows = (only || CH_ORDER).map(ch => {
    if (ch === 'online' && Y < 1995) return '';
    const ci = chanInfo(ch), marriedNo = S.married && (ch === 'bar' || ch === 'online');
    const ctl = !ci.join ? '' : marriedNo ? '<small>已婚</small>'
      : `<button class="btn small ${ci.on ? 'warn' : ''}" ${!ci.on && ci.avail ? 'disabled' : ''} onclick="doToggleChannel('${ch}')">${ci.on ? '退出' : `参加 ⚡${ECOST.circle}`}</button>`;
    const cost = ci.join ? `<br><small>每周 ${ci.hours} 小时${ci.fee ? ` · 每年约 ${money(ci.fee)}` : ' · 不花钱'}${ch === 'club' && !S.flags.clubPaid ? ` · 入会费 ${money(0.5 * D[Y].wage)}` : ''}${ci.on ? ' · <b>已参加</b>' : ''}</small>` : '';
    const pTxt = ci.avail ? `<small>${ci.avail}</small>` : S.married || !S.dating.looking ? '—' : pc(ci.p, ci.p < 0.1 ? 1 : 0);
    return `<tr class="${ci.avail ? 'off' : ''}"><td>${ci.icon} <b>${ci.name}</b>${cost}<br><small>${ci.desc}</small></td>
      <td>${Math.round(ci.share)}%${Y !== 1940 ? `<br><small>1940 年 ${Math.round(ci.share40)}%</small>` : ''}</td><td>${pTxt}</td><td>${ctl}</td></tr>`;
  }).join('');
  return `<table class="tbl chan"><tr><th>渠道</th><th>这一年新婚夫妻里这样认识的</th><th>你这一季在这里认识新人的概率</th><th></th></tr>${rows}</table>
    <p class="hint">比例：1995、2017 年来自 Rosenfeld、Thomas、Hausen 2019 年在《美国国家科学院院刊》（PNAS）发表的调查，1940 年来自 Rosenfeld & Thomas 2012，其他年份是插值；"上流社交圈"是游戏加的小渠道。一对夫妻可能同时算几个渠道，所以加起来超过 100%。</p>`;
}
function showDating(){
  if (!S.unlocked.dating) return;
  unlockConcept('同类匹配');
  const D_ = S.dating, Y = S.year, oldF = S.gender === 'F' && Y < 1970;
  const html = `<div class="jobs2 dating">
    <h2>💞 恋爱 <small>${qName(Y, S.q)}</small></h2>
    ${S.married ? `<div class="note imp">你已经和${esc(S.spouse.name)}结婚了，不会再认识新的对象。教会和上流社交圈仍然可以参加（积累人脉），在 🏠 家庭里调整。</div>` : ''}
    <p class="hint">${marryAgeNote()}。${oldF ? '1970 年以前，通常由男方主动约会和求婚：只有对你有好感的人才会来约你，你决定答不答应。' : ''}</p>
    ${S.married ? '' : `<div class="opt-row"><button class="btn small ${D_.looking ? '' : 'warn'}" onclick="doLooking()">${D_.looking ? '💡 正在留意合适的人（点一下暂停）' : '⏸️ 暂时不想谈恋爱（点一下恢复）'}</button></div>`}
    ${D_.rel ? relCard() : ''}
    <h3>💌 最近认识的人 <small>最多记住 3 个；一年没联系就淡了</small></h3>
    ${D_.pool.length ? D_.pool.map(c => candCard(c)).join('') : `<p class="hint">${S.married ? '' : D_.looking ? '还没有认识新的人。每个季度结束时，你可能在下面这些地方认识新的人。' : '你暂停了恋爱，不会认识新的人。'}</p>`}
    <p class="hint">你这一季认识新人的速度 ×${meetPers().toFixed(2)}：每周社交 ${S.time.social} 小时（7 小时算正常，越多越快）、颜值和沟通能力、年龄（30 岁以后变慢）。</p>
    <h3>🧭 择偶时看重什么 <small>${Y} 年</small></h3>
    ${marketTable()}
    <h3>📍 在哪里认识人</h3>
    ${chanTable()}
    <button class="btn primary" onclick="closeModal()">关闭</button></div>`;
  openWide('dating', html);
}
function datDo(r){ toast(r.ok ? r.msg : '⚠️ ' + r.msg); render(); showDating(); }
function doAskOut(id){ datDo(askOut(id)); }
function doDismiss(id){ datDo(dismiss(id)); }
function doLooking(){ datDo(toggleLooking()); }
function doToggleChannel(ch){
  const r = toggleChannel(ch); toast(r.ok ? r.msg : '⚠️ ' + r.msg); render();
  if (modalKind === 'family') showFamily(); else showDating();
}
function doPropose(){
  const r = propose();
  toast(r.ok ? r.msg : '⚠️ ' + r.msg); render();
  if (r.ok && r.yes) return showCards(() => { closeModal(); render(); });
  showDating();
}
function doBreakUp(){
  if (!confirmTwice('breakup', '确定要分手吗？再点一次"分手"确认。')) return;
  datDo(breakUp());
}

// ═════════ 🏠 家庭 ═════════
function spouseStars(sp){
  const st = v => clamp(Math.round(v / 20), 1, 5);
  const inc = sp.occ && OCC[sp.occ.key] ? spouseWage(sp) : potentialInc(sp.edu, sp.gender, S.year);
  return { care: st(sp.home * 0.6 + sp.comm * 0.2 + sp.mood * 0.2), fin: st(sp.fin), home: st(sp.home), social: st((sp.comm + sp.net) / 2), earn: st(incomePct(inc, sp.gender, S.year)) };
}
function spJobTxt(sp){
  if (sp.work === 'home') return sp.gender === 'F' ? '家庭主妇' : '家庭主夫';
  const t = OCC[sp.occ.key].titles[sp.occ.level];
  return sp.unempQ > 0 ? `正在找工作（原来是${t}）` : t + (sp.work === 'part' ? '（兼职）' : '');
}
function spouseSec(sp){
  const st = satTarget(), h = divorceHazard(), Y = S.year, inc = spouseIncomeAnnual(), yrs = Math.floor((nowQ() - sp.sinceQi) / 4);
  return `<div class="cand rel"><div class="cand-head"><span class="cicon">${sp.gender === 'F' ? '👩' : '👨'}</span>
      <div><b>${esc(sp.name)}</b> <small>${spAge()} 岁 · 结婚 ${yrs} 年</small><br>
      <small>💼 ${spJobTxt(sp)}${inc > 0 ? ` · 年收入约 ${money(inc)}` : ''} · 🎓 ${EDU_NAMES[sp.edu]} · 🏠 ${sp.family.text}</small></div></div>
    ${starsHTML(spouseStars(sp))}
    <div class="jr-info"><small>理财能力 ${Math.round(sp.fin)} · 持家 ${Math.round(sp.home)} · 沟通 ${Math.round(sp.comm)} · 健康 ${Math.round(sp.health)}</small></div>
    <div class="jr-info">🧭 家庭观念：${ATT_NAME[sp.att]} · 想要 ${sp.wantKids} 个孩子 · 花钱${SPEND_NAME[sp.spend]} · 投资风格${RISK_NAME[sp.risk]}</div>
    ${sp.savings > 0.5 ? `<div class="jr-info">👛 ${esc(sp.name)}自己的存款 ${money(sp.savings)}（你付的补偿，不算家庭资产）</div>` : ''}
    <h3>😊 满意度 ${Math.round(sp.sat)} <small>正在往 ${Math.round(st.v)} 变化（每季走三成）</small></h3>
    ${meterHTML(sp.sat, 'sat')}
    <div class="factors"><span>基础 62</span>${st.parts.map(([n, x]) => `<span class="${x >= 0 ? 'pos' : 'neg'}">${n} ${x >= 0 ? '+' : '−'}${Math.abs(Math.round(x))}</span>`).join('')}</div>
    <p class="hint">满意度高，你的心情也会好；低于 35 会经常吵架、消耗你的精力。${esc(sp.name)}这一季提出离婚的风险约 ${pc(h, 1)}，一年约 ${pc(perYear(h), 1)}（${Y} 年全国每年约有 ${(tbl(DIV_RATE, Y) / 10).toFixed(1)}% 的已婚女性离婚；满意度每低 9 分，风险约乘 2.7；结婚头 5 年风险更高）。</p>
  </div>`;
}
function spWorkSec(sp){
  const opts = [['home', sp.gender === 'F' ? '在家（家庭主妇）' : '在家（家庭主夫）'], ['part', '兼职（每周 20 小时）'], ['full', '全职']];
  const cells = opts.map(([v, label]) => {
    const cur = sp.work === v;
    const pv = trySpWork(v, () => ({ inc: v === 'home' ? 0 : spouseWage(sp) * (v === 'part' ? 0.45 : 1), sat: satTarget().v, my: typeof mySatTarget === 'function' ? mySatTarget().v : null, load: spouseLoad() }));
    return `<td class="${cur ? 'cur' : ''}"><b>${label}</b><br><small>${pv.inc ? `年收入约 ${money(pv.inc)}<br>` : '没有收入<br>'}${taOf(sp.gender)}每周共忙 ${Math.round(pv.load)} 小时<br>${taOf(sp.gender)}的满意度目标 ${Math.round(pv.sat)}${pv.my != null ? `<br>你对${taOf(sp.gender)}的 ${Math.round(pv.my)}` : ''}</small><br>${cur ? '<b>✔ 现在</b>' : `<button class="btn small" onclick="doSpWork('${v}')">商量好了 ⚡${ECOST.family}</button>`}</td>`;
  }).join('');
  const mb = sp.gender === 'F' && sp.occ ? marriageBar(S.year, sp.occ.key) : null;
  return `<h3>💼 ${esc(sp.name)}的工作</h3><table class="tbl roles"><tr>${cells}</tr></table>
    <p class="hint">"每周共忙"= 工作 + 家务 + 带孩子，超过 70 小时${taOf(sp.gender)}会觉得太累。从在家回到职场要重新找工作，失业率越高越慢；离开职场越久，回来以后工资越低（每离开一年约 −3.5%${sp.gapQ ? `，${taOf(sp.gender)}已经离开约 ${(sp.gapQ / 4).toFixed(1)} 年` : ''}）。${mb && mb.hire < 0.5 ? `⚠️ ${S.year} 年很多${OCC[sp.occ.key].name}单位不招已婚女性，回去可能要换行。` : ''}</p>`;
}
function roleCell(d, o, sp){
  const cur = S.family.roles[d] === o;
  const v = tryRole(d, o, () => ({ me: d === 'house' ? houseworkHours() : Math.round(careNeed() * roleShares('kids').me), cost: hireCosts()[d], sat: sp ? satTarget().v : null, my: sp && typeof mySatTarget === 'function' ? mySatTarget().v : null, load: sp ? spouseLoad() : 0 }));
  return `<td class="${cur ? 'cur' : ''}"><small>你每周 ${v.me} 小时${sp ? `<br>${esc(sp.name)}共忙 ${Math.round(v.load)} 小时` : ''}${v.cost ? `<br>每年 ${money(v.cost)}` : ''}${sp ? `<br>${taOf(sp.gender)}的满意度目标 ${Math.round(v.sat)}${v.my != null ? ` · 你的 ${Math.round(v.my)}` : ''}` : ''}</small><br>
    ${cur ? '<b>✔ 现在</b>' : `<button class="btn small" onclick="doRole('${d}','${o}')">选这个</button>`}</td>`;
}
function rolesSec(sp){
  const n = kidsHome().length, Y = S.year;
  const doms = [['house', '🧹 家务', `全家每周约 ${Math.round(houseNeed())} 小时`]];
  if (n || (sp && S.family.preg)) doms.push(['kids', '👶 带孩子', n ? `${n} 个孩子每周约 ${careNeed()} 小时` : '孩子快出生了']);
  const opts = sp ? ['me', 'spouse', 'both', 'hire'] : ['me', 'hire'];
  return `<h3>🧺 家务和带孩子谁来做</h3>
    <table class="tbl roles"><tr><th></th>${opts.map(o => `<th>${ROLE_NAME[o]}</th>`).join('')}</tr>
    ${doms.map(([d, name, need]) => `<tr><td><b>${name}</b><br><small>${need}</small></td>${opts.map(o => roleCell(d, o, sp)).join('')}</tr>`).join('')}</table>
    <p class="hint">改一次分工花 ⚡${ECOST.family}。家政工每小时约 $${domHourly().toFixed(2)}（约为平均时薪的 45%）；托儿所或保姆：一个 6 岁以下的孩子全职托育一年约 ${money(tbl(CC_RATIO, Y) * D[Y].wage)}（2024 年全国平均约 $13,000）。请人时你们俩仍要做约四成（接送、管理、晚上和周末），按上班的时间分：谁在家谁多做。你越会持家（现在 ${Math.round(S.sk.home || 0)}），同样的家务花的时间越少，陪孩子的质量也越高。有工作的人家务做得少得多（买现成的、降低标准）：1960 年代的时间日志显示，有工作的已婚女性每周家务约 26 小时，不工作的约 55 小时（Vanek 1974）。所以全职上班的人，自己那份家务少做 35%，兼职按比例；6 岁以上的孩子也会帮忙。${Y < 1965 ? '1960 年代以前，很多家务要手工做，全职主妇每周做 50 小时以上。' : ''}</p>`;
}
function paySec(sp){
  const fp = fairPay(), paidA = (sp.pay || 0) * 4, t = taOf(sp.gender), w = fp.me ? fp : null;
  const care = sp.att === 'trad' ? '不太计较这个' : sp.att === 'egal' ? '最在意这个' : '比较在意这个';
  const h = v => Math.round(v), row = (n, a, b) => `<tr><td>${n}</td><td>${h(a)}</td><td>${h(b)}</td></tr>`, diff = w ? w.so.tot - w.me.tot : 0;
  const wt = w ? `<table class="tbl"><tr><th>每周小时</th><th>你</th><th>${t}</th></tr>${row('上班、上课、通勤', w.me.paid, w.so.paid)}${row('家务', w.me.house, w.so.house)}${w.Hk ? row('带孩子', w.me.kids, w.so.kids) : ''}${row('管钱', w.me.money, w.so.money)}
    <tr class="sum"><td>合计</td><td>${h(w.me.tot)}</td><td>${h(w.so.tot)}</td></tr></table>` : '';
  const verdict = fp.total > 1
    ? `<p>${t}每周比你多干约 <b>${h(diff)}</b> 小时。要拉平，${t}得少做 <b>${fp.x.toFixed(1)}</b> 小时（差距的一半），这部分按市场价折成钱：每小时约 $${fp.p.toFixed(2)}（${w.so.money ? '家政工、保姆和记账员的时薪按时间加权' : '家政工、保姆的时薪'}）× 每年 50 周 = <b>"公平价" ${money(fp.total)}/年</b>（每季 ${money(fp.total / 4)}）。</p>`
    : diff > 1 ? `<p>${t}每周比你多干约 ${h(diff)} 小时，但多出来的是上班的时间——那有工资，不需要你补偿。想让${t}轻松点，可以多分担家务。</p>`
    : `<p>你每周的总劳动时间不比${t}少，${t}没有多承担，不需要补偿。</p>`;
  const norm = sp.gender === 'M' && sp.att !== 'egal' ? `${t}是${ATT_NAME[sp.att].slice(0, 2)}观念，不太喜欢做家务、带孩子：做得比他觉得"男人该做的"多，满意度会下降（"分工观念"一项），但这不是你欠他的钱。` : '';
  return `<h3>💵 给${esc(sp.name)}的补偿</h3>${wt}${verdict}
    <p class="hint">⚖️ 怎么算公平：只看两人每周的总劳动时间（上班、上课和通勤 + 家务 + 带孩子 + 管钱）。多干的一方，拉平所需的那部分时间按市场价折成钱，就是"公平价"。家务、带孩子按分工和需要的时间算；管钱（记账、交账单、报税、打理投资）按家里的资产算，现在每周约 ${w ? w.Hm : 1} 小时（游戏估计，最多 6 小时）。观念不改变什么是公平，只影响心情。${norm}</p>
    <p>现在每季给${t} <b>${money(sp.pay || 0)}</b>${fp.total > 1 ? `（公平价的 ${pc(paidA / fp.total)}）` : ''}。</p>
    <div class="opt-row"><input id="pay-amt" type="number" min="0" step="any" value="${Math.round(sp.pay || 0)}"><button class="btn small" onclick="doPay()">每季给这么多</button>
      ${fp.total > 1 ? `<button class="btn small" onclick="doPay(${Math.round(fp.total / 4)})">按公平价</button>` : ''}<button class="btn small" onclick="doPay(0)">不给</button></div>
    <p class="hint">这笔钱进${t}自己的账户，不算家庭资产，离婚时也归${t}。满意度里的"补偿"一项：两人每周差 1 小时以内算扯平；差得越多，给不给补偿影响越大（差 10 小时以上完全算）——给到公平价的一半算持平，给足加分，不给扣分；${ATT_NAME[sp.att].slice(0, 2)}观念的人${care}。设定补偿不花精力。</p>`;
}
function moneySec(sp){
  const cur = S.family.roles.money, A = aum(), Y = S.year, U = S.unlocked;
  const yrs = []; for (let y = Math.max(START_YEAR, Y - 10); y < Y; y++) if (D[y]) yrs.push([y, D[y].sp]);
  const avg = yrs.length ? yrs.reduce((a, x) => a + x[1], 0) / yrs.length : null, worst = yrs.reduce((w, x) => !w || x[1] < w[1] ? x : w, null);
  const f1 = v => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(1) + '%';
  const formula = k => `${Math.round(k.a * 100)}% × 大盘 ${k.b >= 0 ? '+' : '−'} ${Math.abs(k.b).toFixed(1)}%`;
  const ex = k => avg == null || !k.a ? '' : `<br>按近 ${yrs.length} 年大盘的平均 ${f1(avg)} 算，约 ${f1(k.a * avg + k.b)}；碰上 ${worst[0]} 年那样的 ${f1(worst[1])}，是 ${f1(k.a * worst[1] + k.b)}`;
  const parts = k => `固定部分 ${f1(k.b)} = ${Math.round((1 - k.a) * 100)}% 的钱放在储蓄或国库券里的利息（年利率 ${k.y.toFixed(1)}%）${Math.abs(k.edge) >= 0.05 ? ` ${k.edge >= 0 ? '+' : '−'} 理财能力 ${Math.round(k.fin)} 带来的 ${Math.abs(k.edge).toFixed(1)}%` : ''}${k.fee ? ` − 管理费 ${k.fee.toFixed(2)}%` : ''}`;
  const pool = S.savings + S.mmf + S.bonds + S.stocks, myA = pool > 0 ? Math.max(0, S.stocks - S.loan) / pool : 0, e = stockEdge(S.a.fin);
  const opts = [['me', '自己管', `在资产面板里自己买卖，盈亏看你自己的判断。你现在股票约占 ${Math.round(myA * 100)}%；理财能力 ${Math.round(S.a.fin)}，股票部分每年大约比大盘 ${f1(e)}（选股、选基金、买卖时机和交易成本：普通家庭的股票账户每年比市场少赚约 1.5%，Barber & Odean 2000）。`, null]];
  if (sp){
    const t = taOf(sp.gender), k = mgrTerms('spouse');
    opts.push(['spouse', `交给${esc(sp.name)}`, `每年回报 ≈ <b>${formula(k)}</b>（${t}的风格${RISK_NAME[k.st]}，股票 ${Math.round(k.a * 100)}%）。${parts(k)}。${ex(k)}<br>这不是承诺：${t}不是专业的人${sp.fin < 45 ? `，股市大跌时可能慌了，在低点全部卖掉` : ''}。不收费，但管钱的时间算进"公平"的总劳动时间。`, null]);
  }
  const proOpt = (who, desc) => {
    const ks = ['cons', 'mid', 'aggr'].map(st => (cur === who && (S.family.mgrStyle || 'mid') === st) ? { ...mgrContract(), cur:true } : mgrTerms(who, st));
    const btn = k => `<button class="chip spd ${k.cur ? 'on' : ''}" ${k.cur ? '' : `onclick="doMgr('${who}','${k.st}')"`}>${RISK_NAME[k.st]}<br><small>${formula(k)}</small></button>`;
    return [who, MGR[who].name, `${desc}<div class="opt-row">${ks.map(btn).join('')}</div><small>${parts(ks[1])}（中等）。${ex(ks[1])}</small>`, true];
  };
  opts.push(proOpt('advisor',`签一年合同：固定部分在签约时按现在的利率定下来，一年之内不变。管理费每年 1%（现在约 ${money(A * 0.01)}）已经扣在里面。专业的人扣费前大体和市场持平（Fama & French 2010），好处是不追涨杀跌、不会慌了乱卖。选一种风格 ⚡${ECOST.family}：`));
  if (Y >= 2010) opts.push(proOpt('robo',`电脑自动配置和再平衡，同样签一年合同；管理费每年 0.25%（现在约 ${money(A * 0.0025)}）。选一种风格 ⚡${ECOST.family}：`));
  return `<h3>💹 家里的投资谁来管 <small>可投资资产约 ${money(A)}</small></h3>
    ${opts.map(([v, name, desc, pro]) => `<div class="app ${cur === v ? 'cur' : ''}"><b>${name}</b>${cur === v ? ' ✔ 现在' : pro ? '' : ` <button class="btn small" onclick="doRole('money','${v}')">选这个 ⚡${ECOST.family}</button>`}<br><small>${desc}</small></div>`).join('')}
    <p class="hint">交给别人以后，每年回报 = a × 大盘（全市场股票指数，含分红）+ b：a 是放在股票里的比例，b 是固定的部分——其余的钱放在现在就知道利率的储蓄、国库券里，再加减管钱的人的理财能力、扣掉管理费。每季结算时按这个比例重新配置（留够一个季度的开销），你自己的买卖会被调整回去；房子和黄金不动。现实里，券商和投资顾问不能向客户保证不亏（美国金融业监管局 FINRA 第 2150 条）；"固定部分"可信，是因为它来自现在就知道的利息。${U.stocks ? '' : '你还没有解锁股票，交出去也只会放在储蓄里。'}</p>`;
}
function doMgr(who, st){ famDo(setMgr(who, st)); }
function fertSec(sp){
  const F = S.family, Y = S.year, W = D[Y].wage, fa = femaleAge(), n = liveKids().length;
  let h = '<h3>👶 生孩子</h3>';
  if (F.preg) h += `<div class="note imp">🤰 ${F.preg.by === 'me' ? '你' : esc(sp.name)}怀孕了，大约 ${Math.max(1, 3 - F.preg.q) * 3} 个月后出生。</div>`;
  else if (F.post && nowQ() < F.post) h += '<p>刚生完孩子，身体还在恢复，这段时间不会再怀孕。</p>';
  const show = !F.preg && !(F.post && nowQ() < F.post) && !S.mil;
  h += `<div class="opt-row">${Object.keys(PLAN_NAME).map(v => `<button class="chip big ${F.plan === v ? 'on' : ''}" onclick="doPlan('${v}')">${PLAN_NAME[v][0]}${show ? `<br><small>一年里怀孕约 ${pc(perYear(tryPlan(v, fertOdds)))}</small>` : ''}</button>`).join('')}</div>
    <p class="hint">${contraNote(Y)}。女方现在 ${fa} 岁${fa >= 35 ? '：35 岁以后怀孕的机会明显下降，45 岁以后几乎为零' : ''}。改计划花 ⚡${ECOST.kid}。</p>`;
  const kn = kidsNorm(sp);
  h += `<p>${esc(sp.name)}想要 ${sp.wantKids} 个孩子，你们现在有 ${n} 个${kn < 0 ? `：<span class="neg">${n < sp.wantKids ? `${taOf(sp.gender)}想要更多孩子，你们却在避孕（满意度 −${Math.abs(kn)}）` : `孩子比${taOf(sp.gender)}想要的多（满意度 ${kn}）`}</span>` : kn > 0 ? `：<span class="pos">${taOf(sp.gender)}很满足（满意度 +${kn}）</span>` : ''}。</p>`;
  h += `<p class="hint">生一个孩子：医院和医生约 ${money(tbl(BIRTH_COST, Y) * W)}。${Y} 年每 10 万次分娩约有 ${Math.round(tbl(MMR, Y))} 位母亲死亡，每 1000 个婴儿约有 ${Math.round(tbl(IMR, Y))} 个活不过一岁。${S.gender === 'F' && S.job ? `如果你怀孕，单位约有 ${pc(pregFire(Y, S.job.key))} 的可能让你离职${Y < 1978 ? '（1978 年以前这是合法的）' : '（虽然违法，但仍时有发生）'}。` : ''}</p>`;
  return h;
}
function kidCard(k, heir){
  const a = kidAge(k), W = D[S.year].wage;
  if (!k.alive) return `<div class="kid away">🕯️ ${esc(k.name)} <small>${k.born} 年出生，已经去世</small></div>`;
  const away = k.left || a >= 18;
  const where = k.left ? '已经离开家，过自己的生活' : k.custody === 'ex' ? `跟${esc(k.other || '前任')}生活` : k.custody === 'joint' ? '你们共同抚养' : '在家';
  const isHeir = heir && heir.id === k.id;
  const env = kidEnv(k), ad = kidAdult(k);
  const invCost = v => { const c = W * (a < 6 ? INV[v].y0 : INV[v].y6) * (k.custody === 'joint' ? 0.5 : 1); return c > 0 ? `（每年 ${money(c)}）` : '（不花钱）'; };
  return `<div class="kid ${away ? 'away' : ''}">
    <b>${k.gender === 'F' ? '👧' : '👦'} ${esc(k.name)}</b> <small>${Math.floor(a)} 岁 · ${where}</small> ${isHeir ? '<b>⭐ 继承人</b>' : !k.left ? `<button class="btn small" onclick="doHeir(${k.id})">设为继承人</button>` : ''}
    ${away ? '' : `<div class="jr-info">成长环境 <b>${Math.round(env)}</b>${k.envN ? '' : '（刚出生）'} ${meterHTML(env, 'sat')}</div>
    <div class="jr-info">天赋：🧮 数理 ${k.innate.math} · ✨ 颜值 ${k.innate.looks} · 💪 体质 ${k.innate.body}</div>
    <div class="jr-info">按现在的环境，成年时大约：数理 ${Math.round(ad.math)} · 沟通 ${Math.round(ad.comm)} · 领导 ${Math.round(ad.lead)} · 健康 ${Math.round(ad.health)} · 财商 ${Math.round(ad.fin)} · 人脉 ${Math.round(ad.net)}；读完高中的概率约 ${pc(kidHSProb(k))}</div>
    ${k.custody === 'ex' ? '<small>跟前任生活：培养方式由对方决定。</small>' : `<div class="opt-row">培养：${Object.keys(INV).map(v => `<button class="chip ${k.inv === v ? 'on' : ''}" onclick="doInv(${k.id},'${v}')">${INV[v].name}${invCost(v)}</button>`).join('')}</div><small>${INV[k.inv].desc}改培养方式花 ⚡${ECOST.kid}。</small>`}`}
  </div>`;
}
function kidsSec(){
  const ks = S.kids || [];
  if (!ks.length) return '';
  const heir = heirKid();
  return `<h3>🧒 孩子 <small>继承人 18 岁那年夏天接班</small></h3>
    ${ks.map(k => kidCard(k, heir)).join('')}
    <p class="hint">成长环境（0–100，普通家庭约 50）每季累积：父母陪伴的时间和质量（越会持家、沟通越好，质量越高）、请来的人（质量打六折）、培养投入、家庭收入、父母学历。${kidsHome().length ? `在 ⏰ 时间里可以安排"陪孩子学习"（现在每周 ${S.time.tutor || 0} 小时）。` : ''}不是继承人的孩子 18 岁以后离开家，过自己的生活。</p>`;
}
function partTimeSec(){
  const j = S.job;
  return `<h3>⏱️ 你的工作时间</h3><p>${j.partTime ? '你现在是兼职：每周 20 小时，收入约原来的 45%，不参加晋升。' : `你现在全职，每周 ${workHours()} 小时，年薪约 ${money(jobWageAnnual())}。改成兼职：每周 20 小时，收入约 ${money(jobWageAnnual() * 0.45)}，不参加晋升。`}</p>
    <button class="btn small" onclick="doPartTime()">${j.partTime ? '恢复全职' : '改成兼职'} ⚡${ECOST.family}</button>`;
}
function exSec(){
  const x = S.ex, Y = S.year, lines = [];
  if (x.alimony && Y <= x.aUntil) lines.push(x.alimony > 0 ? `${esc(x.name)}每年付你赡养费约 ${money(x.alimony)}，到 ${x.aUntil} 年` : `你每年付${esc(x.name)}赡养费约 ${money(-x.alimony)}，到 ${x.aUntil} 年`);
  const left = x.kids.map(id => S.kids.find(k => k.id === id)).filter(k => k && k.alive && kidAge(k) < 18).length;
  if (x.support && left) lines.push(x.support > 0 ? `${esc(x.name)}每年付子女抚养费约 ${money(x.support)}` : `你每年付子女抚养费约 ${money(-x.support)}`);
  return `<h3>📜 前任：${esc(x.name)} <small>${x.y} 年离婚</small></h3><p>${lines.join('；') || '你们之间已经没有经济往来了。'}</p>`;
}
function divorceSec(sp){
  const di = divorceInfo(), Y = S.year, n = kidsHome().length;
  const myInc = S.job && !S.job.suspended ? jobWageAnnual() : 0, spInc = spouseIncomeAnnual() || (sp.work === 'home' ? 0 : spouseWage(sp));
  const pre = Y < 1980, rate = pre ? 0.3 : 0.2, yrsF = pre ? 0.7 : 0.4;
  let ali = '结婚不满 3 年，一般没有赡养费。';
  if (di.yrs >= 3){
    if (myInc > spInc) ali = pre && S.gender === 'F' ? '1979 年以前，赡养费只由丈夫付给妻子，你不用付。' : `你每年要付赡养费约 ${money(rate * (myInc - spInc))}，付约 ${Math.ceil(di.yrs * yrsF)} 年。`;
    else if (spInc > myInc) ali = pre && S.gender === 'M' ? '1979 年以前，妻子不用付赡养费给丈夫。' : `对方每年付你赡养费约 ${money(rate * (spInc - myInc))}，付约 ${Math.ceil(di.yrs * yrsF)} 年。`;
    else ali = '你们收入差不多，没有赡养费。';
  }
  const cust = !n ? '' : `孩子的抚养权：${Y < 1975 ? '那时法院几乎总把孩子判给母亲（约九成）' : Y < 1995 ? '约四分之三判给母亲' : '约六成判给母亲'}${Y >= 1990 ? '，约三成共同抚养' : ''}；不跟孩子生活的一方付子女抚养费（一个孩子约为收入的 17%，两个 25%，三个 29%）。`;
  return `<h3>⚖️ 离婚</h3>
    <p>如果你提出离婚：${di.nofault ? '1970 年加州率先实行"无过错离婚"，各州随后跟进，不用再证明对方有错。' : '1970 年以前必须证明对方有过错（通奸、虐待、遗弃等），官司又贵又难看。'}律师费约 <b>${money(di.fees)}</b>；结婚以后增加的家产约 ${money(di.marital)}，一人一半，你要分给对方约 <b>${money(di.give)}</b>。${ali}${cust}${Y < 1970 ? '那个年代离婚的人，尤其是女性，会被人指指点点（声誉下降）。' : ''}</p>
    <button class="btn small warn" onclick="doDivorce()">提出离婚 ⚡${ECOST.divorce}</button>`;
}
function showFamily(){
  unlockConcept('家务分工与补偿');
  const sp = S.married && S.spouse, Y = S.year;
  let h = `<div class="jobs2 family"><h2>🏠 家庭 <small>${qName(Y, S.q)}</small></h2>`;
  if (sp) h += spouseSec(sp) + spWorkSec(sp);
  else h += `<p>${S.widowed ? `🕯️ ${esc(S.widowed.name)}在 ${S.widowed.y} 年去世了。` : S.ex ? `你和${esc(S.ex.name)}在 ${S.ex.y} 年离婚了。` : '你现在单身。'}${S.unlocked.dating ? ' 想认识新的人，去 💞 恋爱。' : ''}</p>`;
  h += rolesSec(sp);
  if (sp) h += paySec(sp);
  if (sp && typeof mySatSec === 'function') h += mySatSec(sp);
  h += moneySec(sp);
  if (sp) h += fertSec(sp);
  h += kidsSec();
  if (S.job && !S.job.suspended && (canPartTime() || S.job.partTime)) h += partTimeSec();
  if (S.ex) h += exSec();
  if (sp) h += divorceSec(sp);
  if (S.married) h += '<h3>⛪ 社交圈</h3><p class="hint">结婚以后不会再认识新的对象（所以表里是"—"），但教会和上流社交圈仍然能每季积累一点人脉（上流社交圈积累得更快），找工作、做生意时有用；要花每周的时间，上流社交圈还要花钱。</p>' + chanTable(['church', 'club']);
  h += '<button class="btn primary" onclick="closeModal()">关闭</button></div>';
  openWide('family', h);
}
function famDo(r){ toast(r.ok ? r.msg : '⚠️ ' + r.msg); render(); showFamily(); }
function doRole(d, v){ famDo(setRole(d, v)); }
function doSpWork(v){ famDo(setSpouseWork(v)); }
function doPay(v){ if (v == null){ const el = $('#pay-amt'); v = el ? +el.value : 0; } famDo(setPay(v)); }
function doPlan(v){ famDo(setPlan(v)); }
function doInv(id, v){ famDo(setInv(id, v)); }
function doHeir(id){ famDo(setHeir(id)); }
function doPartTime(){ famDo(togglePartTime()); }
function doDivorce(){
  if (!confirmTwice('divorce', '离婚的代价很大：律师费、分一半婚后财产，可能还有赡养费。确定的话再点一次。')) return;
  const r = fileDivorce();
  if (!r.ok) return toast('⚠️ ' + r.msg);
  render();
  openModal(`<div class="ev"><div class="ev-icon">⚖️</div><h2>离婚</h2><div class="ev-text"><div class="ev-effect">${r.msg}</div></div><button class="btn primary" id="ev-next">继续 ▶</button></div>`, 'event');
  $('#ev-next').onclick = () => { closeModal(); render(); };
}

// ═════════ 🪖 兵役 ═════════
const DRAFT_TL = [[1941,1],[1942,2],[1943,2],[1944,2],[1945,2],[1946,1],[1947,1],[1949,1],[1951,1],[1952,1],[1955,1],[1960,1],[1964,1],[1965,2],[1966,2],[1967,2],[1968,2],[1969,2],[1970,2],[1971,2],[1972,2]];
function draftTimeline(){
  const rows = DRAFT_TL.filter(([y]) => y <= S.year).map(([y, q]) => {
    const P = draftPeriod(y, q); if (!P) return '';
    const r = warRisk(y, q);
    return `<tr><td>${y}</td><td>${P.label}</td><td>${P.lo}–${P.hi} 岁</td><td>${pc(perYear(P.rate))}</td><td>${r > 0.0002 ? pc(perYear(r), 2) : '—'}</td></tr>`;
  }).join('');
  if (!rows) return '';
  return `<h3>📅 到目前为止的征兵</h3><table class="tbl"><tr><th>年份</th><th>阶段</th><th>征召年龄</th><th>没有缓召理由的单身男性一年被征召</th><th>陆军士兵一年阵亡</th></tr>${rows}</table>
    <p class="hint">按各时期的征召人数和适龄人口估算的近似值。二战期间约 1000 万人被征召，约 40 万美军阵亡；朝鲜战争约 150 万人被征召，约 3.6 万人阵亡；越南战争约 180 万人被征召，约 5.8 万人阵亡。</p>`;
}
function showDraft(){
  unlockConcept('征兵');
  const Y = S.year, Q = S.q, m = S.mil, v = S.flags.vet, di = draftInfo(), P = draftPeriod(Y, Q);
  let h = `<div class="jobs2"><h2>🪖 征兵与兵役 <small>${qName(Y, Q)}</small></h2>`;
  if (m){
    const left = Math.max(0, m.until - nowQ()), risk = warRisk(Y, Q) * BRANCH[m.branch].risk;
    h += `<div class="note imp">你正在${m.branch === 'co' ? '做替代服务' : `${BRANCH[m.branch].name}服役`}${m.war ? `（${WAR_NAME[m.war]}）` : ''}，还有约 ${left} 个季度${m.branch === 'co' ? '结束' : '退伍'}。<br>
      ${milPayAnnual() > 0 ? `军饷和家属津贴每年约 ${money(milPayAnnual())}。` : '二战的"民间公共服务"没有工资。'}${risk > 0.0002 ? `这一季阵亡的风险约 ${pc(risk, 2)}。` : ''}${S.job ? '按法律，退伍后可以回到原来的工作岗位。' : ''}</div>`;
  }
  if (S.gender !== 'M') h += '<p>只有男性需要登记和服兵役。</p>';
  else if (di){
    h += `<h3>📋 ${di.P.label}</h3><p>现在征召 ${di.P.lo}–${di.P.hi} 岁的男性。适龄、没有缓召理由的单身男性，每季约 ${pc(di.P.rate, 1)} 会接到入伍通知（一年约 ${pc(perYear(di.P.rate))}）。</p>
      <h3>你的情况</h3><ul class="help">${di.why.map(w => `<li>${w}</li>`).join('')}</ul>
      ${di.eligible ? `<p>你这一季接到入伍通知的概率约 <b>${pc(di.rate, di.rate < 0.01 ? 2 : 1)}</b>（一年约 ${pc(perYear(di.rate), 1)}）。接到通知后还要体检，当时约三分之一的人体检不合格（4-F）。</p>` : ''}`;
  } else if (!m) h += `<p>${P ? '你现在不在征召范围内。' : '现在没有征兵。'}</p>`;
  if (S.flags.lottery) h += `<p>🎱 你的征兵抽签号：<b>${S.flags.lottery.n}</b>（${S.flags.lottery.year} 年有效；当年征召到 ${LOTTERY_CUT[S.flags.lottery.year]} 号）</p>`;
  if (S.flags.f4) h += '<p>🩺 你被列为 4-F（体检不合格），不会被征召。</p>';
  if (v){
    const gi = giInfo();
    h += `<h3>🎖️ 退伍军人</h3><p>你 ${v.y} 年${v.branch === 'co' ? '结束了替代服务' : `从${BRANCH[v.branch].name}退伍`}${v.war ? `（${WAR_NAME[v.war]}）` : ''}。${gi ? `按${gi.name}：读书时${gi.tuition ? '学费由政府付，' : ''}每年还能领约 ${money(gi.stipend * D[Y].wage)} 的津贴。` : v.branch === 'co' ? '替代服务没有退伍军人福利。' : '现在没有适用的 GI Bill 教育福利。'}${vaLoan() ? '买自住房可以用退伍军人（VA）贷款，不用首付。' : ''}</p>`;
  }
  h += draftTimeline();
  h += '<button class="btn primary" onclick="closeModal()">关闭</button></div>';
  openWide('draft', h);
}

// ═════════ 决定卡（求婚、婚礼、取名、产后、入伍） ═════════
let CARD = null;
function cardExtra(c, ci){
  const Y = S.year, W = D[Y].wage, r = S.dating.rel;
  switch (c.type){
    case 'elite': return typeof eliteCardHTML === 'function' ? eliteCardHTML(c) : '';
    case 'proposal':
      return r ? `<p>你们交往了 ${r.q} 个季度，亲密度 ${Math.round(r.close)}。</p>${candCard(r.c, true)}<p class="hint">${marryAgeNote()}。拒绝的话你们会分手。</p>` : '';
    case 'wedding': {
      let h = r ? `<p>和${esc(r.c.name)}（${r.c.age} 岁，${candJob(r.c)}）的婚礼。</p>` : '';
      h += `<p>按 ${Y} 年的习俗，${Y < 1980 ? '婚礼的大头通常由新娘家出' : '婚礼多由新人自己和两家一起出'}：你这边出 ${pc(ci.share)}。你现在的现金和存款共 ${money(S.cash + S.savings)}${S.debt > 1 ? `，另外还欠着 ${money(S.debt)}；钱不够的部分会记成欠款` : ''}。</p>`;
      if (S.gender === 'F' && S.job){ const mb = marriageBar(Y, S.job.key); if (mb.fire > 0.02) h += `<div class="jr-bad">⚠️ 婚姻禁令：${Y} 年前后，约 ${pc(mb.fire)} 的${OCC[S.job.key].name}单位会让结婚的女性辞职。</div>`; }
      if (r) h += candWarn(r.c).map(x => `<div class="jr-bad">⚠️ ${x}</div>`).join('');
      h += '<p class="hint">体面的大婚礼会提高一点声誉；对方如果爱花钱，婚礼太简单会有点失望，节俭的人则相反。婚后家务、带孩子、理财怎么分工，可以在 🏠 家庭里调整。</p>';
      return h;
    }
    case 'name': {
      const k = S.kids.find(x => x.id === c.kidId);
      return k ? `<p>${k.born} 年${SEASON[k.bq]}出生的${k.gender === 'F' ? '女儿' : '儿子'}。</p><div class="attrs innate">${innBar('🧮 数理天赋', k.innate.math, '')}${innBar('✨ 颜值', k.innate.looks, '')}${innBar('💪 体质', k.innate.body, '')}</div><p class="hint">天赋一半来自父母、一半随机。下面是这个年代常见的名字。</p>` : '';
    }
    case 'postpartum':
      return `<p>孩子每周大约需要 ${careNeed()} 小时的照顾。现在的分工：带孩子"${ROLE_NAME[S.family.roles.kids]}"。全职托儿所或保姆一年约 ${money(tbl(CC_RATIO, Y) * W)}。</p>
        <p>你现在是${curTitle()}，年薪约 ${money(jobWageAnnual())}，每周工作 ${workHours()} 小时。</p>
        <p class="hint">研究发现，生孩子以后女性的收入平均下降两到三成，而且很多年都恢复不过来（"育儿惩罚"），主要因为工作时间减少、换到更灵活但工资更低的岗位；男性的收入基本不受影响。</p>`;
    case 'draft': {
      const risk = warRisk(Y, S.q), pay = W * (0.28 + (S.married ? 0.2 : 0) + 0.05 * kidsHome().length);
      return `<p>${c.label}：地方征兵委员会通知你去报到。</p>
        <ul class="help"><li>服役期间：${S.job ? '工作岗位按法律保留，退伍后可以回去；' : ''}军饷和家属津贴每年约 ${money(pay)}。</li>
        ${risk > 0.0002 ? `<li>现在是战时：陆军士兵一年阵亡的风险约 ${pc(perYear(risk), 1)}，海军和空军约为它的三成，国民警卫队几乎没有。</li>` : '<li>现在不是战时，危险很小。</li>'}
        <li>退伍后有退伍军人福利：读书补助（GI Bill）、VA 房贷（不用首付）。良心拒服兵役没有这些福利，而且${Y < 1970 ? '那个年代会被很多人看不起' : '会被一些人看不起'}。</li></ul>`;
    }
  }
  return '';
}
function showCards(next){
  const c = S.pending[0];
  if (!c){ CARD = null; if (next) return next(); closeModal(); return render(); }
  const ci = cardInfo(c);
  CARD = { id:c.id, opts:ci.opts, next };
  openModal(`<div class="ev"><div class="ev-tag">${qName(S.year, S.q)} · 需要你做决定</div><div class="ev-icon">${ci.icon}</div><h2>${ci.title}</h2>
    <div class="ev-text">${cardExtra(c, ci)}</div>
    <div class="choices">${ci.opts.map(([, l, d], i) => `<button class="btn cardopt" onclick="cardPick(${i})">${l}${d ? `<br><small>${d}</small>` : ''}</button>`).join('')}
    ${c.type === 'name' ? '<div class="opt-row"><input id="kid-nm" class="nm" maxlength="10" placeholder="或者自己取名"><button class="btn small" onclick="cardPick(-1)">用这个名字</button></div>' : ''}</div></div>`, 'event', 'card');
}
function cardPick(i){
  if (!CARD) return;
  let key;
  if (i < 0){ const el = $('#kid-nm'), v = el ? String(el.value || '').trim() : ''; if (!v) return toast('先写一个名字'); key = v; }
  else key = CARD.opts[i][0];
  const { id, next } = CARD; CARD = null;
  const r = decide(id, key);
  render();
  openModal(`<div class="ev"><div class="ev-text"><div class="ev-effect">${r.msg}</div></div><button class="btn primary" id="ev-next">继续 ▶</button></div>`, 'event');
  $('#ev-next').onclick = () => showCards(next);
}

// ═════════ 去世与家族托管 ═════════
function showDeath(){
  const d = S.dead;
  if (!d.trust){ const t = runTrust(); d.trust = { log:t.log, nw0:t.nw0, y0:t.y0, q0:t.q0, n:t.n, ins:t.ins }; }   // 记下来：重新打开存档时不会再跑一遍
  const t = d.trust, h = heirKid(), sp = S.married && S.spouse, end = S.year > END_YEAR;
  const cause = d.cause === 'war' ? `在${WAR_NAME[d.war] || '战争'}中阵亡` : d.cause === 'birth' ? '在生孩子时去世' : d.cause === 'natural' ? `因${d.what || '病'}去世` : d.cause === 'work' ? d.what : '去世了';
  const why = d.cause === 'work' && typeof occDeathRate === 'function' && OCC[d.key] ? `${d.y} 年，美国的${OCC[d.key].name}每年每 10 万人中约有 ${Math.round(occDeathRate(d.key, d.y) * 1e5)} 人因工死亡。危险的工作往往工资更高一些——这是拿命换的钱。`
    : d.cause === 'birth' ? `${d.y} 年，美国每 10 万次分娩约有 ${Math.round(tbl(MMR, d.y))} 位母亲死亡。` : d.cause === 'war' ? `${WAR_NAME[d.war] || '这场战争'}中${({ ww2:'约 40 万', korea:'约 3.6 万', vietnam:'约 5.8 万' })[d.war] || '许多'}美军阵亡，大多是二十岁上下的年轻人。`
    : d.cause === 'natural' && typeof deathProbYear === 'function' ? `按 ${d.y} 年的生命表，${d.age} 岁的美国${S.gender === 'F' ? '女性' : '男性'}一年里约有 ${pc(deathProbYear(S.gender, d.age, d.y), 1)} 会去世${d.hr ? `；按你当时的健康和生活方式，你的风险约是同龄人的 ${d.hr.toFixed(2)} 倍` : ''}。死因按当时这个年龄段常见死因的比例抽取。` : '';
  openModal(`<div class="report">
    <h2>🕯️ ${esc(S.name)}${cause}</h2>
    <p>${d.y} 年${SEASON[d.q]}，${d.age} 岁。${why}</p>
    ${t.ins ? `<p>💵 人寿保险赔付了 ${money(t.ins)}。</p>` : ''}
    ${t.n ? `<p>继承人${h ? esc(h.name) : ''}还没成年，家产交给信托代管了 ${t.n} 个季度（${qName(t.y0, t.q0)} → ${end ? '2025 年底' : qName(S.year, S.q)}）。托管期间资产原样持有、不买卖；${sp ? `${esc(sp.name)}的收入、` : ''}${t.y0 >= 1940 ? '社会保障的遗属福利、' : ''}租金用来支付全家的生活和孩子的培养，不够时动用存款。</p>` : ''}
    <div class="nw-line">💰 家族净资产 ${money(t.nw0)} → <b>${money(netWorth())}</b></div>
    ${t.log.length ? `<h3>托管期间</h3>${t.log.map(m => `<div class="note">${m}</div>`).join('')}` : ''}
    <button class="btn primary big" id="dz-next">${end ? '看看这一百年 ▶' : h ? `${esc(h.name)}接班 ▶` : '交给下一代 ▶'}</button></div>`, 'report', 'death');
  $('#dz-next').onclick = () => { render(); if (end) return showEnd(); showHandover(h && h.born + 18 <= S.year ? { kid:h } : { kin:true }); };
}

// ═════════ 交棒 ═════════
const HEIR = { gender:'M', name:null, split:'heir' };
function showHandover(hd){
  hd = hd || handoverDue() || { kin:true };
  const kid = hd.kid ? (S.kids.find(k => k.id === hd.kid.id) || hd.kid) : null;
  const alive = !S.dead, Y = S.year, nk = liveKids().length;
  if (nk < 2) HEIR.split = 'heir';
  const hi = heirInfo(HEIR.split);
  let who;
  if (kid){
    const ad = kidAdult(kid);
    who = `<h3>${kid.gender === 'F' ? '👩' : '👨'} 继承人：${esc(kid.name)}，18 岁</h3>
      <div class="attrs innate">${innBar('🧮 数理天赋', kid.innate.math, '')}${innBar('✨ 颜值', kid.innate.looks, '')}${innBar('💪 体质', kid.innate.body, '')}</div>
      <p>成长环境平均 <b>${Math.round(kidEnv(kid))}</b>（普通家庭约 50）。预计能力：数理 ${Math.round(ad.math)} · 沟通 ${Math.round(ad.comm)} · 领导 ${Math.round(ad.lead)} · 健康 ${Math.round(ad.health)} · 财商 ${Math.round(ad.fin)} · 人脉 ${Math.round(ad.net)}（实际会有随机波动）。读完高中的概率约 ${pc(kidHSProb(kid))}。</p>`;
    const younger = liveKids().filter(k => k !== kid && !k.left && k.born + 18 > Y);
    if (alive && younger.length && S.age < 80) who += `<p>也可以让更小的孩子以后接班：${younger.map(k => `<button class="btn small" onclick="doPassOver(${kid.id}, ${k.id})">${esc(k.name)}（${Math.floor(kidAge(k))} 岁）</button>`).join(' ')}<br><small>${esc(kid.name)}会离开家去闯自己的路，你继续当家，直到新的继承人 18 岁。</small></p>`;
  } else {
    const born = Y - 18, names = namesFor(born, HEIR.gender);
    if (!names.includes(HEIR.name)) HEIR.name = names[0];
    who = `<h3>侄子或侄女</h3>
      <p>${alive ? `你 ${S.age} 岁了，没有自己的孩子` : '没有自己的孩子'}，家业交给 ${born} 年出生、刚满 18 岁的侄子或侄女。天赋一半来自你们家族、一半随机；读完高中的概率约 ${pc(kinHSProb(born, hi.bg))}。</p>
      <div class="seg">${['M', 'F'].map(x => `<button class="chip big ${HEIR.gender === x ? 'on' : ''}" data-hg="${x}">${x === 'M' ? '👨 侄子' : '👩 侄女'}</button>`).join('')}</div>
      <div class="seg">${names.map(n => `<button class="chip ${HEIR.name === n ? 'on' : ''}" data-hn="${n}">${n}</button>`).join('')}</div>
      <p class="hint left">${GENDER_NOTE[HEIR.gender]}</p>`;
  }
  const split = nk > 1 ? `<h3>遗产怎么分</h3>
    <div class="seg"><button class="chip big ${HEIR.split === 'heir' ? 'on' : ''}" data-sp="heir">继承人多分（${pc(heirInfo('heir').share)}）</button><button class="chip big ${HEIR.split === 'equal' ? 'on' : ''}" data-sp="equal">${nk} 个孩子平分（每人 ${pc(1 / nk)}）</button></div>
    <p class="hint">分给其他孩子的部分，离开这个家族的账本。</p>` : '';
  openModal(`<div class="report">
    <h2>🕯️ ${Y} 年：交棒</h2>
    <p>${alive ? `${esc(S.name)}（${S.age} 岁，${curTitle()}）退休了，把家业交给下一代。` : `${esc(S.name)}已经去世，信托把家业交给下一代。`}</p>
    <table class="tbl">
      <tr><td>家族净资产</td><td>${money(hi.nw)}</td></tr>
      <tr><td>遗产税</td><td class="neg">${hi.tax > 0 ? '−' + money(hi.tax) : '免税'}</td></tr>
      ${typeof estEx === 'function' ? `<tr><td colspan="2"><small>${Y} 年的联邦遗产税：起征点 ${money(estEx(Y))}，最高税率 ${pc(estTop(Y))}${S.elite && S.elite.trust ? `；做过遗产规划，少交约 ${pc(S.elite.trust.relief)}` : ''}</small></td></tr>` : ''}
      ${hi.share < 1 ? `<tr><td>分给其他孩子</td><td class="neg">−${money(Math.max(0, hi.nw - hi.tax) * (1 - hi.share))}</td></tr>` : ''}
      <tr class="sum"><td>交给继承人</td><td>${money(hi.left)} <small>（1925 年美元 ${money(hi.real)}）</small></td></tr>
    </table>
    <p>按这份家产，下一代的出身是 <b>${BACKGROUNDS[hi.bg].icon} ${BACKGROUNDS[hi.bg].name}</b>。${S.stu ? '上一代没还完的学生贷款随上一代结清。' : ''}</p>
    ${split}${who}
    <button class="btn primary big" id="ho-go">交给${esc(kid ? kid.name : HEIR.name)} ▶</button></div>`, 'report', 'handover');
  $$('[data-hg]').forEach(b => b.onclick = () => { HEIR.gender = b.dataset.hg; HEIR.name = null; showHandover(hd); });
  $$('[data-hn]').forEach(b => b.onclick = () => { HEIR.name = b.dataset.hn; showHandover(hd); });
  $$('[data-sp]').forEach(b => b.onclick = () => { HEIR.split = b.dataset.sp; showHandover(hd); });
  $('#ho-go').onclick = () => {
    const prev = S.name;
    const r = doHandover(kid ? { kidId:kid.id, split:HEIR.split } : { kin:{ gender:HEIR.gender, name:HEIR.name }, split:HEIR.split });
    HEIR.name = null; HEIR.split = 'heir';
    render();
    showNewGen(prev, r);
  };
}
function doPassOver(kidId, nextId){
  const r = passOver(kidId, nextId);
  toast(r.ok ? r.msg : '⚠️ ' + r.msg);
  if (r.ok){ closeModal(); startQuarter(); }
}
function showNewGen(prev, r){
  const inn = S.innate, kin = !r.kid;
  const rel = kin ? (S.gender === 'F' ? '侄女' : '侄子') : (S.gender === 'F' ? '女儿' : '儿子');
  const abil = ['math', 'comm', 'lead', 'fin', 'health', 'net'].map(k => `${labelOf(k)} ${Math.round(S.a[k])}`).join(' · ');
  openModal(`<div class="ev"><div class="ev-tag">${genLabel(S.gen)} · ${S.year} 年</div><div class="ev-icon">${S.gender === 'F' ? '👩' : '👨'}</div>
    <h2>${esc(S.name)}，18 岁</h2>
    <div class="ev-text"><p>你是${esc(prev)}的${rel}，${BACKGROUNDS[S.bg].name}出身，${r.hs ? '刚刚高中毕业' : '<b>没能读完高中</b>（可以上夜校补）'}。家里的存款、股票和房子现在由你打理${r.share < 1 ? `（你分到了 ${pc(r.share)}，其余分给了兄弟姐妹）` : ''}。</p>
    <div class="attrs innate">${innBar('🧮 数理天赋', inn.math, '')}${innBar('✨ 颜值', inn.looks, '')}${innBar('💪 体质', inn.body, '')}</div>
    ${kin ? '' : `<p>你在父母家长大，成长环境平均 ${Math.round(kidEnv(r.kid))}（普通家庭约 50）。</p>`}
    <p>能力：${abil}</p>
    <p class="hint">投资方式不用重新解锁。工作、学历、人脉、恋爱都要从头开始。</p></div>
    <button class="btn primary" id="ev-next">开始 ▶</button></div>`, 'event');
  $('#ev-next').onclick = () => { S.flags.timeSet = false; startQuarter(); };
}
