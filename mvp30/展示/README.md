# 展示码（12-01）

给平台里的一个产品生成**公开链接 + 二维码**：放在展示架上，微信扫一扫就能看这个产品的说明书和原型，不用登录。
打开 [PISEN_Next_MVP_展示码原型.html](PISEN_Next_MVP_展示码原型.html)：电脑上是平台里的「展示码」面板，手机上（或链接后加 `#v`）就是访客扫码后看到的那一页。

| 文件 | 说明 |
| --- | --- |
| `content.js` | 每一节的内容：来自哪张画布卡片、文案、配哪几张画面、每一步按哪颗键；两个示例展示码 |
| `visitor.js` · `visitor.css` | 访客那一页（平台里的手机预览用同一份代码）。只用系统字体，不连 Google Fonts |
| `shell.html` | 平台面板：展示码列表、改内容、发布 / 更新 / 停用、下载二维码、打印 A6 台卡 |
| `capture.py` | 从 `../PISEN_Next_MVP原型.html` 截画面到 `shots/`（Playwright）；原型改了重跑 |
| `make.py` | 拼成一个文件：截图、二维码点阵（`qrcode` 库，原型里用示例地址 `https://example.com/backclip/s/<码>`）、原型本身（去掉 Google Fonts、加 `__ev` 钩子） |

```bash
python3 展示/capture.py   # 在 mvp30/ 下跑
python3 展示/make.py
```

访客那一页：封面 → 功能一览 → 每个功能一节（背夹真实画面，按亮着的键往下走；滑到时自己播一遍）→ 两条原则 → 上手试试（原型本身，只留机身，点了才加载）。

## 平台里怎么接的（12-01 上线）

- 只在 `kind = pisen-mvp` 的产品上出现：顶栏「展示码」→ 新建（按画布卡片和原型生成 8 节，先是草稿）→ 改 → 「发布并生成二维码」。改动自动保存；发布 = 把这一版存成快照，访客只看得到快照。
- 代码：面板 `src/showcase.js` · `src/showcase.css`（`build.py` 把 `content.js`、`visitor.js/css` 一起拼进平台页面）；服务器 `server/app.py` 的「展示码」一节 + `server/qr.py`（二维码点阵，只用标准库，和 `qrcode` 库逐点核对过）。
- 表：`showcases`（码、产品、名称、状态 草稿 / 已发布 / 已停用、编辑中的内容、发布的快照、版本、扫码数）、`showcase_days`（每天的扫码数）。只加表，不动已有数据。
- 接口（要登录）：`GET/POST /api/showcases`、`POST /api/showcases/<码>`（改名称和内容）、`…/publish`、`…/off`、`…/on`；发布、停用都记进「动态」。平台里的手机预览用 `/showcase/a/<图>.webp`、`/showcase/proto`。
- 公开（不用登录，在认登录之前就分走）：`/s/<码>` 访客页；`/s/<码>/a/<图>.webp` 画面；`/s/<码>/proto` 原型（这个码放了互动原型才给）。草稿和不存在的码 404，停用 410；30 分钟内同一台手机只计一次（只放一个 Cookie，不记是谁）。页面和原型 gzip，带 `noindex`。
- 访客页模板 `server/showcase/page.html` 由 `build.py` 生成；原型和截图仓库里不放第二份，`deploy.sh` 部署时从 `mvp30/` 拷到服务器 `server/showcase/`。原型或截图改了：`python3 展示/capture.py` → 提交 → 部署。
- 二维码里的地址按打开平台的方式来（`https://<主机>/backclip/s/<码>`，nginx 传 `X-Forwarded-Proto`）。用 https 打开平台再生成、再打印。

## 还要实测的

- 微信里扫码：IP 地址开的 https 链接能不能直接打开（可能会提示「非微信官方网页」）；IP 证书有没有按时续上。长期放展示架最好换成备案过的域名，换了域名码要重印。
