// ═══════════════════════════════════════════════════════════════
// v2 第三阶段界面：消费安排 · 颜值 · 寿命 · 人寿保险 · 结局评分
// ═══════════════════════════════════════════════════════════════
const fxTxt = (v, d = 1) => (v > 0 ? '+' : v < 0 ? '−' : '±') + Math.abs(v).toFixed(d);
function fxSummary(fx, li){
  if (!fx.on) return '';
  const it = [];
  const add = (l, v, d = 1, min = 0.05) => { if (Math.abs(v) >= min) it.push(`<span class="${v > 0 ? 'pos' : 'neg'}">${l} ${fxTxt(v, d)}</span>`); };
  add('心情', fx.mood); add('健康', fx.health, 2, 0.01); add('声誉', fx.rep, 2, 0.01); add('人脉', fx.net, 2, 0.01); add('创造力', fx.create, 2, 0.01);
  const lk = fx.looks; if (Math.abs(lk) >= 0.1) it.push(`<span class="${lk > 0 ? 'pos' : 'neg'}">颜值 ${fxTxt(lk)}（穿着，不累加）</span>`);
  if (Math.abs(fx.learn - 1) >= 0.01) it.push(`<span class="${fx.learn > 1 ? 'pos' : 'neg'}">学习速度 ×${fx.learn.toFixed(2)}</span>`);
  if (Math.abs(fx.hr - 1) >= 0.01) it.push(`<span class="${fx.hr < 1 ? 'pos' : 'neg'}">死亡风险 ×${fx.hr.toFixed(2)}</span>`);
  return it.length ? it.join(' · ') : '<span>和同类家庭一样，没有额外的影响</span>';
}
// —— 主界面"人生"里的消费、颜值、寿命三行
function spendLifeHTML(li){
  ensureLife();
  const fx = spendFx(li), sel = S.spend;
  const off = SPEND_KEYS.filter(k => sel[k] !== 'norm').map(k => `${SPEND[k].icon}${SPEND[k].name} ${tierName(k, sel[k])}`);
  const L = looksNow(fx), lf = lifeInfo();
  const sx = S.gender === 'F' ? '女性' : '男性';
  const lkParts = [['先天', L.base], ['牙齿/整形', L.perm], ['身材', L.fit], ['穿着', L.tmp], ['肉毒素', L.bt]].filter(([, v], i) => i === 0 || Math.abs(v) >= 0.1)
    .map(([l, v], i) => i === 0 ? `${l} ${Math.round(v)}` : `${l} ${fxTxt(v)}`).join(' ');
  return `<div>🛒 消费档次 <button class="btn small" onclick="showSpend()">调整 ⚡${ECOST_SPEND}</button>
      <small>${li.cats ? (off.length ? off.join(' · ') : '全部"普通"') + `<br>每季：${fxSummary(fx, li)}` : `${li.kind === 'parents' ? '住在父母家' : li.kind === 'board' ? '住校' : '单身服役'}：家里的开销不归你管，搬出去自己过以后才能选消费档次。`}</small></div>
    <div>✨ 颜值 <b>${Math.round(S.a.looks)}</b>${Math.abs(L.v - S.a.looks) >= 0.5 ? `（按现在的安排，季末变成 ${Math.round(L.v)}）` : ''} <small>= ${lkParts}</small> ${ib('looks', '颜值怎么变', '<p>每周运动 6 小时以上身材最好；牙齿矫正、整形是永久的，穿着打扮停了就没了。</p>')}</div>
    <div>🕯️ 寿命：今年的死亡风险约 <b>${pc(lf.p, lf.p < 0.1 ? 2 : 1)}</b> <small>（同龄人 ${pc(lf.avg, lf.avg < 0.1 ? 2 : 1)}）· 预计还能活约 <b>${Math.round(lf.e)}</b> 年${S.ins ? ` · 🛡️ 寿险 ${money(S.ins.cover)}` : ''}</small> ${ib('life', '寿命怎么算', `<p>${S.year} 年 ${S.age} 岁的美国${sx}平均死亡风险 ${pc(lf.avg, lf.avg < 0.1 ? 2 : 1)}；你是平均的 ${lf.hr.toFixed(2)} 倍：健康 ${Math.round(S.a.health)}，同龄人典型 ${Math.round(lf.ref)}${Math.abs(lf.cHR - 1) >= 0.01 ? `，医疗和饮食 ×${lf.cHR.toFixed(2)}` : ''}。</p><p>按今年的生命表，预计还能活约 ${Math.round(lf.e)} 年（同龄人平均 ${Math.round(lf.eAvg)} 年）。</p>`)}</div>`;
}

