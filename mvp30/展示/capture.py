"""从 PISEN Next MVP 原型里截展示页用的真实屏幕。
用法：python3 展示/capture.py   （在 mvp30/ 下跑；先 python3 ../build.py 生成原型）
输出：展示/shots/*.webp（背夹屏 480×600）和 dev_*.webp（整机）。"""
import sys, pathlib, io, re, tempfile, json
from playwright.sync_api import sync_playwright
from PIL import Image

HERE = pathlib.Path(__file__).resolve().parent
SRC = HERE.parent / 'PISEN_Next_MVP原型.html'
OUT = HERE / 'shots'; OUT.mkdir(exist_ok=True)
CSS = """body>:not(#pt):not(script):not(style),#left,#right,#stage>.klab,#hint,#posture,#stage>.tools,#chan,#chanT,#phCap{display:none!important}
:root{--s:1!important;--ps:1!important}#pt{display:block!important;padding:40px!important}#stage{gap:0!important}#devRow{gap:60px!important;flex-wrap:nowrap!important;align-items:flex-start!important}
html,body,#pt,#stage,#devRow,#devWrap{background:transparent!important}*{transition-duration:0s!important}"""

# 每条：名字，[(动作, 参数), …]；动作 shot = 截屏幕，dev = 截整机
STEPS = {
  'home':  [('sc', 'home'), ('wait', 1500), ('shot', 'home'), ('dev', 'home')],
  'rec':   [('sc', 'rec'), ('wait', 1200), ('shot', 'rec0'), ('hold', ('L', 1700)), ('wait', 2600), ('shot', 'rec1'),
            ('hold', ('L', 120)), ('wait', 900), ('shot', 'rec2'), ('hold', ('L', 1600)), ('wait', 4200), ('shot', 'rec3')],
  'ding':  [('sc', 'ding'), ('wait', 1900), ('shot', 'ding0'), ('hold', ('L', 120)), ('wait', 1300), ('shot', 'ding1'), ('wait', 2600), ('shot', 'ding2')],
  'ride':  [('sc', 'ride'), ('wait', 1900), ('shot', 'ride0'), ('hold', ('L', 120)), ('wait', 1500), ('shot', 'ride1'),
            ('hold', ('L', 120)), ('wait', 1600), ('shot', 'ride2'), ('wait', 3000), ('shot', 'ride3')],
  'price': [('sc', 'price'), ('wait', 1900), ('shot', 'price0'), ('hold', ('L', 120)), ('wait', 1700), ('shot', 'price1'), ('hold', ('L', 120)), ('wait', 2600), ('shot', 'price2')],
  'badge': [('sc', 'badge'), ('wait', 1400), ('shot', 'badge0'), ('wait', 1600), ('shot', 'badge1'), ('wait', 2400), ('shot', 'badge2')],
  'ai':    [('sc', 'home'), ('wait', 1300), ('js', "document.querySelector('#aiPick') && (document.querySelector('#aiPick').value='ride')"),
            ('down', 'A'), ('wait', 1400), ('shot', 'ai0'), ('up', 'A'), ('wait', 1500), ('shot', 'ai1'), ('wait', 2500), ('shot', 'ai2')],
  'pair':  [('sc', 'pair'), ('wait', 1400), ('shot', 'pair0'), ('sc', 'pairGo'), ('wait', 4200), ('shot', 'pair1'), ('dev', 'pair1')],
  'out':   [('sc', 'out'), ('wait', 1500), ('dev', 'out')],
  'phone': [('sc', 'pairGo'), ('wait', 4200), ('ph', 'ph_pair'), ('sc', 'ride'), ('wait', 1900), ('hold', ('L', 120)), ('wait', 1500), ('hold', ('L', 120)), ('wait', 4600), ('ph', 'ph_ride')],
}

ANCHOR = 'setInterval(tick, 200);\nphSync();'
TMP = pathlib.Path(tempfile.gettempdir()) / 'pisen-showcase'
HOOKED = TMP / 'proto_hooked.html'

def hooked():
    html = SRC.read_text(encoding='utf-8')
    assert html.count(ANCHOR) == 1, '找不到挂钩子的位置'
    html = re.sub(r'<link[^>]+fonts\.(googleapis|gstatic)\.com[^>]*>', '', html)
    TMP.mkdir(exist_ok=True); HOOKED.write_text(html.replace(ANCHOR, ANCHOR + '\nwindow.__ev = s => eval(s);'), encoding='utf-8')

KEYS = {}

def run(names):
    hooked()
    with sync_playwright() as p:
        b = p.chromium.launch()
        for n in names:
            pg = b.new_page(viewport={'width': 1240, 'height': 1000}, device_scale_factor=1)
            errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.goto(HOOKED.as_uri()); pg.add_style_tag(content=CSS); pg.wait_for_timeout(900)
            for act, arg in STEPS[n]:
                if act == 'sc': pg.evaluate(f'__ev({repr("SC." + arg + "()")})')
                elif act == 'wait': pg.wait_for_timeout(arg)
                elif act == 'hold': pg.evaluate(f'__ev({repr("hold(" + repr(arg[0]) + "," + str(arg[1]) + ")")})'); pg.wait_for_timeout(arg[1] + 60)
                elif act == 'down': pg.evaluate(f'__ev({repr("kDown(" + repr(arg) + ")")})')
                elif act == 'up': pg.evaluate(f'__ev({repr("kUp(" + repr(arg) + ")")})')
                elif act == 'js': pg.evaluate('s => __ev(s)', arg)
                elif act in ('shot', 'dev', 'ph'):
                    if act == 'dev':   # 侧边键伸出机身外几像素，四周多留一点；顺便记下各键的位置给按键图用
                        r = pg.evaluate('''() => { const d = document.querySelector('#dev').getBoundingClientRect(), P = 16, o = {};
                          for (const id of ['kL','kR','kA','kVU','kVD','ledW','ledY','glass']) { const e = document.querySelector('#' + id); if (!e) continue; const q = e.getBoundingClientRect();
                            o[id] = [q.left - d.left + P, q.top - d.top + P, q.width, q.height].map(Math.round); }
                          return { clip: { x: d.left - P, y: d.top - P, width: d.width + 2 * P, height: d.height + 2 * P }, keys: o }; }''')
                        png = pg.screenshot(clip=r['clip'], omit_background=True)
                        KEYS[arg] = dict(r['keys'], size=[round(r['clip']['width']), round(r['clip']['height'])])
                    else:
                        png = pg.locator('#glass' if act == 'shot' else '#ip').screenshot()
                    im = Image.open(io.BytesIO(png)); im = im.convert('RGBA' if act == 'dev' else 'RGB')
                    name = 'dev_' + arg if act == 'dev' else arg
                    im.save(OUT / f'{name}.webp', 'WEBP', quality=78, method=6)
                    print(name, im.size, (OUT / f'{name}.webp').stat().st_size // 1024, 'KB')
            if errs: print('  页面报错', n, errs[:3])
            pg.close()
        b.close()
    if KEYS:
        f = OUT / 'keys.json'; old = json.loads(f.read_text()) if f.exists() else {}
        old.update(KEYS); f.write_text(json.dumps(old, ensure_ascii=False, indent=1))

if __name__ == '__main__':
    run(sys.argv[1:] or list(STEPS))
