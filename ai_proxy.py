"""画布「✦ AI 生成」的模型代理：浏览器 → 127.0.0.1:8787 → Claude 或 DeepSeek。协作服务 server/app.py 也复用这里。

选哪家：环境变量 AI_PROVIDER=anthropic（默认）或 deepseek。
密钥不进 HTML、不进仓库，按顺序从这里取（第一个有值的生效）：
  Claude：  环境变量 ANTHROPIC_API_KEY → 受保护文件 ~/.config/backclip/anthropic_api_key（600）
  DeepSeek：环境变量 DEEPSEEK_API_KEY  → 受保护文件 ~/.config/backclip/deepseek_api_key（600）
DeepSeek 可调：DEEPSEEK_MODEL（默认 deepseek-flash；deepseek-v4-pro 更慢，11-11 实测画一屏 76 秒 vs 16 秒）、DEEPSEEK_THINKING（enabled / disabled）、DEEPSEEK_EFFORT（low / high / max）。
只监听 127.0.0.1，别的机器连不上。用 ./ai_proxy.sh 启动（会自动建虚拟环境、装 anthropic SDK）。
"""
import json
import os
import re
import socket
import sys
import urllib.error
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

try:
    import anthropic
except ImportError:          # 只用 DeepSeek 时可以不装
    anthropic = None

PROVIDER = (os.environ.get('AI_PROVIDER') or 'anthropic').strip().lower()
PORT = int(os.environ.get('BACKCLIP_AI_PORT', '8787'))
CFG_DIR = Path.home() / '.config' / 'backclip'
KEY_FILE = CFG_DIR / ('deepseek_api_key' if PROVIDER == 'deepseek' else 'anthropic_api_key')
KEY_ENV = 'DEEPSEEK_API_KEY' if PROVIDER == 'deepseek' else 'ANTHROPIC_API_KEY'
KEY_HINT = f'没有密钥：设置环境变量 {KEY_ENV}，或写入 {KEY_FILE}（chmod 600）'
NAME = 'DeepSeek' if PROVIDER == 'deepseek' else 'Claude'
if PROVIDER == 'deepseek':
    MODEL = os.environ.get('DEEPSEEK_MODEL') or os.environ.get('BACKCLIP_AI_MODEL') or 'deepseek-flash'
else:
    MODEL = os.environ.get('BACKCLIP_AI_MODEL', 'claude-opus-5-5')
DS_URL = (os.environ.get('DEEPSEEK_BASE_URL') or 'https://api.deepseek.com').rstrip('/') + '/chat/completions'
DS_THINKING = os.environ.get('DEEPSEEK_THINKING', 'enabled').strip().lower()
DS_EFFORT = os.environ.get('DEEPSEEK_EFFORT', 'low').strip().lower()
DS_TIMEOUT = 280   # 协作服务前面的 nginx 等 300 秒

SYSTEM = """你在帮一个硬件产品团队往「产品框架画布」上加卡片。示例产品是 PISEN Next MVP：背夹是随身入口，iPhone App 是管理中心，AI 是执行引擎。
固定口径：
- 背夹屏 480 × 600 竖屏触摸屏；正面两颗操控键（左 ✓、右 ×），右侧边一颗 AI 键（按住说话）。
- 只做「看一眼」和「按一下」，超过三步或要打字的事交给手机；关键动作没有用户确认就不执行。
写卡要求：
- 中文，平实具体，不写营销腔；标题不超过 18 个字，一句话不超过 40 个字。
- 每张卡写清：为什么需要（用户的真问题）、怎么做（链路与依赖）、最小可行版本、风险与前提。拿不准的写成待验证，不编数据。
- 不要和画布上已有的卡重复；relates 只能填大纲里方括号中的 id，没有合适的就留空数组。
- 严格按用户要的数量给。"""

