import assert from "node:assert/strict";
import { render } from "./render-frontier-report.mjs";
const example = {
  kind:"daily", date:"2026-12-18", generatedAt:"2026-12-19T02:00:00+08:00",
  lead:"模板测试，不是发布条目。", inclusionBasis:"测试日期",deduplication:"测试去重",audit:"测试范围",
  items:[{ id:"example", stableId:"fixture:example", part:1, title:"中文项目名", originalTitle:"Original paper title",
    method:"方法", result:"结果", why:"意义", limit:"局限", score:[20,17,12,12,8,7,5],
    links:[{label:"项目主页",url:"https://example.org/"}], related:[],
    detail:{publication:["作者","实验室","日期","渠道"],abstract:["English prose.","中文概述"],technical:["问题","方法","架构","创新","实验"],editorial:["重要性","局限","点评"]}}],
  highlights:["example"], topics:[{label:"测试",id:"example"}]
};
const without=render(example);
assert(!/<figure\b|<svg\b/.test(without));
assert.match(without,/<span class="label">英文摘要概述<\/span>/);
assert.match(without,/<span class="label">架构<\/span>/);
example.items[0].officialImage={url:"https://example.org/authors/architecture.png",source:"https://example.org/authors/",alt:"作者架构图",credit:"作者项目页"};
const withFigure=render(example);
assert.match(withFigure,/<article class="item" id="example">.*<figure class="system-figure"><img .*src="https:\/\/example.org\/authors\/architecture.png"/);
assert(!withFigure.includes("<svg"));
assert.throws(()=>render({...example,items:[example.items[0],example.items[0]]}),/Duplicate/);
assert.throws(()=>render({...example,items:[{...example.items[0],title:"English only"}]}),/Chinese display title/);
assert.throws(()=>render({...example,items:[{...example.items[0],officialImage:{url:"https://example.org/project",source:"https://example.org/",alt:"图",credit:"作者"}}]}),/direct official image/);
