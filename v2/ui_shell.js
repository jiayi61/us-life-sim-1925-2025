// ═══════════════════════════════════════════════════════════════
// 游戏外壳：顶部状态栏 · 导航 · 各页 · 背景（季节和年代）· 数字动画
// 各页的内容：本季（场景 + 简报 + 任务）· 事业 · 生活 · 财富 · 家庭 · 人脉
// ═══════════════════════════════════════════════════════════════
let TAB = 'home';

// —— 年代：只在定义它的事件发生之后才换名字，不剧透未来
const ERA_LIST = [
  [1925, 1, 'roar',     '咆哮的二十年代', '汽车、收音机、分期付款走进普通家庭，股市越来越热'],
  [1930, 1, 'crash',    '大崩盘之后',     '1929 年 10 月股市崩盘，经济开始下滑'],
  [1931, 1, 'dep',      '大萧条',         '银行接连倒闭，失业的人越来越多'],
  [1933, 2, 'newdeal',  '新政',           '罗斯福上台：银行休假、存款保险、公共工程'],
  [1942, 1, 'war',      '二战',           '珍珠港事件之后美国参战：配给制、战争债券，工厂全力生产军需'],
  [1945, 4, 'post',     '战后',           '战争结束，士兵回家，GI Bill 帮他们读书、买房'],
  [1950, 1, 'fifties',  '五十年代',       '郊区、汽车、电视，婴儿潮'],
  [1960, 1, 'sixties',  '六十年代',       '经济在增长，越来越多的年轻人读大学'],
  [1965, 2, 'vietnam',  '越战年代',       '越南战争升级，民权运动'],
  [1974, 1, 'stag',     '滞胀',           '石油禁运之后油价翻了几倍，物价飞涨'],
  [1983, 1, 'eighties', '八十年代',       '通胀降下来了，但利率仍然很高；个人电脑出现'],
  [1990, 1, 'nineties', '九十年代',       '柏林墙倒了，冷战走向结束；个人电脑越来越普及'],
  [2000, 1, 'y2k',      '新千年',         '互联网公司正火，全球化'],
  [2008, 4, 'gfc',      '金融危机',       '雷曼兄弟破产，信贷冻结'],
  [2010, 1, 'tens',     '一〇年代',       '危机之后的缓慢复苏，智能手机'],
  [2020, 2, 'covid',    '新冠疫情',       '封城，很多店铺关门'],
  [2022, 1, 'now',      '疫情之后',       '物价涨得很快，美联储开始加息'],
];
function eraOf(y, q){
  let e = ERA_LIST[0];
  for (const x of ERA_LIST) if (y > x[0] || (y === x[0] && q >= x[1])) e = x;
  return { key:e[2], name:e[3], tip:e[4] };
}
// 每个年代天际线的样子：楼有多高、有没有烟囱、颜色
const ERA_LOOK = {
  roar:{ c:'#6b4f2a', h:0.34, chim:1 }, crash:{ c:'#5d5548', h:0.34, chim:1 }, dep:{ c:'#575049', h:0.35, chim:1 }, newdeal:{ c:'#5b5a4c', h:0.36, chim:1 },
  war:{ c:'#4d5636', h:0.38, chim:1 }, post:{ c:'#4f6150', h:0.4, chim:1 }, fifties:{ c:'#3f6a62', h:0.44, chim:0.6 }, sixties:{ c:'#3d6271', h:0.5, chim:0.4 },
  vietnam:{ c:'#5a5a3c', h:0.52, chim:0.4 }, stag:{ c:'#6e4a2c', h:0.56, chim:0.3 }, eighties:{ c:'#5a3f6e', h:0.62, chim:0.1 }, nineties:{ c:'#33557a', h:0.68, chim:0 },
  y2k:{ c:'#3c5a80', h:0.74, chim:0 }, gfc:{ c:'#4a4a55', h:0.76, chim:0 }, tens:{ c:'#2f5f8a', h:0.8, chim:0 }, covid:{ c:'#3d5d66', h:0.82, chim:0 }, now:{ c:'#2e5c86', h:0.84, chim:0 },
};