UI_SPEC = """界面规范（背夹屏）：
- 画布 480 × 600 逻辑像素竖屏 OLED，纯黑底，没有状态栏。你写的 HTML 片段会放进 <div class="os"><div class="scr">…</div></div>，.scr 是 position:absolute; inset:0 的容器。
- 只用现成的类拼，不要自己写 <style>。下面这些积木是从现有屏幕里原样摘出来的，照着拼，结构不要改：
  标题区：<div class="pad"><div class="k">小标题 · 状态</div><div class="h sm" style="margin-top:8px">主标题</div><div class="m sm" style="margin-top:6px">一句说明</div></div>
  列表区：<div class="list" style="top:150px">…若干行…</div>（可滚动；top 按标题区高度调，常用 84 / 130 / 150px；bottom 默认 84px，下面有按钮条时改成 bottom:186px）
  列表行：<div class="li tap"><span class="src s-ai">字</span><div><b>标题</b><small>说明</small></div><span class="chev">›</span></div>
    （<b> 和 <small> 必须包在中间那个 <div> 里，否则会挤成一行；左边可换成 <span class="pip"></span> 或一个 44px 的 .ti 图标；右边可换成 <span class="chip sm g">动作</span>）
  功能格：<div class="tile tap"><span class="ti">图标</span><div><b>名称</b><small>说明</small></div></div>
  按钮条：<div class="acts"><span class="btn g">次要</span><span class="btn a w">主要动作</span></div>（最多两个按钮，主按钮在右、加 .w 撑满）
  居中大字：<div class="board"><div class="h">大字</div><div class="m">一句话</div></div>
  卡片：<div class="card">…</div>；横排：<div class="row">…</div>；胶囊：<span class="chip">文字</span>（.sm 小号，.g 描边）
  软键提示（对着实体键，每屏都放）：<div class="sk"><i></i>左长条键此刻做什么</div><div class="sk r">右圆键此刻做什么<i></i></div>；底部把手：<div class="hand"></div>
  状态小件：.pip 琥珀圆点；.recdot 红色呼吸点；.wave 波形（内放若干 <i style="--h:40px"></i>）；.seg 12 段进度条（内放 12 个 <i>，点亮的加 class="on"）；.src 来源方块（.s-sl .s-gm .s-im .s-ph .s-mt .s-ai 底色，内放一个字）
  公仔：<div class="blob" style="--b:.8"><div class="b"></div><i class="e l"></i><i class="e r"></i></div>（--b 是缩放）
- 字号只来自类，不许在 style 里写 font-size / font-weight / line-height / letter-spacing / font-family（写了会被删掉）：
  .k 17px · .m 19px · .m.sm 16px · .h 40px · .h.sm 30px · .h.xl 48px · 列表行 b 20px / small 15px · .chip 18px · .btn 21px · .sk 15px · .handt 14px。数字和时间包 <span class="n">，它只换字体、不改字号。
- 颜色只用变量（写死的 #hex / rgb 会被删掉）：var(--a) 橙红、var(--ok) 绿、var(--amb) 琥珀、var(--blu) 蓝、var(--t1) 主文字、var(--t2) 次文字、var(--t3) 弱文字、var(--c1) var(--c2) 卡片底。
- style 里只用来做位置和间距（position / left / top / right / bottom / margin / padding / gap / width / height / flex 等）。内容不能超出 480 × 600；可以用简单的内联 SVG 图标（stroke="currentColor"）。
- 规则：可点区 ≥ 64px（.li .tile .btn .chip 本身都够，别自己缩小；.chip.sm 只有 44px，只当标签用或放在可点的行里）；底部 90px 留给手势和软键提示，不放按钮；一屏可点元素 4–6 个；只放一件主要的事；全部中文。
- 禁止：<script>、<style>、<img>、<iframe>、on* 事件属性、外链、url(...)。"""

UI_SYSTEM = SYSTEM + "\n\n你现在主要画界面，其次才是交互。" + "\n" + UI_SPEC

