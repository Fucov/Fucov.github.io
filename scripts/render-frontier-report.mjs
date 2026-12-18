import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SITE = "https://fucov.github.io";
const dateRE = /^\d{4}-\d{2}-\d{2}$/;
const han = /\p{Script=Han}/u;
const labels = ["推理与服务", "训练与后训练", "前沿实验室"];
const keys = {publication:["作者","机构／实验室","公开日期","发表渠道"],abstract:["英文摘要概述","中文摘要"],technical:["问题","方法","架构","核心创新","实验"],editorial:["重要性","局限","编辑点评"]};
const scoreLabels = ["新颖性","影响潜力","证据","技术重要性","团队","可复现性","时效"];
const caps = [25,20,15,15,10,10,5];
const css = () => readFileSync(new URL("../templates/frontier-report.css",import.meta.url),"utf8");
const e = x => String(x).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const json = x => JSON.stringify(x).replaceAll("<","\\u003c");
function req(s,label){assert(typeof s==="string"&&s.trim(),label);return s}
function https(s){assert(/^https:\/\/[^\s]+$/i.test(req(s,"Missing HTTPS URL")),"Invalid HTTPS URL: "+s);const u=new URL(s);assert(!u.username&&!u.password,"Credentials not allowed in URLs");return s}
function link(title,url){return '<a href="'+e(https(url))+'">'+e(title)+'</a>'}
function dailyLink(date,id=""){assert(dateRE.test(date));return SITE+"/frontier/"+date+".html"+(id?"#"+id:"")}
function figure(f){
  if(!f)return "";
  assert(/\.(?:png|jpe?g|webp|gif|avif|svg)$/i.test(new URL(https(f.url)).pathname),"Use a direct official image, not a project page or redirect wrapper");
  return '<figure class="system-figure"><img loading="lazy" decoding="async" referrerpolicy="no-referrer" src="'+e(f.url)+'" alt="'+e(req(f.alt,"Missing Chinese figure description"))+'"><figcaption>官方原图 · '+link(req(f.credit,"Missing figure attribution"),f.source)+'</figcaption></figure>';
}
function box(label,value,cls=""){return '<div class="box'+(cls?' '+cls:'')+'"><span class="label">'+e(label)+'</span><p>'+e(value)+'</p></div>'}
function detail(w){
  const blocks=Object.entries(keys).map(([id,names])=>{
    const inputs=w.detail?.[id]; assert(Array.isArray(inputs)&&inputs.length===names.length,id+" fields are incomplete: "+w.id);
    return '<h4>'+({publication:"发表信息",abstract:"摘要",technical:"技术分析",editorial:"编辑评估"})[id]+'</h4><div class="grid '+({abstract:"abstract",editorial:"assess"}[id]??"")+'">'+names.map((name,i)=>box(name,req(inputs[i],name),(id==="technical"||id==="editorial")&&i===2?"wide":"")).join("")+'</div>';
  }).join("");
  assert(Array.isArray(w.score)&&w.score.length===7&&w.score.every((x,i)=>Number.isInteger(x)&&x>=0&&x<=caps[i]),"Score components: "+w.id);
  const total=w.score.reduce((a,b)=>a+b,0);
  const tier=total>=95?"S+":total>=90?"S":total>=85?"A+":total>=80?"A":"B";
  assert(total>=70,"Below promotion threshold: "+w.id);
  assert(Array.isArray(w.related),"related must be an array");
  const related=w.related.slice(0,5).map((x,i)=>'<div class="box"><b>'+(i+1)+' · '+link(x.title,x.url)+'</b><p>'+e(req(x.note,"Related-work comparison"))+'</p></div>').join("");
  return {score:total+" · "+tier,html:'<details><summary>展开完整研究卡 · 发表信息、摘要、技术分析与相关工作</summary><div class="detail">'+blocks+'<h4>评分明细</h4><p>'+scoreLabels.map((label,i)=>label+" "+w.score[i]+"/"+caps[i]).join(" · ")+'</p><h4>相关工作</h4><div class="related">'+(related||'<p>未核实到足够可靠的对照工作。</p>')+'</div></div></details>'};
}
function card(w,weekly){
  assert(/^[a-z][a-z0-9-]+$/.test(w.id??""),"Invalid card anchor");
  assert(han.test(w.title),"Cards must have a Chinese display title");
  req(w.stableId,"Missing stable work ID");
  const d=weekly?{score:"",html:""}:detail(w);
  const tags=(w.tags??[]).map(t=>'<span class="tag">'+e(t)+'</span>').join("");
  const sources=(w.links??[]).map(x=>link(req(x.label,"Missing link label"),x.url));
  assert(sources.length,"Missing first-party source: "+w.id);
  if(w.daily){assert(/^[a-z][a-z0-9-]+$/.test(w.daily.id),"Invalid original daily anchor");sources.push(link("查看原日报",dailyLink(w.daily.date,w.daily.id)));}
  return '<article class="item" id="'+w.id+'"><div class="base"><div class="kicker"><div class="tags">'+tags+'</div>'+(d.score?'<span class="score">'+d.score+'</span>':"")+'</div><h3>'+e(w.title)+'</h3>'+(w.originalTitle?'<p class="en" lang="en">'+e(w.originalTitle)+'</p>':"")+'<p><b>核心机制：</b>'+e(req(w.method,"Missing method"))+'</p><div class="high"><div class="call">'+box("关键结果",req(w.result,"Missing result"))+'</div><div class="call">'+box(weekly?"为什么入选":"为什么值得看",req(w.why,"Missing rationale"))+'</div></div><p class="key-limit"><b>关键限制：</b>'+e(req(w.limit,"Missing limitation"))+'</p><div class="links">'+sources.join(" · ")+'</div></div>'+figure(w.officialImage)+d.html+'</article>';
}
export function render(report){
  const weekly=report.kind==="weekly";
  assert(weekly||report.kind==="daily","kind must be daily or weekly");
  const date=report.date;assert(dateRE.test(date),"Invalid issue date");
  if(weekly)assert(dateRE.test(report.startDate)&&report.startDate<=date,"Invalid weekly window");
  assert(Array.isArray(report.items),"items must be an array");
  const items=report.items; assert(new Set(items.map(w=>w.id)).size===items.length&&new Set(items.map(w=>w.stableId)).size===items.length,"Duplicate card anchor or stable ID");
  assert(weekly?items.length<=3:items.every(w=>[1,2,3].includes(w.part)),"Invalid parts or too many weekly selections");
  const find = id=>items.find(w=>w.id===id);
  const must = (report.highlights??[]).slice(0,3).map(id=>{const w=find(id);assert(w,"Missing highlight target "+id);return '<a href="#'+w.id+'"><b>'+e(w.shortName??w.title)+'</b> · '+e(w.highlight??w.result)+'</a>'}).join("");
  const parts=[1,2,3].map(i=>items.filter(w=>w.part===i));
  const counts={partI:parts[0].length,partII:parts[1].length,partIII:parts[2].length+(report.labSignals??[]).length,independent:items.length};
  const stat=(n,l)=>'<div class="stat"><b>'+n+'</b> <span>'+l+'</span></div>';
  const section=(id,title,body)=>'<section class="section" id="'+id+'"><div class="section-title"><h2>'+e(title)+'</h2></div>'+body+'</section>';
  const prefix=weekly?"每周汇总":"每日前沿";
  const title=prefix+" · "+(weekly?report.startDate.slice(5).replace("-", ".")+"–"+date.slice(5).replace("-", "."):date);
  const path="/frontier/"+(weekly?"weekly/":"")+date+".html";
  const sources=[...new Set(items.flatMap(w=>(w.links??[]).map(x=>x.url)))];
  const metadata={series:weekly?"LLM Systems Research Weekly":"LLM Systems Research Daily",editionKind:report.kind,reportDate:date,timezone:"Asia/Shanghai",window:{start:(weekly?report.startDate:date)+"T00:00:00+08:00",end:date+"T23:59:59+08:00"},reportId:"llm-systems-"+(weekly?"weekly:":"daily:")+date,generatedAt:req(report.generatedAt,"Missing generatedAt"),counts,independentStableIds:items.map(w=>w.stableId),sources,previousReport:report.previousDate?"/frontier/"+report.previousDate+".html":null,nextReport:report.nextDate?"/frontier/"+report.nextDate+".html":null,inclusionBasis:req(report.inclusionBasis,"Missing inclusion basis"),deduplication:req(report.deduplication,"Missing deduplication note")};
  const signals=(report.labSignals??[]).map(s=>{assert(find(s.id),"Unknown signal target");return '<div class="panel"><a href="#'+s.id+'">'+e(s.title)+'</a><p>'+e(s.note)+'</p></div>'}).join("");
  const topics=(report.topics??[]).map(x=>{assert(find(x.id),"Unknown topic target");return '<a href="#'+x.id+'">'+e(x.label)+'</a>'}).join(" · ");
  const trends=(report.trends??[]).slice(0,3).map(x=>'<div class="panel"><b>'+e(x.title)+'</b><p>'+e(x.note)+'</p>'+((x.links??[]).map(l=>link(l.label,l.url)).join(" · "))+'</div>').join("");
  const ls=(report.archive??[]).map(x=>link(x.title,dailyLink(x.date))).join(" · ");
  const nav=weekly?'<a href="#selections">本周精选</a> · <a href="#trends">趋势</a> · <a href="#archive">归档</a>': '<a href="#hero">当期</a> · <a href="#topics">主题</a> · <a href="#labs">实验室</a> · '+(report.previousDate?link("上一份报告",dailyLink(report.previousDate)):"上一份报告 · 暂无")+' · '+(report.nextDate?link("下一份报告",dailyLink(report.nextDate)):"下一份报告 · 暂无");
  const body=weekly?section("selections","本周精选",items.map(w=>card(w,true)).join("")) : parts.map((ws,i)=>section(["part-i","part-ii","labs"][i],labels[i],ws.map(w=>card(w,false)).join("")+(i===2?signals:"")||"<p>无符合纳入条件的新增。</p>")).join("");
  return '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+e(title)+'</title><link rel="canonical" href="'+SITE+path+'"><style>'+css()+'</style><script type="application/ld+json">'+json({"@context":"https://schema.org","@type":"TechArticle",headline:title,datePublished:report.generatedAt,inLanguage:"zh-CN",url:SITE+path})+'</script><script type="application/json" id="report-metadata">'+json(metadata)+'</script></head><body><header class="site"><div class="wrap">'+link("每日前沿",SITE+"/frontier/")+'<nav aria-label="报告导航">'+nav+'</nav></div></header><main><section class="hero wrap" id="hero"><div class="eyebrow">'+e(metadata.series)+'</div><h1>'+e(title)+'</h1><p class="date">'+e(weekly?report.startDate+" — "+date:date)+' · 北京时间</p><p class="dek">'+e(req(report.lead,"Missing issue lead"))+'</p><div class="counts">'+(weekly?stat(items.length,"精选工作"):stat(counts.partI,"推理")+stat(counts.partII,"训练")+stat(counts.partIII,"实验室")+stat(counts.independent,"独立入选"))+'</div>'+(must?'<div class="must" aria-label="本期重点">'+must+'</div>':"")+'</section><div class="wrap report-reading">'+body+section("trends","趋势信号",trends||"<p>暂未形成可验证趋势。</p>")+(weekly?"":section("topics","主题",'<p>'+(topics||"暂无独立工作")+'</p>'))+section("audit",weekly?"覆盖范围与遴选口径":"筛除与核验口径",'<p>'+e(req(report.audit,"Missing audit note"))+'</p>')+section("archive","归档",'<p>'+link("全部日报",SITE+"/frontier/")+(ls?" · "+ls:"")+'</p>')+'</div></main><footer class="wrap">报告 ID：'+metadata.reportId+' · '+e(metadata.timezone)+'</footer></body></html>\n';
}

if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const [input,output,mode]=process.argv.slice(2);
  assert(input&&output,"Usage: node scripts/render-frontier-report.mjs <issue.json> <output.html> [--check]");
  const result=render(JSON.parse(readFileSync(input,"utf8")));
  if(mode==="--check")assert.equal(readFileSync(output,"utf8"),result,"Generated HTML is out of sync");
  else {mkdirSync(dirname(output),{recursive:true});writeFileSync(output,result);}
}
