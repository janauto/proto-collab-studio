"""生成 PISEN Next MVP 改版对照：两版单文件原型并排，左边列出每一处改动。

用法（在 mvp30/ 下）：python3 对照/make.py
  原来 = 对照/旧版_11-27.html（11-27 版，改文案和逻辑之前，留一份在这里）
  现在 = PISEN_Next_MVP原型.html（python3 ../build.py 生成）
两版都只在末尾加一个 __ev 钩子，让对照页能把两边切到同一个画面；每一条改动的脚本和说明在 stops.js。
"""
import base64, pathlib

HERE = pathlib.Path(__file__).resolve().parent
OLD, NEW = HERE / '旧版_11-27.html', HERE.parent / 'PISEN_Next_MVP原型.html'
ANCHOR = 'setInterval(tick, 200);\nphSync();'


def proto(path):
    html = path.read_text(encoding='utf-8')
    assert html.count(ANCHOR) == 1, f'{path.name}：找不到挂钩子的位置'
    return html.replace(ANCHOR, ANCHOR + '\nwindow.__ev = s => eval(s);')


out = (HERE / 'shell.html').read_text(encoding='utf-8')
out = out.replace('{{STOPS}}', (HERE / 'stops.js').read_text(encoding='utf-8'))
out = out.replace('{{OLD}}', '11-27 版（改文案和逻辑之前）').replace('{{NEW}}', '11-29 版（现在这版）')
out = out.replace('{{LABELS}}', '左边原来 11-27 版，右边现在 11-29 版')
out = out.replace('{{OLD_B64}}', base64.b64encode(proto(OLD).encode()).decode())
out = out.replace('{{NEW_B64}}', base64.b64encode(proto(NEW).encode()).decode())
assert '{{' not in out.replace('${{', '')
dst = HERE / 'PISEN_Next_MVP_改版对照.html'
dst.write_text(out, encoding='utf-8')
print(dst.name, f'{len(out) // 1024} KB')
