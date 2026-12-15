// ═════════ 财富曲线：净资产走势 + 资产构成 + 表格 ═════════
// 你家的净资产是主角（蓝色实线）；两条灰色参照线回答"我的投资选择到底好不好"：
//   - 同样的存款全买股市指数：每季存下（或花掉）的钱，都同步买进（卖出）股市指数（含分红）
//   - 同样的存款只放现金：同样的钱，什么都不投资
// 对数坐标（同样的百分比涨跌 = 同样的高度）；灰色背景是大危机；竖线是交棒；图标是人生大事。
const WC = { range:'all', unit:'real', scale:'log', table:false };
const WC_ACCENT = '#257de0', WC_INK = '#191919', WC_INK2 = '#666666', WC_GRID = '#e7e7e7', WC_AXIS = '#c2c2c2';
// 资产构成的颜色：按固定顺序取色（已用色盲校验脚本检查过相邻两色的区分度）
const WC_COMP = [['cs', '现金和存款', '#257de0'], ['bd', '国债', '#f47230'], ['st', '股票', '#00b894'], ['gd', '黄金', '#f2a600'], ['re', '房产', '#ee7fac'], ['ot', '其他投资', '#008a17']];
const WC_ERAS = [
  [1929.75, 1933.25, '大萧条', '1929 年 10 月股市崩盘，到 1932 年夏天股市跌了八成多，四分之一的人失业'],
  [1941.92, 1945.67, '二战', '美国参战：物价管制、战争债券，股市先跌后涨'],
  [1973, 1975, '石油危机', '1973–74 年股市跌了将近一半，通胀两位数'],
  [2000.25, 2002.75, '互联网泡沫破裂', '2000–02 年股市跌了约一半，科技股跌了八成'],
  [2007.75, 2009.25, '金融危机', '2007–09 年股市跌了一半多，房价跌了三成'],
  [2020, 2020.5, '疫情', '2020 年 3 月股市一个月跌了三成多，然后很快涨回'],
];
const WC_MARK = { wed:'💍', kid:'👶', div:'💔', widow:'🕯️', house:'🏠', sell:'🏷️', grad:'🎓', margin:'📞', bk:'⚖️', war:'🪖', death:'🕯️', deal:'🤝', biz:'🏪', crash:'💥', org:'🎖️' };
const WC_BIG = { wed:1, house:1, margin:1, bk:1, div:1, death:1 };     // 直接画在线上的大事；其他的只在悬停提示里
const WC_SER = [
  { k:'nw', name:'你家净资产', color:WC_ACCENT, w:2, dash:'' },
  { k:'ix', name:'同样的存款全买股市指数', color:WC_INK2, w:1.5, dash:'6 4' },
  { k:'mt', name:'同样的存款只放现金', color:WC_INK2, w:1.5, dash:'1.5 3.5' },
];
const WCS = {};        // 每张图的状态（悬停、键盘、重画）