// —— 头像：按性别和年龄
function avatarOf(g, age){
  if (age < 3) return '👶';
  if (age < 13) return g === 'F' ? '👧' : '👦';
  if (age < 18) return '🧑';
  if (age >= 62) return g === 'F' ? '👵' : '👴';
  return g === 'F' ? '👩' : '👨';
}

// —— 导航
const TABS = [
  { k:'home',   icon:'🏠', name:'本季' },
  { k:'career', icon:'💼', name:'事业' },
  { k:'money',  icon:'💰', name:'财富', open: () => tutSeen('t_money'), lock: () => '第 2 个季度开放：钱放在哪里' },
  { k:'me',     icon:'🧍', name:'生活', open: () => tutSeen('t_time'), lock: () => '第 3 个季度开放：时间、能力、开销' },
  { k:'family', icon:'💞', name:'家庭', open: () => !!(S.unlocked.dating || S.married || liveKids().length || S.ex || S.widowed),
    lock: () => S.gen === 0 && S.year <= START_YEAR + 1 ? '1926 年春开放：恋爱、结婚、孩子' : '开始谈恋爱以后开放' },
  { k:'net',    icon:'🤝', name:'人脉', open: () => !!(S.unlocked.orgs || (S.elite && ((S.elite.contacts || []).length || (S.elite.boards || []).length || (S.elite.log || []).length)) || Object.values(S.orgs || {}).some(Boolean)),
    lock: () => '21 岁以后，有了工作或结婚就开放：社团、工会、人脉' },
];
const tabOpen = t => !t.open || !!t.open();
function goTab(k){
  const t = TABS.find(x => x.k === k); if (!t || !S) return;
  if (!tabOpen(t)){ toast(`🔒 ${t.name}：${t.lock()}`); return; }
  closeModalIfPanel();
  TAB = k;
  if (S.tut && S.tut.fresh) delete S.tut.fresh[k];
  render();
  const sc = document.getElementById('screen'); if (sc) sc.scrollTop = 0;
  if (typeof window !== 'undefined' && window.scrollTo) window.scrollTo(0, 0);
}
// 打开的是"窗口"（求职市场之类）就先关掉；事件卡、结算之类不能这样关
function closeModalIfPanel(){ if (modalKind && PANEL_KINDS.has(modalKind)) closeModal(); }
const PANEL_KINDS = new Set(['jobs', 'edu', 'time', 'family', 'dating', 'draft', 'orgs', 'circle', 'deals', 'picks', 'wealth', 'spend', 'cmap', 'info']);
function tabBadge(k){
  if (!S) return '';
  if (S.tut && S.tut.fresh && S.tut.fresh[k]) return '<span class="nb new">NEW</span>';
  let n = 0;
  if (k === 'home') n = S.pending.length;
  else if (k === 'career') n = S.apps.filter(a => a.stage === 'offer' || a.stage === 'interview').length;
  else if (k === 'family') n = !S.married && S.unlocked.dating && S.dating && !S.dating.rel ? S.dating.pool.length : 0;
  else if (k === 'money') n = S.dealOffer ? 1 : 0;
  return n ? `<span class="nb">${n}</span>` : '';
}
function renderNav(){
  const el = $('#nav'); if (!el) return;
  el.innerHTML = TABS.map(t => {
    const open = tabOpen(t), on = TAB === t.k;
    return `<button class="nv ${on ? 'on' : ''} ${open ? '' : 'lk'}" onclick="goTab('${t.k}')" ${on ? 'aria-current="page"' : ''} title="${esc(open ? t.name : '🔒 ' + t.lock())}">
      <span class="nv-i">${open ? t.icon : '🔒'}</span><span class="nv-t">${t.name}</span>${open ? tabBadge(t.k) : ''}</button>`;
  }).join('');
}
function showScreens(){
  if (!TABS.some(t => t.k === TAB && tabOpen(t))) TAB = 'home';
  $$('.scr').forEach(s => { s.hidden = s.dataset.tab !== TAB; });
  const B = typeof document !== 'undefined' ? document.body : null;
  if (B && B.dataset) B.dataset.tab = TAB;
}