SCREENS_SCHEMA = {
    'type': 'object',
    'properties': {'screens': {'type': 'array', 'items': {
        'type': 'object',
        'properties': {
            'title': {'type': 'string'}, 'sub': {'type': 'string'}, 'html': {'type': 'string'},
            'pri': {'type': 'string', 'enum': ['P0', 'P1', 'P2', 'TBD']},
            'entry': {'type': 'string'}, 'keys': {'type': 'string'}, 'gestures': {'type': 'string'}, 'next': {'type': 'string'},
            'relates': {'type': 'array', 'items': {
                'type': 'object', 'properties': {'id': {'type': 'string'}, 'label': {'type': 'string'}},
                'required': ['id', 'label'], 'additionalProperties': False}},
        },
        'required': ['title', 'sub', 'html', 'pri', 'entry', 'keys', 'gestures', 'next', 'relates'],
        'additionalProperties': False}}},
    'required': ['screens'], 'additionalProperties': False,
}
FAMILY_SCHEMA = {
    'type': 'object',
    'properties': {'screens': {'type': 'array', 'items': {
        'type': 'object', 'properties': {'key': {'type': 'string'}, 'html': {'type': 'string'}},
        'required': ['key', 'html'], 'additionalProperties': False}},
        'change': {'type': 'string'}},
    'required': ['screens', 'change'], 'additionalProperties': False,
}
# 交互绑定：原型靠 data-a / data-v 找处理函数（flows.js 的 ACT）；改屏时必须对照，不能丢、不能编
BIND_RULE = ('交互绑定：元素上的 data-a / data-v 是两键原型的交互（data-a = 动作名，data-v = 参数，点了就执行）。'
             '保留下来的元素必须原样保留它的 data-a / data-v（以及 data-lp、data-n 等其它 data- 属性）；删掉元素就连它的绑定一起删；'
             '不许发明新的 data-a 值，新加的可点元素只能用「可用动作」里列出的，拿不准就不加。'
             '如果当前版本里可点的元素没有 data-a（绑定丢了），按「基线」里同一个元素（文字或作用相同的那个）的绑定补回去。')


def _acts_text(acts):
    rows = []
    for a in (acts or [])[:80]:
        if not isinstance(a, dict) or not a.get('a'):
            continue
        rows.append(f"- data-a=\"{a['a']}\"" + (f" data-v=\"{a['v']}\"" if a.get('v') else '') + f"：{str(a.get('t') or '')[:24]}")
    return '\n'.join(rows) or '（这一屏原来没有可点的交互）'


EDIT_SCHEMA = {
    'type': 'object',
    'properties': {'html': {'type': 'string'}, 'change': {'type': 'string'}},
    'required': ['html', 'change'], 'additionalProperties': False,
}

SCHEMA = {
    'type': 'object',
    'properties': {'nodes': {'type': 'array', 'items': {
        'type': 'object',
        'properties': {
            'title': {'type': 'string'}, 'sub': {'type': 'string'},
            'pri': {'type': 'string', 'enum': ['P0', 'P1', 'P2', 'TBD']},
            'why': {'type': 'string'}, 'how': {'type': 'string'}, 'mvp': {'type': 'string'}, 'risk': {'type': 'string'},
            'relates': {'type': 'array', 'items': {
                'type': 'object',
                'properties': {'id': {'type': 'string'}, 'label': {'type': 'string'}},
                'required': ['id', 'label'], 'additionalProperties': False}},
        },
        'required': ['title', 'sub', 'pri', 'why', 'how', 'mvp', 'risk', 'relates'],
        'additionalProperties': False}}},
    'required': ['nodes'], 'additionalProperties': False,
}


def load_key():
    k = os.environ.get(KEY_ENV, '').strip()
    if k:
        return k
    if KEY_FILE.exists():
        return KEY_FILE.read_text(encoding='utf-8').strip()
    return ''


class AIError(Exception):
    """带 HTTP 状态码的中文错误，直接回给页面。"""
    def __init__(self, status, msg):
        super().__init__(msg)
        self.status = status


class _Usage:
    def __init__(self, i, o):
        self.input_tokens, self.output_tokens = i, o


class _Resp:
    def __init__(self, model, usage):
        self.model, self.usage = model, usage


KEY = load_key()
if PROVIDER == 'deepseek':
    client = 'deepseek' if KEY else None          # 走标准库 HTTP，不需要 SDK
else:
    client = anthropic.Anthropic(api_key=KEY) if (KEY and anthropic) else None


