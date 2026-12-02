"""重新生成 README 里的截图和动图（截图即代码）。

用法（在仓库根目录）：
  python3 docs/assets/capture.py                 # 默认用 PATH 上的 python3.12 起服务
  python3 docs/assets/capture.py --python /path/to/python3.12

需要：跑这个脚本的 Python 装了 playwright（pip install playwright && playwright install chromium）和 Pillow；
起服务用 Python 3.12+；做动图要 ffmpeg。脚本会先 build，再在临时目录起一个空库的服务（不碰你的 data/），
用自动生成的初始密码登录、建一个展示码并发布，截完就停掉服务、删掉临时目录。
"""
import argparse, json, os, re, shutil, socket, subprocess, sys, tempfile, time, urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'docs' / 'assets'


def free_port():
    s = socket.socket(); s.bind(('127.0.0.1', 0)); port = s.getsockname()[1]; s.close(); return port


def wait_up(url, sec=30):
    for _ in range(sec * 4):
        try:
            return json.load(urllib.request.urlopen(url, timeout=1))
        except Exception:
            time.sleep(.25)
    raise SystemExit('服务没起来：' + url)


def save(png_bytes_or_path, name, size=None):
    im = Image.open(png_bytes_or_path) if isinstance(png_bytes_or_path, (str, Path)) else Image.open(__import__('io').BytesIO(png_bytes_or_path))
    im = im.convert('RGB')
    if size:
        im.thumbnail(size, Image.LANCZOS)
    im.quantize(256, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).save(OUT / name, optimize=True)   # 界面截图 256 色够用，文件小三四倍
    print(f'  {name}  {im.size[0]}×{im.size[1]}  {(OUT / name).stat().st_size // 1024} KB')


