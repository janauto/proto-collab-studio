#!/bin/bash
# 把协作服务部署到服务器（Docker）。用 SSH 密钥登录，不用密码。
#   日常：./deploy.sh                  （HOST 必填，例如 HOST=root@你的服务器；挂载路径、端口沿用服务器上 deploy.conf 记下的值）
#   外部 AI 部署时带上自己的名字：BACKCLIP_AGENT="Claude Code" ./deploy.sh   （平台上这条系统版本会标「经 AI」）
#   首次部署到新机器：HOST=… BASE_PATH=/backclip BIND=127.0.0.1 BASE=public.ecr.aws/docker/library/python:3.12-slim AI_PROVIDER=deepseek ./deploy.sh
#
# 版本管理（每一次部署都能回溯）：
#   1. 只部署已提交的代码：工作区有未提交改动就拒绝（临时调试可 ALLOW_DIRTY=1，版本号会带 -dirty）。
#   2. 先核对线上：线上那一版的提交必须在你当前分支的历史里，否则说明别人部署了你没合并的东西，拒绝部署（确认要覆盖用 FORCE=1）。
#   3. 版本号 SYS-北京时间日期-时分-提交号，写进 server/RELEASE.json；服务启动时在平台「版本 → 系统版本」和「动态」里登记。
#   4. 换容器前在线备份数据库到服务器 data/backups/before-<版本号>.db（保留最近 30 份）；镜像打上版本号标签（保留最近 10 个）。
#   回滚见 ./rollback.sh。
set -euo pipefail
HOST="${HOST:?先设 HOST，例如 HOST=root@你的服务器 ./deploy.sh}"
DIR="${DIR:-backclip-collab}"
KEY="${KEY:-$HOME/.ssh/id_ed25519}"
SSH=(ssh -i "$KEY" -o BatchMode=yes -o ConnectTimeout=8)
cd "$(dirname "$0")"

# ---------- 沿用服务器上记下的部署参数（没设环境变量时） ----------
REMOTE_CONF=$("${SSH[@]}" "$HOST" "cat ~/$DIR/deploy.conf 2>/dev/null || true")
conf() { printf '%s\n' "$REMOTE_CONF" | sed -n "s/^$1=//p" | head -1; }
BASE_PATH="${BASE_PATH-$(conf BASE_PATH)}"
BIND="${BIND:-$(conf BIND)}"; BIND="${BIND:-0.0.0.0}"
PORT="${PORT:-$(conf PORT)}"; PORT="${PORT:-8080}"
BASE="${BASE:-$(conf BASE)}"; BASE="${BASE:-python:3.12-slim}"

python3 build.py

# ---------- 1. 只部署已提交的代码 ----------
DIRTY=""
if [ -n "$(git status --porcelain -- . 2>/dev/null)" ]; then
  if [ "${ALLOW_DIRTY:-}" != 1 ]; then
    echo "有未提交的改动（或 build 之后的产物和提交的不一致）。先 git commit 再部署——线上每一版都要能对应到一个提交。"
    git status --short -- . | head -20; exit 1
  fi
  DIRTY="-dirty"
fi
COMMIT=$(git rev-parse --short=7 HEAD)
BRANCH=$(git rev-parse --abbrev-ref HEAD)

