# 单套房 → 多套房产（一套自住 + 任意多套出租）
p = 'game.js'
s = open(p, encoding='utf8').read()

def rep(a, b):
    global s
    assert a in s, 'NOT FOUND: ' + a[:80]
    s = s.replace(a, b, 1)

# ── 状态与工具函数
rep("house:null, mortgage:null, debt:0,", "props:[], house:null, mortgage:null, debt:0,")
rep("""function houseVal(){ return S.house ? S.house.value : 0; }
function mortBal(){ return S.mortgage ? S.mortgage.bal : 0; }""",
r"""// 房产列表：{ kind:'home'|'rent', value, bought, mort:{bal,rate,type,years}|null }
function migrateProps(){
  S.props = S.props || [];
  if (S.house){ S.props.push({ kind:'home', value:S.house.value, bought:S.house.bought, mort:S.mortgage||null }); S.house=null; S.mortgage=null; }
}
function houseVal(){ return (S.props||[]).reduce((a,p)=>a+p.value, 0); }
function mortBal(){ return (S.props||[]).reduce((a,p)=>a+(p.mort?p.mort.bal:0), 0); }
function hasHome(){ return (S.props||[]).some(p=>p.kind==='home'); }
function rentals(){ return (S.props||[]).filter(p=>p.kind==='rent'); }""")

# ── 支出：自住省房租；每套房分别还贷；出租房收租
rep("* (S.house?0.8:1);", "* (hasHome()?0.8:1);")
rep("""  const upkeep = houseVal()*0.01;
  let mortPay = 0;
  if (S.mortgage){
    const m = S.mortgage, interest = m.bal*m.rate;
    if (m.type==='amort'){ mortPay = Math.min(annuity(m.bal,m.rate,m.years), m.bal+interest); m.bal = m.bal + interest - mortPay; m.years--; if (m.bal<1) S.mortgage=null; }
    else mortPay = interest;
  }""",
r"""  let upkeep = 0, mortPay = 0, rentIn = 0, rentCost = 0;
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
  if (rentals().length && Y>=1943 && Y<=1946) notes.push('📋 战时房租管制：租金被冻结，房价却在涨，房东的回报率被压低了。');""")
rep("const net = wage + spouse - tax - living - upkeep - mortPay - marginInt;",
    "const net = wage + spouse + rentIn - tax - living - upkeep - rentCost - mortPay - marginInt;")

# ── 房价变动、气球贷危机、HOLC 再融资（逐套处理）
rep("""  if (S.house) S.house.value *= 1 + d.house/100;
  // 气球贷危机
  if (S.mortgage && S.mortgage.type==='balloon' && Y>=1930 && Y<=1933 && Math.random()<0.35){
    const due = S.mortgage.bal;
    if (S.cash + S.savings >= due){ payFrom(S,due); S.mortgage=null; notes.push(`🏠 银行拒绝为你的房贷续期，要求一次还清 ${money(due)}。你咬牙还上了。`); }
    else {
      const sale = S.house.value*0.8; S.cash += sale - due; S.house=null; S.mortgage=null;
      notes.push(`🏠 银行拒绝为你的气球贷续期，你还不上 ${money(due)}，房子被收回拍卖（按市价 8 折）。`);
    }
    lessons.push('房贷制度与郊区化');
  }
  if (S.mortgage && S.mortgage.type==='balloon' && Y===1934){
    S.mortgage.type='amort'; S.mortgage.rate=0.05; S.mortgage.years=15;
    notes.push('🏠 新政的"房主贷款公司"（HOLC）把你的气球贷换成了 15 年分期贷款，利率 5%。');
  }""",
r"""  S.props.forEach(p=> p.value *= 1 + d.house/100);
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
  });""")

# ── 年度报告
rep("return { Y, d, wage, spouse, tax, living, upkeep, mortPay,",
    "return { Y, d, wage, spouse, rentIn, rentCost, tax, living, upkeep, mortPay,")
rep("""        ${r.upkeep?`<tr><td>房屋维护</td>""",
r"""        ${r.rentIn?`<tr><td>房租收入</td><td class="pos">+${money(r.rentIn)}</td></tr>`:''}
        ${r.rentCost?`<tr><td>出租房税费维修</td><td class="neg">-${money(r.rentCost)}</td></tr>`:''}
        ${r.upkeep?`<tr><td>房屋维护</td>""")

# ── 买卖
rep("""function buyHouse(mode){
  const price = housePriceNow(), Y=S.year;
  const down = mode==='cash' ? price : price*downRatio(Y);
  if (S.cash < down) return toast(`现金不够，需要 ${money(down)}`);
  S.cash -= down;
  S.house = { value:price, bought:Y };
  if (mode==='loan'){ const t = mortgageTerms(Y); S.mortgage = { bal:price-down, rate:t.rate, type:t.type, years:t.years }; }
  toast('🏡 你买下了自己的房子！'); render();
}
function sellHouse(){
  const v = S.house.value*0.95 - mortBal();
  S.cash += v; S.house=null; S.mortgage=null; toast(`卖房到手 ${money(v)}（扣 5% 中介费）`); render();
}""",
r"""function buyHouse(kind, mode){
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
}""")

# ── 人生面板
rep("${S.house?' · 🏡 有房':' · 租房'}",
    "${hasHome()?' · 🏡 有房':' · 租房'}${rentals().length?` · 🏘️ 房东（${rentals().length} 套）`:''}")

# ── 资产面板：房产区
a = s.index("""    <div class="asset">
      <div class="a-name">🏡 房产</div>""")
b = s.index("""    ${S.debt>0?`<div class="asset"><div class="a-name neg">💸 欠债</div>""")
s = s[:a] + r"""    <div class="asset props">
      <div class="a-name">🏘️ 房地产</div><div class="a-val">${money(houseVal()-mortBal())}<br><small>房产 ${money(houseVal())} − 房贷 ${money(mortBal())}</small></div>
      ${S.props.map((p,i)=>`<div class="prop">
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
""" + s[b:]

# ── 每年开始和读档时把旧格式迁移过来
rep("function startYear(){", "function startYear(){\n  migrateProps();")
open(p, 'w', encoding='utf8').write(s)

# ── 数据：租金回报率、投资房首付
p = 'data.js'
d = open(p, encoding='utf8').read()
d += r"""
// 毛租金回报率（年租金 ÷ 房价，%）。房价涨得比租金快时，回报率就下降（如 2006 年）
const RENT_Y = [[1925,10],[1932,9],[1940,9.5],[1946,7.5],[1950,9],[1960,8.5],[1970,8],[1980,7.5],[1990,7],[2000,6.5],[2006,4.5],[2009,6.5],[2012,7.5],[2020,6],[2022,5],[2025,5.2]];
function rentYield(y){ return interp(RENT_Y, y) - ((y>=1943 && y<=1946) ? 1.5 : 0); }   // 战时房租管制
// 投资房首付通常更高；次贷年代几乎没门槛
function downRatioInvest(y){ return y<1935 ? 0.5 : (y>=2003 && y<=2007) ? 0.1 : 0.25; }
"""
open(p, 'w', encoding='utf8').write(d)

p = 'style.css'
c = open(p, encoding='utf8').read()
c += """
.prop{ grid-column:1 / -1; display:flex; flex-wrap:wrap; gap:8px; align-items:center; justify-content:space-between; background:#fffbe6; border:2px solid var(--ink); border-radius:10px; padding:6px 10px; font-weight:700; }
"""
open(p, 'w', encoding='utf8').write(c)
print('ok')
