import { getCollection } from "astro:content";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";

// Reuse the locked HTML parser in Astro's Markdown pipeline at build time.
const localRequire = createRequire(import.meta.url);
const astroRequire = createRequire(localRequire.resolve("astro"));
const markdownRequire = createRequire(astroRequire.resolve("@astrojs/markdown-remark"));
const htmlRequire = createRequire(markdownRequire.resolve("hast-util-from-html"));
const { parse, serialize } = htmlRequire("parse5") as {
  parse(input: string): Node;
  serialize(root: Element): string;
};

const dates = /^\d{4}-\d{2}-\d{2}$/;
const folder = resolve("public/frontier");
export const issuePath = (date: string) => `/frontier/${date}/`;

export function dailyDate(id: string, tags: string[]) {
  const date = tags.includes("learning-daily") && id.match(/\d{4}-\d{2}-\d{2}$/)?.[0];
  return date && existsSync(resolve(folder, date + ".html")) ? date : undefined;
}

export async function getIssues() {
  return (await getCollection("blog", ({ data }) => !data.draft))
    .flatMap(({ id, data }) => {
      const date = dailyDate(id, data.tags);
      return date ? [{ date, description: data.description }] : [];
    })
    .sort((a, b) => b.date.localeCompare(a.date))
    .filter((issue, i, list) => i === 0 || list[i - 1].date !== issue.date);
}

type Node = { nodeName: string; value?: string; childNodes?: Node[] };
type Element = Node & {
  tagName: string;
  attrs: { name: string; value: string }[];
  parentNode: Node | null;
  childNodes: Node[];
};
export const element = (n: Node): n is Element => "tagName" in n;
const attr = (n: Element, key: string) => n.attrs.find(a => a.name === key)?.value;
const hasClass = (n: Element, key: string) => attr(n, "class")?.split(/\s+/).includes(key);
function get(n: Node, test: (n: Element) => unknown): Element | undefined {
  if (element(n) && test(n)) return n;
  if (n.childNodes) for (const child of n.childNodes) {
    const match = get(child, test);
    if (match) return match;
  }
}
export function textOf(n: Node | undefined): string {
  if (!n) return "";
  return n.value ?? n.childNodes?.map(textOf).join("") ?? "";
}

const allowed = new Set("a article section aside div nav span p b strong i em small br hr h1 h2 h3 h4 h5 h6 details summary ol ul li dl dt dd time blockquote code pre table thead tbody tr th td caption figure figcaption img picture source sup sub kbd mark abbr".split(" "));
function urlOkay(value: string) {
  return !/[\u0000-\u0020\\]/.test(value) && /^(?:#[\w-]*$|\/(?!\/)|https?:\/\/)/i.test(value);
}
function clean(node: Element) {
  node.childNodes = node.childNodes.filter(c => c.nodeName === "#text" || (element(c) && allowed.has(c.tagName)));
  for (const c of node.childNodes.filter(element)) {
    c.attrs = c.attrs.filter(({ name, value }) => {
      if (name === "href" || name === "src") return urlOkay(value);
      return /^(?:class|id|title|alt|open|width|height|loading|lang|aria-label|datetime|colspan|rowspan|scope)$/.test(name);
    });
    const href = c.attrs.find(a => a.name === "href");
    const date = href?.value.match(/^\/frontier\/(\d{4}-\d{2}-\d{2})\.html$/)?.[1];
    if (href && date && existsSync(resolve(folder, date + ".html"))) href.value = issuePath(date);
    clean(c);
  }
}

export function readIssue(date: string) {
  if (!dates.test(date)) return undefined;
  const path = resolve(folder, date + ".html");
  if (!existsSync(path)) return undefined;
  const doc = parse(readFileSync(path, "utf8"));
  const main = get(doc, el => el.tagName === "main");
  if (!main) return undefined;
  const heading = get(main, el => hasClass(el, "hero"));
  const lead = heading ? textOf(get(heading, el => el.tagName === "p")) : "";
  const mastheadIds = [attr(main, "id"), heading && attr(heading, "id")].filter((id): id is string => !!id);
  const raw = get(doc, el => el.tagName === "script" && attr(el, "id") === "report-metadata");
  let metadata: Record<string, unknown> | undefined;
  if (raw) { try { metadata = JSON.parse(textOf(raw)); } catch { /* Older issues may omit valid metadata. */ } }
  const summary: { value: string; label: string }[] = [];
  function findStats(n: Node) {
    if (element(n) && hasClass(n, "stat")) {
      const value = textOf(get(n, e => e.tagName === "b" || e.tagName === "strong"));
      const label = textOf(get(n, e => e.tagName === "span"));
      if (value && label) summary.push({ value, label });
    } else n.childNodes?.forEach(findStats);
  }
  if (heading) {
    findStats(heading);
    if (heading.parentNode === main) main.childNodes = main.childNodes.filter(c => c !== heading);
  }
  if (date === "2026-12-04") {
    // This edition's custom must-read strip preserves the original top anchor.
    main.childNodes = main.childNodes.filter(c => !element(c) || attr(c, "id") !== "top");
  }
  clean(main);
  const sections = main.childNodes.filter(element).flatMap(el => {
    const id = attr(el, "id");
    const title = textOf(get(el, n => n.tagName === "h2"));
    return id && title ? [{ id, title }] : [];
  });
  return { html: serialize(main), lead, summary, sections, mastheadIds: [...new Set(mastheadIds)], metadata };
}
