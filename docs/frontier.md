# 每日前沿发布结构

- `/frontier/` 从带 `learning-daily` 标签、且已有同日 HTML 的文章生成按月归档，默认展示最新一期。无需编辑归档日期或数量。
- `/frontier/YYYY-MM-DD/` 是原生阅读页；既有 `/posts/learning-daily-YYYY-MM-DD/` 走同一版式。
- `public/frontier/YYYY-MM-DD.html` 仍保留原始单文件报告、原链接和下载入口。其他已有下载文件也不改。
- 新日报按既有流程提交 Markdown 及同日 HTML；原生页在构建时解析 HTML 的 `<main>`，剥离整页样式、脚本、iframe 与不在白名单的属性，使用站内版式显示正文。Markdown 的 iframe 不会再用于站内日报渲染。
- 2026-12-04 的头条、三条必读和强化学习导读是本期编辑内容，不会冒用到新一期。

线上现在实际构建 [Chapter](https://github.com/AndyWang505/astro-theme-chapter) 的固定上游版本（见 `.github/workflows/astro.yml`）。`scripts/prepare-chapter.mjs` 将原有 Markdown、public 文件和 `chapter-overlay/` 装配到隔离的 `.chapter-site/`。沿用 Chapter 的三栏布局、移动端目录、文章页与代码/数学渲染，不加载旧博客的布局或样式。

日常发布仍提交到既有的 `src/data/blog` 和 `public/frontier`；不要编辑生成的 `.chapter-site/`。本地可用 `node scripts/prepare-chapter.mjs ../chapter`（上游工作树须位于固定提交且干净），然后在 `.chapter-site/` 使用 Chapter 的 pnpm 构建。

回退点：`archive/pre-chapter-2026-12-05`（`d50458d`）。如需回退，用新提交还原主题部署改动，不回滚其后新增的文章和报告。