// —— 数据
let WC_CPI = null;
function wcCpiQ(){     // 每个季度末的物价指数（1925 年初 = 1）
  if (WC_CPI) return WC_CPI;
  const a = [1]; let f = 1;
  for (let y = START_YEAR; y <= END_YEAR; y++) for (let q = 1; q <= 4; q++){ const c = QM(y, q).cpi; f *= 1 + (c == null ? 0 : c) / 100; a.push(f); }
  return (WC_CPI = a);
}
const wcK = t => Math.max(0, Math.min(wcCpiQ().length - 1, Math.round((t - START_YEAR) * 4)));
const wcVal = (v, t, o) => v == null ? null : o.unit === 'real' ? v * wcCpiQ()[wcCpiQ().length - 1] / wcCpiQ()[wcK(t)] : v;
function wcQLabel(t){
  const k = Math.round((t - START_YEAR) * 4);
  if (k <= 0) return `${START_YEAR} 年初`;
  const y = START_YEAR + Math.floor((k - 1) / 4), q = (k - 1) % 4 + 1;
  return `${y} 年${SEASON[q]}`;
}
function wcGenName(gn){
  if (gn == null) return '';
  const g = S.genLog && S.genLog[gn];
  return `${genLabel(gn)} · ${g ? g.name : gn === S.gen ? S.name : ''}`;
}
// 这一段时间从哪一季开始
function wcStart(o){
  const H = S.hist; if (!H.length) return 0;
  if (o.range === '10y'){ const t0 = H[H.length - 1].t - 10; return Math.max(0, H.findIndex(h => h.t >= t0)); }
  if (o.range === 'gen'){
    if (H[H.length - 1].gn != null){ let i = H.length - 1; while (i > 0 && H[i - 1].gn === S.gen) i--; return i; }
    const from = S.genFrom ?? START_YEAR; return Math.max(0, H.findIndex(h => h.t >= from + 0.5));
  }
  return 0;
}
// 取出这一段的点，并算出两条参照线（名义美元）
function wcSeries(o){
  const H = S.hist || [], i0 = wcStart(o);
  const P = H.slice(i0).map(h => ({ t:h.t, nw:h.nw, sp:h.sp, g:h.g, c:h.c, gn:h.gn, trust:h.trust, k:h.k }));
  let j0 = -1;
  for (let j = 0; j < P.length - 1; j++) if (P[j + 1].g != null){ j0 = j; break; }
  if (j0 >= 0){
    let a = P[j0].nw, b = P[j0].nw; P[j0].ix = a; P[j0].mt = b;
    for (let j = j0 + 1; j < P.length; j++){
      const p = P[j], q = P[j - 1];
      if (p.g == null) break;
      // 按比例分走的家产（交棒分给兄弟姐妹、离婚）：参照线也按同样的比例扣，而不是扣同样多的钱
      let k = p.k ?? 1;
      if (p.k == null && p.gn != null && q.gn != null && p.gn !== q.gn && q.nw + p.g > 0) k = Math.max(0, Math.min(1, p.nw / (q.nw + p.g)));
      const r = q.sp > 0 ? p.sp / q.sp - 1 : 0, flow = (p.nw - q.nw * k) - p.g;      // 净资产的变化 − 投资的结果 = 存下（花掉）的钱
      a = (a > 0 ? a * (1 + r) * k : a) + flow; b = (b > 0 ? b * k : b) + flow;
      p.ix = a; p.mt = b;
    }
  }
  return P;
}
function wcGens(P){        // 这一段里每次交棒的位置
  const out = [];
  for (let j = 1; j < P.length; j++) if (P[j].gn != null && P[j - 1].gn != null && P[j].gn !== P[j - 1].gn) out.push({ t:P[j - 1].t, gn:P[j].gn });
  if (!out.length && S.genLog) S.genLog.forEach((g, k) => { const t = g.to + 0.5; if (t > P[0].t && t < P[P.length - 1].t && !P.some(p => p.gn != null)) out.push({ t, gn:k + 1 }); });
  return out;
}
// —— 刻度和格式
function wcFmt(v){
  const a = Math.abs(v), s = v < 0 ? '-$' : '$';
  if (a >= 1e9) return s + +(a / 1e9).toFixed(a >= 1e10 ? 0 : 1) + 'B';
  if (a >= 1e6) return s + +(a / 1e6).toFixed(a >= 1e7 ? 0 : 1) + 'M';
  if (a >= 1e4) return s + Math.round(a / 1e3) + 'K';
  if (a >= 1e3) return s + +(a / 1e3).toFixed(1) + 'K';
  return s + Math.round(a);
}
function wcNiceStep(span, n){ const raw = span / n, p = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p; return (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * p; }
function wcYearStep(span){ return span > 60 ? 20 : span > 30 ? 10 : span > 12 ? 5 : span > 5 ? 2 : 1; }
const wcR = v => Math.round(v * 10) / 10;
const wcSvgText = s => esc(s);

// —— 净资产走势（折线）
function wcLine(id, opt = {}){
  const el = document.getElementById(id); if (!el) return;
  const o = { range: opt.range || WC.range, unit: opt.unit || WC.unit, scale: opt.scale || WC.scale };
  const mini = !!opt.mini, P = wcSeries(o);
  if (P.length < 2){ el.innerHTML = '<p class="hint">玩过一个季度以后，这里会画出你家的财富曲线。</p>'; return; }
  const W = Math.max(300, Math.round(el.clientWidth || 560)), H = opt.h || 260;
  const sers = WC_SER.filter(s => !(mini && s.k === 'mt'));
  const V = P.map(p => { const v = {}; for (const s of sers) v[s.k] = wcVal(p[s.k], p.t, o); return v; });
  const endLbl = !mini && W >= 460;
  const m = { l:48, r: endLbl ? 104 : 14, t: mini ? 10 : 24, b:22 };
  const pw = W - m.l - m.r, ph = H - m.t - m.b;
  const t0 = P[0].t, t1 = P[P.length - 1].t;
  const X = t => m.l + (t - t0) / ((t1 - t0) || 1) * pw;
  // y 轴
  const all = []; V.forEach(v => sers.forEach(s => { if (v[s.k] != null) all.push(v[s.k]); }));
  let Y, ticks = [], lo, hi;
  if (o.scale === 'log'){
    // 下限跟着你家的净资产走；参照线掉得比它低一个数量级以上的部分不画（线断开），免得把整张图压扁
    const pos = all.filter(v => v > 0), posNW = V.map(v => v.nw).filter(v => v > 0);
    const minNW = posNW.length ? Math.min(...posNW) : 1;
    lo = Math.floor(Math.log10(Math.max(1, Math.max(minNW / 10, pos.length ? Math.min(...pos) : 1))));
    hi = Math.ceil(Math.log10(Math.max(10, ...all)));
    if (hi - lo < 2) lo = Math.max(0, hi - 2);
    if (hi === lo) hi = lo + 1;
    Y = v => m.t + ph - (Math.log10(Math.max(Math.pow(10, lo), v)) - lo) / (hi - lo) * ph;
    for (let e = lo; e <= hi; e++) ticks.push(Math.pow(10, e));
  } else {
    lo = Math.min(0, ...all); hi = Math.max(1, ...all);
    const st = wcNiceStep(hi - lo, 4); lo = Math.floor(lo / st) * st; hi = Math.ceil(hi / st) * st;
    Y = v => m.t + ph - (v - lo) / ((hi - lo) || 1) * ph;
    for (let v = lo; v <= hi + st / 2; v += st) ticks.push(v);
  }
  let s = `<svg viewBox="0 0 ${W} ${H}" tabindex="0" role="img" aria-label="${wcSvgText('你家净资产的走势图，可以用左右方向键逐季查看')}"
    onpointermove="wcMove(event,'${id}')" onpointerdown="wcMove(event,'${id}')" onpointerleave="wcHide('${id}')" onkeydown="wcKey(event,'${id}')" onfocus="wcFocus('${id}')" onblur="wcHide('${id}')">`;
  // 大危机的灰色背景
  for (const [a, b, name] of WC_ERAS){
    if (b < t0 || a > t1) continue;
    const xa = X(Math.max(a, t0)), xb = X(Math.min(b, t1));
    s += `<rect x="${wcR(xa)}" y="${m.t}" width="${wcR(Math.max(1, xb - xa))}" height="${ph}" fill="#000" fill-opacity="0.05"/>`;
    if (!mini && xb - xa + 30 > name.length * 11) s += `<text x="${wcR((xa + xb) / 2)}" y="${m.t - 7}" text-anchor="middle" class="wc-era">${name}</text>`;
  }
  // 网格和刻度
  ticks.forEach(v => { const y = wcR(Y(v)); s += `<line x1="${m.l}" x2="${m.l + pw}" y1="${y}" y2="${y}" stroke="${v === 0 && o.scale !== 'log' ? WC_AXIS : WC_GRID}" stroke-width="1"/><text x="${m.l - 6}" y="${y + 4}" text-anchor="end" class="wc-tick">${wcFmt(v)}</text>`; });
  const ys = wcYearStep(t1 - t0);
  for (let y = Math.ceil(t0 / ys) * ys; y <= t1 + 0.001; y += ys){ const x = wcR(X(y)); s += `<line x1="${x}" x2="${x}" y1="${m.t + ph}" y2="${m.t + ph + 4}" stroke="${WC_AXIS}"/><text x="${x}" y="${H - 5}" text-anchor="middle" class="wc-tick">${y}</text>`; }
  s += `<line x1="${m.l}" x2="${m.l + pw}" y1="${m.t + ph}" y2="${m.t + ph}" stroke="${WC_AXIS}" stroke-width="1"/>`;
  // 交棒
  for (const g of wcGens(P)){
    const x = wcR(X(g.t));
    s += `<line x1="${x}" x2="${x}" y1="${m.t}" y2="${m.t + ph}" stroke="${WC_AXIS}" stroke-width="1"/>`;
    if (!mini) s += `<text x="${x + 4}" y="${m.t + ph - 6}" class="wc-gen">${wcSvgText(wcGenName(g.gn))}</text>`;
  }
  // 折线（参照线在下，你家在上）
  const floor = o.scale === 'log' ? Math.pow(10, lo) : -Infinity, drawable = v => v != null && v >= floor;
  const pathOf = k => { let d = '', pen = false; V.forEach((v, j) => { if (!drawable(v[k])){ pen = false; return; } d += `${pen ? 'L' : 'M'}${wcR(X(P[j].t))} ${wcR(Y(v[k]))}`; pen = true; }); return d; };
  for (const se of sers.slice().reverse()){ const d = pathOf(se.k); if (d) s += `<path d="${d}" fill="none" stroke="${se.color}" stroke-width="${se.w}" stroke-dasharray="${se.dash}" stroke-linejoin="round" stroke-linecap="round"/>`; }
  // 参照线跌破零（钱花光了）：对数坐标画不出来，在图的底部标一下
  if (!mini && o.scale === 'log') for (const se of sers){
    if (se.k === 'nw') continue;
    const j = wcZero(P, se.k); if (j < 0) continue;
    s += `<text x="${wcR(Math.min(m.l + pw - 30, X(P[j].t)))}" y="${m.t + ph - 20}" text-anchor="middle" class="wc-zero">✕ ${se.k === 'mt' ? '只放现金' : '全买指数'}：花光</text>`;
  }
  // 人生大事
  if (!mini){
    let lastX = -99;
    for (const mk of (S.marks || [])){
      if (!WC_BIG[mk.k] || mk.t < t0 || mk.t > t1) continue;
      const x = X(mk.t); if (x - lastX < 16) continue; lastX = x;
      const j = wcNear(P, mk.t), v = V[j].nw;
      if (v == null) continue;
      s += `<text x="${wcR(x)}" y="${wcR(Math.max(m.t + 12, Y(v) - 9))}" text-anchor="middle" class="wc-ico">${WC_MARK[mk.k] || '•'}</text>`;
    }
  }
  // 线尾的名字和数值（挤在一起时只留你家的，其余看图例）
  if (endLbl){
    const ends = sers.map(se => { let j = V.length - 1; while (j >= 0 && V[j][se.k] == null) j--; return j < 0 ? null : { se, y: Y(V[j][se.k]), v: V[j][se.k] }; }).filter(Boolean).sort((a, b) => a.y - b.y);
    const crowd = ends.some((e, i) => i && e.y - ends[i - 1].y < 26);
    for (const e of ends){
      if (crowd && e.se.k !== 'nw') continue;
      const x = m.l + pw + 6, y = wcR(Math.min(m.t + ph - 14, Math.max(m.t + 8, e.y)));
      s += `<line x1="${x}" x2="${x + 12}" y1="${y}" y2="${y}" stroke="${e.se.color}" stroke-width="${e.se.w}" stroke-dasharray="${e.se.dash}"/>`
        + `<text x="${x + 16}" y="${y + 4}" class="${e.se.k === 'nw' ? 'wc-end b' : 'wc-end'}">${wcFmt(e.v)}</text>`
        + `<text x="${x + 16}" y="${y + 17}" class="wc-end s">${e.se.k === 'nw' ? '你家' : e.se.k === 'ix' ? '全买指数' : '只放现金'}</text>`;
    }
  }
  // 悬停：竖线 + 圆点
  s += `<g id="${id}-hv" visibility="hidden"><line id="${id}-hl" x1="0" x2="0" y1="${m.t}" y2="${m.t + ph}" stroke="${WC_INK}" stroke-opacity="0.35" stroke-width="1"/>`;
  sers.forEach(se => { s += `<circle id="${id}-d${se.k}" r="4" fill="${se.k === 'nw' ? WC_ACCENT : '#fff'}" stroke="${se.k === 'nw' ? '#fff' : WC_INK2}" stroke-width="2"/>`; });
  s += `</g></svg><div class="wc-tip" id="${id}-tip" hidden></div>`;
  el.innerHTML = s;
  WCS[id] = { kind:'line', P, V, sers, X, Y, W, o, drawable, j:P.length - 1, redraw: () => wcLine(id, opt) };
}
function wcZero(P, k){ return P.findIndex((p, i) => i > 0 && P[i - 1][k] > 0 && p[k] != null && p[k] <= 0); }   // 参照线第一次跌破零的位置
function wcNear(P, t){ let lo = 0, hi = P.length - 1; while (hi - lo > 1){ const mid = (lo + hi) >> 1; if (P[mid].t < t) lo = mid; else hi = mid; } return Math.abs(P[lo].t - t) <= Math.abs(P[hi].t - t) ? lo : hi; }

// —— 资产构成（每年年底的占比，堆叠柱）
function wcBars(id, opt = {}){
  const el = document.getElementById(id); if (!el) return;
  const o = { range: opt.range || WC.range, unit: opt.unit || WC.unit };
  const P0 = wcSeries(o).filter(p => p.c);
  if (!P0.length){ el.innerHTML = '<p class="hint">资产构成从这个版本开始每季记录。老存档以前的季度没有这项数据，接着玩下去就会出现。</p>'; return; }
  const span = P0[P0.length - 1].t - P0[0].t;
  let P = P0;
  if (span > 12){ const by = new Map(); P0.forEach(p => by.set(Math.floor(p.t - 0.001), p)); P = [...by.values()]; }
  const W = Math.max(300, Math.round(el.clientWidth || 560)), H = opt.h || 200;
  const m = { l:40, r:14, t:8, b:22 }, pw = W - m.l - m.r, ph = H - m.t - m.b;
  const n = P.length, band = pw / Math.max(n, 1), cw = Math.max(1, Math.min(24, band - 2));
  const XC = j => m.l + band * (j + 0.5);
  let s = `<svg viewBox="0 0 ${W} ${H}" tabindex="0" role="img" aria-label="${wcSvgText('每年年底各类资产占比的堆叠柱状图')}"
    onpointermove="wcMove(event,'${id}')" onpointerdown="wcMove(event,'${id}')" onpointerleave="wcHide('${id}')" onkeydown="wcKey(event,'${id}')" onfocus="wcFocus('${id}')" onblur="wcHide('${id}')">`;
  [0, 0.25, 0.5, 0.75, 1].forEach(f => { const y = wcR(m.t + ph - f * ph); s += `<line x1="${m.l}" x2="${m.l + pw}" y1="${y}" y2="${y}" stroke="${f ? WC_GRID : WC_AXIS}" stroke-width="1"/><text x="${m.l - 6}" y="${y + 4}" text-anchor="end" class="wc-tick">${Math.round(f * 100)}%</text>`; });
  P.forEach((p, j) => {
    const vals = WC_COMP.map(([k]) => Math.max(0, p.c[k] || 0)), tot = vals.reduce((a, b) => a + b, 0);
    if (tot <= 0) return;
    let acc = 0, first = true;
    const top = vals.reduce((a, v, i) => v > 0 ? i : a, -1);
    vals.forEach((v, i) => {
      if (v <= 0) return;
      const y1 = m.t + ph - acc / tot * ph; acc += v; const y0 = m.t + ph - acc / tot * ph;
      const gap = first ? 0 : 2; first = false;
      const hgt = y1 - y0 - gap; if (hgt <= 0.3) return;
      const x = XC(j) - cw / 2;
      if (i === top && cw >= 6 && hgt >= 4){
        const rr = 4, xa = wcR(x), xb = wcR(x + cw), ya = wcR(y0), yb = wcR(y0 + hgt);
        s += `<path d="M${xa} ${yb}V${ya + rr}Q${xa} ${ya} ${xa + rr} ${ya}H${xb - rr}Q${xb} ${ya} ${xb} ${ya + rr}V${yb}Z" fill="${WC_COMP[i][2]}"/>`;
      } else s += `<rect x="${wcR(x)}" y="${wcR(y0)}" width="${wcR(cw)}" height="${wcR(hgt)}" fill="${WC_COMP[i][2]}"/>`;
    });
  });
  const yrs = P.map(p => Math.floor(p.t - 0.001)), stp = wcYearStep(yrs[yrs.length - 1] - yrs[0]);
  if (span > 12) yrs.forEach((y, j) => { if (y % stp === 0) s += `<text x="${wcR(XC(j))}" y="${H - 5}" text-anchor="middle" class="wc-tick">${y}</text>`; });
  else P.forEach((p, j) => { const k = Math.round((p.t - START_YEAR) * 4), q = (k - 1) % 4 + 1; if (q === 4 || j === 0) s += `<text x="${wcR(XC(j))}" y="${H - 5}" text-anchor="middle" class="wc-tick">${q === 4 ? START_YEAR + Math.floor((k - 1) / 4) : SEASON[q]}</text>`; });
  s += `<rect id="${id}-hb" x="0" y="${m.t - 2}" width="${wcR(cw + 4)}" height="${ph + 4}" rx="5" fill="none" stroke="${WC_INK}" stroke-width="1" visibility="hidden"/>`;
  s += `</svg><div class="wc-tip" id="${id}-tip" hidden></div>`;
  el.innerHTML = s;
  WCS[id] = { kind:'bar', P, XC, cw, W, o, yearly: span > 12, j:P.length - 1, redraw: () => wcBars(id, opt) };
}

// —— 悬停、键盘
function wcMove(ev, id){
  const st = WCS[id]; if (!st) return;
  const svg = ev.currentTarget, rc = svg.getBoundingClientRect(), x = (ev.clientX - rc.left) * st.W / rc.width;
  let j;
  if (st.kind === 'line'){ let best = 0, bd = 1e9; st.P.forEach((p, i) => { const d = Math.abs(st.X(p.t) - x); if (d < bd){ bd = d; best = i; } }); j = best; }
  else { let best = 0, bd = 1e9; st.P.forEach((p, i) => { const d = Math.abs(st.XC(i) - x); if (d < bd){ bd = d; best = i; } }); j = best; }
  wcShow(id, j);
}
function wcFocus(id){ const st = WCS[id]; if (st) wcShow(id, st.j); }
function wcKey(ev, id){
  const st = WCS[id]; if (!st) return;
  const n = st.P.length, step = ev.shiftKey ? 4 : 1;
  if (ev.key === 'ArrowLeft') st.j = Math.max(0, st.j - step);
  else if (ev.key === 'ArrowRight') st.j = Math.min(n - 1, st.j + step);
  else if (ev.key === 'Home') st.j = 0;
  else if (ev.key === 'End') st.j = n - 1;
  else if (ev.key === 'Escape'){ wcHide(id); return; }
  else return;
  ev.preventDefault(); wcShow(id, st.j);
}
function wcHide(id){
  const a = document.getElementById(id + '-hv'), b = document.getElementById(id + '-hb'), tip = document.getElementById(id + '-tip');
  if (a) a.setAttribute('visibility', 'hidden'); if (b) b.setAttribute('visibility', 'hidden'); if (tip) tip.hidden = true;
}
// 提示框：数值在前、名字在后；名字一律用 textContent 写入
function wcRow(tip, value, name, color, dash){
  const d = document.createElement('div'); d.className = 'wc-row';
  const k = document.createElement('i'); k.className = 'key' + (dash === '6 4' ? ' dash' : dash ? ' dot' : ''); k.style.borderTopColor = color;
  const b = document.createElement('b'); b.textContent = value;
  const n = document.createElement('span'); n.textContent = name;
  d.append(k, b, n); tip.appendChild(d);
}
function wcLineTxt(tip, cls, text){ const d = document.createElement('div'); d.className = cls; d.textContent = text; tip.appendChild(d); }
function wcShow(id, j){
  const st = WCS[id]; if (!st) return;
  st.j = j;
  const p = st.P[j], tip = document.getElementById(id + '-tip'); if (!tip) return;
  tip.textContent = '';
  let px;
  if (st.kind === 'line'){
    px = st.X(p.t);
    const g = document.getElementById(id + '-hv'); g.setAttribute('visibility', 'visible');
    const l = document.getElementById(id + '-hl'); l.setAttribute('x1', px); l.setAttribute('x2', px);
    st.sers.forEach(se => { const c = document.getElementById(id + '-d' + se.k), v = st.V[j][se.k];
      if (!st.drawable(v)){ c.setAttribute('visibility', 'hidden'); return; }
      c.setAttribute('visibility', 'visible'); c.setAttribute('cx', px); c.setAttribute('cy', st.Y(v)); });
    wcLineTxt(tip, 'wc-tt', `${wcQLabel(p.t)}${p.gn != null ? ' · ' + wcGenName(p.gn) : ''}${p.trust ? '（托管中）' : ''}`);
    st.sers.forEach(se => { const v = st.V[j][se.k]; if (v != null) wcRow(tip, wcFmt(v), se.name, se.color, se.dash); });
    wcLineTxt(tip, 'wc-sub', st.o.unit === 'real' ? '按 2025 年底的物价（扣除通胀）' : '当年的美元（没有扣除通胀）');
    if (j > 0 && st.P[j - 1].sp > 0){ const r = (p.sp / st.P[j - 1].sp - 1) * 100; wcLineTxt(tip, 'wc-sub', `这一季股市 ${r >= 0 ? '+' : ''}${r.toFixed(1)}%`); }
    const era = WC_ERAS.find(e => p.t > e[0] && p.t <= e[1] + 0.25); if (era) wcLineTxt(tip, 'wc-sub', `${era[2]}：${era[3]}`);
    (S.marks || []).filter(mk => mk.t > p.t - 0.25 && mk.t <= p.t).forEach(mk => wcLineTxt(tip, 'wc-ev', `${WC_MARK[mk.k] || '•'} ${mk.x}`));
  } else {
    px = st.XC(j);
    const b = document.getElementById(id + '-hb'); b.setAttribute('x', px - st.cw / 2 - 2); b.setAttribute('visibility', 'visible');
    const yr = Math.floor(p.t - 0.001);
    wcLineTxt(tip, 'wc-tt', st.yearly ? `${yr} 年底` : wcQLabel(p.t));
    const tot = WC_COMP.reduce((a, [k]) => a + Math.max(0, p.c[k] || 0), 0);
    WC_COMP.slice().reverse().forEach(([k, name, color]) => { const v = Math.max(0, p.c[k] || 0); if (v > 0) wcRow(tip, `${wcFmt(wcVal(v, p.t, st.o))} · ${Math.round(v / tot * 100)}%`, name, color, ''); });
    if (p.c.dt > 0) wcLineTxt(tip, 'wc-sub', `负债 ${wcFmt(wcVal(p.c.dt, p.t, st.o))}（房贷、借钱买股、欠债、学贷）`);
    wcLineTxt(tip, 'wc-sub', `净资产 ${wcFmt(wcVal(p.nw, p.t, st.o))}${st.o.unit === 'real' ? '（按 2025 年底物价）' : ''}`);
  }
  tip.hidden = false;
  const box = tip.parentElement, scale = (box.clientWidth || st.W) / st.W, x = px * scale, tw = tip.offsetWidth || 200;
  tip.style.left = (x + 14 + tw > box.clientWidth ? Math.max(0, x - tw - 14) : x + 14) + 'px';
}

// —— 图例
function wcLegend(mini){
  return `<div class="wc-legend">${WC_SER.filter(s => !(mini && s.k === 'mt')).map(s => `<span><i class="${s.dash === '6 4' ? 'dash' : s.dash ? 'dot' : ''}" style="border-top-color:${s.color}"></i>${s.name}</span>`).join('')}</div>`;
}
function wcCompLegend(){ return `<div class="wc-legend">${WC_COMP.map(([, n, c]) => `<span><i class="sw" style="background:${c}"></i>${n}</span>`).join('')}</div>`; }

// —— 简报里的小图
function wcMiniHTML(){
  return `<h4 class="sec">📈 财富曲线 <small>按 2025 年底物价 · 对数坐标</small> <button class="btn small" onclick="showWealth()">放大看 ▸</button></h4>
    ${wcLegend(true)}<div id="wc-mini" class="wchart"></div>`;
}
function wcMini(){ wcLine('wc-mini', { h:170, mini:true, range:'all', unit:'real', scale:'log' }); }

// —— 大图（弹窗）
function wcSummary(o){
  const P = wcSeries(o), p = P[P.length - 1]; if (!p) return '';
  const v = x => x == null ? null : wcFmt(wcVal(x, p.t, o)), ix = v(p.ix), mt = v(p.mt);
  const diff = p.ix != null && p.ix > 0 ? p.nw / p.ix - 1 : null;
  const zy = k => { const j = wcZero(P, k); return j < 0 ? '' : `${Math.floor(P[j].t - 0.001)} 年`; };
  const mtTxt = mt == null ? '' : p.mt > 0 ? `；只放现金会有 <b>${mt}</b>` : `；只放现金、照样花钱的话，${zy('mt')}就把钱花光了，现在会欠 <b>${v(-p.mt)}</b>（你家的开销有一部分是靠投资赚来的钱：家底越厚花得越多）`;
  return `<p>${o.range === 'all' ? '一路下来' : o.range === 'gen' ? '这一代接手以来' : '最近 10 年'}：你家净资产 <b>${v(p.nw)}</b>${ix ? `；同样的存款全买股市指数会有 <b>${ix}</b>` : ''}${mtTxt}。`
    + (diff != null ? `${Math.abs(diff) < 0.05 ? '你的投资选择和"全买指数"差不多。' : diff > 0 ? `你的投资选择比"全买指数"<b>多</b>了约 ${Math.round(diff * 100)}%。` : `你的投资选择比"全买指数"<b>少</b>了约 ${Math.round(-diff * 100)}%。`}` : '')
    + `${o.unit === 'real' ? '（都按 2025 年底的物价）' : ''}</p>`;
}
function wcTable(o){
  const P0 = wcSeries(o), by = new Map(); P0.forEach(p => by.set(Math.floor(p.t - 0.001), p));
  const rows = [...by.entries()];
  const f = (x, t) => x == null ? '—' : wcFmt(wcVal(x, t, o));
  return `<div class="wc-tbl"><table class="tbl"><tr><th>年底</th><th>当家</th><th>净资产</th><th>全买指数</th><th>只放现金</th>${WC_COMP.map(([, n]) => `<th>${n}</th>`).join('')}<th>负债</th><th>股市全年</th></tr>
    ${rows.map(([y, p], i) => { const prev = i ? rows[i - 1][1] : null, r = prev && prev.sp > 0 ? (p.sp / prev.sp - 1) * 100 : null;
      return `<tr><td>${y}</td><td><small>${p.gn != null ? esc(wcGenName(p.gn)) : ''}</small></td><td><b>${f(p.nw, p.t)}</b></td><td>${f(p.ix, p.t)}</td><td>${f(p.mt, p.t)}</td>${WC_COMP.map(([k]) => `<td>${p.c ? f(p.c[k] || 0, p.t) : '—'}</td>`).join('')}<td>${p.c ? f(p.c.dt || 0, p.t) : '—'}</td><td>${r == null ? '—' : (r >= 0 ? '+' : '') + r.toFixed(0) + '%'}</td></tr>`; }).join('')}
  </table></div><p class="hint">金额${o.unit === 'real' ? '都按 2025 年底的物价换算（扣除了通胀）' : '是当年的美元（没有扣除通胀）'}；"股市全年"是大盘股票含分红的总回报。</p>`;
}
function wcModalHTML(){
  const o = WC, chip = (k, v, t) => `<button class="chip ${WC[k] === v ? 'on' : ''}" onclick="wcSet('${k}','${v}')">${t}</button>`;
  const P = wcSeries(o), yearly = P.length > 1 && P[P.length - 1].t - P[0].t > 12;
  return `<div class="wealth"><h2>📈 家族财富曲线 <small>${S.year > END_YEAR ? '2025 年底' : qName(S.year, S.q)}</small></h2>
    <div class="wc-ctl">
      <span class="grp"><small>范围</small>${chip('range', 'all', '全部')}${chip('range', 'gen', '这一代')}${chip('range', '10y', '最近 10 年')}</span>
      <span class="grp"><small>金额</small>${chip('unit', 'real', '按 2025 年物价')}${chip('unit', 'nom', '当年的美元')}</span>
      <span class="grp"><small>刻度</small>${chip('scale', 'log', '对数')}${chip('scale', 'lin', '普通')}</span>
      <span class="grp">${chip('table', WC.table ? 'x' : 'y', WC.table ? '📈 看图' : '📋 看表格')}</span>
    </div>
    ${wcSummary(o)}
    ${WC.table ? wcTable(o) : `<h3>净资产</h3>${wcLegend(false)}<div id="wc-line" class="wchart"></div>
    <p class="hint">${o.scale === 'log' ? '对数坐标：同样的高度代表同样的百分比涨跌（从 $1,000 涨到 $10,000，和从 $10 万涨到 $100 万一样高）。' : '普通坐标：越往后数字越大，早年的变化会被压得很扁；想看清百分比变化，换回对数坐标。'}灰色背景是几次大危机，竖线是交棒，图标是结婚 💍、买房 🏠、离婚 💔、追加保证金 📞、破产 ⚖️ 等大事。把鼠标放在图上（或点一下图再按左右方向键）可以逐季查看。</p>
    <h3>资产构成 <small>${yearly ? '每年年底' : '每季度末'}各类资产的占比（不扣负债）</small></h3>${wcCompLegend()}<div id="wc-bar" class="wchart"></div>`}
    <p class="hint">两条灰线怎么算：把你家每季"存下（或花掉）的钱"——工资结余、婚礼和生孩子的开销等——都假设同步买进（或卖出）股市指数（含分红），得到灰色虚线；同样的钱一直放现金、不投资，得到灰色点线。交棒时分给兄弟姐妹、离婚时分给前任的家产，按同样的比例从两条灰线里扣掉。对数坐标画不出零和负数：灰线跌到图的下限以下时会断开，数值看悬停提示或表格。蓝线高于虚线，说明你的投资选择（时机、配置、买房、黄金、借钱）比"全买指数"好；低于虚线，说明不如。老存档从这个版本开始才有这两条线。</p>
    <button class="btn primary" onclick="closeModal()">关闭</button></div>`;
}
function showWealth(){ openWide('wealth', wcModalHTML()); wcDrawModal(); }
function wcDrawModal(){ if (!WC.table){ wcLine('wc-line', { h:300 }); wcBars('wc-bar', { h:190 }); } }
function wcSet(k, v){
  if (k === 'table') WC.table = v === 'y'; else WC[k] = v;
  reopen(() => openModal(wcModalHTML(), 'wide', 'wealth')); wcDrawModal();
}
// 窗口大小变了：重画还在页面上的图
let WC_RT = 0;
if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('resize', () => {
  clearTimeout(WC_RT);
  WC_RT = setTimeout(() => { for (const id in WCS) if (document.getElementById(id)) WCS[id].redraw(); }, 150);
});