def _ds_error(e):
    try:
        msg = json.loads(e.read() or b'{}').get('error', {}).get('message', '')
    except Exception:
        msg = ''
    status, text = {401: (401, '密钥无效或已失效，请换一个'), 402: (402, 'DeepSeek 账户余额不足，充值后再试'),
                    429: (429, '请求太频繁，稍等一会儿再试')}.get(e.code, (502, f'DeepSeek 服务出错（{e.code}）'))
    if e.code in (400, 422):
        status, text = 400, f'请求被拒：{msg[:200]}'
    return AIError(status, text)


def _parse_json(text):
    text = text.strip()
    m = re.match(r'^```(?:json)?\s*(.*?)\s*```$', text, re.S)
    if m:
        text = m.group(1)
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        i, j = text.find('{'), text.rfind('}')
        return json.loads(text[i:j + 1]) if 0 <= i < j else None


def ask_deepseek(system, user, schema, max_tokens):
    # DeepSeek 没有 json_schema 约束，只有 json_object：把结构写进提示词，再在这里兜底解析
    sys_full = (system + '\n\n输出格式：只输出一个 json 对象，不要 Markdown 代码块，不要任何多余文字。'
                '它必须符合下面的 JSON Schema（required 里的字段都要有，enum 只能取给定的值）：\n'
                + json.dumps(schema, ensure_ascii=False))
    body = {'model': MODEL, 'max_tokens': max_tokens if DS_THINKING == 'disabled' else max(max_tokens, 32000),
            'messages': [{'role': 'system', 'content': sys_full}, {'role': 'user', 'content': user}],
            'response_format': {'type': 'json_object'}, 'thinking': {'type': DS_THINKING}}
    if DS_THINKING != 'disabled':
        body['reasoning_effort'] = DS_EFFORT
    data = json.dumps(body, ensure_ascii=False).encode('utf-8')
    for _ in range(2):   # 偶尔会返回空白内容，重试一次
        req = urllib.request.Request(DS_URL, data=data, headers={'Content-Type': 'application/json', 'Authorization': 'Bearer ' + KEY})
        try:
            with urllib.request.urlopen(req, timeout=DS_TIMEOUT) as r:
                d = json.loads(r.read())
        except urllib.error.HTTPError as e:
            raise _ds_error(e)
        except (urllib.error.URLError, socket.timeout, TimeoutError, ConnectionError) as e:
            raise AIError(502, f'连不上 DeepSeek：{getattr(e, "reason", e)}')
        ch = (d.get('choices') or [{}])[0]
        if ch.get('finish_reason') == 'length':
            raise AIError(500, '输出太长被截断了，少要一点再试')
        if ch.get('finish_reason') == 'content_filter':
            raise AIError(400, 'DeepSeek 拒绝了这个请求，换个说法再试')
        out = _parse_json((ch.get('message') or {}).get('content') or '')
        if isinstance(out, dict) and all(k in out for k in schema.get('required', [])):
            u = d.get('usage') or {}
            return out, _Resp(d.get('model', MODEL), _Usage(u.get('prompt_tokens', 0), u.get('completion_tokens', 0)))
    raise AIError(502, 'DeepSeek 没返回可用的结果，再试一次')


def ask(system, user, schema, max_tokens=16000):
    if PROVIDER == 'deepseek':
        return ask_deepseek(system, user, schema, max_tokens)
    # 输出可能较长（整屏 HTML），用流式请求避免 HTTP 超时，最后取完整消息
    with client.beta.messages.stream(
        model=MODEL,
        max_tokens=max_tokens,
        betas=['server-side-fallback-2026-07-01'],
        fallbacks='default',                                   # 被安全分类器拒绝时，服务端自动换推荐模型重跑
        output_config={'effort': 'medium', 'format': {'type': 'json_schema', 'schema': schema}},
        system=system,
        messages=[{'role': 'user', 'content': user}],
    ) as stream:
        resp = stream.get_final_message()
    if resp.stop_reason == 'refusal':
        raise ValueError('Claude 拒绝了这个请求，换个说法再试')
    if resp.stop_reason == 'max_tokens':
        raise ValueError('输出太长被截断了，少要一点再试')
    text = next((b.text for b in resp.content if b.type == 'text'), '')
    return json.loads(text), resp


