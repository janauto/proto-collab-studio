# 重新生成这些图

README 里的截图和动图都由 `capture.py` 生成，项目改了以后跑一次就能更新：

```bash
python3 docs/assets/capture.py
```

在仓库根目录运行。需要：

- 跑脚本的 Python 装了 Playwright 和 Pillow：`pip install playwright pillow && playwright install chromium`
- PATH 上有 `python3.12`（用来起服务；不在 PATH 上时加 `--python /path/to/python3.12`）
- 做动图要 `ffmpeg`；没有的话加 `--no-gif`，只出截图

脚本会先跑 `build.py`，再在临时目录起一个空库的服务（不碰你的 `data/`），用自动生成的初始密码登录，建三条任务和一个展示码并发布，然后截图。截完就停掉服务、删掉临时目录。

| 文件 | 内容 |
| --- | --- |
| `demo.gif` | 双端原型的自动演示：开机 → iPhone 添加设备 → 两边核对配对码 → 测试通知 |
| `shot-prototype.png` | 平台的「MVP 原型」标签，切到「18:10 叫车」场景 |
| `shot-canvas.png` | 「产品画布」标签 |
| `shot-project.png` | 「项目」标签的看板 |
| `shot-showcase.png` | 展示码面板：二维码、改内容、手机预览 |
| `shot-visitor.png` | 访客用手机打开展示码：封面、认识按键、打车那一节 |
| `shot-compare.png` | 改版对照的第 1 条 |
