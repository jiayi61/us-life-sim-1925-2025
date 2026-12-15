# 把月度真实数据合成为季度数据，输出 v2/qdata.js
# 用法：python3 -I tools/make_qdata.py <F-F_Research_Data_Factors.csv> <cpi.csv> <unrate.csv> <输出 qdata.js>
#   股市：Ken French 数据库（CRSP 全市场，含分红），月度 Mkt-RF + RF
#   CPI：FRED CPIAUCNS（月度，1913 起）；失业率：FRED UNRATE（月度，1948 起）
import csv, sys

ff_path, cpi_path, un_path, out_path = sys.argv[1:5]
Y0, Y1 = 1925, 2025
N = (Y1 - Y0 + 1) * 4

def qidx(y, q):
    return (y - Y0) * 4 + (q - 1)

# —— 股市（月度）
mkt = {}
with open(ff_path, encoding='utf8', errors='replace') as f:
    for row in csv.reader(f):
        if len(row) >= 5 and row[0].strip().isdigit() and len(row[0].strip()) == 6:
            ym = int(row[0]); y, m = ym // 100, ym % 100
            if (y, m) in mkt:          # 文件后面还有年度表，只取第一次出现的月度值
                continue
            mkt[(y, m)] = (float(row[1]) + float(row[4]), float(row[4]))   # 总回报%，无风险利率%

stk = [None] * N; dd = [None] * N; rf = [None] * N
for y in range(Y0, Y1 + 1):
    for q in range(1, 5):
        ms = [(y, 3 * (q - 1) + k) for k in (1, 2, 3)]
        if not all(m in mkt for m in ms):
            continue
        cum, low, r = 1.0, 1.0, 1.0
        for m in ms:
            cum *= 1 + mkt[m][0] / 100
            low = min(low, cum)
            r *= 1 + mkt[m][1] / 100
        i = qidx(y, q)
        stk[i] = round((cum - 1) * 100, 2)
        dd[i] = round((low - 1) * 100, 2)
        rf[i] = round((r - 1) * 100, 3)

# —— CPI（季末对上季末）
def read_fred(path):
    out = {}
    with open(path, encoding='utf8', errors='replace') as f:
        rd = csv.reader(f); next(rd, None)
        for row in rd:
            if len(row) < 2:
                continue
            try:
                v = float(row[1])
            except ValueError:
                continue          # 缺失值（例如 2025 年 10 月政府停摆没有数据）
            y, m = int(row[0][:4]), int(row[0][5:7])
            out[(y, m)] = v
    return out

cpi = read_fred(cpi_path)
qcpi = [None] * N
for y in range(Y0, Y1 + 1):
    for q in range(1, 5):
        end = (y, 3 * q)
        prev = (y, 3 * q - 3) if q > 1 else (y - 1, 12)
        if end in cpi and prev in cpi:
            qcpi[qidx(y, q)] = round((cpi[end] / cpi[prev] - 1) * 100, 2)

# —— 失业率（季度平均）
un = read_fred(un_path)
qun = [None] * N
for y in range(1948, Y1 + 1):
    for q in range(1, 5):
        vals = [un[(y, 3 * (q - 1) + k)] for k in (1, 2, 3) if (y, 3 * (q - 1) + k) in un]
        if vals:
            qun[qidx(y, q)] = round(sum(vals) / len(vals), 2)

def js(arr):
    return '[' + ','.join('null' if v is None else repr(v) for v in arr) + ']'

missing = [i for i in range(N) if stk[i] is None]
with open(out_path, 'w', encoding='utf8') as f:
    f.write('// 季度数据：由 tools/make_qdata.py 根据真实月度数据自动生成，请勿手改\n')
    f.write('// 股市：Ken French 数据库（CRSP 全市场总回报，含分红），1926 年 7 月起；QSTK=季度回报%，QDD=季度内最低月末相对季初%，QRF=国库券季度回报%\n')
    f.write('// 通胀：FRED CPIAUCNS（季末 CPI 对上季末，%）；失业率：FRED UNRATE（季度平均，1948 年起）\n')
    f.write('// 下标 i = (年 - 1925) * 4 + (季度 - 1)；null 表示没有月度数据，由 model.js 用年度数据补齐\n')
    f.write('const QSTK = ' + js(stk) + ';\n')
    f.write('const QDD = ' + js(dd) + ';\n')
    f.write('const QRF = ' + js(rf) + ';\n')
    f.write('const QCPI = ' + js(qcpi) + ';\n')
    f.write('const QUN = ' + js(qun) + ';\n')
print('quarters', N, 'stock-missing', len(missing), 'cpi-missing', sum(v is None for v in qcpi),
      'un-missing', sum(v is None for v in qun))
for lab, y, q in [('1929Q4', 1929, 4), ('1933Q2', 1933, 2), ('1987Q4', 1987, 4), ('2020Q1', 2020, 1), ('2025Q4', 2025, 4)]:
    i = qidx(y, q)
    print(lab, stk[i], dd[i], rf[i], qcpi[i], qun[i])
