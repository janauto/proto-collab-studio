"""生成「展示码」原型：平台里生成二维码的面板 + 访客扫码后看到的手机展示页，一个 HTML 文件。

用法（在 mvp30/ 下）：
  python3 展示/capture.py      # 原型改了才要重截画面（要 Playwright）
  python3 展示/make.py         # → 展示/PISEN_Next_MVP_展示码原型.html
手机上打开（或链接后加 #v）只显示访客那一页。
"""
import base64, json, pathlib, re, subprocess
import qrcode

HERE = pathlib.Path(__file__).resolve().parent
PROTO_F = HERE.parent / 'PISEN_Next_MVP原型.html'
QR_BASE = 'https://example.com/backclip/s/'   # 示例地址；部署后是 https://<你的服务器>/backclip/s/<展示码>
ANCHOR = 'setInterval(tick, 200);\nphSync();'

def js(v):  # 放进 <script> 里也安全：把 < 写成 \u003c
    return json.dumps(v, ensure_ascii=False).replace('<', '\\u003c').replace('\u2028', '\\u2028').replace('\u2029', '\\u2029')

def qr_matrix(text):
    q = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_M, border=0)
    q.add_data(text); q.make(fit=True)
    return [''.join('1' if c else '0' for c in row) for row in q.get_matrix()]

demo = (HERE / 'demo.js').read_text(encoding='utf-8')
content = (HERE / 'content.js').read_text(encoding='utf-8') + '\n' + demo
ids = re.findall(r"\{ id: '([A-Za-z0-9]+)'", demo) + re.findall(r"'([A-Za-z0-9]{6})'", demo.split('const POOL')[1])
img = {p.stem: 'data:image/webp;base64,' + base64.b64encode(p.read_bytes()).decode() for p in sorted((HERE / 'shots').glob('*.webp'))}
proto = PROTO_F.read_text(encoding='utf-8')
proto = re.sub(r'<link[^>]+fonts\.(googleapis|gstatic)\.com[^>]*>\s*', '', proto)   # 微信里连不上 Google Fonts，会卡住
assert proto.count(ANCHOR) == 1, '原型里找不到挂钩子的位置'
proto = proto.replace(ANCHOR, ANCHOR + '\nwindow.__ev = s => eval(s);')
rev = subprocess.run(['git', 'log', '-1', '--date=format:%m-%d', '--format=%ad · %h', '--', PROTO_F.name], cwd=PROTO_F.parent, capture_output=True, text=True).stdout.strip()
rev = rev or '（本地构建）'

out = (HERE / 'shell.html').read_text(encoding='utf-8')
for k, v in {'VCSS': (HERE / 'visitor.css').read_text(encoding='utf-8'), 'CONTENT': content, 'VJS': (HERE / 'visitor.js').read_text(encoding='utf-8'),
             'IMG': js(img), 'KEYS': (HERE / 'shots' / 'keys.json').read_text(encoding='utf-8'), 'QR': js({i: qr_matrix(QR_BASE + i) for i in ids}),
             'QR_BASE': js(QR_BASE), 'SHOT_FROM': js(f'PISEN Next MVP 原型 {rev}')}.items():
    assert '{{' + k + '}}' in out, k
    out = out.replace('{{' + k + '}}', v)
assert '{{' not in out.replace('${{', '').replace('{{PROTO}}', ''), '还有没填的占位'
out = out.replace('{{PROTO}}', js(proto))
dst = HERE / 'PISEN_Next_MVP_展示码原型.html'
dst.write_text(out, encoding='utf-8')
print(dst.name, f'{len(out.encode()) // 1024} KB', f'画面 {len(img)} 张 · 二维码 {len(ids)} 个 · 原型 {rev}')
