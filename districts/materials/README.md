# 半导体城 · 中游半导体材料小区

围着晶圆厂的配套园区：中间示意一座晶圆厂，四周八个园区各管一种材料，用管道（气体、液体）和道路（货车送固体材料）连到晶圆厂对应的工序区。点任意建筑弹出大白话讲解。

**在线打开：** https://universelj.github.io/SC-model/districts/materials/

## 八个园区（按晶圆走过产线的顺序）

| 编号 | 园区 | 材料 | 怎么送进晶圆厂 | 接到晶圆厂哪里 |
| --- | --- | --- | --- | --- |
| 01 | 硅片厂 | 硅片 | 货车 | 进料口（西） |
| 02 | 掩膜版厂 | 掩膜版 | 货车 | 光刻区（北） |
| 03 | 光刻胶工厂 | 光刻胶及配套试剂 | 货车 | 光刻区（北） |
| 04 | 特气储罐区 | 电子特气 | 管廊 | 刻蚀/薄膜区（北侧高处） |
| 05 | 化学品库 | 湿电子化学品 | 管廊 | 清洗区（东侧高处） |
| 06 | 抛光材料厂 | CMP 抛光液、抛光垫 | 货车 | CMP 区（南） |
| 07 | 靶材厂 | 溅射靶材 | 货车 | 薄膜区（南） |
| 08 | 封装材料园 | 封装材料 | 货车（方向相反：晶圆出厂去封测） | 出货口（南） |

## 文件

- `index.html`：独立浏览页（复用仓库根目录 `vendor/` 里的 Three.js，没有改动它）
- `js/data.js`：**所有讲解文字和数字都在这里**，改内容只改这个文件
- `js/district.js`：小区 3D 模块，可单独挂到主城
- `js/app.js`：独立浏览页的相机、导览和讲解面板
- `css/materials.css`：独立浏览页样式
- `半导体材料全景图.md`：学习材料全文

## 接入主城（给主频道拼地图用）

```js
import { createMaterialsDistrict, DISTRICT_INFO } from './districts/materials/js/district.js';
import { MATERIALS } from './districts/materials/js/data.js';

const d = createMaterialsDistrict({
  materials: MATERIALS,   // 用来给建筑标签取名字
  showFab: true,          // 主城里已经有晶圆厂时可以设为 false，只保留四周园区
  labels: true,           // 是否生成 CSS2D 文字标签（需要主城有 CSS2DRenderer）
  onPick: (id) => {},     // 点建筑或标签时回调，id 为 'overview' | 'wafer' | 'mask' | 'resist' | 'gas' | 'wet' | 'cmp' | 'target' | 'pack'
});
d.group.position.set(X, 0, Z);   // 放到城市地图上的位置
scene.add(d.group);
// 每帧：d.update(经过的秒数)；高亮某个园区：d.setActive('gas')；取消：d.setActive(null)
// 可点选的网格：d.pickables（每个 mesh 的 userData.stationId 是站点 id）
// 导览机位：d.stations（每项有 id、name、target、view；相机位置 = target + view，都是小区本地坐标）
```

**坐标和尺度**

- 原点在小区中心（也就是晶圆厂中心），y 轴向上，地面 y = 0
- 占地约 92 × 92 个单位（x、z 各 -46 到 46），外圈环路半径约 41
- 1 个单位大约相当于现实 5 米，示意比例
- 晶圆厂占 x -12 到 12、z -8 到 8，高约 6
- 南侧（z = +46）是主入口，主城道路可以从这里接进来
- 依赖 `three` 和 `three/addons/`（RoundedBoxGeometry、CSS2DRenderer），用主城的 importmap 解析

## 数据说明

市场规模来自 SEMI、TECHCET 等机构的公开新闻稿；国产化率是行业综合估算，不同机构口径差别很大，看相对高低即可。每条讲解都写了出处和年份。
