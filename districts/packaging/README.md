# 下游 · 封装测试小区（districts/packaging）

半导体 3D 城里的“封测厂”小区：沿一条生产线摆 8 个工位，外加一个先进封装车间（2 个展台），每站配一段大白话说明。和中游晶圆厂页面一样，用 Three.js 经典脚本写法，Three.js r128 和镜头控制 OrbitControls 已放在本文件夹的 `vendor/` 里，不依赖外网，双击 `index.html` 也能打开。

## 文件

| 文件 | 作用 |
| --- | --- |
| `index.html` | 页面骨架、样式、按顺序加载下面几个脚本 |
| `data/stations.js` | **工位数据**：文字说明 + 摆放位置，只有数据，没有 3D 代码 |
| `js/scene.js` | 3D 场景：地面、道路、厂房、绿化、各工位模型、镜头和点击 |
| `js/app.js` | 界面：上一站/下一站、站点列表、说明面板、自动漫游、网址 `#工位id` |
| `vendor/` | Three.js r128（three.min.js、OrbitControls.js，取自 npm 包 three@0.128.0，MIT 许可见 THREE-LICENSE） |

改文字只动 `data/stations.js`；改模型只动 `js/scene.js`。

## 工位数据结构（`window.PACKAGING_STATIONS`）

一个数组，按导航顺序排列，每项：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | 字符串 | 英文短名，唯一；也是网址锚点，如 `#dicing` |
| `no` | 数字 | 序号（第几站） |
| `zone` | `"line"` / `"advanced"` | 生产线 / 先进封装车间 |
| `name` | 字符串 | 工位名 |
| `sub` | 字符串 | 副标题 |
| `model` | 字符串 | 3D 模型类型，对应 `scene.js` 里的 `MODELS[model]` |
| `pos` | `[x, z]` | 小区内位置（米），小区中心为原点，x 向右（东），z 向南（朝主干道） |
| `oneLine` | 字符串 | 一句话说明 |
| `analogy` | 字符串 | 生活化比喻 |
| `points` | 字符串数组 | 要点，每条一句 |
| `money` | 字符串 | 投资看点 |
| `gear` | 字符串 | 主要设备 / 材料 |
| `players` | 字符串 | 代表公司 |

现有工位：`incoming` 来料晶圆·CP 测试 → `thinning` 减薄 → `dicing` 切割 → `attach` 贴片 → `bonding` 键合 → `molding` 塑封 → `final-test` FT 成品测试 → `shipping` 出货；先进封装车间：`cowos` 2.5D/CoWoS、`hbm` 3D 堆叠·HBM·混合键合。

## 接入整座城市

`js/scene.js` 对外提供两个入口：

```js
// 1) 只要小区本身（给总地图用）
var d = PackagingDistrict.build(PACKAGING_STATIONS);
cityScene.add(d.group);          // 小区约 260 × 200 米，中心在原点，可整体平移/缩放
d.group.position.set(X, 0, Z);
// 每帧调用 d.update(秒数) 让机器动起来
// d.stations[id] = { group, hit, ring, tag, anchor, view }
//   anchor：镜头应看向的点；view：推荐镜头位置（都是小区内坐标，平移后要加上 group 的位置）
//   hit：点击用的透明盒子，userData.stationId 是工位 id

// 2) 独立网页（本页就是这么用的）
var api = PackagingScene.create(containerEl, PACKAGING_STATIONS);
api.focus("dicing"); api.overview(); api.onPick = function (id) { ... };
```

主干道“芯片大道”在小区南侧（z ≈ +30），沿 x 方向贯通，西端写着“← 中游 · 晶圆制造”，方便和中游小区对接。

页面右上角的“返回城市”按钮暂时指向 `../../city/`，城市入口页定下来后改 `index.html` 里 `id="btnCity"` 的链接即可。

## 配色

暖棕 `#B09673`（主强调）、浅灰 `#E0E0E0`、深灰 `#313131`、少量红 `#B22E29`，底色暖白 `#f4f2ee`，不用大面积黑色。字体：微软雅黑优先。

## 说明文字的出处

工位说明与学习文档《下游·封装测试入门（投资视角）》一致。涉及数字的地方（如 CoWoS 月产能）都标了“待核实”或来源年份，修改时请同步两边。