// —— 背景：季节的天空 + 年代的天际线
let SKY_KEY = '';
function renderSky(){
  const B = typeof document !== 'undefined' ? document.body : null;
  const y = Math.min(S.year, END_YEAR), q = S.year > END_YEAR ? 4 : S.q, era = eraOf(y, q);
  if (B && B.dataset){ B.dataset.season = q; B.dataset.era = era.key; }
  const key = era.key + ':' + Math.floor(y / 5);
  if (key === SKY_KEY) return;
  SKY_KEY = key;
  const el = $('#sky'); if (el) el.innerHTML = skylineSVG(era.key, y);
}
function skylineSVG(ek, y){
  const L = ERA_LOOK[ek] || ERA_LOOK.roar, W = 1600, H = 420;
  let s = 0;
  for (const ch of ek + y) s = (s * 31 + ch.charCodeAt(0)) >>> 0;
  const r = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const layer = (n, hMax, op, win) => {
    let x = -20, out = '';
    while (x < W){
      const w = 40 + r() * 80, h = H * (0.12 + r() * hMax), top = H - h;
      out += `<rect x="${x.toFixed(0)}" y="${top.toFixed(0)}" width="${w.toFixed(0)}" height="${h.toFixed(0)}"/>`;
      if (L.chim && r() < 0.35 * L.chim){                                   // 工厂烟囱和烟
        const cx = x + w * 0.7;
        out += `<rect x="${cx.toFixed(0)}" y="${(top - 50).toFixed(0)}" width="9" height="50"/>`;
        if (op > 0.2) out += `<circle cx="${(cx + 8).toFixed(0)}" cy="${(top - 62).toFixed(0)}" r="9" class="smoke"/><circle cx="${(cx + 20).toFixed(0)}" cy="${(top - 78).toFixed(0)}" r="12" class="smoke"/>`;
      } else if (h > H * 0.5 && r() < 0.5) out += `<rect x="${(x + w / 2 - 1.5).toFixed(0)}" y="${(top - 34).toFixed(0)}" width="3" height="34"/>`;   // 天线
      else if (r() < 0.25 && h < H * 0.3) out += `<polygon points="${x.toFixed(0)},${top.toFixed(0)} ${(x + w / 2).toFixed(0)},${(top - 26).toFixed(0)} ${(x + w).toFixed(0)},${top.toFixed(0)}"/>`;   // 坡屋顶
      if (win) for (let wy = top + 12; wy < H - 14; wy += 22) for (let wx = x + 8; wx < x + w - 10; wx += 16) if (r() < 0.32) out += `<rect class="win" x="${wx.toFixed(0)}" y="${wy.toFixed(0)}" width="6" height="9"/>`;
      x += w + 4 + r() * 18;
    }
    return `<g opacity="${op}">${out}</g>`;
  };
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" fill="${L.c}">${layer(0, L.h * 0.75, 0.16, false)}${layer(1, L.h, 0.3, true)}</svg>`;
}

