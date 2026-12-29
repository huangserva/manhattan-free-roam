# 数据与素材的来源和授权

代码用 MIT 协议（见 [LICENSE](LICENSE)）。仓库里不是代码的部分，各有各的来源，列在这里。

西 50 街的[资产分工与导出方法](MIDTOWN.md#资产和归属)列出了模型来源及后期修改。店内的装裱地图使用原项目中的街道与建筑轮廓，地图数据 © OpenStreetMap contributors，沿用下表中地图数据的许可。

## 仓库里有的

| 内容 | 位置 | 来源 | 授权 |
| --- | --- | --- | --- |
| 高空与河岸地图 | `src/island/horizon/` 中的 `banks.bin`、`quays.bin`、`harbor.webp`、`estuary.js`、`plots.js`、`river-park.js`、`square.js` | © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)。从同一份 BBBike 纽约数据提取，详见[生成步骤](ISLAND.md#重新生成地图)。高度图用作着色数据，河岸树木复用已有树种 | 地图数据库按 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供 |
| 飞行场景 | 桥塔与悬索、霍博肯车站、码头、临水楼宇、渡船、航线及水面效果 | 项目用代码分件搭建。桥位及建筑轮廓参照上列地图。README 和 ISLAND 中的双桥、车站和天际线截图，以及加载时的 `river.webp` 和 `river-night.webp`，都由游戏直接绘制 | 代码按 MIT 提供，地图沿用上列署名 |
| 城市数据 | `public/city.json` | 由 `tools/build-city.mjs` 从 OpenStreetMap 数据生成 | [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)。© OpenStreetMap contributors。你再分发或修改这份数据，也要按 ODbL 署名并以同样的协议公开 |
| 主岛扩展及地点数据 | `public/island/` 与构建时生成的 `assets/map-*.bin` | © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，经 [BBBike](https://download.bbbike.org/osm/bbbike/NewYork/) 提取，再用 `tools/island/` 处理。商号、任务、玩法与推断用途为游戏设计 | 地图数据库按 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供，原始可编辑数据和[处理步骤](ISLAND.md#重新生成地图)随仓库发布 |
| 自行车、分件地标、住宅门廊和凸窗、阳台、店铺、柜台游戏和活动装置 | `src/cycle/`、`src/island/`、`src/venues/`、`src/trades/`、`src/passing/` | 项目内代码搭建。骑手、配饰及部分专用车沿用下列模型并调整装配 | 自制代码采用 MIT，已有模型和贴图沿用各自许可 |
| 轿车、黄色出租车、SUV、皮卡和厢式货车 | `src/coach/`、`src/cycle/wheels.js`、`src/midtown/coachwork.js` | 车身分件、玻璃、灯具和轮组由项目代码生成，沿用原游戏的轴位、车身尺寸和车牌系统。旧 Tripo 模型保留作后备 | 自制，随代码发布 |
| 试玩封面与街区插图 | `src/island/perry.webp`、`docs/island/`、`src/midtown/maps/arrival.webp`、`docs/midtown/` | 本项目 WebGL 实机截图及游戏相册导出图。地图数据 © OpenStreetMap contributors，模型来源见下文 | 沿用本项目配图的 CC BY 4.0 许可，保留地图和模型归属 |
| 店铺与剧院招牌、展柜、集市陈列、街区广告牌 | `src/midtown/` 下的 JS 模块 | 项目内代码绘制和装配，沿用下列圣诞道具与人物 | 程序随代码采用 MIT，原有模型和贴图的许可见下文 |
| 街角搭档 | `src/neighbours/` 内的 dutch、pass、chess、diagram、kick、wind 等模块 | 沿用项目中的 Tripo 人物，以代码编排四肢和道具的位置。双绳、篮球、棋盘、棋子、棋钟、毽子和红帽由项目代码生成。车铃和互动声由游戏实时合成 | 自制代码采用 MIT，人物模型沿用各自许可 |
| 街坊、骑友和街边小景 | `src/neighbours/`、`src/cycle/company.js`、`src/island/loggia.js` | 人物沿用下列 Tripo 模型，动作由游戏驱动。花箱、水壶、车架、纸张、纪念卡和街头道具由项目代码生成，照片取自当前游戏场景 | 自制代码采用 MIT，照片中的模型沿用各自许可 |
| 住宅砖墙、石材、铺地和路面 | `src/midtown/maps/` | [ambientCG](https://ambientcg.com/) 的 Bricks074、PavingStones070、Concrete016、Asphalt023S。贴图经打包和压缩 | [CC0](https://docs.ambientcg.com/license/) |
| 行道树的斑驳树皮 | `src/midtown/maps/platanus.webp` | Poly Haven 的 [Bark Platanus](https://polyhaven.com/a/bark_platanus)（Dimitrios Savva）。`tools/midtown/pack-weathering.mjs` 校验 1K 漫反射贴图并压缩成 WebP，树干着色器按米映射。 | [CC0](https://polyhaven.com/license) |
| 旧墙涂层、车辙和秋草 | `src/midtown/maps/` 内的 patina、repairs 和 turf | 依次来自 Poly Haven 的 [Painted Plaster Wall](https://polyhaven.com/a/painted_plaster_wall)（Amal Kumar）、[Aerial Asphalt 01](https://polyhaven.com/a/aerial_asphalt_01)（Rob Tuytel）和 [Leafy Grass](https://polyhaven.com/a/leafy_grass)（Charlotte Baglioni）。工具 `tools/midtown/pack-weathering.mjs` 校验原始 1K 漫反射贴图，把前两张转为灰度，将三张都压缩成 WebP。 | [CC0](https://polyhaven.com/license) |
| 屋顶的格栅、管件和通风口 | `src/midtown/fittings.bin` | [Blender Studio · Charge](https://extensions.blender.org/asset-libraries/charge/) 的工业零件，经 Blender 减面处理 | CC0 |
| 地标、车、行人、树的 3D 模型 | `public/models/landmarks/`、`cars/`、`people/`、`trees/` 下的 `.glb` | **AI 生成内容**：用 [Tripo](https://www.tripo3d.ai/) 的付费积分生成，再由 `tools/build-models.mjs` 减面和压缩 | CC BY 4.0。使用时请注明来自本项目、由 Tripo 生成。模型表现的是真实建筑的外形，这份授权不包含建筑所有者可能拥有的商标等权利 |
| 第二季的圣诞模型（圣诞树、雪橇、驯鹿、礼物、烟囱、气球、邮筒、木牌等） | `public/models/xmas/*.glb` | **AI 生成内容**：用 [Meshy](https://www.meshy.ai/) 的付费积分生成，再由 `tools/xmas-models.mjs` 减面和压缩；名字以 `_lp` 结尾的是 Meshy 7.5 的 Add Low-poly 低模，带法线贴图 | CC BY 4.0。使用时请注明来自本项目、由 Meshy 生成 |
| 树的贴图 | `public/models/trees/tree-*.png` | 由 `tools/tree-bake.mjs` 用程序画出 | 随代码，MIT |
| 时代广场的广告海报 | `assets/ads.png` | 由 `tools/make_ads.py` 用程序画出。品牌名全部是编的，如与真实品牌重名纯属巧合 | CC BY 4.0 |
| 镜头和剪辑表 | `shots/` | 本项目 | 随代码，MIT |
| 制作过程文章和配图 | `docs/` | 本项目 | CC BY 4.0，网站截图和电影封面见各自条目 |
| 文章里的 OpenStreetMap 网站截图 | `docs/11-osm-site.jpg`、`docs/12-osm-building.jpg` | openstreetmap.org | 地图 © OpenStreetMap contributors，瓦片为 CC BY-SA 2.0 |
| 文章里的 Tripo 网站截图 | `docs/16-tripo-list.jpg`、`docs/17-tripo-model.jpg` | tripo3d.ai | 仅作说明工具用途的截图，界面版权归 Tripo |
| 第二季教程文章、原图与预览动图 | `docs/season2/`（`making-of.md`、`README.md`、`season2-preview.gif`、`images/*.jpg`） | 本项目（游戏实机截屏 + Blender 4.5 Cycles 4K 渲染） | CC BY 4.0，Meshy 网站截图和 UE5 电影封面除外 |
| 第二季 UE5 电影封面 | [东河烟花](docs/season2/images/poster-04-christmas-eve-ue5.jpg) | 《Three Minutes to Christmas》画面 | 随电影版，见下方说明 |
| 第二季教程里的 Meshy 网站截图 | `docs/season2/images/13-meshy-web-add-lowpoly-ui.jpg`、`docs/season2/images/14-meshy-web-retexture-download.jpg` | meshy.ai | 仅作说明工具用途的截图，界面版权归 Meshy |
| 第二季资产元信息 JSON | `docs/season2/metadata/*.json` | 本项目 | 随代码，MIT |

## GitHub Releases 中的大体积素材

| 内容 | 位置 | 来源 | 授权 |
| --- | --- | --- | --- |
| 第一季完整成片（2K，630 MiB） | Release [`film-2k`](https://github.com/huangserva/manhattan-free-roam/releases/tag/film-2k) | 本项目 | CC BY 4.0（配乐与旁白归属见下方说明） |
| 第二季《Three Minutes to Christmas》电影版与预览 | [4K 电影版](https://github.com/huangserva/manhattan-free-roam/releases/download/season-2-media/season2-christmas-eve-ue5-4k.mp4) · [轻量预览](https://github.com/huangserva/manhattan-free-roam/releases/download/season-2-media/season2-christmas-eve-ue5-preview.mp4) | 本项目使用游戏资产，以 Unreal Engine 5 离线渲染 | 电影、音轨与电影封面未另行声明开放许可 |
| 第二季 2K 实机展示片、实机演示片段与 4K 无损 Cycles 渲染图（7 个附件，共 1.16 GiB） | Release [`season-2-media`](https://github.com/huangserva/manhattan-free-roam/releases/tag/season-2-media) | 本项目（Three.js 实机录制 + Blender 4.5 Cycles 4K 渲染） | CC BY 4.0；3D 圣诞道具由 Meshy 生成 |

## 仓库里没有的

| 内容 | 为什么没有 | 怎么得到 |
| --- | --- | --- |
| 生成工具给出的原始模型 | 体积大（约 4 GB），仓库里带的是处理后的版本 | 自己生成，见 [README](README.md) 的“模型”一节 |
| 成片的配乐 | 本项目自有配乐，保留在成片音轨中 | 随成片收听 |
| 第一季成片的旁白音频 | 用 CosyVoice 合成，可以自己重新生成 | 旁白稿在 `docs/making-of.md` 第六步 |
| 渲染出的画面和成片 | 体积大（近 10 GB） | 成片链接见 README。第一季的渲染流程见 README，第二季电影版的 UE5 工程未随附 |
| OpenStreetMap 原始下载 | 可以随时重新下载 | `npm run data:fetch` |

## 用到的开源软件

- [Three.js](https://threejs.org/)（MIT）：浏览器里的 3D 绘制。
- [Vite](https://vitejs.dev/)（MIT）：开发服务器。
- [glTF-Transform](https://gltf-transform.dev/)、[meshoptimizer](https://github.com/zeux/meshoptimizer)、[Draco](https://github.com/google/draco)、[sharp](https://sharp.pixelplumbing.com/)：处理模型和贴图。
- [Blender](https://www.blender.org/)（GPL）：渲染第一季短片和第二季第五大道静帧。本仓库不包含 Blender，`tools/blender_*.py` 是在 Blender 里运行的脚本。
- [CosyVoice](https://github.com/FunAudioLLM/CosyVoice)（Apache-2.0）：合成旁白。
- [ffmpeg](https://ffmpeg.org/)：录制和合成视频。

## 商标和名称

- 本项目是爱好者作品，与 Rockstar Games、Take-Two Interactive 没有任何关系。“GTA”“Grand Theft Auto”是它们的商标，本项目只在“致敬”的意义上提到。
- 建筑和地点的名称只用来说明它们在地图上的位置，不代表与其所有者有任何关联。
