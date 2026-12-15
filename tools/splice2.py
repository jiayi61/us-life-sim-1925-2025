p = 'game.js'
s = open(p, encoding='utf8').read()

def rep(a, b):
    global s
    assert a in s, a[:70]
    s = s.replace(a, b, 1)

# 结局整段替换
a = s.index('// ═════════ 结局 ═════════')
b = s.index('// ═════════ 交易 ═════════')
s = s[:a] + open('tools/end_part.js', encoding='utf8').read() + '\n' + s[b:]

# 换工作只列当年存在的职业
rep("${Object.entries(JOBS).filter(([k])=>k!==S.job).map(([k,j])=>`",
    "${jobsAvailable(S.year).filter(([k])=>k!==S.job).map(([k,j])=>`")
# 开始页：第一代只能选 1925 年就有的职业
rep("<div class=\"jobs\">${Object.entries(JOBS).map(([k,j])=>`",
    "<div class=\"jobs\">${jobsAvailable(START_YEAR).map(([k,j])=>`")
rep("<h1>美国百年 · 第一章</h1>", "<h1>美国百年</h1>")
rep("<h2 class=\"sub\">1925–1950：泡沫、萧条与战争</h2>",
    "<h2 class=\"sub\">1925–2025：一个家族、三代人、一百年的经济史</h2>")
rep("<p>你是一个生于 1900 年的普通美国人。接下来 25 年，你要靠自己的选择，熬过美国历史上最剧烈的经济风暴。每个事件背后都有一个\"为什么\"。</p>",
    "<p>你是一个生于 1900 年的普通美国人。从咆哮的二十年代开始，你和你的子孙要经历大萧条、二战、滞胀、互联网泡沫、金融危机和疫情。1965 年和 1995 年，家产会传给下一代。每个事件背后都有一个\"为什么\"。</p>")
# 顶栏显示第几代
rep("<div class=\"pill\">🎂 ${S.year>END_YEAR?S.age-1:S.age} 岁</div>",
    "<div class=\"pill\">${GENS[S.gen||0].label} · 🎂 ${S.year>END_YEAR?S.age-1:S.age} 岁</div>")
# 旧存档缺字段时补上
rep("if ($('#cont')) $('#cont').onclick = ()=>{ S = saved;",
    "if ($('#cont')) $('#cont').onclick = ()=>{ S = Object.assign(newState(saved.job), saved);")
open(p, 'w', encoding='utf8').write(s)
print('ok')
