import sys
p = 'game.js'
s = open(p, encoding='utf8').read()
a = s.index('function render(){')
b = s.index('// ═════════ 开始 ═════════')
new = open('tools/render_part.js', encoding='utf8').read()
s = s[:a] + new + s[b:]
open(p, 'w', encoding='utf8').write(s)
print('ok')
