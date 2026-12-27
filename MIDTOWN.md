# 曼哈顿雪夜 · 西 50 街

[走上西 50 街](https://huangserva.github.io/manhattan-free-roam/)　·　[Play in English](https://huangserva.github.io/manhattan-free-roam/?lang=en)　·　[返回仓库首页](README.md)

**从书店开始**。按住 `W` 向前走，转动鼠标看向店门。玻璃门会在靠近时打开。走到柜台前，店员身旁的提示就会变成操作说明。按 `S` 可以退回街上，按 `2` 直达下一家店门口。

| 目的地 | 到店后做什么 |
| --- | --- |
| HART & HILL 书店 | 用左右方向键选出月牙封面的书，按 `Q` 确认 |
| MILO 玩具店 | 按住 `Q` 给火车上发条，指示条满格后松开 |
| PINE & CO. 印刷品店 | 等指针进入金色区域时按 `Q` 压印。连续错过两次后指针会停在目标区 |
| 第五大道邮筒 | 集齐三枚邮戳后按 `6`，走近两只红邮筒中的任意一只，按 `Q` 寄出明信片。可以移动或转动镜头继续探索 |

这张明信片的三枚邮戳只保留到本次页面刷新或关闭。切换入口或语言会重新加载。西 50 街的 32 处店面现在都能走进去，只有上述三家参与这张明信片的任务。其他柜台按 `Q` 操作，按 `I` 可查看单独保存的[全岛印章和委托](ISLAND.md)。

## 逛街、留影和飞行

| 按键 | 操作 |
| --- | --- |
| `W A S D`、鼠标、`Shift`、空格 | 移动、转向、加速、跳跃 |
| `1` 至 `6` | 在西 50 街入口前往街口、下一家店、水星剧院、糖果拱门、烟囱屋顶或邮筒 |
| `J`、`[`、`]`、`K` | 打开 18 条街头线索的手册，向前或向后翻页，用 K 追踪或取消。回到现场按提示行动 |
| `P` | 冻结游戏并拍明信片。点击相册查看附近景点或导航至下一个地点。按 P 或 Esc 继续游戏 |
| `F`、`N` | 搜索地点或活动、显示或隐藏地图。搜索期间游戏暂停 |
| `E`、空格 | 步行时靠近停靠的车按 E 上车，空格刹车，停车后按 E 下车 |
| `R`、`X` | 驾驶或离开雪橇，靠近烟囱时按 X 投递。鼠标转向，空格和 Q 控制高度 |
| `V`、`C`、`T`、`H` | 切换飞行和落地、步行视角、昼夜、界面显示 |
| `Esc` | 关闭面板或暂停并查看操作 |

![百老汇与西 48 街的路口](docs/midtown/q48.jpg)

**在附近找点事情做**。在书店门口跳起接住书签，去剧院看看灯牌，或者循线索找到第五大道的两只邮筒。手册会在当前浏览器里记下发现。通过 `F` 也能搜索店名或线索名，屋顶和空中目标会提示高度。

**把这一幕带走**。在 45 座原有地标、12 处主岛新地标或 6 处街景附近按 `P`，可以选择对应的地点邮戳。拍摄范围按角色所在的位置和高度判定，构图由玩家自己决定。在其他地方也能下载自由拍摄的照片。只有点击收藏才会在本浏览器里保存缩略图，每个地点可保留一张，重新收藏会替换原图。下载 JPG 后可在本地保留大图，长边最多 2400 像素。照片不会上传。无痕浏览、清理网站数据或存储空间不足会影响保存。

![在游戏内按 P 留下的西 50 街明信片](docs/midtown/postcard.jpg)

**试试三分钟投递**。按 `5` 到屋顶，再按 `R` 出发，跟着指引向 12 个烟囱投递礼物。也可以从[圣诞树广场](https://huangserva.github.io/manhattan-free-roam/?start=xmas)开始，或选择[自由飞行](https://huangserva.github.io/manhattan-free-roam/?start=fly)。这两个入口保留街头线索和相册，商店集章和数字键直达需要从西 50 街进入。

![白天的屋面设备与砖砌烟囱](docs/midtown/roof.jpg)

**触屏试玩**。左下摇杆移动，滑动画面转向，右侧按钮执行操作。点右上角 `•••` 选择地点、拍照、切换视角或驾驶雪橇。支持在网址后加 `?touch=1` 强制显示触控，或 `?touch=0` 使用键盘。测试覆盖桌面 Chrome 模拟的横竖屏触控，未在真实手机上测量性能。

## 从源码运行

使用 Node.js 22 和本机 Chrome，在工程根目录运行以下命令。完成后打开终端显示的地址。

```sh
npm ci
npm run build
npm run preview
```

开发时可直接运行 `npm run dev`。生产构建使用压缩模型包，开发模式读取原始模型。平安夜故事是默认入口，也可用 `?start=winter&lang=zh` 打开。首屏封面取自实机，资源准备好后切入可操作的三维场景。

## 场景与碰撞

- `src/contacts.js` 读取 Meshy 网格的局部顶点和三角面，缓存分层轮廓。格子记录物体占用的深度范围。碰撞查询会应用各实例的旋转、位置和比例。移动气球每次更新跟随模型，烟囱在新一轮投递开始时重新定位。拱门和树的轮廓保留了中间或底部的通路。
- `src/player.js`、`src/drive.js`、`src/xmas.js` 处理步行、跳跃、跟随镜头、车辆、雪橇和礼物。快速位移会切分成小步检查。雪橇本身和它的驯鹿排除在骑手自身的碰撞范围外。礼物从正确的烟道口进入时保留命中判定。
- `src/midtown/street-life.js` 调用原项目里带行走骨骼的 Tripo 人物。在橱窗、售票口、路边和街对面安排等候的人。来往行人会根据台阶、报箱和玩家位置提前让路。近距离角色有独立的碰撞范围。因切换地点与行人重叠时，游戏会在同一高度寻找靠近通道的空位。
- `src/midtown/crossing.js` 在第五大道与西 50 街交会处接入真实的两条单行来车路线。信号灯、过街提示和车辆共享 50 秒的周期。每条车道的绿灯持续 22 秒，黄灯 3 秒。两组行人在绿灯前 8 秒内先后出发，车到红灯时在停止线前等候。其他路口保留了原游戏的车流调度。
- `src/midtown/sites.js` 依据本版地图的楼体轮廓选择要细化的立面。若更换地图数据，需重新检查坐标、楼面数和三个室内入口。店面、门、花箱、街具和设备使用局部碰撞体。进店时只放行该建筑的室内部分，其他楼体与屋面仍然有效。
- `src/midtown/avenue.js`、`promenade.js`、`deck.js` 分别装配街区、广场和屋顶。`pavement.js` 与 `winter-light.js` 处理积水、路面纹理、镜面反射和光照。`postcard.js` 实现明信片、导航和烟花。烟花直接在游戏里绘制。
- `src/midtown/chimney.js` 在原 Meshy 烟囱的表面按实际距离铺设砖缝、石材和积雪，沿两串灯泡的实体位置调整玻璃和暖光。`finishes.js` 与街道共用同一组贴图。烟道开口和任务的判定位置没有改动。
- 原地图的 60 公里底面沿两个方向各分为 96 段，避免斑马线处的湿路面受大三角形深度误差影响。镜面更新之前先准备阴影贴图。
- `src/midtown/coachwork.js` 在现有 Tripo 车身上区分车漆和轮胎、车窗等区域。根据轿车、SUV、皮卡、厢式车、出租车前后保险杠或尾门的曲面，分别校准两块立体车牌，合入每个近景车身网格。门牌、车牌文字均为游戏内虚构内容。车辆运动和碰撞仍来自游戏的交通和驾驶模块。
- `src/midtown/blocks*.js` 将附近街景划分到边长 58 米的区域，随镜头和角色移动装配与卸载。按街道朝向和楼体轮廓布置店面、消防梯、栏杆、树池和井盖。兼容的平屋顶按空间添加风机、管线和积雪，避开任务烟囱。精修店面和烟囱屋顶的细节密度高于普通街区。
- `src/midtown/view.js` 在主视角绘制期间临时跳过画面外的部分物件。反射、阴影和碰撞各自保留原有数据。`src/web-models.js` 在下载和网格解码之间安排并行，沿用原版模型。
- `src/midtown/market.js` 为市集木屋装配不同的招牌、货架和陈列。`playbills.js` 用 Canvas 绘制八张原创海报。`album-places.js`、`album.js` 与 `encounters-route.js` 分别定义地点、相册和街头活动。

![第五大道冬季市集的三间木屋](docs/midtown/front.jpg)

## 资产和归属

1. 地标、道路车辆、行人和树木来自原项目的 Tripo 模型。圣诞邮筒、陈列出租车、火车、树、礼盒、烟囱、拱门、雪橇和驯鹿沿用原项目的 Meshy 资产。模型由项目原作者生成并优化，遵循 [ASSETS.md](ASSETS.md) 的署名及许可。这里调整了模型的摆放、展示、材质和交互，没有重新生成车辆。地图数据 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)。
2. 砖墙、门廊、灯具、雨棚、橱窗、屋顶结构和室内陈列是在原地图上装配的几何细节。格栅、弯管和五种通风口来自 [Blender Studio 的 Charge 资产库](https://extensions.blender.org/asset-libraries/charge/) 中的 CC0 部件。使用 Blender 5.3.1 减面并导出，随后在游戏内调整尺度和材质。工程已包含 `src/midtown/fittings.bin`。
3. 路面、砌体和铺装纹理来自 ambientCG 的 [Asphalt023S](https://ambientcg.com/view?id=Asphalt023S)、[Bricks074](https://ambientcg.com/view?id=Bricks074)、[Concrete016](https://ambientcg.com/view?id=Concrete016)、[PavingStones070](https://ambientcg.com/view?id=PavingStones070)，依据其 [CC0 许可](https://docs.ambientcg.com/license/) 缩放、转换为 WebP，并将粗糙度打包进法线图的蓝色通道。
4. 如需再次导出，`tools/holiday-hardware.py` 会核验两个 Charge 源文件的摘要。贴图脚本读取名为上述四个 ID 加 .zip 的 1K-JPG 压缩包。常规构建不需要这些原始包。

```sh
blender --background --factory-startup --disable-autoexec --python tools/holiday-hardware.py -- /path/to/charge
node tools/midtown/pack-maps.mjs /path/to/textures
```

## 复测

在工程根目录执行。浏览器测试需要安装有 Playwright 的 Python 3.10 或更高版本，以及本机 Chrome。测试脚本会启动只对本机开放的临时服务，结束时一并关闭。建议依次运行，减少并发浏览器对读数的影响。

```sh
npm test
node tools/midtown/chase-check.mjs
node tools/midtown/wing-check.mjs
node tools/xmas-path-check.mjs
python3 tools/midtown/verify.py --more --spokes 48 --layers 16 --out checks.json
python3 tools/midtown/playcheck.py --out live.json
python3 tools/midtown/egress.py --rays 96 --out egress.json
python3 tools/midtown/controls.py
python3 tools/midtown/touchcheck.py
python3 tools/midtown/albumcheck.py
python3 tools/midtown/round.py --fps 20 30 60 --out delivery.json
python3 tools/midtown/render-cost.py dist --shots street --frames 190
```

verify.py 的 `--more` 还会在两种昼夜状态下隐藏和恢复行人，将实际绘制的像素作比较，避免发生模型已经载入却看不见的错误。随后分别以每秒 20、30、60 次更新让角色沿人行道步行和跑步，两个方向合计 12 条路线。它也会检查玩家与行人的距离、镜头位置和店门通行。`ped-signal.js` 在每种更新速率下各运行两个完整信号周期。为了能重复同一次试验，脚本先移走随机车辆，再让轿车从道路中心点上游 42 米处开始行驶。测试包含 12 次车辆停车与重新起步，以及 84 人次过街。`flow.js` 让角色停在路的另一侧，连续模拟 8 分钟，记录沿街行人的行走范围和间距，同时检查剧院附近花箱的正面阻挡和旁边的净空。`paving-check.js` 对斑马线上连续 68 个视角做两次绘制，切换原地面的深度写入，逐像素比对近处道路，并以隐藏路面的画面确认测试有效。`plates.js` 在前后牌面分别检查 45 个射线落点、托座接触深度和纹理朝向。

`turnaround.js` 记录了酒店人行道的五名行人开始拥堵前后的四组坐标。以每秒 20、30、60 次更新分别重放，每次运行一分钟，检查每个人走过的范围、相互间距、接触障碍物的次数和原地等候的时长。另用 `passage.js` 从三处不同横向位置实测玩家走路和跑步经过报箱的情况。

egress.py 围绕近地模型和沿街物件选取出发点，朝物体前进，随后后退，遇到狭窄夹角时尝试侧移和转向。每次测试使用同一名角色，独立初始化起点，测试期间只通过移动输入和视角控制行走。脚本记录所有有效路线、人物和相机碰撞次数以及未通过的起点坐标。它只检验能否脱离紧邻障碍的位置，不能代替全城寻路测试。

上面的 verify.py 命令从 48 个方向和 16 个高度采样。验证先使用渲染模型的三角面独立求交，再读取碰撞结果。抽样仅覆盖射线命中的位置。分层轮廓近似实体，窄缝、树冠或栏杆边缘可能提前挡住角色。

### 怎么解读测试

- `controls.py` 逐个打开三个入口，检查搜索暂停、飞行和落地。`playcheck.py` 使用浏览器键盘事件操作柜台和邮筒。`touchcheck.py` 通过模拟触屏移动、操作柜台和投递。`albumcheck.py` 验证照片下载、屋顶导航、中英文切换和相册保存。
- `chase-check.mjs` 抽样检测五类车和雪橇的相机位置与城市建筑轮廓的关系。`wing-check.mjs` 在洛克菲勒中心西翼按 10 厘米的网格核对可见屋面和原地图碰撞边界。
- `round.py` 使用控制器模拟输入，从屋顶出发，连续飞行并投递 12 件礼物。20、30、60 分别是每秒物理更新次数，实际玩家的完成时间取决于操作。
- `render-cost.py` 用固定镜头路径记录浏览器帧间隔和提交绘制的三角面数。可依次传入两份构建目录做对比，也可以加 `--pixels` 比较启用和关闭主视角剔除后相同一帧的画面。测试不能代表所有街口、硬件或网络环境。