// —— 数字动画：净资产滚动 + 飘字
const HUD = { nw:null, e:null, raf:0 };
function hudReset(){ HUD.nw = null; HUD.e = null; }
function hudAnim(nw, e){
  const el = document.getElementById('hud-nw');
  const from = HUD.nw, e0 = HUD.e;
  HUD.nw = nw; HUD.e = e;
  if (!el) return;
  if (from != null && Math.abs(nw - from) >= 1){
    floatTxt('hud-nw', (nw >= from ? '+' : '−') + money(Math.abs(nw - from)).replace('-', ''), nw >= from ? 'up' : 'dn');
    if (typeof requestAnimationFrame === 'function' && typeof performance !== 'undefined'){
      el.textContent = money(from);
      const t0 = performance.now(), dur = 800;
      if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(HUD.raf);
      const step = now => { const k = Math.min(1, (now - t0) / dur), f = 1 - Math.pow(1 - k, 3); el.textContent = money(from + (nw - from) * f); if (k < 1) HUD.raf = requestAnimationFrame(step); };
      HUD.raf = requestAnimationFrame(step);
    }
  }
  if (e0 != null && e < e0 - 0.5) floatTxt('hud-en', `−${Math.round(e0 - e)} ⚡`, 'dn');
}
function floatTxt(id, txt, cls){
  if (typeof document === 'undefined' || !document.createElement) return;
  const src = document.getElementById(id), fx = document.getElementById('fx');
  if (!src || !fx || !src.getBoundingClientRect) return;
  const b = src.getBoundingClientRect(), d = document.createElement('div');
  d.className = 'flt ' + cls; d.textContent = txt;
  d.style.left = (b.left + b.width / 2) + 'px'; d.style.top = (b.top + b.height) + 'px';
  fx.appendChild(d);
  setTimeout(() => d.remove(), 1600);
}

// ═════════ 本季：场景 ═════════
function homeOf(){
  const li = livingInfo(), real = netWorth() / S.cpiIdx;
  switch (li.housing){
    case 'board': return ['🏫', '住校'];
    case 'parents': return ['🏠', '父母家'];
    case 'mil': return ['⛺', '军营'];
    case 'farm': return ['🛖', '农场的住处'];
    case 'own': return real > 250000 ? ['🏰', '自己的大宅'] : ['🏡', '自己的房子'];
  }
  return real > 250000 ? ['🏙️', '租的高级公寓'] : ['🏢', '租的房子'];
}
function familyMembers(){
  const m = [{ a: avatarOf(S.gender, S.age), n: esc(S.name), t:`${esc(S.name)}（你），${S.age} 岁`, me:1 }];
  const sp = S.married && S.spouse;
  if (sp){ const ag = S.year - (sp.born || S.born); m.push({ a: avatarOf(sp.gender || (S.gender === 'F' ? 'M' : 'F'), ag), n: esc(sp.name), t:`${esc(sp.name)}，${ag} 岁，满意度 ${Math.round(sp.sat)}` }); }
  else if (S.dating && S.dating.rel){ const c = S.dating.rel.c; m.push({ a:'💗', n: esc(c.name), t:`在和${esc(c.name)}交往` }); }
  liveKids().filter(k => !k.left && k.custody !== 'ex').forEach(k => { const ag = Math.floor(kidAge(k)); m.push({ a: avatarOf(k.gender, ag), n: esc(k.name), t:`${esc(k.name)}，${ag} 岁`, kid:1 }); });
  return m;
}
// 场景里的一家人：孩子太多时只画前 8 个，其余显示 +N
function famRow(){
  const ms = familyMembers(), adults = ms.filter(m => !m.kid), kids = ms.filter(m => m.kid), shown = kids.slice(0, 8);
  const one = m => `<span class="mem ${m.me ? 'me' : ''} ${m.kid ? 'mk' : ''}" title="${m.t}"><b>${m.a}</b><small>${m.n}</small></span>`;
  return adults.map(one).join('') + shown.map(one).join('') + (kids.length > shown.length ? `<span class="mem mk more" title="${kids.slice(8).map(m => m.t).join('；')}"><b>+${kids.length - shown.length}</b><small>还有</small></span>` : '');
}
function renderScene(){
  const el = $('#scene'); if (!el) return;
  const y = S.year, q = S.q, era = eraOf(y, q), [hi, hn] = homeOf();
  const N = (END_YEAR - START_YEAR + 1) * 4, t = qi(y, q);
  const deco = { 1:'<i>❄</i><i>❄</i><i>❄</i><i>❄</i><i>❄</i>', 2:'<i>🌸</i><i>🌸</i><i>🌱</i>', 3:'<i class="sun">☀️</i>', 4:'<i>🍂</i><i>🍁</i><i>🍂</i>' }[q];
  const E = S.elite || {}, extra = [];
  if (E.yacht) extra.push('🛥️'); if (E.jet) extra.push('🛩️');
  const nr = rentals().length; if (nr) extra.push(`🏘️${nr > 1 ? '×' + nr : ''}`);
  if ((S.spend || {}).car === 'lux' || (S.spend || {}).car === 'high') extra.push('🚗');
  const j = S.job, sc = S.school;
  const chips = [];
  if (S.mil) chips.push(`🪖 ${S.mil.branch === 'co' ? '替代服务' : BRANCH[S.mil.branch].name + '服役'}`);
  if (j) chips.push(`${OCC[j.key].icon} ${OCC[j.key].titles[j.level]}${j.suspended ? '（保留职位）' : ` · 年薪 ${money(jobWageAnnual())}`}`);
  if (sc) chips.push(`${PROGRAMS[sc.key].icon} ${sc.active ? (sc.key === 'elite' ? eliteName(S) : PROGRAMS[sc.key].name) + ` 第 ${sc.done + 1}/${PROGRAMS[sc.key].n} 季` : '已被录取，等开学'}`);
  if (!j && !(sc && sc.active) && !S.mil) chips.push(isHomemaker() ? `🏠 ${S.married ? (S.gender === 'F' ? '家庭主妇' : '家庭主夫') : '在家带孩子'}` : S.age >= 65 ? '🌅 退休' : `🪑 没有工作${S.unempQ > 0 ? `（${S.unempQ} 季）` : ''}`);
  chips.push(`${hi} ${hn}`);
  if (S.married && S.spouse) chips.push(`💑 已婚 · 满意度 ${Math.round(S.spouse.sat)}`);
  el.innerHTML = `<div class="scene">
    <div class="sc-deco">${deco}</div>
    <div class="sc-head"><span class="sc-era">${era.name}</span><span class="sc-when">${SEASON_ICON[q]} ${y} 年${SEASON[q]} <small>${QMONTH[q]}</small></span><small class="sc-tip">${era.tip}</small></div>
    <div class="sc-stage">
      <div class="sc-house" title="${hn}">${hi}</div>
      <div class="sc-fam">${famRow()}</div>
      ${extra.length ? `<div class="sc-extra">${extra.join(' ')}</div>` : ''}
    </div>
    <div class="sc-ground"></div>
    <div class="sc-chips">${chips.map(c => `<span>${c}</span>`).join('')}</div>
    <div class="sc-prog" title="一百年走到了第 ${t + 1} 季（共 ${N} 季）"><i style="width:${(t / N * 100).toFixed(1)}%"></i></div>
  </div>`;
}

