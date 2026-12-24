# 补充讲解内容（只有数据，不含界面）

这里放每一站新增的“产品与技术”“投资视角写细”“关键数字”，以及名词表和小测验。
界面怎么显示由 `city/js/main.js` 决定；这里的文件不碰 3D 和界面代码。

## 文件

- `index.js`：总入口，导出 `PLUS`、`getPlus()`、`plusRows()`、`GLOSSARY`、`QUIZ`
- `plus-<小区>.js`：每个小区一份，小区 id 和 `city/js/d-*.js` 里的 `info.id` 一致（design / fab / equip / materials / packaging）
- `figures.js`：补充的关键数字，由 `index.js` 并进 `getPlus()`
- `beats.js`：每站的“看点”，字段说明在文件开头
- `tour-data.js`：参观路线的章节和 29 步，字段说明在文件开头
- `glossary.js`：名词表
- `quiz.js`：小测验

## 字段

`PLUS[小区 id][站点 id]`，站点 id 和 `d-*.js` 里 `stations[].id` 一致（总览站是 `overview`）：

| 字段 | 类型 | 内容 |
|---|---|---|
| `tech` | `[标题, 文字][]` | 产品与技术：打个比方、怎么工作、主要类型、难在哪、看哪些指标、领先厂商 |
| `invest` | `[标题, 文字][]` | 投资视角：代表公司与上市地、投资要点、（有时）一级市场机会 |
| `figures` | `{label, value, note?, source, year}[]` | 关键数字，每个都带出处和年份；没有可靠出处的数字不写 |

`tech` 里第一行常是 `打个比方`。如果这一站原来的讲解已经有“打个比方”，显示时可以二选一。

`GLOSSARY`：`{ term, aka[], d, plain }[]`。`term` 是正式写法，`aka` 是正文里可能出现的其他写法，`d` 是小区 id 或 `all`，`plain` 是一句通俗解释。

`QUIZ[小区 id]`：`{ q, options[], answer, explain }[]`，`answer` 是正确选项的下标（从 0 数）。

## 最简接法

`plusRows(小区 id, 站点 id)` 把一站的补充内容变成 `[标题, 文字]` 行，拼到这一站原来的 `rows` 后面，现有讲解栏就能按“它做什么 / 关键数字 / 主要公司 / 投资视角 / 数据来源”自动分组显示。想单独做一个“产品与技术”分区，就直接读 `getPlus(...).tech`。