def gen_screens(req):
    count = max(1, min(3, int(req.get('count') or 1)))
    focus = req.get('focus')
    parts = [f"画布大纲（方括号里是卡片 id）：\n{str(req.get('outline') or '')[:10000]}"]
    if focus:
        parts.append('围绕这张卡画界面：' + json.dumps(focus, ensure_ascii=False))
    parts.append(f"要求：{str(req.get('instruction') or '')[:2000]}\n数量：{count} 屏。每屏先把界面画好（html），再用 entry / keys / gestures / next 简短写清怎么进入、两个实体键此刻做什么、手势、做完去哪。")
    data, resp = ask(UI_SYSTEM, '\n\n'.join(parts), SCREENS_SCHEMA, 24000)
    return {'screens': data.get('screens', [])[:count], 'model': resp.model,
            'usage': {'input': resp.usage.input_tokens, 'output': resp.usage.output_tokens}}


def edit_screen(req):
    if req.get('states'):
        return edit_family(req)
    html = str(req.get('html') or '')[:30000]
    base = str(req.get('base') or '')[:30000]
    targeted = 'data-target' in html
    user = (f"这一屏叫「{str(req.get('title') or '')[:60]}」。下面是它现在的 HTML：\n\n{html}\n\n"
            + (f"基线（原型自带的这一屏，交互绑定完整）：\n\n{base}\n\n" if base else '')
            + f"修改要求：{str(req.get('instruction') or '')[:1500]}\n\n"
            + ('只改带 data-target="1" 的元素（以及它里面的内容），其它部分一个字都不要动；改完把 data-target 属性去掉。' if targeted
               else '只做要求里说的局部修改，其它部分尽量逐字保持不变。')
            + '\n\n' + BIND_RULE + '\n可用动作：\n' + _acts_text(req.get('acts'))
            + '\n\n返回完整的新 HTML（和输入同一种片段格式，不要外面的 .os），并用一句话说明改了什么。')
    data, resp = ask(UI_SYSTEM, user, EDIT_SCHEMA, 24000)
    return {'html': data.get('html', ''), 'change': data.get('change', ''), 'model': resp.model,
            'usage': {'input': resp.usage.input_tokens, 'output': resp.usage.output_tokens}}


def edit_family(req):
    """同一个版型的几个状态一起改：先改用户指的那个状态，再把同样的改动套到其它状态，并对照基线补回交互绑定。"""
    states = [x for x in req.get('states') or [] if isinstance(x, dict) and x.get('key')][:6]
    target = str(req.get('target') or states[0]['key'])
    title = str(req.get('title') or '')[:60]
    parts = [f"这一屏叫「{title}」，它有 {len(states)} 个状态（同一个版型在不同时刻的样子，key 是状态编号，原型按 key 在对应时刻显示这一版）。"]
    for x in states:
        cur = str(x.get('cur') or '')[:12000]
        parts.append(f"### 状态 {x['key']}「{str(x.get('name') or '')[:20]}」" + ('（用户在这一状态上提修改）' if x['key'] == target else '')
                     + f"\n基线（原型自带，交互绑定完整）：\n{str(x.get('base') or '')[:12000]}\n"
                     + (f"当前版本（画布里改过的）：\n{cur}\n" if cur else '当前版本：和基线一样\n'))
    parts.append(f"修改要求（针对状态 {target}）：{str(req.get('instruction') or '')[:1500]}")
    if 'data-target' in str(req.get('states')):
        parts.append(f'状态 {target} 当前版本里带 data-target="1" 的元素是用户点选的那一块：只改它（和它在其它状态里对应的那一块）；改完去掉 data-target。')
    parts.append('做法：\n1. 在每个状态的「当前版本」基础上改（没改过的就以基线为准），先按要求改状态 ' + target + '。\n'
                 '2. 把同样的改动套到其它状态里对应的地方：例如删掉一个标签，其它状态里同一个标签也删；改了标题文字，其它状态里同一个标题也改。'
                 '每个状态自己特有的内容（列表、数字、哪个标签被选中、浮层）保持不变；某个状态里没有对应的地方，就保持它的当前版本不变。\n'
                 '3. ' + BIND_RULE)
    parts.append('可用动作（来自这一屏各状态的基线）：\n' + _acts_text(req.get('acts')))
    parts.append('返回全部状态改完的完整 HTML：screens 里每个状态一项，key 原样照抄，html 和输入同一种片段格式（输入里有 .scr / .lay 外层就保留），不要外面的 .os。再用一句话说明改了什么。')
    data, resp = ask(UI_SYSTEM, '\n\n'.join(parts), FAMILY_SCHEMA, 48000)
    keys = {x['key'] for x in states}
    screens = [x for x in data.get('screens', []) if isinstance(x, dict) and x.get('key') in keys and x.get('html')]
    return {'screens': screens, 'change': data.get('change', ''), 'model': resp.model,
            'usage': {'input': resp.usage.input_tokens, 'output': resp.usage.output_tokens}}