def side_by_side(shots, name, gap=36, pad=48, bg=(236, 232, 223)):
    ims = [Image.open(__import__('io').BytesIO(b)).convert('RGB') for b in shots]
    h = max(i.height for i in ims); w = sum(i.width for i in ims) + gap * (len(ims) - 1) + pad * 2
    c = Image.new('RGB', (w, h + pad * 2), bg); x = pad
    for i in ims:
        c.paste(i, (x, pad)); x += i.width + gap
    c.thumbnail((1600, 1600), Image.LANCZOS); c.quantize(256, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).save(OUT / name, optimize=True)
    print(f'  {name}  {c.size[0]}×{c.size[1]}  {(OUT / name).stat().st_size // 1024} KB')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--python', default=shutil.which('python3.12') or sys.executable, help='起服务用的 Python（3.12+）')
    ap.add_argument('--no-gif', action='store_true')
    a = ap.parse_args()
    OUT.mkdir(parents=True, exist_ok=True)
    subprocess.run([sys.executable, str(ROOT / 'build.py')], check=True, cwd=ROOT)
    tmp = Path(tempfile.mkdtemp(prefix='proto-collab-shots-'))
    port = free_port(); base = f'http://127.0.0.1:{port}'
    srv = subprocess.Popen([a.python, str(ROOT / 'server' / 'app.py')], cwd=ROOT, env=dict(os.environ, DATA_DIR=str(tmp), PORT=str(port)),
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        wait_up(base + '/healthz')
        init = re.search(r'（admin）：(\S+)', (tmp / 'initial_passwords.txt').read_text(encoding='utf-8')).group(1)
        pw = 'shots-' + os.urandom(6).hex()
        with sync_playwright() as p:
            b = p.chromium.launch()
            ctx = b.new_context(viewport={'width': 1440, 'height': 900}, device_scale_factor=2)
            ctx.request.post(base + '/api/login', data={'username': 'admin', 'password': init})
            ctx.request.post(base + '/api/password', data={'old': init, 'new': pw})
            pg = ctx.new_page(); pg.goto(base + '/?p=1'); pg.wait_for_timeout(3500)
            # 1. MVP 原型：切到「18:10 叫车」场景，等推送卡弹出来
            fp = pg.frame_locator('#fP'); fp.locator('#scenes .sc[data-s="ride"]').click(); pg.wait_for_timeout(2600)
            save(pg.screenshot(), 'shot-prototype.png', (1600, 1000))
            # 2. 产品画布
            pg.click('#tabs [data-t="canvas"]'); pg.wait_for_timeout(3000)
            save(pg.screenshot(), 'shot-canvas.png', (1600, 1000))
            # 3. 项目：先建两个任务，免得看板是空的
            for title, pri, st in (('画「车在路上」首页卡', 'P0', 'doing'), ('核对滴滴估价的有效期', 'P1', 'todo'), ('展示码台卡打样', 'P1', 'todo')):
                ctx.request.post(base + '/api/tasks', data={'title': title, 'priority': pri, 'status': st}, headers={'X-Backclip-Product': '1'})
            pg.click('#tabs [data-t="pm"]'); pg.wait_for_timeout(2000)
            save(pg.screenshot(), 'shot-project.png', (1600, 1000))
            # 4. 展示码：新建 → 生成 → 发布
            pg.click('#scBtn'); pg.wait_for_timeout(1500); pg.fill('#scNfName', '展示架 · 示例'); pg.click('#scNfGo'); pg.wait_for_timeout(1500)
            pg.click('#scGo'); pg.wait_for_timeout(3800)   # 等「发布好了」的提示条消失
            url = pg.locator('#scM .url').inner_text().strip()
            save(pg.screenshot(), 'shot-showcase.png', (1600, 1000))
            # 5. 访客用手机扫码后看到的（不登录）：封面、认识按键、一节功能
            m = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
            mp = m.new_page(); mp.goto(url); mp.wait_for_timeout(1500)
            shots = [mp.screenshot()]
            for sel in ('#sv-keys', '#sv-ride .fv'):
                mp.evaluate(f"document.querySelector('{sel}').scrollIntoView({{block: 'start'}}); window.scrollBy(0, -60)"); mp.wait_for_timeout(1800); shots.append(mp.screenshot())
            side_by_side(shots, 'shot-visitor.png')
            # 6. 改版对照（单文件，不用服务器）
            cp = ctx.new_page(); cp.goto((ROOT / 'mvp30' / '对照' / 'PISEN_Next_MVP_改版对照.html').as_uri()); cp.wait_for_timeout(2000)
            cp.evaluate('__cmp.show(0)'); cp.wait_for_timeout(1500)
            for _ in range(100):
                if not cp.evaluate('__cmp.busy'): break
                cp.wait_for_timeout(100)
            cp.wait_for_timeout(800); save(cp.screenshot(), 'shot-compare.png', (1600, 1000))
            # 动图：双端原型的自动演示（开机 → 配对 → 绑好）
            if not a.no_gif and shutil.which('ffmpeg'):
                vd = tmp / 'video'
                vc = b.new_context(viewport={'width': 1600, 'height': 900}, record_video_dir=str(vd), record_video_size={'width': 1600, 'height': 900})
                vp = vc.new_page(); vp.goto((ROOT / 'mvp30' / 'PISEN_Next_MVP原型.html').as_uri()); vp.wait_for_timeout(1500)
                vp.click('#dPlay'); vp.wait_for_timeout(26000); vc.close()   # 开机 → iPhone 添加设备 → 配对码 → 允许通知
                webm = next(vd.glob('*.webm'))
                pal = tmp / 'pal.png'; vf = 'trim=start=1.8:end=25.8,setpts=PTS-STARTPTS,fps=6,scale=960:-1:flags=lanczos'
                subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(webm), '-vf', vf + ',palettegen=max_colors=128:stats_mode=diff', str(pal)], check=True)
                subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(webm), '-i', str(pal), '-lavfi', vf + ' [x]; [x][1:v] paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle',
                                '-loop', '0', str(OUT / 'demo.gif')], check=True)
                print(f"  demo.gif  {(OUT / 'demo.gif').stat().st_size // 1024} KB")
            b.close()
    finally:
        srv.terminate(); srv.wait(timeout=10); shutil.rmtree(tmp, ignore_errors=True)


if __name__ == '__main__':
    main()