// —— 消费安排（先选，再保存）
let SPD = null;
function showSpend(){
  ensureLife();
  if (!SPD || SPD.q !== qi(S.year, S.q) || SPD.gen !== S.gen) SPD = { q: qi(S.year, S.q), gen: S.gen, sel: { ...S.spend } };
  const keep = S.spend; S.spend = SPD.sel;
  const li = livingInfo(), fx = spendFx(li);
  S.spend = keep;
  const cur = livingInfo();
  const Y = S.year, W = D[Y].wage, sh = ceShare(Y), near = ceNear(Y), ch = SPEND_KEYS.some(k => SPD.sel[k] !== S.spend[k]);
  const on = !!li.cats;
  const at = li.at || 0, fixed = typeof familyPre === 'function' ? 4 * familyPre().cost : 0;
  const extra = (li.wealthC || 0) + (li.ins || 0) + (li.botox || 0), keepC = li.C - extra, save = at - keepC;
  const curC = cur.C - (cur.wealthC || 0) - (cur.ins || 0) - (cur.botox || 0);
  const sl = on ? spendLevel(li) : null;
  const row = k => {
    const c = on ? li.cats[k] : null, P = SPEND[k], tiers = k === 'give' ? GIVE_TIERS : TIERS;
    const btn = t => {
      const m = k === 'give' ? GIVE_TIER[t].m : TIER[t].m;
      const amt = !on ? 0 : k === 'give' && t === 'tithe' ? 0.1 * Math.max(0, at) : c.base * m;
      const rentTxt = k === 'house' && on && li.rentBase > 0 ? `<br><small>房租每月 ${money(li.rentBase * RENT_M[t] / 12)}</small>` : '';
      return `<button class="chip spd ${SPD.sel[k] === t ? 'on' : ''}" onclick="spdSet('${k}','${t}')" title="${esc(P.tiers[t])}">${tierName(k, t)}${on ? `<br><small>${money(amt)}/年</small>` : ''}${rentTxt}</button>`;
    };
    return `<div class="spd-row">
      <div class="spd-h"><b>${P.icon} ${P.name}</b> <small>同时代普通家庭：每 $100 开支里约 <b>$${(sh[k] * 100).toFixed(1)}</b>${on ? ` · 你家"普通"档约 ${money(c.base + (k === 'house' ? li.rentBase : 0))}/年${k === 'house' && li.rentBase > 0 ? '（含房租）' : ''}` : ''}</small></div>
      <div class="spd-t">${tiers.map(btn).join('')}</div>
      <div class="spd-d"><small>${esc(P.tiers[SPD.sel[k]])} · 影响：${P.fx}${on && fx.q[k] != null ? ` · 你家这一项是同样人口的普通家庭的 ${Math.exp(fx.q[k]).toFixed(fx.q[k] < -1 ? 2 : 1)} 倍` : ''}</small></div></div>`;
  };
  const lkRow = k => {
    const L = LOOK_BUY[k], bad = looksCheck(k), cost = L.cost(Y) * W;
    const status = k === 'botox' ? (S.botox ? '✅ 正在打' : '') : k === 'braces' && S.braces ? '✅ 做过了' : k === 'surgery' && S.surgN ? `做过 ${S.surgN} 次` : '';
    const lbl = k === 'botox' ? (S.botox ? '停掉' : `开始（每年 ${money(cost)}）`) : `做（${money(cost)}）`;
    return `<div class="spd-row"><div class="spd-h"><b>${L.icon} ${L.name}</b> ${status ? `<small>${status}</small>` : ''}</div>
      <div class="spd-d"><small>${esc(L.desc)}${k === 'surgery' && !bad ? ` 这一次的效果约 +${SURG_GAIN[S.surgN || 0]}。` : ''}</small></div>
      ${bad && !(k === 'botox' && S.botox) ? `<div class="spd-d"><small class="neg">🔒 ${bad}</small></div>` : `<button class="btn small" onclick="doLooks('${k}')">${lbl} ⚡${L.e}</button>`}</div>`;
  };
  const insOpt = o => {
    const mult = INS_OPTS[o], cover = mult * insBaseIncome(), prem = insPremiumAnnual(cover);
    const isOn = (S.ins ? S.ins.opt : 'none') === o;
    return `<button class="chip spd ${isOn ? 'on' : ''}" onclick="doIns('${o}')">${mult ? `保额 ${mult} 倍收入<br><small>${money(cover)} · 每年 ${money(prem)}</small>` : '不买'}</button>`;
  };
  const html = `<div class="jobs2 spend">
    <h2>🛒 消费安排 <small>${Y} 年的物价</small></h2>
    <p class="hint">"普通"= 和你家收入、人口差不多的家庭的典型花法（收入越高，普通档也越高）。"同时代普通家庭"是劳工统计局消费调查（${near.exact ? near.label + ' 年' : `最近的一次是 ${near.label} 年，中间按年份插值`}）里一般家庭每 $100 开支的去向。快乐随消费的<b>对数</b>增长：多花一倍带来的快乐是固定的一截，越往上越不明显。保存一次 ⚡${ECOST_SPEND}。</p>
    ${on ? `<div class="living">
      <div>💵 扣掉税${fixed > 0.5 ? `和家庭的固定开支（约 ${money(fixed)}：托育、请人、培养孩子……在"🏠 家庭"里安排）` : ''}以后，每年可以花的收入约 <b>${money(at)}</b></div>
      <div>🛒 按${ch ? '新的' : '现在的'}安排，一年的日常开销约 <b>${money(keepC)}</b>${ch ? `（现在是 ${money(curC)}）` : ''} → 收入${save >= 0 ? `能存下 <b class="pos">${money(save)}</b>（${at > 0 ? pc(save / at) : '—'}）` : `不够，<b class="neg">每年透支 ${money(-save)}</b>，要动用存款或借债`}</div>
      ${li.wealthC > 1 ? `<div>💎 另外，家底带来的额外消费约 <b>${money(li.wealthC)}</b>/年 <small>（家底越厚花得越多，靠投资收益和老本支付；也跟着你选的档次变）</small></div>` : ''}
      ${(li.ins || 0) + (li.botox || 0) > 1 ? `<div>🛡️ 保险和美容的固定支出约 <b>${money((li.ins || 0) + (li.botox || 0))}</b>/年</div>` : ''}
      <div>📏 你家的消费水平是同样人口的普通家庭的 <b>${Math.exp(fx.qTot).toFixed(1)}</b> 倍 · 每季：${fxSummary(fx, li)}</div></div>`
    : `<div class="note">你现在${li.kind === 'parents' ? '住在父母家' : li.kind === 'board' ? '住校' : '单身服役'}，家里的开销不归你管；搬出去自己过以后，下面的档次才会生效。颜值和人寿保险现在就可以安排。</div>`}
    <h3>板块</h3>
    ${SPEND_KEYS.map(row).join('')}
    <p class="hint">"其他"（烟草、杂项）每 $100 开支约 $${(sh.other * 100).toFixed(1)}，固定按普通档。恋爱、托育、培养孩子的开支在"💞 恋爱"和"🏠 家庭"里安排。旅行没有单独的官方统计，按每 $100 约 $${(sh.travel * 100).toFixed(1)} 估算。</p>
    <div class="startgo"><button class="btn primary" ${ch ? '' : 'disabled'} onclick="doSaveSpend()">保存消费安排 ⚡${ECOST_SPEND}</button> <button class="btn" onclick="spdReset()">恢复成现在的</button></div>
    <h3>✨ 外貌 <small>颜值 ${Math.round(S.a.looks)}</small></h3>
    <p class="hint">颜值在前 30% 左右的人收入约高 5%，后 10% 左右约低 5–10%（Hamermesh & Biddle 1994）；找工作、恋爱时也有一点影响。</p>
    ${Object.keys(LOOK_BUY).filter(k => Y >= LOOK_BUY[k].from || k === 'surgery').map(lkRow).join('')}
    <h3>🛡️ 人寿保险（定期寿险）</h3>
    <p class="hint">你去世时，保险公司一次性付给家里一笔钱（保额）。保费 ≈ 保额 × 你这个年龄一年的死亡概率 × 1.35（保险公司的费用和利润），年纪越大越贵；健康太差要加价。${Y >= 1950 ? '很多单位已经给员工上了约一年工资的团体寿险，这里是另外自己买的。' : '1950 年以前很少有单位给员工上团体寿险。'}战争期间阵亡通常不赔（"战争条款"）。改一次 ⚡${ECOST.family}。</p>
    <div class="spd-t">${Object.keys(INS_OPTS).map(insOpt).join('')}</div>
    ${S.ins ? `<p class="hint">现在的保额 ${money(S.ins.cover)}（${S.ins.y} 年按当时收入定的），今年保费约 ${money(insPremiumAnnual())}。</p>` : ''}
    <button class="btn primary" onclick="closeModal()">关闭</button></div>`;
  if (modalKind === 'spend') reopen(() => openModal(html, 'wide', 'spend')); else openModal(html, 'wide', 'spend');
}
function spdSet(k, t){ if (SPD) SPD.sel[k] = t; showSpend(); }
function spdReset(){ SPD = null; showSpend(); }
function doSaveSpend(){ const r = setSpend(SPD.sel); toast(r.ok ? `✅ ${r.msg} · ⚡ −${ECOST_SPEND}` : '⚠️ ' + r.msg); if (r.ok) SPD = null; render(); showSpend(); }
function doLooks(k){ const r = buyLooks(k); toast(r.ok ? r.msg : '⚠️ ' + r.msg); render(); showSpend(); }
function doIns(o){
  if ((S.ins ? S.ins.opt : 'none') === o) return;
  const r = setIns(o); toast(r.ok ? r.msg : '⚠️ ' + r.msg); render(); showSpend();
}

// —— 结局评分
function scoreHTML(){
  const sc = finalScore(), P = sc.parts;
  const NAME = { wealth:'💰 财富（扣除通胀）', happy:'😊 幸福', family:'👨‍👩‍👧 家庭', ability:'🧠 能力', rep:'⭐ 声誉' };
  return `<h3>🏅 百年评分：<b>${Math.round(sc.total)}</b> 分 · ${scoreGrade(sc.total)}</h3>
    <table class="tbl score">${Object.keys(SCORE_W).map(k => `<tr><td>${NAME[k]} <small>×${Math.round(SCORE_W[k] * 100)}%</small><br><small>${P[k].txt}</small></td>
      <td class="sb"><span class="meter sat"><i style="width:${clamp(P[k].v, 0, 100)}%"></i></span></td><td>${Math.round(P[k].v)}</td></tr>`).join('')}
      <tr class="sum"><td>总分</td><td></td><td>${Math.round(sc.total)}</td></tr></table>
    <p class="hint">权重来自设计文档：财富 35%、幸福 20%、家庭 20%、能力 15%、声誉 10%。财富按今天美国家庭的净资产分布换算成百分位；幸福是一百年里每个季度精神状态的平均。</p>`;
}
