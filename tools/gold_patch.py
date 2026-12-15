# 黄金：1975 年以前不出现在资产面板，1975 年用事件卡正式介绍
p = 'game.js'
s = open(p, encoding='utf8').read()
lines = s.split('\n')
i = next(k for k, l in enumerate(lines) if l.strip().startswith("${goldLegal(Y) ? arow('gold'"))
assert 'goldLegal(Y) ? arow' in lines[i] and '私人持有黄金违法' in lines[i+1]
lines[i:i+2] = [
    "    ${Y>=1975 ? arow('gold', goldVal(), '买入','卖出', `${S.goldOz.toFixed(2)} 盎司 × $${fmt(goldPrice(Y))} · 没有利息 · 价格自由浮动，可能大涨也可能大跌`)",
    "      : S.goldOz>0 ? `<div class=\"asset\"><div class=\"a-name\">🪙 黄金</div><div class=\"a-val\">${S.goldOz.toFixed(1)} 盎司 ≈ ${money(goldVal())}</div><div class=\"rate\">${Y<=1932?'金本位：价格固定为 $20.67':'偷偷藏着（1933–1974 年私人持有违法）'}</div></div>` : ''}",
]
s = '\n'.join(lines)
a = "if (!goldLegal(Y)) return fail('1933–1974 年私人持有黄金违法');"
assert a in s
s = s.replace(a, "if (Y < 1975) return fail('1975 年起才能买卖黄金');")
open(p, 'w', encoding='utf8').write(s)

p = 'events2.js'
s = open(p, encoding='utf8').read()
old_text = "text:'从 1975 年 1 月 1 日起，美国人可以合法买卖和持有黄金了——这是 41 年来的第一次。金价已经从 $35 涨到了接近 $190。（资产面板里现在可以买黄金了。）',"
new_text = ("text:'从 1975 年 1 月 1 日起，美国人可以合法买卖和持有黄金了——这是 41 年来的第一次。"
            "过去半个世纪，黄金的价格一直由政府规定：1933 年以前是 $20.67，之后是 $35。"
            "1971 年美元和黄金脱钩后，金价开始自由浮动，现在已经接近 $190。"
            "🪙 资产面板里新增了「黄金」：它没有利息，价格每年随市场涨跌。',")
old_why = "why:'黄金不产生利息，它的价值来自\"对纸币的不信任\"。通胀越高、人们越不信任央行，黄金就越受欢迎。但黄金也可能多年不涨：1980 年到 2001 年，它的名义价格跌了一半以上。',"
new_why = ("why:'为什么以前金价不动？在金本位下，美元本身就是\"黄金兑换券\"，政府承诺按固定价格兑换，所以金价不会涨跌。"
           "现在美元成了纯粹的法定货币，黄金就变成了一种普通的投资品。"
           "黄金不产生利息，它的价值来自人们\"对纸币的不信任\"：通胀越高、越不信任央行，黄金就越受欢迎。"
           "但它也可能多年不涨：1980 年到 2001 年，它的名义价格跌了一半以上。',")
assert old_text in s and old_why in s
s = s.replace(old_text, new_text).replace(old_why, new_why)
open(p, 'w', encoding='utf8').write(s)
print('ok')
