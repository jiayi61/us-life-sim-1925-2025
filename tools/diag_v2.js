// 诊断：各年代的求职概率、入学概率、股市复利
const fs = require('fs'), vm = require('vm'), path = require('path');
const root = path.join(__dirname, '..');
const V = process.env.V2DIR || 'v2';   // 开发副本：V2DIR=v2next
const opt = f => fs.existsSync(path.join(root, V, f)) ? [V + '/' + f] : [];
const files = ['data.js', 'events.js', 'events2.js', V + '/qdata.js', V + '/model.js', V + '/events_v2.js', V + '/engine.js', ...opt('family.js')];
const code = files.map(f => fs.readFileSync(path.join(root, f), 'utf8')).join('\n;\n') + `
;globalThis.__api = { get S(){ return S; }, set S(v){ S = v; }, startGame, jobOdds, admitOdds, OCC, QM, qi, unempQ, jobFinding, occWage, D, hasCred, targetLevel, jobScore, femaleInJob };`;
const ctx = { console, Math, JSON, Object, Array, Number, String, Set, Map };
vm.createContext(ctx); vm.runInContext(code, ctx);
const A = ctx.__api;

// 股市复利
let f = 1, c = 1; for (let y = 1925; y <= 2025; y++) for (let q = 1; q <= 4; q++){ const m = A.QM(y, q); f *= 1 + m.stk / 100; c *= 1 + m.cpi / 100; }
let fa = 1; for (let y = 1925; y <= 2025; y++) fa *= 1 + A.D[y].sp / 100;
console.log('stocks quarterly x', Math.round(f), 'annual-table x', Math.round(fa), 'cpi x', c.toFixed(1), 'real x', Math.round(f / c));

// 典型求职者
A.startGame({ gender:'M', bg:'mid', name:'t', innate:{ math:55, looks:50, body:55 } });
const S = A.S;
function prof(kind){
  S.a = { math:55, comm:55, create:50, lead:50, fin:40, health:60, mood:60, looks:50, net:45, rep:50 };
  S.sk = { trade:0, farm:0, office:0, teach:0, med:0, finance:0, eng:0, code:0, law:0 };
  S.exp = {}; S.creds = ['hs']; S.edu = 1; S.married = false; S.flags = {};
  if (kind === 'hs') { S.sk.trade = 20; }
  if (kind === 'eng') { S.creds.push('ba', 'ba:eng'); S.edu = 3; S.sk.eng = 42; S.a.math = 63; }
  if (kind === 'clerk') { S.creds.push('biz'); S.edu = 2; S.sk.office = 28; }
  if (kind === 'vet') { S.sk.trade = 70; S.exp.trade = 60; }
}
const years = [[1925,1],[1929,3],[1933,1],[1937,4],[1943,2],[1946,1],[1955,2],[1969,2],[1971,1],[1982,4],[2000,1],[2002,3],[2009,4],[2020,2],[2023,3]];
for (const [kind, jobs] of [['hs', ['worker','sales','farmhand']], ['clerk', ['clerk','banker']], ['eng', ['engineer','coder','finance']], ['vet', ['worker']]]){
  for (const g of ['M', 'F']){
    S.gender = g; prof(kind);
    for (const job of jobs){
      const row = years.map(([y, q]) => { S.year = y; S.q = q; const o = A.jobOdds(S, job, y, q); return `${y}:${Math.round(o.p * 100)}`; });
      console.log(kind, g, job.padEnd(9), row.join(' '));
    }
  }
}
// 工资
S.gender = 'M'; prof('eng'); S.year = 1960;
for (const k of Object.keys(A.OCC)) console.log(k.padEnd(10), [1925, 1950, 1980, 2020].map(y => Math.round(A.occWage(S, k, 0, y, 1))).join(' / '), ' avg', [1925, 1950, 1980, 2020].map(y => Math.round(A.D[y].wage)).join(' / '));
