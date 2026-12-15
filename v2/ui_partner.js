// ═════════ 💭 你对伴侣的满意度 · 💬 和 ta 谈谈（界面，放在"🏠 家庭"里补偿的下面） ═════════
function mySatSec(sp){
  const t = mySatTarget(), i = t.info, ta = taOf(sp.gender), v = Math.round(sp.mySat ?? t.v), Y = S.year;
  const why = {
    '分担': i.me != null ? `你每周约 ${Math.round(i.me)} 小时，${ta}约 ${Math.round(i.so)} 小时（上班通勤 + 家务 + 带孩子 + 管钱）` : '',
    '收入': `${ta}现在每年挣 ${money(i.act)}，全职能挣约 ${money(i.pot)}${i.pot > 0 ? `（拿到 ${pc(Math.min(1, i.act / i.pot))}）` : ''}；家里${i.strain >= 0.7 ? '钱很紧' : i.strain >= 0.3 ? '钱有点紧' : '钱够用'}`
      + (i.kidsWhy ? `；${ta}在带 6 岁以下的孩子，你能体谅` : '') + (i.unemp ? `；${ta}正在失业找工作，不全怪${ta}` : ''),
    'ta 的态度': `${ta}对你的满意度 ${Math.round(sp.sat)}：${ta}不满意就会挑剔、吵架`,
    '沟通': `${ta}的沟通能力 ${Math.round(sp.comm || 50)}（50 = 中等）`,
  };
  const rows = t.parts.map(([n, x]) => `<tr><td>${n.replace(/^ta /, ta)}<br><small>${why[n] || ''}</small></td><td class="${x >= 0 ? 'pos' : 'neg'}">${x > 0 ? '+' : ''}${x.toFixed(1)}</td></tr>`).join('');
  let h = `<h3>💭 你对${esc(sp.name)}的满意度 <b class="${v >= 60 ? 'pos' : v < 40 ? 'neg' : ''}">${v}</b> <small>（目标 ${Math.round(t.v)}，每季向目标靠拢）</small></h3>
    <table class="tbl"><tr><td>基础</td><td>62</td></tr>${rows}<tr class="sum"><td>目标</td><td>${Math.round(t.v)}</td></tr></table>`;
  const talked = sp.talkQ === nowQ(), opts = [];
  if (sp.work !== 'full' && !(sp.unempQ > 0)) opts.push(['work', `希望${ta}全职工作`, talkOdds('work', sp)]);
  if (sp.work === 'full' && !(sp.unempQ > 0) && sp.occ && OCC[sp.occ.key]) opts.push(['raise', `希望${ta}争取加薪、升职`, talkOdds('raise', sp)]);
  if (opts.length) h += `<div class="opt-row">${opts.map(([k, n, p]) => `<button class="btn small"${talked ? ' disabled' : ''} onclick="doTalk('${k}')">💬 ${n}（成功率约 ${Math.round(p * 100)}% · ⚡${ECOST.family}）</button>`).join('')}</div>`;
  h += `<p class="hint">💬 一季只能谈一次${talked ? '（这一季已经谈过了）' : ''}；谈不成，${ta}会觉得被逼（${ta}的满意度 −3）。`
    + (sp.gender === 'F' ? `${Y} 年约 ${Math.round(tbl(MW_LFP, Y) * 100)}% 的已婚女性外出工作；${ATT_NAME[sp.att].slice(0, 2)}观念、家里有 6 岁以下的孩子，越难说动。` : `在家的丈夫大多自己也想出去工作，传统观念的更想。`)
    + '加薪、升职的成功率看' + ta + '的表现、沟通能力和失业率（游戏估计）。'
    + (Y >= 2016 ? '社会学家基利沃尔德（Killewald）2016 年的研究：1975 年以后结婚的夫妻，丈夫没有全职工作时离婚风险明显更高；妻子工作不工作、谁挣得多，影响不大。' : '')
    + `你对${ta}不满意会影响心情（和${ta}对你的满意度一起算）；实在过不下去，也可以离婚。</p>`;
  return h;
}
function doTalk(k){ famDo(talkSpouse(k)); }
