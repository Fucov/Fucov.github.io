# 每日前沿：日报和周报的统一模板

不用复制前一期 HTML。研究内容准备成 JSON，渲染器统一输出 HTML、中文研究卡、可选随文官方图和结构化元数据；Chapter 读取与下载版相同的 HTML。渲染脚本只依赖 Node。

```sh
node scripts/test-frontier-report.mjs
node scripts/render-frontier-report.mjs data/frontier/daily/YYYY-MM-DD.json public/frontier/YYYY-MM-DD.html
node scripts/render-frontier-report.mjs data/frontier/weekly/YYYY-MM-DD.json public/frontier/weekly/YYYY-MM-DD.html
```

- 通用必填：`kind`（`daily` 或 `weekly`）、`date`、`generatedAt`、`lead`、`inclusionBasis`、`deduplication`、`audit`、`items`。周报还需要 `startDate`。可选 `highlights`（项目锚点数组）、`topics`（`{id,label}`）、`trends`（`{title,note,links?}`）、`archive`（`{date,title}`）。
- 项目字段：`id, stableId, title, originalTitle, tags, method, result, why, limit, links`；链接是 `{label,url}`。标题用中文，官方英文题名只作副标题。周报加 `daily:{date,id}` 指向已发布的原卡；无原卡则省略。完整周报示例见 `data/frontier/weekly/2026-12-17.json`。
- 日报在每项填 `part`（1、2、3）、`score`（7 个分项）、`detail`、`related`（`{title,url,note}`）。`detail` 数组按顺序：`publication` 作者/机构/公开日期/发表渠道；`abstract` 英文概述/中文摘要；`technical` 问题/方法/架构/核心创新/实验；`editorial` 重要性/局限/编辑点评。没有技术数据就标未披露，英语摘要段落保留英文、字段标题用中文。可选 `previousDate`、`nextDate`（只填真实日期）和 `labSignals`（`{id,title,note}`，引用已有卡片，不重计独立项）。
- `officialImage` 是可选的一个对象，字段为 `url, source, alt, credit`。只用作者项目页或官方仓库明确展示的原图，`url` 是核验过的图片直链，尽量固定到 commit；`source` 回链到展示它的作者页面。未找到合适原图时不填， 不做自绘 SVG、不用第三方代图、不显示空占位。引用图失效时仍能读正文。
- 日报仍提交带 `learning-daily` 标签的 blog 条目和独立下载文件，并按日常流程同步 Notion。周报命名「每周汇总 · MM.DD–MM.DD」，输出到 `public/frontier/weekly/YYYY-MM-DD.html`；Chapter 目录自动从该目录发现周报。生成后一并提交 JSON 与 HTML，CI 核对生成物一致。
