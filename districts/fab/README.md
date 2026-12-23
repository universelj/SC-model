# 晶圆制造小区 · 中游（districts/fab/）

“半导体城”里中游·晶圆制造这一站：一座可以转动的 3D 晶圆厂园区。洁净室主厂房掀掉了屋顶，里面按工艺顺序排着 6 个车间；四周是晶圆仓库、产能看板、厂务动力区、出货码头和投资人观景台。点车间或名牌弹出通俗讲解，底部 ‹ › 一站站走，共 14 站。

和设备频道（仓库根目录的晶圆厂漫游）的分工：那边讲**每台设备**是什么、谁在做；这里讲**整座工厂**怎么运转、怎么算账，车间只当“工序”讲，不重复讲设备。

## 怎么用

- **拖动** 转视角，**双指 / 滚轮** 缩放，**右键或双指拖** 平移
- **点车间、仓库、看板等** 或它们的名牌：弹出讲解（打比方 → 正式名称 → 投资人关注）
- **底部 ‹ ›** 或键盘 ← →：上一站 / 下一站；**右上角“站点”**：直接跳
- **右上角“返回城市”**：回到半导体城总地图（city/）
- **左上角“你的晶圆”**：红色晶圆盒坐天车绕车间走，每绕一圈层数加一，表示真实芯片要重复几十层
- 网址后加 `?station=litho` 可以直接打开某一站（站点 id 见 `fab-data.js`）

## 文件

| 文件 | 作用 |
| --- | --- |
| `index.html` | 独立打开用的页面（importmap 指向仓库根目录 `../../vendor/` 的 Three.js r170） |
| `fab-district.js` | 3D 场景模块，唯一入口 `initFabDistrict(container, options)` |
| `fab-data.js` | **所有讲解文字和数字**，改内容只改这个文件 |
| `fab.css` | 样式，全部挂在 `.fabd` 下，嵌入别的页面不会串样式 |

## 嵌进总地图（给主频道拼城市用）

宿主页面需要：

1. 一份 importmap，提供 `three` 和 `three/addons/`（仓库里用根目录 `vendor/` 即可）
2. 引入 `districts/fab/fab.css`
3. 给一个有宽高的容器，然后：

```js
import { initFabDistrict } from './districts/fab/fab-district.js';

const fab = initFabDistrict(document.getElementById('some-div'), {
  startAt: 'overview',          // 可选：从哪一站开始
  exitHref: '../../city/',      // 可选：右上角“返回城市”链接（独立页面用的就是这个）
  onExit: () => backToCity(),   // 可选：不用链接、改用回调时传这个
  exitLabel: '返回城市',          // 可选：按钮文字
  onStationChange: (id) => {},  // 可选：切站时通知宿主
});

fab.goTo('litho');   // 跳到某站
fab.next(); fab.prev();
fab.destroy();       // 离开小区时释放 3D 资源
```

模块自己创建画布和界面，不依赖全局变量，也不改宿主页面的其他元素。

## 数据说明

数字截至 2026 年 12 月，每条都在 `fab-data.js` 和学习文档里写了来源和期间（台积电法说会与 SEC 6-K、英特尔业绩公告、TrendForce 排名、各公司公告的媒体转述）。良率地图、车间布局都是示意。没有找到一手来源的（三家国际大厂的最新月产能、行业良率、单座厂投资额）没有放进页面。

## 本地预览

在仓库根目录运行 `python3 -m http.server`，打开 http://localhost:8000/districts/fab/
