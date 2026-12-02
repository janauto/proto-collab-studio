# 原型协作台 — 硬件产品团队把画布、可操作原型和项目放在一起，还能扫码给外人看

[![Python 3.12+](https://img.shields.io/badge/Python-3.12%2B-3776AB.svg?logo=python&logoColor=white)](#1-环境要求)
[![服务端零依赖](https://img.shields.io/badge/%E6%9C%8D%E5%8A%A1%E7%AB%AF-%E5%8F%AA%E7%94%A8%E6%A0%87%E5%87%86%E5%BA%93-2E9E5B.svg)](#快速开始)
[![示例产品](https://img.shields.io/badge/%E7%A4%BA%E4%BE%8B-PISEN_Next_MVP-E3462B.svg)](#功能一览)

<p align="center">
  <a href="#快速开始"><strong>快速开始</strong></a> ·
  <a href="#功能一览"><strong>功能一览</strong></a> ·
  <a href="#展示码怎么用"><strong>展示码</strong></a> ·
  <a href="#文档"><strong>文档</strong></a> ·
  <a href="../../issues"><strong>Issues</strong></a>
</p>

<p align="center">
  <img src="docs/assets/demo.gif" alt="双端原型自动演示：背夹开机、iPhone 添加设备、两边核对配对码、收到测试通知" width="960" />
  <br/>
  <sub>双端原型的自动演示：背夹开机 → iPhone 添加设备 → 两边核对同一组配对码 → 测试通知。按键时长和真机一致。</sub>
</p>

一套给硬件产品团队用的轻量协作服务：**产品画布 + 可操作的双端原型 + 项目管理 + 展示码**，放在一个页面里。服务端只用 Python 标准库和 SQLite，自己的服务器上一条命令就能跑起来。

仓库里带一个完整的示例产品 **PISEN Next MVP**（AI 背夹 + iPhone App）：背夹是随身入口，iPhone App 是管理中心，AI 是执行引擎。示例里的人名、日程和价格都是虚构的演示数据。

## 功能一览

<table>
  <tr>
    <td align="center" width="50%">
      <a href="docs/assets/shot-prototype.png"><img src="docs/assets/shot-prototype.png" alt="平台的 MVP 原型标签：背夹屏弹出叫车推送卡，右栏是此刻各键的含义和 MCP 调用" /></a><br/>
      <sub><b>双端可操作原型</b> — 背夹和 iPhone 并排，36 个场景，右栏写清此刻每颗键做什么、背后调了哪个 MCP</sub>
    </td>
    <td align="center" width="50%">
      <a href="docs/assets/shot-canvas.png"><img src="docs/assets/shot-canvas.png" alt="产品画布：按定位、共用交互、基础能力、四条路线分区的卡片" /></a><br/>
      <sub><b>产品画布</b> — 脑图 / 优先级泳道 / 可行 × 合理三种视图，卡片「▶ 原型」直接跳到对应场景</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <a href="docs/assets/shot-showcase.png"><img src="docs/assets/shot-showcase.png" alt="展示码面板：二维码、按节勾选内容、右侧手机预览" /></a><br/>
      <sub><b>展示码</b> — 生成公开链接和二维码，按节勾选、改文案，右边就是访客会看到的样子</sub>
    </td>
    <td align="center" width="50%">
      <a href="docs/assets/shot-visitor.png"><img src="docs/assets/shot-visitor.png" alt="访客用手机打开展示码：封面、认识三个键、打车那一节" /></a><br/>
      <sub><b>访客扫码后</b> — 不用登录；每节用背夹真实画面，按亮着的键往下走，最后能上手试原型</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <a href="docs/assets/shot-project.png"><img src="docs/assets/shot-project.png" alt="项目看板：待办、进行中、待验收、已验收四列" /></a><br/>
      <sub><b>项目管理</b> — 看板、甘特图、版本与回滚、动态、项目助手、账号后台</sub>
    </td>
    <td align="center" width="50%">
      <a href="docs/assets/shot-compare.png"><img src="docs/assets/shot-compare.png" alt="改版对照：左边 11-27 版、右边 11-29 版，改动用红框和绿框标出" /></a><br/>
      <sub><b>改版对照</b> — 两版原型并排切到同一个画面，红框是原来的字，绿框是现在的</sub>
    </td>
  </tr>
</table>

| 功能 | 做什么 | 代码在哪 |
| --- | --- | --- |
| **双端可操作原型** | 背夹（480 × 600 触摸屏 + 两颗键 + 侧边 AI 键）和 iPhone 并排，36 个场景、17 步自动演示 | `mvp30/` → `mvp30/PISEN_Next_MVP原型.html` |
| **产品画布** | 三种视图，卡片和原型场景互跳，原型草图，AI 生成卡片 | `canvas/` |
| **协作与项目管理** | 共享画布（按卡片三方合并）、版本与回滚、任务看板、动态、项目助手、账号后台 | `server/app.py`、`src/collab.js`、`src/pm.js` |
| **展示码** | 公开链接 + 二维码，微信扫码不用登录看说明书和原型；可下载二维码、打印 A6 台卡，改了再发布码不变，能停用 | `src/showcase.js`、`mvp30/展示/`、`server/qr.py` |
| **改版对照** | 两版原型并排，逐条切到同一个画面，把改动框出来 | `mvp30/对照/` |
| **AI 接入（MCP）** | 平台自带 `/mcp`（Streamable HTTP），Claude Code 等工具能读画布、改卡片、画草图、建任务 | `server/app.py`、`tools/backclip_mcp_stdio.py` |

### 怎么组成的

```mermaid
flowchart LR
    P["平台页面 index.html<br/>MVP 原型 · 产品画布 · 项目 · 展示码"] -- "登录后 /api/*" --> S["server/app.py<br/>Python 标准库"]
    V["访客手机（微信扫码）"] -- "不用登录 /s/码" --> S
    T["Claude Code 等 AI 工具"] -- "/mcp + 接入令牌" --> S
    S --> D[("SQLite<br/>DATA_DIR")]
    S -. "可选" .-> M["Claude / DeepSeek"]
```

## 不装任何东西先看一眼

把仓库下载下来，双击这几个文件就能在浏览器里打开：

| 文件 | 看什么 |
| --- | --- |
| `index.html` | 平台页面（不连服务器时只有「MVP 原型」「产品画布」两个标签） |
| `mvp30/PISEN_Next_MVP原型.html` | 双端原型 |
| `mvp30/展示/PISEN_Next_MVP_展示码原型.html` | 展示码：电脑上是平台里的生成面板，手机上（或链接后加 `#v`）是访客扫码后看到的那一页 |
| `mvp30/对照/PISEN_Next_MVP_改版对照.html` | 改版对照 |

## 快速开始

### 1. 环境要求

| 依赖 | 是否必需 | 用途 | 检查命令 |
| --- | :---: | --- | --- |
| Python 3.12+ | ✅ | 运行协作服务（只用标准库）；`build.py` 和截图脚本用系统自带的 `python3`（3.9 实测可用）也行 | `python3.12 --version` |
| Git | ✅ | 下载仓库 | `git --version` |
| `anthropic` 包 + Claude 密钥，或 DeepSeek 密钥 | 可选 | 画布「✦ AI 生成」和项目助手 | — |
| Docker（带 compose） | 可选 | 用容器跑 | `docker compose version` |
| Playwright + Pillow + ffmpeg | 可选 | 重新生成 README 里的截图 | 见 [docs/assets/README.md](docs/assets/README.md) |

> 必须是 3.12 或更新的版本。用 3.11 及以下启动会在 `server/app.py` 报 `SyntaxError: f-string`。

### 2. 下载并启动

<details open>
<summary><strong>macOS / Linux</strong></summary>

```bash
git clone https://github.com/janauto/proto-collab-studio.git
cd proto-collab-studio
DATA_DIR=./data PORT=8766 python3.12 server/app.py
```

</details>

<details>
<summary><strong>Windows（PowerShell）</strong></summary>

```powershell
git clone https://github.com/janauto/proto-collab-studio.git
cd proto-collab-studio
$env:DATA_DIR = "./data"; $env:PORT = "8766"; py -3.12 server/app.py
```

Windows 的命令按 PowerShell 写，没有在 Windows 上实测过。

</details>

启动后终端会打印两行：

```text
已创建 2 个账号，初始密码写在 data/initial_passwords.txt（权限 600）
协作服务：http://0.0.0.0:8766/ · 数据 data · AI 未配置
```

服务在前台运行，按 `Ctrl+C` 停止。数据库和初始密码都在 `./data/`，删掉这个目录就能从零重来。仓库里已经带着构建好的 `index.html`，不需要先构建。

想放到后台跑（日志写进 `server.log`，进程号记在 `server.pid`）：

```bash
DATA_DIR=./data PORT=8766 nohup python3.12 server/app.py > server.log 2>&1 &
echo $! > server.pid
```

停止后台的服务：

```bash
kill "$(cat server.pid)"
```

### 3. 确认跑起来了

另开一个终端：

```bash
curl -s http://127.0.0.1:8766/healthz
```

预期输出：

```json
{"ok": true, "version": "", "commit": ""}
```

`version` 和 `commit` 为空是正常的：它们只在用 `deploy.sh` 部署后才有值。

### 4. 登录

1. 打开 http://127.0.0.1:8766 ，会跳到登录页。
2. 登录名 `admin`，密码在 `./data/initial_passwords.txt` 里 `管理员（admin）：` 后面那一串。另一个账号是 `demo`，在文件里那一行写作 `演示成员（demo）：`。
3. 第一次登录必须改密码（至少 8 位）。
4. 进来就是示例产品 PISEN Next MVP：顶部「MVP 原型 / 产品画布 / 项目」三个标签，右上角「展示码」。

<!-- 给 AI 代理：不需要任何密钥的完整安装（macOS / Linux）：
git clone https://github.com/janauto/proto-collab-studio.git && cd proto-collab-studio && DATA_DIR=./data PORT=8766 nohup python3.12 server/app.py > server.log 2>&1 & echo $! > server.pid; sleep 3; curl -s http://127.0.0.1:8766/healthz
预期输出 {"ok": true, "version": "", "commit": ""}。停止：kill "$(cat server.pid)"。初始密码在 ./data/initial_passwords.txt，删掉 ./data 可重来。 -->

### 常见问题

| 现象 | 原因和处理 |
| --- | --- |
| `SyntaxError: f-string: unmatched '('` | Python 版本低于 3.12。装 3.12 后用 `python3.12` 启动 |
| `OSError: … Address already in use`（Windows 上是 `[WinError 10048]`） | 8766 端口被占了，把 `PORT` 换成别的数字，后面的网址跟着换 |
| 找不到初始密码 | 密码只在第一次建库时生成。停掉服务、删掉 `./data/`、重新启动，会生成新的 |
| 画布 AI 提示「服务器上还没配 …」 | 没设模型密钥，见下面的 AI 设置；其它功能不受影响 |

## AI 设置

画布「✦ AI 生成」和项目助手要一个模型密钥。密钥只放环境变量或服务器的 `.env`，不进页面、不进仓库。

| 用哪家 | 怎么设 |
| --- | --- |
| Claude | `pip install anthropic`，再设 `ANTHROPIC_API_KEY` |
| DeepSeek | 设 `AI_PROVIDER=deepseek` 和 `DEEPSEEK_API_KEY` |

不连服务器、直接双击页面时，画布走本机代理：`./ai_proxy.sh`（只听 127.0.0.1:8787）。

## 部署

### 用 Docker

```bash
git clone https://github.com/janauto/proto-collab-studio.git
cd proto-collab-studio
touch .env
docker compose up -d --build
curl -s http://127.0.0.1:8080/healthz
```

`.env` 里可以放 AI 密钥（如 `ANTHROPIC_API_KEY=…`），空文件也能启动。构建镜像时会 `pip install anthropic`，要能访问 PyPI；连不上 Docker Hub 时，在 `.env` 里加 `BACKCLIP_BASE=public.ecr.aws/docker/library/python:3.12-slim` 换基础镜像。

数据在 `./data/`，初始密码在 `./data/initial_passwords.txt`。容器以 root 运行，在 Linux 上这个文件归 root 所有，要用 `sudo cat ./data/initial_passwords.txt` 读。这条路径没有在本机实测过（本机没有 Docker）。

### 部署到自己的服务器

```bash
HOST=root@你的服务器 ./deploy.sh
```

前提：

- 本机能用 SSH 密钥免密登录服务器（默认用 `~/.ssh/id_ed25519`，换别的密钥加 `KEY=路径`）。
- 服务器上装了 Docker 和 curl。

脚本会构建页面、只部署已提交的代码、部署前在线备份数据库、镜像打上版本号（`SYS-日期-时分-提交号`）；回滚用 `./rollback.sh`。

第一次部署到新机器时，参数按需加：

| 参数 | 什么时候要 |
| --- | --- |
| `BASE_PATH=/backclip BIND=127.0.0.1` | 挂在已有网站的子路径下；再把 `server/nginx-backclip.locations` include 进那个网站的 nginx 配置 |
| `BASE=public.ecr.aws/docker/library/python:3.12-slim` | 服务器连不上 Docker Hub |
| `AI_PROVIDER=deepseek` | 用 DeepSeek；本机 `~/.config/backclip/deepseek_api_key` 里的密钥会写进服务器的 `.env`，不打印 |

这些参数会记在服务器的 `deploy.conf` 里，之后直接 `HOST=… ./deploy.sh`。

## 展示码怎么用

1. 打开平台里的 PISEN Next MVP，点顶栏「展示码」。
2. 起个名字（比如放在哪个展示架），点「生成」。系统按画布卡片和原型场景生成 8 节说明书，先存成草稿，右边手机里就是访客会看到的样子。
3. 勾选、排顺序、改文案（自动保存），然后点「发布并生成二维码」，下载二维码或打印台卡。
4. 之后改了内容，点「更新展示页」，码不变；不想让人看了就停用。

访客打开 `/s/<码>`，不用登录，只能看到发布时存下的那一版。草稿和不存在的码返回 404，停用的返回 410。扫码次数按天统计，30 分钟内同一台手机只算一次，不记访客是谁。

二维码里的地址跟着打开平台的方式走（`Host` + `X-Forwarded-Proto`），所以要用 https 打开平台再发布和打印。

改了原型，要重新截展示页的画面（要 Playwright）：

```bash
cd mvp30
python3 展示/capture.py
python3 展示/make.py
```

## 改代码

```bash
python3 build.py        # 重新拼出 index.html、mvp30/PISEN_Next_MVP原型.html、server/showcase/page.html
python3 dev_server.py   # http://127.0.0.1:5178，改了 src/ canvas/ mvp30/ 自动重建、页面自己刷新
```

### 目录

| 路径 | 内容 |
| --- | --- |
| `build.py` | 拼出 `index.html`、`mvp30/PISEN_Next_MVP原型.html`、`server/showcase/page.html` |
| `src/` | 平台外壳（`pack.html`）、协作（`collab.*`）、项目管理（`pm.*`）、展示码面板（`showcase.*`），以及画布渲染屏幕用的原型引擎 |
| `canvas/` | 产品画布；`seed.js` 是示例产品的画布，不连服务器时用 |
| `mvp30/` | PISEN Next MVP 双端原型：`next.js`（键位、推送、钉钉 / 打车 / 比价 / 名片、配对状态机）、`phone.js`（iPhone 一侧）、`next-panel.js`（场景、自动演示） |
| `mvp30/展示/` | 展示码的内容库（`content.js`）、访客页（`visitor.*`）、截图脚本和单文件原型 |
| `mvp30/对照/` | 改版对照：`stops.js` 是每一条改动，`旧版_11-27.html` 是对照用的旧版原型 |
| `server/` | 协作服务（`app.py`）、二维码（`qr.py`）、登录页、示例产品包（`demo/`）、nginx 配置片段 |
| `ai_proxy.py` | 画布 AI 的模型调用（Claude / DeepSeek） |
| `tools/backclip_mcp_stdio.py` | 只支持本机 MCP 的工具（如 Codex）用它转一下 |
| `docs/assets/` | README 用的截图、动图和生成它们的脚本 |

## 文档

| | 文档 | 内容 |
| --- | --- | --- |
| 🔗 | [配对与绑定链路](mvp30/配对与绑定链路.md) | 一台背夹只绑一个账号：账号绑定、蓝牙配对、通知共享三层，以及解绑和异常怎么走 |
| 🧩 | [复刻方案](mvp30/复刻方案.md) | MVP 原型怎么复用磁吸背夹 3.0 的屏和交互 |
| 🔳 | [展示码说明](mvp30/展示/README.md) | 展示码的文件、接口、公开路由和上线注意事项 |
| 🖼️ | [重新生成截图](docs/assets/README.md) | README 里每张图怎么来的、怎么更新 |
| 🌐 | [nginx 配置片段](server/nginx-backclip.locations) | 挂在已有网站 `/backclip/` 下时用 |

[⬆ 回到顶部](#原型协作台--硬件产品团队把画布可操作原型和项目放在一起还能扫码给外人看)
