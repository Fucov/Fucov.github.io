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
assert(!sample.includes('id="paper-figures"') && sample.includes('class="system-figure"'), "December 4 figures must follow their articles");
const daily17 = readFileSync(resolve(dist, "frontier/2026-12-17/index.html"), "utf8");
assert.equal((daily17.match(/<figure class="system-figure">/g) ?? []).length, 7, "December 17 project diagrams missing");
const corrected = readFileSync(resolve(dist, "frontier/2026-12-16/index.html"), "utf8");
const figures = [...corrected.matchAll(/<article class="item" id="[^"]+">(?:(?!<\/article>)[\s\S])*?<figure class="system-figure">\s*<svg\b/g)];
assert.equal(figures.length, 9, "Each December 16 project must contain one system figure");
assert(corrected.includes("https://github.com/NVlabs/SoloSpec") && corrected.includes('aria-label="本期重点"'), "Missing December 16 code or highlights");
console.log(`Verified ${count} themed legacy URLs and preserved each original HTML download.`);
