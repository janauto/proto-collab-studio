"""本机开发预览：改了 src/ 或 canvas/ 就自动重建，页面自己刷新。

    python3 dev_server.py            # http://127.0.0.1:5178
    python3 dev_server.py --port 6000

- 只监听 127.0.0.1，不对局域网开放。
- 打开页面或轮询 /__ver 时，若源文件比成品新就跑一次 build.py；构建失败直接在页面上显示报错。
- 刷新后回到原来的标签和原型场景（标签由外壳记在 localStorage，场景由这里的小脚本记在 sessionStorage）。
- 画布的 AI 生成照旧走本机代理 ai_proxy.sh（127.0.0.1:8787），这里不碰密钥。
"""
import argparse
import html
import subprocess
import sys
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

HERE = Path(__file__).parent
OUT = HERE / 'index.html'
def watched():   # 每次都重新列，新加的文件也算
    return [HERE / 'build.py', *(HERE / 'src').glob('*'), *(HERE / 'canvas').glob('*'),
            *(p for p in (HERE / 'mvp30').glob('*') if p.name != 'PISEN_Next_MVP原型.html'), *(HERE / 'mvp30' / '展示').glob('*.js'), *(HERE / 'mvp30' / '展示').glob('*.css')]


WATCH_EXT = {'.py', '.js', '.css', '.html'}
lock = threading.Lock()
state = {'stamp': 0.0, 'error': ''}

LIVE = """<script>
(() => {
  const K = 'backclip3.dev.scene';
  let ver = null;
  addEventListener('message', e => {
    const d = e.data || {}, f = window.__pack && window.__pack.F;
    if (!f) return;
    if (d.bc === 'sceneNow' && e.source === f.proto.contentWindow) { try { sessionStorage.setItem(K, d.id); } catch (err) {} }
    if (d.bc === 'ready' && e.source === f.proto.contentWindow) {
      let id = null; try { id = sessionStorage.getItem(K); } catch (err) {}
      if (id) f.proto.contentWindow.postMessage({ bc: 'scene', id }, '*');
    }
  });
  async function poll() {
    try {
      const v = await (await fetch('/__ver', { cache: 'no-store' })).text();
      if (ver !== null && v !== ver) return location.reload();
      ver = v;
    } catch (err) {}
    setTimeout(poll, 1000);
  }
  poll();
})();
</script>
"""


def src_stamp():
    return max((p.stat().st_mtime for p in watched() if p.is_file() and p.suffix in WATCH_EXT), default=0.0)


def ensure_built():
    """源文件有变动就重建；返回当前版本号（源文件最新修改时间 + 是否出错）。"""
    with lock:
        stamp = src_stamp()
        if stamp != state['stamp'] or not OUT.exists():
            r = subprocess.run([sys.executable, str(HERE / 'build.py')], cwd=HERE, capture_output=True, text=True)
            state['stamp'] = stamp
            state['error'] = '' if r.returncode == 0 else (r.stdout + r.stderr)[-6000:]
            print(('构建失败' if state['error'] else '已重建 ' + r.stdout.strip()), flush=True)
        return f"{state['stamp']}:{bool(state['error'])}"


class H(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def send(self, code, body, ctype='text/html; charset=utf-8'):
        b = body.encode('utf-8')
        self.send_response(code)
        self.send_header('Content-Type', ctype)
        self.send_header('Content-Length', str(len(b)))
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        self.wfile.write(b)

    def do_GET(self):
        path = self.path.split('?')[0]
        if path == '/__ver':
            return self.send(200, ensure_built(), 'text/plain; charset=utf-8')
        if path not in ('/', '/index.html'):
            return self.send(404, 'not found', 'text/plain; charset=utf-8')
        ensure_built()
        if state['error']:
            page = ('<!doctype html><meta charset="utf-8"><title>构建失败</title>'
                    '<body style="font:13px/1.5 ui-monospace,monospace;background:#1b1b1f;color:#f5d0c5;padding:20px">'
                    '<h3 style="color:#ff5b3a">build.py 构建失败 · 改好后自动刷新</h3><pre style="white-space:pre-wrap">'
                    + html.escape(state['error']) + '</pre>' + LIVE + '</body>')
            return self.send(200, page)
        page = OUT.read_text(encoding='utf-8')
        i = page.rfind('</body>')
        page = page[:i] + LIVE + page[i:] if i >= 0 else page + LIVE
        self.send(200, page)


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--port', type=int, default=5178)
    port = ap.parse_args().port
    ensure_built()
    print(f'开发预览：http://127.0.0.1:{port}（改 src/ 或 canvas/ 后自动重建并刷新）', flush=True)
    ThreadingHTTPServer(('127.0.0.1', port), H).serve_forever()
