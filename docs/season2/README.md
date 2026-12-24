# 曼哈顿第二季 · 平安夜｜原图、视频与元信息素材包
# Manhattan Season 2: Christmas Eve — Assets & Metadata Pack

**Three Minutes to Christmas · 平安夜**

**[下载 4K 电影版（762.62 MiB）](https://github.com/huangserva/manhattan-free-roam/releases/download/season-2-media/season2-christmas-eve-ue5-4k.mp4)**　·　[轻量预览（58.08 MiB）](https://github.com/huangserva/manhattan-free-roam/releases/download/season-2-media/season2-christmas-eve-ue5-preview.mp4)　·　[在线试玩](https://huangserva.github.io/manhattan-free-roam/?start=xmas)

[![东河两岸的烟花照亮曼哈顿天际线，点击下载电影预览](images/poster-04-christmas-eve-ue5.jpg)](https://github.com/huangserva/manhattan-free-roam/releases/download/season-2-media/season2-christmas-eve-ue5-preview.mp4)

电影版共 25 个镜头，68.04 秒。我们在 Unreal Engine 5 里重建了部分街道和建筑立面，沿用游戏里的雪橇、驯鹿和礼物。下方另有浏览器实机录制的 2K 演示、制作教程、原图与资产清单。

*Download the 4K film or its smaller preview above. Both editions include English narration and captions. The 2K showcase below was captured in the browser game.*

---

## 快速入口 / Quick Links

- **在线试玩 / Play in Browser**：<https://huangserva.github.io/manhattan-free-roam/?start=xmas>（英文界面加 `&lang=en`）
- **完整开源教程 / Full Making-of Tutorial (ZH)**：[making-of.md](making-of.md)
- **GitHub Release（4K 电影、实机演示与无损原图）**：[`season-2-media`](https://github.com/huangserva/manhattan-free-roam/releases/tag/season-2-media)
- **31 个游戏版 Meshy 3D 模型 / 31 In-Repo Meshy GLB Models**：[`public/models/xmas/`](../../public/models/xmas/)（共 148.05 MiB）
- **第二季镜头与航线配置 / Camera & Route JSONs**：[`shots/xmas/`](../../shots/xmas/)

---

## 1. 机器可读元信息 / Machine-Readable Metadata (`metadata/`)

| 文件 / File | 说明 / Description |
| --- | --- |
| [`metadata/manifest.json`](metadata/manifest.json) | 全量资产总索引：26 张图片 + 1 个 GIF + 9 个 Release 附件 + 31 个 `.glb` 模型，含精确分辨率、时长、字节数、SHA-256、来源工具、教程章节与许可证 |
| [`metadata/models.json`](metadata/models.json) | `public/models/xmas/` 全部 31 个 Meshy 圣诞模型清册（含三角面数、贴图通道、是否带法线贴图、游戏场景摆放与尺寸参数、SHA-256） |
| [`metadata/prompts.json`](metadata/prompts.json) | 第二季 6 段核心创作与工程提示词（邮筒概念图、摆道具、着色器积雪、27,853 件程序街景、地标送礼物玩法、Claude Code 调 Meshy API）及全部代码数值参数 |
| [`metadata/meshy-api-recipe.json`](metadata/meshy-api-recipe.json) | Meshy 7.5 Add Low-poly（35 积分）+ Meshy 7 Retexture（10 积分）无密钥复现模板（`Authorization: Bearer $MESHY_API_KEY`）与 997,796 → 15,770 面实测基准 |

---

## 2. 4K 电影、2K 实机演示与 4K 无损渲染图 / GitHub Release (`season-2-media`)

视频和无损 PNG 存放在 [GitHub Release](https://github.com/huangserva/manhattan-free-roam/releases/tag/season-2-media)，共 9 个文件，约 1.95 GiB。可以按需单独下载。

| 文件名 / Filename | 分辨率 / 帧率 | 时长 | 大小 | 说明 / Description | 下载直链 |
| --- | --- | ---: | ---: | --- | --- |
| `season2-christmas-eve-ue5-4k.mp4` | 3840×1608 @ 24fps | 68.04s | 762.62 MiB | UE5 电影版，英文旁白与英文字幕 | [Download](https://github.com/huangserva/manhattan-free-roam/releases/download/season-2-media/season2-christmas-eve-ue5-4k.mp4) |
| `season2-christmas-eve-ue5-preview.mp4` | 1280×536 @ 24fps | 68.04s | 58.08 MiB | UE5 电影版完整预览 | [Download](https://github.com/huangserva/manhattan-free-roam/releases/download/season-2-media/season2-christmas-eve-ue5-preview.mp4) |
| `season2-trailer-zh-sub-2k.mp4` | 2560×1072 @ 24fps | 97.5s | 465.66 MiB | 实机演示（英文旁白 + 中文字幕，2K 原画） | [Download](https://github.com/huangserva/manhattan-free-roam/releases/download/season-2-media/season2-trailer-zh-sub-2k.mp4) |
| `season2-showcase-en-2k.mp4` | 2560×1072 @ 24fps | 97.5s | 465.62 MiB | 实机演示（英文，2K 原画） | [Download](https://github.com/huangserva/manhattan-free-roam/releases/download/season-2-media/season2-showcase-en-2k.mp4) |
| `season2-gameplay-route-2k.mp4` | 2560×1440 @ 30fps | 11.5s | 83.00 MiB | 实机片段：第五大道起飞穿光环入中央公园（无声） | [Download](https://github.com/huangserva/manhattan-free-roam/releases/download/season-2-media/season2-gameplay-route-2k.mp4) |
| `season2-normal-map-closeup-2k.mp4` | 2560×1440 @ 30fps | 19.0s | 46.12 MiB | 实机片段：夜里走近看邮筒凸字与木牌凿字（无声） | [Download](https://github.com/huangserva/manhattan-free-roam/releases/download/season-2-media/season2-normal-map-closeup-2k.mp4) |
| `season2-trailer-web-light.mp4` | 2560×1072 @ 24fps | 97.5s | 32.93 MiB | 97.5 秒展示片轻码率版（适合快速预览下载） | [Download](https://github.com/huangserva/manhattan-free-roam/releases/download/season-2-media/season2-trailer-web-light.mp4) |
| `render-4k-fifth-ave-lights.png` | 3840×2160 (PNG) | — | 43.42 MiB | 第五大道圣诞灯串与气球 Cycles 4K 无损原图（224 samples） | [Download](https://github.com/huangserva/manhattan-free-roam/releases/download/season-2-media/render-4k-fifth-ave-lights.png) |
| `render-4k-fifth-ave-uptown.png` | 3840×2160 (PNG) | — | 43.64 MiB | 第五大道北望洛克菲勒中心 Cycles 4K 无损原图（224 samples） | [Download](https://github.com/huangserva/manhattan-free-roam/releases/download/season-2-media/render-4k-fifth-ave-uptown.png) |

---

## 3. 图片清单 / Images (`images/`, 26 JPGs, 40.98 MiB)

下图为游戏实机预览。原图及封面的分辨率、文件大小和 SHA-256 见 [资产清单](metadata/manifest.json)。

![第二季精华预览：洛克菲勒圣诞树、中央公园光环、皇后区大桥、帝国大厦圣诞帽、终场无人机灯光秀](season2-preview.gif)

| 文件 / File | 分辨率 | 大小 | 对应章节 / 用途 |
| --- | --- | ---: | --- |
| [`00-cover-christmas-eve.jpg`](images/00-cover-christmas-eve.jpg) | 4200×1800 | 6.56 MiB | 主封面图（21:9 超宽幅） |
| [`01-gameplay-bridge-ring-hud.jpg`](images/01-gameplay-bridge-ring-hud.jpg) | 2560×1440 | 1.42 MiB | 第 01 节：皇后区大桥光环（−4 s）与送礼物 HUD |
| [`02-s1-vs-s2-rockefeller.jpg`](images/02-s1-vs-s2-rockefeller.jpg) | 3850×1737 | 1.66 MiB | 第 02 节：洛克菲勒中心左第一季 / 右第二季对比 |
| [`03-meshy-vs-code-breakdown.jpg`](images/03-meshy-vs-code-breakdown.jpg) | 3840×2960 | 2.69 MiB | 第 02 节：画面分工标注（红框 Meshy vs 蓝框代码） |
| [`04-six-step-workflow.jpg`](images/04-six-step-workflow.jpg) | 3840×1920 | 1.02 MiB | 第 02 节：第二季六步流程图 |
| [`05-mailbox-concept-to-3d.jpg`](images/05-mailbox-concept-to-3d.jpg) | 2103×1222 | 0.58 MiB | 第 03 节：邮筒概念图 → Meshy 3D 模型对比 |
| [`06-landmark-hero-props.jpg`](images/06-landmark-hero-props.jpg) | 3208×2294 | 3.00 MiB | 第 03 节：地标四件大道具拼图 |
| [`07-snow-shader-coefficients.jpg`](images/07-snow-shader-coefficients.jpg) | 3840×3160 | 1.25 MiB | 第 04 节：着色器积雪系数原理图 |
| [`08-snow-off-vs-on.jpg`](images/08-snow-off-vs-on.jpg) | 1920×2323 | 2.02 MiB | 第 04 节：同机位关雪 / 开雪对比 |
| [`09-street-streaming-grid.jpg`](images/09-street-streaming-grid.jpg) | 3840×3000 | 1.85 MiB | 第 05 节：160m 网格与 380m/500m 加载示意图 |
| [`10-street-layer-before-after.jpg`](images/10-street-layer-before-after.jpg) | 1920×1326 | 0.79 MiB | 第 05 节：`?street=0` 前后对比（27,853 件程序街景） |
| [`11-gift-route-landmark-map.jpg`](images/11-gift-route-landmark-map.jpg) | 3840×3200 | 2.10 MiB | 第 06 节：12 个烟囱 + 11 个光环地标航线图 |
| [`12-normal-map-principle.jpg`](images/12-normal-map-principle.jpg) | 3840×2940 | 1.21 MiB | 第 07 节：法线贴图原理与新旧面数方案对比 |
| [`13-meshy-web-add-lowpoly-ui.jpg`](images/13-meshy-web-add-lowpoly-ui.jpg) | 2160×1680 | 0.48 MiB | 第 07 节：Meshy 网页端 Meshy 7.5 + 附加低模四个开关 |
| [`14-meshy-web-retexture-download.jpg`](images/14-meshy-web-retexture-download.jpg) | 2292×1970 | 0.55 MiB | 第 07 节：Meshy 网页端低模贴图与 GLB 下载 |
| [`15-claude-code-meshy-api-flow.jpg`](images/15-claude-code-meshy-api-flow.jpg) | 3600×2420 | 1.21 MiB | 第 07 节：Claude Code 调 Meshy API 七步时序图 |
| [`16-meshy-api-polycount-credits.jpg`](images/16-meshy-api-polycount-credits.jpg) | 3600×2708 | 1.12 MiB | 第 07 节：API 面数与积分账单（997,796 → 15,770 面，45 积分） |
| [`17-mailbox-clay-three-way.jpg`](images/17-mailbox-clay-three-way.jpg) | 5448×2440 | 1.57 MiB | 第 07 节：邮筒白模三联对比（高模 / 直接减面 / Add Low-poly） |
| [`18-mailbox-90k-vs-15k-ingame.jpg`](images/18-mailbox-90k-vs-15k-ingame.jpg) | 4800×4748 | 4.00 MiB | 第 07 节：9 万面老办法 vs 1.58 万面新办法夜间实拍与侧光白模 |
| [`19-normal-map-off-vs-on.jpg`](images/19-normal-map-off-vs-on.jpg) | 3624×2240 | 0.94 MiB | 第 07 节：着色器法线贴图开关对比 |
| [`poster-01-trailer.jpg`](images/poster-01-trailer.jpg) | 2560×1072 | 0.34 MiB | 视频封面：`season2-trailer-zh-sub-2k.mp4` |
| [`poster-02-gift-run.jpg`](images/poster-02-gift-run.jpg) | 2560×1440 | 0.51 MiB | 视频封面：`season2-gameplay-route-2k.mp4` |
| [`poster-03-walk-up.jpg`](images/poster-03-walk-up.jpg) | 2560×1440 | 0.52 MiB | 视频封面：`season2-normal-map-closeup-2k.mp4` |
| [`poster-04-christmas-eve-ue5.jpg`](images/poster-04-christmas-eve-ue5.jpg) | 1600×670 | 0.31 MiB | 电影封面，取自东河烟花镜头 |
| [`render-4k-fifth-ave-lights.jpg`](images/render-4k-fifth-ave-lights.jpg) | 3840×2160 | 1.59 MiB | 第五大道圣诞灯串与气球 Cycles 4K 渲染图（无损 PNG 见 Release） |
| [`render-4k-fifth-ave-uptown.jpg`](images/render-4k-fifth-ave-uptown.jpg) | 3840×2160 | 1.69 MiB | 第五大道北望洛克菲勒中心 Cycles 4K 渲染图（无损 PNG 见 Release） |

---

## 4. 授权说明 / License

- 4K 电影版、轻量预览和电影封面的使用说明见 [ASSETS.md](../../ASSETS.md)。
- **教程图文、实机预览动图、2K 视频与 4K Cycles 渲染图**：CC BY 4.0（署名来自本项目；3D 模型注明由 Meshy 生成）。
- **Meshy 网页界面截图**（`images/13-meshy-web-add-lowpoly-ui.jpg`、`images/14-meshy-web-retexture-download.jpg`）：仅作教程说明用途，界面版权归 [Meshy](https://www.meshy.ai/)。
- **元信息 JSON 与脚本配置**：MIT。完整归属见根目录 [ASSETS.md](../../ASSETS.md)。
