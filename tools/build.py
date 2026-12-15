# 把 html + css + js 合成一个可以双击打开的独立文件
# 用法：python3 tools/build.py              → 同时生成 美国百年.html（经典版）和 美国百年v2.html（季度版）
#       python3 tools/build.py 源.html 输出.html
import re, os, sys

def build(src, out):
    base = os.path.dirname(os.path.abspath(src))
    html = open(src, encoding='utf8').read()
    def css(m):
        path = os.path.normpath(os.path.join(base, m.group(1)))
        return '<style>\n' + open(path, encoding='utf8').read() + '\n</style>'
    def js(m):
        path = os.path.normpath(os.path.join(base, m.group(1)))
        return '<script>\n' + open(path, encoding='utf8').read().replace('</script', '<\\/script') + '\n</script>'
    html = re.sub(r'<link rel="stylesheet" href="([^"?]+)(?:\?[^"]*)?">', css, html)
    html = re.sub(r'<script src="([^"?]+)(?:\?[^"]*)?"></script>', js, html)
    if os.path.exists(out) and open(out, encoding='utf8').read() == html:
        print('unchanged', out); return
    open(out, 'w', encoding='utf8').write(html)
    print('built', out, len(html), 'chars')

if len(sys.argv) > 2:
    build(sys.argv[1], sys.argv[2])
else:
    build('index.html', '美国百年.html')
    build('v2/index.html', '美国百年v2.html')
