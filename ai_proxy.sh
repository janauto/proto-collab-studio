#!/bin/bash
# 启动画布「✦ AI 生成」的本机代理。虚拟环境放在 ~/.cache/backclip-ai（不在 iCloud、不进仓库）。
set -e
VENV="$HOME/.cache/backclip-ai/venv"
PY=$(command -v python3.12 || command -v python3.11 || command -v python3)
if [ ! -x "$VENV/bin/python" ]; then
  echo "首次运行：建虚拟环境并安装 anthropic SDK…"
  "$PY" -m venv "$VENV"
  "$VENV/bin/pip" install -q anthropic
fi
exec "$VENV/bin/python" "$(dirname "$0")/ai_proxy.py"