// ═════════ 事业 ═════════
function tile(icon, title, sub, fn, cls = ''){ return `<button class="tile ${cls}" onclick="${fn}"><span class="tl-i">${icon}</span><span class="tl-t"><b>${title}</b><small>${sub}</small></span></button>`; }
function renderCareer(){
  const el = $('#career'); if (!el) return;
  const Y = S.year, j = S.job, sc = S.school;
  const u = unempQ(Y, S.q);
  const best = !S.mil ? Object.keys(OCC).filter(k => occOpen(k, Y) && !occCheck(S, k)).map(k => ({ k, p: jobOdds(S, k, Y, S.q).p })).sort((a, b) => b.p - a.p)[0] : null;
  const offers = S.apps.filter(a => a.stage === 'offer').length, ivs = S.apps.filter(a => a.stage === 'interview').length;
  const jobSub = offers ? `<b class="pos">${offers} 个录用通知等你回复</b>` : ivs ? `<b>${ivs} 个面试邀请</b>` : best ? `失业率 ${u.toFixed(1)}% · 最有把握：${OCC[best.k].icon}${OCC[best.k].titles[targetLevel(S, best.k)]} 约 ${pc(best.p)}` : `失业率 ${u.toFixed(1)}%`;
  const [sy, sq] = qOf(nextStart('state'));
  const eduSub = sc ? (sc.active ? `正在读 · 第 ${sc.done + 1}/${PROGRAMS[sc.key].n} 季` : `已录取 · ${qName(...qOf(sc.startAt))}开学`) : hasCred(S, 'hs') ? `大学在夏季开学：下一次 ${qName(sy, sq)}` : '没有高中文凭：夜校可以补读，不用辞职';
  const fields = Object.keys(S.sk).filter(k => S.sk[k] >= 1 && k !== 'home').sort((a, b) => S.sk[b] - S.sk[a]);
  const st = `<section class="pn sun"><h3>💼 现在 <small>工作、读书、兵役</small>${j && !j.suspended ? `<button class="btn small warn" onclick="doQuit()" style="margin-left:auto">辞职 ⚡${ECOST.quit}</button>` : ''}</h3>${statusLine()}</section>`;
  const tiles = `<div class="tiles">
    ${tile('🔎', '求职市场', jobSub, 'showJobs()', offers || ivs ? 'hot' : '')}
    ${tile('🎓', '教育与培训', eduSub, 'showEdu()')}
    ${typeof showCareerMap === 'function' ? tile('🗺️', '职业路线图', '每一行怎么入行、怎么往上走', 'showCareerMap()') : ''}
    ${tile('📄', '简历', `${credList().length ? credList().slice(0, 2).join('、') : EDU_NAMES[S.edu]} · ${(S.cv || []).filter(c => c.t === 'job').length} 段工作经历`, 'showResume()')}
    ${S.gender === 'M' && (S.mil || S.flags.vet || S.unlocked.draft) ? tile('🪖', '兵役', S.mil ? `服役中，还有约 ${Math.max(0, S.mil.until - nowQ())} 季` : S.flags.vet ? '退伍军人：GI Bill、VA 房贷' : '看看现在被征召的概率', 'showDraft()') : ''}
  </div>`;
  const apps = S.apps.length ? `<section class="pn"><h3>📮 本季的申请</h3><div class="pn-b">${S.apps.map(appRow).join('')}</div></section>` : '';
  const skills = `<section class="pn grow"><h3>🛠️ 专业技能 <small>0 外行 · 50 有几年经验的普通从业者 · 80+ 行业高手</small></h3>
    <div class="pn-b"><div class="attrs">${fields.length ? fields.map(k => attrRow(k, S.sk[k], '专业技能：靠工作、读书和自学积累；三年不用会慢慢生疏')).join('') : '<p class="hint">还没有任何专业技能。工作、读书、自学都会积累。</p>'}</div></div></section>`;
  el.innerHTML = `<div class="pg"><div class="pgb c2"><div class="col">${st}${tiles}</div><div class="col">${apps}${skills}</div></div></div>`;
}

