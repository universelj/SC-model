# 内容文件说明

这里只有文字和数据，不含界面。站点编号写成 `小区/站点`，例如 `equip/etch`，全部列在 `map.js`。

| 文件 | 内容 | 写法 |
| --- | --- | --- |
| `map.js` | 五个小区、55 个页面（50 站 + 5 个总览） | `{ id, name, tag }` |
| `pages-<小区>.js` | 每一站的正文 | `{ lead 开头, like 打个比方, learn [[标题, 文字, 出处?]], figs [{ label, value, year, note, src }], co [[分组, 公司编号…]], inv [[标题, 文字, 出处?]] }` |
| `beats.js`、`beats-equip.js` | 模型上的看点（数字圆点） | 字段说明在文件开头 |
| `depth*.js` | 每个看点的工作原理、步骤、难点 | `{ how, steps [], hard }` |
| `kpi.js` | 每一站“比好坏看什么” | 一句话 |
| `bom.js` | 设备和材料清单 | `[名称, 用途, 厂商类别, 站点?]`；厂商类别要在 `sources.js` 里有 |
| `sources.js` | 厂商出处：哪份文件第几页 | 没有出处的厂商不能写进清单，写了会报错 |
| `teardown.js`、`teardown-pack.js`、`tear-*.js` | 拆解图 | `parts [[零件, 作用, 为什么关键, 厂商类别?]]` |
| `companies.js` | 公司表：名字、国家、上市代码、别名、说明 | 每行一家，`CHECKED` 是最近一次核对日期 |
| `refs.js` | 数字的出处 | `编号: [标题, 网址, 日期]` |
| `trends.js` | 五年走势 | 2021 到 2025 年，一年一个数 |
| `topics.js` | 七个专题 | 产业链图、周期、管制时间线等 |
| `tour-data.js` | 参观路线 35 步 | 字段说明在文件开头 |
| `glossary.js` | 名词表 | `{ term, aka 别的写法, d 小区, plain 一句话解释 }` |
| `quiz.js` | 小测验 | `[题, [选项], 正确的是第几个（从 0 数）, 解释]` |

改完跑 `node tests/check.mjs`，缺什么、对不上什么会直接说。