# ---------- 2. 核对线上，不覆盖别人刚部署、你还没合并的版本 ----------
LIVE=$("${SSH[@]}" "$HOST" "curl -s --max-time 5 http://127.0.0.1:$PORT/healthz || true" | python3 -c '
import json, sys
try:
    print(json.load(sys.stdin).get("commit") or "")
except Exception:
    print("")')
if [ -n "$LIVE" ] && [ "${FORCE:-}" != 1 ]; then
  if ! git cat-file -e "$LIVE^{commit}" 2>/dev/null || ! git merge-base --is-ancestor "$LIVE" HEAD; then
    echo "线上现在是提交 $LIVE，它不在你当前分支（$BRANCH）的历史里——多半是别人刚部署过、你还没合并。"
    echo "先 git fetch，把含 $LIVE 的分支合并进来、重新 build 再部署。确认就是要覆盖线上：FORCE=1 ./deploy.sh（平台上会记一笔）。"
    exit 1
  fi
fi

# ---------- 3. 系统版本号 + 登记文件 ----------
VER="SYS-$(TZ=Asia/Shanghai date +%Y%m%d-%H%M)-$COMMIT$DIRTY"
RANGE=""
if [ -n "$LIVE" ] && git merge-base --is-ancestor "$LIVE" HEAD 2>/dev/null; then RANGE="$LIVE..HEAD"; fi
VER="$VER" COMMIT="$COMMIT" BRANCH="$BRANCH" BY="$(git config user.name 2>/dev/null || whoami)" AGENT="${BACKCLIP_AGENT:-}" \
FORCED="${FORCE:-}" DIRTY="$DIRTY" python3 - "$RANGE" > server/RELEASE.json <<'PY'
import json, os, subprocess, sys, time
rng = sys.argv[1]
cmd = ['git', 'log', '--no-merges', '--format=%s'] + ([rng, '-30'] if rng else ['-8']) + ['--', '.']
changes = [x for x in subprocess.run(cmd, capture_output=True, text=True).stdout.splitlines() if x.strip()]
if os.environ.get('DIRTY'):
    changes.insert(0, '（含未提交的改动，只用于临时调试）')
if os.environ.get('FORCED') == '1':
    changes.insert(0, '（强制覆盖了线上原来的版本）')
json.dump({'version': os.environ['VER'], 'commit': os.environ['COMMIT'], 'branch': os.environ['BRANCH'], 'built': time.time(),
           'by': os.environ['BY'], 'agent': os.environ['AGENT'], 'changes': changes}, sys.stdout, ensure_ascii=False, indent=1)
PY
echo "系统版本：$VER（$BRANCH @ $COMMIT）"

"${SSH[@]}" "$HOST" "mkdir -p ~/$DIR/server/showcase/shots ~/$DIR/data/backups"
scp -i "$KEY" -o BatchMode=yes -q Dockerfile docker-compose.yml .dockerignore ai_proxy.py index.html "$HOST:~/$DIR/"
scp -i "$KEY" -o BatchMode=yes -q server/app.py server/qr.py server/login.html server/RELEASE.json "$HOST:~/$DIR/server/"
# 展示码（12-01）：访客页模板（build.py 生成）、嵌进去的原型、画面截图；仓库里不放第二份原型和截图，部署时从 mvp30/ 拷
scp -i "$KEY" -o BatchMode=yes -q server/showcase/page.html "$HOST:~/$DIR/server/showcase/"
scp -i "$KEY" -o BatchMode=yes -q "mvp30/PISEN_Next_MVP原型.html" "$HOST:~/$DIR/server/showcase/proto.html"
scp -i "$KEY" -o BatchMode=yes -q mvp30/展示/shots/*.webp "$HOST:~/$DIR/server/showcase/shots/"

# 密钥只写到服务器的 .env（权限 600）；本机从 ~/.config/backclip/anthropic_api_key 读，不打印
if ! "${SSH[@]}" "$HOST" "test -s ~/$DIR/.env"; then
  KEYFILE="$HOME/.config/backclip/anthropic_api_key"
  if [ -s "$KEYFILE" ]; then
    { printf 'ANTHROPIC_API_KEY='; cat "$KEYFILE"; printf '\nBACKCLIP_PORT=%s\n' "$PORT"; } | "${SSH[@]}" "$HOST" "umask 077; cat > ~/$DIR/.env"
  else
    printf 'BACKCLIP_PORT=%s\n' "$PORT" | "${SSH[@]}" "$HOST" "umask 077; cat > ~/$DIR/.env"
    echo "提示：本机没找到 Claude 密钥，画布 AI 生成先不可用；之后在服务器 ~/$DIR/.env 里加 ANTHROPIC_API_KEY=…"
  fi
fi

# 换成 DeepSeek：AI_PROVIDER=deepseek ./deploy.sh —— 把本机 ~/.config/backclip/deepseek_api_key 写进服务器 .env（不打印），
# 同时去掉服务器上用不上的 Claude 密钥；可加 DEEPSEEK_MODEL=deepseek-v4-pro 换模型。不加这个变量时服务器 .env 原样保留。
if [ "${AI_PROVIDER:-}" = deepseek ]; then
  DSKEY="$HOME/.config/backclip/deepseek_api_key"
  if [ ! -s "$DSKEY" ]; then echo "本机没有 $DSKEY，先把 DeepSeek 密钥写进去（chmod 600）"; exit 1; fi
  {
    printf 'AI_PROVIDER=deepseek\nDEEPSEEK_API_KEY='; cat "$DSKEY"; printf '\n'
    if [ -n "${DEEPSEEK_MODEL:-}" ]; then printf 'DEEPSEEK_MODEL=%s\n' "$DEEPSEEK_MODEL"; fi
  } | "${SSH[@]}" "$HOST" "cd ~/$DIR && umask 077 && touch .env && { grep -vE '^(AI_PROVIDER|DEEPSEEK_API_KEY|DEEPSEEK_MODEL|ANTHROPIC_API_KEY)=' .env || true; } > .env.tmp && cat >> .env.tmp && mv .env.tmp .env && chmod 600 .env"
fi

# ---------- 4. 备份数据库 → 换容器 → 镜像打版本标签 ----------
# 有 compose 用 compose；没有就用 docker build + docker run（参数与 docker-compose.yml 一致）
"${SSH[@]}" "$HOST" bash -s <<REMOTE
set -e
cd ~/$DIR
printf 'BASE_PATH=%s\nBIND=%s\nPORT=%s\nBASE=%s\n' '$BASE_PATH' '$BIND' '$PORT' '$BASE' > deploy.conf
if [ -n "\$(docker ps -q --filter name=^backclip-collab\$)" ]; then
  docker exec backclip-collab python -c "import sqlite3;s=sqlite3.connect('/data/backclip.db');d=sqlite3.connect('/data/backups/before-$VER.db');s.backup(d);d.close()"
  echo "已备份数据库：data/backups/before-$VER.db"
fi
ls -1t data/backups/*.db 2>/dev/null | tail -n +31 | xargs -r rm -f
export BACKCLIP_BASE='$BASE' BACKCLIP_BASE_PATH='$BASE_PATH' BACKCLIP_BIND='$BIND' BACKCLIP_PORT='$PORT'
if docker compose version >/dev/null 2>&1; then docker compose up -d --build
elif command -v docker-compose >/dev/null; then docker-compose up -d --build
else
  docker build -q --build-arg BASE='$BASE' -t backclip-collab:0.1 . >/dev/null
  docker rm -f backclip-collab >/dev/null 2>&1 || true
  docker run -d --name backclip-collab --restart unless-stopped -p $BIND:$PORT:8080 -e BASE_PATH='$BASE_PATH' --env-file .env -v "\$HOME/$DIR/data:/data" backclip-collab:0.1 >/dev/null
fi
docker tag backclip-collab:0.1 backclip-collab:$VER
docker images backclip-collab --format '{{.Tag}}' | grep '^SYS-' | sort -r | tail -n +11 | xargs -r -I{} docker rmi backclip-collab:{} >/dev/null 2>&1 || true
docker ps --filter name=backclip-collab --format '{{.Status}}'
REMOTE
if [ "$BIND" = 127.0.0.1 ]; then echo "已部署 $VER：经服务器 nginx 访问 http://${HOST#*@}${BASE_PATH}/"; else echo "已部署 $VER：http://${HOST#*@}:$PORT${BASE_PATH}/"; fi
