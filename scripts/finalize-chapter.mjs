import assert from "node:assert/strict";
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";

const dist = resolve(process.argv[2] ?? ".chapter-site/dist");
let count = 0;
function verifyDocument(page, label) {
  assert(page.includes('id="swup-shell"'), `No Chapter document at ${label}`);
  const sheets = [...page.matchAll(/<link\b[^>]*>/g)]
    .filter(tag => /\brel=["']stylesheet["']/.test(tag[0]))
    .map(tag => /\bhref=["']([^"']+)["']/.exec(tag[0])?.[1])
    .filter(href => href?.startsWith("/_astro/"));
  assert(sheets.length > 0, `No standalone stylesheet at ${label}`);
  for (const sheet of sheets) assert(existsSync(resolve(dist, "." + sheet)), `Missing stylesheet ${sheet}`);
  assert(!page.includes("swup:enable") && !/<iframe\b/i.test(page), `Unexpected old renderer at ${label}`);
}
function alias(group, oldName, route) {
  const legacy = resolve(dist, group, oldName);
  const themed = resolve(dist, route, "index.html");
  assert(existsSync(themed), `Missing Chapter route ${route}`);
  const archive = resolve(dist, "downloads", group);
  mkdirSync(archive, { recursive: true });
  const download = resolve(archive, oldName);
  assert(!existsSync(download), `Already finalized: ${download}`);
  copyFileSync(legacy, download);
  copyFileSync(themed, legacy);
  verifyDocument(readFileSync(legacy, "utf8"), legacy);
  count++;
}
for (const name of readdirSync(resolve(dist, "frontier"))) {
  const date = /^(\d{4}-\d{2}-\d{2})\.html$/.exec(name)?.[1];
  if (date) alias("frontier", name, "frontier/" + date);
}
for (const [name, post] of [
  ["moe-ep-systems-survey-2026.html", "moe-ep-research-survey-2026"],
  ["llm-systems-survey-abe-2026.html", "research-survey-abe-2026"],
]) alias("research", name, "posts/" + post);
for (const route of ["index.html", "frontier/index.html", "posts/moe-ep-four-papers-2026/index.html"]) {
  verifyDocument(readFileSync(resolve(dist, route), "utf8"), route);
}
const sample = readFileSync(resolve(dist, "frontier/2026-12-04/index.html"), "utf8");
assert(sample.includes("data-toc") && sample.includes("评分明细") && sample.includes('class="related-source"'), "Missing December 4 regression markers");
assert(!sample.includes('id="paper-figures"') && !sample.includes('class="system-figure"'), "Legacy December 4 drawings must not render");
for (const [date, expected] of [["2026-12-16", 2], ["2026-12-17", 1]]) {
  const issue = readFileSync(resolve(dist, "frontier", date, "index.html"), "utf8");
  const original = readFileSync(resolve(dist, "downloads/frontier", date + ".html"), "utf8");
  for (const html of [issue, original]) {
    const cards = [...html.matchAll(/<article class="item" id="[^"]+">([\s\S]*?)<\/article>/g)];
    let count = 0;
    for (const [, card] of cards) {
      const figures = [...card.matchAll(/<figure class="system-figure">([\s\S]*?)<\/figure>/g)];
      assert(figures.length <= 1, "At most one official image per research card");
      for (const [, fig] of figures) {
        assert(/<img\b[^>]*src="https:\/\/raw\.githubusercontent\.com\//.test(fig) && fig.includes("官方原图") && !fig.includes("<svg"), "Not an attributed author image");
        count++;
      }
      assert(!/<span class="label">[A-Za-z]/.test(card), "English research-card display label");
    }
    assert.equal(count, expected, "Official images missing: " + date);
  }
}
const weeklyPath = resolve(dist, "frontier/weekly/2026-12-17.html");
assert(existsSync(weeklyPath), "Weekly report missing");
const weekly = readFileSync(weeklyPath, "utf8");
assert(weekly.includes("每周汇总 · 12.11–12.17") && weekly.includes("2026-12-11.html#coroll"), "Weekly title or original daily anchor missing");
assert(readFileSync(resolve(dist, "frontier/index.html"), "utf8").includes("/frontier/weekly/2026-12-17.html"), "Weekly report absent from frontier archive");
console.log(`Verified ${count} themed legacy URLs and preserved each original HTML download.`);