def generate(req, system=None):   # system：协作服务给新产品换掉磁吸背夹的固定口径
    count = max(1, min(8, int(req.get('count') or 3)))
    focus = req.get('focus')
    parts = [f"画布大纲（方括号里是卡片 id）：\n{str(req.get('outline') or '')[:12000]}"]
    if focus:
        parts.append('围绕这张卡生成：' + json.dumps(focus, ensure_ascii=False))
    parts.append(f"要求：{str(req.get('instruction') or '')[:2000]}\n数量：{count} 张。")
    data, resp = ask(system or SYSTEM, '\n\n'.join(parts), SCHEMA)
    return {'nodes': data.get('nodes', [])[:count], 'model': resp.model,
            'usage': {'input': resp.usage.input_tokens, 'output': resp.usage.output_tokens}}


def error_reply(e):
    """把两家的异常都翻成 (状态码, {'error': 中文})；协作服务也用这个。"""
    if isinstance(e, AIError):
        return e.status, {'error': str(e)}
    if anthropic and isinstance(e, anthropic.APIError):
        for cls, code, msg in [('AuthenticationError', 401, '密钥无效或已失效，请换一个'), ('PermissionDeniedError', 403, '这个密钥没有调用该模型的权限'),
                               ('RateLimitError', 429, '请求太频繁，稍等一会儿再试'), ('APIConnectionError', 502, '连不上 Claude：检查网络或代理')]:
            if isinstance(e, getattr(anthropic, cls)):
                return code, {'error': msg}
        if isinstance(e, anthropic.BadRequestError):
            return 400, {'error': f'请求被拒：{e.message}'}
        if isinstance(e, anthropic.APIStatusError):
            return 502, {'error': f'Claude 服务出错（{e.status_code}），稍后再试'}
    return 500, {'error': str(e)[:300]}


class H(BaseHTTPRequestHandler):
    def _send(self, code, obj):
        body = json.dumps(obj, ensure_ascii=False).encode('utf-8')
        self.send_response(code)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'content-type')
        self.send_header('Access-Control-Allow-Private-Network', 'true')
        self.end_headers()

    def do_GET(self):
        if self.path.startswith('/v1/health'):
            return self._send(200, {'ok': bool(client), 'model': MODEL, 'provider': PROVIDER, 'error': '' if client else KEY_HINT})
        self._send(404, {'error': 'not found'})

    def do_POST(self):
        route = {'/v1/nodes': generate, '/v1/screens': gen_screens, '/v1/edit-screen': edit_screen}.get(self.path.split('?')[0])
        if not route:
            return self._send(404, {'error': 'not found'})
        if not client:
            return self._send(503, {'error': KEY_HINT})
        try:
            n = int(self.headers.get('Content-Length') or 0)
            req = json.loads(self.rfile.read(min(n, 200000)) or b'{}')
            out = route(req)
            print(f"{self.path} · {out['model']} · 输入 {out['usage']['input']} / 输出 {out['usage']['output']} tokens", flush=True)
            self._send(200, out)
        except Exception as e:
            self._send(*error_reply(e))

    def log_message(self, fmt, *args):
        pass


if __name__ == '__main__':
    print(f"画布 AI 代理：http://127.0.0.1:{PORT} · {NAME} {MODEL} · 密钥：{'已就绪' if client else '没找到'}", flush=True)
    if not client:
        print('  → ' + KEY_HINT, file=sys.stderr)
    ThreadingHTTPServer(('127.0.0.1', PORT), H).serve_forever()
