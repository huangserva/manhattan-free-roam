# 骑过曼哈顿

[选择门店](https://huangserva.github.io/manhattan-free-roam/?start=shops)　·　[从佩里街出发](https://huangserva.github.io/manhattan-free-roam/?start=ride)　·　[中央公园轻松跟骑](https://huangserva.github.io/manhattan-free-roam/?start=park)　·　[Play in English](https://huangserva.github.io/manhattan-free-roam/?start=ride&lang=en)　·　[西 50 街的雪夜](MIDTOWN.md)

佩里街随时可以下车。按 `B` 收起自行车，穿过街道进门。出来后在人行道或车道上找块空地，按 `B` 继续骑。按 `C` 看骑手和后架上的包，或换回车把视角。

![从哈莱姆的西 125 街向前看，车把、车铃、机械表和小地图都在画面里](docs/island/harlem.jpg)

## 飞越曼哈顿

[两岸飞行 · 47 秒](https://huangserva.github.io/manhattan-free-roam/?start=fly&sky=jersey&tour=1&time=cycle&lang=zh)　·　[霍博肯车站夜景](https://huangserva.github.io/manhattan-free-roam/?start=fly&sky=hoboken&time=night&lang=zh)　·　[长岛市](https://huangserva.github.io/manhattan-free-roam/?start=fly&sky=queens&lang=zh)

两岸航线会飞过泽西城、霍博肯、布鲁克林、长岛市和交易广场。想近看钟楼，可以在第二段按 `O` 停留，然后用方向键或摇杆自己飞。船会沿着站前的水面经过。车站和对岸建筑只开放外景，渡船暂时不能搭乘。

[白天出发，夜里到中城](https://huangserva.github.io/manhattan-free-roam/?start=fly&sky=harbor&tour=1&time=cycle&lang=zh)　·　[直接看布鲁克林大桥](https://huangserva.github.io/manhattan-free-roam/?start=fly&sky=bridges&lang=zh)　·　[直接看帝国大厦夜景](https://huangserva.github.io/manhattan-free-roam/?start=fly&sky=midtown&time=night&lang=zh)

[![从帝国大厦南侧望向中城，街灯沿路网延伸，远处是中央公园](docs/island/sky-midtown.webp)](https://huangserva.github.io/manhattan-free-roam/?start=fly&sky=midtown&time=night&lang=zh)

点击「开始空中环游」后，五段航线依次带你飞过哈德逊河、东河双桥、布鲁克林大桥石拱、西村和中城。航线切换时会换位置，段内可以随时接手。环游结束后，镜头停在中城上空。路上的车和水上的渡船仍在移动。

| 想做什么 | 键盘和鼠标 |
| --- | --- |
| 开始两岸航线 | 飞行中按 `U` |
| 开始环游、原地停留或继续 | `O`（字母） |
| 自己飞行、调整视线 | `W A S D` 移动，鼠标转向。空格上升，`Q` 下降 |
| 直接去一个观景点 | `7` 哈德逊河，`8` 东河双桥，`9` 西村，`0` 中城 |
| 切换昼夜、地图、界面 | `T`、`N`、`H` |
| 落地步行或从街上起飞 | `V` |

手机建议横屏。拖动画面或推动摇杆即可自己飞，点开「•••」可以停留、继续、换观景点或切换昼夜。直接打开某个观景点时，镜头会停在那里等你操作。

河岸、灯光和楼高来自本项目的地图数据。布鲁克林、曼哈顿、威廉斯堡、罗伯特·肯尼迪和乔治·华盛顿五座桥分别搭建了桥塔、悬索和桁架。桥下水面随视角反射简化的楼群和桥身。地图缺少楼高时会根据层数或建筑用途估算。对岸原有 80,516 个简化建筑轮廓。新数据到达后，其中 506 个由更细的建筑替换。远岸的 5,953 个立体分件包含裙楼、退台、塔楼和屋面，多个分件可以属于同一栋楼。它们都不增加主岛的楼栋和门店数量。楼体缺少测绘细节时，程序根据街区和体量生成外立面、屋顶或树木。钟楼、站房和沿岸设施按游戏场景设计。

进入飞行、升上高处或靠近河岸时，浏览器会按需读取远景楼群、灯光高度图和临水建筑。普通街区的骑行可以先开始。下载中断时，游戏保留原来的河岸，回到高空或水边后会自动重试。新楼体和它的碰撞数据会同时生效。夜景、河面倒影和高空可见范围都会影响设备负载，游戏会自动调整画面分辨率。

## 沿自由街看窗户

[从金融区的自由街骑出去](https://huangserva.github.io/manhattan-free-roam/?start=ride&lang=zh&show=spray&district=wall)　·　[去东村看低层街屋](https://huangserva.github.io/manhattan-free-roam/?start=ride&lang=zh&show=spray&district=east)

转头看看街角的红砖楼。窗下有凸出来的石台，顶上有拱券或楣石，墙角的石块长短交替。沿街看过去，拱窗后面能看到书柜、台灯和装裱画。另一类楼退到人行道后面，底层有绿漆木门、金属格栅和高窗。部分橱窗只供观赏。想进店，按 `I` 选店或寻找带 **OPEN** 的门。

![自由街一侧的石窗台、拱窗和玻璃后的陈设。游戏内转头视角，隐藏界面](docs/island/liberty-windows.jpg)

从仓库根目录执行 `node tools/island/building-census.mjs` 可复算覆盖范围。加上 `--lots` 可以查看每个体块的记录。中城原始数据中的 20,077 个体块，扣掉上层结构和已替换的两处桥塔后，保留 18,433 个地面体块。全岛有 51,237 个地面体块，其中 45,937 个生成了立体街面、有门店入口，或应用了排屋、商用立面或退台设计。统计按体块去重，独立地标和通用贴图不会单独增加计数。具体显示取决于街景设置和视距。

全岛有 2,964 个地面体块设有可进的商店，共 2,987 个入口。建筑外观、入口数量和进出测试分别统计。多个入口可以在同一栋楼内，体块数量也不能当作现实楼宇数量。

中城 18,433 个地面体块中，14,428 个计入专项细节，其中 916 个有商店入口，共对应 939 扇店门。其余 4,005 个按底图分为地标占地 435 个、其他楼体分块 3,034 个和普通轮廓 536 个。数据源将同一栋楼的不同部分标成 `building:part`。分块会单独参与绘制和碰撞，不能按分块数量推算有多少栋楼发生故障。

## 钟楼下的列车

[骑到公园大道](https://huangserva.github.io/manhattan-free-roam/?start=ride&lang=zh&show=arch)　·　[The Clockwork Express](https://huangserva.github.io/manhattan-free-roam/?start=ride&lang=en&show=arch)

先在路口按 `L` 响铃，看看大钟下面的小火车。等车流过去，按住 `W` 骑进左侧的大拱门。按 `T` 能看到夜间的钟面和拱顶，按 `C` 可以从骑手身后看车轮和车道。触屏上可以点「响铃」。启用减少动态效果时，列车停在钟下，指针保持静止。

[![公园大道夜景，从街上看向钟楼、车道和步道，实机隐藏界面](docs/island/avenue-clock.jpg)](https://huangserva.github.io/manhattan-free-roam/?start=ride&lang=zh&show=arch)

楼下两条车道、两侧步道和南侧横向通道相通。注意出口横向车流，给行人留出距离。楼内办公室没有开放。建筑比例和通道按游戏路网调整，钟下的机械列车是游戏里的小彩蛋。

外墙、拱券、顶灯、窗列、塔冠和机械装置由代码分件生成。建筑形态参考[纽约市地标保护委员会的公园大道 230 号资料](https://www.nyc.gov/assets/lpc/downloads/pdf/presentation-materials/20220719/230-Park-Avenue.pdf#page=17)和[街道穿过建筑的照片](https://photos.massengale.com/buildings-with-streets-going-through/)。图片仅作参考。旧模型保留给其他地图版本。

`tools/island/park-arch.test.mjs` 测试车轮在四条通道内的双向通行、拱顶净空、路灯、停车和避让。要复查其他地标的碰撞，可在游戏载入后用 Playwright 的 `page.evaluate` 运行 `tools/island/shells-check.js` 的内容。它分别在离地 0.71 米和 1.51 米处截取实际模型，按 0.42 米网格取样，记录半径 0.34 米时的碰撞结果。这项检查不包含楼内、楼顶、移动对象和所有高度。

## 橱窗里的黄昏

[从东 45 街骑进柱廊](https://huangserva.github.io/manhattan-free-roam/?start=ride&lang=zh&show=concourse)　·　[Dusk in the Arcade](https://huangserva.github.io/manhattan-free-roam/?start=ride&lang=en&show=concourse)

在公园大道 200 号的玻璃橱窗前停下，按 `L` 响铃。天际线上的铜片从东向西翻过一遍，窗里亮起金色的灯。等翻转结束再响一次铃，橱窗会回到黄昏。触屏上点「响铃」，向上推左摇杆就能沿着灯光往前骑。开启系统的减少动态效果偏好后，橱窗直接切换画面。

[![夜骑东 45 街，左侧是玻璃店面，右侧是石柱和钟楼。游戏实机画面，隐藏界面](docs/island/east-45th.jpg)](https://huangserva.github.io/manhattan-free-roam/?start=ride&lang=zh&show=concourse)

十根石柱和玻璃各有碰撞，骑车可以从楼前通道的两端或柱子之间进入。写字楼和橱窗内部只供观赏，没有增加商店入口。街对面有转弯的车辆，穿过马路前先观察路况。

立面设计参考 [MdeAS 的公园大道 200 号改造项目](https://www.mdeas.com/200park)。塔楼、柱廊、玻璃、顶灯、家具和机械装置按游戏地图分件编写。店名、橱窗里的城市和响应车铃的动作均为游戏创作。可以运行 `node --test tools/island/concourse.test.mjs`，检查各处净空、双向骑行、受阻后退车、响铃和暂停。

At 200 Park Avenue, ring the bell with **L** and watch the skyline turn from dusk to night in the windows on your left. Ride straight through with **W**. Once the panels stop, ring again to bring back the sunset. The arcade is open at both ends. The window displays and office lobby are scenery.

## 车铃点亮艺术中心

[骑车到哈德逊广场](https://huangserva.github.io/manhattan-free-roam/?start=ride&lang=zh&show=shed)　·　[Visit The Shed](https://huangserva.github.io/manhattan-free-roam/?start=ride&lang=en&show=shed)

骑手停在展厅外，正转头看左侧的门厅。按 `L` 或点「响铃」，从门头往上看，一片片三角形的外墙会依次亮起。每隔 11 秒可以再响一次铃。按住 `W` 继续骑行，视线会转回前方。按 `T` 切到白天，沿外墙转弯可以看到轨道、轮组和窗后的画作。启用系统的「减少动态效果」选项时，整片灯光一起淡入淡出。

[![游戏中从自行车上看向艺术中心的玻璃门和亮起的外墙](docs/island/yard-lights.jpg)](https://huangserva.github.io/manhattan-free-roam/?start=ride&lang=zh&show=shed)

游戏参考了[美国土木工程师学会对建筑结构的介绍](https://www.asce.org/publications-and-news/civil-engineering-source/civil-engineering-magazine/issues/magazine-issue/article/2020/11/sculptural-nyc-arts-center-facade-designed-to-move)，把两个玻璃立面、六组共 16 只钢轮、两条轨道和外墙的充气膜分件制作。外壳固定在展开位置，游戏里的灯光表演和展品是原创设计。玻璃后的陈设用视差模拟，展厅内部不开放。街面的玻璃墙、轨道底座和高处的屋盖分别检测碰撞。沿街门廊和高架步道下方仍可通行。

## 从一排停靠的汽车旁骑过

[佩里街](https://huangserva.github.io/manhattan-free-roam/?start=ride&lang=zh)右边停着轿车、送货的厢式货车和黄色出租车。放慢速度，侧头留意街对面的窗户怎样从车窗上滑过去。按 `T` 切换昼夜，在路口看转弯的车打灯，跟车时可以看见刹车灯亮起。

五种日常车辆改用分件车壳。19.5 米以内使用近景网格，稍远换用每辆不超过 2,000 个三角面的网格，更远继续使用街道远景。转向灯由实际转弯触发，只提示已经发生的动作。车身会随加减速和转弯俯仰、侧倾，轮轴和接地仍按游戏中的底盘计算。悬架是视觉近似，车窗反光和座椅纵深由着色器模拟，不能从驾驶座观察完整内饰。

## 穿过水拱

[东村东七街](https://huangserva.github.io/manhattan-free-roam/?start=ride&lang=zh&show=spray&district=east) · [西村佩里街](https://huangserva.github.io/manhattan-free-roam/?start=ride&lang=zh&show=spray) · [哈莱姆西 123 街](https://huangserva.github.io/manhattan-free-roam/?start=ride&lang=zh&show=spray&district=harlem)

1. 骑车靠近路边的喷水口，顺着街道朝前看。有人向你招手时按 `L`，触屏点车铃。从上面三个入口出发时，车头已经对准了水拱。
2. 水流升高后按住 `W`，触屏把摇杆往前推。要从水下面穿过去才能得到印章。骑手遇到车或行人停下来时，街坊最多会多开 12 秒。晚了一步就掉头再响一次铃。按 `C` 切换视角，第一人称能看见水珠溅上镜片。开启系统的减少动态效果选项后，镜片不会变形。
3. 过了水拱松开手。按 `I` 或点「全岛」查看纪念票，点「保存纪念票」下载 PNG，点「下一站」前往下一处街角。浏览器会在本机保存已经拿到的印章和**最近一张**照片，想留住每一张，请在出发前保存。浏览器限制存储时，记录可能只在本次游戏有效。
4. 想自己选地点时，打开全岛地图选择街区，点「穿过水拱」。也可以在「街坊」里翻看纪念票。下雪时街坊收起喷水设备，使用直达入口会回到晴天。

游戏里的 36 个街区各有一处喷水口，共用一套玩法。喷水口接在街道模型已有的消防栓上。阀门、手轮和喷水头按零件建模，街坊使用项目已有的四套 Tripo 人物骨架。画面中的水滴按发射时间和重力运动，遇到车辆按车身轮廓截断。照片从游戏现场的另一个机位拍摄，经过的汽车和行人也可能入镜。

## 借一圈风

[去喷泉边](https://huangserva.github.io/manhattan-free-roam/?start=ride&lang=zh&show=sail) · [Play in English](https://huangserva.github.io/manhattan-free-roam/?start=ride&lang=en&show=sail)

- **遇见西奥**　从上面的链接出发，或打开「全岛地图」里的街坊列表，选择「借一圈风」。自由骑行时，沿着三座水池的内侧靠近拿着纸船的人，见到邀请再按 `L`。
- **绕喷泉骑一圈**　按住 `W`。手机上，把左摇杆向前推住。三组水柱依次亮起，车在西奥面前停下。松开踏板。想自由骑行时，用 `A` 或 `D` 转向离开，或按 `B` 下车。
- **收下明信片**　纸船下水后，按 `I` 或点「全岛」。明信片可以下载，也能从街坊列表里重新打开。浏览器会在本机保存获赠次数。清除网站数据会重置次数。
- **送行**　从明信片选「去中庭看小轮船」，按住 `W` 或把左摇杆向前推住。停在展柜前，按 `L` 或点车铃。再看一眼轮船上面的招牌。离开时，在原地按住 `A` 或 `D` 掉头。

双塔、裙楼和水池的位置取自游戏已有的 OpenStreetMap 数据。双塔的体量、玻璃索网和环岛水景分别参考 [SOM](https://www.som.com/projects/deutsche-bank-center/)、[Enclos](https://enclos.com/project/time-warner-center/) 和 [OLIN](https://theolinstudio.com/projects/columbus-circle/) 的项目介绍。门廊、喷泉、航海雕塑、纸船和中庭展柜由代码分件建模。西奥沿用项目的 Tripo 人物，重新调色并加入手臂动作。故事和展览为虚构，开放区域限于广场和中庭一层，扶梯和楼上的商铺仅供观赏。

本地运行 `node --test tools/island/circle.test.mjs` 检查建筑轮廓、通道、绕圈、行人让行和纸船落点。启动网页后运行 `python3 tools/island/boat-check.py --url http://localhost:4173/` 检查骑行、进门、响铃和刷新后领取记录。加 `--touch` 可在 Chrome 中模拟触屏。

## 哈莱姆的两列车

[骑到西 125 街](https://huangserva.github.io/manhattan-free-roam/?start=ride&lang=zh&show=train) · [Play in English](https://huangserva.github.io/manhattan-free-roam/?start=ride&lang=en&show=train)

保持第一人称，面向桥拱。见到「双车同框」就按 `L` 或点车铃。镜头会向上抬一点，拍下此时正在过桥的车厢，街道上的车和行人也会入镜。按 `I` 或点「全岛」保存报纸。之后即使重拍单车或给街坊拍照，最新的双车特刊也会留在「全岛 → 街坊」，浏览器允许本地存储时可以跨次打开。

按报纸上的「直接去街口」见到西 125 街的双绳跳搭档。响一次铃打招呼，在对方回应时再响一声，跳绳的人会在空中转身。桥上的列车有自己的时刻表，不占 45 位街坊的相册名额。

桥梁参照[纽约市地标保护委员会的高架桥报告](https://s-media.nyc.gov/agencies/lpc/lp/1094.pdf#page=3)，用代码分别制作三道钢拱、横梁、桥墩、轨道、站台与车厢。游戏地图在这一带没有真实河谷的高差，因此两端用有顶盖的引道收尾。两座侧式站台分别向桥的两端错开，让街上看得见会车。红色快车、站台位置和行车间隔为游戏设定。列车供观察和拍照，暂不提供载客功能。

## 佩里街早班

[开始送报](https://huangserva.github.io/manhattan-free-roam/?start=ride&lang=zh&post=1)　·　[Play the paper route in English](https://huangserva.github.io/manhattan-free-roam/?start=ride&lang=en&post=1)

打开[骑行曼哈顿](https://huangserva.github.io/manhattan-free-roam/?start=ride&lang=zh)，点「送三份早报」，可以直接上路，不必再加载一次地图。想自己逛，点「开始骑行」。

早班从街角开始，全程约 254 米。看车把上车速表旁边的纸卡，红箭头指向要送报的那一侧。38 号的红门在右边，53 号和 83 号都在左边。换到第三人称，能看清后架上的三卷报纸。每送出一份，车上就少一卷。门牌和人物都是游戏设定。

沿街骑行时可以转头看看凸窗。38 号的桌上放着咖啡壶，53 号窗边摆着书和花，83 号有一盏台灯。同一件摆设从正面移到侧窗时，会被窗框遮住一部分。

1. 按住 `W`，或向前推住左边的摇杆。骑到门前会自动停车，这时放开按键或摇杆。沿途仍有行人和车辆。
2. 按 `L` 或点「响铃」投递。报纸飞行的路线上有人时，等人走过再试。想自己控制视角，可以拖动画面。切到第三人称或在系统设置中选择减弱动态效果，镜头就不会自动转向台阶。
3. 等住户坐下来读报，再响一次铃留影。按 `I` 或点「全岛」看当天的头版。关闭报纸，继续前进到下一户。留影是可选的，集齐三户才有合刊。第三户挥手后，点「全岛」再点「保存头版」，就能把这一轮的三张照片下载成[一份早报](docs/island/perry-sunday.jpg)。
4. 想提前结束就下车。要重新开始，打开「全岛」→「骑行」→「佩里街短冲」→「沿街送报」，也可以在报纸上选「去佩里街送报」。

三户照片保存在当前浏览器，重复拍摄会替换同一门牌的照片，不占用街坊相册里 45 个地点的拍照名额。浏览器限制存储或空间不足时，请在关闭网页前保存喜欢的报纸。

## 华尔街露天影院

[骑到联邦大厅](https://huangserva.github.io/manhattan-free-roam/?start=ride&lang=zh&show=wall)或在「街坊相册」里找到「收市铃」，选择「华尔街露天影院」。也可以自行骑到华尔街大台阶前。晚上看得更清楚。

- 停稳以后面对石柱，按 `L` 或点「响铃」。放映师会向你挥手，摇动放映机。26 秒里，先后会出现钟面、渡轮和骑过桥的单车。再响铃，石墙和屋顶的烟花会一起回应。片尾可以重新放映。
- 骑走、下车或转头都不需要退出放映。近处路人会抬头看，过马路的人继续看路。正在跑店的骑手还能沿原有导航继续送货。系统开启减少动态效果时，只放三张静帧，不发射烟花。
- 这是为游戏虚构的一场街头演出。画面用代码绘制，光线从镜头投向原有石柱和墙面。手摇放映机按部件建模，放映师复用了已有的 Tripo 西装人物骨骼，动作由游戏实时计算。街头的机械声和烟花声由浏览器合成。无需下载影片。

## 摊主的消息

[在东 36 街问路](https://huangserva.github.io/manhattan-free-roam/?start=ride&lang=zh&news=1)　·　[Ask the news seller](https://huangserva.github.io/manhattan-free-roam/?start=ride&lang=en&news=1)

- 先在报亭前按 `L`，再按住 `W` 骑行约 38 米。停到气球旁，松开 `W`，按 `L` 给街坊拍照。看到「你的照片上了头版」时按 `I` 打开早报，可以把当天的头版保存为图片。手机点「响铃」，向上推左摇杆，停车后再点「响铃」，最后点「全岛」。
- 只有这段东 36 街体验会帮你减速停车。你也可以直接掌握方向，或按 `B` 下车。要再次体验，打开全岛地图，选「街坊」，再选「到报亭问路」。计时或送报期间请先结束当前路线。
- 自由骑行时，遇到有绿色招牌的报亭，停下看向它，按 `L` 问路。摊主会优先推荐相册里还没有的街坊，根据自行车路网导航。沿路需要自己转弯、避让和刹车。靠近正在表演的街坊时，车铃优先和街坊互动。
- 报架上的《The Manhattan Post》展示你最近拍的照片。每个报亭沿用原来的占地和街道碰撞边界，新增的报刊、出刊牌、黄铜包边和柜台按部件搭建。封面插画由本项目代码绘制。摊主复用现有 Tripo 人物的骨架和服装，朝向和招呼动作由游戏实时控制。
- 街边的长椅换成独立木条和弯折铁件。邮箱有圆顶、把手、信封和收取时刻牌。消火栓有三个出水口、法兰和两道防丢链。近看出现的装饰件不会改变骑行边界。

## 街坊相册

试试[西村佩里街](https://huangserva.github.io/manhattan-free-roam/?start=ride&lang=zh)。第一段大约 350 米，直走就能遇到五个人。等左上角出现名字再按 `L`，车铃每响一次，他们就会做出回应。手机也可以点车铃。留影使用游戏里的第二台相机，骑车的方向始终由你控制。

- **佩里街的早报**。起步时先停一会儿。看见橙色外套的送报员后，按 `L` 或点「响铃」。报纸会从他手中飞到左边的台阶上。门后的空间足够时，住户会拉开门，走下来取报，坐在台阶上翻开报纸。听到报纸落地和开门声后，脚步会从门厅里逐渐靠近。等住户打开报纸，再响一次铃试试。报架和读者手里的头版会用到你在本机拍下的街坊照片。
- **街角也有你的报纸**。拍过街坊后，找路边红、蓝、黄、绿并排的报箱。骑车停在报箱旁，面向蓝色的《The Manhattan Post》。看到「街角报箱」时按 `L` 或点车铃，可以取报、保存头版或导航去找下一位街坊。照片只保存在当前浏览器。计时、送货、导航和街坊回应期间，车铃仍用于原来的互动。
- **把这次偶遇印上头版**。跟着报纸看向台阶，等住户坐下、打开报纸，再按一次 `L` 拍下他挥手的瞬间。看到「这张照片上了头版」时按 `I` 或点「全岛」，可以保存《The Manhattan Post》头版图片，也可以跟着报纸的提示去认识下一位街坊。继续骑行后，从全岛地图的「街坊 → 读早报」也能打开。报纸使用你最近一次拍下的游戏画面，住户的照片单独保存一张，不占 45 处街头偶遇的名额。浏览器不允许保存时，照片只在本次游戏里可用。
- 车把视角下停车响铃，可以跟着报纸看向门口。按 `W` 或推摇杆继续骑，移动鼠标或滑动屏幕可以随时接管视角。系统开启「减少动态效果」时不会自动跟随。沿途的树、行人和车挡住抛物线时，他只招手。等他们走过，再按一次铃。有人坐的台阶不投递。住宅仍然是私人空间，想进店可从全岛地图选店。
- 送报员只在适合骑行的单行道自由骑行时出现，不会进入计时赛。他和公园骑友共用现有的 Tripo 人物骨架和自行车。报架、报纸、门厅和动作由游戏代码制作，取报人沿用游戏内 Tripo 人物。投递位置、落脚高度、门轴和门锁位置取自实际建筑。
- 在车把视角，停下后向上移动鼠标，可以看二楼阳台和屋檐。继续骑行，视线会自动回到前方。也可以回头看看沿街的台阶。天气合适时，有人浇花、喝咖啡、读报。读报人手上的报纸偶尔会登出你刚拍下的照片。这些日常小景不占用相册名额。
- 按 `I` 打开地图，点上方的「街坊相册」。可以直接到一位街坊附近，也可以从当前位置导航过去。[试试找转篮球的街坊](https://huangserva.github.io/manhattan-free-roam/?start=ride&neighbour=perry-west&lang=zh)。
- 在「我的相册」里打开照片。集齐同一组的五张照片，点「查看纪念卡」就能保存合照。全岛 45 处偶遇分成 9 组。重拍会更新这个地点的照片。
- **街角搭档**　停下响铃一次，等左上角提示再响第二次，可以改变接下来发生的事。手机上点车铃，电脑上按 `L`。只响一次也能拍到照片。
  - [哈莱姆，西 125 街](https://huangserva.github.io/manhattan-free-roam/?start=ride&lang=zh&neighbour=harlem-rope)。看两根绳子交替扫过地面。第二次铃响，中间的跳绳人会在空中转身。
  - [东村，A 大道](https://huangserva.github.io/manhattan-free-roam/?start=ride&lang=zh&neighbour=east-pass)。等篮球高高飞起，再响铃让接球的人回传。
  - [华埠，茂比利街](https://huangserva.github.io/manhattan-free-roam/?start=ride&lang=zh&neighbour=chinatown-kick)。看毽子飞到最高点，试试让对面的人换脚接住。
  - [南街海港，富尔顿街](https://huangserva.github.io/manhattan-free-roam/?start=ride&lang=zh&neighbour=seaport-wind)。海风吹走了红帽子，提醒路人提前伸手接住。
  - [华盛顿广场南侧](https://huangserva.github.io/manhattan-free-roam/?start=ride&lang=zh&neighbour=greenwich-chess)。白方走出 g4 后，等到提示再响铃。看黑方会走马，还是把后移到 h4 将死白王。
- [佩里街的摄影师](https://huangserva.github.io/manhattan-free-roam/?start=ride&neighbour=perry-snap&lang=zh)和另外五位摄影师也会给你拍照。骑过时按 `L`，骑手会转头打个招呼。如果想拍张挥手照，先停稳，松开刹车和方向键，再按 `L` 或轻点车铃。选中摄影师的照片，点「看骑行照」，就能从街边看到骑车的自己。可以保存这张照片，或者点「展出骑行照」。如果有车挡住镜头，等车开走再按铃。相册保留最近一次拍成功的骑行照。游戏只记录画面里的虚拟骑手，无需使用设备摄像头。
- 有了骑行照，再去找[佩里街的画家](https://huangserva.github.io/manhattan-free-roam/?start=ride&neighbour=perry-ink&lang=zh)。在画架旁响铃，看看画布上出现了谁。在「我的相册」里选这位画家，点「看画作」，可以下载版画或点「展出画作」。佩里街、哈里森街、第八大道、西 66 街和东 88 街的五位画家各用一套颜色。他们根据你最近一次成功拍下的骑行照作画。没有骑行照时，画布上会出现桥梁与天际线。
- 在「我的相册」选中照片，点「去照相馆看展」，会直接来到离拍摄地点最近的照相馆门前。左边的橱窗展示大幅照片，下方四个位置留给同一组的其他街坊。在电脑上按 `D` 向右移动到门口，等玻璃门打开，再按 `W` 进去看柜台后的晾晒线。你可以随时换一张，也可以骑到别的街区，在那里的照相馆看到同一组作品。全岛 161 家照相馆共用这一组照片。
- 骑行照与版画都在当前浏览器里制作和保存。清除网站数据会一起清除相册，建议把喜欢的照片下载下来。如果浏览器空间不够或禁止保存，未写入的照片只在这次游玩中可见。
- 在[中央公园轻松跟骑](https://huangserva.github.io/manhattan-free-roam/?start=park&lang=zh)里，按 `L` 邀请身边的骑友同行。一起骑满 200 米，他会向你示意。按 `Space` 可以刹车，按 `B` 可以下车。单人计时赛保留独立成绩。

佩里街起点左边，拱门旁的浅色石屋有一排深绿百叶窗。顺着二楼的阳台往上看，砖墙和石墙的分界一直延伸到屋檐。秋天，靠外的枝梢会比树冠内部先变色。

全岛的住宅以地图轮廓为基础，砖墙、石线、扇形气窗、凸窗、阳台、门牌、店内布置和街坊故事由游戏设计。现实中的商户、住户或某一幢楼可能与游戏有所不同。

### 站在红门外看排屋

从[佩里街的车把视角](https://huangserva.github.io/manhattan-free-roam/?start=ride&lang=zh)出发。向右转头看第一排房子，树旁的黑门前有四级踏步，隔壁红门前有六级。打开[佩里街早班](https://huangserva.github.io/manhattan-free-roam/?start=ride&lang=zh&post=1)，试着把报纸送到另一户的七级台阶上。

停车后往上看，能看到窗台下面的积灰和窗框两侧凸起来的石条。红砖、浅色石灰岩、褐砂岩和刷白砖有不同的砌缝。浅灰色的石头上能看出上下错开的接缝，褐砂岩每一层的水平缝更深。修过的街树给二楼的窗户留出了空隙。

游戏根据临街开间、树池、路沿和相邻入口的位置布置台阶。跨越几户的宽楼面可以一起后退，侧墙仍然沿着原来的地块边线。调整只发生在游戏里。在虚构住宅上增加的石栏、门前花圃和地下室窗都不代表现实中的私人住宅。

## 街道和屋顶

从[佩里街](https://huangserva.github.io/manhattan-free-roam/?start=ride&lang=zh)向前骑，沿着路边停放的汽车寻找红门。靠近台阶，门前会留出一段空当。再往前有两辆、三辆一组的车，中间偶尔会空出一个车位。单车道的单行街根据路宽和自行车道位置选择停车较密的一侧。游戏在摆车时检查路口、送报路线和街坊拍照的视线，车位与车漆根据街区生成。

沿街抬头看，木水塔下面可以看到钢脚和斜撑。靠近屋顶还能看到金属箍、固定扣、梯子和底座。造型参考 [Habitat 介绍的纽约屋顶水塔](https://www.habitatmag.com/layout/set/amphtml/Publication-Content/Building-Operations/2013/2013-JulyAugust/Intro-to-Water-Tanks)，各部件用代码生成。先给水塔和设备箱分配位置，避开天井、女儿墙和相邻高楼。放不下时会先调整位置和大小，再舍去多余设备。屋面的卷材接缝跟随楼体方向。停车位置和水塔分布都用于游戏布景，与现实地址没有逐一对应。

可以用 `node tools/island/parking-check.mjs` 检查完整停车表里的占位冲突，用 `node --test tools/island/rooftops.test.mjs tools/island/street-parking.test.mjs` 复查屋顶边界、车位和送报视线。

## 楼体和地图路宽

在[松树街](https://huangserva.github.io/manhattan-free-roam/?start=ride&lang=zh&neighbour=wall)在清扫工旁边按一下车铃，骑过街角再回头看。原始地图的这段单行道标注为 25 英尺 6 英寸。游戏把它换算成 7.8 米后，两边留出了人行道。格林尼治街、德兰西街、西 66 街和西 83 街的四个街坊起点也转到顺行方向。双向街道的骑手从通行方向右侧起步。

- 这版校正了 36 段机动车道和 42 段步行、过街及自行车通道。游戏道路有最低宽度，避免停靠和行驶的车道重叠。它们不适合用作现实导航。
- 我们从同一份 OpenStreetMap 提取文件读取带高度的闭合 `building:part`，与地块轮廓配对。发布的地图有 349 栋楼使用这组数据，共 1,115 个上层体块。200 栋的最高点比原来的屋面高出 24 米以上。材料和窗格根据标签和街区调整。体块间留出一小段檐口。台阶住宅和已有独立模型的地标沿用原来的结构。
- 所有上层都在首层店铺与街道绑定之后加入，沿用同一组可见网格和碰撞轮廓。地图更新导致底层坐标、高度或内院变化时，旧的上层数据就会跳过。执行 `node tools/island/terraces-check.mjs`，可以检查屋面三角形面积、落点、支撑和店铺编号。这些近似轮廓没有逐栋实地测量。
- 已发布地图只改动了路宽字段，保留了原有路网连接和种植位置。完整重建地图时，修正后的路宽也参与生成路旁树木，结果会有差异。

## 沿街看建筑

- **华尔街**　[沿松树街向西骑](https://huangserva.github.io/manhattan-free-roam/?start=ride&lang=zh&neighbour=wall)。到拿骚街时，左手边有一排八根石柱。按 `B` 下车，走进柱廊，绕到对面的华尔街，那里有更宽的台阶。两边都能走到门前，室内没有开放。再骑回威廉街，沿途留意拱窗和玻璃墙后面的画、台灯和座椅。[建筑尺寸与测试](tools/island/portico-notes.md)

- **世贸中心**　[从格林尼治街出发](https://huangserva.github.io/manhattan-free-roam/?start=ride&lang=zh&neighbour=wtc)。先停下按 `L`，再按 `T` 看剧院石墙透出的暖光。邮局上方有两处采光院，西街 140 号的砖塔向上逐层收窄。沿格林尼治街往南可以看到世贸中心 4 号楼的折角玻璃。富尔顿街的修理铺和格林尼治街的咖啡店沿用原来的游戏入口，邮局和电话大楼的正门仅供观赏。[楼体分层、资料来源与碰撞检查](tools/island/trade-notes.md)
- **西村**　从[佩里街](https://huangserva.github.io/manhattan-free-roam/?start=ride&lang=zh)往前骑，看右手边的 34、36、38 号。34 号紧挨着人行道，36 号门前有三级台阶，38 号有七级。附近窄路上的部分住宅把地块前沿留给了楼梯、铁栏和小院。两侧门牌分单双号，长街分段编号，仅供游戏辨认。
- **苏荷**　从[斯普林街的摄影师](https://huangserva.github.io/manhattan-free-roam/?start=ride&neighbour=soho&lang=zh)身边出发。路口有两种立面，在铸铁柱间能看到窗后的卷帘，在红砖墙上能看到拱券和铁拉杆的锚板。
- **翠贝卡**　[到旧仓库街区](https://huangserva.github.io/manhattan-free-roam/?start=ride&neighbour=tribeca&lang=zh)。沿路观察窗洞上方的拼砖、细窗棂和石窗台。远处的楼和近处的楼沿用同样的窗洞比例。
- **韩国城和唐人街**　骑过[西 32 街](https://huangserva.github.io/manhattan-free-roam/?start=ride&neighbour=korea&lang=zh)和[茂比利街](https://huangserva.github.io/manhattan-free-roam/?start=ride&neighbour=chinatown&lang=zh)，转身能看见招牌的另一面。按 `T` 看看夜景。招牌是街景的一部分，只有带 **OPEN** 提示的门可以进去。
- **华埠茶室**　[从踢毽子的两位街坊身边出发](https://huangserva.github.io/manhattan-free-roam/?start=ride&neighbour=chinatown-kick&lang=zh)。先看绸缎店雨棚上的剪刀，再看隔壁灯笼下的茶罐。骑过去时，玻璃后的茶壶和墙上的茶单会前后错开。街上的展示窗用 224 块虚构招牌，相距 33 米以内的同类橱窗会优先选用不同的店名。
- **西村和中央公园**　沿着佩里街看石窗台两头的雨痕、车轮碾过的柏油，进公园后留意树脚露出的泥土。秋季的旧墙、车辙和草地使用[三张有来源记录的贴图](ASSETS.md)，合计约 347 kB。在精细街景开启后按需载入。即便其中一张没有加载成功，依然可以继续骑行。
- 这些细节由代码沿现有建筑轮廓分件搭建。我们按街区和建筑高度选择风格，参考了纽约市地标保护委员会的[铸铁建筑资料](https://s-media.nyc.gov/agencies/lpc/arch_reports/1798.pdf#page=183)。每幢楼的样式和店名都是游戏设定。

## 第一次进店

[到西村 Fountain Dock 书店门口](https://huangserva.github.io/manhattan-free-roam/?start=shop&door=iikr3y2)。按住 `W` 朝前走，到柜台按 `Q`。在触屏设备上，向前推动左侧摇杆，靠近柜台时点「挑战」。书脊上印着出版年份，点选两本书交换位置，把最早的一本放在左边。

想去别处时，在首页点「逛全岛」或在地图中选「进店」。地图左上角的街区列表会显示该区已收集的印章数和全部门店数。选好街区后，可以再按门店类型或街名筛选。点「未盖章」，列表和地图会一起隐藏收集过印章的店。再次点按就能重新显示。

不知道店名也能找。试试搜索「拿铁」「西村 书店」或「第五大道 玩具店」。输入「POLAR POST」会找到[第五大道上的书店](https://huangserva.github.io/manhattan-free-roam/?start=shop&door=w28&lang=zh)，输入「Fifth Avenue」会优先选中[同名玩具店](https://huangserva.github.io/manhattan-free-roam/?start=shop&door=w29&lang=zh)。这两家店都归在西 50 街探索区，正门朝第五大道。

点「复制链接」会得到这家店的门牌链接。链接只携带门牌和界面语言，不包含存档或玩家信息。对方打开后在自己的游戏里到达同一地点，双方无法看到彼此。

## 三种起步方式

1. **随便逛逛**　按 `I`，选「街区」。选一个想去的地方，点「漫骑集章」。第一站有一小段助跑距离，骑进紫色印章后自动指向下一站。只想看某一处时，在「发现」里切到「骑行图鉴」。到达后可以保存图鉴卡片。用地图直接跳到地点不会自动得章。
2. **做一件委托**　在「委托」里选一份工作。第一家完成后，沿着地图上的路线去第二家。`B` 下车，朝店门走，靠近柜台按 `Q`。中途绕路或临时骑一场计时赛都可以。想找喜欢的店，用「进店」按类型筛选，或者输入街道名称。选「前往门口」可免去赶路。
3. **骑一条完整路线**　「骑行」里先试 422 米左右的「佩里街短冲」。熟悉刹车之后，试试哈德孙河岸、中央公园环线，或者从炮台公园到英伍德约 24 公里的「从南到北」。距离按游戏路网计算。沿路有车和行人，请留意交叉口。

八条路线都可以选择「轻松跟骑」。按住 `W` 或触屏的前进方向，车把会随道路转弯。按 `A`、`D` 可以自己转向，回到路线附近后继续踩踏，就能重新跟上。进路口先看车和行人，必要时按 `Space` 刹车。跟骑不计时。想挑战个人纪录，请选「开始计时」，自己完成转弯。

[中央公园环线](https://huangserva.github.io/manhattan-free-roam/?start=park)沿 East Drive 向北，从 West Drive 返回，全长约 9.74 公里。游戏把骑行环路与横穿公园的机动车道分开，桥头坡度、铁栏和石沿按游玩尺度制作。

![街区总图，可检索、缩放和选取街道](docs/island/map.jpg)

| 操作 | 键盘 |
| --- | --- |
| 踩踏板、转向、减速或倒车 | `W`、`A` `D`、`S` |
| 加速、刹车、响铃 | `Shift`、`Space`、`L` |
| 上下自行车、换视角 | `B`、`C` |
| 上下汽车、切换步行与飞行 | `E`、`V` |
| 全岛地图、迷你地图、地点搜索 | `I`、`N`、`F` |
| 柜台操作、拍明信片、街头手册 | `Q`、`P`、`J` |
| 切换昼夜、暂停、镜头面板 | `T`、`Esc`、`F9` |

触屏可以使用「全岛」、骑车、响铃和柜台操作按钮。浏览器需要支持 WebGL 2。游戏使用本机显卡，低内存设备可以尝试[只加载中城](https://huangserva.github.io/manhattan-free-roam/?island=0)。

秋日白天骑行时，树叶、枝条和骑手都会在路面上投下阴影。树影沿着街道分块更新，骑手的影子跟随踩踏和转向。按 `C` 切换到跟车视角，可在阳光下看清车轮和头盔的轮廓。

## 街区和店铺

![书店的旧书架，点击两本书交换位置](docs/island/bookshop.jpg)

- 游戏范围为曼哈顿主岛，按玩法划分成 36 个探索区。外岛和彼岸轮廓以远景为主。街道、建筑与沿岸来自地图提取，路面、楼层、树木和用途做过简化、推断和筛选。游戏地图不用于现实导航。
- 骑行和西 50 街的入口都能到 2,987 处可进门地点。其中西 50 街探索区有 32 处，3 家服务于雪夜的明信片任务。主岛其他街道增加 2,955 处。商号和委托均为虚构。普通住宅门廊、写字楼与大多数地标只有外观。每个场景只装配附近的室内，靠近后可连续步行穿过店门。
- 店铺共用 19 种柜台小游戏和原有的明信片任务。每区有一份两站委托。街边另有 37 处动态小景、734 个可收集的地点和 8 条计时路线。路上会反复遇到同一类动态小景。图鉴记录地点，不代表每处都有单独设计的剧情或模型。
- 店内印章、探索进度、骑行里程、图鉴、最佳成绩和当前委托由浏览器本地保存。清除站点数据会丢失记录。私密浏览或禁用存储时，记录可能只在本次打开期间有效。雪夜明信片任务的三枚邮戳另行计算，每次刷新重新开始。

### 再次打开游戏

在允许本地存储的浏览器里，网页版可以保留下载过的地图和模型包。回到同一网址时，先检查文件名、大小和内容，再读取匹配的资源。正常骑行的五份地图和八个模型包合计约 16.4 MB。建筑近景纹理和其他按需素材仍可能联网获取。

浏览器如果清除了缓存，游戏会重新请求缺少的文件。更新地图或模型时，旧文件会在新场景开始后清理。请保留站点数据，以免同时清掉本机的留影和游戏进度。

### 地下站厅上方的街道

从百老汇、圣尼古拉斯大道、埃塞克斯街、Park Place、教堂街和克里斯托弗街骑行时，可以从地下站厅上方通过。地下站厅的边界曾被当成地上建筑的外墙。修正后仍保留地上建筑和店铺的碰撞。站厅内部不开放。

## 重新生成地图

正常游玩或构建只需要仓库里的地图文件。想更新底图时，请先保留 `public/city.json` 中城基准和现有四份扩展数据。以下命令在项目根目录运行，使用 Node.js 22、Python 3.12 和临时工作目录。

地图数据 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，采用 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)。在 [BBBike 纽约提取页](https://download.bbbike.org/osm/bbbike/NewYork/) 下载 `NewYork.osm.pbf`。这次使用的数据时间为 2026-12-19 UTC，文件 MD5 为 `eb8d4d16f60b707cd17a87fb7960290d`。上游定期更新，新提取的数量和门位可能有变化。

```bash
python3.12 -m venv /tmp/manhattan-geo
source /tmp/manhattan-geo/bin/activate
python -m pip install osmium "shapely>=2" numpy scipy Pillow
WORK=$(mktemp -d)
python tools/island/extract.py NewYork.osm.pbf "$WORK"
python tools/island/compile.py "$WORK"
python tools/island/terraces.py NewYork.osm.pbf
python tools/island/venues.py "$WORK"
python tools/island/prints.py NewYork.osm.pbf "$WORK"
node tools/island/prints.mjs "$WORK"
python tools/island/horizon.py NewYork.osm.pbf "$WORK"
python tools/island/pier-plots.py "$WORK"
python tools/island/river-park.py NewYork.osm.pbf
python tools/island/quays.py --osm NewYork.osm.pbf --work "$WORK"
node --test tools/island/horizon.test.mjs tools/island/waterfront.test.mjs tools/island/hoboken.test.mjs
```

最后四个 Python 脚本生成 `src/island/horizon/` 下的楼群、灯光与高度图、水域、码头、河岸公园和桥头建筑数据。请使用同一份提取文件和工作目录。数据源完全相同时，`horizon.py` 可以通过 `--cached` 复用 `fringe.json.gz`，`quays.py` 可以通过 `--cached` 复用 `parts.jsonl` 和 `tracks.json`。更新 `banks.bin` 后应重新生成与它配套的 `quays.bin`。

`public/island/` 里的 `island.json`、`banks.json`、`shops.json`、`prints.json` 使用同一坐标系，门位会引用楼体序号。请同步更新这四个文件。`npm run build` 生成带内容指纹的压缩数据，浏览器不能解压时可用原始 JSON。扩展下载失败时，页面可以回到原有中城。

生成建筑时会区分地下区域与地上建筑。对已发布的旧底图，游戏会先按原始序号找到门店，随后排除四个已核对过的地下站厅轮廓。对应的 OpenStreetMap 记录为 [168 街](https://www.openstreetmap.org/way/812664109)、[德兰西街和埃塞克斯街](https://www.openstreetmap.org/way/812691071)、[世贸中心一带](https://www.openstreetmap.org/way/812927889)和[第九街](https://www.openstreetmap.org/way/812959162)。

## 在路口骑行

遇到正在转弯的公交车，留意车尾。司机可能在弯道中途停车让行，后轮通过后自行车才继续往前。停在路边的车之间如果太窄，行人会尝试绕过车头再回到人行道。想从车旁经过，记得给后视镜留点空间。

靠近同一车道的队尾时，自行车会跟着前车减速。公交车和卡车转弯时，请等车尾离开车道再往前骑。需要自己刹车时按住空格。没有信号灯的路口按各方向的等候先后放行，出口堵住时要等前车驶离。

## 检查方法

可以在打开全岛版本并载入西 50 街店面后，用 Playwright 的 `page.evaluate` 执行 [外墙采样脚本](tools/island/walls-check.js)。它沿每段足够长的外轮廓取三个位置，在墙内最多 12 厘米处查询玩家的碰撞网格。它检查街面高度的静态楼体，不覆盖每个角落、骑行速度下的连续碰撞或独立地标的精细外形。门打开后的通行另用下方的进店工具检查。

```bash
npm ci
npm test
# 可选。每趟沿佩里街骑行 420 米，检查转弯碰撞和互相等待。
# 20、24、30、60 Hz 各 1,080 组骑行，30、60 Hz 各 540 组加速骑行。
# 这里单独测试移动的机动车和自行车，不包括行人、街道设施与停放车辆。
TRAFFIC_SEEDS=1080 node --test tools/island/right-of-way.test.mjs
node tools/island/icons-check.mjs
node tools/island/porches-check.mjs
node tools/island/valley-check.mjs
node tools/island/labs-check.mjs
node tools/island/kerbside-check.mjs
npm run build
python3 -m pip install playwright
python3 tools/midtown/verify.py --more --out /tmp/midtown.json
```

检查早班时，先启动 `npm run preview`，再用装有 Chrome 的环境运行下面两条命令。脚本分别使用键盘和触控模拟，保留正常车流，重新加载后检查照片。触控模拟还需要用实体设备复核。

```bash
python3 tools/island/paper-run-check.py --url 'http://localhost:4173/'
python3 tools/island/paper-run-check.py --url 'http://localhost:4173/' --touch
python3 tools/island/kiosk-check.py --url 'http://localhost:4173/'
python3 tools/island/kiosk-check.py --url 'http://localhost:4173/' --touch
python3 tools/island/viaduct-check.py --url 'http://localhost:4173/'
python3 tools/island/viaduct-check.py --url 'http://localhost:4173/' --touch
```

启动 `npm run preview` 后，在另一个终端运行 `python3 tools/island/routes-check.py --url 'http://localhost:4173/?start=ride'`，端口以实际预览地址为准。这个测试让自行车在游戏内按每秒 30 次的步长通过八条路线，检查转向、轮胎高度、固定物和停放车辆。行人和行驶中的车辆仍需正常试玩检查。

游戏给 14,387 栋排屋分配了四种墙面和 24 套配色。同一扇窗上方的过梁、檐口和窗台跟随窗洞定位，已有拱形窗、百叶窗和消防梯会占用一部分空间。近处用立体构件，远处保留墙面颜色、窗格和楼层。墙面继续使用项目内的砖和石材扫描纹理。房屋配色与门廊造型为游戏设计。

在这份地图上，10,956 处排屋入口加宽了台阶。其中 3,520 处有八级踏步，3,392 处有加深的门廊。每级台阶升高 17.1 厘米。石墩、栏杆和踏步根据同一张尺寸表生成，住户出门取报时会走过加深的平台。石材使用已有的 ambientCG 扫描贴图。树池边缘、井盖和修补过的沥青也会随着观察角度变化。用 `node tools/island/porches-check.mjs` 比对踏面和碰撞数量，检查台阶朝向、门前通行宽度及读报人的座位。

用 `node tools/island/labs-check.mjs` 复查每家照相馆的展架、门洞、玻璃位置和店内过道。展架与店内照片复用同一张纹理，玩家离开后会随最后一家照相馆一起卸载。此项检查只覆盖几何和门的开合，视角和位置还需在实机中复核。

用 `python3 tools/island/neighbours-check.py --url 'http://localhost:4173/?start=ride'` 检查街坊和照相馆。脚本会比较橱窗贴图和相册原图的中央区域。它从游戏地图逐个选择 45 个地点，按车铃留影，刷新页面后检查 45 张照片和 9 张纪念卡。每次都从地图进入对应街区，连续骑行和路口避让需要另外测试。

用支持 WebGL 2 的 Chrome 复测。浏览器测试会创建独立试玩记录。详见[逐门检查](tools/island/shops-check.md)、[两站委托](tools/island/errands-check.md)、[柜台操作](tools/midtown/trades-guide.md)、[沿途发现](tools/midtown/passing-guide.md)、[地标](tools/island/icons-notes.md)和[住宅门廊](tools/island/porches-notes.md)。逐门测试在固定街景中检查通行、玻璃和柜台，计时路线的静态抽样也不会枚举每一种移动交通状况。桌面浏览器的触屏模拟无法代表手机的性能。
