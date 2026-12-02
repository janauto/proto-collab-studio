#!/bin/bash
# 回滚线上平台到某个系统版本。每次 deploy.sh 都会给镜像打一个 SYS-… 标签（保留最近 10 个），并在部署前备份数据库（保留最近 30 份）。
#   看有哪些版本和备份：            ./rollback.sh
#   只回滚程序，数据不动（推荐）：  ./rollback.sh SYS-20261111-1530-cb5e332
#   连数据一起回到某个备份：        ./rollback.sh SYS-20261111-1530-cb5e332 before-SYS-20261111-1600-abc1234.db
#     ↑ 会丢掉那份备份之后所有人的修改，只在数据被弄坏时用；脚本会先把当前数据再备份一份。
# 回滚后服务启动时，平台「版本 → 系统版本」和「动态」里会记一条「系统回滚到 …」。回滚之后记得在 git 上也把代码退回去，
# 不然下一次 deploy.sh 又会把新代码部署上去。
set -euo pipefail
HOST="${HOST:?先设 HOST，例如 HOST=root@你的服务器 ./rollback.sh}"
DIR="${DIR:-backclip-collab}"
KEY="${KEY:-$HOME/.ssh/id_ed25519}"
SSH=(ssh -i "$KEY" -o BatchMode=yes -o ConnectTimeout=8)
VER="${1:-}"
DBF="${2:-}"

if [ -z "$VER" ]; then
  "${SSH[@]}" "$HOST" bash -s <<REMOTE
cd ~/$DIR
. ./deploy.conf 2>/dev/null || PORT=8080
echo "线上：\$(curl -s --max-time 5 http://127.0.0.1:\$PORT/healthz)"
echo; echo "可以回滚到的程序版本（新 → 旧）："
docker images backclip-collab --format '{{.Tag}}   {{.CreatedSince}}' | grep '^SYS-' | sort -r
echo; echo "数据库备份（新 → 旧，在服务器 ~/$DIR/data/backups/）："
ls -1t data/backups/ 2>/dev/null | head -30
REMOTE
  exit 0
fi
[[ "$VER" =~ ^SYS-[0-9]{8}-[0-9]{4}-[0-9a-f]{7}(-dirty)?$ ]] || { echo "版本号格式不对，应该像 SYS-20261111-1530-cb5e332"; exit 1; }
if [ -n "$DBF" ]; then [[ "$DBF" =~ ^[A-Za-z0-9._-]+\.db$ ]] || { echo "备份文件名不对"; exit 1; }; fi

"${SSH[@]}" "$HOST" bash -s <<REMOTE
set -e
cd ~/$DIR
. ./deploy.conf
docker image inspect backclip-collab:$VER >/dev/null 2>&1 || { echo "服务器上没有 $VER（只保留最近 10 个版本）"; exit 1; }
if [ -n "$DBF" ] && [ ! -s "data/backups/$DBF" ]; then echo "没有 data/backups/$DBF"; exit 1; fi
STAMP=\$(TZ=Asia/Shanghai date +%Y%m%d-%H%M)
if [ -n "\$(docker ps -q --filter name=^backclip-collab\$)" ]; then
  docker exec backclip-collab python -c "import sqlite3;s=sqlite3.connect('/data/backclip.db');d=sqlite3.connect('/data/backups/before-rollback-\$STAMP.db');s.backup(d);d.close()"
  echo "已备份当前数据库：data/backups/before-rollback-\$STAMP.db"
fi
docker rm -f backclip-collab >/dev/null 2>&1 || true
if [ -n "$DBF" ]; then cp "data/backups/$DBF" data/backclip.db; rm -f data/backclip.db-wal data/backclip.db-shm; echo "数据库已换成 $DBF"; fi
docker run -d --name backclip-collab --restart unless-stopped -p \$BIND:\$PORT:8080 -e BASE_PATH="\$BASE_PATH" --env-file .env -v "\$HOME/$DIR/data:/data" backclip-collab:$VER >/dev/null
docker tag backclip-collab:$VER backclip-collab:0.1
sleep 4
docker ps --filter name=backclip-collab --format '{{.Status}}'
echo "线上：\$(curl -s --max-time 5 http://127.0.0.1:\$PORT/healthz)"
REMOTE
