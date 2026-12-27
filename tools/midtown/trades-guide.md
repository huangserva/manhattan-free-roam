# Manhattan shop counters

With the development server running, try [the florist](./trades.html?kind=florist&lang=en&seed=1227) or [the toy railway](./trades.html?kind=toys&lang=zh&seed=1227). Change `kind` to a name below. A still from the game fills the test page. The page only mounts the counter and needs no map or WebGL.

## Keyboard and touch

Click or tap a button, or tap the illustrated items. For numbered choices press 1–6. Q triggers a single action. Use arrow keys for directions, Tab to move focus, Enter or Space to choose, and Esc to leave. In the diner, cinema and camera scenes a short swipe also moves one step.

| Kind | How to finish | 过关方法 |
| --- | --- | --- |
| cafe | Tap once to start each layer, then again at the line. | 先倒咖啡，再倒牛奶。点一下开始，到金线时再点一下。 |
| florist | Use the order on the right to pick six flowers. | 按花单选六朵花。可以直接点花，也可以点下面的花名。 |
| bakery | Take each loaf out when its star appears. | 哪一炉面包亮起金星，就点哪一炉。 |
| toys | Rotate the four turns until the train reaches the star. | 转动四段弯轨，让火车从左边开到星星处。 |
| records | Remember the six sleeve positions and match all three pairs. | 每次翻两张，找出三对相同的唱片封面。 |
| pharmacy | Combine 10, 25 and 40 g packets to match the postal label. Undo if stuck. | 选不同重量的小包凑够邮包重量。遇到凑不齐的尾数可以撤回。 |
| books | Swap two books at a time to sort by year, oldest on the left. | 选两本书交换位置，从左到右按出版年份由早到晚排列。 |
| photo | Centre the white frame. Press 3 to change the lens, then 4 to shoot. | 左右移动白框，用 3 切换焦距，四角对齐后按 4 拍照。 |
| garage | A switch changes its lamp and the ones next to it. Get all four lit. | 每次切换一盏灯和它的邻灯。点亮四盏车灯。卡住时看金色编号。 |
| bikes | Press the left and right arrows alternately, following the gold pedal. | 顺着金色箭头交替踩左右踏板，骑到终点。 |
| gallery | Tap the missing details in the original on the left. | 对比左右两幅画，给右边的海景加上三样缺失的景物。 |
| theatre | Watch four spotlights, then repeat the order. Press 4 to watch again. | 先记住四次追光照到的演员编号，灯灭后按顺序选择。按 4 重看。 |
| diner | Move the burger through the gaps in the red booths to the star. | 用方向键或滑动屏幕带汉堡穿过卡座之间的空位，到达星星。 |
| music | Match the highlighted source to the lower socket with the same shape. | 看上排金色圆圈中的图案，选择下排图案相同的插孔，共接四根线。 |
| clock | Match the time on the right by changing hours and minutes separately. | 前两个按钮调小时，后两个按钮调分钟，让挂钟和右侧的时间一致。 |
| hotel | Fill three four-space carts. Numbers under the case show upcoming sizes. | 七只箱子装满三辆四格的行李车。下方数字是后续箱子的大小，放错可以撤回。 |
| stoop | Match the next four envelopes to their apartment numbers. | 按信封上的门牌投进对应信箱，送完四封信。 |
| patisserie | Drop three layers when the top marker crosses the centre stripe. | 上方小三角对准金色竖条时放下一层，叠好三层蛋糕。 |
| cinema | Move the red projection onto the blue-green one. | 移动红色画面，直到两幅图像没有重影。 |

The cup and cake slow down after a miss. After two misses on a layer they hold at the mark, waiting for the player. A missed oven waits on its next batch. Two missed theatre cues unlock a visual reminder. None of the assists finishes an order by itself.

## City integration

```js
import { createTrades } from './trades/index.js';

const desk = createTrades({
  onWin: site => recordOrder(site.id),
  onClose: () => resumeStreet()
});

function atCounter(site) {
  if (desk.active) return;
  pauseStreetAndReleaseControls();
  if (!desk.open(site)) resumeStreet();
}
```

Pass `{ id, kind, name, seed }` to `open`. The shop ID, kind, seed and replay number determine the order. Keep the street paused while `active` is true. A successful order calls `onWin` once and keeps the result visible. A replay starts a new order in the same dialog and can earn its own callback. Deduplicate by shop ID in the city if the reward is for a first visit. Closing by button, Escape or `close()` calls `onClose` once. Use `dispose()` to remove all event handlers and the dialog. The counters write no save data and make no network requests.

## Repeatable checks

```sh
node --test tools/midtown/trades.test.mjs
npm run dev
```

In another terminal run these optional browser checks with Python Playwright and Chrome installed. Adjust `--url` if Vite uses a different port.

```sh
python3 tools/midtown/trades-check.py --url http://127.0.0.1:5183 --layout --shots /tmp/counters
python3 tools/midtown/trades-check.py --url http://127.0.0.1:5183 --controls keys touch mouse art --shots /tmp/counters
```

The move planner derives legal inputs in a separate Node process. Playwright sends the inputs through the UI and checks completion, replay, keyboard isolation, dialog dismissal and overflow. The artwork pass taps the illustrations, drags the movable scenes and rotates a subset of the viewports during play. Use `--langs zh --only toys hotel` for a smaller interactive run. Browser emulation does not validate physical devices, city collision, saving or navigation.
