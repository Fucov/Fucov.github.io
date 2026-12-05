# 每日前沿发布结构

- `/frontier/` 从带 `learning-daily` 标签、且已有同日 HTML 的文章生成按月归档，默认展示最新一期。无需编辑归档日期或数量。
- `/frontier/YYYY-MM-DD/` 是原生阅读页；既有 `/posts/learning-daily-YYYY-MM-DD/` 走同一版式。
- `public/frontier/YYYY-MM-DD.html` 仍保留原始单文件报告、原链接和下载入口。其他已有下载文件也不改。
- 新日报按既有流程提交 Markdown 及同日 HTML；原生页在构建时解析 HTML 的 `<main>`，剥离整页样式、脚本、iframe 与不在白名单的属性，使用站内版式显示正文。Markdown 的 iframe 不会再用于站内日报渲染。
- 2026-12-04 的头条、三条必读和强化学习导读是本期编辑内容，不会冒用到新一期。

博客外观参考 [Chapter](https://github.com/AndyWang505/astro-theme-chapter)，日报的信息架构参考 [AIHOT 日报](https://aihot.news/daily)。本仓库保留 AstroPaper 内容、路由及 GitHub Pages 发布配置。
