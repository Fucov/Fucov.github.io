import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import assert from "node:assert/strict";

const revision = "57a0aeedacefe71ccbe4f4887cd51576c6c582c1";
const upstream = resolve(process.argv[2] ?? ".chapter-upstream");
const out = resolve(".chapter-site");
assert.equal(execFileSync("git", ["-C", upstream, "rev-parse", "HEAD"], { encoding: "utf8" }).trim(), revision);
assert.equal(execFileSync("git", ["-C", upstream, "status", "--porcelain", "--untracked-files=no"], { encoding: "utf8" }).trim(), "");
assert(!existsSync(out), "Use a fresh .chapter-site directory.");
mkdirSync(out);
for (const path of ["src", "public", "plugins", "LICENSE", "astro.config.mjs", "tsconfig.json", "tailwind.config.mjs", "package.json", "pnpm-lock.yaml", "pnpm-workspace.yaml"]) {
  cpSync(resolve(upstream, path), resolve(out, path), { recursive: true });
}
const edit = (file, transform) => {
  const path = resolve(out, file);
  const original = readFileSync(path, "utf8");
  const modified = transform(original);
  assert.notEqual(original, modified, file);
  writeFileSync(path, modified);
};
cpSync("src/data/blog", resolve(out, "src/data/blog"), { recursive: true });
cpSync("public", resolve(out, "public"), { recursive: true });
cpSync("chapter-overlay", out, { recursive: true });
cpSync("src/utils/frontier.ts", resolve(out, "src/lib/frontier-source.ts"));
cpSync(resolve(upstream, "LICENSE"), resolve(out, "public/chapter-theme-license.txt"));
const about = readFileSync("src/pages/about.md", "utf8").replace(/^---[\s\S]*?\n---\s*/, "");
writeFileSync(resolve(out, "src/content/about.md"), about);
edit("src/config/site.ts", s => s.replace("title: 'Chapter'", "title: 'Fucov'")
  .replace("A three-column Astro theme for long-form technical posts and series.", "AI Infra · 工程笔记与每日前沿")
  .replaceAll("'Your Name'", "'Fucov'").replace("https://example.com", "https://fucov.github.io")
  .replace("undefined as string | undefined", "'Asia/Shanghai' as string | undefined")
  .replace("Software Engineer · Somewhere", "AI Infra · 大模型推理与系统")
  .replace("Writing about the things I build and learn.", "记录系统研究、工程实践与项目。")
  .replace("github: 'https://github.com'", "github: 'https://github.com/Fucov'")
  .replace("email: 'mailto:you@example.com'", "email: ''")
  .replace("license: { name: 'CC BY-SA 4.0', url: 'https://creativecommons.org/licenses/by-sa/4.0/' },", "license: null,")
  .replace("{ name: 'Guides', categories: ['Guides'] },\n  { name: 'Writing', categories: ['Writing'] },\n  { name: 'Customization', categories: ['Customization'] },", "{ name: '研究日报', categories: ['研究日报'] },\n  { name: '技术文章', categories: ['技术文章'] },"));
edit("src/components/layout/nav.ts", s => s.replace("'tags' | 'about'", "'tags' | 'about' | 'frontier'")
  .replace("  { key: 'posts'", "  { key: 'frontier', label: '每日前沿', href: '/frontier/' },\n  { key: 'posts'"));
edit("src/config/ui.ts", s => s.replace("lang: 'en'", "lang: 'zh-CN'")
  .replace("ogLocale: 'en_US'", "ogLocale: 'zh_CN'").replace("dates: 'en-US'", "dates: 'zh-CN'")
  .replace("toc: 'Chapters'", "toc: '本页目录'").replace("copyLink: 'Copy link'", "copyLink: '复制链接'")
  .replace("backToTop: 'Back to top'", "backToTop: '返回顶部'"));
edit("src/lib/frontier-source.ts", s => s.replace('const markdownRequire = createRequire(astroRequire.resolve("@astrojs/markdown-remark"));', 'const markdownRequire = createRequire(localRequire.resolve("@astrojs/markdown-remark"));')
  .replace('const astroRequire = createRequire(localRequire.resolve("astro"));\n', '')
  .replaceAll('  clean(main);', '  clean(main);\n  translate(main);'));
const sourcePath = resolve(out, "src/lib/frontier-source.ts");
const translate = readFileSync("chapter-overlay/translate-report.txt", "utf8");
writeFileSync(sourcePath, readFileSync(sourcePath, "utf8") + "\n" + translate);
edit("src/lib/posts-core.ts", s => s.replace("url: `/post/${entry.id}/`,", "url: /^learning-daily-\\d{4}-\\d{2}-\\d{2}$/.test(entry.id) ? `/frontier/${entry.id.slice(-10)}/` : `/posts/${entry.id}/`,"));
edit("astro.config.mjs", s => s.replace("    '/1/': '/',", "    '/1/': '/',\n    '/posts/': '/archive/',\n    '/archives/': '/archive/',\n    '/tags/': '/archive/tag/',\n    '/learning/': '/frontier/',"));
// Use document navigation: Swup's client-side swap can intercept back/forward
// across legacy report documents which do not share the Chapter stylesheet head.
edit("astro.config.mjs", s => {
  const result = s.replace(/^import swup from '@swup\/astro';\r?\n/m, "")
    .replace(/integrations: \[swup\(\{[\s\S]*?\}\), ExpressiveCode\(/, "integrations: [ExpressiveCode(");
  assert(!result.includes("swup("), "Chapter integration changed; review native navigation patch");
  return result;
});
edit("src/scripts/main.ts", s => s.replace("import { initRailEnter } from './rail-enter';\n", "")
  .replace(/type SwupLike = \{[\s\S]*?\n\};\n/, "")
  .replace(/\/\/ PhotoSwipe registers[\s\S]*$/, "initPhotoSwipe();\n"));
edit("src/scripts/photoswipe.ts", s => s.replace("['/post/', '/about']", "['/post/', '/posts/', '/about']")
  .replace(/export function initPhotoSwipe\(\): void \{[\s\S]*$/, "export function initPhotoSwipe(): void {\n  if (!lightbox) createPhotoSwipe();\n}\n"));