// ═════════ 家庭、人脉：直接铺在页面上（ui_pages.js） ═════════
function renderFam(){ const el = $('#fam'); if (el) el.innerHTML = famPage(); }
function renderNet(){ const el = $('#net'); if (el) el.innerHTML = netPage(); }

// ═════════ 菜单 ═════════
function showMenu(){
  openModal(`<h2>☰ 菜单</h2>
    <div class="tiles">
      ${tile('❓', '怎么玩', '规则说明', 'showHelp()')}
      ${tile('📘', '知识图鉴', `已解锁 ${S ? S.concepts.length : 0}/${Object.keys(CONCEPTS).length}`, 'showGlossary()')}
      ${S ? tile('📈', '家族财富曲线', '一百年的净资产和资产构成', 'showWealth()') : ''}
      ${S ? tile('📄', '简历', '学历、工作经历、能力', 'showResume()') : ''}
      ${tile('🔄', '开始新的人生', '回到开局画面（现在的存档还在，开新局时才会覆盖）', 'showStart()')}
    </div>
    <button class="btn primary" onclick="closeModal()">关闭</button>`, '', 'info');
}
// 窗口的右上角 ✕ 和 Esc
if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('keydown', e => {
  if (e.key === 'Escape' && modalKind && PANEL_KINDS.has(modalKind)) closeModal();
});
