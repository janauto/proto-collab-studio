#!/usr/bin/env python3
"""把协作平台的 MCP（Streamable HTTP，POST /mcp）转成本机 stdio MCP，给只支持本机 MCP 的 AI 工具用（Codex 等）。
Claude Code 支持 HTTP，直接用页面「AI 接入（MCP）」给的那行 claude mcp add 命令，不需要这个脚本。

环境变量：
  BACKCLIP_URL      平台的 MCP 地址，如 https://你的服务器/backclip/mcp（页面里能复制）
  BACKCLIP_TOKEN    在页面「AI 接入（MCP）」里生成的令牌（只显示一次，别写进仓库）
  BACKCLIP_PRODUCT  默认操作哪个产品（id，默认 1）

例：codex 的 config.toml
  [mcp_servers.backclip]
  command = "python3"
  args = ["/路径/tools/backclip_mcp_stdio.py"]
  env = { BACKCLIP_URL = "…/mcp", BACKCLIP_TOKEN = "…", BACKCLIP_PRODUCT = "1" }
只用 Python 标准库。
"""
import json, os, sys, urllib.error, urllib.request

URL, TOKEN, PRODUCT = os.environ.get('BACKCLIP_URL', ''), os.environ.get('BACKCLIP_TOKEN', ''), os.environ.get('BACKCLIP_PRODUCT', '1')


def post(msg):
    req = urllib.request.Request(URL, data=json.dumps(msg, ensure_ascii=False).encode('utf-8'), method='POST', headers={
        'Content-Type': 'application/json', 'Accept': 'application/json, text/event-stream', 'Authorization': 'Bearer ' + TOKEN, 'X-Backclip-Product': PRODUCT})
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            body = r.read()
            return json.loads(body) if body.strip() else None
    except urllib.error.HTTPError as e:
        detail = e.read().decode('utf-8', 'replace')[:300]
        return {'jsonrpc': '2.0', 'id': msg.get('id') if isinstance(msg, dict) else None, 'error': {'code': -32000, 'message': f'平台返回 {e.code}：{detail}'}}
    except Exception as e:
        return {'jsonrpc': '2.0', 'id': msg.get('id') if isinstance(msg, dict) else None, 'error': {'code': -32000, 'message': f'连不上平台：{e}'}}


def main():
    if not URL or not TOKEN:
        sys.stderr.write('缺 BACKCLIP_URL 或 BACKCLIP_TOKEN\n')
        sys.exit(2)
    for line in sys.stdin:
        line = line.strip()
        if not line:
            continue
        try:
            msg = json.loads(line)
        except ValueError:
            continue
        out = post(msg)
        if out is not None and (not isinstance(msg, dict) or msg.get('id') is not None):
            sys.stdout.write(json.dumps(out, ensure_ascii=False) + '\n')
            sys.stdout.flush()


if __name__ == '__main__':
    main()
