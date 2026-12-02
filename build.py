"""把平台拼成一个离线单文件 index.html：顶部「MVP 原型 / 产品画布 / 项目」三个标签，双击打开也能看（没有服务器时只有前两个）。

- 示例产品 PISEN Next MVP 的双端原型（mvp30/）和画布（canvas/）各在一个 iframe 里运行，由外壳转发消息：
  画布卡片「▶ 原型」→ 跳到原型场景；原型右栏「在画布里看」→ 跳到画布卡片。
- 屏幕样式在构建时收进 .os 下，避免和外壳的 .card / .cap / .fill 等类名互相覆盖。
- 同时生成 mvp30/PISEN_Next_MVP原型.html（原型单独一份）和 server/showcase/page.html（展示码的访客页模板）。
- 画布 AI 生成走本机代理 ai_proxy.py 或协作服务，密钥不进这个文件。
"""
import json
import re
from pathlib import Path

here = Path(__file__).parent
src, cvs = here / 'src', here / 'canvas'

def rd(p):
    return Path(p).read_text(encoding='utf-8')


def scope(css, pre='.os'):
    css = re.sub(r'/\*.*?\*/', '', css, flags=re.S)
    out, i, n = [], 0, len(css)
    while i < n:
        j = css.find('{', i)
        if j < 0:
            break
        sel = css[i:j].strip()
        depth, k = 1, j + 1
        while depth and k < n:
            depth += {'{': 1, '}': -1}.get(css[k], 0)
            k += 1
        body = css[j:k]
        if sel.startswith('@'):
            out.append(sel + body)
        else:
            out.append(','.join(x.strip() if x.strip().startswith(pre) or x.strip().startswith('#') else f'{pre} {x.strip()}' for x in sel.split(',')) + body)
        i = k
    return '\n'.join(out)


def iife(files, extra=''):
    return "<script>\n(() => {\n'use strict';\n" + '\n'.join(rd(f) for f in files) + extra + "\n})();\n</script>\n"


screen_css = scope(rd(src / 'screen.css') + '\n' + rd(src / 'v4.css'))
# 原型也带上 sanitize.js（清洗画布同步过来的屏）和 snap.js（版型:状态 ↔ 原型状态，画布改过的屏按它替换原型里的同一屏）
render_js = [src / f for f in ['data.js', 'engine.js', 'mascot.js', 'screens.js', 'flows.js', 'v4.js', 'snap.js']]
canvas_js = [src / 'sanitize.js'] + [cvs / f for f in ['shots.js', 'seed.js', 'core.js', 'interact.js', 'extras.js', 'sketch.js', 'ui.js', 'materials.js']]

# 产品画布：先跑一份只渲染屏幕的原型代码（window.BC），再跑画布
canvas = rd(cvs / 'head.html').replace('{{OS_CSS}}', screen_css) + rd(cvs / 'body.html') + iife(render_js) + iife(canvas_js) + '</body>\n</html>\n'
for name, html in [('canvas', canvas)]:
    assert '{{' not in html.replace('${{', ''), name

# PISEN Next MVP 双端原型（11-26）：kind = pisen-mvp 的产品在「原型」标签里放它，代替两键原型。
# 自己一个文档、自己一套样式（不进 .os 作用域）；小光沿用 src/mascot.js。单独打开也能跑：mvp/PISEN_Next_MVP原型.html
# 11-27 晚起：PISEN Next MVP 原型改成按 3.0 两键原型复刻（mvp30/，源码是 src/ 的副本 + next.js / phone.js 覆盖）；旧的 mvp/（首屏左右翻那版）仍单独出一份，不再进平台
m30 = here / 'mvp30'
m30_css = rd(m30 / 'page.css') + '\n' + scope(rd(m30 / 'screen.css') + '\n' + rd(m30 / 'v4.css') + '\n' + rd(m30 / 'next-os.css')) + '\n' + rd(m30 / 'next.css')
m30_js = [m30 / f for f in ['data.js', 'engine.js', 'mascot.js', 'screens.js', 'flows.js', 'v4.js', 'next.js', 'sanitize.js', 'snap.js', 'panel.js', 'next-panel.js', 'phone.js', 'boot.js']]
mvp30 = rd(m30 / 'shell.html').replace('{{CSS}}', m30_css).replace('{{JS}}', iife(m30_js))
assert '{{' not in mvp30.replace('${{', ''), 'mvp30'
m30_p = m30 / 'PISEN_Next_MVP原型.html'
if not m30_p.exists() or m30_p.read_text(encoding='utf-8') != mvp30:
    m30_p.write_text(mvp30, encoding='utf-8')
