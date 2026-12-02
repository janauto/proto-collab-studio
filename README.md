# 原型协作台 · proto-collab-studio

给硬件产品团队用的一套轻量协作服务：**产品画布 + 可操作的双端原型 + 项目管理 + 展示码**，放在一个页面里，自己的服务器上一条 Docker 命令跑起来。

仓库里带一个完整的示例产品 **PISEN Next MVP**（AI 背夹 + iPhone App）：背夹是随身入口，iPhone App 是管理中心，AI 是执行引擎。示例里的人名、日程、价格都是虚构的演示数据。

| 能做什么 | 在哪 |
| --- | --- |
| **双端可操作原型**：背夹（480 × 600 触摸屏 + 两颗键 + 侧边 AI 键）和 iPhone 并排，34 个场景、自动演示，按键时长和真机一致；右栏写清此刻每颗键做什么、做法与理由、背后调了哪个 MCP | `mvp30/` → `mvp30/PISEN_Next_MVP原型.html` |
| **产品画布**：脑图 / 优先级泳道 / 可行 × 合理三种视图，卡片和原型场景互相跳转，原型草图，AI 生成卡片 | `canvas/` |
| **多人协作与项目管理**：共享画布（按卡片三方合并）、版本与回滚、任务看板、动态、项目助手、账号后台 | `server/app.py`、`src/collab.js`、`src/pm.js` |
| **展示码**：给产品生成公开链接和二维码，放在展示架上，微信扫一扫不用登录就能看说明书和原型；可下载二维码、打印 A6 台卡，改了再发布码不变，能停用 | `src/showcase.js`、`mvp30/展示/`、`server/qr.py` |
| **改版对照**：两版原型并排，逐条切到同一个画面，把改动框出来 | `mvp30/对照/` |
| **AI 接入（MCP）**：平台自带 `/mcp`（Streamable HTTP），Claude Code 等工具能直接读画布、改卡片、画草图、建任务 | `server/app.py`、`tools/backclip_mcp_stdio.py` |

## 先看一眼（不用装任何东西）

双击这几个文件就能在浏览器里打开：

- `index.html`：平台页面（不连服务器时只有「MVP 原型」「产品画布」两个标签）
- `mvp30/PISEN_Next_MVP原型.html`：双端原型
- `mvp30/展示/PISEN_Next_MVP_展示码原型.html`：展示码——电脑上是平台里的生成面板，手机上（或链接后加 `#v`）是访客扫码后看到的那一页
- `mvp30/对照/PISEN_Next_MVP_改版对照.html`：改版对照

## 本机跑协作服务

要 Python 3.12（只用标准库；AI 功能另装 `anthropic`）。

```bash
python3 build.py
DATA_DIR=./data PORT=8766 python3 server/app.py
```

打开 http://127.0.0.1:8766 。第一次启动会建两个账号 `admin`（管理员）和 `demo`（成员），随机密码写在 `data/initial_passwords.txt`，首次登录必须改密码。1 号产品就是示例 PISEN Next MVP，画布来自 `server/demo/PISEN_Next_MVP.json`。

开发时用 `python3 dev_server.py`（http://127.0.0.1:5178）：改了 `src/` `canvas/` `mvp30/` 自动重建、页面自己刷新。

### AI

画布「✦ AI 生成」和项目助手要一个模型密钥，只放环境变量或服务器的 `.env`，不进页面、不进仓库：

- Claude：`ANTHROPIC_API_KEY`
- DeepSeek：`AI_PROVIDER=deepseek`、`DEEPSEEK_API_KEY`

不连服务器、直接双击页面时，画布走本机代理：`./ai_proxy.sh`（只听 127.0.0.1:8787）。

## 部署（Docker）

```bash
HOST=root@你的服务器 ./deploy.sh
```

脚本会构建页面、只部署已提交的代码、部署前在线备份数据库、镜像打版本号（`SYS-日期-时分-提交号`），回滚用 `./rollback.sh`。挂在已有网站的子路径下时加 `BASE_PATH=/backclip BIND=127.0.0.1`，再把 `server/nginx-backclip.locations` include 进那个网站的 nginx 配置。也可以直接 `docker compose up -d --build`（先建 `.env`）。

## 展示码怎么用

1. 打开平台里的 PISEN Next MVP，顶栏点「展示码」。
2. 起个名字（比如放在哪个展示架），点「生成」：按画布卡片和原型场景生成 8 节说明书，先是草稿，右边手机里就是访客会看到的样子。
3. 勾选、排顺序、改文案（自动保存），点「发布并生成二维码」，下载二维码或打印台卡。
4. 之后改了内容点「更新展示页」，码不变；不想让人看了就停用。

访客打开 `/s/<码>`，不用登录，只能看到发布时存下的那一版；草稿和不存在的码是 404，停用是 410。扫码次数按天统计，30 分钟内同一台手机只算一次，不记访客是谁。二维码里的地址跟着打开平台的方式走（`Host` + `X-Forwarded-Proto`），所以要用 https 打开平台再发布和打印。

改了原型要重新截展示页的画面（要 Playwright）：

```bash
cd mvp30
python3 展示/capture.py
python3 展示/make.py
```

## 目录

| 路径 | 内容 |
| --- | --- |
| `build.py` | 拼出 `index.html`、`mvp30/PISEN_Next_MVP原型.html`、`server/showcase/page.html` |
| `src/` | 平台外壳（`pack.html`）、协作（`collab.*`）、项目管理（`pm.*`）、展示码面板（`showcase.*`）；以及画布渲染屏幕用的原型引擎 |
| `canvas/` | 产品画布；`seed.js` 是示例产品的画布，不连服务器时用 |
| `mvp30/` | PISEN Next MVP 双端原型：`next.js`（键位、推送、钉钉 / 打车 / 比价 / 名片、配对状态机）、`phone.js`（iPhone 一侧）、`next-panel.js`（场景、自动演示）；设计说明见 `配对与绑定链路.md`、`复刻方案.md` |
| `mvp30/展示/` | 展示码的内容库（`content.js`）、访客页（`visitor.*`）、截图脚本和单文件原型 |
| `mvp30/对照/` | 改版对照：`stops.js` 是每一条改动，`旧版_11-27.html` 是对照用的旧版原型 |
| `server/` | 协作服务（`app.py`）、二维码（`qr.py`）、登录页、示例产品包（`demo/`）、nginx 配置片段 |
| `ai_proxy.py` | 画布 AI 的模型调用（Claude / DeepSeek） |
| `tools/backclip_mcp_stdio.py` | 只支持本机 MCP 的工具（如 Codex）用它转一下 |