docs = json.dumps({'canvas': canvas, 'mvp': mvp30}, ensure_ascii=False).replace('</', '<\\/').replace('<!--', '<\\!--')
# 展示码（12-01）：平台里的面板（src/showcase.js）+ 访客扫码后看到的那一页（server/showcase/page.html，服务器往里填内容）。
# 内容库和访客页代码在 mvp30/展示/（content.js · visitor.js · visitor.css · shots/），原型那份单文件也是从它们拼的（mvp30/展示/make.py）
scd = m30 / '展示'
sc_shots = sorted(x.stem for x in (scd / 'shots').glob('*.webp'))
sc_data = {'vjs': rd(scd / 'visitor.js'), 'vcss': rd(scd / 'visitor.css'), 'keys': json.loads(rd(scd / 'shots' / 'keys.json')), 'shots': sc_shots,
           'protoKB': round(len(mvp30.encode()) / 1024)}
sc_js = ("<script>\n(() => {\n'use strict';\n" + rd(scd / 'content.js') + '\nconst SC = ' + json.dumps(sc_data, ensure_ascii=False).replace('<', '\\u003c')
         + ';\n' + rd(src / 'showcase.js') + '\n})();\n</script>\n')
sc_page = ('<!doctype html>\n<html lang="zh-CN">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'
           '<meta name="format-detection" content="telephone=no">\n<meta name="robots" content="noindex">\n<title>__TITLE__</title>\n'
           '<style>html,body{margin:0;background:#F3F0E8}</style>\n<style>' + rd(scd / 'visitor.css') + '</style>\n</head>\n<body>\n<div id="root"></div>\n'
           '<script>\n' + rd(scd / 'content.js') + '\nconst KEYS = ' + json.dumps(sc_data['keys']) + ';\nconst SHOTS = ' + json.dumps(sc_shots) + ';\n</script>\n'
           '<script>\n' + rd(scd / 'visitor.js') + '\n</script>\n'
           '<script>\n(() => {\n  const BOOT = __BOOT__, IMG = {};   // 服务器填：这个码发布的那一版内容、画面和原型的地址\n'
           "  SHOTS.forEach(n => { IMG[n] = BOOT.assets + n + '.webp'; });\n"
           '  for (const [k, e] of Object.entries(BOOT.cfg.edits || {})) if (LIB[k]) Object.assign(LIB[k], e);\n'
           "  SV.render(document.getElementById('root'), BOOT.cfg, { IMG, KEYS, LIB, TRUST, LIVE, protoUrl: BOOT.proto, protoKB: BOOT.protoKB });\n"
           '})();\n</script>\n</body>\n</html>\n')
assert sc_page.count('__BOOT__') == 1 and sc_page.count('__TITLE__') == 1, '访客页模板的占位重复了'
sc_p = here / 'server' / 'showcase' / 'page.html'
sc_p.parent.mkdir(exist_ok=True)
if not sc_p.exists() or sc_p.read_text(encoding='utf-8') != sc_page:
    sc_p.write_text(sc_page, encoding='utf-8')
pack = (rd(src / 'pack.html').replace('{{DOCS}}', docs).replace('{{COLLAB_CSS}}', rd(src / 'collab.css') + rd(src / 'pm.css') + rd(src / 'showcase.css'))
        .replace('{{COLLAB_JS}}', iife([src / 'collab.js', src / 'pm.js']) + sc_js))
out = here / 'index.html'
out.write_text(pack, encoding='utf-8')
print(out.name, f'{len(pack.encode()) / 1024:.0f} KB（MVP 原型 {len(mvp30.encode()) / 1024:.0f} KB · 画布 {len(canvas.encode()) / 1024:.0f} KB）')
